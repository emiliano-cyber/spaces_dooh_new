import 'server-only'
import type { PoolClient } from 'pg'
import { q, q1, withTenantTx } from './db'
import { tenantActual } from './tenant'
import { normalizarNumero } from '@/lib/vallas/numeracion'
import { normalizarMarca } from '@/lib/vallas/reglas/competencia-marcas'
import type { Valla, GrupoVallas, CategoriaCompetencia, Ocupacion, ModoGrupo, Dobla } from '@/lib/vallas/tipos'
import { CATEGORIAS_COMPETENCIA_POR_OMISION } from '@/lib/vallas/competencia-por-omision'
import type { ContextoVallas, Candidata } from '@/lib/vallas/reglas'
import type { OcupacionSitio } from '@/lib/vallas/plano'
import { cuadrosFaltantes } from '@/lib/vallas/cuadros-de-sitio'
import { problemaDeOrden, type ProblemaOrden } from '@/lib/vallas/orden-fila'

// ============================================================================
//  lib/server/vallas-repo.ts — VALLAS (esqueleto, 19/11).
// ----------------------------------------------------------------------------
//  Vallas, grupos de vallas y categorías de competencia. Cada consulta lleva
//  `tenant_id = $n` además de la RLS (segunda capa), y las FK son compuestas
//  `(x_id, tenant_id)` (ver `20261119_vallas_esqueleto.sql`).
//
//  `contextoParaVerificar` arma lo que necesitan las reglas
//  (`lib/vallas/reglas/`). Las ocupaciones salen de las RESERVAS, que hoy son
//  por SITIO: una reserva viva en un sitio ocupa TODAS sus vallas. Es la
//  aproximación honesta mientras la reserva no sepa en qué cuadro cae.
// ============================================================================

export class VallaError extends Error {
  constructor(
    message: string,
    public status = 409,
  ) {
    super(message)
  }
}

export const VALLA_NO_ENCONTRADA = 'Valla no encontrada'
export const VALLA_DUPLICADA = 'Ya existe una valla con ese número'
export const GRUPO_NO_ENCONTRADO = 'Grupo de vallas no encontrado'
export const GRUPO_DUPLICADO = 'Ya existe un grupo de vallas con ese número'
export const SITIO_AJENO = 'Ese sitio no es de tu organización'
export const VALLAS_AJENAS = 'Alguna de esas vallas no es de tu organización'
export const CATEGORIA_NO_ENCONTRADA = 'Categoría de competencia no encontrada'
export const CATEGORIA_DUPLICADA = 'Ya existe una categoría de competencia con ese nombre'
/** Decisión del dueño (19/11): el catálogo de competencia es del Dueño. */
export const SOLO_DUENO_COMPETENCIA = 'Solo el Dueño puede editar las marcas que compiten'
/**
 * Dueño, 26/11: «un grupo es el sitio de vallas» — 4 vallas usadas como 2
 * imágenes son un sitio de 2. Antes solo se AVISABA (`problemasDeGrupo`,
 * grupo-varios-sitios); desde que el grupo tiene precio único, un grupo que
 * cruzara sitios no tendría renglón de propuesta donde cobrarse.
 */
export const GRUPO_VARIOS_SITIOS = 'Un grupo de vallas tiene que estar en un solo sitio'
export const SILENCIO_EN_GRUPO = 'Un silencio no puede ir en un grupo: no lleva imagen'
/** El `restrict` de `propuesta_item_vallas` / `reserva_vallas` (26/11). */
export const VALLA_VENDIDA = 'Esa valla ya está en una propuesta o una campaña: dala de baja en lugar de borrarla'

const num = (x: unknown): number | null => (x == null ? null : Number(x))

export function rowToValla(r: any): Valla {
  return {
    id: r.id,
    sitioId: r.sitio_id,
    numero: r.numero,
    cara: r.cara ?? null,
    ancho: Number(r.ancho_m),
    alto: Number(r.alto_m),
    grupoId: r.grupo_id ?? null,
    posicion: r.posicion ?? null,
    notas: r.notas ?? null,
    activo: r.activo !== false,
    // Esquina (20/11, `20261120_vallas_esquina.sql`). `?? null` también cubre
    // una base sin la columna: `select *` no la trae y la valla sale recta.
    dobla: (r.dobla as Dobla | null | undefined) ?? null,
    // Silencio y tarifa (26/11). Mismo criterio: una base sin las columnas
    // devuelve una valla normal y sin tarifa.
    silencio: r.silencio === true,
    tarifaMensual: num(r.tarifa_mensual),
    // VALLAS-CORTE (30/11), mismo criterio: sin la columna, sin medir.
    huecoCm: num(r.hueco_cm),
    tarifaCatorcenal: num(r.tarifa_catorcenal),
    // VALLAS-DIGITALES (17/12), mismo criterio: sin la columna, sin pantalla.
    doohmainPantalla: r.doohmain_pantalla ?? null,
  }
}

