#!/usr/bin/env bash
# ============================================================================
#  entorno-instancia.sh — la configuracion de una instancia, escrita UNA vez.
# ----------------------------------------------------------------------------
#  QUE ES
#  Lo que decide COMO se escriben `app.env` e `instancia.env` en la maquina de
#  un cliente, y QUE valores se niega uno a escribir. Nada mas. Este archivo se
#  SOURCEA; no se ejecuta y no hace nada por si solo.
#
#    infra/scripts/provision-instancia.sh   nosotros creamos el servidor del
#                                           cliente y empujamos por ssh
#    infra/scripts/instalar-hijo.sh         el cliente pone su droplet y corre
#                                           el instalador DENTRO de la maquina
#
#  POR QUE EXISTE — el fallo que lo motivo, medido
#  Esto estuvo escrito UNA vez y en el guion equivocado. `instalar-hijo.sh`
#  (2026-09-11) entrecomillaba y validaba; `provision-instancia.sh` --el camino
#  por el que se dio de alta a los clientes que HAY-- escribia los dos archivos
#  con `sed` crudo: sin comillas y sin rechazar nada. Es la zona R7 de
#  `vault/06-Operacion/zonas-de-riesgo.md`.
#
#  El modo de fallo, que es lo que lo hace ROJO: `update.sh` hace `. "$CONF"`
#  sobre `instancia.env` (`update.sh:750`) como root, por cron, cada noche. Ese
#  archivo no es texto: es bash. Un valor con un espacio dentro y sin comillas
#  --`REGISTRY_TOKEN=tok canario`-- no es una asignacion, es `canario`
#  EJECUTADO con `REGISTRY_TOKEN=tok` en su entorno. No da error, no lo dice
#  nadie, y pasa en el servidor de un cliente. Medido el 2026-09-14: el arnes
#  puso un canario en el PATH y sourcear el archivo que el alta habia escrito
#  lo ejecuto.
#
#  Escrito una sola vez, un arreglo aqui llega a los dos caminos o a ninguno.
#  Es el mismo patron, y por el mismo motivo, que `base-instancia.sh` con los
#  privilegios de los roles de Postgres.
#
#  COMO ESTA ESCRITO — las dos reglas que no se rompen
#   1. SON DOS FUNCIONES DE ESCRITURA, NO UNA CON UN `if`. `instancia.env` lo
#      SOURCEA bash y sus valores van ENTRECOMILLADOS; `app.env` lo lee Docker
#      como `--env-file` y van TAL CUAL, porque Docker no interpreta las
#      comillas: se las queda DENTRO del valor. Unirlas "para simplificar" es
#      exactamente como nacio el defecto que dejaba una instancia servida y sin
#      poder actualizarse jamas. NO SE VUELVAN A UNIR.
#   2. LAS COMILLAS Y LA VALIDACION SON COMPLEMENTARIAS, no alternativas. Las
#      comillas atrapan el espacio; no atrapan una comilla doble (que las
#      cierra) ni `$`/backtick (que se expanden DENTRO de ellas). Por eso todo
#      lo que llega a estas funciones tiene que haber pasado antes por
#      `validar_valor_seguro()` en el llamador.
#
#  Quien lo sourcea le pone nombre a sus mensajes con `ENTORNO_GUION`, para que
#  el operador lea el nombre del guion que corrio y no el de este archivo.
# ============================================================================

ENTORNO_GUION="${ENTORNO_GUION:-alta}"

