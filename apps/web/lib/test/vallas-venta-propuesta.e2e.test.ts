import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import bcrypt from 'bcryptjs'
import { recrearEsquema, cerrarPool, poolTest } from './db-e2e'
import { sembrarTenant, asegurarPermisos, PASSWORD_DEMO } from './semillas-e2e'
import { arrancarServidor, pararServidor, Cliente } from './servidor-e2e'

// ============================================================================
//  VALLAS · VENDER POR VALLA EN LA PROPUESTA (dueño, 26/11) · fase 2, contra
//  Postgres y Next reales. ROJO R4: es dinero.
// ----------------------------------------------------------------------------
//  El sitio: un grupo de UNA SOLA IMAGEN de tres vallas (precio único 25 000
//  al mes), una valla suelta (10 000), una sin tarifa y un silencio.
//
//   1. Grupo + suelta = 35 000 al mes; el renglón guarda sus vallas y la lista
//      las devuelve. Sin vallas, el renglón vende el sitio entero como antes.
//   2. Un VENDEDOR no puede cotizar otro precio (403) — la misma regla de la
//      tarifa calculada que para un sitio.
//   3. Media imagen, un silencio, una valla de otro sitio, otra unidad o una
//      franja: 400, y no nace la propuesta.
//   4. Una valla sin tarifa: el vendedor no puede (403), el Dueño sí, y queda
//      como ajuste.
//   5. Borrar el renglón (la propuesta) borra sus vallas.
// ============================================================================

let org: Awaited<ReturnType<typeof sembrarTenant>>
let dueno: Cliente
let vendedor: Cliente
let sitio2: string
const V: Record<string, string> = {}

beforeAll(async () => {
  // La venta por valla va detrás de `VALLAS=1` (26/11): el servidor de pruebas
  // hereda `process.env`, así que se enciende aquí.
  process.env.VALLAS = '1'
  await recrearEsquema()
  await asegurarPermisos()
  await poolTest().query(
    `insert into rol_permisos (rol, modulo, accion) values ('VENDEDOR','comercial','ver'),('VENDEDOR','comercial','crear')
     on conflict do nothing`,
  )
  org = await sembrarTenant('venta-prop')
  // VALLAS-DIGITALES (17/12) · lo que se prueba aquí son las reglas de las
  // vallas IMPRESAS (tarifa propia por valla, por mes o catorcena). La semilla
  // es una pantalla digital, y una digital ya se cotiza por spots: se convierte.
  await poolTest().query(
    `update sitios set tipo_medio = 'VALLA', exhibicion = 'fijo', total_spots = null where id = $1`,
    [org.sitioId],
  )
  const s = await poolTest().query(
    `insert into sitios (nombre, clave_interna, codigo_proveedor, tipo_medio, estatus_comercial, alcaldia, ciudad,
                         total_spots, tarifa_publicada, tarifa_mensual, predio_id, tenant_id, exhibicion)
     select 'Otro sitio', clave_interna || '-2', codigo_proveedor || '-2', tipo_medio, estatus_comercial, alcaldia, ciudad,
            total_spots, tarifa_publicada, tarifa_mensual, predio_id, tenant_id, exhibicion
       from sitios where id = $1 returning id`,
    [org.sitioId],
  )
  sitio2 = s.rows[0].id
  const g = await poolTest().query(
    `insert into vallas_grupos (tenant_id, numero, modo, ancho_m, alto_m, tarifa_mensual) values ($1, 'G-1', 'una_imagen', 9, 3, 25000) returning id`,
    [org.id],
  )
  const valla = async (numero: string, extra: { grupo?: boolean; tarifa?: number | null; silencio?: boolean; sitio?: string }) => {
    const r = await poolTest().query(
      `insert into vallas (tenant_id, sitio_id, numero, ancho_m, alto_m, grupo_id, tarifa_mensual, silencio)
       values ($1, $2, $3, 3, 3, $4, $5, $6) returning id`,
      [org.id, extra.sitio ?? org.sitioId, numero, extra.grupo ? g.rows[0].id : null, extra.tarifa === undefined ? 10000 : extra.tarifa, !!extra.silencio],
    )
    V[numero] = r.rows[0].id
  }
  await valla('G-a', { grupo: true })
  await valla('G-b', { grupo: true })
  await valla('G-c', { grupo: true })
  await valla('S-1', {})
  await valla('S-sin', { tarifa: null })
  await valla('Hueco', { silencio: true, tarifa: null })
  await valla('Otra', { sitio: sitio2 })

  await poolTest().query(
    `insert into usuarios (nombre, email, rol, password_hash, activo, tenant_id) values ('Vendedor', 'vendedor@venta-prop.test', 'VENDEDOR'::rol_demo, $1, true, $2)`,
    [await bcrypt.hash(PASSWORD_DEMO, 4), org.id],
  )
  await arrancarServidor()
  dueno = new Cliente()
  await dueno.entrar(org.usuarioEmail, PASSWORD_DEMO)
  vendedor = new Cliente()
  await vendedor.entrar('vendedor@venta-prop.test', PASSWORD_DEMO)
}, 120_000)

afterAll(async () => {
  await pararServidor()
  await cerrarPool()
})

beforeEach(async () => {
  await poolTest().query('delete from propuestas')
})

