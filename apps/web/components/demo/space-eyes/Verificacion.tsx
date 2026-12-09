'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, ChevronLeft, ChevronRight, ImageOff, Loader2, RefreshCw, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Button } from '@/components/demo/ui/Button'
import { fotoSE, seApi, textoDeError } from '@/lib/data/space-eyes-se'
import { fechaHora, fijo } from './piezas'
import { useIdioma } from '@/lib/i18n/contexto'
import type { ClaveTexto } from '@/lib/i18n/diccionario'

// ============================================================================
//  Space Eyes — verificación.
//
//  Port de verification.html/verification.js de Space Eye: la comparación de
//  cada foto contra la creatividad de su campaña (SSIM, pHash, OCR) y el
//  veredicto del worker. Solo lectura.
//
//  Space Eye pagina con `page` y `limit` pero no devuelve el total, así que el
//  control es «anterior / siguiente»: si una página llega llena, puede haber otra.
// ============================================================================

const POR_PAGINA = 50

type Resultado = '' | 'true' | 'false'

type Verificacion = {
  id: number
  device_name: string | null
  thumbnail_path: string | null
  storage_path: string | null
  ssim_score: number | string | null
  phash_distance: number | string | null
  ocr_match: boolean | number | null
  is_correct: boolean | number | null
  confidence: number | string | null
  processed_at: string | null
}

