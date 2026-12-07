// ============================================================================
//  lib/server/cambios-programados-repo.ts — la tabla `cambios_creativo_programados`
//  (migración 20261207). Todo con `q()`: la empresa sale de la sesión en las
//  rutas y de `conEmpresa` en el barrido. Y, como en todo el repo, el
//  `tenant_id = $n` explícito como segunda capa sobre la RLS.
// ============================================================================

import { q, q1 } from './db'
import { tenantActual } from './tenant'
import type { CambioProgramado, EstadoCambio } from '@/lib/cambio-programado'

export interface CambioProgramadoFila extends CambioProgramado {
  creadoPor: string
  creadoPorNombre: string
  creadoEn: string
  terminadoEn: string | null
  resultado: string | null
}

const COLUMNAS = `id, campana_id, ejecutar_en, eliminar, aprobar, estado, intentos,
  creado_por, creado_por_nombre, creado_en, terminado_en, resultado`

type Fila = {
  id: string
  campana_id: string
  ejecutar_en: Date | string
  eliminar: string[]
  aprobar: string[]
  estado: EstadoCambio
  intentos: number
  creado_por: string
  creado_por_nombre: string
  creado_en: Date | string
  terminado_en: Date | string | null
  resultado: string | null
}

const iso = (v: Date | string) => (v instanceof Date ? v.toISOString() : new Date(v).toISOString())

function aCambio(r: Fila): CambioProgramadoFila {
  return {
    id: r.id,
    campanaId: r.campana_id,
    ejecutarEn: iso(r.ejecutar_en),
    eliminar: r.eliminar ?? [],
    aprobar: r.aprobar ?? [],
    estado: r.estado,
    intentos: Number(r.intentos),
    creadoPor: r.creado_por,
    creadoPorNombre: r.creado_por_nombre,
    creadoEn: iso(r.creado_en),
    terminadoEn: r.terminado_en ? iso(r.terminado_en) : null,
    resultado: r.resultado,
  }
}

async function empresa(): Promise<string> {
  const t = await tenantActual()
  if (!t) throw new Error('Sin empresa')
  return t
}

export async function crearCambioProgramado(d: {
  campanaId: string
  ejecutarEn: Date
  eliminar: string[]
  aprobar: string[]
  creadoPor: string
  creadoPorNombre: string
}): Promise<CambioProgramadoFila> {
  const t = await empresa()
  const r = await q1<Fila>(
    `insert into cambios_creativo_programados
       (tenant_id, campana_id, ejecutar_en, eliminar, aprobar, creado_por, creado_por_nombre)
     values ($1, $2, $3, $4::uuid[], $5::uuid[], $6, $7)
     returning ${COLUMNAS}`,
    [t, d.campanaId, d.ejecutarEn.toISOString(), d.eliminar, d.aprobar, d.creadoPor, d.creadoPorNombre],
  )
  if (!r) throw new Error('No se pudo programar el cambio')
  return aCambio(r)
}

/** Los de una campaña, el más reciente primero (los terminados, para el historial). */
export async function listarCambiosDeCampana(campanaId: string): Promise<CambioProgramadoFila[]> {
  const t = await empresa()
  const filas = await q<Fila>(
    `select ${COLUMNAS} from cambios_creativo_programados
      where campana_id = $1 and tenant_id = $2
      order by ejecutar_en desc limit 50`,
    [campanaId, t],
  )
  return filas.map(aCambio)
}

/** Cancela uno PENDIENTE. null = no existe, no es de esa campaña o ya no estaba pendiente. */
export async function cancelarCambioProgramado(
  campanaId: string,
  id: string,
  quien: string,
): Promise<CambioProgramadoFila | null> {
  const t = await empresa()
  const r = await q1<Fila>(
    `update cambios_creativo_programados
        set estado = 'CANCELADO', terminado_en = now(), resultado = $4
      where id = $1 and campana_id = $2 and tenant_id = $3 and estado = 'PENDIENTE'
      returning ${COLUMNAS}`,
    [id, campanaId, t, `Cancelado por ${quien}`.slice(0, 1000)],
  )
  return r ? aCambio(r) : null
}

