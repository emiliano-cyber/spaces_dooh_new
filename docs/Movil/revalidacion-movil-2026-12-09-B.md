# Revalidación móvil — 2026-12-09 · Tanda B

- URL validada: `http://localhost:3421/spaces-dooh/` · BUILD_ID servido: `YHhencrMCtEs8ZqCKFDMY` (el HTML lo contiene; coincide con `apps/web/.next/BUILD_ID` del worktree: **sí**)
- Rama y commit: `fix/vista-movil`. El build servido es el de `1a5d1615` («la tanda B … corregida»). **Mientras validaba, la otra sesión commiteó `76b79c93`** («lo que encontró la revalidación de la tanda A»: paso de `sm:` a `fino:`, `min-w-[44px]` en `Button sm`, `(pointer: coarse)` en `globals.css`, `Paginacion` a 44 px…) **y no está compilado**. Lo que ese commit cambia no está medido aquí; los `archivo:línea` se citan del árbol en `76b79c93`, con el fragmento de clase para que se encuentren aunque las líneas se muevan.
- Anchos: 360 · 390 · 430 (emulación táctil, DPR 3) + horizontal 844×390 en las pantallas con tabla.
- Medidas como en la primera pasada: letra raíz de 14 px; el desborde se mide en el `<main>` del shell (`main.scrollWidth − main.clientWidth`).
- Datos: catálogos de ejemplo `CAT-` y Space Eyes conectado al servidor falso (equipos 101–106). No se guardó, borró ni envió nada (solo se abrieron pestañas, formularios y modales, y se cambiaron filtros de lista).
- **Resultado: de 23 hallazgos, 21 CORREGIDOS y 2 SIGUEN (B-16 y B-18, parciales).** Pantallas recorridas: 24 rutas + 9 pestañas, fichas y modales. **Problemas nuevos: 34** — 16 altos, 10 medios, 8 bajos.

## Estado de los hallazgos de la primera pasada

| Hallazgo | Gravedad | Estado | Medida nueva |
|---|---|---|---|
| B-01 `Tabs` 31 px | ALTO | **CORREGIDO** | «Usuarios» 72×44, «Roles y permisos» 121×44, «Configuración» 101×44 (360/390/430). En 844 horizontal vuelven a 31 px → N-03 |
| B-02 casillas de permisos 18×18 | ALTO | **CORREGIDO** | 210 casillas de 36×44 (`h-[44px] w-[36px]`) |
| B-03 avisos 14×14 | ALTO | **CORREGIDO** | 14 casillas de 18 px dentro de etiqueta de 70×44 |
| B-04 controles de cada persona | ALTO | **CORREGIDO** | Activo 83×44, Cambiar 78×44, Eliminar 76×44, rol 168×44 (×15 filas) |
| B-05 X de IVA/plazo 12×12 | ALTO | **CORREGIDO** | ningún control de la pestaña Configuración < 44 salvo «Minimizar» (M-23 de A) y las casillas de idiomas (N-16, nuevo) |
| B-06 «Dar de baja» 28×21 y ficha | ALTO | **CORREGIDO** | «Dar de baja» 44×44; ficha del contrato sin controles < 44 |
| B-07 papeles de razón social 22 px | ALTO | **CORREGIDO** | 209×44, 114×44 |
| B-08 Captación filtros y tipos | ALTO | **CORREGIDO** | filtros 71–96×44; Cliente/Arrendador/Predio/Pantalla 58–84×44 |
| B-09 Paquetes filas 30 px | ALTO | **CORREGIDO** | filas-etiqueta 268×44; ningún nombre de pantalla cortado |
| B-10 Comisiones campos 28 px | ALTO | **CORREGIDO** | campo y selector a 44 (por `globals.css`); en 844 horizontal 28 → N-03 |
| B-11 `ContratoWizard` 27 px | ALTO | **CORREGIDO** | «Existente» 76×44, «Nuevo» 60×44 |
| B-12 `.demo-num` partido | MEDIO | **CORREGIDO** | `white-space: nowrap`; 0 de 270 importes partidos en Arrendadores |
| B-13 Consumo de luz importes | MEDIO | **CORREGIDO** | 0 de 46 importes partidos |
| B-14 alta dentro de la tabla | MEDIO | **CORREGIDO** | formulario debajo: «Añadir tramo» 116×44 en x 198–315 (360); Franjas «Añadir» ×2 en x 235–315; 0 campos dentro de tablas |
| B-15 vacío cortado | MEDIO | **CORREGIDO** | Captación «Por aprobar · Cliente»: «Nada espera aprobación.» en x 27–317 de 360. El mismo `sticky left-3` está en los 5 componentes; los otros 4 ya tienen datos y no se vio su vacío |
| B-16 Comisiones tablas | MEDIO | **SIGUE (parcial)** | el hueco invisible desapareció y el nombre tiene `min-w-[9rem]`, pero «Clientes» pasó de 505 a **607 px en 328** porque el selector de agencia ahora mide 302 px |
| B-17 Arrendadores sin columna fija | MEDIO | **CORREGIDO** | Contratos, Rentabilidad, Arrendadores y Por razón social con primera columna fija de 119 px. Pero la columna fija crea N-19 y quedan dos tablas sin ella (N-20) |
| B-18 matriz de permisos | MEDIO | **SIGUE (parcial)** | en lectura se ven 2 de 8 roles (antes 1,5) con sombra en la columna fija; **al editar la matriz mide 1409 px en 328** (casillas de 36 px) y se ve 1 rol; no hay indicador de «hay más» (`background-image: none`) |
| B-19 relleno de `<main>` | BAJO | **CORREGIDO** | `p-3 sm:p-6` → 12 px por lado |
| B-20 campos de 32 px | BAJO | **CORREGIDO** | en vertical ningún `input`/`select` < 44. En 844 horizontal 32 px → N-03. Un `textarea` de 32 px → N-22 |
| B-21 filtro «Periodo» | BAJO | **CORREGIDO** | rótulo 329×20 a lo ancho y Desde/Hasta 159×64 lado a lado |
| B-22 Bienvenida | BAJO | **CORREGIDO** | viñetas dentro (`pl-7`), botones 302×44 con 7 px de separación, enlace 106×44 |
| B-23 «Admite código…» | BAJO | **CORREGIDO** | etiqueta 234×44 |

