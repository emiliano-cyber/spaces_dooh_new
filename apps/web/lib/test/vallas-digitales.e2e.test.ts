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
  await poolTest().query('delete from ordenes_impresion where tenant_id = $1', [org.id])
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

// ─── Cada valla digital es su propia pantalla de DOOHmain (dueño, 17/12) ────
//  Se mira la vista previa (`GET /api/campanas/:id/programacion-doohmain`),
//  que sale de la MISMA consulta que publica (`leerPlan`). El arnés tiene
//  `DOOHMAIN_DEFAULT_SCREEN = pantalla_de_prueba` y el mapa vacío.
const CLAVE = 'VALLAS-DIG-001'

describe('la pantalla de DOOHmain de cada valla', () => {
  beforeEach(async () => {
    await poolTest().query('update vallas set doohmain_pantalla = null where tenant_id = $1', [org.id])
  })

  it('se captura en la valla sin los espacios de los extremos; vacío la quita', async () => {
    const r = await dueno.pedir(`/api/vallas/${V['D-1']}/`, { metodo: 'PATCH', cuerpo: { doohmainPantalla: '  adv_101  ' } })
    expect(r.status, JSON.stringify(r.datos)).toBe(200)
    expect(r.datos.doohmainPantalla).toBe('adv_101')
    expect((await dueno.pedir(`/api/vallas/${V['D-1']}/`, { metodo: 'PATCH', cuerpo: { doohmainPantalla: '   ' } })).datos.doohmainPantalla).toBeNull()
  })

  it('NEGATIVO · un nombre de más de 120 caracteres → 400 con mensaje, y la base no acepta espacios', async () => {
    const r = await dueno.pedir(`/api/vallas/${V['D-1']}/`, { metodo: 'PATCH', cuerpo: { doohmainPantalla: 'x'.repeat(121) } })
    expect(r.status).toBe(400)
    expect(r.datos.error).toMatch(/DOOHmain/)
    await expect(poolTest().query(`update vallas set doohmain_pantalla = ' adv' where id = $1`, [V['D-1']])).rejects.toThrow(
      /vallas_doohmain_pantalla_ck/,
    )
  })

  /** Campaña con una reserva del sitio que sabe sus dos vallas; D-1 con su propia imagen. */
  async function campanaConVallas(): Promise<{ id: string; lata: string; botella: string }> {
    const c = await poolTest().query(
      `insert into campanas (nombre, cliente_id, tipo_campana, fecha_inicio, fecha_fin, estado_comercial, tenant_id)
       values ('Pantalla por valla', $1, 'DOOH', '2027-01-01', '2027-01-31', 'CONFIRMADA', $2) returning id`,
      [org.clienteId, org.id],
    )
    const id = c.rows[0].id
    const cr = async (nombre: string) =>
      (
        await poolTest().query(
          `insert into creatividades (campana_id, nombre, archivo_url, formato, estatus_validacion, tenant_id)
           values ($1, $2, 'data:image/png;base64,iVBORw0KGgo=', 'png', 'VALIDADA', $3) returning id`,
          [id, nombre, org.id],
        )
      ).rows[0].id as string
    const lata = await cr('Lata')
    const botella = await cr('Botella')
    const r = await poolTest().query(
      `insert into reservas (campana_id, sitio_id, fecha_inicio, fecha_fin, precio, estatus, spots_reservados, creativos, tenant_id)
       values ($1, $2, '2027-01-01', '2027-01-31', 45000, 'CONFIRMADA', 1, $3::jsonb, $4) returning id`,
      [id, org.sitioId, JSON.stringify([{ creatividadId: botella, veces: 1 }]), org.id],
    )
    await poolTest().query(
      `insert into reserva_vallas (tenant_id, reserva_id, valla_id, creatividad_id) values ($1, $2, $3, $4), ($1, $2, $5, null)`,
      [org.id, r.rows[0].id, V['D-1'], lata, V['D-2']],
    )
    return { id, lata, botella }
  }
  const vistaPrevia = async (id: string) => {
    const r = await dueno.pedir(`/api/campanas/${id}/programacion-doohmain/`)
    expect(r.status, JSON.stringify(r.datos)).toBe(200)
    return r.datos
  }

  it('sin pantalla en ninguna valla, se publica por el sitio como siempre', async () => {
    const { id } = await campanaConVallas()
    const v = await vistaPrevia(id)
    expect(v.filas.map((f: any) => [f.sitio, f.screen, f.creativoNombre])).toEqual([[CLAVE, 'pantalla_de_prueba', 'Botella']])
  })

  it('con pantalla en cada valla, una fila por valla: su pantalla y su imagen (o la de la reserva)', async () => {
    await poolTest().query(`update vallas set doohmain_pantalla = 'adv_101' where id = $1`, [V['D-1']])
    await poolTest().query(`update vallas set doohmain_pantalla = 'adv_102' where id = $1`, [V['D-2']])
    const { id } = await campanaConVallas()
    const v = await vistaPrevia(id)
    expect(v.filas.map((f: any) => [f.sitio, f.screen, f.destino, f.creativoNombre])).toEqual([
      [`${CLAVE} · D-1`, 'adv_101', 'doohmain', 'Lata'],
      [`${CLAVE} · D-2`, 'adv_102', 'doohmain', 'Botella'],
    ])
    expect(v.sinCreativo).toEqual([])
  })

  it('NEGATIVO · una valla sin pantalla propia en un sitio que sí las usa sale «sin pantalla», no cae a la del sitio', async () => {
    await poolTest().query(`update vallas set doohmain_pantalla = 'adv_101' where id = $1`, [V['D-1']])
    const { id } = await campanaConVallas()
    const v = await vistaPrevia(id)
    const d2 = v.filas.find((f: any) => f.sitio === `${CLAVE} · D-2`)
    expect(d2).toMatchObject({ screen: null, destino: 'sin_pantalla' })
  })
})

