'use client'

import { useId, useState } from 'react'
import { toast } from 'sonner'
import { Download, Scissors } from 'lucide-react'
import { useIdioma } from '@/lib/i18n/contexto'
import { medidaEnIdioma } from '@/components/operaciones/ArteEnSitio'
import type { PiezaImpresion } from '@/lib/vallas/impresion'
import { corteDeImagen, recortePx, type CorteImagen } from '@/lib/vallas/corte'
import { REQUISITOS_RESPALDO } from '@/lib/requisitos-impresion'

// ============================================================================
//  LA IMPRESIÓN POR VALLA (dueño, 26/11) · lo que la imprenta lee dentro de
//  una orden (o de un pendiente) de un sitio de vallas: cada pieza con su
//  medida y su imagen. Una pieza sin imagen se ve, en rojo: es lo que falta.
//  Las piezas las arma el servidor (`lib/vallas/impresion.ts`); aquí solo se
//  pintan. Sin piezas, no se pinta nada (la orden es por sitio, como antes).
//
//  VALLAS-CORTE (dueño, 30/11) · cuando la imagen cruza varias vallas (un grupo
//  de una sola imagen, o vallas que la campaña juntó), la pieza trae su
//  `tramo` y aquí se dibuja CÓMO SE CORTA (`lib/vallas/corte.ts`): el lienzo al
//  que se diseña la imagen, cada valla con su medida de impresión, los marcos
//  que no se imprimen y el margen de la imprenta en cada corte. Y un botón que
//  descarga cada pieza ya cortada, hecho EN EL NAVEGADOR con un canvas: la
//  imagen ya está aquí para la vista previa, y cortarla en el servidor pediría
//  una librería de imágenes nueva para toda la flota. Un PDF o un TIFF no se
//  pueden pintar en un canvas: ahí se queda el diagrama con las medidas.
// ============================================================================

type Arte = { id: string; nombre: string; archivoUrl?: string | null; esImagen?: boolean }

