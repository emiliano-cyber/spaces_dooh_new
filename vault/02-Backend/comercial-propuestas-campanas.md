---
tipo: modulo
estado: verificado
actualizado: 2026-12-01
tags: [backend, comercial, propuestas, campanas, amarillo, precio, extension, contrato]
archivos:
  - db/migrations/20261127_propuestas_bonificacion.sql
  - apps/web/components/demo/propuestas/LigaBonificacion.tsx
  - apps/web/lib/test/bonificacion.e2e.test.ts
  - apps/web/lib/vallas/venta.ts
  - apps/web/lib/test/vallas-venta-propuesta.e2e.test.ts
  - db/migrations/20261120_propuestas_marca.sql
  - apps/web/lib/propuesta-marca.ts
  - apps/web/lib/server/propuestas-competencia.ts
  - apps/web/lib/server/propuestas-competencia-repo.ts
  - apps/web/app/api/propuestas/competencia/route.ts
  - apps/web/components/demo/propuestas/AvisoCompetencia.tsx
  - apps/web/components/demo/propuestas/MarcaPropuesta.tsx
  - apps/web/components/demo/propuestas/DibujarPlanoPropuesta.tsx
  - apps/web/lib/test/propuesta-competencia.e2e.test.ts
  - apps/web/lib/prospectos-nuevos.ts
  - apps/web/components/demo/propuestas/ProspectosNuevos.tsx
  - apps/web/components/demo/propuestas/TableroPropuestas.tsx
  - apps/web/lib/server/propuestas-resumen-repo.ts
  - apps/web/lib/fotos-sitio.ts
  - apps/web/lib/server/fotos-sitio-publico-repo.ts
  - apps/web/lib/server/fotos-sitio-publico-controller.ts
  - apps/web/components/demo/propuestas/FotosYUbicacionSitio.tsx
  - apps/web/components/demo/propuestas/FotosPantallasPropuesta.tsx
  - apps/web/app/api/propuestas/[id]/fotos/route.ts
  - apps/web/lib/server/propuestas-fotos-controller.ts
  - apps/web/lib/server/propuestas-fotos-repo.ts
  - apps/web/lib/test/propuesta-fotos.e2e.test.ts
  - apps/web/lib/seguimiento-campana.ts
  - apps/web/lib/server/seguimiento-publico-repo.ts
  - apps/web/lib/server/seguimiento-publico-controller.ts
  - apps/web/lib/server/imprenta-visible-repo.ts
  - apps/web/lib/server/imprenta-visible-controller.ts
  - apps/web/lib/server/propuestas-repo.ts
  - apps/web/lib/server/propuestas-controller.ts
  - apps/web/lib/tarifa-calculada.ts
  - apps/web/lib/calculadora-spots.ts
  - apps/web/lib/server/tarifas-repo.ts
  - db/migrations/20261007_calculadora_spots.sql
  - apps/web/app/api/propuestas/route.ts
  - apps/web/app/(app)/(shell)/propuestas/page.tsx
  - apps/web/lib/cantidad-propuesta.ts
  - apps/web/lib/slots-reserva.ts
  - apps/web/components/demo/comercial/ReservaDialog.tsx
  - db/migrations/20261006_precio_ajustado_por_gerente.sql
  - apps/web/lib/descuento.ts
  - apps/web/lib/server/config-repo.ts
  - apps/web/app/api/propuestas/[id]/route.ts
  - db/migrations/20260928_tope_descuento_propuestas.sql
  - apps/web/lib/server/campanas-repo.ts
  - apps/web/lib/neto-de-linea.ts
  - apps/web/lib/server/campanas-controller.ts
  - apps/web/lib/server/creativos-repo.ts
  - apps/web/lib/server/reservas-controller.ts
  - apps/web/lib/reparto-creativos.ts
  - apps/web/lib/periodos.ts
  - apps/web/lib/folio-venta.ts
  - apps/web/lib/modalidades.ts
  - apps/web/app/api/campanas/[id]/extender/route.ts
  - db/migrations/20261029_campana_extensiones.sql
  - apps/web/components/demo/campanas/ExtenderCampanaDialog.tsx
  - apps/web/components/demo/campanas/ExtensionesCampana.tsx
  - apps/web/lib/data/types.ts
  - apps/web/app/(app)/(shell)/propuestas/[id]/page.tsx
  - apps/web/app/(app)/(shell)/campanas/[id]/page.tsx
  - apps/web/app/(app)/(shell)/campanas/page.tsx
  - apps/web/app/(app)/(shell)/creativos/page.tsx
  - apps/web/components/demo/campanas/FranjaProgramadaCampana.tsx
  - apps/web/components/demo/campanas/IndicadoresCampanas.tsx
  - apps/web/components/demo/campanas/ResumenCampana.tsx
  - apps/web/components/demo/campanas/ListasCampana.tsx
  - apps/web/components/demo/campanas/CandadoPanel.tsx
  - apps/web/lib/server/programacion-repo.ts
  - apps/web/lib/server/contratos-sitio.ts
  - apps/web/lib/server/portal-repo.ts
  - apps/web/lib/server/paquetes-repo.ts
  - db/migrations/20261029_propuestas_condiciones_vigencia_vendedor.sql
  - apps/web/lib/propuesta-vigencia.ts
  - apps/web/lib/server/propuestas-envio.ts
  - apps/web/components/demo/propuestas/BloqueCondicionesVigencia.tsx
  - apps/web/app/(app)/p/[id]/page.tsx
  - apps/web/app/(app)/propuesta/[id]/page.tsx
  - apps/web/components/demo/propuestas/DocumentoPropuestaCliente.tsx
  - apps/web/app/api/propuestas/[id]/route.ts
---

# Comercial: propuestas, reservas y campañas

> [!important] 17/11 · ADR 0051, Fase 3: cada vendedor ve solo SUS propuestas
> Quien tiene `comercial.aprobar` ve todas; el resto, solo las que llevan su
> `usuario_id`, en la lista (`/api/estado`), en el resumen y en cada ruta por id
> (404). Y cada cambio queda en `propuesta_cambios`, campo por campo, escrito por
> un trigger. Detalle en [[crm-oportunidades]].

> [!important] 18/11 · ADR 0051: lo del CRM son PESTAÑAS de Propuestas
> Pedido del dueño: «no se debe de llamar CRM sino Propuestas» y que se parezca
> a la Propuestas que ya existía. `/propuestas` enseña primero su lista de
> siempre y arriba cuatro pestañas (Propuestas · Embudo · Oportunidades ·
> Prospectos, en `?vista=`); el menú vuelve a decir «Propuestas» y `/crm` solo
> redirige. Las pestañas nuevas usan los mismos KPIs, tarjetas plegables,
> chips e insignias que la lista de propuestas. Detalle en [[crm-oportunidades]].
>
> **Y esa misma tarde, tres pestañas**: Propuestas · **Seguimiento** ·
> Prospectos. «Oportunidades» se quitó (casi igual al embudo) y el embudo pasó
> a llamarse Seguimiento, en columnas por etapa tipo Kanban con búsqueda y
> filtro de vendedor; `?vista=embudo`, `?vista=oportunidades` y `/crm` llevan a
> `?vista=seguimiento`.
>
> **Y por la noche, cuatro**: **Resumen** · Propuestas · Seguimiento ·
> Prospectos. Pedido: «el resumen de propuestas hazlo su propia sección y que
> sea la primera en abrirse». `/propuestas` a secas es el Resumen (las cuatro
> `KPICard` históricas + `TableroPropuestas`); la lista vive en
> `?vista=propuestas` (`rutaListaPropuestas()`), y a ella llevan «Volver» de
> la ficha, borrar, «Duplicar» y «Agregar sitios». Detalle en
> [[crm-oportunidades]].

## El recorrido

```
Cliente → Propuesta (folio, ítems, comisión) → aprobada
       → Campaña (folio) → Reservas (sitio × fechas) → Creativos → publicación
```

Desde el 07/10 la campaña nacida de una propuesta lleva **el folio de la
propuesta** (`PR-2026-0042`), y cada extensión le suma un tramo: `.1`, `.2`…
Ver «CPS, CPM y el folio de venta» más abajo.

## Bonificación (26/11, rama `feat/bonificacion`, SIN FUSIONAR)

Lo pidió el dueño al ver la pantalla de la competencia («Negocio: VENTA» y una
campaña «… BONIFICACION»). Decidió: **puede llevar precio**, va **ligada
obligatoriamente a una campaña pagada**, **solo el Dueño o un Admin la aprueban** y
en lo comercial **cuenta aparte**.

- **Dato**: una columna, `propuestas.bonifica_campana_id`
  (`20261127_propuestas_bonificacion.sql`, R3 + R4, solo local). NULL = venta; con
  valor = bonificación de esa campaña. FK compuesta `(bonifica_campana_id,
  tenant_id)` con `restrict`: la campaña pagada no se borra mientras tenga
  bonificaciones. La campaña que nace de una bonificación lo sabe por
  `campanas.propuesta_id`.
- **Al crear** (`crearSchema.bonificaCampanaId`; `revisarCampanaBonificada` en
  `propuestas-repo.ts`, dentro de la transacción): la campaña tiene que existir en la
  organización (si no 404), no estar CANCELADA, no ser ella misma una bonificación y
  ser del MISMO cliente que la propuesta (409 en los tres).
- **Al aprobar** (`PATCH /api/propuestas/[id]`): una bonificación la aprueba solo
  `esMando` (DUENO o ADMINISTRADOR); el resto, 403 «Solo el Dueño o un Administrador
  aprueban una bonificación». La liga pública no la acepta
  (`aceptarPropuestaPublica`, 409). Una venta sigue igual.
- **Fuera de lo comercial**: `funnelPropuestas` (`lib/data/derive.ts`, embudo y tasa
  histórica), `dashboardMetrics.valorTentativo`, `pipelineComercial`
  (`components/demo/inicio/indicadores.ts`), el resumen por periodo
  (`propuestas-resumen-controller.ts`) y el conteo diario (`filasConteoDiario`).
  El resumen devuelve aparte `bonificaciones: { aprobadas, valorLista, cobrado }`
  (valor de lista = tarifa calculada × cantidad de sus renglones) y el Tablero lo
  pinta en su propia línea.
- **Lo que NO se filtra, a propósito**: reservas, facturas, cobranza y el ingreso de
  Finanzas (es dinero real si la bonificación cobra), y el reporte de rentabilidad
  por pantalla y por emisora.
- **Reporte por vendedor** (dueño, 26/11, segunda vuelta): lo que cobra una
  bonificación NO se le cuenta a quien la creó ni a «Sin vendedor». El repo marca la
  campaña (`(p.bonifica_campana_id is not null) as bonificacion` en el puente
  campaña → vendedor de `reportes-repo.ts`, viaja como `campanasBonificacion`), y
  `matriz()` de `lib/data/reportes.ts` la manda a la fila `CLAVE_BONIFICACION`
  («Bonificaciones»), que va al final y fuera del ranking, como «Sin vendedor». Va en
  fila propia y no se borra para que las filas sigan sumando el total del negocio.
  Tampoco cuenta en la cobertura de vendedores. Unitaria en
  `reportes.vendedor.test.ts` y e2e en `bonificacion`, las dos mutadas. No hay
  comisión de vendedor en el sistema: `comision_pct` es la de la agencia, y es precio.
- **Las fichas se nombran**: `LigaBonificacion.tsx` — la propuesta dice «Bonificación
  de la campaña …» y la campaña pagada lista sus bonificaciones (y la que nació de una
  bonificación dice de cuál).
- **Probado**: e2e `bonificacion` (9; la novena es el reporte por vendedor. 8 originales: crear, los cinco negativos de la liga, el 403
  del vendedor y el Dueño que sí, la venta normal intacta, la liga pública 409, el
  resumen y el conteo, el restrict, aislamiento). **Mutada**: sin la puerta de mando,
  el 403 se pone en rojo.

## Renglones que venden vallas (26/11)

Un renglón puede vender el **sitio entero** (sin vallas, lo de siempre) o **vallas
elegidas** (`propuesta_item_vallas`): un grupo de una sola imagen a su precio único y
cada suelta a su tarifa, por mes. La tarifa base la calcula `lib/vallas/venta.ts` en
la pantalla y en el servidor, y la decide la misma `decidirPrecioItem` que a cualquier
pantalla. El renglón sigue siendo uno por sitio. Detalle en [[02-Backend/vallas]] §
«Venta por valla».

