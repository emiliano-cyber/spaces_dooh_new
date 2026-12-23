import 'server-only'
import { contarSinFoto } from '@/lib/space-eyes-sin-foto'
import { readFile } from 'node:fs/promises'
import { giroDeFoto } from '@/lib/space-eyes-marca'
import { licenciaIncluyeModulo } from '@/lib/licencia'
import { comoSeActualiza, type ComoSeActualiza } from '@/lib/space-eyes-actualizacion'
import type { FotoDeteccionSE, CampanaReporteSE, EquipoReporteSE } from '@/lib/space-eyes-reporte-campanas'

// ============================================================================
//  lib/server/space-eye.ts — Cliente de la API de Space Eye (verificación de
//  espectaculares por cámaras Android + IA). REST + JWT.
//
//  Space Eye es la "visión de inteligencia artificial" de las pantallas: cada
//  espectacular tiene un teléfono que captura fotos y las verifica contra la
//  creatividad. Aquí lo consumimos server-to-server para mostrar, en la ficha de
//  la pantalla, la cámara real (foto, estado del dispositivo y dictamen IA) en
//  vez de una imagen de demostración.
//
//  El enlace pantalla↔cámara es por código: sitios.codigo_proveedor == device.
//  billboard_code. Credenciales SOLO por env (nunca al cliente).
// ============================================================================

const BASE = process.env.SPACE_EYE_BASE_URL ?? ''

// Llave de servicio de ESTA instancia. Sustituye al usuario/contraseña con el
// que se entraba antes, y no es un detalle de forma: esa cuenta era la de
// administración de Space Eye y veía la flota COMPLETA, o sea las cámaras de
// todos los clientes. La llave solo alcanza los equipos de su dueño, así que el
// aislamiento entre instancias lo hace el servidor y no la suerte de que los
// códigos de sitio no se repitan.
//
// No caduca, es de solo lectura y se revoca desde Space Eye. Por eso se fue
// tambien todo el manejo de token: no hay login, ni caché, ni reintento por 401.
const KEY = process.env.SPACE_EYE_KEY ?? ''

// La integración está activa solo si hay URL y llave configuradas.
export function spaceEyeHabilitado(): boolean {
  return !!(BASE && KEY)
}

// ─── El estado del módulo para esta empresa ─────────────────────────────────
//
// Lo que decide qué ve el usuario al entrar a Space Eyes:
//   - 'no_contratado': la empresa no tiene Space Eyes → la demostración, nunca
//     una pantalla vacía o con errores. Hoy es "no hay Space Eye configurado";
//     cuando la licencia traiga módulos (ADR 0041, etapa 4) también contará eso.
//   - 'sin_respuesta': lo tiene, pero su servidor de cámaras no contesta ahora
//     (caído, reiniciando, actualizándose) → un aviso claro, no errores sueltos.
//   - 'activo'.
//
// La salud se pregunta a /health con un tope de 3 s y se recuerda 30 s: entrar a
// cada pantalla del módulo no debe sumar una espera ni una petición por clic.
export type EstadoModulo = 'activo' | 'no_contratado' | 'sin_respuesta'

let saludCache: { en: number; ok: boolean } | null = null
const SALUD_TTL_MS = 30_000

// La misma ruta que lee el layout para la banda de vencimiento.
const RUTA_LICENCIA = process.env.LICENCIA_JSON ?? '/etc/space-os/licencia/licencia.json'

async function leerLicencia(): Promise<string | null> {
  try {
    return await readFile(RUTA_LICENCIA, 'utf8')
  } catch {
    return null
  }
}

export async function estadoDelModulo(): Promise<EstadoModulo> {
  if (!spaceEyeHabilitado()) return 'no_contratado'
  // Si la empresa tiene licencia, la licencia decide: desactivar el modulo
  // muestra la demostracion, sin borrar equipos ni historial (siguen en su
  // Space Eye, trabajando). Sin licencia, manda la configuracion.
  if (licenciaIncluyeModulo(await leerLicencia(), 'space-eyes') === false) return 'no_contratado'
  const ahora = Date.now()
  if (saludCache && ahora - saludCache.en < SALUD_TTL_MS) return saludCache.ok ? 'activo' : 'sin_respuesta'
  let ok = false
  try {
    const r = await fetch(`${BASE}/health`, { cache: 'no-store', signal: AbortSignal.timeout(3000) })
    ok = r.ok
  } catch {
    ok = false
  }
  saludCache = { en: ahora, ok }
  return ok ? 'activo' : 'sin_respuesta'
}

