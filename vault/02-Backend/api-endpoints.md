---
tipo: referencia
estado: verificado
actualizado: 2026-11-26
tags: [backend, api, endpoints]
archivos:
  - apps/web/app/api/
  - apps/web/middleware.ts
  - apps/web/lib/server/auth.ts
  - apps/web/lib/server/cambios.ts
  - apps/web/lib/server/actualizaciones-repo.ts
  - apps/web/app/api/novedades/route.ts
  - apps/web/app/api/campanas/[id]/vallas/route.ts
  - apps/web/app/api/tickets/route.ts
  - apps/web/lib/server/tickets-controller.ts
  - apps/web/lib/server/tickets-repo.ts
  - apps/web/lib/server/flota.ts
  - apps/web/app/api/perfil/idioma/route.ts
  - apps/web/app/api/perfil/avisos/route.ts
  - apps/web/app/api/space-eyes/campanas/excel/route.ts
  - apps/web/app/api/vallas/ocupacion/route.ts
  - apps/web/app/api/vallas/orden/route.ts
  - apps/web/app/api/bienvenida/route.ts
  - apps/web/app/api/captacion/
  - apps/web/app/api/codigos-promocionales/
  - apps/web/app/api/energia/
  - apps/web/app/api/paquetes/
  - apps/web/app/api/propuestas/[id]/paquete/route.ts
  - apps/web/app/api/propuestas/[id]/enviar/route.ts
  - apps/web/app/api/propuestas/[id]/imprenta-visible/route.ts
  - apps/web/app/api/propuestas/publica/[id]/seguimiento/route.ts
  - apps/web/app/api/propuestas/publica/[id]/sitios/[sitioId]/route.ts
  - apps/web/app/api/propuestas/publica/[id]/creativos/route.ts
  - apps/web/app/api/campanas/[id]/envios-cliente/route.ts
  - apps/web/app/api/campanas/[id]/envios-cliente/[envioId]/route.ts
  - apps/web/app/api/propuestas/[id]/items/route.ts
  - apps/web/app/api/propuestas/[id]/fotos/route.ts
  - apps/web/app/api/propuestas/competencia/route.ts
  - apps/web/app/api/rejilla/
  - apps/web/app/api/reportes/rentabilidad/route.ts
  - apps/web/app/api/sitios/[id]/modalidades/route.ts
  - apps/web/app/api/sitios/[id]/rejilla/route.ts
  - apps/web/app/api/volumen/escalas/
  - apps/web/app/api/cobranzas/[id]/abonos/
  - apps/web/app/api/geo/buscar/route.ts
---

# API — los 159 endpoints (medidos el 2026-10-29 con `recuentos.mjs`)

> **2026-11-26 · 193 (rama `feat/vallas-venta-campana`, venta por valla fase 3):**
> `GET·PUT /api/campanas/[id]/vallas`, las vallas de cada reserva de la campaña y
> qué imagen va en cada una. Medido con `recuentos.mjs`.
>
> **2026-11-20 · 189 (las dos ramas del 20/11 juntas en `integra/18-11`):** ver las dos entradas de abajo.
>
> **2026-11-20 · 188 (rama `feat/vallas-plano-por-sitio`):** `GET
> /api/vallas/ocupacion?desde&hasta`, qué campañas ocupan cada sitio con vallas
> en esas fechas, para el plano de `/vallas`. Medido con `recuentos.mjs`. Las
> siete de `/api/vallas/**` del 19/11 están en [[vallas]], no en esta tabla.
>
> **2026-11-20 · 192 (FLUJO-CREA, rama `feat/flujo-creativo-impresion`):** tres
> rutas para la «tarea 1» del creativo aprobado y la cola de Imprenta —`GET
> /api/impresion/pendientes`, `GET /api/creativos/pendientes` y `PATCH
> /api/impresion/[id]/fecha-especial`—. `POST /api/impresion` acepta además
> `fechaEspecial` y exige que `sitioId` sea de la organización. Medido con
> `recuentos.mjs` (antes 189 en `integra/18-11`). Ver [[operaciones-y-ot]].
>
> **2026-11-20 · 188 (PROP-MARCA, rama `feat/propuesta-marca-competencia`):** una
> ruta nueva, `POST /api/propuestas/competencia` (vista previa de la competencia de
> marcas, `comercial:crear`), y `avisosCompetencia` en las respuestas de
> `POST /api/propuestas`, `POST /api/propuestas/[id]/items` y del `PATCH` con
> `marca`. Medido con `recuentos.mjs` sobre esta rama (el 179 del 19/11 era
> anterior a las rutas de Vallas). Ver [[comercial-propuestas-campanas]].

> **2026-11-19 · 179 (IMP-REQ, rama `feat/imprentas-y-proporcion`):** tres
> rutas para las imprentas y sus requisitos de arte —`GET·POST /api/imprentas`,
> `PATCH /api/imprentas/[id]` y `PATCH /api/impresion/[id]/imprenta`—. Medido
> con `recuentos.mjs`. Ver [[operaciones-y-ot]].
>
> **2026-11-18 · 176 (ENVIO-CLIENTE, rama `integra/18-11`):** tres rutas para el
> creativo que manda el cliente por la liga —la pública `POST
> /api/propuestas/publica/[id]/creativos` y, con sesión, `GET
> /api/campanas/[id]/envios-cliente` y `GET·POST …/envios-cliente/[envioId]`—.
> Medido con `recuentos.mjs`.
>
> **2026-11-17 · 169 (ADR 0051, Fase 2, rama `feat/crm-comercial`):** las cuatro
> rutas de las oportunidades del CRM —`/api/oportunidades`, `…/[id]`,
> `…/[id]/etapa` y `…/[id]/actividades`—. Medido con `recuentos.mjs`. Ver
> [[crm-oportunidades]]. **Fase 3, sin rutas nuevas:** `POST /api/propuestas`
> acepta `oportunidadId`, `PATCH /api/propuestas/[id]` liga con `{ oportunidadId }`,
> y **todas las rutas por id de `/api/propuestas/**` contestan 404 a un vendedor
> con la propuesta de otro** (`propuestas-visibilidad.ts`); `/api/estado` y el
> resumen le traen solo las suyas.

> **2026-11-12 · 165 (AVISOS-CANAL, rama `feat/avisos-por-canal`):** `GET` y
> `PUT /api/perfil/avisos`, una sola ruta (`route.ts`). Medido con
> `recuentos.mjs`.

> **2026-10-29 · dos más (DOOH-API, rama `feat/doohmain-api-completa`):**
> `GET /api/campanas/[id]/doohmain-estado` (`comercial:ver`) — cada creativo publicado
> de la campaña, sus pantallas de DOOHmain y su estado allí (`get_campaigns`): al
> aire, en pausa, finalizada o `null` si no se sabe; y
> `POST /api/creatividades/[id]/doohmain` (`comercial:crear`) — `{ accion: 'pausar' |
> 'reanudar' }`: 400 con otra acción, 404 si no es de la organización, 409 si no está
> publicado o la integración está apagada, 502 si DOOHmain no confirma. Y
> `POST /api/campanas/[id]/playlogs` acepta `tipo: 'pantallas'` (historial por
> pantalla, `get_metrics`). Ver [[integraciones-externas]]. Antes eran 155
> (`integra/v0-12-5`).

> **2026-10-22, noche · una más:** `PATCH /api/campanas/[id]/horario-doohmain`
> (`comercial:crear`) — `{ horario: { horaInicio, horaFin, dias? } }` o
> `{ horario: null }`: el horario INDIVIDUAL de la campaña en DOOHmain, que gana sobre
> la franja programada y la contratada. HH:mm, distintas, días 0..6 sin repetir; 400
> si no; 404 con id que no es uuid o de otra organización. Deja línea en Actividad.

> **2026-10-22, tarde · una más:** `GET /api/campanas/[id]/programacion-doohmain`
> (`comercial:ver`) — lo que se le va a mandar a DOOHmain SIN mandarlo: por
> pantalla, a qué pantalla de DOOHmain va, el creativo, el horario de la franja si
> la hay y las reproducciones por día y en total, más el cliente. Sale de la misma
> consulta que publica (`leerPlan()` en `lib/server/doohmain.ts`). Id que no es
> uuid o campaña de otra organización: 404.

