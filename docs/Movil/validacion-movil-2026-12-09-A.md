# Validación móvil — 2026-12-09 · Tanda A

- URL validada: `http://localhost:3421/spaces-dooh/` · BUILD_ID servido: `VLz8yzSCcxLRgX9Y0WA1Y` (el HTML servido lo contiene; coincide con `apps/web/.next/BUILD_ID` del worktree: **sí**)
- Rama y commit: `fix/vista-movil` @ `4b0ba811` (worktree `.claude/worktrees/network-vallas`)
- Anchos: 360 · 390 · 430 (emulación táctil, DPR 2) + horizontal 844×390 en las pantallas con tabla o mapa
- Pantallas recorridas: 17 (más 9 modales/paneles) · Hallazgos: **15 altos, 6 medios, 3 bajos**

> **Dato que cambia todas las medidas de tamaño:** el `font-size` raíz de la app es **14 px**
> (`getComputedStyle(html).fontSize`), así que las clases de Tailwind en `rem` miden un 87,5 %:
> `h-8` = 28 px, `h-9` = 31,5 px, `h-10` = 35 px, `h-11` = 38,5 px. Para llegar a 44 px hay que
> escribir `h-[44px]` / `min-h-[44px]`, **no** `h-11`.

> **La URL que me dieron (`/login/`, `/inicio/`) no existe sin prefijo:** la app tiene
> `basePath` `/spaces-dooh`. `http://localhost:3421/login/` devuelve el 404 sin estilos. Todo se
> validó bajo `/spaces-dooh/…`.

> **Cómo se midió el desborde:** el documento NUNCA desborda (`scrollWidth − clientWidth = 0` en
> todas), porque el `<main>` del shell es el contenedor que se desplaza (`overflow-y-auto` ⇒
> `overflow-x: auto`). El desborde real aparece como desplazamiento horizontal **dentro de
> `<main>`** (`main.scrollWidth − main.clientWidth`, columna «main» abajo). Es igual de grave: la
> página entera se corre de lado (ver `vallas-360.png`, el título queda «allas»).

## Resumen por pantalla

Valores: desborde horizontal de `<main>` en px (0 = no desborda).

| Pantalla | 360 | 390 | 430 | Peor hallazgo |
|---|---|---|---|---|
| login | 0 | 0 | 0 | M-15 ALTO (enlace 140×14) · M-16 inputs 13 px |
| inicio (Dashboard) | 0 | 0 | 0 | M-04 ALTO barra superior |
| menú lateral / barra superior | — | — | — | M-04, M-06, M-07 ALTO |
| inventario (Todos/Fijos/Digitales/Vallas) | 0 | 0 | 0 | M-08 ALTO pestaña Vallas inalcanzable |
| inventario › Alta manual | **96** | — | — | M-02 ALTO |
| vallas | **199** | **168** | **128** | M-01 ALTO |
| comercial | 0 | 0 | 0 | M-12 ALTO casilla 18×18 |
| propuestas (4 vistas; /crm/ redirige aquí) | 0 | 0 | 0 | M-05 ALTO botones 28 px |
| campanas | 0 | 0 | 0 | M-13 ALTO iconos 21×25 |
| campanas/[id] | 0 | 0 | 0 | M-13 ALTO · M-18 MEDIO |
| clientes | 0 | 0 | 0 | M-14 ALTO |
| network | 0 | 0 | 0 | M-05 (botones sm) |
| disponibilidad | 0 | 0 | 0 | M-10 ALTO calendario tapado |
| operaciones | 0 | 0 | 0 | M-22 BAJO |
| operaciones/ot/[id] | 0 | 0 | 0 | — (solo barra superior) |
| m/ot/[id] | 0 | 0 | 0 | — |
| imprenta | **115** | **84** | **44** | M-01 + M-09 ALTO |
| finanzas | **6** | 0 | 0 | M-11 ALTO |
| reportes | 0 | 0 | 0 | M-05 / M-24 |
| contrato/[id] (pública) | 0 | 0 | 0 | M-19 MEDIO |