// GET autenticado con la llave de la instancia.
async function api<T>(path: string): Promise<T> {
  const r = await fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${KEY}` } })
  if (!r.ok) throw new Error(`Space Eye: ${path} → ${r.status}`)
  return (await r.json()) as T
}

// ─── Tipos de respuesta que exponemos a la app ──────────────────────────────
export interface VisionDispositivo {
  nombre: string
  online: boolean
  bateriaPct: number | null
  senalDbm: number | null
  ultimaConexion: string | null
  modelo: string | null
  estatus: string | null
}
export interface VisionFoto {
  url: string
  tomadaEn: string | null
  ancho: number | null
  alto: number | null
  verificacionEstatus: string | null // pending | verified | ...
  esCorrecta: boolean | null
  score: number | null
  gps: { lat: number; lng: number } | null
}
export interface VisionSitio {
  disponible: boolean
  // Motivo cuando no hay cámara/datos: 'no_configurado' | 'sin_camara'
  motivo?: string
  dispositivo?: VisionDispositivo
  foto?: VisionFoto | null
}

interface SEDevice {
  id: number
  name: string
  billboard_code: string | null
  online: number | boolean
  battery_pct: number | null
  signal_dbm: number | null
  last_seen_at: string | null
  model: string | null
  status: string | null
}
interface SEPhoto {
  device_id: number
  storage_path: string
  /** La miniatura de 400 px que Space Eye guarda al recibir la foto. */
  thumbnail_path?: string | null
  taken_at: string | null
  width: number | null
  height: number | null
  // DECIMAL en MySQL: Space Eye las entrega como TEXTO ("19.43260000").
  gps_lat: number | string | null
  gps_lng: number | string | null
  verification_status: string | null
  is_correct: boolean | null
  verification_score: number | null
  /** Cuánto hay que girar la foto para verla derecha (la guarda el equipo). */
  display_rotation?: number | string | null
  /** De dónde salió: scheduled, on_demand, campana, falla… (ENUM de Space Eye). */
  source?: string | null
  /** De QUÉ campaña es la prueba. Space Eye lo manda desde la migración 024. */
  campaign_name?: string | null
}

// Devuelve la visión (cámara + IA) de la pantalla cuyo código de proveedor
// coincide con el billboard_code de un dispositivo Space Eye.
export async function visionDeCodigo(codigoProveedor: string | null | undefined): Promise<VisionSitio> {
  if (!spaceEyeHabilitado()) return { disponible: false, motivo: 'no_configurado' }
  const codigo = (codigoProveedor ?? '').trim().toLowerCase()
  if (!codigo) return { disponible: false, motivo: 'sin_camara' }

  const { devices } = await api<{ devices: SEDevice[] }>('/api/devices')
  const dev = devices.find((d) => (d.billboard_code ?? '').trim().toLowerCase() === codigo)
  if (!dev) return { disponible: false, motivo: 'sin_camara' }

  // Última foto de ese dispositivo (la más reciente). El parámetro es
  // `device_id`: con `device` el backend lo ignoraba y devolvía las fotos de la
  // flota entera, y lo único que salvaba la situación era el filtro de abajo.
  // Se deja el filtro igual, como red.
  let foto: SEPhoto | undefined
  try {
    const { photos } = await api<{ photos: SEPhoto[] }>(`/api/photos?device_id=${dev.id}&limit=5`)
    foto = photos.filter((p) => p.device_id === dev.id)[0]
  } catch {
    /* si falla la foto, igual devolvemos el estado del dispositivo */
  }

  return {
    disponible: true,
    dispositivo: {
      nombre: dev.name,
      online: !!dev.online,
      bateriaPct: dev.battery_pct ?? null,
      senalDbm: dev.signal_dbm ?? null,
      ultimaConexion: dev.last_seen_at ?? null,
      modelo: dev.model ?? null,
      estatus: dev.status ?? null,
    },
    foto: foto
      ? {
          // Por el proxy, igual que el módulo: esta sección ya existía y tenía
          // el mismo fallo esperando en producción —una página HTTPS no carga
          // una imagen HTTP—, solo que nadie lo había visto porque nunca se
          // desplegó.
          url: urlDeFoto(foto.storage_path),
          tomadaEn: foto.taken_at,
          ancho: foto.width,
          alto: foto.height,
          verificacionEstatus: foto.verification_status,
          esCorrecta: foto.is_correct,
          score: foto.verification_score != null ? Number(foto.verification_score) : null,
          gps: gpsDeFoto(foto),
        }
      : null,
  }
}

// ════════════════════════════════════════════════════════════════════════════
//  EL MÓDULO Space Eyes — la flota, no una pantalla
// ----------------------------------------------------------------------------
//  Lo de arriba responde una pregunta concreta: «de esta pantalla, ¿qué ve su
//  cámara?». Lo de abajo es el módulo del menú, que empieza por la otra punta:
//  todos los equipos de la instancia, y de ahí a uno.
//
//  Todo sale de la MISMA llave de servicio, así que el alcance no se decide
//  aquí: el servidor de Space Eye solo entrega los equipos de su dueño. Esta
//  parte no puede ampliar lo que se ve, solo presentarlo.
// ════════════════════════════════════════════════════════════════════════════

export interface SEEquipoResumen {
  id: number
  nombre: string
  codigoPantalla: string | null
  empresa: string | null
  modelo: string | null
  online: boolean
  bateriaPct: number | null
  senalDbm: number | null
  redTipo: string | null
  ultimaConexion: string | null
  estatus: string | null
  ultimaFoto: { url: string; miniatura: string; tomadaEn: string | null; giro: number } | null
  /** Si se actualiza sin que nadie toque el equipo (ver lib/space-eyes-actualizacion). */
  actualizacion: ComoSeActualiza
  /**
   * La falla ABIERTA de este equipo, si tiene alguna, para que la lista avise
   * sin que haya que entrar a mirar. Es la mas ANTIGUA de las abiertas: la que
   * lleva mas tiempo sin arreglarse es la que urge, no la ultima que entro.
   */
  falla?: FallaAbierta | null
}

/** Lo justo para avisar en una tarjeta; el detalle vive en Fallas. */
export interface FallaAbierta {
  id: number
  nombre: string
  donde: string
  desde: string
  /** Cuantas abiertas tiene el equipo en total, contando esta. */
  cuantas: number
}

export interface SEEquipoDetalle extends SEEquipoResumen {
  uid: string | null
  versionApp: string | null
  fabricante: string | null
  direccion: string | null
  bateriaTemp: number | null
  equipoTemp: number | null
  redOperador: string | null
  cargando: boolean | null
  almacenamientoLibreMb: number | null
  datos: { movilMes: number | null; wifiMes: number | null } | null
  fotos: SEFotoModulo[]
}

export interface SEFotoModulo {
  url: string
  tomadaEn: string | null
  ancho: number | null
  alto: number | null
  origen: string | null
  /** El nombre de la campaña cuando `origen` es 'campana'; si no, null. */
  campana: string | null
  verificacionEstatus: string | null
  esCorrecta: boolean | null
  score: number | null
  gps: { lat: number; lng: number } | null
  giro: number
  /** La miniatura: lo que se pinta primero y en las tiras de recientes. */
  miniatura: string
}

interface SEDeviceFila extends SEDevice {
  owner?: string | null
  device_uid?: string | null
  app_version?: string | null
  app_version_code?: number | null
  device_owner?: number | boolean | null
  app_actualiza_sola?: number | boolean | null
  app_actualiza_motivo?: string | null
  manufacturer?: string | null
  address?: string | null
  network_type?: string | null
}

// ─── Las fotos se sirven POR NOSOTROS, no por Space Eye ────────────────────
//
// Esta aplicación va por HTTPS y Space Eye puede ir por HTTP: un navegador NO
// carga una imagen http dentro de una página https, la bloquea sin avisar. Así
// que lo que viaja al cliente es SIEMPRE una ruta nuestra, y el proxy
// (`/api/space-eyes/foto`) trae los bytes por detrás. Ver el comentario de esa
// ruta para el porqué completo.
//
// Se guarda solo el camino (`/storage/...` con su firma), nunca la dirección de
// Space Eye: el navegador no tiene por qué aprenderla.
export function urlDeFoto(storagePath: string): string {
  return `/spaces-dooh/api/space-eyes/foto/?p=${encodeURIComponent(storagePath)}`
}

/**
 * La miniatura de una foto (400 px, unos 30 KB), o la foto si no la tiene.
 * Abrir una ficha bajaba seis fotos completas del celular (2-5 MB cada una)
 * solo para pintar recuadros de 56 px: con 1 GB de servidor tardaba segundos
 * (g500, 11/10/2026).
 */
export function miniaturaDe(f: { storage_path: string; thumbnail_path?: string | null }): string {
  return urlDeFoto(f.thumbnail_path || f.storage_path)
}

/** La dirección real, que solo se usa del lado del servidor. */
export function urlAbsolutaDeFoto(storagePath: string): string {
  return `${BASE}${storagePath}`
}

function resumen(d: SEDeviceFila, foto?: SEPhoto, falla?: FallaAbierta | null): SEEquipoResumen {
  return {
    id: d.id,
    nombre: d.name,
    codigoPantalla: d.billboard_code ?? null,
    empresa: d.owner ?? null,
    modelo: d.model ?? null,
    online: !!d.online,
    bateriaPct: d.battery_pct ?? null,
    senalDbm: d.signal_dbm ?? null,
    redTipo: d.network_type ?? null,
    ultimaConexion: d.last_seen_at ?? null,
    estatus: d.status ?? null,
    ultimaFoto: foto
      ? { url: urlDeFoto(foto.storage_path), miniatura: miniaturaDe(foto), tomadaEn: foto.taken_at, giro: giroDeFoto(foto) }
      : null,
    actualizacion: comoSeActualiza({
      app_version: d.app_version ?? null,
      app_version_code: d.app_version_code ?? null,
      device_owner: d.device_owner ?? null,
      app_actualiza_sola: d.app_actualiza_sola ?? null,
      app_actualiza_motivo: d.app_actualiza_motivo ?? null,
    }),
    falla: falla ?? null,
  }
}

/**
 * La última foto de cada equipo.
 *
 * Space Eye 23-dic-2026 en adelante la da directo (`/api/photos/ultimas`): una
 * por equipo, por su índice. Uno anterior no conoce la ruta y se vuelve a lo de
 * antes —las 60 más recientes de la flota—. Si nada contesta, la lista se pinta
 * igual, sin miniaturas, con el estado de cada equipo, que es lo que de verdad
 * se viene a ver.
 */
async function ultimasFotos(): Promise<Map<number, SEPhoto>> {
  const ultimas = new Map<number, SEPhoto>()
  let photos: SEPhoto[] = []
  try {
    photos = (await api<{ photos: SEPhoto[] }>('/api/photos/ultimas')).photos
  } catch {
    try {
      photos = (await api<{ photos: SEPhoto[] }>('/api/photos?limit=60')).photos
    } catch {
      return ultimas
    }
  }
  for (const p of photos ?? []) if (!ultimas.has(p.device_id)) ultimas.set(p.device_id, p)
  return ultimas
}

/**
 * Los equipos de la instancia, con su última captura.
 *
 * Tres llamadas en paralelo y no una por equipo: con una llamada por equipo,
 * veinte cámaras serían veintiún viajes al tercero cada vez que alguien abre el
 * menú.
 */
export async function listarEquipos(): Promise<SEEquipoResumen[]> {
  if (!spaceEyeHabilitado()) return []
  // Las tres consultas A LA VEZ (23-dic-2026). Iban una tras otra y abrir
  // Dispositivos costaba la suma de las tres.
  const [{ devices }, ultimas, fallasAbiertas] = await Promise.all([
    api<{ devices: SEDeviceFila[] }>('/api/devices'),
    ultimasFotos(),
    // Si esto no contesta, la lista se pinta sin el aviso en vez de no pintarse.
    api<{ fallas: Record<string, any>[] }>('/api/fallas?estado=abierta&limit=500')
      .then((r) => r.fallas ?? [])
      .catch(() => [] as Record<string, any>[]),
  ])

  // Las fallas ABIERTAS de la flota, en una sola consulta.
  //
  // Va aqui y no en cada tarjeta porque una pantalla caida es justo lo que hay
  // que ver SIN entrar: el correo avisa una vez y de noche no lo lee nadie; el
  // aviso en la lista sigue ahi a la manana siguiente, y se va solo cuando la
  // falla se recupera.
  const abiertas = new Map<number, FallaAbierta>()
  for (const f of fallasAbiertas) {
    // El estado se comprueba AQUI aunque ya se pidio filtrado. En la
    // demostracion, `datosDemo('fallas')` devuelve el historial ENTERO e
    // ignora la consulta: sin esto, cada equipo con una falla vieja ya
    // recuperada saldria marcado en rojo como si estuviera caido ahora.
    if (f.estado !== 'abierta') continue
    const did = Number(f.device_id)
    if (!Number.isFinite(did)) continue
    const ya = abiertas.get(did)
    const desde = String(f.detectada_en)
    // Se queda la MAS ANTIGUA, y se cuentan todas.
    if (!ya || desde < ya.desde) {
      abiertas.set(did, {
        id: Number(f.id),
        nombre: String(f.nombre ?? f.tipo),
        donde: dondeDeFalla(f as any),
        desde,
        cuantas: (ya?.cuantas ?? 0) + 1,
      })
    } else {
      ya.cuantas += 1
    }
  }

  return devices.map((d) => resumen(d, ultimas.get(d.id), abiertas.get(d.id)))
}

/** Un equipo con todo lo que la ficha enseña, incluidas sus últimas fotos. */
/**
 * La ubicacion de una foto, SIEMPRE como numeros. Space Eye guarda el GPS en
 * columnas DECIMAL y mysql2 las entrega como texto: la ficha del equipo hace
 * `gps.lat.toFixed(5)` y con texto la pagina entera tronaba («Application
 * error») en cuanto un telefono mandaba su ubicacion (g500, 09/10/2026).
 */
export function gpsDeFoto(f: { gps_lat?: unknown; gps_lng?: unknown }): { lat: number; lng: number } | null {
  if (f.gps_lat == null || f.gps_lng == null || f.gps_lat === '' || f.gps_lng === '') return null
  const lat = Number(f.gps_lat)
  const lng = Number(f.gps_lng)
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null
}

export async function equipoDetalle(id: number): Promise<SEEquipoDetalle | null> {
  if (!spaceEyeHabilitado()) return null

  let d: { device: SEDeviceFila; latest_status: any; data_usage: any }
  try {
    d = await api<{ device: SEDeviceFila; latest_status: any; data_usage: any }>(`/api/devices/${id}`)
  } catch {
    // Un equipo de otro dueño contesta 404 igual que uno que no existe, y así se
    // trata aquí: la ficha dice «no encontrado», nunca «no es tuyo».
    return null
  }

  let fotos: SEPhoto[] = []
  try {
    const r = await api<{ photos: SEPhoto[] }>(`/api/photos?device_id=${id}&limit=24`)
    fotos = r.photos.filter((p) => p.device_id === id)
  } catch {
    fotos = []
  }

  const s = d.latest_status ?? {}
  const u = d.data_usage ?? null
  return {
    ...resumen(d.device, fotos[0]),
    // El estado más reciente es más fresco que el resumen de la lista.
    bateriaPct: s.battery_pct ?? d.device.battery_pct ?? null,
    senalDbm: s.signal_dbm ?? d.device.signal_dbm ?? null,
    redTipo: s.network_type ?? d.device.network_type ?? null,
    uid: d.device.device_uid ?? null,
    versionApp: d.device.app_version ?? null,
    fabricante: d.device.manufacturer ?? null,
    direccion: d.device.address ?? null,
    bateriaTemp: s.battery_temp ?? null,
    equipoTemp: s.cpu_temp ?? null,
    redOperador: s.network_operator ?? null,
    cargando: s.battery_charging == null ? null : !!s.battery_charging,
    almacenamientoLibreMb: s.storage_free_mb ?? null,
    datos: u ? { movilMes: u.data_mobile_month ?? null, wifiMes: u.data_wifi_month ?? null } : null,
    fotos: fotos.map((p) => ({
      url: urlDeFoto(p.storage_path),
      miniatura: miniaturaDe(p),
      tomadaEn: p.taken_at,
      ancho: p.width,
      alto: p.height,
      origen: p.source ?? null,
      campana: p.campaign_name ?? null,
      verificacionEstatus: p.verification_status,
      esCorrecta: p.is_correct,
      score: p.verification_score != null ? Number(p.verification_score) : null,
      gps: gpsDeFoto(p),
      giro: giroDeFoto(p),
    })),
  }
}

/**
 * Pedirle una foto AHORA a un equipo.
 *
 * Va por una ruta propia de Space Eye (`/api/eyes/devices/:id/captura`) que
 * solo sabe hacer eso: el tipo de orden no es un parámetro.
 *
 * OJO, corregido el 06/10: este comentario decía que era «lo ÚNICO que esta
 * integración escribe» y que desde aquí no se podía reiniciar un equipo ni
 * abrirle la transmisión. Dejó de ser verdad con la puerta del módulo completo
 * (ADR 0045, `reenviarASpaceEye`): por `/api/space-eyes/se` pasan también
 * órdenes —reiniciar la app o el equipo, actualizar, abrir y cerrar el vivo—,
 * la cámara, la programación y las campañas, todo con `inventario.crear`. Qué
 * órdenes pasan de ESTE lado lo decide la lista `ORDENES` de esa ruta; que
 * Space Eye las acepte depende de lo que permita la llave de la instancia, y
 * eso vive en el servidor de Space Eye, no aquí.
 *
 * `en_linea: false` no es un error: la orden queda encolada y el equipo la
 * recoge cuando vuelva. La interfaz lo dice en vez de fingir que viene en
 * camino.
 */
export async function pedirCaptura(id: number): Promise<{ orden: number; enLinea: boolean }> {
  if (!spaceEyeHabilitado()) throw new Error('Space Eye no está configurado')
  const r = await fetch(`${BASE}/api/eyes/devices/${id}/captura`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}` },
  })
  if (!r.ok) throw new Error(`Space Eye: no se pudo pedir la foto (${r.status})`)
  const d = (await r.json()) as { orden: number; en_linea: boolean }
  return { orden: d.orden, enLinea: !!d.en_linea }
}

