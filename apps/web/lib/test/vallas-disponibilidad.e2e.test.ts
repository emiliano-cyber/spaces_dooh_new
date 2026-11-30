import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import bcrypt from 'bcryptjs'
import { recrearEsquema, cerrarPool, poolTest } from './db-e2e'
import { sembrarTenant, asegurarPermisos, PASSWORD_DEMO } from './semillas-e2e'
import { arrancarServidor, pararServidor, Cliente } from './servidor-e2e'

// ============================================================================
//  VALLAS · DISPONIBILIDAD POR VALLA E IMPRESIÓN POR VALLA (dueño, 26/11)
//  · fase 4, contra Postgres y Next reales.
// ----------------------------------------------------------------------------
//  El sitio (FIJO): un grupo de UNA SOLA IMAGEN (G-a, G-b, G-c, 9×3, precio
//  único), dos sueltas (S-1, S-2) y un silencio.
//
//   1. Otra campaña toma las vallas LIBRES de un sitio vendido en parte; el
//      sitio no se marca RESERVADO mientras le queden libres, y sí al final.
//   2. NEGATIVO · generar una campaña con una valla ya ocupada en fechas que se
//      solapan → 409, y no queda NADA (ni campaña ni reserva). En otras
//      fechas, sí. El sitio entero con una valla ocupada → 409. Una reserva
//      que no sabe sus vallas ocupa el sitio entero → 409 «ocupado entero».
//   3. La impresión por valla: la orden del sitio y su pendiente traen las
//      piezas — el grupo como UNA pieza de 9×3 con su imagen, la suelta con la
//      suya o sin imagen.
// ============================================================================

let org: Awaited<ReturnType<typeof sembrarTenant>>
let dueno: Cliente
let imprenta: Cliente
const V: Record<string, string> = {}

beforeAll(async () => {
  process.env.VALLAS = '1'
  await recrearEsquema()
  await asegurarPermisos()
  org = await sembrarTenant('vallas-disp')
  // Un sitio fijo: se imprime, y una campaña suya es OOH.
  await poolTest().query(
    `update sitios set tipo_medio = 'ESPECTACULAR', exhibicion = 'fijo', total_spots = null, ancho = 30, alto = 3 where id = $1`,
    [org.sitioId],
  )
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
  await poolTest().query(
    `insert into usuarios (nombre, email, rol, password_hash, activo, tenant_id)
     values ('Imprenta', 'imprenta@vallas-disp.test', 'IMPRENTA'::rol_demo, $1, true, $2)`,
    [await bcrypt.hash(PASSWORD_DEMO, 4), org.id],
  )
  await arrancarServidor()
  dueno = new Cliente()
  await dueno.entrar(org.usuarioEmail, PASSWORD_DEMO)
  imprenta = new Cliente()
  await imprenta.entrar('imprenta@vallas-disp.test', PASSWORD_DEMO)
}, 120_000)

afterAll(async () => {
  await pararServidor()
  await cerrarPool()
})

beforeEach(async () => {
  await poolTest().query('delete from ordenes_impresion where tenant_id = $1', [org.id])
  await poolTest().query('delete from campanas where tenant_id = $1', [org.id])
  await poolTest().query('delete from propuestas where tenant_id = $1', [org.id])
  await poolTest().query(`update sitios set estatus_comercial = 'DISPONIBLE' where id = $1`, [org.sitioId])
})

type Linea = { vallaIds?: string[]; tarifaUnitaria: number }
const ENERO = { fechaInicio: '2027-01-01', fechaFin: '2027-01-31' }

/** Propuesta con una línea, aprobada. Devuelve la respuesta de generar la campaña. */
async function generar(item: Linea, fechas = ENERO, nombre = 'Campaña por valla') {
  const p = await dueno.pedir('/api/propuestas/', {
    cuerpo: { nombre, clienteId: org.clienteId, marca: nombre, ...fechas, items: [{ sitioId: org.sitioId, unidad: 'mensual', ...item }] },
  })
  expect(p.status, JSON.stringify(p.datos)).toBe(201)
  const a = await dueno.pedir(`/api/propuestas/${p.datos.id}/`, { metodo: 'PATCH', cuerpo: { estatus: 'APROBADA' } })
  expect(a.status, JSON.stringify(a.datos)).toBe(200)
  // Aprobar ya intenta generar (y si choca, solo avisa). Generar a mano da el
  // resultado: la campaña, o el 409 del choque.
  return dueno.pedir(`/api/propuestas/${p.datos.id}/generar-campana/`, { cuerpo: {} })
}
const tarifaSitio = async () =>
  Number((await poolTest().query('select tarifa_mensual from sitios where id = $1', [org.sitioId])).rows[0].tarifa_mensual)