> **2026-10-22 · nueve rutas más (NEG-01, Comercial negociación):** ocho bajo
> `/api/captacion/[id]/` —`ficha`, `contactos` y `contactos/[contactoId]`, `ofertas`
> y `ofertas/[ofertaId]`, `competencia` y `competencia/[competidorId]`, `notas`— y
> `GET /api/geo/buscar`. Están en la sección de captación. Antes eran 143.

Todos son Route Handlers de Next (`app/api/**/route.ts`), servidos bajo el
`basePath` `/spaces-dooh` (`apps/web/next.config.mjs:145`).

> [!tip] 100 medidos el 2026-09-23 con `node scripts/recuentos.mjs`, no copiados
> Decía 99 (21/09). La única ruta nueva es `/api/tickets` (ADR 0038, tickets de
> soporte) — un solo `route.ts` que cuenta como uno aunque exponga tres verbos.
> El script mide sobre el árbol donde se corre; hazlo tú si lo necesitas exacto,
> no confíes en este número pasado un commit.
>
> **2026-10-05: son 124**, y esta nota llevaba **24 rutas sin documentar**: la
> cadena de precio del ADR 0039 (rejilla, volumen, códigos, paquetes),
> captación, energía, el cuestionario de bienvenida, el reporte de
> rentabilidad y los códigos de recuperación del ADR 0028. El título seguía
> diciendo 100. Lista sacada de `find apps/web/app/api -name route.ts`, con los
> verbos exportados y el guard **leído en cada archivo**; las 24 van en sus
> secciones, marcadas «(05/10)».

> [!warning] El host **no** es parte de la API — no lo cablees
> Esta nota decía `https://demo.space-os.io/spaces-dooh/api/...` como si hubiera
> un dominio canónico. Desde el ADR 0022 **cada owner corre su instancia en su
> propio dominio**, y el PADRE sirve `space-os.io` y `demo.space-os.io` desde el
> mismo nginx (`infra/nginx/space-os.io.conf:133` y `:213`; el mismo archivo
> sirve además `prueba.space-os.io` y `spaceos.space-os.io`, `:288` y `:374`,
> verificado el 05/10). Lo único estable de
> una instalación a otra es el `basePath`.

## Cómo leer la columna Guard

| Guard | Qué exige | Definido en |
|---|---|---|
| `PÚBLICO` | Nada. Se auto-protege por token o es bootstrap de sesión. | — |
| `exigir` | Sesión válida + (opcional) permiso `modulo/accion` | `lib/server/auth.ts:183-243` |
| `usuarioActual` | Sesión, **sin** el corte de `debe_cambiar_password` ni el de los códigos de recuperación | `lib/server/auth.ts:124-140` |
| `DESBLOQ` | Además, desbloqueo vigente si el tenant lo exige | `exigirDesbloqueo()`, `lib/server/cambios.ts:275-286` |
| `REAUTH` | Además, desbloqueo **siempre**, ignore el interruptor del tenant | `exigirReautenticacionSiempre()`, `lib/server/cambios.ts:301-306` |
| `SENSIBLE` | `exigir(modulo,accion)` + `exigirDesbloqueo()` juntos | `exigirCambioSensible()`, `lib/server/cambios.ts:316-326` |

> [!important] Los dos borrados de catálogo son **REAUTH**, no SENSIBLE
> `DELETE /api/clientes/[id]` y `DELETE /api/arrendadores/[id]` piden la
> contraseña **siempre**, ignorando el interruptor `tenants.exigir_reautenticacion`.
> No es celo: `SENSIBLE` llama a `exigirDesbloqueo()`, que **deja pasar sin pedir
> nada** cuando el interruptor está apagado — como está por defecto y como está
> en los cinco tenants de producción (`cambios.ts:278`). El de arrendadores era
> `SENSIBLE` hasta `ba6fb09` (26/08): decía que pedía la contraseña y no la pedía.
> Mismo criterio que `/api/usuarios/[id]/restablecer`.

> [!info] El middleware NO valida la sesión
> `apps/web/middleware.ts:176` solo comprueba que **exista** la cookie
> `spaces_sesion` (corre en Edge, sin `pg`). Todas las `/api/` quedan fuera de
> ese gate: **se auto-protegen**. Un endpoint nuevo sin guard queda abierto.

## Autenticación y cuenta

| Método | Path | Guard | Notas |
|---|---|---|---|
| POST | `/api/auth/login` | PÚBLICO | 10/5min por IP. Emite `spaces_sesion` + `spaces_csrf` |
| POST | `/api/auth/logout` | PÚBLICO | Exento de CSRF |
| GET | `/api/auth/me` | usuarioActual | Rellena `spaces_csrf` si falta |
| GET | `/api/auth/metodos` | PÚBLICO | `{"google":bool,"autoregistro":bool}`, `force-dynamic`, `no-store` |
| POST | `/api/auth/forgot` | PÚBLICO | 5/15min IP + 3/h correo |
| GET·POST | `/api/auth/reset` | PÚBLICO | GET valida token, POST aplica. Desde el 06/10 **no** lo apaga `NEXT_PUBLIC_RECUPERAR_PASSWORD` (ADR 0044) |
| GET | `/api/auth/google/inicio` | PÚBLICO | 302 a Google; 503 si apagado |
| GET | `/api/auth/google/callback` | PÚBLICO | Canjea código, abre sesión |
| POST | `/api/signup` | PÚBLICO | 503 salvo `AUTOREGISTRO=1` (fail-closed desde el 14/08; se lee al arrancar, no en el build) |
| POST | `/api/bootstrap` | PÚBLICO | **De un solo uso.** 404 —nunca 401— si falta `BOOTSTRAP_TOKEN`, si no coincide, si `tenants` ya tiene algo o si se pasa de 10/h por IP. 201 solo con los tres cerrojos abiertos. **Desde el 02/11 (ADR 0048) el cuerpo admite `moneda: 'MXN' | 'USD'`** —la de la instancia, para siempre; sin ella MXN; cualquier otra, 400 sin crear nada (`lib/server/moneda-alta.ts`) |
| ~~POST~~ | ~~`/api/auth/codigo`~~ | — | **Retirada el 26/11** ([ADR 0053](../../docs/adr/0053-sin-codigos-de-recuperacion-y-el-dueno-con-contrasena.md)): ya no hay códigos de recuperación; quien pierde el acceso usa `/api/auth/forgot` |
| PATCH | `/api/perfil` | usuarioActual | Exige `passwordActual` |
| GET | `/api/perfil/idioma` | usuarioActual | (03/11, IDIOMA-USUARIO) `{ preferido, disponibles }`: la preferencia de idioma de la interfaz de la PROPIA cuenta (`null` = sigue al navegador; un idioma apagado se lee como `null`) y los idiomas encendidos |
| GET | `/api/perfil/avisos` | usuarioActual | (12/11, AVISOS-CANAL) `{ tipos, activos, telefono, canales }`: qué avisos quiere la PROPIA cuenta por correo, su teléfono de WhatsApp y si cada canal está configurado (`whatsapp` siempre `sembrado`). Ver [[02-Backend/avisos-por-canal]] |
| PUT | `/api/perfil/avisos` | usuarioActual (+ CSRF del middleware) | (12/11) `{ activos: [{tipo, canal}], telefono }`. Deja las preferencias **exactamente** como vienen (lo que falta se apaga). WhatsApp → 400 mientras esté sembrado; teléfono sin código de país → 400. El id sale de la sesión, nunca del cuerpo |
| PUT | `/api/perfil/idioma` | usuarioActual (+ CSRF del middleware) | (03/11) `{ idioma: 'es'\|'en'\|'it'\|'navegador'\|null }`. Solo idiomas **encendidos** (400 si no). El id sale de la sesión, nunca del cuerpo. Deja la cookie `spaces_idioma_cuenta` de esta sesión al día (o la borra con `null`) para que la siguiente petición salga ya en ese idioma. Ver [[03-Frontend/idiomas-es-en]] |
| ~~POST~~ | ~~`/api/perfil/codigos-recuperacion`~~ | — | **Retirada el 26/11** (ADR 0053) |
| GET | `/api/permisos` | exigir | |
| GET | `/api/admin/permisos-matriz` | exigir | |

## Usuarios y organización

