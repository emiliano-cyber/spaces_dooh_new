# Revalidación móvil — 2026-12-09 · Tanda A

- URL validada: `http://localhost:3421/spaces-dooh/` · BUILD_ID servido: `YHhencrMCtEs8ZqCKFDMY` (el HTML servido lo contiene; coincide con `apps/web/.next/BUILD_ID` del worktree: **sí**)
- Rama y commit: `fix/vista-movil` @ `1a5d1615` (tanda A `28441d7b` + tanda B `1a5d1615`)
- Anchos: 360 · 390 · 430 (emulación táctil, DPR 2) + horizontal 844×390 (Comercial, Imprenta, Vallas) + escritorio 1024 y 1280 (Dashboard, Inventario)
- Datos: a mitad de la revalidación se sembraron datos de ejemplo (13 propuestas, 23 campañas, 77 OT…). Lo que cambió por tener más filas no se cuenta como regresión; lo que se rompe con datos sí se reporta como nuevo.
- Desborde medido en el `<main>` del shell (`main.scrollWidth − main.clientWidth`); en páginas públicas, en el documento.
- Resultado: de 24 hallazgos, **21 CORREGIDOS** y **3 SIGUEN** (M-09 parcial, M-23, M-24 parcial). **Problemas nuevos: 20** — 7 altos, 7 medios, 6 bajos.

## 1 · Estado de los hallazgos de la tanda A

| Id | Gravedad | Estado | Medida nueva |
|---|---|---|---|
| M-01 | ALTO | **CORREGIDO** | `main` desborda 0 / 0 / 0 en Vallas, Finanzas e Imprenta 390/430 (antes Vallas 199/168/128, Imprenta 115/84/44, Finanzas 6). El residuo de Imprenta a 360 es otro componente: ver M-09 |
| M-02 | ALTO | **CORREGIDO** | Alta manual: `main` 0 en los tres anchos; las pestañas se desplazan dentro de su lista (sobrante 117 / 86 / 46 px), cada una 44 px de alto |
| M-03 | ALTO | **CORREGIDO** | «Cerrar» 44×44 en «Nuevo sitio de vallas» (borde derecho 350) y en la ficha lateral de contrato (Sheet) |
| M-04 | ALTO | **CORREGIDO** | Barra: menú 44×44, candado 44×44, campana 44×44, cuenta 56×44; «Vista de…» y el nombre ocultos en celular |
| M-05 | ALTO | **CORREGIDO** | Pie de modal «Cancelar» 75×44, «Crear sitio» 82×44 (el ancho de los botones de solo icono, ver N-16) |
| M-06 | ALTO | **CORREGIDO** | Cajón: 32 opciones de 44 px mínimo, cabeceras 200×40, «Cerrar menú» 44×44; se cierra al elegir (`aside.right = 0` tras tocar Network) |
| M-07 | ALTO | **CORREGIDO** | «Borrar todas» 97×44, X de cada aviso 44×44, candado 44×44 |
| M-08 | ALTO | **CORREGIDO** | Pestañas 2×2 de 44 px: Todos 26–189, Fijos 192–355, Digitales 26–189, Vallas 192–355 (390); igual en 360 y 430 |
| M-09 | ALTO | **SIGUE (parcial)** | Las miniaturas de `ArteEnSitio` ya caben (130 medidas, ninguna sale de su caja). Pero Imprenta a 360 **sigue desbordando 6 px**: `figure.m-0` con un `svg` de 288 px fijo (x 68→356, `main` de 350) en `PiezasImpresion.tsx:461-466`. 390/430: 0 |
| M-10 | ALTO | **CORREGIDO** | Columna fija 126 px; desplazada 400 px quedan visibles 202 / 232 / 272 px de periodos (antes 6) |
| M-11 | ALTO | **CORREGIDO** | «Registrar pago» 95×44, «Recordar» 68×44 |
| M-12 | ALTO | **CORREGIDO** (pero ver N-10) | Casilla 44×44 en los tres anchos; ahora pinta un recuadro gris |
| M-13 | ALTO | **CORREGIDO** | Lista: «Ocultar de mi lista» y «Minimizar» 44×44; ficha: «Bajar creativo» 44×44 (×11) en 360/390/430 |
| M-14 | ALTO | **CORREGIDO** | «Editar»/«Borrar» 44×44, columna de acciones `sticky` (232–339 antes y después de desplazar 200 px) |
| M-15 | ALTO | **CORREGIDO** | Login sin ningún control < 44 px |
| M-16 | MEDIO | **CORREGIDO** | Campos con letra < 16 px: 0 en login, Inventario, Alta manual, Nuevo sitio, OT, Comercial, públicas |
| M-17 | MEDIO | **CORREGIDO** | 844×390: `aside` fijo `display:none`, `main` 844 px de ancho |
| M-18 | MEDIO | **CORREGIDO** | Ficha de campaña: el `h1` empieza en y=128 (antes 564); lista de campañas plegada (0 px) |
| M-19 | MEDIO | **CORREGIDO** | `.doc-hoja` con 17,5 px de margen; párrafo de 293 / 323 / 363 px (antes 139), alineado a la izquierda. Contrato y página de firma |
| M-20 | MEDIO | **CORREGIDO** | Mapa de Comercial 791×273 en 844×390 (70vh); 329×518 en 360×740 |
| M-21 | MEDIO | **CORREGIDO** (mínimo pedido) | Inventario: casilla (11–46) y nombre (46–186) se quedan fijos al desplazar 400 px. Clientes: acciones fijas. Detalles en N-17 y N-20 |
| M-22 | BAJO | **CORREGIDO** | Rejilla de indicadores de Operaciones 216–219 px de alto (antes 449). Ningún importe se sale: «$ 3,484,640.00» cabe a 14 px en 146 px (sobran 10 px) |
| M-23 | BAJO | **SIGUE** | «Minimizar» de `CardColapsable` 28×28 (antes 14×18): `h-8 w-8` = 28 px con la raíz de 14 px, sigue < 32 |
| M-24 | BAJO | **SIGUE (parcial)** | Cabeceras del menú a 12 px (corregido). Siguen elementos de < 12 px dentro de `main`: Inventario 46, Dashboard 42–49 (lo «opcional» del arreglo) |

