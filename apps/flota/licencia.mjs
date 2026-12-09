// ============================================================================
//  licencia.mjs — el PADRE firma; cualquiera puede verificar.
// ----------------------------------------------------------------------------
//  Ed25519, que es lo que `openssl pkeyutl -verify -rawin` sabe comprobar en el
//  droplet sin instalar nada. Esa restriccion es la que eligio el algoritmo: la
//  otra punta de esto es bash.
//
//  ─── Esto NO viaja en la imagen, y no es casualidad ───────────────────────
//  Vive en `apps/flota` porque el `Dockerfile` construye con `--filter=web`.
//  Firmar licencias es del PADRE; si este archivo acabara en el droplet de un
//  cliente, la mitad del mecanismo estaria en la maquina de quien tiene interes
//  en saltarselo. La llave privada nunca sale del PADRE de todos modos, pero la
//  frontera se pone donde se puede comprobar.
//
//  ─── Los bytes firmados son EXACTAMENTE los del archivo ───────────────────
//  No se firma un objeto: se firma la cadena que se escribe en disco. Firmar una
//  representacion y guardar otra es como se rompen estas cosas en silencio -- un
//  reordenamiento de claves o un espacio de mas y la firma deja de validar sin
//  que nadie haya tocado nada.
// ============================================================================

import { sign, verify } from 'node:crypto'

/** Un nombre de instancia es un identificador, no texto libre. El mismo que usa
 *  el receptor de reportes (`reporte.mjs`), porque nombran la misma cosa. */
export const NOMBRE_VALIDO_INSTANCIA = /^[a-z0-9][a-z0-9-]{0,39}$/

const FECHA_VALIDA = /^\d{4}-\d{2}-\d{2}$/

function exigirFecha(nombre, valor) {
  if (typeof valor !== 'string' || !FECHA_VALIDA.test(valor)) {
    throw new Error(`\`${nombre}\` no es una fecha YYYY-MM-DD: ${String(valor)}`)
  }
  const t = Date.parse(`${valor}T00:00:00Z`)
  if (Number.isNaN(t)) {
    throw new Error(`\`${nombre}\` tiene forma de fecha pero no existe: ${valor}`)
  }
  // La ida y vuelta, y no basta con que `Date.parse` no diga NaN: JavaScript
  // DESBORDA las fechas imposibles en vez de rechazarlas -- `2027-02-30` se
  // convierte en `2027-03-02` sin protestar. Sin esta comprobacion, un dedazo
  // al teclear el vencimiento se firma tal cual, y la instancia del cliente lo
  // lee con `date -u -d`, que SI lo rechaza: se apagaria una instancia al
  // corriente de pago. La divergencia entre las dos implementaciones se corta
  // aqui, en el unico sitio que fabrica licencias.
  if (new Date(t).toISOString().slice(0, 10) !== valor) {
    throw new Error(`\`${nombre}\` no existe en el calendario: ${valor}`)
  }
}

function exigirDias(nombre, valor) {
  if (!Number.isInteger(valor) || valor < 0) {
    throw new Error(`\`${nombre}\` no es un numero entero de dias: ${String(valor)}`)
  }
}

/**
 * Los modulos que se venden aparte y que la licencia puede encender. Una lista
 * cerrada: un nombre mal escrito al firmar se rechaza aqui, en vez de firmarse
 * una licencia que no enciende nada y nadie entiende por que.
 */
export const MODULOS = ['space-eyes']

/**
 * Las ediciones que no son SPACE OS completo. Hoy una: `eyes`, la empresa que
 * solo contrato Space Eyes y no el resto (pedido del 24-nov-2026, el primer
 * cliente que quiere solo las camaras). La interfaz es la MISMA aplicacion,
 * recortada a Space Eyes: el dia que compre el resto, se le firma otra
 * licencia sin `edicion` y no se migra nada.
 *
 * Sin el campo, la licencia es de SPACE OS completo: asi quedan byte a byte
 * todas las que ya estan firmadas.
 */
export const EDICIONES = ['eyes']

/**
 * El JSON exacto que se firma y se escribe. El orden de las claves es fijo y la
 * indentacion tambien: son los bytes que cubre la firma.
 */
