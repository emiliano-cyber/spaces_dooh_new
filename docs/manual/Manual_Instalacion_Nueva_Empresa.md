# SPACE OS — Manual de creación e instalación de una instancia para una empresa nueva

**Para quién es:** el equipo de AS OOH que da de alta a una empresa que contrata
SPACE OS y recibe su licencia. El **Anexo B** es la única parte que se le entrega
al cliente, y solo en el camino B.

**Fecha:** 2026-12-04, segunda versión · **Código:** rama `feat/camino-b-instalacion`
(sobre `main` local `51caf399`) · **Decisiones:** ADR 0054 (D1–D7 del dueño, 04/12).
**Revisión de origen:** `docs/Supervision/revisiones/2026-12-04-manual-instalacion.md`
(22 hallazgos). Los defectos de código que encontró están **arreglados en los
guiones** desde esta versión; los rodeos que la primera versión del manual daba
ya no hacen falta y se quitaron.

**Documentos de origen:** `docs/runbook-alta-de-owner.md`,
`docs/evidencias/alta-droplet-propio.txt`, `llaves-de-licencia.txt`,
`ensayo-licencia-demo.txt`, `32-ensayo-camino-b-droplet-24-04.md`,
`30-mudar-g500-a-droplet-limpio-20261104.md`; ADR 0018, 0028, 0032, 0037, 0048,
0049, 0053, 0054.

> **Convención.** Lo que va entre `<…>` es un valor que se pone en el momento:
> `<dominio>`, `<IP>`, `<instancia>`. Este manual no lleva ningún dominio, IP,
> token ni nombre de registro reales, a propósito: esos valores viajan por un
> canal privado, nunca dentro de un documento.

> [!warning] Estado honesto del procedimiento
> Los guiones están probados con **arneses de pruebas** que sustituyen `ssh`,
> `docker`, `psql` y `curl` por dobles (en la máquina de desarrollo no hay
> Docker): `pruebas-provision.sh`, `pruebas-instalar-hijo.sh`,
> `pruebas-update.sh` y las pruebas de `scripts/actualizaciones.test.ts`, todas
> en verde el 04/12. **Ninguno de los dos caminos se ha corrido todavía de punta
> a punta en un droplet 24.04 nuevo**: es lo primero de §6.0, con su tarjeta. Haz
> la primera alta con una instancia de prueba antes de hacerla con un cliente.

---

## 1 · El modelo en un minuto

**Un solo código, una instancia por empresa.** Cada cliente corre **su copia
completa** de SPACE OS en **su propio servidor**, con **su propia base de datos** y
**su propio dominio**. Dos empresas nunca comparten máquina ni base.

- El trabajo se hace una vez en el **PADRE** (la máquina de AS OOH), se prueba en
  **DEMO** y se publica en el canal **`estable`**. Una instancia de cliente sigue
  **siempre** `estable`.
- **Modo de actualización (ADR 0037 y D1 del ADR 0054).** Una instancia **nace en
  modo `aprobacion`**: la versión nueva se anuncia en pantalla y espera a que el
  Dueño la apruebe en **Administración** (o la pase a `automatica`). **La primera
  instalación no espera**: si no hay nada instalado (ni versión anotada en la base
  ni contenedor en el servidor), el primer `update.sh` levanta la aplicación solo.
- Cuando se aplica una versión, `update.sh` respalda la base, aplica migraciones,
  cambia al contenedor nuevo, comprueba la salud y **vuelve atrás sola** si no
  responde. La corrida grande es a las **4:17** y hay una comprobación cada 15
  minutos, **a la hora del servidor**, que el alta fija con `--zona-horaria`
  (por omisión la del centro de México).
- **Respaldo diario** a las **3:41**, fuera del droplet, al Spaces del cliente
  (D6). Lo instala el alta.
- La instancia **reporta su versión** al panel de flota del PADRE
  (`<PADRE_URL>/flota/`) si tiene `FLOTA_REPORTE_URL` y está inscrita (5.12).

### Qué es «la licencia» en SPACE OS

| | Qué es | Dónde vive |
|---|---|---|
| **Licencia comercial** | El contrato: empresa, dominio, vigencia, precio | Fuera del sistema (Comercial) |
| **Licencia técnica** | Un `licencia.json` **firmado** por el PADRE con su llave privada Ed25519: instancia, dominio, vencimiento, días de aviso y de gracia | `/etc/space-os/licencia/` en el servidor del cliente |

Cuando la instancia **exige** licencia técnica (`LICENCIA_REQUERIDA=1`):

- Se comprueba **cada 15 minutos** (y en cada corrida de `update.sh`) contra la
  llave pública `/opt/space-os/space-os.pub`.
- **Aviso:** por omisión **30 días** antes del vencimiento, con una banda arriba en
  la aplicación. **Gracia:** por omisión **15 días** después, sirviendo normal.
  Ambos se fijan al firmar (`--aviso-dias`, `--gracia-dias`).
- **Apagado** (código **8** en el panel): si está vencida fuera de gracia **o si
  falta, no se puede leer o la firma no valida**. Se detiene el contenedor y nginx
  sirve una página de licencia vencida. **No se toca la base ni se borra nada**; al
  instalar una licencia válida, la siguiente comprobación reanuda.
- **No comprobable** (código **9**): si falla una herramienta nuestra (p. ej.
  `openssl`), **no se apaga**.

