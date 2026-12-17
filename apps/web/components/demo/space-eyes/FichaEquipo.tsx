'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  ChevronLeft,
  CircleHelp,
  Eye,
  Columns2,
  Download,
  Loader2,
  MapPin,
  Maximize2,
  Monitor,
  RefreshCw,
  Upload,
  UserRound,
  XCircle,
  Radio,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { selloDeFoto } from '@/lib/space-eyes-origenes'
import { puedeEncuadrar } from '@/lib/roles'
import { Button } from '@/components/demo/ui/Button'
import { Modal } from '@/components/demo/ui/Modal'
import { actualizarSitioApi } from '@/lib/data/sitios-api'
import {
  equipoApi,
  pedirCapturaApi,
  type FichaEquipoDatos,
  type FotoEquipo,
} from '@/lib/data/space-eyes-api'
import { Bateria, FotoGirada, PildoraConexion, VisorFoto, Senal, calidadSenal, estaEnLinea, fechaHora, gigas, hace } from './piezas'
import { Historial } from './Historial'
import { PantallaYCreativos } from './PantallaYCreativos'
import { VistaEnVivo } from './VistaEnVivo'
import { PantallaConfig } from './PantallaConfig'
import { Auditoria } from './Auditoria'
import { CreativosConfig } from './CreativosConfig'
import { EquipoAdmin } from './EquipoAdmin'
import { Tabs, TabPanel } from '@/components/demo/ui/Tabs'
import { seApi } from '@/lib/data/space-eyes-se'
import { donde as dondeFallo, type FallaSE } from './FallasFlota'
import { nombreDeFallaEnIdioma } from '@/lib/i18n/donde-falla'
import { usePuede, useSesionCtx } from '@/components/demo/shell/SesionContext'
import { formatNumero } from '@/lib/formato-numero'
import { useIdioma } from '@/lib/i18n/contexto'
import { interpolarNodos } from '@/lib/i18n/nodos'

// ============================================================================
//  Space Eyes — la ficha de un equipo.
//
//  ORDEN DE LECTURA, de arriba abajo: qué equipo es y si está vivo; QUÉ ESTÁ
//  VIENDO (la fotografía, que ocupa la mitad de la pantalla); y recién después
//  lo técnico. Alguien que entra por primera vez tiene que poder decir «éste es
//  mi equipo, está en línea y ésta es la última foto que tomó» sin que nadie se
//  lo explique.
//
//  LOS DOS ORÍGENES DE IMAGEN no se mezclan nunca: la captura del equipo y la
//  foto que subió el cliente viven en pestañas separadas y cada una lleva su
//  sello encima. Confundirlas sería el peor error posible de esta pantalla: la
//  foto del cliente es lo que se PROMETIÓ y la captura es lo que HAY.
// ============================================================================

type Vista = 'equipo' | 'cliente' | 'comparar' | 'vivo'
type Captura = 'quieto' | 'pidiendo' | 'esperando' | 'llegó' | 'encolada'

// Cada cuánto se vuelve a preguntar mientras se espera una foto, y por cuánto
// tiempo. Un minuto cubre de sobra lo que tarda un teléfono en despertar, abrir
// la cámara y subir 2 MB; pasado eso se deja de insistir y se dice la verdad en
// vez de girar para siempre.
const SONDEO_MS = 4000
const SONDEOS_MAX = 15

/**
 * Una falla abierta tal como la devuelve la puerta: columnas crudas. El
 * «dónde» NO viene hecho —eso lo arma la aplicación— y por eso se calcula con
 * el mismo `dondeFallo` que usa la pantalla de Fallas.
 */
type FallaAbierta = FallaSE & { id: number; device_id: number; estado: string; nombre: string; detectada_en: string }

/** Las pestañas de la ficha, en el orden en que se preguntan. */
export type PestanaFicha = 'creativos' | 'auditoria' | 'fotos' | 'pantalla' | 'equipo'

/**
 * `pestana` y `vista` abren la ficha por otro sitio que el de siempre.
 *
 * Existen para poder ENLAZAR a un panel concreto —«mira la foto del cliente de
 * este equipo»— y, de paso, para que las pruebas de pantalla puedan mirar cada
 * uno. Sin ellas la ficha abre donde abre siempre: Comprobantes, y dentro de
 * «En vivo» el vivo. No son dos modos del componente: son el punto de entrada.
 */
