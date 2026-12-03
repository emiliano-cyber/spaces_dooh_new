import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import bcrypt from 'bcryptjs'
import { recrearEsquema, cerrarPool, poolTest, poolApp } from './db-e2e'
import { sembrarTenant, asegurarPermisos, PASSWORD_DEMO } from './semillas-e2e'
import { arrancarServidor, pararServidor, Cliente } from './servidor-e2e'

// ============================================================================
//  BONIFICACIÓN (dueño, 26/11) · una propuesta que bonifica a una campaña
//  pagada, contra Postgres y Next reales.
// ----------------------------------------------------------------------------
//   1. Se crea ligada a una campaña pagada DEL MISMO CLIENTE; la liga viaja en
//      el estado. Puede llevar precio.
//   2. NEGATIVOS de la liga: otro cliente (409), campaña de otra organización
//      (404), cancelada (409), una campaña que nació de otra bonificación (409),
//      y sin cliente (409). En ninguno nace la propuesta.
//   3. Solo el Dueño o un Admin la aprueban: el vendedor la propone, pero
//      aprobarla es 403 y no cambia nada; el Dueño sí, y genera su campaña.
//   4. El cliente no la puede aceptar por la liga pública (409).
//   5. No cuenta como venta: fuera de aprobadas del resumen y del conteo
//      diario; va aparte en `bonificaciones`.
//   6. Borrar la campaña pagada que tiene bonificaciones colgando se impide.
//   7. Aislamiento: sin tenant, cero filas.
//   8. El reporte por vendedor no se la cuenta a nadie: va a su propia fila.
// ============================================================================

let org: Awaited<ReturnType<typeof sembrarTenant>>
let otra: Awaited<ReturnType<typeof sembrarTenant>>
let dueno: Cliente
let vendedor: Cliente
let pagada: string
let otroCliente: string

const campana = async (t: typeof org, clienteId: string, nombre: string, estado = 'CONFIRMADA') =>
  (
    await poolTest().query(
      `insert into campanas (nombre, cliente_id, tipo_campana, fecha_inicio, fecha_fin, estado_comercial, tenant_id)
       values ($1, $2, 'OOH', '2027-01-01', '2027-01-31', $3::est_comercial_campana, $4) returning id`,
      [nombre, clienteId, estado, t.id],
    )
  ).rows[0].id as string

beforeAll(async () => {
  await recrearEsquema()
  await asegurarPermisos()
  await poolTest().query(
    `insert into rol_permisos (rol, modulo, accion) values ('VENDEDOR','comercial','ver'),('VENDEDOR','comercial','crear')
     on conflict do nothing`,
  )
  org = await sembrarTenant('bonif')
  otra = await sembrarTenant('bonif-otra')
  pagada = await campana(org, org.clienteId, 'Pagada')
  otroCliente = (await poolTest().query(`insert into clientes (nombre, tenant_id) values ('Otro cliente', $1) returning id`, [org.id])).rows[0].id
  await poolTest().query(
    `insert into usuarios (nombre, email, rol, password_hash, activo, tenant_id)
     values ('Vendedor', 'vendedor@bonif.test', 'VENDEDOR'::rol_demo, $1, true, $2)`,
    [await bcrypt.hash(PASSWORD_DEMO, 4), org.id],
  )
  await arrancarServidor()
  dueno = new Cliente()
  await dueno.entrar(org.usuarioEmail, PASSWORD_DEMO)
  vendedor = new Cliente()
  await vendedor.entrar('vendedor@bonif.test', PASSWORD_DEMO)
}, 120_000)

afterAll(async () => {
  await pararServidor()
  await cerrarPool()
})

beforeEach(async () => {
  await poolTest().query(
    `delete from campanas where tenant_id = $1 and propuesta_id in (select id from propuestas where tenant_id = $1)`,
    [org.id],
  )
  await poolTest().query('delete from propuestas where tenant_id = $1', [org.id])
})

const tarifa = async () => Number((await poolTest().query('select tarifa_mensual from sitios where id = $1', [org.sitioId])).rows[0].tarifa_mensual)
const crear = async (c: Cliente, extra: Record<string, unknown>, nombre = 'Bonificación') =>
  c.pedir('/api/propuestas/', {
    cuerpo: {
      nombre,
      clienteId: org.clienteId,
      fechaInicio: '2027-02-01',
      fechaFin: '2027-02-28',
      items: [{ sitioId: org.sitioId, unidad: 'mensual', tarifaUnitaria: await tarifa() }],
      ...extra,
    },
  })
