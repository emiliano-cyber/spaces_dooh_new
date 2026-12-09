#!/usr/bin/env bash
# ============================================================================
#  provision-instancia.sh — deja una instancia de owner lista, salvo el DNS.
# ----------------------------------------------------------------------------
#  Se corre DESDE LA MAQUINA DEL OPERADOR, no dentro del droplet. Todo lo que
#  toca el servidor pasa por una sola funcion, `remoto()`, y esa funcion es
#  tambien la que respeta `--dry-run`. Un solo camino: si `--dry-run` funciona
#  en un paso, funciona en todos.
#
#  Uso:
#    provision-instancia.sh --host <ip|dns> --dominio <dominio> --instancia <nombre> --dry-run
#    provision-instancia.sh --host <ip|dns> --dominio <dominio> --instancia <nombre> --confirmar
#    provision-instancia.sh --host <ip|dns> --dominio <dominio> --emitir-certificado --confirmar
#    provision-instancia.sh --host <ip|dns> --dominio <dominio> --instancia <nombre> \
#                           --email <correo-del-dueno> --bootstrap --confirmar
#                           [--moneda MXN|USD] [--idioma es|en|it|pt]
#    (con --instancia, ademas: [--ocultar-campos-pantalla a,b,c] [--paleta <nombre|#rrggbb>] [--zona-horaria <IANA>])
#
#  ─── Campos ocultos del alta de pantalla (CAMPOS-PANTALLA, 11/11) ─────────
#  `--ocultar-campos-pantalla ubicacion,imagen,...` quita esos campos del
#  formulario «Nueva pantalla» de ESTA instancia. Va en la corrida que escribe
#  `app.env` y queda ahi como `PANTALLA_CAMPOS_OCULTOS=`. Sin la bandera, se ven
#  todos. Valen los de `CAMPOS_PANTALLA` en entorno-instancia.sh; el nombre no.
#
#  ─── La paleta de color (PALETA-01, 10/11) ────────────────────────────────
#  `--paleta azul|verde|morado|naranja|vino|grafito|#rrggbb` va en la corrida
#  que escribe `app.env` y queda ahi como `PALETA=`. Sin la bandera, azul. Un
#  color propio tiene que leerse con texto blanco (contraste 4.5:1) o el alta
#  se para. No se cambia desde la aplicacion: editar `app.env` y recrear.
#
#  ─── La moneda (ADR 0048) ─────────────────────────────────────────────────
#  `--moneda MXN|USD` va con `--bootstrap` y decide en que moneda trabaja la
#  instancia PARA SIEMPRE: la base no deja cambiarla despues. Sin la bandera,
#  MXN. Es un parametro de ESTA corrida y no una variable del `.env`: el `.env`
#  se relee en cada arranque y se puede editar, y una moneda que pareciera
#  editable ahi y no lo fuera en la base seria una trampa.
#
#  ─── El idioma de los documentos (ADR 0049) ───────────────────────────────
#  `--idioma es|en|it|pt` (o `--idioma=pt`) va con `--bootstrap`, como la
#  moneda, y decide en que idioma se redactan el CONTRATO y la constancia de
#  firmas PARA SIEMPRE. Sin la bandera, es. NO es el idioma de la interfaz:
#  ese lo elige cada persona en la aplicacion.
#
#  --con-eyes   la instancia nace con su Space Eye dentro (ADR 0045).
#  --solo-eyes  igual, y la aplicacion se recorta a Space Eyes: la empresa que
#               contrato solo las camaras (24-nov-2026, `apps/web/lib/edicion.ts`).
#
#  NADA se ejecuta sin `--confirmar`. Sin esa bandera el script se comporta
#  como `--dry-run` aunque no se pida: aprovisionar es crear una base y un
#  usuario Dueño, y el modo por defecto de algo asi es «cuentame que harias».
#
#  ─── El alta de un owner NO es insertar una fila ───────────────────────────
#  Es aprovisionar una instancia entera: su droplet, su base, su dominio. Si
#  alguien vuelve a buscar aqui un `INSERT INTO tenants`, esta en el modelo
#  equivocado — el que murio el 2026-08-12.
#
#  ─── Lo que este script NO hace, y es deliberado ───────────────────────────
#   · NO toca el DNS del owner. La zona es suya; AS OOH no entra ahi. El script
#     se DETIENE y entrega la instruccion para que la ponga el owner.
#   · NO instala el canal `beta`. Una instancia de owner sigue `estable`
#     siempre: el invariante 13 dice que nada llega a un owner sin pasar antes
#     por el banco de pruebas.
#   · NO deja credenciales en disco del operador ni en el historial: el token
#     de arranque y la clave del Dueño se imprimen UNA VEZ.
#
#  ─── Lo que SI hace desde el 2026-09-17: dejar el respaldo configurado ─────
#  Hasta esa fecha no escribia ninguna clave de Spaces, asi que toda instancia
#  nacia SIN respaldo fuera de su propio droplet. Se descubrio en g500 --la
#  primera con datos reales-- leyendo un aviso que `update.sh` llevaba dando
#  desde su alta. Ahora `SPACES_KEY` y `SPACES_SECRET` son OBLIGATORIAS y el
#  alta se para sin ellas; para saltarselo hay que teclear
#  `--sin-respaldo-remoto`, que es una decision y no un descuido.
#
#    SPACES_KEY  SPACES_SECRET     obligatorias, por entorno (nunca en `ps`)
#    SPACES_REGION                 OBLIGATORIA. Sin default a proposito: la
#                                  del bucket se lee en su URL del panel,
#                                  `<bucket>.<REGION>.digitaloceanspaces.com`.
#                                  Medido el 17/09: esta cuenta usa `sfo3` y
#                                  `respaldo.sh:95` trae `nyc3`
#    SPACES_BUCKET                 por omision `space-os-respaldos`
#    LOGS_BUCKET                   opcional; sin el, el log de cada update se
#                                  queda en el droplet y diagnosticar exige
#                                  entrar al servidor del owner
#    PADRE_URL                     opcional (ADR 0054): https://<dominio-del-
#                                  padre>, sin barra. Con ella `instancia.env`
#                                  lleva FLOTA_REPORTE_URL y la instancia se
#                                  reporta sola al panel de flota; sin ella
#                                  queda vacia y el final dice como inscribirla.
#
#  ─── La zona horaria (D7, ADR 0054) ───────────────────────────────────────
#  `--zona-horaria America/Bogota` (IANA) va en la corrida que aprovisiona. Se
#  escribe como `TZ` en `app.env` Y como zona del SISTEMA, porque los cron del
#  respaldo (3:41) y del update (4:17) van a la hora del sistema. Sin la
#  bandera, America/Mexico_City.
#
#  ─── El respaldo DIARIO (D6, ADR 0054) ────────────────────────────────────
#  El alta deja `respaldo-diario.sh` con su cron de las 3:41, y tras crear al
#  Dueno corre el primero. Antes del 04/12 solo habia respaldo cuando llegaba
#  una version, y en modo `aprobacion` eso podia ser nunca.
#
#  ─── Los dos modos de servidor, y por que estan los dos ────────────────────
#  Todavia no esta decidido en que cuenta de DigitalOcean nacen las instancias
#  (§8.3 del plan). En vez de esperar, el script lleva los dos caminos:
#
#    --crear-droplet   lo crea con `doctl` en la cuenta ya configurada
#    --host <ip|dns>   usa un servidor que ya existe (el caso «cuenta del owner»)
#
#  Lo que NO se decide aqui es cual es el de por defecto: no hay ninguno. Hay
#  que elegir uno en cada corrida, a proposito.
# ============================================================================
set -euo pipefail

# ─── Codigos de salida ──────────────────────────────────────────────────────
EX_USO=64        # argumentos mal
EX_ENTORNO=1     # falta una herramienta o una plantilla
EX_REMOTO=2      # el servidor contesto mal

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TPL_APP="$RAIZ/infra/env/app.env.example"
TPL_INST="$RAIZ/infra/env/instancia.env.example"
TPL_NGINX="$RAIZ/infra/nginx/instancia.conf.tpl"

HOST=""
DOMINIO=""
INSTANCIA=""
EMAIL_DUENO=""
CREAR_DROPLET=0
CONFIRMAR=0
EMITIR_CERT=0
BOOTSTRAP=0
# ADR 0048 · la moneda de la instancia. Solo la usa --bootstrap.
MONEDA="MXN"
MONEDA_DADA=0
# ADR 0049 · el idioma de los DOCUMENTOS de la instancia. Solo lo usa --bootstrap.
IDIOMA="es"
IDIOMA_DADO=0
# CAMPOS-PANTALLA · campos del alta de pantalla que esta instancia oculta.
CAMPOS_OCULTOS=""
# PALETA-01 · el color de la instancia. Vacia = el azul de SPACE OS.
PALETA=""
# D7 (ADR 0054) · la zona horaria. Solo la usa la corrida que aprovisiona.
ZONA_HORARIA="America/Mexico_City"
ZONA_DADA=0
# ADR 0054 · el panel de flota al que se reporta la instancia. Opcional: sin
# el, FLOTA_REPORTE_URL queda vacia (como hasta el 04/12) y se avisa al final.
PADRE_URL="${PADRE_URL:-}"
# Region y tamano solo se usan con --crear-droplet. Se dejan como variables de
# entorno y sin valor por defecto quemado: son decisiones de cuenta, no del
# script.
DO_REGION="${DO_REGION:-}"
DO_TAMANO="${DO_TAMANO:-}"
# Las claves SSH que se meten EN EL DROPLET al crearlo (ids o fingerprints,
# separados por coma). DigitalOcean NO anade solas las claves de la cuenta: un
# droplet nace unicamente con las que se le pasan aqui. Sin esto la maquina nace
# con contrasena de root por correo y el paso 2 --que es un `ssh`-- muere con el
# droplet ya creado y cobrandose. Se listan con `doctl compute ssh-key list`.
DO_SSH_KEYS="${DO_SSH_KEYS:-}"
# El correo de la cuenta de Let's Encrypt. En una maquina recien creada NO hay
# cuenta, y `certbot -n` no puede preguntarla: sin esto el certificado falla en la
# PRIMERA instancia de cada droplet, o sea en todas. De quien es ese correo es una
# DECISION --si es del owner, los avisos de caducidad le llegan a el y AS OOH no se
# entera; si es de AS OOH, se entera quien renueva-- asi que entra por entorno y el
# guion para si falta, en vez de inventarse uno.
CERTBOT_EMAIL="${CERTBOT_EMAIL:-}"
# 24.04 y no 22.04 desde el 2026-12-04 (H22 de la revision del manual): la
# 22.04 trae PostgreSQL 14, y una instancia nacida en 14 no recibe NINGUNA
# migracion desde la `20260918_entidad_tenant_compuesto.sql` (`@pg-min: 15`).
# El alta la paraba en el paso 2, con el droplet ya creado y cobrandose.
DO_IMAGEN="${DO_IMAGEN:-ubuntu-24-04-x64}"

