# Desplegar lo nuevo de Space Eyes — instrucciones para Emiliano

Escrito el 18-nov-2026 contra la rama `fix/space-eyes-fotos-rapidas`, punta
`742afa90`. Lo que dice de `update-eyes.sh` está leído del guion; lo del
despliegue de g500 está comprobado el 2-nov-2026 subiendo la 0.16.24-local, y
lo marco donde toca.

**Al día el 7-dic-2026.** Lo que entró después del 18-nov son cuatro cosas,
las cuatro **sin migración**: los avisos falsos de pantalla apagada (§3
quinquies), el día del sitio (§3 sexies), el panel de operación reordenado (§3
septies) y quién puede vigilar qué (§3 septies, al final). Las dos últimas
tocan también `apps/web`, así que esta vez los dos despliegues van juntos de
verdad.

**Lo que ya está arriba en g500** (comprobado en el sitio el 7-dic): el menú
reordenado, el día del sitio y los avisos falsos. Lo único que falta desplegar
de esta rama es **quién puede vigilar qué**, y es justo lo que se ve mal: en
REVOLUCION 267 la ficha sigue diciendo que el equipo no sabe vigilar su
pantalla.

## Lo primero, porque decide todo lo demás

**Esto son DOS despliegues, no uno.**

| | Qué lleva | Cómo se despliega |
|---|---|---|
| **SPACE OS** (`apps/web`) | El menú de Ajustes, las pestañas de la ficha, el aviso de pantalla caída | Con el despliegue normal de la aplicación |
| **Space Eye** (`space-eye/`) | Avisos por correo, foto al recuperar, obstrucción, auditoría diaria, pantalla apagada de TLALPAN | **Imagen propia del contenedor**, aparte |

Si solo se hace el primero, lo que se ve es el menú y poco más: **todo lo que
cuenta pasa en el servidor de Space Eye**. Es la misma imagen vieja donde
`/api/avisos` se queda colgado sin contestar — si al probar los avisos por
correo la tarjeta no aparece, es eso y no un fallo de la interfaz.

## 1 · SPACE OS

Fusionar la rama y desplegar como siempre. Las traducciones de lo nuevo ya van
dentro (28 claves en los cuatro idiomas); no hay lote aparte que aplicar.

Una sola prueba que conviene hacer después: entrar a Space Eyes → **Ajustes**.
Si se ven las cinco pestañas (Brillo por horas, Ajustar texto, Programación,
Verificación, Gráficas), el merge entró entero.

## 2 · La imagen de Space Eye en g500

Comprobado el 2-nov-2026. Cuatro pasos:

```bash
# 1. Empaquetar el código de space-eye/ y subirlo por scp (~1 MB).
#    OJO: `/root/spaces-repo` del droplet NO es un clon de git. Es una copia
#    suelta del 8-oct, sin `.git`: ahí NO sirve `git fetch`.

# 2. Construir EN el droplet:
docker build -f Dockerfile.instancia \
  -t space-eye:<version>-local --build-arg VERSION=<version> .

# 3. Cambiar EYES_IMAGEN en /etc/space-os/eyes.env   ← ZONA ROJA
#    Es configuración de instancia: pedir permiso antes.

# 4. Correr el guion (vive ahí, no en /usr/local/bin):
/opt/space-os/update-eyes.sh
```

Tres cosas que cuestan una hora si no se saben:

- **`EYES_IMAGEN` sin barra = imagen local.** `update-eyes.sh` no jala nada del
  registro si el nombre no lleva `/`. g500 usa `space-eye:<version>-local`, así
  que no hace falta registry aunque `REGISTRY` y `REGISTRY_TOKEN` existan.
- **El `.dockerignore` excluye `frontend/public/*.apk` y `*.exe` a propósito**
  (130 MB, y esa APK está compilada contra OTRO servidor: servida desde g500,
  alguien se bajaría la equivocada). Al empaquetar a mano hay que respetarlo.
- **El Dockerfile pide `pi-agent/dist/space-eye-pi-agent.tar.gz`**. Está en la
  rama, pero si se empaqueta a mano y se olvida, el build falla.

**Si solo se cambia `EYES_IMAGEN` y no se corre el guion**, el despliegue ocurre
igual, pero a las **4:27 AM** por cron, sin nadie mirando. Mejor correrlo.

## 3 · Las migraciones: 031 a 036

