---
tipo: contrato
estado: verificado
actualizado: 2026-11-30
tags: [backend, network, api, token, rls, disponibilidad, rojo, vallas]
archivos:
  - apps/web/app/api/network/espacios/route.ts
  - apps/web/app/api/network/espacios/[id]/foto/route.ts
  - apps/web/lib/server/network-repo.ts
  - apps/web/lib/server/network-disponibilidad.ts
  - apps/web/lib/server/network-token.ts
  - apps/web/lib/test/network-espacios.e2e.test.ts
  - infra/env/app.env.example
---

# La API de Network — lo que la nueva app sincroniza

> [!important] Decidido por el dueño el 2026-11-11
> «Que una vez tengamos la nueva app se puedan sincronizar los espacios
> disponibles, y que el switch de Network ponga la pantalla accesible para la
> app». Respuestas al preguntarle: **la app consulta** (la instancia no empuja
> nada) y recibe **ficha pública + días libres**.

El switch «En la Network» de cada pantalla (`sitios.en_network`, pantalla
**Network**, `app/(app)/(shell)/network/page.tsx`) existía desde junio pero
**nadie de fuera lo leía**. Desde hoy es la puerta: con el switch encendido la
pantalla sale en esta API; apagado, **no existe** para la app en la siguiente
consulta. No hay nada que sincronizar a mano.

## Las dos rutas

| Método | Path | Credencial | Devuelve |
|---|---|---|---|
| GET | `/api/network/espacios?desde=&hasta=` | `x-network-token` = `NETWORK_TOKEN` | `{ generadoEn, desde, hasta, espacios[] }`. Rango por omisión hoy → +90 días; **máximo 366**; fechas `YYYY-MM-DD` o **400** |
| GET | `/api/network/espacios/[id]/foto` | la misma | Los **bytes** de la foto promocional (o la primera de la galería). Inexistente, switch apagado o sin foto → **404** los tres, para no confirmar ids |

Sin token o con uno equivocado → **401**. Sin `NETWORK_TOKEN` en el entorno la
ruta está **cerrada para todos** — lo de fábrica, igual que `FLOTA_TOKEN`.

> [!note] Por qué un token propio y no `FLOTA_TOKEN`
> El panel de flota es de AS OOH y solo ve versiones; la app de Network ve el
> inventario comercial. Son terceros distintos y cada uno tiene que poder
> revocarse sin cortar al otro. La comparación en tiempo constante es la de
> `lib/server/flota.ts` (`tokenCoincide`), **importada**, no copiada.

## Qué trae cada espacio — y qué NO

Ficha pública: `id`, `organizacionId`, `codigo` (clave interna), `nombre`,
`tipoMedio`, `direccion` (la comercial si hay), `ciudad`, `estado`, `pais`,
`lat`, `lng`, `ancho`, `alto`, `caras`, `iluminado`, `orientacion`,
`resolucionPx`, `spotsPorHora`, `duracionSpotSeg`, `totalSpots`, `horario`,
`comercializacion`, `moneda` (la de la organización), `tarifaPublicada`,
`modalidades` (`unidad` + `tarifaPublicada`), `tieneFoto`, `actualizadoEn` y
`disponibilidad: { desde, hasta, libres: [{desde, hasta}] }`.

> [!danger] No salen, y la e2e afirma las claves EXACTAS
> Costo de compra, tarifa mensual/interna, impresión, precio por m², notas,
> arrendador, contrato; y de las reservas **solo las fechas** — ni campaña, ni
> cliente, ni precio. Es lo mismo que `listarSitiosRed` esconde a las otras
> organizaciones. El objeto se arma **clave a clave** en `network-repo.ts`: una
> columna nueva en `sitios` no se cuela sola, y si alguien añade una clave, la
> prueba se rompe en vez de dejarla pasar.

## Los días libres: la regla del alta, no otra

`network-disponibilidad.ts` (`periodosLibres`, puro y con unitarias) usa la
misma regla que el alta de reservas en `campanas-repo.ts`:

- **Estática** → exclusiva: cualquier reserva **no cancelada** que pise el día
  la ocupa (capacidad 1).
- **Digital** → ocupada el día en que las campañas **distintas** llegan a
  `total_spots`. Sin `total_spots` no hay tope: siempre libre (el alta tampoco
  lo pone).

> [!warning] Libre por DÍA no garantiza un tramo largo en una digital
> El alta de una digital cuenta las campañas que pisan **cualquier** día del
> rango pedido. Con tope 2, la campaña A en la primera mitad y la B en la
> segunda dejan cada día con hueco, pero el mes entero choca. Lo que se publica
> es libre por día; vender el tramo lo valida el alta. Si la app necesita
> «libre para todo el tramo», es una consulta distinta.