Horizontal 844×390 (inventario, comercial, clientes, network, disponibilidad, finanzas, reportes,
imprenta, vallas): desborde 0 en todas; hallazgos M-17 y M-20.

## Hallazgos

### M-01 · ALTO · Vallas, Imprenta, Finanzas — la página entera se desplaza de lado (componente compartido `CardColapsable`)
- Dónde: 360, 390 y 430.
- Medida: `main.scrollWidth − clientWidth` = **vallas 199 / 168 / 128 px**, **imprenta 115 / 84 / 44 px**, finanzas 6 px (360). Culpables: `div.ml-auto.shrink-0` con el texto del subtítulo/resumen («Un dibujo por sitio, con lo libre…» termina en x=412; «No van en el mismo sitio…» en x=549; «Por fecha de inicio…» en x=449; «Lo que cada imprenta pide…» en x=465), y en Finanzas `div.flex.shrink-0.items-center.gap-2` (selector de periodo + botón plegar) termina en x=356 con `main` de 350.
- Origen: `apps/web/components/demo/ui/CardColapsable.tsx:112` — `<div className="ml-auto shrink-0">{resumen}</div>`: con `shrink-0` el bloque mide su `max-content` (una sola línea de texto largo) aunque baje de renglón por el `flex-wrap` de la línea 100. Y `CardColapsable.tsx:113` — `flex shrink-0 items-center gap-2` en la zona de acción.
- Captura: ![](capturas/2026-12-09/vallas-360.png) · ![](capturas/2026-12-09/imprenta-430.png) · ![](capturas/2026-12-09/finanzas-360.png)
- Arreglo sugerido: línea 112 → `<div className="ml-auto min-w-0 max-w-full">`; línea 113 → `<div className="flex min-w-0 flex-wrap items-center gap-2" …>`. (Aparece en 56 archivos de `apps/web`, pruebas incluidas: el arreglo corrige todas las tarjetas plegables.)

### M-02 · ALTO · Inventario › Alta manual — las pestañas «Precios / Imágenes» empujan la página 96 px (componente compartido `Tabs`)
- Dónde: 360 (en 390/430 no se abrió el panel; ver «No verificado»).
- Medida: `main` desborda **96 px**; botones de pestaña «Precios» right=364 y «Imágenes» right=446 con `main` de 350.
- Origen: `apps/web/components/demo/ui/Tabs.tsx:18` — `RTabs.List className="flex gap-1 border-b border-border"` sin desplazamiento propio; disparadores en `Tabs.tsx:23-26` sin `shrink-0`. Lo usan `inventario/NuevaPantallaForm.tsx`, `space-eyes/AjustesSE.tsx`, `space-eyes/FichaEquipo.tsx` y `app/(app)/(shell)/administracion/page.tsx`.
- Captura: ![](capturas/2026-12-09/inventario-alta-manual-360.png) (la barra de desplazamiento horizontal de `main` se ve abajo)
- Arreglo sugerido: línea 18 → `className="flex gap-1 overflow-x-auto border-b border-border [scrollbar-width:none]"`; en la línea 24 añadir `shrink-0 whitespace-nowrap` a la clase del disparador.

### M-03 · ALTO · Todos los modales y fichas laterales — el botón «Cerrar» se encoge hasta 16 px de ancho (componentes compartidos `Modal` y `Sheet`)
- Dónde: 360 (medido en 7 modales y 1 ficha lateral).
- Medida: «Cerrar» **16×28** en «Nuevo sitio de vallas», **25×28** en «Nueva propuesta», 28×28 en Nueva OT, Nueva orden, Nuevo cliente, Nueva valla, Nueva oportunidad, Nueva pantalla. El modal ocupa 0–360 y sus pies quedan a la vista (sin desborde).
- Origen: `apps/web/components/demo/ui/Modal.tsx:59` y `apps/web/components/demo/ui/Sheet.tsx:42` — `flex h-8 w-8 items-center justify-center rounded …` sin `shrink-0`, dentro de `flex … justify-between` (`Modal.tsx:46`, `Sheet.tsx:29`) con un título/subtítulo largo que se lo come.
- Captura: ![](capturas/2026-12-09/vallas-nuevo-sitio-360.png) · ![](capturas/2026-12-09/propuestas-nueva-360.png)
- Arreglo sugerido: en las dos líneas → `-mr-2 -mt-2 flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded text-muted hover:bg-surface-2`.