## 2 · Resumen por pantalla (desborde de `main`, px)

| Pantalla | 360 | 390 | 430 | Peor problema hoy |
|---|---|---|---|---|
| login | 0 | 0 | 0 | — |
| inicio (Dashboard) | 0 | 0 | 0 | N-07 ALTO |
| menú / barra | — | — | — | N-08 (Plegar todas 25×25) |
| inventario | 0 | 0 | 0 | N-04 ALTO |
| inventario › Alta manual | 0 | 0 | 0 | N-19 BAJO |
| vallas | 0 | 0 | 0 | N-09 MEDIO |
| comercial | 0 | 0 | 0 | **N-01 ALTO** |
| propuestas (Resumen/Propuestas/Seguimiento/Prospectos) | 0 | 0 | 0 | N-11 MEDIO |
| propuestas/[id] | 0 | 0 | 0 | N-12 MEDIO · N-05 ALTO |
| campanas | 0 | 0 | 0 | — |
| campanas/[id] | 0 | 0 | 0 | N-08 |
| clientes | 0 | 0 | 0 | N-20 BAJO |
| network | 0 | 0 | 0 | N-08 |
| disponibilidad | 0 | 0 | 0 | N-08 |
| operaciones | 0 | 0 | 0 | N-08 |
| operaciones/ot/[id] (OT **pendiente**) | 0 | 0 | 0 | — |
| m/ot/[id] (OT pendiente) | 0 | 0 | 0 | — |
| imprenta | **6** | 0 | 0 | M-09 ALTO |
| finanzas | 0 | 0 | 0 | N-08 |
| reportes | 0 | 0 | 0 | **N-03 ALTO** |
| contrato/[id] | 0 | 0 | 0 | N-18 BAJO |
| p/aa6ddb… (seguimiento) | 0 | 0 | 0 | N-14 MEDIO |
| p/d3d7c7… (propuesta) | 0 | 0 | 0 | **N-02 ALTO** |
| portal/cc3143… | 0 | 0 | 0 | — |
| portal/758a53… | 0 | 0 | 0 | — |
| firmar/86f6e6… | 0 | 0 | 0 | (enlace no válido, ver «No verificado») |

