import 'server-only'
import { z } from 'zod'
import { AppError, validar } from './errores'
import {
  crearPropuesta,
  aprobarItem,
  agregarItems,
  quitarItem,
  rangoDePropuesta,
  PropuestaError,
  type PropuestaInput,
} from './propuestas-repo'
import { cantidadEfectiva, diasInclusivos, precioItem, UNIDADES, type Unidad } from '@/lib/periodos'
import { PERIODICIDAD_VALUES } from '@/lib/renta-periodicidad'
import { listarFranjas } from './rejilla-repo'
import { listarEscalasVolumen } from './volumen-repo'
import { resolverVolumen, SIN_VOLUMEN } from '@/lib/volumen'
import { decidirPrecioItem, tarifaCalculada } from '@/lib/tarifa-calculada'
import { tarifaDeVallas, tarifaProporcionalDeVallas, UNIDAD_VALLAS, esUnidadVallas, type ProblemaVenta } from '@/lib/vallas/venta'
import { catorcenasEnPeriodo } from '@/lib/vallas/catorcenas'
import {
  decidirPrecioCalculadora,
  duracionSpotSeg,
  espaciosLibres,
  horasDeHorario,
  horasPorOmision,
  resolverCalculadora,
  tarifaBaseCalculadora,
  usaCalculadora,
} from '@/lib/calculadora-spots'
import { datosDelLoop, datosParaTarifar } from './tarifas-repo'
import { usuarioActual, tienePermiso } from './auth'
import { marcaPropuesta } from '@/lib/propuesta-marca'

// ============================================================================
//  lib/server/propuestas-controller.ts — Alta de propuestas y aprobación de sus
//  sitios. La economía (divisor/snapshot/guard $0) vive en el model; aquí se
//  valida la forma de entrada. PropuestaError → HTTP.
//
//  Contratación por tiempo: cada ítem lleva unidad (mes/semana/día/spot/hora),
//  su tarifa por unidad y —opcional— la programación de spots (spots/día). El
//  PRECIO se calcula AQUÍ en el servidor (tarifa × cantidad), no se confía en el
//  que manda el cliente, para que la UI no pueda inflar/bajar el precio de lista.
//
//  ─── VOL-01 · EL DESCUENTO POR VOLUMEN LO DECIDE EL SERVIDOR ──────────────
//  El cliente manda la CANTIDAD; el porcentaje sale de `escalas_volumen`, leída
//  bajo RLS con el tenant de la sesión. Nunca entra por el cuerpo, y el
//  `itemSchema` no lo declara: ése es el candado, igual que con el vendedor.
//
//  Y conviene decir por qué se insiste: hasta el 2026-10-01 la `tarifaUnitaria`
//  de la Fase 1 se copiaba tal cual de lo que mandaba el navegador (hallazgo
//  B40), así que se podía cerrar una venta de prime a 1 peso con un `curl`.
//
//  ─── PRECIO-01 · LA TARIFA BASE TAMBIÉN LA DECIDE EL SERVIDOR (2026-10-01) ─
//  Decisión del dueño: «en propuestas aparte de ser calculado el gerente será
//  el único que podrá poner otro precio diferente al de la tarifa e igual
//  usuarios superiores». El servidor calcula la tarifa de cada línea con la
//  MISMA función que la pantalla (`lib/tarifa-calculada.ts`) sobre los datos de
//  ESTA organización (`tarifas-repo.ts`, bajo RLS y con `and tenant_id`):
//
//    · precio = tarifa (al centavo) → se guarda, sin ajuste;
//    · precio ≠ tarifa y la sesión NO tiene `comercial.aprobar` → 403 y no se
//      guarda NADA, ni las líneas buenas de la misma propuesta;
//    · precio ≠ tarifa con `comercial.aprobar` → se guarda con la tarifa
//      calculada al lado y el repo anota quién la ajustó (de la SESIÓN).
//
//  403 y no 409: no es un conflicto con el estado del recurso —reintentar lo
//  mismo daría lo mismo—, es que a ESA persona no le toca esa acción. Es el
//  mismo código que devuelve decidir un cupón sin `comercial.aprobar`
//  (`/api/propuestas/:id/codigo/decision`), que es la misma pareja de roles.
//
//  Lo que NO cambia: el volumen, el descuento comercial, el cupón, el paquete y
//  el snapshot se componen ENCIMA del precio de la línea exactamente igual que
//  antes. La tarifa es el escalón base, y es el único que esto vigila.
//
//  ─── ADR 0042 · LA CANTIDAD DE SPOTS TAMBIÉN LA DECIDE EL SERVIDOR ────────
//  Una línea de pantalla digital por spot puede traer los parámetros de la
//  calculadora (espacios del loop, horas al día, Roadblock y su prima). Si los
//  trae, el servidor RECALCULA la cantidad con la misma función que la
//  pantalla (`lib/calculadora-spots.ts`) sobre el loop de ESTA organización, y
//  rechaza la que no cuadre: si se copiara, una `cantidad: 100` con un `curl`
//  bajaría el total sin tocar la tarifa — B40 por la otra puerta.
//
//    · parámetros mal o cantidad que no cuadra → 400;
//    · más espacios que los libres, o un Roadblock sin el loop entero → 409;
//    · prima de Roadblock > 0 sin `comercial.aprobar` → 403;
//    · prima con permiso → la tarifa esperada es calculada × (1+prima), y la
//      línea queda como AJUSTE, con su `precio_ajustado_por` y su Actividad.
//
//  ADR 0043 · y desde el 2026-10-06 el PRECIO de esa línea tampoco es la
//  modalidad `spot`: es la tarifa mensual repartida entre los spots del loop
//  (`tarifaBaseCalculadora`), y el loop es la ocupación de hoy más la línea.
//  Es la cuenta de la calculadora HTML del dueño. La regla de quién puede
//  apartarse de ese precio es la misma.
//
//  Una línea SIN parámetros sigue exactamente como antes: la calculadora no
//  existe para ella, ni para las pantallas fijas ni para las demás unidades.
// ============================================================================