### M-04 · ALTO · Barra superior (todas las pantallas del shell) — botón de menú y campana encogidos, textos partidos en dos renglones
- Dónde: 360 y 390 (en 430 el menú ya mide 32).
- Medida: «Abrir menú» **26×32** (360) / 29×32 (390) aunque la clase dice `h-9 w-9`; «Notificaciones» **25×32**; «Vista de Administrador» y «Revisor local» ocupan dos renglones cada uno (captura).
- Origen: `apps/web/components/demo/shell/Topbar.tsx:48` (botón de menú sin `shrink-0`), `:72` (campana sin `shrink-0`), `:53` (`<span>` de «Vista de …» sin ocultarse en móvil), `:131` + `:134` (nombre del usuario siempre visible).
- Captura: ![](capturas/2026-12-09/inicio-360.png)
- Arreglo sugerido: `:48` y `:72` → añadir `shrink-0` y cambiar `h-9 w-9` por `h-[44px] w-[44px] md:h-9 md:w-9`; `:53` → `<span className="hidden truncate sm:inline">`; `:134` → `<span className="hidden max-w-[10rem] truncate sm:inline">{usuario?.nombre ?? …}</span>` y en `:131` añadir `shrink-0 h-[44px] md:h-9`.

### M-05 · ALTO · Botones `size="sm"` en toda la app miden 28 px de alto (componente compartido `Button`)
- Dónde: 360, 390, 430 (no depende del ancho).
- Medida: 28 px de alto en «Cancelar / Crear OT / Crear orden / Guardar / Crear propuesta» (pie de 6 modales), «Nueva propuesta» 141×28, «Nuevo cliente» 121×28, «Nuevo sitio / Nueva valla / Editar / Borrar» en Vallas (Borrar 35×28), «Imagen / Código» en la ficha de campaña.
- Origen: `apps/web/components/demo/ui/Button.tsx:50` — `sm: 'min-h-8 px-3 text-[13px]'` (= 28 px con raíz de 14 px).
- Captura: ![](capturas/2026-12-09/vallas-nuevo-sitio-360.png)
- Arreglo sugerido: `sm: 'min-h-[44px] px-3 text-[13px] sm:min-h-8'` (y `md` en la 51: `min-h-[44px] px-4 text-sm font-semibold sm:min-h-10`).

### M-06 · ALTO · Menú lateral móvil — opciones de 25 px de alto
- Dónde: 360 (el cajón es el mismo en 390/430).
- Medida: el cajón abre (0→224 px, `max-w-[80%]`), tiene velo, desplaza su lista (769 vs 666) y **se cierra al elegir** (comprobado: tras tocar «Network» `aside.right = 0`). Pero cada opción mide **200×25**, cada cabecera de sección **200×23** y «Cerrar menú» **28×28**.
- Origen: `apps/web/components/demo/shell/Sidebar.tsx:139` (`'gap-2.5 px-2.5 py-1.5'`), `:278` (cabecera `px-2.5 py-1.5 … text-[10px]`), `:404` (cerrar `h-8 w-8`).
- Captura: ![](capturas/2026-12-09/menu-360.png)
- Arreglo sugerido: `:139` → `'gap-2.5 px-2.5 py-1.5 min-h-[44px] md:min-h-0'`; `:278` añadir `min-h-[40px] md:min-h-0`; `:404` → `h-[44px] w-[44px]`.