Horizontal 844×390: Comercial, Imprenta, Vallas con `main` 0. Escritorio 1024 y 1280: ver §5.

## 3 · Problemas nuevos

### N-01 · ALTO · Comercial — con datos, las insignias aplastan la fila: el nombre del sitio desaparece y la lista se corre de lado
- Dónde: 360, 390, 430 (aparece con los sitios sembrados que llevan «1/1 clientes», «Reservado · sin OC», «8/12 slots»).
- Medida: el botón con nombre y tarifa mide **0 px** de ancho en la peor fila; filas con < 100 px: **23 / 21 / 18 de 40**; la lista desborda **86 / 55 / 15 px** de lado; el importe se encima con las insignias (captura).
- Origen: `apps/web/app/(app)/(shell)/comercial/page.tsx:456` — `<li className="flex items-center gap-2.5 …">` sin `flex-wrap`; las insignias son `shrink-0` y el bloque de nombre (`:487`, `min-w-0 flex-1`) es el único que encoge.
- Captura: ![](capturas/2026-12-09/RA-comercial-lista-360.png)
- Arreglo sugerido: `:456` → `'flex flex-wrap items-center gap-2.5 … sm:flex-nowrap'`; `:487` → `'min-w-0 flex-1 basis-[calc(100%-3.5rem)] border-0 bg-transparent p-0 text-left sm:basis-auto'` (nombre+tarifa ocupan el renglón y las insignias bajan a un segundo renglón en celular).

### N-02 · ALTO · Propuesta pública `/p/[token]` — importes cortados con «…»
- Dónde: 360 (390 y 430: solo la agencia).
- Medida: «Total c/IVA» `$ 798,6…`, «Neto» `$ 585,2…`, «IVA 16 %» `$ 110,1…` — la celda mide 73 px y el texto 105 px; además «01/03/2027 – 31/0…» y «Automotriz DEMO …».
- Origen: `apps/web/app/(app)/p/[id]/page.tsx:259` (`grid grid-cols-2 gap-4 lg:grid-cols-4`), `:635` (`demo-num truncate text-[16px]`), `:629` (icono `h-9 w-9` que come 36 px), `:616` (fichas con `truncate`).
- Captura: ![](capturas/2026-12-09/RA-p-propuesta2-360.png)
- Arreglo sugerido: `:259` → `grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 lg:grid-cols-4`; `:635` → `demo-num whitespace-nowrap text-[16px] font-semibold text-ink` (sin `truncate`: un importe no se corta); `:616` → `mt-0.5 text-[13px] font-medium text-ink sm:truncate`.

### N-03 · ALTO · Reportes — «Ver el desglose» de 12×16 y cabeceras ordenables de 12 px de alto
- Dónde: 360, 390, 430.
- Medida: «Ver el desglose por periodo» **12×16** (×36 filas); cabeceras «PANTALLA» 57×12, «INGRESO» 53×12, «COSTO DEL ESPACIO» 119×12.
- Origen: `apps/web/components/demo/reportes/TablaRentabilidad.tsx:227` (`mt-0.5 text-muted hover:text-ink`), `:121` (`inline-flex items-center gap-1 text-[11px] uppercase …`).
- Arreglo sugerido: `:227` → `-m-3 inline-flex h-[44px] w-[44px] items-center justify-center text-muted hover:text-ink sm:m-0 sm:mt-0.5 sm:h-auto sm:w-auto`; `:121` → añadir `min-h-[44px] sm:min-h-0`.

