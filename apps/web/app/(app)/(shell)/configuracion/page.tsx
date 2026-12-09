'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Building2, UserCircle2, Save, KeyRound } from 'lucide-react'
import { CardColapsable } from '@/components/demo/ui/CardColapsable'
import { Button } from '@/components/demo/ui/Button'
import { Campo, useObligatorios } from '@/components/demo/ui/Campo'
import { useConfigNegocio } from '@/lib/data/client'
import { refrescarEstado } from '@/lib/data/estado-api'
import { useSesionCtx, usePuede } from '@/components/demo/shell/SesionContext'
import { esEmailValido } from '@/lib/validacion'
import { useIdioma, useTexto } from '@/lib/i18n/contexto'
import { interpolarNodos } from '@/lib/i18n/nodos'
import { puedeFijarPasswordSinAnterior } from '@/lib/perfil-acceso'
import { rolLabel } from '@/components/demo/shell/nav'
import { Chip, TONO } from '@/components/demo/admin/Chip'
import Link from 'next/link'
import { IdiomaCuenta } from '@/components/demo/admin/IdiomaCuenta'
import { AvisosCuenta } from '@/components/demo/admin/AvisosCuenta'

const API = '/spaces-dooh/api'
const inputCls =
  'h-10 w-full rounded border border-border-strong bg-surface px-3 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent'