const UNIDADES_VALIDAS = UNIDADES.map((u) => u.unidad) as [Unidad, ...Unidad[]]

// ADR 0042 · una línea SIN calculadora, dicho explícitamente y no dejado en
// `undefined`: el repo escribe `roadblock = false` y lo demás en NULL, que es
// «no usó la calculadora» — lo de siempre.
const SIN_CALCULADORA = {
  espaciosComprados: null,
  horasDia: null,
  roadblock: false,
  primaRoadblockPct: null,
} as const

// Campos numéricos opcionales: el front manda `null` cuando no aplican (p. ej.
// spots/día vacío), así que van con `.nullish()` — `.optional()` solo aceptaría
// `undefined` y `z.coerce.number()` convertiría null→0, fallando en `.positive()`.
// Mismo enum que `periodicidad_pago` en la BD y que arrendadores-controller:
// los tres lo toman ya de lib/renta-periodicidad.ts.
const PERIODICIDADES_RENTA = PERIODICIDAD_VALUES

const itemSchema = z.object({
  sitioId: z.string().min(1),
  unidad: z.enum(UNIDADES_VALIDAS).optional(),
  tarifaUnitaria: z.coerce.number().nonnegative().nullish(),
  // Cantidad manual (solo se usa para spot/hora; las unidades de tiempo la
  // derivan del rango). Para tiempo se ignora.
  cantidad: z.coerce.number().positive().nullish(),
  spotsPorDia: z.coerce.number().int().positive().nullish(),
  // Precio directo (compatibilidad hacia atrás / propuestas sin unidad).
  precio: z.coerce.number().nonnegative().nullish(),
  // Renta que se le paga al PROPIETARIO por esta pantalla (el costo). Capturarla
  // aquí hace que el contrato nazca completo al generar la campaña, en vez de
  // como pendiente sin importe (ADR 0001). Opcional: sin ella todo sigue igual.
  rentaMonto: z.coerce.number().nonnegative().nullish(),
  rentaPeriodicidad: z.enum(PERIODICIDADES_RENTA).nullish(),
  rentaArrendadorId: z.string().uuid().nullish(),
  // REJILLA-01 · la FRANJA contratada (ADR 0039, Fase 1). Al revés que el
  // vendedor del mismo día, ésta SÍ entra por el cuerpo: la elige quien vende y
  // no hay de dónde deducirla. Por eso se valida contra el catálogo de la
  // organización antes de escribir —abajo— y por eso la FK de la base es
  // COMPUESTA con el tenant. Opcional: casi ninguna venta la usa.
  // Acotado: el rechazo NOMBRA el identificador para poder diagnosticarlo, y
  // sin tope alguien haría que el servidor le devolviera lo que él mandó.
  franjaId: z.string().trim().min(1).max(64).nullish(),
  // ADR 0042 · los parámetros de la CALCULADORA DE SPOTS. Entran por el cuerpo
  // —los elige quien vende, como la franja—, pero la CANTIDAD que sale de ellos
  // la recalcula el servidor. Opcionales: sin ninguno la línea es la de siempre.
  // Los rangos de aquí son la forma; los que dependen de la pantalla (techo de
  // espacios y de horas) los mira `resolverCalculadora`.
  espaciosComprados: z.coerce.number().int().positive().nullish(),
  horasDia: z.coerce.number().positive().max(24).nullish(),
  roadblock: z.boolean().nullish(),
  primaRoadblockPct: z.coerce.number().min(0).max(100).nullish(),
  // VALLAS-VENTA (dueño, 26/11) · las vallas que vende esta línea. Vacía o
  // ausente = el SITIO ENTERO a la tarifa del sitio, como siempre. Con vallas,
  // la tarifa base es la de `lib/vallas/venta.ts` (precio único del grupo
  // una_imagen + tarifa de cada suelta), y la recalcula el servidor.
  vallaIds: z.array(z.string().uuid()).max(200).nullish(),
})

