import { describe, it, expect, vi, beforeEach } from 'vitest'

// ============================================================================
//  07/12 · una campaña terminó en SPACE OS y su arte se siguió proyectando:
//  DOOHmain no apaga nada al pasar el `end_date` y SPACE OS no le avisaba.
//  Aquí se prueba lo que de verdad le llega al SDK (subproceso simulado) y lo
//  que se lee y escribe en la base (simulada), igual que en
//  `doohmain.estado.test.ts`.
// ============================================================================

process.env.DOOHMAIN_PUBLISH_ENABLED = '1'

const llamadas: string[][] = []
let campanasRemotas: Record<string, unknown> = {}
vi.mock('node:child_process', () => ({
  execFile: (_py: string, args: string[], _o: unknown, cb: (e: unknown, r: unknown) => void) => {
    llamadas.push(args)
    const salida = args[2] === 'campanas' ? { ok: true, payload: { campaigns: campanasRemotas } } : { ok: true }
    cb(null, { stdout: JSON.stringify(salida) })
  },
}))

const consultas: { sql: string; params: unknown[] }[] = []
let filas: unknown[] = []
vi.mock('./db', () => ({
  q: vi.fn(async () => []),
  q1: vi.fn(async () => null),
  qConTenant: vi.fn(async (_t: string, sql: string, params: unknown[]) => {
    consultas.push({ sql, params })
    return /^\s*select/i.test(sql) ? filas : []
  }),
}))
vi.mock('./tenant', () => ({ tenantActual: vi.fn(async () => 't-1') }))

const { pausarTerminadasEnDoohmain, sincronizarExtensionEnDoohmain } = await import('./doohmain-terminadas')

const HOY = '2026-12-07'
const activa = (fin: string) => ({ status: 'active', deleted: '0', start_date: '2026-11-01', end_date: fin })
const pausada = (fin: string) => ({ status: 'pause', deleted: '0', start_date: '2026-11-01', end_date: fin })

beforeEach(() => {
  llamadas.length = 0
  consultas.length = 0
  filas = []
  campanasRemotas = {}
  process.env.DOOHMAIN_PUBLISH_ENABLED = '1'
})

