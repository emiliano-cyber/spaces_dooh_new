'use client'

import { useState } from 'react'
import Link from 'next/link'
import { rutaListaPropuestas } from '@/components/demo/crm/PestanasCrm'
import {
  LockOpen,
  ArrowRight,
  ShieldCheck,
  Search,
  Megaphone,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Eye,
  Minimize2,
  Maximize2,
} from 'lucide-react'
import { useVistaCampanas } from '@/lib/campanas-vista'
import { Card } from '@/components/demo/ui/Card'
import { CardColapsable } from '@/components/demo/ui/CardColapsable'
import { Button } from '@/components/demo/ui/Button'
import { EmptyState } from '@/components/demo/EmptyState'
import {
  StatusBadge,
  CAMPANA_TONO,
  CAMPANA_LABEL,
} from '@/components/demo/StatusBadge'
import { cn } from '@/lib/cn'
import {
  useCampanas,
  useCampanasResumen,
  etapasPipeline,
  vigenciaCampana,
  estadoContradiceFechas,
  formatMonto,
  formatFecha,
} from '@/lib/data/client'
import { IndicadoresCampanas } from '@/components/demo/campanas/IndicadoresCampanas'
import { CLAVE_ESTADO_CAMPANA, CLAVE_ETAPA, CLAVE_TIPO_CAMPANA } from '@/components/demo/campanas/etiquetas'
import { useIdioma } from '@/lib/i18n/contexto'

// Filas de la cola «Por validar» a la vista antes de «Ver todas (N)».
const POR_VALIDAR_A_LA_VISTA = 5

