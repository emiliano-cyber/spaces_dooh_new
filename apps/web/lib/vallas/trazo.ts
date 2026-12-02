// ============================================================================
//  lib/vallas/trazo.ts — EL DIBUJO DEL PLANO COMO LO PIDIÓ EL DUEÑO (26/11).
// ----------------------------------------------------------------------------
//  El dueño mandó un boceto: «se tienen que ver así». Cuadros IGUALES y
//  chicos, pegados como celdas, con el número FUERA del cuadro; dentro, un
//  código corto de la marca (C1, S1, S2…) y aparte la leyenda «C1 = Coca
//  Cola». En una esquina la pared dobla de verdad: la fila sigue hacia abajo
//  (o hacia arriba) desde el último cuadro, en L.
//
//  Sustituye al dibujo «a escala» del 20/11: aquel hacía el alto relativo
//  (48 + altoRel × 64 px) y repartía la fila por metros, así que un cuadro de
//  4.30 × 7.20 m salía apaisado y no se parecía a la pared. La medida ya no se
//  dibuja: se lee al tocar el cuadro y en su aria-label.
//
//  Puro: sin React. Recibe una fila ya armada por `armarPlano` (con su orden y
//  sus esquinas) y devuelve la posición de cada cuadro en una rejilla.
// ============================================================================

import type { CuadroPlano, FilaPlano, SitioPlano } from './plano'

/** Hacia dónde avanza la pared. Empieza a la derecha (este). */
export type Rumbo = 'este' | 'sur' | 'oeste' | 'norte'
/** De qué lado del cuadro va su número. */
export type Lado = 'arriba' | 'abajo' | 'izquierda' | 'derecha'

export type CeldaTrazada = {
  cuadro: CuadroPlano
  /** Columna y renglón en la rejilla, desde 0. */
  col: number
  fila: number
  rumbo: Rumbo
  /** Dónde va el número: del lado de afuera de la pared. */
  lado: Lado
}

export type FilaTrazada = {
  celdas: CeldaTrazada[]
  columnas: number
  renglones: number
}

const PASO: Record<Rumbo, [number, number]> = { este: [1, 0], sur: [0, 1], oeste: [-1, 0], norte: [0, -1] }
const HORARIO: Rumbo[] = ['este', 'sur', 'oeste', 'norte']

/** Doblar a la derecha es girar en sentido horario; a la izquierda, al revés. */
export function girar(r: Rumbo, dobla: 'derecha' | 'izquierda'): Rumbo {
  const i = HORARIO.indexOf(r)
  return HORARIO[(i + (dobla === 'derecha' ? 1 : 3)) % 4]
}

/**
 * Pone cada cuadro de la fila en la rejilla. El primero en (0,0) rumbo este;
 * cada uno va pegado al anterior en el rumbo vigente, y después de un cuadro
 * que dobla el rumbo gira: el siguiente queda debajo (o encima) del de la
 * esquina, como en el boceto (el 5 en la esquina y el 4 abajo).
 *
 * El número va del lado de AFUERA: en un tramo horizontal, abajo, salvo que
 * la pared tenga cuadros más abajo (entonces arriba, para no chocar con
 * ellos); en uno vertical, a la derecha, salvo que haya cuadros más a la
 * derecha. Es lo que hace el boceto con el 9-8-7-6-5 arriba y el 4-3-2-1 a la
 * derecha.
 */
