#!/usr/bin/env bash
# ============================================================================
#  pruebas-update.sh — el arnes de `update.sh`, en el repositorio.
# ----------------------------------------------------------------------------
#  Por que existe en vez de un parrafo diciendo "se probo": la primera version
#  de `update.sh` venia con un README que afirmaba "18 escenarios y 58
#  comprobaciones" y esos escenarios NO estaban en ningun sitio. Nadie podia
#  repetirlos, y cuando la auditoria los reconstruyo aparecieron dos mutantes
#  que el arnes original no cazaba. Una afirmacion que no se puede repetir no es
#  una verificacion: es una promesa.
#
#  Uso:
#    bash infra/scripts/pruebas-update.sh              # los escenarios
#    bash infra/scripts/pruebas-update.sh --mutantes   # ademas, que MUERDEN
#
#  No sale a la red, no habla con Docker, no toca ninguna base. Monta dobles
#  POSIX de `docker`, `curl`, `flock`, `sleep`, `pg_dump` y `pg_restore` en un PATH
#  propio y observa que se les pide. Corre en cualquier sitio con bash.
#
#  Los dobles son FIELES en un punto que importa: si no ven `DATABASE_URL` en
#  su entorno, fallan como fallaria el runner de verdad. Eso es lo que convierte
#  "quitar el `export DATABASE_URL`" en un rojo y no en un cambio invisible.
# ============================================================================
set -uo pipefail

RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
GUION="${GUION_UPDATE:-$RAIZ/infra/scripts/update.sh}"

ESCENARIOS=0
COMPROBACIONES=0
FALLOS=0
ESCENARIO_ACTUAL=''

# La cadena marcadora de la contrasena. TODA credencial de TODO escenario la
# lleva dentro —la del `userinfo`, la de la consulta y la frase de la llave del
# certificado—, y `limpiar` afirma, escenario por escenario, que NO aparece en
# el argv de ninguna llamada doblada.
#
# Por que hacia falta: hasta el 19/08 este arnes probaba codificacion por
# codificacion —`?password=`, `?sslpassword=`, `?PASSWORD=`— y por eso se le
# escaparon TRES seguidas: `?%70assword=`, `?passwor%64=` y
# `?%70%61%73%73%77%6f%72%64=`, las tres aceptadas por libpq 16 y por
# `pg-connection-string` 2.14.0 (medido). Una lista negra sobre un espacio de
# nombres que se decodifica no se puede demostrar completa: siempre queda otra
# codificacion. Esta afirmacion GLOBAL cierra la clase del lado de las pruebas,
# igual que reconstruir la conexion la cierra del lado del codigo.
MARCA_CLAVE='M4RCA-DE-LA-CLAVE'

bien() { COMPROBACIONES=$((COMPROBACIONES + 1)); }
mal() {
  COMPROBACIONES=$((COMPROBACIONES + 1))
  FALLOS=$((FALLOS + 1))
  printf '    ROJO [%s] %s\n' "$ESCENARIO_ACTUAL" "$1"
}

# ─── Los dobles ────────────────────────────────────────────────────────────
montar_dobles() {
  mkdir -p "$BIN"

  cat >"$BIN/docker" <<'FIN'
#!/usr/bin/env bash
printf 'docker %s\n' "$*" >>"$REG_LLAMADAS"
todo="$*"
# Lo que un `docker run --env DATABASE_URL` recibe DE VERDAD: el valor del
# entorno del proceso, o nada si nadie lo exporto.
case "$todo" in *"--env DATABASE_URL"*) printf '%s\n' "${DATABASE_URL-<NO-EXPORTADA>}" >>"$REG_DBURL" ;; esac
sub="$1"; shift
case "$sub" in
  pull)
    printf 'pull de %s\n' "$1"
    # Cuantas veces se ha pedido el pull: `D_PULL_FALLA` falla siempre;
    # `D_PULL_FALLA_VECES=2` falla las dos primeras y a la tercera va bien, que
    # es la red intermitente que F3.8 existe para aguantar.
    n=$(cat "$REG_PULL_N" 2>/dev/null || echo 0); n=$((n + 1))
    printf '%s' "$n" >"$REG_PULL_N"
    [ "${D_PULL_FALLA:-0}" = 1 ] && exit 1
    [ "$n" -le "${D_PULL_FALLA_VECES:-0}" ] && exit 1
    exit 0 ;;
  image)
    shift  # "inspect"
    fmt=''; ref=''
    while [ $# -gt 0 ]; do
      case "$1" in --format) fmt="$2"; shift 2 ;; *) ref="$1"; shift ;; esac
    done
    viejo=0
    [ -n "${D_ID_CONTENEDOR:-}" ] && [ "$ref" = "${D_ID_CONTENEDOR:-}" ] && viejo=1
    case "$fmt" in
      # `${D_DIGEST-…}` SIN los dos puntos, a diferencia de sus vecinas: con
      # `:-`, un `D_DIGEST=''` volveria a dar el digest de siempre y seria
      # imposible montar "la imagen no trae RepoDigest" (E144). Es la misma
      # trampa que `PULL_ESPERAS` costo descubrir el 20/08, aqui a proposito.
      *RepoDigests*) [ "$viejo" = 1 ] && printf '%s\n' "${D_DIGEST_VIEJO:-reg/space-os@sha256:viejo}" || printf '%s\n' "${D_DIGEST-reg/space-os@sha256:nuevo}" ;;
      *Config.Env*)  [ "$viejo" = 1 ] && printf 'SPACE_OS_VERSION=%s\n' "${D_VERSION_VIEJA:-v0.4.1}" || printf 'SPACE_OS_VERSION=%s\n' "${D_VERSION:-v0.4.2}" ;;
      *) printf '%s\n' "${D_ID_IMAGEN:-sha256:nueva}" ;;
    esac
    exit 0 ;;
  ps)
    # H3 (revision 04/12): `docker ps -a` es como update.sh pregunta si HAY
    # contenedor, porque distingue «no hay» (sale 0, vacio) de «no se pudo
    # preguntar» (sale != 0). `docker inspect` sale 1 en los dos casos.
    [ "${D_PS_FALLA:-0}" = 1 ] && { echo 'Cannot connect to the Docker daemon'; exit 1; }
    # Con nombre: `space-os-anterior` (H7) existe solo si el escenario lo
    # monta; `space-os` existe si hay `D_ID_CONTENEDOR`.
    case "$*" in
      *anterior*) [ "${D_ANTERIOR_EXISTE:-0}" = 1 ] && printf 'c0ntened0ranterior\n' ;;
      *) [ -n "${D_ID_CONTENEDOR:-}" ] && printf 'c0ntened0r\n' ;;
    esac
    exit 0 ;;
  inspect)
    # `--format '{{.State.Running}}'` es del apagado (tarea 5, ronda 2): sin
    # distinguirlo del resto, cualquier `docker inspect` (incluido el que ya
    # usaba `id_del_contenedor` con `.Image`) devolveria siempre
    # `D_ID_CONTENEDOR`, y nunca se podria montar "el contenedor existe pero
    # esta parado".
    fmt=''
    while [ $# -gt 0 ]; do
      case "$1" in --format) fmt="$2"; shift 2 ;; *) shift ;; esac
    done
    [ -n "${D_ID_CONTENEDOR:-}" ] || exit 1
    case "$fmt" in
      *State.Running*)
        if [ "${D_CONTENEDOR_PARADO:-0}" = 1 ]; then printf 'false\n'; else printf 'true\n'; fi ;;
      *) printf '%s\n' "$D_ID_CONTENEDOR" ;;
    esac
    exit 0 ;;
  run)
    case "$todo" in
      *--detach*)
        [ "${D_RUN_FALLA:-0}" = 1 ] && { echo 'no se pudo crear el contenedor'; exit 125; }
        # Hay contenedor sirviendo otra vez: la aplicacion vuelve a contestar.
        rm -f "$REG_PARADO"
        printf '%s\n' "${D_NUEVO_ID:-c0ntened0rnuev0}"
        exit 0 ;;
      *"node -e"*)
        [ "${D_RUNNER_EN_IMAGEN:-0}" = 1 ] && exit 0
        exit 1 ;;
      *"scripts/migrar.mjs"*)
        if [ -z "${DATABASE_URL:-}" ]; then
          echo 'ERROR migrar: falta DATABASE_URL. Sin ella no se sabe a que base migrar.'
          exit 1
        fi
        case "$todo" in
          *--pendientes*)
            printf '%s\n' "${D_PENDIENTES_SALIDA:-67 pendientes (66 de esquema, 1 de datos). Aplicadas: 0. Nada se aplico: --pendientes solo lista.}"
            exit "${D_PENDIENTES_CODIGO:-0}" ;;
        esac
        # El respaldo puede DESAPARECER entre el `pg_dump` y la vuelta atras:
        # un disco que se llena, o una poda mal escrita —el H1 de F3.7 ordenaba
        # por NOMBRE y borraba justo el dump de la corrida en marcha—. Se
        # provoca aqui porque es el ultimo punto en el que el update ya no puede
        # volver a respaldar y todavia le queda una vuelta atras por delante.
        if [ -n "${D_BORRAR_RESPALDOS_EN:-}" ]; then rm -f "$D_BORRAR_RESPALDOS_EN"/*.dump; fi
        [ -n "${D_MIGRAR_SALIDA:-}" ] && printf '%s\n' "$D_MIGRAR_SALIDA"
        exit "${D_MIGRAR_CODIGO:-0}" ;;
      *SPACE_OS_CORRIDA*)
        # La sonda de estado+decision del ADR 0037 (tarea 5): guion por stdin,
        # igual que la huella. Se distingue por el `--env` que solo ella lleva
        # -- no por el CONTENIDO del guion, que este doble no mira.
        cat >/dev/null
        # Lo que la sonda RECIBE sobre el contenedor del anfitrion (D1, ADR
        # 0054): solo si viaja con `--env` -- igual que DATABASE_URL, un valor
        # exportado que no se pasa al contenedor no llega a `node`, y el doble
        # no puede fingir que si.
        case "$todo" in
          *"--env SPACE_OS_HAY_CONTENEDOR"*) printf '%s\n' "${SPACE_OS_HAY_CONTENEDOR-<NO-EXPORTADA>}" >>"$REG_HAY_CONTENEDOR" ;;
          *) printf '<SIN-ENV>\n' >>"$REG_HAY_CONTENEDOR" ;;
        esac
        if [ -z "${DATABASE_URL:-}" ]; then
          echo 'estado: no se pudo conectar (falta DATABASE_URL)'
          exit 9
        fi
        n=$(cat "$REG_ESTADO_N" 2>/dev/null || echo 0); n=$((n + 1))
        printf '%s' "$n" >"$REG_ESTADO_N"
        var="D_ESTADO_$n"
        valor="${!var:-}"
        [ -n "$valor" ] || valor="${D_ESTADO_1:-sin-tabla - -}"
        case "$valor" in
          FALLA) echo 'estado: no se pudo leer la base'; exit 9 ;;
        esac
        printf 'ESTADO %s\n' "$valor"
        # Sin tabla no hay decision que tomar -- el bloque «2b» de update.sh
        # ni siquiera mira una linea DECISION en ese caso.
        case "$valor" in
          'sin-tabla '*) ;;
          *)
            dvar="D_DECISION_$n"
            dvalor="${!dvar:-}"
            [ -n "$dvalor" ] || dvalor="${D_DECISION_1:-no esperando-aprobacion}"
            printf 'DECISION %s\n' "$dvalor" ;;
        esac
        exit 0 ;;
      *SPACE_OS_VERSION_DISPONIBLE*)
        # `marcar_instalado()`: la escritura de "instalado" al cerrar un
        # update real (ADR 0037, tarea 5). Solo escribe, no lee -- por eso no
        # comparte contador con la sonda de estado.
        cat >/dev/null
        [ "${D_INSTALADO_CODIGO:-0}" = 0 ] || { echo 'instalado: no se pudo escribir'; exit 9; }
        # LA TABLA PUEDE NO EXISTIR TODAVIA CUANDO SE VA A MARCAR, y el doble
        # tiene que poder decirlo: desde el defecto medido en DEMO el 22/09 el
        # propio `guion_instalado` pregunta por `to_regclass` en la MISMA
        # conexion en la que escribiria. Por omision este doble contesta lo
        # mismo que la sonda de estado de este escenario -- si aquella dijo
        # `sin-tabla`, esta tampoco la ve --, y `D_TABLA_TRAS_MIGRAR=1` monta
        # el caso que lo motivo todo: la tabla NO existia cuando se decidio y
        # la CREO la migracion de esta misma corrida.
        if [ "${D_TABLA_TRAS_MIGRAR:-0}" != 1 ]; then
          case "${D_ESTADO_1:-sin-tabla - -}" in
            'sin-tabla '*) printf 'INSTALADO sin-tabla\n'; exit 0 ;;
          esac
        fi
        printf 'INSTALADO ok\n'
        exit 0 ;;
      *)
        # La sonda de huella: guion por stdin, que hay que consumir.
        cat >/dev/null
        if [ -z "${DATABASE_URL:-}" ]; then
          echo 'huella: no se pudo conectar (falta DATABASE_URL)'
          exit 9
        fi
        n=$(cat "$REG_HUELLA_N" 2>/dev/null || echo 0); n=$((n + 1))
        printf '%s' "$n" >"$REG_HUELLA_N"
        var="D_HUELLA_$n"
        valor="${!var:-}"
        [ -n "$valor" ] || valor="${D_HUELLA_1:-aaa bbb 67}"
        case "$valor" in
          FALLA) echo 'huella: no se pudo leer la base'; exit 9 ;;
        esac
        printf 'HUELLA %s\n' "$valor"
        exit 0 ;;
    esac ;;
  # Parar el contenedor deja a la aplicacion SIN CONTESTAR en 127.0.0.1:3000.
  # El doble de `curl` lee esta marca: sin ella, `flota_cuerpo` obtenia un
  # cuerpo con `"version"` de un contenedor parado, que es imposible, y el
  # defecto F3 era invisible para los 141 escenarios.
  stop) : >"$REG_PARADO"; exit 0 ;;
  # `docker logs` del contenedor nuevo es la peor via de fuga del paso 7: son
  # los registros de la APLICACION, y ahi caben correos, importes y nombres de
  # clientes. Por omision no dice nada; E53 lo llena a proposito.
  logs) [ -n "${D_LOGS_SALIDA:-}" ] && printf '%s\n' "$D_LOGS_SALIDA"; exit 0 ;;
  rename)
    if [ "$1" = "${CONTENEDOR_NOMBRE:-space-os}" ] && [ "${D_RENAME_FALLA:-0}" = 1 ]; then
      echo 'Error: no such container'
      exit 1
    fi
    exit 0 ;;
  rm)   exit "${D_RM_CODIGO:-0}" ;;
  start)
    [ "${D_START_FALLA:-0}" = 1 ] && exit 1
    rm -f "$REG_PARADO"
    exit 0 ;;
  *) exit 0 ;;
esac
FIN

  cat >"$BIN/curl" <<'FIN'
#!/usr/bin/env bash
printf 'curl %s\n' "$*" >>"$REG_LLAMADAS"
# La licencia que baja del padre (ADR 0041, etapa 4): se sirve desde
# `C_LICENCIA_DIR` a lo que pida `-o`, ANTES de tocar el contador de llamadas,
# asi los escenarios que numeran sus `curl` no se enteran de esta.
case " $* " in
  *"/flota/licencia."*)
    destino=''; ant=''; url=''
    for a in "$@"; do
      [ "$ant" = -o ] && destino="$a"
      case "$a" in http*) url="$a" ;; esac
      ant="$a"
    done
    if [ -n "${C_LICENCIA_DIR:-}" ] && [ -f "$C_LICENCIA_DIR/${url##*/}" ]; then
      cp "$C_LICENCIA_DIR/${url##*/}" "$destino"; printf '200'
    else
      printf '%s' "${C_LICENCIA_CODIGO:-404}"
    fi
    exit 0 ;;
esac
# EL CUERPO que se POSTEA, no solo que se posteo. En argv solo se ve
# `--data-binary @/ruta/al/archivo`, y lo que el reporte de flota promete
# —`codigo` dentro del JSON— viaja precisamente ahi dentro. Sin leer el archivo
# no se puede comprobar ni que va, ni que NO va nada mas.
prev=''
for a in "$@"; do
  case "$prev" in
    --data-binary)
      case "$a" in @*) cat "${a#@}" >>"$REG_FLOTA_POST" 2>/dev/null; printf '\n' >>"$REG_FLOTA_POST" ;; esac ;;
  esac
  prev="$a"
done
n=$(cat "$REG_CURL_N" 2>/dev/null || echo 0); n=$((n + 1))
printf '%s' "$n" >"$REG_CURL_N"
cod="$(printf '%s\n' "${C_CODIGOS:-200}" | tr ' ' '\n' | sed -n "${n}p")"
[ -n "$cod" ] || cod="$(printf '%s\n' "${C_CODIGOS:-200}" | tr ' ' '\n' | tail -n1)"
# `C_SALIDAS` = el codigo de SALIDA de curl en cada intento (0 por omision), que
# NO es el codigo HTTP que imprime. Los dos se mueven por separado porque en la
# vida real se mueven por separado: `-w '%{http_code}'` imprime el codigo Y curl
# puede salir != 0 justo despues (un `--max-time` agotado a mitad del cuerpo).
# Un codigo `NADA` significa que curl no llego ni a imprimir.
sal="$(printf '%s\n' "${C_SALIDAS:-0}" | tr ' ' '\n' | sed -n "${n}p")"
[ -n "$sal" ] || sal="$(printf '%s\n' "${C_SALIDAS:-0}" | tr ' ' '\n' | tail -n1)"
# La consulta de `flota_cuerpo` es la UNICA llamada sin `-w`: no pide el codigo
# http de `/api/version`, pide su CUERPO, que es lo que el reporte envuelve. Si
# el doble contestara aqui el codigo —como hacia hasta hoy— el cuerpo nunca
# tendria `"version"` dentro, `flota_cuerpo` se iria por su rama de "esto no es
# un reporte", y NINGUN escenario podria ver lo que se manda al padre.
case " $* " in
  *" -w "*) ;;
  *)
    # Con el contenedor PARADO no contesta nadie en 127.0.0.1:3000. Es el
    # unico punto del arnes donde esto importa y donde antes se mentia: sin
    # esta rama, `flota_cuerpo` recibia un cuerpo con `"version"` de una
    # aplicacion que no estaba corriendo, y el defecto F3 --el codigo 8 que
    # nunca llegaba al panel-- no lo podia ver ningun escenario. 7 es el
    # codigo de curl para "no se pudo conectar".
    if [ -f "${REG_PARADO:-/nonexistent}" ]; then exit 7; fi
    printf '%s' "${C_SALUD_CUERPO:-}"; exit "$sal" ;;
esac
[ "$cod" = NADA ] || printf '%s' "$cod"
exit "$sal"
FIN

  # `sleep` tambien es un doble: el arnes no puede tardar 36 s en comprobar un
  # backoff de 1+5+30 s. Anota lo que le piden y vuelve enseguida, asi que las
  # esperas se comprueban por lo que se PIDE, no por el reloj.
  cat >"$BIN/sleep" <<'FIN'
#!/usr/bin/env bash
printf 'sleep %s\n' "$*" >>"$REG_LLAMADAS"
exit 0
FIN

  cat >"$BIN/flock" <<'FIN'
#!/usr/bin/env bash
while [ $# -gt 0 ]; do
  case "$1" in
    -n) shift ;;
    -E) shift 2 ;;
    *) break ;;
  esac
done
shift   # el archivo de candado
[ "${FLOCK_OCUPADO:-0}" = 1 ] && exit 75
exec "$@"
FIN

  # Desde el 19/08 la conexion NO viaja como URL: `pg_dump` recibe `-h -p -U -d`
  # y todo lo demas por el entorno. Asi que el doble tiene que anotar el entorno
  # ENTERO que libpq mira, y no solo las dos contrasenas: si `sslmode` se perdiera
  # por el camino, el respaldo de una instancia con TLS obligatorio dejaria de
  # correr y en argv no se veria nada raro.
  cat >"$BIN/pg_dump" <<'FIN'
#!/usr/bin/env bash
printf 'pg_dump %s\n' "$*" >>"$REG_LLAMADAS"
for v in PGPASSWORD PGSSLPASSWORD PGSSLMODE PGSSLROOTCERT PGSSLCERT PGSSLKEY \
         PGAPPNAME PGOPTIONS PGCONNECT_TIMEOUT PGTARGETSESSIONATTRS; do
  printf 'pg_dump %s=[%s]\n' "$v" "${!v-<NO-DEFINIDA>}" >>"$REG_PGENV"
done
archivo=''
for a in "$@"; do case "$a" in --file=*) archivo="${a#--file=}" ;; esac; done
[ "${PGD_FALLA:-0}" = 1 ] && exit 1
if [ "${PGD_VACIO:-0}" = 1 ]; then : >"$archivo"; else printf 'respaldo falso\n' >"$archivo"; fi
exit 0
FIN

  # `s3cmd` y `aws` son los dos clientes que el plan nombra para Spaces (F3.7).
  # Anotan lo que reciben por ARGV y, aparte, lo que reciben por el ENTORNO o
  # por un archivo de configuracion: la diferencia entre las dos cosas es justo
  # lo que decide si un secreto acaba siendo visible en `ps`.
  cat >"$BIN/s3cmd" <<'FIN'
#!/usr/bin/env bash
printf 's3cmd %s
' "$*" >>"$REG_LLAMADAS"
for a in "$@"; do
  case "$a" in
    --config=*)
      f="${a#--config=}"
      printf 's3cmd CONFIG modo=%s secreto=%s
'         "$(stat -c '%a' "$f" 2>/dev/null || echo '?')"         "$(grep -c "${S3_SECRETO_ESPERADO:-SECRETO_FALSO}" "$f" 2>/dev/null || echo 0)" >>"$REG_S3ENV" ;;
  esac
done
# La RUTA del temporal, aparte de su contenido: E51 tiene que saber que archivo
# mirar despues de matar al script a media subida.
for a in "$@"; do
  case "$a" in --config=*) printf 's3cmd CONFIG_RUTA %s
' "${a#--config=}" >>"$REG_S3ENV" ;; esac
done
# `S3_LENTO` mantiene la subida abierta unos segundos: sin eso no hay "media
# subida" que interrumpir. Duerme con el `sleep` DE VERDAD — el de $BIN es un
# doble que vuelve enseguida y no serviria de nada aqui.
# Lo que se sube DE VERDAD, no solo que se subio: el criterio de F3.9 va en
# NEGATIVO —«ni un dato de negocio aparece en el log»— y eso no se puede
# comprobar mirando la linea de comandos. Hay que leer el archivo que viaja.
prev=''
for a in "$@"; do
  case "$a" in
    s3://*)
      if [ -n "${REG_S3_SUBIDO:-}" ] && [ -f "$prev" ]; then
        printf '=== SUBIDO %s ===\n' "$a" >>"$REG_S3_SUBIDO"
        cat "$prev" >>"$REG_S3_SUBIDO"
      fi ;;
  esac
  prev="$a"
done
if [ -n "${S3_LENTO:-}" ]; then /bin/sleep "$S3_LENTO" 2>/dev/null || /usr/bin/sleep "$S3_LENTO" 2>/dev/null || true; fi
[ "${S3_FALLA:-0}" = 1 ] && { echo 'ERROR: S3 error: 403 (AccessDenied)'; exit 1; }
exit 0
FIN

  cat >"$BIN/aws" <<'FIN'
#!/usr/bin/env bash
printf 'aws %s
' "$*" >>"$REG_LLAMADAS"
printf 'aws ENV AWS_ACCESS_KEY_ID=[%s] AWS_SECRET_ACCESS_KEY=[%s]
'   "${AWS_ACCESS_KEY_ID-<NO-DEFINIDA>}" "${AWS_SECRET_ACCESS_KEY-<NO-DEFINIDA>}" >>"$REG_S3ENV"
# Lo que se sube DE VERDAD, no solo que se subio: el criterio de F3.9 va en
# NEGATIVO —«ni un dato de negocio aparece en el log»— y eso no se puede
# comprobar mirando la linea de comandos. Hay que leer el archivo que viaja.
prev=''
for a in "$@"; do
  case "$a" in
    s3://*)
      if [ -n "${REG_S3_SUBIDO:-}" ] && [ -f "$prev" ]; then
        printf '=== SUBIDO %s ===\n' "$a" >>"$REG_S3_SUBIDO"
        cat "$prev" >>"$REG_S3_SUBIDO"
      fi ;;
  esac
  prev="$a"
done
[ "${S3_FALLA:-0}" = 1 ] && { echo 'upload failed: 403 Forbidden'; exit 1; }
exit 0
FIN

  # `chmod` delega en el de verdad y anota lo que se le pidio. Hace falta porque
  # el permiso del archivo de credenciales se comprueba por lo que el script
  # PIDE: en un sistema de archivos sin permisos POSIX (msys, un volumen NTFS
  # montado) `stat` devuelve 644 aunque el `chmod 600` se haya ejecutado, y esa
  # comprobacion daria un rojo que no dice nada del script.
  cat >"$BIN/chmod" <<'FIN'
#!/usr/bin/env bash
printf 'chmod %s\n' "$*" >>"$REG_LLAMADAS"
for real in /bin/chmod /usr/bin/chmod; do [ -x "$real" ] && exec "$real" "$@"; done
exit 0
FIN

  # `rm` delega en el de verdad. Existe solo para poder hacer que falle UN
  # borrado —el de un dump— sin romper los demas `rm` del script: es la unica
  # forma de comprobar que el resumen de la poda cuenta lo que BORRO y no lo que
  # se proponia borrar.
  cat >"$BIN/rm" <<'FIN'
#!/usr/bin/env bash
if [ "${D_RM_DUMP_FALLA:-0}" = 1 ]; then
  for a in "$@"; do
    case "$a" in *spaces_*.dump) echo "rm: no se pudo retirar $a" >&2; exit 1 ;; esac
  done
fi
for real in /bin/rm /usr/bin/rm; do [ -x "$real" ] && exec "$real" "$@"; done
exit 0
FIN

  # El prefijo del bucket sale de INSTANCIA y, si falta, del hostname. Subir a
  # la RAIZ del bucket seria escribir en el prefijo de otra instancia.
  cat >"$BIN/hostname" <<'FIN'
#!/usr/bin/env bash
printf '%s
' "${D_HOSTNAME:-demo-owner}"
exit 0
FIN

  cat >"$BIN/pg_restore" <<'FIN'
#!/usr/bin/env bash
printf 'pg_restore %s\n' "$*" >>"$REG_LLAMADAS"
for v in PGPASSWORD PGSSLPASSWORD PGSSLMODE PGSSLROOTCERT PGSSLCERT PGSSLKEY \
         PGAPPNAME PGOPTIONS PGCONNECT_TIMEOUT PGTARGETSESSIONATTRS; do
  printf 'pg_restore %s=[%s]\n' "$v" "${!v-<NO-DEFINIDA>}" >>"$REG_PGENV"
done
# `--list` NO es la restauracion: es la comprobacion PREVIA de que el respaldo se
# puede leer, la que decide si se tira el esquema o si no se toca nada. Tiene su
# propia variable porque si compartiera la del `pg_restore` de verdad no se
# podrian distinguir los dos lados del peor caso: "el respaldo no se puede ni
# abrir" —y entonces la base queda intacta— de "la restauracion murio a la
# mitad" —y entonces la base quedo vacia—.
case " $* " in *" --list "*) exit "${PGR_LIST_CODIGO:-0}" ;; esac
exit "${PGR_CODIGO:-0}"
FIN

  # `psql` es el cliente con el que la vuelta atras deja el esquema limpio antes
  # de restaurar. Anota la sentencia entera —que es el unico `drop` de este
  # script— y el entorno por el que viaja la credencial: el `drop` va por la
  # MISMA conexion que el respaldo y la restauracion, no por una propia, y eso
  # solo se puede comprobar leyendo lo que recibe.
  cat >"$BIN/psql" <<'FIN'
#!/usr/bin/env bash
printf 'psql %s\n' "$*" >>"$REG_LLAMADAS"
for v in PGPASSWORD PGSSLPASSWORD PGSSLMODE PGSSLROOTCERT PGSSLCERT PGSSLKEY \
         PGAPPNAME PGOPTIONS PGCONNECT_TIMEOUT PGTARGETSESSIONATTRS; do
  printf 'psql %s=[%s]\n' "$v" "${!v-<NO-DEFINIDA>}" >>"$REG_PGENV"
done
exit "${PSQL_CODIGO:-0}"
FIN

  # `nginx` doblado: anota lo que le piden y puede fallar el `-t` a peticion.
  # Sin esto no se puede comprobar lo que mas importa del apagado: que un `-t`
  # en rojo NO recargue, porque dejar a un cliente sin nginx por un error de
  # plantilla seria peor que el problema que se esta resolviendo.
  cat >"$BIN/nginx" <<'FIN'
#!/usr/bin/env bash
printf 'nginx %s\n' "$*" >>"$REG_LLAMADAS"
case "$*" in *-t*) exit "${N_TEST_CODIGO:-0}" ;; esac
exit 0
FIN
  cat >"$BIN/systemctl" <<'FIN'
#!/usr/bin/env bash
printf 'systemctl %s\n' "$*" >>"$REG_LLAMADAS"
exit 0
FIN

  # `ln` y `readlink` TAMPOCO son de verdad, y por un motivo medido en esta
  # maquina: en Windows/Git Bash `ln -s` no crea un enlace real -- cae a
  # copiar el archivo -- asi que ni `ln` ni `readlink -f` reflejarian nunca
  # "a donde apunta" nada, y el "ya apunta ahi" de `nginx_sitio` (y su
  # reversion tras un `nginx -t` en rojo) serian imposibles de comprobar aqui
  # SIN IMPORTAR como se escriba el escenario -- confirmado con `mklink`
  # tambien: "Carece de privilegios suficientes". Se simulan del todo, igual
  # que `docker`/`nginx`/`systemctl`: `ln` anota el enlace en $REG_ENLACES en
  # vez de tocar el sistema de archivos, y `readlink -f` lo resuelve de ahi.
  # Solo cubren la forma exacta que llama `nginx_sitio()`.
  #
  # `LN_FALLA` (ronda 3, barato 2): sin ella el doble salia 0 SIEMPRE, y las
  # guardas de I-3 (`|| { registrar ...; return 0; }`) eran codigo muerto
  # desde el punto de vista del arnes -- nunca se ejercitaban.
  cat >"$BIN/ln" <<'FIN'