> [!important] Hoy la licencia técnica solo se instala por el camino B
> En el camino A (instancia que instala y administra AS OOH) `LICENCIA_REQUERIDA`
> queda en `0`: la licencia es **comercial** y AS OOH conserva la administración
> del servidor. Ver §3.

---

## 2 · Lo que hay que tener ANTES de empezar

**Tres datos son para siempre** (🔒). Que el cliente los confirme por escrito.

| # | Dato | Formato | Quién lo da | Notas |
|---|---|---|---|---|
| 1 | **Nombre corto de la instancia** | `acme` (minúsculas, sin espacios) | AS OOH | Nombre de la organización y de la licencia |
| 2 | **Dominio** | `inventario.acme.com` | Cliente | La app queda en `https://<dominio>/spaces-dooh/` |
| 3 | **Correo del Dueño** | una **cuenta de Google** | Cliente | La primera entrada es **con Google**. Un correo que no sea de Google crea una organización a la que nadie puede entrar |
| 4 | 🔒 **Moneda** | `MXN` o `USD` | Cliente | No se cambia nunca (ADR 0048). Por omisión MXN |
| 5 | 🔒 **Idioma de los documentos** | `es`, `en`, `it` o `pt` | Cliente | Contrato, constancia de firmas, propuesta impresa, portal del cliente, comprobantes y correos. No se cambia nunca (ADR 0049). La interfaz la elige cada usuario. En `en`, `it` y `pt` el contrato generado es una **plantilla de ejemplo**: el que vale lo sube el cliente como documento |
| 6 | 🔒 **Vencimiento de la licencia** | `AAAA-MM-DD` | Comercial | Solo camino B. Se cambia emitiendo otra licencia |
| 7 | **Color (paleta)** | `azul`, `verde`, `morado`, `naranja`, `vino`, `grafito` o `#rrggbb` | Cliente | Por omisión azul. Un color propio debe leerse con texto blanco (4.5:1) |
| 8 | **Campos ocultos al dar de alta una pantalla** | `ubicacion,imagen,arrendador` | Cliente | Opcional |
| 9 | **¿Space Eyes (cámaras)?** | sí / no | Comercial | Bandera `--con-eyes`. Va por el **mismo** dominio: no hace falta otro nombre |
| 10 | **Google OAuth** | Client ID + Secret | **AS OOH (D4)** | **Obligatorio**. Uno por instancia; cómo se crea: `docs/runbook-alta-de-owner.md`, «Google» |
| 11 | **Correo saliente** | Resend o Brevo: clave + remitente de un **dominio verificado** | AS OOH | Sin esto no salen invitaciones, avisos ni recuperación de contraseña |
| 12 | **Respaldo externo** | DigitalOcean Spaces: llave, secreto, **región**, bucket | Cliente (su cuenta) | Obligatorio en el camino A salvo `--sin-respaldo-remoto` decidido por escrito; en el B, las cuatro juntas o ninguna |
| 13 | **Correo para Let's Encrypt** | un correo **del cliente** (D2) | Cliente | Recibe los avisos de caducidad del certificado |
| 14 | **Zona horaria** | IANA: `America/Mexico_City`, `America/Bogota`, … | Cliente (D7) | Bandera `--zona-horaria`. Por omisión `America/Mexico_City` |
| 15 | **Servidor** | droplet DigitalOcean **Ubuntu 24.04 LTS**, 2 GB RAM o más, **en la cuenta del cliente** (D3) | Cliente | Ver aviso abajo |
| 16 | **`REGISTRY_TOKEN`** | de **solo lectura**, **uno por cliente** (D5) | AS OOH | Cómo se emite y se revoca: runbook, «El token del registro» |
| 17 | Opcionales | Google Maps (servidor), DOOHmain | Cliente | Se pueden poner después (Anexo C) |

> [!danger] PostgreSQL tiene que ser 15 o superior → Ubuntu 24.04
> Una migración declara `-- @pg-min: 15` (`20260918_entidad_tenant_compuesto.sql`)
> y el runner **rechaza la cola entera** en un motor más viejo. **Ubuntu 22.04
> instala PostgreSQL 14; Ubuntu 24.04 instala 16.** Desde el 04/12 las dos altas
> lo **comprueban** antes de crear nada y se paran si es 14.

> [!warning] Dominio en Cloudflare: registro `A` en **DNS only** (nube gris)
> Con el proxy encendido el nombre resuelve a Cloudflare, el certificado falla y
> la comprobación de DNS nunca coincide.

---

## 3 · Elegir el camino

| | **Camino A — Instancia administrada** | **Camino B — Servidor del cliente con licencia** |
|---|---|---|
| Quién instala | AS OOH, por SSH | El cliente, en su droplet, con un paquete que le damos |
| Guion | `infra/scripts/provision-instancia.sh` | `infra/scripts/instalar-hijo.sh` |
| Cuenta de DigitalOcean | **La del cliente** (D3), con acceso SSH para AS OOH | **La del cliente** (ADR 0032) |
| Licencia técnica | No (licencia comercial) | **Sí**: se apaga sola |
| Estado hoy | ✅ Arreglado y probado con arneses; falta una corrida real (§6.0) | ✅ Arreglado y probado con arneses; **falta una corrida real y el ensayo de la licencia contra DEMO** (§6.0) |

**Recomendación:** camino **A** mientras no se haya hecho el ensayo de §6.0. Si
el contrato exige el apagado automático por licencia, el camino B queda listo en
cuanto se cierren los dos puntos de §6.0.