export function FichaEquipo({
  id,
  pestana = 'creativos',
  vista: vistaInicial = 'vivo',
}: {
  id: number
  pestana?: PestanaFicha
  vista?: Vista
}) {
  const { t, idioma } = useIdioma()
  const [datos, setDatos] = useState<FichaEquipoDatos | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // Arranca en el VIVO y no en la ultima captura: es lo que se viene a ver.
  // Las otras tres vistas siguen ahi, en segundo plano. Ojo con el dato que
  // esto gasta: ver en vivo cuesta ~50 MB por minuto de los datos del equipo
  // (medido en la flota), asi que el vivo NO arranca al abrir la ficha -esa
  // abre en Comprobantes- sino al entrar a esta pestana, que es cuando alguien
  // dijo que queria verlo.
  const [vista, setVista] = useState<Vista>(vistaInicial)
  const [ampliada, setAmpliada] = useState<string | null>(null)
  // Quien puede operar el equipo (pedir fotos, vivo, cambiar ajustes): el mismo
  // permiso que exige la puerta /api/space-eyes/se para escribir.
  const puedeOperar = usePuede('inventario', 'crear')
  // Y quien puede mover lo que la camara VE —lente, zoom, color, enfoque,
  // orientacion y las esquinas de la pantalla—: solo el Dueno. No es un
  // permiso del catalogo sino el rol, porque `inventario.crear` lo tienen
  // tambien el administrador y operaciones, y fue justo con ese permiso que
  // se torcio el encuadre de tres pantallas de G500. El porque esta en
  // `lib/roles.ts`; la puerta del servidor exige lo mismo.
  const { sesion } = useSesionCtx()
  const puedeEncuadrarEquipo = puedeEncuadrar(sesion?.usuario?.rol)
  // Al guardar ajustes de pantalla o creativos, la vista de solo lectura se recarga.
  const [version, setVersion] = useState(0)
  const [captura, setCaptura] = useState<Captura>('quieto')
  const [avisoCaptura, setAvisoCaptura] = useState<string | null>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [fotoElegida, setFotoElegida] = useState(0)
  const archivoRef = useRef<HTMLInputElement | null>(null)
  const sondeo = useRef<ReturnType<typeof setInterval> | null>(null)

  const traer = useCallback(async () => {
    const d = await equipoApi(id, idioma)
    setDatos(d)
    return d
  }, [id, idioma])

  const sincronizar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      await traer()
    } catch (e) {
      setError(e instanceof Error ? e.message : t('spaceeyes.comun.no-consultar'))
    }
    setCargando(false)
  }, [traer, t])

  useEffect(() => {
    void sincronizar()
  }, [sincronizar])

  // Un sondeo abierto al cambiar de pantalla seguiría pidiendo para siempre.
  useEffect(() => () => { if (sondeo.current) clearInterval(sondeo.current) }, [])

  const equipo = datos?.equipo
  const pantalla = datos?.pantalla ?? null

  // Las fallas ABIERTAS de este equipo, para el aviso de arriba. Se lee aparte
  // y no con el resto de la ficha a propósito: va por la puerta de Space Eyes,
  // y si no contesta la ficha se pinta igual, solo que sin el aviso.
  //
  // `version` la mueve cualquier guardado de la ficha, así que marcar una falla
  // como recuperada en la pestaña de Pantalla y fallas apaga este aviso sin
  // recargar la página.
  const [abiertas, setAbiertas] = useState<FallaAbierta[]>([])
  useEffect(() => {
    let vivo = true
    seApi<{ fallas: FallaAbierta[] }>(`fallas?estado=abierta&device_id=${id}`)
      // Se vuelve a filtrar aqui aunque ya se pidio filtrado: en la
      // demostracion esa ruta devuelve el historial entero de TODA la flota e
      // ignora la consulta, y esta banda diria que este equipo esta caido por
      // una falla vieja de otro.
      .then((r) => vivo && setAbiertas((r?.fallas ?? []).filter((f) => f.estado === 'abierta' && f.device_id === id)))
      .catch(() => vivo && setAbiertas([]))
    return () => {
      vivo = false
    }
  }, [id, version])
  const enLinea = equipo ? estaEnLinea(equipo.online, equipo.ultimaConexion) : false
  const fotos = equipo?.fotos ?? []
  const fotoEquipo: FotoEquipo | null = fotos[fotoElegida] ?? fotos[0] ?? null
  const fotoCliente = pantalla?.fotoCliente ?? null

  /**
   * Pedir una foto y ESPERARLA.
   *
   * Que la orden salga no es lo que el usuario vino a ver: vino a ver la foto.
   * Así que al aceptar la orden se queda sondeando hasta que aparezca una foto
   * más nueva que la que ya había, y entonces la muestra sola. Sin esto habría
   * que decirle a la gente «ahora recarga a ver si llegó», que es exactamente el
   * trabajo que la pantalla debería hacer por ella.
   */
  async function tomarFoto() {
    if (!equipo) return
    setAvisoCaptura(null)
    setCaptura('pidiendo')
    const referencia = fotos[0]?.tomadaEn ?? null
    try {
      const r = await pedirCapturaApi(equipo.id, idioma)
      if (!r.enLinea) {
        setCaptura('encolada')
        setAvisoCaptura(r.mensaje)
        return
      }
      setCaptura('esperando')
      setAvisoCaptura(r.mensaje)
      setVista('equipo')

      let vueltas = 0
      if (sondeo.current) clearInterval(sondeo.current)
      sondeo.current = setInterval(async () => {
        vueltas += 1
        try {
          const d = await traer()
          const nueva = d.equipo.fotos[0]?.tomadaEn ?? null
          if (nueva && nueva !== referencia) {
            if (sondeo.current) clearInterval(sondeo.current)
            setFotoElegida(0)
            setCaptura('llegó')
            // Se dice que llegó, y el aviso se va solo: la foto nueva ya está
            // en pantalla, así que dejarlo fijo sería ruido sobre la evidencia.
            const llego = t('spaceeyes.ficha.llego')
            setAvisoCaptura(llego)
            setTimeout(() => {
              setAvisoCaptura((a) => (a === llego ? null : a))
              setCaptura((c) => (c === 'llegó' ? 'quieto' : c))
            }, 6000)
            return
          }
        } catch {
          /* una vuelta fallida no cancela la espera: la siguiente lo reintenta */
        }
        if (vueltas >= SONDEOS_MAX) {
          if (sondeo.current) clearInterval(sondeo.current)
          setCaptura('quieto')
          setAvisoCaptura(t('spaceeyes.ficha.no-llego'))
        }
      }, SONDEO_MS)
    } catch (e) {
      setCaptura('quieto')
      setAvisoCaptura(e instanceof Error ? e.message : t('spaceeyes.comun.no-pedir-foto'))
    }
  }

  /**
   * Subir la foto del cliente.
   *
   * Se guarda en la GALERÍA DE LA PANTALLA (`sitios.fotos`), que es donde ya
   * viven las fotos que sube el cliente desde Inventario, y queda de primera
   * —la primera de la galería es la imagen principal de esa pantalla, regla que
   * ya existía—. Inventarle un almacén propio a este módulo habría dejado dos
   * galerías de la misma pantalla contradiciéndose.
   */
  async function subirFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !pantalla) return
    setSubiendo(true)
    try {
      const dataUrl = await new Promise<string>((res, rej) => {
        const r = new FileReader()
        r.onload = () => res(r.result as string)
        r.onerror = () => rej(new Error(t('spaceeyes.ficha.no-leer-imagen')))
        r.readAsDataURL(file)
      })
      // La galería actual, para no pisarla al agregar.
      const r = await fetch(`/spaces-dooh/api/sitios/${pantalla.id}/media/`, { cache: 'no-store' })
      const actuales = r.ok ? (((await r.json()) as { fotos?: string[] }).fotos ?? []) : []
      const nuevas = [dataUrl, ...actuales]
      await actualizarSitioApi(pantalla.id, { fotos: nuevas, imagenPromocional: dataUrl })
      await traer()
      setVista('cliente')
    } catch (err) {
      setAvisoCaptura(err instanceof Error ? err.message : t('spaceeyes.ficha.no-subir'))
    }
    setSubiendo(false)
  }

  if (cargando && !datos) {
    return (
      <div className="w-full">
        <div className="h-8 w-64 animate-pulse rounded bg-surface-2" />
        <div className="mt-4 h-[420px] animate-pulse rounded-lg bg-surface-2" />
      </div>
    )
  }

  if (error || !equipo) {
    return (
      <div className="w-full">
        {/* Vista móvil (09/12): «‹ Space Eyes» medía 18 px de alto; 44 en táctil. */}
        <Link href="/space-eyes" className="inline-flex min-h-[44px] items-center gap-1.5 text-[12px] text-muted hover:text-ink fino:min-h-0">
          <ChevronLeft className="h-3.5 w-3.5" /> Space Eyes
        </Link>
        <div className="mt-4 flex items-start gap-2 rounded-md border border-[#dc262640] bg-error-soft p-3 text-[12px]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
          <div>
            <div className="font-medium text-ink">{t('spaceeyes.ficha.no-abrir')}</div>
            <div className="text-muted">{error ?? t('spaceeyes.ficha.no-encontrado')}</div>
          </div>
        </div>
      </div>
    )
  }

  const senal = calidadSenal(equipo.senalDbm, idioma)

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-4">
      {/* Migas */}
      <Link href="/space-eyes" className="inline-flex min-h-[44px] items-center gap-1.5 text-[12px] text-muted hover:text-ink fino:min-h-0">
        <ChevronLeft className="h-3.5 w-3.5" /> Space Eyes
      </Link>

      {/* El encabezado del sistema, exacto: icono en cuadro de 40, titulo
          `text-2xl` y subtitulo de 13 —el mismo de Almacen, Clientes o
          Campanas—. Hasta el 3-nov-2026 era de 18 px y semibold, copiado de
          Inventario: se veia MAS CHICO que el de cualquier otra pantalla, y el
          dueno lo noto («veo diferente fuente en space eyes»). Space Eyes no es
          un modulo invitado y no tiene por que pedir permiso para ocupar el
          mismo encabezado que los demas. */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-2 text-ink">
          <Eye className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-[14rem] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-2xl text-ink">{equipo.nombre}</h1>
            <PildoraConexion online={enLinea} pendiente={!equipo.ultimaConexion} />
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted">
            {equipo.empresa && (
              <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium text-ink">{equipo.empresa}</span>
            )}
            {pantalla ? (
              <Link href={`/comercial?sitio=${pantalla.id}`} className="inline-flex min-h-[44px] items-center gap-1.5 hover:text-ink fino:min-h-0">
                <Monitor className="h-3.5 w-3.5" strokeWidth={1.7} />
                {pantalla.nombre}
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 italic">
                <Monitor className="h-3.5 w-3.5" strokeWidth={1.7} />
                {t('spaceeyes.comun.sin-pantalla')}
              </span>
            )}
            {equipo.codigoPantalla && <span className="tabular-nums">· {equipo.codigoPantalla}</span>}
            {equipo.direccion && <span className="truncate">· {equipo.direccion}</span>}
          </div>
        </div>

        {/* Acciones: las dos importantes, a la vista */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Verde: tomar una foto anade una foto al equipo. Regla del dueno
              del 2026-09-30 (convenciones.md, «Color de los botones»): azul para
              asignar o aceptar, verde para anadir o agregar. Este boton vive
              sobre las pestanas, asi que se ve en las cuatro. */}
          <Button
            variant="success"
            size="sm"
            onClick={tomarFoto}
            disabled={captura === 'pidiendo' || captura === 'esperando'}
          >
            {captura === 'pidiendo' || captura === 'esperando' ? (
              <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Camera className="mr-2 h-3.5 w-3.5" />
            )}
            {captura === 'esperando'
              ? t('spaceeyes.ficha.esperando')
              : captura === 'pidiendo'
                ? t('spaceeyes.comun.pidiendo')
                : t('spaceeyes.comun.tomar-foto')}
          </Button>

          <input
            ref={archivoRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={subirFoto}
            aria-hidden
            tabIndex={-1}
          />
          {/* Verde por lo mismo, y porque «Subir» ya es verde en Creativos de
              SPACE OS (app/(app)/(shell)/creativos/page.tsx). */}
          <Button
            variant="success"
            size="sm"
            onClick={() => archivoRef.current?.click()}
            disabled={!pantalla || subiendo}
            title={pantalla ? undefined : t('spaceeyes.ficha.subir.sin-pantalla')}
          >
            {subiendo ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-2 h-3.5 w-3.5" />}
            {t('spaceeyes.ficha.subir')}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => void sincronizar()} aria-label={t('spaceeyes.ficha.actualizar-estado')}>
            <RefreshCw className={cn('h-3.5 w-3.5', cargando && 'animate-spin')} />
          </Button>
        </div>
      </div>

      {avisoCaptura && (
        <div
          className={cn(
            'rounded-md border p-2.5 text-[12px]',
            captura === 'encolada'
              ? 'border-[#f59e0b40] bg-warning-soft text-ink'
              : captura === 'llegó'
                ? 'border-[#1da85040] bg-success-soft text-ink'
                : 'border-border bg-surface-2 text-muted',
          )}
        >
          {avisoCaptura}
        </div>
      )}

      {/* La pantalla está fallando AHORA. Encima de las pestañas y no dentro de
          «Pantalla y fallas», porque quien entra a mirar los comprobantes o el
          vivo tiene que enterarse igual: el correo avisó una vez, de noche, y
          esto sigue aquí hasta que la falla se recupera. */}
      {abiertas.length > 0 && (
        <div className="flex flex-wrap items-start gap-2 rounded-md border border-[#dc262640] bg-error-soft p-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" strokeWidth={2} />
          <div className="min-w-0 flex-1 text-[13px]">
            <p className="font-medium text-ink">
              {abiertas.length === 1
                ? t('spaceeyes.ficha.falla.una', { nombre: nombreDeFallaEnIdioma(abiertas[0].nombre, idioma) })
                : t('spaceeyes.ficha.falla.varias', { n: abiertas.length })}
            </p>
            <p className="mt-0.5 text-[12px] text-muted">
              {abiertas.length === 1
                ? t('spaceeyes.ficha.falla.desde', {
                    donde: dondeFallo(abiertas[0], idioma),
                    cuando: fechaHora(abiertas[0].detectada_en),
                  })
                : t('spaceeyes.ficha.falla.mas-antigua', {
                    cuando: fechaHora(
                      abiertas.reduce((a, b) => (a.detectada_en <= b.detectada_en ? a : b)).detectada_en,
                    ),
                  })}
            </p>
          </div>
        </div>
      )}

      {/* Las pestañas de la ficha, en el orden en que se preguntan.
          ---------------------------------------------------------------------
          Abre en COMPROBANTES, que es lo que vino a ver quien entra a un
          equipo: qué anuncios ha detectado esa pantalla y cuándo. Abría en
          Fotos, que es la materia prima de esa respuesta y no la respuesta.

          «Comprobantes» y no «Creativos» porque es lo que son para quien los
          lee: la prueba de que el anuncio salió. El valor interno sigue siendo
          `creativos` a propósito —es el nombre del concepto en Space Eye, en la
          tabla `device_creatives` y en su API—, y renombrarlo aquí solo
          obligaría a traducirlo de vuelta en cada sitio que hable con el
          servidor. */}
      <Tabs
        defaultValue={pestana}
        tabs={[
          { value: 'creativos', label: t('spaceeyes.ficha.tab.creativos') },
          // Detecciones contesta QUE salio, con su foto; esto contesta CUANTO
          // y A QUE HORA, que es lo que se factura. Son dos preguntas y por eso
          // son dos pestanas: metido dentro de la otra, el catalogo de anuncios
          // -que es lo que la gente viene a ver- quedaria debajo de una tabla.
          { value: 'auditoria', label: t('spaceeyes.ficha.tab.auditoria') },
          { value: 'fotos', label: t('spaceeyes.ficha.tab.vivo') },
          { value: 'pantalla', label: t('spaceeyes.pantalla.titulo') },
          { value: 'equipo', label: t('spaceeyes.comun.equipo') },
        ]}
      >
      <TabPanel value="fotos" className="pt-4">
      <div className="flex flex-col gap-4 xl:flex-row">
        {/* ── La fotografía ── */}
        <div className="min-w-0 flex-1 overflow-hidden rounded-md border border-border bg-surface">
          {/* Selector de origen */}
          <div className="flex flex-wrap items-center gap-2 border-b border-border p-2.5">
            {/* El vivo delante; las otras tres, detras y en voz baja. Eran
                cuatro botones iguales, asi que la pantalla no decia a que
                venia esta pestana: con todo del mismo tamano, el usuario
                elige por costumbre -la ultima captura- y no por lo que
                necesita. Las tres siguen a un clic: no se esconde nada, se
                ordena. */}
            <Pestana activa={vista === 'vivo'} onClick={() => setVista('vivo')} icono={<Radio className="h-3.5 w-3.5" />}>
              {t('spaceeyes.vivo.en-vivo')}
            </Pestana>
            <span className="hidden h-5 w-px shrink-0 bg-border sm:block" aria-hidden />
            <span className="text-[12px] text-muted">{t('spaceeyes.ficha.ver-tambien')}</span>
            <div className="flex flex-wrap items-center gap-0.5">
              <Secundaria activa={vista === 'equipo'} onClick={() => setVista('equipo')} icono={<Camera className="h-3.5 w-3.5" />}>
                {t('spaceeyes.ficha.captura')}
              </Secundaria>
              <Secundaria activa={vista === 'cliente'} onClick={() => setVista('cliente')} icono={<UserRound className="h-3.5 w-3.5" />}>
                {t('spaceeyes.ficha.cliente')}
              </Secundaria>
              <Secundaria
                activa={vista === 'comparar'}
                onClick={() => setVista('comparar')}
                icono={<Columns2 className="h-3.5 w-3.5" />}
                disabled={!fotoCliente || !fotoEquipo}
              >
                {t('spaceeyes.ficha.comparar')}
              </Secundaria>
            </div>
          </div>

          {/* Imagen + barra de estado encima; o el vivo, en el mismo marco */}
          {vista === 'vivo' ? (
            <VistaEnVivo
              embebida
              autoIniciar
              equipo={{ id: equipo.id, nombre: equipo.nombre, appVersion: equipo.versionApp, online: equipo.online }}
              puedeOperar={puedeOperar}
              puedeEncuadrar={puedeEncuadrarEquipo}
              onFoto={() => { void traer() }}
            />
          ) : vista === 'comparar' ? (
            <div className="grid gap-px bg-border sm:grid-cols-2">
              <Panel
                sello={t('spaceeyes.ficha.cliente').toUpperCase()}
                selloClase="bg-[#7c3aed]"
                url={fotoCliente}
                pie={t('spaceeyes.ficha.subida')}
                onAmpliar={setAmpliada}
                alt={t('spaceeyes.ficha.alt-cliente', { nombre: equipo.nombre })}
              />
              <Panel
                sello={t('spaceeyes.ficha.captura').toUpperCase()}
                selloClase="bg-accent"
                url={fotoEquipo?.url ?? null}
                giro={fotoEquipo?.giro ?? 0}
                pie={fotoEquipo ? fechaHora(fotoEquipo.tomadaEn, idioma) : t('spaceeyes.ficha.sin-capturas-min')}
                onAmpliar={setAmpliada}
                alt={t('spaceeyes.ficha.alt-captura', { nombre: equipo.nombre })}
              />
            </div>
          ) : (
            <div className="relative aspect-[16/10] max-h-[70vh] w-full bg-[#12100e]">
              {vista === 'equipo' ? (
                fotoEquipo ? (
                  <FotoGirada
                    src={fotoEquipo.url}
                    previa={fotoEquipo.miniatura}
                    alt={t('spaceeyes.ficha.alt-captura', { nombre: equipo.nombre })}
                    giro={fotoEquipo.giro}
                  />
                ) : (
                  <Vacio texto={t('spaceeyes.ficha.sin-fotos')} />
                )
              ) : fotoCliente ? (
                <FotoGirada src={fotoCliente} alt={t('spaceeyes.ficha.alt-cliente', { nombre: equipo.nombre })} />
              ) : (
                <Vacio
                  texto={
                    pantalla
                      ? t('spaceeyes.ficha.cliente.vacio')
                      : t('spaceeyes.ficha.cliente.sin-pantalla')
                  }
                />
              )}

              {/* La barra de estado, SOBRE la fotografía */}
              <div className="absolute inset-x-0 top-0 flex flex-wrap items-center gap-x-4 gap-y-1.5 bg-gradient-to-b from-black/80 via-black/45 to-transparent p-3">
                <PildoraConexion online={enLinea} pendiente={!equipo.ultimaConexion} sobreFoto />
                <span className="text-[12px] text-white/85">
                  {interpolarNodos(t('spaceeyes.ficha.barra.conexion'), {
                    valor: <strong className="font-semibold text-white">{hace(equipo.ultimaConexion, idioma)}</strong>,
                  })}
                </span>
                <span className="text-[12px] text-white/85">
                  {interpolarNodos(t('spaceeyes.ficha.barra.bateria'), {
                    valor: (
                      <strong className="font-semibold text-white">{equipo.bateriaPct != null ? `${equipo.bateriaPct}%` : '—'}</strong>
                    ),
                  })}
                </span>
                <span className="text-[12px] text-white/85">
                  {equipo.redOperador ?? (equipo.redTipo === 'WIFI' ? 'WiFi' : t('spaceeyes.ficha.barra.red'))}{' '}
                  <strong className="font-semibold text-white">{senal.texto}</strong>
                  {equipo.senalDbm != null && <span className="text-white/60"> · {equipo.senalDbm} dBm</span>}
                </span>
                {fotoEquipo?.tomadaEn && vista === 'equipo' && (
                  <span className="ml-auto text-[12px] text-white/85">
                    {interpolarNodos(t('spaceeyes.ficha.barra.captura'), {
                      valor: <strong className="font-semibold text-white">{hace(fotoEquipo.tomadaEn, idioma)}</strong>,
                    })}
                  </span>
                )}
              </div>

              {/* Sello de origen y acciones sobre la imagen */}
              {((vista === 'equipo' && fotoEquipo) || (vista === 'cliente' && fotoCliente)) && (
                <div className="absolute inset-x-0 bottom-0 flex items-end gap-2 bg-gradient-to-t from-black/75 to-transparent p-3">
                  <div className="min-w-0 flex-1">
                    <span
                      className={cn(
                        'inline-block rounded px-2 py-0.5 text-[10px] font-bold tracking-[0.07em] text-white',
                        vista === 'equipo' ? 'bg-accent' : 'bg-[#7c3aed]',
                      )}
                    >
                      {(vista === 'equipo' ? t('spaceeyes.ficha.captura') : t('spaceeyes.ficha.cliente')).toUpperCase()}
                    </span>
                    <div className="mt-1.5 text-[12px] tabular-nums text-white/90">
                      {vista === 'equipo'
                        ? `${fechaHora(fotoEquipo?.tomadaEn ?? null, idioma)}${selloDeFoto(fotoEquipo?.origen, fotoEquipo?.campana, idioma) ? ` · ${selloDeFoto(fotoEquipo?.origen, fotoEquipo?.campana, idioma)}` : ''}`
                        : t('spaceeyes.ficha.subida')}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={t('spaceeyes.ficha.ampliar')}
                    onClick={() => setAmpliada(vista === 'equipo' ? (fotoEquipo?.url ?? null) : fotoCliente)}
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-white/25 bg-black/45 text-white hover:bg-black/65"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                  {vista === 'equipo' && fotoEquipo && (
                    <a
                      href={fotoEquipo.url}
                      download
                      aria-label={t('spaceeyes.comun.descargar')}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-white/25 bg-black/45 text-white hover:bg-black/65"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}

              {/* Velo mientras el equipo va por la foto */}
              {(captura === 'pidiendo' || captura === 'esperando') && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70">
                  <Loader2 className="h-9 w-9 animate-spin text-white" strokeWidth={1.5} />
                  <div className="text-[14px] font-medium text-white">{t('spaceeyes.ficha.velo')}</div>
                  <div className="text-[12px] text-white/70">{t('spaceeyes.ficha.velo.tarda')}</div>
                </div>
              )}
            </div>
          )}

          {/* Veredicto de IA + capturas recientes */}
          {vista !== 'vivo' && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border p-3">
            {fotoEquipo ? <Veredicto foto={fotoEquipo} /> : <span className="text-[12px] text-muted">{t('spaceeyes.ficha.sin-capturas')}</span>}
            {fotoEquipo?.ancho && (
              <>
                <span className="h-4 w-px bg-border" />
                <span className="text-[12px] tabular-nums text-muted">
                  {fotoEquipo.ancho} × {fotoEquipo.alto}
                </span>
              </>
            )}
            {fotoEquipo?.gps && (
              <span className="inline-flex items-center gap-1.5 text-[12px] tabular-nums text-muted">
                <MapPin className="h-3.5 w-3.5" strokeWidth={1.7} />
                {fotoEquipo.gps.lat.toFixed(5)}, {fotoEquipo.gps.lng.toFixed(5)}
              </span>
            )}

            {fotos.length > 1 && (
              <div className="ml-auto flex items-center gap-1.5">
                <span className="text-[11px] text-muted">{t('spaceeyes.ficha.recientes')}</span>
                {fotos.slice(0, 5).map((f, i) => (
                  <button
                    key={`${f.url}-${i}`}
                    type="button"
                    onClick={() => {
                      setFotoElegida(i)
                      setVista('equipo')
                    }}
                    aria-label={t('spaceeyes.ficha.captura-del', { fecha: fechaHora(f.tomadaEn, idioma) })}
                    className={cn(
                      'relative h-9 w-14 overflow-hidden rounded border',
                      i === fotoElegida ? 'border-accent ring-1 ring-accent' : 'border-border hover:border-border-strong',
                    )}
                  >
                    <FotoGirada src={f.miniatura} alt="" giro={f.giro} />
                  </button>
                ))}
              </div>
            )}
          </div>
          )}
        </div>

        {/* ── Lo técnico ── */}
        <div className="flex w-full shrink-0 flex-col gap-3 xl:w-[340px]">
          <Tarjeta titulo={t('spaceeyes.ficha.energia')}>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-semibold leading-none text-ink">
                {equipo.bateriaPct != null ? `${equipo.bateriaPct}%` : '—'}
              </span>
              {equipo.cargando != null && (
                <span className={cn('text-[12px]', equipo.cargando ? 'text-success' : 'text-muted')}>
                  {equipo.cargando ? t('spaceeyes.ficha.cargando') : t('spaceeyes.ficha.sin-cargar')}
                </span>
              )}
            </div>
            {equipo.bateriaPct != null && (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
                <div
                  className={cn(
                    'h-full',
                    equipo.bateriaPct >= 50 ? 'bg-success' : equipo.bateriaPct >= 20 ? 'bg-warning' : 'bg-error',
                  )}
                  style={{ width: `${Math.max(2, equipo.bateriaPct)}%` }}
                />
              </div>
            )}
            <div className="mt-3 flex gap-5">
              <Dato etiqueta={t('spaceeyes.ficha.temp-bateria')} valor={equipo.bateriaTemp != null ? `${equipo.bateriaTemp} °C` : null} />
              <Dato etiqueta={t('spaceeyes.ficha.temp-equipo')} valor={equipo.equipoTemp != null ? `${equipo.equipoTemp} °C` : null} />
            </div>
          </Tarjeta>

          <Tarjeta titulo={t('spaceeyes.ficha.conexion')}>
            <div className="flex items-center gap-2.5">
              <Senal dbm={equipo.senalDbm} tipo={equipo.redTipo} operador={equipo.redOperador} className="text-[13px]" />
              <span className="text-[12px] text-muted">
                {senal.texto}
                {equipo.senalDbm != null ? ` · ${equipo.senalDbm} dBm` : ''}
              </span>
            </div>
            {equipo.datos && (equipo.datos.movilMes != null || equipo.datos.wifiMes != null) && (
              <div className="mt-3 border-t border-border pt-3">
                <div className="flex items-baseline justify-between text-[11px]">
                  <span className="text-muted">{t('spaceeyes.ficha.datos-mes')}</span>
                  <span className="tabular-nums text-ink">
                    {gigas((equipo.datos.movilMes ?? 0) + (equipo.datos.wifiMes ?? 0), idioma)}
                  </span>
                </div>
                <div className="mt-2 flex gap-4 text-[11px] text-muted">
                  <span>{t('spaceeyes.senal.movil')} {gigas(equipo.datos.movilMes, idioma)}</span>
                  <span>WiFi {gigas(equipo.datos.wifiMes, idioma)}</span>
                </div>
              </div>
            )}
          </Tarjeta>

          <Tarjeta titulo={t('spaceeyes.ficha.pantalla')}>
            {pantalla ? (
              <div className="flex gap-3">
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-md bg-surface-2">
                  {fotoCliente ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={fotoCliente} alt="" className="h-full w-full object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-medium text-ink">{pantalla.nombre}</div>
                  <div className="text-[11px] tabular-nums text-muted">{equipo.codigoPantalla}</div>
                  {/* Vista móvil (09/12): «Abrir la ficha» medía 15 px de alto; 44 en táctil. */}
                  <Link href={`/comercial?sitio=${pantalla.id}`} className="inline-flex min-h-[44px] items-center text-[12px] font-medium text-accent hover:underline fino:min-h-0">
                    {t('spaceeyes.ficha.abrir-ficha')}
                  </Link>
                </div>
              </div>
            ) : (
              <p className="text-[12px] text-muted">
                {interpolarNodos(t('spaceeyes.ficha.sin-sitio'), {
                  codigo: <span className="tabular-nums text-ink">{equipo.codigoPantalla ?? '—'}</span>,
                })}
              </p>
            )}
          </Tarjeta>

          {/* Secundario y plegado: la ficha no espera por el histórico */}
          <Historial id={equipo.id} />

          <Tarjeta titulo={t('spaceeyes.ficha.detalles')}>
            <dl className="flex flex-col gap-2">
              <Fila etiqueta={t('spaceeyes.comun.modelo')} valor={[equipo.fabricante, equipo.modelo].filter(Boolean).join(' ') || null} />
              <Fila etiqueta={t('spaceeyes.ficha.version-agente')} valor={equipo.versionApp} />
              <Fila
                etiqueta={t('spaceeyes.comun.almacenamiento')}
                valor={equipo.almacenamientoLibreMb != null ? `${formatNumero(equipo.almacenamientoLibreMb, 0, idioma)} MB` : null}
              />
              <Fila etiqueta={t('spaceeyes.ficha.capturas')} valor={formatNumero(fotos.length, 0, idioma)} />
            </dl>
          </Tarjeta>
        </div>
      </div>

      </TabPanel>

      <TabPanel value="pantalla" className="flex flex-col gap-4 pt-4">
        <PantallaConfig
          equipoId={equipo.id}
          puedeOperar={puedeOperar}
          puedeEncuadrar={puedeEncuadrarEquipo}
          onCambio={() => setVersion((v) => v + 1)}
        />
        {/* Lo que el equipo vio en su pantalla: fallas e historial (APK 0.15+) */}
        <PantallaYCreativos key={version} id={equipo.id} onAmpliar={setAmpliada} soloFallas />
      </TabPanel>

      <TabPanel value="creativos" className="pt-4">
        <CreativosConfig equipoId={equipo.id} puedeOperar={puedeOperar} onAmpliar={setAmpliada} onCambio={() => setVersion((v) => v + 1)} />
      </TabPanel>

      <TabPanel value="auditoria" className="pt-4">
        <Auditoria id={equipo.id} />
      </TabPanel>

      <TabPanel value="equipo" className="pt-4">
        <EquipoAdmin
          equipoId={equipo.id}
          puedeOperar={puedeOperar}
          puedeEncuadrar={puedeEncuadrarEquipo}
          onCambio={() => { void traer() }}
        />
      </TabPanel>
      </Tabs>

      {/* Lightbox */}
      <Modal open={!!ampliada} onOpenChange={(v) => !v && setAmpliada(null)} size="lg" title={equipo.nombre}>
        {ampliada && <VisorFoto src={ampliada} alt={t('spaceeyes.ficha.alt-fotografia', { nombre: equipo.nombre })} />}
      </Modal>
    </div>
  )
}

/**
 * Lo mismo que `Pestana`, en voz baja: sin recuadro y en gris mientras no es
 * la vista activa. Es la diferencia entre «elige una de cuatro» y «esto es lo
 * que hay, y ademas puedes ver estas otras».
 */
function Secundaria({
  activa,
  onClick,
  icono,
  disabled,
  children,
}: {
  activa: boolean
  onClick: () => void
  icono: React.ReactNode
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex h-[44px] items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-[12px] transition-colors fino:h-8',
        activa ? 'bg-surface-2 text-ink' : 'text-muted hover:bg-surface-2 hover:text-ink',
        disabled && 'cursor-not-allowed opacity-40 hover:bg-transparent hover:text-muted',
      )}
    >
      {icono}
      {children}
    </button>
  )
}