### N-04 · ALTO · Inventario — las casillas de la tabla miden 14×14
- Dónde: 360, 390, 430.
- Medida: «Seleccionar todo» y 16 casillas de fila **14×14**; la celda fija es de 35 px pero el `<td>` tiene `stopPropagation` y no marca nada.
- Origen: `apps/web/components/demo/inventario/InventarioTabla.tsx:166-176` (cabecera) y `:184-191` (fila), `<input className="h-4 w-4 …">` suelto.
- Arreglo sugerido: envolver cada `<input>` en `<label className="-my-2.5 flex h-[44px] w-full cursor-pointer items-center justify-center sm:my-0 sm:h-auto">`.

### N-05 · ALTO · Mapas (compartido) — botones de acercar, alejar y ubicación de 29×29
- Dónde: 360/390/430 en `propuestas/[id]`, `/p/[token]`, Dashboard y Comercial.
- Medida: «Acercar» / «Alejar» / «Buscar mi ubicación» **29×29**; marcadores 16×16.
- Origen: controles por omisión de maplibre (`NavigationControl`) en `apps/web/components/demo/MapView.tsx`, `apps/web/components/maps/SitiosMap.tsx`, `apps/web/components/demo/comercial-opex/SelectorUbicacion.tsx`; no hay regla propia (`app/(app)/demo.css:425` solo los oculta en `.doc-mapa`).
- Arreglo sugerido: una vez, en `apps/web/app/globals.css`: `@media (pointer: coarse) { .maplibregl-ctrl-group button { width: 44px; height: 44px; } }`.

### N-07 · ALTO · Dashboard — controles de 14 a 28 px que la tanda A no cubrió
- Dónde: 360, 390, 430 (no depende del ancho).
- Medida: «Personalizar» 105×28; «Día / Semana / Mes» 36×21, 62×21, 40×21; «Ver por pantalla» 89×18; «Propuestas →» 80×18 (×2), «Finanzas →» 67×18, «Ver comercial» 94×18; «Ver todos (9)» 69×14; «Configurar alertas» 28×28.
- Origen: `apps/web/app/(app)/(shell)/inicio/page.tsx:838` (`h-8`), `:950` (`px-2.5 py-1`), `:411`, `:487`, `:534`, `:702`, `:768` (enlaces `text-[12px]` sin alto), `:678`.
- Arreglo sugerido (solo celular, el Dashboard de escritorio es la referencia y no cambia): `:838` `h-8` → `h-[44px] sm:h-8`; `:950` añadir `min-h-[44px] sm:min-h-0`; enlaces de `:411,487,534,702,768,678` añadir `inline-flex min-h-[44px] items-center sm:min-h-0`.

### N-08 · ALTO · Resto de controles < 32 px que la tanda A no listó (mismo patrón en muchas pantallas)
Todos miden < 32 px de alto en 360/390/430. El arreglo es el mismo en cada línea: añadir `min-h-[44px] sm:min-h-0` (y `inline-flex items-center` si es un enlace o una píldora).

