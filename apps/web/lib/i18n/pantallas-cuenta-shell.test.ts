import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { huellasDeFormatoEspanol } from './guardias-ingles'
import { huellasEnItaliano } from './guardias-italiano'
import { huellasEnPortugues } from './guardias-portugues'
import { culpablesEnItaliano } from '../test/barrido-italiano'
import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { ProveedorIdioma } from './contexto'
import type { Idioma } from './idiomas'

// ============================================================================
//  I18N · LOTE «ADMINISTRACION, CUENTA Y SHELL» — LA MITAD «CUENTA» Y «SHELL».
// ----------------------------------------------------------------------------
//  El mismo patron que `pantallas-comercial.test.ts`: se monta el componente
//  REAL dentro del proveedor, se rinde con `renderToStaticMarkup` y se mira el
//  texto en los dos sentidos:
//
//    (a) en ESPANOL sale el texto de siempre, letra por letra;
//    (b) en INGLES no queda ninguna frase espanola y sale la inglesa.
//
//  Pantallas: codigos de recuperacion, restablecer / elegir la contrasena
//  (`/recuperar/[token]`), la bienvenida y su cuestionario, el portal del
//  cliente (`/portal/[token]`), la propuesta publica (`/p/[id]`), el 404, la
//  pagina de error global, el `_error` del Pages Router, la barra superior, el
//  candado de cambios, la campanita, la banda de la licencia, las novedades de
//  la version, el error de carga del shell, y las piezas compartidas que nadie
//  habia traducido (`ConfirmDialog`, `FotoUploaderMock`, `PipelineView`,
//  `ModuloPlaceholder`, `disponibilidadInventario`).
//
//  ─── POR QUE SE FUERZA `useState` ──────────────────────────────────────────
//  Sin jsdom no hay clics ni efectos: lo que sale tras un clic o tras un
//  `fetch` se pinta arrancando el estado en ese valor. La cola se consume en
//  orden de render; un `forzar(esX, valorIgual)` es un «dejalo como esta» que
//  sirve para saltar un estado.
//
//  ─── EL ESPANOL IDENTICO ───────────────────────────────────────────────────
//  Con `I18N_VOLCAR=<carpeta>` se escribe el HTML ESPANOL de cada estado. Se
//  volco ANTES de tocar los componentes y DESPUES, y `diff -rq` salio vacio.
// ============================================================================

const forzado = vi.hoisted(() => ({
  cola: [] as Array<{ si: (inicial: unknown) => boolean; valor: unknown }>,
}))

vi.mock('react', async (importOriginal) => {
  const real = await importOriginal<typeof import('react')>()
  function useState(inicial?: unknown) {
    const cabeza = forzado.cola[0]
    const valorInicial = typeof inicial === 'function' ? undefined : inicial
    if (cabeza && cabeza.si(valorInicial)) {
      forzado.cola.shift()
      return real.useState(cabeza.valor)
    }
    return real.useState(inicial)
  }
  return { ...real, default: { ...real, useState }, useState }
})

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/inicio',
}))

// El idioma de un Server Component sale de `idiomaDeLaPeticion()`: aqui entra
// por la cookie, como en el piloto.
const cabeceras = vi.hoisted(() => ({ cookie: null as string | null }))
vi.mock('next/headers', () => ({
  cookies: () => ({
    get: (n: string) => (n === 'spaces_idioma' && cabeceras.cookie ? { value: cabeceras.cookie } : undefined),
  }),
  headers: () => ({ get: () => null }),
}))

vi.mock('next/font/local', () => ({
  default: (o: { variable: string }) => ({ variable: o.variable }),
}))
vi.mock('@/lib/server/moneda-instancia', () => ({ monedaDeLaInstancia: async () => 'MXN' }))
vi.mock('@/lib/server/idioma-instancia', () => ({ idiomaDeLaInstancia: async () => 'es' }))

// Los cuadros reales van por portales de Radix, que en el servidor no pintan.
vi.mock('@/components/demo/ui/Modal', () => ({
  Modal: (p: { open: boolean; title: string; subtitle?: string; children: unknown; footer?: unknown }) =>
    p.open
      ? createElement(
          'div',
          null,
          createElement('h2', null, p.title),
          p.subtitle ? createElement('p', null, p.subtitle) : null,
          p.children as never,
          p.footer as never,
        )
      : null,
}))
// Los menus desplegables de la barra superior, abiertos y en linea.
vi.mock('@radix-ui/react-dropdown-menu', () => {
  const pasa = (p: { children?: unknown }) => createElement('div', null, p.children as never)
  // Label, RadioGroup, RadioItem e ItemIndicator: el selector de idioma del
  // menu de la cuenta (`IdiomaMenu`, 06/11).
  return {
    Root: pasa, Trigger: pasa, Portal: pasa, Content: pasa, Item: pasa,
    Label: pasa, RadioGroup: pasa, RadioItem: pasa, ItemIndicator: pasa,
  }
})
vi.mock('@/components/demo/MapView', () => ({ MapView: () => createElement('div', null, '[mapa]') }))

const datos = vi.hoisted(() => ({
  sesion: null as unknown,
  notificaciones: [] as unknown[],
  campanas: [] as unknown[],
  reservas: [] as unknown[],
  sitios: [] as unknown[],
  pipeline: undefined as unknown,
}))
vi.mock('@/components/demo/shell/SesionContext', () => ({
  useSesionCtx: () => ({ sesion: datos.sesion, refrescar: async () => {} }),
  usePuede: () => true,
}))
vi.mock('@/lib/data/client', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/data/client')>()
  return {
    ...real,
    useNotificaciones: () => datos.notificaciones,
    useCampanas: () => datos.campanas,
    useReservas: () => datos.reservas,
    useSitios: () => datos.sitios,
    useOrdenesTrabajo: () => [],
    useEvidencias: () => [],
    usePipeline: () => datos.pipeline,
  }
})

