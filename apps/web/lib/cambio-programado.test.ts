import { describe, it, expect } from 'vitest'
import {
  revisarHoraProgramada,
  cambiosParaEjecutar,
  cambiosADescartar,
  planAlEjecutar,
  estadoTrasIntento,
  MARGEN_MINIMO_MS,
  MAX_INTENTOS,
  LIMITE_TARDE_MS,
  revisarHoraLocal,
  type CambioProgramado,
} from './cambio-programado'

// ============================================================================
//  07/12 · cambiar el creativo de una campaña MAÑANA o en unas horas, sin que
//  nadie tenga que estar ahí. Aquí solo el núcleo puro: qué hora se acepta,
//  qué cambios tocan ya, y qué plan se corre cuando toca.
// ============================================================================

const ZONA = 'America/Mexico_City'
// 7 dic 2026, 12:00 en México (UTC-6).
const AHORA = new Date('2026-12-07T18:00:00Z')
const CAMPANA = { fechaInicio: '2026-12-01', fechaFin: '2026-12-20' }

describe('revisarHoraProgramada', () => {
  it('acepta mañana a las 9:00 y dentro de 3 horas', () => {
    expect(revisarHoraProgramada(new Date('2026-12-08T15:00:00Z'), AHORA, CAMPANA, ZONA)).toBeNull()
    expect(revisarHoraProgramada(new Date(AHORA.getTime() + 3 * 3600_000), AHORA, CAMPANA, ZONA)).toBeNull()
  })

  it('rechaza una hora que ya pasó', () => {
    expect(revisarHoraProgramada(new Date(AHORA.getTime() - 60_000), AHORA, CAMPANA, ZONA)).toBe('pasada')
  })

  it('rechaza menos del margen mínimo: para eso está «Actualizar» ahora', () => {
    expect(revisarHoraProgramada(new Date(AHORA.getTime() + MARGEN_MINIMO_MS - 1), AHORA, CAMPANA, ZONA)).toBe(
      'muy-pronto',
    )
  })

  it('rechaza un día después del fin, contado en la zona del negocio', () => {
    // 21 dic 01:00 en México = 21 dic 07:00 UTC → ya no es campaña.
    expect(revisarHoraProgramada(new Date('2026-12-21T07:00:00Z'), AHORA, CAMPANA, ZONA)).toBe('despues-del-fin')
    // 20 dic 23:30 en México = 21 dic 05:30 UTC → TODAVÍA es el último día.
    expect(revisarHoraProgramada(new Date('2026-12-21T05:30:00Z'), AHORA, CAMPANA, ZONA)).toBeNull()
  })

  it('una hora inválida no se acepta', () => {
    expect(revisarHoraProgramada(new Date('no'), AHORA, CAMPANA, ZONA)).toBe('invalida')
  })
})

const cambio = (
  id: string,
  ejecutarEn: string,
  estado: CambioProgramado['estado'] = 'PENDIENTE',
  campanaId = `c-${id}`,
): CambioProgramado => ({
  id,
  campanaId,
  ejecutarEn,
  estado,
  intentos: 0,
  eliminar: [],
  aprobar: [],
})

describe('cambiosParaEjecutar', () => {
  it('solo los PENDIENTES cuya hora ya llegó, el más viejo primero', () => {
    const lista = [
      cambio('futuro', '2026-12-07T19:00:00Z'),
      cambio('b', '2026-12-07T17:30:00Z'),
      cambio('a', '2026-12-07T17:00:00Z'),
      cambio('justo', '2026-12-07T18:00:00Z'),
      cambio('hecho', '2026-12-07T16:00:00Z', 'HECHO'),
      cambio('cancelado', '2026-12-07T16:00:00Z', 'CANCELADO'),
    ]
    expect(cambiosParaEjecutar(lista, AHORA).map((c) => c.id)).toEqual(['a', 'b', 'justo'])
  })

  it('dos cambios de la MISMA campaña: solo el más viejo en esta vuelta', () => {
    const lista = [
      cambio('x2', '2026-12-07T17:10:00Z', 'PENDIENTE', 'c-x'),
      cambio('x1', '2026-12-07T17:00:00Z', 'PENDIENTE', 'c-x'),
    ]
    expect(cambiosParaEjecutar(lista, AHORA).map((c) => c.id)).toEqual(['x1'])
  })
})