function Pestana({
  activa,
  onClick,
  icono,
  disabled,
  children,
}: {
  activa: boolean
  onClick: () => void
  icono: React.ReactNode
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        // Vista móvil (09/12): pestaña a 44 px en táctil (medía 28).
        'inline-flex h-[44px] items-center gap-1.5 whitespace-nowrap rounded-md border px-3 text-[12px] font-medium transition-colors fino:h-8',
        activa
          ? 'border-accent bg-accent-soft text-accent'
          : 'border-border-strong bg-surface text-ink hover:bg-surface-2',
        disabled && 'cursor-not-allowed opacity-45 hover:bg-surface',
      )}
    >
      {icono}
      {children}
    </button>
  )
}

function Panel({
  sello,
  selloClase,
  url,
  giro = 0,
  pie,
  alt,
  onAmpliar,
}: {
  sello: string
  selloClase: string
  url: string | null
  giro?: number
  pie: string
  alt: string
  onAmpliar: (url: string) => void
}) {
  const t = useIdioma().t
  return (
    <div className="bg-surface">
      <div className="flex items-center gap-2 p-2.5">
        <span className={cn('rounded px-2 py-0.5 text-[10px] font-bold tracking-[0.07em] text-white', selloClase)}>{sello}</span>
        <span className="truncate text-[11px] text-muted">{pie}</span>
      </div>
      <div className="relative aspect-[4/3] max-h-[60vh] w-full bg-[#12100e]">
        {url ? (
          <button type="button" onClick={() => onAmpliar(url)} className="relative block h-full w-full" aria-label={t('spaceeyes.ficha.ampliar-sello', { sello })}>
            <FotoGirada src={url} alt={alt} giro={giro} />
          </button>
        ) : (
          <Vacio texto={t('spaceeyes.ficha.sin-fotografia')} />
        )}
      </div>
    </div>
  )
}