| Método | Path | Guard | Nota |
|---|---|---|---|
| GET·POST | `/api/usuarios` | exigir | acepta `entraConGoogle` (sin contraseña) o `invitar` (06/10, ADR 0044: enlace de 72 h; vuelve en `invitacion.enlace` solo si el correo no salió) |
| PATCH | `/api/usuarios/[id]` | exigir | |
| DELETE | `/api/usuarios/[id]` | **REAUTH + DESBLOQ** | Borrado real (09/11): botón «Eliminar» en Administración, con el nombre escrito como confirmación; la bitácora guarda el nombre. Ver [[roles-de-venta]] |
| POST | `/api/usuarios/[id]/restablecer` | **REAUTH + DESBLOQ** | |
| GET·POST | `/api/tenants` | exigir | el admin acepta `entraConGoogle` |
| POST | `/api/tenant-activo` | exigir | Cambio de CRM del super-admin |
| PATCH | `/api/organizacion` | exigir | |
| GET·PATCH | `/api/config` | exigir | Desde el 12/10 el `PATCH` toma `entidadPrincipalId` (uuid de una de [[entidades-fiscales]]) y **rechaza `razonSocial`** con 400 por el `.strict()` (`config/route.ts:92-94`). **Desde el 02/11 (ADR 0048) rechaza `moneda` con 400**, sea cual sea el valor y antes de guardar nada: la moneda de la instancia no se cambia. **Desde el 19/11 (IMP-REQ)** acepta `requisitosImpresion` (los requisitos de arte por omisión de la empresa; mismo esquema que los de una imprenta, se guarda saneado) |
| GET·PUT | `/api/cambios` | exigir | Interruptor de reautenticación |
| POST·DELETE | `/api/cambios/desbloquear` | exigir | |
| GET | `/api/estado` | exigir | Devuelve **todo** el tenant. Desde el 08/10 incluye `usuarios` (id, nombre, rol, activo; sin correo) para nombrar al responsable de cada OT — [[operaciones-y-ot]] |
| GET·POST | `/api/entidades` | `administracion:ver` · `:crear` | Razones sociales **PROPIAS** del owner (17/09). `?inactivas=1` |
| GET·PATCH·DELETE | `/api/entidades/[id]` | `administracion:ver` · `:crear` | `DELETE` es baja **lógica** (`activo = false`) |
| GET·POST | `/api/bienvenida` | `administracion:ver` · `:crear` | (05/10) El cuestionario de las razones sociales del owner: el `POST` crea filas en `entidades_fiscales` y `entidad_roles` (201). Va **después** del alta, nunca dentro del bootstrap de un solo uso — [[cuestionario-bienvenida]] |
| GET·PATCH | `/api/actualizaciones` | `administracion:ver` · `:aprobar` | ADR 0037 — el dueño ve la versión instalada/disponible y aprueba por **DIGEST**, nunca por nombre de versión; `PATCH` con un digest que ya no es el disponible da **409** (comprobado y escrito en el mismo `UPDATE`, ver [[infraestructura-servidor]]). El `GET` trae además `notasDisponibles`, las notas de la versión disponible **revalidadas** al leer (inválidas o de otra versión → `null`) — [[notas-de-version]] |
| GET | `/api/novedades` | sesión (`exigir()` sin módulo) | Las notas de la versión **instalada** (`SPACE_OS_VERSION`; `null` en desarrollo o sin versión) y la lista entera de `novedades.json`, para el diálogo de una vez por versión y la página **Novedades**. **Con sesión siempre**: la versión va tras token en `/api/version` (P6) — [[notas-de-version]] |

> [!warning] `/api/entidades` y `/api/razones-sociales` NO son lo mismo
> `/api/entidades` son las razones sociales **del owner** —quien **PAGA** la
> renta, compra los activos, tramita licencias o vende— y van por
> `administracion`, porque son la identidad fiscal del negocio.
> `/api/razones-sociales` (abajo, en Arrendadores) es la razón social **del
> arrendador**: quien me **COBRA**, y va por `arrendadores`. Detalle en
> [[entidades-fiscales]].
>
> Una de otra organización responde **404**, no 403: un 403 confirmaría que ese
> id existe en alguna parte.

> [!note] Alta con Google (ADR 0012 enmendado, 07/08)
> `POST /api/usuarios` y `POST /api/tenants` aceptan `entraConGoogle: true` y
> entonces **no se manda contraseña**: el servidor genera una con
> `passwordAleatoria()` que nadie ve, a través de `passwordDeAlta()`
> (`lib/server/auth.ts:72-89`, llamada en `usuarios-controller.ts:128` y
> `cuentas-controller.ts:121,141`; las citas anteriores —`:45,74` y `:31,77`—
> ya no apuntaban a nada, verificado el 05/10). Ambos rechazan el alta si Google no está
> habilitado en ese servidor (`googleDisponible`), porque crearían a alguien que
> no puede entrar de ninguna forma. Ver [[flujo-acceso-con-google]].

> [!important] Lo pesado se sirve aparte, nunca dentro de `/api/estado`
> Tres rutas siguen el mismo patrón: `/api/logo/[token]`,
> `/api/creativos/[id]/arte` y —desde el 10/08— `/api/contratos/[id]/documento`
> y `/api/sitios/[id]/media`. Todo lo que se guarda como `data:` URL se sirve
> por su propia ruta y **no** viaja en la hidratación. Ver [[flujo-login]] y el
> apartado de hidratación en [[estado-y-data-fetching]].

> [!danger] `/api/estado` devuelve TODO el tenant
> Campañas, clientes, propuestas y cifras financieras en una sola respuesta.
> Por eso el corte de `debe_cambiar_password` en `exigir()` es incondicional
> (`lib/server/auth.ts:204-210`; el de los códigos de recuperación del ADR 0028,
en `:230-237`) y **no** puede condicionarse a que la ruta
> declare módulo.

## Inventario

| Método | Path | Guard |
|---|---|---|
| GET·POST | `/api/sitios` | exigir |
| PATCH·DELETE | `/api/sitios/[id]` | **DESBLOQ** + exigir |
| POST·DELETE | `/api/sitios/[id]/pausa-legal` | exigir |
| PUT·DELETE | `/api/sitios/[id]/excepciones` | exigir + esMando | (26/11, rama `feat/excepciones-sitio`) Pone o quita `CONTRATO_INCOMPLETO` / `MISMA_CATEGORIA` con motivo; 403 si no es Dueño/Admin, 404 sitio ajeno |
| POST | `/api/sitios/[id]/reubicar` | exigir |
| GET | `/api/sitios/[id]/space-eye` | exigir |
| GET | `/api/sitios/[id]/media` | exigir (`network.ver`) |
| POST | `/api/sitios/import` | exigir |
| POST | `/api/predios` · PATCH `/api/predios/[id]` · POST `/api/predios/[id]/pantallas` | exigir |
| POST | `/api/incidencias` | exigir |
| GET·POST | `/api/almacen` (GET acepta `?tipo=`, catálogo de `lib/almacen-tipos.ts`; desde 30/09) · POST `/api/almacen/[id]/movimiento` | exigir |
| POST | `/api/licencias` · PATCH·DELETE `/api/licencias/[id]` | exigir |
| PATCH | `/api/sitios/[id]/modalidades` | (05/10) **SENSIBLE** `inventario:crear` — tarifas por unidad de venta; ruta aparte porque `sitio_modalidades.tarifa_publicada` es el mismo dinero que `sitios.tarifa_publicada` |
| GET · PATCH | `/api/sitios/[id]/rejilla` | (05/10) `inventario:ver` · **SENSIBLE** `inventario:crear` — la rejilla franja×temporada de la pantalla, [[rejilla-franja-y-temporada]] |
| GET | `/api/vallas/ocupacion?desde&hasta` | (20/11) `inventario:ver` — para el plano de las vallas: `{ desde, hasta, ocupaciones: [{ sitioId, marca, campanaId, campanaNombre, inicio, fin, vallaIds? }] }`, POR SITIO; desde el 26/11 (fase 3) con `vallaIds` cuando la reserva sabe sus vallas (sin el campo = todo el sitio) y con el mismo criterio que `POST /api/vallas/verificar` (no cancelada, tentativa sin caducar, solape inclusivo, solo sitios con vallas activas). Fechas obligatorias, reales y en orden, o 400. Ver [[vallas]] |
| PUT | `/api/vallas/orden` | (24/11) `inventario:crear` — mover con flechas desde el plano: `{ vallaIds }` = la fila ENTERA de un sitio y una cara, de izquierda a derecha, con cada grupo junto; escribe `posicion` 1..n en todas. Si no es la fila completa, mezcla filas, parte un grupo o trae una ajena, 400. Ver [[vallas]] |
| GET·POST | `/api/energia/consumos` | (05/10) `operaciones:ver` · `operaciones:crear` — [[energia-consumos]] |
| DELETE | `/api/energia/consumos/[id]` | (05/10) `operaciones:aprobar` |
| POST | `/api/energia/recibos` | (05/10) `operaciones:crear` — sube los PDF de CFE y **propone**, no guarda nada: el alta sigue siendo `POST /api/energia/consumos`. Pide `crear` aunque no escriba, porque lo que devuelve es el borrador de un alta — [[recibos-cfe-pdf]] |