### M-07 · ALTO · Barra superior — candado de cambios y borrado de notificaciones
- Dónde: 360, 390, 430.
- Medida: candado «Los cambios de dinero… necesitan contraseña» **31×28**; en el panel de notificaciones (cabe: 0–280 px) «Borrar todas» **90×19** y la X de cada aviso **21×21**.
- Origen: `apps/web/components/demo/shell/DesbloqueoCambios.tsx:95` (`inline-flex h-8 … px-2.5`), `apps/web/components/demo/shell/Topbar.tsx:100` (`px-2 py-1 text-[11px]`), `apps/web/components/demo/shell/ItemNotificacion.tsx:72` (`h-6 w-6`).
- Captura: ![](capturas/2026-12-09/notificaciones-360.png)
- Arreglo sugerido: `DesbloqueoCambios.tsx:95` → `'inline-flex h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md border px-2.5 text-[12px] transition-colors md:h-8 md:min-w-0'`; `Topbar.tsx:100` → `min-h-[44px] px-3 py-2 md:min-h-0 md:px-2 md:py-1`; `ItemNotificacion.tsx:72` → `h-[44px] w-[44px] md:h-6 md:w-6` (quitar `mt-1.5` en móvil: `md:mt-1.5`).

### M-08 · ALTO · Inventario — la pestaña «Vallas» queda fuera y no se puede tocar
- Dónde: 360, 390 y 430.
- Medida: pestañas a 37–143, 146–245, 249–364, **368–468**; contenedor de pestañas 32–318 (360) / 32–389 (430), `scrollWidth 435`; la tarjeta que las contiene recorta (`overflow-hidden`, borde derecho 329 en 360). «Digitales» sale cortada y «Vallas» invisible en los tres anchos; al activarla por código la pestaña activa ni se ve.
- Origen: `apps/web/components/demo/inventario/ResumenInventario.tsx:342` (`flex w-full gap-1 … p-1 sm:w-auto`, sin envolver ni desplazar) y `:308` (`inline-flex flex-1 … whitespace-nowrap … px-3`).
- Captura: ![](capturas/2026-12-09/inventario-tabla-360.png) · ![](capturas/2026-12-09/inventario-vallas-360.png) · ![](capturas/2026-12-09/inventario-pestanas-430.png)
- Arreglo sugerido: `:342` → `className="grid w-full grid-cols-2 gap-1 rounded-md border border-border bg-surface-2 p-1 sm:flex sm:w-auto"`; `:308` → `'inline-flex min-w-0 items-center justify-center gap-2 whitespace-nowrap rounded px-3 py-2 min-h-[44px] text-[13px] sm:min-h-0 sm:flex-none sm:px-4'`.

### M-09 · ALTO · Imprenta — las miniaturas del arte se salen de la tarjeta
- Dónde: 360 y 390 (en 430 ya caben; el desborde restante de 430 es M-01).
- Medida: miniatura `width: 288px` fijo, de x=82 a **x=370**; la caja del arte va de 71 a 315 (pierde 40 px por `ml-10`). 31 miniaturas así en la pantalla.
- Origen: `apps/web/components/operaciones/ArteEnSitio.tsx:52` (`ancho = Math.round(alto * dibujada)`) y `:58-61` (`shrink-0` + `style={{ width: ancho, height: alto }}`); `apps/web/app/(app)/(shell)/imprenta/page.tsx:661` (`ml-10`).
- Captura: ![](capturas/2026-12-09/imprenta-360.png)
- Arreglo sugerido: `ArteEnSitio.tsx:61` → `style={{ width: ancho, maxWidth: '100%', aspectRatio: \`${ancho} / ${alto}\` }}` (sin `height` fijo) y en `:58` cambiar `shrink-0` por `min-w-0`; `imprenta/page.tsx:661` → `ml-0 rounded-md … sm:ml-10`.