#!/usr/bin/env bash
printf 'ln %s\n' "$*" >>"$REG_LLAMADAS"
[ "${LN_FALLA:-0}" = 1 ] && exit 1
origen="$2"; destino="$3"
{ grep -vF -- "$destino	" "$REG_ENLACES" 2>/dev/null; printf '%s\t%s\n' "$destino" "$origen"; } >"$REG_ENLACES.tmp"
mv "$REG_ENLACES.tmp" "$REG_ENLACES"
exit 0
FIN
  cat >"$BIN/readlink" <<'FIN'
#!/usr/bin/env bash
ruta="$2"
visto=''
while true; do
  siguiente="$(awk -F'\t' -v d="$ruta" '$1==d{v=$2} END{print v}' "$REG_ENLACES" 2>/dev/null)"
  [ -n "$siguiente" ] || break
  case " $visto " in *" $ruta "*) break ;; esac
  visto="$visto $ruta"
  ruta="$siguiente"
done
printf '%s\n' "$ruta"
exit 0
FIN

  # `openssl` NO se dobla como los demas: la firma y la verificacion de
  # `usar_licencia` y de `licencia_valida` tienen que ser criptografia REAL,
  # o los ~25 escenarios de licencia no demostrarian nada. Este doble solo
  # intercepta `openssl version` cuando `D_OPENSSL_VERSION` esta puesta (para
  # fingir una version sin soporte para `-rawin`), y reenvia TODO lo demas al
  # binario real -- que se resuelve AQUI, con el PATH de fuera, antes de que
  # `correr` anteponga `$BIN`.
  cat >"$BIN/openssl" <<FIN
#!/usr/bin/env bash
if [ "\$1" = version ] && [ -n "\${D_OPENSSL_VERSION:-}" ]; then
  printf '%s\n' "\$D_OPENSSL_VERSION"
  exit 0
fi
exec $(command -v openssl) "\$@"
FIN

  chmod +x "$BIN"/*
}

# ─── Un escenario ──────────────────────────────────────────────────────────
# preparar <nombre>  monta un entorno limpio; luego el escenario ajusta las
# variables D_* / C_* y llama a `correr`.
preparar() {
  ESCENARIO_ACTUAL="$1"
  ESCENARIOS=$((ESCENARIOS + 1))
  RAIZ_TMP="$(mktemp -d)"
  BIN="$RAIZ_TMP/bin"
  export REG_LLAMADAS="$RAIZ_TMP/llamadas.txt"
  export REG_DBURL="$RAIZ_TMP/dburl.txt"
  export REG_PGENV="$RAIZ_TMP/pgenv.txt"
  export REG_HUELLA_N="$RAIZ_TMP/huella.n"
  # La sonda de estado+decision del ADR 0037 (tarea 5): contador APARTE del de
  # la huella, para que llamarla no corra la numeracion de D_HUELLA_1/2/3 que
  # ya usan ~130 escenarios.
  export REG_ESTADO_N="$RAIZ_TMP/estado.n"
  # Que le dijo update.sh a la sonda sobre el contenedor del anfitrion (D1).
  export REG_HAY_CONTENEDOR="$RAIZ_TMP/hay-contenedor.txt"
  export REG_CURL_N="$RAIZ_TMP/curl.n"
  export REG_PULL_N="$RAIZ_TMP/pull.n"
  export REG_S3ENV="$RAIZ_TMP/s3env.txt"
  export REG_S3_SUBIDO="$RAIZ_TMP/s3-subido.txt"
  # Lo que se POSTEA al padre, cuerpo a cuerpo.
  export REG_FLOTA_POST="$RAIZ_TMP/flota-posteado.txt"
  # Los enlaces que "crea" el doble de `ln` (ver montar_dobles), para que el
  # doble de `readlink -f` los resuelva. Un escenario puede pre-sembrar un
  # enlace escribiendo aqui directamente, en la forma "DESTINO<TAB>ORIGEN".
  export REG_ENLACES="$RAIZ_TMP/enlaces.tsv"
  # SI EL CONTENEDOR ESTA PARADO AHORA MISMO. Existe por el defecto F3, que
  # ninguno de los ~25 escenarios de licencia podia ver: el doble de `curl`
  # contestaba el cuerpo de `/api/version` SIEMPRE, incluso despues de un
  # `docker stop`. En una maquina de verdad, con el contenedor parado, no
  # contesta nadie -- y ahi el reporte al padre salia vacio y no se mandaba ni
  # se encolaba. El doble mentia justo en el punto donde estaba el fallo.
  #
  # Lo escribe el doble de `docker` (`stop` lo pone, `start` y `run --detach`
  # lo quitan) y lo lee el de `curl`. Va por ARCHIVO y no por variable de
  # entorno porque los dobles son procesos aparte: uno no puede cambiarle el
  # entorno al otro.
  export REG_PARADO="$RAIZ_TMP/contenedor-parado"
  : >"$REG_LLAMADAS"; : >"$REG_DBURL"; : >"$REG_PGENV"; : >"$REG_HAY_CONTENEDOR"; : >"$REG_S3ENV"; : >"$REG_S3_SUBIDO"
  : >"$REG_FLOTA_POST"; : >"$REG_ENLACES"; rm -f "$REG_PARADO"
  montar_dobles

  export SPACE_OS_CONF="$RAIZ_TMP/instancia.env"
  export SPACE_OS_DIR_ESTADO="$RAIZ_TMP/estado"
  export SPACE_OS_DIR_LOG="$RAIZ_TMP/log"
  export SPACE_OS_CANDADO="$RAIZ_TMP/candado"
  # El mutante corre una COPIA de update.sh en /tmp, y ahi no hay respaldo.sh al
  # lado. Sin esta linea, todos los escenarios de todos los mutantes moririan por
  # el mismo motivo y "cazado" no significaria nada.
  export SPACE_OS_RESPALDO_SH="${RESPALDO_MUT:-$RAIZ/infra/scripts/respaldo.sh}"
  export CONTENEDOR_NOMBRE=space-os
  # Las tres rutas del apagado (tarea 5), al directorio temporal del
  # escenario. `ACTIVO` es el enlace que `nginx_sitio` crea o reescribe; los
  # otros dos son archivos vacios para que los encuentre (`[ -f "$origen" ]`).
  export NGINX_SITIO_ACTIVO="$RAIZ_TMP/nginx-activo.conf"
  export NGINX_SITIO_NORMAL="$RAIZ_TMP/nginx-normal.conf"
  export NGINX_SITIO_SIN_LICENCIA="$RAIZ_TMP/nginx-sin-licencia.conf"
  : >"$NGINX_SITIO_NORMAL"
  : >"$NGINX_SITIO_SIN_LICENCIA"
  SALIDA="$RAIZ_TMP/salida.txt"
  # El log que VIAJA, en el disco de la instancia. Se mira aparte de `$SALIDA`
  # y de `update.log`: los escenarios del candado necesitan saber que hay
  # DENTRO de este archivo, no solo si se subio.
  PUBLICABLE="$SPACE_OS_DIR_LOG/update-publicable.log"

  # La clave lleva un %40 a proposito: comprueba el percent-decoding y que la
  # clave NO acabe en argv. Y lleva la MARCA, como todas: asi la comprobacion
  # global de `limpiar` tiene algo que buscar en los ~80 escenarios, y no solo en
  # los de la familia de la credencial.
  URL_BASE="postgresql://spaces:cl%40ve-$MARCA_CLAVE@localhost:5433/spaces"
  cat >"$RAIZ_TMP/app.env" <<FIN
DATABASE_URL=$URL_BASE
NODE_ENV=production
FIN
  cat >"$SPACE_OS_CONF" <<FIN
CANAL=estable
REGISTRY=reg.example.com/space-os-flota
IMAGEN_NOMBRE=space-os
CONTENEDOR=space-os
DATABASE_URL=$URL_BASE
ENV_APP=$RAIZ_TMP/app.env
RUNNER_MIGRACIONES=$RAIZ_TMP/migrar.mjs
SALUD_INTENTOS=2
SALUD_ESPERA=0
INSTANCIA=demo
SPACES_KEY=LLAVE_FALSA
SPACES_SECRET=SECRETO_FALSO
SPACES_BUCKET=space-os-respaldos
LOGS_BUCKET=space-os-logs
SPACES_REGION=nyc3
FIN
  printf '// runner falso de la instancia\n' >"$RAIZ_TMP/migrar.mjs"

  # Valores por omision: hay version nueva, la imagen no trae el runner, el
  # runner aplica bien, la base cambia, la salud contesta 200.
  export D_ID_CONTENEDOR='sha256:vieja'
  export D_ID_IMAGEN='sha256:nueva'
  export D_RUNNER_EN_IMAGEN=0
  export D_MIGRAR_CODIGO=0
  export D_MIGRAR_SALIDA='67 aplicadas, 1 de datos pendientes.'
  export D_HUELLA_1='esq-viejo reg-viejo 0'
  export D_HUELLA_2='esq-nuevo reg-nuevo 67'
  export C_CODIGOS='200'
  export C_SALIDAS='0'
  # Sin `FLOTA_REPORTE_URL` no se manda nada, asi que por omision los ~100
  # escenarios de antes no gastan ni una llamada de curl mas que antes: el
  # reporte de flota solo entra donde `usar_flota` lo enciende.
  unset C_SALUD_CUERPO 2>/dev/null || true
  unset D_HUELLA_3 D_PULL_FALLA D_RUN_FALLA D_RENAME_FALLA D_START_FALLA \
        PGD_VACIO PGD_FALLA PGR_CODIGO FLOCK_OCUPADO D_PENDIENTES_CODIGO S3_LENTO \
        D_LOGS_SALIDA PSQL_CODIGO PGR_LIST_CODIGO D_BORRAR_RESPALDOS_EN \
        N_TEST_CODIGO D_CONTENEDOR_PARADO D_OPENSSL_VERSION LN_FALLA \
        D_ESTADO_1 D_ESTADO_2 D_ESTADO_3 D_DECISION_1 D_DECISION_2 D_DECISION_3 \
        D_DIGEST D_TABLA_TRAS_MIGRAR D_PS_FALLA D_ANTERIOR_EXISTE \
        2>/dev/null || true
  export PGR_CODIGO=0
  export PGR_LIST_CODIGO=0
  export PSQL_CODIGO=0
  export PGD_VACIO=0
  export PGD_FALLA=0
  export FLOCK_OCUPADO=0
  export D_PULL_FALLA=0
  export D_PULL_FALLA_VECES=0
  export S3_FALLA=0
  export D_RM_DUMP_FALLA=0
  export D_RUN_FALLA=0
  export D_RENAME_FALLA=0
  export D_START_FALLA=0
  export N_TEST_CODIGO=0
  # Sin tabla actualizaciones_instancia por omision: los ~135 escenarios de
  # antes del ADR 0037 no la esperan, y ese es justo el comportamiento que
  # tienen que conservar (AVISO 7 de update.sh: sin tabla, se actualiza como
  # siempre). Cada escenario del ADR 0037 pone su propio D_ESTADO_1/D_DECISION_1.
  export D_INSTALADO_CODIGO=0
  export LN_FALLA=0
}

correr() {
  ( PATH="$BIN:$PATH"; bash "$GUION" "$@" ) >"$SALIDA" 2>&1
  CODIGO=$?
}

# LA comprobacion global, y la razon de que exista la marca. Corre en TODOS los
# escenarios, uno por uno, justo antes de tirar el directorio temporal: ningun
# escenario puede dejar la contrasena en la linea de comandos de ninguna llamada
# doblada, venga del `userinfo` o de la consulta, y este codificada como este.
# Los escenarios sueltos siguen afirmando su caso concreto; esta afirma la CLASE.
argv_sin_marca() {
  if grep -qF -- "$MARCA_CLAVE" "$REG_LLAMADAS" 2>/dev/null; then
    mal "la marca de la contrasena aparece en argv: $(grep -F -- "$MARCA_CLAVE" "$REG_LLAMADAS" | head -n1)"
  else bien; fi
}

limpiar() { argv_sin_marca; rm -rf "$RAIZ_TMP"; }

# Cambia la URL de la base en los DOS sitios que la declaran. Existe porque los
# escenarios del hallazgo 3 usan urls con `@` y `/` sin codificar dentro de la
# contrasena, que un `sed -i` sobre el archivo no puede escribir sin pelearse
# con sus propios delimitadores.
usar_url() {
  cat >"$RAIZ_TMP/app.env" <<FIN
DATABASE_URL=$1
NODE_ENV=production
FIN
  grep -v '^DATABASE_URL=' "$SPACE_OS_CONF" >"$SPACE_OS_CONF.tmp"
  mv "$SPACE_OS_CONF.tmp" "$SPACE_OS_CONF"
  cat >>"$SPACE_OS_CONF" <<FIN
DATABASE_URL=$1
FIN
}

# Enciende el reporte al padre en ESTE escenario: la URL a la que se postea, el
# token —que vive en $ENV_APP y no en $CONF, igual que en una instancia de
# verdad— y el cuerpo que `/api/version` contesta por dentro, que es lo que el
# reporte envuelve.
usar_flota() {
  cat >>"$SPACE_OS_CONF" <<FIN
FLOTA_REPORTE_URL=https://padre.example.invalid/flota/reporte
FIN
  cat >>"$RAIZ_TMP/app.env" <<FIN
FLOTA_TOKEN=t0ken-de-flota
FIN
  export C_SALUD_CUERPO='{"ok":true,"version":"v0.4.2","ultimaMigracion":"20260910_x.sql","base":"ok","canal":"estable","uptime":120}'
}

# Fabrica una licencia FIRMADA para este escenario, con su propio par de llaves.
#   usar_licencia <vence> [aviso_dias] [gracia_dias] [instancia] [dominio]
# Deja `LICENCIA_REQUERIDA=1` en la configuracion y las rutas apuntando al
# directorio temporal.
usar_licencia() {
  local vence="$1" aviso="${2:-30}" gracia="${3:-15}"
  local inst="${4:-demo}" dom="${5:-demo.ejemplo.invalid}"
  mkdir -p "$RAIZ_TMP/licencia"
  openssl genpkey -algorithm ed25519 -out "$RAIZ_TMP/k.pem" 2>/dev/null
  openssl pkey -in "$RAIZ_TMP/k.pem" -pubout -out "$RAIZ_TMP/k.pub" 2>/dev/null
  cat >"$RAIZ_TMP/licencia/licencia.json" <<FIN
{
  "instancia": "$inst",
  "dominio": "$dom",
  "emitida": "2026-01-01",
  "vence": "$vence",
  "aviso_dias": $aviso,
  "gracia_dias": $gracia
}
FIN
  openssl pkeyutl -sign -inkey "$RAIZ_TMP/k.pem" -rawin \
    -in "$RAIZ_TMP/licencia/licencia.json" \
    -out "$RAIZ_TMP/licencia/licencia.firma" 2>/dev/null
  cat >>"$SPACE_OS_CONF" <<FIN
LICENCIA_REQUERIDA=1
LICENCIA_DIR=$RAIZ_TMP/licencia
LICENCIA_PUB=$RAIZ_TMP/k.pub
DOMINIO=$dom
FIN
}

# Recorre el banco de casos COMPARTIDO con `apps/web`. Que las dos
# implementaciones de la misma regla no se separen es todo el motivo de que ese
# archivo exista, y esto es la mitad que lo comprueba desde bash.
escenarios_del_banco() {
  local banco="$RAIZ/infra/licencias/estados.casos.tsv" n=0 hoy_real delta vence_real
  # El reloj NO se mueve: se mueven las FECHAS DE LA LICENCIA, que es lo que este
  # arnes fabrica de todos modos. La alternativa era una variable de entorno que
  # fijara el "ahora", y `update.sh` sourcea `$CONF`, asi que esa variable seria
  # alcanzable por el cliente: podria congelar su licencia en "sana" escribiendola
  # en su propio `instancia.env`, sin parchear nada y sin dejar de reportar. Una
  # puerta de pruebas que vive en el codigo de produccion es una puerta.
  hoy_real="$(date -u +%F)"
  # Una corrida que cruce la medianoche UTC entre este calculo y la lectura de
  # `ahora` DENTRO de `update.sh` podria parpadear. Es una ventana de
  # milisegundos y no justifica complicar esto.
  #
  # El `\r` en el IFS NO es adorno: el banco esta en git con LF (medido:
  # `git cat-file -p HEAD:infra/licencias/estados.casos.tsv | tr -cd '\r' | wc -c`
  # -> 0), pero `core.autocrlf` lo entrega en disco con CRLF en Windows (medido
  # ahi mismo sin `git cat-file`: 29). Sin el `\r` en el IFS, `read` lo deja
  # pegado al ULTIMO campo (`estado="sana\r"`), y `log_dice "licencia: $estado"`
  # busca un `\r` que el log no tiene -- con un mensaje ("el log no dice:
  # licencia: sana") que manda a buscar en `update.sh` cuando el log SI lo dice.
  # Los diez escenarios del banco se ponen rojos por como git dejo el archivo,
  # no por el codigo. Metiendolo en el IFS, el `\r` se trata como separador y
  # desaparece del campo igual que el `\t`, y el resultado es el mismo con
  # CRLF o con LF puro.
  #
  # La otra forma de arreglar esto es un `.gitattributes` que fije `eol=lf` (o
  # `-text`) para `infra/licencias/*.tsv` y le quite el problema a la raiz en
  # vez de tolerarlo aqui. Es mas ambiciosa de lo que pide este arreglo: hoy
  # NO existe `.gitattributes` en el repo, y anadir uno cambiaria los finales
  # de linea de medio repositorio en el proximo checkout de todo el mundo. Eso
  # es una decision de Emiliano, no del arnes. Queda como pregunta abierta.
  while IFS=$'\t\r' read -r vence aviso gracia hoy estado; do
    case "$vence" in ''|'#'*) continue ;; esac
    n=$((n + 1))
    case "$estado" in
      sana|aviso|gracia|vencida) ;;
      *)
        ESCENARIO_ACTUAL="E107.$n banco de casos"
        mal "el banco de casos esta mal formado: estado leido '$estado' no es sana/aviso/gracia/vencida (caso $n de $banco)"
        continue ;;
    esac
    delta=$(( ( $(date -u -d "$vence" +%s) - $(date -u -d "$hoy" +%s) ) / 86400 ))
    vence_real="$(date -u -d "$hoy_real + $delta days" +%F)"
    preparar "E107.$n banco de casos: vence en $delta dias -> $estado"
    usar_licencia "$vence_real" "$aviso" "$gracia"
    correr
    log_dice "licencia: $estado"
    limpiar
  done <"$banco"
  if [ "$n" -lt 10 ]; then
    ESCENARIO_ACTUAL='banco de casos'
    mal "el banco de casos se leyo vacio o a medias ($n casos): la ruta esta mal"
  fi
}

# ─── Predicados ────────────────────────────────────────────────────────────
codigo_es() { if [ "$CODIGO" = "$1" ]; then bien; else mal "codigo esperado $1, real $CODIGO"; fi; }
# Lo que viaja DENTRO del cuerpo posteado al padre.
posteo_dice() { if grep -qF -- "$1" "$REG_FLOTA_POST"; then bien; else mal "el reporte al padre no dice: $1 (posteado: $(tr -d '\n' <"$REG_FLOTA_POST" | head -c 300))"; fi; }
posteo_calla() { if grep -qF -- "$1" "$REG_FLOTA_POST"; then mal "el reporte al padre NO deberia decir: $1"; else bien; fi; }
log_dice() { if grep -qF -- "$1" "$SALIDA"; then bien; else mal "el log no dice: $1"; fi; }
log_calla() { if grep -qF -- "$1" "$SALIDA"; then mal "el log NO deberia decir: $1"; else bien; fi; }
hubo() { if grep -qF -- "$1" "$REG_LLAMADAS"; then bien; else mal "no se llamo: $1"; fi; }
no_hubo() { if grep -qF -- "$1" "$REG_LLAMADAS"; then mal "no deberia haberse llamado: $1"; else bien; fi; }
hubo_regex() { if grep -qE -- "$1" "$REG_LLAMADAS"; then bien; else mal "ninguna llamada casa con: $1"; fi; }
no_hubo_regex() { if grep -qE -- "$1" "$REG_LLAMADAS"; then mal "alguna llamada casa con lo prohibido: $1"; else bien; fi; }
# A DONDE apunta el enlace ACTIVO de nginx, de verdad -- I-1 e I-4 (ronda 2).
# "no se recargo" solo dice que nginx no se entero en memoria; esto compara
# el DESTINO resuelto del enlace, que es lo unico que importa la proxima vez
# que arranque nginx o renueve certbot.
#
# Resuelve desde $REG_ENLACES -- lo mismo que hace el doble de `readlink -f`
# que ve `update.sh` dentro de `correr` -- en vez de llamar al `readlink` de
# verdad: esta funcion corre en el proceso de FUERA, sin `$BIN` en el PATH, y
# ademas el `readlink` real de esta maquina (Windows/Git Bash) no serviria de
# nada: `ln -s` aqui no crea un enlace real, cae a copiar el archivo, asi que
# nunca coincidiria con nada por mas correcto que estuviera el guion.
# Confirmado tambien con `mklink`: "Carece de privilegios suficientes".
_resolver_enlace() {
  local ruta="$1" visto='' siguiente
  while true; do
    siguiente="$(awk -F'\t' -v d="$ruta" '$1==d{v=$2} END{print v}' "$REG_ENLACES" 2>/dev/null)"
    [ -n "$siguiente" ] || break
    case " $visto " in *" $ruta "*) break ;; esac
    visto="$visto $ruta"
    ruta="$siguiente"
  done
  printf '%s' "$ruta"
}
enlace_apunta_a() {
  local real_activo real_esperado
  real_activo="$(_resolver_enlace "$NGINX_SITIO_ACTIVO")"
  real_esperado="$(_resolver_enlace "$1")"
  if [ "$real_activo" = "$real_esperado" ]; then bien
  else mal "el enlace $NGINX_SITIO_ACTIVO apunta (resuelto) a '$real_activo', se esperaba '$real_esperado' ($1)"; fi
}
# Que el enlace ACTIVO no haya quedado apuntando a SI MISMO -- el bug exacto
# de la ronda 3 (I-1): `readlink -f` de una ruta que no existe imprime esa
# misma ruta y sale 0 (no falla), asi que sin comparar contra ella "anterior"
# se cuela como si fuera un destino de verdad, y la reversion tras un
# `nginx -t` en rojo termina en `ln -sfn "$X" "$X"`.
no_es_autoenlace() {
  local destino
  destino="$(awk -F'\t' -v d="$NGINX_SITIO_ACTIVO" '$1==d{v=$2} END{print v}' "$REG_ENLACES" 2>/dev/null)"
  if [ "$destino" = "$NGINX_SITIO_ACTIVO" ]; then
    mal "el enlace $NGINX_SITIO_ACTIVO quedo apuntando a si mismo"
  else
    bien
  fi
}
# El ORDEN entre dos llamadas. Que las dos hayan ocurrido no dice nada si
# ocurrieron al reves: tirar el esquema DESPUES de restaurar deja la base vacia,
# y comprobar el respaldo DESPUES de tirarlo no comprueba nada. Se compara la
# PRIMERA aparicion de cada una en el registro de llamadas.
antes_que() {
  local a b
  a="$(grep -nF -- "$1" "$REG_LLAMADAS" 2>/dev/null | head -n1 | cut -d: -f1)"
  b="$(grep -nF -- "$2" "$REG_LLAMADAS" 2>/dev/null | head -n1 | cut -d: -f1)"
  if [ -n "$a" ] && [ -n "$b" ] && [ "$a" -lt "$b" ]; then bien
  else mal "se esperaba '$1' ANTES que '$2' (lineas: ${a:-ninguna} / ${b:-ninguna})"; fi
}

# Cuantas veces. "Ninguna" y "una sola" son afirmaciones distintas: que una
# migracion fallida NO se reintente solo se puede comprobar CONTANDO.
veces_regex() {
  local n
  n="$(grep -cE -- "$2" "$REG_LLAMADAS" || true)"
  if [ "$n" = "$1" ]; then bien; else mal "se esperaban $1 llamadas que casen con '$2', hubo $n"; fi
}
# Sobre el ARCHIVO de log, no sobre la salida: es lo que cuenta el comando de
# verificacion de F3.8 (`grep -c "reintento" /var/log/space-os/update.log`).
veces_en_log() {
  local n
  n="$(grep -c -- "$2" "$SPACE_OS_DIR_LOG/update.log" 2>/dev/null || true)"
  if [ "$n" = "$1" ]; then bien; else mal "se esperaban $1 lineas con '$2' en update.log, hubo $n"; fi
}

# Sobre el CONTENIDO de lo que se subio al bucket, que es lo unico que puede
# responder al criterio en NEGATIVO de F3.9. `log_dice` mira la consola y
# `veces_en_log` mira `update.log`; ninguno de los dos sabe que viajo fuera.
subido_dice() { if grep -qF -- "$1" "$REG_S3_SUBIDO" 2>/dev/null; then bien; else mal "lo subido al bucket no dice: $1"; fi; }
subido_calla() { if grep -qF -- "$1" "$REG_S3_SUBIDO" 2>/dev/null; then mal "lo subido al bucket NO deberia decir: $1"; else bien; fi; }
# Sobre `update.log`, el que se queda en el droplet: la separacion solo vale si
# lo crudo SIGUE estando en el disco de la instancia. Filtrar no es perder.
log_local_dice() { if grep -qF -- "$1" "$SPACE_OS_DIR_LOG/update.log" 2>/dev/null; then bien; else mal "update.log no dice: $1"; fi; }
log_local_calla() { if grep -qF -- "$1" "$SPACE_OS_DIR_LOG/update.log" 2>/dev/null; then mal "update.log NO deberia decir: $1"; else bien; fi; }
# Sobre el ARCHIVO que viaja, tal cual esta en el disco de la instancia. No es lo
# mismo que `subido_*`: eso mira lo que el doble de `s3cmd` recibio, y hay una
# corrida —la que se encuentra el candado tomado— que no sube nada y aun asi
# puede escribir en el publicable de OTRA. Ese caso solo se ve abriendo el archivo.
publicable_dice()  { if grep -qF -- "$1" "$PUBLICABLE" 2>/dev/null; then bien; else mal "el log publicable no dice: $1"; fi; }
publicable_calla() { if grep -qF -- "$1" "$PUBLICABLE" 2>/dev/null; then mal "el log publicable NO deberia decir: $1"; else bien; fi; }
# Sobre el ENTORNO de `pg_dump`/`pg_restore`, que es por donde tiene que viajar
# la contrasena. Afirmar solo que no esta en argv no basta: una contrasena que
# se pierde por el camino deja un respaldo que no corre, y eso tambien impide
# actualizar. Hay que decir cual llego, entera.
pgpassword_es() {
  if grep -qF -- "PGPASSWORD=[$1]" "$REG_PGENV" 2>/dev/null; then bien
  else mal "PGPASSWORD no fue [$1], sino: $(tr '\n' ' ' <"$REG_PGENV" 2>/dev/null)"; fi
}
pgpassword_sin_definir() {
  if grep -qF -- 'PGPASSWORD=[<NO-DEFINIDA>]' "$REG_PGENV" 2>/dev/null; then bien
  else mal "se esperaba PGPASSWORD sin definir, y fue: $(tr '\n' ' ' <"$REG_PGENV" 2>/dev/null)"; fi
}
# La frase de paso de la llave del certificado de cliente. NO viaja por el
# entorno —`PGSSLPASSWORD` no existe en libpq: medido sobre `libpq.so.5`—, asi
# que el unico predicado que tiene sentido es el negativo: sale de la URL y no
# la sustituye nada. `PGSSLPASSWORD` no contiene la cadena `PGPASSWORD`, asi que
# este predicado y `pgpassword_es` no se pisan.
pgsslpassword_sin_definir() {
  if grep -qF -- 'PGSSLPASSWORD=[<NO-DEFINIDA>]' "$REG_PGENV" 2>/dev/null; then bien
  else mal "se esperaba PGSSLPASSWORD sin definir, y fue: $(tr '\n' ' ' <"$REG_PGENV" 2>/dev/null)"; fi
}
# Las BANDERAS DE CONEXION exactas con las que se llamo a `pg_dump`, en orden y
# desde el principio de la linea. Sustituye al viejo `argv_dbname_es`: desde el
# 19/08 no hay ningun `--dbname`, porque la conexion dejo de viajar como URL.
# Se compara entera y con `-F`: media comprobacion ("no aparece la clave") deja
# pasar una conexion rota, que impide actualizar igual que la fuga.
argv_pg_es() {
  if grep -qF -- "pg_dump $1 " "$REG_LLAMADAS" 2>/dev/null; then bien
  else mal "las banderas de pg_dump no fueron '$1', sino: $(grep -F 'pg_dump ' "$REG_LLAMADAS" 2>/dev/null | head -n1)"; fi
}
# Una variable PG* concreta del entorno de `pg_dump`. Es la otra mitad de
# `argv_pg_es`: lo que sale de argv tiene que ENTRAR por el entorno, o la
# instancia se queda sin poder respaldar — una fuga cerrada a cambio de un
# respaldo que ya no corre no es un arreglo.
pgenv_es() {
  if grep -qF -- "pg_dump $1=[$2]" "$REG_PGENV" 2>/dev/null; then bien
  else mal "$1 no fue [$2], sino: $(grep -F "pg_dump $1=" "$REG_PGENV" 2>/dev/null | head -n1)"; fi
}
pgenv_sin_definir() {
  if grep -qF -- "pg_dump $1=[<NO-DEFINIDA>]" "$REG_PGENV" 2>/dev/null; then bien
  else mal "se esperaba $1 sin definir, y fue: $(grep -F "pg_dump $1=" "$REG_PGENV" 2>/dev/null | head -n1)"; fi
}

# ============================================================================
#  ESCENARIOS
# ============================================================================

# E1 · sin cambios: mismo id de imagen que el contenedor que corre
preparar 'E1 sin cambios'
export D_ID_CONTENEDOR='sha256:nueva'
correr
codigo_es 0
log_dice 'sin cambios'
no_hubo 'pg_dump'
no_hubo '--detach'
limpiar

# E2 · no existe instancia.env
preparar 'E2 sin instancia.env'
rm -f "$SPACE_OS_CONF"
correr
codigo_es 1
log_dice 'no existe'
no_hubo 'docker pull'
limpiar

# E3 · canal invalido
preparar 'E3 canal invalido'
sed -i 's/^CANAL=.*/CANAL=produccion/' "$SPACE_OS_CONF"
correr
codigo_es 1
log_dice 'no es ni estable ni beta'
no_hubo 'docker pull'
limpiar