# El registro de imagenes, por ENTORNO y no por argumento, por dos motivos
# distintos: el token no debe aparecer en `ps` ni en el historial, y el nombre
# del registro no se quema en un archivo versionado (regla de CLAUDE.md).
# Desde el 2026-09-01 el alta MIGRA con la imagen, asi que hacen falta ya aqui.
REGISTRY="${REGISTRY:-}"
REGISTRY_TOKEN="${REGISTRY_TOKEN:-}"
IMAGEN_NOMBRE="${IMAGEN_NOMBRE:-space-os}"
# `estable` por omision: una instancia de owner NUNCA sigue `beta` (invariante
# 13). CANAL=beta se usa para un ENSAYO en un droplet desechable, y eso es una
# desviacion consciente del runbook.
CANAL="${CANAL:-estable}"

# ─── El respaldo FUERA del droplet ──────────────────────────────────────────
#
# Por ENTORNO y no por argumento, por el mismo motivo que `REGISTRY_TOKEN`: un
# secreto en la linea de comandos es visible en `ps` mientras corre y queda en
# el historial de quien lanza el alta.
#
# >>> POR QUE EXISTE ESTE BLOQUE. Hasta el 2026-09-17 este guion NO escribia
# >>> ninguna de estas claves, y la plantilla las deja vacias. O sea que TODA
# >>> instancia nacia sin respaldo fuera de su propio droplet -- el unico sitio
# >>> del que no sirve de nada tener una copia. Se descubrio leyendo el log de
# >>> g500, la primera instancia con datos reales de cliente, que lo dice desde
# >>> que existe y que nadie leyo:
# >>>
# >>>   respaldo remoto NO CONFIGURADO: faltan SPACES_KEY/SPACES_SECRET. Esta
# >>>   instancia NO tiene respaldo fuera del droplet: si la maquina desaparece,
# >>>   el dump desaparece con ella.
# >>>
# >>> `respaldo.sh:124` solo sube si estan las tres (`SPACES_KEY`,
# >>> `SPACES_SECRET`, `SPACES_BUCKET`), y si no, LO REGISTRA Y SIGUE. Es lo
# >>> correcto para un update --un respaldo remoto fallido no debe tumbar una
# >>> actualizacion-- pero convierte la ausencia en algo que solo se ve leyendo
# >>> un log que, sin `LOGS_BUCKET`, tampoco sale del droplet. El circulo se
# >>> cierra aqui: si no estan, el alta se para.
SPACES_KEY="${SPACES_KEY:-}"
SPACES_SECRET="${SPACES_SECRET:-}"
# El bucket toma el mismo valor por omision que `respaldo.sh:94`, para que una
# instancia no acabe apuntando a un bucket distinto del que el propio script de
# respaldo usaria. Si divergen, el dump se sube a un sitio y se busca en otro.
SPACES_BUCKET="${SPACES_BUCKET:-space-os-respaldos}"

# ⚠️ LA REGION NO TIENE VALOR POR OMISION, y es a proposito. `respaldo.sh:95`
# trae `nyc3`, que es lo que este bloque copiaba hasta que se MIDIO contra la
# cuenta real el 2026-09-17:
#
#   https://space-os-respaldos.sfo3.digitaloceanspaces.com
#
# El bucket vive en `sfo3`. Una instancia con `nyc3` habria hablado con el
# endpoint equivocado y respondido `404 NoSuchBucket` -- que se lee como «el
# bucket no existe» y manda a crear uno que ya existe, en vez de a mirar la
# region. Un valor por omision que acierta en una cuenta y falla en otra es peor
# que no tener ninguno: convierte un error de configuracion en una caceria.
SPACES_REGION="${SPACES_REGION:-}"
# El de los logs es OTRO bucket a proposito (`instancia.env.example:143`): los
# respaldos llevan datos del cliente y los logs no, asi que no comparten
# permisos. Vacio = el log se queda en el droplet.
LOGS_BUCKET="${LOGS_BUCKET:-}"
# La unica forma de dar de alta una instancia SIN respaldo fuera de su droplet.
# No hay valor por defecto que lo permita: tiene que teclearlo una persona.
SIN_RESPALDO_REMOTO=0

uso() { sed -n '2,75p' "$0"; }

# Space Eyes dentro de la instancia (ADR 0045). Va en las DOS corridas: la del
# aprovisionamiento y la de --emitir-certificado. Desde el 11/11 los equipos
# entran por el MISMO dominio (`/eyes/`): ni el certificado ni el DNS llevan
# `eyes.<dominio>`. Hasta el 04/12 este comentario y el final del alta decian
# lo contrario, y el final mandaba al owner a crear un registro que sobra.
CON_EYES=0
SOLO_EYES=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --host)                HOST="${2:-}"; shift 2 ;;
    --dominio)             DOMINIO="${2:-}"; shift 2 ;;
    --instancia)           INSTANCIA="${2:-}"; shift 2 ;;
    --email)               EMAIL_DUENO="${2:-}"; shift 2 ;;
    --crear-droplet)       CREAR_DROPLET=1; shift ;;
    --confirmar)           CONFIRMAR=1; shift ;;
    --dry-run)             CONFIRMAR=0; shift ;;
    --emitir-certificado)  EMITIR_CERT=1; shift ;;
    --bootstrap)           BOOTSTRAP=1; shift ;;
    --moneda)              MONEDA="${2:-}"; MONEDA_DADA=1; shift 2 ;;
    --idioma)              IDIOMA="${2:-}"; IDIOMA_DADO=1; shift 2 ;;
    --idioma=*)            IDIOMA="${1#--idioma=}"; IDIOMA_DADO=1; shift ;;
    --ocultar-campos-pantalla)   CAMPOS_OCULTOS="${2:-}"; shift 2 ;;
    --ocultar-campos-pantalla=*) CAMPOS_OCULTOS="${1#--ocultar-campos-pantalla=}"; shift ;;
    --paleta)              PALETA="${2:-}"; shift 2 ;;
    --paleta=*)            PALETA="${1#--paleta=}"; shift ;;
    --zona-horaria)        ZONA_HORARIA="${2:-}"; ZONA_DADA=1; shift 2 ;;
    --zona-horaria=*)      ZONA_HORARIA="${1#--zona-horaria=}"; ZONA_DADA=1; shift ;;
    --sin-respaldo-remoto) SIN_RESPALDO_REMOTO=1; shift ;;
    --con-eyes)            CON_EYES=1; shift ;;
    --solo-eyes)           CON_EYES=1; SOLO_EYES=1; shift ;;
    -h|--ayuda|--help)     uso; exit 0 ;;
    *) echo "provision: argumento desconocido: $1" >&2; uso >&2; exit "$EX_USO" ;;
  esac
done

# ─── Validacion ─────────────────────────────────────────────────────────────
[[ -n "$DOMINIO" ]] || { echo "provision: falta --dominio" >&2; exit "$EX_USO"; }

# ADR 0048 · antes de tocar NADA: una moneda mal escrita no puede llegar a la
# puerta de un solo uso. Si llegara, la aplicacion la rechaza con 400 -- pero
# mejor que el operador lo lea aqui, sin ssh de por medio.
case "$MONEDA" in
  MXN|USD) ;;
  *) echo "provision: --moneda '$MONEDA' no vale: tiene que ser MXN o USD (en mayusculas)." >&2
     echo "           La moneda de una instancia no se puede cambiar despues (ADR 0048)." >&2
     exit "$EX_USO" ;;
esac
# Y solo con --bootstrap. Sin el, la bandera no haria nada: el operador
# creeria haber elegido dolares y la instancia naceria en el paso siguiente
# con lo que mande ESA corrida. Se para en vez de ignorarla.
if [[ "$MONEDA_DADA" -eq 1 && "$BOOTSTRAP" -eq 0 ]]; then
  echo "provision: --moneda solo vale junto con --bootstrap: es ahi donde se elige la moneda de la instancia." >&2
  echo "           Pasala en la corrida de --bootstrap (ADR 0048)." >&2
  exit "$EX_USO"
fi

# ADR 0049 · el idioma de los documentos, con las MISMAS dos puertas que la
# moneda: mal escrito se para aqui, sin ssh; y sin --bootstrap no se ignora.
# En minusculas exactas: `EN`, `es-MX` o `pt-BR` no se adivinan. `pt` es el
# portugues de Brasil (P3 del portugues, 05/11, `20261105_idioma_portugues.sql`).
case "$IDIOMA" in
  es|en|it|pt) ;;
  *) echo "provision: --idioma '$IDIOMA' no vale: tiene que ser es, en, it o pt (en minusculas)." >&2
     echo "           Es el idioma del contrato y de la constancia de firmas, y no se puede cambiar despues (ADR 0049)." >&2
     exit "$EX_USO" ;;
esac
if [[ "$IDIOMA_DADO" -eq 1 && "$BOOTSTRAP" -eq 0 ]]; then
  echo "provision: --idioma solo vale junto con --bootstrap: es ahi donde se elige el idioma de los documentos." >&2
  echo "           Pasalo en la corrida de --bootstrap (ADR 0049)." >&2
  exit "$EX_USO"