## Arrendadores y contratos

| Método | Path | Guard |
|---|---|---|
| POST | `/api/arrendadores` | exigir |
| PATCH | `/api/arrendadores/[id]` | **SENSIBLE** |
| DELETE | `/api/arrendadores/[id]` | **REAUTH** + `arrendadores:aprobar` |
| POST | `/api/contratos` | **SENSIBLE** |
| PATCH | `/api/contratos/[id]` | **SENSIBLE** (07/10) acepta `propuestoPor` (ARRENDADOR/ARRENDATARIO) y `motivo`; deja un renglón en `contrato_cambios` con el usuario de la sesión; si estaba enviado a firma, anula el envío. **Firmado** (23/10): exige `motivo` (si no, 400) y archiva la versión firmada |
| GET | `/api/contratos/[id]/cambios` | `arrendadores` ver (07/10): historial de cambios, del más nuevo al más viejo |
| GET | `/api/contratos/[id]/versiones` | `arrendadores` ver (23/10): versiones firmadas archivadas; `?version=N` trae el texto exacto |
| POST | `/api/contratos/[id]/cancelar` | **SENSIBLE** |
| POST | `/api/contratos/[id]/renovar` | **SENSIBLE** |
| GET | `/api/contratos/[id]/documento` | `arrendadores` **o** `finanzas` |
| GET·POST | `/api/contratos/[id]/firma` | exigir. GET trae `huellaDatos`; el POST `enviar` exige `huellaRevisada` (400 sin ella, 409 si los datos cambiaron) y archiva las firmas reales antes de reiniciarlas (23/10) |
| PATCH | `/api/pagos-renta/[id]` | exigir |
| POST | `/api/pagos-renta/[id]/pagar` | **SENSIBLE** |
| GET | `/api/pagos-renta/[id]/adjunto/[tipo]` | exigir |
| POST | `/api/razones-sociales` · PATCH·DELETE `/api/razones-sociales/[id]` | exigir |

## Comercial

