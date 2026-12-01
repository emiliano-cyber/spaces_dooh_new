'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/demo/ui/Button'
import { actualizarPropuestaApi } from '@/lib/data/estado-api'
import { formatFecha } from '@/lib/data/client'
import { useIdioma } from '@/lib/i18n/contexto'

// ============================================================================
//  Condiciones y vigencia de UNA propuesta (PROP-COMPLETA, decisión del dueño
//  del 29/10).
//
//  · Las condiciones nacen copiadas de la plantilla de la organización
//    (Administración) y aquí se ajustan para este cliente. Salen en el
//    documento imprimible y en la liga pública.
//  · La vigencia la pone el servidor al ENVIAR (hoy + los días de la
//    organización). Aquí se puede alargar o acortar; vencida, la liga no deja
//    aceptar, y la manera de reabrirla es poner otra fecha o volver a enviarla.
//
//  CAMBIO-ARTE (dueño, 01/12) · «en la cotización se debe de aclarar» el
//  cambio de arte: cuántos incluye y qué cuesta uno adicional (texto libre,
//  no genera cargos). Sale en el documento y en la liga del cliente.
//
//  Ninguno de los dos cambia el precio, así que no suben la versión. Una
//  propuesta APROBADA es inmutable y aquí solo se leen.
// ============================================================================

const cls =
  'rounded border border-border-strong bg-surface px-2 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent'

