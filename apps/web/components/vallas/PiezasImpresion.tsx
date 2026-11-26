'use client'

import { useIdioma } from '@/lib/i18n/contexto'
import { medidaEnIdioma } from '@/components/operaciones/ArteEnSitio'
import type { PiezaImpresion } from '@/lib/vallas/impresion'

// ============================================================================
//  LA IMPRESIÓN POR VALLA (dueño, 26/11) · lo que la imprenta lee dentro de
//  una orden (o de un pendiente) de un sitio de vallas: cada pieza con su
//  medida y su imagen. Un grupo de una sola imagen es UNA pieza, a la medida
//  del grupo. Una pieza sin imagen se ve, en rojo: es lo que falta.
//  Las piezas las arma el servidor (`lib/vallas/impresion.ts`); aquí solo se
//  pintan. Sin piezas, no se pinta nada (la orden es por sitio, como antes).
// ============================================================================

export function PiezasImpresion({
  piezas,
  onAbrirArte,
}: {
  piezas: PiezaImpresion[] | undefined
  onAbrirArte?: (creativoId: string) => void
}) {
  const { t, idioma } = useIdioma()
  if (!piezas?.length) return null
  return (
    <div className="mt-1.5">
      <p className="mb-0.5 text-[11px] font-medium text-muted">{t('vallas.impresion.titulo')}</p>
      <ul className="m-0 list-none space-y-0.5 p-0">
        {piezas.map((p) => (
          <li key={p.numero} className="flex flex-wrap items-baseline gap-x-2 text-[12px]">
            <span className="demo-num font-medium text-ink">
              {p.vallas.length > 1 ? t('vallas.impresion.grupo', { grupo: p.numero, vallas: p.vallas.join(', ') }) : p.numero}
            </span>
            <span className="demo-num text-muted">
              {p.ancho && p.alto ? medidaEnIdioma(p.ancho, p.alto, idioma) : t('vallas.impresion.sin-medida')}
            </span>
            {p.creativoId ? (
              onAbrirArte ? (
                <button type="button" className="text-info hover:underline" onClick={() => onAbrirArte(p.creativoId!)}>
                  {p.creativoNombre}
                </button>
              ) : (
                <span className="text-ink">{p.creativoNombre}</span>
              )
            ) : (
              <span className="text-danger">{t('vallas.impresion.sin-imagen')}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