### M-10 · ALTO · Disponibilidad — la columna fija tapa todo el calendario
- Dónde: 360 (y 390/430, contenedor 337/377 px).
- Medida: primera columna `position: sticky` de **301 px** dentro de un contenedor de **307 px**; desplazando la tabla 400 px la columna sigue ocupando 22→323 de 22→329: de los periodos solo se ven **6 px**.
- Origen: `apps/web/app/(app)/(shell)/disponibilidad/page.tsx:281` (`sticky left-0 z-10 min-w-[220px]`) y `:298` (celda sin ancho máximo; el `truncate` de `:299` no actúa).
- Captura: ![](capturas/2026-12-09/disponibilidad-360.png) · ![](capturas/2026-12-09/disponibilidad-desplazada-360.png)
- Arreglo sugerido: `:281` → `sticky left-0 z-10 min-w-[8.5rem] max-w-[9rem] bg-surface px-3 py-2 … sm:min-w-[220px] sm:max-w-none`; `:298` → `sticky left-0 z-10 max-w-[9rem] bg-surface px-3 py-1.5 sm:max-w-none`.

### M-11 · ALTO · Finanzas — «Registrar pago» y «Recordar» de 17 px de alto
- Dónde: 360, 390, 430.
- Medida: «Registrar pago» **88×17**, «Recordar» **61×17**, «Pagos y comprobantes» **127×12**.
- Origen: `apps/web/app/(app)/(shell)/finanzas/page.tsx:1105` y `:1113` (`px-2 py-0.5 text-[11px]`), `:1092` (enlace `text-[11px]`).
- Captura: ![](capturas/2026-12-09/finanzas-360.png)
- Arreglo sugerido: `:1105` y `:1113` → añadir `min-h-[44px] px-3 py-2 sm:min-h-0 sm:px-2 sm:py-0.5`; `:1092` → añadir `min-h-[44px] sm:min-h-0`.

### M-12 · ALTO · Comercial — la casilla «Seleccionar para reservar» mide 18×18
- Dónde: 360, 390, 430.
- Medida: **18×18** (forzado por `style`), es la acción principal de la lista.
- Origen: `apps/web/app/(app)/(shell)/comercial/page.tsx:465` (`flex h-4.5 w-4.5 shrink-0 …`) y `:468` (`style={{ height: 18, width: 18 }}`).
- Captura: ![](capturas/2026-12-09/comercial-360.png)
- Arreglo sugerido: el `<button>` pasa a `-m-3 flex h-[44px] w-[44px] shrink-0 items-center justify-center` (sin el `style`) y el cuadro visible va en un `<span className="flex h-[18px] w-[18px] items-center justify-center rounded border …">` dentro.

### M-13 · ALTO · Campañas (lista y ficha) — iconos de acción de 18–25 px
- Dónde: 360, 390, 430.
- Medida: lista: «Ocultar de mi lista» y «Minimizar» **21×25** (dentro de una fila que navega al tocar); ficha: «Bajar creativo» **18×18** (×6).
- Origen: `apps/web/app/(app)/(shell)/campanas/page.tsx:372` y `:382` (`rounded p-1`); `apps/web/components/demo/campanas/ActualizarCampana.tsx:457` y `apps/web/components/demo/campanas/ValidacionPanel.tsx:221` (`inline-flex h-5 w-5 …`).
- Captura: ![](capturas/2026-12-09/campanas-lista-360.png)
- Arreglo sugerido: `campanas/page.tsx:372,382` → `flex h-[44px] w-[44px] items-center justify-center rounded text-muted … sm:h-auto sm:w-auto sm:p-1`; `ActualizarCampana.tsx:457` y `ValidacionPanel.tsx:221` → `inline-flex h-[44px] w-[44px] shrink-0 … sm:h-5 sm:w-5`.

