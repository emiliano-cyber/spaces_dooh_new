'use client'

import { useState } from 'react'
import { ChevronRight, ChevronDown, Scale } from 'lucide-react'
import { CardColapsable } from '@/components/demo/ui/CardColapsable'
import {
  useContratos,
  usePagosRenta,
  usePredios,
  useSitios,
  useArrendadores,
  formatMonto,
  type ContratoArrendamiento,
} from '@/lib/data/client'
import { conciliacionRenta, type ConciliacionArrendador } from '@/lib/data/derive'
import { useIdioma } from '@/lib/i18n/contexto'

// ============================================================================
//  Cuadre de renta: qué se le debe a cada propietario y qué ya se le pagó.
//
//  Antes esto solo se podía saber contrato por contrato. La información estaba,
//  pero había que sumarla a mano y nadie lo hacía, así que en la práctica no se
//  sabía cuánto se le debía a un propietario con varios predios.
//
//  Se abre por propietario y se despliega por emplazamiento —el predio con todas
//  sus caras, o la pantalla suelta—, que es la unidad en la que se negocia.
//
//  Ordenado por deuda vencida: arriba está lo que hay que resolver hoy.
// ============================================================================

function Importe({ monto, n, tono }: { monto: number; n: number; tono?: 'error' | 'warn' }) {
  const { idioma } = useIdioma()
  if (!n) return <span className="text-muted">—</span>
  const color = tono === 'error' ? 'text-error' : tono === 'warn' ? 'text-[#9a6700]' : 'text-ink'
  return (
    <span className={color}>
      <span className="demo-num">{formatMonto(Math.round(monto), idioma)}</span>
      <span className="ml-1 text-[11px] text-muted">({n})</span>
    </span>
  )
}