**En las instancias se aplican solas.** `update-eyes.sh` las corre con la imagen
NUEVA, en un contenedor desechable, **antes** de cambiar de versión; si una
falla, restaura el respaldo y no cambia nada (código 4). No hay nada que hacer a
mano.

En el **`:4000` de producción sí van a mano**: ahí no corre ese guion.

```
031_avisos_por_correo.sql        avisos por correo
032_foto_al_recuperar.sql        la foto cuando una persona marca la falla
033_creativo_por_dia.sql         la auditoría diaria de creativos
034_foto_de_que_creativo.sql     qué creativo enseña cada foto
035_creativo_de_que_campana.sql  de qué campaña es cada creativo
036_bitacora_de_pasadas.sql      cuántas veces salió cada uno y a qué hora
```

La tabla de control es **`_migrations`**, no `migrations`.

**La 036 sigue siendo la última.** Lo que entró después no toca el esquema.

### Después de la 034: etiquetar las fotos de antes (opcional)

La 034 hace que **cada foto nueva** quede marcada con el creativo que enseña, y
eso es lo que permite juntar los comprobantes de una campaña de un clic. Las
fotos **anteriores** quedan sin marcar, que es la verdad: nadie miró qué
enseñaban. El reconocimiento hacia atrás va aparte, **equipo por equipo**:

```
# Primero en ENSAYO: no escribe nada, solo dice cuántas reconocería.
docker compose -p space-eyes exec api node dist/etiquetar-fotos.js <device_id> --tope=200

# Y si el resultado convence:
docker compose -p space-eyes exec api node dist/etiquetar-fotos.js <device_id> --tope=200 --aplicar
```

**Va despacio a propósito**: hay que decodificar y enderezar cada JPEG, y
medido en la instancia local sale a **varios segundos por foto**. Con 3 000
fotos son horas. Por eso lleva `--tope` y se corre por equipo, fuera de las
horas de más subidas. No estorba a nada: si se corta a la mitad, lo etiquetado
se queda etiquetado y se puede seguir otro día.

Lo que **no** hace es registrar creativos que no estén ya en el catálogo. En
vivo sí los registra -ahí la foto acaba de llegar y se sabe de cuándo es-, pero
en lote, sobre meses de historia, llenaría el catálogo de anuncios que ya no
existen con fecha de hoy.

**Antes de correrlo, el equipo necesita la pantalla marcada.** Sin las esquinas
no se puede enderezar nada y no hay nada que comparar; el guion lo comprueba y
se planta en vez de pasarse horas para decir «ilegibles».

### Después de la 035: de quién es cada creativo (recomendado)

Esto es lo que pone nombre a los anuncios **sin que nadie teclee nada y sin
costar un peso**: compara cada creativo del catálogo con la creatividad que
Operaciones ya subió para su campaña. Mismo normalizador, misma huella de 256
bits, cero llamadas a internet.

```
# Toda la flota, en ENSAYO:
docker compose -p space-eyes exec api node dist/identificar-creativos.js

# Un solo equipo:
docker compose -p space-eyes exec api node dist/identificar-creativos.js <device_id>

# Y cuando el resultado convenza:
docker compose -p space-eyes exec api node dist/identificar-creativos.js --aplicar
```

Va rápido: compara huellas ya calculadas, no vuelve a leer fotos. En vivo cada
creativo nuevo se identifica solo al registrarse, así que esto solo hace falta
**una vez** para el catálogo que ya existe, y después de que Operaciones suba
campañas nuevas (lo que ya se había visto en pantalla queda identificado hacia
atrás).

Medido el 25-nov-2026 en el ensayo local: 43 de 324 creativos casaron, a 0-10
bits; los 281 restantes son de un sitio sin campañas registradas y se quedan
sin identificar, que es la respuesta correcta. El umbral está deliberadamente
corto (20 bits, contra los 24 de tolerancia normal): lo dudoso se deja sin
nombre, porque un anunciante equivocado en un comprobante es peor que
ninguno.

## 3 bis · Lo que cambia de comportamiento con la 034

Dos cosas que conviene saber ANTES de desplegar, porque se notan solas:

1. **El catálogo de creativos va a crecer.** Hasta ahora un anuncio solo
   entraba si el equipo lo detectaba por esquinas (ORB), y con programática
   -Hivestack- eso se pierde casi siempre. Ahora el servidor mira también las
   fotos por horario y registra lo que no conocía, marcándolo como
   `descubierto='servidor'`. En un sitio con programática eso pueden ser
   decenas al día: no es un error, es lo que ya estaba pasando en la pantalla
   y no se contaba. Hay un freno de 100 al día por equipo, y si se alcanza lo
   dice en el registro del equipo: eso sí es señal de que algo está mal
   (cámara movida, encuadre perdido).

