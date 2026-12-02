'use client'

import { toast } from 'sonner'
import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  MapPin,
  Ruler,
  Lightbulb,
  Compass,
  Hash,
  Layers,
  Building2,
  Route,
  Repeat,
  Monitor,
  Clock,
  Network,
  Share2,
  Pencil,
  Trash2,
  Gavel,
  Undo2,
  ArrowLeftRight,
  UserRound,
  Wallet,
  CalendarClock,
} from 'lucide-react'
import { Sheet } from '@/components/demo/ui/Sheet'
import { Modal } from '@/components/demo/ui/Modal'
import { ConfirmDialog } from '@/components/demo/ui/ConfirmDialog'
import { Button } from '@/components/demo/ui/Button'
import { CampoCifra } from '@/components/demo/ui/CampoCifra'
import { EntradaCifra } from '@/components/demo/ui/EntradaCifra'
import { Campo, useObligatorios } from '@/components/demo/ui/Campo'
import { CRUDO_INVALIDO, cifraIlegible, ejemploCifra } from '@/lib/captura-cifra'
import { textoOrigenDoohmain } from '@/lib/doohmain-programacion'
import { FotoUploaderMock } from '@/components/demo/FotoUploaderMock'
import { CalendarioDisponibilidad } from '@/components/demo/CalendarioDisponibilidad'
import { SpaceEyeVision } from '@/components/demo/comercial/SpaceEyeVision'
import {
  StatusBadge,
  SITIO_TONO,
  CONTRATO_TONO,
  PAGO_TONO,
} from '@/components/demo/StatusBadge'
import { useIdioma } from '@/lib/i18n/contexto'
import type { Idioma } from '@/lib/i18n/idiomas'
import { interpolarNodos } from '@/lib/i18n/nodos'
import type { ClaveTexto } from '@/lib/i18n/diccionario'
import {
  CLAVE_SITIO_ESTATUS,
  CLAVE_CONTRATO_ESTATUS,
  CLAVE_PAGO_ESTATUS,
  CLAVE_TIPO_MEDIO,
  claveTipoMedio,
} from '@/components/demo/comercial/claves'
import { usePuede } from '@/components/demo/shell/SesionContext'
import { actualizarSitioApi, actualizarModalidadesApi, borrarSitioApi, pausarSitioLegalApi, reanudarSitioLegalApi, reubicarSitioApi, pantallasDoohmainApi } from '@/lib/data/sitios-api'
import { useCandado, PasoContrasena } from '@/components/demo/ui/candado'
import { RejillaDialog } from '@/components/demo/rejilla/RejillaDialog'
import { ExcepcionesSitio } from '@/components/demo/comercial/ExcepcionesSitio'
// Las mismas reglas que aplica el importador y que impone el servidor: qué
// unidades existen y cuáles admite esta pantalla. Se importan en vez de
// repetirse — dos copias de la misma regla divergen (ver `lib/modalidades.ts`).
import { UNIDADES_VENTA, motivoModalidadInvalida } from '@/lib/modalidades'
import { etiquetaUnidad } from '@/lib/periodos'

// CPS-CPM (07/10) · la unidad se lee con su nombre de venta («CPS · costo por
// salida», «CPM · costo por millar») y no con la clave guardada. Las que no
// tienen nombre (programático) se quedan con la clave, como antes.
// El nombre de la unidad («Mensual», «CPS · costo por salida»). Costura
// (2026-11-02): `etiquetaUnidad` es la misma tabla `UNIDAD_LABEL` en espanol y
// el diccionario en otro idioma; lo que no reconoce lo deja como llego.
const nombreUnidad = (u: string, idioma: Idioma) => etiquetaUnidad(u, idioma)
import {
  useReservas,
  usePropuestas,
  useClientes,
  useIncidencias,
  useContratos,
  useArrendadores,
  usePagosRenta,
  usePredios,
  useMargenPorSitio,
  useConfigNegocio,
  formatMonto,
  formatFecha,
  type Sitio,
  type TipoMedio,
} from '@/lib/data/client'
import type { FotoMeta } from '@/lib/data/types'
import { itemsEnPropuesta } from '@/lib/data/en-propuesta'
import { periodicidadLabel } from '@/lib/renta-periodicidad'
import { ubicacion } from '@/lib/ubicacion'
import { etiquetaTipoMedio } from '@/lib/tipo-medio'
import { formatNumero } from '@/lib/formato-numero'

// Las marcas no se traducen; «Otros» sí (`comercial.comun.cms-otro`).
const CMS_LABEL: Record<string, string> = {
  BROADSIGN: 'Broadsign',
  INVIDIS: 'Invidis',
  DOOHMAIN: 'Doohmain',
  OTRO: 'Otros',
}
const cmsEtiqueta = (t: (c: ClaveTexto) => string, cms: string) =>
  cms === 'OTRO' ? t('comercial.comun.cms-otro') : CMS_LABEL[cms]

// Periodicidad de pago al propietario ("cada cuándo se le paga"): la tabla de
// etiquetas vive en lib/renta-periodicidad.ts, junto al enum que las define.

const OPERATIVO_LABEL: Record<string, ClaveTexto> = {
  ACTIVO: 'comercial.ficha.operativo.activo',
  EN_MANTENIMIENTO: 'comercial.ficha.operativo.en-mantenimiento',
  APAGADO: 'comercial.ficha.operativo.apagado',
  DAÑADO: 'comercial.ficha.operativo.danado',
  BAJA: 'comercial.ficha.operativo.baja',
}
const LEGAL_LABEL: Record<string, ClaveTexto> = {
  EN_ORDEN: 'comercial.ficha.legal.en-orden',
  PERMISO_VENCIDO: 'comercial.ficha.legal.permiso-vencido',
  EN_TRAMITE: 'comercial.ficha.legal.en-tramite',
  SUSPENDIDO: 'comercial.ficha.legal.suspendido',
  SIN_PERMISO: 'comercial.ficha.legal.sin-permiso',
}
// La exhibicion es un dato del sitio; las tres conocidas se traducen y
// cualquier otra se pinta tal cual, como antes.
const EXHIBICION: Record<string, ClaveTexto> = {
  digital: 'comercial.ficha.exhibicion.digital',
  fija: 'comercial.ficha.exhibicion.fija',
  // Ola 5: el dato real de las fijas es `fijo` (migracion g500_estaticas y el
  // importador). Su clave dice «fijo» en español, asi que el español no cambia.
  fijo: 'comercial.ficha.exhibicion.fijo',
  rotativo: 'comercial.ficha.exhibicion.rotativo',
}

