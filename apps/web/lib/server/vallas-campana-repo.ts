import 'server-only'
import { q, withTenantTx } from './db'
import { tenantActual } from './tenant'
import { vallasActivas } from '@/lib/entorno'
import { piezasDeImpresion, type FilaVallaImpresion, type PiezaImpresion } from '@/lib/vallas/impresion'
import { lugaresEnPared, sonContiguas, type LugarEnPared } from '@/lib/vallas/pared'
import { rowToGrupo, rowToValla } from './vallas-repo'

// ============================================================================
//  QUÉ IMAGEN VA EN CADA VALLA DE UNA CAMPAÑA (dueño, 26/11) · fase 3 de la
//  venta por valla.
// ----------------------------------------------------------------------------
//  «Si se compra el sitio completo, poner qué imágenes van en cada sitio»: la
//  reserva de un sitio de vallas lleva sus vallas en `reserva_vallas`
//  (`20261126_vallas_venta_por_valla.sql`) y cada una su `creatividad_id`. Las
//  filas las escribe la generación de la campaña (`campanas-repo.ts`); aquí
//  solo se LEEN y se les pone imagen.
//
//  Un grupo de UNA SOLA IMAGEN lleva el MISMO creativo en todas sus vallas: el
//  servidor lo extiende al grupo entero, la pantalla no tiene que acordarse.
//
//  La organización la cuida la RLS de las dos tablas y el `tenant_id = $n` de
//  cada consulta; el creativo, además, tiene que ser de ESTA campaña (la FK de
//  `creatividad_id` es simple a propósito, ver la migración).
//
//  VALLAS-CORTE (dueño, 30/11) · «una imagen dividida en varios cuadros por
//  las vallas rentadas». Además del grupo de una sola imagen, la campaña puede
//  JUNTAR vallas contiguas de una reserva (`reserva_vallas.imagen_tramo`) para
//  ponerles una imagen que las cruza. Contiguas = seguidas en la misma fila de
//  la pared (`lib/vallas/pared.ts`, el orden del plano). Un grupo de una sola
//  imagen ya es una imagen: sus vallas no entran en un tramo (no hay media
//  imagen que juntar con otra).
// ============================================================================

export type VallaDeReserva = {
  vallaId: string
  numero: string
  posicion: number | null
  grupoId: string | null
  grupoNumero: string | null
  grupoModo: 'una_imagen' | 'separadas' | null
  creatividadId: string | null
  /** VALLAS-CORTE: mismo número = una imagen que cruza esas vallas. */
  imagenTramo: number | null
  /** ¿Se puede juntar con la SIGUIENTE de la lista? (seguidas en la pared, ninguna de un grupo una_imagen) */
  juntableConSiguiente: boolean
}
export type ReservaConVallas = { reservaId: string; sitioId: string; sitioNombre: string; vallas: VallaDeReserva[] }
export type CreativoAsignable = { id: string; nombre: string; estatus: string }
export type VallasDeCampana = { reservas: ReservaConVallas[]; creativos: CreativoAsignable[] }

export class VallasCampanaError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message)
  }
}
export const RESERVA_AJENA = 'Esa reserva no es de esta campaña'
export const VALLA_NO_RESERVADA = 'Esa valla no está en la reserva'
export const CREATIVO_AJENO = 'Ese creativo no es de esta campaña o ya no se puede usar'
export const TRAMO_NO_CONTIGUO = 'Para llevar una sola imagen, las vallas tienen que estar seguidas en la misma cara de la pared'
export const TRAMO_CON_GRUPO = 'Una valla de un grupo de una sola imagen ya lleva la imagen del grupo: no se junta con otras'
export const TRAMO_INEXISTENTE = 'Esas vallas no van juntas'

/** El lugar en la pared de las vallas de estos sitios (todas: las de en medio cuentan). */
async function paredDe(sitioIds: string[]): Promise<Map<string, LugarEnPared>> {
  if (sitioIds.length === 0) return new Map()
  const t = await tenantActual()
  const vallas = (await q<any>('select * from vallas where tenant_id = $1 and sitio_id = any($2::uuid[])', [t, sitioIds])).map(rowToValla)
  const gids = [...new Set(vallas.map((v) => v.grupoId).filter((g): g is string => !!g))]
  const grupos = gids.length
    ? (await q<any>('select * from vallas_grupos where tenant_id = $1 and id = any($2::uuid[])', [t, gids])).map(rowToGrupo)
    : []
  return lugaresEnPared(vallas, grupos)
}

const comparaNumero = (a: string, b: string) => a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' })