2. **No cuesta datos móviles.** Ni una foto más: todo sale de las que ya
   llegaban. Lo que cuesta es CPU del droplet en cada subida, y no es nueva:
   el servidor ya enderezaba cada foto para decidir si tocaba refoto.

## 3 ter · Lo que cambia de comportamiento con la 035

**El número de fotos de una campaña va a subir.** Hasta ahora eran solo las que
se pidieron PARA ella; ahora también cuentan todas en las que salió su anuncio,
aunque la foto fuera por horario. Eso es exactamente lo que se pidió -«en fotos
programadas sale un creativo de la campaña»- y es el número que aparece en la
tarjeta y al que lleva el enlace, así que los dos dicen lo mismo.

Ese número solo crece para las fotos que estén **etiquetadas** (034). Las
viejas no lo están hasta que se corra `etiquetar-fotos`, así que en los
primeros días la cuenta subirá poco a poco.

## 4 · El agente de Raspberry

El manifiesto que se sirve hoy está **desactualizado**: dice 0.3.0 (22-ago) y no
corresponde al paquete que hay. El de la rama sí:

```
space-eye/pi-agent/dist/space-eye-pi-agent.tar.gz
    versión 0.7.12 · 746 564 bytes
    sha256 ab7d3c927ae4df2f332193b3ad7d25888222a34c28e278f1f84bf413d91ed5b9
```

**El paquete viaja EN LA RAMA y la imagen lo mete dentro**
(`Dockerfile.instancia:39` lo copia a `/app/agentes/`). Si alguien cambia el
código del agente y no vuelve a correr `npm run empaquetar` en `pi-agent/`, la
rama sigue llevando el paquete anterior y se construye una imagen con el agente
viejo: el cambio no llega a ninguna Raspberry y nada avisa, porque el build no
falla. Al tocar `pi-agent/`, los tres pasos van juntos: subir la versión en
`package.json` **y** en `src/index.js` (el empaquetador se planta si no
coinciden), empaquetar, y commitear `dist/`.

Se copian los dos al `frontend/public/` del servidor, el **manifiesto al final**:

1. `space-eye-pi-agent.tar.gz`
2. `space-eye-pi-agent.json` (el de `pi-agent/dist/`, no el viejo de
   `frontend/public/`)

Al revés, los equipos ven un manifiesto nuevo apuntando a un paquete que todavía
no está y rechazan la actualización.

Esta versión lleva el arreglo de la cámara movida. **En los teléfonos ese mismo
arreglo no entra**: necesita APK, y las que hay están en la calle. Por eso el
servidor lleva su propio filtro.

## 3 quater · Lo que cambia de comportamiento con la 036

**El equipo empieza a contar las veces, no solo a decir qué vio.** Hasta ahora
reportaba las huellas reconocidas como un conjunto, así que doce apariciones
dentro de una vuelta de cinco minutos se guardaban como una. Desde la 036 la
Raspberry cuenta cada mirada, la mete en su hora, y al cambiar el día manda un
cierre con su total.

**Los teléfonos no mandan nada de esto y no lo van a mandar**: su APK ya está
en la calle. Esos equipos conservan la resolución que tenían -la vuelta- y
siguen dentro de la auditoría; cada fila declara con qué vara se midió
(`medida` = `vuelta` o `vistazo`) y de dónde salió la hora (`zona` = `equipo` o
`servidor`). Un reporte que mezcle las dos sin decirlo es un reporte que no se
puede defender, así que la vara de un periodo es la **peor** de sus días.

**Esto no son reproducciones.** Una cámara que mira cada tantos segundos puede
decir en cuántas de SUS MIRADAS estaba el anuncio, no cuántas veces lo sacó el
reproductor. Por eso ningún número sale sin su denominador y la palabra no
aparece en el código.

**El cierre es una suma de comprobación.** El equipo manda el total del día; lo
que no cuadre con lo que fue llegando queda en `device_dias.perdidos`. En el
registro sale como:

```
[auditoria] equipo 900000022 cerro 2026-11-26 con 14 miradas que nunca
            llegaron (guardadas 1826)
```

