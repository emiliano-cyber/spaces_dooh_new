import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { recrearEsquema, cerrarPool, poolTest } from './db-e2e'
import { sembrarTenant, asegurarPermisos, PASSWORD_DEMO } from './semillas-e2e'
import { arrancarServidor, pararServidor, Cliente } from './servidor-e2e'

// ============================================================================
//  CAMBIO-ARTE · CAMBIAR EL ARTE EN CAMPAÑAS LARGAS (dueño, 01/12), contra
//  Postgres y Next reales.
// ----------------------------------------------------------------------------
//   1. Los recordatorios: programar, marcar hecho, reabrir, quitar. Fecha que
//      no existe → 400. Otra organización → 404 y no toca nada (R2).
//   2. El barrido avisa por la campana el día del cambio, una vez por día, y
//      deja de avisar cuando se marca hecho.
//   3. El historial: al reemplazar un creativo, la versión anterior queda con
//      sus fechas y su arte se puede ver con `?version=`. La versión de otra
//      organización no se sirve.
// ============================================================================

let alfa: Awaited<ReturnType<typeof sembrarTenant>>
let beta: Awaited<ReturnType<typeof sembrarTenant>>
let ca: Cliente
let cb: Cliente
let campanaId: string

// Un PNG de 1×1 de dos colores distintos: viejo y nuevo.
const PNG_ROJO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg=='
const PNG_AZUL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

beforeAll(async () => {
  await recrearEsquema()
  await asegurarPermisos()
  alfa = await sembrarTenant('arte-alfa')
  beta = await sembrarTenant('arte-beta')
  campanaId = (
    await poolTest().query(
      `insert into campanas (nombre, cliente_id, tipo_campana, fecha_inicio, fecha_fin, estado_comercial, tenant_id)
       values ('Larga', $1, 'OOH', current_date, current_date + 365, 'CONFIRMADA', $2) returning id`,
      [alfa.clienteId, alfa.id],
    )
  ).rows[0].id
  await arrancarServidor()
  ca = new Cliente()
  await ca.entrar(alfa.usuarioEmail, PASSWORD_DEMO)
  cb = new Cliente()
  await cb.entrar(beta.usuarioEmail, PASSWORD_DEMO)
}, 120_000)

afterAll(async () => {
  await pararServidor()
  await cerrarPool()
})

const ruta = (id = campanaId) => `/api/campanas/${id}/cambios-arte/`
const hoy = async () => (await poolTest().query(`select current_date::text as d`)).rows[0].d as string
const enDias = async (n: number) => (await poolTest().query(`select (current_date + $1::int)::text as d`, [n])).rows[0].d as string

describe('los recordatorios de cambio de arte', () => {
  it('programar, marcar hecho, reabrir y quitar', async () => {
    const fecha = await enDias(90)
    const r = await ca.pedir(ruta(), { cuerpo: { fecha, nota: '  Versión de verano  ' } })
    expect(r.status, JSON.stringify(r.datos)).toBe(201)
    expect(r.datos).toMatchObject({ fecha, nota: 'Versión de verano', hechoEn: null })
    const id = r.datos.id

    const h = await ca.pedir(`${ruta()}${id}/`, { metodo: 'PATCH', cuerpo: { hecho: true } })
    expect(h.status).toBe(200)
    expect(h.datos.hechoEn).not.toBeNull()
    expect((await ca.pedir(`${ruta()}${id}/`, { metodo: 'PATCH', cuerpo: { hecho: false } })).datos.hechoEn).toBeNull()

    expect((await ca.pedir(`${ruta()}${id}/`, { metodo: 'DELETE' })).status).toBe(200)
    expect((await ca.pedir(ruta())).datos.cambios).toEqual([])
  })

  it('NEGATIVO · una fecha que no existe, o sin «hecho», → 400', async () => {
    expect((await ca.pedir(ruta(), { cuerpo: { fecha: '2027-02-30' } })).status).toBe(400)
    expect((await ca.pedir(ruta(), { cuerpo: {} })).status).toBe(400)
    const id = (await ca.pedir(ruta(), { cuerpo: { fecha: await enDias(30) } })).datos.id
    expect((await ca.pedir(`${ruta()}${id}/`, { metodo: 'PATCH', cuerpo: {} })).status).toBe(400)
    await ca.pedir(`${ruta()}${id}/`, { metodo: 'DELETE' })
  })

  it('R2 · beta no ve, no crea, no marca y no borra en una campaña de alfa', async () => {
    const id = (await ca.pedir(ruta(), { cuerpo: { fecha: await enDias(10) } })).datos.id
    expect((await cb.pedir(ruta())).datos.cambios ?? []).toEqual([])
    expect((await cb.pedir(ruta(), { cuerpo: { fecha: await enDias(5) } })).status).toBe(404)
    expect((await cb.pedir(`${ruta()}${id}/`, { metodo: 'PATCH', cuerpo: { hecho: true } })).status).toBe(404)
    expect((await cb.pedir(`${ruta()}${id}/`, { metodo: 'DELETE' })).status).toBe(404)
    const fila = (await poolTest().query('select hecho_en from campana_cambios_arte where id = $1', [id])).rows[0]
    expect(fila).toEqual({ hecho_en: null })
    await ca.pedir(`${ruta()}${id}/`, { metodo: 'DELETE' })
  })
})

