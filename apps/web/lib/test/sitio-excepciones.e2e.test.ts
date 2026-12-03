import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import bcrypt from 'bcryptjs'
import { recrearEsquema, cerrarPool, poolTest, poolApp } from './db-e2e'
import { sembrarTenant, asegurarPermisos, PASSWORD_DEMO, enDias } from './semillas-e2e'
import { arrancarServidor, pararServidor, Cliente } from './servidor-e2e'

// ============================================================================
//  SITIO-EXCEPCIONES (dueño, 26/11) · lo que un sitio tiene permitido por
//  excepción, contra Postgres y Next reales.
// ----------------------------------------------------------------------------
//   1. CONTRATO_INCOMPLETO: con el contrato incompleto la propuesta se
//      aprueba pero su campaña NO nace (`exigirContratoCompleto`,
//      ADR 0003, corta la generación). Con la excepción, nace. Quitada, deja de nacer.
//   2. MISMA_CATEGORIA: Pepsi donde está Coca-Cola avisa; con la excepción
//      en el sitio, ya no.
//   3. Solo el Dueño o un Admin: el vendedor recibe 403 y no se guarda nada.
//   4. NEGATIVOS de forma: tipo inventado y motivo corto (400), sitio de otra
//      organización (404).
//   5. Viaja en el estado con quién la autorizó; aislamiento sin tenant.
// ============================================================================

let alfa: Awaited<ReturnType<typeof sembrarTenant>>
let beta: Awaited<ReturnType<typeof sembrarTenant>>
let dueno: Cliente
let vendedor: Cliente

beforeAll(async () => {
  await recrearEsquema()
  await asegurarPermisos()
  await poolTest().query(
    `insert into rol_permisos (rol, modulo, accion) values ('VENDEDOR','comercial','ver'),('VENDEDOR','comercial','crear'),
            ('VENDEDOR','inventario','ver'),('VENDEDOR','inventario','crear')
     on conflict do nothing`,
  )
  alfa = await sembrarTenant('excalfa')
  beta = await sembrarTenant('excbeta')
  await poolTest().query(
    `insert into usuarios (nombre, email, rol, password_hash, activo, tenant_id)
     values ('Vendedor', 'vendedor@excalfa.test', 'VENDEDOR'::rol_demo, $1, true, $2)`,
    [await bcrypt.hash(PASSWORD_DEMO, 4), alfa.id],
  )
  await arrancarServidor()
  dueno = new Cliente()
  await dueno.entrar(alfa.usuarioEmail, PASSWORD_DEMO)
  vendedor = new Cliente()
  await vendedor.entrar('vendedor@excalfa.test', PASSWORD_DEMO)
}, 180_000)

afterAll(async () => {
  await pararServidor()
  await cerrarPool()
})

beforeEach(async () => {
  await poolTest().query('delete from sitio_excepciones')
})

const poner = (c: Cliente, sitioId: string, tipo: string, motivo = 'Lo autorizó el dueño') =>
  c.pedir(`/api/sitios/${sitioId}/excepciones/`, { metodo: 'PUT', cuerpo: { tipo, motivo } })
const quitar = (c: Cliente, sitioId: string, tipo: string) =>
  c.pedir(`/api/sitios/${sitioId}/excepciones/?tipo=${tipo}`, { metodo: 'DELETE' })
const cuantas = async () => (await poolTest().query('select count(*)::int n from sitio_excepciones')).rows[0].n

describe('contrato incompleto', () => {
  beforeAll(async () => {
    // Incompleto DE VERDAD (sin importe): uno con los cuatro datos lo pasa a
    // VIGENTE el barrido de mantenimiento en la primera lectura.
    await poolTest().query(`update contratos_arrendamiento set estatus = 'INCOMPLETO', monto_renta = null where tenant_id = $1`, [alfa.id])
  })
  afterAll(async () => {
    await poolTest().query(`update contratos_arrendamiento set estatus = 'VIGENTE', monto_renta = 20000 where tenant_id = $1`, [alfa.id])
  })

  const campanasDe = async (propuestaId: string) =>
    (await poolTest().query('select count(*)::int n from campanas where propuesta_id = $1', [propuestaId])).rows[0].n as number
  const propuestaYAprobar = async () => {
    const tarifa = Number((await poolTest().query('select tarifa_mensual from sitios where id = $1', [alfa.sitioId])).rows[0].tarifa_mensual)
    const p = await dueno.pedir('/api/propuestas/', {
      cuerpo: {
        nombre: 'Venta con contrato incompleto',
        clienteId: alfa.clienteId,
        fechaInicio: enDias(60),
        fechaFin: enDias(89),
        items: [{ sitioId: alfa.sitioId, unidad: 'mensual', tarifaUnitaria: tarifa }],
      },
    })
    expect(p.status, JSON.stringify(p.datos)).toBe(201)
    return dueno.pedir(`/api/propuestas/${p.datos.id}/`, { metodo: 'PATCH', cuerpo: { estatus: 'APROBADA' } })
  }

  it('NEGATIVO · sin la excepción, la propuesta se aprueba pero su campaña no nace', async () => {
    const r = await propuestaYAprobar()
    expect(r.status, JSON.stringify(r.datos)).toBe(200)
    expect(r.datos.campanaGenerada).toBeNull()
    expect(await campanasDe(r.datos.id)).toBe(0)
  })

  it('con la excepción la campaña nace; quitada, deja de nacer', async () => {
    const e = await poner(dueno, alfa.sitioId, 'CONTRATO_INCOMPLETO', 'El arrendador firma la semana que entra')
    expect(e.status, JSON.stringify(e.datos)).toBe(200)
    const r = await propuestaYAprobar()
    expect(r.status, JSON.stringify(r.datos)).toBe(200)
    expect(r.datos.campanaGenerada?.id).toBeTruthy()
    expect(await campanasDe(r.datos.id)).toBe(1)

    expect((await quitar(dueno, alfa.sitioId, 'CONTRATO_INCOMPLETO')).status).toBe(200)
    const otra = await propuestaYAprobar()
    expect(otra.datos.campanaGenerada).toBeNull()
    expect(await campanasDe(otra.datos.id)).toBe(0)
  })
})