## Resumen por pantalla

Desborde horizontal de `<main>` en px (0 = no desborda).

| Pantalla | 360 | 390 | 430 | Peor hallazgo |
|---|---|---|---|---|
| space-eyes (lista) | 0 | 0 | 0 | N-14 ALTO · N-17 MEDIO |
| space-eyes/[id] (5 pestañas) | 0 | 0 | 0 | N-12, N-14, N-15 ALTO · N-18 MEDIO |
| space-eyes/campanas | **623** | **592** | **552** | **N-02 ALTO** |
| space-eyes/fallas | 0 | 0 | 0 | N-14, N-15 ALTO |
| space-eyes/galeria | 0 | 0 | 0 | N-13 ALTO |
| space-eyes/ajustes (5 pestañas; graficas/programacion/texto/verificacion redirigen aquí) | 0 | 0 | 0 | N-14, N-15 ALTO |
| space-eyes/nuevo | 0 | 0 | 0 | N-15 ALTO |
| administracion (3 pestañas) | 0 | 0 | 0 | N-16 ALTO · B-18 |
| configuracion | 0 | 0 | 0 | N-32 BAJO |
| almacen | 0 | 0 | 0 | N-07 ALTO · N-26 MEDIO |
| arrendadores (+ ficha, Nuevo contrato) | 0 | 0 | 0 | N-11 ALTO · N-19, N-20 MEDIO |
| codigos-promocionales | 0 | 0 | 0 | N-25 MEDIO |
| comisiones | 0 | 0 | 0 | N-09 ALTO · B-16 |
| comercial-opex (Prospección) | **27** | 0 | 0 | **N-01 ALTO** · N-06 ALTO |
| paquetes | 0 | 0 | 0 | N-08 ALTO |
| descuentos-por-volumen | 0 | 0 | 0 | N-23 MEDIO |
| franjas-y-temporadas | 0 | 0 | 0 | N-10 ALTO · N-23 MEDIO |
| razones-sociales (+ editar) | 0 | 0 | 0 | — |
| creativos | 0 | 0 | 0 | N-04, N-05 ALTO |
| energia | 0 | 0 | 0 | N-12 ALTO · N-24 MEDIO |
| integraciones | 0 | 0 | 0 | — |
| captacion (+ Nuevo prospecto) | 0 | 0 | 0 | N-21, N-22 MEDIO |
| actividad | 0 | 0 | 0 | N-33 BAJO (+ paginación 28 px, ya en el árbol) |
| novedades | 0 | 0 | 0 | — (el desborde de 6 px de la primera pasada ya no está) |
| bienvenida | 0 | 0 | 0 | — |
| recuperar/[token] | 0 | 0 | 0 | — |

**Horizontal 844×390** (administración, arrendadores, códigos, comisiones, paquetes, volumen, franjas, energía, captación, almacén, Space Eyes campañas y ficha, Prospección): desborde 0 en todas y `main` ya ocupa 834 px (el menú fijo de 210 px de M-17 ya no está). Pero **todos los tamaños táctiles vuelven a escritorio** → N-03.

Consola: sin errores. El vídeo en vivo de Space Eyes muestra su aviso de «sin transmisión» (esperado, no es hallazgo).

## Hallazgos nuevos

### N-03 · ALTO · Compartido — en horizontal (844 px) los controles vuelven a 28–31 px y los campos a 32 px
- Dónde: 844×390 en las 13 pantallas probadas.
- Medida: Administración 62 controles < 32 px (pestañas 31, «Invitar usuario» 28); Arrendadores 53 («Nuevo arrendador» 28, campos 32); Captación filtros 23; Prospección 54; Space Eyes ficha 40 («Tomar foto» 28). `matchMedia('(pointer: coarse)')` es verdadero, pero la regla de 44 px de `globals.css` del build servido solo está bajo `(max-width: 767px)`, y las clases usan `sm:` (≥ 640 px).
- Origen: build servido (`1a5d1615`). **El árbol en `76b79c93` ya lo cambia**: `tailwind.config.ts:28-34` (`fino: (hover: hover) and (pointer: fine)`), `app/globals.css:71` (`@media (max-width: 767px), (pointer: coarse)`), y las clases de B pasaron de `sm:` a `fino:` (p. ej. `administracion/page.tsx:939` `… fino:h-5 fino:w-5 fino:text-[10px]`). No está compilado.
- Captura: ![](capturas/2026-12-09/RB-administracion-844h.png)
- Arreglo sugerido: compilar `76b79c93` y revalidar en 844. Los arreglos de este informe ya van escritos con `fino:` y no con `sm:`.

