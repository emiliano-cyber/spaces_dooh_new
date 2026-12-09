'use client'

import { monedaInstancia } from '@/lib/i18n/dinero'
import { useState } from 'react'
import { toast } from 'sonner'
import { UserRound, FileText, Monitor, Check, ChevronLeft, ChevronRight, Loader2, Paperclip, X } from 'lucide-react'
import { Button } from '@/components/demo/ui/Button'
import { CampoCifra } from '@/components/demo/ui/CampoCifra'
import { EntradaCifra } from '@/components/demo/ui/EntradaCifra'
import { Campo, useObligatorios } from '@/components/demo/ui/Campo'
import { CRUDO_INVALIDO, cifraIlegible, ejemploCifra } from '@/lib/captura-cifra'
import { useCandado, PasoContrasena } from '@/components/demo/ui/candado'
import { cn } from '@/lib/cn'
import { crearContratoConSitioApi, agregarPantallaAPredioApi } from '@/lib/data/estado-api'
import { useArrendadores, usePredios, useContratos, useSitios, formatMonto, formatFecha, type TipoMedio, type Sitio } from '@/lib/data/client'
import { useIdioma } from '@/lib/i18n/contexto'
import { interpolarNodos } from '@/lib/i18n/nodos'
import type { ClaveTexto } from '@/lib/i18n/diccionario'
import { textoMedio } from '@/components/demo/inventario/etiquetas'
import { PERIODICIDADES, periodicidadLabel } from '@/lib/renta-periodicidad'
import { inicioMinimoContrato } from '@/lib/contrato-vigencia'

// ============================================================================
//  ContratoWizard — alta guiada "arrendatario → contrato → pantalla".
//  El orden correcto del proceso: primero de quién se renta el espacio y en qué
//  condiciones (contrato, con fechas PASADAS permitidas para subir contratos ya
//  firmados), y al final se sube el inventario (pantalla o espectacular). Todo se
//  crea de forma atómica en el backend.
// ============================================================================

const inputCls =
  'h-9 w-full rounded border border-border-strong bg-surface px-3 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent'

// I18N (2026-11-02) · la etiqueta es una clave; su espanol es el de siempre.
const TIPO_PANTALLA: { v: TipoMedio; label: ClaveTexto }[] = [
  { v: 'ESPECTACULAR', label: 'inventario.tipo.espectacular' },
  { v: 'PANTALLA_DIGITAL', label: 'inventario.tipo.pantalla-digital' },
  { v: 'MURAL', label: 'inventario.tipo.muro' },
  { v: 'VALLA', label: 'inventario.tipo.valla' },
  { v: 'MOBILIARIO_URBANO', label: 'inventario.tipo.mobiliario' },
  { v: 'PUENTE_PEATONAL', label: 'inventario.tipo.puente' },
  { v: 'OTRO', label: 'inventario.tipo.otro' },
]
// La lista y sus etiquetas vienen de lib/renta-periodicidad.ts (fuente única
// del enum `periodicidad_pago`): el selector del contrato y el P&L tienen que
// conocer exactamente las mismas periodicidades.

const PASOS: { n: number; label: ClaveTexto; icon: typeof UserRound }[] = [
  { n: 1, label: 'inventario.wizard.paso.arrendador', icon: UserRound },
  { n: 2, label: 'inventario.wizard.paso.contrato', icon: FileText },
  { n: 3, label: 'inventario.wizard.paso.pantalla', icon: Monitor },
]

