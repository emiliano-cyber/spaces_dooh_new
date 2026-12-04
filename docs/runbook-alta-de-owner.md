# Runbook — dar de alta a un owner

**Qué es un alta, y qué no.** Dar de alta a un owner es **aprovisionar una
instancia entera**: su servidor, su base de datos y su dominio. No es insertar
una fila en `tenants`. Si alguien busca aquí un `INSERT`, está en el modelo que
murió el 2026-08-12 — ver
[`vault/01-Arquitectura/modelo-instancias-soberanas.md`](../vault/01-Arquitectura/modelo-instancias-soberanas.md).

La herramienta es [`infra/scripts/provision-instancia.sh`](../infra/scripts/provision-instancia.sh).
Este documento explica **cuándo** se corre cada modo y **qué hay que tener antes**.

---

> [!important] Si el alta se pidio DESDE EL PANEL, este runbook empieza en el paso 4
> Desde el ADR 0027 hay dos caminos, y este describe el **manual**. Si la solicitud entro
> por el formulario de `space-os.io/flota/altas/`, el ejecutor ya hizo los pasos 1, 2 y 3
> —y desde el 2026-09-07 tambien **levanta la aplicacion**, que antes esperaba al cron de
> las 4:17—. Lo que queda es el certificado, la primera empresa y las comprobaciones.
>
> **Y va todo como `altas`**, no como root: el ejecutor crea el droplet con la clave de
> `altas` y DigitalOcean inyecta solo esa, asi que root del PADRE recibe
> `Permission denied (publickey)`.
>
> La tarjeta con esos comandos es **`docs/evidencias/TH-ALTA_despues-del-formulario.txt`**,
> con copia en `Downloads`.


## Lo que hace falta antes de empezar

| | Qué | Quién lo da |
|---|---|---|
| 1 | **El dominio** que el owner quiere usar (`inventario.suempresa.com`) | Comercial, confirmado con el owner |
| 2 | **El correo del Dueño** — su identidad para entrar y su única vía de recuperación | El owner |
| 3 | **Un servidor**: uno que ya exista (`--host`) o crearlo (`--crear-droplet`) | Ver «la decisión pendiente» |
| 4 | **Acceso `ssh` como root** a ese servidor desde tu máquina | Infra |
| 5 | El **registry** de imágenes y un **`REGISTRY_TOKEN` de solo lectura propio de este cliente** | AS OOH — ver «El token del registro» abajo (D5) |
| 6 | El **cliente OAuth de Google** de esta instancia: `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` | AS OOH — ver «Google» abajo (D4) |
| 7 | **`CERTBOT_EMAIL`**: el correo **del cliente** para Let's Encrypt | El owner (D2) |
| 8 | La **zona horaria** del cliente, si no es la del centro de México | El owner (D7) |

> [!note] Corregido el 2026-12-04 (ADR 0054): dos avisos de aquí eran historia
> - «El alta NO se puede terminar hoy, falta el registry»: el registry se decidió
>   el **31/08** (`docs/evidencias/registry-TH-P4b.txt`).
> - «En qué cuenta nacen las instancias sigue sin decidirse»: **D3, 04/12** —
>   el droplet vive **en la cuenta del cliente**. El guion sigue teniendo los dos
>   modos; el normal es `--host <ip>` sobre el droplet que el cliente creó en su
>   cuenta. `--crear-droplet` nace en la cuenta configurada en `doctl` y, desde
>   el 04/12, en **Ubuntu 24.04** por omisión (antes 22.04, con PostgreSQL 14,
>   y el propio guion se negaba a seguir).

## Antes de cualquier alta: lo que decidió el ADR 0054 (2026-12-04)

Vale para los **dos caminos**: este (A, `provision-instancia.sh`) y el del
droplet propio del cliente (B, `instalar-hijo.sh`, tarjeta
`docs/evidencias/alta-droplet-propio.txt`).

### Google (D4) — lo crea AS OOH, una vez por instancia

El Dueño entra con Google, y sin el cliente OAuth la instancia **no puede crear
al Dueño**: `/api/bootstrap` contesta 503, y `instalar-hijo.sh` ni lo intenta
(se para antes de tocar nada si faltan las dos variables).

En la **Google Cloud Console de AS OOH**:

