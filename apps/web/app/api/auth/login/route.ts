import { NextResponse } from 'next/server'
import { qRaw1 as q1, qConTenant } from '@/lib/server/db'
import { verifyPassword, crearSesion, cookieSesion, cookieCsrf, nuevoCsrfToken, permisosDeRol } from '@/lib/server/auth'
import { limitar, consultar, olvidar, ipDe } from '@/lib/server/rate-limit'
import { respuestaError } from '@/lib/server/errores'
import { cookieIdiomaCuenta } from '@/lib/server/idioma-cuenta'
import { idiomaDeLaCuentaAlEntrar } from '@/lib/server/idioma-al-entrar'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Fallos por CUENTA (SEG-21OCT, 21/10). El límite por IP de abajo no frena a
// quien cambia de dirección —un /64 de IPv6 son millones—, así que contra el
// correo de una persona concreta no había tope. Éste cuenta solo los FALLOS, lo
// vacía un login correcto, y cuenta igual un correo que no existe: si no, el
// 429 diría qué correos tienen cuenta. Lo que cuesta, y se acepta: quien sabe
// el correo de alguien puede dejarle la CONTRASEÑA sin servir durante la
// ventana. Google y los códigos de recuperación no pasan por aquí.
const FALLOS_POR_CUENTA = 10
const VENTANA_CUENTA_MS = 15 * 60_000
const claveCuenta = (email: string) => `login:cuenta:${email.trim().toLowerCase()}`

function demasiados(retrySeg: number) {
  return NextResponse.json(
    { error: `Demasiados intentos. Espera ${retrySeg}s e intenta de nuevo.` },
    { status: 429, headers: { 'Retry-After': String(retrySeg) } },
  )
}

// POST /api/auth/login  { email, password } → set cookie + { usuario, permisos }
export async function POST(req: Request) {
  // Anti fuerza bruta: máx. 10 intentos por IP cada 5 minutos.
  const lim = limitar(`login:${ipDe(req)}`, 10, 5 * 60_000)
  if (!lim.ok) return demasiados(lim.retrySeg)
  let body: { email?: string; password?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Cuerpo inválido' }, { status: 400 })
  }
  const { email, password } = body
  // `typeof` y no solo `!email`: un `{"email":5}` llegaba hasta `claveCuenta`,
  // cuyo `.trim()` lanzaba FUERA del try de abajo, y Next contestaba un 500 sin
  // cuerpo — el mismo fallo que se corrigió el 30/09 con la base caída.
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    return NextResponse.json({ error: 'Correo y contraseña requeridos' }, { status: 400 })
  }
  // Se mira ANTES de verificar la contraseña: con la cuenta bloqueada, ni la
  // correcta entra, o el bloqueo solo frenaría al que se equivoca.
  const cuenta = consultar(claveCuenta(email), FALLOS_POR_CUENTA)
  if (!cuenta.ok) return demasiados(cuenta.retrySeg)

  // TODO lo que toca la base va dentro del try. El 2026-09-30, con Postgres
  // apagado, la consulta de abajo lanzaba fuera de cualquier try, la excepción
  // escapaba del handler y Next contestaba un 500 CON EL CUERPO VACÍO — que la
  // pantalla convertía en «Unexpected end of JSON input». `respuestaError` lo
  // traduce a un 503 con mensaje legible y sin detalles de la conexión.
  //
  // No cambia NADA de lo que se decide: credenciales inválidas siguen siendo
  // 401 con el mismo texto, y un fallo que no
  // sea de disponibilidad sigue siendo 500 (ahora con cuerpo): no entra nadie.
  try {
    return await entrar(email, password)
  } catch (e) {
    return respuestaError(e)
  }
}

async function entrar(email: string, password: string): Promise<NextResponse> {
  // Pre-sesión y pre-tenant: `usuarios` es fail-closed + FORCE, así que la
  // lectura va por la función SECURITY DEFINER acotada (una fila por correo).
  const u = await q1<{
    id: string; nombre: string; email: string; cargo: string | null
    rol: string; activo: boolean; password_hash: string | null; tenant_id: string
  }>(
    `select id, nombre, email, cargo, rol, activo, password_hash, tenant_id
       from auth_usuario_por_email($1)`,
    [email],
  )

  const ok = u && u.activo && (await verifyPassword(password, u.password_hash))
  if (!u || !ok) {
    limitar(claveCuenta(email), FALLOS_POR_CUENTA, VENTANA_CUENTA_MS)
    return NextResponse.json({ error: 'Correo o contraseña inválidos' }, { status: 401 })
  }
  olvidar(claveCuenta(email))

  // ─── `solo_google` YA NO CIERRA la entrada (26/11) ─────────────────────────
  // Hasta el 26/11 aquí se contestaba 403 a las cuentas marcadas `solo_google`
  // (ADR 0028 · B3): el Dueño entraba SOLO con Google y, si perdía esa cuenta,
  // le quedaban los códigos de recuperación. Decisión de Emiliano del 26/11:
  // «el dueño también debe de tener contraseña» y los códigos se quitan; quien
  // pierde el acceso usa «¿Olvidaste tu contraseña?» por correo. La columna se
  // queda en la base sin uso: quitarla sería una migración y no hace falta.
  //
  // El idioma preferido se lee aquí, con el tenant que devolvió la función y la
  // RLS puesta. Va DESPUÉS de verificar la contraseña: un intento fallido no
  // cuesta ni esta consulta. `usuarios.tenant_id` es NOT NULL; si llegara null,
  // `qConTenant` revienta y el login da 500 — no entra nadie hasta saber por qué.
  const [banderas] = await qConTenant<{ idioma_preferido: string | null }>(
    u.tenant_id,
    `select idioma_preferido from usuarios where id = $1 and tenant_id = $2`,
    [u.id, u.tenant_id],
  )

  const token = await crearSesion(u.id, 'password')
  const permisos = await permisosDeRol(u.rol)
  // El mismo valor para el cuerpo y para la cookie: ver `idioma-al-entrar.ts`.
  const idioma = await idiomaDeLaCuentaAlEntrar(banderas?.idioma_preferido)
  const res = NextResponse.json({
    usuario: { id: u.id, nombre: u.nombre, email: u.email, cargo: u.cargo, rol: u.rol, activo: u.activo },
    permisos,
    // El idioma de la cuenta, si está encendido. La pantalla de entrar lo usa
    // para saber si tiene que recargar: la navegación de Next no vuelve a pintar
    // el layout raíz, que es quien lleva el idioma.
    idioma,
  })
  res.cookies.set(cookieSesion(token))
  // La preferencia de la cuenta, atada a ESTA sesión. Sin preferencia la
  // borra: si alguien usó antes este navegador, su elección no se hereda.
  res.cookies.set(cookieIdiomaCuenta(token, idioma))
  // Emite el token anti-CSRF junto con la sesión (double-submit). El front lo
  // lee de esta cookie y lo reenvía en X-CSRF-Token; el middleware lo exige.
  res.cookies.set(cookieCsrf(nuevoCsrfToken()))
  return res
}
