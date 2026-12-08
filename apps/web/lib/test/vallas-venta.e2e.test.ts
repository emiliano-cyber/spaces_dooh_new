import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { recrearEsquema, cerrarPool, poolTest, poolApp } from './db-e2e'
import { sembrarTenant, asegurarPermisos, PASSWORD_DEMO } from './semillas-e2e'
import { arrancarServidor, pararServidor, Cliente } from './servidor-e2e'

// ============================================================================
//  VALLAS · SILENCIO, TARIFAS Y VENTA POR VALLA (dueño, 26/11) · fase 1,
//  contra Postgres y Next reales.
// ----------------------------------------------------------------------------
//  Migraciones `20261126_vallas_silencio.sql` y
//  `20261126_vallas_venta_por_valla.sql`.
//
//   1. Las migraciones están aplicadas: columnas, las dos tablas hijas con RLS
//      forzada, y las llaves (id, tenant_id).
//   2. Silencio y tarifa por la API; un silencio no lleva tarifa.
//   3. La tarifa es DINERO: con el candado encendido, cambiarla pide
//      desbloquear y editar la medida no.
//   4. Un grupo vive en UN sitio y no lleva silencios (dueño, 26/11).
//   5. Una valla ya vendida no se borra (409, no 500).
//   6. Aislamiento: la otra organización no ve ni cambia la tarifa; con el rol
//      de la app y sin tenant, cero filas en las tablas nuevas.
// ============================================================================

let org: Awaited<ReturnType<typeof sembrarTenant>>
let otra: Awaited<ReturnType<typeof sembrarTenant>>
let dueno: Cliente
let duenoOtra: Cliente
let sitio2: string

beforeAll(async () => {
  await recrearEsquema()
  await asegurarPermisos()
  org = await sembrarTenant('venta-org')
  otra = await sembrarTenant('venta-otra')
  // Un segundo sitio de la misma organización, para el grupo que cruza.
  const s = await poolTest().query(
    `insert into sitios (nombre, clave_interna, codigo_proveedor, tipo_medio, estatus_comercial, alcaldia, ciudad,
                         total_spots, tarifa_publicada, tarifa_mensual, predio_id, tenant_id, exhibicion)
     select 'Segundo sitio', clave_interna || '-2', codigo_proveedor || '-2', tipo_medio, estatus_comercial, alcaldia, ciudad,
            total_spots, tarifa_publicada, tarifa_mensual, predio_id, tenant_id, exhibicion
       from sitios where id = $1
     returning id`,
    [org.sitioId],
  )
  sitio2 = s.rows[0].id
  // Desde el 08/12 las vallas vienen ENCENDIDAS por omisión: para probar el
  // rechazo con la función apagada hay que apagarla a propósito, con `0`.
  process.env.VALLAS = '0'
  await arrancarServidor()
  dueno = new Cliente()
  await dueno.entrar(org.usuarioEmail, PASSWORD_DEMO)
  duenoOtra = new Cliente()
  await duenoOtra.entrar(otra.usuarioEmail, PASSWORD_DEMO)
}, 120_000)

afterAll(async () => {
  await pararServidor()
  delete process.env.VALLAS
  await cerrarPool()
})

beforeEach(async () => {
  await poolTest().query('delete from propuesta_item_vallas')
  await poolTest().query('delete from vallas')
  await poolTest().query('delete from vallas_grupos')
  await poolTest().query('update tenants set exigir_reautenticacion = false')
})

const alta = (c: Cliente, cuerpo: Record<string, unknown>) => c.pedir('/api/vallas/', { cuerpo })
const editar = (c: Cliente, id: string, cuerpo: Record<string, unknown>) =>
  c.pedir(`/api/vallas/${id}/`, { metodo: 'PATCH', cuerpo })
const valla = (numero: string, extra: Record<string, unknown> = {}) => ({ sitioId: org.sitioId, numero, ancho: 3, alto: 3, ...extra })