1. **APIs y servicios → Pantalla de consentimiento de OAuth.** Tipo de usuario
   **Externo**, y el estado de publicación **«En producción»**, no «Prueba».
   En «Prueba» solo entran las cuentas apuntadas como usuarios de prueba: el
   Dueño del cliente vería «acceso bloqueado». La aplicación pide solo
   `openid email profile` (`apps/web/lib/server/google-oauth.ts`), que no son
   permisos sensibles, así que publicar no exige la verificación de Google.
2. **APIs y servicios → Credenciales → Crear credenciales → ID de cliente de
   OAuth**, tipo **Aplicación web**, con el nombre de la instancia.
3. **URI de redireccionamiento autorizado**, UNA por dominio, exactamente así
   (con la barra final: Google compara carácter por carácter y no sigue
   redirecciones):

   ```
   https://<dominio>/spaces-dooh/api/auth/google/callback/
   ```

4. Copia el ID y el secreto y pásalos **por entorno**, nunca como argumento:

   ```bash
   export GOOGLE_CLIENT_ID='<id>'  GOOGLE_CLIENT_SECRET='<secreto>'
   ```

   En el camino A van al `app.env` de la instancia (paso 5.5 del manual); en el
   B los lee `instalar-hijo.sh`, que escribe `GOOGLE_OAUTH=1`, las dos claves y
   la URI de retorno.

> **Un cliente OAuth por instancia, no uno compartido.** Es la misma lógica que
> el token del registro (D5): el secreto vive en el droplet del cliente, y si un
> cliente se va, borrar SU cliente OAuth no toca a nadie más. Con uno compartido
> habría que rotar el secreto en toda la flota. (Criterio del agente que
> escribió esto, 04/12; el ADR solo fija que lo crea AS OOH.)

### El token del registro (D5) — uno por cliente, de solo lectura

Con un token compartido, revocar el de un cliente que se va corta las
actualizaciones de **toda** la flota. Por eso uno por cliente:

- **Emitirlo:** panel de DigitalOcean de la cuenta del registro → **API →
  Tokens → Generate New Token**. Nombre `registro-<instancia>`, caducidad la que
  se acuerde con el cliente, y **alcance personalizado (custom scopes) con solo
  `registry: read`**. Se enseña una vez: va directo al entorno del alta
  (`export REGISTRY_TOKEN=...`) o, en el camino B, al canal privado por el que
  se le entrega al cliente. Nunca a un archivo versionado ni a un chat.
- **Comprobarlo antes de entregarlo**, desde cualquier máquina con Docker:
  `printf '%s' "$REGISTRY_TOKEN" | docker login <host-del-registro> --username "$REGISTRY_TOKEN" --password-stdin`
  tiene que entrar, y un `docker push` con él tiene que fallar.
- **Revocarlo:** el mismo panel → **API → Tokens** → borrar `registro-<instancia>`.
  Lo que pasa en la instancia: **sigue sirviendo la versión que tiene**, y su
  siguiente `update.sh` falla en el pull («authentication required»), que es
  exactamente la señal que debe dar. No se borra nada.

> [!warning] No comprobado desde la máquina de desarrollo
> El nombre exacto del alcance en el panel de DigitalOcean se escribió el 04/12
> sin abrir el panel (no se toca ningún servidor ni cuenta desde aquí). La
> primera vez que se emita uno, confirma que el panel ofrece «registry: read»
> y anota aquí el nombre literal si es otro.

### Lo demás que fijó el ADR 0054

- **D2 · `CERTBOT_EMAIL` es del cliente**: los avisos de caducidad le llegan a
  él. En el camino B es `--contacto`.
- **D6 · El respaldo diario va en el alta.** Las dos altas dejan
  `respaldo-diario.sh` y su cron (`/etc/cron.d/space-os-respaldo`, 3:41), y
  tras crear al Dueño corren el primero.
- **D7 · `--zona-horaria <IANA>`** (por omisión `America/Mexico_City`) en la
  corrida que aprovisiona: va a `TZ` de `app.env` y a la zona del sistema, para
  que el respaldo y el update corran de madrugada **del cliente**.
- **D1 · La primera instalación no espera aprobación.** El primer `update.sh`
  de una instancia nueva levanta la aplicación aunque nazca en modo
  `aprobacion`. Después, la aprobación manda.
- **`PADRE_URL`** (opcional en el camino A): con ella la instancia se reporta
  sola al panel de flota (`FLOTA_REPORTE_URL`). Sin ella, el final del alta
  dice cómo inscribirla.
