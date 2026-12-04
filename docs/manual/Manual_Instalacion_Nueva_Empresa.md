# SPACE OS — Manual de creación e instalación de una instancia para una empresa nueva

**Para quién es:** el equipo de AS OOH que da de alta a una empresa que contrata
SPACE OS y recibe su licencia. El **Anexo B** es la única parte que se le entrega
al cliente, y solo en el camino B.

**Fecha:** 2026-12-04 · **Versión del código:** `main` = `v0.12.18` (`e425d482`) ·
**Revisado por:** agente `revisor`, informe
`docs/Supervision/revisiones/2026-12-04-manual-instalacion.md` (22 hallazgos,
todos incorporados en esta versión).

**Documentos de origen:** `docs/runbook-alta-de-owner.md`,
`docs/evidencias/alta-droplet-propio.txt`, `llaves-de-licencia.txt`,
`ensayo-licencia-demo.txt`, `30-mudar-g500-a-droplet-limpio-20261104.md`,
`31-g500-viejo-como-demo-20261105.md`; ADR 0018, 0028, 0032, 0037, 0048, 0049, 0053.

> **Convención.** Lo que va entre `<…>` es un valor que se pone en el momento:
> `<dominio>`, `<IP>`, `<instancia>`. Este manual no lleva ningún dominio, IP,
> token ni nombre de registro reales, a propósito: esos valores viajan por un
> canal privado, nunca dentro de un documento.

> [!warning] Estado honesto del procedimiento
> Las piezas están probadas por separado: `setup-droplet.sh` en Ubuntu 24.04 (04/11),
> `provision-instancia.sh` en las altas de septiembre, el arranque en modo
> automático en la DEMO (06/11). **El recorrido completo de este manual en un
> droplet 24.04 nuevo no se ha corrido de punta a punta.** Haz la primera alta con
> una instancia de prueba y anota cualquier diferencia antes de hacerla con el
> cliente.

---

## 1 · El modelo en un minuto

**Un solo código, una instancia por empresa.** Cada cliente corre **su copia
completa** de SPACE OS en **su propio servidor**, con **su propia base de datos** y
**su propio dominio**. Dos empresas nunca comparten máquina ni base.

- El trabajo se hace una vez en el **PADRE** (la máquina de AS OOH), se prueba en
  **DEMO** y se publica en el canal **`estable`**. Una instancia de cliente sigue
  **siempre** `estable`.
- En cada instancia, `update.sh` revisa cada madrugada (**4:17 de la hora del
  servidor**, que en DigitalOcean es **UTC** salvo que se cambie) si hay versión
  nueva. Si la hay, respalda la base, aplica migraciones, cambia al contenedor
  nuevo, comprueba la salud y **vuelve atrás sola** si no responde.
- **Modo de actualización (ADR 0037).** Una instancia **nace en modo
  `aprobacion`**: la versión nueva se anuncia en pantalla y espera a que el Dueño
  la apruebe. El Dueño puede pasarla a `automatica` en **Administración**.
- La instancia **reporta su versión** al panel de flota del PADRE
  (`<PADRE_URL>/flota/`) si se inscribe (paso 5.12).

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
| 9 | **¿Space Eyes (cámaras)?** | sí / no | Comercial | Bandera `--con-eyes` |
| 10 | **Google OAuth** | Client ID + Secret | Ver decisión D4 | **Obligatorio**: sin Google el alta del Dueño responde 503 |
| 11 | **Correo saliente** | Resend o Brevo: clave + remitente de un **dominio verificado** | AS OOH | Sin esto no salen invitaciones, avisos ni recuperación de contraseña |
| 12 | **Respaldo externo** | DigitalOcean Spaces: llave, secreto, **región**, bucket | Cliente (su cuenta) | Obligatorio en el camino A salvo `--sin-respaldo-remoto` decidido por escrito |
| 13 | **Correo para Let's Encrypt** | un correo | Ver decisión D2 | Recibe los avisos de caducidad del certificado |
| 14 | **Zona horaria** | `America/Mexico_City`, … | Cliente | Ver decisión D7 |
| 15 | **Servidor** | droplet DigitalOcean **Ubuntu 24.04 LTS**, 2 GB RAM o más | Ver decisión D3 | Ver aviso abajo |
| 16 | Opcionales | Google Maps (servidor), DOOHmain | Cliente | Se pueden poner después |

