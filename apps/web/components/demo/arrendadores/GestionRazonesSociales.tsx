'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Check, X, AlertTriangle } from 'lucide-react'
import { CardColapsable } from '@/components/demo/ui/CardColapsable'
import { Button } from '@/components/demo/ui/Button'
import { Campo, useObligatorios } from '@/components/demo/ui/Campo'
import { StatusBadge } from '@/components/demo/StatusBadge'
import { cn } from '@/lib/cn'
import { esRfcValido } from '@/lib/rfc'
import {
  crearRazonSocialApi,
  editarRazonSocialApi,
  borrarRazonSocialApi,
} from '@/lib/data/estado-api'
import { useTexto } from '@/lib/i18n/contexto'

// ============================================================================
//  Alta, edición y baja de las razones sociales de cada propietario.
//
//  Una razón social es a nombre de QUIÉN factura el arrendador. Un mismo dueño
//  puede tener varias (una por inmueble, o una persona física y una moral), y
//  cada contrato ancla la suya. Hasta ahora solo existía el endpoint de alta y
//  ninguna pantalla lo llamaba: las razones sociales solo aparecían si las
//  creaba el importador, y no había forma de corregir un RFC mal capturado.
// ============================================================================

export interface RazonSocial {
  id: string
  arrendadorId: string
  razonSocial: string
  rfc: string | null
  regimen: string | null
}

export interface ArrendadorLite {
  id: string
  nombre: string
}

const inputCls =
  'h-8 w-full rounded border border-border-strong bg-surface px-2 text-[12.5px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent'

// El RFC se valida en el servidor; aquí solo se avisa antes de mandarlo, para no
// gastar un viaje en un error de dedo evidente. Se usa la MISMA función que el
// servidor: esto era una copia de la expresión, y cuando el 26/08 se le exigió
// al RFC que su fecha existiera en un calendario, la copia se quedó atrás. El
// resultado de divergir es el peor de los dos mundos: el formulario da por bueno
// `XAXX021301000`, deja enviar, y el servidor devuelve 400 sobre un campo que la
// pantalla ya había marcado en verde.

interface Borrador {
  razonSocial: string
  rfc: string
  regimen: string
}
const VACIO: Borrador = { razonSocial: '', rfc: '', regimen: '' }

