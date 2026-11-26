---
tipo: flujo
estado: en-curso
actualizado: 2026-11-26
tags: [flujo, auth, correo, recuperar-contrasena, seguimiento]
archivos:
  - apps/web/app/api/auth/forgot/route.ts
  - apps/web/app/api/auth/reset/route.ts
  - apps/web/app/(app)/login/page.tsx
  - apps/web/app/(app)/recuperar/[token]/page.tsx
  - apps/web/lib/server/password-reset-repo.ts
  - apps/web/lib/server/email.ts
  - apps/web/lib/correo-proveedor.ts
  - apps/web/lib/entorno.ts
  - apps/web/app/api/auth/metodos/route.ts
  - apps/web/lib/recuperar-en-login.test.ts
  - apps/web/lib/i18n/textos/cuenta.ts
  - infra/env/app.env.example
  - Dockerfile
---

# Recuperar contraseña por correo — validación del 26/11

Validación pedida por Emiliano el **2026-11-26** «para tenerlos en mente en el
seguimiento del proceso». Es una **revisión de código y configuración**, no un
recorrido en navegador ni un envío real: **no se mandó ningún correo** ni se
tocó ningún servidor. Rama `docs/validacion-correo-recuperar`, salida de `main`
local `4bd7a4ea`.

Contexto del correo saliente: [[02-Backend/avisos-por-canal]]. Login:
[[flujo-login]]. Sesión y tokens: [[02-Backend/autenticacion-y-sesion]].

## 1 · Cómo funciona hoy (lo que SÍ está bien)

```
Login → «¿Olvidaste tu contraseña?» → correo
  → POST /api/auth/forgot { email }
      · 503 si recuperarActivo() es falso (bandera en 0)  forgot/route.ts
      · límite 5 por IP / 15 min                        forgot/route.ts:31
      · límite 3 por correo / 1 h (silencioso)          forgot/route.ts:42
      · crearReset(): usuario ACTIVO → token 256 bits, 60 min
                                                        password-reset-repo.ts:44, :71
      · enlace = APP_URL + /spaces-dooh/recuperar/<token>   forgot/route.ts:52
      · correo en el idioma de la instancia (es/en/it/pt)
      · responde SIEMPRE lo mismo (no revela si el correo existe)
  → /recuperar/<token>  pregunta GET /api/auth/reset?token=… (válido o no)
  → POST /api/auth/reset { token, password }
      · valida política de contraseña
      · cambia el hash con el tenant del token (dos capas)  password-reset-repo.ts:142
      · marca usado ESTE y todos los tokens pendientes del usuario
      · cierra todas sus sesiones                          password-reset-repo.ts:154
```

- **Plantilla**: asunto «Restablece tu contraseña · Space OS», título, saludo
  con el nombre escapado, botón azul «Restablecer contraseña», aviso de que
  **vence en 1 hora y es de un solo uso**, «si no lo pediste, ignóralo» y el
  enlace en claro por si el botón no funciona (`email.ts:137`).
- **Idiomas**: las cuatro (`es`, `en`, `it`, `pt`) tienen las cinco piezas del
  correo en `lib/i18n/textos/cuenta.ts`. El español es el literal de siempre.
- **Canal**: SISTEMA — sale con `EMAIL_FROM` tal cual, sin nombre de la
  organización (es pre-sesión, no se sabe de qué empresa es quien escribe).
- **Pruebas**: `correo-reset-idioma`, `correos-idioma`,
  `invitacion-interruptor`, `password-reset-vigencia` y `errores-acceso` —
  **5 archivos, 59 pruebas en verde** el 26/11 sobre `4bd7a4ea`. Hay e2e
  (`lib/test/password-reset.e2e.test.ts`); **no se corrió** en esta validación.

## 2 · Lo que hay que tener en mente para el seguimiento

> [!danger] A · Con `onboarding@resend.dev` el correo NO le llega a nadie más
> El remitente de prueba de Resend solo entrega a la cuenta dueña de Resend.
> En DEMO y g500 está puesto ese remitente desde el 25/11, así que si hoy se
> encendiera la recuperación, **un usuario normal no recibiría nada** y la
> pantalla le diría igual «te enviamos un enlace». El fallo de Resend (403) se
> traga a propósito por anti-enumeración y solo queda en el log del
> contenedor como `[forgot] no se pudo enviar el correo:` (`forgot/route.ts:67`).
> **Bloqueante:** verificar el dominio (lo indica el dueño) y cambiar `EMAIL_FROM`.

> [!warning] B · En los servidores la recuperación está APAGADA (bandera en 0)
> `infra/env/app.env.example:92` trae `NEXT_PUBLIC_RECUPERAR_PASSWORD=0` y el
> diario del 25/11 confirma que sigue en `0`. Con eso `/api/auth/forgot`
> contesta **503 «deshabilitada temporalmente»**. Es lo correcto mientras no haya
> dominio verificado (punto A).

> [!success] C · ARREGLADO el 26/11 — el botón ahora lo decide el servidor
> Por pedido de Emiliano. `recuperarActivo()` (`lib/entorno.ts`) lee la bandera
> con corchetes —Next no la hornea— y la usan `/api/auth/metodos/` (nuevo campo
> `recuperar`) y `/api/auth/forgot/`. El login arranca sin botón y lo pinta solo
> si el servidor dice que sí. Mismo nombre de variable: los `app.env` de la
> DEMO y g500 no cambian. Prueba: `lib/recuperar-en-login.test.ts` (6 casos, en
> rojo antes del arreglo). Lo de abajo es el diagnóstico original.