export async function vallasDeCampana(campanaId: string): Promise<VallasDeCampana> {
  const t = await tenantActual()
  const [filas, creativos] = await Promise.all([
    q<any>(
      `select r.id as reserva_id, r.sitio_id, s.nombre as sitio_nombre,
              v.id as valla_id, v.numero, v.posicion, rv.creatividad_id, rv.imagen_tramo,
              g.id as grupo_id, g.numero as grupo_numero, g.modo as grupo_modo
         from reservas r
         join reserva_vallas rv on rv.reserva_id = r.id and rv.tenant_id = r.tenant_id
         join vallas v on v.id = rv.valla_id and v.tenant_id = r.tenant_id
         join sitios s on s.id = r.sitio_id and s.tenant_id = r.tenant_id
         left join vallas_grupos g on g.id = v.grupo_id and g.tenant_id = r.tenant_id
        where r.campana_id = $1 and r.tenant_id = $2`,
      [campanaId, t],
    ),
    q<any>(
      `select id, nombre, estatus_validacion from creatividades
        where campana_id = $1 and tenant_id = $2 and retirado_en is null and estatus_validacion <> 'RECHAZADA'
        order by creado_en asc`,
      [campanaId, t],
    ),
  ])
  const porReserva = new Map<string, ReservaConVallas>()
  for (const f of filas) {
    const r: ReservaConVallas = porReserva.get(f.reserva_id) ?? { reservaId: f.reserva_id, sitioId: f.sitio_id, sitioNombre: f.sitio_nombre, vallas: [] }
    r.vallas.push({
      vallaId: f.valla_id,
      numero: f.numero,
      posicion: f.posicion ?? null,
      grupoId: f.grupo_id ?? null,
      grupoNumero: f.grupo_numero ?? null,
      grupoModo: f.grupo_modo ?? null,
      creatividadId: f.creatividad_id ?? null,
      imagenTramo: f.imagen_tramo ?? null,
      juntableConSiguiente: false,
    })
    porReserva.set(f.reserva_id, r)
  }
  // El orden de la PARED (el del plano), no el del número: es el orden en que
  // se corta la imagen, y el único en el que «seguidas» quiere decir algo.
  const pared = await paredDe([...new Set(filas.map((f: any) => f.sitio_id as string))])
  const enPared = (id: string) => pared.get(id)?.orden ?? Number.MAX_SAFE_INTEGER
  const sinGrupo = (v: VallaDeReserva) => !(v.grupoId && v.grupoModo === 'una_imagen')
  const reservas = [...porReserva.values()]
    .map((r) => {
      const vallas = r.vallas.sort((a, b) => enPared(a.vallaId) - enPared(b.vallaId) || comparaNumero(a.numero, b.numero))
      vallas.forEach((v, i) => {
        const sig = vallas[i + 1]
        v.juntableConSiguiente = !!sig && sinGrupo(v) && sinGrupo(sig) && sonContiguas([v.vallaId, sig.vallaId], pared)
      })
      return { ...r, vallas }
    })
    .sort((a, b) => a.sitioNombre.localeCompare(b.sitioNombre, 'es'))
  return {
    reservas,
    creativos: creativos.map((c) => ({ id: c.id, nombre: c.nombre, estatus: c.estatus_validacion })),
  }
}

/**
 * Pone (o quita, con `null`) la imagen de una valla de una reserva de ESTA
 * campaña. Si la valla es de un grupo de una sola imagen, la pone en todo el
 * grupo dentro de esa reserva. Todo en una transacción.
 */