describe('las migraciones del 26/11', () => {
  it('columnas, tablas hijas con RLS forzada y llaves (id, tenant_id)', async () => {
    const cols = await poolTest().query(
      `select table_name, column_name from information_schema.columns
        where (table_name, column_name) in (('vallas','silencio'),('vallas','tarifa_mensual'),('vallas_grupos','tarifa_mensual'))
        order by 1, 2`,
    )
    expect(cols.rows.length).toBe(3)
    const rls = await poolTest().query(
      `select relname from pg_class where relname in ('propuesta_item_vallas','reserva_vallas') and relrowsecurity and relforcerowsecurity order by 1`,
    )
    expect(rls.rows.map((r) => r.relname)).toEqual(['propuesta_item_vallas', 'reserva_vallas'])
    const llaves = await poolTest().query(
      `select count(*)::int n from pg_constraint where conname in ('vallas_id_tenant_uq','propuesta_items_id_tenant_uq','reservas_id_tenant_uq')`,
    )
    expect(llaves.rows[0].n).toBe(3)
  })
})

describe('silencio y tarifa por la API', () => {
  it('nace con tarifa, se cambia, sobrevive a editar la medida; un silencio no lleva tarifa', async () => {
    const a = await alta(dueno, valla('T-1', { tarifaMensual: 12500.5 }))
    expect(a.status).toBe(201)
    expect(a.datos.tarifaMensual).toBe(12500.5)
    expect((await editar(dueno, a.datos.id, { ancho: 4 })).datos.tarifaMensual).toBe(12500.5)
    expect((await editar(dueno, a.datos.id, { tarifaMensual: 0 })).datos.tarifaMensual).toBe(0)

    const s = await alta(dueno, valla('T-2', { silencio: true, tarifaMensual: 999 }))
    expect(s.status).toBe(201)
    expect(s.datos.silencio).toBe(true)
    expect(s.datos.tarifaMensual).toBeNull()
  })

  it('NEGATIVO · tarifa negativa es 400 y no escribe', async () => {
    const r = await alta(dueno, valla('T-3', { tarifaMensual: -5 }))
    expect(r.status).toBe(400)
    expect((await poolTest().query(`select count(*)::int n from vallas`)).rows[0].n).toBe(0)
  })
})

describe('el candado de dinero', () => {
  it('encendido: la tarifa pide desbloquear y la medida no', async () => {
    const a = await alta(dueno, valla('C-1', { tarifaMensual: 1000 }))
    await poolTest().query('update tenants set exigir_reautenticacion = true where id = $1', [org.id])

    const tarifa = await editar(dueno, a.datos.id, { tarifaMensual: 2000 })
    expect(tarifa.status).toBe(403)
    expect(tarifa.datos.requiereDesbloqueo).toBe(true)
    const r = await poolTest().query('select tarifa_mensual from vallas where id = $1', [a.datos.id])
    expect(Number(r.rows[0].tarifa_mensual)).toBe(1000)

    expect((await editar(dueno, a.datos.id, { ancho: 5 })).status).toBe(200)

    const nueva = await alta(dueno, valla('C-2', { tarifaMensual: 10 }))
    expect(nueva.status).toBe(403)
    const grupo = await dueno.pedir('/api/vallas/grupos/', { cuerpo: { numero: 'G-C', modo: 'una_imagen', tarifaMensual: 5 } })
    expect(grupo.status).toBe(403)
  })
})

describe('un grupo vive en un solo sitio (dueño, 26/11)', () => {
  it('NEGATIVO · vallas de dos sitios es 400 y el grupo no nace', async () => {
    const a = await alta(dueno, valla('G-1'))
    const b = await alta(dueno, { ...valla('G-2'), sitioId: sitio2 })
    const g = await dueno.pedir('/api/vallas/grupos/', { cuerpo: { numero: 'G-X', modo: 'una_imagen', vallaIds: [a.datos.id, b.datos.id] } })
    expect(g.status).toBe(400)
    expect((await poolTest().query(`select count(*)::int n from vallas_grupos`)).rows[0].n).toBe(0)
  })

  it('NEGATIVO · un silencio no entra en un grupo', async () => {
    const a = await alta(dueno, valla('G-3'))
    const s = await alta(dueno, valla('G-4', { silencio: true }))
    const g = await dueno.pedir('/api/vallas/grupos/', { cuerpo: { numero: 'G-Y', modo: 'separadas', vallaIds: [a.datos.id, s.datos.id] } })
    expect(g.status).toBe(400)
  })

  it('NEGATIVO · mover a otro sitio una valla que está en un grupo es 400', async () => {
    const a = await alta(dueno, valla('G-5'))
    const b = await alta(dueno, valla('G-6'))
    const g = await dueno.pedir('/api/vallas/grupos/', {
      cuerpo: { numero: 'G-Z', modo: 'una_imagen', vallaIds: [a.datos.id, b.datos.id], tarifaMensual: 30000 },
    })
    expect(g.status).toBe(201)
    expect(g.datos.tarifaMensual).toBe(30000)
    expect((await editar(dueno, a.datos.id, { sitioId: sitio2 })).status).toBe(400)
  })
})