---

## 4 · Preparativos de AS OOH

1. **Registro de imágenes**: `REGISTRY` (`registry.digitalocean.com/<nombre>`) y,
   **por cada cliente**, un `REGISTRY_TOKEN` de **solo lectura** propio (D5): si
   un cliente se va, se revoca el suyo y nadie más se entera.
2. **Cliente OAuth de Google por instancia** (D4), con la pantalla de
   consentimiento **publicada** («En producción»), para que entre cualquier
   cuenta de Google.
3. **Par de llaves de licencia** (hecho el 2026-09-15): la privada cifrada en el
   PADRE (`/etc/space-os/llaves/space-os.key.pem`, permisos 600) y la pública en el
   repositorio (`infra/licencias/space-os.pub`).
4. **Panel de flota** en el PADRE: `<PADRE_URL>/flota/`.
5. **Máquina del operador** con el repositorio en `main`, y `bash`, `ssh`,
   `openssl`, `sed` y `dig`.

> [!danger] La llave privada de licencias
> Perderla sin respaldo = no poder renovar **ninguna** licencia nunca más.
> Filtrarla = cualquiera puede emitir licencias válidas. **Sigue abierta** la
> decisión de dónde vive su frase de paso y su respaldo (decisión D8).

---

## 5 · Camino A — Instancia administrada, paso a paso

**El orden y su porqué:** servidor → base del sistema → simular → aprovisionar
(que ya levanta la aplicación) → configurar la app → **el cliente apunta su DNS** →
certificado → Dueño → comprobaciones → panel. El certificado va **después** del
DNS porque Let's Encrypt pregunta al servidor al que apunta el nombre, y solo
permite **5 intentos por hora**.

Se trabaja en la **máquina del operador**, en la raíz del repositorio, salvo los
bloques marcados **[SERVIDOR]** (`ssh root@<IP>`) o **[PADRE]**.

### 5.1 · Crear el servidor

En el panel de DigitalOcean **de la cuenta del cliente** (D3): imagen **Ubuntu
24.04 LTS**, 2 GB RAM o más, región cercana al cliente, con la llave SSH del
operador. Anota `<IP>`.

> `provision-instancia.sh --crear-droplet` crea el droplet en la cuenta
> configurada en `doctl`; desde el 04/12 su imagen por omisión es
> `ubuntu-24-04-x64`. Para la cuenta del cliente, lo normal es crearlo en su
> panel y usar `--host <IP>`.

### 5.2 · Base del sistema

```bash
scp infra/scripts/setup-droplet.sh root@<IP>:/root/
ssh root@<IP> 'bash /root/setup-droplet.sh'
```

Instala Docker, PostgreSQL, nginx, certbot, s3cmd y el cortafuegos. La versión de
PostgreSQL la comprueba el propio aprovisionamiento (5.5): si es menor que 15, se
para **antes** de crear nada.

### 5.3 · Variables de entorno (una sola terminal para todo §5)

Los secretos van **en el entorno**, nunca como argumento (quedarían en el
historial y en `ps`). **Usa la misma terminal hasta terminar §5**: el certificado
y el Dueño vuelven a exigir las variables de Spaces.

```bash
export REGISTRY='<registry>'
export REGISTRY_TOKEN='<token de solo lectura DE ESTE cliente>'
export SPACES_KEY='<llave Spaces del cliente>'
export SPACES_SECRET='<secreto>'
export SPACES_REGION='<región del bucket, p. ej. nyc3>'
export SPACES_BUCKET='<bucket>'
export CERTBOT_EMAIL='<correo DEL CLIENTE para Let'"'"'s Encrypt>'
export PADRE_URL='https://<dominio-del-padre>'   # sin barra final: la instancia se reporta sola al panel
```

### 5.4 · Simular

```bash
infra/scripts/provision-instancia.sh \
  --host <IP> --dominio <dominio> --instancia <instancia> \
  [--zona-horaria America/Mexico_City] \
  [--paleta <color>] [--ocultar-campos-pantalla a,b,c] [--con-eyes] \
  --dry-run
```

Sin `--confirmar` el guion **nunca** toca nada; cada línea `[SIMULACION]` es lo que
haría. Llega hasta el recuadro final **«APROVISIONAMIENTO HECHO»**; en «Base de
datos» dice «se comprobaría: PostgreSQL 15 o superior». (Hasta el 04/12 la
simulación se moría ahí; ya no.)

### 5.5 · Aprovisionar

El mismo comando de 5.4 con `--confirmar` en lugar de `--dry-run`. Deja:

- La **zona horaria** del sistema (y reinicia `cron`) y `TZ` en `app.env`.
- Dos roles de PostgreSQL; el de la aplicación es `NOSUPERUSER` y `NOBYPASSRLS`.
- El esquema y las migraciones.
- `/etc/space-os/app.env` e `/etc/space-os/instancia.env` (600), con un
  `BOOTSTRAP_TOKEN` y un `FLOTA_TOKEN` aleatorios propios, y
  `FLOTA_REPORTE_URL` si exportaste `PADRE_URL`.
- nginx en **solo HTTP** (sirve el desafío del certificado).
- `update.sh` en `/opt/space-os/`, su cron de las 4:17 y una comprobación cada
  15 minutos.
- El **respaldo diario**: `respaldo-diario.sh`, `conexion-pg.sh` y su cron de las
  3:41 (`/etc/cron.d/space-os-respaldo`).