Al **generar la campaña** (fase 4, 26/11), si la reserva sabe sus vallas y alguna ya
la ocupa otra campaña en fechas que se solapan —o el sitio está ocupado entero por una
reserva que no sabe sus vallas— la generación da **409** y no deja nada
(`choqueDeVallas`, `campanas-repo.ts`). Sin vallas, la generación es la de siempre.

## Archivos

| Archivo | Líneas | Responsabilidad |
|---|---|---|
| `campanas-repo.ts` | 1541 | Clientes, campañas, reservas, confirmar/extender (con contrato) |
| `propuestas-repo.ts` | 1461 | Propuestas, ítems, liga pública, aceptación |
| `lib/descuento.ts` | 321 | Descuento válido **y bajo el tope**, y el texto de bitácora (puro, con tests) |
| `creativos-repo.ts` | 366 | Alta, validación y asignación de creativos |
| `propuestas-controller.ts` | 428 | Validación zod |
| `campanas-controller.ts` | 92 | Validación zod |
| `lib/reparto-creativos.ts` | 72 | Reparto puro (con tests) |

> Líneas medidas con `wc -l` el 2026-10-05. `propuestas-repo.ts` y
> `propuestas-controller.ts` más que duplicaron desde la tabla anterior
> (638 y 121) con la cadena de precio del ADR 0039, PRECIO-01 y la calculadora.

## El método del divisor

El precio **neto** sale de dividir el **bruto** entre `(1 − comisión)`
(`divisorDeComision`, `lib/data/derive.ts`). La **comisión de agencia** y el
**descuento comercial** son cosas distintas y viven en columnas distintas
(`propuestas.comision_pct` vs `propuestas.descuento_pct`). Confundirlos cambia
lo que se le cobra al cliente.

En la ficha de la propuesta el descuento comercial se muestra **siempre con dos
decimales y por omisión «0.00»** (pedido del dueño, 06/10): el campo vacío o un
«0» a secas hacían dudar de si faltaba el dato. Admite centésimas (`step 0.01`),
que es lo que guarda la columna `numeric(5,2)`; si se borra el campo vuelve a
0.00. Formato en `pctConDosDecimales` (`lib/descuento-comercial.ts`).

## Reglas codificadas

| Regla | Dónde |
|---|---|
| **No reservar con contrato incompleto** (ADR 0003) | `exigirContratoCompleto()` (`contratos-sitio.ts:234`), llamada desde `campanas-repo.ts:467` y `:915` |
| **Propuesta inmutable** una vez enviada | `PropuestaError` → 409 (`propuestas-repo.ts:63`) |
| **Gate de negociación**: agencia con negociación sin validar bloquea crear/aprobar | `agenciaBloqueada()` (`propuestas-repo.ts:67`) |
| **Cupo de clientes por pantalla** (ADR 0008) | `campanas-repo.cupo-clientes.test.ts` |
| **Tope de descuento por organización** (TOPE-01) | `descuentoDentroDelTope()` (`lib/descuento.ts`) |
| **Generar campaña es idempotente** (hallazgo A5) | `flujo-critico.e2e.test.ts` |
| **No enviar a dominio sin creativo** (hallazgo M14) | `campanas-repo.ts` |
| Reserva `TENTATIVA` caduca sola por TTL | `reservas.expira_en` (`20260706_reserva_ttl.sql`) |

### El cupo global se lee con filtro de organización

`cupoGlobalClientes()` (`campanas-repo.ts:317-335`, comentario y función) lee
`config_negocio.max_clientes_pantalla` **filtrando por `tenant_id`** contra
`current_setting('app.tenant_id', true)`, no solo apoyándose en la RLS.

Hasta el 13/08 la consulta era un `select ... limit 1` **sin `where`**: hoy la
salvaba el único llamador (`reservar()`, `:357`; la llamada está en `:449`), que corre dentro de una
transacción con el tenant ya fijado. Es la segunda capa que el resto del repo sí
aplica, y aquí faltaba — un `limit 1` sin `where` devuelve la fila de
**cualquier** organización en cuanto alguien llame a la función desde otra
transacción, y ese fallo no da error: contesta en silencio ([[multi-tenancy-y-rls]], R2).

Sin GUC la consulta devuelve `null` = «sin límite», que es como nace la
instalación según el ADR 0008. La firma no cambió: las tres unitarias que la
llaman con un cliente falso siguen intactas.

### El descuento tiene un techo, y es de cada organización (TOPE-01)

Hasta el **2026-09-28** el único límite del descuento era
`Math.max(0, Math.min(100, n))` en `lib/descuento.ts`. Consecuencias medidas ese
día, y las tres a la vez:

- **el 90 % pasaba liso** — el único freno era el 100 % *exacto*, y ése no mira
  el porcentaje: es `PropuestaCeroError`, que mira el **total**;
- lo podía hacer **cualquier rol COMERCIAL** (`app/api/propuestas/[id]/route.ts`
  pide `exigir('comercial','crear')`);
- **sin contraseña**: propuestas no está entre las rutas con
  `exigirCambioSensible`. Cambiar la renta de una pantalla sí la pedía; regalar
  el 80 % de una venta, no.

Ahora `config_negocio.tope_descuento_pct` —una fila por tenant, ADR 0011— guarda
el techo, y `actualizarPropuesta()` lo aplica con
`descuentoDentroDelTope(valor, await topeDescuentoDelTenant())`.

**Tres decisiones que conviene no deshacer sin leer esto:**

1. **El valor por omisión es 100**, o sea «sin tope». Es el comportamiento
   exacto de antes, así que la migración no invalida ni una propuesta viva.
   Mismo criterio que el cupo de clientes del ADR 0008: la regla **nace
   apagada**. Sembrar un 20 o un 30 «prudente» habría convertido de golpe en
   inválidas las propuestas que ya lo superan, y ésa es una decisión de cada
   dueño.
2. **La validación es para lo que se ESCRIBE, no para lo ya escrito.** Bajar el
   tope al 10 deja intactas las propuestas al 40 y se pueden seguir editando;
   lo que ya no se puede es volver a teclear ese 40. Es la misma regla que
   CFG-01 con un plazo de cobranza retirado.
3. **Recortar y rechazar son verbos distintos.** `descuentoValido` recorta
   (250 → 100) y el tope **rechaza**: guardar en silencio un 40 % cuando se
   pidió un 70 % dejaría en la base un número que nadie tecleó, sobre dinero y
   con 200 OK.

**El tope se lee CON contexto de tenant** — `topeDescuentoDelTenant()`
(`config-repo.ts`) va por `obtenerConfigRow()` para heredar su
`where tenant_id = $1`, igual que `plazosCobranzaDelTenant()` y
`costosOtDelTenant()`. Un `qRaw` aquí haría que el techo de una empresa lo
decidiera la configuración de otra, **sin dar ningún error** ([[multi-tenancy-y-rls]], R2).
Lo prueban las **dos direcciones** en `lib/test/tope-descuento.e2e.test.ts`: el
40 % es legal en beta e ilegal en alfa, a la vez y contra el mismo Postgres.

**Cambiar el tope pide la contraseña; poner descuento no.** El candado
(`exigirDesbloqueo`, ADR 0009) se aplica **solo a ese campo** dentro de
`PATCH /api/config`, no a la ruta entera: el tope es el *control*, y sin esto
quien administra lo sube con un clic y a continuación regala la venta —el
candado sobre el descuento no serviría de nada—. El resto de la pantalla de
Administración (loop, IVA, plazos…) sigue guardándose sin fricción.

**Y la bitácora dice cuánto (TOPE-02).** `PATCH /api/propuestas/[id]` escribía
`Actualizó propuesta (v2)` sin decir qué descuento se puso; al **aprobar** sí
queda el importe, pero para entonces ya no se sabe quién lo puso.
`textoBitacoraPropuesta()` escribe ahora «Puso 22 % de descuento en la propuesta
(v2)» — y **solo cuando el descuento cambió de verdad**, no en cada guardado,
porque anotarlo siempre haría inútil el filtro por persona de Actividad.

> [!note] 2026-10-05 · quitar un paquete también pasa por el tope
> Con paquete aplicado el volumen no cuenta contra el tope (PAQ-01); al quitarlo
> volvía a sumarse y nadie lo revisaba. Desde `b2d30d50`, `quitarPaquete`
> (`paquetes-repo.ts:376`) recalcula y pasa por el mismo `descuentoDentroDelTope`;
> si no cabe, 409 y no se guarda nada. Detalle en [[paquete-cerrado]].

## La liga pública de la propuesta

`propuestas.token_publico` habilita `/p/[id]` sin sesión. El cliente puede
**aceptar** desde ahí, y eso se registra como medio-contrato:
`aceptado_en`, `aceptado_por`, `aceptado_ip` (`db/schema.sql:358-360`).

El tenant de esas peticiones lo resuelve Postgres con
`propuesta_tenant_por_token()`, nunca el cliente. Ver [[multi-tenancy-y-rls]].

**DASH-REF (26/10).** `armarPropuesta` devuelve además `aprobadaEn`,
`rechazadaEn` y `vendedorId` (de `usuario_id`), que el Dashboard usa para lo
ganado en el mes y por vendedor ([[03-Frontend/dashboard-inicio]]). La liga
pública arma su respuesta **campo por campo** en `obtenerPropuestaPublica`, así
que no los lleva; lo fija la sección DASH-REF de
`lib/test/vendedor-en-propuesta.e2e.test.ts`.

## Creativos

Un creativo puede ser **imagen** o **código HTML** (`creatividades.codigo`).

> [!danger] 2026-09-30 · subir una imagen fallaba con casi cualquier foto
> El dueño: *«en campaña está el error de fetch para subir imágenes»*. Las dos
> pantallas que suben imágenes (Creativos y la ficha de campaña) la envuelven
> con `imagenAHtml()` —el player DOOH necesita HTML adaptable— y la envoltura
> lleva la imagen **dos veces** en base64 (fondo difuminado y frente). Viaja por
> `codigo`, cuyo límite era 2 MB: la foto más grande que entraba rondaba los
> **700 KB**, aunque la pantalla prometía 5 MB. Y en producción nginx corta en
> **12 MB** (`client_max_body_size 12M`): una de 5 MB envuelta (~14 MB) moría
> antes de llegar a la app, como un error de red.
>
> **Ahora** (`creativos-controller.ts`): si el HTML es EXACTAMENTE la envoltura
> de la app —se regenera con `imagenAHtml()` y se compara byte a byte—, la
> imagen de dentro se valida **como imagen** (tipo real por magic bytes) con
> tope `IMAGEN_CREATIVO_MAX_MB` = **4 MB** (`lib/creativo-html.ts`), y el HTML
> puede llegar a 11 MB, por debajo de nginx. Un HTML escrito a mano, o una
> envoltura retocada, sigue con 2 MB. Las dos pantallas avisan con el mismo
> tope. Pruebas: `lib/server/creativos-imagen-envuelta.test.ts`.

> [!note] 2026-09-30 · la pantalla de Creativos es solo de pantallas DIGITALES
> Pedido del dueño: *«en creativos no deben de salir ninguna campaña de
> pantalla fija»*. `soloDigitales()` (`lib/creativos-digitales.ts`, con
> pruebas): digital es `tipoMedio === 'PANTALLA_DIGITAL'` —la regla de
> `esDigital()` en `lib/data/derive.ts`—, NO `spotsReservados != null` (una
> digital sin slots capturados lo tiene a null). Una campaña toda fija no sale;
> una mixta sale con solo sus reservas digitales; una sin reservas se queda. El
> creativo de una lona se sigue gestionando desde la ficha de su campaña.

> [!warning] Tres formas de guardar lo mismo conviven en los datos reales
> La UI decidía si un creativo era código o imagen **mirando el principio del
> archivo**. Al dejar de mandar el arte en el payload, eso dejó de funcionar y
> aparecieron tres representaciones distintas; ocho creativos se habrían dejado
> de ver. Ahora la decisión se toma por el **tipo declarado**
> (`docs/Registro_Cambios.md`, entrada del 06/08). `lib/creativo-html.ts` tiene
> las dos mitades de la convención — `imagenAHtml()` y `imagenDeHtml()` — juntas
> a propósito.

El **reparto** a todas las pantallas está en `lib/reparto-creativos.ts` (puro,
con tests) y se invoca desde `POST /api/campanas/[id]/creativos/repartir`.

### «Actualizar campaña» (ACT-CAMP, 18/11)

