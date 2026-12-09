# Validación móvil — 2026-12-09 · Tanda B

- URL validada: `http://localhost:3421/spaces-dooh/` · BUILD_ID servido: `VLz8yzSCcxLRgX9Y0WA1Y` (el HTML lo contiene; coincide con `apps/web/.next/BUILD_ID` del worktree: **sí**)
- Rama y commit: `fix/vista-movil` @ `28441d7b` (worktree `.claude/worktrees/network-vallas`)
- Anchos: 360 · 390 · 430 (emulación táctil, DPR 2/3) + horizontal 844×390 en las pantallas con tabla
- Pantallas recorridas: 20 (+ 11 modales, fichas y pestañas) · Hallazgos: **11 altos, 7 medios, 5 bajos**

> [!warning] El build servido es ANTERIOR a la corrección de la tanda A
> `28441d7b` («la tanda A de la validacion en celular, corregida») se commiteó **mientras
> validaba** y **no se ha compilado**: el servidor sigue en `VLz8yzSCcxLRgX9Y0WA1Y`, que es el
> build de `4b0ba811`. Por eso aquí siguen apareciendo los hallazgos compartidos de A (M-01,
> M-03, M-05, M-16…) y **no los repito**: solo los cito como «ya en A». Los `archivo:línea` de
> este informe son del árbol de HOY (`28441d7b`), que es donde se va a corregir; ninguna de las
> líneas propias que cito cambió en ese commit, salvo `arrendadores/page.tsx`, que solo cambió
> una línea sin mover las demás.

> **Medidas como en A:** letra raíz de 14 px (`h-8` = 28 px, `h-9` = 31,5 px, `h-11` = 38,5 px;
> para 44 px hay que escribir `h-[44px]`), y el desborde se mide en el `<main>` del shell
> (`main.scrollWidth − main.clientWidth`), no en el documento.

## Resumen por pantalla

Valores: desborde horizontal de `<main>` en px (0 = no desborda).

| Pantalla | 360 | 390 | 430 | Peor hallazgo |
|---|---|---|---|---|
| space-eyes (y las 10 subpáginas: muestran la misma demo) | 0 | 0 | 0 | B-19 BAJO · ver «No verificado» |
| administracion › Usuarios | 0 | 0 | 0 | B-04 ALTO |
| administracion › Roles y permisos | 0 | 0 | 0 | B-02 ALTO · B-18 MEDIO |
| administracion › Configuración | 0 | 0 | 0 | B-05 ALTO |
| administracion › modal Crear usuario | 0 | — | — | solo A (M-03, M-05) |
| configuracion | 0 | 0 | 0 | B-03 ALTO |
| almacen (+ modal Registrar artículo) | 0 | 0 | 0 | solo A (M-03, M-05) |
| arrendadores | 0 | 0 | 0 | B-06 ALTO · B-12 MEDIO |
| arrendadores › ficha de contrato · Nuevo contrato | 0 | — | — | B-06 · B-11 ALTO |
| codigos-promocionales | 0 | 0 | 0 | B-15 MEDIO |
| comisiones | 0 | 0 | 0 | B-10 ALTO · B-16 MEDIO |
| comercial-opex (Prospección) + Nuevo espacio | 0 | 0 | 0 | solo A (M-03: «Cerrar» 14×28) |
| paquetes | 0 | 0 | 0 | B-09 ALTO · B-15 MEDIO |
| descuentos-por-volumen | 0 | 0 | 0 | B-14 MEDIO |
| franjas-y-temporadas | 0 | 0 | 0 | B-14 MEDIO |
| razones-sociales (+ editar) | 0 | 0 | 0 | B-07 ALTO |
| creativos | 0 | 0 | 0 | — (vacía) |
| energia | 0 | 0 | 0 | B-13 MEDIO |
| integraciones (+ Probar AdMobilize) | 0 | 0 | 0 | — |
| captacion (+ Nuevo prospecto) | 0 | 0 | 0 | B-08 ALTO |
| actividad | 0 | 0 | 0 | — |
| novedades | **6** | 0 | 0 | ya en A (M-01, `CardColapsable` `ml-auto shrink-0`) |
| bienvenida | 0 | 0 | 0 | B-22 BAJO |
| recuperar/[token] (token inválido) | 0 | 0 | 0 | — |

