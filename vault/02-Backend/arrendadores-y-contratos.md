---
tipo: modulo
estado: verificado
actualizado: 2026-11-02
tags: [backend, arrendadores, contratos, dinero, rojo]
archivos:
  - db/migrations/20261128_sitio_excepciones.sql
  - apps/web/lib/server/sitio-excepciones-repo.ts
  - apps/web/components/demo/comercial/ExcepcionesSitio.tsx
  - apps/web/lib/server/arrendadores-repo.ts
  - apps/web/lib/server/arrendadores-controller.ts
  - apps/web/lib/server/firmas-repo.ts
  - apps/web/lib/contrato-cambios.ts
  - apps/web/components/demo/arrendadores/CambiosContrato.tsx
  - db/migrations/20261010_contrato_cambios.sql
  - apps/web/lib/server/contrato-expediente.ts
  - apps/web/lib/server/contratos-sitio.ts
  - apps/web/lib/server/operaciones-eventos.ts
  - apps/web/lib/medios-url.ts
  - apps/web/app/api/contratos/[id]/route.ts
  - apps/web/lib/test/entidad-en-documentos.e2e.test.ts
  - apps/web/lib/contrato-documento.ts
  - apps/web/lib/renta-periodicidad.ts
  - docs/Reglas_Arrendadores.md
---

# Arrendadores y contratos

> [!important] 2026-11-02 · un contrato va en la moneda de la INSTANCIA (ADR 0048)
> El alta (`crearContratoCtrl`) y la edición (`editarContratoCtrl`) de
> `lib/server/arrendadores-controller.ts` rechazan con 400 una `moneda` distinta
> de la de la instancia; sin `moneda`, el repo pone la de la instancia por SQL
> (`coalesce($8, (select moneda from tenants …))` en `arrendadores-repo.ts`, que
> antes decía `?? 'MXN'`). La pantalla de Cambios de contrato
> (`CambiosContrato.tsx`) ya no deja escribir la moneda: era un texto libre que
> aceptaba cualquier código. En el documento del contrato, la cantidad con letra
> sigue la moneda del contrato: `DÓLARES … /100 USD` en vez de `PESOS … M.N.`
> (`numeroALetras` en `lib/contrato-documento.ts`; en MXN el texto que se firma
> no cambia). Ver [[03-Frontend/idiomas-es-en]] §7.
>
> **Lo ya firmado no cambia.** Hasta el 02/11 la letra decía «PESOS … M.N.» para
> cualquier moneda. `firmasDeContrato` (`firmas-repo.ts`) coteja lo congelado con
> `hashParaCotejar` (`lib/contrato-documento.ts`): la regla de hoy y, si no
> coincide, la anterior (`letra: 'pesos-siempre'`). Así un contrato en USD
> congelado antes no aparece con sus firmas alteradas, y un dato tocado se sigue
> detectando. Medir antes de desplegar:
> `select count(*) from contratos_arrendamiento where moneda='USD' and congelado_en is not null`.

> [!important] v0.12.3 (SIN PUBLICAR, 22/10) · pantallas y lugares PROPIOS
> Pedido del dueño: pantallas o lugares propios, sin renta mensual; solo luz y
> operación. Forma aprobada: `20261022_pantallas_propias.sql` agrega `sitios.propio`
> y `predios.propio`, y relaja `predios.arrendador_id` (CHECK: propio o con
> arrendador). Lo que cambia:
> - **Alta**: «Pantalla propia» en Nueva pantalla y «Son pantallas propias» en la
>   importación: no piden arrendador ni abren contrato; el predio de un lote propio
>   nace propio (`resolverPredioPropio`).
> - **Venta**: `exigirContratoCompleto` (y su espejo `sitiosSinContratoCompleto`) da
>   por cubierta a una propia; `generarCampanaDesdePropuesta` no le abre contrato.
> - **Marcar propia una existente** (`marcarPropio`, cambio sensible con contraseña):
>   cancela su contrato INCOMPLETO; con uno vigente/por vencer/renovado es 409.
> - **Costo**: renta 0; su costo real son los recibos de luz y las OT, que ya no
>   dependían del contrato. En Inventario, Comercial, propuestas y Reportes dice
>   «Propia» en vez de «sin contrato» o «Sin arrendador»; el tablero de propuestas la
>   cuenta con costo 0, no «sin costo».
> **Sin verificar contra Postgres**: `lib/test/pantallas-propias.e2e.test.ts` está
> escrita pero no se ha corrido (la v0.12.3 no se sube todavía).


> [!danger] Módulo de dinero
> Casi todas sus mutaciones exigen **desbloqueo** (`SENSIBLE`). Los datos
> bancarios del arrendador fueron el primer caso de reconfirmación obligatoria
> del sistema. Ver [[zonas-de-riesgo]].