### N-01 · ALTO · Prospección — la página desborda 27 px a 360
- Dónde: 360 (390 y 430: 0).
- Medida: `main.scrollWidth 377 vs clientWidth 350`; la tarjeta «Espacios en seguimiento» mide 367 px en 329, y con ella la ficha técnica («Guardar ficha» cortado) y la búsqueda del responsable. La rejilla calcula su columna implícita en `366.85px`.
- Origen: `apps/web/components/demo/comercial-opex/ComercialOpex.tsx:1248` — `grid items-start gap-4 lg:grid-cols-[320px_1fr]` sin columnas en móvil (la columna implícita es `auto`, no `minmax(0,1fr)`, y un hijo de 367 px la ensancha).
- Captura: ![](capturas/2026-12-09/RB-comercial-opex-360.png) · ![](capturas/2026-12-09/RB-comercial-opex-ficha-360.png)
- Arreglo sugerido: `grid grid-cols-1 items-start gap-4 lg:grid-cols-[320px_1fr]` (`grid-cols-1` = `minmax(0,1fr)`).

### N-02 · ALTO · Space Eyes › Campañas — la página desborda 623 px
- Dónde: 360 (623), 390 (592), 430 (552); en 844: 0.
- Medida: los selectores «Todos los equipos» y «Todas las campañas» del reporte en Excel miden 940 y 951 px (x 22 → 962/973): toman el ancho de la opción más larga.
- Origen: `apps/web/components/demo/space-eyes/ReporteCampanasExcel.tsx:99` y `:109` — `className={CAMPO}` (`h-8 rounded border … px-2 text-[13px]`, `:21-22`) sin ancho máximo, dentro de `flex flex-wrap items-end gap-2` (`:89`).
- Captura: ![](capturas/2026-12-09/RB-space-eyes-campanas-360.png)
- Arreglo sugerido: en los dos `select`, `className={cn(CAMPO, 'w-full min-w-0 max-w-full fino:w-auto fino:max-w-xs')}`; y las dos `label` de fecha (`:90`, `:94`) con `w-full fino:w-auto` para que el bloque quede en una columna.

### N-04 · ALTO · Compartido `Button size="sm"` sin ancho mínimo — botones de icono de 24–31 px de ancho
- Dónde: 360/390/430.
- Medida: Creativos «Reemplazar el arte» y «Eliminar» **24×44** (×42); Space Eyes «Actualizar estado» / «Actualizar» 31×44.
- Origen: `apps/web/components/demo/ui/Button.tsx:50` del build servido no tiene ancho mínimo; usos con `className="px-1.5"` en `apps/web/app/(app)/(shell)/creativos/page.tsx:772` y `:783`. **El árbol ya tiene** `sm: 'min-h-[44px] min-w-[44px] px-3 … fino:min-w-0'` y `icon: '… w-[44px] … fino:w-9'` (sin compilar).
- Captura: ![](capturas/2026-12-09/RB-creativos-360.png)
- Arreglo sugerido: compilar y revalidar; si `px-1.5` sigue ganando, añadir en `creativos/page.tsx:772/:783` `justify-center`.

### N-05 · ALTO · Creativos — «Ver HTML» 64×12, «Revisar en la campaña» 128×18 y casillas de 18 px
- Dónde: 360/390/430.
- Medida: «Ver HTML» 64×**12** (×21); «Revisar en la campaña» 128×**18** (×4); casillas para asignar creativo con etiqueta 300×**18** (×22).
- Origen: `apps/web/app/(app)/(shell)/creativos/page.tsx:728` (`inline-flex items-center gap-1 bg-transparent text-[11px] font-medium text-info hover:underline`), `:1110` (`text-[12px] font-medium text-info hover:underline`), `:845` (`flex cursor-pointer items-center justify-between gap-2`).
- Captura: ![](capturas/2026-12-09/RB-creativos-360.png)
- Arreglo sugerido: `:728` → `inline-flex min-h-[44px] items-center gap-1 bg-transparent text-[12px] … fino:min-h-0 fino:text-[11px]`; `:1110` → `inline-flex min-h-[44px] items-center text-[12px] … fino:min-h-0`; `:845` → `flex min-h-[44px] cursor-pointer items-center justify-between gap-2 fino:min-h-0`.

### N-06 · ALTO · Prospección — filtros de 18 px y «Quitar» contacto de 12 px de ancho
- Dónde: 360/390/430.
- Medida: «Todos 8 / En negociación 6 / Activos 1 / Inactivos 1 / Sin contacto +30 d 3» 54–116×**18**; «Quitar a Exterior CAT Competidor» **12**×56.
- Origen: `apps/web/components/demo/comercial-opex/ComercialOpex.tsx:1291` (`rounded-full border px-2 py-0.5 text-[11px] transition-colors`), `:748` (`shrink-0 border-0 bg-transparent p-0 text-muted hover:text-error`).
- Captura: ![](capturas/2026-12-09/RB-comercial-opex-360.png)
- Arreglo sugerido: `:1291` → `inline-flex min-h-[44px] items-center rounded-full border px-3 py-0.5 text-[12px] transition-colors fino:min-h-0 fino:px-2 fino:text-[11px]`; `:748` → `inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center border-0 bg-transparent p-0 … fino:h-auto fino:w-auto`.

