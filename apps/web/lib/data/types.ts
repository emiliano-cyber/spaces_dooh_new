// ============================================================================
//  lib/data/types.ts — Tipos de la demo "Billboards Perú SA"
// ----------------------------------------------------------------------------
//  CONTRATO DE DESACOPLE (léelo antes de tocar nada):
//
//  Estos tipos NACIERON espejando el schema de Prisma de
//  `_archive/api/prisma/schema.prisma`, para que conectar aquel backend fuera
//  1:1 y sin renombrar nada.
//
//  ⚠️ Ese motivo YA NO APLICA: el backend Fastify no va a conectarse —está
//  archivado— y `adapters/http.ts` se borró el 2026-08-27. Los nombres se
//  conservan porque cambiarlos ahora sería un renombrado masivo sin beneficio,
//  no porque quede un cableado pendiente. La forma que manda hoy es
//  `db/schema.sql`.
//
//  Entidades marcadas con  // [DEMO — no existe en Prisma todavía]  son nuevas
//  para esta demo (OrdenImpresion, Factura, Cobranza, Reserva). Están nombradas
//  en el mismo estilo de Prisma para que crear el modelo real sea trivial.
//
//  Notas de localización Perú: pais 'PE', ciudad/estado 'Lima', `alcaldia` se
//  usa como *distrito* (San Isidro, Miraflores...), moneda 'PEN'. En Prisma los
//  defaults son MX/MXN pero son sólo defaults — no requieren cambio de schema.
// ============================================================================

import type { RequisitosParciales } from '@/lib/requisitos-impresion'

// ─── Enums (verbatim de Prisma) ─────────────────────────────────────────────

export type TipoMedio =
  | 'ESPECTACULAR'
  | 'PANTALLA_DIGITAL'
  | 'PUENTE_PEATONAL'
  | 'MOBILIARIO_URBANO'
  | 'MURAL'
  | 'VALLA'
  | 'OTRO'

export type EstComercial =
  | 'DISPONIBLE'
  | 'RESERVADO'
  | 'OCUPADO'
  | 'BLOQUEADO'
  | 'EN_MANTENIMIENTO'
  | 'BAJA'

export type EstLegal =
  | 'EN_ORDEN'
  | 'PERMISO_VENCIDO'
  | 'EN_TRAMITE'
  | 'SUSPENDIDO'
  | 'SIN_PERMISO'

export type EstOperativo = 'ACTIVO' | 'EN_MANTENIMIENTO' | 'APAGADO' | 'DAÑADO' | 'BAJA'

// INCOMPLETO: el contrato existe como pendiente visible en Arrendadores pero aún
// no tiene arrendador, importe, periodicidad ni fecha de fin. Lo crea solo la
// generación de campaña (ver ADR 0001). NO cuenta como costo en el P&L ni
// dispara alertas de vencimiento.
export type EstContrato =
  | 'VIGENTE' | 'POR_VENCER' | 'VENCIDO' | 'RENOVADO' | 'CANCELADO' | 'INCOMPLETO'

export type TipoIncidencia =
  | 'CLIMA'
  | 'MANTENIMIENTO'
  | 'LEGAL'
  | 'VANDALISMO'
  | 'SUSPENSION_OPERATIVA'
  | 'ACCIDENTE'
  | 'OTRO'

export type EstIncidencia = 'ABIERTA' | 'EN_PROCESO' | 'RESUELTA' | 'CERRADA'

export type Prioridad = 'BAJA' | 'NORMAL' | 'ALTA' | 'URGENTE'

export type TipoOT =
  | 'MONTAJE_LONA'
  | 'MONTAJE_DIGITAL'
  | 'DESMONTAJE'
  | 'MANTENIMIENTO_PREVENTIVO'
  | 'MANTENIMIENTO_CORRECTIVO'
  | 'HERRERIA'
  | 'ELECTRICO'
  | 'INSPECCION'
  | 'OTRO'

export type EstOT =
  | 'PENDIENTE'
  | 'ASIGNADA'
  | 'EN_PROCESO'
  | 'BLOQUEADA'
  | 'EN_REVISION'
  | 'COMPLETADA'
  | 'RECHAZADA'
  | 'CANCELADA'

export type TipoCampana = 'OOH' | 'DOOH' | 'HIBRIDA'

export type EstComercialCampana =
  | 'DRAFT'
  | 'COTIZACION'
  | 'CONFIRMADA'
  | 'ACTIVA'
  | 'COMPLETADA'
  | 'CANCELADA'
  | 'LISTA_FACTURAR'

export type TipoVenta =
  | 'SPOT_UNIT'
  | 'DAY_PACK'
  | 'HOUR_PACK'
  | 'SOV'
  | 'TAKEOVER'
  | 'FIXED_PKG'
  | 'PROG_DIRECT'
  | 'PROG_PMP'
  | 'PROG_OPEN'
  | 'MAKEGOOD'
  | 'HOUSE_AD'

// ─── Enums [DEMO] (no existen en Prisma; nombrados en su estilo) ────────────

export type EstPagoRenta = 'PENDIENTE' | 'PAGADO' | 'VENCIDO'

export type EstOrdenImpresion =
  | 'ARTE_RECIBIDO'
  | 'VALIDADO'
  | 'EN_PRODUCCION'
  | 'IMPRESO'
  | 'LISTO_MONTAJE'

export type EstReserva = 'TENTATIVA' | 'CONFIRMADA' | 'CANCELADA'

export type EstFactura = 'EMITIDA' | 'PAGADA' | 'ANULADA'

export type EstCobranza = 'AL_CORRIENTE' | 'POR_VENCER' | 'VENCIDA' | 'PAGADA'

export type EstValidacionCreatividad = 'PENDIENTE' | 'VALIDADA' | 'RECHAZADA'

// Validación de publicación a nivel CAMPAÑA: se revisa la información de los
// anuncios una vez enviada al dominio/CMS, antes de salir al aire.
export type EstValidacionPublicacion = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA'

