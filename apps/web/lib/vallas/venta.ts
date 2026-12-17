// ============================================================================
//  lib/vallas/venta.ts — LA TARIFA DE UN RENGLÓN QUE VENDE VALLAS (26/11).
//  Puro: sin servidor ni React. Lo usan la pantalla de propuestas y el
//  servidor (`propuestas-controller.ts`, `prepararLineas`), por lo mismo que
//  `lib/tarifa-calculada.ts`: si la pantalla calculara con una regla y el
//  servidor con otra, el vendedor vería un precio y el servidor le contestaría
//  «solo un gerente puede cambiar la tarifa» sin que nadie hubiera tocado nada.
// ----------------------------------------------------------------------------
//  Las tres reglas del dueño (26/11):
//
//   1. «Por valla y por sitio se maneja separado»: un renglón SIN vallas vende
//      el sitio entero a la tarifa del sitio (eso no pasa por aquí); CON
//      vallas, la tarifa base es la suma de lo elegido.
//   2. «Si un sitio de 3 vallas se usa como solo una imagen, se considera un
//      precio único»: un grupo `una_imagen` se vende ENTERO y a su
//      `tarifaMensual`, no a la suma de sus vallas. Elegir solo una parte de
//      él no se puede: no hay media imagen.
//   3. Una valla suelta (o de un grupo `separadas`) cuesta su `tarifaMensual`.
//
//  Las tarifas de valla y de grupo son MENSUALES (como `sitios.tarifa_mensual`),
//  así que un renglón por vallas se vende por mes: la cantidad son los meses
//  del periodo, como cualquier renglón mensual.
//
//  VALLAS-CATORCENA (26/11) · o POR CATORCENA, con su tarifa PROPIA
//  (`tarifaCatorcenal`, decisión del dueño: no se deriva del mes) y en el
//  calendario fijo de `lib/vallas/catorcenas.ts`. La cantidad son las
//  catorcenas del periodo. Otra unidad no se calcula.
//
//  Una tarifa que falta (NULL) no es cero: el renglón queda «sin tarifa
//  calculada» y, como cualquier pantalla sin tarifa, solo un gerente puede
//  ponerle precio (`decidirPrecioItem`).
// ============================================================================

import type { GrupoVallas, Valla } from './tipos'

/** La unidad por omisión de un renglón de vallas. */
export const UNIDAD_VALLAS = 'mensual'
/** Las unidades en las que se tarifa un renglón de vallas (26/11). */
export const UNIDADES_VALLAS = ['mensual', 'catorcenal'] as const
export type UnidadVallas = (typeof UNIDADES_VALLAS)[number]
export const esUnidadVallas = (u: unknown): u is UnidadVallas => UNIDADES_VALLAS.includes(u as UnidadVallas)

/** La tarifa de lista de una valla o un grupo en esa unidad. */
const tarifaEn = (x: { tarifaMensual?: number | null; tarifaCatorcenal?: number | null }, unidad: UnidadVallas) =>
  (unidad === 'catorcenal' ? x.tarifaCatorcenal : x.tarifaMensual) ?? null

export type ParteVenta =
  | { tipo: 'grupo'; grupoId: string; numero: string; vallaIds: string[]; tarifa: number | null }
  | { tipo: 'valla'; vallaId: string; numero: string; tarifa: number | null }

export type ProblemaVenta = 'vacia' | 'ajena' | 'silencio' | 'grupo-incompleto'

export type TarifaVallas =
  | {
      ok: true
      /** Suma de lo elegido, por periodo de la unidad. Con alguna parte sin tarifa, la suma de las que sí tienen. */
      tarifa: number
      /** ¿Todas las partes tienen tarifa? Si no, el número no es «la tarifa». */
      calculable: boolean
      partes: ParteVenta[]
    }
  | { ok: false; problema: ProblemaVenta; numero?: string }

/** Lo que se puede vender de un sitio: sus vallas activas que no son silencio. */
export function vallasVendibles(vallas: Valla[], sitioId: string): Valla[] {
  return vallas.filter((v) => v.sitioId === sitioId && v.activo && !v.silencio)
}

