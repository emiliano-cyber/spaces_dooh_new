// ============================================================================
//  lib/server/doohmain-terminadas.ts — que lo que termina en SPACE OS deje de
//  reproducirse en DOOHmain (07/12).
//
//  Lo que pasó: una campaña terminó y su arte se siguió proyectando. DOOHmain
//  NO apaga una campaña al pasar su `end_date` (medido el 29/10 contra
//  `adv_004`: el status sigue `active`, y la pantalla la sigue pasando), y
//  SPACE OS solo le hablaba al PUBLICAR. El barrido que pasa la campaña a
//  COMPLETADA (`recomputarEstadoCampanas`) solo escribe en la base propia.
//
//  Decisión del dueño (07/12): al terminar se PAUSA, no se finaliza. La pausa
//  tiene vuelta; finalizar (lo que hace borrar el creativo) no. Y al extender
//  la campaña se manda la fecha nueva y se reanuda lo que se pausó al terminar
//  (`camposAlExtender`).
//
//  Cómo corre: como la sincronización de Space Eyes, al cargar el shell
//  (/api/estado), APARTE de la respuesta y con un respiro por empresa. No hay
//  cron de la aplicación; si nadie entra, la pausa llega con la primera carga.
//  La empresa se resuelve antes y las consultas la llevan explícita
//  (`qConTenant`): cuando corre, la respuesta ya salió. Las tablas del SDK no
//  tienen RLS, así que el tenant se filtra a mano por `creatividades`.
//
//  Solo se pausa un `active` CONFIRMADO por DOOHmain en esa misma pasada: si
//  no contesta, no se manda nada a ciegas y se reintenta en la siguiente.
// ============================================================================

import { qConTenant } from './db'
import { tenantActual } from './tenant'
import {
  actualizarCampanaEnDoohmain,
  cambiarEstadoEnDoohmain,
  consultarCampanasDoohmain,
  doohmainHabilitado,
} from './doohmain'
import { camposAlExtender, creativosAPausar, hoyEnMexico } from '../doohmain-estado'

// 15 min: cada pasada es una consulta a DOOHmain (y un proceso de Python).
// Lo que termina, termina a medianoche: no hace falta más seguido.
const RESPIRO_MS = 15 * 60_000
// Un tope para no armar una petición enorme en una base con años de historia.
// Van las más recientes primero, que son las que pueden seguir al aire.
const MAX_REVISAR = 300

const ultima = new Map<string, number>()
const enCurso = new Map<string, Promise<ResultadoPausa | null>>()

export interface ResultadoPausa {
  revisados: number
  pausados: number
}

type Fila = { creativo_id: string; auth: string; fecha_fin: string; campana: string; creativo: string }

async function pausarAhora(tenant: string, hoy: string): Promise<ResultadoPausa> {
  const filas = await qConTenant<Fila>(
    tenant,
    `select cr.id::text as creativo_id, rc.auth,
            to_char(c.fecha_fin, 'YYYY-MM-DD') as fecha_fin,
            c.nombre as campana, cr.nombre as creativo
       from creatividades cr
       join campanas c on c.id = cr.campana_id and c.tenant_id = cr.tenant_id
       join doohmain_remote_campaigns rc on rc.version = cr.id::text and rc.auth is not null
      where cr.tenant_id = $1
        and c.fecha_fin < $2::date
      order by c.fecha_fin desc
      limit ${MAX_REVISAR}`,
    [tenant, hoy],
  )
  if (!filas.length) return { revisados: 0, pausados: 0 }

  const r = await consultarCampanasDoohmain(filas.map((f) => f.auth))
  if (!r.ok) {
    console.error('[doohmain] no se pudo leer el estado para pausar lo terminado:', r.error)
    return { revisados: filas.length, pausados: 0 }
  }
  const aPausar = new Set(
    creativosAPausar(
      filas.map((f) => ({ creativoId: f.creativo_id, auth: f.auth, fechaFin: f.fecha_fin })),
      r.payload,
      hoy,
    ),
  )

  const pausados: Fila[] = []
  for (const f of filas) {
    if (!aPausar.has(f.creativo_id)) continue
    const x = await cambiarEstadoEnDoohmain(f.creativo_id, 'pause')
    if (x?.ok === true) pausados.push(f)
    else console.error(`[doohmain] no se pudo pausar ${f.creativo_id}:`, x?.error)
  }

  // Rastro en la bitácora: sin él, un arte que se bajó solo de la pantalla no
  // tendría explicación para quien lo busque. Un solo INSERT para todos.
  if (pausados.length) {
    try {
      await qConTenant(
        tenant,
        `insert into acciones (accion, entidad, usuario_id, usuario_nombre, tenant_id)
         select $1, entidad, null, 'Sistema', $3
           from unnest($2::text[]) as entidad`,
        [
          'Creativo pausado en DOOHmain al terminar su campaña',
          pausados.map((f) => `${f.campana} · ${f.creativo}`),
          tenant,
        ],
      )
    } catch (e) {
      console.error('[doohmain] la pausa se hizo pero no quedó en la bitácora:', e)
    }
  }
  return { revisados: filas.length, pausados: pausados.length }
}