export function ConciliacionCard({
  // Contratos que sobrevivieron al filtro de la página. `undefined` = sin
  // filtro. El cuadre se DERIVA de los contratos y sus pagos, así que acotarlos
  // acota la tarjeta entera sin tocar su lógica.
  contratosVisibles,
}: {
  contratosVisibles?: ContratoArrendamiento[]
} = {}) {
  // Se piden solo las cinco listas que el cuadre necesita, en vez de todo el
  // store: así la tabla no se vuelve a dibujar cada vez que cambia cualquier
  // otra cosa del estado global.
  const todosLosContratos = useContratos()
  const pagosRenta = usePagosRenta()
  const predios = usePredios()
  const sitios = useSitios()
  const arrendadores = useArrendadores()
  const [abiertos, setAbiertos] = useState<Set<string>>(new Set())
  const { idioma, t } = useIdioma()

  // `undefined` mientras el estado no ha hidratado: sin esto la tarjeta se
  // pintaría vacía un instante y parecería que no hay nada que cobrar.
  // 26/10 · y en vez de no pintar nada, el esqueleto de las demás tarjetas: la
  // sección ya no aparece de golpe a media lectura, empujando lo de abajo.
  if (!todosLosContratos || !pagosRenta) {
    return (
      <Marco>
        <div className="space-y-2 px-4 pb-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-8 animate-pulse rounded bg-surface-2" />
          ))}
        </div>
      </Marco>
    )
  }
  const contratos = contratosVisibles ?? todosLosContratos

  const filas: ConciliacionArrendador[] = conciliacionRenta({
    contratos,
    pagosRenta,
    predios: predios ?? [],
    sitios: sitios ?? [],
    arrendadores: arrendadores ?? [],
  } as any)
  // 26/10 · sin pagos la tarjeta se queda y lo dice. Antes devolvía `null` y la
  // sección se esfumaba: no se distinguía «no hay nada que cuadrar» de «no
  // cargó».
  if (!filas.length) {
    return (
      <Marco>
        <p className="px-4 pb-4 text-[13px] text-muted">
          {t('arrendadores.cuadre.vacio')}
        </p>
      </Marco>
    )
  }

  const alternar = (k: string) =>
    setAbiertos((prev) => {
      const s = new Set(prev)
      s.has(k) ? s.delete(k) : s.add(k)
      return s
    })

  const tot = filas.reduce(
    (a, f) => ({
      pagado: a.pagado + f.pagado.monto,
      pendiente: a.pendiente + f.pendiente.monto,
      vencido: a.vencido + f.vencido.monto,
    }),
    { pagado: 0, pendiente: 0, vencido: 0 },
  )

  return (
    <Marco>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wide text-muted">
                <th className="sticky left-0 z-[1] min-w-[8.5rem] max-w-[9rem] bg-surface sm:static sm:min-w-0 sm:max-w-none px-4 py-2 font-medium">{t('arrendadores.cuadre.col.arrendador')}</th>
                <th className="px-4 py-2 text-right font-medium">{t('arrendadores.cuadre.col.vencido')}</th>
                <th className="px-4 py-2 text-right font-medium">{t('arrendadores.cuadre.col.pendiente')}</th>
                <th className="px-4 py-2 text-right font-medium">{t('arrendadores.cuadre.col.pagado')}</th>
                <th className="px-4 py-2 text-center font-medium">{t('arrendadores.cuadre.col.proximo')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filas.map((f) => {
                const k = f.arrendadorId ?? 'sin'
                const abierto = abiertos.has(k)
                return (
                  <>
                    <tr
                      key={k}
                      className="cursor-pointer hover:bg-surface-2"
                      onClick={() => alternar(k)}
                    >
                      <td className="sticky left-0 z-[1] min-w-[8.5rem] max-w-[9rem] bg-surface sm:static sm:min-w-0 sm:max-w-none px-4 py-2.5">
                        <button
                          type="button"
                          className="flex min-h-[44px] items-center gap-1 text-left font-medium text-ink fino:min-h-0"
                          aria-expanded={abierto}
                        >
                          {abierto ? (
                            <ChevronDown className="h-3.5 w-3.5 text-muted" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 text-muted" />
                          )}
                          {/* El nombre del grupo sin arrendador lo pone `conciliacionRenta` en espanol. */}
                          {!f.arrendadorId && idioma !== 'es' ? t('arrendadores.cuadre.sin-arrendador') : f.arrendador}
                        </button>
                        <div className="ml-4.5 text-[11px] text-muted">
                          {t(f.emplazamientos.length === 1 ? 'arrendadores.cuadre.emplazamientos.uno' : 'arrendadores.cuadre.emplazamientos.otros', {
                            n: f.emplazamientos.length,
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Importe monto={f.vencido.monto} n={f.vencido.n} tono="error" />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Importe monto={f.pendiente.monto} n={f.pendiente.n} tono="warn" />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Importe monto={f.pagado.monto} n={f.pagado.n} />
                      </td>
                      <td className="px-4 py-2.5 text-center capitalize text-muted">
                        {f.proximoPeriodo ?? '—'}
                      </td>
                    </tr>

                    {abierto &&
                      f.emplazamientos.map((e) => (
                        <tr key={`${k}-${e.id}`} className="bg-surface-2/40">
                          <td className="py-2 pl-10 pr-4">
                            <div className="text-[12.5px] text-ink">{e.nombre}</div>
                            <div className="text-[11px] text-muted">
                              {e.tipo === 'PREDIO' ? t('arrendadores.cuadre.predio') : t('arrendadores.cuadre.suelta')} ·{' '}
                              {t(e.contratos === 1 ? 'arrendadores.cuadre.contratos.uno' : 'arrendadores.cuadre.contratos.otros', {
                                n: e.contratos,
                              })}
                            </div>
                          </td>
                          <td className="px-4 py-2 text-right">
                            <Importe monto={e.vencido.monto} n={e.vencido.n} tono="error" />
                          </td>
                          <td className="px-4 py-2 text-right">
                            <Importe monto={e.pendiente.monto} n={e.pendiente.n} tono="warn" />
                          </td>
                          <td className="px-4 py-2 text-right">
                            <Importe monto={e.pagado.monto} n={e.pagado.n} />
                          </td>
                          <td className="px-4 py-2 text-center capitalize text-muted">
                            {e.proximoPeriodo ?? '—'}
                          </td>
                        </tr>
                      ))}
                  </>
                )
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-border-strong bg-surface-2 text-[12.5px] font-medium">
                <td className="px-4 py-2.5 text-ink">{t('campanas.comun.total')}</td>
                <td className="demo-num px-4 py-2.5 text-right text-error">
                  {formatMonto(Math.round(tot.vencido), idioma)}
                </td>
                <td className="demo-num px-4 py-2.5 text-right text-[#9a6700]">
                  {formatMonto(Math.round(tot.pendiente), idioma)}
                </td>
                <td className="demo-num px-4 py-2.5 text-right text-ink">
                  {formatMonto(Math.round(tot.pagado), idioma)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
    </Marco>
  )
}

// La tarjeta, en un solo sitio para sus tres estados (cargando, vacía y con
// datos): el mismo `id` en los tres conserva el plegado guardado de cada uno.
function Marco({ children }: { children: React.ReactNode }) {
  const { t } = useIdioma()
  return (
    <CardColapsable
      id="arrendadores.cuadre"
      titulo={t('arrendadores.cuadre.titulo')}
      icono={<Scale className="h-4 w-4 text-muted" />}
      subtitulo={t('arrendadores.cuadre.sub')}
      contentClassName="px-0 pb-0"
    >
      {children}
    </CardColapsable>
  )
}
