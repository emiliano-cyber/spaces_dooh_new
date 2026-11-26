// ============================================================================
//  lib/vallas/impresion.ts — QUÉ SE IMPRIME en un sitio de vallas (dueño, 26/11)
// ----------------------------------------------------------------------------
//  La orden de impresión sigue siendo UNA por campaña y sitio (la cola, el
//  folio, el avance y la fecha especial no cambian). Lo que cambia es lo que
//  la imprenta lee dentro: en un sitio cuya reserva sabe sus vallas
//  (`reserva_vallas`, fase 3), la lista de PIEZAS a imprimir, cada una con su
//  medida y su imagen:
//   · un grupo de UNA SOLA IMAGEN es UNA pieza, a la medida del grupo (la
//     imagen cruza sus vallas);
//   · cualquier otra valla (suelta, o de un grupo de imágenes separadas) es
//     su propia pieza, a su medida.
//  Una pieza sin imagen sale igual, con `creativoId: null`: la imprenta ve
//  que falta en vez de no verla.
//
//  Puro: el repo (`impresion-repo.ts`, `pendientes-creativo-repo.ts`) lee
//  las filas y esto arma las piezas. Así la regla se prueba sin base.
// ============================================================================

const comparaNumero = (a: string, b: string) => a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' })

/** Una valla de la reserva, como la lee el repo. */
export type FilaVallaImpresion = {
  vallaId: string
  numero: string
  ancho: number | null
  alto: number | null
  grupoId: string | null
  grupoNumero: string | null
  grupoModo: 'una_imagen' | 'separadas' | null
  grupoAncho: number | null
  grupoAlto: number | null
  creativoId: string | null
  creativoNombre: string | null
}

export type PiezaImpresion = {
  /** La valla (B-9) o el grupo (G-B). */
  numero: string
  /** Las vallas que cubre: una, o las del grupo de una sola imagen. */
  vallas: string[]
  ancho: number | null
  alto: number | null
  creativoId: string | null
  creativoNombre: string | null
}

export function piezasDeImpresion(filas: FilaVallaImpresion[]): PiezaImpresion[] {
  const ordenadas = [...filas].sort((a, b) => comparaNumero(a.numero, b.numero))
  const out: PiezaImpresion[] = []
  const grupos = new Set<string>()
  for (const f of ordenadas) {
    if (f.grupoId && f.grupoModo === 'una_imagen') {
      if (grupos.has(f.grupoId)) continue
      grupos.add(f.grupoId)
      const miembros = ordenadas.filter((x) => x.grupoId === f.grupoId)
      // El servidor pone la misma imagen en todo el grupo; si por algo no
      // coinciden, manda la primera que haya (como la ficha de la campaña).
      const conImagen = miembros.find((m) => m.creativoId)
      out.push({
        numero: f.grupoNumero ?? f.numero,
        vallas: miembros.map((m) => m.numero),
        ancho: f.grupoAncho,
        alto: f.grupoAlto,
        creativoId: conImagen?.creativoId ?? null,
        creativoNombre: conImagen?.creativoNombre ?? null,
      })
    } else {
      out.push({
        numero: f.numero,
        vallas: [f.numero],
        ancho: f.ancho,
        alto: f.alto,
        creativoId: f.creativoId,
        creativoNombre: f.creativoNombre,
      })
    }
  }
  return out
}