# Rechaza un valor que un archivo SOURCEADO por bash (`instancia.env`,
# `app.env`, via `update.sh`) no puede llevar sin riesgo: comillas dobles,
# `$`, un backtick o una barra invertida bastan para que una asignacion se
# convierta en codigo que se ejecuta como root la proxima vez que el cron
# corra `update.sh` a las 4:17. Documentado en CLAUDE.md, y ya paso una vez
# con un espacio sin comillas -- esto va mas lejos que comillas: rechaza en
# vez de intentar escapar, porque escapar a mano este conjunto es como se
# llega al defecto de `sed` que esta misma ronda encontro (M1).
validar_valor_seguro() {
  local etiqueta="$1" valor="$2"
  case "$valor" in
    *'"'*|*'$'*|*'`'*|*'\'*)
      echo "$ENTORNO_GUION: $etiqueta trae un caracter que no se puede escribir con seguridad" >&2
      echo "  en un archivo que \`update.sh\` sourcea (comillas dobles, \$," >&2
      echo "  backtick o barra invertida). No se adivina que se quiso decir:" >&2
      echo "  se rechaza." >&2
      exit "${EX_USO:-64}"
      ;;
  esac
  if [[ "$valor" == *$'\n'* ]]; then
    echo "$ENTORNO_GUION: $etiqueta trae un salto de linea. No se escribe." >&2
    exit "${EX_USO:-64}"
  fi
}


# Reescribe una plantilla de entorno linea por linea, EN BASH -- nunca con
# `sed`. Dos razones, las dos de esta ronda de correccion:
#   1. `sed -e "s#...#$VALOR#"` pasa el VALOR como parte del propio programa
#      de `sed`, y ese programa es un argumento de linea de comandos: un
#      token queda en el `ps` de esta maquina mientras `sed` corre (I6).
#   2. Un valor con `&`, `/` o una barra invertida CORROMPE la sustitucion
#      -- son caracteres especiales del lado derecho de un `s///` -- y un
#      token de DigitalOcean o de Spaces puede traer cualquiera de los tres
#      sin que nadie lo note hasta que la instancia no arranca (M1, medido
#      por el revisor: `ab&cd` quedaba escrito como `abREGISTRY_TOKEN=cd`).
# Una funcion de bash no genera un proceso nuevo (no hay `exec` de por
# medio), asi que los valores tampoco aparecen en NINGUN `ps` al pasarlos
# como argumentos de esta funcion, y la comparacion de cadenas no interpreta
# nada del valor: es texto literal, siempre.
#
# HASTA la tarea 11 esto era UNA sola funcion para los DOS archivos que se
# escriben abajo, y siempre ENTRECOMILLABA el valor. Eso rompia `app.env`:
# nadie lo sourcea, lo lee Docker como `--env-file`, y `update.sh` ya traia
# escrito por que se lee asi (`update.sh:1427-1430`): *"Formato --env-file de
# docker: CLAVE=valor, sin comillas ni export. Por eso se lee con grep y no
# con '.': sourcearlo interpretaria las comillas de otra manera que docker, y
# ahi es donde nacen las diferencias invisibles."* Docker no las quita: se
# las queda DENTRO del valor. Con eso, `url_de_env_app()` (grep+cut, sin
# sourcear -- el mismo motivo de arriba) leia el `DATABASE_URL` de `app.env`
# CON las comillas puestas, `update.sh:1440-1443` lo comparaba contra el de
# `instancia.env` (que si se sourcea, y sale SIN comillas), los dos destinos
# no coincidian nunca, y el cron paraba con `EX_CONFIG` en su primera corrida:
# la instancia quedaba servida pero sin poder actualizarse jamas.
#
# La regla, en una frase: UN archivo, UN parser. Por eso hay DOS funciones, no
# una con un `if`: `instancia.env` la SOURCEA bash (`update.sh` hace
# `. "$CONF"`) y sus valores TIENEN que ir entrecomillados, o un valor con un
# espacio ejecuta su segunda palabra como root cada noche (I7, documentado en
# CLAUDE.md). `app.env` lo lee Docker y sus valores van TAL CUAL: Docker no
# interpreta comillas, las conserva como parte del dato. NO SE VUELVAN A
# UNIR "para simplificar" -- es exactamente asi como nacio este defecto.
#
# Las dos siguen recibiendo solo valores que ya pasaron por
# `validar_valor_seguro()` en el llamador: que un valor vaya sin comillas en
# `app.env` no lo hace seguro por si mismo -- lo hace seguro que ya se haya
# rechazado antes lo que no puede llevar. Y el peligro cambia de FORMA en un
# `--env-file`: no hay ejecucion de palabras (no lo sourcea nadie), pero un
# SALTO DE LINEA dentro de un valor inventa una variable nueva -- por eso
# `validar_valor_seguro()` lo rechaza tambien, antes de que el valor llegue
# a cualquiera de las dos funciones.
reescribir_env_sourceado() {
  local plantilla="$1"; shift
  local linea clave valor par encontrado
  while IFS= read -r linea || [[ -n "$linea" ]]; do
    # Si la plantilla trae CRLF (medido: un checkout de Windows con
    # `core.autocrlf=true` deja `infra/env/*.example` asi, aunque el
    # repositorio guarda LF), `read -r` solo quita el `\n` y el `\r` se queda
    # pegado al final de la linea. Sin esto, la comparacion de clave sigue
    # funcionando (el `\r` cae DESPUES del `=`), pero el VALOR que se
    # preserva de una linea sin reemplazo arrastraria el `\r`, y quien lea el
    # archivo instalado veria un caracter invisible al final de cada linea
    # asi. Se quita aqui, una sola vez, en vez de en cada sitio que use esta
    # funcion.
    linea="${linea%$'\r'}"
    if [[ "$linea" =~ ^([A-Z_][A-Z0-9_]*)= ]]; then
      clave="${BASH_REMATCH[1]}"
      encontrado=0
      for par in "$@"; do
        if [[ "$par" == "$clave="* ]]; then
          valor="${par#*=}"
          encontrado=1
          break
        fi
      done
      if [[ "$encontrado" -eq 1 ]]; then
        printf '%s="%s"\n' "$clave" "$valor"
        continue
      fi
    fi
    printf '%s\n' "$linea"
  done < "$plantilla"
}

