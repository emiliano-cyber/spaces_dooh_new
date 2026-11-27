import { formatMonto, etiquetaBucket } from '@/lib/data/derive'
import { TIPO_OT_LABEL, etiquetaTipoOt } from '@/lib/tipos-ot'
import { traducir, type ClaveTexto } from '@/lib/i18n/diccionario'
import type { Idioma } from '@/lib/i18n/idiomas'
import { etiquetaDePapel } from '@/lib/i18n/papeles'
import {
  notaDeAtribucion,
  notaDeCobertura,
  notaDeCostosOt,
  notaDeExclusiones,
  notaDeTarifas,
  notaDeVendedores,
} from '@/lib/data/reportes'
import type {
  AtribucionEntidad,
  Bucket,
  CoberturaEnergia,
  CoberturaTarifa,
  CoberturaVendedor,
  CoberturaCostoOt,
  ConvencionM2,
  ExclusionesM2,
  FilaRentabilidad,
  PeriodoFila,
} from '@/lib/data/reportes'
import {
  avanceDelTrimestreEnCurso,
  cuenta,
  solapaTrimestreEnCurso,
  type DimensionUI,
} from './consulta'
import { numeroEnIdioma, porcentajeEnIdioma } from '@/lib/i18n/formato-idioma'

// ============================================================================
//  components/demo/reportes/tabla.ts — Qué columnas trae cada dimensión.
// ----------------------------------------------------------------------------
//  LA REGLA: las columnas, el encabezado de la primera y el orden inicial SALEN
//  DE LA DIMENSIÓN. No hay un juego fijo de columnas.
//
//  Estaba al revés, y así se descubrió —el 2026-09-18, con el build fusionado y
//  un navegador delante—: la tabla pintaba SIEMPRE las siete columnas de
//  `sitio`. «Por operación» calculaba bien —Tlalpan 21.6 % contra Santa Mónica
//  34.2 %, el guion del dueño— y NO enseñaba ni visitas ni horas, que es justo
//  lo que la hace «por operación». Y en trimestral el encabezado de la primera
//  columna decía «PANTALLA» mientras las filas eran trimestres.
//
//  POR QUÉ NO LO VIO NADA AUTOMÁTICO, que es lo que lo hace interesante: las
//  columnas propias de `operacion` y de `m2` son campos OPCIONALES de
//  `FilaRentabilidad` (`lib/data/reportes.ts:118-134`). Un campo opcional que
//  nadie lee no da error de tipos ni de ejecución: da una tabla que calcula
//  perfectamente y no contesta su propia pregunta. Ni el typecheck, ni las
//  unitarias, ni las e2e pueden ver eso.
//
//  Y por qué está aquí y no en el `.tsx`: `vitest.config.ts` no monta jsdom a
//  propósito, así que una decisión escrita dentro de un componente no la prueba
//  nadie. Es el mismo motivo por el que la compuerta del shell salió a
//  `compuerta.ts` y aparecieron nueve casos en rojo.
// ============================================================================

/** Todo lo que la tabla puede pintar de una fila. Lo opcional llega según la dimensión. */
export type FilaOrdenable = Pick<
  FilaRentabilidad,
  | 'clave'
  | 'etiqueta'
  | 'ingreso'
  | 'costoEspacio'
  | 'costoOperacion'
  | 'costoEnergia'
  | 'costoTotal'
  | 'margenBruto'
  | 'margenBrutoPct'
  | 'tieneContrato'
  | 'visitas'
> &
  Partial<
    Pick<
      FilaRentabilidad,
      | 'visitasPorTipo'
      | 'costoOperacionPct'
      | 'horasEnSitio'
      | 'visitasConDuracion'
      | 'm2'
      | 'ingresoPorM2'
      | 'margenBrutoPorM2'
      | 'kwh'
      | 'costoPorKwh'
      | 'papeles'
      | 'saldoAtribuido'
      | 'pctDelIngreso'
      | 'ingresoLista'
      | 'ingresoComparable'
      | 'descuentoYComision'
      | 'descuentoYComisionPct'
    >
  >

export type ColumnaReporte =
  | 'etiqueta'
  | 'ingreso'
  | 'costoEspacio'
  | 'costoOperacion'
  | 'costoEnergia'
  | 'costoTotal'
  | 'margenBruto'
  | 'margenBrutoPct'
  | 'visitas'
  | 'costoOperacionPct'
  | 'horasEnSitio'
  | 'm2'
  | 'ingresoPorM2'
  | 'margenBrutoPorM2'
  | 'kwh'
  | 'costoPorKwh'
  | 'saldoAtribuido'
  | 'pctDelIngreso'
  | 'ingresoLista'
  | 'ingresoComparable'
  | 'descuentoYComision'
  | 'descuentoYComisionPct'

export type Direccion = 'asc' | 'desc'

export interface Orden {
  columna: ColumnaReporte
  direccion: Direccion
}

// Cómo se pinta el valor, y sobre todo qué significa su ausencia. No es estilo:
// `horasEnSitio` en `null` significa «ninguna visita tiene las dos marcas de
// tiempo» y pintado como «0.0 h» afirma que la cuadrilla entró y salió en el
// mismo instante — una medición, no una ausencia. `visitas` en cero es lo
// contrario: un hecho medido, y ahí el cero es la verdad.
export type FormatoColumna =
  | 'texto'
  | 'dinero'
  | 'porcentaje'
  | 'entero'
  | 'superficie'
  | 'horas'
  | 'kwh'

export interface DefinicionColumna {
  clave: ColumnaReporte
  label: string
  numerica: boolean
  formato: FormatoColumna
  /** La dirección ÚTIL de la columna, no la que quedara puesta. */
  direccionInicial: Direccion
  /** El campo por el que se ORDENA, cuando no es el que se pinta. */
  campoOrden?: keyof FilaOrdenable
  /** `reporte.totales` trae esta columna, así que el pie la puede pintar. */
  totalizable: boolean
}

// Las SEIS columnas que `Totales` (`lib/data/reportes.ts:137-144`) trae, y
// ninguna más. Lo que no está aquí no lleva total en el pie, y eso es una
// decisión, no un olvido: los totales vienen del SERVIDOR porque dos sumas de
// lo mismo divergen. Y con las columnas por dimensión hay un caso peor que
// divergir: `margenBrutoPorM2` es un COCIENTE, y el promedio de los cocientes de las
// filas NO es el cociente del total —cada pantalla tiene otra superficie—, así
// que un pie «calculado» ahí daría una cifra que no es de nadie.
const TOTALIZABLES: ReadonlySet<ColumnaReporte> = new Set<ColumnaReporte>([
  'ingreso',
  'costoEspacio',
  'costoOperacion',
  // `costoEnergia` entra el 2026-09-18 con la dimensión `luz`, y entra AQUÍ
  // —no solo en el catálogo— porque `Totales` la trae del servidor. Si el pie
  // no la totalizara, la suma de las columnas de la tabla no daría el
  // `Costo total` del pie y no habría nada que explicara la diferencia.
  'costoEnergia',
  'costoTotal',
  'margenBruto',
  'margenBrutoPct',
])

const def = (
  clave: ColumnaReporte,
  label: string,
  formato: FormatoColumna,
  direccionInicial: Direccion,
  campoOrden?: keyof FilaOrdenable,
): DefinicionColumna => ({
  clave,
  label,
  numerica: formato !== 'texto',
  formato,
  direccionInicial,
  campoOrden,
  totalizable: TOTALIZABLES.has(clave),
})

