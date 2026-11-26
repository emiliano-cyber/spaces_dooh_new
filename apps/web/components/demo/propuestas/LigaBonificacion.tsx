'use client'

import Link from 'next/link'
import { Gift } from 'lucide-react'
import { useIdioma } from '@/lib/i18n/contexto'
import { useCampanas, usePropuestas } from '@/lib/data/client'

// ============================================================================
//  LA LIGA DE UNA BONIFICACIÓN (dueño, 26/11) · las dos fichas se nombran una
//  a la otra: la propuesta que bonifica dice a qué campaña pagada, y la campaña
//  pagada dice qué bonificaciones tiene (y la campaña que nació de una
//  bonificación dice de cuál). Todo sale del store: `propuestas.bonificaCampanaId`
//  y `campanas.propuestaId`. Un vendedor solo ve sus propuestas, así que ve
//  solo las bonificaciones suyas: es la misma regla de siempre.
// ============================================================================

const caja = 'flex items-start gap-2 rounded-md border border-[#7c3aed40] bg-[#7c3aed0d] p-2.5 text-[12px] text-ink'

/** En la ficha de la PROPUESTA: «Bonificación de la campaña …». */
export function BonificacionDePropuesta({ bonificaCampanaId }: { bonificaCampanaId: string | null | undefined }) {
  const { t } = useIdioma()
  const campanas = useCampanas()
  if (!bonificaCampanaId) return null
  const c = campanas?.find((x) => x.id === bonificaCampanaId)
  const nombre = c ? (c.folio ? `${c.folio} · ${c.nombre}` : c.nombre) : t('propuestas.bonificacion.campana-oculta')
  return (
    <div className={caja} data-bonificacion>
      <Gift className="mt-0.5 h-4 w-4 shrink-0 text-[#7c3aed]" aria-hidden />
      <div>
        <p className="m-0 font-medium">
          {t('propuestas.bonificacion.de')}{' '}
          {c ? (
            <Link href={`/campanas/${c.id}`} className="text-info hover:underline">
              {nombre}
            </Link>
          ) : (
            nombre
          )}
        </p>
        <p className="m-0 text-muted">{t('propuestas.bonificacion.nota')}</p>
      </div>
    </div>
  )
}

/** En la ficha de la CAMPAÑA: de quién es bonificación, y sus bonificaciones. */
export function BonificacionesDeCampana({ campanaId, propuestaId }: { campanaId: string; propuestaId: string | null | undefined }) {
  const { t } = useIdioma()
  const propuestas = usePropuestas()
  const campanas = useCampanas()
  if (!propuestas) return null
  const origen = propuestaId ? propuestas.find((p) => p.id === propuestaId) : undefined
  const pagada = origen?.bonificaCampanaId ? campanas?.find((c) => c.id === origen.bonificaCampanaId) : undefined
  const suyas = propuestas.filter((p) => p.bonificaCampanaId === campanaId)
  if (!origen?.bonificaCampanaId && suyas.length === 0) return null
  return (
    <div className={caja} data-bonificacion>
      <Gift className="mt-0.5 h-4 w-4 shrink-0 text-[#7c3aed]" aria-hidden />
      <div className="space-y-1">
        {origen?.bonificaCampanaId && (
          <p className="m-0 font-medium">
            {t('campanas.bonificacion.es-de')}{' '}
            {pagada ? (
              <Link href={`/campanas/${pagada.id}`} className="text-info hover:underline">
                {pagada.folio ? `${pagada.folio} · ${pagada.nombre}` : pagada.nombre}
              </Link>
            ) : (
              t('propuestas.bonificacion.campana-oculta')
            )}
          </p>
        )}
        {suyas.length > 0 && (
          <>
            <p className="m-0 font-medium">{t('campanas.bonificacion.tiene')}</p>
            <ul className="m-0 list-none space-y-0.5 p-0">
              {suyas.map((p) => (
                <li key={p.id}>
                  <Link href={`/propuestas/${p.id}`} className="text-info hover:underline">
                    {p.folio ? `${p.folio} · ${p.nombre}` : p.nombre}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="m-0 text-muted">{t('propuestas.bonificacion.nota')}</p>
      </div>
    </div>
  )
}
