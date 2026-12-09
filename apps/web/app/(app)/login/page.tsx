'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogIn, UserPlus, Mail, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/demo/ui/Button'
import { SpaceOsMark } from '@/components/demo/ui/SpaceOsMark'
import { apiLogin } from '@/lib/auth-real'
import { landingDeRol } from '@/lib/data/client'
import { esEmailValido } from '@/lib/validacion'
import { motivoPassword } from '@/lib/password'
import { useIdioma } from '@/lib/i18n/contexto'
import { avisoDeEnlaceEnviado, mensajeDeAcceso } from '@/lib/i18n/errores-acceso'
import { SelectorIdioma } from '@/components/demo/ui/SelectorIdioma'
import type { ClaveTexto } from '@/lib/i18n/diccionario'
import { cambiaIdiomaAlEntrar } from '@/lib/i18n/idiomas'

const inputCls =
  'h-10 w-full rounded border border-border-strong bg-surface px-3 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent'

type Modo = 'login' | 'signup' | 'forgot'

// Recuperar contraseña se apaga con NEXT_PUBLIC_RECUPERAR_PASSWORD=0 en el
// `.env` del SERVIDOR. Motivo: sin correo configurado el usuario recibe «revisa
// tu bandeja» y no le llega nada — peor que no ofrecerlo.
//
// Desde el 26/11 NO se lee aquí: Next hornea en el build cualquier
// `process.env.NEXT_PUBLIC_…` de un componente de cliente, y la imagen se
// construye sin `.env`, así que el botón salía de fábrica ENCENDIDO en todas
// las instancias mientras su servidor, con la bandera en 0, contestaba 503. Se
// pregunta a /api/auth/metodos/, como «Crear cuenta» y Google.

// El auto-registro público («Crear cuenta») YA NO se lee aquí con `process.env`.
// Se leía como `NEXT_PUBLIC_AUTOREGISTRO !== '0'` y esta página SE PRERRENDERIZA
// en el build: el HTML salía de fábrica con el botón dentro, y ningún `.env`
// podía quitarlo. Resultado medido en la imagen de F2.5: el botón se pintaba y
// al pulsarlo el servidor contestaba 503. Ahora se pregunta al servidor, igual
// que la de Google — ver `autoregistroDisponible` más abajo.

// Acceso con Google (ADR 0012). Igual que la de arriba, no se lee con
// `process.env` aquí: `GOOGLE_OAUTH` no lleva prefijo NEXT_PUBLIC_, justamente
// para que apagarla no exija recompilar. Así que el botón se pinta según lo que
// responda el servidor en /api/auth/metodos/.
const RUTA_GOOGLE = '/spaces-dooh/api/auth/google/inicio/'

// El callback devuelve un CÓDIGO en `?google=…`, nunca el texto del error: lo
// que llega por la URL no se interpola en la página. Aquí se traduce contra una
// lista cerrada, y un código desconocido cae en el mensaje genérico en vez de
// pintarse tal cual.
//
// I18N-01: la lista dejó de guardar el TEXTO y ahora guarda la CLAVE. El cierre
// sigue siendo el mismo —un código que no esté aquí no pinta nada que venga de
// la URL— y además el mensaje sale en el idioma de quien mira.
const MOTIVOS_GOOGLE: Record<string, ClaveTexto> = {
  no_disponible: 'login.google.error.no_disponible',
  cancelado: 'login.google.error.cancelado',
  invalido: 'login.google.error.invalido',
  no_registrado: 'login.google.error.no_registrado',
  inactivo: 'login.google.error.inactivo',
  ya_vinculada: 'login.google.error.ya_vinculada',
}

