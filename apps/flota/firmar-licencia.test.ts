import { spawnSync } from 'node:child_process'
import { generateKeyPairSync } from 'node:crypto'
import { mkdtempSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { entradaDeLaFrase } from './licencia.mjs'

const aqui = dirname(fileURLToPath(import.meta.url))

describe('entradaDeLaFrase', () => {
  // La tarjeta de las llaves (15/09) midio que leer de stdin rompe dos cosas:
  // bajo `script -q -c` y en la consola WEB del droplet, stdin llega a EOF y
  // node salia con 13 sin imprimir nada. `openssl` funciona en los dos porque
  // abre /dev/tty. Por eso /dev/tty manda cuando existe.
  it('prefiere /dev/tty cuando se puede abrir, aunque stdin tambien sea terminal', () => {
    expect(entradaDeLaFrase({ hayTty: true, stdinEsTty: true })).toBe('tty')
    expect(entradaDeLaFrase({ hayTty: true, stdinEsTty: false })).toBe('tty')
  })

  it('sin /dev/tty usa stdin solo si es una terminal', () => {
    expect(entradaDeLaFrase({ hayTty: false, stdinEsTty: true })).toBe('stdin')
  })

  it('sin terminal no hay de donde pedirla: nunca se lee de una tuberia', () => {
    // Una frase por tuberia acaba en un archivo o en el historial: justo lo
    // que el guion existe para evitar.
    expect(entradaDeLaFrase({ hayTty: false, stdinEsTty: false })).toBeNull()
  })
})

describe('firmar-licencia.mjs sin terminal', () => {
  it('dice que falta una terminal y sale 69, en vez de morir mudo con 13', () => {
    const dir = mkdtempSync(join(tmpdir(), 'firmar-'))
    const { privateKey } = generateKeyPairSync('ed25519')
    const llave = join(dir, 'llave.pem')
    writeFileSync(
      llave,
      privateKey.export({ type: 'pkcs8', format: 'pem', cipher: 'aes-256-cbc', passphrase: 'desechable' }),
    )
    const r = spawnSync(
      process.execPath,
      [join(aqui, 'firmar-licencia.mjs'), '--instancia', 'prueba', '--dominio', 'prueba.ejemplo.invalid',
        '--vence', '2030-01-01', '--llave', llave, '--salida', join(dir, 'out')],
      // `detached` = setsid en Linux: sin terminal de control, /dev/tty no abre
      // aunque la prueba se lance desde una terminal de verdad.
      { input: '', encoding: 'utf8', detached: process.platform !== 'win32', timeout: 20_000 },
    )
    expect(r.status).toBe(69)
    expect(r.stderr).toContain('terminal')
    expect(existsSync(join(dir, 'out', 'licencia.firma'))).toBe(false)
  })
})