export function BloqueCondicionesVigencia({
  propuestaId,
  condiciones,
  vigenteHasta,
  vencida,
  editable,
  cambiosArteIncluidos = null,
  cambioArteAdicional = null,
}: {
  propuestaId: string
  condiciones: string | null
  vigenteHasta: string | null
  vencida: boolean
  editable: boolean
  cambiosArteIncluidos?: number | null
  cambioArteAdicional?: string | null
}) {
  const { t, idioma } = useIdioma()
  const [texto, setTexto] = useState(condiciones ?? '')
  const [fecha, setFecha] = useState(vigenteHasta ?? '')
  const [guardando, setGuardando] = useState(false)
  // Si otro guardado (o un refresco del estado) trae valores nuevos, el
  // formulario los recoge; lo tecleado y sin guardar se perdería igual al salir.
  useEffect(() => setTexto(condiciones ?? ''), [condiciones])
  useEffect(() => setFecha(vigenteHasta ?? ''), [vigenteHasta])
  const [incluidos, setIncluidos] = useState(cambiosArteIncluidos == null ? '' : String(cambiosArteIncluidos))
  const [adicional, setAdicional] = useState(cambioArteAdicional ?? '')
  useEffect(() => setIncluidos(cambiosArteIncluidos == null ? '' : String(cambiosArteIncluidos)), [cambiosArteIncluidos])
  useEffect(() => setAdicional(cambioArteAdicional ?? ''), [cambioArteAdicional])

  const cambioTexto = texto.trim() !== (condiciones ?? '').trim()
  const cambioFecha = fecha !== (vigenteHasta ?? '')
  const cambioIncluidos = incluidos !== (cambiosArteIncluidos == null ? '' : String(cambiosArteIncluidos))
  const cambioAdicional = adicional.trim() !== (cambioArteAdicional ?? '').trim()
  const hayCambios = cambioTexto || cambioFecha || cambioIncluidos || cambioAdicional

  async function guardar() {
    setGuardando(true)
    try {
      await actualizarPropuestaApi(propuestaId, {
        ...(cambioTexto ? { condiciones: texto.trim() || null } : {}),
        ...(cambioFecha ? { vigenteHasta: fecha || null } : {}),
        ...(cambioIncluidos ? { cambiosArteIncluidos: incluidos === '' ? null : Number(incluidos) } : {}),
        ...(cambioAdicional ? { cambioArteAdicional: adicional.trim() || null } : {}),
      })
      toast.success(t('propuestas.condiciones.guardadas'))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('propuestas.comun.error'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="space-y-3 text-[13px]">
      <div>
        <div className="text-[12px] font-medium text-ink">{t('propuestas.condiciones.vigencia')}</div>
        <p className="mt-0.5 text-[11px] text-muted">
          {vigenteHasta
            ? vencida
              ? t('propuestas.condiciones.vencio', { fecha: formatFecha(vigenteHasta, idioma) })
              : t('propuestas.condiciones.hasta', { fecha: formatFecha(vigenteHasta, idioma) })
            : t('propuestas.condiciones.sin-vigencia')}
        </p>
        {editable && (
          <input
            type="date"
            aria-label={t('propuestas.condiciones.valida-hasta')}
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className={`mt-2 h-9 ${cls}`}
          />
        )}
      </div>

      <div>
        <div className="text-[12px] font-medium text-ink">{t('propuestas.condiciones.terminos')}</div>
        <p className="mt-0.5 text-[11px] text-muted">
          {t('propuestas.condiciones.terminos.ayuda')}
        </p>
        {editable ? (
          <textarea
            aria-label={t('propuestas.condiciones.terminos')}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={5}
            maxLength={8000}
            placeholder={t('propuestas.condiciones.terminos.ejemplo')}
            className={`mt-2 w-full py-2 ${cls}`}
          />
        ) : (
          <p className="mt-2 whitespace-pre-wrap text-[12px] text-ink">{condiciones || t('propuestas.condiciones.sin-terminos')}</p>
        )}
      </div>

      <div>
        <div className="text-[12px] font-medium text-ink">{t('propuestas.cambios-arte.titulo')}</div>
        <p className="mt-0.5 text-[11px] text-muted">{t('propuestas.cambios-arte.ayuda')}</p>
        {editable ? (
          <div className="mt-2 flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-[11px] text-muted">
              {t('propuestas.cambios-arte.campo-incluidos')}
              <input
                type="number"
                min={0}
                max={99}
                step={1}
                value={incluidos}
                onChange={(e) => setIncluidos(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}
                className={`h-9 w-24 ${cls}`}
              />
            </label>
            <label className="flex min-w-[260px] flex-1 flex-col gap-1 text-[11px] text-muted">
              {t('propuestas.cambios-arte.campo-adicional')}
              <input
                type="text"
                maxLength={200}
                value={adicional}
                onChange={(e) => setAdicional(e.target.value)}
                placeholder={t('propuestas.cambios-arte.ejemplo')}
                className={`h-9 ${cls}`}
              />
            </label>
          </div>
        ) : (
          <LineasCambiosArte incluidos={cambiosArteIncluidos} adicional={cambioArteAdicional} />
        )}
      </div>

      {editable && (
        <Button size="sm" onClick={guardar} disabled={guardando || !hayCambios}>
          {guardando ? t('propuestas.comun.guardando') : t('comun.guardar')}
        </Button>
      )}
    </div>
  )
}

/**
 * CAMBIO-ARTE (01/12) · las líneas que lee el cliente: cuántos cambios de arte
 * incluye y qué cuesta uno adicional. Sin ningún dato, «Sin especificar».
 * La usan la ficha (solo lectura), la liga y el documento imprimible.
 */
export function LineasCambiosArte({ incluidos, adicional, className = 'mt-2 text-[12px] text-ink' }: { incluidos?: number | null; adicional?: string | null; className?: string }) {
  const { t } = useIdioma()
  if (incluidos == null && !adicional) return <p className={className}>{t('propuestas.cambios-arte.sin-dato')}</p>
  return (
    <div className={className}>
      {incluidos != null && (
        <p className="m-0">{incluidos === 0 ? t('propuestas.cambios-arte.ninguno') : t('propuestas.cambios-arte.incluidos', { n: incluidos })}</p>
      )}
      {adicional && <p className="m-0">{t('propuestas.cambios-arte.adicional', { texto: adicional })}</p>}
    </div>
  )
}