// Etapas del pipeline de campaña (sección 7.4). Derivadas, no almacenadas.
export type EtapaPipeline =
  | 'reservada'
  | 'confirmada'
  | 'oc_recibida'
  | 'creativo_recibido'
  | 'creativo_validado'
  | 'enviada_dominio'
  | 'publicada'
  | 'en_imprenta'
  | 'en_produccion'
  | 'instalada'
  | 'reporte_generado'
  | 'lista_facturar'
  // Última etapa. Antes el pipeline terminaba en «Lista para facturar», así que
  // una campaña YA FACTURADA se quedaba ahí, pintada en ámbar como si faltara
  // algo por hacer (INC-09.5). Se deriva de que exista una factura, no de una
  // bandera nueva: la relación `facturas.campanaId` ya existía.
  | 'facturada'

// Los valores del enum `rol_demo` de Postgres (`db/schema.sql`), TODOS, incluidos
// los retirados de uso. El catálogo de lo que se puede ASIGNAR vive en
// `lib/roles.ts`, que es una lista más corta: 'COMERCIAL' (ADR 0040) y 'CLIENTE'
// (ADR 0010) siguen en la base porque un valor de enum no se puede quitar sin
// recrear el tipo, y una fila vieja puede traerlos.
export type RolDemo =
  | 'DUENO'
  // ADR 0040, 2026-09-29 · los cuatro roles nuevos.
  | 'ADMINISTRADOR'
  | 'DIRECTOR_COMERCIAL'
  | 'GERENTE_VENTAS'
  | 'VENDEDOR'
  | 'COMERCIAL'
  | 'OPERACIONES'
  | 'IMPRENTA'
  | 'FINANZAS'
  | 'CLIENTE'

// Usuario demo para el login mock (sin backend). La "sesión" vive en el store.
export interface UsuarioDemo {
  id: string
  nombre: string
  email: string
  cargo: string
  rol: RolDemo
  activo: boolean
}

// ─── Modelos espejo de Prisma ───────────────────────────────────────────────

export interface Sitio {
  id: string
  // Red compartida: true si la pantalla es del CRM actual; en el catálogo de red
  // las ajenas vienen con costos internos ocultos y sin edición.
  esPropio?: boolean
  duenoTenant?: string | null
  claveInterna: string
  nombre: string
  tipoMedio: TipoMedio
  lat: number
  lng: number
  direccion: string
  alcaldia: string | null // usado como distrito en Perú
  ciudad: string
  estado: string
  pais: string
  alto: number | null
  ancho: number | null
  iluminado: boolean
  orientacion: string | null
  fotos: string[] // espeja fotosJson
  estatusComercial: EstComercial
  estatusLegal: EstLegal
  estatusOperativo: EstOperativo
  // Pausa legal (Fase 1 integración con Operaciones): saca la pantalla de la
  // disponibilidad comercial por una situación legal, con motivo y reversible.
  pausaLegal: boolean
  motivoPausaLegal: string | null
  pausaLegalEn: string | null
  notas: string | null
  // [DEMO] no en Prisma — tarifa de lista para filtro de precio (7.2)
  tarifaMensual: number
  // ─── Ficha de inventario (esquema del proveedor) ──────────────────────────
  codigoProveedor: string // codigo_proveedor (p. ej. 05605-E01)
  exhibicion: string // exhibicion: fijo / rotativo / digital
  unidad: string // unidad de contratación (catorcenal, mensual…)
  esRotativo: boolean // es_rotativo
  plazaCiudad: string // plaza_ciudad (mercado)
  caras: number // n.º de caras
  tipoEstructura: string // unipolar, bipolar, piso, mupi…
  vista: string // orientación de la vista (N-S, E-O…)
  tramo: string // tramo de vialidad
  tarifaPublicada: number // tarifa_publicada
  costoCompra: number // costo_compra (interno — para margen)
  spotsPorHora: number | null // DOOH
  duracionSpotSeg: number | null // DOOH
  horario: string | null // horario de exhibición (DOOH)
  // ─── Alta de inventario / Network (puntos 6 y 7 de la reunión) ────────────
  direccionPredio: string // dirección física del predio
  direccionComercial: string // dirección comercial (la que se muestra)
  resolucionPx: string | null // resolución en píxeles (DOOH), p. ej. 1920x1080
  tipoContenido: TipoContenido | null // video / imagen (DOOH)
  comercializacion: Comercializacion // programático vs tradicional
  enNetwork: boolean // compartido a la Network
  cms: CMS | null // CMS que opera la pantalla
  // Nombre de la pantalla en DOOHmain a la que se publica. null = lo decide el
  // servidor (DOOHMAIN_SCREEN_MAP / DOOHMAIN_DEFAULT_SCREEN). Opcional: los
  // datos de demostración del cliente no lo traen.
  doohmainPantalla?: string | null
  // v0.12.3 · de la organización: sin renta, sin arrendador y sin contrato. Se
  // vende sin contrato y su costo es luz + operación.
  propio?: boolean
  /** SITIO-EXCEPCIONES (26/11) · lo que el sitio tiene permitido por excepción. Ausente = ninguna. */
  excepciones?: import('../sitio-excepciones').ExcepcionSitio[]
  // 22/10 · la que SE USA al publicar (ficha → mapa del servidor → por omisión)
  // y de dónde sale. null en una pantalla de otro CMS o sin ninguna.
  doohmainEfectiva?: string | null
  doohmainOrigen?: 'ficha' | 'mapa' | 'servidor' | null
  predioId?: string | null // predio (inmueble) al que pertenece la pantalla (N pantallas : 1 predio)
  arrendadorId?: string | null // propietario/arrendador del inmueble (directo, sin contrato)
  /** @deprecated Fase 1: la renta vive en el contrato del predio. No usar en P&L/UI. */
  rentaArrendador?: number | null
  /** @deprecated Fase 1: la renta vive en el contrato del predio. No usar en P&L/UI. */
  periodicidadRenta?: string | null
  // ─── Agregar inventario (importador / formulario manual) ──────────────────
  modalidades: string[] // modalidades de contratación
  // Detalle por modalidad (una por fila del Excel agrupada por codigo_proveedor)
  modalidadesDetalle?: { unidad: string; tarifaPublicada: number; costoCompra: number }[]
  // REJILLA-01 · las tarifas por FRANJA y TEMPORADA (ADR 0039, Fase 1). Es una
  // rejilla DISPERSA: solo trae las combinaciones que el dueño capturó. Vacía
  // o ausente = esta pantalla se vende con su tarifa base, o sea como siempre.
  // `franjaId`/`temporadaId` en `null` significan «cualquiera», no «falta».
  rejilla?: { unidad: string; franjaId: string | null; temporadaId: string | null; tarifa: number }[]
  totalSpots: number | null // total de spots por pantalla (DOOH)
  spotsDisponibles: number | null // spots disponibles
  // ADR 0008 · cupo de clientes. `maxClientes` = cuántos anunciantes distintos
  // admite ESTA pantalla (null = sin cupo propio, cae al default global).
  // `clientesActivos` = cuántos tiene ahora, para pintar 3/4 sin recalcular.
  maxClientes?: number | null
  clientesActivos?: number
  precioM2: number | null // precio por m² (estáticas)
  tarifaImpresion: number | null // ancho × alto × precioM2 (estáticas)
  computerVision: boolean // tecnología AdMobilize
  admobilizeId: string | null // ID del dispositivo AdMobilize
  imagenPromocional: string | null // url/nombre de la imagen promocional
  // En los LISTADOS (`/api/estado`) `fotos` llega vacío e `imagenPromocional`
  // nulo: pesaban 1.0 MB por duplicado y solo se ven en la ficha. Esta bandera
  // distingue «no tiene fotos» de «todavía no se han pedido», y es lo que hace
  // que la ficha sepa si merece la pena llamar a `/api/sitios/:id/media`.
  tieneFotos?: boolean
  pendienteVerificacion: boolean // coords default → verificar
  creadoEn: string
}

