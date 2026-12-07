// ============================================================================
//  lib/server/barrido-doohmain.ts — la pausa al terminar, aunque nadie entre.
//
//  `pausarTerminadasEnDoohmain` corría solo al cargar el shell (/api/estado).
//  Un fin de semana sin nadie en SPACE OS, una campaña que terminó el viernes
//  se seguía proyectando hasta el lunes, que es justo lo que se quería evitar
//  (07/12). Esto la corre también desde el propio proceso del servidor
//  (`instrumentation.ts`), sin cron ni nada que instalar en las máquinas.
//
//  - Recorre TODAS las empresas de la instancia: `tenants` no tiene RLS y se
//    lee con `qRaw`. Lo demás va con el tenant explícito (`qConTenant`, dentro
//    de `pausarTerminadasEnDoohmain`). Leer `creatividades` con `qRaw` daría
//    cero filas en silencio (R2), por eso NO se sacan de ahí las empresas.
//  - Con la integración apagada (las e2e, la DEMO) no toca ni la base.
//  - El intervalo es algo MAYOR que el respiro de 15 min por empresa: si
//    fuera igual, un desfase de milisegundos haría que cada vuelta encontrara
//    el respiro sin cumplir y se saltara a la empresa.
//  - Una empresa que falla no frena a las demás, y nada de esto lanza: corre
//    suelto, sin nadie que reciba el error.
//
//  Y desde el 07/12, en el mismo arranque, los CAMBIOS DE CREATIVO PROGRAMADOS
//  (`cambios-programados.ts`): cada minuto, para que un cambio de «mañana a
//  las 9» llegue a las 9 y no a las 9:15. Corren aunque DOOHmain esté apagado
//  (el cambio en SPACE OS vale igual) y nunca dos vueltas a la vez: si una
//  tarda más de un minuto (DOOHmain lento), la siguiente se la salta.
// ============================================================================

import { qRaw } from './db'
import { doohmainHabilitado } from './doohmain'
import { pausarTerminadasEnDoohmain } from './doohmain-terminadas'
import { correrCambiosProgramados } from './cambios-programados'

export const PRIMERA_MS = 60_000
export const CADA_MS = 16 * 60_000
export const CAMBIOS_CADA_MS = 60_000

/** Pasa por cada empresa y devuelve cuántos creativos se pausaron. */
export async function barrerTerminadasEnTodas(): Promise<number> {
  if (!doohmainHabilitado()) return 0
  let empresas: { id: string }[]
  try {
    empresas = await qRaw<{ id: string }>('select id::text as id from tenants order by creado_en')
  } catch (e) {
    console.error('[doohmain] barrido periódico: no se pudieron leer las empresas:', e)
    return 0
  }
  let pausados = 0
  for (const { id } of empresas) {
    try {
      const r = await pausarTerminadasEnDoohmain({ tenant: id })
      pausados += r?.pausados ?? 0
    } catch (e) {
      console.error('[doohmain] barrido periódico falló en una empresa:', e)
    }
  }
  return pausados
}

type Parar = () => void
const CLAVE = '__spaceosBarridoDoohmain'

/**
 * Arranca el barrido: el primero al minuto (que el servidor ya esté
 * sirviendo) y luego cada `CADA_MS`. Idempotente: en desarrollo el módulo se
 * puede cargar más de una vez, y dos barridos a la vez mandarían todo doble.
 */
export function iniciarBarridoDoohmain(): Parar {
  const g = globalThis as unknown as Record<string, Parar | undefined>
  const ya = g[CLAVE]
  if (ya) return ya

  let intervalo: ReturnType<typeof setInterval> | undefined
  let corriendo = false
  const cambios = setInterval(() => {
    if (corriendo) return
    corriendo = true
    void correrCambiosProgramados()
      .catch(() => undefined)
      .finally(() => {
        corriendo = false
      })
  }, CAMBIOS_CADA_MS)
  cambios.unref?.()
  const primero = setTimeout(() => {
    void barrerTerminadasEnTodas()
    intervalo = setInterval(() => void barrerTerminadasEnTodas(), CADA_MS)
    intervalo.unref?.()
  }, PRIMERA_MS)
  primero.unref?.()

  const parar: Parar = () => {
    clearTimeout(primero)
    clearInterval(cambios)
    if (intervalo) clearInterval(intervalo)
    g[CLAVE] = undefined
  }
  g[CLAVE] = parar
  return parar
}
