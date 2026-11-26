---
tipo: modulo
estado: verificado
actualizado: 2026-11-26
tags: [backend, auth, seguridad, rojo]
archivos:
  - apps/web/app/api/auth/forgot/route.ts
  - apps/web/lib/server/correo-reset-idioma.test.ts
  - apps/web/lib/server/auth.ts
  - apps/web/lib/server/cambios.ts
  - apps/web/lib/server/cambios.test.ts
  - apps/web/app/api/cambios/route.ts
  - apps/web/app/api/cambios/desbloquear/route.ts
  - apps/web/app/api/usuarios/[id]/restablecer/route.ts
  - apps/web/components/demo/admin/ControlCambiosPanel.tsx
  - apps/web/components/demo/shell/DesbloqueoCambios.tsx
  - db/migrations/20260716_control_cambios.sql
  - db/migrations/20260804_reautenticacion_individual.sql
  - db/migrations/20260921_restaura_contrasena_compartida_cambios.sql
  - docs/adr/0009-reautenticacion-individual-en-vez-de-contrasena-compartida.md
  - docs/adr/0036-contrasena-compartida-de-vuelta-para-el-control-de-cambios.md
  - apps/web/lib/server/usuarios-repo.ts
  - apps/web/lib/server/password-reset-repo.ts
  - apps/web/middleware.ts
  - apps/web/middleware.test.ts
  - apps/web/lib/host.ts
  - db/migrations/20260720_hard1_usuarios_rls.sql
  - db/migrations/20260819_semilla_rol_permisos.sql
  - db/migrations/20260825_sesion_metodo.sql
  - apps/web/lib/server/perfil-controller.ts
  - apps/web/app/api/perfil/route.ts
  - apps/web/app/api/auth/login/route.ts
  - apps/web/lib/server/rate-limit.ts
  - apps/web/lib/guardas-usuarios.ts
  - apps/web/lib/server/login-limite-cuenta.test.ts
  - apps/web/lib/server/perfil-cierra-sesiones.test.ts
  - apps/web/lib/server/restablecer-dueno.test.ts
  - apps/web/lib/server/codigos-recuperacion.ts
  - apps/web/lib/server/codigos-recuperacion-repo.ts
  - apps/web/app/api/auth/codigo/route.ts
  - apps/web/app/api/perfil/codigos-recuperacion/route.ts
  - db/migrations/20260907_codigos_recuperacion.sql
  - db/migrations/20260907_codigos_vistos.sql
  - db/migrations/20260907_solo_google.sql
  - db/migrations/20260828_reautenticacion_por_defecto.sql
  - apps/web/components/demo/shell/Topbar.tsx
  - apps/web/lib/server/errores.ts
  - apps/web/app/api/auth/login/route.ts
  - apps/web/app/api/auth/me/route.ts
  - apps/web/app/api/auth/logout/route.ts
  - apps/web/app/api/auth/reset/route.ts
  - apps/web/lib/auth-real.ts
  - apps/web/lib/server/auth-base-caida.test.ts
  - apps/web/lib/server/errores-base-caida.test.ts
  - apps/web/lib/auth-real.login.test.ts
  - apps/web/lib/test/login-sin-base.e2e.test.ts
  - apps/web/lib/password.ts
  - apps/web/lib/roles.ts
  - apps/web/lib/csrf-client.ts
  - apps/web/app/api/bootstrap/route.ts
---

# Autenticación y sesión

> [!danger] ZONA ROJA
> Nada de este módulo se toca sin aprobación humana. Ver [[zonas-de-riesgo]].

## Mecanismo: propio, sin librería

Las únicas dependencias son `pg` y `bcryptjs` (`apps/web/package.json:37,39`).
No hay NextAuth, ni `jose`, ni iron-session.

| Pieza | Valor | Evidencia |
|---|---|---|
| Cookie de sesión | `spaces_sesion`, httpOnly, sameSite lax, 30 días | `lib/server/auth.ts:15-16,256-266` |
| Token | 256 bits aleatorios, **opaco y sin firma** | `lib/server/auth.ts:107-117` |
| **Método de la sesión** | `'password'` \| `'google'`, **obligatorio y sin default** (ADR 0018) | `lib/server/auth.ts:100,102-107` · `20260825_sesion_metodo.sql` |
| Validez | Fila viva en `sesiones` con `expira_en > now()` | `auth_usuario_por_sesion()` |
| Hash de contraseña | bcrypt costo 10 | `lib/server/auth.ts:91-93` |
| Contraseña generada (alta con Google) | `passwordAleatoria()`, cumple la política por construcción | `lib/server/auth.ts:63-66` |
| Cookie CSRF | `spaces_csrf`, **httpOnly:false a propósito** | `lib/server/auth.ts:268-291` |
| Cookie del idioma de la cuenta | `spaces_idioma_cuenta` = `<idioma>.<huella del token>`, httpOnly, un año. **(03/11, IDIOMA-USUARIO)** La ponen los tres sitios donde nace una sesión (login, Google, código de recuperación) y `PUT /api/perfil/idioma`; la borra el logout. Atada a la sesión por `huellaDeSesion()` (sha256 del token, 32 hex): con otra sesión no casa y se ignora. **No es una credencial** — falsificarla solo cambia el idioma propio. `auth.ts` y `middleware.ts` no cambiaron | `lib/server/idioma-cuenta.ts`, `lib/server/huella-sesion.ts` |
| `Secure` | ON en producción salvo `COOKIE_SECURE=0` | `lib/server/auth.ts:245-253` |

