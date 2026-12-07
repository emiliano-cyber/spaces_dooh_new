// ============================================================================
//  lib/server/creativos-acciones.ts — aprobar, dar de baja y volver a publicar,
//  a nombre de una persona.
// ----------------------------------------------------------------------------
//  Vivían dentro de las rutas (`PATCH`/`DELETE /api/creatividades/[id]` y
//  `POST /api/campanas/[id]/reintentar-publicacion`). Salieron aquí el 07/12
//  para que el cambio de creativo PROGRAMADO corra exactamente los mismos
//  pasos, con las mismas guardas, sin petición: la ruta pasa la persona de la
//  sesión y el barrido pasa la que lo programó (dentro de `conEmpresa`).
//
//  Se movieron tal cual, con sus comentarios. El permiso NO va aquí: lo
//  comprueba quien llama (la ruta con `exigir`, el barrido releyendo a la
//  persona antes de correr).
// ============================================================================

import { avisarCambioDeCampanas } from './space-eyes-campanas'
import { validarCreatividad, eliminarCreatividad, retirarCreatividadSoft, esCreativoPropio } from './creativos-repo'
import { registrarAccion, type AutorAccion } from './acciones-repo'
import { doohmainHabilitado, publicarCampanaEnDoohmain, retirarCreativoEnDoohmain } from './doohmain'
import { reintentarPublicacionCtrl } from './campanas-controller'
import { conteo } from '@/lib/plural'
import { avisarPendientesImpresion } from './pendientes-creativo-controller'
import { textoAccionPublicacion } from '@/lib/doohmain-resultado'

/** Aprueba o rechaza un creativo. null = no existe (o no es de la empresa). */
export async function validarCreativoComo(usuario: AutorAccion, id: string, aprobar: boolean, motivo?: string) {
  const crea = await validarCreatividad(id, aprobar, motivo)
  if (!crea) return null
  await registrarAccion(usuario, aprobar ? 'Aprobó creativo' : 'Rechazó creativo', crea.nombre)
  // Autoasignación del creativo único (M14 / INC-02): se anota aparte porque es
  // un cambio en OTRAS filas —las reservas— que el usuario no pidió
  // explícitamente. Que aparezca en el historial es lo que hace que «yo no puse
  // eso» tenga respuesta.
  const autoasignadas = (crea as { autoasignadas?: number }).autoasignadas ?? 0
  if (autoasignadas > 0) {
    await registrarAccion(
      usuario,
      `Se asignó automáticamente a ${conteo(autoasignadas, 'pantalla')}: los creativos aprobados rotan en partes iguales`,
      crea.nombre,
    )
  }
  // FLUJO-CREA (20/11) · con el creativo aprobado, los sitios fijos de su
  // campaña quedan «Por mandar a impresión»: aviso a Imprenta. No crea nada.
  if (aprobar) await avisarPendientesImpresion(crea.campanaId)
  // Space Eyes: un creativo aprobado (o rechazado) cambia lo que esperan ver los equipos.
  await avisarCambioDeCampanas()
  return crea
}

/**
 * Da de baja un creativo. null = no existe o no es de la empresa.
 *   · Si estaba publicado en DOOHmain: se finaliza su campaña, pero su arte NO
 *     se puede quitar de la lista (la API de DOOHmain no lo permite). En vez de
 *     borrarlo, se marca «retirado — pendiente en DOOHmain» (estado honesto).
 *   · Si nunca se publicó: se borra limpio.
 */
export async function eliminarCreativoComo(usuario: AutorAccion, id: string) {
  // v0.12.3 · PRIMERO que el creativo sea de esta organización, y DESPUÉS tocar
  // DOOHmain. Antes se retiraba en DOOHmain con el id tal cual llegaba y la
  // comprobación venía después: con el id de un creativo ajeno se finalizaba su
  // campaña en DOOHmain y luego se contestaba 404.
  if (!(await esCreativoPropio(id))) return null
  const doohmain = doohmainHabilitado()
    ? ((await retirarCreativoEnDoohmain(id)) as { ok?: boolean; estado?: string })
    : undefined
  const estabaPublicado = doohmain?.estado === 'retirado'
  const crea = estabaPublicado ? await retirarCreatividadSoft(id) : await eliminarCreatividad(id)
  if (!crea) return null
  await registrarAccion(
    usuario,
    estabaPublicado ? 'Retiró creativo (pendiente en DOOHmain)' : 'Eliminó creativo',
    crea.nombre,
  )
  await avisarCambioDeCampanas()
  return { ...crea, doohmain, pendienteEnDoohmain: estabaPublicado }
}

/**
 * Vuelve a mandar a DOOHmain una campaña con la publicación YA aprobada. No
 * cambia nada de la campaña: solo publica lo que falte, y lo ya publicado no
 * se duplica. Sin `doohmain`, la integración está apagada en esta instancia.
 */
export async function republicarCampanaComo(usuario: AutorAccion, campanaId: string) {
  const c = await reintentarPublicacionCtrl(campanaId)
  let doohmain: Awaited<ReturnType<typeof publicarCampanaEnDoohmain>> | { error: string } | undefined
  if (doohmainHabilitado()) {
    try {
      doohmain = await publicarCampanaEnDoohmain(campanaId)
      await registrarAccion(usuario, textoAccionPublicacion(doohmain, 'reintento'), c.nombre)
    } catch (e) {
      doohmain = { error: e instanceof Error ? e.message : 'Fallo al publicar en DOOHmain' }
    }
  }
  return { ...c, doohmain }
}
