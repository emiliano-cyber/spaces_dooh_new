// ============================================================================
//  lib/sitio-excepciones.ts — Lo que un sitio tiene permitido POR EXCEPCIÓN
//  (SITIO-EXCEPCIONES, dueño, 26/11). Puro: lo usan el servidor y la pantalla.
// ----------------------------------------------------------------------------
//   · CONTRATO_INCOMPLETO — se vende aunque su contrato de arrendamiento esté
//     incompleto (sin esto, `exigirContratoCompleto` responde 409).
//   · MISMA_CATEGORIA — conviven marcas de la misma categoría: el aviso de
//     competencia no sale en este sitio.
//  Las ponen y las quitan solo el Dueño o un Administrador (`esMando`).
// ============================================================================

export const TIPOS_EXCEPCION = ['CONTRATO_INCOMPLETO', 'MISMA_CATEGORIA'] as const
export type TipoExcepcion = (typeof TIPOS_EXCEPCION)[number]

export const esTipoExcepcion = (x: unknown): x is TipoExcepcion =>
  typeof x === 'string' && (TIPOS_EXCEPCION as readonly string[]).includes(x)

export interface ExcepcionSitio {
  tipo: TipoExcepcion
  motivo: string
  /** Quién la autorizó, con el nombre congelado. */
  usuarioNombre: string
  creadoEn: string
}

export const tieneExcepcion = (
  s: { excepciones?: { tipo: string }[] | null } | null | undefined,
  tipo: TipoExcepcion,
): boolean => !!s?.excepciones?.some((e) => e.tipo === tipo)
