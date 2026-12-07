import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { Pool } from 'pg'
import { poolTest, cerrarPool, URL_TEST } from './db-e2e'
import { vigilarPool } from './pool-e2e'

// ============================================================================
//  El esquema base NO trae la organización de nadie.
// ----------------------------------------------------------------------------
//  `db/schema.sql` sembraba el tenant 'RGB Catorce' / 'rgb'. En el modelo de
//  instancias soberanas eso significa que CADA instancia nueva —la de PIXELED,
//  la de Telcel, la de quien sea— nacía con la identidad de otro owner dentro,
//  y con su fila de `config_negocio` detrás. Es justo lo que el modelo existe
//  para evitar, y además rompe dos criterios del plan: el de F4.2 («ni una fila
//  de ningún owner») y el de F4.5 (los slugs de DEMO y de `spaces_prod` no
//  pueden compartir ninguno; con el seed, `rgb` estaba en las dos listas).
//
//  Lo que se fija aquí:
//
//    1. Una base recién nacida sale con CERO organizaciones y cero config.
//    2. La receta completa (rol de app → `schema.sql` → runner) sigue en pie:
//       aplica todas las migraciones, deja el mismo número de tablas y la
//       segunda corrida no aplica nada.
//    3. El arranque (`bootstrap-auth.mjs`) CREA la organización de la instancia
//       en vez de heredarla, y sigue abortando ruidosamente cuando lo que falta
//       es algo de verdad — que es la decisión T-01b (13/08) y no se negocia:
//       el no-op silencioso ya costó un despliegue entero.
//
//  El tenant 'rgb' no desaparece del proyecto: vive en
//  `db/semilla-desarrollo.sql`, que NO viaja en la imagen (`Dockerfile:94`
//  copia `schema.sql` y `db/migrations`, y nada más).
// ============================================================================

const RAIZ = join(process.cwd(), '..', '..')
const DIR_MIGRACIONES = join(RAIZ, 'db', 'migrations')
const BASE = 'spaces_sin_owner_e2e'

function urlDe(base: string): string {
  const u = new URL(URL_TEST)
  u.pathname = `/${base}`
  return u.toString()
}

// Las de ESQUEMA del directorio, contadas aquí y no con la función del runner:
// si la expectativa saliera del código que se prueba, no diría nada.
function migracionesDeEsquema(): string[] {
  return readdirSync(DIR_MIGRACIONES)
    .filter((f) => f.endsWith('.sql'))
    .filter((f) => {
      const primera = readFileSync(join(DIR_MIGRACIONES, f), 'utf8').split('\n')[0]
      return !/^--\s*@tipo:\s*datos/i.test(primera)
    })
    .sort()
}

function correrRunner(args: string[] = []) {
  return spawnSync(process.execPath, [join('scripts', 'migrar.mjs'), ...args], {
    cwd: RAIZ,
    env: { ...process.env, DATABASE_URL: urlDe(BASE) },
    encoding: 'utf8',
  })
}

// El bootstrap se ejecuta como PROCESO, igual que lo hará el aprovisionamiento:
// lo que hay que probar incluye su código de salida, que es lo único que mira
// un `set -e`.
function correrBootstrap(vars: Record<string, string | undefined>) {
  const env: NodeJS.ProcessEnv = { ...process.env, DATABASE_URL: urlDe(BASE), ...vars }
  for (const [k, v] of Object.entries(vars)) if (v === undefined) delete env[k]
  return spawnSync(process.execPath, [join('scripts', 'bootstrap-auth.mjs')], {
    cwd: join(RAIZ, 'apps', 'web'),
    env,
    encoding: 'utf8',
  })
}

const ORG = { ORG_SLUG: 'instancia-nueva', ORG_NOMBRE: 'Instancia Nueva SA' }
const ADMIN = { ADMIN_EMAIL: 'duena@instancia-nueva.mx', ADMIN_NOMBRE: 'Duena de la instancia' }

async function contar(pool: Pool, sql: string): Promise<number> {
  return (await pool.query(`select count(*)::int as n ${sql}`)).rows[0].n
}

