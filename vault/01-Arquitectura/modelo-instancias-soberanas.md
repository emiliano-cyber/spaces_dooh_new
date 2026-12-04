---
tipo: arquitectura
estado: en-curso
actualizado: 2026-12-04
tags: [instancias, despliegue, padre, demo, flota, costos, plan, licencia]
archivos:
  - docs/Plan_Instancias_Soberanas_v2.md
  - docs/Plan_Instancias_Soberanas_v3.md
  - db/schema.sql
  - db/migrations/20260921_actualizaciones_instancia.sql
  - apps/web/app/api/actualizaciones/route.ts
  - apps/web/components/demo/admin/ActualizacionesPanel.tsx
  - scripts/migrar.mjs
  - apps/web/lib/test/db-e2e.ts
  - apps/web/middleware.ts
  - apps/flota/diagnostico.mjs
  - infra/scripts/update.sh
  - infra/scripts/provision-instancia.sh
  - scripts/actualizaciones.mjs
  - apps/flota/estado.mjs
  - apps/flota/servidor.mjs
  - infra/scripts/instalar-hijo.sh
  - infra/scripts/base-instancia.sh
  - apps/flota/firmar-licencia.mjs
  - apps/web/lib/licencia.ts
  - docs/adr/0032-el-alta-en-droplet-propio-del-cliente.md
---

# Modelo de instancias soberanas — avance de la corrección

> [!danger] 2026-11-03 · el IDIOMA DE LOS DOCUMENTOS también se elige al dar de alta, y es para siempre
> [ADR 0049](../../docs/adr/0049-el-idioma-de-los-documentos-es-de-la-instancia.md).
> Igual que la moneda: `provision-instancia.sh … --bootstrap --idioma en
> --confirmar` (o `--idioma=en`; `es`, `en` o `it`, sin la bandera `es`). Es el
> idioma del **contrato** y de la **constancia de firmas**, no el de la
> interfaz. Viaja como `idiomaDocumentos` en `POST /api/bootstrap`, se escribe en
> `tenants.idioma_documentos` y la base impide cambiarlo
> (`20261103_idioma_documentos_por_instancia.sql`). Las instancias que ya
> existían quedan en `es`. **El contrato en inglés e italiano es una plantilla
> de ejemplo** (D13, contestada por el dueño el 04/11: «cada cliente los irá
> armando según contrate la app»): se puede aprovisionar un cliente real en
> `en`/`it` sin esperar a un abogado. Lo prueban
> `infra/scripts/pruebas-provision.sh` (escenarios «ADR 0049») y
> `apps/web/lib/test/bootstrap.e2e.test.ts`.

> [!danger] 2026-11-02 · la MONEDA se elige al dar de alta la instancia, y es para siempre
> [ADR 0048](../../docs/adr/0048-la-moneda-es-de-la-instancia-y-no-se-cambia.md).
> Cada instancia trabaja en **MXN o USD**. Se elige en el paso del bootstrap:
>
> ```
> provision-instancia.sh … --bootstrap --moneda USD --confirmar
> ```
>
> El guion la valida antes de tocar el servidor (otra cosa → salida 64) y la
> manda en el cuerpo de `POST /api/bootstrap`; la app la vuelve a validar
> (`lib/server/moneda-alta.ts`) y la escribe en `tenants.moneda`. **Sin la
> bandera, MXN**, que es en lo que se quedan todas las instancias que ya
> existían. **No es una variable del `.env`**: el `.env` se relee en cada
> arranque y se puede editar, y la moneda no. Las organizaciones que nazcan
> después en la misma instancia heredan la suya, y `/api/signup` (anónimo) no
> puede elegirla nunca. `--moneda` fuera de la corrida de `--bootstrap` para el
> guion con salida 64 en vez de ignorarse.
>
> Después **no se cambia**: lo impiden la base
> (`20261102_moneda_inmutable_por_instancia.sql`, ver [[04-Datos/esquema]]) y la
> API (`PATCH /api/config` rechaza `moneda`). Lo cuenta
> `docs/runbook-alta-de-owner.md` §6, y lo prueban
> `infra/scripts/pruebas-provision.sh` (escenarios «ADR 0048») y
> `apps/web/lib/test/bootstrap.e2e.test.ts`.

> [!important] 2026-10-05 · revalidada contra el código — qué se corrigió
> 1. **Frontmatter.** Listaba `.github/workflows/deploy.yml` e
>    `infra/scripts/new-tenant.sh`, que **ya no existen** (F3.6, `658c467`, y F5.5, `10f11b6a`).
>    Se quitaron de `archivos:`; el cuerpo los sigue nombrando como historia, que
>    es correcto. Tampoco existe ya `setup-first-tenant.sh`: la fila que dice que
>    «borrar solo `new-tenant.sh` dejaría `setup-first-tenant.sh:28` roto» es
>    el razonamiento de F5.5, que se ejecutó y retiró los cuatro.
> 2. **«Lo que todavía no existe»** (§6, la tabla, el endpoint, `--comprobar` y el
>    cron de 15 min del ADR 0037) **ya existe todo**:
>    `db/migrations/20260921_actualizaciones_instancia.sql` (la tabla),
>    `apps/web/app/api/actualizaciones/route.ts` y
>    `components/demo/admin/ActualizacionesPanel.tsx` (endpoint y pantalla),
>    `update.sh --comprobar` (`infra/scripts/update.sh:17-29`) y el cron en los
>    dos caminos de alta (`infra/scripts/provision-instancia.sh:915` e
>    `instalar-hijo.sh:886`). Ver [[actualizaciones-instancia]].
> 3. **Citas de `update.sh` corridas** —el archivo tiene hoy **2863 líneas**—:
>
> | Cita en la nota | Hoy |
> |---|---|
> | `update.sh:377` (`. "$CONF"`) | `:841` |
> | `update.sh:406` / `:414` (`EX_LICENCIA` / `_NO_COMPROBABLE`) | `:459` / `:467` |
> | `update.sh:847` (`LICENCIA_REQUERIDA` por omisión `0`) | `:930` |
> | `update.sh:861` (ruta de `space-os.pub`) | `:944` (`LICENCIA_PUB`) |
> | `update.sh:962` (`date -u +%s`) | `:1045` |
> | `update.sh:1502-1508` / `:1503-1506` (`url_de_env_app` y su aviso) | `:1585-1591` / `:1587-1589` |
> | `update.sh:1519` (aborta con `EX_CONFIG`) | `:1602` |
> | `update.sh:2093` (`docker run --env-file`) | `:2567` |
> | `instalar-hijo.sh:751` (instala `space-os.pub`) | `infra/scripts/instalar-hijo.sh:647` |
> | `space-os.io.conf:165` (`include` del reporte de flota) | `infra/nginx/space-os.io.conf:174` |
> | `db-e2e.ts:145-155` (orden de migraciones) | el mapa vive en `scripts/migrar.mjs:67` (`ANTES_DE`); `db-e2e.ts:163-168` lo importa con `ordenar()` |
> | `apps/flota/diagnostico.mjs:133-134` (códigos 8 y 9) | `:179-180` |
>
> DEMO se llama **`prueba.space-os.io`** (singular; `infra/nginx/space-os.io.conf:288`).

> [!danger] 2026-08-27 · LA FASE 7 DESAPARECE — decidido en el [ADR 0023](../../docs/adr/0023-el-droplet-viejo-sale-del-modelo.md)
> **El droplet viejo (`209.97.146.136`) ya no se usa** —decisión de Jochelo del
> 27/08— y **sus datos eran de prueba**: no hay organizaciones reales que
> rescatar de ahí. Es coherente con la corrección del 19/08 sobre `spaces_prod`,
> que el plan v3 (13/08) no podía conocer y por eso arrastraba tres censos y una
> migración contra datos que nunca fueron reales.
>
> **SEIS tareas quedan SIN OBJETO y no se cuentan como pendientes:** `F0.2`,
> `F1.1`, `F1.5`, `F7.1`, `F7.2` y `F7.3`. **La Fase 7 entera.** El plan pasa de
> **46 tareas a 40 con objeto**.
>
> **`F0.1` NO entra en esa lista: ya estaba CERRADA el 24/08** con medición —
> `POST /api/signup/` → 503 y `GET /login/` → 200, que descarta que el 503 fuera
> una caída. Está en `vault/07-Agentes/ejecucion-plan-v3.md:77`.
>
> Todo lo que esta nota diga más abajo sobre el destino de `rgb`, el censo de
> `spaces_prod` o migrar PIXELED **describe un problema que ya no existe**. Se
> conserva como historia; no es trabajo pendiente.
>
> **Y `demo.space-os.io` queda CERRADO** por el
> [ADR 0024](../../docs/adr/0024-demo-space-os-io-es-la-demo-original-y-se-elimina.md),
> que sustituye al 0021: ese nombre **es solo la demostración original y se
> eliminará**. No se mueve al PADRE, no se le emite certificado y no se le busca
> máquina. **`F4.3` queda SIN OBJETO** y el plan baja a **39 tareas con objeto**.
> Su certificado (26/10) pasa a ser **caducidad natural, no plazo**. Este punto
> giró seis veces y aquí se cierra: **ya no se pregunta.**

