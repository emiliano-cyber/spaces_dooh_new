import { describe, it, expect, vi, beforeEach } from 'vitest'

// ============================================================================
//  07/12 · programar un cambio de creativo: lo que se rechaza AHORA para que a
//  la hora no haya sorpresas. Repo simulado; las reglas son las del controlador.
// ============================================================================

const AHORA = new Date('2026-12-07T18:00:00Z') // 12:00 en México
const MANANA_9 = '2026-12-08T15:00:00Z'

let campana: Record<string, unknown> | null
let estatus: Map<string, string>
const creados: unknown[] = []
vi.mock('./cambios-programados-repo', () => ({
  campanaParaProgramar: vi.fn(async () => campana),
  estatusDeCreativos: vi.fn(async () => estatus),
  crearCambioProgramado: vi.fn(async (d: unknown) => (creados.push(d), { id: 'cp-1' })),
  listarCambiosDeCampana: vi.fn(async () => []),
  cancelarCambioProgramado: vi.fn(async () => null),
}))
vi.mock('@/lib/propuesta-vigencia', () => ({ zonaDelNegocio: () => 'America/Mexico_City' }))

const { programarCambioCtrl, cancelarCambioCtrl, exigirQuienPrograma } = await import('./cambios-programados-controller')

const V = '11111111-1111-4111-8111-111111111111' // viejo, VALIDADA
const N = '22222222-2222-4222-8222-222222222222' // nuevo, PENDIENTE
const OTRO = '33333333-3333-4333-8333-333333333333'
const QUIEN = { id: 'u-1', nombre: 'Ana' }

beforeEach(() => {
  creados.length = 0
  campana = { id: 'cam-1', nombre: 'Danone', validacion: 'APROBADA', tipo: 'DOOH', fechaInicio: '2026-12-01', fechaFin: '2026-12-20' }
  estatus = new Map([
    [V, 'VALIDADA'],
    [N, 'PENDIENTE'],
  ])
})

const programar = (body: unknown) => programarCambioCtrl('cam-1', body, QUIEN, AHORA)

describe('programarCambioCtrl', () => {
  it('mañana a las 9: quita el viejo y aprueba el nuevo, a nombre de quien programa', async () => {
    await programar({ ejecutarEn: MANANA_9, eliminar: [V], aprobar: [N] })
    expect(creados).toEqual([
      expect.objectContaining({ campanaId: 'cam-1', eliminar: [V], aprobar: [N], creadoPor: 'u-1', creadoPorNombre: 'Ana' }),
    ])
  })

  it('campaña ajena o inexistente → 404', async () => {
    campana = null
    await expect(programar({ ejecutarEn: MANANA_9, aprobar: [N] })).rejects.toMatchObject({ status: 404 })
  })

  it('publicación sin aprobar → 409', async () => {
    campana!.validacion = 'PENDIENTE'
    await expect(programar({ ejecutarEn: MANANA_9, aprobar: [N] })).rejects.toMatchObject({ status: 409 })
  })

  it('campaña impresa → 409', async () => {
    campana!.tipo = 'OOH'
    await expect(programar({ ejecutarEn: MANANA_9, aprobar: [N] })).rejects.toMatchObject({ status: 409 })
  })

  it('hora pasada, demasiado pronto o fuera de la campaña → 400', async () => {
    for (const h of ['2026-12-07T17:00:00Z', '2026-12-07T18:05:00Z', '2026-12-21T15:00:00Z']) {
      await expect(programar({ ejecutarEn: h, aprobar: [N] })).rejects.toMatchObject({ status: 400 })
    }
    expect(creados).toEqual([])
  })

  it('un creativo de otra campaña (o de otra empresa) → 400', async () => {
    await expect(programar({ ejecutarEn: MANANA_9, eliminar: [OTRO], aprobar: [N] })).rejects.toMatchObject({
      status: 400,
    })
  })

  it('aprobar a la hora uno que ya está aprobado → 400 (saldría antes de hora)', async () => {
    await expect(programar({ ejecutarEn: MANANA_9, aprobar: [V] })).rejects.toMatchObject({ status: 400 })
  })

  it('quitar el único aprobado sin aprobar otro → 400 (pantalla vacía)', async () => {
    await expect(programar({ ejecutarEn: MANANA_9, eliminar: [V] })).rejects.toMatchObject({ status: 400 })
  })

  it('sin nada que cambiar → 400', async () => {
    await expect(programar({ ejecutarEn: MANANA_9 })).rejects.toMatchObject({ status: 400 })
  })
})

// 07/12, visto en el navegador: la bitácora decía «Programó un cambio de
// creativo 9364a668-…» porque la ruta solo tenía el id. El controlador ya leyó
// la campaña: devuelve su nombre para que la ruta lo apunte.
describe('el nombre de la campaña, para la bitácora', () => {
  it('al programar', async () => {
    const r = await programar({ ejecutarEn: MANANA_9, eliminar: [V], aprobar: [N] })
    expect(r).toMatchObject({ id: 'cp-1', campanaNombre: 'Danone' })
  })
})

describe('cancelarCambioCtrl', () => {
  it('un id que no es uuid → 404 sin consultar', async () => {
    await expect(cancelarCambioCtrl('cam-1', 'no-uuid', 'Ana')).rejects.toMatchObject({ status: 404 })
  })
  it('campaña ajena o inexistente → 404, sin tocar nada', async () => {
    campana = null
    await expect(cancelarCambioCtrl('cam-1', N, 'Ana')).rejects.toMatchObject({ status: 404 })
  })
  it('ya no estaba pendiente → 409', async () => {
    await expect(cancelarCambioCtrl('cam-1', N, 'Ana')).rejects.toMatchObject({ status: 409 })
  })
})

describe('exigirQuienPrograma (decisión del dueño, 07/12)', () => {
  it('Dueño y Administrador sí', () => {
    expect(() => exigirQuienPrograma('DUENO')).not.toThrow()
    expect(() => exigirQuienPrograma('ADMINISTRADOR')).not.toThrow()
  })
  it('el vendedor y los demás → 403', () => {
    for (const rol of ['COMERCIAL', 'VENDEDOR', 'OPERACIONES', null]) {
      expect(() => exigirQuienPrograma(rol)).toThrow(expect.objectContaining({ status: 403 }))
    }
  })
})