> [!danger] PostgreSQL tiene que ser 15 o superior → Ubuntu 24.04
> Hay migraciones que declaran `-- @pg-min: 15`, y el actualizador **se niega a
> aplicar nada** en una base más vieja. **Ubuntu 22.04 instala PostgreSQL 14;
> Ubuntu 24.04 instala 16.** Una instancia nacida en 14 no puede tomar ninguna
> versión hasta migrar el motor.

> [!warning] Dominio en Cloudflare: registro `A` en **DNS only** (nube gris)
> Con el proxy encendido el nombre resuelve a Cloudflare, el certificado falla y
> la comprobación de DNS nunca coincide.

---

## 3 · Elegir el camino

| | **Camino A — Instancia administrada** | **Camino B — Servidor del cliente con licencia** |
|---|---|---|
| Quién instala | AS OOH, por SSH | El cliente, en su droplet, con un paquete que le damos |
| Guion | `infra/scripts/provision-instancia.sh` | `infra/scripts/instalar-hijo.sh` |
| Cuenta de DigitalOcean | La del cliente (con acceso SSH para AS OOH) o la de AS OOH (D3) | **Siempre la del cliente** (ADR 0032) |
| Licencia técnica | No (licencia comercial) | **Sí**: se apaga sola |
| Estado hoy | ✅ **Usable**, con los rodeos que este manual indica | ⛔ **No usable**: ver §6.0 |

**Recomendación:** camino **A**. Si el contrato exige el apagado automático por
licencia, primero hay que cerrar los bloqueos de §6.0.

---

## 4 · Preparativos de AS OOH (una sola vez por flota)

1. **Registro de imágenes**: `REGISTRY` (`registry.digitalocean.com/<nombre>`) y un
   `REGISTRY_TOKEN` de **solo lectura** (decisión D5: ¿uno por cliente o uno para
   toda la flota?).
2. **Par de llaves de licencia** (hecho el 2026-09-15): la privada cifrada en el
   PADRE (`/etc/space-os/llaves/space-os.key.pem`, permisos 600) y la pública en el
   repositorio (`infra/licencias/space-os.pub`).
3. **Panel de flota** en el PADRE: `<PADRE_URL>/flota/`.
4. **Máquina del operador** con el repositorio en `main`, y `bash`, `ssh`,
   `openssl`, `sed` y `dig`.

> [!danger] La llave privada de licencias
> Perderla sin respaldo = no poder renovar **ninguna** licencia nunca más.
> Filtrarla = cualquiera puede emitir licencias válidas. **Sigue abierta** la
> decisión de dónde vive su frase de paso y su respaldo (decisión D8).

---

## 5 · Camino A — Instancia administrada, paso a paso

**El orden y su porqué:** servidor → base del sistema → aprovisionar → configurar
la app → primer arranque → **el cliente apunta su DNS** → certificado → Dueño →
comprobaciones → panel → respaldo diario. El certificado va **después** del DNS
porque Let's Encrypt pregunta al servidor al que apunta el nombre, y solo permite
**5 intentos por hora**.

Se trabaja en la **máquina del operador**, en la raíz del repositorio, salvo los
bloques marcados **[SERVIDOR]** (`ssh root@<IP>`) o **[PADRE]**.

### 5.1 · Crear el servidor

En el panel de DigitalOcean: imagen **Ubuntu 24.04 LTS**, 2 GB RAM o más, región
cercana al cliente, con la llave SSH del operador. Anota `<IP>`.

> No uses `provision-instancia.sh --crear-droplet` sin
> `DO_IMAGEN=ubuntu-24-04-x64`: su imagen por omisión es 22.04 y el propio guion
> se niega después por PostgreSQL 14.

