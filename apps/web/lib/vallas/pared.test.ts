import { describe, it, expect } from 'vitest'
import { lugaresEnPared, sonContiguas } from './pared'
import type { Valla } from './tipos'

const v = (id: string, p: Partial<Valla> = {}): Valla => ({
  id, sitioId: 's1', numero: id, cara: 1, ancho: 3, alto: 3, grupoId: null, posicion: null, notas: null, activo: true, ...p,
})

describe('lugaresEnPared / sonContiguas', () => {
  const pared = [v('B-1'), v('B-2'), v('B-3'), v('B-4', { silencio: true }), v('B-5'), v('C-1', { cara: 2 }), v('C-2', { cara: 2 })]
  const l = lugaresEnPared(pared, [])

  it('vallas seguidas de la misma cara son contiguas, en cualquier orden', () => {
    expect(sonContiguas(['B-2', 'B-1', 'B-3'], l)).toBe(true)
  })

  it('una valla de en medio que falta las separa', () => {
    expect(sonContiguas(['B-1', 'B-3'], l)).toBe(false)
  })

  it('un silencio en medio las separa', () => {
    expect(sonContiguas(['B-3', 'B-5'], l)).toBe(false)
  })

  it('dos caras distintas no son contiguas aunque los números sigan', () => {
    expect(sonContiguas(['B-5', 'C-1'], l)).toBe(false)
    expect(sonContiguas(['C-1', 'C-2'], l)).toBe(true)
  })

  it('una sola valla no es un tramo; una dada de baja no tiene lugar', () => {
    expect(sonContiguas(['B-1'], l)).toBe(false)
    const l2 = lugaresEnPared([v('A'), v('B', { activo: false }), v('C')], [])
    expect(l2.has('B')).toBe(false)
    expect(sonContiguas(['A', 'C'], l2)).toBe(true)
  })

  it('una fila acomodada a mano manda sobre el número', () => {
    const l3 = lugaresEnPared([v('X-1', { posicion: 3 }), v('X-2', { posicion: 1 }), v('X-3', { posicion: 2 })], [])
    expect(l3.get('X-2')!.orden).toBeLessThan(l3.get('X-3')!.orden)
    expect(sonContiguas(['X-2', 'X-3'], l3)).toBe(true)
    expect(sonContiguas(['X-2', 'X-1'], l3)).toBe(false)
  })
})