- **La aplicación levantada.** Es la primera instalación, así que no espera
  aprobación (D1). El guion dice **«la instancia ya sirve»** solo si
  `/api/version/` contesta 200 en el propio servidor; si no, escribe un
  **AVISO** con lo que hay que mirar.

### 5.6 · Configurar la aplicación [SERVIDOR]

El contenedor ya nació (5.5) con el `app.env` de plantilla, **sin Google**. Edita
`/etc/space-os/app.env`:

| Variable | Valor |
|---|---|
| `GOOGLE_OAUTH` | `1` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | las del cliente OAuth de esta instancia (D4) |
| `EMAIL_PROVEEDOR` | `resend` o `brevo` (un valor desconocido **apaga** el correo) |
| `RESEND_API_KEY` o `BREVO_API_KEY` | la clave del proveedor |
| `EMAIL_FROM` | remitente de un **dominio verificado** en el proveedor |
| `NEXT_PUBLIC_RECUPERAR_PASSWORD` | `1` cuando el correo esté verificado (si no, un Dueño que pierda Google no tiene cómo recuperar) |
| `GOOGLE_MAPS_SERVIDOR_KEY` | si aplica |
| `DOOHMAIN_API_KEY` + `DOOHMAIN_PUBLISH_ENABLED=1` | si aplica (con la clave sola no publica) |

`GOOGLE_REDIRECT_URI` y `TZ` ya los escribe el guion. **Registra esa URI**,
`https://<dominio>/spaces-dooh/api/auth/google/callback/`, en el cliente OAuth.

Y aplícalo — el contenedor lee `app.env` **solo al crearse**:

```bash
/opt/space-os/update.sh --recrear; echo "recrear=$?"
curl -s -o /dev/null -w 'version %{http_code}\n' http://127.0.0.1:3000/spaces-dooh/api/version/
```

Esperado `recrear=0` y `version 200`. Con **4**, el `app.env` nuevo no levantó y
volvió el contenedor de antes (con el `app.env` de antes): corrige y repite. Con
**5**, ninguno contesta: el mensaje trae el comando para devolver el servicio.

### 5.7 · Comprobar que la aplicación está arriba [SERVIDOR]

```bash
docker ps --filter name=space-os --format '{{.Names}} {{.Status}}'
tail -n 12 /var/log/space-os/update.log
```

Esperado: `space-os Up …`. En el log de la primera corrida aparece
`primera-instalacion -> se procede`. (La primera versión de este manual traía
aquí un rodeo por SQL —pasar el modo a `automatica`— que **ya no hace falta y no
hay que hacer**: la instancia debe quedarse en `aprobacion` para que su Dueño
decida.)

### 5.8 · ALTO — el cliente apunta su DNS

AS OOH **no entra** en la zona DNS del cliente. Pídele:

```
A    <dominio>    ->    <IP>          (Cloudflare: DNS only)
```

Con Space Eyes **no** hace falta otro nombre: los equipos entran por el mismo
dominio.

Comprueba — **si no devuelve la IP, no sigas**:

```bash
dig +short <dominio>
```

### 5.9 · Certificado y nginx definitivo

```bash
infra/scripts/provision-instancia.sh \
  --host <IP> --dominio <dominio> --emitir-certificado [--con-eyes] --confirmar
```

Necesita `CERTBOT_EMAIL` y las variables de Spaces de 5.3 (sin ellas sale con 64).
Usa `certbot --webroot` y al final exige `login 200`. Si sale `login 502`, el
contenedor no está arriba: vuelve a 5.7.

### 5.10 · Crear la organización y su Dueño

> [!danger] Revisa dos veces `--moneda` e `--idioma`: son para siempre.

```bash
infra/scripts/provision-instancia.sh \
  --host <IP> --dominio <dominio> --instancia <instancia> \
  --email <correo-google-del-dueño> --bootstrap \
  --moneda MXN --idioma es --confirmar
```

Llama a `/api/bootstrap` **desde el propio servidor** (el token no cruza internet).
Esperado **`bootstrap 201`**; después corre el **primer respaldo diario** (si
falla, avisa y no deshace nada). Desde ahí la puerta se cierra sola: 404 para
cualquiera.

| Respuesta | Qué significa |
|---|---|
| `000` | La aplicación no está arriba: volver a 5.7 |
| `404` | Ya hay organización, **o** el token no coincide, **o** demasiados intentos (más de 10 en una hora): la ruta responde lo mismo a propósito |
| `503` | Falta Google en `app.env`: corregir 5.6 y `update.sh --recrear` |
| `400` / `409` | Datos inválidos / correo repetido |

### 5.11 · Comprobar el alta

```bash
curl -s -o /dev/null -w 'login %{http_code}\n' https://<dominio>/spaces-dooh/login/
curl -s -o /dev/null -w 'signup %{http_code}\n' -X POST https://<dominio>/spaces-dooh/api/signup/ \
  -H 'Content-Type: application/json' -d '{}'
curl -s -o /dev/null -w 'login-post %{http_code}\n' -X POST https://<dominio>/spaces-dooh/api/auth/login/ \
  -H 'Content-Type: application/json' -d '{"email":"no@existe.invalid","password":"x"}'
```

Esperado **`200`**, **`503`** (autoregistro cerrado) y **`401`**. El `401` es el
único que demuestra que la aplicación **habla con su base**.

### 5.12 · Inscribir la instancia en el panel de flota