fi

# D7 (ADR 0054) · la puerta inversa de las dos de arriba: la zona se escribe en
# la corrida que APROVISIONA, y en --bootstrap o --emitir-certificado no haria
# nada. Se para en vez de ignorarla, por lo mismo que la moneda.
if [[ "$ZONA_DADA" -eq 1 && ( "$BOOTSTRAP" -eq 1 || "$EMITIR_CERT" -eq 1 ) ]]; then
  echo "provision: --zona-horaria solo vale en la corrida que aprovisiona (la de --instancia sin --bootstrap)." >&2
  echo "           Ahi se escribe en app.env y en el sistema (ADR 0054)." >&2
  exit "$EX_USO"
fi

# ADR 0054 · PADRE_URL, si viene, con la misma forma que exige instalar-hijo.sh:
# acaba dentro de `instancia.env`, que se sourcea como root cada noche.
if [[ -n "$PADRE_URL" ]] && ! [[ "$PADRE_URL" =~ ^https://[a-z0-9.-]+(:[0-9]+)?$ ]]; then
  echo "provision: PADRE_URL '$PADRE_URL' no parece 'https://dominio', sin barra final." >&2
  exit "$EX_USO"
fi

# Fail-closed, y el mismo patron que el guard del arnes de pruebas: lo que se
# evita no es la decision, es el DESCUIDO. Una instancia de cliente sin respaldo
# fuera de su droplet tiene que ser algo que alguien eligio y no algo que paso.
if [[ -z "$SPACES_KEY" || -z "$SPACES_SECRET" || -z "$SPACES_REGION" ]] && [[ "$SIN_RESPALDO_REMOTO" -eq 0 ]]; then
  echo "provision: faltan SPACES_KEY, SPACES_SECRET y/o SPACES_REGION." >&2
  echo "           Sin ellas la instancia NO tiene respaldo fuera de su droplet:" >&2
  echo "           si la maquina desaparece, los dumps desaparecen con ella." >&2
  echo "           Medido en g500 el 2026-09-17, que llevaba asi desde su alta." >&2
  echo "" >&2
  echo "           Van por ENTORNO, nunca por argumento (se verian en \`ps\`):" >&2
  echo "             export SPACES_KEY=...    SPACES_SECRET=..." >&2
  echo "             export SPACES_BUCKET=$SPACES_BUCKET" >&2
  echo "             export SPACES_REGION=... # la del BUCKET, no la del droplet." >&2
  echo "                                      # Se lee en su URL en el panel:" >&2
  echo "                                      # <bucket>.<REGION>.digitaloceanspaces.com" >&2
  echo "             export LOGS_BUCKET=...   # opcional: sin el, el log no sale del droplet" >&2
  echo "" >&2
  echo "           Si de verdad quieres una instancia sin respaldo remoto:" >&2
  echo "             --sin-respaldo-remoto" >&2
  exit "$EX_USO"
fi

if [[ "$CREAR_DROPLET" -eq 1 && -n "$HOST" ]]; then
  echo "provision: --crear-droplet y --host se excluyen. Elige uno." >&2
  exit "$EX_USO"
fi
if [[ "$CREAR_DROPLET" -eq 0 && -z "$HOST" ]]; then
  echo "provision: hace falta --host <ip|dns> o --crear-droplet." >&2
  echo "           No hay modo por defecto: en que cuenta nacen las instancias" >&2
  echo "           sigue sin decidirse (§8.3)." >&2
  exit "$EX_USO"
fi

# Sin registro no hay imagen, y sin imagen no hay migraciones ni aplicacion. Se
# comprueba AQUI y no al usarlo: fallar despues de crear el droplet y la base
# deja media instancia hecha.
#
# Pero SOLO en los modos que usan la imagen. `--emitir-certificado` y
# `--bootstrap` no la tocan, y exigirsela tenia un coste que no se veia: obligaba
# al operador a volcar los TRES tokens al entorno de su shell para emitir un
# certificado que no necesita ninguno. Medido el 2026-09-07: los dos ultimos
# pasos del runbook fallaban con un mensaje sobre el registro, que manda a mirar
# al sitio equivocado.
if [[ "$EMITIR_CERT" -eq 0 && "$BOOTSTRAP" -eq 0 ]]; then
  if [[ -z "$REGISTRY" ]]; then
    echo "provision: falta REGISTRY (p. ej. registry.digitalocean.com/<nombre>)." >&2
    echo "           Va por entorno, no por argumento: no se quema en el repo." >&2
    echo "           Plantilla: infra/env/ejecutor.env.example" >&2
    exit "$EX_USO"
  fi
  # El token solo hace falta para EJECUTAR. En simulacion se muestra el login sin
  # credencial, que es justo lo que hay que poder revisar sin tener secretos.
  if [[ "$CONFIRMAR" -eq 1 && -z "$REGISTRY_TOKEN" ]]; then
    echo "provision: falta REGISTRY_TOKEN (de SOLO LECTURA) para bajar la imagen." >&2
    exit "$EX_USO"
  fi
fi

# El dominio se valida de verdad: un dominio con un espacio o una barra acaba
# dentro de un `sed` y de un `server_name`, y el sintoma aparece mucho despues,
# cuando nginx no arranca.
if ! [[ "$DOMINIO" =~ ^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$ ]]; then
  echo "provision: --dominio '$DOMINIO' no parece un dominio." >&2
  exit "$EX_USO"
fi

# ─── Lo que crea la base de datos se SOURCEA, no se copia ───────────────────
# `base-instancia.sh` es la UNICA definicion de los dos roles de Postgres, de
# la base, del esquema y de las migraciones. La comparte con
# `instalar-hijo.sh`, que hace el mismo alta desde dentro de la maquina del
# cliente: escrita una vez, un arreglo de privilegios llega a los dos caminos o
# a ninguno. Mismo patron que `update.sh` con `respaldo.sh` (`update.sh:219`) y
# por el mismo motivo, dicho ahi: lo que se copia, deriva.
#
# Si no esta al lado, se PARA aqui y lo dice, antes de tocar el servidor:
# seguir a medias significaria crear los roles con lo que este guion se
# acuerde, que es exactamente lo que ese archivo existe para que nadie vuelva a
# hacer.
#
# Va DESPUES de leer los argumentos y de validarlos, y no antes, por dos
# motivos: `--ayuda` tiene que contestar aunque el paquete este incompleto (con
# el `source` arriba salia con EX_ENTORNO en vez de imprimir la ayuda), y lo que
# escribe el operador se revisa antes que los archivos que traemos nosotros.
# Mismo sitio que `update.sh:778`, que sourcea `respaldo.sh` despues de leer su
# configuracion.
#
# >>> Y una costura que conviene tener presente: `SPACE_OS_BASE_INSTANCIA_SH`
# >>> deja que el ENTORNO elija que archivo se sourcea, o sea que quien puede
# >>> poner una variable de entorno a este proceso puede ejecutar codigo suyo
# >>> dentro de el. Se acepta a proposito, con los ojos abiertos y por el mismo
# >>> motivo que su hermana `SPACE_OS_RESPALDO_SH` (`update.sh:778`): sin ella,
# >>> los mutantes del arnes no pueden correr una copia del guion y la barrida
# >>> entera se vuelve un falso verde. Quien corre esto ya es root en el
# >>> servidor del cliente por ssh, asi que no abre ninguna puerta que no
# >>> estuviera abierta -- pero si alguna vez este guion lo lanza un proceso
# >>> menos privilegiado, esta linea es lo primero que hay que quitar.
BASE_INSTANCIA_SH="${SPACE_OS_BASE_INSTANCIA_SH:-$(dirname "${BASH_SOURCE[0]}")/base-instancia.sh}"
if [[ ! -f "$BASE_INSTANCIA_SH" ]]; then
  echo "provision: falta $BASE_INSTANCIA_SH, que trae lo que crea la base de datos." >&2
  echo "           No se sigue sin el: los roles de Postgres se definen ahi una" >&2
  echo "           sola vez, y un rol con el privilegio equivocado no da error." >&2
  exit "$EX_ENTORNO"
fi
# shellcheck source=base-instancia.sh
. "$BASE_INSTANCIA_SH"

# ─── Y como se ESCRIBE esa configuracion, tambien ───────────────────────────
# Mismo patron y mismo motivo que el bloque de arriba, con un agravante: estas
# tres funciones existieron desde el 2026-09-11 **solo en `instalar-hijo.sh`**,
# asi que durante tres dias el camino administrado --el de los clientes que
# HAY, incluido g500-- escribio `instancia.env` con `sed` crudo. `update.sh` lo
# SOURCEA como root por cron cada noche (`update.sh:750`), asi que un valor con
# un espacio dentro no es un valor: es su segunda palabra EJECUTADA. Es la zona
# R7 de `vault/06-Operacion/zonas-de-riesgo.md`, y el 2026-09-14 un canario en
# el PATH del arnes demostro que no era teorico.
ENTORNO_GUION="provision"
ENTORNO_INSTANCIA_SH="${SPACE_OS_ENTORNO_INSTANCIA_SH:-$(dirname "${BASH_SOURCE[0]}")/entorno-instancia.sh}"
if [[ ! -f "$ENTORNO_INSTANCIA_SH" ]]; then
  echo "provision: falta $ENTORNO_INSTANCIA_SH, que trae como se escribe la" >&2
  echo "           configuracion de esta instancia. No se sigue sin el: un valor" >&2
  echo "           mal escrito en \`instancia.env\` se EJECUTA como root cada noche." >&2
  exit "$EX_ENTORNO"
fi
# shellcheck source=entorno-instancia.sh
. "$ENTORNO_INSTANCIA_SH"
# CAMPOS-PANTALLA · antes de tocar el servidor: un campo desconocido para aqui.
validar_campos_ocultos "$CAMPOS_OCULTOS"
# PALETA-01 · antes de tocar el servidor: un color ilegible para aqui.
validar_paleta "$PALETA"
# D7 · la FORMA de la zona, antes de tocar el servidor. Que EXISTA lo dice la
# maquina destino, en el paso «Zona horaria».
validar_zona_horaria "$ZONA_HORARIA"
if [[ "$CON_EYES" -eq 1 ]]; then
  EYES_ALTA_SH="$(dirname "${BASH_SOURCE[0]}")/eyes-alta.sh"
  [[ -f "$EYES_ALTA_SH" && -f "$RAIZ/infra/eyes/eyes.env.example" ]] || {
    echo "provision: --con-eyes pide infra/scripts/eyes-alta.sh e infra/eyes/." >&2
    exit "$EX_ENTORNO"; }
  # shellcheck source=eyes-alta.sh
  . "$EYES_ALTA_SH"
fi

# Todo lo que va a acabar dentro de uno de los dos archivos de entorno se
# revisa AQUI, antes de la primera palabra que viaja por ssh. `DOMINIO` ya paso
# su propio regex (`:157`) y los secretos se generan con `secreto()` (hex), asi
# que quedan estos cuatro: los tres que entran por el entorno del operador y el
# nombre de la instancia, que entra por argumento.
#
# `INSTANCIA` se comprueba solo si trae algo: los modos que no aprovisionan
# (`--emitir-certificado`, `--bootstrap`) no lo exigen, y exigirlo aqui les
# cambiaria el contrato. El modo A/B si lo exige, mas abajo (`:549`).
[[ -n "$INSTANCIA" ]]       && validar_valor_seguro "--instancia" "$INSTANCIA"
[[ -n "$REGISTRY" ]]        && validar_valor_seguro "REGISTRY" "$REGISTRY"
[[ -n "$REGISTRY_TOKEN" ]]  && validar_valor_seguro "REGISTRY_TOKEN" "$REGISTRY_TOKEN"
[[ -n "$CANAL" ]]           && validar_valor_seguro "CANAL" "$CANAL"
[[ -n "$PADRE_URL" ]]       && validar_valor_seguro "PADRE_URL" "$PADRE_URL"

# ─── El unico camino que toca el servidor ───────────────────────────────────
DRY_ETIQUETA="[SIMULACION]"
[[ "$CONFIRMAR" -eq 1 ]] && DRY_ETIQUETA=""

IMAGEN="$(imagen_instancia "$REGISTRY" "$IMAGEN_NOMBRE" "$CANAL")"

# Entra al registro DESDE EL SERVIDOR. El token viaja por la entrada estandar de
# ssh y nunca como argumento: en `ps` de la instancia solo se ve `docker login`.
# Misma disciplina que `release.yml:241-242`.
registro_login() {
  local host="${REGISTRY%%/*}"
  if [[ "$CONFIRMAR" -ne 1 ]]; then
    printf '%s ssh root@%s docker login %s (token por stdin)
'       "$DRY_ETIQUETA" "${HOST:-<pendiente>}" "$host"
    return 0
  fi
  printf '%s' "$REGISTRY_TOKEN"     | ssh -o StrictHostKeyChecking=accept-new "root@$HOST"         "TOK=\$(cat); printf '%s' \"\$TOK\" | docker login '$host' --username \"\$TOK\" --password-stdin" >/dev/null
}

paso() { printf '\n── %s\n' "$*"; }

# Ejecuta un comando EN EL SERVIDOR. Sin --confirmar, solo lo imprime.
#
# Todo pasa por aqui a proposito. La alternativa —un `if $DRY_RUN` en cada
# sitio— es donde se cuela el paso que si se ejecuta: basta olvidar uno.
# Espera a que la maquina nueva acepte ssh. `doctl ... --wait` espera a que el
# droplet este ACTIVE, y active NO quiere decir que sshd escuche: sigue
# arrancando. Medido el 2026-09-03 en el ensayo de F5.6:
#
#   -- Base del servidor (Docker, nginx, certbot, ufw)
#   ssh: connect to host 157.245.143.158 port 22: Connection refused
#
# `Connection refused` no es la llave --eso seria `Permission denied
# (publickey)`--: es que todavia no hay nadie escuchando. Y el alta se planta con
# el droplet YA creado y cobrandose.
#
# Con techo a proposito: un bucle sin limite deja el alta colgada sin decir nada,
# que es el defecto 18 con otra cara.
esperar_ssh() {
  local host="$1" intentos="${ESPERAS_SSH:-40}" i=1
  while [[ "$i" -le "$intentos" ]]; do
    if ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=5 -o BatchMode=yes            "root@$host" true 2>/dev/null; then
      echo "  ssh responde (intento $i)"
      return 0
    fi
    sleep 5
    i=$((i + 1))
  done
  echo "provision: $host no acepto ssh tras $((intentos * 5))s." >&2
  echo "           El droplet EXISTE y se esta cobrando. No repitas el alta con" >&2
  echo "           --crear-droplet: crearias un segundo. Sigue con --host $host" >&2
  echo "           o borralo a proposito con: doctl compute droplet delete <id>" >&2
  exit "$EX_REMOTO"
}

remoto() {
  if [[ "$CONFIRMAR" -eq 1 ]]; then
    ssh -o StrictHostKeyChecking=accept-new "root@$HOST" "$@"
  else
    printf '%s ssh root@%s %s\n' "$DRY_ETIQUETA" "${HOST:-<pendiente>}" "$*"
  fi
}

# Manda un archivo al servidor por la entrada estandar: NO por argv, porque
# argv es visible en `ps` para cualquier usuario de la maquina y estos archivos
# llevan la clave de la base y los tokens.
remoto_escribir() {
  local destino="$1" modo="${2:-600}"
  if [[ "$CONFIRMAR" -eq 1 ]]; then
    ssh -o StrictHostKeyChecking=accept-new "root@$HOST" \
      "install -m $modo /dev/null '$destino' && cat > '$destino'"
  else
    cat >/dev/null
    printf '%s escribir %s (modo %s) por stdin\n' "$DRY_ETIQUETA" "$destino" "$modo"
  fi
}

local_requiere() {
  command -v "$1" >/dev/null 2>&1 || { echo "provision: falta '$1' en esta maquina" >&2; exit "$EX_ENTORNO"; }
}

# ─── Secretos: hex y nada mas ───────────────────────────────────────────────
# Hexadecimal a proposito, y no una clave "fuerte" con simbolos. La cadena de
# conexion se percent-encodea mal con facilidad —cada cliente se rompe con un
# caracter distinto, medido el 19/08— y ademas `update.sh` hace `source` de
# `instancia.env` en bash. Con hex no hay nada que escapar en ningun eslabon, y
# 32 bytes de entropia sobran.
secreto() {
  if [[ "$CONFIRMAR" -eq 1 ]]; then
    openssl rand -hex 32
  else
    echo "__SECRETO_SIMULADO__"
  fi
}

# ============================================================================
#  MODO C · --emitir-certificado   (se corre CUANDO el owner ya apunto su DNS)
# ============================================================================
if [[ "$EMITIR_CERT" -eq 1 ]]; then
  [[ -n "$CERTBOT_EMAIL" ]] || {
    echo "provision: falta CERTBOT_EMAIL en el entorno." >&2
    echo "           Es la cuenta de Let's Encrypt que recibe los avisos de" >&2
    echo "           caducidad. Una maquina nueva no tiene cuenta y certbot -n" >&2
    echo "           no puede preguntarla." >&2
    exit "$EX_USO"
  }
  paso "Emitiendo certificado para $DOMINIO"

  # HTTP-01 por webroot y NO `--nginx`: el reto lo sirve el vhost de solo-HTTP
  # que ya quedo instalado, asi que nginx no se toca mientras tanto. Con
  # `--nginx`, certbot reescribe la configuracion por su cuenta y deja de
  # parecerse a la plantilla versionada.
  #
  # `--webroot` tampoco necesita parar nginx, que es lo que obliga
  # `--standalone` y lo que convierte una renovacion en una caida.
  # Un solo nombre aun con --con-eyes: los equipos entran por el MISMO dominio.
  NOMBRES_CERT="-d '$DOMINIO'"
  remoto "certbot certonly --webroot -w /var/www/html -n --agree-tos --no-eff-email \
    -m '$CERTBOT_EMAIL' $NOMBRES_CERT"

  paso "Instalando el vhost con TLS"
  # Hasta aqui el sitio era solo HTTP. Ahora si existe el certificado, asi que
  # se puede instalar la plantilla completa: nginx NO ARRANCA si apunta a un
  # `fullchain.pem` que no existe, y por eso este paso va despues y no antes.
  [[ -f "$TPL_NGINX" ]] || { echo "provision: falta $TPL_NGINX" >&2; exit "$EX_ENTORNO"; }
  sed "s/__DOMINIO__/$DOMINIO/g" "$TPL_NGINX" \
    | remoto_escribir "/etc/nginx/sites-available/$DOMINIO" 644
  remoto "ln -sfn '/etc/nginx/sites-available/$DOMINIO' '/etc/nginx/sites-enabled/$DOMINIO'"
  remoto "nginx -t && systemctl reload nginx"

  paso "Comprobacion"
  # Se COMPARA, no se imprime lo esperado y se sale 0. Hasta el 2026-09-07 esto
  # hacia `echo "Esperado: login 200"; exit 0`, y en el primer uso real dijo
  # `login 502` y `Finished with result: success` en la misma pantalla. Una
  # comprobacion que no compara no es una comprobacion: es una linea de log que
  # da permiso para seguir.
  if [[ "$CONFIRMAR" -ne 1 ]]; then
    printf '%s ssh root@%s curl https://%s/spaces-dooh/login/ (esperando 200)\n' \
      "$DRY_ETIQUETA" "${HOST:-<pendiente>}" "$DOMINIO"
    exit 0
  fi
  CODIGO_LOGIN="$(remoto "curl -s -o /dev/null -w '%{http_code}' 'https://$DOMINIO/spaces-dooh/login/'" || true)"
  echo "login $CODIGO_LOGIN"
  if [[ "$CODIGO_LOGIN" != "200" ]]; then
    echo "" >&2
    echo "provision: el certificado esta puesto y nginx sirve, pero la aplicacion" >&2
    echo "           NO responde (esperado 200, recibido '$CODIGO_LOGIN')." >&2
    echo "" >&2
    if [[ "$CODIGO_LOGIN" == "502" ]]; then
      echo "           Un 502 con el certificado bien casi siempre es lo mismo: el" >&2
      echo "           contenedor no esta levantado. El aprovisionamiento instala" >&2
      echo "           'update.sh' y su cron, y es el cron quien lo arranca --a las" >&2
      echo "           4:17. Para no esperar a la madrugada:" >&2
      echo "" >&2
      echo "             ssh root@$HOST /opt/space-os/update.sh" >&2
      echo "" >&2
      echo "           Y ojo con QUE clave usas: si la instancia la creo el panel," >&2
      echo "           solo entra la de 'altas'." >&2
    else
      echo "           Mira el log de la instancia antes de seguir con --bootstrap:" >&2
      echo "             ssh root@$HOST 'docker logs --tail 50 space-os'" >&2
    fi
    exit "$EX_REMOTO"
  fi
  exit 0
fi

# ============================================================================
#  MODO D · --bootstrap   (la primera organizacion y su Dueño)
# ============================================================================
if [[ "$BOOTSTRAP" -eq 1 ]]; then
  paso "Creando la primera organizacion de $DOMINIO"

  [[ -n "$INSTANCIA" ]] || { echo "provision: --bootstrap necesita --instancia <nombre de la organizacion>" >&2; exit "$EX_USO"; }
  # El correo del Dueño es un PARAMETRO y no un marcador de posicion, y desde
  # A3.1 importa MAS que antes: ya no hay clave que entregarle, asi que ese
  # correo ES su forma de entrar. Tiene que ser la cuenta de Google con la que
  # va a iniciar sesion. Un `CAMBIAME@...` crea una organizacion a la que no
  # puede entrar nadie, y la puerta del bootstrap se cierra sola detras.
  [[ -n "$EMAIL_DUENO" ]] || { echo "provision: --bootstrap necesita --email <correo del Dueño>" >&2; exit "$EX_USO"; }
  [[ "$EMAIL_DUENO" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]] || {
    echo "provision: --email '$EMAIL_DUENO' no parece un correo." >&2; exit "$EX_USO"; }

  # El token se lee del `app.env` del propio servidor y no se pide por
  # argumento: asi no acaba en el historial de la consola del operador.
  #
  # Un `ssh` caido NO es un token ausente, y hasta el 2026-09-07 se reportaba
  # como tal: el `|| true` se comia el fallo y el mensaje mandaba a buscar un
  # token que estaba perfectamente escrito. Se distinguen los dos casos.
  if [[ "$CONFIRMAR" -eq 1 ]]; then
    if ! TOKEN_ARRANQUE="$(remoto "sed -n 's/^BOOTSTRAP_TOKEN=//p' /etc/space-os/app.env")"; then
      echo "provision: no se pudo leer /etc/space-os/app.env en $HOST por ssh." >&2
      echo "           Esto NO dice nada del BOOTSTRAP_TOKEN: no se llego a mirar." >&2
      echo "" >&2
      echo "           Si el mensaje de arriba es 'Permission denied (publickey)':" >&2
      echo "           la instancia solo acepta las claves que se le inyectaron al" >&2
      echo "           crearla (DO_SSH_KEYS). Si la creo el panel, esa es la de" >&2
      echo "           'altas' y NO la de 'padre', asi que este guion hay que" >&2
      echo "           correrlo como 'altas':" >&2
      echo "" >&2
      echo "             systemd-run --uid=altas --gid=altas \\" >&2
      echo "               --property=EnvironmentFile=/etc/space-os/ejecutor.env \\" >&2
      echo "               --wait --pipe $0 <los mismos argumentos>" >&2
      exit "$EX_REMOTO"
    fi
    if [[ -z "$TOKEN_ARRANQUE" ]]; then
      echo "provision: la instancia no tiene BOOTSTRAP_TOKEN." >&2
      echo "           Se leyo el archivo y la clave no esta: o ya se arranco --y" >&2
      echo "           entonces la puerta esta cerrada sola-- o el" >&2
      echo "           aprovisionamiento no llego a escribirlo." >&2
      exit "$EX_REMOTO"
    fi
  else
    TOKEN_ARRANQUE="$(remoto "sed -n 's/^BOOTSTRAP_TOKEN=//p' /etc/space-os/app.env" || true)"
  fi

  # ─── A3.1 · aqui ya no se genera ninguna contrasena ──────────────────────
  # Hasta el 2026-09-07 esto hacia `CLAVE_DUENO="$(secreto)"` y la imprimia. Esa
  # clave era el motivo por el que el alta NO PODIA ser desatendida: habia que
  # estar delante para leerla y hacersela llegar al Dueño. Y mientras tanto se
  # quedaba en el historial de quien corriera el comando.
  #
  # Ahora el Dueño entra con Google (ADR 0028). No hay nada que entregar, asi
  # que no hay que estar delante. (Hasta el 04/12 aqui se hablaba de codigos de
  # recuperacion: el ADR 0053 los quito el 26/11 y este texto se quedo atras.)
  echo ""
  echo "  La organizacion no lleva contrasena: el Dueño entra con Google."
  echo "    dominio:  https://$DOMINIO/spaces-dooh/login/"
  echo "    correo:   $EMAIL_DUENO   <-- tiene que ser su cuenta de Google"
  echo "    moneda:   $MONEDA   <-- NO se podra cambiar despues (ADR 0048)"
  echo "    idioma de los documentos: $IDIOMA   <-- contrato y constancia; NO se podra cambiar (ADR 0049)"
  echo ""
  echo "  Entra con Google la primera vez. Despues puede fijar su propia"
  echo "  contrasena en Configuracion, y con ella tambien puede entrar"
  echo "  (ADR 0053); si la pierde, la recupera por correo cuando la instancia"
  echo "  tenga correo saliente."
  echo ""

  if [[ "$CONFIRMAR" -ne 1 ]]; then
    printf '%s ssh root@%s curl -X POST http://127.0.0.1:3000/spaces-dooh/api/bootstrap/ (esperando 201)\n' \
      "$DRY_ETIQUETA" "${HOST:-<pendiente>}"
    echo ""
    echo "  $DRY_ETIQUETA no se creo ninguna organizacion."
    exit 0
  fi

  # La llamada va DESDE EL PROPIO SERVIDOR, por loopback: el token de arranque
  # no tiene por que cruzar internet, y asi funciona aunque el DNS todavia no
  # haya propagado.
  #
  # Se CAPTURA el codigo y se compara. Hasta el 2026-09-07 esto imprimia
  # "Esperado: bootstrap 201" y salia 0 SIEMPRE, y era peor que la comprobacion
  # del certificado: con un 404 o un 500 --curl sale 0 igual-- el guion afirmaba
  # «La puerta ya se cerro sola: existe una organizacion» sin que existiera
  # ninguna. Que el intento del 07/09 muriera con salida 7 fue casualidad:
  # `set -euo pipefail` y curl saliendo 7 por no poder conectar.
  set +e
  CODIGO_BOOT="$(remoto "curl -s -o /dev/null -w '%{http_code}' \
    -X POST http://127.0.0.1:3000/spaces-dooh/api/bootstrap/ \
    -H 'Content-Type: application/json' \
    -H \"x-bootstrap-token: \$(sed -n 's/^BOOTSTRAP_TOKEN=//p' /etc/space-os/app.env)\" \
    --data-binary @-" <<JSON
{"organizacion":"$INSTANCIA","nombre":"Dueno","email":"$EMAIL_DUENO","moneda":"$MONEDA","idiomaDocumentos":"$IDIOMA"}
JSON
)"
  set -e

  echo "bootstrap $CODIGO_BOOT"
  if [[ "$CODIGO_BOOT" != "201" ]]; then
    echo "" >&2
    echo "provision: la organizacion NO se creo (esperado 201, recibido '$CODIGO_BOOT')." >&2
    echo "           NO HAY NINGUNA CUENTA: ese correo todavia no puede entrar." >&2
    echo "" >&2
    case "$CODIGO_BOOT" in
      000)
        echo "           Un '000' es que nadie contesto: la aplicacion no esta" >&2
        echo "           levantada. Arrancala y repite este mismo comando --la" >&2
        echo "           puerta sigue abierta porque no se creo nada:" >&2
        echo "" >&2
        echo "             ssh root@$HOST /opt/space-os/update.sh" >&2
        ;;
      404)
        echo "           Un 404 significa UNA de dos cosas, y la ruta devuelve lo" >&2
        echo "           mismo para las dos a proposito: o ya existe una" >&2
        echo "           organizacion --y entonces esto ya se hizo y no hay que" >&2
        echo "           repetirlo-- o el token de arranque no coincide." >&2
        ;;
      400)
        echo "           Un 400 con este guion al dia casi siempre es lo mismo:" >&2
        echo "           la instancia corre una version ANTERIOR al 2026-09-07 y" >&2
        echo "           todavia espera una contrasena en el cuerpo. Actualizala:" >&2
        echo "             ssh root@$HOST /opt/space-os/update.sh" >&2
        ;;
      503)
        echo "           Un 503 es que la instancia no tiene Google configurado, y" >&2
        echo "           el Dueño entra SOLO con Google: sin eso naceria una" >&2
        echo "           organizacion a la que no puede entrar nadie. Faltan" >&2
        echo "           GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en su .env, con" >&2
        echo "           GOOGLE_OAUTH distinto de 0, y la URI de retorno de este" >&2
        echo "           dominio registrada en la consola de Google." >&2
        ;;
      *)
        echo "           Mira el log de la aplicacion:" >&2
        echo "             ssh root@$HOST 'docker logs --tail 50 space-os'" >&2
        ;;
    esac
    exit "$EX_REMOTO"
  fi

  echo ""
  echo "  La puerta ya se cerro sola: existe una organizacion, asi que"
  echo "  /api/bootstrap responde 404 desde ahora, con token o sin el."

  # D6 (ADR 0054) · el primer respaldo diario, AHORA y no a las 3:41: es el
  # primer momento en que hay algo que respaldar. Si falla NO se deshace nada:
  # la organizacion ya existe y la puerta ya se cerro. Se dice y se sigue. Una
  # instancia dada de alta antes del 04/12 no tiene el guion, y cae aqui.
  echo ""
  echo "  Primer respaldo diario (fuera del droplet):"
  if remoto "/opt/space-os/respaldo-diario.sh"; then
    echo "  respaldo hecho; desde hoy corre cada dia a las 3:41."
  else
    echo "  AVISO: el primer respaldo diario NO salio. La organizacion SI esta creada." >&2
    echo "         Mira por que: ssh root@$HOST 'tail -40 /var/log/space-os/respaldo-diario.log'" >&2
  fi
  exit 0
