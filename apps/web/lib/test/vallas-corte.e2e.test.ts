import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import bcrypt from 'bcryptjs'
import { recrearEsquema, cerrarPool, poolTest } from './db-e2e'
import { sembrarTenant, asegurarPermisos, PASSWORD_DEMO } from './semillas-e2e'
import { arrancarServidor, pararServidor, Cliente } from './servidor-e2e'

// ============================================================================
//  VALLAS-CORTE · UNA IMAGEN PARTIDA EN VARIAS VALLAS (dueño, 30/11), contra
//  Postgres y Next reales.
// ----------------------------------------------------------------------------
//  La pared (cara 1, en este orden): el grupo G-1 de una sola imagen (G-a,
//  G-b), las sueltas S-1 (marco de 20 cm hasta la siguiente), S-2 (30 cm),
//  S-3 (sin medir), un SILENCIO (S-3b) y S-4. La campaña tiene todas.
//
//   1. La campaña ve sus vallas en el orden de la pared y cuáles se pueden
//      juntar con la siguiente.
//   2. Juntar: dos seguidas → una imagen; juntar con una de un tramo lo
//      alarga; un silencio en medio, una de en medio que falta o una valla
//      del grupo → 400. La imagen de una del tramo va en todas.
//   3. Separar devuelve cada valla a su imagen.
//   4. La orden de impresión trae la pieza del tramo con sus vallas en orden
//      y sus huecos, para que la imprenta sepa dónde cortar.
//   5. La otra organización no puede juntar las vallas ajenas (404).
// ============================================================================

let org: Awaited<ReturnType<typeof sembrarTenant>>
let otra: Awaited<ReturnType<typeof sembrarTenant>>
let dueno: Cliente
let duenoOtra: Cliente
let imprenta: Cliente
const V: Record<string, string> = {}
let campanaId: string
let reservaId: string

beforeAll(async () => {
  process.env.VALLAS = '1'
  await recrearEsquema()
  await asegurarPermisos()
  org = await sembrarTenant('corte')
  otra = await sembrarTenant('corte-otra')
  // VALLAS-DIGITALES (17/12) · aquí se prueba cómo se IMPRIME una pared. La
  // semilla es una pantalla digital, y sus vallas ya no son piezas de Imprenta.
  await poolTest().query(
    `update sitios set tipo_medio = 'VALLA', exhibicion = 'fijo', total_spots = null where id = $1`,
    [org.sitioId],
  )
  const g = await poolTest().query(
    `insert into vallas_grupos (tenant_id, numero, modo, tarifa_mensual) values ($1, 'G-1', 'una_imagen', 25000) returning id`,
    [org.id],
  )
  const valla = async (numero: string, o: { grupo?: boolean; silencio?: boolean; hueco?: number | null; alto?: number } = {}) => {
    const r = await poolTest().query(
      `insert into vallas (tenant_id, sitio_id, numero, cara, ancho_m, alto_m, grupo_id, silencio, hueco_cm)
       values ($1, $2, $3, 1, 3, $4, $5, $6, $7) returning id`,
      [org.id, org.sitioId, numero, o.alto ?? 4, o.grupo ? g.rows[0].id : null, o.silencio === true, o.hueco ?? null],
    )
    V[numero] = r.rows[0].id
  }
  await valla('G-a', { grupo: true })
  await valla('G-b', { grupo: true })
  await valla('S-1', { hueco: 20 })
  await valla('S-2', { hueco: 30 })
  await valla('S-3')
  await valla('S-3b', { silencio: true })
  await valla('S-4')
  await poolTest().query(
    `insert into usuarios (nombre, email, rol, password_hash, activo, tenant_id)
     values ('Imprenta', 'imprenta@corte.test', 'IMPRENTA'::rol_demo, $1, true, $2)`,
    [await bcrypt.hash(PASSWORD_DEMO, 4), org.id],
  )
  await arrancarServidor()
  dueno = new Cliente()
  await dueno.entrar(org.usuarioEmail, PASSWORD_DEMO)
  duenoOtra = new Cliente()
  await duenoOtra.entrar(otra.usuarioEmail, PASSWORD_DEMO)
  imprenta = new Cliente()
  await imprenta.entrar('imprenta@corte.test', PASSWORD_DEMO)
}, 120_000)

afterAll(async () => {
  delete process.env.VALLAS
  await pararServidor()
  await cerrarPool()
})

// Una campaña nueva por prueba con TODAS las vallas vendibles en su reserva.
beforeEach(async () => {
  const p = poolTest()
  await p.query('delete from ordenes_impresion where tenant_id = $1', [org.id])
  await p.query('delete from campanas where tenant_id = $1', [org.id])
  campanaId = (
    await p.query(
      `insert into campanas (nombre, cliente_id, tipo_campana, fecha_inicio, fecha_fin, estado_comercial, tenant_id)
       values ('Mural', $1, 'OOH', '2027-03-01', '2027-03-31', 'CONFIRMADA', $2) returning id`,
      [org.clienteId, org.id],
    )
  ).rows[0].id
  reservaId = (
    await p.query(
      `insert into reservas (campana_id, sitio_id, fecha_inicio, fecha_fin, precio, tipo_venta, estatus, tenant_id)
       values ($1, $2, '2027-03-01', '2027-03-31', 1000, 'FIXED_PKG', 'CONFIRMADA', $3) returning id`,
      [campanaId, org.sitioId, org.id],
    )
  ).rows[0].id
  for (const n of ['G-a', 'G-b', 'S-1', 'S-2', 'S-3', 'S-4']) {
    await p.query('insert into reserva_vallas (tenant_id, reserva_id, valla_id) values ($1, $2, $3)', [org.id, reservaId, V[n]])
  }
})

