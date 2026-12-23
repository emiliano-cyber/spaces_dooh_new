# Validación móvil final (tercera vuelta) — 2026-12-17

## Datos de la vuelta

- **URL validada:** `http://localhost:3423/spaces-dooh/`.
- **BUILD_ID servido:** `FQQ915_pqK2JytXHr7_1B`. Coincide con `apps/web/.next/BUILD_ID`. Esa cadena aparece en el HTML servido y la anterior, `SetAuOVhNlnElCKjcHjNR`, ya no.
- **Rama y commit:** `fix/movil-17-12` @ `3dac891a` (worktree `network-vallas`).
- **Anchos:**
  - 360 × 740, 390 × 844 y 430 × 932, con emulación táctil y DPR 3.
  - Más una pasada a 1280 × 800 sin táctil. Ahí `matchMedia('(hover: hover) and (pointer: fine)')` da `true`.
- **Cuenta:** Revisor local, en un contexto aislado del navegador.
- **Lo que no se tocó:**
  - No se guardó, borró ni envió nada.
  - «Nueva propuesta», «Editar SFT-1» y «Nueva valla» se cerraron con **Cancelar**.
  - Los avisos emergentes se cerraron con «Cerrar aviso» porque tapaban las pestañas de la ficha.
  - El servidor no se reinició ni se reconstruyó.
- **Desborde horizontal de página:** 0 en todas las pantallas y anchos.
- **Consola:** sin errores.

## Veredicto

**Quedan dos pendientes de esta lista y aparece uno nuevo.** Todo lo demás está cerrado.

| | CERRADO | SIGUE |
|---|---|---|
| Pendientes de la revalidación (A-05, B-01, B-02) | A-05, B-01 (lo pedido: la renta ya no se parte) | B-02 (queda una ayuda de 11 px) |
| Pendientes del 09/12 (A-12, A-11) | A-12 y A-11 | — |
| Nuevos de la revalidación (N-01…N-07) | N-01 a N-06 | N-07 (alto bien, ancho 36: pasa a BAJO) |
| **Nuevo en esta vuelta** | — | **F-01 · MEDIO**: lo causó el arreglo de B-01 |

## Hallazgos, uno por uno

| Id | Estado | Medida (360 / 390 / 430) |
|---|---|---|
| A-05 · Ajustes de imagen, casillas de la Raspberry | **CERRADO** | «Bajar la luz de noche», «Fijar la exposición a mano» y «Ajustar el color a mano» miden **307 / 337 / 377 × 44**. Los giros miden 52–63 × 44. Equipo 102 |
| B-01 · «costo $» se partía en la renta pactada | **CERRADO** en lo pedido: «costo $ 40,000.00/mes» ya no se parte (17 px, un renglón). **Pero causa F-01 a 360**, ver abajo. El `<b>` del volumen (`propuestas/page.tsx:1496`) y `formatMonto` quedaron fuera a propósito, por decisión tuya | |
| B-02 · ayudas del cuadro de valla a 11 px | **SIGUE (parcial)** | Ya están a **12 px**: «Esquina», «Pantalla en DOOHmain», «El marco o poste…», «Un espacio de la pared sin valla…» y «Para venderla suelta…» (la ayuda de tarifa, medida esta vez con «Valla Satelite»). En Editar SFT-1, `letraChica` = **0**. **Sigue** en «Nueva valla» el texto «Sugerido: V-004», a **11 px** (315 × 17 a 360) |
| A-12 (09/12) · Imprenta, botones «Arte …» | **CERRADO** | Los **39** botones miden **× 44** en los tres anchos (por ejemplo «Arte Café Alba» 86 × 44), con fondo `rgba(0,0,0,0)`, ya sin el gris. Píldoras, «Campaña: …» y «Descargar piezas cortadas» siguen en 44 |
| A-11 (09/12) · Network, interruptor «Compartir» | **CERRADO** | Se ve de 32 × 18. El **área de toque efectiva**, medida con `elementFromPoint` píxel a píxel, da **46 × 46** a 360 y 390 y **46 × 47** a 430. Comprobado en el primero, el segundo, «Pantalla LED Santa Fe Torre» y el último de los 61 renglones. Los centros están a 78 px entre sí, así que las áreas no se pisan |
| N-01 · «Ver almacenamiento» | **CERRADO** | **128 × 44** en los tres anchos (Space Eyes › Campañas y ficha del 102) |
| N-02 · renglones de la lista de sitios | **CERRADO** | Los 61 renglones miden **× 44** en los tres anchos |
| N-03 · enlace del sitio en la cabecera de la ficha | **CERRADO** | «Pantalla LED Santa Fe Torre» **186 × 44** en los tres anchos |
| N-04 · deslizadores de Ajustes de imagen | **CERRADO** | Los 7 deslizadores visibles miden **307 / 337 / 377 × 44**. El de la luz de noche (`EquipoAdmin.tsx:1014`) solo sale con la casilla marcada y no se marcó: en el código ya lleva `h-[44px] … fino:h-auto` |
| N-05 · gris de «Actualizar» en la ficha de campaña | **CERRADO** | Fondo `rgba(0,0,0,0)`, botón 53 × 44. Los días miden 44 y `cambios-programados` responde 200 |
| N-06 · pie de Nueva propuesta | **CERRADO** | Con el total `$ 81,200.00`: **a 360** el pie se parte en dos renglones (69 px). Arriba va «Total c/IVA: $ 81,200.00» (140 × 18) y abajo «Cancelar» 75 × 44 y «Crear propuesta» **117 × 44, un solo renglón**. **A 390 y 430** todo cabe en un renglón de 44 px. El total no se parte en ningún ancho |
| N-07 · «Quitar» de la fecha especial en Imprenta | **SIGUE (BAJO)** | **36 × 44** en los tres anchos, con fondo `rgba(0,0,0,0)`. El alto quedó bien, pero el ancho sigue en 36, entre 32 y 44 |

