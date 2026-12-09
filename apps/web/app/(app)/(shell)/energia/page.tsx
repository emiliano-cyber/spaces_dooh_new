'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CalendarSearch, CheckCircle2, Info, ServerCrash, Zap } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/demo/ui/Card'
import { IndicadoresEnergia } from '@/components/demo/energia/IndicadoresEnergia'
import { formatNumero } from '@/lib/formato-numero'
import { CardColapsable } from '@/components/demo/ui/CardColapsable'
import { EmptyState } from '@/components/demo/EmptyState'
import { FormularioRecibo } from '@/components/demo/energia/FormularioRecibo'
import { RejillaCaptura } from '@/components/demo/energia/RejillaCaptura'
import { SubirRecibos } from '@/components/demo/energia/SubirRecibos'
import {
  RANGO_DE_APERTURA,
  RUTA_CONSUMOS,
  construirConsulta,
  motivoInvalido,
  resumenDeCobertura,
  rutaDeBorrado,
  vistaDeCaptura,
  type RangoCaptura,
  type ReciboEnFormulario,
  type TableroUI,
} from '@/components/demo/energia/captura'
import { useIdioma } from '@/lib/i18n/contexto'

// ============================================================================
//  /energia — Captura mensual del recibo de luz, por predio.
// ----------------------------------------------------------------------------
//  Quién teclea esto y cada cuánto lo decidió el dueño el 2026-09-18: «El
//  medidor suele ser del predio, no de la pantalla, así que se captura una vez
//  por predio y por mes y se reparte entre sus pantallas igual que la renta. Es
//  lo más realista y reusa el reparto que ya existe y está probado». Y quién:
//  «la hace operaciones» — de ahí el permiso `operaciones` del endpoint, y no
//  `finanzas`.
//
//  LA PANTALLA TIENE DOS TRABAJOS, Y EL SEGUNDO ES EL QUE IMPORTA:
//
//   1. Que capturar sea RÁPIDO. Quien la usa tiene un recibo en la mano y no
//      tiene tiempo: una línea de campos, en el orden del papel, y Enter.
//
//   2. QUE SE VEA LO QUE FALTA. Sin esto el módulo entero es peor que no
//      existir: un predio sin recibo de un mes sale en el reporte de
//      rentabilidad con un costo de luz de CERO, que es indistinguible de un
//      predio que no gasta luz. El reporte sumaría solo lo capturado y lo
//      presentaría como el total de la energía —mintiendo sin dar error—, y
//      nadie tendría dónde enterarse. Por eso lo primero que se ve es la
//      rejilla de punto de medición × mes con sus huecos, y no una lista de lo
//      que hay.
//
//  Toda la lógica que puede equivocarse vive en
//  `components/demo/energia/captura.ts`: `vitest.config.ts` no monta jsdom a
//  propósito, así que lo que se escribe dentro de un `.tsx` no lo prueba nadie.
// ============================================================================