const estatusSitio = async () =>
  (await poolTest().query('select estatus_comercial::text e from sitios where id = $1', [org.sitioId])).rows[0].e
const campanasDe = async (nombre: string) =>
  Number((await poolTest().query('select count(*)::int n from campanas where tenant_id = $1 and nombre = $2', [org.id, nombre])).rows[0].n)

describe('disponibilidad por valla', () => {
  it('otra campaña toma las vallas libres; el sitio sigue a la venta hasta que no queda ninguna', async () => {
    const a = await generar({ tarifaUnitaria: 10000, vallaIds: [V['S-1']] }, ENERO, 'Primera')
    expect(a.status, JSON.stringify(a.datos)).toBe(200)
    expect(await estatusSitio()).toBe('DISPONIBLE')
    const b = await generar({ tarifaUnitaria: 10000, vallaIds: [V['S-2']] }, ENERO, 'Segunda')
    expect(b.status, JSON.stringify(b.datos)).toBe(200)
    expect(await estatusSitio()).toBe('DISPONIBLE')
    const c = await generar({ tarifaUnitaria: 25000, vallaIds: [V['G-a'], V['G-b'], V['G-c']] }, ENERO, 'Tercera')
    expect(c.status, JSON.stringify(c.datos)).toBe(200)
    expect(await estatusSitio()).toBe('RESERVADO')
  })

  it('NEGATIVO · una valla ya ocupada en esas fechas → 409 y no queda nada; en otras fechas, sí', async () => {
    expect((await generar({ tarifaUnitaria: 10000, vallaIds: [V['S-1']] }, ENERO, 'Dueña de S-1')).status).toBe(200)
    const r = await generar({ tarifaUnitaria: 20000, vallaIds: [V['S-1'], V['S-2']] }, { fechaInicio: '2027-01-20', fechaFin: '2027-02-20' }, 'Choca')
    expect(r.status).toBe(409)
    expect(r.datos.error).toBe('La valla S-1 de "Pantalla vallas-disp" ya está ocupada en esas fechas por la campaña "Dueña de S-1". Quítala de la propuesta o cambia las fechas.')
    expect(await campanasDe('Choca')).toBe(0)
    const febrero = await generar({ tarifaUnitaria: 10000, vallaIds: [V['S-1']] }, { fechaInicio: '2027-02-01', fechaFin: '2027-02-28' }, 'Febrero')
    expect(febrero.status, JSON.stringify(febrero.datos)).toBe(200)
  })

  it('NEGATIVO · el sitio entero con una valla ocupada → 409', async () => {
    expect((await generar({ tarifaUnitaria: 10000, vallaIds: [V['G-a'], V['G-b'], V['G-c']] }, ENERO, 'Grupo')).status).toBe(200)
    const r = await generar({ tarifaUnitaria: await tarifaSitio() }, ENERO, 'Todo')
    expect(r.status).toBe(409)
    expect(r.datos.error).toContain('La valla G-a de "Pantalla vallas-disp" ya está ocupada')
  })

  it('NEGATIVO · una reserva que no sabe sus vallas ocupa el sitio entero → 409 «ocupado entero»', async () => {
    const cam = await poolTest().query(
      `insert into campanas (nombre, cliente_id, tipo_campana, fecha_inicio, fecha_fin, estado_comercial, tenant_id)
       values ('De antes', $1, 'OOH', '2027-01-01', '2027-01-31', 'CONFIRMADA', $2) returning id`,
      [org.clienteId, org.id],
    )
    await poolTest().query(
      `insert into reservas (campana_id, sitio_id, fecha_inicio, fecha_fin, precio, tipo_venta, estatus, tenant_id)
       values ($1, $2, '2027-01-10', '2027-01-15', 1000, 'FIXED_PKG', 'CONFIRMADA', $3)`,
      [cam.rows[0].id, org.sitioId, org.id],
    )
    const r = await generar({ tarifaUnitaria: 10000, vallaIds: [V['S-2']] }, ENERO, 'Tarde')
    expect(r.status).toBe(409)
    expect(r.datos.error).toBe('"Pantalla vallas-disp" está ocupado entero en esas fechas por la campaña "De antes". Quítalo de la propuesta o cambia las fechas.')
  })
})