- **Editar `app.env` después** (encender el correo, cambiar la paleta): no
  basta con editar. `ssh root@<ip> /opt/space-os/update.sh --recrear` recrea el
  contenedor con la misma imagen y, si no contesta, vuelve al de antes.

---

## El orden, y por qué es ese

```
1. Simular         →  ves qué haría, sin tocar nada
2. Aprovisionar    →  base, entorno, nginx (solo HTTP), actualizador
3. ALTO            →  el owner apunta su DNS.  ESTO NO LO HACEMOS NOSOTROS
4. Comprobar DNS   →  antes del certificado, o se queman intentos
5. Certificado     →  y con él, el nginx definitivo
6. Bootstrap       →  la primera organización y su Dueño
```

**El certificado va después del DNS y no antes**, y no es una preferencia:
Let's Encrypt pide el desafío al servidor **al que apunta el nombre**. Si el
nombre todavía no apunta a nuestro servidor, el desafío se lo pide a otro y
falla. Solo hay **cinco intentos por hora**, así que un certificado pedido
antes de tiempo no es un reintento gratis: gasta el cupo de la tarde.

**El nginx definitivo también va después**, por un motivo distinto: apunta a
`/etc/letsencrypt/live/<dominio>/fullchain.pem`, y **nginx no arranca si ese
archivo no existe**. Instalarlo antes dejaría el servidor sin nginx. Por eso el
paso 2 pone un vhost mínimo de solo HTTP que sirve el desafío de ACME.

---

## 1 · Simular

**Siempre primero.** El script no ejecuta nada sin `--confirmar`: sin esa
bandera se comporta como una simulación aunque no la pidas.

```bash
infra/scripts/provision-instancia.sh \
  --host <ip> --dominio <dominio> --instancia <nombre-corto> --dry-run
```

Lee la lista entera. Las líneas que empiezan por `[SIMULACION]` son
literalmente lo que se va a ejecutar (los títulos `──` y el recuadro final no
lo llevan). Hasta el 04/12 la simulación se moría en «Base de datos» («no se
pudo leer la versión de PostgreSQL»): ya no, ahora dice «se comprobaría» y
sigue hasta el final.

## 2 · Aprovisionar

```bash
infra/scripts/provision-instancia.sh \
  --host <ip> --dominio <dominio> --instancia <nombre-corto> --confirmar
```

Deja hecho:

- **Dos roles de Postgres.** El de la aplicación es `NOSUPERUSER` **y
  `NOBYPASSRLS`**. Las dos palabras hacen falta: un rol que atraviesa la RLS
  funciona perfectamente y sin aislamiento, y no da ningún error — es la peor
  combinación posible.
- **El esquema y las migraciones**, con el rol privilegiado y
  `--instalacion-nueva`, que se verifica a sí mismo.
- **`/etc/space-os/app.env` y `/etc/space-os/instancia.env`**, en 600, con un
  `BOOTSTRAP_TOKEN` y un `FLOTA_TOKEN` aleatorios y distintos por instancia.
  Salen de las plantillas versionadas **con sus comentarios**: quien abra ese
  archivo dentro de seis meses necesita leer *por qué* `COOKIE_DOMAIN` no está.
- **nginx en solo HTTP**, sirviendo el desafío de ACME.
- **`update.sh` y su `cron`.** A partir de aquí la instancia se actualiza sola:
  el padre no entra por ssh a desplegar.

## 3 · ALTO — el DNS lo pone el owner

> [!danger] Si el owner usa Cloudflare, el registro va en **DNS only** (nube gris)
> Encontrado el 2026-09-03 en el ensayo de F5.6, con nuestra propia zona: es lo que
> hay al otro lado la mayoría de las veces, y **Cloudflare enciende el proxy por
> omisión**.
>
> Con el proxy encendido (nube naranja) el nombre resuelve a **direcciones de
> Cloudflare**, no a la máquina del owner. Consecuencias, y ninguna dice lo que
> pasa: la comprobación del paso 4 no coincide nunca; el certificado se pide para
> una máquina que no es la suya; y si llegara a emitirse, quien termina la conexión
> es Cloudflare y no el servidor. **Pídelo explícitamente al owner**: registro `A`,
> proxy **desactivado**.
>
> Cómo se comprueba, preguntando al autoritativo y saltándose cachés:
>
> ```bash
> dig +short <dominio> @$(dig +short NS <dominio-raiz> | head -1)
> ```
>
> Tiene que devolver **la IP del droplet**. Si devuelve otra cosa —o varias—, es el
> proxy.