Un día con huecos sigue sirviendo; lo que no puede es no saberse.

**La pantalla sale el primer día con la historia que ya hay.** La auditoría se
ve en dos sitios: la pestaña «Auditoría» de cada equipo y el desplegable
«Dónde y cuándo salió» de cada tarjeta de campaña, las dos por el pasamanos
(`/api/devices/:id/auditoria` y `/api/campaigns/:id/auditoria`).

Lo que enseña el primer día NO es una pantalla vacía. `device_dias` -las
miradas- nace con la 036 y empieza de cero, pero la 033 lleva meses guardando
los recorridos de cada día, y el reporte se apoya en las DOS tablas: un equipo
con historia aparece con sus recorridos desde el minuto uno y sus miradas van
entrando a partir del despliegue. El titular cambia solo -«1 277 recorridos»
mientras no haya miradas, «1 840 miradas» cuando las haya- y el sello dice con
qué vara se midió cada día.

**Comprobarlo despues de desplegar:**

```
docker exec -it <contenedor> node dist/prueba-auditoria.js
```

Solo lee. Avisa si algun equipo con historia saldria «sin nada medido», si
algun anuncio aparece mas veces que recorridos tuvo el dia, y si la cuenta de
una campana se pasa de los recorridos de su pantalla. Tambien dice si esa
ultima comprobacion pudo fallar con los datos que miro: donde ninguna campana
tiene dos artes en la misma pantalla, sale verde aunque el codigo este roto, y
mas vale saberlo que leer un «ok» como una garantia.

## 3 quinquies · Una pantalla que está pasando anuncios no está apagada

**No lleva migración ni cambia nada en los equipos. Es solo el servidor.**

Lo que pasó en g500 el 29-nov: PATRIOTISMO avisó «pantalla apagada» a las
15:19, y no era. Se había apagado **un módulo**. Abriendo la foto de prueba de
las 17 `pantalla_apagada` por vuelta que hay en el sitio, **9 de 17 son falsas**
y todas tienen la misma cara: sol de la tarde, la cámara pierde contraste y la
regla de textura (`sin_contenido`) da la pantalla por negra aunque el contenido
esté cambiando delante.

Y el aviso falso no es solo ruido: **ciega al detector de gabinetes**. Mientras
una `pantalla_apagada` está abierta, el equipo no juzga zonas
(`Seguimiento.kt`: `juzgable = { !it.startsWith("zona_") }`). Esas 16 horas
taparon el módulo que de verdad estaba apagado, que a hoy **sigue sin
reportarse**. El fallo caro no fue el aviso de más: fue el que no salió.

Van **dos filtros independientes**, a propósito no encadenados — cada uno
agarra casos que el otro no ve:

1. **Al recibir la falla** (`reportarFalla`): si una `pantalla_apagada` por
   vuelta trae `cambios / vistazos ≥ 0.60`, se rechaza con **422
   `pantalla_con_contenido`** y queda anotada en `device_logs`, categoría
   `pantalla`. El umbral está **medido, no supuesto**: las 9 falsas están todas
   en 0.60 o más; las dos apagadas de verdad del historial están en 0.00 y 0.53.
   **El margen es de una mirada** (0.53 → 0.60 sobre 13-17 vistazos), y conviene
   decirlo: si alguna vez se cuela una apagada real con mucho movimiento de
   fondo, es por aquí.

2. **Al reconocer creativos** (`registrarRecorrido`): si el equipo reconoce
   anuncios de su catálogo en esa misma pantalla, la `pantalla_apagada` abierta
   se cierra sola, con nota explicando por qué. Un panel apagado no reconoce
   nada. En el caso de PATRIOTISMO esto la habría cerrado **una hora después de
   abrirse** en vez de a la mañana siguiente.

Dos detalles que parecen de nada y no lo son:

- Se cierra como **`recuperada`, con `cerrada_por='servidor'`**, nunca como
  `descartada`. Una `descartada` dentro de 7 días mete el tipo en `silenciadas`
  (`SILENCIO_DIAS`) y el equipo **deja de reportar apagones una semana**: el
  remedio sería peor.
- `revisarApagadaCorta` ahora solo cuenta las **cortas** (menos de 20 min).
  Sin eso, los cierres del filtro 2 se contarían como apagones de ida y vuelta
  y acabarían apagando el detector rápido, que no tiene nada que ver.