fi

# ============================================================================
#  MODO A/B · aprovisionar
# ============================================================================
[[ -n "$INSTANCIA" ]] || { echo "provision: falta --instancia <nombre>" >&2; exit "$EX_USO"; }
# Se comprueba TODO lo que se va a enviar antes de tocar el servidor. Un
# archivo que falte a mitad deja la instancia con la base creada, el entorno
# escrito y el actualizador incompleto — el peor sitio para pararse, porque
# parece hecha.
for t in "$TPL_APP" "$TPL_INST" "$TPL_NGINX" \
         "$RAIZ/infra/scripts/update.sh" "$RAIZ/infra/scripts/respaldo.sh" \
         "$RAIZ/infra/scripts/respaldo-diario.sh" "$RAIZ/infra/scripts/conexion-pg.sh" \
         "$RAIZ/scripts/migrar.mjs"; do
  [[ -f "$t" ]] || { echo "provision: falta $t" >&2; exit "$EX_ENTORNO"; }
done
local_requiere sed
[[ "$CONFIRMAR" -eq 1 ]] && local_requiere ssh

if [[ "$CONFIRMAR" -eq 0 ]]; then
  echo ""
  echo "  ############################################################"
  echo "  #  SIMULACION. No se toca nada.                            #"
  echo "  #  Para ejecutarlo de verdad, repite con --confirmar.      #"
  echo "  ############################################################"