describe('el esquema base no trae la organización de nadie', () => {
  let pool: Pool
  let trasEsquema: { tenants: number; config: number }
  let primera: ReturnType<typeof correrRunner>
  let segunda: ReturnType<typeof correrRunner>
  let trasMigrar: { tenants: number; tablas: number }

  beforeAll(async () => {
    const admin = poolTest()
    if (!BASE.endsWith('_e2e')) throw new Error('la base desechable debe acabar en _e2e')
    await admin.query(`drop database if exists ${BASE} with (force)`)
    await admin.query(`create database ${BASE}`)
    pool = new Pool({ connectionString: urlDe(BASE), max: 2 })
    vigilarPool(pool, BASE)

    // El prólogo real de una instancia: rol de app → `schema.sql`. El rol va
    // PRIMERO porque `20260729_licencias_permisos.sql:96-97` aborta si no
    // encuentra ninguno (mismo motivo que `db-e2e.ts:129-133`).
    await pool.query(readFileSync(join(RAIZ, 'db', 'dev-rol-app.sql'), 'utf8'))
    await pool.query(readFileSync(join(RAIZ, 'db', 'schema.sql'), 'utf8'))
    trasEsquema = {
      tenants: await contar(pool, 'from tenants'),
      config: await contar(pool, 'from config_negocio'),
    }

    primera = correrRunner(['--instalacion-nueva'])
    trasMigrar = {
      tenants: await contar(pool, 'from tenants'),
      tablas: await contar(
        pool,
        `from information_schema.tables
          where table_schema = 'public' and table_type = 'BASE TABLE'`,
      ),
    }
    segunda = correrRunner()
  }, 180_000)

  afterAll(async () => {
    if (pool) await pool.end()
    await poolTest().query(`drop database if exists ${BASE} with (force)`)
    await cerrarPool()
  })

  it('tras `schema.sql` no hay ninguna organización ni su configuración', () => {
    // El hallazgo que motivó esta prueba, en su día: salían 1 y 1 —'RGB
    // Catorce' y su fila de `config_negocio`—, sembradas por un `insert into
    // tenants` y un `update config_negocio … where slug='rgb'` que `schema.sql`
    // traía hasta el 19/08. Hoy en su lugar hay el comentario que explica por
    // qué ya no están (`db/schema.sql:598-611`) y el `insert` genérico de
    // `config_negocio` (`:663-665`), que sin organizaciones no inserta nada.
    expect(trasEsquema).toEqual({ tenants: 0, config: 0 })
  })

  it('la receta completa sigue aplicando todas las migraciones y sale 0', () => {
    expect(primera.stderr).toBe('')
    expect(primera.status).toBe(0)
    expect(primera.stdout).toContain(`${migracionesDeEsquema().length} aplicadas`)
  })

  it('y deja las 46 tablas, sin que ninguna organización se haya colado', () => {
    // 46 es la cuenta medida el 2026-09-23 sobre la receta completa. Si cambia,
    // es porque una migración nueva añadió tabla: se actualiza a conciencia.
    //
    // Historia de la cifra, que es lo que la hace útil:
    //   · 39 el 2026-08-19, la primera medición.
    //   · 40 el 2026-09-07: `20260907_codigos_recuperacion.sql` añade
    //     `codigos_recuperacion` (ADR 0028). Esta prueba fue lo que lo delató, y
    //     era justo su trabajo.
    //   · 43 el 2026-09-17: `20260917_entidades_fiscales.sql` añade TRES —
    //     `entidades_fiscales`, `entidad_roles` y `catalogo_roles_entidad`, el
    //     catálogo de razones sociales propias del owner. Otra vez fue esta
    //     prueba la que lo delató, y otra vez era su trabajo.
    //   · 44 el 2026-09-18: `20260918_consumos_energia.sql` añade
    //     `consumos_energia`, el recibo de luz por predio y mes. Van CUATRO
    //     veces que esta prueba delata una tabla nueva antes que nadie, y esta
    //     vez lo hizo sobre un árbol donde se habían fusionado dos ramas que no
    //     se vieron entre sí — que es justo cuando algo se cuela.
    //   · 45 el 2026-09-21: `20260921_actualizaciones_instancia.sql` añade
    //     `actualizaciones_instancia` (ADR 0037), el buzón de la instancia entre
    //     la app y el actualizador. Quinta vez que esta prueba delata la tabla
    //     nueva antes que nadie.
    //   · 46 el 2026-09-23: `20260923_tickets.sql` añade `tickets` (ADR 0038),
    //     los tickets de soporte que el cliente escribe desde su instancia y
    //     que el panel del PADRE jala. Sexta vez que esta prueba delata la
    //     tabla nueva antes que nadie.
    //   · 49 el 2026-09-28: `20260928_rejilla_franja_temporada.sql` añade TRES
    //     —`franjas_horarias`, `temporadas` y `sitio_tarifas`—, la rejilla de
    //     precios del ADR 0039 (Fase 1). Séptima vez que esta prueba delata las
    //     tablas nuevas antes que nadie, y la primera en la que el aviso llegó
    //     de la corrida completa y no de leer el diff: las unitarias y las 14
    //     e2e propias de la tarea estaban todas en verde.
    //   · 52 el 2026-09-28: `20260928_codigo_promocional.sql` anade DOS
    //     --`codigos_promocionales` y `canjes_codigo`--, el codigo promocional
    //     del ADR 0039 (Fase 3). Octava vez que esta prueba delata las tablas
    //     nuevas antes que nadie.
    //   · 55 el 2026-09-28: `20260928_paquete_cerrado.sql` anade TRES
    //     --`paquetes`, `paquete_sitios` y `paquete_aplicaciones`--, el paquete
    //     cerrado del ADR 0039 (Fase 4). Novena vez.
    //   · 57 el 2026-09-29: `20260930_captacion.sql` anade DOS --`prospectos` y
    //     `prospecto_avances`--, la bitacora de captacion (CAP-01). Decima vez, y
    //     otra vez desde la corrida completa: las 33 e2e propias de la tarea y
    //     las 2791 unitarias estaban en verde.
    //   · 58 el 2026-10-06: `20261008_cobranza_abonos.sql` anade
    //     `cobranza_abonos`, cada pago de un cliente con su fecha (ADR 0046).
    //     Undecima vez, y otra vez desde la corrida completa: las 16 e2e
    //     propias de la tarea estaban en verde.
    //   · 59 el 2026-10-07: `20261010_contrato_cambios.sql` anade
    //     `contrato_cambios`, el historial de cambios de un contrato de
    //     arrendamiento con quien los propuso (CONTRATO-CAMBIOS). Duodecima
    //     vez, y otra vez desde la corrida completa: las 9 e2e propias de la
    //     tarea estaban en verde.
    //   · 60 el 2026-10-21: `20261021_notificaciones_por_usuario.sql` anade
    //     `notificaciones_usuario`, lo que cada persona hizo con cada aviso de la
    //     campanita (NOTIF-USUARIO). Decimotercera vez, y otra vez desde la
    //     corrida completa del CI: las 17 e2e propias de la tarea estaban en
    //     verde (run 39656217384).
    //   · 64 el 2026-10-22: `20261022_comercial_negociacion.sql` anade CUATRO
    //     --`prospecto_contactos`, `prospecto_ofertas`, `prospecto_competencia`
    //     y `prospecto_notas`--, Comercial negociacion encima de `prospectos`
    //     (NEG-01). Esta vez se subio a la vez que la migracion, no despues de
    //     que el CI lo cazara.
    //   · 65 el 2026-10-23: `20261023_contrato_versiones_firmadas.sql` anade
    //     `contrato_versiones_firmadas`, cada version firmada de un contrato
    //     que se archivo al editarlo o reenviarlo a firma
    //     (CONTRATO-FIRMADO-EDITABLE). Subido a la vez que la migracion.
    //   · 66 el 2026-10-29: `20261029_campana_extensiones.sql` anade
    //     `campana_extensiones`, cada extension de una campana con el contrato
    //     firmado que la respalda (EXT-CONTRATO). Subido a la vez que la
    //     migracion; aqui no hay Postgres, lo confirma el CI.
    //   · 67 el 2026-11-10: `20261110_idiomas_del_servidor.sql` anade
    //     `apariencia_instancia`, los idiomas que ofrece el servidor elegidos
    //     con un boton desde Administracion (IDIOMAS-SERVIDOR). Subido a la vez
    //     que la migracion.
    //   · 68 el 2026-11-12: `20261112_avisos_por_canal.sql` anade
    //     `avisos_usuario`, que avisos quiere cada quien por correo (y,
    //     sembrado, por WhatsApp) (AVISOS-CANAL). Esta prueba lo delato en la
    //     corrida de las e2e de base, con las 15 propias de la tarea en verde.
    //   · 71 el 2026-11-17: `20261117_crm_oportunidades.sql` anade TRES
    //     --`oportunidades`, `oportunidad_actividades` y `propuesta_cambios`--,
    //     el CRM comercial del ADR 0051 (Fase 2). Subido a la vez que la
    //     migracion.
    //   · 72 el 2026-11-18: `20261118_envios_creativo_cliente.sql` anade
    //     `envios_creativo_cliente`, la sala de espera del creativo que manda
    //     el cliente por la liga (ENVIO-CLIENTE). Subido a la vez que la
    //     migracion.
    //   · 73 el 2026-11-18: `20261118_imprentas_y_requisitos.sql` anade
    //     `imprentas`, cada proveedor de impresion con sus requisitos de arte
    //     (IMP-REQ). Subido a la vez que la migracion.
    //   · 76 el 2026-11-19: `20261119_vallas_esqueleto.sql` anade TRES
    //     --`vallas`, `vallas_grupos` y `competencia_categorias`--, el
    //     esqueleto del modulo Vallas. Subido a la vez que la migracion.
    //   · 78 el 2026-11-26: `20261126_vallas_venta_por_valla.sql` anade DOS
    //     --`propuesta_item_vallas` y `reserva_vallas`--, la venta por valla.
    //   · 80 el 2026-12-01: `20261201_cambios_de_arte.sql` anade DOS
    //     --`campana_cambios_arte` y `creatividad_versiones`--, el recordatorio
    //     de cambio de arte y el historial de creativos (CAMBIO-ARTE).
    //     Las dos se hicieron sin Docker y esta cifra se quedo en 76: lo cazo
    //     el CI de la v0.12.17 (02/12), con 1564 e2e en verde y solo esta roja.
    //   · 81 el 2026-12-02: `20261128_sitio_excepciones.sql` anade
    //     `sitio_excepciones` (SITIO-EXCEPCIONES). Escrita el 26/11 en una
    //     rama aparte y fusionada el 02/12; subido en la misma integracion.
    //   · 82 el 2026-12-07: `20261207_cambios_creativo_programados.sql` anade
    //     `cambios_creativo_programados` (el cambio de creativo a una hora).
    //     Esta vez la cazo la e2e local con Postgres portatil, antes del commit.
    expect(trasMigrar.tablas).toBe(82)
    // Lo que de verdad importa: ni las migraciones resucitan al owner.
    expect(trasMigrar.tenants).toBe(0)
  })

  it('una instancia nueva nace PIDIENDO la contrasena en los cambios sensibles', async () => {
    // `tenants.exigir_reautenticacion` decide si `exigirDesbloqueo()`
    // (`lib/server/cambios.ts:199-210`) pide la contraseña o deja pasar. Nació
    // con `default false` en `20260804_reautenticacion_individual.sql:34`, y
    // **nada en las semillas ni en el aprovisionamiento lo toca**: cada
    // instancia nueva arrancaba con el candado abierto.
    //
    // Eso deja OCHO rutas sensibles sin pedir nada, y tres de ellas mueven
    // dinero: `campanas/[id]/facturar`, `cobranzas/[id]/pagar` y
    // `pagos-renta/[id]/pagar`. El permiso del rol sigue aplicando —no es que
    // pueda facturar cualquiera— pero nadie comprueba que quien está al teclado
    // sea de verdad esa persona y no alguien que encontró la sesión abierta.
    //
    // ─── Por qué el DEFAULT y no un `update` ─────────────────────────────────
    // Encenderlo en las bases de hoy no sirve para la flota: una instancia nace
    // de `schema.sql` + migraciones, así que hereda el DEFAULT y no los datos de
    // nadie. Cambiarlo aquí es lo único que hace que la decisión dure.
    //
    // Sigue siendo un interruptor: el Dueño que no quiera la fricción lo apaga.
    // Lo que cambia es la polaridad — se apaga a propósito en vez de encenderse
    // a propósito, que es lo que el ADR 0009 pretendía.
    //
    // Y la fricción es menor de lo que suena: el desbloqueo dura
    // `DESBLOQUEO_MINUTOS = 15` (`cambios.ts:49`), así que facturar diez
    // campañas seguidas pide la contraseña UNA vez.
    const r = await pool.query<{ def: string | null }>(
      `select pg_get_expr(d.adbin, d.adrelid) as def
         from pg_attrdef d
         join pg_class c on c.oid = d.adrelid
         join pg_attribute a on a.attrelid = d.adrelid and a.attnum = d.adnum
        where c.relname = 'tenants' and a.attname = 'exigir_reautenticacion'`,
    )
    expect(r.rows[0]?.def, 'la columna no tiene DEFAULT').toBeTruthy()
    expect(r.rows[0]?.def).toMatch(/true/)
  })

  it('la segunda corrida del runner no aplica nada', () => {
    expect(segunda.status).toBe(0)
    expect(segunda.stdout).toMatch(/0 aplicadas/)
  })

  // ── El arranque ──────────────────────────────────────────────────────────

  it('el arranque aborta si no le dicen de quién es la instancia', async () => {
    // Mismo criterio que con `DATABASE_URL` (T-02): un bootstrap que adivina la
    // identidad del owner es como uno que adivina la base. Y sin defaults: un
    // default aquí es precisamente el tenant horneado que esta tarea retira.
    const r = correrBootstrap({ ...ADMIN, ORG_SLUG: undefined, ORG_NOMBRE: undefined })
    expect(r.status).toBe(1)
    expect(r.stderr).toContain('ORG_SLUG')
    expect(r.stderr).toContain('ORG_NOMBRE')
    expect(r.stderr).not.toMatch(/^\s+at /m)
    expect(await contar(pool, 'from tenants')).toBe(0)
  })

  it('el arranque CREA la organización y su Dueño, sin heredar ninguna', async () => {
    const r = correrBootstrap({ ...ORG, ...ADMIN })
    expect(r.stderr).toBe('')
    expect(r.status).toBe(0)

    const { rows } = await pool.query('select nombre, slug from tenants')
    expect(rows).toEqual([{ nombre: ORG.ORG_NOMBRE, slug: ORG.ORG_SLUG }])

    const u = await pool.query(
      `select u.email, u.rol from usuarios u
         join tenants t on t.id = u.tenant_id where t.slug = $1`,
      [ORG.ORG_SLUG],
    )
    expect(u.rows).toEqual([{ email: ADMIN.ADMIN_EMAIL, rol: 'DUENO' }])
    // Y los permisos por rol, que es la otra mitad del bootstrap.
    expect(await contar(pool, 'from rol_permisos')).toBeGreaterThan(0)
  }, 60_000)

  it('correrlo dos veces no crea una segunda organización', async () => {
    const r = correrBootstrap({ ...ORG, ...ADMIN })
    expect(r.status).toBe(0)
    expect(await contar(pool, 'from tenants')).toBe(1)
    expect(await contar(pool, 'from usuarios')).toBe(1)
  }, 60_000)

  it('sigue abortando cuando la organización no llega a existir de verdad', async () => {
    // El guard de T-01b, que NO se puede perder: esa forma de insert
    // (`insert … select … from tenants where slug = $`) afecta 0 filas y
    // termina CON ÉXITO si la organización no está. El operador creería que
    // sembró y la base quedaría sin usuario — el no-op silencioso de R2.
    //
    // Se fabrica con un trigger que se traga el insert sin dar error, que es la
    // forma barata de reproducir «la organización no quedó creada».
    await pool.query(`create or replace function tragarse_insert() returns trigger
                        language plpgsql as $$ begin return null; end $$`)
    await pool.query(`create trigger tragarse_insert before insert on tenants
                        for each row execute function tragarse_insert()`)
    await pool.query('delete from usuarios')
    await pool.query('delete from tenants')
    try {
      const r = correrBootstrap({ ...ORG, ...ADMIN, ORG_SLUG: 'fantasma' })
      expect(r.status).toBe(1)
      expect(r.stderr).toContain('fantasma')
      expect(r.stderr).not.toMatch(/^\s+at /m)
      expect(await contar(pool, 'from usuarios')).toBe(0)
    } finally {
      await pool.query('drop trigger if exists tragarse_insert on tenants')
      await pool.query('drop function if exists tragarse_insert()')
    }
  }, 60_000)
})
