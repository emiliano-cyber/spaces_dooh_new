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
  grupoAncho: null,
  grupoAlto: null,
  creativoId: null,
  creativoNombre: null,
  ...p,
})
const G = { grupoId: 'g1', grupoNumero: 'G-B', grupoModo: 'una_imagen' as const, grupoAncho: 9, grupoAlto: 3 }

describe('piezasDeImpresion', () => {
  it('el grupo de una sola imagen es una pieza a su medida; la suelta, la suya', () => {
    const p = piezasDeImpresion([
      f('B-9', { creativoId: 'c2', creativoNombre: 'Lata' }),
      f('B-7', { ...G, creativoId: 'c1', creativoNombre: 'Botella' }),
      f('B-6', { ...G, creativoId: 'c1', creativoNombre: 'Botella' }),
      f('B-8', { ...G, creativoId: 'c1', creativoNombre: 'Botella' }),
    ])
    expect(p).toEqual([
      { numero: 'G-B', vallas: ['B-6', 'B-7', 'B-8'], ancho: 9, alto: 3, creativoId: 'c1', creativoNombre: 'Botella' },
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
