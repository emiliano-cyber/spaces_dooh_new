import { NextResponse } from 'next/server'
import { z } from 'zod'
import { exigir } from '@/lib/server/auth'
import { AppError, respuestaError, validar } from '@/lib/server/errores'
import { registrarAccion } from '@/lib/server/acciones-repo'
import { vallasActivas } from '@/lib/entorno'
import { vallasDeCampana, asignarImagenValla, VallasCampanaError } from '@/lib/server/vallas-campana-repo'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// ============================================================================
//  /api/campanas/[id]/vallas (dueño, 26/11) · las vallas que ocupa cada
//  reserva de la campaña y qué imagen va en cada una. Detrás de `VALLAS=1`,
//  como el resto de Vallas: apagada, 404. Los permisos son los de poner el
//  creativo de una reserva (`PATCH /api/reservas/[id]/creativo`).
// ============================================================================

const uuid = z.string().uuid()
const asignacion = z.object({ reservaId: uuid, vallaId: uuid, creatividadId: uuid.nullable() }).strict()

const noEncontrada = () => NextResponse.json({ error: 'No encontrado' }, { status: 404 })

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  if (!vallasActivas()) return noEncontrada()
  const g = await exigir('comercial', 'ver')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  if (!uuid.safeParse(params.id).success) return noEncontrada()
  try {
    return NextResponse.json(await vallasDeCampana(params.id))
  } catch (e) {
    return respuestaError(e)
  }
}

// PUT { reservaId, vallaId, creatividadId | null } → la imagen de esa valla
// (de todo su grupo, si es de una sola imagen). Devuelve el estado nuevo.
export async function PUT(req: Request, { params }: { params: { id: string } }) {
  if (!vallasActivas()) return noEncontrada()
  const g = await exigir('comercial', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  if (!uuid.safeParse(params.id).success) return noEncontrada()
  try {
    const d = validar(asignacion, await req.json().catch(() => ({})))
    try {
      await asignarImagenValla(params.id, d)
    } catch (e) {
      if (e instanceof VallasCampanaError) throw new AppError(e.message, e.status)
      throw e
    }
    await registrarAccion(g.usuario, 'Puso la imagen de una valla', params.id)
    return NextResponse.json(await vallasDeCampana(params.id))
  } catch (e) {
    return respuestaError(e)
  }
}
