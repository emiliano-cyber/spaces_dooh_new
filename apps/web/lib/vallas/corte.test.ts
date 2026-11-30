import { describe, it, expect } from 'vitest'
import { corteDeImagen, recortePx } from './corte'

// VALLAS-CORTE (dueño, 30/11): una imagen que cruza varias vallas se diseña
// al ancho TOTAL —huecos incluidos— y se corta en una pieza por valla, con el
// margen de la imprenta de más en los lados cortados.

const tres = (hueco: number | null = 20) => [
  { numero: 'B-3', ancho: 3, alto: 4, huecoCm: hueco },
  { numero: 'B-4', ancho: 3, alto: 4, huecoCm: hueco },
  { numero: 'B-5', ancho: 3, alto: 4, huecoCm: hueco }, // el hueco de la última no cuenta
]

describe('corteDeImagen', () => {
  it('el lienzo mide las vallas MÁS los huecos entre ellas (no el de la última)', () => {
    const c = corteDeImagen(tres(), 0)
    expect(c.lienzo).toEqual({ ancho: 9.4, alto: 4 })
    expect(c.piezas.map((p) => [p.desde, p.hasta])).toEqual([
      [0, 3],
      [3.2, 6.2],
      [6.4, 9.4],
    ])
    expect(c.huecosSinMedir).toBe(false)
  })

  it('sin margen, cada pieza se recorta exacta a su valla', () => {
    const c = corteDeImagen(tres(), 0)
    expect(c.piezas[1].recorte).toEqual({ x: 3.2, y: 0, ancho: 3, alto: 4 })
    expect(c.piezas[1].sangradoIzq).toBe(0)
  })

  it('con margen, solo los lados CORTADOS llevan de más; los extremos del lienzo no', () => {
    const c = corteDeImagen(tres(), 5)
    const [a, b, z] = c.piezas
    expect([a.sangradoIzq, a.sangradoDer]).toEqual([0, 0.05])
    expect([b.sangradoIzq, b.sangradoDer]).toEqual([0.05, 0.05])
    expect([z.sangradoIzq, z.sangradoDer]).toEqual([0.05, 0])
    expect(b.recorte).toEqual({ x: 3.15, y: 0, ancho: 3.1, alto: 4 })
    expect(a.recorte.ancho).toBe(3.05)
  })

  it('un hueco sin medir cuenta 0 y lo avisa', () => {
    const c = corteDeImagen(tres(null), 0)
    expect(c.lienzo.ancho).toBe(9)
    expect(c.huecosSinMedir).toBe(true)
  })

  it('el hueco SIN MEDIR de la última valla no avisa: no se usa', () => {
    const v = tres(20)
    v[2].huecoCm = null
    expect(corteDeImagen(v, 0).huecosSinMedir).toBe(false)
  })

  it('vallas de alturas distintas se alinean abajo y lo avisa', () => {
    const c = corteDeImagen(
      [
        { numero: 'A', ancho: 2, alto: 4, huecoCm: 0 },
        { numero: 'B', ancho: 2, alto: 3, huecoCm: 0 },
      ],
      0,
    )
    expect(c.lienzo.alto).toBe(4)
    expect(c.piezas[1].recorte).toEqual({ x: 2, y: 1, ancho: 2, alto: 3 })
    expect(c.altosDistintos).toBe(true)
  })

  it('el margen nunca se sale del lienzo aunque sea mayor que el hueco y la valla vecina', () => {
    const c = corteDeImagen(
      [
        { numero: 'A', ancho: 0.1, alto: 1, huecoCm: 0 },
        { numero: 'B', ancho: 1, alto: 1, huecoCm: 0 },
      ],
      50,
    )
    expect(c.piezas[1].recorte.x).toBe(0)
    expect(c.piezas[1].sangradoIzq).toBe(0.1)
  })

  it('una sola valla no se corta: una pieza a su medida', () => {
    const c = corteDeImagen([{ numero: 'A', ancho: 3, alto: 4, huecoCm: 30 }], 5)
    expect(c.lienzo).toEqual({ ancho: 3, alto: 4 })
    expect(c.piezas[0].recorte).toEqual({ x: 0, y: 0, ancho: 3, alto: 4 })
  })
})

describe('recortePx (la imagen se coloca A SANGRE sobre el lienzo)', () => {
  const c = corteDeImagen(tres(), 0) // lienzo 9.4 × 4

  it('con la proporción exacta del lienzo, las piezas caen donde dicen los metros', () => {
    const r = recortePx(c, c.piezas[1], { ancho: 9400, alto: 4000 })
    expect(r).toEqual({ x: 3200, y: 0, ancho: 3000, alto: 4000 })
  })

  it('una imagen más alta que el lienzo se recorta arriba y abajo por igual', () => {
    const r = recortePx(c, c.piezas[0], { ancho: 940, alto: 1000 }) // 100 px/m; sobran 600 px de alto
    expect(r).toEqual({ x: 0, y: 300, ancho: 300, alto: 400 })
  })

  it('una imagen más ancha se recorta a los costados', () => {
    const r = recortePx(c, c.piezas[0], { ancho: 2000, alto: 400 }) // 100 px/m; sobran 1060 px
    expect(r).toEqual({ x: 530, y: 0, ancho: 300, alto: 400 })
  })
})