export async function asignarImagenValla(
  campanaId: string,
  a: { reservaId: string; vallaId: string; creatividadId: string | null },
): Promise<void> {
  const t = await tenantActual()
  await withTenantTx(async (c) => {
    const r = await c.query('select 1 from reservas where id = $1 and campana_id = $2 and tenant_id = $3', [a.reservaId, campanaId, t])
    if (!r.rowCount) throw new VallasCampanaError(RESERVA_AJENA, 404)
    const v = await c.query(
      `select v.grupo_id, g.modo, rv.imagen_tramo from reserva_vallas rv
         join vallas v on v.id = rv.valla_id and v.tenant_id = rv.tenant_id
         left join vallas_grupos g on g.id = v.grupo_id and g.tenant_id = rv.tenant_id
        where rv.reserva_id = $1 and rv.valla_id = $2 and rv.tenant_id = $3`,
      [a.reservaId, a.vallaId, t],
    )
    if (!v.rowCount) throw new VallasCampanaError(VALLA_NO_RESERVADA, 404)
    if (a.creatividadId) {
      const cr = await c.query(
        `select 1 from creatividades
          where id = $1 and campana_id = $2 and tenant_id = $3 and retirado_en is null and estatus_validacion <> 'RECHAZADA'`,
        [a.creatividadId, campanaId, t],
      )
      if (!cr.rowCount) throw new VallasCampanaError(CREATIVO_AJENO, 400)
    }
    const { grupo_id: grupoId, modo, imagen_tramo: tramo } = v.rows[0]
    if (tramo != null) {
      // Una imagen que cruza vallas va en TODAS las del tramo (30/11).
      await c.query('update reserva_vallas set creatividad_id = $4 where reserva_id = $1 and tenant_id = $2 and imagen_tramo = $3', [
        a.reservaId,
        t,
        tramo,
        a.creatividadId,
      ])
    } else if (grupoId && modo === 'una_imagen') {
      await c.query(
        `update reserva_vallas rv set creatividad_id = $4
           from vallas v
          where rv.reserva_id = $1 and rv.tenant_id = $2 and v.id = rv.valla_id and v.tenant_id = rv.tenant_id and v.grupo_id = $3`,
        [a.reservaId, t, grupoId, a.creatividadId],
      )
    } else {
      await c.query('update reserva_vallas set creatividad_id = $4 where reserva_id = $1 and valla_id = $2 and tenant_id = $3', [
        a.reservaId,
        a.vallaId,
        t,
        a.creatividadId,
      ])
    }
  })
}

/**
 * VALLAS-CORTE (30/11) · junta `vallaIds` (2 o más, seguidas en la pared) de
 * una reserva de ESTA campaña en UNA imagen que las cruza. Si alguna ya iba
 * junta con otras, el tramo entero entra (así «juntar con la siguiente»
 * alarga un tramo sin tener que separarlo antes). La imagen es la primera que
 * ya tuviera alguna, en el orden de la pared; si ninguna tenía, queda sin
 * imagen. Devuelve el número de tramo.
 */
export async function juntarVallas(campanaId: string, a: { reservaId: string; vallaIds: string[] }): Promise<number> {
  const t = await tenantActual()
  const ids = [...new Set(a.vallaIds)]
  return withTenantTx(async (c) => {
    const r = await c.query('select sitio_id from reservas where id = $1 and campana_id = $2 and tenant_id = $3', [a.reservaId, campanaId, t])
    if (!r.rowCount) throw new VallasCampanaError(RESERVA_AJENA, 404)
    // `for update`: dos personas juntando a la vez no sacan el mismo número.
    const filas = (
      await c.query(
        `select rv.valla_id, rv.imagen_tramo, rv.creatividad_id, v.grupo_id, g.modo
           from reserva_vallas rv
           join vallas v on v.id = rv.valla_id and v.tenant_id = rv.tenant_id
           left join vallas_grupos g on g.id = v.grupo_id and g.tenant_id = rv.tenant_id
          where rv.reserva_id = $1 and rv.tenant_id = $2
          for update of rv`,
        [a.reservaId, t],
      )
    ).rows
    if (filas.filter((f: any) => ids.includes(f.valla_id)).length !== ids.length) throw new VallasCampanaError(VALLA_NO_RESERVADA, 404)
    const tramosPrevios = new Set(filas.filter((f: any) => ids.includes(f.valla_id) && f.imagen_tramo != null).map((f: any) => f.imagen_tramo))
    const elegidas = filas.filter((f: any) => ids.includes(f.valla_id) || tramosPrevios.has(f.imagen_tramo))
    if (elegidas.some((f: any) => f.grupo_id && f.modo === 'una_imagen')) throw new VallasCampanaError(TRAMO_CON_GRUPO)
    const todas = elegidas.map((f: any) => f.valla_id as string)
    const pared = await paredDe([r.rows[0].sitio_id])
    if (!sonContiguas(todas, pared)) throw new VallasCampanaError(TRAMO_NO_CONTIGUO)
    const tramo = Math.max(0, ...filas.map((f: any) => Number(f.imagen_tramo ?? 0))) + 1
    const enOrden = [...elegidas].sort((x: any, y: any) => (pared.get(x.valla_id)?.orden ?? 0) - (pared.get(y.valla_id)?.orden ?? 0))
    const imagen = enOrden.find((f: any) => f.creatividad_id)?.creatividad_id ?? null
    await c.query(
      `update reserva_vallas set imagen_tramo = $3, creatividad_id = $4
        where reserva_id = $1 and tenant_id = $2 and valla_id = any($5::uuid[])`,
      [a.reservaId, t, tramo, imagen, todas],
    )
    return tramo
  })
}