# E4 · instancia.env y app.env apuntan a bases distintas
preparar 'E4 dos bases distintas'
sed -i 's#/spaces$#/spaces_otra#' "$RAIZ_TMP/app.env"
correr
codigo_es 1
log_dice 'bases DISTINTAS'
no_hubo 'pg_dump'
limpiar

# E5 · el pull falla
preparar 'E5 pull fallido'
export D_PULL_FALLA=1
correr
codigo_es 1
log_dice 'fallo el `docker pull`'
no_hubo 'pg_dump'
limpiar

# E6 · respaldo vacio: se para antes de migrar
preparar 'E6 respaldo vacio'
export PGD_VACIO=1
correr
codigo_es 1
log_dice 'BACKUP VACIO'
hubo 'pg_dump'
# Un dump de 0 bytes no se sube a ningun sitio: en el bucket seria el mas
# reciente y el que alguien elegiria para restaurar.
#
# Ojo: hasta F3.9 esto se comprobaba con `no_hubo 's3cmd'`, y desde F3.9 ese
# atajo dice otra cosa —el LOG de la corrida SI sube, precisamente porque el
# update fallo (E54)—. Lo que no puede subir es un DUMP, y eso es lo que se
# afirma ahora; el atajo afirmaba de mas.
no_hubo_regex 's3://[^ ]*\.dump'
no_hubo 'node scripts/migrar.mjs'
no_hubo '--detach'
# El archivo de 0 bytes NO se queda junto a los buenos: en un `ls` del directorio
# de respaldos parece uno mas, y el bueno es el de al lado.
if [ -z "$(ls -A "$SPACE_OS_DIR_ESTADO/respaldos" 2>/dev/null)" ]; then bien; else mal 'el respaldo vacio se quedo en disco'; fi
limpiar

# E7 · ya hay otro update dentro del candado
preparar 'E7 candado tomado'
export FLOCK_OCUPADO=1
correr
codigo_es 75
log_dice 'ya hay otro update en marcha'
# Y no sube NADA (F3.9): el log publicable es de la corrida que TIENE el candado,
# y esta no hizo nada que valga la pena diagnosticar. Escribirle encima seria
# mezclar dos historias en el mismo objeto del bucket.
no_hubo 's3cmd'
no_hubo 'docker pull'
limpiar

# E8 · --dry-run no toca nada
preparar 'E8 dry-run'
correr --dry-run
codigo_es 0
log_dice '67 migraciones pendientes'
hubo '--pendientes'
no_hubo 'pg_dump'
no_hubo '--detach'
limpiar

# E9 · el runner devuelve 3 (historia distinta)
preparar 'E9 codigo 3'
export D_MIGRAR_CODIGO=3
export D_MIGRAR_SALIDA='ERROR migrar: 20260715_x.sql cambio de contenido.'
correr
codigo_es 3
log_dice 'NADA se aplico'
no_hubo '--detach'
no_hubo 'pg_restore'
limpiar

# E10 · el runner devuelve 1 (no puede ni empezar)
preparar 'E10 codigo 1'
export D_MIGRAR_CODIGO=1
export D_MIGRAR_SALIDA='ERROR migrar: base con datos y sin schema_migrations.'
export D_HUELLA_2='esq-viejo reg-viejo 0'
correr
codigo_es 1
log_dice 'no pudo ni empezar'
log_dice 'base con datos y sin schema_migrations'
no_hubo '--detach'
limpiar

# E11 · ROJO 2 DE LA AUDITORIA · codigo 2 con la salida LITERAL de
#       `migrar.mjs:687-692` y la base cambiada: el log NO puede decir que no
#       consta ninguna migracion aplicada.
preparar 'E11 codigo 2 con la base cambiada (rojo 2)'
export D_MIGRAR_CODIGO=2
export D_MIGRAR_SALIDA='ERROR migrar: se aplicaron 66 migraciones y no se pudieron registrar: falta `schema_migrations` (la crea 20260812_schema_migrations.sql).'
export D_HUELLA_1='esq-viejo sin-tabla -1'
export D_HUELLA_2='esq-nuevo sin-tabla -1'
correr
codigo_es 2
log_dice 'LA BASE CAMBIO'
log_calla 'suele ser que no pudo conectar'
log_calla 'no consta ninguna migracion aplicada'
no_hubo '--detach'
no_hubo 'pg_restore'
limpiar

# E12 · codigo 2 y la base intacta: ahi si se dice que no cambio
preparar 'E12 codigo 2 sin cambios en la base'
export D_MIGRAR_CODIGO=2
export D_MIGRAR_SALIDA='ERROR migrar: no se pudo conectar a localhost:5433/spaces.'
export D_HUELLA_1='esq-viejo reg-viejo 67'
export D_HUELLA_2='esq-viejo reg-viejo 67'
correr
codigo_es 2
log_dice 'la base NO cambio'
log_calla 'LA BASE CAMBIO'
# El porque del fallo lo dice el runner, que imprime justo encima. Este script no
# lo adivina: en el ensayo local la causa medida fue una migracion que fallo
# contra un objeto que ya existia, no una conexion caida.
log_calla 'Tipicamente no pudo conectar'
no_hubo 'pg_restore'
limpiar

# E13 · ROJO 1 DE LA AUDITORIA · corrida buena con la salida LITERAL
#       "67 aplicadas, 1 de datos pendientes." y salud que falla: TIENE que
#       restaurar. Este es el escenario que el arnes anterior daba por verde.
preparar 'E13 vuelta atras con migraciones (rojo 1)'
export D_MIGRAR_SALIDA='67 aplicadas, 1 de datos pendientes.'
export C_CODIGOS='000 000 200 200'
correr
codigo_es 4
hubo 'pg_restore'
log_dice 'restaurando'
log_dice 'VUELTA ATRAS COMPLETA'
log_calla 'la base no se toca'
limpiar

# E14 · vuelta atras sin migraciones: la base NO se toca
preparar 'E14 vuelta atras sin migraciones'
export D_MIGRAR_SALIDA='0 aplicadas.'
export D_HUELLA_1='esq-igual reg-igual 67'
export D_HUELLA_2='esq-igual reg-igual 67'
export C_CODIGOS='000 000 200 200'
correr
codigo_es 4
no_hubo 'pg_restore'
no_hubo 'drop schema public cascade'
log_dice 'no se toca'
# Y el mensaje final NO puede decir que se comprobo nada: aqui no se restauro ni
# se releyo la huella. Es la misma leccion de H1 —lo que no se hizo no se
# cuenta como hecho— y se escribio porque al arreglar D1 la frase de "comprobado
# releyendola" se colo TAMBIEN en este camino, donde es falsa.
log_dice 'la base no se toco'
log_calla 'comprobado releyendola'
limpiar

# E15 · la huella no se puede releer y la salud falla: se restaura por prudencia
preparar 'E15 huella ilegible despues'
export D_HUELLA_2='FALLA'
export C_CODIGOS='000 000 200 200'
correr
codigo_es 4
hubo 'pg_restore'
log_dice 'POR PRUDENCIA'
limpiar

# E16 · la huella no se puede leer ANTES: no se migra siquiera
preparar 'E16 huella ilegible antes'
export D_HUELLA_1='FALLA'
correr
codigo_es 1
log_dice 'no se pudo leer la huella de la base antes de migrar'
no_hubo 'node scripts/migrar.mjs'
no_hubo '--detach'
no_hubo 'pg_restore'
limpiar

# E17 · camino feliz completo
preparar 'E17 camino feliz'
correr
codigo_es 0
log_dice 'OK: v0.4.2 sirviendo'
hubo 'pg_dump'
hubo 'node scripts/migrar.mjs'
hubo '--detach'
no_hubo 'pg_restore'
# EL `drop` NO SE DISPARA FUERA DE LA VUELTA ATRAS. Es un `drop schema ...
# cascade` dentro de un guion que corre en TODAS las instancias: que en una
# corrida buena no aparezca por ningun lado es la mitad de la comprobacion, y
# que ni siquiera se PIDA —que nadie llame a la funcion y esta lo rechace— es la
# otra. Por eso las dos, la del `psql` y la de la frase del rechazo.
no_hubo 'drop schema public cascade'
no_hubo 'psql'
log_calla 'LIMPIEZA DE ESQUEMA RECHAZADA'
if [ -s "$SPACE_OS_DIR_ESTADO/version-actual" ]; then bien; else mal 'no se escribio version-actual'; fi
if [ -s "$SPACE_OS_DIR_ESTADO/version-anterior" ]; then bien; else mal 'no se escribio version-anterior'; fi
limpiar

# E18 · EL PEOR CASO DE D1 · el esquema ya se tiro y la restauracion falla. Es
#       el precio de restaurar sobre limpio y por eso tiene CODIGO PROPIO (7) y
#       mensaje propio: aqui la base no esta "a medias", esta VACIA, y levantar
#       la version anterior no sirve de nada hasta que alguien la restaure. El
#       mensaje trae los dos comandos y EN ORDEN: primero la base, luego el
#       servicio.
preparar 'E18 el esquema tirado y la restauracion fallida: codigo 7 (D1)'
export C_CODIGOS='000 000'
export PGR_CODIGO=1
correr
codigo_es 7
log_dice 'LA BASE QUEDO VACIA'
log_calla 'VUELTA ATRAS A MEDIAS'
log_dice 'La instancia queda SIN servicio'
log_dice 'aparcado como space-os-anterior'
# El comando que devuelve la BASE, con las mismas banderas de conexion con las
# que este script la respalda, y sin la contrasena dentro.
log_dice 'pg_restore -h localhost -p 5433 -U spaces -d spaces --clean --if-exists --single-transaction'
log_dice 'docker rename space-os-anterior space-os && docker start space-os'
limpiar

# E19 · no habia version anterior a la que volver
preparar 'E19 sin version anterior'
export D_ID_CONTENEDOR=''
export C_CODIGOS='000 000'
correr
codigo_es 5
log_dice 'VUELTA ATRAS IMPOSIBLE'
limpiar

# E20 · se vuelve atras y la version anterior tampoco contesta
preparar 'E20 la anterior tampoco responde'
export C_CODIGOS='000 000 000 000'
correr
codigo_es 5
log_dice 'VUELTA ATRAS SIN SALUD'
hubo 'pg_restore'
limpiar

# E21 · el rename de 5b falla: el contenedor VIEJO no se puede borrar por nombre
preparar 'E21 rename fallido en 5b'
export D_RENAME_FALLA=1
export D_RUN_FALLA=1
export C_CODIGOS='000 000 200 200'
correr
no_hubo_regex 'docker rm -f space-os$'
hubo_regex 'docker start space-os$'
no_hubo_regex 'docker rename space-os-anterior space-os'
limpiar

# E22 · el contenedor nuevo se retira por ID, no por nombre
preparar 'E22 retirada del contenedor nuevo por id'
export D_NUEVO_ID='deadbeef1234'
export C_CODIGOS='000 000 200 200'
correr
hubo 'docker rm -f deadbeef1234'
no_hubo_regex 'docker rm -f space-os$'
limpiar

# E23 · pg_restore SIEMPRE con --clean --if-exists --single-transaction
preparar 'E23 banderas de pg_restore'
export C_CODIGOS='000 000 200 200'
correr
hubo_regex 'pg_restore .*--clean'
hubo_regex 'pg_restore .*--if-exists'
hubo_regex 'pg_restore .*--single-transaction'
limpiar

# E24 · DATABASE_URL llega DE VERDAD a los contenedores efimeros
preparar 'E24 DATABASE_URL exportada'
correr
if grep -q 'NO-EXPORTADA' "$REG_DBURL"; then mal 'algun `docker run --env DATABASE_URL` no vio la variable'; else bien; fi
if grep -q 'localhost:5433/spaces' "$REG_DBURL"; then bien; else mal 'los contenedores efimeros no recibieron la URL'; fi
limpiar

# E25 · la contrasena no viaja en argv, y llega decodificada por el entorno.
#       Desde M3 (19/08) tampoco viaja la URL: lo que se comprueba en argv son
#       las cuatro banderas de conexion y nada mas.
preparar 'E25 la clave no sale en ps'
export C_CODIGOS='000 000 200 200'
correr
no_hubo 'cl%40ve'
no_hubo 'cl@ve'
pgenv_es PGPASSWORD "cl@ve-$MARCA_CLAVE"
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
limpiar

# E26 · el padre no aparece por ningun lado
preparar 'E26 el padre no aparece'
export C_CODIGOS='000 000 200 200'
correr
no_hubo_regex '(^| )(ssh|scp|rsync|doctl|ansible)( |$)'
no_hubo_regex 'docker (pull|run) .*(209\.97|space-os\.io|padre)'
hubo 'reg.example.com/space-os-flota/space-os:estable'
limpiar

# E27 · la imagen que SI trae el runner: no se monta nada
preparar 'E27 runner dentro de la imagen'
export D_RUNNER_EN_IMAGEN=1
correr
codigo_es 0
log_dice 'runner: el de la imagen'
no_hubo '--volume'
limpiar

# E28 · la imagen no lo trae y tampoco hay copia en la instancia
preparar 'E28 sin runner en ningun lado'
rm -f "$RAIZ_TMP/migrar.mjs"
correr
codigo_es 1
log_dice 'Sin runner no se migra'
no_hubo 'pg_dump'
limpiar

# E29 · EL DEFECTO D2 · curl imprime 200 y LUEGO sale != 0 (contenedor recien
#       arrancado, `--max-time` agotado a mitad del cuerpo). La instancia
#       contesto 200: es un release SANO y no se toca. Antes el `|| echo 000`
#       pegaba un segundo codigo detras, "200000" no casaba con "200", y esto
#       terminaba en un `pg_restore` que pierde lo escrito desde el respaldo.
preparar 'E29 curl contesta 200 y sale != 0 (D2)'
export C_CODIGOS='200'
export C_SALIDAS='28'
correr
codigo_es 0
log_dice 'salud: 200 en el intento 1/2'
log_calla '200000'
no_hubo 'pg_restore'
no_hubo_regex 'docker start space-os$'
limpiar

# E30 · EL DEFECTO D2, su mitad cosmetica · un curl que falla imprime 000 por
#       `-w` y ademas sale != 0: en el log tiene que verse UN codigo, no dos.
preparar 'E30 el log ensena un solo codigo (D2)'
export C_CODIGOS='000 000 200 200'
export C_SALIDAS='7 7 0 0'
correr
codigo_es 4
log_dice 'salud: intento 1/2 -> 000'
log_calla '000000'
limpiar

# E31 · curl no llega ni a imprimir (binario ausente, OOM): sigue dando 000
preparar 'E31 curl mudo -> 000'
export C_CODIGOS='NADA NADA 200 200'
export C_SALIDAS='7 7 0 0'
correr
codigo_es 4
log_dice 'salud: intento 1/2 -> 000'
log_calla '000000'
limpiar

# E32 · EL DEFECTO D3 · no hay `pg_restore` con el que restaurar: codigo 5. En
#       ese punto la instancia esta CAIDA y el contenedor viejo esta aparcado
#       como `-anterior` y parado. Medido en el ensayo local: se rescato con un
#       `rename` + `start` en 8 s, y ese comando tiene que estar en el mensaje.
preparar 'E32 sin pg_restore: codigo 5 con rescate (D3)'
printf 'PG_RESTORE=pg_restore_que_no_existe\n' >>"$SPACE_OS_CONF"
export C_CODIGOS='000 000 200 200'
correr
codigo_es 5
log_dice 'VUELTA ATRAS A MEDIAS'
log_dice 'La instancia queda SIN servicio'
log_dice 'aparcado como space-os-anterior'
log_dice 'docker rename space-os-anterior space-os && docker start space-os'
no_hubo 'pg_restore '
limpiar

# ── F3.8 · reintentos con backoff, y un limite ─────────────────────────────

# E33 · LA BANDERA DEL COMANDO DE VERIFICACION · `--simular-fallo-pull` deja
#       ejercitar la politica de reintentos en una instancia de verdad sin
#       cortarle la red al droplet. El pull no llega: la instancia tiene que
#       quedar EXACTAMENTE como estaba, y los tres reintentos NUMERADOS en el
#       log. El conteo es el del plan: `grep -c "reintento" update.log` == 3.
preparar 'E33 --simular-fallo-pull (F3.8)'
correr --simular-fallo-pull
codigo_es 1
veces_en_log 3 'reintento'
log_dice 'reintento 1/3'
log_dice 'reintento 2/3'
log_dice 'reintento 3/3'
log_dice 'fallo el `docker pull`'
# El backoff, comprobado por lo que se le PIDE a `sleep`: 1 s, 5 s y 30 s.
hubo 'sleep 1'
hubo 'sleep 5'
hubo 'sleep 30'
# La simulacion no habla con el registry: se para antes de llamar a docker.
no_hubo 'docker pull'
# "Deja la instancia exactamente como estaba": ni respaldo, ni base, ni
# contenedor. Las tres se comprueban por separado.
no_hubo 'pg_dump'
no_hubo 'pg_restore'
no_hubo 'node scripts/migrar.mjs'
no_hubo '--detach'
no_hubo_regex 'docker (stop|rename|start) '
if [ -e "$SPACE_OS_DIR_ESTADO/version-anterior" ]; then mal 'se anoto version-anterior con un pull que no llego'; else bien; fi
if [ -z "$(ls -A "$SPACE_OS_DIR_ESTADO/respaldos" 2>/dev/null)" ]; then bien; else mal 'se respaldo con un pull que no llego'; fi
limpiar

# E34 · el pull falla DE VERDAD (no simulado): 1 intento + 3 reintentos = 4
#       llamadas a `docker pull`, y despues se rinde. Sin esto, "3 reintentos"
#       podria ser 1, 7 o infinito y el arnes no notaria la diferencia.
preparar 'E34 pull fallido: 4 intentos y se rinde (F3.8)'
export D_PULL_FALLA=1
correr
codigo_es 1
veces_regex 4 '^docker pull '
veces_en_log 3 'reintento'
hubo 'sleep 1'
hubo 'sleep 5'
hubo 'sleep 30'
no_hubo 'pg_dump'
no_hubo 'node scripts/migrar.mjs'
no_hubo '--detach'
limpiar

# E35 · la red intermitente, que es el caso que F3.8 existe para aguantar: los
#       dos primeros pull fallan, el tercero entra y el update SIGUE. Un
#       reintento que no reintenta de verdad no sirve de nada.
preparar 'E35 pull que se recupera al tercer intento (F3.8)'
export D_PULL_FALLA_VECES=2
correr
codigo_es 0
veces_regex 3 '^docker pull '
log_dice 'reintento 2/3'
log_dice 'OK: v0.4.2 sirviendo'
hubo 'sleep 1'
hubo 'sleep 5'
no_hubo 'sleep 30'
hubo 'pg_dump'
hubo '--detach'
limpiar

# E36 · EL LIMITE · una migracion que falla NO se reintenta NUNCA. Es la mitad
#       importante de F3.8: reintentar una migracion a medias es como se
#       corrompe una base. Se comprueba CONTANDO las llamadas al runner —una y
#       solo una—, porque "no se reintenta" no se ve en un log.
preparar 'E36 la migracion fallida no se reintenta (F3.8)'
export D_MIGRAR_CODIGO=2
export D_MIGRAR_SALIDA='ERROR migrar: 20260812_x.sql fallo a la mitad.'
correr
codigo_es 2
veces_regex 1 'node scripts/migrar.mjs'
veces_en_log 0 'reintento'
no_hubo '--detach'
no_hubo 'pg_restore'
limpiar

# E37 · lo mismo con el codigo 3 (historia distinta): tampoco se reintenta.
#       Los dos codigos salen por ramas distintas del `case`, asi que se
#       comprueban por separado.
preparar 'E37 el codigo 3 tampoco se reintenta (F3.8)'
export D_MIGRAR_CODIGO=3
export D_MIGRAR_SALIDA='ERROR migrar: 20260715_x.sql cambio de contenido.'
correr
codigo_es 3
veces_regex 1 'node scripts/migrar.mjs'
veces_en_log 0 'reintento'
no_hubo '--detach'
limpiar

# ── F3.7 · el respaldo sale del droplet ────────────────────────────────────

# E38 · LA TAREA · el respaldo se sube a Spaces con la ruta EXACTA del plan:
#       s3://space-os-respaldos/<instancia>/<AAAA-MM-DD-HHMM>.dump
preparar 'E38 el respaldo sube a Spaces (F3.7)'
correr
codigo_es 0
hubo_regex '^s3cmd .* put .* s3://space-os-respaldos/demo/[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4}\.dump$'
log_dice 'respaldo remoto'
log_calla 'RESPALDO REMOTO FALLIDO'
# `gsutil` es Google Cloud Storage y no habla con Spaces: el plan lo avisa
# expresamente y aqui se comprueba que nadie lo colo.
no_hubo_regex '(^| )gsutil( |$)'
# Se sube el respaldo de esta corrida, no otra cosa.
hubo_regex 's3cmd .*put .*respaldos/spaces_[0-9]+_[0-9]+\.dump'
limpiar

# E39 · EL CRITERIO DE ACEPTACION, SEGUNDA MITAD · la subida falla y el update
#       SIGUE —el respaldo local ya existe y basta para la vuelta atras— pero
#       NO pasa desapercibida.
preparar 'E39 subida fallida: el update sigue y queda escrito (F3.7)'
export S3_FALLA=1
correr
codigo_es 0
log_dice 'RESPALDO REMOTO FALLIDO'
log_dice 'OK: v0.4.2 sirviendo'
hubo '--detach'
# El respaldo local sigue en su sitio: es lo que hace que la subida pueda fallar
# sin detener nada.
if [ -n "$(ls -A "$SPACE_OS_DIR_ESTADO/respaldos" 2>/dev/null)" ]; then bien; else mal 'la subida fallida se llevo por delante el respaldo local'; fi
limpiar

# E40 · RETENCION LOCAL · 3 respaldos y ni uno mas. Cierra la segunda mitad de
#       D4: el directorio no se podaba NUNCA y en una instancia real son gigas
#       por noche. Los 3 que quedan son los mas recientes, y el de esta corrida
#       es uno de ellos (la vuelta atras lo necesita).
preparar 'E40 retencion: 3 respaldos locales (D4, F3.7)'
mkdir -p "$SPACE_OS_DIR_ESTADO/respaldos"
for viejo in 20250101_000000 20250102_000000 20250103_000000 20250104_000000 20250105_000000; do
  printf 'respaldo viejo\n' >"$SPACE_OS_DIR_ESTADO/respaldos/spaces_$viejo.dump"
done
correr
codigo_es 0
n_dumps="$(ls -1 "$SPACE_OS_DIR_ESTADO/respaldos"/spaces_*.dump 2>/dev/null | wc -l | tr -d ' ')"
if [ "$n_dumps" = 3 ]; then bien; else mal "quedaron $n_dumps respaldos locales, se esperaban 3"; fi
# El mas viejo se fue; el mas nuevo de los viejos se queda; el de esta corrida
# tambien (es el que nombra version-anterior).
if [ -e "$SPACE_OS_DIR_ESTADO/respaldos/spaces_20250101_000000.dump" ]; then mal 'el respaldo mas viejo no se podo'; else bien; fi
if [ -e "$SPACE_OS_DIR_ESTADO/respaldos/spaces_20250105_000000.dump" ]; then bien; else mal 'se podo un respaldo que estaba entre los 3 mas recientes'; fi
bk_actual="$(sed -n 's/^respaldo=//p' "$SPACE_OS_DIR_ESTADO/version-anterior" 2>/dev/null)"
if [ -s "$bk_actual" ]; then bien; else mal "la poda se llevo el respaldo de esta corrida ($bk_actual)"; fi
limpiar

# E41 · LA ASIMETRIA DE LA RETENCION · la poda REMOTA no la hace el script: son
#       30 dias por regla de ciclo de vida del bucket. Un `rm` mal escrito en un
#       script que corre en TODAS las instancias es una forma elegante de
#       perderlo todo, asi que aqui se comprueba que ese `rm` no existe.
preparar 'E41 el script NUNCA borra en el bucket (F3.7)'
correr
codigo_es 0
no_hubo_regex '^s3cmd .*(del|rm|expire|setlifecycle)'
no_hubo_regex '^aws s3 (rm|rb)'
no_hubo_regex '^aws s3api (delete-object|put-bucket-lifecycle)'
limpiar

# E42 · sin credenciales no se sube nada, y se dice con todas las letras: esa
#       instancia NO tiene respaldo fuera del droplet.
preparar 'E42 sin credenciales de Spaces (F3.7)'
sed -i '/^SPACES_KEY=/d; /^SPACES_SECRET=/d' "$SPACE_OS_CONF"
correr
codigo_es 0
log_dice 'respaldo remoto NO CONFIGURADO'
no_hubo 's3cmd'
no_hubo 'aws s3 cp'
hubo 'pg_dump'
hubo '--detach'
limpiar

# E43 · LAS CREDENCIALES NO VIAJAN EN ARGV · mismo criterio que la contrasena de
#       Postgres (E25): `--access_key=` en la linea de comandos es visible en
#       `ps` para cualquier usuario de la maquina.
preparar 'E43 la llave de Spaces no sale en ps (F3.7)'
correr
no_hubo 'SECRETO_FALSO'
no_hubo 'LLAVE_FALSA'
no_hubo_regex 's3cmd .*(--secret_key|--access_key)'
# Pero el cliente SI las recibe: por un archivo de configuracion aparte, y con
# el secreto dentro (si no, la subida "funcionaria" sin credenciales).
if grep -q 'CONFIG .*secreto=1' "$REG_S3ENV"; then bien; else mal 'el cliente no recibio las credenciales por un archivo de configuracion'; fi
# Y ese archivo se pide en 0600 ANTES de escribirle el secreto dentro.
hubo_regex '^chmod 600 '
limpiar

# E44 · no hay cliente de S3 instalado: es un fallo de subida como cualquier
#       otro. El update sigue y el log dice que instalar.
preparar 'E44 sin cliente s3 instalado (F3.7)'
rm -f "$BIN/s3cmd" "$BIN/aws"
correr
codigo_es 0
log_dice 'RESPALDO REMOTO FALLIDO'
log_dice 's3cmd'
hubo '--detach'
limpiar

# E45 · el segundo cliente que nombra el plan: sin `s3cmd`, `aws s3 cp` con
#       `--endpoint-url`, que es lo que hace hablar a la CLI de AWS con Spaces.
preparar 'E45 fallback a aws s3 cp --endpoint-url (F3.7)'
rm -f "$BIN/s3cmd"
correr
codigo_es 0
hubo_regex '^aws s3 cp .* s3://space-os-respaldos/demo/[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4}\.dump --endpoint-url https://nyc3\.digitaloceanspaces\.com$'
log_calla 'RESPALDO REMOTO FALLIDO'
no_hubo 'SECRETO_FALSO'
if grep -q 'AWS_SECRET_ACCESS_KEY=\[SECRETO_FALSO\]' "$REG_S3ENV"; then bien; else mal 'aws no recibio el secreto por el entorno'; fi
limpiar

# E46 · la poda solo mira los respaldos. Un `rm` con un patron flojo, en el
#       directorio de estado de todas las instancias, no se arregla despues.
preparar 'E46 la poda no toca lo que no es un respaldo (F3.7)'
mkdir -p "$SPACE_OS_DIR_ESTADO/respaldos/subdirectorio"
printf 'no soy un respaldo\n' >"$SPACE_OS_DIR_ESTADO/respaldos/LEEME.txt"
for viejo in 20250101_000000 20250102_000000 20250103_000000 20250104_000000; do
  printf 'respaldo viejo\n' >"$SPACE_OS_DIR_ESTADO/respaldos/spaces_$viejo.dump"
done
correr
codigo_es 0
if [ -e "$SPACE_OS_DIR_ESTADO/respaldos/LEEME.txt" ]; then bien; else mal 'la poda borro un archivo que no es un respaldo'; fi
if [ -d "$SPACE_OS_DIR_ESTADO/respaldos/subdirectorio" ]; then bien; else mal 'la poda borro un subdirectorio'; fi
limpiar

# E47 · sin `respaldo.sh` al lado no se actualiza. Fail-closed y ANTES de tocar
#       nada: mejor una instancia que no se actualiza que una que se actualiza
#       sin respaldo fuera del droplet y sin podar el disco.
preparar 'E47 falta respaldo.sh: se para antes de tocar nada (F3.7)'
export SPACE_OS_RESPALDO_SH="$RAIZ_TMP/respaldo.sh"   # no existe: es un tmp vacio
correr
codigo_es 1
# Y lo DICE: este es uno de los dos `salir` de antes del `source` que si llegan
# a avisar de que su log no puede viajar —el otro es el de E61, sin
# instancia.env—. El tercero, `flock` ausente, NO lo dice y no puede: sale antes
# del candado. La cabecera de update.sh afirmaba que "esos tres lo DICEN"; se
# midio el 20/08 y son dos. Este es el que la afirmacion tenia sin comprobar.
log_dice 'no hay con que subirlo'
log_dice 'respaldo.sh'
no_hubo 'docker pull'
no_hubo 'pg_dump'
no_hubo '--detach'
limpiar