// ─── El precio por spots, también eligiendo vallas (dueño, 17/12) ───────────
//  En una pantalla digital, una línea de vallas se cotiza como la pantalla
//  —su unidad, su franja, su calculadora— y la tarifa se reparte entre las
//  vallas vendibles («proporcional»): aquí 45 000 al mes entre D-1 y D-2. Lo
//  que se mira es la tarifa CALCULADA que guarda el servidor y que la línea no
//  quede como «tarifa cambiada» (`precio_ajustado_por`).
describe('el precio de una valla digital es proporcional a la tarifa del sitio', () => {
  beforeEach(async () => {
    await poolTest().query('delete from sitio_tarifas where tenant_id = $1', [org.id])
    await poolTest().query('delete from franjas_horarias where tenant_id = $1', [org.id])
  })

  const linea = async (item: Record<string, unknown>) => {
    const p = await dueno.pedir('/api/propuestas/', {
      cuerpo: { nombre: 'Precio', clienteId: org.clienteId, marca: 'Precio', ...ENERO, items: [{ sitioId: org.sitioId, ...item }] },
    })
    return p
  }
  const guardada = async (propuestaId: string) =>
    (
      await poolTest().query(
        'select unidad, franja_id, tarifa_unitaria::float t, tarifa_calculada::float c, precio_ajustado_por from propuesta_items where propuesta_id = $1',
        [propuestaId],
      )
    ).rows[0]

  it('una de dos vallas, al mes: la mitad de la tarifa del sitio, sin contar como ajuste', async () => {
    const p = await linea({ unidad: 'mensual', tarifaUnitaria: 22_500, vallaIds: [V['D-1']] })
    expect(p.status, JSON.stringify(p.datos)).toBe(201)
    expect(await guardada(p.datos.id)).toMatchObject({ t: 22_500, c: 22_500, precio_ajustado_por: null })
  })

  it('las dos vallas: lo mismo que el sitio entero', async () => {
    const p = await linea({ unidad: 'mensual', tarifaUnitaria: 45_000, vallaIds: [V['D-1'], V['D-2']] })
    expect(p.status, JSON.stringify(p.datos)).toBe(201)
    expect(await guardada(p.datos.id)).toMatchObject({ c: 45_000, precio_ajustado_por: null })
  })

  it('con franja: la tarifa de la franja del sitio, repartida', async () => {
    const f = await poolTest().query(
      `insert into franjas_horarias (tenant_id, nombre, hora_inicio, hora_fin, orden) values ($1, 'Mañana', '06:00', '12:00', 1) returning id`,
      [org.id],
    )
    await poolTest().query(
      `insert into sitio_tarifas (sitio_id, unidad, franja_id, temporada_id, tarifa_publicada, tenant_id) values ($1, 'mensual', $2, null, 60000, $3)`,
      [org.sitioId, f.rows[0].id, org.id],
    )
    const p = await linea({ unidad: 'mensual', franjaId: f.rows[0].id, tarifaUnitaria: 30_000, vallaIds: [V['D-1']] })
    expect(p.status, JSON.stringify(p.datos)).toBe(201)
    expect(await guardada(p.datos.id)).toMatchObject({ franja_id: f.rows[0].id, c: 30_000, precio_ajustado_por: null })
  })

  it('NEGATIVO · la tarifa COMPLETA del sitio en una sola valla cuenta como precio cambiado', async () => {
    const p = await linea({ unidad: 'mensual', tarifaUnitaria: 45_000, vallaIds: [V['D-1']] })
    expect(p.status, JSON.stringify(p.datos)).toBe(201)
    const g = await guardada(p.datos.id)
    expect(g.c).toBe(22_500)
    expect(g.precio_ajustado_por).not.toBeNull()
  })

  it('NEGATIVO · en una impresa, una línea de vallas sigue sin franja y por mes o catorcena', async () => {
    await poolTest().query(`update sitios set tipo_medio = 'ESPECTACULAR', exhibicion = 'fijo', total_spots = null where id = $1`, [org.sitioId])
    const f = await poolTest().query(
      `insert into franjas_horarias (tenant_id, nombre, hora_inicio, hora_fin, orden) values ($1, 'Tarde', '12:00', '18:00', 1) returning id`,
      [org.id],
    )
    const r = await linea({ unidad: 'mensual', franjaId: f.rows[0].id, tarifaUnitaria: 10_000, vallaIds: [V['D-1']] })
    expect(r.status).toBe(400)
    expect(r.datos.error).toMatch(/franja/)
  })
})