export type TipoContenido = 'VIDEO' | 'IMAGEN'
export type Comercializacion = 'PROGRAMATICO' | 'TRADICIONAL'
export type CMS = 'BROADSIGN' | 'INVIDIS' | 'DOOHMAIN' | 'OTRO'

// ─── Importación masiva de inventario (Excel/CSV) ───────────────────────────
export type ImportStatus = 'creado' | 'actualizado' | 'error' | 'advertencia'
export type ModoDuplicado = 'ACTUALIZAR' | 'NUEVA_VERSION' // A | B

export interface ImportResultRow {
  codigo_proveedor: string
  status: ImportStatus
  mensaje: string
}
export interface ImportSummary {
  total_filas: number
  creadas: number
  actualizadas: number
  con_advertencias: number
  errores: number
  detalle: ImportResultRow[]
}

export interface Arrendador {
  id: string
  nombre: string
  rfc: string | null
  telefono: string | null
  email: string | null
  // Domicilio. El servidor SIEMPRE lo mandó (`rowToArrendador` lo mapea) pero
  // este tipo no lo declaraba, así que para el navegador no existía: no había
  // forma de pintarlo ni de saber que faltaba. El contrato de arrendamiento lo
  // exige dos veces — ver `lib/contrato-documento.ts`.
  direccion: string | null
  notas: string | null
  creadoEn: string
}

// Predio: el inmueble que se renta. Entidad central del módulo Arrendadores
// (Arrendador → Predio → Contrato → Pantallas). La renta vive en el contrato del
// predio y se atribuye a sus pantallas; N pantallas pueden compartir un predio.
export type EstadoPredio =
  | 'PROSPECTO' | 'EN_NEGOCIACION' | 'DISPONIBLE' | 'OCUPADO'
  | 'SUSPENDIDO' | 'PROBLEMA_LEGAL' | 'FUERA_DE_SERVICIO'

export interface Predio {
  id: string
  arrendadorId: string
  nombre: string
  direccion: string | null
  lat: number | null
  lng: number | null
  tipoUbicacion: string | null
  estado: EstadoPredio
  documentos: unknown[]
  creadoEn: string
}

// Licencia o permiso con vigencia. Mismo anclaje EXCLUYENTE que el contrato y por
// la misma razón física: el permiso ampara una instalación. Si el predio agrupa
// varias pantallas, el permiso es del predio y las cubre a todas; una pantalla
// suelta lleva el suyo. Lo impone el CHECK `licencia_anclaje_ck` en la base.
export type TipoLicencia = 'MUNICIPAL' | 'AMBIENTAL' | 'ESTRUCTURAL' | 'OTRO'

export interface Licencia {
  id: string
  predioId: string | null
  sitioId: string | null
  tipo: TipoLicencia
  folio: string | null
  autoridad: string | null
  fechaExpedicion: string | null
  fechaVencimiento: string // la razón de ser del registro: sin esto no hay alerta
  documentoUrl: string | null
  notas: string | null
  creadoEn: string
}

export interface RazonSocial {
  id: string
  arrendadorId: string
  razonSocial: string
  rfc: string | null
  regimen: string | null
  creadoEn: string
}

// Las razones sociales PROPIAS del owner: con cuál PAGA las rentas, compra los
// activos, tramita licencias o vende. NO es `RazonSocial`, que es la del
// ARRENDADOR —quien me COBRA la renta—. Son dos catálogos distintos, en dos
// pantallas distintas, y ninguno sustituye al otro.
//
// `entidad_id` NO ES UNA FRONTERA DE SEGURIDAD: la única es `tenant_id` con RLS.
export interface EntidadFiscal {
  id: string
  razonSocial: string
  rfc: string | null
  regimen: string | null
  cpFiscal: string | null
  serieFolios: string | null
  // Baja LÓGICA: una entidad retirada sigue aquí para sostener los contratos y
  // comprobantes que la nombran. El shell las recibe TODAS y filtra por esto.
  activo: boolean
  creadoEn?: string | null
  roles: string[]
}

