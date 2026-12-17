'use client'

import { useEffect, useRef, useState, type PointerEvent as PE } from 'react'
import { toast } from 'sonner'
import { Crop, Download, RotateCcw, Scissors } from 'lucide-react'
import { useIdioma } from '@/lib/i18n/contexto'
import { medidaEnIdioma } from '@/components/operaciones/ArteEnSitio'
import { Button } from '@/components/demo/ui/Button'
import type { PiezaImpresion } from '@/lib/vallas/impresion'
import { corteDeImagen, type CorteImagen, type Rect } from '@/lib/vallas/corte'
import {
  AJUSTE_INICIAL,
  ENCUADRE_INICIAL,
  ZOOM_PIEZA,
  ZOOM_TRAMO,
  recorteAjustadoPx,
  ventanaPx,
  type AjustePieza,
  type EncuadreTramo,
  type EncuadreVallas,
} from '@/lib/vallas/encuadre'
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
//
//  01/12 · la imagen se VE recortada en el diagrama y en «Así queda cada
//  pieza». Y VALLAS-ENCUADRE (dueño, 01/12): en Imprenta se puede cambiar qué
//  pedazo va en cada valla —el encuadre de toda la imagen y un ajuste fino por
//  pieza (`lib/vallas/encuadre.ts`)—. El dibujo, las miniaturas y la descarga
//  usan el MISMO `recorteAjustadoPx`: lo que se ve es lo que se baja.
// ============================================================================

type Arte = { id: string; nombre: string; archivoUrl?: string | null; esImagen?: boolean }

export function PiezasImpresion({
  piezas,
  onAbrirArte,
  margenCm = REQUISITOS_RESPALDO.margenCm,
  arte,
  nombreArchivo,
  encuadre,
  onGuardarEncuadre,
}: {
  piezas: PiezaImpresion[] | undefined
  onAbrirArte?: (creativoId: string) => void
  /** El margen de seguridad de la imprenta de la orden (o el de la empresa). */
  margenCm?: number
  /** Los creativos de la campaña, para cortar la imagen. Sin ellos no hay descarga. */
  arte?: Arte[]
  /** Prefijo de los archivos descargados (campaña y sitio). */
  nombreArchivo?: string
  /** VALLAS-ENCUADRE · el encuadre guardado en la orden, por pieza de impresión. */
  encuadre?: EncuadreVallas
  /** Sin esto no se puede ajustar (pendientes, o sin permiso de Imprenta). */
  onGuardarEncuadre?: (e: EncuadreVallas) => Promise<void>
}) {
  const { t, idioma } = useIdioma()
  if (!piezas?.length) return null
  return (
    <div className="mt-1.5">
      <p className="mb-0.5 text-[11px] font-medium text-muted">{t('vallas.impresion.titulo')}</p>
      <ul className="m-0 list-none space-y-0.5 p-0">
        {piezas.map((p) => {
          const imagenDe = p.creativoId ? arte?.find((a) => a.id === p.creativoId) : undefined
          // 01/12 · una VALLA SOLA (una sola vista, la cara de un unipolar) no
          // trae `tramo` porque no se corta, pero es donde más se recorta el
          // arte: si su imagen viene en otra proporción, la imprenta tiene que
          // poder elegir qué parte se ve. Se arma su «tramo» de una pieza
          // (sin cortes ni margen) y solo en la orden, con la imagen ya aquí:
          // en «Por mandar a impresión» sería un recuadro vacío más.
          const tramo =
            p.tramo && p.tramo.length > 1
              ? p.tramo
              : !p.tramo && p.ancho && p.alto && imagenDe?.esImagen && imagenDe.archivoUrl
                ? [{ numero: p.numero, ancho: p.ancho, alto: p.alto, huecoCm: null }]
                : null
          return (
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
                  <button type="button" className="inline-flex min-h-[44px] items-center bg-transparent text-left text-info hover:underline fino:min-h-0" onClick={() => onAbrirArte(p.creativoId!)}>
                    {p.creativoNombre}
                  </button>
                ) : (
                  <span className="text-ink">{p.creativoNombre}</span>
                )
              ) : (
                <span className="text-danger">{t('vallas.impresion.sin-imagen')}</span>
              )}
            </div>
            {tramo && (
              <Corte
                corte={corteDeImagen(tramo, margenCm)}
                huecos={tramo.map((v) => v.huecoCm)}
                arte={imagenDe}
                nombreArchivo={`${nombreArchivo ? `${nombreArchivo}-` : ''}${p.numero}`}
                encuadre={encuadre?.[p.numero]}
                onGuardar={
                  onGuardarEncuadre
                    ? (e) => {
                        const resto = { ...(encuadre ?? {}) }
                        delete resto[p.numero]
                        return onGuardarEncuadre(e ? { ...resto, [p.numero]: e } : resto)
                      }
                    : undefined
                }
              />
            )}
          </li>
          )
        })}
      </ul>
    </div>
  )
}