## RLS: por qué recorre las organizaciones (ROJO · R2)

No hay sesión ni tenant: pregunta la app. `sitios` y `reservas` son
**fail-closed**, así que un `qRaw` devolvería **cero pantallas sin un solo
error** —exactamente el modo de fallo R2—. El repo lee `tenants` (exenta) y
consulta cada organización con `qConTenant`, más `and tenant_id = $1` como
segunda capa. Lo fija `lib/test/network-espacios.e2e.test.ts` contra Postgres
real: dos organizaciones, el switch encendido y apagado, una reserva
confirmada y una cancelada, la foto y los 401.

## Vallas en Network (30/11) — HECHO con las decisiones recomendadas

> [!important] Pedido del dueño el 2026-11-30
> «Añade lo de las vallas para lo de Network, para que lo tengamos y se pueda
> implementar después». Esto es **el diseño, no la implementación**: hoy la API
> no sabe nada de vallas y no se tocó una línea de código. Lo de abajo dice qué
> cambiar, con qué regla y qué decisiones faltan del dueño antes de programarlo.

> [!success] Implementado el mismo 30/11 (rama `feat/network-vallas`)
> El dueño pidió correrlo en local con ejemplos, así que se programó con las
> cuatro decisiones **recomendadas**: sin precio por valla, sin plano, sin
> catorcenas y las tentativas vencidas **no ocupan** (en todas las pantallas,
> no solo en las de vallas). Los cuatro se pueden cambiar. Verificado con la
> e2e (16/16, con mutación de `qRaw`) y recorrido en local; detalle en
> [[2026-11-30]]. Lo de abajo sigue siendo la referencia de la regla.

### El problema de hoy, y por qué hay que arreglarlo antes de usar vallas en Network

Un sitio con vallas sale como **un solo espacio**, y `periodosLibres` lo trata
como estática exclusiva: **cualquier** reserva no cancelada lo ocupa entero.
Desde la venta por valla (26/11, fases 1–4, ver [[vallas]]) eso
ya no es cierto: una campaña puede comprar 2 de 6 vallas y el sitio **sigue a la
venta** (`campanas-repo.ts`, el `update sitios … estatus_comercial` que no lo
marca si quedan vendibles libres). Network diría «ocupado» días en los que hay
4 vallas libres. Hoy no hace daño solo porque Vallas está apagada por omisión
(`VALLAS=1`, [[vallas]]) y la app de Network no existe.

### Qué añadir a cada espacio — sin cambiar lo que ya sale

Las claves de hoy **se quedan igual** (la app que ya las lea no se rompe). Se
**añaden** dos, solo si la instancia tiene `VALLAS=1` **y** el sitio tiene
vallas vendibles (activas y no `silencio`); si no, valen `null` y el espacio se
lee como siempre:

```jsonc
{
  // … las claves de hoy …
  "disponibilidad": { "desde", "hasta", "libres": [...] }, // = el sitio ENTERO libre
  "vallas": [
    {
      "id": "…",              // uuid real: la app lo necesita para pedirla después
      "numero": "B-3",
      "cara": 2,
      "ancho": 3.0, "alto": 4.0,
      "grupoId": "…" | null,
      "posicion": 3 | null, "dobla": null,   // solo si se publica el plano (decisión 2)
      "tarifaMensual": 12000 | null,         // solo si se decide publicarla (decisión 1)
      "libres": [{ "desde", "hasta" }]
    }
  ],
  "gruposVallas": [
    { "id": "…", "numero": "G1", "modo": "una_imagen" | "separadas",
      "tarifaMensual": … | null, "libres": [...] }
  ]
}
```

- **`disponibilidad` del espacio** pasa a significar «**el sitio entero**
  libre»: libre el día en que **todas** sus vallas vendibles lo están. Es lo que
  hay que tener para venderlo completo, y en un sitio sin vallas da lo mismo que
  hoy.
- **Las vallas `silencio` no salen** en `vallas` (no se venden). Si se decide
  publicar el plano, salen con `silencio: true` y sin `libres`, solo para
  dibujar el hueco, como en la liga del cliente (`lib/vallas/plano-publico.ts`).
- **Un grupo `una_imagen` se vende entero** (regla 2 de `lib/vallas/venta.ts`):
  su `libres` es la intersección de los de sus vallas. Un grupo `separadas` es
  solo agrupación visual; cada valla se ofrece suelta.