Es el módulo más grande del backend: `arrendadores-repo.ts` tiene **1498
líneas** (`wc -l`, medido el 2026-10-05; eran 1317 el 10/08).

## Archivos

| Archivo | Líneas | Responsabilidad |
|---|---|---|
| `arrendadores-repo.ts` | 1498 | Arrendadores, predios, contratos, pagos, licencias, razones sociales |
| `arrendadores-controller.ts` | 505 | Validación zod (RFC, email, periodicidad, adjuntos) |
| `firmas-repo.ts` | 353 | Firma electrónica del contrato |
| `contratos-sitio.ts` | 336 | Contrato en el alta de pantalla (compartido con [[inventario-y-sitios]]) |
| `contrato-expediente.ts` | 95 | Reúne datos vivos y llama al redactor puro |
| `lib/contrato-documento.ts` | 462 | Redactor puro del contrato (`documentoATexto`: lo que se firma) |

## Reglas de negocio

| Regla | ADR | Nota |
|---|---|---|
| Renta DIARIA como periodicidad válida | 0004 | Además de semanal→anual |
| Vencimientos anclados al **inicio** del contrato | 0007 | No al mes natural |
| Recordatorios proporcionales a la cadencia | 0005 | Un contrato semanal no avisa como uno anual |
| Un solo costo por pantalla | 0006 | La renta al arrendador **es** el costo |

Documentadas en negocio en `docs/Reglas_Arrendadores.md`.

## Firma electrónica: lo que se firma se congela

`firmas-repo.ts:11-16` — el punto crítico es **qué** se firma. El documento se
redacta a partir de datos vivos, así que **antes de pedir firmas se congela**:
se renderiza el texto, se guarda literal y se sella con **SHA-256**. Cada firma
queda atada a ese hash.

```mermaid
sequenceDiagram
    participant U as Usuario
    participant F as firmas-repo
    participant E as contrato-expediente
    participant PG as Postgres
    participant A as Arrendador (sin sesión)

    U->>F: preparar firma
    F->>E: expedienteContrato(id)
    E->>PG: datos vivos del contrato/predio
    E-->>F: DocumentoContrato
    F->>F: documentoATexto() → SHA-256
    F->>PG: guarda texto literal + hash + token
    U-->>A: enlace /firmar/[token]
    A->>F: GET/POST /api/firma/[token]
    F->>PG: firma atada al hash congelado
```

El anclaje decide **qué espacio** se describe (`contrato-expediente.ts:9-14`):
con `predio_id` → el predio completo; sin él → la pantalla suelta.

> [!note] 2026-10-05 · el aviso de «faltan datos» ya dice DÓNDE se capturan
> Desde `504b4fc8`, cada dato de `faltantes` lleva la pantalla donde se
> captura, y el domicilio del arrendador (`arrendadores.direccion`) por fin se
> guarda en el alta y se edita desde la lista de Arrendadores. **`documentoATexto`
> no cambió**: `faltantes` no entra en el texto que se firma, así que ninguna
> firma existente se invalidó.

## Cambios antes de firmar, con quién los propuso (07/10)

Pedido del dueño el 07/10. `editarContrato` (`arrendadores-repo.ts`) escribe, en la
MISMA transacción que la edición, un renglón en `contrato_cambios` con:

- **qué parte lo propuso** (`propuesto_por`: ARRENDADOR / ARRENDATARIO), que llega
  en el cuerpo del PATCH y valida el controller; NULL cuando no es negociación
  («Completar información», «La paga → Cambiar»);
- **quién lo capturó**, de la sesión (`app/api/contratos/[id]/route.ts` pasa
  `g.usuario`), nunca del cuerpo: el esquema es `.strict()`;
- **qué cambió**, ya legible: `lib/contrato-cambios.ts` compara normalizado
  (fechas por día, importes a dos decimales), anota los ids con el NOMBRE de ese
  momento y el PDF solo como «anterior / nuevo». Sin cambios no hay renglón.

**Si estaba enviado a firma** (hay `documento_hash`) y nadie firmó, el cambio
**anula el envío**: borra las firmas pendientes —con el token del arrendador— y
descongela el texto. Antes el enlace seguía vivo y el arrendador podía firmar la
versión vieja; la firma salía «invalidada» cuando ya no tenía arreglo. Subir el **PDF** adjunto se anota pero **no** anula el envío:
`documentoATexto` no lo recita, así que el texto que se firma no cambia.

