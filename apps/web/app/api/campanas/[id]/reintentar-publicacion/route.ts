import { NextResponse } from 'next/server'
import { exigir } from '@/lib/server/auth'
import { respuestaError } from '@/lib/server/errores'
import { republicarCampanaComo } from '@/lib/server/creativos-acciones'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// POST /api/campanas/:id/reintentar-publicacion → vuelve a mandar a DOOHmain una
// campaña con la publicación YA aprobada (requiere comercial.crear, igual que
// aprobarla). No cambia nada de la campaña: solo publica lo que falte, y lo ya
// publicado no se duplica. Responde la campaña y `doohmain` con el resultado
// por pantalla; sin `doohmain`, la integración está apagada en esta instancia.
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const g = await exigir('comercial', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  try {
    return NextResponse.json(await republicarCampanaComo(g.usuario, params.id))
  } catch (e) {
    return respuestaError(e)
  }
}