### N-07 · ALTO · Almacén — filtros por tipo de 18 px
- Dónde: 360/390/430.
- Medida: «Todos (8)», «Vehículo / camioneta (1)»… 67–139×**18** (×9).
- Origen: `apps/web/app/(app)/(shell)/almacen/page.tsx:436` — `inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px]`.
- Captura: ![](capturas/2026-12-09/RB-almacen-360.jpeg)
- Arreglo sugerido: añadir `min-h-[44px] fino:min-h-0` (igual que ya hace `network/page.tsx:312` y `ResumenInventario.tsx:230`).

### N-08 · ALTO · Paquetes — «Desactivar» / «Activar» de 14 px de alto
- Dónde: 360/390/430 (14 px también en 844).
- Medida: «Desactivar» 57×**14** (×2), «Activar» 37×14.
- Origen: `apps/web/components/demo/paquetes/GestionPaquetes.tsx:287` — `text-[12px] font-medium text-info hover:underline`.
- Captura: ![](capturas/2026-12-09/RB-paquetes-360.png)
- Arreglo sugerido: `inline-flex min-h-[44px] items-center px-1 text-[12px] font-medium text-info hover:underline fino:min-h-0`.

### N-09 · ALTO · Comisiones — «Quitar» la negociación validada 30×12
- Dónde: 360/390/430.
- Medida: «Quitar» 30×**12**, junto al chip «Validada».
- Origen: `apps/web/app/(app)/(shell)/comisiones/page.tsx:364` — `text-[11px] text-muted hover:underline disabled:opacity-50`.
- Captura: ![](capturas/2026-12-09/RB-comisiones-360.png)
- Arreglo sugerido: `inline-flex min-h-[44px] items-center px-2 text-[12px] text-muted hover:underline disabled:opacity-50 fino:min-h-0 fino:px-0 fino:text-[11px]`.

### N-10 · ALTO · Franjas y temporadas › Programación por franja — X de 11×16 y «Programar campañas en…» de 18 px
- Dónde: 360/390/430.
- Medida: «Quitar CAT-CMP-016…» **11×16**; el `<summary>` «Programar campañas en CAT Mañana/Mediodía/Tarde/Noche» 270×**18** (×4); al abrirlo, casillas con etiqueta de 36 px.
- Origen: `apps/web/components/demo/rejilla/ProgramacionPorFranja.tsx:176` (`text-muted hover:text-error disabled:opacity-50`, icono `h-3 w-3`), `:199` (`<summary className="cursor-pointer select-none font-medium text-info">`), `:207` (`flex items-center gap-2 text-ink`).
- Captura: ![](capturas/2026-12-09/B-franjas-360.png) (captura de la primera pasada; medidas de hoy)
- Arreglo sugerido: `:176` → `-my-3 -mr-2 inline-flex h-[44px] w-[36px] items-center justify-center text-muted … fino:my-0 fino:mr-0 fino:h-auto fino:w-auto`; `:199` → `flex min-h-[44px] cursor-pointer select-none items-center font-medium text-info fino:min-h-0`; `:207` → `flex min-h-[44px] items-center gap-2 text-ink fino:min-h-0`.

### N-11 · ALTO · Arrendadores — «Completar» 66×17 y Editar/Eliminar razón social de 21 px
- Dónde: 360/390/430.
- Medida: «Completar» (contrato sin datos) 66×**17**; en «Razones sociales», «Editar» 60×**21** y «Eliminar» **26×21**.
- Origen: `apps/web/app/(app)/(shell)/arrendadores/page.tsx:454` (`rounded border border-border px-2 py-0.5 text-[11px] text-info`); `apps/web/components/demo/arrendadores/GestionRazonesSociales.tsx:306` y `:319` (`inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11.5px] …`).
- Captura: ![](capturas/2026-12-09/RB-arrendadores-contratos-360.png)
- Arreglo sugerido: las tres → añadir `min-h-[44px] min-w-[44px] justify-center fino:min-h-0 fino:min-w-0` (y en `:454` `inline-flex items-center`).

### N-12 · ALTO · Consumo de luz — los medidores son botones de BORRAR de 24 px y la papelera solo sale con ratón
- Dónde: 360/390/430.
- Medida: «CAT-MED-INN-001»… 78×**24** (≈50 en la rejilla). Al tocar el número de medidor se abre «borrar este recibo»; el icono de papelera tiene `opacity-0` y solo aparece con `group-hover`/foco, que en táctil no ocurre: la acción no se anuncia.
- Origen: `apps/web/components/demo/energia/RejillaCaptura.tsx:111` (`group flex w-full items-center justify-end gap-1 bg-transparent text-[11px] …`), icono en `:115` (`h-3 w-3 opacity-0 … group-hover:opacity-100`).
- Captura: ![](capturas/2026-12-09/RB-energia-360.png)
- Arreglo sugerido: `:111` añadir `min-h-[44px] whitespace-nowrap fino:min-h-0`; `:115` → `h-3.5 w-3.5 opacity-100 transition-opacity fino:opacity-0 fino:group-hover:opacity-100 fino:group-focus-visible:opacity-100`.

### N-13 · ALTO · Space Eyes › Galería — tres botones de 28×28 encima de cada foto
- Dónde: 360/390/430 (×60 con 20 fotos).
- Medida: «Elegir esta foto», «Descargar esta foto», «Eliminar fotografía» 28×**28** cada uno.
- Origen: `apps/web/components/demo/space-eyes/Galeria.tsx:765` (`absolute bottom-2 left-2 flex h-8 w-8 …`), `:779` (`absolute right-11 top-2 flex h-8 w-8 …`), `:788` (`absolute right-2 top-2 flex h-8 w-8 …`).
- Captura: ![](capturas/2026-12-09/RB-space-eyes-galeria-360.png)
- Arreglo sugerido: `h-8 w-8` → `h-[44px] w-[44px] fino:h-8 fino:w-8` en los tres, y `:779` `right-11` → `right-[3.5rem] fino:right-11` para que no se encime con el de `:788`.