export interface ContratoArrendamiento {
  id: string
  sitioId: string
  // Estos cuatro son null SOLO mientras el contrato está INCOMPLETO; el CHECK
  // `contrato_completo_ck` de la BD exige los cuatro en cualquier otro estatus.
  arrendadorId: string | null
  fechaInicio: string
  fechaFin: string | null
  montoRenta: number | null
  periodicidad: string | null
  montoMensualEquivalente?: number // renta normalizada a mensual (informativo)
  moneda: string
  autoRenovable: boolean
  documentoUrl: string | null
  estatus: EstContrato
  predioId?: string | null // predio (inmueble) al que pertenece el contrato — fuente de la renta
  razonSocialId?: string | null // razón social bajo la que se paga
  // Cuál de MIS razones sociales PAGA esta renta. `null` = «sin asignar», y es
  // legítimo: todas las filas anteriores al 2026-09-17 están así. No confundir
  // con `razonSocialId`, que es la del ARRENDADOR — quien me COBRA.
  entidadId?: string | null
  deposito?: number | null
  motivoCancelacion?: string | null
  // Nombre de la pantalla, denormalizado en `listarContratos` (Finanzas ve los
  // contratos pero no el inventario).
  sitioNombre?: string | null
  creadoEn: string
}

export interface PagoRenta {
  id: string
  contratoId: string
  periodo: string
  monto: number
  fechaPago: string | null
  // Los adjuntos (factura/comprobante) pesan MB y NO viajan en el estado global:
  // aquí solo se sabe si existen. El archivo se pide a
  // /api/pagos-renta/[id]/adjunto/[tipo] cuando se abre (ver urlAdjuntoPago).
  tieneFactura: boolean
  tieneComprobante: boolean
  metodoPago?: string | null
  observaciones?: string | null
  estatus: EstPagoRenta
  // Nombre de la pantalla, denormalizado en `listarPagosRenta`. Finanzas ve los
  // pagos de renta pero NO el inventario ni los contratos, así que sin esto no
  // podría decir de qué pantalla es cada pago.
  sitioNombre?: string | null
  creadoEn: string
}

export interface Incidencia {
  id: string
  sitioId: string
  tipo: TipoIncidencia
  descripcion: string
  fechaInicio: string
  fechaResolucion: string | null
  impactaComercial: boolean
  estatus: EstIncidencia
  fotos: string[]
  reportadoPorUserId: string
  notas: string | null
  creadoEn: string
}

export interface Cliente {
  id: string
  nombre: string
  rfc: string | null
  // Datos fiscales (para facturar). Una identidad fiscal por cliente; varias
  // (N RFC por cliente, estilo SET) queda como mejora futura.
  razonSocial: string | null
  regimenFiscal: string | null
  cpFiscal: string | null
  usoCfdi: string | null
  ivaPct: number              // IVA configurado para el cliente (default 16)
  comisionAgenciaPct: number  // comisión (divisor). Aplica a la AGENCIA (tipo AGENCIA)
  agenciaId: string | null    // agencia asociada al cliente (otro cliente tipo AGENCIA)
  // Negociación con la agencia (solo aplica a clientes tipo AGENCIA):
  tieneNegociacion: boolean   // ¿hay negociación con la agencia? sí/no
  negociacionValidada: boolean // si la hay, ¿está validada? (gate para propuestas)
  negociacionNota: string | null // términos negociados
  tipo: string
  contacto: { nombre?: string; email?: string; telefono?: string }
  activo: boolean
  creadoEn: string
}

export type EstPropuesta = 'BORRADOR' | 'ENVIADA' | 'APROBADA' | 'RECHAZADA'
export interface PropuestaItem {
  id: string
  propuestaId: string
  /** VALLAS-VENTA (26/11) · las vallas que vende; vacía = el sitio entero. Solo viene en la lista. */
  vallaIds?: string[]
  sitioId: string
  fechaInicio: string
  fechaFin: string
  precio: number // tarifa bruta de lista
  aprobado: boolean // aprobación granular (sitio por sitio)
  // ─── CÓMO se contrató en el tiempo (`20260721_propuesta_unidad_spots.sql`) ──
  // `rowToItem` los devuelve desde el 21/07 y el tipo no los declaraba, así que
  // ninguna pantalla podía leerlos sin pelearse con el typecheck: se vendían 50
  // spots y el 50 no se veía en ningún lado.
  unidad: string // mensual | catorcenal | semanal | diaria | spot | hora
  cantidad: number // nº de unidades contratadas. Es lo que MULTIPLICA la tarifa.
  tarifaUnitaria: number // precio de UNA unidad (snapshot de sitio_modalidades)
  // ⚠️ NO es `cantidad`: cuántas veces al día se muestra la pieza. Es
  // PROGRAMACIÓN, no precio. Fundirlos fue DATA-02 (auditoría del 26/08).
  spotsPorDia: number | null
  // ─── REJILLA-01 · qué FRANJA se contrató (ADR 0039, Fase 1) ────────────────
  // `null` en todo lo vendido hasta el 2026-09-28 y en toda venta que no use
  // franja — que es el caso normal, no una laguna.
  //
  // ⚠️ La franja NO viaja al CMS: el SDK de DOOHmain no acepta `--hora` ni
  // `--dias` (`doohmain_sdk/__main__.py:66-75`). Es un compromiso COMERCIAL que
  // alguien programa a mano. Toda pantalla que enseñe estos campos tiene que
  // enseñar también `<AvisoFranjaCMS />`.
  franjaId?: string | null
  // El nombre y el horario solo vienen de las lecturas que hacen el join
  // (`listarPropuestas`, el congelado del snapshot). Donde no vengan quedan en
  // `null` y la pantalla enseña el identificador, en vez de inventar una
  // etiqueta que podría no ser la que se vendió.
  franjaNombre?: string | null
  franjaHorario?: string | null
  // ─── VOL-01 · qué descuento por VOLUMEN le tocó (ADR 0039, Fase 2) ────────
  // 0 en todo lo vendido hasta el 2026-09-28 y en toda venta sin escala. El
  // `precio` de la línea sigue siendo el de LISTA: el volumen se aplica sobre
  // el bruto de la propuesta, no dentro del importe del renglón.
  descuentoVolumenPct?: number
  // El umbral que lo ganó («a partir de 50»). Va aparte del porcentaje porque
  // un 10 % sin decir de dónde salió no se puede auditar.
  volumenDesde?: number | null
  // ─── PAQ-01 · qué parte del PAQUETE le tocó (ADR 0039, Fase 4) ───────────
  // `null` en toda venta sin paquete, que es el caso normal. Con paquete, el
  // `precio` de arriba sigue siendo el de LISTA y ESTE es el importe del que
  // sale el neto de la línea: la suma de las partes es el precio del paquete,
  // al peso. Sin él, la pantalla enseñaría renglones de lista junto a un total
  // que no los suma.
  parteDelPaquete?: number | null
  // ─── PRECIO-01 · la TARIFA CALCULADA y quién se apartó de ella (2026-10-01) ─
  // INTERNOS: no viajan a la liga pública, que arma su objeto campo por campo.
  // `tarifaCalculada` null = línea anterior al 2026-10-01, o pantalla sin tarifa
  // a la que un gerente le puso precio. `precioAjustadoPor` null = el precio ES
  // la tarifa (o línea anterior): no hay nada que atribuir.
  tarifaCalculada?: number | null
  precioAjustadoPor?: string | null
  precioAjustadoPorNombre?: string | null
  // ─── ADR 0042 · la CALCULADORA DE SPOTS (2026-10-01) ──────────────────────
  // INTERNOS como los de arriba. `espaciosComprados` null = la línea no usó la
  // calculadora (todo lo anterior, y toda pantalla fija u otra unidad). Con
  // ella, `cantidad` = spots/día × días y `spotsPorDia` = esos spots/día.
  espaciosComprados?: number | null
  horasDia?: number | null
  roadblock?: boolean
  primaRoadblockPct?: number | null
}

