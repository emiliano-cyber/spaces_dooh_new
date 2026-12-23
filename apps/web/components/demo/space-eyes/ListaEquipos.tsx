'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  BatteryLow,
  Camera,
  CameraOff,
  Clock,
  Eye,
  Loader2,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { Button } from '@/components/demo/ui/Button'
import { listarEquiposApi, type EquipoResumen } from '@/lib/data/space-eyes-api'
import { Bateria, FotoGirada, PildoraConexion, Senal, estaEnLinea, hace, haceSinPrefijo, tonoBateria } from './piezas'
import { useIdioma } from '@/lib/i18n/contexto'
import { formatNumero } from '@/lib/formato-numero'
import { textoDeActualizacion } from '@/lib/space-eyes-actualizacion'
import {
  CLAVE_LISTA_GUARDADA,
  empresaQueAplica,
  leerListaGuardada,
  serializarListaGuardada,
  useVistaLista,
} from '@/lib/space-eyes-vista-lista'
import { useSesionCtx } from '@/components/demo/shell/SesionContext'

// ============================================================================
//  Space Eyes — el listado.
//
//  La pregunta que contesta esta pantalla no es «qué equipos tengo» sino «hay
//  algo que atender ahora mismo». Por eso lo primero son los cuatro números de
//  arriba, y por eso cada equipo enseña SU ÚLTIMA FOTO: un equipo que reporta
//  bien pero lleva una semana viendo una lona caída solo se nota mirando.
//
//  VISTE COMO EL RESTO DEL SISTEMA, no como un módulo invitado. El encabezado
//  es el mismo patrón —icono en cuadro de 40, título `text-2xl`, subtítulo de
//  13—, el selector
//  de filtros es el mismo segmentado con el que Inventario elige entre lista,
//  contrato y carga masiva, y los bordes, radios y tamaños salen de ahí. Lo
//  único que NO se copia es la tabla: aquí cada fila tiene una fotografía que
//  vale más que cualquier columna.
// ============================================================================