export function rowToGrupo(r: any): GrupoVallas {
  return {
    id: r.id,
    numero: r.numero,
    nombre: r.nombre ?? null,
    modo: r.modo as ModoGrupo,
    ancho: num(r.ancho_m),
    alto: num(r.alto_m),
    notas: r.notas ?? null,
    activo: r.activo !== false,
    tarifaMensual: num(r.tarifa_mensual),
    tarifaCatorcenal: num(r.tarifa_catorcenal),
  }
}

export function rowToCategoria(r: any): CategoriaCompetencia {
  return { id: r.id, nombre: r.nombre, marcas: r.marcas ?? [], activo: r.activo !== false }
}

const esDuplicado = (e: unknown) => (e as { code?: string })?.code === '23505'
const esFkRota = (e: unknown) => (e as { code?: string })?.code === '23503'

// ─── Vallas ────────────────────────────────────────────────────────────────

export async function listarVallasYGrupos(): Promise<{ vallas: Valla[]; grupos: GrupoVallas[] }> {
  const t = await tenantActual()
  const [vallas, grupos] = await Promise.all([
    q('select * from vallas where tenant_id = $1 order by upper(numero) asc', [t]),
    q('select * from vallas_grupos where tenant_id = $1 order by upper(numero) asc', [t]),
  ])
  return { vallas: vallas.map(rowToValla), grupos: grupos.map(rowToGrupo) }
}

/**
 * Todo sitio VALLA del inventario sin ningún cuadro recibe uno por cara
 * (dueño, 24/11; la regla, pura, en `lib/vallas/cuadros-de-sitio.ts`). Se
 * corre al listar, así que un sitio que se da de alta o se cambia a VALLA sale
 * en el módulo la próxima vez que alguien lo abre, sin migración ni botón.
 *
 * Escribe aunque quien lista solo tenga `inventario.ver`: no es una decisión
 * de esa persona, es lo que el inventario ya dice (el sitio ES una valla).
 *
 * Un candado por organización (`pg_advisory_xact_lock`) para que dos pantallas
 * abiertas a la vez no calculen lo mismo en paralelo; y aun sin él, el índice
 * único del número haría que la segunda no duplicara nada (`on conflict`).
 * Devuelve cuántos creó.
 */
export async function completarCuadrosDeSitiosValla(): Promise<number> {
  const tenant = await tenantActual()
  return withTenantTx(async (c) => {
    await c.query(`select pg_advisory_xact_lock(hashtext('vallas-cuadros:' || $1::text))`, [tenant])
    const [sitios, vallas] = await Promise.all([
      c.query(
        `select id, tipo_medio::text as tipo, caras, ancho, alto, estatus_comercial::text = 'BAJA' as baja
           from sitios where tenant_id = $1 and tipo_medio::text = 'VALLA'`,
        [tenant],
      ),
      c.query('select sitio_id, numero from vallas where tenant_id = $1', [tenant]),
    ])
    const nuevos = cuadrosFaltantes(
      sitios.rows.map((s) => ({
        id: s.id,
        tipoMedio: s.tipo,
        caras: s.caras == null ? null : Number(s.caras),
        ancho: num(s.ancho),
        alto: num(s.alto),
        baja: s.baja === true,
      })),
      vallas.rows.map((v) => ({ sitioId: v.sitio_id, numero: v.numero })),
    )
    let creados = 0
    for (const n of nuevos) {
      const r = await c.query(
        `insert into vallas (tenant_id, sitio_id, numero, ancho_m, alto_m, cara, notas)
         values ($1,$2,$3,$4,$5,$6,$7) on conflict do nothing`,
        [tenant, n.sitioId, n.numero, n.ancho, n.alto, n.cara, n.notas],
      )
      creados += r.rowCount ?? 0
    }
    return creados
  })
}