const cuantas = async () => (await poolTest().query('select count(*)::int n from propuestas where tenant_id = $1', [org.id])).rows[0].n

describe('crear una bonificación', () => {
  it('ligada a una campaña pagada del mismo cliente; la liga viaja en el estado', async () => {
    const r = await crear(dueno, { bonificaCampanaId: pagada })
    expect(r.status, JSON.stringify(r.datos)).toBe(201)
    expect(r.datos.bonificaCampanaId).toBe(pagada)
    const estado = await dueno.pedir('/api/estado/')
    expect(estado.datos.propuestas.find((p: any) => p.id === r.datos.id).bonificaCampanaId).toBe(pagada)
  })

  it('NEGATIVO · otro cliente, otra organización, cancelada, de otra bonificación, sin cliente: no nace', async () => {
    const ajena = await campana(otra, otra.clienteId, 'Ajena')
    const cancelada = await campana(org, org.clienteId, 'Cancelada', 'CANCELADA')
    expect((await crear(dueno, { bonificaCampanaId: pagada, clienteId: otroCliente })).status).toBe(409)
    expect((await crear(dueno, { bonificaCampanaId: ajena })).status).toBe(404)
    expect((await crear(dueno, { bonificaCampanaId: cancelada })).status).toBe(409)
    expect((await crear(dueno, { bonificaCampanaId: pagada, clienteId: null })).status).toBe(409)
    // Una campaña que nació de una bonificación no se vuelve a bonificar.
    const b = await crear(dueno, { bonificaCampanaId: pagada })
    await dueno.pedir(`/api/propuestas/${b.datos.id}/`, { metodo: 'PATCH', cuerpo: { estatus: 'APROBADA' } })
    const deBonif = (await poolTest().query('select id from campanas where propuesta_id = $1', [b.datos.id])).rows[0].id
    const r = await crear(dueno, { bonificaCampanaId: deBonif })
    expect(r.status).toBe(409)
    expect(r.datos.error).toBe('Una bonificación se liga a una campaña pagada, no a otra bonificación')
    expect(await cuantas()).toBe(1)
  })
})

describe('quién la aprueba', () => {
  it('NEGATIVO · el vendedor la propone, pero aprobarla es 403 y no cambia nada; el Dueño sí', async () => {
    const r = await crear(vendedor, { bonificaCampanaId: pagada })
    expect(r.status, JSON.stringify(r.datos)).toBe(201)
    const v = await vendedor.pedir(`/api/propuestas/${r.datos.id}/`, { metodo: 'PATCH', cuerpo: { estatus: 'APROBADA' } })
    expect(v.status).toBe(403)
    expect(v.datos.error).toBe('Solo el Dueño o un Administrador aprueban una bonificación')
    expect((await poolTest().query('select estatus::text e from propuestas where id = $1', [r.datos.id])).rows[0].e).toBe('BORRADOR')

    const d = await dueno.pedir(`/api/propuestas/${r.datos.id}/`, { metodo: 'PATCH', cuerpo: { estatus: 'APROBADA' } })
    expect(d.status, JSON.stringify(d.datos)).toBe(200)
    expect(d.datos.campanaGenerada?.id).toBeTruthy()
  })

  it('una venta normal la sigue aprobando el vendedor (no cambia nada para las ventas)', async () => {
    const r = await crear(vendedor, {}, 'Venta')
    const v = await vendedor.pedir(`/api/propuestas/${r.datos.id}/`, { metodo: 'PATCH', cuerpo: { estatus: 'APROBADA' } })
    expect(v.status, JSON.stringify(v.datos)).toBe(200)
  })

  it('NEGATIVO · el cliente no la acepta por la liga pública (409) y sigue enviada', async () => {
    const r = await crear(dueno, { bonificaCampanaId: pagada })
    expect((await dueno.pedir(`/api/propuestas/${r.datos.id}/`, { metodo: 'PATCH', cuerpo: { estatus: 'ENVIADA' } })).status).toBe(200)
    const token = (await poolTest().query('select token_publico from propuestas where id = $1', [r.datos.id])).rows[0].token_publico
    const a = await new Cliente().pedir(`/api/propuestas/publica/${token}/`, { cuerpo: { nombre: 'Clara' } })
    expect(a.status).toBe(409)
    expect((await poolTest().query('select estatus::text e from propuestas where id = $1', [r.datos.id])).rows[0].e).toBe('ENVIADA')
  })
})