Con `PADRE_URL` exportado en 5.3, la instancia ya sabe **a dónde** reportar
(`FLOTA_REPORTE_URL`). Lo que falta es que el panel la **conozca**: sin
inscribirla, no aparece en `<PADRE_URL>/flota/`. (Si no exportaste `PADRE_URL`,
el final del aprovisionamiento te dijo cómo escribir `FLOTA_REPORTE_URL` a mano.)

1. **[SERVIDOR]** Lee el token que generó el aprovisionamiento:
   `sed -n 's/^FLOTA_TOKEN=//p' /etc/space-os/app.env`
2. **[PADRE]** Inscríbela con **ese** token (no generes uno nuevo):

```bash
export FLOTA_TOKEN_NUEVO='<el token del paso 1>'
cd <repo-en-el-PADRE>/apps/flota
node -e '
import("./inscribir.mjs").then(async ({ inscribir }) => {
  console.log(await inscribir({ nombre: "<instancia>", dominio: "<dominio>",
    token: process.env.FLOTA_TOKEN_NUEVO }))
})'
```

   Esperado `{ ok: true }`. El `export` es obligatorio.

Cierra el alta: **la fila de la instancia aparece en `<PADRE_URL>/flota/`**.

### 5.13 · Respaldo diario — comprobarlo [SERVIDOR]

Lo instaló el aprovisionamiento (5.5) y su primera corrida fue tras el Dueño
(5.10). Comprueba:

```bash
cat /etc/cron.d/space-os-respaldo | tail -n 1
tail -n 20 /var/log/space-os/respaldo-diario.log
```

y que el respaldo aparece en el bucket del cliente.

### 5.14 · Entrega al cliente

1. El Dueño entra en `https://<dominio>/spaces-dooh/` **con Google**.
2. Fija su contraseña en **Configuración** (la necesita para cambios de dinero, y
   con ella también puede entrar, ADR 0053).
3. Decide el modo de actualización en **Administración** (`aprobacion`, con el
   que nace, o `automatica`).
4. Crea a sus usuarios y reparte permisos por módulo.
5. Carga inventario, arrendadores y contratos. **Esto es lo que más tarda** (días o
   semanas): el software está en pie en una hora; el negocio, no.

---

## 6 · Camino B — Servidor del cliente con licencia

### 6.0 · Lo que queda abierto antes del primer cliente

Los bloqueos B-1 a B-6 de la primera versión de este manual **están cerrados en
el código** desde el 04/12 (ADR 0054):

| # | Era | Ahora |
|---|---|---|
| B-1 | Solo Ubuntu 22.04 (PostgreSQL 14): moría en las migraciones | Exige **24.04** y comprueba **PostgreSQL ≥ 15** antes de crear nada |
| B-2 | No creaba al Dueño | `--email` obligatorio; **crea la organización y el Dueño al final** (`bootstrap 201`), con `--moneda` e `--idioma` |
| B-3 | No pedía Google ni correo | Google **obligatorio** por entorno; correo saliente opcional por entorno |
| B-4 | Nacía en `aprobacion` sin poder instalar | La primera instalación procede sola (D1) |
| B-5 | Sin `SPACES_REGION` | Entra en el grupo de las cuatro de Spaces |
| B-6 | Sin respaldo diario | Lo instala, con su cron, y corre el primero |

**Quedan dos, y ninguno es de código:**

1. **El ensayo del apagado por licencia contra DEMO** (`ensayo-licencia-demo.txt`).
   No consta que se haya corrido (la bóveda lo da «todavía sin correr» al 04/12).
   Es la puerta antes de vender esto: el interruptor que apaga instancias no se
   estrena contra un cliente que paga.
2. **Una corrida real del camino B en un droplet 24.04 desechable**, con todos
   los pasos del Anexo B. Lo probado hasta hoy es con dobles.

Los dos están escritos, con dónde corre cada bloque, en
**`docs/evidencias/32-ensayo-camino-b-droplet-24-04.md`**. **No entregar el
Anexo B a un cliente antes de tener sus capturas.**

### 6.1 · Registrar la instancia en el panel [PADRE]

```bash
export FLOTA_TOKEN_NUEVO=$(openssl rand -hex 32)
cd <repo-en-el-PADRE>/apps/flota
node -e '
import("./inscribir.mjs").then(async ({ inscribir }) => {
  console.log(await inscribir({ nombre: "<instancia>", dominio: "<dominio>",
    token: process.env.FLOTA_TOKEN_NUEVO }))
})'
```

Esperado `{ ok: true }`. Guarda `$FLOTA_TOKEN_NUEVO`: no se vuelve a mostrar.

### 6.2 · Firmar la licencia [PADRE]

```bash
node <repo-en-el-PADRE>/apps/flota/firmar-licencia.mjs \
  --instancia <instancia> --dominio <dominio> --vence <AAAA-MM-DD> \
  [--aviso-dias 30] [--gracia-dias 15] [--modulos space-eyes|ninguno] \
  --salida /tmp/licencia-<instancia>
cd /tmp/licencia-<instancia>
sha256sum licencia.json licencia.firma > licencia.sha256
```

- `<instancia>` y `<dominio>` **idénticos carácter a carácter** a los de 6.1: el
  instalador los compara (así la licencia de un cliente no sirve a otro).