// ─── Imprenta no imprime vallas digitales (17/12) ───────────────────────────
//  Una campaña HÍBRIDA puede tener orden de impresión, y la orden lleva las
//  PIEZAS de las vallas de su sitio (medida e imagen). En una pantalla digital
//  eso no se imprime: la orden no lleva piezas.
describe('Imprenta y las vallas de una pantalla digital', () => {
  async function ordenConVallas(): Promise<any> {
    const c = await poolTest().query(
      `insert into campanas (nombre, cliente_id, tipo_campana, fecha_inicio, fecha_fin, estado_comercial, tenant_id)
       values ('Híbrida', $1, 'HIBRIDA', '2027-01-01', '2027-01-31', 'CONFIRMADA', $2) returning id`,
      [org.clienteId, org.id],
    )
    const r = await poolTest().query(
      `insert into reservas (campana_id, sitio_id, fecha_inicio, fecha_fin, precio, estatus, spots_reservados, tenant_id)
       values ($1, $2, '2027-01-01', '2027-01-31', 45000, 'CONFIRMADA', 1, $3) returning id`,
      [c.rows[0].id, org.sitioId, org.id],
    )
    await poolTest().query(`insert into reserva_vallas (tenant_id, reserva_id, valla_id) values ($1, $2, $3)`, [org.id, r.rows[0].id, V['D-1']])
    const oi = await dueno.pedir('/api/impresion/', { cuerpo: { campanaId: c.rows[0].id, sitioId: org.sitioId } })
    expect(oi.status, JSON.stringify(oi.datos)).toBeLessThan(300)
    const lista = await dueno.pedir('/api/impresion/')
    return (lista.datos.ordenes ?? lista.datos).find((o: any) => o.campanaId === c.rows[0].id)
  }

  it('NEGATIVO · en una pantalla digital la orden NO lleva piezas de vallas', async () => {
    const o = await ordenConVallas()
    expect(o).toBeTruthy()
    expect(o.vallas).toBeUndefined()
  })

  it('la misma reserva en una impresa sí las lleva', async () => {
    await poolTest().query(`update sitios set tipo_medio = 'VALLA', exhibicion = 'fijo', total_spots = null where id = $1`, [org.sitioId])
    const o = await ordenConVallas()
    expect(o.vallas?.length).toBe(1)
  })
})
