import { NextResponse } from 'next/server'
import { exigir, permisosDeRol } from '@/lib/server/auth'
import { listarSitios, listarSitiosRed } from '@/lib/server/sitios-repo'
import {
  listarClientes,
  listarCampanas,
  listarReservas,
  listarCreatividades,
  barrerReservasVencidas,
  recomputarEstadoCampanas,
} from '@/lib/server/campanas-repo'
import { listarOT, listarEvidencias, notificarOTsVencidas } from '@/lib/server/ot-repo'
import { notificarCambiosDeArte } from '@/lib/server/cambios-arte-repo'
import { sincronizarCampanasEyes } from '@/lib/server/space-eyes-campanas'
import { pausarTerminadasEnDoohmain } from '@/lib/server/doohmain-terminadas'
import { tenantActual } from '@/lib/server/tenant'
import { listarFacturas, listarCobranzas, recordarCobranzasVencidas } from '@/lib/server/finanzas-repo'
import { listarOrdenesImpresion } from '@/lib/server/impresion-repo'
import { listarAcciones } from '@/lib/server/acciones-repo'
import {
  listarArrendadores,
  listarContratos,
  listarPagosRenta,
  listarIncidencias,
  listarPredios,
  listarRazonesSociales,
  listarLicencias,
  recomputarEstatusArrendadores,
} from '@/lib/server/arrendadores-repo'
import { listarEntidades } from '@/lib/server/entidades-repo'
import { listarPropuestas } from '@/lib/server/propuestas-repo'
import { listarOrdenesCompra } from '@/lib/server/ordenes-compra-repo'
import { listarNotificaciones, tiposOcultosPara } from '@/lib/server/notificaciones-repo'
import { obtenerConfig } from '@/lib/server/config-repo'
import { listarNombresDeUsuarios } from '@/lib/server/usuarios-repo'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// GET /api/estado → slices persistidas para hidratar el store del front.
//
// Caso especial del Bloque C: esta ruta agrega datos de VARIOS módulos, así que
// no puede exigir uno solo. En vez de eso filtra su respuesta contra los permisos
// del rol: cada slice se consulta únicamente si el rol tiene `ver` en su módulo.
// Lo que el rol no puede ver ni siquiera se consulta a la BD.
//
// Las secciones denegadas viajan como arreglo vacío (no como clave ausente) para
// no romper la forma del store del front, que espera todas las claves. El efecto
// de seguridad es el mismo: cero filas de módulos ajenos.
export async function GET() {
  const g = await exigir()
  if (!g.ok) return NextResponse.json({ error: g.error }, { status: g.status })

  const permisos = await permisosDeRol(g.usuario.rol)
  const puede = (modulo: string) => (permisos[modulo] ?? []).includes('ver')
  // Corre la consulta solo si el rol puede ver el módulo; si no, arreglo vacío.
  const si = <T>(modulo: string, consulta: () => Promise<T[]>): Promise<T[]> =>
    puede(modulo) ? consulta() : Promise.resolve([])
  // Igual, pero basta con poder ver CUALQUIERA de los módulos. Se usa solo para
  // los pagos de renta, que son a la vez patrimonio de Arrendadores (el contrato
  // con el propietario) y de Finanzas (una salida de dinero con vencimiento).
  const siAlguno = <T>(modulos: string[], consulta: () => Promise<T[]>): Promise<T[]> =>
    modulos.some(puede) ? consulta() : Promise.resolve([])

  const verComercial = puede('comercial')
  const verOperaciones = puede('operaciones')
  const verFinanzas = puede('finanzas')

  // Barridos de mantenimiento: solo los dispara quien puede ver el módulo que
  // tocan, para que un rol ajeno no provoque escrituras que no le corresponden.
  //
  // EN PARALELO, no uno detrás de otro. Antes eran cuatro `await` seguidos, así
  // que para un Dueño —que puede verlo todo— la petición esperaba las cuatro
  // ESCRITURAS en fila antes de empezar siquiera a leer, en CADA carga de
  // página. No son un caso raro: este endpoint hidrata el shell entero, no solo
  // el dashboard.
  //
  // Se pueden solapar porque tocan dominios distintos y ninguno lee lo que otro
  // escribe: reservas vencidas, avisos de OT, recordatorios de cobranza y
  // estatus de contratos. Si algún día uno pasara a depender de otro, hay que
  // volver a encadenarlos — y entonces el orden sería una regla, no una
  // casualidad como lo era antes.
  //
  // `Promise.all` y no `allSettled`: si un barrido falla, la petición debe
  // fallar igual que fallaba antes. Tragarse el error dejaría datos rancios sin
  // que nada lo dijera, que es justo el modo de fallo silencioso que este repo
  // viene arrastrando (`refrescarEstado` con su `if (!r.ok) return`).
  await Promise.all([
    verComercial ? barrerReservasVencidas() : null,       // libera inventario reservado
    // Sincroniza el estado de la campaña con el calendario (INC-03), como el
    // de contratos de abajo. Mismo criterio por permiso que el resto: lo
    // dispara quien puede ver comercial, para que un rol ajeno no provoque
    // escrituras que no le corresponden.
    verComercial ? recomputarEstadoCampanas() : null,
    verOperaciones ? notificarOTsVencidas() : null,       // alertas de OT vencidas
    // CAMBIO-ARTE (01/12) · recordatorios de cambio de arte (sin cron, como
    // las OT: `notificar` deja uno por día y por texto).
    verComercial || verOperaciones ? notificarCambiosDeArte() : null,
    verFinanzas ? recordarCobranzasVencidas() : null,     // recordatorios de cobro
    // Sincroniza el estatus de contratos y pagos con la fecha de hoy (vigente /
    // por vencer a 3 meses / vencido), para que el P&L y las alertas no usen un
    // estatus congelado.
    puede('arrendadores') ? recomputarEstatusArrendadores() : null,
  ])

  // Space Eyes: las campañas vigentes a los equipos de su pantalla. APARTE de
  // la respuesta (no se espera) y con respiro de 2 min por empresa; nunca
  // lanza. Es lo que alcanza también a cancelaciones y vencimientos.
  if (verComercial) void sincronizarCampanasEyes({ tenant: await tenantActual() })

  // DOOHmain (07/12): lo que ya terminó aquí se PAUSA allá, porque DOOHmain
  // no apaga nada al pasar la fecha de fin y el arte se seguía proyectando.
  // Mismo patrón: aparte de la respuesta, con respiro, nunca lanza.
  if (verComercial) void pausarTerminadasEnDoohmain({ tenant: await tenantActual() })

  const [sitios, sitiosRed, clientes, campanas, reservas, creatividades, ordenesTrabajo, evidencias, facturas, cobranzas, ordenesImpresion, acciones, arrendadores, contratos, pagosRenta, incidencias, propuestas, ordenesCompra, notificaciones, configNegocio, predios, razonesSociales, licencias, entidadesFiscales, usuarios] =
    await Promise.all([
      si('network', listarSitios),
      si('network', listarSitiosRed),
      si('comercial', listarClientes),
      si('comercial', listarCampanas),
      si('comercial', listarReservas),
      si('comercial', listarCreatividades),
      si('operaciones', listarOT),
      si('operaciones', listarEvidencias),
      si('finanzas', listarFacturas),
      si('finanzas', listarCobranzas),
      si('imprenta', listarOrdenesImpresion),
      si('administracion', listarAcciones),
      si('arrendadores', listarArrendadores),
      siAlguno(['arrendadores', 'finanzas'], listarContratos),
      siAlguno(['arrendadores', 'finanzas'], listarPagosRenta),
      si('arrendadores', listarIncidencias),
      // ADR 0051 (17/11) · el vendedor recibe SOLO sus propuestas; quien tiene
      // `comercial.aprobar`, todas. Del mapa de permisos de arriba: ninguna
      // consulta más.
      si('comercial', () =>
        listarPropuestas((permisos['comercial'] ?? []).includes('aprobar') ? null : g.usuario.id),
      ),
      si('comercial', listarOrdenesCompra),
      // Notificaciones y config no son de módulo: las primeras son del propio
      // usuario y la segunda es la identidad del tenant que pinta el shell.
      // «Del propio usuario» es literal desde el 21/10 (NOTIF-USUARIO): leída y
      // borrada son de quien pregunta, por eso va su id de la sesión.
      // FLUJO-CREA (20/11) · sin los avisos de un módulo que no ve.
      listarNotificaciones(g.usuario.id, tiposOcultosPara(permisos)),
      obtenerConfig(),
      si('arrendadores', listarPredios),
      si('arrendadores', listarRazonesSociales),
      si('arrendadores', listarLicencias),
      // Las razones sociales PROPIAS del owner — quien PAGA la renta, compra
      // los activos o vende—, que no son las de `razonesSociales`: esas son del
      // ARRENDADOR, quien me COBRA. Van por `administracion` porque son la
      // identidad fiscal del negocio y no un dato operativo.
      //
      // `incluirInactivas` va PUESTO, y no es un descuido: una entidad dada de
      // baja sigue nombrando contratos y comprobantes ya emitidos. Sin ella en
      // el cuerpo, esas pantallas pintarían un hueco —o peor, «sin asignar»—
      // donde sí hay dato, y el primer guardado del formulario borraría la
      // referencia sin que nadie lo pidiera. Quién se OFRECE al capturar lo
      // decide la interfaz con el campo `activo` (`opcionesDeAsignacion`), que
      // es donde esa distinción importa.
      si('administracion', () => listarEntidades({ incluirInactivas: true })),
      // Los nombres, para que Operaciones diga quién es el responsable de cada
      // OT (ver `listarNombresDeUsuarios`). Sin esto todas decían «Sin asignar».
      si('operaciones', listarNombresDeUsuarios),
    ])
  const cuerpo = {
    sitios, sitiosRed, clientes, campanas, reservas, creatividades, ordenesTrabajo, evidencias, facturas, cobranzas, ordenesImpresion, acciones, arrendadores, contratos, pagosRenta, incidencias, propuestas, ordenesCompra, notificaciones, configNegocio, predios, razonesSociales, licencias, entidadesFiscales, usuarios,
  }
  if (process.env.MEDIR_ESTADO === '1') medirRebanadas(cuerpo)
  return NextResponse.json(cuerpo)
}

