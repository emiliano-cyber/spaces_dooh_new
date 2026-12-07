#!/usr/bin/env bash
# ============================================================================
#  update.sh — una instancia de SPACE OS se actualiza SOLA.
# ----------------------------------------------------------------------------
#  Se instala en /opt/space-os/update.sh y lo lanza el cron de la propia
#  instancia. El PADRE no aparece por ningun lado: este script habla con el
#  registry de imagenes y con su propia base, y con nadie mas. Nadie entra por
#  ssh desde fuera para desplegar — ese camino se retira en F3.6.
#
#  Uso:
#    /opt/space-os/update.sh --dry-run   # mira y cuenta; NO toca nada
#    /opt/space-os/update.sh             # actualiza, con respaldo y vuelta atras
#    /opt/space-os/update.sh --simular-fallo-pull
#                                        # el pull falla A PROPOSITO: ensaya la
#                                        # politica de reintentos sin cortarle
#                                        # la red al droplet. No toca nada.
#    /opt/space-os/update.sh --comprobar
#                                        # ADR 0037: mira el registry, anota lo
#                                        # disponible en actualizaciones_instancia
#                                        # y aplica SOLO si hay una aprobacion
#                                        # cuyo digest cuadra. Con modo=automatica
#                                        # no hace nada -- meter un corte de
#                                        # servicio a media manana no es su
#                                        # trabajo. Pensado para un cron cada
#                                        # 15 min; la corrida SIN bandera (la de
#                                        # las 4:17) sigue siendo la de siempre y
#                                        # la red de seguridad si el cron
#                                        # frecuente no llego a aplicar una
#                                        # aprobacion. Ver AVISO 7.
#    /opt/space-os/update.sh --recrear
#                                        # ADR 0054: vuelve a crear el contenedor
#                                        # con la MISMA imagen, para que lea un
#                                        # app.env editado. Sin pull, sin respaldo
#                                        # ni migraciones. Si la salud falla,
#                                        # vuelve el de antes (codigo 4) o lo
#                                        # dice (codigo 5).
#    tail -n 40 /var/log/space-os/update.log        # todo, crudo, en el droplet
#    cat /var/log/space-os/update-publicable.log    # solo esta corrida, filtrado:
#                                                   # es lo que viaja al bucket
#
#  Respuestas del --dry-run:
#    "sin cambios"                        → la instancia esta al dia
#    "pull v0.4.2 -> 3 migraciones pendientes" → hay actualizacion
#    cualquier mencion a "BACKUP VACIO"   → NO SEGUIR, avisar a una persona
#
#  Codigos de salida (los mira el cron, y los lee una persona en el log):
#    0  sin cambios, actualizada y sana, o comprobado y a la espera de que el
#       dueno apruebe (ADR 0037): esperar no es un error
#    1  no se puede ni empezar: falta configuracion, falta docker o pg_dump,
#       DATABASE_URL no se entiende como URL de conexion, el pull fallo, el
#       respaldo salio VACIO, el runner de migraciones se nego a arrancar
#       (por ejemplo: base con datos y sin `schema_migrations`, que pide
#       intervencion humana), la imagen no trae RepoDigest teniendo la tabla
#       del ADR 0037 —ahi el dueno no puede aprobar nada, asi que no es una
#       espera sino un bloqueo—, o `--comprobar` no pudo LEER esa tabla.
#       Ni respaldo, ni migracion, ni contenedor, ni un dato de negocio. CON
#       UNA EXCEPCION desde el ADR 0037, y conviene saberla: los dos cortes
#       del paso 2b salen DESPUES de la sonda, asi que esa corrida pudo dejar
#       escrita la comprobacion en `actualizaciones_instancia`
#       (`version_disponible`, `digest_disponible`, `migraciones_pendientes`,
#       `comprobado_en`). "Nada se toco" a secas seria falso ahi.
#    2  las migraciones fallaron a medias, o se aplicaron y no se pudieron
#       registrar: LA BASE PUDO CAMBIAR. No se conmuto el trafico —la version
#       anterior sigue sirviendo— y NO se restaura nada automaticamente (ver
#       "por que no se restaura aqui", abajo). Requiere que alguien mire.
#    3  el registro de la base y las migraciones de la imagen no cuentan la
#       misma historia (una ya aplicada cambio de contenido). No se aplico
#       NADA y no se conmuto. Lo levanta `migrar.mjs` (F3.3).
#    4  el health check fallo y la vuelta atras SALIO BIEN: la instancia esta
#       sirviendo la version anterior. Esto es el exito del mecanismo.
#    5  el health check fallo y la vuelta atras NO se pudo completar. La
#       instancia puede estar caida. Urgente.
#    6  el health check fallo, la vuelta atras devolvio el SERVICIO, pero la
#       base NO volvio a la huella que tenia antes de migrar —o no se pudo
#       comprobar que volviera—. Hay servicio, asi que no es un 5; y no esta
#       todo en su sitio, asi que tampoco es un 4. Hay que mirarlo, sin prisa.
#    7  LA BASE QUEDO VACIA. Es el peor estado que este guion puede producir:
#       el esquema se tiro para restaurar encima y el `pg_restore` fallo, asi
#       que la base no tiene ni esquema ni datos. Levantar la version anterior
#       NO devuelve el servicio: primero se restaura la base y despues el
#       contenedor, y el mensaje trae los dos comandos EN ESE ORDEN. Urgente.
#   75  ya habia otro update en marcha (candado `flock`). No es un error.
#
#  Los codigos 1, 2 y 3 vienen de `scripts/migrar.mjs:21-32` y NO son
#  intercambiables: con un 2 la base ya cambio y el registro puede no saberlo;
#  con un 3 no se aplico nada. Un `set -e` que los aplanara todos en "fallo"
#  seria justamente el error que este script no puede cometer, porque de esa
#  distincion depende si hay que ir a mirar la base o no.
#
# ── LA VENTANA: durante la conmutacion la instancia NO responde ─────────────
#  Conmutar es `docker stop` + `docker run`, no un cambio de puerto en caliente.
#  O sea que hay un hueco sin servicio, y conviene tenerlo escrito:
#    · caso bueno  ~10-20 s  (el `stop` espera hasta 10 s al SIGTERM, y el
#                             contenedor nuevo tarda en contestar el primer curl)
#    · caso malo   hasta ~3 min: el sondeo de salud puede costar
#                  SALUD_INTENTOS x (5 s de `--max-time` + SALUD_ESPERA) = 80 s,
#                  luego el `pg_restore`, y luego OTRO sondeo igual sobre la
#                  version anterior.
#  Por eso el cron va a las 4 de la manana. "El owner no se entera" del criterio
#  de aceptacion de F3.4 hay que leerlo como "se queda en la version anterior y
#  no pierde datos", NO como "no hay corte": el corte existe y se mide en
#  minutos. Cerrarlo de verdad (arrancar el nuevo en otro puerto y mover nginx)
#  es otra tarea; aqui se documenta, no se disimula.
#
# ── Configuracion: /etc/space-os/instancia.env ─────────────────────────────
#  Lo escribe el aprovisionamiento (Fase 5). Claves (o=obligatoria):
#    CANAL=estable|beta            (o)  el canal que sigue esta instancia
#    REGISTRY=registry/…           (o)  de donde se jala la imagen
#    DATABASE_URL=postgresql://…   (o*) conexion PRIVILEGIADA: migraciones y
#                                       respaldo. NO es la del app (esa es
#                                       `spaces_app`, sin DDL). (*) si falta,
#                                       se toma la de ENV_APP y se avisa.
#                                       La clave va SIEMPRE percent-encoded:
#                                       %40 por @, %2F por /, %3F por ? y %5C
#                                       por la barra invertida. Sin codificar,
#                                       cada cliente se rompe con un caracter
#                                       distinto —medido el 19/08— y este
#                                       archivo ademas lo sourcea bash. Si la
#                                       clave va en la CONSULTA (`?password=`,
#                                       en cualquier codificacion) tambien vale.
#                                       Nada de la URL viaja en argv: se manda
#                                       por variables PG*. `?sslpassword=` sale
#                                       igual, pero se PIERDE: avisa.
#    IMAGEN_NOMBRE=space-os             nombre de la imagen dentro del registry
#    CONTENEDOR=space-os                nombre del contenedor que sirve
#    ENV_APP=/etc/space-os/app.env      variables de la app (docker --env-file)
#    DOCKER_OPCIONES_APP="--publish 127.0.0.1:3000:3000"
#    RED_MIGRACION=host                 red del contenedor efimero que migra
#    SALUD_URL=http://127.0.0.1:3000/spaces-dooh/api/version/
#                                       F6.1: apunta a /api/version/, que
#                                       CONSULTA LA BASE. La anterior era
#                                       /api/auth/metodos/, que solo lee
#                                       variables de entorno y contesta 200
#                                       aunque Postgres este muerto -- el
#                                       PADRE estuvo cuatro dias asi. Una
#                                       salud que no toca la base aprueba
#                                       despliegues rotos.
#    SALUD_INTENTOS=10  SALUD_ESPERA=3
#    PULL_ESPERAS="1 5 30"              esperas del pull, en s. Vacio = ninguna
#    RUNNER_MIGRACIONES=/opt/space-os/migrar.mjs   (ver el aviso de abajo)
#    PG_DUMP=pg_dump    PG_RESTORE=pg_restore      rutas si hay varias versiones
#    INSTANCIA=demo                     prefijo de esta instancia en el bucket
#    SPACES_KEY=…  SPACES_SECRET=…      llave de Spaces, UNA POR INSTANCIA y con
#                                       permiso solo sobre SU prefijo. Nunca la
#                                       llave maestra de la cuenta
#    SPACES_BUCKET=space-os-respaldos   a donde sale el respaldo
#    LOGS_BUCKET=space-os-logs          a donde sale el LOG de cada corrida. NO
#                                       es el bucket de los respaldos: otra regla
#                                       de ciclo de vida (90 dias contra 30) y,
#                                       si se quiere, otro permiso en la llave
#    SPACES_REGION=nyc3                 decide el endpoint de Spaces
#    RESPALDOS_LOCALES=3                cuantos dumps se guardan en el disco
#    FLOTA_REPORTE_URL=https://…/flota/reporte    (F6.4) a donde esta instancia
#                                       cuenta al padre en que version se quedo.
#                                       VACIA O AUSENTE = no se reporta, y no es
#                                       un fallo: el panel funciona igual
#                                       preguntando. El token es el FLOTA_TOKEN
#                                       de $ENV_APP —el mismo con el que el
#                                       panel pregunta— y no se repite aqui.
#
#  El archivo lleva credenciales: 0600 y de root. El script avisa si no.
#
# ── Que se reintenta y que NO ──────────────────────────────────────────────
#    docker pull   3 reintentos esperando 1 s, 5 s y 30 s. Si a la cuarta
#                  tampoco llega, se ABORTA ANTES DE TOCAR LA BASE: sin
#                  respaldo, sin contenedor parado, sin migrar. Sale 1.
#    migracion     CERO reintentos, y es lo importante de esta politica:
#                  reintentar una migracion a medias es como se corrompe una
#                  base. Falla una vez y se para (codigos 2 y 3).
#    health check  SALUD_INTENTOS x SALUD_ESPERA (10 x 3 s) y, si no contesta
#                  200, vuelta atras a la version anterior.
#  Cada reintento sale NUMERADO en el log ("reintento 2/3"): tres lineas
#  iguales no se distinguen de una repetida, y ademas se puede contar desde
#  fuera con `grep -c reintento /var/log/space-os/update.log`.
#
# ── Cron: DOS entradas al dia (no una), con candado ────────────────────────
#  /etc/cron.d/space-os-update, tal y como lo escriben `instalar-hijo.sh` y
#  `provision-instancia.sh`:
#    */15 * * * *  root  /opt/space-os/update.sh --comprobar >> …  || [ $? -eq 75 ]
#    17   4 * * *  root  /opt/space-os/update.sh              >> …
#  La de cada cuarto de hora COMPRUEBA (mira el registry, anota lo disponible)
#  y solo actualiza si hay una aprobacion del dueno cuyo digest cuadra con lo
#  disponible; la de las 04:17 es la del modo automatico, y la red de seguridad
#  si una aprobacion no llego a aplicarse. ADR 0037.
#  Este bloque decia "una vez al dia" y listaba solo la segunda: se quedo viejo
#  el mismo dia que nacio la primera, y nadie lo noto hasta la revision final
#  de la rama. Es el sexto descuadre de esta cabecera; por eso `E73` la vigila
#  por los DOS extremos y por eso este aviso se escribe aqui y no en un commit.
#  El candado lo toma el propio script (`flock -n` sobre
#  /var/lock/space-os-update.lock), asi que tambien protege a la corrida que
#  alguien lance a mano mientras el cron esta dentro. Mismo criterio que
#  `concurrency: deploy-produccion` en `.github/workflows/deploy.yml:56-58`:
#  cortar a mitad de una migracion es peor que esperar.
#
# ── AVISO 1 · el runner de migraciones NO viaja en la imagen ───────────────
#  El plan (F3.4, paso 5) manda correr `node scripts/migrar.mjs` DENTRO de la
#  imagen nueva, pero `Dockerfile:94-95` copia `db/schema.sql` y `db/migrations`
#  y NO copia `scripts/`. Comprobado: `docker run --rm space-os:dev ls /app`
#  devuelve apps, db, node_modules y package.json — no hay `scripts`.
#
#  Mientras eso siga asi, este script MONTA el runner dentro del contenedor
#  efimero, en /app/scripts/migrar.mjs. Funciona porque el runner resuelve sus
#  rutas desde su propio archivo y no desde el directorio de trabajo
#  (`scripts/migrar.mjs:43-48`): montado ahi, `/app/scripts/../db/migrations`
#  son las migraciones DE LA IMAGEN, que es lo que la tarea exige. Y `pg` se
#  resuelve en /app/node_modules, que el standalone si trae.
#
#  El costo, escrito para que nadie lo descubra tarde: el runner queda
#  versionado con el APROVISIONAMIENTO y no con la imagen. Una instancia
#  aprovisionada antes de F3.3 seguiria migrando sin la comprobacion de
#  checksum aunque jale imagenes nuevas. El arreglo duradero es una linea
#  `COPY scripts/migrar.mjs ./scripts/migrar.mjs` en el Dockerfile — que es
#  F2.2 y no se toca desde aqui. Este script ya lo prevee: si la imagen TRAE
#  el runner, no monta nada y usa el de dentro.
#
# ── AVISO 2 · que pasa con `schema_migrations` al volver atras ─────────────
#  El respaldo es de la base ENTERA, asi que `schema_migrations` viaja dentro
#  del dump. Restaurarlo devuelve a la vez el esquema y el registro al mismo
#  instante: la instancia vuelve a afirmar exactamente las migraciones que la
#  imagen anterior lleva dentro, y la comprobacion de checksum de F3.3 no tiene
#  de que quejarse.
#
#  Si la restauracion NO llega a correr (porque no corrio ninguna migracion, o
#  porque fallo), el registro se queda nombrando migraciones cuyo archivo la
#  imagen anterior NO tiene. Eso NO aborta nada, y es a proposito: F3.3 dejo ese
#  caso fuera precisamente porque una imagen anterior carece por definicion de
#  las migraciones nuevas que su registro afirma, y abortar ahi romperia esta
#  vuelta atras. El runner las trata como aplicadas y no las toca.
#
# ── AVISO 4 · el respaldo SALE del droplet, y el disco no se llena ─────────
#  El paso 3 hace tres cosas y no una: `pg_dump`, poda local y subida a Spaces.
#    · LOCAL  3 respaldos, podados por `respaldo.sh`. Antes no se podaba NUNCA:
#             el ensayo de F3.4 dejo diez dumps en siete minutos, y en una
#             instancia con datos de verdad son gigas por noche (defecto D4).
#    · REMOTO 30 dias, y los poda LA REGLA DE CICLO DE VIDA DEL BUCKET. Aqui no
#             hay ni un borrado remoto: un `rm` mal escrito en un script que
#             corre en todas las instancias es una forma elegante de perderlo
#             todo. Esa regla se configura una vez, a mano, en la cuenta.
#  Si la subida falla, el update SIGUE —el respaldo local ya existe y basta para
#  la vuelta atras— pero el log dice `RESPALDO REMOTO FALLIDO`.
#  Esta linea decia que sacarlo TAMBIEN en el reporte de flota era F6.4. F6.4 ya
#  existe (AVISO 6) y NO lo saca, a proposito: su cuerpo es el contrato exacto de
#  F6.1 mas `instancia`, y el receptor rechaza entero cualquier reporte con una
#  clave de mas. Meter aqui un `respaldoRemoto: false` abriria justo la puerta
#  por la que despues entra un conteo del negocio del owner. El fallo del
#  respaldo viaja en el LOG, que ya sale del droplet solo (AVISO 5) y que es
#  donde se diagnostica una corrida.
#  La logica vive en `respaldo.sh`, al lado de este archivo, y se SOURCEA. Si no
#  esta, el update se para antes de tocar nada: actualizar sin respaldo fuera del
#  droplet y sin podar el disco no es lo que aqui se prometio.
#
# ── AVISO 3 · como sabe este script si la base cambio: PREGUNTANDOSELO ──────
#  La primera version de este archivo lo deducia leyendo la PROSA del runner con
#  un `sed` ("N aplicadas."). Fallaba, y no en teoria:
#
#    · `migrar.mjs:694-696` imprime "67 aplicadas, 1 de datos pendientes." en
#      cuanto hay una migracion `@tipo: datos` pendiente — y la hay:
#      `db/migrations/20260731_calendario_meses_cortos.sql`. El patron pedia un
#      punto pegado a "aplicadas", no casaba, la cuenta caia a 0 y la VUELTA
#      ATRAS NO RESTAURABA LA BASE: el contenedor volvia a la version vieja
#      sobre un esquema nuevo, en silencio.
#    · `migrar.mjs:670-678` y `:687-692` imprimen "se aplicaron N migraciones y
#      no se pudieron registrar", que tampoco casaba, y el log acababa diciendo
#      "no consta ninguna migracion aplicada; suele ser que no pudo conectar"
#      justo debajo del mensaje del runner que decia lo contrario.
#
#  La leccion no es afinar el patron: es que la redaccion de OTRO programa no
#  puede ser la fuente de verdad de una decision que lanza `pg_restore --clean`.
#  Asi que este script no cuenta migraciones a partir del texto. Toma una HUELLA
#  de la base ANTES y DESPUES de migrar —esquema (columnas, indices,
#  restricciones, politicas RLS, funciones) mas el contenido de
#  `schema_migrations`— y compara. Si la huella cambio, la base cambio. Punto.
#
#  Lo importante de esa eleccion:
#    · funciona aunque `schema_migrations` NO exista (el caso de `migrar.mjs
#      :687-692`, alcanzable HOY porque la imagen no lleva
#      20260812_schema_migrations.sql): el hash del esquema ya es distinto.
#    · NO se mueve con el trafico normal de la app —un `insert` no cambia
#      columnas ni indices— asi que la version anterior puede seguir sirviendo
#      entre las dos lecturas sin producir un falso "cambio".
#    · si la huella no se puede leer ANTES de migrar, el update se PARA (codigo
#      1) sin migrar: sin punto de partida no hay decision de vuelta atras que
#      se pueda defender.
#  El numero de migraciones que sale en el log es la diferencia de filas de
#  `schema_migrations`, o "?" si la tabla no existe. Es informativo: la decision
#  cuelga de la huella, no del numero.
#
# ── AVISO 5 · el log SALE del droplet, y por eso hay DOS logs ──────────────
#  El modelo prohibe entrar por ssh a la instancia de un owner, asi que una
#  actualizacion fallida hay que poder diagnosticarla desde fuera. De ahi que al
#  terminar —salga bien o mal— este script suba su registro a
#  `s3://<LOGS_BUCKET>/<instancia>/<AAAA-MM-DD-HHMM>.log`. Los 90 dias de
#  retencion los pone la REGLA DE CICLO DE VIDA DEL BUCKET, igual que en F3.7 y
#  por lo mismo: aqui no hay ni un borrado remoto.
#
#  Lo que NO se puede subir es `$LOG`, y esto es el corazon de la tarea. En
#  `update.log` cae, por `eco`, la salida CRUDA de las herramientas:
#    · el runner de migraciones — un error de Postgres arrastra la fila que lo
#      provoco ("Ya existe la llave (tenant_id, rfc)=(…)").
#    · `docker logs --tail 30` del contenedor nuevo (paso 7) — son los registros
#      de la APLICACION: rutas, cuerpos, correos, importes.
#    · `pg_dump`, `pg_restore`, `docker run` y la sonda de huella.
#  El criterio de aceptacion de F3.9 va en NEGATIVO —«ni un dato de negocio
#  aparece en el log»— y con eso dentro no se cumple. Nombres de tabla y conteos
#  son aceptables; cualquier fila, no.
#
#  Asi que hay dos archivos y una sola regla que los separa:
#    $LOG             todo, crudo, acumulado desde que nacio la instancia. Se
#                     queda en el droplet. Lo escriben `registrar` Y `eco`.
#    $LOG_PUBLICABLE  solo esta corrida, y SOLO las lineas que este script emite
#                     mas su codigo de salida. Lo escribe `registrar` y nadie
#                     mas. Es lo unico que viaja al bucket.
#  Filtrar no es perder: lo crudo sigue entero en el droplet para quien tenga
#  que entrar. Lo que cambia es que ya casi nunca hace falta entrar.
#
#  Los limites, escritos para que nadie los descubra tarde. Son seis, y
#  ninguno se disimula: un README que promete de mas es peor que uno corto.
#    · la subida cuelga de `salir()`, que es la unica puerta de salida del script
#      una vez tomado el candado. Si el proceso muere por una senal o por un
#      error no previsto, NO hay log en el bucket. Un `trap EXIT` parecia la
#      respuesta y no lo es: `respaldo.sh` hace `trap - EXIT INT TERM HUP` al
#      cerrar su subida (`respaldo_conf_limpiar`), asi que el trap se quedaria
#      desarmado justo en la segunda mitad del script — la mitad en la que las
#      cosas salen mal. Un trap que deja de existir a medias es peor que no
#      tenerlo, porque el README afirmaria algo falso.
#    · `salir` es la unica puerta UNA VEZ TOMADO EL CANDADO (punto de arriba), y
#      fuera de ella quedan TRES `exit` pelados, no uno. El que se nombra
#      siempre es el 75 —ya habia otro update en marcha—, que lo devuelve el
#      proceso de FUERA del candado a proposito y no escribe ni sube nada. Los
#      otros dos estan en el parseo de argumentos, o sea antes de todo: `--help`
#      sale con 0 y un argumento desconocido con 1. Asi que "pasan ocho de los
#      nueve codigos" —son NUEVE desde D1, que anadio el 6 y el 7— es verdad
#      para las corridas de verdad —las del cron— y falso al pie de la letra:
#      los codigos 0 y 1 tambien se pueden devolver sin pasar por `salir`,
#      aunque solo escribiendo mal la linea de comandos. Corregido el 20/08;
#      antes esta lista excepcionaba solo el 75 y contaba siete codigos cuando
#      ya eran nueve.
#    · antes de sourcear `respaldo.sh` no hay CON QUE subir: el cliente de S3
#      sale de ahi, y eso se hace justo despues de leer $CONF. Se quedan en el
#      droplet TRES salidas y solo esas tres: falta $CONF y falta el propio
#      `respaldo.sh` —las dos lo DICEN en el log en vez de callarselo—, y falta
#      `flock`, que ademas sale antes del candado y por eso ni siquiera tiene
#      log publicable propio. Ojo con el porque: lo que falta ahi no son las
#      credenciales —esas vienen de $CONF—, son las FUNCIONES.
#    · una subida que FALLA no cambia el codigo de salida (ver `salir`), pero
#      una SENAL a media subida SI lo cambia: los `trap` de `respaldo.sh`
#      salen con 130/129/143. Esa ventana existia ya en el paso 3 y ahora
#      existe en TODAS las salidas, incluida la buena. Cerrarla exige tocar
#      `respaldo.sh`, que esta auditado: queda escrito, no arreglado.
#    · el `--dry-run` TAMBIEN manda su log, y es a proposito: es la corrida
#      obligatoria la primera vez en cada instancia, o sea justo la que alguien
#      quiere leer desde fuera para saber si quedo bien montada. No toca nada
#      igualmente: lo unico que sale es el relato de que no se hizo nada.
#    · el proceso de FUERA del candado —el que se encuentra otro update en
#      marcha y sale con 75— no escribe ni sube nada: el log publicable es de la
#      corrida que TIENE el candado, y ensuciarselo seria mezclar dos historias.
#      Esto ES cierto desde el 18/08 y antes no lo era: la variable que marca
#      "estoy dentro del candado" se EXPORTABA antes del `flock`, asi que el
#      proceso de fuera se quedaba con ella puesta y su linea de "ya hay otro
#      update en marcha" acababa dentro del archivo que la OTRA corrida sube
#      al bucket. Ahora se le pasa al hijo en la misma linea del `flock`.
#
# ── AVISO 6 · la instancia le CUENTA al padre, y nunca al reves (F6.4) ─────
#  El panel del padre (`apps/flota/estado.mjs`, F6.2) resuelve la visibilidad
#  PREGUNTANDO `GET /api/version` a cada instancia. Funciona mientras el owner
#  exponga esa ruta. El dia que la cierre —y esta en su derecho: es su servidor,
#  y en el modelo de instancias soberanas esa es la respuesta correcta— el padre
#  se queda ciego. Por eso al terminar cada corrida esta instancia manda un
#  `POST` a `$FLOTA_REPORTE_URL` diciendo en que version se quedo.
#
#  Lo que hace que esto no sea una puerta trasera:
#    · va de la INSTANCIA al PADRE. El padre no abre ni una conexion hacia aca
#      por causa de esto, y sin `FLOTA_REPORTE_URL` no se manda nada.
#    · el cuerpo es EXACTAMENTE el que ya devuelve `/api/version` con token
#      —{ ok, version, ultimaMigracion, base, canal, uptime }— mas `instancia`.
#      Ni una clave mas: el receptor rechaza el reporte ENTERO si sobra alguna,
#      asi que aqui no se puede "aprovechar el viaje" para mandar nada. Y no se
#      construye a mano: se REENVIA lo que contesto la ruta, o sea que el dia
#      que el contrato cambie, cambia en un solo sitio.
#    · el cuerpo sale de la propia instancia por `$SALUD_URL` —127.0.0.1—, que
#      es la misma URL con la que este script ya comprueba la salud.
#
#  CUANDO SE COMPONE, que no es un detalle: normalmente al final, desde
#  `salir()`. La excepcion es el apagado por licencia (codigo 8), que compone y
#  encola el reporte ANTES de parar el contenedor — porque el cuerpo se lo
#  pregunta a la aplicacion, y una aplicacion parada no contesta. Sin esa
#  excepcion, el unico estado que el panel existia para distinguir era
#  precisamente el unico que no llegaba nunca. Esta escrito con detalle junto
#  al `case` que lo hace.
#
#  Y lo que NO puede hacer, que es lo importante: **abortar el update**. Si el
#  padre esta caido, o el DNS no resuelve, o el token esta mal, la instancia
#  sigue actualizada y sirviendo. El reporte se guarda en
#  $DIR_ESTADO/flota-pendientes/ y se manda en la siguiente corrida, con la
#  misma disciplina que el resto: los pendientes se podan (los mas viejos se
#  tiran) para que un padre caido tres meses no llene el disco del owner, que
#  es el defecto D4 otra vez.
#
#  El `--dry-run` NO reporta. La cabecera promete que no toca nada, y un POST al
#  padre —que deja una fila en su panel— es tocar algo. El log si sale (AVISO 5)
#  porque es solo el relato de que no se hizo nada.
#
# ── AVISO 7 · cada instancia elige si toma la version nueva (ADR 0037) ─────
#  Hasta esta tarea "el canal manda": si la etiqueta se movio, se actualiza sin
#  preguntar. Desde aqui, el dueno puede pedir que su instancia espere su
#  aprobacion -- ver `actualizaciones_instancia`
#  (`db/migrations/20260921_actualizaciones_instancia.sql`) y
#  `apps/web/lib/server/actualizaciones-repo.ts`.
#
#  LA REGLA NO SE REPITE AQUI: vive en `decidirActualizacion()`
#  (`scripts/actualizaciones.mjs`, con sus propias pruebas) y se importa DENTRO
#  del guion node de la sonda de estado (`guion_estado()`, que vive justo antes
#  de "Identidad de la imagen" y NO junto a `guion_huella()`: ver el porque en
#  su propia cabecera) -- nunca en bash. Por eso el Dockerfile tiene que copiar
#  `scripts/actualizaciones.mjs` ademas de `scripts/migrar.mjs`: sin esa linea
#  en la lista blanca, la sonda no encuentra el modulo dentro del contenedor y
#  esto se cae con ENOENT en la primera corrida que jale la imagen nueva.
#
#  QUE LA TABLA NO EXISTA NO ES UN ERROR, ES UN DATO: una instancia con una
#  imagen anterior a esta migracion no la tiene, y ahi el comportamiento es EL
#  DE HOY -- actualizar sin preguntar, igual que hacia `schema_migrations`
#  ausente en la sonda de huella (AVISO 3). Sin esto, desplegar esta tarea
#  pararia a media flota en seco el dia que jalara la imagen nueva: la
#  instancia se quedaria esperando una aprobacion que nadie sabe que dar,
#  porque la pantalla que la pide tampoco existia hasta ahora.
#
#  `--comprobar` corre la MISMA logica de pull/digest/licencia que la corrida
#  de siempre; la unica diferencia es que corrida=comprobar hace que
#  `decidirActualizacion` NUNCA actualice en modo=automatica (ese corte es de
#  madrugada, no de un cron cada 15 min), y que al no haber nada que hacer se
#  sale con `EX_OK` en vez de seguir hacia el respaldo. La corrida sin bandera
#  usa corrida=programada, que es la que SI obedece modo=automatica.
# ============================================================================
set -Eeuo pipefail