### M-14 · ALTO · Clientes — «Editar» y «Borrar» de 28×21, al final de una tabla de 728 px
- Dónde: 360, 390, 430.
- Medida: botones **28×21**; tabla 728 px en contenedor de 316 (360): las acciones solo aparecen desplazando la tabla.
- Origen: `apps/web/app/(app)/(shell)/clientes/page.tsx:266` y `:277` (`px-2 py-1 text-[12px]`).
- Captura: ![](capturas/2026-12-09/clientes-360.png)
- Arreglo sugerido: `:266` y `:277` → añadir `min-h-[44px] min-w-[44px] justify-center sm:min-h-0 sm:min-w-0`. (La tabla en sí: M-21.)

### M-15 · ALTO · Login — «¿Olvidaste tu contraseña?» de 14 px de alto
- Dónde: 360, 390, 430.
- Medida: **140×14**.
- Origen: `apps/web/app/(app)/login/page.tsx:345` (`text-[12px] … hover:underline`, sin relleno).
- Captura: ![](capturas/2026-12-09/login-360.png)
- Arreglo sugerido: `className="inline-flex min-h-[44px] items-center px-1 text-[12px] text-muted hover:text-info hover:underline sm:min-h-0"`.

### M-16 · MEDIO · Toda la app — los campos de texto miden 12–13 px y iOS hace zoom al tocarlos (global)
- Dónde: 360, 390, 430.
- Medida: inputs con `font-size` < 16 px: login 2, inventario 20, vallas 44, ficha de campaña 16, Nueva propuesta 27, Nueva oportunidad 19, Nuevo sitio 14, Nuevo cliente 10. Valores 13 px (`text-[13px]`) y 12 px (`text-[12px]`).
- Origen: no hay regla global para móvil en `apps/web/app/globals.css` (66 líneas, sin `@media`); la clase está repetida en cada pantalla (p. ej. `apps/web/app/(app)/login/page.tsx:19`, `apps/web/components/vallas/ImagenesPorValla.tsx:269`).
- Captura: ![](capturas/2026-12-09/propuestas-nueva-360.png)
- Arreglo sugerido: un solo bloque en `globals.css`: `@media (max-width: 767px) { input:not([type=checkbox]):not([type=radio]), select, textarea { font-size: 16px !important; } }`.

### M-17 · MEDIO · Horizontal (844×390) — el menú lateral de escritorio se queda fijo y come el 25 % de la pantalla (shell compartido)
- Dónde: 844×390 en las 9 pantallas probadas.
- Medida: `aside` de **210 px** visible, `main` de 581 px de ancho y **341 px** de alto útil (barra superior 49).
- Origen: `apps/web/components/demo/shell/Sidebar.tsx:375` (`hidden … md:flex`), `:384` (cajón `md:hidden`) y `apps/web/components/demo/shell/Topbar.tsx:48` (botón `md:hidden`).
- Captura: ![](capturas/2026-12-09/comercial-mapa-844h.png)
- Arreglo sugerido: subir el corte a `lg` en los tres sitios: `Sidebar.tsx:375` `lg:flex`, `Sidebar.tsx:384` `lg:hidden`, `Topbar.tsx:48` `lg:hidden`.

### M-18 · MEDIO · Ficha de campaña — la lista de las otras campañas ocupa la primera pantalla
- Dónde: 360, 390, 430.
- Medida: la lista abierta mide 60vh; el «← Campañas» y el título de la campaña abierta empiezan en y≈564 de 740.
- Origen: `apps/web/components/demo/campanas/CampanasNav.tsx:118` (`max-h-[60vh] … lg:max-h-[calc(100vh-6rem)]`), abierta por omisión (`:34`, `useMenuCampanasPlegado`).
- Captura: ![](capturas/2026-12-09/campana-detalle-360.png)
- Arreglo sugerido: `:118` → `max-h-[30vh] … lg:max-h-[calc(100vh-6rem)]` y que `useMenuCampanasPlegado` arranque plegado cuando `!matchMedia('(min-width: 1024px)').matches`.

