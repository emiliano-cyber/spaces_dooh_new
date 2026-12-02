// ============================================================================
//  lib/vallas/medida-arte.ts — CONTRA QUÉ SE VALORA UN ARTE EN UN SITIO DE
//  VALLAS (VALLAS-CORTE, dueño 30/11)
// ----------------------------------------------------------------------------
//  La imprenta valora cada arte (proporción, DPI) contra «la lona». En un
//  sitio normal la lona es el sitio entero; en un sitio de vallas NO: la
//  imagen va en una valla, en un grupo de una sola imagen o en un tramo que
//  juntó la campaña, y se diseña a la medida de ESA pieza (en un tramo, el
//  lienzo con los marcos incluidos). Medirla contra el sitio entero decía, p.
//  ej., «se recorta 25 % por los costados» de un mural de 9.5 × 3 m que cabía
//  justo, y callaba lo contrario.
//
//  Regla: la primera pieza de la orden que lleva ese creativo (en el orden de
//  la pared). Si el creativo no está puesto en ninguna, null: quien llama cae
//  a la medida de la orden o del sitio, como siempre.
// ============================================================================

import type { PiezaImpresion } from './impresion'

export type MedidaDeValla = { ancho: number; alto: number; origen: 'valla'; pieza: string }

export function medidaDeArteEnVallas(piezas: PiezaImpresion[] | undefined, creativoId: string): MedidaDeValla | null {
  const p = piezas?.find((x) => x.creativoId === creativoId && (x.ancho ?? 0) > 0 && (x.alto ?? 0) > 0)
  return p ? { ancho: p.ancho!, alto: p.alto!, origen: 'valla', pieza: p.numero } : null
}