Pedido del dueño: cambiar los creativos de una campaña **ya publicada** costaba
cuatro sitios —subir en la ficha, aprobar en Creativos, borrar uno por uno en
Validación y «Volver a publicar»—. Ahora es una ventana desde la ficha
(`components/demo/campanas/ActualizarCampana.tsx`): cada creativo de antes se
marca **Conservar** o **Eliminar**, se suben nuevos (varias imágenes o código)
con vista previa, cada uno con **«¿Apruebas este creativo?»**, y un botón hace
todo y manda a DOOHmain.

- **Sin endpoint nuevo, a propósito.** Cada paso reusa la ruta de siempre con sus
  guardas: `POST /api/creatividades`, `DELETE /api/creatividades/[id]` (retira
  de DOOHmain antes de borrar), `PATCH …` (aprueba y autoasigna la rotación) y
  `POST /api/campanas/[id]/reintentar-publicacion`.
- **El orden es lo que hace que funcione** (`lib/actualizar-campana.ts`, con
  pruebas que lo fijan y una mutación que lo comprueba): **subir → eliminar →
  aprobar → publicar**. Subir primero, para que un archivo que falla no deje nada
  borrado. Eliminar **antes** de aprobar, porque la autoasignación llena con
  todos los aprobados los spots que quedaron VACÍOS: así el nuevo entra en las
  pantallas del que se fue. Al revés, un spot ajustado a mano se quedaría vacío
  y la republicación lo rechazaría. Al primer fallo se para y se dice qué quedó
  hecho.
- **No deja la campaña sin ningún aprobado** (`revisarPlan`): las pantallas se
  quedarían a oscuras, y se sabría solo después de borrar.
- **Solo aparece con la publicación APROBADA** y en campañas digitales. Una que
  aún no sale al aire sigue su camino (enviar al dominio → aprobar).

> [!important] Aprobar en la ficha es solo de Dueño y Administrador (18/11)
> `puedeAprobarEnCampana()` (`lib/roles.ts`). Cubre «¿Apruebas este
> creativo?» de la ventana y **Aprobar / Rechazar la publicación**. La de la
> publicación tiene puerta en el servidor: `POST /api/campanas/[id]/validar`
> responde **403** a cualquier otro rol aunque tenga `comercial.crear`
> (e2e `lib/test/aprobar-en-campana.e2e.test.ts`).
>
> **SOLO la ficha, aclarado por el dueño el mismo día:** «los demás perfiles se
> deben de quedar igual». `PATCH /api/creatividades/[id]` **no** usa la regla y
> la pantalla Creativos sigue dejando aprobar a quien tiene `comercial.crear`;
> la misma e2e comprueba que un Vendedor sigue aprobando ahí, para que nadie
> «complete» la regla por error. Un Vendedor puede usar «Actualizar campaña»:
> lo que sube queda pendiente.

## Qué se vendió, no solo cuánto — `unidad`, `cantidad` y `spots_por_dia`

`propuesta_items` y `reservas` guardan CÓMO se contrató desde
`20260721_propuesta_unidad_spots.sql`: `unidad` (mensual · catorcenal · semanal ·
diaria · spot · hora · cpm), `cantidad`, `tarifa_unitaria` y `spots_por_dia`.
Desde el 07/10 «Por spot» se lee **CPS · costo por salida** y su cantidad
**salidas**; la clave guardada sigue siendo `spot`.

Se pueden vender **50 spots** —en Propuestas eliges «Por spot», tecleas 50 y el
precio sale `tarifa_spot × 50`, recalculado en el servidor— y hasta el
**2026-09-28** ese 50 **moría en la base**: el detalle de la propuesta enseñaba
sitio, renta y precio, `rowToReserva` no exponía los cuatro campos y la ficha de
campaña pintaba `{precio}/mes` para TODA reserva, incluidas las vendidas por
spot. Un importe sin su unidad no dice nada: «$60,000» puede ser un mes o
cincuenta spots.

> [!danger] `cantidad` y `spots_por_dia` son DOS NÚMEROS DISTINTOS
> - **`cantidad`** → cuántas unidades se contratan. Es lo que MULTIPLICA la
>   tarifa. Es **precio**.
> - **`spots_por_dia`** → cuántas veces al día se muestra la pieza. Es
>   **programación**, y no entra en ningún precio.
>
> Confundirlos fue **DATA-02** (auditoría del 26/08): se escribía el mismo valor
> en las dos columnas, así que una propuesta mensual normal dejaba
> `spots_reservados` en `null` y `reparto-creativos.ts:56-72` (`asignacionDePantalla`) leía ese null como
> «es una lona» — una pantalla digital repartida como si fuera impresa. El
> arreglo de la ESCRITURA vive en `campanas-repo.ts` (inserción desde propuesta);
> el de la LECTURA es de hoy.

Y hay un **tercero** que se confunde con los dos: **`spots_reservados`** son los
SLOTS que la reserva retiene, que tampoco es ninguno de los otros.

### Cómo se etiquetan, y por qué con vocabularios distintos

Los textos los arma `lib/periodos.ts`, que es puro y **sí se prueba** — sin jsdom,
una decisión escrita dentro de un `.tsx` no la ve nadie:

| Función | Da | Dónde |
|---|---|---|
| `etiquetaCantidad(unidad, cantidad)` | `50 spots` · `1 mes` | el QUÉ, sin precio |
| `resumenContratacion({unidad, cantidad, tarifaUnitaria})` | `50 spots × $ 1,200.00` | detalle de propuesta |
| `resumenReserva({unidad, cantidad, precio})` | `50 spots · $ 54,000.00` | ficha de campaña |
| `etiquetaFrecuencia(spotsPorDia)` | `12 pases al día`, o `null` | debajo, en las dos |

**«Pases al día» y no «spots»**, deliberadamente: es lo único que impide que
«50 spots» y «12 spots» convivan en la misma ficha significando cosas distintas.

> [!warning] En la CAMPAÑA la multiplicación ya no cuadra, y por eso hay dos funciones
> En `propuesta_items` el precio **es** `tarifa_unitaria × cantidad`
> (`periodos.ts` → `precioItem`), así que escribir la multiplicación cuadra con
> el importe de al lado.
>
> En `reservas` **no**: la reserva nacida de una propuesta guarda el **neto**
> —`lista × (1−descuento) × (1−comisión)`— mientras `tarifa_unitaria` se copió
> tal cual de la propuesta, que es la de **lista**. Un «50 spots × $ 1,200.00»
> junto a «$ 54,000.00» enseñaría una cuenta que no da, y se leería como un
> defecto del sistema cuando es el descuento haciendo su trabajo. `resumenReserva`
> pone un `·` y no un `×`, y hay una prueba que lo vigila.

**Sin capturar no se pinta**: `tarifaUnitaria` en 0 y `spotsPorDia` en `null` o 0
se omiten. Un «× $ 0.00» afirma que la unidad es gratis; un «0 pases al día»
afirma que la pieza no sale nunca. Y `spots_por_dia` está en NULL en toda la
producción de hoy.

**Fuera de alcance:** los conceptos en la factura. Sigue siendo **un importe
único sin desglose**; darle conceptos es tabla nueva, migración y dinero.

## Los meses son de CALENDARIO (02/10)

Decisión del dueño, a raíz de «elijo mes 2 y se los resta en vez de sumar» en
Nueva propuesta. Hasta el 2026-10-02 `lib/periodos.ts` contaba **1 mes = 30
días** en DOS sitios a la vez:

- `fechaFinDesde` (la fecha «Hasta» de «Duración de la campaña»): 05/10 + 2 meses
  terminaba el **03/12**. El día de fin retrocedía con cada mes, y eso es lo que
  el dueño leyó como una resta.
- `periodosEnRango` (los meses que se cobran): días ÷ 30 **hacia arriba**, así que
  01/10–31/10 (31 días) se cobraba como **2 meses**, y 01/11–30/04 como 7.

Ahora las dos usan `finDeMeses`: un mes acaba el día anterior al mismo número de
día del mes siguiente (05/10 → 04/11), y si ese día no existe, el último del mes
(31/01 + 1 → 28/02). Cambian **juntas** a propósito: si solo cambiara la fecha,
05/10–04/12 (61 días) se habría seguido cobrando como 3 meses. Semanas (7),
catorcenas (14) y días no cambian. Las fechas se tratan como texto en UTC, sin
hora local.

**Efecto en dinero:** solo para propuestas NUEVAS —las guardadas tienen su
`cantidad` escrita—. Un rango de calendario completo deja de cobrar un mes de
más. Pruebas: `lib/periodos.meses.test.ts` (rojo con la regla de 30 días); y
`propuestas-volumen.test.ts`, que afirmaba «181 días = 7 meses» para
noviembre–abril, ahora dice 6.

## La franja CONTRATADA y la PROGRAMADA no son la misma (PROG-01, 30/09)

`reservas.franja_id` es lo **vendido**: se hereda del ítem al generar la
campaña y **no se elige aquí**. `campanas.franja_programada_id` es en qué
horario **se transmite**, y la escribe solo
`PUT /api/campanas/franja-programada` (`comercial.aprobar`, en bloque y atómico).
Programar no toca precio, snapshot ni reservas; si difiere de lo contratado,
se **avisa** y no se bloquea — **decidido por el dueño el 29/10: solo avisar**.
En la ficha lo enseña `FranjaProgramadaCampana`, montado con una línea bajo el
Pipeline. Está en `main` desde `16c4d367` (antes decía «sin fusionar»,
comprobado el 29/10). Detalle completo en [[rejilla-franja-y-temporada]].

## El cupón aplicado necesita aprobación (COD-03, 30/09)

Todo código promocional aplicado a una propuesta nace **PENDIENTE**
(`propuestas.codigo_estado`). Mientras lo esté:

- la **liga pública** no lo enseña —ni la línea ni el total con él— porque
  `obtenerPropuestaPublica` filtra la fila con `filaParaCliente` antes de armar;
- el cliente **puede aceptar**, y acepta **sin** cupón: la aceptación lo quita y
  devuelve su uso dentro de su transacción, antes del snapshot;
- **no se puede aprobar por dentro** (`cambiarEstatusPropuesta` → 409
  «Primero aprueba o rechaza el código promocional»);
- por dentro, los importes lo **siguen contando** y la lista marca «Cupón
  pendiente».

Lo decide `POST /api/propuestas/[id]/codigo/decision` con `comercial.aprobar`
(los cuatro roles de mando, no el VENDEDOR). Y aplicar un cupón a una
**RECHAZADA** la devuelve a **BORRADOR**. Decisiones y reglas derivadas en
[[codigo-promocional]] §8.

## La tarifa la calcula el servidor; solo un gerente la cambia (PRECIO-01, 01/10)

Decisión del dueño del 2026-10-01: «en propuestas aparte de ser calculado el
gerente será el único que podrá poner otro precio diferente al de la tarifa e
igual usuarios superiores». **Cierra el hallazgo B40 para la tarifa BASE**:
hasta ese día `propuestas-controller.ts` copiaba la `tarifaUnitaria` que
mandaba el navegador y se podía cerrar un prime a 1 peso con un `curl`.

- **Una sola cuenta para los dos lados.** `lib/tarifa-calculada.ts`
  (`modalidadesDeSitio`, `tarifaCalculada`) es la regla que vivía en
  `propuestas/page.tsx` (`tarifaDe`), movida sin tocar una coma. La pantalla y
  el servidor la llaman igual; `tarifa-calculada.test.ts` la compara contra una
  copia literal de la regla vieja en una matriz unidad × franja × fecha.
- **El servidor la recalcula** en `crearPropuestaCtrl` con los datos de ESTA
  organización (`lib/server/tarifas-repo.ts`: pantallas, `sitio_modalidades`,
  `sitio_tarifas` y temporadas activas, bajo RLS **y** con `and tenant_id`).
  *(2026-10-29, B43: el congelado del snapshot usa también estas dos piezas
  —`datosParaTarifar`, que acepta el tenant de la liga pública, y
  `tarifaCalculada().temporadaQuePuso`— para nombrar la temporada solo si fue
  la que puso el precio; ver [[rejilla-franja-y-temporada]].)*
  Compara **al centavo** (`centavos`) y decide con `decidirPrecioItem`:

