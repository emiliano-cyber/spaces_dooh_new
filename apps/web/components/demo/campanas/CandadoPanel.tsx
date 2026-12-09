'use client'

import { toast } from 'sonner'
import { useEffect, useState } from 'react'
import { Lock, LockOpen, Check, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useReadiness, useCampana } from '@/lib/data/client'
import { usePuede } from '@/components/demo/shell/SesionContext'
import { crearOrdenCompraApi } from '@/lib/data/estado-api'
import { CampoCifra } from '@/components/demo/ui/CampoCifra'
import { Campo, useObligatorios } from '@/components/demo/ui/Campo'
import { CRUDO_INVALIDO, ejemploCifra } from '@/lib/captura-cifra'
import { useIdioma, useTexto } from '@/lib/i18n/contexto'

const hoyISO = () => new Date().toISOString().slice(0, 10)

// Candado de facturación: OC + la evidencia del segmento que la campaña TIENE
// (física para OOH, digital para DOOH, ambas para HÍBRIDA). Cuando están, el
// candado se abre y la campaña queda lista para facturar. Para Telco Andina se
// enciende EN VIVO al cerrar la OT móvil con foto (Acto 4).
export function CandadoPanel({ campanaId }: { campanaId: string }) {
  const r = useReadiness(campanaId)
  const camp = useCampana(campanaId)
  const puedeOC = usePuede('comercial', 'crear')
  const t = useTexto()
  const { idioma } = useIdioma()
  const [enviando, setEnviando] = useState(false)
  const [numeroOc, setNumeroOc] = useState('')
  const [monto, setMonto] = useState('')
  const [fecha, setFecha] = useState('')

  // Autorrelleno desde la campaña (que hereda todo de la propuesta): el número de
  // OC toma el folio de la campaña, el monto el total contratado y la fecha hoy.
  // Quedan editables por si el cliente dio otro número/monto. El documento de la
  // OC ya no se pide: es el contrato que vive en "Datos de facturación".
  useEffect(() => {
    if (!camp) return
    setNumeroOc((v) => v || camp.folio || '')
    setMonto((v) => v || (camp.presupuestoBruto != null ? String(camp.presupuestoBruto) : ''))
    setFecha((v) => v || hoyISO())
  }, [camp])

  // Segmentos que aplican a esta campaña (misma partición que derive.ts).
  const tipo = camp?.tipoCampana
  const exigeFisica = tipo === 'OOH' || tipo === 'HIBRIDA'
  const exigeDigital = tipo === 'DOOH' || tipo === 'HIBRIDA'

  const inp =
    'h-8 w-full rounded border border-border-strong bg-surface px-2 text-[12px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent'

  // OBLIG-01 · el número de OC lo exige esta pantalla (el servidor lo acepta
  // vacío, `ordenes-compra-controller.ts:42`, pero una OC sin número no se
  // puede cotejar con la del cliente). Monto y fecha son opcionales.
  const ob = useObligatorios({ numeroOc }, ['numeroOc'])

  async function registrarOC() {
    // Un monto que no se entiende llega como 'NaN' (CampoCifra). `Number` lo
    // dejaría en NaN, que JSON manda como null: la OC se registraría SIN monto
    // sin que nadie lo pidiera. Se para aquí y en el botón.
    if (!ob.validar() || monto === CRUDO_INVALIDO) return
    setEnviando(true)
    try {
      await crearOrdenCompraApi({
        campanaId,
        numeroOc: numeroOc.trim(),
        monto: monto ? Number(monto) : null,
        fecha: fecha || null,
        // El documento de la OC es el contrato del cliente (si se subió).
        documentoUrl: camp?.contratoUrl ?? null,
      })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('campanas.candado.no-registrar'))
    }
    setEnviando(false)
  }

  if (!r) return <div className="h-28 w-full animate-pulse rounded bg-surface-2" />

  const abierto = r.candado

  // Sin borde ni título propios: el panel SOLO se monta dentro de la sección
  // «Candado de facturación» de la ficha, que ya pone el título y la tarjeta.
  // Antes se leía dos veces «Candado de facturación», con un borde dentro de
  // otro. Se queda la línea de estado, con texto y no solo con color.
  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        {abierto ? (
          <LockOpen className="h-4 w-4 text-success" strokeWidth={1.75} />
        ) : (
          <Lock className="h-4 w-4 text-muted" strokeWidth={1.75} />
        )}
        <span className={cn('text-[13px] font-medium', abierto ? 'text-[#0f7a55]' : 'text-muted')}>
          {abierto ? t('campanas.comun.lista-facturar') : t('campanas.candado.cerrado')}
        </span>
      </div>
      {/* Solo las condiciones que APLICAN a esta campaña. Antes se pintaban las
          tres siempre, así que una DOOH mostraba "Fotografías comprobatorias"
          con ✗ —evidencia física que una digital no tiene— junto a un candado
          "Completo": la contradicción visual del hallazgo C3. Los segmentos son
          los mismos que decide `candadoDeSegmentos` en derive.ts. */}
      <ul className="m-0 list-none space-y-2 p-0">
        <Condicion ok={r.ocRecibida} label={t('campanas.candado.oc')} />
        {exigeFisica && <Condicion ok={r.fotosComprobatorias} label={t('campanas.candado.fotos')} />}
        {exigeDigital && <Condicion ok={r.reportePublicacion} label={t('campanas.candado.reporte')} />}
      </ul>
      {!r.ocRecibida && puedeOC && (
        <div className="mt-3 space-y-2 rounded border border-border bg-surface p-3">
          <p className="text-[12px] font-medium text-ink">{t('campanas.candado.registrar.titulo')}</p>
          <Campo label={t('campanas.candado.numero')} obligatorio falta={ob.falta('numeroOc')}>
            <input className={inp} value={numeroOc} onChange={(e) => setNumeroOc(e.target.value)} />
          </Campo>
          <div className="grid grid-cols-2 gap-2">
            <Campo label={t('campanas.comun.monto')}>
              <CampoCifra
                className={inp}
                valor={monto}
                mostrarError={false}
                onCambio={(crudo) => setMonto(crudo)}
              />
            </Campo>
            <Campo label={t('campanas.comun.fecha')}>
              <input className={inp} type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </Campo>
          </div>
          <button
            type="button"
            disabled={enviando || monto === CRUDO_INVALIDO}
            onClick={registrarOC}
            className="w-full rounded border border-border-strong px-3 py-2 text-[12px] font-medium text-ink transition-colors duration-150 hover:bg-surface-2 disabled:opacity-50 min-h-[44px] fino:min-h-0"
          >
            {enviando ? t('campanas.candado.registrando') : t('campanas.candado.registrar')}
          </button>
          {monto === CRUDO_INVALIDO && (
            <p className="text-[11px] text-error">
              {t('campanas.candado.monto-ilegible', { ejemplo: ejemploCifra('212,500.50', idioma) })}
            </p>
          )}
          <p className="text-[10px] text-muted">
            {t('campanas.candado.precargados')}
          </p>
        </div>
      )}
      {/* Sin número fijo: decía «las tres condiciones» y solo se pintan las
          que aplican (dos en una OOH o en una DOOH). */}
      {!abierto && (
        <p className="mt-3 text-[12px] text-muted">
          {t('campanas.candado.se-abre')}
        </p>
      )}
    </div>
  )
}

function Condicion({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2.5 text-[13px]">
      <span
        className={cn(
          'flex h-5 w-5 items-center justify-center rounded-full',
          ok ? 'bg-success text-white' : 'bg-surface-2 text-muted',
        )}
      >
        {ok ? <Check className="h-3 w-3" strokeWidth={3} /> : <X className="h-3 w-3" strokeWidth={3} />}
      </span>
      <span className={ok ? 'text-ink' : 'text-muted'}>{label}</span>
    </li>
  )
}