describe('la impresión por valla', () => {
  it('el pendiente y la orden traen las piezas: el grupo como UNA de 9×3 con su imagen; la suelta sin imagen', async () => {
    const g = await generar({ tarifaUnitaria: 35000, vallaIds: [V['G-a'], V['G-b'], V['G-c'], V['S-1']] }, ENERO, 'Imprime')
    expect(g.status, JSON.stringify(g.datos)).toBe(200)
    const campanaId = g.datos.id
    const cr = await poolTest().query(
      `insert into creatividades (campana_id, nombre, tenant_id, estatus_validacion) values ($1, 'Botella', $2, 'VALIDADA') returning id`,
      [campanaId, org.id],
    )
    const reservaId = (await dueno.pedir(`/api/campanas/${campanaId}/vallas/`)).datos.reservas[0].reservaId
    const put = await dueno.pedir(`/api/campanas/${campanaId}/vallas/`, {
      metodo: 'PUT',
      cuerpo: { reservaId, vallaId: V['G-b'], creatividadId: cr.rows[0].id },
    })
    expect(put.status).toBe(200)
    const esperadas = [
      // VALLAS-CORTE (30/11): la pieza del grupo trae además su tramo, para
      // que la imprenta sepa dónde cortar (huecos sin medir = 0).
      {
        numero: 'G-1',
        vallas: ['G-a', 'G-b', 'G-c'],
        ancho: 9,
        alto: 3,
        creativoId: cr.rows[0].id,
        creativoNombre: 'Botella',
        tramo: ['G-a', 'G-b', 'G-c'].map((numero) => ({ numero, ancho: 3, alto: 3, huecoCm: null })),
      },
      { numero: 'S-1', vallas: ['S-1'], ancho: 3, alto: 3, creativoId: null, creativoNombre: null },
    ]

    const pend = await imprenta.pedir('/api/impresion/pendientes/')
    expect(pend.status).toBe(200)
    const p = pend.datos.find((x: any) => x.campanaId === campanaId)
    expect(p.vallas).toEqual(esperadas)

    const oi = await imprenta.pedir('/api/impresion/', { cuerpo: { campanaId, sitioId: org.sitioId } })
    expect(oi.status, JSON.stringify(oi.datos)).toBe(201)
    const lista = await imprenta.pedir('/api/impresion/')
    expect(lista.datos.find((x: any) => x.id === oi.datos.id).vallas).toEqual(esperadas)
  })

  it('un sitio sin vallas vendidas por valla no trae piezas (la orden es por sitio, como antes)', async () => {
    const cam = await poolTest().query(
      `insert into campanas (nombre, cliente_id, tipo_campana, fecha_inicio, fecha_fin, estado_comercial, tenant_id)
       values ('Por sitio', $1, 'OOH', '2027-03-01', '2027-03-31', 'CONFIRMADA', $2) returning id`,
      [org.clienteId, org.id],
    )
    await poolTest().query(
      `insert into reservas (campana_id, sitio_id, fecha_inicio, fecha_fin, precio, tipo_venta, estatus, tenant_id)
       values ($1, $2, '2027-03-01', '2027-03-31', 1000, 'FIXED_PKG', 'CONFIRMADA', $3)`,
      [cam.rows[0].id, org.sitioId, org.id],
    )
    const oi = await imprenta.pedir('/api/impresion/', { cuerpo: { campanaId: cam.rows[0].id, sitioId: org.sitioId } })
    expect(oi.status).toBe(201)
    const lista = await imprenta.pedir('/api/impresion/')
    expect('vallas' in lista.datos.find((x: any) => x.id === oi.datos.id)).toBe(false)
  })
})
