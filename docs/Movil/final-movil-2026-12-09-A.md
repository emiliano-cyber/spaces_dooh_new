# Validación móvil — pasada final, tanda A — 2026-12-09

- URL validada: `http://localhost:3421/spaces-dooh/` · BUILD_ID servido: `PspEBuSyzW2yBY1sO1ZQM` (coincide con disco: **sí**)
- Rama y commit: `fix/vista-movil` @ `4fbc6ac1`
- Anchos: 360 × 740 · 390 × 844 · 430 × 932 (táctil, DPR 2) + horizontal 844 × 390 táctil + escritorio 1280 × 800 sin táctil
- Desborde medido sobre el `<main>` del armazón (`main.scrollWidth − main.clientWidth`); letra base 14 px
- Criterio: controles ≥ 44 px con dedo; solo con ratón (`fino:` = `(hover: hover) and (pointer: fine)`) vuelven al tamaño de escritorio
- Pantallas recorridas: 24 · **Hallazgos abiertos: 16 altos, 7 medios, 8 bajos**
- No se guardó, borró, firmó ni envió nada.

**Veredicto: la tanda A NO está limpia.** El desborde horizontal de página quedó resuelto en
todas las pantallas salvo una (ficha de oportunidad, 14 px a 360). Lo que queda son sobre todo
enlaces de texto y controles sueltos por debajo de 44 px que no recibieron el patrón
`min-h-[44px] fino:min-h-0`, y tres problemas de componentes compartidos (controles del mapa,
migas, avisos flotantes).

## Estado de los hallazgos anteriores (revalidacion-movil-2026-12-09-A.md)

| Id | Qué | Estado | Medida nueva |
|---|---|---|---|
| M-09 / N-13 | Imprenta desborda | **CORREGIDO** (residual BAJO B-03) | main 0/0/0/0 (360/390/430/844); miniaturas de arte 288 px en caja de 277 px a 360 |
| M-23 | Minimizar de CardColapsable | **CORREGIDO** | 44 × 44 en x 281–325 |
| M-24 | Letra < 12 px | **SIGUE (parcial)** → B-01 | Dashboard 20–28 elementos de 11 px (ejes de recharts); oportunidad 10.5 px; Imprenta figcaption 10.5 px × 25 |
| N-01 | Comercial: nombres aplastados | **CORREGIDO** | ancho mínimo del nombre 270/301/341/367; 0 filas < 100 px |
| N-02 | /p propuesta: texto truncado | **CORREGIDO en vertical**; SIGUE a 844 → B-02 | «Agencia DEMO Medios Creati…» truncado a 844 |
| N-03 | Reportes «Ver el desglose» | **SIGUE** → A-05 | 16–25 × 44 (× 36); cabeceras ordenables ya 44 de alto |
| N-04 | Casillas de Inventario | **SIGUE (ancho)** → M-06 | etiqueta 21 × 44 (360/390/430), 14 × 44 a 844 |
| N-05 | Controles del mapa | **SIGUE** → A-01 | 29 × 29 en Dashboard, Comercial, /p, propuestas/[id] |
| N-06 | Horizontal 844 vuelve a escritorio | **CORREGIDO en lo general**; SIGUE en selectores de periodo → A-04 | píldoras 22 px a 844 |
| N-07 | Dashboard controles chicos | **SIGUE (parcial)** → A-15, B-04, M-05 | «Personalizar» ya 44; «Configurar alertas» 28 × 28; «Ver todas (25)» 75 × 14; Día 36 × 44, Mes 40 × 44 |
| N-08 | Botones chicos en tablas | **SIGUE (parcial)** → A-09, A-10, A-15, B-04 | Finanzas y ficha de campaña ya OK; Network «Ver todas (40)» 98 × 14; Operaciones «Ver todas (191)» 82 × 14 |
| N-09 | Chevron alineado | **CORREGIDO** | todos en x 281–325 |
| N-10 | Cajas grises en botones | **SIGUE (parcial)** → B-07 | 130 miniaturas + 22 enlaces de Imprenta y 20 botones de la ficha de campaña con `rgb(240,240,240)` (gris por omisión del navegador) |
| N-11 | Folio en dos renglones | **CORREGIDO** | alto máximo del folio 14 px |
| N-12 | propuestas/[id] truncado | **CORREGIDO en vertical**; SIGUE a 844 → B-02 | «01/12/2025 – 28/02/2026», «Refresquera DEMO del Norte» ×2 truncados a 844 |
| N-14 | /p seguimiento: pasos cortados | **SIGUE** → M-01 | `scrollLeft` 124; «Campaña confirmada» y «Al aire» cortados |
| N-15 | Cifra de KPI | **No remedido explícitamente**; KPI de 239 px a 18.9 px en 1280 sin cortes; ver A-07 (rango que desborda) |
| N-16 | Ubicación `min-w-[10rem]` | **No remedido explícitamente**; sin desborde en las pantallas que lo usan (main 0) |
| N-17 | Fila seleccionada en columna fija | **CORREGIDO** | |
| N-18 | Botones del documento de firma | **CORREGIDO** | «Firmar contrato» 136 × 44; residual BAJO B-06 a 844 |
| N-19 | Pestañas sin indicio de desplazamiento | **SIGUE** → M-07 | tablist 406 px en 280 px, `mask-image: none` a 360: la regla `max-sm:` no se genera |
| N-20 | Clientes columna fija | **CORREGIDO** | |