export interface SEPuntoTelemetria {
  bucket: string
  samples: number
  battery_pct: number | null
  signal_dbm: number | null
  battery_temp: number | null
  cpu_temp: number | null
}
export interface SEAlertaTelemetria {
  level: 'critical' | 'warning' | string
  type: string
  message: string
  value: number | null
}
export interface SETelemetria {
  desde: string
  hasta: string
  muestras: number
  bateriaMin: number | null
  senalMin: number | null
  alertas: SEAlertaTelemetria[]
  serie: SEPuntoTelemetria[]
}

/**
 * Histórico del equipo, por hora: batería, señal y temperaturas.
 *
 * Por hora y no crudo a propósito: el equipo reporta cada ~60 s, así que una
 * semana cruda son diez mil puntos para dibujar una línea de 300 píxeles. El
 * servidor ya sabe promediar por hora, y de paso el mínimo de cada hora —que es
 * el dato que importa: una batería que TOCÓ el 8% a las 4 de la mañana no se ve
 * en un promedio.
 */
export async function telemetriaDeEquipo(id: number, horas = 24): Promise<SETelemetria | null> {
  if (!spaceEyeHabilitado()) return null
  const desde = new Date(Date.now() - horas * 3600_000).toISOString()
  const q = new URLSearchParams({ granularity: 'hour', from: desde })
  try {
    const d = await api<{
      range: { from: string; to: string }
      summary: Record<string, unknown>
      alerts: SEAlertaTelemetria[]
      series: Record<string, unknown>[]
    }>(`/api/devices/${id}/telemetry?${q.toString()}`)

    const num = (v: unknown) => (v == null ? null : Number(v))
    return {
      desde: d.range.from,
      hasta: d.range.to,
      muestras: Number(d.summary?.samples ?? 0),
      // El PEOR valor del rango, no el promedio: es lo que decide si hay que ir
      // al sitio.
      bateriaMin: num(d.summary?.battery_pct_min),
      senalMin: num(d.summary?.signal_dbm_min),
      alertas: d.alerts ?? [],
      serie: (d.series ?? []).map((p) => ({
        bucket: String(p.bucket ?? ''),
        samples: Number(p.samples ?? 0),
        // En las series por hora se toma el MÍNIMO de batería y señal por el
        // mismo motivo, y si el servidor no lo manda se cae al promedio.
        battery_pct: num(p.battery_pct_min ?? p.battery_pct),
        signal_dbm: num(p.signal_dbm_min ?? p.signal_dbm),
        battery_temp: num(p.battery_temp_max ?? p.battery_temp),
        cpu_temp: num(p.cpu_temp_max ?? p.cpu_temp),
      })),
    }
  } catch {
    // El histórico es información secundaria: si no llega, la ficha se pinta
    // igual y la tarjeta lo dice. No puede tumbar la pantalla.
    return null
  }
}

