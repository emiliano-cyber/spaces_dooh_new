// ============================================================================
//  servidor.mjs — el panel de flota, con pantalla.  (ADR 0026)
// ----------------------------------------------------------------------------
//  Escucha en 127.0.0.1 y lo publica nginx en `space-os.io/flota/`. NO escucha
//  en la interfaz pública: solo nginx llega hasta aquí.
//
//  `manejar()` decide la petición entera y devuelve `{status, cabeceras,
//  cuerpo}` en vez de escribir en el socket. El servidor de abajo solo traduce
//  eso a HTTP. Así la parte que decide quién ve la lista de clientes se prueba
//  sin levantar nada ni abrir un puerto.
//
//  Sin dependencias, como todo `apps/flota`.
// ============================================================================

import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { verificarAcceso } from './acceso.mjs'
import { validarSolicitud, CAMPOS, CAMPOS_OPCIONALES, dominioDeAlta, zonaPorOmision } from './solicitudes.mjs'
import { modulosDe, ordenPara } from './modulo.mjs'
import { crearSolicitud as crearEnCola, listar as listarCola } from './cola.mjs'
import { cargarInventario, consultar, leerReportes, fusionar, resumen, tokenDe, tokensDeArchivo, COLUMNAS } from './estado.mjs'
import { clasificarFallo, RECURSO_TICKETS } from './diagnostico.mjs'
import {
  filasDeTickets,
  OK as TICKET_OK,
  SIN_RESPUESTA as TICKET_SIN_RESPUESTA,
  esSolicitudDeActivacion,
  solicitudesDeActivacion,
} from './tickets.mjs'

/**
 * Las zonas que gestionamos, para SUGERIR un dominio cuando se deja en blanco.
 *
 * El panel corre como `flota` y no tiene el entorno del ejecutor, así que puede
 * no conocerlas: **sin la variable, todo se comporta como antes** y el dominio
 * pasa a ser obligatorio de hecho, porque `validarSolicitud()` lo exige.
 *
 * Y si el valor divergiera del que tiene el ejecutor, la única consecuencia es
 * una sugerencia equivocada en el formulario — **nunca una acción equivocada**:
 * quien decide si el registro A se crea es el ejecutor con SU copia
 * (`esDeNuestraZona`), y quien decide si la máquina se crea es el guard de la
 * zona DNS (`altas.mjs`). Por eso esta lectura puede permitirse ser la segunda
 * copia, y es la única del proyecto que puede.
 */
function zonasDelEntorno() {
  try {
    return JSON.parse(process.env.CLOUDFLARE_ZONAS ?? '{}')
  } catch {
    return {}
  }
}

/** nginx puede pasar el prefijo o recortarlo según lleve barra el `proxy_pass`. */
export const RUTAS = ['/flota/', '/flota', '/']

/** La pantalla de altas (ADR 0027), con las mismas variantes de prefijo. */
export const RUTAS_ALTAS = ['/flota/altas/', '/flota/altas', '/altas/', '/altas']

/**
 * La pantalla de tickets (T9, ADR 0038), con las mismas CUATRO variantes de
 * prefijo que `RUTAS_ALTAS`.
 *
 * Y son cuatro por una razon medida, no por simetria: el `proxy_pass` de
 * `infra/nginx/snippets/flota-panel.conf:16` lleva **barra final**, que RECORTA
 * el prefijo, asi que detras del nginx de verdad el panel recibe `/tickets/` y
 * no `/flota/tickets/`. Hasta el 2026-09-23 aqui solo estaban las dos con
 * prefijo --- y el comentario ya afirmaba «con las mismas variantes», que era
 * falso---: la pantalla habria dado **404 en produccion** y en el panel local
 * no, que es la peor forma de descubrirlo.
 *
 * El POST entra por el mismo sitio: el `action` del formulario es
 * `/flota/tickets/` --- la direccion que ve el NAVEGADOR, igual que en
 * `paginaAltas()` --- y nginx se la entrega recortada. Sin las dos variantes
 * sueltas, contestar un ticket daba 404 DESPUES de escribir la respuesta.
 */
export const RUTAS_TICKETS = ['/flota/tickets/', '/flota/tickets', '/tickets/', '/tickets']

/**
 * Las solicitudes de activación de Space Eyes en JSON, para el módulo Space
 * Eyes del SPACE OS del padre: el panel es otra página y ahí nadie las buscaba
 * (08/10). Mismo dominio, misma sesión, mismo permiso que el resto del panel.
 * Mismas cuatro variantes por el prefijo que recorta nginx.
 */
export const RUTAS_SOLICITUDES = ['/flota/solicitudes.json', '/solicitudes.json']

/**
 * El panel pone SU PROPIA cookie CSRF.
 *
 * Antes leia `spaces_csrf`, la de la aplicacion. Eso era una dependencia que no
 * debia existir: esa cookie la crea el front del PADRE al montar, asi que entrar
 * directo a `/flota/altas/` sin haber abierto antes la aplicacion dejaba el campo
 * del formulario vacio y TODO POST daba 403. Medido el 2026-09-05.
 *
 * Es su formulario; trae su propio token.
 */
export const COOKIE_CSRF = 'flota_csrf'

/**
 * Escapa para HTML. Cinco caracteres, y `&` PRIMERO o se escaparían dos veces
 * los que se escriben con él.
 */