export default function LoginPage() {
  const router = useRouter()
  // I18N-01. El idioma ya viene resuelto desde el servidor (layout raíz), así
  // que el primer render de esta página sale en el idioma correcto: no hay un
  // segundo pase que cambie el texto delante de quien mira.
  const { t, idioma, disponibles } = useIdioma()
  const [modo, setModo] = useState<Modo>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [organizacion, setOrganizacion] = useState('')
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [enlaceDev, setEnlaceDev] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [googleDisponible, setGoogleDisponible] = useState(false)
  const [autoregistroDisponible, setAutoregistroDisponible] = useState(false)
  // Sin botón hasta que el servidor diga que sí: si /metodos falla, no se
  // ofrece algo que podría acabar en un 503.
  const [recuperarDisponible, setRecuperarDisponible] = useState(false)

  // Se pregunta al servidor porque ninguna de las dos banderas viaja al cliente
  // (ver RUTA_GOOGLE arriba). Empiezan en `false`: si la consulta falla, NO se
  // pinta el botón. Al revés —optimista— se ofrecería una entrada que responde
  // 503, y el usuario se quedaría culpando a su cuenta.
  //
  // Las dos salen de la MISMA llamada a propósito: son la misma pregunta —«qué
  // ofrece este despliegue»— y partirla en dos peticiones solo añadiría un
  // estado intermedio en el que la pantalla se contradice a sí misma.
  useEffect(() => {
    let vivo = true
    fetch('/spaces-dooh/api/auth/metodos/')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!vivo) return
        if (d?.google === true) setGoogleDisponible(true)
        if (d?.autoregistro === true) setAutoregistroDisponible(true)
        if (d?.recuperar === true) setRecuperarDisponible(true)
      })
      .catch(() => {
        /* sin botón, que es el estado seguro */
      })
    return () => {
      vivo = false
    }
  }, [])

  // Con sesión válida, /login no debe enseñar el formulario: se va a donde
  // aterriza ese rol (INC-08 del plan de incidencias).
  //
  // Se VALIDA la sesión contra el servidor en vez de redirigir desde el
  // middleware por la mera presencia de la cookie, y no es celo de más: una
  // cookie caducada seguiría estando ahí —`/api/auth/me` responde 401 pero NO
  // la borra—, así que el middleware mandaría a /inicio, el AuthGate rebotaría
  // a /login por no haber sesión, y el middleware otra vez a /inicio. Bucle
  // infinito, y del que se nota en producción y no en una prueba.
  //
  // El coste es que el formulario se ve un instante antes de redirigir. Es el
  // caso raro —quien llega aquí con sesión suele venir de un enlace viejo— y es
  // preferible a arriesgar el bucle o a dejar en blanco el caso normal.
  useEffect(() => {
    let vivo = true
    fetch('/spaces-dooh/api/auth/me/')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (vivo && d?.usuario?.rol) router.replace(landingDeRol(d.usuario.rol))
      })
      .catch(() => {
        /* sin sesión o sin red: se queda el formulario, que es lo correcto */
      })
    return () => {
      vivo = false
    }
  }, [router])

  // Mensaje de vuelta del callback de Google, si lo hay. Se lee una sola vez y
  // se limpia de la barra de direcciones: dejarlo ahí haría que recargar
  // reprodujera un error que ya no corresponde a nada.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    const motivo = p.get('google')
    if (!motivo) return
    setError(t(MOTIVOS_GOOGLE[motivo] ?? 'login.google.error.generico'))
    p.delete('google')
    const q = p.toString()
    window.history.replaceState({}, '', window.location.pathname + (q ? `?${q}` : ''))
  }, [t])

  const esSignup = modo === 'signup'
  const esForgot = modo === 'forgot'

  function cambiarModo(m: Modo) {
    setModo(m)
    setError(null)
    setAviso(null)
    setEnlaceDev(null)
    // La contraseña NO se arrastra entre formularios: tecleada para entrar, se
    // reenviaba precargada al alta y se registraban cuentas con la contraseña
    // real de otra organización. El correo sí se conserva al ir a "recuperar"
    // (ahí es la conveniencia esperada), pero no al ir al alta.
    setPassword('')
    if (m === 'signup') setEmail('')
  }

  async function entrar(mail: string, pass: string) {
    const { usuario, idioma: idiomaCuenta } = await apiLogin(mail.trim(), pass)
    // La cuenta pide OTRO idioma (IDIOMA-USUARIO, 03/11): carga completa, porque
    // `router.push` no vuelve a pintar el layout raíz, que es quien lo lleva, y
    // la aplicación seguiría en el idioma de esta pantalla hasta recargar. Sin
    // preferencia —o con la misma—, la navegación suave de siempre.
    if (cambiaIdiomaAlEntrar(idiomaCuenta, idioma, disponibles)) {
      window.location.assign(`/spaces-dooh${landingDeRol(usuario.rol)}/`)
      return
    }
    router.push(landingDeRol(usuario.rol))
  }

  async function onSubmit() {
    setError(null)
    setAviso(null)
    // Recuperar contraseña: envía el enlace y muestra un aviso genérico.
    if (esForgot) {
      if (!esEmailValido(email)) { setError(t('validacion.email')); return }
      setEnviando(true)
      try {
        const r = await fetch('/spaces-dooh/api/auth/forgot/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim() }),
        })
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error((d as { error?: string }).error ?? t('login.error.enviar-enlace'))
        // OJO: `d.mensaje` lo escribe el SERVIDOR y llega en español. El texto
        // traducido es solo el respaldo de cuando no manda ninguno. Ver el
        // apartado de mensajes de servidor en el informe I18N-01.
        // Fuera del espanol (italiano e ingles), el del diccionario: ver
        // `avisoDeEnlaceEnviado`.
        setAviso(avisoDeEnlaceEnviado((d as { mensaje?: string }).mensaje, idioma))
        setEnlaceDev((d as { enlaceDev?: string }).enlaceDev ?? null)
      } catch (e) {
        setError(e instanceof Error ? mensajeDeAcceso(e.message, idioma) : t('login.error.enviar-enlace'))
      }
      setEnviando(false)
      return
    }

    if (esSignup && !esEmailValido(email)) { setError(t('validacion.email')); return }
    setEnviando(true)
    try {
      if (esSignup) {
        const r = await fetch('/spaces-dooh/api/signup/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ organizacion: organizacion.trim(), nombre: nombre.trim(), email: email.trim(), password }),
        })
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error((d as { error?: string }).error ?? t('login.error.crear-cuenta'))
      }
      await entrar(email, password)
    } catch (e) {
      // Ola 5: el texto de las rutas de acceso llega en español (no pasan por
      // respuestaError); se pinta en el idioma de la pantalla.
      setError(e instanceof Error ? mensajeDeAcceso(e.message, idioma) : esSignup ? t('login.error.crear-cuenta') : t('login.error.iniciar-sesion'))
      setEnviando(false)
    }
  }

  // La MISMA función que corre el servidor (`lib/password.ts`), no una copia a
  // ojo: aquí se pedían 6 caracteres mientras el servidor exigía 8 con letra y
  // número, así que el formulario dejaba pulsar «Crear cuenta» para devolver un
  // 400. En la primera pantalla de un registro abierto a internet.
  // El MOTIVO (un codigo), no la frase: `lib/password.ts` la devuelve en
  // espanol porque la comparte el servidor. Aqui se traduce.
  const motivoError = esSignup ? motivoPassword(password) : null
  const errorPassword = motivoError ? t(`password.${motivoError}` as ClaveTexto) : null
  const puedeEnviar = esForgot
    ? !!email.trim()
    : esSignup
      ? !!organizacion.trim() && !!nombre.trim() && !!email.trim() && !errorPassword
      : email && password

  // Las tres claves siguen el nombre del modo (`login` | `signup` | `forgot`),
  // asi que el ternario triple de antes desaparece. `diccionario.test.ts`
  // comprueba que las seis existan en los dos idiomas.
  const titulo = t(`login.titulo.${modo}` as ClaveTexto)
  const subtitulo = t(`login.subtitulo.${modo}` as ClaveTexto)

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2.5">
          <SpaceOsMark className="h-9 w-9 shrink-0" />
          <div className="leading-tight">
            <div className="demo-wordmark text-lg text-ink">Space OS</div>
            {/* Aquí decía «RGB Catorce S de RL de CV (PIXELED)» (M5). El login es
                PRE-sesión: todavía no se sabe de qué organización eres, así que
                no hay ningún nombre correcto que poner — y poner el de UNA le
                daba la bienvenida a las otras cuatro con el nombre de un
                competidor suyo. La empresa aparece en cuanto entras. */}
            <div className="text-[11px] text-muted">{t('marca.descriptivo')}</div>
          </div>
        </div>

        <div className="rounded-md border border-border bg-surface p-5">
          <h1 className="text-base font-semibold text-ink">{titulo}</h1>
          <p className="mt-0.5 text-[12px] text-muted">{subtitulo}</p>

          {aviso ? (
            <div className="mt-4 space-y-2 rounded-md border border-[#10b98133] bg-[#10b9810d] p-3 text-[12px]">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0f7a55]" />
                <span className="text-ink">{aviso}</span>
              </div>
              {enlaceDev && (
                <div className="border-t border-[#10b98133] pt-2">
                  <div className="mb-1 text-[11px] font-medium text-muted">{t('login.enlace-dev')}</div>
                  <a href={enlaceDev} className="break-all text-[11px] font-medium text-info hover:underline">{enlaceDev}</a>
                </div>
              )}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                onSubmit()
              }}
              className="mt-4 space-y-3"
            >
              {esSignup && (
                <>
                  <label className="block">
                    <span className="mb-1 block text-[12px] font-medium text-ink">{t('login.campo.organizacion')}</span>
                    <input className={inputCls} value={organizacion} onChange={(e) => setOrganizacion(e.target.value)} placeholder={t('login.ejemplo.organizacion')} autoFocus />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[12px] font-medium text-ink">{t('login.campo.nombre')}</span>
                    <input className={inputCls} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder={t('login.ejemplo.nombre')} />
                  </label>
                </>
              )}
              <label className="block">
                <span className="mb-1 block text-[12px] font-medium text-ink">{t('login.campo.correo')}</span>
                <input
                  type="email"
                  className={inputCls}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('login.ejemplo.correo')}
                  autoFocus={!esSignup}
                />
              </label>
              {!esForgot && (
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium text-ink">{t('login.campo.password')}</span>
                  <input
                    type="password"
                    className={inputCls}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={esSignup ? t('password.regla') : '••••••••'}
                    aria-invalid={!!errorPassword && password.length > 0}
                  />
                  {/* El motivo concreto, en cuanto se empieza a teclear. Antes
                      solo se sabía después de enviar, y en forma de error del
                      servidor. */}
                  {esSignup && password.length > 0 && errorPassword && (
                    <span className="mt-1 block text-[11.5px] text-muted">{errorPassword}</span>
                  )}
                </label>
              )}
              {error && <p className="text-[12px] text-error">{error}</p>}
              <Button type="submit" className="w-full" disabled={enviando || !puedeEnviar}>
                {esSignup ? <UserPlus className="h-4 w-4" /> : esForgot ? <Mail className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
                {enviando
                  ? esSignup ? t('login.boton.creando') : esForgot ? t('login.boton.enviando') : t('login.boton.entrando')
                  : esSignup ? t('login.boton.crear') : esForgot ? t('login.boton.enviar-enlace') : t('login.boton.entrar')}
              </Button>

              {/* Enlace a recuperar contraseña (solo en login, y solo si la
                  función está habilitada en el servidor — ver arriba). */}
              {modo === 'login' && recuperarDisponible && (
                <div className="text-center">
                  <button type="button" onClick={() => cambiarModo('forgot')} className="inline-flex min-h-[44px] items-center px-1 text-[12px] text-muted fino:min-h-0 hover:text-info hover:underline">
                    {t('login.olvidaste')}
                  </button>
                </div>
              )}

              {/* Entrar con Google. Solo en login: en el alta no serviría —Google
                  NO da de alta (ADR 0012)— y en recuperar contraseña sobra.
                  Es un enlace y no un botón con onClick a propósito: /inicio/
                  responde con una redirección 302 a accounts.google.com, y eso
                  es una navegación del navegador, no un fetch. */}
              {(modo === 'login' || esSignup) && googleDisponible && (
                <>
                  <div className="flex items-center gap-3 pt-1">
                    <span className="h-px flex-1 bg-border" />
                    <span className="text-[11px] text-muted">{t('comun.o')}</span>
                    <span className="h-px flex-1 bg-border" />
                  </div>
                  {/* En el ALTA se manda el nombre de la organización: es el
                      único dato que Google no puede aportar y que el servidor
                      exige para crearla. Si aún no está escrito, el enlace se
                      ve apagado en vez de mandar a Google para un viaje que
                      termina en error. */}
                  <a
                    href={
                      esSignup
                        ? `${RUTA_GOOGLE}?alta=1&organizacion=${encodeURIComponent(organizacion.trim())}`
                        : RUTA_GOOGLE
                    }
                    aria-disabled={esSignup && !organizacion.trim()}
                    onClick={(e) => {
                      if (esSignup && !organizacion.trim()) {
                        e.preventDefault()
                        setError(t('login.google.falta-organizacion'))
                      }
                    }}
                    className={`flex h-10 w-full items-center justify-center gap-2 rounded border border-border-strong bg-surface text-[13px] font-medium text-ink hover:bg-bg ${
                      esSignup && !organizacion.trim() ? 'opacity-50' : ''
                    }`}
                  >
                    <MarcaGoogle />
                    {esSignup ? t('login.google.crear') : t('login.google.continuar')}
                  </a>
                </>
              )}
            </form>
          )}

          {/* Cambios de modo */}
          <div className="mt-3 text-center text-[12px] text-muted">
            {esForgot ? (
              <button type="button" onClick={() => cambiarModo('login')} className="hover:underline">
                {t('login.volver')}<span className="font-medium text-info">{t('login.volver.enlace')}</span>
              </button>
            ) : autoregistroDisponible || esSignup ? (
              <button type="button" onClick={() => cambiarModo(esSignup ? 'login' : 'signup')} className="hover:underline">
                {esSignup ? t('login.ya-tienes-cuenta') : t('login.no-tienes-cuenta')}
                <span className="font-medium text-info">{esSignup ? t('login.titulo.login') : t('login.titulo.signup')}</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* I18N-01 · el cambio a mano.
            Va aqui, fuera de la tarjeta, porque no es un campo del formulario
            sino un ajuste de la pantalla; y va en el LOGIN porque es la primera
            pantalla que ve cualquiera: si la deteccion automatica no acerto,
            este es el sitio donde arreglarlo antes de teclear nada.
            En cuanto se toca, la cookie manda sobre el navegador para siempre. */}
        <div className="mt-4 flex justify-center">
          <SelectorIdioma />
        </div>
      </div>
    </div>
  )
}