function Vacio({ texto }: { texto: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
      <CameraOff className="h-7 w-7 text-white/35" strokeWidth={1.4} />
      <span className="text-[12px] text-white/60">{texto}</span>
    </div>
  )
}

function Tarjeta({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-border bg-surface p-3">
      <div className="text-[11px] uppercase tracking-wide text-muted">{titulo}</div>
      <div className="mt-2">{children}</div>
    </div>
  )
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string | null }) {
  const t = useIdioma().t
  return (
    <div>
      <div className="text-[11px] text-muted">{etiqueta}</div>
      <div className={cn('text-[13px] tabular-nums', valor ? 'text-ink' : 'text-muted')}>{valor ?? t('spaceeyes.comun.sin-dato')}</div>
    </div>
  )
}

function Fila({ etiqueta, valor }: { etiqueta: string; valor: string | null }) {
  const t = useIdioma().t
  return (
    <div className="flex items-baseline justify-between gap-3 text-[12px]">
      <dt className="text-muted">{etiqueta}</dt>
      <dd className={cn('text-right', valor ? 'text-ink' : 'text-muted')}>{valor ?? t('spaceeyes.comun.sin-dato')}</dd>
    </div>
  )
}

// Dictamen de IA de la captura. Mismos tres estados que la ficha comercial, para
// que una foto no signifique una cosa en una pantalla y otra en la de al lado.
// Las MISMAS claves que la vision de Space Eye en la ficha comercial
// (`comercial.eye.*`): una foto no puede decir una cosa en una pantalla y otra
// en la de al lado, tampoco en ingles.
function Veredicto({ foto }: { foto: FotoEquipo }) {
  const t = useIdioma().t
  const pct = foto.score != null ? `${Math.round(foto.score * 100)}%` : null
  if (foto.esCorrecta === true) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#0f7a55]">
        <CheckCircle2 className="h-4 w-4" strokeWidth={1.8} /> {t('comercial.eye.correcto')}
        {pct ? t('comercial.eye.confianza', { pct }) : ''}
      </span>
    )
  }
  if (foto.esCorrecta === false) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-error">
        <XCircle className="h-4 w-4" strokeWidth={1.8} /> {t('comercial.eye.no-coincide')}
        {pct ? ` · ${pct}` : ''}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-muted">
      <CircleHelp className="h-4 w-4" strokeWidth={1.8} /> {t('spaceeyes.ficha.ia-pendiente')}
    </span>
  )
}
