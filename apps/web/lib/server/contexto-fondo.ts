// ============================================================================
//  lib/server/contexto-fondo.ts — empresa y autor para el trabajo SIN petición.
//  Zona ROJA R2, aprobada por el dueño el 07/12.
// ----------------------------------------------------------------------------
//  `q()` fija la RLS con la empresa de `tenantActual()`, y ésa sale de la
//  SESIÓN. El trabajo que corre solo (el cambio de creativo programado, desde
//  el barrido del proceso) no tiene sesión: sin esto, cada consulta daría
//  CERO filas sin error — la trampa R2 que ya pasó dos veces.
//
//  `conEmpresa(ctx, fn)` corre `fn` con esa empresa y ese autor, y
//  `tenantActual()`/`autorActual()` los miran ANTES que la sesión. Así los
//  mismos controladores que usa una persona sirven para el trabajo de fondo,
//  sin una segunda copia de cada consulta con el tenant a mano.
//
//  Reglas, y no son estilo:
//   · Va en `AsyncLocalStorage`, NO en una variable del módulo: dos empresas
//     corriendo a la vez se pisarían. Y al salir de `fn` el contexto deja de
//     existir solo, sin «limpiar» nada que se pueda olvidar.
//   · Nunca se abre desde una ruta con datos del cliente: la empresa sale de
//     una fila de la base (`cambios_creativo_programados.tenant_id`).
//   · Una empresa vacía se rechaza antes de correr nada: con '' la RLS no
//     fallaría, devolvería cero filas, que es justo lo que se quiere evitar.
//   · La instancia vive en `globalThis`: el bundle de `instrumentation.ts` y
//     el de las rutas son compilaciones distintas, y dos almacenes harían que
//     uno no viera el contexto del otro.
// ============================================================================

import { AsyncLocalStorage } from 'node:async_hooks'

export interface ContextoFondo {
  tenant: string
  /** Quien queda como autor de lo que se escriba (historial, bitácora). null = Sistema. */
  autor: { id: string; nombre: string } | null
}

const CLAVE = '__spaceosContextoFondo'
const g = globalThis as unknown as Record<string, AsyncLocalStorage<ContextoFondo> | undefined>
const almacen: AsyncLocalStorage<ContextoFondo> = (g[CLAVE] ??= new AsyncLocalStorage<ContextoFondo>())

export async function conEmpresa<T>(ctx: ContextoFondo, fn: () => Promise<T>): Promise<T> {
  if (!ctx.tenant) throw new Error('conEmpresa: falta la empresa')
  return almacen.run({ tenant: ctx.tenant, autor: ctx.autor }, fn)
}

/** El contexto de fondo vigente, o null si se está atendiendo una petición. */
export function contextoFondo(): ContextoFondo | null {
  return almacen.getStore() ?? null
}