export default function EnergiaPage() {
  const { t, idioma } = useIdioma()
  const [rango, setRango] = useState<RangoCaptura>(() => RANGO_DE_APERTURA(new Date()))
  const [cargando, setCargando] = useState(false)
  const [tablero, setTablero] = useState<TableroUI | null>(null)
  // DOS estados de error, y la separacion es la correccion de B33: un fallo al
  // BORRAR no dice nada de la carga, asi que no puede decidir si se pinta la
  // rejilla. Ver `vistaDeCaptura` en `captura.ts`, donde esta la regla y su
  // prueba.
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [errorBorrado, setErrorBorrado] = useState<string | null>(null)
  // Cambia a mano para forzar una recarga tras guardar o borrar, sin duplicar
  // la lógica del efecto en dos sitios.
  const [version, setVersion] = useState(0)

  const motivo = motivoInvalido(rango, idioma)

  useEffect(() => {
    if (motivo) return
    // `AbortController`: dos cambios de rango seguidos dejan dos peticiones en
    // vuelo y la que conteste ÚLTIMA gana el `setState` aunque sea la vieja —
    // una rejilla que no corresponde al rango que se ve, y sin error.
    const control = new AbortController()
    setCargando(true)
    void (async () => {
      try {
        const r = await fetch(construirConsulta(rango), { cache: 'no-store', signal: control.signal })
        // Cuerpo con `catch` propio: un 500 detrás de nginx devuelve HTML y
        // `r.json()` revienta. Sin esto, un error del servidor saldría por el
        // `catch` de red con un mensaje falso.
        const cuerpo = (await r.json().catch(() => null)) as (TableroUI & { error?: string }) | null
        if (control.signal.aborted) return
        if (!r.ok) {
          setTablero(null)
          setErrorCarga(cuerpo?.error ?? t('energia.error.cargar'))
          return
        }
        setTablero(cuerpo)
        setErrorCarga(null)
      } catch {
        if (control.signal.aborted) return
        setTablero(null)
        setErrorCarga(t('energia.error.contactar'))
      } finally {
        // En el `finally`: es lo que impide el spinner infinito pase lo que pase.
        if (!control.signal.aborted) setCargando(false)
      }
    })()
    return () => control.abort()
    // `t` solo pone el texto del fallo; no cambia mientras no cambia el idioma.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rango, motivo, version])

  const recargar = useCallback(() => setVersion((v) => v + 1), [])

  const guardar = useCallback(
    async (recibo: ReciboEnFormulario) => {
      const [tipo, id] = recibo.punto.split(':')
      const r = await fetch(RUTA_CONSUMOS, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          // El anclaje se deshace aquí, del `P:`/`S:` de la clave a las dos
          // columnas excluyentes de la tabla. La clave existe porque es la
          // MISMA que usa el motor del reporte para contar los huecos.
          predioId: tipo === 'P' ? id : null,
          sitioId: tipo === 'S' ? id : null,
          periodo: recibo.periodo,
          medidor: recibo.medidor?.trim() || null,
          kwh: recibo.kwh,
          importe: recibo.importe,
        }),
      })
      if (!r.ok) {
        const cuerpo = (await r.json().catch(() => null)) as { error?: string } | null
        // El 409 del índice único llega con su mensaje: capturar dos veces el
        // mismo recibo duplicaría el costo de la luz de ese mes sin dar error.
        throw new Error(cuerpo?.error ?? t('energia.error.guardar-recibo'))
      }
      recargar()
    },
    [recargar, t],
  )

  const borrar = useCallback(
    async (id: string) => {
      const r = await fetch(rutaDeBorrado(id), { method: 'DELETE' })
      if (!r.ok) {
        const cuerpo = (await r.json().catch(() => null)) as { error?: string } | null
        // A SU PROPIO estado. El 403 de aqui —Operaciones no tiene `aprobar`—
        // no tiene nada que ver con si el tablero cargo, y mandarlo al estado
        // de la carga vaciaba la rejilla entera. B33.
        setErrorBorrado(cuerpo?.error ?? t('energia.error.borrar-recibo'))
        return
      }
      setErrorBorrado(null)
      recargar()
    },
    [recargar, t],
  )

  const resumen = useMemo(() => (tablero ? resumenDeCobertura(tablero, idioma) : null), [tablero, idioma])
  const vista = vistaDeCaptura({ cargando, errorCarga, errorBorrado, motivo, tablero })

  return (
    <div className="w-full space-y-4">
      {/* Encabezado como el Dashboard: título y subtítulo, sin la caja ámbar
          con el icono (era el único módulo que la llevaba). */}
      <div>
        <h1 className="text-2xl text-ink">{t('nav.energia')}</h1>
        <p className="mt-1 text-[13px] text-muted">
          {t('energia.descripcion')}
        </p>
      </div>

      <IndicadoresEnergia tablero={tablero} cargando={cargando} errorCarga={errorCarga} />

      {/* El periodo es un FILTRO de la rejilla y los indicadores, no un campo
          del recibo: dentro de la tarjeta de captura se leía como un formulario
          de cinco campos más dos fechas. Mismo `setRango` y mismos `id`. */}
      <div className="grid grid-cols-2 items-end gap-x-3 gap-y-2 sm:flex sm:flex-wrap">
        <span className="col-span-2 text-[13px] font-medium text-ink sm:col-span-1 sm:pb-2">{t('compartidos.periodo.aria')}</span>
        <div>
          <label className="mb-1 block text-[11px] text-muted" htmlFor="desde">
            {t('compartidos.periodo.desde')}
          </label>
          <input
            id="desde"
            type="date"
            className="h-9 w-full rounded-md border border-border bg-surface px-2 text-[13px] text-ink"
            value={rango.desde}
            onChange={(e) => setRango((r) => ({ ...r, desde: e.target.value }))}
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] text-muted" htmlFor="hasta">
            {t('compartidos.periodo.hasta')}
          </label>
          <input
            id="hasta"
            type="date"
            className="h-9 w-full rounded-md border border-border bg-surface px-2 text-[13px] text-ink"
            value={rango.hasta}
            onChange={(e) => setRango((r) => ({ ...r, hasta: e.target.value }))}
          />
        </div>
        {motivo ? <p className="m-0 basis-full text-[12px] text-error">{motivo}</p> : null}
      </div>

      {/* Con título, sin plegar (ver el comentario de la cobertura: plegarla
          desmontaría un recibo a medio teclear). */}
      <Card>
        <CardHeader>
          <CardTitle>{t('energia.capturar')}</CardTitle>
        </CardHeader>
        <CardContent>
          {tablero && tablero.puntos.length > 0 ? (
            <FormularioRecibo
              puntos={tablero.puntos}
              mesInicial={(tablero.meses[tablero.meses.length - 1] ?? '').slice(0, 7)}
              onGuardar={guardar}
            />
          ) : (
            // Con título, la tarjeta ya no puede quedar vacía sin decir por qué.
            <p className="m-0 text-[12px] text-muted">
              {cargando || (!tablero && !errorCarga)
                ? t('energia.cargando-puntos')
                : t('energia.sin-donde-abajo')}
            </p>
          )}

          {/* Subir el PDF va DEBAJO del formulario y no encima: quien tiene un
              recibo en la mano sigue teniendo el camino de teclearlo, que es el
              rapido para uno. La subida gana cuando son muchos — y son 72. */}
          {tablero && tablero.puntos.length > 0 ? (
            <div className="mt-4 border-t border-dashed border-border pt-4">
              <SubirRecibos puntos={tablero.puntos} onGuardado={recargar} />
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Plegable (pedido del 20/10). La tarjeta de captura de arriba NO se
          pliega: es un formulario, y plegarlo desmontaría un recibo a medio
          teclear. Esta es solo lectura (más el borrado por fila). */}
      <CardColapsable
        id="energia.cobertura"
        titulo={t('energia.cobertura.titulo')}
        contentClassName="space-y-3"
        resumen={
          tablero ? (
            <span className="demo-num text-[12px] text-muted">
              {t('energia.resumen', {
                meses: t(tablero.meses.length === 1 ? 'energia.meses.uno' : 'energia.meses.otros', { n: formatNumero(tablero.meses.length, 0, idioma) }),
                puntos: t(tablero.puntos.length === 1 ? 'energia.puntos.uno' : 'energia.puntos.otros', { n: formatNumero(tablero.puntos.length, 0, idioma) }),
              })}
            </span>
          ) : null
        }
      >
          {/* El resumen va ARRIBA de la rejilla, no debajo: dice si las cifras
              que se están mirando son el total o solo una parte, y eso llega
              tarde puesto después de la tabla. */}
          {resumen ? (
            <ul className="m-0 list-none space-y-1.5 rounded-md border border-dashed border-border bg-surface-2 px-3 py-2 text-[12px] text-muted">
              <li
                className={cn(
                  'flex items-start gap-1.5',
                  resumen.tono === 'alerta' && 'font-medium text-warning',
                  resumen.tono === 'ok' && 'text-success',
                )}
              >
                {resumen.tono === 'alerta' ? (
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                ) : resumen.tono === 'ok' ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                )}
                <span>{resumen.texto}</span>
              </li>
              {/* Los huérfanos van en su propia línea y solo cuando los hay:
                  están capturados y su dinero NO llega a ninguna fila del
                  reporte, así que desaparecerían sin que nada lo dijera. */}
              {resumen.huerfanos ? (
                <li className="flex items-start gap-1.5 font-medium text-warning">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{resumen.huerfanos}</span>
                </li>
              ) : null}
            </ul>
          ) : null}

          {/* El fallo al BORRAR se dice AQUI, encima de la rejilla y sin
              taparla. Antes entraba en el estado de la carga y hacia
              desaparecer toda la tabla bajo un titulo falso: B33. */}
          {errorBorrado ? (
            <p className="flex items-start gap-1.5 rounded-md border border-error/30 bg-error-soft px-3 py-2 text-[12px] text-error">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{errorBorrado}</span>
            </p>
          ) : null}

          {vista === 'cargando' ? (
            <div className="h-48 w-full animate-pulse rounded-md bg-surface-2" />
          ) : vista === 'error-carga' ? (
            <EmptyState icon={ServerCrash} titulo={t('energia.vacio.error')} detalle={errorCarga ?? ''} />
          ) : vista === 'periodo-invalido' ? (
            <EmptyState icon={CalendarSearch} titulo={t('energia.vacio.periodo')} detalle={motivo ?? ''} />
          ) : vista === 'sin-puntos' ? (
            /* Vacío HONESTO: se dice POR QUÉ está vacío y qué hacer, en vez de
               un «no hay datos» que deja sin saber si el problema es el rango o
               el inventario. */
            <EmptyState
              icon={Zap}
              titulo={t('energia.vacio.sin-puntos')}
              detalle={t('energia.vacio.sin-puntos-detalle')}
            />
          ) : vista === 'rejilla' && tablero ? (
            <RejillaCaptura tablero={tablero} onBorrar={borrar} />
          ) : null}
      </CardColapsable>
    </div>
  )
}
