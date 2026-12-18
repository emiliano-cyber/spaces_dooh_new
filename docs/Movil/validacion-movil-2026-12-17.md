# Validación móvil — 2026-12-17

- URL validada: `http://localhost:3423/spaces-dooh/` · BUILD_ID servido: `wsjfEksHMK2In3ZoAUoy7` (coincide con disco: **sí**; `apps/web/.next/BUILD_ID` del 17/12 11:26 y la misma cadena dentro del HTML servido)
- Rama y commit: `main` @ `0ec53400` (worktree `network-vallas`)
- Anchos: 360 × 740 · 390 × 844 · 430 × 932 (emulación táctil, DPR 3) + horizontal 844 × 390 (ficha de campaña, plano de Vallas, Network)
- Cuenta: Administrador de pruebas, contexto aislado del navegador
- Alcance: lo que cambió el 17/12 (vallas digitales y paquete Space Eyes de Carlos) + vistazo a Dashboard y menú
- Pantallas recorridas: 10 (Vallas plano · cuadro Editar/Nueva valla · Nueva propuesta · ficha de campaña · Imprenta · Network · Space Eyes campañas · ficha de equipo Equipo / En vivo / Ajustes de imagen · Dashboard · menú)
- **Hallazgos nuevos: 7 altos, 3 medios, 3 bajos.** Aparte, **4 heredados del 09/12 que siguen abiertos** (no se cuentan dos veces; ver su sección)
- No se guardó, borró ni envió nada. «Nueva propuesta», «Editar SFT-1», «Nueva valla» y «Eliminar» de Space Eyes se cerraron con **Cancelar**; la campaña sigue en la lista.

**Veredicto: no está limpio.** No hay **ningún desborde horizontal de página** en ningún ancho (scrollWidth − ancho = 0 en todas), los cuadros caben en 360 con Cerrar/Guardar a la vista, los inputs de texto están a 16 px y el menú abre, navega y se cierra al elegir. Lo que falla son **objetivos táctiles por debajo de 32 px** (casi todo en controles nuevos o en pantallas del alcance) y tres detalles de acomodo en el renglón de la propuesta.

Lo pedido, punto por punto:

| Pedido | Resultado |
|---|---|
| Línea «SFT-1 · 14 × 7 m · 4 de 12 spots · …» | **Cabe** en los tres anchos (277 / 308 / 348 px dentro de su tarjeta, desborde 0) y se parte en renglones. Sus botones ‹ › y «Editar» son chicos → A-02. Acomodo de los puntos → B-03 |
| «Pantalla en DOOHmain» con sitio digital / tarifas con sitio impreso | **Correcto** en Editar y Nueva valla: con «Pantalla LED Santa Fe Torre» sale el campo (315 px, 16 px de letra) y no hay tarifas; con «Valla Satelite» desaparece y salen «Tarifa mensual» y «Tarifa por catorcena». Ayuda a 11 px → B-02 |
| Renglón de la propuesta con SFT-1 | Tarifa **$ 70,000.00**, Bruto/Neto $ 70,000.00, IVA $ 11,200.00, Total $ 81,200.00: cifras completas. Fallan: casillas de valla (A-01), leyenda encimada (M-01), nombre truncado a 430 (M-02), «$» separado del importe (B-01) |
| Ficha de campaña: fila «Pantalla LED Santa Fe Torre · SFT-1» | **Cabe**: tabla en su propio `overflow-x-auto` (277/308/348/740 px, sin desplazamiento necesario) y el aviso ámbar se lee entero. Días y «Actualizar» chicos → A-03. Un 500 en consola → M-03 |
| Space Eyes «Eliminar» | 66 × 44, confirmación cabe en 360 (Cancelar 75 × 44, Eliminar 70 × 44). **Bien** |
| Space Eyes Equipo «Actualizar» | «Actualizar app» 124 × 44, «Reiniciar app» 118 × 44, «Actualizar» (registros) 65 × 44. **Bien** |
| Space Eyes «En vivo»: tocar la pantalla, mover el sol, «Fijar encuadre» | **No verificado**: ver la sección del final |
| Dashboard y menú | Sin desborde (main 351/381/421 = su ancho), barra de 49 px en un renglón, menú abre (224 px), «Vallas» navega y el cajón se cierra. Solo heredados |

## Resumen por pantalla

