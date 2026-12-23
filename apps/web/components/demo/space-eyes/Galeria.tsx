'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  ImageOff,
  Images,
  Loader2,
  CheckSquare,
  Square,
  RefreshCw,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { ORIGENES_FOTO, selloDeFoto } from '@/lib/space-eyes-origenes'
import { Button } from '@/components/demo/ui/Button'
import { ConfirmDialog } from '@/components/demo/ui/ConfirmDialog'
import { ErrorSE, seApi, fotoSE, textoDeError } from '@/lib/data/space-eyes-se'
import {
  crearZip,
  descargarBlob,
  giroDeFoto,
  marcaDeFoto,
  nombreDescarga,
  nombreEnZip,
  normalizarGiro,
  renderizarFoto,
  type FotoConMarca,
} from '@/lib/space-eyes-marca'
import { FotoGirada, fechaHora } from './piezas'
import { formatNumero } from '@/lib/formato-numero'
import { useIdioma } from '@/lib/i18n/contexto'
import type { ClaveTexto } from '@/lib/i18n/diccionario'
import type { Idioma } from '@/lib/i18n/idiomas'
import { interpolarNodos } from '@/lib/i18n/nodos'

// ============================================================================
//  Space Eyes — galería de fotos.
//
//  Port de `gallery.html` de Space Eye: todas las fotos de los equipos de la
//  instancia, con filtros por fecha, origen y equipo, visor en grande con la
//  marca (nombre · fecha · hora) y descarga de una foto o del álbum completo con
//  esa misma marca grabada.
//
//  El visor NO pone la marca encima con CSS como el original: dibuja la foto en
//  un lienzo con `renderizarFoto`, que es exactamente lo que se descarga. Así lo
//  que se mira y lo que se manda como evidencia no pueden diferir, ni siquiera
//  con la foto girada (con CSS, la marca quedaba en la caja sin girar).
// ============================================================================

// Cuantas fotos se piden de una vez. Es ELEGIBLE porque el trabajo de revisar
// un mes no es el mismo que el de mirar lo de ayer: con 20 por pagina, auditar
// una campana entera eran decenas de clics en «siguiente».
//
// Mil sigue estando porque alguien lo va a querer, no porque sea gratis: son
// mil miniaturas en la pagina, y en un telefono se nota. El valor de fabrica
// es 50, que es el que cubre el caso de todos los dias sin castigar a nadie.
const PASOS_POR_PAGINA = [20, 50, 100, 200, 500, 1000] as const
const POR_PAGINA_INICIAL = 20

export interface FotoSE extends FotoConMarca {
  device_id: number
  thumbnail_path: string | null
  source: string | null
  campaign_name: string | null
  verification_status: string | null
  is_correct: number | boolean | null
  gps_lat: number | string | null
  gps_lng: number | string | null
}

interface EquipoSE {
  id: number
  name: string
}

interface Filtros {
  desde: string
  hasta: string
  origen: string
  equipo: string
  // La huella de UN creativo: todas las fotos en las que salio ese anuncio
  // (Space Eye, migracion 034). No se elige de una lista -una huella no se
  // puede leer ni reconocer- sino que se llega aqui desde su tarjeta en la
  // ficha del equipo, que es donde se ve de cual se trata.
  creativo: string
  // Una campana de verificacion: todas las fotos que se tomaron para ella. Se
  // llega desde su tarjeta en Campanas, por la misma razon que el creativo.
  campana: string
}

const SIN_FILTROS: Filtros = { desde: '', hasta: '', origen: '', equipo: '', creativo: '', campana: '' }

// El catálogo vive en lib/space-eyes-origenes: aquí faltaba 'campana', así que
// una prueba de campaña no tenía etiqueta ni se podía filtrar. Cada origen
// trae su clave del diccionario; el nombre sale en el idioma de quien mira.
const ORIGENES = ORIGENES_FOTO

const TEXTO_VERIFICACION: Record<string, ClaveTexto> = {
  pending: 'spaceeyes.galeria.verif.pending',
  queued: 'spaceeyes.galeria.verif.queued',
  running: 'spaceeyes.galeria.verif.running',
  verified: 'spaceeyes.galeria.verif.verified',
  failed: 'spaceeyes.galeria.verif.failed',
  skipped: 'spaceeyes.galeria.verif.skipped',
}

function mensaje(e: unknown, porOmision: string, idioma: Idioma): string {
  return textoDeError(e, idioma) || porOmision
}

// `to` llega como fecha sola, y en el servidor «<= 2026-10-01» es «<= las 00:00»:
// se perdía el día entero que el usuario eligió. Se manda hasta el último segundo.
function consulta(f: Filtros): string {
  const p: string[] = []
  if (f.equipo) p.push(`device_id=${encodeURIComponent(f.equipo)}`)
  if (f.desde) p.push(`from=${encodeURIComponent(f.desde)}`)
  if (f.hasta) p.push(`to=${encodeURIComponent(`${f.hasta} 23:59:59`)}`)
  if (f.origen) p.push(`source=${encodeURIComponent(f.origen)}`)
  if (f.creativo) p.push(`creativo=${encodeURIComponent(f.creativo)}`)
  if (f.campana) p.push(`campaign_id=${encodeURIComponent(f.campana)}`)
  return p.join('&')
}

export type Aviso = { tipo: 'exito' | 'error' | 'info'; texto: string }

