import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { recrearEsquema, cerrarPool, poolTest } from './db-e2e'
import { sembrarTenant, asegurarPermisos, PASSWORD_DEMO, enDias } from './semillas-e2e'
import { arrancarServidor, pararServidor, Cliente } from './servidor-e2e'

// ============================================================================
//  Cambio de creativo programado (07/12) · ROJO R2 + R3 aprobado por el dueño.
// ----------------------------------------------------------------------------
//  Lo que las unitarias NO pueden ver, porque simulan la base:
//   · que el barrido, SIN petición ni sesión, de verdad lea y escriba en la
//     empresa de cada cambio (`conEmpresa`) y no dé cero filas en silencio;
//   · que dos empresas con cambios a la vez no se mezclen;
//   · que la RLS de la tabla nueva aísle (otra empresa no ve ni cancela).
//
//  El barrido corre DENTRO del servidor de pruebas (`instrumentation.ts`): la
//  primera vuelta de cambios llega al minuto de arrancar. Por eso los cambios
//  vencidos se siembran ANTES de arrancarlo.
// ============================================================================

type Org = Awaited<ReturnType<typeof sembrarTenant>>
let a: Org
let b: Org
let ca: Cliente
let cb: Cliente
let cVend: Cliente
const ids: Record<string, string> = {}

async function campana(org: Org, nombre: string) {
  const r = await poolTest().query(
    `insert into campanas (nombre, cliente_id, tipo_campana, fecha_inicio, fecha_fin, estado_comercial,
                           validacion_estatus, tenant_id)
     values ($1,$2,'DOOH',$3,$4,'CONFIRMADA','APROBADA',$5) returning id`,
    [nombre, org.clienteId, enDias(-5), enDias(30), org.id],
  )
  return r.rows[0].id as string
}

async function creativo(org: Org, campanaId: string, nombre: string, estatus: 'VALIDADA' | 'PENDIENTE') {
  const r = await poolTest().query(
    `insert into creatividades (campana_id, nombre, codigo, formato, estatus_validacion, tenant_id)
     values ($1,$2,'<html></html>','text/html',$3,$4) returning id`,
    [campanaId, nombre, estatus, org.id],
  )
  return r.rows[0].id as string
}

async function duenoDe(org: Org) {
  const r = await poolTest().query(`select id, nombre from usuarios where tenant_id = $1 and rol = 'DUENO' limit 1`, [
    org.id,
  ])
  return r.rows[0] as { id: string; nombre: string }
}

async function vencido(org: Org, campanaId: string, eliminar: string[], aprobar: string[], minutos: number) {
  const d = await duenoDe(org)
  const r = await poolTest().query(
    `insert into cambios_creativo_programados
       (tenant_id, campana_id, ejecutar_en, eliminar, aprobar, creado_por, creado_por_nombre)
     values ($1,$2, now() - ($3 || ' minutes')::interval, $4::uuid[], $5::uuid[], $6, $7) returning id`,
    [org.id, campanaId, String(minutos), eliminar, aprobar, d.id, d.nombre],
  )
  return r.rows[0].id as string
}

async function estado(id: string) {
  const r = await poolTest().query(`select estado, resultado from cambios_creativo_programados where id = $1`, [id])
  return r.rows[0] as { estado: string; resultado: string | null }
}

async function esperar(cond: () => Promise<boolean>, ms: number) {
  const fin = Date.now() + ms
  while (Date.now() < fin) {
    if (await cond()) return true
    await new Promise((r) => setTimeout(r, 1000))
  }
  return false
}

