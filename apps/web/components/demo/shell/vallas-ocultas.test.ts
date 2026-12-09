import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ProveedorIdioma } from '@/lib/i18n/contexto'
import type { RolDemo } from '@/lib/data/types'

// ============================================================================
//  Vallas y sus planos: ENCENDIDOS por omisión desde el 08/12 (dueño: «fusiona
//  las vallas para que se muestre ya en la siguiente actualización»).
// ----------------------------------------------------------------------------
//  Del 26/11 al 08/12 estuvieron OCULTOS hasta poner `VALLAS=1` («guárdalos de
//  tal forma que aún no sea usable por los usuarios actuales»). Ahora se ven en
//  toda instancia que actualice, y SOLO `VALLAS=0` en su `.env` las apaga: el
//  menú, la página /vallas, «Dibujar plano» en la propuesta y el plano en la
//  liga del cliente.
//
//  FAIL-OPEN como `recuperarActivo()`: una instancia con el `.env` corto (sin
//  la línea) las ve, que es justo lo que se pide para la siguiente versión.
// ============================================================================

const envAntes = process.env.VALLAS
afterEach(() => {
  if (envAntes === undefined) delete process.env.VALLAS
  else process.env.VALLAS = envAntes
})

describe('vallasActivas · encendidas salvo `VALLAS=0`', () => {
  it.each([
    [undefined, true],
    ['', true],
    ['1', true],
    ['true', true],
    ['0', false],
  ])('VALLAS=%s → %s', async (valor, esperado) => {
    if (valor === undefined) delete process.env.VALLAS
    else process.env.VALLAS = valor
    const { vallasActivas } = await import('@/lib/entorno')
    expect(vallasActivas()).toBe(esperado)
  })
})

// ─── El menú REAL ───────────────────────────────────────────────────────────
vi.mock('./SesionContext', () => ({
  useSesionCtx: () => ({ sesion: { usuario: { rol: 'DUENO' as RolDemo } } }),
  usePuede: () => true,
}))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/inicio',
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
})

async function pintarSidebar(funciones?: { vallas: boolean }): Promise<string> {
  const { Sidebar } = await import('./Sidebar')
  const { MenuMovilProvider } = await import('./MenuMovilContext')
  const { FuncionesProvider } = await import('./FuncionesContext')
  const menu = createElement(MenuMovilProvider, null, createElement(Sidebar))
  const conFunciones = funciones ? createElement(FuncionesProvider, { funciones }, menu) : menu
  return renderToStaticMarkup(createElement(ProveedorIdioma, { idioma: 'es' }, conFunciones))
}

describe('el menú', () => {
  it('sin decir nada (sin proveedor) NO lleva Vallas: el valor por omisión es apagado', async () => {
    expect(await pintarSidebar()).not.toContain('href="/vallas"')
  })

  it('con vallas apagadas no lleva Vallas', async () => {
    expect(await pintarSidebar({ vallas: false })).not.toContain('href="/vallas"')
  })

  it('con vallas encendidas sí la lleva', async () => {
    expect(await pintarSidebar({ vallas: true })).toContain('href="/vallas"')
  })
})

describe('la página /vallas', () => {
  it('apagada (VALLAS=0) da 404', async () => {
    process.env.VALLAS = '0'
    const { default: Pagina } = await import('@/app/(app)/(shell)/vallas/page')
    expect(() => Pagina()).toThrow('NEXT_NOT_FOUND')
  })

  it('sin la línea en el `.env` (DEMO y g500 de hoy) pinta el módulo', async () => {
    delete process.env.VALLAS
    const { default: Pagina } = await import('@/app/(app)/(shell)/vallas/page')
    expect(Pagina()).toBeTruthy()
  })

  it('encendida pinta el módulo', async () => {
    process.env.VALLAS = '1'
    const { default: Pagina } = await import('@/app/(app)/(shell)/vallas/page')
    expect(Pagina()).toBeTruthy()
  })
})

describe('«Dibujar plano» en la propuesta', () => {
  async function pintarBoton(funciones?: { vallas: boolean }): Promise<string> {
    const { DibujarPlanoPropuesta } = await import('@/components/demo/propuestas/DibujarPlanoPropuesta')
    const { FuncionesProvider } = await import('./FuncionesContext')
    const boton = createElement(DibujarPlanoPropuesta, { sitioIds: ['s1'], desde: '2026-12-01', hasta: '2026-12-31' })
    const conFunciones = funciones ? createElement(FuncionesProvider, { funciones }, boton) : boton
    return renderToStaticMarkup(createElement(ProveedorIdioma, { idioma: 'es' }, conFunciones))
  }

  it('apagada no pinta nada', async () => {
    expect(await pintarBoton()).toBe('')
    expect(await pintarBoton({ vallas: false })).toBe('')
  })

  it('encendida pinta el botón', async () => {
    expect(await pintarBoton({ vallas: true })).not.toBe('')
  })
})

// ─── La liga del cliente ────────────────────────────────────────────────────
describe('el plano en la liga pública', () => {
  vi.mock('@/lib/server/propuestas-repo', () => ({
    obtenerPropuestaPublica: vi.fn(async () => ({ folio: 'P-1' })),
    aceptarPropuestaPublica: vi.fn(),
    PropuestaError: class extends Error {},
  }))
  vi.mock('@/lib/server/vallas-publicas-controller', () => ({
    planoVallasDeLiga: vi.fn(async () => ({ sitios: [] })),
  }))

  async function pedir() {
    const { GET } = await import('@/app/api/propuestas/publica/[id]/route')
    const r = await GET(new Request('http://x/api/propuestas/publica/t'), { params: { id: 't' } })
    return r.json()
  }

  it('apagada (VALLAS=0) no manda el plano', async () => {
    process.env.VALLAS = '0'
    expect(await pedir()).not.toHaveProperty('planoVallas')
  })

  it('sin la línea en el `.env` sí lo manda', async () => {
    delete process.env.VALLAS
    expect(await pedir()).toHaveProperty('planoVallas')
  })

  it('encendida sí', async () => {
    process.env.VALLAS = '1'
    expect(await pedir()).toHaveProperty('planoVallas')
  })
})
