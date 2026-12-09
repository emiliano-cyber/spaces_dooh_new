'use client'

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ArrowLeft, Camera, CameraOff, Loader2, Move, Type } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Button } from '@/components/demo/ui/Button'
import { usePuede } from '@/components/demo/shell/SesionContext'
import { seApi, fotoSE, ErrorSE, textoDeError } from '@/lib/data/space-eyes-se'
import {
  MARCA_POR_OMISION,
  RANGOS,
  cuerpoMarca,
  estiloTextoMarca,
  giroFoto,
  limitar,
  marcaDeEquipo,
  mismaMarca,
  posicionCaja,
  renglonesMarca,
  type AlineacionMarca,
  type ConfigMarca,
  type EstiloMarca,
  type PesoMarca,
} from '@/lib/space-eyes-marca-editor'
import { useIdioma } from '@/lib/i18n/contexto'
import { fijo } from './piezas'
import type { ClaveTexto } from '@/lib/i18n/diccionario'
import { interpolarNodos } from '@/lib/i18n/nodos'

// ============================================================================
//  Space Eyes — «Ajustar texto».
//
//  Cómo se ve la marca que Space Eye graba en cada foto de un equipo: su
//  nombre, la fecha y la hora. Se toma una foto de prueba bajo demanda (la
//  cámara NO dispara sola desde aquí), se acomoda la marca encima arrastrándola
//  y se guarda; se aplica a todas las fotos de ese equipo.
//
//  La vista previa es la marca final, no una aproximación: el recuadro tiene
//  la proporción de la foto (sin recortarla), la letra se mide en `cqw` con la
//  misma cuenta que el render (ancho / 42 · tamaño, piso de 12 px) y la caja se
//  mete a 6 px de los bordes igual que `_drawOverlay`. Ver
//  `lib/space-eyes-marca-editor.ts`.
//
//  Guardar y tomar la foto son escrituras: el BFF pide `inventario.crear`. Aquí
//  solo se refleja para no ofrecer un botón que va a contestar 403.
// ============================================================================

interface EquipoSE {
  id: number
  name: string
  online?: boolean | number
}

interface FotoRef {
  id: number
  url: string | null
  tomadaEn: string | null
  giro: 0 | 90 | 180 | 270
}

type Aviso = { tono: 'ok' | 'error'; texto: string } | null

const INTENTOS_FOTO = 15 // cada 2 s → ~30 s, lo mismo que el original

