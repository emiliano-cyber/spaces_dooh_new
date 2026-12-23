import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ProveedorIdioma } from '@/lib/i18n/contexto'
import type { Idioma } from '@/lib/i18n/idiomas'
import { NAV } from '@/components/demo/shell/nav'

// ============================================================================
//  VALLAS «EN PROCESO» (pedido del dueño, 19/11) — RETIRADO el 10/12.
// ----------------------------------------------------------------------------
//  El 19/11 Vallas salió como esqueleto, con una etiqueta «En proceso» junto a
//  «Vallas» en el menú y un aviso en la cabecera. El 10/12 el dueño pidió
//  quitar todo lo que dijera «en proceso» si ya estaba completo: Vallas vende
//  por valla, parte la imagen en Imprenta, sale en Network y va encendida por
//  omisión desde el 08/12. Esta prueba fija que la marca NO vuelve, ni en el
//  menú ni en la pantalla, en los cuatro idiomas. La insignia sigue siendo un
//  mecanismo genérico (`InsigniaNav`) para la próxima que haga falta.
//
//  Se rinde el componente REAL (patrón de `lib/i18n/pantallas.test.ts`).
// ============================================================================

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/vallas',
}))

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
})

const INSIGNIA: Record<Idioma, string> = {
  es: 'En proceso',
  en: 'In progress',
  it: 'In corso',
  pt: 'Em andamento',
}

const AVISO: Record<Idioma, string> = {
  es: 'Este módulo todavía se está construyendo; las reglas y la numeración pueden cambiar.',
  en: 'This module is still being built; the rules and the numbering may change.',
  it: 'Questo modulo è ancora in costruzione; le regole e la numerazione possono cambiare.',
  pt: 'Este módulo ainda está sendo construído; as regras e a numeração podem mudar.',
}

const IDIOMAS: Idioma[] = ['es', 'en', 'it', 'pt']

async function pintarSidebar(idioma: Idioma): Promise<string> {
  const { Sidebar } = await import('@/components/demo/shell/Sidebar')
  const { MenuMovilProvider } = await import('@/components/demo/shell/MenuMovilContext')
  // Instancia con `VALLAS=1`: sin ella Vallas no sale en el menú (26/11).
  const { FuncionesProvider } = await import('@/components/demo/shell/FuncionesContext')
  return renderToStaticMarkup(
    createElement(
      ProveedorIdioma,
      { idioma },
      createElement(FuncionesProvider, { funciones: { vallas: true } }, createElement(MenuMovilProvider, null, createElement(Sidebar))),
    ),
  )
}

async function pintarVallas(idioma: Idioma): Promise<string> {
  const { VallasPantalla } = await import('./Vallas')
  return renderToStaticMarkup(createElement(ProveedorIdioma, { idioma }, createElement(VallasPantalla)))
}

// El <li> del menú que lleva a /vallas (y solo ése).
function entradaDe(html: string, href: string): string {
  const i = html.indexOf(`href="${href}"`)
  expect(i, `no hay enlace a ${href}`).toBeGreaterThan(-1)
  const ini = html.lastIndexOf('<li', i)
  const fin = html.indexOf('</li>', i)
  return html.slice(ini, fin)
}

const escapar = (s: string) => s.replace(/'/g, '&#x27;')

describe('la insignia del menú es genérica, y hoy no la lleva nadie', () => {
  it('Vallas ya no va marcada «en proceso»', () => {
    expect(NAV.find((n) => n.key === 'vallas')!.insignia).toBeUndefined()
  })

  it('ninguna entrada la lleva', () => {
    expect(NAV.filter((n) => n.insignia).map((n) => n.key)).toEqual([])
  })
})

describe.each(IDIOMAS)('Vallas sin «en proceso» en %s', (idioma) => {
  it('el menú pinta Vallas sin la insignia', async () => {
    const html = await pintarSidebar(idioma)
    expect(entradaDe(html, '/vallas')).not.toContain(INSIGNIA[idioma])
  })

  it('la cabecera de la pantalla ya no avisa que se está construyendo', async () => {
    const html = await pintarVallas(idioma)
    expect(html).not.toContain(`>${INSIGNIA[idioma]}<`)
    expect(html).not.toContain(escapar(AVISO[idioma]))
  })
})
