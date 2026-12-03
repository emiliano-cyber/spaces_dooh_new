// ============================================================================
//  lib/vallas/catorcenas.ts — EL CALENDARIO DE CATORCENAS (dueño, 26/11).
// ----------------------------------------------------------------------------
//  Las vallas se venden por catorcena con un CALENDARIO FIJO NUMERADO, como
//  en la industria: «Catorcena 18 de 2026 = 01/09 al 14/09/2026» (la pantalla
//  de la competencia que trajo el dueño). Todas las campañas arrancan y
//  terminan en los mismos cortes, y eso es lo que hace que la disponibilidad
//  de una valla cuadre: no quedan huecos de tres días entre dos ventas.
//
//  LA REGLA, que es una sola: una cadena continua de bloques de 14 días a
//  partir de un ANCLA; cada catorcena se numera dentro del año en que EMPIEZA
//  (la primera que empieza en el año es la 1). El ancla sale del dato del
//  dueño: si la 18 de 2026 empieza el 01/09/2026, la 1 empezó 17 × 14 = 238
//  días antes, el 06/01/2026.
//
//  Como 365 no es múltiplo de 14, cada tantos años uno tiene 27 catorcenas en
//  vez de 26 (la cadena no se reinicia). Si el calendario del dueño hiciera
//  otra cosa ese año, el ajuste es aquí y solo aquí.
//
//  Puro y en fechas 'YYYY-MM-DD' (UTC por dentro): una fecha `date` como
//  `Date` local se corre un día en México.
// ============================================================================

/** El primer día de la catorcena 1 de 2026 (de «la 18 = 01/09/2026»). */
export const ANCLA_CATORCENAS = '2026-01-06'
const DIA = 86_400_000

const aMs = (f: string) => Date.UTC(Number(f.slice(0, 4)), Number(f.slice(5, 7)) - 1, Number(f.slice(8, 10)))
const aFecha = (ms: number) => new Date(ms).toISOString().slice(0, 10)

export type Catorcena = {
  anio: number
  numero: number
  /** 'YYYY-MM-DD', inclusivas: 14 días exactos. */
  inicio: string
  fin: string
}

/** El índice en la cadena (0 = la que empieza en el ancla; puede ser negativo). */
function indiceDe(fecha: string): number {
  return Math.floor((aMs(fecha) - aMs(ANCLA_CATORCENAS)) / (14 * DIA))
}

function porIndice(i: number): Catorcena {
  const inicioMs = aMs(ANCLA_CATORCENAS) + i * 14 * DIA
  const inicio = aFecha(inicioMs)
  const anio = Number(inicio.slice(0, 4))
  // La 1 del año es la primera de la cadena que empieza en ese año.
  const primeraDelAnio = Math.ceil((Date.UTC(anio, 0, 1) - aMs(ANCLA_CATORCENAS)) / (14 * DIA))
  return { anio, numero: i - primeraDelAnio + 1, inicio, fin: aFecha(inicioMs + 13 * DIA) }
}

/** La catorcena que contiene esa fecha. */
export function catorcenaDe(fecha: string): Catorcena {
  return porIndice(indiceDe(fecha))
}

/** La catorcena `numero` de `anio`, o null si ese año no tiene tantas. */
export function catorcena(anio: number, numero: number): Catorcena | null {
  if (!Number.isInteger(numero) || numero < 1) return null
  const primera = Math.ceil((Date.UTC(anio, 0, 1) - aMs(ANCLA_CATORCENAS)) / (14 * DIA))
  const c = porIndice(primera + numero - 1)
  return c.anio === anio ? c : null
}

/** Todas las catorcenas que EMPIEZAN en `anio`, en orden. */
export function catorcenasDelAnio(anio: number): Catorcena[] {
  const out: Catorcena[] = []
  for (let n = 1; ; n++) {
    const c = catorcena(anio, n)
    if (!c) return out
    out.push(c)
  }
}

/**
 * ¿El periodo [inicio, fin] cae exacto en cortes de catorcena? Devuelve
 * cuántas catorcenas abarca, o null si arranca o termina a media catorcena.
 */
export function catorcenasEnPeriodo(inicio: string, fin: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio) || !/^\d{4}-\d{2}-\d{2}$/.test(fin) || fin < inicio) return null
  const a = catorcenaDe(inicio)
  const b = catorcenaDe(fin)
  if (a.inicio !== inicio || b.fin !== fin) return null
  return indiceDe(fin) - indiceDe(inicio) + 1
}

/** «18/2026». */
export const etiquetaCatorcena = (c: Pick<Catorcena, 'anio' | 'numero'>) => `${c.numero}/${c.anio}`