const esInicial = (e: EncuadreTramo) =>
  e.zoom === 1 && e.cx === 0.5 && e.cy === 0.5 && !Object.values(e.piezas ?? {}).some((a) => a.zoom !== 1 || a.dx !== 0 || a.dy !== 0)

/** Un pedazo de la imagen (en píxeles) dibujado en un rectángulo del SVG. */
function Recorte({ href, img, fuente, destino, opacidad = 1 }: { href: string; img: { ancho: number; alto: number }; fuente: Rect; destino: Rect; opacidad?: number }) {
  return (
    <svg
      x={destino.x}
      y={destino.y}
      width={destino.ancho}
      height={destino.alto}
      viewBox={`${fuente.x} ${fuente.y} ${fuente.ancho} ${fuente.alto}`}
      preserveAspectRatio="none"
      opacity={opacidad}
    >
      <image href={href} x={0} y={0} width={img.ancho} height={img.alto} preserveAspectRatio="none" />
    </svg>
  )
}

function Corte({
  corte,
  huecos,
  arte,
  nombreArchivo,
  encuadre,
  onGuardar,
}: {
  corte: CorteImagen
  huecos: (number | null)[]
  arte?: Arte
  nombreArchivo: string
  encuadre?: EncuadreTramo
  onGuardar?: (e: EncuadreTramo | null) => Promise<void>
}) {
  const { t, idioma } = useIdioma()
  const [cortando, setCortando] = useState(false)
  const [editando, setEditando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [sel, setSel] = useState<string>('')
  const guardado = encuadre ?? ENCUADRE_INICIAL
  const [borrador, setBorrador] = useState<EncuadreTramo>(guardado)
  // Si cambia lo guardado (otra pestaña, o tras guardar), el borrador lo sigue
  // mientras no se esté editando.
  const claveGuardado = JSON.stringify(guardado)
  useEffect(() => {
    if (!editando) setBorrador(JSON.parse(claveGuardado))
  }, [claveGuardado, editando])
  const enc = editando ? borrador : guardado

  // El tamaño real de la imagen: sin él no se sabe qué píxeles van en cada pieza.
  const imagen = arte?.esImagen && arte.archivoUrl ? arte.archivoUrl : null
  const [img, setImg] = useState<{ ancho: number; alto: number } | null>(null)
  useEffect(() => {
    if (!imagen) return
    let vivo = true
    const i = new Image()
    i.onload = () => vivo && setImg({ ancho: i.naturalWidth, alto: i.naturalHeight })
    i.src = imagen
    return () => {
      vivo = false
    }
  }, [imagen])

  const { piezas } = corte
  // El dibujo en CENTÍMETROS y no en metros: con un texto de 0.3 unidades el
  // navegador redondea el tamaño de letra y los rótulos salen apretados
  // («305×3m»). Multiplicar por 100 lo deja en tamaños normales.
  const K = 100
  const lienzo = { ancho: corte.lienzo.ancho * K, alto: corte.lienzo.alto * K }
  const aire = lienzo.alto * 0.18
  const vb = `${-lienzo.ancho * 0.01} ${-aire} ${lienzo.ancho * 1.02} ${lienzo.alto + aire * 2.2}`
  const fuente = Math.min(lienzo.alto * 0.11, lienzo.ancho * 0.03)
  const verImagen = !!(imagen && img)
  const ventana = img ? ventanaPx(corte.lienzo, img, enc) : null
  const recorteDe = (p: (typeof piezas)[number]) => recorteAjustadoPx(corte, p, img!, enc)
  const destinoDe = (p: (typeof piezas)[number]): Rect => ({ x: p.recorte.x * K, y: p.recorte.y * K, ancho: p.recorte.ancho * K, alto: p.recorte.alto * K })

  const ajusteSel: AjustePieza = (sel && borrador.piezas?.[sel]) || AJUSTE_INICIAL
  const cambiarTramo = (c: Partial<EncuadreTramo>) => setBorrador((b) => ({ ...b, ...c }))
  const cambiarPieza = (c: Partial<AjustePieza>) =>
    setBorrador((b) => ({ ...b, piezas: { ...(b.piezas ?? {}), [sel]: { ...((b.piezas ?? {})[sel] ?? AJUSTE_INICIAL), ...c } } }))

  // Arrastrar la imagen en el diagrama: sin pieza elegida mueve TODA la
  // imagen; con una elegida, solo esa. La imagen sigue al dedo.
  const svgRef = useRef<SVGSVGElement>(null)
  const arrastre = useRef<{ x: number; y: number; base: EncuadreTramo } | null>(null)
  function alBajar(e: PE<SVGSVGElement>) {
    if (!editando || !img) return
    e.currentTarget.setPointerCapture(e.pointerId)
    arrastre.current = { x: e.clientX, y: e.clientY, base: borrador }
  }
  function alMover(e: PE<SVGSVGElement>) {
    const a = arrastre.current
    if (!a || !img || !svgRef.current) return
    // Pantalla → metros del lienzo (el viewBox mide 1.02 × el ancho del lienzo).
    const mPorPx = (corte.lienzo.ancho * 1.02) / svgRef.current.getBoundingClientRect().width
    const dm = { x: (e.clientX - a.x) * mPorPx, y: (e.clientY - a.y) * mPorPx }
    if (!sel) {
      const v = ventanaPx(corte.lienzo, img, a.base)
      const s = v.ancho / corte.lienzo.ancho
      setBorrador({
        ...a.base,
        cx: Math.min(1, Math.max(0, a.base.cx - (dm.x * s) / img.ancho)),
        cy: Math.min(1, Math.max(0, a.base.cy - (dm.y * s) / img.alto)),
      })
    } else {
      const p = piezas.find((x) => x.numero === sel)
      if (!p) return
      const aj = a.base.piezas?.[sel] ?? AJUSTE_INICIAL
      setBorrador({
        ...a.base,
        piezas: {
          ...(a.base.piezas ?? {}),
          [sel]: {
            ...aj,
            dx: Math.min(0.5, Math.max(-0.5, aj.dx + dm.x / (aj.zoom * p.recorte.ancho))),
            dy: Math.min(0.5, Math.max(-0.5, aj.dy + dm.y / (aj.zoom * p.recorte.alto))),
          },
        },
      })
    }
  }
  const alSoltar = () => {
    arrastre.current = null
  }

  async function guardar(e: EncuadreTramo | null) {
    if (!onGuardar) return
    setGuardando(true)
    try {
      await onGuardar(e)
      toast.success(t('vallas.encuadre.guardado'))
      setEditando(false)
      setSel('')
    } catch {
      toast.error(t('vallas.encuadre.error'))
    }
    setGuardando(false)
  }

  async function descargar() {
    if (!arte?.archivoUrl) return
    setCortando(true)
    try {
      const r = await fetch(arte.archivoUrl)
      if (!r.ok) throw new Error(String(r.status))
      const blob = await r.blob()
      const bmp = await createImageBitmap(blob)
      const tipo = blob.type === 'image/png' ? 'image/png' : 'image/jpeg'
      const ext = tipo === 'image/png' ? 'png' : 'jpg'
      for (const p of piezas) {
        // El mismo recorte que se ve en el diagrama (con el encuadre).
        const px = recorteAjustadoPx(corte, p, { ancho: bmp.width, alto: bmp.height }, enc)
        const canvas = document.createElement('canvas')
        canvas.width = px.ancho
        canvas.height = px.alto
        canvas.getContext('2d')!.drawImage(bmp, px.x, px.y, px.ancho, px.alto, 0, 0, px.ancho, px.alto)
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

  const deslizador = (etiqueta: string, valor: number, min: number, max: number, paso: number, al: (v: number) => void, fmt: (v: number) => string) => (
    <label className="flex items-center gap-2 text-[11px] text-muted">
      <span className="w-36 shrink-0">{etiqueta}</span>
      <input type="range" min={min} max={max} step={paso} value={valor} onChange={(e) => al(Number(e.target.value))} className="w-40 accent-[var(--info)]" />
      <span className="demo-num w-10 text-ink">{fmt(valor)}</span>
    </label>
  )
  const pct = (v: number) => `${Math.round(v * 100)}%`

  return (
    <div className="mt-1 rounded border border-border bg-surface-2/40 p-2">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 flex items-center gap-1 text-[11px] font-medium text-ink">
          <Scissors className="h-3 w-3" aria-hidden /> {t('vallas.corte.titulo')} ·{' '}
          <span className="demo-num">{t('vallas.corte.lienzo', { medida: medidaEnIdioma(corte.lienzo.ancho, corte.lienzo.alto, idioma) })}</span>
          {!esInicial(guardado) && <span className="ml-1 rounded-full bg-info/10 px-1.5 text-[10px] text-info">{t('vallas.encuadre.ajustado')}</span>}
        </p>
        {onGuardar && verImagen && !editando && (
          <Button size="sm" variant="secondary" onClick={() => { setBorrador(guardado); setEditando(true) }}>
            <Crop className="h-3.5 w-3.5" /> {t('vallas.encuadre.ajustar')}
          </Button>
        )}
      </div>
      <svg
        ref={svgRef}
        viewBox={vb}
        className={`h-auto w-full max-w-[560px] ${editando ? 'cursor-grab touch-none active:cursor-grabbing' : ''}`}
        role="img"
        aria-label={t('vallas.corte.titulo')}
        onPointerDown={alBajar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
      >
        {verImagen && ventana && (
          <>
            {/* Tenue: lo que no se imprime. Nítido: cada pieza con su margen. */}
            <Recorte href={imagen!} img={img!} fuente={ventana} destino={{ x: 0, y: 0, ancho: lienzo.ancho, alto: lienzo.alto }} opacidad={0.25} />
            {piezas.map((p) => (
              <Recorte key={p.numero} href={imagen!} img={img!} fuente={recorteDe(p)} destino={destinoDe(p)} />
            ))}
          </>
        )}
        <rect x={0} y={0} width={lienzo.ancho} height={lienzo.alto} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={lienzo.alto * 0.01} />
        {piezas.map((p, i) => {
          const sig = piezas[i + 1]
          const desde = p.desde * K
          const hasta = p.hasta * K
          const elegida = editando && sel === p.numero
          return (
            <g key={p.numero}>
              {/* El recorte con margen, punteado; la valla, sólida; el marco, gris. */}
              <rect
                x={p.recorte.x * K}
                y={p.recorte.y * K}
                width={p.recorte.ancho * K}
                height={p.recorte.alto * K}
                fill="none"
                stroke={elegida ? 'var(--warning, #d97706)' : 'var(--info)'}
                strokeDasharray={elegida ? undefined : `${lienzo.alto * 0.04} ${lienzo.alto * 0.03}`}
                strokeWidth={lienzo.alto * (elegida ? 0.025 : 0.012)}
              />
              {!verImagen && (
                <rect x={desde} y={lienzo.alto - p.alto * K} width={hasta - desde} height={p.alto * K} fill="var(--info)" fillOpacity={0.12} />
              )}
              {/* Con imagen, el número va abajo y con halo para que se lea encima del arte. */}
              <text
                x={(desde + hasta) / 2}
                y={verImagen ? lienzo.alto - fuente * 0.8 : lienzo.alto / 2}
                fontSize={fuente}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="currentColor"
                stroke={verImagen ? 'var(--surface, #fff)' : undefined}
                strokeWidth={verImagen ? fuente * 0.18 : undefined}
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

      {editando && img && (
        <div className="mt-1.5 space-y-1.5 rounded border border-border bg-surface p-2">
          <p className="m-0 text-[11px] text-muted">{t('vallas.encuadre.ayuda')}</p>
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-[11px] font-medium text-ink">{t('vallas.encuadre.que')}</span>
            {[{ n: '', etq: t('vallas.encuadre.toda') }, ...piezas.map((p) => ({ n: p.numero, etq: p.numero }))].map((o) => (
              <button
                key={o.n || '*'}
                type="button"
                onClick={() => setSel(o.n)}
                className={`rounded-full border px-2 py-0.5 text-[11px] ${sel === o.n ? 'border-info bg-info/10 text-info' : 'border-border text-muted hover:text-ink'}`}
              >
                {o.etq}
              </button>
            ))}
          </div>
          {!sel ? (
            <>
              {deslizador(t('vallas.encuadre.acercar'), borrador.zoom, ZOOM_TRAMO.min, ZOOM_TRAMO.max, 0.05, (v) => cambiarTramo({ zoom: v }), pct)}
              {deslizador(t('vallas.encuadre.horizontal'), borrador.cx, 0, 1, 0.01, (v) => cambiarTramo({ cx: v }), pct)}
              {deslizador(t('vallas.encuadre.vertical'), borrador.cy, 0, 1, 0.01, (v) => cambiarTramo({ cy: v }), pct)}
            </>
          ) : (
            <>
              {deslizador(t('vallas.encuadre.acercar'), ajusteSel.zoom, ZOOM_PIEZA.min, ZOOM_PIEZA.max, 0.05, (v) => cambiarPieza({ zoom: v }), pct)}
              {deslizador(t('vallas.encuadre.horizontal'), ajusteSel.dx, -0.5, 0.5, 0.01, (v) => cambiarPieza({ dx: v }), pct)}
              {deslizador(t('vallas.encuadre.vertical'), ajusteSel.dy, -0.5, 0.5, 0.01, (v) => cambiarPieza({ dy: v }), pct)}
              <button
                type="button"
                className="inline-flex items-center gap-1 text-[11px] text-info hover:underline"
                onClick={() => setBorrador((b) => { const ps = { ...(b.piezas ?? {}) }; delete ps[sel]; return { ...b, piezas: ps } })}
              >
                <RotateCcw className="h-3 w-3" aria-hidden /> {t('vallas.encuadre.pieza-igual', { pieza: sel })}
              </button>
            </>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button size="sm" variant="primary" disabled={guardando} onClick={() => void guardar(esInicial(borrador) ? null : borrador)}>
              {t('vallas.encuadre.guardar')}
            </Button>
            <Button size="sm" variant="secondary" disabled={guardando} onClick={() => { setEditando(false); setSel(''); setBorrador(guardado) }}>
              {t('vallas.encuadre.cancelar')}
            </Button>
            <button type="button" className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-ink" onClick={() => setBorrador(ENCUADRE_INICIAL)}>
              <RotateCcw className="h-3 w-3" aria-hidden /> {t('vallas.encuadre.restablecer')}
            </button>
          </div>
        </div>
      )}

      {verImagen && (
        <div className="mt-1.5">
          <p className="mb-1 text-[11px] font-medium text-muted">{t('vallas.corte.piezas')}</p>
          <div className="flex flex-wrap items-end gap-2">
            {piezas.map((p) => {
              const r = p.recorte
              const alto = 96 * (p.alto / corte.lienzo.alto)
              const ancho = alto * (r.ancho / r.alto)
              return (
                <figure key={p.numero} className="m-0 max-w-full">
                  <svg
                    viewBox={`0 0 ${r.ancho * K} ${r.alto * K}`}
                    width={ancho}
                    height={alto}
                    className={`block h-auto max-w-full rounded-sm border ${editando && sel === p.numero ? 'border-warning' : 'border-border'}`}
                    role="img"
                    aria-label={p.numero}
                  >
                    <Recorte href={imagen!} img={img!} fuente={recorteDe(p)} destino={{ x: 0, y: 0, ancho: r.ancho * K, alto: r.alto * K }} />
                    {/* El margen de la imprenta, marcado: se imprime pero queda detrás del marco. */}
                    {p.sangradoIzq > 0 && <rect x={0} y={0} width={p.sangradoIzq * K} height={r.alto * K} fill="#ffd84d" fillOpacity={0.5} />}
                    {p.sangradoDer > 0 && (
                      <rect x={(r.ancho - p.sangradoDer) * K} y={0} width={p.sangradoDer * K} height={r.alto * K} fill="#ffd84d" fillOpacity={0.5} />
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
            className="mt-1.5 inline-flex min-h-[44px] items-center gap-1 text-[12px] text-info hover:underline disabled:opacity-60 fino:min-h-0"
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