> [!warning] Las seis citas de arriba habían derivado hasta 21 líneas — recalculadas el 27/08
> `auth.ts` pasó de 188 a **239** líneas entre el 10/08 y el 25/08 (`passwordAleatoria()`
> primero, el bloque del ADR 0018 después), y **ninguna** de esas citas daba error:
> mandaban al sitio equivocado en silencio. Ejemplo del daño: `:92-101` apuntaba a
> `crearSesion` y hoy `:92` es `return bcrypt.compare(...)` — o sea, quien buscara
> «cómo se genera el token» acababa leyendo la verificación de contraseña. Es
> exactamente el modo de fallo que describe [[convenciones]] §4.
>
> **2026-10-05 · y otra vez.** `auth.ts` tiene hoy **291** líneas (los códigos
> de recuperación del ADR 0028 y `passwordDeAlta()`), y las ocho citas de la
> tabla habían vuelto a derivar entre 4 y 52 líneas. Recalculadas abriendo el
> archivo. El ejemplo de arriba es historia: hoy `:92` es `bcrypt.hash(...)`.

> [!danger] El ADR 0018 abre una excepción a «para cambiar la contraseña hay que teclear la anterior»
> Desde el 25/08, quien entró con Google y **nunca** ha tenido contraseña puede
> fijar la primera **sin** teclear la anterior. La condición no es «entró con
> Google» a secas: es **esta sesión** se abrió con Google, y por eso hizo falta
> la columna `sesiones.metodo` — antes «no quedaba rastro de por dónde entró
> nadie» (`20260825_sesion_metodo.sql:5-8`).
>
> Tres decisiones que sostienen la excepción y **no se tocan a la ligera**:
> 1. `crearSesion(usuarioId, metodo)` **no tiene valor por omisión**, a propósito:
>    un default silencioso le regalaría la excepción a una tercera vía de entrada
>    que alguien añada sin pensarlo (`lib/server/auth.ts:102-107`).
> 2. Las sesiones que ya existían se marcaron **`'password'`**, no `'google'`: de
>    ellas no se puede afirmar el origen, y la opción segura es la que **cierra**
>    la excepción.
> 3. El alta con Google **sigue generando un `password_hash`**, así que
>    `cambios.ts` y `perfil-controller.ts` no cambian de invariante.
>
> Verificado en producción el 25/08. La ruta es `PATCH /api/perfil`, y la pantalla
> conocía la regla pero era inalcanzable hasta `113ffa4`.

## El camino de una petición autenticada

```mermaid
sequenceDiagram
    participant N as Navegador
    participant M as middleware.ts
    participant R as route.ts
    participant A as auth.ts
    participant PG as Postgres

    N->>M: petición con cookie spaces_sesion
    M->>M: ¿mutación /api/? → header x-csrf-token == cookie spaces_csrf
    Note over M: solo comprueba PRESENCIA de la cookie de sesión
    M->>R: next()
    R->>A: exigir('modulo','accion')
    A->>PG: auth_usuario_por_sesion($token) · SECURITY DEFINER
    PG-->>A: usuario o nada
    A->>A: ¿activo? ¿debeCambiarPassword? ¿tienePermiso?
    A-->>R: {ok:true, usuario} | {ok:false, 401|403}
```

## Las seis funciones `SECURITY DEFINER`

`usuarios` es RLS **fail-closed + FORCE** (`20260720_hard1_usuarios_rls.sql:136-141`),
y el login ocurre **antes** de conocer el tenant. Una lectura directa devolvería
cero filas. Por eso hay funciones acotadas, una por cada pregunta que hay que
poder responder **sin sesión**:

| Función | Para qué | Llegó con |
|---|---|---|
| `auth_usuario_por_email(text)` | Login con contraseña | Hardening 1 |
| `auth_usuario_por_sesion(text)` | Resolver la sesión en cada petición | Hardening 1 |
| `auth_email_existe(text)` | Unicidad global de correo | Hardening 1 |
| `auth_usuario_por_identidad(text,text)` | Login con Google | ADR 0012 |
| `auth_reset_por_token(text)` | Recuperación por correo | Restablecer contraseña |
| `auth_codigo_recuperacion(text)` | Entrar con un código (B1) | ADR 0028 |

> [!warning] Esta nota dijo «exactamente cuatro» hasta el 07/09, y eran seis
> El recuento se escribió el 27/08 y **no se movió cuando llegaron dos funciones
> más**. Medido el 07/09 contra la base, no contra la prosa:
> `select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
> where n.nspname='public' and p.prosecdef` devuelve **diez**, de las cuales seis
> son `auth_*` y las otras cuatro resuelven tenant por token público
> (`portal_`, `firma_`, `propuesta_`, `config_`). Es el mismo modo de fallo que
> §5 del CLAUDE.md: una cifra que envejece sin dar error.

Con `revoke execute … from public` y `grant` solo al rol de la app, más un
`ASSERT` que hace fallar la migración si ese rol tiene `SUPERUSER`/`BYPASSRLS`
(`20260720_hard1_usuarios_rls.sql:146-157`).

> [!note] La creación de `auth_usuario_por_sesion` va guardada desde T-04 (17/08)
> `20260720_hard1_usuarios_rls.sql:78-101` solo la crea si no existe ya
> (`to_regprocedure`), porque su forma vigente la fija
> `20260804_reautenticacion_individual.sql:70-71` —la que añade
> `debe_cambiar_password`— y reaplicar la cadena la degradaría a la versión de
> julio. Con eso, **quien manda sobre la firma de esta función es la migración de
> agosto**, no la de julio. Ver [[migraciones]].

## Las tres llaves del Dueño — ADR 0028 (B1, B2, B3)

> [!danger] 2026-11-26 · RETIRADO: ya no hay códigos de recuperación ni candado `solo_google`
> [ADR 0053](../../docs/adr/0053-sin-codigos-de-recuperacion-y-el-dueno-con-contrasena.md), decisión de Emiliano. Se quitaron la pantalla
> `/codigos-recuperacion`, el enlace del menú, `POST /api/auth/codigo` y
> `/api/perfil/codigos-recuperacion`; el login **ya no** rechaza con 403 las
> cuentas `solo_google` —el Dueño también entra con contraseña— y quien pierde
> el acceso usa [[flujo-recuperar-contrasena]]. La tabla y las columnas se
> quedan en la base sin uso. Lo de abajo es historia: describe cómo era hasta el 26/11.