const comparaNumero = (a: string, b: string) => a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' })
const redondea = (n: number) => Math.round(n * 100) / 100

/**
 * La tarifa de un renglón que vende `elegidas` del sitio `sitioId`, por
 * periodo de `unidad` (mes por omisión, o catorcena). `vallas` y `grupos`
 * pueden traer las de toda la organización: aquí se filtran las del sitio.
 */
export function tarifaDeVallas(e: {
  sitioId: string
  vallas: Valla[]
  grupos: GrupoVallas[]
  elegidas: readonly string[]
  unidad?: UnidadVallas
}): TarifaVallas {
  const unidad = e.unidad ?? UNIDAD_VALLAS
  const unicas = [...new Set(e.elegidas)]
  if (!unicas.length) return { ok: false, problema: 'vacia' }
  const delSitio = new Map(e.vallas.filter((v) => v.sitioId === e.sitioId).map((v) => [v.id, v]))
  const vendibles = new Map(vallasVendibles(e.vallas, e.sitioId).map((v) => [v.id, v]))
  for (const id of unicas) {
    const v = delSitio.get(id)
    if (!v || !v.activo) return { ok: false, problema: 'ajena' }
    if (v.silencio) return { ok: false, problema: 'silencio', numero: v.numero }
  }
  const grupos = new Map(e.grupos.map((g) => [g.id, g]))
  const elegidas = new Set(unicas)
  const partes: ParteVenta[] = []
  const vistos = new Set<string>()
  const enOrden = [...unicas].map((id) => vendibles.get(id)!).sort((a, b) => comparaNumero(a.numero, b.numero))
  for (const v of enOrden) {
    const g = v.grupoId ? grupos.get(v.grupoId) : undefined
    if (g && g.modo === 'una_imagen') {
      if (vistos.has(g.id)) continue
      vistos.add(g.id)
      const miembros = [...vendibles.values()].filter((x) => x.grupoId === g.id)
      if (miembros.some((m) => !elegidas.has(m.id))) return { ok: false, problema: 'grupo-incompleto', numero: g.numero }
      partes.push({
        tipo: 'grupo',
        grupoId: g.id,
        numero: g.numero,
        vallaIds: miembros.map((m) => m.id),
        tarifa: tarifaEn(g, unidad),
      })
    } else {
      partes.push({ tipo: 'valla', vallaId: v.id, numero: v.numero, tarifa: tarifaEn(v, unidad) })
    }
  }
  const tarifa = redondea(partes.reduce((s, p) => s + (p.tarifa ?? 0), 0))
  return { ok: true, tarifa, calculable: partes.every((p) => p.tarifa != null), partes }
}

/**
 * VALLAS-DIGITALES (dueño, 17/12) · en una pantalla DIGITAL elegir vallas se
 * cobra por spots, como la pantalla: la tarifa del sitio —la de su unidad, su
 * franja o su calculadora, la misma que «Sitio entero»— repartida entre sus
 * vallas VENDIBLES. 2 de 4 = la mitad; todas = el sitio entero, ni un centavo
 * más. El dueño eligió «proporcional» a propósito: «tarifa completa por valla»
 * habría hecho que el sitio entero costara de pronto tarifa × vallas.
 *
 * Solo cuentan las vallas vendibles del sitio y cada una una vez: un silencio,
 * una de baja, otra de otro sitio o una repetida no suben el precio. La valida
 * antes `tarifaDeVallas` (ajena, silencio, grupo incompleto); esto solo cuenta.
 *
 * La usan el servidor (`propuestas-controller.ts`) y la pantalla de propuestas
 * con el MISMO redondeo al centavo: si contaran distinto, el precio de la
 * pantalla le saldría al servidor como «tarifa cambiada» y pediría un gerente.
 */
export function tarifaProporcionalDeVallas(e: {
  tarifaSitio: number
  sitioId: string
  vallas: Valla[]
  elegidas: readonly string[]
}): { tarifa: number; elegidas: number; total: number } {
  const vendibles = new Set(vallasVendibles(e.vallas, e.sitioId).map((v) => v.id))
  const elegidas = new Set(e.elegidas.filter((id) => vendibles.has(id))).size
  const total = vendibles.size
  return { tarifa: total ? redondea((e.tarifaSitio * elegidas) / total) : 0, elegidas, total }
}

