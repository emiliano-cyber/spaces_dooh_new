import { describe, it, expect } from 'vitest'
import { periodosLibres, capacidadDe, libresConVallas } from './network-disponibilidad'

// La regla es la del alta de reservas (`campanas-repo.ts`): si se separan, la
// app de Network ofrece fechas que luego no se pueden vender.

describe('periodosLibres', () => {
  it('sin reservas, todo el rango está libre', () => {
    expect(periodosLibres('2026-12-01', '2026-12-31', [], 1)).toEqual([
      { desde: '2026-12-01', hasta: '2026-12-31' },
    ])
  })

  it('una estática con una reserva en medio parte el rango en dos (bordes inclusivos)', () => {
    const r = [{ campanaId: 'A', desde: '2026-12-10', hasta: '2026-12-20' }]
    expect(periodosLibres('2026-12-01', '2026-12-31', r, 1)).toEqual([
      { desde: '2026-12-01', hasta: '2026-12-09' },
      { desde: '2026-12-21', hasta: '2026-12-31' },
    ])
  })

  it('una reserva que tapa todo el rango no deja nada libre', () => {
    const r = [{ campanaId: 'A', desde: '2026-11-01', hasta: '2027-01-31' }]
    expect(periodosLibres('2026-12-01', '2026-12-31', r, 1)).toEqual([])
  })

  it('una digital con tope 2 sigue libre con una campaña y se llena con dos', () => {
    const r = [
      { campanaId: 'A', desde: '2026-12-01', hasta: '2026-12-31' },
      { campanaId: 'B', desde: '2026-12-15', hasta: '2026-12-20' },
    ]
    expect(periodosLibres('2026-12-01', '2026-12-31', r, 2)).toEqual([
      { desde: '2026-12-01', hasta: '2026-12-14' },
      { desde: '2026-12-21', hasta: '2026-12-31' },
    ])
  })

  it('dos reservas de la MISMA campaña ocupan un solo slot, como el count(distinct) del alta', () => {
    const r = [
      { campanaId: 'A', desde: '2026-12-01', hasta: '2026-12-31' },
      { campanaId: 'A', desde: '2026-12-10', hasta: '2026-12-12' },
    ]
    expect(periodosLibres('2026-12-01', '2026-12-31', r, 2)).toEqual([
      { desde: '2026-12-01', hasta: '2026-12-31' },
    ])
  })

  it('sin tope (digital sin total_spots) siempre está libre', () => {
    const r = [{ campanaId: 'A', desde: '2026-12-01', hasta: '2026-12-31' }]
    expect(periodosLibres('2026-12-01', '2026-12-31', r, null)).toEqual([
      { desde: '2026-12-01', hasta: '2026-12-31' },
    ])
  })

  it('un rango al revés no devuelve nada', () => {
    expect(periodosLibres('2026-12-31', '2026-12-01', [], 1)).toEqual([])
  })
})

describe('capacidadDe', () => {
  it('estática = 1; digital = total_spots; digital sin total = sin tope', () => {
    expect(capacidadDe('ESPECTACULAR', 6)).toBe(1)
    expect(capacidadDe('PANTALLA_DIGITAL', 6)).toBe(6)
    expect(capacidadDe('PANTALLA_DIGITAL', null)).toBeNull()
  })
})