export function trazarFila(fila: Pick<FilaPlano, 'bloques'>): FilaTrazada {
  const cuadros = fila.bloques.flatMap((b) => b.cuadros)
  const crudas: Omit<CeldaTrazada, 'lado'>[] = []
  let x = 0
  let y = 0
  let rumbo: Rumbo = 'este'
  cuadros.forEach((c, i) => {
    if (i > 0) {
      const [dx, dy] = PASO[rumbo]
      x += dx
      y += dy
    }
    crudas.push({ cuadro: c, col: x, fila: y, rumbo })
    if (c.dobla && i < cuadros.length - 1) rumbo = girar(rumbo, c.dobla)
  })
  if (!crudas.length) return { celdas: [], columnas: 0, renglones: 0 }

  const minX = Math.min(...crudas.map((c) => c.col))
  const minY = Math.min(...crudas.map((c) => c.fila))
  const puestas = crudas.map((c) => ({ ...c, col: c.col - minX, fila: c.fila - minY }))
  const maxX = Math.max(...puestas.map((c) => c.col))
  const maxY = Math.max(...puestas.map((c) => c.fila))

  const celdas: CeldaTrazada[] = puestas.map((c) => {
    const horizontal = c.rumbo === 'este' || c.rumbo === 'oeste'
    const lado: Lado = horizontal ? (c.fila < maxY ? 'arriba' : 'abajo') : c.col < maxX ? 'izquierda' : 'derecha'
    return { ...c, lado }
  })
  return { celdas, columnas: maxX + 1, renglones: maxY + 1 }
}

// ---------------------------------------------------------------------------
//  LOS CÓDIGOS DE MARCA (boceto: «C1 = Coca Cola», «S1, S2, S3 = Sprite»).
//  Por sitio: cada marca toma un prefijo —su inicial— y cada cuadro que
//  ocupa, un consecutivo en el orden de la pared. Si dos marcas del mismo
//  sitio empiezan igual (Fiat y Fanta), las dos se alargan hasta distinguirse
//  (Fi / Fa). El prefijo es lo único que entra en un cuadro chico.
// ---------------------------------------------------------------------------

export type CodigoMarca = { marca: string; prefijo: string; codigos: string[] }
export type CodigosSitio = {
  /** Código de cada cuadro ocupado, por id de cuadro. */
  porCuadro: Map<string, string>
  /** La leyenda: una línea por marca, en el orden en que aparecen. */
  leyenda: CodigoMarca[]
}

const sinAcentos = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
const letras = (marca: string) => sinAcentos(marca).replace(/[^A-Za-z0-9]/g, '')

function prefijos(marcas: string[]): Map<string, string> {
  const res = new Map<string, string>()
  let largo = 1
  let pendientes = [...marcas]
  // Se alarga solo a las que chocan, de una letra en una, hasta 4.
  while (pendientes.length) {
    const corte = (m: string) => {
      const l = letras(m) || m
      const p = l.slice(0, largo)
      return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()
    }
    const cuenta = new Map<string, number>()
    for (const m of pendientes) cuenta.set(corte(m), (cuenta.get(corte(m)) ?? 0) + 1)
    const siguen: string[] = []
    for (const m of pendientes) {
      if (cuenta.get(corte(m))! === 1 || largo >= 4) res.set(m, corte(m))
      else siguen.push(m)
    }
    pendientes = siguen
    largo += 1
  }
  return res
}

export function codigosDeSitio(sitio: Pick<SitioPlano, 'filas'>): CodigosSitio {
  const enOrden: CuadroPlano[] = sitio.filas.flatMap((f) => f.bloques.flatMap((b) => b.cuadros))
  const marcas: string[] = []
  for (const c of enOrden) {
    const m = c.ocupantes[0]?.etiqueta
    if (c.estado === 'ocupada' && m && !marcas.includes(m)) marcas.push(m)
  }
  const pre = prefijos(marcas)
  const leyenda: CodigoMarca[] = marcas.map((m) => ({ marca: m, prefijo: pre.get(m)!, codigos: [] }))
  const porMarca = new Map(leyenda.map((l) => [l.marca, l]))
  const porCuadro = new Map<string, string>()
  for (const c of enOrden) {
    const m = c.ocupantes[0]?.etiqueta
    if (c.estado !== 'ocupada' || !m) continue
    const l = porMarca.get(m)!
    const codigo = `${l.prefijo}${l.codigos.length + 1}`
    l.codigos.push(codigo)
    porCuadro.set(c.id, codigo)
  }
  return { porCuadro, leyenda }
}
