#!/usr/bin/env bash
# ============================================================================
#  instalar-hijo.sh — el instalador que corre DENTRO del droplet del cliente.
#  (ADR 0032, tarea 8)
# ----------------------------------------------------------------------------
# ===USO-INICIO===
#  Se corre COMO ROOT, EN LA PROPIA MAQUINA que el cliente creo y paga. La
#  direccion se invierte respecto de `provision-instancia.sh`: aquel empuja por
#  ssh desde nuestra maquina; este lo lanza el cliente en la suya. No hay
#  `remoto()` porque no hace falta red para llegar al servidor: ya estamos en
#  el.
#
#  Uso:
#    instalar-hijo.sh --instancia <nombre> --dominio <dominio> \
#        --licencia <dir> --contacto <correo> \
#        [--con-eyes | --solo-eyes] [--ocultar-campos-pantalla a,b,c] [--paleta <nombre|#rrggbb>] [--confirmar | --dry-run]
#
#  --ocultar-campos-pantalla  campos del formulario «Nueva pantalla» que esta
#              empresa no usa (CAMPOS-PANTALLA, 11/11): ubicacion, imagen,
#              arrendador... Queda en `app.env` como `PANTALLA_CAMPOS_OCULTOS=`.
#              Sin la bandera se ven todos. No se cambia desde la aplicacion.
#
#  --paleta    el color de la instancia (PALETA-01): azul, verde, morado,
#              naranja, vino, grafito o un #rrggbb que se lea con texto blanco
#              (contraste 4.5:1). Queda en `app.env` como `PALETA=`. Sin la
#              bandera, azul. No se cambia desde la aplicacion.
#
#  --con-eyes  la instancia nace con su Space Eye dentro (ADR 0045): las
#              camaras de esta empresa se dan de alta en eyes.<dominio>. Pide
#              ese segundo nombre en el DNS, apuntando a esta misma maquina.
#  --solo-eyes la empresa contrato SOLO Space Eyes (24-nov-2026): lo mismo que
#              --con-eyes, y ademas la aplicacion se recorta al modulo (menu,
#              portada y rutas; `apps/web/lib/edicion.ts`). Si su licencia trae
#              `edicion`, manda la licencia: firmala con `--edicion eyes`.
#
#  LA REGLA DE QUE VA POR ARGUMENTO Y QUE POR ENTORNO, en una linea: por
#  argumento, lo que IDENTIFICA a esta instancia (y aparece igual en su
#  certificado, en su DNS y en el panel); por entorno, TODO lo demas -- los
#  secretos y la configuracion de quien instala.
#
#  NADA se ejecuta sin `--confirmar`. Sin esa bandera el guion se comporta como
#  `--dry-run` aunque no se pida: esto crea roles de base de datos, escribe
#  secretos en disco y pide un certificado de verdad, y el modo por omision de
#  algo asi es «cuentame que harias». Misma disciplina que
#  `provision-instancia.sh`.
#
#  Variables de entorno (nunca argumentos, para que no acaben en `ps` ni en el
#  historial de la shell). La forma de ponerlas es `sudo -i` y despues
#  `export`, NO `sudo -E`: ver el porque en la tarjeta del alta, bloque B4.
#    REGISTRY        (obligatoria)  registry.digitalocean.com/<nombre>
#    REGISTRY_TOKEN  (obligatoria con --confirmar)  de SOLO LECTURA
#    PADRE_URL       (obligatoria)  https://<dominio-del-padre>, sin barra
#                     final. De ahi sale a donde esta instancia reporta su
#                     version cada noche (F6.4) y donde el cliente comprueba
#                     que su alta quedo hecha -- ninguno de los dos se quema
#                     aqui.
#    FLOTA_TOKEN     (obligatoria)  el token opaco con el que ESTA instancia
#                     se identifica ante el PADRE. Sale de `inscribir.mjs`
#                     (bloque A1 de la tarjeta).
#    SPACES_KEY      (las tres juntas o ninguna) las credenciales del Spaces
#    SPACES_SECRET   del cliente, a donde salen su respaldo y sus registros.
#    SPACES_BUCKET   El bucket no es un secreto, pero va por el mismo camino
#                     que sus dos companeras: son un todo-o-nada, y dejar una
#                     de las tres por otra via es como se olvida.
#
#  HASTA EL 2026-09-11, ESTA CABECERA MENTIA. Decia «nunca argumentos» y tres
#  lineas mas abajo aceptaba `--flota-token`, `--spaces-key` y
#  `--spaces-secret` como argumentos: acababan en el `~/.bash_history` del
#  cliente y en el `ps` de su maquina durante los varios minutos que dura el
#  alta -- una maquina que no es nuestra y cuya lista de usuarios no
#  controlamos. Las tres banderas ya no existen, y quien las pase recibe un
#  error que dice como pasarlas.
#
#  Lo que este guion NO hace, y es deliberado:
#   · NO crea el droplet: el cliente ya lo creo, en SU cuenta.
#   · NO toca el DNS: el cliente ya lo apunto antes de bajar este instalador
#     (asi lo dice su tarjeta, `docs/evidencias/alta-droplet-propio.txt`), y
#     este guion lo COMPRUEBA (no lo asume) antes de tocar nada.
#   · NO deja el canal en `beta`: una instancia de cliente sigue SIEMPRE
#     `estable` (invariante 13). No es un argumento a proposito.
# ===USO-FIN===
# ============================================================================
set -euo pipefail

# ─── Codigos de salida ──────────────────────────────────────────────────────
EX_USO=64        # argumentos mal, o un dato de entrada no tiene forma valida
EX_ENTORNO=1     # falta una herramienta o un archivo que el paquete deberia traer
EX_ROOT=2        # no es root, o no es Ubuntu 22.04
EX_LICENCIA=8    # la licencia no verifica (mismo numero que EX_LICENCIA en update.sh)
EX_FALLA=3       # un paso que se ejecuto de verdad no salio bien

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

# ─── Lo que este paquete trae consigo ───────────────────────────────────────
SETUP_DROPLET="$RAIZ/infra/scripts/setup-droplet.sh"
UPDATE_SH="$RAIZ/infra/scripts/update.sh"
RESPALDO_SH="$RAIZ/infra/scripts/respaldo.sh"
MIGRAR_MJS="$RAIZ/scripts/migrar.mjs"
TPL_APP="$RAIZ/infra/env/app.env.example"
TPL_INST="$RAIZ/infra/env/instancia.env.example"
TPL_NGINX_NORMAL="$RAIZ/infra/nginx/instancia.conf.tpl"
TPL_NGINX_SIN_LICENCIA="$RAIZ/infra/nginx/instancia-sin-licencia.conf.tpl"
TPL_LICENCIA_HTML="$RAIZ/infra/nginx/publico/licencia-vencida.html"
# Space Eyes dentro de la instancia (ADR 0045), solo con --con-eyes.
EYES_ALTA_SH="$RAIZ/infra/scripts/eyes-alta.sh"
TPL_EYES="$RAIZ/infra/eyes/eyes.env.example"
# COSTURA DE PRUEBAS (tarea 11): el par de llaves real NO vive en este
# repositorio -- lo genera la tarjeta `docs/evidencias/llaves-de-licencia.txt`
# y se agrega al paquete de alta al armarlo -- asi que un arnes automatizado
# no puede llegar mas alla de `verificar_licencia()` sin poder firmar una
# licencia de prueba contra ALGUNA llave publica. Mismo patron que
# `SPACE_OS_BASE_INSTANCIA_SH` (mas abajo) y que `LICENCIA_PUB` en
# `update.sh:853`: ausente por omision, y con `--confirmar` en una maquina
# real esto sigue resolviendo al archivo del paquete, nunca a otro.
LICENCIA_PUB_ORIGEN="${SPACE_OS_LICENCIA_PUB:-$RAIZ/infra/licencias/space-os.pub}"

uso() { sed -n '/^# ===USO-INICIO===$/,/^# ===USO-FIN===$/p' "$0" | sed '1d;$d'; }

