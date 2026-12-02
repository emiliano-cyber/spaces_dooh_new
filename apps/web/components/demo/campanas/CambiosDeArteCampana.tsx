'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Bell, Check, History, Printer, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/demo/ui/Button'
import { usePuede } from '@/components/demo/shell/SesionContext'
import {
  borrarCambioArteApi,
  cambiosArteApi,
  crearCambioArteApi,
  marcarCambioArteApi,
  type CambioArteApi,
  type HistorialCreativoApi,
} from '@/lib/data/estado-api'
import { formatFecha, usePropuestas } from '@/lib/data/client'
import { avisoDeCambioArte } from '@/lib/cambios-arte'
import { useIdioma } from '@/lib/i18n/contexto'
import { rutaArteCreativo } from '@/lib/medios-url'

// ============================================================================
//  CAMBIO-ARTE (dueño, 01/12) · cambiar el arte en campañas largas.
//
//  · Arriba, lo que prometió la cotización (cambios incluidos y el adicional)
//    y cuántos van hechos.
//  · Las FECHAS de cambio: solo recordatorio. La app avisa unos días antes, el
//    día y mientras siga atrasado (`notificarCambiosDeArte`); el cambio se
//    hace a mano —reemplazar en Creativos, o una orden nueva en Imprenta— y
//    aquí se marca hecho.
//  · Abajo, el HISTORIAL: qué estuvo al aire de cada creativo y de cuándo a
//    cuándo, con su arte.
// ============================================================================

const cls =
  'rounded border border-border-strong bg-surface px-2 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent'