> [!success] 2026-08-28 · **F3.7 CERRADA** — el respaldo sale del droplet
> Probado en el PADRE: sube a `s3://space-os-respaldos/padre/…dump` y sobrevive
> a la máquina. Y la otra mitad del criterio, que casi siempre se salta: una
> subida fallida **no detiene nada pero tampoco pasa desapercibida** — el script
> distingue «configurado y falló» (código 77) de «no configurado» (código 0, con
> el aviso escrito). **La Fase 3 queda en 8 de 9.**
>
> **Con una limitación de DigitalOcean, no del código:** la retención de 30 días
> **no se pudo poner**. El panel no ofrece reglas de ciclo de vida, y por la API
> de S3 da `403` con cualquier llave de Spaces —tres probadas, incluida una con
> Full Access sobre el bucket—: configurar el ciclo de vida es una operación
> sobre el BUCKET, no sobre sus objetos. Queda pendiente por la API de
> DigitalOcean con un token de cuenta. **No corre prisa**: los dumps son de
> 380 KB. Evidencia: `docs/evidencias/f3-7-respaldo-fuera-del-droplet.md`.

> [!success] 2026-08-27 · **LA FASE 6 QUEDA CERRADA, COMPLETA**
> Las **cuatro** tareas hechas y probadas **en el PADRE**, sin alcance declarado
> y sin nada esperando al registry. Es el **primer cierre completo desde la
> Fase 1**. Expediente: `docs/evidencias/fase-6.md`.
>
> **`F6.4` es la que faltaba**, y lo que faltaba no era código de aplicación:
> no había unidad systemd para `reporte.mjs` y nginx no exponía
> `/flota/reporte`. Ahora sí — usuario `flota` dedicado sin shell, receptor solo
> en `127.0.0.1:8787`, y **una línea** de `include` en `space-os.io.conf:165`,
> **solo en el ápice**: una instancia no recibe los reportes de las demás.
>
> **La prueba que cierra la fase:** el panel mostró `padre → al-dia` **con
> origen `reporte`** mientras su propia consulta fallaba por falta de token. El
> padre no pudo preguntar y aun así sabía el estado, que es exactamente la razón
> de existir de F6.4.
>
> Tres tropiezos, los tres de configuración escrita en local y **documentados en
> el archivo que los causó**: `/usr/bin/node` no existe en el PADRE (hay **dos**
> instalaciones de node); `MemoryDenyWriteExecute=yes` **mata a V8** y es
> incompatible con cualquier JIT; y `proxy_read_timeout` duplicado, que nginx
> rechaza — sin caída, porque `nginx -t` va antes del `reload`.

> [!tip] 2026-08-27 · `F6.3` cerrada, y `F6.1` probada en producción
> El panel de flota corrió por primera vez **contra una instancia real** y no
> contra dominios `.invalid` en una laptop: los **tres estados** observados
> (`al-dia`, `rezagada`, `sin-respuesta`) y **código de salida 0 en los tres**.
> `GET /api/version` comprobada en el PADRE por sus **dos** caminos —`{"ok":true}`
> sin token, y seis claves exactas con él—.
>
> **Alcance declarado:** la instancia observada es la app del propio PADRE, no un
> owner remoto. Lo único que no demuestra es la distancia.
>
> Evidencia: `docs/evidencias/padre-flota-y-rfc-20260827.md`.
>
> De las 12 tareas que quedan, **10 esperan el nombre del registry** (`TH-P4`).

> [!success] 2026-08-31 · el registry ya tiene nombre, y con él caen 9 de las 10
> **`registry.digitalocean.com/registryspaces`**, región **NYC3**, **plan gratuito**
> (500 MiB, un repositorio). Creado por Jochelo el 31/08.
>
> El límite de **un repositorio no estorba**: `release.yml:268-269` publica uno solo,
> `$REGISTRY/space-os`, y los canales `beta` y `estable` son **etiquetas sobre la
> misma imagen**. El de **500 MiB sí hay que vigilarlo**, y no se puede estimar
> honestamente: la imagen **no se ha construido nunca**. Se mide en el panel tras el
> primer `release.yml`.
>
> **El nombre no entra en ningún workflow ni script**: sigue llegando por
> `vars.REGISTRY`. Tarjeta: `docs/evidencias/registry-TH-P4b.txt`.
>
> ⚠️ **Sigue abierta la segunda decisión, y no la resuelve esta**: qué dirección
> representa a DEMO para el smoke de `promover.yml:120-134`. **`F2.4` es la única
> tarea que el registry NO desbloquea.**

Qué se hizo con el documento **«Modelo de despliegue por instancias soberanas»**
que aprobó Jochelo el 2026-08-12, y en qué estado quedó al **2026-08-13**.

> [!important] En una frase
> La corrección ya está entendida, verificada contra el código y convertida en un
> plan ejecutable. **Todavía no se ha construido nada.** De las 40 tareas del plan,
> ninguna se ha ejecutado: lo hecho es análisis y planeación.

| Marcador | Valor |
|---|---|
| Fases del documento desarrolladas en tareas | **9 / 9** |
| Tareas del plan viejo con veredicto escrito | **10 / 10** |
| Tareas del plan v2 | **40** (33 ejecutables hoy) |
| Tareas ejecutadas | **0** |
| Tareas bloqueadas por decisiones de negocio | **7** |
| Decisiones de la §8 resueltas | **0 / 4** |
| Infraestructura nueva | **≈ $28 USD / mes** |
| Calendario realista para las fases 0–6 | **3–4 semanas**, no 2 |

---

## 1 · Cómo llegamos aquí

| Fecha | Qué pasó |
|---|---|
| **2026-08-11** | Diseño y plan «Subdominios por tenant», 10 tareas. Bien ejecutado en lo técnico, apuntado al modelo equivocado: cada empresa como renglón de una base compartida, bajo un subdominio de AS OOH |
| **2026-08-12 · mañana** | Jochelo aprueba la corrección. «Un solo código, muchas instancias». Los dos documentos del 11 quedan archivados; cualquier duda de ejecución se resuelve contra el del 12 |
| **2026-08-12 · tarde** | Se reescribe el agente planeador sobre el modelo corregido. Sus invariantes pasan de 5 a 9 y se le prohíbe revivir lo descartado (parseo de `Host`, marca por subdominio, certificado comodín) |
| **2026-08-12 · noche** | Plan de implementación v2: 40 tareas verificadas contra el repo. Commit `9e244c7`, rama `feat/servidor-padre-instancias`. Ni una línea de código de producción tocada |
| **2026-08-13** | Esperando dos cosas: el `curl` de F0.1 (que alguien tiene que correr) y las cuatro decisiones de la §8 |

## 2 · Qué cambió de modelo

| Tema | Lo del 11 (archivado) | Lo aprobado el 12 (vigente) |
|---|---|---|
| Dónde vive un owner | Fila en la base compartida `spaces_prod` | Instancia propia: droplet + base + proceso dedicados |
| Por dónde entra | Subdominio de `*.space-os.io`, DNS de AS OOH | Su propio dominio en su propio DNS (`space-os.pixeled.com.mx`) |
| Aislamiento | Candado en código sobre un proceso compartido | Físico: otro servidor, otras credenciales. La RLS queda como defensa en profundidad — ver [[multi-tenancy-y-rls]] |
| Alta de un cliente | `POST /api/tenants` — insertar una fila | Aprovisionar una instancia: runbook del plano de control |
| Riesgo de despliegue | Un release malo tumba a todos a la vez (aceptado) | Se detiene en DEMO; cada instancia jala cuando decide |
| Regla nueva y absoluta | — | **Nadie edita código en el servidor de una instancia. Jamás** |

Vocabulario oficial: **PADRE** es el plano de control (repo, CI, releases, panel de
flota; sin datos de ningún owner). **DEMO** es una instancia normal que vive
**dentro del PADRE** (proceso en el `3001`, base `spaces_demo`) y **sin nombre
público**. **Instancia** es la copia de un owner. **Flota** es el conjunto.
**Dominio de acceso** es el dominio que el owner elige en SU DNS. A un owner **no
se le dice «tenant»** a nivel de negocio.

> [!warning] 2026-08-26 · Esta definición afirmaba dos cosas — y solo UNA sigue siendo falsa
> Decía que DEMO vive en `demo.space-os.io` y que es **la única con autoregistro**.
>
> - **El nombre: SE ELIMINARÁ, y esta viñeta decía lo contrario.** El
>   [ADR 0020](../../docs/adr/0020-no-hay-demo-publica.md) lo retiró, el
>   [ADR 0021](../../docs/adr/0021-demo-space-os-io-se-queda.md) lo devolvió el
>   mismo día, y el
>   [ADR 0024](../../docs/adr/0024-demo-space-os-io-es-la-demo-original-y-se-elimina.md)
>   (27/08) **cerró el asunto**: `demo.space-os.io` es solo la demostración
>   ORIGINAL y desaparece. **No se mueve al PADRE, no se le emite certificado.**
>   La tarjeta **TH-F4.5 sigue cancelada** —el registro A no se borra a mano— y
>   `F4.3` queda **sin objeto**.
> - **El autoregistro: sigue siendo falso.** Está **cerrado en toda la flota**
>   desde **P8** (14/08, reafirmado el 20/08), **DEMO incluida**.
>
> Este aviso llevaba desde el 26/08 corrigiendo hacia el lado equivocado en el
> primer punto — corregido el 27/08. Lo que manda hoy sobre el modelo es el
> [ADR 0022](../../docs/adr/0022-instancia-dedicada-por-owner.md).