fi

# ─── 1 · El servidor ────────────────────────────────────────────────────────
if [[ "$CREAR_DROPLET" -eq 1 ]]; then
  paso "Creando el droplet"
  local_requiere doctl
  [[ -n "$DO_REGION" && -n "$DO_TAMANO" ]] || {
    echo "provision: con --crear-droplet hacen falta DO_REGION y DO_TAMANO en el entorno." >&2
    echo "           No tienen valor por defecto a proposito: son decisiones de cuenta." >&2
    exit "$EX_USO"
  }
  # Y la clave, que se comprueba AQUI y no despues: descubrirlo tras el `create`
  # deja una maquina existiendo y cobrandose a la que no se puede entrar.
  [[ -n "$DO_SSH_KEYS" ]] || {
    echo "provision: con --crear-droplet hace falta DO_SSH_KEYS en el entorno." >&2
    echo "           Son las claves que van DENTRO del droplet al crearlo:" >&2
    echo "           DigitalOcean no anade las de la cuenta por su cuenta, y el" >&2
    echo "           paso 2 entra por ssh. Listalas con: doctl compute ssh-key list" >&2
    exit "$EX_USO"
  }
  if [[ "$CONFIRMAR" -eq 1 ]]; then
    doctl compute droplet create "$INSTANCIA" \
      --region "$DO_REGION" --size "$DO_TAMANO" --image "$DO_IMAGEN" \
      --ssh-keys "$DO_SSH_KEYS" --wait
    HOST="$(doctl compute droplet get "$INSTANCIA" --format PublicIPv4 --no-header)"
    echo "  droplet creado: $HOST"
    esperar_ssh "$HOST"
  else
    echo "$DRY_ETIQUETA doctl compute droplet create $INSTANCIA --region $DO_REGION --size $DO_TAMANO --image $DO_IMAGEN --ssh-keys $DO_SSH_KEYS --wait"
    HOST="<ip-del-droplet-nuevo>"
  fi

  paso "Base del servidor (Docker, nginx, certbot, ufw)"
  remoto "bash -s" < "$RAIZ/infra/scripts/setup-droplet.sh"