// Peso de cada rebanada, en bytes serializados. DETRÁS DE BANDERA a propósito:
// medir es volver a serializar TODO el cuerpo una segunda vez, y esta es la
// petición que hidrata el shell en cada carga — dejarlo encendido cambiaría el
// coste de la ruta que existe para abaratar.
//
// Existe porque esta ruta ya se descontroló una vez sin que nada avisara: llegó
// a 6.12 MB (contratos 3.95 · sitios 1.0 · sitiosRed 1.0) y el síntoma fue una
// pantalla en blanco de 6–12 s, no un error. Un `SELECT *` con una columna
// nueva y grande basta para repetirlo, así que conviene tener con qué mirarlo.
//
//   MEDIR_ESTADO=1 npm run dev
function medirRebanadas(cuerpo: Record<string, unknown>): void {
  const filas = Object.entries(cuerpo)
    .map(([clave, valor]) => ({
      rebanada: clave,
      kB: +(Buffer.byteLength(JSON.stringify(valor ?? null), 'utf8') / 1024).toFixed(1),
      filas: Array.isArray(valor) ? valor.length : 1,
    }))
    .sort((a, b) => b.kB - a.kB)
  const total = filas.reduce((s, f) => s + f.kB, 0)
  console.log(`[estado] total ${total.toFixed(1)} kB`)
  console.table(filas.filter((f) => f.kB >= 1))
}