# E48 · si falta INSTANCIA el prefijo sale del hostname. Subir a la RAIZ del
#       bucket seria escribir donde no toca —y con una llave por instancia con
#       permiso solo a su prefijo, ademas, fallaria con un 403.
preparar 'E48 sin INSTANCIA, el prefijo sale del hostname (F3.7)'
sed -i '/^INSTANCIA=/d' "$SPACE_OS_CONF"
export D_HOSTNAME=demo-owner
correr
codigo_es 0
hubo_regex 's3://space-os-respaldos/demo-owner/[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4}\.dump'
no_hubo_regex 's3://space-os-respaldos/[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4}\.dump'
limpiar

# E49 · H1 · LA PODA ORDENA POR ANTIGUEDAD, NO POR NOMBRE. E40 solo sembraba
#       nombres con formato de fecha, y por eso nadie vio esto: `sort` ordena la
#       RUTA, asi que cualquier dump con otro nombre —`spaces_x.dump`, el que el
#       propio `respaldo.sh` documenta para el uso a mano— ordena DESPUES de
#       `spaces_2026...` y cuenta como "de los mas recientes". El que sobra pasa
#       a ser el de ESTA corrida, y con el se van la subida a Spaces y el
#       archivo que la vuelta atras del paso 7a necesita.
#       Las fechas se ponen con `touch -t`: aqui la antiguedad real y el nombre
#       dicen cosas distintas a proposito.
preparar 'E49 la poda ordena por antiguedad, no por nombre (F3.7, H1)'
mkdir -p "$SPACE_OS_DIR_ESTADO/respaldos"
for suelto in x y z; do
  printf 'respaldo viejo\n' >"$SPACE_OS_DIR_ESTADO/respaldos/spaces_$suelto.dump"
done
touch -t 202501010000 "$SPACE_OS_DIR_ESTADO/respaldos/spaces_x.dump"
touch -t 202501020000 "$SPACE_OS_DIR_ESTADO/respaldos/spaces_y.dump"
touch -t 202501030000 "$SPACE_OS_DIR_ESTADO/respaldos/spaces_z.dump"
correr
codigo_es 0
bk_actual="$(sed -n 's/^respaldo=//p' "$SPACE_OS_DIR_ESTADO/version-anterior" 2>/dev/null)"
if [ -s "$bk_actual" ]; then bien; else mal "la poda se llevo el respaldo de esta corrida ($bk_actual): ordena por nombre, no por antiguedad"; fi
if [ -e "$SPACE_OS_DIR_ESTADO/respaldos/spaces_x.dump" ]; then mal 'el dump mas ANTIGUO (spaces_x.dump) sigue ahi: la poda no ordena por antiguedad'; else bien; fi
if [ -e "$SPACE_OS_DIR_ESTADO/respaldos/spaces_z.dump" ]; then bien; else mal 'se podo spaces_z.dump, que estaba entre los 3 mas recientes'; fi
n_dumps="$(ls -1 "$SPACE_OS_DIR_ESTADO/respaldos"/spaces_*.dump 2>/dev/null | wc -l | tr -d ' ')"
if [ "$n_dumps" = 3 ]; then bien; else mal "quedaron $n_dumps respaldos locales, se esperaban 3"; fi
# La cadena de consecuencias, que es lo que hace grave el defecto: sin el dump
# de esta corrida no hay nada que subir, y el update escribe RESPALDO REMOTO
# FALLIDO sin que haya fallado ninguna subida.
hubo_regex 's3cmd .*put .*respaldos/spaces_[0-9]+_[0-9]+\.dump'
log_calla 'RESPALDO REMOTO FALLIDO'
limpiar

# E50 · H2 · el resumen de la poda cuenta lo que RETIRO, no lo que se proponia
#       retirar. Con los `rm` fallando quedan los 6 dumps y la linea de resumen
#       decia "3 respaldo(s) retirados, quedan los 3 mas recientes": lo
#       contrario de lo ocurrido, y justo en la linea que alguien leeria para
#       saber si el disco se esta vaciando.
preparar 'E50 el resumen de la poda cuenta lo retirado de verdad (F3.7, H2)'
mkdir -p "$SPACE_OS_DIR_ESTADO/respaldos"
for viejo in 20250101_000000 20250102_000000 20250103_000000 20250104_000000 20250105_000000; do
  printf 'respaldo viejo\n' >"$SPACE_OS_DIR_ESTADO/respaldos/spaces_$viejo.dump"
done
export D_RM_DUMP_FALLA=1
correr
codigo_es 0
n_dumps="$(ls -1 "$SPACE_OS_DIR_ESTADO/respaldos"/spaces_*.dump 2>/dev/null | wc -l | tr -d ' ')"
if [ "$n_dumps" = 6 ]; then bien; else mal "el doble de rm no fallo como se esperaba: quedaron $n_dumps dumps, no 6"; fi
log_dice 'AVISO poda: no se pudo retirar'
log_calla 'poda local: 3 respaldo(s) retirados'
log_dice 'se querian retirar 3 y solo se retiraron 0'
# Y el fallo parcial sale por el codigo de retorno, que es lo que hace que el
# `if !` de update.sh —escrito en F3.7 y hasta hoy inalcanzable— sirva de algo.
log_dice 'AVISO: la poda de'
log_dice 'OK: v0.4.2 sirviendo'
limpiar

# E51 · H4 · el temporal con la llave de Spaces no sobrevive a una senal. El
#       `rm -f "$conf"` del final solo corre si el flujo LLEGA ahi: con un
#       SIGTERM a media subida el archivo con el secreto se queda en el disco.
#       Se ejecuta `respaldo.sh` a mano —la via que su propia cabecera
#       documenta— y se le manda TERM mientras el cliente sigue subiendo.
preparar 'E51 el temporal con la llave se borra tambien por senal (F3.7, H4)'
export S3_LENTO=3
suelto="$RAIZ_TMP/spaces_suelto.dump"
printf 'respaldo suelto\n' >"$suelto"
PATH="$BIN:$PATH" INSTANCIA=demo SPACES_KEY=LLAVE_FALSA SPACES_SECRET=SECRETO_FALSO \
  bash "$SPACE_OS_RESPALDO_SH" subir "$suelto" >"$SALIDA" 2>&1 &
hijo=$!
for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
  grep -q CONFIG_RUTA "$REG_S3ENV" 2>/dev/null && break
  sleep 0.3
done
kill -TERM "$hijo" 2>/dev/null || true
wait "$hijo"; CODIGO=$?
conf_temporal="$(sed -n 's/^s3cmd CONFIG_RUTA //p' "$REG_S3ENV" 2>/dev/null | tail -n1)"
if [ -n "$conf_temporal" ]; then bien; else mal 'el cliente no llego a recibir el archivo de configuracion: el escenario no probo nada'; fi
if [ -n "$conf_temporal" ] && [ -e "$conf_temporal" ]; then
  mal "el temporal con la llave de Spaces sobrevivio al SIGTERM: $conf_temporal"
  rm -f "$conf_temporal"
else
  bien
fi
# Y morir por una senal no es salir bien: el codigo lo tiene que decir.
if [ "$CODIGO" != 0 ]; then bien; else mal 'el script salio con 0 despues de un SIGTERM a media subida'; fi
# Y tiene que quedar DICHO. Esta comprobacion no es decoracion: medido el 18/08,
# bash ejecuta el `trap ... EXIT` tambien cuando lo mata una senal, asi que el
# archivo desaparece con el `trap` de EXIT solo. Lo que unicamente pueden dar los
# traps de TERM/INT/HUP es esta linea y un codigo de salida elegido; sin
# comprobarla, quitarlos no lo veria nadie (y de hecho no lo vio: el mutante
# escapaba).
log_dice 'a media subida'
limpiar

# E52 · LA TAREA · el log de la corrida sale al bucket con la ruta EXACTA del
#       plan: s3://space-os-logs/<instancia>/<AAAA-MM-DD-HHMM>.log. Y es OTRO
#       bucket, no el de F3.7: otra regla de ciclo de vida (90 dias, no 30) y
#       otro permiso.
preparar 'E52 el log sube al bucket (F3.9)'
correr
codigo_es 0
hubo_regex '^s3cmd .* put .* s3://space-os-logs/demo/[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4}\.log$'
log_dice 'log remoto OK'
# Lo que viaja son las lineas del propio script mas el codigo de salida, que es
# con lo que se diagnostica una corrida sin entrar por ssh.
subido_dice '1 · pull reg.example.com/space-os-flota/space-os:estable'
subido_dice 'OK: v0.4.2 sirviendo'
subido_dice 'salida: 0'
limpiar

# E53 · EL CORAZON DE F3.9, Y VA EN NEGATIVO · ni un dato de negocio en el log
#       que sale del droplet. Las dos vias de fuga son reales y estan medidas:
#       la salida cruda del runner de migraciones —un error de Postgres arrastra
#       la fila que lo provoco— y `docker logs --tail 30` del contenedor nuevo,
#       que son los registros de la APLICACION. Las dos entran hoy en
#       `update.log` por `eco`, y por eso `update.log` NO es lo que se sube.
#       Nombres de tabla y conteos son aceptables; cualquier fila, no.
preparar 'E53 ni un dato de negocio en el log que se sube (F3.9)'
export D_MIGRAR_SALIDA='ERROR: llave duplicada viola la restriccion de unicidad "arrendadores_tenant_rfc_uq" DETALLE: Ya existe la llave (tenant_id, rfc)=(rgb, XAXX010101000).'
export D_LOGS_SALIDA='[app] POST /api/clientes 500 cliente="Grupo Salinas SA de CV" contacto=jose.lopez@ejemplo.mx importe=184500.00'
export C_CODIGOS='500 500 200 200'
correr
codigo_es 4
# Lo crudo NO se pierde: sigue entero en el droplet, que es donde se mira
# cuando el bucket no basta. Filtrar no es tirar.
log_local_dice 'XAXX010101000'
log_local_dice 'Grupo Salinas SA de CV'
log_local_dice 'jose.lopez@ejemplo.mx'
# Y no sale de ahi.
subido_calla 'XAXX010101000'
subido_calla 'Grupo Salinas SA de CV'
subido_calla 'jose.lopez@ejemplo.mx'
subido_calla '184500.00'
# Tampoco las credenciales, que viven en el mismo entorno que todo lo demas.
subido_calla 'SECRETO_FALSO'
subido_calla 'LLAVE_FALSA'
# Y menos que ninguna la contrasena de Postgres, que es el peor string del
# entorno: hoy no sale porque cada linea que imprime la conexion pasa por
# `destino_de_url`, que corta el `usuario:clave@`. Un `registrar` que algun dia
# imprima "$DATABASE_URL" a secas mandaria la llave de la base a un bucket.
subido_calla 'cl@ve'
subido_calla 'cl%40ve'
# Y lo que SI tiene que llegar, porque sin eso el log no diagnostica nada.
subido_dice '7 · VUELTA ATRAS'
subido_dice 'salida: 4'
limpiar

# E54 · «salga bien o mal» es literal · el update aborta antes de migrar
#       —respaldo vacio, codigo 1— y el log viaja igual. Una actualizacion que
#       falla es justo la que hay que poder leer sin entrar al servidor.
preparar 'E54 el log sube tambien cuando el update falla (F3.9)'
export PGD_VACIO=1
correr
codigo_es 1
hubo_regex '^s3cmd .* put .* s3://space-os-logs/demo/[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4}\.log$'
subido_dice 'BACKUP VACIO'
subido_dice 'salida: 1'
limpiar

# E55 · sin credenciales el log no sale, y se dice con esas palabras: esa
#       instancia solo se puede diagnosticar entrando por ssh, que es justo lo
#       que el modelo evita. Mismo criterio que E42 con el respaldo.
preparar 'E55 sin credenciales el log no sale del droplet (F3.9)'
sed -i '/^SPACES_KEY=/d; /^SPACES_SECRET=/d' "$SPACE_OS_CONF"
correr
codigo_es 0
log_dice 'log remoto NO CONFIGURADO'
no_hubo 's3://space-os-logs'
limpiar

# E56 · lo que sube es ESTA corrida, no el historico. `update.log` se acumula
#       desde que la instancia nacio; subir el acumulado seria subir cada corrida
#       otra vez —y con ella todo lo que se filtrara en cualquiera de las
#       anteriores—. El publicable se vacia al empezar, dentro del candado.
preparar 'E56 el log del bucket es solo el de esta corrida (F3.9)'
export D_LOGS_SALIDA='rastro-de-la-primera-corrida'
export C_CODIGOS='500 500 200 200'
correr
# Segunda corrida, esta buena, con el `update.log` ya poblado por la primera.
export D_ID_CONTENEDOR='sha256:vieja'
unset D_LOGS_SALIDA
export C_CODIGOS='200'
: >"$REG_S3_SUBIDO"
correr
codigo_es 0
subido_dice 'salida: 0'
subido_calla 'VUELTA ATRAS'
subido_calla 'rastro-de-la-primera-corrida'
# Y el `update.log` del droplet SI conserva las dos corridas: es el historico.
log_local_dice 'VUELTA ATRAS'
limpiar

# E57 · el `--dry-run` tambien manda su log, y es a proposito: es la corrida
#       OBLIGATORIA la primera vez en cada instancia, o sea justo la que alguien
#       quiere leer desde fuera para saber si esa instancia quedo bien montada.
#       Sale de que la subida cuelga de `salir()`, que es la unica puerta.
preparar 'E57 el --dry-run tambien manda su log (F3.9)'
correr --dry-run
codigo_es 0
hubo_regex '^s3cmd .* put .* s3://space-os-logs/demo/[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4}\.log$'
subido_dice 'migraciones pendientes'
subido_dice 'salida: 0'
# Pero sigue sin tocar nada: ni respaldo, ni contenedor. Lo unico que sale del
# droplet es el relato de que no se hizo nada.
no_hubo 'pg_dump'
no_hubo_regex 's3://[^ ]*\.dump'
limpiar

# E58 · `LOGS_BUCKET` de la configuracion MANDA. Parece obvio y no lo es: el
#       valor por omision se declara arriba del todo, ANTES de sourcear
#       `instancia.env` —tiene que estar definido por si `salir()` se dispara
#       antes de leer la configuracion—, asi que si ese orden se invirtiera algun
#       dia la clave documentada dejaria de servir para nada y todas las
#       instancias escribirian en el mismo bucket sin que nadie lo notara.
preparar 'E58 LOGS_BUCKET de instancia.env manda (F3.9)'
sed -i 's/^LOGS_BUCKET=.*/LOGS_BUCKET=space-os-logs-de-pruebas/' "$SPACE_OS_CONF"
correr
codigo_es 0
hubo_regex '^s3cmd .* put .* s3://space-os-logs-de-pruebas/demo/[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4}\.log$'
no_hubo 's3://space-os-logs/'
# Y el bucket de los RESPALDOS no se mueve con el: son dos claves distintas.
hubo_regex '^s3cmd .* put .* s3://space-os-respaldos/demo/[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4}\.dump$'
limpiar

# E59 · INVALIDANTE 1 DE LA AUDITORIA · el que se encuentra el candado TOMADO
#       no escribe en el log publicable, porque ese archivo es de la OTRA
#       corrida. E7 comprobaba solo la mitad —«no sube», con `no_hubo s3cmd`—
#       y nunca abria el archivo que viaja. Y la otra mitad estaba rota: con
#       `SPACE_OS_UPDATE_EN_CANDADO` EXPORTADA antes del `flock`, el proceso de
#       fuera se quedaba con la variable a 1, asi que su linea de «ya hay otro
#       update en marcha» caia dentro del publicable de quien SI lo tenia y
#       viajaba al bucket dentro del objeto de esa corrida: dos historias
#       mezcladas en el mismo archivo, que es justo lo que el diseno evita.
preparar 'E59 el que encuentra el candado no ensucia el log de quien lo tiene (F3.9)'
export FLOCK_OCUPADO=1
mkdir -p "$SPACE_OS_DIR_LOG"
# El publicable de la corrida que TIENE el candado, a medio escribir.
printf '%s\n' '2026-08-18 10:00:00-0600  -- update · LA-CORRIDA-CON-EL-CANDADO' >"$PUBLICABLE"
correr
codigo_es 75
log_dice 'ya hay otro update en marcha'
# Lo de la otra corrida sigue intacto...
publicable_dice 'LA-CORRIDA-CON-EL-CANDADO'
# ...y no le han metido nada dentro.
publicable_calla 'ya hay otro update en marcha'
publicable_calla 'salida: 75'
limpiar

# E60 · INVALIDANTE 2 DE LA AUDITORIA · «al terminar, salga bien o mal, subir»
#       tambien vale para los fallos de CONFIGURACION, que son los de una
#       instancia mal aprovisionada: justo la clase de fallo que uno quiere
#       diagnosticar sin entrar al servidor del owner. Doce `salir "$EX_CONFIG"`
#       caian ANTES de que `respaldo.sh` estuviera sourceado, asi que escribian
#       el publicable y no subian nada: `subir_log_remoto` se rendia en su
#       `declare -F` sin decir una palabra.
preparar 'E60 el log sube tambien cuando la configuracion esta mal (F3.9)'
sed -i 's/^CANAL=.*/CANAL=produccion/' "$SPACE_OS_CONF"
correr
codigo_es 1
hubo_regex '^s3cmd .* put .* s3://space-os-logs/demo/[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4}\.log$'
subido_dice 'no es ni estable ni beta'
subido_dice 'salida: 1'
# Y sigue sin tocarse nada: lo que sube es el log, no el update.
no_hubo 'docker pull'
no_hubo 'pg_dump'
limpiar

# E61 · EL LIMITE QUE QUEDA, Y QUEDA DICHO · si el update muere ANTES de leer
#       `instancia.env` no hay credenciales de Spaces con que subir nada, asi
#       que ese log no puede viajar por definicion. Antes se callaba —un
#       `declare -F … || return 0` mudo—; ahora lo dice en el log local, que es
#       el unico sitio donde alguien puede leerlo en ese caso.
preparar 'E61 sin instancia.env el log no puede viajar, y se dice (F3.9)'
rm -f "$SPACE_OS_CONF"
correr
codigo_es 1
log_dice 'no existe'
log_dice 'no hay con que subirlo'
no_hubo 's3://space-os-logs'
limpiar

# ─── LA CREDENCIAL, CASO POR CASO (E62-E71) ────────────────────────────────
#  Cada escenario afirma TRES cosas de la misma URL, porque son tres fugas
#  distintas y hasta el 19/08 vivian en parseos distintos, cada uno mal a su
#  manera:
#    · que sale al ARCHIVO QUE VIAJA al bucket   -> `subido_*`
#    · que llega a ARGV, visible con `ps` para cualquier proceso del droplet
#      -> `argv_pg_es` + `no_hubo`
#    · que ENTRA por el entorno, entera -> `pgenv_es` / `pgenv_sin_definir`.
#  La tercera no es adorno: una contrasena que se pierde por el camino deja un
#  respaldo que no corre, y eso impide actualizar igual que la fuga.
#
#  Desde el 19/08 (decision M3) la conexion **dejo de viajar como URL**: en argv
#  van `-h`, `-p`, `-U` y `-d`, y nada mas. Por eso `argv_dbname_es` ya no
#  existe: no hay ningun `--dbname` que comprobar. Lo que se afirma ahora es que
#  las banderas son EXACTAMENTE esas cuatro, o sea que en la linea de comandos no
#  queda ni un byte que venga del `userinfo` ni de la consulta — bajo ninguna
#  codificacion, que es la parte que tres ciclos de lista negra no consiguieron.
#  Y aparte de esto, `limpiar` corre `argv_sin_marca` en TODOS los escenarios.

# E62 · HALLAZGO 3 · una contrasena con `@` sin codificar.
#       `destino_de_url` corta el `usuario:clave@` y su salida es la PRIMERA
#       linea de todo log que viaja. Cortaba por el PRIMER `@`, asi que de
#       `spaces:p@ssw0rd@localhost` dejaba `ssw0rd@localhost…`: un trozo de la
#       contrasena de Postgres. Hasta F3.9 eso se quedaba en el droplet; desde
#       F3.9 sale a un bucket, que es lo que cambio el perfil de riesgo.
#       En argv pasaba lo mismo con el otro parseo: `--dbname=…spaces@ssw0rd@…`.
preparar 'E62 la clave con @ sin codificar no sale del droplet (F3.9, hallazgo 3)'
usar_url "postgresql://spaces:p@ssw0rd-$MARCA_CLAVE@localhost:5433/spaces"
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
subido_calla 'ssw0rd'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
no_hubo 'ssw0rd'
pgenv_es PGPASSWORD "p@ssw0rd-$MARCA_CLAVE"
limpiar

# E63 · HALLAZGO 3, la otra mitad · con una `/` sin codificar en la contrasena
#       no se cortaba NADA: `postgresql://spaces:pa/ss@localhost:5433/spaces`
#       salia entera —usuario y clave— porque el patron exigia que el `@`
#       llegara antes de la primera barra. En argv, el mismo `[^@/]+@` hacia que
#       la URL ENTERA se pasara a `--dbname=`: la clave en `ps`, y sin
#       PGPASSWORD.
preparar 'E63 la clave con / sin codificar no sale del droplet (F3.9, hallazgo 3)'
usar_url "postgresql://spaces:pa/ss-$MARCA_CLAVE@localhost:5433/spaces"
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
subido_calla 'pa/ss'
subido_calla 'spaces:pa'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
no_hubo 'pa/ss'
pgenv_es PGPASSWORD "pa/ss-$MARCA_CLAVE"
limpiar

# E64 · REGRESION · una `?` dentro de la contrasena. El recorte del log quitaba
#       la consulta ANTES de cortar por el ultimo `@`, y con eso decapitaba la
#       cadena: de `spaces:cl?ve@localhost:5433/spaces` quedaba `spaces:cl`
#       —usuario y prefijo de la clave— y eso es lo que viajaba al bucket. La
#       version anterior a 70b8cc5 acertaba en este caso; libpq acepta esa URL,
#       o sea que es una instancia que funciona de verdad.
preparar 'E64 la clave con ? sin codificar no sale del droplet'
usar_url "postgresql://spaces:cl?ve-$MARCA_CLAVE@localhost:5433/spaces"
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
subido_calla 'spaces:cl'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
no_hubo 'cl?ve'
pgenv_es PGPASSWORD "cl?ve-$MARCA_CLAVE"
limpiar

# E65 · varias `@` seguidas: el corte tiene que ser por la ULTIMA, siempre. Es
#       el caso que separa "corta por el ultimo @" de "corta por el segundo @".
preparar 'E65 la clave con varias @ se corta por la ultima'
usar_url "postgresql://spaces:a@b@c-$MARCA_CLAVE@localhost:5433/spaces"
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
subido_calla 'b@c'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
no_hubo 'b@c'
pgenv_es PGPASSWORD "a@b@c-$MARCA_CLAVE"
limpiar

# E66 · el caso BIEN FORMADO, que es el que no puede romperse al arreglar los
#       demas: la clave va como %40 y hay que decodificarla para PGPASSWORD.
preparar 'E66 la clave codificada como %40 llega decodificada y no sale'
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
subido_calla 'cl%40ve'
subido_calla 'cl@ve'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
no_hubo 'cl%40ve'
no_hubo 'cl@ve'
pgenv_es PGPASSWORD "cl@ve-$MARCA_CLAVE"
limpiar

# E67 · sin contrasena en la URL (peer, trust o .pgpass). No hay nada que
#       esconder; lo que NO puede es inventarse un PGPASSWORD vacio —libpq
#       leeria una contrasena vacia en vez de caer a `.pgpass`— ni perder el
#       usuario.
preparar 'E67 URL sin contrasena: el usuario llega y no hay PGPASSWORD'
usar_url 'postgresql://spaces@localhost:5433/spaces'
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
pgenv_sin_definir PGPASSWORD
limpiar

# E68 · sin `@` ninguno: ni usuario ni clave. Sin `-U`, que no es lo mismo que
#       un `-U` vacio: libpq cae al usuario del sistema.
preparar 'E68 URL sin @: no hay usuario que pasar'
usar_url 'postgresql://localhost:5433/spaces'
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
argv_pg_es '-h localhost -p 5433 -d spaces'
pgenv_sin_definir PGPASSWORD
limpiar

# E69 · `@` al final y nada detras: no hay host. Antes seguia adelante con
#       `--dbname=postgresql://spaces@` y un `base=` vacio en el log; o sea,
#       respaldaba contra una URL sin destino. Ahora falla CERRADO: se para
#       antes de tocar nada y la cadena no se publica ni entera ni a trozos.
preparar 'E69 @ al final sin host: se para y no publica nada'
usar_url "postgresql://spaces:clavefinal-$MARCA_CLAVE@"
correr
codigo_es 1
log_dice 'no se puede interpretar'
subido_dice '(url no parseable)'
subido_calla 'clavefinal'
no_hubo 'pg_dump'
limpiar

# E70 · una barra invertida CRUDA en la contrasena, y ademas un %40 al lado.
#       Se resolvia dejando la URL entera en argv A PROPOSITO —"mejor una clave
#       visible en ps que un respaldo que no corre"—, y desde la regla del 19/08
#       esa salida ya no existe: la barra se DUPLICA antes del `printf '%b'`, y
#       con eso se puede decodificar el %40 sin comerse la `\v` como un tabulador
#       vertical. Las dos cosas en la misma clave porque el orden importa: al
#       reves, `cl\v%40e` saldria como `cl<VT>@e` y el respaldo no correria.
#       La URL solo va en `app.env`: `. "$CONF"` se comeria la barra invertida al
#       sourcear, que es un problema del formato de ese archivo y no del recorte.
preparar 'E70 la clave con barra invertida tampoco llega a argv'
printf 'DATABASE_URL=%s\nNODE_ENV=production\n' "postgresql://spaces:cl\\v%40e-$MARCA_CLAVE@localhost:5433/spaces" >"$RAIZ_TMP/app.env"
grep -v '^DATABASE_URL=' "$SPACE_OS_CONF" >"$SPACE_OS_CONF.tmp"
mv "$SPACE_OS_CONF.tmp" "$SPACE_OS_CONF"
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
subido_calla 'cl\v'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
no_hubo 'cl\v'
pgenv_es PGPASSWORD "cl\\v@e-$MARCA_CLAVE"
limpiar

# E71 · lo que NO es una URL. Una cadena de conexion en formato `clave=valor`
#       —que libpq acepta— no tiene nada que recortar, asi que el recorte la
#       publicaba ENTERA, contrasena incluida, en la primera linea del log que
#       viaja. Falla cerrado: si no se puede parsear, no se publica NADA de esa
#       cadena. Mismo criterio y mismas palabras que `destinoSeguro()` en
#       `scripts/migrar.mjs:225-232`.
preparar 'E71 lo que no es una URL no se publica a trozos'
printf 'DATABASE_URL=%s\nNODE_ENV=production\n' "host=localhost port=5433 dbname=spaces password=cl4v3-$MARCA_CLAVE" >"$RAIZ_TMP/app.env"
grep -v '^DATABASE_URL=' "$SPACE_OS_CONF" >"$SPACE_OS_CONF.tmp"
mv "$SPACE_OS_CONF.tmp" "$SPACE_OS_CONF"
correr
codigo_es 1
subido_dice '(url no parseable)'
subido_calla 'cl4v3'
subido_calla 'password='
no_hubo 'cl4v3'
limpiar

# E72 · la que no se entiende es la de `app.env`, y la del `instancia.env` esta
#       bien. Es el unico camino por el que la cadena entra en un mensaje ANTES
#       de que el update se pare —el de "bases DISTINTAS" imprime las dos—, asi
#       que es donde se ve si `destino_de_url` falla abierto o cerrado.
preparar 'E72 la URL de app.env que no se entiende tampoco se publica'
printf 'DATABASE_URL=%s\nNODE_ENV=production\n' "host=localhost dbname=spaces password=cl4v3-de-la-app-$MARCA_CLAVE" >"$RAIZ_TMP/app.env"
correr
codigo_es 1
log_dice 'bases DISTINTAS'
subido_dice '(url no parseable)'
subido_calla 'cl4v3-de-la-app'
no_hubo 'cl4v3-de-la-app'
limpiar

# E73 · el `--help` imprime un rango de lineas FIJO de la propia cabecera, asi
#       que se descuadra en silencio cada vez que alguien anade una linea
#       arriba. Paso el 19/08: documentar como se lee la URL de la base le comio
#       cuatro lineas a la ayuda y nada lo dijo. Se fija por los DOS extremos —la
#       ultima linea que le toca y la primera que ya no—, porque comprobar solo
#       una deja pasar la mitad de los descuadres.
#
#       El centinela de ABAJO cambio el 22/09: el bloque de la cabecera que
#       marcaba el limite decia «Cron: una vez al dia» y ya eran DOS crons
#       desde la tarea 6 (ADR 0037). Al corregir el texto, el `log_calla`
#       viejo habria pasado en verde por no existir la frase en ninguna parte
#       —un verde vacio, el mismo vicio que E73 existe para cazar—, asi que el
#       centinela sigue al texto nuevo. Corte remedido: `sed -n '2,168p'`
#       (`update.sh:515`) sigue siendo correcto porque las lineas nuevas van
#       DESPUES de la 168.
preparar 'E73 el --help imprime la cabecera ENTERA, sin comerse el final'
correr --help
codigo_es 0
log_dice 'fuera con `grep -c reintento'
log_calla 'Cron: DOS entradas al dia'
limpiar