# ─── Rutas. Se pueden mover SOLO para ensayar fuera de una instancia ───────
CONF="${SPACE_OS_CONF:-/etc/space-os/instancia.env}"
DIR_ESTADO="${SPACE_OS_DIR_ESTADO:-/var/lib/space-os}"
DIR_LOG="${SPACE_OS_DIR_LOG:-/var/log/space-os}"
CANDADO="${SPACE_OS_CANDADO:-/var/lock/space-os-update.lock}"
LOG="$DIR_LOG/update.log"
# El log que SALE del droplet, que NO es `$LOG`: ver AVISO 5. Se puede mover
# como las demas rutas, solo para ensayar fuera de una instancia.
LOG_PUBLICABLE="${SPACE_OS_LOG_PUBLICABLE:-$DIR_LOG/update-publicable.log}"
# El bucket de los LOGS no es el de los respaldos: 90 dias contra 30. Se
# declara aqui, y no con el resto de la configuracion, porque `salir()` puede
# dispararse antes de leer $CONF; si $CONF lo define, gana el suyo — se
# sourcea despues de esta linea.
LOGS_BUCKET="${LOGS_BUCKET:-space-os-logs}"

# ─── Codigos de salida, con nombre ─────────────────────────────────────────
EX_OK=0
EX_CONFIG=1
EX_MIGRACION=2
EX_HISTORIA=3
EX_VUELTA_OK=4
EX_VUELTA_FALLO=5
# La vuelta atras dejo la instancia sirviendo la version anterior, pero la base
# NO volvio a estar como estaba —o no se pudo comprobar que volviera—. No es un
# 4: un 4 dice "todo en su sitio". Tampoco es un 5: hay servicio.
EX_BASE_DISTINTA=6
# El precio de restaurar sobre un esquema limpio: el `drop` se hizo y la
# restauracion fallo. La base no esta "a medias": esta VACIA, y levantar la
# version anterior no sirve de nada hasta restaurarla a mano.
EX_BASE_VACIA=7
EX_LICENCIA=8    # la licencia vencio: esta instancia esta APAGADA a proposito
# NO se apaga: falta o no sirve NUESTRA herramienta para comprobar la firma
# (openssl ausente, o sin soporte para `-rawin` con Ed25519). Fallar cerrado
# aqui no anadiria ninguna disuasion -- el cliente tiene root y puede
# desactivar la comprobacion desde su propio instancia.env con la misma
# facilidad con la que rompe openssl -- y si anadiria caidas a quien no esta
# atacando nada. La instancia sigue sirviendo; este codigo es solo para que
# el panel de flota (tarea 6) distinga "no se pudo comprobar" de "sin cambios".
EX_LICENCIA_NO_COMPROBABLE=9
EX_OCUPADO=75

DRY_RUN=0
# `--simular-fallo-pull` existe para ENSAYAR la politica de reintentos en una
# instancia de verdad sin tener que cortarle la red al droplet. Falla el pull y
# nada mas: no llama a docker, asi que tampoco depende del registry.
SIMULAR_FALLO_PULL=0
# ADR 0037: separa "mirar" (el cron de cada 15 min) de "actualizar" (el de
# siempre, a las 4:17). Ver AVISO 7 y el bloque «2b», mas abajo.
COMPROBAR=0
# ADR 0054: recrear el contenedor para que lea un app.env editado. Ver el
# bloque «--recrear», junto a `ID_ACTUAL`.
RECREAR=0
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    --simular-fallo-pull) SIMULAR_FALLO_PULL=1 ;;
    --comprobar) COMPROBAR=1 ;;
    --recrear) RECREAR=1 ;;
    # Hasta la linea 160: uso, codigos de salida, la ventana de corte, las
    # claves de instancia.env y la politica de reintentos. Los AVISOS 1-7 no
    # salen en el --help a proposito: son para quien va a TOCAR el script, no
    # para quien lo corre. El corte se movio de 96 a 103 al entrar las claves
    # de Spaces (F3.7), a 109 con LOGS_BUCKET (F3.9), a 113 el 19/08 al
    # documentar como se lee DATABASE_URL, a 121 con D1 y a 131 el 20/08 al
    # listar por fin los codigos 6 y 7: un rango fijo caduca en cuanto la
    # cabecera crece, y cada vez se ha descubierto tarde. Se remide leyendo,
    # no restando — y desde el 19/08 lo comprueba E73 por los dos extremos.
    #
    # Y volvio a caducar sin que nadie lo viera: el 26/08 el corte seguia en
    # 131 y la politica de reintentos ya empezaba en 128, asi que el --help se
    # comia las tres ultimas lineas —justo el "se puede contar desde fuera con
    # grep -c reintento", que es lo que E73 exige que salga—. O sea que E73
    # estaba EN ROJO antes de tocar nada aqui. Al entrar FLOTA_REPORTE_URL
    # (F6.4, +7 lineas) se remidio leyendo: 145 es la ultima de la politica,
    # 147 abre "── Cron", y 146 —la linea en blanco de enmedio— es el corte.
    #
    # Y volvio a caducar OTRA VEZ, por el mismo motivo: la tarea 5 (ADR 0037)
    # anadio 13 lineas de "Uso:" documentando `--comprobar` y una de exit-code
    # 0, TODAS antes del corte viejo de 146. Remedido leyendo (no restando):
    # `grep -n 'grep -c reintento\|── Cron'` dice que la politica de
    # reintentos termina en 159 y "── Cron" abre en 161, asi que 160 —la linea
    # en blanco de enmedio, otra vez— es el corte nuevo.
    #
    # Y CADUCO UNA CUARTA VEZ, en la ronda 2 de la misma tarea, por anadir DOS
    # lineas a la fila del codigo 1 (la imagen sin RepoDigest). Y una QUINTA
    # en la ronda 3, por seis lineas mas en esa MISMA fila. Van cinco, todas
    # por lo mismo, y la leccion no cambia: este numero NO se ajusta restando
    # ni sumando de cabeza, se REMIDE leyendo. Hoy: la politica de reintentos
    # termina en 167, "── Cron" abre en 169, y el corte es 168 —la linea en
    # blanco de enmedio, como las cinco veces anteriores—.
    #
    # Y una SEXTA el 2026-12-04 (ADR 0054), por las siete lineas de
    # `--recrear` en el Uso. Remedido con el mismo grep: reintentos termina en
    # 174, "── Cron" abre en 176, y el corte es 175.
    -h|--help) sed -n '2,175p' "$0"; exit 0 ;;
    *) echo "update: argumento desconocido: $arg (usa --dry-run, --comprobar, --recrear, --simular-fallo-pull o --help)" >&2; exit "$EX_CONFIG" ;;
  esac
done
# Un cron cada 15 minutos que recreara el contenedor seria un corte de servicio
# cada 15 minutos. Se rechaza en vez de elegir una de las dos.
if [ "$RECREAR" = 1 ] && [ "$COMPROBAR" = 1 ]; then
  echo "update: --recrear y --comprobar no van juntas. --recrear se corre a mano, tras editar app.env." >&2
  exit "$EX_CONFIG"
fi

# ADR 0037 · que corrida es esta, en la palabra exacta que espera
# `decidirActualizacion({ corrida })` (`scripts/actualizaciones.mjs`).
# 'comprobar' es el cron nuevo, cada 15 min (mira y anota; aplica SOLO si hay
# una aprobacion que cuadre); 'programada' es el de siempre, a las 4:17
# (aplica en modo=automatica, o si hay una aprobacion que el cron frecuente no
# llego a aplicar). Se fija AQUI, y no en el bloque 2b donde se usa, porque el
# corte de "sin cambios" -que esta bastante mas arriba que 2b- tambien anota y
# tambien la necesita.
CORRIDA=programada
if [ "$COMPROBAR" = 1 ]; then CORRIDA=comprobar; fi

mkdir -p "$DIR_LOG" "$DIR_ESTADO"

# ─── Bitacora ──────────────────────────────────────────────────────────────
# Se escribe a la consola Y al log en la misma llamada, en vez de redirigir
# todo con `exec > >(tee …)`: con la sustitucion de proceso las ultimas lineas
# se pierden a veces al salir, y este log es lo unico que queda de un update
# que corrio a las 4 de la manana.
registrar() {
  local linea
  linea="$(date '+%Y-%m-%d %H:%M:%S%z')  $*"
  printf '%s\n' "$linea"
  printf '%s\n' "$linea" >>"$LOG"
  # Y al publicable, que es el que viaja al bucket. Solo dentro del candado: el
  # proceso de fuera no tiene que escribir en el log de la corrida que lo tiene.
  if [ "${SPACE_OS_UPDATE_EN_CANDADO:-}" = "1" ]; then printf '%s\n' "$linea" >>"$LOG_PUBLICABLE"; fi
}
# Para la salida de un comando: a la consola y al log LOCAL, nunca al publicable.
# Por aqui entra TODO lo que no puede salir del droplet —la salida cruda del
# runner, de `pg_dump`, de `pg_restore` y de `docker logs`—, y esa es justamente
# la linea que separa los dos archivos. Ver AVISO 5.
eco() { tee -a "$LOG"; }

# ─── El log que sale del droplet (F3.9) ────────────────────────────────────
# Sube SOLO `$LOG_PUBLICABLE`, nunca `$LOG`: ver AVISO 5. Reutiliza el cliente y
# la disciplina de credenciales de `respaldo.sh` (F3.7) en vez de repetirlas —la
# llave no viaja en `argv` ni aqui—, y por eso comprueba antes que ese archivo ya
# se haya sourceado. Ojo con el porque, que estuvo mal escrito: lo que falta si
# el update murio pronto NO son las credenciales —esas vienen de $CONF y ya
# estarian cargadas—, son las FUNCIONES. Por eso `respaldo.sh` se sourcea justo
# despues de $CONF, y por eso este caso ahora se DICE en vez de devolver 0 en
# silencio: un limite que no se lee se descubre tarde.
LOG_SUBIDO=0
subir_log_remoto() {
  local codigo="${1:-0}" instancia destino cliente resultado=0
  # Fuera del candado no hay log de esta corrida que subir.
  [ "${SPACE_OS_UPDATE_EN_CANDADO:-}" = "1" ] || return 0
  # Una sola subida por corrida, aunque `salir` se llamara dos veces.
  [ "$LOG_SUBIDO" = 0 ] || return 0
  LOG_SUBIDO=1
  # El codigo de salida es media respuesta del diagnostico: sin el, el log cuenta
  # que paso pero no con que se quedo el cron. La tarea lo pide expresamente.
  printf '%s  salida: %s\n' "$(date '+%Y-%m-%d %H:%M:%S%z')" "$codigo" >>"$LOG_PUBLICABLE"
  if ! declare -F respaldo_subir_s3cmd >/dev/null 2>&1; then
    # `${RESPALDO_SH:-…}` y no `$RESPALDO_SH` a secas: si el update murio antes
    # de leer $CONF esa variable todavia no existe, y bajo `set -u` este aviso
    # mataria al script en vez de dejarlo salir con su codigo.
    registrar "   log remoto: no hay con que subirlo. El cliente de S3 sale de ${RESPALDO_SH:-respaldo.sh}, que se sourcea justo despues de leer $CONF; si el update se paro antes de eso —o si ese archivo falta— el registro de esta corrida se queda en $LOG_PUBLICABLE y diagnosticarla exige entrar al servidor del owner."
    return 0
  fi
  if [ -z "${SPACES_KEY:-}" ] || [ -z "${SPACES_SECRET:-}" ] || [ -z "$LOGS_BUCKET" ]; then
    registrar "   log remoto NO CONFIGURADO: faltan SPACES_KEY/SPACES_SECRET (o LOGS_BUCKET). El registro de esta corrida se queda en $LOG_PUBLICABLE, o sea que diagnosticarla exige entrar al servidor del owner."
    return 0
  fi
  # Mismo criterio que el respaldo: sin prefijo no se sube, porque la RAIZ del
  # bucket es donde viven los logs de las demas instancias.
  instancia="$(respaldo_instancia)"
  if [ -z "$instancia" ]; then
    registrar "   log remoto: no hay INSTANCIA en la configuracion y el hostname salio vacio, asi que no se sabe a que prefijo del bucket subir. No se sube a la raiz."
    return 1
  fi
  destino="$(printf 's3://%s/%s/%s.log' "$LOGS_BUCKET" "$instancia" "$(date '+%Y-%m-%d-%H%M')")"
  cliente="$(respaldo_cliente)" || {
    registrar "   log remoto: no hay cliente de S3 en el PATH (ni \`s3cmd\` ni \`aws\`). Instala uno: \`apt-get install -y s3cmd\`."
    return 1
  }
  registrar "   log remoto -> $destino (por $cliente)"
  case "$cliente" in
    s3cmd) respaldo_subir_s3cmd "$LOG_PUBLICABLE" "$destino" || resultado=$? ;;
    aws)   respaldo_subir_aws   "$LOG_PUBLICABLE" "$destino" || resultado=$? ;;
  esac
  if [ "$resultado" -eq 0 ]; then
    registrar "   log remoto OK: $destino"
  else
    registrar "LOG REMOTO FALLIDO — el registro de esta corrida se quedo SOLO en este droplet ($LOG_PUBLICABLE). Para diagnosticar esta actualizacion hay que entrar al servidor, que es justo lo que este modelo evita. El motivo esta en la linea de arriba."
  fi
  return "$resultado"
}

# ─── El reporte al padre (F6.4) ────────────────────────────────────────────
# Ver AVISO 6. Lo que gobierna todo lo de abajo, en una linea: esto NUNCA puede
# cambiar como termina el update. Si el padre no esta, la instancia sigue
# actualizada y sirviendo, y el reporte espera en el disco a la corrida de
# manana.
FLOTA_REPORTADO=0
# Con QUE CODIGO DE SALIDA se despide esta corrida. Lo fija `salir` justo antes
# de reportar, y `flota_cuerpo` lo mete en el cuerpo como `codigo`.
#
# ¿Por que el codigo de salida y no un «paso» con nombre? Porque estos codigos
# ya existen, ya estan documentados arriba, y distinguen cosas que un nombre de
# paso aplanaria: un 2 es «las migraciones fallaron y LA BASE PUDO CAMBIAR» y un
# 3 es «no se aplico nada». Esa diferencia es la que decide si alguien tiene que
# entrar al droplet esta noche — y es exactamente la que la cabecera de este
# script prohibe aplanar.
#
# Y viaja como UN NUMERO, no como texto: un mensaje de error puede arrastrar un
# fragmento de log con datos de un cliente hasta el disco del padre, y de ahi ya
# no lo quita nadie. Un byte no tiene donde esconder eso. Las palabras las
# escribe el panel.
FLOTA_CODIGO=""
# Cuantos reportes sin entregar se guardan como mucho. Un padre caido tres meses
# son noventa archivos de 200 bytes —nada— pero la poda esta igual: el disco del
# owner ya se lleno una vez con los dumps que nadie podaba (defecto D4), y la
# leccion fue que todo lo que este script escribe periodicamente se poda desde el
# primer dia, no cuando duele.
FLOTA_PENDIENTES_MAX="${FLOTA_PENDIENTES_MAX:-20}"

# El token sale de $ENV_APP, que es donde vive (`infra/env/app.env.example`): es
# el MISMO con el que el panel pregunta, y repetirlo en $CONF serian dos sitios
# donde rotarlo y uno donde olvidarse. Se le quitan comillas y el retorno de
# carro: un `.env` editado en Windows trae `\r` pegado al valor y una cabecera
# con `\r` dentro la rechaza cualquier servidor decente.
flota_token() {
  if [ -n "${FLOTA_TOKEN:-}" ]; then printf '%s' "$FLOTA_TOKEN"; return 0; fi
  [ -f "${ENV_APP:-}" ] || return 0
  grep -m1 '^FLOTA_TOKEN=' "$ENV_APP" 2>/dev/null | cut -d= -f2- | tr -d '\r"'"'" || true
}

# El nombre de esta instancia, y solo si es un nombre que el receptor va a
# aceptar. `respaldo_instancia` puede caer al `hostname`, que trae puntos o
# mayusculas; con eso el padre rechazaria el reporte y nadie sabria por que. Se
# comprueba aqui, donde se puede DECIR.
flota_instancia() {
  local nombre=""
  if declare -F respaldo_instancia >/dev/null 2>&1; then
    nombre="$(respaldo_instancia 2>/dev/null || true)"
  fi
  [ -n "$nombre" ] || nombre="${INSTANCIA:-}"
  case "$nombre" in
    ''|*[!a-z0-9-]*) return 1 ;;
  esac
  printf '%s' "$nombre"
}

# El cuerpo del reporte: el de `/api/version` con token, mas `instancia`.
# Imprime vacio si no se puede componer, y eso NO es un error de nada.
flota_cuerpo() {
  local token instancia respuesta
  token="$(flota_token)"
  [ -n "$token" ] || return 0
  [ -n "${SALUD_URL:-}" ] || return 0
  instancia="$(flota_instancia)" || return 0

  # El token NO viaja en `argv`: `-K -` le da a curl su configuracion por la
  # entrada estandar, que no sale en un `ps` como si saldria un `-H`. Misma
  # disciplina que `respaldo.sh` con las llaves de Spaces (y sin el archivo
  # temporal que aquella tiene que limpiar con cuatro `trap`).
  respuesta="$(printf 'header = "x-flota-token: %s"\n' "$token" \
    | curl -s -K - --max-time 5 "$SALUD_URL" 2>/dev/null)" || true

  # Sin `version` dentro no es el cuerpo con token: o el token no cuadra, o la
  # base esta caida y la ruta contesto 503 con `{ ok:false }`. No se compone un
  # reporte a medias — el contrato es exacto y el receptor lo rechaza entero.
  case "$respuesta" in
    '{'*'"version"'*) ;;
    *) return 0 ;;
  esac

  # `instancia` se inyecta detras de la llave de apertura. No se usa `jq`: no
  # esta garantizado en el droplet —el aprovisionamiento no lo instala— y meter
  # una dependencia nueva en la ruta critica del update por UNA clave es mal
  # cambio. Lo que se pega no es texto libre: `flota_instancia` ya lo limito a
  # minusculas, digitos y guiones, y el receptor lo vuelve a validar antes de
  # usarlo como nombre de archivo.
  #
  # `codigo` entra por el mismo sitio y con el mismo cuidado, pero SOLO si
  # `salir` ya lo fijo. Si esta vacio no se manda la clave: el receptor la trata
  # como opcional a proposito —un `update.sh` viejo no la manda y tiene que
  # seguir reportando— y un `"codigo":` sin valor tumbaria el cuerpo entero.
  # `%d` es lo que garantiza que ahi va un numero y no lo que hubiera en la
  # variable.
  if [ -n "${FLOTA_CODIGO:-}" ]; then
    printf '{"instancia":"%s","codigo":%d,%s' "$instancia" "$FLOTA_CODIGO" "${respuesta#\{}"
  else
    printf '{"instancia":"%s",%s' "$instancia" "${respuesta#\{}"
  fi
}

# Manda UN archivo. 0 si el padre lo acepto.
flota_postear() {
  local archivo="$1" token codigo_http
  token="$(flota_token)"
  [ -n "$token" ] || return 1
  codigo_http="$(printf 'header = "x-flota-token: %s"\nheader = "content-type: application/json"\n' "$token" \
    | curl -s -K - -o /dev/null -w '%{http_code}' --max-time 10 \
        -X POST --data-binary "@$archivo" "$FLOTA_REPORTE_URL" 2>/dev/null)" || true
  # Mismo cuidado que en `salud()`: `-w` ya imprime un codigo pase lo que pase,
  # y lo que no sea un numero limpio se trata como "no hubo respuesta".
  case "$codigo_http" in ''|*[!0-9]*) codigo_http=000 ;; esac
  [ "$codigo_http" = "200" ]
}