// ════════════════════════════════════════════════════════════════════════════
//  ALTA DE UN EQUIPO NUEVO, desde aquí
// ----------------------------------------------------------------------------
//  Un equipo se da de alta SOLO: se instala el agente, arranca, se registra y
//  aparece en la lista. Lo que esta pantalla tiene que resolver son las dos
//  cosas que no se resuelven solas: de dónde se baja el instalador de cada tipo
//  de equipo, y con qué credencial nace asignado a esta empresa.
//
//  EL TESTIGO DE ALTA VIENE DEL ENTORNO, no se pide al vuelo. Es una credencial
//  de despliegue, igual que `SPACE_EYE_KEY`: se crea una vez en Space Eye para
//  esta instancia y se pone aquí. La alternativa —que la instancia pudiera
//  FABRICAR testigos por su cuenta— convertiría una llave de solo lectura en
//  una fábrica de credenciales, que es exactamente lo que la separación entre
//  «llave de lectura» y «testigo de alta» existe para impedir.
//
//  Un testigo NO lee nada: solo sirve para que un equipo nuevo diga de quién es.
// ════════════════════════════════════════════════════════════════════════════

const TESTIGO = process.env.SPACE_EYE_PROVISION_TOKEN ?? ''

export interface SEDescarga {
  url: string
  version: string | null
  bytes: number | null
  publicado: string | null
  sha256: string | null
}
export interface SEInfoAlta {
  // Solo el prefijo del testigo viaja por omisión: es lo que se puede enseñar
  // en pantalla sin repartir la credencial.
  testigo: { hay: boolean; prefijo: string }
  empresa: string | null
  servidor: string
  apk: SEDescarga | null
  agentePc: SEDescarga | null
  agentePi: SEDescarga | null
}

