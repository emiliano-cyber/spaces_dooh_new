import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { salidaObligatoria } from '@/components/demo/shell/compuerta'

// ============================================================================
//  Sin códigos de recuperación, y el Dueño también con contraseña  (26/11)
// ----------------------------------------------------------------------------
//  Decisión de Emiliano del 2026-11-26: «elimina los códigos que generábamos
//  por seguridad, no serán necesarios por el correo» y «el dueño también debe
//  de tener contraseña». Sustituye la parte del ADR 0028 que los creó (B2/B3):
//  la salida de quien pierde el acceso es «¿Olvidaste tu contraseña?» por
//  correo, y el Dueño puede entrar con contraseña además de con Google.
//
//  La tabla `codigos_recuperacion` y la columna `usuarios.solo_google` se
//  QUEDAN en la base sin uso: quitarlas sería una migración y no hace falta.
// ============================================================================

const web = join(__dirname, '..')
const leer = (r: string) =>
  readFileSync(join(web, r), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

describe('los códigos ya no existen', () => {
  for (const r of [
    'app/(app)/(shell)/codigos-recuperacion/page.tsx',
    'app/api/auth/codigo/route.ts',
    'app/api/perfil/codigos-recuperacion/route.ts',
    'lib/server/codigos-recuperacion.ts',
    'lib/server/codigos-recuperacion-repo.ts',
  ]) {
    it(`no existe ${r}`, () => {
      expect(existsSync(join(web, r))).toBe(false)
    })
  }

  it('ninguna pantalla obligatoria manda a guardar códigos', () => {
    // Quien entra con Google ya no queda encerrado en una pantalla de códigos.
    expect(salidaObligatoria({ debeCambiarPassword: false } as Parameters<typeof salidaObligatoria>[0])).toBeNull()
    expect(leer('components/demo/shell/compuerta.ts')).not.toMatch(/codigos-recuperacion/)
  })

  it('el menú no enlaza a los códigos', () => {
    expect(leer('components/demo/shell/Topbar.tsx')).not.toMatch(/codigos-recuperacion/)
  })

  it('/api/auth/me ya no informa de códigos pendientes', () => {
    expect(leer('app/api/auth/me/route.ts')).not.toMatch(/debeGuardarCodigos/)
  })
})

describe('el Dueño también entra con contraseña', () => {
  it('el login no rechaza las cuentas marcadas solo_google', () => {
    const login = leer('app/api/auth/login/route.ts')
    expect(login).not.toMatch(/soloGoogle:\s*true/)
    expect(login).not.toMatch(/banderas\?\.solo_google/)
  })
})