# Hermana de la de arriba, para `app.env`. MISMO recorrido linea por linea,
# MISMA plantilla, MISMA razon para estar escrita en bash y no con `sed` --
# la unica diferencia, y la que tiene que quedarse asi, es que el valor
# sustituido va SIN comillas: son dos parsers de dos formatos distintos, y
# unificarlos es el defecto que esta funcion existe para no repetir (ver el
# comentario de arriba).
reescribir_env_docker() {
  local plantilla="$1"; shift
  local linea clave valor par encontrado
  while IFS= read -r linea || [[ -n "$linea" ]]; do
    linea="${linea%$'\r'}"
    if [[ "$linea" =~ ^([A-Z_][A-Z0-9_]*)= ]]; then
      clave="${BASH_REMATCH[1]}"
      encontrado=0
      for par in "$@"; do
        if [[ "$par" == "$clave="* ]]; then
          valor="${par#*=}"
          encontrado=1
          break
        fi
      done
      if [[ "$encontrado" -eq 1 ]]; then
        printf '%s=%s\n' "$clave" "$valor"
        continue
      fi
    fi
    printf '%s\n' "$linea"
  done < "$plantilla"
}


# ─── Campos ocultos del alta de pantalla (CAMPOS-PANTALLA, 2026-11-11) ──────
# Se eligen AL INSTALAR, con `--ocultar-campos-pantalla a,b,c`, y acaban en
# `app.env` como `PANTALLA_CAMPOS_OCULTOS=`. Decision del dueno: cada empresa
# quita del formulario «Nueva pantalla» lo que no usa, solo en la instalacion;
# despues es editar `app.env` y recrear el contenedor. `update.sh` no lo toca.
#
# La lista es la MISMA que `apps/web/lib/campos-pantalla.ts`
# (`CAMPOS_PANTALLA`), y una prueba de alla lee esta linea. El nombre no esta:
# identifica la pantalla y el servidor lo exige siempre.
CAMPOS_PANTALLA="arrendador direccion exhibicion ubicacion tipo estado resolucion caras modalidades slots vision tarifa precio-m2 imagen distrito medidas iluminado comercializacion network cms"

