#!/usr/bin/env bash
# ============================================================================
#  pruebas-instalar-hijo.sh — el arnes de `instalar-hijo.sh` (tarea 11).
# ----------------------------------------------------------------------------
#  POR QUE EXISTE:
#
#  `instalar-hijo.sh` (600+ lineas, corre COMO ROOT en la maquina de un
#  cliente) no tenia NINGUN arnes automatizado. La tarea 8 que lo creo solo
#  dejo un `--dry-run` para correr a mano (su propio brief lo dice: "es lo
#  unico que se puede probar aqui"). Y por eso el defecto de la tarea 11 --dos
#  archivos de configuracion con el mismo parser, uno de los dos roto-- se
#  escapo: nadie miraba el CONTENIDO de lo que el instalador escribe.
#
#  NACE PEQUENO A PROPOSITO: solo cubre lo que la tarea 11 necesita --el
#  contenido de `app.env` e `instancia.env`--, no la suite entera. Que crezca
#  para cubrir el resto del guion es trabajo de otra tarea, no de esta.
#
#  NO sale a la red (dobla `curl`), NO toca el sistema real (todo corre en
#  `--dry-run`, nunca con `--confirmar`, asi que `escribir()` nunca instala
#  nada de verdad) y NO usa una llave de licencia real: fabrica su propio par
#  de llaves y firma su propia licencia de prueba en un directorio temporal,
#  igual que ya hace `pruebas-update.sh` con `update.sh` (misma tecnica,
#  mismo motivo: `update.sh:853` tambien deja `LICENCIA_PUB` como variable de
#  entorno, y `instalar-hijo.sh` ahora tiene su propia costura equivalente,
#  `SPACE_OS_LICENCIA_PUB`).
#
#  Uso:
#    bash infra/scripts/pruebas-instalar-hijo.sh [--mutantes]
# ============================================================================
set -uo pipefail

# Mismo motivo que en `pruebas-provision.sh`: un doble de `curl` que drena su
# entrada no necesita nada de la nuestra, pero cerrar stdin evita que este
# arnes se cuelgue si alguna vez hereda una tuberia que nadie va a cerrar.
exec </dev/null

RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
GUION="${GUION_INSTALAR:-$RAIZ/infra/scripts/instalar-hijo.sh}"

ESCENARIOS=0
COMPROBACIONES=0
FALLOS=0
ESCENARIO_ACTUAL=''

escenario() {
  ESCENARIO_ACTUAL="$1"
  ESCENARIOS=$((ESCENARIOS + 1))
  printf '\n── %s\n' "$1"
}
bien() { COMPROBACIONES=$((COMPROBACIONES + 1)); }
mal() {
  COMPROBACIONES=$((COMPROBACIONES + 1))
  FALLOS=$((FALLOS + 1))
  printf '   FALLO [%s]: %s\n' "$ESCENARIO_ACTUAL" "$1" >&2
}

# ─── El doble de curl ───────────────────────────────────────────────────────
#  `comprobar_dns()`, dentro de `instalar-hijo.sh`, empieza preguntandole al
#  metadata service de DigitalOcean (169.254.169.254) la IP publica de esta
#  maquina. Aqui esa direccion no contesta -- pero CUANTO tarda en fallar (y
#  si `getent` existe para seguir con la comprobacion de DNS) depende de la
#  maquina donde corra esto. Doblar `curl` deja las dos cosas deterministas:
#  vacio e inmediato, sea cual sea el sistema. Con la IP vacia,
#  `comprobar_dns()` se sale con un aviso y nunca llega a `getent`.
montar_dobles() {
  mkdir -p "$BIN"
  cat >"$BIN/curl" <<'FIN'
#!/usr/bin/env bash
exit 0
FIN
  chmod +x "$BIN/curl"
}

# Fabrica una licencia FIRMADA para este escenario, con su propio par de
# llaves -- mismo patron que `usar_licencia()` en `pruebas-update.sh`.
# `verificar_licencia()` en `instalar-hijo.sh` solo lee "instancia" y
# "dominio" del JSON (no vence/gracia, eso es cosa de `update.sh`), asi que
# esos dos campos son los unicos que hacen falta que coincidan con lo que se
# le pasa al instalador.
fabricar_licencia() {
  local instancia="$1" dominio="$2"
  openssl genpkey -algorithm ed25519 -out "$RAIZ_TMP/k.pem" 2>/dev/null
  openssl pkey -in "$RAIZ_TMP/k.pem" -pubout -out "$RAIZ_TMP/k.pub" 2>/dev/null
  cat >"$LICDIR/licencia.json" <<FIN
{
  "instancia": "$instancia",
  "dominio": "$dominio",
  "emitida": "2026-01-01",
  "vence": "2099-01-01",
  "aviso_dias": 30,
  "gracia_dias": 15
}
FIN
  openssl pkeyutl -sign -inkey "$RAIZ_TMP/k.pem" -rawin \
    -in "$LICDIR/licencia.json" -out "$LICDIR/licencia.firma" 2>/dev/null
  export SPACE_OS_LICENCIA_PUB="$RAIZ_TMP/k.pub"
}

preparar() {
  RAIZ_TMP="$(mktemp -d)"
  BIN="$RAIZ_TMP/bin"
  CAPTURA="$RAIZ_TMP/capturado"
  LICDIR="$RAIZ_TMP/licencia"
  SALIDA="$RAIZ_TMP/salida"
  mkdir -p "$BIN" "$CAPTURA" "$LICDIR"
  montar_dobles
  RUTA_ANTES="$PATH"
  PATH="$BIN:$PATH"
  export SPACE_OS_CAPTURA_DIR="$CAPTURA"
  unset SPACE_OS_LICENCIA_PUB
}

limpiar() {
  PATH="$RUTA_ANTES"
  rm -rf "$RAIZ_TMP"
  unset SPACE_OS_CAPTURA_DIR SPACE_OS_LICENCIA_PUB
}

# Corre el guion y guarda codigo y salida. Mismo patron y misma advertencia
# que `pruebas-provision.sh:235`: el entorno va por `env`, NUNCA por un
# subshell `( ... )`, o los contadores de aciertos y fallos se quedan
# atrapados ahi y el arnes miente con un 0 de salida.
correr() {
  local -a pre=()
  while [ "$#" -gt 0 ] && [ "$1" != '--' ]; do
    pre+=("$1")
    shift
  done
  shift 2>/dev/null || true
  CODIGO=0
  env "${pre[@]}" "$GUION" "$@" >"$SALIDA" 2>&1 || CODIGO=$?
}

# ─── Predicados ─────────────────────────────────────────────────────────────
codigo_es() { if [ "$CODIGO" = "$1" ]; then bien; else mal "codigo esperado $1, real $CODIGO ($(tail -3 "$SALIDA" | tr '\n' ' '))"; fi; }

# Sobre el CONTENIDO de lo que `instalar-hijo.sh` escribiria -- capturado por
# la costura de `escribir()` en vez de tirarse a `/dev/null`. Mismo trio de
# ayudantes que `pruebas-provision.sh` (`ruta_escrita`, `escrito_dice`,
# `escrito_calla`, `escrito_casa`), apuntando al directorio de captura de
# ESTE arnes.
ruta_escrita() { printf '%s/%s' "$CAPTURA" "$(printf '%s' "$1" | tr -c 'A-Za-z0-9._-' '_')"; }