// El catálogo COMPLETO: toda columna que existe, con una sola definición. El
// juego de cada dimensión se arma eligiendo de aquí, para que la misma columna
// no se llame ni se formatee de dos formas según dónde salga.
export const COLUMNAS: DefinicionColumna[] = [
  def('etiqueta', 'Pantalla', 'texto', 'asc'),
  def('ingreso', 'Ingreso', 'dinero', 'desc'),
  def('costoEspacio', 'Costo del espacio', 'dinero', 'desc'),
  def('costoOperacion', 'Costo de operación', 'dinero', 'desc'),
  def('costoEnergia', 'Costo de la luz', 'dinero', 'desc'),
  def('costoTotal', 'Costo total', 'dinero', 'desc'),
  // Margen y margen % arrancan por el PEOR, igual que el reporte: la pregunta
  // que contesta es «¿qué pantallas están perdiendo dinero?».
  def('margenBruto', 'Margen bruto', 'dinero', 'asc'),
  def('margenBrutoPct', 'Margen bruto %', 'porcentaje', 'asc'),
  // ─── Solo en `operacion` ────────────────────────────────────────────────
  def('visitas', 'Visitas', 'entero', 'desc'),
  def('costoOperacionPct', 'Operación / ingreso', 'porcentaje', 'desc'),
  def('horasEnSitio', 'Horas en sitio', 'horas', 'desc'),
  // ─── Solo en `m2` ───────────────────────────────────────────────────────
  def('m2', 'Superficie', 'superficie', 'desc'),
  def('ingresoPorM2', 'Ingreso / m²', 'dinero', 'desc'),
  def('margenBrutoPorM2', 'Margen bruto / m²', 'dinero', 'asc'),
  // ─── Solo en `luz` ──────────────────────────────────────────────────────
  def('kwh', 'Consumo', 'kwh', 'desc'),
  def('costoPorKwh', 'Costo / kWh', 'dinero', 'desc'),
  // ─── Solo en `entidad` ──────────────────────────────────────────────────
  // NO se llama «Margen», y el nombre es la mitad del trabajo de esta columna:
  // es `ingreso − renta`, le faltan la operación y la luz, y llamarlo margen
  // lo haría leer como el margen de esa sociedad — siempre mejor que el real.
  def('saldoAtribuido', 'Saldo atribuido', 'dinero', 'desc'),
  def('pctDelIngreso', '% de la facturación', 'porcentaje', 'desc'),
  // ─── Solo en `tarifa` ───────────────────────────────────────────────────
  // «Descuento y comisión» y NO «Descuento» a secas, y el nombre es la mitad
  // del trabajo de la columna: `neto = lista × (1−descuento) × (1−comisión)`, y
  // el snapshot no las separa por pantalla. Llamarla «Descuento» haría leer la
  // comisión de la agencia como una rebaja que alguien concedió. Es el mismo
  // criterio que `saldoAtribuido` en `entidad`.
  //
  // Y arrancan por MÁS, no por menos: la pregunta es «¿dónde se va más dinero
  // entre lo que publico y lo que entra?».
  def('ingresoLista', 'Tarifa publicada', 'dinero', 'desc'),
  def('ingresoComparable', 'Neto comparable', 'dinero', 'desc'),
  def('descuentoYComision', 'Descuento y comisión', 'dinero', 'desc'),
  def('descuentoYComisionPct', '% sobre publicada', 'porcentaje', 'desc'),
]

const CATALOGO = new Map(COLUMNAS.map((c) => [c.clave, c]))

// La clave del diccionario de cada columna (lote de ingles «reportes»). El
// `label` de `COLUMNAS` sigue siendo la verdad en espanol y
// `textos/reportes.test.ts` exige que el diccionario lo reproduzca letra por
// letra, como el menu con `nav.ts`.
export const CLAVE_COLUMNA: Record<ColumnaReporte, ClaveTexto> = {
  etiqueta: 'reportes.col.pantalla',
  ingreso: 'reportes.col.ingreso',
  costoEspacio: 'reportes.col.costo-espacio',
  costoOperacion: 'reportes.col.costo-operacion',
  costoEnergia: 'reportes.col.costo-luz',
  costoTotal: 'reportes.col.costo-total',
  margenBruto: 'reportes.col.margen-bruto',
  margenBrutoPct: 'reportes.col.margen-bruto-pct',
  visitas: 'reportes.col.visitas',
  costoOperacionPct: 'reportes.col.operacion-ingreso',
  horasEnSitio: 'reportes.col.horas',
  m2: 'reportes.col.superficie',
  ingresoPorM2: 'reportes.col.ingreso-m2',
  margenBrutoPorM2: 'reportes.col.margen-m2',
  kwh: 'reportes.col.consumo',
  costoPorKwh: 'reportes.col.costo-kwh',
  saldoAtribuido: 'reportes.col.saldo-atribuido',
  pctDelIngreso: 'reportes.col.pct-facturacion',
  ingresoLista: 'reportes.col.tarifa-publicada',
  ingresoComparable: 'reportes.col.neto-comparable',
  descuentoYComision: 'reportes.col.descuento-comision',
  descuentoYComisionPct: 'reportes.col.pct-publicada',
}

// Las siete de dinero, que toda dimensión comparte porque toda dimensión pivota
// LA MISMA rejilla sitio × periodo (`matriz()`): si cada una sumara por su
// cuenta, cuatro dimensiones darían cuatro cifras distintas del mismo mes.
const COMUNES: ColumnaReporte[] = [
  'etiqueta',
  'ingreso',
  'costoEspacio',
  'costoOperacion',
  // La energía es una columna COMÚN, no una columna de `luz`, y esto no es una
  // preferencia de presentación: entra en `costoTotal` y en el margen de todas
  // las dimensiones (`lib/data/reportes.ts`). Si solo se pintara en `luz`, la
  // tabla de `sitio` enseñaría Espacio + Operación y un Costo total MAYOR que
  // su suma — una resta que no cuadra, y sin nada en pantalla que la explique.
  'costoEnergia',
  'costoTotal',
  'margenBruto',
  'margenBrutoPct',
]

// Cuando una dimensión trae columnas propias, la que cede el sitio es
// `costoTotal`: es la suma EXACTA de las dos columnas que tiene al lado, que
// siguen en pantalla, así que no se pierde ninguna información. Sacar cualquier
// otra sí sería información perdida — y once columnas de cifras a 13 px no se
// leen «a tres metros (proyector)», que es donde esto se presenta.
const COMUNES_SIN_TOTAL = COMUNES.filter((c) => c !== 'costoTotal')

const inserta = (base: ColumnaReporte[], antes: ColumnaReporte, propias: ColumnaReporte[]) => {
  const i = base.indexOf(antes)
  return [...base.slice(0, i), ...propias, ...base.slice(i)]
}

