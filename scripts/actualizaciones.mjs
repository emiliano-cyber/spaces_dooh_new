export const MODOS = ['automatica', 'aprobacion']

/**
 * Si esta instancia debe tomar la version disponible, y por que.
 *
 * EL ORDEN DE LAS PREGUNTAS ES LA DECISION, y conviene leerlo entero antes de
 * tocarlo:
 *
 *  1. `automatica` se resuelve ANTES de mirar la aprobacion. Si se mirara
 *     primero, una aprobacion vieja colgando congelaria a quien eligio
 *     automatica — y nadie lo veria, porque no da error.
 *  2. La aprobacion se compara contra el digest DISPONIBLE, no contra el
 *     nombre de la version. Es el ADR 0037: el dueno aprueba lo que vio.
 *  3. Lo desconocido no actualiza. Actualizar corta el servicio y migra la
 *     base; ante la duda, la respuesta segura es no.
 *  4. LA PRIMERA INSTALACION no espera a nadie (D1 del dueno, 2026-12-04;
 *     ADR 0054). Una instancia nace en `aprobacion` (migracion del ADR 0037),
 *     y hasta esa fecha el primer `update.sh` contestaba
 *     `esperando-aprobacion` sin levantar NADA: sin aplicacion no hay
 *     organizacion, sin organizacion no hay Dueno, y sin Dueno no hay quien
 *     apruebe. Interbloqueo, y el instalador imprimia «ya sirve» encima.
 *
 *     Procede SOLO si no hay NADA instalado: ni `digestInstalado` en la base
 *     NI contenedor en el anfitrion (`hayContenedor === false`, que pasa
 *     `update.sh`). Las dos mitades hacen falta, y el `=== false` tambien: un
 *     `update.sh` anterior a esta regla no manda el dato, y «no se» no puede
 *     leerse como «no hay» (pregunta 3). Va despues de comprobar que el modo
 *     se reconoce: un modo corrupto sigue sin actualizar, tambien la primera
 *     vez.
 *
 *     Y DOS CONDICIONES MAS desde la revision del camino B (04/12):
 *     - `hayOrganizacion === false`, medido en la base por `update.sh` (H1).
 *       NULL en la base y sin contenedor tambien lo cumple una instancia CON
 *       DATOS -- una que adopto la tabla, o a la que se le borro el contenedor
 *       a mano --, y ahi el cron instalaba lo que hubiera en el canal sin
 *       aprobacion del Dueno. Si ya hay organizacion, ya hay Dueno que pueda
 *       aprobar: se le espera. «No se sabe» tampoco procede.
 *     - Solo en la corrida `programada` (H2): el cron de cada 15 minutos no
 *       reintenta primeras instalaciones fallidas 96 veces al dia. El
 *       instalador llama a `update.sh` sin banderas, que es `programada`.
 */
export function decidirActualizacion({
  modo,
  corrida,
  digestInstalado,
  digestDisponible,
  aprobadoDigest,
  // `= undefined` a proposito: sin ello `tsc` (que revisa este .mjs desde
  // apps/web) los da por obligatorios y el typecheck de CI falla en las
  // pruebas que no los pasan. Ausente = «no se sabe», igual que antes.
  hayContenedor = /** @type {boolean | undefined} */ (undefined),
  hayOrganizacion = /** @type {boolean | undefined} */ (undefined),
}) {
  if (!digestDisponible) return { actualizar: false, motivo: 'sin-disponible' }
  if (digestDisponible === digestInstalado) return { actualizar: false, motivo: 'sin-cambios' }

  if (
    MODOS.includes(modo) &&
    corrida === 'programada' &&
    !digestInstalado &&
    hayContenedor === false &&
    hayOrganizacion === false
  ) {
    return { actualizar: true, motivo: 'primera-instalacion' }
  }

  if (modo === 'automatica') {
    return corrida === 'programada'
      ? { actualizar: true, motivo: 'automatica' }
      : { actualizar: false, motivo: 'automatica-espera-madrugada' }
  }

  if (modo !== 'aprobacion') return { actualizar: false, motivo: 'modo-desconocido' }

  if (aprobadoDigest && aprobadoDigest === digestDisponible) {
    return { actualizar: true, motivo: 'aprobada' }
  }
  if (aprobadoDigest) return { actualizar: false, motivo: 'aprobacion-caduca' }
  return { actualizar: false, motivo: 'esperando-aprobacion' }
}

// ─── Notas de version (pedido del dueno, 2026-10-01) ───────────────────────

/**
 * Donde vive `novedades.json` DENTRO de la imagen. El `Dockerfile` lo copia
 * aqui de forma EXPLICITA: hoy el standalone tambien lo trae, pero solo porque
 * el trazado de Next sigue el `import` de la app (ver el `Dockerfile`), y eso
 * no es un contrato. Una prueba (`scripts/actualizaciones.test.ts`) exige que
 * la COPY y esta ruta casen.
 */
export const RUTA_NOVEDADES = '/app/apps/web/novedades.json'

/**
 * La entrada de `version` en el texto de `novedades.json`, o `null`.
 *
 * NUNCA LANZA, y es lo unico que importa de esta funcion: la llama la sonda
 * de estado de `update.sh`, y LAS NOTAS NO PUEDEN TUMBAR UNA ACTUALIZACION.
 * Archivo ausente, JSON roto, version sin entrada, o una "version" que es el
 * nombre del canal (`VERSION_NUEVA="$CANAL"` en `update.sh` cuando la imagen
 * no trae SPACE_OS_VERSION): todo es `null`, y la sonda sigue.
 *
 * Solo comprueba la FORMA minima, a proposito. La validacion de verdad
 * (`apps/web/lib/novedades-reglas.mjs`) la hace la aplicacion al LEER la
 * columna, y descarta lo que no sirva. No se importa aqui porque ese archivo
 * no viaja suelto en la imagen, y un `import` que falle en este modulo
 * arrastraria a `decidirActualizacion`: la sonda entera moriria por un dato
 * informativo. Una precandidata (`v0.9.2-rc1`) lee las notas de su version.
 */
export function notasParaVersion(texto, version) {
  try {
    const m = /^(v\d+\.\d+\.\d+)(?:-[0-9A-Za-z.-]+)?$/.exec(typeof version === 'string' ? version : '')
    if (!m || typeof texto !== 'string') return null
    const lista = JSON.parse(texto)
    if (!Array.isArray(lista)) return null
    const e = lista.find((x) => x && typeof x === 'object' && x.version === m[1])
    if (!e || !Array.isArray(e.items)) return null
    // Las traducciones (`en`, `it`, 2026-11-05) se QUITAN aqui, a proposito.
    // Esta funcion corre en la imagen NUEVA, pero lo que devuelve lo guarda
    // `notas_disponibles` y lo lee la aplicacion VIEJA en el panel de
    // Actualizaciones, ANTES de instalar. Una aplicacion anterior a las
    // traducciones rechaza cualquier campo de item que no conozca
    // (`entradaValida` → null), y el panel le ensenaria al dueno la ALARMA de
    // `avisoSinNotas` (`actualizaciones-ui.ts`: no llegaron las notas, «Avisa a soporte
    // antes de aprobarla») justo en la version que si las trae. El
    // panel las ensena en espanol; ya instalada, el dialogo y la pagina de
    // Novedades las leen del `novedades.json` de su imagen, traducidas.
    const items = e.items.map((i) => {
      if (!i || typeof i !== 'object') return i
      const { en: _en, it: _it, ...resto } = i
      return resto
    })
    return { ...e, items }
  } catch {
    return null
  }
}
