// ============================================================================
//  lib/server/cambios-programados-controller.ts — programar, ver y cancelar un
//  cambio de creativo a una hora (07/12). Lo corre `cambios-programados.ts`.
// ----------------------------------------------------------------------------
//  Lo que se valida aquí, ANTES de guardar, para que a la hora no haya
//  sorpresas que se pudieran haber visto ahora:
//   · solo sobre una publicación APROBADA de una campaña digital (lo mismo
//     que pide «Volver a publicar»);
//   · la hora: ni pasada, ni a menos de 10 min, ni fuera de la campaña;
//   · todos los creativos son de ESA campaña (y de esta empresa: la consulta
//     lleva el tenant);
//   · los que se aprueban están PENDIENTES —subidos al programar—, y después
//     del cambio queda al menos uno aprobado (la misma regla de «Actualizar»).
//  El permiso (Dueño o Administrador) lo pone la ruta.
// ============================================================================

import 'server-only'
import { z } from 'zod'
import { AppError, validar } from './errores'
import {
  campanaParaProgramar,
  crearCambioProgramado,
  listarCambiosDeCampana,
  cancelarCambioProgramado,
  estatusDeCreativos,
} from './cambios-programados-repo'
import { revisarHoraProgramada, type ProblemaHora } from '@/lib/cambio-programado'
import { revisarPlan, type EstatusCreativo } from '@/lib/actualizar-campana'
import { zonaDelNegocio } from '@/lib/propuesta-vigencia'
import { puedeAprobarEnCampana } from '@/lib/roles'

const programarSchema = z.object({
  ejecutarEn: z.string().min(1, 'Falta la hora del cambio'),
  eliminar: z.array(z.string().uuid()).max(50).default([]),
  aprobar: z.array(z.string().uuid()).max(50).default([]),
})

// Un `throw` literal por caso, y no un mapa de textos: la guardia de
// `lib/i18n/errores-servidor.test.ts` solo ve los `new AppError('…')` literales,
// y un mensaje que no ve no se traduce.
function errorDeHora(p: ProblemaHora): never {
  switch (p) {
    case 'invalida':
      throw new AppError('La hora del cambio no es válida', 400)
    case 'pasada':
      throw new AppError('La hora del cambio ya pasó', 400)
    case 'muy-pronto':
      throw new AppError(
        'Programa el cambio al menos 10 minutos después de ahora. Para cambiarlo ya, usa «Actualizar campaña»',
        400,
      )
    case 'antes-del-inicio':
      throw new AppError('La hora del cambio es antes de que empiece la campaña', 400)
    case 'despues-del-fin':
      throw new AppError('La hora del cambio es después de que termina la campaña', 400)
  }
}

/** Programar o cancelar es de Dueño o Administrador (decisión del dueño, 07/12). */
export function exigirQuienPrograma(rol: string | null | undefined): void {
  if (!puedeAprobarEnCampana(rol)) {
    throw new AppError('Solo el Dueño o un Administrador programan un cambio de creativo', 403)
  }
}

export async function programarCambioCtrl(
  campanaId: string,
  body: unknown,
  quien: { id: string; nombre: string },
  ahora: Date = new Date(),
) {
  const d = validar(programarSchema, body)
  const camp = await campanaParaProgramar(campanaId)
  if (!camp) throw new AppError('Campaña no encontrada', 404)
  if (camp.validacion !== 'APROBADA') {
    throw new AppError('Solo se programa un cambio en una campaña con la publicación aprobada', 409)
  }
  if (camp.tipo !== 'DOOH' && camp.tipo !== 'HIBRIDA') {
    throw new AppError('El cambio programado es para campañas digitales', 409)
  }
  const cuando = new Date(d.ejecutarEn)
  const problema = revisarHoraProgramada(cuando, ahora, camp, zonaDelNegocio())
  if (problema) errorDeHora(problema)

  const estatus = await estatusDeCreativos(campanaId)
  const eliminar = [...new Set(d.eliminar)]
  const aprobar = [...new Set(d.aprobar)].filter((id) => !eliminar.includes(id))
  if ([...eliminar, ...aprobar].some((id) => !estatus.has(id))) {
    throw new AppError('Algún creativo no es de esta campaña', 400)
  }
  if (aprobar.some((id) => estatus.get(id) !== 'PENDIENTE')) {
    throw new AppError('Solo se aprueban a la hora creativos pendientes', 400)
  }
  const actuales = [...estatus].map(([id, e]) => ({ id, nombre: id, estatus: e as EstatusCreativo }))
  const plan = revisarPlan(actuales, { eliminar, aprobarExistentes: aprobar, nuevos: [] })
  if (plan === 'sin-cambios') throw new AppError('El cambio programado no cambia nada', 400)
  if (plan === 'sin-aprobados') {
    throw new AppError('Después del cambio la campaña se quedaría sin creativos aprobados', 400)
  }
  const fila = await crearCambioProgramado({
    campanaId,
    ejecutarEn: cuando,
    eliminar,
    aprobar,
    creadoPor: quien.id,
    creadoPorNombre: quien.nombre,
  })
  // El nombre va para la bitácora: con solo el id, Actividad mostraba un uuid.
  return { ...fila, campanaNombre: camp.nombre }
}

export async function cambiosProgramadosCtrl(campanaId: string) {
  if (!(await campanaParaProgramar(campanaId))) throw new AppError('Campaña no encontrada', 404)
  return listarCambiosDeCampana(campanaId)
}

export async function cancelarCambioCtrl(campanaId: string, cambioId: string, quien: string) {
  if (!z.string().uuid().safeParse(cambioId).success) throw new AppError('No encontrado', 404)
  const camp = await campanaParaProgramar(campanaId)
  if (!camp) throw new AppError('Campaña no encontrada', 404)
  const r = await cancelarCambioProgramado(campanaId, cambioId, quien)
  if (!r) throw new AppError('Ese cambio ya no está pendiente', 409)
  return { ...r, campanaNombre: camp.nombre }
}