| Método | Path | Guard |
|---|---|---|
| POST | `/api/clientes` · PATCH `/api/clientes/[id]` | exigir |
| DELETE | `/api/clientes/[id]` | **REAUTH** + `comercial:aprobar` |
| GET | `/api/propuestas/resumen` | exigir (`comercial:ver`); costo y ganancia solo con `finanzas:ver`; sin `comercial:aprobar`, solo las propias (17/11) | (06/10, PROP-PER) tablero por periodo: generadas, aprobadas, rechazadas, tasa de cierre, ganancia (venta − renta del contrato). (26/11, rama `feat/bonificacion`) Las bonificaciones quedan fuera y viajan aparte en `bonificaciones: { aprobadas, valorLista, cobrado }` |
| GET | `/api/propuestas/conteo-diario` | exigir (`comercial:ver`); sin `comercial:aprobar`, solo lo propio (sale de la sesión) | (17/11, CONTEO-DIA) creadas y aprobadas por día y por vendedor, en la zona del negocio; 30 días por omisión, 92 como máximo. Ver [[conteo-campanas-por-dia]] |
| POST | `/api/propuestas` · PATCH `/api/propuestas/[id]` | exigir (`comercial:crear`). Desde `17fbd252` (01/10) el `POST` **recalcula la tarifa** de cada línea en el servidor; un precio distinto al centavo exige además `comercial:aprobar` del rol de la sesión, o 403 y no se guarda nada. (26/11, rama `feat/bonificacion`) El `POST` acepta `bonificaCampanaId` (campaña pagada del mismo cliente; 404/409 si no); el `PATCH` a APROBADA de una bonificación exige DUENO o ADMINISTRADOR (403) |
| POST | `/api/propuestas/[id]/items` | (29/10, PROP-COMPLETA) `comercial:crear`. Agrega sitios a una BORRADOR o ENVIADA (sube versión) con el periodo de la propuesta; cuerpo `{ items }` como el alta y la MISMA tarifa del servidor (403 si una vendedora se aparta); otro estatus → 409 |
| POST | `/api/propuestas/competencia` | (20/11, PROP-MARCA) `comercial:crear` (no `inventario:ver`). `{ marca?, clienteId?, fechaInicio, fechaFin, sitioIds }` → `{ avisosCompetencia }`: la competencia de marcas de Vallas sin guardar nada; marca vacía = el cliente. Solo avisa; el aviso no lleva la campaña rival. `POST /api/propuestas` y `…/items` devuelven el mismo `avisosCompetencia` tras guardar, y aceptan/devuelven `marca` (máx. 120, vacía → null); el `PATCH` acepta `{ marca }` |
| DELETE | `/api/propuestas/items/[id]` | (29/10, PROP-COMPLETA) `comercial:crear`. Quita un sitio (BORRADOR o ENVIADA, sube versión); nunca el último (409); de otra organización → 404 |
| DELETE | `/api/propuestas/[id]` | (29/10, PROP-COMPLETA, R5) `comercial:crear`. Borra un **BORRADOR** con sus líneas y su canje (devuelve el uso del cupón); otro estatus o con campaña → 409; de otra organización → 404 |
| GET·PATCH | `/api/propuestas/[id]/imprenta-visible` | (17/11, SEG-CLIENTE) GET `comercial:ver` → `{ imprentaVisible, puedeCambiar }`; PATCH `comercial:crear` con `{ visible }`. **Oculta por omisión** (decisión del dueño): solo el vendedor que creó la propuesta (`usuario_id`) o un rol superior (ADR 0040; Dueño/Admin siempre; roles fuera de venta nunca) → si no, 403 sin escribir. Capas: `imprenta-visible-controller.ts` → `imprenta-visible-repo.ts`; regla pura `puedeCambiarImprentaVisible` en `lib/seguimiento-campana.ts` |
| GET | `/api/propuestas/[id]/fotos` | (20/11) `comercial:ver` + `siNoEsSuya` (vendedor ajeno → 404). `{ sitios: [{ sitioId, nombre, fotos }] }`: las fotos de CADA sitio de la propuesta en UNA consulta, filtradas con `fotosMostrables`, `no-store`. El cuadro «Fotos de las pantallas» de la ficha. Capas: `propuestas-fotos-controller.ts` → `propuestas-fotos-repo.ts` |
| POST | `/api/propuestas/[id]/enviar` | (29/10, PROP-COMPLETA) `comercial:crear`. Cuerpo `{ para, mensaje? }`. Manda la liga por correo (canal de operación, copia a quien envía) y **después** deja la propuesta ENVIADA; si Resend falla, 502 y no cambia nada; sin correo configurado solo cambia el estatus (`correo: 'no_configurado'`). Vale para BORRADOR y ENVIADA (reenviar); lo demás 409 — `lib/server/propuestas-envio.ts` |
| POST · DELETE | `/api/propuestas/[id]/paquete` | (05/10) `comercial:crear` — aplicar o quitar un paquete cerrado; el cuerpo lleva **solo** `paqueteId`, el precio lo copia el servidor bajo RLS — [[paquete-cerrado]] |
| PATCH | `/api/propuestas/items/[id]` | exigir |
| POST | `/api/propuestas/[id]/generar-campana` | exigir (`comercial:crear`). (13/10) Cuerpo opcional `{ clienteId }` (UUID, si no 400): pone el cliente a una APROBADA que no lo tenía —solo anunciante de esta organización y con el mismo IVA del snapshot; si no, 409— y genera |
| GET · POST · DELETE | `/api/propuestas/[id]/codigo` | `comercial:ver` (leer: estado del cupón y `puedeAprobarCodigo`, COD-03) · `comercial:crear` (aplicar —nace **PENDIENTE**; en una RECHAZADA la reactiva a BORRADOR— y quitar); ver [[codigo-promocional]] |
| POST | `/api/propuestas/[id]/codigo/decision` | `comercial:aprobar` — aprobar o rechazar (con motivo) el cupón PENDIENTE; `.strict()`; 409 si no está pendiente, 404 si es de otra organización (COD-03, 30/09) |
| POST | `/api/reservar` | exigir |
| PATCH | `/api/reservas/[id]/creativo` | exigir |
| POST | `/api/creatividades` · PATCH·DELETE·PUT `/api/creatividades/[id]` | exigir |
| GET | `/api/creativos/[id]/arte` | `comercial:ver`, o `imprenta:ver` si la campaña del creativo tiene orden de impresión (17/11) |
| POST | `/api/campanas/[id]/confirmar` | exigir |
| POST | `/api/campanas/[id]/contrato` | exigir |
| GET·PUT | `/api/campanas/[id]/vallas` | (26/11, venta por valla fase 3) Solo con `VALLAS=1` (si no, 404). GET `comercial:ver`: `{ reservas: [{ reservaId, sitioId, sitioNombre, vallas: [{ vallaId, numero, grupoId, grupoNumero, grupoModo, creatividadId }] }], creativos }` · PUT `comercial:crear`, `{ reservaId, vallaId, creatividadId | null }`: la imagen de esa valla, o de todo su grupo si es de una sola imagen. Reserva ajena o valla fuera de la reserva → 404; creativo de otra campaña → 400. Ver [[vallas]] |
| GET·POST | `/api/campanas/[id]/extender` | GET `comercial:ver` (las extensiones con su contrato) · POST `comercial:crear`, `{ fechaFin, contratoUrl }`: sin el contrato firmado de la extensión, 422 (EXT-CONTRATO, 29/10); ver [[comercial-propuestas-campanas]] |
| POST | `/api/campanas/[id]/oc` | exigir |
| POST | `/api/campanas/[id]/validar` | `comercial:crear` **y** rol Dueño o Administrador (`puedeAprobarEnCampana`, 18/11): cualquier otro rol, 403; ver [[comercial-propuestas-campanas]] |
| POST | `/api/campanas/[id]/reintentar-publicacion` | `comercial:crear` — vuelve a mandar a DOOHmain una publicación YA aprobada, sin cambiar la campaña (13/10); ver [[integraciones-externas]] |
| GET | `/api/campanas/[id]/envios-cliente` | `comercial:crear` **y** `puedeAprobarEnCampana` (Dueño/Administrador; 403 a los demás) — (18/11, ENVIO-CLIENTE) los envíos PENDIENTES del cliente de esa campaña, sin el archivo |
| GET·POST | `/api/campanas/[id]/envios-cliente/[envioId]` | igual — GET sirve la imagen (vista previa, `no-store`, CSP `sandbox`); POST `{ accion: 'aprobar' }` crea el creativo YA aprobado (`crearCreatividadCtrl` + `validarCreatividad`, autoasignación incluida), borra el envío y, si la campaña es digital con la publicación aprobada, publica como «Volver a publicar»; `{ accion: 'rechazar', motivo? }` deja el motivo y borra el archivo. 404 si el envío no es de ESA campaña y tenant |
| POST | `/api/campanas/[id]/creativos/repartir` | exigir |
| POST | `/api/campanas/[id]/enviar-dominio` | exigir |
| GET·POST | `/api/campanas/[id]/playlogs` | exigir — POST con `tipo: 'pantallas'` consulta `get_metrics` de las pantallas donde se publicó (29/10) |
| GET | `/api/campanas/[id]/doohmain-estado` | `comercial:ver` — estado de cada creativo publicado en DOOHmain (29/10) |
| POST | `/api/creatividades/[id]/doohmain` | `comercial:crear` — pausar o reanudar en DOOHmain (29/10) |
| POST | `/api/campanas/[id]/facturar` | **SENSIBLE** |
| GET · PUT | `/api/campanas/franja-programada` | `comercial:ver` · `comercial:aprobar` — la franja en que **se transmite** (PROG-01, 30/09), en bloque y atómico; ver [[rejilla-franja-y-temporada]] |
| POST | `/api/ordenes-compra` | exigir |
| GET·POST | `/api/oportunidades` | (17/11, ADR 0051) `comercial:ver` · `comercial:crear` — el vendedor ve **las suyas**; quien tiene `comercial:aprobar`, todas. Ajena = 404 — [[crm-oportunidades]] |
| GET·PATCH | `/api/oportunidades/[id]` | (17/11) `comercial:ver` · `comercial:crear` — ficha con línea de tiempo y cotizaciones; cerrada = 409 al editar |
| POST | `/api/oportunidades/[id]/etapa` | (17/11) `comercial:crear` — deja la fila `ETAPA` en la misma transacción; perderla exige motivo |
| POST | `/api/oportunidades/[id]/actividades` | (17/11) `comercial:crear` — llamada, visita, junta, correo, WhatsApp o nota; solo se añade |
| GET·POST | `/api/captacion` | (05/10) `captacion:ver` · `captacion:crear` — [[captacion]] |
| GET·PATCH | `/api/captacion/[id]` | (05/10) `captacion:ver` · `captacion:crear` |
| POST | `/api/captacion/[id]/avances` | (05/10) `captacion:crear` |
| POST | `/api/captacion/[id]/decision` | (05/10) `captacion:aprobar` — el segundo clic contesta 409: solo una petición reclama el prospecto |
| PATCH | `/api/captacion/[id]/ficha` | (22/10, NEG-01) `captacion:crear` — tipo de espacio, búsqueda del responsable 1..5 (la 5 exige quien firme, 409), visibilidad, medidas, presupuesto y ubicación (`PIN`/`BUSCADOR`; `GPS` es 400: pendiente). Quien fija la ubicación sale de la sesión. En revisión o perdido, 409 — [[03-Frontend/comercial-opex]] |
| POST | `/api/captacion/[id]/contactos` | (22/10) `captacion:crear` — `esLegal` marca a quien firma |
| PATCH·DELETE | `/api/captacion/[id]/contactos/[contactoId]` | (22/10) `captacion:crear` — al único que firma en la etapa 5 no se le quita la firma ni se borra (409) |
| POST | `/api/captacion/[id]/ofertas` | (22/10) `captacion:crear` — oferta de renta al DUEÑO; la versión la pone el servidor |
| PATCH | `/api/captacion/[id]/ofertas/[ofertaId]` | (22/10) `captacion:crear` — solo estado y notas; aceptada y rechazada son finales (409). Sin DELETE (405) |
| POST | `/api/captacion/[id]/competencia` | (22/10) `captacion:crear` |
| PATCH·DELETE | `/api/captacion/[id]/competencia/[competidorId]` | (22/10) `captacion:crear` |
| GET·POST | `/api/captacion/[id]/notas` | (22/10) `captacion:ver` · `captacion:crear` — solo se añaden; el autor sale de la sesión |
| GET | `/api/geo/buscar` | (22/10) `captacion:ver` — `?q=` → candidatos de dirección. Pregunta a Nominatim POR EL SERVIDOR: 1/s global, 30 por persona cada 10 min, memoria 24 h; 400 si `q` < 3 letras, 429 al pasarse, 502 si el buscador falla (`lib/server/geo-buscar.ts`). **(29/10, UBIC-01)** Unas coordenadas o un enlace largo de Google Maps vuelven como UN punto sin salir a la red (`proveedor: coordenadas`/`enlace`); un enlace corto `maps.app.goo.gl` se sigue en el servidor (`lib/server/geo-enlace.ts`); otro dominio o coordenadas fuera de rango, 400. Con `GOOGLE_MAPS_SERVIDOR_KEY` las direcciones van a la Geocoding API de Google (`proveedor: google`, con `placeId`); sin ella, a Nominatim |

> En TODAS las rutas de `/api/captacion/[id]/…` un espacio de otro vendedor (sin
> `captacion:aprobar`) o de otra organización es **404, no 403**, y un id que no
> es uuid también: `soloDe()` de `captacion-controller.ts`, con el prospecto
> bloqueado (`negociacion-repo.ts`). `GET /api/captacion` acepta además
> `?tipos=PREDIO,PANTALLA`.

## Precios — la cadena del ADR 0039 (05/10)