describe('cambiosParaEjecutar · más de 1 h tarde (decisión del dueño, 07/12)', () => {
  it('lo que va más de una hora tarde NO se ejecuta: se descarta', () => {
    const tarde = cambio('tarde', new Date(AHORA.getTime() - LIMITE_TARDE_MS - 60_000).toISOString())
    const aTiempo = cambio('a-tiempo', new Date(AHORA.getTime() - LIMITE_TARDE_MS + 60_000).toISOString())
    expect(cambiosParaEjecutar([tarde, aTiempo], AHORA).map((c) => c.id)).toEqual(['a-tiempo'])
    expect(cambiosADescartar([tarde, aTiempo], AHORA).map((c) => c.id)).toEqual(['tarde'])
  })

  it('el límite es una hora', () => {
    expect(LIMITE_TARDE_MS).toBe(60 * 60_000)
  })

  it('solo se descartan PENDIENTES', () => {
    const hecho = cambio('hecho', '2026-12-07T10:00:00Z', 'HECHO')
    expect(cambiosADescartar([hecho], AHORA)).toEqual([])
  })
})

describe('planAlEjecutar', () => {
  it('quita, aprueba los nuevos y no sube nada (ya se subieron al programar)', () => {
    const r = planAlEjecutar({ eliminar: ['viejo'], aprobar: ['nuevo'] }, new Set(['viejo', 'nuevo']))
    expect(r).toEqual({ eliminar: ['viejo'], aprobarExistentes: ['nuevo'], nuevos: [] })
  })

  it('ignora lo que alguien borró mientras esperaba', () => {
    const r = planAlEjecutar({ eliminar: ['viejo', 'ya-no'], aprobar: ['nuevo'] }, new Set(['viejo', 'nuevo']))
    expect(r).toEqual({ eliminar: ['viejo'], aprobarExistentes: ['nuevo'], nuevos: [] })
  })

  it('si el creativo nuevo ya no existe, NO quita el viejo: la pantalla no se queda vacía', () => {
    expect(planAlEjecutar({ eliminar: ['viejo'], aprobar: ['borrado'] }, new Set(['viejo']))).toBe(
      'sin-creativo-nuevo',
    )
  })
})

describe('estadoTrasIntento', () => {
  it('bien → HECHO', () => {
    expect(estadoTrasIntento(true, 0)).toBe('HECHO')
  })
  it('mal → sigue PENDIENTE hasta agotar los intentos, luego FALLIDO', () => {
    expect(estadoTrasIntento(false, 0)).toBe('PENDIENTE')
    expect(estadoTrasIntento(false, MAX_INTENTOS - 1)).toBe('FALLIDO')
  })
})

// 07/12, probado en el navegador: la pantalla subía el creativo nuevo ANTES
// de que el servidor rechazara la hora, y lo dejaba pendiente y huérfano. La
// misma regla tiene que correr en la pantalla, con la hora del campo tal cual.
describe('revisarHoraLocal (la hora del campo, antes de subir nada)', () => {
  // El campo `datetime-local` da la hora del NAVEGADOR sin zona: se arma igual
  // aquí, desde una fecha local, para que la prueba no dependa del huso.
  const ahora = new Date(2026, 11, 7, 12, 0)
  const campo = (min: number) => {
    const d = new Date(ahora.getTime() + min * 60_000)
    const p = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
  }
  const campana = { fechaInicio: '2026-12-01', fechaFin: '2026-12-20' }
  const zona = Intl.DateTimeFormat().resolvedOptions().timeZone
  it('sin hora todavía → nada que decir (el botón ya está apagado)', () => {
    expect(revisarHoraLocal('', ahora, campana, zona)).toBeNull()
  })
  it('a 5 minutos → muy-pronto; a 11 → bien', () => {
    expect(revisarHoraLocal(campo(5), ahora, campana, zona)).toBe('muy-pronto')
    expect(revisarHoraLocal(campo(11), ahora, campana, zona)).toBeNull()
  })
  it('pasada, o después del fin de la campaña', () => {
    expect(revisarHoraLocal(campo(-60), ahora, campana, zona)).toBe('pasada')
    expect(revisarHoraLocal(campo(14 * 24 * 60), ahora, campana, zona)).toBe('despues-del-fin')
  })
  it('basura en el campo → invalida', () => {
    expect(revisarHoraLocal('mañana', ahora, campana, zona)).toBe('invalida')
  })
})