### 5.2 · Base del sistema

```bash
scp infra/scripts/setup-droplet.sh root@<IP>:/root/
ssh root@<IP> 'bash /root/setup-droplet.sh'
ssh root@<IP> "sudo -u postgres psql -Atc \"select current_setting('server_version_num')::int / 10000\""
```

Instala Docker, PostgreSQL, nginx, certbot, s3cmd y el cortafuegos. El último
comando tiene que decir **16** (al menos 15). Si dice 14, para.

### 5.3 · Variables de entorno (una sola terminal para todo §5)

Los secretos van **en el entorno**, nunca como argumento (quedarían en el
historial y en `ps`). **Usa la misma terminal hasta terminar §5**: los pasos de
certificado y de Dueño vuelven a exigir estas variables.

```bash
export REGISTRY='<registry>'
export REGISTRY_TOKEN='<token de solo lectura>'
export SPACES_KEY='<llave Spaces del cliente>'
export SPACES_SECRET='<secreto>'
export SPACES_REGION='<región del bucket, p. ej. nyc3>'
export SPACES_BUCKET='<bucket>'
export CERTBOT_EMAIL='<correo para Let'"'"'s Encrypt>'
```

### 5.4 · Simular

```bash
infra/scripts/provision-instancia.sh \
  --host <IP> --dominio <dominio> --instancia <instancia> \
  [--paleta <color>] [--ocultar-campos-pantalla a,b,c] [--con-eyes] \
  --dry-run
```

Sin `--confirmar` el guion **nunca** toca nada; cada línea `[SIMULACION]` es lo que
haría.

> [!warning] Defecto conocido: la simulación se corta en «Base de datos»
> Sale con código 2 y «no se pudo leer la versión de PostgreSQL». No es un
> problema del servidor: la comprobación de versión no sabe que está en seco.
> Revisa lo que salió hasta ahí; la versión ya la comprobaste en 5.2.

### 5.5 · Aprovisionar

El mismo comando de 5.4 con `--confirmar` en lugar de `--dry-run`. Deja:

- Dos roles de PostgreSQL; el de la aplicación es `NOSUPERUSER` y `NOBYPASSRLS`.
- El esquema y las migraciones.
- `/etc/space-os/app.env` e `/etc/space-os/instancia.env` (600), con un
  `BOOTSTRAP_TOKEN` y un `FLOTA_TOKEN` aleatorios propios.
- nginx en **solo HTTP** (sirve el desafío del certificado).
- `update.sh` en `/opt/space-os/`, su cron de las 4:17 y una comprobación cada
  15 minutos.

> [!danger] Defecto conocido: al terminar dice «la instancia ya sirve», y NO sirve
> La base nace en modo `aprobacion` y el primer `update.sh` se queda «esperando
> aprobación» **sin crear el contenedor** — y no hay Dueño que pueda aprobar.
> Es normal en este punto: lo resuelve el paso 5.7. (Anotado desde el 05/11, sin
> arreglar en `update.sh`.)

### 5.6 · Configurar la aplicación [SERVIDOR]

Ahora, **antes del primer arranque**, edita `/etc/space-os/app.env` (el contenedor
lee este archivo **solo al crearse**):

| Variable | Valor |
|---|---|
| `GOOGLE_OAUTH` | `1` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | credenciales OAuth |
| `EMAIL_PROVEEDOR` | `resend` o `brevo` (un valor desconocido **apaga** el correo) |
| `RESEND_API_KEY` o `BREVO_API_KEY` | la clave del proveedor |
| `EMAIL_FROM` | remitente de un **dominio verificado** en el proveedor |
| `NEXT_PUBLIC_RECUPERAR_PASSWORD` | `1` cuando el correo esté verificado (si no, un Dueño que pierda Google no tiene cómo recuperar) |
| `TZ` | zona horaria del cliente |
| `GOOGLE_MAPS_SERVIDOR_KEY` | si aplica |
| `DOOHMAIN_API_KEY` + `DOOHMAIN_PUBLISH_ENABLED=1` | si aplica (con la clave sola no publica) |