## Resumen por pantalla

| Pantalla | 360 | 390 | 430 | 844 h | Peor hallazgo |
|---|---|---|---|---|---|
| Login | OK | OK | OK | OK | — |
| Menú / barra | OK (cierra con X 44 × 44) | OK | OK | OK | B-08 (cabeceras 40 px) |
| Dashboard | main 0 | 0 | 0 | 0 | A-01, A-15 |
| Inventario (+ Alta manual) | 0 | 0 | 0 | 0 | A-10 |
| Vallas | 0 | 0 | 0 | 0 | B-04 |
| Comercial (+ Alta de pantalla) | 0 | 0 | 0 | 0 | A-09 |
| Propuestas (Resumen/lista/Seguimiento/Prospectos) | 0 | 0 | 0 | 0 | A-04, A-08 |
| Propuesta ficha (propuestas/[id]) | 0 | 0 | 0 | 0 | A-06, A-14, A-16 |
| Oportunidad (crm/oportunidades/[id]) | **14** | 0 | 0 | 0 | A-07 |
| Campañas lista | 0 | 0 | 0 | 0 | — |
| Campaña ficha | 0 | 0 | 0 | 0 | A-02, A-06, M-02 |
| Clientes | 0 | 0 | 0 | 0 | M-04 |
| Network | 0 | 0 | 0 | 0 | A-11 |
| Disponibilidad | 0 | 0 | 0 | 0 | — |
| Operaciones + OT + m/ot | 0 | 0 | 0 | 0 | A-02, A-06 |
| Imprenta | 0 | 0 | 0 | 0 | A-12 |
| Finanzas | 0 | 0 | 0 | 0 | A-04 (solo 844) |
| Reportes | 0 | 0 | 0 | 0 | A-05, A-13 |
| /p propuesta pública | 0 | 0 | 0 | 0 | A-01, A-14 |
| /p seguimiento | 0 | 0 | 0 | 0 | M-01 |
| /portal (2 ligas) | 0 | 0 | 0 | 0 | — |
| /firmar | 0 | 0 | 0 | 0 | B-06 (solo 844) |

## Hallazgos

### ALTO