describe('el aviso', () => {
  const avisos = async () =>
    (
      await poolTest().query(
        `select titulo, detalle from notificaciones where tenant_id = $1 and titulo like '%arte%' order by creado_en`,
        [alfa.id],
      )
    ).rows

  it('el día del cambio avisa UNA vez por día, y hecho deja de avisar', async () => {
    await poolTest().query('delete from notificaciones where tenant_id = $1', [alfa.id])
    const id = (await ca.pedir(ruta(), { cuerpo: { fecha: await hoy() } })).datos.id
    await ca.pedir('/api/estado/')
    await ca.pedir('/api/estado/')
    expect(await avisos()).toEqual([{ titulo: 'Hoy toca cambiar el arte', detalle: 'Larga: cambiar el arte hoy' }])

    await poolTest().query('delete from notificaciones where tenant_id = $1', [alfa.id])
    await ca.pedir(`${ruta()}${id}/`, { metodo: 'PATCH', cuerpo: { hecho: true } })
    await ca.pedir('/api/estado/')
    expect(await avisos()).toEqual([])
    await ca.pedir(`${ruta()}${id}/`, { metodo: 'DELETE' })
  })

  it('lejos todavía no avisa; a 2 días avisa «próximo»', async () => {
    await poolTest().query('delete from notificaciones where tenant_id = $1', [alfa.id])
    const lejos = (await ca.pedir(ruta(), { cuerpo: { fecha: await enDias(30) } })).datos.id
    await ca.pedir('/api/estado/')
    expect(await avisos()).toEqual([])
    const cerca = (await ca.pedir(ruta(), { cuerpo: { fecha: await enDias(2) } })).datos.id
    await ca.pedir('/api/estado/')
    expect((await avisos()).map((a: any) => a.titulo)).toEqual(['Cambio de arte próximo'])
    for (const id of [lejos, cerca]) await ca.pedir(`${ruta()}${id}/`, { metodo: 'DELETE' })
  })
})

describe('el historial de versiones', () => {
  it('al reemplazar, la versión anterior queda con sus fechas y su arte se puede ver', async () => {
    const crea = (
      await poolTest().query(
        `insert into creatividades (campana_id, nombre, archivo_url, tenant_id, estatus_validacion, creado_en)
         values ($1, 'Invierno', $2, $3, 'VALIDADA', now() - interval '60 days') returning id`,
        [campanaId, PNG_ROJO, alfa.id],
      )
    ).rows[0].id
    const r = await ca.pedir(`/api/creatividades/${crea}/`, { metodo: 'PUT', cuerpo: { nombre: 'Verano', archivoUrl: PNG_AZUL, formato: 'PNG' } })
    expect(r.status, JSON.stringify(r.datos)).toBe(200)

    const h = (await ca.pedir(ruta())).datos.historial.find((x: any) => x.creatividadId === crea)
    expect(h.tramos.map((x: any) => [x.nombre, x.actual, x.hasta === null])).toEqual([
      ['Invierno', false, false],
      ['Verano', true, true],
    ])
    const vieja = h.tramos[0]
    expect(vieja.reemplazadoPor).not.toBeNull()
    // La vieja arrancó cuando se creó (hace 60 días) y terminó al reemplazarla.
    expect(Date.parse(vieja.hasta) - Date.parse(vieja.desde)).toBeGreaterThan(59 * 86_400_000)

    // El cliente de pruebas devuelve el cuerpo como texto (WHATWG): se compara
    // contra el PNG decodificado igual, con TextDecoder.
    const comoTexto = (dataUrl: string) => new TextDecoder().decode(Buffer.from(dataUrl.split(',')[1], 'base64'))
    const arteViejo = await ca.pedir(`/api/creativos/${crea}/arte/?version=${vieja.versionId}`)
    expect(arteViejo.status).toBe(200)
    expect(arteViejo.datos).toBe(comoTexto(PNG_ROJO))
    expect((await ca.pedir(`/api/creativos/${crea}/arte/`)).datos).toBe(comoTexto(PNG_AZUL))

    // R2 · beta no ve la versión de alfa.
    expect((await cb.pedir(`/api/creativos/${crea}/arte/?version=${vieja.versionId}`)).status).toBe(404)
  })

  it('reemplazar dos veces encadena las fechas: la segunda arranca donde acabó la primera', async () => {
    const crea = (
      await poolTest().query(
        `insert into creatividades (campana_id, nombre, archivo_url, tenant_id, estatus_validacion) values ($1, 'A', $2, $3, 'VALIDADA') returning id`,
        [campanaId, PNG_ROJO, alfa.id],
      )
    ).rows[0].id
    await ca.pedir(`/api/creatividades/${crea}/`, { metodo: 'PUT', cuerpo: { nombre: 'B', archivoUrl: PNG_AZUL, formato: 'PNG' } })
    await ca.pedir(`/api/creatividades/${crea}/`, { metodo: 'PUT', cuerpo: { nombre: 'C', archivoUrl: PNG_ROJO, formato: 'PNG' } })
    const { rows } = await poolTest().query(
      'select nombre, al_aire_desde, al_aire_hasta from creatividad_versiones where creatividad_id = $1 order by al_aire_hasta',
      [crea],
    )
    expect(rows.map((r) => r.nombre)).toEqual(['A', 'B'])
    expect(rows[1].al_aire_desde.toISOString()).toBe(rows[0].al_aire_hasta.toISOString())
  })
})