> [!warning] C · (diagnóstico) el BOTÓN SÍ se veía en el login de las instancias
> El login lee la bandera en el cliente (`login/page.tsx:29`), y Next la
> **hornea en el build**. La imagen se construye sin ningún `.env`
> (`.dockerignore` excluye `**/.env*` y el `Dockerfile` no pasa la bandera como
> `ARG`), así que en la imagen vale «ausente» = **habilitado**. Resultado
> esperado en DEMO/g500: aparece «¿Olvidaste tu contraseña?», la persona escribe
> su correo y recibe el error 503. Es **el mismo defecto que F2.6 arregló para
> «Crear cuenta»** preguntando a `/api/auth/metodos`, que hoy no informa de la
> recuperación.
> Confirmado en el build local: el nombre de la variable no aparecía en el chunk
> del login (`.next/static/chunks/app/(app)/login/page-*.js`), o sea, horneada.

> [!success] D · Local CORREGIDO el 26/11: `EMAIL_PROVEEDOR=resend`
> En `.claude/worktrees/crm-comercial/apps/web/.env.local` (no versionado), con
> copia de antes en el scratchpad de la sesión. **Falta revisar DEMO y g500** con
> el comando de abajo. Diagnóstico original:

> [!danger] D · En la máquina local `EMAIL_PROVEEDOR` tenía un correo en vez de `resend`
> `.claude/worktrees/crm-comercial/apps/web/.env.local` (el del 3421) tiene
> `EMAIL_PROVEEDOR=` **con una dirección de correo**. `proveedorDeCorreo()`
> solo acepta vacío, `resend` o `brevo` y devuelve `null` con cualquier otra
> cosa (`correo-proveedor.ts:35-37`), así que **`emailHabilitado()` da falso y la
> app local no manda NINGÚN correo** (ni recuperar, ni invitaciones, ni avisos).
> En local el enlace de recuperar solo aparece en el log del servidor. No da
> ningún error ni advertencia: falla en silencio.
> **Hay que revisar que en la DEMO y g500 no esté igual.** Comando para que lo
> corra una persona en cada servidor (no imprime la clave):
> ```
> grep -E '^(EMAIL_PROVEEDOR|EMAIL_FROM|APP_URL|NEXT_PUBLIC_RECUPERAR_PASSWORD)=' /etc/space-os/app.env
> ```
> `EMAIL_PROVEEDOR` debe ser `resend` o estar vacío.

### Detalles menores (no bloquean)

- **E · El correo va en el idioma del SERVIDOR, no en el de la cuenta — y así
  se queda.** **Decisión de Emiliano el 26/11:** «el email debe de ser el idioma
  del servidor». Coincide con el ADR 0049 y con lo que ya hace el código
  (`idiomaDeLaInstancia()` en `forgot/route.ts`); no hay nada que cambiar.
- **F · Recuperar no quita el bloqueo por intentos.** El bloqueo de 10 fallos /
  15 min por cuenta vive en memoria (`login/route.ts:19-20`) y solo se limpia al
  entrar bien (`login/route.ts:86`). Si alguien se bloquea, cambia la contraseña
  por correo y vuelve a entrar enseguida, sigue bloqueado hasta 15 min.
- **G · Recuperar no apaga «debe cambiar contraseña».** `consumirReset` solo
  cambia el hash (`password-reset-repo.ts:142`). Si un administrador le había
  dado una temporal, tras recuperar por correo le volverá a pedir cambiarla.
- **H · No hay correo de «tu contraseña cambió».** Ni al recuperar ni al
  restablecer un administrador. Es la alerta que avisa a la persona si fue otro.
- **I · Los límites viven en memoria del proceso**: se reinician al reiniciar el
  contenedor. Con un solo proceso por instancia es suficiente.
- **J · `APP_URL` es obligatorio en servidor.** Sin él, el enlace se arma con el
  origen de la petición, que detrás de nginx puede salir como
  `http://0.0.0.0:3000`. El comando de D también lo muestra.

## 3 · Orden propuesto para encenderlo

1. Corregir D (local y, si aplica, servidores).
2. Verificar el dominio en Resend y cambiar `EMAIL_FROM` (A) — **lo indica el dueño**.
3. ~~Decidir C~~ — hecho el 26/11; llega a los servidores con la próxima versión.
4. Poner `NEXT_PUBLIC_RECUPERAR_PASSWORD=1` (o quitarla) y **recrear** el
   contenedor (un `docker restart` no relee `app.env`).
5. Prueba real: pedir el enlace con un usuario que NO sea la cuenta dueña de
   Resend, verlo llegar, usarlo, comprobar que el segundo uso dice «ya se usó» y
   que a la hora vence.
6. Decidir F, G y H con el dueño (E ya está: idioma del servidor).

## 4 · Ya no hay códigos de recuperación (26/11)

Con esta validación, Emiliano decidió quitar los códigos de recuperación y que
**el Dueño también entre con contraseña**
([ADR 0053](../../docs/adr/0053-sin-codigos-de-recuperacion-y-el-dueno-con-contrasena.md)).
Desde entonces **el correo es la única salida propia** de quien pierde el
acceso, así que los puntos A y B de arriba pesan más: hasta que el dominio esté
verificado y la bandera encendida, la salida es que un administrador le
restablezca la contraseña.

## Pendiente

- [x] D · `EMAIL_PROVEEDOR` local corregido (26/11).
- [ ] D · revisar DEMO y g500 con el comando de arriba (lo corre una persona).
- [x] C · el botón lo decide el servidor (26/11). Llega a la DEMO y g500 con la
      próxima versión publicada.
- [x] E · idioma del servidor, decidido (26/11).
- [ ] A · dominio verificado (espera al dueño).
- [ ] Correr `lib/test/password-reset.e2e.test.ts`.
