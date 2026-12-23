import { NextResponse } from 'next/server'
import { exigir } from '@/lib/server/auth'
import { spaceEyeHabilitado, reenviarASpaceEye } from '@/lib/server/space-eye'
import { registrarAccion } from '@/lib/server/acciones-repo'
import { puedeEncuadrar } from '@/lib/roles'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// ============================================================================
//  /api/space-eyes/se/<ruta de Space Eye> — la puerta del módulo completo.
// ----------------------------------------------------------------------------
//  Desde el ADR 0045 cada instancia tiene SU Space Eye en el mismo droplet, y
//  SPACE OS es su único panel: equipos, galería, gráficas, marca de las fotos,
//  programación, campañas, verificación y fallas. En vez de una ruta por cada
//  una de las ~40 operaciones del panel, esta puerta reenvía a Space Eye con la
//  llave de la instancia.
//
//  QUIÉN PUEDE: mirar (GET) pide `inventario.ver`; cambiar algo (POST, PUT,
//  DELETE) pide `inventario.crear`. La empresa la pone la llave, no el
//  navegador: Space Eye solo contesta por los equipos de su dueño.
//
//  Y el ENCUADRE, además, solo el Dueño (ver `ENCUADRE` más abajo).
//
//  QUÉ NO PASA: solo rutas de la lista de abajo. Usuarios y llaves de Space Eye
//  quedan fuera aquí y también en Space Eye.
// ============================================================================

const PERMITIDAS = [
  /^devices(\/\d+(\/(command|logs|telemetry(\/export)?|camera|overlay|stream-rotation|stream-status|camera-control|pantalla|salud|creativos(\/reaprender)?|auditoria))?)?$/,
  // `photos/borrar`: varias de una vez (la galería, «Eliminar las elegidas»).
  /^photos(\/(\d+|borrar))?$/,
  /^fallas(\/\d+)?$/,
  // A quién se le avisa por correo cuando una pantalla falla.
  /^avisos(\/prueba)?$/,
  /^creativos\/\d+$/,
  /^schedules(\/\d+)?$/,
  // `auditoria` (Space Eye 036): que salio, cuando y cuanto. Solo lectura, y
  // por eso entra con `inventario.ver` como el resto de los GET.
  /^campaigns(\/\d+(\/(creative|auditoria))?)?$/,
  /^verifications$/,
  /^capture$/,
  /^ice-servers$/,
  /^app\/version$/,
  // Codigos de vinculacion de equipos nuevos (Agregar dispositivo).
  /^vinculaciones(\/[A-Za-z0-9-]{8,9})?$/,
  // El espacio de las fotos: resumen, el ZIP de un mes y liberar ese mes
  // (Space Eye 038). Liberar BORRA fotos: solo el Duenio, abajo.
  /^almacenamiento(\/respaldos\/\d{4}-\d{2}\/(zip|liberar))?$/,
]

// ─── Las órdenes a un equipo (revisión del 06/10) ───────────────────────────
//
// `devices/<id>/command` reenviaba el cuerpo tal cual, así que el TIPO de orden
// lo elegía el navegador. El botón «Reiniciar equipo» solo aparece para una
// Raspberry, pero eso lo decide la pantalla: el servidor dejaba pasar cualquier
// orden que Space Eye entendiera, a cualquier equipo, sin dejar rastro.
//
// Pasan solo las que la interfaz manda de verdad. Una nueva entra AQUÍ, a
// propósito y con su prueba (`space-eyes-ordenes.test.ts`), no por accidente.
const ORDENES = new Set(['TAKE_PHOTO', 'START_STREAM', 'STOP_STREAM', 'REBOOT_APP', 'UPDATE_APP', 'REBOOT_DEVICE'])

// Las que dejan un equipo SIN SERVICIO un rato. Quedan en la bitácora con quién
// y a qué equipo, como «Pidió una foto»: un espectacular que deja de reportar a
// las tres de la tarde tiene que poder explicarse. La foto y el vivo no, porque
// son de todos los días y ahogarían lo que importa.
const ACCION_DE_ORDEN: Record<string, string> = {
  REBOOT_DEVICE: 'Reinició un equipo de Space Eyes',
  REBOOT_APP: 'Reinició la app de un equipo de Space Eyes',
  UPDATE_APP: 'Actualizó la app de un equipo de Space Eyes',
}

const ES_ORDEN = /^devices\/(\d+)\/command$/

