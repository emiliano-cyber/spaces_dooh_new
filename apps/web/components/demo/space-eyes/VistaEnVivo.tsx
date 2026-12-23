'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Camera,
  Check,
  Eye,
  Loader2,
  Lock,
  Move,
  Play,
  RotateCcw,
  RotateCw,
  Square,
  Sun,
  VideoOff,
  ZoomIn,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/cn'
import { formatNumero } from '@/lib/formato-numero'
import { Button } from '@/components/demo/ui/Button'
import { seApi, ErrorSE, textoDeError } from '@/lib/data/space-eyes-se'
import { VisorWhep, type EncuadreTemporal } from '@/lib/space-eyes-whep'
import { lugarDelPunto, mideEnPunto, puntoDelClic, type VistaPintada } from '@/lib/space-eyes-punto'
import { useIdioma } from '@/lib/i18n/contexto'
import { traducir, type ClaveTexto } from '@/lib/i18n/diccionario'
import type { Idioma } from '@/lib/i18n/idiomas'
import { interpolarNodos } from '@/lib/i18n/nodos'
import { Visor, type FotoSE } from './Galeria'

// ============================================================================
//  Space Eyes — vista en vivo de un equipo.
//
//  Es la pestaña «En vivo» de la ficha de Space Eye (device-detail.html/.js):
//  iniciar y detener, corte solo a los 3 minutos, disparador sobre el video y
//  la barra de controles de cámara encima de la imagen.
//
//  EL VIDEO va siempre por el servidor de medios de Space Eye (WHEP). El punto
//  a punto de los teléfonos viejos necesita el socket de Space Eye, al que este
//  navegador no llega: en ese caso se dice y no se intenta.
//
//  DOS FAMILIAS DE CONTROLES, igual que en el original:
//  · Teléfonos: zoom, exposición, balance y enfoque viajan EN VIVO al equipo
//    (camera-control). Son temporales hasta «Fijar encuadre».
//  · Raspberry y PC (relay): la cámara fija el recorte al arrancar, así que los
//    deslizadores solo mueven una vista previa en el navegador y «Fijar
//    encuadre» guarda y reabre la vista para traer la imagen nítida.
// ============================================================================

const DURACION_S = 180
// Margen para confirmar que de verdad llega imagen (el recuadro negro).
const REVISION_MS = 12_000
// Respiro para que la cámara se suelte antes de reabrir (probado en Space Eye).
const RESPIRO_REABRIR_MS = 1_200
const RETARDO_CONTROL_MS = 150
// Reabrir la vista cuesta unos segundos: se espera a que el control se quede quieto.
const RETARDO_LUZ_MS = 800

export interface VistaEnVivoProps {
  equipo: { id: number; nombre: string; appVersion?: string | null; online: boolean }
  puedeOperar: boolean
  /**
   * Quién puede mover lo que la cámara VE: zoom, lente, color, enfoque,
   * orientación. Solo el Dueño (`lib/roles.ts`). Separado de `puedeOperar`
   * desde el 19/10/2026: con el permiso de operar bastaba, y varias personas
   * dejaron torcido el encuadre de tres pantallas de G500 moviendo el zoom
   * desde aquí. Mirar el vivo y pedir fotos sigue siendo de quien opera.
   */
  puedeEncuadrar: boolean
  /** Se pidió una foto con el disparador: la ficha puede ponerse a esperarla. */
  onFoto?: () => void
  /** Dentro del marco de Fotos de la ficha: sin borde propio y del mismo tamaño que la foto. */
  embebida?: boolean
  /**
   * Conecta solo, sin esperar a que alguien pulse «Ver en vivo».
   *
   * Lo pone la pestaña «En vivo» de la ficha, que existe para esto. NO es
   * gratis y por eso no se enciende en ningún otro sitio: el vivo gasta unos
   * 50 MB por minuto de los datos del equipo, así que solo arranca cuando
   * alguien ENTRA a esa pestaña —no al abrir la ficha, que abre en
   * Comprobantes—. Y arranca UNA vez: si quien mira lo detiene, se queda
   * detenido, porque volver a conectarle la cámara a alguien que acaba de
   * apagarla es discutir con el usuario y gastarle el dato.
   */
  autoIniciar?: boolean
}

type Ajustes = Record<string, unknown> & {
  centro_x?: number
  centro_y?: number
  /** Exposición de la Raspberry, en pasos de diafragma: −1 es la mitad de luz. */
  ev?: number
  /** Punto del cuadro completo donde la Raspberry mide la luz (0..1). */
  medicion_x?: number | null
  medicion_y?: number | null
  enfoque_fijo?: boolean
  enfoque_x?: number
  enfoque_y?: number
}

interface DispositivoSE {
  app_version?: string | null
  camera_lens?: string | null
  camera_zoom?: number | string | null
  camera_ajustes?: string | Ajustes | null
  stream_rotation?: number | string | null
  vivo_por_servidor?: boolean
}

type Estado = 'apagado' | 'conectando' | 'vivo'
type Lente = 'main' | 'wide'
type Balance = 'auto' | 'daylight' | 'cloudy' | 'incandescent' | 'fluorescent'

const BALANCES: { valor: Balance; texto: ClaveTexto }[] = [
  { valor: 'auto', texto: 'spaceeyes.vivo.balance.auto' },
  { valor: 'daylight', texto: 'spaceeyes.balance.daylight' },
  { valor: 'cloudy', texto: 'spaceeyes.balance.cloudy' },
  { valor: 'incandescent', texto: 'spaceeyes.vivo.balance.incandescent' },
  { valor: 'fluorescent', texto: 'spaceeyes.balance.fluorescent' },
]

