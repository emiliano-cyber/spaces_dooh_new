'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { ShieldCheck } from 'lucide-react'
import { Button } from '@/components/demo/ui/Button'
import { useIdioma } from '@/lib/i18n/contexto'
import { useSesionCtx } from '@/components/demo/shell/SesionContext'
import { esMando } from '@/lib/roles'
import { formatFecha } from '@/lib/data/derive'
import { TIPOS_EXCEPCION, type ExcepcionSitio, type TipoExcepcion } from '@/lib/sitio-excepciones'
import { ponerExcepcionSitioApi, quitarExcepcionSitioApi } from '@/lib/data/sitios-api'

// ============================================================================
//  SITIO-EXCEPCIONES (dueño, 26/11) · lo que este sitio tiene permitido por
//  excepción, en su ficha. Todos lo VEN (quien vende tiene que saber por qué
//  un sitio se vende con el contrato incompleto); solo el Dueño o un Admin lo
//  ponen o lo quitan, con motivo. Lo demás lo hace cumplir el servidor.
// ============================================================================

const CLAVE = {
  CONTRATO_INCOMPLETO: 'comercial.excepciones.contrato',
  MISMA_CATEGORIA: 'comercial.excepciones.categoria',
} as const

export function ExcepcionesSitio({ sitioId, excepciones }: { sitioId: string; excepciones?: ExcepcionSitio[] }) {
  const { t, idioma } = useIdioma()
  const { sesion } = useSesionCtx()
  const mando = esMando(sesion?.usuario?.rol)
  const [abierta, setAbierta] = useState<TipoExcepcion | null>(null)
  const [motivo, setMotivo] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const lista = excepciones ?? []
  if (!mando && !lista.length) return null

  const poner = async (tipo: TipoExcepcion) => {
    setOcupado(true)
    try {
      await ponerExcepcionSitioApi(sitioId, tipo, motivo.trim())
      setAbierta(null)
      setMotivo('')
      toast.success(t('comercial.excepciones.puesta'))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setOcupado(false)
    }
  }
  const quitar = async (tipo: TipoExcepcion) => {
    setOcupado(true)
    try {
      await quitarExcepcionSitioApi(sitioId, tipo)
      toast.success(t('comercial.excepciones.quitada'))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className="rounded-md border border-border p-3" data-excepciones>
      <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-ink">
        <ShieldCheck className="h-4 w-4 text-accent" strokeWidth={1.75} /> {t('comercial.excepciones.titulo')}
      </div>
      <ul className="list-none space-y-2 p-0">
        {TIPOS_EXCEPCION.map((tipo) => {
          const e = lista.find((x) => x.tipo === tipo)
          if (!e && !mando) return null
          return (
            <li key={tipo} className="text-[12px]" data-excepcion={tipo} data-activa={e ? '1' : '0'}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className={e ? 'font-medium text-ink' : 'text-muted'}>{t(CLAVE[tipo])}</div>
                  {e && (
                    <div className="text-[11px] text-muted">
                      {t('comercial.excepciones.quien', { quien: e.usuarioNombre, fecha: formatFecha(e.creadoEn, idioma), motivo: e.motivo })}
                    </div>
                  )}
                </div>
                {mando &&
                  (e ? (
                    <Button size="sm" variant="secondary" disabled={ocupado} onClick={() => quitar(tipo)}>
                      {t('comercial.excepciones.quitar')}
                    </Button>
                  ) : (
                    abierta !== tipo && (
                      <Button size="sm" variant="secondary" disabled={ocupado} onClick={() => { setAbierta(tipo); setMotivo('') }}>
                        {t('comercial.excepciones.permitir')}
                      </Button>
                    )
                  ))}
              </div>
              {mando && !e && abierta === tipo && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <input
                    className="min-w-0 flex-1 rounded border border-border bg-surface px-2 py-1 text-[12px]"
                    placeholder={t('comercial.excepciones.motivo')}
                    aria-label={t('comercial.excepciones.motivo')}
                    value={motivo}
                    maxLength={500}
                    onChange={(ev) => setMotivo(ev.target.value)}
                  />
                  <Button size="sm" disabled={ocupado || motivo.trim().length < 3} onClick={() => poner(tipo)}>
                    {t('comercial.excepciones.guardar')}
                  </Button>
                  <Button size="sm" variant="secondary" disabled={ocupado} onClick={() => setAbierta(null)}>
                    {t('comun.cancelar')}
                  </Button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {mando && <p className="mt-2 text-[11px] text-muted">{t('comercial.excepciones.nota')}</p>}
    </div>
  )
}
