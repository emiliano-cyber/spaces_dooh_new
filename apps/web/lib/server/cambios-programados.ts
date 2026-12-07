// ============================================================================
//  lib/server/cambios-programados.ts — el cambio de creativo programado, A LA
//  HORA (07/12). Lo llama el barrido del proceso cada minuto
//  (`barrido-doohmain.ts`, arrancado por `instrumentation.ts`).
// ----------------------------------------------------------------------------
//  Corre `ejecutarActualizacion` —el mismo orden eliminar → aprobar →
//  publicar de «Actualizar campaña»— con los MISMOS controladores que usa una
//  persona (`creativos-acciones.ts`), dentro de `conEmpresa`: la empresa sale
//  de la fila del cambio y el autor es quien lo programó, releído HOY.
//
//  Las guardas, cada una por un fallo concreto:
//   · `reclamarIntento` antes de tocar nada: dos vueltas (o un reinicio a la
//     mitad) no corren el mismo cambio dos veces.
//   · Más de 1 h tarde → DESCARTADO sin correr (decisión del dueño).
//   · Quien lo programó ya no es Dueño/Administrador, o se dio de baja →
//     FALLIDO sin correr: no se aprueba a nombre de quien ya no puede.
//   · El creativo nuevo ya no existe → FALLIDO sin quitar el viejo.
//   · DOOHmain falla → PENDIENTE para la vuelta siguiente; al tercer intento,
//     FALLIDO. Reintentar es seguro: lo ya quitado no se vuelve a quitar
//     (`planAlEjecutar` filtra por lo vigente) y republicar no duplica.
//   · DESCARTADO o FALLIDO → aviso en la campana y correo a quien lo programó
//     y a los Dueños (decisión del dueño), sin repetirle el correo a quien ya
//     lo recibe por su suscripción a avisos de campañas.
// ============================================================================

import { qRaw } from './db'
import { conEmpresa } from './contexto-fondo'
import {
  pendientesVencidos,
  reclamarIntento,
  cerrarCambio,
  creativosVigentes,
  personaHoy,
  correosDeDuenos,
  campanaParaProgramar,
  type CambioProgramadoFila,
} from './cambios-programados-repo'
import { eliminarCreativoComo, validarCreativoComo, republicarCampanaComo } from './creativos-acciones'
import { registrarAccion } from './acciones-repo'
import { notificar } from './notificaciones-repo'
import { avisarPorCanales, DEPENDENCIAS_SIN_SESION } from './avisos-canales'
import { destinatariosDeAviso } from './avisos-repo'
import {
  cambiosParaEjecutar,
  cambiosADescartar,
  planAlEjecutar,
  estadoTrasIntento,
  MAX_INTENTOS,
} from '@/lib/cambio-programado'
import { ejecutarActualizacion, type ApiActualizacion } from '@/lib/actualizar-campana'
import { puedeAprobarEnCampana } from '@/lib/roles'

type Autor = { id: string; nombre: string }

function apiServidor(autor: Autor, campanaId: string): ApiActualizacion {
  return {
    // Los creativos nuevos se subieron AL PROGRAMAR: aquí no se sube nada.
    subir: async () => {
      throw new Error('un cambio programado no sube creativos')
    },
    eliminar: async (id) => {
      if (!(await eliminarCreativoComo(autor, id))) throw new Error('el creativo ya no existe')
    },
    aprobar: async (id) => {
      if (!(await validarCreativoComo(autor, id, true))) throw new Error('el creativo ya no existe')
    },
    publicar: async () => (await republicarCampanaComo(autor, campanaId)).doohmain,
  }
}

/** ¿La publicación salió entera? Sin DOOHmain (apagado) no hay nada que fallar. */
function publicacionCompleta(p: unknown): boolean {
  if (p === undefined || p === null) return true
  if (Array.isArray(p)) return p.every((r) => (r as { ok?: boolean })?.ok === true)
  return false
}