# ─── Argumentos ──────────────────────────────────────────────────────────────
INSTANCIA=""
DOMINIO=""
CON_EYES=0
SOLO_EYES=0
LICENCIA_ORIGEN=""
CONTACTO=""
CONFIRMAR=0

# Los secretos y la configuracion de quien instala, por ENTORNO. Ver la regla
# en la cabecera: aqui solo se recogen, se comprueban mas abajo.
FLOTA_TOKEN="${FLOTA_TOKEN:-}"
SPACES_KEY="${SPACES_KEY:-}"
SPACES_SECRET="${SPACES_SECRET:-}"
SPACES_BUCKET="${SPACES_BUCKET:-}"

# Las banderas RETIRADAS. No se ignoran en silencio y no se aceptan «por
# compatibilidad»: quien las escriba ya dejo el secreto en su historial, asi
# que lo unico util que se puede hacer es decirselo y ensenarle la forma
# buena. Aceptarlas calladamente seria seguir prometiendo una cosa y hacer
# otra, que es el defecto que esto corrige.
bandera_retirada() {
  local bandera="$1" variable="$2"
  echo "" >&2
  echo "instalar-hijo: '$bandera' ya no existe." >&2
  echo "               Un secreto pasado como argumento queda en tu historial de" >&2
  echo "               shell y en el \`ps\` de esta maquina mientras el instalador" >&2
  echo "               corre. Se pasa por el ENTORNO, igual que REGISTRY_TOKEN:" >&2
  echo "" >&2
  echo "                 export $variable='<el valor que te dimos>'" >&2
  echo "" >&2
  echo "               y se vuelve a correr el instalador SIN esa bandera." >&2
  exit "$EX_USO"
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --instancia)      INSTANCIA="${2:-}"; shift 2 ;;
    --dominio)        DOMINIO="${2:-}"; shift 2 ;;
    --licencia)       LICENCIA_ORIGEN="${2:-}"; shift 2 ;;
    --contacto)       CONTACTO="${2:-}"; shift 2 ;;
    --flota-token)    bandera_retirada --flota-token FLOTA_TOKEN ;;
    --spaces-key)     bandera_retirada --spaces-key SPACES_KEY ;;
    --spaces-secret)  bandera_retirada --spaces-secret SPACES_SECRET ;;
    --spaces-bucket)  bandera_retirada --spaces-bucket SPACES_BUCKET ;;
    --confirmar)      CONFIRMAR=1; shift ;;
    --con-eyes)       CON_EYES=1; shift ;;
    --ocultar-campos-pantalla)   CAMPOS_OCULTOS="${2:-}"; shift 2 ;;
    --ocultar-campos-pantalla=*) CAMPOS_OCULTOS="${1#--ocultar-campos-pantalla=}"; shift ;;
    --paleta)         PALETA="${2:-}"; shift 2 ;;
    --paleta=*)       PALETA="${1#--paleta=}"; shift ;;
    --solo-eyes)      CON_EYES=1; SOLO_EYES=1; shift ;;
    --dry-run)        CONFIRMAR=0; shift ;;
    -h|--ayuda|--help) uso; exit 0 ;;
    *) echo "instalar-hijo: argumento desconocido: $1" >&2; uso >&2; exit "$EX_USO" ;;
  esac
done

# ─── Como se escribe la configuracion se SOURCEA, no se copia ───────────────
# `entorno-instancia.sh` es la UNICA definicion de COMO se escriben `app.env` e
# `instancia.env` y de QUE valores nos negamos a escribir. La comparte con
# `provision-instancia.sh`, que hace el mismo alta desde fuera por ssh.
#
# Estas tres funciones nacieron AQUI el 2026-09-11 y el otro camino no las
# tuvo nunca: durante tres dias el alta administrada --la de los clientes que
# HAY-- escribio los dos archivos con `sed` crudo, sin comillas y sin rechazar
# nada. Es la zona R7, y se saco de aqui el 2026-09-14 por el mismo motivo que
# `base-instancia.sh`: lo que se copia, deriva; lo que vive en un solo guion,
# le falta al otro.
#
# Va aqui --justo despues de leer los argumentos-- y no mas abajo con
# `base-instancia.sh`: `validar_valor_seguro()` se usa sobre `FLOTA_TOKEN`
# mucho antes (`:186`), y `--ayuda` ya salio dentro del `case` de arriba, asi
# que sigue contestando aunque el paquete este incompleto.
ENTORNO_GUION="instalar-hijo"
ENTORNO_INSTANCIA_SH="${SPACE_OS_ENTORNO_INSTANCIA_SH:-$(dirname "${BASH_SOURCE[0]}")/entorno-instancia.sh}"
if [[ ! -f "$ENTORNO_INSTANCIA_SH" ]]; then
  echo "instalar-hijo: falta $ENTORNO_INSTANCIA_SH, que trae como se escribe la" >&2
  echo "               configuracion de esta instancia. No se sigue sin el: un" >&2
  echo "               valor mal escrito en \`instancia.env\` se EJECUTA como root" >&2
  echo "               cada noche. Vuelve a armar el paquete de alta con ese archivo." >&2
  exit "$EX_ENTORNO"
fi
# shellcheck source=entorno-instancia.sh
. "$ENTORNO_INSTANCIA_SH"
if [[ "$CON_EYES" -eq 1 ]]; then
  [[ -f "$EYES_ALTA_SH" && -f "$TPL_EYES" ]] || {
    echo "instalar-hijo: --con-eyes pide infra/scripts/eyes-alta.sh e infra/eyes/ en el paquete." >&2
    exit "$EX_ENTORNO"; }
  # shellcheck source=eyes-alta.sh
  . "$EYES_ALTA_SH"
fi


# ─── Validacion de argumentos ────────────────────────────────────────────────
# Todo lo que el operador escribe se revisa ANTES de mirar un solo archivo del
# paquete: es el dato mas facil de equivocar (una `y` de mas, un dominio sin
# apuntar todavia), y el mensaje tiene que senalar ESO, no una plantilla que
# falte tres pasos despues.
[[ -n "$INSTANCIA" ]]     || { echo "instalar-hijo: falta --instancia <nombre>" >&2; exit "$EX_USO"; }
[[ -n "$DOMINIO" ]]       || { echo "instalar-hijo: falta --dominio <dominio>" >&2; exit "$EX_USO"; }
[[ -n "$FLOTA_TOKEN" ]]   || { echo "instalar-hijo: falta FLOTA_TOKEN en el entorno (\`export FLOTA_TOKEN=...\`)" >&2; exit "$EX_USO"; }
[[ -n "$LICENCIA_ORIGEN" ]] || { echo "instalar-hijo: falta --licencia <directorio>" >&2; exit "$EX_USO"; }
validar_valor_seguro "FLOTA_TOKEN" "$FLOTA_TOKEN"
# CAMPOS-PANTALLA · con los demas argumentos: un campo desconocido para aqui.
validar_campos_ocultos "${CAMPOS_OCULTOS:-}"
# PALETA-01 · con los demas argumentos: un color ilegible para aqui.
validar_paleta "${PALETA:-}"

# `--contacto` no esta en la lista de argumentos del brief, y por eso es
# OPCIONAL y no se exige: la prueba en seco de la tarea 2 del brief la invoca
# sin el, verbatim, y esta linea no puede romper ese caso. Sin el se deriva de
# `--dominio` -- parametrico, nunca un valor real quemado -- y se avisa, para
# que quien instala de verdad decida a proposito si quiere un correo distinto.
# Es la direccion a la que escribe el cliente si la licencia vence, y tambien
# la que recibe los avisos de vencimiento de Let's Encrypt.

# Mismo patron que `NOMBRE_VALIDO_INSTANCIA` en apps/flota/licencia.mjs: si no
# coincide aqui, la licencia tampoco va a anclar despues y es mejor saberlo ya.
if ! [[ "$INSTANCIA" =~ ^[a-z0-9][a-z0-9-]{0,39}$ ]]; then
  echo "instalar-hijo: --instancia '$INSTANCIA' no es un nombre valido (minusculas, digitos, guiones, max 40)" >&2
  exit "$EX_USO"
