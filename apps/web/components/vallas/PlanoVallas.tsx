'use client'

import { Fragment, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import { CardColapsable } from '@/components/demo/ui/CardColapsable'
import { Campo } from '@/components/demo/ui/Campo'
import { cn } from '@/lib/cn'
import { useSitios, formatFecha } from '@/lib/data/client'
import { useIdioma } from '@/lib/i18n/contexto'
import type { ClaveTexto } from '@/lib/i18n/diccionario'
import { formatNumero } from '@/lib/formato-numero'
import type { Valla, GrupoVallas } from '@/lib/vallas/tipos'
import {
  armarPlano,
  rangoPorOmision,
  ordenTrasMover,
  type Direccion,
  type FilaPlano,
  type OcupacionSitio,
  type SitioPlano,
  type CuadroPlano,
  type BloquePlano,
} from '@/lib/vallas/plano'
import { trazarFila, codigosDeSitio, type CeldaTrazada } from '@/lib/vallas/trazo'
import { ocupacionVallasApi } from '@/lib/data/vallas-api'
import { planoDesdeLiga, type PlanoVallasLiga } from '@/lib/vallas/plano-publico'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/demo/ui/Card'

// ============================================================================
//  PLANO DE LAS VALLAS (pedido del dueño, 20/11): «tiene que estar un mapa del
//  plano de las vallas». Un dibujo por sitio, cada cuadro con su número y su
//  medida, a escala (ancho y alto proporcionales a sus metros, con un mínimo
//  legible), los grupos marcados con un corchete debajo, y si están libres u
//  ocupados entre dos fechas (por omisión hoy → +30 días).
//
//  La forma la arma `lib/vallas/plano.ts` (pura, con prueba); aquí solo se
//  pinta. El estado va SIEMPRE en texto («Libre», la marca), no solo en color,
//  y cada cuadro lleva `aria-label` con número, medida y estado.
//
//  Móvil: el plano de cada sitio tiene su propio scroll horizontal; la página
//  no se ensancha.
//
//  ESQUINAS (dueño, 20/11): «hay vallas que están en esquinas y doblan a la
//  derecha o izquierda, para que se muestre». La fila llega partida en tramos
//  (`partirEnEsquinas`); entre dos tramos va un separador de esquina —línea
//  punteada, flecha y «Esquina · dobla a la derecha»— y el tramo siguiente se
//  dibuja GIRADO en perspectiva (`rotateY`, con el eje en su borde izquierdo,
//  pegado a la esquina): a la derecha la pared se va al fondo, a la izquierda
//  viene hacia el frente. El giro es poco (`GIRO_GRADOS`) para que los números,
//  la medida y el estado se sigan leyendo; el texto del separador y el
//  aria-label del cuadro lo dicen igual, sin depender del dibujo. El
//  transform no ocupa sitio en el flujo: el scroll propio del plano lo absorbe.
// ============================================================================

const ENTRADA = 'w-full rounded border border-border-strong bg-surface px-2.5 py-2 text-[13px] text-ink'

/** «6 × 3 m», con los decimales solo si los hay. */
export function useMedida() {
  const { t, idioma } = useIdioma()
  return (ancho: number, alto: number) =>
    t('vallas.medida', { ancho: formatNumero(ancho, ancho % 1 ? 2 : 0, idioma), alto: formatNumero(alto, alto % 1 ? 2 : 0, idioma) })
}

/**
 * Lo que se puede hacer desde el plano de la pantalla de Vallas (dueño, 24/11:
 * «tocar y flechas»): tocar un cuadro lo edita y las flechas lo mueven en su
 * fila. Solo lo recibe quien puede escribir vallas; la propuesta y la liga del
 * cliente no lo pasan y el plano sigue siendo un dibujo.
 */
export type AccionesPlano = {
  editar: (vallaId: string) => void
  mover: (fila: FilaPlano, vallaId: string, dir: Direccion) => void
  /** Mientras se guarda un movimiento, las flechas esperan. */
  ocupado?: boolean
}

export function TarjetaPlano({ vallas, grupos, acciones }: { vallas: Valla[] | null; grupos: GrupoVallas[]; acciones?: AccionesPlano }) {
  const { t } = useIdioma()
  return (
    <CardColapsable
      id="vallas.plano"
      titulo={t('vallas.plano.titulo')}
      resumen={<span className="text-[12px] text-muted">{t('vallas.plano.detalle')}</span>}
    >
      <PlanoVallas vallas={vallas} grupos={grupos} acciones={acciones} />
    </CardColapsable>
  )
}

/**
 * El cuerpo del plano: fechas, leyenda y un dibujo por sitio. Lo usan la
 * tarjeta de Vallas (todos los sitios, fechas elegibles) y «Dibujar plano» de
 * la propuesta (20/11 noche: `sitioIds` de la propuesta y `fechas` FIJAS, las
 * suyas, sin campos para cambiarlas). Un solo plano: no se duplica.
 */
export function PlanoVallas({
  vallas,
  grupos,
  sitioIds,
  fechas,
  textoVacio,
  acciones,
}: {
  vallas: Valla[] | null
  grupos: GrupoVallas[]
  /** Solo estos sitios; sin él, todos. */
  sitioIds?: readonly string[]
  /** Fechas fijas (las de la propuesta). Sin ellas, Desde/Hasta editables, hoy → +30 días. */
  fechas?: { desde: string; hasta: string }
  /** Lo que se dice si no hay nada que dibujar; por omisión, el de Vallas. */
  textoVacio?: string
  acciones?: AccionesPlano
}) {
  const { t, idioma } = useIdioma()
  const sitios = useSitios()
  const [rango] = useState(() => rangoPorOmision())
  const [desdeElegido, setDesde] = useState(rango.desde)
  const [hastaElegido, setHasta] = useState(rango.hasta)
  const desde = fechas ? fechas.desde : desdeElegido
  const hasta = fechas ? fechas.hasta : hastaElegido
  const [ocupaciones, setOcupaciones] = useState<OcupacionSitio[]>([])
  const fechasValidas = Boolean(desde && hasta && desde <= hasta)

  useEffect(() => {
    if (!fechasValidas) return
    let vigente = true
    ocupacionVallasApi(desde, hasta)
      .then((r) => vigente && setOcupaciones(r.ocupaciones))
      .catch((e) => vigente && toast.error(e instanceof Error ? e.message : t('vallas.error.cargar')))
    return () => {
      vigente = false
    }
  }, [desde, hasta, fechasValidas, t])

  const plano = useMemo(
    () =>
      armarPlano({
        vallas: vallas ?? [],
        grupos,
        // VALLAS-DIGITALES (17/12) · en una digital, cada valla admite tantas
        // campañas como spots: el plano lo cuenta en vez de libre/ocupada.
        sitios: (sitios ?? []).map((s) => ({
          id: s.id,
          nombre: s.nombre,
          capacidad: s.tipoMedio === 'PANTALLA_DIGITAL' && s.totalSpots != null ? Number(s.totalSpots) : null,
        })),
        ocupaciones: fechasValidas ? ocupaciones : [],
        sitioIds,
      }),
    [vallas, grupos, sitios, ocupaciones, fechasValidas, sitioIds],
  )

  return (
    <div className="space-y-4">
      {fechas ? (
        fechasValidas ? (
          <p className="text-[12px] text-muted">
            {t('vallas.plano.periodo', { desde: formatFecha(desde, idioma), hasta: formatFecha(hasta, idioma) })}
          </p>
        ) : (
          <p className="text-[12px] text-muted">{t('vallas.plano.sin-fechas')}</p>
        )
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:max-w-md">
          <Campo label={t('vallas.verificar.desde')}>
            <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className={ENTRADA} />
          </Campo>
          <Campo label={t('vallas.verificar.hasta')}>
            <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className={ENTRADA} />
          </Campo>
        </div>
      )}
      {!fechasValidas && desde && hasta && (
        <p role="alert" className="text-[12px] text-error">
          {t('vallas.plano.fechas.invalidas')}
        </p>
      )}
      {vallas && plano.length === 0 ? (
        <p className="text-[12px] text-muted">{textoVacio ?? t('vallas.plano.vacio')}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
          <span className={cn('rounded border px-2 py-0.5 text-ink', COLOR.libre)}>{t('vallas.plano.libre')}</span>
          <span className={cn('rounded border px-2 py-0.5 text-ink', COLOR.ocupada)}>{t('vallas.plano.leyenda.ocupada')}</span>
          <span>{t('vallas.plano.nota')}</span>
        </div>
      )}
      {acciones && plano.length > 0 && <p className="text-[12px] text-muted">{t('vallas.plano.editar.ayuda')}</p>}
      {plano.map((s) => (
        <PlanoDeSitio key={s.sitioId} sitio={s} acciones={acciones} />
      ))}
    </div>
  )
}

/**
 * El dibujo de un sitio, como el boceto del dueño (26/11): cuadros iguales
 * pegados como celdas, el número afuera, el código de la marca adentro y la
 * leyenda al lado. Tocar un cuadro dice su medida y su estado debajo del
 * dibujo; con acciones (pantalla de Vallas) ahí mismo se edita o se mueve.
 * Exportado para la prueba de render.
 */
export function PlanoDeSitio({
  sitio,
  publico = false,
  acciones,
  elegidoInicial = null,
}: {
  sitio: SitioPlano
  publico?: boolean
  acciones?: AccionesPlano
  /** El cuadro tocado al montar (la prueba de render no puede tocar). */
  elegidoInicial?: string | null
}) {
  const { t } = useIdioma()
  const codigos = useMemo(() => codigosDeSitio(sitio), [sitio])
  const [elegido, setElegido] = useState<string | null>(elegidoInicial)
  const rotularCaras = sitio.filas.length > 1 || sitio.filas.some((f) => f.cara != null)
  const grupos = useMemo(() => {
    const vistos = new Map<string, { g: NonNullable<BloquePlano['grupo']>; numeros: string[] }>()
    for (const f of sitio.filas)
      for (const b of f.bloques) {
        if (!b.grupo) continue
        const e = vistos.get(b.grupo.id) ?? { g: b.grupo, numeros: [] }
        e.numeros.push(...b.cuadros.map((c) => c.numero))
        vistos.set(b.grupo.id, e)
      }
    return [...vistos.values()]
  }, [sitio])
  const sel = elegido ? buscarCuadro(sitio, elegido) : null

  return (
    <div className="rounded-lg border border-border bg-surface p-3">
      <h4 className="mb-2 text-[13px] font-medium text-ink">
        {sitio.nombre ? t('vallas.plano.sitio', { nombre: sitio.nombre }) : t('vallas.plano.sitio.sin-nombre')}
      </h4>
      <div className="flex flex-wrap items-start gap-x-8 gap-y-3">
        {/* Scroll PROPIO: si la pared no cabe en un teléfono, se desliza el
            dibujo y no la página. */}
        <div className="max-w-full overflow-x-auto pb-1">
          <div className="space-y-3">
            {sitio.filas.map((f) => (
              <div key={f.cara ?? 'sin-cara'}>
                {rotularCaras && f.cara != null && <div className="mb-1 text-[11px] text-muted">{t('vallas.lista.cara', { n: f.cara })}</div>}
                <Pared
                  fila={f}
                  publico={publico}
                  codigos={codigos.porCuadro}
                  elegido={elegido}
                  elegir={(id) => setElegido((x) => (x === id ? null : id))}
                  acciones={acciones}
                />
              </div>
            ))}
          </div>
        </div>
        <ul className="list-none space-y-1 pl-0 text-[12px] text-ink">
          {publico ? (
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className={cn('inline-block h-3.5 w-3.5 border', COLOR.tuya)} />
              {t('vallas.plano.tuya')}
            </li>
          ) : (
            codigos.leyenda.map((l) => (
              <li key={l.marca} className="demo-num">
                {t('vallas.plano.codigo', { codigos: l.codigos.join(', '), marca: l.marca })}
              </li>
            ))
          )}
          {grupos.map(({ g, numeros }) => (
            <li key={g.id} className="text-accent-hover">
              <span className="demo-num">{t('vallas.plano.grupo', { numero: g.numero, modo: t(`vallas.modo.${g.modo}` as ClaveTexto) })}</span>
              {' · '}
              <span className="demo-num">{numeros.join(', ')}</span>
              {g.cruzaSitio && ` · ${t('vallas.plano.grupo.cruza')}`}
            </li>
          ))}
        </ul>
      </div>
      {sel && <DetalleCuadro c={sel.cuadro} fila={sel.fila} publico={publico} codigo={codigos.porCuadro.get(sel.cuadro.id)} acciones={acciones} />}
    </div>
  )
}

/** Lado de un cuadro en píxeles, y el margen para los números de afuera. */
const CELDA = 44
const MARGEN = 22
const LATERAL = 56

const COLOR = {
  libre: 'border-ink bg-surface',
  ocupada: 'border-ink bg-warning-soft',
  tuya: 'border-ink bg-accent-soft',
}

function buscarCuadro(sitio: SitioPlano, id: string): { cuadro: CuadroPlano; fila: FilaPlano } | null {
  for (const f of sitio.filas)
    for (const b of f.bloques)
      for (const c of b.cuadros) if (c.id === id) return { cuadro: c, fila: f }
  return null
}

function estadoTexto(t: ReturnType<typeof useIdioma>['t'], c: CuadroPlano, publico: boolean) {
  if (publico) return t('vallas.plano.tuya')
  // VALLAS-DIGITALES (17/12) · en una digital se dice cuántos spots lleva.
  if (c.spots) {
    const n = t('vallas.plano.spots', { usados: c.spots.usados, total: c.spots.total })
    return c.ocupantes.length ? `${n} · ${c.ocupantes.map((o) => o.etiqueta).join(', ')}` : n
  }
  return c.estado === 'libre' ? t('vallas.plano.libre') : t('vallas.plano.ocupada', { quien: c.ocupantes.map((o) => o.etiqueta).join(', ') })
}

/** Una cara: la pared trazada en la rejilla (`trazarFila`). */
function Pared({
  fila,
  publico,
  codigos,
  elegido,
  elegir,
  acciones,
}: {
  fila: FilaPlano
  publico: boolean
  codigos: Map<string, string>
  elegido: string | null
  elegir: (id: string) => void
  acciones?: AccionesPlano
}) {
  const { t } = useIdioma()
  const medida = useMedida()
  const traza = useMemo(() => trazarFila(fila), [fila])
  const paso = CELDA - 1 // los bordes se enciman, como en una hoja de cálculo
  // Los números de un tramo vertical van al lado: ahí hace falta más margen.
  const izq = traza.celdas.some((c) => c.lado === 'izquierda') ? LATERAL : MARGEN
  const der = traza.celdas.some((c) => c.lado === 'derecha') ? LATERAL : MARGEN
  const x = (col: number) => izq + col * paso
  const y = (ren: number) => MARGEN + ren * paso

  // Los grupos: un marco por cada tramo recto de sus cuadros.
  const grupoDe = new Map<string, NonNullable<BloquePlano['grupo']>>()
  for (const b of fila.bloques) if (b.grupo) for (const c of b.cuadros) grupoDe.set(c.id, b.grupo)
  const marcos: { id: string; etiqueta: string; c0: number; r0: number; c1: number; r1: number }[] = []
  let previo: CeldaTrazada | null = null
  for (const celda of traza.celdas) {
    const g = grupoDe.get(celda.cuadro.id)
    const ultimo = marcos[marcos.length - 1]
    const sigue = !!g && !!previo && grupoDe.get(previo.cuadro.id)?.id === g.id && previo.rumbo === celda.rumbo && ultimo?.id === g.id
    if (g && sigue) {
      ultimo.c0 = Math.min(ultimo.c0, celda.col)
      ultimo.c1 = Math.max(ultimo.c1, celda.col)
      ultimo.r0 = Math.min(ultimo.r0, celda.fila)
      ultimo.r1 = Math.max(ultimo.r1, celda.fila)
    } else if (g) {
      const etiqueta = t('vallas.plano.grupo', { numero: g.numero, modo: t(`vallas.modo.${g.modo}` as ClaveTexto) })
      marcos.push({ id: g.id, etiqueta, c0: celda.col, r0: celda.fila, c1: celda.col, r1: celda.fila })
    }
    previo = celda
  }

  return (
    <div className="relative" style={{ width: x(traza.columnas - 1) + CELDA + der, height: y(traza.renglones - 1) + CELDA + MARGEN }}>
      {traza.celdas.map(({ cuadro: c, col, fila: ren, lado }) => {
        // SILENCIO (boceto del dueño, 26/11): el cuadro negro. Ocupa su lugar
        // en la pared pero no es valla: sin número, sin tocarse, sin estado.
        if (c.silencio)
          return (
            <div
              key={c.id}
              role="img"
              data-silencio=""
              aria-label={t('vallas.plano.silencio')}
              title={t('vallas.plano.silencio')}
              className="absolute border border-ink bg-ink"
              style={{ left: x(col), top: y(ren), width: CELDA, height: CELDA }}
            />
          )
        const codigo = codigos.get(c.id)
        const estado = estadoTexto(t, c, publico)
        const etiqueta =
          t('vallas.plano.cuadro', { numero: c.numero, medida: medida(c.ancho, c.alto), estado }) +
          (c.dobla ? `, ${t(`vallas.plano.esquina.${c.dobla}` as ClaveTexto)}` : '')
        const color = publico ? COLOR.tuya : c.estado === 'libre' ? COLOR.libre : COLOR.ocupada
        const rotulo: CSSProperties =
          lado === 'abajo'
            ? { left: x(col), top: y(ren) + CELDA, width: CELDA, textAlign: 'center' }
            : lado === 'arriba'
              ? { left: x(col), top: y(ren) - MARGEN + 2, width: CELDA, textAlign: 'center' }
              : lado === 'derecha'
                ? { left: x(col) + CELDA + 4, top: y(ren), height: CELDA, display: 'flex', alignItems: 'center' }
                : { left: x(col) - LATERAL, top: y(ren), height: CELDA, width: LATERAL - 4, display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }
        return (
          <Fragment key={c.id}>
            <button
              type="button"
              data-cuadro={c.numero}
              aria-label={etiqueta}
              aria-pressed={elegido === c.id}
              title={`${c.numero} · ${medida(c.ancho, c.alto)} · ${estado}`}
              onClick={() => elegir(c.id)}
              onKeyDown={(e) => {
                if (!acciones || acciones.ocupado || publico) return
                const dir: Direccion | null = e.key === 'ArrowLeft' ? 'izquierda' : e.key === 'ArrowRight' ? 'derecha' : null
                if (dir && ordenTrasMover(fila, c.id, dir)) {
                  e.preventDefault()
                  acciones.mover(fila, c.id, dir)
                }
              }}
              className={cn(
                'absolute flex items-center justify-center border text-[11px] font-semibold text-ink focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                color,
                elegido === c.id && 'z-10 ring-2 ring-accent',
              )}
              style={{ left: x(col), top: y(ren), width: CELDA, height: CELDA }}
            >
              {!publico && codigo && <span className="demo-num truncate px-0.5">{codigo}</span>}
            </button>
            <span aria-hidden="true" className="demo-num absolute whitespace-nowrap text-[11px] text-ink" style={rotulo}>
              {c.numero}
            </span>
          </Fragment>
        )
      })}
      {marcos.map((m, i) => (
        <div
          key={`${m.id}-${i}`}
          role="group"
          aria-label={m.etiqueta}
          title={m.etiqueta}
          className="pointer-events-none absolute rounded-sm border-2 border-accent"
          style={{ left: x(m.c0) - 3, top: y(m.r0) - 3, width: (m.c1 - m.c0) * paso + CELDA + 6, height: (m.r1 - m.r0) * paso + CELDA + 6 }}
        />
      ))}
    </div>
  )
}

/** Lo que se ve al tocar un cuadro: medida, estado y, con acciones, editar y mover. */
function DetalleCuadro({
  c,
  fila,
  publico,
  codigo,
  acciones,
}: {
  c: CuadroPlano
  fila: FilaPlano
  publico: boolean
  codigo?: string
  acciones?: AccionesPlano
}) {
  const { t } = useIdioma()
  const medida = useMedida()
  const flecha =
    'inline-flex h-[44px] w-[44px] items-center justify-center rounded border fino:h-7 fino:w-7 border-border bg-surface text-muted hover:text-ink disabled:opacity-40 disabled:hover:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
  const puede = (dir: Direccion) => !!acciones && !acciones.ocupado && ordenTrasMover(fila, c.id, dir) !== null
  return (
    <div role="status" className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-2 text-[12px] text-ink">
      {/* Un solo renglon de texto que parte en los espacios: el «·» va pegado
          (espacio duro) a lo de antes, asi ningun renglon empieza con «·»
          en el celular, que es lo que pasaba con cada dato como hijo del flex. */}
      <span className="min-w-0">
        <span className="demo-num font-medium">{c.numero}</span>
        {codigo && <span className="demo-num text-muted">{'\u00a0'}({codigo})</span>}
        <span className="demo-num text-muted">{'\u00a0'}· {medida(c.ancho, c.alto)}</span>
        <span>{'\u00a0'}· {estadoTexto(t, c, publico)}</span>
      </span>
      {acciones && !publico && (
        <span className="ml-auto flex items-center gap-1">
          <button type="button" className={flecha} disabled={!puede('izquierda')} onClick={() => acciones.mover(fila, c.id, 'izquierda')} aria-label={t('vallas.plano.mover.izquierda', { numero: c.numero })}>
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button type="button" className={flecha} disabled={!puede('derecha')} onClick={() => acciones.mover(fila, c.id, 'derecha')} aria-label={t('vallas.plano.mover.derecha', { numero: c.numero })}>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => acciones.editar(c.id)}
            aria-label={t('vallas.plano.editar.cuadro', { numero: c.numero })}
            className="min-h-[44px] rounded border border-border-strong bg-surface px-3 py-1 text-[12px] text-ink hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent fino:min-h-0 fino:px-2.5"
          >
            {t('vallas.plano.editar')}
          </button>
        </span>
      )}
    </div>
  )
}

/**
 * «Así se ven tus vallas» (dueño, 20/11) · la tarjeta de la LIGA DEL CLIENTE
 * (`/p/[id]`). La página solo la monta con más de una valla
 * (`mostrarPlanoEnLiga`). El mismo dibujo, en modo público: cada cuadro dice
 * «Tu valla», sin fechas, sin leyenda de libre/ocupada y SIN pedir nada al
 * servidor — ni la ocupación ni los sitios, que exigen sesión y son de la
 * organización. Todo llega ya en la respuesta pública de la liga.
 */
export function PlanoVallasCliente({ plano }: { plano: PlanoVallasLiga }) {
  const { t } = useIdioma()
  const sitios = useMemo(() => planoDesdeLiga(plano), [plano])
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('vallas.publico.titulo')}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-3 text-[12px] text-muted">{t('vallas.publico.detalle')}</p>
        <div className="space-y-4">
          {sitios.map((s) => (
            <PlanoDeSitio key={s.sitioId} sitio={s} publico />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
