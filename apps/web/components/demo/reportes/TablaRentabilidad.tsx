'use client'

import { useCallback, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useIdioma } from '@/lib/i18n/contexto'
import { interpolarNodos } from '@/lib/i18n/nodos'
import type { ClaveTexto } from '@/lib/i18n/diccionario'
import type { FilaRentabilidad, ReporteRentabilidad } from '@/lib/data/reportes'
import { formatFecha } from '@/lib/data/derive'
import {
  columnasDesglose,
  columnasDeDimension,
  etiquetaDePeriodo,
  textoDeFila,
  desgloseDeFila,
  formatoCelda,
  ordenarFilas,
  resumenVisitasPorTipo,
  totalDeColumna,
  valorDeColumna,
  type ColumnaReporte,
  type DefinicionColumna,
  type Orden,
  notaDeArrendador,
} from './tabla'

// ============================================================================
//  La tabla del reporte. Pinta LAS COLUMNAS DE SU DIMENSIÓN, y ordena.
// ----------------------------------------------------------------------------
//  Pintaba siempre las siete de `sitio`, y por eso «Por operación» calculaba
//  bien sin enseñar ni una visita ni una hora. El juego de columnas, el
//  encabezado de la primera y el orden inicial salen de `tabla.ts`, que sí se
//  prueba: aquí no llega vitest (no monta jsdom), así que este archivo no
//  decide nada — recorre lo que la dimensión declara.
// ============================================================================

