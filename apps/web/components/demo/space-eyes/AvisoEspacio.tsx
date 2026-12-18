'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { HardDrive } from 'lucide-react'
import { cn } from '@/lib/cn'
import { seApi } from '@/lib/data/space-eyes-se'
import { useSesionCtx } from '@/components/demo/shell/SesionContext'
import { esMando } from '@/lib/roles'
import { useIdioma } from '@/lib/i18n/contexto'
import type { ResumenEspacio } from '@/lib/space-eyes-espacio'

// ============================================================================
//  El aviso de espacio, arriba de TODAS las pantallas de Space Eyes, solo
//  cuando hace falta: amarillo al 80% (o si se llena en menos de un mes), rojo
//  al 90% (o en menos de una semana). Lo decide Space Eye (`nivel`), no esta
//  pieza. Con espacio de sobra no se pinta nada: un aviso permanente deja de
//  leerse.
//
//  Si Space Eye no contesta o es más viejo que esta pantalla, se calla: el
//  aviso es una ayuda, no puede tumbar la pantalla de equipos.
// ============================================================================

const CADA_MS = 10 * 60 * 1000

export function AvisoEspacio() {
  const { t } = useIdioma()
  const { sesion } = useSesionCtx()
  const ruta = usePathname()
  const [d, setD] = useState<ResumenEspacio | null>(null)

  useEffect(() => {
    let vivo = true
    const pedir = () =>
      seApi<ResumenEspacio>('almacenamiento', { esperaMax: 8000 })
        .then((r) => vivo && setD(r))
        .catch(() => {})
    void pedir()
    const id = setInterval(pedir, CADA_MS)
    return () => {
      vivo = false
      clearInterval(id)
    }
  }, [])

  // En la propia pantalla de almacenamiento sobra: ya lo dice en grande.
  if (!d || d.nivel === 'ok' || ruta?.includes('/space-eyes/almacenamiento')) return null
  const critico = d.nivel === 'critico'
  const pct = Math.round(d.disco?.uso_pct ?? 0)

  return (
    <div
      role={critico ? 'alert' : 'status'}
      className={cn(
        'mb-4 flex flex-wrap items-center gap-3 rounded-md border p-3 text-[13px]',
        critico ? 'border-[#dc262640] bg-error-soft text-error' : 'border-[#b4530940] bg-warning-soft text-warning',
      )}
    >
      <HardDrive className="h-4 w-4 shrink-0" />
      <p className="min-w-[12rem] flex-1">
        {t(critico ? 'spaceeyes.espacio.banner.critico' : 'spaceeyes.espacio.banner.aviso', { pct })}
        {d.dias_para_llenar != null && d.dias_para_llenar <= 60 && (
          <> {t('spaceeyes.espacio.banner.dias', { dias: d.dias_para_llenar })}</>
        )}
      </p>
      {esMando(sesion?.usuario?.rol) && (
        <Link href="/space-eyes/almacenamiento" className="inline-flex min-h-[44px] items-center font-semibold underline underline-offset-2 fino:min-h-0">
          {t('spaceeyes.espacio.banner.ver')}
        </Link>
      )}
    </div>
  )
}
