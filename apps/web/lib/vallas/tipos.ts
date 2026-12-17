// ============================================================================
//  lib/vallas/tipos.ts — VALLAS (esqueleto, 19/11). Los tipos que comparten
//  el servidor, la pantalla y las reglas. Puro: sin servidor ni React.
// ----------------------------------------------------------------------------
//  Una VALLA es un cuadro/cara individual con su número y su medida, y vive en
//  un SITIO del inventario (`sitios`, el que ya existe con `tipo_medio`,
//  `ancho`, `alto` y `caras`: no se duplica nada de eso). Un GRUPO junta varias
//  vallas con un número propio; si es `una_imagen`, el arte se hace a la medida
//  del grupo (`numeracion.ts`, `medidaParaArte`).
// ============================================================================

export const MODOS_GRUPO = ['una_imagen', 'separadas'] as const
export type ModoGrupo = (typeof MODOS_GRUPO)[number]

/**
 * Hacia dónde da vuelta la pared DESPUÉS de una valla (dueño, 20/11: «hay
 * vallas que están en esquinas y doblan a la derecha o izquierda»).
 * `20261120_vallas_esquina.sql` lo hace cumplir con `vallas_dobla_ck`.
 */
export const DOBLECES = ['izquierda', 'derecha'] as const
export type Dobla = (typeof DOBLECES)[number]

export type Valla = {
  id: string
  sitioId: string
  /** Número individual del cuadro (único por organización). */
  numero: string
  /** Qué cara del sitio es (1, 2…), si aplica. */
  cara: number | null
  /** Metros. */
  ancho: number
  alto: number
  grupoId: string | null
  /** Orden dentro del grupo (izquierda → derecha). */
  posicion: number | null
  notas: string | null
  activo: boolean
  /**
   * Después de esta valla la pared dobla (esquina). null o ausente = sigue
   * recta. Opcional en el tipo para que lo que arma vallas a mano (semillas,
   * pruebas) no tenga que decirlo; el servidor siempre lo devuelve.
   */
  dobla?: Dobla | null
  /**
   * Hueco de la pared (dueño, 26/11: «espacio ó silencio»): ocupa su lugar en
   * el dibujo pero no es valla — no se vende, no se reserva, no lleva imagen
   * ni entra en un grupo. Opcional por lo mismo que `dobla`.
   */
  silencio?: boolean
  /**
   * Tarifa de lista MENSUAL de la valla vendida suelta (26/11). null = no se
   * vende suelta. La de un grupo una_imagen va en el grupo.
   */
  tarifaMensual?: number | null
  /**
   * VALLAS-CORTE (30/11): separación (marco, poste) en cm hasta la SIGUIENTE
   * valla de la fila. Una imagen que cruza vallas sigue detrás de ella.
   * null = sin medir (se toma 0 y la imprenta ve el aviso).
   */
  huecoCm?: number | null
  /** VALLAS-CATORCENA (26/11) · la de lista por catorcena; null = sin ella. */
  tarifaCatorcenal?: number | null
  /**
   * VALLAS-DIGITALES (17/12) · la pantalla de DOOHmain PROPIA de esta valla,
   * en una pantalla digital. null = sin pantalla propia: se publica por el
   * sitio.
   */
  doohmainPantalla?: string | null
}

export type GrupoVallas = {
  id: string
  /** Número del grupo (único por organización, aparte del de las vallas). */
  numero: string
  nombre: string | null
  modo: ModoGrupo
  /** Medida total en metros; en `una_imagen` es la que cuenta para el arte. */
  ancho: number | null
  alto: number | null
  notas: string | null
  activo: boolean
  /**
   * Precio único MENSUAL del grupo una_imagen (dueño, 26/11: «si un sitio de
   * 3 vallas se usa como solo una imagen, se considera un precio único»). Se
   * vende entero a este precio, no a la suma de sus vallas.
   */
  tarifaMensual?: number | null
  /** VALLAS-CATORCENA (26/11) · la de lista por catorcena; null = sin ella. */
  tarifaCatorcenal?: number | null
}

/** Una categoría de marcas que compiten entre sí («Refrescos de cola»). */
export type CategoriaCompetencia = {
  id: string
  nombre: string
  marcas: string[]
  activo: boolean
}

/** Una marca ya puesta en una valla durante unas fechas (sale de las reservas). */
export type Ocupacion = {
  vallaId: string
  marca: string
  /** 'YYYY-MM-DD', inclusivas. */
  inicio: string
  fin: string
  campanaId: string | null
  campanaNombre: string | null
}