Horizontal 844×390 (administración, arrendadores, códigos, comisiones, paquetes, volumen, franjas,
energía, captación): desborde 0 en todas; el menú lateral fijo de 210 px se come el ancho (ya en A,
M-17) y en Arrendadores el dinero sigue partido (B-12).

Consola: sin errores ni avisos en todo el recorrido.

## Hallazgos

### B-01 · ALTO · Pestañas (componente compartido `Tabs`) — 31 px de alto
- Dónde: 360, 390, 430 (no depende del ancho).
- Medida: «Usuarios» 72×**31**, «Roles y permisos» 121×31, «Configuración» 101×31 en Administración. A (M-02) arregló que se salieran; la altura no.
- Origen: `apps/web/components/demo/ui/Tabs.tsx:24` — `-mb-px shrink-0 whitespace-nowrap border-b-2 … px-3 py-2 text-[13px]`. Lo usan Administración, `space-eyes/AjustesSE.tsx`, `space-eyes/FichaEquipo.tsx` e `inventario/NuevaPantallaForm.tsx`.
- Captura: ![](capturas/2026-12-09/B-administracion-360.png)
- Arreglo sugerido: añadir `min-h-[44px] md:min-h-0` a la clase de la línea 24.

### B-02 · ALTO · Administración › Roles y permisos › «Editar permisos» — 210 casillas de 18×18
- Dónde: 360, 390, 430.
- Medida: cada permiso (V/C/A/F/$) es un `button` de **18×18**, 210 en la matriz, sin etiqueta que agrande el área.
- Origen: `apps/web/app/(app)/(shell)/administracion/page.tsx:939` — `'m-0 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded border text-[10px] …'`.
- Captura: ![](capturas/2026-12-09/B-administracion-permisos-editar-360.png)
- Arreglo sugerido: `'m-0 inline-flex h-[44px] w-[36px] cursor-pointer items-center justify-center rounded border text-[12px] font-semibold … sm:h-5 sm:w-5 sm:text-[10px]'`.

### B-03 · ALTO · Configuración (Mi cuenta) › Avisos — casillas de correo y WhatsApp de 14×14
- Dónde: 360, 390, 430.
- Medida: 14 casillas (7 avisos × 2 canales) de **14×14**, sin `<label>` que las envuelva: el área táctil es la casilla.
- Origen: `apps/web/components/demo/admin/AvisosCuenta.tsx:142` y `:153` (`h-4 w-4 accent-[var(--accent)]`), dentro de `<td className="py-2 text-center">` (`:135`, `:145`).
- Captura: ![](capturas/2026-12-09/B-configuracion-360.png)
- Arreglo sugerido: envolver cada casilla en `<label className="flex min-h-[44px] w-full cursor-pointer items-center justify-center sm:min-h-0">` (el `<td>` pasa a `py-0 sm:py-2`) y la casilla en `h-5 w-5 sm:h-4 sm:w-4 accent-[var(--accent)]`.

### B-04 · ALTO · Administración › Usuarios — los controles de cada persona miden 19–28 px
- Dónde: 360, 390, 430.
- Medida (por fila, 6 filas): interruptor «Activo» 76×**19**, «Cambiar» (contraseña) 78×**22**, «Eliminar» 76×**22**, selector de rol 143×**28**.
- Origen: `apps/web/app/(app)/(shell)/administracion/page.tsx:184` (`… rounded-full border px-2 py-0.5 text-[12px]`), `:195` y `:205` (`… px-2 py-1 text-[12px]`), `:166` (`h-8 rounded border …`).
- Captura: ![](capturas/2026-12-09/B-administracion-360.png)
- Arreglo sugerido: `:184` añadir `min-h-[44px] px-3 sm:min-h-0 sm:px-2`; `:195` y `:205` añadir `min-h-[44px] px-3 sm:min-h-0 sm:px-2`; `:166` `h-8` → `h-[44px] sm:h-8`.