### N-14 · ALTO · Space Eyes — segmentados y pestañas de 22–28 px (mismo patrón en 8 sitios)
- Dónde: 360/390/430.
- Medida: Fallas «Todas / Abiertas / Recuperadas / No eran falla» 57–100×**27**; Ajustes › Verificación «Todos los resultados / Correctos / Incorrectos» 79–143×27; Ajustar texto «Normal / Negrita / Izquierda / Centro / Derecha» 98–147×27; Auditoría «7 / 30 / 90 días» 52–58×**22** y sus filas por creativo 337×28; ficha › En vivo «En vivo / Captura Space Eyes / Foto del cliente / Comparar» 79–142×28; Historial «Histórico del equipo» 337×35.
- Origen: `apps/web/components/demo/space-eyes/FallasFlota.tsx:341`, `Verificacion.tsx:115`, `Programacion.tsx:656`, `AltaDispositivo.tsx:428`, `ListaEquipos.tsx:321` (todos `rounded px-3 py-1.5 transition-colors`); `AjustarTexto.tsx:705` (`flex-1 rounded px-2 py-1.5`); `Auditoria.tsx:106` (`rounded-md border px-2.5 py-1 text-[12px]`) y `:327` (`flex w-full flex-wrap … px-3 py-2 text-left text-[12px]`); `FichaEquipo.tsx:863-882` (`Pestana`: `inline-flex h-8 items-center …`); `Historial.tsx:76` (`flex w-full items-center gap-2 p-3`).
- Captura: ![](capturas/2026-12-09/RB-space-eyes-fallas-360.png) · ![](capturas/2026-12-09/RB-space-eyes-ficha-360.jpeg)
- Arreglo sugerido: en todos, añadir `min-h-[44px] fino:min-h-0` (en `FichaEquipo.tsx` `h-8` → `h-[44px] fino:h-8`). Conviene sacar un `Segmentado` compartido en `components/demo/ui/` y usarlo en los ocho.

### N-15 · ALTO · Space Eyes — enlaces de 15–18 px (volver, fichas, fotos, comprobantes)
- Dónde: 360/390/430.
- Medida: «‹ Space Eyes» (volver) 83×**18** en ficha y alta; «Abrir la ficha →» 89×**15**; «Ver sus N comprobantes» 130×**17** y «Es de Bebidas del Valle…» 134×17 (×4 cada uno); Fallas «Foto al detectar» 93×**16** (×7), «Foto al recuperar» 102×16 (×4), nombre de pantalla 155–210×18; alta «descargar la app 0.16…» 149×16; Ajustar texto casillas 300×**20** (×3) y deslizadores de 16 px de alto.
- Origen: `FichaEquipo.tsx:298`, `:317` y `AltaDispositivo.tsx:290` (`inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-ink`); `FichaEquipo.tsx:758` (`text-[12px] font-medium text-accent hover:underline`); `CreativosConfig.tsx:569` (`mt-1 inline-block text-accent hover:underline`) y `:584` (`mt-1 block truncate …`); `FallasFlota.tsx:300`, `:372`, `:387`, `:395`, `:423`, `:442` (`text-accent hover:underline`); `AltaDispositivo.tsx:386`, `:580`; `AjustarTexto.tsx:680` (`h-4 w-4 cursor-pointer …`) y `:656` (`mt-1 w-full accent-[var(--accent)]`). Todo en `apps/web/components/demo/space-eyes/`.
- Captura: ![](capturas/2026-12-09/RB-space-eyes-ficha-360.jpeg) · ![](capturas/2026-12-09/RB-space-eyes-fallas-360.png)
- Arreglo sugerido: a los enlaces sueltos (no los que van dentro de un párrafo) `inline-flex min-h-[44px] items-center fino:min-h-0` (los `block truncate` → `flex min-h-[44px] items-center truncate fino:min-h-0`); a la casilla de `:680` envolverla en etiqueta con `min-h-[44px]`; al deslizador de `:656` `h-[44px] fino:h-auto`.

### N-16 · ALTO · Interruptores y casillas con etiqueta de 18–20 px (Space Eyes y Administración)
- Dónde: 360/390/430.
- Medida: Space Eyes «Vigilar la pantalla» 137×**18**, «Vigilar fallas» 108×18, «Encendido» 100×18; Administración › Configuración › Idiomas del servidor: «Usar los que digan las variables…» 300×**20**, «Español / English / Italiano / Português» 62–197×20; miniaturas de revisiones de 25×**25** (×20) en la ficha.
- Origen: `apps/web/components/demo/space-eyes/CreativosConfig.tsx:668` y `PantallaConfig.tsx:797` (`inline-flex items-center gap-2 text-[13px] text-ink disabled:…`); `apps/web/components/demo/admin/IdiomasServidorPanel.tsx:135` (`flex items-center gap-2 text-[13px] text-ink`) y `:149` (`flex items-center gap-1.5 text-[13px] text-ink`); miniaturas `CreativosConfig.tsx:758` (`h-7 w-7 overflow-hidden rounded-sm …`).
- Captura: ![](capturas/2026-12-09/RB-space-eyes-ficha-360.jpeg) · ![](capturas/2026-12-09/RB-administracion-config-360.jpeg)
- Arreglo sugerido: las cuatro etiquetas → añadir `min-h-[44px] fino:min-h-0`; miniaturas `h-7 w-7` → `h-[44px] w-[44px] fino:h-7 fino:w-7` (la fila pasa a `flex-wrap`).