// La «G» oficial de Google. Va como SVG en línea y no como imagen remota porque
// el login carga sin sesión y sin depender de terceros — y porque las
// directrices de marca de Google exigen el logotipo con sus cuatro colores,
// sin recolorear.
function MarcaGoogle() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#4285F4" d="M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.51h11.84c-.51 2.75-2.06 5.08-4.39 6.64v5.52h7.11c4.16-3.83 6.56-9.47 6.56-16.17z" />
      <path fill="#34A853" d="M24 46c5.94 0 10.92-1.97 14.56-5.33l-7.11-5.52c-1.97 1.32-4.49 2.1-7.45 2.1-5.73 0-10.58-3.87-12.31-9.07H4.34v5.7C7.96 41.07 15.4 46 24 46z" />
      <path fill="#FBBC05" d="M11.69 28.18C11.25 26.86 11 25.45 11 24s.25-2.86.69-4.18v-5.7H4.34C2.85 17.09 2 20.45 2 24s.85 6.91 2.34 9.88l7.35-5.7z" />
      <path fill="#EA4335" d="M24 10.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 4.18 29.93 2 24 2 15.4 2 7.96 6.93 4.34 14.12l7.35 5.7c1.73-5.2 6.58-9.07 12.31-9.07z" />
    </svg>
  )
}