- Pide la frase de paso de la llave privada, tecleada por quien la custodia.
  La pide por la terminal (`/dev/tty`, como `openssl`), así que sirve por SSH
  **y** por la consola web de DigitalOcean (hasta el 07/12 solo por SSH). Sin
  terminal (cron, una tubería) se niega con código `69`: la frase nunca se lee
  de una tubería ni de un argumento.
- `--modulos`: sin la bandera la licencia no dice nada de módulos y manda la
  configuración de la instancia. **Al renovar** a quien se le apagó Space Eyes,
  repite `--modulos ninguno` o vuelve a encenderse.
- Deja **una copia** de `licencia.json` y `licencia.firma` en la carpeta de
  licencias del panel, bajo `<instancia>/`: toda instancia licenciada la **baja
  sola** del PADRE (`LICENCIA_DEL_PADRE=1`, ADR 0054), y así las renovaciones
  llegan sin que el cliente copie nada.

### 6.3 · Armar el paquete común (uno por versión, igual para todos)

```bash
D=/tmp/paquete-space-os
rm -rf "$D"; mkdir -p "$D"/infra/scripts "$D"/infra/env "$D"/infra/nginx/publico \
  "$D"/infra/licencias "$D"/scripts "$D"/infra/eyes
cp infra/scripts/{instalar-hijo,base-instancia,entorno-instancia,setup-droplet,update,respaldo,respaldo-diario,conexion-pg}.sh "$D"/infra/scripts/
cp infra/scripts/{eyes-alta,update-eyes}.sh "$D"/infra/scripts/
cp scripts/migrar.mjs "$D"/scripts/
cp infra/env/app.env.example infra/env/instancia.env.example "$D"/infra/env/
cp infra/nginx/instancia.conf.tpl infra/nginx/instancia-sin-licencia.conf.tpl "$D"/infra/nginx/
cp infra/nginx/publico/licencia-vencida.html "$D"/infra/nginx/publico/
cp infra/licencias/space-os.pub "$D"/infra/licencias/
cp infra/eyes/docker-compose.yml infra/eyes/mediamtx.yml infra/eyes/eyes.env.example "$D"/infra/eyes/
( cd "$D" && find . -type f -exec sha256sum {} \; | sort -k2 > ../paquete-space-os.sha256 )
tar -C "$D" -czf /tmp/paquete-space-os.tar.gz .
```

Comprueba que `infra/licencias/space-os.pub` está en el `.sha256` y que **no** hay
ningún `.key`, `.pem` ni `licencia.firma`. (Que esta lista y la de la tarjeta
lleven todo lo que el instalador necesita lo comprueba el escenario PAQUETE de
`pruebas-instalar-hijo.sh`.)

### 6.4 · Qué se entrega al cliente