const COLUMNAS_POR_DIMENSION: Record<DimensionUI, ColumnaReporte[]> = {
  sitio: COMUNES,
  trimestre: COMUNES,
  // Las tres que la hacen «por operación», pegadas al costo de operación que
  // explican: cuántas veces se fue, qué proporción del ingreso se comió y
  // cuántas horas se estuvo. Sin ellas el reporte calcula y no contesta.
  operacion: inserta(COMUNES_SIN_TOTAL, 'margenBruto', ['visitas', 'costoOperacionPct', 'horasEnSitio']),
  // La superficie va junto a la etiqueta —es lo que define la fila— y los dos
  // cocientes junto al margen, que es con lo que se comparan.
  m2: inserta(
    inserta(COMUNES_SIN_TOTAL, 'ingreso', ['m2']),
    'margenBrutoPct',
    ['ingresoPorM2', 'margenBrutoPorM2'],
  ),
  // Los kWh y el costo por kWh van pegados al costo de la luz que explican,
  // igual que las visitas van pegadas al costo de operación: cuánta energía se
  // consumió y a qué precio. Sin ellas el reporte «por consumo de luz» calcula
  // bien y no enseña un solo kWh.
  luz: inserta(COMUNES_SIN_TOTAL, 'costoTotal', ['kwh', 'costoPorKwh']),
  // La ÚNICA que no parte de `COMUNES`, y es la decisión de diseño de la
  // dimensión, no un ahorro de columnas: la operación, la luz, el costo total y
  // el margen NO SE PUEDEN ATRIBUIR a una razón social —ningún dato dice a
  // nombre de quién se paga una visita o un recibo—. Pintarlas en cero se leería
  // como «esta sociedad no gasta nada en operación», y pintar un margen con dos
  // de las cuatro fuentes de costo dentro daría un número mejor que el real.
  //
  // Se pinta lo que el dato SÍ dice —lo que facturó y la renta que paga—, su
  // resta con un nombre que no se pueda confundir, y qué parte del negocio
  // emite. Lo que falta lo dice el aviso ámbar, con su importe.
  entidad: ['etiqueta', 'ingreso', 'costoEspacio', 'saldoAtribuido', 'pctDelIngreso'],
  // La OTRA que no parte de `COMUNES`, y por un motivo distinto del de
  // `entidad`: aquí el dato SÍ existe: lo que no encaja es la pregunta. Esta
  // dimensión no habla de costo, habla de PRECIO, así que ni el espacio, ni la
  // operación, ni la luz, ni el margen dicen nada de lo que se está mirando.
  // Añadirlos daría once columnas de cifras a 13 px —que «a tres metros
  // (proyector)» no se leen— y ninguna contestaría la pregunta del dueño.
  //
  // De izquierda a derecha se lee la historia: qué entró en total, qué se
  // publicó, cuánto de lo que entró es comparable con eso, cuánto se fue por el
  // camino y qué proporción es.
  //
  // `ingreso` se queda, y es deliberado: es la ÚNICA señal en pantalla de que
  // una fila está comparada solo A MEDIAS. Cuando `Ingreso` es mayor que `Neto
  // comparable`, esa pantalla tuvo además ventas sin tarifa publicada — y sin
  // esa columna el usuario compararía la publicada contra el total de la fila,
  // que es justo la resta que el motor se niega a hacer.
  tarifa: [
    'etiqueta',
    'ingreso',
    'ingresoLista',
    'ingresoComparable',
    'descuentoYComision',
    'descuentoYComisionPct',
  ],
  // La TERCERA que no parte de `COMUNES`, y por un motivo propio: aquí las
  // filas son PERSONAS. La renta que se le paga al arrendador y las visitas a
  // la pantalla no las decide el vendedor, así que `costoEspacio`,
  // `costoOperacion` y `margen` medirían a alguien por un contrato que no
  // negoció. «El margen de Ana» no existe, y pintarlo invitaría a usarlo.
  //
  // Las cuatro columnas de la comparación son LAS MISMAS que las de `tarifa`,
  // con el mismo nombre y el mismo significado, y eso es deliberado: dos
  // columnas que se llamaran igual y midieran distinto harían que las dos
  // pantallas no se pudieran conciliar. Lo único que cambia es el agrupador.
  //
  // De izquierda a derecha: quién es, cuánto vendió, qué parte del negocio es
  // eso, qué se publicó de lo suyo, cuánto de lo que entró es comparable con
  // eso, cuánto se fue por el camino y en qué proporción.
  //
  // `ingreso` y `Neto comparable` van los dos, por lo mismo que en `tarifa`: la
  // distancia entre ellos es la ÚNICA señal en pantalla de que a esa persona se
  // le está midiendo el descuento solo sobre una parte de lo que vendió.
  vendedor: [
    'etiqueta',
    'ingreso',
    'pctDelIngreso',
    'ingresoLista',
    'ingresoComparable',
    'descuentoYComision',
    'descuentoYComisionPct',
  ],
}

// El encabezado de la primera columna dice QUÉ son las filas. Decía «PANTALLA»
// en trimestral, sobre filas que eran trimestres: la clase de mentira que no da
// ningún error y que hace leer la tabla entera al revés.
//
// En `trimestre` además se ORDENA por `clave` (`2026-T1`) y no por la etiqueta
// que se pinta (`T1 2026`): como texto, «T4 2025» va DESPUÉS de «T1 2026» —la
// T4 pesa más que la T1— y en el calendario va antes. Es la misma trampa de
// comparar fechas como cadenas que este repo ya pagó dos veces.
const PRIMERA_COLUMNA: Record<DimensionUI, { label: string; campoOrden?: keyof FilaOrdenable }> = {
  sitio: { label: 'Pantalla' },
  trimestre: { label: 'Trimestre', campoOrden: 'clave' },
  operacion: { label: 'Pantalla' },
  m2: { label: 'Pantalla' },
  luz: { label: 'Pantalla' },
  entidad: { label: 'Razón social' },
  tarifa: { label: 'Pantalla' },
  vendedor: { label: 'Vendedor' },
}

// La clave de la primera columna por dimension. Misma regla que `CLAVE_COLUMNA`.
export const CLAVE_PRIMERA_COLUMNA: Record<DimensionUI, ClaveTexto> = {
  sitio: 'reportes.col.pantalla',
  trimestre: 'reportes.col.trimestre',
  operacion: 'reportes.col.pantalla',
  m2: 'reportes.col.pantalla',
  luz: 'reportes.col.pantalla',
  entidad: 'reportes.col.razon-social',
  tarifa: 'reportes.col.pantalla',
  vendedor: 'reportes.col.vendedor',
}

/**
 * Las columnas de la dimension. `idioma` ('es' por omision) solo cambia el
 * `label`: en espanol es el del catalogo, tal cual.
 */
export function columnasDeDimension(d: DimensionUI, idioma: Idioma = 'es'): DefinicionColumna[] {
  const primera = PRIMERA_COLUMNA[d]
  const columnas = COLUMNAS_POR_DIMENSION[d].map((clave) => {
    const base = CATALOGO.get(clave)!
    return clave === 'etiqueta' ? { ...base, ...primera } : base
  })
  if (idioma === 'es') return columnas
  return columnas.map((c) => ({
    ...c,
    label: traducir(idioma, c.clave === 'etiqueta' ? CLAVE_PRIMERA_COLUMNA[d] : CLAVE_COLUMNA[c.clave]),
  }))
}

// El orden de apertura de cada dimensión es EL MISMO que el de su motor
// (`lib/data/reportes.ts`). Si la tabla reordenara al recibir, discutiría con
// el servidor sobre la misma pregunta.
//
// `trimestre` es la única que no va «peor primero», y es deliberado: sus filas
// son una SERIE DE TIEMPO, no un ranking. Ordenada por margen descendente, el
// trimestre más reciente sale arriba unas veces y abajo otras según cómo fuera
// el negocio, y una serie así no se puede leer. El motor ya los devuelve en
// orden cronológico.
const ORDEN_POR_DIMENSION: Record<DimensionUI, Orden> = {
  sitio: { columna: 'margenBruto', direccion: 'asc' },
  trimestre: { columna: 'etiqueta', direccion: 'asc' },
  // Por MÁS COSTO DE OPERACIÓN, no por peor margen. El caso que lo demuestra
  // está en el motor: una pantalla con −120 000 de margen por una renta
  // carísima y CERO visitas saldría primera por margen y taparía justo a las
  // que sí son un problema de operación. Un margen horrible por renta cara no
  // se arregla yendo menos veces.
  operacion: { columna: 'costoOperacion', direccion: 'desc' },
  // Peor margen POR METRO, que no es el mismo orden que por margen absoluto:
  // una valla pequeña que rinde poco por metro es peor negocio que un
  // espectacular grande con el mismo margen total.
  m2: { columna: 'margenBrutoPorM2', direccion: 'asc' },
  // Por MÁS COSTO DE LUZ, no por peor margen, y por el mismo motivo que
  // `operacion`: una pantalla con margen horrible por una renta cara no es un
  // problema de consumo, y por peor margen saldría primera tapando justo a las
  // que sí lo son. La pregunta de esta dimensión es «¿cuáles se comen la luz?».
  luz: { columna: 'costoEnergia', direccion: 'desc' },
  // Por quien FACTURA más. No hay margen que ordenar aquí, y la pregunta del
  // dueño es «¿cuánto pasa por cada una de mis sociedades?».
  entidad: { columna: 'ingreso', direccion: 'desc' },
  // Por el DINERO que separa la publicada del neto, no por el porcentaje: un
  // 50 % sobre una pantalla de 2 000 no es el problema del negocio y 80 000
  // regalados en una grande sí. Mismo criterio que `luz` y `operacion`, que
  // abren por el costo que explican y no por el margen.
  tarifa: { columna: 'descuentoYComision', direccion: 'desc' },
  // Por quién VENDIÓ más. La pregunta del dueño tiene dos mitades —cuánto
  // vendió y cuánto descontó— y esta es la que da el marco: un 40 % de
  // descuento sobre una venta de 2 000 no dice nada del negocio. El descuento
  // se lee CONTRA el volumen, y quien quiera el otro orden tiene la columna
  // ordenable al lado.
  vendedor: { columna: 'ingreso', direccion: 'desc' },
}