| Pantalla | Control · medida | Origen |
|---|---|---|
| Inventario | «Contrato + pantalla / Carga masiva / Alta manual» 155×30 | `app/(app)/(shell)/inventario/page.tsx:24` |
| Inventario | «Excel» 40×21, «CSV» 35×21 | `components/demo/inventario/InventarioTabla.tsx:437`, `:445` |
| Inventario | píldoras «Disponible (1)…» 89×18 | `components/demo/inventario/ResumenInventario.tsx:230` |
| Network | píldoras «Todas (40)…» 73×18; «Ver todas (40) →» 98×14 | `app/(app)/(shell)/network/page.tsx:312` |
| Operaciones | píldoras «Pendientes(7)…» 106×23; «Ver todas (191)» 82×14 | `app/(app)/(shell)/operaciones/page.tsx:252` |
| Propuestas | pestañas «Resumen/Propuestas/Seguimiento/Prospectos» 78–98×35 (BAJO, 32–44) | `components/demo/crm/PestanasCrm.tsx:85` |
| Propuestas | filtros «Por propuesta», «Borrador 3»… 19–20 px; «Abrir» 63×30 (×13) | `app/(app)/(shell)/propuestas/page.tsx:440`, `:593`; `components/demo/crm/Seguimiento.tsx:733` |
| Finanzas | «Ver todas (21)» 75×14 | `app/(app)/(shell)/finanzas/page.tsx:434` |
| Finanzas / Actividad (compartido) | «Anterior / Siguiente» 77×28 | `components/demo/ui/Paginacion.tsx:73` (`h-8` → `h-[44px] sm:h-8`) |
| Finanzas | «Completar información» 129×15 | `components/demo/arrendadores/CompromisoRentaCard.tsx:164` |
| Ficha de campaña | «Separar» 53×12 (×7) | `components/vallas/ImagenesPorValla.tsx:252`, `:297` |
| Ficha de campaña | «Portal del cliente» 130×27; «Gestionar» 71×18 | `app/(app)/(shell)/campanas/[id]/page.tsx:163`; `:217` |
| Ficha de campaña | «Mostrar» 65×21 | `components/demo/campanas/CampanasNav.tsx:96` |
| Ficha de campaña | «Registrar OC» 277×29 | `components/demo/campanas/CandadoPanel.tsx:130` |
| Ficha de campaña | chevron de sección 14×18 (×10; la cabecera es clicable → BAJO) | `app/(app)/(shell)/campanas/[id]/page.tsx:610` |
| Disponibilidad | «Catorcena / Mes» 81×26, 46×26; «Solo con hueco libre» 167×32 | `app/(app)/(shell)/disponibilidad/page.tsx:207`, `:244` (`h-9` → `h-[44px] sm:h-9`) |
| Vallas | casillas «A-4…» etiqueta 40×20 (×39) | `components/vallas/Vallas.tsx:853` (`min-h-[44px] sm:min-h-0`) |
| Nuevo sitio (modal) | «Tradicional / Programático» 152×31; casillas con etiqueta de 20 px | `components/demo/comercial/AltaSitioDialog.tsx:300`, `:276`, `:318` |
| Menú lateral | «Plegar todas las secciones» 25×25 | `components/demo/shell/Sidebar.tsx:349` (`h-7 w-7` → `h-[44px] w-[44px] lg:h-7 lg:w-7`) |

### N-06 · MEDIO · Celular en horizontal (≥ 640 px) — todo vuelve al tamaño de escritorio (compartido)
- Dónde: 844×390 táctil.
- Medida: «Abrir menú» 32×32, campana 32×32, candado 149×28, «Nueva pantalla» 129×28 (Button `sm`), campos 32 px de alto, «Minimizar» 28×28.
- Origen: las correcciones vuelven atrás con `sm:` (640 px), que un celular en horizontal supera: `components/demo/ui/Button.tsx:50-51` (`sm:min-h-8`, `sm:min-h-10`), `:45` (`sm:w-9`), `components/demo/shell/Topbar.tsx` (`sm:h-9 sm:w-9`), `components/demo/shell/DesbloqueoCambios.tsx:95` (`sm:h-8`), `app/globals.css` (`@media (max-width: 767px)`).
- Arreglo sugerido: en `tailwind.config.ts` → `theme.extend.screens: { fino: { raw: '(hover: hover) and (pointer: fine)' } }` y cambiar esas vueltas atrás de `sm:` a `fino:` (p. ej. `min-h-[44px] fino:min-h-8`); en `globals.css` la consulta pasa a `@media (max-width: 767px), (pointer: coarse)`.