describe('pausarTerminadasEnDoohmain', () => {
  it('pausa en DOOHmain el creativo de una campaña que ya terminó y sigue active allá', async () => {
    filas = [{ creativo_id: 'cr-1', auth: 'A', fecha_fin: '2026-12-06', campana: 'Danone dic', creativo: 'Arte 1' }]
    campanasRemotas = { A: activa('2026-12-06') }
    const r = await pausarTerminadasEnDoohmain({ tenant: 't-1', hoy: HOY, forzar: true })
    expect(r).toEqual({ revisados: 1, pausados: 1 })
    expect(llamadas).toContainEqual(['-m', 'doohmain_sdk', 'estado', '--version', 'cr-1', '--status', 'pause'])
  })

  it('pide a la base solo lo de SU empresa y lo terminado ANTES de hoy (México)', async () => {
    await pausarTerminadasEnDoohmain({ tenant: 't-1', hoy: HOY, forzar: true })
    const sel = consultas.find((c) => /^\s*select/i.test(c.sql))!
    expect(sel.sql).toMatch(/doohmain_remote_campaigns/)
    expect(sel.sql).toMatch(/fecha_fin\s*<\s*\$2/)
    expect(sel.sql).toMatch(/tenant_id\s*=\s*\$1/)
    expect(sel.params).toEqual(['t-1', HOY])
  })

  it('deja rastro en la bitácora de lo que pausó, a nombre del Sistema', async () => {
    filas = [{ creativo_id: 'cr-1', auth: 'A', fecha_fin: '2026-12-06', campana: 'Danone dic', creativo: 'Arte 1' }]
    campanasRemotas = { A: activa('2026-12-06') }
    await pausarTerminadasEnDoohmain({ tenant: 't-1', hoy: HOY, forzar: true })
    const ins = consultas.find((c) => /insert into acciones/i.test(c.sql))
    expect(ins).toBeDefined()
    expect(JSON.stringify(ins!.params)).toContain('Danone dic · Arte 1')
  })

  it('no toca lo que ya está en pausa: ni llamada de estado ni bitácora', async () => {
    filas = [{ creativo_id: 'cr-1', auth: 'A', fecha_fin: '2026-12-06', campana: 'C', creativo: 'X' }]
    campanasRemotas = { A: pausada('2026-12-06') }
    const r = await pausarTerminadasEnDoohmain({ tenant: 't-1', hoy: HOY, forzar: true })
    expect(r).toEqual({ revisados: 1, pausados: 0 })
    expect(llamadas.some((a) => a[2] === 'estado')).toBe(false)
    expect(consultas.some((c) => /insert into acciones/i.test(c.sql))).toBe(false)
  })

  it('sin nada terminado no pregunta a DOOHmain', async () => {
    const r = await pausarTerminadasEnDoohmain({ tenant: 't-1', hoy: HOY, forzar: true })
    expect(r).toEqual({ revisados: 0, pausados: 0 })
    expect(llamadas).toEqual([])
  })

  it('con la integración apagada no hace nada', async () => {
    process.env.DOOHMAIN_PUBLISH_ENABLED = '0'
    filas = [{ creativo_id: 'cr-1', auth: 'A', fecha_fin: '2026-12-06', campana: 'C', creativo: 'X' }]
    expect(await pausarTerminadasEnDoohmain({ tenant: 't-1', hoy: HOY, forzar: true })).toBeNull()
    expect(llamadas).toEqual([])
  })

  it('sin forzar respeta el respiro: la segunda carga seguida no vuelve a preguntar', async () => {
    filas = [{ creativo_id: 'cr-1', auth: 'A', fecha_fin: '2026-12-06', campana: 'C', creativo: 'X' }]
    campanasRemotas = { A: activa('2026-12-06') }
    await pausarTerminadasEnDoohmain({ tenant: 't-respiro', hoy: HOY })
    const n = llamadas.length
    expect(await pausarTerminadasEnDoohmain({ tenant: 't-respiro', hoy: HOY })).toBeNull()
    expect(llamadas.length).toBe(n)
  })
})

describe('sincronizarExtensionEnDoohmain', () => {
  it('manda la fecha nueva y reanuda lo que se pausó al terminar', async () => {
    filas = [{ creativo_id: 'cr-1', auth: 'A' }]
    campanasRemotas = { A: pausada('2026-12-01') }
    await sincronizarExtensionEnDoohmain('camp-1', '2026-12-31', { tenant: 't-1', hoy: HOY })
    expect(llamadas).toContainEqual([
      '-m', 'doohmain_sdk', 'update-campaign', '--auth', 'A',
      '--field', 'end_date=2026-12-31', '--field', 'status=active',
    ])
  })

  it('vigente y al aire: solo la fecha', async () => {
    filas = [{ creativo_id: 'cr-1', auth: 'A' }]
    campanasRemotas = { A: activa('2026-12-10') }
    await sincronizarExtensionEnDoohmain('camp-1', '2026-12-31', { tenant: 't-1', hoy: HOY })
    expect(llamadas).toContainEqual(['-m', 'doohmain_sdk', 'update-campaign', '--auth', 'A', '--field', 'end_date=2026-12-31'])
  })

  it('lee solo los creativos publicados de ESA campaña y de SU empresa', async () => {
    await sincronizarExtensionEnDoohmain('camp-1', '2026-12-31', { tenant: 't-1', hoy: HOY })
    const sel = consultas.find((c) => /^\s*select/i.test(c.sql))!
    expect(sel.params).toEqual(['camp-1', 't-1'])
    expect(sel.sql).toMatch(/campana_id\s*=\s*\$1/)
    expect(sel.sql).toMatch(/tenant_id\s*=\s*\$2/)
  })
})