/** Separa un tramo: cada valla vuelve a su propia imagen (se queda con la que tenía). */
export async function separarVallas(campanaId: string, a: { reservaId: string; tramo: number }): Promise<void> {
  const t = await tenantActual()
  await withTenantTx(async (c) => {
    const r = await c.query('select 1 from reservas where id = $1 and campana_id = $2 and tenant_id = $3', [a.reservaId, campanaId, t])
    if (!r.rowCount) throw new VallasCampanaError(RESERVA_AJENA, 404)
    const u = await c.query('update reserva_vallas set imagen_tramo = null where reserva_id = $1 and tenant_id = $2 and imagen_tramo = $3', [
      a.reservaId,
      t,
      a.tramo,
    ])
    if (!u.rowCount) throw new VallasCampanaError(TRAMO_INEXISTENTE, 404)
  })
}

/**
 * VALLAS-VENTA · la impresión por valla (dueño, 26/11). Las piezas a imprimir
 * de cada campaña y sitio, con clave `campanaId:sitioId`: las vallas de sus
 * reservas vivas, con su medida (o la del grupo de una sola imagen) y su
 * imagen (`lib/vallas/impresion.ts` arma las piezas). Un sitio cuya reserva no
 * sabe sus vallas no aparece: se imprime por sitio, como siempre. Con Vallas
 * apagada, nada: la orden de impresión es la de antes.
 */
/**
 * `soloImpresas` (VALLAS-DIGITALES, 17/12): sin las vallas de una pantalla
 * DIGITAL, que no se imprimen. Lo pide Imprenta; el pendiente de creativo no,
 * porque cada valla digital sí necesita su imagen.
 */
export async function piezasPorCampanaYSitio(
  campanaIds: string[],
  opciones: { soloImpresas?: boolean } = {},
): Promise<Map<string, PiezaImpresion[]>> {
  const out = new Map<string, PiezaImpresion[]>()
  if (!vallasActivas() || campanaIds.length === 0) return out
  const filas = await q<any>(
    `select r.id as reserva_id, r.campana_id, r.sitio_id, v.id as valla_id, v.numero, v.ancho_m, v.alto_m, v.hueco_cm, rv.imagen_tramo,
            g.id as grupo_id, g.numero as grupo_numero, g.modo as grupo_modo,
            cr.id as creativo_id, cr.nombre as creativo_nombre
       from reservas r
       join reserva_vallas rv on rv.reserva_id = r.id and rv.tenant_id = r.tenant_id
       join vallas v on v.id = rv.valla_id and v.tenant_id = r.tenant_id
       left join vallas_grupos g on g.id = v.grupo_id and g.tenant_id = r.tenant_id
       left join creatividades cr on cr.id = rv.creatividad_id and cr.tenant_id = r.tenant_id
      where r.tenant_id = $1 and r.campana_id = any($2::uuid[]) and r.estatus <> 'CANCELADA'
        and ($3::boolean is not true or not exists (
              select 1 from sitios s where s.id = r.sitio_id and s.tenant_id = r.tenant_id
                 and s.tipo_medio = 'PANTALLA_DIGITAL'))`,
    [await tenantActual(), campanaIds, opciones.soloImpresas === true],
  )
  const num = (x: unknown) => (x == null ? null : Number(x))
  const pared = await paredDe([...new Set(filas.map((f: any) => f.sitio_id as string))])
  const porClave = new Map<string, FilaVallaImpresion[]>()
  for (const f of filas) {
    const clave = `${f.campana_id}:${f.sitio_id}`
    const l = porClave.get(clave) ?? []
    l.push({
      vallaId: f.valla_id,
      numero: f.numero,
      ancho: num(f.ancho_m),
      alto: num(f.alto_m),
      grupoId: f.grupo_id ?? null,
      grupoNumero: f.grupo_numero ?? null,
      grupoModo: f.grupo_modo ?? null,
      creativoId: f.creativo_id ?? null,
      creativoNombre: f.creativo_nombre ?? null,
      orden: pared.get(f.valla_id)?.orden ?? null,
      huecoCm: num(f.hueco_cm),
      // El número de tramo es POR RESERVA: dos reservas de la campaña en el
      // mismo sitio pueden tener cada una su tramo 1.
      imagenTramo: f.imagen_tramo == null ? null : `${f.reserva_id}:${f.imagen_tramo}`,
    })
    porClave.set(clave, l)
  }
  for (const [clave, l] of porClave) out.set(clave, piezasDeImpresion(l))
  return out
}