> [!danger] 23/10 · un contrato FIRMADO ya se puede cambiar (CONTRATO-FIRMADO-EDITABLE)
> Pedido del dueño: cambiar un contrato aunque lo hayan firmado las dos partes, y
> que la firma nueva lleve los datos ACTUALES de la empresa, revisados antes.
> Hasta el 22/10 era 409 («haz otro contrato»). Ahora:
> - **Editar un firmado exige motivo y sesión** (sin ellos, 400 y no se toca
>   nada). Si el cambio toca el texto, `editarContrato` archiva la versión firmada
>   (`archivarVersionFirmadaEnTx` en `firmas-repo.ts`) en la MISMA transacción,
>   borra TODAS las firmas y descongela. `contrato_cambios.version_firmada` dice
>   qué versión archivó. Adjuntar el PDF sigue sin pedir nada.
> - **`contrato_versiones_firmadas`** (`20261023_contrato_versiones_firmadas.sql`):
>   texto exacto, hash y evidencia de cada firma (jsonb). Solo select e insert para
>   la aplicación, RLS forzada. `GET /api/contratos/[id]/versiones[?version=N]`.
> - **Defecto que ya existía, arreglado:** `enviarAFirma` hacía `delete from
>   contrato_firmas` a secas, y «Volver a enviar a firma» se llevaba la evidencia
>   de las firmas reales. Ahora archiva antes de borrar (motivo «Reenviado a firma»).
> - **Revisión antes de congelar:** el panel de firmas enseña los datos actuales
>   (empresa, arrendador, espacio, términos) y manda su huella
>   (`huellaDatosContrato`: el texto redactado SIN fecha, sellado). El POST de
>   `enviar` la exige (400 sin ella) y `enviarAFirma` la recalcula: si los datos
>   cambiaron mientras se revisaban, 409 y no congela. La huella va sin fecha
>   porque la página la calcula en UTC y el congelado en hora local.
>
> Pruebas: `lib/test/contrato-firmado-editable.e2e.test.ts`, con firmas de
> verdad (la interna con sesión y la del arrendador por su enlace público): 11,
> rojas contra el código viejo y verdes con el nuevo.

La pantalla es `components/demo/arrendadores/CambiosContrato.tsx`, dentro de
`ContratoSheet`; el historial lo sirve `GET /api/contratos/[id]/cambios`
(`ver`). Pruebas: `lib/contrato-cambios.test.ts`, el controller, y
`lib/test/contrato-cambios.e2e.test.ts` (historial, envío anulado con el enlace
muerto, firmado intocable y aislamiento entre organizaciones), con dos
mutantes del repo que mueren. Tabla en [[04-Datos/esquema]].

## Excepciones por sitio (26/11, rama `feat/excepciones-sitio`, SIN FUSIONAR)

Lo pidió el dueño al ver la pantalla de la competencia («permitir misma categoría»,
«permitir contrato vencido», con quién lo autorizó). Aquí un contrato VENCIDO ya se
vendía, así que la excepción que vale es la del **INCOMPLETO**. Decidió:

- **`CONTRATO_INCOMPLETO`**: el sitio se vende aunque su contrato esté incompleto.
  `exigirContratoCompleto` (`lib/server/contratos-sitio.ts`) lo da por cubierto si
  existe la excepción, igual que a una pantalla propia; su espejo en la pantalla,
  `sitiosSinContratoCompleto` (`lib/data/derive.ts`), también.
- **`MISMA_CATEGORIA`**: el aviso de competencia de marcas no sale en ese sitio. Se
  quita en `verificarCompetencia` (`lib/server/vallas-controller.ts`), la puerta única,
  así que el verificador de Vallas y la propuesta dicen lo mismo. La regla sigue sin
  bloquear nunca.
- **Solo el Dueño o un Administrador** (`esMando`) las ponen o las quitan:
  `PUT·DELETE /api/sitios/[id]/excepciones`, con motivo de 3 a 500 letras; los demás,
  403. Queda quién (nombre congelado) y cuándo, y un renglón en la bitácora.
- **Dato**: tabla `sitio_excepciones` (`20261128_sitio_excepciones.sql`, R3 + R4, solo
  local), una fila por sitio y tipo, RLS forzada, FK compuesta a `sitios` con
  `cascade`. Viaja en el estado como `sitio.excepciones`
  (`lib/server/sitio-excepciones-repo.ts`, `lib/sitio-excepciones.ts`).
- **Pantalla**: el bloque «Excepciones del sitio» de la ficha
  (`components/demo/comercial/ExcepcionesSitio.tsx`). Todos ven las que hay; solo
  mando ve los botones.
- **Ojo, descubierto al probarlo**: con el contrato incompleto la propuesta SÍ se
  aprueba (200) y lo que no nace es la campaña (`campanaGenerada: null`); el 409 se
  queda dentro. Es lo de antes, no lo cambia esta rama.
- **Probado**: e2e `sitio-excepciones` (7: la campaña no nace sin la excepción y sí con
  ella, quitarla la vuelve a frenar, la competencia calla solo con la suya, el 403 del
  vendedor, los 400/404 de forma, el estado y el aislamiento). **Mutadas** las tres
  reglas (contrato, competencia, puerta de mando) con build: las tres en rojo.