function Celda({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={cn('px-2 py-2 align-middle', className)}>{children}</td>
}

// Rojo si pierde, verde si gana. El color lo pone quien pinta, no el
// formateador (`formatMonto` ya mete los negativos entre paréntesis, que es la
// convención contable: «$ -156,986.66» se lee mal en una columna de cifras).
// La primera columna (el nombre) se queda FIJA al desplazar la tabla de lado:
// en un teléfono, con nueve columnas, al llegar al margen ya no se sabía de qué
// pantalla era la cifra. Lleva fondo propio para que las cifras no se
// transparenten por debajo (rediseño del 2026-10-26).
const FIJA = 'sticky left-0 z-[1] bg-surface'

const tonoMargen = (n: number) => (n < 0 ? 'text-error' : n > 0 ? 'text-success' : 'text-ink')

// Solo las columnas de margen se colorean. Pintar de rojo un costo alto diría
// que gastar es un fallo, y el ingreso ya se lee por su magnitud.
const COLOREADAS: ReadonlySet<ColumnaReporte> = new Set<ColumnaReporte>([
  'margenBruto',
  'margenBrutoPct',
  'margenBrutoPorM2',
])

// El porqué de la raya, en el título de la celda: sin él, una celda con «—» se
// lee como un dato que falta por un fallo. Son los dos `null` con significado
// que devuelve el motor.
//
// Desde el lote de ingles (2026-11-02) cada motivo es una clave del
// diccionario; el espanol es el de siempre.
const MOTIVO_RAYA: Partial<Record<ColumnaReporte, ClaveTexto>> = {
  margenBrutoPct: 'reportes.tabla.raya.margen-pct',
  costoOperacionPct: 'reportes.tabla.raya.operacion-pct',
  horasEnSitio: 'reportes.tabla.raya.horas',
}

export function TablaRentabilidad({
  reporte,
  orden,
  onOrdenar,
}: {
  reporte: ReporteRentabilidad
  orden: Orden
  onOrdenar: (columna: ColumnaReporte) => void
}) {
  // `tr` y no `t`: aqui `t` ya son los totales del servidor.
  const { t: tr, idioma } = useIdioma()
  const columnas = columnasDeDimension(reporte.dimension, idioma)
  const filas = ordenarFilas(reporte.filas, orden, reporte.dimension)
  const t = reporte.totales
  // Qué filas tienen abierto su desglose por periodo. Es estado de PRESENTACIÓN
  // y vive aquí: no cambia lo que se le pide al endpoint.
  const [abiertas, setAbiertas] = useState<ReadonlySet<string>>(new Set())
  const alternar = useCallback((clave: string) => {
    setAbiertas((previas) => {
      const siguientes = new Set(previas)
      if (!siguientes.delete(clave)) siguientes.add(clave)
      return siguientes
    })
  }, [])

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-b border-border text-[11px] uppercase tracking-wide text-muted">
            {columnas.map((c) => (
              <th
                key={c.clave}
                // `whitespace-nowrap` en las numéricas: con nueve columnas, la
                // celda de una cifra se estrecha hasta partir «$ 144,000.00» en
                // dos renglones, y una cifra partida no se lee de un vistazo
                // —esto se presenta en un proyector—. La tabla ya tiene
                // `overflow-x-auto`, así que el ancho que falte se desplaza.
                className={cn('px-2 py-2 font-medium', c.numerica && 'whitespace-nowrap text-right', c.clave === 'etiqueta' && FIJA)}
              >
                <button
                  type="button"
                  onClick={() => onOrdenar(c.clave)}
                  className={cn(
                    // `text-[11px]` también en el botón: sin él tomaba el tamaño
                    // propio del botón y la cabecera se veía más grande que la
                    // declarada en el `tr` (visto en pantalla el 2026-10-26).
                    // La columna activa va en negrita además de la flecha.
                    'inline-flex min-h-[44px] items-center gap-1 text-[11px] uppercase tracking-wide hover:text-ink fino:min-h-0',
                    orden.columna === c.clave && 'font-semibold text-ink',
                  )}
                >
                  {c.label}
                  {/* La flecha solo en la columna activa: una flecha en cada
                      cabecera no dice por cuál está ordenada la tabla. */}
                  {orden.columna === c.clave ? (
                    orden.direccion === 'asc' ? (
                      <ArrowUp className="h-3 w-3" />
                    ) : (
                      <ArrowDown className="h-3 w-3" />
                    )
                  ) : null}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {filas.map((f: FilaRentabilidad) => {
            const periodos = desgloseDeFila(f)
            const abierta = abiertas.has(f.clave)
            return (
              <FilaTabla
                key={f.clave}
                fila={f}
                columnas={columnas}
                dimension={reporte.dimension}
                periodos={periodos}
                abierta={abierta}
                onAlternar={alternar}
              />
            )
          })}
        </tbody>
        <tfoot>
          {/* El total viene del SERVIDOR (`reporte.totales`) y no se suma aquí:
              dos sumas de lo mismo divergen, y la del servidor es la que cuadra
              con el desglose por periodo. Las columnas que `Totales` no trae
              salen en blanco a propósito — ver `TOTALIZABLES` en `tabla.ts`:
              promediar un cociente por fila daría una cifra que no es de nadie. */}
          <tr className="border-t-2 border-border-strong font-medium">
            {columnas.map((c) => {
              if (c.clave === 'etiqueta') {
                return (
                  <Celda key={c.clave} className={cn('text-ink', FIJA)}>
                    {interpolarNodos(tr('reportes.tabla.total'), { n: filas.length })}
                  </Celda>
                )
              }
              const v = totalDeColumna(t as unknown as Record<string, number | null>, c)
              return (
                <Celda
                  key={c.clave}
                  className={cn(
                    'demo-num whitespace-nowrap text-right',
                    c.totalizable && COLOREADAS.has(c.clave) && v != null && tonoMargen(v),
                  )}
                >
                  {c.totalizable ? formatoCelda(v, c.formato, idioma) : ''}
                </Celda>
              )
            })}
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

function FilaTabla({
  fila,
  columnas,
  dimension,
  periodos,
  abierta,
  onAlternar,
}: {
  fila: FilaRentabilidad
  columnas: DefinicionColumna[]
  dimension: ReporteRentabilidad['dimension']
  periodos: ReturnType<typeof desgloseDeFila>
  abierta: boolean
  onAlternar: (clave: string) => void
}) {
  const hayDesglose = periodos.length > 1
  const { t, idioma } = useIdioma()
  // La etiqueta y el detalle que escribe el motor (las filas «Sin asignar» y
  // «Sin vendedor», el trimestre) en el idioma de la pantalla; lo demas es dato.
  const texto = textoDeFila(dimension, fila, idioma)
  return (
    <>
      <tr className="group hover:bg-surface-2">
        {columnas.map((c) => {
          if (c.clave === 'etiqueta') {
            return (
              <Celda key={c.clave} className={cn(FIJA, 'group-hover:bg-surface-2')}>
                <div className="flex items-start gap-1">
                  {/* El desglose se ofrece solo cuando hay más de un bucket: con
                      uno, la fila desplegable repetiría la fila de arriba. */}
                  {hayDesglose ? (
                    <button
                      type="button"
                      onClick={() => onAlternar(fila.clave)}
                      aria-expanded={abierta}
                      className="-m-3 inline-flex h-[44px] w-[44px] items-center justify-center border-0 bg-transparent p-0 text-muted hover:text-ink fino:m-0 fino:mt-0.5 fino:h-auto fino:w-auto"
                      title={abierta ? t('reportes.tabla.desglose.ocultar') : t('reportes.tabla.desglose.ver')}
                    >
                      {abierta ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                    </button>
                  ) : (
                    <span className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>
                    <span className="text-ink">{texto.etiqueta}</span>
                    {/* El detalle desambigua nombres repetidos, y el arrendador dice
                        a quién se le paga la renta que sale en «costo del espacio».
                        DÓNDE se dice y dónde no lo decide `notaDeArrendador`, en
                        `tabla.ts`: aquí dentro esa condición no la probaba nadie,
                        y por eso llegó a pintar «sin contrato» debajo de una razón
                        social — donde afirma un problema que no existe. */}
                    <span className="block text-[11px] text-muted">
                      {[
                        texto.detalle || null,
                        notaDeArrendador(dimension, fila.tieneContrato, fila.arrendador, fila.propia === true, idioma),
                        // Las visitas por tipo van bajo el nombre y no en una
                        // columna: son un objeto tipo→conteo, y una columna con
                        // «Herrería 3 · Inspección 1» no se puede ordenar.
                        resumenVisitasPorTipo(fila.visitasPorTipo, idioma) || null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                </div>
              </Celda>
            )
          }
          const v = valorDeColumna(fila, c)
          const motivoRaya = v == null ? MOTIVO_RAYA[c.clave] : undefined
          const raya = motivoRaya ? t(motivoRaya) : undefined
          return (
            <Celda
              key={c.clave}
              className={cn(
                'demo-num whitespace-nowrap text-right',
                c.clave === 'margenBruto' && 'font-medium',
                v == null && 'text-muted',
                v != null && COLOREADAS.has(c.clave) && tonoMargen(Number(v)),
              )}
            >
              <span title={raya}>{formatoCelda(v, c.formato, idioma)}</span>
              {/* El denominador de las horas, pegado a la cifra: «12.5 h» sobre
                  cuatro visitas y sobre una no dicen lo mismo, y `horasEnSitio`
                  solo mide las que tienen las dos marcas de tiempo. */}
              {c.clave === 'horasEnSitio' && v != null && fila.visitasConDuracion != null ? (
                <span className="block text-[10px] text-muted">
                  {interpolarNodos(t('reportes.tabla.horas-de'), {
                    n: fila.visitasConDuracion,
                    visitas: t(fila.visitasConDuracion === 1 ? 'reportes.tabla.visitas.uno' : 'reportes.tabla.visitas.otros'),
                  })}
                </span>
              ) : null}
            </Celda>
          )
        })}
      </tr>
      {abierta ? (
        <tr className="bg-surface-2">
          <td colSpan={columnas.length} className="px-6 py-2">
            {/* El desglose por bucket que el motor ya devuelve en `periodos[]`
                para toda dimensión. En el orden del SERVIDOR: es una serie de
                tiempo, y reordenarla por importe la hace ilegible. */}
            <table className="w-full text-left text-[12px]">
              <thead>
                <tr className="text-[10px] uppercase tracking-wide text-muted">
                  {columnasDesglose(idioma).map((c) => (
                    <th
                      key={String(c.clave)}
                      className={cn('px-2 py-1 font-medium', c.formato !== 'texto' && 'text-right')}
                    >
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periodos.map((p) => (
                  <tr key={p.clave}>
                    {columnasDesglose(idioma).map((c) => (
                      <td
                        key={String(c.clave)}
                        className={cn(
                          'px-2 py-1',
                          c.formato === 'texto' ? 'text-ink' : 'demo-num whitespace-nowrap text-right',
                          c.clave === 'margenBruto' && tonoMargen(p.margenBruto),
                        )}
                        // En espanol, las fechas ISO de siempre; en ingles, como el
                        // titulo de la tarjeta («Jan 1, 2026»).
                        title={
                          c.clave === 'etiqueta'
                            ? t('reportes.rango', {
                                desde: idioma === 'es' ? p.desde : formatFecha(p.desde, idioma),
                                hasta: idioma === 'es' ? p.hasta : formatFecha(p.hasta, idioma),
                              })
                            : undefined
                        }
                      >
                        {c.clave === 'etiqueta'
                          ? etiquetaDePeriodo(p, idioma)
                          : formatoCelda(p[c.clave] as string | number | null, c.formato, idioma)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </td>
        </tr>
      ) : null}
    </>
  )
}
