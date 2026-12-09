// ============================================================================
//  edicion.ts — SPACE OS completo, o solo Space Eyes.
// ----------------------------------------------------------------------------
//  Pedido del 24-nov-2026: hay empresas que quieren SOLO las camaras, con el
//  mismo diseno que Space Eyes tiene dentro de SPACE OS. No se hizo una
//  aplicacion aparte (serian dos codigos que se separan): es la MISMA
//  aplicacion, recortada. El dia que esa empresa compre el resto, se le firma
//  otra licencia y no se migra nada.
//
//  Quien decide, en este orden:
//   1. La licencia, si trae el campo `edicion` (lo firma el padre:
//      `firmar-licencia.mjs --edicion eyes`). Es la que vale, porque la
//      renueva y la cambia el padre sin entrar al droplet.
//   2. Si la licencia no dice nada (o no hay licencia: los hijos
//      administrados no llevan), la variable `SPACE_OS_EDICION` del entorno
//      de la aplicacion, que pone el alta con `--solo-eyes`.
//   3. Si tampoco, SPACE OS completo: asi queda toda instancia de hoy.
//
//  Lo que esto NO es: un candado. Recorta el menu y desvia las rutas en la
//  interfaz; las API de los demas modulos siguen respondiendo a quien tenga el
//  permiso (y en una instancia de solo Space Eyes no hay datos que leer en
//  ellas). Igual que `licencia.ts`: la aplicacion corre en la maquina del
//  cliente y el cliente tiene root, asi que su veredicto no seria de fiar.
//
//  Funcion PURA: no lee archivos ni el entorno. El layout del shell le pasa
//  lo que leyo.
// ============================================================================

export type Edicion = 'completa' | 'eyes'

export function edicionDeInstancia(licenciaCruda: string | null, entorno: string | undefined): Edicion {
  if (licenciaCruda != null) {
    try {
      const l = JSON.parse(licenciaCruda) as { edicion?: unknown }
      if (l.edicion === 'eyes') return 'eyes'
      // Un valor que no se entiende no recorta nada: quitarle a una empresa
      // pantallas que pago por un archivo raro es peor que mostrarle de mas.
    } catch {
      // Licencia ilegible: mismo criterio que `licenciaIncluyeModulo`.
    }
  }
  return entorno?.trim().toLowerCase() === 'eyes' ? 'eyes' : 'completa'
}

// Las rutas que una instancia de solo Space Eyes deja abrir. Ademas del modulo:
//  · /administracion — dar de alta a su gente y sus permisos;
//  · /configuracion y /codigos-recuperacion — las salidas obligatorias de
//    `compuerta.ts` (contrasena temporal, codigos). Sin ellas, un usuario
//    nuevo quedaria dando vueltas entre una salida obligatoria y este desvio;
//  · /novedades — a donde lleva el aviso de version nueva.
const RUTAS_EYES = ['/space-eyes', '/administracion', '/configuracion', '/codigos-recuperacion', '/novedades']

/** Donde empieza todo usuario en una instancia de solo Space Eyes. */
export const INICIO_EYES = '/space-eyes'

/** ¿Se puede abrir `ruta` (sin el basePath) en esta edicion? */
export function rutaPermitida(edicion: Edicion, ruta: string): boolean {
  if (edicion === 'completa') return true
  const r = ruta.replace(/\/$/, '') || '/'
  return RUTAS_EYES.some((p) => r === p || r.startsWith(p + '/'))
}

/** Las entradas del menu que existen en esta edicion. */
export function navDeEdicion<T extends { href: string }>(edicion: Edicion, items: T[]): T[] {
  return edicion === 'completa' ? items : items.filter((n) => rutaPermitida(edicion, n.href))
}

/**
 * A donde se manda a un usuario que cayo fuera de lo que puede abrir.
 *
 * En la edicion completa, a la portada de su rol (`landingDeRol`), como
 * siempre. En la de solo Space Eyes, al modulo -- salvo que su rol no lo vea
 * (Operaciones, Imprenta, Finanzas): mandarlo ahi lo rebotaria a la portada de
 * su rol, que tampoco existe en esta edicion, y de ahi otra vez al modulo. Se
 * le deja en /configuracion, que esta abierta para todos y no rebota.
 */
export function inicioEnEdicion(edicion: Edicion, landingDelRol: string, rolVeEyes: boolean): string {
  if (edicion === 'completa') return landingDelRol
  return rolVeEyes ? INICIO_EYES : '/configuracion'
}

// ─── Administracion en la edicion de solo Space Eyes (7-dic-2026) ───────────
//
//  La pantalla es la misma; lo que se quita es lo que habla de un negocio que
//  esta empresa no tiene. Igual que el menu: recorta lo que se ENSENA, el
//  servidor sigue decidiendo los permisos.

/**
 * Las filas de la matriz de permisos. Space Eyes no tiene modulo propio: sus
 * pantallas piden `inventario.ver` / `inventario.crear` (`lib/modulos.ts`), asi
 * que la fila que lo controla es `inventario`, y se llama Space Eyes.
 */
const MODULOS_PERMISO_EYES = ['inventario', 'administracion']

export function modulosDePermiso<T extends { key: string }>(edicion: Edicion, modulos: T[]): T[] {
  return edicion === 'completa' ? modulos : modulos.filter((m) => MODULOS_PERMISO_EYES.includes(m.key))
}

/** El nombre de una fila de la matriz, si la edicion lo cambia (si no, `null`). */
export function nombreDeModuloEnEdicion(edicion: Edicion, modulo: string): string | null {
  return edicion === 'eyes' && modulo === 'inventario' ? 'Space Eyes' : null
}

/** Las areas que se listan bajo cada fila: en solo Space Eyes, solo la suya. */
export function areasEnEdicion<T extends { clave: string }>(edicion: Edicion, areas: T[]): T[] {
  return edicion === 'completa' ? areas : areas.filter((a) => a.clave === 'space-eyes')
}

/**
 * Lo que la edicion de solo Space Eyes no ensena:
 *  · `organizaciones` -- los CRMs de la plataforma (super-admin);
 *  · `config-negocio` -- IVA, plazos de cobranza, tope de descuento y tipos de
 *    tarea: ajustes de vender y operar espectaculares, no de las camaras;
 *  · `candado` -- el boton «Cambios bloqueados» de la barra. Space Eyes no pasa
 *    por el candado, y lo sensible de Administracion ya pide la contrasena en
 *    su propio cuadro (`useCandado`), asi que el boton solo confundia.
 */
export type PiezaDeAdmin = 'organizaciones' | 'config-negocio' | 'candado'

export function muestraEnEdicion(edicion: Edicion, _pieza: PiezaDeAdmin): boolean {
  return edicion === 'completa'
}
