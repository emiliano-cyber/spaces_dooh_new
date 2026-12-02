import 'server-only'
import type { NextResponse } from 'next/server'
import { exigirDesbloqueo, respuestaDesbloqueo } from './cambios'

// ============================================================================
//  El candado de DINERO de las vallas (26/11). La tarifa de una valla y el
//  precio único de un grupo son tarifas de lista, como `tarifaMensual` de un
//  sitio, que ya pide desbloquear la sesión (`app/api/sitios/[id]/route.ts`,
//  CAMPOS_SENSIBLES). Mismo criterio, por CAMPO y no por ruta: dar de alta o
//  acomodar vallas es trabajo diario y no debe pedir contraseña; poner o
//  cambiar su precio, sí.
// ============================================================================

const CAMPOS_DE_DINERO = ['tarifaMensual', 'tarifaCatorcenal'] as const

/** null si se puede seguir; si no, la respuesta que pide desbloquear. */
export async function candadoDeTarifa(body: unknown): Promise<NextResponse | null> {
  const tocaDinero = !!body && typeof body === 'object' && CAMPOS_DE_DINERO.some((c) => c in (body as object))
  if (!tocaDinero) return null
  const d = await exigirDesbloqueo()
  return d.ok ? null : respuestaDesbloqueo(d)
}