function mensaje(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

// Títulos FIJOS y el detalle con la campaña: así los traduce la campanita
// (`notificaciones.programado.*` en lib/i18n). El motivo exacto queda en la
// ficha de la campaña (`resultado`), no en el aviso.
const AVISO = {
  hecho: ['Cambio de creativo programado hecho', (c: string) => `${c}: el creativo nuevo ya está al aire`],
  fallido: [
    'Cambio de creativo programado NO hecho',
    (c: string) => `${c}: sigue al aire el creativo anterior; revisa la ficha de la campaña`,
  ],
  descartado: [
    'Cambio de creativo programado descartado',
    (c: string) => `${c}: el servidor no estaba disponible a la hora y pasó más de una hora`,
  ],
} as const

async function avisarProblema(t: string, c: CambioProgramadoFila, tipo: 'fallido' | 'descartado', campana: string) {
  const [titulo, armar] = AVISO[tipo]
  const detalle = armar(campana)
  const link = `/campanas/${c.campanaId}`
  await notificar({ tipo: 'CAMPANA', nivel: 'warn', titulo, detalle, link })
  // Correo a quien lo programó y a los Dueños, menos a quien ya lo recibe por
  // su suscripción (`notificar` ya le está mandando el suyo).
  try {
    const suscritos = new Set((await destinatariosDeAviso(t, 'CAMPANA', 'correo')).map((d) => d.email.toLowerCase()))
    const persona = await personaHoy(c.creadoPor)
    const lista = [...(persona?.activo ? [{ email: persona.email, nombre: persona.nombre }] : []), ...(await correosDeDuenos())]
    const vistos = new Set<string>()
    const faltan = lista.filter((d) => {
      const k = d.email.toLowerCase()
      if (suscritos.has(k) || vistos.has(k)) return false
      vistos.add(k)
      return true
    })
    if (!faltan.length) return
    await avisarPorCanales(
      t,
      { tipo: 'CAMPANA', titulo, detalle, link },
      { ...DEPENDENCIAS_SIN_SESION, destinatarios: async () => faltan.map((d) => ({ ...d, telefono: null })) },
    )
  } catch (e) {
    console.error('[cambio programado] no salió el correo del aviso:', mensaje(e))
  }
}

async function ejecutarUno(tenant: string, c: CambioProgramadoFila, campana: string) {
  if (!(await reclamarIntento(c.id, c.intentos))) return

  const persona = await personaHoy(c.creadoPor)
  if (!persona || !persona.activo || !puedeAprobarEnCampana(persona.rol)) {
    const r = `No se hizo: ${c.creadoPorNombre} ya no puede aprobar creativos en campañas`
    await cerrarCambio(c.id, 'FALLIDO', r)
    await avisarProblema(tenant, c, 'fallido', campana)
    return
  }
  const plan = planAlEjecutar(c, await creativosVigentes(c.campanaId))
  if (plan === 'sin-creativo-nuevo') {
    const r = 'No se hizo: el creativo nuevo ya no está en la campaña. Sigue al aire el anterior.'
    await cerrarCambio(c.id, 'FALLIDO', r)
    await avisarProblema(tenant, c, 'fallido', campana)
    return
  }

  const autor = { id: persona.id, nombre: persona.nombre }
  const res = await conEmpresa({ tenant, autor }, () => ejecutarActualizacion(plan, apiServidor(autor, c.campanaId)))
  const ok = res.ok && publicacionCompleta(res.publicacion)
  const estado = estadoTrasIntento(ok, c.intentos)
  const texto = ok
    ? 'Hecho'
    : res.fallo
      ? `Falló al ${res.fallo.paso}: ${res.fallo.error}`
      : 'DOOHmain no recibió todas las pantallas'
  await cerrarCambio(c.id, estado, estado === 'PENDIENTE' ? `${texto} (intento ${c.intentos + 1} de ${MAX_INTENTOS})` : texto)

  if (estado === 'HECHO') {
    await registrarAccion(autor, 'Cambio de creativo programado hecho', campana)
    await notificar({
      tipo: 'CAMPANA',
      nivel: 'ok',
      titulo: AVISO.hecho[0],
      detalle: AVISO.hecho[1](campana),
      link: `/campanas/${c.campanaId}`,
    })
  } else if (estado === 'FALLIDO') {
    await avisarProblema(tenant, c, 'fallido', campana)
  }
}

/** Los cambios de UNA empresa cuya hora llegó. No lanza por un cambio que falla. */
export async function ejecutarCambiosDeEmpresa(tenant: string, ahora: Date = new Date()): Promise<void> {
  await conEmpresa({ tenant, autor: null }, async () => {
    const lista = await pendientesVencidos(ahora)
    if (!lista.length) return
    const nombres = new Map<string, string>()
    const nombre = async (id: string) => {
      if (!nombres.has(id)) nombres.set(id, (await campanaParaProgramar(id))?.nombre ?? 'campaña')
      return nombres.get(id)!
    }
    for (const c of cambiosADescartar(lista, ahora)) {
      try {
        const r = 'Descartado: a la hora programada el servidor no estaba disponible y pasó más de una hora. No se cambió nada.'
        await cerrarCambio(c.id, 'DESCARTADO', r)
        await avisarProblema(tenant, c, 'descartado', await nombre(c.campanaId))
      } catch (e) {
        console.error('[cambio programado] no se pudo descartar', c.id, mensaje(e))
      }
    }
    for (const c of cambiosParaEjecutar(lista, ahora)) {
      try {
        await ejecutarUno(tenant, c, await nombre(c.campanaId))
      } catch (e) {
        // Queda PENDIENTE con el intento sumado: la vuelta siguiente lo reintenta.
        console.error('[cambio programado] falló', c.id, mensaje(e))
      }
    }
  })
}

/** Todas las empresas de la instancia. Nunca lanza: corre suelto en el barrido. */
export async function correrCambiosProgramados(ahora: Date = new Date()): Promise<void> {
  let empresas: { id: string }[]
  try {
    // `tenants` no tiene RLS: es de las pocas que se leen con `qRaw` (ver db.ts).
    empresas = await qRaw<{ id: string }>('select id::text as id from tenants order by creado_en')
  } catch (e) {
    console.error('[cambio programado] no se pudieron leer las empresas:', mensaje(e))
    return
  }
  for (const { id } of empresas) {
    try {
      await ejecutarCambiosDeEmpresa(id, ahora)
    } catch (e) {
      console.error('[cambio programado] falló una empresa:', mensaje(e))
    }
  }
}