| Precio enviado | Sin `comercial.aprobar` (VENDEDOR) | Con `comercial.aprobar` (GERENTE_VENTAS y superiores) |
|---|---|---|
| = tarifa calculada | 201, `precio_ajustado_por` null | 201, `precio_ajustado_por` null |
| ≠ tarifa calculada | **403** «Solo un gerente o superior puede cambiar la tarifa de una pantalla.» — no se guarda NADA | 201, `tarifa_calculada` + `precio_ajustado_por` = la sesión, y una línea en Actividad |
| pantalla sin tarifa (0, unidad que no ofrece, pantalla de otra organización) | **403** «…Pide a un gerente o superior que le ponga precio.» | 201, `tarifa_calculada` null, ajuste anotado |

- **403 y no 409**: reintentar lo mismo daría lo mismo; no es un conflicto de
  estado sino una acción que a esa persona no le toca. Mismo código que decidir
  un cupón sin el permiso.
- **El único camino que escribe precios de línea es `POST /api/propuestas`**
  (`crearPropuesta`). Ni `PATCH /api/propuestas/[id]` (descuento, nombre,
  notas), ni `PATCH /api/propuestas/items/[id]` (solo `aprobado`), ni la
  renegociación (sube versión por el descuento), ni el paquete (sustituye el
  bruto, no toca líneas) reescriben `precio` ni `tarifa_unitaria`.
- **Quién ajustó sale de la sesión**, nunca del cuerpo: el controller marca
  `precioAjustado: true` y el repo estampa `usuarioActual().id`, el mismo
  candado que el vendedor de VEND-01 (`PropuestaInput` sigue sin campo de
  usuario).
- **El cliente ve solo el precio final.** `obtenerPropuestaPublica` arma su
  objeto campo por campo y no copia `tarifaCalculada` ni
  `precioAjustadoPor*`; la e2e lo comprueba sobre el JSON crudo.
- **El detalle interno** (`/propuestas/[id]`) enseña «Tarifa calculada $X ·
  ajustada por {nombre}» en la línea ajustada. En la alta, el campo de tarifa
  solo es editable con `usePuede('comercial','aprobar')`; para el vendedor es
  texto.
- **Lo que no cambia**: volumen, descuento comercial, cupón, paquete y snapshot
  se componen encima del precio de la línea igual que antes.
- **Lo histórico** queda con las dos columnas en `null`: no se rellena, porque
  la tarifa de HOY no es la de entonces.

Columnas en [[esquema]] · migración `20261006_precio_ajustado_por_gerente.sql`
en [[migraciones]] · roles en [[roles-de-venta]].

## La cantidad de spots también la calcula el servidor (ADR 0042, 01/10)

Una línea de pantalla **digital** vendida **por spot** puede traer los
parámetros de la calculadora: `espaciosComprados`, `horasDia`, `roadblock` y
`primaRoadblockPct`. Con ellos, `crearPropuestaCtrl` **recalcula la cantidad**
(`resolverCalculadora`, `lib/calculadora-spots.ts`) sobre el loop de ESTA
organización (`datosDelLoop`, `tarifas-repo.ts`: RLS + `and tenant_id`) y:

| Caso | Respuesta |
|---|---|
| Parámetros mal, o `cantidad` que no cuadra | **400**, con la cuenta escrita; no se guarda nada |
| Más espacios que los libres, o Roadblock sin el loop entero libre | **409** |
| Prima de Roadblock > 0 sin `comercial.aprobar` | **403** «Solo un gerente o superior puede poner prima a un Roadblock.» |
| Prima con permiso | Se guarda; tarifa esperada = calculada × (1+prima), `tarifa_calculada` = la base sin prima, `precio_ajustado_por` = la sesión, y una línea en Actividad «… por Roadblock con prima del N %» |

- **ADR 0043 (06/10): el PRECIO de esa línea también lo pone la calculadora.**
  La tarifa esperada ya no es la modalidad `spot`: es la tarifa mensual
  repartida entre los spots del loop (`tarifaBaseCalculadora`), y el loop es la
  ocupación de hoy (`campanasActivas`) más la línea, como la calculadora HTML
  del dueño. Una pantalla sin tarifa mensual → 403 `sin-tarifa`, como PRECIO-01.
- La prima entra en la regla de PRECIO-01 por `decidirPrecioCalculadora`, que
  aplica la prima **una vez** y marca la línea como ajuste. Las líneas sin
  calculadora siguen por `decidirPrecioItem`, sin cambio.
- Con calculadora, `spots_por_dia` = los spots al día de la cuenta: lo cotizado
  y lo programado en el CMS son el mismo número.
- **Al generar la campaña**, `spots_reservados` = `espacios_comprados` (todos en
  un Roadblock) por `spotsDeLaReserva`, acotado a lo libre como siempre. Va
  **antes** que `spots_por_dia` en `pedidos`: en una línea de calculadora ese
  campo vale cientos (los pases al día) y retendría cientos de slots.
- El volumen se resuelve sobre la cantidad de la calculadora, como sobre
  cualquier otra; la prima va dentro de la tarifa unitaria, así que el volumen
  y la prima conmutan (son dos factores) salvo el redondeo al peso.
- La liga pública no lleva ninguno de los cuatro campos.

Detalle y decisiones en [[calculadora-de-spots]].

## Tablero de propuestas por periodo (PROP-PER, 06/10)

Arriba de la lista de Propuestas, con el mismo selector que Finanzas (este mes,
mes pasado, trimestre, trimestre pasado, año, rango): **generadas**,
**aprobadas** (y su venta), **rechazadas**, **tasa de cierre**, **ganancia** y
**ganancia por aprobada**, el desglose **por vendedor** y las aprobadas del
periodo de mayor a menor ganancia.

- **Cada cosa por su fecha.** Generada por `creado_en`, aprobada por
  `aprobada_en`, rechazada por `rechazada_en`: columnas nuevas
  (`20261009_propuestas_fechas_estatus.sql`) que pone `cambiarEstatusPropuesta`
  y la aceptación por la liga. Cambiar de estatus borra la fecha del que se
  deja. Las aprobadas viejas se fecharon con `snapshot_en` (se congela al
  aprobar); **las rechazadas viejas quedan sin fecha** y no caen en ningún
  periodo.
- **Ganancia = venta − renta de las pantallas** (decisión del dueño). Venta =
  `snapshot_economico.neto` (sin IVA, después de comisión). Renta = la del
  **contrato** vigente de cada pantalla aprobada (`rentaAtribuidaPorSitio`, la
  misma que `margenCampana` y los reportes) por sus meses de calendario
  (`periodosEnRango('mensual')`). Una pantalla sin contrato deja la propuesta
  **sin costo**: cuenta en la venta, no en la ganancia, y la pantalla lo avisa.
- **Quién ve qué.** El tablero pide `comercial.ver`; el costo y la ganancia,
  además `finanzas.ver` (Dueño, Administrador, Director comercial). A un
  Gerente o Vendedor no le llegan del servidor. **Y desde el 17/11
  (CONTEO-DIA), quien no tiene `comercial.aprobar` —el vendedor— ve solo SUS
  propuestas, en las filas y en los totales**: la misma regla que el conteo
  diario ([[conteo-campanas-por-dia]]), con el filtro sacado de la sesión.
  Antes veía el «por vendedor» del equipo entero.

Las cuentas, puras, en `lib/propuestas-periodo.ts`; la ruta,
`GET /api/propuestas/resumen`. Cobertura: `lib/propuestas-periodo.test.ts`
(con 4 mutantes muertos) y `lib/test/propuestas-tablero.e2e.test.ts` (fechas
al aprobar/rechazar —con un mutante contra build reconstruido—, renta del
contrato, permisos, migración).

### Prospectos nuevos en el Resumen (19/11)

Pedido del dueño: que en **Propuestas → Resumen** se vean los prospectos
nuevos. La misma ruta trae ahora `prospectosNuevos: { dias, total, lista }`
(sin ruta nueva ni migración):

- **Criterio** (`lib/prospectos-nuevos.ts`): prospectos de tipo **CLIENTE**
  (los de la pestaña Prospectos) dados de alta en los **últimos 7 días**
  (`DIAS_NUEVO`), más recientes primero, **6 como máximo** (`MAX_NUEVOS`) y el
  total para «y N más». Fuera PERDIDO y RECHAZADO, como en Seguimiento. No
  depende del periodo elegido en el tablero.
- **Quién ve qué**: el MISMO `soloDe` del Resumen (`soloDePropuestas`,
  `comercial.aprobar`). El SQL está en `filasProspectosNuevos`
  (`propuestas-resumen-repo.ts`), con `q`, `tenant_id = $1` y el tenant
  también en el `join` a `usuarios`; tope de 50 filas por peso.
- **Cada tarjeta**: etiqueta «Nuevo», nombre, razón social, etapa, vendedor,
  «hace N días» y el contacto (nombre, teléfono o correo) si existe. Abre
  `/propuestas?vista=prospectos&prospecto=<id>`, el panel del prospecto.
  **No hay campo «origen»** en `prospectos`: no se enseña.
- **Siempre desplegado** (pedido del 19/11): el Resumen ya no tiene nada que
  se pliegue. `TableroPropuestas` dejó `CardColapsable` (abría plegado y
  recordaba `propuestas.resumen` en `localStorage`) por una `Card` fija; un
  `propuestas.resumen` guardado de antes simplemente se ignora. Las demás
  pantallas siguen con su plegado.

Cobertura: `lib/prospectos-nuevos.test.ts` y
`lib/test/prospectos-nuevos.e2e.test.ts` (el vendedor no recibe los del
otro, ni viejos, perdidos, predios ni de otra organización; rojo demostrado
pasando `null` como `soloDe` contra build reconstruido).

## CPS, CPM y el folio de venta (07/10)

Pedido de ventas del 06/10: «cps y cpm» y «asociar el id con el no. de venta; si
se alarga la campaña, añadir un .1». Decisiones del dueño, el 07/10:

- **CPS es «Por spot» renombrado**, no una unidad nueva. Solo cambia lo que se
  lee (`lib/periodos.ts`, `UNIDADES`): «CPS · costo por salida», «50 salidas».
  La clave `spot` se queda porque es la que guardan las propuestas, reservas y
  tarifas de antes; cambiarla les habría cambiado el significado sin migrarlas.
- **CPM es una unidad nueva, `cpm`, y su cantidad son MILLARES de impactos**,
  que captura quien vende. 85 por millar × 2 500 millares (2.5 millones de
  impactos) = 212 500. Se eligió millares y no impactos para que el importe
  siga siendo `tarifa × cantidad` en todas partes —volumen, snapshot, PDF,
  reserva—: con impactos habría que dividir entre 1000 en cada sitio que
  multiplica, y el que se olvidara cobraría mil veces de más. La pantalla
  escribe al lado a cuántos impactos equivale lo tecleado. Como la unidad es
  texto libre en la base, **no hizo falta migración**.
- CPM se publica como modalidad **solo en digitales**, igual que spot y hora
  (`lib/modalidades.ts`): una fija sigue vendiéndose por periodo. Su tarifa
  sale de la modalidad `cpm` de la pantalla; sin ella, solo un gerente le pone
  precio (la regla de PRECIO-01, sin cambios).
- Las unidades de cantidad manual están en UNA lista, `esCantidadManual()`.
  Antes eran tres comparaciones sueltas `spot || hora`, y añadir CPM a dos de
  las tres habría derivado sus millares de las fechas en la tercera.

