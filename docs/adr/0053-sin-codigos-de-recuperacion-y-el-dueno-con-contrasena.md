# ADR 0053: sin códigos de recuperación, y el Dueño también entra con contraseña

- **Fecha:** 2026-11-26
- **Estado:** Aceptada (2026-11-26, por Emiliano)
- **Revisa y sustituye:** los puntos **B2** (códigos de recuperación al entrar con Google) y **B3** (`solo_google` cierra la entrada por contraseña) del [ADR 0028](0028-google-obligatorio-y-la-contrasena-para-los-cambios.md). El punto 4 de ese ADR —la contraseña para los cambios— **sigue vigente**.
- **Relacionada:** [ADR 0018](0018-establecer-password-tras-entrar-con-google.md) · [ADR 0044](0044-invitacion-de-usuarios-por-correo.md) · [ADR 0049](0049-idioma-de-los-documentos-por-instancia.md)

## Contexto

El ADR 0028 dejó al Dueño de cada instancia entrando **solo con Google** y, como
única salida si perdía esa cuenta, **diez códigos de recuperación** que la
aplicación le obligaba a guardar en su primera entrada.

El 26/11 se validó y se arregló «¿Olvidaste tu contraseña?» por correo
(`vault/05-Flujos/flujo-recuperar-contrasena.md`): el envío usa Resend, sale en
el idioma del servidor y el botón ya lo decide el servidor.

## Decisión

Palabras de Emiliano, 26/11: «elimina los códigos que generábamos por seguridad
porque no serán necesarios por el correo» y «el dueño también debe de tener
contraseña, eso ya se había acordado».

1. **Se quitan los códigos de recuperación**: la pantalla obligatoria, el
   enlace del menú, `POST /api/auth/codigo`, `/api/perfil/codigos-recuperacion`
   y su lógica.
2. **El Dueño también entra con contraseña.** El login deja de rechazar con 403
   las cuentas marcadas `solo_google`. Google sigue disponible como forma de entrar.
3. **La salida de quien pierde el acceso es el correo** (`/api/auth/forgot`).
4. **La base no cambia.** La tabla `codigos_recuperacion`, la función
   `auth_codigo_recuperacion()`, `usuarios.codigos_vistos_en` y
   `usuarios.solo_google` se quedan **sin uso**. Quitarlas sería una migración
   (R3) y no aporta nada hoy. El alta (`/api/bootstrap`) sigue marcando
   `solo_google`, que ya no decide nada.

## Consecuencias

- **Mientras el correo no tenga dominio verificado, un Dueño que pierda Google
  no tiene salida propia.** Con `onboarding@resend.dev` el correo solo llega a
  la cuenta de Resend, y en la DEMO y g500 la recuperación está apagada
  (`NEXT_PUBLIC_RECUPERAR_PASSWORD=0`). Hasta entonces la salida es que una
  persona con acceso le restablezca la contraseña (`POST /api/usuarios/:id/restablecer`).
- **El Dueño nace sin una contraseña que conozca** (el alta genera una aleatoria).
  Para tenerla: entra con Google y la fija en Configuración (ADR 0018), o pide
  el enlace por correo cuando esté encendido.
- Se retira el riesgo del 0028 de «Dueño encerrado sin códigos», y vuelve uno
  menor: la contraseña del Dueño es otra puerta de entrada. La protegen el
  límite de intentos por cuenta y por IP y la política de contraseñas.
- Pruebas: `apps/web/lib/sin-codigos-recuperacion.test.ts` (unitaria) y
  `apps/web/lib/test/solo-google.e2e.test.ts` (reescrita: con la marca puesta,
  la contraseña correcta entra y la equivocada no).