const crearSchema = z
  .object({
    nombre: z.string().trim().min(1, 'El nombre es obligatorio'),
    clienteId: z.string().nullish(),
    agenciaId: z.string().nullish(),
    comisionPct: z.coerce.number().min(0).max(100).optional(),
    fechaInicio: z.string().min(1, 'Fecha de inicio requerida'),
    fechaFin: z.string().min(1, 'Fecha de fin requerida'),
    items: z.array(itemSchema).min(1, 'Agrega al menos un sitio'),
    notas: z.string().nullish(),
    // ADR 0051 §3 · opcional; quién puede usarla lo decide la ruta.
    oportunidadId: z.string().uuid().nullish(),
    // BONIFICACION (dueño, 26/11) · la campaña pagada a la que bonifica. La
    // revisa el repo (`revisarCampanaBonificada`); aprobarla es solo de mando.
    bonificaCampanaId: z.string().uuid().nullish(),
    // PROP-MARCA (20/11) · la marca que se anuncia, para la competencia de
    // marcas de Vallas. Opcional: vacía → null, que es «cuenta el cliente».
    marca: marcaPropuesta,
  })
  .refine((d) => new Date(d.fechaFin) >= new Date(d.fechaInicio), {
    message: 'La fecha fin no puede ser anterior a la de inicio',
    path: ['fechaFin'],
  })

/**
 * PRECIO-01 · una línea cuyo precio se apartó de la tarifa calculada (o que no
 * tenía tarifa), puesta por alguien con `comercial.aprobar`. El route la anota
 * en Actividad; viaja APARTE de la propuesta para no publicarla en la
 * respuesta de la API.
 */
export type AjusteTarifa = {
  sitioId: string
  sitioNombre: string
  unidad: string
  tarifaCalculada: number | null
  tarifa: number
  /** ADR 0042 · la prima del Roadblock, si el ajuste fue por ella. */
  primaRoadblockPct?: number | null
}

type ItemEntrada = z.infer<typeof itemSchema>

/**
 * Las LÍNEAS de una propuesta, resueltas en el servidor: franja contra el
 * catálogo, volumen, calculadora de spots, tarifa calculada y quién puede
 * apartarse de ella. La usan el alta (`crearPropuestaCtrl`) y, desde el 29/10,
 * agregar sitios a una propuesta ya creada (`agregarSitiosCtrl`): un sitio
 * agregado después pasa EXACTAMENTE por las mismas reglas que uno del alta. Dos
 * copias de esto divergirían, y la que se quedara atrás sería la puerta para
 * vender a 1 peso (B40).
 */
/**
 * Lo que se le dice a quien vende cuando las vallas elegidas no se pueden
 * vender así. LITERALES a propósito: pasan por el catálogo de errores del
 * servidor (`lib/i18n/errores-servidor.ts`) y llegan traducidos. El detalle
 * con el número de la valla ya lo da la pantalla antes de mandar
 * (`propuestas.alta.vallas.error.*`); esto es la red del servidor.
 */
const MENSAJE_VENTA: Record<ProblemaVenta, string> = {
  vacia: 'Elige al menos una valla.',
  ajena: 'Alguna de esas vallas no es de ese sitio o está dada de baja.',
  silencio: 'Una de esas vallas es un silencio: no se vende.',
  'grupo-incompleto': 'Un grupo de una sola imagen se vende completo.',
}