El script se detiene e imprime la instrucción exacta. **AS OOH no entra en la
zona DNS del owner.** No es una formalidad administrativa: es la parte de
«soberana» que el owner puede comprobar por sí mismo.

## 4 · Comprobar el DNS antes de pedir el certificado

```bash
dig +short <dominio>
```

Tiene que devolver la IP del servidor. **Si no la devuelve, no sigas**: el paso
5 gastaría uno de los cinco intentos de la hora.

## 5 · El certificado, y el nginx definitivo

```bash
infra/scripts/provision-instancia.sh \
  --host <ip> --dominio <dominio> --emitir-certificado --confirmar
```

Usa `certbot --webroot` y **no `--nginx`**: `--nginx` reescribe la
configuración por su cuenta y el archivo deja de parecerse a la plantilla
versionada. `--webroot` tampoco necesita parar nginx, que es lo que obliga
`--standalone` y lo que convierte cada renovación en una caída.

Al terminar, comprueba `login 200`.

## 6 · La primera organización y su Dueño

```bash
infra/scripts/provision-instancia.sh \
  --host <ip> --dominio <dominio> --instancia <nombre> \
  --email <correo-del-dueño> --bootstrap --moneda MXN --idioma es --confirmar
```

> [!danger] `--moneda MXN|USD` se decide AQUÍ y es para siempre (ADR 0048, 02/11)
> Es la moneda de **toda la instancia**: la base no deja cambiarla después
> (`20261102_moneda_inmutable_por_instancia.sql`), porque los importes
> guardados no llevan moneda propia. Sin la bandera, **MXN**. Pregúntale al
> owner en qué moneda factura **antes** de correr este paso. Cualquier otro
> valor (`EUR`, `usd` en minúsculas) para el guion antes de tocar el servidor.
> Cambiarla después ya no es un ajuste: es una corrección de datos con tipo de
> cambio, en `docs/datos/`, y después hay que reiniciar la aplicación (la
> moneda se cachea por proceso). `--moneda` solo vale junto con `--bootstrap`:
> en otra corrida el guion para con salida 64.

> [!danger] `--idioma es|en|it|pt` tambien se decide AQUÍ y es para siempre (ADR 0049, 03/11; `pt` desde el 05/11)
> Es el idioma de **todos los papeles** de la instancia —contrato y constancia
> de firmas, propuesta impresa, liga y portal del cliente, comprobante de
> cobranza y los correos (el de restablecer contraseña también, desde el
> 04/11)—, no
> el de la interfaz (ese lo elige cada persona). Solo el CSV del estado de
> cuenta sigue la pantalla. La
> base no deja cambiarlo (`20261103_idioma_documentos_por_instancia.sql`),
> porque las firmas se cotejan regenerando el texto: en otro idioma, todas
> aparecerían alteradas. Sin la bandera, **es**. Acepta `--idioma en` y
> `--idioma=en`; `EN`, `es-MX` o `fr` paran el guion antes de tocar el
> servidor, y fuera de `--bootstrap` sale con 64. `--idioma pt` es el portugués
> de Brasil (P3, 05/11); `pt-BR` o `PT` también paran el guion. El idioma de
> los papeles no depende de `IDIOMA_PORTUGUES` (el de la interfaz): una
> instancia puede nacer con papeles en portugués con la interfaz aún sin él.
> **Sobre el contrato en inglés
> e italiano (D13, contestada por el dueño el 04/11):** «Los contratos en inglés
> e italiano son EJEMPLOS: cada cliente los irá armando según contrate la app».
> Se puede elegir `en`/`it` para un cliente real: el contrato en esos idiomas
> es una **plantilla de ejemplo** que se irá adaptando a cada cliente (hoy es
> el contrato mexicano traducido, no uno de su país). Que el owner lo sepa.

Llama a `POST /api/bootstrap` **desde el propio servidor, por loopback**: el
token no cruza internet y funciona aunque el DNS aún no haya propagado del todo.

