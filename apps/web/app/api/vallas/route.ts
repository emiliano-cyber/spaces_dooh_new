import { NextResponse } from 'next/server'
import { exigir } from '@/lib/server/auth'
import { listarVallasYGrupos, completarCuadrosDeSitiosValla } from '@/lib/server/vallas-repo'
import { crearVallaCtrl } from '@/lib/server/vallas-controller'
import { respuestaError } from '@/lib/server/errores'
import { candadoDeTarifa } from '@/lib/server/vallas-candado'
import { registrarAccion } from '@/lib/server/acciones-repo'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// VALLAS (esqueleto, 19/11). Las vallas son inventario: se leen con
// `inventario.ver` y se escriben con `inventario.crear`. No se inventó un
// módulo de permisos nuevo (eso pediría sembrar `rol_permisos`).

// GET /api/vallas → { vallas, grupos } de la organización.
//
// Antes de listar, todo sitio VALLA del inventario sin cuadros recibe uno por
// cara (dueño, 24/11: lo que está en Inventario tiene que verse aquí). Si eso
// falla, se lista igual: la pantalla no puede quedarse en blanco por esto.
export async function GET() {
  const g = await exigir('inventario', 'ver')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  try {
    await completarCuadrosDeSitiosValla()
  } catch (e) {
    console.error('[vallas] no se pudieron completar los cuadros de los sitios VALLA', e)
  }
  return NextResponse.json(await listarVallasYGrupos())
}

// POST /api/vallas { sitioId, numero, ancho, alto, cara?, notas? } → alta.
export async function POST(req: Request) {
  const g = await exigir('inventario', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  try {
    const body = await req.json().catch(() => ({}))
    const candado = await candadoDeTarifa(body)
    if (candado) return candado
    const v = await crearVallaCtrl(body)
    await registrarAccion(g.usuario, 'Dio de alta una valla', v.numero)
    return NextResponse.json(v, { status: 201 })
  } catch (e) {
    return respuestaError(e)
  }
}
