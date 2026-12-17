'use client'

import { toast } from 'sonner'
import { conteo, plural } from '@/lib/plural'
import { useIdioma, useTexto } from '@/lib/i18n/contexto'
import type { ClaveTexto } from '@/lib/i18n/diccionario'
import { interpolarNodos } from '@/lib/i18n/nodos'
import { useState, useEffect, useMemo, useRef } from 'react'
import Link from 'next/link'
import { Plus, FileText, Send, Check, X, ChevronDown, ChevronRight, Monitor, Square, List, Map as MapIcon, Trophy, Target } from 'lucide-react'
import { cn } from '@/lib/cn'
import { KPICard, KPICardSkeleton } from '@/components/demo/KPICard'
import { EST, ORDEN_ESTATUS, CLAVE_ESTATUS } from '@/components/demo/propuestas/estatus'
import { CardColapsable } from '@/components/demo/ui/CardColapsable'
import { AvisoFranjaCMS } from '@/components/demo/rejilla/AvisoFranjaCMS'
import { catalogoRejillaApi, type FranjaUI, type TemporadaUI } from '@/lib/data/rejilla-api'
import { modalidadesDeSitio, tarifaCalculada } from '@/lib/tarifa-calculada'
import {
  CALCULADORA_POR_OMISION,
  DIAS_DEL_MES,
  SEGUNDOS_POR_HORA,
  duracionSpotSeg,
  horasDeHorario,
  horasPorOmision,
  loopDeLaLinea,
  previsualizarCalculadora,
  rotacionesPorHora,
  tarifaBaseCalculadora,
  tarifaConPrima,
  tarifaMensualDeSitio,
} from '@/lib/calculadora-spots'
import { resolverVolumen } from '@/lib/volumen'
import { escalasVolumenApi, type TramoVolumenUI } from '@/lib/data/volumen-api'
import { Button } from '@/components/demo/ui/Button'
import { Modal } from '@/components/demo/ui/Modal'
import { ElegirClienteDialog } from '@/components/demo/propuestas/ElegirClienteDialog'
import { CampoCifra } from '@/components/demo/ui/CampoCifra'
import { Campo, useObligatorios } from '@/components/demo/ui/Campo'
import { CRUDO_INVALIDO, cifraIlegible } from '@/lib/captura-cifra'
import { parcheCantidad, valorCampoCantidad, cantidadIlegible } from '@/lib/cantidad-propuesta'
import { EntradaCifra } from '@/components/demo/ui/EntradaCifra'
import { MapView } from '@/components/demo/MapView'
import { pinTono } from '@/components/demo/StatusBadge'
import { usePuede } from '@/components/demo/shell/SesionContext'
import { TableroPropuestas } from '@/components/demo/propuestas/TableroPropuestas'
import { CotejoPorCliente } from '@/components/demo/propuestas/CotejoPorCliente'
import { PestanasCrm, pestanaDeParametros, rutaListaPropuestas } from '@/components/demo/crm/PestanasCrm'
import { Seguimiento } from '@/components/demo/crm/Seguimiento'
import { Captacion } from '@/components/demo/captacion/Captacion'
import {
  usePropuestas,
  useFunnelPropuestas,
  useClientes,
  useSitios,
  useCampanas,
  useContratos,
  useArrendadores,
  useReservas,
  useConfigNegocio,
  clientesEnPantalla,
  cupoDePantalla,
  formatMonto,
  formatMontoCorto,
  formatFecha,
  divisorDeComision,
  type Propuesta,
  type EstPropuesta,
  type FunnelPropuestas,
} from '@/lib/data/client'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { withTrail } from '@/lib/nav-trail'
import { AvisoCompetenciaPropuesta } from '@/components/demo/propuestas/AvisoCompetencia'
import { AvisoMarcaCliente } from '@/components/demo/propuestas/MarcaPropuesta'
import { DibujarPlanoPropuesta } from '@/components/demo/propuestas/DibujarPlanoPropuesta'
import { listarVallasApi, ocupacionVallasApi } from '@/lib/data/vallas-api'
import { useFunciones } from '@/components/demo/shell/FuncionesContext'
import { tarifaDeVallas, tarifaProporcionalDeVallas, opcionesDeVenta, vallasOcupadas, UNIDAD_VALLAS, UNIDADES_VALLAS, esUnidadVallas } from '@/lib/vallas/venta'
import { catorcenaDe, catorcenasDelAnio, catorcenasEnPeriodo, etiquetaCatorcena } from '@/lib/vallas/catorcenas'
import type { Valla, GrupoVallas } from '@/lib/vallas/tipos'
import { crearPropuestaApi, agregarSitiosPropuestaApi, cambiarEstatusPropuestaApi, aprobarItemPropuestaApi, generarCampanaDesdePropuestaApi, ConfirmacionCeroError, CodigoPendienteApiError } from '@/lib/data/estado-api'
import {
  UNIDADES,
  unidadCorta,
  etiquetaUnidad,
  cantidadEfectiva,
  diasInclusivos,
  precioItem,
  periodosEnRango,
  fechaFinDesde,
  duracionDesdeFechas,
  esCantidadManual,
  type Unidad,
} from '@/lib/periodos'
import { PERIODICIDADES, factorMensual, periodicidadLabel } from '@/lib/renta-periodicidad'
import { formatNumero } from '@/lib/formato-numero'
import { formatearDineroRedondo } from '@/lib/i18n/dinero'
import { numeroEnIdioma } from '@/lib/i18n/formato-idioma'
import { cifraEnEtiqueta } from '@/lib/i18n/cifra-en-etiqueta'
import type { Idioma } from '@/lib/i18n/idiomas'

// Periodicidades de la renta al propietario (enum `periodicidad_pago` en la BD)
// y su equivalencia a mensual: ambas vienen de lib/renta-periodicidad.ts, la
// misma tabla que usa el P&L. Aquí había una copia con MENSUAL y ANUAL al
// frente "porque son las que más se usan"; el precio de ese orden era que cada
// periodicidad nueva había que acordarse de añadirla también aquí.
const PERIODICIDADES_RENTA = PERIODICIDADES

const inputCls =
  'h-9 w-full rounded border border-border-strong bg-surface px-3 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent'

// La tabla de estatus vive en `components/demo/propuestas/estatus.ts`: la
// comparten la lista y el detalle, que antes tenían cada uno su copia.

export default function PropuestasPage() {
  const { t, idioma } = useIdioma()
  const propuestas = usePropuestas()
  const funnel = useFunnelPropuestas()
  const clientes = useClientes()
  const puedeEditar = usePuede('comercial', 'crear')
  const [nuevoOpen, setNuevoOpen] = useState(false)
  const router = useRouter()
  // ADR 0051 · las pestañas de Propuestas viven en `?vista=` (18/11). Sin ella,
  // el Resumen: «que sea la primera en abrirse» (tercer pedido del 18/11). La
  // lista es `?vista=propuestas`; un `?duplicar=`/`?agregar=` viejo, sin vista,
  // también cae en ella.
  const parametros = useSearchParams()
  const pestana = pestanaDeParametros(parametros)
  // 18/11 · la tarjeta de un prospecto en Seguimiento abre Prospectos con él.
  const prospectoAbierto = parametros?.get('prospecto') ?? null
  const [nuevaOportunidad, setNuevaOportunidad] = useState(false)
  // PROP-COMPLETA (29/10) · «Agregar sitios» y «Duplicar» se piden desde la
  // ficha con `?agregar=<id>` / `?duplicar=<id>` y abren ESTE formulario
  // precargado: el formulario es el único sitio que sabe cotizar una línea
  // (tarifa, franja, calculadora, renta), y una segunda copia divergiría.
  const [modo, setModo] = useState<ModoDialogo | null>(null)
  const pedido = useRef<{ tipo: 'agregar' | 'duplicar'; id: string } | null | undefined>(undefined)
  useEffect(() => {
    if (pedido.current === undefined) {
      const q = new URLSearchParams(window.location.search)
      const ag = q.get('agregar')
      const du = q.get('duplicar')
      pedido.current = ag ? { tipo: 'agregar', id: ag } : du ? { tipo: 'duplicar', id: du } : null
    }
    const ped = pedido.current
    if (!ped || !propuestas) return
    pedido.current = null
    const base = propuestas.find((x) => x.id === ped.id)
    if (base) setModo({ tipo: ped.tipo, propuesta: base })
    else toast.error(t('propuestas.lista.no-encontrada'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propuestas])
  function cerrarModo(nuevaId?: string | null) {
    const m = modo
    setModo(null)
    if (!m) return
    // Se vuelve a la ficha: a la de siempre al agregar, a la copia al duplicar
    // (si se creó). Cancelar un duplicado vuelve a la original.
    router.push(`/propuestas/${nuevaId ?? m.propuesta.id}`)
  }
  const [abierta, setAbierta] = useState<string | null>(null)
  // Filtros de la lista (rediseño del 26/10). Filtran EN EL NAVEGADOR la lista
  // que ya está cargada: no viajan al servidor ni cambian ninguna cifra de
  // arriba, que sigue siendo de todas las propuestas.
  const [filtroEstatus, setFiltroEstatus] = useState<EstPropuesta | ''>('')
  const [filtroCliente, setFiltroCliente] = useState('')
  const [busqueda, setBusqueda] = useState('')
  // CRM, Fase 1 (ADR 0051, 17/11) · la misma lista vista por cliente: el
  // cotejo de cotizaciones, días negociando y dinero. Solo el filtro de
  // cliente le aplica: el de estatus y la búsqueda recortarían sus cuentas
  // (un cliente con una aprobada y dos rechazadas no «lleva 1 cotización»).
  const [vista, setVista] = useState<'propuesta' | 'cliente'>('propuesta')
  const deCliente = useMemo(
    () => (propuestas ?? []).filter((p) => !filtroCliente || p.clienteId === filtroCliente || p.agenciaId === filtroCliente),
    [propuestas, filtroCliente],
  )

  const filtradas = useMemo(() => {
    if (!propuestas) return []
    const t = busqueda.trim().toLowerCase()
    return propuestas.filter(
      (p) =>
        (!filtroEstatus || p.estatus === filtroEstatus) &&
        (!filtroCliente || p.clienteId === filtroCliente || p.agenciaId === filtroCliente) &&
        (!t || p.folio.toLowerCase().includes(t) || p.nombre.toLowerCase().includes(t)),
    )
  }, [propuestas, filtroEstatus, filtroCliente, busqueda])
  const hayFiltro = !!filtroEstatus || !!filtroCliente || !!busqueda.trim()
  const cuentaPor = (e: EstPropuesta) => (propuestas ?? []).filter((p) => p.estatus === e).length
  // Solo los clientes que tienen alguna propuesta (como anunciante o agencia):
  // el selector no ofrece opciones que siempre devolverían la lista vacía.
  const clientesConPropuesta = useMemo(() => {
    const ids = new Set((propuestas ?? []).flatMap((p) => [p.clienteId, p.agenciaId]).filter(Boolean))
    return (clientes ?? []).filter((c) => ids.has(c.id)).sort((a, b) => a.nombre.localeCompare(b.nombre))
  }, [propuestas, clientes])

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl text-ink">{t('propuestas.lista.titulo')}</h1>
          <p className="mt-1 text-[13px] text-muted">
            {pestana === 'resumen'
              ? t('crm.resumen.subtitulo')
              : pestana === 'propuestas'
              ? t('propuestas.lista.subtitulo')
              : pestana === 'prospectos'
              ? t('crm.prospectos.subtitulo')
              : t('crm.subtitulo')}
          </p>
        </div>
        {/* El botón principal, siempre en este sitio y del mismo verde: en el
            Resumen y en la lista da de alta una propuesta (el Resumen es lo
            que se abre al entrar, y no debe costar un clic más empezar una);
            en Seguimiento, una oportunidad. Prospectos trae el suyo junto a
            sus filtros. */}
        {puedeEditar && (pestana === 'resumen' || pestana === 'propuestas') && (
          <Button variant="success" size="sm" onClick={() => setNuevoOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> {t('propuestas.lista.nueva')}
          </Button>
        )}
        {puedeEditar && pestana === 'seguimiento' && (
          <Button variant="success" size="sm" onClick={() => setNuevaOportunidad(true)}>
            <Plus className="h-3.5 w-3.5" /> {t('crm.nueva')}
          </Button>
        )}
      </div>

      {/* ADR 0051 · lo del 17/11 son pestañas DE Propuestas desde el 18/11,
          por pedido del dueño: «no se debe de llamar CRM sino Propuestas». La
          lista es la primera; el embudo pasó a «Seguimiento» (columnas por
          etapa) y la pestaña «Oportunidades» se quitó por ser casi igual. */}
      <PestanasCrm activa={pestana} />

      {pestana === 'seguimiento' && (
        <Seguimiento nuevaAbierta={nuevaOportunidad} onCerrarNueva={() => setNuevaOportunidad(false)} puedeCrear={puedeEditar} />
      )}
      {pestana === 'prospectos' && <Captacion tipoFijo="CLIENTE" abrirId={prospectoAbierto} />}

      {pestana === 'resumen' && (
      <>

      {/* 18/11 · el Resumen es su propia pestaña, y la primera. Junta lo que
          el rediseño del 26/10 había puesto alrededor de la lista: arriba, las
          cuatro cifras del antiguo «Embudo de propuestas» (`useFunnelPropuestas`),
          que son HISTÓRICAS —todas las propuestas— y así lo dicen; debajo, el
          tablero del periodo elegido. Las dos son «cómo vamos», y ninguna es
          la lista que se trabaja. */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        {!funnel ? (
          <>
            <KPICardSkeleton />
            <KPICardSkeleton />
            <KPICardSkeleton />
            <KPICardSkeleton />
          </>
        ) : (
          <>
            <KPICard
              label={t('propuestas.lista.kpi.pipeline')}
              value={formatMonto(funnel.pipelineValue, idioma)}
              sub={t('propuestas.lista.kpi.pipeline.sub', {
                propuestas: conteo(
                  funnel.borrador + funnel.enviadas,
                  t('propuestas.unidad.propuesta'),
                  t('propuestas.unidad.propuestas'),
                ),
              })}
              tono="ambar"
              icon={<FileText className="h-4 w-4" />}
            />
            <KPICard
              label={t('propuestas.lista.kpi.enviadas')}
              value={formatNumero(funnel.enviadas, 0, idioma)}
              sub={t('propuestas.lista.kpi.enviadas.sub')}
              tono={funnel.enviadas > 0 ? 'azul' : 'neutro'}
              icon={<Send className="h-4 w-4" />}
            />
            <KPICard
              label={t('propuestas.lista.kpi.ganado')}
              value={formatMonto(funnel.ganadoValue, idioma)}
              sub={t('propuestas.lista.kpi.ganado.sub', {
                aprobadas: conteo(funnel.aprobadas, t('propuestas.unidad.aprobada'), t('propuestas.unidad.aprobadas')),
                perdido: formatMontoCorto(funnel.perdidoValue, idioma),
                rechazadas: conteo(funnel.rechazadas, t('propuestas.unidad.rechazada'), t('propuestas.unidad.rechazadas')),
              })}
              tono="verde"
              icon={<Trophy className="h-4 w-4" />}
            />
            <KPICard
              label={t('propuestas.lista.kpi.tasa')}
              value={funnel.winRate != null ? `${Math.round(funnel.winRate * 100)}%` : '—'}
              sub={
                funnel.winRate != null
                  ? t('propuestas.lista.kpi.tasa.sub', { n: funnel.aprobadas + funnel.rechazadas })
                  : t('propuestas.lista.kpi.tasa.sin-cierres')
              }
              icon={<Target className="h-4 w-4" />}
            />
          </>
        )}
      </div>

      {/* Cómo va el periodo: generadas, aprobadas, rechazadas y ganancia (06/10). */}
      <TableroPropuestas />
      </>
      )}

      {pestana === 'propuestas' && (
      <>
      {!propuestas ? (
        <div className="h-40 animate-pulse rounded-md bg-surface-2" />
      ) : propuestas.length === 0 ? (
        <p className="py-10 text-center text-[13px] text-muted">
          {t('propuestas.lista.vacia')}
          {puedeEditar ? t('propuestas.lista.vacia.arma') : ''}
        </p>
      ) : (
        // PLEG-02 · qué propuesta está desplegada vive en `abierta`, en esta
        // página: plegar la lista y volver a abrirla la deja como estaba.
        <CardColapsable
          id="propuestas.lista"
          titulo={t('propuestas.lista.tarjeta')}
          resumen={
            <span className="text-[12px] text-muted">
              {t(hayFiltro ? 'propuestas.lista.resumen.filtrado' : 'propuestas.lista.resumen', {
                n: filtradas.length,
                total: propuestas.length,
                propuestas: plural(propuestas.length, t('propuestas.unidad.propuesta'), t('propuestas.unidad.propuestas')),
              })}
            </span>
          }
        >
          {/* Filtros en una fila: estatus con su conteo, cliente y búsqueda. */}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {/* ADR 0051 (17/11) · la misma lista vista por cliente, con su cotejo. */}
            <div className="flex items-center gap-1.5" role="group" aria-label={t('crm.vista.grupo')}>
              <ChipFiltro activo={vista === 'propuesta'} onClick={() => setVista('propuesta')}>
                {t('crm.vista.propuesta')}
              </ChipFiltro>
              <ChipFiltro activo={vista === 'cliente'} onClick={() => setVista('cliente')}>
                {t('crm.vista.cliente')}
              </ChipFiltro>
            </div>
            {vista === 'propuesta' && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t('propuestas.lista.filtro.estatus')}>
              <ChipFiltro activo={!filtroEstatus} onClick={() => setFiltroEstatus('')}>
                {t('propuestas.lista.filtro.todas')} <span className="demo-num">{propuestas.length}</span>
              </ChipFiltro>
              {ORDEN_ESTATUS.map((e) => (
                <ChipFiltro key={e} activo={filtroEstatus === e} onClick={() => setFiltroEstatus(filtroEstatus === e ? '' : e)}>
                  {t(CLAVE_ESTATUS[e])} <span className="demo-num">{cuentaPor(e)}</span>
                </ChipFiltro>
              ))}
            </div>
            )}
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <select
                aria-label={t('propuestas.comun.cliente')}
                value={filtroCliente}
                onChange={(e) => setFiltroCliente(e.target.value)}
                className="h-8 rounded border border-border-strong bg-surface px-2 text-[12px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <option value="">{t('propuestas.lista.filtro.todos-clientes')}</option>
                {clientesConPropuesta.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
              {vista === 'propuesta' && (
              <input
                aria-label={t('propuestas.lista.filtro.buscar')}
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder={t('propuestas.lista.filtro.buscar.ejemplo')}
                className="h-8 w-48 rounded border border-border-strong bg-surface px-2.5 text-[12px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
              )}
            </div>
          </div>

          {/* El embudo, ahora franja secundaria: sus cifras grandes son las
              tarjetas del Resumen (pestaña propia desde el 18/11). Se queda
              aquí porque es el contexto de los filtros por estatus. */}
          {funnel && funnel.total > 0 && <FunnelStrip f={funnel} />}

          {vista === 'cliente' ? (
            <CotejoPorCliente propuestas={deCliente} clientes={clientes} />
          ) : filtradas.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-muted">
              {/* Una sola frase con huecos, no trozos pegados: en ingles el
                  estatus va ANTES del sustantivo («No approved proposals»). */}
              {t('propuestas.lista.sin-resultados', {
                estatus: filtroEstatus ? ` ${t(CLAVE_ESTATUS[filtroEstatus]).toLowerCase()}` : '',
                cliente: filtroCliente
                  ? t('propuestas.lista.sin-resultados.cliente', {
                      cliente:
                        clientes?.find((c) => c.id === filtroCliente)?.nombre ??
                        t('propuestas.lista.sin-resultados.ese-cliente'),
                    })
                  : '',
                busqueda: busqueda.trim() ? t('propuestas.lista.sin-resultados.busqueda', { q: busqueda.trim() }) : '',
                n: propuestas.length,
              })}
            </p>
          ) : (
            <ul className="m-0 list-none divide-y divide-border p-0">
              {filtradas.map((p) => (
                <PropuestaCard
                  key={p.id}
                  p={p}
                  abierta={abierta === p.id}
                  onToggle={() => setAbierta(abierta === p.id ? null : p.id)}
                  puedeEditar={puedeEditar}
                />
              ))}
            </ul>
          )}
        </CardColapsable>
      )}
      </>
      )}

      {nuevoOpen && <NuevaPropuestaDialog onClose={() => setNuevoOpen(false)} />}
      {modo && <NuevaPropuestaDialog modo={modo} onClose={cerrarModo} />}
    </div>
  )
}

// Chip de filtro. Fondo y borde explícitos: con `preflight: false` un
// `<button>` sin ellos sale con el gris del navegador.
function ChipFiltro({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] transition-colors min-h-[44px] fino:min-h-0',
        activo ? 'border-accent bg-accent-soft font-medium text-ink' : 'border-border bg-surface text-muted hover:text-ink',
      )}
    >
      {children}
    </button>
  )
}

