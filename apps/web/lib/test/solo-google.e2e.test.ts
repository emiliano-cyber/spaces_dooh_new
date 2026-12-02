import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { recrearEsquema, cerrarPool, poolTest } from './db-e2e'
import { sembrarTenant, asegurarPermisos, PASSWORD_DEMO } from './semillas-e2e'
import { arrancarServidor, pararServidor, BASE } from './servidor-e2e'

// ============================================================================
//  El Dueño también entra con contraseña, y ya no hay códigos.  (26/11)
// ----------------------------------------------------------------------------
//  Hasta el 2026-11-26 este archivo probaba lo contrario (ADR 0028 · B3): que
//  `usuarios.solo_google` cerraba la entrada por contraseña y que
//  `POST /api/auth/codigo` era la puerta que quedaba si el Dueño perdía Google.
//
//  Decisión de Emiliano del 26/11: «el dueño también debe de tener contraseña»
//  y los códigos de recuperación se quitan; quien pierde el acceso usa
//  «¿Olvidaste tu contraseña?» por correo. La columna `solo_google` se queda en
//  la base sin uso, y el bootstrap la sigue poniendo en true: por eso lo que se
//  prueba aquí es que, AUN PUESTA, ya no decide nada.
// ============================================================================

let org: Awaited<ReturnType<typeof sembrarTenant>>

beforeAll(async () => {
  await recrearEsquema()
  await asegurarPermisos()
  org = await sembrarTenant('sologoogle')
  await arrancarServidor()
}, 180_000)

afterAll(async () => {
  await pararServidor()
  await cerrarPool()
})

let ip = 60
async function entrarConPassword(email: string, password: string) {
  const r = await fetch(`${BASE}/api/auth/login/`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.7.0.${ip++}` },
    body: JSON.stringify({ email, password }),
    redirect: 'manual',
  })
  return { status: r.status, datos: await r.json().catch(() => ({})) }
}

async function fijar(campo: string, valor: unknown) {
  await poolTest().query(
    `update usuarios set ${campo} = $1 where lower(email) = lower($2)`,
    [valor, org.usuarioEmail],
  )
}

describe('solo_google ya no cierra la entrada por contraseña', () => {
  it('con la marca puesta, la contraseña CORRECTA entra', async () => {
    await fijar('solo_google', true)
    const r = await entrarConPassword(org.usuarioEmail, PASSWORD_DEMO)
    expect(r.status).toBe(200)
    expect(r.datos.soloGoogle).toBeUndefined()
  })

  it('con la marca puesta, la contraseña EQUIVOCADA sigue sin entrar, y no menciona Google', async () => {
    // El caso negativo: quitar el candado no puede abrir la cuenta a cualquiera.
    await fijar('solo_google', true)
    const r = await entrarConPassword(org.usuarioEmail, 'ClaveEquivocada123')
    expect(r.status).toBe(401)
    expect(JSON.stringify(r.datos).toLowerCase()).not.toContain('google')
  })

  it('una cuenta DESACTIVADA no entra aunque la contraseña sea correcta', async () => {
    await fijar('solo_google', false)
    await fijar('activo', false)
    try {
      const r = await entrarConPassword(org.usuarioEmail, PASSWORD_DEMO)
      expect(r.status).toBe(401)
    } finally {
      await fijar('activo', true)
    }
  })
})

describe('los códigos de recuperación ya no existen', () => {
  it('POST /api/auth/codigo ya no abre nada', async () => {
    const r = await fetch(`${BASE}/api/auth/codigo/`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.7.1.${ip++}` },
      body: JSON.stringify({ codigo: 'AAAAA-BBBBB-CCCCC' }),
      redirect: 'manual',
    })
    expect(r.status).toBe(404)
    expect(r.headers.get('set-cookie') ?? '').not.toMatch(/spaces_sesion/i)
  })
})