**El camino rápido no se toca.** Las fallas con `rapido: true` no traen
`cambios` y pasan como siempre: ese detector es el que agarra los apagones de
verdad en el acto.

Probado con los datos reales de g500: `npm run prueba:fallas-falsas` (pura, sin
base, lleva dentro los 17 casos) y `npm run prueba:apagada-desmentida` (contra
una base de desarrollo; guarda y devuelve las fallas abiertas que encuentre, no
las pisa).

**Qué mirar después de desplegar**, en la base de la instancia:

```sql
-- Avisos falsos atajados (tendría que haber alguno a media tarde):
SELECT created_at, device_id, message FROM device_logs
 WHERE category = 'pantalla' AND created_at >= NOW() - INTERVAL 3 DAY
 ORDER BY created_at DESC;

-- Y los que se cerraron solos al reconocer anuncios:
SELECT id, device_id, detectada_en, recuperada_en, nota FROM pantalla_fallas
 WHERE tipo = 'pantalla_apagada' AND cerrada_por = 'servidor'
 ORDER BY recuperada_en DESC LIMIT 20;
```

Si en una semana no aparece ni una línea, el filtro no está arriba: es la
imagen vieja.

## 3 sexies · El día de una pantalla no es el día del servidor

**Tampoco lleva migración. Toca servidor y web, y las dos partes hay que
desplegarlas: si va solo una, la tira de días sigue mintiendo medio día.**

El contenedor corre en **UTC** y las pantallas trabajan de 06:00 a 24:00 hora
de México. Eso deja **seis horas cada tarde** —un tercio de la jornada— en las
que `CURDATE()` en MySQL, y `toISOString()` en el navegador, ya son del día
siguiente. Medido el 30-nov: MySQL decía `CURDATE() = 2026-12-01` mientras en
la pantalla eran las 6:18 de la tarde del 30.

Lo que rompía, y ninguna de las cinco se ve leyendo el código:

- la foto del día de un creativo tomada a las 7 pm se archivaba como la de
  mañana, y al día siguiente el `COALESCE` la conservaba: la tira enseñaba la
  imagen de la víspera;
- `pedirFotoDelDia` no encontraba la fila de hoy y pedía fotos de más, que son
  **datos móviles del sitio**;
- los topes diarios (`fotosDeHoy`, `refotosDeHoy`, `alertasDeHoy`) se
  reiniciaban a las 18:00: seis fotos antes y seis después;
- las filas de `device_creative_dias` se partían en dos, porque los agentes que
  saben contar mandan SU día —el del sitio— y los teléfonos caían en
  `CURDATE()`. Justo lo que la 036 acaba de empezar a mandar;
- y en la web, la tarjeta del creativo decía **«Hoy todavía no ha salido»**
  cada tarde, con el anuncio en pantalla.

**La regla, que es lo único que hay que acordarse** al escribir «hoy» en Space
Eyes:

- columna `DATE` → `diaDelSitio()` de `space-eye/backend/src/utils/diaDelSitio.ts`,
  la cadena `'AAAA-MM-DD'`;
- columna `DATETIME` → `desdeElDiaDelSitio()`, el **instante**. Comparar un
  `DATETIME` contra la cadena `'2026-11-30'` es compararlo contra las 00:00 UTC,
  o sea las **6 de la tarde del día anterior** en México: el mismo error con
  otra cara;
- en el navegador, `fechaLocalISO()` de `apps/web/lib/fecha-local.ts`. **Nunca**
  `new Date().toISOString().slice(0, 10)`.

La zona sale de `ZONA_SITIO` (`utils/fallasFalsas.ts`,
`'America/Mexico_City'`), que es la misma con la que ya se escriben los
horarios del panel. Una instancia en otro huso se cambia ahí y en un solo
sitio. El horario de verano lo resuelve `Intl`, no nosotros.

`scheduleWorker` se quedó con `CURDATE()` **a propósito**: `valid_from` y
`valid_until` son vigencias de varios días y unas horas de holgura no cambian
nada.

Prueba: `npm run prueba:dia-del-sitio` (pura, sin base ni red). Cubre las seis
horas de la tarde, la madrugada, el instante de arranque y un cambio de horario
de verano en otra zona.

### Y de paso: el tope de fotos del día ya se puede poner

`creative_fotos_dia` existía con un **6** de fábrica y **no había por dónde
cambiarlo** —ni API ni pantalla—. Ahora entra por
`PUT /api/devices/:id/creativos`, campo `fotos_dia` (0 a 100).

