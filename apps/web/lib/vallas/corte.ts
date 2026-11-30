// ============================================================================
//  lib/vallas/corte.ts — CÓMO SE CORTA UNA IMAGEN QUE CRUZA VARIAS VALLAS
//  (dueño, 30/11). Puro: sin servidor ni React; lo usan las piezas de la
//  impresión (`impresion.ts`) y el botón que descarga los archivos cortados.
// ----------------------------------------------------------------------------
//  «Con las vallas no solo puede ser un cuadro, sino una imagen dividida en
//  varios cuadros por las vallas rentadas.» Lo que decidió el dueño:
//
//   · LA IMAGEN SIGUE DETRÁS DEL MARCO. Entre dos vallas hay marco o poste
//     (`vallas.hueco_cm`, la separación hasta la SIGUIENTE de la fila). La
//     imagen se diseña al ancho TOTAL —vallas + huecos— y la franja que cae
//     en el marco no se imprime: así de lejos se ve continua. Si los huecos
//     se ignoraran, la imagen saldría «estirada» justo en cada poste.
//   · UN HUECO SIN MEDIR CUENTA 0 y se avisa (`huecosSinMedir`): mejor una
//     orden con un aviso que una orden bloqueada por un dato que falta.
//   · CADA PIEZA LLEVA DE MÁS el margen de seguridad de la imprenta
//     (`requisitos.margenCm`), SOLO en los lados que se cortan: el borde del
//     lienzo es borde de verdad y no hay de dónde sacar más imagen. El margen
//     se toma de la imagen vecina (o del hueco) y nunca se sale del lienzo.
//   · ALTURAS DISTINTAS se alinean ABAJO (las vallas de una pared se cuelgan
//     a la misma altura de piso) y se avisa (`altosDistintos`).
//
//  Todo en metros, redondeado a 0.1 mm: los flotantes sumando 3 + 0.2 + 3
//  dan 6.199999…, y la imprenta leería cortes «raros» en el diagrama.
// ============================================================================

export type VallaCorte = {
  numero: string
  ancho: number
  alto: number
  /** Separación hasta la SIGUIENTE valla, en cm. null = sin medir. */
  huecoCm: number | null
}

export type Rect = { x: number; y: number; ancho: number; alto: number }

export type PiezaCorte = {
  numero: string
  /** Medida de la valla (lo que se ve), en metros. */
  ancho: number
  alto: number
  /** Dónde cae la valla en el lienzo, en metros desde la izquierda. */
  desde: number
  hasta: number
  /** Metros de más en cada lado (solo en los lados cortados). */
  sangradoIzq: number
  sangradoDer: number
  /** Lo que se recorta del lienzo para esta pieza, margen incluido (metros). */
  recorte: Rect
}

export type CorteImagen = {
  /** El tamaño al que se diseña la imagen: vallas + huecos, en metros. */
  lienzo: { ancho: number; alto: number }
  piezas: PiezaCorte[]
  huecosSinMedir: boolean
  altosDistintos: boolean
  /** El margen aplicado en cada lado cortado, en cm. */
  margenCm: number
}

const r4 = (n: number) => Math.round(n * 10000) / 10000

/** `vallas` en el orden de la pared, de izquierda a derecha. */
export function corteDeImagen(vallas: VallaCorte[], margenCm: number): CorteImagen {
  const margen = Math.max(0, margenCm) / 100
  const alto = Math.max(0, ...vallas.map((v) => v.alto))
  let x = 0
  let huecosSinMedir = false
  const lugares = vallas.map((v, i) => {
    const desde = x
    x += v.ancho
    const hasta = x
    if (i < vallas.length - 1) {
      if (v.huecoCm == null) huecosSinMedir = true
      x += (v.huecoCm ?? 0) / 100
    }
    return { desde: r4(desde), hasta: r4(hasta) }
  })
  const ancho = r4(x)
  const piezas: PiezaCorte[] = vallas.map((v, i) => {
    const { desde, hasta } = lugares[i]
    const izq = i === 0 ? 0 : r4(Math.min(margen, desde))
    const der = i === vallas.length - 1 ? 0 : r4(Math.min(margen, ancho - hasta))
    return {
      numero: v.numero,
      ancho: v.ancho,
      alto: v.alto,
      desde,
      hasta,
      sangradoIzq: izq,
      sangradoDer: der,
      recorte: { x: r4(desde - izq), y: r4(alto - v.alto), ancho: r4(hasta - desde + izq + der), alto: v.alto },
    }
  })
  return {
    lienzo: { ancho, alto },
    piezas,
    huecosSinMedir,
    altosDistintos: vallas.some((v) => v.alto !== alto),
    margenCm: Math.max(0, margenCm),
  }
}

/**
 * El rectángulo en PÍXELES de la imagen que corresponde a una pieza. La
 * imagen se coloca A SANGRE sobre el lienzo (la convención de toda la
 * impresión, `lib/valoracion-arte.ts`): se escala hasta cubrirlo y lo que
 * sobra se reparte por igual a los dos lados que sobran.
 */
export function recortePx(corte: CorteImagen, pieza: PiezaCorte, imagen: { ancho: number; alto: number }): Rect {
  const { ancho: W, alto: H } = corte.lienzo
  const pxPorM = Math.min(imagen.ancho / W, imagen.alto / H)
  const offX = (imagen.ancho - W * pxPorM) / 2
  const offY = (imagen.alto - H * pxPorM) / 2
  const x = Math.round(offX + pieza.recorte.x * pxPorM)
  const y = Math.round(offY + pieza.recorte.y * pxPorM)
  return {
    x,
    y,
    ancho: Math.round(offX + (pieza.recorte.x + pieza.recorte.ancho) * pxPorM) - x,
    alto: Math.round(offY + (pieza.recorte.y + pieza.recorte.alto) * pxPorM) - y,
  }
}