/**
 * Lo que se le ofrece a quien vende, en el orden de la pared: cada grupo
 * `una_imagen` como UNA opción (con su precio único) y cada valla suelta o de
 * grupo `separadas` como la suya. Elegir una opción de grupo elige todas sus
 * vallas.
 */
export type OpcionVenta =
  | { tipo: 'grupo'; grupoId: string; numero: string; vallaIds: string[]; tarifa: number | null }
  | { tipo: 'valla'; vallaId: string; numero: string; tarifa: number | null }

export function opcionesDeVenta(e: { sitioId: string; vallas: Valla[]; grupos: GrupoVallas[]; unidad?: UnidadVallas }): OpcionVenta[] {
  const unidad = e.unidad ?? UNIDAD_VALLAS
  const grupos = new Map(e.grupos.map((g) => [g.id, g]))
  const vendibles = vallasVendibles(e.vallas, e.sitioId).sort((a, b) => comparaNumero(a.numero, b.numero))
  const out: OpcionVenta[] = []
  const vistos = new Set<string>()
  for (const v of vendibles) {
    const g = v.grupoId ? grupos.get(v.grupoId) : undefined
    if (g && g.modo === 'una_imagen') {
      if (vistos.has(g.id)) continue
      vistos.add(g.id)
      out.push({
        tipo: 'grupo',
        grupoId: g.id,
        numero: g.numero,
        vallaIds: vendibles.filter((x) => x.grupoId === g.id).map((x) => x.id),
        tarifa: tarifaEn(g, unidad),
      })
    } else {
      out.push({ tipo: 'valla', vallaId: v.id, numero: v.numero, tarifa: tarifaEn(v, unidad) })
    }
  }
  return out
}

/**
 * VALLAS-VENTA fase 4 (dueño, 26/11) · qué vallas vendibles del sitio ya ocupa
 * otra campaña en el periodo pedido: valla → nombre de la campaña. Una
 * ocupación sin `vallaIds` (reserva de antes, o de `reservar()`) ocupa TODAS
 * las del sitio. Pura: la pantalla la usa para no ofrecer lo ocupado; el
 * servidor lo vuelve a comprobar al generar la campaña (`choqueDeVallas`).
 */
export function vallasOcupadas(e: {
  sitioId: string
  vallas: Valla[]
  ocupaciones: { sitioId: string; campanaNombre: string; campanaId?: string; vallaIds?: string[] | null }[]
  /**
   * VALLAS-DIGITALES (dueño, 17/12) · cuántas campañas distintas caben en una
   * valla a la vez: 1 en una impresa (la regla de siempre), `total_spots` en
   * la de una pantalla digital, que se comparte por spots. `null` = sin tope:
   * nunca está llena. La misma cuenta que `choqueDeVallas` en el servidor.
   */
  capacidad?: number | null
}): Map<string, string> {
  const capacidad = e.capacidad === undefined ? 1 : e.capacidad
  if (capacidad == null) return new Map()
  const delSitio = vallasVendibles(e.vallas, e.sitioId).map((v) => v.id)
  const porValla = new Map<string, Map<string, string>>()
  for (const o of e.ocupaciones) {
    if (o.sitioId !== e.sitioId) continue
    const ids = o.vallaIds?.length ? o.vallaIds : delSitio
    for (const id of ids) {
      if (!delSitio.includes(id)) continue
      if (!porValla.has(id)) porValla.set(id, new Map())
      porValla.get(id)!.set(o.campanaId ?? o.campanaNombre, o.campanaNombre)
    }
  }
  const out = new Map<string, string>()
  for (const id of delSitio) {
    const campanas = porValla.get(id)
    // Impresa: se nombra la PRIMERA que la ocupa (lo de siempre). Digital: las
    // que la llenan entre todas.
    if (campanas && campanas.size >= capacidad)
      out.set(id, capacidad === 1 ? [...campanas.values()][0] : [...campanas.values()].join(', '))
  }
  return out
}