export function PiezasImpresion({
  piezas,
  onAbrirArte,
  margenCm = REQUISITOS_RESPALDO.margenCm,
  arte,
  nombreArchivo,
}: {
  piezas: PiezaImpresion[] | undefined
  onAbrirArte?: (creativoId: string) => void
  /** El margen de seguridad de la imprenta de la orden (o el de la empresa). */
  margenCm?: number
  /** Los creativos de la campaña, para cortar la imagen. Sin ellos no hay descarga. */
  arte?: Arte[]
  /** Prefijo de los archivos descargados (campaña y sitio). */
  nombreArchivo?: string
}) {
  const { t, idioma } = useIdioma()
  if (!piezas?.length) return null
  return (
    <div className="mt-1.5">
      <p className="mb-0.5 text-[11px] font-medium text-muted">{t('vallas.impresion.titulo')}</p>
      <ul className="m-0 list-none space-y-0.5 p-0">
        {piezas.map((p) => (
          <li key={p.numero} className="text-[12px]">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="demo-num font-medium text-ink">
                {p.vallas.length > 1 ? t('vallas.impresion.grupo', { grupo: p.numero, vallas: p.vallas.join(', ') }) : p.numero}
              </span>
              <span className="demo-num text-muted">
                {p.ancho && p.alto ? medidaEnIdioma(p.ancho, p.alto, idioma) : t('vallas.impresion.sin-medida')}
              </span>
              {p.creativoId ? (
                onAbrirArte ? (
                  <button type="button" className="text-info hover:underline" onClick={() => onAbrirArte(p.creativoId!)}>
                    {p.creativoNombre}
                  </button>
                ) : (
                  <span className="text-ink">{p.creativoNombre}</span>
                )
              ) : (
                <span className="text-danger">{t('vallas.impresion.sin-imagen')}</span>
              )}
            </div>
            {p.tramo && p.tramo.length > 1 && (
              <Corte
                corte={corteDeImagen(p.tramo, margenCm)}
                huecos={p.tramo.map((v) => v.huecoCm)}
                arte={p.creativoId ? arte?.find((a) => a.id === p.creativoId) : undefined}
                nombreArchivo={`${nombreArchivo ? `${nombreArchivo}-` : ''}${p.numero}`}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Corte({
  corte,
  huecos,
  arte,
  nombreArchivo,
}: {
  corte: CorteImagen
  huecos: (number | null)[]
  arte?: Arte
  nombreArchivo: string
}) {
  const { t, idioma } = useIdioma()
  const [cortando, setCortando] = useState(false)
  const { piezas } = corte
  // El dibujo en CENTÍMETROS y no en metros: con un texto de 0.3 unidades el
  // navegador redondea el tamaño de letra y los rótulos salen apretados
  // («305×3m»). Multiplicar por 100 lo deja en tamaños normales.
  const K = 100
  const lienzo = { ancho: corte.lienzo.ancho * K, alto: corte.lienzo.alto * K }
  const aire = lienzo.alto * 0.18
  const vb = `${-lienzo.ancho * 0.01} ${-aire} ${lienzo.ancho * 1.02} ${lienzo.alto + aire * 2.2}`
  const fuente = Math.min(lienzo.alto * 0.11, lienzo.ancho * 0.03)
  // Dueño (01/12): «se debe de ver cómo se vería la imagen recortada en los
  // tramos». Con el arte como imagen, el diagrama lo pinta DENTRO de cada
  // pieza y, debajo, cada pieza sola. `slice` centrado es la misma colocación
  // «a sangre» de `recortePx`, así que lo que se ve es lo que se descarga.
  const imagen = arte?.esImagen && arte.archivoUrl ? arte.archivoUrl : null
  const idClip = useId().replace(/:/g, '')
  const fondo = (opacidad = 1, clip?: string) =>
    imagen ? (
      <image
        href={imagen}
        x={0}
        y={0}
        width={lienzo.ancho}
        height={lienzo.alto}
        preserveAspectRatio="xMidYMid slice"
        opacity={opacidad}
        clipPath={clip}
      />
    ) : null

  async function descargar() {
    if (!arte?.archivoUrl) return
    setCortando(true)
    try {
      const r = await fetch(arte.archivoUrl)
      if (!r.ok) throw new Error(String(r.status))
      const blob = await r.blob()
      const img = await createImageBitmap(blob)
      const tipo = blob.type === 'image/png' ? 'image/png' : 'image/jpeg'
      const ext = tipo === 'image/png' ? 'png' : 'jpg'
      for (const p of piezas) {
        const px = recortePx(corte, p, { ancho: img.width, alto: img.height })
        const canvas = document.createElement('canvas')
        canvas.width = px.ancho
        canvas.height = px.alto
        canvas.getContext('2d')!.drawImage(img, px.x, px.y, px.ancho, px.alto, 0, 0, px.ancho, px.alto)
        const pieza = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, tipo, 0.95))
        if (!pieza) throw new Error('canvas')
        const a = document.createElement('a')
        a.href = URL.createObjectURL(pieza)
        a.download = `${nombreArchivo}-${p.numero}.${ext}`.replace(/[^\w.\-…]+/g, '_')
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
      }
      toast.success(t('vallas.corte.listas', { n: piezas.length }))
    } catch {
      toast.error(t('vallas.corte.error'))
    }
    setCortando(false)
  }

  return (
    <div className="mt-1 rounded border border-border bg-surface-2/40 p-2">
      <p className="mb-1 flex items-center gap-1 text-[11px] font-medium text-ink">
        <Scissors className="h-3 w-3" aria-hidden /> {t('vallas.corte.titulo')} ·{' '}
        <span className="demo-num">{t('vallas.corte.lienzo', { medida: medidaEnIdioma(corte.lienzo.ancho, corte.lienzo.alto, idioma) })}</span>
      </p>
      <svg viewBox={vb} className="h-auto w-full max-w-[560px]" role="img" aria-label={t('vallas.corte.titulo')}>
        {imagen && (
          <>
            <defs>
              {piezas.map((p, i) => (
                <clipPath key={p.numero} id={`${idClip}-${i}`}>
                  <rect x={p.recorte.x * K} y={p.recorte.y * K} width={p.recorte.ancho * K} height={p.recorte.alto * K} />
                </clipPath>
              ))}
            </defs>
            {/* Tenue: lo que no se imprime. Nítido: cada pieza con su margen. */}
            {fondo(0.25)}
            {piezas.map((p, i) => (
              <g key={p.numero}>{fondo(1, `url(#${idClip}-${i})`)}</g>
            ))}
          </>
        )}
        <rect x={0} y={0} width={lienzo.ancho} height={lienzo.alto} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={lienzo.alto * 0.01} />
        {piezas.map((p, i) => {
          const sig = piezas[i + 1]
          const desde = p.desde * K
          const hasta = p.hasta * K
          return (
            <g key={p.numero}>
              {/* El recorte con margen, punteado; la valla, sólida; el marco, gris. */}
              <rect
                x={p.recorte.x * K}
                y={p.recorte.y * K}
                width={p.recorte.ancho * K}
                height={p.recorte.alto * K}
                fill="none"
                stroke="var(--info)"
                strokeDasharray={`${lienzo.alto * 0.04} ${lienzo.alto * 0.03}`}
                strokeWidth={lienzo.alto * 0.012}
              />
              {!imagen && (
                <rect x={desde} y={lienzo.alto - p.alto * K} width={hasta - desde} height={p.alto * K} fill="var(--info)" fillOpacity={0.12} />
              )}
              {/* Con imagen, el número va abajo y con halo para que se lea encima del arte. */}
              <text
                x={(desde + hasta) / 2}
                y={imagen ? lienzo.alto - fuente * 0.8 : lienzo.alto / 2}
                fontSize={fuente}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="currentColor"
                stroke={imagen ? 'var(--surface, #fff)' : undefined}
                strokeWidth={imagen ? fuente * 0.18 : undefined}
                paintOrder="stroke"
              >
                {p.numero}
              </text>
              <text x={(desde + hasta) / 2} y={lienzo.alto + aire * 0.8} fontSize={fuente * 0.8} textAnchor="middle" fill="currentColor" fillOpacity={0.7}>
                {medidaEnIdioma(p.recorte.ancho, p.recorte.alto, idioma)}
              </text>
              {sig && sig.desde > p.hasta && (
                <rect x={hasta} y={0} width={sig.desde * K - hasta} height={lienzo.alto} fill="currentColor" fillOpacity={0.55} />
              )}
            </g>
          )
        })}
      </svg>
      {imagen && (
        <div className="mt-1.5">
          <p className="mb-1 text-[11px] font-medium text-muted">{t('vallas.corte.piezas')}</p>
          <div className="flex flex-wrap items-end gap-2">
            {piezas.map((p) => {
              const r = p.recorte
              return (
                <figure key={p.numero} className="m-0">
                  <svg
                    viewBox={`${r.x * K} ${r.y * K} ${r.ancho * K} ${r.alto * K}`}
                    style={{ height: 96 * (p.alto / corte.lienzo.alto), width: 'auto', aspectRatio: `${r.ancho} / ${r.alto}` }}
                    className="block rounded-sm border border-border"
                    role="img"
                    aria-label={p.numero}
                  >
                    {fondo()}
                    {/* El margen de la imprenta, marcado: se imprime pero queda detrás del marco. */}
                    {p.sangradoIzq > 0 && (
                      <rect x={r.x * K} y={r.y * K} width={p.sangradoIzq * K} height={r.alto * K} fill="#ffd84d" fillOpacity={0.5} />
                    )}
                    {p.sangradoDer > 0 && (
                      <rect x={(p.hasta) * K} y={r.y * K} width={p.sangradoDer * K} height={r.alto * K} fill="#ffd84d" fillOpacity={0.5} />
                    )}
                  </svg>
                  <figcaption className="demo-num mt-0.5 text-[10.5px] leading-tight text-muted">
                    <span className="block font-medium text-ink">{p.numero}</span>
                    <span className="block">{medidaEnIdioma(r.ancho, r.alto, idioma)}</span>
                  </figcaption>
                </figure>
              )
            })}
          </div>
        </div>
      )}
      <ul className="m-0 mt-1 list-none space-y-0.5 p-0 text-[11px] text-muted">
        {piezas.map((p, i) => (
          <li key={p.numero} className="demo-num">
            <span className="text-ink">{p.numero}</span>: {t('vallas.corte.pieza', { medida: medidaEnIdioma(p.recorte.ancho, p.recorte.alto, idioma) })}
            {(p.sangradoIzq > 0 || p.sangradoDer > 0) && ` ${t('vallas.corte.margen', { cm: corte.margenCm })}`}
            {i < piezas.length - 1 && (huecos[i] ?? 0) > 0 && ` · ${t('vallas.corte.hueco', { cm: huecos[i] ?? 0 })}`}
          </li>
        ))}
      </ul>
      {corte.huecosSinMedir && <p className="mt-1 text-[11px] text-warning">{t('vallas.corte.sin-medir')}</p>}
      {corte.altosDistintos && <p className="mt-1 text-[11px] text-warning">{t('vallas.corte.altos')}</p>}
      {arte &&
        (arte.esImagen && arte.archivoUrl ? (
          <button
            type="button"
            className="mt-1.5 inline-flex items-center gap-1 text-[12px] text-info hover:underline disabled:opacity-60"
            disabled={cortando}
            onClick={() => void descargar()}
          >
            <Download className="h-3.5 w-3.5" aria-hidden />
            {cortando ? t('vallas.corte.cortando') : t('vallas.corte.descargar')}
          </button>
        ) : (
          <p className="mt-1 text-[11px] text-muted">{t('vallas.corte.no-se-puede')}</p>
        ))}
    </div>
  )
}