### B-05 · ALTO · Administración › Configuración — la X para quitar un IVA o un plazo mide 12×12
- Dónde: 360, 390, 430.
- Medida: «Quitar IVA 16%» **12×12**, «Quitar plazo 60/90 días» **12×12**; índice de secciones («Empresa / Comercial / Operación / Instancia») 68–78×**23**; enlace «+ Agregar o editar en Razones sociales» 204×**17**; campos numéricos de plazo 70×28.
- Origen: `apps/web/app/(app)/(shell)/administracion/page.tsx:1302` y `:1328` (`m-0 inline-flex … p-0 …` con icono `h-3.5 w-3.5`), `:1157` (`rounded-full … px-2.5 py-0.5 text-[12px]`), `:1660` (`mt-1 inline-block text-[11px]`), `:1309` y `:1333` (`h-8 w-20`).
- Captura: ![](capturas/2026-12-09/B-administracion-config-360.png)
- Arreglo sugerido: `:1302`/`:1328` → `m-0 -my-2 -mr-2 inline-flex h-[44px] w-[44px] items-center justify-center … sm:my-0 sm:mr-0 sm:h-auto sm:w-auto`; `:1157` añadir `inline-flex min-h-[44px] items-center sm:min-h-0`; `:1660` → `mt-1 inline-flex min-h-[44px] items-center text-[12px] … sm:min-h-0 sm:text-[11px]`; `:1309`/`:1333` `h-8` → `h-[44px] sm:h-8`.

### B-06 · ALTO · Arrendadores — «Dar de baja» de 28×21 y la ficha del contrato con enlaces de 14 px
- Dónde: 360, 390, 430.
- Medida: «Dar de baja a …» **28×21** (×4, además al final de una tabla de 900 px), «Vigentes en Excel» 132×**26**; en la ficha del contrato «Cambiar» (quién paga) 45×**14**, «Generar contrato» 132×**30**.
- Origen: `apps/web/app/(app)/(shell)/arrendadores/page.tsx:1105` (`… px-2 py-1 text-[12px]`), `:353` (`… px-2.5 py-1.5 text-[12px]`); `apps/web/components/demo/arrendadores/ContratoSheet.tsx:220` (`text-[12px] text-accent …`), `:235` y `:247` (`… px-2.5 py-1.5 text-[12px]`).
- Captura: ![](capturas/2026-12-09/B-arrendadores-360.jpeg) · ![](capturas/2026-12-09/B-arrendadores-contrato-360.png)
- Arreglo sugerido: `arrendadores/page.tsx:1105` añadir `min-h-[44px] min-w-[44px] justify-center sm:min-h-0 sm:min-w-0`; `:353` añadir `min-h-[44px] sm:min-h-0`; `ContratoSheet.tsx:220` → `inline-flex min-h-[44px] items-center px-1 text-[12px] … sm:min-h-0`; `:235`/`:247` añadir `min-h-[44px] sm:min-h-0`.

### B-07 · ALTO · Razones sociales › Editar — los papeles («Paga las rentas…», «Vende publicidad»…) miden 22 px
- Dónde: 360, 390, 430.
- Medida: cinco botones-chip de 111–206 × **22**.
- Origen: `apps/web/components/demo/razones-sociales/GestionEntidadesFiscales.tsx:274` — `'m-0 cursor-pointer rounded-full border px-2.5 py-1 text-[12px] …'`.
- Captura: ![](capturas/2026-12-09/B-razones-sociales-editar-360.png)
- Arreglo sugerido: `'m-0 inline-flex min-h-[44px] cursor-pointer items-center rounded-full border px-3 py-1 text-[12px] transition-colors sm:min-h-0 sm:px-2.5'`.