- **Nunca sale** la ocupación de nadie: ni qué marca, ni qué campaña, ni qué
  cliente tiene una valla (mismo criterio que hoy con las reservas, y que la
  liga del cliente). Ni las categorías de competencia.

### La regla de «libre» de una valla: la de `choqueDeVallas`, no otra

Igual que hoy Network copia la regla del alta de reservas, las vallas tienen que
copiar la del alta por valla, **`choqueDeVallas` en `campanas-repo.ts`**. Una
valla está ocupada un día si hay una reserva **viva** del mismo sitio que pise
ese día y que:

1. tiene **esa valla** en `reserva_vallas`, **o**
2. **no tiene ninguna fila** en `reserva_vallas` (reserva de antes de las
   vallas, o de `reservar()`): ocupa el sitio **entero**, todas sus vallas.

**Viva** = no `CANCELADA` y, si es `TENTATIVA`, sin vencer (`expira_en`).
Hasta el 30/11 Network contaba **todas** las no canceladas, incluidas las
tentativas vencidas; desde el 30/11 usa el criterio de `choqueDeVallas` **en
todas las pantallas** (si no, Network marcaba ocupado lo que el alta sí deja
vender).

`libresConVallas` (en `network-disponibilidad.ts`) reusa `periodosLibres` por
valla (capacidad 1, como estática) con las reservas que la ocupan según la
regla de arriba, y saca el sitio entero y cada grupo con las reservas que
ocupan **alguna** de sus vallas.

### Dónde quedó implementado

| Archivo | Qué |
|---|---|
| `apps/web/lib/server/network-repo.ts` | Leer `vallas`, `vallas_grupos` y `reserva_vallas` por organización **con `qConTenant`** + `and tenant_id = $1`. Las tres tablas tienen RLS fail-closed: con `qRaw` saldrían **cero vallas sin un solo error** (ROJO · R2) |
| `apps/web/lib/server/network-disponibilidad.ts` | Una función pura nueva: reservas + vallas → `libres` por valla, por grupo y del sitio entero. Con unitarias, incluida la reserva sin vallas que ocupa todo |
| `apps/web/lib/test/network-espacios.e2e.test.ts` | Afirma las claves **exactas**: hay que ampliarla a propósito. Casos: sitio con 3 vallas y una vendida (el sitio sale ocupado, 2 vallas libres), reserva sin vallas (todas ocupadas), valla silencio (no sale), `VALLAS` apagada (`vallas: null`), y que no sale marca ni campaña |
| `lib/entorno.ts` (`vallasActivas`) | La misma bandera que esconde Vallas en la pantalla: sin `VALLAS=1`, Network no publica vallas |

No hace falta migración ni ruta nueva: todo sale de tablas que ya existen y por
`GET /api/network/espacios`.

### Las cuatro decisiones (tomadas con lo recomendado; el dueño puede cambiarlas)

1. **¿Se publica el precio de cada valla?** Hoy el espacio solo publica
   `tarifa_publicada` (la pública) y esconde la mensual interna. Las vallas y
   los grupos **solo tienen `tarifa_mensual`**; no hay una «tarifa publicada»
   por valla. Opciones: no publicar precio de valla, publicar `tarifa_mensual`,
   o añadir una tarifa publicada por valla (eso sí lleva migración, ROJO R3/R4).
2. **¿Se publica el plano** (posición, cara, esquina, huecos de silencio) para
   que la app lo dibuje como la liga del cliente, o solo la lista de vallas?
3. **Catorcenas:** si `feat/vallas-catorcenas` entra a `main`, ¿Network
   publica también la tarifa catorcenal y el calendario de catorcenas?
4. **Tentativas vencidas:** alinear Network con `choqueDeVallas` (ver arriba).

## Lo que falta

- **Vallas en Network:** hecho con lo recomendado; si el dueño cambia alguna
  de las cuatro decisiones, se ajusta (la del precio lleva migración).
- **La app no existe todavía.** Cuando exista: poner `NETWORK_TOKEN` en el
  `app.env` de cada instancia que quiera publicar (plantilla en
  `infra/env/app.env.example`) y dárselo a la app. El alta (`provision-instancia.sh`,
  `instalar-hijo.sh`) **no** lo genera aún: es opcional y se pone a mano.
- Si la app quiere enterarse al instante de un switch (en vez de consultar),
  sería el modo «empujar», que el dueño **no** eligió.

Ver también [[inventario-y-sitios]], [[api-endpoints]], [[multi-tenancy-y-rls]], [[vallas]].
