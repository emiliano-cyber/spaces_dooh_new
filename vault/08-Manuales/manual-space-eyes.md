---
tipo: manual
estado: en-curso
actualizado: 2026-10-07
tags: [manual, usuario-final, space-eyes, camaras, raspberry, telefono, vinculacion]
archivos:
  - apps/web/components/demo/space-eyes/AltaDispositivo.tsx
  - apps/web/components/demo/space-eyes/DemoSpaceEyes.tsx
  - apps/web/components/demo/space-eyes/SinRespuesta.tsx
  - apps/web/components/demo/space-eyes/EquipoAdmin.tsx
  - apps/web/lib/space-eyes-kit-pi.ts
  - docs/adr/0045-space-eye-vive-dentro-de-cada-instancia.md
---

# Manual de usuario — Space Eyes

> [!info] Cómo está hecho este manual
> Se escribió a la par que se construyó la integración de Space Eyes (plan del
> 06/10). Cada sección dice desde qué etapa existe. Las capturas son del
> 07/10/2026, con datos de prueba; la versión de producción se ve igual. Para
> el detalle técnico: [[manual-tecnico-space-eyes]].

## 1. Qué es Space Eyes

Un equipo pequeño junto a cada pantalla —un **teléfono Android**, una
**Raspberry Pi** o una **PC con cámara IP**— que:

- toma **fotos** de lo que está al aire (programadas o cuando las pides);
- te deja ver la pantalla **en vivo** desde SPACE OS;
- **vigila la pantalla** y avisa cuando algo falla (gabinetes apagados o
  congelados, pantalla apagada, cámara movida), con la foto del problema;
- registra cada **creativo nuevo** que aparece en la pantalla.

Todo se consulta y se administra dentro de **SPACE OS › Space Eyes**. Los datos
de tus cámaras viven en el servidor de tu empresa: nadie más los ve.

## 2. Si tu empresa todavía no tiene Space Eyes *(etapa 1)*

Al entrar a **Space Eyes** verás una **demostración**: equipos, fotos, una falla
de ejemplo, métricas e historial. Todo lo que aparece ahí dice **EJEMPLO** y no
son equipos tuyos.

Para contratarlo, pulsa **Solicitar activación**. Se abre un ticket de soporte
que puedes seguir en **Administración › Configuración › Soporte**. Si no ves el
botón, pídele a un administrador de tu empresa que lo solicite.

Cuando se active, esa misma sección muestra tus equipos reales. No hay que
configurar nada.

## 3. Cómo leer el estado de un equipo *(etapa 1)*

| Lo que ves | Qué significa | Qué hacer |
|---|---|---|
| **En línea** (verde) | El equipo se comunicó en los últimos 10 minutos. | Nada. |
| **Sin comunicación** (rojo) | Lleva más de 10 minutos sin comunicarse. | Revisa la luz o el internet del sitio. Desde la ficha › **Equipo** puedes reiniciar la app o, si es Raspberry, el equipo completo. |
| **Pendiente de vincular** (ámbar) | Se dio de alta pero nunca se ha comunicado. | Termina su instalación (ver § 4). |

Un equipo nunca se da por funcionando solo por estar en la lista: lo dice su
**última comunicación**.

![Space Eyes › Equipos: arriba los totales (en línea, sin comunicación, batería crítica, última captura), los filtros Todos / En línea / Con atención, la búsqueda y las tarjetas de cada equipo con su última foto, su estado, batería, red y hace cuánto se comunicó](capturas-space-eyes-2026-10-07/01-lista-1366.jpg)

En el celular la misma página se acomoda en una columna y los botones bajan a
su propia fila:

![La lista de equipos en un celular: los totales en dos columnas y una tarjeta por equipo con el nombre completo](capturas-space-eyes-2026-10-07/02-lista-celular.jpg)

### La ficha de un equipo

Al tocar una tarjeta se abre su ficha, con cuatro pestañas: **Fotos**,
**Pantalla y fallas**, **Creativos** y **Equipo**. En **Fotos** está primero
**En vivo** (la vista en vivo se detiene sola a los 3 minutos para cuidar los
datos), luego la última **Captura Space Eyes**, la **Foto del cliente** y
**Comparar** las dos. A la derecha: energía, conexión, la pantalla de tu
inventario a la que está ligado (por su código) y los datos del equipo.

![Ficha de TLALPAN 985: título con su estado, código de pantalla y dirección; botones Tomar foto y Subir foto; la captura con la barra de estado encima; y a la derecha energía, conexión, pantalla asociada y detalles del equipo](capturas-space-eyes-2026-10-07/03-ficha-fotos.jpg)