Capturas:
- ![](capturas/2026-12-17/final-propuesta-renta-360.png)
- ![](capturas/2026-12-17/final-vallas-nueva-360.png)
- ![](capturas/2026-12-17/final-network-360.png)
- ![](capturas/2026-12-17/final-imprenta-arte-360.png)
- ![](capturas/2026-12-17/final-imprenta-quitar-360.png)
- ![](capturas/2026-12-17/final-campana-programacion-390.png)
- ![](capturas/2026-12-17/final-se-campanas-360.png)
- ![](capturas/2026-12-17/final-se-ajustes-pi-360.png)

## Lo que sigue abierto

### F-01 · MEDIO · Propuestas, Nueva propuesta — la renta pactada se sale de su caja a 360 (nuevo, lo causa el arreglo de B-01)
- **Dónde:** 360. A 390 cabe justo y a 430 sobra.
  - A 390: el texto termina en 348 y la caja en 356, con 8 px de relleno.
  - A 430: la caja mide 370.
- **Medida a 360:**
  - El `span` «ya pactada en el contrato del predio · costo $ 40,000.00/mes» mide **316 px**.
  - Ese `span` llega hasta **x = 348**, pero la caja gris acaba en 325 y la tarjeta del sitio en 333.
  - La caja da `scrollWidth 323 vs clientWidth 300`: **se desborda 23 px**.
  - En la captura el texto atraviesa el borde derecho de la caja gris y el de la tarjeta.
  - No llega a desbordar la página (`scrollWidth − ancho = 0`) porque el cuadro tiene relleno.
  - En inglés o portugués la frase es más larga, así que es de esperar que se salga también a 390. No se midió.
- **Origen:** `apps/web/app/(app)/(shell)/propuestas/page.tsx:2062`, `<span className="ml-auto whitespace-nowrap">`.
  - `whitespace-nowrap` se aplicó a **toda la frase** y no solo al importe.
- **Captura:** ![](capturas/2026-12-17/final-propuesta-renta-360.png)
- **Arreglo sugerido:** quitar `whitespace-nowrap` del `span` de `:2062` y proteger solo la cifra. `interpolarNodos` ya se usa en ese mismo archivo, en `:1501`:

  ```tsx
  <span className="ml-auto">
    {interpolarNodos(t('propuestas.alta.renta.pactada'), {
      predio: cv.predioId ? t('propuestas.alta.renta.pactada.predio') : '',
      costo: <span className="whitespace-nowrap">{formatMonto(mes, idioma)}</span>,
    })}
  </span>
  ```

  Así la frase se parte en los espacios normales, pero «$ 40,000.00/mes» queda junto. No toca `formatMonto`.

### B-02 · BAJO · Vallas, «Nueva valla» — «Sugerido: V-004» a 11 px
- **Dónde:** 360, 390 y 430. Solo sale en «Nueva valla», no en «Editar».
- **Medida:** `p` de 315 × 17 a 360, con `font-size: 11px`. Es el único texto del cuadro por debajo de 12 px.
- **Origen:** `apps/web/components/vallas/Vallas.tsx:382`, `<p className="text-[11px] text-muted">{t('vallas.campo.numero.sugerido', …)}</p>`.
  - Ya estaba en el «5» de `letraChica` del primer informe, pero no lo nombré y por eso no se corrigió.
