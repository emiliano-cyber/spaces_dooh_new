import { describe, it, expect, vi, beforeEach } from 'vitest'

// ============================================================================
//  VALLAS · LA ESQUINA (dueño, 20/11) · lo que el controller deja pasar al
//  repo en `dobla`: solo 'izquierda', 'derecha' o null (no dobla). Cualquier
//  otra cosa es un 400 ANTES de tocar la base, para que el CHECK
//  `vallas_dobla_ck` no tenga que dar un 500.
// ============================================================================

const { creada, editada, ordenada } = vi.hoisted(() => ({ creada: vi.fn(), editada: vi.fn(), ordenada: vi.fn() }))

// SITIO-EXCEPCIONES (26/11) · sin excepciones: las reglas de siempre.
vi.mock('./sitio-excepciones-repo', () => ({ sitiosConExcepcion: async () => new Set() }))

vi.mock('./vallas-repo', () => ({
  crearValla: creada,
  actualizarValla: editada,
  borrarValla: vi.fn(),
  crearGrupo: vi.fn(),
  actualizarGrupo: vi.fn(),
  borrarGrupo: vi.fn(),
  crearCategoria: vi.fn(),
  actualizarCategoria: vi.fn(),
  contextoParaVerificar: vi.fn(),
  ocupacionDeVallas: vi.fn(),
  guardarOrdenDeFila: ordenada,
  VallaError: class extends Error {},
  VALLA_NO_ENCONTRADA: 'Valla no encontrada',
  GRUPO_NO_ENCONTRADO: 'Grupo de vallas no encontrado',
  CATEGORIA_NO_ENCONTRADA: 'Categoría de competencia no encontrada',
}))

const { crearVallaCtrl, actualizarVallaCtrl, ordenVallasCtrl } = await import('./vallas-controller')

const SITIO = '7f1c2a54-3b1e-4c8e-9a51-1b2c3d4e5f60'
const BASE = { sitioId: SITIO, numero: 'V-001', ancho: 6, alto: 3 }

beforeEach(() => {
  creada.mockReset().mockImplementation(async (d: unknown) => ({ id: 'x', ...(d as object) }))
  editada.mockReset().mockImplementation(async (_id: string, d: unknown) => ({ id: 'x', ...(d as object) }))
})

describe('dobla en el alta y la edición de una valla', () => {
  it.each(['izquierda', 'derecha', null] as const)('acepta %s y lo pasa al repo', async (dobla) => {
    await crearVallaCtrl({ ...BASE, dobla })
    expect(creada.mock.calls[0][0].dobla).toBe(dobla)
    await actualizarVallaCtrl('x', { dobla })
    expect(editada.mock.calls[0][1].dobla).toBe(dobla)
  })

  it('sin `dobla` en el cuerpo no se toca (undefined): editar otra cosa no borra la esquina', async () => {
    await actualizarVallaCtrl('x', { notas: 'n' })
    expect(editada.mock.calls[0][1]).not.toHaveProperty('dobla')
  })

  it.each(['arriba', 'Derecha', '', 1, true])('rechaza %j con 400 sin llegar al repo', async (dobla) => {
    await expect(crearVallaCtrl({ ...BASE, dobla })).rejects.toMatchObject({ status: 400 })
    await expect(actualizarVallaCtrl('x', { dobla })).rejects.toMatchObject({ status: 400 })
    expect(creada).not.toHaveBeenCalled()
    expect(editada).not.toHaveBeenCalled()
  })
})

// ============================================================================
//  MOVER DESDE EL PLANO (dueño, 24/11). El controller solo deja pasar una lista
//  de uuids; que sea la fila entera y con los grupos juntos lo revisa el repo
//  contra la base (`problemaDeOrden`, con su propia prueba).
// ============================================================================
describe('ordenVallasCtrl', () => {
  beforeEach(() => ordenada.mockReset().mockResolvedValue(undefined))

  it('una lista de uuids pasa al repo tal cual, en ese orden', async () => {
    const ids = [SITIO, '11111111-2222-4333-8444-555555555555']
    await expect(ordenVallasCtrl({ vallaIds: ids })).resolves.toEqual({ ok: true })
    expect(ordenada).toHaveBeenCalledWith(ids)
  })

  it.each([
    ['sin lista', {}],
    ['lista vacía', { vallaIds: [] }],
    ['algo que no es uuid', { vallaIds: ['V-001'] }],
    ['un campo de más', { vallaIds: [SITIO], sitioId: SITIO }],
  ])('%s → 400 sin tocar la base', async (_n, body) => {
    await expect(ordenVallasCtrl(body)).rejects.toMatchObject({ status: 400 })
    expect(ordenada).not.toHaveBeenCalled()
  })
})

// ============================================================================
//  SILENCIO Y TARIFA (dueño, 26/11). La tarifa es de lista y mensual: cero
//  vale (cortesía), negativa o no numérica es 400 ANTES de tocar la base;
//  null la quita. Sin el campo en el cuerpo no se toca.
// ============================================================================
describe('silencio y tarifa de una valla', () => {
  it('pasan al repo tal cual: silencio, tarifa con centavos y cero', async () => {
    await crearVallaCtrl({ ...BASE, silencio: true })
    expect(creada.mock.calls[0][0].silencio).toBe(true)
    await crearVallaCtrl({ ...BASE, tarifaMensual: 12500.5 })
    expect(creada.mock.calls[1][0].tarifaMensual).toBe(12500.5)
    await actualizarVallaCtrl('x', { tarifaMensual: 0 })
    expect(editada.mock.calls[0][1].tarifaMensual).toBe(0)
    await actualizarVallaCtrl('x', { tarifaMensual: null })
    expect(editada.mock.calls[1][1].tarifaMensual).toBeNull()
  })

  it('sin tarifa en el cuerpo no se toca: editar la medida no borra el precio', async () => {
    await actualizarVallaCtrl('x', { ancho: 4 })
    expect(editada.mock.calls[0][1]).not.toHaveProperty('tarifaMensual')
  })

  it.each([-1, 'mucho', 1e13])('NEGATIVO · tarifa %j es 400 sin llegar al repo', async (tarifaMensual) => {
    await expect(crearVallaCtrl({ ...BASE, tarifaMensual })).rejects.toMatchObject({ status: 400 })
    await expect(actualizarVallaCtrl('x', { tarifaMensual })).rejects.toMatchObject({ status: 400 })
    expect(creada).not.toHaveBeenCalled()
    expect(editada).not.toHaveBeenCalled()
  })

  it('NEGATIVO · silencio que no es sí/no es 400', async () => {
    await expect(crearVallaCtrl({ ...BASE, silencio: 'si' })).rejects.toMatchObject({ status: 400 })
  })
})