| Pantalla | 360 | 390 | 430 | 844 | Peor hallazgo |
|---|---|---|---|---|---|
| Vallas · plano SFT | 0 | 0 | 0 | 0 | A-02 |
| Vallas · Editar / Nueva valla | 0 | 0 | 0 | — | B-02 |
| Propuestas · Nueva propuesta | 0 | 0 | 0 | — | A-01, A-07 |
| Ficha de campaña | 0 | 0 | 0 | 0 | A-03 |
| Imprenta | 0 | 0 | 0 | — | heredado A-12 |
| Network | 0 | 0 | 0 | 0 | heredado A-11 |
| Space Eyes · campañas | 0 | 0 | 0 | — | A-06 |
| Space Eyes · ficha (Equipo, En vivo, Ajustes) | 0 | 0 | 0 | — | A-04, A-05 |
| Dashboard | 0 | 0 | 0 | — | heredados A-01/A-15 |
| Menú | 0 | — | — | — | ninguno |

(Las cifras son `document.documentElement.scrollWidth − clientWidth`: desborde de página en px.)

## Hallazgos

Criterio de la casa (09/12): con dedo, ≥ 44 px; con ratón vuelve al tamaño de escritorio con la variante `fino:` (`(hover: hover) and (pointer: fine)`). Todas las medidas táctiles son iguales en 360, 390 y 430 salvo donde se dice.

### A-01 · ALTO · Propuestas — las casillas de valla (SFT-1, SFT-2) miden 18 px de alto
- Dónde: 360, 390 y 430 (renglón de «Pantalla LED Santa Fe Torre» con «Elegir vallas»)
- Medida: etiqueta `SFT-1` **51 × 18**, `SFT-2` 51 × 18; la casilla dentro, 13 × 13. Es lo que se toca para elegir qué valla se vende.
- Origen: `apps/web/app/(app)/(shell)/propuestas/page.tsx:2523` — `<label className="inline-flex items-center gap-1.5 text-[12px] …">` sin alto mínimo (el contenedor es `flex flex-wrap gap-x-4 gap-y-1`, `:2515`)
- Captura: ![](capturas/2026-12-17/propuesta-renglon-vallas-360.png)
- Arreglo sugerido: en el `label` de `:2523` añadir `min-h-[44px] fino:min-h-0`, y en la casilla `h-5 w-5 fino:h-auto fino:w-auto` (el mismo patrón que ya usa Vallas: `inline-flex items-center gap-1.5 … min-h-[44px] fino:min-h-0`).

### A-02 · ALTO · Vallas — botones ‹ › y «Editar» de la línea del cuadro elegido
- Dónde: 360, 390 y 430
- Medida: «Mover SFT-1 a la izquierda» **25 × 25**, «Mover SFT-1 a la derecha» **25 × 25**, «Editar» **50 × 22**
- Origen: `apps/web/components/vallas/PlanoVallas.tsx:454` (`flecha = 'inline-flex h-7 w-7 …'`) y `:474` (`rounded border … px-2.5 py-1 text-[12px]`)
- Captura: ![](capturas/2026-12-17/vallas-plano-sft-360.png)
- Arreglo sugerido: `:454` → `inline-flex h-[44px] w-[44px] fino:h-7 fino:w-7 …`; `:474` → añadir `inline-flex min-h-[44px] items-center fino:min-h-0`.

### A-03 · ALTO · Ficha de campaña — días Lun–Dom y «Actualizar» de «Lo que se manda a DOOHmain»
- Dónde: 360, 390 y 430
- Medida: Lun 32 × 25, Mar 33 × 25, Mié 31 × 25, Jue 31 × 25, Vie **29 × 25**, Sáb 33 × 25, Dom 37 × 25; «Actualizar» **53 × 14**
- Origen: `apps/web/components/demo/campanas/ProgramacionDoohmain.tsx:163` (`h-7 rounded border px-1.5 text-[11px]`) y `:245` (`text-[11px] font-medium text-info hover:underline`, sin alto)
- Captura: ![](capturas/2026-12-17/campana-programacion-360.png)
- Arreglo sugerido: `:163` → `h-[44px] min-w-[44px] fino:h-7 fino:min-w-0 rounded border px-1.5 …` (los siete caben en dos renglones de 360, el contenedor ya hace `flex-wrap`); `:245` → `inline-flex min-h-[44px] items-center fino:min-h-0 …`.

