import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { recrearEsquema, cerrarPool, poolTest, poolApp } from './db-e2e'
import { sembrarTenant, asegurarPermisos, PASSWORD_DEMO } from './semillas-e2e'
import { arrancarServidor, pararServidor, Cliente } from './servidor-e2e'

// ============================================================================
//  VALLAS · LA CAMPAÑA SABE SUS VALLAS Y LA IMAGEN DE CADA UNA (dueño, 26/11)
//  · fase 3, contra Postgres y Next reales.
// ----------------------------------------------------------------------------
//  El sitio: un grupo de UNA SOLA IMAGEN (G-a, G-b, G-c, precio único), dos
//  sueltas (S-1, S-2) y un silencio.
//
//   1. Al generar la campaña, una línea que vendió vallas deja ESAS en la
//      reserva; una que vendió el sitio entero deja todas las vendibles (sin
//      el silencio).
//   2. La imagen: en una suelta, solo ella; en el grupo de una sola imagen,
//      las tres. Quitarla (null) la quita. Un creativo de otra campaña → 400.
//   3. El plano: la marca de la campaña sale SOLO en las vallas que ocupa, y
//      la regla de competencia solo avisa en ésas.
//   4. Aislamiento: la otra organización no ve ni toca (404); sin tenant, cero.
// ============================================================================

let org: Awaited<ReturnType<typeof sembrarTenant>>
let otra: Awaited<ReturnType<typeof sembrarTenant>>
let dueno: Cliente
let duenoOtra: Cliente
const V: Record<string, string> = {}

beforeAll(async () => {
  process.env.VALLAS = '1'
  await recrearEsquema()
  await asegurarPermisos()
  org = await sembrarTenant('venta-camp')
  otra = await sembrarTenant('venta-camp-otra')
  const g = await poolTest().query(
    `insert into vallas_grupos (tenant_id, numero, modo, ancho_m, alto_m, tarifa_mensual) values ($1, 'G-1', 'una_imagen', 9, 3, 25000) returning id`,
    [org.id],
  )
  const valla = async (numero: string, grupo = false, silencio = false) => {
    const r = await poolTest().query(
      `insert into vallas (tenant_id, sitio_id, numero, ancho_m, alto_m, grupo_id, tarifa_mensual, silencio)
       values ($1, $2, $3, 3, 3, $4, $5, $6) returning id`,
      [org.id, org.sitioId, numero, grupo ? g.rows[0].id : null, silencio ? null : 10000, silencio],
    )
    V[numero] = r.rows[0].id
  }
  await valla('G-a', true)
  await valla('G-b', true)
  await valla('G-c', true)
  await valla('S-1')
  await valla('S-2')
  await valla('Hueco', false, true)
  await arrancarServidor()
  dueno = new Cliente()
  await dueno.entrar(org.usuarioEmail, PASSWORD_DEMO)
  duenoOtra = new Cliente()
  await duenoOtra.entrar(otra.usuarioEmail, PASSWORD_DEMO)
}, 120_000)

afterAll(async () => {
  await pararServidor()
  await cerrarPool()
})

beforeEach(async () => {
  await poolTest().query('delete from campanas where tenant_id = $1', [org.id])
  await poolTest().query('delete from propuestas where tenant_id = $1', [org.id])
})

/** Propuesta con una línea, aprobada y convertida en campaña. Devuelve la campaña. */
async function campana(item: Record<string, unknown>, marca = 'Sprite'): Promise<string> {
  const p = await dueno.pedir('/api/propuestas/', {
    cuerpo: {
      nombre: 'Campaña por valla',
      clienteId: org.clienteId,
      marca,
      fechaInicio: '2027-01-01',
      fechaFin: '2027-01-31',
      items: [{ sitioId: org.sitioId, unidad: 'mensual', ...item }],
    },
  })
  expect(p.status, JSON.stringify(p.datos)).toBe(201)
  const a = await dueno.pedir(`/api/propuestas/${p.datos.id}/`, { metodo: 'PATCH', cuerpo: { estatus: 'APROBADA' } })
  expect(a.status, JSON.stringify(a.datos)).toBe(200)
  const g = await dueno.pedir(`/api/propuestas/${p.datos.id}/generar-campana/`, { cuerpo: {} })
  expect(g.status, JSON.stringify(g.datos)).toBe(200)
  return g.datos.id
}
const vallasDeLaReserva = async (campanaId: string) =>
  (
    await poolTest().query(
      `select v.numero, rv.creatividad_id from reserva_vallas rv
         join reservas r on r.id = rv.reserva_id join vallas v on v.id = rv.valla_id
        where r.campana_id = $1 order by v.numero`,
      [campanaId],
    )
  ).rows
const creativo = async (campanaId: string, nombre: string) =>
  (
    await poolTest().query(
      `insert into creatividades (campana_id, nombre, tenant_id, estatus_validacion) values ($1, $2, $3, 'VALIDADA') returning id`,
      [campanaId, nombre, org.id],
    )
  ).rows[0].id as string

describe('al generar la campaña', () => {
  it('una línea que vendió vallas deja ESAS en la reserva', async () => {
    const c = await campana({ tarifaUnitaria: 35000, vallaIds: [V['G-a'], V['G-b'], V['G-c'], V['S-1']] })
    expect((await vallasDeLaReserva(c)).map((r) => r.numero)).toEqual(['G-a', 'G-b', 'G-c', 'S-1'])
  })

  it('una que vendió el sitio entero deja TODAS las vendibles, sin el silencio', async () => {
    const t = (await poolTest().query('select tarifa_mensual from sitios where id = $1', [org.sitioId])).rows[0].tarifa_mensual
    const c = await campana({ tarifaUnitaria: Number(t) })
    expect((await vallasDeLaReserva(c)).map((r) => r.numero)).toEqual(['G-a', 'G-b', 'G-c', 'S-1', 'S-2'])
  })
})