escrito_dice() {
  local f; f="$(ruta_escrita "$1")"
  if [ ! -f "$f" ]; then mal "no se escribio $1"
  elif grep -qF -- "$2" "$f"; then bien
  else mal "$1 no lleva: $2"; fi
}

escrito_casa() {
  local f; f="$(ruta_escrita "$1")"
  if [ ! -f "$f" ]; then mal "no se escribio $1"
  elif grep -qE -- "$2" "$f"; then bien
  else mal "en $1, ninguna linea casa con: $2"; fi
}

# Con QUE MODO se instalaria un archivo. En `--dry-run` no se instala nada,
# pero la linea que `escribir()` imprime lleva el modo dentro -- y el modo es
# justo lo que aqui se afirma. Existe por el defecto F2 de la revision final:
# la licencia se instalaba 600 de root, el contenedor corre como `node`, y con
# eso la banda de aviso de vencimiento NO SE PINTABA NUNCA en ninguna instancia
# de droplet propio. No lo veia nada: ni un gate, ni un log, ni una prueba.
modo_escrito() {
  if grep -qF -- "escribir $1 (modo $2)" "$SALIDA"; then bien
  else mal "$1 no se escribe en modo $2 (linea real: $(grep -F -- "escribir $1 (" "$SALIDA" | head -n1 || true))"; fi
}

# Por AUSENCIA, y por eso comprueba PRIMERO que el archivo exista: una
# comprobacion de que algo NO aparece en un archivo que nadie escribio pasa
# sola, y pasaria justo el dia en que el instalador dejara de escribirlo.
escrito_calla() {
  local f; f="$(ruta_escrita "$1")"
  if [ ! -f "$f" ]; then mal "no se escribio $1: la comprobacion por ausencia habria pasado sola"
  elif grep -qF -- "$2" "$f"; then mal "$1 NO deberia llevar: $2"
  else bien; fi
}

# Los dos archivos los lee `update.sh` por caminos DISTINTOS, y eso es a
# proposito de este arnes replicarlo y no allanarlo:
#   - `app.env` lo lee CRUDO, con `grep`+`cut` (`url_de_env_app()`). Si el
#     valor trae una comilla pegada al frente -- el propio defecto de esta
#     tarea -- esa comilla llega intacta.
#   - `instancia.env` lo SOURCEA (`. "$CONF"`), y sourcear quita UN par de
#     comillas que envuelvan el valor entero. `valor_sourceado()` simula
#     justo eso -- no un parser de bash completo, no hace falta: los valores
#     que este instalador escribe no llevan nada mas que bash interprete
#     distinto, porque `validar_valor_seguro()` ya lo garantizo antes.
valor_sourceado() {
  local v="$1"
  if [[ "$v" == \"*\" ]]; then v="${v#\"}"; v="${v%\"}"; fi
  printf '%s' "$v"
}

# El "destino" -- host:puerto/base, SIN credenciales -- es justo lo que
# `destino_de_url()` calcula en `update.sh` para decidir si los dos archivos
# hablan de la MISMA base (`update.sh:1440-1443`). Aqui basta con partir por
# el PRIMER `@` (las claves son hex: nunca llevan uno) DESPUES de comprobar
# que el valor empieza por un esquema valido -- que es precisamente lo que
# `partir_url()` en `update.sh` tambien exige antes de intentar nada. Una
# comilla pegada al frente ROMPE esa comprobacion (no empieza por una letra),
# y ese "no parseable" es la mitad del mecanismo real detras del `EX_CONFIG`:
# un lado da un destino de verdad y el otro una cadena fija, y no coinciden
# nunca.
destino_de() {
  local v="$1"
  case "$v" in
    [a-zA-Z]*://*@*) printf '%s' "${v#*@}" ;;
    *) printf '%s' '(url no parseable)' ;;
  esac
}

IP=203.0.113.10          # RFC 5737 — direccion de documentacion, no existe
DOM=prueba.ejemplo.com   # dominio de prueba, no existe
CORREO_DUENO=duena@ejemplo.com
# Las credenciales de Google que el instalador exige desde el 04/12 (D4): las
# creamos nosotros y entran por ENTORNO. Valores falsos con una marca: un
# escenario afirma que el secreto NO sale por pantalla.
GOOGLE_ENV=(GOOGLE_CLIENT_ID=cliente-falso.apps.googleusercontent.com GOOGLE_CLIENT_SECRET=SECRETO-GOOGLE-MARCA)
# Lo minimo para llegar al final de la simulacion, para los escenarios nuevos.
BASE_ENV=(REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid FLOTA_TOKEN=t0ken-de-flota "${GOOGLE_ENV[@]}")

salida_dice()  { if grep -qF -- "$1" "$SALIDA"; then bien; else mal "la salida no dice: $1 ($(tail -2 "$SALIDA" | tr '\n' ' '))"; fi; }
salida_calla() { if grep -qF -- "$1" "$SALIDA"; then mal "la salida NO deberia decir: $1"; else bien; fi; }
nada_escrito() { if [ -z "$(ls -A "$CAPTURA" 2>/dev/null)" ]; then bien; else mal "se llego a escribir algo antes de parar: $(ls "$CAPTURA" | tr '\n' ' ')"; fi; }
# La linea A aparece en la salida ANTES que la B.
antes_en_salida() {
  local a b
  a="$(grep -nF -- "$1" "$SALIDA" | head -n1 | cut -d: -f1)"
  b="$(grep -nF -- "$2" "$SALIDA" | head -n1 | cut -d: -f1)"
  if [ -n "$a" ] && [ -n "$b" ] && [ "$a" -lt "$b" ]; then bien
  else mal "'$1' (linea ${a:-ninguna}) no va antes que '$2' (linea ${b:-ninguna})"; fi
}

# ============================================================================
#  CONTENIDO · app.env lo lee Docker sin comillas, instancia.env lo sourcea
#  bash con comillas, y los dos apuntan al MISMO destino  (tarea 11)
# ----------------------------------------------------------------------------
#  Las tres afirmaciones del brief, en el orden en que aparecen ahi:
#   1. `app.env`: `DATABASE_URL` no puede empezar por comilla -- Docker no
#      la quita, se la queda dentro del valor.
#   2. `instancia.env`: `DATABASE_URL` SI va entrecomillado -- bash lo
#      sourcea, y sin comillas un espacio ejecuta la segunda palabra.
#   3. La comparacion que hace abortar a `update.sh` (`update.sh:1440-1443`):
#      el destino que se leeria de `app.env` con `grep`+`cut` (su propio
#      metodo, sin sourcear) tiene que COINCIDIR con el de `instancia.env`.
#      Antes de la tarea 11, la (1) fallaba: `app.env` tambien llevaba
#      comillas, `update.sh` las incluia en su lectura cruda, y el destino
#      "distinto" resultante era justo lo que hacia abortar al cron.
# ============================================================================
escenario 'CONTENIDO · app.env sin comillas, instancia.env con comillas, mismo destino en los dos'
preparar
fabricar_licencia p "$DOM"
correr REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid FLOTA_TOKEN=t0ken-de-flota "${GOOGLE_ENV[@]}" -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0

# 1 · app.env: Docker no quita comillas, asi que no puede haber ninguna.
escrito_calla /etc/space-os/app.env 'DATABASE_URL="'

# 2 · instancia.env: bash lo sourcea, y el valor tiene que ir entrecomillado.
escrito_casa /etc/space-os/instancia.env '^DATABASE_URL="'

# 3 · La comparacion que aborta el cron -- ver `destino_de()` y
#     `valor_sourceado()` arriba. `VAL_APP` se deja CRUDO (asi lo lee
#     `url_de_env_app()`); `VAL_INST` pasa por `valor_sourceado()` porque asi
#     es como `update.sh` lo recibe de verdad, sourceando `instancia.env`.
VAL_APP="$(grep -m1 '^DATABASE_URL=' "$(ruta_escrita /etc/space-os/app.env)" 2>/dev/null | cut -d= -f2-)"
VAL_INST_CRUDO="$(grep -m1 '^DATABASE_URL=' "$(ruta_escrita /etc/space-os/instancia.env)" 2>/dev/null | cut -d= -f2-)"
D_APP="$(destino_de "$VAL_APP")"
D_INST="$(destino_de "$(valor_sourceado "$VAL_INST_CRUDO")")"
if [ -z "$VAL_APP" ] || [ -z "$VAL_INST_CRUDO" ]; then
  mal "no se pudo leer DATABASE_URL de uno de los dos archivos (app='$VAL_APP' instancia='$VAL_INST_CRUDO')"
elif [ "$D_APP" = '(url no parseable)' ] || [ "$D_INST" = '(url no parseable)' ]; then
  mal "update.sh no podria interpretar el destino de alguno de los dos (app='$VAL_APP' instancia='$VAL_INST_CRUDO')"
elif [ "$D_APP" = "$D_INST" ]; then
  bien
else
  mal "app.env e instancia.env apuntan a destinos DISTINTOS ($D_APP vs $D_INST): es la comparacion que hace abortar a update.sh con EX_CONFIG"
fi

# Y que la comprobacion de arriba sea real y no un empate vacio: los roles
# tienen que ser DISTINTOS (la aplicacion usa `spaces_app`, el actualizador
# `spaces_migrador`) aunque el destino sea el mismo -- si no, (3) pasaria
# aunque `destino_de()` estuviera mal escrito y devolviera la URL entera.
escrito_dice /etc/space-os/app.env 'DATABASE_URL=postgresql://spaces_app:'
escrito_dice /etc/space-os/instancia.env 'DATABASE_URL="postgresql://spaces_migrador:'
limpiar

# ============================================================================
#  CRON · el cron frecuente --comprobar se suma al de las 4:17  (tarea 6, ADR 0037)
# ----------------------------------------------------------------------------
#  La entrada de las 4:17 sigue siendo la del modo automatico y la red de
#  seguridad; no se toca. La nueva corre cada 15 minutos con `--comprobar`
#  (SS3 del ADR): mira el registry y solo actualiza si hay una aprobacion que
#  cuadra -- y si no hay nada que hacer, sale con 0 ("esperar no es un error").
#
#  El candado de `update.sh` (flock) sale con 75 cuando ya habia otro update en
#  marcha (update.sh:74, "no es un error"). Sin tolerarlo en la propia linea de
#  cron, la corrida de las 4:17 le pisaria el paso al --comprobar de al lado y
#  el estado de salida de un cuarto de hora perfectamente sano quedaria como
#  fallo -- hasta varias veces cada madrugada.
#
#  Y NO, no es por el correo de cron: corregido el 22/09 en la revision final.
#  Cron manda correo por la SALIDA, no por el codigo de salida, y las dos
#  lineas redirigen stdout y stderr a cron.log; ademas no hay MAILTO. El aviso
#  de verdad llega por `reportar_a_flota` (update.sh:780-798) al panel del
#  padre. Este comentario decia "cron mandaria correo por algo que funciona
#  bien" y describia un canal que no existe.
# ============================================================================
escenario 'CRON · --comprobar se anade JUNTO a la entrada de las 4:17, no en su lugar'
preparar
fabricar_licencia p "$DOM"
correr REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid FLOTA_TOKEN=t0ken-de-flota "${GOOGLE_ENV[@]}" -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0

# La de siempre sigue exactamente igual.
escrito_casa /etc/cron.d/space-os-update '^17 4 \* \* \* root /opt/space-os/update\.sh >> /var/log/space-os/cron\.log 2>&1$'

# La nueva lleva --comprobar y corre cada 15 minutos.
escrito_casa /etc/cron.d/space-os-update '^\*/15 \* \* \* \* root /opt/space-os/update\.sh --comprobar '

# El candado (75) tolerado en la MISMA linea: un fallo real (1-7) sigue
# saliendo con su codigo, porque solo el 75 se convierte en exito -- y ese
# codigo es el que viaja al panel de flota, que es por donde llega el aviso
# (no por correo: ver el bloque de arriba).
escrito_dice /etc/cron.d/space-os-update '|| [ $? -eq 75 ]'
limpiar

escenario 'CRON · la linea --comprobar es IDENTICA en instalar-hijo.sh y provision-instancia.sh'
# Ancorado a `^\*/15`, no a `--comprobar` a secas: el comentario de arriba
# tambien menciona `--comprobar` y, si un dia difiere entre los dos guiones,
# un grep sin ancla lo mezclaria con la linea de cron y podria dar un
# falso verde.
LINEA_A="$(grep -E -- '^\*/15 ' "$RAIZ/infra/scripts/instalar-hijo.sh" | tr -d '[:space:]')"
LINEA_B="$(grep -E -- '^\*/15 ' "$RAIZ/infra/scripts/provision-instancia.sh" | tr -d '[:space:]')"
if [ -z "$LINEA_A" ] || [ -z "$LINEA_B" ]; then
  mal "no se encontro la linea --comprobar en alguno de los dos guiones (a='$LINEA_A' b='$LINEA_B')"
elif [ "$LINEA_A" = "$LINEA_B" ]; then
  bien
else
  mal "instalar-hijo.sh y provision-instancia.sh escriben la linea --comprobar distinta (a='$LINEA_A' b='$LINEA_B')"
fi

# ============================================================================
#  PERMISOS · un secreto va en 600; un documento publico, en 644  (F2)
# ----------------------------------------------------------------------------
#  La licencia NO es un secreto: es una afirmacion firmada y publica, y su
#  valor esta en la firma. El cliente puede abrirla y leer que se le concedio.
#  Lo que SI es secreto son los dos `.env`, y siguen en 600.
#
#  Este escenario afirma LAS DOS COSAS a la vez a proposito. Comprobar solo el
#  644 invitaria a "arreglar" un futuro fallo abriendo permisos en bloque; con
#  el 600 al lado, la regla que se protege es la distincion, no un numero.
# ============================================================================
escenario 'PERMISOS · la licencia se instala legible por el contenedor (644); los .env no (600)'
preparar
fabricar_licencia p "$DOM"
correr REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid FLOTA_TOKEN=t0ken-de-flota "${GOOGLE_ENV[@]}" -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0

# El montaje `-v /etc/space-os/licencia:...:ro` conserva dueno y permisos del
# anfitrion, y dentro el proceso es `node` (`Dockerfile:145`): con 600 de root
# el `readFile` del layout da EACCES, y EACCES se veia igual que "no hay
# licencia". Los 30 dias de aviso y los 15 de gracia pasaban mudos.
modo_escrito /etc/space-os/licencia/licencia.json 644
modo_escrito /etc/space-os/licencia/licencia.firma 644
# Y el directorio, explicito y no heredado del umask: un 644 dentro de un 700
# sigue siendo ilegible, y falla igual de callado.
if grep -qE 'chmod 755 /etc/space-os /etc/space-os/licencia' "$SALIDA"; then bien
else mal 'no se fija el modo del directorio de la licencia: un umask restrictivo lo dejaria ilegible igual'; fi

# Lo que si es secreto sigue siendolo.
modo_escrito /etc/space-os/app.env 600
modo_escrito /etc/space-os/instancia.env 600
limpiar

# ============================================================================
#  SECRETOS · ninguno viaja en `argv`  (F4)
# ----------------------------------------------------------------------------
#  La cabecera de `instalar-hijo.sh` prometia «nunca argumentos, para que no
#  acaben en `ps` ni en el historial de la shell» y tres lineas mas abajo
#  aceptaba `--flota-token`, `--spaces-key` y `--spaces-secret`. En la maquina
#  del cliente eso son varios minutos de `ps` y una linea permanente en su
#  `~/.bash_history` -- una maquina que no es nuestra y cuya lista de usuarios
#  no controlamos.
#
#  Se comprueba UNA BANDERA POR CORRIDA, y no las cuatro juntas: con las
#  cuatro en la misma linea, reponer una sola de ellas seguiria dando el mismo
#  codigo de salida y el arnes no se enteraria.
# ============================================================================
escenario 'SECRETOS · las cuatro banderas que ponian un valor del cliente en argv estan retiradas'
preparar
fabricar_licencia p "$DOM"
for bandera in --flota-token --spaces-key --spaces-secret --spaces-bucket; do
  correr REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid FLOTA_TOKEN=t0ken-de-flota "${GOOGLE_ENV[@]}" -- \
    --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO" "$bandera" valor-cualquiera
  if [ "$CODIGO" != 64 ]; then
    mal "$bandera no se rechaza (codigo $CODIGO): un secreto en argv queda en el historial del cliente"
  elif ! grep -qF "'$bandera' ya no existe" "$SALIDA"; then
    mal "$bandera se rechaza pero sin decir como pasarla por entorno"
  else bien; fi
done
limpiar

escenario 'SECRETOS · FLOTA_TOKEN entra por el ENTORNO y llega entero a app.env'
preparar
fabricar_licencia p "$DOM"
correr REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid FLOTA_TOKEN=t0ken-de-flota "${GOOGLE_ENV[@]}" -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0
# Que el camino nuevo FUNCIONE, no solo que el viejo este cerrado: sin esto,
# retirar las banderas podria haber dejado el token vacio y nadie lo veria
# hasta que el panel no reconociera a la instancia.
escrito_dice /etc/space-os/app.env 'FLOTA_TOKEN=t0ken-de-flota'
limpiar

escenario 'SECRETOS · sin FLOTA_TOKEN en el entorno, para y dice donde ponerlo'
preparar
fabricar_licencia p "$DOM"
correr REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid "${GOOGLE_ENV[@]}" -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 64
if grep -qF 'falta FLOTA_TOKEN en el entorno' "$SALIDA"; then bien
else mal "no dice que falta FLOTA_TOKEN: $(tail -2 "$SALIDA" | tr '\n' ' ')"; fi
limpiar

# ============================================================================
#  PALETA-01 · el color de la instancia se elige AL INSTALAR, con --paleta
# ============================================================================
escenario 'PALETA · sin --paleta, PALETA vacia en app.env; con --paleta vino, vino'
preparar
fabricar_licencia p "$DOM"
correr REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid FLOTA_TOKEN=t "${GOOGLE_ENV[@]}" -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0
escrito_casa /etc/space-os/app.env '^PALETA=$'
limpiar
preparar
fabricar_licencia p "$DOM"
correr REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid FLOTA_TOKEN=t "${GOOGLE_ENV[@]}" -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO" --paleta vino
codigo_es 0
escrito_casa /etc/space-os/app.env '^PALETA=vino$'
limpiar

escenario 'PALETA · un color ilegible para el alta antes de escribir nada'
preparar
fabricar_licencia p "$DOM"
correr REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid FLOTA_TOKEN=t "${GOOGLE_ENV[@]}" -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO" --paleta '#7dd3fc'
codigo_es 64
if grep -qF 'hace falta 4.5:1' "$SALIDA"; then bien; else mal "no dice el contraste: $(tail -2 "$SALIDA" | tr '\n' ' ')"; fi
if [ -f "$(ruta_escrita /etc/space-os/app.env)" ]; then mal 'escribio app.env con una paleta ilegible'; else bien; fi
limpiar

# ============================================================================
#  EYES · Space Eyes dentro de la instancia (ADR 0045), con --con-eyes
# ----------------------------------------------------------------------------
#  Lo que no puede fallar: que las DOS credenciales con que la app le habla a su
#  Space Eye sean las MISMAS a los dos lados (si no, el modulo da 401 y nadie
#  sabe por que), que eyes.env sea secreto, que el certificado lleve el segundo
#  nombre, y que SIN la bandera no cambie nada de lo de siempre.
# ============================================================================
escenario 'EYES · --con-eyes: las MISMAS credenciales en app.env y eyes.env, 600, cron, fragmento de nginx y SIN subdominio'
preparar
fabricar_licencia p "$DOM"
correr REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid FLOTA_TOKEN=t0ken-de-flota "${GOOGLE_ENV[@]}" -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO" --con-eyes
codigo_es 0
escrito_casa /etc/space-os/app.env '^SPACE_EYE_BASE_URL=http://127\.0\.0\.1:4200$'
escrito_casa /etc/space-os/app.env '^SPACE_EYE_KEY=se_[0-9a-f]{12}_[A-Za-z0-9_-]{40,}$'
escrito_casa /etc/space-os/eyes.env '^INSTANCIA_OWNER=p$'
escrito_casa /etc/space-os/eyes.env "^EYES_DOMINIO=$DOM\$"
LLAVE_APP="$(grep -m1 '^SPACE_EYE_KEY=' "$(ruta_escrita /etc/space-os/app.env)" 2>/dev/null | cut -d= -f2-)"
LLAVE_EYES="$(grep -m1 '^INSTANCIA_LLAVE=' "$(ruta_escrita /etc/space-os/eyes.env)" 2>/dev/null | cut -d= -f2-)"
TEST_APP="$(grep -m1 '^SPACE_EYE_PROVISION_TOKEN=' "$(ruta_escrita /etc/space-os/app.env)" 2>/dev/null | cut -d= -f2-)"
TEST_EYES="$(grep -m1 '^INSTANCIA_TESTIGO=' "$(ruta_escrita /etc/space-os/eyes.env)" 2>/dev/null | cut -d= -f2-)"
if [ -n "$LLAVE_APP" ] && [ "$LLAVE_APP" = "$LLAVE_EYES" ]; then bien
else mal "la llave de app.env y la de eyes.env no son la misma: el modulo daria 401"; fi
if [ -n "$TEST_APP" ] && [ "$TEST_APP" = "$TEST_EYES" ] && [ "$TEST_APP" != "$LLAVE_APP" ]; then bien
else mal "el testigo no coincide entre los dos archivos, o es la misma credencial que la llave"; fi
modo_escrito /etc/space-os/eyes.env 600
# Y la licencia del padre: con Space Eyes, update.sh la baja sola (etapa 4).
escrito_casa /etc/space-os/instancia.env '^LICENCIA_DEL_PADRE="1"$'
escrito_dice /etc/cron.d/space-os-eyes '/opt/space-os/update-eyes.sh --comprobar'
# Sin subdominio: los equipos entran por el mismo dominio de la instancia.
if grep -qF -- "eyes.$DOM" "$SALIDA"; then mal "aparece eyes.$DOM: los equipos deben entrar por $DOM"; else bien; fi
escrito_dice /etc/nginx/snippets/space-eyes.conf 'proxy_pass         http://127.0.0.1:4200;'
if grep -qF -- 'ufw allow 8189/udp' "$SALIDA"; then bien
else mal "no se abre el UDP del vivo (8189)"; fi
limpiar

escenario 'EYES · SIN --con-eyes, el alta es la de siempre: ni eyes.env, ni credenciales, ni segundo nombre'
preparar
fabricar_licencia p "$DOM"
correr REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid FLOTA_TOKEN=t0ken-de-flota "${GOOGLE_ENV[@]}" -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0
escrito_casa /etc/space-os/app.env '^SPACE_EYE_KEY=$'
if [ -f "$(ruta_escrita /etc/space-os/eyes.env)" ]; then mal "sin --con-eyes se escribio eyes.env"; else bien; fi
# Desde el 04/12 la licencia del padre NO depende de Space Eyes: toda
# instancia con licencia la baja (ADR 0054). Una renovacion firmada en el PADRE
# llega sola, sin que el cliente copie archivos -- antes solo llegaba asi con
# --con-eyes, y el resto dependia de una copia a mano (H14 de la revision).
escrito_casa /etc/space-os/instancia.env '^LICENCIA_DEL_PADRE="1"$'
if grep -qF -- "eyes.$DOM" "$SALIDA"; then mal "sin --con-eyes aparece eyes.$DOM en lo que se haria"; else bien; fi
limpiar

escenario 'EYES · --solo-eyes: todo lo de --con-eyes, y la app recortada a Space Eyes'
preparar
fabricar_licencia p "$DOM"
correr REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid FLOTA_TOKEN=t0ken-de-flota "${GOOGLE_ENV[@]}" -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO" --solo-eyes
codigo_es 0
escrito_casa /etc/space-os/app.env '^SPACE_OS_EDICION=eyes$'
escrito_casa /etc/space-os/app.env '^SPACE_EYE_KEY=se_[0-9a-f]{12}_[A-Za-z0-9_-]{40,}$'
escrito_casa /etc/space-os/eyes.env '^INSTANCIA_OWNER=p$'
escrito_casa /etc/space-os/instancia.env '^LICENCIA_DEL_PADRE="1"$'
if grep -qF -- "eyes.$DOM" "$SALIDA"; then mal "--solo-eyes pide eyes.$DOM: los equipos deben entrar por $DOM"; else bien; fi
limpiar

escenario 'EYES · --con-eyes NO recorta la app: SPACE OS completo con su Space Eye'
preparar
fabricar_licencia p "$DOM"
correr REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid FLOTA_TOKEN=t0ken-de-flota "${GOOGLE_ENV[@]}" -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO" --con-eyes
codigo_es 0
escrito_casa /etc/space-os/app.env '^SPACE_OS_EDICION=$'
limpiar

# ============================================================================
#  PAQUETE · lo que el instalador NECESITA esta en la lista que arma la tarjeta
# ============================================================================
#  El defecto que lo motivo, medido el 2026-09-14 y con tres dias de vida:
#
#  El 2026-09-11 a las 08:28 (`aa124cb`) el SQL de los roles salio de
#  `instalar-hijo.sh` a `base-instancia.sh`, que el instalador SOURCEA y sin el
#  cual aborta (`instalar-hijo.sh:438-446`). La tarjeta que arma el paquete que
#  se le entrega al cliente --`docs/evidencias/alta-droplet-propio.txt`-- se
#  toco por ultima vez a las 11:44 del MISMO dia y nunca menciono ese archivo.
#  Resultado: el paquete armado tal y como manda la tarjeta no lo lleva, y el
#  alta del PRIMER cliente por el camino nuevo habria muerto con
#  `EX_ENTORNO` en su `--dry-run`, antes de tocar nada.
#
#  Ningun arnes podia verlo: este corre el guion DESDE EL REPOSITORIO, donde
#  todos sus archivos estan al lado por definicion. La lista de la tarjeta es
#  una COPIA a mano de las dependencias del guion, y --como siempre en este
#  repositorio-- lo que se copia, deriva.
#
#  Asi que esta prueba no mira el guion ni la tarjeta por separado: mira si
#  CUADRAN. Se lee lo que el instalador resuelve (`$RAIZ/...` y lo que sourcea
#  de su propio directorio) y se exige que cada cosa aparezca en un `cp` de la
#  tarjeta. Es mecanica a proposito: un archivo nuevo entra en la lista o esto
#  se pone rojo el mismo dia, no tres despues.
# ============================================================================
#  CAMINO B DE PUNTA A PUNTA · lo que faltaba para que la instancia del cliente
#  termine con alguien dentro (B-1 a B-6 del manual, ADR 0054, 2026-12-04)
# ============================================================================

# ─── B-1 · Ubuntu 24.04 y PostgreSQL >= 15 ──────────────────────────────────
#  En 22.04 hay PostgreSQL 14 y `20260918_entidad_tenant_compuesto.sql` pide 15:
#  la instalacion moria en las migraciones, con la maquina ya a medias. La
#  comprobacion real solo corre con --confirmar (como root, en el droplet); aqui
#  se ve el plan, y aparte se prueba el veredicto sobre la version, que es la
#  parte que decide.
escenario 'B-1 · el plan pide Ubuntu 24.04 y PostgreSQL 15 o mas, ya no 22.04'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" -- --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0
salida_dice 'Ubuntu 24.04'
salida_calla 'Ubuntu 22.04'
salida_dice 'PostgreSQL 15 o superior'
limpiar

escenario 'B-1 · veredicto_version_pg: 14 es vieja, 16 vale, y lo que no es numero no se adivina'
# En una sustitucion de orden (subshell) para no ensuciar este arnes con lo que
# define el archivo; las comprobaciones se hacen FUERA.
VEREDICTOS="$(
  . "${SPACE_OS_BASE_INSTANCIA_SH:-$RAIZ/infra/scripts/base-instancia.sh}" 2>/dev/null
  printf '%s %s %s %s %s' "$(veredicto_version_pg 140024)" "$(veredicto_version_pg 150000)"     "$(veredicto_version_pg 160014)" "$(veredicto_version_pg '')" "$(veredicto_version_pg '[SIMULACION] ssh')"
)"
if [ "$VEREDICTOS" = 'vieja ok ok ilegible ilegible' ]; then bien
else mal "veredictos esperados 'vieja ok ok ilegible ilegible', reales '$VEREDICTOS'"; fi

# ─── B-2 · la organizacion y su Dueno, con moneda e idioma para siempre ─────
escenario 'B-2 · sin --email se para ANTES de escribir nada: sin Dueno nadie puede entrar'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" -- --instancia p --dominio "$DOM" --licencia "$LICDIR"
codigo_es 64
salida_dice 'falta --email'
nada_escrito
limpiar

escenario 'B-2 · el bootstrap va por loopback, DESPUES de levantar la app, con MXN y es por omision'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" -- --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0
escrito_dice bootstrap-cuerpo.json '"organizacion":"p"'
escrito_dice bootstrap-cuerpo.json "\"email\":\"$CORREO_DUENO\""
escrito_dice bootstrap-cuerpo.json '"moneda":"MXN"'
escrito_dice bootstrap-cuerpo.json '"idiomaDocumentos":"es"'
salida_dice 'http://127.0.0.1:3000/spaces-dooh/api/bootstrap/ (esperando 201)'
antes_en_salida '[SIMULACION] /opt/space-os/update.sh' 'api/bootstrap/'
# Y avisa de lo que no tiene vuelta atras, como provision-instancia.sh.
salida_dice 'NO se podra cambiar despues (ADR 0048)'
salida_dice 'NO se podra cambiar (ADR 0049)'
limpiar

escenario 'B-2 · --moneda USD y --idioma pt viajan en el cuerpo'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" -- --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO" --moneda USD --idioma=pt
codigo_es 0
escrito_dice bootstrap-cuerpo.json '"moneda":"USD"'
escrito_dice bootstrap-cuerpo.json '"idiomaDocumentos":"pt"'
limpiar

escenario 'B-2 · moneda e idioma mal escritos se paran ANTES de tocar nada (no se adivinan)'
preparar
fabricar_licencia p "$DOM"
for malo in 'EUR' 'usd'; do
  correr "${BASE_ENV[@]}" -- --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO" --moneda "$malo"
  if [ "$CODIGO" = 64 ] && grep -qF 'tiene que ser MXN o USD' "$SALIDA"; then bien
  else mal "--moneda $malo no se para con el mensaje de provision (codigo $CODIGO)"; fi
done
for malo in 'fr' 'pt-BR' 'EN'; do
  correr "${BASE_ENV[@]}" -- --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO" --idioma "$malo"
  if [ "$CODIGO" = 64 ] && grep -qF 'tiene que ser es, en, it o pt' "$SALIDA"; then bien
  else mal "--idioma $malo no se para con el mensaje de provision (codigo $CODIGO)"; fi
done
nada_escrito
limpiar

escenario 'B-2 · un correo con comillas no llega al JSON del bootstrap'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" -- --instancia p --dominio "$DOM" --licencia "$LICDIR" --email 'a"b@ejemplo.com'
codigo_es 64
nada_escrito
limpiar

# ─── B-3 · Google (D4) y el correo saliente, por ENTORNO ────────────────────
escenario 'B-3 · sin GOOGLE_CLIENT_ID/SECRET se niega ANTES de escribir nada (el bootstrap daria 503)'
preparar
fabricar_licencia p "$DOM"
correr REGISTRY=registro.ejemplo/x PADRE_URL=https://padre.ejemplo.invalid FLOTA_TOKEN=t0ken-de-flota -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 64
salida_dice 'GOOGLE_CLIENT_ID'
nada_escrito
limpiar

escenario 'B-3 · con Google: GOOGLE_OAUTH=1 y las dos credenciales en app.env (600), y el secreto NO sale por pantalla'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" -- --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0
escrito_casa /etc/space-os/app.env '^GOOGLE_OAUTH=1$'
escrito_casa /etc/space-os/app.env '^GOOGLE_CLIENT_ID=cliente-falso\.apps\.googleusercontent\.com$'
escrito_casa /etc/space-os/app.env '^GOOGLE_CLIENT_SECRET=SECRETO-GOOGLE-MARCA$'
escrito_casa /etc/space-os/app.env "^GOOGLE_REDIRECT_URI=https://$DOM/spaces-dooh/api/auth/google/callback/\$"
modo_escrito /etc/space-os/app.env 600
salida_calla 'SECRETO-GOOGLE-MARCA'
# Y la URI que hay que registrar en la consola de Google, dicha en voz alta.
salida_dice "https://$DOM/spaces-dooh/api/auth/google/callback/"
limpiar

escenario 'B-3 · no hay bandera para el secreto de Google: un argumento acabaria en ps'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" -- --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO" --google-client-secret x
codigo_es 64
limpiar

escenario 'B-3 · correo por Resend: proveedor, clave y remitente en app.env, y se enciende recuperar contrasena'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" EMAIL_PROVEEDOR=resend RESEND_API_KEY=re_falsa 'EMAIL_FROM=Acme <no-responder@ejemplo.com>' -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0
escrito_casa /etc/space-os/app.env '^EMAIL_PROVEEDOR=resend$'
escrito_casa /etc/space-os/app.env '^RESEND_API_KEY=re_falsa$'
escrito_casa /etc/space-os/app.env '^EMAIL_FROM=Acme <no-responder@ejemplo.com>$'
escrito_casa /etc/space-os/app.env '^NEXT_PUBLIC_RECUPERAR_PASSWORD=1$'
salida_calla 're_falsa'
limpiar

escenario 'B-3 · correo por Brevo lee SU clave'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" EMAIL_PROVEEDOR=brevo BREVO_API_KEY=xkeysib-falsa 'EMAIL_FROM=Acme <no-responder@ejemplo.com>' -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0
escrito_casa /etc/space-os/app.env '^EMAIL_PROVEEDOR=brevo$'
escrito_casa /etc/space-os/app.env '^BREVO_API_KEY=xkeysib-falsa$'
limpiar

escenario 'B-3 · correo a medias o con proveedor desconocido se para (un valor desconocido APAGA el correo)'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" EMAIL_PROVEEDOR=sendgrid RESEND_API_KEY=x 'EMAIL_FROM=a@ejemplo.com' -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
if [ "$CODIGO" = 64 ]; then bien; else mal "EMAIL_PROVEEDOR=sendgrid no se para (codigo $CODIGO)"; fi
correr "${BASE_ENV[@]}" EMAIL_PROVEEDOR=resend 'EMAIL_FROM=a@ejemplo.com' -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
if [ "$CODIGO" = 64 ] && grep -qF 'RESEND_API_KEY' "$SALIDA"; then bien; else mal "resend sin su clave no se para (codigo $CODIGO)"; fi
correr "${BASE_ENV[@]}" EMAIL_PROVEEDOR=resend RESEND_API_KEY=x -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
if [ "$CODIGO" = 64 ] && grep -qF 'EMAIL_FROM' "$SALIDA"; then bien; else mal "sin remitente no se para (codigo $CODIGO)"; fi
nada_escrito
limpiar

escenario 'B-3 · sin correo se instala igual, lo AVISA, y recuperar contrasena queda apagado'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" -- --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0
salida_dice 'SIN CORREO SALIENTE'
escrito_casa /etc/space-os/app.env '^NEXT_PUBLIC_RECUPERAR_PASSWORD=0$'
limpiar

# ─── B-5 · SPACES_REGION, que respaldo.sh no puede adivinar ─────────────────
escenario 'B-5 · las credenciales de Spaces sin SPACES_REGION se paran: un nyc3 por omision da 404 NoSuchBucket'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" SPACES_KEY=k SPACES_SECRET=s SPACES_BUCKET=b -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 64
salida_dice 'SPACES_REGION'
nada_escrito
limpiar

escenario 'B-5 · con las cuatro, la region llega entrecomillada a instancia.env'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" SPACES_KEY=k SPACES_SECRET=s SPACES_BUCKET=b SPACES_REGION=xx9 -- \
  --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0
escrito_casa /etc/space-os/instancia.env '^SPACES_REGION="xx9"$'
escrito_casa /etc/space-os/instancia.env '^SPACES_BUCKET="b"$'
escrito_calla /etc/space-os/app.env 'SPACES_SECRET=s'
limpiar

# ─── B-6 · el respaldo diario es parte del alta (D6) ────────────────────────
escenario 'B-6 · respaldo-diario.sh y conexion-pg.sh al lado de update.sh (750) y su cron de las 3:41'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" -- --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0
modo_escrito /opt/space-os/respaldo-diario.sh 750
modo_escrito /opt/space-os/conexion-pg.sh 750
escrito_casa /etc/cron.d/space-os-respaldo '^41 3 \* \* \* root /opt/space-os/respaldo-diario\.sh >> /var/log/space-os/cron\.log 2>&1$'
escrito_casa /etc/cron.d/space-os-respaldo '^SHELL=/bin/bash$'
modo_escrito /etc/cron.d/space-os-respaldo 644
# La primera corrida, despues del Dueno: el primer respaldo ya lleva la organizacion.
antes_en_salida 'api/bootstrap/' '[SIMULACION] /opt/space-os/respaldo-diario.sh'
limpiar

# ─── D7 · la zona horaria, la ponemos nosotros ──────────────────────────────
escenario 'D7 · sin --zona-horaria: la del centro de Mexico en la app Y en el sistema (el cron de las 4:17 es hora local)'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" -- --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO"
codigo_es 0
escrito_casa /etc/space-os/app.env '^TZ=America/Mexico_City$'
salida_dice 'timedatectl set-timezone America/Mexico_City'
salida_dice 'systemctl restart cron'
# H5 (revision 04/12): la zona va DESPUES de la guarda de un solo uso. Si
# alguien vuelve a correr el alta en una maquina que ya sirve, la guarda tiene
# que pararlo ANTES de cambiar la hora del sistema -- y con ella la del update
# de las 4:17 y la del respaldo de las 3:41.
antes_en_salida "que el rol 'spaces_app' no exista" 'timedatectl set-timezone'
limpiar

escenario 'D7 · --zona-horaria America/Bogota llega a la app y al sistema'
preparar
fabricar_licencia p "$DOM"
correr "${BASE_ENV[@]}" -- --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO" --zona-horaria America/Bogota
codigo_es 0
escrito_casa /etc/space-os/app.env '^TZ=America/Bogota$'
salida_dice 'timedatectl set-timezone America/Bogota'
limpiar

escenario 'D7 · una zona que no tiene forma IANA se para ANTES de escribir nada'
preparar
fabricar_licencia p "$DOM"
for mala in 'Hora de Mexico' '../../etc/passwd' 'America/Mexico City' 'CST6CDT;rm'; do
  correr "${BASE_ENV[@]}" -- --instancia p --dominio "$DOM" --licencia "$LICDIR" --email "$CORREO_DUENO" --zona-horaria "$mala"
  if [ "$CODIGO" = 64 ]; then bien; else mal "--zona-horaria '$mala' no se para (codigo $CODIGO)"; fi
done
nada_escrito
limpiar

escenario 'RESPALDO · la linea de cron del respaldo es IDENTICA en instalar-hijo.sh y provision-instancia.sh'
# Las dos la toman de `cron_respaldo_diario()` en entorno-instancia.sh: lo que
# se copia, deriva. Se comprueba que ninguno de los dos la escriba a mano.
for g in instalar-hijo provision-instancia; do
  if grep -qF 'cron_respaldo_diario' "$RAIZ/infra/scripts/$g.sh"; then bien
  else mal "$g.sh no usa cron_respaldo_diario(): la linea del respaldo esta copiada a mano"; fi
done

escenario 'PAQUETE · cada archivo que el instalador necesita esta en los `cp` de la tarjeta'
TARJETA="$RAIZ/docs/evidencias/alta-droplet-propio.txt"
if [ ! -f "$TARJETA" ]; then
  mal "no existe $TARJETA: la comprobacion habria pasado sola"
else
  # Lo que la tarjeta copia, normalizado a ruta del repositorio.
  COPIADOS="$(grep -oE '^cp[[:space:]]+[^[:space:]]+' "$TARJETA" | awk '{print $2}' | sort -u)"
  # Lo que el guion resuelve contra la raiz del paquete...
  NECESITA="$(grep -oE '\$RAIZ/[a-zA-Z0-9._/-]+' "$GUION" | sed 's@^\$RAIZ/@@' | sort -u)"
  # ...y lo que sourcea de su propio directorio, que es igual de obligatorio y
  # no lleva `$RAIZ` delante: es justo la forma que se le escapo a la tarjeta.
  AL_LADO="$(grep -oE 'BASH_SOURCE\[0\]\}"\)/[a-zA-Z0-9._-]+' "$GUION" \
             | sed 's@.*)/@infra/scripts/@' | sort -u)"
  for necesario in $NECESITA $AL_LADO; do
    # Solo archivos que existen de verdad en el repositorio: `$RAIZ/...` casa
    # tambien con rutas que el guion construye para el DESTINO en la maquina.
    [ -f "$RAIZ/$necesario" ] || continue
    if printf '%s\n' "$COPIADOS" | grep -qxF "$necesario"; then bien
    else mal "la tarjeta del alta NO copia '$necesario', y el instalador lo necesita"; fi
  done