1. `paquete-space-os.tar.gz` + `paquete-space-os.sha256` (común).
2. `licencia.json` + `licencia.firma` + `licencia.sha256` (solo suyos).
3. **Por otro canal** (nunca junto al paquete): `REGISTRY`, **su**
   `REGISTRY_TOKEN` (D5), `PADRE_URL`, su `FLOTA_TOKEN`, y su
   `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (D4).
4. Lo que se acordó con él: moneda, idioma, zona horaria, correo del Dueño.
5. El **Anexo B**.

### 6.5 · Renovar, suspender y reanudar

- **Renovar:** firmar otra licencia (6.2) con la fecha nueva y dejarla en la
  carpeta del panel bajo `<instancia>/`: la instancia la baja sola. (O el
  cliente copia `licencia.json` y `licencia.firma`, permisos 644, a
  `/etc/space-os/licencia/`.)
- **Suspensión:** ocurre sola al pasar vencimiento + gracia. No se borra nada.
- **Reanudar:** con una licencia válida instalada, la siguiente comprobación
  (≤ 15 min) levanta el servicio.
- **Panel:** **8** = apagada por licencia · **9** = no comprobable (sigue
  sirviendo; revisar `openssl`).
- **Si el cliente se va:** se revoca **su** `REGISTRY_TOKEN` (deja de recibir
  versiones; sigue con la que tiene) y su cliente OAuth. Nadie más se entera.

---

## 7 · Operación después del alta

| Tarea | Cómo |
|---|---|
| Versión y salud | `<PADRE_URL>/flota/` |
| Instalar ya una versión aprobada | `ssh root@<IP> /opt/space-os/update.sh` |
| Log del actualizador | `/var/log/space-os/update.log` |
| Log de la aplicación | `docker logs --tail 50 space-os` |
| Respaldo | Diario a las 3:41 y antes de cada versión, al Spaces del cliente. Log: `/var/log/space-os/respaldo-diario.log` |
| Cambiar `app.env` | Editar y `/opt/space-os/update.sh --recrear` (Anexo C) |
| Incidente / dominio | `docs/runbook-incidente-instancia.md`, `docs/runbook-dominio-https.md` |
| Soporte | El cliente abre una incidencia **dentro** de su aplicación; AS OOH la ve en el panel |

**Reglas que no se rompen:** nadie edita código en el servidor de una instancia
(todo nace en el PADRE); una instancia de cliente sigue siempre `estable`.

---

## 8 · Si algo falla

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| «AVISO: update.sh terminó, pero la aplicación NO contesta» al aprovisionar | El contenedor no levantó o no responde | Lo que el aviso manda mirar (`update-publicable.log`, `docker logs`) |
| `login 502` tras el certificado | El contenedor no está arriba | 5.7 |
| Certificado o bootstrap salen con 64 | Faltan `CERTBOT_EMAIL` o las variables de Spaces | Repetir 5.3 en la terminal |
| El certificado falla | DNS aún no apunta, o Cloudflare con proxy | `dig +short <dominio>`. **No reintentes a ciegas**: 5 por hora |
| `nginx -t` falla tras el certificado | Certificado no emitido pero vhost instalado | Volver al vhost de solo HTTP y repetir 5.9 |
| `bootstrap 503` | Falta Google | 5.6 (`update.sh --recrear`) |
| `bootstrap 404` | Ya hay Dueño, token incorrecto o demasiados intentos | Si ya hay Dueño, es lo correcto; si no, esperar una hora |
| El alta se para: «PostgreSQL 14 y hace falta 15» | Droplet 22.04 | Reinstalar en 24.04 |
| `update.sh --recrear` sale con 4 | El `app.env` editado no levanta; volvió el de antes | Corregir `app.env` y repetir |
| Código 3: «migración YA APLICADA con otro contenido» | Finales de línea CRLF | **No** usar `--forzar-checksum`; ver `CLAUDE.md` §4 |
| Instalación a medias | — | Mientras no se haya entregado nada: destruir el droplet y volver a 5.1 |

---

## 9 · Decisiones del dueño

Contestadas el **2026-12-04** (ADR 0054), salvo D8:

| # | Pregunta | Respuesta |
|---|---|---|
| D1 | ¿Modo de un cliente nuevo? ¿La primera instalación espera? | Nace en **`aprobacion`**; la **primera** instalación procede sola, y después manda la aprobación |
| D2 | ¿De quién es el correo de Let's Encrypt? | **Del cliente** (`CERTBOT_EMAIL`; `--contacto` en el camino B) |
| D3 | ¿En qué cuenta de DigitalOcean vive el droplet? | **En la del cliente** |
| D4 | ¿Quién crea el cliente OAuth de Google? | **AS OOH**; llega al instalador por entorno; una URI por dominio y la pantalla de consentimiento publicada |
| D5 | ¿Un `REGISTRY_TOKEN` por cliente o uno para todos? | **Uno por cliente**, de solo lectura (emitir y revocar: runbook) |
| D6 | ¿El respaldo diario es parte del alta? | **Sí**, en los dos guiones |
| D7 | ¿Quién decide la zona horaria? | **AS OOH, a petición del cliente**: `--zona-horaria <IANA>` (a `TZ` y al sistema) |
| D8 | ¿Dónde vive la frase de paso de la llave de licencias y su respaldo? | **Abierta** |

---

## Anexo A · Lista de verificación del alta (camino A)

- [ ] Datos de §2 confirmados por escrito (moneda, idioma, zona horaria)
- [ ] Droplet Ubuntu 24.04 en la cuenta del cliente
- [ ] `REGISTRY_TOKEN` propio del cliente · cliente OAuth propio con su URI
- [ ] Variables de 5.3 en la terminal (incluidos `CERTBOT_EMAIL` y `PADRE_URL`)
- [ ] Simulación hasta «APROVISIONAMIENTO HECHO»
- [ ] Aprovisionado con `--confirmar` · «la instancia ya sirve»
- [ ] `app.env` completo · `update.sh --recrear` = 0 · `version 200`
- [ ] DNS apuntado (DNS only) y comprobado con `dig`
- [ ] Certificado · `login 200`
- [ ] `bootstrap 201` · primer respaldo hecho
- [ ] `200` / `503` / `401`
- [ ] Inscrita y visible en `<PADRE_URL>/flota/`
- [ ] Respaldo diario visto en el bucket
- [ ] El Dueño entró, fijó contraseña y eligió el modo de actualización

---

## Anexo B · Para el cliente: instalar SPACE OS en tu servidor

Gracias por elegir SPACE OS. Tu instancia corre en un servidor **tuyo**, en **tu**
cuenta de DigitalOcean; nosotros no entramos salvo que nos pidas soporte.

**1 · Crea el servidor.** Droplet de DigitalOcean con **Ubuntu 24.04 LTS** (el
instalador no acepta otra versión) y el tamaño que te indicamos. Anota su IP. Si
vas a usar respaldo en DigitalOcean Spaces, crea el bucket y anota su región
(está en su dirección: `<bucket>.<REGION>.digitaloceanspaces.com`).

**2 · Apunta tu DNS.** En tu proveedor: `A  <tu-dominio>  ->  <IP>`. Con Cloudflare,
proxy **desactivado** (nube gris). Comprueba: `dig +short <tu-dominio>` devuelve tu
IP.

**3 · Entra como root y sube lo que te enviamos.** Trabaja todo en la carpeta de
root: entra por SSH, ejecuta `sudo -i` y deja ahí los archivos (nunca con
`curl … | bash`).

```bash
sudo -i
cd /root
mkdir -p paquete-space-os
tar -xzf paquete-space-os.tar.gz -C paquete-space-os/
cd paquete-space-os && sha256sum -c ../paquete-space-os.sha256 && cd ..
sha256sum -c licencia.sha256
mkdir -p licencia && mv licencia.json licencia.firma licencia/
```

Todo debe decir `OK`. Si algo dice `FAILED`, **para y avísanos**.

**4 · Simula la instalación** (misma sesión de root hasta terminar):

```bash
export REGISTRY='<te lo dimos>'
export REGISTRY_TOKEN='<te lo dimos>'
export PADRE_URL='<te lo dimos, sin barra final>'
export FLOTA_TOKEN='<te lo dimos aparte>'
export GOOGLE_CLIENT_ID='<te lo dimos>' GOOGLE_CLIENT_SECRET='<te lo dimos>'
export SPACES_KEY='<tu llave>' SPACES_SECRET='<tu secreto>' SPACES_BUCKET='<tu bucket>' SPACES_REGION='<su región>'   # opcional, las cuatro juntas
export EMAIL_PROVEEDOR='resend' RESEND_API_KEY='<tu clave>' EMAIL_FROM='<remitente de tu dominio verificado>'   # opcional
bash paquete-space-os/infra/scripts/instalar-hijo.sh \
  --instancia <tu-instancia> --dominio <tu-dominio> \
  --licencia ./licencia --contacto <tu-correo> \
  --email <la-cuenta-de-Google-de-tu-Dueño> \
  --moneda MXN --idioma es --zona-horaria America/Mexico_City