export function ordenInicialDe(d: DimensionUI): Orden {
  return ORDEN_POR_DIMENSION[d]
}

// Las dimensiones cuyas filas NO son una pantalla. Sobre ellas, dos frases que
// la tabla daba por buenas dicen algo falso, y las dos se encontraron EN EL
// NAVEGADOR con las 1691 unitarias en verde — porque vivían dentro de un
// `.tsx`, y `vitest.config.ts` no monta jsdom a propósito. Viven aquí por lo
// mismo que el tono de los avisos: una decisión escrita en un componente no la
// prueba nadie.
const FILAS_QUE_NO_SON_PANTALLAS: ReadonlySet<DimensionUI> = new Set<DimensionUI>([
  'trimestre',
  'entidad',
])

/**
 * Lo que va debajo del nombre de la fila sobre el contrato de arrendamiento, o
 * `null` si ahí no significa nada.
 *
 * EL DEFECTO QUE ESTO IMPIDE, visto en pantalla el 18/09: «Vende publicidad ·
 * **sin contrato**» debajo de una razón social. Una sociedad que solo
 * comercializa **no tiene por qué** tener un contrato de arrendamiento, así que
 * la frase señalaba un problema inexistente justo debajo del nombre de la
 * empresa del cliente. En `trimestre` ya estaba excluida por el mismo motivo:
 * ahí `tieneContrato` significa «hubo renta en el trimestre».
 */
export function notaDeArrendador(
  dimension: DimensionUI,
  tieneContrato: boolean,
  arrendador: string | null,
  propia = false,
  idioma: Idioma = 'es',
): string | null {
  if (FILAS_QUE_NO_SON_PANTALLAS.has(dimension)) return null
  // v0.12.3 · una pantalla PROPIA no tiene contrato y no debe tenerlo: decir
  // «sin contrato» señalaría un pendiente que no existe.
  if (propia) return traducir(idioma, 'reportes.tabla.propia')
  // El nombre del arrendador es un DATO y no se traduce.
  return tieneContrato ? arrendador : traducir(idioma, 'reportes.tabla.sin-contrato')
}

/**
 * El subtítulo del último indicador: cuántas filas trae el reporte.
 *
 * EL OTRO DEFECTO del 18/09: decía «4 razones sociales **con movimiento**» con
 * una de ellas en cero de ingreso y cero de renta. `entidad` pinta TODAS sus
 * razones sociales a propósito —un cero es información: esa sociedad no mueve
 * dinero por el sistema— así que la cabecera no puede afirmar que todas se
 * movieron. Y de paso contaba «Sin asignar» como una razón social más, lo que
 * infla el número de sociedades que el dueño cree tener dadas de alta.
 */
export function subtituloDeConteo(
  dimension: DimensionUI,
  filas: readonly { clave: string }[],
  idioma: Idioma = 'es',
): string {
  if (dimension === 'entidad') {
    // Sin «Sin asignar»: su clave es la vacía, y no es una sociedad del cliente.
    const n = filas.filter((f) => f.clave !== '').length
    return cuenta(n, dimension, idioma)
  }
  return traducir(idioma, 'reportes.con-movimiento', { cuenta: cuenta(filas.length, dimension, idioma) })
}

// `es-MX` explícito y no el locale del navegador: 'Á' vale 193 y 'B' 66, así
// que por código de carácter «Ángeles» iría DESPUÉS de «Bosques». Y dejarlo al
// locale del visitante haría que la misma tabla saliera en distinto orden en la
// máquina de quien la presenta y en la del cliente.
const comparadorTexto = new Intl.Collator('es-MX', { sensitivity: 'base', numeric: true })

function definicionPara(orden: Orden, dimension: DimensionUI): DefinicionColumna {
  return (
    columnasDeDimension(dimension).find((c) => c.clave === orden.columna) ??
    CATALOGO.get(orden.columna) ??
    CATALOGO.get('margenBruto')!
  )
}

export function ordenarFilas<T extends FilaOrdenable>(
  filas: readonly T[],
  orden: Orden,
  dimension: DimensionUI,
): T[] {
  const col = definicionPara(orden, dimension)
  const campo = (col.campoOrden ?? col.clave) as keyof FilaOrdenable
  const signo = orden.direccion === 'asc' ? 1 : -1
  // «Sin asignar» se queda SIEMPRE al final, ordene el usuario lo que ordene.
  // No es un competidor del ranking: es un hueco de captura. Un clic en
  // «Ingreso» que lo subiera a la primera fila lo haría leer como la razón
  // social que más factura, que es justo lo que no es.
  //
  // Se reconoce por la clave vacía, y eso es seguro: es la única fila de todo el
  // reporte que no tiene id —las demás son un id de sitio o una clave de
  // periodo—, así que en las otras cinco dimensiones esta regla no se activa
  // nunca. Hay una prueba que lo comprueba.
  const alFinal = (f: FilaOrdenable) => (f.clave === '' ? 1 : 0)
  // Copia antes de ordenar: `Array.prototype.sort` ordena EN SITIO, y sobre el
  // arreglo que guarda un `useState` eso es una mutación que React no ve, así
  // que la tabla no se vuelve a pintar.
  return [...filas].sort((a, b) => {
    const fijo = alFinal(a) - alFinal(b)
    if (fijo !== 0) return fijo
    if (!col.numerica) {
      return signo * comparadorTexto.compare(String(a[campo] ?? ''), String(b[campo] ?? ''))
    }
    const va = a[campo] as number | null | undefined
    const vb = b[campo] as number | null | undefined
    // El `null` va al final en las DOS direcciones, y aquí hay dos columnas que
    // lo usan con el mismo significado: `margenBrutoPct` («no hubo ingreso, no hay
    // porcentaje que calcular») y `horasEnSitio` («ninguna visita las tiene
    // medidas»). No es un empate ni un cero, así que no entra en la escala: si
    // se invirtiera con la dirección, esa fila saltaría del final al principio
    // solo por cambiar el sentido.
    if (va == null && vb == null) return 0
    if (va == null) return 1
    if (vb == null) return -1
    return signo * (va - vb)
  })
}

export function siguienteOrden(actual: Orden, clic: ColumnaReporte): Orden {
  if (actual.columna === clic) {
    return { columna: clic, direccion: actual.direccion === 'asc' ? 'desc' : 'asc' }
  }
  return { columna: clic, direccion: CATALOGO.get(clic)?.direccionInicial ?? 'desc' }
}

/** El valor que la columna PINTA. `null` si la fila no lo trae. */
export function valorDeColumna(f: FilaOrdenable, col: DefinicionColumna): string | number | null {
  const v = f[col.clave as keyof FilaOrdenable]
  if (v == null) return null
  return typeof v === 'number' || typeof v === 'string' ? v : null
}