### B-08 · ALTO · Captación — filtros de 23 px y tipo de prospecto de 30 px
- Dónde: 360, 390, 430.
- Medida: «En curso / Por aprobar / Cerrados / Todos» 65–96×**23**; en «Nuevo prospecto», «Cliente / Arrendador / Predio / Pantalla» 58–84×**30**.
- Origen: `apps/web/components/demo/captacion/Captacion.tsx:706` (`rounded-full border px-3 py-1 text-[12px]`), `:218` (`rounded border px-3 py-1.5 text-sm`).
- Captura: ![](capturas/2026-12-09/B-captacion-360.png) · ![](capturas/2026-12-09/B-captacion-nuevo-360.png)
- Arreglo sugerido: `:706` → `` `inline-flex min-h-[44px] items-center rounded-full border px-3 py-1 text-[12px] sm:min-h-0 …` ``; `:218` → `` `min-h-[44px] rounded border px-3 py-1.5 text-sm sm:min-h-0 …` ``.

### B-09 · ALTO · Paquetes cerrados — elegir las pantallas del paquete: filas de 30 px y casillas de 13×13
- Dónde: 360, 390, 430.
- Medida: 16 casillas nativas de **13×13**; la fila-etiqueta que las envuelve mide 247×**30** (el área real de toque). Y el nombre de la pantalla se corta («Mural DEMO Viadu…», «Doble Cara DEMO …»).
- Origen: `apps/web/components/demo/paquetes/GestionPaquetes.tsx:368` (`flex items-center gap-2 py-1.5 text-[13px]`), casilla sin clase en `:369`, nombre en `:381` (`min-w-0 flex-1 truncate`) junto al precio `shrink-0` de `:382`.
- Captura: ![](capturas/2026-12-09/B-paquetes-360.jpeg)
- Arreglo sugerido: `:368` → `flex min-h-[44px] flex-wrap items-center gap-x-2 py-1.5 text-[13px] text-ink sm:min-h-0 sm:flex-nowrap`; casilla `className="h-5 w-5 sm:h-auto sm:w-auto"`; `:381` → `min-w-0 flex-1 sm:truncate` (que el nombre baje de renglón en móvil en lugar de cortarse).

### B-10 · ALTO · Comisiones — campo de comisión y selector de agencia de 28 px
- Dónde: 360, 390, 430.
- Medida: «Comisión de …» 70×**28**; «— Selecciona agencia —» 210×**28** (×2).
- Origen: `apps/web/app/(app)/(shell)/comisiones/page.tsx:22` (`h-8 w-20 rounded border …`) y `:24` (`h-8 rounded border …`).
- Captura: ![](capturas/2026-12-09/B-comisiones-360.jpeg)
- Arreglo sugerido: `:22` y `:24` → `h-8` pasa a `h-[44px] sm:h-8`.

### B-11 · ALTO · Nuevo contrato (asistente compartido `ContratoWizard`) — «Existente / Nuevo» de 27 px
- Dónde: 360 (es el mismo componente en 390/430).
- Medida: «Existente» 76×**27**, «Nuevo» 60×**27**.
- Origen: `apps/web/components/demo/inventario/ContratoWizard.tsx:439`, `:443`, `:474`, `:478` y `:626` (`cn('rounded px-3 py-1.5', …)`). Lo abren Arrendadores e Inventario.
- Captura: ![](capturas/2026-12-09/B-arrendadores-nuevo-contrato-360.png)
- Arreglo sugerido: en las cinco → `cn('min-h-[44px] rounded px-3 py-1.5 sm:min-h-0', …)`.

### B-12 · MEDIO · Los importes se parten en dos renglones («$» arriba, la cifra abajo) — clase compartida `.demo-num`
- Dónde: 360, 390, 430 **y** 844×390 en Arrendadores.
- Medida: **38 de 77** celdas `.demo-num` de Arrendadores en dos renglones en los cuatro anchos («$ / 6,000.00», «($ / 27,500.00)»). La clase está en 102 archivos.
- Origen: `apps/web/app/(app)/demo.css:220` — `.demo-num { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }` sin `white-space`; celdas en `apps/web/app/(app)/(shell)/arrendadores/page.tsx:890-892` y `:899-901` (Rentabilidad) y la tabla de contratos de `:368`.
- Captura: ![](capturas/2026-12-09/B-arrendadores-360.jpeg) · ![](capturas/2026-12-09/B-arrendadores-844h.png)
- Arreglo sugerido: añadir `white-space: nowrap;` a `.demo-num` en `demo.css:220` (una línea, corrige todas las cifras de la app; las tablas ya tienen `overflow-x-auto`).

