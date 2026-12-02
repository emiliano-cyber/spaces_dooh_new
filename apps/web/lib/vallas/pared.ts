// ============================================================================
//  lib/vallas/pared.ts — EL LUGAR DE CADA VALLA EN SU PARED (VALLAS-CORTE, 30/11)
// ----------------------------------------------------------------------------
//  Una imagen que cruza vallas se corta en el orden en que están en la pared,
//  no en el de su número (una pared numerada al revés existe). Ese orden ya lo
//  decide el plano (`armarPlano`: cara → bloques → cuadros, con la fila
//  reacomodada a mano si alguien la acomodó); aquí se REUSA en vez de
//  repetirlo, para que el corte y el dibujo no puedan contar paredes
//  distintas.
//
//  Dos vallas son CONTIGUAS si están en la misma fila (cara) y una sigue
//  inmediatamente a la otra: un silencio o una valla en medio las separa. Una
//  esquina no las separa: la imagen dobla con la pared.
// ============================================================================

import { armarPlano } from './plano'
import type { GrupoVallas, Valla } from './tipos'

export type LugarEnPared = { orden: number; fila: string }

/** Lugar de cada valla activa (silencios incluidos: también ocupan pared). */
export function lugaresEnPared(vallas: Valla[], grupos: GrupoVallas[]): Map<string, LugarEnPared> {
  const out = new Map<string, LugarEnPared>()
  let orden = 0
  for (const sitio of armarPlano({ vallas, grupos, sitios: [], ocupaciones: [] })) {
    sitio.filas.forEach((f, i) => {
      for (const b of f.bloques) for (const c of b.cuadros) out.set(c.id, { orden: orden++, fila: `${sitio.sitioId}:${i}` })
    })
  }
  return out
}

/** ¿Estas vallas forman un tramo seguido de una misma fila? (2 o más) */
export function sonContiguas(ids: string[], lugares: Map<string, LugarEnPared>): boolean {
  if (ids.length < 2) return false
  const ls = ids.map((id) => lugares.get(id))
  if (ls.some((l) => !l)) return false
  const fila = ls[0]!.fila
  if (ls.some((l) => l!.fila !== fila)) return false
  const ordenes = ls.map((l) => l!.orden).sort((a, b) => a - b)
  return ordenes.every((o, i) => i === 0 || o === ordenes[i - 1] + 1)
}
