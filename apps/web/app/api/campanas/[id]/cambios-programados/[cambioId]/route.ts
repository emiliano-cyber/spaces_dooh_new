import { NextResponse } from 'next/server'
import { exigir } from '@/lib/server/auth'
import { cancelarCambioCtrl, exigirQuienPrograma } from '@/lib/server/cambios-programados-controller'
import { respuestaError } from '@/lib/server/errores'
import { registrarAccion } from '@/lib/server/acciones-repo'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// DELETE /api/campanas/:id/cambios-programados/:cambioId → lo cancela si sigue
// PENDIENTE (409 si ya corrió). Solo Dueño o Administrador, como programarlo.
// Los creativos que se habían subido para él se quedan PENDIENTES en la
// campaña: borrarlos es aparte, por si se quieren usar después.
export async function DELETE(_req: Request, { params }: { params: { id: string; cambioId: string } }) {
  const g = await exigir('comercial', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  try {
    exigirQuienPrograma(g.usuario.rol)
    const c = await cancelarCambioCtrl(params.id, params.cambioId, g.usuario.nombre)
    await registrarAccion(g.usuario, 'Canceló un cambio de creativo programado', c.campanaNombre)
    return NextResponse.json(c)
  } catch (e) {
    return respuestaError(e)
  }
}