reportar_a_flota() {
  local pendientes archivo cuerpo lista=() entregados=0 fallo=0 sobran

  [ -n "${FLOTA_REPORTE_URL:-}" ] || return 0
  # El `--dry-run` promete no tocar nada, y un POST deja una fila en el panel
  # del padre. El log si sale, porque es solo el relato de que no se hizo nada.
  [ "${DRY_RUN:-0}" = 0 ] || return 0
  # Una sola vez por corrida, aunque `salir` se llamara dos veces.
  [ "$FLOTA_REPORTADO" = 0 ] || return 0
  FLOTA_REPORTADO=1

  pendientes="${DIR_ESTADO:-/var/lib/space-os}/flota-pendientes"
  mkdir -p "$pendientes" 2>/dev/null || true

  # 1 · El de esta corrida se escribe ANTES de intentar mandarlo. Si el POST
  #     falla —o si este proceso muere en mitad del POST— ya esta en disco y
  #     sale manana. Componerlo y mandarlo sin pasar por el disco perderia
  #     justo el reporte de la noche en que el padre estuvo caido.
  cuerpo="$(flota_cuerpo)"
  if [ -n "$cuerpo" ]; then
    printf '%s\n' "$cuerpo" >"$pendientes/$(date '+%Y%m%d-%H%M%S')-$$.json" 2>/dev/null || true
  else
    registrar "   reporte de flota: no se pudo componer (sin FLOTA_TOKEN en $ENV_APP, sin INSTANCIA, o $SALUD_URL no contesto el cuerpo con token). No se manda nada y no pasa nada mas."
  fi

  # 2 · La poda, antes de mandar: si hay atasco, se tiran los MAS VIEJOS. El
  #     nombre empieza por la fecha, asi que el orden del glob ya es el
  #     cronologico.
  lista=("$pendientes"/*.json)
  [ -e "${lista[0]:-}" ] || return 0
  sobran=$(( ${#lista[@]} - FLOTA_PENDIENTES_MAX ))
  if [ "$sobran" -gt 0 ]; then
    registrar "   reporte de flota: hay ${#lista[@]} sin entregar; se tiran los $sobran mas viejos (limite $FLOTA_PENDIENTES_MAX)."
    for archivo in "${lista[@]:0:$sobran}"; do rm -f "$archivo" 2>/dev/null || true; done
    lista=("${lista[@]:$sobran}")
  fi

  # 3 · Se manda del mas viejo al mas nuevo. Al primer fallo se PARA: si el
  #     padre no esta, insistir veinte veces con --max-time 10 son doscientos
  #     segundos colgando de una corrida del cron para nada.
  for archivo in "${lista[@]}"; do
    if flota_postear "$archivo"; then
      rm -f "$archivo" 2>/dev/null || true
      entregados=$(( entregados + 1 ))
    else
      fallo=1
      break
    fi
  done

  if [ "$fallo" = 1 ]; then
    registrar "   reporte de flota NO ENTREGADO: el padre no acepto el reporte en $FLOTA_REPORTE_URL (entregados $entregados; quedan pendientes en $pendientes y salen en la siguiente corrida). El update NO se ve afectado: esta instancia esta como diga la linea final."
  elif [ "$entregados" -gt 0 ]; then
    registrar "   reporte de flota OK: $entregados entregado(s) a $FLOTA_REPORTE_URL"
  fi
  return 0
}

salir() {
  local codigo="$1"
  shift || true
  if [ "$#" -gt 0 ]; then registrar "$@"; fi
  # Con que codigo se despide esta corrida, para que viaje dentro del reporte.
  # Se fija AQUI y no en cada punto de fallo a proposito: `salir` es la unica
  # puerta de salida del script una vez tomado el candado, asi que un modo de
  # fallo nuevo arrastra su codigo solo, sin que nadie tenga que acordarse.
  FLOTA_CODIGO="$codigo"
  # El reporte va ANTES de subir el log, para que sus lineas viajen dentro del
  # log de esta corrida. Y con `|| true` por lo mismo que la subida: el padre
  # no decide con que codigo se despide el update de una instancia.
  reportar_a_flota || true
  # El log sale del droplet SALGA BIEN O MAL, y `salir` es la unica puerta una
  # vez tomado el candado. El `|| true` no es descuido: una subida que falla no
  # puede cambiar el codigo con el que este script se despide, que es lo que el
  # cron mira y lo que distingue "la base pudo cambiar" de "no se toco nada".
  subir_log_remoto "$codigo" || true
  exit "$codigo"
}

# ─── El candado, antes que nada ────────────────────────────────────────────
# `flock -n` no espera: si hay otro update dentro, este se va. `-E 75` le da a
# ese caso un codigo propio para no confundirlo con un fallo del update.
if [ "${SPACE_OS_UPDATE_EN_CANDADO:-}" != "1" ]; then
  if ! command -v flock >/dev/null 2>&1; then
    salir "$EX_CONFIG" "ERROR update: falta \`flock\` (paquete util-linux). Sin candado no se corre: dos updates a la vez pueden migrar la misma base en paralelo."
  fi
  codigo_candado=0
  # La marca va en la MISMA linea del `flock`, no en un `export` de antes.
  # Con el `export`, este proceso —el de FUERA— se quedaba tambien con la
  # variable a 1, y entonces su `registrar` de aqui abajo cumplia el guard de
  # la bitacora y escribia en `$LOG_PUBLICABLE`… que es el de la corrida que SI
  # tiene el candado. Esa linea viajaba al bucket dentro del objeto de la otra
  # corrida: dos historias mezcladas, que es justo lo que este diseno evita.
  # Un prefijo de asignacion solo entra en el entorno del comando que lanza
  # —`flock` es un binario, no una funcion— y el hijo lo hereda igual. E59.
  SPACE_OS_UPDATE_EN_CANDADO=1 flock -n -E "$EX_OCUPADO" "$CANDADO" "$0" "$@" || codigo_candado=$?
  if [ "$codigo_candado" -eq "$EX_OCUPADO" ]; then
    registrar "update: ya hay otro update en marcha (candado $CANDADO). Este no hace nada."
  fi
  exit "$codigo_candado"
fi

# ─── El log de ESTA corrida, en limpio ─────────────────────────────────────
# `$LOG` se acumula desde que la instancia nacio; el publicable es solo esta
# corrida, y por eso se vacia AQUI —ya dentro del candado, para no vaciarle el
# suyo a un update que este a media faena—. Subir el acumulado seria mandar al
# bucket, cada noche, todo lo que la instancia ha registrado desde siempre.
: >"$LOG_PUBLICABLE"

# ─── Configuracion ─────────────────────────────────────────────────────────
if [ ! -f "$CONF" ]; then
  salir "$EX_CONFIG" "ERROR update: no existe $CONF. Lo escribe el aprovisionamiento; sin el no se sabe ni que canal sigue esta instancia."
fi
permisos="$(stat -c '%a' "$CONF" 2>/dev/null || echo '?')"
case "$permisos" in
  600|400|700|?) ;;
  *) registrar "AVISO update: $CONF tiene permisos $permisos y lleva credenciales dentro. Deberia ser 600 y de root." ;;
esac
# shellcheck disable=SC1090
. "$CONF"

# `respaldo.sh` se SOURCEA: trae la subida a Spaces y la poda local (AVISO 4),
# y tambien el cliente con el que `salir()` manda el log al bucket (AVISO 5).
# Se resuelve al lado de este archivo —en una instancia los dos viven en
# /opt/space-os— y la variable de entorno existe para poder ensayarlo fuera.
# Si falta, se para AQUI: antes del pull, antes del respaldo y antes de la base.
#
# Y va JUSTO DESPUES de $CONF, ni antes ni mas abajo, por dos razones medidas:
#   · antes no puede ir: `respaldo.sh` deriva SPACES_ENDPOINT de SPACES_REGION
#     EN EL MOMENTO de sourcearse, asi que una instancia con SPACES_REGION=sfo3
#     en su configuracion acabaria hablando con el endpoint de nyc3.
#   · mas abajo tampoco: sourcearlo al final del bloque de comprobaciones
#     dejaba DOCE `salir "$EX_CONFIG"` por encima suyo sin nada con que subir
#     —`subir_log_remoto` se rendia en su `declare -F`, y ademas en silencio—, y
#     esos doce son precisamente los fallos de una instancia mal aprovisionada:
#     la clase que uno mas quiere diagnosticar sin entrar al servidor del owner.
#     Desde aqui suben NUEVE de esos doce. Los tres que siguen sin poder son los
#     que no tienen con que: falta el propio $CONF, falta este mismo archivo y
#     falta `flock`. Los DOS primeros lo DICEN, con esas palabras ("log remoto:
#     no hay con que subirlo…"), porque ya corren dentro del candado y `salir`
#     llama a `subir_log_remoto`. El de `flock` NO lo dice y no puede: sale
#     ANTES de tomar el candado, y ahi `subir_log_remoto` se rinde en su primer
#     guard —sin `SPACE_OS_UPDATE_EN_CANDADO` no hay log de esta corrida— sin
#     registrar nada; en el log solo queda "ERROR update: falta flock…" (medido
#     el 20/08). Ese caso ni siquiera tiene log publicable propio. "Salga bien o
#     mal" no admitia doce excepciones; tres que son imposibles por definicion,
#     y escritas tal como son, si. E60.
RESPALDO_SH="${SPACE_OS_RESPALDO_SH:-$(dirname "$0")/respaldo.sh}"
[ -f "$RESPALDO_SH" ] || salir "$EX_CONFIG" "ERROR update: falta $RESPALDO_SH. Es donde viven la subida del respaldo a Spaces y la poda del disco; sin el, la instancia se actualizaria sin respaldo fuera del droplet y llenando el disco. Nada se toco."
# shellcheck disable=SC1090
. "$RESPALDO_SH"

CANAL="${CANAL:-}"
REGISTRY="${REGISTRY:-}"
# La credencial de SOLO LECTURA con la que esta instancia baja su imagen. Sin
# ella, un `docker pull` contra un registro privado falla con "authentication
# required" -- y hasta el 2026-09-01 no existia en ninguna parte: ni aqui, ni en
# la plantilla, ni un `docker login` en este archivo. Ninguna instancia de
# cliente habria podido actualizarse nunca.
REGISTRY_TOKEN="${REGISTRY_TOKEN:-}"
IMAGEN_NOMBRE="${IMAGEN_NOMBRE:-space-os}"
CONTENEDOR="${CONTENEDOR:-space-os}"
ENV_APP="${ENV_APP:-/etc/space-os/app.env}"
DOCKER_OPCIONES_APP="${DOCKER_OPCIONES_APP:---publish 127.0.0.1:3000:3000}"
RED_MIGRACION="${RED_MIGRACION:-host}"
# La ruta de salud vive en UNA variable para que F6.1 la cambie en una linea.
# Hoy apunta a `metodos` y no a `/api/version` porque `/api/version` todavia no
# existe. `metodos` es publica, sin sesion y sin datos de negocio
# (`apps/web/app/api/auth/metodos/route.ts`).
SALUD_URL="${SALUD_URL:-http://127.0.0.1:3000/spaces-dooh/api/version/}"
SALUD_INTENTOS="${SALUD_INTENTOS:-10}"
SALUD_ESPERA="${SALUD_ESPERA:-3}"
# Una espera por reintento del pull, y el numero de reintentos sale de cuantas
# haya: "1 5 30" son tres reintentos. Vacio = ninguno, y desde el 20/08 eso es
# verdad: con `${PULL_ESPERAS:-…}` no lo era, porque los dos puntos sustituyen
# tambien cuando la variable esta DEFINIDA Y VACIA. O sea que quien escribia
# `PULL_ESPERAS=""` en instancia.env para desactivar los reintentos se quedaba
# con los tres de siempre y sin ninguna forma de enterarse — solo un ESPACIO
# los apagaba, y eso no estaba escrito en ningun sitio. Sin los dos puntos:
# ausente = los tres por omision, vacio = ninguno. E88.
PULL_ESPERAS="${PULL_ESPERAS-1 5 30}"
RUNNER_MIGRACIONES="${RUNNER_MIGRACIONES:-/opt/space-os/migrar.mjs}"
PG_DUMP="${PG_DUMP:-pg_dump}"
PG_RESTORE="${PG_RESTORE:-pg_restore}"
# `psql` SOLO lo usa la vuelta atras, para dejar el esquema limpio antes de
# restaurar (§7a). No se comprueba aqui arriba a proposito: exigirlo al empezar
# pararia updates que hoy funcionan en instancias que quiza no lo tengan
# instalado, y el unico momento en que hace falta es el que ya va mal.
PSQL="${PSQL:-psql}"
DIR_RESPALDOS="${DIR_RESPALDOS:-$DIR_ESTADO/respaldos}"

# ─── La licencia (ADR 0032) ────────────────────────────────────────────────
#  Un hijo de «droplet propio» corre en la maquina del cliente, que es suya y
#  donde el tiene root. La licencia es lo que dice hasta cuando puede correr
#  nuestro sistema.
#
#  ─── Por que la comprobacion esta AQUI y no dentro de la aplicacion ───────
#  Porque el cliente puede reescribir todo el JavaScript que quiera: si quien
#  decide fuera la aplicacion, decidiria el. Aqui, fuera del contenedor, lo que
#  tendria que reescribir es este guion -- y entonces deja de reportar bien al
#  padre, y el silencio ya es un estado en el panel de flota. No podemos
#  impedirlo; podemos hacer que no se pueda esconder.
#
#  ─── Y por que vale 0 por omision ─────────────────────────────────────────
#  Los hijos que damos de alta nosotros NO llevan licencia: la maquina es
#  nuestra y apagarla es trivial. Sin esta variable no se ejecuta ni una linea
#  de lo de abajo, y este guion se comporta exactamente como el de siempre. Lo
#  comprueba E115.
LICENCIA_REQUERIDA="${LICENCIA_REQUERIDA:-0}"
# Solo 0 y 1 significan algo. Hasta la tarea 4 un valor raro (`true`, `01`, un
# dedazo) se trataba como ENCENDIDO y se registraba: aqui todavia no habia
# ningun apagado, asi que "se comprueba de mas" no le costaba nada a nadie.
# Con el apagado ya construido eso cambio: un dedazo en la configuracion
# detendria el contenedor de una instancia administrada, y eso no se puede
# adivinar. Ahora aborta por configuracion, la misma convencion que ya usa el
# guion para lo que no entiende, y no toca nada.
case "$LICENCIA_REQUERIDA" in
  0|'') LICENCIA_REQUERIDA=0 ;;
  1)    LICENCIA_REQUERIDA=1 ;;
  *) salir "$EX_CONFIG" "ERROR update: LICENCIA_REQUERIDA=\"$LICENCIA_REQUERIDA\" no es 0 ni 1. No se adivina: un valor que este guion no entiende no puede decidir si se apaga una instancia. Nada se toco." ;;
esac
LICENCIA_DIR="${LICENCIA_DIR:-/etc/space-os/licencia}"
LICENCIA_PUB="${LICENCIA_PUB:-/opt/space-os/space-os.pub}"
# El binario en una variable, no quemado, para que el arnes pueda apuntar a
# uno que no existe y ejercitar de verdad la rama "openssl ausente": `$BIN`
# se antepone al PATH sin reemplazarlo, asi que `command -v openssl` a secas
# siempre encontraria el openssl real de la maquina, sin importar que doble
# se monte (ronda 3, barato 1).
OPENSSL_BIN="${OPENSSL_BIN:-openssl}"
# Las tres rutas del apagado (tarea 5). Un enlace simbolico entre `NORMAL` y
# `SIN_LICENCIA` es lo que decide que sitio sirve nginx; `ACTIVO` es ese
# enlace.
#
# `provision-instancia.sh:284-287` NO usa `space-os.conf`: escribe
# `sites-available/$DOMINIO` y lo enlaza en `sites-enabled/$DOMINIO`, los dos
# SIN extension y nombrados por el dominio real. Con las rutas fijas de la
# primera version de esta tarea, el apagado habria escrito un enlace que
# ninguna instancia real usa, y la degradacion habria sido un 502 desnudo sin
# pagina -- el mismo fallo que esta tarea existe para evitar. `NORMAL` y
# `ACTIVO` reproducen ese patron; `SIN_LICENCIA` es un archivo nuevo que
# instala la tarea 8, junto al del dominio y no dentro de `sites-enabled`
# (solo uno de los dos esta enlazado a la vez).
NGINX_SITIO_ACTIVO="${NGINX_SITIO_ACTIVO:-/etc/nginx/sites-enabled/${DOMINIO:-space-os.conf}}"
NGINX_SITIO_NORMAL="${NGINX_SITIO_NORMAL:-/etc/nginx/sites-available/${DOMINIO:-space-os.conf}}"
NGINX_SITIO_SIN_LICENCIA="${NGINX_SITIO_SIN_LICENCIA:-/etc/nginx/sites-available/${DOMINIO:-space-os}-sin-licencia.conf}"
LICENCIA_ESTADO='no-aplica'

# Lee un campo de texto del JSON. Se llama SOLO despues de que la firma valide:
# decidir con un JSON sin firmar seria confiar en un archivo que cualquiera
# puede escribir. Y es un analizador pobre a proposito -- no hay `jq` en el
# droplet, el archivo lo escribimos nosotros y su forma es fija.
licencia_texto() {
  grep -o "\"$1\"[[:space:]]*:[[:space:]]*\"[^\"]*\"" "$LICENCIA_DIR/licencia.json" 2>/dev/null \
    | head -n1 | sed 's/.*:[[:space:]]*"//; s/"$//'
}

licencia_numero() {
  grep -o "\"$1\"[[:space:]]*:[[:space:]]*[0-9][0-9]*" "$LICENCIA_DIR/licencia.json" 2>/dev/null \
    | head -n1 | sed 's/.*:[[:space:]]*//'
}

# 0 si la firma valida Y la licencia es de ESTA instancia y ESTE dominio.
licencia_valida() {
  [ -f "$LICENCIA_DIR/licencia.json" ] || { registrar "   licencia: no hay licencia.json en $LICENCIA_DIR"; return 1; }
  [ -f "$LICENCIA_DIR/licencia.firma" ] || { registrar "   licencia: no hay licencia.firma en $LICENCIA_DIR"; return 1; }
  [ -f "$LICENCIA_PUB" ] || { registrar "   licencia: no hay llave publica en $LICENCIA_PUB"; return 1; }

  if ! "$OPENSSL_BIN" pkeyutl -verify -pubin -inkey "$LICENCIA_PUB" -rawin \
       -in "$LICENCIA_DIR/licencia.json" -sigfile "$LICENCIA_DIR/licencia.firma" >/dev/null 2>&1; then
    registrar "   licencia: la firma NO valida"
    return 1
  fi

  # Ahora si: el contenido esta firmado, asi que se puede leer y creer.
  local inst dom
  inst="$(licencia_texto instancia)"
  dom="$(licencia_texto dominio)"
  # Una licencia firmada pero sin decir de que instancia es NO puede pasar el
  # anclaje por accidente: si esta maquina tampoco tiene `INSTANCIA` ni
  # `hostname`, las dos cadenas vacias coinciden y una licencia sin dueno
  # quedaria valida. Medido: sin este guard, ese caso da "sana".
  [ -n "$inst" ] || { registrar "   licencia: no dice de que instancia es"; return 1; }
  if [ "$inst" != "$(respaldo_instancia 2>/dev/null || echo "${INSTANCIA:-}")" ]; then
    registrar "   licencia: firmada pero no es de esta instancia (dice \"$inst\")"
    return 1
  fi
  # `DOMINIO` no existe hoy en `instancia.env.example` (solo `INSTANCIA`,
  # F5.3/tarea 8). Sin ella no hay con que comparar, y saltarse el guard en
  # silencio es la clase de fallo que este repositorio persigue -- se
  # registra, y NO se inventa un valor ni se falla por su ausencia.
  if [ -z "${DOMINIO:-}" ]; then
    registrar "   licencia: sin DOMINIO en la configuracion, no se comprueba el dominio de la licencia"
  elif [ "$dom" != "$DOMINIO" ]; then
    registrar "   licencia: firmada pero no es de este dominio (dice \"$dom\")"
    return 1
  fi
  return 0
}

# Los cuatro estados. La MISMA regla que `apps/web/lib/licencia.ts`, y lo que
# impide que las dos se separen es `infra/licencias/estados.casos.tsv`, que
# leen las dos suites.
licencia_estado() {
  local vence aviso gracia t_vence t_aviso t_fin ahora
  vence="$(licencia_texto vence)"
  aviso="$(licencia_numero aviso_dias)"
  gracia="$(licencia_numero gracia_dias)"
  # Un campo ilegible NO cae a un valor por omision: una licencia a medias es
  # una licencia rota, y elegir por ella seria inventarse lo que se concedio.
  [ -n "$vence" ] && [ -n "$aviso" ] && [ -n "$gracia" ] || { echo invalida; return 0; }
  # La forma antes que `date`, y con las mismas reglas que el firmador
  # (`licencia.mjs`): `date -d` acepta "next year" y "2027-1-1", que darian una
  # licencia eterna o una fecha que el lado de TypeScript llama invalida. Bash es
  # el que APAGA instancias, asi que no puede ser el mas permisivo de los dos.
  case "$vence" in
    [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]) ;;
    *) echo invalida; return 0 ;;
  esac
  case "$aviso$gracia" in
    ''|*[!0-9]*) echo invalida; return 0 ;;
  esac
  t_vence="$(date -u -d "$vence" +%s 2>/dev/null || true)"
  [ -n "$t_vence" ] || { echo invalida; return 0; }
  ahora="$(date -u +%s)"
  t_aviso=$(( t_vence - aviso * 86400 ))
  t_fin=$((   t_vence + gracia * 86400 ))
  if   [ "$ahora" -lt "$t_aviso" ]; then echo sana
  elif [ "$ahora" -lt "$t_vence" ]; then echo aviso
  elif [ "$ahora" -lt "$t_fin"   ]; then echo gracia
  else                                   echo vencida
  fi
}

# ─── La licencia, bajada del padre (ADR 0041, etapa 4) ─────────────────────
# Activar o desactivar un modulo vendido aparte (Space Eyes) es firmar una
# licencia nueva en el padre. Con LICENCIA_DEL_PADRE=1 (lo escribe el alta con
# --con-eyes), cada corrida la pide con el mismo token con el que reporta y la
# instala SOLO si valida igual que la de disco: firma correcta y de ESTA
# instancia. El canal no puede inventar una licencia, solo entregar la firmada.
#
# Nunca empeora nada: sin la bandera no hace nada; si el padre no contesta, no
# tiene licencia para esta instancia o manda una que no valida, se sigue con la
# que ya hay. Corre antes de la revision de siempre, asi una licencia nueva
# cuenta en esta misma corrida.
LICENCIA_DEL_PADRE="${LICENCIA_DEL_PADRE:-0}"
licencia_del_padre() {
  [ "$LICENCIA_DEL_PADRE" = 1 ] || return 0
  [ "${DRY_RUN:-0}" = 0 ] || return 0
  [ -n "${FLOTA_REPORTE_URL:-}" ] || { registrar "   licencia del padre: no hay FLOTA_REPORTE_URL; no se pide"; return 0; }
  local token base tmp archivo codigo modulos
  token="$(flota_token)"
  [ -n "$token" ] || { registrar "   licencia del padre: no hay FLOTA_TOKEN; no se pide"; return 0; }
  base="${FLOTA_REPORTE_URL%/reporte}"
  tmp="$(mktemp -d 2>/dev/null)" || return 0
  for archivo in licencia.json licencia.firma; do
    codigo="$(printf 'header = "x-flota-token: %s"\n' "$token" \
      | curl -s -K - -o "$tmp/$archivo" -w '%{http_code}' --max-time 15 "$base/$archivo" 2>/dev/null)" || codigo=000
    case "$codigo" in
      200) ;;
      404) registrar "   licencia del padre: el padre no tiene una firmada para esta instancia; se sigue con la que hay"; rm -rf "$tmp"; return 0 ;;
      *)   registrar "   licencia del padre: no se pudo bajar $archivo (HTTP $codigo); se sigue con la que hay"; rm -rf "$tmp"; return 0 ;;
    esac
  done
  if cmp -s "$tmp/licencia.json" "$LICENCIA_DIR/licencia.json" 2>/dev/null \
     && cmp -s "$tmp/licencia.firma" "$LICENCIA_DIR/licencia.firma" 2>/dev/null; then
    rm -rf "$tmp"; return 0
  fi
  if ! LICENCIA_DIR="$tmp" licencia_valida; then
    registrar "   licencia del padre: la que bajo NO valida (firma o instancia); se descarta y se sigue con la que hay"
    rm -rf "$tmp"; return 0
  fi
  # Nunca hacia atras (revision del 07/10). La copia del padre puede ser VIEJA:
  # `firmar-licencia.mjs` escribe por omision en `.`, asi que una renovacion
  # copiada a mano a la instancia deja en el padre la de antes, con firma buena
  # y de esta instancia. Instalarla le quitaba la renovacion, y si ya habia
  # vencido terminaba en el `docker stop` de las vencidas (E157). Si la de disco
  # es valida, la del padre entra solo si no vence antes y, venciendo el mismo
  # dia, si no se emitio antes (E156-E159). Las fechas son YYYY-MM-DD: se
  # comparan como texto. Con la de disco rota no hay nada que proteger (E160).
  local nueva_vence nueva_emitida disco_vence disco_emitida
  if ( registrar() { :; }; licencia_valida ); then
    nueva_vence="$(LICENCIA_DIR="$tmp" licencia_texto vence)"
    nueva_emitida="$(LICENCIA_DIR="$tmp" licencia_texto emitida)"
    disco_vence="$(licencia_texto vence)"
    disco_emitida="$(licencia_texto emitida)"
    if [[ "$nueva_vence" < "$disco_vence" ]] \
       || { [ "$nueva_vence" = "$disco_vence" ] && [[ "$nueva_emitida" < "$disco_emitida" ]]; }; then
      registrar "   licencia del padre: es MAS VIEJA que la de disco (vence $nueva_vence, emitida $nueva_emitida; la de disco vence $disco_vence, emitida $disco_emitida); se descarta y se sigue con la que hay"
      rm -rf "$tmp"; return 0
    fi
  fi
  mkdir -p "$LICENCIA_DIR" \
    && install -m 644 "$tmp/licencia.firma" "$LICENCIA_DIR/.licencia.firma.nueva" \
    && install -m 644 "$tmp/licencia.json" "$LICENCIA_DIR/.licencia.json.nueva" \
    && mv -f "$LICENCIA_DIR/.licencia.firma.nueva" "$LICENCIA_DIR/licencia.firma" \
    && mv -f "$LICENCIA_DIR/.licencia.json.nueva" "$LICENCIA_DIR/licencia.json" \
    || { registrar "   licencia del padre: no se pudo instalar en $LICENCIA_DIR; se sigue con la que hay"; rm -rf "$tmp"; return 0; }
  modulos="$(tr -d '\n ' < "$LICENCIA_DIR/licencia.json" | sed -n 's/.*"modulos":\[\([^]]*\)\].*/\1/p' | tr -d '"')"
  registrar "   licencia del padre: instalada la nueva (modulos: ${modulos:-ninguno})"
  rm -rf "$tmp"
}
licencia_del_padre

if [ "$LICENCIA_REQUERIDA" = 1 ]; then
  # `openssl` es una dependencia NUEVA de este bloque -- el resto de update.sh
  # no la necesitaba hasta hoy. Si falta, o si la version no soporta
  # `pkeyutl -verify -rawin` con Ed25519 (hace falta OpenSSL 3.0 o mas), no se
  # puede comprobar NADA: ni que la firma valida ni que sea invalida. Hasta la
  # ronda anterior esto se trataba igual que una firma que no valida
  # ("invalida"), y apagaba una instancia al corriente de pago por un
  # problema que es NUESTRO, no del cliente.
  #
  # Ahora es un estado propio, `no-comprobable`, y el `case` de mas abajo NO
  # apaga por el: fallar cerrado solo se defiende si cerrar impide algo, y el
  # cliente tiene root -- puede desactivar la comprobacion desde su propio
  # `instancia.env` (LICENCIA_REQUERIDA=0, o apuntando NGINX_SITIO_SIN_LICENCIA
  # al sitio normal) con la misma facilidad con la que rompe `openssl`. Apagar
  # aqui no anadiria ninguna disuasion; solo anadiria caidas a quien no esta
  # atacando nada.
  #
  # Lo que SI sigue apagando: una licencia ausente o ilegible (el cliente
  # quito su propio documento) y una firma que no valida (una afirmacion
  # falsa). La linea no es "que se rompio", es "hay una afirmacion del
  # cliente que contradice su derecho" -- y eso solo puede decidirlo
  # `licencia_valida`, nunca la ausencia de una herramienta nuestra.
  LICENCIA_MOTIVO_NO_COMPROBABLE=''
  if ! command -v "$OPENSSL_BIN" >/dev/null 2>&1; then
    LICENCIA_MOTIVO_NO_COMPROBABLE="falta \`$OPENSSL_BIN\` en esta maquina"
  else
    case "$("$OPENSSL_BIN" version 2>/dev/null)" in
      'OpenSSL 3'*) ;;
      *) LICENCIA_MOTIVO_NO_COMPROBABLE="$("$OPENSSL_BIN" version 2>/dev/null || echo 'version de openssl no detectada') no soporta \`pkeyutl -verify -rawin\` con Ed25519 (hace falta OpenSSL 3.0 o mas)" ;;
    esac
  fi
  if [ -n "$LICENCIA_MOTIVO_NO_COMPROBABLE" ]; then
    LICENCIA_ESTADO='no-comprobable'
    registrar "   licencia: $LICENCIA_MOTIVO_NO_COMPROBABLE. NO se puede comprobar la firma -- pero el problema NO es la licencia: es la herramienta. La instancia SIGUE sirviendo."
  elif licencia_valida; then
    LICENCIA_ESTADO="$(licencia_estado)"
  else
    LICENCIA_ESTADO='invalida'
  fi
  registrar "licencia: $LICENCIA_ESTADO"
fi

