import 'server-only'
import { z } from 'zod'
import { AppError, validar } from './errores'
import { LIMITES, uploadOUrlZod } from './uploads'
import { fechaZod } from './fechas'
import {
  confirmarReserva,
  validarPublicacion,
  enviarADominio,
  campanaParaReintentarPublicacion,
  extenderCampana,
  extensionesCampana,
  guardarContratoCampana,
  ValidacionError,
} from './campanas-repo'
import { marcarOCRecibida } from './impresion-repo'
import { sincronizarExtensionEnDoohmain } from './doohmain-terminadas'
import { tenantActual } from './tenant'

// ============================================================================
//  lib/server/campanas-controller.ts — Acciones de campaña (confirmar, enviar a
//  dominio, validar publicación, extender, OC). Valida entradas y mapea
//  ValidacionError → 409, no encontrada → 404.
// ============================================================================

export async function confirmarReservaCtrl(id: string) {
  const c = await confirmarReserva(id)
  if (!c) throw new AppError('Campaña no encontrada', 404)
  return c
}

const validarSchema = z.object({ aprobar: z.boolean(), motivo: z.string().trim().nullish() })

export async function validarPublicacionCtrl(id: string, usuarioNombre: string, body: unknown) {
  const d = validar(validarSchema, body ?? {})
  try {
    const c = await validarPublicacion(id, d.aprobar, d.motivo ?? null, usuarioNombre || 'Sistema')
    if (!c) throw new AppError('Campaña no encontrada', 404)
    return c
  } catch (e) {
    if (e instanceof ValidacionError) throw new AppError(e.message, 409)
    throw e
  }
}

export async function enviarADominioCtrl(id: string) {
  try {
    const c = await enviarADominio(id)
    if (!c) throw new AppError('Campaña no encontrada', 404)
    return c
  } catch (e) {
    if (e instanceof ValidacionError) throw new AppError(e.message, 409)
    throw e
  }
}

export async function reintentarPublicacionCtrl(id: string) {
  try {
    const c = await campanaParaReintentarPublicacion(id)
    if (!c) throw new AppError('Campaña no encontrada', 404)
    return c
  } catch (e) {
    if (e instanceof ValidacionError) throw new AppError(e.message, 409)
    throw e
  }
}

// `fechaZod` y no `z.string().min(1)`: con el segundo, un «mañana» llegaba tal
// cual a la columna `date` de `campanas.fecha_fin` y volvia como un error del
// driver, o sea un 500 que no dice que se escribio mal. Mismo defecto que UX-01.
//
// Que la fecha nueva no ACORTE la campana no se puede decidir aqui: hace falta
// la fecha de fin que la campana tiene hoy, y solo el model la conoce. Ese
// guard vive en `extenderCampana`.
const extenderSchema = z.object({ fechaFin: fechaZod('Falta la fecha fin') })

// EXT-CONTRATO (29/10, regla del dueño, ROJO R4 aprobado) · una campaña NO se
// extiende sin un contrato nuevo: el firmado de la extensión viene en el MISMO
// paso o no hay extensión. Se exige aquí y no solo en la pantalla porque la API
// se puede llamar sin pasar por ella. Mismo formato y límites que el contrato
// del cliente (`contratoSchema`, abajo): PDF de hasta 10 MB, bytes verificados.
//
// El «falta» va con su propio mensaje y ANTES de zod a propósito: `validar`
// antepone el nombre del campo («contratoUrl: …»), y lo que tiene que leer
// quien extiende es qué le falta, no cómo se llama la variable. El texto va
// literal en el `new AppError` para que el catálogo de I18N-05 lo encuentre.
const contratoExtensionSchema = z.object({
  contratoUrl: uploadOUrlZod(LIMITES.contratoPdf.allowlist, LIMITES.contratoPdf.maxMB, 'contratoUrl'),
})

export async function extenderCampanaCtrl(
  id: string,
  body: unknown,
  usuario: { id: string; nombre: string } | null,
) {
  const d = validar(extenderSchema, body ?? {})
  const crudo = (body as { contratoUrl?: unknown } | null)?.contratoUrl
  if (typeof crudo !== 'string' || crudo.trim() === '') {
    throw new AppError('Para extender la campaña adjunta el contrato firmado de la extensión', 422)
  }
  const { contratoUrl } = validar(contratoExtensionSchema, { contratoUrl: crudo })
  const c = await extenderCampana(id, d.fechaFin, contratoUrl, usuario)
  if (!c) throw new AppError('Campaña no encontrada', 404)
  // 07/12 · la fecha nueva a DOOHmain, y de vuelta al aire lo que se pausó al
  // terminar. Aparte de la respuesta y sin lanzar: la extensión ya quedó
  // escrita y un DOOHmain caído no debe deshacerla. La empresa se resuelve
  // aquí, dentro de la petición.
  void sincronizarExtensionEnDoohmain(id, d.fechaFin, { tenant: await tenantActual() })
  return c
}

export async function extensionesCampanaCtrl(id: string) {
  return extensionesCampana(id)
}

// La OC del cliente llega como PDF o imagen en base64 (o como URL ya hospedada).
// Bloque D: 10 MB, tipo real verificado por magic bytes.
const ocSchema = z.object({
  ocUrl: uploadOUrlZod(LIMITES.ocCampana.allowlist, LIMITES.ocCampana.maxMB, 'ocUrl').nullish(),
})

// Contrato firmado del cliente (opcional). Va al expediente de facturación de la
// campaña. Mismo formato que la OC: PDF (o imagen) de hasta 10 MB.
const contratoSchema = z.object({
  contratoUrl: uploadOUrlZod(LIMITES.contratoPdf.allowlist, LIMITES.contratoPdf.maxMB, 'contratoUrl').nullish(),
})
export async function guardarContratoCtrl(id: string, body: unknown) {
  const d = validar(contratoSchema, body ?? {})
  const camp = await guardarContratoCampana(id, d.contratoUrl ?? null)
  if (!camp) throw new AppError('Campaña no encontrada', 404)
  return camp
}

export async function marcarOCCtrl(id: string, body: unknown) {
  const d = validar(ocSchema, body ?? {})
  const camp = await marcarOCRecibida(id, d.ocUrl ?? null)
  if (!camp) throw new AppError('Campaña no encontrada', 404)
  return camp
}