- **Captura:** ![](capturas/2026-12-17/final-vallas-nueva-360.png)
- **Arreglo sugerido:** `text-[12px]` en `:382`.

### N-07 · BAJO · Imprenta — «Quitar» de la fecha especial mide 36 de ancho
- **Dónde:** 360, 390 y 430.
- **Medida:** **36 × 44**.
- **Origen:** `apps/web/app/(app)/(shell)/imprenta/page.tsx:771`, `min-h-[44px] bg-transparent font-medium text-info … fino:min-h-0`. Le falta el ancho mínimo.
- **Captura:** ![](capturas/2026-12-17/final-imprenta-quitar-360.png)
- **Arreglo sugerido:** añadir `inline-flex min-w-[44px] items-center justify-center fino:min-w-0`.

## Escritorio, 1280 con ratón

Las tres pantallas siguen compactas como antes, y en ninguna hay desborde.

| Pantalla | Medida |
|---|---|
| Propuestas › Nueva propuesta | Lista / Mapa **56 × 23 y 62 × 23**, en `position: absolute` a la altura de la etiqueta. Renglones de sitio **× 29**. Casillas de valla **51 × 18**. Caja de renta de un renglón, 724 × 27, sin desborde. El pie va en un renglón de **28 px**, con «Cancelar» 75 × 28 y «Crear propuesta» 117 × 28 |
| Imprenta | Píldoras **× 23**. «Campaña: …» **× 18/36**. «Descargar piezas cortadas» **× 14**. «Arte …» **× 16**. «Quitar» **36 × 16** |
| Space Eyes › ficha 102 › Equipo › Ajustes de imagen | Casillas de noche, exposición y color **487 × 18**. Deslizadores **× 16**. Giros **52–63 × 23**. Enlace de la cabecera **186 × 20**. «Ver almacenamiento» **128 × 20** |

Capturas:
- ![](capturas/2026-12-17/final-escritorio-propuesta-1280.png)
- ![](capturas/2026-12-17/final-escritorio-imprenta-1280.png)
- ![](capturas/2026-12-17/final-escritorio-se-ajustes-1280.png)

## Fuera de esta vuelta y no verificado

- **`formatMonto` y el `<b>` del descuento por volumen** (`propuestas/page.tsx:1496`): fuera a propósito, porque `formatMonto` también arma los papeles con dinero.
- **El deslizador de la luz de noche** (`EquipoAdmin.tsx:1014`): no se pintó, porque haría falta marcar la casilla y no cambié el formulario. Solo lo revisé en el código.
- **Vista en vivo con video:** el Space Eye falso no entrega la transmisión.
- **Equipo 101, horizontal a 844 y Dashboard (A-01, A-15):** no se recorrieron. El Dashboard queda fuera por estar congelado.

---

## Cuarta vuelta — 2026-12-17

### Datos de la vuelta

- **BUILD_ID servido:** `4AuOvANl0Lf0gCGdSOK9r`. Coincide con `apps/web/.next/BUILD_ID`: el HTML servido trae esa cadena y ya no la anterior, `FQQ915_pqK2JytXHr7_1B`.
- **Rama y commit:** `fix/movil-17-12` @ `3ef18683`.
- **Anchos:** 360, 390 y 430, con emulación táctil y DPR 3.
- **Lo que no se tocó:** no se reinició el servidor, no se cambiaron datos y los cuadros se cerraron con Cancelar.
- **Desborde de página:** 0 en todo lo recorrido.
- **Consola:** sin errores.

**Veredicto: lo del 17/12 queda limpio.** F-01, B-02 y N-07 están CERRADOS y la pasada general no encontró nada roto. Lo único que salió es un pendiente **del 09/12** en Network, que no es de esta tanda y no fue un descuido de ella (ver abajo).

### Los tres hallazgos de la vuelta anterior