fi

# Y el MISMO paquete en el manual de instalacion (§6.3), que es el que de
# verdad se sigue al armarlo (pedido del dueno, 04/12). El manual lo escribe con
# llaves (`infra/scripts/{a,b}.sh`): se expanden aqui sin `eval`, a mano, para
# no ejecutar nada que venga de un documento.
escenario 'PAQUETE · y en los `cp` del manual de instalacion (§6.3)'
MANUAL="$RAIZ/docs/manual/Manual_Instalacion_Nueva_Empresa.md"
if [ ! -f "$MANUAL" ]; then
  mal "no existe $MANUAL: la comprobacion habria pasado sola"
else
  expandir_llaves() {
    local t="$1" pre suf lista item
    if [[ "$t" =~ ^([^{]*)\{([^}]*)\}(.*)$ ]]; then
      pre="${BASH_REMATCH[1]}"; lista="${BASH_REMATCH[2]}"; suf="${BASH_REMATCH[3]}"
      IFS=, read -r -a items <<<"$lista"
      for item in "${items[@]}"; do printf '%s%s%s\n' "$pre" "$item" "$suf"; done
    else
      printf '%s\n' "$t"
    fi
  }
  COPIADOS_MANUAL="$(
    grep -E '^cp[[:space:]]' "$MANUAL" | tr -d '\r' | while read -r _cp resto; do
      # Todo lo que no es el destino (el ultimo argumento) es un origen.
      read -r -a args <<<"$resto"
      n="${#args[@]}"
      for ((i = 0; i < n - 1; i++)); do expandir_llaves "${args[$i]}"; done
    done | sort -u
  )"
  for necesario in $NECESITA $AL_LADO; do
    [ -f "$RAIZ/$necesario" ] || continue
    if printf '%s\n' "$COPIADOS_MANUAL" | grep -qxF "$necesario"; then bien
    else mal "el manual (§6.3) NO copia '$necesario', y el instalador lo necesita"; fi
  done