describe('no cuenta como venta', () => {
  it('el resumen la deja fuera de aprobadas y la cuenta aparte; el conteo diario no la cuenta', async () => {
    const venta = await crear(dueno, {}, 'Venta')
    await dueno.pedir(`/api/propuestas/${venta.datos.id}/`, { metodo: 'PATCH', cuerpo: { estatus: 'APROBADA' } })
    const bonif = await crear(dueno, { bonificaCampanaId: pagada })
    await dueno.pedir(`/api/propuestas/${bonif.datos.id}/`, { metodo: 'PATCH', cuerpo: { estatus: 'APROBADA' } })

    const r = await dueno.pedir('/api/propuestas/resumen/?periodo=mes')
    expect(r.status, JSON.stringify(r.datos)).toBe(200)
    expect(r.datos.resumen.generadas).toBe(1)
    expect(r.datos.resumen.aprobadas.n).toBe(1)
    expect(r.datos.bonificaciones.aprobadas).toBe(1)
    expect(r.datos.bonificaciones.valorLista).toBe(await tarifa())

    const hoy = (await poolTest().query(`select to_char(now() at time zone 'America/Mexico_City', 'YYYY-MM-DD') d`)).rows[0].d
    const c = await dueno.pedir(`/api/propuestas/conteo-diario/?desde=${hoy}&hasta=${hoy}`)
    expect(c.status, JSON.stringify(c.datos)).toBe(200)
    // Una venta y una bonificación creadas y aprobadas hoy: el conteo dice 1 y 1.
    const suma = (xs: number[]) => xs.reduce((x, y) => x + y, 0)
    expect(suma(c.datos.conteo.total.creadas)).toBe(1)
    expect(suma(c.datos.conteo.total.aprobadas)).toBe(1)
  })
})

describe('el reporte por vendedor', () => {
  it('NEGATIVO · lo que cobra una bonificación no se le cuenta a quien la creó: va a su fila «Bonificaciones»', async () => {
    const venta = await crear(dueno, {}, 'Venta')
    await dueno.pedir(`/api/propuestas/${venta.datos.id}/`, { metodo: 'PATCH', cuerpo: { estatus: 'APROBADA' } })
    const bonif = await crear(dueno, { bonificaCampanaId: pagada })
    await dueno.pedir(`/api/propuestas/${bonif.datos.id}/`, { metodo: 'PATCH', cuerpo: { estatus: 'APROBADA' } })

    const r = await dueno.pedir(
      `/api/reportes/rentabilidad/?${new URLSearchParams({ desde: '2027-02-01', hasta: '2027-02-28', dimension: 'vendedor', granularidad: 'mes' })}`,
    )
    expect(r.status, JSON.stringify(r.datos)).toBe(200)
    const filas = r.datos.filas as { clave: string; ingreso: number }[]
    const t = await tarifa()
    expect(filas.find((f) => f.clave === 'bonificacion')?.ingreso).toBe(t)
    // El Dueño creó las dos: a su nombre solo va la venta.
    const delDueno = filas.filter((f) => f.clave !== 'bonificacion' && f.clave !== '')
    expect(delDueno).toHaveLength(1)
    expect(delDueno[0].ingreso).toBe(t)
    expect(filas.at(-1)!.clave).toBe('bonificacion')
    expect(filas.reduce((x, f) => x + f.ingreso, 0)).toBe(r.datos.totales.ingreso)
  })
})

describe('la campaña pagada', () => {
  it('NEGATIVO · no se borra mientras tenga bonificaciones colgando (restrict)', async () => {
    await crear(dueno, { bonificaCampanaId: pagada })
    await expect(poolTest().query('delete from campanas where id = $1', [pagada])).rejects.toThrow(/propuestas_bonifica_campana_fkey/)
  })
})

describe('aislamiento', () => {
  it('sin tenant, la app no ve ninguna propuesta (ni bonificaciones)', async () => {
    await crear(dueno, { bonificaCampanaId: pagada })
    const cli = await poolApp().connect()
    try {
      expect((await cli.query('select count(*)::int n from propuestas where bonifica_campana_id is not null')).rows[0].n).toBe(0)
    } finally {
      cli.release()
    }
  })
})
