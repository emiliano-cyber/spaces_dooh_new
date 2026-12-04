# ADR 0054: el alta de una empresa nueva — camino B de punta a punta, y lo que comparte con el A

- **Fecha:** 2026-12-04
- **Estado:** Aceptada (2026-12-04, por Emiliano: D1–D7). **D8 sigue abierta.**
- **Origen:** la revisión del manual de instalación
  (`docs/Supervision/revisiones/2026-12-04-manual-instalacion.md`, hallazgos H1–H22
  y decisiones D1–D8).
- **Relacionada:** [ADR 0032](0032-el-alta-en-droplet-propio-del-cliente.md) (el camino B
  y su licencia) · [ADR 0037](0037-cada-instancia-elige-si-toma-la-version-nueva.md) (modo
  `aprobacion`) · [ADR 0048](0048-la-moneda-es-de-la-instancia-y-no-se-cambia.md) ·
  [ADR 0049](0049-el-idioma-de-los-documentos-es-de-la-instancia.md)
  · [ADR 0053](0053-sin-codigos-de-recuperacion-y-el-dueno-con-contrasena.md)

## Contexto

Hay dos formas de dar de alta una empresa:

- **Camino A**: AS OOH la aprovisiona desde su máquina con
  `infra/scripts/provision-instancia.sh` (por ssh).
- **Camino B**: la empresa la instala en **su propio droplet** con
  `infra/scripts/instalar-hijo.sh` y una licencia firmada.

La revisión del 04/12 midió que **el camino B no terminaba en ningún Ubuntu**:

- El guion exigía 22.04. Ahí PostgreSQL es 14, y
  `20260918_entidad_tenant_compuesto.sql` declara `@pg-min: 15`.
- El guion no comprobaba la versión del motor.
- Tampoco creaba al Dueño.

Además, los dos caminos compartían estos defectos:

- **H1 · interbloqueo de la primera instalación.** Una instancia nueva nace en modo
  `aprobacion`. El primer `update.sh` esperaba una aprobación que nadie podía dar,
  porque no había aplicación levantada.
- **H6 · respaldo solo con versión nueva.** El único respaldo fuera del droplet era el
  de cada versión nueva. En modo `aprobacion`, eso podía no pasar nunca.
- **H19 · zona horaria.** Un droplet nace en UTC, así que el cron «de madrugada» corría
  en horario de trabajo para un cliente en México.
- **H8 · sin forma de aplicar un `app.env` editado.** Editar `app.env` no tiene efecto
  hasta recrear el contenedor, y no había forma soportada de hacerlo.

## Decisión

Palabras del dueño, 04/12, resumidas:

1. **D1 · La primera instalación procede sola.** Una instancia sigue naciendo en modo
   `aprobacion`. La **primera** instalación procede sin aprobación; a partir de ahí, la
   aprobación manda.
   - «Primera» significa **dos condiciones a la vez**:
     - sin `digest_instalado` en la base,
     - **y** sin contenedor `space-os` en el host.
   - La base sola no basta: una instancia que adoptó la tabla con la aplicación
     sirviendo también tiene el digest vacío.
   - Si falta el dato del host, la regla **no** aplica: falla hacia esperar.
   - Dónde vive: `decidirActualizacion({ hayContenedor })` en `scripts/actualizaciones.mjs`
     (motivo `primera-instalacion`). `update.sh` le pasa `SPACE_OS_HAY_CONTENEDOR`.
2. **D2 · Let's Encrypt es del cliente.** El correo de la cuenta es del cliente:
   - `--contacto` en `instalar-hijo.sh`,
   - `CERTBOT_EMAIL` en `provision-instancia.sh`.
3. **D3 · El droplet vive en la cuenta del cliente**, en los dos caminos.
4. **D4 · Google OAuth lo pone AS OOH.**
   - AS OOH crea el cliente OAuth.
   - El instalador recibe `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` **por entorno**,
     nunca como argumento.
   - El instalador escribe `GOOGLE_OAUTH=1` y la URI de retorno, y se niega a crear al
     Dueño sin ellas.
   - Qué hay que registrar en la consola de Google está en `docs/runbook-alta-de-owner.md`:
     una URI por dominio y la pantalla de consentimiento publicada, para que pueda
     entrar cualquier cuenta.
5. **D5 · Un `REGISTRY_TOKEN` de solo lectura por cliente.** Así, revocar el de uno no
   corta a los demás. Cómo se emite y cómo se revoca está en el runbook, sin nombres
   reales.
6. **D6 · El respaldo diario es parte del alta**, en los dos guiones:
   - Se instalan `respaldo-diario.sh` y `conexion-pg.sh` en `/opt/space-os/`.
   - Se instala el cron `/etc/cron.d/space-os-respaldo` a las 3:41, antes del update de
     las 4:17. La línea sale de una sola función, `cron_respaldo_diario`
     (`entorno-instancia.sh`).
   - Se corre un primer respaldo nada más crear al Dueño. No es fatal: si falla, se avisa.
7. **D7 · La zona horaria la ponemos nosotros, a petición del cliente.**
   - Se pide con `--zona-horaria <IANA>`; por omisión, `America/Mexico_City`.
   - Va a **dos** sitios:
     - `TZ` en `app.env`, que es como la aplicación lee las fechas.
     - La zona **del sistema** (`timedatectl`), con un reinicio de `cron`. Así las
       horas de los cron son las del cliente; cron lee la zona al arrancar.
   - Se valida la forma antes de tocar nada, y la existencia en la máquina destino.