`GOOGLE_REDIRECT_URI` ya lo escribe el guion:
`https://<dominio>/spaces-dooh/api/auth/google/callback/`. **Registra esa misma
URI** en el cliente OAuth de la consola de Google.

Comprueba que **todavía no hay contenedor** (`docker ps -a | grep space-os` vacío).
Si lo hubiera, después de editar usa la receta del **Anexo C**.

### 5.7 · Primer arranque [SERVIDOR]

Se pone la instancia en modo automático para que `update.sh` instale la primera
versión (mismo rodeo que se usó en la DEMO el 06/11). El Dueño podrá volver a
`aprobacion` desde Administración (decisión D1).

```bash
sudo -u postgres psql -d spaces -c "update actualizaciones_instancia set modo = 'automatica', aprobado_digest = null, actualizado_en = now()"
/opt/space-os/update.sh --dry-run; echo "dry=$?"; tail -n 4 /var/log/space-os/update.log
/opt/space-os/update.sh; echo "update=$?"; tail -n 12 /var/log/space-os/update.log
curl -s -o /dev/null -w 'version %{http_code}\n' http://127.0.0.1:3000/spaces-dooh/api/version/
```

Esperado: `UPDATE 1`, `dry=0`, `update=0` y `version 200`.

### 5.8 · ALTO — el cliente apunta su DNS

AS OOH **no entra** en la zona DNS del cliente. Pídele:

```
A    <dominio>    ->    <IP>          (Cloudflare: DNS only)
```

Con Space Eyes **no** hace falta otro nombre: los equipos entran por el mismo
dominio (si el guion pide `eyes.<dominio>`, ignóralo; el mensaje está pendiente de
corregir).

Comprueba — **si no devuelve la IP, no sigas**:

```bash
dig +short <dominio>
```

### 5.9 · Certificado y nginx definitivo

```bash
infra/scripts/provision-instancia.sh \
  --host <IP> --dominio <dominio> --emitir-certificado --confirmar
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
Esperado **`bootstrap 201`**. Desde ahí la puerta se cierra sola: 404 para
cualquiera.

| Respuesta | Qué significa |
|---|---|
| `000` | La aplicación no está arriba: volver a 5.7 |
| `404` | Ya hay organización, **o** el token no coincide, **o** demasiados intentos (más de 10 en una hora): la ruta responde lo mismo a propósito |
| `503` | Falta Google en `app.env`: corregir 5.6 y **recrear** el contenedor (Anexo C) |
| `400` / `409` | Datos inválidos / correo repetido |

> El guion todavía imprime que el Dueño verá «códigos de recuperación»: **ya no
> existen** (ADR 0053). Ignora esas líneas.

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

`provision-instancia.sh` no la inscribe ni le dice a dónde reportar. Sin esto **no
aparece** en `<PADRE_URL>/flota/`.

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
3. **[SERVIDOR]** Para el reporte nocturno de versión, añade a
   `/etc/space-os/instancia.env`: `FLOTA_REPORTE_URL="<PADRE_URL>/flota/reporte"`.

Cierra el alta: **la fila de la instancia aparece en `<PADRE_URL>/flota/`**.

### 5.13 · Respaldo diario [SERVIDOR]

Ningún guion de alta lo instala, y sin él solo hay respaldo cuando llega una
versión nueva. Desde el repositorio:

```bash
scp infra/scripts/respaldo-diario.sh infra/scripts/conexion-pg.sh root@<IP>:/root/
ssh root@<IP> 'install -m 750 /root/respaldo-diario.sh /opt/space-os/ && install -m 750 /root/conexion-pg.sh /opt/space-os/'
```

Y en el servidor, el cron (3:41 diario):

```bash
printf '%s\n' 'SHELL=/bin/bash' 'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin' \
  '41 3 * * * root /opt/space-os/respaldo-diario.sh >> /var/log/space-os/cron.log 2>&1' \
  > /etc/cron.d/space-os-respaldo && chmod 644 /etc/cron.d/space-os-respaldo