// `encabezado` lo apaga la pantalla de Ajustes, que ya pone el suyo: dos
// titulos grandes seguidos no son dos secciones, son un descuido.
export function AjustarTexto({ encabezado = true }: { encabezado?: boolean }) {
  const { t, idioma } = useIdioma()
  const puedeEditar = usePuede('inventario', 'crear')

  const [equipos, setEquipos] = useState<EquipoSE[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [deviceId, setDeviceId] = useState<string>('')
  const [cargandoEquipo, setCargandoEquipo] = useState(false)
  const [guardada, setGuardada] = useState<ConfigMarca>(MARCA_POR_OMISION)
  const [marca, setMarca] = useState<ConfigMarca>(MARCA_POR_OMISION)
  const [foto, setFoto] = useState<FotoRef | null>(null)
  const [capturando, setCapturando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [aviso, setAviso] = useState<Aviso>(null)

  // Cada cambio de equipo invalida lo que estuviera en vuelo (la carga y la
  // espera de la foto): sin esto, la foto de un equipo acaba de referencia de otro.
  const turno = useRef(0)
  const encuesta = useRef<ReturnType<typeof setInterval> | null>(null)
  const temporizadorAviso = useRef<ReturnType<typeof setTimeout> | null>(null)

  const avisar = useCallback((tono: 'ok' | 'error', texto: string) => {
    setAviso({ tono, texto })
    if (temporizadorAviso.current) clearTimeout(temporizadorAviso.current)
    temporizadorAviso.current = setTimeout(() => setAviso(null), 3200)
  }, [])

  const pararEncuesta = useCallback(() => {
    if (encuesta.current) clearInterval(encuesta.current)
    encuesta.current = null
  }, [])

  useEffect(
    () => () => {
      pararEncuesta()
      if (temporizadorAviso.current) clearTimeout(temporizadorAviso.current)
    },
    [pararEncuesta],
  )

  const ultimaFoto = useCallback(async (id: string): Promise<FotoRef | null> => {
    const d = await seApi<{ photos?: Record<string, any>[] }>(`photos?device_id=${id}&limit=1`)
    const p = d?.photos?.[0]
    if (!p) return null
    return {
      id: Number(p.id),
      url: fotoSE(p.storage_path),
      tomadaEn: p.taken_at ?? null,
      giro: giroFoto(p.display_rotation),
    }
  }, [])

  // Al cambiar de equipo: su configuración guardada y su última foto de referencia.
  const cargarEquipo = useCallback(
    async (id: string) => {
      const mio = ++turno.current
      pararEncuesta()
      setCapturando(false)
      if (!id) return
      setCargandoEquipo(true)
      try {
        const [d, f] = await Promise.all([
          seApi<{ device?: Record<string, unknown> }>(`devices/${id}`),
          ultimaFoto(id).catch(() => null),
        ])
        if (mio !== turno.current) return
        const c = marcaDeEquipo(d?.device)
        setGuardada(c)
        setMarca(c)
        setFoto(f)
      } catch (e) {
        if (mio !== turno.current) return
        avisar('error', textoDeError(e, idioma) ?? t('spaceeyes.vivo.no-leer'))
      }
      if (mio === turno.current) setCargandoEquipo(false)
    },
    [avisar, pararEncuesta, ultimaFoto, t, idioma],
  )

  useEffect(() => {
    let vivo = true
    ;(async () => {
      try {
        const d = await seApi<{ devices?: EquipoSE[] }>('devices')
        if (!vivo) return
        const lista = d?.devices ?? []
        setEquipos(lista)
        if (!lista.length) return
        // ?equipo=ID abre directamente ese equipo (enlace desde la ficha).
        const pedido = new URLSearchParams(window.location.search).get('equipo')
        const elegido =
          lista.find((x) => String(x.id) === pedido) ?? lista.find((x) => !!x.online) ?? lista[0]
        setDeviceId(String(elegido.id))
        void cargarEquipo(String(elegido.id))
      } catch (e) {
        if (vivo) setError(textoDeError(e, idioma) ?? t('spaceeyes.comun.no-consultar'))
      }
    })()
    return () => {
      vivo = false
    }
  }, [cargarEquipo, t, idioma])

  const cambiarEquipo = (id: string) => {
    if (!mismaMarca(marca, guardada) && !window.confirm(t('spaceeyes.texto.confirmar-descartar'))) return
    setDeviceId(id)
    void cargarEquipo(id)
  }

  // Una foto bajo demanda: se manda la orden y se espera a que aparezca una
  // foto nueva del equipo (distinta de la última que había).
  const tomarFoto = async () => {
    if (capturando || !deviceId) return
    const id = deviceId
    const mio = turno.current
    setCapturando(true)
    try {
      const antes = (await ultimaFoto(id).catch(() => null))?.id ?? null
      await seApi(`devices/${id}/command`, { method: 'POST', body: { command_type: 'TAKE_PHOTO', priority: 1 } })
      let intentos = 0
      pararEncuesta()
      encuesta.current = setInterval(async () => {
        intentos++
        const f = await ultimaFoto(id).catch(() => null)
        if (mio !== turno.current) return pararEncuesta()
        if (f && f.id !== antes) {
          pararEncuesta()
          setFoto(f)
          setCapturando(false)
          avisar('ok', t('spaceeyes.texto.capturada'))
        } else if (intentos >= INTENTOS_FOTO) {
          pararEncuesta()
          setCapturando(false)
          avisar('error', t('spaceeyes.texto.no-llego'))
        }
      }, 2000)
    } catch (e) {
      if (mio !== turno.current) return
      setCapturando(false)
      avisar('error', e instanceof ErrorSE && e.status === 403 ? t('spaceeyes.texto.sin-permiso-foto') : t('spaceeyes.texto.no-orden'))
    }
  }

  const guardar = async () => {
    if (!puedeEditar || !deviceId) return
    setGuardando(true)
    try {
      await seApi(`devices/${deviceId}/overlay`, { method: 'PUT', body: cuerpoMarca(marca) })
      setGuardada(marca)
      avisar('ok', t('spaceeyes.texto.guardada'))
    } catch (e) {
      avisar('error', e instanceof ErrorSE && e.status === 403 ? t('spaceeyes.texto.sin-permiso-marca') : t('spaceeyes.texto.no-guardar'))
    }
    setGuardando(false)
  }

  const fijarEstilo = <K extends keyof EstiloMarca>(k: K, v: EstiloMarca[K]) =>
    setMarca((m) => ({ ...m, style: { ...m.style, [k]: v } }))

  const equipo = equipos?.find((x) => String(x.id) === deviceId) ?? null
  const renglones = useMemo(() => renglonesMarca(equipo?.name, foto?.tomadaEn), [equipo?.name, foto?.tomadaEn])
  const sucio = !mismaMarca(marca, guardada)

  return (
    <div className="w-full space-y-4">
      {/* Sin «‹ Space Eyes» arriba, por lo mismo que en Gráficas: es una
          entrada del menú y ninguna otra pantalla enlaza aquí. Encima iba con
          otra flecha que la de las demás (ArrowLeft contra ChevronLeft). */}
      {encabezado && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-2 text-ink">
            <Type className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-[12rem] flex-1">
            <h1 className="text-2xl text-ink">{t('spaceeyes.texto.titulo')}</h1>
            <p className="text-[13px] text-muted">
              {interpolarNodos(t('spaceeyes.texto.descripcion'), {
                marca: <b className="font-medium text-ink">{t('spaceeyes.texto.marca')}</b>,
              })}
            </p>
          </div>
        </div>
      )}

      {error ? (
        <div className="flex items-start gap-2 rounded-md border border-[#dc262640] bg-error-soft p-3 text-[12px]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
          <div>
            <div className="font-medium text-ink">{t('spaceeyes.comun.no-consultar')}</div>
            <div className="text-muted">{error}</div>
          </div>
        </div>
      ) : equipos && equipos.length === 0 ? (
        <div className="rounded-md border border-border bg-surface-2 px-3 py-10 text-center text-[13px] text-muted">
          {t('spaceeyes.comun.sin-equipos')}
        </div>
      ) : (
        <>
          {/* Equipo + foto de prueba */}
          <div className="flex flex-wrap items-end gap-3 rounded-md border border-border bg-surface p-3">
            <label className="block w-full min-w-0 sm:w-auto">
              <span className="text-[12px] text-muted">{t('spaceeyes.comun.equipo')}</span>
              <select
                value={deviceId}
                onChange={(e) => cambiarEquipo(e.target.value)}
                disabled={!equipos}
                className="mt-1 h-9 w-full max-w-full rounded border border-border-strong bg-surface px-2 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-w-[240px]"
              >
                {!equipos && <option>{t('comun.cargando')}</option>}
                {(equipos ?? []).map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.name}
                    {d.online ? '' : t('spaceeyes.texto.sin-comunicacion')}
                  </option>
                ))}
              </select>
            </label>
            {/* Verde: es el mismo «Tomar foto» de la ficha del equipo, y anade
                una foto. Regla del dueno del 2026-09-30 (convenciones.md). */}
            <Button
              variant="success"
              size="md"
              onClick={() => void tomarFoto()}
              disabled={capturando || !deviceId || !puedeEditar || cargandoEquipo}
            >
              {capturando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
              {capturando ? t('spaceeyes.texto.capturando') : t('spaceeyes.texto.tomar')}
            </Button>
            <div className="flex min-w-0 flex-col gap-0.5 text-[12px]">
              {!foto && <span className="text-muted">{t('spaceeyes.texto.solo-boton')}</span>}
              {capturando && <span className="text-muted">{t('spaceeyes.texto.esperando')}</span>}
              {!puedeEditar && <span className="text-warning">{t('spaceeyes.texto.sin-permiso')}</span>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <VistaPrevia
                foto={foto}
                marca={marca}
                renglones={renglones}
                cargando={cargandoEquipo}
                editable={puedeEditar}
                onMover={(x, y) => setMarca((m) => ({ ...m, x, y }))}
              />
              {foto && puedeEditar && (
                <p className="mt-2 flex items-center gap-1.5 text-[12px] text-muted">
                  <Move className="h-3.5 w-3.5" />
                  {t('spaceeyes.texto.arrastra')}
                </p>
              )}
              {foto?.tomadaEn && (
                <p className="mt-1 text-[12px] text-muted">{t('spaceeyes.texto.fecha-foto')}</p>
              )}
            </div>

            <Controles
              marca={marca}
              deshabilitado={!puedeEditar || !deviceId}
              onEnabled={(v) => setMarca((m) => ({ ...m, enabled: v }))}
              fijar={fijarEstilo}
              pie={
                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                  <span className="demo-num text-[12px] text-muted">
                    x: {Math.round(marca.x)}% · y: {Math.round(marca.y)}%
                    {sucio && <span className="ml-2 text-warning">{t('spaceeyes.texto.sin-guardar')}</span>}
                  </span>
                  <div className="ml-auto flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setMarca(guardada)} disabled={!sucio || guardando}>
                      {t('spaceeyes.comun.descartar')}
                    </Button>
                    <Button variant="primary" size="sm" onClick={() => void guardar()} disabled={!puedeEditar || !deviceId || guardando}>
                      {guardando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      {t('spaceeyes.texto.guardar')}
                    </Button>
                  </div>
                </div>
              }
            />
          </div>
        </>
      )}

      <div aria-live="polite" className="pointer-events-none fixed bottom-5 right-5 z-50">
        {aviso && (
          <div
            role="status"
            className={cn(
              'rounded-md border px-4 py-2.5 text-[13px] text-ink shadow-sm',
              aviso.tono === 'ok' ? 'border-[#1da85040] bg-success-soft' : 'border-[#dc262640] bg-error-soft',
            )}
          >
            {aviso.texto}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── La foto con la marca encima ─────────────────────────────────────────────
function VistaPrevia({
  foto,
  marca,
  renglones,
  cargando,
  editable,
  onMover,
}: {
  foto: FotoRef | null
  marca: ConfigMarca
  renglones: string[]
  cargando: boolean
  editable: boolean
  onMover: (x: number, y: number) => void
}) {
  const t = useIdioma().t
  const recuadroRef = useRef<HTMLDivElement>(null)
  const marcaRef = useRef<HTMLDivElement>(null)
  const arrastrando = useRef(false)
  // Tamaño real de la foto YA enderezada: da la proporción del recuadro y el
  // piso de 12 px de la letra.
  const [medidaFoto, setMedidaFoto] = useState<{ url: string; w: number; h: number } | null>(null)
  const real = medidaFoto && medidaFoto.url === foto?.url ? medidaFoto : null
  const [medidas, setMedidas] = useState<{ caja: { w: number; h: number }; recuadro: { w: number; h: number } } | null>(null)

  const girada = foto?.giro === 90 || foto?.giro === 270
  const proporcion = real ? real.w / real.h : 4 / 3
  const conMarca = !!foto?.url && marca.enabled

  // Medir la caja y el recuadro para meter la marca en los bordes como el render.
  useLayoutEffect(() => {
    const r = recuadroRef.current
    const m = marcaRef.current
    if (!r || !m) return
    const medir = () =>
      setMedidas((prev) => {
        const sig = { caja: { w: m.offsetWidth, h: m.offsetHeight }, recuadro: { w: r.clientWidth, h: r.clientHeight } }
        return prev && JSON.stringify(prev) === JSON.stringify(sig) ? prev : sig
      })
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(r)
    ro.observe(m)
    return () => ro.disconnect()
  }, [conMarca, real?.w, real?.h])

  const moverA = (clientX: number, clientY: number) => {
    const box = recuadroRef.current?.getBoundingClientRect()
    if (!box || !box.width || !box.height) return
    onMover(
      limitar(((clientX - box.left) / box.width) * 100, 0, 100),
      limitar(((clientY - box.top) / box.height) * 100, 0, 100),
    )
  }

  const activo = editable && !!foto?.url

  const pos =
    medidas && medidas.recuadro.w > 0
      ? posicionCaja(marca.x, marca.y, medidas.caja, medidas.recuadro, real?.w)
      : null

  return (
    <div className="flex justify-center">
      <div
        ref={recuadroRef}
        role={activo ? 'application' : undefined}
        aria-label={activo ? t('spaceeyes.texto.posicion') : undefined}
        tabIndex={activo ? 0 : undefined}
        className={cn(
          'relative w-full select-none overflow-hidden rounded-md border border-border bg-surface-2 outline-none focus-visible:ring-2 focus-visible:ring-accent',
          activo && 'cursor-move touch-none',
        )}
        style={{
          aspectRatio: String(proporcion),
          maxWidth: `calc(70vh * ${proporcion})`,
          containerType: 'inline-size',
        }}
        onPointerDown={(e) => {
          if (!activo) return
          arrastrando.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          moverA(e.clientX, e.clientY)
        }}
        onPointerMove={(e) => {
          if (arrastrando.current) moverA(e.clientX, e.clientY)
        }}
        onPointerUp={() => {
          arrastrando.current = false
        }}
        onPointerCancel={() => {
          arrastrando.current = false
        }}
        onKeyDown={(e) => {
          if (!activo) return
          const paso = e.shiftKey ? 5 : 1
          const d = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] }[e.key]
          if (!d) return
          e.preventDefault()
          onMover(limitar(marca.x + d[0], 0, 100), limitar(marca.y + d[1], 0, 100))
        }}
      >
        {foto?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={foto.url}
            alt={t('spaceeyes.texto.alt')}
            draggable={false}
            onLoad={(e) => {
              const i = e.currentTarget
              const url = foto.url as string
              setMedidaFoto(
                girada ? { url, w: i.naturalHeight, h: i.naturalWidth } : { url, w: i.naturalWidth, h: i.naturalHeight },
              )
            }}
            className="pointer-events-none absolute max-w-none"
            style={
              girada
                ? {
                    left: '50%',
                    top: '50%',
                    width: `${100 / proporcion}cqw`,
                    height: `${100}cqw`,
                    transform: `translate(-50%, -50%) rotate(${foto.giro}deg)`,
                  }
                : { inset: 0, width: '100%', height: '100%', transform: foto.giro ? `rotate(${foto.giro}deg)` : undefined }
            }
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[13px] text-muted">
            {cargando ? <Loader2 className="h-6 w-6 animate-spin" /> : <CameraOff className="h-8 w-8" strokeWidth={1.4} />}
            {cargando ? t('comun.cargando') : t('spaceeyes.texto.previsualizar')}
          </div>
        )}

        {conMarca && (
          <div
            ref={marcaRef}
            aria-hidden
            className="pointer-events-none absolute"
            style={{
              ...estiloTextoMarca(marca.style, real?.w),
              width: 'max-content',
              ...(pos
                ? { left: pos.left, top: pos.top }
                : { left: `${marca.x}%`, top: `${marca.y}%`, transform: 'translate(-50%, -50%)' }),
            }}
          >
            {renglones.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
        )}

        {foto?.url && !marca.enabled && (
          <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2.5 py-1 text-[10.5px] font-semibold text-white">
            {t('spaceeyes.texto.desactivada')}
          </span>
        )}
      </div>
    </div>
  )
}

// ─── Los controles ───────────────────────────────────────────────────────────
function Controles({
  marca,
  deshabilitado,
  onEnabled,
  fijar,
  pie,
}: {
  marca: ConfigMarca
  deshabilitado: boolean
  onEnabled: (v: boolean) => void
  fijar: <K extends keyof EstiloMarca>(k: K, v: EstiloMarca[K]) => void
  pie: React.ReactNode
}) {
  const t = useIdioma().t
  const s = marca.style
  return (
    <div className="space-y-4 rounded-md border border-border bg-surface p-4 text-[13px]">
      <fieldset disabled={deshabilitado} className={cn('space-y-4', deshabilitado && 'opacity-60')}>
        <Interruptor etiqueta={t('spaceeyes.texto.mostrar')} valor={marca.enabled} onChange={onEnabled} fuerte />

        <Deslizador
          etiqueta={t('spaceeyes.texto.tamano')}
          valor={s.size}
          decimales={1}
          rango={RANGOS.size}
          onChange={(v) => fijar('size', v)}
        />

        <Campo etiqueta={t('spaceeyes.texto.peso')}>
          <Segmentado<PesoMarca>
            valor={s.weight}
            opciones={[
              ['normal', t('spaceeyes.texto.normal')],
              ['bold', t('spaceeyes.texto.negrita')],
            ]}
            onChange={(v) => fijar('weight', v)}
          />
        </Campo>

        <Campo etiqueta={t('spaceeyes.texto.color')}>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={s.color}
              onChange={(e) => fijar('color', e.target.value)}
              aria-label={t('spaceeyes.texto.color')}
              className="h-9 w-14 cursor-pointer rounded border border-border-strong bg-surface p-0.5"
            />
            <span className="demo-num text-[12px] uppercase text-muted">{s.color}</span>
          </div>
        </Campo>

        <Campo etiqueta={t('spaceeyes.texto.alineacion')}>
          <Segmentado<AlineacionMarca>
            valor={s.align}
            opciones={[
              ['left', t('spaceeyes.texto.izquierda')],
              ['center', t('spaceeyes.texto.centro')],
              ['right', t('spaceeyes.texto.derecha')],
            ]}
            onChange={(v) => fijar('align', v)}
          />
        </Campo>

        <Deslizador
          etiqueta={t('spaceeyes.texto.interlineado')}
          valor={s.lineSpacing}
          decimales={1}
          rango={RANGOS.lineSpacing}
          onChange={(v) => fijar('lineSpacing', v)}
        />
        <Deslizador
          etiqueta={t('spaceeyes.texto.interletra')}
          valor={s.letterSpacing}
          decimales={2}
          rango={RANGOS.letterSpacing}
          onChange={(v) => fijar('letterSpacing', v)}
        />

        <Interruptor etiqueta={t('spaceeyes.texto.sombra')} valor={s.shadow} onChange={(v) => fijar('shadow', v)} />
        <Interruptor etiqueta={t('spaceeyes.texto.fondo')} valor={s.bg} onChange={(v) => fijar('bg', v)} />
      </fieldset>
      {pie}
    </div>
  )
}

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1 text-[12px] text-muted">{etiqueta}</div>
      {children}
    </div>
  )
}

function Deslizador({
  etiqueta,
  valor,
  decimales,
  rango,
  onChange,
}: {
  etiqueta: string
  valor: number
  decimales: number
  rango: { min: number; max: number; step: number }
  onChange: (v: number) => void
}) {
  const { idioma } = useIdioma()
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-[12px] text-muted">
        {etiqueta}
        <span className="demo-num text-ink">{fijo(Number(valor), decimales, idioma)}</span>
      </span>
      <input
        type="range"
        min={rango.min}
        max={rango.max}
        step={rango.step}
        value={valor}
        onChange={(e) => onChange(Number(e.target.value))}
        // Vista móvil (09/12): el deslizador medía 16 px de alto; 44 en táctil.
        className="mt-1 h-[44px] w-full accent-[var(--accent)] fino:h-auto"
      />
    </label>
  )
}