export function escapar(v) {
  if (v === null || v === undefined) return ''
  return String(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * La hoja de estilo de las TRES pantallas, entera y en este archivo.
 *
 * ─── Por que aqui dentro y no en un archivo aparte ────────────────────────
 * `apps/flota` no tiene NI UNA dependencia y no se sirve nada estatico: el
 * panel es un `createServer` que devuelve cadenas. Un `<link>` a una hoja
 * externa obligaria a una ruta mas, a un tipo MIME y a pensar en su cache; una
 * fuente o un framework de CDN meterian una red de terceros en la pantalla
 * desde la que AS OOH mira a sus clientes. No hay nada aqui que necesite eso.
 *
 * ─── Lo que la pantalla tiene que conseguir ───────────────────────────────
 * Esto lo lee UNA PERSONA para decidir a quien atender, casi siempre de pie y
 * a un metro del monitor. La regla que ordena todo lo de abajo es una sola:
 * **solo se pinta de color lo que pide atencion**. Lo que esta bien se queda
 * en gris o en verde discreto, sin fondo y sin negrita. Si todo destacara,
 * nada destacaria --- y esa es exactamente la pantalla que habia.
 *
 * Las tres pantallas comparten cabecera, navegacion y tabla para que se
 * reconozcan como la misma herramienta: ver `cabecera()` y `documento()`.
 *
 * Los colores van por variables y con su juego oscuro: el panel se abre a
 * cualquier hora y `color-scheme: light dark` ya estaba declarado, pero los
 * colores quemados de antes (#b00, #666) no lo acompanaban --- en oscuro el
 * rojo sobre fondo negro se leia peor que el texto normal.
 */
const ESTILO = `
  :root {
    color-scheme: light dark;
    --fondo: #ffffff; --marco: #f8f9fa; --texto: #16191d; --tenue: #667085;
    --linea: #e3e6ea; --fila: #f4f6f8;
    --rojo: #b42318; --rojo-fondo: #fef3f2;
    --ambar: #b54708; --ambar-fondo: #fffaeb;
    --verde: #067647; --azul: #175cd3;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --fondo: #15181c; --marco: #1b1f24; --texto: #e7eaee; --tenue: #98a2b3;
      --linea: #2a2f36; --fila: #1b1f24;
      --rojo: #fda29b; --rojo-fondo: #2b1514;
      --ambar: #fec84b; --ambar-fondo: #2a2113;
      --verde: #75e0a7; --azul: #84adff;
    }
  }
  * { box-sizing: border-box }
  body {
    font: 14px/1.55 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    margin: 0 auto; padding: 1.4rem 1.1rem 3rem; max-width: 1180px;
    background: var(--fondo); color: var(--texto);
  }

  /* ─── Cabecera y navegacion, iguales en las tres ───────────────────────── */
  header.barra {
    display: flex; flex-wrap: wrap; align-items: center; gap: .5rem 1rem;
    border-bottom: 2px solid var(--linea); padding-bottom: .55rem;
  }
  h1 { font-size: 1.15rem; margin: 0; letter-spacing: -.01em }
  nav.paginas { display: flex; gap: .25rem; margin-left: auto }
  nav.paginas a {
    text-decoration: none; color: var(--tenue); font-size: 12px;
    padding: .2rem .65rem; border-radius: 999px;
  }
  nav.paginas a:hover { background: var(--fila); color: var(--texto) }
  nav.paginas a[aria-current] { background: var(--texto); color: var(--fondo) }
  p.sub { color: var(--tenue); margin: .5rem 0 1.3rem; font-size: 12px }
  p.sub a { color: var(--azul) }
  .cifra { color: var(--texto); font-weight: 600 }
  /* Los dos contadores que SI piden algo: no se leen igual que el resto. */
  .cifra-roja { color: var(--rojo); font-weight: 700 }
  .cifra-ambar { color: var(--ambar); font-weight: 700 }

  /* ─── Tablas ───────────────────────────────────────────────────────────── */
  /* El marco es lo que evita que una tabla ancha desborde la pagina entera:
     desborda ELLA, con su propia barra, y el resto de la pantalla no se mueve. */
  .marco { overflow-x: auto; border: 1px solid var(--linea); border-radius: 6px; background: var(--marco) }
  table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums }
  th, td { text-align: left; padding: .5rem .7rem; border-bottom: 1px solid var(--linea) }
  th {
    font-size: 10.5px; text-transform: uppercase; letter-spacing: .06em;
    color: var(--tenue); font-weight: 600; white-space: nowrap;
    background: var(--marco); position: sticky; top: 0;
  }
  tbody tr:last-child td { border-bottom: 0 }
  tbody tr:hover td { background: var(--fila) }
  /* El carril rojo de la izquierda: la fila entera pide atencion, no una celda
     suelta. Es lo que se ve de un vistazo sin leer una sola palabra. */
  tr.atencion td:first-child { box-shadow: inset 3px 0 0 var(--rojo) }

  /* ─── Estados: SOLO lo que pide atencion lleva fondo ───────────────────── */
  td.sin-respuesta { color: var(--rojo); background: var(--rojo-fondo); font-weight: 600 }
  td.hay-pendientes { color: var(--ambar); background: var(--ambar-fondo); font-weight: 700 }
  td.sin-contestar { color: var(--rojo); font-weight: 600 }
  td.rezagada { color: var(--ambar); font-weight: 600 }
  td.al-dia { color: var(--verde) }
  td.ok { color: var(--verde); font-weight: 600 }
  td.contestado { color: var(--verde) }
  .sin-dato { color: var(--rojo); font-style: italic }
  /* Estados de un ALTA (ADR 0029). Mismo criterio: rojo lo que no se arregla
     solo, ambar lo que esta en marcha, verde lo que llego. */
  td.fallida, td.cert-agotado { color: var(--rojo); background: var(--rojo-fondo); font-weight: 600 }
  td.esperando-dns, td.emitiendo-cert, td.en-curso { color: var(--ambar); font-weight: 600 }
  td.lista { color: var(--verde); font-weight: 600 }
  td.pendiente { color: var(--tenue) }
  /* La prioridad de un ticket es lo unico que ordena la cola de trabajo. */
  td.prio-URGENTE { color: var(--rojo); font-weight: 700 }
  td.prio-ALTA { color: var(--ambar); font-weight: 600 }
  td.estado-CERRADO, td.estado-RESUELTO { color: var(--tenue) }

  /* ─── Sub-filas: cuelgan de su fila, no son filas nuevas ───────────────── */
  tr.motivo td, tr.cuerpo-ticket td, tr.respuesta-ticket td,
  tr.ticket-cerrado td, tr.formulario-ticket td, tr.registro td, td.resumen {
    border-top: 0; padding-top: .15rem; font-size: 12px;
  }
  tr.motivo td { color: var(--ambar) }
  tr.cuerpo-ticket td { color: var(--tenue) }
  tr.respuesta-ticket td {
    color: var(--verde); padding-left: 1.1rem;
    border-left: 2px solid var(--verde); margin-left: .7rem;
  }
  td.resumen { color: var(--tenue) }

  /* ─── Jerarquia entre el resumen y el detalle ──────────────────────────── */
  h2 {
    font-size: .95rem; margin: 1.8rem 0 .5rem; padding-left: .5rem;
    border-left: 3px solid var(--azul); display: flex; flex-wrap: wrap;
    align-items: baseline; gap: .5rem;
  }
  h2 .sub { font-weight: 400 }
  .sub { color: var(--tenue); font-size: 12px }
  footer {
    margin-top: 2rem; padding-top: .8rem; border-top: 1px solid var(--linea);
    color: var(--tenue); font-size: 11.5px; max-width: 60ch;
  }
  time { white-space: nowrap }
`

/**
 * Una fecha para una celda: la persona lee la version corta y el valor exacto
 * se queda en el atributo `datetime`, que es justo para lo que existe `<time>`.
 * Ese valor no se pierde --- ver `fechaLegible()`: esconder el dato es peor que
 * ensenarlo crudo --- pero deja de ser lo que hay que descifrar a simple vista.
 *
 * Lo que no es una fecha sale TAL CUAL y sin `<time>`: la tabla de la flota
 * escribe un guion largo cuando la instancia no contesto, y envolverlo en un
 * `datetime` invalido seria mentir en el marcado.
 */
function celdaFecha(valor) {
  if (valor === null || valor === undefined || valor === '') return ''
  const d = new Date(valor)
  if (Number.isNaN(d.getTime())) return escapar(valor)
  return `<time datetime="${escapar(valor)}">${escapar(fechaLegible(valor))}</time>`
}

/**
 * La cabecera comun de las tres pantallas. Existe para que se reconozcan como
 * la MISMA herramienta: el titulo a la izquierda, las tres pantallas siempre en
 * el mismo sitio, y la de arriba marcada con `aria-current` --- que ademas lo
 * dice en voz alta, no solo con color.
 *
 * `sub` llega como HTML ya compuesto por quien llama, porque cada pantalla
 * resume cosas distintas; lo que venga de una instancia ya paso por `escapar()`
 * alli, igual que antes.
 */
function cabecera(titulo, actual, sub) {
  const enlaces = [
    ['/flota/', 'flota'],
    ['/flota/tickets/', 'tickets'],
    ['/flota/altas/', 'altas'],
  ]
    .map(([href, nombre]) => {
      const aqui = nombre === actual ? ' aria-current="page"' : ''
      return `<a href="${href}"${aqui}>${nombre}</a>`
    })
    .join('')
  return `<header class="barra">
<h1>${escapar(titulo)}</h1>
<nav class="paginas">${enlaces}</nav>
</header>
<p class="sub">${sub}</p>`
}

/** El envoltorio HTML comun. `estiloExtra` es lo propio de cada pantalla. */
function documento(titulo, estiloExtra, cuerpo) {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapar(titulo)} — SPACE OS</title>
<meta name="robots" content="noindex,nofollow">
<style>${ESTILO}${estiloExtra}</style></head>
<body>
${cuerpo}
</body></html>`
}

/**
 * Fecha corta y legible en es-MX, para no obligar a quien mira el panel a
 * descifrar un ISO crudo (`2026-09-22T10:00:00.000Z`). Es un panel que lee
 * una PERSONA para decidir a quien atender (pasada visual del 23/09); esa
 * cadena obliga a descifrarla en la cabeza.
 *
 * Si el valor no es una fecha valida se devuelve TAL CUAL, sin fallar en
 * silencio a una cadena vacia: la instancia mando lo que mando, y esconder el
 * dato es peor que enseñarlo crudo. Quien lo llame sigue pasandolo por
 * `escapar()`, igual que cualquier otro texto que venga de una instancia.
 */
export function fechaLegible(iso) {
  if (iso === null || iso === undefined || iso === '') return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** La celda de Space Eyes de una instancia, con la orden para cambiarlo. */
function celdaModulo(nombre, modulosDeInstancia, pidio = false) {
  // Pidió activarlo desde la demostración: es lo primero que hay que ver.
  if (pidio) {
    const orden = ordenPara(nombre, 'space-eyes', true)
    return `<td class="hay-pendientes" title="${escapar(`Pidió activar Space Eyes. Para activarlo: ${orden}`)}">pidió activación</td>`
  }
  const { licencia, modulos } = modulosDeInstancia(nombre)
  if (!licencia) return '<td class="sub" title="Sin licencia en el padre: manda el alta (--con-eyes)">—</td>'
  if (modulos === null) {
    const orden = ordenPara(nombre, 'space-eyes', true)
    return `<td class="sub" title="${escapar(`Su licencia no dice nada: manda la configuracion de la instancia. Para fijarlo: ${orden}`)}">segun config</td>`
  }
  const activo = modulos.includes('space-eyes')
  const orden = ordenPara(nombre, 'space-eyes', !activo)
  return `<td title="${escapar(`Para ${activo ? 'desactivarlo' : 'activarlo'}: ${orden}`)}">${activo ? 'activo' : 'no'}</td>`
}

/** La página. Todo lo que viene de una instancia pasa por `escapar()`. */
export function pagina(filas, usuario, modulosDeInstancia = modulosDe, solicitudes = []) {
  const pidieron = new Set(solicitudes.map((s) => s.nombre))
  // Space Eyes se vende aparte (ADR 0041, etapa 4): se ve aqui si la licencia
  // que el padre le entrega a cada instancia lo trae. Cambiarlo es firmar con
  // modulo.mjs (el panel no tiene credenciales): el titulo de la celda da la
  // orden exacta. No es parte de COLUMNAS: eso es lo que REPORTA la instancia.
  const encabezados = COLUMNAS.map((c) => `<th>${escapar(c)}</th>`).join('') + '<th>space eyes</th>'
  const cuerpo = filas
    .map((f) => {
      const celdas = COLUMNAS.map((c) => {
        // La clase sale del estado, que es un valor NUESTRO (`clasificar()`),
        // no del texto que mande la instancia.
        const clase = c === 'estado' ? ` class="${escapar(f.estado)}"` : ''
        // La fecha es lo unico que no se pinta crudo: `celdaFecha()` deja el
        // valor exacto en el `datetime` y ensena la version corta.
        const valor = c === 'fecha' ? celdaFecha(f[c]) : escapar(f[c])
        return `<td${clase}>${valor}</td>`
      }).join('') + celdaModulo(f.nombre, modulosDeInstancia, pidieron.has(f.nombre))
      // Una instancia que no contesta se marca en la FILA, no solo en su celda
      // de estado: es lo que se ve sin leer, que es el trabajo de esta tabla.
      const fila = `<tr${f.estado === 'sin-respuesta' ? ' class="atencion"' : ''}>${celdas}</tr>`

      // El motivo va en una sub-fila a ancho completo y NO en una celda: es una
      // frase, y en una celda estrecha se lee mal. Mismo criterio que el
      // terminal, que ya los imprime debajo de la tabla por la misma razón.
      //
      // Una instancia al día no trae motivo, así que no pinta nada: el silencio
      // es la señal de que está bien.
      if (!f.motivo) return fila
      const visto = f.ultimaVezBien ? ' · ultima vez bien ' + celdaFecha(f.ultimaVezBien) : ''
      return (
        fila +
        `\n<tr class="motivo"><td colspan="${COLUMNAS.length + 1}">${escapar(f.motivo)}${visto}</td></tr>`
      )
    })
    .join('\n')

  // Lo que hay que atender, contado y arriba del todo: entrar y tener que
  // recorrer la tabla con el dedo para saber si hay algo roto es el trabajo
  // que esta linea ahorra. Y si no hay nada, no se pinta de rojo --- el
  // silencio tambien es una respuesta.
  const sinRespuesta = filas.filter((f) => f.estado === 'sin-respuesta').length
  const rezagadas = filas.filter((f) => f.estado === 'rezagada').length
  const alarma =
    sinRespuesta > 0
      ? `<span class="cifra-roja">${escapar(sinRespuesta)} sin responder</span>`
      : '<span class="cifra">todas responden</span>'
  const atrasadas =
    rezagadas > 0 ? ` · <span class="cifra-ambar">${escapar(rezagadas)} rezagada(s)</span>` : ''

  return documento(
    'Flota',
    '',
    `${cabecera(
      'Flota',
      'flota',
      `<span class="cifra">${escapar(filas.length)}</span> instancia(s) · ${alarma}${atrasadas} · consultado ahora · ${escapar(usuario?.email ?? '')}`,
    )}
${avisoDeSolicitudes(solicitudes)}<div class="marco"><table><thead><tr>${encabezados}</tr></thead>
<tbody>
${cuerpo}
</tbody></table></div>
<footer>Se consulta a cada instancia al cargar la página. Una instancia que no
responde sale como <b>sin-respuesta</b> y no rompe la tabla.</footer>`,
  )
}

/**
 * Las empresas que pidieron Space Eyes desde la demostración, arriba de todo y
 * con la orden exacta para activarlo (se firma con la frase de paso, por eso
 * el panel no lo hace solo). Sin solicitudes no se pinta nada. Todo lo que
 * viene de la instancia pasa por `escapar()`.
 */
export function avisoDeSolicitudes(solicitudes) {
  if (!solicitudes?.length) return ''
  const filas = solicitudes
    .map(
      (s) => `<tr><td>${escapar(s.nombre)}</td><td>${escapar(s.dominio)}</td><td>${escapar(s.folio ?? '')}</td>
    <td>${escapar(fechaLegible(s.creado_en))}</td><td><code>${escapar(ordenPara(s.nombre, 'space-eyes', true))}</code></td></tr>`,
    )
    .join('\n')
  return `<div class="marco solicitudes"><p><b>Solicitudes de activación de Space Eyes</b> · <span class="cifra-ambar">${escapar(solicitudes.length)}</span> empresa(s) lo pidieron desde la demostración. Al activarlo, cierra su ticket en <a href="/flota/tickets/">Tickets</a>.</p>
<table><thead><tr><th>empresa</th><th>dominio</th><th>folio</th><th>pedido</th><th>para activarlo</th></tr></thead>
<tbody>
${filas}
</tbody></table></div>
`
}

/**
 * Los estados de un ticket que el PATCH del panel puede fijar. Lista cerrada
 * y en el mismo orden que el contrato del ADR 0038 (T6/T11).
 */
const ESTADOS_TICKET = ['ABIERTO', 'EN_PROCESO', 'RESUELTO', 'CERRADO']

/**
 * La pantalla de tickets (T9, ADR 0038; el formulario de contestar es T12).
 *
 * `respuestas` es lo que dejó `respuestasDeTickets()` (T9, red): una por
 * instancia, `{ nombre, dominio, tickets }` si contestó o
 * `{ nombre, dominio, motivo }` si no. El resumen —pendientes, total,
 * estado— sale de `filasDeTickets()` (T8, lógica ya probada): **no se
 * recuenta aquí**.
 *
 * ─── El texto del ticket lo escribe un TERCERO ────────────────────────────
 * Folio, tenant, asunto, cuerpo y el motivo de un fallo de red son texto que
 * puso el dueño de la instancia, no SPACE OS. Pasan TODOS por `escapar()`,
 * igual que en `pagina()`: pintarlos crudos es XSS en el panel de AS OOH con
 * un cliente como atacante.
 *
 * ─── La distinción que el ADR marca por escrito ───────────────────────────
 * Una instancia `sin-respuesta` trae `pendientes`/`total` en `null` — nunca
 * en `0`, que es lo que también traería una instancia `ok` sin tickets.
 * Confundir esas dos filas es el mismo error que este proyecto ya penalizó
 * con el panel de versiones ("Sale SIEMPRE con 0", `estado.mjs`): aquí la
 * muda pinta "sin dato" con su propia clase, nunca un cero.
 *
 * ─── `csrf` y `aviso` (T12) ────────────────────────────────────────────────
 * `csrf` es el valor de la cookie `flota_csrf` (ver `COOKIE_CSRF`), el mismo
 * patrón que `paginaAltas()`: viaja en un campo oculto de CADA formulario de
 * ticket, no uno solo, porque cada ticket contestable es su propio `<form>`.
 * `aviso`, si llega, es un mensaje para pintar arriba de todo -- lo usa
 * `contestarTicketDesdePanel()` cuando la instancia NO contestó al PATCH, y
 * es lo que impide que un fallo se repinte como si se hubiera guardado.
 */
export function paginaTickets(respuestas, usuario, csrf, aviso) {
  const filas = filasDeTickets(respuestas)
  const porNombre = new Map(respuestas.map((r) => [r.nombre, r]))

  const resumen = filas
    .map((f) => {
      const sinDato = f.estado === TICKET_SIN_RESPUESTA
      const pendientes = sinDato ? '<span class="sin-dato">sin dato</span>' : escapar(f.pendientes)
      const total = sinDato ? '<span class="sin-dato">sin dato</span>' : escapar(f.total)
      // La clase de la columna de pendientes NO es la del estado de conexion.
      // Son dos preguntas distintas: `estado` dice si la instancia contesto,
      // `hay-pendientes` dice si hay trabajo esperando. Pintarlas con la misma
      // clase hacia que un cliente con 2 tickets abiertos se viera igual de
      // verde que uno sin ninguno -- en la pantalla cuyo proposito, segun el
      // ADR 0038, es ensenar lo que hay que atender.
      const claseAtencion = sinDato ? escapar(f.estado) : f.pendientes > 0 ? 'hay-pendientes' : 'ok'
      // El carril rojo de la fila es para lo que NO CONTESTA, no para lo que
      // tiene trabajo: son las dos preguntas distintas de siempre. Una
      // instancia con dos tickets abiertos esta sana; una muda, no.
      const fila = `<tr${sinDato ? ' class="atencion"' : ''}>
    <td>${escapar(f.nombre)}</td><td>${escapar(f.dominio)}</td>
    <td class="${claseAtencion}">${pendientes}</td>
    <td class="${escapar(f.estado)}">${total}</td>
    <td class="${escapar(f.estado)}">${escapar(f.estado)}</td>
  </tr>`
      // Igual que en pagina(): sin motivo no se pinta nada, el silencio es la
      // señal de que esa instancia está bien.
      if (!f.motivo) return fila
      return fila + `\n<tr class="motivo"><td colspan="5">${escapar(f.motivo)}</td></tr>`
    })
    .join('\n')

  // El detalle por ticket solo existe para quien SÍ contestó: una instancia
  // sin-respuesta no tiene tickets que enseñar, tiene un motivo, y ese ya
  // salió en la sub-fila de arriba.
  const detalle = filas
    .filter((f) => f.estado === TICKET_OK && (porNombre.get(f.nombre)?.tickets?.length ?? 0) > 0)
    .map((f) => {
      const filasTicket = porNombre
        .get(f.nombre)
        .tickets.map((t) => {
          // La distincion que la pasada visual del 23/09 encontro que faltaba:
          // sin esto, quien mira la pantalla no sabe si ya contesto y
          // responde dos veces. `respuesta` la escribe AS OOH, no el cliente,
          // pero pasa por `escapar()` igual -- el dia que alguien pegue ahi un
          // fragmento del correo del cliente, el origen deja de ser de
          // confianza sin que nadie lo note.
          const contestado = t.respuesta !== null && t.respuesta !== undefined && t.respuesta !== ''
          const celdaRespuesta = contestado
            ? `Contestado · ${escapar(fechaLegible(t.respondido_en))}`
            : 'Sin responder'
          // Una sub-fila aparte para el texto de la respuesta, igual que
          // `cuerpo-ticket`: es un párrafo, no una celda estrecha, y solo
          // existe si de verdad hay respuesta que enseñar.
          const filaRespuesta = contestado
            ? `\n  <tr class="respuesta-ticket"><td colspan="7">${escapar(t.respuesta)}</td></tr>`
            : ''
          // El formulario para contestar (T12). Va con el resto del detalle
          // porque solo existe para tickets de una instancia que SÍ contestó
          // -- una instancia muda no tiene a quién mandarle el PATCH.
          //
          // `respuesta` vuelve ESCAPADA dentro del `<textarea>` aunque ya la
          // haya escrito AS OOH: el día que alguien pegue ahí un fragmento
          // del correo de un cliente, el origen deja de ser de confianza sin
          // que nadie lo note. Mismo criterio que la sub-fila de solo lectura
          // de arriba.
          //
          // ─── `respuesta_previa`, y el salto de linea pegado al <textarea> ──
          // El campo oculto lleva la respuesta TAL COMO ESTABA al pintar la
          // pantalla, y es lo unico que permite a `contestarTicketDesdePanel()`
          // saber si quien pulsa Guardar la cambio o solo movio el estado.
          // Sin el, mover el estado reenviaba la respuesta vieja y la instancia
          // sellaba `respondido_en = now()`: el cliente veia una fecha de
          // respuesta falsa.
          //
          // Y el salto de linea justo despues de `<textarea ...>` NO es
          // formato: el parser de HTML se come el primero, asi que una
          // respuesta que EMPIECE por salto de linea volveria recortada y se
          // veria como «cambiada» sin que nadie tocara nada. Se pone uno de
          // sobra para que lo que vuelve sea exactamente lo que se pinto.
          //
          // ─── Y un ticket CERRADO no pinta formulario ──────────────────────
          // El guard de verdad esta en la instancia (`tickets-repo.ts`: el
          // `where` del update refuse tocar un CERRADO). Esto NO es una
          // segunda cerradura --- una pantalla no puede serlo--- es no
          // invitar a nadie a escribir una respuesta que la instancia va a
          // rechazar con un 409 y que se pierde al pulsar Guardar.
          //
          // Y se DICE que esta cerrado en vez de dejar el hueco: un espacio
          // en blanco donde los demas tickets tienen su recuadro se lee como
          // un fallo de la pantalla, que es justo la confusion que este
          // repositorio ya pago tres veces con entornos que "se ven rotos"
          // sin estarlo. Aqui es una decision, y tiene que verse como tal.
          //
          // Solo CERRADO: RESUELTO sigue siendo editable a proposito --- es
          // una hipotesis de AS OOH, y el cliente puede volver con un «pues
          // sigue pasando».
          const opcionesEstado = ESTADOS_TICKET.map(
            (e) => `<option value="${e}"${e === t.estado ? ' selected' : ''}>${e}</option>`,
          ).join('')
          const formulario = t.estado === 'CERRADO'
            ? `
  <tr class="ticket-cerrado"><td colspan="7">Cerrado: ya no admite respuesta ni cambio de estado.</td></tr>`
            : `
  <tr class="formulario-ticket"><td colspan="7"><form class="contestar" method="POST" action="/flota/tickets/">
    <input type="hidden" name="csrf" value="${escapar(csrf)}">
    <input type="hidden" name="id" value="${escapar(t.id)}">
    <input type="hidden" name="instancia" value="${escapar(f.nombre)}">
    <input type="hidden" name="dominio" value="${escapar(f.dominio)}">
    <input type="hidden" name="respuesta_previa" value="${escapar(t.respuesta)}">
    <label>Respuesta<textarea name="respuesta" rows="2">
${escapar(t.respuesta)}</textarea></label>
    <label>Estado<select name="estado">${opcionesEstado}</select></label>
    <button type="submit">Guardar</button>
  </form></td></tr>`
          // `estado` y `prioridad` los escribe la instancia, asi que la clase
          // se compone con `escapar()` igual que el texto: no puede salirse
          // del atributo. Si trae un valor raro, el nombre de clase no existe
          // en la hoja y la celda sale sin adorno --- que es lo correcto: no
          // se inventa un color para un estado que no conocemos.
          // La solicitud de Space Eyes lleva la orden para activarlo junto al asunto.
          const activacion = esSolicitudDeActivacion(t)
            ? `<br><span class="hay-pendientes">Para activarlo: <code>${escapar(ordenPara(f.nombre, 'space-eyes', true))}</code></span>`
            : ''
          return `<tr>
    <td>${escapar(t.folio)}</td><td>${escapar(t.tenant_id)}</td><td>${escapar(t.asunto)}${activacion}</td>
    <td class="estado-${escapar(t.estado)}">${escapar(t.estado)}</td><td class="prio-${escapar(t.prioridad)}">${escapar(t.prioridad)}</td><td>${escapar(fechaLegible(t.creado_en))}</td>
    <td class="${contestado ? 'contestado' : 'sin-contestar'}">${celdaRespuesta}</td>
  </tr>
  <tr class="cuerpo-ticket"><td colspan="7">${escapar(t.cuerpo)}</td></tr>${filaRespuesta}${formulario}`
        })
        .join('\n')
      // El titulo de cada instancia lleva SU cuenta: al bajar al detalle, la
      // pantalla sigue diciendo cuanto falta por atender ahi sin tener que
      // volver arriba a la tabla de resumen.
      const cuenta =
        f.pendientes > 0
          ? `<span class="sub">${escapar(f.pendientes)} de ${escapar(f.total)} sin resolver</span>`
          : `<span class="sub">${escapar(f.total)} ticket(s), ninguno pendiente</span>`
      return `<h2>${escapar(f.nombre)} ${cuenta}</h2>
<div class="marco"><table><thead><tr><th>folio</th><th>tenant</th><th>asunto</th><th>estado</th><th>prioridad</th><th>creado</th><th>respuesta</th></tr></thead>
<tbody>
${filasTicket}
</tbody></table></div>`
    })
    .join('\n')

  // La suma de lo que hay que atender, arriba del todo. Se calcula sobre las
  // filas que SI trajeron cuenta: una instancia muda aporta `null`, no 0, y
  // sumarla como cero es exactamente la confusion que el ADR 0038 prohibe.
  const pendientesTotales = filas
    .filter((f) => f.estado !== TICKET_SIN_RESPUESTA)
    .reduce((n, f) => n + (Number(f.pendientes) || 0), 0)
  const mudas = filas.filter((f) => f.estado === TICKET_SIN_RESPUESTA).length
  const porAtender =
    pendientesTotales > 0
      ? `<span class="cifra-ambar">${escapar(pendientesTotales)} sin resolver</span>`
      : '<span class="cifra">nada pendiente</span>'
  const sinDatoDe =
    mudas > 0 ? ` · <span class="cifra-roja">${escapar(mudas)} sin responder</span>` : ''

  const estiloTickets = `
  form.contestar { margin: .45rem 0 .9rem; display: grid; gap: .45rem; max-width: 34rem }
  form.contestar label { display: grid; gap: .2rem; font-size: 11px; text-transform: uppercase;
    letter-spacing: .05em; color: var(--tenue); font-weight: 600 }
  form.contestar textarea, form.contestar select {
    font: inherit; text-transform: none; letter-spacing: normal; font-weight: 400;
    padding: .45rem .55rem; border: 1px solid var(--linea); border-radius: 5px;
    background: var(--fondo); color: var(--texto);
  }
  form.contestar textarea { resize: vertical; min-height: 3.4rem }
  form.contestar select { justify-self: start; min-width: 11rem }
  form.contestar button {
    font: inherit; font-weight: 600; padding: .45rem 1.1rem; border: 0; border-radius: 5px;
    background: var(--azul); color: #fff; cursor: pointer; justify-self: start;
  }
  form.contestar button:hover { filter: brightness(1.1) }
  .aviso-error {
    color: var(--rojo); background: var(--rojo-fondo); border: 1px solid var(--rojo);
    padding: .6rem .9rem; border-radius: 6px; margin: 0 0 1.2rem; font-weight: 600;
  }
  tr.ticket-cerrado td { color: var(--tenue); font-style: italic }
`

  return documento(
    'Tickets',
    estiloTickets,
    `${cabecera(
      'Tickets',
      'tickets',
      `<span class="cifra">${escapar(filas.length)}</span> instancia(s) · ${porAtender}${sinDatoDe} · ${escapar(usuario?.email ?? '')}`,
    )}
${aviso ? `<p class="aviso-error">${escapar(aviso)}</p>` : ''}
<div class="marco"><table><thead><tr><th>instancia</th><th>dominio</th><th>pendientes</th><th>total</th><th>estado</th></tr></thead>
<tbody>
${resumen}
</tbody></table></div>
${detalle}
<footer>Se consulta a cada instancia al cargar la página. Una instancia que NO
CONTESTA sale <b>sin-respuesta</b> con "sin dato" en pendientes y total — nunca
0, que también diría una instancia al día sin tickets.</footer>`,
  )
}

const SIN_CACHE = {
  'content-type': 'text/html; charset=utf-8',
  // Un panel de estado cacheado dice que todo va bien cuando ya no va bien.
  'cache-control': 'no-store, no-cache, must-revalidate',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'",
}

/** Respuesta única para todo lo que no entra. Sin motivo dentro: ver abajo. */
function noAutorizado() {
  return {
    status: 401,
    cabeceras: SIN_CACHE,
    // El motivo NO se le cuenta al visitante: distinguir «sin sesión» de «sin
    // permiso» le confirma a quien prueba si acertó con la cookie. Al registro
    // sí va, que es donde sirve.
    cuerpo: '<!doctype html><meta charset="utf-8"><title>401</title><p>No autorizado.',
  }
}

/**
 * Decide una petición entera.
 *
 * `peticion`: `{ metodo, ruta, cookie }`.
 * `deps`: `{ verificar, obtenerFilas, registrar }` — entran por parámetro para
 * poder probar esto sin red, sin puerto y sin PADRE.
 */
export async function manejar(peticion, deps) {
  const { metodo = 'GET', ruta = '/', cookie, origen, csrf, cuerpo } = peticion
  const {
    verificar,
    obtenerFilas,
    obtenerRespuestasTickets,
    contestarTicket,
    registrar = () => {},
    listarSolicitudes,
    crearSolicitud,
    origenEsperado,
  } = deps

  const esFlota = RUTAS.includes(ruta)
  const esAltas = RUTAS_ALTAS.includes(ruta)
  const esTickets = RUTAS_TICKETS.includes(ruta)
  const esSolicitudes = RUTAS_SOLICITUDES.includes(ruta)
  if (!esFlota && !esAltas && !esTickets && !esSolicitudes) {
    return { status: 404, cabeceras: SIN_CACHE, cuerpo: '<!doctype html><meta charset="utf-8"><title>404</title><p>No existe.' }
  }
  const esAltaNueva = esAltas && metodo === 'POST'
  // El formulario de la T12: un POST aqui contesta UN ticket (o mueve su
  // estado) en la instancia del cliente. Mismo criterio que `esAltaNueva`:
  // el metodo se admite ANTES de saber si trae CSRF valido, porque el
  // rechazo por CSRF es un 403 -- lo decide `contestarTicketDesdePanel()`,
  // no este guard de metodo.
  const esTicketContestar = esTickets && metodo === 'POST'
  if (metodo !== 'GET' && !esAltaNueva && !esTicketContestar) {
    return { status: 405, cabeceras: { ...SIN_CACHE, allow: 'GET' }, cuerpo: '<!doctype html><meta charset="utf-8"><title>405</title><p>Solo GET.' }
  }

  const acceso = await verificar(cookie)
  registrar({
    cuando: new Date().toISOString(),
    permitido: !!acceso.permitido,
    usuario: acceso.usuario?.email ?? null,
    motivo: acceso.motivo ?? null,
    ruta,
    metodo,
  })

  // Se deniega ANTES de consultar: no hay por que ir a tocar los servidores de
  // los clientes para acabar contestando 401.
  if (!acceso.permitido) {
    // El módulo del padre pregunta con fetch: un 401 en JSON, no una página.
    if (esSolicitudes) return { status: 401, cabeceras: { ...SIN_CACHE, 'content-type': 'application/json' }, cuerpo: '{"error":"no autorizado"}' }
    return noAutorizado()
  }

  if (esSolicitudes) {
    const respuestas = obtenerRespuestasTickets ? await obtenerRespuestasTickets().catch(() => null) : null
    const cuerpo = respuestas === null
      ? { solicitudes: [], error: 'no se pudo consultar a las instancias' }
      : {
          solicitudes: solicitudesDeActivacion(respuestas).map((s) => ({
            ...s,
            orden: ordenPara(s.nombre, 'space-eyes', true),
          })),
        }
    return { status: 200, cabeceras: { ...SIN_CACHE, 'content-type': 'application/json' }, cuerpo: JSON.stringify(cuerpo) }
  }

  if (esAltaNueva) return await pedirAlta({ origen, csrf, cookie, cuerpo }, { crearSolicitud, origenEsperado, acceso, registrar })

  if (esAltas) {
    const solicitudes = (await listarSolicitudes?.()) ?? []
    // Se reutiliza el que ya tenga; si no, se crea y se manda con la respuesta.
    const token = tokenDeCookie(cookie, COOKIE_CSRF) || randomUUID()
    const cabeceras = {
      ...SIN_CACHE,
      'set-cookie': `${COOKIE_CSRF}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax`,
    }
    return { status: 200, cabeceras, cuerpo: paginaAltas(solicitudes, acceso.usuario, token, zonasDelEntorno()) }
  }

  if (esTicketContestar) {
    return await contestarTicketDesdePanel(
      { origen, csrf, cookie, cuerpo },
      { contestarTicket, origenEsperado, acceso, registrar, obtenerRespuestasTickets },
    )
  }

  if (esTickets) {
    const respuestas = await obtenerRespuestasTickets()
    // Mismo patron que `esAltas` arriba: se reutiliza la cookie si ya la
    // trae, y si no se crea -- es la MISMA cookie `flota_csrf` de toda la
    // pagina, no una nueva por ruta, asi que un formulario abierto en
    // `/flota/altas/` y otro en `/flota/tickets/` no se invalidan entre si.
    const token = tokenDeCookie(cookie, COOKIE_CSRF) || randomUUID()
    const cabeceras = {
      ...SIN_CACHE,
      'set-cookie': `${COOKIE_CSRF}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax`,
    }
    return { status: 200, cabeceras, cuerpo: paginaTickets(respuestas, acceso.usuario, token) }
  }

  // La lista de empresas pregunta también por los tickets, solo para avisar
  // de las solicitudes de activación de Space Eyes. Si esa consulta falla, la
  // lista sale igual (sin aviso): no puede tumbar la pantalla principal.
  const [filas, respuestas] = await Promise.all([
    obtenerFilas(),
    obtenerRespuestasTickets ? obtenerRespuestasTickets().catch(() => []) : [],
  ])
  return {
    status: 200,
    cabeceras: SIN_CACHE,
    cuerpo: pagina(filas, acceso.usuario, undefined, solicitudesDeActivacion(respuestas)),
  }
}

/**
 * Finales de linea a `\n`, y nada mas.
 *
 * Un `<textarea>` se envia con **CRLF**: lo manda el navegador asi por el
 * formato de los formularios, no por lo que se tecleo. Lo que hay guardado en
 * la instancia lleva `\n`. Comparando en crudo, CUALQUIER respuesta de dos
 * lineas se veria siempre como cambiada --- y con eso el arreglo de
 * `respuesta_previa` no serviria de nada justo en los tickets con mas texto,
 * que son los que mas importan.
 */
export function normalizarSaltos(texto) {
  return String(texto).replace(/\r\n/g, '\n')
}

/** El valor de una cookie por nombre exacto. Mismo criterio que `acceso.mjs`. */
export function tokenDeCookie(cabecera, nombre) {
  if (!cabecera) return ''
  for (const parte of String(cabecera).split(';')) {
    const t = parte.trim()
    const i = t.indexOf('=')
    if (i > 0 && t.slice(0, i).trim() === nombre) return t.slice(i + 1).trim()
  }
  return ''
}

/**
 * Un POST aqui CREA UNA MAQUINA y empieza a cobrarse. Tres cerrojos, y hacen
 * falta los tres:
 *
 *  1. Sesion con permiso -- ya comprobado arriba.
 *  2. `Origin` del propio sitio. Corta el caso en que otra pagina manda el
 *     formulario con tu sesion puesta.
 *  3. El token del formulario coincide con la cookie `spaces_csrf` (doble
 *     envio). La cookie de sesion es `sameSite: lax`, asi que un POST cruzado ya
 *     no la llevaria: esto es la segunda cerradura, no la unica.
 */
async function pedirAlta(entrada, ctx) {
  const { origen, csrf, cookie, cuerpo } = entrada
  const { crearSolicitud, origenEsperado, acceso, registrar } = ctx

  // «Si VIENE y no coincide, rechaza» -- no «si no coincide». Una cabecera
  // ausente no es prueba de nada, y en un envio de formulario del MISMO sitio
  // varios navegadores NO mandan `Origin`. Rechazar por su ausencia rompia el
  // caso legitimo: medido el 2026-09-05 con el panel ya desplegado, y el propio
  // registro lo dijo -- `origen ajeno: null`.
  // `Origin: null` es un valor REAL que manda el navegador cuando el origen es
  // «opaco», y es una cadena: existe. Vale como ausente, porque no dice de donde
  // viene nada. Medido el 2026-09-05, al tercer intento con este mismo cerrojo.
  const origenDice = origen && origen !== 'null' ? origen : null
  if (origenEsperado && origenDice && origenDice !== origenEsperado) {
    registrar({ cuando: new Date().toISOString(), permitido: false, motivo: `origen ajeno: ${origenDice}`, ruta: '/flota/altas/' })
    return { status: 403, cabeceras: SIN_CACHE, cuerpo: '<!doctype html><meta charset="utf-8"><title>403</title><p>Peticion rechazada.' }
  }

  const esperado = tokenDeCookie(cookie, COOKIE_CSRF)
  if (!csrf || !esperado || csrf !== esperado) {
    registrar({ cuando: new Date().toISOString(), permitido: false, motivo: 'csrf', ruta: '/flota/altas/' })
    return { status: 403, cabeceras: SIN_CACHE, cuerpo: '<!doctype html><meta charset="utf-8"><title>403</title><p>Peticion rechazada.' }
  }

  const datos = Object.fromEntries(CAMPOS.map((c) => [c, cuerpo?.[c]]))
  // Una casilla sin marcar no llega en el formulario: eso es "no".
  for (const c of CAMPOS_OPCIONALES) datos[c] = cuerpo?.[c] === 'si' ? 'si' : 'no'
  // El dominio en blanco se rellena con `<instancia>.<zona por omision>`, para
  // que crear un hijo «como ensayo4» sea un solo campo y el registro A lo ponga
  // el ejecutor solo. Un dominio escrito se respeta TAL CUAL: puede ser el del
  // owner, que es el caso normal del modelo. Ver `dominioDeAlta()`.
  datos.dominio = dominioDeAlta(datos, zonasDelEntorno())
  const v = validarSolicitud(datos)
  if (!v.ok) {
    return {
      status: 400,
      cabeceras: SIN_CACHE,
      cuerpo: `<!doctype html><meta charset="utf-8"><title>400</title><h1>No se pidio el alta</h1><ul>${v.errores
        .map((e) => `<li>${escapar(e)}</li>`)
        .join('')}</ul><p><a href="/flota/altas/">Volver</a>`,
    }
  }

  await crearSolicitud(datos, acceso.usuario?.email ?? null)
  // 303 y no 200: recargar la pagina despues de un POST no puede pedir OTRA
  // maquina.
  return { status: 303, cabeceras: { ...SIN_CACHE, location: '/flota/altas/' }, cuerpo: '' }
}

/**
 * Un POST aqui contesta UN ticket (y/o mueve su estado) en la instancia del
 * cliente. Mismos dos cerrojos que `pedirAlta()`, copiados a proposito y por
 * la misma razon (Origin, y CSRF de doble envio contra la MISMA cookie
 * `flota_csrf`): quien ya tiene sesion en el panel puede mandar este POST, y
 * otra pagina no puede hacerlo hablar en su nombre.
 *
 * ─── Lo que distingue esto de `pedirAlta()`, y es lo que mas importa aqui ──
 * Un alta que falla es una solicitud que se queda en la cola -- nada se
 * pierde. Un PATCH que falla es una respuesta que alguien ACABA DE ESCRIBIR.
 * Por eso el exito y el fallo NO pueden compartir el mismo camino:
 *
 *   - exito: 303 a `/flota/tickets/` -- recargar no puede reenviar el mismo
 *     PATCH, igual que en `pedirAlta()`.
 *   - fallo: se queda EN ESTA peticion (no redirige), con `aviso` puesto en
 *     `paginaTickets()`. Si esto redirigiera igual que el exito, quien
 *     escribio la respuesta veria la pantalla de siempre y creeria que se
 *     guardo -- el fallo silencioso que este proyecto ya penalizo.
 */
async function contestarTicketDesdePanel(entrada, ctx) {
  const { origen, csrf, cookie, cuerpo } = entrada
  const { contestarTicket, origenEsperado, acceso, registrar, obtenerRespuestasTickets } = ctx

  // Mismo criterio que `pedirAlta()`: «si VIENE y no coincide, rechaza», no
  // «si no coincide» -- ver el comentario de alli, mismo cerrojo.
  const origenDice = origen && origen !== 'null' ? origen : null
  if (origenEsperado && origenDice && origenDice !== origenEsperado) {
    registrar({ cuando: new Date().toISOString(), permitido: false, motivo: `origen ajeno: ${origenDice}`, ruta: '/flota/tickets/' })
    return { status: 403, cabeceras: SIN_CACHE, cuerpo: '<!doctype html><meta charset="utf-8"><title>403</title><p>Peticion rechazada.' }
  }

  const esperado = tokenDeCookie(cookie, COOKIE_CSRF)
  if (!csrf || !esperado || csrf !== esperado) {
    registrar({ cuando: new Date().toISOString(), permitido: false, motivo: 'csrf', ruta: '/flota/tickets/' })
    return { status: 403, cabeceras: SIN_CACHE, cuerpo: '<!doctype html><meta charset="utf-8"><title>403</title><p>Peticion rechazada.' }
  }

  const id = String(cuerpo?.id ?? '').trim()
  // `instancia.dominio` sale del formulario y es dato del NAVEGADOR: NO es la
  // frontera de confianza. El `contestarTicket` de verdad, cableado en
  // `crearServidorPanel()`, es `contestarTicketDeConfianza()`, que ignora
  // este campo y resuelve el dominio real desde el inventario por `nombre` --
  // ver su comentario. Aqui viaja solo para que un doble de pruebas pueda
  // afirmar que el formulario se leyo bien.
  const instancia = { nombre: String(cuerpo?.instancia ?? ''), dominio: String(cuerpo?.dominio ?? '') }
  const respuestaTexto = normalizarSaltos(String(cuerpo?.respuesta ?? ''))
  const respuestaPrevia = normalizarSaltos(String(cuerpo?.respuesta_previa ?? ''))
  const estadoNuevo = String(cuerpo?.estado ?? '')
  // Lista blanca de claves, igual que `paraElPanel()` en `route.ts`: el
  // cuerpo NO se reenvia tal cual, se reconstruye campo a campo.
  //
  // ─── `respuesta` viaja SOLO si cambio de verdad ──────────────────────────
  // El <textarea> viene precargado y el <select> manda valor siempre, asi que
  // abrir un ticket YA contestado, cambiar solo el estado y pulsar Guardar
  // reenviaba la respuesta vieja tal cual. La instancia no puede distinguir
  // eso de una respuesta nueva --- `tickets-repo.ts` escribe
  // `respondido_en = now()` en cuanto llega el campo, y hace bien: escribe lo
  // que le mandan--- asi que el cliente acababa viendo «Respuesta de AS OOH»
  // con la fecha de hoy para algo escrito tres dias antes. El arreglo va
  // AQUI, que es donde esta la mentira.
  //
  // `respuesta_previa` es un campo del NAVEGADOR, y se le concede exactamente
  // una cosa: decir que habia en la pantalla al abrirla, que es lo unico que
  // puede saber. Manipularlo o quitarlo no escribe texto que nadie tecleo ni
  // cambia a donde va el PATCH (eso lo decide el inventario, en
  // `contestarTicketDeConfianza()`): en el peor caso se vuelve al
  // comportamiento anterior, mandar la respuesta siempre.
  const cambios = { id }
  if (respuestaTexto.trim() !== '' && respuestaTexto !== respuestaPrevia) {
    cambios.respuesta = respuestaTexto
  }
  if (estadoNuevo.trim() !== '') cambios.estado = estadoNuevo

  // El guard mira el NOMBRE, no el dominio. `contestarTicketDeConfianza()`
  // ignora a proposito el `dominio` del formulario --- resuelve el real por
  // `nombre` contra el inventario, que es lo que cierra la fuga de token---,
  // asi que exigir aqui un campo que despues no decide nada ataba el camino
  // feliz a un input oculto: quitarlo por limpieza habria puesto toda la
  // pantalla en 502 sin que nada lo delatara.
  const resultado =
    id && instancia.nombre
      ? await contestarTicket(instancia, cambios)
      : { ok: false, motivo: 'falta el id del ticket o el nombre de la instancia' }

  if (resultado.ok) {
    return { status: 303, cabeceras: { ...SIN_CACHE, location: '/flota/tickets/' }, cuerpo: '' }
  }

  // El fallo SI se anota: al registro, no al visitante a secas -- aqui el
  // visitante tambien lo ve, porque es quien tiene que saber que reintentar.
  registrar({ cuando: new Date().toISOString(), permitido: true, motivo: `PATCH no llego: ${resultado.motivo}`, ruta: '/flota/tickets/' })

  const respuestas = await obtenerRespuestasTickets()
  return {
    status: 502,
    cabeceras: SIN_CACHE,
    cuerpo: paginaTickets(respuestas, acceso.usuario, esperado, `No se guardo: ${resultado.motivo}`),
  }
}

/**
 * Que le pasa a esta alta, en una linea y en cristiano.  (A2.4, ADR 0029)
 *
 * Con la maquina de estados hay CINCO sitios donde pararse en vez de dos, y esa
 * es la consecuencia negativa que el ADR declara y que se paga aqui: **el nombre
 * del estado no le dice a nadie que hacer**. «esperando-dns» no distingue entre
 * «el owner todavia no lo ha apuntado» —normal, hay que esperar— y «lo apunto a
 * otra maquina» —no se arregla solo y va a esperar para siempre—.
 *
 * Nunca lanza y siempre devuelve texto: esto se pinta en una pantalla, y una
 * solicitud rara no puede dejarla en blanco.
 */
export function resumenDeAlta(s = {}) {
  const partes = []
  const intentos = Number(s.intentos) || 0

  switch (s.estado) {
    case 'pendiente':
      partes.push('en la cola; el ejecutor la toma en la siguiente pasada')
      break
    case 'en-curso':
      partes.push('creando la maquina e instalando; tarda unos seis minutos')
      break
    case 'esperando-dns':
      if (s.dnsOtraIp) {
        partes.push(
          `el DNS resuelve a ${s.dnsOtraIp}, que es OTRA maquina, y no a ${s.ip ?? 'la suya'}. ` +
            'Esto no se arregla solo: hay que corregir el registro',
        )
      } else {
        partes.push(
          `esperando el DNS: el owner tiene que apuntar ${s.dominio ?? 'su dominio'} a ${s.ip ?? 'la IP'}`,
        )
      }
      break
    case 'emitiendo-cert':
      partes.push(`pidiendo el certificado (intento ${Math.max(intentos, 1)} de 3 en esta hora)`)
      break
    case 'cert-agotado':
      partes.push(
        `se agotaron los ${intentos || 3} intentos de certificado de esta hora. ` +
          'NO se reintenta solo: lo tiene que mirar una persona',
      )
      break
    case 'lista':
      partes.push('sirviendo con certificado — TODAVIA le falta la primera empresa, que es un paso a mano')
      break
    case 'fallida': {
      const ultimo = (s.historial ?? []).filter((h) => h.estado === 'fallida').pop()
      const motivo = ultimo?.error ?? (ultimo?.codigo !== undefined ? `codigo ${ultimo.codigo}` : null)
      partes.push(motivo ? `fallo: ${motivo}` : 'fallo; el motivo esta en el registro de abajo')
      break
    }
    default:
      partes.push('')
  }

  // Y si alguna comprobacion salio rara, va detras del estado sea cual sea: una
  // instancia puede estar «lista» y tener el autoregistro abierto.
  const c = s.comprobaciones
  if (c && typeof c === 'object') {
    const esperado = { login: 200, signup: 503, 'login-post': 401 }
    const raras = Object.keys(esperado).filter((k) => c[k] !== undefined && c[k] !== esperado[k])
    if (raras.length) partes.push(`comprobaciones a revisar: ${raras.join(', ')}`)
  }

  return partes.filter(Boolean).join(' · ')
}

/** La pantalla de altas: el formulario y lo que ya se pidio. */
export function paginaAltas(solicitudes, usuario, csrf, zonas = {}) {
  // El sufijo que se sugiere. Sin zona unica no se sugiere nada y el campo
  // vuelve a ser obligatorio: `zonaPorOmision()` decide, y no adivina con dos.
  const zona = zonaPorOmision(zonas)
  const sufijo = zona ? `.${zona}` : ""
  const ejemploDominio = sufijo ? `pixeled${sufijo}` : "space-os.pixeled.com.mx"
  const SALTO = String.fromCharCode(10)
  // Las dos que no se arreglan solas y piden a una persona (ADR 0029): son las
  // unicas que llevan el carril rojo de la fila. «esperando-dns» NO lo lleva
  // --- esperar es lo normal ahi--- salvo cuando el DNS apunta a otra maquina,
  // que es el caso que no avanza nunca, y ese ya lo dice `resumenDeAlta()`.
  const atascada = (s) => s.estado === 'fallida' || s.estado === 'cert-agotado' || Boolean(s.dnsOtraIp)
  const filas = solicitudes
    .map((s) => {
      // El registro solo se pinta si LO HAY. Una sub-fila con un `<pre>` vacio
      // dejaba un hueco por cada alta recien pedida --- el mismo criterio que
      // el motivo en `pagina()`: lo que no tiene nada que decir no ocupa sitio.
      const lineas = (s.registro ?? []).map((l) => escapar(l)).join(SALTO)
      const registro = lineas
        ? `${SALTO}  <tr class="registro"><td colspan="5"><pre>${lineas}</pre></td></tr>`
        : ''
      return `<tr${atascada(s) ? ' class="atencion"' : ''}>
    <td>${escapar(s.instancia)}</td><td>${escapar(s.dominio)}</td>
    <td class="${escapar(s.estado)}">${escapar(s.estado)}</td>
    <td>${escapar(s.pedidaPor)}</td><td>${celdaFecha(s.cuando)}</td>
  </tr>
  <tr><td colspan="5" class="resumen">${escapar(resumenDeAlta(s))}</td></tr>${registro}`
    })
    .join(SALTO)

  const pendientesDeAlguien = solicitudes.filter(atascada).length
  const enMarcha = solicitudes.filter((s) => !atascada(s) && s.estado !== 'lista').length
  const atascadas =
    pendientesDeAlguien > 0
      ? `<span class="cifra-roja">${escapar(pendientesDeAlguien)} atascada(s)</span>`
      : '<span class="cifra">ninguna atascada</span>'

  const estiloAltas = `
  form.alta {
    margin: 0 0 1.6rem; display: grid; gap: .6rem; max-width: 30rem;
    background: var(--marco); border: 1px solid var(--linea); border-radius: 8px; padding: 1rem 1.1rem;
  }
  form.alta label { display: grid; gap: .2rem; font-size: 11px; text-transform: uppercase;
    letter-spacing: .05em; color: var(--tenue); font-weight: 600 }
  form.alta input {
    font: inherit; text-transform: none; letter-spacing: normal; font-weight: 400;
    padding: .45rem .55rem; border: 1px solid var(--linea); border-radius: 5px;
    background: var(--fondo); color: var(--texto);
  }
  form.alta button {
    font: inherit; font-weight: 600; padding: .5rem 1.1rem; border: 0; border-radius: 5px;
    background: var(--azul); color: #fff; cursor: pointer; justify-self: start;
  }
  form.alta button:hover { filter: brightness(1.1) }
  form.alta .sub { text-transform: none; letter-spacing: normal }
  .notas { max-width: 62ch }
  .notas code { font-size: 11.5px; background: var(--fila); padding: .05rem .3rem; border-radius: 3px }
  pre {
    margin: 0; font-size: 11px; color: var(--tenue); white-space: pre-wrap;
    background: var(--fila); border-radius: 5px; padding: .4rem .6rem;
    max-height: 13rem; overflow: auto;
  }
  pre:empty { display: none }
`

  return documento(
    'Altas',
    estiloAltas,
    `${cabecera(
      'Altas de instancia',
      'altas',
      `<span class="cifra">${escapar(solicitudes.length)}</span> solicitud(es) · ${atascadas} · ${escapar(enMarcha)} en marcha · ${escapar(usuario?.email ?? '')}`,
    )}
<form class="alta" method="POST" action="/flota/altas/">
  <input type="hidden" name="csrf" value="${escapar(csrf)}">
  <label>Nombre de la instancia<input name="instancia" required placeholder="pixeled"></label>
  <label>Dominio${sufijo ? ' <span class="sub">(en blanco = ' + escapar(sufijo) + ')</span>' : ''}<input name="dominio"${sufijo ? '' : ' required'} placeholder="${escapar(ejemploDominio)}"></label>
  <label>Correo del Dueño (su cuenta de Google)<input name="email" type="email" required></label>
  <label>Qué contrató<select name="con_eyes">
    <option value="si" selected>SPACE OS con Space Eyes (cámaras)</option>
    <option value="solo">Solo Space Eyes (la app recortada a las cámaras)</option>
    <option value="no">SPACE OS sin Space Eyes</option>
  </select> <span class="sub">— con Space Eyes: servidor de 2 GB; los equipos entran por el mismo dominio, sin otro registro</span></label>
  <button type="submit">Dar de alta</button>
</form>

<div class="notas">
<p class="sub">La region es Nueva York y el canal es <b>estable</b>: no se eligen.</p>

${
  sufijo
    ? `<p class="sub"><b>Deja el dominio en blanco</b> y se usa
<code>&lt;nombre&gt;${escapar(sufijo)}</code>: cuelga de una zona nuestra, asi que el
registro DNS lo pone el ejecutor solo y la instancia queda lista sin esperar a
nadie. Es como nacio <code>ensayo4</code>.</p>`
    : ''
}
<p class="sub">Si escribes un dominio PROPIO del owner, hace falta que exista de
verdad: registrado y con sus nameservers puestos. El alta <b>no crea la maquina</b>
mientras ningun DNS reconozca una zona para ese nombre, y despues espera a que el
owner apunte su registro A. Un dominio sin registrar no avanza nunca.</p>
</div>

<h2>Lo que ya se pidio</h2>
<div class="marco"><table><thead><tr><th>instancia</th><th>dominio</th><th>estado</th><th>pedida por</th><th>cuando</th></tr></thead>
<tbody>
${filas}
</tbody></table></div>
<footer>Una alta tarda unos seis minutos en llegar a <b>lista</b>, y despues
espera un paso a mano: la primera empresa. Las que salen en rojo <b>no avanzan
solas</b> — <b>fallida</b>, <b>cert-agotado</b> o un DNS apuntando a otra
maquina piden a una persona.</footer>`,
  )
}

/**
 * Una consulta CON su token. Sin el, `/api/version` contesta `{ok:true}` y nada
 * mas, asi que la instancia sale `sin-respuesta` -- indistinguible de una caida.
 * `estado.mjs:316` ya lo hacia asi; aqui se llamaba a `consultar()` pelado.
 */
export function consultarConToken(instancia, opciones = {}) {
  const { tokensExtra = {}, ...resto } = opciones
  // El tercer argumento NO es opcional en la practica, y su ausencia costo el
  // 2026-09-08: sin el, `tokenDe` mira SOLO el entorno del proceso y nunca
  // `/etc/space-os/flota-tokens.env`. Con eso, el panel web era el unico
  // componente que no leia el archivo hecho para el (TH-FLOTA), y toda
  // instancia dada de alta salia `sin-respuesta` -- indistinguible de una
  // caida-- mientras el CLI, que si lo lee, la enseñaba al dia.
  return consultar(instancia, { token: tokenDe(instancia.nombre, process.env, tokensExtra), ...resto })
}

/**
 * El recorrido de verdad: inventario -> consulta -> reportes -> fusion -> resumen.
 *
 * Las tres piezas entran por parametro para poder probar LA COSTURA, que es
 * donde estuvieron los tres fallos del 2026-09-04: `leerReportes()` devuelve
 * `{reportes, avisos}` y no una lista, `cargarInventario()` devuelve `canales` y
 * no `versiones`, y la consulta necesita token. Los dos primeros se pasaban mal
 * y el tercero faltaba.
 */
export async function filasDeLaFlota(opciones = {}) {
  const {
    dirEstado,
    cargar = cargarInventario,
    consultarUna = consultarConToken,
    leer = leerReportes,
    leerTokens = tokensDeArchivo,
  } = opciones
  const inventario = await cargar()
  // UNA lectura por pasada y se reparte, igual que hace el CLI: por instancia
  // serian N lecturas de un archivo que no cambia entre ellas.
  const tokensExtra = await leerTokens()
  const consultas = await Promise.all(inventario.instancias.map((i) => consultarUna(i, { tokensExtra })))
  const { reportes } = dirEstado ? await leer(dirEstado, inventario.instancias) : { reportes: [] }
  return resumen(fusionar(consultas, reportes), inventario.canales)
}

/**
 * Bajo el `basePath` de Next; mismo criterio que `RUTA_VERSION` en `estado.mjs`.
 * `/api/tickets` con `x-flota-token` es el contrato que fija T6 (ADR 0038).
 */
const RUTA_TICKETS = '/spaces-dooh/api/tickets/'

/**
 * Los tickets de UNA instancia, con su token de flota. NUNCA lanza: el fallo
 * es una entrada sin `tickets`, con `motivo`, que `filasDeTickets()` (T8)
 * convierte en la fila `sin-respuesta` — nunca en `pendientes: 0`, que es el
 * punto que el ADR 0038 marca por escrito.
 *
 * Mismo motivo que `consultarConToken()` arriba para no llamar a `consultar()`
 * pelado: sin token la ruta del panel no atraviesa tenants (es `esElPanel()`,
 * el mismo guard de `/api/version`), así que la instancia saldría
 * `sin-respuesta` — indistinguible de una caída — por una cabecera que falta,
 * no porque la instancia esté mal.
 */
export async function consultarTickets(instancia, opciones = {}) {
  const { tokensExtra = {}, esperaMs = 5000, pedir = fetch } = opciones
  const token = tokenDe(instancia.nombre, process.env, tokensExtra)
  const base = { nombre: instancia.nombre, dominio: instancia.dominio }
  const url = 'https://' + instancia.dominio + RUTA_TICKETS
  try {
    const respuesta = await pedir(url, {
      method: 'GET',
      headers: token ? { 'x-flota-token': token } : {},
      signal: AbortSignal.timeout(esperaMs),
      redirect: 'manual',
    })
    if (!respuesta.ok) {
      return { ...base, motivo: clasificarFallo({ status: respuesta.status, recurso: RECURSO_TICKETS }) }
    }
    const cuerpo = await respuesta.json()
    if (!Array.isArray(cuerpo?.tickets)) {
      // Mismo caso que `cuerpoSinVersion` en /api/version: un 200 sin la
      // forma esperada significa que el token no se reconoció como panel.
      return {
        ...base,
        motivo: clasificarFallo({ cuerpoSinVersion: true, token, nombre: instancia.nombre }),
      }
    }
    return { ...base, tickets: cuerpo.tickets }
  } catch (error) {
    return { ...base, motivo: clasificarFallo({ error }) }
  }
}

/**
 * El PATCH de UN ticket a UNA instancia (T12) -- la escritura equivalente de
 * `consultarTickets()`, con el MISMO resolutor de token, la MISMA URL base y
 * el MISMO `clasificarFallo()`. No es una segunda forma de hablar con las
 * instancias, es la de siempre con otro verbo.
 *
 * NUNCA lanza: el llamador es `contestarTicketDesdePanel()`, que acaba de
 * recibir el POST de alguien que escribio una respuesta a mano, y si esto
 * lanzara en vez de devolver `{ok:false}` esa persona veria un 500 generico
 * en vez de un motivo que le diga que paso.
 *
 * `cambios` viaja TAL CUAL como cuerpo del PATCH -- `{id, respuesta?,
 * estado?}` -- porque quien arma esa lista blanca es `contestarTicketDesdePanel()`,
 * no aqui: esta funcion es solo la costura de red, igual que `consultarTickets()`.
 */
export async function contestarTicket(instancia, cambios, opciones = {}) {
  const { tokensExtra, leerTokens = tokensDeArchivo, esperaMs = 5000, pedir = fetch } = opciones
  const tokens = tokensExtra ?? (await leerTokens())
  const token = tokenDe(instancia.nombre, process.env, tokens)
  const url = 'https://' + instancia.dominio + RUTA_TICKETS
  try {
    const respuesta = await pedir(url, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        ...(token ? { 'x-flota-token': token } : {}),
      },
      body: JSON.stringify(cambios),
      signal: AbortSignal.timeout(esperaMs),
      redirect: 'manual',
    })
    if (!respuesta.ok) {
      return { ok: false, motivo: clasificarFallo({ status: respuesta.status, recurso: RECURSO_TICKETS }) }
    }
    return { ok: true }
  } catch (error) {
    return { ok: false, motivo: clasificarFallo({ error }) }
  }
}

/**
 * El PATCH de verdad, pero SIN CONFIAR en el dominio que trae el formulario
 * (T12, hallazgo de la revision de codigo antes de cerrar la tarea).
 *
 * El formulario manda `{nombre, dominio}` en campos ocultos, y un campo
 * oculto de un POST es un dato que pone el NAVEGADOR, no el servidor: quien
 * ya tiene sesion en el panel podria editarlo a mano y mandar el
 * `x-flota-token` de una instancia real a un host que controla -- fuga de
 * credencial, no XSS ni CSRF, pero el mismo principio de fondo: no confiar en
 * lo que trae el cliente para decidir A DONDE viaja un secreto.
 *
 * Por eso el dominio de verdad sale de `cargarInventario()` -- la MISMA
 * fuente que ya usan `consultarTickets()`/`filasDeLaFlota()` para el GET, que
 * NUNCA lo toman del cliente -- y se busca por `nombre`. Si ese nombre no
 * esta en el inventario no hay a donde mandar el PATCH, y se rechaza: ni con
 * el dominio del formulario ni con ningun otro.
 */
export async function contestarTicketDeConfianza(instanciaFormulario, cambios, opciones = {}) {
  const { cargar = cargarInventario, ...resto } = opciones
  const inventario = await cargar()
  const real = inventario.instancias.find((i) => i.nombre === instanciaFormulario?.nombre)
  if (!real) return { ok: false, motivo: 'instancia desconocida' }
  return contestarTicket({ nombre: real.nombre, dominio: real.dominio }, cambios, resto)
}

/**
 * El recorrido de tickets: inventario -> consulta a cada instancia, cruda.
 * Misma costura, y los mismos riesgos, que `filasDeLaFlota()` arriba — ver sus
 * comentarios sobre los tres fallos del 2026-09-04 y el del 2026-09-08.
 *
 * Devuelve la respuesta CRUDA de cada instancia — `{nombre, dominio, tickets}`
 * o `{nombre, dominio, motivo}` — y no la fila resumida: `paginaTickets()`
 * necesita el detalle (asunto, folio…) que `filasDeTickets()` (T8) descarta a
 * propósito al agregar, y el resumen mismo lo saca llamando a esa función
 * sobre este mismo arreglo — no se recuenta aquí ni ahí.
 */
export async function respuestasDeTickets(opciones = {}) {
  const { cargar = cargarInventario, consultarUna = consultarTickets, leerTokens = tokensDeArchivo } = opciones
  const inventario = await cargar()
  const tokensExtra = await leerTokens()
  return Promise.all(inventario.instancias.map((i) => consultarUna(i, { tokensExtra })))
}

/** El cuerpo de un formulario. Nada de JSON: es un `<form>` de toda la vida. */
function leerCuerpo(req, limite = 8 * 1024) {
  return new Promise((resolver, rechazar) => {
    let datos = ''
    req.on('data', (trozo) => {
      datos += trozo
      // Un cuerpo enorme no puede tumbar el proceso: son cuatro campos.
      if (datos.length > limite) {
        rechazar(new Error('cuerpo demasiado grande'))
        req.destroy()
      }
    })
    req.on('end', () => resolver(Object.fromEntries(new URLSearchParams(datos))))
    req.on('error', rechazar)
  })
}

/** El servidor de verdad. Solo traduce `manejar()` a HTTP. */
export function crearServidorPanel(opciones = {}) {
  const {
    urlPadre = process.env.URL_PADRE ?? 'http://127.0.0.1:3000',
    dirEstado = process.env.DIR_ESTADO,
    dirSolicitudes = process.env.DIR_SOLICITUDES,
    origenEsperado = process.env.ORIGEN_PANEL,
    registrar = (e) => console.log(JSON.stringify({ evento: 'panel-flota', ...e })),
  } = opciones

  return createServer(async (req, res) => {
    const ruta = (req.url ?? '/').split('?')[0]
    let respuesta
    try {
      const cuerpo = req.method === 'POST' ? await leerCuerpo(req) : undefined
      respuesta = await manejar(
        {
          metodo: req.method,
          ruta,
          cookie: req.headers.cookie,
          origen: req.headers.origin,
          csrf: cuerpo?.csrf,
          cuerpo,
        },
        {
          verificar: (c) => verificarAcceso(c, { urlPadre }),
          obtenerFilas: () => filasDeLaFlota({ dirEstado }),
          obtenerRespuestasTickets: () => respuestasDeTickets(),
          // `contestarTicketDeConfianza()`, NO `contestarTicket()` pelado: el
          // dominio del PATCH tiene que salir del inventario, no del
          // formulario. Ver su comentario de cabecera.
          contestarTicket: (instancia, cambios) => contestarTicketDeConfianza(instancia, cambios),
          listarSolicitudes: () => listarCola(dirSolicitudes),
          crearSolicitud: (datos, quien) => crearEnCola(dirSolicitudes, datos, quien),
          origenEsperado,
          registrar,
        },
      )
    } catch (e) {
      // Un fallo aqui no puede acabar enseñando una traza con dominios dentro.
      registrar({ cuando: new Date().toISOString(), permitido: false, motivo: `error: ${e.message}`, ruta })
      respuesta = { status: 500, cabeceras: SIN_CACHE, cuerpo: '<!doctype html><meta charset="utf-8"><title>500</title><p>Error.' }
    }
    res.writeHead(respuesta.status, respuesta.cabeceras)
    res.end(respuesta.cuerpo)
  })
}