> [!note] Ya no hay clave que entregar (A3.1, 07/09; ADR 0053, 26/11)
> El Dueño entra con Google con el correo de `--email`. Después puede fijar su
> propia contraseña en Configuración y entrar también con ella. No hay códigos
> de recuperación. Tras el 201, el guion corre el primer respaldo diario.

**Después de esto, la puerta se cierra sola.** `/api/bootstrap` responde 404
desde el momento en que existe una organización, con token o sin él. No hay que
acordarse de retirar el `BOOTSTRAP_TOKEN`: uno de los tres cerrojos es que
`tenants` esté vacía, y ya no lo está. Retirarlo es defensa en profundidad, no
el cerrojo.

## 7 · Comprobar el alta

```bash
curl -s -o /dev/null -w 'login %{http_code}\n' https://<dominio>/spaces-dooh/login/
curl -s -w '\nsignup HTTP %{http_code}\n' -X POST https://<dominio>/spaces-dooh/api/signup/ \
  -H 'Content-Type: application/json' -d '{}'
```

Esperado: **`200`** y **`503`**. El 503 es el autoregistro cerrado, que lo está
en toda la flota.

Y una tercera que **no se puede fingir**:

```bash
curl -s -o /dev/null -w 'login-post %{http_code}\n' \
  -X POST https://<dominio>/spaces-dooh/api/auth/login/ \
  -H 'Content-Type: application/json' -d '{"email":"no@existe.invalid","password":"x"}'
```

Esperado: **`401`**.

> **Por qué esta tercera es obligatoria.** Un `200` en el login solo demuestra
> que una página se pinta. El PADRE estuvo **cuatro días** sirviendo un login
> perfecto **sin poder autenticar a nadie** —le faltaba `DATABASE_URL`— y las
> cinco comprobaciones que se hacían salían verdes. El `401` es la única de las
> tres que demuestra que la instancia habla con su base.

---

## Si algo falla

| Síntoma | Qué significa | Qué hacer |
|---|---|---|
| El certificado falla | El DNS no resuelve todavía, o resuelve a otro sitio | `dig +short <dominio>`. **No reintentes a ciegas**: son 5 por hora |
| `nginx -t` falla tras el paso 5 | El certificado no se emitió pero el vhost ya se instaló | Vuelve al vhost de solo HTTP y repite el paso 5 |
| `bootstrap` devuelve 404 | Ya existe una organización, el token no coincide, falta `BOOTSTRAP_TOKEN`, **o se pasaron los 10 intentos por hora** (el límite también contesta 404, a propósito: nunca sale un 429) | Si la instancia ya tiene Dueño, esto es **correcto**. Si no, espera una hora y mira `docker logs --tail 50 space-os` |
| `bootstrap` devuelve 503 | La instancia no tiene Google | Pon `GOOGLE_CLIENT_ID`/`SECRET` y `GOOGLE_OAUTH=1` en `app.env` y `update.sh --recrear` |
| El alta dice «AVISO: update.sh terminó, pero la aplicación NO contesta» | El contenedor no levantó o no responde en `/api/version/` | Lo que el aviso manda mirar, antes del `--bootstrap` |
| `update.sh` para con error de configuración | Falta `REGISTRY` o `REGISTRY_TOKEN` en `instancia.env` | Repite el alta con las dos en el entorno |

**Vuelta atrás mientras no se haya entregado nada al owner:** destruir el
droplet. Nada de lo hecho hasta el paso 6 le ha llegado a nadie.

---

## Lo que este runbook no cubre

- **Migrar un owner que ya existe** a su propia instancia. Es otra cosa: hay
  datos que mover.
- **Dar de baja** una instancia.
- **El panel de flota** (F6.2), que es lo que dirá qué versión corre cada quien.

## Contratos en servidores en inglés o italiano (D17, 2026-11-04)

> [!success] D17 CONTESTADA por el dueño el 2026-11-04: opción (c)
> «El cliente arma su contrato fuera del sistema y lo sube como documento. Pierde la
> firma electrónica del texto generado.» En servidores en inglés o italiano el texto que
> genera el programa queda como EJEMPLO; el contrato que vale es el documento que el
> cliente sube (el PDF del contrato, `GET /api/contratos/[id]/documento`, que ya existe).
> No se construye plantilla editable por servidor ni se cambia la plantilla compartida por
> un cliente, así que no hay riesgo de firmas «alteradas» por cambios de cláusulas.