function Interruptor({
  etiqueta,
  valor,
  onChange,
  fuerte = false,
}: {
  etiqueta: string
  valor: boolean
  onChange: (v: boolean) => void
  fuerte?: boolean
}) {
  return (
    // Vista móvil (09/12): la casilla con su etiqueta medía 20 px; la etiqueta
    // entera es el blanco del dedo y mide 44 en táctil.
    <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 fino:min-h-0">
      <span className={cn('text-ink', fuerte && 'font-medium')}>{etiqueta}</span>
      <input
        type="checkbox"
        checked={valor}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 cursor-pointer accent-[var(--accent)]"
      />
    </label>
  )
}

function Segmentado<T extends string>({
  valor,
  opciones,
  onChange,
}: {
  valor: T
  opciones: [T, string][]
  onChange: (v: T) => void
}) {
  return (
    <div className="inline-flex w-full rounded-md border border-border bg-surface p-0.5" role="radiogroup">
      {opciones.map(([v, texto]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={valor === v}
          onClick={() => onChange(v)}
          // Vista móvil (09/12): segmentado a 44 px en táctil (medía 27).
          className={cn(
            'min-h-[44px] flex-1 rounded px-2 py-1.5 transition-colors duration-150 fino:min-h-0',
            valor === v ? 'bg-surface-2 font-medium text-ink' : 'bg-transparent text-muted hover:text-ink',
          )}
        >
          {texto}
        </button>
      ))}
    </div>
  )
}