/opt/space-os/respaldo-diario.sh; echo "respaldo=$?"
```

Comprueba que el respaldo aparece en el bucket del cliente.

### 5.14 · Entrega al cliente

1. El Dueño entra en `https://<dominio>/spaces-dooh/` **con Google**.
2. Fija su contraseña en **Configuración** (la necesita para cambios de dinero).
3. Decide el modo de actualización en **Administración** (`automatica` o
   `aprobacion`).
4. Crea a sus usuarios y reparte permisos por módulo.
5. Carga inventario, arrendadores y contratos. **Esto es lo que más tarda** (días o
   semanas): el software está en pie en una hora; el negocio, no.

---

## 6 · Camino B — Servidor del cliente con licencia

### 6.0 · ⛔ Bloqueos — resolver ANTES del primer cliente

| # | Bloqueo | Evidencia | Efecto |
|---|---|---|---|
| B-1 | `instalar-hijo.sh` **solo acepta Ubuntu 22.04** | `instalar-hijo.sh:517-521` | En 22.04 hay PostgreSQL 14 y `20260918_entidad_tenant_compuesto.sql` pide 15: **la instalación muere en las migraciones**. Hoy no termina en ninguna versión de Ubuntu |
| B-2 | **No crea la organización ni el Dueño** | genera `BOOTSTRAP_TOKEN` (`:727`) sin llamar a `/api/bootstrap`; no tiene `--email`, `--moneda` ni `--idioma` | Nadie puede entrar |
| B-3 | **No pide Google ni correo** | no toca `GOOGLE_*` ni `EMAIL_*` | El bootstrap daría 503 |
| B-4 | Nace en modo `aprobacion` | mismo defecto que 5.5 | El primer contenedor no se crea |
| B-5 | No maneja `SPACES_REGION` | `respaldo.sh` cae a `nyc3` | Con un bucket en otra región el respaldo falla cada noche |
| B-6 | No instala el respaldo diario | ídem 5.13 | Sin respaldo hasta la siguiente versión |
| B-7 | **No consta** que se haya corrido el ensayo del apagado por licencia contra DEMO | `ensayo-licencia-demo.txt`; la bóveda lo da «todavía sin correr» | Es la puerta antes de vender esto |

Lo que sigue describe el procedimiento **tal como quedará** una vez cerrados B-1 a
B-7. **No entregar el Anexo B a un cliente antes.**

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
  [--aviso-dias 30] [--gracia-dias 15] \
  --salida /tmp/licencia-<instancia>
cd /tmp/licencia-<instancia>
sha256sum licencia.json licencia.firma > licencia.sha256
```

- `<instancia>` y `<dominio>` **idénticos carácter a carácter** a los de 6.1: el
  instalador los compara (así la licencia de un cliente no sirve a otro).
- Pide la frase de paso de la llave privada, tecleada por quien la custodia.
  Hazlo por **SSH**, no por la consola web de DigitalOcean.

### 6.3 · Armar el paquete común (uno por versión, igual para todos)

```bash
D=/tmp/paquete-space-os
rm -rf "$D"; mkdir -p "$D"/infra/scripts "$D"/infra/env "$D"/infra/nginx/publico \
  "$D"/infra/licencias "$D"/scripts "$D"/infra/eyes
cp infra/scripts/{instalar-hijo,base-instancia,entorno-instancia,setup-droplet,update,respaldo}.sh "$D"/infra/scripts/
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
ningún `.key`, `.pem` ni `licencia.firma`.

### 6.4 · Qué se entrega al cliente

1. `paquete-space-os.tar.gz` + `paquete-space-os.sha256` (común).
2. `licencia.json` + `licencia.firma` + `licencia.sha256` (solo suyos).
3. **Por otro canal** (nunca junto al paquete): `REGISTRY`, `REGISTRY_TOKEN`,
   `PADRE_URL` y su `FLOTA_TOKEN`.
4. El **Anexo B**.