async function prepararLineas(d: { fechaInicio: string; fechaFin: string; items: ItemEntrada[] }) {

  // REJILLA-01 · la franja contratada se comprueba contra el catálogo ACTIVO de
  // esta organización, y solo si alguien la usa.
  //
  // `listarFranjas()` lee bajo RLS y sin argumentos devuelve solo las activas,
  // así que esta única llamada cierra los dos casos de golpe: una franja de otra
  // organización no aparece en la lista, y una desactivada tampoco. Poder
  // vender una franja apagada haría que apagarla no significara nada.
  //
  // La FK compuesta `(franja_id, tenant_id)` de la base ya rechazaría la ajena
  // —y es la que de verdad cierra el agujero R2, porque una validación es algo
  // que alguien puede olvidar en la siguiente ruta—. Esto es para que quien lo
  // lea vea una frase y no un error de restricción.
  //
  // El `if` no es micro-optimización: toda la base instalada vende sin franja, y
  // sin él cada alta de propuesta pagaría un viaje a la base por un catálogo que
  // no va a usar.
  const franjasPedidas = d.items.map((it) => it.franjaId ?? null).filter((f): f is string => !!f)
  // ADR 0042 · el catálogo se guarda: la calculadora toma de la franja elegida
  // el techo de horas al día, y no hay por qué leerlo dos veces.
  let catalogoFranjas: Awaited<ReturnType<typeof listarFranjas>> = []
  if (franjasPedidas.length) {
    catalogoFranjas = await listarFranjas()
    const validas = new Set(catalogoFranjas.map((f) => f.id))
    const mala = franjasPedidas.find((f) => !validas.has(f))
    if (mala) {
      throw new AppError(
        `La franja horaria "${mala}" no existe en esta organización o está desactivada.`,
        400,
      )
    }
  }

  // VOL-01 · la escala de volumen de ESTA organización, leída UNA vez.
  //
  // Una sola consulta por propuesta y no una por línea: son pocas filas —un
  // puñado de tramos por unidad— y el índice único las sirve enteras. Aquí no
  // hay un `if` que la evite como con las franjas, y es a propósito: saber si
  // aplica exige haber leído la escala, y un atajo que la salte cuando «parece»
  // que no hay volumen es exactamente la clase de optimización que acaba
  // vendiendo sin el descuento que el dueño capturó.
  //
  // Sin tramos, `resolverVolumen` devuelve 0 para todo y la propuesta sale
  // idéntica a como salía antes de esta fase (invariante 3).
  const escala = await listarEscalasVolumen()
  const tramosDe = (unidad: string) => escala.filter((t) => t.unidad === unidad)

  /**
   * El volumen de una línea, resuelto aquí y no en ninguna otra parte.
   *
   * Devuelve las dos columnas juntas para que no se puedan escribir por
   * separado: un porcentaje sin su umbral es un descuento que no se puede
   * auditar, y un umbral sin porcentaje no es nada.
   */
  const volumenDelItem = (unidad: string, cantidad: number) => {
    const v = resolverVolumen(tramosDe(unidad), cantidad) ?? SIN_VOLUMEN
    return { descuentoVolumenPct: v.descuentoPct, volumenDesde: v.desdeCantidad }
  }

  // ADR 0042 · la CALCULADORA DE SPOTS, línea a línea y ANTES que el precio.
  //
  // El loop se lee UNA vez y SOLO si alguna línea la usa, por la misma razón
  // que las franjas: la base instalada cotiza sin ella.
  //
  // Va antes que la tarifa a propósito: un 400 o un 409 de aquí («la cantidad
  // no cuadra», «no hay espacios libres») es lo que el vendedor tiene que
  // arreglar primero, y un 403 por la prima no le diría nada de eso.
  // VALLAS-VENTA (26/11) · las líneas que venden vallas, resueltas ANTES que
  // todo lo demás: si una pide media imagen o un silencio, eso es lo que hay
  // que corregir primero. Las vallas se leen UNA vez y solo si alguien las usa:
  // la base instalada vende sitios enteros.
  const conVallas = d.items.some((it) => (it.vallaIds?.length ?? 0) > 0)
  // Con la función APAGADA (sin `VALLAS=1`, 26/11) no se vende por valla: el
  // dueño pidió que no sea usable todavía. La pantalla ni lo ofrece; esto es
  // para que tampoco entre por la API.
  if (conVallas && !(await import('@/lib/entorno')).vallasActivas()) {
    throw new AppError('La venta por valla no está encendida en esta instancia.', 400)
  }
  // Import diferido: `vallas-repo` arrastra la sesión y el tenant, y quien
  // vende sitios enteros (casi todos, y las pruebas unitarias de este
  // controlador) no tiene por qué cargarlo.
  const vyg = conVallas ? await (await import('./vallas-repo')).listarVallasYGrupos() : null
  // VALLAS-DIGITALES (dueño, 17/12) · qué pantallas de las líneas de vallas son
  // DIGITALES, con el mismo criterio que la calculadora (`tipo_medio`). Una de
  // otra organización no aparece y se trata como impresa: la regla estricta.
  const loopVallas = conVallas
    ? await datosDelLoop(d.items.filter((it) => it.vallaIds?.length).map((it) => it.sitioId))
    : null
  const ventas = d.items.map((it) => {
    if (!vyg || !it.vallaIds?.length) return null
    // En una pantalla DIGITAL elegir vallas se cotiza como la pantalla —su
    // unidad, su franja, su calculadora— y la tarifa se reparte entre sus
    // vallas (`tarifaProporcionalDeVallas`). Aquí solo se comprueba que lo
    // elegido se pueda vender: ajena, silencio, grupo de una imagen a medias.
    if (loopVallas?.sitios.get(it.sitioId)?.digital) {
      const r = tarifaDeVallas({ sitioId: it.sitioId, vallas: vyg.vallas, grupos: vyg.grupos, elegidas: it.vallaIds })
      if (!r.ok) throw new AppError(MENSAJE_VENTA[r.problema], 400)
      return { digital: true as const, elegidas: it.vallaIds }
    }
    // Una línea de vallas es estática, por mes o por catorcena: ni calculadora
    // de spots, ni franja (la rejilla es de la pantalla, no de la valla), ni
    // otra unidad.
    if (usaCalculadora(it)) throw new AppError('Una línea de vallas no usa la calculadora de spots.', 400)
    if (it.franjaId) throw new AppError('Una línea de vallas no lleva franja horaria.', 400)
    if (it.unidad && !esUnidadVallas(it.unidad)) throw new AppError('Las vallas se venden por mes o por catorcena.', 400)
    const unidad = esUnidadVallas(it.unidad) ? it.unidad : UNIDAD_VALLAS
    // VALLAS-CATORCENA (dueño, 26/11) · por catorcena, en el CALENDARIO FIJO
    // (`lib/vallas/catorcenas.ts`): el periodo empieza en el primer día de una
    // catorcena y termina en el último de otra. Si no, la cantidad saldría con
    // fracciones y la valla quedaría con huecos que nadie puede vender.
    if (unidad === 'catorcenal' && catorcenasEnPeriodo(String(d.fechaInicio).slice(0, 10), String(d.fechaFin).slice(0, 10)) == null) {
      throw new AppError('Por catorcena, el periodo tiene que empezar y terminar en los cortes del calendario de catorcenas.', 400)
    }
    if (it.tarifaUnitaria == null) throw new AppError('Falta la tarifa de la línea de vallas.', 400)
    const r = tarifaDeVallas({ sitioId: it.sitioId, vallas: vyg.vallas, grupos: vyg.grupos, elegidas: it.vallaIds, unidad })
    if (!r.ok) throw new AppError(MENSAJE_VENTA[r.problema], 400)
    return { ...r, digital: false as const, unidad }
  })
  // Desde aquí la línea de vallas es una línea MENSUAL (o CATORCENAL) más; la
  // de una pantalla digital conserva su unidad, como cualquier línea digital.
  d = {
    ...d,
    items: d.items.map((it, i) => {
      const v = ventas[i]
      if (!v) return { ...it, vallaIds: null }
      return { ...it, ...(v.digital ? {} : { unidad: v.unidad }), vallaIds: [...new Set(it.vallaIds)] }
    }),
  }

  const dias = diasInclusivos(String(d.fechaInicio).slice(0, 10), String(d.fechaFin).slice(0, 10))
  const conCalculadora = d.items.some((it) => usaCalculadora(it))
  const loop = conCalculadora ? await datosDelLoop(d.items.map((it) => it.sitioId)) : null
  const calculadoras = d.items.map((it) => {
    if (!loop || !usaCalculadora(it)) return null
    if (it.tarifaUnitaria == null) {
      // Sin tarifa la línea caería al modo compatible —precio directo y
      // cantidad 1— y la calculadora no tendría nada que multiplicar.
      throw new AppError('La calculadora de spots necesita la tarifa por spot de la línea.', 400)
    }
    const s = loop.sitios.get(it.sitioId)
    const franja = it.franjaId ? catalogoFranjas.find((f) => f.id === it.franjaId) ?? null : null
    const r = resolverCalculadora({
      // Una pantalla de otra organización no está en `loop`: no es digital
      // para esta propuesta, y la calculadora la rechaza (R2).
      digital: !!s?.digital,
      unidad: it.unidad ?? 'mensual',
      totalSpots: s?.totalSpots ?? null,
      duracionSeg: duracionSpotSeg(s?.duracionSpotSeg, loop.spotSegOrganizacion),
      horasMaximas: horasPorOmision({ franja, horario: s?.horario ?? null }),
      libres: s ? espaciosLibres({ totalSpots: s.totalSpots, guardados: s.spotsDisponibles, campanasActivas: s.campanasActivas }) : null,
      // ADR 0043 · el loop es la ocupación. Las CAMPAÑAS vigentes y no el
      // contador guardado: es lo que cuenta la pantalla (total − libres del
      // inventario), y si los dos contaran distinto la cantidad no cuadraría.
      ocupados: s ? s.campanasActivas : null,
      dias,
      espaciosComprados: it.espaciosComprados ?? null,
      horasDia: it.horasDia ?? null,
      roadblock: it.roadblock ?? null,
      primaRoadblockPct: it.primaRoadblockPct ?? null,
      // La que llegó en el CUERPO, sin redondear: es la que se compara.
      cantidadEnviada: it.cantidad ?? null,
    })
    if (!r.ok) throw new AppError(r.motivo, r.status)
    return r
  })

  // Normaliza cada ítem a la forma persistida, calculando cantidad y precio en
  // el servidor a partir de la unidad y la tarifa por unidad.
  const normalizados = d.items.map((it, idx) => {
    const calc = calculadoras[idx]
    // Sin unidad → modo compatible: precio directo, unidad mensual, cantidad 1.
    if (!it.unidad || it.tarifaUnitaria == null) {
      const precio = it.precio ?? 0
      return {
        sitioId: it.sitioId,
        unidad: (it.unidad ?? 'mensual') as Unidad,
        tarifaUnitaria: precio,
        cantidad: 1,
        spotsPorDia: it.spotsPorDia ?? null,
        precio,
        // Renta al propietario: se propaga tal cual; el repo la normaliza a
        // null si falta importe o periodicidad (el CHECK los exige juntos).
        rentaMonto: it.rentaMonto ?? null,
        rentaPeriodicidad: it.rentaPeriodicidad ?? null,
        rentaArrendadorId: it.rentaArrendadorId ?? null,
        // Explícito a `null` y no dejado en `undefined`: el contrato hacia el
        // repo dice «sin franja», que es un hecho, y no «no me acordé». Un
        // `?? laPrimera` futuro no podría colarse sin tocar esta línea.
        franjaId: it.franjaId ?? null,
        vallaIds: it.vallaIds ?? null,
        // Modo compatible: `cantidad` es 1, así que no puede alcanzar ningún
        // umbral (el mínimo es 2). Se resuelve igual y no se escribe un 0 a
        // mano: el día que este camino aprenda a contar, el volumen viajará
        // solo, sin que nadie tenga que acordarse de tocar esta rama.
        ...volumenDelItem(it.unidad ?? 'mensual', 1),
        ...SIN_CALCULADORA,
      }
    }
    // ADR 0042 · con calculadora, la cantidad es la que RECALCULÓ el servidor
    // (que ya comprobó que es la enviada). Sin ella, la de siempre.
    const cantidad = calc ? calc.cantidad : cantidadEfectiva(it.unidad, d.fechaInicio, d.fechaFin, it.cantidad)
    return {
      sitioId: it.sitioId,
      unidad: it.unidad,
      tarifaUnitaria: it.tarifaUnitaria,
      cantidad,
      // ADR 0042 · con calculadora, la PROGRAMACIÓN sale de la misma cuenta:
      // los spots al día que se cotizaron son los pases al día que se programan
      // en el CMS. Si la línea trajera otro número aquí, lo cotizado y lo
      // programado contarían dos historias del mismo trato.
      spotsPorDia: calc ? calc.spotsDia : (it.spotsPorDia ?? null),
      precio: precioItem(it.tarifaUnitaria, cantidad),
      // Renta al propietario: se propaga tal cual; el repo la normaliza a
      // null si falta importe o periodicidad (el CHECK los exige juntos).
      rentaMonto: it.rentaMonto ?? null,
      rentaPeriodicidad: it.rentaPeriodicidad ?? null,
      rentaArrendadorId: it.rentaArrendadorId ?? null,
      franjaId: it.franjaId ?? null,
      vallaIds: it.vallaIds ?? null,
      // La cantidad que cuenta para el volumen es la EFECTIVA, la misma que
      // multiplica la tarifa — no la que llegó en el cuerpo. En unidades de
      // tiempo sale del rango de fechas, así que una `cantidad: 999` inflada a
      // mano no regala ningún tramo: pagaría 999 meses o no cuenta.
      ...volumenDelItem(it.unidad, cantidad),
      ...(calc
        ? {
            espaciosComprados: calc.espaciosComprados,
            horasDia: calc.horasDia,
            roadblock: calc.roadblock,
            primaRoadblockPct: calc.primaRoadblockPct,
          }
        : SIN_CALCULADORA),
    }
  })

  // PRECIO-01 · la tarifa de cada línea, calculada AQUÍ. UNA lectura por
  // propuesta, no una por línea.
  const datos = await datosParaTarifar(d.items.map((it) => it.sitioId))
  // El permiso se resuelve UNA vez y SOLO si alguna línea se aparta de la
  // tarifa: toda venta a tarifa —el caso normal— no paga el viaje a la base.
  // Sale de la SESIÓN (`usuarioActual()`, la misma cookie que el tenant), nunca
  // del cuerpo: un `rol` en el JSON no lo lee nadie. Sin sesión, sin permiso.
  let permiso: boolean | null = null
  const puedeAjustar = async (): Promise<boolean> => {
    if (permiso == null) {
      const u = await usuarioActual()
      permiso = !!u && (await tienePermiso(u.rol, 'comercial', 'aprobar'))
    }
    return permiso
  }
  // La temporada se deduce del DÍA de inicio, igual que en el congelado del
  // snapshot (`String(...).slice(0, 10)`): una fecha con hora no puede cambiar
  // de temporada según quién la mande.
  const fechaTarifa = String(d.fechaInicio).slice(0, 10)
  const items: ((typeof normalizados)[number] & { tarifaCalculada: number | null; precioAjustado: boolean })[] = []
  const ajustes: AjusteTarifa[] = []
  for (const [idx, it] of normalizados.entries()) {
    const sitio = datos.sitios.get(it.sitioId)
    // ADR 0043 · una línea de calculadora NO se tarifa con la modalidad `spot`:
    // su precio sale de la tarifa MENSUAL repartida entre los spots del loop,
    // como en la calculadora HTML. `normalizados` va en el orden de `d.items`,
    // y por eso `calculadoras[idx]` es la de esta línea.
    const conCalc = calculadoras[idx]
    const deLoop = conCalc ? loop?.sitios.get(it.sitioId) : undefined
    // VALLAS-VENTA · la tarifa base de una línea de vallas es la suma de lo
    // elegido (`tarifaDeVallas`), no la de la pantalla. La misma regla de
    // siempre decide después si el precio enviado es «el de la tarifa».
    const venta = ventas[idx]
    const delSitio: { tarifa: number; calculable: boolean } = venta && !venta.digital
      ? { tarifa: venta.tarifa, calculable: venta.calculable }
      : conCalc
      ? tarifaBaseCalculadora({
          sitio: sitio ?? {},
          franjaId: it.franjaId,
          temporadas: datos.temporadas,
          fechaInicio: fechaTarifa,
          loop: conCalc.loop,
          duracionSeg: duracionSpotSeg(deLoop?.duracionSpotSeg, loop?.spotSegOrganizacion),
          horasOperacion: horasDeHorario(deLoop?.horario ?? null).horas,
          roadblock: conCalc.roadblock,
        })
      : tarifaCalculada({
          sitio: sitio ?? {},
          unidad: it.unidad,
          franjaId: it.franjaId,
          temporadas: datos.temporadas,
          fechaInicio: fechaTarifa,
        })
    // VALLAS-DIGITALES · la de la pantalla, repartida entre las vallas elegidas.
    const calc = venta?.digital
      ? {
          tarifa: tarifaProporcionalDeVallas({ tarifaSitio: delSitio.tarifa, sitioId: it.sitioId, vallas: vyg!.vallas, elegidas: venta.elegidas }).tarifa,
          calculable: delSitio.calculable,
        }
      : delSitio
    // ADR 0042 · una línea de calculadora pasa por `decidirPrecioCalculadora`,
    // que mete la prima del Roadblock dentro de la MISMA regla: la tarifa
    // esperada es calculada × (1+prima) —la prima se aplica UNA vez, ahí— y una
    // prima > 0 es un ajuste de gerente. Sin prima da exactamente lo mismo que
    // `decidirPrecioItem`; las líneas sin calculadora siguen por éste, tal cual.
    const prima = it.primaRoadblockPct ?? 0
    const decidir = (puede: boolean) =>
      it.espaciosComprados != null
        ? decidirPrecioCalculadora({ enviada: it.tarifaUnitaria, calculada: calc, primaPct: prima, puedeAjustar: puede })
        : decidirPrecioItem({ enviada: it.tarifaUnitaria, calculada: calc, puedeAjustar: puede })
    let dec = decidir(false)
    if (!dec.ok) dec = decidir(await puedeAjustar())
    if (!dec.ok) {
      if (dec.motivo === 'prima-sin-permiso') {
        throw new AppError('Solo un gerente o superior puede poner prima a un Roadblock.', 403)
      }
      // Se rechaza ANTES de llamar al repo: no se escribe ni la propuesta ni
      // ninguna de sus líneas. Una propuesta a medias, con la línea mala
      // quitada, sería un precio que nadie cotizó.
      if (dec.motivo === 'sin-tarifa') {
        throw new AppError(
          'Esta pantalla no tiene una tarifa calculada para esa unidad. Pide a un gerente o superior que le ponga precio.',
          403,
        )
      }
      throw new AppError('Solo un gerente o superior puede cambiar la tarifa de una pantalla.', 403)
    }
    items.push({ ...it, tarifaCalculada: dec.tarifaCalculada, precioAjustado: dec.ajustado })
    if (dec.ajustado) {
      ajustes.push({
        sitioId: it.sitioId,
        sitioNombre: sitio?.nombre ?? it.sitioId,
        unidad: it.unidad,
        tarifaCalculada: dec.tarifaCalculada,
        tarifa: it.tarifaUnitaria,
        // Solo cuando la hubo: el ajuste de siempre no gana un campo vacío.
        ...(prima > 0 ? { primaRoadblockPct: prima } : {}),
      })
    }
  }

  return { items, ajustes }
}