/**
 * Pausa en DOOHmain los creativos de campañas que ya terminaron en SPACE OS.
 * Nunca lanza. `null` = no corrió (integración apagada, sin empresa, en
 * respiro o con otra pasada en curso).
 */
export async function pausarTerminadasEnDoohmain(
  opts: { tenant?: string | null; hoy?: string; forzar?: boolean } = {},
): Promise<ResultadoPausa | null> {
  try {
    if (!doohmainHabilitado()) return null
    const tenant = opts.tenant ?? (await tenantActual())
    if (!tenant) return null
    if (!opts.forzar && Date.now() - (ultima.get(tenant) ?? 0) < RESPIRO_MS) return null
    const curso = enCurso.get(tenant)
    if (curso) return await curso
    ultima.set(tenant, Date.now())
    const p = pausarAhora(tenant, opts.hoy ?? hoyEnMexico())
    enCurso.set(tenant, p)
    try {
      return await p
    } finally {
      enCurso.delete(tenant)
    }
  } catch (e) {
    console.error('[doohmain] pausar lo terminado:', e instanceof Error ? e.message : e)
    return null
  }
}

/**
 * Tras extender una campaña: la fecha nueva a cada creativo publicado y, si
 * se había pausado al terminar, de vuelta al aire. Sin esto la extensión solo
 * llegaba a DOOHmain si alguien volvía a publicar. Nunca lanza.
 */
export async function sincronizarExtensionEnDoohmain(
  campanaId: string,
  nuevaFechaFin: string,
  opts: { tenant?: string | null; hoy?: string } = {},
): Promise<void> {
  try {
    if (!doohmainHabilitado()) return
    const tenant = opts.tenant ?? (await tenantActual())
    if (!tenant) return
    const filas = await qConTenant<{ creativo_id: string; auth: string }>(
      tenant,
      `select cr.id::text as creativo_id, rc.auth
         from creatividades cr
         join doohmain_remote_campaigns rc on rc.version = cr.id::text and rc.auth is not null
        where cr.campana_id = $1 and cr.tenant_id = $2`,
      [campanaId, tenant],
    )
    if (!filas.length) return
    const r = await consultarCampanasDoohmain(filas.map((f) => f.auth))
    const hoy = opts.hoy ?? hoyEnMexico()
    for (const f of filas) {
      // Si DOOHmain no contestó, `camposAlExtender` con un payload vacío manda
      // solo la fecha: nunca reanuda a ciegas.
      const campos = camposAlExtender(r.ok ? r.payload : null, f.auth, nuevaFechaFin, hoy)
      if (!campos) continue
      const x = await actualizarCampanaEnDoohmain(f.auth, campos)
      if (x?.ok !== true) console.error(`[doohmain] extensión de ${f.creativo_id} no llegó:`, x?.error)
    }
  } catch (e) {
    console.error('[doohmain] sincronizar extensión:', e instanceof Error ? e.message : e)
  }
}