fi
if [[ "$CON_EYES" -eq 1 ]]; then
  # El video de las camaras no pasa por nginx (infra/eyes/docker-compose.yml).
  remoto "for r in 8554/tcp 8189/udp 3478/tcp 3478/udp 49160:49200/udp; do ufw allow \$r; done"
fi

# ─── 1b · La zona horaria (D7, ADR 0054) ────────────────────────────────────
# En el SISTEMA, ademas de en `app.env` (paso 4): un droplet de DigitalOcean
# nace en UTC y los cron van a la hora del sistema, asi que «de madrugada» para
# un cliente en Mexico eran las 22:17 del dia anterior (H19). Y se reinicia
# cron porque lee la zona AL ARRANCAR: sin reiniciarlo, sigue en UTC hasta el
# siguiente reinicio de la maquina.
#
# Que la zona exista se pregunta a la maquina, no a la del operador: es la
# base de zonas de ESA la que va a usar `timedatectl`.
#
# Y solo si se pidio o si la maquina es nueva (H5, revision 04/12). Volver a
# correr el alta contra una maquina que YA es instancia, sin `--zona-horaria`,
# le ponia la de por omision en silencio, y con ella cambiaba la hora real del
# update y del respaldo. «Ya es instancia» = existe su `instancia.env`. En
# simulacion no se pregunta nada: se dice que se aplicaria.
paso "Zona horaria ($ZONA_HORARIA)"
APLICAR_ZONA=1
if [[ "$ZONA_DADA" -eq 0 && "$CONFIRMAR" -eq 1 ]] && remoto "test -f '/etc/space-os/instancia.env'"; then
  APLICAR_ZONA=0
  echo "  esta maquina ya es una instancia y no se pidio --zona-horaria: se deja la zona que tiene"
fi
if [[ "$APLICAR_ZONA" -eq 1 ]]; then
  if ! remoto "test -f '/usr/share/zoneinfo/$ZONA_HORARIA'"; then
    echo "provision: la maquina no conoce la zona '$ZONA_HORARIA' (no esta en /usr/share/zoneinfo)." >&2
    echo "           Se listan con: ssh root@$HOST timedatectl list-timezones" >&2
    exit "$EX_REMOTO"
  fi
  remoto "timedatectl set-timezone '$ZONA_HORARIA'"
  remoto "systemctl restart cron"
fi

# ─── 2 · Base de datos: DOS roles ───────────────────────────────────────────
paso "Base de datos"
CLAVE_APP="$(secreto)"
CLAVE_MIGRADOR="$(secreto)"
URL_MIGRADOR="$(url_migrador "$CLAVE_MIGRADOR")"

# El QUE y el POR QUE de estas tres sentencias —que el rol de la aplicacion es
# `nobypassrls` y el de migracion `bypassrls`, y por que cada uno— vive en
# `base-instancia.sh`, que es donde estan definidas. Aqui solo esta el COMO
# llegan a esta maquina: por `remoto()`, o sea por ssh.
#
# Las recetas salen SIN el `;` final a proposito, y aqui no se le pone: un
# `psql -c` no lo necesita. Quien manda el mismo SQL por la entrada estandar
# (`instalar-hijo.sh`) lo anade al enviarlo — el terminador es cosa del canal,
# no de la sentencia.
aplicar_sql_superusuario() {
  remoto "sudo -u postgres psql -v ON_ERROR_STOP=1 -c \"$1\""
}

# ─── El motor tiene que ser PostgreSQL 15 o superior. Se MIDE, no se supone ──
#
# Puesto el 2026-09-29, y lo paga g500: su cola de migraciones lleva PARADA
# desde el 23/09 porque corre 14.24 y `20260918_entidad_tenant_compuesto.sql`
# declara `-- @pg-min: 15`. El runner se niega a aplicar LA COLA ENTERA --a
# proposito, para no dejar la base a medio migrar-- asi que una instancia que
# nazca en 14 no puede recibir NINGUNA actualizacion futura. No es que le falte
# una funcion: es que se queda congelada en la version con la que nacio.
#
# Y nacia en 14 por omision: `Runbook_Padre_Droplet_Nuevo.md` decia
# `apt-get install -y postgresql` SIN fijar version sobre una imagen de Ubuntu
# 22.04, cuyo paquete por omision es PostgreSQL 14. El runbook ya no lo hace,
# pero un runbook es prosa y esto es una medicion: quien se salte el paso, o
# reutilice un droplet viejo, choca aqui y no tres semanas despues.
#
# Se comprueba ANTES de crear roles y base, que es lo unico util: descubrirlo
# despues significa haber creado media instancia que hay que deshacer a mano.
#
# `VERSION_MINIMA_PG` y el veredicto viven en `base-instancia.sh` desde el
# 2026-12-04 (ADR 0054): `instalar-hijo.sh` no lo comprobaba y moria en las
# migraciones con la maquina a medias. Aqui quedan los MENSAJES, que son de
# este guion.
#
# Y en seco NO se pregunta. Hasta el 04/12 la simulacion capturaba lo que
# `remoto()` imprime en seco --el texto `[SIMULACION] ssh ...`-- y lo trataba
# como la respuesta del motor: «no se pudo leer la version» y salida 2. O sea
# que `--dry-run`, que existe para revisar el alta entera sin tocar nada, se
# moria a la mitad y nunca ensenaba el resto (H4 de la revision del manual).
if [[ "$CONFIRMAR" -ne 1 ]]; then
  remoto "sudo -u postgres psql -Atc \"select current_setting('server_version_num')\""
  echo "$DRY_ETIQUETA se comprobaria: PostgreSQL ${VERSION_MINIMA_PG} o superior (si no, se para aqui sin crear nada)"
