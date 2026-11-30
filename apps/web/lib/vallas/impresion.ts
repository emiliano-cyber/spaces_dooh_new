// ============================================================================
//  lib/vallas/impresion.ts — QUÉ SE IMPRIME en un sitio de vallas (dueño, 26/11)
// ----------------------------------------------------------------------------
//  La orden de impresión sigue siendo UNA por campaña y sitio (la cola, el
//  folio, el avance y la fecha especial no cambian). Lo que cambia es lo que
//  la imprenta lee dentro: en un sitio cuya reserva sabe sus vallas
//  (`reserva_vallas`, fase 3), la lista de PIEZAS a imprimir, cada una con su
//  medida y su imagen:
//   · un grupo de UNA SOLA IMAGEN es UNA pieza, a la medida del grupo (la
//     imagen cruza sus vallas);
//   · cualquier otra valla (suelta, o de un grupo de imágenes separadas) es
//     su propia pieza, a su medida.
//  Una pieza sin imagen sale igual, con `creativoId: null`: la imprenta ve
//  que falta en vez de no verla.
//
//  VALLAS-CORTE (dueño, 30/11) · «una imagen dividida en varios cuadros por
//  las vallas rentadas». Una imagen cruza varias vallas en DOS casos: el grupo
//  de una sola imagen (como hasta hoy) y las vallas contiguas que la campaña
//  juntó (`reserva_vallas.imagen_tramo`). Esa pieza ya no es «un cuadro a la
//  medida del grupo»: trae `tramo`, las vallas en el orden de la pared con su
//  medida y su hueco, y `corteDeImagen` (`corte.ts`) dice dónde se corta cada
//  una. El margen de la imprenta lo pone quien lo conoce (la pantalla de la
//  orden), por eso aquí viaja la geometría y no el corte ya hecho.
//
//  Puro: el repo (`impresion-repo.ts`, `pendientes-creativo-repo.ts`) lee
//  las filas y esto arma las piezas. Así la regla se prueba sin base.
// ============================================================================

import { corteDeImagen, type VallaCorte } from './corte'

const comparaNumero = (a: string, b: string) => a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' })

/** Una valla de la reserva, como la lee el repo. */
export type FilaVallaImpresion = {
  vallaId: string
  numero: string
  ancho: number | null
  alto: number | null
  grupoId: string | null
  grupoNumero: string | null
  grupoModo: 'una_imagen' | 'separadas' | null
  creativoId: string | null
  creativoNombre: string | null
  /** Lugar en la pared (orden del plano del sitio). null = al final, por número. */
  orden?: number | null
  /** Separación hasta la siguiente valla de la fila, cm. null = sin medir. */
  huecoCm?: number | null
  /** Mismo número = una imagen que cruza esas vallas (la campaña las juntó). */
  imagenTramo?: number | string | null
}

export type PiezaImpresion = {
  /** La valla (B-9), el grupo (G-B) o el tramo (B-3…B-5). */
  numero: string
  /** Las vallas que cubre, en el orden de la pared. */
  vallas: string[]
  /** La medida de la pieza; en una imagen que cruza vallas, la del lienzo. */
  ancho: number | null
  alto: number | null
  creativoId: string | null
  creativoNombre: string | null
  /**
   * Solo cuando la imagen cruza varias vallas: cada una con su medida y su
   * hueco, de izquierda a derecha, para `corteDeImagen`.
   */
  tramo?: VallaCorte[]
}

function ordenar(a: FilaVallaImpresion, b: FilaVallaImpresion): number {
  const oa = a.orden ?? Number.MAX_SAFE_INTEGER
  const ob = b.orden ?? Number.MAX_SAFE_INTEGER
  return oa !== ob ? oa - ob : comparaNumero(a.numero, b.numero)
}

export function piezasDeImpresion(filas: FilaVallaImpresion[]): PiezaImpresion[] {
  const ordenadas = [...filas].sort(ordenar)
  // Qué vallas van juntas: el tramo que juntó la campaña manda; si no, el
  // grupo de una sola imagen; si no, la valla sola.
  const claveDe = (f: FilaVallaImpresion) =>
    f.imagenTramo != null ? `t:${f.imagenTramo}` : f.grupoId && f.grupoModo === 'una_imagen' ? `g:${f.grupoId}` : `v:${f.vallaId}`
  const juntas = new Map<string, FilaVallaImpresion[]>()
  for (const f of ordenadas) {
    const k = claveDe(f)
    juntas.set(k, [...(juntas.get(k) ?? []), f])
  }
  const out: PiezaImpresion[] = []
  for (const [k, miembros] of juntas) {
    // El servidor pone la misma imagen en todas; si por algo no coinciden,
    // manda la primera que haya (como la ficha de la campaña).
    const conImagen = miembros.find((m) => m.creativoId)
    const base = { creativoId: conImagen?.creativoId ?? null, creativoNombre: conImagen?.creativoNombre ?? null }
    if (miembros.length === 1) {
      const f = miembros[0]
      out.push({ numero: f.numero, vallas: [f.numero], ancho: f.ancho, alto: f.alto, ...base })
      continue
    }
    const tramo: VallaCorte[] = miembros.map((m) => ({
      numero: m.numero,
      ancho: m.ancho ?? 0,
      alto: m.alto ?? 0,
      huecoCm: m.huecoCm ?? null,
    }))
    const { lienzo } = corteDeImagen(tramo, 0)
    out.push({
      numero: k.startsWith('g:') ? miembros[0].grupoNumero ?? miembros[0].numero : `${miembros[0].numero}…${miembros[miembros.length - 1].numero}`,
      vallas: miembros.map((m) => m.numero),
      ancho: lienzo.ancho,
      alto: lienzo.alto,
      ...base,
      tramo,
    })
  }
  return out
}