/** El valor de esa columna en los totales del SERVIDOR, o `null` si no lo trae. */
export function totalDeColumna(
  totales: Record<string, number | null>,
  col: DefinicionColumna,
): number | null {
  if (!col.totalizable) return null
  const v = totales[col.clave]
  return typeof v === 'number' ? v : null
}

// Un decimal, con signo, y una RAYA cuando no hay porcentaje. Nunca «0 %»: ese
// cero afirmaría que la pantalla quedó a la par.
// En ingles, sin espacio antes del «%» («55.0%»), que es la regla del glosario;
// el espanol conserva el «55.0 %» de siempre. Las cifras salen iguales en
// `es-MX` y en `en-US` (coma de miles, punto decimal).
export function formatoPorcentaje(v: number | null, idioma: Idioma = 'es'): string {
  if (v == null) return '—'
  const cifra = numeroEnIdioma(v, idioma, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  return porcentajeEnIdioma(cifra, idioma)
}

export function formatoCelda(v: string | number | null, formato: FormatoColumna, idioma: Idioma = 'es'): string {
  if (formato === 'texto') return v == null ? '' : String(v)
  if (formato === 'porcentaje') return formatoPorcentaje(v as number | null, idioma)
  // Solo aquí el `null` se pinta como raya en las tres restantes. En `entero` el
  // cero SÍ se pinta: cero visitas es un hecho medido, no un dato que falta.
  if (v == null) return '—'
  const n = Number(v)
  if (formato === 'dinero') return formatMonto(n, idioma)
  if (formato === 'entero') return numeroEnIdioma(n, idioma, { maximumFractionDigits: 0 })
  if (formato === 'horas') {
    return `${numeroEnIdioma(n, idioma, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} h`
  }
  // El consumo lleva su unidad: «1,500» a secas no dice kWh, y esta columna
  // convive con cinco de pesos. Sin decimales, porque un recibo se lee en kWh
  // enteros y los decimales aquí vienen del reparto entre caras, no del medidor.
  if (formato === 'kwh') {
    return `${numeroEnIdioma(n, idioma, { maximumFractionDigits: 0 })} kWh`
  }
  // La superficie lleva su unidad: «18» a secas no dice metros, y esta columna
  // convive con cinco de pesos.
  return `${numeroEnIdioma(n, idioma, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m²`
}

// «Van a arreglarla» no es lo mismo que «van a inspeccionarla», y esa
// distinción ES el guion del dueño (Tlalpan contra Santa Mónica): el total de
// visitas no la ve. De más a menos, porque lo que se busca es qué tipo de
// trabajo se está comiendo el sitio.
//
// Un tipo que no está en `TIPO_OT_LABEL` se pinta con su clave y NO se omite:
// una OT histórica con un tipo retirado del catálogo sigue contando en
// `visitas`, así que omitirla dejaría dos cifras que no cuadran sin decir por
// qué. `MONTAJE_DIGITAL` ya es uno de esos (`lib/tipos-ot.ts`).
export function resumenVisitasPorTipo(porTipo: Record<string, number> | undefined, idioma: Idioma = 'es'): string {
  if (!porTipo) return ''
  // En ingles el tipo sale de `etiquetaTipoOt` (las claves `admin.tipo-ot.*`);
  // en espanol es `TIPO_OT_LABEL`, como siempre. Un tipo que no esta en el
  // catalogo se pinta con su clave en los dos idiomas.
  const etiqueta = (tipo: string) =>
    idioma === 'es' || !(tipo in TIPO_OT_LABEL)
      ? TIPO_OT_LABEL[tipo as keyof typeof TIPO_OT_LABEL] ?? tipo
      : etiquetaTipoOt(tipo as keyof typeof TIPO_OT_LABEL, idioma)
  return Object.entries(porTipo)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tipo, n]) => `${etiqueta(tipo)} ${n}`)
    .join(' · ')
}

// El desglose por bucket que TODA dimensión trae en `periodos[]`, y que hasta
// hoy no llegaba a la pantalla. Se pinta en el orden del SERVIDOR: los buckets
// son una serie de tiempo y ordenarlos por importe los hace ilegibles.
export const COLUMNAS_DESGLOSE: { clave: keyof PeriodoFila; label: string; formato: FormatoColumna }[] = [
  { clave: 'etiqueta', label: 'Periodo', formato: 'texto' },
  { clave: 'ingreso', label: 'Ingreso', formato: 'dinero' },
  { clave: 'costoEspacio', label: 'Espacio', formato: 'dinero' },
  { clave: 'costoOperacion', label: 'Operación', formato: 'dinero' },
  { clave: 'costoEnergia', label: 'Luz', formato: 'dinero' },
  { clave: 'margenBruto', label: 'Margen bruto', formato: 'dinero' },
  { clave: 'visitas', label: 'Visitas', formato: 'entero' },
]

// La clave de cada columna del desglose. Misma regla que `CLAVE_COLUMNA`.
export const CLAVE_DESGLOSE: Record<string, ClaveTexto> = {
  etiqueta: 'reportes.desglose.periodo',
  ingreso: 'reportes.col.ingreso',
  costoEspacio: 'reportes.desglose.espacio',
  costoOperacion: 'reportes.desglose.operacion',
  costoEnergia: 'reportes.desglose.luz',
  margenBruto: 'reportes.col.margen-bruto',
  visitas: 'reportes.col.visitas',
}

/** `COLUMNAS_DESGLOSE` con el rotulo en el idioma; en espanol, tal cual. */
export function columnasDesglose(idioma: Idioma = 'es'): typeof COLUMNAS_DESGLOSE {
  if (idioma === 'es') return COLUMNAS_DESGLOSE
  return COLUMNAS_DESGLOSE.map((c) => ({ ...c, label: traducir(idioma, CLAVE_DESGLOSE[String(c.clave)]) }))
}

/**
 * La etiqueta de un periodo (`ene`, `T1 2026`) en el idioma de la pantalla.
 *
 * La manda el SERVIDOR ya escrita en espanol (`etiquetaBucket` en el motor),
 * asi que en espanol se pinta tal cual. En ingles se rearma desde la CLAVE del
 * bucket (`2026-03`, `2026-T1`), que es estable y no depende del idioma, con la
 * misma `etiquetaBucket`. Una clave con otra forma se deja como vino.
 */
export function etiquetaDePeriodo(b: Pick<Bucket, 'clave' | 'etiqueta'>, idioma: Idioma = 'es'): string {
  if (idioma === 'es') return b.etiqueta
  const t = /^(\d{4})-T([1-4])$/.exec(b.clave)
  if (t) return etiquetaBucket(new Date(Number(t[1]), (Number(t[2]) - 1) * 3, 1), 'trimestre', idioma)
  const m = /^(\d{4})-(\d{2})$/.exec(b.clave)
  if (m) return etiquetaBucket(new Date(Number(m[1]), Number(m[2]) - 1, 1), 'mes', idioma)
  return b.etiqueta
}

/**
 * La etiqueta y el detalle de una fila, en el idioma de la pantalla.
 *
 * Casi todo es DATO (el nombre de la pantalla, de la razon social o de la
 * persona, su clave interna, los papeles del catalogo) y se pinta tal cual. Lo
 * que escribe el MOTOR es lo unico que se traduce: las dos filas con la clave
 * vacia («Sin asignar», «Sin vendedor») y la etiqueta del trimestre. En espanol
 * sale lo que mando el servidor, letra por letra.
 */