const hoyLocal = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function CambiosDeArteCampana({ campanaId, propuestaId }: { campanaId: string; propuestaId?: string | null }) {
  const { t, idioma } = useIdioma()
  const puede = usePuede('comercial', 'crear')
  const propuestas = usePropuestas()
  const prop = propuestaId ? propuestas?.find((p) => p.id === propuestaId) : undefined
  const [datos, setDatos] = useState<{ cambios: CambioArteApi[]; historial: HistorialCreativoApi[] } | null>(null)
  const [fecha, setFecha] = useState('')
  const [nota, setNota] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const cargar = useCallback(async () => {
    try {
      setDatos(await cambiosArteApi(campanaId))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('campanas.cambios-arte.error'))
      setDatos({ cambios: [], historial: [] })
    }
  }, [campanaId, t])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function hacer(fn: () => Promise<unknown>) {
    setOcupado(true)
    try {
      await fn()
      await cargar()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('campanas.cambios-arte.error'))
    }
    setOcupado(false)
  }

  const hoy = hoyLocal()
  const hechos = datos?.cambios.filter((c) => c.hechoEn).length ?? 0
  const estado = (c: CambioArteApi) => {
    if (c.hechoEn) return { texto: t('campanas.cambios-arte.hecho', { fecha: formatFecha(c.hechoEn.slice(0, 10), idioma), quien: c.hechoPor ?? '—' }), tono: 'text-success' }
    const a = avisoDeCambioArte({ fecha: c.fecha, hecho: false }, hoy)
    if (!a) return { texto: t('campanas.cambios-arte.programado'), tono: 'text-muted' }
    if (a.motivo === 'HOY') return { texto: t('campanas.cambios-arte.hoy'), tono: 'text-warning' }
    if (a.motivo === 'ATRASADO') return { texto: t('campanas.cambios-arte.atrasado'), tono: 'text-danger' }
    return { texto: t('campanas.cambios-arte.en-dias', { n: a.dias }), tono: 'text-info' }
  }

  return (
    <div className="space-y-4 text-[13px]">
      {/* Lo que prometió la cotización. */}
      {prop && (prop.cambiosArteIncluidos != null || prop.cambioArteAdicional) && (
        <div className="rounded border border-border bg-surface-2/50 px-3 py-2 text-[12px] text-ink">
          <span className="font-medium">{t('campanas.cambios-arte.cotizacion')}</span>{' '}
          {prop.cambiosArteIncluidos != null &&
            (prop.cambiosArteIncluidos === 0
              ? t('propuestas.cambios-arte.ninguno')
              : t('campanas.cambios-arte.incluidos-hechos', { n: prop.cambiosArteIncluidos, hechos }))}
          {prop.cambioArteAdicional && <> · {t('propuestas.cambios-arte.adicional', { texto: prop.cambioArteAdicional })}</>}
        </div>
      )}

      <div>
        <p className="m-0 flex items-center gap-1.5 text-[12px] font-medium text-ink">
          <Bell className="h-3.5 w-3.5" aria-hidden /> {t('campanas.cambios-arte.fechas')}
        </p>
        <p className="mt-0.5 text-[11px] text-muted">{t('campanas.cambios-arte.ayuda')}</p>
        {datos === null ? (
          <div className="mt-2 h-10 w-full animate-pulse rounded bg-surface-2" />
        ) : datos.cambios.length === 0 ? (
          <p className="mt-2 text-[12px] text-muted">{t('campanas.cambios-arte.vacio')}</p>
        ) : (
          <ul className="m-0 mt-2 list-none divide-y divide-border p-0">
            {datos.cambios.map((c) => {
              const e = estado(c)
              return (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <div className="demo-num font-medium text-ink">{formatFecha(c.fecha, idioma)}</div>
                    <div className="text-[12px]">
                      <span className={e.tono}>{e.texto}</span>
                      {c.nota && <span className="text-muted"> · {c.nota}</span>}
                    </div>
                  </div>
                  {puede && (
                    <div className="flex flex-wrap items-center gap-2">
                      {!c.hechoEn && (
                        <Link href="/imprenta" className="inline-flex items-center gap-1 text-[12px] text-info hover:underline">
                          <Printer className="h-3.5 w-3.5" aria-hidden /> {t('campanas.cambios-arte.imprenta')}
                        </Link>
                      )}
                      <Button size="sm" variant="secondary" disabled={ocupado} onClick={() => void hacer(() => marcarCambioArteApi(campanaId, c.id, !c.hechoEn))}>
                        {c.hechoEn ? <RotateCcw className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                        {c.hechoEn ? t('campanas.cambios-arte.reabrir') : t('campanas.cambios-arte.marcar')}
                      </Button>
                      <button
                        type="button"
                        aria-label={t('campanas.cambios-arte.quitar')}
                        title={t('campanas.cambios-arte.quitar')}
                        disabled={ocupado}
                        onClick={() => void hacer(() => borrarCambioArteApi(campanaId, c.id))}
                        className="text-muted hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {puede && (
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-[11px] text-muted">
              {t('campanas.cambios-arte.fecha')}
              <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={`h-9 ${cls}`} />
            </label>
            <label className="flex min-w-[220px] flex-1 flex-col gap-1 text-[11px] text-muted">
              {t('campanas.cambios-arte.nota')}
              <input
                type="text"
                maxLength={300}
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                placeholder={t('campanas.cambios-arte.nota-ejemplo')}
                className={`h-9 ${cls}`}
              />
            </label>
            <Button
              size="sm"
              disabled={ocupado || !fecha}
              onClick={() =>
                void hacer(async () => {
                  await crearCambioArteApi(campanaId, { fecha, nota: nota.trim() || null })
                  setFecha('')
                  setNota('')
                  toast.success(t('campanas.cambios-arte.programado-ok'))
                })
              }
            >
              <Bell className="h-3.5 w-3.5" /> {t('campanas.cambios-arte.programar')}
            </Button>
          </div>
        )}
      </div>

      <div>
        <p className="m-0 flex items-center gap-1.5 text-[12px] font-medium text-ink">
          <History className="h-3.5 w-3.5" aria-hidden /> {t('campanas.cambios-arte.historial')}
        </p>
        <p className="mt-0.5 text-[11px] text-muted">{t('campanas.cambios-arte.historial-ayuda')}</p>
        {datos && datos.historial.length === 0 && <p className="mt-2 text-[12px] text-muted">{t('campanas.cambios-arte.historial-vacio')}</p>}
        <ul className="m-0 mt-2 list-none space-y-3 p-0">
          {datos?.historial.map((h) => (
            <li key={h.creatividadId}>
              <ol className="m-0 list-none space-y-1 border-l-2 border-border p-0 pl-3">
                {h.tramos.map((x, i) => {
                  const url = rutaArteCreativo(h.creatividadId)
                  const src = url && x.esImagen ? (x.versionId ? `${url}?version=${x.versionId}` : url) : null
                  return (
                    <li key={x.versionId ?? `actual-${i}`} className="flex items-center gap-2">
                      {src ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt={x.nombre} className="h-10 w-16 shrink-0 rounded-sm border border-border object-cover" />
                      ) : (
                        <span className="h-10 w-16 shrink-0 rounded-sm border border-dashed border-border" aria-hidden />
                      )}
                      <div className="min-w-0 text-[12px]">
                        <div className={`font-medium ${x.actual ? 'text-ink' : 'text-muted'}`}>
                          {x.nombre}
                          {x.actual && <span className="ml-1.5 rounded-full bg-success-soft px-1.5 text-[10px] text-[#0f7a55]">{t('campanas.cambios-arte.al-aire')}</span>}
                        </div>
                        <div className="demo-num text-muted">
                          {formatFecha(x.desde.slice(0, 10), idioma)} → {x.hasta ? formatFecha(x.hasta.slice(0, 10), idioma) : t('campanas.cambios-arte.hoy-corto')}
                          {x.reemplazadoPor && <> · {t('campanas.cambios-arte.reemplazo', { quien: x.reemplazadoPor })}</>}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