### N-17 · MEDIO · Space Eyes (lista) — el segmentado de filtros se aplasta: «En línea · 4» en tres renglones
- Dónde: 360 (390 y 430 dos renglones en «Se actualizan a mano · 2»).
- Medida: cuatro botones de 58/67/87/121 × **59** px dentro de un `inline-flex` de 329: «Todos · 6» en 2 renglones, «En línea · 4» y «Con atención · 3» en 3.
- Origen: `apps/web/components/demo/space-eyes/ListaEquipos.tsx:198` (`inline-flex rounded-md border border-border bg-surface p-0.5 text-[13px]`) y `:321` (`inline-flex items-center gap-1.5 rounded px-3 py-1.5`).
- Captura: ![](capturas/2026-12-09/RB-space-eyes-360.png)
- Arreglo sugerido: `:198` → `grid w-full grid-cols-2 gap-0.5 rounded-md border border-border bg-surface p-0.5 text-[13px] fino:inline-flex fino:w-auto`; `:321` añadir `justify-center whitespace-nowrap min-h-[44px] fino:min-h-0`.

### N-18 · MEDIO · Space Eyes ficha › «Vigilancia de creativos» — el título vive en una columna de 92 px
- Dónde: 360/390/430.
- Medida: el bloque de título mide 92 px y la descripción ocupa 9 renglones porque el interruptor «Vigilar la pantalla» se queda a su derecha.
- Origen: `apps/web/components/demo/space-eyes/CreativosConfig.tsx:346` — `<div className="min-w-0 flex-1">` dentro de `flex flex-wrap items-start justify-between gap-3` (`:345`); el mismo patrón en `PantallaConfig.tsx:400` y `PantallaYCreativos.tsx:95`, `:246`.
- Captura: ![](capturas/2026-12-09/RB-space-eyes-ficha-360.jpeg)
- Arreglo sugerido: `min-w-0 flex-1` → `min-w-[14rem] flex-1` (con `flex-wrap` del padre, el interruptor baja a su propio renglón).

### N-19 · MEDIO · Arrendadores › tabla «Arrendadores» — entre las dos columnas fijas quedan 98 px
- Dónde: 360 (390: 128, 430: 168).
- Medida: columna fija izquierda 119 px + derecha (acciones) 120 px en un contenedor de 328: **98 px** de ventana desplazable; el RFC queda tapado bajo las acciones y «Domicilio» (100 px) se parte en 5 renglones → filas de **135 px**.
- Origen: `apps/web/app/(app)/(shell)/arrendadores/page.tsx:1073` (`sticky right-0 bg-surface px-2 py-2.5 text-right sm:static sm:px-4`, con «Editar» + papelera) y `:1009` (su `th`); celda de domicilio sin ancho mínimo.
- Captura: ![](capturas/2026-12-09/RB-arrendadores-tabla-360.png)
- Arreglo sugerido: quitar `sticky right-0` de `:1009`/`:1073` en móvil (`sm:static` ya lo quita en ancho; dejar la celda normal) **o** dejar solo la papelera fija y «Editar» como icono de 44 px (`w-[96px]` total); y la celda de domicilio con `min-w-[12rem]`.

### N-20 · MEDIO · Arrendadores — «Pagos de renta» (917 px) y «Cuadre de renta» (648 px) sin columna fija
- Dónde: 360/390/430.
- Medida: 917/328 y 648/328, primera columna sin `sticky`: al desplazar se pierde de qué sitio o arrendador es la fila.
- Origen: `apps/web/components/demo/arrendadores/PagosRentaCard.tsx:244-245` (primera celda `:261` `px-4 py-2.5 text-ink`); `apps/web/components/demo/arrendadores/ConciliacionCard.tsx:117-118` (primera celda `:139`).
- Captura: ![](capturas/2026-12-09/RB-arrendadores-360.jpeg)
- Arreglo sugerido: primera celda y su `th` con `sticky left-0 z-[1] min-w-[8.5rem] max-w-[9rem] bg-surface sm:static sm:min-w-0 sm:max-w-none` (lo mismo que ya usan las otras cuatro tablas de `arrendadores/page.tsx:371`).

### N-21 · MEDIO · Captación — «Siguiente paso» de 111 px hace filas de 115 px, sin columna fija
- Dónde: 360/390/430.
- Medida: tabla 726/328; «Llamar para confirmar la visita de dirección · 12/12/2026» en 111 px → 6 renglones; el nombre no queda fijo.
- Origen: `apps/web/components/demo/captacion/Captacion.tsx:780` (`px-4 py-2.5 text-ink`) y `:777` (`px-4 py-2.5 font-medium text-ink`).
- Captura: ![](capturas/2026-12-09/RB-captacion-360.png)
- Arreglo sugerido: `:780` → `min-w-[14rem] px-4 py-2.5 text-ink`; `:777` (y su `th`) → `sticky left-0 z-[1] min-w-[8.5rem] max-w-[9rem] bg-surface px-4 py-2.5 font-medium text-ink sm:static sm:max-w-none`.

