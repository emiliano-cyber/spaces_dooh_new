import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { recrearEsquema, cerrarPool, poolTest } from './db-e2e'
import { sembrarTenant, asegurarPermisos, PASSWORD_DEMO } from './semillas-e2e'
import { arrancarServidor, pararServidor, Cliente } from './servidor-e2e'

// ============================================================================
//  VALLAS · VENDER POR CATORCENA (dueño, 26/11), contra Postgres y Next reales.
// ----------------------------------------------------------------------------
//  El sitio: un grupo de UNA SOLA IMAGEN (G-a, G-b, G-c) con precio único por
//  catorcena 14 000, una suelta S-1 a 6 000 por catorcena y S-sin sin tarifa
//  por catorcena (sí la mensual).
//
//   1. Un renglón por catorcena, en los cortes del calendario (la 1 y la 2 de
//      2027 = 05/01 al 01/02/2027): tarifa 20 000, cantidad 2, precio 40 000.
//   2. NEGATIVO · a media catorcena → 400 y no nace nada; otra unidad → 400.
//   3. NEGATIVO · sin tarifa catorcenal no se deriva del mes: el precio de
//      lista no aplica (es un ajuste que solo puede hacer quien tiene permiso).
//   4. La tarifa catorcenal se guarda, se lee y pide desbloquear como la
//      mensual.
// ============================================================================

let org: Awaited<ReturnType<typeof sembrarTenant>>
let dueno: Cliente
const V: Record<string, string> = {}

beforeAll(async () => {
  process.env.VALLAS = '1'
  await recrearEsquema()
  await asegurarPermisos()
  org = await sembrarTenant('vallas-cat')
  // VALLAS-DIGITALES (17/12) · lo que se prueba aquí son las reglas de las
  // vallas IMPRESAS (tarifa propia por valla, por mes o catorcena). La semilla
  // es una pantalla digital, y una digital ya se cotiza por spots: se convierte.
  await poolTest().query(
    `update sitios set tipo_medio = 'VALLA', exhibicion = 'fijo', total_spots = null where id = $1`,
    [org.sitioId],
  )
  const g = await poolTest().query(
    `insert into vallas_grupos (tenant_id, numero, modo, ancho_m, alto_m, tarifa_mensual, tarifa_catorcenal)
     values ($1, 'G-1', 'una_imagen', 9, 3, 25000, 14000) returning id`,
    [org.id],
  )
  const valla = async (numero: string, grupo: boolean, cat: number | null) => {
    const r = await poolTest().query(
      `insert into vallas (tenant_id, sitio_id, numero, ancho_m, alto_m, grupo_id, tarifa_mensual, tarifa_catorcenal)
       values ($1, $2, $3, 3, 3, $4, 10000, $5) returning id`,
      [org.id, org.sitioId, numero, grupo ? g.rows[0].id : null, cat],
    )
    V[numero] = r.rows[0].id
  }
  await valla('G-a', true, null)
  await valla('G-b', true, null)
  await valla('G-c', true, null)
  await valla('S-1', false, 6000)
  await valla('S-sin', false, null)
  await arrancarServidor()
  dueno = new Cliente()
  await dueno.entrar(org.usuarioEmail, PASSWORD_DEMO)
}, 120_000)

afterAll(async () => {
  await pararServidor()
  await cerrarPool()
})

beforeEach(async () => {
  await poolTest().query('delete from propuestas where tenant_id = $1', [org.id])
  await poolTest().query('update tenants set exigir_reautenticacion = false where id = $1', [org.id])
})

const crear = (item: Record<string, unknown>, fechas = { fechaInicio: '2027-01-05', fechaFin: '2027-02-01' }) =>
  dueno.pedir('/api/propuestas/', {
    cuerpo: { nombre: 'Por catorcena', clienteId: org.clienteId, ...fechas, items: [{ sitioId: org.sitioId, unidad: 'catorcenal', ...item }] },
  })
const renglones = async () =>
  (
    await poolTest().query(
      `select i.unidad, i.cantidad, i.precio, i.tarifa_calculada, i.precio_ajustado_por from propuesta_items i where i.tenant_id = $1`,
      [org.id],
    )
  ).rows