### B-13 · MEDIO · Consumo de luz — los importes de la rejilla se parten
- Dónde: 360 (8 celdas partidas; en 844 horizontal, 0).
- Medida: 8 importes en dos renglones («$ / 2,898.00»); la rejilla mide 482 en 279.
- Origen: `apps/web/components/demo/energia/RejillaCaptura.tsx:94` — `<div className="text-ink">{formatMonto(…)}</div>` (no lleva `demo-num`, así que B-12 no lo cubre).
- Captura: ![](capturas/2026-12-09/B-energia-360.jpeg)
- Arreglo sugerido: `:94` → `className="demo-num whitespace-nowrap text-ink"`.

### B-14 · MEDIO · Descuentos por volumen y Franjas y temporadas — el formulario de alta está DENTRO de la tabla y el botón «Añadir» queda fuera de vista
- Dónde: 360, 390, 430 (y Franjas también en 844 horizontal).
- Medida: Volumen 533 px en 279 (360) / 319 / 359; Franjas 651 y 609 px en 279 / 309 / 349, y 651/553 en horizontal. Solo se ve el primer campo; «Añadir tramo» / «Añadir» exige desplazar la tabla de lado.
- Origen: fila de captura `<tr className="bg-surface-2">` dentro de la tabla: `apps/web/components/demo/volumen/GestionVolumen.tsx:239` (tabla en `:184-185`); `apps/web/components/demo/rejilla/GestionRejilla.tsx:246` (franjas) y `:354` (temporadas), tablas en `:195` y `:311`.
- Captura: ![](capturas/2026-12-09/B-descuentos-volumen-360.png) · ![](capturas/2026-12-09/B-franjas-360.png)
- Arreglo sugerido: sacar esa fila de la tabla y pintarla debajo como formulario: `<div className="mt-3 grid grid-cols-2 gap-2 rounded-md bg-surface-2 p-3 sm:flex sm:items-end sm:gap-3">` con cada campo `w-full sm:w-auto` y el botón `col-span-2 sm:col-span-1`; o, si se quiere conservar la fila, `className="hidden sm:table-row"` en ella + el formulario anterior con `sm:hidden`.

### B-15 · MEDIO · Catálogos y Captación — el mensaje de «todavía no hay ninguno» se corta a media frase
- Dónde: 360, 390, 430.
- Medida: la celda vacía `colSpan` mide lo que la tabla (386–651 px) dentro de un contenedor de 279–316: se lee «Sin códigos, todo se» / «Da de alta el primer».
- Origen: `apps/web/components/demo/codigos/GestionCodigos.tsx:301`, `apps/web/components/demo/paquetes/GestionPaquetes.tsx:246`, `apps/web/components/demo/volumen/GestionVolumen.tsx:197`, `apps/web/components/demo/rejilla/GestionRejilla.tsx:210` y `:325`, `apps/web/components/demo/captacion/Captacion.tsx:758`.
- Captura: ![](capturas/2026-12-09/B-codigos-360.jpeg) · ![](capturas/2026-12-09/B-captacion-360.png) · ![](capturas/2026-12-09/B-paquetes-360.jpeg)
- Arreglo sugerido: en cada `<td colSpan>` envolver el texto en `<div className="sticky left-0 w-[min(100%,calc(100vw-6rem))] whitespace-normal">…</div>`; o, mejor, pintar el vacío FUERA de la tabla (`{lista.length === 0 ? <p className="px-3 py-3 text-muted">…</p> : <div className="overflow-x-auto"><table>…`).