fi


printf '\n%s escenarios · %s comprobaciones · %s fallos\n' "$ESCENARIOS" "$COMPROBACIONES" "$FALLOS"
[ "$FALLOS" -eq 0 ] || exit 1

# ============================================================================
#  MUTANTES · que este escenario MUERDA  (tarea 11)
# ----------------------------------------------------------------------------
#  Un arnes en verde no demuestra nada por si solo. Lo que hay que demostrar
#  es que si alguien reunifica los dos parsers "para simplificar" -- que es
#  exactamente como nacio este defecto -- esto se pone rojo.
#
#    bash infra/scripts/pruebas-instalar-hijo.sh --mutantes
# ============================================================================
if [ "${1:-}" = '--mutantes' ]; then
  MUT_TOTAL=0
  MUT_FALLOS=0

  # AL LADO del guion, nunca en /tmp: `instalar-hijo.sh` resuelve `RAIZ` desde
  # su propia ubicacion (`dirname "${BASH_SOURCE[0]}"`), y con la copia en
  # /tmp ese calculo sale mal y CUALQUIER mutante muere por eso, no por el
  # sabotaje -- la misma trampa que ya penaron y documentaron
  # `pruebas-provision.sh:656-671`.
  copia_al_lado() { mktemp "$RAIZ/infra/scripts/.mutante-instalar-XXXXXX.sh"; }

  rojas_con() {
    local copia="$1" resumen
    resumen="$(GUION_INSTALAR="$copia" bash "$0" 2>/dev/null | tail -n1)"
    case "$resumen" in
      *comprobaciones*fallos) printf '%s' "$resumen" | awk '{print $(NF-1)}' ;;
      *) printf '' ;;
    esac
  }

  probar_mutante() {
    local desc="$1" expresion="$2" copia rojas
    MUT_TOTAL=$((MUT_TOTAL + 1))
    copia="$(copia_al_lado)"
    sed "$expresion" "$GUION" >"$copia"
    if cmp -s "$copia" "$GUION"; then
      printf '   NO APLICADO (la expresion no casa): %s\n' "$desc" >&2
      MUT_FALLOS=$((MUT_FALLOS + 1)); rm -f "$copia"; return
    fi
    if ! bash -n "$copia" 2>/dev/null; then
      printf '   INVALIDO (bash -n no lo acepta): %s\n' "$desc" >&2
      MUT_FALLOS=$((MUT_FALLOS + 1)); rm -f "$copia"; return
    fi
    chmod +x "$copia"
    rojas="$(rojas_con "$copia")"
    if [ -z "$rojas" ]; then
      printf '   SIN RESUMEN (el arnes no llego a terminar): %s\n' "$desc" >&2
      MUT_FALLOS=$((MUT_FALLOS + 1))
    elif [ "$rojas" -gt 0 ] 2>/dev/null; then
      printf '   muerde: %s (%s en rojo)\n' "$desc" "$rojas"
    else
      printf '   ESCAPA: %s\n' "$desc" >&2
      MUT_FALLOS=$((MUT_FALLOS + 1))
    fi
    rm -f "$copia"
  }

  # ─── El CENTINELA ─────────────────────────────────────────────────────────
  #  El unico "mutante" que TIENE que escapar: el guion tal cual con un
  #  comentario de mas al final, que no cambia ningun comportamiento. Si
  #  muere, la barrida esta matando a todos por el mismo motivo -- por donde
  #  vive la copia, por un archivo que no encuentra -- y los "muerde" de abajo
  #  son humo. Mismo mecanismo que `pruebas-provision.sh:739-754`.
  probar_centinela() {
    local copia rojas
    MUT_TOTAL=$((MUT_TOTAL + 1))
    copia="$(copia_al_lado)"
    { cat "$GUION"; printf '# centinela de la barrida de mutantes: no cambia nada.\n'; } >"$copia"
    chmod +x "$copia"
    rojas="$(rojas_con "$copia")"
    if [ "${rojas:-vacio}" = 0 ]; then
      printf '   centinela: ESCAPA, como debe (la barrida discrimina)\n'
    else
      printf '   CENTINELA MUERTO (%s en rojo): la barrida NO discrimina y los «muerde» de abajo no significan nada\n' \
        "${rojas:-sin resumen}" >&2
      MUT_FALLOS=$((MUT_FALLOS + 1))
    fi
    rm -f "$copia"
  }

  printf '\n── mutantes\n'

  probar_centinela

  # El guard contra la reunificacion: si `app.env` vuelve a escribirse con el
  # parser que entrecomilla, la comprobacion (1) de arriba tiene que morder.
  probar_mutante 'app.env vuelve a escribirse con el parser que entrecomilla (la reunificacion)' \
    's@reescribir_env_docker "\$TPL_APP" \\@reescribir_env_sourceado "$TPL_APP" \\@'

  # F2: el modo de fallo mas caro de esta rama, porque no daba ninguna senal.
  # «Asegurar» la licencia de vuelta a 600 mata la banda de aviso en toda la
  # flota de droplet propio sin romper nada visible. Tiene que morder.
  probar_mutante 'la licencia vuelve a instalarse 600 (el fallo mudo de F2)' \
    's@licencia/licencia.json 644@licencia/licencia.json 600@'

  # F4: reponer UNA sola de las cuatro banderas retiradas. Se elige
  # `--spaces-secret` y no `--flota-token` a proposito: es la que menos se
  # echaria de menos y la que mas facil se repone «por comodidad».
  probar_mutante 'vuelve a aceptarse --spaces-secret como argumento (el secreto en argv)' \
    's@--spaces-secret)  bandera_retirada --spaces-secret SPACES_SECRET ;;@--spaces-secret)  SPACES_SECRET="${2:-}"; shift 2 ;;@'

  # D4: el bootstrap sin Google naceria una organizacion a la que nadie entra.
  probar_mutante 'se deja de exigir Google (el bootstrap daria 503)' \
    's@^\[\[ -n "\$GOOGLE_CLIENT_ID" && -n "\$GOOGLE_CLIENT_SECRET" \]\] ||@true ||@'

  # B-5: volver a dejar la region fuera del todo-o-nada de Spaces.
  probar_mutante 'SPACES_REGION deja de contar en el todo-o-nada' \
    's@^\[\[ -n "\$SPACES_REGION" \]\] *&& N_SPACES=\$((N_SPACES + 1))@N_SPACES=$((N_SPACES + 1))@'

  printf '\n%s mutantes (el primero es el centinela) · %s mal\n' "$MUT_TOTAL" "$MUT_FALLOS"
  [ "$MUT_FALLOS" -eq 0 ] || exit 1
fi