#### A-01 · ALTO · compartido · Controles del mapa 29 × 29 (sigue N-05)
- Dónde: 360/390/430/844 en Dashboard, Comercial, /p y propuestas/[id]
- Medida: «Acercar», «Alejar», «Buscar mi ubicación» 29 × 29; botón de atribución 24 × 24
- Origen: `apps/web/app/globals.css:87` — la regla `.maplibregl-ctrl-group button { 44px }` bajo `(pointer: coarse)` existe, pero la hoja de maplibre se carga **después** con la misma especificidad y gana (29 px).
- Arreglo sugerido: subir especificidad: `.maplibregl-ctrl.maplibregl-ctrl-group button { width:44px; height:44px }` (o `!important`), y añadir `.maplibregl-ctrl-attrib-button`.

#### A-02 · ALTO · compartido · Migas de pan de 18 px de alto
- Dónde: todos los anchos; campanas/[id], propuestas/[id], oportunidad, OT
- Medida: enlaces de miga ~18 px de alto
- Origen: `apps/web/components/demo/ui/Breadcrumbs.tsx:27` — `text-muted transition-colors hover:text-ink hover:underline`
- Arreglo sugerido: `inline-flex min-h-[44px] items-center fino:min-h-0`

#### A-03 · ALTO · compartido · Avisos flotantes (sonner) tapan la pantalla y sus botones son chicos
- Dónde: 360 (dos avisos «Pantalla con falla» expandidos cubren ~60 % de la pantalla); 844
- Medida: cerrar 20 × 20; «Ver» 34 × 24
- Origen: `apps/web/app/(app)/layout.tsx:76` — `<Toaster position="bottom-right" richColors closeButton expand …>`
- Captura: ![](capturas/2026-12-09/FA-oportunidad-360.png)
- Arreglo sugerido: `expand={false}` (y `visibleToasts={2}`) en táctil; en `globals.css` bajo `@media (pointer: coarse)`: `[data-sonner-toast] [data-close-button]::after{content:'';position:absolute;inset:-12px}` y `[data-sonner-toast] [data-button]{min-height:44px;min-width:44px}`.

#### A-04 · ALTO · compartido · Selectores de periodo vuelven a 22 px en horizontal (844)
- Dónde: 844 × 390 táctil; Propuestas › Resumen y Finanzas
- Medida: píldoras de periodo 22 px de alto
- Origen: `components/demo/propuestas/TableroPropuestas.tsx:120` (`sm:hidden`), `:126` (`hidden … sm:flex`), `:134`; `components/demo/finanzas/TableroPeriodo.tsx:117,123,131,143`; `components/demo/finanzas/EstadoCuenta.tsx:90,102` (`sm:inline-block`)
- Arreglo sugerido: cambiar `sm:` por `fino:` en el cambio select ↔ píldoras (o dar `min-h-[44px] fino:min-h-0` a las píldoras).

#### A-05 · ALTO · Reportes «Ver el desglose» se encoge (sigue N-03)
- Medida: 16–25 × 44, × 36
- Origen: `components/demo/reportes/TablaRentabilidad.tsx:227` — `-m-3 inline-flex h-[44px] w-[44px]` sin `shrink-0` dentro de un flex
- Arreglo sugerido: añadir `shrink-0`.

#### A-06 · ALTO · Enlaces «volver» de 18–22 px
- Medida: propuestas/[id] «Propuestas» 86 × 20; campaña 20 px; OT 20 px; m/ot 18 px; Inventario › Alta manual «Inventario» 85 × 22
- Origen: `app/(app)/(shell)/propuestas/[id]/page.tsx:441`; `app/(app)/(shell)/campanas/[id]/page.tsx:140`; `components/.../OTVista.tsx:523` y `:678`; `app/(app)/(shell)/inventario/page.tsx:139` (`px-1.5 py-1`); `FichaOportunidad.tsx:205` (93 × 20, y el «·» suelto de `:209`)
- Arreglo sugerido: `min-h-[44px] fino:min-h-0` en cada uno.