**No lo subí yo: es gasto de datos móviles del sitio y lo decide el dueño.**
La cuenta, para quien tenga que decidirlo: las fotos del día se piden sin
apuntar a un creativo concreto, así que para cubrir un catálogo de N anuncios
hacen falta del orden de **3.5 × N** disparos. Con catálogos de 19 a 48 por
equipo en g500, un 6 al día no garantiza «una foto por anuncio por día»: da una
muestra. Probar con **20 en un solo equipo** y mirar la tira a la semana —que
ahora ya dice la verdad— antes de tocar la flota.

## 3 septies · El panel de operación de Space Eye, reordenado

**Tampoco lleva migración, y no toca SPACE OS.** Es el panel propio de Space
Eye —el que el contenedor sirve desde `/frontend`—, no el módulo de Space Eyes
dentro de SPACE OS. Van por caminos distintos y se ven distintos: que uno
cambie no dice nada del otro.

Arriba quedan cuatro destinos que se leen de un vistazo —Equipos, Galería,
Campañas, Fallas—. Lo que se toca de vez en cuando se fue a **Ajustes**:
Gráficas, Ajustar texto, Programación y Verificación. No desaparecen: viven
detrás del menú del usuario y, una vez dentro, en una barra propia que deja ir
de una sección a otra sin volver a salir. En móvil van como lista aparte.

En la ficha del equipo la primera pestaña pasa a ser la de los creativos, y se
llama **Comprobantes**, que es lo que son. Antes abría en la cámara en vivo,
que es lo que menos veces se necesita.

Se ve en cuanto la imagen nueva está arriba; **no hace falta vaciar caché**
—los archivos los sirve el contenedor—, pero si alguien jura que sigue viendo
el menú viejo, un recargado forzado lo descarta en diez segundos.

### Y lo que de verdad cambia de comportamiento: quién puede vigilar qué

El panel decidía esto **por familia de agente**, y se había quedado atrás en
los dos extremos. Ahora mira la versión, que es la lección de REVOLUCION 267 y
de `sinVistaEnVivo`.

- **Las Raspberry podrán encender «Vigilar fallas».** Les salía el interruptor
  gris y un aviso diciendo que no saben — y `vision/monitor.py`, que es el port
  del `Monitor.kt` del teléfono, vigila **desde la 0.7.0**. Si alguna Pi aparece
  con la vigilancia apagada, no es que se haya apagado: es que nunca se pudo
  encender desde ahí.
- **Las PCs podrán encender «Vigilar la pantalla»**, que es el catálogo de
  creativos. Una PC no reconoce nada por sí misma, pero desde la 034 **cataloga
  el servidor** con las fotos que ese equipo ya sube. Esa mitad no necesita al
  agente y el candado la apagaba también: REVOLUCION estaba sin catálogo, sin
  comprobantes y sin tira de días por nada.

**Encenderlo en una PC no pide ni una foto de más.** Las órdenes de foto del día
salen de `pedirFotoDelDia`, que solo corre cuando el equipo reporta su
recorrido, y una PC nunca lo reporta. Lo único que se suma es CPU del servidor
al subir, y ya se pagaba desde la 029.

Lo que **sigue sin poder** una PC es avisar de fallas de pantalla —esa cadena
corre dentro del equipo— y llevar la cuenta de cuántas veces salió cada
anuncio. El panel ahora lo dice con esas palabras en vez de un «este equipo no
sabe vigilar» que era verdad a medias.

Lleva 17 casos de prueba con las versiones que hay en la flota, y el guardián
los corre (`bash infra/revisar.sh`, comprobación 7). Este portero se equivocó
dos veces y las dos **en silencio**: el interruptor salía gris y nadie sabía que
el equipo sí sabía.

#### Y lo mismo en SPACE OS, que es donde se ve

Esto hay que decirlo porque cuesta una tarde: **el aviso que se ve en g500 no
sale del panel de Space Eye, sale de `apps/web`.** La misma regla vivía copiada
en los dos sitios, y además dos veces dentro de `apps/web` —una en
`CreativosConfig`, otra en `PantallaConfig`—. Las copias se separaron: la de
fallas ya sabía lo de la Raspberry 0.7.0, la de creativos no.