else
version_pg="$(remoto "sudo -u postgres psql -Atc \"select current_setting('server_version_num')\"" | tr -d '\r')"
case "$(veredicto_version_pg "$version_pg")" in
  ilegible)
  # Si la consulta no devolvio un numero, el problema NO es la version: es que no
  # se pudo preguntar --no hay Postgres, o `sudo -u postgres` fallo--. Decir
  # «corre PostgreSQL 0» mandaria a actualizar un motor que quiza ni existe.
  {
    echo "ERROR provision: no se pudo leer la version de PostgreSQL en la maquina."
    echo ""
    echo "  devolvio: '${version_pg}'"
    echo ""
    echo "Esto NO dice que la version sea vieja: dice que no se pudo preguntar."
    echo "Comprueba que PostgreSQL este instalado y arrancado antes de seguir:"
    echo "  systemctl status postgresql"
    echo "  sudo -u postgres psql -Atc 'select version()'"
    echo ""
    echo "NO se creo ni el rol ni la base."
  } >&2
  exit "$EX_REMOTO"
  ;;
  vieja)
  mayor_pg=$((version_pg / 10000))
  {
    echo "ERROR provision: esta maquina corre PostgreSQL ${mayor_pg} y hace falta ${VERSION_MINIMA_PG} o superior."
    echo ""
    echo "  hay:   PostgreSQL ${mayor_pg}  (server_version_num=${version_pg})"
    echo "  exige: PostgreSQL ${VERSION_MINIMA_PG}  (lo declara db/migrations/20260918_entidad_tenant_compuesto.sql)"
    echo ""
    echo "NO se creo ni el rol ni la base: la instancia no existe a medias."
    echo ""
    echo "Por que se para aqui en vez de dejarte seguir: con 14 la instancia se"
    echo "aprovisiona bien HOY y despues NO puede recibir ninguna actualizacion,"
    echo "porque el runner rechaza la cola completa en cuanto encuentra esa"
    echo "migracion. Es lo que le pasa a g500 desde el 2026-09-23."
    echo ""
    echo "Que hacer: instalar PostgreSQL ${VERSION_MINIMA_PG} o superior ANTES de"
    echo "aprovisionar. Ubuntu 24.04 trae 16 por omision, y es la imagen que usa"
    echo "--crear-droplet desde el 2026-12-04. En una 22.04 hay que fijar la"
    echo "version a proposito --el repositorio PGDG--. El paso 3 de"
    echo "docs/Runbook_Padre_Droplet_Nuevo.md lo explica."
  } >&2
  exit "$EX_REMOTO"
  ;;
esac
fi

aplicar_sql_superusuario "$(sql_crear_rol_app "$CLAVE_APP")"
aplicar_sql_superusuario "$(sql_crear_rol_migrador "$CLAVE_MIGRADOR")"
aplicar_sql_superusuario "$(sql_crear_base)"

# ─── 3 · Esquema y migraciones ──────────────────────────────────────────────
# La receta —el orden, el esquema base antes de las migraciones, y por que— vive
# en `base-instancia.sh`. Aqui solo esta el COMO: cada linea se manda por ssh.
#
# Antes esto hacia `cd /var/www/Spaces && node scripts/migrar.mjs`: un repo
# clonado y un Node que una instancia NO TIENE -- es el sentido de que exista la
# imagen. Ahora migra con la MISMA imagen que va a correr, que es tambien la que
# lleva las migraciones dentro. Mismo idioma que `update.sh:1334-1340`.
paso "Esquema y migraciones"
registro_login
remoto "docker pull '$IMAGEN'"
remoto "$(cmd_volcar_esquema "$IMAGEN")"
# `PGPASSWORD` va delante del comando y NO dentro de la receta: la clave viaja
# por el entorno del proceso remoto, no en el argv de `psql`.
remoto "PGPASSWORD='$CLAVE_MIGRADOR' $(cmd_aplicar_esquema)"
remoto "$(cmd_limpiar_esquema)"

remoto "$(cmd_migrar_instalacion_nueva "$IMAGEN" "$URL_MIGRADOR")"

# ─── 4 · Los dos archivos de entorno ────────────────────────────────────────
paso "Entorno"
TOKEN_ARRANQUE="$(secreto)"
TOKEN_FLOTA="$(secreto)"

remoto "mkdir -p /etc/space-os"

# `app.env`. Se parte de la plantilla versionada para que los COMENTARIOS
# viajen al servidor: quien abra este archivo dentro de seis meses necesita
# leer por que `COOKIE_DOMAIN` no esta, no solo que no esta.
#
# `CANAL` va tambien aqui, y esta linea es la deriva que este refactor cerro:
# hasta el 2026-09-11 este guion escribia `CANAL` solo en `instancia.env` y
# `instalar-hijo.sh` lo escribia en los dos. El que tenia razon es el
# instalador, y no es opinion: la aplicacion lo lee de SU entorno
# (`apps/web/app/api/version/route.ts:105-113`), que sale de `app.env` por
# `docker --env-file` (`update.sh:97,2017`), y la plantilla lo dice donde lo
# declara («repetido a proposito», `infra/env/app.env.example:149-156`). No se
# notaba porque la plantilla ya trae `estable` y este guion tambien usa
# `estable` por omision: la unica corrida en que divergian era un ensayo con
# CANAL=beta, donde `/api/version` habria dicho `estable` mientras el
# actualizador jalaba `beta`.
# >>> Y se escriben EN BASH, no con `sed`. El motivo entero esta en
# >>> `entorno-instancia.sh`; el resumen es que `sed -e "s#...#$VALOR#"` mete el
# >>> valor DENTRO del programa de sed --que es un argumento de linea de
# >>> comandos, visible en `ps` mientras corre-- y que un `&` o una barra
# >>> invertida en un token corrompen la sustitucion sin dar error. Las dos
# >>> funciones son DOS a proposito: `app.env` lo lee Docker y va sin comillas,
# >>> `instancia.env` lo sourcea bash y va entrecomillado. No se unen.
PARES_EYES=()
if [[ "$CON_EYES" -eq 1 ]]; then
  eyes_preparar_credenciales
  mapfile -t PARES_EYES < <(eyes_pares_app)
fi
reescribir_env_docker "$TPL_APP" \
  "${PARES_EYES[@]}" \
  "APP_URL=https://$DOMINIO" \
  "DATABASE_URL=$(url_app "$CLAVE_APP")" \
  "GOOGLE_REDIRECT_URI=https://$DOMINIO/spaces-dooh/api/auth/google/callback/" \
  "BOOTSTRAP_TOKEN=$TOKEN_ARRANQUE" \
  "FLOTA_TOKEN=$TOKEN_FLOTA" \
  "CANAL=$CANAL" \
  "PANTALLA_CAMPOS_OCULTOS=$CAMPOS_OCULTOS_APP" \
  "PALETA=$PALETA_APP" \
  "TZ=$ZONA_HORARIA" \
  | remoto_escribir /etc/space-os/app.env 600
if [[ "$CON_EYES" -eq 1 ]]; then
  eyes_env "$RAIZ/infra/eyes/eyes.env.example" "$INSTANCIA" "$DOMINIO" "$HOST" \
    | remoto_escribir /etc/space-os/eyes.env 600
fi

# `instancia.env`. Desde el 2026-09-01 `REGISTRY`, `REGISTRY_TOKEN` y `CANAL`
# se escriben de verdad: la decision del registro se tomo el 31/08 y sin
# credencial una instancia no puede bajar la imagen de un registro privado.
#
# Las cinco de respaldo entran desde el 2026-09-17. Antes NO se escribian y la
# plantilla las deja vacias, asi que toda instancia nacia sin copia fuera de su
# droplet. Van aqui y no en `app.env` porque quien las lee es `respaldo.sh`, que
# sourcea este archivo -- la aplicacion no las necesita ni debe verlas.
# FLOTA_REPORTE_URL solo si vino PADRE_URL (ADR 0054). Sin ella se deja la
# linea de la plantilla como esta, vacia: inventarse un panel seria peor que no
# reportar, y el final del alta lo dice.
PARES_FLOTA=()
[[ -n "$PADRE_URL" ]] && PARES_FLOTA=("FLOTA_REPORTE_URL=$PADRE_URL/flota/reporte")
reescribir_env_sourceado "$TPL_INST" \
  "${PARES_FLOTA[@]}" \
  "INSTANCIA=$INSTANCIA" \
  "DATABASE_URL=$URL_MIGRADOR" \
  "REGISTRY=$REGISTRY" \
  "REGISTRY_TOKEN=$REGISTRY_TOKEN" \
  "CANAL=$CANAL" \
  "SPACES_KEY=$SPACES_KEY" \
  "SPACES_SECRET=$SPACES_SECRET" \
  "SPACES_BUCKET=$SPACES_BUCKET" \
  "SPACES_REGION=$SPACES_REGION" \
  "LOGS_BUCKET=$LOGS_BUCKET" \
  | remoto_escribir /etc/space-os/instancia.env 600

# ─── 5 · nginx, TODAVIA SIN certificado ─────────────────────────────────────
paso "nginx (solo HTTP por ahora)"
# El vhost completo apunta a `/etc/letsencrypt/live/$DOMINIO/fullchain.pem`, y
# nginx NO ARRANCA si ese archivo no existe. Como el certificado no se puede
# emitir hasta que el owner apunte su DNS, aqui se instala un vhost minimo de
# solo HTTP que sirve el reto de ACME. El completo entra con
# `--emitir-certificado`.
remoto "mkdir -p /var/www/html/.well-known/acme-challenge"
remoto_escribir "/etc/nginx/sites-available/$DOMINIO" 644 <<NGINX
# Provisional: solo sirve el reto de ACME hasta que exista el certificado.
# Lo sustituye instancia.conf.tpl al correr --emitir-certificado.
server {
  listen 80;
  listen [::]:80;
  server_name $DOMINIO;
  location /.well-known/acme-challenge/ { root /var/www/html; }
  location / { return 503 "instancia en aprovisionamiento\n"; }
}
NGINX
remoto "ln -sfn '/etc/nginx/sites-available/$DOMINIO' '/etc/nginx/sites-enabled/$DOMINIO'"
remoto "nginx -t && systemctl reload nginx"