#### A-07 · ALTO · compartido · Oportunidad desborda 14 px a 360
- Medida: `main.scrollWidth − clientWidth = 14` a 360 (0 a 390/430/844)
- Origen: `components/demo/ui/KPICard.tsx:49` — `whitespace-nowrap` con el valor «$250,000.00 – $480,000.00» (`FichaOportunidad.tsx:244`)
- Captura: ![](capturas/2026-12-09/FA-oportunidad-360.png)
- Arreglo sugerido: permitir salto cuando el valor es un rango (`whitespace-normal` / `break-words` si contiene « – »), o prop `envolver` en KPICard.

#### A-08 · ALTO · Propuestas › Seguimiento «Mover de etapa» 44 × 25
- Medida: 44 × 25, × 4
- Origen: `components/demo/crm/Seguimiento.tsx:853` — `absolute right-1 top-1 h-7 min-h-7 w-7` pisa el 44 de `Button` (twMerge)
- Arreglo sugerido: `h-[44px] min-h-[44px] w-[44px] fino:h-7 fino:min-h-7 fino:w-7`.

#### A-09 · ALTO · Comercial: Excel/CSV y «Contrato incompleto»
- Medida: Excel 43 × 20, CSV 38 × 20; «Contrato incompleto» 142 × 21
- Origen: `app/(app)/(shell)/comercial/page.tsx:394,402` (exportar) y `:550` (Link `shrink-0` envolviendo `StatusBadge`)
- Arreglo sugerido: `inline-flex min-h-[44px] min-w-[44px] items-center justify-center fino:min-h-0 fino:min-w-0` en los tres.

#### A-10 · ALTO · Inventario «Editar tarifa» 107 × 19
- Origen: `components/demo/inventario/InventarioTabla.tsx:994` — `group/tar … px-1.5 py-0.5`
- Arreglo sugerido: `min-h-[44px] fino:min-h-0`.

#### A-11 · ALTO · Interruptores de 32 × 18
- Medida: Network «compartir» 32 × 18 × 40; propuestas/[id] «Imprenta en la liga del cliente» 32 × 18
- Origen: `app/(app)/(shell)/network/page.tsx:198` y `components/demo/propuestas/ImprentaVisibleCliente.tsx:87` — `relative inline-flex h-5 w-9 … rounded-full` (`role=switch`)
- Arreglo sugerido: área táctil invisible `after:absolute after:-inset-x-1.5 after:-inset-y-[13px] after:content-['']` (ya tienen `relative`), con `fino:after:hidden`.

#### A-12 · ALTO · Imprenta: filtros, enlaces y descargas chicos
- Medida: píldoras de filtro («Atrasadas», «Esta semana»…) 23 px; «Campaña: …» 18/36 px; «Arte X» 16 px; «Descargar piezas cortadas» 158 × 14 × 11
- Origen: `app/(app)/(shell)/imprenta/page.tsx:358` (píldoras) y `:578` (enlace de campaña); `components/vallas/PiezasImpresion.tsx:103` (`text-info hover:underline`) y `:502`
- Captura: ![](capturas/2026-12-09/FA-imprenta-filtros-360.png) · ![](capturas/2026-12-09/FA-imprenta-piezas-360.png)
- Arreglo sugerido: `inline-flex min-h-[44px] items-center fino:min-h-0` en los cuatro.

#### A-13 · ALTO · Reportes «Notas sobre estas cifras» 18 px
- Origen: `app/(app)/(shell)/reportes/page.tsx:393` (`<summary>`)
- Arreglo sugerido: `flex min-h-[44px] items-center fino:min-h-0`.

#### A-14 · ALTO · compartido · Coordenadas y «Ver fotos y ubicación»
- Medida: coordenadas 139–145 × 18 (/p y propuestas/[id], × 6); «Ver fotos y ubicación» 139 × 29 (vertical) / 146 × 25 (844), × 5
- Origen: `components/demo/propuestas/FotosYUbicacionSitio.tsx:92` — `cn('min-h-7 px-2 text-[11px]', className)` (compartido por /p y propuestas/[id]); `app/(app)/p/[id]/page.tsx:309` y `app/(app)/(shell)/propuestas/[id]/page.tsx:1013` (`mt-0.5 inline-flex … text-[11px]`)
- Arreglo sugerido: `min-h-[44px] fino:min-h-7` en el botón; `min-h-[44px] fino:min-h-0` en los enlaces de coordenadas.