> [!danger] 2026-11-05 · H1 · la cantidad manual se guardaba DISTINTA de la tecleada (publicado en la v0.12.6)
> En el campo de la cantidad de una línea (spots, horas o millares de CPM),
> «1.500» tecleado en español se guardaba como **100**; en italiano «1,500»
> como 100, «2.5» como 25 y «1.5000» como 15 000. Sin aviso: el campo de la
> fila va con `mostrarError={false}`. Y la cantidad multiplica la tarifa: en
> CPM, un ×10 cobra diez veces más.
>
> **El mecanismo.** La página hacía `if (lectura.ok) guardar(...)`: lo que no
> se entendía no cambiaba nada y se quedaba la ÚLTIMA CANTIDAD BUENA. Eso rompe
> el contrato de `CampoCifra` (lo ilegible llega como `'NaN'` y el formulario
> bloquea con él), y el campo, al ver que el formulario guardaba otra cosa,
> **repintaba esa cifra a media escritura**: el separador desaparecía y las
> cifras siguientes se pegaban. Lo mismo al borrar: «5 → borrar → 8» daba 18,
> porque el vacío volvía a 1 y se repintaba.
>
> **El arreglo** (`lib/cantidad-propuesta.ts`): lo que no es una cantidad
> (ilegible o vacío) se guarda TAL CUAL en `cantidadCruda` y se le devuelve al
> campo, que entonces no repinta; `errCifras` bloquea «Crear propuesta» con
> «la cantidad no se entiende». Cambiar la unidad o encender la calculadora
> descarta lo ilegible, porque el campo desaparece.
>
> **Cómo se prueba sin DOM:** `lib/test/sesion-campo-cifra.ts` reproduce el
> bucle campo↔formulario con las funciones REALES de `captura-cifra.ts`, en el
> orden de `CampoCifra.tsx` (su efecto de resincronización incluido), y cuenta
> los repintados sobre algo ilegible. Lo usan `cantidad-propuesta.test.ts` y
> `slots-reserva.test.ts`, cada una con 9000 sesiones al azar en es/en/it. Si
> cambia ese efecto, el espejo tiene que cambiar con él.
> Recorrido en el navegador real: «1.500» se queda en rojo con el botón
> bloqueado, «1,500» guarda **1500.00** en `propuesta_items.cantidad`.
>
> **Y su gemelo en la reserva (B93, arreglado el mismo día):** los slots por
> pantalla digital de `ReservaDialog` caían a 0 cuando no se entendían
> (`Number(crudo) || 0`), y el campo repintaba ese 0 a media escritura. Ahora
> van por `lib/slots-reserva.ts` con la misma regla: lo ilegible o vacío se
> queda a la vista y bloquea «Reservar (tentativa)» con «los slots no se
> entienden». Lo que no cambia, a propósito: una cifra válida por encima de
> los disponibles se acota a ellos y se ve. Recorrido en el navegador: «1.5»
> en rojo con el botón bloqueado, y 4 → `reservas.spots_reservados = 4`.
- **El folio de la campaña es el de su propuesta** (`campanas-repo.ts`,
  `generarCampanaDesdePropuesta`). No choca: `propuestas.folio` es único y una
  propuesta da una sola campaña. Una campaña creada sin propuesta conserva su
  folio propio (`folioCampana`).
- **Extender le suma un tramo** en el MISMO `update` que alarga la fecha,
  calculado por la base con la fecha que la fila tiene al escribir. Repetir la
  misma fecha no sube el tramo (y desde EXT-CONTRATO, 29/10, se rechaza con
  400). La bitácora deja «Extendió campaña PR-2026-0042.1 hasta 2026-12-31 con
  contrato»: leídas en orden, las entradas dicen qué cubre cada tramo.
- **Lo que apareció al hacerlo:** `extenderCampana` leía la fecha y escribía en
  dos pasos, así que dos extensiones a la vez podían **acortar** la campaña (la
  de 60 días pisando a la de 90). El `update` ahora exige `fecha_fin <= nueva`;
  si otra la llevó más lejos, responde **409** y no toca las reservas.
- **La lista del CMS lleva el folio SIN tramo** (`folioBase`, en
  `doohmain.ts`): una campaña extendida sigue siendo la misma lista en el
  reproductor, no una nueva junto a la vieja.

Probado en `lib/periodos.cps-cpm.test.ts`, `lib/folio-venta.test.ts`,
`lib/server/propuestas-precio.test.ts`,
`lib/server/campanas-repo.extender.test.ts` y, contra Postgres,
`lib/test/folio-venta-cpm.e2e.test.ts` (folio heredado, .1/.2, la carrera, la
bitácora, CPM hasta la reserva y CPM rechazado en una fija). Ocho mutantes,
todos muertos; el del folio heredado, contra build reconstruido.

## Cómo se ven la lista y la ficha de campaña (rediseño del 26/10)

Solo presentación, con el lenguaje del Dashboard (`inicio/page.tsx`). Ningún
dato nuevo: todo sale de los hooks que las pantallas ya usaban.

**Lista `/campanas`.** Abre con cuatro indicadores (`IndicadoresCampanas`):
activas, por validar publicación, listas para facturar (candado abierto y ni
completada ni cancelada) y contratado vigente (suma de `presupuestoBruto` de las
activas; **«—» si ninguna tiene presupuesto**, nunca $0). La cola «Por validar»
enseña 5 y «Ver todas (N)». El filtro de estado dice cuántas hay en cada uno.
Cada tarjeta lleva la etapa en un chip («Confirmada · 2/9») y el candado
**con texto** («Lista para facturar»); la línea «Etapa actual» sobre el pipeline
se quitó porque repetía el chip. El presupuesto que falta es «—» con su motivo
en `title`. `useVistaCampanas` (compacta, minimizar, ocultar) no cambió de
significado.

**Ficha `/campanas/[id]`.** Bajo el encabezado, una franja (`ResumenCampana`)
con total, margen, % entregado, candado, OT abiertas de N y evidencias (solo si
hay medio fijo). Es componente aparte y entra en la página con **una línea**,
porque otra rama (la «Validación de publicación» siempre abierta, decisión del
23/10) toca el mismo archivo. Las listas de Imprenta y OT de sus secciones son
`ListasCampana` (`divide-y`, fecha compromiso y «Vencida» con `estadoSLAOT`,
«Ver todas (N)» pasadas 5). `CandadoPanel` ya no pinta borde ni título propios
—vive dentro de la sección «Candado de facturación», que los pone— y dice «se
abre cuando se cumplen estas condiciones» en vez de «las tres». Las migas: en
escritorio solo `Breadcrumbs`; el «← volver» queda para el teléfono.

**`/creativos`.** Cuatro indicadores (por aprobar, aprobados, rechazados, spots
sin creativo). Si hay campañas pero **ninguna digital**, el vacío lo dice y manda
a Imprenta, en vez de pedir que se reserven sitios. El estado de cada creativo es
el mismo chip (`StatusBadge` + `CREATIVIDAD_TONO`) que en la ficha, con el motivo
del rechazo a la vista; las acciones caben en una fila (Reemplazar y Eliminar
como iconos con `aria-label`); los spots son una lista con la pastilla «Sin
creativo». El vacío con filtro trae «Limpiar filtros».

> [!warning] Las clases `border-warning/40`, `bg-warning/10` y similares NO existen
> Los colores del tema son `var(--warning)` sin canales, y Tailwind 3 no sabe
> aplicarles opacidad: esas clases **no se generan** (medido en
> `.next/static/css` el 26/10: cero apariciones). Para un tinte se usan los
> `*-soft` (`bg-warning-soft`, `bg-success-soft`, `bg-error-soft`).

## Lo tentativo es lo que está en una propuesta abierta (TENT-PROP, 26/10)

> [!important] Regla del dueño, 2026-10-26
> «Lo tentativo debe ser un spot o una pantalla fija que está en veremos en una
> propuesta, es decir, solo es propuesta: aún no está aprobada ni creada la
> campaña.» Y **solo avisa**: una pantalla en propuesta se puede seguir
> cotizando y vendiendo a otro cliente; varias propuestas pueden competir por
> ella. Bloquea solo lo confirmado.

**Antes** «tentativo» era un estado de la reserva (`TENTATIVA`, con caducidad de
7 días y botones Confirmar/Extender en Comercial). **Ningún flujo lo creaba**:
reservar desde Comercial y generar la campaña insertan `CONFIRMADA`
(`campanas-repo.ts`). Solo nacían tentativas por el `default 'TENTATIVA'` de la
columna, y aun así el motor de Reportes las contaba como ingreso mientras la
ocupación del Dashboard no.

**Ahora:**

- La regla vive una vez en `apps/web/lib/data/en-propuesta.ts`
  (`itemsEnPropuesta`, `enPropuestaEntre`, `agruparPorPropuesta`): ítems de
  propuestas en `BORRADOR` o `ENVIADA`, con folio, cliente, fechas y, en una
  digital, los spots pedidos (`espacios_comprados ?? spots_por_dia`, la misma
  precedencia con la que una aprobada reserva slots).
- Disponibilidad: cada celda trae `enPropuesta` (no cambia `estado` ni los
  conteos). Una libre que alguien pide sale «En propuesta» en ámbar punteado.
- Comercial: la tarjeta «Reservas tentativas» pasó a «En propuesta» (una fila
  por propuesta abierta con algo por delante, con enlace a la propuesta). El
  indicador «Tentativas por confirmar» pasó a «En propuesta».
  **20/11: la lista se quitó** a pedido del dueño (las propuestas se consultan
  en Propuestas); queda solo el indicador con la cifra
  (`app/(app)/(shell)/comercial/page.tsx`, prueba en `pantallas-comercial.test.ts`).
- Ficha del sitio: el calendario pinta en ámbar los rangos de propuestas
  abiertas.
- Dashboard: el pin ámbar es «en propuesta hoy», y un hueco avisa los folios que
  piden la cara.
- Reportes: solo `CONFIRMADA` es venta (`cuentaComoVenta`, `lib/data/reportes.ts`).
- `20261026_reserva_estatus_por_omision.sql`: la columna nace `CONFIRMADA` por
  omisión. No toca filas ni el enum.
- `sitios.estatus_comercial = 'RESERVADO'` **no es tentativo**: lo pone el
  servidor al generar la campaña, «hasta la OC». Su etiqueta pasó de «Reservado ·
  tentativo» a «Reservado · sin OC».

> [!note] «Extender campaña» quedó sin entrada en la interfaz (26/10) — resuelto el 29/10
> El diálogo vivía en la tarjeta de tentativas, que solo aparecía con reservas
> TENTATIVA, así que **ya era inalcanzable**. El dueño decidió el 29/10 dónde
> ofrecerlo y con qué condición: ver la sección siguiente.

## Extender solo con contrato nuevo (EXT-CONTRATO, 29/10)

Regla del dueño: **una campaña no se extiende sin un contrato nuevo.** Es ROJO
R4 (cambia la fecha fin y lo que se factura) y R3 (tabla nueva), los dos
aprobados por el dueño el 29/10.

- **El contrato es obligatorio en el mismo paso.** `POST
  /api/campanas/[id]/extender` pide `{ fechaFin, contratoUrl }`. Sin
  `contratoUrl` (o vacío) responde **422** «Para extender la campaña adjunta el
  contrato firmado de la extensión», con su traducción en
  `lib/i18n/errores-servidor.ts`. El archivo pasa por el mismo validador que el
  contrato del cliente (`LIMITES.contratoPdf`: PDF de hasta 10 MB, bytes
  verificados). El chequeo vive en `extenderCampanaCtrl`
  (`campanas-controller.ts`), antes de zod para que el mensaje no lleve el
  nombre del campo delante.
- **Dónde vive el contrato: `campana_extensiones`, no `campanas.contrato_url`.**
  Esa columna es UNA por campaña y `guardarContratoCampana` la sobrescribe:
  escribir ahí el de la extensión borraba el original. `acciones` es texto y
  `ordenes_compra` son OC con folio y monto (finanzas). La tabla nueva
  (`20261029_campana_extensiones.sql`) guarda una fila por extensión: folio del
  tramo que abrió, fecha de y hasta, el PDF y quién. **Solo inserción** (sin
  update ni delete para el rol de la app), RLS forzada, y `campana_id` **on
  delete restrict**: una campaña con extensiones no se puede borrar, los
  contratos no se pierden nunca (decisión del dueño).
- **Una sola transacción.** `extenderCampana` hacía tres `q()` sueltos; ahora
  lee con `for update`, escribe fecha y tramo, inserta la extensión, alarga las
  reservas y recalcula el presupuesto dentro del mismo `begin … commit`. Si algo
  falla no queda una campaña extendida (que factura más) sin su contrato.
- **La misma fecha ya no es una extensión**: antes pasaba sin subir el tramo;
  ahora es 400, porque dejaría un contrato firmado que no alarga nada. El
  `where` del update pasó de `fecha_fin <= $2` a `fecha_fin < $2`.
- **La ficha** (`campanas/[id]/page.tsx`) monta la tarjeta «Extensiones»
  (`ExtensionesCampana.tsx`): el botón «Extender campaña» (quien tiene
  `comercial:crear`, y no en una cancelada) abre `ExtenderCampanaDialog` con la
  fecha y el PDF obligatorios —la subida es la de «Contrato del cliente»: data
  URL leída en el navegador—, y debajo la lista de extensiones con su contrato,
  de `GET /api/campanas/[id]/extender` (`comercial:ver`).
- Las extensiones de antes del 29/10 no tienen fila: no pedían contrato, y su
  rastro está solo en la bitácora.

