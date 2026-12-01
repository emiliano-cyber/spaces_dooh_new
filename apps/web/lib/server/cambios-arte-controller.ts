import 'server-only'
import { AppError } from './errores'
import { esFechaReal } from '@/lib/pendientes-creativo'
import {
  borrarCambioArte,
  crearCambioArte,
  historialCreativos,
  listarCambiosArte,
  marcarCambioArte,
} from './cambios-arte-repo'

// ============================================================================
//  lib/server/cambios-arte-controller.ts — CAMBIO-ARTE (dueño, 01/12).
//  Valida lo que llega y traduce «no es de esta organización» a 404.
// ============================================================================

const UUID = /^[0-9a-f-]{36}$/i

function leerNota(v: unknown): string | null {
  if (v == null) return null
  if (typeof v !== 'string') throw new AppError('Nota inválida', 400)
  const t = v.trim()
  if (t.length > 300) throw new AppError('La nota no puede pasar de 300 caracteres', 400)
  return t || null
}

export async function cambiosArteCtrl(campanaId: string) {
  if (!UUID.test(campanaId)) throw new AppError('Campaña no encontrada', 404)
  const [cambios, historial] = await Promise.all([listarCambiosArte(campanaId), historialCreativos(campanaId)])
  return { cambios, historial }
}

export async function crearCambioArteCtrl(campanaId: string, body: unknown, quien: string | null) {
  if (!UUID.test(campanaId)) throw new AppError('Campaña no encontrada', 404)
  const b = (body ?? {}) as Record<string, unknown>
  if (typeof b.fecha !== 'string' || !esFechaReal(b.fecha)) throw new AppError('Fecha inválida', 400)
  const c = await crearCambioArte(campanaId, { fecha: b.fecha, nota: leerNota(b.nota) }, quien)
  if (!c) throw new AppError('Campaña no encontrada', 404)
  return c
}

export async function marcarCambioArteCtrl(campanaId: string, id: string, body: unknown, quien: string | null) {
  if (!UUID.test(campanaId) || !UUID.test(id)) throw new AppError('Cambio de arte no encontrado', 404)
  const b = (body ?? {}) as Record<string, unknown>
  if (typeof b.hecho !== 'boolean') throw new AppError('Falta indicar si el cambio está hecho', 400)
  const c = await marcarCambioArte(campanaId, id, b.hecho, quien)
  if (!c) throw new AppError('Cambio de arte no encontrado', 404)
  return c
}

export async function borrarCambioArteCtrl(campanaId: string, id: string) {
  if (!UUID.test(campanaId) || !UUID.test(id)) throw new AppError('Cambio de arte no encontrado', 404)
  if (!(await borrarCambioArte(campanaId, id))) throw new AppError('Cambio de arte no encontrado', 404)
}