/** Los PENDIENTES cuya hora ya llegó (los que van tarde también: se descartan). */
export async function pendientesVencidos(ahora: Date): Promise<CambioProgramadoFila[]> {
  const t = await empresa()
  const filas = await q<Fila>(
    `select ${COLUMNAS} from cambios_creativo_programados
      where tenant_id = $1 and estado = 'PENDIENTE' and ejecutar_en <= $2
      order by ejecutar_en limit 100`,
    [t, ahora.toISOString()],
  )
  return filas.map(aCambio)
}

/**
 * Se queda con el intento: suma uno SOLO si sigue PENDIENTE y con los mismos
 * intentos que se leyeron. Si otro proceso (o una cancelación) llegó antes,
 * no devuelve nada y no se corre. Dos ejecuciones del mismo cambio
 * republicarían dos veces.
 */
export async function reclamarIntento(id: string, intentosLeidos: number): Promise<boolean> {
  const t = await empresa()
  const r = await q<{ id: string }>(
    `update cambios_creativo_programados set intentos = intentos + 1
      where id = $1 and tenant_id = $2 and estado = 'PENDIENTE' and intentos = $3
      returning id`,
    [id, t, intentosLeidos],
  )
  return r.length === 1
}

export async function cerrarCambio(id: string, estado: EstadoCambio, resultado: string): Promise<void> {
  const t = await empresa()
  await q(
    `update cambios_creativo_programados
        set estado = $3, resultado = $4,
            terminado_en = case when $3 = 'PENDIENTE' then null else now() end
      where id = $1 and tenant_id = $2`,
    [id, t, estado, resultado.slice(0, 1000)],
  )
}

/** Los ids de creativos que siguen en la campaña (ni borrados ni retirados). */
export async function creativosVigentes(campanaId: string): Promise<Set<string>> {
  const t = await empresa()
  const filas = await q<{ id: string }>(
    `select id::text as id from creatividades
      where campana_id = $1 and tenant_id = $2 and retirado_en is null`,
    [campanaId, t],
  )
  return new Set(filas.map((f) => f.id))
}

/** Quien programó, tal como está HOY (pudo cambiar de rol o darse de baja). */
export async function personaHoy(
  usuarioId: string,
): Promise<{ id: string; nombre: string; email: string; rol: string; activo: boolean } | null> {
  const t = await empresa()
  return q1(
    `select id::text as id, nombre, email, rol::text as rol, activo
       from usuarios where id = $1 and tenant_id = $2`,
    [usuarioId, t],
  )
}

/** Los correos de los Dueños activos (a quien se avisa si algo sale mal). */
export async function correosDeDuenos(): Promise<{ email: string; nombre: string }[]> {
  const t = await empresa()
  return q(
    `select email, nombre from usuarios
      where tenant_id = $1 and rol::text = 'DUENO' and activo = true order by creado_en`,
    [t],
  )
}

/** Lo que hace falta de la campaña para validar la hora y la ventana. */
export async function campanaParaProgramar(campanaId: string): Promise<{
  id: string
  nombre: string
  /** `validacion_estatus`: solo se programa sobre una publicación APROBADA. */
  validacion: string | null
  tipo: string
  fechaInicio: string
  fechaFin: string
} | null> {
  const t = await empresa()
  return q1(
    `select id::text as id, nombre, validacion_estatus as validacion, tipo_campana::text as tipo,
            to_char(fecha_inicio, 'YYYY-MM-DD') as "fechaInicio",
            to_char(fecha_fin, 'YYYY-MM-DD') as "fechaFin"
       from campanas where id = $1 and tenant_id = $2`,
    [campanaId, t],
  )
}

/** Cada creativo vigente de la campaña con su estatus (para validar al programar). */
export async function estatusDeCreativos(campanaId: string): Promise<Map<string, string>> {
  const t = await empresa()
  const filas = await q<{ id: string; estatus: string }>(
    `select id::text as id, estatus_validacion as estatus from creatividades
      where campana_id = $1 and tenant_id = $2 and retirado_en is null`,
    [campanaId, t],
  )
  return new Map(filas.map((f) => [f.id, f.estatus]))
}
