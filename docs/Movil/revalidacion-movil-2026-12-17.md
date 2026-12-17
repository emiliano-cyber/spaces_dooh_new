# Revalidación móvil — 2026-12-17

- URL validada: `http://localhost:3423/spaces-dooh/`
- BUILD_ID servido: `SetAuOVhNlnElCKjcHjNR`. Coincide con el disco: **sí**. `apps/web/.next/BUILD_ID` es de las 11:49:10, y esa misma cadena viene en el HTML servido; la anterior, `Ek7U9NuZZ6BRlW9_rzFcD`, ya no aparece.
  - Al empezar se sirvía `Ek7U9NuZZ6BRlW9_rzFcD`. A media revalidación el coordinador avisó que hubo una reconstrucción accidental (sin cambios de código). Por eso **se repitió con el build nuevo todo lo que ya se había medido**: el plano de Vallas, el cuadro Editar y Propuestas. Todas las cifras de este informe son del build `SetAuOVhNlnElCKjcHjNR`.
- Rama y commit: `fix/movil-17-12` @ `a4375f21`, en el worktree `network-vallas`.
- Anchos: 360 × 740 · 390 × 844 · 430 × 932, con emulación táctil y DPR 3. Más una pasada de escritorio a 1280 × 800 sin táctil, donde `matchMedia('(hover: hover) and (pointer: fine)')` da `true`.
- Cuenta: Revisor local, en un contexto aislado del navegador.
- No se guardó, borró ni envió nada:
  - Los cuadros «Nueva propuesta» y «Editar SFT-1» se cerraron con **Cancelar**.
  - Los avisos emergentes se cerraron con su «Cerrar aviso» porque tapaban las pestañas.
  - Ni el servidor se reinició ni se reconstruyó.
- Desborde horizontal de página: **0 en todas las pantallas y anchos recorridos**.
- Consola: sin errores.

## Resultado

**Hallazgos del informe del 17/12:**
- 13 en total.
- **CERRADOS: 10.** A-01, A-02, A-03, A-04, A-06, A-07, M-01, M-02, M-03 y B-03.
- **SIGUEN a medias: 3.** A-05, B-01 y B-02. Lo nombrado en cada uno quedó bien, pero las piezas hermanas del mismo componente siguen igual.

**Pendientes del 09/12:**
- **A-12 (Imprenta) sigue a medias.** Píldoras, enlace de campaña y «Descargar piezas cortadas» ya miden 44. Los botones «Arte …» siguen en 16 px.
- **A-11 (Network) sigue.** El área táctil efectiva pasó de 32 × 18 a **39 × 39**, que todavía no llega a 44.

**Hallazgos nuevos: 3 altos, 1 medio y 2 bajos.**
- Ninguno lo provoca el arreglo.
- Cuatro ya existían y el informe anterior **no los recogió**: N-01, N-02, N-03 y N-04.
  - N-04 (los deslizadores) sale en la pantalla de Ajustes que ya se había recorrido, así que ese se me pasó.
  - N-01 y N-03 vienen de elementos que no midió el recorrido anterior.
  - N-02 depende del aviso de almacenamiento.
- Dos quedaron a la vista por el arreglo, sin que el arreglo los cause:
  - N-05: el gris del navegador ahora se ve porque el botón creció.
  - N-06: el botón se parte porque el total ya no se divide.

**Veredicto: todavía no está limpio.**

## Hallazgos del informe del 17/12