describe('una valla vendida no se borra', () => {
  it('409 que lo dice, y la valla sigue ahí', async () => {
    const a = await alta(dueno, valla('V-1'))
    const p = await poolTest().query(
      `insert into propuestas (folio, nombre, tenant_id, token_publico) values ('P-VENTA', 'Venta por valla', $1, 'token-venta-por-valla-e2e') returning id`,
      [org.id],
    )
    const it = await poolTest().query(
      `insert into propuesta_items (propuesta_id, sitio_id, fecha_inicio, fecha_fin, precio, tenant_id)
       values ($1, $2, '2026-12-01', '2026-12-31', 1000, $3) returning id`,
      [p.rows[0].id, org.sitioId, org.id],
    )
    await poolTest().query(`insert into propuesta_item_vallas (tenant_id, propuesta_item_id, valla_id) values ($1, $2, $3)`, [
      org.id,
      it.rows[0].id,
      a.datos.id,
    ])
    const r = await dueno.pedir(`/api/vallas/${a.datos.id}/`, { metodo: 'DELETE' })
    expect(r.status).toBe(409)
    expect((await poolTest().query('select count(*)::int n from vallas where id = $1', [a.datos.id])).rows[0].n).toBe(1)
    await poolTest().query('delete from propuestas where id = $1', [p.rows[0].id])
  })
})

describe('aislamiento', () => {
  it('la otra organización no cambia la tarifa (404) ni la ve; sin tenant, cero filas', async () => {
    const a = await alta(dueno, valla('A-1', { tarifaMensual: 777 }))
    expect((await editar(duenoOtra, a.datos.id, { tarifaMensual: 1 })).status).toBe(404)
    expect((await duenoOtra.pedir('/api/vallas/')).datos.vallas).toEqual([])
    const r = await poolTest().query('select tarifa_mensual from vallas where id = $1', [a.datos.id])
    expect(Number(r.rows[0].tarifa_mensual)).toBe(777)

    await poolTest().query(`insert into reserva_vallas (tenant_id, reserva_id, valla_id)
      select $1, r.id, $2 from reservas r where r.tenant_id = $1 limit 1`, [org.id, a.datos.id])
    const cli = await poolApp().connect()
    try {
      for (const t of ['vallas', 'propuesta_item_vallas', 'reserva_vallas']) {
        const n = await cli.query(`select count(*)::int n from ${t}`)
        expect(n.rows[0].n).toBe(0)
      }
    } finally {
      cli.release()
    }
    await poolTest().query('delete from reserva_vallas')
  })
})

describe('con la función apagada (VALLAS=0)', () => {
  it('NEGATIVO · una propuesta que vende por valla es 400 y no nace', async () => {
    const a = await alta(dueno, valla('F-1', { tarifaMensual: 1000 }))
    const r = await dueno.pedir('/api/propuestas/', {
      cuerpo: {
        nombre: 'Apagada',
        fechaInicio: '2027-01-01',
        fechaFin: '2027-01-31',
        items: [{ sitioId: org.sitioId, unidad: 'mensual', tarifaUnitaria: 1000, vallaIds: [a.datos.id] }],
      },
    })
    expect(r.status).toBe(400)
    expect(r.datos.error).toMatch(/no está encendida/)
    expect((await poolTest().query("select count(*)::int n from propuestas where nombre = 'Apagada'")).rows[0].n).toBe(0)
  })
})