Desde el 07/09 una cuenta puede tener **cerrada la puerta de la contraseña**, y
por eso hicieron falta las tres piezas a la vez. Cerrar una sin abrir la otra
habría dejado al Dueño con Google como llave única.

| Pieza | Dónde | Qué hace |
|---|---|---|
| `usuarios.solo_google` | `20260907_solo_google.sql` | Nace en `false` para todos. En `true`, esa cuenta **no entra** con contraseña |
| Códigos de recuperación | `codigos_recuperacion` + `auth_codigo_recuperacion()` | Diez por lote, de un solo uso, `sha256`. Se muestran **una vez** |
| `usuarios.codigos_vistos_en` | `20260907_codigos_vistos.sql` | Hasta que se confirma, `exigir()` corta: no se puede usar la aplicación sin haber guardado los códigos |

> [!important] La contraseña deja de ABRIR, pero sigue haciendo falta para CAMBIAR
> Son dos preguntas distintas y se responden por separado. El punto 4 del ADR
> 0028 exige teclear la contraseña para los cambios **aunque se haya entrado con
> Google**, así que `solo_google` no borra el hash ni lo invalida: solo dice que
> con él no se entra. `cambios.ts` y `perfil-controller.ts` no cambian.

Tres decisiones de este bloque que **no son de estilo**:

1. **El candado se comprueba DESPUÉS de verificar la contraseña**
   (`app/api/auth/login/route.ts`). Antes sería enumeración gratis: bastaría
   probar correos para saber cuáles existen. Puesto después, el mensaje solo lo
   oye quien ya demostró tener la credencial.
2. **`solo_google` NO viaja en `auth_usuario_por_email()`.** El primer intento
   fue añadirle la columna, como hizo `20260825_sesion_metodo.sql` con la de
   sesión — y rompió `reaplicacion.e2e.test.ts`, porque
   `20260720_hard1_usuarios_rls.sql:40` la crea con `create or replace` **sin la
   guarda de `to_regprocedure`** que sí lleva su vecina. Ponérsela habría sido
   editar una migración ya aplicada en producción (R3) y romper el guard de
   checksums de toda la flota. Se lee aparte, por `qConTenant`: cuando hace falta
   el tenant ya se conoce.
3. **Los códigos van con `sha256`, no bcrypt.** Un código es de 74 bits
   aleatorios: no hay diccionario que atacar, y bcrypt ahí solo compra latencia
   en la puerta donde menos conviene tenerla.

Y una que manda sobre las demás, con su e2e: **una cuenta desactivada no entra ni
con código**. Un código es una llave, no un permiso — si a alguien se le retiró
el acceso, se le retiró por todas las puertas.

### Regenerar: la misma ruta, dos operaciones (B6)

`POST /api/perfil/codigos-recuperacion` hace dos cosas distintas y la frontera es
`codigos_vistos_en`:

| Caso | Pide contraseña | Por qué |
|---|---|---|
| Primer lote (`codigos_vistos_en is null`) | **No** | Es la SALIDA del cerrojo. Pedirla encerraría a quien entró con Google y todavía no tiene ninguna |
| Regenerar (ya confirmó uno) | **Sí**, `exigirReautenticacionSiempre()` | Es un cambio: invalida en silencio los códigos que su dueño tiene en papel |

El guard es el **incondicional**, no `exigirDesbloqueo()`: el interruptor del
tenant no puede decidir esto. Y queda en la bitácora **sin los códigos dentro** —
regenerar es lo primero que haría quien se llevara una sesión abierta, así que el
dueño legítimo tiene que poder reconocer el «yo no hice eso».

> [!important] El orden importa, y hay una e2e que solo vigila eso
> Un 403 que ya hubiera borrado el lote sería **peor** que no tener candado: el
> atacante no entra y el dueño se queda fuera igualmente. El guard corre antes
> del `delete`, y `regenerar-codigos.e2e.test.ts` lo comprueba entrando con un
> código de los viejos después del rechazo.

### Los DOS cerrojos de `exigir()` van en un orden, y la interfaz en el otro

Encontrado el 07/09 al recorrer la cadena completa:

- El servidor corta **primero** por la contraseña temporal (`auth.ts:204`) y
  **después** por los códigos (`auth.ts:230`) — comprobadas de nuevo el 05/10.
- El `AuthGate` lleva al usuario **primero** a los códigos.

**No es un fallo:** las dos pantallas están exentas del guard a propósito, así que
ninguna se bloquea a sí misma. Pero tiene una consecuencia práctica que conviene
saber: **confirmar los códigos NO abre la aplicación**. Sigue cerrada, ahora por
la otra razón, y las dos contestan 403. Quien depure esto por el código de estado
y no por el mensaje va a mirar el cerrojo equivocado.

### Cómo nace el Dueño de una instancia (A3.1)

Desde el 07/09 `/api/bootstrap` **no recibe ninguna contraseña**, y si se la mandan
responde **400**. El Dueño nace así:

| Columna | Valor | Por qué |
|---|---|---|
| `password_hash` | aleatorio, `passwordAleatoria()` | **NO nulo, y es deliberado.** Un usuario sin hash queda encerrado: no puede desbloquear dinero ni tocar su perfil (`auth.ts:48-66`) |
| `solo_google` | `true` | La contraseña no abre la puerta (ADR 0028) |
| `debe_cambiar_password` | `true` | Es lo que le abre la excepción del ADR 0018 para fijar **la suya** sin teclear la anterior — que no sabe |

> [!important] Es el único sitio que enciende `solo_google`
> B3 construyó el candado y nada lo ponía. Lo pone el bootstrap, y solo ahí: las
> altas normales (`/api/signup`, `/api/tenants`) lo dejan en `false`, porque el
> punto 3 del ADR 0028 dice que los demás usuarios eligen.

