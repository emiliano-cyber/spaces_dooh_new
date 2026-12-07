// ============================================================================
//  Space Eyes · quién puede vigilar qué, según el agente que corre el equipo
// ----------------------------------------------------------------------------
//  Son DOS preguntas distintas, aunque nacieron siendo una sola:
//
//   · CATALOGAR CREATIVOS -saber qué anuncio está en pantalla- lo puede hacer
//     el equipo (APK 0.15.0+, Raspberry 0.7.0+) o el SERVIDOR, con las fotos
//     que ese equipo ya sube: `catalogarFoto` (migración 034) las endereza, les
//     saca la huella y las compara con el catálogo. Por eso una PC también
//     cuenta: no reconoce nada por sí misma, pero sus fotos se catalogan igual
//     y no cuesta ni una foto de más.
//   · VIGILAR FALLAS -apagada, congelada, gabinetes- corre SIEMPRE dentro del
//     equipo, que es lo único que mira la pantalla cada pocos segundos. Eso la
//     PC no lo tiene: no hay módulo de visión en `pc-agent`.
//
//  Y el bloqueo mira la VERSIÓN, no la familia. Es la lección de REVOLUCION 267
//  (ver `sinVistaEnVivo`): un candado por tipo de equipo deja apagado el
//  interruptor de un equipo que ya sabía hacerlo.
//
//  Esto vive aquí, y no dentro de cada tarjeta, porque la misma regla la
//  preguntan `CreativosConfig` y `PantallaConfig`, y cuando cada una llevaba su
//  copia se separaron DOS veces, las dos en silencio: el interruptor salía gris
//  y nadie sabía que el equipo sí sabía.
//
//   · REVOLUCION 267 (PC): «este equipo no sabe vigilar su pantalla». Cierto a
//     medias; el servidor catalogaba igual, y el sitio llevaba meses sin
//     catálogo, sin comprobantes y sin tira de días por nada.
//   · Las Raspberry: «todavía no la tienen», cuando `pi-agent/vision/monitor.py`
//     -el port del Monitor.kt del teléfono- vigila fallas desde la 0.7.0.
// ============================================================================

export type Familia = 'apk' | 'pi-agent' | 'pc-agent'

export type Agente = {
  familia: Familia
  mayor: number
  menor: number
}

/**
 * Lee `app_version` tal como la anuncia cada familia: «pi-agent 0.7.6»,
 * «pc-agent v1.6.0» o un número suelto como «0.16.7» en el teléfono.
 * Devuelve null si no hay nada legible: entonces no se promete nada.
 */
export function agente(version: string | null | undefined): Agente | null {
  const m = /^(pi-agent|pc-agent)?\s*v?(\d+)\.(\d+)/i.exec(String(version || '').trim())
  if (!m) return null
  return {
    familia: (m[1] ? m[1].toLowerCase() : 'apk') as Familia,
    mayor: Number(m[2]),
    menor: Number(m[3]),
  }
}

/**
 * Fallas de pantalla: la APK desde la 0.15.0 y la Raspberry desde la 0.7.0.
 * La PC no, suba la versión que suba, mientras no tenga visión.
 */
export function vigilaFallas(version: string | null | undefined): boolean {
  const a = agente(version)
  if (!a || a.familia === 'pc-agent') return false
  const minimo = a.familia === 'pi-agent' ? 7 : 15
  return a.mayor > 0 || a.menor >= minimo
}

/**
 * Catálogo de creativos: lo de arriba, y además la PC, donde lo arma el
 * servidor. Lo que sí hace falta siempre es la pantalla marcada.
 */
export function catalogaCreativos(version: string | null | undefined): boolean {
  return vigilaFallas(version) || agente(version)?.familia === 'pc-agent'
}

/**
 * El catálogo de esta PC lo arma el servidor: se puede encender, pero no hay
 * vigilancia de fallas ni cuenta de apariciones. Es la combinación con la que
 * la tarjeta enseña «aquí cataloga el servidor» en vez de «no sabe vigilar».
 */
export function catalogaElServidor(version: string | null | undefined): boolean {
  return catalogaCreativos(version) && !vigilaFallas(version)
}