![La misma ficha en un celular: los botones debajo del título y los selectores de la foto en dos renglones, sin cortarse](capturas-space-eyes-2026-10-07/04-ficha-celular.jpg)

Si sale **«El servicio de cámaras no responde en este momento»**, el servidor
de cámaras de tu empresa se está actualizando o reiniciando. Tus equipos siguen
trabajando y lo que tomen aparece cuando vuelva. Pulsa **Volver a intentar**
en unos minutos; si pasa más de una hora, abre un ticket de soporte.

## 4. Agregar un equipo *(etapa 2)*

![Agregar dispositivo: se elige Teléfono Android, Raspberry Pi o PC con cámara IP; cuántos equipos vas a instalar; los pasos y Generar código; y abajo la lista de códigos de vinculación con su estado y los equipos que los usaron](capturas-space-eyes-2026-10-07/08-agregar-dispositivo.jpg)

**Space Eyes › Equipos › Agregar dispositivo.** Necesitas permiso de edición en
Inventario.

Cada equipo nuevo entra con un **código de vinculación** que se genera ahí
mismo:

- sirve **una sola vez** (el primer equipo que lo usa lo gasta);
- **vence**: 1 hora el de un teléfono, 14 días el de una Raspberry o una PC;
- se puede **cancelar** desde la lista «Códigos de vinculación»;
- queda registrado quién lo generó y qué equipo lo usó.

Sin código, un equipo nuevo **no puede** entrar a tu empresa.

### Varios equipos con un solo código

Si vas a instalar muchos equipos a la vez (por ejemplo 20 teléfonos o 20
Raspberry), escribe cuántos en **«¿Cuántos equipos vas a instalar?»** antes de
generar el código. Así:

- **Teléfonos:** un solo QR para todos. Puedes proyectarlo o imprimirlo; cada
  teléfono lo escanea y entra como un equipo distinto.
- **Raspberry:** un solo archivo para todas: copias el mismo `user-data` y
  `network-config` en todas las microSD. Deja vacío el nombre del sitio y, cuando
  cada una aparezca en **Equipos**, le pones el de su sitio. Si usan WiFi, el
  archivo lleva la red de UN sitio: para sitios con otra red, genera otro.
- **Cuánto dura:** un día para teléfonos y 14 días para Raspberry o PC, o lo que
  elijas (1, 3, 7 o 14 días).

Los candados de un código que sirve varias veces:

- **Tope:** si pediste 20, el equipo 21 ya no entra.
- **Se cancela** en cualquier momento, aunque le queden usos.
- En **Códigos de vinculación** ves cuántos lleva («7 de 20 equipos») y **cuáles
  lo usaron**. Si aparece uno que no reconoces, dalo de baja desde su ficha.

### 4.1 Un teléfono Android

1. Instala la app **Space Eye** en el teléfono (el enlace de descarga está en la
   misma pantalla).
2. En SPACE OS elige **Teléfono Android** y pulsa **Generar código**. Aparece un
   **QR**.
3. Abre la app en el teléfono: la primera vez muestra **Vincular este
   teléfono**. Toca **Escanear código QR** y apunta al QR de la pantalla.
   - Si la cámara no lo lee, escribe el código (por ejemplo `ABCD-2345`) y la
     dirección del servidor que aparece en SPACE OS.
4. En unos segundos el teléfono aparece en **Equipos**. Ábrelo y ponle el nombre
   del sitio.

Si el teléfono dice que **el código no sirve**, venció, ya se usó o se canceló:
genera otro.

### 4.2 Una Raspberry Pi — se instala sola (recomendado)

No hace falta conectarse a la Raspberry, ni saber su IP, ni escribir comandos.

1. En SPACE OS elige **Raspberry Pi › Se instala sola**.
2. Escribe el **nombre del sitio** (opcional) y cómo se conecta a internet:
   - **WiFi**: nombre de la red y contraseña;
   - **Cable o módem**: no hay que escribir nada.
3. Pulsa **Descargar archivo para la microSD**. Se descarga
   `space-eye-raspberry-XXXXXXXX.zip`. La contraseña del WiFi solo queda dentro
   de ese archivo; no se envía a ningún servidor.
4. En tu computadora, graba la microSD con **Raspberry Pi Imager**:
   - Dispositivo: Raspberry Pi 5. Sistema: **Raspberry Pi OS Lite (64-bit)**.
   - Cuando pregunte si quieres personalizar la configuración, elige **No**.