# Cambia el sitio activo de nginx. `modo` es `normal` o `sin-licencia`.
#
# Un enlace simbolico y no un `if` dentro de nginx: `if` dentro de un
# `location` es celebre por comportarse distinto de como se lee, y esto tiene
# que ser predecible. Y tampoco un `error_page 502`, que confundiria «la
# licencia vencio» con «la aplicacion se cayo» -- las dos cosas que el panel
# de flota existe para no mezclar.
nginx_sitio() {
  local modo="$1" origen anterior=''
  case "$modo" in
    normal)       origen="$NGINX_SITIO_NORMAL" ;;
    sin-licencia) origen="$NGINX_SITIO_SIN_LICENCIA" ;;
    *) return 0 ;;
  esac
  [ -f "$origen" ] || { registrar "   nginx: no existe $origen, no se cambia el sitio"; return 0; }
  # Si ya apunta ahi no se toca: recargar nginx cada noche por nada es ruido, y
  # una recarga es una ventana -- pequena, pero real -- de peticiones perdidas.
  #
  # `readlink -f` de una ruta que NO existe imprime esa MISMA ruta y sale 0 --
  # no falla -- asi que sin esta comparacion `anterior` nunca quedaria vacio,
  # y la reversion de mas abajo terminaba haciendo
  # `ln -sfn "$NGINX_SITIO_ACTIVO" "$NGINX_SITIO_ACTIVO"`: un enlace que
  # apunta A SI MISMO. En un droplet eso es "Too many levels of symbolic
  # links" para siempre y nginx sin arrancar tras un reinicio -- exactamente
  # lo que esta reversion existe para evitar. Reproducido con los dobles del
  # arnes en E123 antes de este guard.
  #
  # Se compara la CADENA y no se usa `-L`: `-L` es una prueba real del
  # sistema de archivos que ningun doble puede fingir (los escenarios anotan
  # el enlace en su propio registro, nunca crean nada en esa ruta del
  # disco), y habria dejado el arnes ciego justo en E127/E128 -- que vigilan
  # esto mismo. La comparacion de cadena de paso cubre el enlace ya
  # enroscado, donde el `readlink -f` de verdad tambien devuelve vacio.
  anterior="$(readlink -f "$NGINX_SITIO_ACTIVO" 2>/dev/null || true)"
  [ "$anterior" = "$NGINX_SITIO_ACTIVO" ] && anterior=''
  [ -n "$anterior" ] && [ "$anterior" = "$(readlink -f "$origen")" ] && return 0
  # El guard del `--dry-run` va AQUI, despues de decidir que si hay cambio y
  # justo antes del `ln`: es el ultimo punto en el que todavia no se ha tocado
  # nada y el primero en el que ya se sabe QUE se tocaria. Puesto arriba diria
  # "cambiaria el sitio" en cada corrida aunque el enlace ya apuntara bien.
  if [ "${DRY_RUN:-0}" = 1 ]; then
    registrar "   nginx: en una corrida de verdad el sitio activo pasaria a -> $modo (--dry-run: no se toca)"
    return 0
  fi
  # Bajo `set -e`, un `ln` que falla (permisos, disco de solo lectura) mataria
  # el guion aqui mismo con el codigo 1 -- "NADA se toco", que seria falso a
  # medias: nginx queda como estaba, pero el guion nunca llega a `salir` ni
  # reporta a la flota ni sube el log. Se atrapa y se sigue sin tocar nada mas.
  ln -sfn "$origen" "$NGINX_SITIO_ACTIVO" || { registrar "   nginx: no se pudo cambiar el enlace $NGINX_SITIO_ACTIVO; no se toca nada mas"; return 0; }
  if nginx -t >/dev/null 2>&1; then
    systemctl reload nginx >/dev/null 2>&1 || nginx -s reload >/dev/null 2>&1 || true
    registrar "   nginx: sitio -> $modo"
  else
    # Se DESHACE el enlace, no solo se deja de recargar: dejarlo apuntando a
    # una plantilla que `nginx -t` rechaza significa que el siguiente reload
    # de certbot falla y que un reinicio deja nginx SIN ARRANCAR. El log de
    # antes decia "queda el que estaba sirviendo", y era cierto solo en
    # memoria -- en disco, el enlace ya apuntaba a la plantilla mala.
    if [ -n "$anterior" ]; then
      ln -sfn "$anterior" "$NGINX_SITIO_ACTIVO" 2>/dev/null || registrar "   nginx: no se pudo devolver el enlace $NGINX_SITIO_ACTIVO a $anterior"
    else
      # No habia enlace antes (o `NGINX_SITIO_ACTIVO` era un archivo regular,
      # que el `ln -sfn` de arriba ya sobreescribio): inventar un destino
      # seria peor que no tocar nada, asi que se quita el enlace y se deja
      # sin sitio activo.
      rm -f "$NGINX_SITIO_ACTIVO" 2>/dev/null || true
    fi
    registrar "   nginx: \`nginx -t\` rechazo el sitio $modo; no se recarga y el enlace se deja como estaba"
  fi
}

# Si la corrida anterior apago por licencia, el contenedor esta PARADO y su
# imagen no cambio -- asi que el camino normal de mas abajo (el que compara
# `ID_ACTUAL` con la imagen nueva) saldria con "sin cambios" y lo dejaria
# parado PARA SIEMPRE. Se arranca aqui, y SIEMPRE antes de devolver el sitio
# de nginx a la normalidad: al reves se retira la pagina que explica lo que
# pasa, y lo que queda detras -- hasta que llegue una imagen nueva de verdad
# -- es un 502 desnudo. E125 no lo veia venir porque solo probaba con una
# licencia valida desde el principio, nunca con el rastro de un apagado
# previo.
licencia_arrancar_si_parado() {
  [ -n "$(docker inspect --format '{{.Id}}' "$CONTENEDOR" 2>/dev/null || true)" ] || return 0
  [ "$(docker inspect --format '{{.State.Running}}' "$CONTENEDOR" 2>/dev/null || echo false)" != true ] || return 0
  # El guard va DESPUES de las dos comprobaciones de estado, no antes: asi el
  # `--dry-run` habla solo cuando de verdad haria algo, en vez de decir "lo
  # arrancaria" en las corridas --la mayoria-- en que ya estaba corriendo.
  if [ "${DRY_RUN:-0}" = 1 ]; then
    registrar "   licencia: el contenedor esta PARADO; en una corrida de verdad se arrancaria aqui (--dry-run: no se toca)"
    return 0
  fi
  registrar "   licencia: el contenedor estaba parado; se arranca antes de devolver nginx a la normalidad"
  docker start "$CONTENEDOR" >/dev/null 2>&1 || registrar "   licencia: \`docker start\` fallo; el camino normal de mas abajo lo intentara"
}

if [ "$LICENCIA_REQUERIDA" = 1 ]; then
  case "$LICENCIA_ESTADO" in
    vencida|invalida)
      # EL REPORTE VA ANTES DEL `docker stop`, Y ESE ORDEN ES EL ARREGLO.
      #
      # `flota_cuerpo()` compone el reporte preguntandole a LA PROPIA
      # APLICACION por `$SALUD_URL` (127.0.0.1:3000) y exige que la respuesta
      # traiga `"version"` dentro. Con el contenedor ya parado no contesta
      # nadie: el cuerpo salia vacio, no se mandaba NI SE ENCOLABA, y el padre
      # veia «sin respuesta» -- que es exactamente la lectura que el codigo 8
      # existe para evitar (`apps/flota/diagnostico.mjs:133`). Y no era solo la
      # primera noche: todas las siguientes hacian lo mismo.
      #
      # La prueba de que el diagnostico era ese esta en la ASIMETRIA: el codigo
      # 9, tres lineas mas abajo, SI llegaba al panel -- y en ese camino el
      # contenedor queda vivo.
      #
      # Por que componer antes y no relajar el contrato del receptor
      # (`apps/flota/reporte.mjs:88` rechaza un cuerpo sin `version`): porque
      # la version que interesa es LA QUE ESTABA SIRVIENDO cuando se apago, y
      # el unico que la sabe con certeza es el contenedor que todavia corre.
      # Recordar la ultima version conocida en disco seria inventar un segundo
      # origen de verdad para el dato que el panel usa precisamente para
      # detectar instancias rezagadas.
      #
      # `FLOTA_CODIGO` se fija aqui a mano porque normalmente lo pone `salir`,
      # y `salir` llega despues del `stop`. `salir` lo volvera a fijar al mismo
      # valor y llamara otra vez a `reportar_a_flota`, que no hara nada: el
      # guard `FLOTA_REPORTADO` --que ya existia, para que dos `salir` no
      # duplicaran el reporte-- cubre este caso tal cual.
      # EL `--dry-run` NO APAGA. CUENTA QUE APAGARIA.
      #
      # Hasta el 2026-09-11 este bloque no miraba `DRY_RUN`, asi que
      # `update.sh --dry-run` con una licencia vencida PARABA el contenedor,
      # reescribia el enlace de nginx y recargaba nginx -- mientras la cabecera
      # de este mismo guion promete «mira y cuenta; NO toca nada» y la tarjeta
      # del alta manda al cliente correr en seco ANTES de instalar de verdad.
      # Lo introdujo esta misma rama (tarea 5, `8f271bd`): antes de ella no
      # habia bloque de licencia que pudiera apagar nada.
      #
      # La convencion ya estaba resuelta en este archivo --`reportar_a_flota`
      # hace `[ "$DRY_RUN" = 0 ] || return 0` (`:635`) con su motivo al lado--
      # y esto la sigue. Lo que NO se hace es callar: un ensayo en seco que no
      # dijera que la licencia esta vencida seria tan inutil como uno que
      # apagara. Se dice en voz alta, con el codigo que tendria, y la corrida
      # SIGUE por su camino de dry-run normal en vez de salir por aqui.
      #
      # Los otros dos brazos del `case` no necesitan guard propio: lo que
      # tocaba en ellos son `licencia_arrancar_si_parado` y `nginx_sitio`, y
      # esos dos llevan el suyo dentro, donde se sabe si de verdad actuarian.
      if [ "$DRY_RUN" = 1 ]; then
        registrar "APAGARIA (8): la licencia de esta instancia esta \"$LICENCIA_ESTADO\". En una corrida de verdad, aqui se pararia el contenedor y nginx pasaria a servir la pagina de vencimiento. NADA de eso se ha hecho: esto es --dry-run. Para que vuelva a estar al corriente, instala una licencia valida en $LICENCIA_DIR."
      else
        FLOTA_CODIGO="$EX_LICENCIA"
        reportar_a_flota || true
        # `docker stop`, nunca `docker rm`: los datos estan en Postgres y ahi se
        # quedan, y conservar el contenedor hace que reanudar sea arrancarlo.
        docker stop "$CONTENEDOR" >/dev/null 2>&1 || true
        nginx_sitio sin-licencia
        salir "$EX_LICENCIA" "APAGADO (8): la licencia de esta instancia esta \"$LICENCIA_ESTADO\". El contenedor esta detenido y nginx sirve la pagina de vencimiento. NO se ha tocado la base, NO se ha borrado nada y el respaldo sigue donde estaba: para reanudar basta con instalar una licencia valida en $LICENCIA_DIR y esperar a la siguiente corrida."
      fi
      ;;
    no-comprobable)
      # No se apaga (ver el porque junto a EX_LICENCIA_NO_COMPROBABLE, arriba):
      # se sirve exactamente como si la licencia fuera sana -- arrancando el
      # contenedor si quedo parado de un apagado anterior, y devolviendo nginx
      # a la normalidad -- pero esta corrida NO sigue con el resto del update
      # (ni pull ni migracion): sin poder comprobar la licencia, lo prudente es
      # no avanzar solo, y se grita en el log y se sale con un codigo propio
      # para que quede visible y el panel de flota (tarea 6) lo distinga de un
      # "sin cambios" cualquiera.
      licencia_arrancar_si_parado
      nginx_sitio normal
      salir "$EX_LICENCIA_NO_COMPROBABLE" "AVISO (9): la licencia de esta instancia NO SE PUDO COMPROBAR ($LICENCIA_MOTIVO_NO_COMPROBABLE). La instancia SIGUE sirviendo con normalidad: falta o no sirve una herramienta NUESTRA, no un derecho del cliente, y apagar aqui no anadiria ninguna disuasion. Esta corrida no siguio actualizando; revisar \`openssl\` en este droplet."
      ;;
    *)
      # Sana, aviso o gracia: se sirve con normalidad. Se arranca el
      # contenedor si quedo parado, y se devuelve el sitio al normal por si la
      # corrida anterior lo dejo en el de vencimiento -- que es todo el
      # mecanismo de reanudacion, y por eso no hay ningun comando que alguien
      # tenga que acordarse de correr.
      licencia_arrancar_si_parado
      nginx_sitio normal
      ;;
  esac
fi

[ -n "$CANAL" ] || salir "$EX_CONFIG" "ERROR update: falta CANAL en $CONF (estable o beta)."
[ -n "$REGISTRY" ] || salir "$EX_CONFIG" "ERROR update: falta REGISTRY en $CONF."
case "$CANAL" in
  estable|beta) ;;
  *) salir "$EX_CONFIG" "ERROR update: CANAL='$CANAL' no es ni estable ni beta. Se para antes de jalar una etiqueta que no existe." ;;
esac

# ─── La base: una sola, y se comprueba ─────────────────────────────────────
# UN SOLO parseo de la URL de conexion, y de el cuelgan sus DOS consumidores:
# la linea que se PUBLICA (`destino_de_url`, primera de todo log que viaja al
# bucket desde F3.9) y las BANDERAS de conexion que llegan a ARGV (`PG_BANDERAS`,
# visibles con `ps` para cualquier proceso del droplet). Hasta el 19/08 eran dos
# recortes distintos a 36 lineas uno del otro, y cada uno estaba mal a su
# manera: el del log quitaba la consulta ANTES de cortar por el ultimo `@`, asi
# que una clave con `?` decapitaba la cadena y publicaba `spaces:cl`; el de
# argv cortaba por el PRIMER `@`, y con eso dejaba media contrasena en `ps` y
# una URL que no conecta. Ojo con el porque, que este comentario tuvo AL REVES
# hasta el 19/08: cortar por el primer `@` SI es lo que hace libpq —medido
# contra `psql` 16, `postgresql://spaces:p@ssw0rd@host/spaces` se queja de
# «could not translate host name "ssw0rd@host"»—. La regla implementada, la del
# ULTIMO `@`, es la de WHATWG y la de `pg-connection-string`, o sea la del
# parser de la app y del runner de migraciones. Y esa discrepancia entre los dos
# clientes NO es un detalle: es exactamente lo que obliga a sacar la clave de la
# URL y mandarla por el entorno, en vez de confiar en que los dos recorten
# igual. Dos implementaciones del mismo recorte se separan otra vez al
# siguiente cambio; por eso ahora hay una.
#
# Las reglas, que son las de un parser de URL y no las de un `sed`:
#   · usuario y clave se separan del host por el ULTIMO `@`, no por el primero;
#   · la clave puede llevar `@`, `/`, `?`, `#`, `%XX` o barra invertida, puede
#     estar ausente, y puede no haber ni usuario ni `@` ninguno;
#   · el usuario NO puede llevar `/`, `?` ni `#` sin codificar, y el host tiene
#     que parecer un host: eso es lo que distingue "se entendio la cadena" de
#     "se le dio un tijeretazo";
#   · y la CONSULTA tambien puede llevar credencial: `?password=` y
#     `?sslpassword=` son parametros de libpq y hay que separarlos igual que el
#     `userinfo`. Los demas parametros de la consulta NO se pierden: se reenvian
#     por su variable `PG*` —ver `clasificar_consulta`, abajo—.
# Si algo de eso no cuadra, FALLA CERRADO: devuelve 1 y no se publica NADA de
# esa cadena, porque lo que no se entiende bien puede ser la contrasena entera.
# Cortar de mas esconde el host y se diagnostica peor; cortar de menos manda la
# llave de la base a un objeto de un bucket. Se elige lo primero. Mismo
# criterio —y mismas palabras— que `destinoSeguro()` en
# `scripts/migrar.mjs:225-232`, que alli se puede escribir con `new URL()`.
#
# Queda una ambiguedad que ninguna regla resuelve: una URL SIN credencial cuya
# CONSULTA lleve un `@` (`…/spaces?application_name=space-os@demo`, que libpq
# acepta) es indistinguible de una con clave rara, y se lee como si tuviera
# credencial. Lo que pasa despues depende de si la URL lleva PUERTO, y hasta el
# 19/08 aqui y en el README se afirmaba solo la mitad buena («se para con
# salida 1»):
#   · SIN puerto (`…/spaces?opt=a@b`): lo que queda delante del `@` lleva `/` y
#     `?`, no pasa por usuario, se falla cerrado y el update se para con 1.
#   · CON puerto (`…:5433/spaces?opt=a@b`): `localhost` cuela como usuario y `b`
#     cuela como host. NO se para: publica un `base=b` falso y muere cuatro
#     pasos mas adelante en el respaldo, como `BACKUP VACIO`. Un fallo de
#     PARSEO disfrazado de fallo de RESPALDO manda a una persona a mirar el
#     sitio equivocado; por eso ese mensaje dice ahora que se mire el `base=`
#     antes que `pg_dump`.
# Cerrar el caso con puerto exige distinguir "usuario" de "host" sin poder, y
# queda fuera de alcance a proposito. Lo fija E78: si alguien lo cambia, se
# entera.
URL_ESQUEMA=''
URL_USUARIO=''
URL_CLAVE_CRUDA=''
URL_HAY_CLAVE=0
URL_DESTINO=''
URL_DESTINO_COMPLETO=''
# `URL_DESTINO` desarmado en sus tres piezas. Son las UNICAS —con el usuario—
# que viajan en argv desde el 19/08: ni son secretas ni salen de la consulta.
URL_HOST=''
URL_PUERTO=''
URL_BASE_NOMBRE=''
# Lo que sale de la CONSULTA: las dos credenciales que libpq admite ahi dentro,
# lo que se reenvia por el entorno, y el primer parametro que no se sabe
# reenviar (que para el update en seco).
URL_CONSULTA_CLAVE=''
URL_HAY_CONSULTA_CLAVE=0
URL_CONSULTA_SSLCLAVE=''
URL_HAY_CONSULTA_SSLCLAVE=0
URL_CONSULTA_ENV=()
URL_CONSULTA_NO_SOPORTADO=''

# El mapa `parametro de la consulta` -> `variable PG* de libpq`. Es una LISTA
# BLANCA, y ese es el punto entero del cambio del 19/08: lo que no esta aqui
# para el update en seco, en vez de colarse a `argv` por una codificacion que
# nadie penso. Una lista negra sobre un espacio de nombres que se decodifica no
# se puede demostrar completa; esta si.
#
# Las ocho equivalencias estan MEDIDAS una a una el 19/08 contra el
# `libpq.so.5.16` de `postgres:16-alpine`, no sacadas de la documentacion:
#   · `PGAPPNAME`, `PGOPTIONS`, `PGCONNECT_TIMEOUT`, `PGSSLMODE` y
#     `PGTARGETSESSIONATTRS`, por su efecto observable (`show application_name`,
#     `show statement_timeout`, el corte del reloj, y la conexion que deja de
#     entrar);
#   · `PGSSLROOTCERT`, `PGSSLCERT` y `PGSSLKEY`, levantando TLS de verdad en el
#     servidor efimero —sin eso no se pueden aislar: cualquier ruta mala da el
#     mismo «server does not support SSL»— y viendo que con una ruta buena entra
#     y con una mala no.
# Y en la tabla `PQconninfoOptions` del binario cada palabra clave esta pegada a
# su variable: `sslcert` en el byte 212560 y `PGSSLCERT` en el 212568, `sslkey`
# en el 212594 y `PGSSLKEY` en el 212601. `sslpassword` esta (212660) y
# `PGSSLPASSWORD` NO aparece ni una vez: por eso es el unico que se descarta.
env_de_parametro() {
  case "$1" in
    sslmode)              printf '%s' 'PGSSLMODE' ;;
    sslrootcert)          printf '%s' 'PGSSLROOTCERT' ;;
    sslcert)              printf '%s' 'PGSSLCERT' ;;
    sslkey)               printf '%s' 'PGSSLKEY' ;;
    application_name)     printf '%s' 'PGAPPNAME' ;;
    options)              printf '%s' 'PGOPTIONS' ;;
    connect_timeout)      printf '%s' 'PGCONNECT_TIMEOUT' ;;
    target_session_attrs) printf '%s' 'PGTARGETSESSIONATTRS' ;;
    *) return 1 ;;
  esac
}

# De `host[:puerto][/base][?consulta]` reparte la consulta en tres montones: las
# dos credenciales que libpq admite ahi dentro, lo que se reenvia por el
# entorno, y lo que no se sabe reenviar.
#
# La clave del cambio esta en UNA linea: el NOMBRE del parametro se
# percent-decodifica ANTES de mirarlo. libpq lo decodifica —medido: con
# `scram-sha-256` forzado y control negativo, `?%70assword=`, `?passwor%64=` y
# `?%70%61%73%73%77%6f%72%64=` conectan las tres— y `pg-connection-string`
# 2.14.0 tambien, o sea que una instancia escrita asi funciona hoy. Los tres
# ciclos anteriores filtraron por el nombre LITERAL y por eso se les escaparon
# los tres, uno por ciclo.
#
# Lo que NO tiene equivalente para el update EN SECO, nombrando el parametro y
# sin tocar nada: `sslmode`, `sslrootcert`, `options`, `application_name` y
# compania deciden COMO se conecta, y perderlos dejaria sin poder actualizarse a
# instancias que hoy funcionan —peor que la fuga que se cierra—. Lo fija E77,
# con la clave EN MEDIO de los otros ocho.
clasificar_consulta() {
  local completo="$1" consulta par nombre valor resto variable nombre_publicable
  URL_CONSULTA_CLAVE=''; URL_HAY_CONSULTA_CLAVE=0
  URL_CONSULTA_SSLCLAVE=''; URL_HAY_CONSULTA_SSLCLAVE=0
  URL_CONSULTA_ENV=(); URL_CONSULTA_NO_SOPORTADO=''
  case "$completo" in *'?'*) ;; *) return 0 ;; esac
  consulta="${completo#*'?'}"
  # El fragmento no es parte de la consulta y libpq no lo mira.
  consulta="${consulta%%'#'*}"
  resto="$consulta"
  while [ -n "$resto" ]; do
    par="${resto%%&*}"
    case "$resto" in *'&'*) resto="${resto#*&}" ;; *) resto='' ;; esac
    [ -n "$par" ] || continue
    nombre="$par"; valor=''
    case "$par" in *=*) nombre="${par%%=*}"; valor="${par#*=}" ;; esac
    # AQUI. Sin esta linea, `?%70assword=` es un parametro desconocido y la
    # contrasena acaba donde no debe. Con ella es `password`, igual que para
    # libpq. Y el VALOR se decodifica tambien: una variable de entorno no lleva
    # percent-encoding, asi que `options=-c%20statement_timeout%3D0` tiene que
    # llegar a `PGOPTIONS` como `-c statement_timeout=0` o Postgres recibe un
    # `-c` que no entiende.
    nombre="$(decodificar_porciento "$nombre")"
    valor="$(decodificar_porciento "$valor")"
    # Los nombres van en minusculas y sin tolerancia, como los escribe libpq:
    # `?PASSWORD=` no es un parametro de conexion —lo rechaza con «invalid URI
    # query parameter», medido—, asi que esa URL no ha funcionado nunca en
    # ninguna instancia y aqui no se le inventa un significado. Hasta el 19/08
    # ese era un "limite conocido" que dejaba el valor en argv; ahora cae por el
    # camino de abajo y el update se para antes de tocar nada.
    case "$nombre" in
      password)    URL_HAY_CONSULTA_CLAVE=1;    URL_CONSULTA_CLAVE="$valor";    continue ;;
      sslpassword) URL_HAY_CONSULTA_SSLCLAVE=1; URL_CONSULTA_SSLCLAVE="$valor"; continue ;;
    esac
    if variable="$(env_de_parametro "$nombre")"; then
      URL_CONSULTA_ENV+=("$variable=$valor")
    else
      # Se publica SOLO la tirada inicial de `[A-Za-z_0-9]`, que es la forma que
      # tiene un parametro de libpq. Todo lo demas se corta. Y esa poda no es
      # cosmetica: es lo unico que impide que una contrasena salga del droplet.
      #
      # Cuando el `=` que separa nombre y valor va PERCENT-ENCODED
      # (`?password%3DSECRETO`) no hay separador que partir arriba: `nombre` se
      # queda con el par entero y `decodificar_porciento` lo convierte en
      # `password=SECRETO`. Ese token acababa entero en el mensaje de `:944`,
      # que va al log PUBLICABLE — el que sube al bucket de la flota, donde dura
      # 90 dias y lo lee quien tenga la llave de logs, no la de la base.
      #
      # ⚠️ El primer arreglo (20/08) podaba por un `=` LITERAL, y duro una
      # auditoria: `decodificar_porciento` corre ANTES, asi que `%253D` llegaba
      # como `password%3DSECRETO` y no habia `=` que podar. Era una LISTA NEGRA
      # de una codificacion del separador — exactamente lo que este archivo ya
      # advertia en `:901-903`: «una lista negra sobre un espacio de nombres que
      # se decodifica no se puede demostrar completa. Siempre queda otra
      # codificacion». La leccion de M3, repetida por tercera vez.
      #
      # Por eso ahora es lista BLANCA sobre la FORMA del nombre: da igual
      # cuantas veces este codificado el separador, porque no se busca el
      # separador. Lo fijan E96-E101; E98 y E99 son los que impiden podar de mas.
      nombre_publicable="${nombre%%[!A-Za-z_0-9]*}"
      [ -n "$nombre_publicable" ] || nombre_publicable='(nombre no imprimible)'
      [ -n "$URL_CONSULTA_NO_SOPORTADO" ] || URL_CONSULTA_NO_SOPORTADO="$nombre_publicable"
    fi
  done
  return 0
}
partir_url() {
  local url="$1" resto credencial usuario destino hostpuerto host_claro base_clara
  URL_ESQUEMA=''; URL_USUARIO=''; URL_CLAVE_CRUDA=''; URL_HAY_CLAVE=0
  URL_DESTINO=''; URL_DESTINO_COMPLETO=''
  URL_HOST=''; URL_PUERTO=''; URL_BASE_NOMBRE=''
  clasificar_consulta ''
  # Sin `esquema://` no es una URL: puede ser una cadena `clave=valor` de libpq,
  # que lleva la contrasena en mitad del texto y no tiene nada que recortar.
  case "$url" in *://*) ;; *) return 1 ;; esac
  URL_ESQUEMA="${url%%://*}"
  case "$URL_ESQUEMA" in ''|*[!a-zA-Z0-9+.-]*) URL_ESQUEMA=''; return 1 ;; esac
  resto="${url#*://}"
  case "$resto" in
    *@*)
      # `%@*` quita el sufijo MAS CORTO que casa con `@*`: corta por el ULTIMO
      # `@`. `##*@` se queda con lo que va detras de ese mismo `@`.
      credencial="${resto%@*}"
      URL_DESTINO_COMPLETO="${resto##*@}"
      usuario="${credencial%%:*}"
      case "$credencial" in *:*) URL_HAY_CLAVE=1; URL_CLAVE_CRUDA="${credencial#*:}" ;; esac
      # Un usuario con `/`, `?` o `#` significa que ese `@` no separaba ninguna
      # credencial, asi que no se sabe donde empieza el host ni si lo que se
      # tomo por clave lo es. No se adivina: no se publica.
      case "$usuario" in ''|*[!a-zA-Z0-9._~%+-]*) URL_ESQUEMA=''; URL_CLAVE_CRUDA=''; URL_HAY_CLAVE=0; URL_DESTINO_COMPLETO=''; return 1 ;; esac
      URL_USUARIO="$usuario"
      ;;
    *) URL_DESTINO_COMPLETO="$resto" ;;
  esac
  # `host[:puerto][/base]`, ya sin consulta ni fragmento: esto es lo unico de la
  # cadena que se puede publicar.
  destino="${URL_DESTINO_COMPLETO%%[?#]*}"
  if ! printf '%s' "$destino" | grep -Eq '^(\[[0-9A-Fa-f:.]+\]|[A-Za-z0-9._~%+-]+)(:[0-9]+)?(/[^/?#]*)?$'; then
    URL_ESQUEMA=''; URL_USUARIO=''; URL_CLAVE_CRUDA=''; URL_HAY_CLAVE=0; URL_DESTINO_COMPLETO=''
    return 1
  fi
  URL_DESTINO="$destino"
  # Y `host[:puerto][/base]` desarmado, porque desde el 19/08 esas tres piezas
  # van SUELTAS a `pg_dump` (`-h`, `-p`, `-d`) en vez de pegadas en una URL. El
  # host IPv6 pierde los corchetes: en la URL son sintaxis, en `-h` estorban.
  case "$destino" in
    */*) hostpuerto="${destino%%/*}"; URL_BASE_NOMBRE="${destino#*/}" ;;
    *)   hostpuerto="$destino"; URL_BASE_NOMBRE='' ;;
  esac
  case "$hostpuerto" in
    '['*']'*) URL_HOST="${hostpuerto%%']'*}"; URL_HOST="${URL_HOST#'['}"
              URL_PUERTO="${hostpuerto##*']'}"; URL_PUERTO="${URL_PUERTO#:}" ;;
    *:*)      URL_HOST="${hostpuerto%%:*}"; URL_PUERTO="${hostpuerto#*:}" ;;
    *)        URL_HOST="$hostpuerto"; URL_PUERTO='' ;;
  esac
  # ─── Segunda vuelta, sobre lo YA desarmado y DECODIFICADO ────────────────
  #
  # El recorte de arriba parte por un `?` CRUDO. Un `?` puede llegar como `%3F`,
  # y entonces la consulta entera se queda dentro del destino: `URL_BASE_NOMBRE`
  # acaba siendo `spaces?password=SECRETO`, que va a `-d` en el argv de
  # `pg_dump` —la fuga que M3 existe para cerrar— y a `base=` en la PRIMERA
  # LINEA de todo log que viaja al bucket, en la corrida NORMAL. Medido; es el
  # hallazgo H2 de la auditoria de `8f81c3e`.
  #
  # No se recorta mejor —eso seria otra lista negra, y `%253F` la volveria a
  # burlar—: se comprueba que las piezas decodificadas tengan FORMA de host y de
  # nombre de base, y si no la tienen se rechaza la URL entera. Fail-closed.
  # Un `?`, un `=` o un `%` ahi dentro no es un nombre de base: es otra cosa
  # escondida, y no se adivina lo que quiso decir quien la escribio.
  host_claro="$(decodificar_porciento "$URL_HOST")"
  base_clara="$(decodificar_porciento "$URL_BASE_NOMBRE")"
  case "$host_claro" in
    ''|*[!A-Za-z0-9._:-]*)
      URL_ESQUEMA=''; URL_USUARIO=''; URL_CLAVE_CRUDA=''; URL_HAY_CLAVE=0
      URL_DESTINO=''; URL_DESTINO_COMPLETO=''; URL_HOST=''; URL_BASE_NOMBRE=''
      return 1 ;;
  esac
  case "$base_clara" in
    *[!A-Za-z0-9._-]*)
      URL_ESQUEMA=''; URL_USUARIO=''; URL_CLAVE_CRUDA=''; URL_HAY_CLAVE=0
      URL_DESTINO=''; URL_DESTINO_COMPLETO=''; URL_HOST=''; URL_BASE_NOMBRE=''
      return 1 ;;
  esac

  # La credencial tambien puede venir en la consulta, y se separa AQUI: en el
  # unico parseo, para que no vuelvan a existir dos recortes que se
  # desincronizan al siguiente cambio.
  clasificar_consulta "$URL_DESTINO_COMPLETO"
  return 0
}