export const ORDEN_INVALIDO: Record<ProblemaOrden, string> = {
  ajena: 'Alguna de esas vallas no es de tu organización',
  mezcla: 'Solo se puede acomodar una fila: un sitio y una cara',
  incompleta: 'Falta acomodar alguna valla de esa fila; recarga e intenta de nuevo',
  'grupo-partido': 'Un grupo de vallas no se puede partir',
}

/**
 * Guarda el orden de UNA fila del plano (un sitio, una cara) escribiendo la
 * posición de todas sus vallas, de izquierda a derecha (dueño, 24/11: mover
 * con flechas desde el plano). La validación es `problemaDeOrden`, contra lo
 * que hay en la base dentro de la misma transacción (`for update`).
 */
export async function guardarOrdenDeFila(vallaIds: string[]): Promise<void> {
  const tenant = await tenantActual()
  await withTenantTx(async (c) => {
    const r = await c.query(
      `select id, sitio_id, cara, grupo_id, activo from vallas
        where tenant_id = $1
          and (sitio_id, coalesce(cara, 0)) in (
                select sitio_id, coalesce(cara, 0) from vallas where tenant_id = $1 and id = any($2::uuid[]))
        for update`,
      [tenant, vallaIds],
    )
    const problema = problemaDeOrden(
      r.rows.map((v) => ({ id: v.id, sitioId: v.sitio_id, cara: v.cara ?? null, grupoId: v.grupo_id ?? null, activo: v.activo !== false })),
      vallaIds,
    )
    if (problema) throw new VallaError(ORDEN_INVALIDO[problema], 400)
    for (const [i, id] of vallaIds.entries()) {
      await c.query('update vallas set posicion = $3 where id = $1 and tenant_id = $2', [id, tenant, i + 1])
    }
  })
}

async function sitioEsMio(sitioId: string): Promise<boolean> {
  const r = await q1<{ si: boolean }>('select exists (select 1 from sitios where id = $1 and tenant_id = $2) as si', [
    sitioId,
    await tenantActual(),
  ])
  return r?.si === true
}

export type DatosValla = {
  sitioId: string
  numero: string
  ancho: number
  alto: number
  cara?: number | null
  notas?: string | null
  activo?: boolean
  /** Después de esta valla la pared dobla (esquina); null = recta. */
  dobla?: Dobla | null
  /** Hueco de la pared (26/11). */
  silencio?: boolean
  /** Tarifa de lista mensual de la valla suelta (26/11); null = sin tarifa. */
  tarifaMensual?: number | null
  /** Separación hasta la siguiente valla, cm (30/11); null = sin medir. */
  huecoCm?: number | null
  /** VALLAS-CATORCENA (26/11) · la de lista por catorcena; null = sin ella. */
  tarifaCatorcenal?: number | null
  /** VALLAS-DIGITALES (17/12) · pantalla de DOOHmain propia; null = la del sitio. */
  doohmainPantalla?: string | null
}

export async function crearValla(d: DatosValla): Promise<Valla> {
  if (!(await sitioEsMio(d.sitioId))) throw new VallaError(SITIO_AJENO, 400)
  try {
    const rows = await q(
      `insert into vallas (tenant_id, sitio_id, numero, ancho_m, alto_m, cara, notas, dobla, silencio, tarifa_mensual, hueco_cm, tarifa_catorcenal, doohmain_pantalla)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning *`,
      [
        await tenantActual(), d.sitioId, normalizarNumero(d.numero), d.ancho, d.alto, d.cara ?? null, d.notas ?? null, d.dobla ?? null,
        d.silencio === true, d.silencio ? null : (d.tarifaMensual ?? null), d.huecoCm ?? null, d.silencio ? null : (d.tarifaCatorcenal ?? null),
        d.doohmainPantalla ?? null,
      ],
    )
    return rowToValla(rows[0])
  } catch (e) {
    if (esDuplicado(e)) throw new VallaError(VALLA_DUPLICADA)
    if (esFkRota(e)) throw new VallaError(SITIO_AJENO, 400)
    throw e
  }
}