> [!warning] El correo del alta pasa a ser crítico
> Ya no hay clave que entregar, así que **ese correo ES la forma de entrar**: tiene
> que ser la cuenta de Google del Dueño. Con uno equivocado nace una organización
> a la que no puede entrar nadie, y la puerta del bootstrap se cierra detrás.

### La cadena completa, medida una vez (B5)

`lib/test/primer-dia-dueno.e2e.test.ts` recorre el primer día del Dueño de una
instancia nueva: entra con Google → guarda sus códigos → fija su primera
contraseña sin teclear la temporal (ADR 0018) → desbloquea los cambios con ella →
y toca el dinero.

Existe porque **cada eslabón tenía prueba y la cadena no**. Y el eslabón que la
sostiene es el tercero: la contraseña que generó el operador del alta **el Dueño
no la conoce**, así que sin la excepción del ADR 0018 el desbloqueo le pediría
algo que para él no existe — y con `exigir_reautenticacion` en `true` por omisión
desde el 28/08, eso significaría que **el Dueño de cada instancia nueva no puede
facturar**. La cadena está entera; lo que no estaba era la prueba de que lo
estaba.

> [!warning] El arnés tiene DOS puertos auxiliares, y compartirlos rompe en diferido
> `servidor-e2e.ts` usa el **3311**, el doble de Google el **3312**
> (`doble-google.ts:21`) y el servidor sin Google de las pruebas del bootstrap el
> **3313**. Los tres distintos a propósito: el 07/09 el último estrenó el 3312 y
> no se notó, porque el único archivo con doble corría ANTES. Al aparecer el
> segundo, CI murió en un archivo que no tenía nada que ver, once ficheros
> después, con un mensaje que mandaba a buscar un doble suelto inexistente.
>
> Y el que dejó el puerto tomado fue el otro defecto del mismo sitio: las
> opciones del `spawn` escritas EN LÍNEA, sin `detached`. Sin él el hijo no
> lidera su grupo, `process.kill(-pid)` se va en ESRCH y el `next start`
> sobrevive con el puerto. Es exactamente el fallo que `proceso-e2e.ts` existe
> para no repetir — **y se repitió en cuanto alguien volvió a escribirlas a
> mano**. Si lanzas un proceso en una prueba: `opcionesDeProceso()`,
> `vigilarErrores()` y `esperarMuerte()`, los tres.

Cobertura del bloque: `lib/test/codigos-recuperacion.e2e.test.ts`,
`lib/test/codigos-vistos.e2e.test.ts`, `lib/test/solo-google.e2e.test.ts`,
`lib/test/regenerar-codigos.e2e.test.ts` y `lib/test/primer-dia-dueno.e2e.test.ts`.

## El gate de sesión, y de dónde sale el origen de su redirección

`middleware.ts:175-178`. Sin cookie `spaces_sesion` en una ruta no pública, se
responde **307 con una `Location` ABSOLUTA construida desde la cabecera `Host`** —
`https://g500.space-os.io/spaces-dooh/login/`. Lo mismo hace la compatibilidad de
las rutas viejas `/demo/*` (`middleware.ts:102-109`, 308).

> [!danger] 2026-09-17 · la `Location` relativa devolvía **500 en toda la flota**
> **Esta sección decía «relativa, nunca una URL absoluta» y estaba equivocada.**
> `v0.5.0` llegó al canal `estable` el 17/09 y, medido en **g500 y en DEMO**,
> cualquier ruta protegida sin sesión pasó a devolver HTTP 500:
>
> ```
> TypeError: Invalid URL ... code: 'ERR_INVALID_URL',
>                            input: '/spaces-dooh/login/'
> ```
>
> **El mecanismo, verificado en el propio Next**
> (`node_modules/next/dist/server/web/adapter.js:242-248`): el adaptador de
> middleware **siempre** parsea la cabecera `Location`, con
> `new NextURL(redirect, …)` sobre `new URL()` **sin base**. Una relativa no es
> una URL absoluta. **En Next 14.2.29 un middleware no puede devolver `Location`
> relativa** — no es estilo, es que ese camino no existe.
>
> El RFC 7231 §7.1.2 sí las permite. El párrafo que las defendía era correcto
> sobre HTTP y falso sobre este framework.
>
> Decisión y sus cuatro capas de acotación: **[ADR 0033](../../docs/adr/0033-el-origen-de-las-redirecciones-sale-del-host.md)**.

> [!danger] Y las TRES comprobaciones dieron verde sobre la aplicación rota
> Es lo más caro del episodio, porque no fue mala suerte:
>
> | Comprobación | Por qué no lo vio |
> |---|---|
> | `middleware.test.ts` | Llama a `middleware()` a pelo: el `new URL()` que revienta está en el **adaptador**, por encima |
> | Smoke de `promover.yml:260-261` | Mira `/login/` y `/api/auth/metodos/`, **las dos públicas**: el gate no se dispara |
> | Salud de `update.sh` | La misma ruta pública |
>
> El arreglo tocó **sólo** el camino del redirect, y ninguna de las tres pasa por
> ese camino. **DEMO validó `v0.5.0` en verde sin ejecutar la línea que rompía.**
>
> De ahí la regla que ahora sujeta esto: **toda prueba de una redirección
> comprueba que su `Location` sobrevive a `new URL()`**.

> [!danger] 2026-09-09 · esto dejó una instancia de cliente inalcanzable
> Hasta hoy las dos redirecciones se construían con `request.nextUrl.clone()`. En
> la instancia `g500` eso contestaba:
>
> ```
> location: https://localhost:3000/spaces-dooh/login/
> ```
>
> **Y no era nginx ni `APP_URL`.** Medido con tres pruebas: por el dominio, y
> directo al contenedor **con la cabecera `Host` correcta**, salía igual; la
> redirección de `next.config.mjs` —que no pasa por el middleware— salía
> relativa y bien. `APP_URL` estaba correcta en el `.env` de la instancia.
>
> **El mecanismo:** `request.nextUrl` no toma su origen de la cabecera `Host`,
> sino de la dirección donde escucha el propio servidor — `HOSTNAME` y `PORT` de
> la imagen (`Dockerfile:72-73`), que Next presenta como `localhost:3000`. O sea
> que el middleware mandaba al cliente a la dirección **interna del contenedor**.

