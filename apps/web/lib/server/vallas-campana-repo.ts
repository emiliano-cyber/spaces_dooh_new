import 'server-only'
import { q, withTenantTx } from './db'
import { tenantActual } from './tenant'

// ============================================================================
//  QUÉ IMAGEN VA EN CADA VALLA DE UNA CAMPAÑA (dueño, 26/11) · fase 3 de la
//  venta por valla.
// ----------------------------------------------------------------------------
//  «Si se compra el sitio completo, poner qué imágenes van en cada sitio»: la
//  reserva de un sitio de vallas lleva sus vallas en `reserva_vallas`
//  (`20261126_vallas_venta_por_valla.sql`) y cada una su `creatividad_id`. Las
//  filas las escribe la generación de la campaña (`campanas-repo.ts`); aquí
//  solo se LEEN y se les pone imagen.
//
//  Un grupo de UNA SOLA IMAGEN lleva el MISMO creativo en todas sus vallas: el
//  servidor lo extiende al grupo entero, la pantalla no tiene que acordarse.
//
//  La organización la cuida la RLS de las dos tablas y el `tenant_id = $n` de
//  cada consulta; el creativo, además, tiene que ser de ESTA campaña (la FK de
//  `creatividad_id` es simple a propósito, ver la migración).
// ============================================================================

export type VallaDeReserva = {
  vallaId: string
  numero: string
  posicion: number | null
  grupoId: string | null
  grupoNumero: string | null
  grupoModo: 'una_imagen' | 'separadas' | null
  creatividadId: string | null
}
export type ReservaConVallas = { reservaId: string; sitioId: string; sitioNombre: string; vallas: VallaDeReserva[] }
export type CreativoAsignable = { id: string; nombre: string; estatus: string }
export type VallasDeCampana = { reservas: ReservaConVallas[]; creativos: CreativoAsignable[] }

export class VallasCampanaError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message)
  }
}
export const RESERVA_AJENA = 'Esa reserva no es de esta campaña'
export const VALLA_NO_RESERVADA = 'Esa valla no está en la reserva'
export const CREATIVO_AJENO = 'Ese creativo no es de esta campaña o ya no se puede usar'

const comparaNumero = (a: string, b: string) => a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' })

export async function vallasDeCampana(campanaId: string): Promise<VallasDeCampana> {
  const t = await tenantActual()
  const [filas, creativos] = await Promise.all([
    q<any>(
      `select r.id as reserva_id, r.sitio_id, s.nombre as sitio_nombre,
              v.id as valla_id, v.numero, v.posicion, rv.creatividad_id,
              g.id as grupo_id, g.numero as grupo_numero, g.modo as grupo_modo
         from reservas r
         join reserva_vallas rv on rv.reserva_id = r.id and rv.tenant_id = r.tenant_id
         join vallas v on v.id = rv.valla_id and v.tenant_id = r.tenant_id
         join sitios s on s.id = r.sitio_id and s.tenant_id = r.tenant_id
         left join vallas_grupos g on g.id = v.grupo_id and g.tenant_id = r.tenant_id
        where r.campana_id = $1 and r.tenant_id = $2`,
      [campanaId, t],
    ),
    q<any>(
      `select id, nombre, estatus_validacion from creatividades
        where campana_id = $1 and tenant_id = $2 and retirado_en is null and estatus_validacion <> 'RECHAZADA'
        order by creado_en asc`,
      [campanaId, t],
    ),
  ])
  const porReserva = new Map<string, ReservaConVallas>()
  for (const f of filas) {
    const r: ReservaConVallas = porReserva.get(f.reserva_id) ?? { reservaId: f.reserva_id, sitioId: f.sitio_id, sitioNombre: f.sitio_nombre, vallas: [] }
    r.vallas.push({
      vallaId: f.valla_id,
      numero: f.numero,
      posicion: f.posicion ?? null,
      grupoId: f.grupo_id ?? null,
      grupoNumero: f.grupo_numero ?? null,
      grupoModo: f.grupo_modo ?? null,
      creatividadId: f.creatividad_id ?? null,
    })
    porReserva.set(f.reserva_id, r)
  }
  const reservas = [...porReserva.values()]
    .map((r) => ({ ...r, vallas: r.vallas.sort((a, b) => comparaNumero(a.numero, b.numero)) }))
    .sort((a, b) => a.sitioNombre.localeCompare(b.sitioNombre, 'es'))
  return {
    reservas,
    creativos: creativos.map((c) => ({ id: c.id, nombre: c.nombre, estatus: c.estatus_validacion })),
  }
}

/**
 * Pone (o quita, con `null`) la imagen de una valla de una reserva de ESTA
 * campaña. Si la valla es de un grupo de una sola imagen, la pone en todo el
 * grupo dentro de esa reserva. Todo en una transacción.
 */
export async function asignarImagenValla(
  campanaId: string,
  a: { reservaId: string; vallaId: string; creatividadId: string | null },
): Promise<void> {
  const t = await tenantActual()
  await withTenantTx(async (c) => {
    const r = await c.query('select 1 from reservas where id = $1 and campana_id = $2 and tenant_id = $3', [a.reservaId, campanaId, t])
    if (!r.rowCount) throw new VallasCampanaError(RESERVA_AJENA, 404)
    const v = await c.query(
      `select v.grupo_id, g.modo from reserva_vallas rv
         join vallas v on v.id = rv.valla_id and v.tenant_id = rv.tenant_id
         left join vallas_grupos g on g.id = v.grupo_id and g.tenant_id = rv.tenant_id
        where rv.reserva_id = $1 and rv.valla_id = $2 and rv.tenant_id = $3`,
      [a.reservaId, a.vallaId, t],
    )
    if (!v.rowCount) throw new VallasCampanaError(VALLA_NO_RESERVADA, 404)
    if (a.creatividadId) {
      const cr = await c.query(
        `select 1 from creatividades
          where id = $1 and campana_id = $2 and tenant_id = $3 and retirado_en is null and estatus_validacion <> 'RECHAZADA'`,
        [a.creatividadId, campanaId, t],
      )
      if (!cr.rowCount) throw new VallasCampanaError(CREATIVO_AJENO, 400)
    }
    const { grupo_id: grupoId, modo } = v.rows[0]
    if (grupoId && modo === 'una_imagen') {
      await c.query(
        `update reserva_vallas rv set creatividad_id = $4
           from vallas v
          where rv.reserva_id = $1 and rv.tenant_id = $2 and v.id = rv.valla_id and v.tenant_id = rv.tenant_id and v.grupo_id = $3`,
        [a.reservaId, t, grupoId, a.creatividadId],
      )
    } else {
      await c.query('update reserva_vallas set creatividad_id = $4 where reserva_id = $1 and valla_id = $2 and tenant_id = $3', [
        a.reservaId,
        a.vallaId,
        t,
        a.creatividadId,
      ])
    }
  })
}