export async function actualizarValla(id: string, d: Partial<DatosValla>): Promise<Valla | null> {
  if (d.sitioId !== undefined && !(await sitioEsMio(d.sitioId))) throw new VallaError(SITIO_AJENO, 400)
  // Un silencio no se vende: su tarifa se borra.
  if (d.silencio === true) d = { ...d, tarifaMensual: null, tarifaCatorcenal: null }
  // Si cambia de sitio o pasa a silencio estando en un grupo, el grupo dejaría
  // de cumplir sus reglas (un solo sitio; sin silencios).
  if (d.sitioId !== undefined || d.silencio === true) {
    const actual = await q1<{ grupo_id: string | null; sitio_id: string }>(
      'select grupo_id, sitio_id from vallas where id = $1 and tenant_id = $2',
      [id, await tenantActual()],
    )
    if (actual?.grupo_id) {
      if (d.silencio === true) throw new VallaError(SILENCIO_EN_GRUPO, 400)
      if (d.sitioId !== undefined && d.sitioId !== actual.sitio_id) {
        const otras = await q1<{ n: number }>(
          'select count(*)::int as n from vallas where tenant_id = $1 and grupo_id = $2 and id <> $3',
          [await tenantActual(), actual.grupo_id, id],
        )
        if ((otras?.n ?? 0) > 0) throw new VallaError(GRUPO_VARIOS_SITIOS, 400)
      }
    }
  }
  const cols: [keyof DatosValla, string, (v: any) => unknown][] = [
    ['sitioId', 'sitio_id', (v) => v],
    ['numero', 'numero', (v) => normalizarNumero(v)],
    ['ancho', 'ancho_m', (v) => v],
    ['alto', 'alto_m', (v) => v],
    ['cara', 'cara', (v) => v],
    ['notas', 'notas', (v) => v],
    ['activo', 'activo', (v) => v],
    ['dobla', 'dobla', (v) => v],
    ['silencio', 'silencio', (v) => v],
    ['tarifaMensual', 'tarifa_mensual', (v) => v],
    ['huecoCm', 'hueco_cm', (v) => v],
    ['tarifaCatorcenal', 'tarifa_catorcenal', (v) => v],
    ['doohmainPantalla', 'doohmain_pantalla', (v) => v],
  ]
  const vals: unknown[] = [id, await tenantActual()]
  const sets: string[] = []
  for (const [k, col, f] of cols) {
    if (d[k] === undefined) continue
    vals.push(f(d[k]))
    sets.push(`${col} = $${vals.length}`)
  }
  try {
    const rows = sets.length
      ? await q(`update vallas set ${sets.join(', ')} where id = $1 and tenant_id = $2 returning *`, vals)
      : await q('select * from vallas where id = $1 and tenant_id = $2', vals)
    return rows[0] ? rowToValla(rows[0]) : null
  } catch (e) {
    if (esDuplicado(e)) throw new VallaError(VALLA_DUPLICADA)
    if (esFkRota(e)) throw new VallaError(SITIO_AJENO, 400)
    throw e
  }
}

export async function borrarValla(id: string): Promise<boolean> {
  try {
    const rows = await q('delete from vallas where id = $1 and tenant_id = $2 returning id', [id, await tenantActual()])
    return rows.length > 0
  } catch (e) {
    // Vendida o reservada (`restrict`, 26/11): borrarla dejaría a la campaña
    // sin saber dónde estaba. Un 409 que lo dice, no un 500.
    if (esFkRota(e)) throw new VallaError(VALLA_VENDIDA)
    throw e
  }
}

// ─── Grupos ────────────────────────────────────────────────────────────────

export type DatosGrupo = {
  numero: string
  nombre?: string | null
  modo: ModoGrupo
  ancho?: number | null
  alto?: number | null
  notas?: string | null
  activo?: boolean
  vallaIds?: string[]
  /** Precio único mensual (solo tiene sentido en una_imagen; 26/11). */
  tarifaMensual?: number | null
  /** VALLAS-CATORCENA (26/11) · la de lista por catorcena; null = sin ella. */
  tarifaCatorcenal?: number | null
}

/** Deja en el grupo EXACTAMENTE estas vallas, en este orden. */
async function fijarMiembros(c: PoolClient, tenant: string | null, grupoId: string, vallaIds: string[]) {
  const unicas = [...new Set(vallaIds)]
  if (unicas.length) {
    const mias = await c.query('select id, sitio_id, silencio from vallas where tenant_id = $1 and id = any($2::uuid[])', [tenant, unicas])
    if (mias.rowCount !== unicas.length) throw new VallaError(VALLAS_AJENAS, 400)
    // Dueño, 26/11: un grupo vive en UN sitio, y un silencio no lleva imagen.
    if (new Set(mias.rows.map((v) => v.sitio_id)).size > 1) throw new VallaError(GRUPO_VARIOS_SITIOS, 400)
    if (mias.rows.some((v) => v.silencio === true)) throw new VallaError(SILENCIO_EN_GRUPO, 400)
  }
  await c.query(
    `update vallas set grupo_id = null, posicion = null
      where tenant_id = $1 and grupo_id = $2 and not (id = any($3::uuid[]))`,
    [tenant, grupoId, unicas],
  )
  for (const [i, vid] of unicas.entries()) {
    await c.query('update vallas set grupo_id = $3, posicion = $4 where id = $1 and tenant_id = $2', [vid, tenant, grupoId, i + 1])
  }
}