### A-04 · ALTO · Space Eyes ficha de equipo — «Captura Space Eyes», «Foto del cliente», «Comparar»
- Dónde: 360, 390 y 430 (pestaña «En vivo», fila «Ver también»; equipos 101 y 102)
- Medida: 142 × **28**, 113 × **28**, 85 × **28**
- Origen: `apps/web/components/demo/space-eyes/FichaEquipo.tsx:854` — componente `Secundaria`, `inline-flex h-8 items-center …`
- Captura: ![](capturas/2026-12-17/se-envivo-pi-360.png)
- Arreglo sugerido: `h-[44px] fino:h-8` en `:854`. Es el componente `Secundaria`: arreglarlo ahí corrige los tres.

### A-05 · ALTO · Space Eyes «Ajustes de imagen» — giro de la foto y casillas de noche/exposición/color
- Dónde: 360, 390 y 430 (Equipo → Ajustes de imagen → Mostrar; teléfono 101 y Raspberry 102)
- Medida: «Sin giro» 63 × **23**, «90°» 52 × 23, «180°» 59 × 23, «270°» 59 × 23; etiquetas «Bajar la luz de noche automáticamente» 307 × **18**, «Fijar la exposición a mano» 307 × 18 (Raspberry), casillas 13–14 px
- Origen: `apps/web/components/demo/space-eyes/EquipoAdmin.tsx:917` (`inline-flex items-center gap-1 rounded px-2.5 py-1 …`) y `:968` (`<label className="flex items-center gap-2 text-[12px] text-ink">`); las otras casillas de la Raspberry usan la misma forma en ese archivo
- Captura: ![](capturas/2026-12-17/se-ajustes-360.png) · ![](capturas/2026-12-17/se-ajustes-pi-430.png)
- Arreglo sugerido: `:917` → añadir `min-h-[44px] fino:min-h-0`; `:968` (y sus hermanas) → `flex min-h-[44px] items-center gap-2 fino:min-h-0 …`.

### A-06 · ALTO · Space Eyes campañas — «Dónde y cuándo salió» y el número de fotos
- Dónde: 360, 390 y 430 (cada tarjeta de campaña)
- Medida: «Dónde y cuándo salió» **115 × 14** (×4) y con fondo gris del navegador (se ve en la captura); enlace «12» de Fotos 98–121 × **18**
- Origen: `apps/web/components/demo/space-eyes/CampanasEyes.tsx:711` (`className="text-[12px] text-accent hover:underline"`, `<button>` sin `bg-*`) y `:774` (`demo-num block truncate font-medium text-accent hover:underline`)
- Captura: ![](capturas/2026-12-17/se-campanas-360.png)
- Arreglo sugerido: `:711` → `inline-flex min-h-[44px] items-center bg-transparent fino:min-h-0 text-[12px] text-accent hover:underline`; `:774` → `flex min-h-[44px] items-center fino:min-h-0 …` (quitando `block`).

### A-07 · ALTO · Propuestas — conmutador «Lista / Mapa» de los sitios
- Dónde: 360, 390 y 430
- Medida: «Lista» 56 × **23**, «Mapa» 62 × **23**
- Origen: `apps/web/app/(app)/(shell)/propuestas/page.tsx:1727` (y su gemelo justo debajo) — `inline-flex items-center gap-1 px-2 py-1 font-medium`
- Captura: ![](capturas/2026-12-17/propuesta-renglon-vallas-430.png)
- Arreglo sugerido: `min-h-[44px] fino:min-h-0` en los dos botones; el contenedor `absolute -top-1 right-0` (`:1722`) necesita entonces bajar a `static flex justify-end` en móvil (`fino:absolute fino:-top-1 fino:right-0`) para no taparse con la etiqueta.

### M-01 · MEDIO · Propuestas — la leyenda «Vallas que se venden (por spots: …)» queda atravesada por el borde
- Dónde: 360, 390 y 430 (con «por spots» el texto ocupa dos renglones en los tres anchos)
- Medida: `legend` de **33 px** de alto (2 renglones) con su `top` igual al `top` del `fieldset` (395.6 = 395.6): el borde superior de la caja pasa entre el primer y el segundo renglón
- Origen: `apps/web/app/(app)/(shell)/propuestas/page.tsx:2511-2512` — `<fieldset className="… rounded border …">` + `<legend className="px-1 text-[11px] text-muted">`; un `legend` de varios renglones se monta sobre el borde por diseño del navegador
- Captura: ![](capturas/2026-12-17/propuesta-renglon-vallas-360.png) · ![](capturas/2026-12-17/propuesta-renglon-vallas-430.png)
- Arreglo sugerido: `legend` → `float-left w-full px-0 pb-1 text-[11px] text-muted` y en el `div` de `:2515` añadir `clear-left`; o sacar el texto del `legend` a un `<p className="mb-1 text-[11px] text-muted">` y dejar un `legend` `sr-only`.

