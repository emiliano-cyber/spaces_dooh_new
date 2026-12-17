// ============================================================================
//  lib/server/network-disponibilidad.ts — qué días tiene libres una pantalla.
// ----------------------------------------------------------------------------
//  Lo consume `GET /api/network/espacios` (11/11), la puerta por la que la
//  nueva app de Network jala los espacios con el switch encendido. Es puro a
//  propósito: recibe las reservas ya leídas y devuelve periodos, así que se
//  prueba sin base.
//
//  ─── La regla es la del alta de reservas, no otra ─────────────────────────
//  `campanas-repo.ts` (alta de una reserva) decide así si una pantalla cabe:
//   · ESTÁTICA → exclusiva: cualquier reserva no cancelada que pise la fecha
//     la ocupa. Aquí: capacidad 1.
//   · DIGITAL  → por slots: ocupada cuando las campañas DISTINTAS con reserva
//     activa llegan a `total_spots`. Sin `total_spots` no hay tope, y el alta
//     tampoco lo pone: siempre libre.
//  Si esta función y el alta divergen, la app ofrece fechas que luego no se
//  pueden vender. Por eso las reservas que entran aquí son las mismas que el
//  alta mira: todas las que no están CANCELADAS.
//
//  Una diferencia que hay que saber: aquí se cuenta DÍA A DÍA. El alta de una
//  digital cuenta las campañas que pisan CUALQUIER día del rango pedido, así
//  que un rango largo puede chocar aunque cada día suelto tenga hueco (la A en
//  la primera mitad y la B en la segunda, con tope 2). Lo que se publica como
//  libre es libre por día; vender un tramo largo lo valida el alta.
// ============================================================================

export interface ReservaOcupa {
  campanaId: string
  desde: string // YYYY-MM-DD, inclusivo
  hasta: string // YYYY-MM-DD, inclusivo
}

export interface Periodo {
  desde: string
  hasta: string
}

const DIA_MS = 86_400_000

function aDia(fecha: string): number {
  return Math.floor(Date.parse(`${fecha}T00:00:00Z`) / DIA_MS)
}
function aFecha(dia: number): string {
  return new Date(dia * DIA_MS).toISOString().slice(0, 10)
}

/**
 * Periodos libres de una pantalla entre `desde` y `hasta` (los dos inclusive).
 *
 * `capacidad` es cuántas campañas distintas caben el mismo día: 1 en una
 * estática, `total_spots` en una digital, y `null` cuando no hay tope.
 */
export function periodosLibres(
  desde: string,
  hasta: string,
  reservas: ReservaOcupa[],
  capacidad: number | null,
): Periodo[] {
  const ini = aDia(desde)
  const fin = aDia(hasta)
  if (!(fin >= ini)) return []
  if (capacidad == null) return [{ desde, hasta }]

  // Campañas distintas por día. Un Set por día y no un contador: dos reservas
  // de la misma campaña en la misma pantalla ocupan UN slot, igual que en el
  // `count(distinct campana_id)` del alta.
  const porDia = new Map<number, Set<string>>()
  for (const r of reservas) {
    const a = Math.max(aDia(r.desde), ini)
    const b = Math.min(aDia(r.hasta), fin)
    for (let d = a; d <= b; d++) {
      let s = porDia.get(d)
      if (!s) porDia.set(d, (s = new Set()))
      s.add(r.campanaId)
    }
  }

  const libres: Periodo[] = []
  let abierto: number | null = null
  for (let d = ini; d <= fin; d++) {
    const libre = (porDia.get(d)?.size ?? 0) < capacidad
    if (libre && abierto === null) abierto = d
    if (!libre && abierto !== null) {
      libres.push({ desde: aFecha(abierto), hasta: aFecha(d - 1) })
      abierto = null
    }
  }
  if (abierto !== null) libres.push({ desde: aFecha(abierto), hasta: aFecha(fin) })
  return libres
}

