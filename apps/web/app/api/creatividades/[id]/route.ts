import { NextResponse } from 'next/server'
import { avisarCambioDeCampanas } from '@/lib/server/space-eyes-campanas'
import { exigir } from '@/lib/server/auth'
import { reemplazarCreatividad } from '@/lib/server/creativos-repo'
import { registrarAccion } from '@/lib/server/acciones-repo'
import { doohmainHabilitado, estaPublicadoEnDoohmain, retirarCreativoEnDoohmain } from '@/lib/server/doohmain'
import { esCreativoPropio } from '@/lib/server/creativos-repo'
import { validarReemplazoCreatividad } from '@/lib/server/creativos-controller'
import { respuestaError } from '@/lib/server/errores'
import { validarCreativoComo, eliminarCreativoComo } from '@/lib/server/creativos-acciones'
import { origenInterno } from '@/lib/origen-creativo'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// PATCH /api/creatividades/:id  { aprobar: boolean, motivo?: string }
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const g = await exigir('comercial', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  const body = await req.json().catch(() => null)
  if (typeof body?.aprobar !== 'boolean') {
    return NextResponse.json({ error: 'Falta aprobar (boolean)' }, { status: 400 })
  }
  const crea = await validarCreativoComo(g.usuario, params.id, body.aprobar, body.motivo)
  if (!crea) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  return NextResponse.json(crea)
}

// DELETE /api/creatividades/:id → baja el creativo.
//   · Si estaba publicado en DOOHmain: se finaliza su campaña, pero su arte NO se
//     puede quitar de la lista (la API de DOOHmain no lo permite). En vez de
//     borrarlo, se marca como "retirado — pendiente en DOOHmain" (estado honesto).
//   · Si nunca se publicó: se borra limpio.
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const g = await exigir('comercial', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  // La lógica (y por qué va primero la comprobación de que es propio) vive en
  // `eliminarCreativoComo`: el cambio programado la corre igual (07/12).
  const r = await eliminarCreativoComo(g.usuario, params.id)
  if (!r) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  return NextResponse.json(r)
}

// PUT /api/creatividades/:id  { nombre?, codigo?, archivoUrl?, formato? }
// Reemplaza el arte: retira el anterior de DOOHmain y deja el creativo en
// PENDIENTE para re-validar y re-publicar con el nuevo arte.
export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const g = await exigir('comercial', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  try {
    // Valida ANTES de tocar DOOHmain: si el arte nuevo es inválido, retirar el
    // anterior dejaría el creativo sin arte en ningún lado.
    const arte = validarReemplazoCreatividad(await req.json().catch(() => ({})))
    // Mismo orden que en DELETE: que sea propio ANTES de tocar DOOHmain.
    if (!(await esCreativoPropio(params.id))) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    let doohmain: { ok: boolean; estado?: string; error?: string } | undefined = undefined
    // v0.12.3 · si estaba publicado y DOOHmain NO confirma que finalizó el arte
    // anterior, NO se reemplaza. Antes se seguía igual y la pantalla decía «Arte
    // reemplazado»: el viejo podía quedarse sonando junto al nuevo sin que
    // nadie lo supiera. Uno que nunca se publicó se reemplaza sin preguntar.
    if (doohmainHabilitado() && (await estaPublicadoEnDoohmain(params.id))) {
      doohmain = await retirarCreativoEnDoohmain(params.id)
      if (doohmain?.ok !== true) {
        return NextResponse.json(
          {
            error:
              'No se pudo finalizar en DOOHmain el arte anterior' +
              (doohmain?.error ? ` (${doohmain.error})` : '') +
              '. No se reemplazó nada: vuelve a intentarlo cuando DOOHmain responda.',
          },
          { status: 502 },
        )
      }
    }
    // CREA-ORIGEN (20/11): arte nuevo = contenido nuevo = lo subió quien reemplaza.
    const crea = await reemplazarCreatividad(params.id, arte, origenInterno(g.usuario))
    if (!crea) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    await registrarAccion(g.usuario, 'Reemplazó creativo', crea.nombre)
    await avisarCambioDeCampanas()
    return NextResponse.json({ ...crea, doohmain })
  } catch (e) {
    return respuestaError(e)
  }
}