5. Sin sacar la microSD, ábrela en el explorador de archivos (aparece como
   **bootfs**). Abre el `.zip` descargado y copia **user-data** y
   **network-config** a la microSD. Cuando pregunte, **reemplaza** los que trae.
6. Pon la microSD en la Raspberry. Conecta la cámara (cable 22↔15), el cable de
   red o el módem si se usa, y la **fuente de 5V/3A** (la de una laptop no
   alcanza).
7. En **5 a 15 minutos** aparece sola en **Equipos**.

Un mismo archivo sirve para **una** Raspberry y vence en 14 días. Para varias,
descarga uno por cada una.

> [!warning] Requisito
> La microSD tiene que grabarse con una imagen de Raspberry Pi OS **del 24 de
> noviembre de 2025 o posterior** (la que trae Imager hoy). Las anteriores no
> leen estos archivos.

### 4.3 Una Raspberry Pi — que ya está encendida

Si ya tienes la Raspberry funcionando y con internet:

1. En SPACE OS elige **Raspberry Pi › Ya está encendida** y pulsa **Generar
   código**.
2. Copia el comando que aparece y pégalo en una terminal de la Raspberry.
3. Aparece en **Equipos** en uno o dos minutos.

### 4.4 Una PC con cámara IP

1. En SPACE OS elige **PC con cámara IP** y pulsa **Generar código**.
2. Descarga el instalador **SpaceEyeAgente** en la PC del sitio y ábrelo como
   administrador.
3. En el asistente escribe la **dirección del servidor de tu empresa** y el
   **código** (los dos aparecen en SPACE OS), y los datos de la cámara IP.
4. La PC aparece en **Equipos** al terminar.

## 5. Administrar un equipo a distancia

En la ficha del equipo › **Equipo**:

- **Actualizar app**: instala la versión publicada. El equipo la prueba antes de
  reemplazar nada y, si la nueva no arranca, **regresa sola** a la anterior.
- **Actualizaciones:** la ficha dice si el equipo **se actualiza solo**, sin
  que nadie toque el teléfono, o si necesita a alguien en sitio. Desde la app
  0.16.4 los teléfonos con Android 12 o más nuevo se actualizan solos. El paso
  a la 0.16.4 todavía pide **un toque** en el teléfono, una sola vez. Las
  versiones anteriores a la 0.10.0 necesitan una visita. En **Equipos**, el
  filtro **«Se actualizan a mano»** lista los que necesitan una vuelta antes
  de actualizar la flota. Raspberry y PC siempre se actualizan solas.
- **Reiniciar app**: reinicia el programa del equipo.
- **Reiniciar equipo** *(solo Raspberry)*: reinicia la Raspberry completa. Es lo
  que destraba una cámara o una red que se quedaron colgadas.

![La pestaña Equipo de una Raspberry: versión del agente, Actualizar app, Reiniciar app y Reiniciar equipo](capturas-space-eyes-2026-10-07/07-equipo.jpg)

### 5.1 Creativos nuevos y pantalla apagada

En la ficha del equipo › **Creativos**:

- **Frecuencia**: deja **Continuo**. El equipo mira su pantalla todo el día
  sin gastar datos, así que **no se le escapa un creativo que sale una sola
  vez**. Mirando «cada 30 min» o más, un anuncio que pasa una vez entre dos
  miradas no se ve (el panel lo advierte).
- **Mandar las fotos nuevas**: *Al momento* (llega en cuanto aparece) o
  *Juntas cada 2, 4, 8 o 12 horas*. Juntas llega **una foto por creativo, la
  más nítida** que tomó; un creativo que se repite **no se vuelve a mandar**.
  Elegir «juntas» no ahorra datos (son las mismas fotos): sirve para recibirlas
  en tandas. Las fotos que esperan se guardan en el equipo y no se pierden si
  se reinicia.
- **Datos del chip este mes**: lo que el equipo lleva gastado contra el tope
  de **4 GB**. Las fotos de creativos pesan poco (unos 100 KB cada una, con un
  tope diario); casi todo el consumo es la **vista en vivo**.

En **Pantalla y fallas**:

- **Avisar al instante si la pantalla se apaga completa** (encendido de
  fábrica): si el equipo ve la pantalla entera apagada en su horario, avisa
  **en menos de un minuto** con su foto, sin esperar la siguiente revisión.
  Es **un solo aviso por apagón** y se cierra solo cuando la pantalla vuelve.
  De noche o con la lente tapada no avisa así: eso lo decide la revisión de
  siempre, que confirma dos veces.