| Id | Estado | Medida (360 / 390 / 430) |
|---|---|---|
| F-01 · renta pactada en Nueva propuesta | **CERRADO** | La caja ya no se desborda: `scrollWidth = clientWidth` en los tres anchos (**300/300, 330/330, 370/370**). El texto acaba en x = **256** (360), 349 (390) y 389 (430), sin pasar el borde interior de la caja (318 / 349 / 389). A 360 la frase se parte en «ya pactada en el contrato del predio · costo » / «$ 40,000.00/mes»; a 390 y 430 cabe en un renglón. **El importe `$ 40,000.00` queda en un solo trozo** (`getClientRects().length = 1`) en los tres anchos, así que el «$» no se separa de la cifra |
| B-02 · «Sugerido: V-004» en Nueva valla | **CERRADO** | **12 px** (315 / 346 / 386 × 18). `letraChica` = 0 en Nueva valla (con «Valla Satelite») y en Editar SFT-1 |
| N-07 · «Quitar» de la fecha especial en Imprenta | **CERRADO** | **44 × 44** en los tres anchos, fondo `rgba(0,0,0,0)`. En Imprenta ya no queda ningún control por debajo de 44 (0 en los tres anchos) |

Capturas:
- ![](capturas/2026-12-17/cuarta-propuesta-renta-360.png)
- ![](capturas/2026-12-17/cuarta-vallas-nueva-360.png)
- ![](capturas/2026-12-17/cuarta-imprenta-quitar-390.png)

### Pasada general por las pantallas del 17/12

| Pantalla | Ancho | Resultado |
|---|---|---|
| Nueva propuesta (SFT-1, fechas puestas) | 360 / 390 / 430 | Desborde 0 y **0 controles** por debajo de 44. Pie: «Cancelar» 75 × 44 y «Crear propuesta» 117 × 44, cada uno en un renglón |
| Propuestas, listado | 360 | 0 controles por debajo de 44 |
| Vallas, plano | 360 / 390 / 430 | Revisadas las 58 vallas: ningún renglón empieza con «·» o «(», y ‹ › Editar miden 44 en todas. Las 62 casillas del listado van en etiquetas de 44 |
| Vallas, Editar y Nueva valla | 360 / 390 / 430 | Ningún texto por debajo de 12 px. El cuadro cabe (0–360, fondo en 703 de 740). La casilla de «silencio» (13 px) va dentro de una etiqueta de 56 px |
| Imprenta | 360 / 390 / 430 | «Arte …», píldoras, «Descargar piezas cortadas» y «Quitar», todo en 44. 0 controles chicos |
| Network | 360 / 430 | El interruptor tiene un área de toque efectiva de **46 × 47**. Queda abierto un enlace del 09/12, ver abajo |
| Ficha de campaña | 360 | Días a 44, «Actualizar» 53 × 44 sin el gris, `cambios-programados` responde 200 |
| Space Eyes, Campañas | 360 | 0 controles por debajo de 44 |
| Space Eyes, ficha 102 (En vivo, Equipo › Ajustes) | 360 | 0 controles por debajo de 44 en las dos pestañas |

### Queda abierto del 09/12 (no es del 17/12)

**A-15 del 09/12 · ALTO · Network — «Ver todas (61) →» mide 98 × 14.**
- **Dónde:** 360 y 430.
- **Medida:** 98 × 14.
- **Origen:** `apps/web/app/(app)/(shell)/network/page.tsx:240-246`, `<button … className="rounded bg-transparent px-1 text-[12px] font-medium text-info hover:underline">`.
- **Por qué no salió antes:**
  - El informe del 09/12 (`final-movil-2026-12-09-A.md:151`) ya lo listaba dentro de A-15, junto con el Dashboard.
  - En la tabla de heredados de la mañana lo dejé atado al Dashboard, así que quedó fuera de las vueltas del 17/12 cuando se excluyó el Dashboard.
  - **No es del Dashboard ni está congelado**: es la pantalla de Network.
- **Arreglo sugerido:** `inline-flex min-h-[44px] items-center rounded bg-transparent px-1 text-[12px] font-medium text-info hover:underline fino:min-h-0`.
- El mismo A-15 del 09/12 cita también **Operaciones «Ver todas (191)»**, que no se midió hoy.

### No verificado en esta vuelta

- El listado de Propuestas, la ficha de campaña y Space Eyes se pasaron solo a 360; Network, a 360 y 430. El resto de pantallas, en los tres anchos.
- La Vista en vivo con video y el deslizador de la luz de noche siguen sin verificarse, por lo mismo que antes.
- No hubo pasada de escritorio: la vuelta anterior ya confirmó que con ratón todo sigue compacto, y estos tres arreglos llevan su variante `fino:`. En `imprenta/page.tsx:771` ya va `fino:min-w-0`; el texto de la renta no tiene variante porque se parte igual en cualquier pantalla.
