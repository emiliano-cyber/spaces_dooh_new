import { NextResponse } from 'next/server'
import { exigir } from '@/lib/server/auth'
import { respuestaError } from '@/lib/server/errores'
import { registrarAccion } from '@/lib/server/acciones-repo'
import { esMando } from '@/lib/roles'
import { esTipoExcepcion } from '@/lib/sitio-excepciones'
import { EXCEPCION_SOLO_MANDO, ponerExcepcion, quitarExcepcion } from '@/lib/server/sitio-excepciones-repo'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// SITIO-EXCEPCIONES (dueño, 26/11). Lo que un sitio tiene permitido por
// excepción. Solo el Dueño o un Administrador (`esMando`), sobre el permiso de
// editar inventario: el permiso abre la pantalla y el rol decide la excepción.
// La bitácora lleva un texto fijo por tipo (se traduce en
// `lib/i18n/textos/actividad.ts`); el motivo queda en la propia excepción.

// PUT /api/sitios/[id]/excepciones { tipo, motivo } → la pone (o cambia su motivo).
export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const g = await exigir('inventario', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  if (!esMando(g.usuario.rol)) return NextResponse.json({ error: EXCEPCION_SOLO_MANDO }, { status: 403 })
  try {
    const body = (await req.json().catch(() => ({}))) as { tipo?: unknown; motivo?: unknown }
    if (!esTipoExcepcion(body.tipo)) return NextResponse.json({ error: 'Esa excepción no existe' }, { status: 400 })
    const motivo = typeof body.motivo === 'string' ? body.motivo.trim() : ''
    if (motivo.length < 3 || motivo.length > 500) {
      return NextResponse.json({ error: 'Escribe el motivo de la excepción (de 3 a 500 letras)' }, { status: 400 })
    }
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) return NextResponse.json({ error: 'La pantalla no existe.' }, { status: 404 })
    const r = await ponerExcepcion(params.id, body.tipo, motivo, { id: g.usuario.id ?? null, nombre: g.usuario.nombre })
    await registrarAccion(
      g.usuario,
      body.tipo === 'CONTRATO_INCOMPLETO' ? 'Permitió vender con el contrato incompleto' : 'Permitió marcas de la misma categoría',
      r.sitio,
    )
    return NextResponse.json({ ok: true, excepcion: r.excepcion })
  } catch (e) {
    return respuestaError(e)
  }
}

// DELETE /api/sitios/[id]/excepciones?tipo=… → la quita.
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const g = await exigir('inventario', 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  if (!esMando(g.usuario.rol)) return NextResponse.json({ error: EXCEPCION_SOLO_MANDO }, { status: 403 })
  try {
    const tipo = new URL(req.url).searchParams.get('tipo')
    if (!esTipoExcepcion(tipo)) return NextResponse.json({ error: 'Esa excepción no existe' }, { status: 400 })
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) return NextResponse.json({ error: 'La pantalla no tenía esa excepción' }, { status: 404 })
    const r = await quitarExcepcion(params.id, tipo)
    if (!r) return NextResponse.json({ error: 'La pantalla no tenía esa excepción' }, { status: 404 })
    await registrarAccion(
      g.usuario,
      tipo === 'CONTRATO_INCOMPLETO' ? 'Quitó el permiso de vender con el contrato incompleto' : 'Quitó el permiso de marcas de la misma categoría',
      r.sitio,
    )
    return NextResponse.json({ ok: true })
  } catch (e) {
    return respuestaError(e)
  }
}