Probado en `lib/server/campanas-extender.test.ts` (422 sin contrato, vacío o
imagen; el mensaje traducido) y `lib/server/campanas-repo.extender.test.ts`
(la fila con sus datos, el orden dentro de la transacción, `for update`,
rollback sin fila en el 409). Contra Postgres, la §2b de
`lib/test/folio-venta-cpm.e2e.test.ts` (sin contrato nada cambia; con contrato
la fila y el original intacto; restrict; permisos de solo inserción) —
**escrita y no corrida aquí**: en esta máquina no hay Postgres, la corre el CI.

## Cada reserva hereda el neto de SU línea (B56, 29/10, R4 aprobado por el dueño)

Al generar la campaña de una propuesta aprobada, el precio de cada reserva sale
del neto congelado en `snapshot_economico.porSitio`. Hasta el 29/10
`generarCampanaDesdePropuesta` (`lib/server/campanas-repo.ts`) lo buscaba en un
`Map` **por pantalla**. Con la misma pantalla dos veces —dos franjas o dos
periodos— ganaba la última entrada, y **las dos reservas se cobraban con ese
neto** (prime 27 000 + madrugada 7 200 salían 7 200 + 7 200).

Ahora lo empareja `netosDelSnapshot` (`lib/neto-de-linea.ts`, puro):

- **Snapshots desde el 29/10:** por `porSitio[].itemId`, el id del ítem que
  `congelarSnapshotEconomico` guarda en cada línea. Es lo que identifica la
  línea de verdad.
- **Snapshots anteriores** (inmutables, no se reescriben): pantalla única → su
  neto, como siempre. Pantalla repetida → se desempata por `franja.id` y por la
  lista (= `precio` del ítem). Si queda un solo neto, ése; si no, `null`.
- `null` → el **cálculo de respaldo** de siempre (lista × volumen × descuento ×
  código × comisión, o la parte del paquete). **Nunca el neto de otra línea.**

Las campañas ya generadas **no se tocan**. Para encontrar las afectadas está el
diagnóstico de solo lectura `docs/datos/20261029_diagnostico_neto_linea_repetida.sql`.
Pruebas: `lib/neto-de-linea.test.ts`.

## Vigencia y condiciones (PROP-COMPLETA, 29/10)

Decisiones del dueño del 29/10. Migración
`20261029_propuestas_condiciones_vigencia_vendedor.sql`.

- **Vigencia.** `propuestas.vigente_hasta` la pone `cambiarEstatusPropuesta`
  al pasar a **ENVIADA**: el día del negocio + `config_negocio.vigencia_propuesta_dias`
  (30 por omisión, 1–365, en Administración → «Propuestas: vigencia y
  condiciones»). Una fecha vigente se respeta; **reenviar una vencida la
  renueva**. Se edita por dentro con `PATCH /api/propuestas/[id]`
  `{ vigenteHasta }` (fecha validada; no sube versión).
- **Vencida, la liga no acepta.** `aceptarPropuestaPublica` lo decide en el
  servidor (`vigente_hasta < $2::date` con `hoyDeVigencia()`), después del idempotente (una ya
  aceptada sigue diciendo que se aceptó) → `PropuestaVencidaError`, 409. **El
  último día todavía vale.** `null` = sin vigencia: todo lo enviado antes del
  29/10 se sigue aceptando como siempre. La liga y la ficha lo avisan con
  `lib/propuesta-vigencia.ts`, la misma regla.
- **Qué es «hoy» (05/11): el día de la ZONA DEL NEGOCIO**, la `TZ` del
  proceso (`app.env`, `America/Mexico_City`), con `hoyDeVigencia()`
  (`lib/propuesta-vigencia.ts`). Es la única fuente: la ficha, la liga, aceptar,
  el correo de «Enviar» y la vigencia al enviar la usan, y la base la recibe como
  parámetro — **ninguna consulta de vigencia usa `current_date`**. Antes había
  dos relojes: la base de g500 va en `Etc/UTC`, y desde las 18:00 de México una
  propuesta «válida hasta hoy» salía vigente en la liga y aceptarla daba 409
  «venció»; la enviada a las 19:00 se guardaba con un día más del que decía su
  correo. Lo fijan `lib/server/propuesta-vigencia-hora.test.ts` (base simulada
  en UTC, reloj a las 19:00 de México, y una guardia contra `current_date` en
  `propuestas-repo.ts` y `propuestas-envio.ts`) y la e2e, que ya no depende de
  la hora.
- **Si falta `TZ` (B88 · H4, 05/11).** `hoyDeVigencia()` cuenta con `Intl` y la
  zona explícita de `zonaDelNegocio()`: la `TZ` del proceso si es válida y, si
  falta o no vale, `ZONA_DEL_NEGOCIO_POR_OMISION` (`America/Mexico_City`, la de
  la plantilla `app.env.example`) con un aviso en el log una sola vez. Antes
  caía a UTC en silencio. La fecha del correo de «Enviar» la fija
  `lib/server/propuestas-envio-hora.test.ts` (B89).
- **Condiciones.** `config_negocio.condiciones_propuesta` es una PLANTILLA que
  `crearPropuesta` **copia** a `propuestas.condiciones`: cambiarla no toca las ya
  creadas. Se editan por propuesta en la ficha («Condiciones y vigencia») y
  salen en la liga pública antes del botón de aceptar. Vaciarlas las quita.
- Pruebas: `lib/propuesta-vigencia.test.ts` y
  `lib/test/propuesta-vigencia.e2e.test.ts` (incluye R2: la plantilla y los días
  de una organización no se cuelan en otra).

## El documento imprimible: «Generar PDF» (PROP-COMPLETA, 29/10)

«Generar PDF» abre `app/(app)/propuesta/[id]` en otra pestaña: fuera de
(shell), como el contrato, y se guarda como PDF desde el diálogo de impresión
(sin librería en el servidor). Se arma con la **vista del cliente**
(`obtenerPropuestaPublica(token, { conFotos: true })`): sin tarifas internas y
**sin el cupón pendiente** (COD-03). Lleva membrete, pantallas con su primera
foto, mapa (`MapView imprimible`: `preserveDrawingBuffer`, sin él el lienzo
WebGL sale en blanco), la misma escalera de importes que la liga, condiciones,
la liga con QR y el espacio de aceptación (o el sello si ya se aceptó). La liga
pública NO carga fotos (pesan). R2: el token se busca con el tenant de la
sesión; otra organización recibe 404. Pruebas en
`lib/test/propuestas-gestion.e2e.test.ts`. Revisado en el navegador el 29/10
(Chrome, `next start` contra Postgres local): foto, mapa con mosaicos, QR,
condiciones y escalera. **No se revisó la salida impresa** (vista previa de
impresión ni PDF guardado): el lienzo del mapa depende de
`preserveDrawingBuffer` y eso solo se ve imprimiendo.

## Agregar, quitar y duplicar (PROP-COMPLETA, 29/10)

- **Agregar sitios** — `POST /api/propuestas/[id]/items` → `agregarSitiosCtrl`.
  BORRADOR o ENVIADA (en ENVIADA **sube la versión**). Las líneas usan el
  periodo de la propuesta (`rangoDePropuesta`) y pasan por `prepararLineas`, la
  MISMA función del alta (franja, volumen, calculadora, tarifa del servidor y
  permiso de `comercial.aprobar`): un sitio agregado no es otra puerta para B40.
  El INSERT de la línea es uno (`insertarItem`), compartido con el alta.
- **Quitar** — `DELETE /api/propuestas/items/[id]` → `quitarItem`. Mismos
  estatus, sube versión en ENVIADA, **nunca el último sitio** (409). Con la fila
  de la propuesta bloqueada para que dos no quiten a la vez el penúltimo.
- Ni agregar ni quitar recalculan el paquete aplicado: su precio no se mueve y
  `avisoPaqueteIncompleto` avisa (PAQ-01).
- **Duplicar** — solo del lado de la pantalla: la ficha abre
  `/propuestas?duplicar=<id>` y el formulario de alta se precarga (cliente,
  agencia, comisión, periodo, notas y, por pantalla, unidad, franja,
  programación y calculadora). **No** copia tarifa manual, prima de Roadblock ni
  cupón: la copia se cotiza a la tarifa de hoy. Una pantalla repetida en la
  original entra una vez. «Agregar sitios» usa el mismo formulario
  (`?agregar=<id>`), con nombre, cliente, fechas y comisión fijos.
- Pruebas: `lib/test/propuestas-gestion.e2e.test.ts` (incluye la vendedora a
  1 peso por la puerta nueva → 403, y R2).

## Borrar un borrador (PROP-COMPLETA, 29/10 · R5 aprobado)

`DELETE /api/propuestas/[id]` → `borrarPropuestaBorrador`. **Solo BORRADOR**:
una enviada se rechaza (el cliente ya tiene la liga) y una aprobada no se toca
(409 con esa frase). En una transacción con la fila bloqueada y `estatus` en el
`delete` como segunda red. Se van por `cascade` las líneas, el canje del cupón
—y con él **el uso vuelve**: los usos son `count(*)` de `canjes_codigo`— y la
aplicación del paquete. El folio no se reutiliza (queda un hueco en la serie).
Pruebas: `lib/test/propuestas-gestion.e2e.test.ts`.

## Enviar por correo (PROP-COMPLETA, 29/10)

«Enviar» ya no es solo un cambio de estatus: abre un diálogo con el correo del
contacto del cliente y un mensaje opcional, y `POST /api/propuestas/[id]/enviar`
(`lib/server/propuestas-envio.ts`) manda **la liga, no los importes** —los
importes viven en la liga, que sabe si el cupón está pendiente y si venció—
por el canal de OPERACIÓN, con copia a quien envía. **El orden es la regla:**
primero el correo, después ENVIADA; un Resend caído da 502 y la propuesta no
cambia. Sin correo configurado solo cambia el estatus y la pantalla copia la
liga. En una ENVIADA el botón es «Reenviar» (renueva la vigencia si venció).
Pruebas: `lib/server/propuestas-envio.test.ts` (el 502 se comprobó por mutación).

## Seguimiento de la campaña en la liga del cliente (SEG-CLIENTE, 17/11)

Pedido del dueño: «la ficha de la liga de la propuesta, tipo Mercado Libre:
cuando la propuesta ya no es propuesta sino campaña, el creativo o la imprenta
seleccionado y cómo va su avance».

- **Backend en capas:** `GET /api/propuestas/publica/[id]/seguimiento` →
  `lib/server/seguimiento-publico-controller.ts` (token, «hoy» de México) →
  `lib/server/seguimiento-publico-repo.ts` (SQL bajo `qConTenant` con el
  tenant que resuelve `propuesta_tenant_por_token`, y `and tenant_id` en cada
  consulta) → regla pura `lib/seguimiento-campana.ts` (`armarSeguimiento`).
- **Seis pasos para el cliente**, NO las 13 etapas de `ETAPAS_PIPELINE`: esas
  incluyen OC, candado y facturación, que son estado interno de cobranza.
  aceptada → confirmada → material (creativo validado y/o TODAS las lonas
  impresas) → instalación (OT de montaje COMPLETADA y/o publicada en el CMS)
  → al aire (instalada y ya en fechas) → terminada. Una línea sin huecos: el
  primer paso sin cumplir es el actual y todo lo de después queda pendiente.
- **Alerta**: todo el arte rechazado (el paso de material en ámbar, sin el
  motivo). **`retrasada`**: pasó el arranque y no está al aire.
- **La imprenta oculta por omisión**: `propuestas.imprenta_visible` (migración
  `20261117_propuesta_imprenta_visible.sql`). El repo público anula
  `proveedor` en el SELECT si está apagada. La enciende el vendedor creador o
  un superior: `GET·PATCH /api/propuestas/[id]/imprenta-visible`
  (`imprenta-visible-controller.ts` → `imprenta-visible-repo.ts`), con la
  regla `puedeCambiarImprentaVisible` y el interruptor
  `components/demo/propuestas/ImprentaVisibleCliente.tsx` en la ficha.
  **18/11:** las dos rutas llaman a `siNoEsSuya` antes que nada (ADR 0051):
  una propuesta de otro vendedor es 404 al leer y al cambiar. Al integrarse
  con el CRM contestaban 200 y 403, que delataban que existía
  (`seguimiento-campana.e2e.test.ts`, caso «otro VENDEDOR»).
- **18/11:** la línea de pasos de la liga es horizontal (pedido del dueño);
  la regla de los pasos no cambió. Detalle en la UI pública.
- UI pública: [[03-Frontend/paginas-publicas]].

## El cliente manda su creativo desde la liga (ENVIO-CLIENTE, 18/11)