| Id | Estado | Medida nueva (360 / 390 / 430) | Antes |
|---|---|---|---|
| A-01 · casillas de valla en Propuestas | **CERRADO** | etiquetas `SFT-1` y `SFT-2` **51 × 44** en los tres anchos (la casilla sigue de 13 px, pero la etiqueta entera responde al toque) | 51 × 18 |
| A-02 · ‹ › y «Editar» del plano de Vallas | **CERRADO** | ‹ **44 × 44**, › **44 × 44**, «Editar» **54 × 44** en los tres anchos; las 58 vallas del plano dan botones de 44 en los tres | 25 × 25 y 50 × 22 |
| A-03 · días y «Actualizar» de la programación de DOOHmain | **CERRADO** | Lun a Dom **44 × 44** los siete; «Actualizar» **53 × 44**, igual en los tres anchos. Caben en dos renglones (5 + 2) a 360. Detalle visual en N-05 | 29–37 × 25 y 53 × 14 |
| A-04 · `Secundaria` de la ficha de equipo | **CERRADO** | «Captura Space Eyes» 142 × **44**, «Foto del cliente» 113 × **44**, «Comparar» 85 × **44** a 360, 390 y 430 (equipo 102) | × 28 |
| A-05 · Ajustes de imagen | **SIGUE (parcial)** | Cerrado: «Sin giro» 63 × 44, «90°» 52 × 44, «180°» y «270°» 59 × 44, «Bajar la luz de noche automáticamente» 307/337/377 × 44. **Sigue:** «Fijar la exposición a mano» **307 × 18** (360), 337 × 18 (390), 377 × 18 (430); «Ajustar el color a mano…» **307 × 36** (360 y 390, dos renglones) y 377 × 18 (430). Casillas de 13–14 px | 23 y 18 |
| A-06 · campañas de Space Eyes | **CERRADO** | «Dónde y cuándo salió» **115 × 44** ×4, fondo `rgba(0,0,0,0)` (ya sin el gris); enlace de Fotos 98 / 108 / 121 × **44** | 115 × 14 con gris; × 18 |
| A-07 · conmutador Lista / Mapa | **CERRADO** | «Lista» **63 × 44**, «Mapa» **69 × 44** en los tres anchos | 56–62 × 23 |
| M-01 · leyenda atravesada por el borde | **CERRADO** | `legend` con `float: left`; su `top` cae 7.8 px por debajo del `top` del `fieldset` (1559.8 contra 1552.0 a 360) y queda **dentro de la caja** en los tres anchos (284 / 315 / 355 × 33). En la captura el borde ya no la cruza | top de legend = top de fieldset |
| M-02 · nombre del sitio cortado a 430 | **CERRADO** | `scrollWidth = clientWidth`: 300/300 (360), 330/330 (390), **370/370 (430)**. Entero y en su propio renglón | 39 de 157 px |
| M-03 · `cambios-programados` en 500 | **CERRADO** | `GET /api/campanas/468e5e81-d424-4a4d-b69d-86d04f36c41c/cambios-programados/` → **200** `[]`. Sin errores en la consola | 500 |
| B-01 · «$» separado del importe | **SIGUE (parcial)** | Cerrado: «Total c/IVA» `$ 81,200.00` de **72 × 14** (un renglón) en los tres anchos; renta `$ 40,000.00 mensual` de **110 × 17** (un renglón). **Sigue:** en la misma caja de renta, «ya pactada en el contrato del predio · costo $ / 40,000.00/mes» parte entre «$» y la cifra a 360 (se ve en la captura). A 390 y 430 cabe en un renglón (316 × 17) | ver abajo |
| B-02 · ayudas del cuadro de valla a 11 px | **SIGUE (parcial)** | Cerrado: «Pantalla en DOOHmain» y «Esquina» a **12 px**. **Siguen a 11 px** (medido en Editar SFT-1 a 360 y 430): «El marco o poste hasta la siguiente valla…» (`letraChica` = 2 en el cuadro) y «Un espacio de la pared sin valla…» | 4–5 textos de 11 px |
| B-03 · renglón que empieza con «·» | **CERRADO** | Las 58 vallas del plano, cada una abierta en 360, 390 y 430: **ningún renglón empieza con «·» ni con «(»**. SFT-1 a 360: «SFT-1 · 14 × 7 m · 4 de 12 spots · Telcel,» / «Cadena, Marca Uno, Marca Dos» | «· 14 × 7 m» al inicio |

Capturas:
- ![](capturas/2026-12-17/reval-vallas-plano-sft-360.png)
- ![](capturas/2026-12-17/reval-propuesta-renglon-vallas-360.png)
- ![](capturas/2026-12-17/reval-propuesta-renglon-vallas-430.png)
- ![](capturas/2026-12-17/reval-propuesta-lista-mapa-360.png)
- ![](capturas/2026-12-17/reval-campana-programacion-360.png)
- ![](capturas/2026-12-17/reval-se-envivo-pi-360.png)
- ![](capturas/2026-12-17/reval-se-ajustes-pi-390.png)
- ![](capturas/2026-12-17/reval-se-campanas-360.png)
- ![](capturas/2026-12-17/reval-vallas-editar-sft1-360.png)

### Lo que queda de A-05 · ALTO · Ajustes de imagen, casillas de la Raspberry
- Dónde: 360, 390 y 430 (equipo 102, Equipo → Ajustes de imagen → Mostrar).
- Medida: «Fijar la exposición a mano» **× 18**; «Ajustar el color a mano» × 36 (360/390) y × 18 (430).
- Origen: `apps/web/components/demo/space-eyes/EquipoAdmin.tsx:1057` y `:1100`, con `mb-2 flex items-center gap-2 text-[12px] text-ink`. Son las hermanas de `:968`, que ya se corrigió.
- Arreglo sugerido: el mismo de `:968`, es decir `mb-2 flex min-h-[44px] items-center gap-2 fino:min-h-0 text-[12px] text-ink` en `:1057` y en `:1100`.

### Lo que queda de B-01 · BAJO · Propuestas, «costo $» se parte en la caja de renta
- Dónde: 360. A 390 y 430 cabe.
- Medida: el `span.ml-auto` de la caja de renta se parte en dos renglones como «…costo $» / «40,000.00/mes».
- Origen: `apps/web/app/(app)/(shell)/propuestas/page.tsx:2062-2067`. `formatMonto(mes, idioma)` se mete en una cadena de `t()`, `propuestas.alta.renta.pactada` (`lib/i18n/textos/propuestas.ts:255`), y el espacio entre «$» y la cifra es partible.
  - Del mismo tipo, aunque **no se midió** porque el volumen salió en 0: el `<b>` del descuento por volumen en `:1496`, `demo-num text-ink`, no lleva `whitespace-nowrap`.
- Arreglo sugerido: hay dos caminos.
  - Pasar `costo` con `interpolarNodos` como `<span className="whitespace-nowrap">{formatMonto(mes, idioma)}</span>`.
  - O que `formatMonto` use un espacio duro (` `) entre el signo y la cifra, lo que arregla todas las pantallas de una vez.
  - Y en `:1496`, añadir `whitespace-nowrap` al `<b>`.

### Lo que queda de B-02 · BAJO · Vallas, dos ayudas del cuadro siguen a 11 px
- Dónde: 360, 390 y 430 (Editar / Nueva valla).
- Medida:
  - «El marco o poste…» está a 11 px, en `:402`.
  - «Un espacio de la pared sin valla…» está a 11 px, en `:408`.
  - Según el código hay una tercera, la ayuda de tarifa en `:416` (`text-[11px]`), que solo sale con un sitio impreso. No se abrió esta vez.
- Origen: `apps/web/components/vallas/Vallas.tsx:402`, `:408` y `:416`.
- Arreglo sugerido: `text-[12px]` en las tres, como ya se hizo en `:392` y `:397`.

## Pendientes del 09/12

| Id | Estado | Medida nueva | Antes |
|---|---|---|---|
| A-12 · Imprenta | **SIGUE (parcial)** | Cerrado: las 6 píldoras de prioridad miden 97–158 × **44**; los enlaces «Campaña: …» **× 44** todos (221 × 44, 265 × 44…); «Descargar piezas cortadas» **158 × 44** ×39, en los tres anchos. **Sigue:** los botones «Arte …» (nombre del creativo en «Qué se imprime, valla por valla») miden **× 16** ×39 en los tres anchos (p. ej. «Arte Café Alba» 86 × 16, «Cumbres Residencial · arte 2027» 195 × 16), con el gris del navegador (`rgb(240,240,240)`) | píldoras × 23, campaña × 18/36, descargar × 14, «Arte X» × 16 |
| A-11 · Network, interruptor «Compartir» | **SIGUE** | Se ve de **32 × 18** (a la raíz de 14 px, `h-5 w-9` = 17.5 × 31.5). El `::after` existe (`display:block; position:absolute; top:-10.5px; left:-3.5px`). **Área táctil efectiva medida con `elementFromPoint` píxel a píxel: 40 × 39** a 360 y **39 × 39** a 430, en los 61 renglones, incluida «Pantalla LED Santa Fe Torre». El renglón mide 76 px de alto, así que las áreas no se pisan entre sí. Pasa de ALTO a **BAJO**, porque está entre 32 y 44 | 32 × 18 |

Capturas:
- ![](capturas/2026-12-17/reval-imprenta-piezas-360.png)
- ![](capturas/2026-12-17/reval-network-sft-360.png)

### A-12 · ALTO · Imprenta, botones «Arte …» de 16 px
- Origen: `apps/web/components/vallas/PiezasImpresion.tsx:103`, con `<button type="button" className="text-info hover:underline">`. Sin alto mínimo y sin `bg-*`, así que toma el gris del navegador. El informe del 09/12 ya lo citaba como «Arte X 16 px».
- Arreglo sugerido: `inline-flex min-h-[44px] items-center bg-transparent text-left text-info hover:underline fino:min-h-0`.

### A-11 · BAJO · Network, el `::after` se queda en 39 px
- Origen: `apps/web/app/(app)/(shell)/network/page.tsx:199`.
  - `after:-inset-x-1 after:-inset-y-3` se mide en rem, y la raíz de esta aplicación es de **14 px** (`getComputedStyle(html).fontSize = 14px`). Eso da −3.5 y −10.5 px.
  - Resultado: 17.5 + 21 = 38.5 de alto y 31.5 + 7 = 38.5 de ancho.
- Arreglo sugerido: en píxeles, `after:-inset-x-[7px] after:-inset-y-[14px]`. Así queda en 45.5 × 45.5 y no depende de la raíz.
  - El mismo interruptor está en `components/demo/propuestas/ImprentaVisibleCliente.tsx:87` (A-11 del 09/12). No era del alcance de hoy y no se midió.

## Lo que se pidió comprobar de los arreglos

| Comprobación | Resultado |
|---|---|
| Lista / Mapa en su propio renglón no tapa la lista | **Bien.** A 360 el conmutador es `position: static` y ocupa 992–1038 px. La etiqueta «Sitios (0)» va de 971 a 989 y la lista empieza en 1045. Ningún elemento de la página cruza su caja (barrido de todos los elementos hoja: 0 cruces). Ver `reval-propuesta-lista-mapa-360.png` |
| Ningún renglón del cuadro elegido empieza con «·» | **Bien.** Barrido de las **58 vallas** del plano, cada una seleccionada, en 360, 390 y 430: 0 renglones que empiecen con «·» o «(». Los botones ‹ › Editar miden 44 de alto en las 58 |
| Controles de la Vista en vivo | **No verificado con video.** Con el Space Eye falso, la Raspberry 102 responde «No se pudo iniciar la transmisión · Space Eye no entregó la dirección de la transmisión» y la barra de controles no se pinta (`VistaEnVivo.tsx:922`, `{vivo ? (`). Lo que se ve sin video mide «Foto» 73 × 44, «Iniciar» 82 × 44 y «Reintentar» 83 × 44. En el código, `ctlBoton` (`VistaEnVivo.tsx:758`) ya lleva `min-h-[44px] … fino:min-h-0`, pero **no se pudo medir en pantalla** |
| Escritorio 1280 con ratón, compacto como antes | **Bien.** Vallas: ‹ › **25 × 25**, «Editar» **50 × 22**, renglón de 32 px, como antes del arreglo. Imprenta: píldoras **× 23**, «Campaña: …» **× 18/36**, «Descargar piezas cortadas» **× 14**, como antes. Propuestas: Lista / Mapa **56 × 23 y 62 × 23**, `position: absolute` a la altura de la etiqueta, casillas de valla **51 × 18**, leyenda de un renglón (708 × 17) y nombre del sitio en el mismo renglón que los selectores. Ver `reval-escritorio-*.png` |

Observación de escritorio, que no es de móvil ni la causa el arreglo: a 1280 el nombre del sitio se corta a «Pantalla LED Sant…» (112 de 157 px). Pasaba igual antes del arreglo, con `min-w-0 flex-1 truncate`. Ver `reval-escritorio-propuesta-1280.png`.

## Hallazgos nuevos

Ordenados por gravedad. Dentro de cada gravedad, primero los de componente compartido.

### N-01 · ALTO · Space Eyes (todas las pantallas) — «Ver almacenamiento» del aviso de almacenamiento mide 20 px
- Dónde: 360, 390 y 430. Visto en Campañas y en la ficha del equipo 102. El aviso lo pinta el layout de Space Eyes, así que sale en todas sus pantallas.
- Medida: enlace **128 × 20** en los tres anchos.
- Origen: `apps/web/components/demo/space-eyes/AvisoEspacio.tsx:68`, con `<Link … className="font-semibold underline underline-offset-2">`. Es **compartido**: se monta desde `app/(app)/(shell)/space-eyes/layout.tsx`.
- Captura: ![](capturas/2026-12-17/reval-se-campanas-360.png)
- Arreglo sugerido: `inline-flex min-h-[44px] items-center font-semibold underline underline-offset-2 fino:min-h-0`.
- Ajeno al móvil, pero visible en la captura: el aviso sale con «va en 0 %», que no parece motivo de aviso. No lo evalúo.

### N-02 · ALTO · Propuestas, Nueva propuesta — renglones de la lista de sitios de 29 px
- Dónde: 360, 390 y 430.
- Medida: cada `label` de sitio mide **304 × 29** a 360. La casilla dentro mide 14 × 14. Es la acción principal del cuadro: elegir sitios.
- Origen: `apps/web/app/(app)/(shell)/propuestas/page.tsx:1754`, con `flex cursor-pointer items-center justify-between gap-2 border-b border-border px-3 py-1.5 text-[12px] …`, sin alto mínimo.
- Captura: ![](capturas/2026-12-17/reval-propuesta-lista-mapa-360.png)
- Arreglo sugerido: añadir `min-h-[44px] fino:min-h-0` al `label` de `:1754`. La caja `max-h-48` de la lista mostrará menos renglones en celular. Si se quiere conservar cuántos se ven, también `max-h-72 fino:max-h-48` en el contenedor.

### N-03 · ALTO · Space Eyes, ficha de equipo — enlace del sitio en la cabecera mide 20 px
- Dónde: 360, 390 y 430 (equipo 102). Está en todas las pestañas porque va en la cabecera.
- Medida: «Pantalla LED Santa Fe Torre» **186 × 20**.
- Origen: `apps/web/components/demo/space-eyes/FichaEquipo.tsx:343`, con `<Link href={`/comercial?sitio=…`} className="inline-flex items-center gap-1.5 hover:text-ink">`. Su gemelo de `:760` sí lleva `min-h-[44px] … fino:min-h-0`.
- Captura: ![](capturas/2026-12-17/reval-se-envivo-pi-360.png)
- Arreglo sugerido: `inline-flex min-h-[44px] items-center gap-1.5 hover:text-ink fino:min-h-0`.

### N-04 · MEDIO · Space Eyes, Ajustes de imagen — deslizadores de 16 px de alto
- Dónde: 360, 390 y 430 (equipo 102). Son 8 deslizadores: Centro horizontal y vertical, Exposición, Contraste, Saturación, Nitidez, Cuadros a promediar y el de la luz de noche.
- Medida: `input[type=range]` de **307 / 337 / 377 × 16**. Se usan arrastrando a lo largo, pero hay que acertar a una franja de 16 px.
- Origen: `apps/web/components/demo/space-eyes/EquipoAdmin.tsx:884` (`w-full accent-[var(--accent)]`, componente de deslizador compartido de ese cuadro) y `:1014` (`w-full`).
- Captura: ![](capturas/2026-12-17/reval-se-ajustes-pi-390.png)
- Arreglo sugerido: `h-[44px] w-full fino:h-auto accent-[var(--accent)]` en `:884` y `h-[44px] w-full fino:h-auto` en `:1014`. La pista sigue igual de fina, solo crece la zona que recibe el dedo.

### N-05 · BAJO · Ficha de campaña — «Actualizar» de «Lo que se manda a DOOHmain» con el gris del navegador
- Dónde: 360, 390 y 430.
- Medida: `background-color: rgb(240, 240, 240)` en un botón de **53 × 44**. Antes medía 14 px de alto y el gris casi no se veía. Ahora es un bloque gris al lado del título.
- Origen: `apps/web/components/demo/campanas/ProgramacionDoohmain.tsx:245`, con `min-h-[44px] text-[11px] font-medium text-info hover:underline fino:min-h-0`, sin `bg-*`. La aplicación no usa preflight.
- Captura: ![](capturas/2026-12-17/reval-campana-programacion-360.png)
- Arreglo sugerido: añadir `bg-transparent`, el mismo arreglo que ya se aplicó en `CampanasEyes.tsx:711`.

### N-06 · BAJO · Propuestas, Nueva propuesta — «Crear propuesta» se parte en dos renglones a 360
- Dónde: 360. A 390 y 430 cabe en uno.
- Medida: el botón mide 112 × 44 con el texto en dos renglones, «Crear» / «propuesta».
  - Es consecuencia del arreglo de B-01: el total `$ 81,200.00` ya no se parte y ocupa su ancho.
  - El pie es un `flex items-center justify-between` sin `flex-wrap`, así que el botón cede.
  - Con total `$ 0.00` cabe en uno.
- Origen: `apps/web/app/(app)/(shell)/propuestas/page.tsx:1483` (pie, `flex items-center justify-between`) y `:1508` (`<Button variant="success" size="sm">`).
- Captura: ![](capturas/2026-12-17/reval-propuesta-renglon-vallas-360.png)
- Arreglo sugerido: `flex flex-wrap items-center justify-between gap-2` en `:1483` y `whitespace-nowrap` en los dos botones. Con eso, en celular el total va arriba y los botones debajo.

### N-07 · ALTO · Imprenta — «Quitar» de la fecha especial mide 36 × 16
- Dónde: 360. Solo hay una orden con fecha especial puesta en los datos locales.
- Medida: **36 × 16**, con el gris del navegador.
- Origen: `apps/web/app/(app)/(shell)/imprenta/page.tsx:767-774`, con `className="font-medium text-info hover:underline disabled:opacity-50"`.
- Captura: no aislada. Está en la tarjeta de la orden con fecha especial de `/imprenta`.
- Arreglo sugerido: `inline-flex min-h-[44px] min-w-[44px] items-center bg-transparent font-medium text-info hover:underline disabled:opacity-50 fino:min-h-0 fino:min-w-0`.

(Numeración de gravedad: ALTOS N-01, N-02, N-03 y N-07; MEDIO N-04; BAJOS N-05 y N-06.)

## Componentes compartidos implicados

- **`AvisoEspacio`** (`components/demo/space-eyes/AvisoEspacio.tsx:68`): un cambio arregla el enlace en todas las pantallas de Space Eyes (N-01).
- **`formatMonto`**: si se le pone un espacio duro entre el signo y la cifra, ningún importe vuelve a partirse en ninguna pantalla. Hoy B-01 se va arreglando caso por caso.
- **Deslizador de `AjustesImagen`** (`EquipoAdmin.tsx:884`): un cambio cubre 7 de los 8 deslizadores (N-04).
- **`PiezasImpresion`** (`components/vallas/PiezasImpresion.tsx:103`): los 39 botones «Arte …» de Imprenta (A-12).

## No verificado

- **Vista en vivo con video:** tocar la pantalla para medir la luz, mover el sol, «Fijar encuadre» y los `ctlBoton`. El Space Eye falso no entrega la dirección de la transmisión, así que la barra no se pinta. Solo se revisó el código (`VistaEnVivo.tsx:758` ya lleva `min-h-[44px]`).
- **Equipo 101 (teléfono):** esta vez no se reabrió. Los giros y «Bajar la luz de noche» son el mismo componente que se midió en el 102.
- **B-02, la ayuda de tarifa (`Vallas.tsx:416`):** sale solo con un sitio impreso en «Nueva valla», y esta vez no se abrió. El estado se dedujo del código: `text-[11px]`.
- **B-01, el `<b>` del descuento por volumen (`propuestas/page.tsx:1496`):** no se pudo ver, porque la propuesta de prueba no tenía volumen.
- **Horizontal 844:** no se repitió. El informe anterior ya daba desborde 0 y el arreglo no toca contenedores de ancho.
- **Network a 390:** el interruptor se midió a 360 y a 430. Su tamaño va en rem y la raíz es fija, así que a 390 da lo mismo.
- **Dashboard A-01 y A-15:** fuera del alcance a propósito, porque el diseño está congelado.