/**
 * PAQ-01 · el PAQUETE CERRADO aplicado a una propuesta (ADR 0039, Fase 4).
 *
 * Congelado desde que se aplicó: cambiar, desactivar o borrar el paquete del
 * catálogo no mueve nada de aquí.
 */
export interface PaqueteDePropuesta {
  nombre: string
  /** El precio del CONJUNTO. SUSTITUYE la suma de las listas, no la descuenta. */
  precio: number
  /** Regla 2 del ADR 0039: nace apagada. Con `false`, el cupón no descuenta. */
  admiteCodigo: boolean
  aplicadoEn: string | null
  /** Las pantallas que lo formaban EL DÍA en que se aplicó. */
  composicion: string[] | null
  /** El reparto de HOY: qué le toca a cada línea. Σ partes === `precio`. */
  sitios: { sitioId: string; parte: number }[]
  /** «El precio es cerrado…». Va también dentro del snapshot congelado. */
  aviso: string
  /**
   * La frase que avisa de que la propuesta ya no tiene las pantallas con las
   * que se cotizó. `null` mientras cuadre. **El precio NO baja**: el reparto se
   * recalcula entre las que quedan y esto lo dice con todas las letras.
   */
  avisoComposicion: string | null
}
export interface Propuesta {
  id: string
  folio: string
  tokenPublico: string | null
  clienteId: string | null
  agenciaId: string | null // agencia con la que se arma la propuesta (cliente AGENCIA)
  nombre: string
  fecha: string
  estatus: EstPropuesta
  comisionPct: number // comisión de agencia → divisor
  descuentoPct: number // descuento comercial sobre la tarifa de lista (≠ comisión)
  version: number // versión de la propuesta (sube en cada renegociación)
  notas: string | null
  // PROP-MARCA (20/11) · la marca que se anuncia; null = cuenta el cliente
  // (competencia de marcas de Vallas). Opcional: la liga pública no la manda.
  marca?: string | null
  creadoEn: string
  // DASH-REF (26/10) · opcionales: la liga pública no los manda. `null` en las
  // aprobadas antes del 09/10, cuando la fecha no se guardaba.
  aprobadaEn?: string | null
  rechazadaEn?: string | null
  vendedorId?: string | null
  // P19 (29/10) · el nombre del vendedor congelado al crear: sobrevive al
  // borrado del usuario.
  vendedorNombre?: string | null
  // ADR 0051 · la oportunidad del CRM a la que responde (opcional).
  oportunidadId?: string | null
  // BONIFICACION (26/11) · la campaña pagada a la que bonifica; null = venta.
  bonificaCampanaId?: string | null
  // PROP-COMPLETA (29/10) · términos de ESTA propuesta (copiados de la
  // plantilla al crear) y su vigencia. `vigenteHasta` se pone al enviar; null =
  // sin vigencia (todo lo enviado antes del 29/10). `vencida` lo calcula el
  // servidor con `lib/propuesta-vigencia.ts`.
  condiciones?: string | null
  // CAMBIO-ARTE (01/12) · cambios de arte incluidos y qué cuesta uno adicional (texto).
  cambiosArteIncluidos?: number | null
  cambioArteAdicional?: string | null
  vigenteHasta?: string | null
  vencida?: boolean
  items: PropuestaItem[]
  // Calculados con el método del divisor (server-side):
  bruto: number         // Σ precio de los items (tarifa de lista)
  // VOL-01 (ADR 0039, Fase 2) · el escalón de VOLUMEN, que va ANTES del
  // comercial. `bruto` NO cambia de significado: sigue siendo la lista. Con la
  // escala vacía estos dos son 0 y todo lo de abajo da lo mismo que antes.
  descuentoVolumenPct: number    // el ponderado de la propuesta entera
  descuentoVolumenMonto: number  // Σ redondeado línea a línea
  // PAQ-01 (ADR 0039, Fase 4) · el PAQUETE CERRADO, y es la capa RARA: las
  // otras tres modifican un precio ya resuelto; ésta lo SUSTITUYE.
  //
  // Con paquete, `brutoConVolumen` deja de salir de las líneas y ES el precio
  // del conjunto, y el volumen NO se aplica encima (su precio ya lo lleva
  // dentro). `bruto` NO cambia de significado: sigue siendo la suma de las
  // listas, para que el documento pueda enseñar las dos cifras.
  //
  // `null` en toda venta sin paquete, y entonces todo lo de abajo da el mismo
  // número que antes de esta fase, dígito por dígito.
  paquete: PaqueteDePropuesta | null
  brutoConVolumen: number        // bruto − descuentoVolumenMonto, o el precio del paquete
  descuentoMonto: number // brutoConVolumen × descuento/100 (se COMPONE, no se suma)
  // COD-01 (ADR 0039, Fase 3) · el CÓDIGO PROMOCIONAL, que va DESPUÉS del
  // comercial y ANTES de la comisión. Sin cupón, `codigoTexto` es null,
  // `codigoDescuentoPct` es 0 y `base === baseComercial`: todo lo de abajo da
  // el mismo número que antes de esta fase.
  //
  // Va el TEXTO además del porcentaje porque un «20 %» sin decir de qué código
  // salió no se puede auditar. Los dos están CONGELADOS desde el canje: borrar
  // o cambiar el cupón mañana no los mueve.
  codigoTexto: string | null
  codigoDescuentoPct: number
  codigoDescuentoMonto: number
  // COD-03 · el estado del cupón: `null` sin cupón, PENDIENTE mientras nadie
  // con `comercial.aprobar` lo apruebe (el CLIENTE no lo ve), APROBADO después.
  // Los importes de arriba lo cuentan IGUAL en los dos estados: por dentro un
  // cupón pendiente sigue siendo lo que se está ofreciendo. Opcionales porque
  // la liga pública no los manda nunca.
  codigoEstado?: 'PENDIENTE' | 'APROBADO' | null
  codigoAprobadoPor?: string | null
  codigoAprobadoEn?: string | null
  baseComercial: number // brutoConVolumen − descuento, ANTES del código
  base: number          // baseComercial − código (base de cálculo)
  divisor: number       // 1 − comisión/100
  neto: number          // base × divisor (lo que recibe el medio)
  iva: number           // base × ivaPct
  ivaPct?: number       // la tasa del cliente (clientes.iva_pct), o 16
  total: number         // base + iva (lo que paga el cliente)
  // Aprobación granular (sitio por sitio): presupuesto sobre lo aprobado.
  itemsAprobados: number
  brutoAprobado: number
  descuentoVolumenMontoAprobado: number
  codigoDescuentoMontoAprobado: number
  baseAprobado: number
  netoAprobado: number
  ivaAprobado: number
  totalAprobado: number
}