### M-19 · MEDIO · Contrato (y los demás documentos imprimibles) — el texto queda en una columna de 139 px
- Dónde: 360 (y 390/430).
- Medida: `.doc-hoja` con `padding: 2.5cm` = **94,5 px por lado**; el párrafo mide **139 px** de ancho, justificado, con huecos y guiones en cada renglón.
- Origen: `apps/web/app/(app)/demo.css:296` (`.demo-root .doc-hoja { … padding: 2.5cm; }`). Lo comparten `contrato/[id]`, `firmar/[token]`, `propuesta/[id]` y `finanzas/ComprobanteDialog.tsx`.
- Captura: ![](capturas/2026-12-09/contrato-360.png)
- Arreglo sugerido: añadir tras la línea 300: `@media screen and (max-width: 640px) { .demo-root .doc-hoja { padding: 1.25rem; text-align: left; } }`.

### M-20 · MEDIO · Comercial en horizontal — el mapa (560 px) es más alto que lo visible (341 px)
- Dónde: 844×390.
- Medida: mapa **581×560** en un `main` de 341 px de alto; el gesto de desplazar arrastra el mapa en vez de la página.
- Origen: `apps/web/app/(app)/(shell)/comercial/page.tsx:595` (`h-[560px] w-full`) y `:378` (`max-h-[560px]`).
- Captura: ![](capturas/2026-12-09/comercial-mapa-844h.png)
- Arreglo sugerido: `:595` → `h-[min(560px,70vh)] min-h-[240px] w-full`; `:378` → `max-h-[min(560px,70vh)]`.

### M-21 · MEDIO · Inventario y Clientes — tablas anchas sin vista de tarjetas
- Dónde: 360, 390, 430.
- Medida: Inventario: tabla **1209 px** en 307 (filas de 72 px, solo se ve la columna «Pantalla»); Clientes: **728 px** en 316, celdas de una palabra por renglón (filas de ~125 px). Tienen su propio `overflow-x-auto` (la página no se corre) y barra visible, pero las acciones quedan fuera.
- Origen: `apps/web/components/demo/inventario/InventarioTabla.tsx:578` (`w-full min-w-[920px]`); `apps/web/app/(app)/(shell)/clientes/page.tsx:160` (`w-full text-[13px]`).
- Captura: ![](capturas/2026-12-09/inventario-tabla-360.png) · ![](capturas/2026-12-09/clientes-360.png)
- Arreglo sugerido: mínimo, hacer fija la primera columna y las acciones al alcance: en Clientes `whitespace-nowrap` en las celdas de `clientes/page.tsx` y `sticky right-0 bg-surface` en la celda de acciones; ideal, vista de tarjetas `sm:hidden` + tabla `hidden sm:block` en las dos.

### M-22 · BAJO · Indicadores en una sola columna empujan el contenido ~450 px (patrón repetido)
- Dónde: 360, 390, 430.
- Medida: rejilla de 4 indicadores de **449 px** de alto en Operaciones; igual en Inventario, Comercial, Finanzas, Propuestas, Network, Imprenta, Disponibilidad.
- Origen: `grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4` en 20 sitios, p. ej. `apps/web/app/(app)/(shell)/operaciones/page.tsx:159`, `apps/web/components/demo/inventario/ResumenInventario.tsx:173`, `apps/web/app/(app)/(shell)/comercial/page.tsx:252`, `apps/web/components/demo/finanzas/TableroPeriodo.tsx:149`.
- Captura: ![](capturas/2026-12-09/operaciones-360.png)
- Arreglo sugerido: `grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4` y en `apps/web/components/demo/KPICard.tsx:36` `p-3 sm:p-4`; **probar con cifras de dinero** (p. ej. «$ 696,774.15» del Dashboard) antes de darlo por bueno.