# ─── LA CREDENCIAL EN LA CONSULTA (E74-E83) ────────────────────────────────
#  La familia de E62-E72 mira la credencial del `userinfo`. Esta mira la OTRA
#  via, la que hasta el 19/08 no miraba nadie: la CONSULTA. `?password=` y
#  `?sslpassword=` son parametros documentados de libpq y viajaban ENTEROS al
#  `--dbname`, o sea a `argv`, o sea a un `ps` de cualquier proceso del droplet.
#  Medido contra un Postgres real (contenedor efimero con `scram-sha-256`
#  forzado y control negativo, 19/08 — ojo, con el `pg_hba` por omision el
#  127.0.0.1 va por `trust` y TODO conecta, que es como se puede medir esto mal):
#    · `?password=` no es una forma inventada: libpq la acepta, y `pg-connection
#      -string` 2.14.0 —el parser de la app y de `scripts/migrar.mjs`— tambien;
#    · y GANA sobre la clave del `userinfo` en los DOS. Con `userinfo` mala y
#      consulta buena la conexion entra; al reves, falla la autenticacion.
#      **Con el valor VACIO no**: ahi libpq usa la vacia (y falla) mientras que
#      `pg-connection-string` se queda con la del `userinfo`. Los dos clientes
#      se separan justo en ese caso — E79.
#  Y la que se le escapo a TRES ciclos: el NOMBRE del parametro se
#  percent-decodifica antes de mirarse, asi que `?%70assword=`, `?passwor%64=` y
#  `?%70%61%73%73%77%6f%72%64=` son las tres `password` para libpq y para
#  `pg-connection-string`. Medidas las tres, contra los dos. E80-E82.
#  La otra mitad de estos escenarios es la que evita el arreglo destructivo:
#  `sslmode`, `sslrootcert`, `options`, `application_name`, `connect_timeout` y
#  `target_session_attrs` CAMBIAN COMO SE CONECTA. Perderlos dejaria sin poder
#  actualizarse a instancias que hoy funcionan, que es peor que la fuga que se
#  cierra. Desde M3 no van en argv: van por su variable PG*, medida una a una.

# E74 · `?password=` y ninguna clave en el userinfo. La fuga en su forma mas
#       pura: no habia NADA que recortar por el `@`, asi que la URL entera
#       —contrasena incluida— se pasaba a `--dbname`.
preparar 'E74 la clave de la consulta no llega a argv (F3.9, ciclo 3)'
usar_url "postgresql://spaces@localhost:5433/spaces?password=CLAVE-EN-LA-CONSULTA-$MARCA_CLAVE"
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
subido_calla 'CLAVE-EN-LA-CONSULTA'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
no_hubo 'CLAVE-EN-LA-CONSULTA'
no_hubo 'password='
pgenv_es PGPASSWORD "CLAVE-EN-LA-CONSULTA-$MARCA_CLAVE"
limpiar

# E75 · `?sslpassword=` — la frase de paso de la llave del certificado de
#       cliente. Es credencial igual, viajaba entera a argv, y sale de ahi; pero
#       NO se reenvia por el entorno, porque **libpq no tiene variable para ella**
#       (medido el 19/08 sobre `libpq.so.5.16` de `postgres:16-alpine`:
#       `PGSSLPASSWORD` no aparece ni una vez, y `PGSSLMODE`/`PGSSLKEY`/
#       `PGSSLCERT`/`PGSSLROOTCERT` si, cada una pegada a su palabra clave en la
#       tabla `PQconninfoOptions`). El primer intento de este ciclo la mandaba
#       por `PGSSLPASSWORD` y "funcionaba": una variable que nadie lee tampoco
#       estorba. Asi que se DESCARTA y el log lo dice — un descarte silencioso
#       dejaria sin respaldo, sin explicacion, a una instancia con la llave
#       cifrada. Y el `sslmode` que la acompana NO se pierde: se va a PGSSLMODE.
preparar 'E75 la frase de la llave sale de argv, se descarta y se dice (F3.9, ciclo 3)'
usar_url "postgresql://spaces:cl%40ve-$MARCA_CLAVE@localhost:5433/spaces?sslmode=verify-full&sslpassword=FRASE-DE-LA-LLAVE-$MARCA_CLAVE"
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
subido_calla 'FRASE-DE-LA-LLAVE'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
no_hubo 'FRASE-DE-LA-LLAVE'
no_hubo 'sslpassword'
pgenv_es PGPASSWORD "cl@ve-$MARCA_CLAVE"
pgenv_es PGSSLMODE 'verify-full'
pgenv_sin_definir PGSSLPASSWORD
log_dice 'PGSSLPASSWORD no existe en libpq 16'
limpiar

# E76 · las dos vias a la vez y las TRES credenciales en la misma URL. Fija la
#       precedencia medida: gana la de la consulta. Si se eligiera la del
#       `userinfo`, `pg_dump` se autenticaria con una clave distinta de la que
#       usa la app y el respaldo no correria — una fuga arreglada a cambio de
#       una instancia que ya no se actualiza.
preparar 'E76 con clave en el userinfo Y en la consulta, gana la de la consulta (F3.9, ciclo 3)'
usar_url "postgresql://spaces:CLAVE-DEL-USERINFO-$MARCA_CLAVE@localhost:5433/spaces?password=CLAVE-DE-LA-CONSULTA-$MARCA_CLAVE&sslpassword=FRASE-DE-LA-LLAVE-$MARCA_CLAVE"
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
subido_calla 'CLAVE-DEL-USERINFO'
subido_calla 'CLAVE-DE-LA-CONSULTA'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
no_hubo 'CLAVE-DEL-USERINFO'
no_hubo 'CLAVE-DE-LA-CONSULTA'
no_hubo 'FRASE-DE-LA-LLAVE'
pgenv_es PGPASSWORD "CLAVE-DE-LA-CONSULTA-$MARCA_CLAVE"
pgenv_sin_definir PGSSLPASSWORD
limpiar

# E77 · EL ESCENARIO QUE IMPIDE EL ARREGLO DESTRUCTIVO. Siete parametros que
#       cambian como se conecta, con la contrasena EN MEDIO —la posicion dificil—.
#       Ninguno puede perderse, y ninguno puede viajar en argv: cada uno tiene
#       que aparecer en su variable PG*, y DECODIFICADO, que es lo que cambia
#       respecto del ciclo anterior. `options=-c%20statement_timeout%3D0` en una
#       URL es `-c statement_timeout=0` en `PGOPTIONS`: una variable de entorno
#       no lleva percent-encoding, y reenviarla codificada le daria a Postgres un
#       `-c` que no entiende. Las ocho equivalencias estan medidas una a una
#       contra libpq 16 (19/08), con el servidor hablando TLS para poder aislar
#       las tres de SSL.
preparar 'E77 lo que cambia como se conecta llega intacto, por el entorno (F3.9, ciclo 3)'
usar_url "postgresql://spaces@localhost:5433/spaces?sslmode=require&password=CLAVE-EN-MEDIO-$MARCA_CLAVE&application_name=space-os-update&options=-c%20statement_timeout%3D0&connect_timeout=10&target_session_attrs=read-write&sslrootcert=/etc/ssl/ca.crt&sslcert=/etc/ssl/cli.crt&sslkey=/etc/ssl/cli.key"
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
subido_calla 'CLAVE-EN-MEDIO'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
no_hubo 'CLAVE-EN-MEDIO'
no_hubo 'sslmode'
no_hubo 'statement_timeout'
pgenv_es PGPASSWORD "CLAVE-EN-MEDIO-$MARCA_CLAVE"
pgenv_es PGSSLMODE 'require'
pgenv_es PGAPPNAME 'space-os-update'
pgenv_es PGOPTIONS '-c statement_timeout=0'
pgenv_es PGCONNECT_TIMEOUT '10'
pgenv_es PGTARGETSESSIONATTRS 'read-write'
pgenv_es PGSSLROOTCERT '/etc/ssl/ca.crt'
pgenv_es PGSSLCERT '/etc/ssl/cli.crt'
pgenv_es PGSSLKEY '/etc/ssl/cli.key'
limpiar

# E78 · LA AMBIGUEDAD, TAL Y COMO ES · una URL SIN credencial cuya consulta
#       lleva un `@` (`?application_name=space-os@demo`, que libpq acepta) se lee
#       como si tuviera credencial. Lo que documentaban el README y la cabecera
#       —"se para con salida 1"— solo pasa si la URL NO lleva puerto: con puerto,
#       `localhost` cuela como usuario, `demo` cuela como host y el update SIGUE.
#       Esto NO es lo deseable, es lo MEDIDO: arreglar el parseo esta fuera del
#       alcance de este ciclo por decision de Jochelo, asi que se fija aqui para
#       que nadie lo cambie sin enterarse, y los documentos se corrigen para que
#       digan esto y no otra cosa. Lo que si cambia es el mensaje: un fallo de
#       PARSEO se presentaba como un fallo de RESPALDO, y eso manda a una
#       persona a mirar `pg_dump` cuando el problema esta en la URL.
preparar 'E78 la URL ambigua CON puerto no se para: el mensaje lo dice (F3.9, ciclo 3)'
usar_url 'postgresql://localhost:5433/spaces?application_name=space-os@demo'
export PGD_FALLA=1
correr
codigo_es 1
log_dice 'BACKUP VACIO'
log_dice 'base=demo'
log_dice 'lo que fallo fue interpretar DATABASE_URL'
limpiar

# E79 · `?password=` con el valor VACIO y una clave de verdad en el `userinfo`.
#       Salio de escribir el arreglo del ciclo anterior, no de la auditoria: si
#       la URL se RECONSTRUIA mirando «hay contrasena» en vez de «habia algo que
#       quitar», la consulta vacia pisaba a la del userinfo, la clave efectiva
#       quedaba vacia, no se reescribia nada y la URL ENTERA se iba a argv.
#       Desde M3 esa clase de fallo ya no se puede escribir: no hay ninguna URL
#       que reconstruir, asi que no hay decision de "reescribir o no" que
#       equivocarse. El escenario se queda porque fija la PRECEDENCIA, que es lo
#       unico que aqui sigue siendo una decision — y es el caso en el que los dos
#       clientes NO coinciden: libpq se queda con la vacia de la consulta,
#       `pg-connection-string` con la del `userinfo` (medido, 19/08). Se sigue a
#       libpq, que es quien va a conectar.
preparar 'E79 la consulta vacia no deja la clave del userinfo en argv (F3.9, ciclo 3)'
usar_url "postgresql://spaces:SECRETO-DEL-USERINFO-$MARCA_CLAVE@localhost:5433/spaces?password="
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
subido_calla 'SECRETO-DEL-USERINFO'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
no_hubo 'SECRETO-DEL-USERINFO'
pgenv_sin_definir PGPASSWORD
limpiar

# ─── LAS CODIFICACIONES DEL NOMBRE (E80-E83) ───────────────────────────────
#  Los tres casos que cazaron a los tres ciclos anteriores, uno por ciclo, mas
#  el que se habia declarado "limite conocido". Todos son el MISMO parametro
#  `password` escrito de otra manera, porque libpq percent-decodifica el NOMBRE
#  del parametro antes de mirarlo. Filtrar por nombre literal nunca los iba a
#  ver: no hay lista negra completa sobre un espacio que se decodifica.

# E80 · `?%70assword=` — la `p` codificada. Es la que rompio el ciclo 3: la
#       lista negra buscaba la cadena `password` y aqui no esta escrita.
#       Comprobado conectando de verdad contra un Postgres con `scram-sha-256`:
#       libpq la usa, y `pg-connection-string` 2.14.0 tambien.
preparar 'E80 ?%70assword= es `password` para libpq, y tampoco llega a argv (M3)'
usar_url "postgresql://spaces@localhost:5433/spaces?%70assword=CLAVE-CODIFICADA-$MARCA_CLAVE"
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
subido_calla 'CLAVE-CODIFICADA'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
no_hubo 'CLAVE-CODIFICADA'
no_hubo '%70assword'
pgenv_es PGPASSWORD "CLAVE-CODIFICADA-$MARCA_CLAVE"
limpiar

# E81 · `?passwor%64=` — la `d` codificada, o sea la misma clase por el otro
#       extremo de la palabra. Un filtro por prefijo tampoco la ve.
preparar 'E81 ?passwor%64= tampoco llega a argv (M3)'
usar_url "postgresql://spaces@localhost:5433/spaces?passwor%64=CLAVE-POR-EL-FINAL-$MARCA_CLAVE"
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
subido_calla 'CLAVE-POR-EL-FINAL'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
no_hubo 'CLAVE-POR-EL-FINAL'
no_hubo 'passwor%64'
pgenv_es PGPASSWORD "CLAVE-POR-EL-FINAL-$MARCA_CLAVE"
limpiar

# E82 · `?%70%61%73%73%77%6f%72%64=` — el nombre entero codificado. El caso
#       limite de la clase: no queda ni una letra de `password` a la vista.
preparar 'E82 el nombre entero codificado tampoco llega a argv (M3)'
usar_url "postgresql://spaces@localhost:5433/spaces?%70%61%73%73%77%6f%72%64=CLAVE-TODA-CODIFICADA-$MARCA_CLAVE"
correr
codigo_es 0
subido_dice 'base=localhost:5433/spaces'
subido_calla 'CLAVE-TODA-CODIFICADA'
argv_pg_es '-h localhost -p 5433 -U spaces -d spaces'
no_hubo 'CLAVE-TODA-CODIFICADA'
no_hubo '%70%61'
pgenv_es PGPASSWORD "CLAVE-TODA-CODIFICADA-$MARCA_CLAVE"
limpiar

# E83 · `?PASSWORD=` en mayusculas. El ciclo 2 lo declaro "limite conocido y
#       aceptado": libpq lo rechaza («invalid URI query parameter: "PASSWORD"»,
#       medido), asi que esa URL no ha funcionado nunca en ninguna instancia
#       —pero el parametro SI viajaba a argv, con su valor dentro, antes de que
#       el respaldo muriera con el mensaje de libpq. Desde M3 no hay limite que
#       aceptar: lo que no tiene equivalente PG* no pasa, se para ANTES de tocar
#       nada, y el mensaje nombra el parametro (nunca su valor).
preparar 'E83 ?PASSWORD= en mayusculas se para y no deja el valor en argv (M3)'
usar_url "postgresql://spaces@localhost:5433/spaces?PASSWORD=CLAVE-EN-MAYUSCULAS-$MARCA_CLAVE"
correr
codigo_es 1
log_dice '`PASSWORD` en la consulta y no hay variable de entorno PG*'
log_calla 'CLAVE-EN-MAYUSCULAS'
subido_calla 'CLAVE-EN-MAYUSCULAS'
no_hubo 'CLAVE-EN-MAYUSCULAS'
no_hubo 'pg_dump'
limpiar

# ─── LOS DOS LIMITES QUE M3 NO ARREGLA (E84-E85) ───────────────────────────
#  Estan aqui para saber que NO EMPEORAN, no porque funcionen. Los dos paran en
#  seco con salida 1 y sin tocar nada, que es el fallo correcto aunque no sea el
#  comportamiento deseable; arreglarlos esta fuera del alcance por decision de
#  Jochelo. Comprobado que dan lo mismo antes y despues de M3.

# E84 · multi-host (`host1:5432,host2:5432`), que libpq acepta para failover. La
#       coma no pasa el guard del destino, asi que falla cerrado. Con banderas
#       sueltas tampoco se podria: `-h` acepta la lista, pero repartir puertos
#       por host exige entender la sintaxis entera y no se entiende.
preparar 'E84 la URL multi-host sigue parando en seco, sin publicar nada (M3)'
usar_url "postgresql://spaces:CLAVE-MULTIHOST-$MARCA_CLAVE@host1:5432,host2:5432/spaces"
correr
codigo_es 1
log_dice 'no se puede interpretar'
subido_dice '(url no parseable)'
subido_calla 'CLAVE-MULTIHOST'
no_hubo 'pg_dump'
limpiar

# E85 · la URL de socket unix (`postgresql:///spaces?host=/var/run/postgresql`).
#       No hay host antes de la barra, asi que el guard del destino la rechaza
#       ANTES de mirar la consulta — el `host=` de ahi dentro no llega ni a
#       clasificarse. Mismo fallo cerrado que antes de M3.
preparar 'E85 la URL de socket unix sigue parando en seco (M3)'
usar_url 'postgresql:///spaces?host=/var/run/postgresql'
correr
codigo_es 1
log_dice 'no se puede interpretar'
subido_dice '(url no parseable)'
no_hubo 'pg_dump'
limpiar


# ─── LOS MENSAJES DE URGENCIA, EN SUS DOS CARAS (E86-E88) ──────────────────
#  La frase del contenedor aparcado se escribia FIJA en los dos `salir` de
#  "VUELTA ATRAS A MEDIAS", pero solo es cierta cuando el `rename` de 5b se
#  hizo. Si fallo, el contenedor viejo conserva SU nombre y `-anterior` NO
#  existe —lo borro el `docker rm -f` de 5b—, asi que el mensaje mandaba al
#  operador, a las cuatro de la manana, a un contenedor que no esta. El comando
#  de rescate ya se calculaba; la frase que va delante, no. Estos dos escenarios
#  fijan la cara que faltaba, y E18/E32 fijan la otra: entre los cuatro, la
#  condicion de `comando_rescate` queda mordida por los dos lados.

# E86 · el rename de 5b fallo Y la restauracion fallo: codigo 5 por la puerta de
#       `pg_restore` fallido. `D_RUN_FALLA=1` acompana al rename fallido porque
#       es lo que pasa de verdad: si el viejo conserva el nombre, el nuevo no
#       puede nacer con el.
preparar 'E86 rename fallido + restauracion fallida: la frase no miente (H1)'
export D_RENAME_FALLA=1
export D_RUN_FALLA=1
export PGR_CODIGO=1
correr
codigo_es 7
log_dice 'LA BASE QUEDO VACIA'
log_dice 'La instancia queda SIN servicio'
log_calla 'aparcado como space-os-anterior'
log_dice 'conserva su nombre space-os'
log_dice 'docker start space-os'
log_calla 'docker rename space-os-anterior space-os'
limpiar

# E87 · la MISMA situacion por la otra puerta: no hay `pg_restore` con el que
#       restaurar. Son dos `salir` distintos con el mismo parrafo, y hasta hoy
#       los dos lo tenian mal.
preparar 'E87 rename fallido y sin pg_restore: la otra cara del mismo mensaje (H1)'
printf 'PG_RESTORE=pg_restore_que_no_existe\n' >>"$SPACE_OS_CONF"
export D_RENAME_FALLA=1
export D_RUN_FALLA=1
correr
codigo_es 5
log_dice 'VUELTA ATRAS A MEDIAS'
log_dice 'La instancia queda SIN servicio'
log_calla 'aparcado como space-os-anterior'
log_dice 'conserva su nombre space-os'
log_dice 'docker start space-os'
log_calla 'docker rename space-os-anterior space-os'
no_hubo 'pg_restore '
limpiar

# E88 · `PULL_ESPERAS=` vacio en instancia.env = NINGUN reintento, que es lo que
#       dicen el comentario del codigo y el README. Con `${PULL_ESPERAS:-…}` no
#       era cierto: los dos puntos sustituyen tambien el valor vacio, salian los
#       tres reintentos de siempre y el operador que queria desactivarlos no
#       tenia forma de saber que no lo habia hecho (solo un ESPACIO funcionaba).
preparar 'E88 PULL_ESPERAS vacio = ningun reintento (H-1)'
printf 'PULL_ESPERAS=\n' >>"$SPACE_OS_CONF"
correr --simular-fallo-pull
codigo_es 1
veces_en_log 0 'reintento'
no_hubo_regex '^sleep '
log_dice 'esperas de ninguna s'
limpiar
# ── D1 · LA VUELTA ATRAS DEVUELVE LA BASE COMO ESTABA ──────────────────────
# El defecto, medido: `pg_restore --clean --if-exists` solo suelta los objetos
# que estan DENTRO del dump. Los que creo la migracion del release fallido
# SOBREVIVEN a la restauracion —medido en Postgres 16.14: la tabla del ensayo
# seguia ahi (`existe? t`) y `schema_migrations` volvia a sus filas de antes sin
# ella (`registrada? f`)—. Con una migracion no idempotente encima, el mismo
# release ya no se puede volver a aplicar NUNCA: el segundo intento muere con
# «relation ... already exists» y sale 2, y el cron lo reintenta cada noche.
# La prueba de que el dump BASTA para rehacer la base entera —incluida la RLS y
# los permisos del rol restringido— no cabe aqui, que no habla con ninguna base:
# esta en `pruebas-vuelta-atras-real.sh`, contra un Postgres de verdad.

# E89 · EL ARREGLO DE D1 · la restauracion va sobre un esquema LIMPIO, y en este
#       orden: se comprueba que el respaldo se puede leer, se tira el esquema, se
#       restaura, y se RELEE la huella para comprobar que la base volvio. El
#       orden es la mitad del contrato: tirar el esquema despues de restaurar
#       dejaria la base vacia, y comprobar el respaldo despues de tirarlo no
#       comprobaria nada.
preparar 'E89 la vuelta atras restaura sobre un esquema limpio (D1)'
export C_CODIGOS='000 000 200 200'
correr
codigo_es 4
hubo 'drop schema public cascade'
hubo 'create schema public authorization'
# El `drop` va por la MISMA conexion que el respaldo y la restauracion: mismas
# banderas y la credencial por el ENTORNO, nunca por argv. Una conexion propia
# seria otra forma de acabar tirando el esquema de la base equivocada.
hubo 'psql -h localhost -p 5433 -U spaces -d spaces'
if grep -qF -- "psql PGPASSWORD=[cl@ve-$MARCA_CLAVE]" "$REG_PGENV" 2>/dev/null; then bien
else mal 'el psql del drop no recibio la credencial por el entorno'; fi
# Y el SQL viaja LITERAL. Si el `$$` del bloque se expandiera —heredoc sin
# comillas— psql recibiria un numero de proceso donde va el delimitador, y el
# `drop` moriria en la base con un error de sintaxis en vez de limpiar nada.
hubo 'do $$'
# UNA sola limpieza, y ni una peticion rechazada por el camino: si aparece la
# frase del rechazo es que alguien llamo a la funcion fuera de su sitio, y eso
# hay que verlo aunque el guard lo haya parado.
veces_regex 1 'drop schema public cascade'
log_calla 'LIMPIEZA DE ESQUEMA RECHAZADA'
antes_que '--list' 'drop schema public cascade'
antes_que 'drop schema public cascade' '--single-transaction'
# La tercera lectura de la huella: la de DESPUES de restaurar. Sin ella el
# arreglo no se comprueba a si mismo, y un arreglo que no se comprueba vuelve.
# Y una CUARTA "docker run --rm --interactive" que no es huella: la sonda de
# estado del ADR 0037 (tarea 5), que corre una vez por corrida ANTES del
# respaldo. Sin tabla (el default de este escenario, que no la configura) cae
# en "actualiza como siempre" y no cambia nada mas de este caso.
veces_regex 4 'docker run --rm --interactive'
log_dice 'la base volvio a su huella de antes de migrar'
log_dice 'comprobado releyendola'
log_dice 'VUELTA ATRAS COMPLETA'
limpiar

# E90 · Y SI NO VOLVIO, SE GRITA · la huella de despues de restaurar no coincide
#       con la de antes de migrar. Puede pasar: el `drop` limpia el esquema
#       `public` y un release podria haber dejado algo FUERA de el. La instancia
#       sirve —el servicio vuelve— pero el codigo NO puede ser el mismo 4 de una
#       vuelta atras limpia, o nadie se entera nunca.
preparar 'E90 la huella no coincide tras restaurar: se grita (D1)'
export C_CODIGOS='000 000 200 200'
export D_HUELLA_3='esq-otro reg-otro 66'
correr
codigo_es 6
log_dice 'LA BASE NO VOLVIO'
log_dice 'esq-viejo reg-viejo 0'
log_dice 'esq-otro reg-otro 66'
log_calla 'VUELTA ATRAS COMPLETA'
limpiar

# E91 · LO QUE NO SE PUEDE SABER NO SE AFIRMA (la leccion de H1) · si la huella
#       no se puede releer despues de restaurar, el mensaje no dice que la base
#       cambio ni que volvio: dice que NO CONSTA. El codigo es el mismo 6, que
#       es "mirala", no el 4 de "todo en su sitio".
preparar 'E91 la huella no se puede releer tras restaurar: no consta (D1)'
export C_CODIGOS='000 000 200 200'
export D_HUELLA_3='FALLA'
correr
codigo_es 6
log_dice 'NO consta que la base haya vuelto'
# Y NO dice lo de E90: no consta que volviera no es lo mismo que no volvio. La
# frase que se calla es LA MISMA que el otro escenario afirma, palabra por
# palabra, o esta comprobacion no estaria comprobando nada.
log_calla 'LA BASE NO VOLVIO'
log_calla 'VUELTA ATRAS COMPLETA'
limpiar

# E92 · EL `pg_restore` SIN GUARDA `-s "$BK"` · el respaldo desaparece entre el
#       `pg_dump` y la vuelta atras (disco lleno, o la poda que ordenaba por
#       nombre y se llevaba el dump de la corrida en marcha, H1 de F3.7). Sin
#       respaldo NO se tira el esquema: eso seria perderlo todo. La base queda
#       intacta —con las migraciones nuevas— y hay que mirarla.
preparar 'E92 el respaldo desaparecio: no se tira nada (D1)'
export C_CODIGOS='000 000'
export D_BORRAR_RESPALDOS_EN="$SPACE_OS_DIR_ESTADO/respaldos"
correr
codigo_es 5
log_dice 'no sirve para restaurar'
log_dice 'NO se toco la base'
no_hubo 'drop schema public cascade'
no_hubo_regex 'pg_restore .*--single-transaction'
log_dice 'La instancia queda SIN servicio'
log_dice 'docker rename space-os-anterior space-os && docker start space-os'
limpiar

# E93 · el respaldo esta ahi y NO ESTA VACIO, pero no se puede leer: truncado a
#       la mitad, o de otra version. Medido: `pg_restore --list` sobre un dump
#       truncado sale 1. Es la unica forma barata de saber ANTES de tirar el
#       esquema que ese respaldo no va a servir para rehacerlo.
preparar 'E93 el respaldo no se puede ni listar: no se tira nada (D1)'
export C_CODIGOS='000 000'
export PGR_LIST_CODIGO=1
correr
codigo_es 5
log_dice 'no sirve para restaurar'
log_dice 'NO se toco la base'
no_hubo 'drop schema public cascade'
no_hubo_regex 'pg_restore .*--single-transaction'
limpiar

# E94 · no hay `psql` con el que dejar el esquema limpio. Mismo criterio que la
#       falta de `pg_restore` (E32): se para ANTES de tocar nada, la base se
#       queda con las migraciones nuevas y el mensaje trae el comando que
#       devuelve el servicio.
preparar 'E94 sin psql no se puede limpiar el esquema (D1)'
printf 'PSQL=psql_que_no_existe\n' >>"$SPACE_OS_CONF"
export C_CODIGOS='000 000'
correr
codigo_es 5
log_dice 'VUELTA ATRAS A MEDIAS'
log_dice 'NO se toco la base'
log_dice 'La instancia queda SIN servicio'
log_dice 'docker rename space-os-anterior space-os && docker start space-os'
no_hubo_regex 'pg_restore .*--single-transaction'
limpiar

# E95 · el `drop` se pide y la limpieza FALLA (el caso medido es el rol que no es
#       dueno del esquema: «must be owner of schema public», y ahi la base queda
#       intacta). No se restaura encima: restaurar sobre el esquema sucio es
#       justo el defecto D1, y hacerlo callando seria peor que no restaurar.
#
#       Y el mensaje NO puede afirmar que la base sigue entera. Desde este lado
#       solo se ve un codigo de salida de `psql`: si el que murio fue el CLIENTE
#       despues de que el servidor confirmara el bloque, el esquema quedo
#       recreado y VACIO con este mismo codigo 1. Es la clase H1 —lo que no se
#       sabe no se afirma— y por eso aqui se exige lo contrario de lo que se
#       exigia hasta el 20/08: que la frase incondicional NO este.
preparar 'E95 la limpieza del esquema falla: no se restaura, y no se afirma de mas (D1)'
export C_CODIGOS='000 000'
export PSQL_CODIGO=1
correr
codigo_es 5
log_dice 'no se pudo dejar el esquema limpio'
log_calla 'La base NO se vacio'
log_dice 'este script NO lo comprobo'
log_dice 'Mira la base ANTES de decidir'
hubo 'drop schema public cascade'
no_hubo_regex 'pg_restore .*--single-transaction'
log_dice 'La instancia queda SIN servicio'
limpiar

# ─── EL `=` PERCENT-ENCODED (E96-E98) ──────────────────────────────────────
#  Hallazgo de la auditoria de F3.9 y M3 del 20/08, medido con este mismo arnes.
#  Familia de E83 aunque lleven numero alto: aqui se numera por orden de
#  creacion, no por tema.
#
#  Cuando el `=` que separa nombre y valor va PERCENT-ENCODED, no hay separador
#  que partir: `nombre` se queda con el par entero y `decodificar_porciento` lo
#  convierte en `password=SECRETO`. Ese token acababa en
#  `URL_CONSULTA_NO_SOPORTADO` y de ahi al mensaje de `update.sh`, que va al log
#  PUBLICABLE — el que sube al bucket de la flota, donde dura 90 dias y lo lee
#  quien tenga la llave de logs, no la de la base.
#
#  El propio codigo promete lo contrario dos lineas antes: «El mensaje nombra el
#  PARAMETRO, nunca su valor». Era cierto solo mientras hubiera separador.
#
#  Cae por M2 (19/08): cualquier fragmento de credencial que salga de la
#  instancia es invalidante. La atenuante esta medida y no lo salva: una URL asi
#  NUNCA conecta —libpq exige un `=` crudo— pero el escenario real no es un
#  ataque, es un dedo, y el update publica la clave al fallar.

preparar 'E96 el = percent-encoded no publica la clave en el log que sale (M2)'
usar_url "postgresql://spaces@localhost:5433/spaces?password%3DCLAVE-PCT-$MARCA_CLAVE"
correr
codigo_es 1
log_dice '`password`'
log_calla 'CLAVE-PCT'
publicable_calla 'CLAVE-PCT'
subido_calla 'CLAVE-PCT'
no_hubo 'CLAVE-PCT'
no_hubo 'pg_dump'
limpiar