# `host:puerto/base` de una URL de conexion, SIN credenciales — este valor se
# imprime, y es la primera linea del log que viaja al bucket. Se llama siempre
# dentro de `$(…)`, o sea en un subshell: las globales de `partir_url` no se
# escapan de ahi. Lo fijan E62 a E72.
destino_de_url() {
  if partir_url "$1"; then printf '%s' "$URL_DESTINO"; else printf '%s' '(url no parseable)'; fi
}

# Percent-decoding: en una URL un '%' literal va como %25, asi que convertir
# cada '%' en '\x' y pasarlo por `printf '%b'` es exacto. La barra invertida se
# DUPLICA antes —`%b` la leeria como escape y corromperia la clave—, y con eso
# desaparece la excepcion que antes dejaba la URL entera en argv "porque
# decodificarla podria corromperla": una clave visible en `ps` ya no es una
# salida aceptable.
decodificar_porciento() {
  local s
  case "$1" in
    *%*) s="${1//\\/\\\\}"; printf '%b' "${s//%/\\x}" ;;
    *)   printf '%s' "$1" ;;
  esac
}

url_de_env_app() {
  [ -f "$ENV_APP" ] || return 0
  # Formato `--env-file` de docker: CLAVE=valor, sin comillas ni `export`. Por
  # eso se lee con grep y no con `.`: sourcearlo interpretaria las comillas de
  # otra manera que docker, y ahi es donde nacen las diferencias invisibles.
  grep -m1 '^DATABASE_URL=' "$ENV_APP" 2>/dev/null | cut -d= -f2- || true
}

URL_APP="$(url_de_env_app)"
if [ -z "${DATABASE_URL:-}" ]; then
  DATABASE_URL="$URL_APP"
  if [ -n "$DATABASE_URL" ]; then
    registrar "AVISO update: DATABASE_URL no esta en $CONF; se usa la de $ENV_APP. Migrar con el rol de la app suele fallar por permisos: es rol sin DDL."
  fi
elif [ -n "$URL_APP" ] && [ "$(destino_de_url "$DATABASE_URL")" != "$(destino_de_url "$URL_APP")" ]; then
  # Migrar una base mientras la app habla con otra no da ningun error: deja dos
  # bases distintas, cada una a medias. Por eso se para.
  salir "$EX_CONFIG" "ERROR update: $CONF y $ENV_APP apuntan a bases DISTINTAS ($(destino_de_url "$DATABASE_URL") vs $(destino_de_url "$URL_APP")). Se para: migrar una y servir la otra no da error, deja dos bases a medias."
fi
[ -n "$DATABASE_URL" ] || salir "$EX_CONFIG" "ERROR update: falta DATABASE_URL (ni en $CONF ni en $ENV_APP). El runner de migraciones la exige y no adivina la base (scripts/migrar.mjs:344-355)."
# EXPORTADA a proposito, y no es cosmetico: los contenedores efimeros la reciben
# con `docker run --env DATABASE_URL` (sin valor), que toma el valor del entorno
# del proceso. Sin `export` docker no pasa NADA y el runner sale 1 en todas las
# instancias — un fallo total que no se ve leyendo el diff.
export DATABASE_URL

# ─── La conexion NO viaja como URL ─────────────────────────────────────────
# Decision M3 (Jochelo, 19/08), y es un cambio de METODO, no un caso mas.
#
# Hasta hoy esto era una LISTA NEGRA: se pasaba la URL entera a `--dbname=`
# despues de quitarle los parametros que se reconocian como credencial. Fueron
# TRES ciclos, y cada uno encontro OTRA codificacion del mismo nombre:
#   1. `?password=` y `?sslpassword=`, filtrados por su nombre literal;
#   2. `?PASSWORD=` en mayusculas, declarado "limite conocido y aceptado";
#   3. `?%70assword=`, `?passwor%64=` y `?%70%61%73%73%77%6f%72%64=` — libpq las
#      DECODIFICA y las usa (medido conectando de verdad, con `scram-sha-256`
#      forzado y control negativo), y `pg-connection-string` 2.14.0 tambien, o
#      sea que una instancia escrita asi funciona HOY.
# El fondo no es que faltara un caso: **una lista negra sobre un espacio de
# nombres que se decodifica no se puede demostrar completa**. Siempre queda otra
# codificacion. Reconstruir la conexion si se puede demostrar.
#
# El invariante, que es con lo que se audita esto: **en `argv` no aparece nada
# que venga del `userinfo` ni de la consulta, bajo ninguna codificacion.** A
# `pg_dump`/`pg_restore` van cuatro banderas sueltas —`-h`, `-p`, `-U`, `-d`—
# construidas desde la parte estructural de la URL, y todo lo demas por
# variables `PG*`. Si no viaja una URL, no hay nada que filtrar. Lo fija E77 con
# nueve parametros y la clave en medio, y lo fija en GLOBAL `argv_sin_marca`,
# que corre en los 83 escenarios del arnes.
#
# Por que hacia falta ademas de por la fuga: `deploy.yml:119` se libra de esto
# con `sudo -u postgres` (peer, sin clave); aqui la conexion es por red. Y el
# recorte del log y el de argv son EL MISMO (`partir_url`): cuando eran dos, uno
# cortaba por el ultimo `@` y el otro por el primero, y de
# `spaces:p@ssw0rd@localhost:5433/spaces` salia
# `--dbname=postgresql://spaces@ssw0rd@localhost:5433/spaces` con PGPASSWORD=`p`
# —media contrasena en `ps` y una URL que libpq tampoco entiende—.
#
# Lo que NO cambia: `destino_de_url` y el `base=` que viaja al bucket.
PG_BANDERAS=()
PG_ENV=()
PG_CLAVE=""
if partir_url "$DATABASE_URL"; then
  # Lo unico que puede ir en argv: la parte ESTRUCTURAL. Ni es secreta ni sale
  # de la consulta. Se percent-decodifica porque una bandera de linea de
  # comandos no lleva percent-encoding: `-h` quiere el host, no su codificacion.
  PG_BANDERAS+=(-h "$(decodificar_porciento "$URL_HOST")")
  if [ -n "$URL_PUERTO" ]; then PG_BANDERAS+=(-p "$URL_PUERTO"); fi
  # Sin usuario NO se pasa `-U`, y sin base no se pasa `-d`: una bandera con el
  # valor vacio no es lo mismo que no pasarla —libpq cae al usuario del sistema
  # y a la base con su nombre—, y ahi se pierden las instancias que se
  # autentican por `peer`. Mismo criterio que con PGPASSWORD, mas abajo.
  if [ -n "$URL_USUARIO" ]; then PG_BANDERAS+=(-U "$(decodificar_porciento "$URL_USUARIO")"); fi
  if [ -n "$URL_BASE_NOMBRE" ]; then PG_BANDERAS+=(-d "$(decodificar_porciento "$URL_BASE_NOMBRE")"); fi

  # Un parametro de la consulta sin variable `PG*` para el update EN SECO. Es el
  # precio de la lista blanca y es el precio correcto: la alternativa —dejarlo
  # pasar a argv— es exactamente la fuga que este bloque cierra, y la otra
  # —tragarselo en silencio— cambia como se conecta la instancia sin decirlo.
  # El mensaje nombra el PARAMETRO, nunca su valor.
  if [ -n "$URL_CONSULTA_NO_SOPORTADO" ]; then
    salir "$EX_CONFIG" "ERROR update: DATABASE_URL trae \`$URL_CONSULTA_NO_SOPORTADO\` en la consulta y no hay variable de entorno PG* por la que reenviarlo. Se para SIN tocar nada. Desde el 19/08 la conexion no viaja como URL —en argv seria visible con \`ps\` para cualquier proceso del droplet— asi que un parametro que no se sabe reenviar no se puede honrar sin reabrir esa fuga, y perderlo en silencio cambiaria como se conecta esta instancia. Los que si viajan, medidos uno a uno contra libpq 16: sslmode, sslrootcert, sslcert, sslkey, application_name, options, connect_timeout y target_session_attrs. Si ese parametro no cambia como se conecta, quitalo de DATABASE_URL en $CONF o en $ENV_APP; si si lo cambia, hay que darle su variable PG* en \`env_de_parametro\`. Ojo con las mayusculas: libpq rechaza \`?PASSWORD=\` con «invalid URI query parameter», o sea que una URL asi no ha conectado nunca."
  fi

  if [ "$URL_HAY_CLAVE" = 1 ] && [ -n "$URL_CLAVE_CRUDA" ]; then
    PG_CLAVE="$(decodificar_porciento "$URL_CLAVE_CRUDA")"
  fi
  # La de la consulta manda sobre la del `userinfo`: medido contra un Postgres
  # real con `scram-sha-256` forzado —con `userinfo` mala y consulta buena la
  # conexion entra, y al reves falla la autenticacion—. Elegir la otra
  # arreglaria la fuga a cambio de un respaldo que ya no corre.
  #
  # Con el valor VACIO los dos clientes se SEPARAN, y esto no es un detalle de
  # redaccion: libpq se queda con la vacia de la consulta (y falla la
  # autenticacion), mientras que `pg-connection-string` 2.14.0 —el parser de la
  # app y de `scripts/migrar.mjs`— conserva la del `userinfo`. Las dos medidas
  # el 19/08. Aqui se sigue a libpq, que es quien va a conectar. Lo fija E79.
  if [ "$URL_HAY_CONSULTA_CLAVE" = 1 ]; then
    PG_CLAVE="$URL_CONSULTA_CLAVE"
  fi
  # `sslpassword` —la frase de paso de la llave del certificado de cliente— es
  # credencial igual y sale de la URL igual, pero NO hay por donde reenviarla:
  # libpq no tiene variable de entorno para ella. Medido el 19/08 sobre el
  # binario de `postgres:16-alpine`: dentro de `libpq.so.5.16` estan `PGSSLMODE`,
  # `PGSSLKEY`, `PGSSLCERT` y `PGSSLROOTCERT`, cada una pegada a su palabra clave
  # en la tabla `PQconninfoOptions`, y `PGSSLPASSWORD` **no aparece ni una vez**.
  # Este bloque se escribio primero usandola —es el error facil: parece que tiene
  # que existir, y "funciona" porque una variable que nadie lee tampoco
  # estorba—. Asi que se DESCARTA, y queda dicho en el log: si la llave del
  # cliente esta cifrada, `pg_dump` va a pedir la frase por una consola que no
  # existe, el respaldo fallara y el update se parara en BACKUP VACIO **sin
  # tocar nada** — que es el lado bueno de equivocarse. La salida para esa
  # instancia es dejar esa llave sin cifrar, que es lo que necesita cualquier
  # proceso desatendido. El aviso NO dice el valor: solo que estaba.
  if [ "$URL_HAY_CONSULTA_SSLCLAVE" = 1 ]; then
    registrar "AVISO update: DATABASE_URL trae \`sslpassword\` en la consulta. Se quita de la URL —en argv seria visible con \`ps\` para cualquier proceso del droplet— y NO se puede reenviar: PGSSLPASSWORD no existe en libpq 16 (medido sobre libpq.so.5). Si la llave del certificado de cliente esta cifrada, el respaldo va a fallar y el update se parara antes de tocar nada; la salida es dejar esa llave sin cifrar."
  fi
  # Un `PGPASSWORD` incondicional "por si acaso" seria un error: una variable
  # VACIA no es lo mismo que no definirla —libpq leeria una contrasena vacia en
  # vez de caer a `.pgpass`— y ahi se pierden las instancias que se autentican
  # por `peer`, `trust` o `.pgpass`.
  if [ -n "$PG_CLAVE" ]; then PG_ENV+=("PGPASSWORD=$PG_CLAVE"); fi
  if [ "${#URL_CONSULTA_ENV[@]}" -gt 0 ]; then PG_ENV+=("${URL_CONSULTA_ENV[@]}"); fi
else
  # Falla CERRADO. La alternativa —pasarla entera a `--dbname`— es exactamente
  # la fuga que esta tarea quita, y encima no funcionaria: si aqui no se pudo
  # separar la clave, libpq tampoco va a poder.
  salir "$EX_CONFIG" "ERROR update: no se puede interpretar DATABASE_URL como URL de conexion; base=(url no parseable). No se publica ni un trozo de esa cadena —lo que no se entiende puede ser la contrasena— y sin separarla no se puede respaldar sin dejarla en argv, visible con \`ps\` para cualquier proceso del droplet. Nada se toco. La forma esperada es esquema://[usuario[:clave]@]host[:puerto]/base con la clave PERCENT-ENCODED: %40 por @, %2F por /, %3F por ? y %5C por la barra invertida. Sin codificar cada cliente se rompe con un caracter distinto —libpq corta por el PRIMER @ y no admite / en la clave; el parser de la app y del runner no admite / ? ni #— y este archivo, ademas, lo sourcea bash. Revisa DATABASE_URL en $CONF o en $ENV_APP."
fi

# `pg_dump`/`pg_restore` siempre por aqui: un solo sitio decide como viaja la
# conexion. `$binario` se pasa como argumento para respetar PG_DUMP/PG_RESTORE.
#
# Las variables se exportan DENTRO de un subshell, y las dos formas cortas de
# escribir esto estan las dos MAL:
#   · `env PGPASSWORD="$PG_CLAVE" "$binario" …` deja la asignacion en el ARGV
#     DE `env`, o sea otra vez la contrasena en `ps` — justo la fuga que este
#     bloque existe para cerrar. `export` es un builtin: entra en el entorno del
#     hijo y no aparece en ninguna linea de comandos. Se escribio con `env`
#     mientras se hacia este cambio y **el arnes NO lo vio**: los dobles reciben
#     su propio argv, no el del proceso que los lanza. Esa defensa vive solo
#     aqui, en este comentario — no la quites pensando que algo la comprueba.
#   · exportarlas en el proceso PADRE tampoco: `PGPASSWORD` se quedaria puesta
#     para todo lo que venga despues, incluido `docker run`, que hereda el
#     entorno.
correr_pg() {
  local binario="$1" asignacion
  shift
  (
    for asignacion in ${PG_ENV[@]+"${PG_ENV[@]}"}; do export "$asignacion"; done
    exec "$binario" ${PG_BANDERAS[@]+"${PG_BANDERAS[@]}"} "$@"
  )
}

# ─── Herramientas ──────────────────────────────────────────────────────────
command -v docker >/dev/null 2>&1 || salir "$EX_CONFIG" "ERROR update: no hay \`docker\` en el PATH."
command -v curl >/dev/null 2>&1 || salir "$EX_CONFIG" "ERROR update: no hay \`curl\`. Sin health check no se conmuta: seria actualizar a ciegas."
command -v "$PG_DUMP" >/dev/null 2>&1 || salir "$EX_CONFIG" "ERROR update: no hay \`$PG_DUMP\`. Sin respaldo no se actualiza."
[ -f "$ENV_APP" ] || salir "$EX_CONFIG" "ERROR update: no existe $ENV_APP; el contenedor nuevo naceria sin variables de entorno."

IMAGEN="$REGISTRY/$IMAGEN_NOMBRE:$CANAL"

MODO='(actualiza de verdad)'
if [ "$DRY_RUN" = 1 ]; then MODO='(--dry-run: no se toca nada)'; fi
registrar "── update $MODO · canal=$CANAL · imagen=$IMAGEN · base=$(destino_de_url "$DATABASE_URL")"

# ─── El estado de la decision — ADR 0037 (ver AVISO 7) ─────────────────────
# ESTE BLOQUE VA AQUI ARRIBA A PROPOSITO, y no junto a `guion_huella()` como
# nacio: `leer_estado_y_decision` se llama DOS veces y la primera es en el
# corte de "sin cambios", que esta por encima de la huella. En bash una
# funcion solo existe cuando su definicion YA se ejecuto, asi que dejarla
# abajo daba `command not found` justo en el camino mas frecuente de todos.
#
# Mismo patron que `guion_huella()`, mas abajo: el guion corre POR STDIN, con
# el node y el pg de la MISMA imagen que se va a instalar, por la MISMA red y
# con la MISMA DATABASE_URL que el runner -- si esto lee la base, el runner
# tambien.
# Hace dos cosas en UNA sola conexion -anota lo DISPONIBLE y lee lo que decidio
# el dueno- porque dos guiones sueltos dejarian, entre "escribir" y "leer", la
# misma ventana que `aprobarDigest()` cierra del lado de la app con un UPDATE
# atomico (`apps/web/lib/server/actualizaciones-repo.ts:58-64`).
#
# La decision NO se repite en bash: se importa `decidirActualizacion` de
# `scripts/actualizaciones.mjs` (con sus propias pruebas) DENTRO de este guion
# node. Repetir la regla en dos idiomas es como este mismo archivo se rompio
# antes (el recorte de URL, mas arriba): las dos copias divergen al primer
# cambio y nadie se entera hasta que una instancia hace lo que la otra no
# esperaba.
guion_estado() {
  cat <<'FIN_GUION_ESTADO'
const { Client } = require('pg')
// Los modulos de /app se importan por URL `file://`. Es defensa, NO el
// arreglo de un fallo: `import('/app/scripts/x.mjs')` a secas TAMBIEN
// funciona desde un guion de STDIN -- medido el 21/09: node le da a ese
// guion el padre `<cwd>/[stdin]`, y una ruta absoluta resuelve contra la
// raiz sin problema. La primera version de este comentario decia lo
// contrario, y estaba mal: se midio con `import('C:/...')`, que falla con
// ERR_UNSUPPORTED_ESM_URL_SCHEME porque en Windows `C:` se parsea como
// PROTOCOLO, y se generalizo de ahi a un caso que no era el del codigo.
// Se deja `pathToFileURL` porque es la forma que no depende de la
// plataforma ni de contra que resuelva node un guion sin nombre, y porque
// cuesta una linea; pero que conste que no tapa ningun agujero medido.
const { pathToFileURL } = require('url')
const cli = new Client({ connectionString: process.env.DATABASE_URL })
cli
  .connect()
  .then(async () => {
    const hay = (await cli.query("select to_regclass('public.actualizaciones_instancia') is not null as hay")).rows[0].hay
    if (!hay) {
      // Sentinela para el bloque «2b» de ESTE archivo: sin tabla no hay
      // fila que leer ni escribir. Los nulos viajan como '-', nunca como
      // cadena vacia -- con campos separados por espacios un vacio corre los
      // de la derecha y un lector por posicion devuelve el campo equivocado
      // sin dar error.
      console.log('ESTADO sin-tabla - -')
      await cli.end()
      return
    }
    // Cuenta INFORMATIVA de migraciones pendientes, solo por nombre de
    // archivo -- NO es la cuenta autoritativa (esa compara checksums y orden
    // exacto, y es de migrar.mjs). Si esta corrida no va a actualizar, no
    // puede llamar al runner solo para contar: por eso NO reusa --pendientes.
    let pendientes = null
    try {
      const fs = require('fs')
      const path = require('path')
      const dir = path.join(process.cwd(), 'db', 'migrations')
      // Las `@tipo: datos` NO se cuentan, y esto no es un detalle: `update.sh`
      // llama al runner SIN `--con-datos` a proposito (`scripts/migrar.mjs:7`
      // y `:705`), asi que esas migraciones no se aplican NUNCA por esta via
      // -- tampoco en el alta, que pasa `--instalacion-nueva` y eso no implica
      // `--con-datos`. Contarlas dejaria el numero de la pantalla del dueno
      // permanentemente por encima de cero con nada pendiente de verdad: hoy
      // hay una (`20260731_calendario_meses_cortos.sql`), que es de donde sale
      // el "75 y no 76" de DEMO.
      //
      // El criterio se IMPORTA de `migrar.mjs` en vez de repetirlo: la marca
      // vale solo en la PRIMERA linea, y un filtro por "el archivo contiene la
      // cadena" daria por de datos --y se saltaria en silencio-- justo la
      // migracion que crea `schema_migrations`, que la menciona en su prosa.
      // Si esta imagen no trae el runner (AVISO 1), el import falla y el
      // `catch` de abajo deja la cuenta en null, que es lo correcto: no se
      // afirma lo que no se pudo medir.
      const { tipoDeMigracion } = await import(pathToFileURL('/app/scripts/migrar.mjs').href)
      const archivos = fs
        .readdirSync(dir)
        .filter((f) => f.endsWith('.sql'))
        .filter((f) => tipoDeMigracion(fs.readFileSync(path.join(dir, f), 'utf8')) !== 'datos')
      const hayRegistro = (await cli.query("select to_regclass('public.schema_migrations') is not null as hay")).rows[0].hay
      const aplicadas = hayRegistro
        ? new Set((await cli.query('select archivo from schema_migrations')).rows.map((r) => r.archivo))
        : new Set()
      pendientes = archivos.filter((a) => !aplicadas.has(a)).length
    } catch (e) {
      // Informativo: si no se puede contar, se anota null y se dice en el log
      // de fuera. Mismo criterio que `registradas_de_huella` con la tabla
      // ausente: lo que no se puede saber no se afirma.
      console.error('estado: no se pudo contar migraciones pendientes: ' + e.message)
    }
    // Las NOTAS de la version disponible (pedido del dueno, 2026-10-01): se
    // leen del `novedades.json` de ESTA imagen -la nueva- para que el dueno
    // vea que trae antes de aprobarla. Informativas como la cuenta de arriba,
    // y con una regla mas dura: NUNCA tumban la sonda. Archivo ausente (una
    // imagen anterior), roto o sin la version: null, se dice y se sigue.
    let notas = null
    try {
      const { notasParaVersion, RUTA_NOVEDADES } = await import(pathToFileURL('/app/scripts/actualizaciones.mjs').href)
      notas = notasParaVersion(require('fs').readFileSync(RUTA_NOVEDADES, 'utf8'), process.env.SPACE_OS_VERSION_DISPONIBLE)
      if (!notas) console.error('estado: la imagen no trae notas para ' + process.env.SPACE_OS_VERSION_DISPONIBLE)
    } catch (e) {
      console.error('estado: no se pudieron leer las notas de version: ' + e.message)
    }
    // ¿Existe ya la columna? NO es redundante, y es lo mas caro de esta
    // sonda: corre con la imagen NUEVA contra la base VIEJA -las migraciones
    // de la nueva se aplican al INSTALAR, despues-. La primera `--comprobar`
    // tras publicar la version que crea `notas_disponibles` encontraria la
    // columna sin crear; escribirla a ciegas daria 42703, esta sonda saldria
    // con 9 ("no se pudo leer la tabla") en cada corrida, y la instancia no
    // podria instalar NUNCA la version que trae la columna. Sin columna se
    // escribe lo de siempre; el dueno vera las notas desde la siguiente.
    const conNotas = (
      await cli.query(
        `select exists (select 1 from information_schema.columns
                         where table_schema = 'public' and table_name = 'actualizaciones_instancia'
                           and column_name = 'notas_disponibles') as hay`,
      )
    ).rows[0].hay
    const disponibles = [process.env.SPACE_OS_VERSION_DISPONIBLE || null, process.env.SPACE_OS_DIGEST_DISPONIBLE || null, pendientes]
    // null -> NULL de SQL, nunca `JSON.stringify(null)`: eso guardaria el
    // valor JSON `null` y la columna dejaria de distinguir "sin notas" de
    // "notas que son null". Y se escribe SIEMPRE, tambien null: las notas de
    // la version anterior no pueden quedarse pegadas a la nueva.
    await cli.query(
      `update actualizaciones_instancia
          set version_disponible = $1, digest_disponible = $2,
              migraciones_pendientes = $3, comprobado_en = now()` +
        (conNotas ? ', notas_disponibles = $4::jsonb' : '') +
        `
        where id = true`,
      conNotas ? [...disponibles, notas == null ? null : JSON.stringify(notas)] : disponibles,
    )
    const fila = (
      await cli.query('select modo, digest_instalado, aprobado_digest from actualizaciones_instancia where id = true')
    ).rows[0]
    // D1 (ADR 0054), H1 de la revision del camino B: ¿hay ya alguna
    // organizacion? Solo se AFIRMA si el rol de esta conexion atraviesa la RLS
    // (superusuario o BYPASSRLS, como el migrador de `instancia.env`): un rol
    // sujeto a RLS sin `app.tenant_id` ve CERO filas en `tenants` aunque haya
    // organizaciones -- el modo de fallo de la zona R2, que no da error -- y
    // aqui ese cero se leeria como «primera instalacion» y se saltaria al
    // Dueno. Cualquier duda deja `undefined`, y la regla no aplica.
    let hayOrganizacion
    try {
      const conTabla = (await cli.query("select to_regclass('public.tenants') is not null as hay")).rows[0].hay
      const atraviesa = (
        await cli.query('select (rolsuper or rolbypassrls) as si from pg_roles where rolname = current_user')
      ).rows[0]?.si
      if (conTabla && atraviesa === true) {
        hayOrganizacion = (await cli.query('select exists (select 1 from tenants) as hay')).rows[0].hay
      } else if (!conTabla) {
        hayOrganizacion = false
      }
    } catch (e) {
      console.error('estado: no se pudo saber si hay organizacion: ' + e.message)
    }
    console.log('ESTADO ' + fila.modo + ' ' + (fila.digest_instalado || '-') + ' ' + (fila.aprobado_digest || '-'))
    const { decidirActualizacion } = await import(pathToFileURL('/app/scripts/actualizaciones.mjs').href)
    const d = decidirActualizacion({
      modo: fila.modo,
      corrida: process.env.SPACE_OS_CORRIDA,
      digestInstalado: fila.digest_instalado,
      digestDisponible: process.env.SPACE_OS_DIGEST_DISPONIBLE || null,
      aprobadoDigest: fila.aprobado_digest,
      // D1 (ADR 0054): la regla de la primera instalacion necesita saber si
      // hay contenedor en ESTE host, y eso no lo sabe la base. '1'/'0' lo pone
      // update.sh; cualquier otra cosa es «no se sabe», y entonces la regla
      // no aplica (falla hacia esperar, no hacia instalar).
      hayContenedor:
        process.env.SPACE_OS_HAY_CONTENEDOR === '1'
          ? true
          : process.env.SPACE_OS_HAY_CONTENEDOR === '0'
            ? false
            : undefined,
      hayOrganizacion,
    })
    console.log('DECISION ' + (d.actualizar ? 'si' : 'no') + ' ' + d.motivo)
    await cli.end()
  })
  .catch(async (e) => {
    console.error('estado: ' + e.message)
    await cli.end().catch(() => {})
    process.exit(9)
  })
FIN_GUION_ESTADO
}