export default function ConfiguracionPage() {
  const config = useConfigNegocio()
  const { sesion } = useSesionCtx()
  // Mismo criterio que el servidor (`/api/organizacion`): editar los datos de la
  // empresa va por ROL y no solo por permiso. Si aquí se usara solo `usePuede`,
  // un rol con `administracion.crear` concedido vería el formulario y recibiría
  // un 403 al guardar.
  //
  // ADR 0040 · el ADMINISTRADOR entra en la lista desde el 2026-09-29. La lista
  // tiene que ser LA MISMA que la de `app/api/organizacion/route.ts`: si
  // divergieran, una de las dos mentiría — o la pantalla esconde algo que el
  // servidor permite, o enseña algo que el servidor niega.
  const rol = sesion?.usuario.rol
  const puedeEmpresa =
    usePuede('administracion', 'crear') && (rol === 'DUENO' || rol === 'ADMINISTRADOR')
  const t = useTexto()

  return (
    // A ancho completo como el resto de los módulos: con `max-w-2xl` la página
    // se encogía a la izquierda y dejaba media pantalla vacía a 1440 px.
    <div className="w-full space-y-4">
      <div>
        <h1 className="text-2xl text-ink">{t('admin.cuenta.titulo')}</h1>
        <p className="mt-1 text-[13px] text-muted">
          {puedeEmpresa ? t('admin.cuenta.sub.empresa') : t('admin.cuenta.sub.cuenta')}
        </p>
      </div>

      {/* Con una contraseña temporal el servidor cierra el resto de la
          aplicación (ADR 0009) y el usuario acaba aquí redirigido. Sin este
          aviso llegaba sin saber por qué se le había cerrado todo. */}
      {sesion?.usuario.debeCambiarPassword && (
        <div className={`flex items-start gap-2 rounded-md border px-3 py-2.5 text-[13px] ${TONO.aviso}`}>
          <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#9a6700]" />
          <span>
            {interpolarNodos(t('admin.cuenta.temporal'), { tuContrasena: <b>{t('admin.cuenta.temporal-negrita')}</b> })}
          </span>
        </div>
      )}
      {/* La configuración del negocio (empresa, IVA, loop, plazos…) es solo del
          Dueño; los demás perfiles solo ven "Mi cuenta" (correo + contraseña).
          «Mi cuenta» va PRIMERO: es la que ven todos los roles y la que busca
          quien llega redirigido con una contraseña temporal. */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <CuentaCard emailActual={sesion?.usuario.email ?? ''} />
        <IdiomaCuenta />
        {/* AVISOS-CANAL (12/11): qué avisos de la campana llegan también por
            correo (y, sembrado, por WhatsApp). De cada cuenta, todos los roles. */}
        <AvisosCuenta />
        {puedeEmpresa && <EmpresaCard nombreActual={config?.nombreTenant ?? ''} />}
      </div>
    </div>
  )
}

function EmpresaCard({ nombreActual }: { nombreActual: string }) {
  const [nombre, setNombre] = useState(nombreActual)
  const [busy, setBusy] = useState(false)
  useEffect(() => { setNombre(nombreActual) }, [nombreActual])
  // OBLIG-01 · el nombre vacío ya no deshabilita el botón: se pulsa y el campo
  // se pinta en rojo, en vez de un aviso suelto que no dice dónde.
  const ob = useObligatorios({ nombre }, ['nombre'])
  const t = useTexto()

  async function guardar() {
    if (!ob.validar()) return
    setBusy(true)
    try {
      const r = await fetch(`${API}/organizacion/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: nombre.trim() }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error((d as { error?: string }).error ?? t('admin.comun.no-se-pudo-guardar'))
      await refrescarEstado() // refresca el sidebar con el nuevo nombre
      toast.success(t('admin.cuenta.empresa.toast'))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('admin.cuenta.error'))
    }
    setBusy(false)
  }

  return (
    // Lo tecleado vive en el estado de ESTE componente y no en el contenido
    // plegable: plegar a medio escribir no lo borra.
    <CardColapsable
      id="configuracion.empresa"
      titulo={t('admin.cuenta.empresa.titulo')}
      icono={<Building2 className="h-4 w-4 text-muted" />}
      contentClassName="space-y-3"
    >
        <p className="text-[12px] text-muted">
          {interpolarNodos(t('admin.cuenta.empresa.ayuda'), {
            enlace: (
              <Link href="/administracion" className="inline-flex min-h-[44px] items-center font-medium text-accent no-underline hover:underline fino:min-h-0">
                {t('admin.cuenta.empresa.enlace')}
              </Link>
            ),
          })}
        </p>
        <Campo label={t('admin.identidad.nombre')} obligatorio falta={ob.falta('nombre')}>
          <input className={inputCls} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </Campo>
        <Button size="sm" disabled={busy || nombre.trim() === nombreActual} onClick={guardar}>
          <Save className="h-3.5 w-3.5" /> {busy ? t('admin.comun.guardando') : t('comun.guardar')}
        </Button>
    </CardColapsable>
  )
}

function CuentaCard({ emailActual }: { emailActual: string }) {
  const [email, setEmail] = useState(emailActual)
  const [password, setPassword] = useState('')
  const [passwordActual, setPasswordActual] = useState('')
  const [busy, setBusy] = useState(false)
  // Para volver a leer la sesión tras guardar. Sin esto, quien acaba de salir de
  // una contraseña temporal se quedaba encerrado IGUAL: el servidor ya le abría
  // todo, pero la sesión del cliente seguía diciendo «temporal» —se leyó al
  // montar— y la compuerta lo devolvía aquí una y otra vez.
  const { sesion, refrescar } = useSesionCtx()
  const { t, idioma } = useIdioma()
  useEffect(() => { setEmail(emailActual) }, [emailActual])

  const cambiaEmail = !!email.trim() && email.trim().toLowerCase() !== emailActual.toLowerCase()
  const hayCambio = cambiaEmail || password.length > 0
  // ADR 0018: quien entró con Google y nunca puso contraseña puede fijar la
  // primera sin teclear la anterior — que además no conoce, porque el alta la
  // imprime una sola vez. La decisión vive en `lib/perfil-acceso.ts` y la
  // comparte con el servidor; aquí solo se consulta.
  const sinAnterior = puedeFijarPasswordSinAnterior({
    debeCambiarPassword: sesion?.usuario.debeCambiarPassword,
    metodoSesion: sesion?.usuario.metodoSesion,
    cambiaEmail,
    cambiaPassword: password.length > 0,
  })
  // OBLIG-01 · la contraseña actual solo es obligatoria cuando se ve: hay un
  // cambio y no aplica la excepción del ADR 0018.
  const ob = useObligatorios({ passwordActual }, [
    { campo: 'passwordActual', si: hayCambio && !sinAnterior },
  ])

  async function guardar() {
    if (cambiaEmail && !esEmailValido(email)) { toast.error(t('validacion.email')); return }
    if (password && password.length < 8) { toast.error(t('admin.cuenta.corta')); return }
    // Cambiar correo o contraseña exige la contraseña actual (re-autenticación),
    // salvo la excepción del ADR 0018.
    if (!ob.validar()) return
    setBusy(true)
    try {
      const r = await fetch(`${API}/perfil/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        // Sin la excepción se manda como siempre. Con ella NO se manda vacío:
        // que el campo no viaje es lo que hace legible en el servidor que este
        // es el camino del ADR 0018 y no un olvido del usuario.
        body: JSON.stringify({
          email: email.trim(),
          password: password || undefined,
          passwordActual: sinAnterior ? undefined : passwordActual,
        }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error((d as { error?: string }).error ?? t('admin.comun.no-se-pudo-guardar'))
      setPassword('')
      setPasswordActual('')
      ob.reiniciar()
      // Releer la sesión ANTES del aviso: si venía con temporal, esto es lo que
      // baja la bandera y le devuelve el acceso al resto del sistema.
      await refrescar()
      toast.success(t('admin.cuenta.toast'))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('admin.cuenta.error'))
    }
    setBusy(false)
  }

  return (
    // Con contraseña temporal va SIN `id`: no recuerda el plegado y abre
    // siempre. Quien llega aquí redirigido (ADR 0009) no puede encontrarse
    // cerrada justo la tarjeta que le devuelve el acceso.
    <CardColapsable
      id={sesion?.usuario.debeCambiarPassword ? undefined : 'configuracion.cuenta'}
      titulo={t('admin.cuenta.mi-cuenta')}
      icono={<UserCircle2 className="h-4 w-4 text-muted" />}
      contentClassName="space-y-3"
    >
        {/* Quién eres, de solo lectura y con lo que la sesión ya trae: antes
            «Mi cuenta» no decía ni tu nombre, ni tu rol, ni cómo entraste. */}
        {sesion?.usuario && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border border-border bg-surface-2 px-4 py-2 text-[12px] text-muted">
            <span className="font-medium text-ink">{sesion.usuario.nombre}</span>
            <Chip tono="acento">{rolLabel(sesion.usuario.rol, idioma)}</Chip>
            {sesion.usuario.metodoSesion && (
              <span>{sesion.usuario.metodoSesion === 'google' ? t('admin.cuenta.con-google') : t('admin.cuenta.con-contrasena')}</span>
            )}
          </div>
        )}
        <p className="text-[12px] text-muted">{t('admin.cuenta.ayuda')}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo label={t('admin.cuenta.correo')}>
            <input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('admin.cuenta.correo-ejemplo')} />
          </Campo>
          <Campo label={t('admin.cuenta.nueva')}>
            <input type="password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('admin.cuenta.nueva-ayuda')} autoComplete="new-password" />
          </Campo>
        </div>
        {hayCambio && sinAnterior && (
          <p className="text-[12px] text-muted">
            {t('admin.cuenta.sin-anterior')}
          </p>
        )}
        {hayCambio && !sinAnterior && (
          <Campo
            label={<>{t('admin.cuenta.actual')} <span className="text-muted">{t('admin.cuenta.para-confirmar')}</span></>}
            obligatorio
            falta={ob.falta('passwordActual')}
          >
            <input type="password" className={inputCls} value={passwordActual} onChange={(e) => setPasswordActual(e.target.value)} placeholder={t('admin.cuenta.actual-ejemplo')} autoComplete="current-password" />
          </Campo>
        )}
        <Button size="sm" disabled={busy || !hayCambio} onClick={guardar}>
          <Save className="h-3.5 w-3.5" /> {busy ? t('admin.comun.guardando') : t('admin.cuenta.guardar-cambios')}
        </Button>
    </CardColapsable>
  )
}