function PropuestaCard({
  p, abierta, onToggle, puedeEditar,
}: { p: Propuesta; abierta: boolean; onToggle: () => void; puedeEditar: boolean }) {
  const { t, idioma } = useIdioma()
  const nSitios = (n: number) => conteo(n, t('propuestas.unidad.sitio'), t('propuestas.unidad.sitios'))
  const clientes = useClientes()
  const sitios = useSitios()
  const campanas = useCampanas()
  const cliente = clientes?.find((c) => c.id === p.clienteId)
  const agencia = clientes?.find((c) => c.id === p.agenciaId)
  // Campaña ya generada desde esta propuesta (si existe): deshabilita el botón
  // de crear campaña y ofrece verla.
  const campanaGenerada = campanas?.find((c) => c.propuestaId === p.id) ?? null
  const est = EST[p.estatus]
  const etiquetaEst = t(CLAVE_ESTATUS[p.estatus])
  const router = useRouter()
  const [generando, setGenerando] = useState(false)
  const [elegirCliente, setElegirCliente] = useState(false)

  // ADR 0008 · pantallas de esta propuesta que ya tienen su cupo de clientes
  // lleno en las fechas propuestas, para un cliente que no está entre ellos.
  // Mismo cálculo que aplica el servidor al reservar (`clientesEnPantalla`).
  const reservas = useReservas()
  const config = useConfigNegocio()
  const sinCupo = useMemo(() => {
    const m = new Map<string, string>()
    if (!sitios || !reservas || !campanas || !clientes) return m
    const nombrePorCliente = new Map(clientes.map((c) => [c.id, c.nombre]))
    for (const it of p.items) {
      const s = sitios.find((x) => x.id === it.sitioId)
      if (!s) continue
      const cupo = cupoDePantalla(s, config)
      if (cupo == null) continue
      // Las fechas van POR ITEM: cada pantalla de la propuesta puede ir en un
      // periodo distinto, y el cupo se mide contra el suyo.
      const desde = new Date(it.fechaInicio).getTime()
      const hasta = new Date(it.fechaFin).getTime()
      if (isNaN(desde) || isNaN(hasta)) continue
      const ocupantes = clientesEnPantalla({ reservas, campanas }, s.id, desde, hasta)
      if (ocupantes.includes(p.clienteId ?? '')) continue // el cliente ya está: cabe
      if (ocupantes.length >= cupo) {
        m.set(it.sitioId, ocupantes.map((id) => nombrePorCliente.get(id) ?? '—').join(', '))
      }
    }
    return m
  }, [p, sitios, reservas, campanas, clientes, config])

  async function cambiar(estatus: EstPropuesta, confirmarCero = false) {
    try {
      await cambiarEstatusPropuestaApi(p.id, estatus, confirmarCero)
    } catch (e) {
      if (e instanceof ConfirmacionCeroError) {
        // I18N (2026-11-02) · la pregunta la pinta la pantalla con su clave, como
        // el cupon pendiente: el `error` de la ruta llega siempre en español (no
        // pasa por `respuestaError()`). Se reconoce por la bandera
        // `requiereConfirmacionCero`, y confirmar reintenta igual que antes.
        if (window.confirm(`${t('servidor.propuesta.aprobar-en-cero', { total: formatearDineroRedondo(0, idioma) })}\n\n${t('propuestas.comun.aprobar-igual')}`)) return cambiar(estatus, true)
        return
      }
      if (e instanceof CodigoPendienteApiError) return void toast.error(t('servidor.codigo.aprobar-con-pendiente'))
      toast.error(e instanceof Error ? e.message : t('propuestas.comun.error'))
    }
  }
  // Sin cliente no se genera: primero se elige (ElegirClienteDialog).
  async function generarCampana(clienteId?: string) {
    if (!p.clienteId && !clienteId) {
      setElegirCliente(true)
      return
    }
    setGenerando(true)
    try {
      const camp = await generarCampanaDesdePropuestaApi(p.id, clienteId)
      setElegirCliente(false)
      if (camp?.id) router.push(`/campanas/${camp.id}`)
    } catch (e) { toast.error(e instanceof Error ? e.message : t('propuestas.comun.error')) }
    setGenerando(false)
  }
  async function aprobar(itemId: string, aprobado: boolean) {
    try { await aprobarItemPropuestaApi(itemId, aprobado) } catch (e) { toast.error(e instanceof Error ? e.message : t('propuestas.comun.error')) }
  }

  // Fechas de la propuesta (min/max de los items), igual que el detalle: en la
  // fila no aparecían y son lo primero que se pregunta de una cotización.
  const inicios = p.items.map((i) => i.fechaInicio).filter(Boolean).sort()
  const fines = p.items.map((i) => i.fechaFin).filter(Boolean).sort()
  const desde = inicios[0]
  const hasta = fines.at(-1)

  return (
    // Fila de lista con el lenguaje del Dashboard (26/10): renglón dentro de un
    // `divide-y`, no una tarjeta apilada dentro de otra tarjeta.
    <li className="py-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          {/* Fondo, borde y relleno explícitos: con `preflight: false` el botón
              pintaba el gris del navegador detrás de toda la fila. */}
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={abierta}
            className="flex min-w-0 flex-1 basis-[16rem] items-start gap-2 border-0 bg-transparent p-0 text-left"
          >
            {abierta ? <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-muted" /> : <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted" />}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 gap-y-1">
                <span className="demo-num whitespace-nowrap text-[12px] text-muted">{p.folio}</span>
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${est.cls}`}>{etiquetaEst}</span>
                {p.version > 1 && (
                  <span className="rounded-full border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted">v{p.version}</span>
                )}
                {p.descuentoPct > 0 && (
                  <span className="rounded-full border border-[#f59e0b40] px-1.5 py-0.5 text-[10px] font-medium text-[#9a6700]">−{cifraEnEtiqueta(p.descuentoPct, idioma)}%</span>
                )}
                {/* COD-03 · la marca de la lista: hay un cupón esperando a que
                    alguien con `comercial.aprobar` lo decida. Sin ella, el
                    gerente tendría que abrir propuesta por propuesta para saber
                    qué le toca aprobar — y mientras tanto el cliente ve la
                    cotización sin el descuento que el vendedor le ofreció. */}
                {p.codigoEstado === 'PENDIENTE' && (
                  <span
                    title={t('propuestas.fila.cupon-pendiente.titulo', { codigo: p.codigoTexto ?? '' })}
                    className="rounded-full border border-[#f59e0b40] bg-[#f59e0b14] px-1.5 py-0.5 text-[10px] font-medium text-[#9a6700]"
                  >
                    {t('propuestas.fila.cupon-pendiente')}
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-[14px] font-medium text-ink">{p.nombre}</div>
              <div className="text-[12px] text-muted">
                {cliente?.nombre ?? t('propuestas.comun.sin-cliente')}
                {agencia
                  ? interpolarNodos(t('propuestas.comun.via'), { agencia: <span className="text-ink">{agencia.nombre}</span> })
                  : ''}
                {desde && hasta ? <> · <span className="demo-num">{formatFecha(desde, idioma)} – {formatFecha(hasta, idioma)}</span></> : ''}
                {' '}· {nSitios(p.items.length)}
              </div>
            </div>
          </button>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="demo-num text-[15px] font-semibold text-ink">{formatMonto(p.total, idioma)}</div>
              <div className="text-[11px] text-muted">{t('propuestas.comun.total-con-iva')}</div>
            </div>
            <Link
              href={withTrail(`/propuestas/${p.id}`, [{ label: t('propuestas.lista.titulo'), href: rutaListaPropuestas() }])}
              className="inline-flex items-center gap-1 rounded border border-border-strong px-2.5 py-1.5 text-[12px] font-medium text-info hover:bg-surface-2 min-h-[44px] fino:min-h-0"
            >
              {t('propuestas.fila.abrir')} <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {abierta && (
          <div className="mt-3 space-y-3 border-t border-border pt-3">
            {/* Presupuesto (método del divisor) y lo aprobado, en UNA franja
                secundaria como los desgloses del Dashboard (26/10). Mismos
                valores y mismas etiquetas que las cuatro `Dato` y la franja
                verde que había. */}
            <div className="space-y-1 rounded-md border border-border bg-surface-2 px-4 py-2 text-[12px]">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <Dato label={t('propuestas.fila.bruto-lista')} valor={formatMonto(p.bruto, idioma)} />
                <Dato
                  label={t('propuestas.fila.comision', { pct: (100 - p.divisor * 100).toFixed(0), divisor: cifraEnEtiqueta(p.divisor, idioma, 2) })}
                  valor={`× ${cifraEnEtiqueta(p.divisor, idioma, 2)}`}
                />
                <Dato label={t('propuestas.fila.neto-propuesto')} valor={formatMonto(p.neto, idioma)} />
                <Dato label={t('propuestas.comun.iva', { pct: p.bruto ? Math.round((p.iva / p.bruto) * 100) : 16 })} valor={formatMonto(p.iva, idioma)} />
              </div>
              {/* Neto vs aprobado (aprobación granular). Con nada aprobado se
                  dice, en vez de enseñar tres ceros que parecen cifras. */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <span className="font-medium text-ink">
                  {t('propuestas.fila.aprobado', { aprobados: p.itemsAprobados, sitios: nSitios(p.items.length) })}
                </span>
                {p.itemsAprobados === 0 ? (
                  <span className="text-muted">
                    {t('propuestas.fila.ninguno-aprobado', {
                      marca: puedeEditar ? t('propuestas.fila.ninguno-aprobado.marca') : '',
                    })}
                  </span>
                ) : (
                  <span className="text-muted">
                    {interpolarNodos(t('propuestas.fila.neto-aprobado'), {
                      aprobado: <b className="demo-num text-[#0f7a55]">{formatMonto(p.netoAprobado, idioma)}</b>,
                      neto: formatMonto(p.neto, idioma),
                      total: <b className="demo-num text-ink">{formatMonto(p.totalAprobado, idioma)}</b>,
                    })}
                  </span>
                )}
              </div>
            </div>
            {/* Items con aprobación sitio por sitio */}
            <ul className="m-0 list-none divide-y divide-border rounded-md border border-border p-0">
              {p.items.map((it) => {
                const s = sitios?.find((x) => x.id === it.sitioId)
                return (
                  <li key={it.id} className="flex items-center justify-between px-3 py-1.5 text-[12px]">
                    <label className="flex min-w-0 items-center gap-2">
                      {puedeEditar && (
                        <input
                          type="checkbox"
                          checked={it.aprobado}
                          onChange={(e) => aprobar(it.id, e.target.checked)}
                          className="h-4 w-4 accent-[var(--accent)]"
                        />
                      )}
                      <span className={`truncate ${it.aprobado ? 'text-ink' : 'text-muted'}`}>{s?.nombre ?? it.sitioId}</span>
                      {it.aprobado && (
                        <span className="rounded-full border border-[#10b98140] px-1.5 text-[10px] text-[#0f7a55]">{t('propuestas.fila.chip-aprobado')}</span>
                      )}
                      {/* ADR 0008: AVISO, no bloqueo. Una propuesta es una
                          intención comercial y el inventario puede liberarse
                          antes de cerrarla; el bloqueo duro vive en la reserva.
                          Pero saberlo aquí evita prometer una pantalla que no
                          se va a poder entregar. */}
                      {sinCupo.has(it.sitioId) && (
                        <span
                          className="rounded-full border border-[#f59e0b66] bg-warning-soft px-1.5 text-[10px] text-[#9a6700]"
                          title={t('propuestas.fila.cupo-lleno.titulo', { clientes: sinCupo.get(it.sitioId) ?? '' })}
                        >
                          {t('propuestas.fila.cupo-lleno')}
                        </span>
                      )}
                    </label>
                    <span className="demo-num text-muted">{formatMonto(it.precio, idioma)}</span>
                  </li>
                )
              })}
            </ul>
            {/* Acciones de estatus */}
            {puedeEditar && (
              <div className="flex flex-wrap gap-2">
                {p.estatus === 'BORRADOR' && (
                  <Button size="sm" variant="primary" onClick={() => cambiar('ENVIADA')}><Send className="h-3.5 w-3.5" /> {t('propuestas.comun.enviar')}</Button>
                )}
                {(p.estatus === 'ENVIADA' || p.estatus === 'BORRADOR') && (
                  <>
                    <Button size="sm" onClick={() => cambiar('APROBADA')}><Check className="h-3.5 w-3.5" /> {t('propuestas.comun.aprobar')}</Button>
                    <Button size="sm" variant="danger" onClick={() => cambiar('RECHAZADA')}><X className="h-3.5 w-3.5" /> {t('propuestas.comun.rechazar')}</Button>
                  </>
                )}
                {p.estatus === 'APROBADA' && (
                  campanaGenerada ? (
                    <>
                      <Button size="sm" disabled title={t('propuestas.fila.ya-generada')}>
                        <Check className="h-3.5 w-3.5" /> {t('propuestas.comun.campana-generada')}
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => router.push(`/campanas/${campanaGenerada.id}`)}>
                        {t('propuestas.fila.ver-campana')}
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" disabled={generando} onClick={() => void generarCampana()}>
                      <ChevronRight className="h-3.5 w-3.5" />{' '}
                      {generando ? t('propuestas.comun.generando') : t('propuestas.comun.generar-campana')}
                    </Button>
                  )
                )}
              </div>
            )}
          </div>
        )}
      <ElegirClienteDialog
        open={elegirCliente}
        onOpenChange={setElegirCliente}
        clientes={clientes}
        onElegir={(clienteId) => generarCampana(clienteId)}
      />
    </li>
  )
}

// ─── Nueva propuesta (builder con divisor en vivo) ───────────────────────────
/** PROP-COMPLETA (29/10) · con qué se abre el formulario además de «nueva». */
type ModoDialogo = { tipo: 'agregar' | 'duplicar'; propuesta: Propuesta }

// El periodo de una propuesta = el de sus líneas (el alta usa uno solo).
const periodoDe = (p: Propuesta) => ({
  desde: p.items.map((i) => String(i.fechaInicio).slice(0, 10)).sort()[0] ?? '',
  hasta: p.items.map((i) => String(i.fechaFin).slice(0, 10)).sort().at(-1) ?? '',
})

function NuevaPropuestaDialog({
  onClose,
  modo,
}: {
  onClose: (nuevaId?: string | null) => void
  modo?: ModoDialogo
}) {
  const { t, idioma } = useIdioma()
  const base = modo?.propuesta ?? null
  const agregando = modo?.tipo === 'agregar'
  const periodoBase = base ? periodoDe(base) : { desde: '', hasta: '' }
  const duracionBase = base ? duracionDesdeFechas(periodoBase.desde, periodoBase.hasta) : null
  const clientes = useClientes()
  const sitios = useSitios()
  // Para la captura de renta: saber qué pantalla ya tiene contrato y a qué
  // propietarios se puede asignar.
  const contratos = useContratos()
  const arrendadores = useArrendadores()
  const [clienteId, setClienteId] = useState(base?.clienteId ?? '')
  const [agenciaId, setAgenciaId] = useState(base?.agenciaId ?? '')
  // Al agregar, el nombre no se edita (no se pinta) pero cuenta como «tiene
  // nombre» para los obligatorios. Al duplicar se marca como copia.
  const [nombre, setNombre] = useState(
    !base ? '' : agregando ? base.nombre : t('propuestas.alta.nombre-copia', { nombre: base.nombre }),
  )
  const [comision, setComision] = useState(base ? String(base.comisionPct ?? 0) : '0')
  // PROP-MARCA (20/11) · opcional; vacía = cuenta el cliente. Al duplicar se
  // conserva; al agregar sitios es la de la propuesta y no se edita aquí.
  const [marca, setMarca] = useState(base?.marca ?? '')
  // BONIFICACION (dueño, 26/11) · '' = venta normal; con valor, la campaña
  // pagada DEL MISMO CLIENTE a la que bonifica. Al duplicar se conserva.
  const [bonificaCampanaId, setBonificaCampanaId] = useState(base?.bonificaCampanaId ?? '')
  const campanasTodas = useCampanas()
  const propuestasTodas = usePropuestas()
  const bonificables = useMemo(() => {
    // Las campañas que son bonificación no se bonifican (el servidor lo vuelve a mirar).
    const deBonificacion = new Set((propuestasTodas ?? []).filter((p) => p.bonificaCampanaId).map((p) => p.id))
    return (campanasTodas ?? []).filter(
      (c) => clienteId && c.clienteId === clienteId && c.estadoComercial !== 'CANCELADA' && !(c.propuestaId && deBonificacion.has(c.propuestaId)),
    )
  }, [campanasTodas, propuestasTodas, clienteId])

  // Agencias = clientes tipo AGENCIA (una agencia se asocia a un cliente directo).
  const agencias = (clientes ?? []).filter((c) => c.tipo === 'AGENCIA')

  // La comisión viene de la AGENCIA seleccionada (no del cliente).
  function aplicarAgencia(agId: string) {
    setAgenciaId(agId)
    const ag = clientes?.find((c) => c.id === agId)
    setComision(String(ag?.comisionAgenciaPct ?? 0))
  }
  const [fechaInicio, setFechaInicio] = useState(periodoBase.desde)
  const [fechaFin, setFechaFin] = useState(periodoBase.hasta)
  // Duración de la campaña: N + unidad. Con la fecha "Desde" completa la fecha
  // "Hasta" automáticamente, con la MISMA cuenta que el precio: meses de
  // calendario desde el 2026-10-02 (`lib/periodos.ts`), semanas de 7 y catorcenas de 14.
  const [duracionN, setDuracionN] = useState(duracionBase ? String(duracionBase.cantidad) : '1')
  const [duracionUnidad, setDuracionUnidad] = useState<Unidad>(duracionBase?.unidad ?? 'mensual')
  // Al duplicar se parte de las mismas pantallas (una vez cada una: si la
  // original repetía pantalla con dos franjas, la copia trae la primera).
  const [sel, setSel] = useState<Set<string>>(
    () => new Set(modo?.tipo === 'duplicar' ? base!.items.map((i) => i.sitioId) : []),
  )
  // PROP-COMPLETA · con un periodo precargado, la primera pasada del efecto de
  // abajo no debe reescribir «Hasta» (la duración puede no cuadrar exacta).
  const respetarFin = useRef(!!base)
  // Cómo elegir los sitios: lista (por default) o mapa. Se alterna con el switch.
  const [vistaSitios, setVistaSitios] = useState<'lista' | 'mapa'>('lista')
  // Zona dibujada en el mapa (polígono [lng,lat][]) o null si no hay. Cuando hay
  // zona, el mapa solo muestra las pantallas de dentro (y las autoselecciona).
  const [zona, setZona] = useState<[number, number][] | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Completa "Hasta" cuando cambia "Desde" o la duración.
  // Con duración inválida (0 o negativa) se LIMPIA "Hasta" en vez de dejar el
  // valor anterior. El `if (fin)` de antes solo asignaba cuando el cálculo daba
  // algo, así que al teclear -2 la fecha vieja se quedaba en pantalla y parecía
  // que el sistema había aceptado la duración negativa (C-2 de la auditoría).
  useEffect(() => {
    if (respetarFin.current) {
      respetarFin.current = false
      return
    }
    const n = parseInt(duracionN, 10)
    if (!fechaInicio || !Number.isFinite(n) || n <= 0) {
      setFechaFin('')
      return
    }
    setFechaFin(fechaFinDesde(fechaInicio, duracionUnidad, n))
  }, [fechaInicio, duracionN, duracionUnidad])

  // Al cerrar una zona en el mapa, la selección pasa a ser EXACTAMENTE las
  // pantallas de dentro del polígono: se descartan todas las de fuera.
  useEffect(() => {
    if (!zona) return
    const dentro = (sitios ?? [])
      .filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng) && puntoEnPoligono([s.lng, s.lat], zona))
      .map((s) => s.id)
    setSel(new Set(dentro))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zona])

  // Configuración por sitio: unidad de contratación, cantidad manual (spot/hora)
  // y programación de spots/día. Todo por sitioId; los que no estén aquí usan su
  // primera modalidad publicada (o mensual).
  // `renta*`: lo que se le paga al PROPIETARIO por esa pantalla (el costo).
  // Capturarlo aquí hace que el contrato nazca completo al generar la campaña,
  // en vez de como pendiente sin importe (ADR 0001).
  type CfgSitio = {
    unidad: Unidad; cantidadManual: number; spotsPorDia: string
    // H1 · lo que entregó el campo de la cantidad cuando NO es una cantidad
    // ('NaN' o ''). Ausente = vale `cantidadManual`. Ver `lib/cantidad-propuesta.ts`.
    cantidadCruda?: string
    rentaMonto: string; rentaPeriodicidad: string; rentaArrendadorId: string
    // REJILLA-01 · la franja CONTRATADA (ADR 0039, Fase 1). Cadena vacía = sin
    // franja, que es como se ha vendido todo hasta hoy y como se sigue
    // vendiendo por omisión.
    franjaId: string
    // PRECIO-01 · el precio por unidad que pone A MANO un gerente o superior.
    // Cadena vacía = a la tarifa calculada, que es el caso normal y el ÚNICO
    // posible para un vendedor.
    tarifaManual: string
    // ADR 0042 · la CALCULADORA DE SPOTS, solo para pantalla digital por spot.
    // `manual` = el vendedor la apagó y captura la cantidad a mano, como antes.
    // `espacios` y `horasDia` son texto porque son lo que se teclea; `horasDia`
    // vacío = las de la franja o el horario. `prima` solo la toca un gerente.
    manual: boolean
    espacios: string
    horasDia: string
    roadblock: boolean
    prima: string
    // VALLAS-VENTA (dueño, 26/11) · null = el SITIO ENTERO a la tarifa del
    // sitio (lo de siempre); una lista = esas vallas, a la tarifa de
    // `lib/vallas/venta.ts` (precio único del grupo una_imagen + cada suelta).
    vallaIds: string[] | null
  }
  const [cfg, setCfg] = useState<Record<string, CfgSitio>>({})

  // REJILLA-01 · el catálogo de la organización. Se pide UNA vez al abrir el
  // cuadro, no por pantalla: es el mismo para todo el inventario.
  //
  // Si la petición falla o el dueño no ha capturado ninguna franja, esto se
  // queda vacío y el selector NO SE PINTA — vender sigue funcionando igual.
  // Es el invariante 1: la rejilla no puede ser un requisito para vender.
  const [franjas, setFranjas] = useState<FranjaUI[]>([])
  const [temporadas, setTemporadas] = useState<TemporadaUI[]>([])
  useEffect(() => {
    let vivo = true
    catalogoRejillaApi()
      .then((d) => {
        if (!vivo) return
        setFranjas(d.franjas)
        setTemporadas(d.temporadas)
      })
      .catch(() => {
        /* Sin catálogo se vende como siempre: no es un error que deba verse. */
      })
    return () => {
      vivo = false
    }
  }, [])

  // VOL-01 · la escala de volumen, SOLO para PREVISTA (ADR 0039, Fase 2).
  //
  // Quien decide el descuento que se guarda es el SERVIDOR: lo resuelve al
  // crear la propuesta leyendo `escalas_volumen` bajo RLS, y nada de lo que
  // salga de esta pantalla puede cambiarlo. Esto está aquí para que quien vende
  // vea el número ANTES de cerrar — cotizar de viva voz un total y guardar otro
  // es la peor manera de enterarse de que hay un descuento.
  //
  // Se usa la MISMA función que el servidor (`resolverVolumen`), así que las
  // dos no pueden divergir salvo por los datos; y si divergieran, manda lo que
  // se guardó.
  // VALLAS-VENTA · las vallas y grupos, para ofrecer vender por valla. Sin
  // ellas (o sin permiso de inventario) solo se vende el sitio entero, como
  // siempre: no es un error que deba verse.
  //
  // Y solo con la función ENCENDIDA (`VALLAS=1`, 26/11): el dueño pidió que
  // lo de vallas no sea usable todavía por quien ya usa el sistema. Apagada,
  // no se leen ni se ofrecen, y la propuesta es exactamente la de antes.
  const { vallas: vallasEncendidas } = useFunciones()
  const [vyg, setVyg] = useState<{ vallas: Valla[]; grupos: GrupoVallas[] }>({ vallas: [], grupos: [] })
  useEffect(() => {
    if (!vallasEncendidas) return
    let vivo = true
    listarVallasApi()
      .then((r) => {
        if (vivo) setVyg(r)
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [vallasEncendidas])
  // VALLAS-VENTA fase 4 · quién ocupa ya cada valla en el periodo de la
  // propuesta, para no ofrecerla. Solo un aviso de pantalla: lo que manda es
  // el servidor al generar la campaña (`choqueDeVallas`), que vuelve a mirar.
  const [ocupVallas, setOcupVallas] = useState<{ sitioId: string; campanaNombre: string; vallaIds?: string[] | null }[]>([])
  useEffect(() => {
    if (!vallasEncendidas || !fechaInicio || !fechaFin || fechaFin < fechaInicio) {
      setOcupVallas([])
      return
    }
    let vivo = true
    ocupacionVallasApi(fechaInicio, fechaFin)
      .then((r) => {
        if (vivo) setOcupVallas(r.ocupaciones)
      })
      .catch(() => {
        if (vivo) setOcupVallas([])
      })
    return () => {
      vivo = false
    }
  }, [vallasEncendidas, fechaInicio, fechaFin])
  // VALLAS-DIGITALES (17/12) · en una pantalla digital la valla se comparte por
  // spots: solo está «ocupada» cuando la llenan `totalSpots` campañas.
  const ocupadasDe = (s: any) =>
    vallasOcupadas({
      sitioId: s.id,
      vallas: vyg.vallas,
      ocupaciones: ocupVallas,
      capacidad: s.tipoMedio === 'PANTALLA_DIGITAL' ? (s.totalSpots != null ? Number(s.totalSpots) : null) : 1,
    })
  // VALLAS-CATORCENA (26/11) · la unidad del renglón de vallas: mes o catorcena.
  const unidadVallasDe = (s: any) => {
    const u = cfgDe(s).unidad
    return esUnidadVallas(u) ? u : UNIDAD_VALLAS
  }
  // VALLAS-DIGITALES (dueño, 17/12) · en una pantalla digital elegir vallas se
  // cotiza como la pantalla (su unidad, franja y calculadora) y la tarifa se
  // reparte entre sus vallas. El mismo criterio que el servidor: `tipo_medio`.
  const vallasPorSpots = (s: any) => s.tipoMedio === 'PANTALLA_DIGITAL'
  const opcionesVallasDe = (s: any) => {
    if (!vallasEncendidas) return []
    const o = opcionesDeVenta({ sitioId: s.id, vallas: vyg.vallas, grupos: vyg.grupos, unidad: unidadVallasDe(s) })
    // La tarifa propia de cada valla no aplica en una digital: no se enseña.
    return vallasPorSpots(s) ? o.map((x) => ({ ...x, tarifa: null })) : o
  }
  const ventaVallasDe = (s: any) => {
    const ids = cfgDe(s).vallaIds
    return ids ? tarifaDeVallas({ sitioId: s.id, vallas: vyg.vallas, grupos: vyg.grupos, elegidas: ids, unidad: unidadVallasDe(s) }) : null
  }

  const [escalaVolumen, setEscalaVolumen] = useState<TramoVolumenUI[]>([])
  useEffect(() => {
    let vivo = true
    escalasVolumenApi()
      .then((t) => {
        if (vivo) setEscalaVolumen(t)
      })
      .catch(() => {
        /* Sin escala se vende como siempre: no es un error que deba verse. */
      })
    return () => {
      vivo = false
    }
  }, [])

  // Modalidades publicadas de un sitio: [{unidad, tarifa}]. Si no tiene, ofrece
  // una mensual sintética con su tarifa publicada, para no bloquear. Vive en
  // `lib/tarifa-calculada.ts` desde PRECIO-01: el servidor usa la misma.
  const modalidadesDe = (s: any) => modalidadesDeSitio(s)

  // PRECIO-01 · solo `comercial.aprobar` (gerente de ventas y superiores) puede
  // poner un precio distinto de la tarifa calculada. El servidor lo exige igual
  // (`propuestas-controller.ts`) y es quien manda; esto solo evita ofrecerle a
  // un vendedor un campo cuyo valor el servidor le iba a rechazar.
  const puedeAjustarTarifa = usePuede('comercial', 'aprobar')

  const cfgDe = (s: any): CfgSitio => cfg[s.id] ?? {
    unidad: modalidadesDe(s)[0].unidad,
    cantidadManual: 1,
    spotsPorDia: '',
    // Sin franja POR OMISIÓN, y es deliberado: preseleccionar «la primera»
    // haría que toda venta saliera con una franja que nadie eligió, y encima
    // con la advertencia del CMS encima.
    franjaId: '',
    tarifaManual: '',
    ...CALC_POR_OMISION,
    vallaIds: null,
    // v0.12.3 · una pantalla PROPIA no lleva renta: ni autollenada de los campos
    // viejos del sitio, ni costo en el margen de la propuesta.
    ...(({ monto, per, arr }) => ({
      rentaMonto: monto, rentaPeriodicidad: per, rentaArrendadorId: arr,
    }))(s.propio ? { monto: '', per: 'MENSUAL', arr: '' } : rentaPrevia(s)),
  }

  /**
   * La tarifa CALCULADA de una pantalla para una unidad, ya resuelta por la
   * rejilla. La temporada se DEDUCE de la fecha de inicio de la propuesta, no
   * se elige: es una propiedad del calendario, no del trato.
   *
   * PRECIO-01 · es `tarifaCalculada()` de `lib/tarifa-calculada.ts`, la MISMA
   * función con la que el servidor comprueba el precio. Antes la regla estaba
   * escrita aquí dentro y el servidor no la conocía; si ahora se escribiera
   * aquí con una regla y allí con otra, el vendedor vería un número, lo
   * mandaría, y recibiría «solo un gerente puede cambiar la tarifa» sin haber
   * tocado nada. `tarifa-calculada.test.ts` fija que da lo mismo que daba esto.
   *
   * Sin rejilla capturada devuelve la tarifa base, o sea lo de siempre.
   */
  const tarifaCalculadaDe = (s: any, unidad: Unidad, franjaId?: string) =>
    tarifaCalculada({ sitio: s, unidad, franjaId: franjaId || null, temporadas, fechaInicio })

  // PRECIO-01 · la tarifa que de verdad se COTIZA: la manual del gerente si la
  // puso, la calculada en cualquier otro caso. Un vendedor no tiene campo, así
  // que para él es siempre la calculada.
  const tarifaManualDe = (c: CfgSitio): number | null => {
    if (!puedeAjustarTarifa || c.tarifaManual.trim() === '') return null
    const n = Number(c.tarifaManual)
    return Number.isFinite(n) && n >= 0 ? n : null
  }
  // ─── ADR 0042 · la CALCULADORA DE SPOTS ─────────────────────────────────
  // La cuenta es `previsualizarCalculadora()` de `lib/calculadora-spots.ts`, la
  // MISMA con la que el servidor recalcula la cantidad y rechaza la que no
  // cuadre. Aquí solo se enseña antes de mandar; quien decide es el servidor.
  const config = useConfigNegocio()
  // `tipo_medio`, no `exhibicion`: es el criterio con el que el servidor y la
  // campaña deciden si una pantalla tiene loop (`spotsDeLaReserva`).
  const conLoop = (s: any) => s.tipoMedio === 'PANTALLA_DIGITAL'
  const usaCalcDe = (s: any) => {
    const c = cfgDe(s)
    return conLoop(s) && c.unidad === 'spot' && !c.manual
  }
  const franjaDe = (c: CfgSitio) => (c.franjaId ? franjas.find((f) => f.id === c.franjaId) ?? null : null)
  // La prima solo cuenta si la pone alguien con `comercial.aprobar`: para el
  // vendedor el campo está deshabilitado y la prima es 0, que es lo único que
  // el servidor le acepta.
  const primaDe = (s: any): number => {
    const c = cfgDe(s)
    if (!usaCalcDe(s) || !c.roadblock || !puedeAjustarTarifa) return 0
    const n = Number(c.prima)
    return Number.isFinite(n) && n > 0 ? n : 0
  }
  // ADR 0043 · los anunciantes de HOY: las campañas vigentes. El inventario da
  // libres = total − campañas (`listarSitios`), así que total − libres es el
  // MISMO conteo que lee el servidor (`datosDelLoop.campanasActivas`). Con otro,
  // el loop saldría distinto y el servidor rechazaría la cantidad.
  const ocupadosDe = (s: any): number | null =>
    s.totalSpots != null && s.spotsDisponibles != null ? Math.max(0, Number(s.totalSpots) - Number(s.spotsDisponibles)) : null
  const calcDe = (s: any) => {
    if (!usaCalcDe(s)) return null
    const c = cfgDe(s)
    const num = (t: string) => (t.trim() === '' ? null : Number(t))
    return previsualizarCalculadora({
      digital: true,
      unidad: 'spot',
      totalSpots: s.totalSpots ?? null,
      duracionSeg: duracionSpotSeg(s.duracionSpotSeg, config?.spotSeg),
      horasMaximas: horasPorOmision({ franja: franjaDe(c), horario: s.horario }),
      // Lo que enseña el inventario: total − campañas vigentes.
      libres: s.spotsDisponibles ?? null,
      ocupados: ocupadosDe(s),
      dias: diasInclusivos(fechaInicio, fechaFin),
      espaciosComprados: c.roadblock ? null : num(c.espacios),
      horasDia: num(c.horasDia),
      roadblock: c.roadblock,
      primaRoadblockPct: c.roadblock ? primaDe(s) : null,
    }, idioma)
  }

  // ADR 0043 · la tarifa BASE de una línea: con calculadora, la tarifa mensual
  // repartida entre los spots del loop (`tarifaBaseCalculadora`, la MISMA que
  // usa el servidor); sin ella, la de la modalidad, como siempre.
  //
  // El loop se cuenta aquí aunque falten las fechas: el precio por spot no
  // depende de los días, y sin esto la línea diría «sin tarifa» cuando lo
  // único que falta es el periodo.
  const tarifaBaseDe = (s: any): { tarifa: number; calculable: boolean } => {
    const c = cfgDe(s)
    // VALLAS-VENTA · la MISMA `tarifaDeVallas` con la que el servidor la
    // comprueba. Sin vallas elegidas todavía, no hay tarifa.
    const venta = ventaVallasDe(s)
    if (venta && !vallasPorSpots(s)) return venta.ok ? { tarifa: venta.tarifa, calculable: venta.calculable } : { tarifa: 0, calculable: false }
    if (venta && !venta.ok) return { tarifa: 0, calculable: false }
    const delSitio = tarifaBaseDelSitio(s)
    // VALLAS-DIGITALES · la MISMA `tarifaProporcionalDeVallas` que el servidor.
    return venta && c.vallaIds
      ? { tarifa: tarifaProporcionalDeVallas({ tarifaSitio: delSitio.tarifa, sitioId: s.id, vallas: vyg.vallas, elegidas: c.vallaIds }).tarifa, calculable: delSitio.calculable }
      : delSitio
  }
  const tarifaBaseDelSitio = (s: any): { tarifa: number; calculable: boolean } => {
    const c = cfgDe(s)
    if (!usaCalcDe(s)) return tarifaCalculadaDe(s, c.unidad, c.franjaId)
    const total = Number(s.totalSpots ?? 0)
    const loop = loopDeLaLinea({
      totalSpots: total,
      ocupados: ocupadosDe(s),
      espacios: c.roadblock ? total : Math.max(1, Math.floor(Number(c.espacios) || 1)),
      roadblock: c.roadblock,
    })
    return tarifaBaseCalculadora({
      sitio: s,
      franjaId: c.franjaId || null,
      temporadas,
      fechaInicio,
      loop,
      duracionSeg: duracionSpotSeg(s.duracionSpotSeg, config?.spotSeg),
      horasOperacion: horasDeHorario(s.horario).horas,
      roadblock: c.roadblock,
    })
  }

  const tarifaCotizadaDe = (s: any): number => {
    const c = cfgDe(s)
    const manual = tarifaManualDe(c)
    if (manual != null) return manual
    const base = tarifaBaseDe(s).tarifa
    // ADR 0042 · un Roadblock con prima: calculada × (1 + prima), una vez. El
    // servidor espera exactamente este número (`decidirPrecioCalculadora`).
    const prima = primaDe(s)
    return prima > 0 ? tarifaConPrima(base, prima) : base
  }

  // Cantidad efectiva (periodos del rango para unidades de tiempo; manual para
  // spot/hora; la de la calculadora para una digital por spot) y precio
  // (tarifa × cantidad) de un sitio con su configuración.
  const cantidadDe = (s: any): number => {
    const calc = calcDe(s)
    if (calc) return calc.ok ? calc.cantidad : 0
    const c = cfgDe(s)
    return cantidadEfectiva(c.unidad, fechaInicio, fechaFin, c.cantidadManual)
  }
  const precioDe = (s: any): number => {
    return precioItem(tarifaCotizadaDe(s), cantidadDe(s))
  }
  // Contrato REAL que ya cubre esa pantalla. Ojo: la renta se pacta por INMUEBLE
  // y se reparte entre las pantallas del predio (derive.ts ·
  // rentaAtribuidaPorSitio), así que hay que mirar también el contrato del
  // predio — buscar solo por sitio_id haría que a una pantalla cuyo predio ya
  // tiene contrato se le volviera a pedir la renta, invitando a contradecir lo
  // pactado. Un contrato INCOMPLETO no cuenta: es el hueco que esto viene a
  // cerrar.
  const contratoVigenteDe = (s: any) =>
    (contratos ?? []).find(
      (c) =>
        (c.sitioId === s.id || (s.predioId && c.predioId === s.predioId)) &&
        c.estatus !== 'INCOMPLETO' &&
        c.estatus !== 'CANCELADO',
    )
  const tieneContrato = (s: any) => !!contratoVigenteDe(s)

  // Autollenado de la renta, por orden de fiabilidad:
  //   1. Lo ya capturado en su propio contrato incompleto (alguien avanzó).
  //   2. Los campos directos del sitio (renta_arrendador/periodicidad_renta):
  //      están DEPRECADOS a favor del contrato, pero siguen con datos en varias
  //      pantallas y es mejor proponerlos que dejar el campo vacío.
  //   3. Vacío, con el arrendador del sitio si lo tiene.
  // Siempre es una PROPUESTA editable: nada se guarda sin que el usuario lo vea.
  const rentaPrevia = (s: any): { monto: string; per: string; arr: string } => {
    const inc = (contratos ?? []).find((c) => c.sitioId === s.id && c.estatus === 'INCOMPLETO')
    if (inc?.montoRenta != null) {
      return {
        monto: String(inc.montoRenta),
        per: inc.periodicidad ?? 'MENSUAL',
        arr: inc.arrendadorId ?? s.arrendadorId ?? '',
      }
    }
    if (s.rentaArrendador != null && Number(s.rentaArrendador) > 0) {
      return {
        monto: String(s.rentaArrendador),
        per: String(s.periodicidadRenta ?? 'MENSUAL').toUpperCase(),
        arr: s.arrendadorId ?? '',
      }
    }
    // Con un único propietario en la organización, proponerlo: obligar a
    // elegirlo de una lista de uno solo invita a dejarlo vacío, y sin él el
    // contrato nace pendiente aunque el importe sí se haya capturado.
    const unico = (arrendadores ?? []).length === 1 ? arrendadores![0].id : ''
    return { monto: '', per: 'MENSUAL', arr: s.arrendadorId ?? unico }
  }

  // Renta capturada a medias: hay importe pero falta el propietario (o al revés).
  // Con eso el contrato no puede nacer completo.
  const rentaIncompleta = (s: any) => {
    const c = cfgDe(s)
    const monto = Number(c.rentaMonto) || 0
    return (monto > 0 && !c.rentaArrendadorId) || (monto <= 0 && !!c.rentaArrendadorId)
  }
  // Señal de que el campo se entendió mal: si la renta que se paga al
  // propietario iguala o supera lo que se le cobra al cliente, la campaña sale a
  // pérdida. En la práctica suele ser que se tecleó ahí el precio de la campaña.
  const rentaSospechosa = (s: any) => {
    const c = cfgDe(s)
    const renta = Number(c.rentaMonto) || 0
    return renta > 0 && renta >= precioDe(s)
  }

  const rentaMensualDe = (s: any) => {
    const c = cfgDe(s)
    return Math.round((Number(c.rentaMonto) || 0) * factorMensual(c.rentaPeriodicidad))
  }

  const setCfgSitio = (id: string, patch: Partial<CfgSitio>) => {
    const s = (sitios ?? []).find((x) => x.id === id)
    const base = s ? cfgDe(s) : { unidad: 'mensual' as Unidad, cantidadManual: 1, spotsPorDia: '', rentaMonto: '', rentaPeriodicidad: 'MENSUAL', rentaArrendadorId: '', franjaId: '', tarifaManual: '', ...CALC_POR_OMISION, vallaIds: null }
    // H1 · cambiar la unidad o encender la calculadora quita (o vuelve a
    // montar) el campo de la cantidad. Lo ilegible que tuviera se descarta y
    // vale la última cantidad buena: si no, el campo nuevo pintaría «NaN» y
    // `errCifras` bloquearía por un campo que ya no se ve.
    const limpia = ('unidad' in patch || 'manual' in patch) && !('cantidadCruda' in patch) ? { cantidadCruda: undefined } : {}
    setCfg((prev) => ({ ...prev, [id]: { ...base, ...prev[id], ...patch, ...limpia } }))
  }

  // PROP-COMPLETA · al DUPLICAR, cada pantalla arranca con CÓMO se contrató en
  // la original: unidad, franja, programación y los parámetros de la
  // calculadora. NO se copian la tarifa manual ni la prima del Roadblock: la
  // copia se cotiza a la tarifa de HOY (decisión del dueño), y un ajuste de
  // gerente se vuelve a decidir. Una vez, cuando ya están los sitios.
  const precargado = useRef(false)
  useEffect(() => {
    if (precargado.current || modo?.tipo !== 'duplicar' || !sitios) return
    precargado.current = true
    const vistos = new Set<string>()
    for (const it of base!.items) {
      if (vistos.has(it.sitioId)) continue
      vistos.add(it.sitioId)
      const calc = it.espaciosComprados != null || !!it.roadblock
      setCfgSitio(it.sitioId, {
        unidad: it.unidad as Unidad,
        franjaId: it.franjaId ?? '',
        spotsPorDia: it.spotsPorDia != null && !calc ? String(it.spotsPorDia) : '',
        cantidadManual: it.cantidad || 1,
        manual: it.unidad === 'spot' && !calc,
        espacios: it.espaciosComprados != null ? String(it.espaciosComprados) : '',
        horasDia: it.horasDia != null ? String(it.horasDia) : '',
        roadblock: !!it.roadblock,
        // VALLAS-VENTA · las mismas vallas de la original (a la tarifa de hoy).
        vallaIds: it.vallaIds?.length ? it.vallaIds : null,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sitios])

  const seleccionados = (sitios ?? []).filter((s) => sel.has(s.id))
  const bruto = seleccionados.reduce((acc, s) => acc + precioDe(s), 0)
  // VOL-01 · la PREVISTA del volumen, línea a línea y con el mismo redondeo que
  // el servidor (`volumenDeLineas`). Con la escala vacía da 0 y el total de
  // abajo es exactamente el de antes de esta fase.
  const volumenMonto = seleccionados.reduce((acc, s) => {
    const c = cfgDe(s)
    const v = resolverVolumen(
      escalaVolumen.filter((t) => t.unidad === c.unidad),
      cantidadDe(s),
    )
    return acc + (v.descuentoPct > 0 ? Math.round(precioDe(s) * (v.descuentoPct / 100)) : 0)
  }, 0)
  const brutoConVolumen = bruto - volumenMonto
  const divisor = divisorDeComision(Number(comision))
  const neto = Math.round(brutoConVolumen * divisor)
  const ivaPctSel = clientes?.find((c) => c.id === clienteId)?.ivaPct ?? 16
  const iva = Math.round(brutoConVolumen * (ivaPctSel / 100))
  const total = brutoConVolumen + iva
  // Gate de negociación: si la agencia tiene negociación sin validar, se bloquea.
  const agenciaSel = clientes?.find((c) => c.id === agenciaId)
  // Al AGREGAR sitios la agencia ya pasó el filtro al crear la propuesta, y el
  // servidor no lo vuelve a pedir: no se bloquea aquí lo que allá se acepta.
  const negociacionPendiente = !agregando && !!agenciaSel?.tieneNegociacion && !agenciaSel?.negociacionValidada

  // Validación de dominio en el CLIENTE, con el mismo criterio que el servidor
  // (propuestas-controller: comisión 0–100, fechaFin ≥ fechaInicio). El servidor
  // ya rechazaba estos casos, pero el formulario los aceptaba y dejaba el botón
  // habilitado: el usuario solo se enteraba al guardar (C-2 de la auditoría).
  const comisionNum = Number(comision)
  const errComision =
    comision.trim() === '' || !Number.isFinite(comisionNum)
      ? t('propuestas.alta.error.comision-vacia')
      : comisionNum < 0
        ? t('propuestas.alta.error.comision-negativa')
        : comisionNum >= 100
          ? t('propuestas.alta.error.comision-cien')
          : null
  const duracionNum = parseInt(duracionN, 10)
  const errDuracion =
    !Number.isFinite(duracionNum) || duracionNum <= 0 ? t('propuestas.alta.error.duracion') : null
  const errFechas =
    fechaInicio && fechaFin && new Date(fechaFin) < new Date(fechaInicio)
      ? t('propuestas.alta.error.fechas')
      : null
  // ADR 0042 · una línea de la calculadora que el servidor rechazaría (más
  // espacios que los libres, horas de más, un Roadblock sin el loop entero…) se
  // avisa AQUÍ y deja el botón inerte, con el MISMO motivo que daría él: la
  // misma función produce los dos textos.
  const errCalculadora =
    fechaInicio && fechaFin && !errFechas
      ? (() => {
          for (const s of seleccionados) {
            const p = calcDe(s)
            if (p && !p.ok) return `${s.nombre}: ${p.motivo}`
          }
          return null
        })()
      : null
  // Coma de miles al teclear (fase 2, 08/10): un importe que no se entiende
  // llega como 'NaN' (CampoCifra). Sin esta línea se perdería en silencio: la
  // tarifa caería a la calculada (`tarifaManualDe`) y la renta a «sin renta»
  // (`Number(...) || 0`), y la propuesta saldría con otro precio y otro costo.
  const errCifras = (() => {
    for (const s of seleccionados) {
      const c = cfgDe(s)
      if (c.tarifaManual === CRUDO_INVALIDO) return t('propuestas.alta.error.tarifa', { sitio: s.nombre })
      if (c.rentaMonto === CRUDO_INVALIDO) return t('propuestas.alta.error.renta', { sitio: s.nombre })
      if (c.spotsPorDia === CRUDO_INVALIDO && !usaCalcDe(s)) return t('propuestas.alta.error.spots', { sitio: s.nombre })
      // H1 (05/11, DINERO) · la cantidad manual que no se entiende (o vacía).
      // Antes no llegaba aquí: el formulario se quedaba con la última buena y
      // el campo la repintaba a media escritura («1.500» → 100).
      if (cantidadIlegible(c) && periodosEnRango(c.unidad, fechaInicio, fechaFin) === null && !usaCalcDe(s)) {
        return t('propuestas.alta.error.cantidad', { sitio: s.nombre })
      }
      // P-L2-1 · en italiano los espacios, las horas y la prima van por
      // `EntradaCifra`; lo ilegible llega como 'NaN' y caería en silencio a 1
      // espacio o a prima 0. En español e inglés `cifraIlegible` es `false`.
      if (usaCalcDe(s) && [c.espacios, c.horasDia, c.prima].some((x) => cifraIlegible(x, idioma))) {
        return t('propuestas.alta.error.calculadora', { sitio: s.nombre })
      }
    }
    return null
  })()
  const errVallas = (() => {
    for (const s of seleccionados) {
      const v = ventaVallasDe(s)
      if (v && !v.ok) return t(`propuestas.alta.vallas.error.${v.problema}` as ClaveTexto, { sitio: s.nombre, numero: v.numero ?? '' })
      // VALLAS-CATORCENA · por catorcena, el periodo va en los cortes del calendario.
      if (v && !vallasPorSpots(s) && unidadVallasDe(s) === 'catorcenal' && catorcenasEnPeriodo(fechaInicio, fechaFin) == null) {
        return t('propuestas.alta.vallas.error.catorcena', { sitio: s.nombre })
      }
    }
    return null
  })()
  const errFormulario = errComision ?? errDuracion ?? errFechas ?? errCalculadora ?? errCifras ?? errVallas

  // OBLIG-01 · los obligatorios son los del servidor (`crearSchema`,
  // propuestas-controller.ts:143-157): nombre, las dos fechas y al menos un
  // sitio. NO deshabilitan el botón: se pulsa, se pinta en rojo el que falta y
  // no se manda nada. Lo que sigue bloqueando es lo que no es «falta un dato».
  const ob = useObligatorios(
    { nombre, fechaInicio, fechaFin, sitios: [...sel] },
    ['nombre', 'fechaInicio', 'fechaFin', 'sitios'],
  )
  const valido = !negociacionPendiente && !errFormulario

  function toggle(id: string) {
    setSel((prev) => {
      const n = new Set(prev)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  }

  async function guardar() {
    if (!ob.validar() || !valido) return
    setGuardando(true)
    setError(null)
    try {
      const items = seleccionados.map((s) => {
          const c = cfgDe(s)
          const spots = parseInt(c.spotsPorDia, 10)
          const renta = Number(c.rentaMonto) || 0
          // ADR 0042 · la línea de la calculadora manda sus parámetros y la
          // cantidad que salió de ellos; el servidor la vuelve a calcular y
          // rechaza una distinta.
          const pc = calcDe(s)
          const calc = pc && pc.ok ? pc : null
          return {
            sitioId: s.id,
            unidad: c.unidad,
            // PRECIO-01 · la calculada, o la del gerente. El servidor la vuelve
            // a calcular y rechaza una distinta si quien la manda no puede.
            tarifaUnitaria: tarifaCotizadaDe(s),
            // REJILLA-01 · la franja CONTRATADA. `null` y no cadena vacía: el
            // servidor la valida contra el catálogo activo de la organización y
            // una cadena vacía no es un identificador, es «no hay».
            franjaId: c.franjaId || null,
            // Solo relevante para spot/hora; el servidor la ignora en unidades de tiempo.
            cantidad: calc ? calc.cantidad : c.cantidadManual,
            spotsPorDia: calc ? calc.spotsDia : Number.isFinite(spots) && spots > 0 ? spots : null,
            ...(calc
              ? {
                  espaciosComprados: calc.espaciosComprados,
                  horasDia: calc.horasDia,
                  roadblock: calc.roadblock,
                  primaRoadblockPct: calc.primaRoadblockPct,
                }
              : {}),
            // Renta al propietario. Solo viaja si hay importe: el servidor exige
            // importe y periodicidad juntos, y sin arrendador el contrato no
            // puede salir de INCOMPLETO.
            rentaMonto: renta > 0 ? renta : null,
            rentaPeriodicidad: renta > 0 ? c.rentaPeriodicidad : null,
            rentaArrendadorId: renta > 0 && c.rentaArrendadorId ? c.rentaArrendadorId : null,
            // VALLAS-VENTA · las vallas elegidas; sin ellas, el sitio entero.
            vallaIds: c.vallaIds?.length ? c.vallaIds : null,
          }
        })
      // PROP-COMPLETA · agregar: solo las líneas, con el periodo de la propuesta
      // (lo pone el servidor). Nueva o duplicada: el alta de siempre.
      if (agregando) {
        await agregarSitiosPropuestaApi(base!.id, items)
        toast.success(
          t(items.length === 1 ? 'propuestas.alta.agregados.uno' : 'propuestas.alta.agregados.otros', {
            sitios: conteo(items.length, t('propuestas.unidad.sitio'), t('propuestas.unidad.sitios')),
          }),
        )
        onClose()
        return
      }
      const creada = await crearPropuestaApi({
        clienteId: clienteId || null,
        agenciaId: agenciaId || null,
        nombre: nombre.trim(),
        comisionPct: Number(comision) || 0,
        fechaInicio,
        fechaFin,
        // Al duplicar viajan también las notas; las condiciones las pone la
        // plantilla vigente, como a toda propuesta nueva.
        ...(modo?.tipo === 'duplicar' ? { notas: base!.notas ?? null } : {}),
        marca: marca.trim() || null,
        bonificaCampanaId: bonificaCampanaId || null,
        items,
      })
      onClose(creada.id)
    } catch (e) {
      const msg = e instanceof Error ? e.message : t('propuestas.alta.error.crear')
      setError(msg)
      toast.error(msg) // notificación (sonner), además del aviso en el pie del modal
      setGuardando(false)
    }
  }

  return (
    <Modal
      open
      onOpenChange={(v) => !v && onClose()}
      size="lg"
      title={
        agregando
          ? t('propuestas.alta.titulo.agregar', { nombre: base!.nombre })
          : modo?.tipo === 'duplicar'
            ? t('propuestas.alta.titulo.duplicar')
            : t('propuestas.alta.titulo.nueva')
      }
      subtitle={
        agregando
          ? base!.estatus === 'ENVIADA'
            ? t('propuestas.alta.subtitulo.agregar-enviada')
            : t('propuestas.alta.subtitulo.agregar')
          : modo?.tipo === 'duplicar'
            ? t('propuestas.alta.subtitulo.duplicar')
            : t('propuestas.alta.subtitulo.nueva')
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* El error del servidor manda; si no lo hay, se avisa del problema de
              validación local antes de que el usuario pulse un botón inerte. */}
          {error ? <span className="text-[12px] text-error">{error}</span> : errFormulario ? (
            <span className="text-[12px] text-error">{errFormulario}</span>
          ) : (
            <span className="text-[12px] text-muted">
              {/* El renglón del volumen aparece SOLO cuando lo hay, y tiene que
                  aparecer: sin él, el total no cuadra con la suma de los
                  renglones de arriba y se lee como un defecto. */}
              {volumenMonto > 0 && (
                <>
                  {interpolarNodos(t('propuestas.alta.pie.volumen'), {
                    monto: <b className="demo-num text-ink">− {formatMonto(volumenMonto, idioma)}</b>,
                  })}
                  {' · '}
                </>
              )}
              {interpolarNodos(t('propuestas.alta.pie.total'), {
                total: <b className="demo-num whitespace-nowrap text-ink">{formatMonto(total, idioma)}</b>,
              })}
            </span>
          )}
          <div className="flex gap-2 whitespace-nowrap">
            <Button variant="secondary" size="sm" onClick={() => onClose()}>{t('comun.cancelar')}</Button>
            <Button variant="success" size="sm" disabled={!valido || guardando} onClick={guardar}>
              {guardando
                ? t('propuestas.comun.guardando')
                : agregando
                  ? t('propuestas.comun.agregar-sitios')
                  : t('propuestas.alta.crear')}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        {/* PROP-COMPLETA · al AGREGAR sitios, nombre, cliente, agencia, fechas y
            comisión son los de la propuesta y no se tocan aquí. */}
        {agregando ? (
          <>
          <p className="rounded-md border border-border bg-surface-2 px-3 py-2 text-[12px] text-muted">
            {interpolarNodos(t('propuestas.alta.periodo'), {
              periodo: <b className="text-ink">{formatFecha(fechaInicio, idioma)} – {formatFecha(fechaFin, idioma)}</b>,
            })}
          </p>
          {/* Decisión del dueño (20/11 noche) · el aviso de marca distinta
              también al AGREGAR SITIOS: la marca y el cliente son los de la
              propuesta (aquí no se editan); se corrige en la ficha. */}
          <AvisoMarcaCliente
            marca={base!.marca ?? null}
            cliente={clientes?.find((c) => c.id === base!.clienteId)?.nombre ?? null}
          />
          </>
        ) : (
          <>
          <Campo label={t('propuestas.alta.nombre')} obligatorio falta={ob.falta('nombre')}>
            <input className={inputCls} value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus />
          </Campo>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Campo label={t('propuestas.comun.cliente')}>
              <select
                className={inputCls}
                value={clienteId}
                onChange={(e) => {
                  const id = e.target.value
                  setClienteId(id)
                  // Precarga la agencia asociada al cliente; la comisión viene de ella.
                  const c = clientes?.find((x) => x.id === id)
                  if (c?.agenciaId) aplicarAgencia(c.agenciaId)
                }}
              >
                <option value="">{t('propuestas.alta.sin-cliente')}</option>
                {/* Solo clientes directos como anunciante; las agencias van aparte. */}
                {clientes?.filter((c) => c.tipo !== 'AGENCIA').map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </Campo>
            <Campo label={t('propuestas.comun.agencia')}>
              {agencias.length === 0 ? (
                <div className="flex h-9 items-center rounded border border-dashed border-border-strong px-3 text-[12px] text-muted">
                  {t('propuestas.alta.sin-agencias')}
                </div>
              ) : (
                <select className={inputCls} value={agenciaId} onChange={(e) => aplicarAgencia(e.target.value)}>
                  <option value="">{t('propuestas.alta.sin-agencia')}</option>
                  {agencias.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                </select>
              )}
            </Campo>
          </div>
          <Campo label={t('propuestas.alta.marca')}>
            <input
              className={inputCls}
              value={marca}
              maxLength={120}
              placeholder={t('propuestas.alta.marca.placeholder')}
              onChange={(e) => setMarca(e.target.value)}
            />
          </Campo>
          {/* Decisión del dueño (20/11) · si la marca escrita no se parece al
              cliente elegido, un aviso informativo mientras se escribe (y al
              duplicar). No bloquea «Crear». */}
          <AvisoMarcaCliente marca={marca} cliente={clientes?.find((c) => c.id === clienteId)?.nombre ?? null} />
          {/* BONIFICACION (dueño, 26/11) · una propuesta puede ser bonificación de
              una campaña pagada del mismo cliente. No cuenta como venta y la
              aprueba el Dueño o un Admin. */}
          <Campo label={t('propuestas.alta.bonificacion')}>
            <select
              className={inputCls}
              value={bonificaCampanaId}
              disabled={!clienteId}
              onChange={(e) => setBonificaCampanaId(e.target.value)}
            >
              <option value="">{t('propuestas.alta.bonificacion.no')}</option>
              {bonificables.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.folio ? `${c.folio} · ${c.nombre}` : c.nombre}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-[11px] text-muted">
              {clienteId ? t('propuestas.alta.bonificacion.ayuda') : t('propuestas.alta.bonificacion.sin-cliente')}
            </span>
          </Campo>
          {/* Aviso de negociación sin validar (bloquea crear la propuesta) */}
          {negociacionPendiente && (
            <div className="flex items-start gap-2 rounded-md border border-[#f59e0b40] bg-[#f59e0b0d] p-2.5 text-[12px]">
              <span className="mt-0.5 text-[#9a6700]">⚠</span>
              <div>
                <div className="font-medium text-ink">
                  {t('propuestas.alta.negociacion.titulo', { agencia: agenciaSel?.nombre ?? '' })}
                </div>
                <div className="text-muted">
                  {t('propuestas.alta.negociacion.texto')}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Campo label={t('propuestas.comun.desde')} obligatorio falta={ob.falta('fechaInicio')}><input type="date" className={inputCls} value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} /></Campo>
            <Campo label={t('propuestas.alta.duracion')}>
              <div className="flex gap-2">
                {/* P-L2-1 · en italiano, `CampoCifra`; lo ilegible ('NaN') lo
                    para `errDuracion`. */}
                <EntradaCifra
                  type="number"
                  min={1}
                  className={`${inputCls} w-20`}
                  valor={duracionN}
                  onCambio={setDuracionN}
                  decimales={0}
                  minimo={1}
                />
                <select className={inputCls} value={duracionUnidad} onChange={(e) => setDuracionUnidad(e.target.value as Unidad)}>
                  {UNIDADES.filter((u) => !esCantidadManual(u.unidad)).map((u) => {
                    const n = parseInt(duracionN, 10) || 1
                    return (
                      <option key={u.unidad} value={u.unidad}>
                        {unidadCorta(u.unidad, n, idioma)}
                      </option>
                    )
                  })}
                </select>
              </div>
            </Campo>
          </div>
          {/* VALLAS-CATORCENA (dueño, 26/11) · el calendario fijo de catorcenas:
              elegir la catorcena pone «Desde» en su primer día y la duración en
              catorcenas, así «Hasta» cae solo en el corte. */}
          {vallasEncendidas && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Campo label={t('propuestas.alta.catorcena.inicio')}>
                <select
                  className={inputCls}
                  value={fechaInicio && catorcenaDe(fechaInicio).inicio === fechaInicio ? fechaInicio : ''}
                  onChange={(e) => {
                    if (!e.target.value) return
                    setFechaInicio(e.target.value)
                    setDuracionUnidad('catorcenal')
                  }}
                >
                  <option value="">{t('propuestas.alta.catorcena.elegir')}</option>
                  {(() => {
                    const hoy = new Date().toISOString().slice(0, 10)
                    const anio = Number(hoy.slice(0, 4))
                    return [...catorcenasDelAnio(anio), ...catorcenasDelAnio(anio + 1)]
                      .filter((x) => x.fin >= hoy)
                      .map((x) => (
                        <option key={x.inicio} value={x.inicio}>
                          {t('propuestas.alta.catorcena.opcion', { catorcena: etiquetaCatorcena(x), desde: formatFecha(x.inicio, idioma), hasta: formatFecha(x.fin, idioma) })}
                        </option>
                      ))
                  })()}
                </select>
              </Campo>
              <p className="self-end pb-2 text-[12px] text-muted">
                {fechaInicio && fechaFin && catorcenasEnPeriodo(fechaInicio, fechaFin) != null
                  ? t('propuestas.alta.catorcena.periodo', { desde: etiquetaCatorcena(catorcenaDe(fechaInicio)), hasta: etiquetaCatorcena(catorcenaDe(fechaFin)) })
                  : t('propuestas.alta.catorcena.fuera')}
              </p>
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Campo label={t('propuestas.alta.hasta')} obligatorio falta={ob.falta('fechaFin')}>
              <input
                type="date"
                className={inputCls}
                value={fechaFin}
                onChange={(e) => {
                  // v0.12.3 · al escribir «Hasta» a mano, la duración se pone sola
                  // (meses, catorcenas, semanas o días, la que cuadre exacta).
                  // Antes se quedaba la duración vieja —«1 mes» con un rango de
                  // tres—. Como la ida y vuelta da la misma fecha
                  // (`duracionDesdeFechas`, con prueba), el efecto que recalcula
                  // «Hasta» no se come lo escrito.
                  const v = e.target.value
                  setFechaFin(v)
                  const d = duracionDesdeFechas(fechaInicio, v)
                  if (d) {
                    setDuracionUnidad(d.unidad)
                    setDuracionN(String(d.cantidad))
                  }
                }}
              />
            </Campo>
            <Campo label={t('propuestas.alta.comision')}><EntradaCifra className={inputCls} valor={comision} onCambio={setComision} decimales={2} minimo={0} /></Campo>
          </div>

          </>
        )}

        {/* Selección de sitios: dos vistas alternables (lista / mapa). `div` y no
            `label`: dentro hay botones, y un <label> que los envuelve dispara el
            primero al pulsar el texto. */}
        <Campo como="div" className="relative" label={t('propuestas.alta.sitios', { n: sel.size })} obligatorio falta={ob.falta('sitios')}>
          {/* Switch de vista, a la altura de la etiqueta como antes */}
          <div className="mb-2 flex justify-end fino:absolute fino:-top-1 fino:right-0 fino:mb-0">
            <div className="inline-flex overflow-hidden rounded-md border border-border-strong text-[11px]">
              <button
                type="button"
                onClick={() => { setVistaSitios('lista'); setZona(null) }}
                className={`inline-flex min-h-[44px] items-center gap-1 px-3 py-1 font-medium transition-colors fino:min-h-0 fino:px-2 ${
                  vistaSitios === 'lista' ? 'bg-accent text-white' : 'text-muted hover:bg-surface-2'
                }`}
              >
                <List className="h-3 w-3" /> {t('propuestas.alta.vista.lista')}
              </button>
              <button
                type="button"
                onClick={() => setVistaSitios('mapa')}
                className={`inline-flex min-h-[44px] items-center gap-1 border-l border-border-strong px-3 py-1 font-medium transition-colors fino:min-h-0 fino:px-2 ${
                  vistaSitios === 'mapa' ? 'bg-accent text-white' : 'text-muted hover:bg-surface-2'
                }`}
              >
                <MapIcon className="h-3 w-3" /> {t('propuestas.alta.vista.mapa')}
              </button>
            </div>
          </div>

          {vistaSitios === 'lista' ? (
            <div className="max-h-48 overflow-y-auto rounded-md border border-border">
              {(sitios ?? []).map((s) => {
                const digital =
                  s.tipoMedio === 'PANTALLA_DIGITAL' ||
                  s.esRotativo ||
                  s.exhibicion === 'digital' ||
                  s.exhibicion === 'rotativo'
                return (
                  <label key={s.id} className="flex cursor-pointer min-h-[44px] items-center justify-between gap-2 border-b border-border px-3 py-1.5 text-[12px] fino:min-h-0 last:border-0 hover:bg-surface-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <input type="checkbox" checked={sel.has(s.id)} onChange={() => toggle(s.id)} className="h-4 w-4 shrink-0 accent-[var(--accent)]" />
                      <span className="truncate text-ink">{s.nombre}</span>
                      {agregando && base!.items.some((i) => i.sitioId === s.id) && (
                        <span className="shrink-0 text-[10px] text-muted">{t('propuestas.alta.ya-en-propuesta')}</span>
                      )}
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium leading-none ${
                          digital
                            ? 'border-[color-mix(in_srgb,var(--accent)_25%,transparent)] bg-accent-soft text-accent-hover'
                            : 'border-border bg-surface-2 text-muted'
                        }`}
                      >
                        {digital ? <Monitor className="h-2.5 w-2.5" /> : <Square className="h-2.5 w-2.5" />}
                        {digital ? t('propuestas.comun.digital') : t('propuestas.comun.fija')}
                      </span>
                    </span>
                    <span className="demo-num shrink-0 text-muted">{sel.has(s.id) ? formatMonto(precioDe(s), idioma) : ''}</span>
                  </label>
                )
              })}
            </div>
          ) : (
            <>
              {/* Mapa: clic en un pin agrega/quita el sitio. Un ✓ en el nombre y
                  el aro azul marcan los ya elegidos. */}
              <div className="h-72 overflow-hidden rounded-md border border-border">
                <MapView
                  points={(sitios ?? [])
                    .filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng))
                    // Con una zona dibujada, solo se muestran las pantallas de dentro.
                    .filter((s) => !zona || puntoEnPoligono([s.lng, s.lat], zona))
                    .map((s) => ({
                      id: s.id,
                      lat: s.lat,
                      lng: s.lng,
                      tono: sel.has(s.id) ? 'azul' : pinTono(s),
                      label: `${sel.has(s.id) ? '✓ ' : ''}${s.nombre}`,
                    }))}
                  onSelect={toggle}
                  zoom={11}
                  permitirDibujo
                  onZonaChange={setZona}
                />
              </div>
              <p className="mt-1 text-[11px] text-muted">
                {interpolarNodos(t('propuestas.alta.mapa.ayuda'), {
                  dibujar: <b className="text-ink">{t('propuestas.alta.mapa.dibujar')}</b>,
                })}
              </p>
            </>
          )}
        </Campo>

        {/* Configuración por tiempo de cada sitio seleccionado */}
        {seleccionados.length > 0 && (
          <div>
            <span className="mb-1 block text-[12px] font-medium text-ink">{t('propuestas.alta.contratacion')}</span>
            {/* REJILLA-01 · el aviso va PEGADO al selector y solo cuando alguien
                ya eligió una franja: es el momento en que sirve. Puesto siempre,
                se convertiría en decorado y dejaría de leerse. */}
            {seleccionados.some((s) => cfgDe(s).franjaId) && (
              <div className="mb-2">
                <AvisoFranjaCMS compacto />
              </div>
            )}
            <div className="space-y-2 rounded-md border border-border p-2">
              {seleccionados.map((s) => {
                const c = cfgDe(s)
                const mods = modalidadesDe(s)
                const periodos = periodosEnRango(c.unidad, fechaInicio, fechaFin)
                const esManual = periodos === null // spot (CPS) / hora / cpm
                // Los spots/día (programación) solo aplican a pantallas DIGITALES;
                // las fijas no tienen spots.
                const digital =
                  s.tipoMedio === 'PANTALLA_DIGITAL' || s.esRotativo ||
                  s.exhibicion === 'digital' || s.exhibicion === 'rotativo'
                return (
                  <div key={s.id} className="flex flex-wrap items-center gap-2 border-b border-border pb-2 text-[12px] last:border-0 last:pb-0">
                    <span className="min-w-0 basis-full truncate font-medium text-ink sm:basis-0 sm:flex-1">{s.nombre}</span>
                    {c.vallaIds && (
                      <ListaVallasVenta
                        opciones={opcionesVallasDe(s)}
                        ocupadas={ocupadasDe(s)}
                        unidad={unidadVallasDe(s)}
                        porSpots={vallasPorSpots(s)}
                        elegidas={c.vallaIds}
                        alCambiar={(ids) => setCfgSitio(s.id, { vallaIds: ids })}
                        idioma={idioma}
                      />
                    )}
                    {/* VALLAS-VENTA · qué se vende de un sitio con vallas:
                        el sitio entero (lo de siempre) o vallas elegidas. */}
                    {opcionesVallasDe(s).length > 0 && (
                      <select
                        className="h-8 rounded border border-border-strong bg-surface px-2 text-[12px] text-ink"
                        value={c.vallaIds ? 'vallas' : 'sitio'}
                        aria-label={t('propuestas.alta.vallas.que', { sitio: s.nombre })}
                        // Las vallas se venden por mes y sin franja; un precio
                        // manual puesto para otra cosa no vale aquí.
                        onChange={(e) =>
                          setCfgSitio(
                            s.id,
                            e.target.value === 'vallas'
                              ? // En una digital se queda la unidad y la franja: se cotiza como la pantalla.
                                vallasPorSpots(s)
                                ? { vallaIds: [], tarifaManual: '' }
                                : { vallaIds: [], unidad: UNIDAD_VALLAS as Unidad, franjaId: '', tarifaManual: '', manual: false }
                              : { vallaIds: null, tarifaManual: '' },
                          )
                        }
                      >
                        <option value="sitio">{t('propuestas.alta.vallas.sitio-entero')}</option>
                        <option value="vallas">{t('propuestas.alta.vallas.elegir')}</option>
                      </select>
                    )}
                    {!c.vallaIds && ocupadasDe(s).size > 0 && (
                      <p className="order-last basis-full text-[11px] text-warning">
                        {t('propuestas.alta.vallas.sitio-ocupado', { campanas: [...new Set(ocupadasDe(s).values())].join(', ') })}
                      </p>
                    )}
                    {/* Unidad (de las modalidades publicadas del sitio) */}
                    <select
                      className="h-8 rounded border border-border-strong bg-surface px-2 text-[12px] text-ink"
                      value={c.vallaIds && !vallasPorSpots(s) ? unidadVallasDe(s) : c.unidad}
                      // Cambiar la unidad cambia la tarifa calculada: un precio
                      // manual puesto para «mensual» no vale para «spot».
                      onChange={(e) => setCfgSitio(s.id, { unidad: e.target.value as Unidad, tarifaManual: '' })}
                    >
                      {/* VALLAS-CATORCENA · un renglón de vallas se vende por
                          mes o por catorcena, cada una con su tarifa propia. */}
                      {(c.vallaIds && !vallasPorSpots(s) ? UNIDADES_VALLAS.map((u) => ({ unidad: u })) : mods).map((m) => (
                        <option key={m.unidad} value={m.unidad}>
                          {etiquetaUnidad(m.unidad, idioma)}
                        </option>
                      ))}
                    </select>
                    {/* REJILLA-01 · la FRANJA contratada. El selector SOLO se
                        pinta si el dueño capturó franjas: sin catálogo, vender
                        tiene exactamente la misma forma que antes de que esto
                        existiera (invariante 1). «Todo el día» es la opción por
                        omisión y no un hueco: es lo que se ha vendido siempre. */}
                    {franjas.length > 0 && (!c.vallaIds || vallasPorSpots(s)) && (
                      <select
                        className="h-8 rounded border border-border-strong bg-surface px-2 text-[12px] text-ink"
                        value={c.franjaId}
                        onChange={(e) => setCfgSitio(s.id, { franjaId: e.target.value, tarifaManual: '' })}
                        title={t('propuestas.alta.franja.titulo')}
                      >
                        <option value="">{t('propuestas.alta.franja.todo-el-dia')}</option>
                        {franjas.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.nombre} · {f.horaInicio}–{f.horaFin}
                          </option>
                        ))}
                      </select>
                    )}
                    {/* Cantidad: auto (periodos del rango), de la calculadora
                        (digital por spot) o manual (spot/hora/cpm) */}
                    {usaCalcDe(s) ? (
                      <span className="demo-num whitespace-nowrap text-muted" title={t('propuestas.alta.salidas.titulo')}>
                        {calcDe(s)?.ok
                          ? t(cantidadDe(s) === 1 ? 'propuestas.alta.salidas.uno' : 'propuestas.alta.salidas.otros', {
                              n: numeroEnIdioma(cantidadDe(s), idioma),
                            })
                          : t('propuestas.alta.salidas.otros', { n: '—' })}
                      </span>
                    ) : esManual ? (
                      // Entera y con coma de miles (2,500 millares). H1 (05/11):
                      // lo que no se entiende, o el campo vacío, se guarda COMO
                      // TAL y bloquea el botón (`errCifras`). Antes se quedaba
                      // la última cantidad buena, el campo la repintaba a
                      // media escritura y «1.500» acababa guardado como 100.
                      <CampoCifra
                        decimales={0}
                        mostrarError={false}
                        className="h-8 w-20 rounded border border-border-strong bg-surface px-2 text-[12px] text-ink"
                        valor={valorCampoCantidad(c)}
                        onCambio={(_crudo, lectura) => setCfgSitio(s.id, parcheCantidad(lectura))}
                        // El «1,000» va por hueco y no escrito en el diccionario:
                        // una cifra con separador de miles ahi la rechaza la
                        // GUARDIA 2 de `dinero.test.ts`.
                        title={
                          c.unidad === 'cpm'
                            ? t('propuestas.alta.cpm.titulo', { mil: numeroEnIdioma(1000, idioma) })
                            : t('propuestas.alta.cantidad.titulo', { unidad: unidadCorta(c.unidad, 2, idioma) })
                        }
                      />
                    ) : (
                      <span className="whitespace-nowrap text-muted" title={t('propuestas.alta.periodos.titulo')}>
                        {periodos} {unidadCorta(c.unidad, periodos, idioma)}
                      </span>
                    )}
                    {/* CPS-CPM · el CPM se captura en MILLARES. Se escribe a cuántos
                        impactos equivale para que nadie teclee 2,500,000 donde
                        van 2,500: cobraría mil veces de más. */}
                    {esManual && !usaCalcDe(s) && c.unidad === 'cpm' && (
                      <span className="demo-num whitespace-nowrap text-muted">
                        {t('propuestas.alta.cpm.equivale', { n: numeroEnIdioma(c.cantidadManual * 1000, idioma) })}
                      </span>
                    )}
                    {/* Programación: spots por día — solo pantallas digitales.
                        Con la calculadora sale de la misma cuenta. */}
                    {usaCalcDe(s) ? (
                      <span className="demo-num w-24 text-center text-[11px] text-muted" title={t('propuestas.alta.programacion.titulo')}>
                        {(() => {
                          const p = calcDe(s)
                          return p?.ok ? t('propuestas.alta.pases-dia', { n: numeroEnIdioma(p.spotsDia, idioma) }) : '—'
                        })()}
                      </span>
                    ) : digital ? (
                      <CampoCifra
                        decimales={0}
                        mostrarError={false}
                        placeholder={t('propuestas.alta.spots-dia.ejemplo')}
                        className="h-8 w-24 rounded border border-border-strong bg-surface px-2 text-[12px] text-ink"
                        valor={c.spotsPorDia}
                        onCambio={(crudo) => setCfgSitio(s.id, { spotsPorDia: crudo })}
                        title={t('propuestas.alta.spots-dia.titulo')}
                      />
                    ) : (
                      <span className="w-24 text-center text-[11px] text-muted" title={t('propuestas.alta.fija.titulo')}>
                        {t('propuestas.alta.fija.sin-spots')}
                      </span>
                    )}
                    {/* PRECIO-01 · la TARIFA por unidad. Calculada por el
                        sistema; solo un gerente o superior la puede cambiar.
                        Para el vendedor es un texto, no un campo: el servidor
                        rechazaría cualquier otro número que mandara. */}
                    {(() => {
                      const calc = tarifaBaseDe(s)
                      const manual = tarifaManualDe(c)
                      const ajustada = manual != null && Math.round(manual * 100) !== Math.round(calc.tarifa * 100)
                      return puedeAjustarTarifa ? (
                        <span className="flex items-center gap-1" title={t('propuestas.alta.tarifa.ayuda')}>
                          <span className="text-[11px] text-muted">{t('propuestas.alta.tarifa')}</span>
                          <CampoCifra
                            aria-label={t('propuestas.alta.tarifa.aria', { sitio: s.nombre })}
                            placeholder={calc.calculable ? String(calc.tarifa) : t('propuestas.alta.tarifa.sin')}
                            className={`h-8 w-24 rounded border bg-surface px-2 text-[12px] text-ink ${
                              ajustada ? 'border-[#f59e0b]' : 'border-border-strong'
                            }`}
                            valor={c.tarifaManual}
                            mostrarError={false}
                            onCambio={(crudo) => setCfgSitio(s.id, { tarifaManual: crudo })}
                          />
                          {ajustada && (
                            <span className="text-[10px] font-medium text-[#9a6700]">
                              {t('propuestas.alta.tarifa.calculada', { monto: calc.calculable ? formatMonto(calc.tarifa, idioma) : '—' })}
                            </span>
                          )}
                        </span>
                      ) : (
                        <span
                          className="whitespace-nowrap text-[11px] text-muted"
                          title={t('propuestas.alta.tarifa.sistema')}
                        >
                          {calc.calculable
                            ? t('propuestas.alta.tarifa.monto', { monto: formatMonto(calc.tarifa, idioma) })
                            : t('propuestas.alta.tarifa.pide-gerente')}
                        </span>
                      )
                    })()}
                    <span className="demo-num w-24 text-right font-medium text-ink">{formatMonto(precioDe(s), idioma)}</span>

                    {/* ADR 0042 · la CALCULADORA DE SPOTS. Solo en pantalla
                        digital vendida por spot. Da la CANTIDAD y, desde el ADR
                        0043, también el PRECIO por spot (tarifa mensual ÷
                        spots del loop), como la calculadora HTML. */}
                    {conLoop(s) && c.unidad === 'spot' && (
                      <CalculadoraSpotsLinea
                        sitio={s}
                        cfg={c}
                        franja={franjaDe(c)}
                        duracionSeg={duracionSpotSeg(s.duracionSpotSeg, config?.spotSeg)}
                        resultado={calcDe(s)}
                        dias={diasInclusivos(fechaInicio, fechaFin)}
                        conFechas={!!fechaInicio && !!fechaFin}
                        tarifaMensual={tarifaMensualDeSitio({ sitio: s, franjaId: c.franjaId || null, temporadas, fechaInicio })}
                        tarifaSpot={tarifaBaseDe(s)}
                        prima={primaDe(s)}
                        puedePrima={puedeAjustarTarifa}
                        cambiar={(patch) => setCfgSitio(s.id, patch)}
                      />
                    )}

                    {/* Renta al propietario (el COSTO). Solo se pide para las
                        pantallas que aún no tienen contrato: si ya lo tienen, el
                        importe pactado manda y preguntarlo aquí invitaría a
                        contradecirlo. Capturarla hace que el contrato nazca
                        completo con la campaña (ADR 0001); si se deja vacía,
                        nace como pendiente igual que hasta ahora. */}
                    {tieneContrato(s) && (() => {
                      // La renta ya está pactada: se muestra para que el
                      // comercial vea el costo, pero no se pide ni se toca.
                      const cv = contratoVigenteDe(s)!
                      const mes = Math.round((cv.montoRenta ?? 0) * factorMensual(cv.periodicidad))
                      return (
                        <div className="flex w-full flex-wrap items-center gap-x-2 gap-y-1 rounded bg-surface-2 px-2 py-1.5 text-[11px] text-muted">
                          <span className="font-medium">{t('propuestas.alta.renta.titulo')}</span>
                          <span className="whitespace-nowrap text-ink">
                            {/* Ola 5: en ingles, la etiqueta traducida; en español, el dato crudo de siempre. */}
                            {formatMonto(cv.montoRenta ?? 0, idioma)}{' '}
                            {idioma === 'es'
                              ? String(cv.periodicidad ?? '').toLowerCase()
                              : periodicidadLabel(cv.periodicidad, '', idioma).toLowerCase()}
                          </span>
                          {/* Solo el importe va sin partir: la frase entera sin partir se salia de la caja a 360 px. */}
                          <span className="ml-auto">
                            {interpolarNodos(t('propuestas.alta.renta.pactada'), {
                              predio: cv.predioId ? t('propuestas.alta.renta.pactada.predio') : '',
                              costo: <span className="whitespace-nowrap">{formatMonto(mes, idioma)}</span>,
                            })}
                          </span>
                        </div>
                      )
                    })()}
                    {/* v0.12.3 · una pantalla PROPIA no tiene renta que pedir. */}
                    {s.propio && (
                      <div className="flex w-full flex-wrap items-center gap-x-2 gap-y-1 rounded bg-surface-2 px-2 py-1.5 text-[11px] text-muted">
                        <span className="font-medium">{t('propuestas.alta.propia')}</span>
                        <span className="ml-auto">{t('propuestas.alta.propia.texto')}</span>
                      </div>
                    )}
                    {!s.propio && !tieneContrato(s) && (
                      <div className="flex w-full flex-wrap items-center gap-2 rounded bg-surface-2 px-2 py-1.5">
                        <span className="text-[11px] font-medium text-muted">{t('propuestas.alta.renta.titulo')}</span>
                        <select
                          className="h-8 min-w-[9rem] rounded border border-border-strong bg-surface px-2 text-[12px] text-ink"
                          value={c.rentaArrendadorId}
                          onChange={(e) => setCfgSitio(s.id, { rentaArrendadorId: e.target.value })}
                          title={t('propuestas.alta.renta.a-quien')}
                        >
                          <option value="">{t('propuestas.alta.renta.arrendador')}</option>
                          {(arrendadores ?? []).map((a) => (
                            <option key={a.id} value={a.id}>{a.nombre}</option>
                          ))}
                        </select>
                        <CampoCifra
                          placeholder={t('propuestas.alta.renta.importe')}
                          className="h-8 w-28 rounded border border-border-strong bg-surface px-2 text-[12px] text-ink"
                          valor={c.rentaMonto}
                          mostrarError={false}
                          onCambio={(crudo) => setCfgSitio(s.id, { rentaMonto: crudo })}
                        />
                        <select
                          className="h-8 rounded border border-border-strong bg-surface px-2 text-[12px] text-ink"
                          value={c.rentaPeriodicidad}
                          onChange={(e) => setCfgSitio(s.id, { rentaPeriodicidad: e.target.value })}
                          title={t('propuestas.alta.renta.cada-cuando')}
                        >
                          {PERIODICIDADES_RENTA.map((x) => (
                            <option key={x.value} value={x.value}>{periodicidadLabel(x.value, '—', idioma)}</option>
                          ))}
                        </select>
                        {/* El aviso iba en gris al final de la fila y pasaba
                            desapercibido: se han creado propuestas con importe
                            pero sin propietario, que dejan el contrato pendiente
                            sin que nadie se entere. Ahora los avisos van en
                            ámbar y ocupan su propia línea. */}
                        <span className="w-full text-[11px]">
                          {rentaSospechosa(s) ? (
                            <span className="font-medium text-warning">
                              {t('propuestas.alta.renta.sospechosa', {
                                renta: formatMonto(Number(c.rentaMonto), idioma),
                                precio: formatMonto(precioDe(s), idioma),
                              })}
                            </span>
                          ) : rentaIncompleta(s) ? (
                            <span className="font-medium text-warning">
                              {!c.rentaArrendadorId
                                ? t('propuestas.alta.renta.falta-propietario')
                                : t('propuestas.alta.renta.falta-importe')}
                            </span>
                          ) : Number(c.rentaMonto) > 0 ? (
                            <span className="text-muted">
                              {t('propuestas.alta.renta.completo', { costo: formatMonto(rentaMensualDe(s), idioma) })}
                            </span>
                          ) : (
                            <span className="text-muted">
                              {t('propuestas.alta.renta.opcional')}
                            </span>
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            {!fechaInicio || !fechaFin ? (
              <p className="mt-1 text-[11px] text-muted">{t('propuestas.alta.elige-fechas')}</p>
            ) : null}
          </div>
        )}

        {/* PROP-MARCA (20/11) · la competencia de marcas de Vallas, con la
            marca (o el cliente), las fechas y los sitios elegidos. Al agregar
            sitios cuentan también los que la propuesta ya tiene. Solo avisa:
            no deshabilita «Crear». */}
        <AvisoCompetenciaPropuesta
          marca={agregando ? (base!.marca ?? null) : marca}
          clienteId={agregando ? base!.clienteId : clienteId || null}
          fechaInicio={fechaInicio}
          fechaFin={fechaFin}
          sitioIds={agregando ? [...new Set([...base!.items.map((i) => i.sitioId), ...sel])] : [...sel]}
        />

        {/* «Dibujar plano» (dueño, 20/11 noche) · las vallas de los sitios
            elegidos en este momento (al agregar, también los que la propuesta
            ya tiene), en las fechas elegidas. Solo con `inventario.ver`. */}
        <DibujarPlanoPropuesta
          sitioIds={agregando ? [...new Set([...base!.items.map((i) => i.sitioId), ...sel])] : [...sel]}
          desde={fechaInicio}
          hasta={fechaFin}
        />

        {/* Resumen del divisor en vivo */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-1 rounded-md border border-border bg-surface-2 p-3 text-[12px] sm:grid-cols-4">
          <Dato label={t('propuestas.comun.bruto')} valor={formatMonto(bruto, idioma)} />
          <Dato label={t('propuestas.alta.divisor', { pct: comision || 0 })} valor={`× ${cifraEnEtiqueta(divisor, idioma, 2)}`} />
          <Dato label={t('propuestas.comun.neto')} valor={formatMonto(neto, idioma)} />
          <Dato label={t('propuestas.comun.iva', { pct: ivaPctSel })} valor={formatMonto(iva, idioma)} />
        </div>
      </div>
    </Modal>
  )
}

// ¿El punto [lng,lat] cae dentro del polígono (lista de [lng,lat])? Algoritmo de
// ray-casting clásico; el polígono no necesita venir "cerrado".
function puntoEnPoligono(p: [number, number], poly: [number, number][]): boolean {
  const [x, y] = p
  let dentro = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    const cruza = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
    if (cruza) dentro = !dentro
  }
  return dentro
}

// ADR 0042 · lo que una línea arranca teniendo de la calculadora. APAGADA desde
// el 2026-10-01 por decisión del dueño: el porqué vive junto a la constante, en
// `lib/calculadora-spots.ts`, que es donde lo vigila su prueba.
const CALC_POR_OMISION = { ...CALCULADORA_POR_OMISION }

// Italiano (lote L2, 2026-11-03): con el idioma. En es y en sigue siendo el
// `es-MX` de siempre (escribe las cifras igual que `en-US`); en italiano, la
// tabla de `formato-idioma.ts` («3.240», «1,5»).
const fmtNum = (n: number, dec = 2, idioma: Idioma = 'es') =>
  idioma === 'es' || idioma === 'en'
    ? n.toLocaleString('es-MX', { maximumFractionDigits: dec })
    : numeroEnIdioma(n, idioma, { maximumFractionDigits: dec })

type CfgCalculadora = { manual: boolean; espacios: string; horasDia: string; roadblock: boolean; prima: string }

/**
 * ADR 0042 · la calculadora de una línea. Es solo PRESENTACIÓN: la cuenta llega
 * hecha en `resultado` (`previsualizarCalculadora`), y el servidor la repite.
 */
function CalculadoraSpotsLinea({
  sitio,
  cfg,
  franja,
  duracionSeg,
  resultado,
  dias,
  conFechas,
  tarifaMensual,
  tarifaSpot,
  prima,
  puedePrima,
  cambiar,
}: {
  sitio: any
  cfg: CfgCalculadora
  franja: FranjaUI | null
  duracionSeg: number
  resultado: ReturnType<typeof previsualizarCalculadora> | null
  dias: number
  conFechas: boolean
  /** La tarifa mensual con la que se cuenta (`tarifaMensualDeSitio`). */
  tarifaMensual: number
  /** La tarifa base por spot, sin prima (`tarifaBaseCalculadora`). */
  tarifaSpot: { tarifa: number; calculable: boolean }
  prima: number
  puedePrima: boolean
  cambiar: (patch: Partial<CfgCalculadora>) => void
}) {
  const { t, idioma } = useIdioma()
  const total = Number(sitio.totalSpots ?? 0)
  const libres = sitio.spotsDisponibles
  const horasMax = horasPorOmision({ franja, horario: sitio.horario })
  const horario = horasDeHorario(sitio.horario)
  // ADR 0043 · el desglose de la calculadora HTML. Solo enseña: las cifras que
  // cuentan ya vienen hechas en `resultado` y `tarifaSpot`, y el servidor las
  // repite con las mismas funciones.
  const horasMes = horario.horas * DIAS_DEL_MES
  const ingresoHora = resultado?.ok && horasMes > 0 ? (tarifaMensual * resultado.loop) / horasMes : null
  const spotsHoraRB = Math.floor(SEGUNDOS_POR_HORA / duracionSeg)
  const inputCls =
    'h-7 w-16 rounded border border-border-strong bg-surface px-1.5 text-[12px] text-ink disabled:opacity-50'
  return (
    <div className="w-full rounded bg-surface-2 px-2 py-1.5 text-[11px] text-muted">
      <label className="inline-flex items-center gap-1.5 font-medium text-ink">
        <input type="checkbox" checked={!cfg.manual} onChange={(e) => cambiar({ manual: !e.target.checked })} />
        {t('propuestas.calc.titulo')}
      </label>
      {cfg.manual ? (
        <span className="ml-2">{t('propuestas.calc.apagada')}</span>
      ) : (
        <>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1" title={t('propuestas.calc.espacios.titulo')}>
              {t('propuestas.calc.espacios')}
              <EntradaCifra
                type="number"
                min={1}
                max={total || undefined}
                step={1}
                aria-label={t('propuestas.calc.espacios.aria', { sitio: sitio.nombre })}
                className={inputCls}
                valor={cfg.roadblock ? String(total) : cfg.espacios}
                disabled={cfg.roadblock}
                onCambio={(crudo) => cambiar({ espacios: crudo })}
                decimales={0}
                minimo={1}
              />
              <span className="demo-num">
                {t('propuestas.calc.de-total', {
                  total: total || '—',
                  libres: libres != null ? t('propuestas.calc.libres', { n: libres }) : t('propuestas.calc.libres-sin-dato'),
                })}
              </span>
            </label>
            <label
              className="inline-flex items-center gap-1"
              title={
                franja
                  ? t('propuestas.calc.horas.franja', { franja: franja.nombre })
                  : t('propuestas.calc.horas.horario')
              }
            >
              {t('propuestas.calc.horas')}
              <EntradaCifra
                type="number"
                min={0.25}
                max={horasMax}
                step={0.25}
                aria-label={t('propuestas.calc.horas.aria', { sitio: sitio.nombre })}
                placeholder={fmtNum(horasMax, 2, idioma)}
                className={inputCls}
                valor={cfg.horasDia}
                onCambio={(crudo) => cambiar({ horasDia: crudo })}
                decimales={2}
                minimo={0}
              />
            </label>
            <label
              className="inline-flex items-center gap-1"
              title={t('propuestas.calc.roadblock.titulo')}
            >
              <input
                type="checkbox"
                checked={cfg.roadblock}
                onChange={(e) => cambiar({ roadblock: e.target.checked })}
              />
              Roadblock
            </label>
            <label
              className="inline-flex items-center gap-1"
              title={
                puedePrima
                  ? t('propuestas.calc.prima.puede')
                  : t('propuestas.calc.prima.no-puede')
              }
            >
              {t('propuestas.calc.prima')}
              <EntradaCifra
                type="number"
                min={0}
                max={100}
                step={0.5}
                aria-label={t('propuestas.calc.prima.aria', { sitio: sitio.nombre })}
                placeholder="0"
                className={inputCls}
                valor={puedePrima ? cfg.prima : ''}
                disabled={!cfg.roadblock || !puedePrima}
                onCambio={(crudo) => cambiar({ prima: crudo })}
                decimales={2}
                minimo={0}
                maximo={100}
              />
            </label>
          </div>
          {resultado?.ok ? (
            <>
              <div className="demo-num mt-1">
                {t('propuestas.calc.loop', {
                  n: resultado.loop,
                  anunciantes: plural(resultado.loop, t('propuestas.calc.anunciante'), t('propuestas.calc.anunciantes')),
                })}
                {!resultado.roadblock &&
                  resultado.loop < total &&
                  t('propuestas.calc.loop.hoy', { n: resultado.loop - resultado.espaciosComprados })}
                {' · '}
                {Math.floor((resultado.loop * duracionSeg) / 60)}:
                {String((resultado.loop * duracionSeg) % 60).padStart(2, '0')} min
              </div>
              <div className="demo-num text-ink">
                {resultado.roadblock
                  ? t('propuestas.calc.spots-hora', { n: numeroEnIdioma(spotsHoraRB, idioma) })
                  : t('propuestas.calc.rotaciones', { n: fmtNum(resultado.rotacionesHora, 2, idioma) })}{' '}
                {t('propuestas.calc.spots-dia', {
                  spots: fmtNum(resultado.spotsDiaExactos, 2, idioma),
                  dias,
                  unidad: plural(dias, t('propuestas.calc.dia'), t('propuestas.calc.dias')),
                })}{' '}
                <b>{numeroEnIdioma(resultado.cantidad, idioma)}{t('propuestas.calc.spots-sufijo')}</b>
              </div>
              {tarifaSpot.calculable && (
                <div className="demo-num">
                  {resultado.roadblock && ingresoHora != null ? (
                    <>
                      {interpolarNodos(t('propuestas.calc.rb.hora'), {
                        tarifa: formatMonto(tarifaMensual, idioma),
                        loop: resultado.loop,
                        horas: fmtNum(horasMes, 2, idioma),
                        ingreso: formatMonto(ingresoHora, idioma),
                        prima:
                          prima > 0
                            ? t('propuestas.calc.rb.prima', {
                                pct: fmtNum(prima, 2, idioma),
                                monto: formatMonto(ingresoHora * (1 + prima / 100), idioma),
                              })
                            : '',
                        spots: formatNumero(spotsHoraRB, 0, idioma),
                        precio: (
                          <b className="text-ink">
                            {t('propuestas.calc.por-spot', {
                              monto: formatMonto(prima > 0 ? tarifaConPrima(tarifaSpot.tarifa, prima) : tarifaSpot.tarifa, idioma),
                            })}
                          </b>
                        ),
                      })}
                    </>
                  ) : (
                    <>
                      {interpolarNodos(t('propuestas.calc.mensual'), {
                        tarifa: formatMonto(tarifaMensual, idioma),
                        spots: fmtNum(rotacionesPorHora(resultado.loop, duracionSeg) * horario.horas * DIAS_DEL_MES, 0, idioma),
                        precio: (
                          <b className="text-ink">{t('propuestas.calc.por-spot', { monto: formatMonto(tarifaSpot.tarifa, idioma) })}</b>
                        ),
                      })}
                    </>
                  )}
                </div>
              )}
            </>
          ) : resultado && conFechas ? (
            <div className="mt-1 text-error">{resultado.motivo}</div>
          ) : !conFechas ? (
            <div className="mt-1">{t('propuestas.calc.pon-fechas')}</div>
          ) : null}
          {!franja && !horario.reconocido && (
            <div className="mt-0.5 text-[#9a6700]">
              {t('propuestas.calc.horario-ilegible', { horario: sitio.horario || t('propuestas.calc.horario-vacio') })}
            </div>
          )}
          {!tarifaSpot.calculable && (
            <div className="mt-0.5 text-[#9a6700]">
              {t('propuestas.calc.sin-tarifa')}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function Dato({ label, valor }: { label: string; valor: string }) {
  return (
    <div>
      <div className="text-[11px] text-muted">{label}</div>
      <div className="demo-num text-[13px] text-ink">{valor}</div>
    </div>
  )
}

// Tira de funnel comercial: enviadas → aprobadas → perdidas.
// Desde el 26/10 es una franja secundaria DENTRO de la lista y no una tarjeta:
// el pipeline, lo ganado y la tasa de cierre subieron a las `KPICard` (desde el
// 18/11, en la pestaña Resumen), y aquí queda solo el embudo en barras.
function FunnelStrip({ f }: { f: FunnelPropuestas }) {
  const t = useTexto()
  // Ancho relativo del embudo (enviadas alguna vez = base).
  const base = Math.max(1, f.enviadas + f.aprobadas + f.rechazadas)
  const barra = (n: number, cls: string) => (
    <div className="h-1.5 rounded-full bg-surface">
      <div className={`h-1.5 rounded-full ${cls}`} style={{ width: `${Math.round((n / base) * 100)}%` }} />
    </div>
  )
  return (
    <div className="mb-3 rounded-md border border-border bg-surface-2 px-4 py-2 text-[12px]">
      <div className="mb-1 font-medium text-ink">{t('propuestas.embudo.titulo')}</div>
      <div className="grid gap-x-6 gap-y-1 sm:grid-cols-3">
        <FunnelRow label={t('propuestas.embudo.enviadas')} n={f.enviadas + f.aprobadas + f.rechazadas} bar={barra(f.enviadas + f.aprobadas + f.rechazadas, 'bg-info')} />
        <FunnelRow label={t('propuestas.embudo.aprobadas')} n={f.aprobadas} bar={barra(f.aprobadas, 'bg-success')} />
        <FunnelRow label={t('propuestas.embudo.perdidas')} n={f.rechazadas} bar={barra(f.rechazadas, 'bg-error')} />
      </div>
    </div>
  )
}

function FunnelRow({ label, n, bar }: { label: string; n: number; bar: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 shrink-0 text-[12px] text-muted">{label}</span>
      <span className="flex-1">{bar}</span>
      <span className="demo-num w-8 shrink-0 text-right text-[12px] font-medium text-ink">{n}</span>
    </div>
  )
}

/**
 * VALLAS-VENTA (dueño, 26/11) · las vallas que se pueden vender de un sitio,
 * en el orden de la pared: un grupo de una sola imagen es UNA casilla con su
 * precio único; cada valla suelta, la suya con su tarifa. Va en su propio
 * renglón (`basis-full`) dentro de la fila del sitio.
 */
function ListaVallasVenta({
  opciones,
  ocupadas,
  unidad,
  porSpots = false,
  elegidas,
  alCambiar,
  idioma,
}: {
  opciones: ReturnType<typeof opcionesDeVenta>
  /** Fase 4 · valla → campaña que ya la ocupa en esas fechas. */
  ocupadas: Map<string, string>
  /** VALLAS-CATORCENA · los precios que se enseñan son de esta unidad. */
  unidad: 'mensual' | 'catorcenal'
  /** VALLAS-DIGITALES · en una digital el precio es la parte de la pantalla: se dice así. */
  porSpots?: boolean
  elegidas: string[]
  alCambiar: (ids: string[]) => void
  idioma: Idioma
}) {
  const { t } = useIdioma()
  const set = new Set(elegidas)
  const idsDe = (o: (typeof opciones)[number]) => (o.tipo === 'grupo' ? o.vallaIds : [o.vallaId])
  return (
    <fieldset className="order-last basis-full rounded border border-border bg-surface-2 p-2">
      <legend className="float-left mb-1 w-full px-1 text-[11px] text-muted">
        {t(porSpots ? 'propuestas.alta.vallas.cuales-spots' : unidad === 'catorcenal' ? 'propuestas.alta.vallas.cuales-catorcena' : 'propuestas.alta.vallas.cuales')}
      </legend>
      <div className="clear-left flex flex-wrap gap-x-4 gap-y-1">
        {opciones.map((o) => {
          const ids = idsDe(o)
          const marcada = ids.every((id) => set.has(id))
          // Fase 4 · ocupada por otra campaña: no se ofrece. Si ya estaba
          // marcada (cambiaron las fechas), se deja desmarcar y se avisa.
          const ocupa = ids.map((id) => ocupadas.get(id)).find(Boolean)
          return (
            <label key={ids.join('+')} className={`inline-flex min-h-[44px] items-center gap-1.5 text-[12px] fino:min-h-0 ${ocupa ? (marcada ? 'text-danger' : 'text-muted') : 'text-ink'}`}>
              <input
                type="checkbox"
                checked={marcada}
                disabled={!!ocupa && !marcada}
                onChange={(e) => {
                  const resto = elegidas.filter((id) => !ids.includes(id))
                  alCambiar(e.target.checked ? [...resto, ...ids] : resto)
                }}
              />
              <span className="demo-num">{o.numero}</span>
              {o.tipo === 'grupo' && <span className="text-muted">{t('propuestas.alta.vallas.grupo', { n: o.vallaIds.length })}</span>}
              {!porSpots && <span className="demo-num text-muted">
                {o.tarifa != null
                  ? t(unidad === 'catorcenal' ? 'propuestas.alta.vallas.por-catorcena' : 'propuestas.alta.vallas.al-mes', { monto: formatMonto(o.tarifa, idioma) })
                  : t('propuestas.alta.vallas.sin-tarifa')}
              </span>}
              {ocupa && <span>{t('propuestas.alta.vallas.ocupada', { campana: ocupa })}</span>}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