### M-23 · BAJO · Botón «Minimizar» de las tarjetas plegables 14×18 (compartido)
- Dónde: todas.
- Medida: **14×18**. Bajo porque toda la cabecera es clicable (`CardColapsable.tsx:103`, `onClick={alternar}`).
- Origen: `apps/web/components/demo/ui/CardColapsable.tsx:120`.
- Arreglo sugerido: añadir `flex h-[32px] w-[32px] items-center justify-center`.

### M-24 · BAJO · Letra de 10–11 px en datos secundarios
- Dónde: todas. Medida (elementos con texto < 12 px): campanas 173, imprenta 184, disponibilidad 162, vallas 82, inicio 42.
- Origen (ejemplos): cabeceras de sección del menú `Sidebar.tsx:278` (`text-[10px]`), contador de la campana `Topbar.tsx:76` (`text-[10px]`), cabeceras de tabla de Reportes (`text-[11px] uppercase`), `disponibilidad/page.tsx:303` (`text-[11px]`).
- Arreglo sugerido: `text-[11px] sm:text-[10px]` → `text-[12px] md:text-[10px]` en las cabeceras del menú; resto, opcional.

## Componentes compartidos implicados

Lo primero que conviene tocar: cada uno arregla varias pantallas de golpe.

| Componente | Hallazgo | Pantallas que corrige |
|---|---|---|
| `components/demo/ui/CardColapsable.tsx:112-113` | M-01 | Vallas, Imprenta, Finanzas (y todas las que la usan) |
| `components/demo/ui/Modal.tsx:59` · `Sheet.tsx:42` | M-03 | todos los modales y fichas laterales |
| `components/demo/ui/Button.tsx:50` | M-05 | todos los botones `sm` (pies de modal, altas, Editar/Borrar) |
| `components/demo/shell/Topbar.tsx:48,53,72,131` | M-04 | todas las pantallas del shell |
| `components/demo/shell/Sidebar.tsx:139,278,404` (+375/384) | M-06, M-17 | menú en todas |
| `components/demo/shell/DesbloqueoCambios.tsx:95` · `ItemNotificacion.tsx:72` | M-07 | todas |
| `components/demo/ui/Tabs.tsx:18` | M-02 | Alta manual, Space Eyes (ajustes y ficha), Administración |
| `app/globals.css` | M-16 | todos los formularios |
| `app/(app)/demo.css:296` | M-19 | contrato, firmar, propuesta imprimible, comprobante |

## No verificado

- **propuestas/[id], p/[id], propuesta/[id], crm/oportunidades/[id]**: la base no tiene ninguna propuesta ni oportunidad («Aún no hay propuestas», «Todavía no hay oportunidades»). Crearlas sería escribir datos. `/crm/` redirige a `/propuestas/` (sí verificado). `/propuesta/` sin id manda al login.
- **portal/[token]**: ninguna de las 9 campañas tiene portal activo (sin enlace en la ficha); el token de demo `telco-andina-2026` responde «Enlace no válido».
- **firmar/[token]**: el enlace se genera desde el panel de firmas (acción que escribe); no se generó. Comparte `.doc-hoja` con el contrato, así que M-19 le aplica.
- **Formulario de una OT abierta** en `operaciones/ot/[id]` y `m/ot/[id]`: las 114 OT están completadas («Abiertas 0»); se vio solo el estado «OT cerrada».
- **Teclado del celular sobre los modales**: la emulación de Chrome no levanta el teclado virtual. Los modales usan `max-h-[90vh]` (`Modal.tsx:43`), que en iOS no se encoge con el teclado; no se pudo medir.
- **Modales en 390/430 y en horizontal**: medidos solo en 360 (el peor caso). El panel «Alta manual» (M-02) no se reabrió en 390/430.
- Capturas a 390 y 430 solo de Inventario (430) e Imprenta (430); en el resto hay medida de los tres anchos pero captura de 360.
- Consola: un aviso de maplibre («Expected value to be of type number, but found null») ×2; ningún error.
