import { NextResponse } from 'next/server'
import { exigir } from '@/lib/server/auth'
import { cambiosArteCtrl, crearCambioArteCtrl } from '@/lib/server/cambios-arte-controller'
import { respuestaError } from '@/lib/server/errores'
import { registrarAccion } from '@/lib/server/acciones-repo'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// CAMBIO-ARTE (dueño, 01/12) · cambiar el arte en campañas largas.
//
// GET /api/campanas/:id/cambios-arte → { cambios, historial } (comercial.ver):
// las fechas en que toca cambiar el arte y qué estuvo al aire de cada creativo.
// El historial vive en la misma ruta: es lo que la ficha enseña junto.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const g = await exigir('comercial', 'ver')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  try {
    return NextResponse.json(await cambiosArteCtrl(params.id))
  } catch (e) {
    return respuestaError(e)
  }
}

// POST /api/campanas/:id/cambios-arte { fecha: 'AAAA-MM-DD', nota? } (comercial.crear)
// → un recordatorio. Solo avisa: el cambio se hace a mano. Fecha que no existe
// → 400; campaña ajena o inexistente → 404.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const g = await exigir('comercial', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  try {
    const c = await crearCambioArteCtrl(params.id, await req.json().catch(() => ({})), g.usuario?.nombre ?? null)
    await registrarAccion(g.usuario, `Programó un cambio de arte: ${c.fecha}`, params.id)
    return NextResponse.json(c, { status: 201 })
  } catch (e) {
    return respuestaError(e)
  }
}