Ahora la regla está una sola vez, en `apps/web/lib/space-eyes-vigilancia.ts`,
con sus pruebas al lado (`vitest run lib/space-eyes-vigilancia.test.ts`), y las
dos tarjetas preguntan ahí. **Esta parte va en el despliegue de SPACE OS**, no
en la imagen de Space Eye: si solo se reconstruye la imagen, la ficha sigue
diciendo lo mismo.

Un tercer supuesto viejo que cayó de paso: el aviso de «falta marcar la
pantalla» ahora sale **también en la Raspberry**. El comentario que la excluía
—«mira la foto entera», de la migración 018— se quedó atrás:
`pi-agent/vision/enderezador.py` endereza con las cuatro esquinas para los
creativos desde la 0.7. Sin esquinas no se reconoce nada, ni en el equipo ni en
el servidor.

#### Y después de desplegar: hay que encender el interruptor

Arreglar el candado **no enciende nada**. Medido en g500 el 7-dic:

| | `creative_watch` |
|---|---|
| Los cuatro celulares (0.16.7) | encendido |
| Las seis Raspberry (0.7.6 a 0.7.11) | **apagado, las seis** |
| REVOLUCION 267 (pc-agent 1.6.0) | **apagado** |

Lo de Revolución era el candado. Lo de las Raspberry no: ahí el interruptor se
podía encender y nunca se encendió. En Revolución la pantalla **ya está
marcada** (cuatro esquinas), así que en cuanto se encienda empieza a catalogar
con las fotos que ya sube.

## 5 · Comprobar que quedó

Tres comprobaciones, en orden de lo que más se rompe:

1. **La API contesta:** `GET /api/app/version` desde el droplet. Un 401 es
   señal de vida (es lo que `update-eyes.sh` espera).
2. **Los avisos por correo ya no se cuelgan:** abrir Space Eyes → Fallas. Si la
   tarjeta «Avisos por correo» aparece, la imagen nueva está arriba. Si la
   pantalla se queda sin esa tarjeta, sigue la vieja.
3. **La auditoría diaria escribe:** en la base de la instancia, y **con el día
   del sitio, no con `CURDATE()`** —que es justo el error de §3 sexies y de
   tarde contesta por el día siguiente—:

   ```sql
   SELECT dia, COUNT(*) FROM device_creative_dias
    GROUP BY dia ORDER BY dia DESC LIMIT 3;
   ```

   A la hora de que los equipos reporten tiene que haber filas, y la de arriba
   tiene que ser **el día que marca el reloj de la pantalla**, no el de mañana.

4. **El servidor sabe en qué día vive la pantalla:**

   ```
   docker compose -p space-eyes exec api node -e "console.log('sitio', new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City'}).format(new Date()), '| UTC', new Date().toISOString().slice(0,10))"
   ```

   Corrido **después de las 6 de la tarde**, los dos días tienen que salir
   DISTINTOS. Si salen iguales, o es antes de las 18:00 o el contenedor no está
   donde se cree. Las pruebas de verdad (`prueba:dia-del-sitio`,
   `prueba:fallas-falsas`) viven en `backend/scripts/` y **no van dentro de la
   imagen** —el `Dockerfile.instancia` solo copia `src/` compilado—: se corren
   desde una copia del código con `npm install`, no en el droplet.

## 6 · Volver atrás

Dejar `EYES_IMAGEN` en la versión anterior y correr `update-eyes.sh`. La imagen
vieja sigue en el droplet. Las columnas de las migraciones se quedan, pero son
aditivas y el código viejo las ignora.

**Lo que `update-eyes.sh` NO respalda: las fotos** (volumen `space-eyes_fotos`,
1.1 GB el 2-nov). Su `mysqldump` es solo de la base, y se queda en el mismo
droplet. Para un respaldo de verdad hay que sacarlo fuera.

## 7 · Lo que NO hay que dar por bueno todavía

**El portero de obstrucción («algo tapando la pantalla») tiene el umbral sin
medir.** El 0.45 sale de la geometría del caso —un vehículo tapa entre un cuarto
y la mitad de la pantalla desde la altura de la cámara—, no de un conteo contra
fotos reales de camiones.

Esas fotos ya están en el catálogo de producción: entraron como «creativos» que
se vieron una vez y nunca más. `space-eye/backend/scripts/medir-obstruccion.ts`
hace exactamente esa cuenta y dice si el umbral separa.

Conviene correrlo antes de confiar en ese portero: si se quedara corto, un sitio
dejaría de registrar creativos de verdad **y eso no avisa de nada**.