const put = (cuerpo: Record<string, unknown>, quien = dueno) =>
  quien.pedir(`/api/campanas/${campanaId}/vallas/`, { metodo: 'PUT', cuerpo: { reservaId, ...cuerpo } })
const juntar = (...ns: string[]) => put({ juntar: ns.map((n) => V[n]) })
const tramos = async () =>
  Object.fromEntries(
    (
      await poolTest().query(
        `select v.numero, rv.imagen_tramo, rv.creatividad_id from reserva_vallas rv join vallas v on v.id = rv.valla_id
          where rv.reserva_id = $1`,
        [reservaId],
      )
    ).rows.map((r) => [r.numero, { tramo: r.imagen_tramo, imagen: r.creatividad_id }]),
  )
const creativo = async (nombre: string) =>
  (
    await poolTest().query(
      `insert into creatividades (campana_id, nombre, tenant_id, estatus_validacion) values ($1, $2, $3, 'VALIDADA') returning id`,
      [campanaId, nombre, org.id],
    )
  ).rows[0].id as string

describe('la campaña ve la pared', () => {
  it('en orden de pared, y cuáles se pueden juntar con la siguiente (ni el grupo, ni a través del silencio)', async () => {
    const r = await dueno.pedir(`/api/campanas/${campanaId}/vallas/`)
    expect(r.status).toBe(200)
    const vs = r.datos.reservas[0].vallas
    expect(vs.map((v: any) => [v.numero, v.juntableConSiguiente])).toEqual([
      ['G-a', false],
      ['G-b', false],
      ['S-1', true],
      ['S-2', true],
      ['S-3', false],
      ['S-4', false],
    ])
  })
})

describe('juntar y separar', () => {
  it('dos seguidas → una imagen; la imagen que ya tenía una pasa a las dos', async () => {
    const lata = await creativo('Lata')
    expect((await put({ vallaId: V['S-2'], creatividadId: lata })).status).toBe(200)
    const r = await juntar('S-1', 'S-2')
    expect(r.status, JSON.stringify(r.datos)).toBe(200)
    const t = await tramos()
    expect(t['S-1']).toEqual({ tramo: 1, imagen: lata })
    expect(t['S-2']).toEqual({ tramo: 1, imagen: lata })
    expect(t['S-3'].tramo).toBeNull()
  })

  it('juntar con una que ya va en un tramo lo ALARGA; la imagen de una va en todas', async () => {
    expect((await juntar('S-1', 'S-2')).status).toBe(200)
    expect((await juntar('S-2', 'S-3')).status).toBe(200)
    const t = await tramos()
    expect([t['S-1'].tramo, t['S-2'].tramo, t['S-3'].tramo]).toEqual([2, 2, 2])
    const mural = await creativo('Mural')
    expect((await put({ vallaId: V['S-3'], creatividadId: mural })).status).toBe(200)
    const t2 = await tramos()
    expect([t2['S-1'].imagen, t2['S-2'].imagen, t2['S-3'].imagen]).toEqual([mural, mural, mural])
    expect(t2['S-4'].imagen).toBeNull()
  })

  it('un silencio en medio → 400', async () => {
    const r = await juntar('S-3', 'S-4')
    expect(r.status).toBe(400)
    expect(r.datos.error).toContain('seguidas')
  })

  it('una de en medio que falta → 400', async () => {
    expect((await juntar('S-1', 'S-3')).status).toBe(400)
  })

  it('una valla del grupo de una sola imagen → 400', async () => {
    const r = await juntar('G-b', 'S-1')
    expect(r.status).toBe(400)
    expect(r.datos.error).toContain('grupo')
  })

  it('una sola valla → 400', async () => {
    expect((await juntar('S-1')).status).toBe(400)
  })

  it('separar devuelve cada valla a su imagen (se queda con la que tenía)', async () => {
    expect((await juntar('S-1', 'S-2')).status).toBe(200)
    const lata = await creativo('Lata')
    await put({ vallaId: V['S-1'], creatividadId: lata })
    const tramo = (await tramos())['S-1'].tramo
    expect((await put({ separar: tramo })).status).toBe(200)
    const t = await tramos()
    expect(t['S-1']).toEqual({ tramo: null, imagen: lata })
    expect(t['S-2']).toEqual({ tramo: null, imagen: lata })
    expect((await put({ separar: tramo })).status).toBe(404)
  })

  it('la otra organización no puede juntar ni separar vallas ajenas (404)', async () => {
    expect((await put({ juntar: [V['S-1'], V['S-2']] }, duenoOtra)).status).toBe(404)
    expect((await tramos())['S-1'].tramo).toBeNull()
  })
})

