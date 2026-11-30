import { describe, it, expect } from 'vitest'
import { medidaDeArteEnVallas } from './medida-arte'
import type { PiezaImpresion } from './impresion'

const pieza = (numero: string, creativoId: string | null, ancho: number | null, alto: number | null): PiezaImpresion => ({
  numero, vallas: [numero], ancho, alto, creativoId, creativoNombre: creativoId,
})

describe('medidaDeArteEnVallas', () => {
  const piezas = [pieza('B-9', 'lata', 3, 3), pieza('B-4…B-2', 'mural', 9.5, 3), pieza('B-1', 'mural', 3, 3)]

  it('un arte puesto en un tramo se mide contra el lienzo del tramo, no contra el sitio', () => {
    expect(medidaDeArteEnVallas(piezas, 'mural')).toEqual({ ancho: 9.5, alto: 3, origen: 'valla', pieza: 'B-4…B-2' })
  })

  it('en una valla suelta, contra la valla', () => {
    expect(medidaDeArteEnVallas(piezas, 'lata')).toEqual({ ancho: 3, alto: 3, origen: 'valla', pieza: 'B-9' })
  })

  it('un arte que no está en ninguna pieza, o una orden sin piezas, da null (cae a la del sitio)', () => {
    expect(medidaDeArteEnVallas(piezas, 'otro')).toBeNull()
    expect(medidaDeArteEnVallas(undefined, 'mural')).toBeNull()
  })

  it('una pieza sin medida no sirve: se busca la siguiente', () => {
    expect(medidaDeArteEnVallas([pieza('X', 'a', null, 3), pieza('Y', 'a', 2, 1)], 'a')?.pieza).toBe('Y')
  })
})
