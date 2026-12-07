import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ============================================================================
//  07/12 · la pausa al terminar solo corría al cargar el shell. Un fin de
//  semana sin nadie entrando, una campaña que terminó el viernes se seguía
//  proyectando hasta el lunes. El barrido periódico corre dentro del proceso
//  del servidor, para todas las empresas de la instancia.
// ============================================================================

const tenants: { id: string }[] = [{ id: 't-1' }, { id: 't-2' }]
const qRaw = vi.fn(async () => tenants)
vi.mock('./db', () => ({ qRaw }))

const pausar = vi.fn(async (_o: { tenant?: string }) => ({ revisados: 1, pausados: 1 }))
vi.mock('./doohmain-terminadas', () => ({ pausarTerminadasEnDoohmain: pausar }))

const correrCambios = vi.fn(async () => undefined)
vi.mock('./cambios-programados', () => ({ correrCambiosProgramados: correrCambios }))

const { barrerTerminadasEnTodas, iniciarBarridoDoohmain, CADA_MS, PRIMERA_MS, CAMBIOS_CADA_MS } = await import(
  './barrido-doohmain'
)

beforeEach(() => {
  qRaw.mockClear()
  pausar.mockClear()
  correrCambios.mockReset().mockResolvedValue(undefined)
  process.env.DOOHMAIN_PUBLISH_ENABLED = '1'
})

describe('barrerTerminadasEnTodas', () => {
  it('pasa por CADA empresa, con su tenant explícito', async () => {
    const n = await barrerTerminadasEnTodas()
    expect(pausar.mock.calls.map((c) => c[0])).toEqual([{ tenant: 't-1' }, { tenant: 't-2' }])
    expect(n).toBe(2)
  })

  it('con la integración apagada no toca ni la base', async () => {
    process.env.DOOHMAIN_PUBLISH_ENABLED = '0'
    expect(await barrerTerminadasEnTodas()).toBe(0)
    expect(qRaw).not.toHaveBeenCalled()
    expect(pausar).not.toHaveBeenCalled()
  })

  it('si una empresa falla, sigue con las demás y no lanza', async () => {
    pausar.mockRejectedValueOnce(new Error('se cayó'))
    expect(await barrerTerminadasEnTodas()).toBe(1)
    expect(pausar).toHaveBeenCalledTimes(2)
  })

  it('si no puede leer las empresas, no lanza', async () => {
    qRaw.mockRejectedValueOnce(new Error('sin base'))
    expect(await barrerTerminadasEnTodas()).toBe(0)
  })
})

describe('iniciarBarridoDoohmain', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('corre al minuto de arrancar y luego cada intervalo', async () => {
    const parar = iniciarBarridoDoohmain()
    expect(pausar).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(PRIMERA_MS)
    expect(pausar).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(CADA_MS)
    expect(pausar).toHaveBeenCalledTimes(4)
    parar()
    await vi.advanceTimersByTimeAsync(CADA_MS * 3)
    expect(pausar).toHaveBeenCalledTimes(4)
  })

  it('arrancarlo dos veces no duplica el barrido', async () => {
    const parar = iniciarBarridoDoohmain()
    iniciarBarridoDoohmain()
    await vi.advanceTimersByTimeAsync(PRIMERA_MS)
    expect(pausar).toHaveBeenCalledTimes(2)
    parar()
  })

  it('el intervalo deja holgura sobre el respiro de 15 min de cada empresa', () => {
    expect(CADA_MS).toBeGreaterThan(15 * 60_000)
  })
})

describe('cambios de creativo programados (07/12)', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('corren cada minuto, desde el primer minuto', async () => {
    const parar = iniciarBarridoDoohmain()
    expect(CAMBIOS_CADA_MS).toBe(60_000)
    await vi.advanceTimersByTimeAsync(CAMBIOS_CADA_MS)
    expect(correrCambios).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(CAMBIOS_CADA_MS * 2)
    expect(correrCambios).toHaveBeenCalledTimes(3)
    parar()
    await vi.advanceTimersByTimeAsync(CAMBIOS_CADA_MS * 3)
    expect(correrCambios).toHaveBeenCalledTimes(3)
  })

  it('también con DOOHmain apagado: el cambio en SPACE OS vale igual', async () => {
    process.env.DOOHMAIN_PUBLISH_ENABLED = '0'
    const parar = iniciarBarridoDoohmain()
    await vi.advanceTimersByTimeAsync(CAMBIOS_CADA_MS)
    expect(correrCambios).toHaveBeenCalledTimes(1)
    parar()
  })

  it('una vuelta lenta no se encima con la siguiente', async () => {
    let soltar: () => void = () => undefined
    correrCambios.mockImplementationOnce(() => new Promise<undefined>((r) => (soltar = () => r(undefined))))
    const parar = iniciarBarridoDoohmain()
    await vi.advanceTimersByTimeAsync(CAMBIOS_CADA_MS * 3)
    expect(correrCambios).toHaveBeenCalledTimes(1)
    soltar()
    await vi.advanceTimersByTimeAsync(CAMBIOS_CADA_MS)
    expect(correrCambios).toHaveBeenCalledTimes(2)
    parar()
  })
})