De las tres opciones posibles **quedó una en pie**, y conviene que quede escrito
por qué, para que nadie reintroduzca las otras dos:

| Alternativa | Por qué no |
|---|---|
| `Location` **relativa** | **Imposible**: `ERR_INVALID_URL` en el adaptador de Next. Es el fallo del 17/09 |
| `process.env.APP_URL` | El middleware se compila a un bundle donde `process.env` puede quedar horneado **en el BUILD**. Sería el mismo error que `HSTS` y `NEXT_PUBLIC_AUTOREGISTRO`: un valor **por instancia** congelado en el artefacto de **toda la flota** |
| **La cabecera `Host`** | **Es la elegida** (ADR 0033). Su riesgo —*open redirect*— es real y se acota, ver abajo |

El origen lo construye **`origenPublico()`** en `lib/host.ts`, que **sólo admite lo
que tiene forma de nombre de máquina** (`/^[a-z0-9.-]+(:\d{1,5})?$/` tras `trim` y
`toLowerCase`), con el esquema que anuncie `x-forwarded-proto`.

> [!important] El `Host` decide el ORIGEN, nunca el DESTINO
> La ruta es siempre interna, fija y literal (`/login/`, `/inicio/`, la subruta de
> `/demo`). **Ningún valor de la petición elige a dónde va el usuario.** Y el
> `Host` sigue sin entrar en la cadena de datos y sin resolver tenant ni
> organización — el modelo de subdominios por tenant está muerto (ADR 0022) y
> sigue estándolo.
>
> Las otras tres capas: **nginx filtra por `server_name`**; `origenPublico()` tumba
> el userinfo, la barra, la contrabarra, la query, el fragmento y los espacios; y
> si el `Host` no vale **se cae al origen interno**, que rompe la redirección de
> forma visible en vez de desviar a un tercero de forma invisible.

> [!warning] Al construir la cabecera a mano, el `basePath` ya no se antepone solo
> Lo hacía Next al redirigir con `nextUrl`. Ahora lo pone `redirigir()`
> (`middleware.ts:78-87`), junto con la barra final que exige
> `trailingSlash: true` — sin ella Next añadiría otro salto para ponerla.

Cobertura: `apps/web/middleware.test.ts`. Los negativos son los que sujetan esto:
que la `Location` **no contenga** `localhost` ni `:3000`, que con sesión no se
redirija, que `/login` no rebote sobre sí mismo, que **un `Host` que no es un
nombre no cuele otro origen** (siete formas probadas, entre ellas
`usuario:clave@evil.com` y `evil.com/@robado.com`), que la ruta de destino **no la
decida nunca el `Host`**, y sobre todo que toda `Location` **sobreviva a
`new URL()`**, que es literalmente lo que hace el adaptador de Next.

## CSRF — double-submit

`middleware.ts:111-145`. En `POST/PUT/PATCH/DELETE` sobre `/api/`, si hay cookie de
sesión, exige `x-csrf-token == spaces_csrf`. El front parcha `window.fetch` para
reenviarlo (`lib/csrf-client.ts:36-66`).

**Exentos** (no dependen de la cookie): `/api/auth/login`, `/auth/forgot`,
`/auth/reset`, `/auth/logout`, `/api/signup`, `/api/portal/`, `/api/firma/`,
`/api/propuestas/publica/` y, desde el 26/08, **`/api/bootstrap`**
(`middleware.ts:119-133`).

> [!important] La exención de `/api/bootstrap` no es su protección
> Se exime porque **no hay sesión que proteger**: la base está vacía, no existe
> cookie. Su cerrojo real es triple y **ninguno es el CSRF**: `BOOTSTRAP_TOKEN`
> presente y coincidente, `tenants` vacía, y 10/h por IP; si falla cualquiera
> contesta **404, nunca 401** — para no confirmar que la ruta existe. Hay una
> prueba dedicada a que esa exención **no se derrame** a rutas vecinas
> (`0b7e10a`).

> [!tip] Las rutas de Google no necesitan exención
> Son `GET`, y el filtro solo mira mutaciones.

## Permisos (RBAC)

`rol_permisos (rol, modulo, accion)` — `ver | crear | aprobar | facturar`.

> [!warning] La matriz de permisos es GLOBAL
> `rol_permisos` **no tiene `tenant_id` ni RLS** (`db/schema.sql:75-80`). El RBAC
> es de la instalación entera, no por organización. Ver [[preguntas-abiertas]].

> [!danger] No hay atajo para el Dueño: si la tabla está vacía, no ve nada
> `permisosDeRol` y `tienePermiso` (`auth.ts:163-179`) son consultas directas a
> `rol_permisos`, **sin excepción por rol**, y `exigir()` es fail-closed. Ningún
> rol —tampoco `DUENO`— tiene privilegio implícito.
>
> Eso convierte el contenido de la tabla en parte del producto, y hasta el
> 19/08 **no viajaba con él**: `db/schema.sql:75-80` la crea vacía y lo único
> que la sembraba era `20260804_modulo_inventario.sql:22`, cinco filas de un
> módulo. Una instancia recién aprovisionada nacía con el Dueño encerrado fuera
> de su propia aplicación. Lo siembra
> `db/migrations/20260819_semilla_rol_permisos.sql` — 25 filas · 8 módulos ·
> 3 roles — y **al día siguiente** lo completa
> `20260820_catalogo_permisos_completo.sql`: **41 filas · 9 módulos · 5 perfiles**
> (`:2`, `:126-127`). Esa es la cifra vigente. El detalle, en [[migraciones]].
>
> Las dos migraciones existen porque **había DOS catálogos y ganaba el que
> corriera último**, sin error y sin aviso: en el ensayo el Dueño pasó de 19 a 24
> permisos solo por el orden. Lo que impide que dos listas diverjan no es que hoy
> coincidan — es que **solo exista una**.

