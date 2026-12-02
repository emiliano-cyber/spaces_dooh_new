---
tipo: estudio
estado: en-curso
actualizado: 2026-11-26
tags: [inventario, sitios, formatos, imprenta, digital, estudio]
archivos:
  - db/schema.sql
  - apps/web/lib/server/sitios-repo.ts
  - apps/web/lib/inventario-import.ts
  - apps/web/lib/inventario-export.ts
  - apps/web/lib/data/derive.ts
---

# Formatos de sitio: impreso y digital (estudio del 26/11)

Estudio pedido por Emiliano el **2026-11-26**: comparar los tipos de sitio que
maneja el sistema (vallas, muros, digitales…) contra los que existen en el
mercado, para ver si falta alguno. **Por decisión suya solo se guarda lo que
toca a lo impreso (imprenta) y a lo digital**; el resto del estudio
(transporte, publicidad móvil, interiores por lugar, subtipos legales de la ley
de CDMX) **no hace falta aún** y no se registra aquí.

> [!note] Esto es un estudio, no una decisión
> Nada de lo que sigue está hecho ni aprobado. Cualquier cambio de columnas o
> del enum `tipo_medio` es **migración (R3)** y además mueve reglas de reserva:
> se le muestra al dueño antes. Ver [[06-Operacion/zonas-de-riesgo]].

Relacionado: [[inventario-y-sitios]] · [[vallas]] · [[operaciones-y-ot]] ·
[[calculadora-de-spots]] · [[integraciones-externas]].

## Lo que hay hoy

- **`tipo_medio`** (`db/schema.sql:32`): `ESPECTACULAR`, `PANTALLA_DIGITAL`,
  `PUENTE_PEATONAL`, `MOBILIARIO_URBANO`, `MURAL`, `VALLA`, `OTRO`.
- En `sitios`: `tipo_estructura` (texto libre), `exhibicion` (fijo | digital |
  rotativo), `es_rotativo`, `iluminado` (sí/no, `:144`), `caras`, medidas,
  `tarifa_impresion` (`:172`) y, para pantallas, `resolucion_px`,
  `spots_por_hora`, `duracion_spot_seg`, `total_spots`, `cms` (`:37`).
- Órdenes de trabajo (`tipo_ot`, `db/schema.sql:53`): `MONTAJE_LONA` y
  `MONTAJE_DIGITAL` como únicos montajes.
- Venta digital (`tipo_venta`): spot, paquete día/hora, SOV, takeover,
  paquete cerrado y las tres programáticas — **completa**.

## Hallazgo 1 · «Digital» está mezclado con el formato

Digital es una **tecnología**, no una forma de sitio. Un espectacular LED, un
mupi digital o un puente con pantalla se guardan **todos** como
`PANTALLA_DIGITAL`, y su forma física queda en `tipo_estructura`, texto libre
(`apps/web/lib/server/sitios-repo.ts:194-195`). Se hizo así a propósito el
29/09: el booking solo mira `tipo_medio` (S0-3, `apps/web/lib/data/derive.ts:1812`)
y una pantalla importada como «espectacular» se reservaba como fija y pedía
imprenta. Ese arreglo es correcto y **no se toca**; lo que deja es:

- No se puede contar ni filtrar «espectaculares» juntando impresos y digitales.
- Los reportes por formato no distinguen un mupi digital de un espectacular LED.

**Propuesta (aditiva, sin tocar el enum):** una columna de **tecnología**
—`impreso` · `digital` · `pintado`— al lado de una
**estructura en lista cerrada** (con «otro» y el texto original guardado).
`tipo_medio` sigue gobernando la reserva como hoy.

## Hallazgo 2 · «Rotativo» significa dos cosas

En el código **rotativo = digital** (`sitios-repo.ts:194`: `exhibicion ===
'rotativo'` lo vuelve `PANTALLA_DIGITAL`). En la industria, un rotativo suele
ser **prismático (trivisión) o *scroller***: mecánico, **impreso**, con 2–3
artes por cara que giran. Uno de esos hoy se vendería por spots y no pediría
imprenta.

