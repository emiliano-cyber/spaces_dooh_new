import 'server-only'
import { z } from 'zod'
import { AppError, validar } from './errores'
import { filasAtribucionRenta, filasPropuestasResumen, filasProspectosNuevos } from './propuestas-resumen-repo'
import { hoyDeLaBase } from './finanzas-repo'
import { periodoDe, type TipoPeriodo } from '@/lib/finanzas-periodo'
import { resumirPropuestas, type PropuestaP } from '@/lib/propuestas-periodo'
import { contratoVigentePorSitio, rentaAtribuidaPorSitio, type DatosAtribucion } from '@/lib/data/derive'
import { periodosEnRango } from '@/lib/periodos'
import { DIAS_NUEVO, prospectosNuevos } from '@/lib/prospectos-nuevos'

// ============================================================================
//  lib/server/propuestas-resumen-controller.ts — El tablero de propuestas por
//  periodo (PROP-PER, 06/10). No conoce HTTP.
//
//  LA RENTA SALE DEL CONTRATO, no del campo opcional de la propuesta. Es la
//  misma fuente que `margenCampana` y los reportes (`rentaAtribuidaPorSitio`,
//  que además reparte la renta de un predio entre sus pantallas): una segunda
//  cuenta de la renta daría dos márgenes distintos para la misma pantalla. Se
//  multiplica por los MESES DE CALENDARIO de cada pantalla aprobada
//  (`periodosEnRango('mensual')`), la misma cuenta con la que se cobra.
//
//  Una pantalla sin contrato vigente no tiene costo CONOCIDO: la propuesta
//  queda «sin costo» y fuera de la ganancia, en vez de sumarle 0. Y el contrato
//  es el VIGENTE HOY, no el de las fechas de la propuesta: es la aproximación
//  que hacen también los reportes.
// ============================================================================

const TIPOS: TipoPeriodo[] = ['mes', 'mes-anterior', 'trimestre', 'trimestre-anterior', 'anio', 'rango']
const schema = z.object({
  periodo: z.enum(TIPOS as [TipoPeriodo, ...TipoPeriodo[]], { errorMap: () => ({ message: 'Periodo inválido' }) }),
  desde: z.string().optional(),
  hasta: z.string().optional(),
})

// `conGanancia` lo decide la ruta con el permiso de la SESIÓN (`finanzas.ver`):
// sin él no se lee ni un contrato.
//
// `soloDe` (ADR 0051 y CONTEO-DIA, 17/11): sin `comercial.aprobar`, solo lo
// propio —filas Y totales—. Hasta ese día un vendedor veía aquí el «por
// vendedor» del equipo entero.
export async function resumenPropuestasCtrl(
  query: Record<string, string | undefined>,
  conGanancia: boolean,
  soloDe: string | null = null,
) {
  const d = validar(schema, query)
  // Las lecturas no dependen unas de otras: van a la vez, no en fila.
  const [hoy, { propuestas, items }, atribucion, nuevos] = await Promise.all([
    hoyDeLaBase(),
    filasPropuestasResumen(soloDe),
    conGanancia ? filasAtribucionRenta() : null,
    // 19/11 · los prospectos nuevos no dependen del periodo elegido: son los
    // de la última semana, siempre. Viajan aquí porque ésta es la ruta que
    // alimenta el Resumen, y con la MISMA regla `soloDe` que sus propuestas.
    filasProspectosNuevos(soloDe, DIAS_NUEVO),
  ])
  let periodo
  try {
    periodo = periodoDe(d.periodo, hoy, { desde: d.desde, hasta: d.hasta })
  } catch (e) {
    throw new AppError(e instanceof Error ? e.message : 'Periodo inválido', 400)
  }

  const costoDe = atribucion ? costosDeRenta(items, atribucion) : new Map<string, number | null>()

  // BONIFICACION (dueño, 26/11) · una bonificación no es venta: fuera de
  // generadas, aprobadas, tasa de cierre, ganancia y vendedores. Va aparte:
  // las aprobadas en el periodo, lo que valen a precio de lista y lo que se
  // cobra.
  const bonificadas = propuestas.filter(
    (p) => p.bonificacion && p.estatus === 'APROBADA' && p.aprobada && p.aprobada >= periodo.desde && p.aprobada <= periodo.hasta,
  )
  const bonificaciones = {
    aprobadas: bonificadas.length,
    valorLista: bonificadas.reduce((s, p) => s + (p.valorLista ?? 0), 0),
    cobrado: bonificadas.reduce((s, p) => s + (p.venta ?? 0), 0),
  }

  const props: PropuestaP[] = propuestas.filter((p) => !p.bonificacion).map((p) => ({
    id: p.id,
    folio: p.folio ?? '—',
    nombre: p.nombre,
    estatus: p.estatus,
    creada: p.creada,
    aprobada: p.aprobada,
    rechazada: p.rechazada,
    vendedorId: p.vendedorId,
    vendedor: p.vendedor,
    venta: p.venta,
    costoRenta: conGanancia ? (costoDe.get(p.id) ?? null) : null,
  }))

  return {
    periodo,
    hoy,
    conGanancia,
    resumen: resumirPropuestas(props, periodo, conGanancia),
    bonificaciones,
    prospectosNuevos: prospectosNuevos(nuevos, new Date()),
  }
}

function costosDeRenta(
  items: { propuestaId: string; sitioId: string; fechaInicio: string; fechaFin: string }[],
  { sitios, contratos }: Awaited<ReturnType<typeof filasAtribucionRenta>>,
): Map<string, number | null> {
  // Las mismas funciones que corre el navegador sobre el estado completo, con
  // solo las columnas que leen (`filasAtribucionRenta`): id, predio y caras de
  // la pantalla; anclaje, estatus y renta del contrato. El tipo del store es
  // más ancho y TypeScript no los iguala.
  const estado = { sitios, contratos } as unknown as DatosAtribucion
  const vigente = contratoVigentePorSitio(estado)
  const mensual = rentaAtribuidaPorSitio(estado)
  // v0.12.3 · una pantalla PROPIA tiene costo de renta CONOCIDO: cero. No deja
  // la propuesta «sin costo» como una rentada sin contrato.
  const propias = new Set(sitios.filter((s) => s.propio === true).map((s) => s.id))
  const out = new Map<string, number | null>()
  for (const it of items) {
    if (out.get(it.propuestaId) === null) continue // ya sin costo conocido
    if (propias.has(it.sitioId)) {
      out.set(it.propuestaId, out.get(it.propuestaId) ?? 0)
      continue
    }
    if (!vigente.has(it.sitioId)) {
      out.set(it.propuestaId, null)
      continue
    }
    const meses = periodosEnRango('mensual', it.fechaInicio, it.fechaFin) ?? 0
    const costo = (mensual.get(it.sitioId) ?? 0) * meses
    out.set(it.propuestaId, Math.round(((out.get(it.propuestaId) ?? 0) + costo) * 100) / 100)
  }
  return out
}
