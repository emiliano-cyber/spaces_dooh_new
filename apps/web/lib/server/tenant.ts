import 'server-only'
import { cache } from 'react'
import type { PoolClient } from 'pg'
import { cookies } from 'next/headers'
// Bootstrap del tenant: consultas RAW (sin GUC); fijarlo aquí recursaría (q -> tenantActual).
// Solo leen `tenants`, que NO tiene RLS. `usuarios` SÍ es fail-closed: ver la cabecera.
import { qRaw as q, qRaw1 as q1 } from './db'
import { usuarioActual } from './auth'
import { contextoFondo } from './contexto-fondo'
import { MONEDA_POR_OMISION, type Moneda } from '@/lib/i18n/dinero'
import { monedaDeLaInstancia } from './moneda-instancia'
import { IDIOMA_POR_OMISION, type Idioma } from '@/lib/i18n/idiomas'

// ============================================================================
//  lib/server/tenant.ts — Multi-tenant a nivel aplicación.
// ----------------------------------------------------------------------------
//  Cada organización (fila de `tenants`) es un CRM propio. Aísla la RLS fail-closed + FORCE
//  (rol de la app NOBYPASSRLS, ASSERT en `20260720_hard1_usuarios_rls.sql`) y, de 2.ª capa,
//  el `tenant_id` explícito. `usuarios` se lee por las `auth_*`: un qRaw directo da 0 filas.
//
//  El "tenant activo" de la request es:
//   • el del usuario en sesión, o
//   • un override por cookie (cambiar de CRM), permitido SOLO al super-admin de
//     la plataforma (el Dueño del tenant más antiguo).
// ============================================================================

export const TENANT_COOKIE = 'spaces_tenant_activo'

// Tenant de la plataforma = el más antiguo (el original). Su Dueño puede cambiar
// de CRM para administrar/mostrar las demás organizaciones.
export const tenantPlataforma = cache(async (): Promise<string | null> => {
  const r = await q1<{ id: string }>('select id from tenants order by creado_en asc limit 1')
  return r?.id ?? null
})

// Tenant activo de la request (memoizado). Null solo si no hay sesión.
export const tenantActual = cache(async (): Promise<string | null> => {
  // ADR 0048 · el PUNTO COMUN donde se fija la moneda de la instancia para el
  // servidor: casi toda peticion con sesion pasa por aqui antes de formatear un
  // importe. Va cacheada por proceso (`moneda-instancia.ts`): una consulta la
  // primera vez, ninguna despues.
  await monedaDeLaInstancia()
  // 07/12 · R2 · el trabajo SIN petición (cambio de creativo programado) trae
  // su empresa en `conEmpresa` (`contexto-fondo.ts`). Va ANTES que la sesión (y después de la moneda, que vale para los dos):
  // ahí no hay cookies ni usuario, y sin esto `q()` daría cero filas sin error.
  const fondo = contextoFondo()
  if (fondo) return fondo.tenant
  const u = await usuarioActual()
  if (!u) return null
  const override = cookies().get(TENANT_COOKIE)?.value
  if (override && u.rol === 'DUENO' && u.tenantId && u.tenantId === (await tenantPlataforma())) {
    const existe = await q1('select 1 from tenants where id = $1', [override])
    if (existe) return override
  }
  return u.tenantId
})

// ADR 0051 · Fase 3 — quién hace los cambios de esta petición (memoizado). Lo
// pasa `db.ts` a la base junto con el tenant, para que el historial de las
// propuestas (que lo escribe un trigger) sepa quién fue. Sale de la sesión: es
// la misma lectura que `tenantActual`, y `cache` hace que cueste una vez.
export const autorActual = cache(async (): Promise<{ id: string; nombre: string } | null> => {
  const fondo = contextoFondo()
  if (fondo) return fondo.autor
  const u = await usuarioActual()
  return u ? { id: u.id, nombre: u.nombre } : null
})