export type EstOdc = 'PENDIENTE' | 'RECIBIDA' | 'CANCELADA'
export interface OrdenCompra {
  id: string
  folio: string
  numeroOc: string | null
  campanaId: string
  monto: number
  fecha: string
  estatus: EstOdc
  documentoUrl: string | null
  notas: string | null
  creadoEn: string
}

export interface Campana {
  id: string
  folio: string
  nombre: string
  clienteId: string
  propuestaId: string | null // propuesta de la que se derivó (null si es manual)
  agencia: string | null
  marca: string | null
  tipoCampana: TipoCampana
  fechaInicio: string
  fechaFin: string
  presupuestoBruto: number | null
  presupuestoNeto: number | null
  moneda: string
  estadoComercial: EstComercialCampana
  // Validación de publicación: la campaña se envía al dominio/CMS y un revisor
  // verifica los anuncios antes de salir al aire. Al aprobar → estado ACTIVA.
  enviadaDominio: boolean
  enviadaDominioEn: string | null
  validacionEstatus: EstValidacionPublicacion
  validacionMotivo: string | null
  validacionPor: string | null
  validacionEn: string | null
  // Las tres banderas del CANDADO de facturación (todas existen en Prisma):
  ocRecibida: boolean
  fotosComprobatorias: boolean
  reportePublicacion: boolean
  ocUrl: string | null
  contratoUrl: string | null // contrato firmado del cliente (opcional, expediente de facturación)
  reportePublicacionUrl: string | null
  portalToken: string | null
  portalActivo: boolean
  notas: string | null
  creadoEn: string
}

export interface Creatividad {
  id: string
  campanaId: string
  nombre: string
  // Desde el 06/08 esto es una URL DE VERDAD (`/api/creativos/<id>/arte/`) y no
  // el arte incrustado: mandarlo dentro del payload cargaba ~3 MB de imágenes
  // en cada apertura de pantalla. El portal público sigue mandando el data URL.
  archivoUrl: string | null
  codigo: string | null // creativo como código (HTML/UTF) en vez de imagen
  // Si el arte es una imagen (suelta, o envuelta en el HTML que genera
  // `imagenAHtml`). La miniatura lo necesita para elegir entre <img> e <iframe>,
  // y antes lo deducía mirando el contenido — que ya no viaja. Opcional porque
  // el portal público no lo manda: ahí el arte sigue viniendo entero.
  esImagen?: boolean
  formato: string | null
  resolucion: string | null
  estatusValidacion: EstValidacionCreatividad
  rechazadoMotivo: string | null
  // Retirado del sistema pero su arte SIGUE en DOOHmain (la API no permite
  // quitarlo). null = activo. Marca el estado honesto de "pendiente en DOOHmain".
  retiradoEn: string | null
  creadoEn: string
  // CREA-ORIGEN (20/11): quién lo subió, guardado al crearlo. null = anterior
  // al 20/11, «Origen desconocido». Opcionales porque el portal público no los
  // manda (al cliente no se le enseña quién del equipo subió qué).
  origen?: 'CLIENTE' | 'INTERNO' | null
  subidoPorNombre?: string | null
}

export interface ChecklistItem {
  label: string
  hecho: boolean
}

