import { describe, expect, it } from 'vitest'
import { lugarDelPunto, mideEnPunto, puntoDelClic, type VistaPintada } from './space-eyes-punto'

const base: VistaPintada = {
  ancho: 1000, alto: 750, videoAncho: 1280, videoAlto: 720,
  giro: 0, escala: 1, tx: 0, ty: 0, recorte: { x: 0, y: 0, lado: 1 },
}

describe('puntoDelClic', () => {
  it('el centro es el centro y las barras negras no cuentan', () => {
    expect(puntoDelClic(base, 500, 375)).toEqual({ x: 0.5, y: 0.5 })
    expect(puntoDelClic(base, 500, 20)).toBeNull()
  })
  it('las esquinas de la imagen son las del cuadro', () => {
    const p = puntoDelClic(base, 1, 95)!
    expect(p.x).toBeCloseTo(0, 1)
    expect(p.y).toBeCloseTo(0, 1)
  })
  it('girado 90°, lo de arriba a la derecha es el principio del cuadro', () => {
    const p = puntoDelClic({ ...base, giro: 90 }, 500 + 270, 5)!
    expect(p.x).toBeLessThan(0.15)
    expect(p.y).toBeLessThan(0.1)
  })
  it('con la cámara recortada, el punto va sobre el cuadro completo', () => {
    const p = puntoDelClic({ ...base, recorte: { x: 0.5, y: 0.5, lado: 0.5 } }, 500, 375)!
    expect(p).toEqual({ x: 0.75, y: 0.75 })
  })
  it('la marca se pinta justo donde se tocó, con todo a la vez', () => {
    for (const giro of [0, 90, 180, 270]) {
      const v = { ...base, giro, escala: 1.7, tx: 6, ty: -4, recorte: { x: 0.1, y: 0.2, lado: 0.6 } }
      const p = puntoDelClic(v, 430, 300)!
      const q = lugarDelPunto(v, p)!
      expect(q.x).toBeCloseTo(430)
      expect(q.y).toBeCloseTo(300)
    }
  })
  it('sin video todavía no inventa un punto', () => {
    expect(puntoDelClic({ ...base, videoAncho: 0 }, 500, 375)).toBeNull()
  })
})

describe('mideEnPunto', () => {
  it('solo la Raspberry desde la 0.7.24', () => {
    expect(['pi-agent 0.7.24', 'pi-agent 0.8.0', 'pi-agent 1.0.0'].every(mideEnPunto)).toBe(true)
    expect(['pi-agent 0.7.23', 'pi-agent 0.7.11', 'pc-agent 1.4.0', '0.16.7', ''].some(mideEnPunto)).toBe(false)
  })
})
