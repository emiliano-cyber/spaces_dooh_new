'use client'

import { useDemoStore } from './store'
import type { Campana, RolDemo } from './types'
import { esErrorDeDesbloqueo } from '@/lib/cambios-candado'
import type { ResultadoLote } from '@/lib/cambios-lote'
import type { RespuestaPublicacion } from '@/lib/doohmain-resultado'
import type { VistaPreviaDoohmain } from '@/lib/server/doohmain'
import type { RequisitosParciales } from '@/lib/requisitos-impresion'

// ============================================================================
//  lib/data/estado-api.ts — Estado persistido (BD) → store, y mutaciones de
//  campañas/reservas. Tras cada escritura refresca todo el estado.
// ============================================================================

const API = '/spaces-dooh/api'

export type { VistaPreviaDoohmain }

/**
 * Lo que se le va a mandar a DOOHmain de una campaña, SIN mandarlo (22/10):
 * pantalla, horario de la franja si la hay y reproducciones por día y en total.
 * Solo lee; no refresca el estado.
 */
/** El horario INDIVIDUAL de la campaña en DOOHmain (22/10); `null` lo quita. */
export async function fijarHorarioDoohmainApi(
  campanaId: string,
  horario: { horaInicio: string; horaFin: string; dias: number[] | null } | null,
): Promise<void> {
  const r = await fetch(`${API}/campanas/${campanaId}/horario-doohmain/`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ horario }),
  })
  if (!r.ok) {
    const d = await r.json().catch(() => ({}))
    throw new Error((d as { error?: string }).error ?? 'No se pudo guardar el horario')
  }
}

export async function programacionDoohmainApi(
  campanaId: string,
): Promise<VistaPreviaDoohmain & { publicacionEncendida: boolean }> {
  const r = await fetch(`${API}/campanas/${campanaId}/programacion-doohmain/`)
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error((d as { error?: string }).error ?? 'No se pudo leer lo que se mandará a DOOHmain')
  return d
}

// Hidrata el store con lo que vive en la BD (sitios, clientes, campañas, ...).
//
// Marca `estadoCarga` para que el shell sepa distinguir "todavía no llega" de
// "llegó y está vacío". Antes devolvía en silencio si la petición fallaba y el
// store se quedaba con el seed VACÍO: la app mostraba "0 de 0" en todos los
// módulos, indistinguible de no tener datos (hallazgo C1 de la auditoría QA).
export async function refrescarEstado(): Promise<void> {
  let r: Response
  try {
    r = await fetch(`${API}/estado/`, { cache: 'no-store' })
  } catch (err) {
    console.error('[estado] no se pudo cargar el estado:', err)
    useDemoStore.setState({ estadoCarga: 'error' })
    return
  }
  if (!r.ok) {
    console.error('[estado] /api/estado respondió', r.status)
    // 401 = la sesión caducó; el AuthGate se encarga de mandar al login. Para
    // cualquier otro fallo mostramos el error en vez de un sistema vacío.
    useDemoStore.setState({ estadoCarga: r.status === 401 ? 'pendiente' : 'error' })
    return
  }
  const e = await r.json()
  useDemoStore.setState({
    estadoCarga: 'listo',
    sitios: e.sitios ?? [],
    sitiosRed: e.sitiosRed ?? [],
    clientes: e.clientes ?? [],
    campanas: e.campanas ?? [],
    reservas: e.reservas ?? [],
    creatividades: e.creatividades ?? [],
    ordenesTrabajo: e.ordenesTrabajo ?? [],
    // Solo id, nombre, rol y activo (`listarNombresDeUsuarios`): el correo y
    // el cargo no viajan, y Operaciones —su único lector— no los usa.
    usuarios: (e.usuarios ?? []).map((u: { id: string; nombre: string; rol: RolDemo; activo: boolean }) => ({
      email: '',
      cargo: '',
      ...u,
    })),
    evidencias: e.evidencias ?? [],
    facturas: e.facturas ?? [],
    cobranzas: e.cobranzas ?? [],
    ordenesImpresion: e.ordenesImpresion ?? [],
    acciones: e.acciones ?? [],
    arrendadores: e.arrendadores ?? [],
    predios: e.predios ?? [],
    razonesSociales: e.razonesSociales ?? [],
    entidadesFiscales: e.entidadesFiscales ?? [],
    licencias: e.licencias ?? [],
    contratos: e.contratos ?? [],
    pagosRenta: e.pagosRenta ?? [],
    incidencias: e.incidencias ?? [],
    propuestas: e.propuestas ?? [],
    ordenesCompra: e.ordenesCompra ?? [],
    notificaciones: e.notificaciones ?? [],
    ...(e.configNegocio ? { configNegocio: e.configNegocio } : {}),
  })
}

// Hidrata el store SOLO con los datos públicos de una campaña (por token), sin
// sesión. Se usa en la liga pública del portal de campaña (/demo/portal/:token).
// Devuelve el membrete de la organización (o null si la liga no vale). No se
// mete en el store como el resto: el store es del SHELL, que en el portal no
// existe — ahí no hay sesión ni menú lateral de donde sacar la marca.
export interface OrgPortal {
  orgNombre: string | null
  orgLogoUrl: string | null
}

export async function hidratarPortalPublico(token: string): Promise<OrgPortal | null> {
  const r = await fetch(`${API}/portal/${token}/`, { cache: 'no-store' })
  if (!r.ok) return null
  const e = await r.json()
  useDemoStore.setState({
    campanas: e.campanas ?? [],
    reservas: e.reservas ?? [],
    sitios: e.sitios ?? [],
    ordenesTrabajo: e.ordenesTrabajo ?? [],
    evidencias: e.evidencias ?? [],
    creatividades: e.creatividades ?? [],
    ordenesImpresion: e.ordenesImpresion ?? [],
  })
  return { orgNombre: e.orgNombre ?? null, orgLogoUrl: e.orgLogoUrl ?? null }
}

// ─── Notificaciones ──────────────────────────────────────────────────────────
export async function marcarNotificacionLeidaApi(id: string): Promise<void> {
  const r = await fetch(`${API}/notificaciones/${id}/leer/`, { method: 'POST' })
  if (r.ok) await refrescarEstado()
}
// Vacía el panel. Archiva en vez de borrar (ver la migración
// `20260810_notificaciones_archivada_en`), así que el nombre habla del efecto
// que ve el usuario y el servidor conserva la fila.
export async function archivarTodasNotificacionesApi(): Promise<void> {
  const r = await fetch(`${API}/notificaciones/archivar-todas/`, { method: 'POST' })
  if (r.ok) await refrescarEstado()
}
// Quita UNA de la bandeja de quien la borra (NOTIF-USUARIO, 21/10). Como las
// otras dos, solo la bandeja de esta persona: a los demás no les cambia nada.
export async function borrarNotificacionApi(id: string): Promise<void> {
  const r = await fetch(`${API}/notificaciones/${id}/`, { method: 'DELETE' })
  if (r.ok) await refrescarEstado()
}