# Corre `guion_estado` y deja el resultado en dos variables globales:
#   ESTADO_LINEA    "<modo> <digest_instalado> <aprobado_digest>" (vacia si
#                   la sonda no se pudo correr)
#   DECISION_LINEA  "<si|no> <motivo>" (vacia si ESTADO_LINEA es sin-tabla, o
#                   si el guion no llego a decidir)
# Devuelve != 0 si la sonda no se pudo correr. El bloque «2b», mas abajo,
# se COMPORTA igual que con sin-tabla -si la base no se puede leer aqui,
# tampoco va a poder el respaldo tres pasos mas adelante, y ese es el error
# que hay que ver: este guion no se adelanta a inventar uno propio-, pero lo
# DICE distinto en el log, porque "no existe" es un hecho medido y "no se
# pudo leer" es no saber nada.
ESTADO_LINEA=''
DECISION_LINEA=''
leer_estado_y_decision() {
  local salida codigo=0
  export SPACE_OS_CORRIDA="$CORRIDA"
  export SPACE_OS_VERSION_DISPONIBLE="$VERSION_NUEVA"
  export SPACE_OS_DIGEST_DISPONIBLE="$DIGEST_NUEVO"
  # D1 (ADR 0054) · la primera instalacion. La base no puede distinguir «nunca
  # se instalo nada» de «se instalo y el registro se perdio»: los dos dejan
  # `digest_instalado` vacio. El host si: si no hay contenedor `space-os`, no
  # hay nada corriendo que una actualizacion no aprobada pudiera pisar. Las dos
  # condiciones juntas -- vacio en la base Y sin contenedor -- son lo que el
  # dueno llamo «la primera instalacion procede sola» (04/12). Hasta esa fecha
  # una instancia nueva en modo `aprobacion` esperaba una aprobacion que nadie
  # podia dar, porque la aplicacion para darla no estaba levantada.
  #
  # Y «no hay» tiene que ser medido (H3, revision 04/12): `ID_ACTUAL` sale de
  # un `docker inspect … || true`, y vacio puede ser tambien «Docker no
  # contesto». Leer eso como 0 era la mitad de «primera instalacion» en una
  # instancia que podia estar sirviendo. Vacio = no se sabe, y
  # `decidirActualizacion` no procede.
  if [ -n "$ID_ACTUAL" ]; then
    export SPACE_OS_HAY_CONTENEDOR=1
  else
    SPACE_OS_HAY_CONTENEDOR="$(contenedor_en_host "$CONTENEDOR")"
    export SPACE_OS_HAY_CONTENEDOR
  fi
  salida="$(guion_estado | docker run --rm --interactive \
    --network "$RED_MIGRACION" --env DATABASE_URL \
    --env SPACE_OS_CORRIDA --env SPACE_OS_VERSION_DISPONIBLE --env SPACE_OS_DIGEST_DISPONIBLE \
    --env SPACE_OS_HAY_CONTENEDOR \
    "$IMAGEN" node 2>&1)" || codigo=$?
  if [ "$codigo" -ne 0 ]; then
    printf '%s\n' "$salida" >>"$LOG"
    return 1
  fi
  ESTADO_LINEA="$(printf '%s\n' "$salida" | sed -n 's/^ESTADO //p' | tail -n1)"
  [ -n "$ESTADO_LINEA" ] || { printf '%s\n' "$salida" >>"$LOG"; return 1; }
  DECISION_LINEA="$(printf '%s\n' "$salida" | sed -n 's/^DECISION //p' | tail -n1)"
}


# ─── Identidad de la imagen ────────────────────────────────────────────────
# Se compara el Id local (el digest de la configuracion de la imagen) y no el
# RepoDigest, porque el Id existe SIEMPRE en los dos lados —el de la imagen
# recien jalada y el de la que corre el contenedor— aunque la etiqueta se haya
# movido o la imagen vieja se haya quedado sin etiqueta. El RepoDigest se
# guarda igual, que es el que sirve para volver a jalarla a mano.
id_de_imagen()   { docker image inspect --format '{{.Id}}' "$1" 2>/dev/null || true; }
digest_de_imagen(){ docker image inspect --format '{{if .RepoDigests}}{{index .RepoDigests 0}}{{end}}' "$1" 2>/dev/null || true; }
id_del_contenedor(){ docker inspect --format '{{.Image}}' "$1" 2>/dev/null || true; }
# Si existe un contenedor con ESE nombre exacto: imprime 1 o 0, o NADA si no
# se pudo preguntar. `docker inspect` sale 1 tanto si el contenedor no existe
# como si Docker no contesta; `docker ps -a` sale 0 con la lista vacia en el
# primer caso y != 0 en el segundo. Esa diferencia es la de «no hay» frente a
# «no se sabe» (H3, revision del 04/12).
contenedor_en_host() {
  local ids
  ids="$(docker ps -a --filter "name=^/$1\$" --format '{{.ID}}' 2>/dev/null)" || return 0
  if [ -n "$ids" ]; then printf '1'; else printf '0'; fi
}
version_de_imagen() {
  docker image inspect --format '{{range .Config.Env}}{{println .}}{{end}}' "$1" 2>/dev/null \
    | sed -n 's/^SPACE_OS_VERSION=//p' | head -n1
}

ID_ACTUAL="$(id_del_contenedor "$CONTENEDOR")"

# ─── 6 · Health check (la definicion) ──────────────────────────────────────
salud() {
  local i codigo_http
  for i in $(seq 1 "$SALUD_INTENTOS"); do
    # `-w '%{http_code}'` YA imprime un codigo pase lo que pase —000 si no hubo
    # respuesta—, asi que el `|| echo 000` que habia aqui pegaba un SEGUNDO
    # codigo detras del primero. Con un fallo de conexion solo se veia feo en el
    # log ("intento 1/5 -> 000000"); pero con un curl que alcanza a leer el 200 y
    # LUEGO sale != 0 —un `--max-time` agotado a mitad del cuerpo, un contenedor
    # recien arrancado y lento— la variable valia "200000", no casaba con "200",
    # y esta linea es la que gobierna si se restaura la base: un release SANO
    # acababa tirado por un `pg_restore` que ademas pierde lo escrito desde el
    # respaldo. Por eso la salida y el codigo de salida se recogen POR SEPARADO:
    # lo que curl imprimio es el valor, y si no imprimio nada, 000.
    codigo_http="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$SALUD_URL" 2>/dev/null)" || true
    case "$codigo_http" in ''|*[!0-9]*) codigo_http=000 ;; esac
    if [ "$codigo_http" = "200" ]; then
      registrar "6 · salud: 200 en el intento $i/$SALUD_INTENTOS"
      return 0
    fi
    registrar "6 · salud: intento $i/$SALUD_INTENTOS -> $codigo_http"
    if [ "$i" -lt "$SALUD_INTENTOS" ]; then sleep "$SALUD_ESPERA"; fi
  done
  return 1
}

# ─── --recrear: el MISMO contenedor, con el app.env de hoy (ADR 0054) ──────
# Un contenedor lee su `--env-file` AL CREARSE. Editar `app.env` --encender el
# correo, cambiar la paleta, poner Google-- no cambia NADA hasta recrearlo, y
# hasta el 2026-12-04 no habia forma soportada de hacerlo: el manual mandaba a
# un `docker rm -f` + `docker run` escrito a mano, sin salud y sin vuelta
# atras, con las opciones del contenedor copiadas de memoria (H8).
#
# Lo que hace, y lo que NO, a proposito:
#   · la MISMA imagen que corre (o la anotada en `version-actual` si el
#     contenedor ya no existe). Nada de pull: recrear no es actualizar, y
#     mezclarlo haria que un cambio de configuracion trajera una version que
#     nadie aprobo;
#   · ni respaldo, ni migraciones, ni la tabla del ADR 0037: la base no se
#     toca, asi que no hay nada que respaldar ni que deshacer en ella;
#   · el contenedor viejo se APARTA (rename), no se borra, igual que en 5b: si
#     el nuevo no contesta 200, vuelve el de antes -- con el app.env de ANTES,
#     porque es el que leyo al crearse --, y se dice con codigo 4.
if [ "$RECREAR" = 1 ]; then
  ANTERIOR_RECREAR="${CONTENEDOR}-anterior"
  # H7 (revision 04/12): un `-anterior` que ya esta aqui no es basura. Tras un
  # update que acabo en 5 (vuelta atras a medias) o en 7, puede ser JUSTO el
  # contenedor bueno, y el mensaje de ese update manda a renombrarlo a mano.
  # Mas abajo hay un `docker rm -f` sobre ese nombre: se para ANTES. Si Docker
  # no contesta, tampoco se sigue -- el `stop` de mas abajo fallaria igual.
  case "$(contenedor_en_host "$ANTERIOR_RECREAR")" in
    0) ;;
    1) salir "$EX_CONFIG" "ERROR update --recrear: existe $ANTERIOR_RECREAR. Lo deja un update que no termino bien (codigo 5 o 7) y puede ser el contenedor BUENO. --recrear lo borraria. Mira cual sirve (docker ps -a; docker logs $ANTERIOR_RECREAR) y sigue el mensaje de aquel update; cuando $ANTERIOR_RECREAR ya no haga falta, borralo (docker rm $ANTERIOR_RECREAR) y repite. Nada se toco." ;;
    *) salir "$EX_CONFIG" "ERROR update --recrear: Docker no contesta (docker ps -a fallo). Nada se toco." ;;
  esac
  if [ -n "$ID_ACTUAL" ]; then
    IMAGEN_RECREAR="$ID_ACTUAL"
  else
    # El `|| true` no es adorno: con `set -Eeuo pipefail` un `sed` sobre un
    # `version-actual` que no existe sale 2 y TUMBA la asignacion, y el guion
    # moria con un 2 mudo (el codigo de migracion) en vez de decir que no hay
    # nada que recrear. Lo cazo E166 en la primera corrida en verde.
    IMAGEN_RECREAR="$(sed -n 's/^id=//p' "$DIR_ESTADO/version-actual" 2>/dev/null | head -n1 || true)"
    if [ -z "$IMAGEN_RECREAR" ] || [ -z "$(id_de_imagen "$IMAGEN_RECREAR")" ]; then
      salir "$EX_CONFIG" "ERROR update --recrear: no hay contenedor $CONTENEDOR ni una imagen anotada en $DIR_ESTADO/version-actual que exista en este host. No hay nada que recrear. Si esta maquina es nueva, corre update.sh sin banderas. Si es una restauracion o mudanza (la base viene de otro host y ya trae una version anotada), update.sh sin banderas NO levanta nada: sigue la guia docs/evidencias/30-mudar-g500-a-droplet-limpio-20261104.md. Nada se toco."
    fi
  fi
  if [ "$DRY_RUN" = 1 ]; then
    salir "$EX_OK" "--recrear --dry-run: recrearia $CONTENEDOR con la imagen $IMAGEN_RECREAR, leyendo $ENV_APP. No se toco nada."
  fi
  read -r -a opciones_app <<<"$DOCKER_OPCIONES_APP"
  docker rm -f "$ANTERIOR_RECREAR" >/dev/null 2>&1 || true
  APARTADO=0
  if [ -n "$ID_ACTUAL" ]; then
    registrar "R · --recrear: parando $CONTENEDOR y apartandolo como $ANTERIOR_RECREAR"
    # A partir de aqui la instancia NO responde, como en 5b.
    docker stop "$CONTENEDOR" >/dev/null 2>&1 || true
    if docker rename "$CONTENEDOR" "$ANTERIOR_RECREAR" 2>&1 | eco; then
      APARTADO=1
    else
      # Sin apartarlo no puede nacer otro con su nombre. Se vuelve a arrancar
      # tal cual y se para aqui: mejor sin el cambio que sin servicio.
      docker start "$CONTENEDOR" >/dev/null 2>&1 || true
      salir "$EX_CONFIG" "ERROR update --recrear: no se pudo apartar $CONTENEDOR como $ANTERIOR_RECREAR; se volvio a arrancar tal como estaba, asi que sigue SIN leer el app.env nuevo. Nada mas se toco."
    fi
  fi
  registrar "R · levantando $CONTENEDOR con la imagen $IMAGEN_RECREAR y $ENV_APP"
  salida_run="$(mktemp)"
  codigo=0
  NUEVO_RECREAR=""
  docker run --detach --name "$CONTENEDOR" --restart unless-stopped \
    --env-file "$ENV_APP" "${opciones_app[@]}" "$IMAGEN_RECREAR" >"$salida_run" 2>&1 || codigo=$?
  eco <"$salida_run"
  if [ "$codigo" -eq 0 ]; then
    NUEVO_RECREAR="$(tail -n1 "$salida_run" | tr -d '\r' | tr -d '[:space:]')"
  fi
  rm -f "$salida_run"
  if [ "$codigo" -eq 0 ] && salud; then
    docker rm -f "$ANTERIOR_RECREAR" >/dev/null 2>&1 || true
    salir "$EX_OK" "OK: recreado $CONTENEDOR con la misma imagen; ya lee el $ENV_APP de ahora."
  fi
  registrar "R · VUELTA ATRAS: el contenedor recreado no contesta 200 en $SALUD_URL. Lo mas probable es un valor del $ENV_APP recien editado."
  # Por ID, como en el paso 7: el nombre puede llevarlo todavia el viejo.
  if [ -n "$NUEVO_RECREAR" ]; then
    docker logs --tail 30 "$NUEVO_RECREAR" 2>&1 | eco || true
    docker rm -f "$NUEVO_RECREAR" >/dev/null 2>&1 || true
  fi
  if [ "$APARTADO" != 1 ]; then
    salir "$EX_VUELTA_FALLO" "RECREAR FALLIDO SIN VUELTA ATRAS: no habia contenedor anterior que devolver. La instancia queda SIN servicio. Corrige $ENV_APP y repite update.sh --recrear."
  fi
  # La vuelta atras se MIDE con la misma salud: «vuelve el de antes» no se
  # afirma por haber corrido `docker start`.
  if docker rename "$ANTERIOR_RECREAR" "$CONTENEDOR" 2>&1 | eco \
     && docker start "$CONTENEDOR" >/dev/null 2>&1 \
     && salud; then
    salir "$EX_VUELTA_OK" "VUELTA ATRAS OK tras --recrear: el contenedor de antes vuelve a servir, con el app.env de ANTES (un contenedor lee el --env-file al crearse). El $ENV_APP editado NO esta en uso: corrigelo y repite update.sh --recrear."
  fi
  salir "$EX_VUELTA_FALLO" "VUELTA ATRAS A MEDIAS tras --recrear: ni el contenedor recreado ni el de antes contestan 200. Para intentarlo a mano: docker rename $ANTERIOR_RECREAR $CONTENEDOR && docker start $CONTENEDOR. Una persona tiene que mirar esto."
fi

# ─── El pull, con reintentos y espera creciente ────────────────────────────
# La red de un droplet parpadea y un registry devuelve un 500 de vez en cuando;
# eso no puede dejar a una instancia sin actualizar. Y el pull es el ultimo
# sitio donde rendirse sale GRATIS: aqui todavia no hay respaldo, ni contenedor
# parado, ni una sola sentencia contra la base. Por eso los reintentos viven en
# este paso y no mas abajo — abajo, en las migraciones, el limite es CERO.
# Entra al registro antes de jalar. El token va por la ENTRADA ESTANDAR y nunca
# como argumento: `--password` lo dejaria en `ps` y en el historial. Misma
# disciplina que `release.yml:241-242`.
#
# Si no hay token se sigue sin login, a proposito: un registro publico no lo
# necesita, y obligarlo romperia ese caso sin ganar nada. Lo que NO se hace es
# fallar aqui -- si el registro exige credencial, el `docker pull` de abajo dira
# exactamente eso.
registro_login() {
  local host="${REGISTRY%%/*}"
  [ -n "$REGISTRY_TOKEN" ] || { registrar "   registro: sin token, se jala sin autenticar"; return 0; }
  if printf '%s' "$REGISTRY_TOKEN"        | docker login "$host" --username "$REGISTRY_TOKEN" --password-stdin >/dev/null 2>&1; then
    registrar "   registro: autenticado en $host"
  else
    registrar "   AVISO: docker login en $host fallo; el pull dira si hacia falta"
  fi
}

pull_una_vez() {
  if [ "$SIMULAR_FALLO_PULL" = 1 ]; then
    registrar "   simulacion: el pull falla a proposito (--simular-fallo-pull); ni se llama a docker."
    return 1
  fi
  docker pull "$IMAGEN" 2>&1 | eco
}