> [!warning] ~~Dos roles del enum siguen sin una sola fila~~ — RESUELTO el 20/08, y con dinero de por medio
> Esta nota afirmó hasta el **27/08** que `IMPRENTA` y `FINANZAS` entraban y
> recibían 403 en todo. **Dejó de ser cierto el 20/08**, siete días antes, con
> `20260820_catalogo_permisos_completo.sql`: `IMPRENTA` pasó de 0 a **3**
> permisos (`:117-119`) y `FINANZAS` de 0 a **4** (`:120-123`).
>
> Lo que hay que mirar dos veces es el cuarto de `FINANZAS`: **`facturar`**, que
> es acción de **dinero irreversible — zona R4** ([[zonas-de-riesgo]]). Fue una
> decisión expresa, no un efecto colateral, y la migración **es aditiva**: al
> actualizarse, una instancia que ya existía **gana** esas filas. Quien dé de
> alta un usuario `FINANZAS` le está dando la facturación.
>
> Los roles siguen ofreciéndose en `lib/roles.ts:70-71` (`ROLES_ASIGNABLES`), y
> `CLIENTE` sigue retirado de esa lista por el ADR 0010 (`lib/roles.ts:72-73`) — esas
> tres citas también habían derivado.
>
> **2026-10-05:** y volvieron a moverse, esta vez de archivo. La lista vivía en
> `components/demo/shell/nav.ts`; el ADR 0040 (29/09) la mudó a `lib/roles.ts`, y
> `nav.ts:310` solo la reexporta como `ROLES`. Las citas viejas a `nav.ts:136-141`
> mandaban a una entrada del menú.

## Reautenticación para cambios sensibles (ADR 0009 + ADR 0036)

Para tocar dinero o catálogo hay que desbloquear con **una de dos** contraseñas:
la propia de login, o una **compartida** que asigna el Dueño (ADR 0036, ver más
abajo). Cualquiera de las dos desbloquea esa sesión 15 minutos.

| Pieza | Dónde |
|---|---|
| Interruptor por organización | `tenants.exigir_reautenticacion` (**apagado por defecto**) |
| Contraseña compartida (ADR 0036) | `tenants.cambios_password_hash` — `null` = sin asignar |
| Estado del desbloqueo | `sesiones.desbloqueo_expira_en` — **en el servidor** |
| Con cuál se concedió | `sesiones.desbloqueo_es_propio` (ADR 0036) |
| Duración | `DESBLOQUEO_MINUTOS = 15` (`cambios.ts:58`) |
| Sin exención por rol | Retirada a propósito (ADR 0009) |

`exigirReautenticacionSiempre()` (`cambios.ts:301-306`) ignora el interruptor
**y además exige `desbloqueo_es_propio = true`**: tocar el **acceso** de otra
persona no debe depender de una preferencia del tenant, y tampoco basta con la
contraseña compartida — solo la propia prueba identidad. Es lo que protege
`/api/usuarios/[id]/restablecer`.

> [!success] ADR 0036 (21/09) — la contraseña compartida vuelve, con alcance acotado
> El ADR 0009 había retirado `tenants.cambios_password_hash` porque un secreto de
> equipo no prueba identidad. El dueño del producto pidió que volviera, a
> propósito, para el candado general — la migración
> `20260921_restaura_contrasena_compartida_cambios.sql` la trae de vuelta.
> **Pero no para todo:** `desbloquear()` (`cambios.ts:192-237`) prueba primero la
> contraseña propia (si coincide, el desbloqueo sirve para todo) y solo si no
> coincide prueba la compartida (si coincide, el desbloqueo **no** sirve para
> `exigirReautenticacionSiempre`). `fijarContrasenaCambios()` la asigna, solo el
> Dueño, con la misma regla que cualquier otra contraseña del sistema.
>
> **La UI que muestra esto:** `ControlCambiosPanel.tsx` (Administración) tiene el
> formulario para asignar/rotar; `DesbloqueoCambios.tsx` (el modal que ve
> cualquier rol) dejó de decir «contraseña del Dueño» — ese texto describía el
> mecanismo de ANTES del ADR 0009 y llevaba semanas desactualizado, y fue lo que
> disparó esta conversación.

> [!danger] INVARIANTE: todo usuario tiene `password_hash`
> `cambios.ts:221-224` responde *«Tu usuario no tiene contraseña»* —desde el ADR
> 0036, solo si **tampoco** hay compartida— y `perfil-controller.ts:85-93` exige
> `passwordActual`. Un usuario con
> `password_hash = null` **no puede** cambiar su correo, ni salir de
> `debe_cambiar_password`: sigue encerrado sin salida por esas dos vías. **Desde
> el ADR 0036 sí puede desbloquear el candado general de cambios**, si el Dueño
> asignó una contraseña compartida — pero nunca `exigirReautenticacionSiempre`,
> que solo acepta la propia.
>
> El invariante se sostiene en dos sitios: `crearUsuario()` lanza si no recibe
> contraseña (`usuarios-repo.ts:78`), y el alta «entra con Google» **genera una
> que nadie ve** en vez de dejar el campo vacío (`4206ab2`). Es la solución por
> construcción a la restricción 4 del ADR 0012.
>
> **No introduzcas un camino de alta que deje el hash nulo.** Ver
> [[flujo-acceso-con-google]].