## 3 · Qué se produjo

| Pieza | Dónde está | Estado |
|---|---|---|
| **Plan de implementación v2** (1 855 líneas, 40 tareas, 9 fases) | `docs/Plan_Instancias_Soberanas_v2.md` — rama `feat/servidor-padre-instancias`, commit `9e244c7`. Copia idéntica en `Downloads\server padre\` | Entregado |
| **Documento de corrección legible por máquina** | `2026-08-12-correccion-modelo-instancias-space-os.md` — texto extraído del PDF de 7 páginas; el PDF sigue siendo el original | Entregado |
| **Agente planeador reescrito** | `~/.claude/agents/planeador-server-padre.md` | Entregado |
| **Documentos del 11 en PDF** | `2026-08-11-subdominios-por-tenant-plan.pdf` (37 pp.) | Entregado |
| **Código de producción** | — | **Sin empezar** |

## 4 · Veredicto sobre el trabajo del 11 — los diez, ninguno omitido

| Tarea del plan del 11 | Veredicto | Dónde aterriza |
|---|---|---|
| T0 · Cerrar el autoregistro público | **Se ejecuta** | F0.1–F0.3. **Cerrado en TODA la flota, DEMO incluida** (P8, 2026-08-20), y anclado por prueba, no por memoria (`entorno.test.ts:143,197`). *(Decía «Encendido solo en DEMO» hasta el 2026-09-03; era el veredicto del 13/08, anterior a P8.)* |
| T1 · `subdominioDe()`, parser de Host | Se descarta | No hay subdominios que parsear: una instancia, un dominio fijo |
| T2 · Arnés e2e con cabecera Host | Se descarta | Solo existía para probar T1 y T6 |
| T3 · Slugs reservados con CHECK | **Se adapta** | Deja de ser código; queda como nota de infra en la ADR 0014 (F8.1) |
| T4 · `marca.ts` por subdominio | Se descarta | Una instancia = una empresa = una marca, desde su `config_negocio` |
| T5 · Alta atómica + URL en la respuesta | **Mitad** | La transacción atómica sí (F5.1); la URL no. **Ojo:** es código nuevo, no un rescate |
| T6 · Candado de coherencia en `exigir()` | Se descarta | El aislamiento entre owners es físico |
| T7 · Marca en el login | Se descarta | La instancia ya muestra su única marca |
| T8 · Borrar `new-tenant.sh` | **Se ejecuta** | Ampliado a los **cuatro** scripts muertos (F5.5): uno llama a otro |
| T9 · Wildcard DNS + certificado comodín | Se descarta | Sobrevive el procedimiento HTTP-01 normal, reutilizado en F4.3 y F5.4 |

## 5 · Las nueve fases, convertidas en tareas

| Fase | Tareas | Estado del desarrollo |
|---|---|---|
| **0** · Cerrar el autoregistro fuera de DEMO | 3 | Completa — arranca con una verificación que hay que correr |
| **1** · Migración de limpieza de los `DEFAULT` | 5 | Completa — incluye la auditoría previa de filas mal etiquetadas |
| **2** · Release versionado (el artefacto) | 6 | Completa — falta solo el *nombre* del registry (§8.4) |
| **3** · `update.sh` + runner de migraciones | 9 | Completa — incluye retirar el despliegue por SSH, que hoy viola el modelo |
| **4** · Separar DEMO como instancia real | 5 | Completa |
| **5** · `provision-instancia.sh` (alta de un owner) | 8 | 6 de 7 — el alta real espera §8.2 y §8.3 |
| **6** · Visibilidad de flota | 4 | Completa — el panel va fuera del artefacto |
| **7** · Desenredar `spaces_prod` | 3 | **Solo el censo** — mueve datos reales y §8.1 no está decidida |
| **8** · Cierre documental | 3 | Completa — ADR 0014, archivo de los documentos del 11, bóveda al día |

Cada tarea trae objetivo observable, fase y dependencias, archivos con ruta real, la
prueba que debe fallar primero, pasos numerados, criterio de aceptación, comando de
verificación, commit sugerido y vuelta atrás. En total el plan pide **35 pruebas
nuevas** (16 unitarias, 19 de integración), de las cuales **14 son negativas**: el
aislamiento se demuestra por lo que impide.

## 6 · Lo que el código dijo que los documentos no sabían

De las 16 afirmaciones que el documento del 12 hace sobre el repositorio, **todas
coinciden salvo una cifra**. Pero al abrir los archivos aparecieron hechos que
cambian tareas concretas.

| Hallazgo | Qué implica |
|---|---|
| `withTxBootstrap` **no existe** | El documento lo da por «rescatado tal cual». Era una propuesta del plan del 11 que nunca se escribió: es **código nuevo** (F5.1) |
| Los `DEFAULT` de `tenant_id` son **23, no 21** | Contados uno a uno en `db/schema.sql` **antes del 19/08**; desde `9d609f0` el esquema ya no los crea y esas líneas son otra cosa. La migración los descubre por catálogo, no por lista |
| ~~`deploy.yml` entra por SSH, compila en el servidor y recarga pm2~~ | **Resuelto el 2026-08-31: F3.6 lo retiró** (commit `658c467`). Era exactamente lo que el modelo prohíbe. Ver [[entorno-y-despliegue]] |
| Los scripts muertos de la pista Prisma son **cuatro**, y uno llama a otro | Borrar solo `new-tenant.sh` dejaría `setup-first-tenant.sh:28` roto. **Resuelto: F5.5 retiró los cuatro** (`10f11b6a`: `deploy.sh`, `migrate-all-tenants.sh`, `new-tenant.sh`, `setup-first-tenant.sh`); ninguno existe hoy en `infra/scripts/` (comprobado el 05/10) |
| El orden de migraciones **no es alfabético** (hoy `scripts/migrar.mjs:67`, `ANTES_DE`; `db-e2e.ts:163-168` lo importa — la cita original era `db-e2e.ts:145-155`) | El runner de la Fase 3 tiene que reproducir dos excepciones reales o una instancia nueva no levanta — ver [[migraciones]] |
| `server-only` bloquea el atajo de la Fase 5 | Un script de aprovisionamiento no puede importar el alta ni el hash de contraseña; el Dueño se crea por una ruta HTTP de un solo uso |
| El panel de flota no cabe en `apps/web` | El artefacto es idéntico para todos: meterlo ahí mandaría la lista de la flota al servidor de cada owner |

### El panel dice POR QUÉ una instancia no contesta — 2026-09-10

`sin-respuesta` era **un solo cajón**, y detrás caben seis averías con seis
arreglos distintos. Ahora la fila viene acompañada de la causa, en frase y con
el código: *«el dominio no resuelve (ENOTFOUND)»*, *«el certificado caducó
(CERT_HAS_EXPIRED)»*, *«no existe `/api/version`: corre una versión anterior a
F6.1 (HTTP 404)»*.

Diseño y plan: `docs/Plan_Panel_Flota_Diagnostico.md` y su `_Tareas.md`.

> [!important] El dato ya se calculaba y se tiraba
> `consultar()` construía un `motivo` y `resumen()` lo descartaba una línea
> después. Y en los fallos de red ese motivo era `error.message`, que en Node es
> **`fetch failed`** para DNS, para conexión rechazada, para timeout y para
> certificado caducado: cuatro arreglos distintos con el mismo texto inútil. La
> causa vive en `error.cause.code`, y ahora la lee `diagnostico.mjs` — un módulo
> **puro**, sin red ni disco, que por eso se prueba entero sin levantar nada.

> [!warning] `COLUMNAS` hacía dos trabajos, y ahora son dos listas
> Era **lo que la fila guarda** y **lo que la tabla imprime** a la vez. Con
> `motivo` dejan de coincidir, porque el propio código argumenta contra meterlo
> en una columna —«son texto de largo impredecible, y en la tabla la vuelven
> ilegible justo el día que hay tres instancias caídas»— pero sí tiene que
> viajar en el JSON o el panel web no puede pintarlo.
>
> | | Qué es |
> |---|---|
> | `COLUMNAS` | lo que la **tabla imprime**. Las 7 de siempre |
> | **`CLAVES_FILA`** | lo que la **fila guarda**. **Aquí vive la promesa** |
>
> **Y la promesa se sujeta con un guard, no con prosa:** una prueba mete un
> cuerpo con `clientes`, `razonSocial` y `facturado` y afirma que **ninguno**
> aparece en la fila. `motivo` y `ultimaVezBien` los escribe el PADRE —uno de un
> código de error, el otro de un reloj— y ninguno se copia del cuerpo de la
> respuesta. Sin ese guard, `motivo` sería la puerta de atrás de lo que la lista
> blanca cerró.
>
> La prueba de claves exactas sigue con la lista **escrita a mano** y no con la
> constante, a propósito: así la próxima clave nueva vuelve a romper algo en vez
> de colarse. Ese rojo es el que obligó a justificar estas dos.

**La memoria:** se arrastra `ultimaVezBien` del `estado.json` anterior, para
distinguir un parpadeo de una avería de tres horas. Un archivo que no existe,
está roto o no se puede leer es **«sin memoria», no un error** — el panel sale
siempre con 0. Y una instancia caída que nunca se vio bien se queda en `null`:
no se inventa una fecha.

**Y esto no viaja en la imagen**, así que llega al PADRE con un `git pull` y sin
release ni promoción — que es lo que lo hacía posible hoy, con la promoción
parada.

### La fase 2 · con qué CÓDIGO acabó la última actualización

Escrita el 2026-09-10, **sin desplegar todavía**: espera la tarjeta
`docs/evidencias/flota-fase2-desplegar.txt`, que se corre a mano.

Hasta ahora el panel sabía si una instancia contesta y en qué versión se quedó,
pero no si su última **actualización** fue bien: una que falló la migración a
medias y otra que no aplicó nada se veían las dos como `rezagada`. Ahora la
instancia manda **una clave más**, `codigo`, y el panel la traduce a una frase.

**Lo que viaja es el código de salida de `update.sh`, y esa decisión se cambió
en mitad de la ejecución.** El plan pedía dos claves inventadas —`resultado`
(`ok`/`fallo`) y `paso` (`pull`, `migraciones`, `salud`…)—, y al abrir el guión
apareció que aplanaban lo que no se puede aplanar: `paso: migraciones` mete en
el mismo cajón el **2** —«las migraciones fallaron y **LA BASE PUDO CAMBIAR**»—
y el **3** —«no se aplicó nada»—. La primera es alguien entrando al droplet esta
noche; la segunda espera al cron. Y la cabecera de `update.sh` ya advertía de
que aplanar sus códigos *«sería justamente el error que este script no puede
cometer»*.

| | |
|---|---|
| Lo que manda la instancia | `codigo`, un entero de 0 a 255. **Nunca texto** |
| Quién escribe las palabras | el PADRE (`diagnostico.mjs`, `fraseDeActualizacion`) |
| Dónde se fija | `salir()` — la única puerta de salida bajo el candado, así que un modo de fallo nuevo arrastra su código solo |
| Validación en el receptor | por **forma**, no por enumeración |

> [!important] Se valida por forma, y esa fue la segunda corrección
> La primera versión rechazaba cualquier código que no estuviera entre los nueve
> que el panel traduce. Eso contradecía al propio panel —que promete **nombrar**
> el código que no conoce en vez de callarlo— y era peor que un detalle: el día
> que `update.sh` gane un modo de fallo nuevo, esa instancia dejaría de reportar
> **entera** y se quedaría a oscuras justo cuando algo va mal. Un número de un
> byte no tiene sitio donde esconder un dato de negocio, así que la forma basta
> como frontera.

> [!warning] El orden de despliegue no es negociable: PADRE, luego instancias
> `validarReporte` rechaza el reporte **entero** ante una clave que no conoce, a
> propósito. Una instancia que mande `codigo` antes de que el PADRE lo acepte se
> queda **muda** en el panel — sin versión, sin fecha — precisamente en la
> corrida en que algo pudo fallar. Al revés no pasa nada: `codigo` es opcional,
> así que una instancia con el `update.sh` viejo reporta igual que hoy.

> [!note] Dos cosas que se descubrieron midiendo, no leyendo
> **1 · «reportar también en el camino de fallo» ya estaba hecho.** `salir()` ya
> llamaba a `reportar_a_flota` en todos los caminos; solo faltaba que el cuerpo
> llevara el código.
>
> **2 · El código 75 nunca llega al panel, y ahora está medido** (`E105` de
> `pruebas-update.sh`). Cuando el candado está ocupado, el 75 lo devuelve el
> proceso de **fuera** del candado, que no pasa por `salir` — y `salir` es la
> única puerta que reporta. Así que esa corrida no manda nada, que es lo
> correcto: una corrida que no se ejecutó no puede sobrescribir el estado de la
> que sí. El panel trata el 75 como sano de todos modos, pero esa rama es
> defensiva, no un caso vivo.

## 6-bis · Los dos caminos de alta, y la licencia — 2026-09-10, construido el 11/09

> [!success] 2026-09-11 · Construido en `feat/alta-droplet-propio`, sin desplegar
> Decisión tomada el 10/09 y recogida en el **ADR 0032**, enmendado el 11/09.
> Diseño completo en
> `docs/superpowers/specs/2026-09-10-alta-en-droplet-propio-design.md`. Los dos
> caminos de alta, la licencia firmada, el apagado, la página de vencimiento y
> el aviso dentro de la aplicación **existen y están probados con arneses
> locales** (`infra/scripts/pruebas-update.sh`, `pruebas-provision.sh`,
> `pruebas-instalar-hijo.sh`).
>
> **Lo que falta es humano, no código**: generar el par de llaves de verdad
> (`docs/evidencias/llaves-de-licencia.txt`), firmar la primera licencia real y
> correr el ensayo completo en DEMO
> (`docs/evidencias/ensayo-licencia-demo.txt`). **Nada de esto está encendido
> en ninguna máquina**: `LICENCIA_REQUERIDA` vale `0` por omisión
> (`infra/scripts/update.sh:847`) y ningún hijo, DEMO incluido, lo tiene en `1`
> hoy.

### Vocabulario: PADRE y **hijos**

Emiliano fijó la palabra el 10/09. **Un hijo es cualquier instancia**: `g500`,
`DEMO` y las que vengan. Todas corren **la misma imagen**. Lo que las distingue
no es lo que son, sino **por qué camino nacieron**.

### Los dos caminos

| | **Alta administrada** (existe) | **Alta en droplet propio** (nueva) |
|---|---|---|
| Crea la máquina | nosotros, con `doctl` | el cliente, en su cuenta |
| Paga a DigitalOcean | nosotros | el cliente |
| Instala | nosotros, por SSH (`remoto()`) | el cliente, con nuestro paquete |
| Consola web con root | nuestra | **suya** |
| Nuestro acceso | SSH `soporte` + cuenta de DO | **SSH `soporte` y nada más** |
| Respaldos y logs | bucket de la casa | **bucket del cliente, con sus claves** |
| Licencia | **no** (`LICENCIA_REQUERIDA=0`) | **sí** (`=1`) |
| Cómo sabemos que salió bien | **lo vimos hacerlo** | **nos lo cuenta el hijo** |

Esa última fila es el hallazgo del diseño y no un parche: es el **mismo canal de
flota** en dos usos. En la administrada verificamos *haciendo*; en la de droplet
propio verificamos *escuchando*. Y «entregué el paquete y todavía no ha
reportado» es información por sí sola: separa «no lo ha instalado» de «lo
instaló y algo falló».

> [!success] La mitad ya estaba preparada, sin saberlo
> `provision-instancia.sh` lleva los dos modos desde que se escribió
> —`--crear-droplet` y `--host <ip|dns>`, este último anotado como *«el caso
> cuenta del owner»*— y su cabecera dice que **no hay uno por omisión a
> propósito**, porque la decisión estaba abierta (§8.3 del plan v3). Esa
> abstención se cobra hoy: el camino existe y está probado
> (`pruebas-provision.sh`). Lo que falta es el instalador que corre **dentro**
> del droplet del hijo.

### Lo que crea una base de datos se escribe UNA vez

`infra/scripts/base-instancia.sh` (nuevo, 225 líneas, se **sourcea** — no se
ejecuta, modo `100644`) es lo que crean los dos roles de Postgres, la base y lo
que aplica el esquema y las migraciones. Lo sourcean los dos caminos de alta:
`provision-instancia.sh` por ssh y `instalar-hijo.sh` dentro del droplet del
cliente.

**Por qué existe:** estaba escrito dos veces, y la deriva ya había empezado —
`CANAL` se sustituía en `app.env` en un camino y no en el otro, así que el
panel de flota podía decir `estable` de una instancia que el actualizador
seguía jalando en `beta`. Medido y corregido el 2026-09-11. Con `base-instancia.sh`
un arreglo de privilegios llega a los dos caminos a la vez, o a ninguno — ver
el hallazgo de [[zonas-de-riesgo]] §R2, que es la razón de fondo.

### `instalar-hijo.sh` y sus tres tarjetas

`infra/scripts/instalar-hijo.sh` (993 líneas) es el instalador que corre
**dentro** del droplet del cliente: sin `--confirmar` sólo simula, y con
`--confirmar` instala Docker, Postgres, nginx y certbot, crea la base, baja la
imagen y pide el certificado. Sus tres tarjetas, en el orden en que se usan:

1. `docs/evidencias/llaves-de-licencia.txt` — generar el par de llaves Ed25519,
   una sola vez por flota.
2. `docs/evidencias/alta-droplet-propio.txt` — armar el paquete de alta,
   firmar la licencia del cliente, y lo que el cliente corre en su propio
   droplet.
3. `docs/evidencias/ensayo-licencia-demo.txt` — el ensayo del apagado y la
   reanudación contra DEMO, con una licencia caducada a propósito, antes de
   que exista un primer cliente en este camino.

### La regla de los dos archivos de configuración: un archivo, un parser

`instancia.env` lo **sourcea** bash (`update.sh` hace `. "$CONF"`,
`update.sh:841`) y sus valores van **entrecomillados**: un valor con un
espacio sin comillas hace que bash ejecute la segunda palabra como si fuera un
comando, como root, cada noche (invariante I7, documentado también en
`CLAUDE.md`). `app.env` lo lee **Docker** como `--env-file`
(`update.sh:2567` arranca el contenedor con él) y sus valores van **sin
comillas**: Docker no las interpreta, se las queda dentro del valor.

El propio `update.sh` ya advertía la diferencia, antes de que hiciera falta:

> Formato `--env-file` de docker: CLAVE=valor, sin comillas ni `export`. Por
> eso se lee con grep y no con `.`: sourcearlo interpretaria las comillas de
> otra manera que docker, y ahi es donde nacen las diferencias invisibles.
> — `update.sh:1587-1589`

`instalar-hijo.sh` tenía una sola función para los dos archivos y siempre
entrecomillaba, así que `app.env` quedaba con la comilla dentro del valor.
`url_de_env_app()` (`update.sh:1585-1591`) leía esa comilla, la comparaba
contra el destino de `instancia.env` (que sí sourcea, sin comillas), los dos
nunca coincidían, y `update.sh:1602` abortaba con `EX_CONFIG` en la primera
corrida del cron: la instancia quedaba servida pero sin poder actualizarse
jamás. Corregido separando `reescribir_env_sourceado()` (para `instancia.env`)
de `reescribir_env_docker()` (para `app.env`) — el aviso estaba escrito
(`update.sh:1587-1589`) y lo que faltó fue leerlo.

### Los dos códigos de salida, y son dos llamadas de teléfono distintas

| Código | Qué significa | A quién se llama |
|---|---|---|
| **8** (`EX_LICENCIA`, `update.sh:459`) | la licencia venció, es inválida, o es de otra instancia/dominio: el contenedor está detenido a propósito y nginx sirve la página de vencimiento | al cliente, de facturación |
| **9** (`EX_LICENCIA_NO_COMPROBABLE`, `update.sh:467`) | falta `openssl` o su versión no soporta `pkeyutl -verify -rawin` con Ed25519: la instancia **sigue sirviendo** | a nosotros, a arreglar una herramienta propia — el cliente no tiene nada que ver |

El panel de flota ya distingue los dos (`apps/flota/diagnostico.mjs:179-180`):
el 8 se traduce como *«la licencia vencio y la instancia esta apagada a
proposito: no es una averia»*, el 9 como *«no se pudo verificar la licencia: la
instancia sigue sirviendo, pero hay un problema de herramienta»*. Confundirlos
en una sola fila de «avería» dispararía la llamada equivocada.

Dentro del shell autenticado, `apps/web/lib/licencia.ts` (`avisoDeLicencia()`,
línea 64) traduce el estado a una banda discreta en `aviso` y `gracia`, y
calla en `sana`, `vencida` e `invalida` — las dos últimas porque `update.sh`
ya apagó el contenedor con `openssl`, fuera de la aplicación: pintar algo ahí
describiría un estado que no puede darse con ese código corriendo.

### Lo que la revisión del conjunto encontró en las costuras — 11/09

Once tareas revisadas una a una salieron limpias; la revisión del **conjunto**
encontró siete defectos, y **cada uno vivía entre dos tareas**. Es el hallazgo
metodológico de esta rama y conviene que quede escrito: revisar tarea por tarea
no ve lo que pasa en la unión.

Los que cambian comportamiento, con lo que se aprendió de cada uno. El cuarto
no lo encontró la revisión: apareció al arreglar el segundo, y es el único que
esta rama se había hecho a sí misma sin darse cuenta.

**1 · La banda de aviso no se pintaba nunca, y no lo decía nadie.**
`instalar-hijo.sh` instalaba la licencia en **600 de root**; el contenedor corre
como `node`, y el montaje conserva los permisos del anfitrión. `readFile` daba
`EACCES`, el `catch` devolvía `null`, y `null` era **el mismo valor** que «hijo
administrado sin licencia». Los 30 días de aviso y los 15 de gracia pasaban
mudos en toda instancia de droplet propio. **No lo cazaba ningún gate, ningún
log y ninguna prueba.**
Ahora **644**, con el porqué al lado — *una licencia no es un secreto: es una
afirmación firmada y pública, y su valor está en la firma* — y el modo del
**directorio** fijado explícito, porque un 644 dentro de un 700 falla igual de
callado. `layout.tsx` distingue `ENOENT` (calla: es el caso normal de media
flota, y este layout se renderiza en cada navegación) de cualquier otro código
(registra: es un error de instalación). Y la tarjeta del alta gana un gate
`docker exec -u node`, que es el único sitio donde la respuesta es la verdadera.

**2 · El código 8 no podía llegar al panel.** `docker stop` iba **antes** de
`salir`, y `salir` compone el reporte preguntándole a la propia aplicación por
`$SALUD_URL`. Con el contenedor parado el cuerpo salía vacío y no se mandaba ni
se encolaba: el padre veía **«sin respuesta»**, justo la lectura que el 8 existe
para evitar. La prueba del diagnóstico era la **asimetría** — el 9 sí llegaba, y
ahí el contenedor queda vivo. Arreglado componiendo y encolando **antes** de
parar, no relajando el contrato del receptor ni recordando la versión en disco
(sería un segundo origen de verdad para el dato que detecta rezagadas).
Lo que no se veía desde fuera: **el arnés mentía en ese punto**. El doble de
`curl` contestaba el cuerpo de `/api/version` incluso con el contenedor parado,
así que un escenario nuevo habría nacido verde con el defecto puesto. El doble
ahora modela el estado real.

**3 · Los secretos del cliente viajaban por `argv`** — contra lo que el propio
instalador declaraba en su cabecera. `--flota-token`, `--spaces-key`,
`--spaces-secret` y `--spaces-bucket` **retiradas**: van por entorno, como
`REGISTRY_TOKEN`. La regla queda en una línea: *por argumento, lo que identifica
a la instancia (y ya es público: está en su DNS y en su certificado); por
entorno, todo lo demás.*

Y uno que no cambia comportamiento pero explica por qué los otros duraron: la
prueba que **custodia R2** (`nobypassrls` del rol de la aplicación) llevaba días
leyendo `provision-instancia.sh`, del que ese SQL ya se había mudado a
`base-instancia.sh`. Se puso roja, que fue una suerte — una comprobación por
ausencia en el mismo sitio habría quedado **verde sin medir nada**. La lección
que se fijó en el archivo: *una prueba que lee un archivo por su ruta afirma dos
cosas a la vez, y la segunda caduca sola*. Ahora busca en el camino de alta
entero y dice en qué archivo encontró lo que mide.

**4 · El `--dry-run` apagaba la instancia, y el defecto era nuestro.** Con una
licencia vencida, `update.sh --dry-run` hacía `docker stop`, reescribía el
enlace de nginx y lo recargaba — mientras la cabecera del propio guion promete
*«mira y cuenta; NO toca nada»* y la tarjeta del alta manda al cliente **correr
en seco antes** de instalar de verdad.

Conviene decir de quién es, porque la primera versión de esta nota lo dio por
heredado y **no lo era**: `git show 97c0304:infra/scripts/update.sh | grep -c
LICENCIA_REQUERIDA` devuelve **0**. Antes de esta rama no había bloque de
licencia que pudiera apagar nada; lo introdujo `8f271bd` (tarea 5). Lo anterior
es sólo la *estructura* — que la rama de `--dry-run` viva mucho más abajo.

Corregido siguiendo la convención que el propio archivo ya tenía resuelta
(`reportar_a_flota` hace `[ "$DRY_RUN" = 0 ] || return 0`), y **sin callarse**:
en seco se registra `APAGARIA (8): …` y la corrida sigue por su camino de
dry-run normal. Un ensayo que apaga es malo; uno que no dice que la licencia
venció es igual de inútil.

Los guards de los otros dos actuadores viven **dentro** de
`licencia_arrancar_si_parado()` y `nginx_sitio()`, después de que cada uno
decida que de verdad actuaría — así el dry-run habla sólo cuando hay algo que
contar, en vez de anunciar un cambio que no haría.

### No hay puerta de pruebas para la fecha

Hasta una ronda de corrección del 11/09, `licencia_estado()` aceptaba
`LICENCIA_HOY` para que el arnés pudiera fijar el «ahora» sin esperar a que
una fecha real llegara. Era alcanzable **desde producción**: `update.sh`
sourcea `instancia.env`, así que el cliente podía escribir esa misma variable
en su propio archivo y congelar su licencia en `sana` para siempre, sin
parchear una sola línea de código y sin dejar de reportar al panel de flota.
Se quitó por completo de `licencia_estado()`; ahora usa siempre `date -u +%s`
(`update.sh:1045`). El arnés ya no mueve el reloj: mueve las **fechas de la
licencia** contra un banco de casos compartido
(`infra/licencias/estados.casos.tsv`), que es lo que ya fabricaba de todos
modos. Vale la pena que quede escrito por qué se cerró: es la clase de agujero
que se reintroduce solo si nadie deja la razón al lado.

### La licencia, en cuatro frases

1. **Archivo firmado en la máquina, comprobado sin salir a internet.** El PADRE
   firma con su llave privada; la pública es idéntica para toda la flota y
   **viaja en el paquete de alta, no en la imagen** — `instalar-hijo.sh:647` la
   instala en `/opt/space-os/space-os.pub` (modo 644), que es de donde la lee
   `update.sh:944`. En el `Dockerfile` no hay ningún `COPY` de `space-os.pub`, y
   no puede haberlo: quien comprueba la firma es `update.sh`, **fuera** del
   contenedor. El PADRE sólo hace falta para **renovar**, nunca para funcionar —
   si se cae, ningún cliente se queda fuera de su propio sistema.

   > Esta nota decía «va en la imagen» hasta el 2026-09-11. Era falso, y del
   > tipo que más caro sale: mandaba a buscar la llave a un sitio donde no
   > está, y sugería que el artefacto cambia entre clientes cuando el que
   > cambia es el paquete.
2. **`update.sh` apaga; la aplicación sólo avisa.** La comprobación (Ed25519 con
   `openssl`) vive fuera del contenedor, así que parchear el JavaScript no cambia
   nada. La aplicación no comprueba ninguna firma: pinta la banda y nada más.
3. **Aviso, gracia y apagado, en ese orden.** Un error de facturación no cierra
   una empresa un lunes por la mañana.
4. **Y apagar es defendible aquí** porque los datos están en **su** Postgres, en
   **su** droplet: apagar retira lo nuestro, no retiene nada suyo.

> [!warning] Ninguna licencia sobrevive a root, y en este modelo el cliente tiene root
> Está aceptado a sabiendas y escrito en el ADR 0032. El objetivo **no** es que
> sea imposible:
>
> > **No podemos impedirlo. Podemos hacer que no se pueda esconder.**
>
> Lo que sí sujeta el diseño: la licencia lleva dentro el nombre y el dominio
> (copiarla a otra máquina no funciona) · quien apaga es `update.sh`, fuera del
> contenedor (parchear la aplicación no sirve) · `update.sh` ya compara el digest
> de la imagen que corre con el registro (una imagen hecha a mano se ve) · y para
> manipular sin que se note habría que apagar también el reporte de flota, donde
> **el silencio ya es un estado**. Apagar lo que delata es la delación.
>
> Lo que esto compra es **contractual, no técnico**: convierte «usarlo sin pagar»
> de inercia en un acto deliberado. Vendido como candado técnico sería falso.

### Por qué `middleware.ts` queda descartado, y no es preferencia

La imagen es **idéntica para toda la flota**, así que la licencia es un dato *por
máquina*. Y el middleware corre en el runtime edge, donde `process.env` **puede
quedar horneado en el build** — un aviso que este repositorio ya se ganó y que
está escrito en `middleware.ts:33-34`. Un dato por instancia no se puede leer
desde ahí. El aviso se pinta en el shell autenticado, en servidor.

### La llave privada es el secreto de más valor del sistema

Por encima del token del registro: quien la tenga fabrica licencias eternas para
cualquiera. Se guarda **cifrada**, con la frase de paso fuera de todo archivo, y
**firmar es un acto de una persona** — no entra en la máquina de estados
desatendida del ADR 0029, por la misma razón que su punto 5 dejó fuera el
bootstrap: firmar dice *«este cliente pagó, hasta esta fecha»*, y eso es
comercial.

Y la honestidad de siempre: cifrarla protege contra **instantáneas, respaldos de
la cuenta de DO y copias del disco**; **no** contra alguien con root en el PADRE
mientras se firma. Se acota, no se cierra.

### Lo que queda abierto, con disparador escrito

**La credencial del registro de imágenes.** Cada instancia guarda
`REGISTRY_TOKEN` en disco, el cliente tiene root, y ese token es **el mismo para
toda la flota**. Se decide **no** resolverlo ahora: sirve para *bajar* imágenes,
no para correrlas —la licencia decide si arrancan—, y la alternativa es un
servicio de reparto nuevo en un droplet de seis dólares **para cero clientes de
este modelo**. Se hacen las dos mitigaciones baratas (el origen de la imagen como
un único valor de configuración, y la tarjeta de rotación probada una vez), y el
disparador para construirlo de verdad queda escrito: **el segundo cliente en este
modelo, o el primer final de contrato en malos términos**.

### La puerta antes de vender esto

**El ensayo en DEMO**, con `LICENCIA_REQUERIDA=1` y una licencia caducada a
propósito: que apaga, que nginx sirve la página, que el código **8** llega al
panel, y que una licencia nueva lo reanima solo — arrancando el contenedor sin
ningún comando de reanudación. Y el caso que nadie ha visto funcionar
todavía: con la licencia buena pero `openssl` fuera de alcance, que la
instancia **siga sirviendo** y que el panel diga **9**, no 8. Después se
vuelve a poner `LICENCIA_REQUERIDA=0`. Los hijos administrados **no llevan
licencia** (decisión de Emiliano del 10/09), y probar el mecanismo no exige
que DEMO viva con una. Guión completo:
`docs/evidencias/ensayo-licencia-demo.txt` — **todavía sin correr**: un
interruptor que apaga instancias cuyo primer uso real fuera contra un cliente
que paga sería la peor forma posible de estrenarlo.

> [!warning] 2026-12-04 · el ensayo contra DEMO SIGUE sin correr
> Comprobado al poner al día el camino B (ADR 0054): no hay evidencia en
> `docs/evidencias/` de que `ensayo-licencia-demo.txt` se haya corrido. Es el
> primer bloque de `docs/evidencias/32-ensayo-camino-b-droplet-24-04.md`, y el
> manual de instalación (§6.0) lo lista como pendiente.

## 6-bis-2 · El camino B de punta a punta — ADR 0054 (2026-12-04)

La revisión del manual (04/12) midió que el **camino B no terminaba en ningún
Ubuntu**: `instalar-hijo.sh` exigía 22.04 (PostgreSQL 14, y una migración
declara `@pg-min: 15`), no creaba al Dueño, y la instancia nacía en modo
`aprobacion` sin poder instalar nada. Decisiones del dueño, D1–D7:

| | Decisión | Dónde vive |
|---|---|---|
| D1 | La primera instalación procede sola; después, aprobación | `scripts/actualizaciones.mjs` (`hayContenedor`) + `update.sh` |
| D2 | Let's Encrypt con el correo del cliente | `--contacto` / `CERTBOT_EMAIL` |
| D3 | El droplet, en la cuenta del cliente | runbook y tarjeta |
| D4 | Google OAuth lo crea AS OOH; llega por entorno | `instalar-hijo.sh` exige `GOOGLE_CLIENT_ID/SECRET`; runbook |
| D5 | Un `REGISTRY_TOKEN` de solo lectura por cliente | `docs/runbook-alta-de-owner.md` |
| D6 | Respaldo diario en el alta | `cron_respaldo_diario`, las dos altas — [[respaldo-diario]] |
| D7 | `--zona-horaria`, a `TZ` y al sistema | `validar_zona_horaria`, las dos altas |
| D8 | Frase de paso de la llave de licencias | **abierta** |

Además: `instalar-hijo.sh` crea al Dueño al final (`/api/bootstrap/` por
loopback, 201), escribe `LICENCIA_DEL_PADRE="1"` en toda instancia licenciada,
y lee `SPACES_REGION`; las dos altas comprueban PostgreSQL ≥ 15 con
`veredicto_version_pg` (`base-instancia.sh`); y `update.sh --recrear` aplica
un `app.env` editado ([[actualizaciones-instancia]]). Todo probado con dobles
—no hay Docker en la máquina de desarrollo—: **falta una corrida real en un
droplet 24.04** y el ensayo de la licencia, en
`docs/evidencias/32-ensayo-camino-b-droplet-24-04.md`.

## 6-ter · Cada instancia elige si toma la version nueva — ADR 0037, en curso

Desde el 2026-09-21, **el dueño de cada instancia decide si instala la versión
nueva** cuando se publica, en vez de que `CANAL=estable` se la imponga en la
siguiente corrida del cron de las 04:17. Decisión completa, con las cuatro
piezas del diseño (tabla de una fila sin RLS, aprobación atada al DIGEST y no al
nombre de versión, comprobar separado de actualizar, y `aprobacion` por
omisión) en [ADR 0037](../../docs/adr/0037-cada-instancia-elige-si-toma-la-version-nueva.md).
Plan de siete tareas en `docs/Plan_Actualizacion_Elegida_Por_Instancia.md`. Mapa
de las siete piezas de código, con el porqué de cada una, en
[[actualizaciones-instancia]].

**Tarea 1 — hecha (2026-09-21).** La decisión no se escribe en bash: nace como
función pura, `decidirActualizacion({ modo, corrida, digestInstalado,
digestDisponible, aprobadoDigest })`, en `scripts/actualizaciones.mjs` (mismo
patrón que `scripts/migrar.mjs`: `.mjs` porque `update.sh` corre `node` dentro
de la imagen, sin TypeScript compilado que importar). Sus 10 pruebas viven en
`scripts/actualizaciones.test.ts`, recogidas por `npm test` vía
`apps/web/vitest.config.ts:41`.

El orden de las preguntas dentro de la función **es** la decisión: `automatica`
se resuelve antes de mirar cualquier aprobación (para que una aprobación vieja
colgando no congele a quien eligió automática), y una aprobación solo cuenta si
su digest coincide con el **disponible** — el corazón del ADR: el dueño aprueba
lo que vio, no un nombre de versión que la etiqueta del canal puede haber
movido después. Un `modo` que no es `'automatica'` ni `'aprobacion'` nunca
actualiza (`motivo: 'modo-desconocido'`): fail-closed, porque actualizar corta
el servicio y migra la base.

~~Lo que **todavía no existe**: la tabla de instancia, el endpoint/pantalla de
Administración, la escritura de `update.sh --comprobar` contra esa tabla y el
cron de 15 minutos. `decidirActualizacion()` está aislada y probada, pero nadie
la invoca todavía — eso es el resto del plan de siete tareas.~~

**2026-10-05 · ya existe todo** (la frase de arriba era cierta el 21/09, al
cerrar la tarea 1): la tabla `actualizaciones_instancia`
(`db/migrations/20260921_actualizaciones_instancia.sql:53`), el endpoint
`apps/web/app/api/actualizaciones/route.ts` con su pantalla
`components/demo/admin/ActualizacionesPanel.tsx`, `update.sh --comprobar`
(`infra/scripts/update.sh:17-29`) y el cron cada 15 min
(`infra/scripts/provision-instancia.sh:915`, `instalar-hijo.sh:886`). Ver
[[actualizaciones-instancia]].

## 7 · Lo que está bloqueado, y por quién

> [!success] Las cuatro decisiones de la §8, **CERRADAS al 2026-08-20**
> La tabla de abajo es el estado en que nacieron, y se conserva porque explica qué
> bloqueaba cada una. **Ninguna sigue abierta.**
>
> | | Respuesta | Fecha |
> |---|---|---|
> | **P1** | ⚠️ **ENMENDADA dos veces — ver abajo.** Nació diciendo: el droplet actual pasa a ser el PADRE y sus datos —`rgb` incluido— **se recrean desde cero**: son de prueba | 20/08 |
> | **P2** | **No hay migración de PIXELED.** Nace como instancia nueva y la información se recarga | 20/08 |
> | **P3** | Las instancias nacen en la **cuenta de DigitalOcean de la casa**, la misma del registry | 20/08 |
> | **P4** | **DigitalOcean Container Registry**, en la cuenta de PIXELED | 17/08 |
>
> **Lo que P1 arrastra y hay que mirar antes de ejecutarla:** el droplet deja de
> ser el entorno de producción del negocio, así que **la Fase 7 entera**
> («desenredar `spaces_prod`», 3 de las 46 tareas) **se vacía de contenido** — se
> escribió para mover datos reales de un entorno compartido, y no hay datos reales
> que mover. **Revisarla antes de ejecutarla**, no darla por válida tal cual.
>
> Y P3 tiene contrapartida, dicha una vez: una sola cuenta y **el padre guardando
> las llaves de cada droplet** concentra el riesgo — quien comprometa esa cuenta
> alcanza **toda la flota**. El runbook tiene que decir quién tiene esas llaves,
> dónde se guardan y cómo se rotan. No contradice el invariante de F3.4, que habla
> de la instancia **ya corriendo**: `update.sh` sigue sin hablar con el padre.
>
> ⚠️ La premisa que las cierra es **«todo es demo»**, y **deja de valer el día que
> se dé de alta la primera instancia de un owner con datos suyos**.
>
> Detalle y trazabilidad en [[ejecucion-plan-v3]] · [[preguntas-abiertas]].

> [!important] P1, enmendada dos veces — lo vigente es esto
> **Lo único de P1 que no se ha movido**: los datos del droplet viejo, `rgb`
> incluido, **son de prueba y se recrean desde cero**. No hay que archivar ni
> migrar nada.
>
> **Lo que sí cambió, y hay que leer en orden:**
>
> | | Qué dijo | Fecha |
> |---|---|---|
> | P1 original | El droplet actual **se convierte en el PADRE** | 20/08 mañana |
> | 1ª enmienda | **El PADRE es un droplet NUEVO**, contratado aparte. Deja **sin decidir** qué pasa con el viejo: apagarlo, dejarlo como DEMO o guardarlo de reserva | 20/08 tarde |
> | 2ª enmienda | El droplet viejo se queda como DEMO | 21/08 |
> | **3ª enmienda — SUPERADA** | 🛑 **SE PIERDE EL ACCESO al droplet viejo.** No se convierte en DEMO, no se apaga y no se guarda de reserva: **no se puede hacer ninguna de las tres.** Queda **ABANDONADO** — público, no actualizable, no apagable. **DEMO pasa a vivir DENTRO del PADRE** ([ADR 0015](../../docs/adr/0015-demo-dentro-del-padre.md)): `space-os.io` para el PADRE, `demo.space-os.io` para DEMO, segundo proceso en el 3001 con base `spaces_demo`. ⚠️ Eso **no cierra el riesgo de la Fase 4: lo transforma** — de «demo pública = producción» a **«demo pública = plano de control»**. Con ella **F4.1 y F7.1 pasan a IMPOSIBLES** | **24/08** |
> | **4ª enmienda — VIGENTE** | ✅ **EL ACCESO NUNCA SE PERDIÓ.** Se entró el 25/08 y se completó el censo de F4.1: la máquina está **entera y funcionando** —proceso `online` como `emiliano`, base respondiendo (`login-post 401`), certificado válido y renovable—. **Vuelve la 2ª enmienda: el droplet viejo se queda como DEMO** ([ADR 0016](../../docs/adr/0016-demo-se-queda-en-su-droplet.md), que supera al 0015). Y con ello el riesgo de la Fase 4 **se cierra** en vez de transformarse | **25/08** |
>
> La 1ª enmienda no fue una opinión: el PADRE **ya nació en una máquina nueva** el
> 21/08 y está corriendo. Cualquier nota que siga diciendo que el droplet actual
> es el PADRE describe algo que **no ocurrió**.
>
> **Lo que la 2ª enmienda ahorra:** F4.2 y F4.3 pedían **una tercera máquina** para
> la demostración (≈$12/mes). Con el viejo haciendo de DEMO se resuelven **moviendo
> un registro de DNS y recreando su base** — sin contratar nada.
>
> > [!warning] Condición, y no es opcional: **F4.1 antes**
> > «Recrear su base» es un borrado. **F4.1 es el censo que dice qué se borra**, es
> > de solo lectura y lleva sin correrse desde el 13/08. La decisión se registra
> > aquí **a petición expresa de Jochelo, sin esperar al censo** (21/08); si el
> > censo devuelve inventario real en `rgb` o un commit desplegado que no esté en
> > `main`, **esta enmienda vuelve a la mesa**.
>
> **Lo que NO cambia ninguna de las dos:** la **Fase 7** («desenredar `spaces_prod`»,
> 3 de las 46 tareas) **sigue vaciándose de contenido**, porque se escribió para
> mover datos reales y no hay datos reales que mover. Y `rgb` **se conserva como el
> tenant del super admin del PADRE**, aunque sus datos de negocio se recreen.

*Estado en que nacieron, al 2026-08-13:*

| Decisión (la toma Jochelo) | Bloquea | Qué cambia según la respuesta |
|---|---|---|
| **P1** · Destino del tenant `rgb` y del droplet actual | F7.2, F7.3 y el cierre de la Fase 4 | Si RGB tiene instancia propia, se suma un aprovisionamiento y un dominio; si se retira, hay que decidir de quién cuelga el super-admin (hoy cuelga del tenant más antiguo) |
| **P2** · Fecha para migrar PIXELED | F5.7 y F7.2 | Si es dentro del sprint de la Fase 5, la primera instancia deja de ser un alta limpia y pasa a ser migración de datos con respaldo y ventana |
| **P3** · ¿Las instancias nacen en la cuenta DO de AS OOH o en la del owner? | Modo por defecto del script de aprovisionamiento y todo el runbook | Define quién guarda las llaves, quién renueva el certificado y quién vigila las actualizaciones |
| **P4** · Nombre del registry de imágenes | Solo el *valor* en F2.3/F2.4 | No bloquea escribir el workflow; sí el login y el límite de almacenamiento |

> [!success] P4-bis · RESUELTA el 13/08 y EJECUTADA el 14/08 (F2.6)
> **La contradicción era esta:** DEMO necesita el autoregistro encendido, esa
> bandera se horneaba en el build, y la regla dice que el artefacto es idéntico
> para todas las instancias. Las dos cosas no podían ser ciertas a la vez.
>
> **Salida elegida: (b), sacar la bandera del build.** Un solo artefacto por
> versión. `NEXT_PUBLIC_AUTOREGISTRO` pasó a llamarse **`AUTOREGISTRO`** y se lee
> al arrancar (`apps/web/lib/entorno.ts`), igual que `GOOGLE_OAUTH` — el
> precedente que ya existía en el repo. Se descarta publicar dos imágenes por
> versión, así que **F2.3 publica un solo artefacto**.
>
> Como se advirtió, **cambia el comportamiento de la bandera**: es *fail-closed*.
> Solo `AUTOREGISTRO=1` enciende; ausente o cualquier otro valor deja el registro
> cerrado. Antes era al revés (ausente = abierto). Comprobado con la misma imagen
> sin recompilar: sin variable → 503, `=0` → 503, `=1` → 400.
>
> Y apareció una segunda mitad que el documento no había visto: el **cliente**
> también estaba horneado, y horneado **encendido**. `/login` se prerrenderiza en
> el build y su HTML traía el botón «Crear cuenta» dentro, con el servidor
> contestando 503 al pulsarlo. Se resolvió preguntando a `/api/auth/metodos/`,
> que ahora devuelve `{"google":…,"autoregistro":…}`.

Dos preguntas técnicas menores:

- **P5.** La Fase 3 dice «se ensaya primero en DEMO» y la Fase 4 es la que *crea*
  DEMO. El plan asumió que se refiere al droplet **nuevo**, no al actual —que hoy es
  también la producción de los tenants reales—. Si fuera el actual, el ensayo de un
  release roto tocaría datos reales.
- **P6.** ¿`GET /api/version` va tras un token de flota o completamente pública?

Y dos datos que nadie tiene todavía:

- La lista de tenants del documento del 12 (`rgb, g500, eyro, emis-pruebas`) **no
  coincide** con la del contexto operativo (`g500, rgb, eyro, telcel, demo-owner`).
  Ninguna se puede dar por buena: el censo de F7.1 es lo que las sustituye.
- `main` lleva al menos una migración que producción no tiene (commit `2f28be0`). El
  censo del droplet (F4.1) tiene que decir cuál.

## 8 · Lo que cuesta poner el modelo en pie

> [!note] De dónde salen estos números
> Son **precios de lista de DigitalOcean en dólares, sin impuestos**. No se consultó
> la cuenta: el trabajo de planeación tuvo prohibido todo acceso a DigitalOcean, así
> que no se conoce el tamaño del droplet actual ni la factura vigente. Del repo
> consta que hoy hay **un solo droplet** con **Postgres instalado en él** (no es base
> administrada) y **Spaces** activo para archivos.

**Lo mínimo para las fases 0–6, antes del primer owner:**

| Pieza | Para qué | Mensual |
|---|---|---|
| Droplet **PADRE** (1 GB / 1 vCPU / 25 GB) | Plano de control y panel de flota. No sirve a clientes ni guarda datos de ningún owner | $6 |
| Droplet **DEMO** (2 GB / 1 vCPU / 50 GB) | Instancia real con su propia base. 2 GB porque ahí conviven Docker, Next y Postgres | $12 |
| **Backups** de los dos | Es la vuelta atrás real de `update.sh` cuando un release sale mal | $3.60 |
| **Container Registry** Basic, 5 GB | El artefacto de la Fase 2. El plan gratuito (500 MB, un repositorio) no alcanza | $5 |
| **Snapshot** de la imagen base | Que aprovisionar sea clonar en minutos, no instalar desde cero | ≈ $1.50 |
| | **Suma nueva sobre lo de hoy** | **≈ $28** |

Ancho de banda, firewall en la nube, monitoreo e IPs reservadas no se cobran aparte.
Único gasto de una sola vez: el droplet desechable del ensayo de aprovisionamiento
(F5.6), que se destruye al terminar y cobra por hora — **$1 o $2**.

**Cada owner nuevo:** droplet dedicado de 2 GB ($12) + backups ($2.40) = **≈ $15 al
mes** (≈ $22 con 2 vCPU). Su dominio y su DNS los paga el owner; el certificado
Let's Encrypt es gratis.

| Escenario | Total mensual | Contra lo de hoy |
|---|---|---|
| Solo dejar el modelo funcionando (padre + DEMO + registry) | ≈ $28 nuevos | +$28 |
| Con PIXELED en su instancia **y el droplet viejo apagado** | ≈ $47 | +$20 a +$35 |
| Con tres owners (PIXELED, SANKOFA, TAURO) | ≈ $77 | +$50 a +$65 |

Dos decisiones bajan esta cuenta: si **P3** resuelve que las instancias nacen en la
cuenta del propio owner, esos ~$15 por owner los paga él; si **P4** elige GitHub
Container Registry, se ahorran los $5 del registry.

Para reemplazar estos estimados por los números reales:

```bash
doctl compute droplet list --format Name,Region,Memory,VCPUs,Disk,PriceMonthly,Status
doctl compute snapshot list
doctl registry get
doctl balance get
```

O en el panel: **cloud.digitalocean.com/account/billing** → *Billing history*.

## 9 · El siguiente paso concreto

La tarea **F0.1** no depende de ninguna decisión y bloquea toda la Fase 0 y la Fase
4. Es lectura pura, sin riesgo, y hay que correrla desde una máquina con red:

```bash
curl -s -w '\nHTTP %{http_code}\n' -X POST \
  https://demo.space-os.io/spaces-dooh/api/signup/ \
  -H 'Content-Type: application/json' -d '{}'