// ─── Propuestas (método del divisor) ─────────────────────────────────────────
export async function crearPropuestaApi(input: {
  clienteId?: string | null
  agenciaId?: string | null
  /** BONIFICACION (26/11) · la campaña pagada a la que bonifica. */
  bonificaCampanaId?: string | null
  nombre: string
  comisionPct?: number
  fechaInicio: string
  fechaFin: string
  items: {
    sitioId: string
    precio?: number
    unidad?: string
    tarifaUnitaria?: number
    cantidad?: number
    spotsPorDia?: number | null
    // ADR 0042 · la calculadora de spots. El servidor recalcula la cantidad
    // con ellos y rechaza la que no cuadre.
    espaciosComprados?: number | null
    horasDia?: number | null
    roadblock?: boolean
    primaRoadblockPct?: number | null
  }[]
  notas?: string | null
  // PROP-MARCA (20/11) · opcional; vacía = cuenta el cliente.
  marca?: string | null
}): Promise<{ id: string | null }> {
  const r = await fetch(`${API}/propuestas/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo crear la propuesta')
  await refrescarEstado()
  // PROP-COMPLETA · el id, para abrir la copia recién duplicada.
  return { id: typeof d.id === 'string' ? d.id : null }
}

// Error con bandera para que el UI reconfirme una aprobación en $0 (S1-2).
export class ConfirmacionCeroError extends Error {
  requiereConfirmacionCero = true
}

// COD-03 · aprobar con el cupón PENDIENTE (409 con `codigoPendiente: true`).
//
// I18N (lote servidor, 2026-11-02) · esa respuesta la arma la RUTA a mano
// (`{ error: e.message, codigoPendiente: true }`) y no pasa por
// `respuestaError()`, así que I18N-05 no la traduce: el `error` llega siempre en
// español. Con la bandera, la pantalla pinta su propia clave
// (`servidor.codigo.aprobar-con-pendiente`) en el idioma de quien la lee. El
// `message` conserva el texto del servidor, para quien lo registre.
export class CodigoPendienteApiError extends Error {
  codigoPendiente = true
}

export async function cambiarEstatusPropuestaApi(
  id: string,
  estatus: string,
  confirmarCero = false,
): Promise<void> {
  const r = await fetch(`${API}/propuestas/${id}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ estatus, confirmarCero }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) {
    if (d.requiereConfirmacionCero) throw new ConfirmacionCeroError(d.error ?? 'Confirma la aprobación en $0')
    if (d.codigoPendiente) throw new CodigoPendienteApiError(d.error ?? 'No se pudo actualizar la propuesta')
    throw new Error(d.error ?? 'No se pudo actualizar la propuesta')
  }
  await refrescarEstado()
}

// Actualiza el descuento comercial / nombre / notas (renegociación → sube versión).
export async function actualizarPropuestaApi(
  id: string,
  input: {
    descuentoPct?: number
    nombre?: string
    notas?: string | null
    // PROP-COMPLETA (29/10) · términos y vigencia de ESTA propuesta.
    condiciones?: string | null
    vigenteHasta?: string | null
    // PROP-MARCA (20/11) · '' o null la quita (cuenta el cliente).
    marca?: string | null
    // CAMBIO-ARTE (01/12) · lo que promete la cotización sobre cambiar el arte.
    cambiosArteIncluidos?: number | null
    cambioArteAdicional?: string | null
  },
): Promise<{ avisosCompetencia: AvisoCompetencia[] }> {
  const r = await fetch(`${API}/propuestas/${id}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo actualizar la propuesta')
  await refrescarEstado()
  // PROP-MARCA (20/11, tarde) · el PATCH con `marca` trae los avisos de
  // competencia ya calculados con la marca nueva: la ficha los enseña al
  // instante en su recuadro ámbar. Sin marca en el cuerpo no vienen → [].
  return { avisosCompetencia: Array.isArray(d.avisosCompetencia) ? d.avisosCompetencia : [] }
}

// PROP-MARCA (20/11) · la competencia de marcas de Vallas para una propuesta
// que se está armando (o ya guardada): marca —o el cliente, si va vacía—,
// fechas y sitios. Solo avisa; un fallo aquí devuelve «sin avisos», nunca un
// error que pare la pantalla.
export interface AvisoCompetencia {
  regla: string
  nivel: 'aviso'
  mensaje: string
  marca: string
  marcaExistente: string
  categoria: string
  sitioId: string | null
  sitioNombre: string | null
  inicio: string
  fin: string
}
export async function avisosCompetenciaApi(input: {
  marca?: string | null
  clienteId?: string | null
  fechaInicio: string
  fechaFin: string
  sitioIds: string[]
}): Promise<AvisoCompetencia[]> {
  try {
    const r = await fetch(`${API}/propuestas/competencia/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    if (!r.ok) return []
    const d = await r.json().catch(() => ({}))
    return Array.isArray(d.avisosCompetencia) ? d.avisosCompetencia : []
  } catch {
    return []
  }
}