fi
# El dominio se valida de verdad: un espacio o una barra acaban dentro de un
# `sed` y de un `server_name`, y el sintoma aparece mucho despues, cuando nginx
# no arranca. Mismo patron que `provision-instancia.sh`.
if ! [[ "$DOMINIO" =~ ^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$ ]]; then
  echo "instalar-hijo: --dominio '$DOMINIO' no parece un dominio." >&2
  exit "$EX_USO"
fi
if [[ -z "$CONTACTO" ]]; then
  CONTACTO="soporte@$DOMINIO"
  echo "  aviso: sin --contacto, se usa '$CONTACTO' (derivado de --dominio). Si no es la direccion correcta, para y repite con --contacto." >&2
elif ! [[ "$CONTACTO" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]]; then
  echo "instalar-hijo: --contacto '$CONTACTO' no parece un correo." >&2
  exit "$EX_USO"
fi
# Las tres llaves de Spaces son un todo-o-nada: una a medias no rompe con un
# error claro en `s3cmd`, rompe en silencio (sube con una credencial vacia, o
# ni intenta). Mejor pararse aqui que adivinar cual falta.
N_SPACES=0
[[ -n "$SPACES_KEY" ]]    && N_SPACES=$((N_SPACES + 1))
[[ -n "$SPACES_SECRET" ]] && N_SPACES=$((N_SPACES + 1))
[[ -n "$SPACES_BUCKET" ]] && N_SPACES=$((N_SPACES + 1))
if [[ "$N_SPACES" -gt 0 && "$N_SPACES" -lt 3 ]]; then
  echo "instalar-hijo: SPACES_KEY, SPACES_SECRET y SPACES_BUCKET van juntas o ninguna. No se adivina cual falta." >&2
  exit "$EX_USO"
fi
[[ -n "$SPACES_KEY" ]]    && validar_valor_seguro "SPACES_KEY" "$SPACES_KEY"
[[ -n "$SPACES_SECRET" ]] && validar_valor_seguro "SPACES_SECRET" "$SPACES_SECRET"
[[ -n "$SPACES_BUCKET" ]] && validar_valor_seguro "SPACES_BUCKET" "$SPACES_BUCKET"

command -v sed >/dev/null 2>&1 || { echo "instalar-hijo: falta 'sed' en esta maquina" >&2; exit "$EX_ENTORNO"; }

# ─── El registro de imagenes y el PADRE, por ENTORNO y no por argumento ─────
# Mismos dos motivos que en `provision-instancia.sh`: el token no debe
# aparecer en `ps` ni en el historial, y ni el registro ni el dominio del
# PADRE se queman en un archivo versionado (regla de CLAUDE.md). Se DECLARAN
# aqui pero se COMPRUEBAN mas abajo, despues de la licencia: un dato que el
# cliente proporciona (la licencia) se revisa antes que uno de configuracion
# del entorno de quien instala.
REGISTRY="${REGISTRY:-}"
REGISTRY_TOKEN="${REGISTRY_TOKEN:-}"
PADRE_URL="${PADRE_URL:-}"
IMAGEN_NOMBRE="${IMAGEN_NOMBRE:-space-os}"
# Nunca `beta`: es la instancia de un cliente. No hay bandera para cambiarlo.
CANAL=estable

DRY_ETIQUETA="[SIMULACION]"
[[ "$CONFIRMAR" -eq 1 ]] && DRY_ETIQUETA=""

paso() { printf '\n── %s\n' "$*"; }

# Corre un comando de verdad, o lo imprime sin tocar nada. Todo pasa por aqui a
# proposito -- un `if $CONFIRMAR` repetido en cada sitio es donde se cuela el
# paso que si se ejecuta porque alguien olvido uno. NO USAR con un comando que
# lleve un secreto en uno de sus argumentos: `printf ' %q'` lo imprimiria
# entero en pantalla. Para eso hay funciones dedicadas mas abajo.
ejecutar() {
  if [[ "$CONFIRMAR" -eq 1 ]]; then
    "$@"
  else
    printf '%s' "$DRY_ETIQUETA"
    printf ' %q' "$@"
    printf '\n'
  fi
}

# Escribe un archivo LOCAL por la entrada estandar. Modo por omision 600
# porque la mayoria de lo que se escribe con esto lleva secretos. El
# CONTENIDO nunca pasa por un argumento de ningun proceso: solo por la
# tuberia, que no es visible en `ps`.
#
# COSTURA DE PRUEBAS (tarea 11): en `--dry-run`, si `SPACE_OS_CAPTURA_DIR`
# esta puesto, el contenido se GUARDA ahi (con el destino saneado como nombre
# de archivo) en vez de tirarse a `/dev/null`. Sin esto, este guion de 600
# lineas que corre como root en la maquina de un cliente no tenia NINGUNA
# prueba automatica mirando lo que escribe -- solo el nombre del destino,
# nunca lo que llevaba dentro (asi se le escapo el defecto de esta misma
# tarea). Ausente por omision, y el camino con `--confirmar` NUNCA la mira:
# la maquina real siempre escribe donde escribia, sin excepcion.
escribir() {
  local destino="$1" modo="${2:-600}"
  if [[ "$CONFIRMAR" -eq 1 ]]; then
    install -m "$modo" /dev/null "$destino" && cat > "$destino"
  else
    if [[ -n "${SPACE_OS_CAPTURA_DIR:-}" ]]; then
      cat > "$SPACE_OS_CAPTURA_DIR/$(printf '%s' "$destino" | tr -c 'A-Za-z0-9._-' '_')"
    else
      cat >/dev/null
    fi
    printf '%s escribir %s (modo %s)\n' "$DRY_ETIQUETA" "$destino" "$modo"
  fi
}

# Aplica un `sed` a una plantilla y PARA si sobrevive algun `__MARCADOR__` sin
# sustituir, ANTES de escribir nada. Se comprueba el CONTENIDO, no el archivo
# ya instalado: asi la comprobacion vale igual en `--dry-run` que con
# `--confirmar`, y el riesgo real -- sustituir un marcador y olvidar el otro --
# se cacha con una persona delante en vez de en la pantalla del cliente.
#
# Solo se usa con DOMINIO y CONTACTO, que no son secretos (viajan igual de
# claros en el propio certificado TLS y en el remitente de un correo): los
# valores que SI son secretos (tokens, claves) nunca pasan por aqui ni por
# ningun `sed -e`, para no repetir el defecto que esta ronda encontro (I6,
# M1) en un sitio nuevo.
sustituir_y_verificar() {
  local plantilla="$1" destino="$2" modo="$3"; shift 3
  local tmp
  tmp="$(mktemp)"
  sed "$@" "$plantilla" > "$tmp"
  if grep -q '__[A-Z][A-Z_]*__' "$tmp"; then
    echo "instalar-hijo: PARANDO -- quedo un marcador sin sustituir camino de $destino:" >&2
    grep -o '__[A-Z][A-Z_]*__' "$tmp" | sort -u | sed 's/^/               /' >&2
    echo "               Un marcador asi en la pagina que ve el cliente es peor que" >&2
    echo "               un fallo del instalador: el fallo se ve hoy, el marcador se" >&2
    echo "               ve el dia que algo va mal y ya no hay nadie mirando." >&2
    rm -f "$tmp"
    exit "$EX_ENTORNO"
  fi
  escribir "$destino" "$modo" < "$tmp"
  rm -f "$tmp"
}

# Secretos: hex y nada mas, mismo motivo que `provision-instancia.sh` --
# `instancia.env` se sourcea en bash, y con hex no hay nada que escapar.
secreto() {
  if [[ "$CONFIRMAR" -eq 1 ]]; then
    openssl rand -hex 32
  else
    echo "__SECRETO_SIMULADO__"
  fi
}