#### A-15 · ALTO · «Ver todas» y «Configurar alertas»
- Medida: Dashboard «Configurar alertas» 28 × 28, «Ver todas (25)» 75 × 14; Network «Ver todas (40) →» 98 × 14; Operaciones «Ver todas (191)» 82 × 14
- Origen: `app/(app)/(shell)/inicio/page.tsx:887` (`h-8 w-8`) y `:605`; `app/(app)/(shell)/network/page.tsx:241`; `app/(app)/(shell)/operaciones/page.tsx:379`
- Arreglo sugerido: `h-[44px] w-[44px] fino:h-8 fino:w-8` (alertas); `inline-flex min-h-[44px] items-center fino:min-h-0` (Ver todas).

#### A-16 · ALTO · propuestas/[id] casilla «aprobado» 14 × 14
- Medida: 14 × 14 × 5, sin etiqueta que agrande el área
- Origen: `app/(app)/(shell)/propuestas/[id]/page.tsx:1116-1121` (`h-4 w-4` directo en el `<td>`)
- Arreglo sugerido: envolver en `<label className="-my-2.5 ml-auto flex h-[44px] w-[44px] items-center justify-center fino:h-auto fino:w-auto">`.

### MEDIO

#### M-07 · MEDIO · compartido · Pestañas sin indicio de desplazamiento (sigue N-19)
- Medida: Inventario › Alta manual: tablist 406 px en 280 px, `mask-image: none` a 360; no existe ninguna regla CSS con `mask-image` en las hojas servidas
- Origen: `components/demo/ui/Tabs.tsx:18` y `app/(app)/(shell)/administracion/page.tsx:896` — `max-sm:[mask-image:…]`. Con `screens` extendido con un `raw` (`tailwind.config.ts:28-33`), Tailwind 3 **no genera** variantes `max-*`.
- Arreglo sugerido: `[@media(max-width:639px)]:[mask-image:linear-gradient(to_right,#000_85%,transparent)]` (o la máscara sin condición).

#### M-01 · MEDIO · /p seguimiento: pasos cortados (sigue N-14)
- Medida: `scrollLeft` 124 a 360; «Campaña confirmada» y «Al aire» cortados; el `li` toma `offsetParent = BODY` (offsetLeft 128 vs 96 relativo)
- Origen: `components/.../SeguimientoCampana.tsx:276` (`el.scrollLeft = … li.offsetLeft - 4`) con el contenedor `:282` (`-mx-1 overflow-x-auto px-1 pb-1`) sin `relative`
- Captura: ![](capturas/2026-12-09/FA-p-seguimiento-360.png)
- Arreglo sugerido: añadir `relative` al div de `:282` (o calcular con `getBoundingClientRect()` respecto al contenedor).

#### M-02 · MEDIO · Ficha de campaña: cabecera de sección encimada
- Medida: a 360 desbordes internos 167/162, 164/153, 158/101; la insignia queda bajo «Descargar álbum», «Pendiente» pegado a «0 % entregado», icono de cámara a 0 px
- Origen: `app/(app)/(shell)/campanas/[id]/page.tsx:597-608`
- Captura: ![](capturas/2026-12-09/FA-campana-ficha-cabecera-360.png)
- Arreglo sugerido: `:597` `flex-wrap`; `:600` `flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1`; icono `shrink-0`; `:608` `ml-auto flex shrink-0`.

#### M-03 · MEDIO · Oportunidad: «Qué pasó» de 32 px de alto
- Origen: `components/demo/crm/FichaOportunidad.tsx:62` (`inputCls` con `h-9`) gana a `h-20` en `:391`
- Arreglo sugerido: textarea sin `h-9`: `min-h-[5rem]`.