### M-02 · MEDIO · Propuestas — el nombre del sitio se corta a 430 («Pant…»)
- Dónde: 430 (a 360 y 390 los selectores bajan de renglón y el nombre sale entero)
- Medida: `span` del nombre **39 px** visibles de **157** (`scrollWidth 157 vs clientWidth 39`)
- Origen: `apps/web/app/(app)/(shell)/propuestas/page.tsx:1834` — `min-w-0 flex-1 truncate` en un `flex flex-wrap` (`:1833`): a 430 caben nombre + «Elegir vallas» + «Mensual» en el mismo renglón y el nombre cede todo el espacio
- Captura: ![](capturas/2026-12-17/propuesta-renglon-vallas-430.png)
- Arreglo sugerido: `basis-full truncate font-medium text-ink sm:basis-0 sm:min-w-0 sm:flex-1` (en celular el nombre siempre va en su renglón).

### M-03 · MEDIO · Ficha de campaña — `cambios-programados` responde 500
- Dónde: los tres anchos (no depende del ancho)
- Medida: `GET /api/campanas/468e5e81-…/cambios-programados/` → **500** `{"error":"Error interno"}`; la pantalla no muestra error (la sección se queda sin datos)
- Origen: **origen no localizado**. La ruta existe (`apps/web/app/api/campanas/[id]/cambios-programados/route.ts`) y la migración que la respalda es `db/migrations/20261207_cambios_creativo_programados.sql`; no pude consultar la base local para comprobar si está aplicada (sin `psql` en esta sesión) ni ver el log del servidor
- Captura: ![](capturas/2026-12-17/campana-programacion-360.png)
- Arreglo sugerido: mirar el log del proceso del 3423 al abrir la ficha; si es la migración, aplicarla en la base local. No es de diseño móvil, pero sale en la pantalla del alcance.

### B-01 · BAJO · Propuestas — el «$» se separa del importe
- Dónde: 360 («Total c/IVA: $» / «81,200.00» en dos renglones, 36 px de alto); renta del arrendador a 360 y 390 («$» / «40,000.00» / «mensual», 49.5 px a 390)
- Medida: `<b>` del total 72 × 36 a 360 contra 72 × 14 a 390; `span` de la renta 3 renglones a 360
- Origen: `apps/web/app/(app)/(shell)/propuestas/page.tsx:1502` (`<b className="demo-num text-ink">`, el espacio de `formatMonto` es partible) y `:2053-2055` (`flex w-full items-center gap-2 …` sin `flex-wrap`, tres columnas apretadas)
- Captura: ![](capturas/2026-12-17/propuesta-renglon-vallas-360.png)
- Arreglo sugerido: `whitespace-nowrap` en el `<b>` de `:1502` y en el `span.text-ink` de `:2055`; `flex-wrap` en el `div` de `:2053`.

### B-02 · BAJO · Vallas — la ayuda de «Pantalla en DOOHmain» (y de «Esquina») va a 11 px
- Dónde: 360, 390 y 430 (cuadro Editar / Nueva valla)
- Medida: 4–5 textos de ayuda a `11px` dentro del cuadro (`letraChica` 4 en Editar, 5 en Nueva valla)
- Origen: `apps/web/components/vallas/Vallas.tsx:397` (`mt-1 block text-[11px] text-muted`) y la ayuda de la esquina justo arriba (`:392`); el mismo patrón en las ayudas de separación y silencio del mismo cuadro
- Captura: ![](capturas/2026-12-17/vallas-editar-sft1-doohmain-360.png)
- Arreglo sugerido: `text-[12px] fino:text-[11px]` en esas ayudas.

### B-03 · BAJO · Vallas — la línea del cuadro elegido empieza renglón con «·»
- Dónde: 360 y 390 (a 430 también, en el segundo renglón)
- Medida: contenedor 277 × 100 a 360; «· 14 × 7 m» y «· 4 de 12 spots · Telcel, …» caen cada uno al principio de un renglón, con el punto delante
- Origen: `apps/web/components/vallas/PlanoVallas.tsx:458-461` — cada trozo es un hijo del `flex flex-wrap` y el separador va dentro del trozo siguiente
- Captura: ![](capturas/2026-12-17/vallas-plano-sft-360.png)
- Arreglo sugerido: juntar número y medida en un solo `span` con `whitespace-nowrap` (`SFT-1 · 14 × 7 m`) y dar al estado `basis-full sm:basis-auto` para que vaya en su propio renglón sin el «·» inicial.