Todo lo que escribe va por **SENSIBLE** (`exigirCambioSensible('precios',
'crear')`) y lo que lee por `exigir('precios', 'ver')`. El módulo `precios`
agrupa las cuatro pantallas en `lib/modulos.ts:77-83`.

| Método | Path | Guard | Nota |
|---|---|---|---|
| GET·POST | `/api/rejilla/franjas` | `precios:ver` · SENSIBLE | El `GET` trae el catálogo entero, franjas **y** temporadas — [[rejilla-franja-y-temporada]] |
| PATCH·DELETE | `/api/rejilla/franjas/[id]` | SENSIBLE | |
| POST | `/api/rejilla/temporadas` | SENSIBLE | **No hay `GET` propio**: sale por el de franjas. El solape de temporadas está prohibido |
| PATCH·DELETE | `/api/rejilla/temporadas/[id]` | SENSIBLE | |
| GET·POST | `/api/volumen/escalas` | `precios:ver` · SENSIBLE | [[descuento-por-volumen]] |
| PATCH·DELETE | `/api/volumen/escalas/[id]` | SENSIBLE | |
| GET·POST | `/api/codigos-promocionales` | `precios:ver` · SENSIBLE | [[codigo-promocional]] |
| PATCH·DELETE | `/api/codigos-promocionales/[id]` | SENSIBLE | |
| GET·POST | `/api/paquetes` | `precios:ver` · SENSIBLE | [[paquete-cerrado]] |
| PATCH·DELETE | `/api/paquetes/[id]` | SENSIBLE | |

> [!warning] El comentario de `propuestas/[id]/paquete/route.ts` dice otro módulo
> La cabecera de esa ruta afirma que crear un paquete vive en `/api/paquetes`
> «con `exigirCambioSensible('inventario', …)`». **El código dice `precios`**
> (`app/api/paquetes/route.ts`, verificado el 05/10). Manda el código; el
> comentario quedó del diseño anterior al módulo `precios`. No se corrige desde
> aquí: esta tarea no toca código.

## Operaciones e imprenta

| Método | Path | Guard |
|---|---|---|
| GET·POST | `/api/ot` | exigir |
| GET | `/api/ot/[id]` | exigir |
| POST | `/api/ot/[id]/cerrar` | exigir |
| PATCH | `/api/ot/[id]/costo` | exigirCambioSensible (`operaciones.costear`) · **409** si la OT está `COMPLETADA` (desde el 08/10; de otra organización, 404) — [[costo-real-de-ot]] |
| PATCH | `/api/ot/[id]/checklist` | exigir (`operaciones.crear`) — un punto por petición, 2026-09-30 |
| GET·POST | `/api/impresion` · PATCH `/api/impresion/[id]` | exigir — (20/11, FLUJO-CREA) el `POST` acepta `fechaEspecial` (`YYYY-MM-DD` que exista; si no → 400 «Fecha inválida») y un `sitioId` de otra organización → 400 «Sitio no encontrado». Las órdenes traen `fechaEspecial`. (26/11, venta por valla fase 4) Con `VALLAS=1`, la orden de un sitio cuya reserva sabe sus vallas trae `vallas: [{ numero, vallas, ancho, alto, creativoId, creativoNombre }]` (el grupo de una sola imagen, UNA pieza); sin eso, el campo no viaja |
| GET | `/api/impresion/pendientes` | exigir `imprenta.ver` — (20/11, FLUJO-CREA) sitios **fijos** con creativo aprobado y sin orden de impresión («Por mandar a impresión»), derivados sin tabla (`lib/pendientes-creativo.ts`). Capas `pendientes-creativo-controller.ts` → `pendientes-creativo-repo.ts`. (26/11) Con `VALLAS=1`, el pendiente de un sitio de vallas trae las mismas `vallas` (piezas) que la orden |
| GET | `/api/creativos/pendientes` | exigir `comercial.ver` — (20/11, FLUJO-CREA) la «tarea 1» completa: `POR_APROBAR` (con origen CLIENTE/INTERNO), `IMPRIMIR` y `PROGRAMAR` |
| PATCH | `/api/impresion/[id]/fecha-especial` | exigir `imprenta.crear` — (20/11, FLUJO-CREA) `{ fechaEspecial: 'YYYY-MM-DD' \| null }`: la fecha requerida, que manda sobre el inicio de la campaña en la cola. Fecha que no existe → 400; id no uuid, ajeno o inexistente → 404 |
| PATCH | `/api/impresion/[id]/encuadre` | exigir `imprenta.crear` — (01/12, VALLAS-ENCUADRE) `{ encuadreVallas: {...} }`: qué pedazo de la imagen va en cada valla. Se sanea antes de guardar (`lib/vallas/encuadre.ts`); `{}` vuelve al corte de siempre; sin la clave → 400; id no uuid, ajeno o inexistente → 404 |
| PATCH | `/api/impresion/[id]/prueba-color` | exigir |
| GET·POST | `/api/campanas/[id]/cambios-arte` | GET `comercial.ver` → `{ cambios, historial }`: las fechas de cambio de arte y qué estuvo al aire de cada creativo. POST `comercial.crear` `{ fecha, nota? }` → 201; fecha que no existe → 400; campaña ajena → 404 (01/12, CAMBIO-ARTE) |
| PATCH·DELETE | `/api/campanas/[id]/cambios-arte/[cambioId]` | `comercial.crear` — PATCH `{ hecho: boolean }` marca hecho o reabre; DELETE lo quita; ajeno o inexistente → 404 (01/12, CAMBIO-ARTE) |
| GET·POST | `/api/campanas/[id]/cambios-programados` | GET `comercial.ver` → los cambios de creativo programados de la campaña. POST `comercial.crear` **y Dueño o Administrador** (si no, 403) `{ ejecutarEn, eliminar[], aprobar[] }` → 201; hora pasada, a menos de 10 min o fuera de la campaña → 400; publicación sin aprobar o campaña impresa → 409; campaña ajena → 404 (07/12, [[02-Backend/cambio-de-creativo-programado]]) |
| DELETE | `/api/campanas/[id]/cambios-programados/[cambioId]` | `comercial.crear` y Dueño o Administrador — cancela uno PENDIENTE; ya resuelto → 409 (07/12) |
| PATCH | `/api/impresion/[id]/imprenta` | exigir `imprenta.crear` — (19/11, IMP-REQ) `{ imprentaId \| null }`: la imprenta que imprime la orden. Ajena o dada de baja → 400; id no uuid → 404 |
| GET·POST | `/api/imprentas` · PATCH `/api/imprentas/[id]` | exigir `imprenta.ver` / `imprenta.crear` — (19/11, IMP-REQ) proveedores de impresión con sus requisitos de arte (`{ nombre, requisitos?, activo? }`, zod `.strict()`); nombre repetido en la organización → 409; **sin DELETE** (baja lógica). Capas `imprentas-controller.ts` → `imprentas-repo.ts`. El alta de `POST /api/impresion` acepta `imprentaId` |

## Finanzas

| Método | Path | Guard |
|---|---|---|
| POST | `/api/cobranzas/[id]/pagar` | **SENSIBLE** (06/10) acepta `fecha` (día en que entró el dinero, nunca futura); deja un renglón en `cobranza_abonos`; pagar lo ya pagado es 409. (19/10) Acepta `comprobanteUrl` opcional (PDF/imagen, 5 MB), en el mismo renglón; inválido = 422 sin pago |
| GET | `/api/finanzas/resumen` | exigir (`finanzas.ver`) | (06/10, ADR 0046) `?periodo=mes\|mes-anterior\|trimestre\|trimestre-anterior\|anio\|rango[&desde&hasta][&cliente]` → resumen del periodo y movimientos del estado de cuenta. Cliente ajeno = 404 |
| POST | `/api/cobranzas/[id]/recordar` | exigir |
| GET | `/api/cobranzas/[id]/abonos` | exigir (`finanzas.ver`) · (19/10, COB-COMP) los pagos de una cobranza con fecha, quién y `tieneComprobante`; **no** trae el archivo. Cobranza ajena = 404 |
| PATCH | `/api/cobranzas/[id]/abonos/[abonoId]` | exigir (`finanzas.crear`) · (19/10) `{ comprobanteUrl }` adjunta o reemplaza el comprobante; cuerpo `.strict()`, no toca importe ni fecha; abono de otra cobranza = 404 |
| GET | `/api/cobranzas/[id]/abonos/[abonoId]/comprobante` | exigir (`finanzas.ver`) · (19/10) sirve el archivo con su `Content-Type`, `no-store`; sin comprobante = 404 |
| GET | `/api/reportes/rentabilidad` | (05/10) `finanzas:ver` — el reporte ya agregado en el servidor (`?dimension=&granularidad=&desde=&hasta=`), para no derivarlo en el navegador desde `/api/estado` — [[reportes-rentabilidad]] |