### B-16 · MEDIO · Comisiones — tablas de 485 y 505 px con un hueco invisible de 70 px por fila
- Dónde: 360, 390, 430 (en 844 caben).
- Medida: «Agencias» 485 en 316 (360) / 347 / 387; «Clientes» 505 en 316 / 347 / 387. El estado de negociación sale cortado («Si… ne…») y los nombres van una palabra por renglón («Cliente / DEMO / Banca / Ejemplo»). El «Guardar» oculto reserva 70 px aunque no se vea.
- Origen: `apps/web/app/(app)/(shell)/comisiones/page.tsx:340` (`className={cn(!cambiado && 'invisible')}`), nombre en `:310` y `:415` (`px-4 py-2.5 font-medium text-ink`), tablas en `:114` y `:151`.
- Captura: ![](capturas/2026-12-09/B-comisiones-360.jpeg)
- Arreglo sugerido: `:340` → `cn(!cambiado && 'hidden sm:invisible sm:inline-flex')`; `:310` y `:415` → `min-w-[9rem] px-4 py-2.5 font-medium text-ink`.

### B-17 · MEDIO · Arrendadores — cuatro tablas anchas sin columna fija ni tarjetas
- Dónde: 360, 390, 430 (y dos siguen desplazándose en 844).
- Medida: Contratos 657, Rentabilidad 526, Arrendadores 900, Por razón social 544 px en 307 (360) / 337 / 377; en horizontal 657 y 900 en 581. Celdas de nombre de 3–5 renglones (captura completa); las acciones «Editar / Dar de baja» solo aparecen al final de la de 900.
- Origen: `apps/web/app/(app)/(shell)/arrendadores/page.tsx:367-368`, `:791-792`, `:869-872`, `:996-997` (`overflow-x-auto` + `w-full text-left text-[13px]`, sin `sticky` ni `whitespace-nowrap`).
- Captura: ![](capturas/2026-12-09/B-arrendadores-360.jpeg)
- Arreglo sugerido: primera celda de cada fila y su `<th>` con `sticky left-0 z-10 min-w-[8.5rem] max-w-[9rem] bg-surface`; resto de celdas `whitespace-nowrap`; en la de 900 (`:996`) la celda de acciones con `sticky right-0 bg-surface`.

### B-18 · MEDIO · Administración › Roles y permisos — matriz de 861 px: se ve un rol a la vez
- Dónde: 360, 390, 430.
- Medida: 861 px (934 al editar) en 307; columna fija de 121 px, así que de los 8 roles se ve 1 y medio, y no hay nada que indique que hay más a la derecha salvo el corte de «ADMINISTRAD».
- Origen: `apps/web/app/(app)/(shell)/administracion/page.tsx:896` (`overflow-x-auto border-t`), `:903` y `:910` (columna `sticky left-0 … px-4`).
- Captura: ![](capturas/2026-12-09/B-administracion-roles-360.png)
- Arreglo sugerido: mínimo, `:903`/`:910` `px-4` → `px-2 sm:px-4` y `max-w-[7.5rem] sm:max-w-none` para ganar una columna; y una sombra de «hay más» en `:896`: `overflow-x-auto border-t border-border [background:linear-gradient(to_left,rgba(0,0,0,.08),transparent_16px)_right/16px_100%_no-repeat]`. Ideal: en móvil, un selector de rol encima y una sola columna.

### B-19 · BAJO · Shell — el relleno de `<main>` (21 px) se suma al de cada pantalla
- Dónde: 360 (el peor), 390, 430.
- Medida: `main` `p-6` = **21 px por lado**; con el `px-4` de la demo de Space Eyes el contenido queda en **290 de 360 px** (35 px de margen por lado), y en Códigos/Paquetes/Volumen/Franjas las tablas quedan en 279 px.
- Origen: `apps/web/app/(app)/(shell)/layout.tsx:106` (`min-h-0 flex-1 overflow-y-auto bg-bg p-6`); `apps/web/components/demo/space-eyes/DemoSpaceEyes.tsx:207` (`… px-4 py-6 sm:px-6`).
- Captura: ![](capturas/2026-12-09/B-space-eyes-360-completa.jpeg)
- Arreglo sugerido: `layout.tsx:106` → `… bg-bg p-3 sm:p-6`; `DemoSpaceEyes.tsx:207` → `… px-0 py-4 sm:px-6 sm:py-6`.

