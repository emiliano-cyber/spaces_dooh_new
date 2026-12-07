import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { CambioProgramadoFila } from './cambios-programados-repo'

// ============================================================================
//  07/12 · el cambio de creativo programado, a la hora. Se prueba que corra
//  los MISMOS pasos que «Actualizar campaña» (eliminar → aprobar → publicar),
//  dentro de la empresa del cambio y a nombre de quien lo programó, y sobre
//  todo lo que NO debe hacer: correr dos veces, correr tarde, correr a nombre
//  de alguien que ya no puede aprobar, o quitar el viejo sin el nuevo.
// ============================================================================

const AHORA = new Date('2026-12-08T15:00:00Z')

const cambio = (p: Partial<CambioProgramadoFila> = {}): CambioProgramadoFila => ({
  id: 'cp-1',
  campanaId: 'cam-1',
  ejecutarEn: '2026-12-08T15:00:00Z',
  estado: 'PENDIENTE',
  intentos: 0,
  eliminar: ['viejo'],
  aprobar: ['nuevo'],
  creadoPor: 'u-admin',
  creadoPorNombre: 'Ana Admin',
  creadoEn: '2026-12-07T18:00:00Z',
  terminadoEn: null,
  resultado: null,
  ...p,
})

// Lo que se ve desde dentro de cada paso: ¿en qué empresa y a nombre de quién?
const vistos: { paso: string; tenant?: string; autor?: unknown }[] = []
const { contextoFondo } = await import('./contexto-fondo')
const anotar = (paso: string) => {
  const f = contextoFondo()
  vistos.push({ paso, tenant: f?.tenant, autor: f?.autor })
}

let pendientes: CambioProgramadoFila[] = []
let vigentes = new Set(['viejo', 'nuevo'])
let persona: { id: string; nombre: string; email: string; rol: string; activo: boolean } | null
const cerrados: { id: string; estado: string; resultado: string }[] = []
const reclamar = vi.fn(async () => true)
vi.mock('./cambios-programados-repo', () => ({
  pendientesVencidos: vi.fn(async () => pendientes),
  reclamarIntento: (...a: unknown[]) => reclamar(...(a as [])),
  cerrarCambio: vi.fn(async (id: string, estado: string, resultado: string) => {
    cerrados.push({ id, estado, resultado })
  }),
  creativosVigentes: vi.fn(async () => vigentes),
  personaHoy: vi.fn(async () => persona),
  correosDeDuenos: vi.fn(async () => [
    { email: 'duena@x.mx', nombre: 'Dueña' },
    { email: 'ana@x.mx', nombre: 'Ana Admin' },
  ]),
  campanaParaProgramar: vi.fn(async () => ({ id: 'cam-1', nombre: 'Danone Navidad' })),
}))

let publicacion: unknown = [{ ok: true }]
vi.mock('./creativos-acciones', () => ({
  eliminarCreativoComo: vi.fn(async (_u: unknown, id: string) => (anotar(`eliminar:${id}`), { id })),
  validarCreativoComo: vi.fn(async (_u: unknown, id: string) => (anotar(`aprobar:${id}`), { id })),
  republicarCampanaComo: vi.fn(async () => (anotar('publicar'), { doohmain: publicacion })),
}))

const notificaciones: { titulo: string; nivel?: string }[] = []
vi.mock('./notificaciones-repo', () => ({
  notificar: vi.fn(async (n: { titulo: string; nivel?: string }) => {
    notificaciones.push(n)
  }),
}))
const correos: string[][] = []
vi.mock('./avisos-canales', () => ({
  DEPENDENCIAS_SIN_SESION: { destinatarios: vi.fn(), identidad: vi.fn(async () => null), base: '' },
  avisarPorCanales: vi.fn(async (_t: string, _a: unknown, deps: { destinatarios: () => Promise<{ email: string }[]> }) => {
    correos.push((await deps.destinatarios()).map((d) => d.email))
    return { correo: 0, enviando: Promise.resolve() }
  }),
}))
// Ana ya recibe por correo los avisos de campañas: no se le manda dos veces.
vi.mock('./avisos-repo', () => ({
  destinatariosDeAviso: vi.fn(async () => [{ email: 'ana@x.mx', nombre: 'Ana Admin', telefono: null }]),
}))
const acciones: string[] = []
vi.mock('./acciones-repo', () => ({
  registrarAccion: vi.fn(async (_u: unknown, accion: string) => {
    acciones.push(accion)
  }),
}))
let empresas = [{ id: 't-1' }]
vi.mock('./db', () => ({ qRaw: vi.fn(async () => empresas) }))

const { ejecutarCambiosDeEmpresa, correrCambiosProgramados } = await import('./cambios-programados')

