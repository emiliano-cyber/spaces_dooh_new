// ============================================================================
//  space-eyes-espacio.ts — los datos y formatos de la pantalla Almacenamiento
//  (Space Eye 038, 9-dic-2026). Puro: sin red, para poder probarlo.
// ============================================================================

export type NivelEspacio = 'ok' | 'aviso' | 'critico'

export interface MesEspacio {
  mes: string
  fotos: number
  bytes: number
  protegidas: number
  desde: string | null
  hasta: string | null
  en_curso: boolean
  descargado_en: string | null
  descargado_por: string | null
  descargas: number
  respaldo_al_dia: boolean
  liberado_en: string | null
  liberado_por: string | null
  fotos_borradas: number
  se_puede_liberar: boolean
}

export interface ResumenEspacio {
  disco: { total: number; libre: number; disponible: number | null; uso_pct: number } | null
  fotos: { cantidad: number; bytes: number }
  ritmo_bytes_dia: number
  dias_para_llenar: number | null
  nivel: NivelEspacio
  meses: MesEspacio[]
  reglas: { aviso_pct: number; critico_pct: number; se_conservan: string }
}

const UNIDADES = ['B', 'KB', 'MB', 'GB', 'TB']

/** 6773174 → «6.5 MB» (con el separador decimal del idioma). Base 1024. */
export function formatoBytes(bytes: number, idioma = 'es'): string {
  let v = Math.max(0, Number(bytes) || 0)
  let u = 0
  while (v >= 1024 && u < UNIDADES.length - 1) {
    v /= 1024
    u++
  }
  const decimales = u === 0 || v >= 100 ? 0 : 1
  return `${v.toLocaleString(idioma, { maximumFractionDigits: decimales, minimumFractionDigits: decimales })} ${UNIDADES[u]}`
}

/** «2026-12» → «diciembre de 2026» en el idioma de quien lo lee. */
export function nombreDeMes(mes: string, idioma = 'es'): string {
  const [a, m] = mes.split('-').map(Number)
  if (!a || !m) return mes
  // Mediodía UTC del día 15: ninguna zona horaria lo pasa a otro mes.
  return new Date(Date.UTC(a, m - 1, 15, 12)).toLocaleDateString(idioma, { month: 'long', year: 'numeric', timeZone: 'UTC' })
}