### B-20 · BAJO · Campos de texto y selectores de 32 px en todos los formularios (patrón repetido)
- Dónde: 360, 390, 430.
- Medida: 31 copias de `h-9 w-full rounded border …` → **32 px** de alto (Crear usuario, Configuración, Nuevo código, Nuevo paquete, Franjas, Consumo de luz, Actividad, Arrendadores…).
- Origen: la clase se repite por pantalla (p. ej. `apps/web/app/(app)/(shell)/administracion/page.tsx:60`, `apps/web/components/demo/ui/ConfirmDialog.tsx`, `apps/web/components/demo/ui/CampoContrasena.tsx`); el bloque móvil que A añadió en `apps/web/app/globals.css:71` solo cambia la letra.
- Captura: ![](capturas/2026-12-09/B-administracion-invitar-360.png)
- Arreglo sugerido: en ese mismo bloque de `globals.css:71`, añadir `min-height: 44px;` al selector `input:not([type='checkbox']):not([type='radio']):not([type='range']), select` (no a `textarea`). Un cambio, todos los formularios.

### B-21 · BAJO · Consumo de luz — el filtro «Periodo» se parte en dos renglones descuadrados
- Dónde: 360 y 390.
- Medida: «Periodo» + «Desde» en un renglón y «Hasta» solo abajo, sin alinear; el selector «3 meses de calendario — lo normal en un re…» se corta.
- Origen: `apps/web/app/(app)/(shell)/energia/page.tsx:177` (`flex flex-wrap items-end gap-x-3 gap-y-2`) con el `<span>` de `:178`.
- Captura: ![](capturas/2026-12-09/B-energia-360.jpeg)
- Arreglo sugerido: `:177` → `grid grid-cols-2 items-end gap-x-3 gap-y-2 sm:flex sm:flex-wrap`, y `:178` → `col-span-2 text-[13px] font-medium text-ink sm:col-span-1 sm:pb-2`.

### B-22 · BAJO · Bienvenida — viñetas fuera de la caja, botones pegados y enlace de 16 px
- Dónde: 360, 390, 430.
- Medida: las viñetas de la lista caen sobre el borde izquierdo de la caja gris; «Ir a Razones sociales» e «Ir al inicio» van pegados sin separación; el enlace «Razones sociales» mide 106×**16**.
- Origen: `apps/web/app/(app)/bienvenida/page.tsx:113` (`<ul className="space-y-1 rounded border … p-3 …">`), `:137-142` (dos `Button` sueltos sin contenedor), `:133` (`underline hover:text-ink`).
- Captura: ![](capturas/2026-12-09/B-bienvenida-360.png)
- Arreglo sugerido: `:113` → `list-disc space-y-1 rounded border border-border bg-surface-2 py-3 pl-7 pr-3 text-[13px]`; envolver `:137-142` en `<div className="flex flex-col gap-2 sm:flex-row">`; `:133` → `inline-flex min-h-[44px] items-center underline hover:text-ink sm:min-h-0`.

### B-23 · BAJO · Paquetes — «Admite código de negociación encima» de 32 px
- Dónde: 360, 390, 430.
- Medida: etiqueta 234×**32** con casilla nativa de 13×13.
- Origen: `apps/web/components/demo/paquetes/GestionPaquetes.tsx:342` — `<label className="flex h-9 items-center gap-1.5 text-[12px] text-ink">`.
- Captura: ![](capturas/2026-12-09/B-paquetes-360.jpeg)
- Arreglo sugerido: `flex h-[44px] items-center gap-2 text-[12px] sm:h-9` y la casilla `h-5 w-5 sm:h-auto sm:w-auto`.

## Pantallas que sufren hallazgos de la tanda A (no se repiten)

