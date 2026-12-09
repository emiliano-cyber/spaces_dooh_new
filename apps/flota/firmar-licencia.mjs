#!/usr/bin/env node
// ============================================================================
//  firmar-licencia.mjs — emitir o renovar la licencia de un hijo.
// ----------------------------------------------------------------------------
//  Lo corre UNA PERSONA en el PADRE. No entra en la maquina de estados
//  desatendida del ADR 0029, y la razon es la misma por la que su punto 5 dejo
//  fuera el bootstrap: firmar dice «este cliente pago, hasta esta fecha», y eso
//  es un acto comercial. Con licencias mensuales o anuales son un punado de
//  firmas al ano.
//
//  Uso:
//    node firmar-licencia.mjs --instancia pixeled \
//         --dominio pixeled.ejemplo.com --vence 2027-09-10
//
//  La frase de paso se pide por la TERMINAL y nunca por argumento: un argumento
//  acaba en el historial del shell y en `ps`.
// ============================================================================

import { createPrivateKey } from 'node:crypto'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, mkdirSync, openSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import tty from 'node:tty'

import { construirLicencia, entradaDeLaFrase, firmar, leerModulos } from './licencia.mjs'

function argumento(nombre, porOmision = undefined) {
  const i = process.argv.indexOf(`--${nombre}`)
  if (i === -1 || i === process.argv.length - 1) return porOmision
  return process.argv[i + 1]
}

function hoyUTC() {
  return new Date().toISOString().slice(0, 10)
}

/** Abre /dev/tty para leer y escribir, o `null` si no hay (Windows, o un
 *  proceso sin terminal de control: cron, CI, `setsid`). */
function abrirTty() {
  if (process.platform === 'win32') return null
  try {
    const fd = openSync('/dev/tty', 'r+')
    return { entrada: new tty.ReadStream(fd), salida: new tty.WriteStream(fd) }
  } catch {
    return null
  }
}

/** Lee la frase de paso sin hacerla eco en la pantalla. Ver `entradaDeLaFrase`
 *  en licencia.mjs: por que /dev/tty y no stdin. */
function pedirFrase() {
  const ttyAbierta = abrirTty()
  const origen = entradaDeLaFrase({ hayTty: ttyAbierta !== null, stdinEsTty: Boolean(process.stdin.isTTY) })
  if (origen === null) {
    console.error('firmar-licencia: no hay una terminal donde pedir la frase de paso.')
    console.error('  Corre el guion en una sesion interactiva (ssh o la consola web del droplet).')
    console.error('  La frase nunca se lee de una tuberia ni de un argumento.')
    process.exit(69)
  }
  const entrada = origen === 'tty' ? ttyAbierta.entrada : process.stdin
  const salidaTerm = origen === 'tty' ? ttyAbierta.salida : process.stdout
  return new Promise((resolver) => {
    const rl = createInterface({ input: entrada, output: salidaTerm, terminal: true })
    // `_writeToOutput` vacio: readline sigue leyendo, pero no imprime nada. Sin
    // esto la frase queda en el scrollback de la terminal, que es casi tan malo
    // como tenerla en un archivo.
    rl._writeToOutput = () => {}
    let contestada = false
    // Ctrl-D o un EOF: antes el `await` quedaba colgado y node salia con 13
    // sin decir nada. Ahora se dice y se sale con 1, sin haber firmado.
    rl.on('close', () => {
      if (contestada) return
      salidaTerm.write('\n')
      console.error('firmar-licencia: la terminal se cerro sin frase de paso; no se firmo nada.')
      process.exit(1)
    })
    salidaTerm.write('Frase de paso de la llave privada: ')
    rl.question('', (respuesta) => {
      contestada = true
      rl.close()
      salidaTerm.write('\n')
      if (origen === 'tty') {
        ttyAbierta.entrada.destroy()
        ttyAbierta.salida.destroy()
      }
      resolver(respuesta)
    })
  })
}