- Lo tienen la **Raspberry 0.7.3** y la **app del teléfono 0.16.2** en
  adelante (se actualizan desde **Equipo › Actualizar app**). Los cambios de
  estos ajustes llegan al equipo en unos minutos.

![Creativos: Vigilar la pantalla encendido y «Vigilando en continuo»; fotos de hoy contra el tope del día, creativos en el catálogo, la frecuencia, Mandar las fotos nuevas (Al momento o Juntas cada 2, 4, 8 o 12 horas), los datos del chip del mes y los creativos nuevos detectados](capturas-space-eyes-2026-10-07/06-creativos.jpg)

![Pantalla y fallas: la pantalla marcada (gabinetes y horario), cuánto aprende, cada cuánto revisa y el interruptor «Avisar al instante si la pantalla se apaga completa»](capturas-space-eyes-2026-10-07/05-pantalla-y-fallas.jpg)

### 5.2 Las campañas que vendes: foto de prueba automática

Lo que se vende y se sube en **Operaciones** llega solo a los equipos de
Space Eyes. No hay que capturar nada dos veces.

- **Cuándo cuenta:** desde que la **reserva está confirmada** y su creativo
  **aprobado** y asignado a la pantalla, mientras la reserva esté vigente.
  Si se cancela, se retira el creativo o vence, el equipo deja de buscarla.
- **Cómo se liga:** por el **código de la pantalla**. El equipo de Space Eyes
  tiene que tener el mismo código que la pantalla en Inventario.
- **Qué hace el equipo:** baja la imagen del creativo **una sola vez** (unos
  50 KB) y, cuando la ve en su pantalla, **le toma foto al momento**, ligada a
  esa campaña. Es **una foto de prueba por campaña al día**, y no le quita
  lugar a las fotos de creativos nuevos.
- **Cuánto tarda en llegar al equipo:** unos minutos (máximo ~5) después de
  confirmar o asignar. Lo mismo para cualquier ajuste del panel.
- **Dónde se ve:** en Space Eyes › **Campañas** aparece marcada «De
  Operaciones» (se cambia allá, no aquí), y sus fotos en la galería del equipo.
- **Lo programático** (los slots que se venden por internet) sigue aparte:
  cualquier imagen que el equipo no conozca se fotografía como creativo nuevo.
  Los creativos en HTML entran por aquí, porque no traen imagen que reconocer.
- **Consumo:** con 10 campañas en una pantalla son unos 30 MB al mes de fotos
  de prueba. Cabe de sobra en los 4 GB.
- Lo tienen la **Raspberry 0.7.4** y la **app del teléfono 0.16.3** en adelante,
  con la vigilancia de creativos encendida.

![Space Eyes › Campañas: cada campaña con su creativo de referencia, equipos, fotos y periodo; las que llegaron de Operaciones dicen «De Operaciones» y «Se cambia en Operaciones»](capturas-space-eyes-2026-10-07/09-campanas.jpg)

### 5.3 Las demás pantallas del módulo

- **Fallas**: el historial de fallas de todos tus equipos (abiertas,
  recuperadas, las que no eran falla), con la foto al detectar y al recuperar.
  En el celular se ve como tarjetas.

  ![Fallas de pantalla: totales de abiertas, recuperadas y no eran falla, y el historial con fecha, equipo, falla, zona, estado, recuperación y evidencia](capturas-space-eyes-2026-10-07/10-fallas.jpg)

  ![Fallas en un celular: cada falla en una tarjeta con su estado, el equipo, las fechas y las fotos](capturas-space-eyes-2026-10-07/11-fallas-celular.jpg)

- **Comprobantes** (en inglés *PoD*; hasta el 17/11 se llamaba «Galería»):
  todas las fotos de los equipos, por fechas, origen (programada,
  pedida a mano, creativo nuevo, falla, campaña) y equipo; se puede descargar
  el álbum.

  ![Galería de fotos con filtros de fechas, origen y equipo](capturas-space-eyes-2026-10-07/12-galeria.jpg)

- **Gráficas**: energía, temperatura, señal y consumo de datos de cada equipo.

  ![Gráficas de un equipo: estado, temperatura, batería y consumo de datos](capturas-space-eyes-2026-10-07/13-graficas.jpg)