## Notificaciones e integraciones

| Método | Path | Guard |
|---|---|---|
| GET | `/api/notificaciones/nuevas` | exigir — sin lo que **esta persona** borró (21/10) |
| POST | `/api/notificaciones/[id]/leer` | exigir — leída **para quien la lee**; 404 si es de otra empresa o el id no es uuid (21/10) |
| DELETE | `/api/notificaciones/[id]` | exigir — **(21/10, nueva)** la quita de la bandeja de quien la borra; 404 igual que `leer` |
| POST | `/api/notificaciones/archivar-todas` | exigir — vacía la bandeja de **quien la pulsa**, no la de toda la empresa (21/10) |

> [!important] 2026-10-21 · NOTIF-USUARIO — leer y borrar son de CADA PERSONA
> Hasta ese día `leer` y `archivar-todas` escribían `leida`/`archivada_en` en
> la fila compartida de `notificaciones`: un vendedor que vaciaba su panel se lo
> vaciaba al Dueño. Ahora escriben en `notificaciones_usuario` (ver
> [[04-Datos/esquema]]) con el usuario de la **sesión**, y las lecturas
> (`/api/estado` y `nuevas`) lo filtran por persona. Lo mide
> `lib/test/notificaciones-por-usuario.e2e.test.ts`, con dos personas de la
> misma empresa y una de otra.
| GET | `/api/integraciones` | exigir |
| GET | `/api/integraciones/doohmain/pantallas` | `inventario:ver` — las pantallas que ve la cuenta de DOOHmain, para la ficha; 200 con lista vacía y el motivo si DOOHmain no contesta (13/10) |

> [!warning] `leer-todas` no existe: se llama `archivar-todas`
> Esta tabla listó `POST /api/notificaciones/leer-todas` desde el 07/08 hasta el
> **27/08**, y esa ruta da **404** desde el 10/08 — verificado en producción ese
> mismo día ([[2026-08-10]]). La sustituyó `archivar-todas`, que además de marcar
> leída **archiva** (`app/api/notificaciones/archivar-todas/route.ts:8-11`); el
> cliente la llama en `apps/web/lib/data/estado-api.ts:109-110`. [[manual-tecnico-2026-09-15]]
> llevaba **trece días** señalando el error de esta nota sin que nadie lo
> arreglara: una discrepancia anotada en otra nota no se corrige sola.

## Space Eyes (ADR 0045, desde v0.11.0)

Once rutas, todas con el permiso de **inventario**: hablan con el Space Eye de
**esta** instancia y nunca exponen su dirección ni su llave al navegador.
Detalle en [[08-Manuales/manual-tecnico-space-eyes]].

| Método | Ruta | Guard | Notas |
|---|---|---|---|
| GET | `/api/space-eyes` | `inventario:ver` | Lista de equipos |
| GET | `/api/space-eyes/[id]` | `inventario:ver` | Ficha; un equipo de otro dueño responde igual que uno inexistente. GPS siempre numérico (`gpsDeFoto`) |
| POST | `/api/space-eyes/[id]/captura` | `inventario:crear` | Pide una foto al equipo |
| GET | `/api/space-eyes/[id]/creativos` · `/fallas` · `/telemetria` | `inventario:ver` | Pestañas de la ficha |
| GET | `/api/space-eyes/foto` | `inventario:ver` | Sirve la foto o su miniatura con `Cache-Control: private, max-age=3600` (`foto/route.ts:76`) |
| GET | `/api/space-eyes/descarga/[tipo]` | `inventario:ver` | Descargas (álbum, kit) |
| GET | `/api/space-eyes/alta` | `inventario:ver`, o `:crear` si pide testigo | Códigos de vinculación |
| GET | `/api/space-eyes/campanas/excel` | `inventario:ver` **y** un rol de la entrada «Space Eyes → Campañas» de `NAV` (Dueño, Administrador, venta) | El Excel de las campañas detectadas (19/11): `?desde&hasta` en `AAAA-MM-DD` (sin ellas, el mes en curso), `&equipo&campana`. Sin Space Eye, datos de demostración marcados. 400 fechas malas, 503 si Space Eye no responde |
| GET·POST·PUT·DELETE | `/api/space-eyes/se/[...ruta]` | `inventario:ver` al leer, `:crear` al escribir; **fijar el encuadre** (`camera`, `stream-rotation` y `pantalla` de un equipo) solo el Dueño (19/10, `puedeEncuadrar`) | Pasarela al API de Space Eye con la llave de la instancia |

Las **solicitudes de activación** que se ven arriba del módulo en el PADRE no
son de aquí: vienen de `/flota/solicitudes.json`, del panel de flota (ver
Flota).

## Flota

| Método | Path | Guard | Notas |
|---|---|---|---|
| GET | `/api/version` | PÚBLICO / token | Sin `x-flota-token` devuelve solo `{ok}`; con él, `version`, `ultimaMigracion`, `base`, `canal` y `uptime`. **503 si la base no contesta** — es el `SALUD_URL` de `infra/scripts/update.sh`, y la anterior (`/api/auth/metodos`) daba 200 con Postgres muerto |

> [!note] 2026-11-11 · `PUT /api/admin/permisos-matriz` y `GET /api/instancia/campos-pantalla`
> El primero cambia UNA casilla de la matriz (solo el Dueño, contraseña propia,
> 409 con varias organizaciones) — [[roles-de-venta]]. El segundo dice qué
> campos del alta de pantalla oculta esta instancia (sesión + `inventario.ver`) —
> [[03-Frontend/campos-ocultos-pantalla]].

## Network (app externa)

| Método | Path | Guard | Notas |
|---|---|---|---|
| GET | `/api/network/espacios` | token `x-network-token` | Pantallas con el switch «En la Network» encendido: ficha pública y días libres en `?desde=&hasta=` (máx. 366 días). 401 sin token; cerrada si falta `NETWORK_TOKEN` — [[network-api]] |
| GET | `/api/network/espacios/[id]/foto` | token `x-network-token` | Bytes de la foto principal; 404 si no existe, si el switch está apagado o si no tiene foto |

> [!important] `/api/version` no dice **nada** del negocio del owner, a propósito
> Ni organizaciones, ni usuarios, ni una cifra. El panel de flota es de AS OOH y
> la instancia es del owner (ADR 0022): una ruta de telemetría es justo por donde
> esa promesa se erosiona sin que nadie lo note. La prueba afirma **las claves
> exactas** del cuerpo, así que una clave nueva la rompe en vez de colarse
> (`apps/web/app/api/version/route.ts:31-39`).

> [!note] `esElPanel()` y `tokenCoincide()` se mudaron a `lib/server/flota.ts`
> Nacieron dentro de `app/api/version/route.ts` (F6.1), cuando solo había una
> ruta que el panel consumía. Con `/api/tickets` (ADR 0038, abajo) llegó una
> segunda, y la alternativa era copiar una comparación en tiempo constante —la
> copia que diverge es justo la que nadie mira—. `version/route.ts` **no
> cambió de comportamiento**, solo de dónde importa la función; su prueba de
> claves exactas sigue intacta.

## Tickets de soporte (ADR 0038)

El dueño de una instancia escribe una incidencia desde Administración, y AS OOH
la ve y la contesta desde `/flota/tickets` en el PADRE. Toda la ruta vive en un
solo `route.ts` sin segmento `[id]`: el panel manda el `id` en el cuerpo del
`PATCH`.

