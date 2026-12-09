'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ExternalLink, Camera, Printer, ClipboardList, Cpu, MonitorPlay, ChevronDown, Check, CalendarClock, Bell } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/demo/ui/Card'
import { CardColapsable } from '@/components/demo/ui/CardColapsable'
import { CLAVE_PLEGADAS, leerPlegadas, conPlegada } from '@/lib/secciones-plegadas'
import { Breadcrumbs, type Crumb } from '@/components/demo/ui/Breadcrumbs'
import { withTrail, trailFromLocation } from '@/lib/nav-trail'
import { resumenReserva, etiquetaFrecuencia } from '@/lib/periodos'
import { PipelineView } from '@/components/demo/campanas/PipelineView'
import { CampanasNav } from '@/components/demo/campanas/CampanasNav'
import { CandadoPanel } from '@/components/demo/campanas/CandadoPanel'
import { DatosFacturacion } from '@/components/demo/campanas/DatosFacturacion'
import { CambiosDeArteCampana } from '@/components/demo/campanas/CambiosDeArteCampana'
import { ExtensionesCampana } from '@/components/demo/campanas/ExtensionesCampana'
import { ValidacionPanel } from '@/components/demo/campanas/ValidacionPanel'
import { OrigenCreativoBadge } from '@/components/operaciones/PendientesCreativo'
import { EvidenciaGaleria } from '@/components/demo/campanas/EvidenciaGaleria'
import { DescargarAlbum } from '@/components/demo/campanas/DescargarAlbum'
import { PlaylogsPanel } from '@/components/demo/campanas/PlaylogsPanel'
import { AgregarCreativo } from '@/components/demo/campanas/AgregarCreativo'
import { EnviosClienteCampana } from '@/components/demo/campanas/EnviosClienteCampana'
import { ActualizarCampana } from '@/components/demo/campanas/ActualizarCampana'
import { CambiosProgramadosCampana } from '@/components/demo/campanas/CambiosProgramadosCampana'
import { FranjaProgramadaCampana } from '@/components/demo/campanas/FranjaProgramadaCampana'
import { ImagenesPorValla } from '@/components/vallas/ImagenesPorValla'
import { BonificacionesDeCampana } from '@/components/demo/propuestas/LigaBonificacion'
import { ResumenCampana } from '@/components/demo/campanas/ResumenCampana'
import { ListaImpresionCampana, ListaOTCampana } from '@/components/demo/campanas/ListasCampana'
import { CLAVE_ESTADO_CAMPANA, CLAVE_RESERVA, CLAVE_CREATIVIDAD } from '@/components/demo/campanas/etiquetas'
import { useIdioma, useTexto } from '@/lib/i18n/contexto'
import { formatNumero } from '@/lib/formato-numero'
import {
  StatusBadge,
  CAMPANA_TONO,
  RESERVA_TONO,
  CREATIVIDAD_TONO,
} from '@/components/demo/StatusBadge'
import {
  useCampana,
  useClientes,
  useReservas,
  useSitios,
  useCreatividades,
  useOrdenesImpresion,
  useOrdenesTrabajo,
  useEvidencias,
  useMargenCampana,
  useOrdenesCompra,
  useReporteCampana,
  candadoFacturacion,
  formatMonto,
  formatFecha,
} from '@/lib/data/client'