#### M-04 · MEDIO · Nombres-botón de 32–34 px en listas
- Medida: Comercial nombre del sitio 270–647 × 34; Clientes nombre 98 × 32
- Origen: `app/(app)/(shell)/comercial/page.tsx:490`; `app/(app)/(shell)/clientes/page.tsx:200`
- Arreglo sugerido: `min-h-[44px] fino:min-h-0`.

#### M-05 · MEDIO · Dashboard: enlace de campaña de 14 px en «Sale … · campaña»
- Medida: 256 × 14, × 8
- Origen: `app/(app)/(shell)/inicio/page.tsx:648` (Link dentro de `demo-num truncate text-[11px]` de `:646`)
- Arreglo sugerido: hacer toda la fila el enlace (`after:absolute after:inset-0` con la fila `relative`) o `inline-flex min-h-[44px] items-center fino:min-h-0`.

#### M-06 · MEDIO · Casillas de Inventario angostas (sigue N-04)
- Medida: etiqueta 21 × 44 (360/390/430), 14 × 44 (844)
- Origen: `components/demo/inventario/InventarioTabla.tsx:585` (th) y `:636` (td) `w-10 min-w-[2.5rem] … px-2`; etiquetas `:586`/`:637`
- Captura: ![](capturas/2026-12-09/FA-inventario-tabla-360.png)
- Arreglo sugerido: th/td `w-11 min-w-[2.75rem] px-0 fino:px-3`; etiqueta `w-[44px]`.

### BAJO

#### B-07 · BAJO · compartido · Gris por omisión del navegador en botones sin fondo (sigue N-10)
- Medida: `background-color: rgb(240,240,240)` en 130 miniaturas y 22 enlaces de Imprenta, 20 botones de la ficha de campaña, el cerrar de Modal/Sheet y el candado del Topbar (también en 1280). La app no usa preflight, así que un `<button>` sin `bg-*` toma el gris del navegador.
- Origen: `components/operaciones/ArteEnSitio.tsx:182`; `components/vallas/PiezasImpresion.tsx:103,502`; `components/demo/campanas/ValidacionPanel.tsx:221`; `components/demo/campanas/CampanasNav.tsx:96`; `components/vallas/ImagenesPorValla.tsx:252,297`; `components/demo/campanas/CandadoPanel.tsx:130`; `components/demo/ui/Modal.tsx:59`; `components/demo/ui/Sheet.tsx:42`; `components/demo/shell/DesbloqueoCambios.tsx:95-98`
- Captura: ![](capturas/2026-12-09/FA-imprenta-piezas-360.png) · ![](capturas/2026-12-09/FA-comercial-nuevo-sitio-360.png)
- Arreglo sugerido: `bg-transparent` en cada uno (el candado solo si su gris no es intencional; en escritorio ya se veía así).

#### B-01 · BAJO · compartido · Letra < 12 px (sigue M-24 parcial)
- Origen: `components/demo/charts.tsx:28` (`ejeTick = { fontSize: 11 }`), `components/space-eyes/Graficas.tsx:127`; `FichaOportunidad.tsx:364,395` (`text-xs` = 10.5 px); `components/vallas/PiezasImpresion.tsx:477` (`text-[10.5px]`)
- Arreglo sugerido: `fontSize: 12`; añadir `.text-xs` y `.text-\[10\.5px\]` a la regla de `app/globals.css:98`.

#### B-02 · BAJO · Truncado en horizontal 844 (N-02/N-12)
- Origen: `app/(app)/p/[id]/page.tsx:616` y `app/(app)/(shell)/propuestas/[id]/page.tsx:1246` — `sm:truncate`
- Arreglo sugerido: `lg:truncate`.

#### B-03 · BAJO · Imprenta: miniaturas 11 px fuera de su caja a 360
- Origen: `app/(app)/(shell)/imprenta/page.tsx:679` (hijo `flex flex-col gap-1` sin `min-w-0`); `components/operaciones/ArteEnSitio.tsx:178`
- Arreglo sugerido: `min-w-0 max-w-full` en el hijo; `max-w-full` en `MiniaturaArte`.