### N-09 · MEDIO · Tarjetas plegables (compartido) — el botón de plegar cae a la izquierda, en cualquier sitio
- Dónde: 360 (y 390/430 según el título). Lo introdujo el arreglo de M-01.
- Medida: cuando la cabecera se parte, el grupo de acciones arranca a la izquierda: chevron en x=25 («Plano de las vallas»), 149 («Grupos»), 170 («Marcas que compiten»), 254 («Vallas») en vez de pegado al borde derecho (~325).
- Origen: `apps/web/components/demo/ui/CardColapsable.tsx:113` — `flex min-w-0 max-w-full flex-wrap items-center gap-2` sin `ml-auto`.
- Captura: ![](capturas/2026-12-09/RA-vallas-360.png) · ![](capturas/2026-12-09/RA-vallas-cabecera-360.png)
- Arreglo sugerido: `:113` → `ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2`.

### N-10 · MEDIO · Comercial y menú — cuadros grises de 44 px (fondo del botón del navegador)
- Dónde: 360, 390, 430. Lo introdujo el arreglo de M-12 (y de M-06).
- Medida: la casilla «Seleccionar para reservar» pinta un cuadro de 44×44 con `background-color: rgb(240,240,240)`; igual «Cerrar menú» del cajón.
- Origen: `apps/web/app/(app)/(shell)/comercial/page.tsx:467` y `apps/web/components/demo/shell/Sidebar.tsx:404` — `<button>` sin `bg-transparent` (con `preflight: false` el navegador pone su gris; el propio archivo lo advierte en `:483`).
- Captura: ![](capturas/2026-12-09/RA-comercial-lista-360.png) · ![](capturas/2026-12-09/RA-menu-360.png)
- Arreglo sugerido: añadir `border-0 bg-transparent p-0` en `comercial/page.tsx:467` y `bg-transparent` en `Sidebar.tsx:404`.

### N-11 · MEDIO · Propuestas › lista — la fila se aplasta: folio en tres renglones y el descuento pisado por el importe
- Dónde: 360 (390/430 más leve).
- Medida: «CAT-PRO-001» partido en 3 renglones; la píldora «−8%» queda debajo de «$ 1,552,776.00»; el nombre en una columna de ~100 px.
- Origen: `apps/web/app/(app)/(shell)/propuestas/page.tsx:548` (`min-w-0 flex-1`, encoge en vez de envolver), `:552` (`flex items-center gap-2` sin `flex-wrap`), `:553` (folio sin `whitespace-nowrap`).
- Captura: ![](capturas/2026-12-09/RA-propuestas-lista-360.png)
- Arreglo sugerido: `:548` añadir `basis-[16rem]`; `:552` → `flex flex-wrap items-center gap-x-2 gap-y-1`; `:553` añadir `whitespace-nowrap`.

### N-12 · MEDIO · Propuesta (interna) — fechas y anunciante cortados en las fichas
- Dónde: 360, 390.
- Medida: «01/12/2025 – 28/02/…», «Refresquera DEMO …», «Refresquera DEMO …» (marca).
- Origen: `apps/web/app/(app)/(shell)/propuestas/[id]/page.tsx:1246` (`mt-0.5 truncate text-[13px] …`) dentro de la rejilla de 2 columnas de `:586`.
- Captura: ![](capturas/2026-12-09/RA-propuesta-detalle-360.png)
- Arreglo sugerido: `:1246` → `mt-0.5 break-words text-[13px] font-medium text-ink sm:truncate`.

### N-13 · MEDIO · Imprenta — piezas cortadas de vallas con ancho fijo (residuo de M-09)
- Ver M-09: `apps/web/components/vallas/PiezasImpresion.tsx:461-466`, `svg width={ancho}` de 288 px.
- Captura: ![](capturas/2026-12-09/RA-imprenta-piezas-360.png)
- Arreglo sugerido: `:461` `<figure className="m-0 max-w-full">`; `:466` añadir `h-auto max-w-full` a la clase del `svg` (conserva la proporción por el `viewBox`).