export interface OrdenTrabajo {
  id: string
  folio: string
  tipo: TipoOT
  sitioId: string | null
  descripcion: string
  instrucciones: string | null
  checklist: ChecklistItem[]
  prioridad: Prioridad
  asignadoAUserId: string | null
  supervisorUserId: string | null
  fechaProgramada: string | null
  fechaInicio: string | null
  fechaCompletada: string | null
  campanaId: string | null
  estatus: EstOT
  requiereRevision: boolean
  notas: string | null
  creadoEn: string
  /**
   * OT-COSTO-01 · lo que de VERDAD costó esta visita, capturado a mano.
   *
   * SUSTITUYE la tarifa por tipo de `config_negocio.costos_ot` en el reporte de
   * rentabilidad: las dos miden el costo de la orden entera, así que sumarlas
   * cobraría dos veces la misma visita.
   *
   * `null` = nadie lo ha capturado, y entonces vale la estimación por tipo.
   * **No es 0**: un 0 es un costo real y válido. Se captura por
   * `PATCH /api/ot/:id/costo`, que pasa por el candado de cambios.
   */
  costoReal: number | null
}

export interface EvidenciaOT {
  id: string
  otId: string
  fotoUrl: string
  fotoKey?: string | null // key en Spaces si la imagen se subió a storage
  formato: string
  lat: number | null
  lng: number | null
  precision: number | null
  tipo: string
  uploadedBy: string
  tomadaEn: string // fecha de creación de la imagen (EXIF / archivo)
  timestamp: string // fecha de subida
}

// Metadata de una imagen cargada en el uploader mock: URL + dos fechas.
export interface FotoMeta {
  url: string
  tomadaEn: string // creación de la imagen (EXIF DateTimeOriginal / lastModified)
  subidaEn: string // momento de la carga
}

// ─── Modelos [DEMO — no existen en Prisma todavía] ──────────────────────────

// Generaliza CampaignLine de Prisma (sitio↔campaña + fechas + precio) con un
// estatus tentativa/confirmada que la demo muta en vivo (Acto 3).
export interface Reserva {
  id: string
  campanaId: string
  sitioId: string
  fechaInicio: string
  fechaFin: string
  precio: number
  tipoVenta: TipoVenta
  estatus: EstReserva
  spotsReservados: number | null // spots reservados (DOOH); null en estáticas
  // ─── CÓMO se contrató, heredado de la propuesta ────────────────────────────
  unidad: string // mensual | catorcenal | semanal | diaria | spot | hora
  cantidad: number // nº de unidades contratadas. Es lo que MULTIPLICA la tarifa.
  tarifaUnitaria: number | null // precio de UNA unidad; null = no se capturó
  // ⚠️ NO es `cantidad` ni `spotsReservados`. `cantidad` es el precio (los 50
  // spots vendidos), `spotsReservados` son los SLOTS que la reserva retiene, y
  // esto es cuántas veces al día se muestra la pieza. Los tres son distintos, y
  // mezclar los dos últimos fue DATA-02.
  spotsPorDia: number | null
  expiraEn: string | null // TTL: fecha en que una TENTATIVA caduca sola (null = no caduca)
  creativos: SpotCreativo[] // creativos exhibidos en este spot + cuántas veces cada uno
  creadoEn: string
}

// Un creativo asignado a un spot reservado y cuántas veces se reproduce ahí.
export interface SpotCreativo {
  creatividadId: string
  veces: number
}

// No hay modelo de impresión física en Prisma (TrafficOrder es digital).
export interface OrdenImpresion {
  id: string
  folio: string
  campanaId: string
  sitioId: string
  material: string
  alto: number
  ancho: number
  estatus: EstOrdenImpresion
  proveedor: string | null
  pruebaColorUrl: string | null      // prueba de color (probatorio)
  pruebaColorAprobada: boolean
  creadoEn: string
  // FLUJO-CREA (20/11) · fecha requerida; manda sobre el inicio en la cola.
  fechaEspecial?: string | null
  // VALLAS-ENCUADRE (01/12) · qué pedazo de la imagen va en cada valla.
  encuadreVallas?: import('@/lib/vallas/encuadre').EncuadreVallas
  // IMP-CREA (17/11) · lo que Imprenta necesita sin depender de Comercial
  // (`listarOrdenesImpresion`). Opcionales: la demo en memoria no los trae y
  // la pantalla cae a `useCampanas`/`useSitios`/`useCreatividades`.
  campanaNombre?: string | null
  tipoCampana?: TipoCampana | null
  campanaInicio?: string | null
  campanaFin?: string | null
  sitioNombre?: string | null
  sitioAncho?: number | null
  sitioAlto?: number | null
  creativos?: CreativoDeImpresion[]
  // IMP-REQ (18/11) · la imprenta que imprime la orden y sus requisitos.
  imprentaId?: string | null
  imprentaNombre?: string | null
  imprentaRequisitos?: RequisitosParciales | null
  // VALLAS-VENTA (26/11) · en un sitio de vallas, las piezas a imprimir.
  vallas?: import('@/lib/vallas/impresion').PiezaImpresion[]
}

// El arte de la campaña de una orden de impresión, sin la fuente (la sirve
// `/api/creativos/<id>/arte/`).
export interface CreativoDeImpresion {
  id: string
  nombre: string
  archivoUrl: string | null
  esImagen?: boolean
  formato: string | null
  resolucion: string | null
  estatusValidacion: EstValidacionCreatividad
}

// No hay modelo de facturación en Prisma.
export interface Factura {
  id: string
  folio: string
  campanaId: string
  clienteId: string
  subtotal: number // neto sin IGV
  igv: number // IGV/IVA
  monto: number // total = subtotal + igv
  moneda: string
  fechaEmision: string
  estatus: EstFactura
  // Datos fiscales (snapshot al emitir) + folio fiscal simulado (CFDI/UUID)
  serie: string | null
  folioFiscal: string | null
  rfc: string | null
  razonSocial: string | null
  usoCfdi: string | null
  // Cuál de MIS razones sociales EMITE el comprobante. `razonSocial` (arriba) es
  // la del CLIENTE; ésta es la mía. `null` = «sin asignar», y se pinta.
  entidadEmisoraId?: string | null
  creadoEn: string
}