export function Galeria() {
  const { t, idioma } = useIdioma()
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS)
  const [listo, setListo] = useState(false) // ya se leyó ?device_id= de la URL
  const [pagina, setPagina] = useState(1)
  const [porPagina, setPorPagina] = useState<number>(POR_PAGINA_INICIAL)
  const [fotos, setFotos] = useState<FotoSE[] | null>(null)
  const [total, setTotal] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [equipos, setEquipos] = useState<EquipoSE[]>([])

  const [abierta, setAbierta] = useState<FotoSE | null>(null)
  const [aBorrar, setABorrar] = useState<FotoSE | null>(null)
  const [borrando, setBorrando] = useState(false)

  // Borrar LAS ELEGIDAS, no una por una. Pedido del dueño el 17-dic-2026.
  // `borradoEnCurso` lleva el «3/20» mientras va: son tantas llamadas como
  // fotos —Space Eye no tiene un borrado por lotes— y sin eso la pantalla
  // parece colgada justo cuando más vale saber que algo está pasando.
  const [confirmarVarias, setConfirmarVarias] = useState(false)
  const [borradoEnCurso, setBorradoEnCurso] = useState<string | null>(null)

  const [album, setAlbum] = useState<string | null>(null) // progreso, o null si no se está bajando

  // Las fotos elegidas, ENTERAS y no solo sus números.
  //
  // Guardar los ids obligaría a tenerlas todas en pantalla para poder
  // empaquetarlas, y la gracia es justo la contraria: ir juntando lo que sirve
  // de varias páginas -y de varios filtros- y mandarlo de una vez. Lo que se
  // elige no se pierde al pasar de página ni al cambiar un filtro; se quita
  // cuando quien mira decide quitarlo.
  const [elegidas, setElegidas] = useState<Map<number, FotoSE>>(new Map())
  const elegir = useCallback((f: FotoSE) => {
    setElegidas((m) => {
      const n = new Map(m)
      if (n.has(f.id)) n.delete(f.id)
      else n.set(f.id, f)
      return n
    })
  }, [])

  // Lo dice el servidor (Space Eye, migración 034): antes el total solo
  // contaba por equipo y con un filtro de fecha salía de más. Un Space Eye
  // anterior no manda `exacto` y la pantalla sigue diciendo «filtradas».
  const [exacto, setExacto] = useState(false)

  // De quién son, cuando se mira un solo creativo y alguien le puso nombre.
  const [nombreCreativo, setNombreCreativo] = useState<string | null>(null)
  const [nombreCampana, setNombreCampana] = useState<string | null>(null)
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const avisoT = useRef<ReturnType<typeof setTimeout> | null>(null)

  const avisar = useCallback((texto: string, tipo: Aviso['tipo'] = 'info') => {
    setAviso({ texto, tipo })
    if (avisoT.current) clearTimeout(avisoT.current)
    avisoT.current = setTimeout(() => setAviso(null), 3600)
  }, [])
  useEffect(() => () => { if (avisoT.current) clearTimeout(avisoT.current) }, [])

  // La ficha de un equipo puede abrir la galería con ?device_id=4, y la
  // tarjeta de un creativo con &creativo=<huella>: ahí es donde se pide «todos
  // los comprobantes de este anuncio».
  useEffect(() => {
    const url = new URLSearchParams(window.location.search)
    const id = url.get('device_id')
    const cre = url.get('creativo')
    const cam = url.get('campaign_id')
    if (id || cre || cam) {
      setFiltros((f) => ({
        ...f,
        equipo: id ?? f.equipo,
        creativo: cre ?? f.creativo,
        campana: cam ?? f.campana,
      }))
    }
    setListo(true)
  }, [])

  useEffect(() => {
    let vivo = true
    seApi<{ devices: EquipoSE[] }>('devices')
      .then((d) => { if (vivo) setEquipos((d?.devices ?? []).map((x) => ({ id: x.id, name: x.name }))) })
      .catch(() => { /* el filtro de equipo se queda vacío; las fotos avisan si Space Eye no contesta */ })
    return () => { vivo = false }
  }, [])

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const q = consulta(filtros)
      const d = await seApi<{
        photos: FotoSE[]
        total: number
        exacto?: boolean
        creativo_nombre?: string | null
        campana_nombre?: string | null
      }>(
        `photos?page=${pagina}&limit=${porPagina}${q ? `&${q}` : ''}`,
      )
      setFotos(d?.photos ?? [])
      setTotal(Number(d?.total) || 0)
      setExacto(!!d?.exacto)
      setNombreCreativo(d?.creativo_nombre ?? null)
      setNombreCampana(d?.campana_nombre ?? null)
    } catch (e) {
      setError(mensaje(e, t('spaceeyes.galeria.error'), idioma))
    }
    setCargando(false)
  }, [filtros, pagina, porPagina, t, idioma])

  useEffect(() => {
    if (listo) void cargar()
  }, [listo, cargar])

  const cambiarFiltro = (k: keyof Filtros, v: string) => {
    setFiltros((f) => ({ ...f, [k]: v }))
    setPagina(1)
  }
  const hayFiltros = filtros.desde || filtros.hasta || filtros.origen || filtros.equipo || filtros.creativo || filtros.campana

  // Space Eye viejo cuenta el total solo por equipo: con fechas u origen, ese
  // total es de más. Por eso «hay siguiente» también mira si esta página vino
  // llena, y por eso el número solo se enseña cuando el servidor dice que es
  // el bueno.
  const totalExacto = exacto || (!filtros.desde && !filtros.hasta && !filtros.origen && !filtros.creativo)
  const paginas = Math.max(1, Math.ceil(total / porPagina))
  const haySiguiente = (fotos?.length ?? 0) === porPagina && pagina * porPagina < total

  // Si ya está entera elegida, el mismo botón la quita: es el comportamiento
  // de cualquier «seleccionar todo» y evita tener dos botones para una cosa.
  const todaLaPagina = (fotos?.length ?? 0) > 0 && fotos!.every((f) => elegidas.has(f.id))
  const elegirPagina = () => {
    setElegidas((m) => {
      const n = new Map(m)
      for (const f of fotos ?? []) {
        if (todaLaPagina) n.delete(f.id)
        else n.set(f.id, f)
      }
      return n
    })
  }

  const borrar = async () => {
    if (!aBorrar) return
    setBorrando(true)
    try {
      await seApi(`photos/${aBorrar.id}`, { method: 'DELETE' })
      const id = aBorrar.id
      setFotos((fs) => (fs ?? []).filter((f) => f.id !== id))
      setTotal((t) => Math.max(0, t - 1))
      if (abierta?.id === id) setAbierta(null)
      setABorrar(null)
      avisar(t('spaceeyes.galeria.eliminada'), 'exito')
    } catch (e) {
      avisar(t('spaceeyes.galeria.no-eliminar', { motivo: mensaje(e, t('spaceeyes.comun.error-desconocido'), idioma) }), 'error')
    }
    setBorrando(false)
  }

  /**
   * Borra todas las fotos elegidas.
   *
   * De una sola vez (23-dic-2026): Space Eye recibe la lista y contesta cuáles
   * borró. Un Space Eye anterior no conoce la ruta (404) y entonces se va una
   * por una, EN SERIE, como antes, para no tirarle cincuenta borrados a la vez.
   *
   * Lo que falla se queda elegido y se dice cuántas fueron. Así el segundo
   * intento es volver a pulsar el mismo botón, y no buscar a mano cuáles no
   * se habían ido.
   */
  const borrarElegidas = async () => {
    const lote = [...elegidas.values()]
    if (lote.length === 0) return
    setBorrando(true)
    const idas = new Set<number>()
    let unaPorUna = false
    try {
      for (let i = 0; i < lote.length; i += 500) {
        const r = await seApi<{ borradas?: number[] }>('photos/borrar', {
          method: 'POST',
          body: { ids: lote.slice(i, i + 500).map((f) => f.id) },
        })
        for (const id of r?.borradas ?? []) idas.add(Number(id))
        setBorradoEnCurso(`${Math.min(i + 500, lote.length)}/${lote.length}`)
      }
    } catch (e) {
      unaPorUna = e instanceof ErrorSE && (e.status === 404 || e.status === 405)
    }
    if (unaPorUna) {
      for (let i = 0; i < lote.length; i++) {
        try {
          await seApi(`photos/${lote[i].id}`, { method: 'DELETE' })
          idas.add(lote[i].id)
        } catch {
          /* se cuenta abajo: una que no se pudo borrar no detiene a las demás */
        }
        setBorradoEnCurso(`${i + 1}/${lote.length}`)
      }
    }
    const fallidas = lote.length - idas.size
    if (idas.size > 0) {
      setFotos((fs) => (fs ?? []).filter((f) => !idas.has(f.id)))
      setTotal((n) => Math.max(0, n - idas.size))
      setElegidas((m) => {
        const n = new Map(m)
        for (const id of idas) n.delete(id)
        return n
      })
      if (abierta && idas.has(abierta.id)) setAbierta(null)
    }
    setConfirmarVarias(false)
    setBorrando(false)
    setBorradoEnCurso(null)
    if (idas.size === 0) {
      avisar(t('spaceeyes.galeria.no-eliminar.ninguna'), 'error')
    } else if (fallidas > 0) {
      avisar(t('spaceeyes.galeria.eliminadas.parcial', { n: idas.size, fallidas }), 'info')
    } else {
      avisar(
        t(idas.size === 1 ? 'spaceeyes.galeria.eliminadas.uno' : 'spaceeyes.galeria.eliminadas.otros', { n: idas.size }),
        'exito',
      )
    }
    // La página quedó con huecos y el total cambió: se vuelve a pedir para que
    // se rellene con las que siguen, en vez de dejar media rejilla vacía.
    if (idas.size > 0) void cargar()
  }

  /**
   * Empaqueta un puñado de fotos con su marca grabada y lo baja.
   *
   * Es el mismo trabajo para el álbum entero y para las elegidas a mano, y por
   * eso está una sola vez: lo que cambia es QUÉ fotos entran, no cómo se
   * empaquetan. Cada una se dibuja en un lienzo con su marca y su giro, igual
   * que en el visor, para que lo que se manda como comprobante sea exactamente
   * lo que se vio en pantalla.
   */
  const empaquetar = async (todas: FotoSE[], nombreZip: string) => {
    const entradas: { nombre: string; datos: Uint8Array }[] = []
    let fallidas = 0
    for (let i = 0; i < todas.length; i++) {
      const f = todas[i]
      try {
        const url = fotoSE(f.storage_path)
        if (!url) throw new Error('sin ruta')
        const marca = marcaDeFoto(f)
        const giro = giroDeFoto(f)
        let blob: Blob
        // Sin marca pero torcida se endereza igual: si no, el álbum saldría
        // con unas fotos derechas y otras de cabeza.
        if (marca || giro) blob = await renderizarFoto(url, giro, marca)
        else {
          const r = await fetch(url)
          if (!r.ok) throw new Error(String(r.status))
          blob = await r.blob()
        }
        entradas.push({ nombre: nombreEnZip(f), datos: new Uint8Array(await blob.arrayBuffer()) })
      } catch {
        fallidas++ // se omite la que falle, como en Space Eye
      }
      setAlbum(`${i + 1}/${todas.length}`)
    }
    if (entradas.length === 0) {
      avisar(t('spaceeyes.galeria.album.ninguna'), 'error')
      return
    }
    const zip = crearZip(entradas)
    descargarBlob(new Blob([zip as BlobPart], { type: 'application/zip' }), nombreZip)
    avisar(
      fallidas
        ? t(fallidas === 1 ? 'spaceeyes.galeria.album.parcial.uno' : 'spaceeyes.galeria.album.parcial.otros', { n: fallidas })
        : t('spaceeyes.galeria.album.listo'),
      fallidas ? 'info' : 'exito',
    )
  }

  // Como se llama el archivo que se baja. Con el nombre del creativo cuando
  // lo hay: un correo con «comprobantes.zip» obliga a quien lo recibe a abrirlo
  // para saber de qué campaña es.
  const nombreDelPaquete = () => {
    const como = nombreCampana || nombreCreativo
    if (!como) return 'comprobantes.zip'
    return `${como.replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '_') || 'comprobantes'}.zip`
  }

  // Todas las fotos que coinciden con los filtros, de 100 en 100, con su marca.
  const descargarAlbum = async () => {
    if (album) return
    setAlbum(t('spaceeyes.galeria.preparando'))
    try {
      const q = consulta(filtros)
      let todas: FotoSE[] = []
      for (let p = 1; p <= 500; p++) {
        const d = await seApi<{ photos: FotoSE[]; total: number }>(`photos?limit=100&page=${p}${q ? `&${q}` : ''}`)
        const lote = d?.photos ?? []
        todas = todas.concat(lote)
        if (lote.length < 100 || todas.length >= (Number(d?.total) || todas.length)) break
      }
      if (todas.length === 0) {
        avisar(t('spaceeyes.galeria.album.vacio'), 'info')
        return
      }
      await empaquetar(todas, 'album_fotos.zip')
    } catch (e) {
      avisar(t('spaceeyes.galeria.album.error', { motivo: mensaje(e, t('spaceeyes.comun.error-desconocido'), idioma) }), 'error')
    } finally {
      setAlbum(null)
    }
  }

  // Y solo las elegidas, que es lo que de verdad se le manda a un cliente: el
  // álbum trae lo que coincide con los filtros, no lo que alguien escogió.
  const descargarElegidas = async () => {
    if (album || elegidas.size === 0) return
    setAlbum(t('spaceeyes.galeria.preparando'))
    try {
      await empaquetar([...elegidas.values()], nombreDelPaquete())
    } catch (e) {
      avisar(t('spaceeyes.galeria.album.error', { motivo: mensaje(e, t('spaceeyes.comun.error-desconocido'), idioma) }), 'error')
    } finally {
      setAlbum(null)
    }
  }

  const indiceAbierta = useMemo(
    () => (abierta && fotos ? fotos.findIndex((f) => f.id === abierta.id) : -1),
    [abierta, fotos],
  )

  const selectCls =
    'h-9 rounded border border-border-strong bg-surface px-2 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent'

  return (
    <div className="w-full space-y-4">
      {/* Encabezado, el mismo patrón que el listado de equipos */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-2 text-ink">
          <Images className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-[12rem] flex-1">
          <h1 className="text-2xl text-ink">{t('spaceeyes.galeria.titulo')}</h1>
          <p className="text-[13px] text-muted">{t('spaceeyes.galeria.descripcion')}</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Al cambiar el tamano se vuelve a la pagina 1: quedarse en la 7 con
              mil por pagina seria pedir la foto numero 7000, que casi nunca
              existe, y la galeria saldria vacia sin motivo visible. */}
          <label className="flex items-center gap-1.5 text-[12px] text-muted">
            {t('spaceeyes.galeria.por-pagina')}
            <select
              value={porPagina}
              onChange={(e) => { setPorPagina(Number(e.target.value)); setPagina(1) }}
              className="rounded-md border border-border-strong bg-surface px-2 py-1 text-[13px] text-ink"
            >
              {PASOS_POR_PAGINA.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
          <Button variant="secondary" size="sm" onClick={() => void cargar()} disabled={cargando}>
            {cargando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            {t('spaceeyes.comun.actualizar')}
          </Button>
          {/* Descargar no asigna ni acepta nada: en SPACE OS las descargas van
              en neutro (creativos, «Descargar HTML»). Se quita el azul para que
              la galeria se lea igual que el resto. */}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => descargarAlbum()}
            disabled={!!album || (fotos?.length ?? 0) === 0}
            title={t('spaceeyes.galeria.album.ayuda')}
          >
            {album ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            {album ? t('spaceeyes.galeria.descargando', { progreso: album }) : t('spaceeyes.galeria.album')}
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-end gap-2 rounded-md border border-border bg-surface p-3">
        <label className="flex min-w-[140px] flex-1 flex-col gap-1 sm:flex-none">
          <span className="text-[12px] text-muted">{t('spaceeyes.comun.desde')}</span>
          <input
            type="date"
            value={filtros.desde}
            max={filtros.hasta || undefined}
            onChange={(e) => cambiarFiltro('desde', e.target.value)}
            className={selectCls}
          />
        </label>
        <label className="flex min-w-[140px] flex-1 flex-col gap-1 sm:flex-none">
          <span className="text-[12px] text-muted">{t('spaceeyes.comun.hasta')}</span>
          <input
            type="date"
            value={filtros.hasta}
            min={filtros.desde || undefined}
            onChange={(e) => cambiarFiltro('hasta', e.target.value)}
            className={selectCls}
          />
        </label>
        <label className="flex min-w-[160px] flex-1 flex-col gap-1 sm:flex-none">
          <span className="text-[12px] text-muted">{t('spaceeyes.galeria.origen')}</span>
          <select value={filtros.origen} onChange={(e) => cambiarFiltro('origen', e.target.value)} className={selectCls}>
            <option value="">{t('spaceeyes.galeria.origenes')}</option>
            {ORIGENES.map((o) => (
              <option key={o.valor} value={o.valor}>{t(o.clave)}</option>
            ))}
          </select>
        </label>
        <label className="flex min-w-[180px] flex-1 flex-col gap-1 sm:max-w-xs">
          <span className="text-[12px] text-muted">{t('spaceeyes.comun.equipo')}</span>
          <select value={filtros.equipo} onChange={(e) => cambiarFiltro('equipo', e.target.value)} className={selectCls}>
            <option value="">{t('spaceeyes.comun.todos-equipos')}</option>
            {/* Si se llegó con ?device_id= de un equipo que no está en la lista */}
            {filtros.equipo && !equipos.some((x) => String(x.id) === filtros.equipo) && (
              <option value={filtros.equipo}>{t('spaceeyes.comun.equipo-n', { id: filtros.equipo })}</option>
            )}
            {equipos.map((x) => (
              <option key={x.id} value={String(x.id)}>{x.name}</option>
            ))}
          </select>
        </label>
        {hayFiltros && (
          <Button variant="ghost" size="sm" className="h-9" onClick={() => { setFiltros(SIN_FILTROS); setPagina(1) }}>
            <X className="h-3.5 w-3.5" />
            {t('spaceeyes.galeria.quitar-filtros')}
          </Button>
        )}
      </div>

      {/* Filtrar por creativo no tiene control porque una huella no se puede
          elegir de una lista: se llega aquí desde la tarjeta del anuncio, en la
          ficha del equipo. Lo que sí hace falta es DECIRLO -si no, la galería
          parece vacía sin motivo- y poder salirse de un clic. */}
      {(filtros.creativo || filtros.campana) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-2 px-3 py-2 text-[12px]">
          <span className="text-ink">
            {filtros.campana
              ? nombreCampana
                ? t('spaceeyes.galeria.de-esta-campana', { nombre: nombreCampana })
                : t('spaceeyes.galeria.de-una-campana')
              : nombreCreativo
                ? t('spaceeyes.galeria.de-este-creativo', { nombre: nombreCreativo })
                : t('spaceeyes.galeria.de-un-creativo')}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => cambiarFiltro(filtros.campana ? 'campana' : 'creativo', '')}
          >
            <X className="h-3.5 w-3.5" />
            {t('spaceeyes.galeria.todo-el-creativo')}
          </Button>
        </div>
      )}

      {error ? (
        <div className="flex items-start gap-2 rounded-md border border-error bg-error-soft p-3 text-[12px]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
          <div className="min-w-0 flex-1">
            <div className="font-medium text-ink">{t('spaceeyes.galeria.error')}</div>
            <div className="text-muted">{error}</div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => void cargar()}>{t('spaceeyes.comun.reintentar')}</Button>
        </div>
      ) : cargando && !fotos ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="aspect-[4/3] animate-pulse rounded-md bg-surface-2" />
          ))}
        </div>
      ) : (fotos?.length ?? 0) === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-md border border-border bg-surface-2 px-3 py-14 text-center text-[13px] text-muted">
          <ImageOff className="h-5 w-5" strokeWidth={1.4} />
          {hayFiltros ? t('spaceeyes.galeria.vacio.filtros') : t('spaceeyes.galeria.vacio')}
        </div>
      ) : (
        <>
          {/* Elegir y mandar.
              El álbum baja TODO lo que coincide con los filtros; esto baja lo
              que alguien escogió, que casi nunca es lo mismo. La cuenta y el
              botón viven arriba -no flotando sobre las fotos- para que se vean
              igual en el teléfono, donde no hay sitio para una barra encima de
              la cuadrícula. */}
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface px-3 py-2">
            <Button variant="ghost" size="sm" onClick={elegirPagina}>
              {todaLaPagina ? <CheckSquare className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
              {t('spaceeyes.galeria.elegir-pagina')}
            </Button>
            {elegidas.size > 0 && (
              <>
                <span className="text-[12px] text-muted">
                  {t(elegidas.size === 1 ? 'spaceeyes.galeria.elegidas.uno' : 'spaceeyes.galeria.elegidas.otros', { n: elegidas.size })}
                </span>
                <Button variant="ghost" size="sm" onClick={() => setElegidas(new Map())}>
                  <X className="h-3.5 w-3.5" />
                  {t('spaceeyes.galeria.quitar-eleccion')}
                </Button>
                <Button variant="secondary" size="sm" className="ml-auto" onClick={() => void descargarElegidas()} disabled={!!album || borrando}>
                  {album ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                  {album ? t('spaceeyes.galeria.descargando', { progreso: album }) : t('spaceeyes.galeria.bajar-elegidas')}
                </Button>
                {/* Último y en rojo, a propósito: descargar es lo de todos los
                    días y borrar no se deshace. */}
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setConfirmarVarias(true)}
                  disabled={!!album || borrando}
                >
                  {borrando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  {borradoEnCurso
                    ? t('spaceeyes.galeria.eliminando', { progreso: borradoEnCurso })
                    : t('spaceeyes.galeria.borrar-elegidas')}
                </Button>
              </>
            )}
          </div>

          <div
            className={cn(
              'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6',
              cargando && 'opacity-60 transition-opacity',
            )}
          >
            {fotos!.map((f) => (
              <Miniatura
                key={f.id}
                foto={f}
                elegida={elegidas.has(f.id)}
                onElegir={() => elegir(f)}
                onAbrir={() => setAbierta(f)}
                onBorrar={() => setABorrar(f)}
                onAviso={avisar}
              />
            ))}
          </div>

          {(pagina > 1 || haySiguiente) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface px-4 py-2.5">
              <span className="text-[12px] text-muted">
                {totalExacto
                  ? interpolarNodos(t(total === 1 ? 'spaceeyes.galeria.total.uno' : 'spaceeyes.galeria.total.otros'), {
                      n: <span className="demo-num text-ink">{formatNumero(total, 0, idioma)}</span>,
                    })
                  : t('spaceeyes.galeria.filtradas')}
              </span>
              <div className="flex items-center gap-1.5">
                <Button variant="secondary" size="sm" disabled={pagina <= 1 || cargando} onClick={() => setPagina((p) => Math.max(1, p - 1))}>
                  <ChevronLeft className="h-3.5 w-3.5" /> {t('spaceeyes.comun.anterior')}
                </Button>
                <span className="demo-num px-1 text-[12px] text-muted">
                  {totalExacto
                    ? t('spaceeyes.comun.pagina-de', { pagina, paginas })
                    : t('spaceeyes.comun.pagina', { pagina })}
                </span>
                <Button variant="secondary" size="sm" disabled={!haySiguiente || cargando} onClick={() => setPagina((p) => p + 1)}>
                  {t('spaceeyes.comun.siguiente')} <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <Visor
        foto={abierta}
        onCerrar={() => setAbierta(null)}
        onBorrar={(f) => setABorrar(f)}
        avisar={avisar}
        anterior={indiceAbierta > 0 ? () => setAbierta(fotos![indiceAbierta - 1]) : undefined}
        siguiente={
          indiceAbierta >= 0 && fotos && indiceAbierta < fotos.length - 1
            ? () => setAbierta(fotos[indiceAbierta + 1])
            : undefined
        }
      />

      <ConfirmDialog
        open={!!aBorrar}
        onOpenChange={(v) => { if (!v) setABorrar(null) }}
        title={t('spaceeyes.galeria.eliminar')}
        confirmLabel={t('spaceeyes.comun.eliminar')}
        busy={borrando}
        onConfirm={() => void borrar()}
      >
        <p className="text-ink">
          {aBorrar?.device_name
            ? t('spaceeyes.galeria.eliminar.pregunta.de', { nombre: aBorrar.device_name })
            : t('spaceeyes.galeria.eliminar.pregunta')}
        </p>
        <p className="mt-1">{t('spaceeyes.galeria.eliminar.texto')}</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmarVarias}
        onOpenChange={(v) => { if (!v && !borrando) setConfirmarVarias(false) }}
        title={t('spaceeyes.galeria.eliminar.varias')}
        confirmLabel={t('spaceeyes.comun.eliminar')}
        busy={borrando}
        onConfirm={() => void borrarElegidas()}
      >
        <p className="text-ink">
          {t(
            elegidas.size === 1
              ? 'spaceeyes.galeria.eliminar.pregunta.varias.uno'
              : 'spaceeyes.galeria.eliminar.pregunta.varias.otros',
            { n: elegidas.size },
          )}
        </p>
        <p className="mt-1">{t('spaceeyes.galeria.eliminar.texto')}</p>
      </ConfirmDialog>

      {aviso && (
        <div
          role="status"
          className={cn(
            'fixed bottom-4 right-4 z-[70] max-w-[calc(100vw-2rem)] rounded-md border px-4 py-3 text-[13px] text-ink',
            aviso.tipo === 'exito' && 'border-success bg-success-soft',
            aviso.tipo === 'error' && 'border-error bg-error-soft',
            aviso.tipo === 'info' && 'border-border bg-surface',
          )}
        >
          {aviso.texto}
        </div>
      )}
    </div>
  )
}

// ─── Una foto de la rejilla ─────────────────────────────────────────────────

function Verificacion({ foto }: { foto: FotoSE }) {
  const t = useIdioma().t
  const st = foto.verification_status ?? 'pending'
  if (st === 'verified') {
    const ok = foto.is_correct === 1 || foto.is_correct === true
    return (
      <span className={cn('font-medium', ok ? 'text-success' : 'text-error')}>
        {ok ? t('spaceeyes.galeria.verif.correcta') : t('spaceeyes.galeria.verif.no-coincide')}
      </span>
    )
  }
  return <span className="text-muted">{TEXTO_VERIFICACION[st] ? t(TEXTO_VERIFICACION[st]) : st}</span>
}

function Miniatura({
  foto,
  elegida,
  onElegir,
  onAbrir,
  onBorrar,
  onAviso,
}: {
  foto: FotoSE
  elegida: boolean
  onElegir: () => void
  onAbrir: () => void
  onBorrar: () => void
  onAviso: (texto: string, tono: 'exito' | 'error' | 'info') => void
}) {
  const { t, idioma } = useIdioma()
  const [rota, setRota] = useState(false)
  const [bajando, setBajando] = useState(false)
  const src = fotoSE(foto.thumbnail_path || foto.storage_path)
  const giro = giroDeFoto(foto)

  // La misma descarga que el visor: se baja la foto GRANDE renderizada, no la
  // miniatura que se ve aqui. Lo que se descarga tiene que ser la foto, no su
  // vista previa.
  const descargar = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (bajando) return
    setBajando(true)
    try {
      const url = fotoSE(foto.storage_path)
      if (!url) throw new Error(t('spaceeyes.galeria.sin-archivo'))
      descargarBlob(await renderizarFoto(url, giro, marcaDeFoto(foto)), nombreDescarga(foto), 4000)
      onAviso(t('spaceeyes.galeria.descargando-foto'), 'exito')
    } catch (err) {
      onAviso(t('spaceeyes.galeria.no-descargar', { motivo: mensaje(err, t('spaceeyes.comun.error-desconocido'), idioma) }), 'error')
    }
    setBajando(false)
  }
  return (
    <div
      className={cn(
        'group overflow-hidden rounded-md border bg-surface transition-colors duration-150',
        // Elegida se ve en la TARJETA entera, no solo en la casilla: con
        // veinte miniaturas parecidas, un cuadrito marcado en una esquina no
        // se distingue de un reflejo de la foto.
        elegida ? 'border-accent ring-1 ring-accent' : 'border-border hover:border-border-strong',
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-2">
        <button
          type="button"
          onClick={onAbrir}
          className="relative block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
          aria-label={t('spaceeyes.galeria.ver-grande', { nombre: foto.device_name ?? t('spaceeyes.galeria.equipo') })}
        >
          {src && !rota ? (
            <FotoGirada
              src={src}
              alt={t('spaceeyes.galeria.alt', { id: foto.id, nombre: foto.device_name ?? t('spaceeyes.galeria.equipo') })}
              giro={giro}
              onError={() => setRota(true)}
              className="transition-opacity hover:opacity-90"
            />
          ) : (
            <span className="flex h-full flex-col items-center justify-center gap-1.5 text-muted">
              <ImageOff className="h-5 w-5" strokeWidth={1.4} />
              <span className="text-[12px]">{t('spaceeyes.galeria.no-cargar')}</span>
            </span>
          )}
        </button>
        {selloDeFoto(foto.source, foto.campaign_name, idioma) && (
          <span className="pointer-events-none absolute left-2 top-2 max-w-[calc(100%-1rem)] truncate rounded-full bg-black/60 px-2 py-0.5 text-[10.5px] text-white backdrop-blur-sm">
            {selloDeFoto(foto.source, foto.campaign_name, idioma)}
          </span>
        )}
        {/* Descargar y borrar juntos, y en ese orden: lo que se usa a diario
            queda lejos del borde donde esta el irreversible. La foto se
            descarga RENDERIZADA -con su marca y su giro-, igual que desde el
            visor y que en el album: si no, la que se baja de aqui no seria la
            misma imagen que la que se ve. */}
        {/* La casilla SIEMPRE se ve, no solo al pasar por encima como los dos
            botones de arriba: es lo que hace falta para poder mirar la
            cuadricula y saber que llevas elegido. Abajo a la izquierda porque
            arriba a la izquierda esta el sello del origen. */}
        <button
          type="button"
          onClick={onElegir}
          title={t(elegida ? 'spaceeyes.galeria.elegida' : 'spaceeyes.galeria.elegir')}
          aria-label={t(elegida ? 'spaceeyes.galeria.elegida' : 'spaceeyes.galeria.elegir')}
          aria-pressed={elegida}
          className={cn(
            'absolute bottom-2 left-2 flex h-[44px] w-[44px] items-center justify-center rounded border',
            elegida
              ? 'border-accent bg-accent text-white'
              : 'border-border-strong bg-surface/90 text-muted hover:text-ink',
            'fino:h-8 fino:w-8',
          )}
        >
          {elegida ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
        </button>
        {/* Vista móvil (09/12): los tres botones de la foto median 28 px. En
            táctil miden 44 y el de descargar se aparta a right-14 (8 + 44 + 4)
            para no encimarse con el de eliminar; con ratón vuelven a 32. */}
        <button
          type="button"
          onClick={descargar}
          disabled={bajando}
          title={t('spaceeyes.galeria.descargar-esta')}
          aria-label={t('spaceeyes.galeria.descargar-esta')}
          className="absolute right-14 top-2 flex h-[44px] w-[44px] items-center justify-center rounded border border-border-strong bg-surface text-ink transition-opacity hover:bg-surface-2 disabled:opacity-60 focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 fino:right-11 fino:h-8 fino:w-8"
        >
          {bajando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={onBorrar}
          title={t('spaceeyes.galeria.eliminar')}
          aria-label={t('spaceeyes.galeria.eliminar')}
          className="absolute right-2 top-2 flex h-[44px] w-[44px] items-center justify-center rounded border border-error bg-surface text-error transition-opacity hover:bg-error-soft focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 fino:h-8 fino:w-8"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      <div className="space-y-0.5 p-2.5 text-[12px]">
        <div className="truncate font-medium text-ink">{foto.device_name ?? t('spaceeyes.comun.equipo-n', { id: foto.device_id })}</div>
        <div className="text-muted">{fechaHora(foto.taken_at, idioma)}</div>
        <div><Verificacion foto={foto} /></div>
      </div>
    </div>
  )
}

// ─── El visor en grande ─────────────────────────────────────────────────────

/**
 * La foto en grande, con su marca y su giro, para descargarla igual que en el
 * álbum. También la abre la vista en vivo en cuanto llega la foto que se acaba
 * de pedir (23-dic-2026), sin ir a la galería ni a comprobantes.
 */
export function Visor({
  foto,
  onCerrar,
  onBorrar,
  avisar,
  anterior,
  siguiente,
}: {
  foto: FotoSE | null
  onCerrar: () => void
  /** Sin él no se ofrece borrar (la vista en vivo). */
  onBorrar?: (f: FotoSE) => void
  avisar: (t: string, tipo?: Aviso['tipo']) => void
  anterior?: () => void
  siguiente?: () => void
}) {
  const { t, idioma } = useIdioma()
  const [giroUsuario, setGiroUsuario] = useState(0)
  const [render, setRender] = useState<{ clave: string; url: string; blob: Blob } | null>(null)
  const [fallo, setFallo] = useState(false)
  const [descargando, setDescargando] = useState(false)

  // Al cambiar de foto se vuelve a la orientación que decidió Space Eye.
  useEffect(() => { setGiroUsuario(0) }, [foto?.id])

  const giro = foto ? normalizarGiro(giroUsuario + giroDeFoto(foto)) : 0
  const clave = foto ? `${foto.id}:${giro}` : ''

  // La foto se dibuja con su marca en un lienzo: lo que se ve es lo que se baja.
  useEffect(() => {
    if (!foto) return
    const url = fotoSE(foto.storage_path)
    if (!url) { setFallo(true); return }
    let vivo = true
    setFallo(false)
    renderizarFoto(url, giro, marcaDeFoto(foto))
      .then((blob) => {
        if (!vivo) return
        setRender({ clave, blob, url: URL.createObjectURL(blob) })
      })
      .catch(() => { if (vivo) setFallo(true) })
    return () => { vivo = false }
  }, [foto, giro, clave])

  // Libera la imagen anterior al reemplazarla o al cerrar.
  useEffect(() => () => { if (render) URL.revokeObjectURL(render.url) }, [render])
  useEffect(() => { if (!foto) setRender(null) }, [foto])

  const listo = render && render.clave === clave ? render : null

  const descargar = async () => {
    if (!foto) return
    setDescargando(true)
    try {
      const url = fotoSE(foto.storage_path)
      if (!url) throw new Error(t('spaceeyes.galeria.sin-archivo'))
      const blob = listo?.blob ?? (await renderizarFoto(url, giro, marcaDeFoto(foto)))
      descargarBlob(blob, nombreDescarga(foto), 4000)
      avisar(t('spaceeyes.galeria.descargando-foto'), 'exito')
    } catch (e) {
      avisar(t('spaceeyes.galeria.no-descargar', { motivo: mensaje(e, t('spaceeyes.comun.error-desconocido'), idioma) }), 'error')
    }
    setDescargando(false)
  }

  const gps =
    foto?.gps_lat && foto?.gps_lng
      ? ` · GPS ${Number(foto.gps_lat).toFixed(5)}, ${Number(foto.gps_lng).toFixed(5)}`
      : ''
  const pie = foto
    ? `${foto.device_name ?? ''}${
        foto.taken_at
          ? ` · ${idioma !== 'es' ? fechaHora(foto.taken_at, idioma) : new Date(foto.taken_at).toLocaleString('es-MX')}`
          : ''
      }${gps}`
    : ''
  const miniatura = foto ? fotoSE(foto.thumbnail_path || foto.storage_path) : null

  return (
    <Dialog.Root open={!!foto} onOpenChange={(v) => { if (!v) onCerrar() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/85 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="demo-root fixed inset-0 z-50 flex flex-col outline-none"
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' && anterior) { e.preventDefault(); anterior() }
            if (e.key === 'ArrowRight' && siguiente) { e.preventDefault(); siguiente() }
          }}
        >
          <Dialog.Title className="sr-only">
            {t('spaceeyes.galeria.foto-de', { nombre: foto?.device_name ?? t('spaceeyes.galeria.equipo') })}
          </Dialog.Title>
          <Dialog.Description className="sr-only">{pie}</Dialog.Description>

          <div className="flex shrink-0 justify-end p-2 sm:p-3">
            <Dialog.Close
              className="flex h-10 w-10 items-center justify-center rounded text-white/80 hover:bg-white/10 hover:text-white"
              aria-label={t('comun.cerrar')}
            >
              <X className="h-6 w-6" />
            </Dialog.Close>
          </div>

          {/* Clic fuera de la foto = cerrar, como en Space Eye */}
          <div
            className="relative flex min-h-0 flex-1 cursor-zoom-out items-center justify-center px-2 sm:px-14"
            onClick={(e) => { if (e.target === e.currentTarget) onCerrar() }}
          >
            {anterior && (
              <button
                type="button"
                onClick={anterior}
                aria-label={t('spaceeyes.galeria.anterior')}
                className="absolute left-1 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white/80 hover:bg-black/70 hover:text-white sm:left-3"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            {siguiente && (
              <button
                type="button"
                onClick={siguiente}
                aria-label={t('spaceeyes.galeria.siguiente')}
                className="absolute right-1 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white/80 hover:bg-black/70 hover:text-white sm:right-3"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}

            {listo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={listo.url}
                alt={t('spaceeyes.galeria.foto-de', { nombre: foto?.device_name ?? t('spaceeyes.galeria.equipo') })}
                className="max-h-full max-w-full cursor-default rounded object-contain"
              />
            ) : fallo ? (
              <div className="flex flex-col items-center gap-2 text-center text-[13px] text-white/80">
                <ImageOff className="h-6 w-6" strokeWidth={1.4} />
                {t('spaceeyes.galeria.no-cargar-foto')}
              </div>
            ) : (
              <div className="relative flex items-center justify-center">
                {miniatura && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={miniatura}
                    alt=""
                    style={giro ? { transform: `rotate(${giro}deg)` } : undefined}
                    className="max-h-[70vh] max-w-full rounded object-contain opacity-40 blur-[1px]"
                  />
                )}
                <Loader2 className="absolute h-7 w-7 animate-spin text-white" />
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 p-3 text-[13px] text-white/80 sm:p-4">
            <span className="w-full text-center sm:w-auto">{pie}</span>
            <Button variant="secondary" size="sm" onClick={() => setGiroUsuario((g) => (g + 90) % 360)}>
              <RotateCw className="h-3.5 w-3.5" /> {t('spaceeyes.galeria.rotar')}
            </Button>
            {/* Neutro, como la descarga del album */}
            <Button variant="secondary" size="sm" onClick={() => descargar()} disabled={descargando || (!listo && !fallo)}>
              {descargando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              {t('spaceeyes.comun.descargar')}
            </Button>
            {onBorrar ? (
              <Button variant="danger" size="sm" onClick={() => foto && onBorrar(foto)}>
                <Trash2 className="h-3.5 w-3.5" /> {t('spaceeyes.comun.eliminar')}
              </Button>
            ) : null}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