> [!warning] «Encerrado sin salida» dejó de ser cierto el 25/08 — el ADR 0018 abre UNA puerta
> Este párrafo describía un punto muerto real: quien entra con Google recibe una
> contraseña que **nadie ve**, y `PATCH /api/perfil` le pedía justo esa para poder
> cambiarla. El ADR 0018 lo resolvió, y conviene leer la excepción entera antes de
> tocar nada de aquí: son **cuatro condiciones que van juntas**
> (`perfil-controller.ts:37-59`: el comentario y `puedeFijarSinAnterior()`), y cada una tapa un abuso distinto.
>
> | Condición | Qué impide |
> |---|---|
> | `debeCambiarPassword` | La excepción es de **un solo uso por cuenta**: en cuanto pone la suya, deja de aplicar |
> | `metodoSesion === 'google'` | No basta con *poder* usar Google: hay que haber entrado por ahí **en esta sesión** (de ahí `sesiones.metodo`) |
> | Identidad vinculada | Defensa en profundidad: hoy la implica la anterior, pero una tercera vía de entrada no debe heredar la excepción por descuido |
> | `!cambiaEmail` | **La más importante.** Poner tu primera contraseña, no apropiarte de la cuenta: con el correo abierto, una sesión robada se quedaría con la cuenta entera |
>
> **El invariante de arriba no cambia**: el hash sigue sin ser nunca nulo. Lo que
> cambia es que ahora hay una forma legítima de sustituir el generado.

## Contraseñas

Política única (`apps/web/lib/password.ts:40-47` `motivoPassword` y `:62-65` `validarPassword`): ≥8 caracteres, al menos una
letra y un número, sin espacios. **Ya no vive en `auth.ts`** — salió a
`lib/password.ts` el 10/08 (`cde5f58`) y `auth.ts:44` solo la reexporta. Desde
I18N-01 (30/09) la regla devuelve además un **código** (`motivoPassword`) que el
navegador traduce; `validarPassword` sigue dando la misma frase en español.
La comparten signup, alta de usuarios y cambio de perfil — y
`passwordAleatoria()` (`auth.ts:63-66`) la **construye** en vez de confiar en el
azar, porque base64url puede salir sin letra o sin dígito y el alta fallaría una
vez de cada tantas.

Restablecimiento por correo: `password_resets`, token de 256 bits, un solo uso,
60 minutos, y **borra todas las sesiones del usuario**
(`password-reset-repo.ts`). Está apagado en producción
(`NEXT_PUBLIC_RECUPERAR_PASSWORD`) porque no hay correo saliente.

El correo sale en el **idioma de la instancia** (ADR 0049) desde el 04/11:
`forgot/route.ts` pasa `await idiomaDeLaInstancia()` a `asuntoCorreoReset` y
`htmlCorreoReset` (`lib/server/email.ts`). En `es` es el literal de siempre,
byte a byte; en/it salen de `cuenta.correo.reset.*`. La lectura del idioma va
**dentro** del `try` del envío: si la base no contesta, lanza, el correo no sale
(nunca en otro idioma) y la respuesta sigue siendo la genérica. Solo se lee si el
correo existe. Lo atan `correo-reset-idioma.test.ts` y `correos-idioma.test.ts`.

**Invitación de usuarios (06/10, [ADR 0044](../../docs/adr/0044-invitacion-de-usuarios-con-enlace-para-elegir-contrasena.md)).**
La misma tabla y la misma página, con otra vigencia: `POST /api/usuarios` con
`invitar: true` crea la cuenta con `passwordAleatoria()` y emite un token de
**72 h** (`crearInvitacion`, `password-reset-repo.ts:91`) con el tenant de la
**sesión** de quien invita. El enlace (`/recuperar/<token>?bienvenida=1`) se manda
por correo si lo hay; si no —el caso de hoy— o si el envío falla, vuelve al
administrador para que lo pase (`usuarios-controller.ts:155`). `invitar` con
`password` o con `entraConGoogle` es un 400.

> [!important] Desde el 06/10 la bandera apaga PEDIR un enlace, no USARLO
> `NEXT_PUBLIC_RECUPERAR_PASSWORD=0` solo se comprueba en `/api/auth/forgot`, el
> único emisor público. `/api/auth/reset` ya no la mira: con ella, la invitación
> moría con 503 en todas las instancias, que nacen con la bandera en 0. Lo fija
> `lib/server/invitacion-interruptor.test.ts`; el flujo entero, por HTTP y con la
> RLS real, `lib/test/invitacion-usuario.e2e.test.ts`.

> [!note] `password_resets` pasó a fail-closed el 07/08
> `20260807_password_resets_rls.sql` (`f703c1c`). Ya **no** es una tabla exenta
> de RLS: cumple el mismo invariante que el resto. Queda una parte pendiente,
> anotada por la propia sesión que lo hizo para el 10/08 (`ba8cb12`).

## Rate limiting

En memoria, ventana fija (`lib/server/rate-limit.ts`). **Por instancia**: si
algún día se escala a varias, deja de valer.

| Ruta | Límite |
|---|---|
| login | 10 / 5 min por IP **+ 10 fallos / 15 min por cuenta** (21/10, ver abajo) |
| forgot | 5 / 15 min por IP + 3 / h por correo |
| reset | 10 / 15 min |
| signup | 5 / h por IP |
| google/inicio | 10 / 5 min por IP |
| desbloquear | 5 / 5 min por usuario+IP |
| bootstrap | 10 / h por IP (`app/api/bootstrap/route.ts:64`) — **pasarse contesta 404**, no 429 |

> [!important] 2026-10-21 · SEG-21OCT — el login también limita POR CUENTA
> El de IP no frena a quien cambia de dirección (un /64 de IPv6 son millones),
> así que contra el correo de una persona no había tope. Cubo nuevo
> `login:cuenta:<correo en minúsculas y sin espacios>` (`app/api/auth/login/route.ts`):
>
> - cuenta **solo los fallos**: se mira con `consultar()` antes de verificar y se
>   anota con `limitar()` solo en el 401; un login correcto lo vacía (`olvidar()`);
> - con la cuenta bloqueada **ni la contraseña correcta entra** (429 con `Retry-After`);
> - un correo que **no existe** se bloquea igual y con el mismo texto: si no, el
>   429 diría qué correos tienen cuenta.
>
> **El precio, aceptado:** quien sabe el correo de alguien puede dejarle la
> contraseña sin servir 15 minutos. Google y los códigos de recuperación no
> pasan por aquí. Lo fija `lib/server/login-limite-cuenta.test.ts`, contra la
> ruta real con la base simulada.