// PROP-COMPLETA (29/10) · agrega sitios (misma forma que el alta) y quita uno.
export async function agregarSitiosPropuestaApi(
  id: string,
  items: Parameters<typeof crearPropuestaApi>[0]['items'],
): Promise<void> {
  const r = await fetch(`${API}/propuestas/${id}/items/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudieron agregar los sitios')
  await refrescarEstado()
}

export async function quitarSitioPropuestaApi(itemId: string): Promise<void> {
  const r = await fetch(`${API}/propuestas/items/${itemId}/`, { method: 'DELETE' })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo quitar el sitio')
  await refrescarEstado()
}

// PROP-COMPLETA (29/10) · borra un BORRADOR (las demás dan 409).
export async function borrarPropuestaApi(id: string): Promise<void> {
  const r = await fetch(`${API}/propuestas/${id}/`, { method: 'DELETE' })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo borrar la propuesta')
  await refrescarEstado()
}

// PROP-COMPLETA (29/10) · «Enviar»: manda la liga por correo y deja la
// propuesta ENVIADA. `correo: 'no_configurado'` = solo cambió el estatus.
export async function enviarPropuestaApi(
  id: string,
  input: { para: string; mensaje?: string | null },
): Promise<{ correo: 'enviado' | 'no_configurado' }> {
  const r = await fetch(`${API}/propuestas/${id}/enviar/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo enviar la propuesta')
  await refrescarEstado()
  return { correo: d.correo === 'enviado' ? 'enviado' : 'no_configurado' }
}

// Genera una campaña a partir de una propuesta aprobada (solo sitios aprobados).
// `clienteId`: solo si la propuesta se aprobó sin cliente; el servidor lo pone
// antes de generar.
export async function generarCampanaDesdePropuestaApi(propuestaId: string, clienteId?: string): Promise<{ id: string }> {
  const r = await fetch(`${API}/propuestas/${propuestaId}/generar-campana/`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(clienteId ? { clienteId } : {}),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo generar la campaña')
  await refrescarEstado()
  return d
}

// Aprobación granular: aprueba/desaprueba un sitio de la propuesta.
export async function aprobarItemPropuestaApi(itemId: string, aprobado: boolean): Promise<void> {
  const r = await fetch(`${API}/propuestas/items/${itemId}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ aprobado }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo actualizar el sitio')
  await refrescarEstado()
}

// ─── Clientes (CRUD con datos fiscales) ──────────────────────────────────────
export interface ClienteInput {
  nombre: string
  rfc?: string | null
  razonSocial?: string | null
  regimenFiscal?: string | null
  cpFiscal?: string | null
  usoCfdi?: string | null
  ivaPct?: number | null
  comisionAgenciaPct?: number | null
  agenciaId?: string | null
  tieneNegociacion?: boolean | null
  negociacionValidada?: boolean | null
  negociacionNota?: string | null
  tipo?: string
  contacto?: { nombre?: string; email?: string; telefono?: string }
}

export async function crearClienteApi(input: ClienteInput): Promise<void> {
  const r = await fetch(`${API}/clientes/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo crear el cliente')
  await refrescarEstado()
}

export async function actualizarClienteApi(id: string, input: Partial<ClienteInput>): Promise<void> {
  const r = await fetch(`${API}/clientes/${id}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo actualizar el cliente')
  await refrescarEstado()
}

/**
 * Error del borrado de cliente que **tiene salida**: el servidor avisa de algo y
 * la misma llamada, repetida con `confirmar`, sigue adelante.
 *
 * Se distingue del error sin salida —tiene campañas o facturas— porque la
 * pantalla tiene que ofrecer cosas distintas: aquí un «entiendo, bórralo», allá
 * un «no se puede, y esto es lo que lo impide».
 */
export class BorradoNecesitaConfirmar extends Error {
  constructor(mensaje: string, readonly propuestas: number) {
    super(mensaje)
  }
}

/**
 * Borra un cliente. Es IRREVERSIBLE.
 *
 * Tres respuestas posibles, y las tres importan en la pantalla:
 *  · 200 → borrado.
 *  · 403 con `requiereDesbloqueo` → hay que reautenticarse. `esErrorDeDesbloqueo`
 *    lo reconoce; no es un error, es un paso.
 *  · 409 → o bien tiene campañas/facturas y NO se puede (el mensaje dice qué y
 *    cuántas), o bien tiene propuestas que quedarían huérfanas y hace falta
 *    confirmar. Lo segundo se distingue con `BorradoNecesitaConfirmar`.
 */
export async function borrarClienteApi(
  id: string,
  opts: { confirmarPropuestasHuerfanas?: boolean } = {},
): Promise<void> {
  const r = await fetch(`${API}/clientes/${id}/`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(
      opts.confirmarPropuestasHuerfanas ? { confirmaPropuestasHuerfanas: true } : {},
    ),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) {
    // El 403 de desbloqueo se propaga TAL CUAL para que `esErrorDeDesbloqueo` lo
    // reconozca: envolverlo en otro Error rompería esa detección y la pantalla
    // pintaría un rojo sin salida en vez de pedir la contraseña.
    if (r.status === 403 && d?.requiereDesbloqueo) throw Object.assign(new Error(d.error ?? ''), d)
    if (r.status === 409 && d?.motivo === 'propuestas-huerfanas') {
      throw new BorradoNecesitaConfirmar(d.error ?? 'Hay propuestas que quedarán sin cliente', d.propuestas ?? 0)
    }
    throw new Error(d.error ?? 'No se pudo borrar el cliente')
  }
  await refrescarEstado()
}

// ─── Arrendadores / incidencias (antes mock; ahora persisten en la BD) ───────
// Devuelve el arrendador creado. La ruta siempre lo respondió (201 + objeto);
// el tipo decía `void` y se tiraba, así que quien necesitara encadenar algo a su
// id —dar de alta su razón social en el mismo formulario, por ejemplo— no tenía
// de dónde sacarlo. Los llamadores que lo ignoran siguen igual.
// Duplicado detectado por el servidor (A5 / INC-07). Es un error aparte y no un
// `Error` pelado porque la pantalla necesita DECIDIR con él: si el choque es por
// nombre puede ofrecer «es otro, créalo igual»; si es por RFC no, y lo único
// útil es llevar al arrendador que ya lo tiene.
export class DuplicadoError extends Error {
  motivo: 'rfc' | 'nombre'
  existente: { id: string; nombre: string } | null
  constructor(mensaje: string, motivo: 'rfc' | 'nombre', existente: { id: string; nombre: string } | null) {
    super(mensaje)
    this.name = 'DuplicadoError'
    this.motivo = motivo
    this.existente = existente
  }
}

export async function crearArrendadorApi(input: {
  nombre: string; rfc?: string | null; telefono?: string | null; email?: string | null
  /** Domicilio. Lo exige el contrato de arrendamiento; ver `contrato-documento`. */
  direccion?: string | null
  notas?: string | null
  /** Solo tras haber visto el aviso de nombre repetido y responder que es otro. */
  confirmaNombreRepetido?: boolean
}): Promise<{ id: string; nombre: string }> {
  const r = await fetch(`${API}/arrendadores/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (r.status === 409 && (d?.motivo === 'rfc' || d?.motivo === 'nombre')) {
    throw new DuplicadoError(
      d.error ?? 'Ese arrendador ya existe',
      d.motivo,
      d.existente ? { id: String(d.existente.id), nombre: String(d.existente.nombre) } : null,
    )
  }
  if (!r.ok) throw new Error(d.error ?? 'No se pudo crear el propietario')
  await refrescarEstado()
  return { id: String(d?.id ?? ''), nombre: String(d?.nombre ?? input.nombre) }
}

// Edita un arrendador ya dado de alta. Existía el endpoint (PATCH) y no el
// cliente: los datos que el contrato exige —empezando por el domicilio— solo se
// podían poner al crearlo, así que los arrendadores anteriores se quedaban sin
// forma de completarlos.
export async function editarArrendadorApi(
  id: string,
  input: {
    nombre?: string
    rfc?: string | null
    telefono?: string | null
    email?: string | null
    direccion?: string | null
    curp?: string | null
    notas?: string | null
  },
): Promise<void> {
  const r = await fetch(`${API}/arrendadores/${id}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo guardar el propietario')
  await refrescarEstado()
}

/**
 * Da de baja a un propietario.
 *
 * En la base es un SOFT-delete —la fila sobrevive con `activo=false` y su
 * historial intacto (`arrendadores-repo.ts:1097-1101`)—, pero **desde la
 * aplicación no hay vuelta atrás**: el listado esconde a los inactivos
 * (`arrendadores-repo.ts:225`) y el PATCH es `.strict()` y no acepta `activo`
 * (`arrendadores-controller.ts:193-204`), así que ninguna pantalla puede
 * reactivarlo. Al usuario se le habla de lo segundo, que es lo que va a vivir,
 * y no de lo primero.
 *
 * Dos respuestas, y la pantalla las trata distinto:
 *  · 403 con `requiereDesbloqueo` → hay que reautenticarse. No es un error, es
 *    un paso. Se propaga TAL CUAL —igual que en `borrarClienteApi`— porque
 *    envolverlo en otro Error rompería `esErrorDeDesbloqueo` y saldría un rojo
 *    sin salida en vez del campo de contraseña.
 *  · 409 → tiene predios o contratos activos y NO se puede. El mensaje del
 *    servidor ya trae las dos cifras, así que se enseña tal cual.
 *
 * No hay tercer camino: a diferencia del cliente, aquí ningún 409 tiene salida,
 * y por eso esta función no lleva ningún `confirma…`.
 */
export async function borrarArrendadorApi(id: string): Promise<void> {
  // Sin cuerpo: la ruta lo ignora (`arrendadores/[id]/route.ts:66`, `_req`).
  const r = await fetch(`${API}/arrendadores/${id}/`, { method: 'DELETE' })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) {
    if (r.status === 403 && d?.requiereDesbloqueo) throw Object.assign(new Error(d.error ?? ''), d)
    throw new Error(d.error ?? 'No se pudo dar de baja al propietario')
  }
  await refrescarEstado()
}

// Alta unificada: arrendatario → contrato de arrendamiento → pantalla. El
// arrendador puede ser existente ({ id }) o nuevo ({ nombre, ... }). Fechas
// pasadas permitidas. Devuelve el id de la pantalla creada.
export async function crearContratoConSitioApi(input: {
  arrendador: { id: string } | { nombre: string; rfc?: string | null; telefono?: string | null; email?: string | null; notas?: string | null }
  // Predio obligatorio: {id} reusa uno del mismo arrendador (varias pantallas en
  // un predio comparten la renta), {nombre,...} da de alta uno nuevo.
  predio: { id: string } | { nombre: string; direccion?: string | null; lat?: number | null; lng?: number | null; tipoUbicacion?: string | null }
  contrato: {
    fechaInicio: string; fechaFin: string; montoRenta: number; periodicidad: string
    moneda?: string; autoRenovable?: boolean; documentoUrl?: string | null
  }
  // {id} asigna una pantalla que ya está en el inventario; si no, se crea una.
  sitio: { id: string } | Record<string, unknown>
}): Promise<{ sitioId: string; contratoId: string }> {
  const r = await fetch(`${API}/contratos/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo crear el contrato')
  await refrescarEstado()
  return { sitioId: d.sitio?.id, contratoId: d.contrato?.id }
}

// Cuelga una pantalla de un predio que YA tiene contrato: no se firma otro
// (la renta del predio es una sola y se reparte entre sus pantallas).
export async function agregarPantallaAPredioApi(
  predioId: string,
  sitio: Record<string, unknown>,
): Promise<{ sitioId: string }> {
  const r = await fetch(`${API}/predios/${predioId}/pantallas/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sitio),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo agregar la pantalla al predio')
  await refrescarEstado()
  return { sitioId: d.sitioId }
}

// Registra el pago. Opcionalmente con fecha, método y adjuntos de una vez.
export async function registrarPagoRentaApi(
  pagoId: string,
  datos?: {
    fechaPago?: string | null; metodoPago?: string | null
    facturaUrl?: string | null; comprobanteUrl?: string | null; observaciones?: string | null
  },
): Promise<void> {
  const r = await fetch(`${API}/pagos-renta/${pagoId}/pagar/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos ?? {}),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo registrar el pago')
  await refrescarEstado()
}

// Adjunta/reemplaza factura y comprobante de un pago YA registrado (la factura
// suele llegar después). No re-sella el pago. `null` borra el adjunto.
export async function adjuntarAPagoApi(
  pagoId: string,
  datos: { facturaUrl?: string | null; comprobanteUrl?: string | null; observaciones?: string | null },
): Promise<void> {
  const r = await fetch(`${API}/pagos-renta/${pagoId}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudieron guardar los adjuntos')
  await refrescarEstado()
}

// Liga para abrir un adjunto (no viaja en el estado; se sirve por su ruta).
export function urlAdjuntoPago(pagoId: string, tipo: 'factura' | 'comprobante'): string {
  return `${API}/pagos-renta/${pagoId}/adjunto/${tipo}/`
}

export async function iniciarRenovacionApi(contratoId: string): Promise<void> {
  const r = await fetch(`${API}/contratos/${contratoId}/renovar/`, { method: 'POST' })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo iniciar la renovación')
  await refrescarEstado()
}

// Edita un contrato. Es también la vía por la que se COMPLETA uno INCOMPLETO
// (ADR 0001): se le fijan arrendador, importe, periodicidad y fecha de fin, y el
// servidor recalcula el estatus por fechas al guardarlos.
//
// La ruta trata este PATCH como cambio sensible y, si el contrato está
// incompleto, en modo estricto: puede responder 403 pidiendo desbloquear la
// sesión desde la barra superior. Ese mensaje viene del servidor y se propaga
// tal cual —no se reescribe aquí— para que quien lo lea sepa qué hacer.
// Cambio MASIVO de la renta, un contrato por elemento. Mismo patrón que
// `actualizarTarifasApi`: PATCH en paralelo y UN solo refresco al final, no uno
// por contrato.
//
// El llamador debe mandar contratos DEDUPLICADOS. No es un detalle de eficiencia:
// varias pantallas de un mismo predio comparten UN contrato, así que mandar uno
// por pantalla escribiría el mismo importe N veces y contaría N éxitos donde
// hubo un solo cambio — el resumen mentiría sobre cuánto se tocó.
//
// Cada PATCH pasa por el guard de cambio sensible y deja su propia entrada en la
// bitácora, que para un cambio de dinero es lo que se quiere. Si alguno falla
// (p. ej. expiró el desbloqueo a media tanda) el resto sí se aplica: se devuelve
// la cuenta para poder decirlo.
// B38 · devuelve además QUÉ contratos quedaron sin aplicar y SI fue por el
// candado. `PATCH /api/contratos/:id` pasa entero por `exigirCambioSensible`
// (`app/api/contratos/[id]/route.ts:25`), así que con el control de cambios
// encendido este lote se rechaza ENTERO — y hasta hoy eso se resumía en un
// «0 actualizadas» que no decía por qué ni ofrecía dónde teclear la clave.
// Ver `lib/cambios-lote.ts` para la política de reintento.
export async function actualizarRentasApi(
  items: { contratoId: string; montoRenta: number }[],
): Promise<ResultadoLote<{ contratoId: string; montoRenta: number }>> {
  const res = await Promise.allSettled(
    items.map((it) =>
      fetch(`${API}/contratos/${it.contratoId}/`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ montoRenta: it.montoRenta }),
      }).then(async (r) => {
        if (r.ok) return
        const d = await r.json().catch(() => ({}))
        throw new Error((d as { error?: string }).error ?? 'No se pudo guardar la renta')
      }),
    ),
  )
  const ok = res.filter((r) => r.status === 'fulfilled').length
  await refrescarEstado()
  return {
    ok,
    fallidas: items.length - ok,
    pendientes: items.filter((_, i) => res[i].status === 'rejected'),
    requiereDesbloqueo: res.some((r) => r.status === 'rejected' && esErrorDeDesbloqueo(r.reason)),
  }
}

export async function editarContratoApi(
  contratoId: string,
  patch: {
    arrendadorId?: string
    montoRenta?: number
    periodicidad?: string
    fechaInicio?: string
    fechaFin?: string
    moneda?: string
    autoRenovable?: boolean
    razonSocialId?: string | null
    // Cuál de MIS razones sociales PAGA esta renta. Ausente = «no la toques»;
    // `null` = desasignar. Es la distinción que el PATCH interpreta, y sin ella
    // editar el importe borraría la razón social en silencio.
    entidadId?: string | null
    deposito?: number | null
    documentoUrl?: string | null
    // CONTRATO-CAMBIOS (07/10): qué parte pidió el cambio y por qué. Van al
    // historial, no al contrato. Quién lo capturó lo pone el servidor.
    propuestoPor?: 'ARRENDADOR' | 'ARRENDATARIO'
    motivo?: string
  },
): Promise<void> {
  const r = await fetch(`${API}/contratos/${contratoId}/`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(patch),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo guardar el contrato')
  await refrescarEstado()
}

// Historial de cambios de un contrato, del más nuevo al más viejo.
export interface CambioContratoUI {
  id: string
  propuestoPor: 'ARRENDADOR' | 'ARRENDATARIO' | null
  motivo: string | null
  usuarioNombre: string
  cambios: { campo: string; etiqueta: string; antes: string | null; despues: string | null }[]
  envioAnulado: boolean
  versionFirmada: number | null
  creadoEn: string
}

// Versiones firmadas que se dejaron de usar al editar o reenviar el contrato
// (CONTRATO-FIRMADO-EDITABLE, 23/10), de la más nueva a la más vieja.
export interface VersionFirmadaUI {
  version: number
  documentoHash: string
  congeladoEn: string | null
  archivadoEn: string
  motivo: string | null
  usuarioNombre: string | null
  firmas: { parte: 'ARRENDADOR' | 'ARRENDATARIO'; nombreFirmante: string; firmadoEn: string | null; ip: string | null }[]
  documento?: string
}

export async function versionesFirmadasApi(contratoId: string): Promise<VersionFirmadaUI[]> {
  const r = await fetch(`${API}/contratos/${contratoId}/versiones/`, { cache: 'no-store' })
  const d = await r.json().catch(() => [])
  if (!r.ok) throw new Error((d as { error?: string }).error ?? 'No se pudieron leer las versiones firmadas')
  return d as VersionFirmadaUI[]
}

export async function versionFirmadaApi(contratoId: string, version: number): Promise<VersionFirmadaUI> {
  const r = await fetch(`${API}/contratos/${contratoId}/versiones/?version=${version}`, { cache: 'no-store' })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error((d as { error?: string }).error ?? 'No se pudo leer la versión firmada')
  return d as VersionFirmadaUI
}

export async function cambiosDeContratoApi(contratoId: string): Promise<CambioContratoUI[]> {
  const r = await fetch(`${API}/contratos/${contratoId}/cambios/`, { cache: 'no-store' })
  const d = await r.json().catch(() => [])
  if (!r.ok) throw new Error((d as { error?: string }).error ?? 'No se pudo leer el historial')
  return d as CambioContratoUI[]
}

// Cómo va la firma del contrato, reducido a lo que decide CÓMO se edita:
// `firmado` (alguien ya firmó: el cambio pide motivo y archiva esa versión) y
// `enviado` (hay enlace vivo: si se cambia, el envío se anula). Lee el mismo
// GET que el panel de firmas.
export async function estadoFirmaContratoApi(
  contratoId: string,
): Promise<{ firmado: boolean; enviado: boolean }> {
  const r = await fetch(`${API}/contratos/${contratoId}/firma/`, { cache: 'no-store' })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error((d as { error?: string }).error ?? 'No se pudo leer el estado de la firma')
  const firmas = ((d as { firmas?: { estatus: string }[] }).firmas ?? [])
  return {
    firmado: firmas.some((f) => f.estatus === 'FIRMADA'),
    enviado: !!(d as { hashCongelado?: string | null }).hashCongelado,
  }
}

export async function reportarIncidenciaApi(input: {
  sitioId: string; tipo: string; descripcion: string
}): Promise<void> {
  const r = await fetch(`${API}/incidencias/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo reportar la incidencia')
  await refrescarEstado()
}

// ─── Imprenta (órdenes de impresión + OC) ───────────────────────────────────
export async function crearOrdenImpresionApi(input: {
  campanaId: string; sitioId?: string | null; material?: string
  alto?: number; ancho?: number; proveedor?: string; imprentaId?: string | null
  // FLUJO-CREA (20/11) · fecha requerida ('YYYY-MM-DD'), opcional.
  fechaEspecial?: string | null
}): Promise<void> {
  const r = await fetch(`${API}/impresion/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo crear la orden de impresión')
  await refrescarEstado()
}

// Probatorio: aprobar la prueba de color de una orden de impresión.
export async function aprobarPruebaColorApi(id: string, aprobada: boolean): Promise<void> {
  const r = await fetch(`${API}/impresion/${id}/prueba-color/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ aprobada }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo registrar la prueba de color')
  await refrescarEstado()
}

// ─── IMP-REQ (18/11) · imprentas y sus requisitos de arte ──────────────────
export type ImprentaApi = { id: string; nombre: string; requisitos: RequisitosParciales; activo: boolean }

async function jsonO(r: Response, porOmision: string) {
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? porOmision)
  return d
}

export async function listarImprentasApi(): Promise<ImprentaApi[]> {
  return jsonO(await fetch(`${API}/imprentas/`), 'No se pudieron leer las imprentas')
}

export async function crearImprentaApi(input: { nombre: string; requisitos?: RequisitosParciales }): Promise<ImprentaApi> {
  return jsonO(
    await fetch(`${API}/imprentas/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
    'No se pudo dar de alta la imprenta',
  )
}

export async function actualizarImprentaApi(
  id: string,
  input: { nombre?: string; requisitos?: RequisitosParciales; activo?: boolean },
): Promise<ImprentaApi> {
  const d = await jsonO(
    await fetch(`${API}/imprentas/${id}/`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
    'No se pudo guardar la imprenta',
  )
  // Las órdenes traen los requisitos de su imprenta: se releen.
  await refrescarEstado()
  return d
}

export async function asignarImprentaApi(ordenId: string, imprentaId: string | null): Promise<void> {
  await jsonO(
    await fetch(`${API}/impresion/${ordenId}/imprenta/`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imprentaId }),
    }),
    'No se pudo cambiar la imprenta de la orden',
  )
  await refrescarEstado()
}

/** Los requisitos POR OMISIÓN de la empresa (`PATCH /api/config`, administracion.crear). */
export async function guardarRequisitosEmpresaApi(requisitos: RequisitosParciales): Promise<void> {
  await jsonO(
    await fetch(`${API}/config/`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requisitosImpresion: requisitos }),
    }),
    'No se pudieron guardar los requisitos',
  )
  await refrescarEstado()
}

// FLUJO-CREA (20/11) · pone o quita (null) la fecha especial de una orden.
export async function fijarFechaEspecialApi(ordenId: string, fechaEspecial: string | null): Promise<void> {
  await jsonO(
    await fetch(`${API}/impresion/${ordenId}/fecha-especial/`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fechaEspecial }),
    }),
    'No se pudo guardar la fecha especial',
  )
  await refrescarEstado()
}

// VALLAS-ENCUADRE (01/12) · guarda qué pedazo de la imagen va en cada valla.
export async function fijarEncuadreVallasApi(ordenId: string, encuadreVallas: import('@/lib/vallas/encuadre').EncuadreVallas): Promise<void> {
  await jsonO(
    await fetch(`${API}/impresion/${ordenId}/encuadre/`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ encuadreVallas }),
    }),
    'No se pudo guardar el encuadre',
  )
  await refrescarEstado()
}

export async function avanzarOrdenImpresionApi(id: string): Promise<void> {
  const r = await fetch(`${API}/impresion/${id}/`, { method: 'PATCH' })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo avanzar la orden')
  await refrescarEstado()
}

// Registra una Orden de Compra (ODC) del cliente como entidad real y abre el
// candado de facturación (oc_recibida). Reemplaza a marcarOCApi en el flujo.
export async function crearOrdenCompraApi(input: {
  campanaId: string; numeroOc?: string | null; monto?: number | null
  fecha?: string | null; documentoUrl?: string | null; notas?: string | null
}): Promise<void> {
  const r = await fetch(`${API}/ordenes-compra/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo registrar la ODC')
  await refrescarEstado()
}

// Adjunta (o quita) el contrato firmado del cliente al expediente de la campaña.
export async function subirContratoCampanaApi(campanaId: string, contratoUrl: string | null): Promise<void> {
  const r = await fetch(`${API}/campanas/${campanaId}/contrato/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contratoUrl }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo adjuntar el contrato')
  await refrescarEstado()
}

export async function marcarOCApi(campanaId: string, ocUrl?: string): Promise<void> {
  const r = await fetch(`${API}/campanas/${campanaId}/oc/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ocUrl: ocUrl ?? null }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo registrar la OC')
  await refrescarEstado()
}

// ─── Finanzas (facturación + cobranza) ──────────────────────────────────────
export interface PlanCuotasApi {
  periodicidad: 'QUINCENAL' | 'MENSUAL' | 'BIMESTRAL' | 'TRIMESTRAL' | 'SEMESTRAL' | 'ANUAL'
  primerVencimiento: string
}

export async function generarFacturaApi(
  campanaId: string,
  plazoDias: 60 | 90 | 120,
  plan?: PlanCuotasApi | null,
  // Cuál de MIS razones sociales emite el comprobante. `null` = «sin asignar»,
  // y el servidor no adivina.
  entidadEmisoraId?: string | null,
): Promise<void> {
  const r = await fetch(`${API}/campanas/${campanaId}/facturar/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      plazoDias,
      plan: plan ?? null,
      entidadEmisoraId: entidadEmisoraId ?? null,
    }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo generar la factura')
  await refrescarEstado()
}

// `fecha`: el DÍA en que entró el dinero, AAAA-MM-DD (ADR 0046). Ausente = hoy.
export async function pagarCobranzaApi(
  cobranzaId: string,
  monto?: number,
  fecha?: string,
  comprobanteUrl?: string | null,
): Promise<void> {
  const r = await fetch(`${API}/cobranzas/${cobranzaId}/pagar/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      monto: monto ?? null,
      ...(fecha ? { fecha } : {}),
      ...(comprobanteUrl ? { comprobanteUrl } : {}),
    }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo registrar el pago')
  await refrescarEstado()
}

// ─── Los pagos de una cobranza y su comprobante (COB-COMP) ──────────────────
// No viajan en el estado: se piden al abrir la lista de pagos de una cobranza.
export interface AbonoCobranzaUI {
  id: string
  monto: number
  fecha: string | null
  origen: 'registro' | 'historico'
  registradoPor: string | null
  tieneComprobante: boolean
}

export async function listarAbonosApi(cobranzaId: string): Promise<AbonoCobranzaUI[]> {
  const r = await fetch(`${API}/cobranzas/${cobranzaId}/abonos/`)
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudieron cargar los pagos')
  return d as AbonoCobranzaUI[]
}

export async function adjuntarComprobanteAbonoApi(cobranzaId: string, abonoId: string, comprobanteUrl: string): Promise<void> {
  const r = await fetch(`${API}/cobranzas/${cobranzaId}/abonos/${abonoId}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ comprobanteUrl }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo guardar el comprobante')
}

// Liga para abrir el comprobante de un pago (se sirve por su ruta).
export function urlComprobanteAbono(cobranzaId: string, abonoId: string): string {
  return `${API}/cobranzas/${cobranzaId}/abonos/${abonoId}/comprobante/`
}

// Envía un recordatorio de cobro manual (notificación in-app al equipo).
export async function recordarCobranzaApi(cobranzaId: string): Promise<void> {
  const r = await fetch(`${API}/cobranzas/${cobranzaId}/recordar/`, { method: 'POST' })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo enviar el recordatorio')
  await refrescarEstado()
}

// ─── Operaciones (OT + evidencias/testigos) ─────────────────────────────────
export async function crearOTApi(input: {
  tipo: string; sitioId?: string | null; campanaId?: string | null
  descripcion: string; prioridad?: string; asignadoA?: string | null
  fechaProgramada: string; checklist?: unknown[]
}): Promise<void> {
  const r = await fetch(`${API}/ot/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo crear la OT')
  await refrescarEstado()
}

// Cierre desde la vista móvil (standalone): no refresca el store del shell.
export async function getOTApi(id: string) {
  const r = await fetch(`${API}/ot/${id}/`, { cache: 'no-store' })
  if (!r.ok) return null
  return r.json()
}
export async function cerrarOTApi(
  id: string,
  input: { fotoUrl: string; tomadaEn?: string; lat?: number; lng?: number },
): Promise<void> {
  const r = await fetch(`${API}/ot/${id}/cerrar/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo cerrar la OT')
}

// OT-COSTO-01 · fija o borra el costo real de una OT. `null` lo borra y la
// visita vuelve a entrar al reporte con la estimación por tipo.
//
// La ruta pasa por el candado de cambios (es dinero), así que esto puede
// devolver el 403 de «falta desbloquear». NO se trata aquí: se deja subir tal
// cual para que la pantalla lo reconozca con `esErrorDeDesbloqueo()` y abra el
// cuadro de la contraseña, que es como lo hacen las demás pantallas de dinero
// (`lib/cambios-candado.ts`).
export async function fijarCostoOTApi(id: string, costoReal: number | null) {
  const r = await fetch(`${API}/ot/${id}/costo/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ costoReal }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo guardar el costo')
  return d
}

// OT-CHECK-01 · marca o desmarca UN punto del checklist en el momento del clic.
// Lo llama la cola de `lib/checklist-autoguardado.ts`, nunca directo desde el
// clic: la cola es la que impide dos peticiones cruzadas.
export async function marcarPuntoChecklistApi(
  id: string,
  punto: { indice: number; label: string; hecho: boolean },
) {
  let r: Response
  try {
    r = await fetch(`${API}/ot/${id}/checklist/`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(punto),
    })
  } catch {
    // Sin red, `fetch` lanza un TypeError en inglés («Failed to fetch») que no
    // le dice nada a una cuadrilla en la calle.
    throw new Error('Sin conexión: el cambio no se guardó todavía')
  }
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo guardar el checklist')
  return d
}

// ─── Creativos ──────────────────────────────────────────────────────────────
export async function crearCreatividadApi(input: {
  campanaId: string
  nombre: string
  archivoUrl?: string | null
  codigo?: string | null
  formato?: string | null
  resolucion?: string | null
}, opciones: { refrescar?: boolean } = {}): Promise<{ id: string }> {
  const r = await fetch(`${API}/creatividades/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error((d as any).error ?? 'No se pudo subir el creativo')
  // «Actualizar campaña» (18/11) necesita el id para aprobarlo en el mismo
  // paso, y encadena varias llamadas: refresca una sola vez al final.
  if (opciones.refrescar !== false) await refrescarEstado()
  return { id: (d as { id: string }).id }
}

export async function validarCreatividadApi(
  id: string,
  aprobar: boolean,
  motivo?: string,
): Promise<void> {
  const r = await fetch(`${API}/creatividades/${id}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ aprobar, motivo }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error((d as any).error ?? 'No se pudo validar el creativo')
  await refrescarEstado()
}

// Elimina un creativo (y lo retira de DOOHmain si aplica). Devuelve la respuesta
// (incluye el resultado del retiro en `doohmain`).
export async function eliminarCreatividadApi(id: string): Promise<any> {
  const r = await fetch(`${API}/creatividades/${id}/`, { method: 'DELETE' })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error((d as any).error ?? 'No se pudo eliminar el creativo')
  await refrescarEstado()
  return d
}

// Reemplaza el arte de un creativo (retira el anterior de DOOHmain y lo deja
// PENDIENTE para re-validar). Devuelve la respuesta.
export async function reemplazarCreatividadApi(
  id: string,
  input: { nombre?: string | null; archivoUrl?: string | null; codigo?: string | null; formato?: string | null },
): Promise<any> {
  const r = await fetch(`${API}/creatividades/${id}/`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error((d as any).error ?? 'No se pudo reemplazar el creativo')
  await refrescarEstado()
  return d
}

export async function asignarCreativosApi(
  reservaId: string,
  creativos: { creatividadId: string; veces: number }[],
): Promise<void> {
  const r = await fetch(`${API}/reservas/${reservaId}/creativo/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ creativos }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error((d as any).error ?? 'No se pudo asignar el creativo')
  await refrescarEstado()
}

export interface ResultadoReparto {
  asignadas: number
  omitidasPorTenerYa: number
  sinSlots: string[]
}

// Reparte los creativos elegidos entre TODAS las pantallas digitales de la
// campaña, en una sola llamada. El orden de `creatividadIds` manda: cuando los
// spots no dividen exacto, el resto va a los primeros.
export async function repartirCreativosApi(
  campanaId: string,
  creatividadIds: string[],
  soloVacias: boolean,
): Promise<ResultadoReparto> {
  const r = await fetch(`${API}/campanas/${campanaId}/creativos/repartir/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ creatividadIds, soloVacias }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error((d as any).error ?? 'No se pudieron repartir los creativos')
  await refrescarEstado()
  return d as ResultadoReparto
}

export async function reservarApi(input: {
  campanaId?: string
  clienteNombre?: string
  nombreCampana?: string
  sitioIds: string[]
  fechaInicio: string
  fechaFin: string
  tipoCampana?: 'OOH' | 'DOOH' | 'HIBRIDA'
  spotsPorSitio?: Record<string, number>
}): Promise<Campana> {
  const r = await fetch(`${API}/reservar/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json()
  if (!r.ok) throw new Error(d.error ?? 'No se pudo reservar')
  await refrescarEstado()
  return d
}

export async function confirmarReservaApi(campanaId: string): Promise<Campana> {
  const r = await fetch(`${API}/campanas/${campanaId}/confirmar/`, { method: 'POST' })
  const d = await r.json()
  if (!r.ok) throw new Error(d.error ?? 'No se pudo confirmar')
  await refrescarEstado()
  return d
}

// ─── Validación de publicación ───────────────────────────────────────────────
// Envía la campaña al dominio/CMS (queda pendiente de validar la publicación).
export async function enviarADominioApi(campanaId: string): Promise<Campana> {
  const r = await fetch(`${API}/campanas/${campanaId}/enviar-dominio/`, { method: 'POST' })
  const d = await r.json()
  if (!r.ok) throw new Error(d.error ?? 'No se pudo enviar al dominio')
  await refrescarEstado()
  return d
}

// Valida la publicación: aprobar (→ ACTIVA / al aire) o rechazar (con motivo).
export async function validarPublicacionApi(
  campanaId: string,
  aprobar: boolean,
  motivo?: string,
): Promise<Campana & { doohmain?: RespuestaPublicacion }> {
  const r = await fetch(`${API}/campanas/${campanaId}/validar/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ aprobar, motivo }),
  })
  const d = await r.json()
  if (!r.ok) throw new Error(d.error ?? 'No se pudo validar la publicación')
  await refrescarEstado()
  return d
}

// Vuelve a mandar a DOOHmain una publicación ya aprobada. No cambia la campaña,
// así que no hace falta refrescar el estado.
export async function reintentarPublicacionApi(
  campanaId: string,
): Promise<Campana & { doohmain?: RespuestaPublicacion }> {
  const r = await fetch(`${API}/campanas/${campanaId}/reintentar-publicacion/`, { method: 'POST' })
  const d = await r.json()
  if (!r.ok) throw new Error(d.error ?? 'No se pudo volver a publicar')
  return d
}

// EXT-CONTRATO (29/10) · extender exige el contrato firmado de la extensión
// (PDF en data URL, como el contrato del cliente); sin él el servidor da 422.
export async function extenderCampanaApi(campanaId: string, fechaFin: string, contratoUrl: string): Promise<Campana> {
  const r = await fetch(`${API}/campanas/${campanaId}/extender/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fechaFin, contratoUrl }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo extender')
  await refrescarEstado()
  return d
}

export interface ExtensionCampana {
  id: string
  folio: string
  fechaFinAnterior: string
  fechaFinNueva: string
  contratoUrl: string
  usuarioNombre: string | null
  creadoEn: string
}

// Las extensiones de la campaña con su contrato, la más reciente primero.
export async function extensionesCampanaApi(campanaId: string): Promise<ExtensionCampana[]> {
  const r = await fetch(`${API}/campanas/${campanaId}/extender/`, { cache: 'no-store' })
  const d = await r.json().catch(() => [])
  if (!r.ok) throw new Error((d as { error?: string }).error ?? 'No se pudieron leer las extensiones')
  return d as ExtensionCampana[]
}

// ─── Licencias y permisos ───────────────────────────────────────────────────
export async function crearLicenciaApi(input: {
  predioId?: string | null; sitioId?: string | null; tipo: string
  folio?: string | null; autoridad?: string | null
  fechaExpedicion?: string | null; fechaVencimiento: string; notas?: string | null
}): Promise<void> {
  const r = await fetch(`${API}/licencias/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo registrar la licencia')
  await refrescarEstado()
}

export async function editarLicenciaApi(id: string, cambios: Record<string, unknown>): Promise<void> {
  const r = await fetch(`${API}/licencias/${id}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cambios),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo actualizar la licencia')
  await refrescarEstado()
}

export async function borrarLicenciaApi(id: string): Promise<void> {
  const r = await fetch(`${API}/licencias/${id}/`, { method: 'DELETE' })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo borrar la licencia')
  await refrescarEstado()
}

// ─── Razones sociales del arrendador ────────────────────────────────────────
// Una razón social es a nombre de QUIÉN factura el arrendador. Un mismo
// arrendador puede tener varias (p. ej. una por inmueble), y el contrato ancla
// la suya.

// Devuelve cuántos contratos SIN razón social adoptó el alta. Si el arrendador
// no tenía ninguna —el caso normal cuando sus pantallas entraron por importación
// masiva—, sus contratos nacieron huérfanos y esta alta es la que los reclama.
// El número se devuelve para poder DECIRLO: reatribuir contratos en silencio es
// un cambio de dato fiscal que nadie pidió explícitamente.
export async function crearRazonSocialApi(input: {
  arrendadorId: string
  razonSocial: string
  rfc?: string | null
  regimen?: string | null
}): Promise<{ contratosAdoptados: number }> {
  const r = await fetch(`${API}/razones-sociales/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo crear la razón social')
  await refrescarEstado()
  return { contratosAdoptados: Number(d?.contratosAdoptados ?? 0) }
}

// Solo se mandan los campos presentes: así se puede COMPLETAR uno (el RFC que
// faltaba) sin reescribir los demás.
export async function editarRazonSocialApi(
  id: string,
  input: { razonSocial?: string; rfc?: string | null; regimen?: string | null },
): Promise<void> {
  const r = await fetch(`${API}/razones-sociales/${id}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo actualizar la razón social')
  await refrescarEstado()
}

export async function borrarRazonSocialApi(id: string): Promise<void> {
  const r = await fetch(`${API}/razones-sociales/${id}/`, { method: 'DELETE' })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo eliminar la razón social')
  await refrescarEstado()
}

// ─── Entidades fiscales del OWNER ───────────────────────────────────────────
// OJO con el vecino de arriba: `razones-sociales` es la razón social del
// ARRENDADOR —quien me COBRA la renta— y `entidades` es la del OWNER —quien la
// PAGA—. Los nombres se parecen y las tablas no tienen nada que ver. La
// confusión ya vive en el repositorio y por eso el aviso está aquí, pegado a
// las dos familias de funciones.

export interface BorradorEntidadApi {
  razonSocial: string
  rfc?: string | null
  regimen?: string | null
  cpFiscal?: string | null
  serieFolios?: string | null
  roles?: string[]
  // Reactivar una dada de baja. Solo lo usa el PATCH; en el alta no tiene
  // sentido porque una entidad nace activa.
  activo?: boolean
}

export async function crearEntidadApi(input: BorradorEntidadApi): Promise<void> {
  const r = await fetch(`${API}/entidades/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo crear la razón social')
  await refrescarEstado()
}

// Solo viajan los campos presentes: así se COMPLETA el RFC que faltaba sin
// reescribir lo demás. Los roles son la excepción y se reemplazan en bloque —
// lo decidió el módulo el 17/09 (`editarEntidad`), porque un parche por rol
// obligaría a mandar «quita éste, pon aquél» y el formulario no piensa así.
export async function editarEntidadApi(id: string, input: BorradorEntidadApi): Promise<void> {
  const r = await fetch(`${API}/entidades/${id}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo actualizar la razón social')
  await refrescarEstado()
}

// Baja LÓGICA: el DELETE pone `activo = false`. No es un atajo — la entidad
// aparece en contratos y comprobantes ya emitidos, y un borrado de verdad NO
// fallaría (las FK son `on delete set null`): dejaría esos documentos sin razón
// social en silencio, que es peor que un error.
export async function desactivarEntidadApi(id: string): Promise<void> {
  const r = await fetch(`${API}/entidades/${id}/`, { method: 'DELETE' })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error ?? 'No se pudo dar de baja la razón social')
  await refrescarEstado()
}

// ─── CAMBIO-ARTE (01/12) · recordatorios de cambio de arte e historial ───────
export type CambioArteApi = import('@/lib/server/cambios-arte-repo').CambioArte
export type HistorialCreativoApi = import('@/lib/server/cambios-arte-repo').HistorialCreativo

export async function cambiosArteApi(campanaId: string): Promise<{ cambios: CambioArteApi[]; historial: HistorialCreativoApi[] }> {
  return jsonO(await fetch(`${API}/campanas/${campanaId}/cambios-arte/`), 'No se pudieron leer los cambios de arte')
}

export async function crearCambioArteApi(campanaId: string, input: { fecha: string; nota?: string | null }): Promise<CambioArteApi> {
  return jsonO(
    await fetch(`${API}/campanas/${campanaId}/cambios-arte/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
    'No se pudo programar el cambio de arte',
  )
}

export async function marcarCambioArteApi(campanaId: string, cambioId: string, hecho: boolean): Promise<CambioArteApi> {
  return jsonO(
    await fetch(`${API}/campanas/${campanaId}/cambios-arte/${cambioId}/`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hecho }),
    }),
    'No se pudo guardar el cambio de arte',
  )
}

export async function borrarCambioArteApi(campanaId: string, cambioId: string): Promise<void> {
  await jsonO(await fetch(`${API}/campanas/${campanaId}/cambios-arte/${cambioId}/`, { method: 'DELETE' }), 'No se pudo quitar el cambio de arte')
}

// ─── Cambio de creativo programado (07/12) ───────────────────────────────────
export type CambioProgramadoApi = import('@/lib/server/cambios-programados-repo').CambioProgramadoFila

export async function cambiosProgramadosApi(campanaId: string): Promise<CambioProgramadoApi[]> {
  return jsonO(await fetch(`${API}/campanas/${campanaId}/cambios-programados/`), 'No se pudieron leer los cambios programados')
}

export async function programarCambioApi(
  campanaId: string,
  input: { ejecutarEn: string; eliminar: string[]; aprobar: string[] },
): Promise<CambioProgramadoApi> {
  return jsonO(
    await fetch(`${API}/campanas/${campanaId}/cambios-programados/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
    'No se pudo programar el cambio',
  )
}

export async function cancelarCambioProgramadoApi(campanaId: string, cambioId: string): Promise<void> {
  await jsonO(
    await fetch(`${API}/campanas/${campanaId}/cambios-programados/${cambioId}/`, { method: 'DELETE' }),
    'No se pudo cancelar el cambio',
  )
}