// MySQL puede mandar los DECIMAL como texto.
function num(v: number | string | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

// `encabezado` lo apaga la pantalla de Ajustes, que ya pone el suyo: dos
// titulos grandes seguidos no son dos secciones, son un descuido.
export function Verificacion({ encabezado = true }: { encabezado?: boolean }) {
  const { t, idioma } = useIdioma()
  const [filas, setFilas] = useState<Verificacion[] | null>(null)
  const [resultado, setResultado] = useState<Resultado>('')
  const [pagina, setPagina] = useState(1)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      let q = `verifications?limit=${POR_PAGINA}&page=${pagina}`
      if (resultado !== '') q += `&is_correct=${resultado}`
      const d = await seApi<{ verifications: Verificacion[] }>(q)
      setFilas(d.verifications ?? [])
    } catch (e) {
      setError(textoDeError(e, idioma) ?? t('spaceeyes.comun.no-consultar'))
    }
    setCargando(false)
  }, [pagina, resultado, t, idioma])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const lista = filas ?? []
  const hayMas = lista.length === POR_PAGINA

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {encabezado && (
          <>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-2 text-ink">
            <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-[12rem] flex-1">
            <h1 className="text-2xl text-ink">{t('spaceeyes.verif.titulo')}</h1>
            <p className="text-[13px] text-muted">{t('spaceeyes.verif.descripcion')}</p>
          </div>
          </>
        )}
        <Button variant="secondary" size="sm" onClick={() => void cargar()} disabled={cargando}>
          {cargando ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="mr-1.5 h-3.5 w-3.5" />}
          {t('spaceeyes.comun.actualizar')}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-md border border-border bg-surface p-0.5 text-[13px]">
          {(
            [
              ['', 'spaceeyes.verif.filtro.todos'],
              ['true', 'spaceeyes.verif.filtro.correctos'],
              ['false', 'spaceeyes.verif.filtro.incorrectos'],
            ] as [Resultado, ClaveTexto][]
          ).map(([clave, texto]) => (
            <button
              key={clave || 'todos'}
              type="button"
              onClick={() => {
                setResultado(clave)
                setPagina(1)
              }}
              // Vista móvil (09/12): segmentado a 44 px en táctil (medía 27).
              className={cn(
                'min-h-[44px] rounded px-3 py-1.5 transition-colors duration-150 fino:min-h-0',
                resultado === clave ? 'bg-surface-2 font-medium text-ink' : 'bg-transparent text-muted hover:text-ink',
              )}
            >
              {t(texto)}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="flex items-start gap-2 rounded-md border border-[#dc262640] bg-error-soft p-3 text-[12px]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
          <div>
            <div className="font-medium text-ink">{t('spaceeyes.verif.error')}</div>
            <div className="text-muted">{error}</div>
          </div>
        </div>
      ) : cargando && !filas ? (
        <div className="h-40 animate-pulse rounded-md bg-surface-2" />
      ) : lista.length === 0 ? (
        <div className="rounded-md border border-border bg-surface px-3 py-10 text-center text-[13px] text-muted">
          {t('spaceeyes.verif.vacio')}
        </div>
      ) : (
        <>
        {/* Hasta 1024 px, tarjetas: la tabla mide 720 y en celular quedaba cortada. */}
        <ul className="divide-y divide-border rounded-md border border-border bg-surface lg:hidden">
          {lista.map((v) => {
            const miniatura = fotoSE(v.thumbnail_path || v.storage_path)
            const completa = fotoSE(v.storage_path || v.thumbnail_path)
            const ssim = num(v.ssim_score)
            const phash = num(v.phash_distance)
            const conf = num(v.confidence)
            const correcto = !!v.is_correct
            return (
              <li key={v.id} className="flex gap-3 p-3 text-[12px]">
                {miniatura ? (
                  <a
                    href={completa ?? miniatura}
                    target="_blank"
                    rel="noreferrer"
                    className="block h-16 w-16 shrink-0 overflow-hidden rounded bg-surface-2"
                    title={t('spaceeyes.verif.ver-completa')}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={miniatura}
                      alt={t('spaceeyes.galeria.foto-de', { nombre: v.device_name ?? t('spaceeyes.galeria.equipo') })}
                      className="h-full w-full object-cover"
                    />
                  </a>
                ) : (
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded bg-surface-2 text-muted">
                    <ImageOff className="h-4 w-4" strokeWidth={1.5} />
                  </span>
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-ink">{v.device_name ?? '—'}</span>
                    <span
                      className={cn(
                        'whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                        correcto
                          ? 'border-[#1da85040] bg-success-soft text-[#146c39]'
                          : 'border-[#dc262640] bg-error-soft text-[#b42318]',
                      )}
                    >
                      {correcto ? t('spaceeyes.verif.correcto') : t('spaceeyes.verif.incorrecto')}
                    </span>
                  </div>
                  <div className="demo-num flex flex-wrap gap-x-3 text-muted">
                    <span>{t('spaceeyes.verif.confianza', { pct: conf !== null ? `${(conf * 100).toFixed(0)}%` : '—' })}</span>
                    <span>SSIM {ssim !== null && ssim !== 0 ? fijo(ssim, 3, idioma) : '—'}</span>
                    <span>pHash {phash ?? '—'}</span>
                    <span className={v.ocr_match ? 'text-success' : 'text-error'}>
                      OCR {v.ocr_match ? t('spaceeyes.verif.si') : t('spaceeyes.verif.no')}
                    </span>
                  </div>
                  <div className="text-muted">{fechaHora(v.processed_at, idioma)}</div>
                </div>
              </li>
            )
          })}
        </ul>
        <div className="hidden overflow-x-auto rounded-md border border-border bg-surface lg:block">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead className="border-b border-border bg-surface-2 text-left text-[12px] text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">{t('spaceeyes.vivo.foto')}</th>
                <th className="px-4 py-2.5 font-medium">{t('spaceeyes.comun.equipo')}</th>
                <th className="px-4 py-2.5 font-medium">SSIM</th>
                <th className="px-4 py-2.5 font-medium">pHash</th>
                <th className="px-4 py-2.5 font-medium">{t('spaceeyes.verif.ocr')}</th>
                <th className="px-4 py-2.5 font-medium">{t('spaceeyes.verif.resultado')}</th>
                <th className="px-4 py-2.5 font-medium">{t('spaceeyes.comun.confianza')}</th>
                <th className="px-4 py-2.5 font-medium">{t('spaceeyes.verif.fecha')}</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((v) => {
                const miniatura = fotoSE(v.thumbnail_path || v.storage_path)
                const completa = fotoSE(v.storage_path || v.thumbnail_path)
                const ssim = num(v.ssim_score)
                const phash = num(v.phash_distance)
                const conf = num(v.confidence)
                const correcto = !!v.is_correct
                return (
                  <tr key={v.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-2.5">
                      {miniatura ? (
                        <a
                          href={completa ?? miniatura}
                          target="_blank"
                          rel="noreferrer"
                          className="block h-12 w-12 overflow-hidden rounded bg-surface-2"
                          title={t('spaceeyes.verif.ver-completa')}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={miniatura}
                            alt={t('spaceeyes.galeria.foto-de', { nombre: v.device_name ?? t('spaceeyes.galeria.equipo') })}
                            className="h-full w-full object-cover"
                          />
                        </a>
                      ) : (
                        <span className="flex h-12 w-12 items-center justify-center rounded bg-surface-2 text-muted">
                          <ImageOff className="h-4 w-4" strokeWidth={1.5} />
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-ink">{v.device_name ?? '—'}</td>
                    <td className="demo-num px-4 py-2.5 text-ink">{ssim !== null && ssim !== 0 ? fijo(ssim, 3, idioma) : '—'}</td>
                    <td className="demo-num px-4 py-2.5 text-ink">{phash ?? '—'}</td>
                    <td className="px-4 py-2.5">
                      <span className={v.ocr_match ? 'text-success' : 'text-error'}>
                        {v.ocr_match ? t('spaceeyes.verif.si') : t('spaceeyes.verif.no')}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={cn(
                          'whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                          correcto
                            ? 'border-[#1da85040] bg-success-soft text-[#146c39]'
                            : 'border-[#dc262640] bg-error-soft text-[#b42318]',
                        )}
                      >
                        {correcto ? t('spaceeyes.verif.correcto') : t('spaceeyes.verif.incorrecto')}
                      </span>
                    </td>
                    <td className="demo-num px-4 py-2.5 text-ink">{conf !== null ? `${(conf * 100).toFixed(0)}%` : '—'}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-muted">{fechaHora(v.processed_at, idioma)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        </>
      )}

      {!error && (pagina > 1 || hayMas) && (
        <div className="flex items-center justify-end gap-2 text-[12px] text-muted">
          <span>{t('spaceeyes.comun.pagina', { pagina })}</span>
          <Button
            size="sm"
            variant="secondary"
            aria-label={t('spaceeyes.verif.pagina-anterior')}
            disabled={pagina <= 1 || cargando}
            onClick={() => setPagina((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            {t('spaceeyes.comun.anterior')}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            aria-label={t('spaceeyes.verif.pagina-siguiente')}
            disabled={!hayMas || cargando}
            onClick={() => setPagina((p) => p + 1)}
          >
            {t('spaceeyes.comun.siguiente')}
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  )
}