describe('la orden de impresión sabe cómo cortar', () => {
  it('el tramo es UNA pieza con sus vallas en orden y sus huecos; el grupo, otra; la suelta, sola', async () => {
    expect((await juntar('S-1', 'S-2', 'S-3')).status).toBe(200)
    const oi = await imprenta.pedir('/api/impresion/', { cuerpo: { campanaId, sitioId: org.sitioId } })
    expect(oi.status, JSON.stringify(oi.datos)).toBe(201)
    const lista = await imprenta.pedir('/api/impresion/')
    const piezas = lista.datos.find((x: any) => x.id === oi.datos.id).vallas
    expect(piezas.map((p: any) => [p.numero, p.vallas, p.ancho, p.alto])).toEqual([
      ['G-1', ['G-a', 'G-b'], 6, 4],
      // 3 + 0.20 + 3 + 0.30 + 3 (el hueco de S-3, la última, no cuenta)
      ['S-1…S-3', ['S-1', 'S-2', 'S-3'], 9.5, 4],
      ['S-4', ['S-4'], 3, 4],
    ])
    expect(piezas[1].tramo).toEqual([
      { numero: 'S-1', ancho: 3, alto: 4, huecoCm: 20 },
      { numero: 'S-2', ancho: 3, alto: 4, huecoCm: 30 },
      { numero: 'S-3', ancho: 3, alto: 4, huecoCm: null },
    ])
    expect(piezas[2].tramo).toBeUndefined()
  })
})

// VALLAS-ENCUADRE (dueño, 01/12): en Imprenta se elige qué pedazo de la
// imagen va en cada valla. Se guarda en la orden, saneado, y solo la
// organización dueña de la orden lo puede tocar.
describe('el encuadre de la orden', () => {
  let ordenId: string
  beforeEach(async () => {
    expect((await juntar('S-1', 'S-2', 'S-3')).status).toBe(200)
    const oi = await imprenta.pedir('/api/impresion/', { cuerpo: { campanaId, sitioId: org.sitioId } })
    expect(oi.status, JSON.stringify(oi.datos)).toBe(201)
    ordenId = oi.datos.id
  })
  const encuadre = async () =>
    (await poolTest().query('select encuadre_vallas from ordenes_impresion where id = $1', [ordenId])).rows[0].encuadre_vallas

  it('se guarda SANEADO y sale en el listado de Imprenta', async () => {
    const r = await imprenta.pedir(`/api/impresion/${ordenId}/encuadre/`, {
      metodo: 'PATCH',
      cuerpo: { encuadreVallas: { 'S-1…S-3': { zoom: 99, cx: 0.2, cy: 'x', piezas: { 'S-2': { zoom: 2, dx: 9, dy: 0 } } }, roto: 1 } },
    })
    expect(r.status, JSON.stringify(r.datos)).toBe(200)
    const esperado = { 'S-1…S-3': { zoom: 4, cx: 0.2, cy: 0.5, piezas: { 'S-2': { zoom: 2, dx: 0.5, dy: 0 } } } }
    expect(await encuadre()).toEqual(esperado)
    const lista = await imprenta.pedir('/api/impresion/')
    expect(lista.datos.find((x: any) => x.id === ordenId).encuadreVallas).toEqual(esperado)
  })

  it('{} vuelve al corte de siempre; sin la clave → 400', async () => {
    await imprenta.pedir(`/api/impresion/${ordenId}/encuadre/`, { metodo: 'PATCH', cuerpo: { encuadreVallas: { T: { zoom: 2, cx: 0.5, cy: 0.5 } } } })
    expect((await imprenta.pedir(`/api/impresion/${ordenId}/encuadre/`, { metodo: 'PATCH', cuerpo: { encuadreVallas: {} } })).status).toBe(200)
    expect(await encuadre()).toEqual({})
    expect((await imprenta.pedir(`/api/impresion/${ordenId}/encuadre/`, { metodo: 'PATCH', cuerpo: {} })).status).toBe(400)
  })

  it('la otra organización no puede tocarlo (404) y no cambia nada', async () => {
    const r = await duenoOtra.pedir(`/api/impresion/${ordenId}/encuadre/`, {
      metodo: 'PATCH',
      cuerpo: { encuadreVallas: { T: { zoom: 3, cx: 0, cy: 0 } } },
    })
    expect(r.status).toBe(404)
    expect(await encuadre()).toEqual({})
  })
})

describe('el inventario guarda la separación', () => {
  it('PATCH huecoCm la guarda; negativa → 400', async () => {
    const r = await dueno.pedir(`/api/vallas/${V['S-4']}/`, { metodo: 'PATCH', cuerpo: { huecoCm: 12.5 } })
    expect(r.status, JSON.stringify(r.datos)).toBe(200)
    expect(r.datos.huecoCm).toBe(12.5)
    expect((await dueno.pedir(`/api/vallas/${V['S-4']}/`, { metodo: 'PATCH', cuerpo: { huecoCm: -1 } })).status).toBe(400)
  })
})