### N-14 · MEDIO · Seguimiento público de la campaña — el primer paso sale cortado a la izquierda
- Dónde: 360, 390, 430 (desplazamiento 264 / 233 / 193 px).
- Medida: al centrar el paso actual, el anterior queda cortado («ampaña onfirmada», «9/12/2026»); no hay barra visible que indique que se desplaza.
- Origen: `apps/web/components/demo/propuestas/SeguimientoCampana.tsx:273` (`scrollLeft` centrado) y `:279` (`-mx-1 overflow-x-auto px-1 pb-1`).
- Captura: ![](capturas/2026-12-09/RA-p-propuesta1-360.png)
- Arreglo sugerido: `:279` añadir `snap-x snap-mandatory`; en el `<li>` de `PasoColumna` añadir `snap-start`; en `:273` desplazar al inicio del paso anterior: `el.scrollLeft = Math.max(0, (li.previousElementSibling as HTMLElement | null)?.offsetLeft ?? li.offsetLeft)`.

### N-15 · BAJO · Indicadores — el número a 14 px queda del tamaño de la etiqueta (13 px)
- Dónde: 360 y 390 (en 430 sube a 16).
- Medida: todos los KPI de Inventario, Comercial, Propuestas, Campañas, Network, Operaciones, Disponibilidad y Finanzas a **14 px** en tarjetas de 146–176 px; ningún importe se sale (`$ 3,484,640.00` deja 10 px libres). Se pierde la jerarquía: «16» o «89%» se leen igual que «Pantallas».
- Origen: `apps/web/components/demo/KPICard.tsx:49` (`clamp(1rem,9cqi,1.875rem)` para todos los valores).
- Arreglo sugerido: piso por largo del valor: `value.length <= 8 ? 'text-[length:clamp(1.25rem,9cqi,1.875rem)]' : 'text-[length:clamp(1rem,9cqi,1.875rem)]'`.

### N-16 · BAJO · Botones de solo icono a 35 px de ancho (compartido)
- Medida: «Borrar» (papelera) 35×44 (×41) en Vallas.
- Origen: `apps/web/components/demo/ui/Button.tsx:50` (`min-h` sin `min-w`).
- Arreglo sugerido: `sm: 'min-h-[44px] min-w-[44px] px-3 text-[13px] sm:min-h-8 sm:min-w-0'`.

### N-17 · BAJO · Inventario › tabla — la fila seleccionada pierde su color en las celdas fijas; «Ubicación» en 4 renglones
- Medida: celdas fijas con `bg-surface` blanco aunque la fila tenga `bg-accent-soft`; la columna «Ubicación» de 90 px parte el texto en 3–4 renglones y las filas miden 72–90 px.
- Origen: `apps/web/components/demo/inventario/InventarioTabla.tsx:184`, `:193` (`bg-surface` fijo); `:667` (celda de ubicación sin ancho mínimo).
- Captura: ![](capturas/2026-12-09/RA-inventario-tabla-desplazada-360.png)
- Arreglo sugerido: en `:184` y `:193` usar `${sel.has(s.id) ? 'bg-accent-soft' : 'bg-surface'}` en vez de `bg-surface`; `:667` añadir `min-w-[10rem]`.

### N-18 · BAJO · Contrato — «Imprimir» y «Enviar a firma» de 36 px
- Medida: 219×36 y 128×36.
- Origen: `apps/web/app/(app)/demo.css:282` (`.doc-btn { height: 36px }`).
- Arreglo sugerido: dentro del `@media screen and (max-width: 640px)` de `:307` añadir `.demo-root .doc-btn { height: 44px; }`.