> [!important] 2026-10-21 · SEG-21OCT — dos reglas nuevas de sesión y credenciales
> - **Cambiar la contraseña o el correo propios cierra las DEMÁS sesiones**
>   (`perfil-controller.ts` → `cerrarOtrasSesionesDeUsuario`, `usuarios-repo.ts`).
>   Conserva la que hizo el cambio: `/api/perfil` le pasa su token de la cookie.
>   Hasta ese día era el único de los tres caminos de cambio de contraseña que no
>   cerraba ninguna (el restablecimiento y el enlace de recuperación sí). El
>   `delete` usa `token is distinct from $2`: con `<>` y un token nulo no borraría
>   nada, sin error.
> - **La contraseña de un Dueño solo la restablece otro Dueño** (guard 4 en
>   `lib/guardas-usuarios.ts`; el repo lo activa cuando se escribe un
>   `passwordHash`). Antes ningún guard saltaba, porque restablecer no quita el
>   rol, y la respuesta trae la temporal en claro: un administrador entraba como
>   el Dueño. Ver [[02-Backend/roles-de-venta]].

## Con la base caída: 503 con JSON, nunca un 500 vacío

> [!danger] 2026-09-30 · el login contestaba un 500 SIN CUERPO con Postgres apagado
> La consulta de `auth_usuario_por_email` estaba fuera de cualquier try: la
> excepción de `pg` escapaba del handler y Next devolvía su 500 vacío. La
> pantalla lo convertía en «Failed to execute 'json' on 'Response': Unexpected
> end of JSON input». `/api/auth/metodos` (no toca la base) daba 200 y
> `/api/auth/me` sin cookie daba 401, así que **desde fuera parecía un fallo del
> login y no de la base**.

**El contrato:** toda ruta de `app/api/auth/**` que toca la base pasa sus
excepciones por `respuestaError()`, y `respuestaError()` reconoce una base que no
responde (`esBaseNoDisponible()`, en `lib/server/errores.ts`) y contesta **503**
con `{ error: MENSAJE_BASE_NO_DISPONIBLE }` (`errores.ts:139`, devuelto en
`:218-222` y, desde I18N-05, traducido al idioma de quien pide) —«El servicio no está disponible en
este momento. Intenta de nuevo en unos minutos.»—. El host, el puerto y el código
van al log y **solo** al log.

`esBaseNoDisponible()` mira el `code` y los hijos de un `AggregateError`, no el
texto: con `localhost`, `pg` en Node 24 lanza un `AggregateError` con
`code: 'ECONNREFUSED'` y **`message` vacío** (medido el 30/09). Reconoce los
códigos de red (`ECONNREFUSED`, `ETIMEDOUT`, `ENOTFOUND`…), los SQLSTATE de
«ahora no» (clase `08`, `57P01-03`, `53300`) y los dos textos de `pg` sin código
(timeout del pool, conexión terminada). Como vive en `respuestaError`, **todas**
las rutas que ya lo usaban pasan de 500 a 503 ante una caída; los 4xx de la
petición (`ERRORES_PG`) no cambian.

| Ruta | Antes, con la base caída | Ahora |
|---|---|---|
| `POST login` | 500 vacío | 503 JSON |
| `POST codigo` | 500 vacío | 503 JSON |
| `GET me` (con cookie) | 500 vacío | 503 JSON — sin cookie sigue 401, no toca la base |
| `POST logout` (con cookie) | 500 vacío | 503 JSON — **no** limpia las cookies: la sesión sigue viva en la base |
| `GET reset` | 500 vacío | 503 JSON |
| `POST reset` | 500 JSON («Error interno») | 503 JSON |
| `POST forgot` | 200 genérico | sin cambios: se lo traga a propósito (anti-enumeración) |
| `GET google/callback` | redirección `?google=invalido` | sin cambios: ya tenía try |
| `GET google/inicio`, `GET metodos` | — | no tocan la base |

El cliente (`apiLogin` en `lib/auth-real.ts`) ya no hace `res.json()` a ciegas:
si el cuerpo no es JSON dice «no disponible» en un 5xx y el genérico en un 4xx,
y un fallo de red sale en español. Los mensajes del servidor se enseñan tal cual.

Pruebas: `lib/server/auth-base-caida.test.ts` (las seis rutas con la base
simulada), `lib/server/errores-base-caida.test.ts` (la clasificación),
`lib/auth-real.login.test.ts` (el cliente) y `lib/test/login-sin-base.e2e.test.ts`
(un `next start` real apuntado a un puerto cerrado; puerto propio,
`PUERTO_E2E_SIN_BASE`, 3314 por omisión).

## Deuda conocida

1. ~~`app/api/tenant-activo/route.ts:23` usa `process.env.COOKIE_SECURE === '1'`
   en vez de `cookieSecure()`.~~ **Resuelta el 2026-10-05**: la cookie
   `spaces_tenant_activo` decide `Secure` con `cookieSecure()`, como
   `spaces_sesion` y `spaces_csrf`. Antes, en producción sin `COOKIE_SECURE`,
   esta cookie salía sin `Secure` y las otras dos no. La prueba es
   `lib/server/tenant-activo-cookie.test.ts`. Ver [[preguntas-abiertas]] P9.
2. No hay purga de `sesiones` ni `password_resets` vencidos.
3. No hay rotación de sesión ni sliding expiration.

## Relacionadas
[[multi-tenancy-y-rls]] · [[flujo-login]] · [[flujo-acceso-con-google]] ·
[[api-endpoints]] · [[decisiones]] · [[zonas-de-riesgo]] · [[MOC-Proyecto]]
