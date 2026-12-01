import 'server-only'
import { q } from './db'
import { tenantActual } from './tenant'
import { notificar } from './notificaciones-repo'
import { avisoDeCambioArte, lineaDeTiempo, soloFecha, DIAS_AVISO_CAMBIO_ARTE, type TramoAlAire } from '@/lib/cambios-arte'

// ============================================================================
//  lib/server/cambios-arte-repo.ts — CAMBIO-ARTE (dueño, 01/12): las fechas en
//  que hay que cambiar el arte de una campaña larga, y el historial de lo que
//  estuvo al aire. Solo recordatorio: el cambio se hace a mano.
//
//  Toda operación por id lleva `and tenant_id = $n` además de la RLS (la
//  convención del repo): una campaña o un recordatorio de otra organización da
//  null → 404, sin escribir nada.
// ============================================================================

export type CambioArte = {
  id: string
  campanaId: string
  fecha: string
  nota: string | null
  creadoPor: string | null
  creadoEn: string
  hechoEn: string | null
  hechoPor: string | null
}

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v == null ? null : String(v))

function rowToCambio(r: any): CambioArte {
  return {
    id: r.id,
    campanaId: r.campana_id,
    fecha: soloFecha(r.fecha),
    nota: r.nota ?? null,
    creadoPor: r.creado_por ?? null,
    creadoEn: iso(r.creado_en)!,
    hechoEn: iso(r.hecho_en),
    hechoPor: r.hecho_por ?? null,
  }
}

export async function listarCambiosArte(campanaId: string): Promise<CambioArte[]> {
  const rows = await q(
    'select * from campana_cambios_arte where campana_id = $1 and tenant_id = $2 order by fecha asc, creado_en asc',
    [campanaId, await tenantActual()],
  )
  return rows.map(rowToCambio)
}

/** null si la campaña no es de esta organización (→ 404). */
export async function crearCambioArte(
  campanaId: string,
  input: { fecha: string; nota: string | null },
  quien: string | null,
): Promise<CambioArte | null> {
  const rows = await q(
    `insert into campana_cambios_arte (tenant_id, campana_id, fecha, nota, creado_por)
     select c.tenant_id, c.id, $3::date, $4, $5 from campanas c where c.id = $1 and c.tenant_id = $2
     returning *`,
    [campanaId, await tenantActual(), input.fecha, input.nota, quien],
  )
  return rows[0] ? rowToCambio(rows[0]) : null
}

/** Marca (o desmarca) hecho. null si no existe en esta campaña y organización. */
export async function marcarCambioArte(campanaId: string, id: string, hecho: boolean, quien: string | null) {
  const rows = await q(
    `update campana_cambios_arte
        set hecho_en = case when $4 then coalesce(hecho_en, now()) else null end,
            hecho_por = case when $4 then coalesce(hecho_por, $5) else null end
      where id = $1 and campana_id = $2 and tenant_id = $3
      returning *`,
    [id, campanaId, await tenantActual(), hecho, quien],
  )
  return rows[0] ? rowToCambio(rows[0]) : null
}

export async function borrarCambioArte(campanaId: string, id: string): Promise<boolean> {
  const rows = await q('delete from campana_cambios_arte where id = $1 and campana_id = $2 and tenant_id = $3 returning id', [
    id,
    campanaId,
    await tenantActual(),
  ])
  return rows.length > 0
}

export type HistorialCreativo = {
  creatividadId: string
  esImagen: boolean
  tramos: (TramoAlAire & { esImagen: boolean })[]
}

/**
 * Por cada creativo de la campaña (retirados incluidos: también estuvieron al
 * aire), qué versiones tuvo y de cuándo a cuándo. Sin el arte (pesa ~1 MB por
 * fila): la imagen la sirve `/api/creativos/<id>/arte/?version=<v>`.
 */
export async function historialCreativos(campanaId: string): Promise<HistorialCreativo[]> {
  const tenant = await tenantActual()
  const creas = await q<any>(
    `select id, nombre, creado_en, retirado_en,
            (archivo_url like 'data:image%' or codigo ~ '<img[^>]+src="data:image/') as es_imagen
       from creatividades where campana_id = $1 and tenant_id = $2
      order by creado_en asc`,
    [campanaId, tenant],
  )
  const vers = await q<any>(
    `select id, creatividad_id, nombre, al_aire_desde, al_aire_hasta, reemplazado_por,
            (archivo_url like 'data:image%' or codigo ~ '<img[^>]+src="data:image/') as es_imagen
       from creatividad_versiones where campana_id = $1 and tenant_id = $2`,
    [campanaId, tenant],
  )
  return creas.map((c) => {
    const propias = vers.filter((v) => v.creatividad_id === c.id)
    const esImagenDe = new Map(propias.map((v) => [v.id as string, v.es_imagen === true]))
    const tramos = lineaDeTiempo(
      { id: c.id, nombre: c.nombre, creadoEn: iso(c.creado_en)!, retiradoEn: iso(c.retirado_en) },
      propias.map((v) => ({
        id: v.id,
        nombre: v.nombre,
        alAireDesde: iso(v.al_aire_desde)!,
        alAireHasta: iso(v.al_aire_hasta)!,
        reemplazadoPor: v.reemplazado_por ?? null,
      })),
    )
    return {
      creatividadId: c.id,
      esImagen: c.es_imagen === true,
      tramos: tramos.map((x) => ({ ...x, esImagen: x.versionId ? esImagenDe.get(x.versionId) ?? false : c.es_imagen === true })),
    }
  })
}

const ddmmaaaa = (f: string) => `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}`

/**
 * El barrido de los recordatorios: los cambios pendientes dentro de la
 * ventana (o atrasados) avisan por la campana y por correo (`notificar`, tipo
 * CAMPANA, con los canales de cada quien). `notificar` ya deja uno por día y
 * por texto, así que se puede llamar en cada lectura del estado (sin cron),
 * como las OT vencidas. «Hoy» es el de la base (la zona del negocio).
 */
export async function notificarCambiosDeArte(): Promise<number> {
  const tenant = await tenantActual()
  if (!tenant) return 0
  const rows = await q<any>(
    `select ca.fecha, c.id as campana_id, c.nombre as campana, current_date::text as hoy
       from campana_cambios_arte ca
       join campanas c on c.id = ca.campana_id and c.tenant_id = ca.tenant_id
      where ca.tenant_id = $1 and ca.hecho_en is null and ca.fecha <= current_date + $2::int`,
    [tenant, DIAS_AVISO_CAMBIO_ARTE],
  )
  let n = 0
  for (const r of rows) {
    const aviso = avisoDeCambioArte({ fecha: r.fecha, hecho: false }, r.hoy)
    if (!aviso) continue
    const fecha = ddmmaaaa(soloFecha(r.fecha))
    const [titulo, detalle, nivel] =
      aviso.motivo === 'HOY'
        ? ['Hoy toca cambiar el arte', `${r.campana}: cambiar el arte hoy`, 'warn' as const]
        : aviso.motivo === 'ATRASADO'
          ? ['Cambio de arte atrasado', `${r.campana}: tocaba cambiar el arte el ${fecha}`, 'warn' as const]
          : ['Cambio de arte próximo', `${r.campana}: cambiar el arte el ${fecha}`, 'info' as const]
    await notificar({ tipo: 'CAMPANA', nivel, titulo, detalle, link: `/campanas/${r.campana_id}` })
    n++
  }
  return n
}