describe('libresConVallas (la regla de choqueDeVallas)', () => {
  const vallas = [
    { id: 'v1', grupoId: null },
    { id: 'v2', grupoId: 'g1' },
    { id: 'v3', grupoId: 'g1' },
  ]
  const mes = (r: any[]) => libresConVallas('2027-03-01', '2027-03-31', vallas, r)
  const todo = [{ desde: '2027-03-01', hasta: '2027-03-31' }]

  it('sin reservas, todo libre: sitio, cada valla y el grupo', () => {
    const l = mes([])
    expect(l.sitio).toEqual(todo)
    expect(l.vallas.get('v1')).toEqual(todo)
    expect(l.grupos.get('g1')).toEqual(todo)
  })

  it('una reserva de la valla 1 la ocupa a ella y al sitio entero, pero no a las demás ni al grupo', () => {
    const l = mes([{ campanaId: 'A', desde: '2027-03-10', hasta: '2027-03-20', vallaIds: ['v1'] }])
    const partido = [
      { desde: '2027-03-01', hasta: '2027-03-09' },
      { desde: '2027-03-21', hasta: '2027-03-31' },
    ]
    expect(l.vallas.get('v1')).toEqual(partido)
    expect(l.sitio).toEqual(partido)
    expect(l.vallas.get('v2')).toEqual(todo)
    expect(l.vallas.get('v3')).toEqual(todo)
    expect(l.grupos.get('g1')).toEqual(todo)
  })

  it('una valla del grupo ocupada ocupa el grupo (no hay media imagen)', () => {
    const l = mes([{ campanaId: 'A', desde: '2027-03-01', hasta: '2027-03-31', vallaIds: ['v3'] }])
    expect(l.grupos.get('g1')).toEqual([])
    expect(l.vallas.get('v2')).toEqual(todo)
  })

  it('una reserva SIN vallas ocupa el sitio entero: todas las vallas y el grupo', () => {
    const l = mes([{ campanaId: 'A', desde: '2027-03-01', hasta: '2027-03-15', vallaIds: [] }])
    const resto = [{ desde: '2027-03-16', hasta: '2027-03-31' }]
    for (const id of ['v1', 'v2', 'v3']) expect(l.vallas.get(id)).toEqual(resto)
    expect(l.grupos.get('g1')).toEqual(resto)
    expect(l.sitio).toEqual(resto)
  })

  it('una reserva solo de una valla que no se publica (silencio) no ocupa nada de lo publicado', () => {
    const l = mes([{ campanaId: 'A', desde: '2027-03-01', hasta: '2027-03-31', vallaIds: ['v-silencio'] }])
    expect(l.sitio).toEqual(todo)
    expect(l.vallas.get('v1')).toEqual(todo)
  })
})

describe('libresConVallas en una pantalla DIGITAL (VALLAS-DIGITALES, 17/12)', () => {
  const vallas = [
    { id: 'v1', grupoId: null },
    { id: 'v2', grupoId: null },
  ]
  const todo = [{ desde: '2027-03-01', hasta: '2027-03-31' }]
  const mes = (r: any[], cap: number | null) => libresConVallas('2027-03-01', '2027-03-31', vallas, r, cap)

  it('con capacidad 2, una campaña en la valla 1 no la llena', () => {
    const l = mes([{ campanaId: 'A', desde: '2027-03-01', hasta: '2027-03-31', vallaIds: ['v1'] }], 2)
    expect(l.vallas.get('v1')).toEqual(todo)
    expect(l.sitio).toEqual(todo)
  })

  it('NEGATIVO · con capacidad 2, dos campañas en la valla 1 la llenan, y con ella el sitio entero', () => {
    const r = [
      { campanaId: 'A', desde: '2027-03-01', hasta: '2027-03-31', vallaIds: ['v1'] },
      { campanaId: 'B', desde: '2027-03-10', hasta: '2027-03-20', vallaIds: ['v1'] },
    ]
    const partido = [
      { desde: '2027-03-01', hasta: '2027-03-09' },
      { desde: '2027-03-21', hasta: '2027-03-31' },
    ]
    const l = mes(r, 2)
    expect(l.vallas.get('v1')).toEqual(partido)
    expect(l.vallas.get('v2')).toEqual(todo)
    expect(l.sitio).toEqual(partido)
  })

  it('dos campañas en vallas DISTINTAS no llenan ninguna, ni el sitio', () => {
    const r = [
      { campanaId: 'A', desde: '2027-03-01', hasta: '2027-03-31', vallaIds: ['v1'] },
      { campanaId: 'B', desde: '2027-03-01', hasta: '2027-03-31', vallaIds: ['v2'] },
    ]
    expect(mes(r, 2).sitio).toEqual(todo)
  })

  it('sin total_spots (capacidad null) nunca se llena', () => {
    const r = [{ campanaId: 'A', desde: '2027-03-01', hasta: '2027-03-31', vallaIds: [] }]
    expect(mes(r, null).sitio).toEqual(todo)
  })
})
