import { NextResponse } from 'next/server'
import { z } from 'zod'
import { exigir } from '@/lib/server/auth'
import { AppError, respuestaError, validar } from '@/lib/server/errores'
import { registrarAccion } from '@/lib/server/acciones-repo'
import { vallasActivas } from '@/lib/entorno'
import { vallasDeCampana, asignarImagenValla, juntarVallas, separarVallas, VallasCampanaError } from '@/lib/server/vallas-campana-repo'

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
// VALLAS-CORTE (30/11): juntar vallas seguidas en una imagen que las cruza, o
// separar un tramo. Mismo PUT y mismos permisos: es la misma decisión (qué
// imagen va dónde).
const juntar = z.object({ reservaId: uuid, juntar: z.array(uuid).min(2, 'Se juntan dos vallas o más').max(200) }).strict()
const separar = z.object({ reservaId: uuid, separar: z.coerce.number().int().min(1).max(999) }).strict()
const cuerpo = z.union([asignacion, juntar, separar])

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
// (de todo su grupo o su tramo, si lleva una sola imagen).
// PUT { reservaId, juntar: [vallaId…] } → una imagen que cruza esas vallas.
// PUT { reservaId, separar: tramo } → cada valla vuelve a su imagen.
// Devuelve el estado nuevo.
export async function PUT(req: Request, { params }: { params: { id: string } }) {
  if (!vallasActivas()) return noEncontrada()
  const g = await exigir('comercial', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  if (!uuid.safeParse(params.id).success) return noEncontrada()
  try {
    const d = validar(cuerpo, await req.json().catch(() => ({})))
    let accion: string
    try {
      if ('juntar' in d) {
        await juntarVallas(params.id, { reservaId: d.reservaId, vallaIds: d.juntar })
        accion = 'Juntó vallas en una sola imagen'
      } else if ('separar' in d) {
        await separarVallas(params.id, { reservaId: d.reservaId, tramo: d.separar })
        accion = 'Separó vallas que llevaban una sola imagen'
      } else {
        await asignarImagenValla(params.id, d)
        accion = 'Puso la imagen de una valla'
      }
    } catch (e) {
      if (e instanceof VallasCampanaError) throw new AppError(e.message, e.status)
      throw e
    }
    await registrarAccion(g.usuario, accion, params.id)
    return NextResponse.json(await vallasDeCampana(params.id))
  } catch (e) {
    return respuestaError(e)
  }
}