const GRUPO = () => [V['G-a'], V['G-b'], V['G-c']]
const crear = (c: Cliente, item: Record<string, unknown>) =>
  c.pedir('/api/propuestas/', {
    cuerpo: { nombre: 'Por valla', fechaInicio: '2027-01-01', fechaFin: '2027-03-31', items: [{ sitioId: org.sitioId, unidad: 'mensual', ...item }] },
  })
const renglon = async () =>
  (
    await poolTest().query(
      `select i.id, i.precio, i.cantidad, i.tarifa_unitaria, i.tarifa_calculada, i.precio_ajustado_por,
              (select count(*)::int from propuesta_item_vallas pv where pv.propuesta_item_id = i.id) as vallas
         from propuesta_items i`,
    )
  ).rows
const cuantas = async () => (await poolTest().query('select count(*)::int n from propuestas')).rows[0].n

describe('el precio de un renglón por vallas', () => {
  it('grupo de una sola imagen (precio único) + suelta = 35 000 al mes; guarda sus vallas y la lista las devuelve', async () => {
    const r = await crear(vendedor, { tarifaUnitaria: 35000, vallaIds: [...GRUPO(), V['S-1']] })
    expect(r.status).toBe(201)
    const [it] = await renglon()
    expect(Number(it.tarifa_unitaria)).toBe(35000)
    expect(Number(it.tarifa_calculada)).toBe(35000)
    expect(Number(it.precio)).toBe(35000 * Number(it.cantidad))
    expect(it.precio_ajustado_por).toBeNull()
    expect(it.vallas).toBe(4)

    // La lista de propuestas viaja en `/api/estado` (la que lee la pantalla).
    const estado = await dueno.pedir('/api/estado/')
    const p = estado.datos.propuestas.find((x: any) => x.nombre === 'Por valla')
    expect([...p.items[0].vallaIds].sort()).toEqual([...GRUPO(), V['S-1']].sort())
  })

  it('sin vallas, el renglón vende el sitio entero a la tarifa del sitio, como siempre', async () => {
    const t = (await poolTest().query('select tarifa_mensual from sitios where id = $1', [org.sitioId])).rows[0].tarifa_mensual
    const r = await crear(vendedor, { tarifaUnitaria: Number(t) })
    expect(r.status).toBe(201)
    const [it] = await renglon()
    expect(it.vallas).toBe(0)
  })

  it('NEGATIVO · un vendedor no puede cotizar otro precio (403) y no nace nada', async () => {
    const r = await crear(vendedor, { tarifaUnitaria: 1, vallaIds: [...GRUPO()] })
    expect(r.status).toBe(403)
    expect(await cuantas()).toBe(0)
  })

  it('NEGATIVO · tampoco la SUMA de las vallas del grupo: una sola imagen cobra su precio único', async () => {
    expect((await crear(vendedor, { tarifaUnitaria: 30000, vallaIds: [...GRUPO()] })).status).toBe(403)
    expect((await crear(vendedor, { tarifaUnitaria: 25000, vallaIds: [...GRUPO()] })).status).toBe(201)
  })
})

describe('lo que no se puede vender así (400, y no nace la propuesta)', () => {
  it.each([
    ['media imagen', () => ({ tarifaUnitaria: 25000, vallaIds: [V['G-a'], V['G-b']] }), /una sola imagen/],
    ['un silencio', () => ({ tarifaUnitaria: 0, vallaIds: [V['Hueco']] }), /silencio/],
    ['una valla de otro sitio', () => ({ tarifaUnitaria: 10000, vallaIds: [V['Otra']] }), /no es de ese sitio/],
    ['otra unidad', () => ({ unidad: 'semanal', tarifaUnitaria: 10000, vallaIds: [V['S-1']] }), /por mes/],
    ['una franja', () => ({ tarifaUnitaria: 10000, franjaId: 'franja-x', vallaIds: [V['S-1']] }), /franja/],
  ])('NEGATIVO · %s', async (_n, item, mensaje) => {
    const r = await crear(dueno, item())
    expect(r.status).toBe(400)
    expect(r.datos.error).toMatch(mensaje)
    expect(await cuantas()).toBe(0)
  })
})

describe('una valla sin tarifa', () => {
  it('el vendedor no puede (403); el Dueño sí, y queda como ajuste con su nombre', async () => {
    expect((await crear(vendedor, { tarifaUnitaria: 10000, vallaIds: [V['S-sin']] })).status).toBe(403)
    const r = await crear(dueno, { tarifaUnitaria: 8000, vallaIds: [V['S-sin']] })
    expect(r.status).toBe(201)
    const [it] = await renglon()
    expect(it.tarifa_calculada).toBeNull()
    expect(it.precio_ajustado_por).not.toBeNull()
  })
})

describe('borrar', () => {
  it('borrar la propuesta borra las vallas de sus renglones (cascade)', async () => {
    await crear(vendedor, { tarifaUnitaria: 10000, vallaIds: [V['S-1']] })
    expect((await poolTest().query('select count(*)::int n from propuesta_item_vallas')).rows[0].n).toBe(1)
    await poolTest().query('delete from propuestas')
    expect((await poolTest().query('select count(*)::int n from propuesta_item_vallas')).rows[0].n).toBe(0)
  })
})
