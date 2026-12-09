'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Archive, Download, HardDrive, RefreshCw, Trash2 } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Button } from '@/components/demo/ui/Button'
import { ConfirmDialog } from '@/components/demo/ui/ConfirmDialog'
import { seApi, textoDeError } from '@/lib/data/space-eyes-se'
import { useSesionCtx } from '@/components/demo/shell/SesionContext'
import { puedeEncuadrar } from '@/lib/roles'
import { useIdioma } from '@/lib/i18n/contexto'
import { formatoBytes, nombreDeMes, type ResumenEspacio, type MesEspacio } from '@/lib/space-eyes-espacio'

// ============================================================================
//  Space Eyes — Almacenamiento (9-dic-2026, Space Eye 038).
//
//  Lo que pidió el cliente: que la gente sepa cuánto espacio le queda, que el
//  sistema avise antes de llenarse, y que el respaldo esté listo para bajarlo
//  y después liberar espacio. NADA se borra solo: el sistema mide y avisa, una
//  persona descarga y el Dueño decide liberar.
//
//  El ZIP no se guarda en el servidor: lo arma Space Eye al descargarlo y pasa
//  por la puerta de SPACE OS sin cargarse en memoria. Por eso la descarga es un
//  enlace normal, y no un `fetch` que tendría el ZIP entero en el navegador.
//
//  Liberar un mes lo exige el SERVIDOR (respaldo descargado y completo, mes
//  cerrado, Dueño): aquí solo se evita enseñar un botón que daría error.
// ============================================================================

const BASE_ZIP = '/spaces-dooh/api/space-eyes/se/almacenamiento/respaldos'

const TONO = {
  ok: { barra: 'bg-success', caja: 'border-[#1da85040] bg-success-soft text-success' },
  aviso: { barra: 'bg-warning', caja: 'border-[#b4530940] bg-warning-soft text-warning' },
  critico: { barra: 'bg-error', caja: 'border-[#dc262640] bg-error-soft text-error' },
} as const