describe('la imagen de cada valla', () => {
  it('una suelta lleva la suya; el grupo de una sola imagen, la misma en las tres; null la quita', async () => {
    const c = await campana({ tarifaUnitaria: 35000, vallaIds: [V['G-a'], V['G-b'], V['G-c'], V['S-1']] })
    const lata = await creativo(c, 'Lata')
    const botella = await creativo(c, 'Botella')
    const lee = await dueno.pedir(`/api/campanas/${c}/vallas/`)
    expect(lee.status).toBe(200)
    const reservaId = lee.datos.reservas[0].reservaId
    expect(lee.datos.creativos.map((x: any) => x.nombre)).toEqual(['Lata', 'Botella'])

    const put = (vallaId: string, creatividadId: string | null) =>
      dueno.pedir(`/api/campanas/${c}/vallas/`, { metodo: 'PUT', cuerpo: { reservaId, vallaId, creatividadId } })
    expect((await put(V['S-1'], lata)).status).toBe(200)
    expect((await put(V['G-b'], botella)).status).toBe(200)
    expect(await vallasDeLaReserva(c)).toEqual([
      { numero: 'G-a', creatividad_id: botella },
      { numero: 'G-b', creatividad_id: botella },
      { numero: 'G-c', creatividad_id: botella },
      { numero: 'S-1', creatividad_id: lata },
    ])
    expect((await put(V['S-1'], null)).status).toBe(200)
    expect((await vallasDeLaReserva(c)).find((r) => r.numero === 'S-1')!.creatividad_id).toBeNull()
  })

  it('NEGATIVO · un creativo de OTRA campaña es 400; una valla que no está en la reserva, 404', async () => {
    const c1 = await campana({ tarifaUnitaria: 10000, vallaIds: [V['S-1']] })
    const ajeno = await creativo(c1, 'De otra')
    const c2 = await campana({ tarifaUnitaria: 10000, vallaIds: [V['S-2']] })
    const reservaId = (await dueno.pedir(`/api/campanas/${c2}/vallas/`)).datos.reservas[0].reservaId
    const r = await dueno.pedir(`/api/campanas/${c2}/vallas/`, { metodo: 'PUT', cuerpo: { reservaId, vallaId: V['S-2'], creatividadId: ajeno } })
    expect(r.status).toBe(400)
    const fuera = await dueno.pedir(`/api/campanas/${c2}/vallas/`, { metodo: 'PUT', cuerpo: { reservaId, vallaId: V['S-1'], creatividadId: null } })
    expect(fuera.status).toBe(404)
  })
})

describe('la ocupación por valla', () => {
  it('el plano pone la marca SOLO en las vallas que ocupa la campaña', async () => {
    await campana({ tarifaUnitaria: 10000, vallaIds: [V['S-1']] }, 'Sprite')
    const o = await dueno.pedir('/api/vallas/ocupacion/?desde=2027-01-01&hasta=2027-01-31')
    expect(o.status).toBe(200)
    const sprite = o.datos.ocupaciones.find((x: any) => x.marca === 'Sprite')
    expect(sprite.vallaIds).toEqual([V['S-1']])
  })

  // La regla avisa en TODO el sitio a propósito (dos marcas que compiten no
  // van en el mismo sitio, `vallas.e2e.test.ts`). Lo que cambia con la fase 3
  // es QUÉ valla dice que está ocupada: la de la reserva, no todas.
  it('la competencia señala como ocupada SOLO la valla de la reserva', async () => {
    await dueno.pedir('/api/vallas/competencia/', { cuerpo: { nombre: 'Refrescos', marcas: ['Sprite', '7up'] } })
    await campana({ tarifaUnitaria: 10000, vallaIds: [V['S-1']] }, 'Sprite')
    const verifica = async (vallaId: string) =>
      (await dueno.pedir('/api/vallas/verificar/', { cuerpo: { marca: '7up', fechaInicio: '2027-01-10', fechaFin: '2027-01-20', vallaIds: [vallaId] } }))
        .datos.hallazgos
    for (const vallaId of [V['S-1'], V['S-2']]) {
      const h = await verifica(vallaId)
      expect(h.length).toBeGreaterThan(0)
      expect(new Set(h.map((x: any) => x.datos.vallaOcupada))).toEqual(new Set([V['S-1']]))
    }
  })
})

describe('aislamiento', () => {
  it('la otra organización no ve ni toca las vallas de la campaña (404 o vacío); sin tenant, cero filas', async () => {
    const c = await campana({ tarifaUnitaria: 10000, vallaIds: [V['S-1']] })
    const lee = await duenoOtra.pedir(`/api/campanas/${c}/vallas/`)
    expect(lee.datos.reservas ?? []).toEqual([])
    const reservaId = (await dueno.pedir(`/api/campanas/${c}/vallas/`)).datos.reservas[0].reservaId
    const toca = await duenoOtra.pedir(`/api/campanas/${c}/vallas/`, { metodo: 'PUT', cuerpo: { reservaId, vallaId: V['S-1'], creatividadId: null } })
    expect(toca.status).toBe(404)
    const cli = await poolApp().connect()
    try {
      expect((await cli.query('select count(*)::int n from reserva_vallas')).rows[0].n).toBe(0)
    } finally {
      cli.release()
    }
  })
})