preparar 'E97 lo mismo con sslpassword, que es la otra que lleva secreto (M2)'
usar_url "postgresql://spaces@localhost:5433/spaces?sslpassword%3DCLAVE-SSLPCT-$MARCA_CLAVE"
correr
codigo_es 1
log_dice '`sslpassword`'
log_calla 'CLAVE-SSLPCT'
publicable_calla 'CLAVE-SSLPCT'
subido_calla 'CLAVE-SSLPCT'
no_hubo 'CLAVE-SSLPCT'
limpiar

# E98 · el contrafactual, y es el que impide que el arreglo se pase de listo:
#       con separador de verdad, el mensaje SIGUE nombrando el parametro y el
#       valor sigue sin salir. Si alguien "arreglara" esto cortando por lo bruto,
#       aqui se ve.
preparar 'E98 con separador de verdad el mensaje sigue nombrando el parametro'
usar_url "postgresql://spaces@localhost:5433/spaces?raro=CLAVE-RARA-$MARCA_CLAVE"
correr
codigo_es 1
log_dice '`raro`'
log_calla 'CLAVE-RARA'
publicable_calla 'CLAVE-RARA'
limpiar

# E99 · el nombre percent-codificado CON separador de verdad. Lo que E98 decia
#       cubrir y no cubria: `raro` es ASCII plano. Aqui el nombre viaja
#       codificado y el separador es un `=` crudo, asi que el mensaje tiene que
#       nombrar `raro` igual. Hallazgo H3 de la auditoria de `8f81c3e`.
preparar 'E99 un nombre percent-codificado se nombra decodificado, sin su valor'
usar_url "postgresql://spaces@localhost:5433/spaces?%72aro=CLAVE-CODIF-$MARCA_CLAVE"
correr
codigo_es 1
log_dice '`raro`'
log_calla 'CLAVE-CODIF'
publicable_calla 'CLAVE-CODIF'
limpiar

# ─── EL `=` EN DOBLE ENCODING, Y EL `?` ESCONDIDO (E100-E102) ──────────────
#  Hallazgos H1 y H2 de la auditoria de `8f81c3e` (20/08). El arreglo de ese
#  commit podaba por un `=` LITERAL, y `decodificar_porciento` corre ANTES: basta
#  con que el `=` llegue como `%253D` para que el nombre decodificado sea
#  `password%3DSECRETO`, sin ningun `=` que podar. La clase seguia abierta.
#
#  Es EXACTAMENTE lo que este mismo archivo ya advertia en `update.sh:865-876`:
#  «una lista negra sobre un espacio de nombres que se decodifica no se puede
#  demostrar completa. Siempre queda otra codificacion». La leccion de M3,
#  repetida por tercera vez.
#
#  Por eso ahora se hace al reves: se publica SOLO la tirada inicial de
#  `[A-Za-z_0-9]` —la forma que tiene un parametro de libpq— y todo lo demas se
#  corta. Lista BLANCA. Da igual cuantas veces este codificado el separador.

preparar 'E100 el = en DOBLE encoding tampoco publica la clave (M2)'
usar_url "postgresql://spaces@localhost:5433/spaces?password%253DCLAVE-DOBLE-$MARCA_CLAVE"
correr
codigo_es 1
log_dice '`password`'
log_calla 'CLAVE-DOBLE'
publicable_calla 'CLAVE-DOBLE'
subido_calla 'CLAVE-DOBLE'
no_hubo 'CLAVE-DOBLE'
limpiar

preparar 'E101 ni en TRIPLE encoding, que es donde muere la lista negra (M2)'
usar_url "postgresql://spaces@localhost:5433/spaces?password%25253DCLAVE-TRIPLE-$MARCA_CLAVE"
correr
codigo_es 1
log_dice '`password`'
log_calla 'CLAVE-TRIPLE'
publicable_calla 'CLAVE-TRIPLE'
subido_calla 'CLAVE-TRIPLE'
limpiar

# E102 · la SEGUNDA puerta, y es peor que la primera porque no hace falta que
#        nada falle: `partir_url` recortaba la consulta por el primer `?` CRUDO,
#        asi que con `%3F` la consulta entera se quedaba dentro del destino, y
#        `destino_de_url` la escribe como `base=…` en la PRIMERA LINEA de todo
#        log que viaja al bucket. En la corrida normal. Hallazgo H2.
#
#        El arreglo no recorta mejor: RECONSTRUYE el destino de las piezas ya
#        desarmadas y publica solo las que tienen forma de nombre.
preparar 'E102 un ? escondido como %3F no mete la consulta en el base= del log (M2)'
usar_url "postgresql://spaces@localhost:5433/spaces%3Fpassword%3DCLAVE-DESTINO-$MARCA_CLAVE"
correr
log_calla 'CLAVE-DESTINO'
publicable_calla 'CLAVE-DESTINO'
subido_calla 'CLAVE-DESTINO'
no_hubo 'CLAVE-DESTINO'
limpiar

# ─── EL CODIGO DE SALIDA VIAJA EN EL REPORTE (E103-E106) ───────────────────
#  Fase 2 del panel de flota. Hasta hoy el padre veia que una instancia contesta
#  y en que version se quedo, pero no COMO acabo su ultima actualizacion: una
#  instancia que fallo la migracion a medias y otra que no aplico nada se veian
#  exactamente igual —«rezagada»—, y son dos urgencias distintas.
#
#  Lo que viaja es el codigo de salida de este script, que ya existe y ya esta
#  documentado en su cabecera. No un «paso» con nombre: un nombre aplanaria el 2
#  («las migraciones fallaron y LA BASE PUDO CAMBIAR») con el 3 («no se aplico
#  nada»), que es justo la distincion que esa cabecera prohibe perder.
#
#  Y viaja un NUMERO, nunca el texto del error: un mensaje de fallo puede
#  arrastrar un fragmento de log con datos de un cliente hasta el disco del
#  padre. Eso es lo que afirma E106, y es la comprobacion que importa.

preparar 'E103 la corrida que sale con 0 lo dice en el reporte al padre'
usar_flota
correr
codigo_es 0
posteo_dice '"codigo":0'
posteo_dice '"instancia":"demo"'
limpiar

# El caso que existe para esto: el runner falla y la base PUDO cambiar, o sea el
# 2. Ese 2 es el que tiene que llegar al padre, y no un "fallo" a secas.
preparar 'E104 el 2 —LA BASE PUDO CAMBIAR— llega al padre como 2'
usar_flota
export D_MIGRAR_CODIGO=2
export D_MIGRAR_SALIDA='ERROR migrar: 20260812_x.sql fallo a la mitad.'
correr
codigo_es 2
posteo_dice '"codigo":2'
limpiar

# E105 · Y EL QUE NO LLEGA, medido en vez de supuesto. El 75 —«habia otro update
#        en marcha»— sale del proceso de FUERA del candado (`update.sh:717-721`),
#        que no pasa por `salir`, y `salir` es la unica puerta que reporta. Asi
#        que ese codigo NUNCA aparece en el panel: la corrida ocupada no manda
#        nada en absoluto, y quien lea el panel vera el reporte de la corrida
#        anterior con su fecha.
#
#        Se afirma aqui porque el panel trata el 75 como sano y hay que saber
#        que esa rama es defensiva y no un caso vivo. Y porque lo importante es
#        lo otro: una corrida que no se ejecuto NO puede sobrescribir el estado
#        de la que si.
preparar 'E105 el candado ocupado no manda NINGUN reporte: no pasa por salir'
usar_flota
export FLOCK_OCUPADO=1
correr
codigo_es 75
posteo_calla 'codigo'
posteo_calla 'instancia'
limpiar

# LA comprobacion en negativo, y la razon de que el dato sea un numero: el texto
# del fallo del runner se queda en el droplet. Al padre solo va el codigo.
preparar 'E106 el TEXTO del error NO viaja al padre: solo el codigo'
usar_flota
export D_MIGRAR_CODIGO=2
export D_MIGRAR_SALIDA='ERROR migrar: fallo al insertar el cliente CLIENTE-CONFIDENCIAL'
correr
codigo_es 2
posteo_dice '"codigo":2'
posteo_calla 'CLIENTE-CONFIDENCIAL'
posteo_calla 'ERROR'
limpiar

# ─── LA LICENCIA (E107-E115) ───────────────────────────────────────────────
#  El cliente es dueno de su droplet: la licencia es lo que dice hasta cuando
#  puede correr nuestro sistema. Todo esto vive detras de `LICENCIA_REQUERIDA`,
#  que vale 0 por omision -- E115 es el escenario que lo demuestra, y es el que
#  garantiza que la flota administrada de hoy no cambia en absoluto.

escenarios_del_banco

preparar 'E108 sin LICENCIA_REQUERIDA no se mira nada, aunque haya licencia vencida'
usar_licencia '2020-01-01'
# Se pisa la que dejo usar_licencia: la ultima gana al hacer `source`.
cat >>"$SPACE_OS_CONF" <<'FIN'
LICENCIA_REQUERIDA=0
FIN
correr
codigo_es 0
log_calla 'licencia'
limpiar

preparar 'E109 una firma que no valida es INVALIDA, nunca "se asume buena"'
usar_licencia "$(date -u -d '+60 days' +%F)"
printf 'x' >>"$RAIZ_TMP/licencia/licencia.json"
correr
log_dice 'licencia: invalida'
limpiar

preparar 'E110 una licencia de OTRA instancia no vale'
usar_licencia "$(date -u -d '+60 days' +%F)" 30 15 'otracosa' 'demo.ejemplo.invalid'
correr
log_dice 'licencia: invalida'
log_dice 'no es de esta instancia'
limpiar

preparar 'E111 una licencia de OTRO dominio no vale'
usar_licencia "$(date -u -d '+60 days' +%F)" 30 15 'demo' 'demo.ejemplo.invalid'
# La configuracion se PISA a proposito: `usar_licencia` escribe el dominio del
# JSON y el `DOMINIO` de la instancia desde el mismo valor, asi que sin esta
# linea los dos coincidirian siempre y este escenario no probaria nada. Es la
# diferencia con E110, donde `INSTANCIA` viene anclada en la configuracion base
# y `usar_licencia` no la toca.
cat >>"$SPACE_OS_CONF" <<'FIN'
DOMINIO=otra.ejemplo.invalid
FIN
correr
log_dice 'licencia: invalida'
limpiar

preparar 'E112 sin el archivo de firma es invalida'
usar_licencia "$(date -u -d '+60 days' +%F)"
rm -f "$RAIZ_TMP/licencia/licencia.firma"
correr
log_dice 'licencia: invalida'
limpiar

preparar 'E113 un campo que falta NO cae a un valor por omision'
usar_licencia "$(date -u -d '+60 days' +%F)"
grep -v 'gracia_dias' "$RAIZ_TMP/licencia/licencia.json" >"$RAIZ_TMP/l.tmp"
# Se quita la coma que colgaba de la linea anterior para que siga siendo JSON.
sed -i 's/"aviso_dias": 30,/"aviso_dias": 30/' "$RAIZ_TMP/l.tmp"
mv "$RAIZ_TMP/l.tmp" "$RAIZ_TMP/licencia/licencia.json"
openssl pkeyutl -sign -inkey "$RAIZ_TMP/k.pem" -rawin \
  -in "$RAIZ_TMP/licencia/licencia.json" -out "$RAIZ_TMP/licencia/licencia.firma" 2>/dev/null
correr
log_dice 'licencia: invalida'
limpiar

preparar 'E114 con LICENCIA_REQUERIDA=1 y sin licencia, es invalida'
cat >>"$SPACE_OS_CONF" <<FIN
LICENCIA_REQUERIDA=1
LICENCIA_DIR=$RAIZ_TMP/no-existe
LICENCIA_PUB=$RAIZ_TMP/tampoco.pub
FIN
correr
log_dice 'licencia: invalida'
limpiar

# EL escenario que protege a la flota de hoy: sin la variable, ni una linea del
# bloque nuevo se ejecuta y el update es el de siempre.
preparar 'E115 sin la variable en la configuracion, el update es identico al de hoy'
correr
codigo_es 0
log_calla 'licencia'
limpiar

# Ronda de correccion 1 (revision de la tarea 4): `date -d` acepta mucho mas
# que una fecha ISO -- "next year" da una licencia ETERNA -- y el lado de
# TypeScript (`licencia.mjs`) llama invalida a eso. Bash es el que APAGA
# instancias, asi que no puede ser el mas permisivo de los dos.
preparar 'E116 un `vence` que `date` entiende pero no es una fecha ISO es invalido'
usar_licencia 'next year'
correr
log_dice 'licencia: invalida'
limpiar

# La rama que va a correr en el primer hijo de verdad: `instancia.env.example`
# solo trae `INSTANCIA` (linea 120), `DOMINIO` es trabajo de la tarea 8. Afirma
# las dos cosas a la vez: que el silencio NO es silencioso, y que saltarse esa
# comprobacion no invalida por si sola una licencia buena.
preparar 'E117 sin DOMINIO en la configuracion se REGISTRA que no se comprueba, y lo demas sigue valiendo'
usar_licencia "$(date -u -d '+60 days' +%F)"
grep -v '^DOMINIO=' "$SPACE_OS_CONF" >"$SPACE_OS_CONF.tmp" && mv "$SPACE_OS_CONF.tmp" "$SPACE_OS_CONF"
correr
log_dice 'licencia: sana'
log_dice 'no se comprueba el dominio'
limpiar

# El fallo abierto: un dedazo en la configuracion (`true`, `01`, …) no puede
# apagar la comprobacion en silencio. Se trata como encendido y se dice.
# Hasta la ronda 1 de la tarea 5 esto se trataba como ENCENDIDO y se seguia
# de largo. Con el apagado ya construido, eso significaria que un dedazo en
# la configuracion puede DETENER el contenedor de una instancia administrada
# -- y eso no se puede adivinar. Ahora aborta por configuracion, sin tocar
# nada, con el mismo codigo que usa el guion para lo que no entiende.
preparar 'E118 un LICENCIA_REQUERIDA que no es 0 ni 1 aborta por configuracion, sin tocar nada'
usar_licencia "$(date -u -d '+60 days' +%F)"
cat >>"$SPACE_OS_CONF" <<'FIN'
LICENCIA_REQUERIDA=true
FIN
correr
codigo_es 1
log_dice 'LICENCIA_REQUERIDA="true" no es 0 ni 1'
no_hubo 'docker stop'
no_hubo 'docker run --detach'
limpiar

# El otro fallo abierto, medido: una licencia SIN instancia, en una maquina
# SIN `INSTANCIA` ni hostname, pasaba el anclaje porque las dos cadenas vacias
# coincidian. El doble de `hostname` se sobreescribe SOLO en este escenario:
# el de por omision (`D_HOSTNAME:-demo-owner`) no sirve para medir el fallo,
# que es sobre el NOMBRE, no sobre la maquina.
preparar 'E119 una licencia sin instancia, en una maquina sin INSTANCIA ni hostname, no vale'
usar_licencia "$(date -u -d '+60 days' +%F)"
sed -i 's/"instancia": "demo",/"instancia": "",/' "$RAIZ_TMP/licencia/licencia.json"
openssl pkeyutl -sign -inkey "$RAIZ_TMP/k.pem" -rawin \
  -in "$RAIZ_TMP/licencia/licencia.json" -out "$RAIZ_TMP/licencia/licencia.firma" 2>/dev/null
grep -v '^INSTANCIA=' "$SPACE_OS_CONF" >"$SPACE_OS_CONF.tmp" && mv "$SPACE_OS_CONF.tmp" "$SPACE_OS_CONF"
cat >"$BIN/hostname" <<'FIN'
#!/usr/bin/env bash
printf ''
FIN
chmod +x "$BIN/hostname"
correr
log_dice 'licencia: invalida'
log_dice 'no dice de que instancia es'
limpiar

# ─── EL APAGADO (E120-E132, ADR 0032, tarea 5) ─────────────────────────────
#  Hasta aqui el arnes solo comprobaba que se DECIDIERA el estado; de aqui en
#  adelante comprueba que ese estado ACTUE: que se apague, que nginx cambie de
#  sitio, y que reanudar no dependa de que nadie se acuerde de nada.
preparar 'E120 una licencia vencida NO levanta el contenedor y sale con 8'
usar_licencia "$(date -u -d '-30 days' +%F)"
correr
codigo_es 8
no_hubo 'docker run --detach'
log_dice 'licencia: vencida'
limpiar

preparar 'E121 al apagar se cambia el sitio de nginx y se recarga'
usar_licencia "$(date -u -d '-30 days' +%F)"
correr
codigo_es 8
hubo 'nginx -t'
hubo_regex 'systemctl reload nginx|nginx -s reload'
limpiar

# LA comprobacion del apagado, y la que mas importa de esta tarea: apagar
# retira LO NUESTRO. Los datos del cliente estan en SU Postgres, en SU
# droplet.
preparar 'E122 apagar no toca la base, ni borra el contenedor, ni retira el respaldo'
usar_licencia "$(date -u -d '-30 days' +%F)"
correr
codigo_es 8
no_hubo_regex 'docker rm|pg_restore|drop schema'
limpiar

preparar 'E123 si `nginx -t` falla NO se recarga, y el codigo sigue siendo 8'
usar_licencia "$(date -u -d '-30 days' +%F)"
export N_TEST_CODIGO=1
correr
codigo_es 8
no_hubo_regex 'systemctl reload nginx|nginx -s reload'
log_dice 'no se recarga'
# Ronda 3 (I-1): sin enlace pre-sembrado, `readlink -f` de una ruta que no
# existe se cuela como "anterior" y la reversion termina en un enlace A SI
# MISMO -- "Too many levels of symbolic links" para siempre en un droplet.
no_es_autoenlace
limpiar

preparar 'E124 en gracia la instancia SIGUE funcionando'
usar_licencia "$(date -u -d '-5 days' +%F)" 30 15
correr
codigo_es 0
hubo 'docker run --detach'
log_dice 'licencia: gracia'
limpiar

# Reanudar no tiene comando: la siguiente corrida con una licencia buena
# devuelve el sitio de nginx y arranca. Un procedimiento que hay que recordar
# es un procedimiento que se olvida el dia que hace falta.
preparar 'E125 con una licencia valida se reanuda solo, sin ningun comando'
usar_licencia "$(date -u -d '+60 days' +%F)"
correr
codigo_es 0
hubo 'docker run --detach'
hubo_regex 'systemctl reload nginx|nginx -s reload'
limpiar

# ─── Ronda 2 de revision: C-1, C-2, I-1, I-4, I-5 ──────────────────────────
# C-1, el peor hallazgo: `docker inspect` funciona sobre un contenedor
# DETENIDO, asi que el camino normal de mas abajo veria "la imagen no
# cambio" y saldria con "sin cambios" sin arrancar nada. E125 no lo veia
# porque nunca montaba el rastro de un apagado anterior (contenedor parado,
# MISMA imagen).
preparar 'E126 tras un apagado por licencia, una licencia buena ARRANCA el contenedor y no deja un 502'
usar_licencia "$(date -u -d '+60 days' +%F)"
export D_ID_CONTENEDOR='sha256:nueva'
export D_CONTENEDOR_PARADO=1
correr
codigo_es 0
hubo_regex 'docker start|docker run --detach'
antes_que 'docker start' 'nginx -t'
limpiar

# I-1: `ln -sfn` iba ANTES de `nginx -t` y no se deshacia. "no se recarga"
# solo es cierto EN MEMORIA si el enlace en disco se queda apuntando a la
# plantilla mala -- y eso es peor que el problema que se resuelve: el
# siguiente reload de certbot fallaria, y un reinicio dejaria nginx sin
# arrancar.
preparar 'E127 un `nginx -t` en rojo revierte el enlace, no lo deja apuntando a la plantilla mala'
# Pre-siembra el enlace directamente en $REG_ENLACES (ver el doble de `ln`):
# un `ln -sfn` de verdad aqui usaria el `ln` REAL de la maquina, no el doble,
# porque este cuerpo de escenario corre FUERA de `correr` y su PATH con $BIN.
printf '%s\t%s\n' "$NGINX_SITIO_ACTIVO" "$NGINX_SITIO_NORMAL" >>"$REG_ENLACES"
usar_licencia "$(date -u -d '-30 days' +%F)"
export N_TEST_CODIGO=1
correr
codigo_es 8
enlace_apunta_a "$NGINX_SITIO_NORMAL"
limpiar

# I-4: nadie pre-creaba el enlace ACTIVO, asi que la comparacion "ya apunta
# ahi" nunca se ejercitaba de verdad -- el arnes seguiria verde aunque nginx
# se recargara todas las noches sin necesidad.
preparar 'E128 si el enlace ya apunta al sitio correcto, no hay nginx -t ni reload'
printf '%s\t%s\n' "$NGINX_SITIO_ACTIVO" "$NGINX_SITIO_SIN_LICENCIA" >>"$REG_ENLACES"
usar_licencia "$(date -u -d '-30 days' +%F)"
correr
codigo_es 8
no_hubo 'nginx -t'
no_hubo_regex 'systemctl reload nginx|nginx -s reload'
enlace_apunta_a "$NGINX_SITIO_SIN_LICENCIA"
limpiar

# C-2: falta NUESTRA herramienta (o no sirve) no es lo mismo que el cliente
# incumpliendo su licencia. Fallar cerrado aqui no anadiria disuasion -- el
# cliente tiene root y puede apagar la comprobacion desde su propio
# instancia.env con la misma facilidad -- y si anadiria caidas a quien no
# esta atacando nada.
preparar 'E129 una version de openssl que no soporta la licencia NO apaga, sigue sirviendo, sale con 9'
usar_licencia "$(date -u -d '+60 days' +%F)"
export D_OPENSSL_VERSION='OpenSSL 1.1.1  25 Mar 2021'
correr
codigo_es 9
no_hubo 'docker stop'
log_dice 'licencia: no-comprobable'
hubo_regex 'systemctl reload nginx|nginx -s reload'
limpiar

# Y el que impide que C-2 se convierta en un bypass: una licencia borrada de
# verdad (el cliente quito su propio documento) sigue siendo `invalida`, NUNCA
# `no-comprobable`, y sigue apagando.
preparar 'E130 con la licencia borrada (sin archivos), sigue apagando con 8'
cat >>"$SPACE_OS_CONF" <<FIN
LICENCIA_REQUERIDA=1
LICENCIA_DIR=$RAIZ_TMP/no-existe
LICENCIA_PUB=$RAIZ_TMP/tampoco.pub
FIN
correr
codigo_es 8
log_dice 'licencia: invalida'
hubo 'docker stop'
limpiar

# ─── Ronda 3 de revision: el critico I-1 y los dos baratos ────────────────
# Barato 1: hacer comprobable de verdad la rama "openssl ausente". `$BIN` se
# antepone al PATH sin reemplazarlo, asi que `command -v openssl` a secas
# siempre encontraba el openssl real de esta maquina -- E129 solo probaba la
# OTRA rama del mismo `if` (version sin soporte). Con `OPENSSL_BIN` como
# variable, apuntarlo a un nombre que no existe hace fallar `command -v` DE
# VERDAD, ejercitando la rama exacta.
preparar 'E131 con OPENSSL_BIN apuntando a un binario que no existe, no-comprobable de verdad'
usar_licencia "$(date -u -d '+60 days' +%F)"
export OPENSSL_BIN=openssl-que-no-existe
correr
codigo_es 9
log_dice 'licencia: no-comprobable'
log_dice 'falta `openssl-que-no-existe` en esta maquina'
no_hubo 'docker stop'
unset OPENSSL_BIN
limpiar

# Barato 2: el doble de `ln` salia 0 SIEMPRE, asi que las guardas de I-3
# (`|| { registrar ...; return 0; }`) eran codigo muerto desde el punto de
# vista del arnes. El fallo que I-3 describia: morir bajo `set -Eeuo
# pipefail` sin pasar por `salir` deja al cliente sin reporte a la flota y
# sin log subido.
preparar 'E132 si `ln` falla, el guion no muere: sigue y sale con el codigo de licencia que le tocaba'
usar_licencia "$(date -u -d '-30 days' +%F)"
export LN_FALLA=1
correr
codigo_es 8
log_dice 'no se pudo cambiar el enlace'
limpiar

# ─── EL 8 TIENE QUE LLEGAR AL PANEL (E133-E134, revision final, F3) ─────────
#  El defecto que ninguno de los ~25 escenarios de licencia podia ver, porque
#  NINGUNO encendia `usar_flota`: en la rama `vencida|invalida` se hacia
#  `docker stop` ANTES de `salir`, y `salir` compone el reporte preguntandole a
#  la propia aplicacion por `$SALUD_URL`. Con el contenedor parado no contesta
#  nadie: el cuerpo salia vacio, NO SE MANDABA NI SE ENCOLABA, y el padre veia
#  «sin respuesta» -- que es exactamente la lectura que el codigo 8 existe para
#  evitar (`apps/flota/diagnostico.mjs:133`). El gate del bloque 8 de
#  `docs/evidencias/ensayo-licencia-demo.txt` no podia pasar.
#
#  Y el arnes no lo veia por DOS motivos a la vez, que es lo que lo hizo durar:
#  ningun escenario de licencia encendia la flota, y el doble de `curl`
#  contestaba el cuerpo de `/api/version` aunque el contenedor estuviera
#  parado. Las dos cosas estan arregladas: el doble ahora lee `REG_PARADO`.
preparar 'E133 con la licencia vencida el reporte SI llega al padre, y lleva el codigo 8'
usar_flota
usar_licencia "$(date -u -d '-30 days' +%F)"
correr
codigo_es 8
hubo 'docker stop'
# LA comprobacion: el cuerpo se compuso y se POSTEO, con el 8 dentro. Sin el
# arreglo esto esta vacio -- no es que llegue mal, es que no llega nada.
posteo_dice '"codigo":8'
posteo_dice '"instancia":"demo"'
# Y el contrato del receptor se cumple: `apps/flota/reporte.mjs:88` rechaza un
# cuerpo sin `version`, asi que sin esto el padre lo tiraria igualmente.
posteo_dice '"version"'
log_calla 'reporte de flota: no se pudo componer'
limpiar

# LA OTRA MITAD, y la que demuestra que el doble discrimina de verdad: si el
# reporte se compusiera DESPUES del `docker stop`, este escenario seria
# identico al de arriba salvo en que no llega nada. Aqui se comprueba el
# camino simetrico que SIEMPRE funciono -- el codigo 9, que deja el contenedor
# vivo -- para que un futuro cambio que rompa el doble se note en los dos.
preparar 'E134 el 9 tambien llega al padre, y ahi el contenedor nunca se para'
usar_flota
usar_licencia "$(date -u -d '+60 days' +%F)"
export OPENSSL_BIN=openssl-que-no-existe
correr
codigo_es 9
no_hubo 'docker stop'
posteo_dice '"codigo":9'
unset OPENSSL_BIN
limpiar

# ─── EL --dry-run NO APAGA (E135, ultima ronda) ────────────────────────────
#  Defecto introducido por ESTA rama (tarea 5, `8f271bd`): el bloque de
#  licencia no miraba `DRY_RUN`, asi que `update.sh --dry-run` con una licencia
#  vencida PARABA el contenedor de un cliente, reescribia el enlace de nginx y
#  lo recargaba -- mientras la cabecera del guion promete «mira y cuenta; NO
#  toca nada» y la tarjeta del alta manda correr en seco ANTES de instalar.
#
#  Y lo que se afirma no es solo la mitad negativa: un dry-run que apagara es
#  malo, pero uno que se callara que la licencia esta vencida seria igual de
#  inutil. Tiene que CONTAR lo que haria.
preparar 'E135 con --dry-run la licencia vencida se DICE, no se apaga'
usar_licencia "$(date -u -d '-30 days' +%F)"
correr --dry-run
# La mitad negativa: nada de lo que apaga llego a ocurrir.
no_hubo 'docker stop'
no_hubo 'nginx -t'
no_hubo_regex 'systemctl reload nginx|nginx -s reload'
no_hubo_regex 'ln -sfn.*sin-licencia'
# Y la positiva, que es la que hace util el ensayo: se dice el veredicto, con
# su codigo, sin sufrirlo. `APAGADO (8)` no es subcadena de `APAGARIA (8)`.
log_dice 'APAGARIA (8)'
log_dice 'licencia: vencida'
log_calla 'APAGADO (8)'
limpiar

# ─── ADR 0037 · CADA INSTANCIA ELIGE (E136-E141, tarea 5) ──────────────────
#  `decidirActualizacion()` (`scripts/actualizaciones.mjs`) tiene sus PROPIAS
#  pruebas (`scripts/actualizaciones.test.ts`) y no se repiten aqui. Lo que
#  este arnes prueba es que `update.sh` la OBEDECE: que consulte la tabla, que
#  no toque nada mientras espera, y que sin tabla siga actualizando como
#  siempre. Por eso los dobles de `D_ESTADO_N`/`D_DECISION_N` dictan
#  DIRECTAMENTE el veredicto en vez de recalcularlo -- reimplementar la regla
#  aqui seria la misma trampa que el ADR 0037 prohibe en `guion_estado()`.

# E136 · `--comprobar` con modo=aprobacion y SIN aprobacion: no toca nada.
#        Es el caso mas importante de los seis: si esto llamara a pg_dump, al
#        runner o conmutara el contenedor, un cron cada 15 minutos meteria un
#        corte de servicio en mitad de la manana sin que nadie lo pidiera.
preparar 'E136 --comprobar sin aprobacion: ni pg_dump, ni runner, ni conmuta, sale 0'
export D_ESTADO_1='aprobacion sha256:instalada -'
export D_DECISION_1='no esperando-aprobacion'
correr --comprobar
codigo_es 0
no_hubo 'pg_dump'
no_hubo 'node scripts/migrar.mjs'
no_hubo '--detach'
log_dice 'esperando-aprobacion'
limpiar