export default function CampanaDetallePage({ params }: { params: { id: string } }) {
  const id = params.id
  const { t, idioma } = useIdioma()
  const c = useCampana(id)
  const clientes = useClientes()
  const reservas = useReservas()
  const sitios = useSitios()
  const creatividades = useCreatividades()
  const ois = useOrdenesImpresion()
  const ots = useOrdenesTrabajo()
  const evidencias = useEvidencias()
  const margen = useMargenCampana(id)
  const ordenesCompra = useOrdenesCompra()
  const reporte = useReporteCampana(id)

  // Rastro de cómo se llegó a esta campaña (param `from`); por defecto, Campañas.
  const [trail, setTrail] = useState<Crumb[]>([])
  useEffect(() => {
    // `rastro` y no `t`: `t` es ahora la funcion de traduccion.
    const rastro = trailFromLocation()
    setTrail(rastro.length ? rastro : [{ label: t('campanas.lista.titulo'), href: '/campanas' }])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const volver = trail.length ? trail[trail.length - 1] : { label: t('campanas.lista.titulo'), href: '/campanas' }
  // Rastro a propagar hacia las OT de esta campaña (incluye la campaña actual).
  const trailHaciaOT: Crumb[] = [...trail, { label: c && 'nombre' in c ? c.nombre : t('campanas.comun.campana'), href: `/campanas/${id}` }]

  if (c === undefined) {
    return <div className="w-full h-64 animate-pulse rounded-md bg-surface-2" />
  }
  if (c === null) {
    return (
      <div className="w-full">
        <p className="text-[13px] text-muted">{t('campanas.ficha.no-encontrada')}</p>
        <Link href="/campanas" className="mt-2 inline-flex items-center gap-1 text-[13px] text-info">
          <ArrowLeft className="h-3.5 w-3.5" /> {t('campanas.ficha.volver')}
        </Link>
      </div>
    )
  }

  const misReservas = (reservas ?? []).filter((r) => r.campanaId === id)
  const misSitios = misReservas
    .map((r) => ({ reserva: r, sitio: (sitios ?? []).find((s) => s.id === r.sitioId) }))
    .filter((x) => x.sitio)
  // Pantallas de la campaña con IA / Computer Vision (AdMobilize) activada.
  const sitiosIA = misSitios.map((x) => x.sitio!).filter((s) => s.computerVision)
  // Orden de compra del cliente (ODC) de esta campaña, si ya se registró.
  const odc = (ordenesCompra ?? []).find((o) => o.campanaId === id)
  const misCreas = (creatividades ?? []).filter((x) => x.campanaId === id)
  const misOis = (ois ?? []).filter((x) => x.campanaId === id)
  const misOts = (ots ?? []).filter((x) => x.campanaId === id)
  const misEvid = (evidencias ?? []).filter((e) => misOts.some((o) => o.id === e.otId))

  // ─── Estado de cada sección: se abren las PENDIENTES y se minimizan las que ya
  //     están completas o que no aplican al tipo de campaña. (clientes se lee
  //     arriba, junto con los demás hooks, para no romper el orden de hooks.) ──
  const tieneDigital = c.tipoCampana === 'DOOH' || c.tipoCampana === 'HIBRIDA'
  const tieneFija = c.tipoCampana === 'OOH' || c.tipoCampana === 'HIBRIDA'
  // El candado va POR SEGMENTO (derive.ts `candadoDeSegmentos`), no es el AND de
  // las tres evidencias: una DOOH no tiene segmento físico, así que exigirle
  // `fotosComprobatorias` la dejaba en "Pendiente" para siempre aunque el gate
  // real del servidor (finanzas-repo) sí la dejara facturar. Se llama a la regla
  // única en vez de reimplementarla aquí.
  const candadoHecho = candadoFacturacion(c)
  const creativosHecho = misCreas.length > 0 && misCreas.every((cr) => cr.estatusValidacion === 'VALIDADA')
  const otsPendientes = misOts.length === 0 || misOts.some((o) => !['COMPLETADA', 'CANCELADA', 'RECHAZADA'].includes(o.estatus))
  const cliFiscal = (clientes ?? []).find((x) => x.id === c.clienteId)
  const fiscalHecho = !!cliFiscal?.rfc && !!cliFiscal?.razonSocial

  return (
    <div className="w-full">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        {/* Menú lateral: saltar a las demás campañas sin volver al listado */}
        <CampanasNav activeId={id} />

        <div className="min-w-0 flex-1 space-y-4">
      {/* Migas: de dónde vengo y cómo llegué a esta campaña */}
      {/* En escritorio solo las migas: el «← Campañas» repetía la primera. El
          enlace de volver queda para el teléfono, donde las migas se cortan. */}
      <div className="flex flex-wrap items-center gap-2">
        {volver.href && (
          <Link href={volver.href} className="inline-flex items-center gap-1 text-[13px] font-medium text-info hover:underline sm:hidden">
            <ArrowLeft className="h-3.5 w-3.5" /> {volver.label}
          </Link>
        )}
        <span className="hidden sm:contents"><Breadcrumbs items={[...trail, { label: c.nombre }]} /></span>
      </div>

      {/* Encabezado */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl text-ink">{c.nombre}</h1>
          <p className="demo-num mt-1 text-[12px] text-muted">
            {[c.folio, c.marca, `${formatFecha(c.fechaInicio, idioma)}–${formatFecha(c.fechaFin, idioma)}`].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge tono={CAMPANA_TONO[c.estadoComercial]}>
            {t(CLAVE_ESTADO_CAMPANA[c.estadoComercial])}
          </StatusBadge>
          {c.portalActivo && c.portalToken && (
            <Link
              href={`/portal/${c.portalToken}`}
              target="_blank"
              className="inline-flex items-center gap-1 rounded border border-border-strong px-2.5 py-1 text-[12px] font-medium text-info hover:bg-surface-2 min-h-[44px] fino:min-h-0"
            >
              {t('campanas.ficha.portal')} <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
      <ResumenCampana campanaId={id} />

      {/* Aviso: pantallas con IA / medición de audiencia */}
      {sitiosIA.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-md border border-[color-mix(in_srgb,var(--accent)_20%,transparent)] bg-[color-mix(in_srgb,var(--accent)_4%,transparent)] p-3">
          <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-info" />
          <div className="text-[12px]">
            <div className="text-[13px] font-medium text-ink">
              {t(sitiosIA.length === 1 ? 'campanas.ficha.ia.uno' : 'campanas.ficha.ia.otros', { n: sitiosIA.length })}
            </div>
            <div className="mt-0.5 text-muted">
              {sitiosIA
                .map((s) => s.nombre + (s.admobilizeId ? ` (${s.admobilizeId})` : ''))
                .join(' · ')}
            </div>
          </div>
        </div>
      )}

      {/* Creativos — LO PRIMERO de la ficha (pedido del dueño, 22/10): verlos y
          subirlos aquí mismo en cuanto la campaña existe, y en cualquier
          momento, aunque ya se haya cerrado. Por eso NO es una `Seccion`: esas
          se pliegan y se bajan al estar completas, y una campaña con todos sus
          creativos aprobados los escondía al fondo y plegados. Aquí no se
          pliega ni cambia de sitio. */}
      <section
        aria-labelledby={`creativos-${id}`}
        className="rounded-md border border-border bg-surface p-4"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id={`creativos-${id}`} className="m-0 flex items-center gap-2 text-[15px] font-semibold text-ink">
            {t('campanas.ficha.creativos')}
            <StatusBadge tono={creativosHecho ? 'verde' : !tieneDigital && misCreas.length === 0 ? 'neutro' : 'ambar'}>
              {misCreas.length === 0
                ? t('campanas.ficha.creativos.sin')
                : creativosHecho
                  ? t('campanas.ficha.creativos.todos')
                  : t('campanas.ficha.creativos.por-aprobar')}
            </StatusBadge>
          </h2>
          <div className="flex flex-wrap items-center justify-end gap-3">
            {/* 18/11 · cambiar creativos de una campaña ya publicada en un paso
                (solo aparece con la publicación aprobada; ver el componente). */}
            <ActualizarCampana campanaId={id} />
            <Link
              href={withTrail('/creativos', trail)}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-info hover:underline min-h-[44px] fino:min-h-0"
            >
              {t('campanas.ficha.creativos.gestionar')} <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
        <div className="space-y-3">
          {misCreas.length > 0 ? (
            <ul className="m-0 list-none space-y-2 p-0">
              {misCreas.map((cr) => (
                <li key={cr.id} className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span className="text-ink">{cr.nombre}</span>
                    {/* CREA-ORIGEN (20/11): «Subido por: …», el dato del creativo. */}
                    <OrigenCreativoBadge origen={cr.origen} subidoPorNombre={cr.subidoPorNombre} />
                  </span>
                  <StatusBadge tono={CREATIVIDAD_TONO[cr.estatusValidacion]}>
                    {t(CLAVE_CREATIVIDAD[cr.estatusValidacion])}
                  </StatusBadge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-muted">{t('campanas.ficha.creativos.vacio')}</p>
          )}
          {/* 07/12 · los cambios de creativo programados (Actualizar → «A una hora»). */}
          <CambiosProgramadosCampana campanaId={id} />
          <AgregarCreativo campanaId={id} />
        </div>
      </section>

      {/* ENVIO-CLIENTE (18/11) · lo que mandó el cliente desde su liga, para
          aprobarlo o rechazarlo. Solo Dueño y Administrador; sin envíos, nada. */}
      <EnviosClienteCampana campanaId={id} />

      {/* Validación de publicación — SIEMPRE abierta, sin importar el estatus
          (pedido del dueño, 23/10). Era una `Seccion`: nacía abierta solo si
          estaba pendiente, y aprobada —o en una campaña que no es digital— se
          plegaba y se iba al fondo, escondiendo lo que se mandó a DOOHmain y el
          botón para reenviar o bajar un creativo. (Ya pasó antes al revés: cuando
          «aplicar» exigía `enviadaDominio`, una digital sin enviar quedaba como
          «No aplica», plegada, y escondía el botón «Enviar al dominio».) Como
          Creativos arriba, aquí no
          se pliega ni cambia de sitio; `ValidacionPanel` trae su propio título y
          su estatus. */}
      {/* `id="publicacion"`: aquí aterriza «Programar» desde Creativos
          (FLUJO-CREA, 20/11), que lleva a «Enviar al dominio». */}
      <div id="publicacion" className="scroll-mt-20">
        <ValidacionPanel campanaId={id} />
      </div>

      {/* Pipeline (pieza estrella) */}
      <CardColapsable id="campana.pipeline" titulo={t('campanas.ficha.pipeline')}>
        <PipelineView campanaId={id} />
      </CardColapsable>

      {/* BONIFICACION (dueño, 26/11) · de qué campaña pagada es bonificación,
          o qué bonificaciones tiene esta. */}
      <BonificacionesDeCampana campanaId={id} propuestaId={c.propuestaId} />

      {/* PROG-01 · en qué franja se TRANSMITE (no toca lo vendido) */}
      <FranjaProgramadaCampana campanaId={id} />

      {/* VALLAS-VENTA fase 3 (26/11) · qué imagen va en cada valla. Solo con
          `VALLAS=1` y si alguna reserva sabe sus vallas; si no, no se pinta. */}
      <ImagenesPorValla campanaId={id} />

      {/* EXT-CONTRATO (29/10, decisión del dueño) · «Extender campaña» vuelve a
          ofrecerse aquí, y solo con el contrato firmado de la extensión. No es
          una `Seccion`: esas llevan chip Pendiente/Completo, y extender es
          opcional — «Completo» sobre una campaña sin extensiones diría algo que
          no es. Como el Pipeline, se pliega y se recuerda, pero no se reordena. */}
      <CardColapsable
        id={`campana.${id}.extensiones`}
        titulo={t('campanas.ficha.extensiones')}
        icono={<CalendarClock className="h-4 w-4 text-muted" />}
      >
        <ExtensionesCampana campana={c} />
      </CardColapsable>

      {/* CAMBIO-ARTE (dueño, 01/12) · en campañas largas: las fechas en que toca
          cambiar el arte (solo recordatorio) y el historial de lo que estuvo
          al aire. Opcional como las extensiones: sin chip de pendiente. */}
      <CardColapsable
        id={`campana.${id}.cambios-arte`}
        titulo={t('campanas.ficha.cambios-arte')}
        icono={<Bell className="h-4 w-4 text-muted" />}
      >
        <CambiosDeArteCampana campanaId={id} propuestaId={c.propuestaId ?? null} />
      </CardColapsable>

      {/* Secciones plegables. Flex + `order` para subir las pendientes. */}
      <div className="flex flex-col gap-4">
      {/* Candado de facturación */}
      <Seccion id={`campana.${id}.candado`} titulo={t('campanas.ficha.candado')} estado={candadoHecho ? 'hecho' : 'pendiente'}>
        <CandadoPanel campanaId={id} />
      </Seccion>

      {/* Comercial (referencia) */}
      <Seccion id={`campana.${id}.comercial`} titulo={t('campanas.ficha.comercial')} estado="hecho">
        <dl className="space-y-2 text-[13px]">
          <Fila label={t('campanas.ficha.subtotal-neto')} valor={c.presupuestoNeto ? formatMonto(c.presupuestoNeto, idioma) : '—'} mono />
          <Fila
            label={t('campanas.ficha.iva-pct', {
              pct: c.presupuestoNeto ? Math.round(((c.presupuestoBruto ?? 0) - c.presupuestoNeto) / c.presupuestoNeto * 100) : 16,
            })}
            valor={c.presupuestoNeto != null && c.presupuestoBruto != null ? formatMonto(c.presupuestoBruto - c.presupuestoNeto, idioma) : '—'}
            mono
          />
          <Fila label={t('campanas.comun.total')} valor={c.presupuestoBruto ? formatMonto(c.presupuestoBruto, idioma) : '—'} mono />
          <Fila label={t('campanas.ficha.agencia')} valor={c.agencia ?? t('campanas.ficha.directo')} />
          <Fila label={t('campanas.ficha.oc-recibida')} valor={c.ocRecibida ? t('campanas.ficha.si') : t('campanas.ficha.no')} />
        </dl>
      </Seccion>

      {/* Datos de facturación: fiscales del cliente (auto-llenados) + contrato */}
      <Seccion id={`campana.${id}.facturacion`} titulo={t('campanas.ficha.facturacion')} estado={fiscalHecho ? 'hecho' : 'pendiente'}>
        <DatosFacturacion campana={c} sinCard />
      </Seccion>

      {/* Rentabilidad (motor de costos: espacios + impresión + operación) */}
      {margen && (
        <Seccion
          id={`campana.${id}.rentabilidad`}
          titulo={t('campanas.ficha.rentabilidad')}
          // Un margen NEGATIVO no es una seccion "Completa": la campaña pierde
          // dinero. Estaba fijo en "hecho", asi que se veia el check verde de
          // Completo junto a "Margen -93%" (A-3 de la auditoria QA). Queda
          // pendiente para que la seccion se abra y ordene primero.
          estado={margen.margen >= 0 ? 'hecho' : 'pendiente'}
          accion={
            <span className={`text-[13px] font-semibold ${margen.margen >= 0 ? 'text-[#0f7a55]' : 'text-error'}`}>
              {t('campanas.ficha.margen-pct', { pct: margen.margenPct.toFixed(0) })}
            </span>
          }
        >
            <dl className="space-y-2 text-[13px]">
              {c.presupuestoBruto ? (
                <div className="flex items-center justify-between gap-3 border-b border-border pb-2">
                  <dt className="flex items-center gap-1.5 text-muted">
                    {t('campanas.ficha.total-contratado')}
                    <span
                      className="rounded-full border border-border px-1.5 py-0.5 text-[9px] font-medium text-muted"
                      title={t('campanas.ficha.snapshot.title')}
                    >
                      {t('campanas.ficha.snapshot')}
                    </span>
                  </dt>
                  <dd className="demo-num font-medium text-ink">{formatMonto(c.presupuestoBruto, idioma)}</dd>
                </div>
              ) : null}
              <Fila label={t('campanas.ficha.ingreso')} valor={formatMonto(margen.ingreso, idioma)} mono />
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-1.5 text-muted">
                  {t('campanas.ficha.costo-espacios')}
                  {margen.costoEspacios > 0 && (
                    <span
                      className="rounded-full border border-transparent bg-warning-soft px-1.5 py-0.5 text-[9px] font-medium text-[#9a6700]"
                      title={t('campanas.ficha.estimado.title')}
                    >
                      {t('campanas.ficha.estimado')}
                    </span>
                  )}
                </dt>
                <dd className="demo-num text-ink">{formatMonto(margen.costoEspacios, idioma)}</dd>
              </div>
              <Fila label={t('campanas.ficha.costo-impresion')} valor={formatMonto(margen.costoImpresion, idioma)} mono />
              <Fila label={t('campanas.ficha.costo-operacion')} valor={formatMonto(margen.costoOperacion, idioma)} mono />
              <div className="mt-1 border-t border-border pt-2">
                <Fila label={t('campanas.comun.margen')} valor={formatMonto(margen.margen, idioma)} mono />
              </div>
            </dl>
        </Seccion>
      )}

      {/* Reporte de cumplimiento (contratado vs entregado + testigos) */}
      {reporte && (
        <Seccion
          id={`campana.${id}.cumplimiento`}
          titulo={t('campanas.ficha.cumplimiento')}
          // "Completo" solo si se entrego todo lo contratado. Estaba fijo en
          // "hecho" y producia el sinsentido "Completo · 0% entregado" (A-3):
          // el badge no describia el cumplimiento, solo decia que habia datos.
          estado={reporte.cumplimientoPct >= 100 ? 'hecho' : 'pendiente'}
          accion={
            <span className={`text-[13px] font-semibold ${reporte.cumplimientoPct >= 100 ? 'text-[#0f7a55]' : 'text-[#9a6700]'}`}>
              {t('campanas.ficha.entregado-pct', { pct: reporte.cumplimientoPct.toFixed(0) })}
            </span>
          }
        >
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-[13px] sm:grid-cols-4">
              <Fila label={t('campanas.ficha.sitios-contratados')} valor={formatNumero(reporte.sitiosContratados)} mono />
              <Fila label={t('campanas.ficha.sitios-entregados')} valor={formatNumero(reporte.sitiosEntregados)} mono />
              <Fila label={t('campanas.ficha.testigos')} valor={formatNumero(reporte.testigos)} mono />
              <Fila label={t('campanas.ficha.dias-contratados')} valor={formatNumero(reporte.diasContratados)} mono />
            </dl>
        </Seccion>
      )}

      {/* Orden de compra del cliente (ODC) */}
      {odc && (
        <Seccion id={`campana.${id}.orden-compra`} titulo={t('campanas.ficha.orden-compra')} estado="hecho">
            <dl className="space-y-2 text-[13px]">
              <Fila label={t('campanas.ficha.folio-odc')} valor={odc.folio} mono />
              {odc.numeroOc && <Fila label={t('campanas.ficha.numero-oc')} valor={odc.numeroOc} mono />}
              <Fila label={t('campanas.comun.monto')} valor={formatMonto(odc.monto, idioma)} mono />
              <Fila label={t('campanas.comun.fecha')} valor={formatFecha(odc.fecha, idioma)} />
              {odc.documentoUrl && <Fila label={t('campanas.ficha.documento')} valor={odc.documentoUrl} />}
            </dl>
        </Seccion>
      )}

      {/* Sitios (referencia) */}
      <Seccion id={`campana.${id}.sitios`} titulo={t('campanas.ficha.sitios')} estado="hecho">
          {misSitios.length === 0 ? (
            <p className="text-[13px] text-muted">{t('campanas.ficha.sitios.vacio')}</p>
          ) : (
            <ul className="divide-y divide-border">
              {misSitios.map(({ reserva, sitio }) => (
                <li key={reserva.id} className="flex items-center justify-between py-2">
                  <div className="min-w-0">
                    <div className="truncate text-[13px] text-ink">{sitio!.nombre}</div>
                    {/* QUÉ se vendió, no solo cuánto. Decía `{precio}/mes` para
                        TODA reserva, incluidas las vendidas por spot: un sufijo
                        fijo sobre un campo variable. Ahora la unidad la pone el
                        dato.
                        `resumenReserva` NO escribe la multiplicación, y eso es
                        deliberado: aquí `precio` es el NETO y `tarifaUnitaria`
                        la de LISTA, así que la cuenta no daría. El porqué está
                        escrito —y probado— en `lib/periodos.ts`. */}
                    <div className="demo-num text-[11px] text-muted">
                      {sitio!.alcaldia} ·{' '}
                      {resumenReserva({
                        unidad: reserva.unidad,
                        cantidad: reserva.cantidad,
                        precio: reserva.precio,
                      }, idioma)}
                    </div>
                    {/* La programación, con OTRO vocabulario: «pases al día», no
                        «spots». `cantidad` y `spotsPorDia` son dos números
                        distintos y fundirlos fue DATA-02. */}
                    {etiquetaFrecuencia(reserva.spotsPorDia, idioma) && (
                      <div className="text-[11px] text-muted">
                        {etiquetaFrecuencia(reserva.spotsPorDia, idioma)}
                      </div>
                    )}
                  </div>
                  <StatusBadge tono={RESERVA_TONO[reserva.estatus]}>
                    {t(CLAVE_RESERVA[reserva.estatus])}
                  </StatusBadge>
                </li>
              ))}
            </ul>
          )}
      </Seccion>

      {/* Imprenta — solo para campañas con medios fijos (OOH/híbrida). */}
      <Seccion
        id={`campana.${id}.imprenta`}
        titulo={t('campanas.ficha.imprenta')}
        icono={<Printer className="h-4 w-4 text-muted" />}
        estado={!tieneFija ? 'na' : misOis.length > 0 ? 'hecho' : 'pendiente'}
      >
          <ListaImpresionCampana ordenes={misOis} />
      </Seccion>

      {/* Órdenes de trabajo */}
      <Seccion
        id={`campana.${id}.ots`}
        titulo={t('campanas.ficha.ots')}
        icono={<ClipboardList className="h-4 w-4 text-muted" />}
        estado={otsPendientes ? 'pendiente' : 'hecho'}
      >
            <ListaOTCampana ordenes={misOts} trail={trailHaciaOT} />
      </Seccion>

      {/* Evidencias fotográficas — de los medios FIJOS. */}
      <Seccion
        id={`campana.${id}.evidencias`}
        titulo={t('campanas.ficha.evidencias')}
        icono={<Camera className="h-4 w-4 text-muted" />}
        estado={!tieneFija ? 'na' : misEvid.length > 0 ? 'hecho' : 'pendiente'}
        accion={
          // FLUJO-CREA (20/11) · el comprobante de exhibición: las fotos en un
          // .zip, por sitio y fecha. Sin fotos, avisa y no baja nada.
          tieneFija ? (
            <DescargarAlbum
              campana={{ folio: c.folio, nombre: c.nombre }}
              fotos={misEvid.map((e) => ({
                url: e.fotoUrl,
                tomadaEn: e.tomadaEn,
                subidaEn: e.timestamp,
                sitioNombre: sitios?.find((s) => s.id === misOts.find((o) => o.id === e.otId)?.sitioId)?.nombre ?? null,
              }))}
            />
          ) : undefined
        }
      >
        <EvidenciaGaleria
          fotos={misEvid.map((e) => ({ url: e.fotoUrl, tomadaEn: e.tomadaEn, subidaEn: e.timestamp }))}
        />
      </Seccion>

      {/* Proof of play — la prueba de los medios DIGITALES. */}
      <Seccion
        id={`campana.${id}.reproducciones`}
        titulo={t('campanas.ficha.reproducciones')}
        icono={<MonitorPlay className="h-4 w-4 text-muted" />}
        estado={!tieneDigital ? 'na' : c.validacionEstatus === 'APROBADA' ? 'hecho' : 'pendiente'}
      >
        <PlaylogsPanel campanaId={id} fechaInicio={c.fechaInicio} fechaFin={c.fechaFin} />
      </Seccion>
      </div>
        </div>
      </div>
    </div>
  )
}

// Sección colapsable de la ficha. Arranca abierta o minimizada según su estado
// (las pendientes abiertas, las hechas o que no aplican minimizadas). El usuario
// puede abrir/cerrar con clic en el encabezado.
//
// PLEG-01 · no se sustituyó por `CardColapsable` porque no es equivalente: aquí
// la apertura inicial DEPENDE DEL ESTADO (pendiente abierta, hecha o «no aplica»
// plegada), el chip Pendiente/Completo va pegado al título y la tarjeta lleva
// `order-*` para subir las pendientes. Lo que sí comparte es la memoria del
// plegado, con el mismo almacén (`lib/secciones-plegadas.ts`). El `id` lleva LA
// CAMPAÑA («campana.<id>.candado»): con uno común (B51, supervisión del 20/10),
// plegar «Candado» en una campaña ya cerrada lo escondía en la siguiente, donde
// estaba pendiente — y en esta ficha lo pendiente siempre se abría. Solo se
// recuerda lo plegado: una sección no recordada sigue abriéndose según su estado.
type EstadoSeccion = 'pendiente' | 'hecho' | 'na'
function Seccion({
  id,
  titulo,
  icono,
  estado,
  accion,
  children,
}: {
  id: string
  titulo: string
  icono?: React.ReactNode
  estado: EstadoSeccion
  accion?: React.ReactNode
  children: React.ReactNode
}) {
  const t = useTexto()
  const [abierto, setAbierto] = useState(estado === 'pendiente')
  // Se lee DESPUÉS de montar, como en `CardColapsable`: el servidor no tiene
  // localStorage y leerlo en el primer render rompería la hidratación.
  useEffect(() => {
    try {
      if (leerPlegadas(localStorage.getItem(CLAVE_PLEGADAS)).includes(id)) setAbierto(false)
    } catch {
      // Modo privado o almacenamiento bloqueado: se queda según su estado.
    }
  }, [id])
  function alternar() {
    const nuevo = !abierto
    setAbierto(nuevo)
    try {
      const lista = leerPlegadas(localStorage.getItem(CLAVE_PLEGADAS))
      localStorage.setItem(CLAVE_PLEGADAS, JSON.stringify(conPlegada(lista, id, !nuevo)))
    } catch {
      // Sin almacenamiento se pliega igual; solo no lo recuerda.
    }
  }
  const chip =
    estado === 'hecho'
      ? { txt: t('campanas.ficha.seccion.completo'), cls: 'border-transparent bg-success-soft text-[#0f7a55]' }
      : estado === 'na'
        ? { txt: t('campanas.ficha.seccion.no-aplica'), cls: 'border-border text-muted' }
        : { txt: t('campanas.comun.pendiente'), cls: 'border-transparent bg-warning-soft text-[#9a6700]' }
  // Orden visual: las pendientes suben, luego las completas y al final las que no
  // aplican (solo reordena la vista; el DOM/JSX no cambia).
  const orden = estado === 'pendiente' ? 'order-1' : estado === 'hecho' ? 'order-2' : 'order-3'
  return (
    <Card className={orden}>
      <CardHeader
        className="flex cursor-pointer select-none flex-row items-center justify-between gap-2"
        onClick={alternar}
      >
        <div className="flex min-w-0 items-center gap-2">
          {icono}
          <CardTitle>{titulo}</CardTitle>
          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${chip.cls}`}>
            {estado === 'hecho' && <Check className="h-2.5 w-2.5" />}
            {chip.txt}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2" onClick={(e) => e.stopPropagation()}>
          {accion}
          <button type="button" aria-label={abierto ? t('campanas.comun.minimizar') : t('campanas.ficha.seccion.expandir')} onClick={alternar} className="flex h-[44px] w-[44px] items-center justify-center border-0 bg-transparent p-0 text-muted hover:text-ink fino:h-auto fino:w-auto">
            <ChevronDown className={`h-4 w-4 transition-transform ${abierto ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </CardHeader>
      {abierto && <CardContent>{children}</CardContent>}
    </Card>
  )
}

function Fila({ label, valor, mono }: { label: string; valor: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className={mono ? 'demo-num text-ink' : 'text-ink'}>{valor}</dd>
    </div>
  )
}