// ─── Los instaladores se bajan POR ESTA aplicación (revisión del 06/10) ─────
//
// El botón apuntaba directo a `${BASE}/space-eye.apk`, y BASE hoy es HTTP
// plano. En una instancia (HTTPS) Chrome BLOQUEA una descarga insegura que sale
// de una página segura: el APK no se bajaba en producción y en local sí. Y desde
// la wifi de un cliente, alguien en esa red podía cambiar el binario que se
// instala en un equipo con cámara. Es el mismo motivo por el que existe
// `/api/space-eyes/foto`. El navegador baja de aquí; el tramo hasta Space Eye
// queda entre los dos servidores.
//
// Lista CERRADA: el tipo que llega por la URL elige una entrada de aquí y nunca
// se pega a una ruta, así que no hay forma de pedirle a Space Eye otro archivo.
export const INSTALADORES = {
  apk: { manifiesto: 'space-eye.json', archivo: 'space-eye.apk' },
  'agente-pc': { manifiesto: 'space-eye-agente.json', archivo: 'SpaceEyeAgente.exe' },
  'agente-pi': { manifiesto: 'space-eye-pi-agent.json', archivo: 'space-eye-pi-agent.tar.gz' },
  // Sin manifiesto: lo necesita solo la vista en vivo del agente de Windows.
  ffmpeg: { manifiesto: null, archivo: 'ffmpeg.exe' },
} as const
export type TipoInstalador = keyof typeof INSTALADORES