export async function crearGrupo(d: DatosGrupo): Promise<GrupoVallas> {
  const tenant = await tenantActual()
  try {
    return await withTenantTx(async (c) => {
      const r = await c.query(
        `insert into vallas_grupos (tenant_id, numero, nombre, modo, ancho_m, alto_m, notas, tarifa_mensual, tarifa_catorcenal)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *`,
        [tenant, normalizarNumero(d.numero), d.nombre ?? null, d.modo, d.ancho ?? null, d.alto ?? null, d.notas ?? null, d.tarifaMensual ?? null, d.tarifaCatorcenal ?? null],
      )
      if (d.vallaIds) await fijarMiembros(c, tenant, r.rows[0].id, d.vallaIds)
      return rowToGrupo(r.rows[0])
    })
  } catch (e) {
    if (esDuplicado(e)) throw new VallaError(GRUPO_DUPLICADO)
    throw e
  }
}

export async function actualizarGrupo(id: string, d: Partial<DatosGrupo>): Promise<GrupoVallas | null> {
  const tenant = await tenantActual()
  const cols: [keyof DatosGrupo, string, (v: any) => unknown][] = [
    ['numero', 'numero', (v) => normalizarNumero(v)],
    ['nombre', 'nombre', (v) => v],
    ['modo', 'modo', (v) => v],
    ['ancho', 'ancho_m', (v) => v],
    ['alto', 'alto_m', (v) => v],
    ['notas', 'notas', (v) => v],
    ['activo', 'activo', (v) => v],
    ['tarifaMensual', 'tarifa_mensual', (v) => v],
    ['tarifaCatorcenal', 'tarifa_catorcenal', (v) => v],
  ]
  try {
    return await withTenantTx(async (c) => {
      const vals: unknown[] = [id, tenant]
      const sets: string[] = []
      for (const [k, col, f] of cols) {
        if (d[k] === undefined) continue
        vals.push(f(d[k]))
        sets.push(`${col} = $${vals.length}`)
      }
      const r = sets.length
        ? await c.query(`update vallas_grupos set ${sets.join(', ')} where id = $1 and tenant_id = $2 returning *`, vals)
        : await c.query('select * from vallas_grupos where id = $1 and tenant_id = $2', vals)
      if (!r.rows[0]) return null
      if (d.vallaIds) await fijarMiembros(c, tenant, id, d.vallaIds)
      return rowToGrupo(r.rows[0])
    })
  } catch (e) {
    if (esDuplicado(e)) throw new VallaError(GRUPO_DUPLICADO)
    throw e
  }
}

/** Borra el grupo; sus vallas quedan sueltas (en la misma transacción). */
export async function borrarGrupo(id: string): Promise<boolean> {
  const tenant = await tenantActual()
  return withTenantTx(async (c) => {
    await c.query('update vallas set grupo_id = null, posicion = null where tenant_id = $1 and grupo_id = $2', [tenant, id])
    const r = await c.query('delete from vallas_grupos where id = $1 and tenant_id = $2 returning id', [id, tenant])
    return (r.rowCount ?? 0) > 0
  })
}

// ─── Categorías de competencia ─────────────────────────────────────────────

/** Recorta y quita repetidas (comparando normalizado), conservando la primera. */
export function limpiarMarcas(marcas: string[]): string[] {
  const vistas = new Set<string>()
  const out: string[] = []
  for (const m of marcas) {
    const t = m.trim().replace(/\s+/g, ' ')
    const n = normalizarMarca(t)
    if (!n || vistas.has(n)) continue
    vistas.add(n)
    out.push(t)
  }
  return out
}