export function construirLicencia({ instancia, dominio, vence, avisoDias, graciaDias, emitida, modulos, edicion }) {
  if (typeof instancia !== 'string' || !NOMBRE_VALIDO_INSTANCIA.test(instancia)) {
    throw new Error(`\`instancia\` no es un nombre valido (minusculas, digitos y guiones): ${String(instancia)}`)
  }
  if (typeof dominio !== 'string' || !dominio.includes('.') || /\s/.test(dominio)) {
    throw new Error(`\`dominio\` no parece un dominio: ${String(dominio)}`)
  }
  exigirFecha('emitida', emitida)
  exigirFecha('vence', vence)
  exigirDias('aviso_dias', avisoDias)
  exigirDias('gracia_dias', graciaDias)

  if (modulos !== undefined && (!Array.isArray(modulos) || modulos.some((m) => !MODULOS.includes(m)))) {
    throw new Error(`\`modulos\` solo puede llevar ${MODULOS.join(', ')}: ${JSON.stringify(modulos)}`)
  }
  if (edicion !== undefined && !EDICIONES.includes(edicion)) {
    throw new Error(`\`edicion\` solo puede ser ${EDICIONES.join(', ')} (o no decirse, para SPACE OS completo): ${String(edicion)}`)
  }
  // La edicion `eyes` sin el modulo encendido seria una aplicacion vacia: el
  // menu recortado a Space Eyes y Space Eyes mostrando la demostracion. Sin
  // `modulos` se enciende solo; con una lista que lo deja fuera es un error,
  // no algo que se corrija en silencio.
  if (edicion === 'eyes') {
    if (modulos === undefined) modulos = ['space-eyes']
    else if (!modulos.includes('space-eyes')) {
      throw new Error('la edicion `eyes` necesita el modulo space-eyes encendido: sin el, la instancia no tendria nada que mostrar')
    }
  }

  const cuerpo = {
    instancia,
    dominio,
    emitida,
    vence,
    aviso_dias: avisoDias,
    gracia_dias: graciaDias,
  }
  // Al FINAL, y solo si se dijo: una licencia que no dice nada de modulos queda
  // byte a byte como las de antes, asi que las ya firmadas siguen validando.
  // Y una lista VACIA si se escribe, porque no significan lo mismo: sin el
  // campo la licencia no decide (manda la configuracion de la instancia, como
  // antes de la etapa 4); con `[]` la licencia apaga los modulos. Confundirlas
  // le quitaba Space Eyes, al desplegar, a toda instancia con una licencia de
  // antes (revision del 07/10). Ordenados y sin repetir, para que la misma
  // decision produzca siempre los mismos bytes.
  if (modulos !== undefined) cuerpo.modulos = [...new Set(modulos)].sort()
  // Tambien al final y solo si se dijo, por la misma razon de los bytes.
  if (edicion !== undefined) cuerpo.edicion = edicion
  // El salto final es a proposito: un archivo de texto sin el ultimo salto es
  // el que rompe `cat`, los editores y los diffs.
  return JSON.stringify(cuerpo, null, 2) + '\n'
}

/**
 * `--modulos` de firmar-licencia: sin la bandera la licencia no dice nada
 * (manda la configuracion); `ninguno` los firma apagados. Una cadena vacia es
 * un error y no un apagado: `--modulos "$VAR"` con la variable vacia no puede
 * quitarle a nadie lo que pago.
 */
export function leerModulos(valor) {
  if (valor === undefined) return undefined
  if (valor.trim() === 'ninguno') return []
  const lista = valor.split(',').map((m) => m.trim()).filter(Boolean)
  if (!lista.length) throw new Error('`--modulos` vacio: escribe los modulos (space-eyes) o `ninguno` para firmarlos apagados')
  return lista
}

/** Ed25519 no lleva funcion de resumen aparte: por eso el algoritmo va en `null`. */
export function firmar(json, llavePrivada) {
  return sign(null, Buffer.from(json, 'utf8'), llavePrivada)
}

/** Nunca lanza: una firma corrupta es un `false`, no una excepcion que alguien
 *  pueda dejarse sin capturar en la ruta que decide si una instancia arranca. */
export function verificar(json, firma, llavePublica) {
  try {
    return verify(null, Buffer.from(json, 'utf8'), llavePublica, firma)
  } catch {
    return false
  }
}

/**
 * De donde pide `firmar-licencia.mjs` la frase de paso.
 *
 * /dev/tty manda cuando se puede abrir, igual que `openssl`. Leer de stdin
 * rompia dos casos medidos el 15/09 (docs/evidencias/llaves-de-licencia.txt):
 * bajo `script -q -c` y en la consola WEB del droplet stdin llega a EOF, el
 * `await` nunca se resolvia y node salia con 13 sin imprimir nada.
 *
 * Sin /dev/tty (Windows) vale stdin, pero solo si es una terminal. `null` =
 * no hay terminal: nunca se lee la frase de una tuberia, que acaba en un
 * archivo o en el historial.
 */
export function entradaDeLaFrase({ hayTty, stdinEsTty }) {
  if (hayTty) return 'tty'
  if (stdinEsTty) return 'stdin'
  return null
}