/**
 * `soloDeOportunidad` lo calcula la ruta desde la sesión (la regla de
 * `oportunidades-controller.ts`): con él, un vendedor solo liga la propuesta a
 * SUS oportunidades. No viene del cuerpo.
 */
export async function crearPropuestaCtrl(body: unknown, opts: { soloDeOportunidad?: string | null } = {}) {
  const d = validar(crearSchema, body)
  const { items, ajustes } = await prepararLineas(d)
  try {
    const propuesta = await crearPropuesta({ ...d, items } as PropuestaInput, opts)
    return { propuesta, ajustes }
  } catch (e) {
    if (e instanceof PropuestaError) throw new AppError(e.message, 400)
    throw e
  }
}

const aprobarSchema = z.object({ aprobado: z.boolean().default(false) })

export async function aprobarItemCtrl(itemId: string, body: unknown) {
  const d = validar(aprobarSchema, body ?? {})
  try {
    const prop = await aprobarItem(itemId, !!d.aprobado)
    if (!prop) throw new AppError('Ítem no encontrado', 404)
    return prop
  } catch (e) {
    if (e instanceof PropuestaError) throw new AppError(e.message, 409)
    throw e
  }
}

// ─── PROP-COMPLETA (29/10) · agregar y quitar sitios ────────────────────────
// Decisión del dueño: en BORRADOR y en ENVIADA (en ENVIADA sube la versión, es
// una renegociación). Las líneas nuevas usan el periodo de la propuesta —el
// formulario de alta cotiza todas con un solo rango— y pasan por
// `prepararLineas`, o sea por la tarifa del servidor y sus permisos.
const agregarSchema = z.object({ items: z.array(itemSchema).min(1, 'Elige al menos un sitio') })

export async function agregarSitiosCtrl(propuestaId: string, body: unknown) {
  const d = validar(agregarSchema, body)
  const rango = await rangoDePropuesta(propuestaId)
  if (!rango) throw new AppError('Propuesta no encontrada', 404)
  if (rango.estatus !== 'BORRADOR' && rango.estatus !== 'ENVIADA') {
    throw new AppError('Solo se agregan sitios a una propuesta en borrador o enviada', 409)
  }
  const { items, ajustes } = await prepararLineas({ fechaInicio: rango.fechaInicio, fechaFin: rango.fechaFin, items: d.items })
  try {
    const propuesta = await agregarItems(propuestaId, items as PropuestaInput['items'], rango)
    if (!propuesta) throw new AppError('Propuesta no encontrada', 404)
    return { propuesta, ajustes }
  } catch (e) {
    if (e instanceof PropuestaError) throw new AppError(e.message, 409)
    throw e
  }
}

export async function quitarSitioCtrl(itemId: string) {
  try {
    const prop = await quitarItem(itemId)
    if (!prop) throw new AppError('Sitio de la propuesta no encontrado', 404)
    return prop
  } catch (e) {
    if (e instanceof PropuestaError) throw new AppError(e.message, 409)
    throw e
  }
}