# Deja en `CAMPOS_OCULTOS_APP` la lista limpia («ubicacion,imagen») o PARA el
# alta si trae un nombre que la aplicacion no conoce. Variable global y no
# `$(...)`, por lo mismo que `validar_paleta`: un `exit` en una subshell no
# pararia nada.
validar_campos_ocultos() {
  local v="${1,,}" c limpio=""
  v="${v//[[:space:]]/}"
  CAMPOS_OCULTOS_APP=""
  [[ -z "$v" ]] && return 0
  local IFS=','
  for c in $v; do
    [[ -z "$c" ]] && continue
    if [[ " $CAMPOS_PANTALLA " != *" $c "* ]]; then
      echo "$ENTORNO_GUION: --ocultar-campos-pantalla: '$c' no es un campo que se pueda ocultar." >&2
      echo "  Valen: ${CAMPOS_PANTALLA// /, }. El nombre de la pantalla no se oculta nunca." >&2
      exit "${EX_USO:-64}"
    fi
    [[ ",$limpio," == *",$c,"* ]] || limpio="${limpio:+$limpio,}$c"
  done
  CAMPOS_OCULTOS_APP="$limpio"
}

# ─── La paleta de color de la instancia (PALETA-01, 2026-11-10) ─────────────
# Se elige AL INSTALAR, con `--paleta`, y acaba en `app.env` como `PALETA=`.
# Decision del dueno: el color no se cambia desde la aplicacion; cambiarlo
# despues es editar `app.env` en el servidor y recrear el contenedor.
#
# La lista es la MISMA que `apps/web/lib/apariencia.ts` (`PALETAS`), y una
# prueba de alla lee este archivo para que no se separen: si el alta aceptara
# un nombre que la aplicacion no conoce, la instancia nacería azul sin avisar.
color_de_paleta() {
  case "$1" in
    azul) printf '%s' '#0a66ff' ;;
    verde) printf '%s' '#12805c' ;;
    morado) printf '%s' '#6d28d9' ;;
    naranja) printf '%s' '#c2410c' ;;
    vino) printf '%s' '#9f1239' ;;
    grafito) printf '%s' '#27272a' ;;
    *) return 1 ;;
  esac
}