export function esTipoInstalador(t: string): t is TipoInstalador {
  return Object.prototype.hasOwnProperty.call(INSTALADORES, t)
}

export function urlDeDescarga(tipo: TipoInstalador): string {
  return `/spaces-dooh/api/space-eyes/descarga/${tipo}/`
}

/** Pide el instalador a Space Eye. Devuelve su Response tal cual (el llamador mira `ok`). */
export async function bajarInstalador(tipo: TipoInstalador): Promise<Response> {
  return fetch(`${BASE}/${INSTALADORES[tipo].archivo}`, { cache: 'no-store' })
}

/** Los manifiestos son públicos (los sirve el mismo servidor, sin sesión). */
async function manifiesto(archivo: string, tipo: TipoInstalador): Promise<SEDescarga | null> {
  try {
    const r = await fetch(`${BASE}/${archivo}`, { cache: 'no-store' })
    if (!r.ok) return null
    const d = (await r.json()) as Record<string, unknown>
    return {
      url: urlDeDescarga(tipo),
      version: d.version != null ? String(d.version) : null,
      bytes: d.bytes != null ? Number(d.bytes) : null,
      publicado: d.publicado != null ? String(d.publicado) : null,
      sha256: d.sha256 != null ? String(d.sha256) : null,
    }
  } catch {
    return null
  }
}

export async function infoDeAlta(): Promise<SEInfoAlta> {
  // De quién son los equipos de esta instancia. Se saca de los que ya hay en
  // vez de escribirlo en otra variable de entorno: una segunda fuente para el
  // mismo dato es una segunda fuente que se puede contradecir.
  let empresa: string | null = null
  try {
    const { devices } = await api<{ devices: { owner?: string | null }[] }>('/api/devices')
    empresa = devices.find((d) => d.owner)?.owner ?? null
  } catch {
    empresa = null
  }

  const [apk, agentePc, agentePi] = await Promise.all([
    manifiesto(INSTALADORES.apk.manifiesto, 'apk'),
    manifiesto(INSTALADORES['agente-pc'].manifiesto, 'agente-pc'),
    manifiesto(INSTALADORES['agente-pi'].manifiesto, 'agente-pi'),
  ])

  return {
    testigo: { hay: Boolean(TESTIGO), prefijo: TESTIGO ? TESTIGO.slice(0, 15) : '' },
    empresa,
    servidor: BASE,
    apk,
    agentePc,
    agentePi,
  }
}

/** El testigo completo. Se entrega aparte y solo a quien puede dar de alta. */
export function testigoCompleto(): string {
  return TESTIGO
}

// ─── Fallas de pantalla y creativos detectados ──────────────────────────────
//
// Lo que el propio equipo descubre mirando su pantalla (APK 0.15 en adelante):
// gabinetes apagados o congelados, pantalla apagada en horario, camara movida, y
// los anuncios distintos que han pasado por ella. Space Eye comprueba el dueño
// con la llave y contesta 404 por un equipo ajeno; aqui ese 404 es "no hay".