// No hay modelo de cobranza en Prisma.
export interface Cobranza {
  id: string
  facturaId: string
  plazoDias: 60 | 90 | 120
  fechaVencimiento: string
  estatus: EstCobranza
  montoPagado: number
  recordatorioEn: string | null // último recordatorio de cobro enviado (null = ninguno)
  recordatoriosEnviados: number // cuántos recordatorios se han enviado
  creadoEn: string
  // Cobro en parcialidades: `numero` de N y el importe DE ESTA cuota. Null en
  // las tres = cobro único (histórico), y entonces el importe es el de la
  // factura. Ver docs/diseno-cobro-en-parcialidades.md.
  numero?: number | null
  totalCuotas?: number | null
  monto?: number | null
}

// ─── Estado raíz del store ──────────────────────────────────────────────────

// Bitácora de acciones: cada proceso registra quién y cuándo (punto 2 de la
// reunión). Se alimenta desde las mutaciones del adapter y del store.
export interface AccionLog {
  id: string
  accion: string // etiqueta legible: "Confirmó reserva", "Cerró OT"…
  entidad: string // sobre qué: "Telco Andina", "OT-2026-0142"…
  usuarioId: string | null
  usuarioNombre: string
  timestamp: string
}

// Configuración del negocio (Administración → mock editable).
export interface ConfigNegocio {
  nombreTenant: string
  razonSocial: string | null      // razón social fiscal (encabezado del dashboard)
  // Cuál de «Razones sociales» es la de la empresa. `razonSocial` y `rfc` se
  // leen de esa entidad (20261012_razon_social_principal.sql); se cambia
  // eligiendo otra, nunca escribiendo el nombre.
  entidadPrincipalId: string | null
  nombreComercial: string | null  // nombre comercial / marca (encabezado del dashboard)
  // Datos fiscales de la empresa (parte ARRENDATARIA). Viven en `tenants`, no en
  // `config_negocio`: son POR organización. Solo los devuelve /api/config (panel
  // de Administración); /api/estado los deja en null porque ninguna pantalla del
  // shell los necesita y no hay razón para repartirlos a todos los roles.
  rfc: string | null
  domicilioFiscal: string | null
  representanteLegal: string | null
  datosConstitucion: string | null  // escritura / notaría / fecha de constitución
  moneda: string
  plazosCobranza: number[]
  // Ajustes del negocio (multi-tenant):
  logoUrl: string | null        // logo de la empresa (data URL o ruta)
  // Correo de la organización para los avisos de OPERACIÓN (contratos y lo que
  // venga). Viaja como Reply-To: el From es el buzón verificado de la
  // plataforma, porque el proveedor de envío verifica DOMINIOS por DNS y los de
  // los clientes no los controlamos. null = sin configurar.
  emailRemitente: string | null
  ivaTasas: number[]            // IVA(s) con los que trabaja (uno o varios)
  loopSeg: number               // tamaño del loop digital, en segundos
  spotSeg: number               // duración de cada spot, en segundos
  // ADR 0008: cupo de clientes por defecto para las pantallas sin uno propio.
  // null = sin límite; la regla se enciende capturando un número.
  maxClientesPantalla: number | null
  // TOPE-01: descuento comercial máximo que esta organización autoriza en una
  // propuesta, en por ciento. 100 = sin tope, que es como nace. Lo reparte
  // /api/estado a TODOS los roles a propósito: quien vende necesita saber su
  // techo para que el formulario lo diga antes de mandar, no después.
  topeDescuentoPct: number
  // PROP-COMPLETA (29/10) · plantilla de condiciones que se copia a cada
  // propuesta nueva, y días de vigencia que se le dan al enviarla (30).
  condicionesPropuesta?: string | null
  vigenciaPropuestaDias?: number
  // Costo de mano de obra por TIPO de orden de trabajo. Objeto VACÍO = esta
  // organización no ha configurado ninguno, y entonces manda el respaldo de
  // `lib/costos-ot.ts`. Un tipo ausente cae al respaldo, nunca a 0.
  //
  // Sí viaja en /api/estado, al contrario que los datos fiscales: el margen que
  // ESTE importe produce (`costoOperacionMes`) ya se pinta en el dashboard, así
  // que esconder el importe y enseñar su resultado no protegería nada — y
  // dejaría al navegador calculando el costo con una tabla distinta a la del
  // servidor, que es la divergencia que se está cerrando.
  costosOt?: Partial<Record<TipoOT, number>>
  // IMP-REQ (18/11) · requisitos de arte por omisión de la empresa (saneados;
  // {} = mandan las constantes). Las imprentas pueden pisarlos.
  requisitosImpresion?: RequisitosParciales
}

export interface Notificacion {
  id: string
  tipo: string
  nivel: 'info' | 'ok' | 'warn'
  titulo: string
  detalle: string | null
  link: string | null
  leida: boolean
  creadoEn: string
}

export interface DemoState {
  usuarios: UsuarioDemo[]
  configNegocio: ConfigNegocio
  // Catálogo de red: todas las pantallas de la plataforma (propias + ajenas,
  // estas últimas sin costos internos). Solo lectura para las que no son propias.
  sitiosRed: Sitio[]
  sitios: Sitio[]
  arrendadores: Arrendador[]
  predios: Predio[]
  razonesSociales: RazonSocial[]
  // Las del OWNER, no las del arrendador. Llegan con las dadas de baja
  // incluidas: el shell tiene que poder pintar el nombre de la sociedad que
  // emitió un comprobante aunque se haya retirado despues.
  entidadesFiscales: EntidadFiscal[]
  licencias: Licencia[]
  contratos: ContratoArrendamiento[]
  pagosRenta: PagoRenta[]
  incidencias: Incidencia[]
  clientes: Cliente[]
  propuestas: Propuesta[]
  ordenesCompra: OrdenCompra[]
  campanas: Campana[]
  creatividades: Creatividad[]
  reservas: Reserva[]
  ordenesTrabajo: OrdenTrabajo[]
  evidencias: EvidenciaOT[]
  ordenesImpresion: OrdenImpresion[]
  facturas: Factura[]
  cobranzas: Cobranza[]
  acciones: AccionLog[]
  notificaciones: Notificacion[]
}