beforeEach(() => {
  process.env.IDIOMA_INGLES = '1'
  forzado.cola = []
  cabeceras.cookie = null
  datos.sesion = { usuario: { id: 'u1', nombre: 'Ana López', rol: 'DUENO', cargo: null, email: 'ana@medios.mx' } }
  datos.notificaciones = []
  datos.campanas = []
  datos.reservas = []
  datos.sitios = []
  datos.pipeline = undefined
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-02T12:00:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function pintar(idioma: Idioma, el: ReactElement): string {
  return renderToStaticMarkup(createElement(ProveedorIdioma, { idioma, puedeElegir: true }, el))
}

function texto(html: string): string {
  return html
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

const forzar = (si: (v: unknown) => boolean, valor: unknown) => forzado.cola.push({ si, valor })
const esFalse = (v: unknown) => v === false
const esTrue = (v: unknown) => v === true
const esNull = (v: unknown) => v === null
const esCero = (v: unknown) => v === 0
const esUndef = (v: unknown) => v === undefined
const es = (x: unknown) => (v: unknown) => v === x

type Pantalla = {
  nombre: string
  pintar: (idioma: Idioma) => Promise<string>
  espanol: string[]
  ingles: string[]
}

// ─── Datos de prueba ────────────────────────────────────────────────────────
const PIPELINE = {
  etapa: 'confirmada',
  index: 1,
  pasos: [
    { key: 'reservada', label: 'Reservada', fecha: '01/11', iso: '2026-11-01T12:00:00' },
    { key: 'confirmada', label: 'Confirmada', fecha: '02/11', iso: '2026-11-02T12:00:00' },
    { key: 'publicada', label: 'Publicada' },
  ],
}
const CAMPANA = {
  id: 'c1', nombre: 'Verano Refrescos', portalToken: 'tok', portalActivo: true,
  fechaInicio: '2026-11-01', fechaFin: '2026-11-30',
}
const SITIO = { id: 's1', nombre: 'Pantalla Reforma', tipoMedio: 'PANTALLA_DIGITAL', alcaldia: 'Cuauhtémoc', ciudad: 'CDMX' }

const PUB = {
  orgNombre: 'Medios SA', orgLogoUrl: null, folio: 'P-0042', nombre: 'Propuesta Verano', estatus: 'ENVIADA',
  aceptadoEn: null, aceptadoPor: null, version: 1, clienteNombre: null, agenciaNombre: null,
  comisionPct: 15, descuentoPct: 5, descuentoMonto: 100, descuentoVolumenMonto: 50, descuentoVolumenPct: 2.5,
  codigoTexto: 'VERANO20', codigoDescuentoMonto: 40, codigoDescuentoPct: 20,
  paquete: { nombre: 'Combo', precio: 5000, admiteCodigo: true, aplicadoEn: null, composicion: null, sitios: [], aviso: 'aviso del servidor' },
  divisor: 0.85, bruto: 6000, base: 5000, neto: 4250, iva: 800, total: 5800, itemsAprobados: 2,
  vigenteHasta: '2026-12-01', vencida: false, condiciones: 'Net 30.',
  items: [
    { sitioNombre: 'Pantalla Reforma', alcaldia: 'Cuauhtémoc', ciudad: 'CDMX', estado: null, tipoMedio: 'PANTALLA_DIGITAL',
      lat: 19.4, lng: -99.1, direccion: 'Reforma 1', fechaInicio: '2026-11-01', fechaFin: '2026-11-30', precio: 1000,
      aprobado: true, franjaId: 'f1', franjaNombre: 'Prime', franjaHorario: '06:00–10:00' },
    { sitioNombre: 'Muro', alcaldia: null, ciudad: null, estado: null, tipoMedio: null, lat: null, lng: null,
      direccion: null, fechaInicio: '2026-11-01', fechaFin: '2026-11-30', precio: 5000, aprobado: true },
  ],
}


// SEGUIMIENTO (17/11) · la liga ya es campaña. Fechas en 2099 a proposito: el
// componente compara contra el reloj real para el aviso de retraso, y con el
// arranque tan lejos ese aviso no sale nunca (leccion de `ocupacion-idioma`).
const PASOS_SEG = (material: string, resto: Record<string, string> = {}) =>
  (['aceptada', 'confirmada', 'material', 'instalacion', 'al_aire', 'finalizada'] as const).map((clave) => ({
    clave,
    estado: clave === 'aceptada' || clave === 'confirmada' ? 'hecho' : clave === 'material' ? material : resto[clave] ?? 'pendiente',
    fecha: clave === 'aceptada' ? '2026-11-02T10:00:00Z' : clave === 'confirmada' ? '2026-11-03T10:00:00Z' : null,
  }))
const SEG_BASE = {
  folio: 'C-0123',
  nombre: 'Verano Refrescos',
  fechaInicio: '2099-12-01',
  fechaFin: '2099-12-31',
  cancelada: false,
  creativos: [] as unknown[],
  imprenta: [] as unknown[],
  imprentaListas: 0,
  proveedores: [] as string[],
}
// Lo NORMAL: la imprenta llega sin nombre (`proveedor: null`), porque el
// dueno la oculta por omision. Las mas atrasadas van primero.
const SEG_OOH = {
  ...SEG_BASE,
  tipo: 'OOH',
  pasoActual: 'material',
  mensaje: 'material.imprenta',
  pasos: PASOS_SEG('actual'),
  imprenta: [
    { folio: 'IMP-77', sitioNombre: 'Pantalla Reforma', proveedor: null, material: 'PVC 13 oz', alto: 7.2, ancho: 12.9, estatus: 'IMPRESO', pruebaColorAprobada: true, actualizadoEn: null, avance: 0.8 },
    { folio: 'IMP-78', sitioNombre: null, proveedor: null, material: null, alto: null, ancho: null, estatus: 'EN_PRODUCCION', pruebaColorAprobada: false, actualizadoEn: null, avance: 0.6 },
  ],
  imprentaListas: 1,
}
const SEG_DOOH_RECHAZO = {
  ...SEG_BASE,
  tipo: 'DOOH',
  pasoActual: 'material',
  mensaje: 'material.rechazado',
  pasos: PASOS_SEG('alerta'),
  creativos: [{ nombre: 'spot_30s.mp4', formato: 'MP4', resolucion: '1920x1080', estatus: 'RECHAZADA', creadoEn: null }],
}
// Corriendo: «al aire» es el paso actual y «terminada» pendiente; el servidor
// manda `mensaje: 'al_aire'` y el banner NO debe decir «terminó».
const SEG_HIBRIDA_AL_AIRE = {
  ...SEG_BASE,
  tipo: 'HIBRIDA',
  pasoActual: 'al_aire',
  mensaje: 'al_aire',
  pasos: PASOS_SEG('hecho', { instalacion: 'hecho', al_aire: 'actual', finalizada: 'pendiente' }),
}
// ENVIO-CLIENTE (18/11) · la liga con «Envía tu creativo»: dos sitios para
// elegir, un envío rechazado con su motivo y otro en revisión.
const SEG_SUBIR = {
  ...SEG_BASE,
  tipo: 'OOH',
  pasoActual: 'material',
  mensaje: 'material.esperando-arte',
  pasos: PASOS_SEG('actual'),
  puedeSubirCreativo: true,
  pantallas: [
    { id: 's1', nombre: 'Pantalla Reforma', tipoMedio: 'ESPECTACULAR', ancho: 12.9, alto: 7.2, resolucionPx: null },
    { id: 's2', nombre: 'Muro Insurgentes', tipoMedio: 'MURO', ancho: 3, alto: 9, resolucionPx: null },
  ],
  envios: [
    { nombre: 'arte-v2.png', estatus: 'PENDIENTE', motivo: null, creadoEn: '2026-11-06T10:00:00Z', sitioNombre: 'Pantalla Reforma' },
    { nombre: 'arte-v1.png', estatus: 'RECHAZADO', motivo: 'Falta el logo', creadoEn: '2026-11-05T10:00:00Z', sitioNombre: 'Pantalla Reforma' },
  ],
}
const SEG_CANCELADA = { ...SEG_BASE, tipo: 'OOH', cancelada: true, pasoActual: 'material', mensaje: 'cancelada', pasos: PASOS_SEG('actual') }

// La pagina con seguimiento: `data` es el primer `useState` en `undefined`;
// luego se saltan `errorAcep` y `aceptadaLocal` (los dos en null) y el
// tercer null es `seguimiento`.
async function pintarConSeguimiento(idioma: Idioma, seg: unknown) {
  forzar(esUndef, { ...PUB, aceptadoEn: '2026-11-02T10:00:00Z', aceptadoPor: 'Ana López', items: [PUB.items[0]] })
  forzar(esNull, null)
  forzar(esNull, null)
  forzar(esNull, seg)
  const { default: Pagina } = await import('../../app/(app)/p/[id]/page')
  return pintar(idioma, createElement(Pagina, { params: { id: 'p1' } }))
}

const PANTALLAS: Pantalla[] = [
  // ─── SHELL ────────────────────────────────────────────────────────────────
  {
    nombre: 'shell · 404',
    pintar: async (idioma) => {
      cabeceras.cookie = idioma
      const { default: NotFound } = await import('../../app/not-found')
      return pintar(idioma, NotFound() as ReactElement)
    },
    espanol: [
      'Esta página no existe',
      'La dirección es incorrecta o el registro que buscas ya no está disponible.',
      'aria-label="Ir a otra sección"',
      'Ir a otra sección',
      'Volver al inicio',
      '>Inventario<',
      '>Administración<',
    ],
    ingles: [
      'This page doesn’t exist',
      'The address is wrong or the record you’re looking for is no longer available.',
      'Go to another section',
      'Back to home',
      '>Inventory<',
      '>Settings<',
    ],
  },
  {
    nombre: 'shell · error global (sin contexto de idioma)',
    pintar: async (idioma) => {
      // Fuera del proveedor: el idioma lo lee del <html> que ya estaba pintado.
      vi.stubGlobal('document', { documentElement: { lang: idioma } })
      const { default: ErrorGlobal } = await import('../../app/global-error')
      return renderToStaticMarkup(createElement(ErrorGlobal, { error: new Error('x'), reset: () => {} }))
    },
    espanol: [
      '<html lang="es">',
      'El sistema no está disponible en este momento',
      'No pudimos conectar con la base de datos. Tus datos no se han perdido: vuelve a',
      'Intentar de nuevo',
    ],
    ingles: [
      '<html lang="en">',
      'The system is not available right now',
      'We couldn’t connect to the database. Your data has not been lost: please try again in a few minutes.',
      'Try again',
    ],
  },
  {
    nombre: 'shell · _error del Pages Router (404 y 500)',
    pintar: async (idioma) => {
      const { default: Err } = await import('../../pages/_error')
      return (
        renderToStaticMarkup(createElement(Err, { statusCode: 404, idioma })) +
        renderToStaticMarkup(createElement(Err, { statusCode: 500, idioma }))
      )
    },
    espanol: ['Página no encontrada', 'Error del servidor', '← Volver al inicio'],
    ingles: ['Page not found', 'Server error', '← Back to home'],
  },
  {
    nombre: 'shell · barra superior con los menus abiertos y una notificacion',
    pintar: async (idioma) => {
      datos.notificaciones = [{ id: 'n1', titulo: 'Pago registrado', detalle: 'Detalle', nivel: 'ok', link: null, leida: false }]
      const { Topbar } = await import('../../components/demo/shell/Topbar')
      const { MenuMovilProvider } = await import('../../components/demo/shell/MenuMovilContext')
      return pintar(idioma, createElement(MenuMovilProvider, null, createElement(Topbar)))
    },
    espanol: [
      'aria-label="Abrir menú"',
      'Vista de ',
      '>Dueño<',
      'aria-label="Notificaciones"',
      '>Notificaciones<',
      'Borrar todas',
      'aria-label="Borrar la notificación Pago registrado"',
      'title="Borrar esta notificación"',
      'Configuración',
      'Códigos de recuperación',
      'Cerrar sesión',
    ],
    ingles: [
      'aria-label="Open menu"',
      'Viewing as ',
      '>Owner<',
      'aria-label="Notifications"',
      'Clear all',
      'aria-label="Delete the notification Pago registrado"',
      'title="Delete this notification"',
      'Account settings',
      'Recovery codes',
      'Sign out',
    ],
  },
  {
    nombre: 'shell · barra superior sin sesion ni notificaciones',
    pintar: async (idioma) => {
      datos.sesion = null
      const { Topbar } = await import('../../components/demo/shell/Topbar')
      const { MenuMovilProvider } = await import('../../components/demo/shell/MenuMovilContext')
      return pintar(idioma, createElement(MenuMovilProvider, null, createElement(Topbar)))
    },
    espanol: ['Sin notificaciones', '>Cuenta<'],
    ingles: ['No notifications', '>Account<'],
  },
  {
    nombre: 'shell · candado de cambios bloqueado, con el cuadro abierto',
    pintar: async (idioma) => {
      forzar(esFalse, true) // requiere
      forzar(esNull, null) // hasta
      forzar(esFalse, true) // open
      const { DesbloqueoCambios } = await import('../../components/demo/shell/DesbloqueoCambios')
      return pintar(idioma, createElement(DesbloqueoCambios))
    },
    espanol: [
      'title="Los cambios de dinero y catálogo necesitan una contraseña"',
      'Cambios bloqueados',
      'Desbloquear cambios',
      'Tu contraseña, o la del control de cambios',
      'Los cambios que mueven dinero o el catálogo —tarifas, rentas, contratos, pagos,',
      'tu propia contraseña de',
      'Contraseña',
      'Cancelar',
      'Desbloquear',
    ],
    ingles: [
      'title="Changes to money and the catalog need a password"',
      'Changes locked',
      'Unlock changes',
      'Your password, or the change-control password',
      'Changes that move money or the catalog (rates, rents, contracts, payments, invoicing and deletions) need a password.',
      'your own sign-in password',
      'Password',
      'Cancel',
      'Unlock',
    ],
  },
  {
    nombre: 'shell · candado de cambios desbloqueado',
    pintar: async (idioma) => {
      forzar(esFalse, true) // requiere
      forzar(esNull, '2026-11-02T12:15:00Z') // hasta: 15 min
      const { DesbloqueoCambios } = await import('../../components/demo/shell/DesbloqueoCambios')
      return pintar(idioma, createElement(DesbloqueoCambios))
    },
    espanol: ['title="Cambios desbloqueados 15 min más · clic para bloquear"', 'Desbloqueado 15 min'],
    ingles: ['title="Changes unlocked for 15 more min · click to lock"', 'Unlocked for 15 min'],
  },
  {
    nombre: 'shell · banda de la licencia (aviso y gracia)',
    pintar: async (idioma) => {
      const { BandaLicencia } = await import('../../components/demo/shell/BandaLicencia')
      return (
        pintar(idioma, createElement(BandaLicencia, { aviso: { tono: 'aviso', vence: '2026-12-01', finGracia: '2026-12-15' }, idioma })) +
        pintar(idioma, createElement(BandaLicencia, { aviso: { tono: 'gracia', vence: '2026-12-01', finGracia: '2026-12-15' }, idioma }))
      )
    },
    espanol: [
      'Tu licencia de SPACE OS vence el 2026-12-01.',
      'Tu licencia de SPACE OS venció el 2026-12-01. El sistema dejará de funcionar el',
      'Para renovarla, contacta con tu proveedor.',
    ],
    ingles: [
      'Your SPACE OS license expires on 2026-12-01.',
      'Your SPACE OS license expired on 2026-12-01. The system will stop working on 2026-12-15.',
      'To renew it, contact your provider.',
    ],
  },
  {
    nombre: 'shell · novedades de la version',
    pintar: async (idioma) => {
      forzar(esNull, { version: 'v0.12.6', fecha: '2026-11-02', items: [] }) // notas
      forzar(esFalse, true) // abierto
      const { NovedadesDeVersion } = await import('../../components/demo/shell/NovedadesDeVersion')
      return pintar(idioma, createElement(NovedadesDeVersion))
    },
    espanol: [
      'Qué hay de nuevo en v0.12.6',
      'Esta instancia se actualizó. Esto es lo que cambió (2026-11-02).',
      'Ver todas las novedades',
      'Entendido',
    ],
    ingles: [
      'What’s new in v0.12.6',
      'This instance was updated. Here’s what changed (2026-11-02).',
      'See all release notes',
      'Got it',
    ],
  },
  {
    nombre: 'shell · error al cargar los datos',
    pintar: async (idioma) => {
      const { ErrorDeCarga } = await import('../../components/demo/shell/AuthGate')
      forzar(esFalse, false)
      const a = pintar(idioma, createElement(ErrorDeCarga))
      forzar(esFalse, true) // reintentando
      return a + pintar(idioma, createElement(ErrorDeCarga))
    },
    espanol: [
      'No se pudieron cargar los datos',
      'La información no llegó del servidor. No es que no existan datos: no se pudieron leer.',
      '>Reintentar<',
      'Reintentando…',
    ],
    ingles: [
      'The data could not be loaded',
      'The information didn’t arrive from the server. It’s not that there is no data: it couldn’t be read.',
      '>Retry<',
      'Retrying…',
    ],
  },
  {
    nombre: 'shell · modulo en construccion',
    pintar: async (idioma) => {
      const { ModuloPlaceholder } = await import('../../components/demo/shell/ModuloPlaceholder')
      const { Box } = await import('lucide-react')
      return pintar(idioma, createElement(ModuloPlaceholder, { titulo: 'T', subtitulo: 'S', icon: Box, fase: 'F9' }))
    },
    espanol: [
      'Módulo en construcción (F9)',
      'Los cimientos y la capa de datos ya están listos; esta pantalla se arma en la fase indicada.',
    ],
    ingles: ['Module under construction (F9)', 'The foundations and the data layer are ready; this screen is built in the phase shown.'],
  },
  {
    nombre: 'compartido · ConfirmDialog con sus rotulos por omision y escribir para confirmar',
    pintar: async (idioma) => {
      const { ConfirmDialog } = await import('../../components/demo/ui/ConfirmDialog')
      const base = { open: true, onOpenChange: () => {}, title: 'T', children: 'C', onConfirm: () => {} }
      return (
        pintar(idioma, createElement(ConfirmDialog, { ...base, confirmarEscribiendo: 'BORRAR' })) +
        pintar(idioma, createElement(ConfirmDialog, { ...base, busy: true }))
      )
    },
    espanol: ['>Cancelar<', '>Confirmar<', 'Escribe ', ' para confirmar', 'Procesando…'],
    ingles: ['>Cancel<', '>Confirm<', 'Type ', ' to confirm', 'Processing…'],
  },
  {
    nombre: 'compartido · FotoUploaderMock con una foto y cargando dos',
    pintar: async (idioma) => {
      const { FotoUploaderMock } = await import('../../components/demo/FotoUploaderMock')
      const fotos = [{ url: 'data:x', tomadaEn: '2026-11-01T10:00:00Z', subidaEn: '2026-11-01T11:00:00Z' }]
      const a = pintar(idioma, createElement(FotoUploaderMock, { fotos, onChange: () => {} }))
      forzar(esCero, 2) // procesando
      const b = pintar(idioma, createElement(FotoUploaderMock, { fotos: [], onChange: () => {} }))
      forzar(esCero, 1)
      return a + b + pintar(idioma, createElement(FotoUploaderMock, { fotos: [], onChange: () => {} }))
    },
    espanol: ['alt="evidencia"', 'aria-label="Quitar foto"', 'Agregar foto', 'Cargando 2 fotos…', 'Cargando foto…'],
    ingles: ['alt="evidence"', 'aria-label="Remove photo"', 'Add photo', 'Loading 2 photos…', 'Loading photo…'],
  },
  {
    nombre: 'compartido · PipelineView',
    pintar: async (idioma) => {
      datos.pipeline = PIPELINE
      const { PipelineView } = await import('../../components/demo/campanas/PipelineView')
      return pintar(idioma, createElement(PipelineView, { campanaId: 'c1' }))
    },
    // Ola 5: la fecha de cada paso salia «03/11» (dd/mm) tambien en ingles,
    // donde se lee 11 de marzo. En ingles va «Nov 1»; en español, la de siempre.
    espanol: ['>Reservada<', '>Confirmada<', '>Publicada<', '>01/11<', '>02/11<'],
    ingles: ['>Booked<', '>Confirmed<', '>Nov 1<', '>Nov 2<'],
  },

  // ─── CUENTA ───────────────────────────────────────────────────────────────
  {
    nombre: 'cuenta · codigos de recuperacion, antes de mostrarlos',
    pintar: async (idioma) => {
      const { default: Pagina } = await import('../../app/(app)/(shell)/codigos-recuperacion/page')
      return pintar(idioma, createElement(Pagina))
    },
    espanol: [
      'Guarda tus códigos de recuperación',
      'Tu forma de volver a entrar si algún día pierdes el acceso a tu cuenta.',
      'Entras con Google, así que ',
      'no tienes contraseña',
      'Cada uno sirve ',
      'una sola vez',
      'Mostrar mis códigos',
    ],
    ingles: [
      'Save your recovery codes',
      'Your way back in if you ever lose access to your account.',
      'You sign in with Google, so ',
      'you have no password',
      'Each one works ',
      'only once',
      'Show my codes',
    ],
  },
  {
    nombre: 'cuenta · codigos de recuperacion, mostrados',
    pintar: async (idioma) => {
      forzar(esNull, ['AAAA-1111', 'BBBB-2222']) // codigos
      const { default: Pagina } = await import('../../app/(app)/(shell)/codigos-recuperacion/page')
      return pintar(idioma, createElement(Pagina))
    },
    espanol: [
      'Se muestran una sola vez.',
      'Cópialos o imprímelos antes de',
      'Tus 2 códigos',
      'Copiar',
      'Ya los guardé en un lugar seguro',
      'Continuar',
    ],
    ingles: [
      'They are shown only once.',
      'Copy or print them before you continue: once you leave this screen they won’t be shown again.',
      'Your 2 codes',
      'Copy',
      'I’ve saved them somewhere safe',
      'Continue',
    ],
  },
  {
    nombre: 'cuenta · codigos de recuperacion, ya guardados',
    pintar: async (idioma) => {
      forzar(esNull, null) // codigos
      forzar(esFalse, false) // guardados
      forzar(esFalse, false) // ocupado
      forzar(esFalse, true) // yaTenia
      const { default: Pagina } = await import('../../app/(app)/(shell)/codigos-recuperacion/page')
      return pintar(idioma, createElement(Pagina))
    },
    espanol: [
      '>Códigos de recuperación<',
      'Ya tienes tus códigos guardados. Si los perdiste, puedes generar otros: los',
      'Generar códigos nuevos',
      'Volver',
    ],
    ingles: [
      '>Recovery codes<',
      'You already have your codes saved. If you lost them, you can generate new ones: the old ones will stop working.',
      'Generate new codes',
      'Back',
    ],
  },
  {
    nombre: 'cuenta · codigos de recuperacion, pidiendo la contrasena',
    pintar: async (idioma) => {
      forzar(esNull, null)
      forzar(esFalse, false)
      forzar(esFalse, false)
      forzar(esFalse, true) // yaTenia
      forzar(esFalse, true) // pidePassword
      const { default: Pagina } = await import('../../app/(app)/(shell)/codigos-recuperacion/page')
      return pintar(idioma, createElement(Pagina))
    },
    espanol: [
      'Teclea tu contraseña para confirmar. Los códigos que tengas guardados',
      ' dejarán de funcionar',
      'en cuanto se generen los nuevos.',
      'Tu contraseña',
      'placeholder="Tu contraseña"',
      'Confirmar y generar',
      'Cancelar',
    ],
    ingles: [
      'Enter your password to confirm. Any codes you have saved',
      ' will stop working',
      'as soon as the new ones are generated.',
      'Your password',
      'placeholder="Your password"',
      'Confirm and generate',
      'Cancel',
    ],
  },
  {
    nombre: 'cuenta · recuperar, verificando el enlace',
    pintar: async (idioma) => {
      const { default: Pagina } = await import('../../app/(app)/recuperar/[token]/page')
      return pintar(idioma, createElement(Pagina, { params: { token: 't' } }))
    },
    espanol: ['Restablecer contraseña', 'Verificando el enlace…'],
    ingles: ['Reset password', 'Checking the link…'],
  },
  {
    nombre: 'cuenta · recuperar, enlace invalido (restablecer y bienvenida)',
    pintar: async (idioma) => {
      const { default: Pagina } = await import('../../app/(app)/recuperar/[token]/page')
      forzar(es('validando'), 'invalido')
      const a = pintar(idioma, createElement(Pagina, { params: { token: 't' } }))
      forzar(es('validando'), 'invalido')
      return a + pintar(idioma, createElement(Pagina, { params: { token: 't' }, searchParams: { bienvenida: '1' } }))
    },
    espanol: [
      'Enlace inválido o expirado',
      'El enlace ya se usó o venció. Solicita uno nuevo desde el login.',
      'La invitación ya se usó o venció. Pide a quien te dio de alta que te envíe otra.',
      'Ir a iniciar sesión',
      '>Bienvenida<',
    ],
    ingles: [
      'Invalid or expired link',
      'The link was already used or has expired. Request a new one from the sign-in page.',
      'The invitation was already used or has expired. Ask whoever added you to send you another one.',
      'Go to sign in',
      '>Welcome<',
    ],
  },
  {
    nombre: 'cuenta · recuperar, contrasena guardada (restablecer y bienvenida)',
    pintar: async (idioma) => {
      const { default: Pagina } = await import('../../app/(app)/recuperar/[token]/page')
      forzar(es('validando'), 'listo')
      const a = pintar(idioma, createElement(Pagina, { params: { token: 't' } }))
      forzar(es('validando'), 'listo')
      return a + pintar(idioma, createElement(Pagina, { params: { token: 't' }, searchParams: { bienvenida: '1' } }))
    },
    espanol: [
      'Contraseña actualizada',
      'Ya puedes iniciar sesión con tu nueva contraseña.',
      'Contraseña creada',
      'Ya puedes iniciar sesión con tu contraseña.',
      '>Iniciar sesión<',
    ],
    ingles: [
      'Password updated',
      'You can now sign in with your new password.',
      'Password created',
      'You can now sign in with your password.',
      '>Sign in<',
    ],
  },
  {
    nombre: 'cuenta · recuperar, el formulario (restablecer y bienvenida)',
    pintar: async (idioma) => {
      const { default: Pagina } = await import('../../app/(app)/recuperar/[token]/page')
      forzar(es('validando'), 'valido')
      const a = pintar(idioma, createElement(Pagina, { params: { token: 't' } }))
      forzar(es('validando'), 'valido')
      return a + pintar(idioma, createElement(Pagina, { params: { token: 't' }, searchParams: { bienvenida: '1' } }))
    },
    espanol: [
      'Elige una nueva contraseña',
      'Mínimo 8 caracteres, con al menos una letra y un número.',
      'Nueva contraseña',
      'Confirmar contraseña',
      'Restablecer contraseña',
      'Elige tu contraseña',
      'Guardar contraseña',
    ],
    ingles: [
      'Choose a new password',
      'At least 8 characters, with at least one letter and one number.',
      'New password',
      'Confirm password',
      'Reset password',
      'Choose your password',
      'Save password',
    ],
  },
  {
    nombre: 'cuenta · bienvenida, cargando',
    pintar: async (idioma) => {
      const { default: Pagina } = await import('../../app/(app)/bienvenida/page')
      return pintar(idioma, createElement(Pagina))
    },
    espanol: [
      'Antes de empezar',
      'Tres preguntas sobre las razones sociales de tu empresa. Con ellas el sistema sabe a',
      'Cargando…',
    ],
    ingles: [
      'Before you start',
      'Three questions about your company’s legal entities. With them the system knows who pays each rent and who issues invoices.',
      'Loading…',
    ],
  },
  {
    nombre: 'cuenta · bienvenida, ya contestada (dos y una razon social) y con error',
    pintar: async (idioma) => {
      const { default: Pagina } = await import('../../app/(app)/bienvenida/page')
      forzar(esNull, {
        pendiente: false, totalEntidades: 2, roles: [],
        entidades: [
          { id: 'e1', razonSocial: 'Medios SA', roles: ['OPERACION'], activo: true },
          { id: 'e2', razonSocial: 'Ventas SA', roles: [], activo: false },
        ],
      })
      const a = pintar(idioma, createElement(Pagina))
      forzar(esNull, { pendiente: false, totalEntidades: 1, roles: [], entidades: [] })
      const b = pintar(idioma, createElement(Pagina))
      forzar(esNull, null) // estado
      forzar(esNull, 'falla del servidor') // error
      return a + b + pintar(idioma, createElement(Pagina))
    },
    espanol: [
      'Tu empresa ya tiene',
      '2 razones sociales registradas',
      'una razón social registrada',
      ', así que este cuestionario ya se contestó.',
      'sin roles',
      ' (dada de baja)',
      'Para cambiarlas, añadir otra o dar una de baja, ve a',
      'Ir a Razones sociales',
      'Ir al inicio',
    ],
    ingles: [
      'Your company already has 2 legal entities registered, so this questionnaire has already been answered.',
      'Your company already has one legal entity registered, so this questionnaire has already been answered.',
      'no roles',
      ' (deactivated)',
      'To change them, add another one or deactivate one, go to',
      'Go to Legal entities',
      'Go to the home page',
    ],
  },
  {
    nombre: 'cuenta · bienvenida, el cuestionario con una sola razon social',
    pintar: async (idioma) => {
      const { default: Pagina } = await import('../../app/(app)/bienvenida/page')
      forzar(esNull, { pendiente: true, totalEntidades: 0, roles: [{ rol: 'OPERACION', etiqueta: 'Operación' }], entidades: [] })
      forzar(esNull, null) // error
      forzar(esNull, false) // varias
      forzar(esNull, null) // juntas
      forzar(es(''), 'Medios SA') // unica
      return pintar(idioma, createElement(Pagina))
    },
    espanol: [
      '¿Tu empresa tiene varias razones sociales?',
      'Casi todas las empresas de medios reparten su operación entre varias. Si tienes una sola, con esto te ahorras el resto.',
      '>Sí<',
      '>No<',
      'Indica tu razón social',
      'Se le asignarán todos los roles. Después puedes separarlos en Razones sociales.',
      'Razón social',
      'Se crearán 1 razón social:',
      'Guardar y continuar',
      'Lo hago más tarde',
    ],
    ingles: [
      'Does your company have several legal entities?',
      'Most media companies split their operations across several. If you have only one, this saves you the rest.',
      '>Yes<',
      'Enter your legal entity',
      'It will be given every role. You can split them later in Legal entities.',
      'Legal name',
      '1 legal entity will be created:',
      'Save and continue',
      'I’ll do it later',
    ],
  },
  {
    nombre: 'cuenta · bienvenida, el cuestionario con varias razones sociales',
    pintar: async (idioma) => {
      const { default: Pagina } = await import('../../app/(app)/bienvenida/page')
      forzar(esNull, {
        pendiente: true, totalEntidades: 0, entidades: [],
        roles: [{ rol: 'OPERACION', etiqueta: 'Operación' }, { rol: 'VENTAS', etiqueta: 'Ventas' }],
      })
      forzar(esNull, null) // error
      forzar(esNull, true) // varias
      forzar(esNull, false) // juntas
      forzar(es(''), '') // unica
      forzar((v) => typeof v === 'object' && v !== null && Object.keys(v).length === 0, { OPERACION: 'Uno SA', VENTAS: 'Dos SA' })
      return pintar(idioma, createElement(Pagina))
    },
    espanol: [
      '¿La operación está en la misma razón social que comercializa o factura las ventas?',
      'Suelen coincidir, y por eso se pregunta: si es tu caso, el paso siguiente te pide un dato menos.',
      'Indica las razones sociales para cada rol dentro de tu empresa',
      'Una misma razón social puede llevar varios roles: escribe el mismo nombre y se agrupan en una sola. Lo que no sepas todavía, déjalo en blanco.',
      'placeholder="Razón social"',
      'Se crearán 2 razones sociales:',
    ],
    ingles: [
      'Do operations run under the same legal entity that sells or invoices?',
      'They usually match, which is why we ask: if that’s your case, the next step asks you for one thing less.',
      'Enter the legal entity for each role within your company',
      'One legal entity can hold several roles: type the same name and they are grouped into one. Leave blank whatever you don’t know yet.',
      'placeholder="Legal name"',
      '2 legal entities will be created:',
    ],
  },
  {
    nombre: 'cuenta · portal del cliente',
    pintar: async (idioma) => {
      datos.campanas = [CAMPANA]
      datos.reservas = [{ campanaId: 'c1', sitioId: 's1' }]
      datos.sitios = [SITIO]
      datos.pipeline = PIPELINE
      forzar(esTrue, false) // cargando
      forzar(esNull, { orgNombre: 'Medios SA', orgLogoUrl: null }) // org
      const { default: Portal } = await import('../../app/(app)/portal/[token]/page')
      return pintar(idioma, createElement(Portal, { params: { token: 'tok' } }))
    },
    espanol: [
      'Portal del cliente',
      'Seguimiento de campaña',
      '01/11/2026 – 30/11/2026',
      'Avance de tu campaña',
      'Ubicaciones',
      'Pantalla digital · Cuauhtémoc, CDMX',
      'Evidencias de instalación',
      'Medios SA · portal de seguimiento',
      // La etapa actual junto a las fechas (validacion, hallazgo 1): sale de
      // `usePipeline` en espanol y en ingles va por `CLAVE_ETAPA`.
      '<span class="h-1.5 w-1.5 rounded-full bg-accent"></span>Confirmada',
    ],
    ingles: [
      '<span class="h-1.5 w-1.5 rounded-full bg-accent"></span>Confirmed',
      'Client portal',
      'Campaign tracking',
      'Nov 1, 2026 – Nov 30, 2026',
      'Your campaign’s progress',
      'Locations',
      'Installation evidence',
      'Medios SA · tracking portal',
    ],
  },
  {
    nombre: 'cuenta · portal del cliente, enlace que no corresponde',
    pintar: async (idioma) => {
      forzar(esTrue, false)
      const { default: Portal } = await import('../../app/(app)/portal/[token]/page')
      return pintar(idioma, createElement(Portal, { params: { token: 'otro' } }))
    },
    espanol: ['Enlace no válido', 'Este enlace de portal no corresponde a ninguna campaña activa.'],
    ingles: ['Invalid link', 'This portal link doesn’t match any active campaign.'],
  },
  {
    nombre: 'cuenta · propuesta publica, pendiente de aceptar',
    pintar: async (idioma) => {
      forzar(esUndef, PUB)
      const { default: Pagina } = await import('../../app/(app)/p/[id]/page')
      return pintar(idioma, createElement(Pagina, { params: { id: 'p1' } }))
    },
    espanol: [
      'Propuesta comercial',
      'Pendiente de tu aprobación',
      ' · ',
      'válida hasta el 01/12/2026',
      'Fechas',
      'Anunciante',
      'Sin cliente',
      'Agencia',
      'Directa',
      'Comisión',
      'Resumen económico',
      'Total c/IVA',
      'IVA 16%',
      'Sitios',
      'Sitios de la propuesta',
      'Ubicación no capturada',
      'Ubicación de las pantallas',
      '1 de 2 pantallas no tienen',
      'coordenadas registradas; su dirección está en la lista de sitios.',
      'Bruto (tarifa de lista)',
      'Paquete "Combo" — precio del conjunto',
      'Descuento por volumen (2.5%)',
      'Descuento (5%)',
      'Código VERANO20 (20%)',
      'Comisión de agencia (15%)',
      'Neto',
      'Total que paga el cliente',
      'Términos y condiciones',
      '¿Aceptas esta propuesta?',
      'Al aceptar confirmas las 2 pantallas y el',
      'Queda registrada tu aceptación con fecha y hora.',
      'placeholder="Tu nombre y cargo"',
      'Aceptar propuesta',
      'Spaces · propuesta comercial',
      // 18/11: el tipo de medio va con su etiqueta legible también en español. Hasta
      // hoy salía el código crudo «PANTALLA_DIGITAL» en la liga que lee el cliente
      // (lo vieron los recorridos de italiano e inglés del 18/11).
      ' · Pantalla digital',
    ],
    ingles: [
      'Sales proposal',
      'Awaiting your approval',
      'valid until Dec 1, 2026',
      'Dates',
      'Advertiser',
      'No client',
      'Agency',
      'Direct',
      'Commission',
      'Financial summary',
      'Total incl. VAT',
      'VAT 16%',
      'Sites',
      'Sites in the proposal',
      'Location not entered',
      'Screen locations',
      'Screens without coordinates: 1 of 2. Their addresses are in the list of sites.',
      'Gross (list rate)',
      'Volume discount (2.5%)',
      'Discount (5%)',
      'Agency commission (15%)',
      'Net',
      'Total the client pays',
      'Terms and conditions',
      'Do you accept this proposal?',
      'By accepting you confirm the 2 screens and the total of MX$',
      'Your acceptance is recorded with the date and time.',
      'placeholder="Your name and title"',
      'Accept proposal',
      'Spaces · sales proposal',
      ' · Digital screen',
    ],
  },
  {
    nombre: 'cuenta · propuesta publica, aceptada',
    pintar: async (idioma) => {
      forzar(esUndef, { ...PUB, aceptadoEn: '2026-11-02T10:00:00Z', aceptadoPor: 'Ana López', items: [PUB.items[0]] })
      const { default: Pagina } = await import('../../app/(app)/p/[id]/page')
      return pintar(idioma, createElement(Pagina, { params: { id: 'p1' } }))
    },
    espanol: ['</svg> Aceptada<', 'Propuesta aceptada', 'Aceptada por Ana López el', 'El equipo comercial fue notificado.'],
    ingles: ['</svg> Accepted<', 'Proposal accepted', 'Accepted by Ana López on', 'The sales team was notified.'],
  },
  {
    nombre: 'cuenta · propuesta publica, vencida y de solo lectura',
    pintar: async (idioma) => {
      const { default: Pagina } = await import('../../app/(app)/p/[id]/page')
      forzar(esUndef, { ...PUB, vencida: true, paquete: null, items: [{ ...PUB.items[0], lat: null, lng: null }] })
      const a = pintar(idioma, createElement(Pagina, { params: { id: 'p1' } }))
      forzar(esUndef, { ...PUB, estatus: 'BORRADOR', paquete: null, items: [] })
      return a + pintar(idioma, createElement(Pagina, { params: { id: 'p1' } }))
    },
    espanol: [
      'Propuesta vencida',
      'venció el 01/12/2026',
      'Esta propuesta venció el 01/12/2026 y ya no se puede aceptar desde',
      'Las pantallas de esta propuesta aún no tienen coordenadas registradas. Consulta la',
      'Solo lectura',
      'Esta propuesta no tiene sitios.',
      ' · este enlace es de solo lectura',
    ],
    ingles: [
      'Proposal expired',
      'expired on Dec 1, 2026',
      'This proposal expired on Dec 1, 2026 and can no longer be accepted here. Ask whoever sent it to you for an updated one.',
      'The screens in this proposal don’t have coordinates entered yet. Check the address of each one in the list of sites.',
      'Read only',
      'This proposal has no sites.',
      ' · this link is read-only',
    ],
  },
  {
    nombre: 'cuenta · propuesta publica, enlace que no corresponde',
    pintar: async (idioma) => {
      forzar(esUndef, null)
      const { default: Pagina } = await import('../../app/(app)/p/[id]/page')
      return pintar(idioma, createElement(Pagina, { params: { id: 'p1' } }))
    },
    espanol: ['Enlace no válido', 'Esta liga no corresponde a ninguna propuesta.'],
    ingles: ['Invalid link', 'This link doesn’t match any proposal.'],
  },
  {
    nombre: 'cuenta · seguimiento de la campana, lonas en imprenta (sin nombre de la imprenta)',
    pintar: (idioma) => pintarConSeguimiento(idioma, SEG_OOH),
    espanol: [
      'Seguimiento de tu campaña',
      'Campaña C-0123',
      'Del 01/12/2099 al 31/12/2099',
      'Tu campaña está en imprenta',
      'Sale al aire el 01/12/2099.',
      'Pasos de tu campaña',
      'Propuesta aceptada',
      'Campaña confirmada',
      '>Ahora<',
      'Previsto: 01/12/2099',
      'Tus lonas',
      '1 de 2 lonas impresas',
      'Ver tus 2 lonas',
      'Lona de 12.9 × 7.2 m',
      'Prueba de color aprobada',
      'Sitio por confirmar',
      '>Impresa<',
      // 18/11, pedido del dueño: el botón dice «Ver negociación acordada».
      'Ver negociación acordada',
    ],
    ingles: [
      'Your campaign tracking',
      'Campaign C-0123',
      'Dec 1, 2099 to Dec 31, 2099',
      'Your campaign is being printed',
      'Goes live on Dec 1, 2099.',
      'Your campaign steps',
      'Proposal accepted',
      '>Now<',
      'Expected: Dec 1, 2099',
      '1 of 2 banners printed',
      'See your 2 banners',
      'Banner, 12.9 × 7.2 m',
      'Color proof approved',
      'Site to be confirmed',
      'View agreed negotiation',
    ],
  },
  {
    nombre: 'cuenta · seguimiento de la campana, envia tu creativo (ENVIO-CLIENTE)',
    pintar: (idioma) => pintarConSeguimiento(idioma, SEG_SUBIR),
    espanol: [
      'Envía tu creativo',
      'Imagen JPG, PNG o WebP de hasta 4 MB. Tu asesor la revisa antes de usarla.',
      '¿Para qué sitio es?',
      'Elige un sitio',
      'Subir creativo',
      'Cuando lo aprobemos pasará a imprenta.',
      'Lo que nos enviaste',
      'No aprobado',
      'Por qué: Falta el logo',
      '>En revisión<',
    ],
    ingles: [
      'Send your creative',
      'JPG, PNG or WebP image up to 4 MB. Your account manager reviews it before it is used.',
      'Which site is it for?',
      'Choose a site',
      'Upload creative',
      'Once we approve it, it will go to print.',
      'What you sent us',
      'Not approved',
      'Why: Falta el logo',
    ],
  },
  {
    nombre: 'cuenta · seguimiento de la campana, anuncio que necesita un ajuste',
    pintar: (idioma) => pintarConSeguimiento(idioma, SEG_DOOH_RECHAZO),
    espanol: [
      'Tu anuncio necesita un ajuste',
      'Tu anuncio necesita un cambio antes de salir al aire. Tu asesor te contactará.',
      'Revisamos tu anuncio',
      'Requiere atención',
      'Necesitamos un ajuste en tu anuncio',
      'Programación en pantallas',
      'Tus anuncios',
      'Necesita un ajuste',
    ],
    ingles: [
      'Your ad needs a change',
      'Your ad needs a change before it can go live. Your account manager will contact you.',
      'Reviewing your ad',
      'Needs attention',
      'We need a change to your ad',
      'Scheduling on screens',
      'Your ads',
    ],
  },
  {
    nombre: 'cuenta · seguimiento de la campana, hibrida al aire y cancelada',
    pintar: async (idioma) =>
      (await pintarConSeguimiento(idioma, SEG_HIBRIDA_AL_AIRE)) + (await pintarConSeguimiento(idioma, SEG_CANCELADA)),
    espanol: [
      '¡Tu campaña está al aire!',
      'Al aire hasta el 31/12/2099.',
      'Preparando tus anuncios',
      'Instalación y programación',
      'Campaña terminada',
      'Esta campaña fue cancelada',
      'Si tienes dudas, contacta a quien te envió la propuesta.',
    ],
    ingles: [
      'Your campaign is live!',
      'Live until Dec 31, 2099.',
      'Preparing your ads',
      'Installation and scheduling',
      'This campaign was canceled',
    ],
  },
  {
    // Ola 5 (recorrido en navegador): el boton que cierra el menu lateral en el
    // movil tenia el aria-label «Cerrar menú» escrito a mano, aunque la clave
    // `shell.topbar.cerrar-menu` ya existia para la barra superior.
    nombre: 'shell · menu lateral (el panel del movil)',
    pintar: async (idioma) => {
      const { Sidebar } = await import('../../components/demo/shell/Sidebar')
      const { MenuMovilProvider } = await import('../../components/demo/shell/MenuMovilContext')
      return pintar(idioma, createElement(MenuMovilProvider, null, createElement(Sidebar)))
    },
    espanol: ['aria-label="Cerrar menú"'],
    ingles: ['aria-label="Close menu"'],
  },
  // ── Ola 6 · se AÑADEN al final: el volcado numera los estados por posicion ──
  {
    // Los cinco papeles fijos en la bienvenida: las etiquetas de cada campo
    // (y la del campo que junta operacion y ventas) y los CODIGOS del plan.
    nombre: 'cuenta · bienvenida, el cuestionario con los cinco papeles (ola 6)',
    pintar: async (idioma) => {
      const { default: Pagina } = await import('../../app/(app)/bienvenida/page')
      forzar(esNull, { pendiente: true, totalEntidades: 0, entidades: [], roles: PAPELES })
      forzar(esNull, null) // error
      forzar(esNull, true) // varias
      forzar(esNull, true) // juntas
      forzar(es(''), '') // unica
      forzar((v) => typeof v === 'object' && v !== null && Object.keys(v).length === 0, {
        ARRENDAMIENTOS: 'Rentas SA', ACTIVOS: 'Activos SA', LICENCIAS: 'Rentas SA', 'OPERACION+VENTAS': 'Medios SA',
      })
      return pintar(idioma, createElement(Pagina))
    },
    espanol: [
      'Paga las rentas a los arrendadores', 'Compra los activos y el equipo', 'Tramites y licencias con gobierno',
      'Operacion y nomina · Vende publicidad', ' — ARRENDAMIENTOS, LICENCIAS', ' — ACTIVOS', ' — OPERACION, VENTAS',
    ],
    ingles: [
      'Pays rent to landlords', 'Buys assets and equipment', 'Government permits and licenses',
      'Operations and payroll · Sells advertising', ' — RENT, PERMITS', ' — ASSETS', ' — OPERATIONS, SALES',
    ],
  },
  {
    nombre: 'cuenta · bienvenida, ya contestada con papeles (ola 6)',
    pintar: async (idioma) => {
      const { default: Pagina } = await import('../../app/(app)/bienvenida/page')
      forzar(esNull, {
        pendiente: false, totalEntidades: 1, roles: PAPELES,
        entidades: [{ id: 'e1', razonSocial: 'Medios SA', roles: ['ACTIVOS', 'VENTAS'], activo: true }],
      })
      return pintar(idioma, createElement(Pagina))
    },
    espanol: ['— ACTIVOS, VENTAS'],
    ingles: ['— ASSETS, SALES'],
  },
  {
    // Ola 6 · los avisos de la campanita son DATO guardado en espanol por el
    // servidor; se traducen al pintarlos (`lib/i18n/notificaciones.ts`).
    nombre: 'shell · campanita con avisos del servidor (ola 6)',
    pintar: async (idioma) => {
      datos.notificaciones = [
        { id: 'n1', titulo: 'Cobranza vencida', detalle: 'F001-0007 · Cliente Uno — vencida hace 4 día(s) · saldo $247,080', nivel: 'warn', link: '/finanzas', leida: false },
        { id: 'n2', titulo: 'Campaña generada desde propuesta', detalle: 'CA-0012 · Verano 2026', nivel: 'ok', link: null, leida: true },
        { id: 'n3', titulo: 'Contrato vence en 2 días: Predio Norte · Juan Ruiz', detalle: 'Si se va a renovar, conviene moverlo antes de que caduque.', nivel: 'warn', link: null, leida: false },
      ]
      const { Topbar } = await import('../../components/demo/shell/Topbar')
      const { MenuMovilProvider } = await import('../../components/demo/shell/MenuMovilContext')
      return pintar(idioma, createElement(MenuMovilProvider, null, createElement(Topbar)))
    },
    espanol: [
      '>Cobranza vencida<', 'F001-0007 · Cliente Uno — vencida hace 4 día(s) · saldo $247,080',
      'aria-label="Borrar la notificación Cobranza vencida"',
      'Campaña generada desde propuesta', 'Contrato vence en 2 días: Predio Norte · Juan Ruiz',
      'Si se va a renovar, conviene moverlo antes de que caduque.',
    ],
    ingles: [
      '>Overdue collection<', 'F001-0007 · Cliente Uno — 4 days overdue · balance MX$247,080',
      'title="F001-0007 · Cliente Uno — 4 days overdue · balance MX$247,080"',
      'aria-label="Delete the notification Overdue collection"',
      'Campaign generated from proposal', 'CA-0012 · Verano 2026', 'Contract expires in 2 days: Predio Norte · Juan Ruiz',
      'If it is going to be renewed, it’s best to act before it expires.',
    ],
  },
]

// Ola 6 · el catalogo de partida de `catalogo_roles_entidad`, tal cual.
const PAPELES = [
  { rol: 'ARRENDAMIENTOS', etiqueta: 'Paga las rentas a los arrendadores' },
  { rol: 'ACTIVOS', etiqueta: 'Compra los activos y el equipo' },
  { rol: 'LICENCIAS', etiqueta: 'Tramites y licencias con gobierno' },
  { rol: 'OPERACION', etiqueta: 'Operacion y nomina' },
  { rol: 'VENTAS', etiqueta: 'Vende publicidad' },
]

function volcar(i: number, html: string) {
  const dir = process.env.I18N_VOLCAR
  if (!dir) return
  mkdirSync(dir, { recursive: true })
  writeFileSync(path.join(dir, `${String(i).padStart(2, '0')}-es.html`), html)
}

// Datos o palabras iguales en los dos idiomas: no cuentan como «espanol que
// quedo».
const COMUNES = new Set<string>([' · ', '>No<', 'Agencia', 'Comisión', 'Sitios', 'Neto', 'Contraseña', 'Desbloquear', 'Volver'])

describe('lote CUENTA Y SHELL · en ESPANOL sale el texto de siempre', () => {
  PANTALLAS.forEach((p, i) => {
    it(p.nombre, async () => {
      const crudo = await p.pintar('es')
      volcar(i, crudo)
      const html = texto(crudo)
      expect(p.espanol.filter((f) => !html.includes(f))).toEqual([])
    })
  })
})

describe('lote CUENTA Y SHELL · en INGLES no queda ninguna frase espanola', () => {
  for (const p of PANTALLAS) {
    it(p.nombre, async () => {
      const html = texto(await p.pintar('en'))
      expect(p.espanol.filter((f) => html.includes(f) && !COMUNES.has(f))).toEqual([])
      expect(p.ingles.filter((f) => !html.includes(f))).toEqual([])
    })
  }
})

describe('lote CUENTA Y SHELL · barrido con los diccionarios enteros', () => {
  async function todoIngles(): Promise<string> {
    let html = ''
    for (const p of PANTALLAS) {
      forzado.cola = []
      cabeceras.cookie = null
      datos.sesion = { usuario: { id: 'u1', nombre: 'Ana López', rol: 'DUENO', cargo: null, email: 'ana@medios.mx' } }
      datos.notificaciones = []
      datos.campanas = []
      datos.pipeline = undefined
      const crudo = await p.pintar('en')
      vi.unstubAllGlobals()
      const visibles = [...crudo.matchAll(/(?:title|aria-label|placeholder|alt)="([^"]*)"/g)].map((m) => m[1])
      html += texto(crudo.replace(/<[^>]*>/g, '\n') + '\n' + visibles.join('\n'))
    }
    return html
  }

  it('ninguna frase espanola de `textos/cuenta.ts` ni de `textos/shell.ts` aparece en ingles', async () => {
    const { ES_CUENTA, EN_CUENTA } = await import('./textos/cuenta')
    const { ES_SHELL, EN_SHELL } = await import('./textos/shell')
    const ES: Record<string, string> = { ...ES_CUENTA, ...ES_SHELL }
    const EN: Record<string, string> = { ...EN_CUENTA, ...EN_SHELL }
    const html = await todoIngles()
    const culpables: string[] = []
    for (const [clave, es] of Object.entries(ES)) {
      for (const trozo of es.split(/\{\w+\}/)) {
        const t = trozo.trim()
        if (t.length < 8 || EN[clave].includes(t)) continue
        if (html.includes(t)) culpables.push(`${clave} · «${t}»`)
      }
    }
    expect(culpables).toEqual([])
  })

  it('ninguna frase espanola de `textos/compartidos.ts` aparece en ingles', async () => {
    const { ES_COMPARTIDOS, EN_COMPARTIDOS } = await import('./textos/compartidos')
    const html = await todoIngles()
    const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const culpables: string[] = []
    for (const [clave, es] of Object.entries(ES_COMPARTIDOS)) {
      const en = EN_COMPARTIDOS[clave as keyof typeof EN_COMPARTIDOS]
      for (const trozo of es.split(/\{\w+\}/)) {
        const t = trozo.trim()
        if (t.length < 4 || en.includes(t)) continue
        if (new RegExp(`(^|[^\\p{L}])${escapar(t)}($|[^\\p{L}])`, 'u').test(html)) culpables.push(`${clave} · «${t}»`)
      }
    }
    expect(culpables).toEqual([])
  })
})

describe('lote CUENTA Y SHELL · funciones y metadatos que no se rinden', () => {
  it('`disponibilidadInventario` dice lo de siempre en espanol y lo traduce en ingles', async () => {
    const { disponibilidadInventario } = await import('../../components/demo/StatusBadge')
    const dig = { tipoMedio: 'PANTALLA_DIGITAL', estatusComercial: 'DISPONIBLE' as const }
    const casos = [
      { ...dig, totalSpots: null, spotsDisponibles: null },
      { ...dig, totalSpots: 8, spotsDisponibles: 0 },
      { ...dig, totalSpots: 8, spotsDisponibles: 3 },
      { tipoMedio: 'ESPECTACULAR', estatusComercial: 'OCUPADO' as const },
      { tipoMedio: 'ESPECTACULAR', estatusComercial: 'DISPONIBLE' as const },
      { tipoMedio: 'ESPECTACULAR', estatusComercial: 'EN_MANTENIMIENTO' as const },
    ]
    expect(casos.map((c) => disponibilidadInventario(c).texto)).toEqual([
      'Sin slots capturados', 'Sin slots libres', '3 de 8 libres', 'Ocupado', 'Disponible', 'En mantenimiento',
    ])
    expect(casos.map((c) => disponibilidadInventario(c, 'en').texto)).toEqual([
      'No slots entered', 'No free slots', '3 of 8 free', 'Occupied', 'Available', 'Under maintenance',
    ])
  })

  it('la descripcion de la pagina (layouts) sale en el idioma de la peticion', async () => {
    const raiz = await import('../../app/layout')
    const app = await import('../../app/(app)/layout')
    cabeceras.cookie = null
    expect(raiz.generateMetadata().description).toBe('Gestión de espacios publicitarios DOOH')
    expect(app.generateMetadata().description).toBe('Gestión de espacios publicitarios DOOH')
    cabeceras.cookie = 'en'
    expect(raiz.generateMetadata().description).toBe('DOOH advertising space management')
    expect(app.generateMetadata().description).toBe('DOOH advertising space management')
  })

  it('el `_error` decide el idioma con la peticion (cookie), y sin peticion es espanol', async () => {
    const { default: Err } = await import('../../pages/_error')
    const gip = Err.getInitialProps as (c: unknown) => { statusCode: number; idioma: Idioma }
    expect(gip({ res: { statusCode: 404 }, req: { headers: { cookie: 'spaces_idioma=en' } } }).idioma).toBe('en')
    expect(gip({ res: { statusCode: 500 }, req: { headers: {} } }).idioma).toBe('es')
    expect(gip({ err: { statusCode: 500 } }).idioma).toBe('es')
  })

  // Lote L5 del italiano (2026-11-03) · el V5 del validador de la ola 0: el
  // `_error` decide con los idiomas ENCENDIDOS. Sin pasarle `permitidos`, el
  // segundo caso salia en ingles con el ingles apagado.
  it('el `_error` no habla un idioma apagado', async () => {
    const { default: Err } = await import('../../pages/_error')
    const gip = Err.getInitialProps as (c: unknown) => { statusCode: number; idioma: Idioma }
    const con = (cookie: string) => gip({ res: { statusCode: 404 }, req: { headers: { cookie: `spaces_idioma=${cookie}` } } }).idioma
    const antes = { en: process.env.IDIOMA_INGLES, it: process.env.IDIOMA_ITALIANO }
    try {
      process.env.IDIOMA_INGLES = '1'
      delete process.env.IDIOMA_ITALIANO
      expect(con('it')).toBe('es')
      delete process.env.IDIOMA_INGLES
      process.env.IDIOMA_ITALIANO = '1'
      expect(con('en')).toBe('es')
      expect(con('it')).toBe('it')
    } finally {
      if (antes.en === undefined) delete process.env.IDIOMA_INGLES
      else process.env.IDIOMA_INGLES = antes.en
      if (antes.it === undefined) delete process.env.IDIOMA_ITALIANO
      else process.env.IDIOMA_ITALIANO = antes.it
    }
  })

  // El navegador no ve `IDIOMA_ITALIANO`: la pagina de error global se fia
  // del `lang` que ya puso el servidor, sin volver a filtrar por interruptor.
  it('la pagina de error global respeta el `lang` del servidor, tambien el italiano', async () => {
    const antes = process.env.IDIOMA_ITALIANO
    delete process.env.IDIOMA_ITALIANO
    try {
      vi.stubGlobal('document', { documentElement: { lang: 'it' } })
      const { default: ErrorGlobal } = await import('../../app/global-error')
      const html = renderToStaticMarkup(createElement(ErrorGlobal, { error: new Error('x'), reset: () => {} }))
      expect(html).toContain('<html lang="it">')
    } finally {
      vi.unstubAllGlobals()
      if (antes !== undefined) process.env.IDIOMA_ITALIANO = antes
    }
  })
})

// Costura 2 (2026-11-02): un `formatFecha` o un `formatMonto` sin idioma no
// deja ninguna FRASE espanola, solo su formato (dd/mm/aaaa, «20 de octubre
// de 2026», «02-nov», «a. m.», «$ 1,000.00» sin MX$). El barrido de frases
// no lo ve; el ayudante comun (`lib/i18n/guardias-ingles.ts`) si, tambien en
// los `title`, `aria-label`, `placeholder` y `alt`.
describe('lote CUENTA Y SHELL · en ingles, ninguna fecha, hora ni importe con formato espanol', () => {
  for (const p of PANTALLAS) {
    it(p.nombre, async () => {
      expect(huellasDeFormatoEspanol(await p.pintar('en'))).toEqual([])
    })
  }
})

// ============================================================================
//  LOTE L5 DEL ITALIANO (2026-11-03) · las mismas pantallas, en italiano.
//  Con el italiano ENCENDIDO (los Server Components leen la cookie con
//  `idiomasActivos()`). Por pantalla: ninguna frase espanola ni inglesa de
//  los diccionarios del lote (`culpablesEnItaliano`: la inglesa seria una
//  clave sin traducir que cae al ingles) y ningun formato ajeno.
// ============================================================================
describe('lote L5 · CUENTA Y SHELL en ITALIANO', () => {
  beforeEach(() => {
    process.env.IDIOMA_ITALIANO = '1'
  })
  afterEach(() => {
    delete process.env.IDIOMA_ITALIANO
  })

  async function diccionariosDelLote() {
    const { ES_CUENTA, EN_CUENTA, IT_CUENTA } = await import('./textos/cuenta')
    const { ES_SHELL, EN_SHELL, IT_SHELL } = await import('./textos/shell')
    const { ES_COMPARTIDOS, EN_COMPARTIDOS, IT_COMPARTIDOS } = await import('./textos/compartidos')
    const { ES_ADMIN, EN_ADMIN, IT_ADMIN } = await import('./textos/admin')
    const { ES_NOTIFICACIONES, EN_NOTIFICACIONES, IT_NOTIFICACIONES } = await import('./textos/notificaciones')
    const { DICCIONARIOS, IT_PARCIAL } = await import('./diccionario')
    const { clavesBase } = await import('./cobertura-italiano')
    const base = (d: Record<string, string>) => Object.fromEntries(clavesBase().map((k) => [k, d[k]]))
    return {
      es: { ...ES_CUENTA, ...ES_SHELL, ...ES_COMPARTIDOS, ...ES_ADMIN, ...ES_NOTIFICACIONES, ...base(DICCIONARIOS.es) },
      en: { ...EN_CUENTA, ...EN_SHELL, ...EN_COMPARTIDOS, ...EN_ADMIN, ...EN_NOTIFICACIONES, ...base(DICCIONARIOS.en) },
      it: {
        ...IT_CUENTA, ...IT_SHELL, ...IT_COMPARTIDOS, ...IT_ADMIN, ...IT_NOTIFICACIONES,
        ...base(IT_PARCIAL as Record<string, string>),
      } as Partial<Record<string, string>>,
    }
  }

  for (const p of PANTALLAS) {
    it(p.nombre, async () => {
      const crudo = await p.pintar('it')
      vi.unstubAllGlobals()
      const dic = await diccionariosDelLote()
      expect(culpablesEnItaliano(crudo, dic, { ignorar: DATOS_IT })).toEqual([])
      expect(huellasEnItaliano(crudo)).toEqual([])
    })
  }

  it('la pagina de error global y el `_error` salen en italiano', async () => {
    vi.stubGlobal('document', { documentElement: { lang: 'it' } })
    const { default: ErrorGlobal } = await import('../../app/global-error')
    const html = renderToStaticMarkup(createElement(ErrorGlobal, { error: new Error('x'), reset: () => {} }))
    expect(html).toContain('<html lang="it">')
    expect(html).toContain('Il sistema non è disponibile in questo momento')
    const { default: Err } = await import('../../pages/_error')
    expect(renderToStaticMarkup(createElement(Err, { statusCode: 404, idioma: 'it' }))).toContain('Pagina non trovata')
  })
})

// Datos de las pruebas que no son texto de la interfaz.
// «Operación» es la etiqueta de prueba de un papel que NO es la de la migracion: es dato.
const DATOS_IT = ['Pantalla Reforma', 'Verano Refrescos', 'Propuesta Verano', 'Pago registrado', 'Operación']

// ============================================================================
//  LOTE L5 DEL PORTUGUES (2026-11-05) · las mismas pantallas, en portugues.
//  Con el portugues ENCENDIDO. El barrido del italiano sirve tal cual: en un
//  HTML portugues no puede quedar una frase espanola de los diccionarios del
//  lote (en portugues, una clave que cae al ESPANOL: no se veria a simple
//  vista) ni una inglesa, y ningun formato ajeno (`huellasEnPortugues`).
// ============================================================================
describe('lote L5 · CUENTA Y SHELL en PORTUGUES', () => {
  beforeEach(() => {
    process.env.IDIOMA_PORTUGUES = '1'
  })
  afterEach(() => {
    delete process.env.IDIOMA_PORTUGUES
  })

  async function diccionariosDelLote() {
    const { ES_CUENTA, EN_CUENTA, PT_CUENTA } = await import('./textos/cuenta')
    const { ES_SHELL, EN_SHELL, PT_SHELL } = await import('./textos/shell')
    const { ES_COMPARTIDOS, EN_COMPARTIDOS, PT_COMPARTIDOS } = await import('./textos/compartidos')
    const { ES_ADMIN, EN_ADMIN, PT_ADMIN } = await import('./textos/admin')
    const { ES_NOTIFICACIONES, EN_NOTIFICACIONES, PT_NOTIFICACIONES } = await import('./textos/notificaciones')
    const { DICCIONARIOS, PT_PARCIAL } = await import('./diccionario')
    const { clavesBasePortugues } = await import('./cobertura-portugues')
    const base = (d: Record<string, string>) => Object.fromEntries(clavesBasePortugues().map((k) => [k, d[k]]))
    return {
      es: { ...ES_CUENTA, ...ES_SHELL, ...ES_COMPARTIDOS, ...ES_ADMIN, ...ES_NOTIFICACIONES, ...base(DICCIONARIOS.es) },
      en: { ...EN_CUENTA, ...EN_SHELL, ...EN_COMPARTIDOS, ...EN_ADMIN, ...EN_NOTIFICACIONES, ...base(DICCIONARIOS.en) },
      it: {
        ...PT_CUENTA, ...PT_SHELL, ...PT_COMPARTIDOS, ...PT_ADMIN, ...PT_NOTIFICACIONES,
        ...base(PT_PARCIAL as Record<string, string>),
      } as Partial<Record<string, string>>,
    }
  }

  for (const p of PANTALLAS) {
    it(p.nombre, async () => {
      const crudo = await p.pintar('pt')
      vi.unstubAllGlobals()
      const dic = await diccionariosDelLote()
      expect(culpablesEnItaliano(crudo, dic, { ignorar: DATOS_IT })).toEqual([])
      expect(huellasEnPortugues(crudo)).toEqual([])
    })
  }

  it('la pagina de error global y el `_error` salen en portugues', async () => {
    vi.stubGlobal('document', { documentElement: { lang: 'pt-BR' } })
    const { default: ErrorGlobal } = await import('../../app/global-error')
    const html = renderToStaticMarkup(createElement(ErrorGlobal, { error: new Error('x'), reset: () => {} }))
    expect(html).toContain('<html lang="pt-BR">')
    expect(html).toContain('O sistema não está disponível no momento')
    const { default: Err } = await import('../../pages/_error')
    expect(renderToStaticMarkup(createElement(Err, { statusCode: 404, idioma: 'pt' }))).toContain('Página não encontrada')
  })
})

// ============================================================================
//  SEGUIMIENTO (17/11) · lo que la liga NO debe ensenar. Los casos de arriba
//  prueban lo que sale; estos, lo que no: el nombre de la imprenta (oculto por
//  omision), los folios y estatus internos, y el «termino» de una campana que
//  sigue corriendo.
// ============================================================================
describe('seguimiento en la liga · lo que no se ve', () => {
  it('sin nombre de la imprenta no hay «Imprime» ni hueco, ni folios ni estatus crudos', async () => {
    const html = texto(await pintarConSeguimiento('es', SEG_OOH))
    expect(html).not.toContain('Imprime')
    expect(html).not.toContain('IMP-77')
    expect(html).not.toContain('EN_PRODUCCION')
    expect(html).not.toContain('IMPRESO')
  })
  it('con el nombre encendido se dice UNA vez', async () => {
    const seg = { ...SEG_OOH, proveedores: ['Gráficos del Valle'], imprenta: SEG_OOH.imprenta.map((o) => ({ ...o, proveedor: 'Gráficos del Valle' })) }
    const html = texto(await pintarConSeguimiento('es', seg))
    expect(html.split('Imprime: Gráficos del Valle').length - 1).toBe(1)
  })
  it('exactamente un paso con aria-current', async () => {
    const html = await pintarConSeguimiento('es', SEG_OOH)
    expect(html.split('aria-current="step"').length - 1).toBe(1)
  })
  // 18/11 · pedido del dueño: «el pipeline debe de ser en horizontal en la
  // liga». Horizontal SIEMPRE (también en el teléfono): en angosto se desplaza
  // DENTRO de su caja, nunca la página entera.
  it('la línea de pasos es horizontal y se desplaza dentro de su propia caja', async () => {
    const html = await pintarConSeguimiento('es', SEG_OOH)
    const ol = /<ol[^>]*data-orientacion="([^"]+)"[^>]*>/.exec(html)
    expect(ol?.[1]).toBe('horizontal')
    expect(ol?.[0]).toContain('flex')
    // La caja que envuelve la línea es la que hace scroll, no la página.
    expect(html).toMatch(/<div[^>]*data-pasos-scroll="1"[^>]*class="[^"]*overflow-x-auto/)
    // Seis pasos, en orden, todos en la misma fila.
    expect(html.split('data-paso=').length - 1).toBe(6)
  })
  it('horizontal conserva el estado en palabra: «Ahora» visible y el resto para el lector', async () => {
    const t = texto(await pintarConSeguimiento('es', SEG_OOH))
    expect(t).toContain('Ahora')
    expect(t).toContain('Completado')
    expect(t).toContain('Pendiente')
  })
  // ENVIO-CLIENTE (18/11) · «obvio no se puede aprobar más que por los perfiles
  // seleccionados»: la liga no ofrece aprobar ni en un botón ni en un texto.
  it('la liga con «Envía tu creativo» no expone ninguna acción de aprobar', async () => {
    for (const idioma of ['es', 'en'] as const) {
      const html = await pintarConSeguimiento(idioma, SEG_SUBIR)
      const botones = [...html.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map((m) => texto(m[1]))
      expect(botones.length).toBeGreaterThan(0)
      for (const b of botones) expect(b).not.toMatch(/aprob|approv|rechaz|reject/i)
    }
  })
  it('con un solo sitio no se pregunta, y se dice su proporción y medida', async () => {
    const seg = { ...SEG_SUBIR, pantallas: [SEG_SUBIR.pantallas[0]], envios: [] }
    const t = texto(await pintarConSeguimiento('es', seg))
    expect(t).not.toContain('¿Para qué sitio es?')
    expect(t).toContain('Proporción 16:9 · 12.9 × 7.2 m')
  })
  it('sin `puedeSubirCreativo` ni envíos, no hay tarjeta de subir', async () => {
    const t = texto(await pintarConSeguimiento('es', SEG_OOH))
    expect(t).not.toContain('Envía tu creativo')
  })
  it('corriendo no dice «terminó», y cancelada no pinta los pasos', async () => {
    expect(texto(await pintarConSeguimiento('es', SEG_HIBRIDA_AL_AIRE))).not.toContain('Tu campaña terminó')
    expect(texto(await pintarConSeguimiento('es', SEG_CANCELADA))).not.toContain('Pasos de tu campaña')
  })
  it('con seguimiento, la propuesta va plegada: sin importes a la vista', async () => {
    const html = texto(await pintarConSeguimiento('es', SEG_OOH))
    expect(html).not.toContain('Resumen económico')
    expect(html).not.toContain('Total que paga el cliente')
  })
})

// LIGA + VALLAS (dueño, 20/11) · «si es valla, cómo se ven las pantallas que
// rentará, si es más de 1; si solo es una, sin tema». La página REAL: con el
// campo `planoVallas` (solo llega con más de una) sale la tarjeta; sin él, o
// con una sola valla, la liga es la de siempre.
describe('liga · «Así se ven tus vallas»', () => {
  const PLANO = {
    sitios: [{ id: 's1', nombre: 'Muro Periférico' }],
    vallas: [
      { id: 'v1', sitioId: 's1', numero: 'V-101', cara: null, ancho: 6, alto: 3, grupoId: null, posicion: null, dobla: null },
      { id: 'v2', sitioId: 's1', numero: 'V-102', cara: null, ancho: 6, alto: 3, grupoId: null, posicion: null, dobla: null },
    ],
    grupos: [],
  }
  async function pagina(extra: Record<string, unknown>) {
    forzar(esUndef, { ...PUB, ...extra })
    const { default: Pagina } = await import('../../app/(app)/p/[id]/page')
    return texto(pintar('es', createElement(Pagina, { params: { id: 'p1' } })))
  }

  it('con dos vallas: la tarjeta, cada cuadro con su número y «Tu valla» en la leyenda, sin Libre/Ocupada', async () => {
    const t = await pagina({ planoVallas: PLANO })
    expect(t).toContain('Así se ven tus vallas')
    expect(t).toContain('>V-101<')
    expect(t).toContain('>V-102<')
    expect(t.split('>Tu valla<').length - 1).toBe(1)
    expect(t.split(', Tu valla"').length - 1).toBe(2)
    expect(t).not.toContain('>Libre<')
    expect(t).not.toContain('Ocupada')
  })

  it('sin el campo (0 o 1 valla): la liga de siempre, sin la tarjeta', async () => {
    expect(await pagina({})).not.toContain('Así se ven tus vallas')
  })

  it('aunque llegara una sola valla, no se pinta', async () => {
    const t = await pagina({ planoVallas: { ...PLANO, vallas: PLANO.vallas.slice(0, 1) } })
    expect(t).not.toContain('Así se ven tus vallas')
    expect(t).not.toContain('V-101')
  })
})
