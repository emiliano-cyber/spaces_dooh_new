import 'server-only'
import { q, withTenantTx } from './db'
import { tenantActual } from './tenant'
import { AppError } from './errores'
import type { ExcepcionSitio, TipoExcepcion } from '../sitio-excepciones'

// ============================================================================
//  lib/server/sitio-excepciones-repo.ts — SITIO-EXCEPCIONES (dueño, 26/11).
//  Tabla `sitio_excepciones` (`20261128_sitio_excepciones.sql`), una fila por
//  sitio y tipo. Quitar = borrar la fila; la historia va en `acciones`.
// ============================================================================

export const EXCEPCION_SOLO_MANDO = 'Solo el Dueño o un Administrador ponen o quitan una excepción'
export const EXCEPCION_SITIO_NO_EXISTE = 'La pantalla no existe.'

const fila = (r: any): ExcepcionSitio => ({
  tipo: r.tipo,
  motivo: r.motivo,
  usuarioNombre: r.usuario_nombre,
  creadoEn: r.creado_en instanceof Date ? r.creado_en.toISOString() : String(r.creado_en),
})

/** Todas las excepciones de la organización, por sitio. Una consulta. */
export async function excepcionesPorSitio(): Promise<Map<string, ExcepcionSitio[]>> {
  const rows = await q<any>(
    'select sitio_id, tipo, motivo, usuario_nombre, creado_en from sitio_excepciones where tenant_id = $1 order by tipo',
    [await tenantActual()],
  )
  const m = new Map<string, ExcepcionSitio[]>()
  for (const r of rows) (m.get(r.sitio_id) ?? m.set(r.sitio_id, []).get(r.sitio_id)!).push(fila(r))
  return m
}

/** Pone (o renueva el motivo de) una excepción. Devuelve el nombre del sitio. */
export async function ponerExcepcion(
  sitioId: string,
  tipo: TipoExcepcion,
  motivo: string,
  usuario: { id: string | null; nombre: string },
): Promise<{ sitio: string; excepcion: ExcepcionSitio }> {
  const tenant = await tenantActual()
  return withTenantTx(async (client) => {
    const s = (await client.query('select nombre from sitios where id = $1 and tenant_id = $2', [sitioId, tenant])).rows[0]
    if (!s) throw new AppError(EXCEPCION_SITIO_NO_EXISTE, 404)
    const r = (
      await client.query(
        `insert into sitio_excepciones (tenant_id, sitio_id, tipo, motivo, usuario_id, usuario_nombre)
         values ($1, $2, $3, $4, $5, $6)
         on conflict (sitio_id, tipo) do update
           set motivo = excluded.motivo, usuario_id = excluded.usuario_id,
               usuario_nombre = excluded.usuario_nombre, creado_en = now()
         returning tipo, motivo, usuario_nombre, creado_en`,
        [tenant, sitioId, tipo, motivo, usuario.id, usuario.nombre],
      )
    ).rows[0]
    return { sitio: s.nombre as string, excepcion: fila(r) }
  })
}

/** Quita una excepción. `null` si el sitio no la tenía (o no es de aquí). */
export async function quitarExcepcion(sitioId: string, tipo: TipoExcepcion): Promise<{ sitio: string } | null> {
  const tenant = await tenantActual()
  const r = await q<any>(
    `delete from sitio_excepciones e using sitios s
      where e.sitio_id = $1 and e.tipo = $2 and e.tenant_id = $3
        and s.id = e.sitio_id and s.tenant_id = e.tenant_id
      returning s.nombre`,
    [sitioId, tipo, tenant],
  )
  return r[0] ? { sitio: r[0].nombre as string } : null
}

/** De estos sitios, cuáles tienen la excepción. Para la competencia de marcas. */
export async function sitiosConExcepcion(tipo: TipoExcepcion, sitioIds: string[]): Promise<Set<string>> {
  if (!sitioIds.length) return new Set()
  const rows = await q<any>(
    'select sitio_id from sitio_excepciones where tenant_id = $1 and tipo = $2 and sitio_id = any($3::uuid[])',
    [await tenantActual(), tipo, sitioIds],
  )
  return new Set(rows.map((r) => String(r.sitio_id)))
}