pull_con_reintentos() {
  local esperas espera i=0 n
  read -r -a esperas <<<"$PULL_ESPERAS"
  n=${#esperas[@]}
  if pull_una_vez; then return 0; fi
  while [ "$i" -lt "$n" ]; do
    espera="${esperas[$i]}"
    i=$((i + 1))
    registrar "1 · el pull no llego; reintento $i/$n dentro de $espera s"
    sleep "$espera"
    if pull_una_vez; then
      registrar "1 · pull OK en el reintento $i/$n"
      return 0
    fi
  done
  return 1
}

registrar "1 · pull $IMAGEN"
registro_login
if ! pull_con_reintentos; then
  # "Se queda como estaba" es literal, y se comprueba contando llamadas en
  # `pruebas-update.sh` (E33/E34): ni pg_dump, ni runner, ni `docker run`.
  salir "$EX_CONFIG" "ERROR update: fallo el \`docker pull\` de $IMAGEN, y tampoco llego en los intentos siguientes (esperas de ${PULL_ESPERAS:-ninguna} s). La instancia se queda EXACTAMENTE como estaba: no se respaldo, no se migro y no se toco el contenedor."
fi

ID_NUEVO="$(id_de_imagen "$IMAGEN")"
[ -n "$ID_NUEVO" ] || salir "$EX_CONFIG" "ERROR update: el pull dijo que si pero la imagen $IMAGEN no esta. Nada que hacer."
DIGEST_NUEVO="$(digest_de_imagen "$IMAGEN")"
VERSION_NUEVA="$(version_de_imagen "$IMAGEN")"
[ -n "$VERSION_NUEVA" ] || VERSION_NUEVA="$CANAL"

if [ -n "$ID_ACTUAL" ] && [ "$ID_ACTUAL" = "$ID_NUEVO" ]; then
  # ADR 0037: ANOTAR antes de salir. Este es el camino NORMAL -una instancia al
  # dia lo toma en las 95 corridas de cada 96-, y saliendo sin pasar por la
  # sonda `comprobado_en` no se movia nunca: la pantalla del dueno diria
  # "comprobado hace tres dias" teniendo un cron cada cuarto de hora, y quien
  # lo leyera concluiria que el actualizador esta roto. Que es justo lo que la
  # pantalla existe para descartar.
  #
  # El corte NO se mueve, se anota ANTES de el: bajarlo cambiaria el camino de
  # TODAS las corridas, y no hay nada que arreglar en ese camino. Aqui la
  # sonda solo escribe lo disponible; su veredicto se ignora a proposito,
  # porque con el mismo id no hay nada que decidir.
  #
  # Y EL `--dry-run` NO ANOTA, que es la unica razon de este guard: la sonda
  # hace un `update … set comprobado_en = now()`, o sea que ESCRIBE en la
  # base, y la cabecera promete que `--dry-run` no toca nada. El bloque de
  # `--dry-run` sale mas abajo que este corte, asi que sin este `if` una
  # instancia al dia lo estrenaria escribiendo. Mismo criterio que el AVISO 6
  # con el reporte al padre: el `--dry-run` no reporta, porque dejar una fila
  # en el panel tambien es tocar algo.
  if [ "$DRY_RUN" = 1 ]; then
    registrar "   --dry-run: no se anota la comprobacion en actualizaciones_instancia (escribir es tocar)."
  elif ! leer_estado_y_decision; then
    registrar "   actualizaciones_instancia: no se pudo anotar la comprobacion (el mensaje de arriba es de la sonda). No cambia nada de esta corrida: no hay version nueva que instalar."
  fi
  salir "$EX_OK" "sin cambios: la instancia ya corre $VERSION_NUEVA ($ID_NUEVO)."
fi
if [ -z "$ID_ACTUAL" ]; then
  registrar "2 · no hay contenedor '$CONTENEDOR' corriendo: no habra a donde volver si la salud falla."
else
  registrar "2 · hay version nueva: $ID_ACTUAL -> $ID_NUEVO ($VERSION_NUEVA)"
fi

# ─── El runner de migraciones, dentro de la imagen nueva ───────────────────
# Si la imagen lo trae, se usa el suyo; si no, se monta el de la instancia.
# Ver AVISO 1 de la cabecera.
montaje_runner=()
if docker run --rm "$IMAGEN" node -e 'process.exit(require("fs").existsSync("/app/scripts/migrar.mjs") ? 0 : 1)' >/dev/null 2>&1; then
  registrar "   runner: el de la imagen (/app/scripts/migrar.mjs)"
else
  [ -f "$RUNNER_MIGRACIONES" ] || salir "$EX_CONFIG" "ERROR update: la imagen no trae /app/scripts/migrar.mjs y tampoco hay copia en $RUNNER_MIGRACIONES. Sin runner no se migra, y sin migrar no se conmuta."
  montaje_runner=(--volume "$RUNNER_MIGRACIONES:/app/scripts/migrar.mjs:ro")
  registrar "   runner: montado desde $RUNNER_MIGRACIONES (la imagen no lo trae; ver AVISO 1)"
fi

# Corre `migrar.mjs` en un contenedor EFIMERO de la imagen nueva. Las
# migraciones que aplica son las de la imagen, no las del disco de la
# instancia: en el servidor de una instancia no hay repo clonado.
correr_runner() {
  docker run --rm \
    --network "$RED_MIGRACION" \
    --env DATABASE_URL \
    "${montaje_runner[@]}" \
    "$IMAGEN" node scripts/migrar.mjs "$@"
}

# ─── La huella de la base — ver AVISO 3 ────────────────────────────────────
# Se ejecuta con el `node` y el `pg` de la MISMA imagen, por la MISMA red y con
# la MISMA DATABASE_URL que el runner: si esto lee la base, el runner tambien.
# El guion va por STDIN y no por `-e` ni por un montaje: asi no hay comillas que
# escapar ni rutas del anfitrion que existan dentro del contenedor.
guion_huella() {
  cat <<'FIN_GUION_HUELLA'
const { Client } = require('pg')
const cli = new Client({ connectionString: process.env.DATABASE_URL })
// Todo lo que una migracion puede cambiar y el trafico normal de la app no:
// columnas (y sus DEFAULT), indices, restricciones, politicas RLS y funciones.
// Un `insert` de la version anterior sirviendo NO mueve ninguna de las cinco.
const SQL_ESQUEMA = `
  select coalesce(md5(string_agg(t, chr(10) order by t)), 'vacia') as h from (
    select 'c:'||table_schema||'.'||table_name||'.'||column_name||':'||data_type
           ||':'||coalesce(column_default,'') as t
      from information_schema.columns
     where table_schema not in ('pg_catalog','information_schema')
    union all
    select 'i:'||schemaname||'.'||indexname||':'||indexdef from pg_indexes
     where schemaname not in ('pg_catalog','information_schema')
    union all
    select 'k:'||n.nspname||'.'||cl.relname||':'||co.conname||':'||pg_get_constraintdef(co.oid)
      from pg_constraint co
      join pg_class cl on cl.oid = co.conrelid
      join pg_namespace n on n.oid = cl.relnamespace
     where n.nspname not in ('pg_catalog','information_schema')
    union all
    select 'p:'||schemaname||'.'||tablename||':'||policyname||':'
           ||coalesce(qual,'')||':'||coalesce(with_check,'')
      from pg_policies
     where schemaname not in ('pg_catalog','information_schema')
    union all
    select 'f:'||n.nspname||'.'||p.proname||':'||md5(coalesce(p.prosrc,''))
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname not in ('pg_catalog','information_schema')
  ) s`
const SQL_REGISTRO = `
  select count(*)::int as n,
         coalesce(md5(string_agg(archivo||':'||checksum, chr(10) order by archivo)), 'vacia') as h
    from schema_migrations`
cli
  .connect()
  .then(async () => {
    const esquema = (await cli.query(SQL_ESQUEMA)).rows[0].h
    // La tabla puede no existir (instalacion nueva, o imagen sin
    // 20260812_schema_migrations.sql): eso no es un error, es un dato.
    const hay = (await cli.query("select to_regclass('public.schema_migrations') is not null as hay")).rows[0].hay
    let registro = 'sin-tabla'
    let cuantas = -1
    if (hay) {
      const r = (await cli.query(SQL_REGISTRO)).rows[0]
      registro = r.h
      cuantas = r.n
    }
    // Una sola linea, con marca al principio: la lee `huella_base()` treinta
    // lineas mas arriba, en ESTE archivo. No es prosa de otro programa.
    console.log('HUELLA ' + esquema + ' ' + registro + ' ' + cuantas)
    await cli.end()
  })
  .catch(async (e) => {
    console.error('huella: ' + e.message)
    await cli.end().catch(() => {})
    process.exit(9)
  })
FIN_GUION_HUELLA
}

# Imprime "<huella_esquema> <huella_registro> <filas_de_schema_migrations>".
# Devuelve != 0 y no imprime nada si la base no se pudo leer.
huella_base() {
  local salida codigo=0 linea
  salida="$(guion_huella | docker run --rm --interactive \
    --network "$RED_MIGRACION" --env DATABASE_URL "$IMAGEN" node 2>&1)" || codigo=$?
  if [ "$codigo" -ne 0 ]; then
    printf '%s\n' "$salida" >>"$LOG"
    return 1
  fi
  linea="$(printf '%s\n' "$salida" | sed -n 's/^HUELLA //p' | tail -n1)"
  [ -n "$linea" ] || { printf '%s\n' "$salida" >>"$LOG"; return 1; }
  printf '%s' "$linea"
}

# Tercer campo de la huella: filas de `schema_migrations`, o -1 si no hay tabla.
registradas_de_huella() { printf '%s' "$1" | awk '{print $3}'; }

# ─── Marcar instalado tras un update real — ADR 0037 ───────────────────────
# Mismo patron otra vez. Se llama UNA sola vez, al cerrar con salud -- nunca
# junto a `leer_estado_y_decision()`: si se escribiera ahi y la migracion o la
# salud fallaran despues, esta tabla afirmaria una version que no quedo
# sirviendo. Limpia `aprobado_digest` de paso: la aprobacion ya se cumplio.
guion_instalado() {
  cat <<'FIN_GUION_INSTALADO'
const { Client } = require('pg')
const cli = new Client({ connectionString: process.env.DATABASE_URL })
cli
  .connect()
  .then(async () => {
    // LA TABLA PUEDE HABER APARECIDO —o seguir sin aparecer— DESPUES de que
    // el bloque 2b mirara. Se pregunta AQUI, en la misma conexion en la que
    // se escribiria, y no con una sonda aparte: una segunda sonda seria otro
    // contenedor efimero y, sobre todo, otra ventana entre "leer" y
    // "escribir" -- exactamente la que `aprobarDigest()` cierra del lado de
    // la app con un UPDATE atomico. Que la tabla falte NO es un error: es el
    // estado normal de una instancia con una imagen anterior a la migracion
    // que la crea, y el que llama lo distingue por esta palabra.
    const hay = (await cli.query("select to_regclass('public.actualizaciones_instancia') is not null as hay")).rows[0].hay
    if (!hay) {
      console.log('INSTALADO sin-tabla')
      await cli.end()
      return
    }
    await cli.query(
      `update actualizaciones_instancia
          set version_instalada = $1, digest_instalado = $2, aprobado_digest = null,
              actualizado_en = now()
        where id = true`,
      [process.env.SPACE_OS_VERSION_DISPONIBLE || null, process.env.SPACE_OS_DIGEST_DISPONIBLE || null],
    )
    console.log('INSTALADO ok')
    await cli.end()
  })
  .catch(async (e) => {
    console.error('instalado: ' + e.message)
    await cli.end().catch(() => {})
    process.exit(9)
  })
FIN_GUION_INSTALADO
}

marcar_instalado() {
  local salida codigo=0
  export SPACE_OS_VERSION_DISPONIBLE="$VERSION_NUEVA"
  export SPACE_OS_DIGEST_DISPONIBLE="$DIGEST_NUEVO"
  salida="$(guion_instalado | docker run --rm --interactive \
    --network "$RED_MIGRACION" --env DATABASE_URL \
    --env SPACE_OS_VERSION_DISPONIBLE --env SPACE_OS_DIGEST_DISPONIBLE \
    "$IMAGEN" node 2>&1)" || codigo=$?
  printf '%s\n' "$salida" >>"$LOG"
  if [ "$codigo" -ne 0 ]; then
    registrar "   AVISO: no se pudo anotar version_instalada/digest_instalado en actualizaciones_instancia ($salida). La instancia SI quedo actualizada; solo fallo el registro para la pantalla del dueno."
    return 0
  fi
  # SIN TABLA NO ES UN FALLO, y por eso no sale por el AVISO de arriba: una
  # instancia con una imagen anterior a la migracion que crea la tabla se
  # actualiza como siempre, y decirle "AVISO: no se pudo anotar" a cada
  # corrida de toda esa parte de la flota es ruido, y el ruido se aprende a
  # ignorar. Se dice lo que paso, que es otra cosa.
  case "$salida" in
    *'INSTALADO sin-tabla'*)
      registrar "   actualizaciones_instancia sigue sin existir tras migrar: no hay donde anotar lo instalado, y no es un error (imagen anterior a esa migracion)." ;;
  esac
}

# ─── --dry-run: mira y cuenta ──────────────────────────────────────────────
if [ "$DRY_RUN" = 1 ]; then
  # `--pendientes` lista y no aplica (`scripts/migrar.mjs:598-604`): es la
  # unica forma de contar migraciones pendientes sin escribir en la base.
  salida_seca="$(mktemp)"
  codigo=0
  correr_runner --pendientes >"$salida_seca" 2>&1 || codigo=$?
  eco <"$salida_seca"
  # ESTE `sed` si lee la prosa del runner, y se queda a proposito: aqui el
  # numero es DECORADO de una linea de log, no decide nada. Si la redaccion de
  # `migrar.mjs` cambia, el peor caso es que el log diga "? migraciones
  # pendientes" — no que se deje de restaurar una base. La cuenta que SI decide
  # (la del update real) no pasa por aqui: ver AVISO 3.
  pendientes="$(sed -n 's/^\([0-9][0-9]*\) pendientes.*/\1/p' "$salida_seca" | tail -n1)"
  rm -f "$salida_seca"
  case "$codigo" in
    0) registrar "pull $VERSION_NUEVA -> ${pendientes:-?} migraciones pendientes. Nada se toco: --dry-run." ;;
    3) salir "$EX_HISTORIA" "pull $VERSION_NUEVA -> el registro de la base y las migraciones de la imagen NO cuentan la misma historia (arriba, con los dos checksums). Un update real se negaria. Nada se toco." ;;
    *) salir "$EX_CONFIG" "pull $VERSION_NUEVA -> el runner no pudo ni listar (codigo $codigo). El mensaje de arriba es suyo y dice que hacer. Nada se toco." ;;
  esac
  salir "$EX_OK" "--dry-run terminado. Ni base, ni contenedor, ni respaldo: nada cambio."
fi

# ─── 2b · La decision de actualizar — ADR 0037 (ver AVISO 7) ───────────────
# `CORRIDA` NO se fija aqui: viene de mas arriba, junto al parseo, porque el
# corte de "sin cambios" tambien la necesita para anotar.

HAY_TABLA_ACTUALIZACIONES=0
# POR QUE no se pudo consultar la tabla. Son DOS causas y el log no puede
# confundirlas: "no existe" es un hecho que la sonda MIDIO -`to_regclass`
# devolvio null-, mientras que "no se pudo leer" es no saber nada: la base
# puede estar caida, la credencial mala o la red rota, y la tabla existir
# perfectamente. Afirmar "no existe todavia" en ese caso manda a quien lee el
# log a buscar una migracion que no falta. Es el mismo vicio que este archivo
# ya corrigio el 20/08 con "La base NO se vacio": lo que no se midio, no se
# afirma.
AI_CAUSA=ausente
if ! leer_estado_y_decision; then
  AI_CAUSA=ilegible
  ESTADO_LINEA='sin-tabla - -'
fi

AI_MODO="$(printf '%s' "$ESTADO_LINEA" | awk '{print $1}')"
if [ "$AI_MODO" = 'sin-tabla' ]; then
  if [ "$AI_CAUSA" = ilegible ]; then
    registrar "2b · actualizaciones_instancia: NO SE PUDO LEER la base; el mensaje de arriba es de la sonda. No se sabe si la tabla existe, asi que no se afirma. Se sigue con el comportamiento de antes del ADR 0037."
  else
    # QUE LA TABLA NO EXISTA NO ES UN ERROR, ES UN DATO (AVISO 7): una
    # instancia con una imagen anterior a esta migracion no la tiene, y el
    # comportamiento es EL DE HOY. Sin esto, desplegar esta tarea pararia a
    # media flota en seco el dia que jalara la imagen nueva.
    registrar "2b · actualizaciones_instancia no existe todavia en esta instancia: se actualiza como antes del ADR 0037."
  fi
  if [ "$CORRIDA" = comprobar ]; then
    # UNA BASE ILEGIBLE NO SALE EN VERDE. Decision del dueno, 2026-09-22, con
    # el coste delante: hasta 96 salidas con error al dia mientras el problema
    # dure.
    #
    # OJO CON COMO SE DESCRIBIO ESE COSTE, corregido en la revision final del
    # 22/09: el dueno lo acepto como "hasta 96 correos al dia", y por correo NO
    # llega ninguno. Cron manda correo por la SALIDA, no por el codigo de
    # salida, y las dos lineas de /etc/cron.d/space-os-update redirigen stdout
    # y stderr a cron.log; tampoco hay MAILTO. El aviso llega igual y por la
    # via que este proyecto ya mira: `reportar_a_flota` (FLOTA_CODIGO, mas
    # arriba en este mismo archivo) corre en CADA `salir()` y entrega el codigo
    # al panel del padre. El comportamiento no cambia; lo que cambia es donde
    # hay que ir a mirarlo.
    # Hasta esta ronda salia con `EX_OK`, y eso es lo que estaba mal: con un
    # cron cada 15 minutos, una base que no responde daba 96 VERDES al dia y
    # el unico proceso que lo sabia cada cuarto de hora era justo el que se
    # callaba. Nadie se enteraria hasta la corrida de las 4:17.
    #
    # El codigo NO se inventa: `EX_CONFIG` es el que este mismo guion ya usa
    # cuando no puede leer la base -- la huella, en `:2317`, aborta con 1 y
    # con el mismo argumento ("sin punto de partida no se puede decidir"). Y
    # la fila del 1, en las dos tablas, ya listaba "no se pudo leer la huella
    # de la base". Este caso es ese caso.
    #
    # Y NO SE DICE "nada se toco": la sonda fallo a mitad y desde fuera no se
    # sabe si llego a escribir antes de caerse. Lo que si se sabe es lo que
    # NO se toco.
    if [ "$AI_CAUSA" = ilegible ]; then
      salir "$EX_CONFIG" "ERROR update (--comprobar): NO SE PUDO LEER actualizaciones_instancia; el mensaje de arriba es de la sonda. Esto ya no sale con 0 a proposito: con un cron cada 15 minutos una base que no responde daria 96 corridas en verde al dia y nadie se enteraria hasta la madrugada. Mismo codigo y mismo criterio que cuando no se puede leer la huella de la base. No consta si la sonda alcanzo a escribir algo antes de fallar; lo que seguro NO se toco es el respaldo, el contenedor y los datos de negocio."
    fi
    # Sin tabla es otra cosa: ahi la sonda SI contesto, y contesto un hecho
    # -no existe-. Eso no es un fallo, es el estado normal de una instancia
    # con una imagen anterior a la migracion, y sale con 0.
    salir "$EX_OK" "--comprobar: actualizaciones_instancia no existe todavia, asi que no hay nada que anotar ni que aprobar. No se toca nada; la corrida programada de las 4:17 sigue actualizando como siempre."
  fi
  # CORRIDA=programada y sin tabla: se sigue de largo, sin llamar a
  # decidirActualizacion -- no hay fila que leer ni digest que comparar.
else
  HAY_TABLA_ACTUALIZACIONES=1
  # SIN RepoDigest NO HAY ADR 0037 POSIBLE, y esto NO se puede saldar con un 0.
  # `digest_de_imagen()` devuelve el RepoDigest, que existe siempre despues de
  # un `docker pull` de verdad; si falta, la imagen no vino de un registro.
  # Y entonces las tres piezas del ADR se caen a la vez:
  #   · `decidirActualizacion` responde `sin-disponible` y no actualiza;
  #   · la pantalla del dueno no tiene digest que ensenar, y
  #   · `aprobarDigest()` exige `digest_disponible = $1`
  #     (`actualizaciones-repo.ts`), asi que el dueno NO PUEDE aprobar.
  # O sea que no es una espera: es un BLOQUEO del que nadie puede salir. Decir
  # "esperar no es un error" ahi seria mentira dos veces, y salir con 0 lo
  # dejaria invisible en un cron que corre cada 15 minutos.
  #
  # Tampoco se actualiza a la brava "como antes del ADR": el modo por omision
  # es `aprobacion`, y saltarse al dueno porque a una imagen le falta un campo
  # seria abrir justo la puerta que este ADR cierra. Se para, y se para con
  # `EX_CONFIG`: no se pudo ni empezar. La tabla ausente es otro caso y sigue
  # actualizando como siempre: alli no hay dueno a quien saltarse.
  #
  # Y EL MENSAJE NO PUEDE DECIR "nada se toco", aunque sea lo que apetece
  # escribir en un abort: la sonda corre en `:2199`, ANTES de este corte, y su
  # primera sentencia es un `update … set comprobado_en = now()`. Con la tabla
  # presente -que es la condicion exacta para llegar aqui- esta corrida YA
  # escribio, y ademas dejo `digest_disponible` en NULL. La primera version de
  # este `salir` afirmaba lo contrario, en el mismo commit que arreglaba
  # justamente eso tres parrafos mas arriba.
  if [ -z "$DIGEST_NUEVO" ]; then
    salir "$EX_CONFIG" "ERROR update: la imagen $IMAGEN no trae RepoDigest, asi que no hay digest disponible que anotar ni que aprobar. Con la tabla \`actualizaciones_instancia\` presente (ADR 0037) eso no es una espera sino un bloqueo: el dueno no puede aprobar lo que la pantalla no puede ensenarle. Suele significar que la imagen no se jalo de un registro (un \`docker load\`, o una construida en el propio droplet). Lo UNICO que esta corrida escribio es la comprobacion en \`actualizaciones_instancia\` -la sonda corre antes de este corte-, con \`digest_disponible\` en NULL. No se respaldo, no se migro, no se conmuto el trafico y no se toco ningun dato de negocio."
  fi
  AI_ACTUALIZAR="$(printf '%s' "$DECISION_LINEA" | awk '{print $1}')"
  AI_MOTIVO="$(printf '%s' "$DECISION_LINEA" | cut -d' ' -f2-)"
  # Lo desconocido no actualiza -- mismo criterio que decidirActualizacion: si
  # la sonda no llego a imprimir DECISION, esto se trata como un "no".
  [ "$AI_ACTUALIZAR" = si ] || AI_ACTUALIZAR=no
  if [ "$AI_ACTUALIZAR" != si ]; then
    salir "$EX_OK" "actualizaciones_instancia ($CORRIDA, modo=$AI_MODO): ${AI_MOTIVO:-sin-decision}. Esperar no es un error; no se toca nada."
  fi
  registrar "2b · actualizaciones_instancia ($CORRIDA, modo=$AI_MODO): ${AI_MOTIVO} -> se procede."
fi

# ─── 3 · Respaldo ──────────────────────────────────────────────────────────
# Un pg_dump que falla deja un archivo de 0 bytes y su salida se ve casi igual
# que la de uno bueno. Criterio copiado tal cual de
# `.github/workflows/deploy.yml:117-125`: sin respaldo NO se sigue.
mkdir -p "$DIR_RESPALDOS"
BK="$DIR_RESPALDOS/spaces_$(date +%Y%m%d_%H%M%S).dump"
registrar "3 · respaldo -> $BK"
codigo=0
correr_pg "$PG_DUMP" --format=custom --file="$BK" 2>&1 | eco || codigo=$?
if [ "$codigo" -ne 0 ] || [ ! -s "$BK" ]; then
  # El archivo de 0 bytes se BORRA antes de abortar. Si se queda, en un `ls` del
  # directorio de respaldos parece uno mas —mismo nombre, misma extension, misma
  # hora— y el bueno es el de al lado; el dia que alguien restaure a mano bajo
  # presion, elegir el mas reciente seria elegir el vacio.
  rm -f "$BK"
  # El `base=` va DELANTE de "revisa pg_dump" a proposito. Una URL ambigua —una
  # consulta con un `@` dentro— no se para: se recorta mal, apunta a un host
  # inventado y el respaldo muere aqui. Sin esta frase, un fallo de PARSEO se
  # lee como un fallo de RESPALDO y manda a mirar el sitio equivocado.
  salir "$EX_CONFIG" "BACKUP VACIO — abortado. El archivo de 0 bytes se borro para que no se confunda con un respaldo bueno. No se toco ni la base ni el contenedor. Mira primero base=$(destino_de_url "$DATABASE_URL"): si esa NO es la base de esta instancia, lo que fallo fue interpretar DATABASE_URL —no el respaldo— y hay que revisar la URL en $CONF. Si si lo es, revisa $PG_DUMP contra ella."
fi
registrar "   respaldo de $(wc -c <"$BK") bytes"

# La poda va DESPUES de comprobar que el dump nuevo es bueno: si se podara antes,
# un `pg_dump` que luego falla habria tirado un respaldo viejo a cambio de nada.
# Y el de esta corrida esta entre los que se conservan, que es lo que la vuelta
# atras necesita dentro de los proximos minutos. Esta ultima frase era FALSA
# hasta el 18/08 y por eso vale la pena dejarla escrita: la poda ordenaba por
# NOMBRE, asi que un `spaces_x.dump` cualquiera en el directorio la convertia en
# "borra el dump que acabas de hacer". Ahora ordena por la fecha del archivo
# (`respaldo.sh`, `respaldo_local_podar`) y la frase se sostiene.
#
# Va en un `if !` y no como llamada suelta, y eso NO es estilo: una llamada
# suelta corre con el `set -e` de este script activo dentro de la funcion, asi
# que un `rm` que fallara —directorio de solo lectura, un archivo con el bit
# inmutable— mataria el update AQUI, entre el respaldo y las migraciones, con un
# codigo de salida a secas y sin una linea que lo explicara. Llenar el disco es
# un problema de manana; no actualizar es uno de hoy.
if ! respaldo_local_podar "$DIR_RESPALDOS"; then
  registrar "   AVISO: la poda de $DIR_RESPALDOS no se pudo completar. El update SIGUE; el disco hay que mirarlo."
fi

# La subida NO puede detener el update: el respaldo local ya existe y con el se
# vuelve atras. Pero tampoco puede pasar desapercibida — una instancia que lleva
# semanas sin subir nada es exactamente la que pierde los datos el dia que el
# droplet muere. Por eso: se sigue, y se escribe la frase que se busca con grep.
if ! respaldo_remoto_subir "$BK"; then
  registrar "RESPALDO REMOTO FALLIDO — el dump se quedo SOLO en este droplet ($BK). El update SIGUE porque con el respaldo local se puede volver atras, pero si esta maquina desaparece, este respaldo desaparece con ella. El motivo esta en la linea de arriba."
fi

# ─── 4 · La version anterior, por escrito ──────────────────────────────────
ARCHIVO_ANTERIOR="$DIR_ESTADO/version-anterior"
{
  echo "id=$ID_ACTUAL"
  echo "digest=$(digest_de_imagen "$ID_ACTUAL")"
  echo "version=$( [ -n "$ID_ACTUAL" ] && version_de_imagen "$ID_ACTUAL" || true)"
  echo "respaldo=$BK"
  echo "fecha=$(date '+%Y-%m-%d %H:%M:%S%z')"
} >"$ARCHIVO_ANTERIOR"
registrar "4 · version anterior anotada en $ARCHIVO_ANTERIOR"

# ─── 5a · Migraciones, ANTES de conmutar ───────────────────────────────────
# La huella de partida. Si no se puede leer, no se migra: ver AVISO 3.
HUELLA_ANTES="$(huella_base || true)"
if [ -z "$HUELLA_ANTES" ]; then
  salir "$EX_CONFIG" "ABORTADO: no se pudo leer la huella de la base antes de migrar (el mensaje esta en $LOG). Sin punto de partida no se puede decidir despues si hay que restaurar, asi que NO se migra. Nada se aplico y nada se conmuto. El respaldo de este intento esta en $BK."
fi
registrar "5 · migraciones (imagen nueva, contenedor efimero) · huella previa: $HUELLA_ANTES"
salida_mig="$(mktemp)"
codigo=0
correr_runner >"$salida_mig" 2>&1 || codigo=$?
eco <"$salida_mig"
rm -f "$salida_mig"

# Si la base cambio NO se deduce del texto del runner (ver AVISO 3): se lee la
# base otra vez y se compara la huella. `desconocido` solo si la segunda lectura
# falla, y entonces se dice, no se supone.
HUELLA_DESPUES="$(huella_base || true)"
BASE_CAMBIO=desconocido
if [ -n "$HUELLA_DESPUES" ]; then
  if [ "$HUELLA_ANTES" = "$HUELLA_DESPUES" ]; then BASE_CAMBIO=no; else BASE_CAMBIO=si; fi
fi
# Cuenta informativa para el log. La decision NO cuelga de ella.
APLICADAS='?'
reg_antes="$(registradas_de_huella "$HUELLA_ANTES")"
reg_despues="$(registradas_de_huella "${HUELLA_DESPUES:-}")"
if [ -n "$reg_antes" ] && [ -n "$reg_despues" ] && [ "$reg_antes" -ge 0 ] && [ "$reg_despues" -ge 0 ]; then
  APLICADAS=$(( reg_despues - reg_antes ))
fi

case "$codigo" in
  0)
    registrar "   base tras migrar: cambio=$BASE_CAMBIO · $APLICADAS migraciones nuevas en schema_migrations · huella: ${HUELLA_DESPUES:-ILEGIBLE}"
    ;;
  3)
    salir "$EX_HISTORIA" "ABORTADO (3): una migracion ya aplicada cambio de contenido. NADA se aplico y NADA se conmuto — la instancia sigue en la version anterior. El mensaje de arriba nombra el archivo y los dos checksums."
    ;;
  2)
    # El 2 tapa dos cosas muy distintas y el log tiene que decir CUAL, porque es
    # la unica pregunta que el 2 existe para responder: ¿hay que ir a mirar la
    # base? Antes se contestaba leyendo la prosa del runner, y con el mensaje de
    # `migrar.mjs:687-692` —"se aplicaron 66 migraciones y no se pudieron
    # registrar"— el log acababa diciendo lo contrario de lo que habia pasado.
    # Ahora se contesta mirando la base (AVISO 3).
    #
    # Por que NO se restaura aqui, en ninguno de los tres casos: el trafico no
    # se conmuto, o sea que la version ANTERIOR sigue sirviendo y con clientes
    # dentro. Restaurar el dump es un `--clean` sobre la base viva: tumbaria la
    # instancia que ahora mismo funciona y perderia lo que se haya escrito desde
    # el respaldo. Se para y se avisa; el dump esta ahi para quien decida usarlo.
    case "$BASE_CAMBIO" in
      si)
        salir "$EX_MIGRACION" "ABORTADO (2): LA BASE CAMBIO. Comprobado leyendo la base antes y despues, no el mensaje del runner: la huella paso de [$HUELLA_ANTES] a [$HUELLA_DESPUES] ($APLICADAS filas nuevas en schema_migrations; '?' significa que la tabla no existe, o sea que se aplico esquema SIN registro y la proxima corrida lo reaplicaria). NO se conmuto el trafico —sigue sirviendo la version anterior— y NO se restaura nada automaticamente estando la base viva y en uso. Alguien tiene que mirar esto. Respaldo: $BK"
        ;;
      no)
        # Aqui habia una suposicion —"tipicamente no pudo conectar o no pudo
        # abrir la transaccion"— y en el ensayo local la causa medida fue otra:
        # una migracion que fallo contra un objeto que ya existia. El mensaje
        # del runner va impreso JUSTO ENCIMA y ese si es exacto, asi que este
        # script no adivina: remite. Cambiar una suposicion por otra seria
        # repetir el fallo con distinta redaccion.
        salir "$EX_MIGRACION" "ABORTADO (2): el runner fallo y la base NO cambio — misma huella antes y despues [$HUELLA_ANTES]. El motivo lo dice el mensaje del runner, aqui arriba; este script no lo adivina. No se conmuto el trafico. Respaldo: $BK"
        ;;
      *)
        salir "$EX_MIGRACION" "ABORTADO (2): el runner fallo y NO se pudo volver a leer la huella de la base, asi que este script NO sabe si cambio. Trata el caso como el peor: alguien tiene que mirar la base. Huella previa: [$HUELLA_ANTES]. No se conmuto el trafico. Respaldo: $BK"
        ;;
    esac
    ;;
  1)
    salir "$EX_CONFIG" "ABORTADO (1): el runner de migraciones no pudo ni empezar. Su mensaje esta arriba y dice exactamente que hacer (por ejemplo: aplicar primero db/migrations/20260812_schema_migrations.sql). Nada se aplico y nada se conmuto."
    ;;
  *)
    salir "$EX_MIGRACION" "ABORTADO: el runner salio con un codigo que este script no conoce ($codigo). Se trata como el peor caso. La base, segun su huella, cambio=$BASE_CAMBIO. No se conmuto. Respaldo: $BK"
    ;;
