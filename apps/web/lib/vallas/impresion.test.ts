import { describe, it, expect } from 'vitest'
import { piezasDeImpresion, type FilaVallaImpresion } from './impresion'

// ============================================================================
//  QUÉ SE IMPRIME EN UN SITIO DE VALLAS (dueño, 26/11): un grupo de una sola
//  imagen es UNA pieza a la medida del grupo; las demás, una por valla.
// ============================================================================

const f = (numero: string, p: Partial<FilaVallaImpresion> = {}): FilaVallaImpresion => ({
  vallaId: `id-${numero}`,
  numero,
  ancho: 3,
  alto: 3,
  grupoId: null,
  grupoNumero: null,
  grupoModo: null,
  creativoId: null,
  creativoNombre: null,
  ...p,
})
const G = { grupoId: 'g1', grupoNumero: 'G-B', grupoModo: 'una_imagen' as const }

describe('piezasDeImpresion', () => {
  it('el grupo de una sola imagen es una pieza a su medida; la suelta, la suya', () => {
    const p = piezasDeImpresion([
      f('B-9', { creativoId: 'c2', creativoNombre: 'Lata' }),
      f('B-7', { ...G, creativoId: 'c1', creativoNombre: 'Botella' }),
      f('B-6', { ...G, creativoId: 'c1', creativoNombre: 'Botella' }),
      f('B-8', { ...G, creativoId: 'c1', creativoNombre: 'Botella' }),
    ])
    expect(p).toEqual([
      {
        numero: 'G-B',
        vallas: ['B-6', 'B-7', 'B-8'],
        ancho: 9,
        alto: 3,
        creativoId: 'c1',
        creativoNombre: 'Botella',
        tramo: ['B-6', 'B-7', 'B-8'].map((numero) => ({ numero, ancho: 3, alto: 3, huecoCm: null })),
      },
      { numero: 'B-9', vallas: ['B-9'], ancho: 3, alto: 3, creativoId: 'c2', creativoNombre: 'Lata' },
    ])
  })

  it('un grupo de imágenes separadas se imprime valla por valla', () => {
    const p = piezasDeImpresion([f('A-2', { ...G, grupoModo: 'separadas' }), f('A-1', { ...G, grupoModo: 'separadas' })])
    expect(p.map((x) => [x.numero, x.ancho])).toEqual([['A-1', 3], ['A-2', 3]])
  })

  it('la pieza sin imagen sale igual, con creativo null; orden natural (B-10 después de B-9)', () => {
    const p = piezasDeImpresion([f('B-10'), f('B-9', { creativoId: 'c', creativoNombre: 'X' })])
    expect(p.map((x) => [x.numero, x.creativoId])).toEqual([['B-9', 'c'], ['B-10', null]])
  })
})

describe('VALLAS-CORTE (30/11): la imagen que cruza vallas trae su tramo', () => {
  it('el lienzo del grupo cuenta los huecos entre vallas (no el de la última)', () => {
    const p = piezasDeImpresion([
      f('B-1', { ...G, huecoCm: 20 }),
      f('B-2', { ...G, huecoCm: 20 }),
      f('B-3', { ...G, huecoCm: 20 }),
    ])
    expect(p[0].ancho).toBe(9.4)
    expect(p[0].tramo?.map((t) => t.huecoCm)).toEqual([20, 20, 20])
  })

  it('las vallas sueltas que la campaña juntó son UNA pieza «B-3…B-5»; las demás siguen solas', () => {
    const p = piezasDeImpresion([
      f('B-5', { imagenTramo: 1, creativoId: 'c', creativoNombre: 'Mural' }),
      f('B-3', { imagenTramo: 1, creativoId: 'c', creativoNombre: 'Mural' }),
      f('B-4', { imagenTramo: 1, creativoId: 'c', creativoNombre: 'Mural' }),
      f('B-6'),
    ])
    expect(p.map((x) => [x.numero, x.vallas])).toEqual([
      ['B-3…B-5', ['B-3', 'B-4', 'B-5']],
      ['B-6', ['B-6']],
    ])
    expect(p[0].creativoId).toBe('c')
  })

  it('manda el orden de la pared, no el número: una pared numerada al revés se corta al revés', () => {
    const p = piezasDeImpresion([
      f('B-1', { imagenTramo: 1, orden: 2 }),
      f('B-2', { imagenTramo: 1, orden: 1 }),
    ])
    expect(p[0].vallas).toEqual(['B-2', 'B-1'])
    expect(p[0].numero).toBe('B-2…B-1')
  })

  it('dos tramos de la misma reserva son dos piezas', () => {
    const p = piezasDeImpresion([f('A', { imagenTramo: 1 }), f('B', { imagenTramo: 1 }), f('C', { imagenTramo: 2 }), f('D', { imagenTramo: 2 })])
    expect(p.map((x) => x.vallas)).toEqual([['A', 'B'], ['C', 'D']])
  })
})