- **Programación**: fotos automáticas por horario, por equipo o por grupo.

  ![Programación de fotos: cada programación con a qué aplica, cuándo, la próxima foto y cuántas tomó](capturas-space-eyes-2026-10-07/14-programacion.jpg)

- **Ajustar texto**: el nombre, la fecha y la hora que se ven sobre las fotos.

  ![Ajustar texto: una foto de prueba con la marca encima y sus controles de tamaño, fuente y posición](capturas-space-eyes-2026-10-07/15-ajustar-texto.jpg)

## 6. Cuando tus equipos cambian de servidor *(etapa 3)*

Si tu empresa estrena su propio servidor de cámaras, nosotros pasamos tus
equipos al servidor nuevo **a distancia**, uno por uno. No tienes que hacer
nada ni ir a los sitios.

- Cada equipo conserva su nombre, su historial y sus fotos.
- Mientras se muda, puede dejar de comunicarse uno o dos minutos.
- Si el servidor nuevo no le responde, el equipo **regresa solo** al anterior
  en máximo 30 minutos, y lo verás en su registro como «La mudanza a … no se
  completó». No se pierde nada; se vuelve a intentar cuando esté resuelto.

## 7. Para quien administra la plataforma: activar Space Eyes a una empresa *(etapa 4)*

Esto lo hace el superadministrador en el servidor padre; la empresa no tiene
que hacer nada.

- **Empresa nueva:** en el panel de altas deja marcada **«Con Space Eyes»**. Su
  servidor nace con el servicio de cámaras listo (2 GB) y su dirección
  `eyes.<dominio>`. Si el dominio es de la empresa, debe apuntar **los dos**
  nombres a la IP que da el panel.
- **Activar o desactivar** a una empresa que ya existe: en el panel, la columna
  **space eyes** dice si lo tiene y, al pasar el cursor, la orden exacta, por
  ejemplo `node apps/flota/modulo.mjs --instancia pixeled --activar space-eyes`.
  Pide la frase de paso de la llave de licencias y deja constancia de quién y
  cuándo.
- Si la columna dice **«según config»**, la licencia de esa empresa es de
  antes y no dice nada de Space Eyes: lo tiene si su servidor está configurado.
  Activarlo o desactivarlo con la orden lo deja escrito en la licencia.
- **Al renovar la licencia** de una empresa a la que se le desactivó Space
  Eyes, firma con `--modulos ninguno`; sin esa opción la licencia nueva no
  dice nada y el módulo vuelve a depender de la configuración.
- En **15 minutos o menos** la empresa ve Space Eyes (o vuelve a ver la
  demostración, si se desactivó). **Desactivar no borra** equipos ni fotos.

## 8. Empresas que solo contratan Space Eyes *(24-nov-2026)*

Hay clientes que quieren las cámaras y nada más. Para ellos SPACE OS se
instala en su **edición «solo Space Eyes»**: es la misma aplicación y el
mismo diseño que Space Eyes tiene dentro de SPACE OS, pero recortada.

**Lo que ve la empresa:**

- En el menú, solo **Equipos, Galería, Campañas, Fallas y Ajustes** de Space
  Eyes, y **Administración** para dar de alta a su gente.
- Al entrar llega directo a **Equipos**. Si alguien abre una dirección de
  otro módulo (por ejemplo, un enlace viejo a Propuestas), lo regresa a
  Space Eyes.
- La primera vez, como en cualquier instancia, se le pide cambiar la
  contraseña temporal.

**Para quien administra la plataforma:**

- **Alta:** en el panel de altas, en «Qué contrató», elige **«Solo Space
  Eyes»**. Por línea de comandos es `--solo-eyes` en `instalar-hijo.sh` o
  `provision-instancia.sh`. Necesita lo mismo que «Con Space Eyes»: servidor
  de 2 GB. Los equipos entran por el mismo dominio de la instancia; no hace
  falta otro registro DNS.
- **Licencia:** fírmala con `--edicion eyes`. Space Eyes queda encendido
  solo. Al renovarla, repite `--edicion eyes`.
- **Si después compra SPACE OS completo:** fírmale una licencia sin
  `--edicion`. Al siguiente ciclo de actualización ve todo el sistema, con
  sus equipos y fotos intactos. No se migra nada.
- A una empresa de esta edición **no se le puede desactivar Space Eyes**
  con `modulo.mjs`: se quedaría con una pantalla vacía. Para darla de baja,
  se deja vencer la licencia.

## Pendiente de escribir

- Lo que cambie al pasar la flota de g500 a su Space Eye *(etapa 5)*.
