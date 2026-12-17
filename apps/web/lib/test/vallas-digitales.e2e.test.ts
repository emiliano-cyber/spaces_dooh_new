import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { recrearEsquema, cerrarPool, poolTest } from './db-e2e'
import { sembrarTenant, asegurarPermisos, PASSWORD_DEMO } from './semillas-e2e'
import { arrancarServidor, pararServidor, Cliente } from './servidor-e2e'

// ============================================================================
//  VALLAS DIGITALES (dueño, 17/12) · contra Postgres y Next reales.
// ----------------------------------------------------------------------------
//  Una pantalla digital (`PANTALLA_DIGITAL`) con vallas se comparte POR SPOTS,
//  como cualquier pantalla (ADR 0008): cada valla admite tantas campañas
//  distintas a la vez como `total_spots` del sitio. Hasta el 17/12 el alta
//  trataba cada valla como exclusiva —la regla de las impresas— y la SEGUNDA
//  campaña en la misma pantalla daba 409.
//
//   1. Dos campañas del sitio entero, mismas fechas → las dos se generan.
//   2. Dos campañas de la MISMA valla, mismas fechas → las dos se generan.
//   3. NEGATIVO · con `total_spots` = 2, la tercera en esa valla → 409, y no
//      queda nada. En otra valla del mismo sitio, sí.
//   4. NEGATIVO · la misma pantalla convertida en ESPECTACULAR (impresa) sigue
//      siendo exclusiva: la segunda → 409, como siempre.
// ============================================================================

let org: Awaited<ReturnType<typeof sembrarTenant>>
let dueno: Cliente
const V: Record<string, string> = {}

beforeAll(async () => {
  process.env.VALLAS = '1'
  await recrearEsquema()
  await asegurarPermisos()
  org = await sembrarTenant('vallas-dig')
  // La semilla ya es una PANTALLA_DIGITAL; el cupo de clientes no estorba
  // (cada campaña es del mismo cliente) y los spots se fijan en cada caso.
  const valla = async (numero: string) => {
    const r = await poolTest().query(
      `insert into vallas (tenant_id, sitio_id, numero, ancho_m, alto_m, tarifa_mensual)
       values ($1, $2, $3, 4, 3, 10000) returning id`,
      [org.id, org.sitioId, numero],
    )
    V[numero] = r.rows[0].id
  }
  await valla('D-1')
  await valla('D-2')
  await arrancarServidor()
  dueno = new Cliente()
  await dueno.entrar(org.usuarioEmail, PASSWORD_DEMO)
}, 120_000)

afterAll(async () => {
  await pararServidor()
  await cerrarPool()
})

beforeEach(async () => {
  await poolTest().query('delete from campanas where tenant_id = $1', [org.id])
  await poolTest().query('delete from propuestas where tenant_id = $1', [org.id])
  await poolTest().query(
    `update sitios set tipo_medio = 'PANTALLA_DIGITAL', exhibicion = 'digital', total_spots = 12, spots_disponibles = 12,
                       estatus_comercial = 'DISPONIBLE' where id = $1`,
    [org.sitioId],
  )
})

const ENERO = { fechaInicio: '2027-01-01', fechaFin: '2027-01-31' }

/** Propuesta con una línea, aprobada. Devuelve la respuesta de generar la campaña. */
async function generar(item: Record<string, unknown>, nombre: string) {
  const p = await dueno.pedir('/api/propuestas/', {
    cuerpo: { nombre, clienteId: org.clienteId, marca: nombre, ...ENERO, items: [{ sitioId: org.sitioId, unidad: 'mensual', ...item }] },
  })
  expect(p.status, JSON.stringify(p.datos)).toBe(201)
  const a = await dueno.pedir(`/api/propuestas/${p.datos.id}/`, { metodo: 'PATCH', cuerpo: { estatus: 'APROBADA' } })
  expect(a.status, JSON.stringify(a.datos)).toBe(200)
  return dueno.pedir(`/api/propuestas/${p.datos.id}/generar-campana/`, { cuerpo: {} })
}
const tarifaSitio = async () =>
  Number((await poolTest().query('select tarifa_mensual from sitios where id = $1', [org.sitioId])).rows[0].tarifa_mensual)
const campanasDe = async (nombre: string) =>
  Number((await poolTest().query('select count(*)::int n from campanas where tenant_id = $1 and nombre = $2', [org.id, nombre])).rows[0].n)

describe('una pantalla digital con vallas se comparte por spots', () => {
  it('dos campañas del sitio entero en las mismas fechas: las dos se generan', async () => {
    const a = await generar({ tarifaUnitaria: await tarifaSitio() }, 'Primera')
    expect(a.status, JSON.stringify(a.datos)).toBe(200)
    const b = await generar({ tarifaUnitaria: await tarifaSitio() }, 'Segunda')
    expect(b.status, JSON.stringify(b.datos)).toBe(200)
  })

  it('dos campañas de la misma valla en las mismas fechas: las dos se generan', async () => {
    const a = await generar({ tarifaUnitaria: 10000, vallaIds: [V['D-1']] }, 'Primera')
    expect(a.status, JSON.stringify(a.datos)).toBe(200)
    const b = await generar({ tarifaUnitaria: 10000, vallaIds: [V['D-1']] }, 'Segunda')
    expect(b.status, JSON.stringify(b.datos)).toBe(200)
  })

  it('NEGATIVO · con total_spots = 2, la tercera en la misma valla → 409 y no queda nada; en otra valla, sí', async () => {
    await poolTest().query('update sitios set total_spots = 2, spots_disponibles = 2 where id = $1', [org.sitioId])
    expect((await generar({ tarifaUnitaria: 10000, vallaIds: [V['D-1']] }, 'Uno')).status).toBe(200)
    expect((await generar({ tarifaUnitaria: 10000, vallaIds: [V['D-1']] }, 'Dos')).status).toBe(200)
    const r = await generar({ tarifaUnitaria: 10000, vallaIds: [V['D-1']] }, 'Tres')
    expect(r.status).toBe(409)
    expect(r.datos.error).toContain('La valla D-1 de "Pantalla vallas-dig"')
    expect(await campanasDe('Tres')).toBe(0)
    const otra = await generar({ tarifaUnitaria: 10000, vallaIds: [V['D-2']] }, 'Cuatro')
    expect(otra.status, JSON.stringify(otra.datos)).toBe(200)
  })

  it('NEGATIVO · la misma pantalla como impresa sigue siendo exclusiva: la segunda → 409', async () => {
    await poolTest().query(
      `update sitios set tipo_medio = 'ESPECTACULAR', exhibicion = 'fijo', total_spots = null where id = $1`,
      [org.sitioId],
    )
    expect((await generar({ tarifaUnitaria: 10000, vallaIds: [V['D-1']] }, 'Impresa A')).status).toBe(200)
    const r = await generar({ tarifaUnitaria: 10000, vallaIds: [V['D-1']] }, 'Impresa B')
    expect(r.status).toBe(409)
    expect(await campanasDe('Impresa B')).toBe(0)
  })
})