# E137 · `--comprobar` con una aprobacion que CUADRA: actualiza, y la
#        aprobacion queda limpia (se ve por `marcar_instalado()` corriendo:
#        `guion_instalado` pone `aprobado_digest = null` en el mismo UPDATE
#        que escribe `version_instalada`/`digest_instalado`).
preparar 'E137 --comprobar con aprobacion que cuadra: actualiza y limpia la aprobacion'
export D_ESTADO_1='aprobacion sha256:instalada sha256:nuevo'
export D_DECISION_1='si aprobada'
correr --comprobar
codigo_es 0
hubo '--detach'
hubo 'pg_dump'
log_dice 'aprobada'
log_local_dice 'INSTALADO ok'
limpiar

# E138 · `--comprobar` con una aprobacion CADUCA (el dueno aprobo un digest
#        que ya no es el disponible, porque el canal se movio otra vez): NO
#        actualiza. Es el caso negativo que sostiene el ADR 0037 -- aprobar
#        "v0.4.2" no puede instalar una imagen que nadie miro.
preparar 'E138 --comprobar con aprobacion caduca: no actualiza'
export D_ESTADO_1='aprobacion sha256:instalada sha256:viejo-ya-aprobado'
export D_DECISION_1='no aprobacion-caduca'
correr --comprobar
codigo_es 0
no_hubo '--detach'
no_hubo 'pg_dump'
log_dice 'aprobacion-caduca'
limpiar

# E139 · `--comprobar` con modo=automatica: NO actualiza. No es su trabajo
#        meter un corte de servicio a media manana; el automatico es de
#        madrugada (la corrida SIN bandera, E140).
preparar 'E139 --comprobar con modo=automatica: no actualiza'
export D_ESTADO_1='automatica sha256:instalada -'
export D_DECISION_1='no automatica-espera-madrugada'
correr --comprobar
codigo_es 0
no_hubo '--detach'
no_hubo 'pg_dump'
log_dice 'automatica-espera-madrugada'
limpiar

# E140 · La corrida programada (SIN bandera, la de las 4:17) con
#        modo=automatica: actualiza, como hoy. Es el control positivo de E139:
#        la MISMA tabla, la MISMA imagen nueva, y la unica diferencia es la
#        corrida -- por eso decide distinto.
preparar 'E140 corrida programada con modo=automatica: actualiza, como hoy'
export D_ESTADO_1='automatica sha256:instalada -'
export D_DECISION_1='si automatica'
correr
codigo_es 0
hubo '--detach'
hubo 'pg_dump'
log_dice 'automatica'
log_local_dice 'INSTALADO ok'
limpiar

# E141 · `actualizaciones_instancia` NO EXISTE (imagen anterior a la migracion
#        20260921): actualiza, COMO HOY, y lo dice en el log. Sin esto,
#        desplegar la tarea 5 pararia a media flota en seco -- exactamente el
#        AVISO 7 de update.sh. No se pone D_ESTADO_1: el default del arnes ES
#        el sentinela `sin-tabla - -`, a proposito, para que los ~135
#        escenarios de antes de esta tarea seguian corriendo sin tocarlos.
preparar 'E141 actualizaciones_instancia no existe: actualiza como hoy, y lo dice'
correr
codigo_es 0
hubo '--detach'
hubo 'pg_dump'
log_dice 'no existe todavia en esta instancia: se actualiza como antes del ADR 0037'
# Y sin tabla no hay donde escribir "instalado": no se intenta.
log_local_calla 'INSTALADO ok'
limpiar

# ─── ADR 0037 · los huecos de la ronda 1 (E142-E147, tarea 5) ──────────────
#  SEIS escenarios, no cinco: E147 entro despues, al descubrir que el arreglo
#  de E146 dejaba escribir al `--dry-run`.
#    · E142, E143, E144 y E146 cierran caminos que EXISTIAN y no probaba nadie.
#    · E145 fija una asimetria a proposito, para que no se "arregle" por error.
#    · E147 es el guard que E146 hizo necesario.
#  (Esta cabecera decia "E142-E146" y "los cuatro primeros … el ultimo"
#  despues de que ya fueran seis: una cita falsa de las que este arnes existe
#  para cazar, en el arnes mismo.)

# E142 · `--comprobar` SIN la tabla. Es la unica de las siete combinaciones que
#        la ronda 1 dejo sin escenario, y resulta ser **la del despliegue**:
#        `update.sh` vive en el anfitrion y la migracion viaja DENTRO de la
#        imagen, asi que son dos vehiculos distintos. En cuanto entre el cron
#        de 15 minutos en un anfitrion cuya instancia todavia corre la imagen
#        vieja, esta combinacion corre **96 veces al dia en cada instancia**.
#        Si tocara algo -o si saliera != 0- se notaria en toda la flota a la
#        vez, y el cron mandaria correo cada cuarto de hora.
preparar 'E142 --comprobar sin la tabla: no toca nada, sale 0, y no es un error'
correr --comprobar
codigo_es 0
no_hubo 'pg_dump'
no_hubo 'node scripts/migrar.mjs'
no_hubo '--detach'
log_dice 'no existe todavia'
limpiar

# E143 · LA SONDA NO PUEDE LEER LA BASE (caida, credencial mala, red rota).
#        Fija dos cosas, y la primera CAMBIO en la ronda 3:
#
#        · Se sale con 1, NO con 0. Este escenario nacio en la ronda 2 con
#          `codigo_es 0`, fijando el comportamiento de entonces a peticion
#          expresa. Decision del dueno el 2026-09-22, con el coste delante:
#          una base ilegible no puede salir en verde, porque con un cron cada
#          15 minutos son 96 corridas verdes al dia con la base muerta y el
#          unico proceso que lo sabe cada cuarto de hora es justo el que se
#          calla. El codigo no se invento: `EX_CONFIG` es el que ya usa este
#          guion cuando no puede leer la HUELLA de la base (`update.sh:2369`),
#          y la fila del 1 ya listaba ese caso. El coste aceptado son hasta 96
#          correos al dia mientras el problema dure.
#        · El log NO afirma "la tabla no existe todavia", que es un hecho que
#          nadie midio: `to_regclass` no llego a contestar, asi que la tabla
#          puede estar ahi perfectamente y el problema ser otro. Mandar a
#          quien lee el log a buscar una migracion que no falta cuesta una
#          madrugada. Eso no cambia.
#
#        Y sigue sin tocarse nada de lo caro -respaldo, runner, contenedor-,
#        que es lo que distingue "abortar" de "romper".
preparar 'E143 la sonda no puede leer la base: aborta con 1 y NO afirma que la tabla falte'
export D_ESTADO_1=FALLA
correr --comprobar
codigo_es 1
no_hubo 'pg_dump'
no_hubo 'node scripts/migrar.mjs'
no_hubo '--detach'
log_dice 'NO SE PUDO LEER la base'
log_calla 'no existe todavia en esta instancia'
# Y tampoco se afirma lo que no se sabe: la sonda fallo a mitad, asi que desde
# fuera NO consta si alcanzo a escribir algo. Decir "nada se toco" a secas
# seria el mismo vicio que este escenario existe para cazar.
log_calla 'Nada se toco'
# El mensaje crudo de la sonda se queda en el log del droplet, que es donde se
# diagnostica: filtrar no es perder.
log_local_dice 'estado: no se pudo leer la base'
limpiar

# E144 · LA IMAGEN NO TRAE RepoDigest, con la tabla presente. Sin digest el
#        ADR 0037 no puede funcionar: `decidirActualizacion` responde
#        `sin-disponible`, la pantalla no tiene nada que ensenar y
#        `aprobarDigest()` exige `digest_disponible = $1`, asi que el dueno
#        **no puede aprobar**. No es una espera, es un bloqueo sin salida, y
#        hasta la ronda 1 se saldaba con un 0 y un "esperar no es un error"
#        -- invisible en un cron de cada 15 minutos.
#
#        Y desde la ronda 3 fija algo mas, que es de lo que el propio mensaje
#        se equivoco: NO puede decir "nada se toco". La sonda corre ANTES de
#        este corte, y con la tabla presente -que es la condicion para llegar
#        aqui- ya escribio `comprobado_en`. Un abort que miente sobre lo que
#        dejo hecho es peor que un abort.
preparar 'E144 imagen sin RepoDigest y con tabla: para en seco, y no lo llama espera'
export D_DIGEST=''
export D_ESTADO_1='aprobacion sha256:instalada -'
export D_DECISION_1='no sin-disponible'
correr --comprobar
codigo_es 1
no_hubo 'pg_dump'
no_hubo 'node scripts/migrar.mjs'
no_hubo '--detach'
log_dice 'no trae RepoDigest'
log_calla 'Esperar no es un error'
# Lo de la ronda 3: el mensaje NO miente sobre lo que dejo escrito.
log_calla 'Nada se toco'
log_dice 'Lo UNICO que esta corrida escribio es la comprobacion'
limpiar

# E145 · La MISMA imagen sin RepoDigest, pero SIN la tabla: actualiza como
#        antes del ADR 0037. La asimetria es deliberada y por eso tiene
#        escenario propio: donde no hay tabla no hay dueno a quien saltarse,
#        asi que parar ahi seria inventarse un fallo nuevo en instancias que
#        hoy funcionan. Si alguien "unifica" los dos casos, este se pone rojo.
preparar 'E145 sin tabla, la imagen sin RepoDigest sigue actualizando como antes'
export D_DIGEST=''
correr
codigo_es 0
hubo 'pg_dump'
hubo '--detach'
log_dice 'no existe todavia en esta instancia'
limpiar

# E146 · El corte de "sin cambios" ANOTA antes de salir. Es el camino que toma
#        una instancia al dia, o sea 95 de cada 96 corridas del cron nuevo: si
#        no pasara por la sonda, `comprobado_en` no se moveria nunca y la
#        pantalla del dueno diria "comprobado hace tres dias" teniendo un cron
#        cada cuarto de hora. Se ve porque la sonda corre igual (el `--env
#        SPACE_OS_CORRIDA` es solo suyo) aunque el update no siga.
preparar 'E146 sin cambios ANOTA la comprobacion antes de salir (ADR 0037)'
export D_ID_CONTENEDOR='sha256:nueva'
export D_ESTADO_1='aprobacion sha256:nuevo -'
export D_DECISION_1='no sin-cambios'
correr --comprobar
codigo_es 0
log_dice 'sin cambios'
hubo 'SPACE_OS_CORRIDA'
# Anotar es lo unico que hace: ni respaldo, ni runner, ni contenedor.
no_hubo 'pg_dump'
no_hubo 'node scripts/migrar.mjs'
no_hubo '--detach'
limpiar

# E147 · …y el `--dry-run` sobre una instancia AL DIA no anota. Es la hermana
#        de E146 y existe porque E146 abrio el agujero: la sonda hace un
#        `update … set comprobado_en = now()`, o sea que ESCRIBE, y el bloque
#        de `--dry-run` sale MAS ABAJO que el corte de "sin cambios". Sin el
#        guard, la promesa de la cabecera -"NO toca nada"- se rompia justo en
#        el caso mas comun. Mismo criterio que el AVISO 6 con el reporte al
#        padre: dejar una fila en el panel tambien es tocar algo.
preparar 'E147 --dry-run sobre una instancia al dia NO anota la comprobacion'
export D_ID_CONTENEDOR='sha256:nueva'
correr --dry-run
codigo_es 0
log_dice 'sin cambios'
no_hubo 'SPACE_OS_CORRIDA'
no_hubo 'pg_dump'
no_hubo '--detach'
limpiar

# ─── ADR 0037 · la tabla que APARECE a mitad de corrida (E148-E149) ────────
#  Medido en DEMO el 2026-09-22, y no es un caso de borde: es lo que le pasa a
#  TODA instancia el dia que adopta el ADR. `update.sh` vive en el anfitrion y
#  la tabla la crea una migracion que viaja DENTRO de la imagen, asi que en esa
#  corrida —y solo en esa— la tabla NO existe cuando el bloque 2b decide y SI
#  existe cuando toca anotar lo instalado.

# E148 · EL DEFECTO. El bloque 2b fija `HAY_TABLA_ACTUALIZACIONES` ANTES de las
#        migraciones (`update.sh:2199`), y `marcar_instalado` solo corria si ese
#        flag valia 1 (`:2562`). En la corrida que ADOPTA el ADR el flag se
#        quedaba en 0 para siempre: la fila nacia con `version_instalada` y
#        `digest_instalado` en NULL, `hayNovedad`
#        (`apps/web/app/api/actualizaciones/route.ts:69`) daba verdadero, y la
#        pantalla del dueno anunciaba como disponible la version que ya estaba
#        sirviendo. Y si el dueno aprobaba esa novedad falsa, la aprobacion NO
#        se consumia nunca —la corrida siguiente sale por el corte de "sin
#        cambios", que esta por encima del bloque de decision—, asi que la
#        pantalla prometia una instalacion "en los proximos minutos" para
#        siempre.
#
#        `D_TABLA_TRAS_MIGRAR=1` monta exactamente eso y nada mas: la sonda de
#        estado sigue contestando `sin-tabla` (el default del arnes, sin tocar),
#        y la tabla existe solo cuando se va a marcar.
preparar 'E148 la tabla la crea la migracion de esta corrida: al cerrar SI se anota lo instalado'
export D_TABLA_TRAS_MIGRAR=1
correr
codigo_es 0
hubo 'pg_dump'
hubo 'node scripts/migrar.mjs'
hubo '--detach'
log_dice 'OK: v0.4.2 sirviendo'
# La sonda dijo "sin tabla" —eso NO cambia, y es lo que hacia fallar el
# marcado—, y aun asi, con la salud ya en verde, se anota lo instalado.
log_dice 'no existe todavia en esta instancia'
# La llamada de `marcar_instalado`, y no la de la sonda: la sonda lleva
# `--env SPACE_OS_CORRIDA` ENTRE DATABASE_URL y esta, asi que las dos cadenas
# no se pisan. Sin esta comprobacion, `log_local_dice` sola podria pasar con
# una llamada que no fuera la del marcado.
hubo '--env DATABASE_URL --env SPACE_OS_VERSION_DISPONIBLE'
log_local_dice 'INSTALADO ok'
# Y no se marca ANTES de la salud: el orden es lo unico que impide afirmar una
# version que la migracion o la salud podrian no haber dejado sirviendo.
antes_que 'curl' '--env DATABASE_URL --env SPACE_OS_VERSION_DISPONIBLE'
log_calla 'no se pudo anotar'
limpiar

# E149 · …y la hermana que impide "arreglarlo" a lo bruto: si la tabla SIGUE
#        sin existir despues de migrar (imagen anterior a la migracion que la
#        crea, aplicando cualquier otra), NO se escribe nada y NO se grita. El
#        propio `guion_instalado` pregunta por `to_regclass` en la misma
#        conexion en la que escribiria, asi que la ausencia se DICE, no se
#        confunde con un fallo: un `AVISO: no se pudo anotar` cada vez que una
#        instancia vieja se actualiza seria ruido en el log de toda la flota, y
#        el ruido se aprende a ignorar.
preparar 'E149 si la tabla sigue sin existir tras migrar, no se escribe nada y no es un error'
correr
codigo_es 0
log_dice 'OK: v0.4.2 sirviendo'
log_local_calla 'INSTALADO ok'
log_dice 'actualizaciones_instancia sigue sin existir'
log_calla 'no se pudo anotar'
limpiar

# ─── La licencia que baja del padre (ADR 0041, etapa 4) ────────────────────
# Firma con la MISMA llave del escenario (la de usar_licencia) una licencia que
# "tiene el padre", con la instancia y los modulos que se le digan, y prende la
# bandera y el canal de la flota.
#   licencia_en_el_padre <instancia> [modulos-json] [vence] [emitida]
licencia_en_el_padre() {
  local inst="$1" mods="${2:-}" vence="${3:-$(date -u -d '+300 days' +%F)}" emitida="${4:-2026-10-07}"
  mkdir -p "$RAIZ_TMP/padre"
  {
    printf '{\n  "instancia": "%s",\n  "dominio": "demo.ejemplo.invalid",\n' "$inst"
    printf '  "emitida": "%s",\n  "vence": "%s",\n  "aviso_dias": 30,\n  "gracia_dias": 15' "$emitida" "$vence"
    [ -n "$mods" ] && printf ',\n  "modulos": %s' "$mods"
    printf '\n}\n'
  } >"$RAIZ_TMP/padre/licencia.json"
  openssl pkeyutl -sign -inkey "$RAIZ_TMP/k.pem" -rawin \
    -in "$RAIZ_TMP/padre/licencia.json" -out "$RAIZ_TMP/padre/licencia.firma" 2>/dev/null
  export C_LICENCIA_DIR="$RAIZ_TMP/padre"
  cat >>"$SPACE_OS_CONF" <<FIN
LICENCIA_DEL_PADRE=1
FLOTA_REPORTE_URL=https://padre.ejemplo.invalid/flota/reporte
FLOTA_TOKEN=token-de-prueba
FIN
}

preparar 'E150 sin LICENCIA_DEL_PADRE no se le pide nada al padre'
usar_licencia "$(date -u -d '+60 days' +%F)"
licencia_en_el_padre demo '["space-eyes"]'
printf 'LICENCIA_DEL_PADRE=0\n' >>"$SPACE_OS_CONF"
correr
no_hubo '/flota/licencia.'
log_calla 'licencia del padre'
limpiar

preparar 'E151 la licencia nueva del padre (con Space Eyes) se instala y cuenta en esta corrida'
usar_licencia "$(date -u -d '+60 days' +%F)"
licencia_en_el_padre demo '["space-eyes"]'
correr
hubo '/flota/licencia.json'
hubo '/flota/licencia.firma'
log_dice 'licencia del padre: instalada la nueva (modulos: space-eyes)'
log_dice 'licencia: sana'
if cmp -s "$RAIZ_TMP/padre/licencia.json" "$RAIZ_TMP/licencia/licencia.json" \
   && cmp -s "$RAIZ_TMP/padre/licencia.firma" "$RAIZ_TMP/licencia/licencia.firma"; then bien; else mal 'la licencia del padre no quedo en LICENCIA_DIR'; fi
limpiar

preparar 'E152 una licencia del padre de OTRA instancia se descarta: la de disco no se toca'
usar_licencia "$(date -u -d '+60 days' +%F)"
cp "$RAIZ_TMP/licencia/licencia.json" "$RAIZ_TMP/antes.json"
licencia_en_el_padre otracosa '["space-eyes"]'
correr
log_dice 'licencia del padre: la que bajo NO valida'
log_dice 'licencia: sana'
if cmp -s "$RAIZ_TMP/antes.json" "$RAIZ_TMP/licencia/licencia.json"; then bien; else mal 'se instalo una licencia de otra instancia'; fi
limpiar

preparar 'E153 una licencia del padre con la firma rota se descarta'
usar_licencia "$(date -u -d '+60 days' +%F)"
cp "$RAIZ_TMP/licencia/licencia.json" "$RAIZ_TMP/antes.json"
licencia_en_el_padre demo '["space-eyes"]'
printf ' ' >>"$RAIZ_TMP/padre/licencia.json"
correr
log_dice 'licencia del padre: la que bajo NO valida'
if cmp -s "$RAIZ_TMP/antes.json" "$RAIZ_TMP/licencia/licencia.json"; then bien; else mal 'se instalo una licencia con la firma rota'; fi
limpiar

preparar 'E154 el padre no tiene licencia para esta instancia (404): se sigue con la que hay'
usar_licencia "$(date -u -d '+60 days' +%F)"
licencia_en_el_padre demo '["space-eyes"]'
export C_LICENCIA_DIR="$RAIZ_TMP/no-existe"
correr
log_dice 'el padre no tiene una firmada para esta instancia'
log_dice 'licencia: sana'
codigo_es 0
limpiar

preparar 'E155 si la del padre es la misma que la de disco, no se reinstala'
usar_licencia "$(date -u -d '+60 days' +%F)"
mkdir -p "$RAIZ_TMP/padre"
cp "$RAIZ_TMP/licencia/licencia.json" "$RAIZ_TMP/licencia/licencia.firma" "$RAIZ_TMP/padre/"
cat >>"$SPACE_OS_CONF" <<FIN
LICENCIA_DEL_PADRE=1
FLOTA_REPORTE_URL=https://padre.ejemplo.invalid/flota/reporte
FLOTA_TOKEN=token-de-prueba
FIN
export C_LICENCIA_DIR="$RAIZ_TMP/padre"
correr
hubo '/flota/licencia.json'
log_calla 'instalada la nueva'
limpiar

# ─── Y nunca hacia atras (revision del 07/10, hallazgo ALTO 2) ─────────────
# La copia del padre puede ser VIEJA: `firmar-licencia.mjs` escribe por omision
# en `.`, no en `licencias/<instancia>/`, asi que una renovacion copiada a mano
# a la instancia deja en el padre la de antes. Con firma buena y de esta
# instancia se instalaba igual, y una ya vencida acababa en el `docker stop`
# de las vencidas. La del padre entra solo si no vence ANTES que la de disco
# (y, venciendo el mismo dia, si no se emitio antes).
preparar 'E156 una licencia del padre que vence ANTES que la de disco se descarta'
usar_licencia "$(date -u -d '+300 days' +%F)"
cp "$RAIZ_TMP/licencia/licencia.json" "$RAIZ_TMP/antes.json"
licencia_en_el_padre demo '["space-eyes"]' "$(date -u -d '+60 days' +%F)"
correr
log_dice 'licencia del padre: es MAS VIEJA que la de disco'
log_calla 'instalada la nueva'
log_dice 'licencia: sana'
if cmp -s "$RAIZ_TMP/antes.json" "$RAIZ_TMP/licencia/licencia.json"; then bien; else mal 'se instalo una licencia que vence antes que la de disco'; fi
limpiar

preparar 'E157 una ya VENCIDA del padre no apaga una instancia renovada'
usar_licencia "$(date -u -d '+300 days' +%F)"
licencia_en_el_padre demo '["space-eyes"]' "$(date -u -d '-40 days' +%F)"
correr
log_dice 'licencia del padre: es MAS VIEJA que la de disco'
log_dice 'licencia: sana'
log_calla 'licencia: vencida'
codigo_es 0
limpiar

preparar 'E158 mismo vencimiento y emitida ANTES que la de disco: se descarta'
usar_licencia "$(date -u -d '+300 days' +%F)"
licencia_en_el_padre demo '[]' "$(date -u -d '+300 days' +%F)" '2025-12-01'
correr
log_dice 'licencia del padre: es MAS VIEJA que la de disco'
log_calla 'instalada la nueva'
limpiar

preparar 'E159 mismo vencimiento y emitida DESPUES (activar el modulo): se instala'
usar_licencia "$(date -u -d '+300 days' +%F)"
licencia_en_el_padre demo '["space-eyes"]' "$(date -u -d '+300 days' +%F)" '2026-10-07'
correr
log_dice 'licencia del padre: instalada la nueva (modulos: space-eyes)'
log_dice 'licencia: sana'
limpiar

preparar 'E160 con la de disco rota, la del padre (buena) la repara aunque venza antes'
usar_licencia "$(date -u -d '+300 days' +%F)"
printf ' ' >>"$RAIZ_TMP/licencia/licencia.json"
licencia_en_el_padre demo '["space-eyes"]' "$(date -u -d '+60 days' +%F)"
correr
log_dice 'licencia del padre: instalada la nueva'
log_dice 'licencia: sana'
limpiar

# ─── D1 · la PRIMERA instalacion no espera aprobacion (ADR 0054) ──────────
#  La regla vive en `decidirActualizacion()` (con sus pruebas en
#  `scripts/actualizaciones.test.ts`); lo que este arnes puede y tiene que
#  ver es la MITAD que solo sabe el anfitrion: si hay contenedor. Sin ese dato
#  la sonda no puede distinguir «instancia nueva» de «instancia que adopto la
#  tabla con la aplicacion sirviendo», y la funcion -- con razon -- no
#  procede. O sea: si `update.sh` no lo manda, el interbloqueo de H1 sigue
#  ahi aunque la funcion este bien.
hay_contenedor_fue() {
  if grep -qxF -- "$1" "$REG_HAY_CONTENEDOR" 2>/dev/null; then bien
  else mal "la sonda no recibio SPACE_OS_HAY_CONTENEDOR=$1 (recibio: $(tr '\n' ' ' <"$REG_HAY_CONTENEDOR" 2>/dev/null))"; fi
}

# E161 · Instancia recien dada de alta: sin contenedor, la base en
#        `aprobacion` sin nada anotado. La sonda tiene que recibir `0`, y con la
#        decision `primera-instalacion` el update sigue hasta levantar el
#        contenedor -- que es lo que ningun alta conseguia hasta hoy.
preparar 'E161 sin contenedor la sonda recibe HAY_CONTENEDOR=0 y la primera instalacion levanta la app'
export D_ID_CONTENEDOR=''
export D_ESTADO_1='aprobacion - -'
export D_DECISION_1='si primera-instalacion'
correr
codigo_es 0
hay_contenedor_fue 0
log_dice 'primera-instalacion -> se procede'
hubo '--detach'
log_dice 'OK: v0.4.2 sirviendo'
limpiar

# E162 · …y con contenedor, `1`. Es la mitad que impide que una instancia que
#        ya sirve se salte al Dueno: si esto mandara 0, la funcion veria «nada
#        instalado» en toda instancia que adopto la tabla con NULL (E148).
preparar 'E162 con contenedor la sonda recibe HAY_CONTENEDOR=1'
export D_ESTADO_1='aprobacion - -'
export D_DECISION_1='no esperando-aprobacion'
correr --comprobar
codigo_es 0
hay_contenedor_fue 1
no_hubo '--detach'
limpiar

# ─── --recrear (ADR 0054, 2026-12-04) ──────────────────────────────────────
#  Un contenedor lee su `--env-file` AL CREARSE: editar `app.env` no cambia
#  nada hasta recrearlo, y hasta hoy no habia forma soportada de hacerlo -- el
#  manual mandaba a un `docker rm` + `docker run` a mano, sin vuelta atras
#  (H8 de la revision del 04/12). Lo que estos escenarios fijan: la MISMA
#  imagen, nada de pull ni de base, y si la salud falla, el contenedor de antes
#  vuelve a servir.

# E163 · el camino bueno.
preparar 'E163 --recrear levanta la MISMA imagen con el app.env de hoy, sin pull ni base'
correr --recrear
codigo_es 0
hubo 'docker stop space-os'
hubo 'docker rename space-os space-os-anterior'
hubo_regex '^docker run --detach --name space-os --restart unless-stopped --env-file [^ ]*app\.env .*sha256:vieja$'
no_hubo 'docker pull'
no_hubo 'scripts/migrar.mjs'
no_hubo 'pg_dump'
hubo 'docker rm -f space-os-anterior'
log_dice 'OK: recreado space-os'
limpiar

# E164 · la salud falla y la vuelta atras SALE BIEN: codigo 4, como un update.
preparar 'E164 --recrear con la salud en rojo devuelve el contenedor de antes (codigo 4)'
export C_CODIGOS='500 500 200'
# Explicito y no por omision: un escenario de mas arriba exporta
# D_NUEVO_ID='deadbeef1234' y `preparar` no lo limpia, asi que en la corrida
# entera el doble devolvia ESE id y E164 salia rojo, mientras que solo salia
# verde. El id que se espera borrar se fija aqui, donde se afirma.
export D_NUEVO_ID='c0ntened0rnuev0'
correr --recrear
codigo_es 4
hubo 'docker rm -f c0ntened0rnuev0'
hubo 'docker rename space-os-anterior space-os'
hubo 'docker start space-os'
antes_que 'docker rm -f c0ntened0rnuev0' 'docker rename space-os-anterior space-os'
log_dice 'NO esta en uso'
limpiar

# E165 · y si tampoco el de antes contesta, 5: no se afirma un servicio que no hay.
preparar 'E165 --recrear sin salud ni antes ni despues sale 5 y da el comando de rescate'
export C_CODIGOS='500'
correr --recrear
codigo_es 5
log_dice 'docker rename space-os-anterior space-os && docker start space-os'
limpiar

# E166 · sin contenedor y sin version anotada no hay nada que recrear.
preparar 'E166 --recrear sin contenedor ni version-actual se para sin tocar nada'
export D_ID_CONTENEDOR=''
correr --recrear
codigo_es 1
no_hubo '--detach'
no_hubo 'docker stop'
limpiar

# E167 · sin contenedor PERO con la version anotada: se recrea esa imagen. Es
#        el caso de un contenedor borrado a mano -- ahi el update normal en
#        modo `aprobacion` esperaria (hay digest en la base), y --recrear es la
#        salida.
preparar 'E167 --recrear sin contenedor usa la imagen de version-actual'
export D_ID_CONTENEDOR=''
mkdir -p "$SPACE_OS_DIR_ESTADO"
printf 'id=sha256:guardada\ndigest=reg/space-os@sha256:viejo\nversion=v0.4.1\n' >"$SPACE_OS_DIR_ESTADO/version-actual"
correr --recrear
codigo_es 0
hubo_regex '^docker run --detach --name space-os .*sha256:guardada$'
no_hubo 'docker stop'
limpiar

# E168 · --dry-run lo cuenta y no toca nada.
preparar 'E168 --recrear --dry-run no para ni crea nada'
correr --recrear --dry-run
codigo_es 0
log_dice 'recrearia space-os'
no_hubo 'docker stop'
no_hubo '--detach'
limpiar

# E171 · H3 (revision 04/12): Docker no contesta. «No se pudo preguntar» no
#        es «no hay contenedor»: la sonda tiene que recibir el valor VACIO,
#        que `decidirActualizacion` lee como «no se sabe» y no procede. Antes
#        `docker inspect … || true` lo convertia en 0 -- la mitad de «primera
#        instalacion» -- en una instancia que podia estar sirviendo.
preparar 'E171 si docker no contesta, la sonda recibe HAY_CONTENEDOR vacio y no 0'
export D_ID_CONTENEDOR=''
export D_PS_FALLA=1
export D_ESTADO_1='aprobacion - -'
export D_DECISION_1='no esperando-aprobacion'
correr --comprobar
hay_contenedor_fue ''
if grep -qxF -- 0 "$REG_HAY_CONTENEDOR" 2>/dev/null; then mal 'la sonda recibio 0 con docker sin contestar'; else bien; fi
limpiar