export function ListaEquipos() {
  const { t, idioma } = useIdioma()
  const [equipos, setEquipos] = useState<EquipoResumen[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [noConfigurado, setNoConfigurado] = useState(false)
  const [cargando, setCargando] = useState(true)
  // El filtro y la empresa NO se olvidan al salir: quien vive en «Atención» o
  // lleva una sola empresa volvía a elegir lo mismo cada vez que entraba o
  // volvía de la ficha de un equipo. La lista de filtros y el tipo viven en
  // `lib/space-eyes-vista-lista` junto con lo que se guarda.
  const { sesion } = useSesionCtx()
  const { vista, elegirFiltro, elegirEmpresa } = useVistaLista(sesion?.usuario?.id)
  const filtro = vista.filtro
  const [busqueda, setBusqueda] = useState('')

  const sincronizar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const d = await listarEquiposApi(idioma)
      setNoConfigurado(!d.disponible)
      setEquipos(d.equipos)
      try {
        window.localStorage.setItem(CLAVE_LISTA_GUARDADA, serializarListaGuardada(d.equipos))
      } catch {
        /* sin espacio o modo privado: la próxima vez carga como antes */
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('spaceeyes.comun.no-consultar'))
    }
    setCargando(false)
  }, [t, idioma])

  // Lo último que se vio, enseguida; `sincronizar` lo reemplaza al llegar.
  useEffect(() => {
    try {
      const guardada = leerListaGuardada<EquipoResumen>(window.localStorage.getItem(CLAVE_LISTA_GUARDADA))
      if (guardada) setEquipos((ya) => ya ?? guardada)
    } catch {
      /* localStorage no disponible */
    }
  }, [])

  useEffect(() => {
    void sincronizar()
  }, [sincronizar])

  const conEstado = useMemo(
    () => (equipos ?? []).map((e) => ({ ...e, enLinea: estaEnLinea(e.online, e.ultimaConexion) })),
    [equipos],
  )

  // «Atención» no es solo estar caído: una batería por debajo de 20% en un sitio
  // sin corriente es el aviso que llega DÍAS antes de que el equipo se apague.
  //
  // Y una pantalla con falla abierta entra aquí aunque el equipo esté en línea
  // y con batería llena: el teléfono puede estar perfectamente y la pantalla
  // que vigila, apagada. Ese es justo el caso que este módulo existe para ver.
  const necesitaAtencion = useCallback(
    (e: { enLinea: boolean; bateriaPct: number | null; falla?: unknown }) =>
      !e.enLinea || tonoBateria(e.bateriaPct) === 'rojo' || !!e.falla,
    [],
  )

  const empresas = useMemo(
    () => Array.from(new Set(conEstado.map((e) => e.empresa).filter((x): x is string => !!x))).sort(),
    [conEstado],
  )

  // La empresa guardada puede haber dejado de existir: entonces se enseña la
  // flota entera, sin borrar la preferencia. Ver `empresaQueAplica`.
  const empresa = empresaQueAplica(vista.empresa, empresas)

  const visibles = useMemo(() => {
    const t = busqueda.trim().toLowerCase()
    return conEstado.filter((e) => {
      if (filtro === 'linea' && !e.enLinea) return false
      if (filtro === 'sin-linea' && e.enLinea) return false
      if (filtro === 'atencion' && !necesitaAtencion(e)) return false
      if (filtro === 'manual' && e.actualizacion?.sola !== false) return false
      if (empresa !== 'todas' && e.empresa !== empresa) return false
      if (!t) return true
      return (
        e.nombre.toLowerCase().includes(t) ||
        (e.codigoPantalla ?? '').toLowerCase().includes(t) ||
        (e.pantalla?.nombre ?? '').toLowerCase().includes(t)
      )
    })
  }, [conEstado, filtro, empresa, busqueda, necesitaAtencion])

  const enLinea = conEstado.filter((e) => e.enLinea).length
  const caidos = conEstado.length - enLinea
  const bateriaBaja = conEstado.filter((e) => tonoBateria(e.bateriaPct) === 'rojo').length
  const ultimaCaptura = conEstado
    .map((e) => e.ultimaFoto?.tomadaEn)
    .filter((x): x is string => !!x)
    .sort()
    .pop()

  return (
    <div className="w-full space-y-4">
      {/* El encabezado de Inventario, exacto. En celular los botones bajan a
          su propia fila: a 390 px el título quedaba en una columna de una
          palabra por renglón. */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-2 text-ink">
          <Eye className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-[12rem] flex-1">
          <h1 className="text-2xl text-ink">Space Eyes</h1>
          <p className="text-[13px] text-muted">
            {t('spaceeyes.lista.descripcion')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => void sincronizar()} disabled={cargando}>
            {cargando ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            )}
            {t('spaceeyes.comun.actualizar')}
          </Button>
          <Link href="/space-eyes/nuevo">
            {/* Verde porque es un alta, no un guardado: la regla del dueno del
                2026-09-30 (convenciones.md, «Color de los botones») reserva el
                azul para asignar o aceptar y pide verde para anadir. Era el
                unico «Agregar» de la aplicacion que seguia en azul. */}
            <Button variant="success" size="sm">
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              {t('spaceeyes.alta.titulo')}
            </Button>
          </Link>
        </div>
      </div>

      {noConfigurado ? (
        <div className="rounded-md border border-border bg-surface-2 p-4 text-[13px] text-muted">
          {t('spaceeyes.lista.no-configurado')}
        </div>
      ) : error ? (
        <div className="flex items-start gap-2 rounded-md border border-[#dc262640] bg-error-soft p-3 text-[12px]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
          <div>
            <div className="font-medium text-ink">{t('spaceeyes.comun.no-consultar')}</div>
            <div className="text-muted">{error}</div>
          </div>
        </div>
      ) : (
        <>
          {/* Los cuatro números que deciden si hay que hacer algo hoy */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Indicador
              titulo={t('spaceeyes.conexion.en-linea')}
              valor={enLinea}
              pie={t(conEstado.length === 1 ? 'spaceeyes.lista.kpi.de-equipos.uno' : 'spaceeyes.lista.kpi.de-equipos.otros', {
                n: formatNumero(conEstado.length, 0, idioma),
              })}
              punto="bg-success"
            />
            <Indicador titulo={t('spaceeyes.conexion.sin')} valor={caidos} pie={t('spaceeyes.lista.kpi.mas-10')} punto="bg-error" />
            <Indicador
              titulo={t('spaceeyes.lista.kpi.bateria')}
              valor={bateriaBaja}
              pie={t('spaceeyes.lista.kpi.bajo-20')}
              icono={<BatteryLow className="h-3.5 w-3.5 text-warning" strokeWidth={1.8} />}
            />
            <Indicador
              titulo={t('spaceeyes.lista.kpi.ultima')}
              valor={ultimaCaptura ? haceSinPrefijo(ultimaCaptura, idioma) : '—'}
              pie={ultimaCaptura ? t('spaceeyes.lista.kpi.flota') : t('spaceeyes.lista.kpi.sin-fotos')}
              icono={<Camera className="h-3.5 w-3.5 text-muted" strokeWidth={1.8} />}
            />
          </div>

          {/* Filtros: el mismo segmentado de Inventario */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Vista móvil (09/12): en un inline-flex de 329 px los filtros se
                aplastaban («En línea · 4» en tres renglones). En táctil van en
                una rejilla de dos columnas a lo ancho; con ratón, como antes.

                «Sin conexión» es su propia vía desde el 17-dic. Estaba dentro de
                «Atención», que también junta batería baja y pantallas con falla:
                quien sale a levantar equipos caídos tenía que leer la lista
                entera para saber cuáles eran los suyos. En táctil son dos
                columnas, y el quinto -el más largo- ocupa el renglón entero
                para no quedarse solo en media fila. */}
            <div className="grid w-full grid-cols-2 gap-0.5 rounded-md border border-border bg-surface p-0.5 text-[13px] fino:inline-flex fino:w-auto fino:gap-0">
              <Pestana activa={filtro === 'todos'} onClick={() => elegirFiltro('todos')}>
                {t('spaceeyes.lista.filtro.todos', { n: formatNumero(conEstado.length, 0, idioma) })}
              </Pestana>
              <Pestana activa={filtro === 'linea'} onClick={() => elegirFiltro('linea')}>
                {t('spaceeyes.lista.filtro.linea', { n: enLinea })}
              </Pestana>
              <Pestana activa={filtro === 'sin-linea'} onClick={() => elegirFiltro('sin-linea')}>
                {t('spaceeyes.lista.filtro.sin-linea', { n: formatNumero(caidos, 0, idioma) })}
              </Pestana>
              <Pestana activa={filtro === 'atencion'} onClick={() => elegirFiltro('atencion')}>
                {t('spaceeyes.lista.filtro.atencion', { n: formatNumero(conEstado.filter(necesitaAtencion).length, 0, idioma) })}
              </Pestana>
              <Pestana
                activa={filtro === 'manual'}
                onClick={() => elegirFiltro('manual')}
                className="col-span-2 fino:col-span-1"
              >
                {t('spaceeyes.lista.filtro.manual', { n: conEstado.filter((e) => e.actualizacion?.sola === false).length })}
              </Pestana>
            </div>

            {empresas.length > 1 && (
              <>
                <label className="sr-only" htmlFor="se-empresa">
                  {t('spaceeyes.lista.empresa')}
                </label>
                <select
                  id="se-empresa"
                  value={empresa}
                  onChange={(e) => elegirEmpresa(e.target.value)}
                  className="h-8 rounded border border-border-strong bg-surface px-2 text-[12px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <option value="todas">{t('spaceeyes.lista.empresas')}</option>
                  {empresas.map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                </select>
              </>
            )}

            <div className="relative ml-auto w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                strokeWidth={1.8}
              />
              <label className="sr-only" htmlFor="se-buscar">
                {t('spaceeyes.lista.buscar')}
              </label>
              <input
                id="se-buscar"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder={t('spaceeyes.lista.buscar')}
                className="h-9 w-full rounded border border-border-strong bg-surface pl-8 pr-3 text-[13px] text-ink outline-none placeholder:text-muted focus-visible:ring-2 focus-visible:ring-accent"
              />
            </div>
          </div>

          {/* Rejilla */}
          {cargando && !equipos ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 min-[1900px]:grid-cols-5 min-[2400px]:grid-cols-6">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-60 animate-pulse rounded-md bg-surface-2" />
              ))}
            </div>
          ) : visibles.length === 0 ? (
            <div className="rounded-md border border-border bg-surface-2 px-3 py-10 text-center text-[13px] text-muted">
              {conEstado.length === 0
                ? t('spaceeyes.comun.sin-equipos')
                : t('spaceeyes.lista.sin-coincidencias')}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 min-[1900px]:grid-cols-5 min-[2400px]:grid-cols-6">
              {visibles.map((e) => (
                <TarjetaEquipo key={e.id} equipo={e} enLinea={e.enLinea} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function Indicador({
  titulo,
  valor,
  pie,
  punto,
  icono,
}: {
  titulo: string
  valor: number | string
  pie: string
  punto?: string
  icono?: React.ReactNode
}) {
  return (
    <div className="rounded-md border border-border bg-surface p-3">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted">
        {punto ? <span className={cn('h-1.5 w-1.5 rounded-full', punto)} /> : icono}
        {titulo}
      </div>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <span className="text-lg font-semibold leading-none text-ink">{valor}</span>
        <span className="text-[12px] text-muted">{pie}</span>
      </div>
    </div>
  )
}

// El mismo selector de vía que usa Inventario. Antes eran pastillas negras, que
// en esta casa no existen en ningún otro módulo.
function Pestana({
  activa,
  onClick,
  className,
  children,
}: {
  activa: boolean
  onClick: () => void
  className?: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        // Vista móvil (09/12): 44 px en táctil y centrado en su celda. Sin
        // nowrap: «Se actualizan a mano · 2» no cabe en media fila de 360 px, y
        // con dos columnas como mucho parte en dos renglones, no en tres.
        'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded px-3 py-1.5 text-center transition-colors duration-150 fino:min-h-0 fino:justify-start fino:text-left',
        activa ? 'bg-surface-2 font-medium text-ink' : 'bg-transparent text-muted hover:text-ink',
        className,
      )}
    >
      {children}
    </button>
  )
}

function TarjetaEquipo({ equipo: e, enLinea }: { equipo: EquipoResumen; enLinea: boolean }) {
  const { t, idioma } = useIdioma()
  return (
    <Link
      href={`/space-eyes/${e.id}`}
      className="group block overflow-hidden rounded-md border border-border bg-surface transition-colors duration-150 hover:border-border-strong"
    >
      {/* La última captura manda: es lo que se viene a ver */}
      <div className="relative aspect-[16/9] overflow-hidden bg-surface-2">
        {e.ultimaFoto ? (
          <FotoGirada src={e.ultimaFoto.miniatura} alt={t('spaceeyes.lista.alt-captura', { nombre: e.nombre })} giro={e.ultimaFoto.giro} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1.5 text-muted">
            <CameraOff className="h-5 w-5" strokeWidth={1.4} />
            <span className="text-[12px]">{t('spaceeyes.lista.sin-capturas')}</span>
          </div>
        )}
        <PildoraConexion online={enLinea} pendiente={!e.ultimaConexion} sobreFoto className="absolute left-2 top-2" />
        {/* La falla abierta, ENCIMA de la foto y mientras dure. El correo avisa
            una vez y de madrugada no lo lee nadie; esto sigue aquí a la mañana
            siguiente y se va solo cuando la pantalla se recupera. */}
        {e.falla && (
          <span className="absolute right-2 top-2 inline-flex max-w-[85%] items-center gap-1.5 rounded-full bg-error px-2 py-0.5 text-[10.5px] font-medium text-white shadow-sm">
            <AlertTriangle className="h-3 w-3 shrink-0" strokeWidth={2.2} />
            <span className="truncate">
              {e.falla.nombre}
              {e.falla.cuantas > 1 ? ` +${e.falla.cuantas - 1}` : ''}
            </span>
          </span>
        )}
        {e.ultimaFoto?.tomadaEn && (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[10.5px] text-white backdrop-blur-sm">
            <Clock className="h-3 w-3" strokeWidth={2} />
            {hace(e.ultimaFoto.tomadaEn, idioma)}
          </span>
        )}
      </div>

      <div className="p-3">
        <div className="line-clamp-2 break-words text-[13px] font-medium leading-snug text-ink" title={e.nombre}>
          {e.nombre}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
          {e.empresa && <span className="rounded bg-surface-2 px-1.5 py-0.5 font-medium text-ink">{e.empresa}</span>}
          {e.pantalla ? (
            <span className="truncate">{e.pantalla.nombre}</span>
          ) : e.codigoPantalla ? (
            <span className="demo-num">{e.codigoPantalla}</span>
          ) : (
            <span className="italic">{t('spaceeyes.comun.sin-pantalla')}</span>
          )}
        </div>

        {e.falla && (
          <div className="mt-1.5 text-[11.5px] font-medium text-error" title={`${e.falla.nombre} · ${e.falla.donde}`}>
            {t('spaceeyes.lista.falla', { cuando: hace(e.falla.desde), donde: e.falla.donde })}
          </div>
        )}

        {e.actualizacion && !e.actualizacion.sola && (
          <div
            className={cn(
              'mt-1.5 text-[11.5px]',
              e.actualizacion.tono === 'visita' ? 'text-error' : 'text-warning',
            )}
            title={textoDeActualizacion(e.actualizacion.texto, idioma)}
          >
            {e.actualizacion.tono === 'visita' ? t('spaceeyes.lista.actualizar.visita') : t('spaceeyes.lista.actualizar.toque')}
          </div>
        )}

        <div className="mt-2.5 flex items-center gap-3 border-t border-border pt-2.5">
          <Bateria pct={e.bateriaPct} />
          <Senal dbm={e.senalDbm} tipo={e.redTipo} />
          <span className={cn('ml-auto text-[12px]', enLinea ? 'text-muted' : 'font-medium text-error')}>
            {hace(e.ultimaConexion, idioma)}
          </span>
        </div>
      </div>
    </Link>
  )
}