/** Capacidad de una pantalla según el alta de reservas (ver cabecera). */
export function capacidadDe(tipoMedio: string | null, totalSpots: number | null): number | null {
  if (tipoMedio !== 'PANTALLA_DIGITAL') return 1
  return totalSpots == null ? null : Number(totalSpots)
}

// ─── Vallas (dueño, 30/11) ───────────────────────────────────────────────────
//  Un sitio con vallas se vende entero o por partes (venta por valla, 26/11),
//  así que sus días libres ya no son uno solo. La regla es la del alta por
//  valla, `choqueDeVallas` en `campanas-repo.ts`, y no otra: una reserva ocupa
//  las vallas que tiene en `reserva_vallas` y, si no tiene NINGUNA (reserva de
//  antes de las vallas, o de `reservar()`), ocupa el sitio ENTERO. Si aquí se
//  usara otra regla, la app ofrecería vallas que el alta luego rechaza.
//  Una valla impresa es exclusiva (capacidad 1), como una estática.
//
//  VALLAS-DIGITALES (dueño, 17/12) · la valla de una pantalla DIGITAL se
//  comparte por spots, como la pantalla: su capacidad es `total_spots`
//  (`capacidadDe`), la misma que usa `choqueDeVallas`. Un conjunto de vallas
//  (el sitio entero, un grupo) está libre el día en que CADA UNA lo está: con
//  capacidad 1 es lo mismo que «ninguna reserva toca ninguna», pero con más
//  capacidad no — dos campañas en dos vallas distintas no llenan ninguna.

export interface ReservaDeSitio extends ReservaOcupa {
  /** Las vallas que ocupa. Vacío = el sitio entero. */
  vallaIds: string[]
}

export interface LibresConVallas {
  /** Libre para venderlo ENTERO: todas sus vallas vendibles libres. */
  sitio: Periodo[]
  vallas: Map<string, Periodo[]>
  /** Libre para vender el grupo completo: todas sus vallas libres. */
  grupos: Map<string, Periodo[]>
}

/** Los días que están libres en las DOS listas de periodos (ordenadas, sin solapes). */
function intersectar(a: Periodo[], b: Periodo[]): Periodo[] {
  const out: Periodo[] = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    const ini = a[i].desde > b[j].desde ? a[i].desde : b[j].desde
    const fin = a[i].hasta < b[j].hasta ? a[i].hasta : b[j].hasta
    if (ini <= fin) out.push({ desde: ini, hasta: fin })
    if (a[i].hasta < b[j].hasta) i++
    else j++
  }
  return out
}

function ocupaAlguna(r: ReservaDeSitio, ids: Set<string>): boolean {
  return r.vallaIds.length === 0 || r.vallaIds.some((id) => ids.has(id))
}

export function libresConVallas(
  desde: string,
  hasta: string,
  vallas: { id: string; grupoId: string | null }[],
  reservas: ReservaDeSitio[],
  capacidad: number | null = 1,
): LibresConVallas {
  const libresDeUna = (id: string) =>
    periodosLibres(desde, hasta, reservas.filter((r) => ocupaAlguna(r, new Set([id]))), capacidad)
  const porValla = new Map(vallas.map((v) => [v.id, libresDeUna(v.id)]))
  const libresDe = (ids: Set<string>): Periodo[] =>
    ids.size === 0
      ? periodosLibres(desde, hasta, reservas.filter((r) => ocupaAlguna(r, ids)), capacidad)
      : [...ids].map((id) => porValla.get(id) ?? libresDeUna(id)).reduce(intersectar)

  const porGrupo = new Map<string, Set<string>>()
  for (const v of vallas) {
    if (!v.grupoId) continue
    if (!porGrupo.has(v.grupoId)) porGrupo.set(v.grupoId, new Set())
    porGrupo.get(v.grupoId)!.add(v.id)
  }
  return {
    sitio: libresDe(new Set(vallas.map((v) => v.id))),
    vallas: new Map(vallas.map((v) => [v.id, libresDe(new Set([v.id]))])),
    grupos: new Map([...porGrupo].map(([g, ids]) => [g, libresDe(ids)])),
  }
}