describe('misma categoría', () => {
  beforeAll(async () => {
    const k = await dueno.pedir('/api/vallas/competencia/', { cuerpo: { nombre: 'Refrescos de cola', marcas: ['Coca-Cola', 'Pepsi'] } })
    expect(k.status, JSON.stringify(k.datos)).toBe(201)
    const v = await dueno.pedir('/api/vallas/', { cuerpo: { sitioId: alfa.sitioId, numero: 'V-1', ancho: 12, alto: 3 } })
    expect(v.status, JSON.stringify(v.datos)).toBe(201)
    const c = (
      await poolTest().query(
        `insert into campanas (nombre, cliente_id, marca, tipo_campana, fecha_inicio, fecha_fin, estado_comercial, tenant_id)
         values ('Coca',$1,'Coca-Cola','OOH'::tipo_campana,$2,$3,'CONFIRMADA',$4) returning id`,
        [alfa.clienteId, enDias(200), enDias(230), alfa.id],
      )
    ).rows[0].id
    await poolTest().query(
      `insert into reservas (campana_id, sitio_id, fecha_inicio, fecha_fin, precio, estatus, tenant_id)
       values ($1,$2,$3,$4,1000,'CONFIRMADA',$5)`,
      [c, alfa.sitioId, enDias(200), enDias(230), alfa.id],
    )
  })

  const avisos = async () => {
    const r = await dueno.pedir('/api/propuestas/competencia/', {
      cuerpo: { marca: 'Pepsi', fechaInicio: enDias(205), fechaFin: enDias(220), sitioIds: [alfa.sitioId] },
    })
    expect(r.status, JSON.stringify(r.datos)).toBe(200)
    return r.datos.avisosCompetencia.length as number
  }

  it('Pepsi donde está Coca-Cola avisa; con la excepción en el sitio, no', async () => {
    expect(await avisos()).toBe(1)
    expect((await poner(dueno, alfa.sitioId, 'MISMA_CATEGORIA', 'Plaza con varias marcas de refresco')).status).toBe(200)
    expect(await avisos()).toBe(0)
    // La excepción de contrato NO calla la competencia: cada una hace lo suyo.
    await quitar(dueno, alfa.sitioId, 'MISMA_CATEGORIA')
    await poner(dueno, alfa.sitioId, 'CONTRATO_INCOMPLETO')
    expect(await avisos()).toBe(1)
  })
})

describe('quién y cómo', () => {
  it('NEGATIVO · el vendedor no la pone ni la quita (403) y no se guarda nada', async () => {
    const r = await poner(vendedor, alfa.sitioId, 'CONTRATO_INCOMPLETO')
    expect(r.status).toBe(403)
    expect(r.datos.error).toBe('Solo el Dueño o un Administrador ponen o quitan una excepción')
    expect(await cuantas()).toBe(0)
    await poner(dueno, alfa.sitioId, 'MISMA_CATEGORIA')
    expect((await quitar(vendedor, alfa.sitioId, 'MISMA_CATEGORIA')).status).toBe(403)
    expect(await cuantas()).toBe(1)
  })

  it('NEGATIVO · tipo inventado o motivo corto es 400; el sitio de otra organización es 404', async () => {
    expect((await poner(dueno, alfa.sitioId, 'TODO_VALE')).status).toBe(400)
    expect((await poner(dueno, alfa.sitioId, 'MISMA_CATEGORIA', ' x ')).status).toBe(400)
    expect((await poner(dueno, beta.sitioId, 'MISMA_CATEGORIA')).status).toBe(404)
    expect((await quitar(dueno, beta.sitioId, 'MISMA_CATEGORIA')).status).toBe(404)
    expect(await cuantas()).toBe(0)
  })

  it('viaja en el estado con quién la autorizó y por qué', async () => {
    await poner(dueno, alfa.sitioId, 'CONTRATO_INCOMPLETO', 'Firma pendiente')
    const s = (await dueno.pedir('/api/estado/')).datos.sitios.find((x: any) => x.id === alfa.sitioId)
    expect(s.excepciones).toHaveLength(1)
    expect(s.excepciones[0]).toMatchObject({ tipo: 'CONTRATO_INCOMPLETO', motivo: 'Firma pendiente' })
    expect(s.excepciones[0].usuarioNombre).toBeTruthy()
  })

  it('aislamiento: sin tenant, la app no ve ninguna excepción', async () => {
    await poner(dueno, alfa.sitioId, 'MISMA_CATEGORIA')
    const cli = await poolApp().connect()
    try {
      expect((await cli.query('select count(*)::int n from sitio_excepciones')).rows[0].n).toBe(0)
    } finally {
      cli.release()
    }
  })
})