Pedido del dueño (18/11): «de la liga se pueda subir el creativo que veremos
desde la pantalla de Campañas, y obvio no se puede aprobar más que por los
perfiles seleccionados». Y el mismo día, al ver la primera propuesta: «el subir
el creativo no debe de poderse guardar en la BD; solo mandar el archivo para que
lo vean los usuarios permitidos, y ellos al aprobarlo se apruebe automáticamente
y ahora sí se guarde y se suba el creativo a DOOHmain». Fuera de la base no
había dónde (el contenedor de una instancia no tiene volumen de escritura), y el
dueño eligió **«Tabla temporal en la BD»**: `envios_creativo_cliente`
(R3 aprobado; ver [[04-Datos/migraciones]]).

- **Cuándo ofrece la liga «Subir creativo»** (`puedeSubirCreativo` en
  `lib/seguimiento-campana.ts`, con prueba): mientras la campaña **no esté al
  aire** — siempre en el paso de material; si lleva pantallas (DOOH/híbrida),
  también en instalación y mientras espera su fecha. Una lona ya impresa o
  montada, no. Nunca cancelada, terminada ni vencida. El servidor la vuelve a
  calcular al recibir (409 si no).
- **La ruta pública** `POST /api/propuestas/publica/[id]/creativos` →
  `envio-cliente-publico-controller.ts` → `seguimiento-publico-repo.ts` (token →
  `propuesta_tenant_por_token` → `qConTenant`) + `envio-cliente-publico-repo.ts`.
  Escribe **solo** el envío PENDIENTE, el aviso (`notificaciones`, tipo
  `CAMPANA`, y correo a quien lo encendió) y la bitácora («Cliente (liga
  pública)»), en una sentencia. Valida tipo (400), tamaño (413, 4 MB como la
  imagen envuelta del creativo normal), la pantalla de ESA campaña (400) y, con
  `validarAltaCreatividad`, **la misma `crearSchema` del alta normal** (422).
  Límite 10 cada 10 min por IP y 10 al día por campaña (429). Responde
  `{ ok, nombre, estatus }`, nada interno. El nombre del archivo se sanea
  (`sanearNombreArchivo`) y nunca es ruta: el archivo vive en la base.
- **Proporción — SE RECHAZA** (decisión del dueño, 18/11, a la duda 1): si la
  proporción de la imagen no coincide con la del sitio elegido, fuera de la
  tolerancia de la valoración del arte (`TOLERANCIA_AJUSTE`, 3 %; el
  `ajusteEnMarco` de Imprenta), no se acepta. `revisarProporcionEnvio` en
  `lib/envio-creativo-cliente.ts`, con prueba.
  - **En la liga**, antes de mandar: aviso con la medida que pide, p. ej.
    «Tu imagen es 1920×1080 px (16:9); este sitio pide 1024 × 768 px (4:3).
    Mándala en 1920×1440 px o similar», y el botón deshabilitado.
  - **En el servidor**, otra vez: la medida se lee de la CABECERA del archivo
    (`dimensionesDeImagen`: PNG, JPEG y los tres WebP, sin dependencias), no de
    lo que diga el navegador → 422 «La proporción de la imagen no coincide con
    la del sitio elegido» (o «No pudimos leer la medida…»). La liga lo traduce
    con `traducirError`. La medida guardada (`ancho_px`/`alto_px`) también
    sale de la cabecera.
  - **Un sitio sin medida** (sin resolución ni metros) no rechaza por
    proporción: no hay contra qué comparar.
  - La tolerancia es la constante `TOLERANCIA_AJUSTE`, la misma de Imprenta:
    los requisitos por imprenta (IMP-REQ) configuran DPI, margen y formatos,
    no la proporción, que es la del sitio.
- **En la ficha de campaña** (`EnviosClienteCampana.tsx`, debajo de
  Creativos): solo **Dueño y Administrador** (`puedeAprobarEnCampana`, la regla
  de ACT-CAMP sin cambiarla), con vista previa y **Aprobar / Rechazar**. Rutas
  `GET /api/campanas/[id]/envios-cliente` y `GET·POST
  …/envios-cliente/[envioId]` → `envios-cliente-controller.ts` →
  `envios-cliente-repo.ts` (`q` + `and tenant_id` + `and campana_id`). Las
  tres dan 403 a otro rol.
- **Aprobar, en un paso**: se TOMA el envío (se borra: un segundo clic da 404),
  `crearCreatividadCtrl` (el alta normal) y `validarCreatividadEnSitio(id,
  sitioId)` (`creativos-repo.ts`). **Va SOLO a la pantalla que eligió el
  cliente** (decisión del dueño, 19/11): hasta ese día se aprobaba con
  `validarCreatividad(id, true)`, cuya autoasignación lo metía en TODAS las
  pantallas digitales vacías de la campaña. En el spot elegido entra con
  `sumarAlSpot` (`lib/reparto-creativos.ts`, con prueba): vacío → solo él (no
  todos los aprobados, que pueden ser de otra pantalla); con rotación
  automática → se suma y rotan; ajustado a mano → no se pisa. Las demás
  pantallas se llenan como siempre (reparto de Creativos), y hasta entonces el
  guard de M14 no deja publicar. `validarCreatividad` no cambió para los demás
  flujos; un envío sin pantalla (anterior) sigue usándola. La bitácora dice «Se
  asignó solo a la pantalla que eligió el cliente». Si falla, se borra el creativo a
  medias y se devuelve el envío. Después, si la campaña es digital y su
  publicación ya está aprobada, publica por el camino de «Volver a publicar»
  (`reintentarPublicacionCtrl` + `publicarCampanaEnDoohmain`); si aún no, entra
  cuando se apruebe la publicación; una OOH queda aprobada para Imprenta. Si
  DOOHmain falla, el creativo ya quedó aprobado y la ficha lo dice
  (`campanas.envios.aprobado.fallo`).
- **Rechazar**: la fila queda `RECHAZADO` con el motivo y **sin el archivo**;
  la liga dice «No aprobado · Por qué: …».
- **Lo que no hace**: no toca `creatividades`, DOOHmain ni imprenta hasta
  aprobar; la liga no tiene ninguna acción de aprobar (prueba en
  `pantallas-cuenta-shell.test.ts`).
- Pruebas: `lib/envio-creativo-cliente.test.ts`, `lib/seguimiento-campana.test.ts`
  y `lib/test/envios-creativo-cliente.e2e.test.ts` (16, con R2 por el rol de la
  app directo).
- UI pública: [[03-Frontend/paginas-publicas]].

## «Mapa de las pantallas» y «Fotos de las pantallas» en la ficha (20/11)

Pedido del dueño: «en Propuestas añadiremos 2 cuadros más: el mapa de
pantallas elegidas y fotos de cada pantalla, si es que están». Los dos van en
la ficha interna (`/propuestas/[id]`) **justo debajo de «Sitios y renta»** y
antes de «Condiciones y vigencia», como `CardColapsable` abiertas por omisión.

- **Mapa de las pantallas** (`id="propuesta.mapa"`): es la tarjeta que ya
  existía al FINAL de la ficha como «Ubicación de las pantallas»; sube y
  cambia de título (clave `propuestas.ficha.mapa-pantallas`; la liga del
  cliente sigue con `propuestas.ficha.mapa`). Mismo `MapView` y los mismos
  datos (`useSitios`, el (0,0) no cuenta). Nuevo: debajo, **«Sin ubicación:
  A, B»** con los nombres de los sitios sin punto útil (antes solo decía
  cuántos). Sale de `p.items`, así que se rehace al agregar o quitar sitios.
- **Fotos de las pantallas** (`id="propuesta.fotos"`):
  `components/demo/propuestas/FotosPantallasPropuesta.tsx`. Por sitio, sus
  miniaturas; «Sin fotos» si no tiene; si NINGUNO tiene, una sola frase
  («Ninguna pantalla de esta propuesta tiene fotos.»). Pulsar una miniatura
  abre el **mismo visor** que «Ver fotos y ubicación»: `GaleriaFotos` se
  extrajo de `FotosYUbicacionSitio.tsx` y lo usan los dos.
- **Una consulta por propuesta**: `GET /api/propuestas/[id]/fotos` →
  `propuestas-fotos-controller.ts` (LISTA BLANCA `{ sitioId, nombre, fotos }`
  y `fotosMostrables`, el filtro de la liga) → `propuestas-fotos-repo.ts`
  (`q`, no `qRaw`; `propuesta_items` agrupado por sitio en el orden en que
  entró, join a `sitios` con `tenant_id` en las dos tablas). Se pide al montar
  y al cambiar la lista de sitios; la ruta contesta `no-store` para que ese
  segundo pedido no vea la respuesta anterior en caché. Plegar la tarjeta la
  desmonta y ahorra la descarga.
- **Permiso `comercial.ver`, no `network.ver`**: es el mismo con el que se ve
  la propuesta, y las fotos ya las ve el CLIENTE en la liga pública que
  cualquiera con `comercial.ver` abre desde esta ficha. Pedir `network.ver`
  no protegería nada y dejaría un cuadro en 403 para quien sí ve la propuesta
  (los permisos son editables por rol). El vendedor solo ve las de sus
  propuestas (`siNoEsSuya`, ADR 0051): ajena → 404. **R2**, cubierto por
  `lib/test/propuesta-fotos.e2e.test.ts` (otra organización 404, rol sin
  `comercial.ver` 403, vendedor ajeno 404, id que no es uuid 404).

## «Ver fotos y ubicación» de cada sitio (FOTOS-UBIC, 18/11)

Pedido del dueño: «añadir el cuadro de ver fotos de la pantalla y lugar» en la
propuesta, por sitio, en la ficha interna y en la liga del cliente.

- **Un componente para las dos caras**:
  `components/demo/propuestas/FotosYUbicacionSitio.tsx`. Botón secundario «Ver
  fotos y ubicación» por renglón → `Modal` con la galería (foto grande +
  miniaturas) y la ubicación (dirección, zona, coordenadas que abren Google
  Maps y un `MapView` chico). Recibe la URL de la galería, que responde
  `{ fotos: string[] }`; la ubicación ya la trae quien lo pinta.
- **Las fotos se piden AL ABRIR**, no al pintar la tabla: son data URLs en
  `sitios.fotos` (`text[]`) de cientos de kB cada una. No hay fotos «del
  lugar» aparte: es UNA galería y se enseña entera. `lib/fotos-sitio.ts`
  (`fotosMostrables`) deja pasar solo `data:image/*` y `https://`, sin
  repetir y con tope de 12 — la liga es pública y lo que va a un `src` tiene
  que ser una imagen.
- **Interna** (`/propuestas/[id]`): galería por `GET /api/sitios/:id/media`
  (permiso `network.ver`, sin cambios). El renglón enseña además dirección,
  zona y coordenadas, como la liga del cliente (antes solo la alcaldía).
- **Cliente** (`/p/[token]`): ruta pública nueva
  `GET /api/propuestas/publica/[id]/sitios/[sitioId]` →
  `fotos-sitio-publico-controller.ts` (forma del token y UUID antes de la
  base; respuesta en LISTA BLANCA: nombre, tipo de medio, dirección, alcaldía,
  ciudad, estado, lat/lng y fotos) → `fotos-sitio-publico-repo.ts`
  (`propuesta_tenant_por_token` + `qConTenant`; join
  `propuestas → propuesta_items → sitios` con `tenant_id` en cada tabla: el
  sitio tiene que ser RENGLÓN de esa propuesta). Mismo 404 para token falso y
  sitio ajeno. Límite 60/min por IP. **R2.** El payload de la liga gana
  `items[].sitioId` (el id ya viajaba en `paquete.sitios`).
- Pruebas: `lib/fotos-sitio.test.ts`,
  `lib/server/fotos-sitio-publico-controller.test.ts` y
  `lib/test/fotos-sitio-publico.e2e.test.ts` (sitio de la misma organización
  fuera de la propuesta → 404; tokens cruzados entre organizaciones → 404;
  token inventado o mal formado → 404; sin arrendador, renta, tarifa ni clave
  en el texto crudo; `/api/sitios/:id/media` sigue exigiendo sesión).

## La marca y la competencia de marcas en la propuesta (PROP-MARCA, 20/11)

Pedido del dueño: «la validación de la competencia también debe estar al crear la
propuesta, con las lógicas que ya están dentro». La regla es la de
[[vallas]] (Regla 1, competencia de marcas) y **solo avisa, nunca bloquea**.