beforeAll(async () => {
  await recrearEsquema()
  await asegurarPermisos()
  a = await sembrarTenant('prog-a')
  b = await sembrarTenant('prog-b')
  // Un COMERCIAL dentro de A (misma contraseña de prueba que su Dueño).
  await poolTest().query(
    `insert into usuarios (nombre, email, rol, password_hash, activo, tenant_id)
     select 'Vendedor A', 'vendedor@prog-a.test', 'COMERCIAL'::rol_demo, password_hash, true, tenant_id
       from usuarios where email = $1`,
    [a.usuarioEmail],
  )

  // Empresa A: un cambio vencido hace 2 min (se ejecuta) y otro hace 3 h (se descarta).
  ids.campA = await campana(a, 'Campaña A')
  ids.viejoA = await creativo(a, ids.campA, 'Viejo A', 'VALIDADA')
  ids.nuevoA = await creativo(a, ids.campA, 'Nuevo A', 'PENDIENTE')
  ids.cambioA = await vencido(a, ids.campA, [ids.viejoA], [ids.nuevoA], 2)
  ids.campA2 = await campana(a, 'Campaña A tarde')
  ids.viejoA2 = await creativo(a, ids.campA2, 'Viejo A2', 'VALIDADA')
  ids.nuevoA2 = await creativo(a, ids.campA2, 'Nuevo A2', 'PENDIENTE')
  ids.tardeA = await vencido(a, ids.campA2, [ids.viejoA2], [ids.nuevoA2], 180)

  // Empresa B, a la vez: su cambio se hace en SU empresa.
  ids.campB = await campana(b, 'Campaña B')
  ids.viejoB = await creativo(b, ids.campB, 'Viejo B', 'VALIDADA')
  ids.nuevoB = await creativo(b, ids.campB, 'Nuevo B', 'PENDIENTE')
  ids.cambioB = await vencido(b, ids.campB, [ids.viejoB], [ids.nuevoB], 2)

  // Para las rutas: una campaña de A con un nuevo pendiente.
  ids.campRutas = await campana(a, 'Campaña rutas')
  ids.viejoR = await creativo(a, ids.campRutas, 'Viejo R', 'VALIDADA')
  ids.nuevoR = await creativo(a, ids.campRutas, 'Nuevo R', 'PENDIENTE')

  await arrancarServidor()
  ca = new Cliente()
  await ca.entrar(a.usuarioEmail, PASSWORD_DEMO)
  cb = new Cliente()
  await cb.entrar(b.usuarioEmail, PASSWORD_DEMO)
  cVend = new Cliente()
  await cVend.entrar('vendedor@prog-a.test', PASSWORD_DEMO)
}, 120_000)

afterAll(async () => {
  await pararServidor()
  await cerrarPool()
})

const manana = () => new Date(Date.now() + 24 * 3600_000).toISOString()

describe('las rutas', () => {
  it('el Dueño programa (201) y lo ve en la lista', async () => {
    const r = await ca.pedir(`/api/campanas/${ids.campRutas}/cambios-programados/`, {
      metodo: 'POST',
      cuerpo: { ejecutarEn: manana(), eliminar: [ids.viejoR], aprobar: [ids.nuevoR] },
    })
    expect(r.status, JSON.stringify(r.datos)).toBe(201)
    ids.programadoR = r.datos.id
    const l = await ca.pedir(`/api/campanas/${ids.campRutas}/cambios-programados/`)
    expect(l.status).toBe(200)
    expect(l.datos.map((c: { id: string }) => c.id)).toContain(ids.programadoR)
  })

  it('un COMERCIAL no programa (403)', async () => {
    const r = await cVend.pedir(`/api/campanas/${ids.campRutas}/cambios-programados/`, {
      metodo: 'POST',
      cuerpo: { ejecutarEn: manana(), eliminar: [ids.viejoR], aprobar: [ids.nuevoR] },
    })
    expect(r.status).toBe(403)
  })

  it('otra empresa no ve la lista, no programa y no cancela (404), y el cambio sigue PENDIENTE', async () => {
    const l = await cb.pedir(`/api/campanas/${ids.campRutas}/cambios-programados/`)
    expect(l.status).toBe(404)
    const p = await cb.pedir(`/api/campanas/${ids.campRutas}/cambios-programados/`, {
      metodo: 'POST',
      cuerpo: { ejecutarEn: manana(), eliminar: [ids.viejoR], aprobar: [ids.nuevoR] },
    })
    expect(p.status).toBe(404)
    const d = await cb.pedir(`/api/campanas/${ids.campRutas}/cambios-programados/${ids.programadoR}/`, {
      metodo: 'DELETE',
    })
    expect(d.status).toBe(404)
    expect((await estado(ids.programadoR)).estado).toBe('PENDIENTE')
  })

  it('la RLS de la tabla: con el rol de la app y la empresa B, el cambio de A no existe', async () => {
    const c = await poolTest().connect()
    try {
      await c.query('begin')
      await c.query('set local role spaces_app')
      await c.query(`select set_config('app.tenant_id', $1, true)`, [b.id])
      const r = await c.query(`select id from cambios_creativo_programados where id = $1`, [ids.programadoR])
      expect(r.rows).toEqual([])
      await c.query('rollback')
    } finally {
      c.release()
    }
  })

  it('el Dueño lo cancela', async () => {
    const d = await ca.pedir(`/api/campanas/${ids.campRutas}/cambios-programados/${ids.programadoR}/`, {
      metodo: 'DELETE',
    })
    expect(d.status, JSON.stringify(d.datos)).toBe(200)
    expect((await estado(ids.programadoR)).estado).toBe('CANCELADO')
  })
})