#### B-04 · BAJO · Controles de 35–40 px de ancho
- Medida: Inventario Excel 40 × 44, CSV 35 × 44; Vallas casilla 40 × 44; Dashboard Día 36 × 44, Mes 40 × 44
- Origen: `InventarioTabla.tsx:437,445`; `components/.../Vallas.tsx:853`; `inicio/page.tsx:950`
- Arreglo sugerido: `min-w-[44px] justify-center fino:min-w-0`.

#### B-05 · BAJO · Propuestas: buscador de 168 px
- Origen: `app/(app)/(shell)/propuestas/page.tsx:377` — `h-8 w-48`
- Arreglo sugerido: `w-full sm:w-48`.

#### B-06 · BAJO · /firmar: casilla de aceptación 39 px a 844
- Medida: `.doc-check` 581 × 39 a 844 (≥ 44 en vertical)
- Origen: `app/(app)/demo.css:457` (bloque táctil)
- Captura: ![](capturas/2026-12-09/FA-firmar-360.png)
- Arreglo sugerido: `.demo-root .doc-check { min-height: 44px; align-items: center }` dentro del bloque `(pointer: coarse)`.

#### B-08 · BAJO · Menú: cabeceras de sección 200 × 40
- Origen: `components/demo/shell/Sidebar.tsx:278` — `min-h-[40px] … lg:min-h-0`
- Captura: ![](capturas/2026-12-09/FA-menu-360.png)
- Arreglo sugerido: `min-h-[44px]` (y `fino:min-h-0` en vez de `lg:`).

## Escritorio 1280 sin táctil — «se ve como antes»: SÍ

`fino` = verdadero, `coarse` = falso. Main sin desborde en las cuatro.

| Pantalla | Medidas |
|---|---|
| Dashboard | Personalizar 105 × 28 · Día 36 × 21 · Configurar alertas 28 × 28 · menú lateral 210 px visible · KPI 239 px, cifra 18.9 px · Topbar 28–32 px |
| Inventario | pestañas 29 px · casilla 14 × 14 (td estático, 35 px) · filtros 32 px / 13 px · Alta manual 112 × 30 |
| Comercial | filtros 32 px / 13 px · «Nueva pantalla» 129 × 28 · casilla 18 × 18 · fila 56 px |
| Propuestas | pestañas 35 px · filtros 19–20 px · buscador 168 × 28 · «Abrir» 63 × 30 |

Capturas: ![](capturas/2026-12-09/FA-inicio-1280.png) · ![](capturas/2026-12-09/FA-propuestas-1280.png)

## Componentes compartidos implicados (tocar primero)

1. `app/globals.css:87` — controles de maplibre (A-01): Dashboard, Comercial, /p, propuestas/[id].
2. `components/demo/ui/Breadcrumbs.tsx:27` (A-02): campaña, propuesta, oportunidad, OT.
3. `app/(app)/layout.tsx:76` + `globals.css` — Toaster (A-03): todas las pantallas.
4. `components/demo/ui/KPICard.tsx:49` (A-07): todo KPI con rango.
5. `components/demo/propuestas/FotosYUbicacionSitio.tsx:92` (A-14): /p y propuestas/[id].
6. `components/demo/ui/Tabs.tsx:18` (M-07): toda pestaña con desplazamiento.
7. `components/demo/ui/Modal.tsx:59` / `Sheet.tsx:42` (B-07): todo diálogo.
8. `components/demo/charts.tsx:28` (B-01): todas las gráficas.

## No verificado

- `contrato/[id]` (documento interno del contrato): no encontré un id accesible desde la API; el botón «Firmar contrato» se midió solo en /firmar.
- N-15 y N-16 no se remidieron pieza por pieza (sin desborde en sus pantallas).
- Teclado virtual sobre diálogos: la emulación de Chrome no lo abre; los diálogos caben en 360 (Alta de pantalla 360 × 607, acciones visibles).
- Consola: no se revisó en esta pasada final.