// ─── El encuadre que SE QUEDA, solo del Dueño (19/10/2026) ──────────────────
//
// La línea no está entre mirar y tocar, sino entre MOVER y QUE SE QUEDE:
//
//   · mover el zoom, el enfoque, la luz o el color EN EL VISOR lo hace
//     cualquiera que opere el equipo, y la foto que pida sale como la está
//     viendo (`encuadre_temporal` en la orden, que no se escribe en ningún
//     lado). Eso no se toca: es la mitad del trabajo de todos los días;
//   · lo que cambia el sitio PARA TODOS es de él y solo de él: el lente, el
//     zoom y el recorte guardados (`camera`), la orientación fija
//     (`stream-rotation`) y las cuatro esquinas de la pantalla (`pantalla`).
//
// Hasta hoy todo eso bastaba con `inventario.crear`, que tienen el Dueño y el
// ADMINISTRADOR. OPERACIONES no: solo tiene `inventario.ver` desde
// `20260804_modulo_inventario.sql`, así que hoy ni siquiera abre la vista en
// vivo (pendiente aparte, pide migración). Resultado medido en G500 el 19-oct: el encuadre
// torcido en tres pantallas. Y la culpa no era de la mala intención sino de que
// no había otra forma: para llevarse una toma más cerrada HABÍA que pulsar
// «Fijar encuadre». Por eso esto no se cierra sin abrir lo otro, o la gente se
// queda sin poder hacer su trabajo y el candado dura una semana.
//
// Cerrarlo importa porque el catálogo de creativos que el equipo aprendió vale
// para UN encuadre: al cambiarlo se tira entero y el sitio pasa un día sin
// reconocer nada — y si la pantalla queda más chica dentro de la foto, deja de
// reconocer para siempre (AUTOPISTA: 14 % de la foto, reconoce 1 de 16).
//
// El porqué y el quién viven en `lib/roles.ts` (`puedeEncuadrar`), con pruebas.
// Aquí solo se dice QUÉ rutas son. Space Eye lo exige además por su lado
// (`requireRole('admin')`): esta puerta le habla con la llave de la instancia,
// que es de admin, así que si esta regla no estuviera, Space Eye no la salvaría.
const ENCUADRE = /^devices\/\d+\/(camera|stream-rotation|pantalla)$/

// El control del visor es de todos, con una salvedad: de sus seis acciones, la
// exposición y el balance son las únicas que Space Eye GUARDA en el equipo
// (desde 0.16.7, para que la foto sin visor salga con la misma luz). Para quien
// no encuadra se reenvían con `guardar: false`: se aplican en el visor y se van
// al cerrarlo. La bandera solo quita permiso, nunca lo da, así que no importa
// que viaje en el cuerpo.
const CONTROL_DEL_VISOR = /^devices\/\d+\/camera-control$/

// Quién tocó el encuadre de qué equipo. Va a la bitácora como los reinicios, y
// por el mismo motivo: el día que una pantalla deje de reconocer creativos, lo
// primero que hay que poder contestar es quién la movió y cuándo.
const ES_ENCUADRE_DE = /^devices\/(\d+)\//

// ─── Los avisos por correo ──────────────────────────────────────────────────
//
// La lista de correos y la espera las cambia quien opera (`inventario.crear`):
// poner su propio correo para enterarse de una pantalla apagada es parte del
// trabajo de todos los días.
//
// La CUENTA del proveedor no. La llave de Resend es una credencial, y si
// alguien la cambia mal la flota entera se queda sin avisos sin que nada lo
// diga: no hay error que ver, simplemente no llega nada la noche que una
// pantalla se apague. Eso es del Dueño, por el mismo criterio que el encuadre.
//
// Se reenvía con esos campos QUITADOS en vez de rechazar la petición entera,
// por lo mismo que `CONTROL_DEL_VISOR`: quien solo agregó un correo a la lista
// no tiene por qué chocar con un 403 por unos campos que su pantalla ni le
// enseñó. Quitar nunca da permiso, así que no importa que viajen en el cuerpo.
const AVISOS = /^avisos$/

const LIBERAR_ESPACIO = /^almacenamiento\/respaldos\/\d{4}-\d{2}\/liberar$/
// Borrar una campaña: lo puede quien edita campañas, y queda en la bitácora.
const BORRAR_CAMPANA = /^campaigns\/(\d+)$/

