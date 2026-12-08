// ============================================================================
//  Banderas del despliegue que se deciden AL ARRANCAR, no al compilar.
// ----------------------------------------------------------------------------
//  Existe porque una sola imagen tiene que servir a DEMO y a cada instancia de
//  owner. Una bandera con prefijo NEXT_PUBLIC_ no puede hacerlo: Next la
//  INLINEA en el build, así que cambiarla exige recompilar y publicar otro
//  artefacto. Es el mismo tratamiento que ya recibió `GOOGLE_OAUTH` por la
//  decisión 5 de la ADR 0012.
// ============================================================================

// Auto-registro público («Crear cuenta» en el login, y el alta de empresa con
// Google, que cuelga del mismo interruptor).
//
// SIN prefijo NEXT_PUBLIC_ a propósito: con él, el valor viajaría horneado en
// el bundle del cliente y `AUTOREGISTRO=1` en el `.env` de una instancia no
// tendría ningún efecto. El precio es que el cliente no puede leerla y tiene
// que preguntar por HTTP (`/api/auth/metodos/`).
//
// FAIL-CLOSED, y es una inversión deliberada respecto a la bandera vieja
// (`NEXT_PUBLIC_AUTOREGISTRO !== '0'`, o sea ENCENDIDO cuando faltaba): la
// flota son muchas instancias con `.env` escritos a mano, y la que se quede
// corta tiene que quedarse sin registro público, no con la puerta abierta.
// Solo `'1'` enciende: un `AUTOREGISTRO=true` o `=si` deja el registro cerrado
// a propósito, porque el error se nota (nadie puede registrarse) mientras que
// el contrario no se notaría hasta que alguien creara una organización.
export function autoregistroActivo(): boolean {
  return process.env.AUTOREGISTRO === '1'
}

// «¿Olvidaste tu contraseña?» (26/11). Conserva el NOMBRE viejo con prefijo
// NEXT_PUBLIC_ porque los `app.env` de la DEMO y g500 ya lo traen en 0, y
// renombrarla los dejaría encendidos sin que nadie lo decida. Pero se lee con
// corchetes y no con punto: Next solo hornea `process.env.NEXT_PUBLIC_X`
// escrito con punto, así que esta forma se lee en cada petición aunque el build
// tenga la variable definida.
//
// FAIL-OPEN como era: ausente = encendido. Lo que la apaga es el 0 que
// `infra/env/app.env.example` escribe en cada instancia nueva.
export function recuperarActivo(): boolean {
  return process.env['NEXT_PUBLIC_RECUPERAR_PASSWORD'] !== '0'
}

// Vallas y sus planos: el menú, /vallas, «Dibujar plano» y la venta por valla
// en la propuesta, y el plano en la liga del cliente.
//
// Del 26/11 al 08/12 fue FAIL-CLOSED (solo `VALLAS=1` encendía), por el pedido
// del dueño: «júntalos en main, pero […] guárdalos de tal forma que aún no sea
// usable por los usuarios actuales». El 08/12 decidió lo contrario: «fusiona
// las vallas para que se muestre ya en la siguiente actualización».
//
// Ahora es FAIL-OPEN, como `recuperarActivo()`: las instancias de hoy (DEMO y
// g500) se instalaron antes del 26/11 y su `app.env` NO trae la línea, así que
// con el criterio viejo se habrían quedado sin vallas aunque actualizaran.
// Solo `VALLAS=0` las apaga, para la instancia que no las quiera. OJO: una
// instalada desde `app.env.example` entre el 26/11 y el 08/12 trae `VALLAS=0`
// escrito, y esa sigue apagada hasta que alguien quite la línea.
//
// Sin NEXT_PUBLIC_ para que se decida al arrancar y no al compilar; el cliente
// la recibe del layout del shell (`FuncionesContext`). Las rutas
// `/api/vallas/**` nunca se apagaron: piden sesión y permiso de inventario.
export function vallasActivas(): boolean {
  return process.env.VALLAS !== '0'
}

// ────────────────────────────────────────────────────────────────────────────
//  El nombre con el que la instancia se presenta (UI-01, auditoría 26/08/2026).
//
//  El `<title>` decía «Spaces — Demo» EN PRODUCCIÓN, y se veía en dos sitios
//  que no son internos: la pestaña del navegador del owner y la liga pública de
//  propuesta que el owner manda a SU cliente. Con una instancia por owner,
//  «Demo» no es solo feo, es falso.
//
//  Mismo tratamiento que `AUTOREGISTRO` y por la misma razón: sin prefijo
//  `NEXT_PUBLIC_`, para que la marca no viaje horneada en el artefacto — el
//  artefacto es idéntico para toda la flota (invariante 3 del plan v3).
//
//  FAIL-SAFE, y aquí sí es lo contrario de la bandera de arriba: una instancia
//  con el `.env` corto tiene que seguir teniendo un título correcto, no una
//  pestaña en blanco. Por eso una variable ausente, vacía o en blanco cae al
//  nombre del producto, que es cierto para cualquier instancia.
//
//  > [!warning] Hoy esto NO llega al `<title>` de las páginas prerenderizadas
//  > Medido el 2026-08-26: `next build` deja 22 páginas en
//  > `.next/server/app/*.html` con su `<title>` ya escrito dentro, porque
//  > `generateMetadata()` corre en el BUILD para todo lo que Next genera
//  > estáticamente. Es exactamente la trampa que documenta
//  > `app/api/auth/metodos/route.ts:29-38` con el botón «Crear cuenta».
//  >
//  > O sea: `ORG_NOMBRE` se lee de verdad en cada arranque, pero solo cambia el
//  > título de las rutas que se renderizan por petición. Para que mande en
//  > TODAS haría falta sacar el subárbol `(app)` del render estático, y eso es
//  > una decisión de una persona, no un efecto colateral de arreglar un título.
//  > Mientras no se tome, el valor que ve casi todo el mundo es el de abajo.
export const MARCA_POR_OMISION = 'SPACE OS'

export function nombreDeMarca(): string {
  const declarado = (process.env.ORG_NOMBRE ?? '').trim()
  return declarado === '' ? MARCA_POR_OMISION : declarado
}
