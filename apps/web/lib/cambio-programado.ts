// ============================================================================
//  Cambio de creativo PROGRAMADO (pedido del dueño, 07/12) — núcleo puro.
// ----------------------------------------------------------------------------
//  «Actualizar campaña» (18/11, `lib/actualizar-campana.ts`) cambia los
//  creativos en el momento. Esto es lo mismo a una hora: mañana a las 9, o en
//  tres horas, sin que nadie tenga que estar ahí.
//
//  DOOHmain no lo resuelve solo: sus fechas son de DÍA (`start_date`,
//  `end_date`) y la franja (`start_time`/`end_time`) se repite cada día, así
//  que «a las 15:00 de hoy, este en vez de aquel» lo tiene que hacer SPACE OS
//  a esa hora, con el barrido del proceso (`lib/server/barrido-doohmain.ts`).
//
//  Cómo se parte para reusar lo que ya funciona:
//    · AL PROGRAMAR: se SUBEN los creativos nuevos y se dejan PENDIENTES. Así
//      no salen antes de hora: la republicación solo manda los aprobados, y
//      un «Volver a publicar» a mano no los adelanta. Se guarda qué se quita
//      y qué se aprueba, y quién lo decidió.
//    · A LA HORA: `ejecutarActualizacion` con ese plan y sin nada que subir —
//      el mismo orden eliminar → aprobar → publicar de «Actualizar campaña».
//
//  Aquí NO hay base ni DOOHmain: qué hora se acepta, qué toca ya, qué plan se
//  corre y en qué estado queda. Lo que falta (tabla, ruta, ventana y correr
//  los pasos sin sesión) está en vault/02-Backend/cambio-de-creativo-programado.md.
// ============================================================================

import type { PlanActualizacion } from './actualizar-campana'

/** Menos que esto no se programa: para eso está «Actualizar campaña» ahora. */
export const MARGEN_MINIMO_MS = 10 * 60_000
/** Si DOOHmain no contesta a la hora, se reintenta en las vueltas siguientes. */
export const MAX_INTENTOS = 3
/**
 * Decisión del dueño (07/12): si a la hora el servidor estaba apagado o
 * reiniciando y el cambio va MÁS de una hora tarde, no se hace — se descarta
 * y se avisa. Un creativo que entra horas después de lo pactado puede ser
 * peor que no cambiarlo.
 */
export const LIMITE_TARDE_MS = 60 * 60_000

export type EstadoCambio = 'PENDIENTE' | 'HECHO' | 'FALLIDO' | 'CANCELADO' | 'DESCARTADO'

export interface CambioProgramado {
  id: string
  campanaId: string
  /** Instante ISO (con zona). */
  ejecutarEn: string
  estado: EstadoCambio
  intentos: number
  eliminar: string[]
  /** Ids de creativos ya subidos (PENDIENTES) que se aprueban a la hora. */
  aprobar: string[]
}

export type ProblemaHora = 'invalida' | 'pasada' | 'muy-pronto' | 'antes-del-inicio' | 'despues-del-fin'

function diaEnZona(instante: Date, zona: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(instante)
}

/**
 * ¿Se puede programar el cambio a esa hora? El día se cuenta en la zona del
 * negocio, no en la del servidor: las 23:30 del último día en México ya son
 * el día siguiente en UTC, y siguen siendo campaña.
 */
export function revisarHoraProgramada(
  ejecutarEn: Date,
  ahora: Date,
  campana: { fechaInicio: string; fechaFin: string },
  zona: string,
): ProblemaHora | null {
  if (Number.isNaN(ejecutarEn.getTime())) return 'invalida'
  const falta = ejecutarEn.getTime() - ahora.getTime()
  if (falta < 0) return 'pasada'
  if (falta < MARGEN_MINIMO_MS) return 'muy-pronto'
  const dia = diaEnZona(ejecutarEn, zona)
  if (dia < campana.fechaInicio) return 'antes-del-inicio'
  if (dia > campana.fechaFin) return 'despues-del-fin'
  return null
}

/**
 * La misma regla, en la pantalla y con la hora del campo `datetime-local` tal
 * cual (hora del navegador, sin zona). Vacío = todavía no hay nada que decir.
 *
 * Existe por un fallo visto en el navegador el 07/12: la pantalla subía el
 * creativo nuevo y DESPUÉS el servidor rechazaba la hora, y el creativo se
 * quedaba pendiente sin cambio que lo aprobara. El servidor sigue mandando;
 * esto solo evita subir nada con una hora que de todos modos va a rechazar.
 */
export function revisarHoraLocal(
  horaCampo: string,
  ahora: Date,
  campana: { fechaInicio: string; fechaFin: string },
  zona: string,
): ProblemaHora | null {
  if (!horaCampo) return null
  return revisarHoraProgramada(new Date(horaCampo), ahora, campana, zona)
}

/**
 * Los que tocan en esta vuelta: PENDIENTES con la hora ya cumplida, el más
 * viejo primero. Uno por campaña: dos cambios de la misma campaña en la misma
 * vuelta se pisarían (los dos republican); el segundo va en la siguiente.
 */
export function cambiosParaEjecutar<T extends CambioProgramado>(lista: T[], ahora: Date): T[] {
  const vistas = new Set<string>()
  const t = ahora.getTime()
  return lista
    .filter((c) => c.estado === 'PENDIENTE' && Date.parse(c.ejecutarEn) <= t && !vaTarde(c, t))
    .sort((a, b) => Date.parse(a.ejecutarEn) - Date.parse(b.ejecutarEn))
    .filter((c) => {
      if (vistas.has(c.campanaId)) return false
      vistas.add(c.campanaId)
      return true
    })
}

/**
 * El plan que se corre a la hora, con lo que sigue existiendo. Si alguien
 * borró a mano un creativo que se iba a quitar, se ignora. Si el que se borró
 * es el NUEVO, no se corre nada: quitar el viejo dejaría la pantalla vacía.
 */
export function planAlEjecutar(
  guardado: { eliminar: string[]; aprobar: string[] },
  existentes: Set<string>,
): PlanActualizacion | 'sin-creativo-nuevo' {
  const aprobar = guardado.aprobar.filter((id) => existentes.has(id))
  if (guardado.aprobar.length > 0 && aprobar.length < guardado.aprobar.length) return 'sin-creativo-nuevo'
  return {
    eliminar: guardado.eliminar.filter((id) => existentes.has(id)),
    aprobarExistentes: aprobar,
    nuevos: [],
  }
}

/** En qué queda tras un intento. `intentosPrevios` sin contar éste. */
export function estadoTrasIntento(ok: boolean, intentosPrevios: number): EstadoCambio {
  if (ok) return 'HECHO'
  return intentosPrevios + 1 >= MAX_INTENTOS ? 'FALLIDO' : 'PENDIENTE'
}

function vaTarde(c: CambioProgramado, ahora: number): boolean {
  return ahora - Date.parse(c.ejecutarEn) > LIMITE_TARDE_MS
}

/** Los PENDIENTES que van más de una hora tarde: se descartan sin correr. */
export function cambiosADescartar<T extends CambioProgramado>(lista: T[], ahora: Date): T[] {
  const t = ahora.getTime()
  return lista.filter((c) => c.estado === 'PENDIENTE' && vaTarde(c, t))
}