async function puerta(req: Request, ruta: string[]) {
  const lee = req.method === 'GET' || req.method === 'HEAD'
  const g = await exigir('inventario', lee ? 'ver' : 'crear')
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })
  if (!spaceEyeHabilitado()) {
    return NextResponse.json({ error: 'La integración con Space Eye no está configurada' }, { status: 503 })
  }
  const camino = ruta.join('/')
  if (!PERMITIDAS.some((r) => r.test(camino))) {
    return NextResponse.json({ error: 'Ruta de Space Eye no permitida' }, { status: 404 })
  }
  // El encuadre que se queda, solo el Dueño. Se mira DESPUÉS de la lista de
  // rutas (para no decir «no tienes permiso» de algo que ni existe) y antes de
  // hablar con Space Eye. Los GET quedan fuera: mirar el encuadre no lo mueve.
  const puedeFijar = puedeEncuadrar(g.usuario.rol)
  const encuadre = !lee && ENCUADRE.test(camino)
  if (encuadre && !puedeFijar) {
    return NextResponse.json(
      {
        error:
          'Solo el Dueño puede FIJAR el encuadre de un equipo (lente, zoom, orientación y ' +
          'las esquinas de la pantalla): cambiarlo borra lo que el equipo aprendió y lo deja ' +
          'un día sin reconocer los creativos. Mover el visor y pedir la foto como la ves sí puedes.',
      },
      { status: 403 },
    )
  }
  // Liberar espacio borra fotos del servidor para siempre (ya respaldadas, pero
  // borradas): lo decide el Duenio, por el mismo criterio que el encuadre.
  if (!lee && LIBERAR_ESPACIO.test(camino) && !puedeFijar) {
    return NextResponse.json({ error: 'Solo el Dueño puede liberar espacio de fotos.' }, { status: 403 })
  }
  const orden = req.method === 'POST' ? ES_ORDEN.exec(camino) : null
  let cuerpo: ArrayBuffer | undefined
  let tipo: string | null = null
  // Si se cambió la LLAVE de correo (no el resto de los avisos), va a la
  // bitácora: el día que dejen de llegar los avisos, lo primero que hay que
  // poder contestar es quién tocó la cuenta y cuándo.
  let llaveDeCorreo = false
  if (!lee && AVISOS.test(camino)) {
    let datos: Record<string, unknown>
    try {
      datos = JSON.parse(new TextDecoder().decode(await req.arrayBuffer())) as Record<string, unknown>
    } catch {
      return NextResponse.json({ error: 'Avisos por correo no entendidos' }, { status: 400 })
    }
    llaveDeCorreo =
      puedeFijar && ((typeof datos.llave === 'string' && datos.llave.trim() !== '') || datos.borrar_llave === true)
    if (!puedeFijar) {
      delete datos.llave
      delete datos.remitente
      delete datos.borrar_llave
    }
    cuerpo = new TextEncoder().encode(JSON.stringify(datos)).buffer as ArrayBuffer
  }
  // Control del visor de quien no fija el encuadre: se reenvía pidiendo que NO
  // se guarde. Se reescribe el cuerpo en vez de rechazarlo porque mover la luz
  // para ver bien es justo lo que tiene que seguir pudiendo hacer.
  if (!lee && !puedeFijar && CONTROL_DEL_VISOR.test(camino)) {
    const texto = new TextDecoder().decode(await req.arrayBuffer())
    let datos: Record<string, unknown>
    try {
      datos = JSON.parse(texto) as Record<string, unknown>
    } catch {
      return NextResponse.json({ error: 'Control de cámara no entendido' }, { status: 400 })
    }
    cuerpo = new TextEncoder().encode(JSON.stringify({ ...datos, guardar: false })).buffer as ArrayBuffer
  }
  if (orden) {
    cuerpo = await req.arrayBuffer()
    try {
      const datos = JSON.parse(new TextDecoder().decode(cuerpo)) as { command_type?: unknown }
      tipo = typeof datos?.command_type === 'string' ? datos.command_type : null
    } catch {
      tipo = null
    }
    if (!tipo || !ORDENES.has(tipo)) {
      return NextResponse.json({ error: 'Orden no permitida para un equipo' }, { status: 400 })
    }
  }
  try {
    const r = await reenviarASpaceEye(req, camino, g.usuario.email, cuerpo)
    // Solo se registra lo que Space Eye ACEPTÓ: una orden rechazada no reinició
    // nada, y apuntarla como hecha sería mentir en la bitácora.
    if (orden && tipo && r.ok && ACCION_DE_ORDEN[tipo]) {
      await registrarAccion(g.usuario, ACCION_DE_ORDEN[tipo], `equipo ${orden[1]}`)
    }
    if (!lee && r.ok && LIBERAR_ESPACIO.test(camino)) {
      await registrarAccion(g.usuario, 'Liberó espacio de fotos de Space Eyes', camino.split('/')[2] ?? '?')
    }
    if (req.method === 'DELETE' && r.ok && BORRAR_CAMPANA.test(camino)) {
      await registrarAccion(g.usuario, 'Borró una campaña de Space Eyes', `campaña ${BORRAR_CAMPANA.exec(camino)?.[1] ?? '?'}`)
    }
    if (llaveDeCorreo && r.ok) {
      await registrarAccion(g.usuario, 'Cambió la llave de correo de los avisos de Space Eyes', 'avisos')
    }
    if (encuadre && r.ok) {
      await registrarAccion(
        g.usuario,
        'Cambió el encuadre de un equipo de Space Eyes',
        `equipo ${ES_ENCUADRE_DE.exec(camino)?.[1] ?? '?'}`,
      )
    }
    return r
  } catch {
    return NextResponse.json({ error: 'No se pudo hablar con Space Eye' }, { status: 502 })
  }
}

type Ctx = { params: { ruta: string[] } }
export const GET = (req: Request, { params }: Ctx) => puerta(req, params.ruta)
export const POST = (req: Request, { params }: Ctx) => puerta(req, params.ruta)
export const PUT = (req: Request, { params }: Ctx) => puerta(req, params.ruta)
export const DELETE = (req: Request, { params }: Ctx) => puerta(req, params.ruta)
