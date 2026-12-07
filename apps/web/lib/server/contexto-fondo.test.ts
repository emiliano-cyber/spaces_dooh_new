import { describe, it, expect, vi, beforeEach } from 'vitest'

// ============================================================================
//  07/12 · R2, aprobado por el dueño. El cambio de creativo programado corre
//  SIN petición (el barrido del proceso). `q()` saca la empresa de
//  `tenantActual()`, que la lee de la sesión: sin sesión daría cero filas sin
//  error. `conEmpresa` le da a ese trabajo una empresa y un autor explícitos,
//  y `tenantActual`/`autorActual` los miran ANTES que la sesión.
//
//  Lo que se defiende aquí, sobre todo, son los NEGATIVOS: fuera de
//  `conEmpresa` todo sigue saliendo de la sesión, y el contexto no se escapa a
//  lo que corre después ni a lo que corre en paralelo.
// ============================================================================

const usuarioActual = vi.fn(async () => ({ id: 'u-sesion', nombre: 'De sesión', tenantId: 't-sesion', rol: 'VENDEDOR' }))
vi.mock('./auth', () => ({ usuarioActual }))
vi.mock('./db', () => ({ qRaw: vi.fn(async () => []), qRaw1: vi.fn(async () => null) }))
vi.mock('./moneda-instancia', () => ({ monedaDeLaInstancia: vi.fn(async () => 'MXN') }))
// `cache` de React solo existe en el build de servidor: aquí, sin memoizar.
vi.mock('react', async (o) => ({ ...(await o<typeof import('react')>()), cache: <T,>(fn: T) => fn }))
vi.mock('next/headers', () => ({ cookies: () => ({ get: () => undefined }) }))

const { tenantActual, autorActual } = await import('./tenant')
const { conEmpresa, contextoFondo } = await import('./contexto-fondo')

beforeEach(() => usuarioActual.mockClear())

describe('conEmpresa', () => {
  it('dentro, la empresa y el autor son los del contexto, sin mirar la sesión', async () => {
    await conEmpresa({ tenant: 't-fondo', autor: { id: 'u-prog', nombre: 'Quien programó' } }, async () => {
      expect(await tenantActual()).toBe('t-fondo')
      expect(await autorActual()).toEqual({ id: 'u-prog', nombre: 'Quien programó' })
    })
    expect(usuarioActual).not.toHaveBeenCalled()
  })

  it('sin autor, el autor es null (queda como Sistema), pero la empresa sí', async () => {
    await conEmpresa({ tenant: 't-fondo', autor: null }, async () => {
      expect(await tenantActual()).toBe('t-fondo')
      expect(await autorActual()).toBeNull()
    })
  })

  it('fuera, todo sale de la sesión como siempre', async () => {
    expect(contextoFondo()).toBeNull()
    expect(await tenantActual()).toBe('t-sesion')
    expect(await autorActual()).toEqual({ id: 'u-sesion', nombre: 'De sesión' })
  })

  it('no se escapa: al terminar, lo siguiente vuelve a la sesión', async () => {
    await conEmpresa({ tenant: 't-fondo', autor: null }, async () => undefined)
    expect(await tenantActual()).toBe('t-sesion')
  })

  it('dos empresas en paralelo no se mezclan', async () => {
    const leer = (t: string) =>
      conEmpresa({ tenant: t, autor: null }, async () => {
        await new Promise((r) => setTimeout(r, 5))
        return tenantActual()
      })
    expect(await Promise.all([leer('t-a'), leer('t-b')])).toEqual(['t-a', 't-b'])
  })

  it('una empresa vacía no vale: no se corre nada', async () => {
    const fn = vi.fn(async () => 1)
    await expect(conEmpresa({ tenant: '', autor: null }, fn)).rejects.toThrow()
    expect(fn).not.toHaveBeenCalled()
  })
})