# ============================================================================
#  Verificar la licencia ANTES DE TOCAR NADA MAS (punto 7 del brief)
# ----------------------------------------------------------------------------
#  Corre SIEMPRE, con o sin --confirmar: es una lectura, no tiene efecto
#  secundario, y fallar aqui con una persona delante es infinitamente mejor
#  que fallar esa noche en el cron sin nadie mirando. Mismo algoritmo que
#  `licencia_valida()` en update.sh, en el mismo orden: primero que los
#  archivos existan, despues la llave publica, despues la firma, y solo con
#  la firma valida se leen y comparan los campos.
# ============================================================================
verificar_licencia() {
  local json="$LICENCIA_ORIGEN/licencia.json"
  local firma="$LICENCIA_ORIGEN/licencia.firma"

  [[ -f "$json" ]] || {
    echo "instalar-hijo: no hay licencia.json en $LICENCIA_ORIGEN" >&2
    exit "$EX_LICENCIA"
  }
  [[ -f "$firma" ]] || {
    echo "instalar-hijo: no hay licencia.firma en $LICENCIA_ORIGEN" >&2
    exit "$EX_LICENCIA"
  }
  [[ -f "$LICENCIA_PUB_ORIGEN" ]] || {
    echo "instalar-hijo: falta $LICENCIA_PUB_ORIGEN en este paquete." >&2
    echo "               Sin la llave publica no se puede comprobar NINGUNA licencia." >&2
    echo "               Genera el par con la tarjeta docs/evidencias/llaves-de-licencia.txt" >&2
    echo "               y vuelve a armar el paquete de alta." >&2
    exit "$EX_ENTORNO"
  }
  command -v openssl >/dev/null 2>&1 || {
    echo "instalar-hijo: falta 'openssl' en esta maquina; no se puede comprobar la firma." >&2
    exit "$EX_ENTORNO"
  }
  case "$(openssl version 2>/dev/null)" in
    'OpenSSL 3'*) ;;
    *)
      echo "instalar-hijo: $(openssl version 2>/dev/null || echo 'version de openssl no detectada') no soporta" >&2
      echo "               'pkeyutl -verify -rawin' con Ed25519 (hace falta OpenSSL 3.0 o mas)." >&2
      exit "$EX_ENTORNO"
      ;;
  esac

  if ! openssl pkeyutl -verify -pubin -inkey "$LICENCIA_PUB_ORIGEN" -rawin \
       -in "$json" -sigfile "$firma" >/dev/null 2>&1; then
    echo "instalar-hijo: la firma de la licencia NO valida. No se instala nada." >&2
    exit "$EX_LICENCIA"
  fi

  # Solo se lee y se cree el contenido DESPUES de que la firma valide -- leer
  # antes seria confiar en un archivo que cualquiera puede escribir.
  local inst dom
  inst="$(grep -o '"instancia"[[:space:]]*:[[:space:]]*"[^"]*"' "$json" | head -n1 | sed 's/.*:[[:space:]]*"//; s/"$//')"
  dom="$(grep -o '"dominio"[[:space:]]*:[[:space:]]*"[^"]*"' "$json" | head -n1 | sed 's/.*:[[:space:]]*"//; s/"$//')"
  if [[ "$inst" != "$INSTANCIA" ]]; then
    echo "instalar-hijo: la licencia es de la instancia \"$inst\", no de \"$INSTANCIA\" (--instancia)." >&2
    exit "$EX_LICENCIA"
  fi
  if [[ "$dom" != "$DOMINIO" ]]; then
    echo "instalar-hijo: la licencia es del dominio \"$dom\", no de \"$DOMINIO\" (--dominio)." >&2
    exit "$EX_LICENCIA"
  fi
  echo "  licencia: firma valida, instancia y dominio coinciden con lo pedido"
}

verificar_licencia

# ─── El resto de lo que este paquete tiene que traer ────────────────────────
# Se comprueba TODO antes de tocar el servidor, igual que
# `provision-instancia.sh`: pararse a la mitad deja una maquina con roles
# creados y el entorno a medio escribir, que es el peor sitio para pararse
# porque parece hecha.
for t in "$SETUP_DROPLET" "$UPDATE_SH" "$RESPALDO_SH" "$MIGRAR_MJS" \
         "$TPL_APP" "$TPL_INST" "$TPL_NGINX_NORMAL" "$TPL_NGINX_SIN_LICENCIA" \
         "$TPL_LICENCIA_HTML"; do
  [[ -f "$t" ]] || { echo "instalar-hijo: falta $t en este paquete" >&2; exit "$EX_ENTORNO"; }
done

# ─── Lo que crea la base de datos se SOURCEA, no se copia ───────────────────
# `base-instancia.sh` es la UNICA definicion de los dos roles de Postgres, de
# la base, del esquema y de las migraciones. La comparte con
# `provision-instancia.sh`, que hace el mismo alta desde fuera por ssh. Este
# guion NACIO copiando ese bloque, y la deriva empezo en ese mismo commit
# (`CANAL`): escrita una vez, un arreglo de privilegios llega a los dos caminos
# o a ninguno. Mismo patron que `update.sh` con `respaldo.sh` (`update.sh:219`).
#
# No esta en la lista de arriba a proposito: a ese no le basta con existir, hay
# que poder sourcearlo, y su ausencia merece su propio mensaje. Un instalador
# que se inventara los privilegios de un rol no daria error: daria una
# instancia que sirve datos de quien no toca (R2 en
# `vault/06-Operacion/zonas-de-riesgo.md`).
#
# Va aqui --despues de validar los argumentos y de verificar la licencia, con
# el resto de lo que el paquete tiene que traer-- y no arriba: `--ayuda` tiene
# que contestar aunque el paquete este incompleto, y lo que escribe quien
# instala se revisa antes que los archivos que traemos nosotros. Mismo sitio que
# `update.sh:778`, que sourcea `respaldo.sh` despues de leer su configuracion.
#
# >>> Y la costura, dicha en voz alta: `SPACE_OS_BASE_INSTANCIA_SH` deja que el
# >>> ENTORNO elija que archivo se sourcea, o sea que quien pueda ponerle una
# >>> variable de entorno a este proceso puede ejecutar codigo suyo dentro de
# >>> el, como root en la maquina del cliente. Se acepta por el mismo motivo que
# >>> su hermana `SPACE_OS_RESPALDO_SH` (`update.sh:778`) --sin ella los
# >>> mutantes del arnes no pueden correr una copia del guion-- y no abre ninguna
# >>> puerta nueva: esto lo lanza a mano quien ya es root. Si algun dia lo lanza
# >>> un proceso menos privilegiado, esta linea es lo primero que hay que quitar.
BASE_INSTANCIA_SH="${SPACE_OS_BASE_INSTANCIA_SH:-$(dirname "${BASH_SOURCE[0]}")/base-instancia.sh}"
if [[ ! -f "$BASE_INSTANCIA_SH" ]]; then
  echo "instalar-hijo: falta $BASE_INSTANCIA_SH, que trae lo que crea la base de datos." >&2
  echo "               No se sigue sin el: los roles de Postgres se definen ahi" >&2
  echo "               una sola vez, y un rol con el privilegio equivocado no da" >&2
  echo "               error. Vuelve a armar el paquete de alta con ese archivo." >&2
  exit "$EX_ENTORNO"
fi
# shellcheck source=base-instancia.sh
. "$BASE_INSTANCIA_SH"

[[ -n "$REGISTRY" ]] || {
  echo "instalar-hijo: falta REGISTRY en el entorno (p. ej. registry.digitalocean.com/<nombre>)." >&2
  echo "               Va por entorno, no por argumento: no se quema en el repo." >&2
  exit "$EX_USO"
}
validar_valor_seguro "REGISTRY" "$REGISTRY"
if [[ "$CONFIRMAR" -eq 1 && -z "$REGISTRY_TOKEN" ]]; then
  echo "instalar-hijo: falta REGISTRY_TOKEN (de SOLO LECTURA) en el entorno para bajar la imagen." >&2
  exit "$EX_USO"
fi
[[ -n "$REGISTRY_TOKEN" ]] && validar_valor_seguro "REGISTRY_TOKEN" "$REGISTRY_TOKEN"

[[ -n "$PADRE_URL" ]] || {
  echo "instalar-hijo: falta PADRE_URL en el entorno (https://<dominio-del-padre>, sin barra final)." >&2
  echo "               De ahi sale FLOTA_REPORTE_URL, y sin ella la instancia no" >&2
  echo "               tiene a donde contar en que version se quedo cada noche." >&2
  exit "$EX_USO"
}
if ! [[ "$PADRE_URL" =~ ^https://[a-z0-9.-]+(:[0-9]+)?$ ]]; then
  echo "instalar-hijo: PADRE_URL '$PADRE_URL' no parece 'https://dominio', sin barra final." >&2
  exit "$EX_USO"
fi
validar_valor_seguro "PADRE_URL" "$PADRE_URL"

# ─── Root y Ubuntu 22.04, como setup-droplet.sh ─────────────────────────────
# Gateado por --confirmar, igual que todo lo demas: en seco, cualquiera puede
# leer el plan sin tener que hacerlo desde una maquina que ya es root.
if [[ "$CONFIRMAR" -eq 1 ]]; then
  if [[ "$EUID" -ne 0 ]]; then
    echo "instalar-hijo: hay que correr esto como root." >&2
    exit "$EX_ROOT"
  fi
  # shellcheck disable=SC1091
  . /etc/os-release 2>/dev/null || true
  if [[ "${VERSION_ID:-}" != "22.04" ]]; then
    echo "instalar-hijo: esta maquina no es Ubuntu 22.04 (VERSION_ID=${VERSION_ID:-desconocido})." >&2
    echo "               setup-droplet.sh se escribio para esa version: sus propios" >&2
    echo "               comentarios documentan fallos medidos contra droplets Ubuntu" >&2
    echo "               22.04 reales (setup-droplet.sh:27,40,142), no se probo contra otra." >&2
    exit "$EX_ROOT"
  fi
else
  echo "  $DRY_ETIQUETA se comprobaria: EUID=0 (root) y Ubuntu 22.04"
fi

# ============================================================================
#  El DNS, ANTES de tocar nada -- I9
# ----------------------------------------------------------------------------
#  Sin esto, todo el aprovisionamiento se hacia igual y era CERTBOT quien
#  reventaba al final, con la maquina ya montada y un intento de Let's
#  Encrypt gastado (limite: cinco por hora). Se comprueba aqui, de lectura
#  pura y sin tocar nada, y si el dominio no resuelve a ESTE droplet se para
#  con el registro exacto que falta -- mismo espiritu que `avanzarDns()` en
#  `apps/flota/avanzar.mjs`, que hace la misma comparacion para el alta
#  administrada.
# ============================================================================
comprobar_dns() {
  local ip_publica resueltos
  # La IP publica de ESTE droplet, desde el metadata service de
  # DigitalOcean: no depende de que ningun DNS resuelva todavia, y por eso
  # sirve como referencia. Si esta maquina no es un droplet de DigitalOcean
  # (por ejemplo, al ensayar este guion en otra maquina), el metadata no
  # contesta y la comprobacion se OMITE con aviso en vez de fallar -- no es
  # el problema que este guion existe para resolver.
  ip_publica="$(curl -s -m 5 http://169.254.169.254/metadata/v1/interfaces/public/0/ipv4/address 2>/dev/null || true)"
  if [[ -z "$ip_publica" ]]; then
    echo "  aviso: no se pudo leer la IP publica de este droplet (metadata de DigitalOcean no contesto); se omite la comprobacion de DNS." >&2
    return 0
  fi
  if ! command -v getent >/dev/null 2>&1; then
    echo "  aviso: no hay 'getent' en esta maquina; se omite la comprobacion de DNS." >&2
    return 0
  fi
  resueltos="$(getent hosts "$DOMINIO" 2>/dev/null | awk '{print $1}' | sort -u)"
  if [[ -z "$resueltos" ]]; then
    echo "" >&2
    echo "instalar-hijo: '$DOMINIO' todavia no resuelve a ninguna IP." >&2
    echo "               Falta un registro EN TU DNS antes de seguir:" >&2
    echo "" >&2
    echo "                 A    $DOMINIO    ->    $ip_publica" >&2
    echo "" >&2
    echo "               Apuntalo y espera a que propague (dig +short $DOMINIO tiene" >&2
    echo "               que devolver esa IP). Certbot falla si no resuelve, y Let's" >&2
    echo "               Encrypt limita a 5 intentos por hora." >&2
    exit "$EX_USO"
  fi
  if ! grep -qxF "$ip_publica" <<< "$resueltos"; then
    echo "" >&2
    echo "instalar-hijo: '$DOMINIO' resuelve a $(tr '\n' ' ' <<< "$resueltos")y no a $ip_publica (la IP de este droplet)." >&2
    echo "               Corrige el registro A en tu DNS antes de seguir:" >&2
    echo "" >&2
    echo "                 A    $DOMINIO    ->    $ip_publica" >&2
    echo "" >&2
    exit "$EX_USO"
  fi
  echo "  DNS: $DOMINIO resuelve a $ip_publica (esta maquina)"
  IP_DROPLET="$ip_publica"
}
IP_DROPLET=""
comprobar_dns

if [[ "$N_SPACES" -eq 0 ]]; then
  cat <<'AVISO'

  ################################################################
  #  ⚠️  SIN CREDENCIALES DE SPACES: ESTA INSTANCIA QUEDA SIN     #
  #      RESPALDO NI LOG FUERA DEL DROPLET                        #
  ################################################################

  No estan SPACES_KEY / SPACES_SECRET / SPACES_BUCKET en el entorno. La
  instancia se sirve igual -- una maquina a medias es peor que una
  servida sin respaldo remoto -- pero cada corrida del actualizador,
  cada noche, va a fallar ABIERTO al intentar subir el respaldo y el
  log, y va a decirlo en su propio registro. Si esto no fue a
  proposito, para y consigue las tres claves antes de --confirmar.

AVISO
fi

if [[ "$CONFIRMAR" -eq 0 ]]; then
  echo ""
  echo "  ############################################################"
  echo "  #  SIMULACION. No se toca nada.                            #"
  echo "  #  Para instalar de verdad, repite con --confirmar.        #"
  echo "  ############################################################"
fi

# ─── 1 · Base del servidor ──────────────────────────────────────────────────
paso "Base del servidor (Docker, PostgreSQL, nginx, certbot, ufw)"
ejecutar bash "$SETUP_DROPLET"
if [[ "$CON_EYES" -eq 1 ]]; then
  # Lo que tiene que llegar desde los equipos y no pasa por nginx: RTSP de la Pi
  # y la PC, medios WebRTC y el TURN (ver infra/eyes/docker-compose.yml).
  for regla in 8554/tcp 8189/udp 3478/tcp 3478/udp 49160:49200/udp; do
    ejecutar ufw allow "$regla"
  done
fi

# ─── 2 · Base de datos: DOS roles ───────────────────────────────────────────
# Las sentencias y su porque --NOBYPASSRLS en el rol de la aplicacion,
# BYPASSRLS en el de migracion-- viven en `base-instancia.sh`, que es la unica
# definicion y la comparten los dos caminos de alta. Aqui solo esta el COMO
# llegan a Postgres: en la propia maquina, no por ssh.
paso "Base de datos"

# M11: este instalador es de UN SOLO USO por droplet -- no se hizo
# idempotente a proposito (no hace falta: un droplet propio no se reinstala,
# se destruye y se crea de nuevo). Sin este chequeo, reejecutarlo muere en
# `create role ... ya existe`, un error de Postgres que no dice nada de lo
# que en verdad paso. Se detecta ANTES y se explica.
if [[ "$CONFIRMAR" -eq 1 ]]; then
  if sudo -u postgres psql -tAc "select 1 from pg_roles where rolname='spaces_app'" 2>/dev/null | grep -q '^1$'; then
    echo "" >&2
    echo "instalar-hijo: el rol 'spaces_app' ya existe en esta maquina: este" >&2
    echo "               instalador ya se corrio aqui antes." >&2
    echo "               Es de UN SOLO USO por droplet -- no reintenta ni compone" >&2
    echo "               sobre una instalacion previa. Si de verdad quieres" >&2
    echo "               reinstalar EN ESTA maquina, borra primero lo que quedo:" >&2
    echo "" >&2
    echo "                 sudo -u postgres psql -c 'drop database if exists spaces'" >&2
    echo "                 sudo -u postgres psql -c \"drop role if exists spaces_app\"" >&2
    echo "                 sudo -u postgres psql -c \"drop role if exists spaces_migrador\"" >&2
    echo "" >&2
    echo "               Y si el problema es la maquina entera, lo mas simple es" >&2
    echo "               destruir este droplet y crear uno nuevo." >&2
    exit "$EX_FALLA"
  fi
fi

CLAVE_APP="$(secreto)"
CLAVE_MIGRADOR="$(secreto)"
URL_MIGRADOR="$(url_migrador "$CLAVE_MIGRADOR")"

# El SQL entra a `psql` por la ENTRADA ESTANDAR, nunca por `-c`: un `-c` con
# la clave dentro queda en el argv de `psql`, visible para cualquier otro
# usuario de esta maquina mientras el proceso corre (I6). `printf` aqui es un
# builtin de bash -- no crea un proceso propio, asi que la clave nunca sale
# de la memoria de ESTE guion hasta que entra por la tuberia a `psql`.
#
# El `;` lo pone ESTE guion y no la receta: por la entrada estandar psql exige
# el terminador, y un `psql -c` --que es como las manda `provision-instancia.sh`--
# no lo necesita. El terminador es cosa del canal, no de la sentencia.
crear_rol_o_base() {
  local sql="$1" sql_oculto="$2"
  if [[ "$CONFIRMAR" -eq 1 ]]; then
    printf '%s;\n' "$sql" | sudo -u postgres psql -v ON_ERROR_STOP=1
  else
    printf '%s sudo -u postgres psql -v ON_ERROR_STOP=1   <<< "%s;"\n' "$DRY_ETIQUETA" "$sql_oculto"
  fi
}

# El segundo argumento es lo MISMO con la clave sustituida por `(oculta)`: es
# lo que se imprime en seco, y se compone con la misma funcion para que no
# pueda decir una cosa distinta de lo que se ejecuta.
crear_rol_o_base \
  "$(sql_crear_rol_app "$CLAVE_APP")" \
  "$(sql_crear_rol_app '(oculta)')"
crear_rol_o_base \
  "$(sql_crear_rol_migrador "$CLAVE_MIGRADOR")" \
  "$(sql_crear_rol_migrador '(oculta)')"
crear_rol_o_base \
  "$(sql_crear_base)" \
  "$(sql_crear_base)"

# ─── 3 · La llave publica de licencia ───────────────────────────────────────
paso "Llave publica de licencia"
ejecutar mkdir -p /opt/space-os
escribir /opt/space-os/space-os.pub 644 < "$LICENCIA_PUB_ORIGEN"

# ─── 4 · La licencia, ya verificada arriba ──────────────────────────────────
# MODO 644, Y NO 600. NO ES UN DESCUIDO: NO SE "ASEGURE" DE VUELTA.
#
# Una licencia NO ES UN SECRETO. Es una afirmacion firmada y publica --«este
# cliente tiene derecho a esto hasta esta fecha»--, y su valor esta en la FIRMA,
# no en que nadie la vea: el cliente puede abrirla y leer que se le concedio, y
# eso es parte del trato. La llave PUBLICA que la verifica se instala 644 por la
# misma razon, tres lineas mas arriba. Lo unico que nunca sale de nuestro lado
# es la llave PRIVADA, que no esta en esta maquina ni en este paquete.
#
# Y con 600 de root el mecanismo entero de aviso quedaba MUERTO, en silencio:
# el contenedor corre como `USER node` (`Dockerfile:145`) y el montaje
# `-v /etc/space-os/licencia:...:ro` conserva dueno y permisos del anfitrion.
# El `readFile` del layout (`apps/web/app/(app)/(shell)/layout.tsx`) daba
# EACCES, el `catch` lo convertia en `null`, y `null` es EL MISMO VALOR que
# «este es un hijo administrado y no tiene licencia». Resultado: los 30 dias de
# aviso y los 15 de gracia pasaban mudos y lo primero que veia el cliente era
# la pagina de vencimiento. No lo cazaba ningun gate, ningun log y ninguna
# prueba: un `600` en vez de un `644` deshacia el mecanismo sin que nada
# protestara.
paso "Licencia"
ejecutar mkdir -p /etc/space-os/licencia
# Los modos de los DIRECTORIOS, explicitos y no heredados del umask: un `644`
# dentro de un directorio `700` sigue siendo ilegible para el usuario del
# contenedor, y con el mismo fallo mudo de antes. `mkdir` aplica el umask de
# quien lo corre, y el de una sesion de root no lo elegimos nosotros.
# `/etc/space-os` guarda ademas `app.env` e `instancia.env`, que siguen en 600:
# un directorio atravesable no expone lo que hay dentro, solo deja llegar a lo
# que ya es legible.
ejecutar chmod 755 /etc/space-os /etc/space-os/licencia
escribir /etc/space-os/licencia/licencia.json 644 < "$LICENCIA_ORIGEN/licencia.json"
escribir /etc/space-os/licencia/licencia.firma 644 < "$LICENCIA_ORIGEN/licencia.firma"

# ─── 5 · Los dos archivos de entorno ────────────────────────────────────────
paso "Entorno"
BOOTSTRAP_TOKEN="$(secreto)"
ejecutar mkdir -p /etc/space-os

# `DOCKER_OPCIONES_APP` puede traer ya un valor en la plantilla (hoy
# `--network host`): se COMPONE con el, no se pisa. Montar el DIRECTORIO de la
# licencia y no el archivo suelto es lo que deja que una renovacion la vea el
# contenedor sin reiniciarlo -- un archivo montado ata el montaje a su inodo,
# y la licencia nueva quedaria invisible para siempre. Se lee en BASH, no con
# `sed`/`grep`+`sed` como antes: es texto de la plantilla (no un secreto), pero
# mantener un solo mecanismo de lectura de plantillas es mas simple de revisar.
VALOR_DOCKER_OPCIONES_APP=""
while IFS= read -r _linea_dopc; do
  _linea_dopc="${_linea_dopc%$'\r'}"  # ver el comentario sobre CRLF en reescribir_env_sourceado()
  if [[ "$_linea_dopc" == DOCKER_OPCIONES_APP=* ]]; then
    VALOR_DOCKER_OPCIONES_APP="${_linea_dopc#DOCKER_OPCIONES_APP=}"
    VALOR_DOCKER_OPCIONES_APP="${VALOR_DOCKER_OPCIONES_APP%\"}"
    VALOR_DOCKER_OPCIONES_APP="${VALOR_DOCKER_OPCIONES_APP#\"}"
    break
  fi
done < "$TPL_INST"
DOCKER_OPCIONES_APP_NUEVO="${VALOR_DOCKER_OPCIONES_APP} -v /etc/space-os/licencia:/etc/space-os/licencia:ro"

# El PADRE recibe el reporte saliente de esta instancia cada noche (F6.4) --
# es el mecanismo que sobrevive a que el cliente cierre `/api/version` desde
# fuera, que es SU derecho porque es SU servidor. Dejar esto vacio (como
# hacia la version anterior de este guion) renuncia a ese mecanismo sin
# decirlo (I8): la fila del panel quedaria dependiendo por completo de que
# el PADRE pueda ENTRAR a preguntar, que es justo lo que el reporte saliente
# existe para no necesitar.
FLOTA_REPORTE_URL_VALOR="$PADRE_URL/flota/reporte"

TMP_INST="$(mktemp)"
reescribir_env_sourceado "$TPL_INST" \
  "INSTANCIA=$INSTANCIA" \
  "DATABASE_URL=$URL_MIGRADOR" \
  "REGISTRY=$REGISTRY" \
  "REGISTRY_TOKEN=$REGISTRY_TOKEN" \
  "CANAL=$CANAL" \
  "DOCKER_OPCIONES_APP=$DOCKER_OPCIONES_APP_NUEVO" \
  "FLOTA_REPORTE_URL=$FLOTA_REPORTE_URL_VALOR" \
  ${SPACES_KEY:+"SPACES_KEY=$SPACES_KEY"} \
  ${SPACES_SECRET:+"SPACES_SECRET=$SPACES_SECRET"} \
  ${SPACES_BUCKET:+"SPACES_BUCKET=$SPACES_BUCKET"} \
  > "$TMP_INST"
{
  printf '\n'
  printf '# ─── Anadidas por instalar-hijo.sh (ADR 0032, tarea 8) ────────────────\n'
  printf '# No viven como VALORES ACTIVOS en la plantilla: su sola presencia\n'
  printf '# enciende un mecanismo (el apagado por licencia, el anclaje de dominio\n'
  printf '# de licencia_valida() en update.sh). La plantilla solo lleva DOMINIO\n'
  printf '# comentada, como documentacion.\n'
  printf 'DOMINIO="%s"\n' "$DOMINIO"
  printf 'LICENCIA_REQUERIDA="1"\n'
  # Con Space Eyes, la licencia la baja update.sh del padre en cada corrida
  # (ADR 0041, etapa 4): activar o desactivar el modulo es firmarla alla.
  if [[ "$CON_EYES" -eq 1 ]]; then printf 'LICENCIA_DEL_PADRE="1"\n'; fi
} >> "$TMP_INST"
escribir /etc/space-os/instancia.env 600 < "$TMP_INST"
rm -f "$TMP_INST"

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
  "BOOTSTRAP_TOKEN=$BOOTSTRAP_TOKEN" \
  "FLOTA_TOKEN=$FLOTA_TOKEN" \
  "CANAL=$CANAL" \
  "PANTALLA_CAMPOS_OCULTOS=$CAMPOS_OCULTOS_APP" \
  "PALETA=$PALETA_APP" \
  | escribir /etc/space-os/app.env 600
if [[ "$CON_EYES" -eq 1 ]]; then
  eyes_env "$TPL_EYES" "$INSTANCIA" "$DOMINIO" "${IP_DROPLET:-127.0.0.1}" \
    | escribir /etc/space-os/eyes.env 600
fi

# ─── 6 · Entrar al registro de imagenes, sin credenciales en la linea de
#         comandos ───────────────────────────────────────────────────────────
# `docker login --username "$TOKEN" --password-stdin` deja el TOKEN en el
# argv del proceso `docker login` mientras corre -- `--password-stdin` evita
# que la CONTRASENA viaje por argv, pero no dice nada del `--username` (I6).
# Se evita del todo escribiendo el credential store de Docker directamente:
# es exactamente lo que `docker login` hace por dentro, solo que sin pasar
# el secreto como argumento de ningun proceso. `base64` lo recibe por su
# ENTRADA ESTANDAR, nunca como argumento.
paso "Entrando al registro de imagenes"
REGISTRY_HOST="${REGISTRY%%/*}"
AUTH_B64="$(printf '%s:%s' "$REGISTRY_TOKEN" "$REGISTRY_TOKEN" | base64 -w0)"
ejecutar mkdir -p /root/.docker
{
  printf '{\n'
  printf '  "auths": {\n'
  printf '    "%s": { "auth": "%s" }\n' "$REGISTRY_HOST" "$AUTH_B64"
  printf '  }\n'
  printf '}\n'
} | escribir /root/.docker/config.json 600

# ─── 7 · Esquema y migraciones ──────────────────────────────────────────────
# No esta en la lista de pasos del brief, pero sin esto "primera corrida de
# update.sh" no tiene contra que base actualizar: `update.sh` migra una base
# que YA EXISTE, no la crea.
#
# La receta --el orden, el esquema base antes de las migraciones, y por que--
# vive en `base-instancia.sh` y es la misma que usa `provision-instancia.sh`.
# Aqui solo esta el COMO: se corre en ESTA maquina.
#
# Y se corre con `bash -c` porque esas recetas son lineas de shell: la primera
# lleva una REDIRECCION dentro, y una redireccion no cabe en un argv -- la
# interpreta un shell o no ocurre. Los valores que entran en la linea van
# entrecomillados por `citar()` en el origen, asi que un nombre de registro con
# un espacio o una comilla sigue siendo un dato y no parte del comando.
#
# `PGPASSWORD` va delante y NO dentro de la linea, igual que antes: la clave
# viaja por el entorno del proceso y nunca por el argv de nadie (I6).
paso "Esquema y migraciones"
IMAGEN="$(imagen_instancia "$REGISTRY" "$IMAGEN_NOMBRE" "$CANAL")"
ejecutar docker pull "$IMAGEN"
if [[ "$CONFIRMAR" -eq 1 ]]; then
  bash -c "$(cmd_volcar_esquema "$IMAGEN")"
  PGPASSWORD="$CLAVE_MIGRADOR" bash -c "$(cmd_aplicar_esquema)"
  bash -c "$(cmd_limpiar_esquema)"
  bash -c "$(cmd_migrar_instalacion_nueva "$IMAGEN" "$URL_MIGRADOR")"
else
  printf '%s docker run --rm %s cat /app/db/schema.sql > (esquema local) ; psql -f (esquema local)\n' "$DRY_ETIQUETA" "$IMAGEN"
  printf '%s docker run --rm --network host --env DATABASE_URL=(oculta) %s node scripts/migrar.mjs --instalacion-nueva\n' "$DRY_ETIQUETA" "$IMAGEN"
fi

# ─── 8 · Los dos sitios de nginx ────────────────────────────────────────────
# `update.sh` decide cual de los dos sirve con un enlace simbolico
# (`NGINX_SITIO_ACTIVO`), y sus rutas por omision derivan del DOMINIO:
#   normal        -> /etc/nginx/sites-available/$DOMINIO
#   sin-licencia  -> /etc/nginx/sites-available/$DOMINIO-sin-licencia.conf
#   activo        -> /etc/nginx/sites-enabled/$DOMINIO
# Y coinciden EXACTAMENTE con lo que instala `provision-instancia.sh:284-287`
# para el sitio normal -- las rutas de las dos herramientas coinciden, no hizo
# falta reconciliar nada.
#
# Los dos archivos de nginx necesitan el certificado para arrancar (referencian
# /etc/letsencrypt/live/$DOMINIO/), y el certificado es el ULTIMO paso: por eso
# el sitio SIN-LICENCIA se escribe ya con su contenido final (no se activa
# hasta que update.sh decida servirlo, y para entonces el certificado ya
# existe), y el sitio NORMAL se escribe con un vhost PROVISIONAL de solo HTTP
# que sirve el reto de ACME -- el mismo patron que `provision-instancia.sh`.
paso "nginx: sitio sin-licencia (contenido final)"
CONTACTO_SED="$(printf '%s' "$CONTACTO" | sed 's/[&/\]/\\&/g')"
DOMINIO_SED="$(printf '%s' "$DOMINIO" | sed 's/[&/\]/\\&/g')"
sustituir_y_verificar "$TPL_NGINX_SIN_LICENCIA" "/etc/nginx/sites-available/$DOMINIO-sin-licencia.conf" 644 \
  -e "s/__DOMINIO__/$DOMINIO_SED/g" -e "s/__CONTACTO__/$CONTACTO_SED/g"

paso "La pagina de licencia vencida"
ejecutar mkdir -p /var/www/space-os-licencia
# Se sustituyen los DOS marcadores en los TRES archivos, siempre, aunque uno de
# ellos no aparezca como placeholder funcional en este archivo en particular:
# `licencia-vencida.html` menciona `__DOMINIO__` dentro de un comentario HTML
# (documentacion sobre la convencion de `instancia-sin-licencia.conf.tpl`), y
# ese comentario sobrevive intacto en el HTML final. Sustituir ahi tambien
# evita que la comprobacion de "no quedo ningun marcador" (mas abajo) confunda
# una mencion de documentacion con un marcador de verdad sin sustituir -- sin
# aumentar el riesgo: sustituir un marcador que no esta no hace nada.
sustituir_y_verificar "$TPL_LICENCIA_HTML" /var/www/space-os-licencia/licencia-vencida.html 644 \
  -e "s/__DOMINIO__/$DOMINIO_SED/g" -e "s/__CONTACTO__/$CONTACTO_SED/g"

paso "nginx: sitio normal (provisional, solo HTTP, para el reto de ACME)"
ejecutar mkdir -p /var/www/html/.well-known/acme-challenge
cat <<NGINX | escribir "/etc/nginx/sites-available/$DOMINIO" 644
# Provisional: solo sirve el reto de ACME hasta que exista el certificado.
# Lo sustituye el paso de "certificado", mas abajo, con instancia.conf.tpl.
server {
  listen 80;
  listen [::]:80;
  server_name $DOMINIO;
  location /.well-known/acme-challenge/ { root /var/www/html; }
  location / { return 503 "instancia en aprovisionamiento\n"; }
}
NGINX
ejecutar ln -sfn "/etc/nginx/sites-available/$DOMINIO" "/etc/nginx/sites-enabled/$DOMINIO"
ejecutar bash -c "nginx -t && systemctl reload nginx"

# ─── 9 · El actualizador y su cron ──────────────────────────────────────────
# Tampoco esta en la lista del brief, pero es lo que instala
# `provision-instancia.sh:657-673` justo antes de "levantar la aplicacion", y
# sin `respaldo.sh` AL LADO de `update.sh` cada corrida del cron aborta
# (`update.sh` lo exige con EX_CONFIG). Sin este paso, "primera corrida de
# update.sh" no tiene que correr.
paso "Actualizador"
ejecutar mkdir -p /opt/space-os /var/log/space-os
escribir /opt/space-os/update.sh 750 < "$UPDATE_SH"
if [[ "$CON_EYES" -eq 1 ]]; then
  ejecutar mkdir -p /opt/space-os/eyes /etc/nginx/snippets
  while IFS=$'\t' read -r origen destino modo; do
    escribir "$destino" "$modo" < "$origen"
  done < <(eyes_archivos "$RAIZ")
  eyes_cron | escribir /etc/cron.d/space-os-eyes 644
fi
escribir /opt/space-os/respaldo.sh 750 < "$RESPALDO_SH"
escribir /opt/space-os/migrar.mjs 640 < "$MIGRAR_MJS"
cat <<'CRON' | escribir /etc/cron.d/space-os-update 644
# La instancia se actualiza SOLA. Nadie entra por ssh desde fuera a desplegar.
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

# ─── 10 · Primera corrida, sin esperar al cron ──────────────────────────────
# M8: a diferencia de `provision-instancia.sh` (que no aborta aqui porque el
# cron reintenta esa misma noche sin que nadie este mirando), este guion lo
# corre un CLIENTE, en vivo, delante de la pantalla (tarjeta, bloque B6). Que
# la aplicacion no levante y el guion siga de todos modos hacia el
# certificado es peor que pararse: el chequeo final fallaria igual, pero tres
# pasos y varios minutos despues, y por la misma razon que aqui ya se sabia.
paso "Levantando la aplicacion"
if [[ "$CONFIRMAR" -eq 1 ]]; then
  if /opt/space-os/update.sh; then
    echo "  la instancia ya sirve: no hay que esperar al cron de las 4:17"
    if [[ "$CON_EYES" -eq 1 ]]; then
      if /opt/space-os/update-eyes.sh; then
        echo "  Space Eyes ya sirve (los equipos entran por $DOMINIO)"
      else
        # La app ya sirve; Space Eyes lo reintenta el cron cada noche y su
        # registro dice por que.
        echo "  aviso: Space Eyes no levanto en la primera corrida: tail -40 /var/log/space-os/eyes.log" >&2
      fi
    fi
  else
    echo "" >&2
    echo "instalar-hijo: la primera corrida de update.sh fallo. La maquina quedo con" >&2
    echo "               Docker, PostgreSQL, la base y el entorno instalados, pero la" >&2
    echo "               aplicacion NO levanto. No se sigue al certificado sobre una" >&2
    echo "               aplicacion que no responde. Revisa:" >&2
    echo "                 tail -60 /var/log/space-os/update.log" >&2
    exit "$EX_FALLA"
  fi
else
  printf '%s /opt/space-os/update.sh\n' "$DRY_ETIQUETA"
  [[ "$CON_EYES" -eq 1 ]] && printf '%s /opt/space-os/update-eyes.sh\n' "$DRY_ETIQUETA"
fi

# ─── 11 · El certificado ────────────────────────────────────────────────────
# A diferencia de `provision-instancia.sh` (que se detiene aqui porque el
# owner todavia no aplico su DNS), este guion lo corre AHORA: `comprobar_dns`
# (arriba) ya confirmo que el dominio resuelve a esta maquina antes de llegar
# hasta aqui.
paso "Certificado"
# Un solo nombre aun con --con-eyes: los equipos entran por el MISMO dominio
# (infra/nginx/space-eyes.conf), sin subdominio aparte.
NOMBRES_CERT=(-d "$DOMINIO")
ejecutar certbot certonly --webroot -w /var/www/html -n --agree-tos --no-eff-email \
  -m "$CONTACTO" "${NOMBRES_CERT[@]}"

paso "Instalando el vhost con TLS"
# Los DOS marcadores, aqui tambien: `instancia.conf.tpl` no usa `__CONTACTO__`
# hoy, pero sustituirlo si algun dia aparece (por ejemplo en un comentario) no
# hace nada malo, y evita el mismo falso positivo que se encontro en
# `licencia-vencida.html`.
sustituir_y_verificar "$TPL_NGINX_NORMAL" "/etc/nginx/sites-available/$DOMINIO" 644 \
  -e "s/__DOMINIO__/$DOMINIO_SED/g" -e "s/__CONTACTO__/$CONTACTO_SED/g"
ejecutar bash -c "nginx -t && systemctl reload nginx"

paso "Comprobacion"
# Se COMPARA, no se imprime lo esperado y se sale 0 -- la leccion de
# `provision-instancia.sh` sobre comprobaciones que no comparan nada.
if [[ "$CONFIRMAR" -ne 1 ]]; then
  printf '%s curl https://%s/spaces-dooh/login/ (esperando 200)\n' "$DRY_ETIQUETA" "$DOMINIO"
else
  CODIGO_LOGIN="$(curl -s -o /dev/null -w '%{http_code}' "https://$DOMINIO/spaces-dooh/login/" || true)"
  echo "login $CODIGO_LOGIN"
  if [[ "$CODIGO_LOGIN" != "200" ]]; then
    echo "" >&2
    echo "instalar-hijo: el certificado quedo puesto y nginx sirve, pero la" >&2
    echo "               aplicacion NO responde (esperado 200, recibido '$CODIGO_LOGIN')." >&2
    echo "               Revisa: docker logs --tail 50 space-os" >&2
    exit "$EX_FALLA"
  fi
fi

# I10: en `--dry-run` este banner tiene que decir que no se hizo nada -- la
# version anterior decia "INSTALACION HECHA" tambien en seco, contradiciendo
# el propio aviso de mas arriba ("SIMULACION. No se toca nada."). M6: la URL
# del panel no se queda quemada aqui: sale de PADRE_URL, la misma variable
# que ya trajo FLOTA_REPORTE_URL.
if [[ "$CONFIRMAR" -eq 1 ]]; then
  cat <<FIN

╔══════════════════════════════════════════════════════════════════════╗
║  INSTALACION HECHA                                                    ║
╚══════════════════════════════════════════════════════════════════════╝

  El gate que cierra el alta no lo comprueba este guion: es que la fila de
  "$INSTANCIA" aparezca en $PADRE_URL/flota/ -- eso es lo que le cuenta a
  AS OOH que la instancia esta viva sin que nadie entre a mirarla.

FIN
else
  cat <<FIN

╔══════════════════════════════════════════════════════════════════════╗
║  SIMULACION TERMINADA — NO SE TOCO NADA                               ║
╚══════════════════════════════════════════════════════════════════════╝

  Todo lo de arriba es lo que este guion HARIA. Si el plan se ve bien,
  repite el mismo comando con --confirmar para instalar de verdad.

FIN
fi