export function textoDeFila(
  dimension: DimensionUI,
  f: { clave: string; etiqueta: string; detalle: string },
  idioma: Idioma = 'es',
): { etiqueta: string; detalle: string } {
  if (idioma === 'es') return { etiqueta: f.etiqueta, detalle: f.detalle }
  if (f.clave === '' && dimension === 'entidad') {
    return {
      etiqueta: traducir(idioma, 'reportes.fila.sin-asignar'),
      detalle: traducir(idioma, 'reportes.fila.sin-asignar.detalle'),
    }
  }
  if (f.clave === '' && dimension === 'vendedor') {
    return {
      etiqueta: traducir(idioma, 'reportes.fila.sin-vendedor'),
      detalle: traducir(idioma, 'reportes.fila.sin-vendedor.detalle'),
    }
  }
  if (f.clave === 'bonificacion' && dimension === 'vendedor') {
    return {
      etiqueta: traducir(idioma, 'reportes.fila.bonificaciones'),
      detalle: traducir(idioma, 'reportes.fila.bonificaciones.detalle'),
    }
  }
  if (dimension === 'trimestre') {
    return { etiqueta: etiquetaDePeriodo(f, idioma), detalle: f.detalle }
  }
  // Ola 6 · el detalle de una razon social son sus papeles, unidos con « · »
  // por el motor. Cada uno se traduce solo si es la etiqueta de partida del
  // catalogo (`etiquetaDePapel`); un papel renombrado es dato y se queda.
  if (dimension === 'entidad') {
    return { etiqueta: f.etiqueta, detalle: f.detalle.split(' · ').map((p) => etiquetaDePapel(p, idioma)).join(' · ') }
  }
  return { etiqueta: f.etiqueta, detalle: f.detalle }
}

export function desgloseDeFila(f: { periodos?: readonly PeriodoFila[] }): PeriodoFila[] {
  // Copia, y sin ordenar: el orden es el del servidor. La copia es por lo mismo
  // que en `ordenarFilas` — nada de lo que sale de aquí debe poder mutar la
  // respuesta que guarda el `useState`.
  return [...(f.periodos ?? [])]
}

export interface AvisoReporte {
  clave:
    | 'entidad-atribucion'
    | 'periodo-en-curso'
    | 'luz-sin-recibo'
    | 'm2-convencion'
    | 'm2-excluidas'
    | 'sin-contrato'
    | 'sin-ingreso'
    | 'tarifa-sin-publicada'
    | 'vendedor-sin-atribuir'
    | 'ot-costo-real'
    | 'margen-bruto-no-neto'
  texto: string
  /**
   * Con qué peso se pinta. `alerta` es ámbar y con triángulo; `info` es gris y
   * con la «i».
   *
   * Vive AQUÍ y no en el `.tsx`, y eso cambió el 2026-09-18. Antes la pantalla
   * decidía con `a.clave === 'periodo-en-curso'` escrito dentro del componente,
   * y `vitest.config.ts` no monta jsdom a propósito: **una decisión escrita
   * dentro de un `.tsx` no la prueba nadie**. Al llegar el segundo aviso que
   * necesita ámbar —el de los recibos que faltan— esa condición habría tenido
   * que crecer justo donde ninguna prueba la ve.
   *
   * La distinción no es de estilo. Los avisos `info` cuentan **lo que el reporte
   * no mide**; los `alerta` dicen que **las cifras que se están viendo no son
   * las definitivas**, y eso cambia cómo se lee cada número de la pantalla.
   */
  tono: 'alerta' | 'info'
}

export interface ReporteParaAvisos {
  dimension: DimensionUI
  /** Solo en `entidad`: qué no se pudo atribuir. Su nota se pinta verbatim. */
  atribucion?: AtribucionEntidad
  /** El rango que se pidió. `AAAA-MM-DD`, inclusive. */
  desde: string
  hasta: string
  /**
   * El día de hoy, INYECTADO y no leído de `new Date()` aquí dentro: es lo que
   * permite probar el aviso del periodo en curso sin falsear el reloj.
   *
   * Los tres son obligatorios a propósito, aunque solo los use un aviso. Con
   * ellos opcionales, la pantalla podía olvidarse de pasarlos y el aviso
   * **dejaría de salir sin que nada se quejara** — que es EXACTAMENTE el defecto
   * que esta pantalla ya tuvo con las columnas de `operacion` y `m2`, campos
   * opcionales que nadie leía. Obligatorios, el typecheck lo impide.
   */
  hoy: Date
  filas: readonly FilaOrdenable[]
  excluidas?: ExclusionesM2 | null
  convencionM2?: ConvencionM2 | null
  /** Solo en `luz`: de cuántos recibos del periodo no se tiene el dato. */
  cobertura?: CoberturaEnergia | null
  /** Solo en `tarifa`: qué parte del periodo se pudo comparar. Nota verbatim. */
  tarifas?: CoberturaTarifa | null
  /** Solo en `vendedor`: qué parte del periodo tiene vendedor. Nota verbatim. */
  vendedores?: CoberturaVendedor | null
  /** Solo en `operacion`: cuántas visitas van con costo real. Nota verbatim. */
  costosReales?: CoberturaCostoOt | null
}

// El texto que dice que el margen de este reporte es BRUTO, y —lo que de verdad
// importa— QUÉ NO ES.
//
// Va aquí, en la pantalla, y no solo en un comentario del motor, porque la
// confusión la invita la COLUMNA: quien lee «Margen bruto» y conoce la palabra
// «neto» va a suponer que el neto es este número menos algo pequeño. No lo es:
// **este sistema no modela un solo costo indirecto**, así que el neto no se
// puede calcular restando nada de lo que hay en pantalla.
//
// Y por eso la frase no se queda en «es bruto»: dice qué faltaría y que no está
// capturado. Si alguien pide «el neto» después de ver esta columna, la respuesta
// no es renombrarla otra vez —es que faltan datos que nadie captura—, y esa
// respuesta tiene que estar donde se hace la pregunta.
export const TEXTO_MARGEN_BRUTO =
  'El margen de este reporte es BRUTO: es el ingreso menos los costos DIRECTOS de la pantalla ' +
  '—el espacio, la operación y la luz—. NO es el margen neto, y no se llega a él restando nada ' +
  'de lo que hay en esta tabla: al neto le faltarían los costos indirectos (nómina, oficina, ' +
  'estructura) y este sistema no captura ninguno. Mientras no se capturen, el margen neto del ' +
  'negocio no se puede calcular aquí y no es que esté escondido en otra pantalla.'

// La frase que dice QUÉ cuenta como metro cuadrado en las cifras de la tabla.
// Va siempre, porque un número por metro cuadrado sin esto no se puede
// conciliar con nada.
//
// La convención vigente desde el 2026-09-18 es `todas-las-caras`, por decisión
// del dueño («los m2 los define cada pantalla igual que cada cara»), y su texto
// está redactado como lo que es: una afirmación. **No dice que haya nada
// pendiente**, porque ya no lo hay — hasta esa fecha sí lo decía, y dejarlo
// habría hecho que la pantalla siguiera preguntando algo ya contestado.
//
// El texto de `una-cara` se conserva entero porque la bandera del motor
// (`MULTIPLICAR_M2_POR_CARAS`) se conserva: si el dueño cambia de opinión, el
// aviso vuelve a ser cierto sin escribir una línea. Y nombra la convención
// vigente como la alternativa, para que quien lo lea sepa que la otra existe.
// Sus claves en el diccionario, para el ingles. `textos/reportes.test.ts` exige
// que el espanol del diccionario sea el de estas dos constantes.
const CLAVE_CONVENCION: Record<ConvencionM2, ClaveTexto> = {
  'todas-las-caras': 'reportes.aviso.m2.todas-las-caras',
  'una-cara': 'reportes.aviso.m2.una-cara',
}

export const TEXTO_CONVENCION: Record<ConvencionM2, string> = {
  'todas-las-caras':
    'La superficie suma TODAS las caras de cada pantalla: una de dos caras de 3 × 6 cuenta 36 m², no 18. Es la superficie que se vende, y cada pantalla aporta la de sus propias caras.',
  'una-cara':
    'La superficie es la de UNA cara: una pantalla de dos caras de 3 × 6 cuenta 18 m², no 36. Mide la superficie del soporte y no la que se vende, así que las pantallas de varias caras salen mejor situadas que si se contaran todas.',
}

