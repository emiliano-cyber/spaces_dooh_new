// ============================================================================
//  lib/cambios-arte.ts — CAMBIAR EL ARTE EN CAMPAÑAS LARGAS (CAMBIO-ARTE,
//  dueño 01/12). Puro: sin BD ni `new Date()` dentro, para probarlo el día que
//  se quiera (mismo patrón que `recordatorios-contratos.ts`).
// ----------------------------------------------------------------------------
//  El dueño eligió SOLO RECORDATORIO: el cambio se sigue haciendo a mano
//  (reemplazar en Creativos, o una orden de impresión nueva); la app avisa.
//
//   · PROXIMO  — faltan 1 a DIAS_AVISO_CAMBIO_ARTE días: «prepara el arte».
//   · HOY      — es el día.
//   · ATRASADO — pasó y nadie lo marcó hecho. Se sigue avisando mientras siga
//     así: dejar de avisar justo cuando más falta haría sería al revés.
//
//  Y el HISTORIAL: al reemplazar, la versión anterior queda en
//  `creatividad_versiones` con sus fechas; `lineaDeTiempo` arma, para un
//  creativo, qué estuvo al aire y de cuándo a cuándo.
// ============================================================================

export const DIAS_AVISO_CAMBIO_ARTE = 3

export type MotivoCambioArte = 'PROXIMO' | 'HOY' | 'ATRASADO'

// Un Date de Postgres (`date`) llega como medianoche LOCAL: se descompone por
// sus partes locales; con toISOString() se correría un día al oeste de UTC.
export function soloFecha(v: string | Date): string {
  if (v instanceof Date) {
    const p = (n: number) => String(n).padStart(2, '0')
    return `${v.getFullYear()}-${p(v.getMonth() + 1)}-${p(v.getDate())}`
  }
  return String(v).slice(0, 10)
}

const diasEntre = (desde: string, hasta: string) =>
  Math.round((Date.UTC(+hasta.slice(0, 4), +hasta.slice(5, 7) - 1, +hasta.slice(8, 10)) -
    Date.UTC(+desde.slice(0, 4), +desde.slice(5, 7) - 1, +desde.slice(8, 10))) / 86_400_000)

/** ¿Hay que avisar hoy de este cambio? `hoy` en `AAAA-MM-DD`. */
export function avisoDeCambioArte(
  c: { fecha: string | Date; hecho: boolean },
  hoy: string,
): { motivo: MotivoCambioArte; dias: number } | null {
  if (c.hecho) return null
  const dias = diasEntre(hoy, soloFecha(c.fecha))
  if (dias < 0) return { motivo: 'ATRASADO', dias }
  if (dias === 0) return { motivo: 'HOY', dias }
  if (dias <= DIAS_AVISO_CAMBIO_ARTE) return { motivo: 'PROXIMO', dias }
  return null
}

export type TramoAlAire = {
  nombre: string
  desde: string
  /** null = sigue al aire. */
  hasta: string | null
  actual: boolean
  /** La versión guardada (para ver su arte); null = el contenido de hoy. */
  versionId: string | null
  reemplazadoPor: string | null
}

/**
 * Qué estuvo al aire de un creativo, de lo más viejo a lo de hoy. La versión
 * de hoy arranca cuando se reemplazó la última guardada (o cuando se creó) y
 * termina si el creativo se retiró.
 */
export function lineaDeTiempo(
  creativo: { id: string; nombre: string; creadoEn: string; retiradoEn: string | null },
  versiones: { id: string; nombre: string; alAireDesde: string; alAireHasta: string; reemplazadoPor: string | null }[],
): TramoAlAire[] {
  const viejas = [...versiones].sort((a, b) => a.alAireHasta.localeCompare(b.alAireHasta))
  const out: TramoAlAire[] = viejas.map((v) => ({
    nombre: v.nombre,
    desde: v.alAireDesde,
    hasta: v.alAireHasta,
    actual: false,
    versionId: v.id,
    reemplazadoPor: v.reemplazadoPor,
  }))
  out.push({
    nombre: creativo.nombre,
    desde: viejas.length ? viejas[viejas.length - 1].alAireHasta : creativo.creadoEn,
    hasta: creativo.retiradoEn,
    actual: !creativo.retiradoEn,
    versionId: null,
    reemplazadoPor: null,
  })
  return out
}