beforeEach(() => {
  vistos.length = 0
  cerrados.length = 0
  notificaciones.length = 0
  correos.length = 0
  acciones.length = 0
  pendientes = [cambio()]
  vigentes = new Set(['viejo', 'nuevo'])
  persona = { id: 'u-admin', nombre: 'Ana Admin', email: 'ana@x.mx', rol: 'ADMINISTRADOR', activo: true }
  publicacion = [{ ok: true }]
  reclamar.mockReset().mockResolvedValue(true)
  empresas = [{ id: 't-1' }]
})

describe('a la hora', () => {
  it('corre eliminar → aprobar → publicar, en SU empresa y a nombre de quien lo programó', async () => {
    await ejecutarCambiosDeEmpresa('t-1', AHORA)
    expect(vistos.map((v) => v.paso)).toEqual(['eliminar:viejo', 'aprobar:nuevo', 'publicar'])
    for (const v of vistos) {
      expect(v.tenant).toBe('t-1')
      expect(v.autor).toEqual({ id: 'u-admin', nombre: 'Ana Admin' })
    }
    expect(cerrados).toEqual([expect.objectContaining({ id: 'cp-1', estado: 'HECHO' })])
    expect(acciones.some((a) => a.includes('programado'))).toBe(true)
  })

  it('si otro ya lo tomó (o se canceló), no corre nada', async () => {
    reclamar.mockResolvedValue(false)
    await ejecutarCambiosDeEmpresa('t-1', AHORA)
    expect(vistos).toEqual([])
    expect(cerrados).toEqual([])
  })

  it('con la integración apagada (publicar sin DOOHmain) también queda HECHO', async () => {
    publicacion = undefined
    await ejecutarCambiosDeEmpresa('t-1', AHORA)
    expect(cerrados[0]?.estado).toBe('HECHO')
  })
})

describe('lo que NO debe hacer', () => {
  it('más de 1 h tarde: DESCARTADO sin tocar nada, y avisa a quien lo programó y a los Dueños', async () => {
    pendientes = [cambio({ ejecutarEn: '2026-12-08T13:30:00Z' })]
    await ejecutarCambiosDeEmpresa('t-1', AHORA)
    expect(vistos).toEqual([])
    expect(reclamar).not.toHaveBeenCalled()
    expect(cerrados).toEqual([expect.objectContaining({ estado: 'DESCARTADO' })])
    expect(notificaciones).toHaveLength(1)
    // Ana ya lo recibe por su suscripción: solo falta la Dueña.
    expect(correos).toEqual([['duena@x.mx']])
  })

  it('quien lo programó ya no es Dueño ni Administrador: FALLIDO, sin tocar nada', async () => {
    persona = { ...persona!, rol: 'COMERCIAL' }
    await ejecutarCambiosDeEmpresa('t-1', AHORA)
    expect(vistos).toEqual([])
    expect(cerrados[0]?.estado).toBe('FALLIDO')
    expect(notificaciones).toHaveLength(1)
  })

  it('quien lo programó se dio de baja: FALLIDO, sin tocar nada', async () => {
    persona = { ...persona!, activo: false }
    await ejecutarCambiosDeEmpresa('t-1', AHORA)
    expect(vistos).toEqual([])
    expect(cerrados[0]?.estado).toBe('FALLIDO')
  })

  it('el creativo nuevo ya no existe: NO se quita el viejo (la pantalla no se queda vacía)', async () => {
    vigentes = new Set(['viejo'])
    await ejecutarCambiosDeEmpresa('t-1', AHORA)
    expect(vistos).toEqual([])
    expect(cerrados[0]?.estado).toBe('FALLIDO')
  })

  it('DOOHmain falla: sigue PENDIENTE para el siguiente intento, sin avisar todavía', async () => {
    publicacion = [{ ok: true }, { ok: false, error: 'timeout' }]
    await ejecutarCambiosDeEmpresa('t-1', AHORA)
    expect(cerrados[0]?.estado).toBe('PENDIENTE')
    expect(notificaciones).toEqual([])
  })

  it('al agotar los intentos: FALLIDO, y avisa', async () => {
    pendientes = [cambio({ intentos: 2 })]
    publicacion = { error: 'DOOHmain no contesta' }
    await ejecutarCambiosDeEmpresa('t-1', AHORA)
    expect(cerrados[0]?.estado).toBe('FALLIDO')
    expect(notificaciones).toHaveLength(1)
    expect(correos).toEqual([['duena@x.mx']])
  })
})

describe('correrCambiosProgramados', () => {
  it('pasa por cada empresa, y una que falla no frena a las demás', async () => {
    empresas = [{ id: 't-roto' }, { id: 't-2' }]
    reclamar.mockImplementationOnce(async () => {
      throw new Error('se cayó')
    })
    await correrCambiosProgramados(AHORA)
    expect(vistos.map((v) => v.tenant)).toEqual(['t-2', 't-2', 't-2'])
  })
})