/** Como api(), pero un 404 (equipo ajeno o inexistente) devuelve null. */
async function apiOpcional<T>(path: string): Promise<T | null> {
  const r = await fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${KEY}` } })
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`Space Eye: ${path} → ${r.status}`)
  return (await r.json()) as T
}

export interface SEFalla {
  id: number
  tipo: string
  /** Como la nombra Space Eye: «Gabinete apagado», «Pantalla congelada»... */
  nombre: string
  estado: 'abierta' | 'recuperada' | 'descartada'
  /** Dónde, en palabras: «Gabinete 9 (fila 2, columna 3)», «Gabinetes 2, 5, 8 (3 de 15)», «Toda la pantalla». */
  donde: string
  confianza: number
  detectadaEn: string
  recuperadaEn: string | null
  /** 'equipo' si se cerró sola al recuperarse; 'usuario' si alguien la cerró a mano. */
  cerradaPor: string | null
  nota: string | null
  /** Ya por el proxy de fotos de esta aplicación. */
  evidencia: string | null
  evidenciaMini: string | null
  evidenciaRecuperacion: string | null
}

export interface SEPantallaEquipo {
  /** El equipo vigila su pantalla (el dueño lo enciende en Space Eye). */
  vigilando: boolean
  /** Todavía aprende cómo se ve normalmente: no avisa de fallas. */
  aprendiendo: boolean
  /** Cuántos gabinetes tiene la pantalla marcada, o null si no se ha marcado. */
  gabinetes: number | null
  horario: { inicio: string; fin: string } | null
  /** Cuándo revisó por última vez y qué concluyó. */
  ultimaRevision: { cuando: string; pantalla: string } | null
  fallas: SEFalla[]
}

function dondeDeFalla(f: { fila: number | null; columna: number | null; gabinete: number | null; detalle: any }): string {
  const lista: number[] = Array.isArray(f.detalle?.gabinetes) ? f.detalle.gabinetes : []
  if (lista.length) {
    const total = Number(f.detalle?.total) || null
    const muestra = lista.slice(0, 12).join(', ') + (lista.length > 12 ? '…' : '')
    return `Gabinetes ${muestra}${total ? ` (${lista.length} de ${total})` : ''}`
  }
  if (f.gabinete != null && f.fila != null && f.columna != null) {
    return `Gabinete ${f.gabinete} (fila ${f.fila + 1}, columna ${f.columna + 1})`
  }
  return 'Toda la pantalla'
}

export async function pantallaDeEquipo(id: number): Promise<SEPantallaEquipo | null> {
  if (!spaceEyeHabilitado()) return null
  const d = await apiOpcional<{
    pantalla: { filas: number; columnas: number; horario?: { inicio: string; fin: string } } | null
    salud: { vigilar: boolean; aprendiendo: boolean } | null
    ultimo: { ts?: number; pantalla?: string } | null
    fallas: Record<string, any>[]
  }>(`/api/devices/${id}/pantalla`)
  if (!d) return null
  const foto = (p: unknown) => (typeof p === 'string' && p ? urlDeFoto(p) : null)
  return {
    vigilando: !!d.salud?.vigilar,
    aprendiendo: !!d.salud?.aprendiendo,
    gabinetes: d.pantalla ? d.pantalla.filas * d.pantalla.columnas : null,
    horario: d.pantalla ? { inicio: d.pantalla.horario?.inicio ?? '06:00', fin: d.pantalla.horario?.fin ?? '24:00' } : null,
    ultimaRevision: d.ultimo?.ts ? { cuando: new Date(d.ultimo.ts).toISOString(), pantalla: String(d.ultimo.pantalla ?? '') } : null,
    fallas: (d.fallas ?? []).map((f) => ({
      id: Number(f.id),
      tipo: String(f.tipo),
      nombre: String(f.nombre ?? f.tipo),
      estado: f.estado,
      donde: dondeDeFalla(f as any),
      confianza: Number(f.confianza ?? 0),
      detectadaEn: String(f.detectada_en),
      recuperadaEn: f.recuperada_en ? String(f.recuperada_en) : null,
      cerradaPor: f.cerrada_por ?? null,
      nota: f.nota ?? null,
      evidencia: foto(f.evidencia),
      evidenciaMini: foto(f.evidencia_mini ?? f.evidencia),
      evidenciaRecuperacion: foto(f.evidencia_recuperacion),
    })),
  }
}

export interface SECreativo {
  id: string
  primeraVez: string
  ultimaVez: string
  /** Cuántas veces lo ha reconocido en su pantalla. */
  vistas: number
  /** La del hallazgo: así se veía cuando apareció. */
  foto: string | null
  /**
   * La segunda toma del mismo creativo: así se ve hoy (Space Eye, migración
   * 029). Null mientras solo haya una, y contra un Space Eye anterior.
   */
  fotoHoy: string | null
  /** Cuándo se tomó esa segunda. */
  fotoHoyEn: string | null
}

export interface SECreativosEquipo {
  vigilando: boolean
  aprendiendo: boolean
  /** Fotos de creativos nuevos subidas hoy, y el tope por día. */
  fotosHoy: number
  maxDia: number
  /** Con foto, del más reciente al más viejo. */
  creativos: SECreativo[]
  /**
   * Los que se detectaron pero no trajeron foto, por motivo: cuántos son y por
   * qué. El catálogo y la galería se llenan por caminos distintos —la huella
   * del creativo viaja siempre, 32 bytes pegados al reporte de estado; la foto
   * solo si el equipo podía tomarla— así que un hallazgo sin foto es normal y
   * hasta ahora desaparecía de la pantalla sin decir nada. Quien contaba nueve
   * creativos en el catálogo y veía cinco fotos no tenía forma de saber qué
   * había pasado con las otras cuatro.
   */
  sinFoto: Record<string, number>
}

export async function creativosDeEquipo(id: number): Promise<SECreativosEquipo | null> {
  if (!spaceEyeHabilitado()) return null
  const d = await apiOpcional<{
    config: { vigilar: boolean; aprendiendo: boolean; max_dia: number } | null
    fotos_hoy: number
    creativos: Record<string, any>[]
  }>(`/api/devices/${id}/creativos`)
  if (!d) return null
  return {
    vigilando: !!d.config?.vigilar,
    aprendiendo: !!d.config?.aprendiendo,
    fotosHoy: Number(d.fotos_hoy ?? 0),
    maxDia: Number(d.config?.max_dia ?? 0),
    creativos: (d.creativos ?? [])
      .filter((c) => c.thumbnail_path || c.storage_path)
      .map((c) => {
        // La segunda toma puede faltar por dos motivos distintos y los dos son
        // normales: el creativo solo se ha fotografiado una vez, o este Space
        // Eye es anterior a la migración 029 y no manda esas columnas.
        const hoy = c.ultima_thumbnail_path || c.ultima_storage_path
        return {
          id: String(c.id),
          primeraVez: String(c.primera_vez),
          ultimaVez: String(c.ultima_vez),
          vistas: Number(c.vistas ?? 0),
          foto: urlDeFoto(String(c.thumbnail_path || c.storage_path)),
          fotoHoy: hoy ? urlDeFoto(String(hoy)) : null,
          fotoHoyEn: c.ultima_taken_at ? String(c.ultima_taken_at) : null,
        }
      }),
    sinFoto: contarSinFoto(d.creativos ?? []),
  }
}

// ─── La puerta del módulo completo (ADR 0045) ───────────────────────────────

/**
 * Reenvía una petición del navegador a Space Eye con la llave de la instancia.
 * Lo usa /api/space-eyes/se/[...ruta], que ya comprobó el permiso y la lista de
 * rutas. Se reenvía el cuerpo tal cual (JSON o un formulario con archivo, como
 * la creatividad de una campaña) y la consulta; se devuelve la respuesta tal
 * cual, incluido un CSV de exportación.
 */
// `quien`: el usuario de SPACE OS que hace la operacion. Viaja en una cabecera
// para que Space Eye deje constancia (p. ej. quien genero un codigo de
// vinculacion): con la llave de la instancia, Space Eye no sabe quien es.
// `cuerpo`: el cuerpo YA LEÍDO, cuando la puerta tuvo que mirarlo antes (las
// órdenes a un equipo). Un Request solo se lee una vez; sin esto, revisar la
// orden dejaba a Space Eye recibiendo un cuerpo vacío.
export async function reenviarASpaceEye(
  req: Request,
  camino: string,
  quien?: string,
  cuerpo?: ArrayBuffer,
): Promise<Response> {
  const url = new URL(req.url)
  const destino = `${BASE}/api/${camino}${url.search}`
  const cabeceras: Record<string, string> = { Authorization: `Bearer ${KEY}` }
  if (quien) cabeceras['X-SpaceOS-Usuario'] = quien.replace(/[^ -~]/g, '').slice(0, 150)
  const tipo = req.headers.get('content-type')
  if (tipo) cabeceras['Content-Type'] = tipo
  const conCuerpo = req.method !== 'GET' && req.method !== 'HEAD'
  const r = await fetch(destino, {
    method: req.method,
    headers: cabeceras,
    body: conCuerpo ? (cuerpo ?? (await req.arrayBuffer())) : undefined,
    cache: 'no-store',
  })
  const salida = new Headers()
  for (const h of ['content-type', 'content-disposition']) {
    const v = r.headers.get(h)
    if (v) salida.set(h, v)
  }
  salida.set('Cache-Control', 'no-store')
  return new Response(r.body, { status: r.status, headers: salida })
}

// ─── Las detecciones de campañas, para el reporte en Excel (19/11) ──────────

/** Cuántas detecciones trae como máximo un reporte: 40 páginas de 500. */
export const MAX_DETECCIONES_REPORTE = 20_000
const POR_PAGINA_REPORTE = 500

/**
 * Las fotos de campaña (`source=campana`: el equipo reconoció el arte) de un
 * rango, con las campañas y los equipos para completar cliente y código.
 *
 * Se pagina hasta una página corta y NO por el `total`: Space Eye lo cuenta sin
 * los filtros de fecha ni de origen (`listPhotos`, el `COUNT(*)` solo lleva
 * dueño, equipo y campaña), así que con él se pararía tarde o nunca. Y con un
 * tope: un rango largo de una flota grande no puede dejar la petición colgada
 * minutos; si se llega, `truncado` y el reporte lo dice. Space Eye ordena de la
 * más nueva a la más vieja, así que lo que queda fuera es lo más viejo.
 *
 * `desde`/`hasta` van en UTC (`limitesUTC`): Space Eye compara contra su
 * `taken_at` tal cual.
 */
export async function deteccionesDeCampanas(f: {
  desde: string
  hasta: string
  equipo?: number | null
  campana?: number | null
}): Promise<{ fotos: FotoDeteccionSE[]; campanas: CampanaReporteSE[]; equipos: EquipoReporteSE[]; truncado: boolean }> {
  const filtros = new URLSearchParams({ source: 'campana', from: f.desde, to: f.hasta, limit: String(POR_PAGINA_REPORTE) })
  if (f.equipo) filtros.set('device_id', String(f.equipo))
  if (f.campana) filtros.set('campaign_id', String(f.campana))
  const fotos: FotoDeteccionSE[] = []
  let truncado = false
  for (let pagina = 1; ; pagina++) {
    filtros.set('page', String(pagina))
    const { photos } = await api<{ photos: FotoDeteccionSE[] }>(`/api/photos?${filtros.toString()}`)
    const lote = photos ?? []
    fotos.push(...lote)
    if (lote.length < POR_PAGINA_REPORTE) break
    if (fotos.length >= MAX_DETECCIONES_REPORTE) {
      truncado = true
      break
    }
  }
  const [{ campaigns }, { devices }] = await Promise.all([
    api<{ campaigns: CampanaReporteSE[] }>('/api/campaigns'),
    api<{ devices: EquipoReporteSE[] }>('/api/devices'),
  ])
  return { fotos: fotos.slice(0, MAX_DETECCIONES_REPORTE), campanas: campaigns ?? [], equipos: devices ?? [], truncado }
}