const num = (v: unknown, def: number) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : def
}
const giro = (v: unknown) => ((Math.round(num(v, 0) / 90) * 90) % 360 + 360) % 360
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`

// PC con el agente 1.0.x: anterior a la vista en vivo.
function agenteSinVivo(version: string): boolean {
  const m = /^pc-agent\s*v?(\d+)\.(\d+)/i.exec(version)
  if (!m) return false
  const mayor = Number(m[1])
  return mayor < 1 || (mayor === 1 && Number(m[2]) < 1)
}

// El punto de medición como texto, para comparar sin enredarse con null.
const puntoDe = (a: Ajustes) =>
  a.medicion_x == null || a.medicion_y == null ? '' : `${num(a.medicion_x, 0)}|${num(a.medicion_y, 0)}`

function leerAjustes(v: DispositivoSE['camera_ajustes']): Ajustes {
  try {
    const a = typeof v === 'string' ? JSON.parse(v || 'null') : v
    return a && typeof a === 'object' ? { ...a } : {}
  } catch {
    return {}
  }
}

// Lo que se manda al guardar: lo mismo que _cuerpoAjustes del original. Las
// ganancias de blanco van las dos o ninguna, y el obturador solo si es manual.
function cuerpoAjustes(a: Ajustes): Ajustes | null {
  const c: Ajustes = { ...a }
  if (c.awb_rojo == null || c.awb_azul == null) {
    delete c.awb_rojo
    delete c.awb_azul
  }
  if (!(Number(c.obturador) > 0)) {
    delete c.obturador
    delete c.ganancia
  }
  // `brillo` ya no se usa: en la Raspberry sumaba blanco sobre la foto ya hecha
  // (se veía como un velo encima) y los demás equipos nunca lo leyeron. Se quita
  // al guardar para que no se quede uno de antes sin control que lo mueva.
  delete c.brillo
  Object.keys(c).forEach((k) => {
    if (c[k] === null || c[k] === undefined) delete c[k]
  })
  return Object.keys(c).length ? c : null
}

function motivoDe(e: unknown, porDefecto: string, idioma: Idioma): string {
  if (e instanceof ErrorSE) {
    if (e.status === 403) return traducir(idioma, 'spaceeyes.vivo.sin-permiso')
    const cuerpo = e.cuerpo as { error?: string } | null
    if (cuerpo?.error === 'servidor_de_medios_no_configurado') {
      return traducir(idioma, 'spaceeyes.vivo.sin-servidor')
    }
  }
  return e instanceof Error && e.message ? (textoDeError(e, idioma) ?? porDefecto) : porDefecto
}

export function VistaEnVivo({ equipo, puedeOperar, puedeEncuadrar, onFoto, embebida = false, autoIniciar = false }: VistaEnVivoProps) {
  const { t, idioma } = useIdioma()
  const id = equipo.id
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const clienteRef = useRef<VisorWhep | null>(null)
  // Número del visor vigente: las devoluciones de un visor viejo (que muere al
  // reencuadrar) no deben tumbar al recién abierto.
  const turnoRef = useRef(0)
  const iniciandoRef = useRef(false)
  // Mover la luz MIENTRAS la vista se reabre no se puede perder: se anota y se
  // reabre otra vez al terminar. Antes se tiraba y la imagen se quedaba con la
  // luz de antes (la vista previa encima), como si el sol se hubiera trabado.
  const reabriendoRef = useRef(false)
  const luzPendienteRef = useRef(false)
  const luzEnStreamRef = useRef({ ev: 0, punto: '' })
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])
  const debounceRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

  const [dispositivo, setDispositivo] = useState<DispositivoSE | null>(null)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)

  const [estado, setEstado] = useState<Estado>('apagado')
  const [error, setError] = useState('')
  const [ocupada, setOcupada] = useState<{ con: string; minutos: number } | null>(null)
  const [restante, setRestante] = useState(0)
  const [reencuadrando, setReencuadrando] = useState(false)
  const [tomandoFoto, setTomandoFoto] = useState(false)
  // La foto que se acaba de pedir desde el vivo, en grande en cuanto llega
  // (23-dic-2026): antes había que ir a la galería o a comprobantes a buscarla.
  const [fotoNueva, setFotoNueva] = useState<FotoSE | null>(null)
  const esperaFotoRef = useRef(0)

  // Encuadre: lo que se está moviendo y lo guardado en el equipo.
  const [lente, setLente] = useState<Lente>('main')
  const [zoom, setZoom] = useState(0)
  const [ajustes, setAjustes] = useState<Ajustes>({})
  const [guardado, setGuardado] = useState({ lente: 'main' as Lente, zoom: 0, cx: 0.5, cy: 0.5, ev: 0, punto: '', mx: null as number | null, my: null as number | null })
  // Con qué encuadre salió ESTA transmisión: contra eso se calcula la vista previa.
  const [enStream, setEnStream] = useState({ zoom: 0, cx: 0.5, cy: 0.5, ev: 0, punto: '' })
  // Solo en vivo (teléfonos), como en el original: no se guardan.
  const [exposicion, setExposicion] = useState(0)
  const [balance, setBalance] = useState<Balance>('auto')
  const [enfoqueFijo, setEnfoqueFijo] = useState(false)
  const [rotacion, setRotacion] = useState(0)
  const [rotacionGuardada, setRotacionGuardada] = useState(0)

  const version = String(dispositivo?.app_version ?? equipo.appVersion ?? '')
  const esRelay = /^(pi|pc)-agent/i.test(version)
  // Solo la Raspberry deja mover la luz: la cámara de una PC la lleva su firmware.
  const esPi = /^pi-agent/i.test(version)
  const porServidor = dispositivo?.vivo_por_servidor === true || esRelay
  const sinVivo = agenteSinVivo(version)
  const vivo = estado === 'vivo'

  // ─── Cargar el encuadre guardado ─────────────────────────────────────────
  useEffect(() => {
    let vigente = true
    seApi<{ device: DispositivoSE }>(`devices/${id}`)
      .then((r) => {
        if (!vigente) return
        const d = r.device
        setDispositivo(d)
        const l: Lente = d.camera_lens === 'wide' ? 'wide' : 'main'
        const z = num(d.camera_zoom, 0)
        const a = leerAjustes(d.camera_ajustes)
        const rot = giro(d.stream_rotation)
        setLente(l)
        setZoom(z)
        setAjustes(a)
        setGuardado({ lente: l, zoom: z, cx: num(a.centro_x, 0.5), cy: num(a.centro_y, 0.5), ev: num(a.ev, 0), punto: puntoDe(a), mx: a.medicion_x ?? null, my: a.medicion_y ?? null })
        setEnfoqueFijo(a.enfoque_fijo === true)
        setRotacion(rot)
        setRotacionGuardada(rot)
      })
      .catch((e) => vigente && setErrorCarga(motivoDe(e, traducir(idioma, 'spaceeyes.vivo.no-leer'), idioma)))
    return () => {
      vigente = false
    }
  }, [id, idioma])

  // ─── Control en vivo (teléfonos) ─────────────────────────────────────────
  const control = useCallback(
    (c: { action: string; value?: number | string; x?: number; y?: number }) => {
      if (!clienteRef.current) return
      seApi(`devices/${id}/camera-control`, { method: 'POST', body: c }).catch(() => {
        /* sin control la imagen sigue; no se interrumpe a nadie con un aviso */
      })
    },
    [id],
  )
  const controlDiferido = useCallback(
    (clave: string, c: { action: string; value?: number | string }) => {
      clearTimeout(debounceRef.current[clave])
      debounceRef.current[clave] = setTimeout(() => control(c), RETARDO_CONTROL_MS)
    },
    [control],
  )

  // Lo último que se puso, para re-aplicarlo cuando la cámara ya esté lista.
  const vivoRef = useRef({ zoom, exposicion, balance, enfoqueFijo, ajustes, lente })
  vivoRef.current = { zoom, exposicion, balance, enfoqueFijo, ajustes, lente }
  const guardadoRef = useRef(guardado)
  guardadoRef.current = guardado

  const limpiarTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t))
    timersRef.current = []
  }

  /**
   * El encuadre que se está mirando, si no es el guardado del sitio.
   *
   * Viaja con la orden de abrir la vista y con la de la foto, y vale SOLO para
   * esa vez: no se escribe en el equipo ni cambia lo que ven los demás. Es lo
   * que permite mirar por el gran angular o más de cerca, y llevarse la foto
   * así, sin tener que fijar el encuadre —que es lo que borra lo que el equipo
   * aprendió de su pantalla y lo deja un día sin reconocer creativos—.
   *
   * Lee de los refs y no del estado porque lo usa `iniciar`, que se arma una
   * vez: con el estado se mandaría el encuadre de cuando se montó la pantalla.
   */
  const encuadreDeAhora = useCallback((): EncuadreTemporal | undefined => {
    const v = vivoRef.current
    const g = guardadoRef.current
    const a = cuerpoAjustes(v.ajustes) ?? {}
    const extra = {
      ...a,
      ...(v.exposicion !== 0 ? { exposicion: v.exposicion } : {}),
      ...(v.balance !== 'auto' ? { balance: v.balance } : {}),
      // Quitar el punto guardado hay que DECIRLO: el servidor encima estos
      // ajustes sobre los del sitio, y callarlo dejaría el de antes.
      ...(g.punto && !puntoDe(v.ajustes) ? { medicion_x: null, medicion_y: null } : {}),
    }
    const movido =
      v.lente !== g.lente ||
      Math.abs(v.zoom - g.zoom) > 0.001 ||
      Math.abs(num(v.ajustes.centro_x, 0.5) - g.cx) > 0.001 ||
      Math.abs(num(v.ajustes.centro_y, 0.5) - g.cy) > 0.001 ||
      Math.abs(num(v.ajustes.ev, 0) - g.ev) > 0.001 ||
      puntoDe(v.ajustes) !== g.punto ||
      v.exposicion !== 0 ||
      v.balance !== 'auto'
    if (!movido) return undefined
    return { zoom: v.zoom, lens: v.lente, ...(Object.keys(extra).length ? { ajustes: extra } : {}) }
  }, [])

  // ─── Detener ─────────────────────────────────────────────────────────────
  const detener = useCallback(async (forzar = false) => {
    turnoRef.current++
    limpiarTimers()
    const c = clienteRef.current
    clienteRef.current = null
    setEstado('apagado')
    setRestante(0)
    await c?.detener(forzar)
  }, [])

  // ─── Iniciar ─────────────────────────────────────────────────────────────
  const iniciar = useCallback(
    async (opciones: { reabriendo?: boolean } = {}) => {
      if (iniciandoRef.current || !videoRef.current) return
      iniciandoRef.current = true
      setError('')
      setOcupada(null)
      if (!opciones.reabriendo) setEstado('conectando')
      const miTurno = ++turnoRef.current
      const esVigente = () => turnoRef.current === miTurno

      const perdida = (motivo: string) => {
        if (!esVigente()) return
        void detener().then(() => {
          setError(motivo)
          toast.error(motivo)
        })
      }
      const cliente = new VisorWhep(id, videoRef.current, perdida, idioma)
      clienteRef.current = cliente
      let pedido: EncuadreTemporal | undefined
      try {
        // Si el visor esta en otro lente o mas cerca que el encuadre guardado, la
        // camara se abre ASI para esta vista, sin cambiar el del sitio. Con el
        // encuadre guardado no se manda nada y el equipo abre como siempre.
        pedido = encuadreDeAhora()
        await cliente.iniciar(pedido)
      } catch (e) {
        if (!esVigente()) return
        clienteRef.current = null
        await cliente.detener()
        setEstado('apagado')
        const cuerpo = e instanceof ErrorSE ? (e.cuerpo as { error?: string; con?: string; minutos?: number } | null) : null
        if (e instanceof ErrorSE && e.status === 409 && cuerpo?.error === 'vista_ocupada') {
          setOcupada({ con: cuerpo.con || t('spaceeyes.vivo.otra-persona'), minutos: Number(cuerpo.minutos) || 1 })
          return
        }
        const motivo = motivoDe(e, t('spaceeyes.vivo.no-iniciar.punto'), idioma)
        setError(motivo)
        toast.error(motivo)
        return
      } finally {
        iniciandoRef.current = false
      }
      if (!esVigente()) return

      // Con qué salió de verdad: lo que se pidió para esta vista o, si no se
      // pidió nada o ya la tenía abierta otra persona, lo guardado del sitio.
      // Contando lo guardado siempre, la vista previa se aplicaba OTRA vez
      // encima de una imagen que ya venía así de la cámara.
      const propio = pedido && !cliente.compartida ? pedido : null
      const g = guardadoRef.current
      const pedidos = (propio?.ajustes ?? {}) as Ajustes
      luzEnStreamRef.current = { ev: propio ? num(pedidos.ev, 0) : g.ev, punto: propio ? puntoDe(pedidos) : g.punto }
      setEnStream({
        zoom: propio ? num(propio.zoom, g.zoom) : g.zoom,
        ev: propio ? num(pedidos.ev, 0) : g.ev,
        punto: propio ? puntoDe(pedidos) : g.punto,
        cx: propio ? num(pedidos.centro_x, 0.5) : g.cx,
        cy: propio ? num(pedidos.centro_y, 0.5) : g.cy,
      })
      setEstado('vivo')
      if (cliente.compartida && !opciones.reabriendo) {
        toast.info(t('spaceeyes.vivo.compartida', { quien: cliente.compartidaCon ?? t('spaceeyes.vivo.otra-persona') }))
      }

      // Corte a los 3 minutos: una vista olvidada no sigue gastando datos.
      const fin = Date.now() + DURACION_S * 1000
      setRestante(DURACION_S)
      const tic = setInterval(() => {
        if (!esVigente()) return clearInterval(tic)
        const s = Math.max(0, Math.round((fin - Date.now()) / 1000))
        setRestante(s)
        if (s <= 0) {
          clearInterval(tic)
          void detener().then(() => toast.info(t('spaceeyes.vivo.corte-auto')))
        }
      }, 1000)
      timersRef.current.push(tic as unknown as ReturnType<typeof setTimeout>)

      // Conectado pero sin imagen: el caso que se veía como recuadro negro.
      timersRef.current.push(
        setTimeout(async () => {
          if (!esVigente()) return
          const bytes = await cliente.bytesRecibidos()
          if (bytes === 0) perdida(t('spaceeyes.vivo.sin-imagen'))
        }, REVISION_MS),
      )

      // Re-aplicar los ajustes en vivo cuando la cámara ya esté lista.
      if (!esRelay) {
        timersRef.current.push(
          setTimeout(() => {
            if (!esVigente()) return
            const v = vivoRef.current
            if (v.zoom > 0) control({ action: 'zoom', value: v.zoom })
            if (v.exposicion !== 0) control({ action: 'exposure', value: v.exposicion })
            if (v.balance !== 'auto') control({ action: 'wb', value: v.balance })
            if (v.enfoqueFijo) {
              control({ action: 'lock_focus', x: num(v.ajustes.enfoque_x, 0.5), y: num(v.ajustes.enfoque_y, 0.5) })
            }
          }, 1500),
        )
      }
    },
    [id, detener, control, esRelay, encuadreDeAhora, t, idioma],
  )

  // ─── Salir de la página: que el equipo no siga transmitiendo solo ────────
  useEffect(() => {
    const alSalir = () => {
      turnoRef.current++
      clienteRef.current?.detenerAlSalir()
      clienteRef.current = null
    }
    window.addEventListener('pagehide', alSalir)
    window.addEventListener('beforeunload', alSalir)
    const debounces = debounceRef.current
    return () => {
      window.removeEventListener('pagehide', alSalir)
      window.removeEventListener('beforeunload', alSalir)
      Object.values(debounces).forEach((t) => clearTimeout(t))
      timersRef.current.forEach((t) => clearTimeout(t))
      timersRef.current = []
      alSalir()
    }
  }, [])

  // ─── Encuadre ────────────────────────────────────────────────────────────
  const cambioRecorte =
    Math.abs(zoom - guardado.zoom) > 0.001 ||
    Math.abs(num(ajustes.centro_x, 0.5) - guardado.cx) > 0.001 ||
    Math.abs(num(ajustes.centro_y, 0.5) - guardado.cy) > 0.001 ||
    Math.abs(num(ajustes.ev, 0) - guardado.ev) > 0.001 ||
    puntoDe(ajustes) !== guardado.punto
  const cambioLente = lente !== guardado.lente
  const encuadreCambiado = cambioLente || cambioRecorte

  const moverAjuste = (campo: 'centro_x' | 'centro_y' | 'ev', valor: number) =>
    setAjustes((a) => ({ ...a, [campo]: valor }))

  /**
   * La luz de la Raspberry, como en los teléfonos: cambia la EXPOSICIÓN de la
   * cámara, no la imagen ya hecha. `rpicam-vid` no la puede mover en marcha, así
   * que al soltar el control la vista se reabre sola con la luz nueva. Mientras
   * tanto se ve una vista previa. No guarda nada: eso lo hace «Fijar encuadre».
   */
  const moverLuz = (v: number) => {
    moverAjuste('ev', v)
    reabrirConLuz()
  }
  // Medir en un punto es lo del toque en el celular; sin punto, la medición normal.
  const medirEn = (p: { x: number; y: number } | null) => {
    const r = (v: number) => Math.round(v * 100) / 100
    setAjustes((a) => ({ ...a, medicion_x: p ? r(p.x) : null, medicion_y: p ? r(p.y) : null }))
    reabrirConLuz()
  }
  const reabrirConLuz = () => {
    clearTimeout(debounceRef.current.luz)
    debounceRef.current.luz = setTimeout(() => void verConLuz(), RETARDO_LUZ_MS)
  }
  const verConLuz = async () => {
    if (reabriendoRef.current || iniciandoRef.current) {
      luzPendienteRef.current = true
      return
    }
    if (!clienteRef.current) return
    await reabrirVisor(false)
    if (clienteRef.current?.compartida) {
      toast.info(t('spaceeyes.vivo.ver-asi.compartida', { quien: clienteRef.current.compartidaCon ?? t('spaceeyes.vivo.otra-persona.may') }))
    }
  }

  const moverZoom = (v: number) => {
    setZoom(v)
    if (!esRelay && vivo) controlDiferido('zoom', { action: 'zoom', value: v })
  }

  const descartarEncuadre = () => {
    clearTimeout(debounceRef.current.luz)
    setZoom(guardado.zoom)
    setLente(guardado.lente)
    setAjustes((a) => ({ ...a, centro_x: guardado.cx, centro_y: guardado.cy, ev: guardado.ev, medicion_x: guardado.mx, medicion_y: guardado.my }))
    // La luz movida ya está en la cámara: hay que reabrir con la del sitio.
    if (vivo && (Math.abs(enStream.ev - guardado.ev) > 0.001 || enStream.punto !== guardado.punto)) void verConLuz()
    // En los teléfonos el zoom ya viajó a la cámara: hay que pedirle que vuelva.
    if (!esRelay && vivo) control({ action: 'zoom', value: guardado.zoom })
  }

  const aplicarEncuadre = async () => {
    if (reencuadrando) return
    clearTimeout(debounceRef.current.luz)
    // La luz que se ve tiene que ser la que se fija: si se guardó antes de que
    // la vista alcanzara a reabrirse, se reabre ahora.
    const luzSinAplicar =
      esPi && (Math.abs(enStream.ev - num(ajustes.ev, 0)) > 0.001 || enStream.punto !== puntoDe(ajustes))
    const reabrir = vivo && (cambioLente || (esRelay && cambioRecorte) || luzSinAplicar)
    try {
      await seApi(`devices/${id}/camera`, { method: 'PUT', body: { lens: lente, zoom, ajustes: cuerpoAjustes(ajustes) } })
      const nuevo = { lente, zoom, cx: num(ajustes.centro_x, 0.5), cy: num(ajustes.centro_y, 0.5), ev: num(ajustes.ev, 0), punto: puntoDe(ajustes), mx: ajustes.medicion_x ?? null, my: ajustes.medicion_y ?? null }
      guardadoRef.current = nuevo
      setGuardado(nuevo)
    } catch (e) {
      toast.error(motivoDe(e, t('spaceeyes.vivo.no-encuadre'), idioma))
      return
    }
    toast.success(t('spaceeyes.vivo.encuadre-fijado'))
    if (!reabrir) return
    // Forzado: el encuadre nuevo es el de TODOS, así que la transmisión se
    // reabre también para quien esté mirando.
    await reabrirVisor(true)
  }

  /**
   * Se reabre sin apagar el visor, con un aviso encima: que no parezca caída.
   *
   * `forzar` decide algo que se ve en la pantalla de OTRA persona. Forzado corta
   * la transmisión para todos los que estén mirando, y eso solo es de recibo
   * cuando el encuadre se está cambiando PARA todos (fijarlo). Quien solo quiere
   * mirar de otra forma cierra sin forzar: si hay alguien más viendo, el
   * servidor mantiene la transmisión y lo devuelve a ella —verá el encuadre de
   * quien la abrió, y se le dice— en vez de arrancársela de las manos.
   */
  const reabrirVisor = async (forzar: boolean) => {
    setReencuadrando(true)
    reabriendoRef.current = true
    luzPendienteRef.current = false
    try {
      turnoRef.current++
      limpiarTimers()
      const viejo = clienteRef.current
      clienteRef.current = null
      await viejo?.detener(forzar)
      await new Promise((r) => setTimeout(r, RESPIRO_REABRIR_MS))
      await iniciar({ reabriendo: true })
    } finally {
      reabriendoRef.current = false
      setReencuadrando(false)
    }
    // Lo que se movió mientras tanto: solo si de verdad no es lo que salió.
    if (luzPendienteRef.current) {
      luzPendienteRef.current = false
      const a = vivoRef.current.ajustes
      const s = luzEnStreamRef.current
      // (TS cree que sigue en null desde arriba; `iniciar` lo volvió a poner.)
      const c = clienteRef.current as VisorWhep | null
      if (c && !c.compartida && (Math.abs(num(a.ev, 0) - s.ev) > 0.001 || puntoDe(a) !== s.punto)) {
        await reabrirVisor(false)
      }
    }
  }

  /**
   * Mirar así de verdad, sin fijar nada. Dos casos lo piden, y los dos por el
   * mismo motivo —la cámara se abre una vez y con un encuadre—:
   *
   *   · el LENTE, que es otra cámara física;
   *   · el ACERCAMIENTO en los equipos que pasan por el servidor de medios (la
   *     Raspberry fija el recorte al arrancar `rpicam-vid`), donde hasta que no
   *     se reabre lo que se ve es la vista previa ampliada, no la imagen nítida.
   *
   * En los dos, la orden de abrir lleva el encuadre de esta vista
   * (`encuadreDeAhora`), que no se guarda. Quien puede fijarlo no necesita
   * esto: su botón es «Fijar encuadre», que además lo deja para todos.
   */
  const verAsi = async () => {
    if (reencuadrando) return
    await reabrirVisor(false)
    if (clienteRef.current?.compartida) {
      toast.info(t('spaceeyes.vivo.ver-asi.compartida', { quien: clienteRef.current.compartidaCon ?? t('spaceeyes.vivo.otra-persona.may') }))
      return
    }
    toast.info(cambioLente ? t('spaceeyes.vivo.ver-asi.lente') : t('spaceeyes.vivo.ver-asi.nitido'))
  }

  // ─── Enfoque (teléfonos) ─────────────────────────────────────────────────
  const guardarEnfoque = async (fijo: boolean, nuevos: Ajustes) => {
    const a = { ...nuevos, enfoque_fijo: fijo }
    setAjustes(a)
    try {
      await seApi(`devices/${id}/camera`, { method: 'PUT', body: { ajustes: cuerpoAjustes(a) } })
      toast.success(fijo ? t('spaceeyes.vivo.enfoque.fijado') : t('spaceeyes.vivo.enfoque.libre'))
    } catch (e) {
      toast.error(motivoDe(e, t('spaceeyes.vivo.enfoque.no-guardar'), idioma))
    }
  }

  const alternarEnfoque = () => {
    const fijo = !enfoqueFijo
    setEnfoqueFijo(fijo)
    const x = num(ajustes.enfoque_x, 0.5)
    const y = num(ajustes.enfoque_y, 0.5)
    control(fijo ? { action: 'lock_focus', x, y } : { action: 'unlock_focus' })
    void guardarEnfoque(fijo, ajustes)
  }

  // Tocar el video enfoca ahí; con el enfoque fijo, ese punto pasa a ser el del sitio.
  const tocarVideo = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!vivo || !puedeOperar) return
    const r = e.currentTarget.getBoundingClientRect()
    if (esPi) {
      if (reencuadrando || luzAMano) return
      if (!mideEnPunto(version)) {
        toast.info(t('spaceeyes.vivo.punto.actualiza'))
        return
      }
      const v = vistaPintada()
      const p = v && puntoDelClic(v, e.clientX - r.left, e.clientY - r.top)
      if (p) medirEn(p)
      return
    }
    if (esRelay) return
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    control({ action: enfoqueFijo ? 'lock_focus' : 'focus', x, y })
    if (enfoqueFijo) {
      void guardarEnfoque(true, { ...ajustes, enfoque_x: Math.round(x * 100) / 100, enfoque_y: Math.round(y * 100) / 100 })
    }
  }

  // ─── Orientación ─────────────────────────────────────────────────────────
  const girar = (sentido: 1 | -1) => setRotacion((r) => (((r + sentido * 90) % 360) + 360) % 360)
  const fijarOrientacion = async () => {
    try {
      await seApi(`devices/${id}/stream-rotation`, { method: 'PUT', body: { rotation: rotacion } })
      setRotacionGuardada(rotacion)
      toast.success(t('spaceeyes.vivo.orientacion.fijada'))
    } catch (e) {
      toast.error(motivoDe(e, t('spaceeyes.vivo.orientacion.no-fijar'), idioma))
    }
  }

  // ─── Disparador ──────────────────────────────────────────────────────────
  const tomarFoto = async () => {
    if (tomandoFoto) return
    setTomandoFoto(true)
    try {
      // Si el visor esta movido, ESA foto sale como se ve, y el encuadre del
      // sitio no se toca: `encuadre_temporal` vale para esta captura y no se
      // escribe en ningun lado. Es lo que hace que no haga falta ser el Dueno
      // para llevarse la foto que uno quiere -antes la unica forma de acercar
      // una toma era pulsar «Fijar encuadre», que la cambia para todos y le
      // tira al equipo el catalogo de creativos que aprendio-.
      const temporal = encuadreDeAhora()
      // La última que ya había: la nueva es la primera con un número mayor. Por
      // número y no por hora, porque el reloj de cada equipo puede ir movido.
      const antes = await ultimaFoto().catch(() => null)
      await seApi(`devices/${id}/command`, {
        method: 'POST',
        body: {
          command_type: 'TAKE_PHOTO',
          priority: 1,
          payload: {
            rotation: rotacion,
            site: equipo.nombre,
            ...(temporal ? { encuadre_temporal: temporal } : {}),
          },
        },
      })
      toast.success(t('spaceeyes.vivo.foto.pedida'))
      onFoto?.()
      void esperarFoto(antes?.id ?? 0)
    } catch (e) {
      toast.error(motivoDe(e, t('spaceeyes.comun.no-pedir-foto'), idioma))
    } finally {
      setTimeout(() => setTomandoFoto(false), 2500)
    }
  }

  const ultimaFoto = async (): Promise<FotoSE | null> => {
    const d = await seApi<{ photos?: FotoSE[] }>(`photos?device_id=${id}&limit=1`)
    return d?.photos?.[0] ?? null
  }

  /**
   * Espera la foto pedida y la abre. Se pregunta cada 2.5 s, hasta 90 s: una
   * Raspberry tarda ~10 s, un teléfono con mala señal bastante más. Si no llega
   * a tiempo se dice dónde va a quedar, sin dejar a nadie esperando.
   */
  const esperarFoto = async (despuesDe: number) => {
    const mia = ++esperaFotoRef.current
    const fin = Date.now() + 90_000
    while (Date.now() < fin) {
      await new Promise((r) => setTimeout(r, 2500))
      if (esperaFotoRef.current !== mia) return
      const f = await ultimaFoto().catch(() => null)
      if (esperaFotoRef.current !== mia) return
      if (f && f.id > despuesDe) {
        setFotoNueva(f)
        onFoto?.()
        return
      }
    }
    if (esperaFotoRef.current === mia) toast.info(t('spaceeyes.vivo.foto.tarda'))
  }
  // Al salir de la pantalla ya no se espera nada.
  useEffect(() => () => { esperaFotoRef.current++ }, [])

  // ─── Estilo del video: giro + vista previa del recorte y de la luz ───────
  const calcularVista = () => {
    const escalaGiro = rotacion === 90 || rotacion === 270 ? 4 / 3 : 1
    let escala = 1
    let tx = 0
    let ty = 0
    let brillo = 1
    if (vivo && esRelay) {
      const ladoS = 1 - Math.min(0.9, Math.max(0, enStream.zoom))
      const ladoD = 1 - Math.min(0.9, Math.max(0, zoom))
      const e = ladoS / ladoD
      // Solo se puede ACERCAR sobre lo que ya llega: al alejar faltan píxeles.
      if (e > 1.001) {
        const esquina = (c: number, lado: number) => Math.min(1 - lado, Math.max(0, c - lado / 2))
        const xS = esquina(enStream.cx, ladoS)
        const yS = esquina(enStream.cy, ladoS)
        const xD = esquina(Math.min(1, Math.max(0, num(ajustes.centro_x, 0.5))), ladoD)
        const yD = esquina(Math.min(1, Math.max(0, num(ajustes.centro_y, 0.5))), ladoD)
        const cx = (xD + ladoD / 2 - xS) / ladoS
        const cy = (yD + ladoD / 2 - yS) / ladoS
        // Con object-contain la imagen no llena el elemento: se corrige el
        // desplazamiento por las barras negras.
        const v = videoRef.current
        let fx = 1
        let fy = 1
        if (v && v.videoWidth && v.videoHeight && v.clientWidth && v.clientHeight) {
          const k = Math.min(v.clientWidth / v.videoWidth, v.clientHeight / v.videoHeight)
          fx = (v.videoWidth * k) / v.clientWidth
          fy = (v.videoHeight * k) / v.clientHeight
        }
        escala = e
        tx = (0.5 - cx) * 100 * fx
        ty = (0.5 - cy) * 100 * fy
      }
      // Un paso de diafragma es el doble de luz; el filtro multiplica valores
      // ya con gamma, de ahí el 2.2.
      const delta = num(ajustes.ev, 0) - enStream.ev
      if (Math.abs(delta) >= 0.001) brillo = Math.min(2.6, Math.max(0.35, 2 ** (delta / 2.2)))
    }
    return { escala: escalaGiro * escala, tx, ty, brillo }
  }
  const estiloVideo = (): React.CSSProperties => {
    const { escala, tx, ty, brillo } = calcularVista()
    return {
      transform: `rotate(${rotacion}deg) scale(${escala.toFixed(4)}) translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%)`,
      ...(brillo !== 1 ? { filter: `brightness(${brillo.toFixed(3)})` } : {}),
    }
  }

  // Cómo está pintado el video ahora mismo, para ir del toque al cuadro y volver.
  const vistaPintada = (): VistaPintada | null => {
    const v = videoRef.current
    if (!v) return null
    const lado = 1 - Math.min(0.9, Math.max(0, enStream.zoom))
    const esquina = (c: number) => Math.min(1 - lado, Math.max(0, c - lado / 2))
    return {
      ancho: v.clientWidth,
      alto: v.clientHeight,
      videoAncho: v.videoWidth,
      videoAlto: v.videoHeight,
      giro: rotacion,
      ...calcularVista(),
      recorte: { x: esquina(enStream.cx), y: esquina(enStream.cy), lado },
    }
  }
  // Con el obturador a mano la cámara no hace caso ni de la exposición ni del punto.
  const luzAMano = num(ajustes.obturador, 0) > 0
  const hayPunto = puntoDe(ajustes) !== ''
  const vistaAhora = vivo && esPi && hayPunto ? vistaPintada() : null
  const marca = vistaAhora
    ? lugarDelPunto(vistaAhora, { x: num(ajustes.medicion_x, 0.5), y: num(ajustes.medicion_y, 0.5) })
    : null

  const puedeIniciar = puedeOperar && porServidor && !sinVivo && estado === 'apagado' && dispositivo != null

  // ─── Arrancar solo (ver `autoIniciar`) ───────────────────────────────────
  // Espera a `puedeIniciar`, que es tanto como decir: cuando ya se sabe que
  // este equipo puede transmitir y quien mira tiene permiso. Antes de eso
  // `iniciar()` se iria sin hacer nada y nadie volveria a intentarlo.
  const yaArranco = useRef(false)
  useEffect(() => {
    if (!autoIniciar || yaArranco.current || !puedeIniciar) return
    yaArranco.current = true
    void iniciar()
  }, [autoIniciar, puedeIniciar, iniciar])
  const ctlBoton = 'shrink-0 inline-flex min-h-[44px] items-center gap-1 rounded px-2 py-1 fino:min-h-0 text-[11px] text-white backdrop-blur-sm transition-colors'
  const ctlSuave = 'bg-white/15 hover:bg-white/25'
  const deslizador = 'h-1 w-full cursor-pointer accent-white'

  // ─── Render ──────────────────────────────────────────────────────────────
  return (
    <div className={cn('overflow-hidden bg-surface', !embebida && 'rounded-md border border-border')}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-2.5">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-muted" strokeWidth={1.8} />
          <h2 className="text-[14px] font-semibold text-ink">{t('spaceeyes.vivo.titulo')}</h2>
          {vivo ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-error-soft px-2 py-0.5 text-[11px] font-semibold text-[#b42318]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-error" />
              {t('spaceeyes.vivo.en-vivo')}
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {vivo ? (
            <span className="text-[12px] tabular-nums text-muted" title={t('spaceeyes.vivo.corte.ayuda')}>
              <span className="hidden sm:inline">{t('spaceeyes.vivo.corte')}</span>
              {mmss(restante)}
            </span>
          ) : null}
          {puedeOperar ? (
            <Button variant="secondary" size="sm" onClick={tomarFoto} disabled={tomandoFoto}>
              <Camera className="mr-1.5 h-3.5 w-3.5" />
              {tomandoFoto ? t('spaceeyes.comun.pidiendo') : t('spaceeyes.vivo.foto')}
            </Button>
          ) : null}
          {estado === 'apagado' ? (
            <Button variant="primary" size="sm" onClick={() => iniciar()} disabled={!puedeIniciar}>
              <Play className="mr-1.5 h-3.5 w-3.5" />
              {t('spaceeyes.vivo.iniciar')}
            </Button>
          ) : estado === 'conectando' ? (
            <Button variant="primary" size="sm" disabled>
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              {t('spaceeyes.vivo.conectando')}
            </Button>
          ) : (
            <Button variant="danger" size="sm" onClick={() => detener()}>
              <Square className="mr-1.5 h-3.5 w-3.5" />
              {t('spaceeyes.vivo.detener')}
            </Button>
          )}
        </div>
      </div>

      {/* Visor */}
      <div
        className={cn(
          'relative flex max-h-[70vh] w-full select-none items-center justify-center overflow-hidden bg-[#111]',
          embebida ? 'aspect-[16/10] max-h-[70vh] w-full' : 'aspect-[4/3] max-h-[70vh] w-full',
          vivo && (!esRelay || (esPi && !luzAMano)) && puedeOperar && 'cursor-crosshair',
        )}
        onClick={tocarVideo}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          // Fuera del flujo: apagado no debe empujar el aviso (con `hidden` seguía
          // ocupando su lugar y el texto quedaba cargado a la derecha).
          className={cn('absolute inset-0 h-full w-full object-contain transition-transform', !vivo && 'invisible')}
          style={estiloVideo()}
        />

        {!vivo ? (
          <div className="relative flex flex-col items-center px-6 text-center">
            {errorCarga ? (
              <>
                <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-warning" strokeWidth={1.5} />
                <p className="text-[13px] text-white/80">{t('spaceeyes.vivo.no-leer')}</p>
                <p className="mt-1 text-[12px] text-white/50">{errorCarga}</p>
              </>
            ) : !dispositivo ? (
              <Loader2 className="mx-auto h-7 w-7 animate-spin text-white/40" />
            ) : sinVivo ? (
              <>
                <VideoOff className="mx-auto mb-2 h-8 w-8 text-white/40" strokeWidth={1.5} />
                <p className="text-[13px] text-white/80">{t('spaceeyes.vivo.agente-viejo')}</p>
                <p className="mx-auto mt-1 max-w-sm text-[12px] text-white/50">{t('spaceeyes.vivo.agente-viejo.texto')}</p>
              </>
            ) : !porServidor ? (
              <>
                <VideoOff className="mx-auto mb-2 h-8 w-8 text-white/40" strokeWidth={1.5} />
                <p className="text-[13px] text-white/80">{t('spaceeyes.vivo.p2p')}</p>
                <p className="mx-auto mt-1 max-w-sm text-[12px] text-white/50">{t('spaceeyes.vivo.p2p.texto')}</p>
              </>
            ) : estado === 'conectando' ? (
              <>
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-white/50" />
                <p className="mt-3 text-[13px] text-white/80">{t('spaceeyes.vivo.conectando.equipo')}</p>
                <p className="mt-1 text-[12px] text-white/50">{t('spaceeyes.vivo.conectando.texto')}</p>
              </>
            ) : error ? (
              <>
                <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-warning" strokeWidth={1.5} />
                <p className="text-[13px] text-white/80">{t('spaceeyes.vivo.no-iniciar')}</p>
                <p className="mx-auto mt-1 max-w-sm text-[12px] text-white/50">{error}</p>
                {puedeIniciar ? (
                  <Button variant="primary" size="sm" className="mt-4" onClick={() => iniciar()}>
                    {t('spaceeyes.comun.reintentar')}
                  </Button>
                ) : null}
              </>
            ) : (
              <>
                <p className="text-[13px] text-white/60">{t('spaceeyes.vivo.apagada')}</p>
                {puedeOperar ? (
                  <Button variant="primary" size="md" className="mt-4" onClick={() => iniciar()} disabled={!puedeIniciar}>
                    <Play className="mr-2 h-4 w-4" fill="currentColor" />
                    {t('spaceeyes.vivo.iniciar-vista')}
                  </Button>
                ) : (
                  <p className="mt-2 text-[12px] text-white/50">{t('spaceeyes.vivo.sin-permiso-abrir')}</p>
                )}
                {!equipo.online ? (
                  <p className="mt-3 text-[12px] text-warning">{t('spaceeyes.vivo.no-reporta')}</p>
                ) : null}
                <p className="mt-3 text-[12px] text-white/40">{t('spaceeyes.vivo.se-detiene')}</p>
              </>
            )}
          </div>
        ) : null}

        {marca ? (
          <span
            aria-hidden
            className="pointer-events-none absolute z-10 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded border-2 border-[#facc15]"
            style={{ left: marca.x, top: marca.y }}
          >
            <Sun className="h-4 w-4 text-[#facc15]" />
          </span>
        ) : null}

        {/* Disparador sobre el video: arriba a la derecha en el teléfono, al centro del costado en pantallas grandes */}
        {vivo && puedeOperar ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              void tomarFoto()
            }}
            disabled={tomandoFoto}
            title={t('spaceeyes.comun.tomar-foto')}
            aria-label={t('spaceeyes.comun.tomar-foto')}
            className="absolute right-3 top-12 z-10 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white/40 bg-white/95 text-[#111] transition hover:bg-white active:scale-95 disabled:opacity-60 sm:top-1/2 sm:h-16 sm:w-16 sm:-translate-y-1/2"
          >
            {tomandoFoto ? <Loader2 className="h-6 w-6 animate-spin" /> : <Camera className="h-6 w-6 sm:h-7 sm:w-7" />}
          </button>
        ) : null}

        {vivo && enfoqueFijo && !esRelay ? (
          <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#d97706e6] px-2.5 py-1 text-[11px] font-medium text-white">
            <Lock className="h-3.5 w-3.5" />
            {t('spaceeyes.vivo.enfoque-fijo')}
          </div>
        ) : null}

        {/* Barra de controles */}
        {vivo ? (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent px-3 pb-3 pt-8 text-white"
          >
            {puedeOperar && !esRelay ? (
              <div className="mb-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                <label className="flex flex-1 items-center gap-2" title="Zoom">
                  <ZoomIn className="h-4 w-4 shrink-0 text-white/80" />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={zoom}
                    onChange={(e) => moverZoom(Number(e.target.value))}
                    className={deslizador}
                    aria-label="Zoom"
                  />
                </label>
                <label className="flex flex-1 items-center gap-2" title={t('spaceeyes.comun.exposicion')}>
                  <Sun className="h-4 w-4 shrink-0 text-white/80" />
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={1}
                    value={exposicion}
                    onChange={(e) => {
                      const v = Number(e.target.value)
                      setExposicion(v)
                      controlDiferido('exposure', { action: 'exposure', value: v })
                    }}
                    className={deslizador}
                    aria-label={t('spaceeyes.comun.exposicion')}
                  />
                </label>
              </div>
            ) : null}

            {puedeOperar && esRelay ? (
              <div className="mb-2.5 space-y-2">
                <label className="flex items-center gap-3" title="Zoom">
                  <ZoomIn className="h-4 w-4 shrink-0 text-white/80" />
                  <input
                    type="range"
                    min={0}
                    max={0.9}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => moverZoom(Number(e.target.value))}
                    className={deslizador}
                    aria-label="Zoom"
                  />
                  <span className="w-12 text-right text-[11px] tabular-nums">{Math.round(zoom * 100)}%</span>
                </label>
                {esPi ? (
                <label className="flex items-center gap-3" title={t('spaceeyes.comun.exposicion')}>
                  <Sun className="h-4 w-4 shrink-0 text-white/80" />
                  <input
                    type="range"
                    min={-3}
                    max={3}
                    step={0.1}
                    value={num(ajustes.ev, 0)}
                    disabled={luzAMano}
                    onChange={(e) => moverLuz(Number(e.target.value))}
                    className={deslizador}
                    aria-label={t('spaceeyes.comun.exposicion')}
                  />
                  <span className="w-12 text-right text-[11px] tabular-nums">
                    {num(ajustes.ev, 0) > 0 ? '+' : ''}
                    {formatNumero(num(ajustes.ev, 0), 1, idioma)}
                  </span>
                </label>
                ) : null}
                <div className={cn('flex items-center gap-3', zoom < 0.05 && 'pointer-events-none opacity-40')}>
                  <Move className="h-4 w-4 shrink-0 text-white/80" />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={num(ajustes.centro_x, 0.5)}
                    onChange={(e) => moverAjuste('centro_x', Number(e.target.value))}
                    className={deslizador}
                    title={t('spaceeyes.vivo.mover-lados')}
                    aria-label={t('spaceeyes.vivo.mover-lados')}
                  />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={num(ajustes.centro_y, 0.5)}
                    onChange={(e) => moverAjuste('centro_y', Number(e.target.value))}
                    className={deslizador}
                    title={t('spaceeyes.vivo.mover-arriba')}
                    aria-label={t('spaceeyes.vivo.mover-arriba')}
                  />
                </div>
              </div>
            ) : null}

            <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5">
              {puedeOperar && !esRelay ? (
                <>
                  <select
                    value={balance}
                    onChange={(e) => {
                      const v = e.target.value as Balance
                      setBalance(v)
                      control({ action: 'wb', value: v })
                    }}
                    className={cn(ctlBoton, ctlSuave, 'cursor-pointer border-0 outline-none')}
                    aria-label={t('spaceeyes.comun.balance')}
                  >
                    {BALANCES.map((b) => (
                      <option key={b.valor} value={b.valor} className="text-black">
                        {t(b.texto)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={alternarEnfoque}
                    className={cn(ctlBoton, enfoqueFijo ? 'bg-[#d97706] hover:bg-[#b45309]' : ctlSuave)}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    {enfoqueFijo ? t('spaceeyes.vivo.enfoque-fijo') : t('spaceeyes.vivo.fijar-enfoque')}
                  </button>
                </>
              ) : null}

              {puedeOperar && esPi && hayPunto ? (
                <button
                  type="button"
                  onClick={() => medirEn(null)}
                  disabled={reencuadrando}
                  className={cn(ctlBoton, ctlSuave)}
                  title={t('spaceeyes.vivo.punto.quitar.ayuda')}
                >
                  <Sun className="h-3.5 w-3.5" />
                  {t('spaceeyes.vivo.punto.quitar')}
                </button>
              ) : null}

              <div className="flex shrink-0 items-center overflow-hidden rounded bg-white/15 backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() => girar(-1)}
                  title={t('spaceeyes.vivo.girar-izq')}
                  aria-label={t('spaceeyes.vivo.girar-izq')}
                  className="px-2 py-1 hover:bg-white/20"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <span className="px-1 text-[11px] tabular-nums">{rotacion}°</span>
                <button
                  type="button"
                  onClick={() => girar(1)}
                  title={t('spaceeyes.vivo.girar-der')}
                  aria-label={t('spaceeyes.vivo.girar-der')}
                  className="px-2 py-1 hover:bg-white/20"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
              </div>

              {puedeOperar && !esRelay ? (
                <select
                  value={lente}
                  onChange={(e) => setLente(e.target.value as Lente)}
                  className={cn(ctlBoton, ctlSuave, 'cursor-pointer border-0 outline-none')}
                  title={t('spaceeyes.vivo.lente.ayuda')}
                  aria-label={t('spaceeyes.vivo.lente')}
                >
                  <option value="main" className="text-black">
                    {t('spaceeyes.vivo.lente.normal')}
                  </option>
                  <option value="wide" className="text-black">
                    {t('spaceeyes.vivo.lente.gran-angular')}
                  </option>
                </select>
              ) : null}

              {/* Quien no fija el encuadre puede MIRAR así: se reabre la vista
                  y nada queda cambiado. Aparece cuando hace falta reabrir para
                  verlo de verdad, que es la MISMA condición que usa «Fijar
                  encuadre»: el lente —otra cámara física— y, en los equipos que
                  pasan por el servidor de medios, el acercamiento, porque ahí el
                  recorte se le da a la cámara al arrancar y hasta entonces lo
                  que se ve es la vista previa ampliada. */}
              {!puedeEncuadrar && (cambioLente || (esRelay && cambioRecorte)) ? (
                <button
                  type="button"
                  onClick={verAsi}
                  disabled={reencuadrando}
                  className={cn(ctlBoton, 'bg-accent hover:bg-accent-hover disabled:opacity-40')}
                  title={cambioLente ? t('spaceeyes.vivo.ver-lente.ayuda') : t('spaceeyes.vivo.ver-nitido.ayuda')}
                >
                  <Check className="h-3.5 w-3.5" />
                  {reencuadrando
                    ? t('spaceeyes.vivo.abriendo')
                    : cambioLente
                      ? t('spaceeyes.vivo.ver-lente')
                      : t('spaceeyes.vivo.ver-nitido')}
                </button>
              ) : null}
              {puedeEncuadrar ? (
                <button
                  type="button"
                  onClick={aplicarEncuadre}
                  disabled={!encuadreCambiado || reencuadrando}
                  // Azul y no verde: «Fijar encuadre» guarda, no da de alta
                  // nada, y el verde esta reservado para anadir (regla del
                  // dueno del 2026-09-30). Ademas su vecino «Ver nitido», que
                  // es la misma clase de accion, ya iba en azul: en la misma
                  // barra convivian dos colores para lo mismo.
                  className={cn(ctlBoton, 'bg-accent hover:bg-accent-hover disabled:cursor-default disabled:opacity-40')}
                  title={t('spaceeyes.vivo.fijar-encuadre.ayuda')}
                >
                  <Check className="h-3.5 w-3.5" />
                  {reencuadrando
                    ? t('spaceeyes.vivo.aplicando')
                    : encuadreCambiado
                      ? t('spaceeyes.vivo.fijar-encuadre')
                      : t('spaceeyes.vivo.encuadre-guardado')}
                </button>
              ) : null}
              {puedeOperar && encuadreCambiado && !reencuadrando ? (
                <button
                  type="button"
                  onClick={descartarEncuadre}
                  className={cn(ctlBoton, ctlSuave)}
                  title={t('spaceeyes.vivo.descartar.ayuda')}
                >
                  {t('spaceeyes.comun.descartar')}
                </button>
              ) : null}
              {puedeEncuadrar && rotacion !== rotacionGuardada ? (
                <button
                  type="button"
                  onClick={fijarOrientacion}
                  className={cn(ctlBoton, 'bg-accent hover:bg-accent-hover')}
                  title={t('spaceeyes.vivo.fijar-orientacion.ayuda')}
                >
                  <Check className="h-3.5 w-3.5" />
                  {t('spaceeyes.vivo.fijar-orientacion')}
                </button>
              ) : null}
              {rotacion !== rotacionGuardada ? (
                <button
                  type="button"
                  onClick={() => setRotacion(rotacionGuardada)}
                  className={cn(ctlBoton, ctlSuave)}
                  title={t('spaceeyes.vivo.volver.ayuda')}
                >
                  {t('spaceeyes.vivo.volver')}
                </button>
              ) : null}
            </div>

            {/* El pie explica los controles que se tienen delante, así que
                quien no encuadra lee otro: el de antes hablaba de deslizadores
                y de «Fijar encuadre» que ya no están. */}
            <p className="mt-2 text-[10.5px] leading-snug text-white/60">
              {!puedeEncuadrar ? (
                <>
                  {interpolarNodos(t('spaceeyes.vivo.pie.mirar'), {
                    asi: <strong>{t('spaceeyes.vivo.pie.mirar.asi')}</strong>,
                  })}{' '}
                  {esRelay ? t('spaceeyes.vivo.pie.mirar.relay') : ''}
                  {t('spaceeyes.vivo.pie.mirar.nada')}
                </>
              ) : esRelay ? (
                interpolarNodos(t('spaceeyes.vivo.pie.relay'), {
                  boton: <strong>{t('spaceeyes.vivo.fijar-encuadre')}</strong>,
                })
              ) : (
                interpolarNodos(t('spaceeyes.vivo.pie.telefono'), {
                  boton: <strong>{t('spaceeyes.vivo.fijar-encuadre')}</strong>,
                })
              )}{' '}
              {puedeEncuadrar ? t('spaceeyes.vivo.pie.orientacion') : ''}
            </p>
          </div>
        ) : null}

        {/* Otra persona tiene la vista (teléfonos punto a punto) */}
        {ocupada ? (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 px-6 text-white">
            <div className="max-w-sm text-center">
              <Eye className="mx-auto mb-3 h-9 w-9 text-warning" strokeWidth={1.5} />
              <p className="font-medium">{t('spaceeyes.vivo.en-uso')}</p>
              <p className="mt-1 text-[13px] text-white/70">
                {interpolarNodos(t('spaceeyes.vivo.en-uso.quien'), {
                  quien: <span className="font-medium text-white">{ocupada.con}</span>,
                  min: ocupada.minutos,
                })}
              </p>
              <p className="mt-3 text-[12px] text-white/50">{t('spaceeyes.vivo.en-uso.texto')}</p>
              <button
                type="button"
                onClick={() => {
                  setOcupada(null)
                  void iniciar()
                }}
                className="mt-4 rounded bg-white/15 px-3 py-1.5 text-[12px] hover:bg-white/25"
              >
                {t('spaceeyes.comun.reintentar')}
              </button>
            </div>
          </div>
        ) : null}

        {reencuadrando ? (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 text-white">
            <div className="flex items-center gap-3 text-[13px]">
              <Loader2 className="h-5 w-5 animate-spin" />
              {t('spaceeyes.vivo.aplicando-encuadre')}
            </div>
          </div>
        ) : null}
      </div>
      <Visor
        foto={fotoNueva}
        onCerrar={() => setFotoNueva(null)}
        avisar={(texto, tipo) => (tipo === 'error' ? toast.error(texto) : tipo === 'exito' ? toast.success(texto) : toast.info(texto))}
      />
    </div>
  )
}