### N-22 · MEDIO · Captación › Nuevo prospecto — «Notas» mide 32 px
- Dónde: 360/390/430.
- Medida: `textarea` 315×**32** (`rows=2`, pero `h-9` gana a `h-20`).
- Origen: `apps/web/components/demo/captacion/Captacion.tsx:286` — `` className={`${inputCls} h-20 py-2`} `` con `inputCls` que ya trae `h-9`.
- Arreglo sugerido: `` className={`${inputCls.replace('h-9 ', '')} min-h-[5rem] py-2`} `` o una constante `textareaCls` sin `h-9`.

### N-23 · MEDIO · Descuentos por volumen y Franjas — el dato clave queda cortado en el borde y «Eliminar» fuera
- Dónde: 360/390/430 (430: 445/370).
- Medida: Volumen 445/300: «Escalón 1» (76 px, dos renglones) + «desde 3 meses» (156) dejan «→ 5 %» cortado en el borde y «Eliminar» en x 331–437. Franjas 451/300 y temporadas 454/300: «Estado» y «Dar de baja» fuera de vista.
- Origen: `apps/web/components/demo/volumen/GestionVolumen.tsx:214` (`px-3 py-2 pl-6 text-[12px] text-muted`), `:215`, `:221`, `:222`; `apps/web/components/demo/rejilla/GestionRejilla.tsx:195` y `:317`.
- Captura: ![](capturas/2026-12-09/RB-descuentos-volumen-360.jpeg)
- Arreglo sugerido: Volumen: `:214` → `hidden px-3 py-2 pl-6 … sm:table-cell` (y su `th`), «Eliminar» de `:222` como icono de 44 px con `aria-label` → cabe en 300. Franjas: primera columna `sticky left-0 bg-surface` y la de acciones `sticky right-0 bg-surface`.

### N-24 · MEDIO · Consumo de luz — la rejilla (645 px) no fija la columna de predio
- Dónde: 360/390/430.
- Medida: 645/300; al desplazar a los meses de la derecha se pierde de qué predio es cada fila.
- Origen: `apps/web/components/demo/energia/RejillaCaptura.tsx:58` (`th` `px-2 py-2 text-left font-normal`) y `:70` (`td` `px-2 py-2 align-top`).
- Captura: ![](capturas/2026-12-09/RB-energia-360.png)
- Arreglo sugerido: `sticky left-0 z-[1] min-w-[7.5rem] max-w-[8.5rem] bg-surface sm:static sm:max-w-none` en los dos.

### N-25 · MEDIO · Códigos de negociación — las acciones empiezan en x 603 de una tabla de 799
- Dónde: 360/390/430.
- Medida: 799/300; «Asignar a propuesta» y «Eliminar» (44 px, bien) solo tras desplazar 500 px.
- Origen: `apps/web/components/demo/codigos/GestionCodigos.tsx:343` (`px-3 py-2 text-right`), tabla en `:286`.
- Arreglo sugerido: `:343` y su `th` → `sticky right-0 bg-surface px-3 py-2 text-right sm:static`; o la primera columna fija como en Arrendadores.

### N-26 · MEDIO · Almacén — tabla de 731 px sin columna fija, descripción en 4 renglones
- Dónde: 360/390/430.
- Medida: 731/328; «Datos», «Estado» y «Ubicación» fuera de vista; descripción en columna de ~120 px (4 renglones).
- Origen: `apps/web/app/(app)/(shell)/almacen/page.tsx:209` (`overflow-x-auto`).
- Captura: ![](capturas/2026-12-09/RB-almacen-360.jpeg)
- Arreglo sugerido: primera celda (etiqueta) `sticky left-0 z-[1] bg-surface sm:static` y descripción `min-w-[12rem]`.

### N-27 · BAJO · Administración › Roles — filas de hasta 164 px por la lista «qué abre»
- Dónde: 360/390/430.
- Medida: columna fija de 105 px; «Comercial» con 7 submódulos en 7 renglones (164 px), «Precios y descuentos» 10 renglones.
- Origen: `apps/web/app/(app)/(shell)/administracion/page.tsx:910` (`sticky left-0 z-10 max-w-[7.5rem] …`).
- Captura: ![](capturas/2026-12-09/RB-administracion-roles-360.png)
- Arreglo sugerido: la lista de submódulos con `hidden sm:block` (o `line-clamp-2`) en la columna fija.

### N-28 · BAJO · Paquetes — el ejemplo del precio se corta y la lista de pantallas se trunca
- Dónde: 360/390/430.
- Medida: campo «Precio del conjunto» 126 px con placeholder «p. ej. 180,0…»; en la tabla, «Espectacular Reforma Norte · Es…» 231/409.
- Origen: `apps/web/components/demo/paquetes/GestionPaquetes.tsx:338` (`` `${CAMPO} demo-num w-36 text-right` ``) y `:267` (`truncate text-[11px] text-muted`).
- Captura: ![](capturas/2026-12-09/RB-paquetes-360.png)
- Arreglo sugerido: `:338` `w-36` → `w-full fino:w-36`; `:267` `truncate` → `line-clamp-2 fino:truncate`.

### N-29 · BAJO · Consumo de luz — el número de medidor se parte en dos renglones
- Medida: «CAT-MED- / INN-001».
- Origen: `RejillaCaptura.tsx:111` (sin `whitespace-nowrap`).
- Arreglo sugerido: incluido en N-12 (`whitespace-nowrap`).