const instancia = argumento('instancia')
const dominio = argumento('dominio')
const vence = argumento('vence')
const avisoDias = Number(argumento('aviso-dias', '30'))
const graciaDias = Number(argumento('gracia-dias', '15'))
const rutaLlave = argumento('llave', '/etc/space-os/llaves/space-os.key.pem')
const salida = argumento('salida', '.')
// Modulos vendidos aparte, separados por coma (hoy: space-eyes), o `ninguno`.
// Sin la bandera la licencia no dice nada y manda la configuracion de la
// instancia: OJO al renovar una a la que se le apago Space Eyes, que hay que
// repetir `--modulos ninguno` o vuelve a encenderse.
let modulos
try {
  modulos = leerModulos(argumento('modulos'))
} catch (error) {
  console.error(`firmar-licencia: ${error.message}`)
  process.exit(64)
}

// `--edicion eyes`: la empresa que solo contrato Space Eyes. Sin la bandera,
// SPACE OS completo. Igual que con --modulos, al renovar hay que repetirla.
const edicion = argumento('edicion')

if (!instancia || !dominio || !vence) {
  console.error('uso: firmar-licencia.mjs --instancia <n> --dominio <d> --vence <YYYY-MM-DD>')
  console.error('     [--aviso-dias 30] [--gracia-dias 15] [--llave <ruta>] [--salida <dir>] [--modulos space-eyes|ninguno] [--edicion eyes]')
  process.exit(64)
}

// Se construye ANTES de pedir la frase de paso: si los datos estan mal, que
// falle sin haber descifrado nada.
let json
try {
  json = construirLicencia({
    instancia, dominio, vence, avisoDias, graciaDias, emitida: hoyUTC(), modulos, edicion,
  })
} catch (error) {
  console.error(`firmar-licencia: ${error.message}`)
  process.exit(64)
}

// Que la llave EXISTA se comprueba ANTES de pedir la frase de paso, y no es un
// detalle de comodidad. El mensaje de mas abajo es ambiguo a proposito --«o la
// frase no es la correcta, o el archivo no es una llave»-- para no ayudar a
// quien esta probando frases. Contra el operador, esa misma ambiguedad
// convierte un dedazo en `--llave` en un susto de credencial comprometida, a
// las dos de la manana y la primera vez que se usa esto. Una ruta que no existe
// no es un secreto para nadie: se dice claro y se para sin haber pedido nada.
if (!existsSync(rutaLlave)) {
  console.error(`firmar-licencia: no existe la llave privada en ${rutaLlave}`)
  console.error('  No es un problema de la frase de paso: el archivo no esta ahi.')
  console.error('  Revisa la ruta de `--llave` (por omision /etc/space-os/llaves/space-os.key.pem)')
  console.error('  o corre antes `docs/evidencias/llaves-de-licencia.txt`, que es quien la crea.')
  process.exit(66)
}

const frase = await pedirFrase()

let llavePrivada
try {
  llavePrivada = createPrivateKey({
    key: readFileSync(rutaLlave, 'utf8'),
    format: 'pem',
    passphrase: frase,
  })
} catch (error) {
  // Sin detalles del error: distinguir «frase mal» de «archivo corrupto» le da
  // informacion a quien esta probando frases.
  console.error(`firmar-licencia: no se pudo abrir la llave privada en ${rutaLlave}`)
  console.error('  o la frase de paso no es la correcta, o el archivo no es una llave.')
  process.exit(1)
}

mkdirSync(salida, { recursive: true })
const destinoJson = join(salida, 'licencia.json')
const destinoFirma = join(salida, 'licencia.firma')
writeFileSync(destinoJson, json, 'utf8')
writeFileSync(destinoFirma, firmar(json, llavePrivada))

const sha = (ruta) => createHash('sha256').update(readFileSync(ruta)).digest('hex')

console.log('')
console.log(json.trimEnd())
console.log('')
console.log(`  ${destinoJson}`)
console.log(`    sha256 ${sha(destinoJson)}`)
console.log(`  ${destinoFirma}`)
console.log(`    sha256 ${sha(destinoFirma)}`)
console.log('')
console.log('Los dos archivos van al hijo, a /etc/space-os/licencia/.')
console.log('Las sumas son para que quien los reciba compruebe que llegaron enteros.')
