// ============================================================================
//  lib/vallas/encuadre.ts — QUÉ PEDAZO DE LA IMAGEN VA EN CADA VALLA
//  (VALLAS-ENCUADRE, dueño 01/12). Puro: lo usan el diagrama de Imprenta, la
//  descarga de piezas y el servidor (para sanear lo que guarda).
// ----------------------------------------------------------------------------
//  «Se debe de dejar la opción de modificar qué se mostrará de cada pedazo de
//  la imagen cuando está cortada.» El dueño eligió LOS DOS niveles, y solo en
//  Imprenta:
//
//   · EL ENCUADRE DEL TRAMO (`zoom`, `cx`, `cy`): mover y acercar la imagen
//     sobre TODO el lienzo. Todas las piezas se mueven juntas y la imagen
//     sigue continua de una valla a otra. `cx`/`cy` es el centro de lo que se
//     ve, en fracción de la imagen (0…1); `zoom` 1 = a sangre, como siempre.
//   · EL AJUSTE FINO DE CADA PIEZA (`piezas[numero]`): encima del encuadre,
//     una valla puede tomar otro pedazo (`dx`/`dy`, en fracción de su propio
//     tamaño, −0.5…0.5; positivo = la imagen se mueve a la derecha/abajo) o
//     acercarse (`zoom` 1…3, alrededor de su centro). Ahí la imagen PUEDE
//     dejar de verse continua: es lo que se pidió.
//
//  Sin encuadre (o con el inicial) el resultado es BIT A BIT el de
//  `recortePx`: las órdenes de antes del 01/12 no cambian de corte.
//  Nunca se piden píxeles fuera de la imagen: la ventana se pega al borde.
// ============================================================================

import type { CorteImagen, PiezaCorte, Rect } from './corte'

export type AjustePieza = { zoom: number; dx: number; dy: number }
export type EncuadreTramo = { zoom: number; cx: number; cy: number; piezas?: Record<string, AjustePieza> }
/** Por orden de impresión: la clave es el número de la pieza de impresión (`D-1…D-3`, `G-1`). */
export type EncuadreVallas = Record<string, EncuadreTramo>

export const ENCUADRE_INICIAL: EncuadreTramo = { zoom: 1, cx: 0.5, cy: 0.5 }
export const ZOOM_TRAMO = { min: 1, max: 4 }
export const ZOOM_PIEZA = { min: 1, max: 3 }
export const AJUSTE_INICIAL: AjustePieza = { zoom: 1, dx: 0, dy: 0 }

const entre = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** La parte de la imagen (en píxeles, sin redondear) que cubre el lienzo entero. */
export function ventanaPx(
  lienzo: { ancho: number; alto: number },
  imagen: { ancho: number; alto: number },
  e: Pick<EncuadreTramo, 'zoom' | 'cx' | 'cy'> = ENCUADRE_INICIAL,
): Rect {
  // Píxeles por metro: a sangre (cubre el lienzo), y acercar = más píxeles por
  // metro = ventana más chica. Misma base que `recortePx`.
  const s = Math.min(imagen.ancho / lienzo.ancho, imagen.alto / lienzo.alto) / entre(e.zoom, ZOOM_TRAMO.min, ZOOM_TRAMO.max)
  const ancho = lienzo.ancho * s
  const alto = lienzo.alto * s
  return {
    x: entre(e.cx * imagen.ancho - ancho / 2, 0, imagen.ancho - ancho),
    y: entre(e.cy * imagen.alto - alto / 2, 0, imagen.alto - alto),
    ancho,
    alto,
  }
}

/** El rectángulo en píxeles de una pieza con el encuadre y su ajuste fino. */
export function recorteAjustadoPx(
  corte: CorteImagen,
  pieza: PiezaCorte,
  imagen: { ancho: number; alto: number },
  e: EncuadreTramo | undefined,
): Rect {
  const enc = e ?? ENCUADRE_INICIAL
  const v = ventanaPx(corte.lienzo, imagen, enc)
  const s = v.ancho / corte.lienzo.ancho
  const r = pieza.recorte
  const aj = enc.piezas?.[pieza.numero] ?? AJUSTE_INICIAL
  const z = entre(aj.zoom, ZOOM_PIEZA.min, ZOOM_PIEZA.max)
  const w0 = r.ancho * s
  const h0 = r.alto * s
  const w = w0 / z
  const h = h0 / z
  let x = v.x + r.x * s + (w0 - w) / 2 - entre(aj.dx, -0.5, 0.5) * w0
  let y = v.y + r.y * s + (h0 - h) / 2 - entre(aj.dy, -0.5, 0.5) * h0
  // Solo se pega al borde si el ajuste fino lo sacó: sin ajuste, la pieza ya
  // está dentro y el redondeo queda idéntico al de `recortePx`.
  if (aj.dx !== 0 || aj.dy !== 0 || z !== 1) {
    x = entre(x, 0, imagen.ancho - w)
    y = entre(y, 0, imagen.alto - h)
  }
  const rx = Math.round(x)
  const ry = Math.round(y)
  return { x: rx, y: ry, ancho: Math.round(x + w) - rx, alto: Math.round(y + h) - ry }
}

const MAX_TRAMOS = 50
const MAX_PIEZAS = 50
const MAX_CLAVE = 60
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const r4 = (n: number) => Math.round(n * 10000) / 10000
const esObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/**
 * Lo que se guarda viene del navegador: se acota todo, lo que no es número
 * toma el valor inicial, y no se deja crecer sin límite (es una columna jsonb
 * que viaja en el listado de Imprenta).
 */
export function sanearEncuadre(v: unknown): EncuadreVallas {
  if (!esObjeto(v)) return {}
  const out: EncuadreVallas = {}
  for (const [clave, t] of Object.entries(v)) {
    if (Object.keys(out).length >= MAX_TRAMOS) break
    if (!clave || clave.length > MAX_CLAVE || !esObjeto(t)) continue
    const tramo: EncuadreTramo = {
      zoom: r4(entre(num(t.zoom) ?? 1, ZOOM_TRAMO.min, ZOOM_TRAMO.max)),
      cx: r4(entre(num(t.cx) ?? 0.5, 0, 1)),
      cy: r4(entre(num(t.cy) ?? 0.5, 0, 1)),
    }
    if (esObjeto(t.piezas)) {
      const piezas: Record<string, AjustePieza> = {}
      for (const [n, a] of Object.entries(t.piezas)) {
        if (Object.keys(piezas).length >= MAX_PIEZAS) break
        if (!n || n.length > MAX_CLAVE || !esObjeto(a)) continue
        piezas[n] = {
          zoom: r4(entre(num(a.zoom) ?? 1, ZOOM_PIEZA.min, ZOOM_PIEZA.max)),
          dx: r4(entre(num(a.dx) ?? 0, -0.5, 0.5)),
          dy: r4(entre(num(a.dy) ?? 0, -0.5, 0.5)),
        }
      }
      if (Object.keys(piezas).length) tramo.piezas = piezas
    }
    out[clave] = tramo
  }
  return out
}