### N-30 · BAJO · Space Eyes ficha — fechas encimadas en las miniaturas dobles
- Medida: «Apareció 08 dic 2026, 11:04 a.m.» y «Ahora · 09 dic 2026, 11:04 a.m.» a 10 px en dos mitades de ~85 px: se pisan.
- Origen: `apps/web/components/demo/space-eyes/CreativosConfig.tsx:533` (`pointer-events-none absolute inset-x-0 bottom-0 bg-black/55 py-0.5 text-center text-[10px] text-white`, dentro de `relative h-full w-1/2`).
- Captura: ![](capturas/2026-12-09/RB-space-eyes-ficha-360.jpeg)
- Arreglo sugerido: añadir `truncate px-1` (o mostrar solo la fecha corta «08 dic» en móvil).

### N-31 · BAJO · Creativos — nombre del creativo truncado («CAT-CMP-…») en tarjetas de 2 columnas
- Medida: tarjeta de ~143 px a 360 con el nombre cortado.
- Origen: `apps/web/app/(app)/(shell)/creativos/page.tsx:657` (`grid grid-cols-2 gap-3 sm:grid-cols-3`) y `:697` (`truncate text-[12px]`).
- Arreglo sugerido: `:657` → `grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:grid-cols-3`.

### N-32 · BAJO · Configuración — enlace «Administración → Configuración» de 33 px
- Medida: 231×33.
- Origen: `apps/web/app/(app)/(shell)/configuracion/page.tsx:121` (`font-medium text-accent no-underline hover:underline`).
- Arreglo sugerido: `inline-flex min-h-[44px] items-center font-medium … fino:min-h-0`.

### N-33 · BAJO · Actividad — filtros Fecha / Hora / Quién descuadrados
- Medida: cada rótulo en línea con su campo y anchos distintos (campos de 240, 192 y 337 px), en tres renglones sin alinear.
- Origen: `apps/web/app/(app)/(shell)/actividad/page.tsx:93` (`mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 …`).
- Captura: ![](capturas/2026-12-09/RB-actividad-360.png)
- Arreglo sugerido: `mb-3 grid grid-cols-1 gap-2 … sm:flex sm:flex-wrap sm:items-center` y cada `label` `grid grid-cols-[4rem_1fr] items-center`.

### N-34 · BAJO · Prospección y Arrendadores — pasos y nombres de 32–38 px
- Medida: pasos de «Búsqueda del responsable» 84×38 (×5); nombres del cuadre de renta 99×32 (×4).
- Origen: `apps/web/components/demo/comercial-opex/ComercialOpex.tsx:255` (`flex w-24 flex-col items-center text-center`); `apps/web/components/demo/arrendadores/ConciliacionCard.tsx:142` (`flex items-center gap-1 text-left font-medium text-ink`).
- Arreglo sugerido: añadir `min-h-[44px] fino:min-h-0` a los dos.

### Residuales de la tanda A vistos aquí (no se cuentan de nuevo)
- «Minimizar» de `CardColapsable` 28×28 en todas las tarjetas (M-23 de A).
- Paginación «Anterior/Siguiente» 28 px en Arrendadores y Actividad: `components/demo/ui/Paginacion.tsx:73` ya tiene `h-[44px] fino:h-8` en el árbol, sin compilar.
- Captación vacía: el encabezado de la tabla (494 px) sigue con barra de desplazamiento aunque no haya filas; el mensaje ya se ve entero.

## Componentes compartidos implicados

| Componente | Hallazgo | Pantallas que corrige |
|---|---|---|
| Build de `76b79c93` (`tailwind.config.ts` `fino:`, `app/globals.css:71`, `Button.tsx:50`, `Paginacion.tsx:73`) | N-03, N-04 | todo en horizontal; todos los botones de icono `sm` |
| Patrón «segmentado» de Space Eyes (8 archivos con `rounded px-3 py-1.5`) | N-14, N-17 | Space Eyes lista, fallas, verificación, programación, alta, ajustar texto, auditoría, ficha |
| Patrón «enlace suelto `text-accent hover:underline`» de Space Eyes | N-15 | ficha, fallas, alta, detecciones |
| Columna fija `sticky left-0 … sm:static` (ya en `arrendadores/page.tsx:371`) | N-20, N-21, N-24, N-26 | Pagos de renta, Cuadre, Captación, Consumo de luz, Almacén |
| Chips de filtro `rounded-full border px-2 py-0.5 text-[11px]` | N-06, N-07 | Prospección, Almacén (Network e Inventario ya lo tienen con `min-h-[44px] fino:min-h-0`) |

## No verificado

- **Lo que cambió en `76b79c93`** (commit posterior al build servido): no compilado; N-03 y N-04 dependen de él. Hay que recompilar, reiniciar el 3421 y revalidar en 844 horizontal.
- **Estados vacíos de Códigos, Paquetes, Volumen y Franjas**: ahora tienen datos; el arreglo de B-15 se comprobó en Captación y en el código de los cinco componentes.
- **Programación y Brillo por horas de Space Eyes** con datos de selección: la pestaña abre sin controles pequeños a la vista; el segmentado de `Programacion.tsx:656` no apareció en pantalla (se cita por código, mismo patrón que N-14).
- **Modales en 390/430**: medidos en 360 (Nuevo contrato, Nuevo prospecto, ficha de contrato); en 390/430 solo las pantallas.
- **Teclado del celular sobre los modales**: la emulación de Chrome no lo levanta.
- **Vídeo en vivo de Space Eyes**: sin transmisión (servidor falso), solo se vio el aviso.
- La captura de Franjas citada en N-10 es la de la primera pasada (`B-franjas-360.png`); las medidas de N-10 son de hoy.
