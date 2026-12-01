import { NextResponse } from 'next/server'
import { exigir } from '@/lib/server/auth'
import { borrarCambioArteCtrl, marcarCambioArteCtrl } from '@/lib/server/cambios-arte-controller'
import { respuestaError } from '@/lib/server/errores'
import { registrarAccion } from '@/lib/server/acciones-repo'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// CAMBIO-ARTE (dueño, 01/12).
// PATCH /api/campanas/:id/cambios-arte/:cambioId { hecho: boolean } (comercial.crear)
// → marca el cambio hecho (deja de avisar) o lo reabre.
export async function PATCH(req: Request, { params }: { params: { id: string; cambioId: string } }) {
  const g = await exigir('comercial', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  try {
    const c = await marcarCambioArteCtrl(params.id, params.cambioId, await req.json().catch(() => ({})), g.usuario?.nombre ?? null)
    await registrarAccion(g.usuario, c.hechoEn ? 'Marcó hecho un cambio de arte' : 'Reabrió un cambio de arte', params.id)
    return NextResponse.json(c)
  } catch (e) {
    return respuestaError(e)
  }
}

// DELETE /api/campanas/:id/cambios-arte/:cambioId (comercial.crear) → lo quita.
export async function DELETE(_req: Request, { params }: { params: { id: string; cambioId: string } }) {
  const g = await exigir('comercial', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  try {
    await borrarCambioArteCtrl(params.id, params.cambioId)
    await registrarAccion(g.usuario, 'Quitó un cambio de arte', params.id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    return respuestaError(e)
  }
}