/**
 * Siembra en una organización las categorías de competencia por omisión
 * (`lib/vallas/competencia-por-omision.ts`, decisión del dueño del 19/11).
 *
 * La llama el ALTA (`crearOrgConDueno`) con SU cliente de transacción y con
 * `app.tenant_id` ya fijado al tenant nuevo: si el alta se deshace, las
 * categorías se van con ella, y la RLS forzada de la tabla deja insertar
 * porque el tenant coincide. Recibe el `tenantId` explícito por eso mismo:
 * dentro del alta `tenantActual()` sería el de quien da de alta, no el nuevo.
 *
 * `on conflict do nothing`: una categoría con el mismo nombre se respeta.
 * Las organizaciones que ya existían las reciben por la migración
 * `20261119_vallas_sembrar_competencia_por_omision.sql`.
 */
export async function sembrarCompetenciaPorOmision(c: PoolClient, tenantId: string): Promise<void> {
  const nombres = CATEGORIAS_COMPETENCIA_POR_OMISION.map((k) => k.nombre)
  // Las marcas viajan como JSON: un `text[][]` exige que todas las filas midan
  // lo mismo, y aquí cada categoría trae un número distinto de marcas.
  const marcas = CATEGORIAS_COMPETENCIA_POR_OMISION.map((k) => JSON.stringify(k.marcas))
  await c.query(
    `insert into competencia_categorias (tenant_id, nombre, marcas)
     select $1, v.nombre, array(select e from jsonb_array_elements_text(v.marcas::jsonb) with ordinality as x(e, i) order by x.i)
       from unnest($2::text[], $3::text[]) with ordinality as v(nombre, marcas, orden)
      order by v.orden
     on conflict do nothing`,
    [tenantId, nombres, marcas],
  )
}

export async function listarCategorias(): Promise<CategoriaCompetencia[]> {
  const rows = await q(
    'select * from competencia_categorias where tenant_id = $1 order by activo desc, lower(nombre) asc',
    [await tenantActual()],
  )
  return rows.map(rowToCategoria)
}

export async function crearCategoria(d: { nombre: string; marcas: string[] }): Promise<CategoriaCompetencia> {
  try {
    const rows = await q(
      'insert into competencia_categorias (tenant_id, nombre, marcas) values ($1,$2,$3::text[]) returning *',
      [await tenantActual(), d.nombre.trim(), limpiarMarcas(d.marcas)],
    )
    return rowToCategoria(rows[0])
  } catch (e) {
    if (esDuplicado(e)) throw new VallaError(CATEGORIA_DUPLICADA)
    throw e
  }
}

export async function actualizarCategoria(
  id: string,
  d: { nombre?: string; marcas?: string[]; activo?: boolean },
): Promise<CategoriaCompetencia | null> {
  const vals: unknown[] = [id, await tenantActual()]
  const sets: string[] = []
  if (d.nombre !== undefined) {
    vals.push(d.nombre.trim())
    sets.push(`nombre = $${vals.length}`)
  }
  if (d.marcas !== undefined) {
    vals.push(limpiarMarcas(d.marcas))
    sets.push(`marcas = $${vals.length}::text[]`)
  }
  if (d.activo !== undefined) {
    vals.push(d.activo)
    sets.push(`activo = $${vals.length}`)
  }
  try {
    const rows = sets.length
      ? await q(`update competencia_categorias set ${sets.join(', ')} where id = $1 and tenant_id = $2 returning *`, vals)
      : await q('select * from competencia_categorias where id = $1 and tenant_id = $2', vals)
    return rows[0] ? rowToCategoria(rows[0]) : null
  } catch (e) {
    if (esDuplicado(e)) throw new VallaError(CATEGORIA_DUPLICADA)
    throw e
  }
}

// ─── Contexto para las reglas ──────────────────────────────────────────────

/** `valla_ids` vacío = la reserva ocupa el sitio entero (toda reserva sin `reserva_vallas`). */
type ReservaViva = { sitio_id: string; inicio: string; fin: string; campana_id: string; campana: string; marca: string | null; valla_ids: string[] }

/**
 * LAS reservas vivas que ocupan vallas: el criterio ÚNICO que comparten las
 * reglas (`contextoParaVerificar`) y el plano (`ocupacionDeVallas`), para que
 * «Verificar una marca» y el dibujo no puedan contar distinto.
 *
 * Viva = no cancelada, y si es tentativa, sin caducar. Solape INCLUSIVO
 * (tocarse un día ya ocupa). Solo sitios con alguna valla activa: las
 * reservas son por SITIO, y un sitio sin vallas no tiene nada que ocupar.
 * Una sola consulta para toda la organización, no una por sitio.
 */