### N-19 · BAJO · Pestañas que se desplazan sin indicarlo (compartido)
- Medida: Alta manual: la lista de 289 px tiene 117 px ocultos («Imágenes» fuera, «Precios» a medias); la barra está oculta con `[scrollbar-width:none]`.
- Origen: `apps/web/components/demo/ui/Tabs.tsx:18`.
- Captura: ![](capturas/2026-12-09/RA-inventario-alta-manual-360.png)
- Arreglo sugerido: quitar `[scrollbar-width:none]` y añadir `[mask-image:linear-gradient(to_right,black_85%,transparent)] sm:[mask-image:none]`.

### N-20 · BAJO · Clientes — el nombre en 3–4 renglones y no se queda fijo
- Medida: filas de 76–96 px; al desplazar 200 px el nombre sale (−187→−78).
- Origen: `apps/web/app/(app)/(shell)/clientes/page.tsx:160` y su primera celda.
- Captura: ![](capturas/2026-12-09/RA-clientes-360.png)
- Arreglo sugerido: primera celda `sticky left-0 z-[1] min-w-[9rem] bg-surface sm:static`.

## 4 · Componentes compartidos implicados (lo primero que conviene tocar)

| Componente | Hallazgo | Efecto |
|---|---|---|
| `components/demo/ui/CardColapsable.tsx:113,120` | N-09, M-23 | todas las tarjetas plegables |
| `components/demo/ui/Button.tsx:45,50-51` | N-06, N-16 | todos los botones |
| `tailwind.config.ts` + `app/globals.css` (variante `fino` / `pointer: coarse`) | N-06, N-05 | horizontal y mapas |
| `components/demo/ui/Paginacion.tsx:73` | N-08 | toda paginación |
| `components/demo/ui/Tabs.tsx:18` | N-19 | Alta manual, Space Eyes, Administración |
| `components/demo/KPICard.tsx:49` | N-15 | todos los indicadores |
| `app/(app)/demo.css:282` | N-18 | contrato, firma, propuesta imprimible |

## 5 · Escritorio (1024 y 1280)

- Dashboard e Inventario: `main` 0, `padding` 21 px (p-6), menú fijo de 210 px visible y botón de menú oculto en 1024 y 1280. Indicadores: 361 px / 26 px de número en 1024 y 239 px / 19 px en 1280 — **los mismos valores que antes** (ambos por encima del piso viejo de 17,5 px). Pestañas de Inventario 29 px y «Alta manual» 30 px: tamaño de escritorio. Columnas de la tabla `static`. **No cambió de aspecto.** Capturas: ![](capturas/2026-12-09/RA-inicio-1024.png) · ![](capturas/2026-12-09/RA-inventario-1280.png)
- Cambio buscado y confirmado: entre 768 y 1023 px el menú ahora es cajón (antes fijo).
- Fuera de alcance móvil, ya existía: en 1024 el bloque «Pipeline comercial» corta «$ 1,792,575.…» y «$ 2,091,000.…» (`app/(app)/(shell)/inicio/page.tsx:967`, `truncate`; archivo sin cambios en la tanda A).

## 6 · No verificado

- **crm/oportunidades/[id]**: `GET /api/oportunidades` devuelve `total: 0` tras la siembra; no hay ninguna que abrir.
- **/propuesta/[id]**: con el id de CAT-PRO-001 responde 404 y la ficha no tiene enlace a esa ruta (solo «Copiar liga», que es `/p/`).
- **firmar/86f6e6…**: responde «Enlace no válido» (token reemplazado o inexistente); solo se midió esa pantalla de error (`.doc-hoja` de 17,5 px, 0 desborde). El formulario de firma no se vio.
- Teclado virtual sobre los modales: la emulación no lo levanta (el modal ya usa `90dvh`).
- Modales en 390/430: medidos en 360 (Nuevo sitio, ficha de contrato).
- Propuestas: Resumen y «Propuestas» en 360; «Seguimiento» en 390; «Prospectos» en 430 (no cada vista en los tres anchos).
- Horizontal: solo Comercial, Imprenta y Vallas.
- Consola: sin errores ni avisos en las pantallas recorridas.