| Hallazgo de A | Pantallas de esta tanda |
|---|---|
| M-01 `CardColapsable` `ml-auto shrink-0` | **Novedades: 6 px de desborde a 360** (chips «2 correcciones» terminan en x=356 con `main` de 350) |
| M-03 «Cerrar» de Modal/Sheet encogido | Crear usuario 28×28, Registrar artículo 28×28, ficha de contrato 28×28, Nuevo contrato 24×28, **Nuevo espacio 14×28**, **Nuevo prospecto 20×28** |
| M-05 `Button sm` de 28 px | Invitar usuario, Registrar artículo, Nuevo arrendador/contrato, Editar, Agregar →, Nueva razón social, Dar de baja, Añadir código, Crear paquete, Guardar recibo, Nueva agencia, pies de todos los modales |
| M-16 inputs < 16 px | todas las de formulario (ya corregido en `globals.css` del árbol, sin compilar) |
| M-17 menú lateral fijo en horizontal | las 9 pantallas probadas en 844×390 |
| M-22 indicadores en una columna | Almacén, Arrendadores, Prospección, Consumo de luz |
| M-23 «Minimizar» 14×18 | todas las tarjetas plegables |

## Componentes compartidos implicados

| Componente | Hallazgo | Pantallas que corrige |
|---|---|---|
| `app/(app)/demo.css:220` (`.demo-num`) | B-12 | toda cifra de dinero de la app (102 archivos) |
| `app/globals.css:71` (bloque móvil) | B-20 | todos los formularios |
| `components/demo/ui/Tabs.tsx:24` | B-01 | Administración, Space Eyes (ajustes y ficha), Alta manual |
| `app/(app)/(shell)/layout.tsx:106` | B-19 | todas las pantallas del shell (gana 18 px de ancho útil a 360) |
| `components/demo/inventario/ContratoWizard.tsx:439…626` | B-11 | Nuevo contrato desde Arrendadores e Inventario |
| Fila de alta + vacío dentro de tabla (`GestionVolumen`, `GestionRejilla`, `GestionCodigos`, `GestionPaquetes`, `Captacion`) | B-14, B-15 | los cuatro catálogos de precio y Captación (mismo patrón, mismo arreglo) |

## No verificado

- **Space Eyes y sus 10 subpáginas** (`[id]`, ajustes, campanas, fallas, galeria, graficas, nuevo, programacion, texto, verificacion): la empresa de pruebas **no tiene Space Eyes contratado**, y `app/(app)/(shell)/space-eyes/layout.tsx` pinta la demostración (`DemoSpaceEyes`) en **cualquier** ruta del módulo cuando `estadoDelModulo()` es `'no_contratado'`. Medí la demostración en los tres anchos (sin desborde, sin botones chicos propios) y comprobé que `/space-eyes/ajustes/` y `/space-eyes/fallas/` muestran lo mismo. Las pantallas reales (tablas de equipos, galería, gráficas, `Tabs` de ajustes/ficha) **no se pudieron ver**; hace falta una base con el módulo activo. No pulsé «Solicitar activación»: abre un ticket de soporte (escribe).
- **Listados con datos** en Almacén, Prospección (comercial-opex), Creativos, Códigos, Paquetes, Volumen, Franjas y Captación: la base no tiene registros; solo se vio el estado vacío y los formularios de alta. Crearlos sería escribir datos.
- **Modales en 390/430**: medidos en 360 (el peor caso); en 390/430 se midieron las pantallas, no los modales.
- **Teclado del celular sobre los modales**: la emulación de Chrome no levanta el teclado virtual (igual que en A).
- **Administración › «Organizaciones (CRMs)»** y **«Asignar contraseña»** del control de cambios: no se abrieron.
- **Pantallas del árbol actual**: todo se midió sobre el build `VLz8yzSCcxLRgX9Y0WA1Y` (anterior a `28441d7b`). Tras compilar la corrección de A conviene repasar el resumen (p. ej. Novedades debería dejar de desbordar).