export default function CampanasPage() {
  const { t, idioma } = useIdioma()
  const campanas = useCampanasResumen()
  const todas = useCampanas()

  // Cola de validación: campañas enviadas al dominio que esperan revisión de la
  // información de los anuncios antes de publicarse.
  const porValidar = (todas ?? []).filter(
    (c) => c.enviadaDominio && c.validacionEstatus === 'PENDIENTE',
  )

  // Filtro: texto (nombre / folio / cliente) + estado comercial.
  const [q, setQ] = useState('')
  const [estado, setEstado] = useState('')
  // Vista compacta, tarjetas minimizadas y campañas ocultas: preferencia de
  // ESTE navegador (lib/campanas-vista.ts). Ocultar no archiva nada.
  const { vista, alternarCompacta, alternarMinimizada, alternarOculta, mostrarTodas } =
    useVistaCampanas()
  // Solo presentación: la cola enseña las primeras y «Ver todas (N)» el resto.
  const [todasPorValidar, setTodasPorValidar] = useState(false)
  const term = q.trim().toLowerCase()
  const hayFiltro = term !== '' || estado !== ''
  // Conteo por estado para las opciones del filtro («Activa (5)», como Jobber).
  // Sobre TODAS las campañas, no sobre lo filtrado: es lo que habrá al elegirla.
  const porEstado = new Map<string, number>()
  for (const { campana } of campanas ?? []) {
    porEstado.set(campana.estadoComercial, (porEstado.get(campana.estadoComercial) ?? 0) + 1)
  }
  const filtradas = (campanas ?? [])
    .filter(({ campana: c, clienteNombre }) => {
      if (estado && c.estadoComercial !== estado) return false
      if (!term) return true
      return (
        c.nombre.toLowerCase().includes(term) ||
        c.folio.toLowerCase().includes(term) ||
        (clienteNombre ?? '').toLowerCase().includes(term)
      )
    })
    // Más recientes arriba. El store llega en `creado_en asc` (el orden del
    // servidor, que no tocamos porque lo comparten otras pantallas), así que el
    // orden de presentación se decide aquí. `.filter` ya devolvió un arreglo
    // nuevo: ordenarlo no muta el store. Desempate por folio para que el orden
    // sea estable cuando dos campañas se crearon en el mismo instante (p. ej.
    // una carga masiva), y no baile entre renders.
    .sort((a, b) =>
      b.campana.creadoEn.localeCompare(a.campana.creadoEn) ||
      b.campana.folio.localeCompare(a.campana.folio),
    )
  // Las ocultas se quitan DESPUÉS del filtro, y se cuentan sobre lo filtrado:
  // «Mostrar ocultas (3)» tiene que hablar de las que esta búsqueda escondería.
  const visibles = filtradas.filter(({ campana }) => !vista.ocultas.includes(campana.id))
  const ocultasAqui = filtradas.length - visibles.length

  // La tarjeta entera es un enlace al detalle: un botón dentro tiene que
  // impedir la navegación, o minimizar abriría la campaña.
  const sinNavegar = (fn: () => void) => (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    fn()
  }

  return (
    <div className="w-full space-y-4">
      <div>
        <h1 className="text-2xl text-ink">{t('campanas.lista.titulo')}</h1>
        <p className="mt-1 text-[13px] text-muted">
          {t('campanas.lista.subtitulo')}
        </p>
      </div>

      {/* Resumen de la sección, como el Dashboard: conteos por estado antes de
          la lista (Jobber y Broadsign abren igual). Solo lee lo ya cargado. */}
      <IndicadoresCampanas campanas={campanas} porValidar={porValidar.length} />

      {/* Cola de validación de publicación */}
      {porValidar.length > 0 && (
        // PLEG-01 · la cola se pliega como las secciones de Arrendadores. La
        // LISTA de campañas de abajo no: ya tiene su vista compacta, minimizar
        // y ocultar por campaña (`lib/campanas-vista.ts`), y otra tarjeta
        // plegable alrededor sería un tercer mecanismo para lo mismo.
        <CardColapsable
          id="campanas.por-validar"
          titulo={t('campanas.lista.por-validar.titulo', { n: porValidar.length })}
          icono={<ShieldCheck className="h-4 w-4 text-[#9a6700]" strokeWidth={1.75} />}
          subtitulo={t('campanas.lista.por-validar.sub')}
          className="border-accent bg-warning-soft"
        >
          {/* `list-none p-0 m-0`: el proyecto corre sin preflight
              (`tailwind.config.ts`), y sin esto cada `<ul>` pinta viñetas
              fuera de la tarjeta. */}
          <ul className="m-0 list-none divide-y divide-border p-0">
            {(todasPorValidar ? porValidar : porValidar.slice(0, POR_VALIDAR_A_LA_VISTA)).map((c) => (
              <li key={c.id}>
                <Link
                  href={`/campanas/${c.id}`}
                  className="-mx-1 flex items-center justify-between gap-3 rounded px-1 py-2 hover:bg-surface-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium text-ink">{c.nombre}</div>
                    <div className="demo-num text-[11px] text-muted">
                      {[c.folio, c.tipoCampana ? t(CLAVE_TIPO_CAMPANA[c.tipoCampana]) : null].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] font-medium text-info">
                    {t('campanas.lista.validar')} <ArrowRight className="h-3 w-3" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {/* «Ver todas (N)» en vez de cortar en silencio (patrón del Dashboard). */}
          {porValidar.length > POR_VALIDAR_A_LA_VISTA && (
            <button
              type="button"
              onClick={() => setTodasPorValidar((v) => !v)}
              className="mt-2 bg-transparent text-[12px] font-medium text-info hover:underline"
            >
              {todasPorValidar ? t('campanas.comun.ver-menos') : t('campanas.comun.ver-todas', { n: porValidar.length })}
            </button>
          )}
        </CardColapsable>
      )}

      {/* Filtro / búsqueda de campañas */}
      {/* En móvil la búsqueda ocupa la fila entera (`basis-full`) y el estado y
          la vista comparten la segunda. */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1 basis-full sm:basis-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            strokeWidth={1.75}
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('campanas.lista.buscar')}
            className="h-9 w-full rounded border border-border-strong bg-surface pl-9 pr-3 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
        </div>
        <select
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
          className="h-9 rounded border border-border-strong bg-surface px-3 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <option value="">{t('campanas.lista.todos-estados')}</option>
          {(Object.keys(CAMPANA_LABEL) as (keyof typeof CAMPANA_LABEL)[]).map((k) => (
            <option key={k} value={k}>
              {t(CLAVE_ESTADO_CAMPANA[k])} ({porEstado.get(k) ?? 0})
            </option>
          ))}
        </select>
        <Button
          variant="secondary"
          size="sm"
          onClick={alternarCompacta}
          aria-pressed={vista.compacta}
          title={vista.compacta ? t('campanas.lista.compacta.volver') : t('campanas.lista.compacta.esconder')}
        >
          {vista.compacta ? (
            <><Maximize2 className="mr-1 h-3.5 w-3.5" /> {t('campanas.lista.mostrar-pipelines')}</>
          ) : (
            <><Minimize2 className="mr-1 h-3.5 w-3.5" /> {t('campanas.lista.vista-compacta')}</>
          )}
        </Button>
        {ocultasAqui > 0 && (
          <Button variant="secondary" size="sm" onClick={mostrarTodas}>
            <Eye className="mr-1 h-3.5 w-3.5" /> {t('campanas.lista.mostrar-ocultas', { n: ocultasAqui })}
          </Button>
        )}
        {campanas && (
          <span className="demo-num ml-auto text-[12px] text-muted">
            {t('campanas.lista.conteo', { visibles: visibles.length, total: campanas.length })}
          </span>
        )}
      </div>

      {!campanas ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-md bg-surface-2" />
          ))}
        </div>
      ) : filtradas.length === 0 ? (
        /* Dos vacíos distintos, porque la salida del usuario es distinta (M2 de
           la auditoría del 04/08/2026): con filtro puesto lo que falla es el
           filtro y se limpia; sin filtro no hay nada capturado todavía y el
           camino es Propuestas, que es de donde nacen las campañas. Decir
           siempre "no coinciden con el filtro" mandaba a revisar un filtro
           vacío — y con C1 (el store sin hidratar) eso era exactamente lo que
           veía el usuario cuando el problema no tenía nada que ver. */
        hayFiltro ? (
          <EmptyState
            icon={Search}
            titulo={t('campanas.lista.sin-resultados.titulo')}
            detalle={
              term
                ? estado
                  ? t('campanas.lista.sin-resultados.texto-estado', {
                      q: q.trim(),
                      estado: t(CLAVE_ESTADO_CAMPANA[estado as keyof typeof CAMPANA_LABEL]),
                    })
                  : t('campanas.lista.sin-resultados.texto', { q: q.trim() })
                : t('campanas.lista.sin-resultados.estado', {
                    estado: t(CLAVE_ESTADO_CAMPANA[estado as keyof typeof CAMPANA_LABEL]),
                  })
            }
            accion={
              <Button
                variant="secondary"
                onClick={() => {
                  setQ('')
                  setEstado('')
                }}
              >
                {t('campanas.lista.limpiar')}
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Megaphone}
            titulo={t('campanas.lista.vacia.titulo')}
            detalle={t('campanas.lista.vacia.texto')}
            accion={
              <Link href={rutaListaPropuestas()}>
                <Button>{t('campanas.lista.vacia.ir')}</Button>
              </Link>
            }
          />
        )
      ) : visibles.length === 0 ? (
        /* Tercer vacío: hay campañas, pero todas las que coinciden están
           ocultas. Sin esto la pantalla diría «no hay nada» con campañas
           escondidas por uno mismo. */
        <EmptyState
          icon={EyeOff}
          titulo={t('campanas.lista.ocultas.titulo')}
          detalle={t('campanas.lista.ocultas.texto')}
          accion={<Button onClick={mostrarTodas}>{t('campanas.lista.mostrar-ocultas', { n: ocultasAqui })}</Button>}
        />
      ) : (
        <ul className={cn('m-0 list-none p-0', vista.compacta ? 'space-y-1.5' : 'space-y-3')}>
          {visibles.map(({ campana: c, clienteNombre, etapa, index, totalPasos, candado }) => {
            const hilo = c.id === 'camp-telco'
            const minimizada = vista.compacta || vista.minimizadas.includes(c.id)
            return (
              <li key={c.id}>
                <Link href={`/campanas/${c.id}`}>
                  <Card
                    className={cn(
                      minimizada ? 'px-4 py-2.5' : 'p-4',
                      'transition-colors duration-150 hover:border-border-strong',
                      hilo && 'border-accent bg-warning-soft',
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="m-0 text-[15px] font-semibold text-ink">{c.nombre}</h3>
                          {hilo && (
                            <span className="rounded-full border border-transparent bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-[#9a6700]">
                              {t('campanas.lista.hilo')}
                            </span>
                          )}
                        </div>
                        {/* Las partes que faltan no dejan un « · » colgando: las
                            campañas sin folio se leían «· Cliente · 20/10». */}
                        <div className="demo-num mt-0.5 text-[12px] text-muted">
                          {[
                            c.folio,
                            clienteNombre,
                            `${formatFecha(c.fechaInicio, idioma)}–${formatFecha(c.fechaFin, idioma)}`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {/* La etapa, en un chip, SIEMPRE en la cabecera: ya no se
                            repite en una línea «Etapa actual» sobre el pipeline. */}
                        <span className="demo-num rounded-full border border-border px-2 py-0.5 text-[11px] text-muted">
                          {t(CLAVE_ETAPA[etapa])} · {index + 1}/{totalPasos}
                        </span>
                        <StatusBadge tono={CAMPANA_TONO[c.estadoComercial]}>
                          {t(CLAVE_ESTADO_CAMPANA[c.estadoComercial])}
                        </StatusBadge>
                        {/* Antes había aquí un SEGUNDO distintivo del mismo peso
                            visual —«Vencida» / «Aún vigente»— junto al estado.
                            Transparentaba el desfase pero dejaba la pregunta en
                            el aire: «¿está completada o está vigente?».

                            Desde INC-03 el estado se sincroniza solo con el
                            calendario, así que el desfase ya casi no ocurre. El
                            caso que QUEDA es legítimo y no un error: una campaña
                            que alguien dio por completada antes de su fecha de
                            fin (una cancelación anticipada de facto). Para ése
                            basta una nota discreta, no un badge que compita con
                            el estado. */}
                        {estadoContradiceFechas(c) && (
                          <span
                            className="text-[11px] text-muted"
                            title={
                              vigenciaCampana(c) === 'vencida'
                                ? t('campanas.lista.vencida.title')
                                : t('campanas.lista.antes.title')
                            }
                          >
                            {vigenciaCampana(c) === 'vencida' ? t('campanas.lista.vencida') : t('campanas.lista.antes')}
                          </span>
                        )}
                        {/* El candado con TEXTO: un icono gris o verde sin
                            etiqueta dejaba todo el significado al color. Cerrado
                            no se dice nada en la fila; el detalle lo explica. */}
                        {candado && (
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0f7a55]">
                            <LockOpen className="h-3.5 w-3.5" strokeWidth={1.75} /> {t('campanas.comun.lista-facturar')}
                          </span>
                        )}
                        {/* En vista compacta minimizar una sola no tiene
                            sentido: ya están todas. */}
                        {!vista.compacta && (
                          <button
                            type="button"
                            onClick={sinNavegar(() => alternarMinimizada(c.id))}
                            aria-label={minimizada ? t('campanas.lista.mostrar-pipeline') : t('campanas.comun.minimizar')}
                            title={minimizada ? t('campanas.lista.mostrar-pipeline') : t('campanas.lista.minimizar.title')}
                            className="flex h-[44px] w-[44px] items-center justify-center rounded text-muted hover:bg-surface-2 hover:text-ink fino:h-auto fino:w-auto fino:p-1"
                          >
                            {minimizada ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={sinNavegar(() => alternarOculta(c.id))}
                          aria-label={t('campanas.lista.ocultar')}
                          title={t('campanas.lista.ocultar.title')}
                          className="flex h-[44px] w-[44px] items-center justify-center rounded text-muted hover:bg-surface-2 hover:text-ink fino:h-auto fino:w-auto fino:p-1"
                        >
                          <EyeOff className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Progreso del pipeline: TODAS las etapas y cómo van.
                        Minimizada, la etapa actual ya va en la cabecera. */}
                    {!minimizada && (<>
                    <div className="mt-3">
                      <div className="flex items-start overflow-x-auto pb-1">
                        {etapasPipeline(c).map((e, i, arr) => {
                          const done = i < index
                          const cur = i === index
                          return (
                            <div key={e} className="flex items-start">
                              <div className="flex w-[56px] shrink-0 flex-col items-center text-center">
                                <span
                                  className={cn(
                                    'flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-semibold',
                                    done
                                      ? 'border-success bg-success text-white'
                                      : cur
                                        ? 'border-accent bg-warning-soft text-[#9a6700]'
                                        : 'border-border bg-surface text-muted',
                                  )}
                                >
                                  {done ? '✓' : i + 1}
                                </span>
                                <span
                                  className={cn(
                                    'mt-1 text-[10px] leading-tight',
                                    cur ? 'font-medium text-ink' : done ? 'text-ink' : 'text-muted',
                                  )}
                                >
                                  {t(CLAVE_ETAPA[e])}
                                </span>
                              </div>
                              {i < arr.length - 1 && (
                                <span className={cn('mt-2.5 h-0.5 w-3 shrink-0 rounded-full', i < index ? 'bg-success' : 'bg-border')} />
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    {/* Un dato que falta es una raya con su motivo, no
                        «Sin presupuesto» en mono como si fuera un valor. */}
                    <div className="mt-2 flex items-center justify-end gap-4">
                      {c.presupuestoBruto ? (
                        <span className="demo-num text-[13px] text-ink">{formatMonto(c.presupuestoBruto, idioma)}</span>
                      ) : (
                        <span className="text-[13px] text-muted" title={t('campanas.comun.sin-presupuesto')}>—</span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[12px] font-medium text-info">
                        {t('campanas.lista.ver-pipeline')} <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    </>)}
                  </Card>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