async function reservasVivasEnSitiosConVallas(tenant: string | null, inicio: string, fin: string): Promise<ReservaViva[]> {
  return q<ReservaViva>(
    `select r.sitio_id, r.fecha_inicio::text as inicio, r.fecha_fin::text as fin,
            c.id as campana_id, c.nombre as campana,
            coalesce(nullif(btrim(c.marca), ''), cl.nombre) as marca,
            -- VALLAS-VENTA fase 3 · las vallas que ocupa, si la reserva lo sabe.
            (select coalesce(array_agg(rv.valla_id::text), '{}') from reserva_vallas rv
              where rv.reserva_id = r.id and rv.tenant_id = r.tenant_id) as valla_ids
       from reservas r
       join campanas c on c.id = r.campana_id and c.tenant_id = $1
       left join clientes cl on cl.id = c.cliente_id and cl.tenant_id = $1
      where r.tenant_id = $1
        and r.sitio_id in (select v.sitio_id from vallas v where v.tenant_id = $1 and v.activo)
        and r.estatus <> 'CANCELADA'
        and (r.estatus <> 'TENTATIVA' or r.expira_en is null or r.expira_en > now())
        and r.fecha_inicio <= $3::date and r.fecha_fin >= $2::date
      order by r.fecha_inicio asc, c.nombre asc, c.id asc`,
    [tenant, inicio, fin],
  )
}

/**
 * Para el plano (`GET /api/vallas/ocupacion`): qué campañas ocupan cada sitio
 * con vallas entre `desde` y `hasta`. Se devuelve por SITIO, no por valla,
 * porque es lo que la reserva sabe hoy; el plano lo extiende a sus cuadros.
 */
export async function ocupacionDeVallas(desde: string, hasta: string): Promise<OcupacionSitio[]> {
  const rows = await reservasVivasEnSitiosConVallas(await tenantActual(), desde, hasta)
  return rows.map((r) => ({
    sitioId: r.sitio_id,
    marca: r.marca ?? null,
    campanaId: r.campana_id,
    campanaNombre: r.campana,
    inicio: r.inicio,
    fin: r.fin,
    // VALLAS-VENTA fase 3 · solo cuando la reserva sabe sus vallas; sin el
    // campo = todas las del sitio, y la respuesta de siempre no cambia de forma.
    ...(r.valla_ids?.length ? { vallaIds: r.valla_ids } : {}),
  }))
}

/**
 * Lee de la base lo que las reglas necesitan para verificar una candidata.
 * `sitioIds` se expande a todas las vallas de esos sitios. Ids ajenos o
 * inexistentes simplemente no aparecen (la RLS y `tenant_id` los filtran).
 */
export async function contextoParaVerificar(
  c: Omit<Candidata, 'vallaIds'> & { vallaIds?: string[]; sitioIds?: string[] },
): Promise<ContextoVallas> {
  const tenant = await tenantActual()
  const { vallas, grupos } = await listarVallasYGrupos()
  // Un silencio (26/11) no es valla: no se ocupa ni compite.
  const activas = vallas.filter((v) => v.activo && !v.silencio)
  const pedidas = new Set(c.vallaIds ?? [])
  const sitiosPedidos = new Set(c.sitioIds ?? [])
  const vallaIds = activas.filter((v) => pedidas.has(v.id) || sitiosPedidos.has(v.sitioId)).map((v) => v.id)

  const reservas = await reservasVivasEnSitiosConVallas(tenant, c.inicio, c.fin)
  const ocupaciones: Ocupacion[] = []
  for (const r of reservas) {
    if (!r.marca) continue
    for (const v of activas) {
      if (v.sitioId !== r.sitio_id) continue
      // VALLAS-VENTA fase 3 · si la reserva sabe sus vallas, solo esas.
      if (r.valla_ids?.length && !r.valla_ids.includes(v.id)) continue
      ocupaciones.push({ vallaId: v.id, marca: r.marca, inicio: r.inicio, fin: r.fin, campanaId: r.campana_id, campanaNombre: r.campana })
    }
  }

  return {
    vallas: activas,
    grupos,
    categorias: await listarCategorias(),
    ocupaciones,
    candidata: { marca: c.marca, inicio: c.inicio, fin: c.fin, vallaIds, excluirCampanaId: c.excluirCampanaId ?? null },
  }
}