## Predio vs pantalla suelta

Es el discriminador que atraviesa todo el módulo. Un contrato puede colgar de un
predio (lo normal) o de una pantalla individual (legado). Las columnas
`contratos_arrendamiento.predio_id` y `sitio_id` conviven.

## Automatismos hacia Operaciones

`lib/server/operaciones-eventos.ts` — Fase 2:

| Evento | Dispara |
|---|---|
| Cancelar un contrato | OT de **RETIRO** (desmontaje) |
| Alta de pantalla nueva (solo fijas) | OT de **MONTAJE** |

Todo a **mejor esfuerzo**: si la OT falla, la acción principal no se rompe
(`operaciones-eventos.ts:12-13`).

## El documento del contrato NO viaja en la hidratación (10/08)

`listarContratos()` usa **columnas explícitas**, no `select c.*`. Dos columnas
quedan fuera a propósito:

| Columna | Por qué fuera |
|---|---|
| `documento_url` | El PDF en data URL. Pesaba ~300 kB por contrato **y llegaba al navegador**: el mapper lo exponía |
| `documento_congelado` | El texto sellado para firma. El mapper ni lo mira — se traía de Postgres para tirarlo |

En su lugar la consulta pide `(documento_url is not null) as tiene_documento` y
`rowToContrato` emite la **ruta** `/api/contratos/{id}/documento/`, o `null` si
no hay documento. Ese `null` importa: el export a Excel hace
`c.documentoUrl ? 'si' : 'no'`, y emitir siempre una ruta pondría «si» en toda
la columna.

> [!warning] Al añadir una columna a `contratos_arrendamiento`
> Si el front la necesita, hay que **añadirla a la lista explícita** de
> `listarContratos()`. Es el coste de la lista, y se paga a gusto: la
> alternativa es que el próximo `text` grande se cuele solo. Ver
> [[estado-y-data-fetching]].

Las consultas de **detalle** siguen haciendo `select *`, así que no cambian:
`rowToContrato` resuelve con `??` y el valor real gana cuando está.

## Un RFC es de un solo arrendador (INC-07)

`arrendadores-repo.ts:233-249` — dos redes distintas contra el duplicado: el
**RFC**, con índice único en la base (`arrendadores_tenant_rfc_uq`), duro y que
cubre también la carrera entre dos pestañas; y el **nombre**, que solo avisa
(`ArrendadorDuplicado`) y deja continuar si quien da el alta confirma que es
otra persona. El caso que lo motivó fue una repetición humana a 71 segundos,
no un doble clic.

## La razón social del owner que paga la renta (18/09)

Desde `8c6002e7`, `PATCH /api/contratos/[id]` escribe
`contratos_arrendamiento.entidad_id`: la [[entidades-fiscales|entidad fiscal]]
**del owner** que paga la renta (no confundir con `razon_social_id`, que es la
del arrendador). Su par en el comprobante es `facturas.entidad_emisora_id`
— ver [[finanzas-y-cobranza]].

- Se valida contra el tenant **antes** de escribir
  (`arrendadores-repo.ts:1199-1219`): la FK compuesta de
  `20260918_entidad_tenant_compuesto.sql` la rechazaría igual, pero por el
  camino del 23503, que llega como un 500. La FK es la red; esto es la puerta.
- `undefined` es «no la toques» y `null` **desasigna** (`:1206-1208`). Sin esa
  distinción, editar el importe de la renta borraría la razón social en
  silencio; lo fija `lib/test/entidad-en-documentos.e2e.test.ts`.
- El default se **deriva** de los roles, no se guarda: una sola entidad con
  ARRENDAMIENTOS viene preseleccionada; con dos, ninguna.
- La ruta tiene el guard `exigirCambioSensible('arrendadores', 'crear')`
  (`app/api/contratos/[id]/route.ts:25`), así que asignar la razón social pide
  volver a teclear la contraseña aunque sea un dato fiscal y no un importe.
  Decisión conservadora y documentada en el commit: separarlo abriría otra ruta
  de escritura sobre un contrato, y eso es R4.

Ver [[multi-entidad-en-uso]].

## Columnas deprecadas

`sitios.renta_arrendador` y `sitios.periodicidad_renta` están marcadas
DEPRECADAS (`db/schema.sql:179-181`): la renta vive en el contrato del predio
desde la Fase 1. Siguen en la tabla.

## Relacionadas
[[inventario-y-sitios]] · [[finanzas-y-cobranza]] · [[operaciones-y-ot]] ·
[[entidades-fiscales]] · [[multi-entidad-en-uso]] · [[esquema]] · [[decisiones]] · [[zonas-de-riesgo]] · [[MOC-Proyecto]]