esac

# ─── 5b · Conmutar el trafico ──────────────────────────────────────────────
# El contenedor viejo se RENOMBRA en vez de borrarse: conserva su configuracion
# exacta (puertos, env, red, politica de reinicio), asi que volver atras es
# arrancarlo otra vez y no reconstruir a mano como se levanto.
ANTERIOR="${CONTENEDOR}-anterior"
RENOMBRADO=0
# Con que comando se devuelve el servicio A MANO si la vuelta atras se queda a
# medias. Se calcula en vez de escribirse fijo porque depende de si el rename de
# 5b llego a hacerse: si se hizo, el contenedor viejo esta aparcado como
# `-anterior` y hay que devolverle el nombre; si no, conserva el suyo y basta
# con arrancarlo. Un comando equivocado en un mensaje de urgencia es peor que
# ninguno.
comando_rescate() {
  if [ "$RENOMBRADO" = 1 ]; then
    printf 'docker rename %s %s && docker start %s' "$ANTERIOR" "$CONTENEDOR" "$CONTENEDOR"
  else
    printf 'docker start %s' "$CONTENEDOR"
  fi
}
# DONDE quedo el contenedor viejo, con las mismas palabras con las que un
# operador lo va a buscar. Se calcula por lo mismo que `comando_rescate` y a la
# vez que el: el parrafo de los dos "VUELTA ATRAS A MEDIAS" afirmaba SIEMPRE
# que estaba "aparcado como -anterior", y eso es falso justo cuando el rename
# de 5b fallo — ahi el viejo conserva SU nombre y `-anterior` NO existe, porque
# lo borro el `docker rm -f` de unas lineas mas abajo. El comando que iba detras
# si era correcto en las dos ramas, asi que el mensaje se contradecia a si mismo
# y mandaba a mirar un contenedor que no esta. E86/E87 fijan esta cara y E18/E32
# la otra.
estado_del_viejo() {
  if [ "$RENOMBRADO" = 1 ]; then
    printf 'el contenedor de la version anterior esta PARADO y aparcado como %s' "$ANTERIOR"
  else
    printf 'el contenedor de la version anterior esta PARADO y conserva su nombre %s (el rename de 5b fallo, asi que %s no existe)' "$CONTENEDOR" "$ANTERIOR"
  fi
}
# LO UNICO QUE AUTORIZA EL `drop` DE 7a. Se pone a 1 al entrar en la vuelta
# atras y en ningun otro sitio. `limpiar_esquema` lo mira y se niega si no esta:
# es un `drop schema ... cascade` dentro de un guion que corre en TODAS las
# instancias, y el dia que alguien mueva la llamada de sitio —o la copie a un
# camino nuevo— tiene que fallar cerrado y decirlo, no vaciar una base.
VUELTA_ATRAS_EN_CURSO=0
docker rm -f "$ANTERIOR" >/dev/null 2>&1 || true
if [ -n "$ID_ACTUAL" ]; then
  registrar "5b · parando $CONTENEDOR y guardandolo como $ANTERIOR"
  # A partir de aqui la instancia NO responde. Ver "LA VENTANA" en la cabecera.
  docker stop "$CONTENEDOR" >/dev/null 2>&1 || true
  # El resultado del rename se GUARDA en vez de tragarse con `|| true`: si el
  # rename falla, el contenedor viejo conserva su nombre original, y entonces la
  # vuelta atras no debe ni renombrarlo de vuelta ni borrar "$CONTENEDOR" —que
  # seria borrar justo el contenedor que se pretendia conservar.
  if docker rename "$CONTENEDOR" "$ANTERIOR" 2>&1 | eco; then
    RENOMBRADO=1
  else
    registrar "5b · AVISO: no se pudo renombrar $CONTENEDOR a $ANTERIOR. El contenedor viejo conserva su nombre; el contenedor nuevo no va a poder nacer con ese nombre y la vuelta atras se limitara a levantarlo otra vez."
  fi
fi

# Las opciones del contenedor las decide el aprovisionamiento y llegan como una
# cadena; se parten en palabras a proposito (son opciones, no un valor).
read -r -a opciones_app <<<"$DOCKER_OPCIONES_APP"
registrar "5c · levantando $CONTENEDOR con $VERSION_NUEVA"
# El ID del contenedor nuevo se guarda para poder retirarlo por ID en la vuelta
# atras. Retirarlo por NOMBRE era el error: si el rename de arriba fallo, el
# nombre lo lleva todavia el contenedor VIEJO.
CONTENEDOR_NUEVO_ID=""
salida_run="$(mktemp)"
codigo=0
docker run --detach --name "$CONTENEDOR" --restart unless-stopped \
  --env-file "$ENV_APP" "${opciones_app[@]}" "$IMAGEN" >"$salida_run" 2>&1 || codigo=$?
eco <"$salida_run"
if [ "$codigo" -eq 0 ]; then
  CONTENEDOR_NUEVO_ID="$(tail -n1 "$salida_run" | tr -d '\r' | tr -d '[:space:]')"
fi
rm -f "$salida_run"

# ─── 6 · Health check ──────────────────────────────────────────────────────
# `salud()` se DEFINE mas arriba, junto a `--recrear`, desde el 2026-12-04
# (ADR 0054): las dos la usan y tiene que existir antes de la primera. Se
# movio entera, con sus comentarios; aqui solo se llama.

sano=0
if [ "$codigo" -eq 0 ]; then
  salud || sano=$?
else
  registrar "5c · el contenedor nuevo ni siquiera arranco (codigo $codigo)"
  sano=1
fi

if [ "$sano" -eq 0 ]; then
  docker rm -f "$ANTERIOR" >/dev/null 2>&1 || true
  {
    echo "id=$ID_NUEVO"
    echo "digest=$DIGEST_NUEVO"
    echo "version=$VERSION_NUEVA"
    echo "fecha=$(date '+%Y-%m-%d %H:%M:%S%z')"
  } >"$DIR_ESTADO/version-actual"
  # ADR 0037: recien aqui, con la salud YA comprobada, se afirma "instalado" y
  # se limpia la aprobacion que lo pidio. Hacerlo antes -junto a la decision,
  # arriba- afirmaria una version que la migracion o la salud podrian no haber
  # dejado sirviendo. Eso NO cambia: el marcado sigue yendo despues de la
  # salud, y solo aqui.
  #
  # LO QUE SI CAMBIO, Y POR QUE — defecto medido en DEMO el 2026-09-22:
  # `HAY_TABLA_ACTUALIZACIONES` se fija en el bloque 2b, que corre ANTES de
  # las migraciones, y la tabla la CREA una migracion que viaja DENTRO de la
  # imagen. O sea que en la corrida que ADOPTA el ADR 0037 -la de toda
  # instancia, una vez- el flag se queda en 0 y esto no se ejecutaba nunca:
  # la fila nacia con `version_instalada` y `digest_instalado` en NULL,
  # `hayNovedad` (`apps/web/app/api/actualizaciones/route.ts:69`) daba
  # verdadero, y la pantalla del dueno anunciaba como disponible la version
  # que ya estaba sirviendo. Y si el dueno aprobaba esa novedad falsa, la
  # aprobacion no se consumia JAMAS: la corrida siguiente sale por el corte
  # de "sin cambios", que esta por encima del bloque de decision.
  #
  # Por eso tambien se marca cuando la base CAMBIO en esta corrida: ese es el
  # unico momento en que la tabla puede haber aparecido. `desconocido` -la
  # segunda huella no se pudo leer- cuenta como "pudo cambiar", a proposito:
  # ahi no se sabe nada, y equivocarse por intentarlo cuesta una linea de
  # AVISO, mientras que equivocarse por callarse deja la pantalla mintiendo.
  # No se vuelve a sondear la tabla antes de decidirlo -seria otro contenedor
  # efimero-: es el propio `guion_instalado` el que pregunta por
  # `to_regclass` en la MISMA conexion en la que escribiria, y contesta
  # `sin-tabla` sin escribir nada si sigue sin haberla. Asi, para una imagen
  # anterior a la migracion no se escribe nada y no se grita.
  #
  # Y lo que SI cambia para esa imagen, porque decir "no cambia nada
  # observable" seria impreciso y aqui eso se paga caro: se levanta UN
  # contenedor efimero de mas por corrida -el que pregunta y no escribe- y
  # sale una linea de mas en el log. Lo que NO cambia es la base, el codigo
  # de salida y la ausencia de AVISO. Solo pasa en corridas que cambian la
  # base, no en las 95 de cada 96 que no tocan nada.
  if [ "$HAY_TABLA_ACTUALIZACIONES" = 1 ] || [ "$BASE_CAMBIO" != no ]; then
    marcar_instalado
  fi
  salir "$EX_OK" "OK: $VERSION_NUEVA sirviendo. La base cambio=$BASE_CAMBIO ($APLICADAS filas nuevas en schema_migrations). Respaldo en $BK"
fi

# ─── El esquema limpio: EL unico `drop` de este guion ──────────────────────
# Por que existe: `pg_restore --clean --if-exists` solo suelta los objetos que
# estan DENTRO del dump. Los que creo la migracion del release fallido NO estan
# ahi, asi que SOBREVIVIAN a la vuelta atras. Medido contra Postgres 16.14: tras
# una "VUELTA ATRAS COMPLETA" la tabla del release seguia existiendo y
# `schema_migrations` habia vuelto a sus filas de antes SIN ella. Con una
# migracion no idempotente eso deja la instancia atascada: el siguiente intento
# muere con «relation ... already exists» y sale 2, cada noche, hasta que va una
# persona. Este script decia «esquema Y registro» y solo devolvia el registro.
#
# Y por que se puede hacer: el dump BASTA para rehacer la base entera. Medido,
# no supuesto (`pruebas-vuelta-atras-real.sh`): tras `drop schema public
# cascade` + restaurar, vuelven tablas, indices, restricciones, POLITICAS de
# RLS, el `force row level security`, la extension `pgcrypto`, los GRANT del rol
# restringido y los `alter default privileges`; el rol de la aplicacion vive en
# el SERVIDOR y el `drop` no lo toca; y la app sigue viendo solo sus filas, sin
# poder desactivar la RLS. La huella vuelve a ser byte a byte la de antes.
#
# Lo que el dump NO trae, y por eso el esquema se recrea a mano: `pg_dump` no
# emite `CREATE SCHEMA public` —solo sus GRANT—, asi que sin esta linea la
# restauracion moriria con «schema public does not exist». El `authorization`
# conserva al dueno de antes (medido: `pg_database_owner`); crearlo sin el lo
# cambiaria al rol que corre el update, en silencio.
EX_LIMPIEZA_SIN_RESPALDO=91
limpiar_esquema() {
  local sql codigo=0
  # (1) NO se dispara fuera de la vuelta atras. Es un `drop` en un guion que
  # corre en todas las instancias: si algun dia se llama desde otro sitio, tiene
  # que negarse y dejarlo escrito, no vaciar una base.
  if [ "${VUELTA_ATRAS_EN_CURSO:-0}" != 1 ]; then
    registrar "LIMPIEZA DE ESQUEMA RECHAZADA: se pidio fuera de la vuelta atras. No se toco la base."
    return 90
  fi
  # (2) Sin respaldo BUENO no se tira nada. Las dos mitades: que el archivo
  # exista y no este vacio —el `pg_restore` de aqui abajo no lo comprobaba— y
  # que se pueda LEER, que no es lo mismo. Comprobarlo DESPUES del `drop` no
  # comprobaria nada, y por eso va aqui.
  #
  # Hasta donde llega ese "se puede leer", que conviene no venderlo de mas:
  # `pg_restore --list` valida la CABECERA y el indice del dump, no los bloques
  # de datos. Medido en la auditoria del 20/08: un dump truncado al 99,5% PASA
  # este guard —el indice esta entero—, el `drop` se ejecuta y la restauracion
  # muere despues, dejando la base vacia (codigo 7, que existe justo para eso).
  # Lo que este guard caza es el archivo que no es un dump, el que se corto por
  # arriba y el que no se puede abrir; NO promete que la restauracion vaya a
  # salir bien.
  if [ ! -s "$BK" ]; then
    registrar "7a · el respaldo $BK no existe o esta vacio: no se toca el esquema."
    return "$EX_LIMPIEZA_SIN_RESPALDO"
  fi
  if ! correr_pg "$PG_RESTORE" --list "$BK" >/dev/null 2>&1; then
    registrar "7a · el respaldo $BK esta ahi pero \`$PG_RESTORE --list\` no lo puede leer: no se toca el esquema."
    return "$EX_LIMPIEZA_SIN_RESPALDO"
  fi
  # Se tira SOLO `public`. Si un release dejo algo fuera de ese esquema, esto no
  # lo alcanza — y por eso la huella se relee DESPUES de restaurar: lo que este
  # `drop` no limpie, la comparacion lo denuncia en vez de callarlo.
  sql="$(cat <<'FIN_SQL_LIMPIAR'
do $$
declare duenio text;
begin
  select pg_get_userbyid(nspowner) into duenio from pg_namespace where nspname = 'public';
  if duenio is null then
    raise exception 'no existe el esquema public: esta base no es la que se respaldo';
  end if;
  execute 'drop schema public cascade';
  execute format('create schema public authorization %I', duenio);
end $$;
FIN_SQL_LIMPIAR
)"
  registrar "7a · dejando el esquema limpio antes de restaurar (respaldo comprobado: $BK)"
  correr_pg "$PSQL" --no-psqlrc -v ON_ERROR_STOP=1 -q -c "$sql" 2>&1 | eco || codigo=$?
  return "$codigo"
}

# El comando que devuelve la BASE a mano, con las mismas banderas de conexion
# con las que este script la respalda —y sin la contrasena dentro, que viaja por
# el entorno—. Se calcula por lo mismo que `comando_rescate`: un comando
# equivocado en un mensaje de urgencia es peor que ninguno.
comando_restaurar() {
  printf '%s %s --clean --if-exists --single-transaction %s' \
    "$PG_RESTORE" "${PG_BANDERAS[*]-}" "$BK"
}

# ─── 7 · Vuelta atras ──────────────────────────────────────────────────────
registrar "7 · VUELTA ATRAS: la version nueva no contesta 200 en $SALUD_URL"
# Por ID, nunca por nombre: si el rename de 5b fallo, el nombre "$CONTENEDOR" lo
# lleva el contenedor VIEJO y un `docker rm -f` por nombre lo destruiria, que es
# justo la configuracion que renombrar pretendia conservar.
if [ -n "$CONTENEDOR_NUEVO_ID" ]; then
  docker logs --tail 30 "$CONTENEDOR_NUEVO_ID" 2>&1 | eco || true
  docker rm -f "$CONTENEDOR_NUEVO_ID" >/dev/null 2>&1 || true
else
  registrar "7 · no hay contenedor nuevo que retirar: no llego a crearse."
fi

if [ -z "$ID_ACTUAL" ]; then
  salir "$EX_VUELTA_FALLO" "VUELTA ATRAS IMPOSIBLE: no habia version anterior corriendo. La instancia queda SIN servicio. Respaldo en $BK"
fi

# Se restaura si la BASE CAMBIO — medido con la huella, no leyendo cuantas
# migraciones dijo el runner que aplico (AVISO 3). Y con `desconocido` tambien
# se restaura: dejar la version vieja sobre un esquema nuevo es el fallo
# silencioso que nadie denuncia despues; restaurar de mas cuesta, como mucho, lo
# que se haya escrito desde el respaldo de hace unos minutos.
if [ "$BASE_CAMBIO" != "no" ]; then
  if [ "$BASE_CAMBIO" = "si" ]; then
    registrar "7a · restaurando $BK: la huella de la base cambio al migrar ($APLICADAS filas nuevas en schema_migrations). [$HUELLA_ANTES] -> [$HUELLA_DESPUES]. Se restaura ANTES de levantar la version anterior, para que no vea un esquema que no conoce."
  else
    registrar "7a · restaurando $BK POR PRUDENCIA: no se pudo releer la huella de la base, asi que no consta que NO haya cambiado. Se prefiere restaurar de mas a dejar la version anterior sobre un esquema nuevo, que no da error y no lo denuncia nadie."
  fi
  if ! command -v "$PG_RESTORE" >/dev/null 2>&1; then
    salir "$EX_VUELTA_FALLO" "VUELTA ATRAS A MEDIAS: no hay \`$PG_RESTORE\` para restaurar $BK. NO se toco la base: se quedo con las migraciones nuevas. La instancia queda SIN servicio: $(estado_del_viejo). Para devolver el servicio ya: $(comando_rescate) — eso levanta la version ANTERIOR sobre la base YA MIGRADA, asi que es un parche hasta que alguien mire. Una persona tiene que mirar esto."
  fi
  # Sin `psql` no hay con que dejar el esquema limpio, y restaurar SIN limpiarlo
  # es el defecto D1: los objetos del release fallido sobreviven dentro. Se para
  # aqui, ANTES de tocar nada, por el mismo criterio que la falta de
  # `pg_restore`. No se exige al empezar el update: exigirlo arriba pararia
  # updates que hoy funcionan.
  if ! command -v "$PSQL" >/dev/null 2>&1; then
    salir "$EX_VUELTA_FALLO" "VUELTA ATRAS A MEDIAS: no hay \`$PSQL\` con el que dejar el esquema limpio antes de restaurar $BK, y restaurar sin limpiarlo dejaria dentro los objetos que creo el release fallido. NO se toco la base: se quedo con las migraciones nuevas. La instancia queda SIN servicio: $(estado_del_viejo). Para devolver el servicio ya: $(comando_rescate) — eso levanta la version ANTERIOR sobre la base YA MIGRADA, asi que es un parche hasta que alguien mire. Una persona tiene que mirar esto."
  fi

  # EL `drop` DE ESTE SCRIPT. Va aqui, y solo aqui.
  VUELTA_ATRAS_EN_CURSO=1
  codigo=0
  limpiar_esquema || codigo=$?
  case "$codigo" in
    0) ;;
    "$EX_LIMPIEZA_SIN_RESPALDO")
      salir "$EX_VUELTA_FALLO" "VUELTA ATRAS A MEDIAS: el respaldo $BK no sirve para restaurar —no existe, esta vacio, o \`$PG_RESTORE --list\` no lo puede leer—. NO se toco la base: tirar el esquema fiandose de un respaldo que no vale seria perderlo todo de golpe. La base sigue con las migraciones nuevas. La instancia queda SIN servicio: $(estado_del_viejo). Para devolver el servicio ya: $(comando_rescate) — eso levanta la version ANTERIOR sobre la base YA MIGRADA, asi que es un parche hasta que alguien mire. Una persona tiene que mirar esto, y lo primero es de donde salen los respaldos de esta instancia."
      ;;
    *)
      salir "$EX_VUELTA_FALLO" "VUELTA ATRAS A MEDIAS: no se pudo dejar el esquema limpio para restaurar $BK (codigo $codigo; el motivo lo dice la linea de arriba, que viene de la base). NO se restauro nada. Lo que la base tenga ahora mismo este script NO lo comprobo: lo esperable es que siga con las migraciones nuevas —el \`drop\` y el \`create schema\` van dentro del mismo bloque, asi que una orden RECHAZADA no deja el esquema a medias—, pero si lo que fallo fue \`$PSQL\` DESPUES de que el servidor confirmara, el esquema esta recreado y VACIO. Mira la base ANTES de decidir. La instancia queda SIN servicio: $(estado_del_viejo). Si la base sigue entera, para devolver el servicio ya: $(comando_rescate) — eso levanta la version ANTERIOR sobre la base YA MIGRADA, asi que es un parche hasta que alguien mire. Si esta vacia, primero la base: $(comando_restaurar) —la contrasena es la de DATABASE_URL en $CONF—, y solo despues el contenedor. Una persona tiene que mirar esto."
      ;;
  esac

  codigo=0
  # `--clean --if-exists --single-transaction` no son adorno y no se quitan:
  # sin `--clean` la restauracion muere objeto por objeto contra lo que ya
  # existe; sin `--if-exists` los DROP de lo que no existe la abortan; y sin
  # `--single-transaction` un fallo a la mitad deja la base medio limpiada, que
  # es peor que no haber restaurado. Sobre el esquema recien creado los DROP no
  # encuentran nada y no estorban: se conservan porque son los que hacen que
  # esta linea siga siendo correcta el dia que la limpieza se quite o cambie.
  correr_pg "$PG_RESTORE" --clean --if-exists --single-transaction "$BK" 2>&1 | eco || codigo=$?
  if [ "$codigo" -ne 0 ]; then
    # EL PEOR CASO, y por eso tiene codigo propio: el estado tambien lo es. El
    # esquema ya se tiro, asi que la base no se quedo "con las migraciones
    # nuevas" — no se quedo con NADA. Los dos comandos van en el orden en que
    # hay que correrlos: primero la base, y solo despues el servicio.
    salir "$EX_BASE_VACIA" "VUELTA ATRAS FALLIDA — LA BASE QUEDO VACIA: el esquema se tiro para restaurar encima y la restauracion de $BK fallo (codigo $codigo). La base no tiene ni esquema ni datos ahora mismo, asi que levantar la version anterior sola NO devuelve el servicio. Primero la base y despues el servicio: $(comando_restaurar) —la contrasena es la de DATABASE_URL en $CONF— y luego $(comando_rescate). La instancia queda SIN servicio: $(estado_del_viejo). Una persona tiene que mirar esto."
  fi

  # Y AHORA SE COMPRUEBA. La huella de despues de restaurar contra la de antes de
  # migrar, leyendo la base las dos veces. Hasta el 20/08 aqui se escribia "base
  # restaurada (esquema Y registro)" sin haber mirado, y era FALSO: lo que el
  # release fallido creaba y el dump no conocia se quedaba dentro. El instrumento
  # que lo denunciaba ya estaba en este archivo —la huella— y nadie lo leia
  # despues de restaurar.
  HUELLA_RESTAURADA="$(huella_base || true)"
  if [ -z "$HUELLA_RESTAURADA" ]; then
    BASE_VOLVIO=desconocido
    registrar "7a · base restaurada, pero NO se pudo releer la huella para comprobarlo (el mensaje esta en $LOG)."
  elif [ "$HUELLA_RESTAURADA" = "$HUELLA_ANTES" ]; then
    BASE_VOLVIO=si
    FRASE_BASE="y la base volvio a su huella de antes de migrar [$HUELLA_ANTES], comprobado releyendola"
    registrar "7a · base restaurada sobre un esquema limpio y COMPROBADA: la huella es otra vez la de antes de migrar [$HUELLA_ANTES]."
  else
    BASE_VOLVIO=no
    registrar "7a · base restaurada y la huella NO coincide: [$HUELLA_ANTES] -> [$HUELLA_RESTAURADA]."
  fi
else
  BASE_VOLVIO=si
  # Aqui NO se restauro nada, asi que la frase del final tampoco puede decir que
  # se comprobo: la base no se movio y no se toco. Es la misma linea que el
  # arreglo de H1 — lo que no se hizo no se cuenta como hecho.
  FRASE_BASE="y la base no se toco: su huella era la misma antes y despues de migrar [$HUELLA_ANTES]"
  registrar "7a · la huella de la base es la misma antes y despues de migrar [$HUELLA_ANTES]: no se toca. Restaurar solo podria perder lo escrito desde el respaldo."
fi

registrar "7b · levantando otra vez la version anterior"
# Los dos comandos se miran POR SEPARADO: si el segundo pisara el codigo del
# primero, un rename fallido con un start que "funciona" (sobre otro
# contenedor) se leeria como vuelta atras buena.
if [ "$RENOMBRADO" = 1 ] && ! docker rename "$ANTERIOR" "$CONTENEDOR" 2>&1 | eco; then
  salir "$EX_VUELTA_FALLO" "VUELTA ATRAS FALLIDA: no se pudo devolver el nombre a $ANTERIOR. La instancia queda SIN servicio. Respaldo en $BK"
fi
if ! docker start "$CONTENEDOR" 2>&1 | eco; then
  salir "$EX_VUELTA_FALLO" "VUELTA ATRAS FALLIDA: no se pudo levantar la version anterior. La instancia queda SIN servicio. Respaldo en $BK"
fi

if salud; then
  # El 4 dice "todo en su sitio", y eso incluye la base. Se lo gana solo si la
  # huella de despues de restaurar es la de antes de migrar; si no coincide —o
  # si no se pudo releer— el servicio ha vuelto igual, pero alguien tiene que
  # mirar la base, y el codigo tiene que decirlo o no se entera nadie.
  case "$BASE_VOLVIO" in
    si)
      salir "$EX_VUELTA_OK" "VUELTA ATRAS COMPLETA: la instancia sirve otra vez la version anterior $FRASE_BASE. El release $VERSION_NUEVA queda descartado. Respaldo en $BK" ;;
    no)
      salir "$EX_BASE_DISTINTA" "VUELTA ATRAS CON LA BASE DISTINTA: la instancia sirve otra vez la version anterior —el servicio ha vuelto— pero LA BASE NO VOLVIO a como estaba: la huella paso de [$HUELLA_ANTES] a [$HUELLA_RESTAURADA] DESPUES de restaurar. Se restauro sobre un esquema limpio, asi que lo que sobra no esta en \`public\`: mira si el release fallido creo algo en otro esquema. El release $VERSION_NUEVA queda descartado. Respaldo en $BK. Una persona tiene que mirar esto." ;;
    *)
      salir "$EX_BASE_DISTINTA" "VUELTA ATRAS SIN COMPROBAR LA BASE: la instancia sirve otra vez la version anterior y la restauracion de $BK no dio error, pero no se pudo releer la huella despues, asi que NO consta que la base haya vuelto a como estaba (no se afirma que cambiara: no se sabe). El release $VERSION_NUEVA queda descartado. Respaldo en $BK. Una persona tiene que mirar esto." ;;
  esac
fi
salir "$EX_VUELTA_FALLO" "VUELTA ATRAS SIN SALUD: se levanto la version anterior y tampoco contesta 200. La instancia esta caida. Respaldo en $BK"
