import { describe, it, expect } from 'vitest'
import { corteDeImagen, recortePx } from './corte'
import { ventanaPx, recorteAjustadoPx, sanearEncuadre, ENCUADRE_INICIAL } from './encuadre'

// VALLAS-ENCUADRE (dueño, 01/12): «se debe de dejar la opción de modificar qué
// se mostrará de cada pedazo de la imagen cuando está cortada». Dos niveles:
// el encuadre de TODA la imagen sobre el tramo (mover y acercar, sigue
// continua) y, encima, un ajuste fino de cada pieza. Solo en Imprenta.

const tramo = [
  { numero: 'D-1', ancho: 3, alto: 3, huecoCm: 25 },
  { numero: 'D-2', ancho: 3, alto: 3, huecoCm: 25 },
  { numero: 'D-3', ancho: 3, alto: 3, huecoCm: null },
]
const corte = corteDeImagen(tramo, 5) // lienzo 9.5 × 3
const img = { ancho: 3800, alto: 1500 } // más alta que el lienzo: sobra arriba y abajo

describe('sin encuadre es EXACTAMENTE el corte de siempre', () => {
  it('cada pieza da el mismo rectángulo que recortePx', () => {
    for (const p of corte.piezas) {
      expect(recorteAjustadoPx(corte, p, img, undefined)).toEqual(recortePx(corte, p, img))
      expect(recorteAjustadoPx(corte, p, img, ENCUADRE_INICIAL)).toEqual(recortePx(corte, p, img))
    }
  })
})

describe('el encuadre de toda la imagen', () => {
  it('acercar 2× deja una ventana de la mitad, centrada', () => {
    const v = ventanaPx(corte.lienzo, img, { zoom: 2, cx: 0.5, cy: 0.5 })
    expect(v.ancho).toBeCloseTo(1900, 5)
    expect(v.alto).toBeCloseTo(600, 5)
    expect(v.x).toBeCloseTo(950, 5)
    expect(v.y).toBeCloseTo(450, 5)
  })

  it('mover hacia arriba (cy 0) pega la ventana al borde de arriba y no se sale', () => {
    const v = ventanaPx(corte.lienzo, img, { zoom: 1, cx: 0.5, cy: 0 })
    expect(v.y).toBe(0)
    const abajo = ventanaPx(corte.lienzo, img, { zoom: 1, cx: 0.5, cy: 1 })
    expect(abajo.y + abajo.alto).toBeCloseTo(1500, 5)
  })

  it('la imagen sigue CONTINUA: las piezas se mueven juntas', () => {
    const e = { zoom: 1.5, cx: 0.3, cy: 0.4 }
    const [a, b] = corte.piezas.map((p) => recorteAjustadoPx(corte, p, img, e))
    const v = ventanaPx(corte.lienzo, img, e)
    const s = v.ancho / corte.lienzo.ancho
    // b empieza donde dice el lienzo, sin saltos
    expect(b.x - a.x).toBe(Math.round(v.x + corte.piezas[1].recorte.x * s) - Math.round(v.x + corte.piezas[0].recorte.x * s))
  })
})

describe('el ajuste fino de una pieza', () => {
  it('solo cambia SU pieza', () => {
    const e = { ...ENCUADRE_INICIAL, piezas: { 'D-2': { zoom: 1, dx: 0.2, dy: 0 } } }
    expect(recorteAjustadoPx(corte, corte.piezas[0], img, e)).toEqual(recortePx(corte, corte.piezas[0], img))
    expect(recorteAjustadoPx(corte, corte.piezas[2], img, e)).toEqual(recortePx(corte, corte.piezas[2], img))
    const antes = recortePx(corte, corte.piezas[1], img)
    const despues = recorteAjustadoPx(corte, corte.piezas[1], img, e)
    // mover la imagen a la derecha = tomar un pedazo más a la izquierda
    expect(despues.x).toBeLessThan(antes.x)
    expect(despues.ancho).toBe(antes.ancho)
  })

  it('acercar una pieza la achica alrededor de su centro', () => {
    const e = { ...ENCUADRE_INICIAL, piezas: { 'D-2': { zoom: 2, dx: 0, dy: 0 } } }
    const antes = recortePx(corte, corte.piezas[1], img)
    const r = recorteAjustadoPx(corte, corte.piezas[1], img, e)
    expect(r.ancho).toBeCloseTo(antes.ancho / 2, -1)
    expect(r.x + r.ancho / 2).toBeCloseTo(antes.x + antes.ancho / 2, -1)
  })

  it('nunca pide píxeles fuera de la imagen', () => {
    const e = { zoom: 1, cx: 0, cy: 0, piezas: { 'D-1': { zoom: 1, dx: 0.5, dy: 0.5 } } }
    const r = recorteAjustadoPx(corte, corte.piezas[0], img, e)
    expect(r.x).toBeGreaterThanOrEqual(0)
    expect(r.y).toBeGreaterThanOrEqual(0)
  })
})

describe('sanearEncuadre (lo que llega del navegador)', () => {
  it('acota los valores y tira lo que no es número', () => {
    expect(
      sanearEncuadre({
        'D-1…D-3': { zoom: 99, cx: -3, cy: 'x', piezas: { 'D-1': { zoom: 0.1, dx: 7, dy: -7 }, malo: 'x' } },
        roto: 5,
      }),
    ).toEqual({ 'D-1…D-3': { zoom: 4, cx: 0, cy: 0.5, piezas: { 'D-1': { zoom: 1, dx: 0.5, dy: -0.5 } } } })
  })

  it('cualquier cosa que no sea un objeto → vacío', () => {
    expect(sanearEncuadre(null)).toEqual({})
    expect(sanearEncuadre([1, 2])).toEqual({})
    expect(sanearEncuadre('hola')).toEqual({})
  })

  it('no deja crecer sin límite: claves largas fuera y como mucho 50 tramos', () => {
    const muchos = Object.fromEntries(Array.from({ length: 80 }, (_, i) => [`T-${i}`, { zoom: 1, cx: 0.5, cy: 0.5 }]))
    expect(Object.keys(sanearEncuadre(muchos))).toHaveLength(50)
    expect(sanearEncuadre({ ['x'.repeat(200)]: { zoom: 1, cx: 0.5, cy: 0.5 } })).toEqual({})
  })
})