```

`--moneda` e `--idioma` **son para siempre** (la moneda de toda tu instancia y el
idioma de tus contratos): pon los que acordamos. `--zona-horaria` es la de tu
oficina.

Debe terminar con **«SIMULACION TERMINADA — NO SE TOCO NADA»** sin errores, y
`env | grep SPACE_OS_` no debe devolver nada.

**5 · Instala de verdad:** el mismo comando con `--confirmar` al final. Tarda
varios minutos y debe terminar con `login 200`, **`bootstrap 201`** y
**«INSTALACION HECHA»**. Tu Dueño ya puede entrar en
`https://<tu-dominio>/spaces-dooh/` con su cuenta de Google.

**6 · Comprueba que la aplicación lee tu licencia:**

```bash
docker exec -u node space-os cat /etc/space-os/licencia/licencia.json
```

Debe mostrar tu instancia, tu dominio y tu vencimiento. Si dice
`Permission denied`, avísanos.

**7 · Envíanos** la salida de los pasos 4, 5 y 6. Confirmamos que tu instancia
aparece en nuestro panel.

Desde ahí: tus datos salen del servidor **cada día a las 3:41** (tu hora) a tu
Spaces; cuando haya una versión nueva, tu Dueño la ve en **Administración** y
decide instalarla (o que se instalen solas a las 4:17). 30 días antes de que
venza tu licencia verás un aviso dentro del sistema; si vence, el servicio se
suspende con una página que lo explica: **tus datos no se tocan**, y vuelve en
minutos cuando se instala la licencia renovada.

Si cambias algo en `/etc/space-os/app.env`, aplícalo con
`/opt/space-os/update.sh --recrear` (si no levanta, vuelve solo a como estaba).

---

## Anexo C · Aplicar un cambio de `app.env` [SERVIDOR]

`docker restart` **no** relee `app.env`, y `update.sh` sin banderas no recrea el
contenedor si la versión no cambió. Desde el 04/12 hay una forma soportada:

> **Instancias dadas de alta antes del 04/12 (g500, la DEMO):** su
> `/opt/space-os/update.sh` es el viejo y no conoce `--recrear` (responde
> `argumento desconocido` y sale `1`). `update.sh` no se actualiza solo: primero
> hay que **copiar** `infra/scripts/update.sh` del repositorio a
> `/opt/space-os/update.sh` (dueño `root`, modo `750`). Y antes de copiarlo,
> **mide `digest_instalado`** de esa instancia
> (`select digest_instalado from actualizaciones_instancia`): si está vacío, el
> `update.sh` nuevo podría tratarla como primera instalación el día que le falte
> el contenedor (hallazgo H1 de la revisión del 04/12; desde `20bc1e8f` también
> exige que no haya ninguna organización, pero se mide igual).

```bash
/opt/space-os/update.sh --recrear; echo "recrear=$?"
curl -s -o /dev/null -w 'version %{http_code}\n' http://127.0.0.1:3000/spaces-dooh/api/version/
```

Recrea el contenedor con **la misma imagen** y las mismas opciones que usa
`update.sh`, sin bajar versión, sin respaldo y sin migraciones. El contenedor de
antes se aparta (no se borra) y:

| Código | Qué pasó |
|---|---|
| `0` | Recreado y contestando 200: ya lee el `app.env` nuevo. **Ojo:** el 200 es de `/api/version/`, que solo prueba que arranca y ve la base. **No** dice que Google o el correo estén bien escritos: compruébalos a mano: entra con el botón de Google en la pantalla de login y, si tocaste el correo saliente, pide «¿Olvidaste tu contraseña?» con una cuenta real |
| `4` | El nuevo no contestó; **volvió el de antes**, con el `app.env` de antes. Corrige y repite |
| `5` | Ni el nuevo ni el de antes contestan. El mensaje trae el comando para devolver el servicio a mano |
| `1` | No había contenedor ni versión anotada que recrear (si es una restauración o mudanza, sigue la guía 30), no se pudo apartar el contenedor, se combinó con `--comprobar`, **existe `space-os-anterior`** (lo deja un update que acabó en 5 o 7 y puede ser el bueno: `--recrear` se niega a borrarlo), o el `update.sh` de la máquina es **anterior al 04/12** y no conoce la bandera |

Si el contenedor se borró a mano, `--recrear` usa la imagen anotada en
`/var/lib/space-os/version-actual`. (Probado con el arnés `pruebas-update.sh`,
E163–E173; no se ha corrido todavía en un servidor: es un bloque de la tarjeta 32.)
