'use client'

import { useState } from 'react'
import { AlertTriangle, RefreshCw, Building2, FileText, Paperclip, X, Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Sheet } from '@/components/demo/ui/Sheet'
import { Modal } from '@/components/demo/ui/Modal'
import { LicenciasCard } from '@/components/demo/arrendadores/LicenciasCard'
import { CambiosContrato } from '@/components/demo/arrendadores/CambiosContrato'
import { Button } from '@/components/demo/ui/Button'
import {
  StatusBadge,
  CONTRATO_TONO,
  PAGO_TONO,
  SITIO_TONO,
} from '@/components/demo/StatusBadge'
import { CLAVE_CONTRATO_ESTATUS, CLAVE_PAGO_ESTATUS, CLAVE_SITIO_ESTATUS } from '@/components/demo/comercial/claves'
import { CLAVE_INCIDENCIA, CLAVE_METODO_PAGO } from '@/components/demo/arrendadores/etiquetas'
import { useIdioma } from '@/lib/i18n/contexto'
import { ejemploCifra } from '@/lib/captura-cifra'
import { interpolarNodos } from '@/lib/i18n/nodos'
import {
  useArrendadores,
  useRazonesSociales,
  useEntidadesFiscales,
  useSitios,
  usePagosRenta,
  formatMonto,
  formatFecha,
  diasHasta,
  type ContratoArrendamiento,
  type PagoRenta,
  type TipoIncidencia,
} from '@/lib/data/client'
import {
  registrarPagoRentaApi,
  adjuntarAPagoApi,
  urlAdjuntoPago,
  iniciarRenovacionApi,
  reportarIncidenciaApi,
  editarContratoApi,
} from '@/lib/data/estado-api'
import { PERIODICIDADES, periodicidadLabel } from '@/lib/renta-periodicidad'
import { desbloquearApi } from '@/lib/data/cambios-api'
import { confirmarConCandado } from '@/lib/cambios-candado'
import { CampoContrasena } from '@/components/demo/ui/CampoContrasena'
import { CampoCifra } from '@/components/demo/ui/CampoCifra'
import { Campo, useObligatorios } from '@/components/demo/ui/Campo'
import { useCandado, DialogoCandado } from '@/components/demo/ui/candado'
import type { EntidadUI } from '@/components/demo/razones-sociales/gestion'
import {
  ROL_CONTRATO,
  SIN_ASIGNAR,
  entidadPreseleccionada,
  etiquetaAsignacion,
  opcionesDeAsignacion,
} from '@/components/demo/razones-sociales/asignacion'

// I18N (2026-11-02) · la etiqueta sale de `CLAVE_INCIDENCIA` (arrendadores/etiquetas.ts).
const TIPO_INC: { value: TipoIncidencia }[] = [
  { value: 'LEGAL' },
  { value: 'MANTENIMIENTO' },
  { value: 'VANDALISMO' },
  { value: 'CLIMA' },
  { value: 'SUSPENSION_OPERATIVA' },
  { value: 'ACCIDENTE' },
  { value: 'OTRO' },
]

const inputCls =
  'h-9 w-full rounded border border-border-strong bg-surface px-3 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent'

