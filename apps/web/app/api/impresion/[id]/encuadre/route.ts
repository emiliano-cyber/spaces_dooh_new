import { NextResponse } from 'next/server'
import { exigir } from '@/lib/server/auth'
import { fijarEncuadreCtrl } from '@/lib/server/impresion-controller'
import { respuestaError } from '@/lib/server/errores'
import { registrarAccion } from '@/lib/server/acciones-repo'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// PATCH /api/impresion/:id/encuadre { encuadreVallas: {...} }
// → qué pedazo de la imagen va en cada valla cuando una imagen cruza varias
// (VALLAS-ENCUADRE, dueño 01/12): el encuadre del tramo y el ajuste fino de
// cada pieza. Solo en Imprenta, con el mismo permiso que avanzar la orden
// (imprenta.crear). Se sanea antes de guardar; {} vuelve al corte de siempre.
// Id no uuid, de otra organización o inexistente → 404.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const g = await exigir('imprenta', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) return NextResponse.json({ error: 'Orden no encontrada' }, { status: 404 })
  try {
    const oi = await fijarEncuadreCtrl(params.id, await req.json().catch(() => ({})))
    await registrarAccion(g.usuario, 'Ajustó qué parte de la imagen va en cada valla', oi.folio)
    return NextResponse.json(oi)
  } catch (e) {
    return respuestaError(e)
  }
}