| Método | Path | Guard | Notas |
|---|---|---|---|
| GET | `/api/tickets` | **Dos caminos** — ver el aviso de abajo | Con `x-flota-token` válido: PÚBLICO, y devuelve los tickets de **toda la instancia**. Sin él, o con uno inválido: `administracion:ver`, y devuelve solo los del tenant en sesión |
| POST | `/api/tickets` | `administracion:crear` | Abre un ticket para el tenant en sesión. Folio `TK-AAAA-NNNN` (ámbito `ticket` de `folios.ts`). `estado` no es un campo aceptado por el `.strict()` del controlador — nace `ABIERTO` siempre, nunca lo manda el cliente |
| PATCH | `/api/tickets` | PÚBLICO por `x-flota-token`, **sin camino de sesión** | Solo el panel. Responde (`respuesta`), mueve el `estado`, o las dos cosas — nunca una porque llegó la otra (ADR 0038: responder no es resolver). Sin token válido: 401 y nada se toca. **Un ticket `CERRADO` no se toca: 409** — ver el aviso de abajo |

> [!warning] Un ticket `CERRADO` ya no admite respuesta ni cambio de estado (409)
> El guard está en el `where` del propio `update`
> (`apps/web/lib/server/tickets-repo.ts`, `actualizarTicketDesdePanel`):
> `where id = $1 and estado <> 'CERRADO'`. Va ahí, y no en un `select` previo,
> porque una sola sentencia no deja ventana entre comprobar y escribir — el
> mismo criterio que `estatus <> 'PAGADO'` en `arrendadores-repo.ts`.
>
> **Cero filas dice dos cosas a la vez**, y no son la misma: si el ticket no
> existe, sigue siendo `404`; si existe y está cerrado, es `409` con su motivo.
> Para distinguirlas hay una lectura de diagnóstico que ocurre **después** y
> **solo** cuando el `update` no tocó nada: el camino feliz sigue costando una
> sola ida a la base.
>
> **`RESUELTO` no se bloquea, y es una decisión tomada.** «Resuelto» es una
> hipótesis de AS OOH, y el cliente puede volver con un «pues sigue pasando»;
> bloquearlo dejaría el panel sin forma de corregir una resolución prematura.
> `CERRADO` es el único de los cuatro que significa «esta conversación se
> acabó».
>
> El panel (`apps/flota/servidor.mjs`, `paginaTickets()`) **no pinta
> formulario** para un ticket cerrado y dice por qué. Eso no es una segunda
> cerradura —una pantalla no puede serlo—: es no invitar a nadie a escribir una
> respuesta que se va a perder. **Reabrir un ticket cerrado no existe hoy**: si
> hiciera falta, necesita un camino explícito, no quitar este guard.

> [!danger] El `GET` atraviesa TODOS los tenants a propósito cuando lo pide el panel — zona roja R2
> No es un descuido: es el diseño. `listarTicketsDeLaInstancia()` usa `qRaw`
> (`apps/web/lib/server/tickets-repo.ts:120-127`) — sin `app.tenant_id`, así que
> la RLS de `tickets` no corta— porque el panel de AS OOH pregunta por su
> bandeja de soporte completa, de cualquier organización. El orden en el `GET`
> importa: primero se comprueba `esElPanel(req)` y solo si es falso se pide
> sesión, porque el panel no tiene cookie que mandar
> (`apps/web/app/api/tickets/route.ts:65-87`). `esElPanel()` es fail-closed —sin
> `FLOTA_TOKEN` configurado nadie es el panel—, así que la cabecera no puede
> saltarse el guard de sesión: solo identifica a quien ya conocía el secreto.
> Está probado EN PAREJA a propósito: que el lado del cliente aísla y que el
> lado del panel atraviesa. Una sola de las dos pruebas no demuestra nada — un
> guard roto pasaría la primera. Si alguien "arregla" esto filtrando por tenant,
> rompe el panel de flota, no un bug.

> [!warning] Solo quien puede abrir Administración puede escribir un ticket
> `POST /api/tickets` exige `administracion:crear`. Un operario que encuentra un
> fallo montando una lona **no puede reportarlo** desde ahí: tendría que
> pedírselo a alguien con acceso a Administración. Es una limitación real de
> esta versión, no un permiso que falte configurar — el ADR 0038 la deja fuera
> a propósito.

> [!note] Nadie ha mirado la pantalla del cliente con un navegador
> `TicketsPanel.tsx` (`apps/web/components/demo/admin/`) pasa las pruebas
> unitarias y las e2e de la ruta, pero **no se verificó visualmente**. No se
> sabe si se ve bien, solo que la API que consume responde lo que promete.

## Públicos por token (sin sesión)

Estos **no** dependen de la cookie: la credencial es el token del enlace. Por eso
están exentos de CSRF (`middleware.ts:119-133`; `/api/bootstrap` entró en esa lista
el 26/08 y su cerrojo real es que `tenants` esté vacía, no el token).

| Método | Path | Credencial |
|---|---|---|
| GET | `/api/portal/[token]` | `campanas.portal_token` |
| GET·POST | `/api/firma/[token]` | token de firma del contrato |
| GET·POST | `/api/propuestas/publica/[id]` | `propuestas.token_publico` — con el cupón **PENDIENTE** (COD-03) el GET no lo trae ni en el JSON y su total va sin él; el POST acepta **sin** cupón y devuelve el uso. (20/11) Con **más de una valla activa** entre los sitios de la propuesta el GET añade `planoVallas: { sitios, vallas, grupos }` (ids opacos, sin ocupación ni marcas; ver [[vallas]]); con 0 o 1 el campo no viene. Capas: `vallas-publicas-controller.ts` → `vallas-publicas-repo.ts` (bajo `qConTenant` con el tenant del token, R2) |
| GET | `/api/propuestas/publica/[id]/sitios/[sitioId]` | `propuestas.token_publico` — (18/11, FOTOS-UBIC) fotos y ubicación de UNA pantalla que sea renglón de esa propuesta, para «Ver fotos y ubicación» de la liga: `{ nombre, tipoMedio, direccion, alcaldia, ciudad, estado, lat, lng, fotos }` en lista blanca. Mismo 404 para token falso y sitio ajeno. Límite 60/min por IP. Capas: `fotos-sitio-publico-controller.ts` → `fotos-sitio-publico-repo.ts` (bajo `qConTenant` con el tenant del token, R2) |
| POST | `/api/propuestas/publica/[id]/creativos` | `propuestas.token_publico` — (18/11, ENVIO-CLIENTE) el cliente manda su creativo desde la liga: `{ archivo (data URL JPG/PNG/WebP), nombre?, sitioId?, ancho?, alto? }` → 201 `{ ok, nombre, estatus: 'PENDIENTE' }`, nada más. Escribe SOLO en `envios_creativo_cliente` (+ aviso y bitácora); **nunca** en `creatividades` ni DOOHmain. 404 token falso o mal formado · 409 sin campaña, o campaña que ya no admite material · 400 tipo, JSON o pantalla ajena (y falta elegir con varias) · 413 > 4 MB · 422 bytes que no son lo que dicen (la validación de `crearSchema`) o proporción fuera de ±3 % del sitio elegido, leída de la cabecera del archivo (un sitio sin medida no la exige) · 429 por IP (10 cada 10 min) o por campaña (10 al día). Capas: `envio-cliente-publico-controller.ts` → `seguimiento-publico-repo.ts` + `envio-cliente-publico-repo.ts` (bajo `qConTenant`, R2) |
| GET | `/api/propuestas/publica/[id]/seguimiento` | `propuestas.token_publico` — (17/11, SEG-CLIENTE) el avance de la campaña que nació de la propuesta, estilo rastreo de pedido: `{ hayCampana:false }` o `{ hayCampana:true, seguimiento }` (6 pasos, creativos, órdenes de imprenta, `retrasada`). Límite 60/min por IP. Capas: `seguimiento-publico-controller.ts` → `seguimiento-publico-repo.ts` (bajo `qConTenant` con el tenant del token, R2) → regla pura `lib/seguimiento-campana.ts`. **No lee** montos, OC, facturas, motivos de rechazo ni URLs; el `proveedor` se anula en el SELECT salvo `imprenta_visible` |
| GET | `/api/logo/[token]` | `config_negocio.logo_token` |

## Cron

| Método | Path | Credencial |
|---|---|---|
| POST | `/api/recordatorios` | header `x-recordatorios-token` == `RECORDATORIOS_TOKEN`; **503 si la variable no está** |

Recorre **todos** los tenants fijando `app.tenant_id` uno por uno. Idempotente
por día. Ver [[integraciones-externas]].

## Relacionadas
[[02-Backend/_indice|Índice de Backend]] · [[autenticacion-y-sesion]] ·
[[multi-tenancy-y-rls]] · [[zonas-de-riesgo]] · [[MOC-Proyecto]]