# E172 · H7 (revision 04/12): tras un update que acabo en 5 o en 7, el
#        contenedor bueno puede ser JUSTO `space-os-anterior`, y el mensaje de
#        ese update manda a renombrarlo. --recrear empezaba con un
#        `docker rm -f` sobre el: borraba lo unico que quedaba bueno. Ahora se
#        niega sin tocar nada y dice por que.
preparar 'E172 --recrear con space-os-anterior en el host se niega sin borrarlo'
export D_ANTERIOR_EXISTE=1
correr --recrear
codigo_es 1
no_hubo 'docker rm -f space-os-anterior'
no_hubo 'docker stop'
no_hubo '--detach'
log_dice 'space-os-anterior'
limpiar

# E173 · H6 (revision 04/12): sin contenedor ni version anotada, el mensaje
#        mandaba a «update.sh sin banderas», que en una restauracion o mudanza
#        (la base trae un digest) sale 0 sin levantar nada: un callejon. Tiene
#        que nombrar el otro caso y adonde ir.
preparar 'E173 --recrear sin nada que recrear nombra la restauracion y no solo update.sh'
export D_ID_CONTENEDOR=''
correr --recrear
codigo_es 1
log_dice 'restauracion o mudanza'
log_dice 'docs/evidencias/30-'
limpiar

# E169 · --recrear y --comprobar no van juntas: una corrida cada 15 minutos que
#        recreara el contenedor seria un corte de servicio cada 15 minutos.
preparar 'E169 --recrear --comprobar se rechaza'
correr --recrear --comprobar
codigo_es 1
no_hubo '--detach'
limpiar

# E170 · el rename falla: se arranca el de antes tal cual y se dice.
preparar 'E170 --recrear sin poder apartar el contenedor lo vuelve a arrancar y sale 1'
export D_RENAME_FALLA=1
correr --recrear
codigo_es 1
hubo 'docker start space-os'
no_hubo '--detach'
log_dice 'SIN leer el app.env nuevo'
limpiar

printf '\n%s escenarios · %s comprobaciones · %s rojas\n' "$ESCENARIOS" "$COMPROBACIONES" "$FALLOS"

# ============================================================================
#  MUTANTES — que las comprobaciones MUERDAN
# ----------------------------------------------------------------------------
#  El ciclo anterior tuvo un falso verde porque un `sed` mal escrito dejo el
#  archivo vacio y "paso". Por eso cada mutante se VALIDA antes de correrlo:
#  cambia una sola linea, sigue teniendo el mismo numero de lineas y `bash -n`
#  lo acepta. Un mutante que no cumple las tres cosas no prueba nada.
# ============================================================================
if [ "${1:-}" = '--mutantes' ]; then
  printf '\n── mutantes ────────────────────────────────────────────\n'
  MUT_FALLOS=0
  MUT_TOTAL=0
  # Desde F3.7 hay DOS archivos que mutar: `update.sh` y el `respaldo.sh` que
  # sourcea. Un mutante que solo pudiera tocar el primero dejaria la subida a
  # Spaces y la poda del disco sin nadie que comprobara que sus comprobaciones
  # muerden — que es justo lo que este bloque existe para evitar.
  RESPALDO_ORIG="$RAIZ/infra/scripts/respaldo.sh"

  probar_mutante()          { probar_mutante_en "$GUION"         "$1" "$2"; }
  probar_mutante_respaldo() { probar_mutante_en "$RESPALDO_ORIG" "$1" "$2"; }

  probar_mutante_en() {
    local objetivo="$1" nombre="$2" programa_sed="$3" copia difs lineas_orig
    MUT_TOTAL=$((MUT_TOTAL + 1))
    copia="$(mktemp)"
    sed "$programa_sed" "$objetivo" >"$copia"
    lineas_orig="$(wc -l <"$objetivo")"
    difs="$(diff "$objetivo" "$copia" | grep -c '^[<>]' || true)"
    if [ "$(wc -l <"$copia")" != "$lineas_orig" ]; then
      printf '  INVALIDO %s: el mutante cambio el numero de lineas (%s vs %s)\n' \
        "$nombre" "$(wc -l <"$copia")" "$lineas_orig"
      MUT_FALLOS=$((MUT_FALLOS + 1)); rm -f "$copia"; return
    fi
    if [ "$difs" != 2 ]; then
      printf '  INVALIDO %s: toco %s lineas, no una\n' "$nombre" "$difs"
      MUT_FALLOS=$((MUT_FALLOS + 1)); rm -f "$copia"; return
    fi
    if ! bash -n "$copia" 2>/dev/null; then
      printf '  INVALIDO %s: `bash -n` no lo acepta\n' "$nombre"
      MUT_FALLOS=$((MUT_FALLOS + 1)); rm -f "$copia"; return
    fi
    local rojas
    if [ "$objetivo" = "$GUION" ]; then
      rojas="$(GUION_UPDATE="$copia" bash "$0" 2>/dev/null | tail -n1 | awk '{print $(NF-1)}')"
    else
      rojas="$(RESPALDO_MUT="$copia" bash "$0" 2>/dev/null | tail -n1 | awk '{print $(NF-1)}')"
    fi
    if [ "${rojas:-0}" -gt 0 ] 2>/dev/null; then
      printf '  CAZADO   %s (%s comprobaciones en rojo)\n' "$nombre" "$rojas"
    else
      printf '  ESCAPA   %s — el arnes NO lo ve\n' "$nombre"
      MUT_FALLOS=$((MUT_FALLOS + 1))
    fi
    rm -f "$copia"
  }

  # Los dos que el arnes anterior dejaba escapar
  probar_mutante 'quitar `export DATABASE_URL`' 's/^export DATABASE_URL$/: DATABASE_URL/'
  probar_mutante 'pg_restore sin --clean --if-exists --single-transaction' \
    's/correr_pg "\$PG_RESTORE" --clean --if-exists --single-transaction/correr_pg "$PG_RESTORE"                                     /'
  # Y los tres que ya se cazaban, para que sigan cazandose
  probar_mutante 'quitar el guard del respaldo vacio' 's/^if \[ "\$codigo" -ne 0 \] || \[ ! -s "\$BK" \]; then$/if [ "$codigo" -ne 0 ] \&\& [ ! -s "$BK" ]; then/'
  probar_mutante 'restaurar siempre' 's/^if \[ "\$BASE_CAMBIO" != "no" \]; then$/if true                          ; then/'
  probar_mutante 'no restaurar nunca' 's/^if \[ "\$BASE_CAMBIO" != "no" \]; then$/if false                         ; then/'
  # Y el que reintroduce el rojo 1: decidir por el texto del runner
  probar_mutante 'retirar el contenedor nuevo por nombre' \
    's/^  docker rm -f "\$CONTENEDOR_NUEVO_ID" >\/dev\/null 2>&1 || true$/  docker rm -f "$CONTENEDOR" >\/dev\/null 2>\&1 || true      /'
  # Y el que reintroduce D2: el `|| echo 000` pegado al `-w '%{http_code}'`
  probar_mutante 'el `|| echo 000` que concatena dos codigos http' \
    's#2>/dev/null)" || true#2>/dev/null || echo 000)"      #'
  # Y los tres de F3.8: el pull sin reintentos, la espera aplanada, y la
  # migracion reintentada — este ultimo es el que corrompe bases.
  #
  # Los dos primeros apuntaban a `${PULL_ESPERAS:-1 5 30}` —con los dos puntos—,
  # que es la forma que H-1 quito el 20/08. Desde ese commit tocaban CERO lineas:
  # el validador los daba por INVALIDOS y la barrida entera se paraba ahi con
  # salida 1, o sea que `--mutantes` no se podia correr entera. Van a la forma de
  # hoy SIN cambiar lo que cada uno sabotea: el primero deja el valor por omision
  # vacio (ningun reintento, contra E33/E34) y el segundo aplana el backoff a 1 s
  # (contra los `sleep 5` y `sleep 30` de E33). El mutante de H-1, mas abajo, es
  # el contrario: reintroduce los dos puntos.
  probar_mutante 'dejar el pull sin reintentos' \
    's/^PULL_ESPERAS="\${PULL_ESPERAS-1 5 30}"$/PULL_ESPERAS="${PULL_ESPERAS-}"         /'
  probar_mutante 'aplanar la espera del backoff a 1 s' \
    's/^PULL_ESPERAS="\${PULL_ESPERAS-1 5 30}"$/PULL_ESPERAS="${PULL_ESPERAS-1 1 1}"/'
  probar_mutante 'reintentar la migracion fallida' \
    's#^correr_runner >"\$salida_mig" 2>&1 || codigo=\$?$#correr_runner >"$salida_mig" 2>\&1 || correr_runner >"$salida_mig" 2>\&1 || codigo=$?#'
  # Y los de F3.7. Los dos primeros viven en `update.sh`; los cinco siguientes,
  # en `respaldo.sh`.
  probar_mutante 'la subida fallida ABORTA el update' \
    's#^if ! respaldo_remoto_subir "\$BK"; then$#if ! respaldo_remoto_subir "$BK"; then salir "$EX_CONFIG" x;#'
  probar_mutante 'quitar la poda local (que es el defecto D4)' \
    's#^if ! respaldo_local_podar "\$DIR_RESPALDOS"; then$#if ! : no_podar        "$DIR_RESPALDOS"; then#'
  probar_mutante_respaldo 'subir con `del` en vez de `put` (borrar en el bucket)' \
    's#^  s3cmd --config="\$conf" put "\$archivo" "\$destino" 2>&1 | eco$#  s3cmd --config="$conf" del "$archivo" "$destino" 2>\&1 | eco#'
  probar_mutante_respaldo 'las credenciales de Spaces en argv (visibles en ps)' \
    's#^  s3cmd --config="\$conf" put "\$archivo" "\$destino" 2>&1 | eco$#  s3cmd --access_key="$SPACES_KEY" --secret_key="$SPACES_SECRET" put "$archivo" "$destino" 2>\&1 | eco#'
  probar_mutante_respaldo 'subir la retencion local a 99 (o sea, no podar)' \
    's#^RESPALDOS_LOCALES="\${RESPALDOS_LOCALES:-3}"$#RESPALDOS_LOCALES="${RESPALDOS_LOCALES:-99}"#'
  probar_mutante_respaldo 'podar del reves: se borran los MAS NUEVOS' \
    "s#| sort -k1,1n -k2 | cut -f2-)\$#| sort -k1,1nr -k2r | cut -f2-)#"
  # Y los tres de la auditoria de F3.7 (H1, H2 y H4). El primero es el defecto
  # tal cual estaba: ordenar por NOMBRE se lleva por delante el dump de la
  # corrida en marcha en cuanto hay un `spaces_x.dump` en el directorio.
  probar_mutante_respaldo 'podar por NOMBRE en vez de por fecha del archivo (H1)' \
    's#-printf .*| cut -f2-)$#2>/dev/null | sort)#'
  probar_mutante_respaldo 'el resumen de la poda cuenta lo que iba a borrar (H2)' \
    's#^  if \[ "\$retirados" -eq "\$sobran" \]; then$#  if true                                 ; then#'
  # Dos por H4, uno por propiedad: que el temporal se BORRE (lo hace el `trap` de
  # EXIT, que bash corre tambien al morir por una senal) y que la interrupcion
  # quede DICHA (eso solo lo dan los traps de TERM/INT/HUP). Un solo mutante no
  # cubre las dos: quitar la linea de TERM escapaba porque el archivo se borraba
  # igual.
  probar_mutante_respaldo 'que el trap no borre el temporal con la llave (H4)' \
    's#^  if \[ -n "\$conf" \]; then rm -f "\$conf"; fi$#  if [ -n "$conf" ]; then :             ; fi#'
  probar_mutante_respaldo 'quitar el trap de TERM: la interrupcion no queda dicha (H4)' \
    's#^  trap .respaldo_conf_limpiar "\$conf" TERM. TERM$#  : sin trap                               #'
  probar_mutante_respaldo 'tragarse el fallo de la subida' \
    's#^  return "\$resultado"$#  return 0#'

  # Y los cuatro de F3.9. El primero es EL defecto de la tarea: subir el log
  # crudo, con la salida de las herramientas dentro.
  probar_mutante 'subir `update.log` crudo en vez del publicable (F3.9)' \
    's#respaldo_subir_s3cmd "$LOG_PUBLICABLE"#respaldo_subir_s3cmd "$LOG"           #'
  probar_mutante 'que `eco` escriba tambien en el publicable (F3.9)' \
    's#^eco() { tee -a "$LOG"; }$#eco() { tee -a "$LOG" "$LOG_PUBLICABLE"; }#'
  probar_mutante 'subir el log solo cuando el update sale bien (F3.9)' \
    's#^  subir_log_remoto "$codigo" || true$#  case "$codigo" in 0) subir_log_remoto 0 || true ;; esac#'
  probar_mutante 'no vaciar el publicable: sube el historico entero (F3.9)' \
    's#^: >"$LOG_PUBLICABLE"$#: no_vaciar         #'

  # Y los tres de la correccion del 18/08, que son los dos invalidantes de la
  # auditoria de F3.9 y su hallazgo 3. Los tres reintroducen el defecto EXACTO
  # que se acaba de quitar, que es la unica forma de saber que las
  # comprobaciones nuevas muerden y no solo acompanan.
  probar_mutante 'exportar la marca del candado ANTES del flock (invalidante 1)' \
    's#^  SPACE_OS_UPDATE_EN_CANDADO=1 flock#  export SPACE_OS_UPDATE_EN_CANDADO=1; flock#'
  probar_mutante 'no subir el log de los fallos de configuracion (invalidante 2)' \
    's#^  subir_log_remoto "$codigo" || true$#  case "$codigo" in "$EX_CONFIG") : ;; *) subir_log_remoto "$codigo" || true ;; esac#'
  # Y los cinco del 19/08, que son los del parseo unico de la credencial. El
  # mutante del hallazgo 3 que habia aqui —`destino_de_url` cortando por el
  # PRIMER `@`— ya no se puede escribir: esa linea era un `sed` y ahora no
  # existe. Su sitio lo ocupa el primero de estos, que reintroduce el MISMO
  # defecto en el sitio nuevo.
  probar_mutante 'partir_url cortando por el PRIMER @ (hallazgo 3)' \
    's#{resto%@\*}#{resto%%@*}#'
  probar_mutante 'quitar el guard del destino: cualquier cosa pasa por host' \
    's,^  if ! printf .*then$,  if false; then,'
  probar_mutante 'fallar ABIERTO: la URL que no se entiende se pasa entera a argv' \
    's,^  salir "\$EX_CONFIG" "ERROR update: no se puede interpretar.*,  PG_BANDERAS=(--dbname="$DATABASE_URL"),'
  probar_mutante 'destino_de_url publicando la cadena que no entendio' \
    "s,else printf '%s' '(url no parseable)',else printf \"%s\" \"\$1\","
  probar_mutante 'no duplicar la barra invertida antes del printf %b' \
    's,^    \*%\*) s=.*,    *%*) s="$1"; printf "%b" "${s//%/\\\\\\\\x}" ;;,'

  # Y los dos del 19/08 (ciclo 3) que M3 no dejo sin sitio: la precedencia entre
  # las dos claves y el reconocimiento de `sslpassword`.
  probar_mutante 'que gane la clave del userinfo sobre la de la consulta' \
    's#^  if \[ "\$URL_HAY_CONSULTA_CLAVE" = 1 \]; then$#  if false                              ; then#'
  probar_mutante 'no reconocer `sslpassword`: se queda en la URL y se va a argv' \
    's,^      sslpassword) URL_HAY,      sslpasswordx) URL_HAY,'

  # ── Y los seis de M3 (19/08): la conexion dejo de viajar como URL ─────────
  # Tres mutantes del ciclo 3 desaparecieron de esta lista y no se sustituyen:
  # apuntaban a la linea que RECONSTRUIA la URL —pasarla entera, quitarle la
  # consulta entera, o decidir la reescritura por "hay clave"—. Esa linea ya no
  # existe, asi que esas tres formas de equivocarse ya no se pueden escribir.
  # Eso, y no otra cosa, es lo que se gano: la clase de fallo se elimino en vez
  # de vigilarse.
  #
  # El primero es EL defecto: volver a meter la URL en argv. El segundo es la
  # fuga exacta que se le escapo a los tres ciclos —el nombre del parametro sin
  # decodificar—, y es el que mas importa que muerda.
  probar_mutante 'volver a mandar la URL entera en `--dbname` (la fuga de M3)' \
    's#^    exec "\$binario" \${PG_BANDERAS\[@\]+"\${PG_BANDERAS\[@\]}"} "\$@"$#    exec "$binario" --dbname="$DATABASE_URL" "$@"#'
  probar_mutante 'no decodificar el NOMBRE del parametro: `?%70assword=` se cuela' \
    's#^    nombre="\$(decodificar_porciento "\$nombre")"$#    nombre="$nombre"#'
  probar_mutante 'no decodificar el VALOR: PGOPTIONS llega con percent-encoding' \
    's#^    valor="\$(decodificar_porciento "\$valor")"$#    valor="$valor"#'
  probar_mutante 'no fallar cerrado ante un parametro sin variable PG*' \
    's#^  if \[ -n "\$URL_CONSULTA_NO_SOPORTADO" \]; then$#  if false                                    ; then#'
  probar_mutante 'perder lo que cambia como se conecta: no reenviar la consulta' \
    's,^  if \[ "\${#URL_CONSULTA_ENV\[@\]}" -gt 0 \]; then.*$,  : sin reenviar la consulta,'
  probar_mutante 'pasar un `-U` vacio cuando la URL no trae usuario' \
    's,^  if \[ -n "\$URL_USUARIO" \]; then PG_BANDERAS+=(-U .*$,  PG_BANDERAS+=(-U "$(decodificar_porciento "$URL_USUARIO")"),'

  # ── Y los cuatro del 20/08: los mensajes que decian algo que no era verdad ──
  # Los dos primeros van con direccion de RANGO, no por numero de linea: las
  # condiciones de `comando_rescate` y `estado_del_viejo` son la MISMA linea
  # escrita dos veces, y un `s@…@…@` suelto tocaria las dos —dos lineas, mutante
  # INVALIDO—. Por numero tampoco: `update.sh` se movio 94 lineas en M3 y ya van
  # ocho correcciones de citas, cuatro de ellas erroneas a su vez.
  probar_mutante 'estado_del_viejo siempre "aparcado" (el defecto H1)' \
    '/^estado_del_viejo() {$/,/^}$/s@^  if \[ "\$RENOMBRADO" = 1 \]; then$@  if true                        ; then@'
  probar_mutante 'estado_del_viejo siempre "conserva su nombre"' \
    '/^estado_del_viejo() {$/,/^}$/s@^  if \[ "\$RENOMBRADO" = 1 \]; then$@  if false                       ; then@'
  # H2: hasta hoy NINGUN escenario ejercitaba la rama `else` de `comando_rescate`,
  # asi que este mutante escapaba entero. Lo cazan E86/E87.
  probar_mutante 'comando_rescate con la condicion invertida (H2)' \
    '/^comando_rescate() {$/,/^}$/s@^  if \[ "\$RENOMBRADO" = 1 \]; then$@  if [ "$RENOMBRADO" = 0 ]; then@'
  # H-1: los dos puntos sustituyen tambien el valor VACIO, o sea que
  # `PULL_ESPERAS=""` no desactivaba nada.
  probar_mutante 'PULL_ESPERAS con los dos puntos otra vez (el defecto H-1)' \
    's@^PULL_ESPERAS="\${PULL_ESPERAS-1 5 30}"$@PULL_ESPERAS="${PULL_ESPERAS:-1 5 30}"@'

  # ── Y los siete de D1 (20/08): la vuelta atras devuelve la base ──────────
  # Van marcados con `# D1-MUT` porque son los del cambio y se corren AISLADOS:
  # la barrida entera pasa de 5 h con 51 mutantes a 6 min por corrida del arnes.
  # El primero es EL defecto: restaurar sin limpiar el esquema.
  # D1-MUT
  probar_mutante 'no limpiar el esquema antes de restaurar (el defecto D1)' \
    's@^  limpiar_esquema ||@  : sin limpiar    ||@'
  # D1-MUT
  probar_mutante 'no releer la huella despues de restaurar: nadie comprueba nada' \
    's@^  HUELLA_RESTAURADA="\$(huella_base || true)"$@  HUELLA_RESTAURADA="$HUELLA_ANTES"           @'
  # D1-MUT · el guard que la tarea pedia cerrar de paso: el `pg_restore` iba
  # sobre `$BK` sin comprobar siquiera que el archivo existiera.
  probar_mutante 'tirar el esquema sin comprobar que el respaldo existe' \
    's@^  if \[ ! -s "\$BK" \]; then$@  if false            ; then@'
  # D1-MUT
  probar_mutante 'tirar el esquema sin comprobar que el respaldo se puede LEER' \
    's@^  if ! correr_pg "\$PG_RESTORE" --list "\$BK" >/dev/null 2>&1; then$@  if false                                                        ; then@'
  # D1-MUT · el `drop` disparado FUERA de su sitio. Va enganchado a la PRIMERA
  # linea de la vuelta atras, que es antes de que 7a levante la marca: ahi la
  # funcion ya esta definida y la marca todavia vale 0, o sea que el guard tiene
  # que rechazarlo y DECIRLO. Engancharlo en el paso 3 —el primer intento— no
  # probaba nada: alli `limpiar_esquema` ni siquiera esta definida todavia
  # (bash define funciones cuando la ejecucion pasa por ellas), el `|| true` se
  # tragaba el "command not found" y el mutante ESCAPABA. El mutante contrario
  # —quitar el guard— no se puede escribir: hoy no hay ninguna llamada fuera de
  # sitio que lo ejercite, y eso es justo lo que el guard existe para vigilar.
  probar_mutante 'llamar a limpiar_esquema antes de que la vuelta atras levante su marca' \
    's@^registrar "7 · VUELTA ATRAS: la version nueva no contesta 200 en \$SALUD_URL"$@limpiar_esquema || true; registrar "7 · VUELTA ATRAS"@'
  # D1-MUT · el peor caso pierde su codigo propio y se confunde con el de al
  # lado: «la base se quedo con las migraciones nuevas» cuando esta VACIA.
  probar_mutante 'el peor caso vuelve a salir como un 5 cualquiera' \
    's@salir "\$EX_BASE_VACIA"@salir "$EX_VUELTA_FALLO"@'
  # D1-MUT · afirmar que se comprobo la base tambien cuando no se restauro nada.
  # Es como se escribio la primera version del arreglo, y solo se vio releyendo.
  probar_mutante 'decir "comprobado releyendola" en el camino que no restaura' \
    's@^  FRASE_BASE="y la base no se toco.*$@  FRASE_BASE="y la base volvio a su huella, comprobado releyendola"@'
  # D1-MUT · que el 4 se lo lleve tambien una base que no volvio, que es
  # justamente lo que hacia hasta hoy.
  probar_mutante 'dar VUELTA ATRAS COMPLETA sin mirar si la base volvio' \
    's@^  case "\$BASE_VOLVIO" in$@  case si                in@'
  # Y uno que este arnes NO puede ver, dicho aqui para que no se busque: crear el
  # esquema sin `authorization` (que cambiaria su dueno en silencio). `psql` es
  # un doble y no tiene catalogo. Lo caza `pruebas-vuelta-atras-real.sh`, que
  # EXTRAE ese SQL de este archivo y lo corre contra Postgres — comprobado
  # mutandolo a mano el 20/08: «el esquema public conserva su dueno de antes»
  # se pone en rojo.

  # M2-MUT-1 · devolver la LISTA NEGRA que duro una auditoria: podar por un `=`
  # literal en vez de por la forma del nombre. Es el codigo exacto del primer
  # intento del 20/08, y lo que lo tumbo fue `%253D`. Si escapa, la contrasena
  # vuelve a poder salir al bucket de la flota.
  probar_mutante 'podar por un = literal en vez de por la forma del nombre' \
    's@nombre_publicable="\${nombre%%\[!A-Za-z_0-9\]\*}"@nombre_publicable="${nombre%%=*}"                @'
  # M2-MUT-2 · abrir el guard del destino a `%`, `?` y `=`: es como estaba antes
  # del arreglo de la segunda puerta. Con el abierto, una URL con `%3F` mete la
  # consulta entera en el nombre de la base — y de ahi al `-d` del argv de
  # `pg_dump` y al `base=` de la primera linea de todo log que sube al bucket.
  # Este no necesita que nada falle: pasa en la corrida normal.
  probar_mutante 'dejar pasar un ? escondido dentro del nombre de la base' \
    's@    \*\[!A-Za-z0-9._-\]\*)@    *[!A-Za-z0-9._%?=-]*)@'

  # ── Y los dos de la fase 2 del panel: el codigo que viaja al padre ───────
  # El primero es la ausencia del cambio: el reporte vuelve a no decir con que
  # codigo acabo el update, y el padre vuelve a no distinguir «la base pudo
  # cambiar» de «no se aplico nada».
  probar_mutante 'no mandar el codigo de salida en el reporte al padre' \
    's@^  FLOTA_CODIGO="\$codigo"$@  FLOTA_CODIGO=""            @'
  # Y el segundo es EL error del que avisa la cabecera de `update.sh`: aplanar
  # los codigos. Un reporte que siempre dice 0 es peor que no reportar, porque
  # el panel se queda callado afirmando que todo fue bien.
  probar_mutante 'aplanar el codigo a 0: el panel afirma que todo fue bien' \
    's@^  FLOTA_CODIGO="\$codigo"$@  FLOTA_CODIGO=0             @'

  # ── Y los dos de la licencia (ADR 0032, tarea 5) ─────────────────────────
  # El primero es EL defecto que haria inutil todo el mecanismo: comprobar la
  # firma DESPUES de leer los campos, o sea creerse un archivo sin firmar. Se
  # anula el `if` de la verificacion (queda `false && ...`), asi que el
  # cuerpo NUNCA se trata como sin firmar y `licencia_valida` sigue adelante
  # sin haber comprobado nada.
  # (La ronda 3 metio `OPENSSL_BIN` como variable; el mutante ahora anula el
  # `if` con el binario en variable, mismo defecto.)
  probar_mutante 'leer los campos antes de comprobar la firma' \
    's@^  if ! "\$OPENSSL_BIN" pkeyutl -verify -pubin -inkey "\$LICENCIA_PUB" -rawin \\$@  if false \&\& "$OPENSSL_BIN" pkeyutl -verify -pubin -inkey "$LICENCIA_PUB" -rawin \\@'
  # Y el segundo es el que nadie ve venir: tratar la licencia ilegible como
  # sana. Falla ABIERTO, que en un mecanismo de licencia es no tener ninguno.
  # (La ronda 2 de revision separo el `if` en un `if/elif/else` para meter el
  # estado `no-comprobable`; el mutante ahora toca solo la rama `else`.)
  probar_mutante 'una licencia invalida se trata como sana' \
    's@^    LICENCIA_ESTADO='"'"'invalida'"'"'$@    LICENCIA_ESTADO='"'"'sana'"'"'    @'
  # Y el tercero (I-7, ronda 2): el brazo `sin-licencia` de `nginx_sitio`
  # sirve el sitio NORMAL en vez de la pagina de vencimiento. Nadie miraba a
  # donde apuntaba el enlace de verdad, asi que este defecto pasaba las 134
  # comprobaciones de antes sin que ningun escenario se enterara.
  probar_mutante 'el apagado sirve el sitio normal en vez de la pagina de vencimiento' \
    's@^    sin-licencia) origen="\$NGINX_SITIO_SIN_LICENCIA" ;;$@    sin-licencia) origen="$NGINX_SITIO_NORMAL"       ;;@'

  # Y el cuarto (F3, revision final): quitar el reporte que va ANTES del
  # `docker stop` deja el unico que queda --el de `salir`-- componiendose
  # contra un contenedor parado. Es EXACTAMENTE el defecto que se arreglo, y
  # su forma de fallar es que al padre no llega nada y el panel dice «sin
  # respuesta». Tiene que morder, o E133 no vale de nada.
  probar_mutante 'no reportar antes de parar el contenedor: el 8 no llega al panel' \
    's@^      reportar_a_flota || true$@      true                    @'

  # Y el quinto: quitarle el guard al `--dry-run` del apagado. La comparacion
  # con un valor que `DRY_RUN` nunca toma hace que SIEMPRE se vaya por el brazo
  # que apaga -- que es el defecto tal cual estaba. Un dry-run que para el
  # contenedor de un cliente no rompe nada visible en la corrida: rompe la
  # promesa de la cabecera y la del ensayo en seco de la tarjeta del alta.
  probar_mutante 'el --dry-run del apagado pierde su guard y vuelve a apagar' \
    's@^      if \[ "\$DRY_RUN" = 1 \]; then$@      if [ "$DRY_RUN" = 9 ]; then@'

  # ── Y los dos de la licencia del padre (ADR 0041, etapa 4) ──────────────
  # Instalar lo que mande el padre sin comprobarlo: E152 (otra instancia) y
  # E153 (firma rota) tienen que verlo.
  probar_mutante 'instalar la licencia del padre sin comprobar firma ni instancia' \
    's@^  if ! LICENCIA_DIR="\$tmp" licencia_valida; then$@  if false; then                               @'
  # Pedirla aunque la instancia no lo haya pedido: E150 tiene que verlo.
  probar_mutante 'pedir la licencia al padre sin LICENCIA_DEL_PADRE' \
    's@^  \[ "\$LICENCIA_DEL_PADRE" = 1 \] || return 0$@  true                         || return 0@'
  # Instalar una MAS VIEJA que la de disco (revision del 07/10): E156-E158
  # tienen que verlo, y E157 con el `docker stop` de una vencida (codigo 8).
  probar_mutante 'instalar la licencia del padre aunque sea mas vieja que la de disco' \
    's@^  if ( registrar() { :; }; licencia_valida ); then$@  if false; then@'

  printf '\n%s mutantes · %s escapan\n' "$MUT_TOTAL" "$MUT_FALLOS"
  [ "$MUT_FALLOS" -eq 0 ] || exit 1
fi

[ "$FALLOS" -eq 0 ] || exit 1