# Deja en `PALETA_APP` el valor que se escribe en `app.env`, o PARA el alta.
# Variable global y no `$(...)`: un `exit` dentro de una subshell solo cerraria
# la subshell, y el alta seguiria con una paleta vacia sin decir nada.
#
# Un color propio se acepta solo con contraste >= 4.5:1 contra el blanco
# (WCAG AA): es el fondo de los botones con texto blanco y el texto de los
# enlaces. La aplicacion hace la misma cuenta y cae al azul si no se cumple;
# aqui se rechaza ANTES, para que quien instala lo lea y no lo descubra en
# el log del contenedor.
validar_paleta() {
  local v="${1,,}" hex r g b c
  v="${v//[[:space:]]/}"
  PALETA_APP=""
  [[ -z "$v" ]] && return 0
  if color_de_paleta "$v" >/dev/null; then PALETA_APP="$v"; return 0; fi
  if [[ "$v" =~ ^#?([0-9a-f]{6})$ ]]; then
    hex="${BASH_REMATCH[1]}"
  elif [[ "$v" =~ ^#?([0-9a-f])([0-9a-f])([0-9a-f])$ ]]; then
    hex="${BASH_REMATCH[1]}${BASH_REMATCH[1]}${BASH_REMATCH[2]}${BASH_REMATCH[2]}${BASH_REMATCH[3]}${BASH_REMATCH[3]}"
  else
    echo "$ENTORNO_GUION: --paleta '$1' no vale: tiene que ser azul, verde, morado, naranja, vino, grafito" >&2
    echo "  o un color #rrggbb (por ejemplo #1e3a8a)." >&2
    exit "${EX_USO:-64}"
  fi
  r=$((16#${hex:0:2})); g=$((16#${hex:2:2})); b=$((16#${hex:4:2}))
  c="$(awk -v r="$r" -v g="$g" -v b="$b" '
    function lin(x) { x = x / 255; return (x <= 0.03928) ? x / 12.92 : ((x + 0.055) / 1.055) ^ 2.4 }
    BEGIN { l = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); printf "%.2f", 1.05 / (l + 0.05) }')"
  if awk -v c="$c" 'BEGIN { exit !(c < 4.5) }'; then
    echo "$ENTORNO_GUION: --paleta '#$hex' no se lee: contraste $c:1 con el blanco y hace falta 4.5:1." >&2
    echo "  Con ese color los botones y los enlaces quedarian ilegibles. Elige uno mas oscuro." >&2
    exit "${EX_USO:-64}"
  fi
  PALETA_APP="#$hex"
}


# ─── La zona horaria (D7 del dueno, 2026-12-04; ADR 0054) ──────────────────
# La ponemos NOSOTROS al instalar, a peticion del cliente, con
# `--zona-horaria <IANA>`. Va a DOS sitios y los dos hacen falta:
#   · `TZ` en `app.env`: como lee la aplicacion las fechas de campanas y
#     facturacion (`infra/env/app.env.example`, «Zona horaria»).
#   · la del SISTEMA (`timedatectl`): el cron de las 4:17 y el respaldo de las
#     3:41 corren a la hora del sistema, y un droplet de DigitalOcean nace en
#     UTC. Sin esto, «de madrugada» para un cliente en Mexico eran las 22:17 del
#     dia anterior: un corte de servicio en horario de trabajo (H19 de la
#     revision del manual, 04/12).
#
# Solo se valida la FORMA aqui (Area/Ciudad, o UTC), sin espacios, puntos ni
# barras invertidas: el valor acaba en `app.env` y en la linea de un
# `timedatectl`. Que la zona EXISTA lo dice la maquina destino
# (`/usr/share/zoneinfo/<zona>`), y cada guion lo comprueba ahi antes de tocar
# nada -- en la maquina del operador puede no haber base de zonas.
validar_zona_horaria() {
  local z="${1:-}"
  if ! [[ "$z" =~ ^(UTC|[A-Za-z]+(/[A-Za-z0-9_+-]+){1,2})$ ]]; then
    echo "$ENTORNO_GUION: --zona-horaria '$z' no es una zona IANA (Area/Ciudad, p. ej. America/Mexico_City, o UTC)." >&2
    echo "  Se lista en cualquier Ubuntu con: timedatectl list-timezones" >&2
    exit "${EX_USO:-64}"
  fi
}


# ─── El cron del respaldo diario (D6 del dueno, 2026-12-04; ADR 0054) ──────
# Las dos altas lo instalan, y lo escriben con ESTA funcion y no a mano: es la
# misma leccion que `base-instancia.sh`. Hasta el 04/12 ningun guion de alta lo
# ponia y una instancia nueva solo se respaldaba fuera del droplet cuando
# llegaba una version -- en modo `aprobacion`, eso podia ser nunca (H6). La
# linea es la que uso la mudanza de g500 (guia 30, §4.4).
#
# 3:41 a proposito: ANTES del update de las 4:17, asi el respaldo de esa noche
# ya esta fuera si un release sale mal. Es hora del SISTEMA, por eso la zona
# horaria de arriba se pone tambien en el sistema.
cron_respaldo_diario() {
  cat <<'CRON'
# Los datos salen del droplet TODOS LOS DIAS (respaldo-diario.sh). Lo instala
# el alta desde el 2026-12-04 (ADR 0054); antes solo habia respaldo cuando
# llegaba una version nueva. Hora del sistema: ver la zona horaria del alta.
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
41 3 * * * root /opt/space-os/respaldo-diario.sh >> /var/log/space-os/cron.log 2>&1
CRON
}