export function GestionRazonesSociales({
  arrendadores,
  razones,
  contratosPorRazon,
  puedeEditar,
}: {
  arrendadores: ArrendadorLite[]
  razones: RazonSocial[]
  // Cuántos contratos facturan a cada razón social: se muestra para que se vea
  // por qué una no se puede borrar antes de intentarlo.
  contratosPorRazon: Map<string, number>
  puedeEditar: boolean
}) {
  const [editando, setEditando] = useState<string | null>(null)
  const [creandoEn, setCreandoEn] = useState<string | null>(null)
  const [borrador, setBorrador] = useState<Borrador>(VACIO)
  const [ocupado, setOcupado] = useState(false)
  const t = useTexto()

  // OBLIG-01: la razón social es obligatoria en el alta y en la edición
  // (`razonSocial` min(1), lib/server/arrendadores-controller.ts:400 y :414).
  const ob = useObligatorios({ razonSocial: borrador.razonSocial }, ['razonSocial'])

  function abrirEdicion(rs: RazonSocial) {
    ob.reiniciar()
    setCreandoEn(null)
    setEditando(rs.id)
    setBorrador({ razonSocial: rs.razonSocial, rfc: rs.rfc ?? '', regimen: rs.regimen ?? '' })
  }
  function abrirAlta(arrendadorId: string) {
    ob.reiniciar()
    setEditando(null)
    setCreandoEn(arrendadorId)
    setBorrador(VACIO)
  }
  function cerrar() {
    ob.reiniciar()
    setEditando(null)
    setCreandoEn(null)
    setBorrador(VACIO)
  }

  const rfcInvalido = !esRfcValido(borrador.rfc)
  const puedeGuardar = !rfcInvalido && !ocupado

  async function guardar() {
    if (!puedeGuardar) return
    if (!ob.validar()) return
    setOcupado(true)
    try {
      const datos = {
        razonSocial: borrador.razonSocial.trim(),
        // Cadena vacía = «bórralo». Se manda null explícito para distinguirlo de
        // «no lo toques» (undefined), que es lo que el PATCH interpreta.
        rfc: borrador.rfc.trim() || null,
        regimen: borrador.regimen.trim() || null,
      }
      if (creandoEn) {
        const { contratosAdoptados } = await crearRazonSocialApi({ arrendadorId: creandoEn, ...datos })
        // Si el arrendador no tenía razón social, sus contratos nacieron sin
        // ninguna y esta alta acaba de reclamarlos. Se dice: es un cambio de
        // dato FISCAL en registros que el usuario no estaba editando, y
        // enterarse por casualidad al abrir Finanzas sería peor.
        toast.success(
          contratosAdoptados > 0
            ? t(contratosAdoptados === 1 ? 'arrendadores.razones.agregada.uno' : 'arrendadores.razones.agregada.otros', {
                n: contratosAdoptados,
              })
            : t('arrendadores.razones.agregada'),
        )
      } else if (editando) {
        await editarRazonSocialApi(editando, datos)
        toast.success(t('arrendadores.razones.actualizada'))
      }
      cerrar()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('comercial.comun.no-se-pudo-guardar'))
    } finally {
      setOcupado(false)
    }
  }

  async function borrar(rs: RazonSocial) {
    setOcupado(true)
    try {
      await borrarRazonSocialApi(rs.id)
      toast.success(t('arrendadores.razones.eliminada'))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('arrendadores.razones.no-eliminar'))
    } finally {
      setOcupado(false)
    }
  }

  const formulario = (
    <div className="space-y-2 rounded border border-accent/40 bg-accent-soft p-2.5">
      <div className="grid gap-2 sm:grid-cols-3">
        <Campo label={t('arrendadores.comun.razon-social')} obligatorio falta={ob.falta('razonSocial')}>
          <input
            className={inputCls}
            value={borrador.razonSocial}
            onChange={(e) => setBorrador({ ...borrador, razonSocial: e.target.value })}
            placeholder={t('arrendadores.razones.nombre-ph')}
            autoFocus
          />
        </Campo>
        <Campo label={t('inventario.wizard.rfc')}>
          <input
            className={cn(inputCls, 'demo-num uppercase', rfcInvalido && 'border-error')}
            value={borrador.rfc}
            onChange={(e) => setBorrador({ ...borrador, rfc: e.target.value.toUpperCase() })}
            placeholder="XAXX010101000"
            maxLength={13}
          />
        </Campo>
        <Campo label={t('arrendadores.comun.regimen')}>
          <input
            className={inputCls}
            value={borrador.regimen}
            onChange={(e) => setBorrador({ ...borrador, regimen: e.target.value })}
            placeholder="601 - General de Ley Personas Morales"
            maxLength={120}
          />
        </Campo>
      </div>
      {rfcInvalido && (
        <p className="text-[11.5px] text-error">
          {t('arrendadores.razones.rfc-malo')}
        </p>
      )}
      <div className="flex gap-2">
        <Button size="sm" disabled={!puedeGuardar} onClick={guardar}>
          <Check className="h-3.5 w-3.5" /> {ocupado ? t('comercial.comun.guardando') : t('comun.guardar')}
        </Button>
        <Button size="sm" variant="secondary" onClick={cerrar}>
          <X className="h-3.5 w-3.5" /> {t('comun.cancelar')}
        </Button>
      </div>
    </div>
  )

  // 26/10 · los arrendadores SIN razón social (y sin alta abierta) se juntan en
  // una lista compacta, una fila cada uno. Antes cada uno ocupaba su propia caja
  // con el mismo aviso repetido: con cuatro faltantes, la tarjeta gastaba
  // ~400 px en decir cuatro veces lo mismo. El aviso va una sola vez.
  const sinRazon = arrendadores.filter(
    (a) => creandoEn !== a.id && !razones.some((r) => r.arrendadorId === a.id),
  )
  const conBloque = arrendadores.filter((a) => !sinRazon.includes(a))

  return (
    <CardColapsable
      id="arrendadores.razones-sociales"
      titulo={t('arrendadores.comun.razones-sociales')}
      subtitulo={t('arrendadores.razones.sub')}
      resumen={
        sinRazon.length > 0 ? (
          <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-[#9a6700]">
            {t('arrendadores.razones.sin-n', { n: sinRazon.length })}
          </span>
        ) : undefined
      }
      contentClassName="space-y-4 pb-4"
    >
        {arrendadores.length === 0 ? (
          <p className="text-[13px] text-muted">
            {t('arrendadores.razones.sin-arrendadores')}
          </p>
        ) : (
          <>
          {sinRazon.length > 0 && (
            <div className="rounded border border-border">
              <p className="flex items-start gap-2 border-b border-border bg-surface-2 px-3 py-2 text-[12.5px] text-[#9a6700]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {t('arrendadores.razones.aviso-varios')}
              </p>
              <ul className="divide-y divide-border">
                {sinRazon.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-[13px] font-medium text-ink">{a.nombre}</span>
                      <StatusBadge tono="ambar">{t('arrendadores.comun.sin-razon')}</StatusBadge>
                    </span>
                    {puedeEditar && (
                      <Button size="sm" variant="secondary" onClick={() => abrirAlta(a.id)}>
                        {t('arrendadores.razones.agregar-flecha')}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {conBloque.map((a) => {
            const suyas = razones.filter((r) => r.arrendadorId === a.id)
            return (
              <div key={a.id} className="rounded border border-border">
                <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-2 px-3 py-2">
                  <span className="text-[13px] font-medium text-ink">{a.nombre}</span>
                  {puedeEditar && creandoEn !== a.id && (
                    <Button size="sm" variant="success" onClick={() => abrirAlta(a.id)}>
                      <Plus className="h-3.5 w-3.5" /> {t('arrendadores.comun.agregar')}
                    </Button>
                  )}
                </div>

                <div className="space-y-2 p-3">
                  {creandoEn === a.id && formulario}

                  {suyas.length === 0 && creandoEn !== a.id ? (
                    <p className="flex items-start gap-2 text-[12.5px] text-[#9a6700]">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      {t('arrendadores.razones.aviso-uno')}
                    </p>
                  ) : (
                    suyas.map((rs) =>
                      editando === rs.id ? (
                        <div key={rs.id}>{formulario}</div>
                      ) : (
                        <div
                          key={rs.id}
                          className="flex flex-wrap items-start justify-between gap-2 rounded border border-border px-2.5 py-2"
                        >
                          <div className="min-w-0">
                            <div className="text-[13px] text-ink">{rs.razonSocial}</div>
                            <div className="demo-num mt-0.5 text-[11.5px] text-muted">
                              RFC: {rs.rfc || <span className="text-[#9a6700]">{t('arrendadores.razones.falta')}</span>}
                              {' · '}
                              {t('arrendadores.razones.regimen')} {rs.regimen || <span className="text-[#9a6700]">{t('arrendadores.razones.falta')}</span>}
                            </div>
                            {(contratosPorRazon.get(rs.id) ?? 0) > 0 && (
                              <div className="mt-0.5 text-[11.5px] text-muted">
                                {t(
                                  contratosPorRazon.get(rs.id) === 1
                                    ? 'arrendadores.razones.facturan.uno'
                                    : 'arrendadores.razones.facturan.otros',
                                  { n: contratosPorRazon.get(rs.id) ?? 0 },
                                )}
                              </div>
                            )}
                          </div>
                          {puedeEditar && (
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => abrirEdicion(rs)}
                                className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11.5px] text-info hover:bg-surface-2 justify-center min-h-[44px] min-w-[44px] fino:min-h-0 fino:min-w-0"
                              >
                                <Pencil className="h-3 w-3" /> {t('comercial.comun.editar')}
                              </button>
                              <button
                                type="button"
                                onClick={() => borrar(rs)}
                                disabled={ocupado || (contratosPorRazon.get(rs.id) ?? 0) > 0}
                                title={
                                  (contratosPorRazon.get(rs.id) ?? 0) > 0
                                    ? t('arrendadores.razones.no-borrar')
                                    : t('comercial.comun.eliminar')
                                }
                                className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11.5px] text-error hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40 justify-center min-h-[44px] min-w-[44px] fino:min-h-0 fino:min-w-0"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      ),
                    )
                  )}
                </div>
              </div>
            )
          })}
          </>
        )}
    </CardColapsable>
  )
}
