'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Clock } from 'lucide-react'
import { Button } from '@/components/demo/ui/Button'
import { useSesionCtx } from '@/components/demo/shell/SesionContext'
import { puedeAprobarEnCampana } from '@/lib/roles'
import { cambiosProgramadosApi, cancelarCambioProgramadoApi, type CambioProgramadoApi } from '@/lib/data/estado-api'
import { formatFechaHora, useCreatividades } from '@/lib/data/client'
import type { ClaveTexto } from '@/lib/i18n/diccionario'
import { useIdioma } from '@/lib/i18n/contexto'
import { EVENTO_CAMBIO_PROGRAMADO } from './ActualizarCampana'

// ============================================================================
//  07/12 · los cambios de creativo programados de una campaña, en su ficha:
//  los pendientes con «Cancelar» (Dueño o Administrador) y los últimos ya
//  resueltos, con qué pasó. Sin ninguno, no ocupa sitio.
// ============================================================================

const TONO: Record<CambioProgramadoApi['estado'], string> = {
  PENDIENTE: 'text-info',
  HECHO: 'text-success',
  FALLIDO: 'text-error',
  CANCELADO: 'text-muted',
  DESCARTADO: 'text-warning',
}

export function CambiosProgramadosCampana({ campanaId }: { campanaId: string }) {
  const { t, idioma } = useIdioma()
  const { sesion } = useSesionCtx()
  const puedeCancelar = puedeAprobarEnCampana(sesion?.usuario?.rol)
  const creatividades = useCreatividades()
  const [cambios, setCambios] = useState<CambioProgramadoApi[]>([])
  const [ocupado, setOcupado] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    try {
      setCambios(await cambiosProgramadosApi(campanaId))
    } catch {
      // Sin la lista la ficha sigue sirviendo: no se grita por esto.
      setCambios([])
    }
  }, [campanaId])

  useEffect(() => {
    void cargar()
    const recargar = () => void cargar()
    window.addEventListener(EVENTO_CAMBIO_PROGRAMADO, recargar)
    return () => window.removeEventListener(EVENTO_CAMBIO_PROGRAMADO, recargar)
  }, [cargar])

  // Los pendientes y los 3 últimos resueltos: lo de hace semanas ya no se mira.
  const pendientes = cambios.filter((c) => c.estado === 'PENDIENTE')
  const resueltos = cambios.filter((c) => c.estado !== 'PENDIENTE').slice(0, 3)
  const lista = [...pendientes.sort((a, b) => a.ejecutarEn.localeCompare(b.ejecutarEn)), ...resueltos]
  if (!lista.length) return null

  // Un creativo que nunca se publicó se BORRA al quitarlo (no queda ni su
  // nombre): en vez de un «—» suelto, se dice qué pasó con él (07/12, visto
  // en el navegador).
  const nombres = (ids: string[]) =>
    ids
      .map((id) => creatividades?.find((cr) => cr.id === id)?.nombre ?? t('campanas.programados.retirado'))
      .join(', ') || '—'

  async function cancelar(id: string) {
    setOcupado(id)
    try {
      await cancelarCambioProgramadoApi(campanaId, id)
      toast.success(t('campanas.programados.cancelado'))
      await cargar()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('campanas.programados.error'))
    }
    setOcupado(null)
  }

  return (
    <div className="rounded border border-border bg-surface-2/50 p-3 text-[12px]">
      <p className="m-0 flex items-center gap-1.5 font-medium text-ink">
        <Clock className="h-3.5 w-3.5" aria-hidden /> {t('campanas.programados.titulo')}
      </p>
      <ul className="m-0 mt-2 list-none divide-y divide-border p-0">
        {lista.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="demo-num font-medium text-ink">{formatFechaHora(c.ejecutarEn, idioma)}</span>
                <span className={TONO[c.estado]}>
                  {t(`campanas.programados.estado.${c.estado.toLowerCase()}` as ClaveTexto)}
                </span>
              </div>
              <div className="text-muted">
                {t('campanas.programados.resumen', { eliminar: nombres(c.eliminar), aprobar: nombres(c.aprobar) })}
                {' · '}
                {t('campanas.programados.por', { quien: c.creadoPorNombre })}
              </div>
              {c.resultado && c.estado !== 'HECHO' && <div className="text-muted">{c.resultado}</div>}
            </div>
            {c.estado === 'PENDIENTE' && puedeCancelar && (
              <Button size="sm" variant="secondary" disabled={ocupado === c.id} onClick={() => cancelar(c.id)}>
                {t('campanas.programados.cancelar')}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