export function ContratoSheet({
  contrato,
  open,
  onOpenChange,
  onToast,
}: {
  contrato: ContratoArrendamiento | null
  open: boolean
  onOpenChange: (v: boolean) => void
  onToast: (msg: string) => void
}) {
  const arrendadores = useArrendadores()
  const sitios = useSitios()
  const pagos = usePagosRenta()
  const entidades = useEntidadesFiscales()
  const [incOpen, setIncOpen] = useState(false)
  const [completarOpen, setCompletarOpen] = useState(false)
  // Cambiar SOLO la razón social que paga, sin abrir el formulario entero.
  const [pagadoraOpen, setPagadoraOpen] = useState(false)
  // Pago cuyo modal está abierto (registrar el pago o adjuntar sus documentos).
  const [pagoActivo, setPagoActivo] = useState<PagoRenta | null>(null)
  // B38 · «Renovar». El hook va AQUÍ, antes del `return null` de abajo: los
  // hooks tienen que ejecutarse en el mismo orden en todos los renders y este
  // componente se rinde también sin contrato.
  const candado = useCandado()
  const { idioma, t } = useIdioma()

  if (!contrato) return null
  const arrendador = arrendadores?.find((a) => a.id === contrato.arrendadorId)
  const sitio = sitios?.find((s) => s.id === contrato.sitioId)
  const misPagos = (pagos ?? []).filter((p) => p.contratoId === contrato.id)
  const dias = contrato.fechaFin ? diasHasta(contrato.fechaFin) : 0

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={onOpenChange}
        title={arrendador?.nombre ?? t('arrendadores.ficha.contrato')}
        subtitle={sitio ? `${sitio.nombre} · ${sitio.alcaldia}` : undefined}
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setIncOpen(true)}>
              <AlertTriangle className="h-4 w-4" /> {t('arrendadores.ficha.reportar')}
            </Button>
            {/* ADR 0001: un contrato INCOMPLETO no se renueva (no hay acuerdo
                que extender). Además su `dias` es 0 por no tener fecha de fin,
                así que `dias <= 60` lo colaba aquí y el servidor respondía con
                un error de base de datos. */}
            {/* B38 · el botón «Renovar» tenía DOS defectos, y el segundo es el
                peor: era un `await` suelto a `iniciarRenovacionApi` seguido de
                `onToast(...)` SIN `try/catch` ninguno. Cualquier fallo —el 403
                del candado, un 500, la red caída— rechazaba la promesa, el
                toast nunca llegaba y no pasaba absolutamente nada. No se
                distinguía de un botón roto, y no dejaba ni traza.

                Ahora `confirmarConCandado` DEVUELVE el fallo en vez de
                lanzarlo, y `alFallar` lo enseña. `POST
                /api/contratos/:id/renovar` pasa por `exigirCambioSensible`
                (`app/api/contratos/[id]/renovar/route.ts:14`), así que el 403
                no es un error: abre el cuadro con el campo (`DialogoCandado`,
                abajo). */}
            {contrato.estatus !== 'INCOMPLETO' &&
              (contrato.estatus === 'POR_VENCER' || dias <= 60) && contrato.estatus !== 'RENOVADO' && (
              <Button
                className="flex-1"
                disabled={candado.enviando}
                onClick={() =>
                  void candado.ejecutar({
                    guardar: () => iniciarRenovacionApi(contrato.id),
                    alLograr: () => onToast(t('arrendadores.ficha.renovacion-iniciada')),
                    alFallar: (m) => onToast(m),
                    mensajeSiFalla: t('arrendadores.ficha.no-renovar'),
                  })
                }
              >
                <RefreshCw className="h-4 w-4" /> {t('arrendadores.ficha.renovar')}
              </Button>
            )}
          </div>
        }
      >
        <div className="space-y-5">
          {contrato.estatus === 'INCOMPLETO' && (
            <div className="rounded border border-warning/40 bg-warning-soft p-2.5 text-[12.5px] text-ink">
              <p>
                {t('arrendadores.ficha.incompleto')}
              </p>
              {/* El aviso decía qué faltaba pero no dejaba hacer nada al
                  respecto: había que salir a buscar dónde se editaba. La acción
                  va aquí, pegada al problema que describe. */}
              <Button size="sm" className="mt-2" onClick={() => setCompletarOpen(true)}>
                <FileText className="h-3.5 w-3.5" /> {t('arrendadores.comun.completar-informacion')}
              </Button>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <StatusBadge tono={CONTRATO_TONO[contrato.estatus]}>
              {t(CLAVE_CONTRATO_ESTATUS[contrato.estatus])}
            </StatusBadge>
            {sitio && (
              <StatusBadge tono={SITIO_TONO[sitio.estatusComercial]}>
                {t(CLAVE_SITIO_ESTATUS[sitio.estatusComercial])}
              </StatusBadge>
            )}
          </div>

          {/* Contrato */}
          <div>
            <h4 className="mb-2 text-[13px] font-medium text-ink">{t('arrendadores.ficha.contrato-arrendamiento')}</h4>
            <dl className="space-y-2 text-[13px]">
              {/* Contrato INCOMPLETO (ADR 0001): estos campos aún no existen.
                  Se marcan como pendientes en vez de mostrar 0 o una fecha
                  inventada, que se leerían como dato real. */}
              <Fila label={t('arrendadores.comun.renta-mensual')} valor={contrato.montoRenta != null ? formatMonto(contrato.montoRenta, idioma) : t('arrendadores.comun.por-definir')} mono />
              <Fila
                label={t('arrendadores.comun.periodicidad')}
                valor={
                  contrato.periodicidad
                    ? idioma === 'es'
                      ? contrato.periodicidad.toLowerCase()
                      : periodicidadLabel(contrato.periodicidad, '—', idioma).toLowerCase()
                    : t('arrendadores.comun.por-definir')
                }
              />
              <Fila label={t('arrendadores.comun.vigencia')} valor={`${formatFecha(contrato.fechaInicio, idioma)} – ${contrato.fechaFin ? formatFecha(contrato.fechaFin, idioma) : t('arrendadores.ficha.por-definir')}`} mono />
              <Fila
                label={t('arrendadores.ficha.tiempo-restante')}
                valor={!contrato.fechaFin ? '—' : dias < 0 ? t('arrendadores.ficha.vencido') : t('finanzas.comun.dias', { n: dias })}
              />
              <Fila label={t('arrendadores.ficha.renovacion')} valor={contrato.autoRenovable ? t('comercial.comun.si') : t('comercial.comun.no')} />
              {/* Cuál de MIS razones sociales paga esta renta. Se PINTA el
                  hueco: todas las filas anteriores al 2026-09-17 están «sin
                  asignar» y no se sabe de quién son. Esconderlo sería
                  inventárselo.
                  El botón va AQUÍ y no solo dentro de «Completar información»:
                  ese formulario solo aparece cuando el contrato está
                  INCOMPLETO, así que sin esto un contrato VIGENTE —o sea, la
                  inmensa mayoría— no tendría ninguna forma de asignar su razón
                  social. Se vio al mirar la pantalla, no leyendo el código. */}
              <div className="flex items-center justify-between">
                <dt className="text-muted">{t('arrendadores.comun.la-paga')}</dt>
                <dd className="flex items-center gap-2 text-ink">
                  {etiquetaAsignacion(entidades ?? [], contrato.entidadId, idioma)}
                  <button
                    type="button"
                    onClick={() => setPagadoraOpen(true)}
                    className="inline-flex min-h-[44px] items-center text-[12px] text-accent underline-offset-2 hover:underline fino:min-h-0"
                  >
                    {t('arrendadores.ficha.cambiar')}
                  </button>
                </dd>
              </div>
            </dl>
            <div className="mt-2 flex flex-wrap gap-2">
              {/* Documento REDACTADO por el sistema a partir del expediente.
                  Se abre en pestaña nueva porque vive fuera del shell (sin
                  navegación) para poder imprimirse limpio. */}
              <a
                href={`/spaces-dooh/contrato/${contrato.id}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-border px-2.5 py-1.5 text-[12px] text-info fino:min-h-0 hover:bg-surface-2"
              >
                <FileText className="h-3.5 w-3.5" /> {t('arrendadores.ficha.generar')}
              </a>
              {/* Documento FIRMADO que se subió, si lo hay. Es otra cosa: uno es
                  el borrador que produce el sistema, el otro el papel firmado. */}
              {contrato.documentoUrl && (
                <a
                  href={contrato.documentoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download="contrato.pdf"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-border px-2.5 py-1.5 text-[12px] text-info fino:min-h-0 hover:bg-surface-2"
                >
                  <FileText className="h-3.5 w-3.5" /> {t('arrendadores.ficha.ver-firmado')}
                </a>
              )}
            </div>
          </div>

          {/* CONTRATO-CAMBIOS (07/10): editar los términos antes de firmar,
              con quién propuso cada cambio, y el historial. La `key` lo
              reinicia al abrir otro contrato con la ficha ya montada. */}
          <CambiosContrato key={contrato.id} contrato={contrato} onToast={onToast} />

          {/* Licencias y permisos del emplazamiento. Se anclan igual que el
              contrato: al predio si la pantalla pertenece a uno —y entonces
              amparan a todas sus hermanas— o a la pantalla suelta. */}
          <LicenciasCard
            predioId={contrato.predioId ?? null}
            sitioId={contrato.predioId ? null : contrato.sitioId}
            onToast={onToast}
          />

          {/* Pagos de renta */}
          <div>
            <h4 className="mb-2 text-[13px] font-medium text-ink">{t('arrendadores.ficha.pagos')}</h4>
            {misPagos.length === 0 ? (
              <p className="text-[12px] text-muted">{t('arrendadores.ficha.sin-pagos')}</p>
            ) : (
              <ul className="divide-y divide-border rounded-md border border-border">
                {misPagos.map((p) => (
                  <li key={p.id} className="flex items-center justify-between px-3 py-2">
                    <div className="min-w-0">
                      {/* `periodo` es una fecha YYYY-MM-DD, no un nombre de mes: se imprimía
                          cruda («2026-07-16») junto a otras vistas que ya usaban
                          dd/mm/aaaa (M8). El `capitalize` sobraba — era de cuando
                          esto guardaba «agosto 2026». */}
                      <div className="text-[13px] text-ink">{formatFecha(p.periodo, idioma)}</div>
                      <div className="demo-num text-[11px] text-muted">{formatMonto(p.monto, idioma)}</div>
                      {/* Qué documentos respaldan el pago (el archivo se pide por su ruta). */}
                      {(p.tieneFactura || p.tieneComprobante) && (
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          {p.tieneFactura && (
                            <a
                              href={urlAdjuntoPago(p.id, 'factura')}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-info hover:underline"
                            >
                              <FileText className="h-3 w-3" /> {t('arrendadores.ficha.factura')}
                            </a>
                          )}
                          {p.tieneComprobante && (
                            <a
                              href={urlAdjuntoPago(p.id, 'comprobante')}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-info hover:underline"
                            >
                              <FileText className="h-3 w-3" /> {t('arrendadores.ficha.comprobante')}
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <StatusBadge tono={PAGO_TONO[p.estatus]}>{t(CLAVE_PAGO_ESTATUS[p.estatus])}</StatusBadge>
                      <Button size="sm" variant="secondary" onClick={() => setPagoActivo(p)}>
                        {p.estatus === 'PAGADO' ? (
                          <><Paperclip className="h-3.5 w-3.5" /> {t('arrendadores.ficha.adjuntos')}</>
                        ) : (
                          t('arrendadores.ficha.registrar')
                        )}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Arrendador */}
          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-[13px] font-medium text-ink">
              <Building2 className="h-3.5 w-3.5 text-muted" /> {t('arrendadores.comun.arrendador')}
            </h4>
            <dl className="space-y-2 text-[13px]">
              <Fila label={t('arrendadores.ficha.ruc')} valor={arrendador?.rfc ?? '—'} mono />
              <Fila label={t('arrendadores.ficha.correo')} valor={arrendador?.email ?? '—'} />
              <Fila label={t('inventario.wizard.telefono')} valor={arrendador?.telefono ?? '—'} />
            </dl>
          </div>
        </div>
      </Sheet>

      {/* Reportar incidencia → sitio ROJO en Comercial (Acto 2) */}
      {sitio && (
        <ReportarIncidenciaModal
          open={incOpen}
          onOpenChange={setIncOpen}
          sitioNombre={sitio.nombre}
          onSubmit={async (tipo, descripcion) => {
            await reportarIncidenciaApi({ sitioId: sitio.id, tipo, descripcion })
            onToast(t('arrendadores.ficha.incidencia-reportada', { nombre: sitio.nombre }))
            setIncOpen(false)
          }}
        />
      )}

      {pagoActivo && (
        <PagoModal
          open={!!pagoActivo}
          onOpenChange={(v) => !v && setPagoActivo(null)}
          // Se relee del estado para que los adjuntos recién guardados se reflejen.
          pago={(pagos ?? []).find((p) => p.id === pagoActivo.id) ?? pagoActivo}
          // Sin `onError`: desde el 2026-09-25 los fallos de este cuadro —el
          // candado entre ellos— se quedan DENTRO del modal. Un toast que se
          // desvanece no puede ser el sitio donde se pide una contraseña.
          onHecho={(msg) => onToast(msg)}
        />
      )}

      <CompletarContratoModal
        open={completarOpen}
        onOpenChange={setCompletarOpen}
        contrato={contrato}
        onHecho={onToast}
      />

      <RazonSocialQuePagaModal
        open={pagadoraOpen}
        onOpenChange={setPagadoraOpen}
        contrato={contrato}
        entidades={entidades ?? []}
        onHecho={onToast}
      />

      {/* El cuadro que le faltaba a «Renovar». Los tres modales de arriba piden
          la contraseña DENTRO de sí mismos porque ya eran cuadros; «Renovar» es
          un botón de un clic, así que el cuadro aparece solo cuando el servidor
          la pide. Es la misma regla, con distinto envase. */}
      <DialogoCandado
        candado={candado}
        titulo={t('inventario.tabla.confirma')}
        subtitulo={t('arrendadores.ficha.renovar-sensible')}
        etiquetaConfirmar={t('arrendadores.comun.confirmar-renovar')}
      />
    </>
  )
}

// ── Cambiar SOLO la razón social que paga ───────────────────────────────────
//
// Existe porque el selector vivía únicamente dentro de «Completar información»,
// y ese formulario SOLO aparece cuando el contrato está INCOMPLETO. O sea: un
// contrato VIGENTE —la inmensa mayoría— no tenía ninguna forma de asignar su
// razón social desde la aplicación, que es justo lo que este trabajo venía a
// arreglar. Se vio al abrir la pantalla, no leyendo el código.
//
// Pide UN dato y nada más, por el mismo motivo que aquel pide cuatro: mezclarlo
// con el resto convierte «di quién paga» en «revisa doce campos».
//
// NO toca ningún importe. El PATCH lleva solo `entidadId`, y el resto del
// contrato viaja como `undefined`, que el servidor entiende como «no lo toques».
//
// ─── El candado, y el defecto del 2026-09-25 ────────────────────────────────
// El PATCH de contratos pasa por `exigirCambioSensible` (ADR 0009), así que con
// el control de cambios encendido el servidor contesta 403 con
// `requiereDesbloqueo`. Hasta hoy este cuadro pintaba ese mensaje —«Este cambio
// necesita que vuelvas a teclear tu contraseña»— como un error rojo Y NO PINTABA
// DÓNDE ESCRIBIRLA: la palabra `password` no aparecía ni una vez en el archivo.
// El camino directo estaba muerto y el único que funcionaba era el rodeo que
// describe el manual: cerrar la ficha, ir a «Cambios bloqueados», desbloquear y
// volver. Lo encontró la sesión que fotografió el paso 4.1 del manual.
//
// El arreglo copia el patrón de `BajaPropietarioDialog`
// (`app/(app)/(shell)/arrendadores/page.tsx`): el 403 NO es un error, es un
// paso. La secuencia vive en `lib/cambios-candado.ts` en vez de copiarse a mano
// una cuarta vez —cada copia es otra ocasión de olvidarse del input— y el campo
// es un componente, `ui/CampoContrasena`, por lo mismo.
function RazonSocialQuePagaModal({
  open,
  onOpenChange,
  contrato,
  entidades,
  onHecho,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  contrato: ContratoArrendamiento
  entidades: EntidadUI[]
  onHecho: (msg: string) => void
}) {
  const [elegida, setElegida] = useState(() =>
    entidadPreseleccionada(entidades, ROL_CONTRATO, contrato.entidadId),
  )
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // `reautenticando` es «el servidor ya dijo que hace falta la contraseña». No se
  // pregunta de entrada: el control de cambios está apagado por defecto en los
  // tenants, así que pedirla siempre sería fricción inventada.
  const [reautenticando, setReautenticando] = useState(false)
  const [pass, setPass] = useState('')
  const { idioma, t } = useIdioma()

  // Cerrar OLVIDA la contraseña. Este modal no se desmonta al cerrarse —lo rinde
  // siempre `ContratoSheet` con `open={pagadoraOpen}`—, así que sin esto lo
  // tecleado se quedaría vivo en memoria hasta salir de la ficha. Los diálogos
  // que sí se desmontan (`BajaPropietarioDialog`) se lo ahorran por construcción.
  function cerrar() {
    setPass('')
    setReautenticando(false)
    setError(null)
    onOpenChange(false)
  }

  async function guardar() {
    setEnviando(true)
    setError(null)
    const r = await confirmarConCandado({
      reautenticando,
      contrasena: pass,
      desbloquear: desbloquearApi,
      // Cadena vacía = «sin asignar», y viaja como `null` explícito: es lo que
      // el PATCH entiende por DESASIGNAR.
      guardar: () => editarContratoApi(contrato.id, { entidadId: elegida || null }),
      mensajeSiFalla: t('comercial.comun.no-se-pudo-guardar'),
    })
    if (r.estado === 'hecho') {
      onHecho(
        elegida
          ? t('arrendadores.pagadora.asignada')
          : t('arrendadores.pagadora.sin'),
      )
      cerrar()
    } else if (r.estado === 'falta-contrasena') {
      setError(t('compartidos.candado.falta'))
    } else if (r.estado === 'pedir-contrasena') {
      // Se entra (o se sigue) en el paso de la contraseña. Lo elegido en el
      // selector se conserva: volver atrás obligaría a repetirlo.
      setReautenticando(true)
      setError(r.error)
    } else {
      setError(r.error)
    }
    setEnviando(false)
  }

  return (
    <Modal
      open={open}
      // Cerrar por la X o por Escape pasa por el mismo sitio que «Cancelar»: si
      // no, esos dos caminos dejarían la contraseña puesta.
      onOpenChange={(v) => (v ? onOpenChange(true) : cerrar())}
      title={t('arrendadores.comun.con-cual-se-paga')}
      subtitle={t('arrendadores.pagadora.sub')}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={cerrar} disabled={enviando}>
            {t('comun.cancelar')}
          </Button>
          <Button size="sm" disabled={enviando || (reautenticando && !pass)} onClick={guardar}>
            {enviando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {reautenticando ? t('comercial.comun.confirmar-guardar') : t('comun.guardar')}
          </Button>
        </div>
      }
    >
      <div className="space-y-2">
        <select
          className={inputCls}
          value={elegida}
          onChange={(e) => setElegida(e.target.value)}
          disabled={enviando}
        >
          {opcionesDeAsignacion(entidades, ROL_CONTRATO, contrato.entidadId, idioma).map((o) => (
            <option key={o.valor || 'sin-asignar'} value={o.valor}>
              {o.etiqueta}
              {o.recomendada ? t('arrendadores.comun.la-que-arrienda') : ''}
            </option>
          ))}
        </select>
        {entidades.length === 0 && (
          <p className="text-[12px] text-muted">
            {t('arrendadores.pagadora.sin-entidades')}
          </p>
        )}
        {elegida === SIN_ASIGNAR && entidades.length > 0 && (
          <p className="text-[12px] text-muted">
            {t('arrendadores.pagadora.sin-asignar')}
          </p>
        )}
        {reautenticando && (
          <div className="space-y-2 border-t border-border pt-2">
            <p className="text-[12px] text-muted">
              {t('compartidos.candado.pide')}
            </p>
            <CampoContrasena
              valor={pass}
              onChange={setPass}
              onEnter={() => {
                if (!enviando && pass) void guardar()
              }}
              deshabilitado={enviando}
            />
          </div>
        )}
        {error && <p className="text-[12px] text-error">{error}</p>}
      </div>
    </Modal>
  )
}

// ── Completar un contrato INCOMPLETO (ADR 0001) ─────────────────────────────
//
// El contrato nace sin arrendador, importe, periodicidad ni fecha de fin: lo
// abre el sistema al dar de alta o vender la pantalla, para dejar constancia de
// que hay un espacio del que alguien cobra renta. Este formulario es el que
// cierra ese pendiente, y pide EXACTAMENTE esos cuatro datos porque son los que
// exige el CHECK `contrato_completo_ck` para cualquier estatus que afirme un
// acuerdo real.
//
// No es un editor general del contrato: la fecha de inicio, la moneda o el PDF
// se editan en otro sitio. Mezclarlo todo aquí convertiría "completa lo que
// falta" en "revisa doce campos", que es justo la fricción por la que estos
// contratos se quedaban sin completar.
//
// ─── El candado, y el defecto del 2026-09-25 ────────────────────────────────
// Segundo de los TRES cuadros de este archivo con el mismo defecto. Guarda por
// `editarContratoApi` → `PATCH /api/contratos/:id`, que pasa por
// `exigirCambioSensible` (`app/api/contratos/[id]/route.ts:25`), así que con el
// control de cambios encendido el servidor contestaba 403 con
// `requiereDesbloqueo` y este formulario pintaba «Este cambio necesita que
// vuelvas a teclear tu contraseña» EN ROJO, sin ningún sitio donde teclearla.
// Quien capturaba los cuatro datos los perdía si cerraba para ir a desbloquear.
//
// Se arregla con las mismas dos piezas que el cuadro de arriba —
// `lib/cambios-candado.ts` y `ui/CampoContrasena`—: el 403 NO es un error, es
// un paso más, y se resuelve DENTRO del propio formulario.
function CompletarContratoModal({
  open,
  onOpenChange,
  contrato,
  onHecho,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  contrato: ContratoArrendamiento
  onHecho: (msg: string) => void
}) {
  const arrendadores = useArrendadores()
  const razones = useRazonesSociales()
  const entidades = useEntidadesFiscales()
  const { idioma, t } = useIdioma()
  // Se prellena con lo que YA tenga: un contrato puede estar incompleto por
  // faltarle solo la fecha de fin, y volver a pedir el resto sería absurdo.
  const [arrendadorId, setArrendadorId] = useState(contrato.arrendadorId ?? '')
  const [monto, setMonto] = useState(contrato.montoRenta != null ? String(contrato.montoRenta) : '')
  const [periodicidad, setPeriodicidad] = useState(contrato.periodicidad ?? 'MENSUAL')
  const [fechaFin, setFechaFin] = useState(contrato.fechaFin ? contrato.fechaFin.slice(0, 10) : '')
  // Quién PAGA la renta. El valor inicial sale de `entidadPreseleccionada`, que
  // respeta lo guardado y solo propone cuando el contrato no tiene ninguna Y hay
  // una sola razón social con el papel de arrendamientos. Con dos no propone
  // nada, a propósito: adivinar sería pagar con la sociedad equivocada.
  //
  // Se pasa por `useState` de inicialización perezosa y NO se recalcula en cada
  // render: el store hidrata después del primer montaje, y recalcular
  // sobrescribiría lo que quien captura ya hubiera elegido a mano.
  const [entidadId, setEntidadId] = useState<string>(() =>
    entidadPreseleccionada(entidades ?? [], ROL_CONTRATO, contrato.entidadId),
  )
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  // `reautenticando` es «el servidor ya dijo que hace falta la contraseña». No se
  // pregunta de entrada: el control de cambios está apagado por defecto en los
  // tenants, así que pedirla siempre sería fricción inventada.
  const [reautenticando, setReautenticando] = useState(false)
  const [pass, setPass] = useState('')

  // Datos del arrendador ELEGIDO. El selector solo mostraba su nombre, y el
  // nombre no dice si se le va a poder pagar: la renta se factura contra una
  // razón social con RFC y régimen, y eso vive en `arrendador_razon_social`, no
  // en el arrendador. Quien completa el contrato aquí es quien puede ir a
  // pedir el dato que falte, y después ya no vuelve a pasar por esta pantalla.
  const elegido = (arrendadores ?? []).find((a) => a.id === arrendadorId) ?? null
  const razonesDelElegido = (razones ?? []).filter((r) => r.arrendadorId === arrendadorId)
  const razonPrincipal = razonesDelElegido[0] ?? null
  // Falta = no se podrá emitir el pago de la renta. NO bloquea: el contrato es
  // un acuerdo real aunque el dato fiscal se capture después, y bloquear aquí
  // devolvería estos contratos al limbo del que este formulario los saca.
  const faltaFiscal = elegido
    ? [
        !razonPrincipal ? t('arrendadores.completar.falta-razon') : null,
        !(razonPrincipal?.rfc ?? elegido.rfc) ? t('arrendadores.completar.falta-rfc') : null,
        !razonPrincipal?.regimen ? t('arrendadores.completar.falta-regimen') : null,
      ].filter(Boolean) as string[]
    : []

  const inicio = contrato.fechaInicio.slice(0, 10)
  const montoNum = Number(monto)
  // El servidor valida esto igual (zod + CHECK en la BD); aquí solo se avisa
  // antes de gastar un viaje.
  //
  // OBLIG-01: antes `faltante` deshabilitaba el botón y lo explicaba en gris
  // en el pie, así que con tres datos vacíos la persona leía solo el primero.
  // Ahora el botón se pulsa y cada dato que falta se pinta en rojo en su campo.
  // Lo obligatorio es lo que exige el CHECK `contrato_completo_ck`: arrendador,
  // importe y fecha de fin (la periodicidad siempre trae valor).
  const ob = useObligatorios({ arrendadorId, monto, fechaFin }, ['arrendadorId', 'monto', 'fechaFin'])
  // Un importe que se entiende pero no es mayor que cero no está «vacío» (el 0
  // es un dato) y aun así no vale: se dice en el mismo campo, tras el intento.
  const montoMalo = !ob.faltan.includes('monto') && (!Number.isFinite(montoNum) || montoNum <= 0)
  // Fechas invertidas: es un error de formato, no un faltante, y se ve al
  // teclear. Este sí deshabilita el botón.
  const fechasInvertidas = !!fechaFin && fechaFin < inicio
  const faltante = ob.faltan.length > 0 || montoMalo || fechasInvertidas

  // Cerrar OLVIDA la contraseña. Este modal NO se desmonta al cerrarse —lo rinde
  // siempre `ContratoSheet` con `open={completarOpen}`—, así que sin esto lo
  // tecleado se quedaría vivo en memoria hasta salir de la ficha. Por lo mismo
  // se olvida el intento de guardar: si no, el rojo reaparecería al reabrir.
  function cerrar() {
    ob.reiniciar()
    setPass('')
    setReautenticando(false)
    setError(null)
    onOpenChange(false)
  }

  async function guardar() {
    if (!ob.validar() || faltante) return
    setEnviando(true)
    setError(null)
    const r = await confirmarConCandado({
      reautenticando,
      contrasena: pass,
      desbloquear: desbloquearApi,
      guardar: () =>
        editarContratoApi(contrato.id, {
          arrendadorId,
          montoRenta: montoNum,
          periodicidad,
          fechaFin,
          // Cadena vacía = «sin asignar», y viaja como `null` explícito: es lo que
          // el PATCH entiende por DESASIGNAR. `undefined` sería «no la toques», y
          // entonces no se podría quitar una vez puesta.
          entidadId: entidadId || null,
        }),
      mensajeSiFalla: t('arrendadores.comun.no-guardar-contrato'),
    })
    if (r.estado === 'hecho') {
      // Al quedar completo el servidor recalcula el estatus por fechas y genera
      // el calendario de pagos, así que conviene decirlo: es la consecuencia
      // visible que el usuario va a buscar después.
      onHecho(t('arrendadores.completar.hecho'))
      cerrar()
    } else if (r.estado === 'falta-contrasena') {
      setError(t('compartidos.candado.falta'))
    } else if (r.estado === 'pedir-contrasena') {
      // Se entra (o se sigue) en el paso de la contraseña. Los cuatro datos ya
      // capturados se conservan: volver atrás obligaría a repetirlos, que es
      // justo lo que hacía el rodeo viejo por «Cambios bloqueados».
      setReautenticando(true)
      setError(r.error)
    } else {
      setError(r.error)
    }
    setEnviando(false)
  }

  return (
    <Modal
      open={open}
      // Cerrar por la X o por Escape pasa por el mismo sitio que «Cancelar»: si
      // no, esos dos caminos dejarían la contraseña puesta.
      onOpenChange={(v) => (v ? onOpenChange(true) : cerrar())}
      title={t('arrendadores.completar.titulo')}
      subtitle={t('arrendadores.completar.sub')}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={cerrar} disabled={enviando}>
            {t('comun.cancelar')}
          </Button>
          <Button
            size="sm"
            onClick={guardar}
            disabled={enviando || fechasInvertidas || (reautenticando && !pass)}
          >
            {enviando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {reautenticando ? t('comercial.comun.confirmar-guardar') : t('arrendadores.completar.guardar')}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <Campo label={t('arrendadores.comun.arrendador')} obligatorio falta={ob.falta('arrendadorId')}>
          <select
            className={inputCls}
            value={arrendadorId}
            onChange={(e) => setArrendadorId(e.target.value)}
          >
            <option value="">{t('arrendadores.completar.elige')}</option>
            {(arrendadores ?? []).map((a) => (
              <option key={a.id} value={a.id}>{a.nombre}</option>
            ))}
          </select>
        </Campo>

        {/* Ficha del arrendador elegido: se ve ANTES de guardar, que es cuando
            todavía se puede cambiar de opinión o ir a capturar lo que falte. */}
        {elegido && (
          <div className="rounded-md border border-border bg-surface-2 p-2.5 text-[12px]">
            <div className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
              <DatoArrendador etiqueta={t('arrendadores.comun.razon-social')} valor={razonPrincipal?.razonSocial} />
              <DatoArrendador etiqueta={t('inventario.wizard.rfc')} valor={razonPrincipal?.rfc ?? elegido.rfc} mono />
              <DatoArrendador etiqueta={t('arrendadores.comun.regimen')} valor={razonPrincipal?.regimen} />
              <DatoArrendador etiqueta={t('arrendadores.ficha.correo')} valor={elegido.email} />
              <DatoArrendador etiqueta={t('inventario.wizard.telefono')} valor={elegido.telefono} />
            </div>
            {razonesDelElegido.length > 1 && (
              <p className="mt-1.5 text-[11px] text-muted">
                {t('arrendadores.completar.varias', { n: razonesDelElegido.length })}
              </p>
            )}
            {faltaFiscal.length > 0 && (
              <p className="mt-2 flex gap-1.5 border-t border-border pt-2 text-[11px] text-[#9a6700]">
                <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0 text-warning" />
                <span>
                  {t('arrendadores.completar.le-falta', { lista: faltaFiscal.join(', ') })}
                </span>
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Campo
            label={t('arrendadores.completar.importe')}
            obligatorio
            falta={ob.falta('monto')}
            error={ob.intento && montoMalo ? t('arrendadores.completar.importe-cero') : null}
          >
            {/* Con coma de miles al teclear; lo que no se entiende llega como
                'NaN', y `estaVacio` lo cuenta como dato que falta. */}
            <CampoCifra
              className={inputCls}
              valor={monto}
              onCambio={(crudo) => setMonto(crudo)}
              placeholder={ejemploCifra('0.00', idioma)}
            />
          </Campo>
          <Campo label={t('arrendadores.completar.cada-cuando')} obligatorio>
            <select
              className={inputCls}
              value={periodicidad}
              onChange={(e) => setPeriodicidad(e.target.value)}
            >
              {PERIODICIDADES.map((p) => (
                <option key={p.value} value={p.value}>{idioma === 'es' ? p.label : periodicidadLabel(p.value, '—', idioma)}</option>
              ))}
            </select>
          </Campo>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Campo label={t('arrendadores.completar.desde')} como="div">
            {/* La fecha de inicio ya existe (la puso el sistema al abrir el
                contrato) y NO se toca aquí: moverla recalcularía todo el
                calendario de pagos. Se muestra para que la de fin se capture
                con referencia. */}
            <div className="demo-num flex h-9 items-center rounded border border-border bg-surface-2 px-3 text-[13px] text-muted">
              {formatFecha(inicio, idioma)}
            </div>
          </Campo>
          <Campo
            label={t('arrendadores.completar.hasta')}
            obligatorio
            falta={ob.falta('fechaFin')}
            error={
              fechasInvertidas
                ? t('arrendadores.completar.antes-inicio', { fecha: formatFecha(inicio, idioma) })
                : null
            }
          >
            <input
              type="date"
              min={inicio}
              className={inputCls}
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
            />
          </Campo>
        </div>

        {/* CON QUÉ RAZÓN SOCIAL MÍA se paga esta renta. Va aquí, con el
            importe y la periodicidad, porque es parte del mismo acuerdo: quién
            paga es tan parte de la renta como cuánto.
            NO bloquea el guardado — «sin asignar» es legítimo y todas las filas
            anteriores al 2026-09-17 están así. */}
        <Campo label={t('arrendadores.comun.con-cual-se-paga')}>
          <select
            className={inputCls}
            value={entidadId}
            onChange={(e) => setEntidadId(e.target.value)}
          >
            {opcionesDeAsignacion(entidades ?? [], ROL_CONTRATO, contrato.entidadId, idioma).map((o) => (
              <option key={o.valor || 'sin-asignar'} value={o.valor}>
                {o.etiqueta}
                {o.recomendada ? t('arrendadores.comun.la-que-arrienda') : ''}
              </option>
            ))}
          </select>
          {(entidades ?? []).length === 0 ? (
            <p className="mt-1 text-[11.5px] text-muted">
              {t('arrendadores.completar.sin-entidades')}
            </p>
          ) : entidadId === SIN_ASIGNAR ? (
            <p className="mt-1 text-[11.5px] text-muted">
              {t('arrendadores.completar.sin-asignar')}
            </p>
          ) : null}
        </Campo>

        <p className="rounded border border-border bg-surface-2 p-2 text-[12px] text-muted">
          {periodicidad
            ? t('arrendadores.completar.al-guardar-per', { periodicidad: periodicidadLabel(periodicidad, '—', idioma).toLowerCase() })
            : t('arrendadores.completar.al-guardar')}
        </p>

        {/* El paso de la contraseña. Solo aparece cuando el servidor lo ha
            pedido, y va DEBAJO del formulario para que se lea como el último
            paso de lo que ya se capturó, no como un cuadro nuevo. */}
        {reautenticando && (
          <div className="space-y-2 border-t border-border pt-2">
            <p className="text-[12px] text-muted">
              {t('compartidos.candado.pide')}
            </p>
            <CampoContrasena
              valor={pass}
              onChange={setPass}
              onEnter={() => {
                if (!enviando && pass) void guardar()
              }}
              deshabilitado={enviando}
            />
          </div>
        )}

        {/* El error del servidor (p. ej. sesión bloqueada por control de
            cambios) manda; si no, tras el intento se recuerda en rojo que hay
            campos marcados. Cuál falta lo dice cada campo, no este pie. */}
        {error ? (
          <p className="text-[12px] text-error">{error}</p>
        ) : ob.intento && faltante ? (
          <p className="text-[12px] text-error">{t('arrendadores.comun.revisa-rojo')}</p>
        ) : null}
      </div>
    </Modal>
  )
}

// ── Adjuntos de pago (factura / comprobante) ────────────────────────────────
// Se mandan como data URL base64, igual que el PDF del contrato. El servidor
// revalida tipo y tamaño: esto es solo para avisar rápido, no es la defensa.
const MAX_ADJUNTO_MB = 5
const TIPOS_OK = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp']

const METODOS_PAGO = ['TRANSFERENCIA', 'EFECTIVO', 'CHEQUE', 'TARJETA', 'OTRO']

function AdjuntoInput({
  label,
  valor,
  nombre,
  urlActual,
  onCambio,
  onQuitar,
}: {
  label: string
  valor: string | null            // data URL recién elegido (aún sin guardar)
  nombre: string | null
  urlActual: string | null        // adjunto ya guardado (se abre por su ruta)
  onCambio: (dataUrl: string, nombre: string) => void
  onQuitar: () => void
}) {
  const [err, setErr] = useState<string | null>(null)
  const { t } = useIdioma()
  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    setErr(null)
    if (!TIPOS_OK.includes(f.type)) {
      setErr(t('arrendadores.adjunto.tipo'))
      e.target.value = ''
      return
    }
    if (f.size > MAX_ADJUNTO_MB * 1024 * 1024) {
      setErr(t('arrendadores.adjunto.tamano', { mb: MAX_ADJUNTO_MB }))
      e.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => onCambio(reader.result as string, f.name)
    reader.onerror = () => setErr(t('arrendadores.adjunto.leer'))
    reader.readAsDataURL(f)
  }
  const hayNuevo = !!valor
  return (
    // `div` y no `label`: dentro hay botones (Quitar, Ver) y un <label> que los
    // envuelve dispararía el primero al pulsar el texto.
    <Campo label={label} como="div" error={err}>
      {hayNuevo ? (
        <div className="flex items-center justify-between gap-2 rounded border border-border bg-surface-2 px-2.5 py-1.5">
          <span className="flex min-w-0 items-center gap-1.5 text-[12px] text-ink">
            <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted" />
            <span className="truncate">{nombre ?? t('arrendadores.adjunto.listo')}</span>
          </span>
          <button type="button" onClick={onQuitar} className="shrink-0 text-muted hover:text-ink" aria-label={t('arrendadores.adjunto.quitar')}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-border px-2.5 py-1.5 text-[12px] text-ink hover:bg-surface-2">
            <Paperclip className="h-3.5 w-3.5 text-muted" />
            {urlActual ? t('arrendadores.adjunto.reemplazar') : t('arrendadores.adjunto.adjuntar')}
            <input type="file" accept=".pdf,image/png,image/jpeg,image/webp" onChange={onFile} className="hidden" />
          </label>
          {urlActual && (
            <>
              <a
                href={urlActual}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[12px] text-info hover:underline"
              >
                <FileText className="h-3.5 w-3.5" /> {t('arrendadores.adjunto.ver')}
              </a>
              <button
                type="button"
                onClick={onQuitar}
                className="text-[12px] text-muted hover:text-error"
              >
                {t('arrendadores.adjunto.quitar')}
              </button>
            </>
          )}
          {!urlActual && <span className="text-[12px] text-muted">{t('inventario.carga.sin-archivo')}</span>}
        </div>
      )}
    </Campo>
  )
}

// Registra un pago (fecha, método y adjuntos) o edita solo los adjuntos de uno
// ya pagado: la factura del arrendador suele llegar días después del pago.
//
// ─── El candado, y el defecto del 2026-09-25 ────────────────────────────────
// Tercero y ÚLTIMO de los tres cuadros de este archivo con el mismo defecto, y
// el único que toca DINERO: registrar el pago sella la renta, y su ruta
// —`POST /api/pagos-renta/:id/pagar`— pasa por `exigirCambioSensible`
// (`app/api/pagos-renta/[id]/pagar/route.ts:14`).
//
// Aquí el defecto era PEOR que en los otros dos, y por un motivo que no se ve
// leyendo el mensaje: el 403 salía por `onError()`, o sea por un TOAST. Un toast
// se desvanece solo, así que el usuario perdía de vista la única frase que le
// decía qué hacer, y el cuadro se quedaba abierto sin explicación ninguna.
//
// Por eso el arreglo NO es solo añadir el campo: `onError` se retiró. Todo lo
// que este cuadro tenga que decir sobre por qué no se guardó se queda DENTRO
// del modal, junto al campo donde se teclea, mientras el cuadro siga abierto.
// El toast se reserva para lo que sí es efímero: el «Pago registrado» del final.
//
// OJO con lo que NO cambió: el candado solo está en `pagar`. Los adjuntos de un
// pago ya sellado van por `PATCH /api/pagos-renta/:id` (`adjuntarAPagoApi`), que
// NO lleva guard. La secuencia es la misma para los dos a propósito: si mañana
// se le pone candado a esa ruta, este cuadro ya sabe pedir la contraseña.
function PagoModal({
  open,
  onOpenChange,
  pago,
  onHecho,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  pago: PagoRenta
  onHecho: (msg: string) => void
}) {
  const yaPagado = pago.estatus === 'PAGADO'
  const hoy = new Date().toISOString().slice(0, 10)
  const [fechaPago, setFechaPago] = useState(hoy)
  const [metodoPago, setMetodoPago] = useState('TRANSFERENCIA')
  const [observaciones, setObservaciones] = useState(pago.observaciones ?? '')
  const [factura, setFactura] = useState<{ url: string; nombre: string } | null>(null)
  const [comprobante, setComprobante] = useState<{ url: string; nombre: string } | null>(null)
  // Borrado explícito de un adjunto ya guardado (null en el PATCH).
  const [borrar, setBorrar] = useState<{ factura?: boolean; comprobante?: boolean }>({})
  const [enviando, setEnviando] = useState(false)
  // El error vive AQUÍ desde el 2026-09-25, no en un toast. Ver la cabecera.
  const [error, setError] = useState<string | null>(null)
  // `reautenticando` es «el servidor ya dijo que hace falta la contraseña». No se
  // pregunta de entrada: el control de cambios está apagado por defecto en los
  // tenants, así que pedirla siempre sería fricción inventada.
  const [reautenticando, setReautenticando] = useState(false)
  const [pass, setPass] = useState('')
  const { idioma, t } = useIdioma()

  const facturaGuardada = pago.tieneFactura && !borrar.factura ? urlAdjuntoPago(pago.id, 'factura') : null
  const comprobanteGuardado =
    pago.tieneComprobante && !borrar.comprobante ? urlAdjuntoPago(pago.id, 'comprobante') : null

  // Cerrar OLVIDA la contraseña. Hoy `ContratoSheet` desmonta este modal al
  // cerrarlo (lo rinde con `{pagoActivo && …}`), así que esto es redundante por
  // construcción — y se pone igual, porque esa condición es de OTRO componente
  // y quitarla un día dejaría la clave viva en memoria sin que nadie lo note.
  function cerrar() {
    setPass('')
    setReautenticando(false)
    setError(null)
    onOpenChange(false)
  }

  async function guardar() {
    setEnviando(true)
    setError(null)
    const r = await confirmarConCandado({
      reautenticando,
      contrasena: pass,
      desbloquear: desbloquearApi,
      guardar: () =>
        yaPagado
          ? adjuntarAPagoApi(pago.id, {
              // undefined = no tocar; null = borrar.
              facturaUrl: factura ? factura.url : borrar.factura ? null : undefined,
              comprobanteUrl: comprobante ? comprobante.url : borrar.comprobante ? null : undefined,
              observaciones: observaciones.trim() || null,
            })
          : registrarPagoRentaApi(pago.id, {
              fechaPago,
              metodoPago,
              facturaUrl: factura?.url ?? null,
              comprobanteUrl: comprobante?.url ?? null,
              observaciones: observaciones.trim() || null,
            }),
      mensajeSiFalla: t('comercial.comun.no-se-pudo-guardar'),
    })
    if (r.estado === 'hecho') {
      onHecho(yaPagado ? t('arrendadores.pago.adjuntos-guardados') : t('arrendadores.pago.registrado'))
      cerrar()
    } else if (r.estado === 'falta-contrasena') {
      setError(t('compartidos.candado.falta'))
    } else if (r.estado === 'pedir-contrasena') {
      // Se entra (o se sigue) en el paso de la contraseña. La fecha, el método y
      // los adjuntos ya elegidos se conservan: perderlos obligaría a volver a
      // subir los archivos.
      setReautenticando(true)
      setError(r.error)
    } else {
      setError(r.error)
    }
    setEnviando(false)
  }

  return (
    <Modal
      open={open}
      // Cerrar por la X o por Escape pasa por el mismo sitio que «Cancelar»: si
      // no, esos dos caminos dejarían la contraseña puesta.
      onOpenChange={(v) => (v ? onOpenChange(true) : cerrar())}
      title={yaPagado ? t('arrendadores.pago.adjuntos-titulo') : t('finanzas.pago.titulo')}
      subtitle={`${formatFecha(pago.periodo, idioma)} · ${formatMonto(pago.monto, idioma)}`}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={cerrar} disabled={enviando}>
            {t('comun.cancelar')}
          </Button>
          <Button size="sm" onClick={guardar} disabled={enviando || (reautenticando && !pass)}>
            {enviando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {reautenticando
              ? t('comercial.comun.confirmar-guardar')
              : yaPagado
                ? t('arrendadores.pago.guardar-adjuntos')
                : t('finanzas.pago.titulo')}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {yaPagado ? (
          <p className="rounded border border-border bg-surface-2 p-2 text-[12px] text-muted">
            {t('arrendadores.pago.pagado-el', {
              fecha: pago.fechaPago ? formatFecha(pago.fechaPago, idioma) : '—',
              metodo: pago.metodoPago
                ? ` · ${(idioma === 'es' || !CLAVE_METODO_PAGO[pago.metodoPago] ? pago.metodoPago : t(CLAVE_METODO_PAGO[pago.metodoPago])).toLowerCase()}`
                : '',
            })}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* OBLIG-01: todo opcional en el servidor (`fechaPago` y
                `metodoPago` son `nullish`, arrendadores-controller.ts:352-353);
                la fecha nace con hoy y el método con transferencia. */}
            <Campo label={t('arrendadores.pago.fecha')}>
              <input type="date" max={hoy} value={fechaPago} onChange={(e) => setFechaPago(e.target.value)} className={inputCls} />
            </Campo>
            <Campo label={t('arrendadores.pago.metodo')}>
              <select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)} className={inputCls}>
                {METODOS_PAGO.map((m) => (
                  <option key={m} value={m}>{t(CLAVE_METODO_PAGO[m])}</option>
                ))}
              </select>
            </Campo>
          </div>
        )}

        <AdjuntoInput
          label={t('arrendadores.pago.factura')}
          valor={factura?.url ?? null}
          nombre={factura?.nombre ?? null}
          urlActual={facturaGuardada}
          onCambio={(url, nombre) => { setFactura({ url, nombre }); setBorrar((b) => ({ ...b, factura: false })) }}
          onQuitar={() => { setFactura(null); setBorrar((b) => ({ ...b, factura: true })) }}
        />
        <AdjuntoInput
          label={t('arrendadores.pago.comprobante')}
          valor={comprobante?.url ?? null}
          nombre={comprobante?.nombre ?? null}
          urlActual={comprobanteGuardado}
          onCambio={(url, nombre) => { setComprobante({ url, nombre }); setBorrar((b) => ({ ...b, comprobante: false })) }}
          onQuitar={() => { setComprobante(null); setBorrar((b) => ({ ...b, comprobante: true })) }}
        />

        <Campo label={t('arrendadores.pago.observaciones')}>
          <textarea
            className="min-h-[60px] w-full rounded border border-border-strong bg-surface px-3 py-2 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent"
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            maxLength={500}
          />
        </Campo>
        <p className="text-[12px] text-muted">{t('arrendadores.pago.formato', { mb: MAX_ADJUNTO_MB })}</p>

        {/* El paso de la contraseña. Solo aparece cuando el servidor lo ha
            pedido — con el control de cambios apagado no se ve nunca. */}
        {reautenticando && (
          <div className="space-y-2 border-t border-border pt-2">
            <p className="text-[12px] text-muted">
              {t('compartidos.candado.pide')}
            </p>
            <CampoContrasena
              valor={pass}
              onChange={setPass}
              onEnter={() => {
                if (!enviando && pass) void guardar()
              }}
              deshabilitado={enviando}
            />
          </div>
        )}

        {/* Aquí, y no en un toast: el mensaje se queda mientras el cuadro esté
            abierto, que es lo que hace falta para poder actuar sobre él. */}
        {error && <p className="text-[12px] text-error">{error}</p>}
      </div>
    </Modal>
  )
}

function ReportarIncidenciaModal({
  open,
  onOpenChange,
  sitioNombre,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  sitioNombre: string
  onSubmit: (tipo: TipoIncidencia, descripcion: string) => void
}) {
  const [tipo, setTipo] = useState<TipoIncidencia>('LEGAL')
  const [desc, setDesc] = useState('')
  const { t } = useIdioma()
  // OBLIG-01: tipo y descripción son obligatorios en el servidor
  // (`descripcion` min(1), lib/server/incidencias-controller.ts:13). Antes una
  // descripción vacía se rellenaba en silencio con un texto genérico, así que
  // el reporte llegaba sin decir qué pasó; ahora se pide, en rojo.
  const ob = useObligatorios({ tipo, descripcion: desc }, ['tipo', 'descripcion'])
  // Este cuadro no se desmonta al cerrarse: sin reiniciar, el rojo del intento
  // anterior seguiría ahí al volver a abrirlo.
  function cambiarAbierto(v: boolean) {
    if (!v) ob.reiniciar()
    onOpenChange(v)
  }
  return (
    <Modal
      open={open}
      onOpenChange={cambiarAbierto}
      title={t('arrendadores.ficha.reportar')}
      subtitle={sitioNombre}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={() => cambiarAbierto(false)}>
            {t('comun.cancelar')}
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              if (!ob.validar()) return
              // El cuadro sigue montado tras enviar: se olvida el intento para
              // que no reaparezca en rojo la próxima vez que se abra.
              ob.reiniciar()
              onSubmit(tipo, desc.trim())
            }}
          >
            {t('arrendadores.incidencia.bloquear')}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <Campo label={t('arrendadores.incidencia.tipo')} obligatorio falta={ob.falta('tipo')}>
          <select className={inputCls} value={tipo} onChange={(e) => setTipo(e.target.value as TipoIncidencia)}>
            {TIPO_INC.map((x) => (
              <option key={x.value} value={x.value}>{t(CLAVE_INCIDENCIA[x.value])}</option>
            ))}
          </select>
        </Campo>
        <Campo label={t('arrendadores.incidencia.descripcion')} obligatorio falta={ob.falta('descripcion')}>
          <textarea
            className="min-h-[80px] w-full rounded border border-border-strong bg-surface px-3 py-2 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder={t('arrendadores.incidencia.descripcion-ph')}
          />
        </Campo>
        <p className="text-[12px] text-muted">
          {interpolarNodos(t('arrendadores.incidencia.aviso'), {
            bloqueado: <span className="font-medium text-error">{t('arrendadores.incidencia.bloqueado')}</span>,
          })}
        </p>
      </div>
    </Modal>
  )
}

function Fila({ label, valor, mono }: { label: string; valor: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className={mono ? 'demo-num text-ink' : 'text-ink'}>{valor}</dd>
    </div>
  )
}

// Un dato del arrendador en la ficha de «Completar contrato». El guión medio no
// es decorativo: distingue «no lo tiene capturado» de que el campo no exista.
function DatoArrendador({
  etiqueta, valor, mono = false,
}: { etiqueta: string; valor?: string | null; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-muted">{etiqueta}</span>
      <span className={cn('text-right text-ink', mono && 'demo-num', !valor && 'text-muted')}>
        {valor || '—'}
      </span>
    </div>
  )
}