## Heredados del 09/12 que siguen abiertos

No son de hoy (no se tocó su interfaz el 17/12), pero están en pantallas del alcance y **siguen igual**. Referencia: `docs/Movil/final-movil-2026-12-09-A.md`.

| Id 09/12 | Pantalla | Medida hoy (360/390/430) | Origen |
|---|---|---|---|
| A-12 | Imprenta | píldoras de prioridad 93–155 × **23**; «Descargar piezas cortadas» 158 × **14** (×39); enlaces «Campaña: …» 221–265 × 18/36 | `app/(app)/(shell)/imprenta/page.tsx:358` y `:578`; `components/vallas/PiezasImpresion.tsx:502` |
| A-11 | Network | interruptor «Compartir …» **32 × 18** en cada renglón, incluida «Pantalla LED Santa Fe Torre»; tabla con su desplazamiento (647 vs 328/358/398) | `app/(app)/(shell)/network/page.tsx:198` |
| A-01 | Dashboard | controles del mapa Acercar/Alejar/Ubicación 29 × 29; marcadores 16 × 16 (×61) | (componente de mapa, ver informe del 09/12) |
| A-15 | Dashboard | «Configurar alertas» 28 × 28; «Ver todas (29)» 75 × 14 | `app/(app)/(shell)/inicio/page.tsx:887` (`h-8 w-8`) y el enlace «Ver todas» (ver informe del 09/12) |

Capturas: ![](capturas/2026-12-17/imprenta-360.png) · ![](capturas/2026-12-17/network-sft-360.png) · ![](capturas/2026-12-17/dashboard-360.png)

Network con vallas: la página no tiene nada propio de vallas (0 apariciones de «valla» en `network/page.tsx`); «Pantalla LED Santa Fe Torre» sale como un renglón normal (Programático · Broadsign · Ocupado · Compartida). Nada que se rompa por las vallas.

## Componentes compartidos implicados

- **`Secundaria`** — `components/demo/space-eyes/FichaEquipo.tsx:854`: un cambio corrige las tres pestañas secundarias de todas las fichas de equipo (A-04).
- **`flecha`** — `components/vallas/PlanoVallas.tsx:454`: las flechas de mover de todos los cuadros de todos los sitios (A-02).
- **`ListaVallasVenta`** — `app/(app)/(shell)/propuestas/page.tsx:2511-2523`: leyenda y casillas de todo sitio con vallas en la propuesta, impreso o digital (A-01, M-01).
- **Patrón de ayuda `text-[11px]` en `Vallas.tsx`**: todas las ayudas del cuadro de valla (B-02).

## No verificado

- **«En vivo»: tocar la pantalla para medir la luz, mover el sol y «Fijar encuadre».** La barra que los contiene solo se pinta con video en marcha: `components/demo/space-eyes/VistaEnVivo.tsx:922` (`{vivo ? (`). Con el Space Eye falso, la Raspberry (equipo 102, `pi-agent/1.4.2`) responde «No se pudo iniciar la transmisión · Space Eye no entregó la dirección de la transmisión», y el teléfono 101 dice que transmite punto a punto. Lo que sí se midió de «En vivo»: «Foto» 73 × 44, «Iniciar» 82 × 44, «Reintentar» 83 × 44, sin desborde. **Lo que se ve en el código, sin medir:** los botones de esa barra usan `ctlBoton = 'shrink-0 inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] …'` (`VistaEnVivo.tsx:758`) sin alto mínimo, el mismo tamaño que dio 22–25 px en los otros botones de esta forma; conviene medirlos con un equipo que transmita.
- Horizontal 844 de Propuestas, Imprenta y Space Eyes: no recorrido (solo ficha de campaña, plano de Vallas y Network, que son las de tabla/plano: desborde 0 en las tres).
- No se abrió el teclado del celular sobre los campos de los cuadros (la emulación de Chrome no lo simula); los cuadros usan `max-h-[90dvh]` y el pie con Cancelar/Guardar quedó siempre dentro de la ventana (bottom 693/791/885 de 740/844/932).