export function Almacenamiento() {
  const { t, idioma } = useIdioma()
  const { sesion } = useSesionCtx()
  const esDueno = puedeEncuadrar(sesion?.usuario?.rol)

  const [datos, setDatos] = useState<ResumenEspacio | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const [bajando, setBajando] = useState<string | null>(null)
  const [liberar, setLiberar] = useState<MesEspacio | null>(null)
  const [liberando, setLiberando] = useState(false)
  const [mensaje, setMensaje] = useState<{ tono: 'ok' | 'error'; texto: string } | null>(null)
  const sondeo = useRef<ReturnType<typeof setInterval> | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const r = await seApi<ResumenEspacio>('almacenamiento', { esperaMax: 15000 })
      setDatos(r)
      setError(null)
      return r
    } catch (e) {
      setError(textoDeError(e, idioma) ?? t('spaceeyes.espacio.sin-servidor'))
      return null
    } finally {
      setCargando(false)
    }
  }, [idioma, t])

  useEffect(() => {
    void cargar()
    return () => {
      if (sondeo.current) clearInterval(sondeo.current)
    }
  }, [cargar])

  // La descarga es un enlace: no hay forma de saber cuándo termina. Se pregunta
  // al servidor cada pocos segundos hasta que anote la descarga (o 3 minutos).
  const descargar = (m: MesEspacio) => {
    setBajando(m.mes)
    const antes = m.descargas
    const a = document.createElement('a')
    a.href = `${BASE_ZIP}/${m.mes}/zip/`
    a.download = `respaldo-fotos-${m.mes}.zip`
    document.body.appendChild(a)
    a.click()
    a.remove()
    if (sondeo.current) clearInterval(sondeo.current)
    const inicio = Date.now()
    sondeo.current = setInterval(async () => {
      const r = await cargar()
      const ahora = r?.meses.find((x) => x.mes === m.mes)
      if ((ahora && ahora.descargas > antes) || Date.now() - inicio > 180_000) {
        if (sondeo.current) clearInterval(sondeo.current)
        setBajando(null)
      }
    }, 4000)
  }

  const confirmarLiberar = async () => {
    if (!liberar) return
    setLiberando(true)
    try {
      const r = await seApi<{ fotos_borradas: number; bytes_liberados: number }>(
        `almacenamiento/respaldos/${liberar.mes}/liberar`,
        { method: 'POST', body: { confirmar: liberar.mes } },
      )
      setMensaje({
        tono: 'ok',
        texto: t('spaceeyes.espacio.liberar-ok', {
          bytes: formatoBytes(r.bytes_liberados, idioma),
          n: r.fotos_borradas,
          mes: nombreDeMes(liberar.mes, idioma),
        }),
      })
      setLiberar(null)
      await cargar()
    } catch (e) {
      setMensaje({ tono: 'error', texto: textoDeError(e, idioma) ?? t('spaceeyes.espacio.sin-servidor') })
    } finally {
      setLiberando(false)
    }
  }

  const fecha = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString(idioma, { day: 'numeric', month: 'short', year: 'numeric' }) : ''

  const d = datos
  const tono = TONO[d?.nivel ?? 'ok']
  const pct = d?.disco ? Math.min(100, Math.max(0, d.disco.uso_pct)) : 0

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-2 text-ink">
          <HardDrive className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-[12rem] flex-1">
          <h1 className="text-2xl text-ink">{t('spaceeyes.espacio.titulo')}</h1>
          <p className="text-[13px] text-muted">{t('spaceeyes.espacio.descripcion')}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void cargar()} disabled={cargando}>
          <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', cargando && 'animate-spin')} />
          {t('spaceeyes.espacio.actualizar')}
        </Button>
      </div>

      {error && (
        <div className="rounded-md border border-[#dc262640] bg-error-soft p-3 text-[13px] text-error">{error}</div>
      )}

      {mensaje && (
        <div
          className={cn(
            'rounded-md border p-3 text-[13px]',
            mensaje.tono === 'ok' ? TONO.ok.caja : TONO.critico.caja,
          )}
        >
          {mensaje.texto}
        </div>
      )}

      {d && (
        <>
          {/* ── El disco ─────────────────────────────────────────────────── */}
          <section className="rounded-md border border-border bg-surface p-4">
            <div className={cn('mb-3 inline-flex items-center gap-2 rounded border px-2 py-1 text-[12px] font-semibold', tono.caja)}>
              <span className={cn('h-2 w-2 rounded-full', tono.barra)} />
              {t(`spaceeyes.espacio.nivel.${d.nivel}`)}
            </div>

            {d.disco ? (
              <>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[28px] font-semibold leading-none text-ink">{pct.toLocaleString(idioma)}%</p>
                  <p className="text-[12px] text-muted">
                    {t('spaceeyes.espacio.usado', {
                      usado: formatoBytes(d.disco.total - d.disco.libre, idioma),
                      total: formatoBytes(d.disco.total, idioma),
                    })}
                  </p>
                </div>
                <div
                  className="relative mt-3 h-3 w-full overflow-hidden rounded-full bg-surface-2"
                  role="meter"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct}
                  aria-label={t('spaceeyes.espacio.titulo')}
                >
                  <div className={cn('h-full rounded-full transition-all', tono.barra)} style={{ width: `${pct}%` }} />
                  {/* Las dos marcas del aviso: se ve cuánto falta para cada una. */}
                  <span className="absolute inset-y-0 w-px bg-warning/70" style={{ left: `${d.reglas.aviso_pct}%` }} />
                  <span className="absolute inset-y-0 w-px bg-error/70" style={{ left: `${d.reglas.critico_pct}%` }} />
                </div>
                <p className="mt-3 text-[13px] text-ink">{t(`spaceeyes.espacio.consejo.${d.nivel}`)}</p>
              </>
            ) : (
              <p className="text-[13px] text-muted">{t('spaceeyes.espacio.sin-disco')}</p>
            )}

            <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <Dato titulo={t('spaceeyes.espacio.fotos')}>
                {t('spaceeyes.espacio.fotos-valor', {
                  n: d.fotos.cantidad.toLocaleString(idioma),
                  bytes: formatoBytes(d.fotos.bytes, idioma),
                })}
              </Dato>
              <Dato titulo={t('spaceeyes.espacio.libre')}>
                {d.disco?.disponible != null ? formatoBytes(d.disco.disponible, idioma) : '—'}
              </Dato>
              <Dato titulo={t('spaceeyes.espacio.ritmo')}>
                {t('spaceeyes.espacio.ritmo-valor', { bytes: formatoBytes(d.ritmo_bytes_dia, idioma) })}
              </Dato>
              <Dato titulo={t('spaceeyes.espacio.llena-en')}>
                {d.dias_para_llenar == null
                  ? t('spaceeyes.espacio.llena-nunca')
                  : d.dias_para_llenar > 730
                    ? t('spaceeyes.espacio.llena-anios', { anios: Math.floor(d.dias_para_llenar / 365) })
                    : t('spaceeyes.espacio.llena-dias', { dias: d.dias_para_llenar.toLocaleString(idioma) })}
              </Dato>
            </dl>
          </section>

          {/* ── Respaldos por mes ────────────────────────────────────────── */}
          <section className="rounded-md border border-border bg-surface">
            <div className="flex items-start gap-3 border-b border-border p-4">
              <Archive className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
              <div>
                <h2 className="text-[14px] font-semibold text-ink">{t('spaceeyes.espacio.respaldos')}</h2>
                <p className="mt-0.5 text-[12px] text-muted">{t('spaceeyes.espacio.respaldos-ayuda')}</p>
              </div>
            </div>

            {d.meses.length === 0 ? (
              <p className="p-4 text-[13px] text-muted">{t('spaceeyes.espacio.sin-fotos')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted">
                      <th className="px-4 py-2 font-medium">{t('spaceeyes.espacio.col.mes')}</th>
                      <th className="px-4 py-2 text-right font-medium">{t('spaceeyes.espacio.col.fotos')}</th>
                      <th className="px-4 py-2 text-right font-medium">{t('spaceeyes.espacio.col.tamano')}</th>
                      <th className="px-4 py-2 font-medium">{t('spaceeyes.espacio.col.respaldo')}</th>
                      <th className="px-4 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {d.meses.map((m) => (
                      <tr key={m.mes} className="align-top">
                        <td className="px-4 py-3">
                          <p className="font-medium capitalize text-ink">{nombreDeMes(m.mes, idioma)}</p>
                          {m.en_curso && (
                            <span className="mt-1 inline-block rounded bg-surface-2 px-1.5 py-0.5 text-[11px] text-muted">
                              {t('spaceeyes.espacio.en-curso')}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-ink">{m.fotos.toLocaleString(idioma)}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-ink">{formatoBytes(m.bytes, idioma)}</td>
                        <td className="px-4 py-3 text-[12px]">
                          {m.descargado_en ? (
                            <p className="text-ink">
                              {t('spaceeyes.espacio.descargado', { fecha: fecha(m.descargado_en), quien: m.descargado_por ?? '—' })}
                            </p>
                          ) : (
                            <p className="text-muted">{t('spaceeyes.espacio.no-descargado')}</p>
                          )}
                          {m.descargado_en && !m.respaldo_al_dia && !m.en_curso && (
                            <p className="mt-0.5 text-warning">{t('spaceeyes.espacio.desactualizado')}</p>
                          )}
                          {m.en_curso && <p className="mt-0.5 text-muted">{t('spaceeyes.espacio.en-curso-ayuda')}</p>}
                          {m.liberado_en && (
                            <p className="mt-0.5 text-muted">
                              {t('spaceeyes.espacio.liberado', {
                                fecha: fecha(m.liberado_en),
                                quien: m.liberado_por ?? '—',
                                n: m.fotos_borradas.toLocaleString(idioma),
                              })}
                            </p>
                          )}
                          {bajando === m.mes && <p className="mt-0.5 text-accent">{t('spaceeyes.espacio.descargando')}</p>}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap justify-end gap-2">
                            <Button variant="secondary" size="sm" onClick={() => descargar(m)} disabled={bajando === m.mes}>
                              <Download className="mr-1.5 h-3.5 w-3.5" />
                              {m.descargado_en ? t('spaceeyes.espacio.descargar-otra') : t('spaceeyes.espacio.descargar')}
                            </Button>
                            {!m.en_curso && esDueno && (
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => {
                                  setMensaje(null)
                                  setLiberar(m)
                                }}
                                disabled={!m.se_puede_liberar}
                                title={!m.se_puede_liberar ? t('spaceeyes.espacio.liberar-primero') : undefined}
                              >
                                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                                {t('spaceeyes.espacio.liberar')}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="border-t border-border p-4 text-[12px] text-muted">
              {t('spaceeyes.espacio.reglas', { aviso: d.reglas.aviso_pct, critico: d.reglas.critico_pct })}{' '}
              {!esDueno && t('spaceeyes.espacio.solo-dueno')}
            </p>
          </section>
        </>
      )}

      <ConfirmDialog
        open={liberar != null}
        onOpenChange={(v) => !v && setLiberar(null)}
        title={liberar ? t('spaceeyes.espacio.liberar-titulo', { mes: nombreDeMes(liberar.mes, idioma) }) : ''}
        confirmLabel={t('spaceeyes.espacio.liberar')}
        variant="danger"
        busy={liberando}
        onConfirm={() => void confirmarLiberar()}
        confirmarEscribiendo={liberar?.mes}
      >
        {liberar && (
          <div className="space-y-2 text-[13px]">
            <p>
              {t('spaceeyes.espacio.liberar-texto', {
                n: (liberar.fotos - liberar.protegidas).toLocaleString(idioma),
                mes: nombreDeMes(liberar.mes, idioma),
                bytes: formatoBytes(liberar.bytes, idioma),
              })}
            </p>
            {liberar.protegidas > 0 && (
              <p className="text-muted">
                {t('spaceeyes.espacio.liberar-conserva', { n: liberar.protegidas.toLocaleString(idioma) })}
              </p>
            )}
          </div>
        )}
      </ConfirmDialog>
    </div>
  )
}

function Dato({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-muted">{titulo}</dt>
      <dd className="mt-1 text-[14px] font-semibold text-ink">{children}</dd>
    </div>
  )
}