const GRUPO = () => [V['G-a'], V['G-b'], V['G-c']]

describe('vender vallas por catorcena', () => {
  it('en los cortes del calendario: grupo 14 000 + suelta 6 000 = 20 000 × 2 catorcenas', async () => {
    const r = await crear({ tarifaUnitaria: 20000, vallaIds: [...GRUPO(), V['S-1']] })
    expect(r.status, JSON.stringify(r.datos)).toBe(201)
    const [it] = await renglones()
    expect(it.unidad).toBe('catorcenal')
    expect(Number(it.cantidad)).toBe(2)
    expect(Number(it.precio)).toBe(40000)
    expect(Number(it.tarifa_calculada)).toBe(20000)
    expect(it.precio_ajustado_por).toBeNull()
  })

  it('NEGATIVO · a media catorcena → 400 y no nace nada', async () => {
    const r = await crear({ tarifaUnitaria: 6000, vallaIds: [V['S-1']] }, { fechaInicio: '2027-01-01', fechaFin: '2027-01-31' })
    expect(r.status).toBe(400)
    expect(r.datos.error).toBe('Por catorcena, el periodo tiene que empezar y terminar en los cortes del calendario de catorcenas.')
    expect(await renglones()).toEqual([])
  })

  it('NEGATIVO · otra unidad → 400', async () => {
    const r = await crear({ unidad: 'semanal', tarifaUnitaria: 6000, vallaIds: [V['S-1']] })
    expect(r.status).toBe(400)
    expect(r.datos.error).toBe('Las vallas se venden por mes o por catorcena.')
  })

  it('sin tarifa catorcenal no se deriva del mes: el renglón queda sin tarifa calculada y es un ajuste', async () => {
    const r = await crear({ tarifaUnitaria: 5000, vallaIds: [V['S-sin']] })
    expect(r.status, JSON.stringify(r.datos)).toBe(201)
    const [it] = await renglones()
    expect(it.tarifa_calculada).toBeNull()
    expect(it.precio_ajustado_por).not.toBeNull()
  })

  it('por mes sigue igual (la mensual de la suelta, 10 000)', async () => {
    const r = await crear({ unidad: 'mensual', tarifaUnitaria: 10000, vallaIds: [V['S-1']] }, { fechaInicio: '2027-01-01', fechaFin: '2027-01-31' })
    expect(r.status, JSON.stringify(r.datos)).toBe(201)
    const [it] = await renglones()
    expect(it.unidad).toBe('mensual')
    expect(Number(it.tarifa_calculada)).toBe(10000)
  })
})

describe('la tarifa catorcenal de la valla', () => {
  it('se guarda y se lee; negativa → 400; con el candado encendido pide desbloquear', async () => {
    const a = await dueno.pedir(`/api/vallas/${V['S-sin']}/`, { metodo: 'PATCH', cuerpo: { tarifaCatorcenal: 7500 } })
    expect(a.status, JSON.stringify(a.datos)).toBe(200)
    expect(a.datos.tarifaCatorcenal).toBe(7500)
    const lista = await dueno.pedir('/api/vallas/')
    expect(lista.datos.vallas.find((x: any) => x.id === V['S-sin']).tarifaCatorcenal).toBe(7500)
    expect(lista.datos.grupos[0].tarifaCatorcenal).toBe(14000)
    expect((await dueno.pedir(`/api/vallas/${V['S-sin']}/`, { metodo: 'PATCH', cuerpo: { tarifaCatorcenal: -1 } })).status).toBe(400)

    await poolTest().query('update tenants set exigir_reautenticacion = true where id = $1', [org.id])
    const bloqueada = await dueno.pedir(`/api/vallas/${V['S-sin']}/`, { metodo: 'PATCH', cuerpo: { tarifaCatorcenal: 1 } })
    expect(bloqueada.status).toBe(403)
    expect(bloqueada.datos.requiereDesbloqueo).toBe(true)
    await poolTest().query(`update vallas set tarifa_catorcenal = null where id = $1`, [V['S-sin']])
  })
})