```

**HTTP 503** = el autoregistro está apagado, se sigue a F0.3. **HTTP 400** = está
abierto y hay que apagarlo y **recompilar** hoy mismo (reiniciar pm2 no basta: la
bandera vive en el build). Cualquier otro código no es concluyente y no se avanza
hasta saber por qué.

## 10 · Lectura crítica

> [!note] Esta sección es opinión, no medición
> Todo lo anterior es verificable contra el documento y el repositorio. Lo que sigue
> es un juicio de ingeniería sobre el rumbo y el calendario, escrito **antes** de
> arrancar para poder contrastarlo al terminar.

### El rumbo: la corrección gana, y por margen amplio

El plan del 11 estaba bien hecho y resolvía mal el problema. Su propio diseño
aceptaba como «precio del modelo» que un despliegue malo tumbara a todas las
empresas a la vez, y necesitaba inventar un candado en código para que un usuario no
entrara por la URL de otra empresa. El modelo corregido borra las dos cosas de un
plumazo. **Sustituye código defensivo por física.**

Cuesta menos de construir de lo que parecía: de las diez tareas del plan viejo, seis
se descartan. Lo que sobrevive era higiene que había que hacer de todos modos. No se
tiró trabajo: se tiró trabajo que apuntaba al lado equivocado. Y el plan v2 no se
creyó al documento: llegó con contraejemplos, no con aplausos. **Eso es lo que lo
hace confiable.**

### El calendario: «~2 semanas» es el número más débil del documento

Sumando las estimaciones que el propio documento da fase por fase —0.5 + 1 + 2–3 +
3–4 + 1–2 + 2–3 + 1–2 días— salen **13 días hábiles en secuencia, es decir 2.6
semanas**. Las dos semanas solo aparecen con paralelismo perfecto y sin que nada
falle. Es el mejor caso, no el esperado. Y esa estimación se escribió **antes** de
abrir el código:

| Lo que el documento asumió | Lo que el repo mostró | Efecto |
|---|---|---|
| `withTxBootstrap` se rescata tal cual | No existe; hay que escribirlo con sus pruebas | La Fase 5 crece |
| El aprovisionamiento importa el alta desde un script | `server-only` lo impide; hace falta una ruta HTTP de un solo uso | Código nuevo, y del delicado |
| Las migraciones se aplican en orden alfabético | No: hay dos excepciones ya codificadas | Si el runner falla ahí, una instancia nueva no levanta |
| Nada sobre el despliegue actual | `deploy.yml` violaba el invariante y hubo que retirarlo | Una tarea entera fuera de toda fase — **hecha el 31/08 como F3.6** |

> [!important] Estimación honesta: 3 a 4 semanas para las fases 0–6
> Con dos personas dedicadas y las cuatro decisiones respondidas desde el día uno. La
> **Fase 7 no está dentro de ese número**: mover los datos reales de `spaces_prod` es
> la parte más riesgosa del conjunto, el documento la estima aparte en 2–4 días, y
> con respaldo, ensayo y ventana se parece más a una semana. **«Dos semanas» es el
> piso, no la meta.**

### Tres cosas que cambiaría antes de arrancar

1. **Decidir P4-bis antes de la Fase 2**, no después. Si la respuesta es sacar la
   bandera del build, cambia cuatro sitios de código y el diseño del artefacto:
   decidirlo después de construir la Fase 2 significa rehacerla.
2. **Considerar hacer la Fase 4 antes de la Fase 3.** El documento pide ensayar
   `update.sh` en DEMO, pero DEMO se crea en la Fase 4. El orden natural es crear
   primero el lugar donde se va a ensayar. Es decisión de Jochelo: las fases están
   aprobadas y el plan no las reordena por su cuenta.
3. **Más ojos en F1.2.** Quitar los 23 `DEFAULT` sobre la base de producción es la
   tarea que puede doler. La auditoría previa (F1.1) está bien puesta; aun así
   conviene revisarla entre dos personas antes de aplicar.

**En una línea:** el rumbo está bien y el plan está bien construido; lo que hay que
corregir es la expectativa de tiempo, no el diseño.

---

## Fuentes

- `2026-08-12-correccion-modelo-instancias-space-os.pdf` — documento aprobado por
  Jochelo, 7 páginas. Es **la autoridad** sobre este tema; los dos documentos del 11
  están archivados y no se ejecutan.
- `docs/Plan_Instancias_Soberanas_v2.md` — rama `feat/servidor-padre-instancias`,
  commit `9e244c7`, 1 855 líneas.
- Las referencias a archivo y línea se abrieron contra el repositorio el 2026-08-12;
  ninguna se dio por buena de memoria. No se ejecutó ningún comando contra un
  servidor de producción, ni `doctl`.
- Misma información en `Downloads\server padre\avance-correccion-jochelo.html` y
  `.pdf` (14 páginas), para mandar fuera del equipo.

Relacionadas: [[multi-tenancy-y-rls]] · [[entorno-y-despliegue]] ·
[[vision-general]] · [[decisiones]] · [[preguntas-abiertas]] · [[zonas-de-riesgo]]
