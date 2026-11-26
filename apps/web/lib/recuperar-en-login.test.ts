import { describe, it, expect, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { recuperarActivo } from './entorno'
import { GET as metodos } from '@/app/api/auth/metodos/route'

// ============================================================================
//  «¿Olvidaste tu contraseña?» se decide AL ARRANCAR, no al compilar (26/11).
// ----------------------------------------------------------------------------
//  El login leía `process.env.NEXT_PUBLIC_RECUPERAR_PASSWORD` en el cliente, y
//  Next lo hornea en el build. La imagen se construye SIN `.env`, así que salía
//  de fábrica con el botón: en la DEMO y g500, con la bandera en 0, el botón se
//  pintaba y el servidor contestaba 503. Medido en el build local del 26/11:
//  el nombre de la variable ya no aparece en el chunk del login. Es el mismo
//  defecto que F2.6 arregló para «Crear cuenta», y se arregla igual:
//  preguntando a `/api/auth/metodos/`.
// ============================================================================

const original = process.env.NEXT_PUBLIC_RECUPERAR_PASSWORD

afterEach(() => {
  if (original === undefined) delete process.env.NEXT_PUBLIC_RECUPERAR_PASSWORD
  else process.env.NEXT_PUBLIC_RECUPERAR_PASSWORD = original
})

describe('recuperarActivo', () => {
  it('cambia de valor entre llamadas, sin recompilar', () => {
    process.env.NEXT_PUBLIC_RECUPERAR_PASSWORD = '0'
    expect(recuperarActivo()).toBe(false)
    process.env.NEXT_PUBLIC_RECUPERAR_PASSWORD = '1'
    expect(recuperarActivo()).toBe(true)
  })

  it('sin la variable, encendido: es lo de siempre y las instancias ya traen el 0 escrito', () => {
    delete process.env.NEXT_PUBLIC_RECUPERAR_PASSWORD
    expect(recuperarActivo()).toBe(true)
  })
})

describe('GET /api/auth/metodos/ informa de la recuperación', () => {
  it('apagada con la bandera en 0', async () => {
    process.env.NEXT_PUBLIC_RECUPERAR_PASSWORD = '0'
    const d = await (await metodos()).json()
    expect(d.recuperar).toBe(false)
  })

  it('encendida sin la bandera', async () => {
    delete process.env.NEXT_PUBLIC_RECUPERAR_PASSWORD
    const d = await (await metodos()).json()
    expect(d.recuperar).toBe(true)
  })
})

describe('el login no hornea la bandera', () => {
  const fuente = readFileSync(join(__dirname, '..', 'app', '(app)', 'login', 'page.tsx'), 'utf8')
    // Los comentarios pueden nombrarla; el código no.
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

  it('no lee NEXT_PUBLIC_RECUPERAR_PASSWORD', () => {
    expect(fuente).not.toMatch(/process\.env\.NEXT_PUBLIC_RECUPERAR_PASSWORD/)
  })

  it('pregunta al servidor si ofrece recuperar', () => {
    expect(fuente).toMatch(/d\?\.recuperar === true/)
  })
})