- **Campo «Marca»** en la propuesta (`propuestas.marca`, migración
  `20261120_propuestas_marca.sql`), opcional. Forma en `lib/propuesta-marca.ts`:
  recortada, máx. 120, vacía → `null`. **Vacía cuenta el nombre del cliente**, con
  la misma expresión que las campañas (`coalesce(nullif(btrim(marca),''), cl.nombre)`).
  Se acepta al crear (`crearSchema`), al editar (`PATCH /api/propuestas/[id]`
  `{ marca }`; ausente no la toca, `''` la quita) y al duplicar (la pantalla la
  precarga). Viaja en la propuesta como `marca`; la liga pública no la lleva.
- **Al generar la campaña** `generarCampanaDesdePropuesta` escribe
  `campanas.marca = nullif(btrim(propuestas.marca),'')`. Es la única columna que
  toca: nada del cálculo (R4).
- **Dónde se avisa**: `POST /api/propuestas` (201) y `POST /api/propuestas/[id]/items`
  (201) devuelven `avisosCompetencia`, calculados DESPUÉS de guardar; el PATCH los
  devuelve si vino `marca`. `POST /api/propuestas/competencia` es la vista previa de
  la pantalla, sin guardar nada. Todos van por `lib/server/propuestas-competencia.ts`
  → `verificarCompetencia` (`vallas-controller.ts`) → `contextoParaVerificar` +
  `evaluarReglas`. **Nunca lanza**: si algo falla, cero avisos.
- **Pantalla**: el campo «Marca» (placeholder «Si se deja vacío se usa el cliente») y
  el recuadro ámbar `RecuadroCompetencia` (`components/demo/propuestas/AvisoCompetencia.tsx`)
  en el alta —también al agregar sitios y al duplicar— y en la ficha, que además
  enseña la marca (o «{cliente} (del cliente)») en la barra de metadatos.
- **Permisos (decisión de esta tarea)**: la vista previa pide `comercial.crear`, no
  `inventario.ver`, para que el aviso le salga a quien vende. A cambio, el aviso solo
  lleva marca, marca rival, categoría, sitio y fechas: **ni el id ni el nombre de la
  campaña rival ni su cliente** (el vendedor solo ve lo suyo, ADR 0051).
- Solo los sitios con vallas pueden chocar: una pantalla digital sin vallas no avisa.
- Pruebas: `lib/server/propuestas-competencia.test.ts`, `lib/server/propuestas-marca.test.ts`
  y `lib/test/propuesta-competencia.e2e.test.ts`.

### Ajustes del dueño (20/11, tarde)

- **La marca se edita desde la ficha** (`BloqueMarcaPropuesta`,
  `components/demo/propuestas/MarcaPropuesta.tsx`; desde el 20/11 noche, arriba del todo).
  Mismas reglas que las condiciones de esa ficha: quien tiene `comercial.crear` y **no
  en una APROBADA** (el servidor la rechaza con 409: es inmutable). Manda solo
  `{ marca }` (`cambioDeMarca`: recortada; vaciarla manda `null` y vuelve a contar el
  cliente; sin cambio real no manda nada). `actualizarPropuestaApi` devuelve ahora
  `{ avisosCompetencia }` y la ficha los pinta **en el mismo recuadro ámbar** al
  instante; después lo mantiene al día la vista previa (`useAvisosCompetencia`).
- **Aviso «la marca no coincide con el cliente»** (`AvisoMarcaCliente`): informativo,
  tono neutro (no el ámbar de competencia), no bloquea. Sale en el alta mientras se
  escribe, al duplicar y en la ficha (también en solo lectura). La regla es pura,
  `marcaNoCoincideConCliente` en `lib/propuesta-marca.ts`: las dos se normalizan con
  `normalizarMarca` de la competencia (`lib/vallas/reglas/competencia-marcas.ts`: sin
  acentos, minúsculas, **sin signos ni espacios**) y **coinciden si una contiene a la
  otra**. «Coca-Cola» / «Coca Cola FEMSA» coinciden; «Grupo Bimbo S.A.B.» / «Bimbo»
  también; «Pepsi» / «Publicis México», no → aviso «La marca «Pepsi» no coincide con el
  cliente «Publicis México». Revisa que sea correcta.». **Sin marca, sin cliente, o una
  marca que normalizada queda vacía («***»): no hay aviso.** (Desde el 20/11 noche la
  contención exige 4 caracteres y el aviso sale también al agregar sitios: abajo.)
- **La vista previa valida que las fechas existan**: `POST /api/propuestas/competencia`
  con `2026-13-40` o `2026-02-30` responde **400**. Antes pasaba el patrón, Postgres lo
  rechazaba y, como la vista previa nunca lanza, contestaba **200 «sin avisos»** —que
  parece «no hay competencia»—. Usa `fechaReal`, la misma de `GET /api/vallas/ocupacion`
  (exportada de `vallas-controller.ts`, no copiada).
- Italiano: la etiqueta es **«Marchio»** en Propuestas, Vallas y Almacén, como ya la
  decían los errores del servidor (`CAMPO_IT`). Hasta hoy era «Marca» porque la costura
  del italiano exige el mismo texto en las tres; `lib/i18n/textos/costura.test.ts` exige
  ahora además que ese texto sea «Marchio». es/en/pt no cambian.
- Pruebas: `lib/propuesta-marca.test.ts`, `components/demo/propuestas/MarcaPropuesta.test.ts`
  y los 400 por fecha imposible en `lib/test/propuesta-competencia.e2e.test.ts`.

### Ajustes del dueño (20/11, noche)

- **Marca vs cliente: «que avise de más, no de menos».** Con la contención a secas una
  marca corta («GM», «A») cabía en casi cualquier cliente y el aviso no salía nunca.
  Ahora (`marcaCoincideConCliente`, `MARCA_MIN_CONTENIDA = 4`): coinciden si son
  **iguales** normalizadas, o si una contiene a la otra **y la más corta tiene al menos 4
  caracteres** normalizada. «GM» / «General Motors» → avisa; «GM» / «GM» → no;
  «GM» / «GM Financial» → avisa; «Coca-Cola» / «Coca Cola FEMSA» → no; «Bimbo» /
  «Grupo Bimbo» → no; «Pepsi» / «Publicis México» → avisa. Si avisa de más, el Dueño o el
  Administrador lo corrigen. Los permisos de edición no cambian.
- **El aviso de marca distinta sale también al AGREGAR SITIOS** (con la marca y el
  cliente de la propuesta, que ahí no se editan; se corrige en la ficha).
- **En la ficha, la Marca va ARRIBA**: lo primero del contenido, antes de la barra de
  datos (`data-testid="marca-y-plano"`): el bloque de la marca, el recuadro ámbar de
  competencia y **«Dibujar plano»**.
- **«Dibujar plano»** (`components/demo/propuestas/DibujarPlanoPropuesta.tsx`): despliega
  en la misma pantalla, sin navegar, el plano de las vallas **de los sitios de la
  propuesta en sus fechas**. Reutiliza `PlanoVallas` (`components/vallas/PlanoVallas.tsx`)
  con `sitioIds` y `fechas` fijas, y `armarPlano` con `sitioIds` — no hay un segundo
  plano. Pide las vallas (`GET /api/vallas`) la primera vez que se abre. Si ninguno de los
  sitios tiene vallas: «Ninguno de los sitios de esta propuesta tiene vallas dadas de
  alta.». La misma opción en **Nueva propuesta / agregar sitios**, con los sitios y las
  fechas elegidos en ese momento (al agregar, también los que ya tiene); sin sitios lo
  dice, y sin fechas dibuja sin marcar lo ocupado y lo dice.
- **Permisos del botón**: `GET /api/vallas` y `GET /api/vallas/ocupacion` piden
  `inventario.ver`. Todos los roles de venta sembrados lo tienen, pero los permisos se
  editan por organización: **sin `inventario.ver` el botón no se ofrece** (sería un 403;
  y quien no ve las vallas en Inventario tampoco las necesita aquí). Mismo criterio que
  el bloque de paquetes de la ficha.
- Textos `propuestas.plano.*` y `vallas.plano.periodo` / `vallas.plano.sin-fechas` en
  es/en/it/pt (en «Draw layout», it «Disegna la pianta», pt «Desenhar planta»).
- Pruebas: `lib/propuesta-marca.test.ts` (marcas cortas), `lib/vallas/plano.test.ts`
  (filtro por sitios), `components/vallas/plano.test.ts` (fechas fijas, texto vacío) y
  el bloque «marca arriba y «Dibujar plano»» de `lib/i18n/pantallas-propuestas.test.ts`
  (orden en la ficha, botón, sin `inventario.ver`, alta y aviso al agregar). Sin
  cambios de servidor ni migraciones.

## Cambiar el arte en campañas largas (CAMBIO-ARTE, 01/12)

> [!note] 07/12 · el cambio de creativo a una hora (Actualizar → «A una hora»): [[cambio-de-creativo-programado]]

Pedido del dueño: «hay que ver el tema para actualizar los creativos para
cambiarlos en campañas que duren bastante tiempo». Antes de esto: se podía
**reemplazar** un creativo en cualquier momento (y en digitales se retiraba de
DOOHmain), pero el arte anterior **se perdía**, nada avisaba «ya toca cambiar»
y en impresos el cambio no generaba nada. Decidió (preguntado con opciones):

1. **Solo recordatorio**, digitales e impresos. El cambio se sigue haciendo a
   mano (reemplazar en Creativos u orden nueva en Imprenta). En la ficha de la
   campaña, tarjeta **«Cambios de arte»**: fechas con nota, «Marcar hecho»,
   «Reabrir», «Quitar» e «Ir a Imprenta». `campana_cambios_arte`;
   `GET·POST /api/campanas/[id]/cambios-arte` y
   `PATCH·DELETE /api/campanas/[id]/cambios-arte/[cambioId]` (ver
   `comercial.ver`; escribir `comercial.crear`).
   - **El aviso** (`lib/cambios-arte.ts`, `notificarCambiosDeArte`): 3 días
     antes «Cambio de arte próximo», el día «Hoy toca cambiar el arte» y,
     mientras no se marque hecho, «Cambio de arte atrasado». Tipo `CAMPANA`:
     sale por la campana y por correo a quien lo tenga encendido. Corre en
     `/api/estado` como las OT vencidas, **sin cron**: `notificar` deja uno
     por día y por texto.
2. **Historial con fechas.** `reemplazarCreatividad` copia la versión que
   estaba al aire a `creatividad_versiones` **en la misma sentencia** que el
   `update` (un CTE: no hay ventana en la que se pierda), con
   `al_aire_desde` (el reemplazo anterior o la creación) y
   `al_aire_hasta`. La tarjeta enseña por creativo qué estuvo al aire y de
   cuándo a cuándo, con su arte: `/api/creativos/[id]/arte/?version=<id>`
   (misma ruta y permiso; la versión tiene que ser de ese creativo y de la
   organización). Los retirados también salen, cerrados en `retirado_en`.
3. **En la cotización.** `propuestas.cambios_arte_incluidos` (0–99) y
   `propuestas.cambio_arte_adicional` (texto ≤ 200, **no genera cargos**). Se
   editan en «Condiciones y vigencia» de la ficha y salen en el PDF
   («CAMBIOS DE ARTE») y en la liga, antes de aceptar. La tarjeta de la
   campaña dice «Según la cotización: incluye N · hechos: M».

Migración `20261201_cambios_de_arte.sql` (ROJO R3, aprobada para local el
01/12). Pruebas: `lib/cambios-arte.test.ts` (9), `cambios-arte.e2e.test.ts`
(7, con R2) y tres más en `propuesta-vigencia.e2e.test.ts`.

> [!warning] Límites conocidos
> - El historial empieza el 01/12: lo reemplazado antes se perdió.
> - «Al aire desde» es cuando se creó o se reemplazó, no cuando DOOHmain lo
>   empezó a pasar.
> - Cada versión guarda su arte completo (~1 MB por imagen): crece con cada
>   reemplazo.
> - Los avisos son de la organización (la campana de todos), no solo del
>   vendedor de la campaña.

## Portal del cliente

`campanas.portal_token` + `portal_activo` habilitan `/portal/[token]`.
`portal-repo.ts:9-12`: devuelve **solo** lo de esa campaña — nada de otros
clientes ni datos financieros.

## Relacionadas
[[flujo-propuesta-a-campana]] · [[finanzas-y-cobranza]] · [[operaciones-y-ot]] ·
[[inventario-y-sitios]] · [[paginas-publicas]] · [[esquema]] · [[MOC-Proyecto]] ·
[[tarifa-publicada-vs-neta]]