8. **D8 (abierta) · la frase de paso de la llave de licencias** y su respaldo. No se
   decide aquí.

### Lo que se cambió por esas decisiones

**Las dos altas**

- Comprueban **PostgreSQL ≥ 15** con la misma función, `veredicto_version_pg`
  (`base-instancia.sh`).
- La simulación de `provision-instancia.sh` ya no muere en esa comprobación (H4).
- Las dos escriben `FLOTA_REPORTE_URL` cuando hay `PADRE_URL`. En `instalar-hijo.sh`
  era obligatoria; en `provision-instancia.sh` es opcional, y si falta el final dice
  cómo inscribir la instancia (H5).

**`instalar-hijo.sh`**

- Requisitos:
  - Exige **Ubuntu 24.04**.
  - Hacen falta `--email`, que es el correo del Dueño.
  - Opcionales: `--moneda MXN|USD`, `--idioma es|en|it|pt` (mismos mensajes que
    provision) y `--zona-horaria`.
- Lo que lee del entorno:
  - Google, obligatorio.
  - El correo saliente, opcional: `EMAIL_PROVEEDOR`, `RESEND_API_KEY` o `BREVO_API_KEY`,
    y `EMAIL_FROM`. Completo, enciende `NEXT_PUBLIC_RECUPERAR_PASSWORD=1`.
  - `SPACES_REGION`, que pasa a formar parte del grupo «todo o nada» de Spaces (H11).
- Crea al Dueño al final:
  - Lo hace con `POST /api/bootstrap/` por loopback, esperando **201**.
  - Cada código de respuesta tiene su propio mensaje.
  - El token viaja a `curl` por la entrada estándar (`curl -K -`), no en `argv`.
- Escribe `LICENCIA_DEL_PADRE="1"` en **toda** instancia licenciada, no solo con Space
  Eyes (H14; la bajada desde el PADRE es la etapa 4 que `update.sh` atribuye
  al «ADR 0041», número que en `docs/adr/` es otro: no se corrige aquí).

**`update.sh --recrear`**

- Recrea el contenedor con la **misma** imagen para que lea un `app.env` editado, y no
  hace pull, ni respaldo, ni migraciones.
- El contenedor viejo se aparta con un rename. Si la salud falla, vuelve el de antes con
  código 4; si tampoco ese contesta, sale con 5 y da el comando de rescate.
- Si el contenedor ya no existe, usa la imagen anotada en `version-actual`.
- No se combina con `--comprobar`.

**`provision-instancia.sh`**

- `DO_IMAGEN` es `ubuntu-24-04-x64` por omisión (H22).
- «La instancia ya sirve» se dice solo si `/api/version/` contesta 200 (H1).
- Se retiró el texto de los códigos de recuperación (H17) y la petición de
  `eyes.<dominio>` (H16).

## Consecuencias

- **Una instancia nueva queda levantada con su primer `update.sh`**, en los dos caminos,
  sin tocar el modo a mano. Ya no hace falta el rodeo de la DEMO
  (`docs/evidencias/31-…md:466`).
- **Lo que NO cambia:**
  - Una instancia que ya sirve sigue esperando la aprobación del Dueño.
  - Una instancia cuyo contenedor se borró a mano **no** se reinstala sola, porque
    tiene digest anotado. Su salida es `update.sh --recrear`.
- **La regla de primera instalación exige cuatro cosas juntas** (endurecida tras la
  revisión `docs/Supervision/revisiones/2026-12-04-camino-b.md`, H1 y H2):
  `digest_instalado` vacío, ningún contenedor en el host, **ninguna organización en la
  base** (medido solo con un rol que atraviesa la RLS; si no, «no se sabe» y no procede)
  y **la corrida `programada`**. La primera versión de la regla solo pedía las dos
  primeras, y eso también lo cumple una instancia con datos que adoptó la tabla en NULL
  y perdió su contenedor: el cron le habría instalado lo que hubiera en el canal sin
  aprobación del Dueño.
- **Riesgo residual:** una base con la tabla `tenants` vacía a propósito (sin ninguna
  organización) y sin contenedor se trata como nueva. Sin organización no hay Dueño ni
  datos de negocio que proteger, así que es lo que D1 pide.
- **Antes de copiar este `update.sh` a g500 o la DEMO**, medir
  `select modo, digest_instalado from actualizaciones_instancia;` — con organización la
  regla no aplica, pero conviene saber si el digest está en NULL.
- **Lo que no está probado y está escrito como pendiente** (manual §6.0 y
  `docs/evidencias/32-ensayo-camino-b-droplet-24-04.md`):
  - Una corrida real del camino B en un droplet 24.04 desechable.
  - El ensayo de la licencia contra la DEMO.
  - Los arneses usan dobles: no hay Docker en la máquina de desarrollo.
- **Pruebas:**
  - Unitarias: `scripts/actualizaciones.test.ts`, sección «primera instalacion».
  - Arneses de bash:
    - `infra/scripts/pruebas-update.sh`: E161–E170.
    - `infra/scripts/pruebas-instalar-hijo.sh`: B-1 a B-6, D7, RESPALDO y PAQUETE.
    - `infra/scripts/pruebas-provision.sh`: H1, H4, H5, H16, H17, H22, D6 y D7.