describe('a la hora, sin nadie: el barrido del servidor', () => {
  it('ejecuta el de A y el de B, cada uno en SU empresa', async () => {
    const listo = await esperar(
      async () => (await estado(ids.cambioA)).estado !== 'PENDIENTE' && (await estado(ids.cambioB)).estado !== 'PENDIENTE',
      150_000,
    )
    expect(listo, 'el barrido no corrió en 150 s').toBe(true)
    expect(await estado(ids.cambioA)).toMatchObject({ estado: 'HECHO' })
    expect(await estado(ids.cambioB)).toMatchObject({ estado: 'HECHO' })

    const crea = await poolTest().query(
      `select id, estatus_validacion, tenant_id from creatividades where id = any($1::uuid[])`,
      [[ids.viejoA, ids.nuevoA, ids.viejoB, ids.nuevoB]],
    )
    const por = new Map(crea.rows.map((r: { id: string }) => [r.id, r]))
    // El viejo se dio de baja (nunca se publicó: se borra) y el nuevo se aprobó.
    expect(por.has(ids.viejoA)).toBe(false)
    expect(por.has(ids.viejoB)).toBe(false)
    expect(por.get(ids.nuevoA)).toMatchObject({ estatus_validacion: 'VALIDADA', tenant_id: a.id })
    expect(por.get(ids.nuevoB)).toMatchObject({ estatus_validacion: 'VALIDADA', tenant_id: b.id })

    // En la bitácora de CADA empresa, a nombre de su Dueño.
    const acc = await poolTest().query(
      `select tenant_id, usuario_nombre from acciones where accion = 'Cambio de creativo programado hecho'`,
    )
    expect(acc.rows).toEqual(
      expect.arrayContaining([
        { tenant_id: a.id, usuario_nombre: (await duenoDe(a)).nombre },
        { tenant_id: b.id, usuario_nombre: (await duenoDe(b)).nombre },
      ]),
    )
  }, 180_000)

  it('el que iba 3 h tarde se DESCARTA sin tocar nada', async () => {
    expect(await estado(ids.tardeA)).toMatchObject({ estado: 'DESCARTADO' })
    const crea = await poolTest().query(
      `select id, estatus_validacion from creatividades where id = any($1::uuid[]) order by nombre`,
      [[ids.viejoA2, ids.nuevoA2]],
    )
    expect(crea.rows).toEqual([
      { id: ids.nuevoA2, estatus_validacion: 'PENDIENTE' },
      { id: ids.viejoA2, estatus_validacion: 'VALIDADA' },
    ])
  })
})