### 6.5 · Renovar, suspender y reanudar

- **Renovar:** firmar otra licencia (6.2) con la fecha nueva. El cliente copia
  `licencia.json` y `licencia.firma` (permisos 644) a `/etc/space-os/licencia/`.
  Solo las instancias con Space Eyes la bajan solas del PADRE, y para eso hay que
  dejarla firmada en la carpeta de licencias del PADRE bajo `<instancia>/`.
- **Suspensión:** ocurre sola al pasar vencimiento + gracia. No se borra nada.
- **Reanudar:** con una licencia válida instalada, la siguiente comprobación
  (≤ 15 min) levanta el servicio.
- **Panel:** **8** = apagada por licencia · **9** = no comprobable (sigue
  sirviendo; revisar `openssl`).

---

## 7 · Operación después del alta

| Tarea | Cómo |
|---|---|
| Versión y salud | `<PADRE_URL>/flota/` |
| Instalar ya una versión aprobada | `ssh root@<IP> /opt/space-os/update.sh` |
| Log del actualizador | `/var/log/space-os/update.log` |
| Log de la aplicación | `docker logs --tail 50 space-os` |
| Respaldo | Diario (5.13) y antes de cada versión, al Spaces del cliente |
| Cambiar `app.env` | Editar y recrear el contenedor (Anexo C) |
| Incidente / dominio | `docs/runbook-incidente-instancia.md`, `docs/runbook-dominio-https.md` |
| Soporte | El cliente abre una incidencia **dentro** de su aplicación; AS OOH la ve en el panel |

**Reglas que no se rompen:** nadie edita código en el servidor de una instancia
(todo nace en el PADRE); una instancia de cliente sigue siempre `estable`.

---

## 8 · Si algo falla

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| Simulación sale con 2 en «Base de datos» | Defecto conocido del modo en seco | Ver 5.4 |
| «la instancia ya sirve» pero `login 502` | Modo `aprobacion`, sin contenedor | Paso 5.7 |
| Certificado o bootstrap salen con 64 | Faltan `CERTBOT_EMAIL` o las variables de Spaces | Repetir 5.3 en la terminal |
| El certificado falla | DNS aún no apunta, o Cloudflare con proxy | `dig +short <dominio>`. **No reintentes a ciegas**: 5 por hora |
| `nginx -t` falla tras el certificado | Certificado no emitido pero vhost instalado | Volver al vhost de solo HTTP y repetir 5.9 |
| `bootstrap 503` | Falta Google | 5.6 + Anexo C |
| `bootstrap 404` | Ya hay Dueño, token incorrecto o demasiados intentos | Si ya hay Dueño, es lo correcto; si no, esperar una hora |
| Una migración pide PostgreSQL 15 | Droplet 22.04 / PG 14 | Reinstalar en 24.04 |
| Código 3: «migración YA APLICADA con otro contenido» | Finales de línea CRLF | **No** usar `--forzar-checksum`; ver `CLAUDE.md` §4 |
| Instalación a medias | — | Mientras no se haya entregado nada: destruir el droplet y volver a 5.1 |

---

## 9 · Decisiones pendientes del dueño

| # | Pregunta |
|---|---|
| D1 | ¿Un cliente nuevo nace en `automatica` o en `aprobacion`? ¿Se arregla `update.sh` para que la **primera** instalación no espere aprobación? |
| D2 | ¿El correo de Let's Encrypt es del cliente o de AS OOH? |
| D3 | En el camino A, ¿el droplet nace en la cuenta del cliente o en la de AS OOH? |
| D4 | ¿Quién crea y publica el cliente OAuth de Google de cada instancia? |
| D5 | ¿Un `REGISTRY_TOKEN` por cliente, o uno para toda la flota (revocarlo corta a todos)? |
| D6 | ¿El respaldo diario pasa a ser parte del guion de alta? |
| D7 | ¿Quién decide la zona horaria de un cliente fuera de México? |
| D8 | ¿Dónde vive la frase de paso de la llave de licencias y su respaldo? |

---