// Lo que el reporte NO mide, o deja fuera, dicho ENCIMA de la tabla en vez de
// escondido detrás de cifras que parecen completas.
//
// Los textos se arman aquí y no en el `.tsx` por el motivo de siempre —sin jsdom
// no se prueba lo que vive en un componente— y porque uno de ellos era FALSO en
// una dimensión sin que nada se quejara: en `trimestre`, `tieneContrato`
// significa «hubo renta en el trimestre» y la fila no es una pantalla
// (`vault/02-Backend/reportes-dimensiones.md` §3), así que «2 pantallas no
// tienen contrato» sobre dos trimestres sin renta afirma algo que no existe.
//
// `idioma` va con 'es' por omision. En espanol las notas del MOTOR se pintan
// verbatim, como siempre (`r.atribucion.nota`, …). En ingles se vuelven a armar
// con la MISMA funcion del motor (`notaDeAtribucion`, …) desde los numeros que
// viajan con ellas: es la misma frase, en otro idioma, y no una segunda
// redaccion que pueda divergir.
export function avisosDelReporte(r: ReporteParaAvisos, idioma: Idioma = 'es'): AvisoReporte[] {
  const avisos: AvisoReporte[] = []
  const es = idioma === 'es'

  // ─── LO QUE NO SE PUEDE PONER A NOMBRE DE NADIE ───────────────────────────
  // Va PRIMERO, incluso antes del periodo en curso, y por la razón más fuerte
  // de las dos: no advierte de que las cifras estén a medias, advierte de que
  // la tabla NO TIENE una columna que en las otras cinco dimensiones sí está.
  // Quien llega aquí desde «Por pantalla» busca el margen, y si no encuentra ni
  // la columna ni la explicación va a suponer que se le olvidó a alguien.
  //
  // Siempre en ÁMBAR, y esta vez sí siempre: no es un hueco de captura que
  // pueda estar vacío —como los recibos de luz, que a veces no faltan—, es una
  // limitación estructural del dato que aplica en todos los periodos. Un aviso
  // que siempre sale es el que hay que dar cuando la cosa de la que avisa
  // siempre está.
  //
  // La nota la redacta el MOTOR (`notaDeAtribucion`) y se pinta verbatim, por
  // lo mismo que la del m² y la de la luz: reescribirla aquí sería la segunda
  // implementación de la misma frase, y divergir significaría decirle al usuario
  // que falta algo distinto de lo que falta.
  if (r.atribucion) {
    avisos.push({
      clave: 'entidad-atribucion',
      tono: 'alerta',
      texto: es ? r.atribucion.nota : notaDeAtribucion(r.atribucion, idioma),
    })
  }

  // ─── EL PERIODO QUE NO HA CERRADO ─────────────────────────────────────────
  // Va PRIMERO porque cambia cómo se lee todo lo demás que hay en pantalla. Un
  // aviso sobre la validez de las cifras puesto debajo de las cifras llega
  // tarde.
  //
  // La pantalla abre en el trimestre EN CURSO por decisión del dueño
  // (`RANGO_DE_APERTURA`, 2026-09-18), y el precio de esa decisión es este
  // aviso. Sin él, lo primero que se ve es `Ingreso $0.00 · Costo $184,500.00 ·
  // Margen ($184,500.00)` —medido en la base sembrada— y **eso se lee como una
  // pérdida real cuando no lo es**: es un periodo a medias.
  //
  // El texto dice las tres cosas que hacen falta para no leerlo mal, y ninguna
  // es opcional:
  //  1. que el periodo sigue abierto, con cuánto lleva corrido;
  //  2. EL MECANISMO — la renta ya corrió completa y lo vendido todavía no está
  //     dentro. Sin esto, «el periodo está incompleto» no explica por qué la
  //     cifra sale negativa ni hacia dónde va a moverse;
  //  3. que no se compara con un trimestre terminado.
  //
  // Y está escrito en lenguaje de negocio. Quien lo lee vende publicidad: no
  // hay un solo nombre de campo ni una palabra de código, y hay una prueba que
  // lo vigila.
  if (solapaTrimestreEnCurso({ desde: r.desde, hasta: r.hasta }, r.hoy)) {
    const { corridos, totales, etiqueta } = avanceDelTrimestreEnCurso(r.hoy, idioma)
    avisos.push({
      clave: 'periodo-en-curso',
      tono: 'alerta',
      texto: traducir(idioma, corridos === 1 ? 'reportes.aviso.en-curso.uno' : 'reportes.aviso.en-curso.otros', {
        etiqueta,
        corridos,
        totales,
      }),
    })
  }

  // Primero la convención, porque sin ella las cifras por metro de la tabla no
  // se pueden conciliar con nada: una cifra por metro cuadrado sin decir qué
  // cuenta como metro cuadrado no significa nada.
  // ─── LOS RECIBOS DE LUZ QUE FALTAN ────────────────────────────────────────
  // Va justo después del periodo en curso y antes que todo lo demás, por la
  // misma razón: cambia cómo se lee cada cifra de costo y de margen que hay en
  // pantalla.
  //
  // Es el aviso más importante de la dimensión `luz`, y el motivo es que el
  // hueco NO SE VE. Una pantalla sin recibo sale con su costo de luz en cero,
  // que es indistinguible de una pantalla que de verdad no gasta luz: el
  // reporte suma solo lo capturado y lo presenta como el total de la energía.
  // Eso no da ningún error — da un margen mejor de lo que es.
  //
  // La nota la redacta el MOTOR (`notaDeCobertura`) y se pinta verbatim, por lo
  // mismo que la de exclusiones del m²: volver a escribirla aquí sería la
  // segunda implementación de la misma frase, y divergir significaría decirle al
  // usuario que falta otra cosa de la que falta.
  //
  // Se pinta TAMBIÉN cuando no falta ninguno —el hallazgo C1: «no falta
  // ninguno» y «no te lo digo» se ven igual si no hay texto— pero entonces en
  // gris: un ámbar que saliera siempre no lo leería nadie, que es la lección del
  // ámbar que dejó de avisar por salir en todo.
  if (r.cobertura) {
    avisos.push({
      clave: 'luz-sin-recibo',
      tono: r.cobertura.faltantes > 0 || r.cobertura.recibosSinDestino > 0 ? 'alerta' : 'info',
      texto: es
        ? r.cobertura.nota
        : notaDeCobertura(
            r.cobertura.faltantes,
            r.cobertura.esperados,
            r.cobertura.recibosSinDestino,
            r.cobertura.importeSinDestino,
            idioma,
          ),
    })
  }

  // ─── LO QUE NO TIENE TARIFA PUBLICADA CON LA QUE COMPARAR ─────────────────
  // Va con los otros dos avisos estructurales y por el mismo motivo: cambia cómo
  // se lee cada raya de la tabla. Sin él, una columna «Tarifa publicada» llena
  // de rayas se lee como un fallo del sistema, cuando es el dato diciendo la
  // verdad — esa venta nació en Comercial y nunca tuvo tarifa publicada que
  // congelar.
  //
  // La nota la redacta el MOTOR (`notaDeTarifas`) y se pinta verbatim, por lo
  // mismo que las del m², la luz y la atribución: volver a escribirla aquí sería
  // la segunda implementación de la misma frase, y divergir significaría decirle
  // al usuario que falta otra cosa de la que falta.
  //
  // Se pinta TAMBIÉN cuando no falta nada —en gris—, porque «todo comparado» y
  // «no te lo digo» se ven igual sin texto, y porque la primera frase de la nota
  // (que la brecha lleva dentro la comisión de la agencia) hace falta SIEMPRE
  // para no leer mal la columna.
  if (r.tarifas) {
    avisos.push({
      clave: 'tarifa-sin-publicada',
      tono: r.tarifas.reservasSinTarifa > 0 ? 'alerta' : 'info',
      texto: es ? r.tarifas.nota : notaDeTarifas(r.tarifas, idioma),
    })
  }

  // ─── LO QUE NO SE PUEDE PONER A NOMBRE DE NADIE ──────────────────────────
  // El más importante de los cuatro avisos estructurales el día del
  // despliegue, porque el día del despliegue «Sin vendedor» va a ser la fila
  // MÁS GRANDE de la tabla: todo lo capturado antes del 2026-09-28 cae ahí y no
  // hay de dónde deducirlo. Sin este texto, un dueño abre el reporte, ve una
  // tabla casi vacía de nombres y concluye que el reporte no funciona.
  //
  // La nota la redacta el MOTOR (`notaDeVendedores`) y se pinta verbatim, por
  // lo mismo que las del m², la luz, la atribución y la tarifa: reescribirla
  // aquí sería la segunda implementación de la misma frase.
  //
  // Se pinta TAMBIÉN cuando no falta nada —en gris—, porque su primera frase
  // hace falta SIEMPRE: la brecha lleva dentro la comisión de agencia, y sin
  // decirlo la columna se lee como si el vendedor hubiera regalado todo eso.
  if (r.vendedores) {
    avisos.push({
      clave: 'vendedor-sin-atribuir',
      tono: r.vendedores.reservasSinVendedor > 0 ? 'alerta' : 'info',
      texto: es ? r.vendedores.nota : notaDeVendedores(r.vendedores, idioma),
    })
  }

  // ─── CON QUÉ SE COBRÓ LA OPERACIÓN: MEDIDO O ESTIMADO ────────────────────
  // OT-COSTO-01. Va con los otros avisos estructurales y por un motivo propio:
  // aquí el hueco NO SE VE. Una pantalla sin recibo de luz sale con un cero que
  // llama la atención, y una venta sin tarifa publicada sale con una raya. Pero
  // una visita sin costo capturado sale con **$1,500** —una cifra perfectamente
  // creíble— y nada en la tabla la distingue de una que costó 1 500 de verdad.
  // Sin este texto, un total mezclado se lee como una medición.
  //
  // La nota la redacta el MOTOR (`notaDeCostosOt`) y se pinta verbatim, por lo
  // mismo que las otras cuatro: volver a escribirla aquí sería la segunda
  // implementación de la misma frase, y divergir significaría explicar un total
  // distinto del que la tabla enseña.
  //
  // Se pinta TAMBIÉN cuando todas las visitas tienen su costo real —en gris—,
  // porque su primera frase hace falta SIEMPRE: que la columna «Operación»
  // puede ser una estimación no se deduce de ningún número de la pantalla.
  if (r.costosReales) {
    avisos.push({
      clave: 'ot-costo-real',
      tono: r.costosReales.visitasConEstimacion > 0 ? 'alerta' : 'info',
      texto: es ? r.costosReales.nota : notaDeCostosOt(r.costosReales, idioma),
    })
  }

  // ─── EL MARGEN DE ESTA TABLA ES BRUTO ────────────────────────────────────
  // Sale en TODA dimensión que pinte una columna de margen, y la condición se
  // DERIVA del catálogo de columnas en vez de escribir aquí la lista de
  // dimensiones. No es elegancia: una lista escrita a mano se queda vieja el día
  // que alguien añada el margen a otra dimensión, y ese día la tabla enseñaría
  // un margen bruto sin decir que lo es —que es exactamente el defecto que este
  // aviso viene a cerrar—. Derivándolo, el aviso sigue a la columna solo.
  //
  // `entidad`, `tarifa` y `vendedor` NO lo llevan, y no por omisión: ninguna de
  // las tres pinta margen (`COLUMNAS_POR_DIMENSION`), así que el aviso hablaría
  // de una columna que no está. `entidad` ya dice lo suyo con `saldoAtribuido`.
  if (COLUMNAS_POR_DIMENSION[r.dimension].includes('margenBruto')) {
    avisos.push({
      clave: 'margen-bruto-no-neto',
      tono: 'info',
      texto: es ? TEXTO_MARGEN_BRUTO : traducir(idioma, 'reportes.aviso.margen-bruto'),
    })
  }

  if (r.convencionM2) {
    avisos.push({
      clave: 'm2-convencion',
      tono: 'info',
      texto: es ? TEXTO_CONVENCION[r.convencionM2] : traducir(idioma, CLAVE_CONVENCION[r.convencionM2]),
    })
  }

  // La nota viene REDACTADA del servidor (`notaDeExclusiones`) y se pinta tal
  // cual. Volver a escribirla aquí sería la segunda implementación de la misma
  // frase, que es el error de raíz que este repo documenta
  // (`lib/server/tenant.ts:87-89`): divergirían, y divergir aquí significa
  // decirle al usuario que se excluyó otra cosa de la que se excluyó.
  //
  // Y se pinta TAMBIÉN cuando no se excluyó nada, porque «no excluí ninguna» y
  // «no te lo digo» se ven igual si no hay texto — el hallazgo C1 de la
  // auditoría QA otra vez, el silencio indistinguible de la ausencia.
  if (r.excluidas) {
    avisos.push({
      clave: 'm2-excluidas',
      tono: 'info',
      texto: es ? r.excluidas.nota : notaDeExclusiones(r.excluidas.digitales, r.excluidas.sinMedidas, idioma),
    })
  }

  // Solo donde la fila ES una pantalla. El sustantivo se declara una vez, en
  // `consulta.ts`, porque lo leen también la cabecera y la tabla.
  // Ni en `trimestre` ni en `entidad`: en las dos la fila no es una pantalla.
  // Y en `entidad` además sería FALSO Y ALARMANTE — una razón social que solo
  // vende publicidad no tiene por qué tener un contrato de arrendamiento, así
  // que decir que «le falta el dato» señalaría un problema que no existe.
  if (r.dimension !== 'trimestre' && r.dimension !== 'entidad') {
    const n = r.filas.filter((f) => !f.tieneContrato).length
    if (n > 0) {
      avisos.push({
        clave: 'sin-contrato',
        tono: 'info',
        texto: traducir(idioma, n === 1 ? 'reportes.aviso.sin-contrato.uno' : 'reportes.aviso.sin-contrato.otros', {
          cuenta: cuenta(n, r.dimension, idioma),
        }),
      })
    }
  }

  // `entidad` queda fuera: una sociedad que solo paga las rentas no vende nada
  // y su ingreso en cero es lo correcto, no un hueco. El aviso hablaría de algo
  // que «costó sin vender», que ahí no significa nada.
  const n = r.dimension === 'entidad' ? 0 : r.filas.filter((f) => f.ingreso === 0).length
  if (n > 0) {
    avisos.push({
      clave: 'sin-ingreso',
      tono: 'info',
      texto:
        r.dimension === 'trimestre'
          ? // Un trimestre sin movimiento SÍ aparece, en cero y a propósito: un
            // hueco en una serie se lee como «faltan datos» y un cero se lee
            // como «no pasó nada», que es la verdad.
            traducir(
              idioma,
              n === 1 ? 'reportes.aviso.sin-ingreso.trimestre.uno' : 'reportes.aviso.sin-ingreso.trimestre.otros',
              { cuenta: cuenta(n, r.dimension, idioma) },
            )
          : // Son justo las que este reporte existe para encontrar, y su
            // `margenBrutoPct` es `null`, así que en la columna del porcentaje no se
            // ven.
            traducir(idioma, n === 1 ? 'reportes.aviso.sin-ingreso.uno' : 'reportes.aviso.sin-ingreso.otros', {
              cuenta: cuenta(n, r.dimension, idioma),
            }),
    })
  }

  return avisos
}