export function SiteFicha({
  sitio,
  open,
  onOpenChange,
  onReservar,
}: {
  sitio: Sitio | null
  open: boolean
  onOpenChange: (v: boolean) => void
  onReservar?: (sitioId: string) => void
}) {
  const { t, idioma } = useIdioma()
  const reservas = useReservas()
  const propuestas = usePropuestas()
  const clientes = useClientes()
  const incidencias = useIncidencias()
  const contratos = useContratos()
  const arrendadores = useArrendadores()
  const pagos = usePagosRenta()
  // Costo del espacio para la ficha: la MISMA renta atribuida que usa el P&L,
  // no un `costoCompra` propio (ADR 0006).
  const margenes = useMargenPorSitio()
  // `undefined` = todavía no monta el cliente, que NO es lo mismo que "no hay
  // contrato". Sin distinguirlos, la ficha afirmaba «Sin contrato activo» durante
  // la hidratación y se corregía sola un instante después: un dato falso.
  const cargandoMargen = margenes === undefined
  const margenSitio = sitio ? margenes?.find((m) => m.sitioId === sitio.id) : undefined
  const rentaMensual = margenSitio?.rentaMensual ?? 0
  const puedeEditar = usePuede('comercial', 'crear')
  // Las tarifas por unidad se guardan con `inventario.crear`, NO con
  // `comercial.crear` — es el permiso que exige `PATCH
  // /api/sitios/:id/modalidades`, igual que el resto de la escritura de
  // inventario desde el ADR 0010 («vender no debería implicar poder
  // reestructurar el activo que se vende»). Se pregunta por el permiso REAL del
  // endpoint y no por el de la ficha: enseñar el botón a quien va a comerse un
  // 403 es el encierro que este repositorio ya documentó dos veces.
  const puedeTocarInventario = usePuede('inventario', 'crear')
  // Pausa legal: acción del dominio Arrendadores (situaciones legales).
  const puedePausar = usePuede('arrendadores', 'crear')
  const modalidades = sitio?.modalidadesDetalle ?? []
  const [fotos, setFotos] = useState<FotoMeta[]>([])
  const [editOpen, setEditOpen] = useState(false)
  const [modalidadesOpen, setModalidadesOpen] = useState(false)
  // REJILLA-01 · el cuadro de tarifas por franja y temporada (ADR 0039, Fase 1).
  const [rejillaOpen, setRejillaOpen] = useState(false)
  // Cuántas combinaciones tiene capturadas esta pantalla. Vacía es lo normal, y
  // la tarjeta lo dice con esas palabras para que no parezca un dato que falta.
  const rejillaFilas = (sitio?.rejilla ?? []).length
  const [borrando, setBorrando] = useState(false)
  const [borrarOpen, setBorrarOpen] = useState(false)
  const [pausaOpen, setPausaOpen] = useState(false)
  const [motivoPausa, setMotivoPausa] = useState('')
  const [pausando, setPausando] = useState(false)
  const predios = usePredios()
  const [reubicarOpen, setReubicarOpen] = useState(false)
  const [predioDestino, setPredioDestino] = useState('')
  const [reubicando, setReubicando] = useState(false)
  // B38 · `DELETE /api/sitios/:id` exige desbloqueo SIEMPRE
  // (`app/api/sitios/[id]/route.ts:47-48`). Y era peor de lo que parecía: el
  // `toast.error` que hay escrito abajo NO se disparaba nunca, porque
  // `borrarSitioApi` ni miraba `r.ok` y el 403 no llegaba al `catch`. El
  // resultado era un botón «Eliminar» que cerraba el cuadro y dejaba la pantalla
  // donde estaba, sin decir nada. La contraseña se pide DENTRO del
  // `ConfirmDialog`, que ya es el cuadro donde se confirma.
  const candado = useCandado()
  // OBLIG-01 · el motivo de la pausa y el predio destino los exige el servidor
  // (`app/api/sitios/[id]/pausa-legal/route.ts:18` y `.../reubicar/route.ts:19`).
  // El botón ya no se apaga por ellos: se pulsa y se pinta el que falta.
  const obPausa = useObligatorios({ motivoPausa }, ['motivoPausa'])
  const obReubicar = useObligatorios({ predioDestino }, ['predioDestino'])
  // Cerrar OLVIDA el intento: reabrir el cuadro vacío no debe llegar ya en rojo.
  function cerrarPausa() {
    setPausaOpen(false)
    setMotivoPausa('')
    obPausa.reiniciar()
  }
  function cerrarReubicar() {
    setReubicarOpen(false)
    setPredioDestino('')
    obReubicar.reiniciar()
  }

  async function reubicar() {
    if (!obReubicar.validar() || !sitio) return
    setReubicando(true)
    try {
      const { otFolio } = await reubicarSitioApi(sitio.id, predioDestino)
      toast.success(otFolio ? t('comercial.ficha.reubicada.ot', { folio: otFolio }) : t('comercial.ficha.reubicada'))
      cerrarReubicar()
      onOpenChange(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('comercial.ficha.reubicar-error'))
    }
    setReubicando(false)
  }

  async function pausar() {
    if (!obPausa.validar() || !sitio) return
    setPausando(true)
    try {
      await pausarSitioLegalApi(sitio.id, motivoPausa.trim())
      cerrarPausa()
      onOpenChange(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('comercial.ficha.pausar-error'))
    }
    setPausando(false)
  }
  async function reanudar() {
    if (!sitio) return
    if (!window.confirm(t('comercial.ficha.reanudar-confirmar', { nombre: sitio.nombre }))) return
    try {
      await reanudarSitioLegalApi(sitio.id)
      onOpenChange(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('comercial.ficha.reanudar-error'))
    }
  }

  async function eliminar() {
    if (!sitio) return
    setBorrando(true)
    const r = await candado.ejecutar({
      guardar: () => borrarSitioApi(sitio.id),
      alLograr: () => onOpenChange(false),
      alFallar: (m) => toast.error(m),
      mensajeSiFalla: t('comercial.ficha.eliminar-error'),
    })
    setBorrando(false)
    // El cuadro de confirmar se queda ABIERTO si el servidor pidió la
    // contraseña: es donde vive el campo. Cerrarlo dejaría la clave pedida y
    // ningún sitio donde teclearla, que es el defecto de B38 otra vez.
    if (r?.estado !== 'pedir-contrasena') setBorrarOpen(false)
  }

  // La galería se PIDE al abrir la ficha; ya no viene en el store. Las fotos
  // son data URLs base64 y viajaban en `/api/estado` —1.0 MB en doce pantallas,
  // por duplicado— para pintar tablas y un mapa que no enseñan ninguna. Aquí es
  // donde de verdad se ven, así que aquí se cargan.
  //
  // El `cancelado` no es ceremonia: cambiar de pantalla rápido lanza dos
  // peticiones y la primera puede volver después, pisando la galería de la
  // segunda con la de la anterior.
  useEffect(() => {
    setFotos([])
    if (!sitio?.id || !sitio.tieneFotos) return
    let cancelado = false
    ;(async () => {
      try {
        const r = await fetch(`/spaces-dooh/api/sitios/${sitio.id}/media/`)
        if (!r.ok || cancelado) return
        const d = (await r.json()) as { fotos?: string[] }
        if (cancelado) return
        setFotos((d.fotos ?? []).map((url) => ({ url, tomadaEn: '', subidaEn: '' })))
      } catch {
        // Sin galería se sigue viendo la ficha entera: el resto de la
        // información no depende de las fotos, y un error aquí no debe dejar la
        // pantalla en blanco.
      }
    })()
    return () => {
      cancelado = true
    }
  }, [sitio?.id, sitio?.tieneFotos])

  // Guarda la galería en el sitio (fotos como data URLs base64; la 1ª es la
  // imagen principal). Persiste al agregar o quitar una foto, así se ve después.
  async function guardarFotos(next: FotoMeta[]) {
    setFotos(next) // update optimista
    if (!sitio) return
    const urls = next.map((f) => f.url)
    try {
      await actualizarSitioApi(sitio.id, { fotos: urls, imagenPromocional: urls[0] ?? null })
      toast.success(t('comercial.ficha.galeria-guardada'))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('comercial.ficha.galeria-error'))
    }
  }

  if (!sitio) return null

  // TENT-PROP (26/10) · en el calendario, lo vendido sale de las reservas y lo
  // TENTATIVO de las propuestas abiertas que piden esta pantalla (ya no de la
  // reserva TENTATIVA, que ningún flujo creaba). Una reserva no cancelada sigue
  // pintándose como vendida: es lo que bloquea en el servidor.
  const rangos = [
    ...(reservas ?? [])
      .filter((r) => r.sitioId === sitio.id && r.estatus !== 'CANCELADA')
      .map((r) => ({ fechaInicio: r.fechaInicio, fechaFin: r.fechaFin, estatus: 'CONFIRMADA' as const })),
    ...itemsEnPropuesta(propuestas ?? [], clientes ?? [])
      .filter((x) => x.sitioId === sitio.id)
      .map((x) => ({ fechaInicio: x.fechaInicio, fechaFin: x.fechaFin, estatus: 'TENTATIVA' as const, etiqueta: x.folio })),
  ]

  const incidencia = incidencias?.find(
    (i) => i.sitioId === sitio.id && (i.estatus === 'ABIERTA' || i.estatus === 'EN_PROCESO'),
  )

  // Contrato del que sale la renta: el del PREDIO de la pantalla (varias pantallas
  // comparten el predio y su contrato). Los contratos antiguos, anteriores al
  // predio, se siguen encontrando por sitioId. Preferentemente el vigente; si no,
  // el más reciente.
  const PRIORIDAD_CONTRATO: Record<string, number> = { VIGENTE: 0, POR_VENCER: 1, RENOVADO: 2, VENCIDO: 3, CANCELADO: 4 }
  const contrato = (contratos ?? [])
    .filter((c) => (sitio.predioId ? c.predioId === sitio.predioId : c.sitioId === sitio.id))
    .sort((a, b) => (PRIORIDAD_CONTRATO[a.estatus] ?? 9) - (PRIORIDAD_CONTRATO[b.estatus] ?? 9))[0]
  const propietario = arrendadores?.find((a) => a.id === contrato?.arrendadorId)
  const propietarioDirecto = sitio.arrendadorId
    ? arrendadores?.find((a) => a.id === sitio.arrendadorId)
    : undefined
  const propietarioEfectivo = propietarioDirecto ?? propietario
  // La renta sale SOLO del contrato: los campos directos del sitio están
  // deprecados (Fase 1.7) y ya no se leen.
  const rentaEfectiva = contrato?.montoRenta ?? null
  const periodicidadEfectiva = contrato?.periodicidad ?? null
  const tienePropRenta = !!propietarioEfectivo || rentaEfectiva != null || !!contrato
  const pagosContrato = (pagos ?? []).filter((p) => p.contratoId === contrato?.id)
  const ultimoPago = pagosContrato
    .filter((p) => p.fechaPago)
    .sort((a, b) => (b.fechaPago ?? '').localeCompare(a.fechaPago ?? ''))[0]
  const proximoPago = pagosContrato
    .filter((p) => p.estatus !== 'PAGADO')
    .sort((a, b) => (a.periodo ?? '').localeCompare(b.periodo ?? ''))[0]

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={sitio.nombre}
      subtitle={ubicacion([sitio.claveInterna, ubicacion([sitio.alcaldia, sitio.ciudad])], ' · ')}
      footer={
        sitio.estatusComercial === 'DISPONIBLE' && onReservar ? (
          <Button className="w-full" onClick={() => onReservar(sitio.id)}>
            {t('comercial.ficha.reservar')}
          </Button>
        ) : (
          <p className="text-center text-[12px] text-muted">
            {/* Minúsculas SOLO en español («Sitio ocupado · …», como siempre): en
                inglés el estatus va tal cual y entre paréntesis, porque en
                minúsculas «Booked · no PO» pintaba «no po». */}
            {t('comercial.ficha.no-reservable', {
              estatus:
                idioma === 'es'
                  ? t(CLAVE_SITIO_ESTATUS[sitio.estatusComercial]).toLowerCase()
                  : t(CLAVE_SITIO_ESTATUS[sitio.estatusComercial]),
            })}
          </p>
        )
      }
    >
      <div className="space-y-5">
        {/* Estatus */}
        <div className="flex flex-wrap gap-2">
          <StatusBadge tono={SITIO_TONO[sitio.estatusComercial]}>
            {t(CLAVE_SITIO_ESTATUS[sitio.estatusComercial])}
          </StatusBadge>
          <StatusBadge tono={sitio.estatusOperativo === 'ACTIVO' ? 'verde' : 'ambar'}>
            {OPERATIVO_LABEL[sitio.estatusOperativo] ? t(OPERATIVO_LABEL[sitio.estatusOperativo]) : undefined}
          </StatusBadge>
          <StatusBadge tono={sitio.estatusLegal === 'EN_ORDEN' ? 'verde' : 'rojo'}>
            {LEGAL_LABEL[sitio.estatusLegal] ? t(LEGAL_LABEL[sitio.estatusLegal]) : undefined}
          </StatusBadge>
        </div>

        {/* Acciones de administración del sitio */}
        {(puedeEditar || puedePausar) && (
          <div className="flex flex-wrap gap-2">
            {puedeEditar && (
              <Button size="sm" variant="secondary" onClick={() => setEditOpen(true)}>
                <Pencil className="h-3.5 w-3.5" /> {t('comercial.comun.editar')}
              </Button>
            )}
            {puedePausar && !sitio.pausaLegal && (
              <Button size="sm" variant="secondary" onClick={() => setPausaOpen(true)}>
                <Gavel className="h-3.5 w-3.5" /> {t('comercial.ficha.pausar-legal')}
              </Button>
            )}
            {puedePausar && (
              <Button size="sm" variant="secondary" onClick={() => setReubicarOpen(true)}>
                <ArrowLeftRight className="h-3.5 w-3.5" /> {t('comercial.ficha.reubicar')}
              </Button>
            )}
            {/* B7: «Eliminar» era un botón rojo sólido al lado de «Editar», con el
                mismo peso visual que la acción más inocua de la ficha. Borrar una
                pantalla no se deshace, así que se separa del grupo (`ml-auto`) y
                baja a discreto: el rojo se reserva para el texto, no para un
                bloque que atrae el clic. La confirmación es tipada. */}
            {puedeEditar && (
              <Button
                size="sm"
                variant="ghost"
                className="ml-auto text-error hover:bg-error-soft"
                disabled={borrando}
                onClick={() => setBorrarOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" /> {borrando ? t('comercial.comun.eliminando') : t('comercial.comun.eliminar')}
              </Button>
            )}
          </div>
        )}

        {/* Pausa legal activa */}
        {sitio.pausaLegal && (
          <div className="flex gap-2.5 rounded-md border border-[#ef444440] bg-[#ef44440d] p-3">
            <Gavel className="mt-0.5 h-4 w-4 shrink-0 text-error" strokeWidth={1.75} />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium text-ink">{t('comercial.ficha.pausada')}</div>
              <p className="mt-0.5 text-[12px] text-muted">
                {sitio.motivoPausaLegal}
                {sitio.pausaLegalEn ? t('comercial.ficha.pausada.desde', { fecha: formatFecha(sitio.pausaLegalEn, idioma) }) : ''}
              </p>
              <p className="text-[11px] text-muted">{t('comercial.ficha.pausada.nota')}</p>
            </div>
            {puedePausar && (
              <Button size="sm" variant="secondary" onClick={reanudar}>
                <Undo2 className="h-3.5 w-3.5" /> {t('comercial.ficha.reanudar')}
              </Button>
            )}
          </div>
        )}

        {/* SITIO-EXCEPCIONES (dueño, 26/11) */}
        <ExcepcionesSitio sitioId={sitio.id} excepciones={sitio.excepciones} />

        {/* Incidencia explicada */}
        {incidencia && (
          <div className="flex gap-2.5 rounded-md border border-[#ef444440] bg-[#ef44440d] p-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" strokeWidth={1.75} />
            <div>
              <div className="text-[13px] font-medium text-ink">{t('comercial.ficha.incidencia')}</div>
              <p className="mt-0.5 text-[12px] text-muted">{incidencia.descripcion}</p>
            </div>
          </div>
        )}

        {/* Galería */}
        <div>
          <h4 className="mb-2 text-[13px] font-medium text-ink">{t('comercial.ficha.galeria')}</h4>
          <FotoUploaderMock fotos={fotos} onChange={guardarFotos} label={t('comercial.ficha.agregar-foto')} />
        </div>

        {/* Características técnicas */}
        <div>
          <h4 className="mb-2 text-[13px] font-medium text-ink">{t('comercial.comun.caracteristicas')}</h4>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13px]">
            <Caracteristica icon={<Hash className="h-4 w-4" />} label={t('comercial.ficha.codigo-proveedor')} valor={sitio.codigoProveedor} mono />
            <Caracteristica
              icon={<MapPin className="h-4 w-4" />}
              label={t('comercial.ficha.tipo')}
              valor={claveTipoMedio(sitio.tipoMedio) ? t(claveTipoMedio(sitio.tipoMedio)!) : etiquetaTipoMedio(sitio.tipoMedio)}
            />
            <Caracteristica
              icon={<Ruler className="h-4 w-4" />}
              label={t('comercial.ficha.medidas')}
              valor={sitio.alto && sitio.ancho ? `${sitio.ancho} × ${sitio.alto} m` : '—'}
              mono
            />
            <Caracteristica icon={<Layers className="h-4 w-4" />} label={t('comercial.ficha.caras')} valor={String(sitio.caras)} mono />
            <Caracteristica icon={<Building2 className="h-4 w-4" />} label={t('comercial.ficha.estructura')} valor={sitio.tipoEstructura} />
            {/* Vista = hacia dónde ve la pantalla (dirección cardinal). Reemplaza
                a "Orientación", que se retiró. */}
            <Caracteristica
              icon={<Compass className="h-4 w-4" />}
              label={t('comercial.ficha.vista')}
              valor={sitio.vista && VISTA_CLAVE[sitio.vista] ? t(VISTA_CLAVE[sitio.vista]) : sitio.vista || '—'}
            />
            <Caracteristica icon={<Route className="h-4 w-4" />} label={t('comercial.ficha.tramo')} valor={sitio.tramo} />
            <Caracteristica
              icon={<Repeat className="h-4 w-4" />}
              label={t('comercial.ficha.exhibicion')}
              valor={`${EXHIBICION[sitio.exhibicion] ? t(EXHIBICION[sitio.exhibicion]) : sitio.exhibicion}${sitio.esRotativo ? t('comercial.ficha.exhibicion.rotativa') : ''}`}
            />
            <Caracteristica
              icon={<Lightbulb className="h-4 w-4" />}
              label={t('comercial.ficha.iluminado')}
              valor={sitio.iluminado ? t('comercial.comun.si') : t('comercial.comun.no')}
            />
          </dl>

          {/* Datos DOOH solo si aplica */}
          {sitio.esRotativo && (
            <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-border pt-2.5 text-[13px]">
              <Caracteristica icon={<Monitor className="h-4 w-4" />} label={t('comercial.ficha.resolucion')} valor={sitio.resolucionPx ?? '—'} mono />
              <Caracteristica
                icon={<Monitor className="h-4 w-4" />}
                label={t('comercial.ficha.contenido')}
                valor={sitio.tipoContenido === 'VIDEO' ? t('comercial.comun.video') : sitio.tipoContenido === 'IMAGEN' ? t('comercial.comun.imagen') : '—'}
              />
              <Caracteristica icon={<Monitor className="h-4 w-4" />} label={t('comercial.ficha.total-slots')} valor={formatNumero(sitio.totalSpots, 0, idioma)} mono />
              <Caracteristica icon={<Monitor className="h-4 w-4" />} label={t('comercial.ficha.slots-disponibles')} valor={formatNumero(sitio.spotsDisponibles, 0, idioma)} mono />
              <Caracteristica icon={<Monitor className="h-4 w-4" />} label={t('comercial.ficha.slots-hora')} valor={formatNumero(sitio.spotsPorHora, 0, idioma)} mono />
              <Caracteristica icon={<Clock className="h-4 w-4" />} label={t('comercial.ficha.duracion-slot')} valor={sitio.duracionSpotSeg != null ? `${sitio.duracionSpotSeg} s` : '—'} mono />
              <Caracteristica icon={<Clock className="h-4 w-4" />} label={t('comercial.ficha.horario')} valor={sitio.horario ?? '—'} mono />
              <Caracteristica icon={<Monitor className="h-4 w-4" />} label="CMS" valor={sitio.cms ? cmsEtiqueta(t, sitio.cms) : '—'} />
              {(!sitio.cms || sitio.cms === 'DOOHMAIN') && (
                // 22/10 · el id que SE USA, aunque no esté escrito en la ficha:
                // «La decide el servidor» escondía cuál, y una pantalla publicada
                // por el mapa del servidor parecía no tener ninguno.
                <Caracteristica
                  icon={<Monitor className="h-4 w-4" />}
                  label={t('comercial.ficha.id-doohmain')}
                  valor={
                    sitio.doohmainEfectiva
                      ? `${sitio.doohmainEfectiva} · ${textoOrigenDoohmain(sitio.doohmainOrigen ?? null, idioma)}`
                      : textoOrigenDoohmain(null, idioma)
                  }
                  mono={!!sitio.doohmainEfectiva}
                />
              )}
            </dl>
          )}

          {/* Comercialización (Network) */}
          <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-border pt-2.5 text-[13px]">
            <Caracteristica
              icon={<Network className="h-4 w-4" />}
              label={t('comercial.comun.comercializacion')}
              valor={sitio.comercializacion === 'PROGRAMATICO' ? t('comercial.comun.programatico') : t('comercial.comun.tradicional')}
            />
            <Caracteristica
              icon={<Share2 className="h-4 w-4" />}
              label={t('comercial.ficha.en-network')}
              valor={sitio.enNetwork ? t('comercial.comun.si') : t('comercial.comun.no')}
            />
          </dl>
        </div>

        {/* Inteligencia artificial — cámara real de Space Eye (reemplaza la
            imagen de demostración). Se sincroniza por codigo_proveedor. */}
        <SpaceEyeVision sitioId={sitio.id} sitioNombre={sitio.nombre} />

        {/* Datos comerciales (interno — el portal no muestra financieros) */}
        <div>
          <h4 className="mb-2 text-[13px] font-medium text-ink">{t('comercial.ficha.datos-comerciales')}</h4>
          <div className="space-y-2">
            {/* `sitio.unidad` es el CODIGO de la unidad («mensual») y en espanol se
                pinta tal cual, como siempre. En otro idioma, su nombre en
                minusculas («monthly»); las que llevan sigla («CPS · …») se
                dejan como estan (costura, 2026-11-02). */}
            <DatoComercial
              label={t('comercial.ficha.tarifa-publicada', {
                unidad:
                  idioma === 'es'
                    ? sitio.unidad
                    : etiquetaUnidad(sitio.unidad, idioma).includes('·')
                    ? etiquetaUnidad(sitio.unidad, idioma)
                    : etiquetaUnidad(sitio.unidad, idioma).toLowerCase(),
              })}
              valor={formatMonto(sitio.tarifaPublicada, idioma)}
            />
            {/* El costo es la renta ATRIBUIDA a esta pantalla, la misma cifra que
                usa el P&L (`rentaAtribuidaPorSitio`, vía useMargenPorSitio). Antes
                aquí se restaba `costoCompra`, que nadie más usaba: la ficha y el
                P&L mostraban dos márgenes distintos del mismo espacio (ADR 0006). */}
            <DatoComercial
              label={t('comercial.ficha.renta-mensual')}
              valor={
                sitio.propio
                  ? t('comercial.ficha.propia-sin-renta')
                  : cargandoMargen ? '—' : margenSitio?.tieneContrato ? formatMonto(rentaMensual, idioma) : t('comercial.ficha.sin-contrato-activo')
              }
            />
            {(() => {
              // v0.12.3 · una pantalla PROPIA no paga renta: su costo es luz +
              // operación, que no se conocen de antemano. El margen real sale en
              // Reportes, donde sí entran los recibos de luz y las OT.
              if (sitio.propio) {
                return (
                  <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-900">
                    {interpolarNodos(t('comercial.ficha.propia.aviso'), { reportes: <b>{t('comercial.ficha.propia.reportes')}</b> })}
                  </div>
                )
              }
              if (cargandoMargen) return null
              if (!margenSitio?.tieneContrato) {
                return (
                  <div className="rounded-md border border-border bg-surface-2 px-3 py-2 text-[12px] text-muted">
                    {interpolarNodos(t('comercial.ficha.sin-contrato.aviso'), {
                      arrendadores: <b className="text-ink">{t('comercial.ficha.arrendadores')}</b>,
                    })}
                  </div>
                )
              }
              const margen = sitio.tarifaPublicada - rentaMensual
              const pct = sitio.tarifaPublicada > 0 ? (margen / sitio.tarifaPublicada) * 100 : 0
              const color = pct >= 30 ? 'text-success' : pct >= 10 ? 'text-ink' : 'text-error'
              return (
                <div className="flex items-center justify-between rounded-md border border-border bg-surface-2 px-3 py-2">
                  <span className="text-[12px] text-muted">{t('comercial.ficha.margen')}</span>
                  <span className={`demo-num text-sm font-semibold ${color}`}>
                    {formatMonto(margen, idioma)} · {pct.toFixed(0)}%
                  </span>
                </div>
              )
            })()}
          </div>

          {/* Tarifas por unidad de venta (`sitio_modalidades`).
              Hasta el 2026-09-28 esto era SOLO lectura y la única forma de poner
              una tarifa de spoteo era importar un CSV. Ahora se editan aquí.
              La sección se pinta aunque no haya ninguna, para que una pantalla
              sin modalidades tenga por dónde empezar: si solo apareciera cuando
              ya hay alguna, el caso de la primera no tendría puerta. */}
          {(modalidades.length > 0 || puedeTocarInventario) && (
            <div className="mt-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[12px] font-medium text-ink">
                  {t('comercial.ficha.tarifas-unidad')} {modalidades.length > 0 && `(${modalidades.length})`}
                </span>
                {puedeTocarInventario && (
                  <button
                    type="button"
                    onClick={() => setModalidadesOpen(true)}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-info hover:underline"
                  >
                    <Pencil className="h-3 w-3" /> {t('comercial.comun.editar')}
                  </button>
                )}
              </div>
              {modalidades.length > 0 ? (
                <ul className="divide-y divide-border rounded-md border border-border">
                  {modalidades.map((m, i) => (
                    <li key={i} className="flex items-center justify-between px-3 py-1.5 text-[12px]">
                      <span className="capitalize text-ink">{nombreUnidad(m.unidad, idioma)}</span>
                      <span className="demo-num text-muted">{formatMonto(m.tarifaPublicada, idioma)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="rounded-md border border-border bg-surface-2 px-3 py-2 text-[12px] text-muted">
                  {t('comercial.ficha.tarifas-unidad.vacio')}
                </div>
              )}
            </div>
          )}

          {/* REJILLA-01 · tarifas por FRANJA y TEMPORADA (ADR 0039, Fase 1).
              Solo se ofrece a quien puede tocar inventario, igual que el cuadro
              de arriba, y el texto de cuando está vacía dice que eso es NORMAL:
              «sin capturar» aquí no es un dato que falte, es la pantalla
              vendiéndose como se ha vendido siempre. */}
          {puedeTocarInventario && (
            <div className="mt-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[12px] font-medium text-ink">
                  {t('comercial.ficha.tarifas-franja')} {rejillaFilas > 0 && `(${rejillaFilas})`}
                </span>
                <button
                  type="button"
                  onClick={() => setRejillaOpen(true)}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-info hover:underline"
                >
                  <Pencil className="h-3 w-3" /> {t('comercial.comun.editar')}
                </button>
              </div>
              {rejillaFilas === 0 && (
                <div className="rounded-md border border-border bg-surface-2 px-3 py-2 text-[12px] text-muted">
                  {t('comercial.ficha.tarifas-franja.vacio')}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Propietario y renta (cada cuándo se le paga) */}
        <div>
          <h4 className="mb-2 text-[13px] font-medium text-ink">{t('comercial.ficha.arrendador-renta')}</h4>
          {tienePropRenta ? (
            <div className="space-y-2.5">
              <div className="flex items-start gap-2.5 rounded-md border border-border bg-surface-2 p-3">
                <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-ink">{propietarioEfectivo?.nombre ?? t('comercial.ficha.arrendador-sin-asignar')}</div>
                  <div className="text-[11px] text-muted">
                    {[propietarioEfectivo?.telefono, propietarioEfectivo?.email].filter(Boolean).join(' · ') || t('comercial.ficha.arrendador-del-predio')}
                  </div>
                </div>
                {contrato && (
                  <StatusBadge tono={CONTRATO_TONO[contrato.estatus]} className="ml-auto shrink-0">
                    {t(CLAVE_CONTRATO_ESTATUS[contrato.estatus])}
                  </StatusBadge>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13px]">
                <Caracteristica icon={<Wallet className="h-4 w-4" />} label={t('comercial.ficha.renta')} valor={rentaEfectiva != null ? formatMonto(rentaEfectiva, idioma) : '—'} mono />
                <Caracteristica icon={<Repeat className="h-4 w-4" />} label={t('comercial.ficha.periodicidad')} valor={periodicidadEfectiva ? periodicidadLabel(periodicidadEfectiva, '—', idioma) : '—'} />
                {contrato && (
                  <Caracteristica
                    icon={<CalendarClock className="h-4 w-4" />}
                    label={t('comercial.ficha.vigencia')}
                    valor={`${formatFecha(contrato.fechaInicio, idioma)} – ${contrato.fechaFin ? formatFecha(contrato.fechaFin, idioma) : t('comercial.ficha.por-definir')}`}
                    mono
                  />
                )}
                {contrato && (
                  <Caracteristica
                    icon={<Repeat className="h-4 w-4" />}
                    label={t('comercial.ficha.renovacion')}
                    valor={contrato.autoRenovable ? t('comercial.ficha.renovacion.automatica') : t('comercial.ficha.renovacion.manual')}
                  />
                )}
              </dl>

              {/* Estado de pagos (solo si hay contrato con calendario de pagos) */}
              {contrato && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-[12px]">
                  <span className="inline-flex items-center gap-1.5 text-muted">
                    {t('comercial.ficha.ultimo-pago')}
                    <span className="demo-num text-ink">{ultimoPago?.fechaPago ? formatFecha(ultimoPago.fechaPago, idioma) : '—'}</span>
                  </span>
                  {proximoPago ? (
                    <span className="inline-flex items-center gap-1.5 text-muted">
                      {t('comercial.ficha.proximo')} <span className="text-ink">{formatFecha(proximoPago.periodo, idioma)}</span>
                      <StatusBadge tono={PAGO_TONO[proximoPago.estatus]}>{t(CLAVE_PAGO_ESTATUS[proximoPago.estatus])}</StatusBadge>
                    </span>
                  ) : (
                    <span className="text-muted">{t('comercial.ficha.sin-pagos')}</span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p className="text-[12px] text-muted">
              {sitio.propio
                ? t('comercial.ficha.propia.sin-renta')
                : t('comercial.ficha.sin-renta')}
            </p>
          )}
        </div>

        {/* Dirección */}
        <div>
          <h4 className="mb-1.5 text-[13px] font-medium text-ink">{t('comercial.comun.ubicacion')}</h4>
          <dl className="space-y-1.5 text-[13px]">
            <div>
              <dt className="text-[11px] text-muted">{t('comercial.comun.direccion-comercial')}</dt>
              <dd className="text-ink">{sitio.direccionComercial}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-muted">{t('comercial.comun.direccion-predio')}</dt>
              <dd className="text-ink">{sitio.direccionPredio}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-muted">{t('comercial.ficha.coordenadas')}</dt>
              <dd className="demo-num text-ink">{sitio.lat.toFixed(4)}, {sitio.lng.toFixed(4)}</dd>
            </div>
          </dl>
        </div>

        {/* Disponibilidad por fechas */}
        <div>
          <h4 className="mb-2 text-[13px] font-medium text-ink">{t('comercial.comun.disponibilidad')}</h4>
          <CalendarioDisponibilidad rangos={rangos} />
        </div>
      </div>

      <EditarSitioDialog sitio={sitio} open={editOpen} onClose={() => setEditOpen(false)} />

      <ModalidadesDialog
        sitio={sitio}
        open={modalidadesOpen}
        onClose={() => setModalidadesOpen(false)}
      />

      {/* REJILLA-01 · las tarifas por franja y temporada, en su propio cuadro y
          con su propio candado. Aparte del de arriba a propósito: `sitio_
          modalidades` se PISA al reimportar y `sitio_tarifas` NUNCA se pisa en
          bloque, y un solo formulario obligaría a que un botón sirviera para las
          dos semánticas. Ver la cabecera de `RejillaDialog`. */}
      <RejillaDialog
        sitio={sitio}
        open={rejillaOpen}
        onClose={() => setRejillaOpen(false)}
      />

      <Modal
        open={pausaOpen}
        onOpenChange={(v) => { if (!v) cerrarPausa() }}
        title={t('comercial.ficha.pausar-legal')}
        subtitle={sitio.nombre}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={cerrarPausa}>{t('comun.cancelar')}</Button>
            <Button variant="danger" size="sm" disabled={pausando} onClick={pausar}>
              {pausando ? t('comercial.ficha.pausar.pausando') : t('comercial.ficha.pausar.boton')}
            </Button>
          </div>
        }
      >
        <div className="space-y-2">
          <p className="text-[12px] text-muted">
            {t('comercial.ficha.pausar.ayuda')}
          </p>
          <Campo label={t('comercial.ficha.pausar.motivo')} obligatorio falta={obPausa.falta('motivoPausa')}>
            <textarea
              value={motivoPausa}
              onChange={(e) => setMotivoPausa(e.target.value)}
              rows={3}
              placeholder={t('comercial.ficha.pausar.motivo-ej')}
              className={inputCls}
              autoFocus
            />
          </Campo>
        </div>
      </Modal>

      <Modal
        open={reubicarOpen}
        onOpenChange={(v) => { if (!v) cerrarReubicar() }}
        title={t('comercial.ficha.reubicar.titulo')}
        subtitle={sitio.nombre}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={cerrarReubicar}>{t('comun.cancelar')}</Button>
            <Button size="sm" disabled={reubicando} onClick={reubicar}>
              {reubicando ? t('comercial.ficha.reubicar.reubicando') : t('comercial.ficha.reubicar')}
            </Button>
          </div>
        }
      >
        <div className="space-y-2">
          <p className="text-[12px] text-muted">
            {t('comercial.ficha.reubicar.ayuda')}
          </p>
          <Campo label={t('comercial.ficha.reubicar.destino')} obligatorio falta={obReubicar.falta('predioDestino')}>
            <select value={predioDestino} onChange={(e) => setPredioDestino(e.target.value)} className={inputCls}>
              <option value="">{t('comercial.ficha.reubicar.elige')}</option>
              {(predios ?? [])
                .filter((p) => p.id !== sitio.predioId)
                .map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </Campo>
        </div>
      </Modal>

      {/* B7 · borrar una pantalla no se deshace: se escribe su nombre para
          confirmar. No es fricción por gusto — obliga a LEER cuál es, que es
          justo lo que un clic reflejo sobre un botón rojo no hace. */}
      <ConfirmDialog
        open={borrarOpen}
        onOpenChange={(v) => {
          // Cerrarlo OLVIDA lo tecleado. Si no, reabrirlo para otra pantalla
          // llegaría con la contraseña puesta de la vez anterior.
          if (!v) candado.olvidar()
          setBorrarOpen(v)
        }}
        title={t('comercial.ficha.eliminar.titulo', { nombre: sitio.nombre })}
        confirmLabel={candado.reautenticando ? t('comercial.ficha.eliminar.confirmar') : t('comercial.ficha.eliminar.boton')}
        busy={borrando || candado.enviando}
        // Confirmar REPITE el borrado pendiente en vez de armar otro: `eliminar`
        // volvería a entrar sin contraseña y chocaría otra vez con el candado.
        onConfirm={candado.reautenticando ? () => void candado.reintentar() : eliminar}
        confirmDeshabilitado={candado.reautenticando && !candado.pass}
        confirmarEscribiendo={sitio.nombre}
      >
        {interpolarNodos(t('comercial.ficha.eliminar.texto'), {
          aviso: <span className="text-ink">{t('comercial.ficha.eliminar.aviso')}</span>,
        })}
        {/* B38 · el campo va AQUÍ, dentro del cuadro que ya existía, y no en uno
            nuevo encima: lo que se confirma —el nombre tecleado y el aviso de que
            no se puede deshacer— tiene que seguir a la vista mientras se teclea
            la contraseña. */}
        <PasoContrasena candado={candado} onEnter={() => void candado.reintentar()} />
      </ConfirmDialog>
    </Sheet>
  )
}

const TIPOS: TipoMedio[] = [
  'ESPECTACULAR', 'PANTALLA_DIGITAL', 'PUENTE_PEATONAL', 'MOBILIARIO_URBANO', 'MURAL', 'VALLA', 'OTRO',
]
const ESTATUS: { v: string; label: ClaveTexto }[] = [
  { v: 'DISPONIBLE', label: 'comercial.editar.estatus.disponible' },
  { v: 'RESERVADO', label: 'comercial.editar.estatus.reservado' },
  { v: 'OCUPADO', label: 'comercial.editar.estatus.ocupado' },
  { v: 'BLOQUEADO', label: 'comercial.editar.estatus.bloqueado' },
]
// Vista = dirección cardinal hacia la que apunta la pantalla (reemplaza a
// "Orientación"). Los ocho rumbos de la rosa de los vientos. El VALOR que se
// guarda es la palabra en español (es un dato, ya hay filas con él); lo que se
// traduce es solo lo que se pinta.
const VISTAS_CARDINALES = [
  'Norte', 'Sur', 'Este', 'Oeste', 'Noreste', 'Noroeste', 'Sureste', 'Suroeste',
]
const VISTA_CLAVE: Record<string, ClaveTexto> = {
  Norte: 'comercial.vista.norte',
  Sur: 'comercial.vista.sur',
  Este: 'comercial.vista.este',
  Oeste: 'comercial.vista.oeste',
  Noreste: 'comercial.vista.noreste',
  Noroeste: 'comercial.vista.noroeste',
  Sureste: 'comercial.vista.sureste',
  Suroeste: 'comercial.vista.suroeste',
}
const inputCls =
  'w-full rounded border border-border-strong bg-surface px-2.5 py-2 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent'

// ============================================================================
//  Las tarifas por UNIDAD DE VENTA de una pantalla, editables desde la ficha.
// ----------------------------------------------------------------------------
//  Hasta el 2026-09-28 `sitio_modalidades` solo se escribía importando un
//  archivo: la ficha las ENSEÑABA y ningún formulario las mandaba. Para poner
//  una tarifa de spoteo había que preparar un CSV, que es una respuesta que no
//  se le puede dar a un dueño que pregunta «¿puedo vender por spot?».
//
//  TRES DECISIONES QUE NO SON DE ADORNO:
//
//  1 · Se manda un DIFF (`guardar` + `quitar`), no la lista entera. El servidor
//      no borra lo que no viene (`actualizarModalidades`, `sitios-repo.ts`), así
//      que mandar solo lo tocado evita que dos personas editando la misma
//      pantalla se pisen las tarifas que ninguna de las dos cambió.
//  2 · Quitar viaja como BAJA, no como tarifa en cero. Un 0 no es «ya no se
//      vende así»: es «se regala», y la pantalla seguiría ofreciéndose.
//  3 · El selector de «añadir» solo ofrece lo que esta pantalla ADMITE y no
//      tiene todavía. La regla de la pantalla fija la impone el servidor
//      (`lib/modalidades.ts`, la misma que el importador); aquí solo se evita
//      ofrecer algo que va a ser rechazado.
//
//  La contraseña va DENTRO del cuadro, que es la regla de `ui/candado.tsx`: la
//  acción tiene cuadro propio, así que no hace falta que el 403 abra otro.
// ============================================================================
function ModalidadesDialog({ sitio, open, onClose }: { sitio: Sitio; open: boolean; onClose: () => void }) {
  const { t, idioma } = useIdioma()
  const previas = sitio.modalidadesDetalle ?? []
  // Las tarifas se editan como TEXTO y no como número: un `<input type=number>`
  // controlado con `Number('')` convierte un campo vacío en 0, y un 0 aquí es un
  // precio. Se convierte al construir el diff.
  const [tarifas, setTarifas] = useState<Record<string, string>>({})
  const [quitadas, setQuitadas] = useState<string[]>([])
  const [nuevas, setNuevas] = useState<{ unidad: string; tarifa: string }[]>([])
  const [porAnadir, setPorAnadir] = useState('')
  const [enviando, setEnviando] = useState(false)
  const candado = useCandado()

  // Las que esta pantalla admite: el mismo criterio que el servidor, importado
  // del módulo compartido para que no puedan divergir.
  const admitidas = (UNIDADES_VENTA as readonly string[]).filter(
    (u) => !motivoModalidadInvalida(u, sitio.exhibicion),
  )

  // Reinicia al abrir o al cambiar de pantalla: reabrir no debe traer puesto lo
  // que se tecleó y no se guardó la vez anterior.
  useEffect(() => {
    const t: Record<string, string> = {}
    for (const m of sitio.modalidadesDetalle ?? []) t[m.unidad] = String(m.tarifaPublicada ?? 0)
    setTarifas(t)
    setQuitadas([])
    setNuevas([])
    setPorAnadir('')
    candado.olvidar()
    // `candado` se recrea en cada render; meterlo en las dependencias volvería a
    // limpiar el formulario en cada tecla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sitio.id, open])

  // Lo que ya está puesto (o a punto de estarlo) no se vuelve a ofrecer: el
  // índice `unique (sitio_id, unidad)` lo impediría y el servidor rechaza la
  // unidad repetida, pero ofrecerla sería invitar a un error evitable.
  const yaPuestas = new Set([...previas.map((m) => m.unidad), ...nuevas.map((n) => n.unidad)])
  const disponibles = admitidas.filter((u) => !yaPuestas.has(u))

  function anadir() {
    if (!porAnadir) return
    setNuevas((n) => [...n, { unidad: porAnadir, tarifa: '' }])
    setPorAnadir('')
  }

  async function guardar() {
    if (!obNuevas.validar()) return
    setEnviando(true)
    // Bloque sin `try`: `candado.ejecutar` DEVUELVE el fallo en vez de lanzarlo
    // (lo entrega por `alFallar`). Mismo criterio que `EditarSitioDialog`.
    {
      const guardarLista: { unidad: string; tarifaPublicada: number }[] = []
      // Solo las que de verdad cambiaron: reescribir una tarifa con su mismo
      // valor deja su fila en `registrarAccion` y el historial pasaría a decir
      // que se tocó algo que nadie tocó.
      for (const m of previas) {
        if (quitadas.includes(m.unidad)) continue
        const texto = (tarifas[m.unidad] ?? '').trim()
        if (texto === '') continue
        const valor = Number(texto)
        if (!Number.isFinite(valor)) continue
        if (valor !== m.tarifaPublicada) guardarLista.push({ unidad: m.unidad, tarifaPublicada: valor })
      }
      for (const n of nuevas) {
        const valor = Number(n.tarifa.trim())
        if (!n.unidad || n.tarifa.trim() === '' || !Number.isFinite(valor)) continue
        guardarLista.push({ unidad: n.unidad, tarifaPublicada: valor })
      }

      if (!guardarLista.length && !quitadas.length) {
        onClose()
        setEnviando(false)
        return
      }
      // El diff se arma UNA vez y `useCandado` se lo queda: confirmar con la
      // contraseña repite ESTE cambio en vez de releer el formulario, que el
      // usuario pudo tocar mientras tecleaba.
      await candado.ejecutar({
        guardar: () => actualizarModalidadesApi(sitio.id, { guardar: guardarLista, quitar: quitadas }),
        alLograr: () => {
          toast.success(t('comercial.tarifas.guardadas'))
          onClose()
        },
        alFallar: (m) => toast.error(m),
        mensajeSiFalla: t('comercial.tarifas.error'),
      })
    }
    setEnviando(false)
  }

  // OBLIG-01 · una unidad recién añadida necesita su tarifa (`modalidadSchema`,
  // `lib/server/sitios-controller.ts:102-111`). Vacía ya no apaga el botón: se
  // pulsa y se pinta en rojo la fila que falta. La que no se entiende ('NaN') sí
  // lo apaga, porque eso es formato y no un hueco.
  const obNuevas = useObligatorios(
    Object.fromEntries(nuevas.map((n) => [n.unidad, n.tarifa])),
    nuevas.map((n) => n.unidad),
  )
  const nuevaInvalida = nuevas.some((n) => n.tarifa.trim() !== '' && !Number.isFinite(Number(n.tarifa)))
  // Una tarifa YA puesta que no se entiende llega como 'NaN' (CampoCifra), y
  // `guardar` se la salta (`!Number.isFinite → continue`): se guardaría todo lo
  // demás y ESA tarifa se quedaría como estaba sin que nadie lo notara.
  const previaInvalida = previas.some((m) => !quitadas.includes(m.unidad) && tarifas[m.unidad] === CRUDO_INVALIDO)

  return (
    <Modal
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          candado.olvidar()
          onClose()
        }
      }}
      title={t('comercial.tarifas.titulo')}
      subtitle={sitio.nombre}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={candado.enviando}>
            {t('comun.cancelar')}
          </Button>
          <Button
            size="sm"
            disabled={
              enviando ||
              candado.enviando ||
              nuevaInvalida ||
              previaInvalida ||
              (candado.reautenticando && !candado.pass)
            }
            onClick={candado.reautenticando ? () => void candado.reintentar() : guardar}
          >
            {enviando || candado.enviando
              ? t('comercial.comun.guardando')
              : candado.reautenticando
                ? t('comercial.comun.confirmar-guardar')
                : t('comercial.tarifas.guardar')}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <PasoContrasena candado={candado} onEnter={() => void candado.reintentar()} />

        <p className="text-[12px] text-muted">
          {t('comercial.tarifas.ayuda')}
          {!admitidas.includes('spot') &&
            interpolarNodos(t('comercial.tarifas.fija'), {
              fija: <b className="text-ink">{t('comercial.tarifas.fija.palabra')}</b>,
            })}
        </p>

        {previas.length === 0 && nuevas.length === 0 && (
          <div className="rounded-md border border-border bg-surface-2 px-3 py-2 text-[12px] text-muted">
            {t('comercial.tarifas.vacio')}
          </div>
        )}

        {previas.map((m) => {
          const quitada = quitadas.includes(m.unidad)
          return (
            <div key={m.unidad} className="flex items-center gap-2">
              <span className={`w-44 shrink-0 text-[13px] capitalize ${quitada ? 'text-muted line-through' : 'text-ink'}`}>
                {nombreUnidad(m.unidad, idioma)}
              </span>
              <CampoCifra
                valor={tarifas[m.unidad] ?? ''}
                disabled={quitada}
                mostrarError={false}
                onCambio={(crudo) => setTarifas((t) => ({ ...t, [m.unidad]: crudo }))}
                className={`${inputCls} flex-1 disabled:opacity-50`}
              />
              <button
                type="button"
                title={quitada ? t('comercial.tarifas.conservar') : t('comercial.tarifas.dejar')}
                onClick={() =>
                  setQuitadas((q) => (q.includes(m.unidad) ? q.filter((u) => u !== m.unidad) : [...q, m.unidad]))
                }
                className="shrink-0 rounded p-1.5 text-muted hover:bg-surface-2 hover:text-ink"
              >
                {quitada ? <Undo2 className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
              </button>
            </div>
          )
        })}

        {nuevas.map((n, i) => (
          // Fila sin etiqueta de `Campo` (el nombre de la unidad hace de
          // etiqueta a la izquierda): lleva el `data-falta` a mano, que es lo
          // que pinta el borde rojo en `globals.css`.
          <div
            key={`nueva-${n.unidad}`}
            data-falta={obNuevas.falta(n.unidad) ? 'true' : undefined}
            className="flex items-center gap-2"
          >
            <span className={`w-44 shrink-0 text-[13px] capitalize ${obNuevas.falta(n.unidad) ? 'text-error' : 'text-ink'}`}>
              {nombreUnidad(n.unidad, idioma)}
              <span aria-hidden="true" className="ml-0.5 text-error">*</span>
              <span className="sr-only">{t('comercial.comun.obligatorio')}</span>
            </span>
            <CampoCifra
              autoFocus
              placeholder={t('comercial.tarifas.tarifa')}
              valor={n.tarifa}
              mostrarError={false}
              onCambio={(crudo) =>
                setNuevas((prev) => prev.map((x, j) => (j === i ? { ...x, tarifa: crudo } : x)))
              }
              className={`${inputCls} flex-1`}
            />
            <button
              type="button"
              title={t('comercial.tarifas.quitar')}
              onClick={() => setNuevas((prev) => prev.filter((_, j) => j !== i))}
              className="shrink-0 rounded p-1.5 text-muted hover:bg-surface-2 hover:text-ink"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}

        {obNuevas.intento && obNuevas.faltan.length > 0 && (
          <p role="alert" className="text-[11px] text-error">
            {t('comercial.tarifas.falta')}
          </p>
        )}
        {(previaInvalida || nuevas.some((n) => n.tarifa === CRUDO_INVALIDO)) && (
          <p className="text-[11px] text-error">
            {t('comercial.tarifas.no-se-entiende', { ejemplo: ejemploCifra('15,000.50', idioma) })}
          </p>
        )}

        {disponibles.length > 0 && (
          <div className="flex items-center gap-2 border-t border-border pt-3">
            <select
              value={porAnadir}
              onChange={(e) => setPorAnadir(e.target.value)}
              className={`${inputCls} flex-1`}
            >
              <option value="">{t('comercial.tarifas.anadir-unidad')}</option>
              {disponibles.map((u) => (
                <option key={u} value={u} className="capitalize">{nombreUnidad(u, idioma)}</option>
              ))}
            </select>
            <Button variant="success" size="sm" onClick={anadir} disabled={!porAnadir}>
              {t('comercial.tarifas.anadir')}
            </Button>
          </div>
        )}
      </div>
    </Modal>
  )
}

// Exportado para `lib/i18n/cifras-formularios.test.ts` (B79): se monta sin la ficha.
export function EditarSitioDialog({ sitio, open, onClose }: { sitio: Sitio; open: boolean; onClose: () => void }) {
  const { t, idioma } = useIdioma()
  // Una pantalla digital tiene inventario de slots editable.
  const digital =
    sitio.esRotativo ||
    sitio.exhibicion === 'digital' ||
    sitio.exhibicion === 'rotativo' ||
    sitio.tipoMedio === 'PANTALLA_DIGITAL'
  const arrendadores = useArrendadores()
  const [nombre, setNombre] = useState(sitio.nombre)
  const [tipoMedio, setTipoMedio] = useState<TipoMedio>(sitio.tipoMedio)
  const [alcaldia, setAlcaldia] = useState(sitio.alcaldia ?? '')
  const [direccionComercial, setDireccionComercial] = useState(sitio.direccionComercial ?? '')
  const [tarifa, setTarifa] = useState(String(sitio.tarifaPublicada ?? 0))
  const [estatusComercial, setEstatusComercial] = useState(sitio.estatusComercial)
  const [vista, setVista] = useState(sitio.vista ?? '')
  const [arrendadorSel, setArrendadorSel] = useState(sitio.arrendadorId ?? '')
  const [slots, setSlots] = useState(sitio.totalSpots != null ? String(sitio.totalSpots) : '')
  // ADR 0008 · cupo de clientes de ESTA pantalla. Vacío = sin cupo propio, cae
  // al default global (que se muestra como placeholder para no editar a ciegas).
  const [cupoClientes, setCupoClientes] = useState(sitio.maxClientes != null ? String(sitio.maxClientes) : '')
  const cupoGlobal = useConfigNegocio()?.maxClientesPantalla ?? null
  const [duracionSlot, setDuracionSlot] = useState(sitio.duracionSpotSeg != null ? String(sitio.duracionSpotSeg) : '')
  const [notas, setNotas] = useState(sitio.notas ?? '')
  // Detalles técnicos (características físicas + specs DOOH). Editables con las
  // mismas restricciones: permiso comercial/crear; la renta sigue fuera (contrato).
  const [ancho, setAncho] = useState(sitio.ancho != null ? String(sitio.ancho) : '')
  const [alto, setAlto] = useState(sitio.alto != null ? String(sitio.alto) : '')
  const [caras, setCaras] = useState(sitio.caras != null ? String(sitio.caras) : '')
  const [tipoEstructura, setTipoEstructura] = useState(sitio.tipoEstructura ?? '')
  const [tramo, setTramo] = useState(sitio.tramo ?? '')
  const [iluminado, setIluminado] = useState(sitio.iluminado)
  const [resolucionPx, setResolucionPx] = useState(sitio.resolucionPx ?? '')
  const [tipoContenido, setTipoContenido] = useState<string>(sitio.tipoContenido ?? '')
  const [spotsPorHora, setSpotsPorHora] = useState(sitio.spotsPorHora != null ? String(sitio.spotsPorHora) : '')
  const [horario, setHorario] = useState(sitio.horario ?? '')
  const [cms, setCms] = useState<string>(sitio.cms ?? '')
  // 13/10 · a qué pantalla de DOOHmain se publica. Antes solo se podía decir en
  // el `.env` del servidor (DOOHMAIN_SCREEN_MAP). Las sugerencias son las
  // pantallas que ve la cuenta; si DOOHmain no contesta, se escribe a mano.
  const [doohmainPantalla, setDoohmainPantalla] = useState(sitio.doohmainPantalla ?? '')
  // v0.12.3 · pantalla PROPIA (sin renta ni contrato). Es cambio sensible: mueve el costo.
  const [propio, setPropio] = useState(sitio.propio === true)
  const [pantallasDm, setPantallasDm] = useState<{ habilitado: boolean; pantallas: string[]; error?: string } | null>(null)
  const [enviando, setEnviando] = useState(false)
  // B38 · el `guardar` de abajo manda un DIFF, así que solo dispara el candado
  // cuando el diff toca tarifa, costo o arrendador (`CAMPOS_SENSIBLES` en
  // `app/api/sitios/[id]/route.ts:15-19`). Cuando lo disparaba, el 403 salía por
  // un `toast.error` —efímero— y el cuadro se quedaba abierto con todo el
  // formulario lleno y ningún sitio donde teclear la clave. El campo va DENTRO,
  // que es la regla, y el toast se queda para lo demás.
  const candado = useCandado()

  // Reinicia el formulario al abrir o cambiar de sitio.
  useEffect(() => {
    setNombre(sitio.nombre)
    setTipoMedio(sitio.tipoMedio)
    setAlcaldia(sitio.alcaldia ?? '')
    setDireccionComercial(sitio.direccionComercial ?? '')
    setTarifa(String(sitio.tarifaPublicada ?? 0))
    setEstatusComercial(sitio.estatusComercial)
    setVista(sitio.vista ?? '')
    setArrendadorSel(sitio.arrendadorId ?? '')
    setSlots(sitio.totalSpots != null ? String(sitio.totalSpots) : '')
    setCupoClientes(sitio.maxClientes != null ? String(sitio.maxClientes) : '')
    setDuracionSlot(sitio.duracionSpotSeg != null ? String(sitio.duracionSpotSeg) : '')
    setNotas(sitio.notas ?? '')
    setAncho(sitio.ancho != null ? String(sitio.ancho) : '')
    setAlto(sitio.alto != null ? String(sitio.alto) : '')
    setCaras(sitio.caras != null ? String(sitio.caras) : '')
    setTipoEstructura(sitio.tipoEstructura ?? '')
    setTramo(sitio.tramo ?? '')
    setIluminado(sitio.iluminado)
    setResolucionPx(sitio.resolucionPx ?? '')
    setTipoContenido(sitio.tipoContenido ?? '')
    setSpotsPorHora(sitio.spotsPorHora != null ? String(sitio.spotsPorHora) : '')
    setHorario(sitio.horario ?? '')
    setCms(sitio.cms ?? '')
    setDoohmainPantalla(sitio.doohmainPantalla ?? '')
    setPropio(sitio.propio === true)
  }, [sitio.id, open])

  // La lista se pide al abrir, y solo para pantallas digitales: es una llamada
  // al SDK de DOOHmain, no algo que convenga hacer por cada ficha que se mira.
  useEffect(() => {
    if (!open || !digital || pantallasDm) return
    let vivo = true
    pantallasDoohmainApi().then((r) => vivo && setPantallasDm(r))
    return () => {
      vivo = false
    }
  }, [open, digital, pantallasDm])

  // OBLIG-01 · el nombre es el único obligatorio de la edición: el resto de
  // campos admite quedarse vacío (se manda como null o no se manda).
  const ob = useObligatorios({ nombre }, ['nombre'])
  // P-L2-1 · las medidas, las caras, el cupo y los slots son `EntradaCifra`:
  // en italiano llegan canónicos («12,9» → '12.9') o como 'NaN', y el 'NaN'
  // para aquí. Sin esto, `Number('NaN')` viajaría en el diff como NaN → null
  // en JSON y BORRARÍA el ancho guardado. En español e inglés es `false`.
  const medidaIlegible = [ancho, alto, caras, cupoClientes, ...(digital ? [slots, duracionSlot] : [])].some((x) =>
    cifraIlegible(x, idioma),
  )

  async function guardar() {
    if (!ob.validar()) return
    if (tarifa === CRUDO_INVALIDO || (digital && spotsPorHora === CRUDO_INVALIDO) || medidaIlegible) return
    setEnviando(true)
    // Bloque sin `try`: era uno, y el `catch` se retiró porque `candado.ejecutar`
    // DEVUELVE el fallo en vez de lanzarlo (lo enseña `alFallar`). Se conserva
    // como bloque a secas para no reindentar cien líneas de diff.
    {
      // Se manda SOLO lo que cambió (diff). Así, editar un detalle no financiero
      // no arrastra los campos de dinero y no dispara el candado del Dueño (que
      // solo aplica a tarifa/costo/arrendador). Restricciones intactas.
      const cambios: Record<string, unknown> = {}

      // Identidad / ubicación / estado
      if (nombre.trim() !== sitio.nombre) cambios.nombre = nombre.trim()
      if (tipoMedio !== sitio.tipoMedio) cambios.tipoMedio = tipoMedio
      if (alcaldia.trim() !== (sitio.alcaldia ?? '')) cambios.alcaldia = alcaldia.trim()
      if (direccionComercial.trim() !== (sitio.direccionComercial ?? '')) cambios.direccionComercial = direccionComercial.trim()
      if (estatusComercial !== sitio.estatusComercial) cambios.estatusComercial = estatusComercial
      if ((vista || null) !== (sitio.vista || null)) cambios.vista = vista || null
      if ((notas.trim() || null) !== (sitio.notas ?? null)) cambios.notas = notas.trim() || null

      // Características físicas
      const anchoNum = ancho.trim() === '' ? null : Number(ancho)
      if (anchoNum !== (sitio.ancho ?? null)) cambios.ancho = anchoNum
      const altoNum = alto.trim() === '' ? null : Number(alto)
      if (altoNum !== (sitio.alto ?? null)) cambios.alto = altoNum
      if (caras.trim() !== '') {
        const carasNum = Math.max(0, Math.round(Number(caras) || 0))
        if (carasNum !== sitio.caras) cambios.caras = carasNum
      }
      if (tipoEstructura.trim() !== (sitio.tipoEstructura ?? '')) cambios.tipoEstructura = tipoEstructura.trim()
      if (tramo.trim() !== (sitio.tramo ?? '')) cambios.tramo = tramo.trim()
      if (iluminado !== sitio.iluminado) cambios.iluminado = iluminado

      // Dinero (dispara el desbloqueo del Dueño): solo si de verdad cambió.
      const tarifaNum = Number(tarifa) || 0
      if (tarifaNum !== sitio.tarifaPublicada) {
        // Publicada y mensual sincronizadas (igual que en el alta).
        cambios.tarifaPublicada = tarifaNum
        cambios.tarifaMensual = tarifaNum
      }
      // `costoCompra` ya NO se edita aquí (ADR 0006). Era la puerta lateral del
      // costo: se movía con permiso de Comercial y sin candado, mientras que la
      // renta —el mismo dinero— exige el candado ESTRICTO del ADR 0001. El costo
      // del espacio se cambia donde vive: el contrato de arrendamiento.
      // Propietario/arrendador. La renta NO se edita aquí (vive en el contrato).
      if ((arrendadorSel || null) !== (sitio.arrendadorId ?? null)) cambios.arrendadorId = arrendadorSel || null

      // ADR 0008 · cupo de clientes. Vacío = quitar el cupo propio (vuelve al
      // global), NO cero: un cupo de 0 dejaría la pantalla invendible, y para
      // eso ya está el estatus BLOQUEADO.
      const cupoNum = cupoClientes.trim() === '' ? null : Math.max(1, Math.round(Number(cupoClientes) || 1))
      if (cupoNum !== (sitio.maxClientes ?? null)) cambios.maxClientes = cupoNum

      // Specs DOOH (solo digitales)
      if (digital) {
        if (slots.trim() !== '') {
          const nuevoTotal = Math.max(0, Math.round(Number(slots) || 0))
          if (nuevoTotal !== (sitio.totalSpots ?? null)) {
            // Ajusta los disponibles conservando los ya reservados.
            const reservados = Math.max(0, (sitio.totalSpots ?? 0) - (sitio.spotsDisponibles ?? 0))
            cambios.totalSpots = nuevoTotal
            cambios.spotsDisponibles = Math.max(0, nuevoTotal - reservados)
          }
        }
        if (duracionSlot.trim() !== '') {
          const dur = Math.max(0, Math.round(Number(duracionSlot) || 0))
          if (dur > 0 && dur !== (sitio.duracionSpotSeg ?? null)) cambios.duracionSpotSeg = dur
        }
        if ((resolucionPx.trim() || null) !== (sitio.resolucionPx ?? null)) cambios.resolucionPx = resolucionPx.trim() || null
        if ((tipoContenido || null) !== (sitio.tipoContenido ?? null)) cambios.tipoContenido = tipoContenido || null
        if (spotsPorHora.trim() !== '') {
          const sph = Math.max(0, Math.round(Number(spotsPorHora) || 0))
          if (sph !== (sitio.spotsPorHora ?? null)) cambios.spotsPorHora = sph
        }
        if ((horario.trim() || null) !== (sitio.horario ?? null)) cambios.horario = horario.trim() || null
        if ((cms || null) !== (sitio.cms ?? null)) cambios.cms = cms || null
        if ((doohmainPantalla.trim() || null) !== (sitio.doohmainPantalla ?? null)) {
          cambios.doohmainPantalla = doohmainPantalla.trim() || null
        }
      }
      if (propio !== (sitio.propio === true)) cambios.propio = propio

      if (Object.keys(cambios).length === 0) {
        onClose()
        setEnviando(false)
        return
      }
      // El diff se arma UNA vez y `useCandado` se lo queda: confirmar con la
      // contraseña repite ESTE cambio, no vuelve a leer el formulario.
      await candado.ejecutar({
        guardar: () => actualizarSitioApi(sitio.id, cambios),
        alLograr: onClose,
        alFallar: (m) => toast.error(m),
        mensajeSiFalla: t('comercial.comun.no-se-pudo-guardar'),
      })
    }
    setEnviando(false)
  }

  return (
    <Modal
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          // Cerrar OLVIDA lo tecleado: reabrir la ficha no debe traer la
          // contraseña puesta de la vez anterior.
          candado.olvidar()
          onClose()
        }
      }}
      title={t('comercial.editar.titulo')}
      subtitle={sitio.codigoProveedor}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={onClose}>{t('comun.cancelar')}</Button>
          {/* Confirmar REPITE el diff pendiente en vez de recalcularlo: `guardar`
              volvería a leer el formulario, que el usuario pudo tocar mientras
              tecleaba la contraseña. */}
          <Button
            size="sm"
            disabled={
              enviando ||
              candado.enviando ||
              // 'NaN' = la tarifa no se entiende (CampoCifra). Sin esto,
              // `Number(tarifa) || 0` la guardaría como CERO.
              tarifa === CRUDO_INVALIDO ||
              // Lo mismo con los slots por hora: `Number(x) || 0` los pondría en 0.
              (digital && spotsPorHora === CRUDO_INVALIDO) ||
              medidaIlegible ||
              (candado.reautenticando && !candado.pass)
            }
            onClick={candado.reautenticando ? () => void candado.reintentar() : guardar}
          >
            {enviando || candado.enviando
              ? t('comercial.comun.guardando')
              : candado.reautenticando
                ? t('comercial.comun.confirmar-guardar')
                : t('comercial.editar.guardar')}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {/* B38 · el campo, dentro del cuadro que ya existía. Arriba del todo a
            propósito: el formulario es largo y el pie está lejos. */}
        <PasoContrasena candado={candado} onEnter={() => void candado.reintentar()} />
        {/* v0.12.3 · pantalla PROPIA. Es un cambio sensible (pide contraseña):
            quita la renta del costo y cancela su contrato pendiente. Si tiene
            un contrato de renta vigente, el servidor pide terminarlo antes. */}
        <label className="flex items-start gap-2 rounded border border-border bg-surface-2 p-2 text-[13px] text-ink">
          <input type="checkbox" className="mt-0.5" checked={propio} onChange={(e) => setPropio(e.target.checked)} />
          <span>
            <span className="font-medium">{t('comercial.comun.pantalla-propia')}</span>
            <span className="block text-[11px] text-muted">
              {t('comercial.editar.propia.ayuda')}
            </span>
          </span>
        </label>
        <Campo label={t('comercial.comun.nombre')} obligatorio falta={ob.falta('nombre')}>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} className={inputCls} />
        </Campo>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Campo label={t('comercial.editar.tipo-medio')}>
            <select value={tipoMedio} onChange={(e) => setTipoMedio(e.target.value as TipoMedio)} className={inputCls}>
              {TIPOS.map((tm) => <option key={tm} value={tm}>{t(CLAVE_TIPO_MEDIO[tm])}</option>)}
            </select>
          </Campo>
          <Campo label={t('comercial.comun.disponibilidad')}>
            <select value={estatusComercial} onChange={(e) => setEstatusComercial(e.target.value as Sitio['estatusComercial'])} className={inputCls}>
              {ESTATUS.map((s) => <option key={s.v} value={s.v}>{t(s.label)}</option>)}
            </select>
          </Campo>
          <Campo label={t('comercial.editar.vista')}>
            <select value={vista} onChange={(e) => setVista(e.target.value)} className={inputCls}>
              <option value="">{t('comercial.editar.sin-definir')}</option>
              {VISTAS_CARDINALES.map((d) => <option key={d} value={d}>{t(VISTA_CLAVE[d])}</option>)}
              {/* Conserva un valor previo que no esté en la rosa de los vientos */}
              {vista && !VISTAS_CARDINALES.includes(vista) && <option value={vista}>{vista}</option>}
            </select>
          </Campo>
        </div>
        <Campo label={t('comercial.editar.alcaldia')}>
          <input value={alcaldia} onChange={(e) => setAlcaldia(e.target.value)} className={inputCls} />
        </Campo>
        <Campo label={t('comercial.comun.direccion-comercial')}>
          <input value={direccionComercial} onChange={(e) => setDireccionComercial(e.target.value)} className={inputCls} />
        </Campo>

        {/* Características físicas de la pantalla (detalles editables) */}
        <div className="rounded-md border border-border bg-surface-2 p-3">
          <div className="mb-2 text-[12px] font-medium text-ink">{t('comercial.comun.caracteristicas')}</div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Campo label={t('comercial.comun.ancho')}>
              <EntradaCifra type="number" inputMode="decimal" min={0} valor={ancho} onCambio={setAncho} decimales={2} minimo={0} className={`demo-num ${inputCls}`} />
            </Campo>
            <Campo label={t('comercial.comun.alto')}>
              <EntradaCifra type="number" inputMode="decimal" min={0} valor={alto} onCambio={setAlto} decimales={2} minimo={0} className={`demo-num ${inputCls}`} />
            </Campo>
            <Campo label={t('comercial.ficha.caras')}>
              <EntradaCifra type="number" inputMode="numeric" min={0} valor={caras} onCambio={setCaras} decimales={0} minimo={0} className={`demo-num ${inputCls}`} />
            </Campo>
            <Campo label={t('comercial.ficha.estructura')}>
              <input value={tipoEstructura} onChange={(e) => setTipoEstructura(e.target.value)} placeholder={t('comercial.editar.estructura-ej')} className={inputCls} />
            </Campo>
            <Campo label={t('comercial.ficha.tramo')}>
              <input value={tramo} onChange={(e) => setTramo(e.target.value)} className={inputCls} />
            </Campo>
            <Campo label={t('comercial.ficha.iluminado')}>
              <select value={iluminado ? 'si' : 'no'} onChange={(e) => setIluminado(e.target.value === 'si')} className={inputCls}>
                <option value="si">{t('comercial.comun.si')}</option>
                <option value="no">{t('comercial.comun.no')}</option>
              </select>
            </Campo>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          <Campo label={t('comercial.editar.tarifa')}>
            <CampoCifra valor={tarifa} onCambio={(crudo) => setTarifa(crudo)} className={`demo-num ${inputCls}`} />
          </Campo>
        </div>

        {/* Propietario/arrendador de la pantalla. La RENTA no se edita aquí: vive
            en el contrato del predio (módulo Arrendadores), que es su única
            fuente para el P&L. */}
        <div className="rounded-md border border-border bg-surface-2 p-3">
          <div className="mb-2 text-[12px] font-medium text-ink">{t('comercial.editar.arrendador')}</div>
          <Campo label={t('comercial.editar.arrendador')}>
            <select value={arrendadorSel} onChange={(e) => setArrendadorSel(e.target.value)} className={inputCls}>
              <option value="">{t('comercial.editar.sin-asignar')}</option>
              {(arrendadores ?? []).map((a) => (
                <option key={a.id} value={a.id}>{a.nombre}</option>
              ))}
            </select>
          </Campo>
          <p className="mt-2 text-[11px] text-muted">
            {t('comercial.editar.renta.ayuda')}
          </p>
        </div>
        {/* ADR 0008 · cupo de clientes. Fuera del bloque DOOH a propósito: aplica
            también a las fijas (una fija con cupo 1 no cambia de comportamiento,
            ya es exclusiva por fechas). No es capacidad técnica —eso son los
            slots— sino política comercial: cuántos anunciantes conviven. */}
        <div className="rounded-md border border-border bg-surface-2 p-3">
          <div className="mb-2 text-[12px] font-medium text-ink">{t('comercial.editar.cupo')}</div>
          <Campo label={t('comercial.editar.cupo.maximo')}>
            <EntradaCifra
              type="number"
              inputMode="numeric"
              min={1}
              valor={cupoClientes}
              onCambio={setCupoClientes}
              decimales={0}
              minimo={1}
              placeholder={cupoGlobal != null ? t('comercial.editar.cupo.global-ph', { n: cupoGlobal }) : t('comercial.editar.cupo.sin-limite')}
              className={`demo-num ${inputCls}`}
            />
          </Campo>
          <p className="mt-2 text-[11px] text-muted">
            {t('comercial.editar.cupo.ayuda', {
              vacio:
                cupoGlobal != null
                  ? t('comercial.editar.cupo.global', { n: cupoGlobal })
                  : t('comercial.editar.cupo.sin-global'),
            })}
            {sitio.clientesActivos != null &&
              sitio.clientesActivos > 0 &&
              interpolarNodos(t(sitio.clientesActivos === 1 ? 'comercial.editar.cupo.ahora.uno' : 'comercial.editar.cupo.ahora.otros'), {
                n: <span className="demo-num font-medium text-ink">{sitio.clientesActivos}</span>,
              })}
          </p>
        </div>
        {digital && (
          <div className="rounded-md border border-border bg-surface-2 p-3">
            <div className="mb-2 text-[12px] font-medium text-ink">{t('comercial.editar.dooh')}</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Campo label={t('comercial.editar.cantidad-slots')}>
                <EntradaCifra type="number" inputMode="numeric" min={0} valor={slots} onCambio={setSlots} decimales={0} minimo={0} placeholder={t('comercial.comun.ej', { valor: '12' })} className={`demo-num ${inputCls}`} />
              </Campo>
              <Campo label={t('comercial.editar.duracion-slot')}>
                <EntradaCifra type="number" inputMode="numeric" min={0} valor={duracionSlot} onCambio={setDuracionSlot} decimales={0} minimo={0} placeholder={t('comercial.comun.ej', { valor: '20' })} className={`demo-num ${inputCls}`} />
              </Campo>
              <Campo label={t('comercial.ficha.slots-hora')}>
                <CampoCifra decimales={0} valor={spotsPorHora} onCambio={(crudo) => setSpotsPorHora(crudo)} placeholder={t('comercial.comun.ej', { valor: '180' })} className={`demo-num ${inputCls}`} />
              </Campo>
              <Campo label={t('comercial.comun.resolucion-px')}>
                <input value={resolucionPx} onChange={(e) => setResolucionPx(e.target.value)} placeholder="1920x1080" className={inputCls} />
              </Campo>
              <Campo label={t('comercial.ficha.contenido')}>
                <select value={tipoContenido} onChange={(e) => setTipoContenido(e.target.value)} className={inputCls}>
                  <option value="">{t('comercial.editar.sin-definir')}</option>
                  <option value="VIDEO">{t('comercial.comun.video')}</option>
                  <option value="IMAGEN">{t('comercial.comun.imagen')}</option>
                </select>
              </Campo>
              <Campo label="CMS">
                <select value={cms} onChange={(e) => setCms(e.target.value)} className={inputCls}>
                  <option value="">{t('comercial.editar.sin-definir')}</option>
                  {Object.keys(CMS_LABEL).map((v) => <option key={v} value={v}>{cmsEtiqueta(t, v)}</option>)}
                </select>
              </Campo>
              {(cms === '' || cms === 'DOOHMAIN') && (
                <Campo label={t('comercial.ficha.id-doohmain')}>
                  <input
                    value={doohmainPantalla}
                    onChange={(e) => setDoohmainPantalla(e.target.value)}
                    list={`pantallas-doohmain-${sitio.id}`}
                    placeholder={
                      sitio.doohmainEfectiva && sitio.doohmainOrigen !== 'ficha'
                        ? t('comercial.editar.doohmain.hoy', {
                            id: sitio.doohmainEfectiva,
                            origen:
                              sitio.doohmainOrigen === 'mapa'
                                ? t('comercial.editar.doohmain.mapa')
                                : t('comercial.editar.doohmain.omision'),
                          })
                        : t('comercial.editar.doohmain.vacio')
                    }
                    className={inputCls}
                  />
                  {/* 22/10 · el campo vacío NO significa que no tenga: decía «la
                      decide el servidor» sin decir cuál, y se leía como que el id
                      se había perdido. */}
                  {!doohmainPantalla.trim() && sitio.doohmainEfectiva && sitio.doohmainOrigen !== 'ficha' && (
                    <span className="mt-1 block text-[11px] text-muted">
                      {interpolarNodos(t('comercial.editar.doohmain.al-publicar'), {
                        id: <span className="font-mono text-ink">{sitio.doohmainEfectiva}</span>,
                        origen: textoOrigenDoohmain(sitio.doohmainOrigen ?? null, idioma),
                      })}
                    </span>
                  )}
                  <datalist id={`pantallas-doohmain-${sitio.id}`}>
                    {(pantallasDm?.pantallas ?? []).map((p) => <option key={p} value={p} />)}
                  </datalist>
                  {pantallasDm?.habilitado && pantallasDm.error ? (
                    <span className="mt-1 block text-[11px] text-muted">
                      {t('comercial.editar.doohmain.error', { error: pantallasDm.error })}
                    </span>
                  ) : null}
                </Campo>
              )}
              <Campo label={t('comercial.ficha.horario')}>
                <input value={horario} onChange={(e) => setHorario(e.target.value)} placeholder={t('comercial.comun.ej', { valor: '06:00–24:00' })} className={inputCls} />
              </Campo>
            </div>
          </div>
        )}
        <Campo label={t('comercial.comun.notas')}>
          <textarea value={notas} onChange={(e) => setNotas(e.target.value)} rows={2} className={inputCls} />
        </Campo>
      </div>
    </Modal>
  )
}

function DatoComercial({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border pb-1.5 text-[13px] last:border-0">
      <span className="text-muted">{label}</span>
      <span className="demo-num text-ink">{valor}</span>
    </div>
  )
}

function Caracteristica({
  icon,
  label,
  valor,
  mono,
}: {
  icon: React.ReactNode
  label: string
  valor: string
  mono?: boolean
}) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 text-muted">{icon}</span>
      <div>
        <dt className="text-[11px] text-muted">{label}</dt>
        <dd className={mono ? 'demo-num text-ink' : 'text-ink'}>{valor}</dd>
      </div>
    </div>
  )
}