> [!success] Respondida el 2026-11-26: **no se venden prismáticos**
> Emiliano: «prismáticos no vendemos». Así que «rotativo = digital», como lo
> trata hoy el código, **es correcto para el negocio** y no hay que separar un
> rotativo mecánico ni pedir varias piezas por cara a la imprenta. Si algún
> día se venden, este hallazgo vuelve a abrirse.

## Hallazgo 3 · El importador pierde la palabra original

`apps/web/lib/inventario-import.ts:63` acepta `parabus`, `mupi` y
`publitienda`, pero los tres entran como `MOBILIARIO_URBANO` y al exportar la
palabra no se recupera (`apps/web/lib/inventario-export.ts:48`). Para la
imprenta importa: un parabús y un mupi tienen medidas de arte distintas.

## Lo impreso (imprenta) — lo que falta

| Falta | Por qué | Dónde caería |
|---|---|---|
| **Material** (lona, vinil, papel, malla) | La imprenta cotiza y produce distinto; hoy solo hay `tarifa_impresion` | Columna en `sitios` o requisito de la imprenta ([[operaciones-y-ot]], IMP-REQ) |
| **Muro adosado (lona) vs mural pintado** | Hoy los dos son `MURAL`; uno se imprime y el otro se pinta | Tecnología `impreso` / `pintado` |
| **Bardas pintadas** | Muy comunes en México; no pasan por imprenta | Tecnología `pintado` + OT de pintura |
| **OT de pintura** | `tipo_ot` solo tiene `MONTAJE_LONA` como montaje físico | Nuevo valor de `tipo_ot` (R3) |
| **Tapiales / vallas de obra** | Impresos y temporales | Basta con una fecha de fin; sin modelo nuevo |
| **Iluminación** como tipo (frontal, backlight, sin luz) y no solo sí/no | El backlight exige material translúcido | Ampliar `iluminado` |

## Lo digital — lo que falta

| Falta | Por qué | Dónde caería |
|---|---|---|
| **Estructura del digital** (espectacular LED, mupi digital, puente, tótem, reloj digital, perimetral LED de estadio) | Hoy todo es `PANTALLA_DIGITAL` + texto libre | Hallazgo 1 |
| **Código OpenOOH** (taxonomía de lugares de la OAAA, 3 niveles, p. ej. `retail.fueling_stations`) | Lo exigen las SSP programáticas (Broadsign, Hivestack, Place Exchange) en la petición OpenRTB; ya tenemos `PROG_*` en `tipo_venta` | Una columna de texto en `sitios`; barato y no toca reservas |
| **Pantallas en interiores** (plazas, gimnasios, elevadores, gasolineras, tiendas) | Es lo que más crece en DOOH | Se cubren con el código OpenOOH sin tipo nuevo |
| **Ficha técnica de pantalla**: *pitch* (mm), brillo (nits), proporción/orientación | La resolución sola no dice si un arte 16:9 cabe; el brillo decide si se ve de día | Columnas en `sitios`, junto a `resolucion_px` |

## Orden sugerido (si se aprueba)

1. **Código OpenOOH** y **ficha técnica de pantalla**: columnas nuevas, sin
   tocar reglas.
2. **Tecnología + estructura en lista**, guardando la palabra original del
   importador (hallazgos 1 y 3).
3. **Pintura** (OT de pintura para bardas y murales). El rotativo mecánico
   queda fuera: no se venden prismáticos (hallazgo 2).

## Fuentes

- OpenOOH venue taxonomy: <https://github.com/openooh/venue-taxonomy>
- OAAA, taxonomía actualizada (feb. 2026):
  <https://www.sixteen-nine.net/2026/02/11/oaaa-releases-updated-openooh-taxonomy-to-streamline-dooh-buying/>
- OAAA DOOH taxonomy: <https://oaaa.org/digital-out-of-home/>