# ─── 6 · El actualizador y su cron ──────────────────────────────────────────
paso "Actualizador"
remoto "mkdir -p /opt/space-os /var/log/space-os"
remoto_escribir /opt/space-os/update.sh 750 < "$RAIZ/infra/scripts/update.sh"
if [[ "$CON_EYES" -eq 1 ]]; then
  remoto "mkdir -p /opt/space-os/eyes /etc/nginx/snippets"
  while IFS=$'\t' read -r origen destino modo; do
    remoto_escribir "$destino" "$modo" < "$origen"
  done < <(eyes_archivos "$RAIZ")
  eyes_cron | remoto_escribir /etc/cron.d/space-os-eyes 644
fi
# `respaldo.sh` NO es opcional, y olvidarlo no da un aviso: da una instancia
# rota en silencio. `update.sh:589-592` lo busca AL LADO SUYO y **aborta con
# EX_CONFIG si no esta** —«sin el, la instancia se actualizaria sin respaldo
# fuera del droplet y llenando el disco»—, asi que una instancia recien
# aprovisionada fallaria en CADA corrida del cron, de madrugada y sin que nadie
# mire. Se detecto al escribir el ADR 0022, no al probar el script.
remoto_escribir /opt/space-os/respaldo.sh 750 < "$RAIZ/infra/scripts/respaldo.sh"
remoto_escribir /opt/space-os/migrar.mjs 640 < "$RAIZ/scripts/migrar.mjs"
# D6 (ADR 0054) · el respaldo DIARIO. `respaldo-diario.sh` sourcea
# `conexion-pg.sh` y `respaldo.sh` de su misma carpeta, por eso van los tres
# juntos. El cron lo escribe `cron_respaldo_diario` (entorno-instancia.sh), la
# misma funcion que usa instalar-hijo.sh: la linea no se copia a mano.
remoto_escribir /opt/space-os/respaldo-diario.sh 750 < "$RAIZ/infra/scripts/respaldo-diario.sh"
remoto_escribir /opt/space-os/conexion-pg.sh 750 < "$RAIZ/infra/scripts/conexion-pg.sh"
cron_respaldo_diario | remoto_escribir /etc/cron.d/space-os-respaldo 644
remoto_escribir /etc/cron.d/space-os-update 644 <<'CRON'
# La instancia se actualiza SOLA. El padre no entra por ssh a desplegar.
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
# ADR 0037 (tarea 6): comprobar corre cada 15 min y solo actualiza si hay una
# aprobacion cuyo digest cuadra con lo disponible; si no hay nada que hacer,
# sale con 0 ("esperar no es un error"). El "|| [ $? -eq 75 ]" normaliza a 0 el
# caso del candado de update.sh (flock, "ya habia otro update en marcha", que
# tambien es un 0 en espiritu): sin el, la corrida de las 4:17 le pisa el paso
# al --comprobar de al lado y el estado de salida de un cuarto de hora
# perfectamente sano quedaria como fallo. Un fallo real (1-7) sigue saliendo
# tal cual.
#
# DE DONDE NO SALE EL AVISO, y conviene decirlo aqui porque cuesta un
# diagnostico entero: NO SALE POR CORREO. Cron manda correo por la SALIDA, no
# por el codigo de salida, y las dos lineas de abajo redirigen stdout Y stderr
# a cron.log con ">> ... 2>&1"; ademas este archivo no define MAILTO. Sin
# salida no hay correo, para ningun codigo. El canal que SI existe y SI
# funciona es `reportar_a_flota` con FLOTA_CODIGO (`update.sh:780-798`), que
# corre en CADA `salir()` y llega al panel del padre: el aviso llega, pero se
# mira en el panel de flota. El dueno acepto el coste de estas salidas con
# error describiendolo como "hasta 96 correos al dia"; la via real es otra, y
# queda escrito para que esa decision se pueda revisar sabiendo la verdad.
*/15 * * * * root /opt/space-os/update.sh --comprobar >> /var/log/space-os/cron.log 2>&1 || [ $? -eq 75 ]
17 4 * * * root /opt/space-os/update.sh >> /var/log/space-os/cron.log 2>&1
CRON

# ─── 6b · Levantar la aplicacion, sin esperar al cron ───────────────────────
# El cron de arriba arranca el contenedor a las 4:17. Hasta el 2026-09-07 eso era
# lo UNICO que lo arrancaba, asi que una instancia recien aprovisionada quedaba
# muerta hasta la madrugada siguiente. En el primer alta real eso costo una
# confusion entera: `login` daba 502 y el `--bootstrap` daba `000`, y ninguno de
# los dos decia que simplemente no habia nada levantado.
#
# Y no habia razon tecnica para esperar: `update.sh` comprueba la salud contra
# `http://127.0.0.1:3000` (`update.sh:760`), asi que NO necesita ni el DNS ni el
# certificado. Se arranca aqui, que es lo que se hizo a mano y funciono.
#
# Si falla NO se aborta: la maquina ya existe y esta aprovisionada, y el estado
# resultante es exactamente el de antes de este cambio. Se dice en voz alta y se
# sigue -- abortar aqui convertiria una instancia buena en un alta fallida.
#
# Y «ya sirve» se PREGUNTA, no se deduce (H1, 04/12). Que `update.sh` salga 0
# no dice que haya una aplicacion contestando: con la instancia en modo
# `aprobacion` y sin nada instalado, «esperar no es un error» y salia 0 sin
# arrancar nada -- y este guion afirmaba que ya servia. Ese caso lo arregla el
# ADR 0054 en el propio update.sh, pero la frase se queda condicionada a la
# respuesta de la aplicacion: es la unica que puede afirmarla.
paso "Levantando la aplicacion"
if [[ "$CONFIRMAR" -ne 1 ]]; then
  remoto "/opt/space-os/update.sh"
  remoto "curl -s -o /dev/null --max-time 10 -w '%{http_code}' http://127.0.0.1:3000/spaces-dooh/api/version/"
  echo "  $DRY_ETIQUETA se diria que la instancia sirve SOLO si /api/version/ contestara 200"
elif remoto "/opt/space-os/update.sh"; then
  CODIGO_VERSION="$(remoto "curl -s -o /dev/null --max-time 10 -w '%{http_code}' http://127.0.0.1:3000/spaces-dooh/api/version/" || true)"
  if [[ "$CODIGO_VERSION" == "200" ]]; then
    echo "  la instancia ya sirve: no hay que esperar al cron de las 4:17"
  else
    echo "" >&2
    echo "  AVISO: update.sh termino, pero la aplicacion NO contesta (/api/version/ dio '$CODIGO_VERSION')." >&2
    echo "         El aprovisionamiento SI termino. Mira que paso antes del --bootstrap:" >&2
    echo "           ssh root@$HOST 'tail -40 /var/log/space-os/update-publicable.log'" >&2
    echo "           ssh root@$HOST 'docker ps -a; docker logs --tail 50 space-os'" >&2
  fi
  if [[ "$CON_EYES" -eq 1 ]]; then
    remoto "/opt/space-os/update-eyes.sh" \
      && echo "  Space Eyes levantado (los equipos entran por $DOMINIO cuando haya certificado)" \
      || echo "  AVISO: Space Eyes no levanto; el cron lo reintenta. ssh root@$HOST 'tail -40 /var/log/space-os/eyes.log'" >&2
  fi
else
  echo "" >&2
  echo "  AVISO: el aprovisionamiento SI termino y la maquina esta lista, pero la" >&2
  echo "         aplicacion no quedo levantada. El cron lo reintentara a las 4:17." >&2
  echo "         Para no esperar, mira que paso:" >&2
  echo "           ssh root@$HOST 'tail -40 /var/log/space-os/update-publicable.log'" >&2
fi

# ─── 7 · Alto. El DNS lo pone el owner ──────────────────────────────────────
cat <<FIN

╔══════════════════════════════════════════════════════════════════════╗
║  APROVISIONAMIENTO HECHO — Y AQUI SE PARA A PROPOSITO                ║
╚══════════════════════════════════════════════════════════════════════╝

  Lo que falta NO lo hacemos nosotros. Se le pide al owner:

      Apunta  $DOMINIO  a  ${HOST}
      con un registro A en TU propio DNS.$( [[ "$CON_EYES" -eq 1 ]] && printf '\n      (Space Eyes va por ese MISMO dominio: no hace falta otro registro.)')

  La zona del owner es suya y AS OOH no entra en ella. No es una
  formalidad: es la parte de «soberana» que se puede comprobar.

  Cuando el owner confirme que ya apunta, y SOLO entonces:

      $0 --host ${HOST} --dominio $DOMINIO --emitir-certificado$( [[ "$CON_EYES" -eq 1 ]] && printf ' --con-eyes') --confirmar
      $0 --host ${HOST} --dominio $DOMINIO --instancia $INSTANCIA \
         --email <correo-del-dueno> --bootstrap --confirmar

  Antes de que el DNS resuelva, el certificado FALLA — y Let's Encrypt
  solo permite cinco intentos por hora. Comprueba primero:

      dig +short $DOMINIO      # tiene que devolver ${HOST}

FIN
if [[ -z "$PADRE_URL" ]]; then
  cat <<FIN
  Panel de flota: FLOTA_REPORTE_URL quedo VACIA porque no vino PADRE_URL,
  asi que esta instancia no se reporta sola. Para inscribirla, en el droplet:

      editar /etc/space-os/instancia.env  ->  FLOTA_REPORTE_URL="https://<padre>/flota/reporte"

  o repetir el alta con PADRE_URL=https://<padre> en el entorno (ADR 0054).

FIN
fi
