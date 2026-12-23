'use client'
import { useCallback, useEffect, useState } from 'react'

// ============================================================================
//  lib/space-eyes-vista-lista.ts — Cómo quiere ver la flota cada persona.
// ----------------------------------------------------------------------------
//  El listado de Space Eyes abre siempre en «Todos», y quien opera casi nunca
//  quiere eso: el de mantenimiento vive en «Atención», el de soporte en «Sin
//  conexión», y el que lleva una sola empresa quiere su empresa. Cada vez que
//  se entraba, que se recargaba o que se volvía de la ficha de un equipo, había
//  que volver a elegir.
//
//  Pedido del dueño el 17-dic-2026: «que siempre se guarde la configuración de
//  la vista que haya escogido el usuario».
//
//  Es preferencia de pantalla y de cada navegador, así que vive en localStorage
//  y NO toca el servidor — el mismo patrón que `lib/campanas-vista.ts`. No se
//  guarda la BÚSQUEDA: un texto escrito es una pregunta de ese momento, no una
//  vista, y encontrarse la flota recortada por algo que uno tecleó la semana
//  pasada es justo lo contrario de lo que se pide aquí.
//
//  Todo lo que se lee de localStorage se valida campo a campo: puede traer
//  basura, una versión vieja o nada, y una preferencia rota no puede tirar la
//  pantalla.
// ============================================================================

// 'manual': los que NO se actualizan solos (necesitan un toque o una visita).
export const FILTROS = ['todos', 'linea', 'sin-linea', 'atencion', 'manual'] as const
export type FiltroLista = (typeof FILTROS)[number]

export interface VistaLista {
  filtro: FiltroLista
  /** El nombre de la empresa, o 'todas'. */
  empresa: string
}

export const VISTA_LISTA_INICIAL: VistaLista = { filtro: 'todos', empresa: 'todas' }

export const CLAVE_VISTA_LISTA = 'spaces:space-eyes-vista'

function esFiltro(v: unknown): v is FiltroLista {
  return typeof v === 'string' && (FILTROS as readonly string[]).includes(v)
}

/** Lee lo guardado. Cualquier cosa rara vuelve al valor de fábrica, campo a campo. */
export function leerVistaLista(raw: string | null): VistaLista {
  if (!raw) return { ...VISTA_LISTA_INICIAL }
  let d: unknown
  try {
    d = JSON.parse(raw)
  } catch {
    return { ...VISTA_LISTA_INICIAL }
  }
  if (!d || typeof d !== 'object' || Array.isArray(d)) return { ...VISTA_LISTA_INICIAL }
  const o = d as Record<string, unknown>
  return {
    filtro: esFiltro(o.filtro) ? o.filtro : VISTA_LISTA_INICIAL.filtro,
    empresa: typeof o.empresa === 'string' && o.empresa ? o.empresa : VISTA_LISTA_INICIAL.empresa,
  }
}

export function serializarVistaLista(v: VistaLista): string {
  return JSON.stringify(v)
}

/**
 * La empresa que de verdad se aplica.
 *
 * La empresa guardada puede haber dejado de existir —se migró el último equipo,
 * o quien mira cambió de instancia—. En ese caso NO se borra la preferencia: se
 * enseña la flota entera y la elección vuelve sola el día que la empresa
 * vuelva. Borrarla sería perder, en silencio, algo que nadie pidió perder.
 *
 * Mientras la flota carga (`empresas` vacío) tampoco se decide nada: no hay
 * equipos que esconder todavía.
 */
export function empresaQueAplica(guardada: string, empresas: readonly string[]): string {
  if (guardada === 'todas') return 'todas'
  if (empresas.length === 0) return 'todas'
  return empresas.includes(guardada) ? guardada : 'todas'
}

/**
 * La clave de CADA usuario (23-dic-2026: «así como lo seleccione cada
 * usuario»). En un navegador que comparten dos personas, cada quien encuentra
 * su vista. Sin usuario todavía (la sesión aún carga) se usa la del navegador.
 */
export function claveVistaLista(usuarioId?: string | null): string {
  return usuarioId ? `${CLAVE_VISTA_LISTA}:${usuarioId}` : CLAVE_VISTA_LISTA
}

export function useVistaLista(usuarioId?: string | null) {
  const [vista, setVista] = useState<VistaLista>(VISTA_LISTA_INICIAL)

  // Se hidrata en el cliente para no romper el render del servidor. La del
  // usuario manda; si aún no tiene, la que ya guardaba el navegador (antes del
  // 23-dic se guardaba solo por navegador y no se pierde).
  useEffect(() => {
    try {
      const propia = window.localStorage.getItem(claveVistaLista(usuarioId))
      setVista(leerVistaLista(propia ?? window.localStorage.getItem(CLAVE_VISTA_LISTA)))
    } catch {
      /* localStorage no disponible (modo privado, etc.): vista de fábrica */
    }
  }, [usuarioId])

  const guardar = useCallback(
    (cambio: (v: VistaLista) => VistaLista) => {
      setVista((prev) => {
        const next = cambio(prev)
        try {
          window.localStorage.setItem(claveVistaLista(usuarioId), serializarVistaLista(next))
        } catch {
          /* sin localStorage la preferencia dura lo que dure la pestaña */
        }
        return next
      })
    },
    [usuarioId],
  )

  return {
    vista,
    elegirFiltro: (filtro: FiltroLista) => guardar((v) => ({ ...v, filtro })),
    elegirEmpresa: (empresa: string) => guardar((v) => ({ ...v, empresa })),
  }
}

// ─── La última lista vista, para pintar al instante ──────────────────────────
// Abrir Dispositivos dejaba la pantalla en blanco mientras el servidor juntaba
// la flota. Ahora se pinta enseguida lo último que se vio en este navegador y
// se actualiza solo en cuanto llega lo nuevo. Pasado un día ya no se enseña:
// estados tan viejos confunden más de lo que ayudan.
export const CLAVE_LISTA_GUARDADA = 'spaces:space-eyes-lista'
const VIGENCIA_LISTA_MS = 24 * 60 * 60 * 1000

export function leerListaGuardada<T>(raw: string | null, ahora = Date.now()): T[] | null {
  if (!raw) return null
  try {
    const d = JSON.parse(raw) as { en?: unknown; equipos?: unknown }
    if (typeof d?.en !== 'number' || !Array.isArray(d.equipos)) return null
    if (ahora - d.en > VIGENCIA_LISTA_MS || d.en > ahora + 60_000) return null
    return d.equipos as T[]
  } catch {
    return null
  }
}

export function serializarListaGuardada<T>(equipos: T[], ahora = Date.now()): string {
  return JSON.stringify({ en: ahora, equipos })
}
