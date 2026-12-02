import { describe, it, expect } from 'vitest'
import { avisoDeCambioArte, lineaDeTiempo, DIAS_AVISO_CAMBIO_ARTE } from './cambios-arte'

// CAMBIO-ARTE (dueño, 01/12): en campañas largas, SOLO RECORDATORIO de cambiar
// el arte (el cambio se hace a mano) y el HISTORIAL de lo que estuvo al aire.

describe('avisoDeCambioArte — cuándo avisar', () => {
  const hoy = '2026-12-10'
  it(`unos días antes (hasta ${DIAS_AVISO_CAMBIO_ARTE}) avisa PROXIMO con los días que faltan`, () => {
    expect(avisoDeCambioArte({ fecha: '2026-12-13', hecho: false }, hoy)).toEqual({ motivo: 'PROXIMO', dias: 3 })
    expect(avisoDeCambioArte({ fecha: '2026-12-11', hecho: false }, hoy)).toEqual({ motivo: 'PROXIMO', dias: 1 })
  })
  it('más lejos todavía no avisa', () => {
    expect(avisoDeCambioArte({ fecha: '2026-12-14', hecho: false }, hoy)).toBeNull()
  })
  it('el día avisa HOY', () => {
    expect(avisoDeCambioArte({ fecha: '2026-12-10', hecho: false }, hoy)).toEqual({ motivo: 'HOY', dias: 0 })
  })
  it('si pasó y nadie lo marcó hecho, sigue avisando ATRASADO', () => {
    expect(avisoDeCambioArte({ fecha: '2026-12-01', hecho: false }, hoy)).toEqual({ motivo: 'ATRASADO', dias: -9 })
  })
  it('hecho, nunca avisa', () => {
    expect(avisoDeCambioArte({ fecha: '2026-12-10', hecho: true }, hoy)).toBeNull()
    expect(avisoDeCambioArte({ fecha: '2026-12-01', hecho: true }, hoy)).toBeNull()
  })
  it('acepta Date de Postgres (medianoche local) sin correrse un día', () => {
    expect(avisoDeCambioArte({ fecha: new Date(2026, 11, 10), hecho: false }, hoy)).toEqual({ motivo: 'HOY', dias: 0 })
  })
})

describe('lineaDeTiempo — qué estuvo al aire y cuándo', () => {
  it('las versiones viejas en orden y la actual al final, desde que se reemplazó la última', () => {
    const l = lineaDeTiempo(
      { id: 'c1', nombre: 'Verano', creadoEn: '2026-01-05T10:00:00Z', retiradoEn: null },
      [
        { id: 'v2', nombre: 'Primavera', alAireDesde: '2026-03-01T00:00:00Z', alAireHasta: '2026-06-01T00:00:00Z', reemplazadoPor: 'Ana' },
        { id: 'v1', nombre: 'Invierno', alAireDesde: '2026-01-05T10:00:00Z', alAireHasta: '2026-03-01T00:00:00Z', reemplazadoPor: null },
      ],
    )
    expect(l.map((x) => [x.nombre, x.desde.slice(0, 10), x.hasta?.slice(0, 10) ?? null, x.actual])).toEqual([
      ['Invierno', '2026-01-05', '2026-03-01', false],
      ['Primavera', '2026-03-01', '2026-06-01', false],
      ['Verano', '2026-06-01', null, true],
    ])
    expect(l[0].versionId).toBe('v1')
    expect(l[2].versionId).toBeNull()
  })
  it('sin versiones: solo la actual, desde que se creó', () => {
    const l = lineaDeTiempo({ id: 'c1', nombre: 'Único', creadoEn: '2026-01-05T10:00:00Z', retiradoEn: null }, [])
    expect(l).toEqual([{ nombre: 'Único', desde: '2026-01-05T10:00:00Z', hasta: null, actual: true, versionId: null, reemplazadoPor: null }])
  })
  it('retirado: la última ya no está al aire y termina cuando se retiró', () => {
    const l = lineaDeTiempo({ id: 'c1', nombre: 'Fin', creadoEn: '2026-01-05T10:00:00Z', retiradoEn: '2026-02-01T00:00:00Z' }, [])
    expect(l[0]).toMatchObject({ hasta: '2026-02-01T00:00:00Z', actual: false })
  })
})