## Anexo A · Lista de verificación del alta (camino A)

- [ ] Datos de §2 confirmados por escrito (moneda, idioma)
- [ ] Droplet Ubuntu 24.04 · PostgreSQL ≥ 15
- [ ] Variables de 5.3 en la terminal (incluido `CERTBOT_EMAIL`)
- [ ] Aprovisionado con `--confirmar`
- [ ] `app.env` completo · URI registrada en Google
- [ ] Primer arranque: `version 200`
- [ ] DNS apuntado (DNS only) y comprobado con `dig`
- [ ] Certificado · `login 200`
- [ ] `bootstrap 201`
- [ ] `200` / `503` / `401`
- [ ] Inscrita y visible en `<PADRE_URL>/flota/`
- [ ] Respaldo diario instalado y visto en el bucket
- [ ] El Dueño entró, fijó contraseña y eligió el modo de actualización

---

## Anexo B · Para el cliente: instalar SPACE OS en tu servidor

Gracias por elegir SPACE OS. Tu instancia corre en un servidor **tuyo**, en **tu**
cuenta de DigitalOcean; nosotros no entramos salvo que nos pidas soporte.

**1 · Crea el servidor.** Droplet de DigitalOcean con la imagen y el tamaño que te
indicamos. Anota su IP. Si vas a usar respaldo en DigitalOcean Spaces, crea el
bucket en la región que te indicamos.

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
export SPACES_KEY='<tu llave>' SPACES_SECRET='<tu secreto>' SPACES_BUCKET='<tu bucket>'   # opcional, las tres juntas
bash paquete-space-os/infra/scripts/instalar-hijo.sh \
  --instancia <tu-instancia> --dominio <tu-dominio> \
  --licencia ./licencia --contacto <tu-correo>
```

Debe terminar con **«SIMULACION TERMINADA — NO SE TOCO NADA»** sin errores, y
`env | grep SPACE_OS_` no debe devolver nada.

**5 · Instala de verdad:** el mismo comando con `--confirmar` al final. Tarda
varios minutos y debe terminar con `login 200` e **«INSTALACION HECHA»**.

**6 · Comprueba que la aplicación lee tu licencia:**

```bash
docker exec -u node space-os cat /etc/space-os/licencia/licencia.json
```

Debe mostrar tu instancia, tu dominio y tu vencimiento. Si dice
`Permission denied`, avísanos.

**7 · Envíanos** la salida de los pasos 4, 5 y 6. Confirmamos que tu instancia
aparece en nuestro panel y te ayudamos a crear la cuenta del Dueño.

Cada madrugada, a las 4:17 de la hora de tu servidor (UTC si no la cambiaste), tu
instancia revisa si hay versión nueva. 30 días antes de que venza tu licencia verás
un aviso dentro del sistema; si vence, el servicio se suspende con una página que
lo explica: **tus datos no se tocan**, y vuelve en minutos cuando se instala la
licencia renovada.

---

## Anexo C · Recrear el contenedor tras cambiar `app.env` [SERVIDOR]

`docker restart` **no** relee `app.env`, y `update.sh` no recrea el contenedor si
la versión no cambió. Se recrea a mano con la misma imagen y las mismas opciones
que usa `update.sh`:

```bash
. /etc/space-os/instancia.env
IMG=$(docker inspect --format '{{.Config.Image}}' space-os)
docker stop space-os && docker rename space-os space-os-antes-env
docker run --detach --name space-os --restart unless-stopped \
  --env-file /etc/space-os/app.env $DOCKER_OPCIONES_APP "$IMG"
curl -s -o /dev/null -w 'version %{http_code}\n' http://127.0.0.1:3000/spaces-dooh/api/version/
```

Con `version 200`, borra el anterior: `docker rm space-os-antes-env`. Si falla,
vuelve atrás: `docker rm -f space-os && docker rename space-os-antes-env space-os && docker start space-os`.

> Receta deducida del código (`update.sh`) y del diario del 25/11; confírmala una
> vez en la DEMO antes de usarla con un cliente.
