// ============================================================================
//  Space Eyes — tocar la imagen en vivo para decir DÓNDE medir la luz.
// ----------------------------------------------------------------------------
//  El video se pinta girado, ampliado (vista previa del zoom) y con barras
//  negras, y la cámara además puede estar mandando solo un recorte. El equipo,
//  en cambio, quiere el punto sobre el cuadro COMPLETO del sensor, porque mide
//  antes de recortar. Estas dos funciones son la ida y la vuelta.
// ============================================================================

export interface VistaPintada {
  /** Tamaño del visor en pantalla. */
  ancho: number
  alto: number
  /** Tamaño real del video que llega. */
  videoAncho: number
  videoAlto: number
  /** Lo que lleva el `transform` del video: giro, escala y desplazamiento en %. */
  giro: number
  escala: number
  tx: number
  ty: number
  /** Qué parte del cuadro completo está transmitiendo la cámara. */
  recorte: { x: number; y: number; lado: number }
}

export interface Punto {
  x: number
  y: number
}

const contenido = (v: VistaPintada) => {
  const k = Math.min(v.ancho / v.videoAncho, v.alto / v.videoAlto)
  return { w: v.videoAncho * k, h: v.videoAlto * k }
}
const sirve = (v: VistaPintada) =>
  v.ancho > 0 && v.alto > 0 && v.videoAncho > 0 && v.videoAlto > 0 && v.escala > 0 && v.recorte.lado > 0

/** Del clic (en píxeles del visor) al cuadro completo, o null si cayó fuera de la imagen. */
export function puntoDelClic(v: VistaPintada, px: number, py: number): Punto | null {
  if (!sirve(v)) return null
  const rad = (-v.giro * Math.PI) / 180
  const cx = px - v.ancho / 2
  const cy = py - v.alto / 2
  // Al revés que el CSS: primero se deshace el giro, luego la escala y el corrimiento.
  const x = (cx * Math.cos(rad) - cy * Math.sin(rad)) / v.escala - (v.tx / 100) * v.ancho
  const y = (cx * Math.sin(rad) + cy * Math.cos(rad)) / v.escala - (v.ty / 100) * v.alto
  const { w, h } = contenido(v)
  const u = x / w + 0.5
  const t = y / h + 0.5
  if (u < 0 || u > 1 || t < 0 || t > 1) return null
  return { x: v.recorte.x + u * v.recorte.lado, y: v.recorte.y + t * v.recorte.lado }
}

/** Dónde pintar la marca (en píxeles del visor), o null si el punto no se ve. */
export function lugarDelPunto(v: VistaPintada, p: Punto): Punto | null {
  if (!sirve(v)) return null
  const { w, h } = contenido(v)
  const x = (((p.x - v.recorte.x) / v.recorte.lado - 0.5) * w + (v.tx / 100) * v.ancho) * v.escala
  const y = (((p.y - v.recorte.y) / v.recorte.lado - 0.5) * h + (v.ty / 100) * v.alto) * v.escala
  const rad = (v.giro * Math.PI) / 180
  const px = x * Math.cos(rad) - y * Math.sin(rad) + v.ancho / 2
  const py = x * Math.sin(rad) + y * Math.cos(rad) + v.alto / 2
  if (px < 0 || py < 0 || px > v.ancho || py > v.alto) return null
  return { x: px, y: py }
}

/** Desde qué versión el agente de la Raspberry mide la luz en un punto. */
export function mideEnPunto(version: string): boolean {
  const m = /^pi-agent\s*v?(\d+)\.(\d+)\.(\d+)/i.exec(version)
  if (!m) return false
  const [a, b, c] = [Number(m[1]), Number(m[2]), Number(m[3])]
  return a > 0 || b > 7 || (b === 7 && c >= 24)
}