// ¿Esta instancia ya tiene alguna organización dentro? (F5.2)
//
// Es la condición que hace que el arranque sea DE UN SOLO USO: una instancia
// recién aprovisionada tiene la base vacía y puede crear su primera
// organización; en cuanto existe una, la puerta se cierra para siempre.
//
// Va aquí y no en el route porque el SQL vive en la capa de datos, y usa `q1`
// —que es `qRaw1`, ver la cabecera del archivo— porque en el arranque NO HAY
// sesión ni GUC de tenant que fijar: `tenants` está exenta de RLS fail-closed.
// Este es uno de los pocos sitios donde eso es lo correcto y no el fallo R2.
export async function hayAlgunTenant(): Promise<boolean> {
  return (await q1('select 1 from tenants limit 1')) !== null
}

// ¿El usuario en sesión puede cambiar de CRM? (super-admin de plataforma)
export async function puedeCambiarCrm(): Promise<boolean> {
  const u = await usuarioActual()
  if (!u || u.rol !== 'DUENO') return false
  return !!u.tenantId && u.tenantId === (await tenantPlataforma())
}

export interface TenantRow {
  id: string
  nombre: string
  slug: string
  creadoEn: string
}

export async function listarTenants(): Promise<TenantRow[]> {
  const rows = await q<any>('select id, nombre, slug, creado_en from tenants order by creado_en asc')
  return rows.map((r) => ({ id: r.id, nombre: r.nombre, slug: r.slug, creadoEn: r.creado_en }))
}

// Crea una organización (CRM) nueva. Si el slug choca, se le añade un sufijo.
// `config_negocio` es una fila POR TENANT desde el ADR 0011 (`db/schema.sql:643`):
// esta función no la crea; la crea quien da de alta, o `config-repo.ts` al leer.
//
// F5.1: acepta un `client` opcional para participar en la transacción del alta.
// Sin él, todo sigue como antes. La tarea no listaba este archivo, pero sin esto
// el INSERT de `tenants` quedaría FUERA de la transacción y no habría atomicidad
// ninguna: es la mitad que hay que poder deshacer.
//
// No se duplica la función. Duplicarla habría separado en dos sitios la lógica
// que resuelve el choque de slug, y ese es el error que `cuentas-controller.ts:36-40`
// documenta como «la forma segura de que las tres divergieran».
//
// ADR 0048: `moneda` es la de la INSTANCIA y se escribe AQUI, al nacer, porque
// despues la base no deja cambiarla. La decide `crearOrgConDueno` (la primera
// organizacion la elige; las demas heredan la de la instancia).
//
// ADR 0049: lo mismo con el idioma de los DOCUMENTOS (contrato y constancia).
// El tipo fue `IdiomaEnLaBase` mientras el CHECK solo admitia es/en/it (H2 de
// la ola 0 del portugues). Desde la migracion de P3 (20261105) la columna
// admite los cuatro, `IdiomaEnLaBase` ya no existe y el tipo vuelve a `Idioma`.
export async function crearTenant(
  nombre: string,
  slug: string,
  client?: PoolClient,
  moneda: Moneda = MONEDA_POR_OMISION,
  idiomaDocumentos: Idioma = IDIOMA_POR_OMISION,
): Promise<TenantRow> {
  const base = slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'crm'
  const uno = async (texto: string, params: unknown[]) =>
    client ? (await client.query(texto, params as any[])).rows[0] ?? null : await q1<any>(texto, params)
  let s = base
  for (let i = 2; i < 50; i++) {
    if (!(await uno('select 1 from tenants where slug = $1', [s]))) break
    s = `${base}-${i}`
  }
  const row = await uno(
    'insert into tenants (nombre, slug, moneda, idioma_documentos) values ($1,$2,$3,$4) returning id, nombre, slug, creado_en',
    [nombre.trim(), s, moneda, idiomaDocumentos],
  )
  return { id: row.id, nombre: row.nombre, slug: row.slug, creadoEn: row.creado_en }
}
