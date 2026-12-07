import { NextResponse } from 'next/server'
import { exigir } from '@/lib/server/auth'
import { cambiosProgramadosCtrl, exigirQuienPrograma, programarCambioCtrl } from '@/lib/server/cambios-programados-controller'
import { respuestaError } from '@/lib/server/errores'
import { registrarAccion } from '@/lib/server/acciones-repo'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Cambio de creativo programado (dueño, 07/12): «Actualizar campaña» a una hora.
//
// GET /api/campanas/:id/cambios-programados → los de la campaña, el más
// reciente primero (comercial.ver).
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const g = await exigir('comercial', 'ver')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  try {
    return NextResponse.json(await cambiosProgramadosCtrl(params.id))
  } catch (e) {
    return respuestaError(e)
  }
}

// POST /api/campanas/:id/cambios-programados { ejecutarEn, eliminar[], aprobar[] }
// → 201. Solo Dueño o Administrador (decisión del dueño, 07/12): es aprobar
// creativos en la ficha, a una hora. Los nuevos ya se subieron PENDIENTES.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const g = await exigir('comercial', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  try {
    exigirQuienPrograma(g.usuario.rol)
    const c = await programarCambioCtrl(params.id, await req.json().catch(() => ({})), g.usuario)
    await registrarAccion(g.usuario, 'Programó un cambio de creativo', c.campanaNombre)
    return NextResponse.json(c, { status: 201 })
  } catch (e) {
    return respuestaError(e)
  }
}