export function ContratoWizard({
  onCreado,
  bare = false,
}: {
  onCreado?: (s: { nombre: string }) => void
  // `bare`: sin el marco exterior (para usarlo dentro de un Modal).
  bare?: boolean
}) {
  const arrendadores = useArrendadores()
  const predios = usePredios()
  const contratos = useContratos()
  const sitios = useSitios()
  const { idioma, t } = useIdioma()
  const [paso, setPaso] = useState(1)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // B38 · `POST /api/contratos` pasa por `exigirCambioSensible`
  // (`app/api/contratos/route.ts:17`), así que con el control de cambios
  // encendido contesta 403 pidiendo la contraseña. El asistente lo pintaba en su
  // hueco de error, en rojo y sin campo: el usuario leía qué le faltaba y no
  // tenía dónde hacerlo, con tres pasos de formulario ya llenos detrás.
  //
  // El campo va DENTRO del asistente, que YA es el cuadro donde se confirma —la
  // misma forma que los dos de finanzas—, y no en un diálogo aparte: abrir uno
  // encima taparía el resumen del paso 3, que es lo que se está confirmando.
  const candado = useCandado()

  // Paso 1 — arrendatario
  const [modoArr, setModoArr] = useState<'existente' | 'nuevo'>('existente')
  const [arrId, setArrId] = useState('')
  const [arrNombre, setArrNombre] = useState('')
  const [arrRfc, setArrRfc] = useState('')
  const [arrTel, setArrTel] = useState('')
  const [arrEmail, setArrEmail] = useState('')

  // Paso 1 — predio (obligatorio: el contrato cuelga del predio y su renta se
  // reparte entre las pantallas del predio).
  const [modoPredio, setModoPredio] = useState<'existente' | 'nuevo'>('nuevo')
  const [predioId, setPredioId] = useState('')
  const [predioNombre, setPredioNombre] = useState('')
  const [predioDireccion, setPredioDireccion] = useState('')

  // Solo los predios del arrendatario elegido (un predio es de un arrendador).
  const prediosDelArr =
    modoArr === 'existente' && arrId ? (predios ?? []).filter((p) => p.arrendadorId === arrId) : []

  // Un predio tiene UN contrato activo (la renta del predio es una sola). Si el
  // predio elegido ya lo tiene, no se firma otro: la pantalla se cuelga del
  // predio y comparte esa renta con las demás. El wizard omite el paso 2.
  const ESTATUS_ACTIVO = ['VIGENTE', 'POR_VENCER', 'RENOVADO']
  const contratoDelPredio =
    modoPredio === 'existente' && predioId
      ? (contratos ?? []).find((c) => c.predioId === predioId && ESTATUS_ACTIVO.includes(c.estatus))
      : undefined
  const soloPantalla = !!contratoDelPredio
  const pasosVisibles = soloPantalla ? PASOS.filter((p) => p.n !== 2) : PASOS

  // Un arrendatario nuevo no tiene predios: el predio solo puede ser nuevo.
  function onModoArr(m: 'existente' | 'nuevo') {
    setModoArr(m)
    if (m === 'nuevo') { setModoPredio('nuevo'); setPredioId('') }
  }
  function onArrId(id: string) {
    setArrId(id)
    setPredioId('')
    setModoPredio('nuevo')
  }

  // Paso 2 — contrato
  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaFin, setFechaFin] = useState('')
  const [renta, setRenta] = useState('')
  const [periodicidad, setPeriodicidad] = useState('MENSUAL')
  // Una sola moneda por instancia (30/09; por instancia desde el ADR 0048, 02/11).
  // Sale del MISMO sitio que usa el formato del dinero: dos fuentes divergen,
  // una no puede.
  const moneda = monedaInstancia()
  const [autoRenovable, setAutoRenovable] = useState(false)
  const [documento, setDocumento] = useState<string | null>(null) // PDF en base64 (data URL)
  const [docNombre, setDocNombre] = useState<string | null>(null)

  // Paso 3 — pantalla: una que el dueño ya tiene en el inventario, o una nueva.
  const [modoPantalla, setModoPantalla] = useState<'inventario' | 'nueva'>('inventario')
  const [sitioSelId, setSitioSelId] = useState('')
  const [nombre, setNombre] = useState('')
  const [tipoMedio, setTipoMedio] = useState<TipoMedio>('ESPECTACULAR')
  const [exhibicion, setExhibicion] = useState<'fijo' | 'digital'>('fijo')
  const [direccion, setDireccion] = useState('')
  const [alcaldia, setAlcaldia] = useState('')
  const [ciudad, setCiudad] = useState('')
  const [lat, setLat] = useState('')
  const [lng, setLng] = useState('')
  const [caras, setCaras] = useState('')
  const [tarifa, setTarifa] = useState('')
  const [totalSpots, setTotalSpots] = useState('')
  const [duracionSpot, setDuracionSpot] = useState('')

  // Historial del espacio elegido: si ya estuvo arrendado, el contrato nuevo no
  // puede empezar antes de que terminara el anterior. Se solaparían, y por los
  // días repetidos se generarían cuotas de los DOS contratos: renta pagada dos
  // veces al mismo propietario. El servidor lo rechaza igual (es la regla de
  // verdad); esto lo dice ANTES de llenar el formulario entero.
  //
  // El ancla es el predio si lo hay y, si no, la pantalla del inventario que se
  // esté ligando. Una pantalla NUEVA no tiene historial que respetar.
  const minimoVigencia = inicioMinimoContrato(contratos ?? [], {
    predioId: modoPredio === 'existente' ? predioId : null,
    sitioId: modoPantalla === 'inventario' ? sitioSelId : null,
  })

  // Cuando el tipo es pantalla digital, la exhibición pasa a digital.
  function onTipo(v: TipoMedio) {
    setTipoMedio(v)
    setExhibicion(v === 'PANTALLA_DIGITAL' ? 'digital' : 'fijo')
  }
  const digital = exhibicion === 'digital' || tipoMedio === 'PANTALLA_DIGITAL'

  // Pantallas del inventario aún sin predio: son las que se pueden asignar a un
  // arrendador. Las que ya tienen predio pertenecen a otro contrato.
  const sitiosLibres = (sitios ?? []).filter((s) => !s.predioId)
  const sitioSel = sitiosLibres.find((s) => s.id === sitioSelId)

  const arrOk = modoArr === 'existente' ? !!arrId : !!arrNombre.trim()
  const predioOk = modoPredio === 'existente' ? !!predioId : !!predioNombre.trim()
  const paso1Ok = arrOk && predioOk
  // Sin contrato que capturar, el paso 2 no aplica.
  const paso2Aplica = !soloPantalla
  const paso2Ok =
    !paso2Aplica ||
    (!!fechaInicio && !!fechaFin && fechaFin >= fechaInicio && renta.trim() !== '' && Number(renta) >= 0)
  // Una tarifa que no se entiende llega como 'NaN' (CampoCifra); sin esta
  // condición `Number(tarifa) || 0` la daría de alta en CERO.
  // P-L2-1 · las caras y los slots son `EntradaCifra`: en italiano lo que no
  // se entiende llega como 'NaN' y `Number(x) || 1` lo cambiaría por el valor
  // por omisión sin decirlo. En español e inglés es siempre `false`.
  const cantidadIlegible = [caras, totalSpots, duracionSpot].some((x) => cifraIlegible(x, idioma))
  const paso3Ok =
    modoPantalla === 'inventario' ? !!sitioSelId : !!nombre.trim() && tarifa !== CRUDO_INVALIDO && !cantidadIlegible
  const tarifaInvalida = modoPantalla === 'nueva' && tarifa === CRUDO_INVALIDO
  const fechasInvertidas = !!fechaInicio && !!fechaFin && fechaFin < fechaInicio

  // OBLIG-01: un juego de obligatorios POR PASO, y no uno para todo el
  // asistente. Con uno solo, el intento del paso 1 dejaría el paso 2 lleno de
  // rojo al entrar, antes de que la persona haya podido escribir nada.
  // Lo que exige `crearContratoCtrl` (`lib/server/arrendadores-controller.ts`):
  // arrendador {id} o {nombre} (:73-82), predio {id} o {nombre} (:105-115),
  // fechas y renta del contrato (:84-91) y la pantalla {id} o {nombre} (:128-131).
  const ob1 = useObligatorios({ arrId, arrNombre, predioId, predioNombre }, [
    { campo: 'arrId', si: modoArr === 'existente' },
    { campo: 'arrNombre', si: modoArr === 'nuevo' },
    { campo: 'predioId', si: modoPredio === 'existente' },
    { campo: 'predioNombre', si: modoPredio === 'nuevo' },
  ])
  const ob2 = useObligatorios({ fechaInicio, fechaFin, renta }, [
    { campo: 'fechaInicio', si: paso2Aplica },
    { campo: 'fechaFin', si: paso2Aplica },
    { campo: 'renta', si: paso2Aplica },
  ])
  const ob3 = useObligatorios({ sitioSelId, nombre }, [
    { campo: 'sitioSelId', si: modoPantalla === 'inventario' },
    { campo: 'nombre', si: modoPantalla === 'nueva' },
  ])

  function siguiente() {
    setError(null)
    if (paso === 1 && !ob1.validar()) return
    if (paso === 2) {
      // La renta que no se entiende llega como 'NaN', que para los obligatorios
      // cuenta como vacío: se dice ANTES su motivo real, el formato.
      if (renta === CRUDO_INVALIDO) return setError(t('inventario.wizard.renta-ilegible', { ejemplo: ejemploCifra('8,000.50', idioma) }))
      if (!ob2.validar()) return
      if (fechaFin < fechaInicio) return setError(t('inventario.wizard.fin-antes'))
      // El `min` del input no basta: se puede teclear la fecha a mano y algunos
      // navegadores lo aceptan igual. El servidor la rechaza de todos modos, pero
      // avisar aquí evita perder el formulario lleno por un 409.
      if (minimoVigencia && fechaInicio <= minimoVigencia.ultimoFin) {
        return setError(
          t('inventario.wizard.arrendado-hasta', {
            fin: formatFecha(minimoVigencia.ultimoFin, idioma),
            desde: formatFecha(minimoVigencia.desde, idioma),
          }),
        )
      }
      if (Number(renta) < 0) return setError(t('inventario.wizard.renta-negativa'))
    }
    // El predio ya tiene contrato: no hay nada que capturar en el paso 2.
    setPaso((p) => (p === 1 && !paso2Aplica ? 3 : Math.min(3, p + 1)))
  }
  function atras() {
    setError(null)
    setPaso((p) => (p === 3 && !paso2Aplica ? 1 : Math.max(1, p - 1)))
  }

  // Lee el PDF del contrato como data URL base64 (persiste en documento_url).
  function onDocumento(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.type !== 'application/pdf') {
      toast.error(t('inventario.wizard.pdf-tipo'))
      e.target.value = ''
      return
    }
    if (f.size > 8 * 1024 * 1024) {
      toast.error(t('inventario.wizard.pdf-tamano'))
      e.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => { setDocumento(reader.result as string); setDocNombre(f.name) }
    reader.onerror = () => toast.error(t('inventario.wizard.pdf-leer'))
    reader.readAsDataURL(f)
  }
  function quitarDocumento() {
    setDocumento(null)
    setDocNombre(null)
  }

  async function crear() {
    setError(null)
    if (!ob3.validar()) return
    if (!paso1Ok || !paso2Ok || !paso3Ok) return
    // Se revalida AQUÍ y no solo al salir del paso 2 porque el orden del wizard
    // lo exige: la vigencia se captura en el paso 2 y la pantalla se elige en el
    // 3. Cuando el espacio del que hay historial es la PANTALLA (no el predio),
    // en el paso 2 todavía no se sabe cuál es, así que el aviso de allá no puede
    // verla. Sin esta segunda pasada, ese caso solo lo atrapaba el 409 del
    // servidor, con el formulario entero ya lleno.
    if (minimoVigencia && fechaInicio && fechaInicio <= minimoVigencia.ultimoFin) {
      setPaso(2)
      return setError(
        t('inventario.wizard.arrendado-hasta', {
          fin: formatFecha(minimoVigencia.ultimoFin, idioma),
          desde: formatFecha(minimoVigencia.desde, idioma),
        }),
      )
    }
    setEnviando(true)
    // Bloque sin `try`: era uno, y el `catch` se retiró porque `candado.ejecutar`
    // DEVUELVE el fallo en vez de lanzarlo. Se conserva como bloque a secas para
    // que el diff siga siendo legible y las constantes de abajo sigan acotadas a
    // este envío. Nada de lo que hay dentro puede lanzar por su cuenta.
    {
      const arrendador =
        modoArr === 'existente'
          ? { id: arrId }
          : {
              nombre: arrNombre.trim(),
              rfc: arrRfc.trim() || null,
              telefono: arrTel.trim() || null,
              email: arrEmail.trim() || null,
            }
      const predio =
        modoPredio === 'existente'
          ? { id: predioId }
          : {
              nombre: predioNombre.trim(),
              direccion: predioDireccion.trim() || direccion.trim() || null,
              lat: lat ? Number(lat) : null,
              lng: lng ? Number(lng) : null,
            }
      const delInventario = modoPantalla === 'inventario'
      const nombrePantalla = delInventario ? sitioSel?.nombre ?? '' : nombre.trim()
      // Datos de una pantalla NUEVA. Si viene del inventario no se manda nada de
      // esto: sus datos ya están en la BD y re-mandarlos los sobrescribiría con
      // lo que tenga el formulario.
      const datosSitioNuevo: Record<string, unknown> = {
        nombre: nombre.trim(),
        tipoMedio,
        exhibicion,
        esRotativo: digital,
        direccion: direccion.trim(),
        direccionComercial: direccion.trim(),
        direccionPredio: direccion.trim(),
        alcaldia: alcaldia.trim() || null,
        distrito: alcaldia.trim() || null,
        ciudad: ciudad.trim() || null,
        lat: lat ? Number(lat) : null,
        lng: lng ? Number(lng) : null,
        caras: Number(caras) || 1,
        tarifaPublicada: Number(tarifa) || 0,
        // Espejo de la renta del contrato, no un costo propio (ADR 0006). En la
        // ruta `soloPantalla` la renta es la del predio y se reparte entre sus
        // pantallas, así que aquí queda 0: el importe real lo calcula
        // `rentaAtribuidaPorSitio()`, que es de donde lo lee el P&L.
        costoCompra: soloPantalla ? 0 : Number(renta) || 0,
        estatusComercial: 'DISPONIBLE' as Sitio['estatusComercial'],
        comercializacion: 'TRADICIONAL',
        enNetwork: false,
        cms: null,
        totalSpots: digital ? Number(totalSpots) || 12 : null,
        duracionSpotSeg: digital ? Number(duracionSpot) || 20 : null,
      }
      // B38 · la llamada va DENTRO del candado. La acción se arma aquí, UNA vez,
      // y `useCandado` se la queda: confirmar con la contraseña REPITE esta
      // misma, no vuelve a leer el formulario. Importa porque entre el 403 y el
      // «Confirmar» el usuario puede haber tocado un campo, y lo que se guarde
      // tiene que ser lo que se pidió.
      await candado.ejecutar({
        guardar: () =>
          soloPantalla
            ? // El predio ya tiene contrato activo: se cuelga la pantalla y
              // comparte esa renta con las demás del predio. NO se firma un
              // segundo contrato. Esta ruta identifica la pantalla por `sitioId`.
              agregarPantallaAPredioApi(
                predioId,
                delInventario ? { sitioId: sitioSelId } : datosSitioNuevo,
              )
            : crearContratoConSitioApi({
                arrendador,
                predio,
                contrato: {
                  fechaInicio,
                  fechaFin,
                  montoRenta: Number(renta) || 0,
                  periodicidad,
                  moneda,
                  autoRenovable,
                  documentoUrl: documento,
                },
                sitio: delInventario ? { id: sitioSelId } : datosSitioNuevo,
              }),
        alLograr: () => {
          toast.success(
            soloPantalla
              ? t('inventario.wizard.ok.predio')
              : delInventario
                ? t('inventario.wizard.ok.asignada')
                : t('inventario.wizard.ok.creados'),
          )
          onCreado?.({ nombre: nombrePantalla })
          reiniciar()
        },
        // Con el paso de la contraseña a la vista el error se pinta ahí, junto
        // al campo; esto es para lo demás (un 409 de vigencias, la red caída).
        alFallar: (m) => setError(m),
        mensajeSiFalla: t('inventario.wizard.no-crear'),
      })
    }
    setEnviando(false)
  }

  function reiniciar() {
    setPaso(1)
    ob1.reiniciar(); ob2.reiniciar(); ob3.reiniciar()
    setModoArr('existente'); setArrId(''); setArrNombre(''); setArrRfc(''); setArrTel(''); setArrEmail('')
    setModoPredio('nuevo'); setPredioId(''); setPredioNombre(''); setPredioDireccion('')
    setFechaInicio(''); setFechaFin(''); setRenta(''); setPeriodicidad('MENSUAL'); setAutoRenovable(false)
    setDocumento(null); setDocNombre(null)
    setModoPantalla('inventario'); setSitioSelId('')
    setNombre(''); setTipoMedio('ESPECTACULAR'); setExhibicion('fijo'); setDireccion(''); setAlcaldia(''); setCiudad('')
    setLat(''); setLng(''); setCaras(''); setTarifa(''); setTotalSpots(''); setDuracionSpot('')
  }

  return (
    <div className={bare ? '' : 'rounded-md border border-border bg-surface'}>
      {/* Stepper */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        {pasosVisibles.map((p, i) => {
          const activo = paso === p.n
          const hecho = paso > p.n
          const Icon = p.icon
          return (
            <div key={p.n} className="flex items-center gap-2">
              <div
                className={cn(
                  'inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium transition-colors',
                  activo ? 'bg-accent text-white' : hecho ? 'bg-success/15 text-success' : 'bg-surface-2 text-muted',
                )}
              >
                {hecho ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                <span>{i + 1}. {t(p.label)}</span>
              </div>
              {i < pasosVisibles.length - 1 && <ChevronRight className="h-4 w-4 text-muted" />}
            </div>
          )
        })}
      </div>

      <div className="p-4">
        {/* ── Paso 1: arrendatario y predio ── */}
        {paso === 1 && (
          <div className="space-y-3">
            <p className="text-[13px] text-muted">{t('inventario.wizard.p1.intro')}</p>
            <div className="inline-flex rounded-md border border-border bg-surface p-0.5 text-[13px]">
              <button type="button" onClick={() => onModoArr('existente')}
                className={cn('min-h-[44px] rounded px-3 py-1.5 fino:min-h-0', modoArr === 'existente' ? 'bg-surface-2 font-medium text-ink' : 'text-muted')}>
                {t('inventario.wizard.existente')}
              </button>
              <button type="button" onClick={() => onModoArr('nuevo')}
                className={cn('min-h-[44px] rounded px-3 py-1.5 fino:min-h-0', modoArr === 'nuevo' ? 'bg-surface-2 font-medium text-ink' : 'text-muted')}>
                {t('inventario.wizard.nuevo')}
              </button>
            </div>

            {modoArr === 'existente' ? (
              <Campo label={t('inventario.wizard.arrendador')} obligatorio falta={ob1.falta('arrId')}>
                <select value={arrId} onChange={(e) => onArrId(e.target.value)} className={inputCls}>
                  <option value="">{t('inventario.wizard.selecciona')}</option>
                  {(arrendadores ?? []).map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                </select>
                {(arrendadores ?? []).length === 0 && (
                  <span className="mt-1 block text-[11px] text-muted">{t('inventario.wizard.sin-arrendadores')}</span>
                )}
              </Campo>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Campo label={t('inventario.wizard.nombre-razon')} obligatorio falta={ob1.falta('arrNombre')}><input value={arrNombre} onChange={(e) => setArrNombre(e.target.value)} className={inputCls} placeholder={t('comercial.comun.ej', { valor: 'Inmuebles del Centro SA' })} /></Campo>
                <Campo label={t('inventario.wizard.rfc')}><input value={arrRfc} onChange={(e) => setArrRfc(e.target.value)} className={inputCls} placeholder="XAXX010101000" /></Campo>
                <Campo label={t('inventario.wizard.telefono')}><input value={arrTel} onChange={(e) => setArrTel(e.target.value)} className={inputCls} /></Campo>
                <Campo label={t('inventario.wizard.correo')}><input value={arrEmail} onChange={(e) => setArrEmail(e.target.value)} className={inputCls} type="email" /></Campo>
              </div>
            )}

            <div className="border-t border-border pt-3">
              <p className="text-[13px] text-muted">
                {t('inventario.wizard.p1.predio')}
              </p>
              {prediosDelArr.length > 0 && (
                <div className="mt-2 inline-flex rounded-md border border-border bg-surface p-0.5 text-[13px]">
                  <button type="button" onClick={() => setModoPredio('existente')}
                    className={cn('min-h-[44px] rounded px-3 py-1.5 fino:min-h-0', modoPredio === 'existente' ? 'bg-surface-2 font-medium text-ink' : 'text-muted')}>
                    {t('inventario.wizard.predio-existente')}
                  </button>
                  <button type="button" onClick={() => { setModoPredio('nuevo'); setPredioId('') }}
                    className={cn('min-h-[44px] rounded px-3 py-1.5 fino:min-h-0', modoPredio === 'nuevo' ? 'bg-surface-2 font-medium text-ink' : 'text-muted')}>
                    {t('inventario.wizard.predio-nuevo')}
                  </button>
                </div>
              )}

              {modoPredio === 'existente' ? (
                <div className="mt-3">
                  <Campo label={t('inventario.wizard.predio')} obligatorio falta={ob1.falta('predioId')}>
                    <select value={predioId} onChange={(e) => setPredioId(e.target.value)} className={inputCls}>
                      <option value="">{t('inventario.wizard.selecciona')}</option>
                      {prediosDelArr.map((p) => (
                        <option key={p.id} value={p.id}>{p.nombre}{p.direccion ? ` — ${p.direccion}` : ''}</option>
                      ))}
                    </select>
                  </Campo>
                  {contratoDelPredio && (
                    <p className="mt-2 rounded border border-info/30 bg-info/10 p-2 text-[12px] text-ink">
                      {interpolarNodos(t('inventario.wizard.predio-con-contrato'), {
                        monto: (
                          <strong>
                            {contratoDelPredio.montoRenta != null
                              ? formatMonto(contratoDelPredio.montoRenta, idioma)
                              : t('inventario.wizard.importe-por-definir')}
                          </strong>
                        ),
                        periodicidad: periodicidadLabel(contratoDelPredio.periodicidad ?? '', '—', idioma),
                      })}
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Campo label={t('inventario.wizard.nombre-predio')} obligatorio falta={ob1.falta('predioNombre')}>
                    <input value={predioNombre} onChange={(e) => setPredioNombre(e.target.value)} className={inputCls} placeholder={t('comercial.comun.ej', { valor: 'Azotea Reforma 222' })} />
                  </Campo>
                  <Campo label={t('inventario.wizard.direccion-predio')}>
                    <input value={predioDireccion} onChange={(e) => setPredioDireccion(e.target.value)} className={inputCls} placeholder={t('inventario.wizard.direccion-predio-ph')} />
                  </Campo>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Paso 2: contrato ── */}
        {paso === 2 && (
          <div className="space-y-3">
            <p className="text-[13px] text-muted">
              {interpolarNodos(t('inventario.wizard.p2.intro'), {
                pasadas: <span className="text-ink">{t('inventario.wizard.p2.pasadas')}</span>,
              })}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Campo label={t('inventario.wizard.inicio-vigencia')} obligatorio falta={ob2.falta('fechaInicio')}>
                {/* `min` es la marca: el calendario del navegador no deja elegir
                    una fecha que solape el contrato anterior. */}
                <input
                  type="date"
                  value={fechaInicio}
                  min={minimoVigencia?.desde}
                  onChange={(e) => setFechaInicio(e.target.value)}
                  className={inputCls}
                />
                {minimoVigencia && (
                  <span className="mt-1 block text-[11px] text-muted">
                    {interpolarNodos(t('inventario.wizard.historial'), {
                      fin: <strong className="text-ink">{formatFecha(minimoVigencia.ultimoFin, idioma)}</strong>,
                      desde: formatFecha(minimoVigencia.desde, idioma),
                    })}
                  </span>
                )}
              </Campo>
              <Campo
                label={t('inventario.wizard.fin-vigencia')}
                obligatorio
                falta={ob2.falta('fechaFin')}
                error={fechasInvertidas ? t('inventario.wizard.no-antes-inicio') : null}
              >
                <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} className={inputCls} />
              </Campo>
              <Campo
                label={t('inventario.wizard.renta')}
                obligatorio
                falta={ob2.falta('renta')}
                error={renta === CRUDO_INVALIDO ? t('inventario.wizard.cifra') : null}
              >
                <CampoCifra valor={renta} onCambio={(crudo) => setRenta(crudo)} className={`demo-num ${inputCls}`} placeholder={t('comercial.comun.ej', { valor: '8000' })} />
              </Campo>
              <Campo label={t('inventario.wizard.periodicidad')}>
                <select value={periodicidad} onChange={(e) => setPeriodicidad(e.target.value)} className={inputCls}>
                  {PERIODICIDADES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {idioma === 'es' ? p.label : periodicidadLabel(p.value, '—', idioma)}
                    </option>
                  ))}
                </select>
              </Campo>
              {/*
                El selector de moneda SALIÓ el 2026-09-30, por decisión del dueño:
                «deja todo en pesos». Ofrecía MXN y USD.

                No es una simplificación cosmética: desde el 30/09 el formato del
                dinero sale de una sola constante (`lib/i18n/dinero.ts`), así que
                un contrato guardado en USD se habría seguido PINTANDO como pesos
                —mismo número, otra divisa— sin dar ningún error. Un contrato de
                1,000 dólares leído como 1,000 pesos se equivoca por veinte veces,
                y nada en la pantalla lo delataría.

                La columna `contratos_arrendamiento.moneda` SIGUE EXISTIENDO a
                propósito: quitarla perdería el dato de cualquier contrato que ya
                esté en otra divisa. Lo que se cierra es la puerta de entrada.
              */}
              <label className="mt-6 inline-flex items-center gap-2 text-[13px] text-ink">
                <input type="checkbox" checked={autoRenovable} onChange={(e) => setAutoRenovable(e.target.checked)} />
                {t('inventario.wizard.renovacion')}
              </label>
            </div>

            {/* Documento del contrato (PDF firmado) */}
            <Campo label={t('inventario.wizard.documento')} como="div">
              {documento ? (
                <div className="flex items-center gap-2 rounded border border-border bg-surface-2 px-3 py-2 text-[13px]">
                  <FileText className="h-4 w-4 shrink-0 text-info" />
                  <span className="min-w-0 flex-1 truncate text-ink">{docNombre}</span>
                  <button type="button" onClick={quitarDocumento} title={t('inventario.wizard.quitar')} className="shrink-0 text-muted hover:text-error">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center gap-2 rounded border border-dashed border-border-strong bg-surface px-3 py-2 text-[13px] text-muted hover:border-accent hover:text-ink">
                  <Paperclip className="h-4 w-4 shrink-0" />
                  <span>{t('inventario.wizard.adjuntar-pdf')}</span>
                  <input type="file" accept="application/pdf" onChange={onDocumento} className="hidden" />
                </label>
              )}
            </Campo>
          </div>
        )}

        {/* ── Paso 3: pantalla ── */}
        {paso === 3 && (
          <div className="space-y-3">
            <p className="text-[13px] text-muted">
              {t('inventario.wizard.p3.intro')}
            </p>
            <div className="inline-flex rounded-md border border-border bg-surface p-0.5 text-[13px]">
              <button type="button" onClick={() => setModoPantalla('inventario')}
                className={cn('min-h-[44px] rounded px-3 py-1.5 fino:min-h-0', modoPantalla === 'inventario' ? 'bg-surface-2 font-medium text-ink' : 'text-muted')}>
                {t('inventario.wizard.del-inventario')}
              </button>
              <button type="button" onClick={() => { setModoPantalla('nueva'); setSitioSelId('') }}
                className={cn('min-h-[44px] rounded px-3 py-1.5 fino:min-h-0', modoPantalla === 'nueva' ? 'bg-surface-2 font-medium text-ink' : 'text-muted')}>
                {t('inventario.wizard.pantalla-nueva')}
              </button>
            </div>

            {modoPantalla === 'inventario' && (
              <div className="space-y-3">
                <Campo label={t('inventario.wizard.pantalla-libres', { n: sitiosLibres.length })} obligatorio falta={ob3.falta('sitioSelId')}>
                  <select value={sitioSelId} onChange={(e) => setSitioSelId(e.target.value)} className={inputCls}>
                    <option value="">{t('inventario.wizard.selecciona')}</option>
                    {sitiosLibres.map((s) => (
                      <option key={s.id} value={s.id}>
                        [{textoMedio(s, t)}] {s.nombre}{s.alcaldia ? ` — ${s.alcaldia}` : ''}
                      </option>
                    ))}
                  </select>
                  {/* La vigencia se capturó en el paso 2, ANTES de saber qué
                      pantalla era. Si la elegida arrastra historial y la fecha
                      ya no cuadra, se dice aquí en vez de dejar que reviente al
                      crear. */}
                  {minimoVigencia && fechaInicio && fechaInicio <= minimoVigencia.ultimoFin && (
                    <span className="mt-1 block text-[11px] text-warning">
                      {t('inventario.wizard.pantalla-historial', {
                        fin: formatFecha(minimoVigencia.ultimoFin, idioma),
                        inicio: formatFecha(fechaInicio, idioma),
                        desde: formatFecha(minimoVigencia.desde, idioma),
                      })}
                    </span>
                  )}
                  {sitiosLibres.length === 0 && (
                    <span className="mt-1 block text-[11px] text-muted">
                      {t('inventario.wizard.todas-asignadas')}
                    </span>
                  )}
                </Campo>

                {/* Lo que ya se sabe de la pantalla: no se re-captura. */}
                {sitioSel && (
                  <div className="rounded-md border border-border bg-surface-2 p-3">
                    <div className="mb-2 text-[12px] font-medium text-ink">{t('inventario.wizard.datos-que-tiene')}</div>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px]">
                      <Dato
                        label={t('inventario.tabla.col.tipo')}
                        valor={(() => {
                          const k = TIPO_PANTALLA.find((x) => x.v === sitioSel.tipoMedio)?.label
                          return k ? t(k) : sitioSel.tipoMedio
                        })()}
                      />
                      <Dato label={t('inventario.tabla.col.medio')} valor={textoMedio(sitioSel, t)} />
                      <Dato label={t('inventario.wizard.caras')} valor={String(sitioSel.caras ?? 1)} />
                      <Dato label={t('inventario.tabla.col.ubicacion')} valor={[sitioSel.alcaldia, sitioSel.ciudad].filter(Boolean).join(', ') || '—'} />
                      <Dato label={t('inventario.wizard.tarifa-publicada')} valor={sitioSel.tarifaPublicada ? formatMonto(sitioSel.tarifaPublicada, idioma) : '—'} />
                      <Dato label={t('inventario.wizard.direccion')} valor={sitioSel.direccionPredio || sitioSel.direccion || '—'} ancho />
                    </dl>
                    <p className="mt-2 text-[11px] text-muted">
                      {t('inventario.wizard.se-ligara')}
                    </p>
                  </div>
                )}
              </div>
            )}

            {modoPantalla === 'nueva' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Campo label={t('inventario.wizard.nombre-pantalla')} obligatorio falta={ob3.falta('nombre')}><input value={nombre} onChange={(e) => setNombre(e.target.value)} className={inputCls} placeholder={t('comercial.comun.ej', { valor: 'Patriotismo y Pensilvania' })} /></Campo>
              <Campo label={t('inventario.wizard.tipo-medio')}>
                <select value={tipoMedio} onChange={(e) => onTipo(e.target.value as TipoMedio)} className={inputCls}>
                  {TIPO_PANTALLA.map((x) => <option key={x.v} value={x.v}>{t(x.label)}</option>)}
                </select>
              </Campo>
              <Campo label={t('inventario.wizard.direccion')}><input value={direccion} onChange={(e) => setDireccion(e.target.value)} className={inputCls} /></Campo>
              <Campo label={t('inventario.wizard.distrito')}><input value={alcaldia} onChange={(e) => setAlcaldia(e.target.value)} className={inputCls} /></Campo>
              <Campo label={t('inventario.wizard.ciudad')}><input value={ciudad} onChange={(e) => setCiudad(e.target.value)} className={inputCls} /></Campo>
              <Campo label={t('inventario.wizard.caras')}><EntradaCifra type="number" inputMode="numeric" min={1} valor={caras} onCambio={setCaras} decimales={0} minimo={1} className={`demo-num ${inputCls}`} placeholder="1" /></Campo>
              <Campo label={t('inventario.wizard.tarifa-publicada')} error={tarifaInvalida ? t('inventario.wizard.cifra') : null}><CampoCifra valor={tarifa} onCambio={(crudo) => setTarifa(crudo)} className={`demo-num ${inputCls}`} placeholder={t('comercial.comun.ej', { valor: '15000' })} /></Campo>
              {/* No hay "costo de compra" (ADR 0006): el costo de la pantalla es
                  la renta del contrato, que ya se capturó en el paso del predio.
                  Pedirlo aquí producía dos números distintos para el mismo
                  espacio, y el que mandaba —el del P&L— era la renta. */}
              <Campo label="Lat"><input value={lat} onChange={(e) => setLat(e.target.value)} className={`demo-num ${inputCls}`} placeholder="19.4326" /></Campo>
              <Campo label="Lng"><input value={lng} onChange={(e) => setLng(e.target.value)} className={`demo-num ${inputCls}`} placeholder="-99.1332" /></Campo>
              {digital && (
                <>
                  <Campo label={t('inventario.wizard.slots')}><EntradaCifra type="number" inputMode="numeric" min={0} valor={totalSpots} onCambio={setTotalSpots} decimales={0} minimo={0} className={`demo-num ${inputCls}`} placeholder="12" /></Campo>
                  <Campo label={t('inventario.wizard.duracion-slot')}><EntradaCifra type="number" inputMode="numeric" min={0} valor={duracionSpot} onCambio={setDuracionSpot} decimales={0} minimo={0} className={`demo-num ${inputCls}`} placeholder="20" /></Campo>
                </>
              )}
            </div>
            )}

            {/* Resumen */}
            <div className="mt-1 rounded-md border border-border bg-surface-2 px-3 py-2 text-[12px] text-muted">
              {soloPantalla ? (
                <>
                  {t('inventario.wizard.resumen.solo-pantalla', {
                    nombre: modoPantalla === 'inventario' ? sitioSel?.nombre ?? '—' : nombre || '—',
                  })}
                </>
              ) : (
                <>
                  {t(modoPantalla === 'inventario' ? 'inventario.wizard.resumen.asignar' : 'inventario.wizard.resumen.crear', {
                    inicio: fechaInicio || '—',
                    fin: fechaFin || '—',
                    monto: renta ? formatMonto(Number(renta), idioma) : '—',
                    // En espanol, el valor guardado en minusculas, como siempre.
                    periodicidad: idioma === 'es' ? periodicidad.toLowerCase() : periodicidadLabel(periodicidad, '—', idioma).toLowerCase(),
                    nombre: modoPantalla === 'inventario' ? sitioSel?.nombre ?? '—' : nombre || '—',
                  })}
                </>
              )}
            </div>
          </div>
        )}

        {error && <p className="mt-3 text-[12px] text-error">{error}</p>}

        {/* B38 · el campo de la contraseña, DENTRO del asistente. No pinta nada
            mientras el servidor no la haya pedido: el control de cambios está
            apagado por defecto en los tenants y preguntar de entrada sería
            fricción inventada. Va justo encima de la navegación, donde está el
            botón que falló. */}
        <div className="mt-3">
          <PasoContrasena
            candado={candado}
            onEnter={() => void candado.reintentar()}
          />
        </div>

        {/* Navegación */}
        <div className="mt-4 flex items-center justify-between">
          {/* «Atrás» se cierra durante el paso de la contraseña: retroceder
              dejaría el asistente en el paso 2 con una creación a medio
              confirmar y el cuadro pidiendo una clave para algo que ya no se ve. */}
          <Button
            variant="secondary"
            size="sm"
            onClick={atras}
            disabled={paso === 1 || enviando || candado.reautenticando}
          >
            <ChevronLeft className="h-4 w-4" /> {t('inventario.wizard.atras')}
          </Button>
          {paso < 3 ? (
            // Sin «falta un obligatorio» en el `disabled` (OBLIG-01): se pulsa y
            // se pinta en rojo lo que falta. Queda solo el formato imposible.
            <Button size="sm" onClick={siguiente} disabled={paso === 2 && paso2Aplica && fechasInvertidas}>
              {t('inventario.wizard.siguiente')} <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            // Confirmar REPITE la acción pendiente en vez de armar otra con lo
            // que diga el formulario ahora. `crear()` vuelve a leerlo entero, así
            // que llamarlo otra vez guardaría algo distinto de lo que se pidió.
            <Button variant="success"
              size="sm"
              onClick={candado.reautenticando ? () => void candado.reintentar() : crear}
              disabled={
                enviando ||
                candado.enviando ||
                tarifaInvalida ||
                (modoPantalla === 'nueva' && cantidadIlegible) ||
                (candado.reautenticando && !candado.pass)
              }
            >
              {enviando || candado.enviando ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> {t('inventario.wizard.creando')}</>
              ) : (
                <><Check className="h-4 w-4" /> {candado.reautenticando ? t('inventario.wizard.confirmar-crear') : t('inventario.wizard.crear')}</>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

// Dato de solo lectura de una pantalla ya existente (no se re-captura).
function Dato({ label, valor, ancho = false }: { label: string; valor: string; ancho?: boolean }) {
  return (
    <div className={ancho ? 'col-span-2' : undefined}>
      <dt className="text-muted">{label}</dt>
      <dd className="truncate text-ink">{valor}</dd>
    </div>
  )
}
