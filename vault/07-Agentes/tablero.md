---
tipo: tablero
estado: verificado
actualizado: 2026-12-23
tags: [agentes, coordinacion, vivo]
archivos: []
---

> [!info] 2026-12-23 · **paquete Space Eyes de Jose (`c1395425`) fusionado en main local** (`811875c2`, sin empujar) · agente de Raspberry 0.7.25, borrar varias fotos, Dispositivos más rápido · zona tomada: ninguna
> Detalle en [[2026-12-23]].

> [!success] 2026-12-18 · **v0.12.22 en main (PR #128, `1202924e`)** y etiqueta rehecha sobre ese commit · ejemplos EJV- de vallas digitales y partidas listos para la DEMO (los corre el dueño) · zona tomada: ninguna
> Detalle en [[2026-12-18]].

> [!success] 2026-12-17 · **Vallas digitales TERMINADO** (`feat/vallas-digitales`, worktree `network-vallas`, sin empujar) · zona LIBERADA · ROJO R3/R4 aprobado por el dueño SOLO para local
> Se comparten por spots (sin el 409 de la 2.ª campaña), pantalla DOOHmain por valla (migración solo en `spaces_hoy`), precio proporcional al elegir vallas, plano por spots e Imprenta sin vallas digitales. Probado en Chrome. Falta: empujar y PR (persona), y la migración en DEMO/servidores. Detalle en [[2026-12-17]] y [[02-Backend/vallas]] § Vallas digitales.

> [!success] 2026-12-11 · **OutdoorStore (209.38.128.7, `os.space-os.io`) con acceso con Google**, mismo cliente OAuth que g500 · zona tomada: ninguna (servidor, lo corrió el dueño)
> `/api/auth/metodos` → `"google":true`. Falta la prueba real en navegador y retirar `space-os-antes-google`. Detalle en [[2026-12-11]].

> [!important] 2026-12-08 · **v0.12.19 empujada** (`integra/v0-12-19` = `3019edf3` en GitHub) · zona tomada: ninguna
> Guía 33: hecho el §2 (push). Faltan PR + `ci.yml` + merge commit, etiqueta (§3), DEMO, `estable` y g500 (§4–§7.b), y la rama de Carlos (§8.b). Los corre una persona. Detalle en [[2026-12-08]].

> [!success] 2026-12-07 · **Licencias listas en código para vender** (`fix/licencias-venta`): firmar por `/dev/tty` y H3–H8 de la revisión del camino B · zona tomada: ninguna (R6/R7 con el permiso del 04/12, sin servidores)
> Falta todo lo de persona: D8, ensayo contra DEMO, tarjeta 32. Detalle en [[2026-12-07]].

> [!important] 2026-12-07 · **Cambio de creativo programado** (`feat/cambio-programado-rojo`) · ROJO R2/R3 aprobado por el dueño · zona tomada: ninguna al cerrar
> Actualizar campaña → «¿Cuándo?» A una hora. Barrido cada minuto desde `instrumentation.ts`, empresa explícita con `contexto-fondo.ts`, tabla `cambios_creativo_programados`. Entra en la **v0.12.19** (decidido al prepararla el 07/12: no se había subido, y así es una sola publicación). Lleva la migración `20261207_cambios_creativo_programados.sql`, que `update.sh` aplica sola. Probado en Chrome. Detalle en [[2026-12-07]] y [[cambio-de-creativo-programado]].

> [!success] 2026-12-07 · **DOOHmain pausa lo que termina** (`fix/doohmain-pausa-al-terminar`), y se arregla el typecheck de `main` · zona tomada: ninguna
> Probado contra DOOHmain real (`adv_004`, 5/5). Rama de Space Eye de Carlos corregida en `se-auto`, sin empujar. **v0.12.19 lista**: notas en `novedades.json`, rama `integra/v0-12-19` y guía `docs/evidencias/33-publicar-v0.12.19.md` (la corre una persona). Detalle en [[2026-12-07]].

> [!success] 2026-12-04 · **Manual de instalación de una empresa nueva (PDF) y agente `revisor`** (`docs/manual-instalacion-empresa`) · zona tomada: ninguna
> Detalle en [[2026-12-04]].

> [!success] 2026-12-03 · **Vallas: «Nuevo sitio» sin salir del módulo** (`feat/vallas-nuevo-sitio`, sin migración) y `main` local listo para subir v0.12.18 · zona tomada: ninguna
> Detalle en [[2026-12-03]].

> [!success] 2026-12-02 · **bonificación, excepciones por sitio y vallas por catorcena, a `main`** (`integra/vallas-02-12`, v0.12.18; tres migraciones ROJAS ya aprobadas para local el 26/11, servidores pendiente) · zona tomada: ninguna
> Las tres ramas del 26/11 fusionadas a pedido del dueño; `esquema-sin-owner` a 81 tablas. Detalle en [[2026-12-02]].

 de Jose en `main` local y notas de la v0.12.17** (sin empujar; la publicación y la imagen de Space Eye en g500 las corre una persona) · zona tomada: ninguna
> Avisos falsos de pantalla apagada, el día del sitio y el panel reordenado, sin migración. Detalle en [[2026-12-02]].

> [!success] 2026-12-01 · **Imprenta: la imagen recortada a la vista, «Pasar a <fase>» y qué pedazo va en cada valla** (en `main` local, sin empujar; migración ROJA aprobada para local el 01/12) · zona tomada: ninguna
> Encuadre de toda la imagen y ajuste fino por pieza, solo en Imprenta. Ejemplos EJ-VAL sembrados en `spaces_hoy`. Detalle en [[02-Backend/vallas]] y [[2026-12-01]].

> [!success] 2026-11-30 · **una imagen partida en varias vallas: la imprenta sabe cortarla** (en `main` local, sin empujar; migración ROJA aprobada el 30/11, aplicada en local) · zona tomada: ninguna
> Juntar y separar vallas en la campaña, diagrama de corte y piezas cortadas en Imprenta, separación entre vallas en el inventario. Detalle en [[02-Backend/vallas]] y [[2026-11-30]].

> [!success] 2026-11-30 · **vallas en la API de Network: hechas y corridas en local** (`feat/network-vallas`, sin empujar) · zona tomada: ninguna
> Con las cuatro decisiones recomendadas ([[02-Backend/network-api]]); e2e 16/16 con mutación. Space Eye: 12 casos de aviso por correo en verde contra MySQL real. Y los avisos de Space Eye por correo se configuran en su panel (Fallas → Avisos por correo), no en SPACE OS. Detalle en [[2026-11-30]].

> [!info] 2026-11-26 · **vallas por catorcena** (una migración, ROJO R3+R4 aprobado para local) · zona tomada: ninguna
> `feat/vallas-catorcenas`, aparte hasta el 02/12, cuando el dueño pidió fusionarla. Detalle en [[2026-11-26]].

> [!info] 2026-11-26 · **bonificaciones** (una migración, ROJO R3+R4 aprobado para local) · zona tomada: ninguna
> `feat/bonificacion`, aparte hasta el 02/12, cuando el dueño pidió fusionarla. Detalle en [[2026-11-26]].

> [!info] 2026-11-26 · **excepciones por sitio** (una migración, ROJO R3+R4 aprobado para local) · zona tomada: ninguna
> `feat/excepciones-sitio`, aparte hasta el 02/12, cuando el dueño pidió fusionarla. Detalle en [[2026-11-26]].

> [!success] 2026-11-26 · **venta por valla, fase 4: una valla no se vende dos veces, y la impresión por valla** (sin migraciones ni rutas) · zona tomada: ninguna
> `feat/vallas-disponibilidad-impresion`, sin empujar. Detrás de `VALLAS=1`. Detalle en [[2026-11-26]].

> [!success] 2026-11-26 · **venta por valla, fase 3: la campaña sabe sus vallas y la imagen de cada una** (sin migraciones; una ruta) · zona tomada: ninguna
> `feat/vallas-venta-campana`, sin empujar. Detrás de `VALLAS=1`. Falta la fase 4 (disponibilidad por valla). Detalle en [[2026-11-26]].

> [!success] 2026-11-26 · **venta por valla, fase 2: la propuesta vende sitio entero, grupos o vallas** (ROJO R4, sin migraciones) · zona tomada: ninguna
> `feat/vallas-venta-propuesta`, sin empujar. Falta fusionar en `main` (las Vallas ahí van tras `VALLAS=1`). Detalle en [[2026-11-26]].

> [!success] 2026-11-26 · **venta por valla, fase 1: silencio, tarifas y grupo en un solo sitio** (ROJO R3 + R4, aprobado para local) · zona tomada: ninguna
> Dos migraciones aplicadas solo a `spaces_hoy`; servidores pendientes. Fases 2 a 4 (propuesta, campaña con imagen por valla, disponibilidad por valla) sin empezar. Detalle en [[2026-11-26]] y [[02-Backend/vallas]].

> [!note] 2026-11-26 · **dominio del correo aplazado; planos de las vallas vistos en local** (sin código) · zona tomada: ninguna
> El dominio será el del correo que dejó el dueño, cuando lo indique. La vista del plano espera su visto bueno (duda de la escala). Detalle en [[2026-11-26]].

> [!success] 2026-11-25 · **correo por Resend encendido en la DEMO y en g500** (configuración de servidor, sin código) · zona tomada: ninguna
> Una sola clave y remitente `onboarding@resend.dev` por decisión del dueño: solo llega a su correo hasta verificar un dominio. Envío real `200` desde g500. Detalle en [[2026-11-25]].

> [!success] 2026-11-24 · **mapa y fotos de la propuesta en `main` LOCAL (`66d8b59e`), sin empujar · zona tomada: ninguna**
> 11 229 unitarias en verde; e2e sin correr (sin Docker). Paquete de Space Eye 0.16.25 listo para g500, lo corre el dueño. Detalle en [[2026-11-24]].

> [!success] 2026-11-23 · **`integra/23-11`: todo lo aprobado + Space Eyes de Jose + `fix/idioma-al-entrar`, y las fuentes pasan al repositorio (`next/font/local`) porque el CI murió bajándolas de Google** · zona tomada: ninguna
> **En `main` por el PR #120 (`16b370fc`)**, v0.12.15 en `estable`, DEMO con vallas de ejemplo y Space Eyes en demostración. **Mañana:** Space Eye nuevo en g500. Detalle en [[2026-11-23]].

> [!success] 2026-11-20 (cierre) · **todo en `main` LOCAL (`542a3954`), sin empujar · zona tomada: ninguna salvo `feat/propuesta-mapa-y-fotos` a medias**
> Detalle y pendientes en [[2026-11-20]].

> [!success] 2026-11-19 (cierre) · **`integra/18-11` en `7eb80ec7`, limpia y sin empujar · ninguna zona tomada**
> Junta todo lo del 18/11 y 19/11: imprentas con requisitos y proporción del envío (R3), el envío del cliente solo a su
> pantalla, los hallazgos B/C/D/A2, notas de la **v0.12.15**, prospectos nuevos en el Resumen, **Vallas** (esqueleto,
> decisiones del dueño, «En proceso», también en Comercial; migraciones `20261119_*` aprobadas **solo para local**) y el
> **Excel** de campañas detectadas en Space Eyes. Todas las ramas `feat/*` y `fix/*` del día están fusionadas.
> **Falta (persona):** push, PR, etiqueta `v0.12.15`, aprobar las migraciones de vallas para servidores y sembrar la demo.
> Detalle y lista de pendientes en [[2026-11-19]] § «Cierre del día».

> [!important] 2026-11-19 · **Vallas: esqueleto del módulo** — `feat/vallas-esqueleto`, desde `integra/18-11` `18cbad3e` · **ROJO R3** (migración aprobada solo para LOCAL)
> `20261119_vallas_esqueleto.sql` (3 tablas), `/api/vallas/**` (7 rutas), `/vallas` en Inventario y las reglas enchufables en
> `lib/vallas/reglas/` con la competencia de marcas como aviso. Typecheck, unitarias, build y e2e propias en verde.
> **Zonas tomadas y liberadas:** Inventario (archivos nuevos), **`nav.ts`** y **`lib/modulos.ts`** (alto contacto), `lib/i18n/**`,
> `db/migrations/` (20261119_*), `esquema-sin-owner.e2e.test.ts` (73 → 76), Z12 · Docs y `docs/Registro_Cambios.md`. Ver [[02-Backend/vallas]] y [[2026-11-19]].

> [!success] 2026-11-19 · **El creativo del cliente va solo a su pantalla** — `fix/envio-cliente-solo-su-pantalla` (`dcc504bc`), fusionada en `integra/18-11` (`6b996b58`), sin empujar · ÁMBAR (sin migración, sin sesión, sin dinero)
> Decisión del dueño: al aprobar el envío de la liga, el creativo va solo a la pantalla que eligió el cliente (`validarCreatividadEnSitio` + `sumarAlSpot`). Typecheck, 10 864 unitarias y e2e `envios-creativo-cliente` + `imprentas` 30/30. Recorrido en Chrome de imprentas, proporción y el arreglo en el 3420 sobre `spaces_hoy`. **Zonas tomadas y liberadas:** Z5 (envíos del cliente), Z12 · Docs, `docs/Registro_Cambios.md`. Detalle en [[07-Agentes/diario/2026-11-19]].

> [!important] 2026-11-19 · **`wip/18-11-pausa` retomada en `feat/imprentas-y-proporcion`**, desde `integra/18-11` `0fd07bb2`, sin empujar · ROJO R2/R3 aprobado
> Dos commits: ENVIO-PROPORCION (la liga rechaza el creativo con otra proporción que el sitio) e IMP-REQ (imprentas con
> requisitos de arte, `20261118_imprentas_y_requisitos.sql`). Verificada con typecheck, unitarias, build y e2e completas.
> ~~**Falta**: fusionarla a `integra/18-11` y el recorrido en Chrome~~ — fusionada en `3e0c0dee` y recorrida el 19/11. Ver [[2026-11-18]] § «19/11».

> [!warning] 2026-11-18 (cierre) · **`integra/18-11` PAUSADA por el dueño en `a40eb49b`, sin empujar** · incluye ROJOS R2/R3 aprobados
> Junta `main` v0.12.14, `feat/propuestas-sin-crm`, `feat/inventario-filtros`, `feat/actualizar-campana` y las tres ramas
> `i18n/*-18-11`, más lo hecho encima ese día (Seguimiento por columnas y arrastre, prospectos y Contactado, una oportunidad
> abierta por prospecto, Resumen, fotos del sitio, liga horizontal y «Ver negociación acordada», envíos de creativo del cliente,
> valoración del arte en Imprenta). Migraciones nuevas: `20261118_idiomas_servidor_sin_espanol_obligatorio.sql` y
> `20261118_envios_creativo_cliente.sql`. **A medias en `wip/18-11-pausa` (`c88769e4`)**: imprentas con requisitos
> (`20261118_imprentas_y_requisitos.sql`) y rechazo por proporción del envío del cliente — sin verificar.
> **Zonas que quedan tomadas hasta retomar:** Z5 · Comercial (propuestas, crm, liga pública), Imprenta/Operaciones,
> `lib/i18n/**`, `db/migrations/` (20261118_*), `infra/nginx/*` (plantillas, sin aplicar) y Z12 · Docs.
> Pendientes y decisiones en [[2026-11-18]] § «Cierre del día».

> [!important] 2026-11-18 · **«Actualizar campaña» + aprobar en la ficha solo Dueño/Administrador** — `feat/actualizar-campana`, desde `main` `6d4226bf`
> Un botón en la ficha de campaña publicada: conservar/eliminar creativos, subir nuevos con «¿Apruebas este creativo?» y
> mandar a DOOHmain en un paso. Aprobar en la ficha (creativo y publicación) solo Dueño y Administrador; la pantalla
> Creativos sigue igual. Typecheck, 10 401 unitarias, build y e2e en verde. **Sin empujar.** **Zonas tomadas y liberadas:**
> Z5 · Comercial (`components/demo/campanas/`, `app/api/campanas/[id]/validar`), Z11 (`lib/actualizar-campana.ts`,
> `lib/roles.ts`), Z12 · Docs y `docs/Registro_Cambios.md`. Detalle en [[2026-11-18]].

> [!success] 2026-11-17 · **CRM-04 · Fase 4 del ADR 0051: la pantalla del CRM — HECHA, sin empujar** — rama `feat/crm-comercial` · ÁMBAR
> `/crm` (Embudo · Oportunidades · Prospectos), la ficha `/crm/oportunidades/[id]`, pestañas en `/propuestas`, «CRM» en el menú con
> `tambien: ['/propuestas']` (menú y compuerta de `AuthGate`), `borrarCliente` cuenta las oportunidades. Recorrida en Chrome; al
> recorrerla salieron y se arreglaron la ficha que enseñaba propuestas de otro vendedor y el cotejo de fechas en `NaN`. Unitarias
> completas y e2e completas en verde (salvo `grants-rol-app`, Docker). **Zonas tomadas y liberadas:** Z5, **`nav.ts`** y
> **`lib/modulos.ts`** (alto contacto), `Sidebar.tsx`, `AuthGate.tsx`, `lib/i18n/errores-servidor.ts` y Z12 · Docs.
> Y después, con las preguntas 3 y 5 contestadas: cotejo con y sin IVA (tasa del cliente), y la probabilidad de cierre
> **quitada entera** por decisión del dueño (se borró su migración, sin publicar, y la columna de la de la Fase 2).
> `app/api/config/route.ts`, `config-repo.ts` y Administración quedaron como estaban. Tomadas y liberadas.
> Ver [[crm-oportunidades]] y [[2026-11-17]].

> [!success] 2026-11-17 · **CRM-03 · Fase 3 del ADR 0051: historial de propuestas por trigger, ligar, y el vendedor ve solo lo suyo** — rama `feat/crm-comercial` · **ROJO R1/R3/R4**, aprobado por el dueño el 17/11
> `20261117_propuesta_cambios_por_trigger.sql`; `db.ts` fija también el autor (`app.usuario_id`/`_nombre`) junto con el tenant;
> `oportunidadId` al crear y `PATCH { oportunidadId }`; `propuestas-visibilidad.ts` en las 8 rutas por id, `/api/estado` y el resumen.
> 17 + 9 e2e propias, vistas en rojo. **Zonas tomadas y liberadas:** Z5 (propuestas), **`lib/server/db.ts`** (alto contacto), `app/api/estado/route.ts`,
> Z12 · Docs y `docs/Registro_Cambios.md`. No se tocó `aislamiento.e2e.test.ts`, `servidor-e2e.ts` ni `db/schema.sql`. Ver [[crm-oportunidades]].

> [!success] 2026-11-17 · **CRM-02 · Fase 2 del ADR 0051: las oportunidades (migración + API)** — rama `feat/crm-comercial` · **ROJO R3**, forma aprobada por el dueño el 17/11
> `20261117_crm_oportunidades.sql` (3 tablas, `propuestas.oportunidad_id`, `clientes_id_tenant_uq`), `lib/crm.ts`, `oportunidades-repo/controller`
> y cuatro rutas en `/api/oportunidades/**`. 11 unitarias y 28 e2e propias (vistas en rojo sin la migración). **Zonas tomadas y liberadas:**
> Z5 (solo archivos nuevos), Z12 · Docs, el catálogo de errores (`lib/i18n/errores-servidor.ts`) y `esquema-sin-owner.e2e.test.ts` (la cifra 68 → 71).
> No se tocó `aislamiento.e2e.test.ts`, `servidor-e2e.ts` ni `db/schema.sql`. Ver [[crm-oportunidades]] y [[2026-11-17]].

> [!success] 2026-11-17 · **CRM-01 · Fase 1 del ADR 0051: la lista de Propuestas, por cliente** — rama `feat/crm-comercial`, desde `main` `17f56561` · ÁMBAR (sin migración, sin sesión, sin tenant, sin dinero)
> Botones «Por propuesta | Por cliente» y el cotejo por cliente (`lib/crm-cotejo.ts`, `CotejoPorCliente.tsx`, textos en `textos/crm.ts`).
> Typecheck y 10 407 unitarias en verde; sin e2e ni navegador. **Zonas tomadas y liberadas:** Z5 (solo la lista de
> `propuestas/page.tsx`), Z12 · Docs y `docs/Registro_Cambios.md`, y `lib/i18n/diccionario.ts` solo para registrar el área. Las Fases 2–3
> son ROJO R3 + R4 (forma de la migración aprobada por el dueño el 17/11). Detalle en [[2026-11-17]].

> [!success] 2026-11-17 · **SE-PoD · la «Galería» de Space Eyes se llama «Comprobantes» (en inglés «PoD»)** — rama `feat/space-eyes-comprobantes`, desde `main` `17f56561` — **sin empujar** · VERDE (solo textos)
> Pedido del dueño. Menú (`nav.space-eyes-galeria`, `nav.ts`) y título (`spaceeyes.galeria.titulo`); italiano «PoD» declarado igual al inglés, portugués «Comprovantes». La ruta `/space-eyes/galeria` y las claves no cambian. Zonas Space Eyes y Z12 **reclamadas y liberadas** en el mismo commit. Typecheck limpio y 10 389 unitarias en verde. **Visto en Chrome** sobre el build de `6358ab07`: menú y título en es «Comprobantes», en/it «PoD», pt «Comprovantes»; a 375 px sin desborde (la pantalla real, con un Space Eye falso local; detalle en el diario del 17/11 de la rama `feat/seguimiento-campana-publica`).

> [!important] 2026-11-17 · **SEG-CLIENTE · seguimiento de la campaña en la liga del cliente (tipo Mercado Libre)** — rama `feat/seguimiento-campana-publica`, desde `main` `17f56561` (v0.12.13) — **sin empujar** · ROJO R2 (ruta pública por token) y R3 (migración `20261117_propuesta_imprenta_visible.sql`), **espera aprobación**
> **Z5 · Comercial LIBERADA** (liga pública, ficha de propuesta, `propuestas-repo` no se toca). La imprenta va **oculta por omisión**; la muestra el vendedor creador o un superior (decisión del dueño). Commits `66010746` … `3745cc41`. Revalidado sobre `3745cc41` con build limpio: e2e `seguimiento-campana` + `aislamiento` + `propuesta-vigencia` **35/36** (1 omitida, A6) y capturas `-v2` en Chrome. Ver [[07-Agentes/diario/2026-11-17]].
>
> [!important] 2026-11-17 · **IMP-CREA + IMP-PRIO** — rama `feat/imprenta-creativos-y-prioridad`, desde `origin/main` `17f56561` — **sin empujar**
> Imprenta enseña el arte de cada orden en la proporción de su sitio (a sangre, con cuánto se recorta) y la lista va por
> prioridad (fecha de inicio de la campaña: Atrasadas → Esta semana → 30 días → Más adelante → Sin fecha → Listas). Las
> campañas fijas ya reciben arte (decisión del dueño). Typecheck, 10 415 unitarias y `imprenta-arte.e2e` (8/8, mutantes
> 6/8 en rojo) y la e2e completa (1279 en verde; solo `grants-rol-app`, por Docker) en verde; **sin Chrome**. **Zonas tomadas y liberadas:** Z6 · Operaciones, Z5 · Comercial (solo
> `crearCreatividad` y `api/creativos/[id]/arte`), Z12 · Docs y `docs/Registro_Cambios.md`. Detalle en [[2026-11-17]].


> [!important] 2026-11-16 · **v0.12.12 = `integra/v0-12-12`** — `feat/personalizar-dashboard` + `feat/paleta-de-instalacion`, desde `main` `4462557e`
> Conflictos de la paleta con CAMPOS-PANTALLA en los guiones del alta: se conservan los dos. Typecheck, 10 389 unitarias,
> build, `pruebas-provision` (60/200) e `instalar-hijo` (12/64) y e2e 1270 + novedades tras reconstruir, en verde (solo
> `grants-rol-app` por Docker). Empujada con PR a `main`. **Zonas tomadas y liberadas:** Z12 · Docs y el alta (R7). Detalle en [[2026-11-16]].

> [!important] 2026-11-13 · **Validación de ciberseguridad** de la v0.12.11 y de `feat/personalizar-dashboard` — **VERDE**
> Sin fallas explotables; 12/12 ataques del sondeo local bloqueados. Abiertos: H1 (avisos de dinero por correo a cualquier rol,
> decide el dueño) y H2 (dependencias: Next 14.2.29, xlsx). `docs/evidencias/seguridad-v0-12-11-y-personalizar-20261113.md`.

> [!important] 2026-11-13 · **DASH-EDITAR** — rama `feat/personalizar-dashboard`, desde `main` `4462557e` (v0.12.11) — **sin empujar**
> «Personalizar» edita sobre el propio tablero: un ojo por bloque, lo oculto atenuado en su sitio y «Listo». 10 378
> unitarias y Chrome (1440 y 390 px) en verde. **Zonas tomadas y liberadas:** Z10 · UI base (`inicio/page.tsx`,
> `lib/metricas-visibles.ts`, `lib/i18n/textos/inicio.ts`), Z12 · Docs y `docs/Registro_Cambios.md`. Detalle en [[2026-11-13]] §4.

> [!important] 2026-11-13 · **v0.12.11 = `integra/v0-12-11`** — `feat/dueno-dashboard-menu` + `feat/avisos-por-canal`, sin la paleta — **sin empujar**
> Desde `origin/main` `fccfd92a`; notas en `novedades.json`. Push, PR, etiqueta y promoción los hace el dueño. Detalle en [[2026-11-13]] §3.

> [!important] 2026-11-13 · **DASH-ALINEADO** — rama `feat/dueno-dashboard-menu` — **sin empujar**
> El Dashboard sin huecos: la angosta a la izquierda en las tres filas, misma altura por fila, gráfica y mapa que
> llenan su tarjeta e indicadores con tantas columnas como se ven. Unitarias en verde; **sin navegador todavía**.
> **Zonas tomadas y liberadas:** Z10 · UI base (`inicio/page.tsx`, `charts.tsx`), Z12 · Docs y
> `docs/Registro_Cambios.md`. Detalle en [[2026-11-13]].

> [!important] 2026-11-12 · **GUARD 5 + DASH-METRICAS + MENU-CASCADA** — rama `feat/dueno-dashboard-menu`, sobre `integra/v0-12-10` (`ac5161cd`) — **sin empujar**
> El rol de un Dueño no lo cambia nadie (403); «Personalizar» en el Dashboard y el menú en cascada (animado, con la
> pantalla actual a la vista y plegar todo), los dos en localStorage. 10 291 unitarias, build, `roles-de-venta` +
> `aislamiento` + usuarios contra Postgres 16 local, y Chrome, en verde. **Zonas tomadas y liberadas:** Z1 · Auth (solo
> `lib/guardas-usuarios.ts`), Z10 · UI base (`Sidebar.tsx`, `inicio/page.tsx`, `lib/i18n/diccionario.ts`), Z12 · Docs y
> `docs/Registro_Cambios.md`. `nav.ts` NO se tocó. Detalle en [[2026-11-12]].

> [!important] 2026-11-12 · **AVISOS-CANAL · los avisos también por correo (Resend o Brevo) y WhatsApp sembrado** — rama `feat/avisos-por-canal`, sobre `integra/v0-12-10` (`ac5161cd`) — **sin empujar** · ROJO R3 (migración `20261112_avisos_por_canal.sql`), **aprobado por el dueño el 12/11**
> Decisión del dueño: dejarlo en una rama aparte, sin contratar proveedor ni tocar servidores. `notificar()` reparte por
> correo lo nuevo a quien lo enciende en Configuración → Avisos; recuperar contraseña sigue solo por correo. Typecheck,
> 10 335 unitarias, build y e2e de base + aislamiento + notificaciones + aceptación pública en verde contra Postgres 16
> local; sin envío real (no hay cuenta). **Zonas tomadas y liberadas:** Z12 · Docs, Z9 · Datos (la migración), y
> `notificaciones-repo`, `propuestas-repo` (solo la aceptación pública), `lib/server/email.ts` y `docs/Registro_Cambios.md`.
> Detalle en [[2026-11-12]] y en `vault/02-Backend/avisos-por-canal.md` (solo en esa rama hasta fusionarla).

> [!warning] 2026-11-12 · **La etiqueta `v0.12.10` apunta a la v0.12.9** (`8441031e`): se empujó sin fusionar el PR de
> `integra/v0-12-10`, y `release.yml` paró sin publicar nada. La rehace el dueño tras fusionar. Ver [[2026-11-12]] §1.

> [!important] 2026-11-11 · **Network para la app nueva + eliminar usuarios solo Dueño/Administrador + campos de pantalla por instancia + permisos editables** — rama `feat/network-api-y-borrado`, desde `main` `8441031e` (v0.12.9) — **sin empujar**
> `GET /api/network/espacios` (+ foto) con `x-network-token`: las pantallas con el switch encendido, ficha pública y
> días libres. Y el 403 al borrar para los demás roles. Typecheck, 10 256 unitarias y 4 e2e (incluida `aislamiento`)
> en verde; la suite e2e completa no se corrió. **Zonas:** ninguna tomada. Detalle en [[2026-11-11]].

> [!important] 2026-11-10 · **v0.12.9 en `main`** (idiomas con un botón, `8441031e`) y **paleta al instalar** en
> `feat/paleta-de-instalacion`, desde ese `main` — **sin empujar**. `--paleta` del alta → `PALETA=` en `app.env`;
> sin pantalla ni migración. Unitarias, pruebas del alta y navegador en verde. Detalle en [[2026-11-10]].
> **Espera al dueño:** elegir en `docs/diseno/probador-temas.html` (25 temas: color + fondos + menú) qué
> entra en el código, y cómo queda «Añadir» con `verde`. Fondos y menú aún NO están implementados.
> **Zonas:** Z-Shell y el alta (R7) tomadas por esa rama hasta que se fusione.

> [!important] 2026-11-06, noche · **V0.12.8 · idioma en la barra + Space Eyes de Jose** — rama `integra/v0-12-8` (`bbdd0784`), desde `main` `dfa64dcf` (v0.12.7) — **sin empujar**
> Contiene `feat/idioma-en-barra` y `origin/fix/space-eyes-fotos-rapidas` (Jose, 26 commits; 29 conflictos con la
> traducción y el rediseño, resueltos). Typecheck, 10 187 unitarias y build en verde; **e2e no corridas**.
> **Siguiente (lo corre el dueño):** push → PR a `main` por la web → CI verde → fusionar → etiqueta `v0.12.8`
> SOBRE EL MERGE → release beta → DEMO → estable → servidores. Detalle en [[2026-11-06]].
> **09/11:** se le suma `feat/borrar-usuarios` (botón «Eliminar» en Administración, con reautenticación, y la
> migración ROJA `20261109_acciones_sin_fk_usuario.sql`, aprobada por el dueño). Unitarias, e2e (salvo
> `grants-rol-app`, Docker) y navegador en verde. Detalle en [[2026-11-09]].
> **09/11, tarde:** y la segunda tanda de Jose (`b3c9e92d`: avisos por correo, menos falsas alarmas), con su lote
> de traducción y la prueba nueva de texto fijo en Space Eyes. 10 235 unitarias en verde. Detalle en [[2026-11-09]].
> **Zonas:** ninguna tomada; el worktree `.claude/worktrees/v0-12-7` está en `integra/v0-12-8`.

> [!important] 2026-11-05 · **VERIFICACION · todas las ramas juntas antes de `main`** — rama `verificacion`, desde `integra/idiomas` (`0a594a9e`) — **sin empujar**
> Contiene: inglés e italiano completos (ADR 0048/0049, idioma por usuario, cifras y notas de versión por idioma),
> `docs/mover-g500-2gb`, `feat/semilla-demo-completa`, `feat/space-eyes-en-hijo-existente`, `fix/space-eyes-fotos-rapidas`
> (con sus textos en es/en/it) y `feat/space-eyes-con-mejoras` (solo documentación: su código ya estaba dentro).
> **Fuera a propósito:** `prueba/todo-junto` (su contenido llegó a `main` con la v0.12.0) y
> `chore/retirar-scripts-pista-archivada` (F5.5, espera a F3.6). Detalle y cifras en [[2026-11-05]].

> [!important] 2026-11-02 · **MONEDA-INSTANCIA · la moneda (MXN o USD) se elige al crear la instancia y no se cambia** — rama `feat/moneda-por-instancia`, encima de `integra/ingles` (`27047bfe`) — **en REVISION, sin fusionar ni empujar** · ROJO R3 (migración) + R4 (dinero), **aprobado por el dueño el 02/11**
> [ADR 0048](../../docs/adr/0048-la-moneda-es-de-la-instancia-y-no-se-cambia.md). Migración `20261102_moneda_inmutable_por_instancia.sql`
> (CHECK + 4 triggers); `PATCH /api/config` rechaza `moneda`; `POST /api/bootstrap` y `provision-instancia.sh --moneda` la eligen.
> Zonas tocadas: **Z9 Datos** (migración), **Z7/Z4** (dinero: `finanzas-repo`, contratos), **Z10** (`app/layout.tsx`, `lib/i18n/`),
> **Z12** (bóveda, ADR, bitácora). Archivos de alto contacto: ninguno de la lista (`db.ts`, `auth.ts`, `errores.ts`, `schema.sql`,
> `middleware.ts` intactos); sí `docs/Registro_Cambios.md`. Ver [[03-Frontend/idiomas-es-en]] §7.
> **Segunda vuelta (02/11)** tras el ÁMBAR del validador (`docs/Supervision/moneda-por-instancia.md`): firmas de
> contratos USD congelados antes conservan su hash, la moneda en `globalThis` y fijada en `tenantActual()`, signup
> no elige moneda, `--moneda` exige `--bootstrap`, y `app/global-error.tsx`. Sigue en REVISION, sin push.

> [!important] 2026-10-29 · **PROP-COMPLETA · lo que faltaba en Propuestas** — rama `feat/propuestas-completas`, encima de `integra/v0-12-5` — **integrada en `integra/v0-12-5` el 29/10 (`938e309a`) y empujada** · ROJO R3 (migración) + R4 (vigencia en la aceptación) + R5 (borrar borradores), **aprobados por el dueño el 29/10**
> Decisiones del dueño: documento imprimible (PDF) con fotos, mapa, QR y condiciones; «Enviar» manda la liga por correo;
> agregar/quitar sitios en BORRADOR y ENVIADA; borrar solo borradores; duplicar; vigencia de 30 días; el nombre del
> vendedor sobrevive a su borrado (P19). Migración `20261029_propuestas_condiciones_vigencia_vendedor.sql`. Zonas
> **RECLAMADAS**: Z5 (`propuestas-*`, rutas `/api/propuestas/**`, pantallas de propuestas, `/p/[id]`), Z9 (migración),
> Z12 (bóveda, bitácora, ABIERTOS), `config-repo` y Administración (plantilla de condiciones y días), reportes
> (`reportes-repo`, `propuestas-resumen-repo`, `inicio/indicadores.ts`, solo el nombre del vendedor). Además tocó
> `lib/server/email.ts` (`cc`), `components/demo/MapView.tsx` (prop `imprimible`), `lib/i18n/errores-servidor.ts` y
> `novedades.json` (dentro de v0.12.5, decisión del dueño). **LIBERADAS** al commitear (29/10). Verificado: `npm test`
> entero, e2e de vigencia, gestión, vendedor y migraciones contra Postgres 16 local, y la pantalla en Chrome. **Sin
> verificar:** el correo contra un Resend real y la salida impresa del documento. Hallazgo nuevo: B57 (un usuario con
> bitácora no se puede borrar).

> [!important] 2026-10-29 · **EXT-CONTRATO · «Extender campaña» solo con contrato nuevo** — rama `feat/extender-con-contrato` · ROJO R4 + R3 (**aprobados por el dueño el 29/10**, migración en forma restrict)
> La extensión vuelve a la ficha de la campaña (tarjeta «Extensiones») y exige el PDF firmado de la extensión en el
> mismo paso; sin él, 422. El contrato va a `campana_extensiones` (`20261029_campana_extensiones.sql`, solo inserción,
> RLS forzada, `campana_id` on delete restrict), no a `campanas.contrato_url`, que es una sola columna. `extenderCampana`
> pasa a UNA transacción. Zonas: Z5 (`campanas-repo`, `campanas-controller`, `/api/campanas/[id]/extender`,
> `components/demo/campanas/`, ficha), Z9 (migración), Z12; `lib/data/estado-api.ts` y `lib/i18n/errores-servidor.ts`
> sin zona; alto contacto: `docs/Registro_Cambios.md` y este tablero. **Reclamadas y LIBERADAS** al commitear.
> **Sin correr:** las e2e (aquí no hay Postgres): `folio-venta-cpm` §2 y §2b, `esquema-sin-owner` (66 tablas),
> `aislamiento`, `grants-*` y `migraciones` las corre el CI.

> [!important] 2026-10-29 · **UBIC-01 · la ubicación de Comercial negociación por coordenadas o por calle** — rama `feat/ubicacion-coordenadas-google`, desde `main` · ÁMBAR (sin sesión, sin tenant, sin migración, sin dinero)
> Decisión del dueño (ADR 0041, aceptada en esa parte): pegar coordenadas o un enlace de Google Maps pone el pin; un
> enlace corto lo sigue el servidor solo hacia Google; con `GOOGLE_MAPS_SERVIDOR_KEY` el buscador de calles es Google,
> sin ella Nominatim. Toca Z11 (`lib/interpretar-ubicacion.ts`), `lib/server/geo-buscar.ts` y NUEVO `geo-enlace.ts`
> (sin zona: NEG-01), `components/demo/comercial-opex/` (sin zona), `lib/data/captacion-api.ts`,
> `lib/i18n/errores-servidor.ts` (catálogo), `infra/env/app.env.example`, y Z12 (ADR, bóveda, bitácora, este tablero).
> **Reclamadas y LIBERADAS** al commitear. Sin e2e aquí (no hay Postgres): la e2e nueva de `negociacion.e2e.test.ts`
> va al CI. Nadie lo probó con una clave real de Google ni con un enlace corto real.

> [!important] 2026-10-29 · **ABIERTOS B41–B45 y D6** — rama `fix/abiertos-b41-b45-d6`, desde `main` @ `cb86b7f6` · ROJO R2 (B44, segunda capa de tenant) + R4 (B43, el snapshot; **aprobado por el dueño el 29/10, sin migración**)
> Cierra seis fichas de `docs/Supervision/ABIERTOS.md`, un commit por ficha, y tacha B40 (ya resuelta por PRECIO-01).
> Zonas: Z3 (`sitios-repo`, la rejilla), Z5 (`propuestas-repo`, `tarifas-repo`), Z12 (bóveda, bitácora, ABIERTOS), y sin
> zona `lib/data/reportes.ts`, `reportes-*`, `lib/i18n/errores-servidor.ts` y la pantalla de Reportes. **Reclamadas y
> LIBERADAS** al commitear. Typecheck limpio y unitarias en verde; **sin e2e** (aquí no hay Postgres): antes de fusionar,
> CI con `rejilla-franja-temporada`, `precio-ajustado`, `reportes-rentabilidad` y `aislamiento`. Y **B56** (R4,
> **aprobado por el dueño el 29/10**): `campanas-repo` (Z5) empareja el neto por la línea del snapshot, no solo por la
> pantalla (`lib/neto-de-linea.ts`). Reclamada y LIBERADA en su commit; e2e en CI: `flujo-critico`, `paquete-cerrado`, `descuento-volumen`, `codigo-promocional`.

> [!important] 2026-10-26 · **TENT-PROP · lo tentativo es lo que está en una propuesta abierta** — rama `feat/tentativo-en-propuesta`, encima de `feat/diseno-modulos` · ROJO R3 + R4 (**aprobado por el dueño el 26/10**)
> Regla del dueño: tentativo = pantalla/spot en una propuesta BORRADOR o ENVIADA; solo avisa, no bloquea. Se retira
> la reserva TENTATIVA (ningún flujo la creaba): `lib/data/en-propuesta.ts`; Disponibilidad, Comercial, ficha del sitio
> y Dashboard avisan «En propuesta»; Reportes cuenta solo CONFIRMADA (R4); `20261026_reserva_estatus_por_omision.sql`
> cambia el default a CONFIRMADA (R3, no toca filas). Zonas: Z5, Z9, Z12, `lib/data` y Reportes (sin zona).
> **Reclamadas y LIBERADAS** al commitear. Pendiente del dueño: dónde ofrecer «Extender campaña», que ya era inalcanzable (**decidido el 29/10: EXT-CONTRATO, arriba**).

> [!important] 2026-10-26 · **DISEÑO-MOD · el resto de los módulos con el lenguaje del Dashboard** — rama `feat/diseno-modulos`, encima de `feat/dashboard-referentes` · ÁMBAR (solo presentación)
> Cinco grupos (Comercial, Operaciones, Inventario, Finanzas y precio, Sistema), cada uno investigado, diseñado y
> validado por agentes separados; un commit por grupo más dos de correcciones. Validación: el diff contra
> `app/api`, `lib/**`, `db/**`, `middleware.ts` y las piezas compartidas del Dashboard está VACÍO; 3968 unitarias y
> 1091 e2e en verde (la roja es `grants-rol-app`, Docker). Toca Z3, Z4, Z5, Z6, Z7, Z10 (no), Z2 solo en
> `components/demo/admin/` (visual) y Z12. **Space Eyes (Z3, José) fuera.** **Reclamadas y LIBERADAS** al commitear.
> Defectos de COMPORTAMIENTO que encontró la investigación y NO se tocaron (los decide el dueño): el Vendedor ve todo
> bloqueado en Comercial (`sitiosSinContratoCompleto` sin contratos), y otros ocho en el informe de la sesión.

> [!important] 2026-10-26 · **DASH-REF · el Dashboard con lo que ponen los referentes** — rama `feat/dashboard-referentes`, encima de `fix/dashboard-del-periodo` · ÁMBAR (solo lectura; sin migración ni sesión)
> Por rol (finanzas vs ventas), pipeline con lo ganado en el mes y por vendedor, huecos y renovaciones, cobranza
> por antigüedad, alertas rojas primero, tarifa cobrada y renta/ingreso, y el pin del mapa por lo de hoy.
> Toca `propuestas-repo.ts` (Z5) solo para LEER `aprobada_en`, `rechazada_en` y `usuario_id`; la liga pública no
> los lleva (e2e). Más `lib/alertas-visibles.ts` (Z11), `inicio/` y `components/demo/inicio/` (sin zona) y Z12.
> **Reclamadas y LIBERADAS** al commitear. Nota nueva: `vault/03-Frontend/dashboard-inicio.md`.

> [!important] 2026-10-26 · **DASH-PERIODO · ingreso, costos y margen del Dashboard, del mes** — rama `fix/dashboard-del-periodo` · ÁMBAR (cifras de dinero, solo lectura: sin migración, sin sesión, sin escritura)
> Inicio pide el mes en curso a `/api/reportes/rentabilidad` en vez de calcularlo con `dashboardMetrics`, que sumaba
> todo lo que ha existido. Decisión del dueño (26/10): la misma cifra que Reportes. Un rol sin finanzas ve «—», no $0.
> **Sin zona:** `app/(app)/(shell)/inicio/`, `components/demo/inicio/` y `lib/data/derive.ts` (solo `dashboardMetrics`)
> no caen en ninguna; más Z12 (bóveda y bitácora). **Reclamadas y LIBERADAS** al commitear.

> [!success] 2026-10-22, noche · **`v0.12.3` en `estable`** — promover `39850257202`, digest `bd42588b…`; vuelta atrás: `v0.12.2` (`9cef7c6f…`)
> Varios creativos rotan solos en un spot y el reemplazo ya no deja el arte viejo en DOOHmain; pantallas y lugares
> propios (sin renta ni contrato, migración `20261022_pantallas_propias.sql`); la duración de la propuesta se calcula
> al escribir la fecha a mano. PR #103, CI en verde con e2e; etiqueta en `0f5db3fa`; release `39848803011` en verde;
> smoke en DEMO en verde. **Falta instalarla en g500** (y sigue pendiente B55: Node 22 en los servidores).

> [!success] 2026-10-22, noche · **`v0.12.2` final en `estable`** — promover `39843781281`, digest `9cef7c6f…`; vuelta atrás: `v0.12.1` (`aa990af6…`)
> Última reescritura, por decisión del dueño: + horario individual de la campaña en DOOHmain y el id de DOOHmain en
> Inventario (PR #102, CI en verde con e2e). Etiqueta en `a2ba25db`; release en verde; smoke en DEMO `metodos 200`.
> Lo siguiente va a la `v0.12.3`, que el dueño pidió NO publicar todavía (rama local `fix/creativos-rotacion-y-reemplazo`).

> [!success] 2026-10-22, noche · **`v0.12.2` reescrita OTRA VEZ y en `estable`** — promover `39837582400`, digest `75e232f8…`; vuelta atrás: `v0.12.1` (`aa990af6…`)
> Decisión del dueño: juntar también los creativos primero en la ficha de la campaña y la vista previa de lo que se manda
> a DOOHmain (PR #101, CI en verde con e2e), y el aviso de la franja corregido. Etiqueta en `6cbb0fec`; release
> `39836084285` en verde; smoke en DEMO `metodos 200`. **Mismo OJO que abajo:** lo que ya tuviera una `v0.12.2`
> anterior no se ofrecerá esta.

> [!success] 2026-10-22, tarde · **`v0.12.2` REESCRITA y en `estable`** — promover `39817897882`, digest `38789da0…`; vuelta atrás: `v0.12.1` (`aa990af6…`)
> Decisión del dueño: juntar en la `v0.12.2` el aviso de no estar en la pantalla del sitio de DOOHmain y lo que ahora se
> manda a DOOHmain (total de reproducciones, horario de la franja SOLO si la hay, datos del cliente). Etiqueta movida de
> `1e3d1117` a `9fd94cbc` (CI del PR #100 en verde con e2e); release `39816391620` en verde; smoke en DEMO `metodos 200`.
> **OJO:** la `v0.12.2` de la mañana (`a027d1c3…`) ya no existe como etiqueta; si DEMO o g500 la instalaron, siguen con
> ella y NO se ofrecerán esta (mismo número). Comprobar en su panel de Actualizaciones.

> [!success] 2026-10-22 · **`v0.12.2` en `estable`** — promover `39703631686`, digest `a027d1c3…`; vuelta atrás `aa990af6…` (`v0.12.1`)
> `main` en `1e3d1117`; release `39702725639` en verde (suite completa con e2e y publicación en `beta`); smoke en DEMO
> `metodos 200` y el digest sin cambiar al reetiquetar. Lleva NEG-01 (Comercial negociación) y su migración, que solo
> agrega, más el Node 22 de la `v0.12.1`. **Falta, y lo hace una persona:** revisar la pantalla en DEMO e instalar en
> g500 cuando el dueño lo decida; sigue pendiente lo de servidor de B55 (guía 28).

> [!important] 2026-10-22 · **NEG-01 · Comercial negociación funcional** — rama `feat/comercial-negociacion`, PR #99 · ROJO R3 (migración, forma aprobada por el dueño el 21/10)
> Deja de ser maqueta, ENCIMA de `prospectos` (ADR 0047): ficha con visibilidad cercana/media/lejana, medidas y
> presupuesto; ubicación por buscador (Nominatim, por el servidor) + pin que confirma la persona; contactos,
> ofertas al dueño, competencia, bitácora con canal y notas con autor. `20261022_comercial_negociacion.sql` solo
> agrega (64 tablas, 116 migraciones, 152 rutas). **42 e2e en verde en el CI** (run `39698089041`) y 33 unitarias.
> **Pendiente:** el GPS (dueño, 22/10); Google como buscador cuando un owner ponga su clave (P22); revisar la
> pantalla con datos en DEMO (aquí no hay Postgres). **El dueño eligió fusionar y publicarla como `v0.12.2`** (22/10).

> [!success] 2026-10-21, noche · **`v0.12.1` en `estable`** — promover `39690462023`, digest `aa990af6…`; vuelta atrás `16dc61d4…` (`v0.12.0`)
> `main` en `a752a33c` (CI del PR #98 en verde con Node 22, e2e incluidas); release `39689349345` en verde
> —la primera imagen construida sobre `node:22.23.4-alpine3.23`, con la rueda de psycopg instalada—; smoke en
> DEMO `metodos 200`. **Falta, y lo hace una persona:** instalarla en g500 y la guía 28 (PADRE, PHP, Space Eye).
> **Aplazado por el dueño** (21/10): no se ejecuta aún en DigitalOcean. Registrado como pendiente **B55** en
> `docs/Supervision/ABIERTOS.md`.

> [!warning] 2026-10-21, noche · **`v0.12.1` = Node 22** — rama `fix/node-22-parches-octubre` (Z12 + `Dockerfile` + workflows)
> Node 20 quedó sin parches ante los diez CVE de Node del 21/10 (uno de ejecución de código en Brotli). Imagen
> en `node:22.23.4-alpine3.23` y CI en 22; lo vigila `apps/web/lib/imagen-node-parcheado.test.ts` (rojo
> demostrado: 5 de 8 antes del cambio). Sin migraciones. El aviso de PHP del mismo día **no aplica**: SPACE OS
> no usa PHP. **Lo de servidor lo corre una persona**: PADRE (dos Node, nvm y `/usr/local/bin/node`), comprobar
> PHP en cada droplet y reconstruir la imagen de Space Eye (José) — guía
> `docs/evidencias/28-node-22-y-php-servidores-20261021.txt`. Versión elegida por el dueño: `v0.12.1`.

> [!success] 2026-10-21 · **`v0.12.0` (la reescrita) en `estable`** — run `39659945269`, digest `16dc61d4…`; vuelta atrás `3f5d15ea…` (`v0.11.9`)
> Etiqueta `v0.12.0` movida de `4a966305` a `fb93bd68` (decisión del dueño, aviso de abajo). CI de `main` en
> verde en `fb93bd68`; release `39658437840` en verde (suite completa con e2e y publicación en `beta`,
> sobrescribiendo la imagen vieja); promoción `39659945269` en verde, con el smoke en DEMO `login 200 ·
> metodos 200` y el digest sin cambiar al reetiquetar. Lo que el run **no** comprueba: qué versión corre DEMO
> (sin `/api/version` con token, F6.1). **Falta, y lo hace una persona:** en g500, Administración →
> Actualizaciones → Instalar, y después `update-eyes.sh` (guía 25). Guía de comprobación en
> `C:\Users\Server\Downloads\27-publicar-v0.12.0-reescrita-20261021.txt`.

> [!danger] 2026-10-21, tarde · **la `v0.12.0` SE REESCRIBE** — decisión del dueño
> La `v0.12.0` del 20/10 (`4a966305`) se publicó en `beta` (run `39638469189`) pero **nunca se promovió ni
> llegó a ningún cliente**: g500 y DEMO siguen en `v0.11.9`. El dueño decidió que lo del 21/10 —el lote de
> seguridad SEG-21OCT y la bandeja de notificaciones por persona— salga **dentro de la `v0.12.0`**, sin
> `v0.12.1`. Se borra la etiqueta `v0.12.0` vieja, se vuelve a crear sobre el `main` nuevo, el release
> **sobrescribe** la imagen `v0.12.0` y `beta`, y se promueve a `estable`. Las notas de `novedades.json` se
> juntaron en la entrada `v0.12.0` (15 puntos). **Si un documento dice `v0.12.1`, habla de esto mismo.** El
> aviso de esta mañana («`v0.12.0` en `main` y publicada · falta promoverla») describe la imagen VIEJA.
>
> **Lleva DOS migraciones** sobre la `v0.11.9`, las dos solo agregan: `20261019_cobranza_abono_comprobante.sql`
> y `20261021_notificaciones_por_usuario.sql`. La vuelta atrás es la `v0.11.9` (el `estable` de hoy), que
> funciona con las dos puestas.

> [!important] 2026-10-21 · **NOTIF-USUARIO · la bandeja de notificaciones por persona → `v0.12.0`** · Z9 + Z10 + Z12 LIBERADAS · ROJO R3 (migración, forma aprobada por el dueño el 21/10)
> Lleva `20261021_notificaciones_por_usuario.sql`, que solo agrega (la aplica `update.sh` con su respaldo
> previo; la `v0.11.9` funciona con ella puesta, así que la vuelta atrás no necesita deshacerla). Rojo de las e2e en el CI del commit de solo pruebas (run `39654910064`: 10 de 17),
> verde después; `esquema-sin-owner.e2e.test.ts` delató la tabla 60 y se anotó. PR #97 en borrador solo para
> correr el CI; se fusiona en local.
>
> Rama `feat/notificaciones-por-usuario`, salida de `main` (`11baca0d`). Pedido del dueño antes de publicar
> la `v0.12.0`: borrar cada notificación una por una, además de «Borrar todas», y que leer o borrar sea de
> cada persona y no de toda la empresa. Tabla nueva `notificaciones_usuario` (solo agrega). **Sin zona**:
> `lib/server/notificaciones-repo.ts`, `app/api/notificaciones/**` y `lib/data/estado-api.ts`, que se tocan
> solo para esto.

> [!important] 2026-10-21 · **SEG-21OCT · lote de la auditoría de seguridad → `v0.12.0`** · Z1 + Z11 + Z12 LIBERADAS · ROJO R1 (aprobado por el dueño el 21/10)
> Este lote no trae migraciones (la de la `v0.12.0` es la de NOTIF-USUARIO, arriba). Notas en `apps/web/novedades.json`
> (`verificar-novedades.mjs v0.12.0` en verde). **Lo etiqueta, publica y promueve una persona**, y en g500
> se aprueba la actualización después de promoverla. Las e2e no se corrieron en local (no hay Postgres en
> la máquina de desarrollo): las corre el CI sobre `main` antes de etiquetar.
>
> Rama `fix/seguridad-auditoria-21-oct`, salida de `main` (`f0313050`). Seis correcciones, cada una con su
> prueba en rojo antes: sin optimizador de imágenes (`next.config.mjs`), un Dueño solo lo restablece otro
> Dueño, cambiar la propia contraseña cierra las demás sesiones, límite de login también por cuenta, enlaces
> de documento solo `https://` o data URL (`uploads.ts`), el rastro `?from=` solo con rutas internas, y el
> popup del mapa escapado. **`components/maps/SitiosMap.tsx` no cae en ninguna zona**: se toca solo ese
> archivo. Space Eyes queda fuera: es de José.

> [!success] 2026-10-21 · **`v0.12.0` en `main` y publicada** · falta promoverla a `estable`
> `integra/v0-12-0` aterrizó en `main` con el merge `4a966305`. CI en verde, incluida «Integración ·
> Postgres real». La etiqueta `v0.12.0` apunta a ese commit y el workflow «Release» salió en verde
> (16:51 UTC). Medido en local ese mismo día: typecheck limpio, 3761 unitarias en 282 archivos y build
> en verde (`npm ci` antes: faltaba `qrcode-generator` de Space Eyes). Las e2e no se corrieron en local
> (no hay Postgres en esta máquina); las del CI son sobre el mismo commit. **Z7, Z9 y Z12 quedan
> LIBRES.** Z3 y las filas de `feat/space-eyes-con-mejoras` siguen con José, porque esa rama no está
> en `main`. **Lo que queda lo corre una persona**: «Promover a estable» y, en g500, `update-eyes.sh`
> después de aprobarla (guía 25).

> [!important] 2026-10-20 · **`v0.12.0` preparada en `integra/v0-12-0`, SIN empujar** · ROJO (R3 migración, R4 dinero, R1 encuadre)
> `main` (`7816e8e2`) + cinco ramas: `integra/v0-11-10` (Space Eyes de José), `feat/comprobante-cobranza`
> (migración `20261019_cobranza_abono_comprobante.sql`, forma aprobada por el dueño el 19/10),
> `feat/clientes-campanas-pipeline`, `feat/campos-obligatorios` y `feat/secciones-colapsables`. Las notas de
> la `v0.11.10`, que nunca se publicó, pasan a la `v0.12.0`. **Lo empuja, etiqueta, publica y promueve una
> persona**, y en g500 después de aprobarla se corre `update-eyes.sh` (guía 25). Las zonas de las cinco ramas
> se liberan cuando aterrice en `main`.

> [!important] 2026-10-19 · **`v0.11.10` en integración: la rama de Space Eyes de José** · ROJO R1 (permisos del encuadre)
> `integra/v0-11-10` = `main` (`7816e8e2`) + `fix/space-eyes-fotos-rapidas` (`2d9f9c7e`), sin conflictos
> y sin migraciones de SPACE OS. Encima: notas de versión, bitácora, la nota de
> [[02-Backend/integraciones-externas]], el comentario de OPERACIONES corregido y la nota de despliegue
> movida a `docs/evidencias/25-despliegue-space-eyes-g500-20261019.txt`. Zonas: Z3 (José, en su rama)
> y Z12 en REVISION por esta integración. **El despliegue en g500 son DOS pasos y los corre una
> persona**: la `v0.11.10` por el camino de siempre y después `update-eyes.sh` en el droplet.

> [!important] 2026-10-19 · **COB-COMP · Z7 + Z9 + Z12 en REVISION** · ROJO (R3 migración, R4 dinero)
> Rama `feat/comprobante-cobranza`, salida de `main` (`7816e8e2`). Pedido del dueño: al registrar un
> pago de cliente en Cobranza se puede adjuntar el comprobante, y subirlo después a un pago ya
> registrado. Migración `20261019_cobranza_abono_comprobante.sql` (una columna en `cobranza_abonos`)
> con **la forma aprobada por el dueño el 19/10**. Sin fusionar. Detalle en [[02-Backend/finanzas-y-cobranza]].

> [!important] 2026-10-20 · **OBLIG-01 y PLEG-01 · campos obligatorios y secciones plegables en todos los módulos** · Z10 + Z12 en REVISION · VERDE (solo interfaz)
> Rama `feat/campos-obligatorios`, salida de `main` (`7816e8e2`). `Campo` y `useObligatorios`
> compartidos y ~60 formularios en ~45 archivos de casi todos los módulos; encima, rama `feat/secciones-colapsables`: cada sección de cada página se pliega y se recuerda (Space Eyes fuera hasta que
> aterrice `v0.11.10`). Sin servidor, sin migración, sin sesión. Choca en archivos con
> `feat/clientes-campanas-pipeline` (`clientes/page.tsx`) y `feat/comprobante-cobranza`
> (`finanzas/page.tsx`): se resuelve al fusionar la segunda. Regla en [[06-Operacion/convenciones]].

> [!success] 2026-10-14 · **`v0.11.9` en `estable`** (run `38576580857`, digest `3f5d15ea…`; vuelta atrás `2207b6cd…`) tras llenarse el registro (`denied: quota exceeded`, run `38516330947`)
> `v0.11.8` (cliente al generar campaña) salió en verde el 13/10; `v0.11.9` (rótulos «Comercial
> negociación» y «Códigos de negociación») falló al empujar la imagen. El dueño limpió el registro y el
> relanzamiento salió en verde y el dueño la promovió a `estable` a las 13:59 UTC. **Z12 · Docs reclamada y liberada** el mismo
> día: la bóveda al día tras v0.11.4 → v0.11.9. Detalle en [[07-Agentes/diario/2026-10-14]].

> [!success] 2026-10-12 · **`v0.11.4` INSTALADA EN g500** (05:45 UTC, aprobada por el dueño, probada en el navegador)
> g500 no se pudo subir a 2 GB (sin capacidad en su región): sigue con 1 GB + swap, ~285 MB libres. Space
> Eye arriba con `0.16.18-local` fijada en `EYES_IMAGEN`. DEMO y el `update.sh` del PADRE siguen atrasados.
> Detalle en [[07-Agentes/diario/2026-10-11]].

> [!important] 2026-10-11 · **`v0.11.4` en integración: dos ramas de Space Eyes de José, para el 14**
> `integra/v0-11-4` = `main` + `fix/space-eyes-fotos-rapidas` + `fix/space-eyes-solicitudes-en-padre`,
> **sin** `conectar-g500/` (diseño anterior). `feat/space-eyes-en-hijo-existente` espera a después
> de la demo (ÁMBAR: la tarjeta de alta no copia `space-eyes.conf`; toca nginx, R6). Pendientes de
> José: parpadeo al «Tomar foto», subir la imagen `0.16.18-local` de g500 al repo, cookies en
> `space-eyes.conf`. g500 a 2 GB, decidido por el dueño. Zonas: Z3 la tiene José en su rama; el
> resto LIBRES. Detalle en [[07-Agentes/diario/2026-10-11]].

> [!warning] 2026-10-09 · **`v0.11.3` en `estable` (`03aadf22`); g500 sigue en `v0.11.1`**
> El 08/10 salieron cuatro versiones (`v0.11.0` Space Eyes … `v0.11.3` coma de
> miles), todas sin migraciones y empujadas por el dueño. **g500 no ofrecía la
> actualización** porque su `update.sh` llegó en CRLF por `scp` desde Windows y
> no arranca (`bash\r`, código 127) desde el 08/10 a las 18:30 UTC. El arreglo
> (`sed`) ya se le dio al dueño; **falta la huella `8672d6b7…` pegada**.
> Después: probar la captura con coma en DEMO, aprobar en g500 y vigilar una
> hora, y solo entonces Space Eyes en g500 (guía 23). Zonas: todas LIBRES.
> Detalle en [[07-Agentes/diario/2026-10-09]] y [[07-Agentes/diario/2026-10-08]].

> [!success] 2026-10-07 · **CINCO DE LAS SEIS RAMAS ESTÁN EN `main`** (`f67d1611`, empujado por el dueño)
> Aprobadas por el dueño el 07/10, con las dos migraciones (`20261008_cobranza_abonos` y
> `20261009_propuestas_fechas_estatus`) vistas antes: `feat/invitacion-usuarios`, `feat/finanzas-periodos`,
> `feat/propuestas-tablero`, `feat/disponibilidad-slots-libres` y `feat/descuento-comercial-cero`.
> Verificado en el árbol integrado antes de empujar: typecheck limpio · unitarias 3485/3485 · build ·
> e2e 916 de 917 (1 omitida); la única roja, `grants-rol-app` «si NO existe ninguno de los dos», necesita
> Docker y esta máquina no lo tiene: la corre el CI.
>
> **Fuera, y a propósito:** `fix/space-eyes-revision`, `feat/space-eyes-con-mejoras` (José) y
> `fix/space-eyes-licencias`. Space Eyes **no va a `main` ni se despliega hasta probarlo con una
> Raspberry y un teléfono REALES** (regla del dueño, 07/10). Detalle de las seis en [[2026-10-06]].

> [!success] 2026-10-06 · **DISP-SLOTS · Z5 Comercial (solo Disponibilidad) — RECLAMADO Y LIBERADO** · VERDE (sin migración, sin sesión, sin dinero)
> Rama `feat/disponibilidad-slots-libres`, salida de `main` (`16816572`). Toca
> `disponibilidad()` en `lib/data/derive.ts` (dos campos nuevos:
> `spotsLibres` en la celda y `conHueco` en la fila), la página
> `/disponibilidad`, su prueba nueva, [[03-Frontend/modulos-internos]] y la
> bitácora (alto contacto). Corrige de paso el filtro «Solo con hueco libre»,
> que escondía las digitales a medio vender. **En `main` desde el 07/10**
> (`f67d1611`).

> [!success] 2026-10-06 · **SEMILLA-CATALOGO · Z12 y la semilla de demo — RECLAMADO Y LIBERADO** · VERDE (solo datos de demo)
> Rama `feat/semilla-catalogo-demo`, salida de `main` (`a0bdd4c7`). **Sin
> migración, sin tocar código de la aplicación**: `scripts/semilla-catalogo-demo.mjs`
> y su prueba, `infra/scripts/sembrar-catalogo-demo.sh` (lo corre una persona en
> el PADRE), [[04-Datos/semilla-de-demostracion]] y la bitácora (alto contacto).
> **NO se tocó** `db/schema.sql`, `aislamiento.e2e.test.ts` ni `servidor-e2e.ts`.
> Unitarias de las dos semillas en verde (53); sembrada dos veces en local
> (805 filas y luego 0) y comprobada con la app compilada.
>
> **Reabierto y vuelto a liberar el 06/10 por la noche**: la primera siembra en
> DEMO dejó 65 filas en una organización equivocada (ver
> [[04-Datos/semilla-de-demostracion]]). Organización obligatoria, comprobación
> de la base antes de escribir, y `docs/datos/20261006_retirar_org_demo_rentabilidad.sql`
> para limpiarlo. 57 unitarias de las semillas en verde.

> [!important] 2026-10-06 · **EYES-REV · Z3 — revisión de Space Eyes CON correcciones, pedida por el dueño** · ROJO (R1 por la bitácora de órdenes)
> Rama **`fix/space-eyes-revision`**, salida de `feat/space-eyes-con-mejoras`
> en `8afa2ed8` (cabeza de José del 06/10). **No se commiteó en su rama**
> (regla 2 de AGENTES): esta va encima, para que él la integre o la discuta.
> Z3 sigue reclamada por `agente-space-eyes`; esto es trabajo pedido por el
> dueño sobre esa misma zona, no un reclamo nuevo.
>
> Lo que cambia, con detalle en [[02-Backend/integraciones-externas]]: lista de
> órdenes a un equipo y bitácora de reinicios · instaladores por esta
> aplicación con su SHA-256 · área `space-eyes` en `lib/modulos.ts` · `//` en
> la ruta de fotos · comentario falso de `pedirCaptura` · ADR **0041 → 0045**.
> Toca `components/demo/shell/nav.ts` (alto contacto) **solo en un comentario**.
>
> **Verificado:** typecheck limpio · **3447 unitarias**. Las e2e de Space Eye
> siguen sin poder correrse aquí: necesitan un Space Eye y su llave.

> [!success] 2026-10-06 · **INTEGRA-RIESGOS-Y-CALC · Z1, Z2, Z5 y Z12 — LIBERADO, FUSIONADO EN `main`** · ROJO (R1 sesión · R2 tenant · R4 dinero)
> Rama **`integra/riesgos-y-calculadora-14-oct`**. Une las dos de abajo
> —`integra/riesgos-presentacion-14-oct` (`7393d633`) y
> `feat/calculadora-como-html` (`afb3e7df`)— en el merge `9e313c62`. **Sustituye
> a los dos reclamos de abajo**, que quedan liberados con este. **Fusionada en
> `main` en local el 06/10 con aprobación del dueño**; empujar `main` lo hace
> una persona.
>
> Los cuatro conflictos fueron de documentación (bitácora, tablero, fechas de
> frontmatter y las cifras de `CLAUDE.md`, re-medidas con
> `node scripts/recuentos.mjs`: 1446 enlaces sobre 101 notas). Ninguno de código.
>
> **Verificación** (medida en este árbol): `npm run typecheck` limpio ·
> **3398 unitarias en 244 archivos** · `npm run build` · **e2e 884 de 886** (más
> 1 omitida, 64 archivos) contra un **PostgreSQL 16.10 portátil** en el 5433,
> sin Docker. **`calculadora-spots.e2e.test.ts` pasa**: queda cerrado el
> pendiente de CALC-02. La única que falla es la de siempre,
> `grants-rol-app.e2e.test.ts` («si NO existe ninguno de los dos, ABORTA»),
> que necesita `docker run`.
>

> [!warning] La base e2e tiene que tener un locale que sepa de acentos
> Con `initdb --locale=C`, `upper('Pérez')` deja la `é` en minúscula y
> `arrendador-duplicado.e2e.test.ts` falla **en falso**. Crear `spaces_e2e` con
> `template template0 locale_provider icu icu_locale 'en-US' locale 'C'`, que
> equivale al `en_US.utf8` de la imagen de Docker.

> [!success] 2026-10-06 · **CALC-02 · la calculadora cuenta como la HTML — RECLAMADO Y LIBERADO**
> Rama `feat/calculadora-como-html`, salida de `main` (`09c65ca2`). **ROJO por
> dinero (R4)**: cambia la cantidad y el precio de las líneas con calculadora.
> **Aprobado por el dueño el 06/10** (ADR 0043). Sin migración. **Sin fusionar ni
> empujar.**
>
> **Zonas tomadas y liberadas:** **Z5 · Comercial** (`lib/calculadora-spots.ts`,
> `propuestas-controller.ts`, `propuestas/page.tsx` y sus pruebas), **Z12 ·
> Docs**, y el de alto contacto `docs/Registro_Cambios.md`. **NO se tocó**
> `db/schema.sql`, `aislamiento.e2e.test.ts` ni `servidor-e2e.ts`.
>
> **Ya se corrió, en la rama integrada (ver arriba): pasa.** Lo que sigue es
> el estado al cerrar la rama:
>
> **La e2e de la calculadora NO se corrió**: esta máquina no tiene Docker
> funcionando (falta WSL). Hay que correr `cd apps/web && npm run build && npx
> vitest run --config vitest.e2e.config.ts lib/test/calculadora-spots.e2e.test.ts`
> (o la suite e2e completa) antes de fusionar. Detalle en
> [[02-Backend/calculadora-de-spots]].

> [!success] 2026-10-05 · **INTEGRA-RIESGOS · Z1, Z2, Z5 y Z12 — LIBERADO (fusionado en `main` el 06/10 vía INTEGRA-RIESGOS-Y-CALC)** · ROJO (R1 sesión · R2 tenant · R4 dinero)
> Rama **`integra/riesgos-presentacion-14-oct`**, salida de `main` en
> `09c65ca2`. **Un solo reclamo** para lo que antes figuraba aquí como tres
> (TOPE-PAQ en Z5, la cookie en Z1 y `agente-rls-comentarios` en Z2): las tres
> ramas de trabajo se integraron en esta. **Sin fusionar ni empujar**: espera
> aprobación humana, porque es ROJO por tres lados.
>
> **Los cuatro cambios** (un commit cada uno):
> 1. **Tope al quitar un paquete** (`b2d30d50`, R4) — `quitarPaquete` en
>    `lib/server/paquetes-repo.ts` devolvía el volumen sin revisar el tope de
>    descuento, y la aprobación no lo revisa. Prueba en
>    `paquetes-aplicar.test.ts`. Ver [[02-Backend/paquete-cerrado]] §4.
> 2. **Cookie `spaces_tenant_activo` con `Secure` decidido por
>    `cookieSecure()`** (`d9704c8b`, R1/R2) — `app/api/tenant-activo/route.ts`
>    y la nueva `lib/server/tenant-activo-cookie.test.ts`. Ver
>    [[02-Backend/autenticacion-y-sesion]].
> 3. **Comentarios de RLS corregidos y la excepción de `tickets`**
>    (`046d576a`, R2, **sin cambio de comportamiento**) — `tenant.ts`,
>    `auth.ts` y la cabecera de `db.ts` daban `usuarios` por exenta; la nota
>    documenta la excepción fail-open de `tickets` (ADR 0038). Ver
>    [[02-Backend/multi-tenancy-y-rls]].
> 4. **Prueba del lector PDF** (`1a6cd7e2`) — la carga en frío de pdfjs sale de
>    la primera prueba de `lib/server/recibos-cfe/lector-pdf.test.ts`.
>
> Y **la puesta al día de la bóveda** contra el código del 05/10 (Z12), en el
> mismo árbol.
>
> **Verificación** (medida en este árbol): `npm run typecheck` limpio ·
> **3351 unitarias en 242 archivos** · `npm run build` · **e2e 874 de 875**
> (más 1 omitida, 64 archivos) contra un **PostgreSQL 16 portátil**, sin
> Docker. La que falla, `grants-rol-app.e2e.test.ts` («si NO existe ninguno de
> los dos, ABORTA»), necesita un `docker run` con un clúster sin los roles; su
> comportamiento **se comprobó a mano** en un clúster sin roles. **No** se tocó
> `db/schema.sql`, `aislamiento.e2e.test.ts` ni `servidor-e2e.ts`, y no hay
> migración.
>
> **Archivos de alto contacto tomados:** `lib/server/auth.ts` y
> `lib/server/db.ts` (solo comentarios), `docs/Registro_Cambios.md` y este
> tablero.
>

> [!warning] Un reclamo que desde `main` NO se ve
> La rama **`origin/feat/space-eyes-con-mejoras`** (último commit `c1a3ea6d`,
> 01/10; **13 commits sin fusionar**) reclama en **su propia copia** de este
> tablero **Z3 · Inventario**, **Z10 · UI base** (solo el grupo `ojos` de
> `components/demo/shell/nav.ts`) y **Z12 · Docs**, las tres en REVISION por
> `agent-space-eyes`. Como no está en `main`, la tabla de abajo no lo
> refleja. Quien vaya a tocar esas zonas —o `nav.ts`— que lo mire antes con
> `git show origin/feat/space-eyes-con-mejoras:vault/07-Agentes/tablero.md`.

> [!warning] 2026-10-01 · **ADR 0045 (antes 0041, renumerado el 06/10: chocaba con el de Google Maps) · Space Eye dentro de cada instancia — ROJO (R2/R7), escrito y ensayado, ESPERA AL DUEÑO**
> Misma rama. Decidido por Carlos el 01/10 («debe ser el mismo y debe estar dentro»).
> **Zonas rojas tocadas, detrás de una bandera nueva `--con-eyes`** (sin ella el
> alta hace lo de siempre): `instalar-hijo.sh` y `provision-instancia.sh` (R2/R7:
> escriben `eyes.env` y `SPACE_EYE_*` en `app.env`, ufw, certificado con
> `eyes.<dominio>`, cron), y la tarjeta `docs/evidencias/alta-droplet-propio.txt`.
> Nuevos y verdes: `infra/eyes/`, `update-eyes.sh`, `eyes-alta.sh`, el bloque
> `eyes.__DOMINIO__` de `instancia.conf.tpl`. **NO se tocó** `update.sh`,
> `setup-droplet.sh`, `base-instancia.sh` ni `entorno-instancia.sh`. Ensayo y
> arneses en el ADR. **Falta y no se hizo:** el registro DNS `eyes.<dominio>` en
> `flota-altas` (ADR 0029) y el plan del registry (99 MiB por versión).

> [!important] 2026-10-01 · **Space Eyes con las mejoras de octubre — EN REVISION (sin fusionar ni empujar)**
> Rama `feat/space-eyes-con-mejoras`, salida de `main` (`e3524eb0`). **AMARILLO**: ni
> sesión, ni tenant, ni migración, ni dinero — el módulo lee de Space Eye con una
> llave de servicio y reutiliza `inventario.ver` / `inventario.crear`.
>
> **Zonas tomadas:** **Z3 · Inventario** (`lib/server/space-eye.ts` y los NUEVOS
> `app/api/space-eyes/**`, `lib/data/space-eyes-api.ts`, `components/demo/space-eyes/`,
> `/space-eyes`), **Z10 · UI base** solo por el grupo del menú, el de alto contacto
> `components/demo/shell/nav.ts`, **Z11** solo `lib/atajos-404.ts`, y **Z12 · Docs**.
> **NO se toca** `next.config.mjs`, `middleware.ts`, `auth.ts`, `db.ts` ni
> `SpaceEyeVision.tsx` (la cámara de la ficha comercial sigue igual).
>
> **Hecho:** el módulo en el menú (lista, ficha, captura, historial, alta) sobre
> `main` de hoy, con llave de servicio, y en la ficha **Pantalla y fallas** y
> **Creativos detectados**. Medido en esta rama: typecheck limpio, **3180
> unitarias** en verde, y las **20 e2e** de `space-eyes.e2e.test.ts` contra un Space
> Eye local con llave real (3 nuevas: fotos por el proxy, equipo ajeno, sin sesión).
> Visto en un navegador. **Falta:** el PR, y que cada instalación tenga
> `SPACE_EYE_BASE_URL` (Space Eye V2, `http://159.203.188.58:4200`) y su llave.

> [!success] 2026-09-30 · **COD-03 · el cupón con aprobación — RECLAMADO Y LIBERADO**
> Rama `feat/cupon-con-aprobacion`, salida de `main` (`749510ba`). **ROJO por
> tres lados** —migración (R3), dinero (R4) y lecturas por tenant (R2)—,
> **aprobado por el dueño el 30/09, incluida la forma de la base**. **Sin
> fusionar ni empujar**: lo integra la sesión principal.
>
> **Zonas tomadas y liberadas:** **Z5 · Comercial** (`propuestas-repo.ts`,
> `codigos-repo.ts`, `codigos-controller.ts`, las rutas `propuestas/[id]`,
> `propuestas/[id]/codigo` y la NUEVA `propuestas/[id]/codigo/decision`, el
> detalle y la lista de propuestas, y los NUEVOS `BloqueCodigoPropuesta.tsx`,
> `lib/codigo-aprobacion.ts` y `lib/data/codigo-aprobacion-api.ts`), **Z9 ·
> Datos** (`20261003_codigo_aprobacion.sql`), **Z12 · Docs**, y el de alto
> contacto `docs/Registro_Cambios.md`. **NO se tocó** `lib/data/codigos-api.ts`
> (lo arregla `fix/api-prefijo`), `db/schema.sql`, `aislamiento.e2e.test.ts` ni
> `servidor-e2e.ts`. Detalle en [[02-Backend/codigo-promocional]] §8.

> [!important] 2026-10-02 · **`v0.9.2` publicada en `beta`; PADRE, DEMO y promoción pendientes**
> Entraron el panel de flota en `spaceos.space-os.io` y los meses de calendario.
> El registro se llenó y se limpió; el PADRE dejó las propuestas en blanco y un
> reinicio lo arregló. Zonas: todas LIBRES. Tarjeta de publicación en
> `Downloads/PUBLICAR-v0.9.2-20261002.txt`. Detalle en [[07-Agentes/diario/2026-10-02]].

> [!note] 2026-10-01 · **Pendientes de decisión, sin código**
> - **Google Maps** (OPEX y alta de pantallas): ADR 0041 en Propuesta; falta el
>   alcance y quién paga. Ver [[00-Indice/preguntas-abiertas]] P22.
> - **Certificado de `prueba.space-os.io`**: caduca el 29/11 y no renovará
>   mientras `space-os.io` apunte a 67.207.88.243. Ver
>   [[01-Arquitectura/entorno-y-despliegue]].

> [!success] 2026-10-01 · **v0.9.0 en `estable`; PADRE y DEMO actualizados. g500 sigue pendiente**
> El dueño empujó `main`, etiquetó y promovió `v0.9.0`, y corrió PADRE y DEMO con
> los comandos de la sesión. Dos minas en el PADRE (migrar con `spaces_app` y
> tipos `enum` de `postgres`) y un defecto en DEMO (pantallas digitales del CSV
> que se reservaban fijas), arreglado con `20261004_pantallas_digitales_importadas.sql`
> y **comprobado por el dueño en DEMO**. Zonas: todas LIBRES. Siguiente: etiquetar
> `v0.9.1` y mover g500 a PostgreSQL 16. Detalle en [[07-Agentes/diario/2026-10-01]].

> [!important] 2026-09-30 · **Seis funciones en `main` (`8063181c`) — SIN EMPUJAR**
> Captación (CAP-01), login 503 con la base caída, almacén por tipo (ALM-01),
> checklist de la OT con autoguardado, Campañas compacta + menú plegable, y la
> franja programada (PROG-01). Tres migraciones, las tres aprobadas por el dueño
> y compatibles con PostgreSQL 14. **Todas las zonas quedan LIBERADAS.**
>
> Medido sobre `main` antes del último avance: typecheck limpio, **2940
> unitarias**, **e2e completa 801 en 59 archivos**. `main` va **103 commits por
> delante de `emiliano`**: empujar, etiquetar y promover lo hace una persona con
> `docs/evidencias/21-publicar-y-mover-g500-20260930.md`, que incluye también
> mover g500 a PostgreSQL 16. Detalle en [[07-Agentes/diario/2026-09-30]].
>
> **Nadie ha recorrido las pantallas nuevas en un navegador.** La primera vez
> será DEMO (paso A4 de la guía).

> [!success] 2026-09-30 · **El menú lateral del detalle de campaña se pliega — RECLAMADO Y LIBERADO**
> Rama `feat/campanas-menu-plegable`, salida de `main` (`17dfef67`). VERDE: ni
> sesión, ni tenant, ni migración, ni dinero; es una preferencia de pantalla en
> `localStorage`.
>
> **Zonas tomadas y liberadas:** **Z5 · Comercial**, solo
> `components/demo/campanas/CampanasNav.tsx` y el archivo NUEVO
> `lib/campanas-menu.ts`, y **Z12 · Docs**. **NO se tocó**
> `app/(app)/(shell)/campanas/page.tsx` ni `lib/campanas-vista.ts`, que son de la
> rama paralela `feat/campanas-pipeline-compacto`. Detalle en
> [[03-Frontend/modulos-internos]].

> [!success] 2026-09-29 · **CAP-01 · la bitácora de captación — RECLAMADO Y LIBERADO**
> Rama `feat/captacion`, salida de `main` (`d212d6a4`). Diseño aprobado por el
> dueño ese día («si aprobado, fotos y documentos después»). **ROJO por dos
> lados**: migración nueva (R3) y lectura por tenant con filtro por vendedor (R2).
>
> **Zonas tomadas y liberadas:** **Z5 · Comercial** (solo archivos NUEVOS de
> captación: no se tocó ningún archivo de propuestas ni campañas), **Z9 · Datos**
> (`20260930_captacion.sql`), **Z12 · Docs**, y dos de alto contacto:
> `lib/modulos.ts` y `components/demo/shell/nav.ts`, una entrada cada uno. **NO se
> tocó** `db/schema.sql`, `aislamiento.e2e.test.ts` ni `servidor-e2e.ts`.
>
> **Medido en este árbol:** `npx tsc --noEmit` limpio, **2791 unitarias en 205
> archivos**, y la **suite e2e COMPLETA: 740 en 55 archivos** (1 omitida), en una
> base propia (`spaces_capt_e2e`, puerto 3431). La primera corrida completa dio
> **2 rojos que las 33 propias no veían**: los recuentos literales de
> `esquema-sin-owner` (55 → 57 tablas) y `alta-instancia` (92 → 106 permisos).
> Detalle y mutantes en [[02-Backend/captacion]].

> [!success] 2026-09-28 · **VEND-01 · el vendedor en la propuesta — RECLAMADO Y LIBERADO**
> Rama `feat/vendedor-en-propuesta`, salida de `main` (`a9ec0cc`). Aprobado por
> Jochelo ese mismo dia, y **es ROJO por tres lados a la vez**: lleva migracion
> (R3), toca dinero por la atribucion de descuentos (R4) y lee `usuarios` por
> tenant (R2).
>
> **Zonas tomadas y liberadas:** **Z5 · Comercial** (solo el INSERT de
> `propuestas-repo.ts`), **Z9 · Datos** (`20260928_vendedor_en_propuesta.sql`),
> **Z12 · Docs** (bóveda, bitacora, `CLAUDE.md`, MOC) y el modulo de reportes
> (`lib/data/reportes.ts`, `reportes-repo.ts`, `reportes-controller.ts`,
> `components/demo/reportes/`). **NO se toco** `db/schema.sql`,
> `aislamiento.e2e.test.ts` ni `servidor-e2e.ts`, ni ninguna migracion anterior.
>
> **Medido en este arbol, no copiado:** `npx tsc --noEmit` limpio y **2120
> pruebas en 159 archivos** (`main` daba 2081 en 156). El runner de migraciones
> corrido **dos veces** sobre una base creada para eso: la 1.ª aplica 89 y sale
> 0, la 2.ª dice `0 aplicadas` y sale 0. E2E en una base propia
> (`spaces_vend_e2e`, puerto 3421) para no pisar a nadie en el 5433, y borrada al
> terminar. **20 mutantes aplicados uno a uno: los 20 mueren** — dos sobrevivian
> en la primera vuelta y la causa era una sola, anotada en
> [[02-Backend/vendedor-en-propuesta]].
>

> [!danger] Y de paso: `main` tenia MARCADORES DE CONFLICTO commitados en `CLAUDE.md`
> El merge `a9ec0cc` dejo un `<<<<<<< HEAD` / `=======` / `>>>>>>>` dentro del
> bloque de recuentos de la bóveda, con dos cifras incompatibles a la vez.
> `git status` salia limpio y ninguna prueba mira ese archivo. Resuelto aqui
> **midiendo** con `node scripts/recuentos.mjs`: ninguno de los dos lados era
> correcto.

> [!important] 2026-09-28 · **Dos decisiones del dueno, para que no se vuelvan a preguntar**
>
> **1 · El precio del contrato firmado manda.** Si se edita la tarifa del
> catalogo y ya hay un contrato firmado, se respeta el del contrato **para ese
> cliente**. El producto YA lo cumple —el precio viaja congelado de
> `propuesta_items.precio` a `reservas.precio` y a `facturas.monto`, y ninguna
> consulta del servidor relee `tarifa_publicada` despues—, y queda medido en
> **B39** de `docs/Supervision/ABIERTOS.md`.
>
> Consecuencia: **editar una tarifa de catalogo no es R4**. Pero la lista de
> archivos de R4 en `zonas-de-riesgo.md:155` **no se recorta**: `contratos/**`
> hace mas cosas que editar un precio.
>
> **2 · En un lote, se reintenta SOLO lo pendiente**, no el lote entero. Es lo
> que ya estaba implementado (`lib/cambios-lote.ts`). Hoy los dos caminos darian
> el mismo resultado porque los valores que viajan son absolutos; la diferencia
> es que el registro de acciones no dice que una pantalla se edito dos veces
> cuando se edito una, y que la regla aguanta el dia que el ajuste porcentual se
> calcule en el servidor.


> [!note] 2026-09-25 · las dos de abajo ATERRIZARON el mismo dia
> Se escribieron cada una en su rama y diciendo «sin fusionar», que era cierto
> al escribirlas y dejo de serlo al aterrizar. Corregido aqui en vez de dejar
> dos recuadros afirmando algo falso — es el vicio que `CLAUDE.md` persigue.
>
> Medido sobre el arbol fusionado, no copiado de ninguna de las dos ramas:
> `npx tsc --noEmit` limpio y **1864 pruebas en 145 archivos** en verde.
>
> Y la cuenta cuadra sin residuo, que es lo que prueba que estan las dos:
> 1838/142 en `main` + 7/1 de las etiquetas OCI + 19/2 del R1 = **1864/145**.
> Cada rama por separado medio 1845 y 1857 — ninguna de esas dos cifras vale
> aqui, porque ninguna vio el trabajo de la otra.

> [!success] 2026-09-25 · **Z1 · Auth RECLAMADA Y LIBERADA — el R1 del 4.1, cerrado**
> Rama `fix/contrasena-contrato-sin-campo`, **aterrizada** en `main`. El recuadro de más
> abajo dice «lo R1 sigue abierto y no se tocó»: **eso caducó hoy**, con la
> aprobación explícita de Jochelo («si arregla el R1»).
>
> El cuadro «Con cuál de tus razones sociales se paga» ya pide la contraseña
> **dentro del propio cuadro**, como los dos borrados de catálogo. La causa era
> más simple de lo que parecía y conviene dejarla escrita: **no era CSS ni una
> condición que no se cumpliera — el campo no existía.** `password` no aparecía
> ni una vez en las 1012 líneas de `ContratoSheet.tsx`; el `catch` pintaba el 403
> del servidor como error rojo y ahí acababa el camino.
>
> **Se reclamó Z1 y solo dos archivos de Z4** (`ContratoSheet.tsx` y
> `lib/data/cambios-api.ts`, este último para reexportar `esErrorDeDesbloqueo` y
> no dejar dos copias). Piezas nuevas: `lib/cambios-candado.ts` y
> `components/demo/ui/CampoContrasena.tsx`, las dos con pruebas.
>
> Medido en este árbol, no copiado: `npx tsc --noEmit` limpio y **1857 pruebas en
> 144 archivos** (+19, +2 frente a las 1838/142 de `main`). Las 19 nuevas se
> comprobaron por mutación: quitar el guard de la contraseña vacía, tragarse el
> fallo del desbloqueo y quitar el campo del modal tumban una prueba cada uno.
>
> **Lo que NO cubre, dicho aquí para que nadie lo dé por hecho:** el arnés no
> tiene DOM, así que nadie prueba que al pulsar «Guardar» el campo aparezca en el
> navegador. ~~Y **quedan dos diálogos del mismo archivo con el mismo defecto** —
> `CompletarContratoModal` y `PagoModal`—: fuera de la aprobación, sin tocar.~~
> **Cerrados la misma tarde** — recuadro de abajo.

> [!success] 2026-09-25, tarde · **Z1 · Auth + Z4 RECLAMADAS — los DOS cuadros que faltaban**
> Rama `fix/candado-completar-y-pago`, **sin fusionar**. Cierra lo que el recuadro
> de arriba dejaba abierto: `CompletarContratoModal` y `PagoModal`, los dos en
> `components/demo/arrendadores/ContratoSheet.tsx`.
>
> **APROBACIÓN HUMANA, y hace falta decir por qué:** Jochelo la dio explícitamente
> el 2026-09-25 — «si arregla los dos diálogos que faltan». **`PagoModal` es zona
> ROJA R4**: registrar un pago de renta es dinero, y la regla de oro de
> `CLAUDE.md` pide aprobación para eso. Consta también en el cuerpo del commit.
>
> **Ni una línea de servidor.** El arreglo es de pantalla: los endpoints ya
> exigían lo que tenían que exigir. No se tocó `lib/cambios-candado.ts` ni
> `ui/CampoContrasena.tsx` —dan servicio al cuadro de la mañana y tocarlos sería
> tocar lo que funciona—: se usan tal cual.
>
> **El hallazgo del día, y es el que más duele:** `PagoModal` mandaba el 403 a
> `onError()`, o sea **a un toast que se desvanece**. Un toast no puede ser el
> sitio donde se pide una contraseña. `onError` se retiró del componente y el
> mensaje vive dentro del modal.
>
> Medido en este árbol, no copiado: `npx tsc --noEmit` limpio y **1878 pruebas en
> 145 archivos** (+14 frente a las 1864/145 de `main` — mismo número de archivos
> porque las 14 entran en `candado-contrato.test.ts`, que ya existía).
> Comprobadas por **cinco mutantes**, uno por afirmación: borrar el campo de
> «Completar», habilitar el botón de «Registrar pago» con la clave en blanco,
> colar un `await registrarPagoRentaApi` fuera del candado, devolver el error al
> toast, y —el importante— tragarse la contraseña vacía en
> `confirmarConCandado`. Los cinco tumban una prueba cada uno; todos deshechos.
>
> **Lo que NO cubre:** lo mismo que el de la mañana —no hay DOM, nadie prueba que
> el campo aparezca en el navegador— más lo que salió del barrido de esta tarde,
> que es la parte que hay que leer: **quedan 12 puntos de llamada en 6 archivos**
> que consumen rutas con candado y **no saben pedir la contraseña**. Tres tocan
> dinero (`PagosRentaCard.tsx:156`, `finanzas/page.tsx:430` y `:631`) y uno
> —el botón «Renovar», `ContratoSheet.tsx:114-117`— **no tiene ni `try/catch`**,
> así que el 403 no se ve por ningún lado. Están en el informe de la rama, con
> ruta y línea, y **no se tocaron**: la aprobación era para dos cuadros, no para
> reformar el candado. → **Cuatro de esos doce, cerrados** en el recuadro de abajo.

> [!success] 2026-09-25, tarde · **Z1 · Auth + Z4 + Z5 RECLAMADAS — B38, los TRES de dinero y «Renovar»**
> Rama `fix/candado-dinero-y-renovar`, salida de `main` (`c1520b8`) y **sin
> fusionar**. Cierra cuatro de los doce puntos que dejó el barrido de arriba.
>
> **APROBACIÓN HUMANA, y hace falta decir por qué:** Jochelo la dio explícitamente
> el 2026-09-25 — «si arregla el 1 y el 2», por los puntos 1 y 2 de B38 en
> `docs/Supervision/ABIERTOS.md`. **Tres de los cuatro son zona ROJA R4**: sellar
> el pago de una renta, emitir una factura y registrar un cobro son dinero.
> Consta también en el cuerpo del commit.
>
> | Pantalla | Ruta protegida |
> |---|---|
> | `arrendadores/PagosRentaCard.tsx` | `POST /api/pagos-renta/:id/pagar` |
> | `finanzas/page.tsx` · `GenerarFacturaDialog` | `POST /api/campanas/:id/facturar` |
> | `finanzas/page.tsx` · `PagoModal` | `POST /api/cobranzas/:id/pagar` |
> | `arrendadores/ContratoSheet.tsx` · «Renovar» | `POST /api/contratos/:id/renovar` |
>
> **Ni una línea de servidor.** Los endpoints ya exigían lo que tenían que
> exigir. Tampoco se tocaron `lib/cambios-candado.ts` ni `ui/CampoContrasena.tsx`
> —dan servicio a los tres cuadros de la mañana—: se **usan**. Sus pruebas siguen
> en verde sin abrirlas.
>
> **La decisión que costó, y la que hay que leer:** dos de los cuatro son
> **botones de un clic**, sin cuadro donde meter el campo. La regla adoptada es
> una sola: *la contraseña se pide dentro del cuadro donde se confirma la acción;
> si no hay cuadro, el 403 abre uno atado a esa acción exacta.* La pieza es
> `components/demo/ui/candado.tsx` (`useCandado` + `PasoContrasena` +
> `DialogoCandado`). El porqué de no mandar a la Topbar está en
> [[03-Frontend/modulos-internos]].
>
> **«Renovar» tenía DOS defectos y se cerraron los dos:** no pedía la clave, y
> **cualquier** fallo de esa ruta era invisible por no tener `try/catch`.
>
> Medido en este árbol, no copiado: `npx tsc --noEmit` limpio y **1913 pruebas en
> 146 archivos** (main: 1878/145). Las **35 nuevas** muerden — **ocho mutantes**,
> todos muertos y deshechos, uno de ellos **sobrevivió** a la primera versión de
> una afirmación y obligó a estrecharla. Las **e2e en verde**: 45 archivos, 496
> pruebas y 1 omitida, 355 s, con el build hecho ANTES y sin retocar código
> después.
>
> **OJO con el Postgres del 5433:** `docker compose up -d` desde este worktree
> **recreó el contenedor** `spaces_db` (los bind-mounts apuntan a otra ruta). El
> volumen `db_spaces_pgdata` NO se borró y los datos están intactos —comprobado:
> `spaces` sigue con sus 2 tenants y las once bases siguen ahí—, pero el
> contenedor ahora monta los `.sql` de ESTE árbol.
>
> **QUEDAN OCHO de los doce, y fuera de esta aprobación:** cinco en
> `inventario/InventarioTabla.tsx` (cuatro **se tragan** el mensaje), uno en
> `inventario/ContratoWizard.tsx` y dos en `comercial/SiteFicha.tsx`.
> → **Cerrados esa misma noche**, en el recuadro de abajo.
>
> **Lo que NO cubre:** no hay DOM, así que nadie prueba que el cuadro aparezca en
> el navegador al pulsar el botón.

> [!success] 2026-09-25, noche · **Z4 + Z5 RECLAMADAS — B38 CERRADA ENTERA (los ocho que quedaban)**
> Rama `fix/candado-inventario-y-fichas`, salida de `main` (`ad349a7`) y **sin
> fusionar**. Cierra los ocho puntos restantes de los doce del barrido.
>
> **Sin aprobación aparte, y aquí está el matiz:** la tabla de B38 marca los ocho
> como «Dinero: no» y ninguno mueve dinero, emite documento ni altera saldos. Pero
> **sí tocan campos que el servidor llama sensibles** (`tarifaMensual`,
> `arrendadorId`, `montoRenta`) y `app/api/contratos/**` figura en los archivos de
> **R4** en [[06-Operacion/zonas-de-riesgo]]. No se tocó el servidor ni se
> debilitó ningún guard, así que el riesgo es nulo — pero la discrepancia entre la
> zona roja y la tabla de B38 **queda escrita como pregunta para el dueño**, en
> `docs/Supervision/ABIERTOS.md`.
>
> | Pantalla | Ruta protegida | Envase |
> |---|---|---|
> | `inventario/InventarioTabla.tsx` · `CeldaRenta` | `PATCH /api/contratos/:id` | cuadro que aparece |
> | `inventario/InventarioTabla.tsx` · lote de rentas | `PATCH /api/contratos/:id` **×N** | cuadro que aparece |
> | `inventario/InventarioTabla.tsx` · `CeldaTarifa` | `PATCH /api/sitios/:id` | cuadro que aparece |
> | `inventario/InventarioTabla.tsx` · `CeldaPropietario` | `PATCH /api/sitios/:id` | cuadro que aparece |
> | `inventario/InventarioTabla.tsx` · lote de tarifas | `PATCH /api/sitios/:id` **×N** | cuadro que aparece |
> | `inventario/ContratoWizard.tsx` | `POST /api/contratos` | campo dentro |
> | `comercial/SiteFicha.tsx` · `EditarSitioDialog` | `PATCH /api/sitios/:id` | campo dentro |
> | `comercial/SiteFicha.tsx` · eliminar | `DELETE /api/sitios/:id` | campo dentro |
>
> **LO PRIMERO, porque cambia el diagnóstico de B38:** `actualizarSitioApi` y
> `borrarSitioApi` (`lib/data/sitios-api.ts`) **no miraban `r.ok`**. Un 403 se
> **resolvía como éxito**: la celda decía «Tarifa actualizada» con la tarifa
> intacta. No se tragaban el mensaje — **mentían**. La tabla los clasificó leyendo
> el `catch` de cada pantalla y el defecto estaba una capa más abajo.
>
> **EL TRABAJO DE VERDAD FUERON LOS DOS LOTES**, que son N peticiones y rompen
> «una acción, un cuadro». La política vive en **`lib/cambios-lote.ts`** (módulo
> puro): no se pide la clave de entrada · lo rechazado no se aplicó y lo que pasó
> se queda · **el reintento manda solo las pendientes** · y **un lote a medias se
> dice con número** en el subtítulo del cuadro. Detalle en
> [[03-Frontend/modulos-internos]].
>
> **Ni una línea de servidor.** `lib/cambios-candado.ts`, `ui/CampoContrasena.tsx`
> y `ui/candado.tsx` se usan tal cual. Lo único que creció fue `ui/ConfirmDialog`,
> con una prop opcional (`confirmDeshabilitado`) que no cambia a sus seis usuarios.
>
> Medido en este árbol: `npx tsc --noEmit` limpio y **1950 pruebas en 147
> archivos** (main: 1913/146). **Trece mutantes**, todos muertos y deshechos, y
> **uno sobrevivió**: `{dialogo}` → `{null}` en `CeldaTarifa` no tumbaba nada
> porque `toContain('<DialogoCandado')` casaba con la línea que lo **declara**. Se
> estrechó a contar los rendidos, uno por rama. **Van dos ramas seguidas con un
> mutante vivo por una aserción de cadena sobre el fuente.**
>
> **Veinte de las 37 nuevas miran la RED** y cuentan peticiones, en vez de leer el
> fuente. Los lotes se prestan: se afirma que el reintento manda dos y no tres.
>
> **El Postgres del 5433 NO se recreó**: ya estaba levantado y sano, y se dejó como
> estaba. Sigue montando los `.sql` del árbol de la tarde.
>
> **Lo que NO cubre:** sigue sin haber DOM. Y el lote a medias se simula con
> `fetch` espiado: nadie ha visto medio lote aplicado contra Postgres de verdad.

> [!success] 2026-09-25 · **B36 parte (1) — Z12 y `release.yml` RECLAMADOS y LIBERADOS**
> Rama `chore/etiquetas-oci-release`, **aterrizada** en `main` (merge `c7629a8`).
> `release.yml` escribe cuatro etiquetas OCI en el `docker build` —`revision` con
> `${{ github.sha }}`, más `version`, `source` y `created`— y relee `revision` con
> `docker inspect` **antes** del push. Es justo la advertencia que se rescató de
> `docs/hallazgos-14-septiembre` en el recuadro de abajo, cerrada en su mitad
> barata el mismo día.
>
> **Zona VERDE:** no toca sesión, tenant, migración ni dinero — ni una línea de
> `apps/web` salvo una prueba nueva. Por eso no se corrieron las e2e.
>
> Medido en este árbol: `typecheck` limpio, **1845 pruebas en 143 archivos** en
> verde, un `docker build` real de este `Dockerfile` con las cuatro banderas, y
> `crane copy` sobre un `registry:2` desechable en local demostrando que las
> etiquetas **sobreviven a la promoción**. Detalle y fuerza de cada comprobación,
> en B36.
>
> **La parte (2) de B36 NO entró** —impedir el push a `estable` fuera de
> `promover.yml`—: sigue sin decidirse y la aprobación del dueño fue solo para las
> etiquetas.

> [!success] 2026-09-25 · **LIMPIEZA: 57 ramas y 21 worktrees retirados**
> El arbol tenia **60 ramas y 22 worktrees**. Solo **4 ramas** no estaban en
> `main`, asi que el resto era etiqueta muerta de trabajos aterrizados hace
> semanas — y hacia falta un rato para distinguir lo vivo de lo muerto cada vez
> que alguien miraba.
>
> **Queda: `main` y la rama del agente que estaba trabajando.**
>
> **Las 54 ya contenidas en `main`** salieron con `git branch -d`, que se niega
> solo si algo no esta fusionado. Ese guard es el motivo de usarlo: no se forzo
> ninguna.
>
> **Las 3 sin objeto** (dictamen en el recuadro de abajo) necesitaron `-D`.
> Sus puntas quedan aqui por si alguna vez hicieran falta:
>
> | Rama | Punta |
> |---|---|
> | `docs/hallazgos-14-septiembre` | `823855c` |
> | `feat/bootstrap-sin-password` | `1f5f762` |
> | `fix/rotulos-menu-comercial-operaciones` | `d06354e` |
>
> **Dos cosas aparecieron al auditar, y borrar a ciegas se las habria llevado:**
>
> 1. Un worktree tenia **11 capturas del 21/09 SIN COMMITEAR**, de una sesion de
>    fotos anterior a la que aterrizo. `main` tiene las 45 del 24/09 cubriendo las
>    mismas pantallas con mejor nomenclatura, asi que estan superadas — pero se
>    copiaron fuera antes de tocar nada, no se tiraron a la basura.
> 2. **Dos capturas huerfanas** en `main`: el arreglo del R1 quito sus referencias
>    del manual y dejo los archivos. Retiradas en `666b456`. Una foto huerfana de
>    una pantalla que ya no existe es peor que ninguna — le ensena el defecto,
>    como comportamiento de hoy, a quien la encuentre buscando.
>
> **`red2` NO estaba huerfano**, aunque una primera comprobacion lo dijera: esta
> en `detached HEAD` y la prueba fallo contra un nombre de rama vacio, no contra
> su contenido. Su commit si esta en `main`.
>
> **Lo que NO se toco:** `emiliano/feat/bootstrap-sin-password` sigue en el
> remoto. El dictamen dice que esta 100 % fusionada, pero borrar una rama de un
> remoto compartido es una accion hacia fuera y la decide el dueno.

> [!note] 2026-09-25 · **Triaje de las tres ramas paradas — las tres SIN OBJETO**
> Dictaminadas sin fusionar ninguna, para que nadie repita el trabajo dentro de
> un mes (que es justo lo que pasó con F5.3 y F5.4, `docs/evidencias/auditoria-f5-31-agosto.md`).
>
> | Rama | Qué contenía **de verdad** | Veredicto |
> |---|---|---|
> | `fix/rotulos-menu-comercial-operaciones` | los rótulos del menú | ya lo hizo `44cd1a5` (08/09) **y mejor**: con tabla y un aviso que la rama no tenía. Publicado en v0.5.0 |
> | `feat/bootstrap-sin-password` | **cero código** — solo la tarjeta de v0.4.0 | el bootstrap entró por los PR #68/#69 (`1a4fcd0`). La tarjeta la sustituye por escrito `TH-PROMOVER_v0.5.0.txt:1-4` |
> | `docs/hallazgos-14-septiembre` | 5 hallazgos del 14/09 | 4 absorbidos al día siguiente; el Traspaso está superado dos veces y **ordena no promover algo ya promovido** |
>
> **Lo que sí se rescató, porque era la ÚNICA copia:** la advertencia de las
> etiquetas OCI, ahora **B36** en `docs/Supervision/ABIERTOS.md`, y el gotcha de
> `node estado.mjs`, ahora en `apps/flota/README.md`. Sin ese rescate se habrían
> ido con la rama.
>
> **Ninguna se ha borrado todavía.** `feat/bootstrap-sin-password` necesitará dos
> órdenes (local **y** remoto); las otras dos solo la local.

> [!success] 2026-09-25 · **ATERRIZADA en `main`** — merge `3b9fb60`
> Los tres commits de abajo ya están en `main`, así que **el recuadro siguiente
> dice «sin fusionar» y eso caducó**: se conserva como historia del momento en
> que se escribió, no como estado.
>
> Medido sobre el árbol fusionado, no copiado: `npx tsc --noEmit` limpio y
> **1838 pruebas en 142 archivos** en verde. El recuadro de abajo decía 1820 en
> 141, que era la cifra de la rama antes de fusionar. Sube porque entra
> `components/demo/arrendadores/seleccion.test.ts` con sus 3 casos.
>
> **Lo R1 sigue abierto y no se tocó**, que es lo correcto: el cuadro «Con cuál
> de tus razones sociales se paga» no pinta el campo de la contraseña
> (`components/demo/arrendadores/ContratoSheet.tsx:400`). Espera aprobación
> humana. Anotado también en `manuales/capturas-pendientes.md`, y el manual
> describe entretanto el rodeo que sí funciona.

> [!success] 2026-09-24, segunda pasada · **Z12, los trozos de Z2 y Z4 y la bitácora, LIBERADOS**
> En `docs/manual-ilustrado-2026-09-24`, sin fusionar: `7d0a87b` (acentos de la tarjeta de
> actualizaciones), `59d104a` (la ficha del contrato ya no se queda con una copia vieja) y
> `e0fab25` (manual con 45 capturas). `cd apps/web && npm run typecheck` limpio y
> `npm test` 1820 en verde (141 archivos). **Queda abierto, y es R1:** el cuadro «Con cuál
> de tus razones sociales se paga» no pide la contraseña
> (`components/demo/arrendadores/ContratoSheet.tsx:400`). Espera aprobación humana.

> [!important] 2026-09-24, segunda pasada · **Z12 RECLAMADA otra vez, y dos trozos de interfaz**
> Misma rama `docs/manual-ilustrado-2026-09-24`. Además de Z12 y de
> `docs/Registro_Cambios.md` (alto contacto), se reclaman **solo cadenas y estado de
> pantalla**, nada de API, sesión, tenant ni dinero:
>
> - **Z2**, únicamente `components/demo/admin/ActualizacionesPanel.tsx` y
>   `actualizaciones-ui.ts`: los textos de la tarjeta van sin acentos.
> - **Z4**, únicamente `app/(app)/(shell)/arrendadores/page.tsx` y un módulo puro nuevo en
>   `components/demo/arrendadores/`: la ficha del contrato se queda con una copia vieja
>   tras guardar.
>
> El candado de contraseña del 4.1 es R1 y **no se toca**: solo se documenta.

> [!success] 2026-09-24 · **Z12 · Docs LIBERADA — manual de usuario ilustrado**
> Hecho en `docs/manual-ilustrado-2026-09-24` (`0e10710`), sin fusionar: **39 capturas**
> incrustadas en el manual, 3 grupos de pasos sin foto con su motivo en
> `manuales/capturas-pendientes.md`, y seis cosas que el texto dice mal, anotadas en su
> `## PENDIENTES` sin tocar los pasos. El PDF no se versiona (regla de `.gitignore`).
>
> ⚠️ **Para quien toque `manuales/`**: el `.git/info/exclude` de esta máquina ignora
> `manuales/` ENTERO. Un archivo nuevo del arnés no sale en `git status` y hay que
> añadirlo con `git add -f`, o se pierde sin avisar.

> [!important] 2026-09-24 · **Z12 · Docs RECLAMADA — manual de usuario ilustrado**
> Rama `docs/manual-ilustrado-2026-09-24`. Capturas de cada paso del manual
> `vault/08-Manuales/manual-usuario-2026-09-18.md` (incluidos los apartados 1, 6 y
> 7, que no tenían ninguna) y su PDF. Toca solo `vault/08-Manuales/`, `manuales/` y
> este tablero. **No toca código de la aplicación.** Se capturó contra un
> `next start` local, nunca contra un servidor.

> [!danger] 2026-09-23 (tarde) · **la revisión final encontró SEIS defectos, y los cuatro primeros eran de verdad**
> Se arreglaron sobre esta misma rama, con su prueba cada uno y el rojo
> demostrado por mutación. Lo que enseñan, que es más que los arreglos:
>
> 1. **`/flota/tickets` habría dado 404 detrás del nginx de verdad.** El
>    `proxy_pass` de `infra/nginx/snippets/flota-panel.conf:16` lleva barra
>    final, que **recorta el prefijo**, así que la lista de rutas necesitaba las
>    mismas CUATRO variantes que `RUTAS_ALTAS` y tenía dos. **Y su prueba no
>    podía verlo: iteraba la constante que venía a comprobar** — con la lista
>    vacía habría pasado con cero iteraciones. Ahora las cuatro se escriben
>    literales.
> 2. **Mover el estado falsificaba la fecha de respuesta.** El `<textarea>` va
>    precargado y el `<select>` manda siempre, así que cerrar un ticket ya
>    contestado reenviaba la respuesta vieja y la instancia sellaba
>    `respondido_en = now()`. Se arregló en el PANEL, no en el repo: el repo
>    escribe lo que le mandan y hace bien.
> 3. **El diagnóstico mentía para toda la flota:** `clasificarFallo()` lleva
>    `/api/version` quemada en el 404 y hoy **ninguna instancia tiene
>    `/api/tickets`**, así que toda la flota habría acusado a una ruta que
>    funciona.
> 4. **La migración era la ÚNICA de seis que crea tabla sin `GRANT`**, y las
>    e2e no pueden verlo por construcción — `recrearEsquema()` crea con el rol
>    propietario y aplica antes los privilegios por omisión. Detalle y **qué se
>    hizo con el checksum** en [[04-Datos/migraciones]].
>
> Y dos menores: la pantalla **no tenía enlace desde ningún sitio**, y el guard
> del POST miraba `instancia.dominio` — el campo del que `contestarTicketDeConfianza()`
> decidió **no fiarse** — en vez de `instancia.nombre`.
>
> **Medido al cerrar, en este árbol:** `apps/web` **1785** unitarias (138
> archivos) y **490 + 1 skip** e2e (44 archivos), `apps/flota` **350** (16
> archivos), typecheck limpio, `node scripts/recuentos.mjs` → **100** endpoints,
> **46** tablas, **88** migraciones.
>
> **Lo que sigue sin hacerse, y no se calla:** nadie ha mirado ninguna de las dos
> pantallas con un navegador — ni la del cliente ni la del panel.

> [!success] 2026-09-23 · **Z2, Z9, Z12 y `apps/flota` LIBERADAS — tickets de soporte (ADR 0038) CERRADO**
> Las **doce** tareas del plan —el versionado es
> [`docs/Plan_Tickets_De_Soporte.md`](../../docs/Plan_Tickets_De_Soporte.md), no
> el borrador de `.superpowers/sdd/`, que no viaja en el repositorio— terminaron
> con la Tarea 12 (el formulario del panel), y con eso se libera todo lo
> reclamado el 22/09 abajo: **Z2 · Tenant**, **Z9 · Datos**, **Z12 · Docs** y
> `apps/flota/` por su nombre.
>
> Medido en este árbol (`feat/tickets-de-soporte`, `378f788` + este commit):
> `apps/web` **1785** unitarias y **485** e2e (1 skip) en verde, `apps/flota`
> **329** en verde, typecheck limpio, `node scripts/recuentos.mjs` → **100**
> endpoints y **46** tablas.
>
> **Lo que NO quedó hecho, y no se calla:** nadie miró la pantalla del cliente
> (`TicketsPanel.tsx`) con un navegador — solo pasó por pruebas. Y esto no
> llega a ninguna instancia hasta que haya una versión publicada y promovida a
> `estable`: `g500` sigue en `v0.5.1`.

> [!important] 2026-09-22 · **Z2, Z9 y Z12 RECLAMADAS — tickets de soporte (ADR 0038)**
> El cliente escribe una incidencia desde su instancia y AS OOH la ve en el PADRE,
> agrupada por instancia, en una pantalla hermana de `/flota/`. Diseño aprobado por
> el dueño el 22/09.
>
> Se reclaman **Z2 · Tenant** (`components/demo/admin/`, y la RLS de la tabla nueva),
> **Z9 · Datos** (la migración) y **Z12 · Docs** (ADR, plan, bóveda y bitácora).
>
> ⚠️ **Y `apps/flota/` sigue sin estar en la tabla de zonas** — el mismo hueco que se
> anotó ayer para `infra/scripts/`. Las doce zonas de [[07-Agentes/AGENTES]] reparten
> `apps/web/` y `db/`, y el panel de flota no cae en ninguna. Se reclama aquí **por su
> nombre**, no por analogía, para que quien lea el tablero lo vea aunque la tabla no lo
> liste. **Dos huecos en dos días es un patrón: la tabla se quedó en el monorepo de
> agosto y el repositorio creció fuera de ella.**
>
> **`/api/version` NO se toca.** Su prueba afirma las claves exactas a propósito; los
> tickets van en ruta aparte. Y **`update.sh` tampoco** entra en este trabajo.

> [!success] 2026-09-22 · **Z11 y Z12 LIBERADAS — respaldo diario construido y probado**
> Se reclaman para construir `infra/scripts/respaldo-diario.sh`: hoy g500 —la única
> instancia con datos reales— **solo respalda fuera de su droplet cuando se despliega
> una versión nueva**, porque el dump vive en el paso 3 de `update.sh` y las corridas
> `sin cambios` salen antes. Medido en `docs/evidencias/11-g500-sin-respaldo-programado.md`.
>
> **`update.sh` NO se toca**: está desplegado hoy y su arnés tarda 15 minutos. Solo se
> añaden archivos nuevos.
>
> ⚠️ **Y un hueco del propio particionado, que queda anotado**: la tabla de zonas de
> [[07-Agentes/AGENTES]] §«Particionado en zonas» **no menciona `infra/scripts/` ni una
> vez** — sus doce zonas reparten `apps/web/` y `db/`. Se reclamó **Z11 · Utilidades**
> por ser la zona de herramientas, pero es una elección por analogía, no una lectura de
> la tabla. Quien parta de la tabla para saber si `infra/scripts/` está tomado, no lo ve.
>
> **CERRADO el mismo día.** Rama `feat/respaldo-diario`, **diez commits**
> —seis ese día y cuatro de arreglo después—, sin `push`. Aterrizó en `main` el 2026-09-25.
> `update.sh` **no aparece en el diff**. Detalle en [[06-Operacion/respaldo-diario]].
>
> **Lo instalado sigue siendo cero**: la tarjeta 12 la corre una persona, y hasta
> entonces g500 sigue respaldando solo cuando se despliega una versión.

> [!important] 2026-09-22 · **ola de arreglo de la revision FINAL del ADR 0037** — CERRADA, zonas LIBRES
> La revision de las siete tareas juntas encontro lo que ninguna revision por
> tarea podia ver. Se arregla **en un solo pase**, no una cosa por commit.
> Se reclamaron **Z2 · Tenant**, **Z9 · Datos**, **Z12 · Docs** y dos filas de alto
> contacto (`update.sh` la cabecera del `--help` y un comentario del paso 2b;
> `instalar-hijo.sh` / `provision-instancia.sh` y sus dos arneses, solo el
> comentario del bloque de cron), mas `docs/Registro_Cambios.md`.
>
> **Este reclamo SI fue en su propio commit y ANTES de tocar nada** (`1761488`),
> que es justo lo que las tareas 6 y 7 se saltaron y quedo anotado en la fila de
> Z12. **Todas LIBERADAS el mismo dia en `dc403dc`.**
>
> Lo más grave que encontró: **`update.sh` vive en el ANFITRIÓN y nada lo
> actualiza solo.** El Paso 3 de la tarjeta, seguido tal cual, daba `exit 1`
> cada 15 minutos para siempre en DEMO y g500, y el ADR sin ningún efecto.
> Ahora hay un **Paso 0** delante. Lo segundo: **la pantalla pintaba VERDE**
> justo en el estado que el ADR llama bloqueo sin salida.
>
> Y dos cosas que nadie había medido quedaron medidas: **`docker build`** (la
> línea que copia `scripts/actualizaciones.mjs`, punto único de fallo, nunca
> se había construido) y la **migración contra el 5433**, con su idempotencia.
> Rama `feat/actualizacion-elegida-por-instancia`.

> [!success] 2026-09-18 · **el guion del Summit se recorrio entero y se cronometro**
> Los cinco pasos y el extra, medidos uno por uno contra `spaces_ver2`: **todas
> las cifras del guion coinciden celda por celda** y nada tarda mas de **719 ms**.
> El ciclo del cuestionario —borrar, enseñar, resembrar— se ensayo completo y la
> huella de la base volvio identica fila por fila.
>
> **Encontro tres cosas que no se veian leyendo:** el enlace no trae el orden y
> la historia lo necesita (un clic en `Ingreso`), el paso 4 citaba una columna
> **que no existe** en esa vista, y un servidor viejo puede servir codigo de hace
> seis horas **con la pantalla viendose perfecta**.
>
> Detalle en [[07-Agentes/diario/2026-09-18]] y en `docs/Guion_Summit_20261014.md` §7.
> **Queda una sola cosa sin medir del guion, y no es software: la lectura a tres metros.**

> [!danger] 2026-09-15 · **g500 lleva seis dias mandando a `localhost`, y el panel no podia verlo**
> `estable` sirve una imagen del **09/09 07:29 UTC**, dieciseis horas ANTERIOR al
> arreglo del middleware (PR #78, 10/09 00:06 UTC) — y **sellada tambien como
> `v0.5.0`**. La etiqueta de version se movio al reconstruir el 10/09 y el canal se
> quedo con la primera.
>
> **Nada de lo que vigila esto aviso:** el nombre no distingue dos artefactos, y
> `flota.json` compara contra `v0.1.0-padre` desde el 27/08, asi que TODAS las
> instancias salen `rezagada`. **Cuando todo esta en ambar, el ambar no avisa.**
>
> Lo arregla el **PASO 3 de la tarjeta 07** — los otros tres ya estan dados. La
> imagen vieja quedo nombrada `v0.5.0-09sep` (mismo digest) para que exista vuelta
> atras. Detalle en [[07-Agentes/diario/2026-09-15]] y en `docs/Traspaso_20260915.md`.

> [!success] 2026-09-15 · **tarjeta 03 CERRADA — el PADRE ya puede firmar licencias**
> Par Ed25519 creado y probado: el guion firma con **codigo 0** y `openssl pkeyutl`
> dice **Signature Verified Successfully**. La publica vive en
> `infra/licencias/space-os.pub`, con `.gitattributes` para que no cambie de finales
> de linea al viajar al cliente. **Desbloquea la 04.**
>
> ⚠️ Su bloque **A0 no se puede correr tal cual**: `script` mata al guion que
> pretende grabar (node sale con **13** sin imprimir nada), y el `grep` da 0 — un
> verde vacio. Se comprobo por observacion directa en un TTY real. **Y en la consola
> web del droplet el guion tampoco funciona**: hoy no se podria firmar una licencia
> desde ahi. Tarea anotada: leer la frase de `/dev/tty`, como hace `openssl`.
>
> ❓ **Sigue abierta la seccion D**: donde vive la frase de paso.

> [!success] 2026-09-15 · **el resolutor del PADRE, cerrado con la medicion que lo cerraba**
> `grep -c degraded` = **0** hoy, contra las ~10 diarias del 12, 13 y 14, y **sin
> reinicio de por medio** (`uptime -s` = 21/08): es un dia completo de maquina
> viva con el arreglo puesto.
>
> **Y el relevo quedo demostrado por donde no se habia mirado.** Los tres
> intentos del 14/09 preguntaban «¿salta?»; la pregunta buena era «¿de donde sale
> la lista?». `systemctl restart systemd-resolved` **descarta lo que puso
> `resolvectl dns`**, y los tres ambitos siguen con los tres servidores: mandan
> los archivos, no la memoria.
>
> ⚠️ **Al rehacer los dos archivos con `printf` se perdieron sus comentarios**,
> incluido el que explica por que el nombre empieza por `zz-` —systemd aplica los
> drop-ins por orden lexico y gana el ultimo—. Restaurados el mismo dia. En un
> servidor no hay revision de codigo que cace eso.
>
> **Con el panel ya creible, siguen la 01 y la 02.** Detalle en
> [[07-Agentes/diario/2026-09-15]].

> [!success] 2026-09-14 · **R7 CERRADA** — y la tarjeta del alta llevaba tres dias rota
> Las tres funciones que protegen la configuracion de una instancia salieron de
> `instalar-hijo.sh` a **`infra/scripts/entorno-instancia.sh`**, que sourcean los
> **dos** caminos de alta. **Movidas, no copiadas**: copiarlas es como nacio esta
> zona de riesgo.
>
> **El defecto se demostro antes de taparlo.** Un canario en el PATH del arnes +
> sourcear el `instancia.env` que el alta habia escrito = el canario se ejecuto.
> No era teorico: era ejecucion como root en el servidor de un cliente.
>
> 🔴 **Y aparecio un defecto que no era de este trabajo:** la tarjeta
> `alta-droplet-propio.txt` (la **05** de las pendientes de hoy) **no copiaba
> `base-instancia.sh`** al paquete del cliente, y el instalador lo sourcea sin
> alternativa. Roto desde el **11/09 a las 08:28**. El alta del primer cliente
> por el camino nuevo habria muerto en su propio `--dry-run`. Arreglado, y
> cerrado con el escenario **PAQUETE**, que cuadra la tarjeta contra el guion.
>
> Medido: `pruebas-provision.sh` **23 · 86 · 22 mutantes** (era 18 · 69 · 18) ·
> `pruebas-instalar-hijo.sh` **6 · 31** (era 5 · 20) · `apps/web` **1138** y
> typecheck limpio. Detalle en [[07-Agentes/diario/2026-09-14]].
>
> **Zona reclamada y LIBERADA en el mismo commit** (`infra/scripts/` del alta).
> Es ROJO por R7 y se hizo con aprobacion humana explicita.

> [!success] 2026-09-09, noche · **g500 TIENE SUS DATOS**, y de paso salio un defecto de flota
> Las cuatro etapas ejecutadas el mismo dia: **541 filas** dentro, las **12
> pantallas con su tarifa**, cero personas y cero bitacora. Lo autoriza el **ADR
> 0031**, que sustituye el punto 2 del ADR 0023. Expediente:
> `docs/evidencias/migracion-g500-E4-resultado.md`.
>
> **Lo que casi se pierde en silencio:** las 12 modalidades de venta estaban
> etiquetadas `rgb` por la deriva del `DEFAULT`. Un `where tenant_id` habria
> entregado las pantallas SIN PRECIO y sin dar error.
>
> **El GATE 2 atrapo una maquina equivocada** — habia una sesion abierta en el
> droplet viejo. Mismo error del 24/08, con la diferencia de que esta vez el
> gate estaba escrito antes del primer comando.
>
> 🔴 **DEFECTO DE FLOTA, no de g500:** las redirecciones del middleware mandaban
> el navegador a `localhost:3000` — `request.nextUrl` toma su origen de donde
> escucha el servidor, no de la cabecera `Host`. **Lo tienen TODAS las
> instancias**, DEMO incluida, hasta que jalen version nueva. Corregido en
> `fix/middleware-redireccion-localhost` con `Location` relativa: 7 pruebas
> nuevas, **1113 unitarias y 344 e2e** en verde. **Z1 · Auth tomada y liberada
> en el mismo commit.**
>
> ⏳ **Pendiente de persona:** retirar las dos llaves SSH puestas a mano y borrar
> los temporales — `migracion-g500-retirar-llaves.txt`. Y publicar la version con
> el arreglo del middleware, que no llega a las instancias de otra forma.

> [!important] 2026-09-09, tarde · **Plan de migracion de los datos de g500** — Z12 reclamada y LIBERADA
> Decidido por Emiliano y escrito: `docs/Plan_Migracion_Datos_g500.md`, con la tarjeta
> **E1** en `docs/evidencias/migracion-g500-E1-dump.txt`. **Nada ejecutado todavia**: es
> el plan y la primera tarjeta, sin codigo y sin tocar ningun servidor.
>
> **Cuatro etapas y tres cambios de mano**: E1 saca el dump del droplet viejo (persona,
> solo lectura) · E2 lo restaura en una base **puente** local y le corre las **13
> migraciones** que le faltan · E3 empaqueta un `.sql` transaccional ya transformado ·
> E4 lo carga en la instancia (persona, con respaldo previo).
>
> **Por que el puente y no un export directo:** el droplet viejo esta en **66**
> migraciones y la instancia en **78 + 1 de datos**. La adaptacion de esquema la hace
> `migrar.mjs`, que ya esta probado, en vez del criterio de nadie — y el runner **ya
> contempla** una base con historia y sin `schema_migrations` (`migrar.mjs:513-528`).
>
> ⚠️ **Sustituye el punto 2 del ADR 0023** («no se exporta ni se respalda su base»): su
> premisa era que no hay ninguna organizacion real que migrar, y caduco hoy, cuando g500
> tuvo instancia propia. Se reemplaza con un **ADR 0031** al cerrar, no se ignora.
>
> ⚠️ **Es ROJO por tres vias**: tenant (R2), dinero (R4) y migraciones (R3). Alcance
> **solo `g500`**: las otras cuatro organizaciones no viajan.
>
> Los dos fallos silenciosos que el censo de E2 tiene que cazar: la **deriva del
> `DEFAULT`** —filas de g500 etiquetadas como `rgb`, que un `where tenant_id` deja atras
> sin avisar— y los **folios**, que sin adelantar `folios_consecutivos.ultimo` hacen que
> la instancia reemita numeros ya usados. Detalle en [[2026-09-09]].

> [!success] 2026-09-09 · 🎯 **ALTA COMPLETA DE PUNTA A PUNTA, y el Dueno ENTRA**
> Un formulario web creo `g500` (`g500.space-os.io`) y la instancia llego a `lista`
> sola: droplet en **5 min 18 s**, registro A en Cloudflare, certificado,
> **`inscrita en el panel de flota`** --donde ayer decia `EACCES`--, `bootstrap 201`,
> y el Dueno entro con Google y **vio sus codigos de recuperacion**. El arreglo del
> 08/09 verificado en una instancia de CLIENTE, no en el PADRE.
>
> `✓ Docker 29.8.0` sin el candado de `apt`, y **78 migraciones**: la imagen es
> `v0.4.1`. Cero `doctl`, cero `ssh` para crear la maquina.
>
> ⚠️ **Pero cada instancia nace SIN Google, y sin Google el bootstrap da 503**: tres
> pasos manuales por alta (autorizar la URI, escribir las credenciales en su
> `app.env`, y **recrear el contenedor** -- `restart` no vale, el entorno se congela
> al crearlo). Detalle en [[2026-09-09]].
>
> ⚠️ Y el `bootstrap` se corrio con el **correo de relleno de la tarjeta**, que era
> sintacticamente valido y paso el guard. La ruta es de un solo uso: se arreglo por
> SQL porque nadie habia entrado aun. **Un relleno para un campo validado tiene que
> ser invalido a proposito.**

> [!success] 2026-09-07 · 🎯 **ALTA COMPLETA DESDE EL PANEL, y se entra** — ADR 0027 cumplido
> **6 min 02 s** (18:06:08 → 18:12:10), `{"ok":true,"ip":"206.189.182.255"}`, salida 0. Un
> formulario web creo una maquina de cliente sin que nadie tocara una consola.
>
> Cola completa hasta entrar: certificado (caduca 2026-12-06) · `update.sh` levantando el
> contenedor (`salud: 200 en el intento 2/10`, `OK: v0.3.0 sirviendo`) · **`login 200`**
> desde fuera · **`bootstrap 201`** · la puerta cerrandose sola. Y **75 migraciones**, el
> numero exacto, con la heuristica de F3.2 midiendo una base real.
>
> Detalle completo en [[2026-09-07]]. **`estable` = v0.3.0, `sha256:6494bbca…`** — sin
> discrepancia con lo del 02/09.

> [!danger] 2026-09-07 · 🔴 **BLOQUEANTE DE RELEASE: `estable` no trae el arreglo del defecto 22**
> **Medido al entrar en `ensayo4`: NO pide cambiar la contrasena.** La cuenta que nadie
> habia hecho: **`v0.3.0` se promovio el 02/09 y el defecto 22 se arreglo el 04/09.**
>
> **El arreglo esta en `main` y en NINGUNA imagen publicada.** Hay que promover una version
> nueva antes de PIXELED, o el primer cliente nace con el agujero que se cerro hace tres
> dias. No es una tarea del plan: es una condicion para el primer cliente.

> [!danger] 2026-09-07 · **`provision-instancia.sh` NO TIENE ARNES DE PRUEBAS** — la deuda del dia
> Medido: `update.sh` (119 KB) tiene **`pruebas-update.sh` de 126 KB** —mas grande que el
> propio guion— y `pruebas-vuelta-atras-real.sh`. **`provision-instancia.sh` (36 KB) no
> tiene ninguno**, y `pruebas-update.sh` no lo menciona ni una vez (0 coincidencias).
>
> **Es el unico guion grande sin arnes, y es el que crea las maquinas de los clientes.**
> Los SEIS defectos de hoy vivian ahi. Los de `update.sh` los cazo su arnes antes de
> produccion; **estos los cazo un droplet cobrando.** No se paga en una tarde, pero es lo
> que hay que construir antes de que la flota crezca.

> [!success] 2026-09-07, cierre · **defectos 31-36 ARREGLADOS** (`1d49a9d` + este)
> El **36** salio al verificar el arreglo del 31: el bootstrap tenia el mismo patron
> decorativo del 34, y **peor** -- con un 404 o un 500 afirmaba «existe una organizacion»
> sin que existiera, y dejaba una contrasena impresa que no servia. El `status=7` del
> intento de hoy fue casualidad: `set -euo pipefail` y curl saliendo 7 al no conectar.

> [!success] 2026-09-07, cierre · **defectos 31-35 ARREGLADOS** (`1d49a9d`)
> **35** era el gordo: la instancia quedaba muerta hasta las 4:17 porque el cron era lo
> unico que levantaba el contenedor. Ahora el aprovisionamiento la arranca --`update.sh`
> mide la salud contra `127.0.0.1` (`update.sh:750`), asi que nunca necesito DNS ni
> certificado--. **Si falla no aborta**: la maquina ya existe.
>
> **32 se arreglo por la causa, no por el sintoma:** nace
> `infra/env/ejecutor.env.example` como **fuente unica** del `.env` del ejecutor, que
> hasta hoy vivia solo dentro de un heredoc de la tarjeta --y se desfaso DOS VECES en
> cuatro dias--. La tarjeta ahora lo **copia**, con respaldo previo, y deja de ser un
> `cat >` que borraba lo ya escrito al repegarla.
>
> **34** compara en vez de imprimir lo esperado · **33** distingue un `ssh` caido de un
> token ausente y explica lo de la clave de `altas` · **31** deja de exigir el registro a
> los modos que no tocan la imagen.
>
> ⚠️ **Sin verificar en servidor**: `bash -n` limpio y no toca `apps/` ni `db/`, pero el
> `--dry-run` de los tres modos **lo tiene que correr una persona**.

> [!warning] 2026-09-07 · Defectos 31-34, y una instancia del panel solo la alcanza `altas`
> **31** `REGISTRY` se exige incondicionalmente, tambien en los modos que no usan la imagen ·
> **32** `CERTBOT_EMAIL` no esta en `ejecutor.env` ni en la tarjeta · **33** un `ssh` caido se
> reporta como «no tiene BOOTSTRAP_TOKEN» (`:303`, un `|| true` se come el fallo) ·
> **34** la comprobacion del certificado es decorativa: imprime `Esperado: login 200` en vez
> de comparar y hace `exit 0` — dijo `login 502` y `success` en la misma pantalla.
>
> 🔑 **Y lo estructural:** el ejecutor crea el droplet con la clave de **`altas`**, y DO
> inyecta solo esas. **Root del PADRE recibe `Permission denied`.** La cola manual se corre
> con `systemd-run --uid=altas`. **Choca con el camino de soporte del ADR 0025**: decidir si
> `DO_SSH_KEYS` lleva tambien la de `padre`.
>
> ⚠️ **El token del registro vive en `/etc/space-os/instancia.env` de CADA instancia**, y el
> owner es root en su maquina: **todo owner puede leerlo**. Por eso read-only no es
> recomendacion. Y **rotarlo es una operacion de FLOTA**, no del PADRE.

> [!important] 2026-09-07, cierre · **las e2e entran en CI, y por una razon concreta**
> Hasta hoy las e2e **solo corrian en la maquina de quien las escribia**. Eso dejo B4 sin
> verificar cuando Docker Desktop empezo a matar los contenedores: sin el 5433, no hay e2e.
>
> **Y lo que cubren es justo lo que las unitarias NO pueden ver**: simulan la base, asi que
> un fallo de RLS les pasa por delante. Dicho de otra forma, hasta hoy **un PR que tocara
> auth, tenant o una migracion podia ponerse verde en CI sin que nadie hubiera comprobado
> lo unico que importa de ese cambio.**
>
> Trabajo `e2e` aparte en `ci.yml`, con un servicio `postgres:16-alpine` y las dos URLs por
> entorno (`DATABASE_URL_TEST` / `..._APP`). La base se llama `spaces_e2e` porque el guard
> de `db-e2e.ts` **exige** que el nombre acabe en `_e2e`/`_test` antes de hacer
> `drop schema public cascade` — ese guard no se toca.
>
> ⚠️ **Sin probar todavia**: un workflow no se puede correr en local. **La primera corrida
> del PR es la que lo dice**, y puede necesitar un par de vueltas.
>
> ✅ **Y si funciona, cierra B4 sola**: la verificacion pasa a ocurrir en una maquina limpia,
> que es mas fuerte que correrla aqui.

> [!success] 2026-09-07 · **B4 VERIFICADA** — 13/13, y el CI de e2e funcionando
> El 4.º cerrojo del bootstrap (Google obligatorio, ADR 0028) con sus **4 e2e en verde**.
> Y el trabajo `e2e` de CI **funciona**: 308 pruebas en 29 archivos verdes en 86 s sobre
> maquina limpia, en su primera corrida.
>
> 🔑 **Tres intentos hicieron falta, y los tres fallos valen para las proximas pruebas:**
> 1. Apagar Google por entorno **no llega** al servidor del arnes: `servidor-e2e.ts` lo fija
>    DESPUES del `...process.env`. Y ese archivo no se toca.
> 2. Importar el handler en proceso **revienta**: `tenant.ts` usa `cache()` de React y
>    `cookies()` de `next/headers`, que solo existen dentro de Next.
>    (`TypeError: cache is not a function` — y en local lo lei como un fallo de Postgres.)
> 3. La solucion —levantar un `next start` propio con Google apagado— daba 404 en TODO
>    **porque le faltaba el `basePath: '/spaces-dooh'`**. El aviso de `next start` sobre
>    `output: standalone` que sale por stderr es RUIDO, no la causa.
>
> 🔴 **Sigue en pie el aviso de CALENDARIO, que no es sobre el codigo:** una instancia sin
> Google configurado ya no puede arrancar su primera organizacion, y **hoy ninguna lo
> tiene** (`app.env.example:100` reparte `GOOGLE_OAUTH=0`). **Publicar una version desde
> `main` antes de B2/B3 y del paso en la consola de Google rompe el alta.**
>
> 🔴 **Y el cambio NO es inocuo**: a partir de el, una instancia SIN Google configurado deja
> de poder arrancar su primera organizacion. Hoy **ninguna instancia tiene Google
> configurado** (`app.env.example:100` reparte `GOOGLE_OAUTH=0`), asi que fusionar y
> desplegar esto **rompe el alta** hasta que B2/B3 y el paso de la consola de Google esten.
>
> **Lo que falta para cerrarla:** levantar el 5433 y correr
> `npx vitest run --config vitest.e2e.config.ts lib/test/bootstrap.e2e.test.ts`.
>
> 🔑 **Y un hallazgo del camino, que vale para las proximas:** `servidor-e2e.ts` fija
> `GOOGLE_OAUTH: '1'` y las dos credenciales **despues** del `...process.env`, asi que
> apagarlas desde una prueba NO llega al servidor. Y ese archivo **no se toca**. Por eso los
> casos de B4 llaman al handler **en el mismo proceso**: mismo codigo, misma base y —lo que
> importa— **el mismo ORDEN**, que es lo unico que demuestra que no se crea media instancia.

> [!success] 2026-09-07, cierre · **B1 CERRADA con e2e** — y una leccion sobre el rol
> `Plan_Acceso_Duenos` B1 hecha: los codigos de recuperacion del Dueño. **16 unitarias +
> 12 e2e** contra Postgres real. **1089 unitarias · 308 e2e en 30 archivos.** Z1 y Z9
> liberadas.
>
> 🔑 **Lo que casi las deja sin valor:** `lib/server/db.ts` construye su pool AL CARGARSE,
> asi que importar el repo arriba lo conectaba a `spaces` (desarrollo) y no a `spaces_e2e`.
> Se carga tarde y apuntando a **`URL_APP`** — con el administrador **la RLS no se aplica**
> y un `qRaw` mal puesto pasaria inadvertido, que es justo lo que hay que cazar.
>
> ⚠️ **El censo de tablas pasa de 39 a 40**, y lo delato `esquema-sin-owner.e2e.test.ts`
> sola. Su comentario ya decia que hacer. La cifra queda con su historia.
>
> ⚠️ **La migracion NO se ha aplicado a ninguna base de servidor.** Solo a la de pruebas.

> [!note] 2026-09-07 · lo que quedo a medias antes de las e2e (historico)
> Empieza el `Plan_Acceso_Duenos` (ADR 0028). **Z1 · Auth y Z9 · Datos quedan PAUSADAS**,
> no libres.
>
> **Hecho y verde:** `codigos-recuperacion.ts` con **16 casos** (1073 → **1089** unitarias),
> `codigos-recuperacion-repo.ts`, y la migracion con RLS+FORCE y su funcion SECURITY
> DEFINER. Typecheck limpio.
>
> **NO hecho, y es lo que impide cerrar B1:** las **e2e**. Docker no esta corriendo, asi que
> no hay Postgres en el 5433. Y la regla es explicita: las unitarias **simulan la base y no
> ven los fallos de RLS**, que es justo lo que hay que comprobar aqui.
>
> **La migracion NO se ha aplicado a ninguna base.** Ni local ni nada.
>
> ✅ **Y lo importante para quien retome: esto no cambia el comportamiento de hoy.** No hay
> ruta, ni pantalla, ni nadie que llame al repo. Es cimiento, no camino.
>
> 🔑 **Correccion sobre el plan, hecha al implementar:** B1 decia «con bcrypt como las
> contraseñas» y **eso estaba mal**. Un codigo de ~74 bits no gana nada con un hash lento, y
> bcrypt lleva sal —asi que no se puede buscar y habria que comparar los DIEZ codigos del
> usuario por intento fallido: casi un segundo de CPU regalado a quien quiera tumbar la
> ruta de recuperacion—. Va **sha256**: determinista, indexable, una consulta.

> [!danger] 2026-09-07 · **doctl NO puede ser un snap en el PADRE** (defectos 29 y 30)
> El snap dio guerra **tres veces**: no leia rutas de otros usuarios (03/09), no
> arranca con el home fuera de `/home` (**29**), y `snap-confine` es **setuid root
> y pide `cap_dac_override`**, que `NoNewPrivileges=yes` de la unidad anula (**30**).
>
> **No se rebaja el endurecimiento de la unidad**: es el unico proceso del PADRE con
> los tres tokens. `doctl` pasa a **binario en `/usr/local/bin`**, y con eso mueren
> las tres. Es el **PASO 0** nuevo de `TH-ALTAS_desplegar-el-ejecutor.txt`.
>
> 🔴 **Y la leccion, que es sobre las comprobaciones previas:** el pre-vuelo estaba
> hecho con `sudo -u altas`, y **`sudo` NO aplica `NoNewPrivileges`** — paso en
> verde mientras el camino real seguia roto. **Una comprobacion que no reproduce el
> sandbox del proceso real es peor que no tenerla: da permiso para seguir.** La
> buena usa `systemd-run` con las mismas propiedades (puerta 0 de la tarjeta).
>
> ⚠️ **Hueco que lo hizo posible:** `doctl` **no se instalaba en ningun sitio del
> repositorio** — `Runbook_Padre_Droplet_Nuevo.md:90` solo lo usa desde la maquina
> de trabajo. Era estado no documentado, puesto a mano como snap.
>
> ✅ **El arreglo del 27 se pago en su primer uso:** el segundo intento fallo igual,
> pero el registro trajo las seis lineas y el mensaje de `snap-confine`. Sin el, se
> habria vuelto a ver solo «Creando el droplet».

> [!important] 2026-09-07, tarde · **el ejecutor de altas ya corre, y fallo en el sitio previsto**
> **Puerta 3 en verde**: `sudo -u flota cat /etc/space-os/ejecutor.env` →
> `Permission denied`. Los cinco valores puestos. **Y ninguna maquina se creo.**
>
> El primer alta murio por **dos defectos encadenados**, el **27** y el **28**, y
> el 27 **borro la prueba del 28**. Detalle en [[2026-09-07]]. Los dos arreglados:
>
> - **27** — `cola.mjs` derivaba el temporal solo del id y `anotar()` no se
>   espera: varias escrituras compartian `<id>.json.tmp`, una renombraba y la otra
>   moria con `ENOENT`. Con ella se perdio la linea que decia por que fallo.
>   Temporal unico + cadena por archivo **con la lectura dentro**, y drenaje antes
>   de `process.exit()`. **4 casos nuevos, los cuatro negativos: 116 pruebas.**
> - **28** — `doctl` esta en `/snap/bin`, que **no entra en el PATH de una unidad
>   de systemd**. `provision-instancia.sh:364` salia con `EX_ENTORNO=1` justo tras
>   imprimir «Creando el droplet». `PATH` declarado en la unidad.
>
> 🗓️ **Pendiente de servidor**: volver a copiar `flota-altas.service` (se COPIAN,
> no se enlazan → `cp` + `daemon-reload`), traer `apps/flota`, y **una solicitud
> NUEVA** desde el panel: `ensayo2` quedo `fallida` y no se reintenta a proposito.
> **El temporizador sigue apagado**, y asi se queda hasta ver un alta completa.
>
> ⚠️ **Credencial del registro expuesta y ROTADA** (se pego el `docker-config` en
> un chat; base64 no es cifrado). Lo que la hacia grave: si era **read-write**,
> `update.sh` con su cron **jala del registro sin que nadie mire** — cadena de
> suministro sobre la flota entera.
>
> ⚠️ **Dos huecos estructurales**: `apps/flota` **no esta en las 12 zonas** y **no
> tiene nota propia en la boveda**. Doce archivos, 116 pruebas y dos ADR.

> [!danger] 2026-09-07 · **B2 NO puede ir antes del alta, y el orden se invierte**
> El punto 1 del [ADR 0025](../../docs/adr/0025-acceso-de-soporte-a-una-instancia.md)
> manda `PermitRootLogin no` y un usuario `soporte`. Pero el aprovisionamiento **entra
> solo como `root@`**: `provision-instancia.sh:168`, `:193`, `:209`, `:221`, y
> `setup-droplet.sh:9` aborta si no es root porque **viaja por `ssh root@host 'bash -s'`**
> (`:23`).
>
> Construir B2 antes de `TH-ALTAS` significa que el **primer alta real desde el panel
> corra sobre codigo cambiado esa misma manana y nunca ejercitado**. Primero `ensayo2`
> con el codigo tal como esta; B2 despues, en su rama, sin aterrizar hasta que el alta
> este demostrada.
>
> Medido tambien: `setup-droplet.sh:134` sigue con `ufw allow 22/tcp` (abierto al mundo,
> no solo al PADRE), **no existe `infra/acceso/personas.yml`**, y no hay `LOGS_BUCKET`
> ni `SPACES_KEY` en la plantilla — o sea que **el punto 4, el rastro fuera de la
> maquina, no existe**, y el propio ADR dice que sin el los puntos 1 a 3 son higiene.

> [!important] 2026-09-07 · **ADR 0028: como entra cada quien** — Z12 reclamada y LIBERADA
> Decidido por Emiliano y escrito:
> [ADR 0028](../../docs/adr/0028-google-obligatorio-y-la-contrasena-para-los-cambios.md).
> **Google obligatorio** para toda cuenta del PADRE y para el **Dueño** de cada dominio
> nuevo; los usuarios normales eligen; y **para cambios, siempre contraseña**.
> Revisa y sustituye la decision del 20/08, que llevaba tres semanas registrada como
> vigente mientras el producto hacia lo contrario (🟡 IMPORTANTE 3 de la auditoria).
>
> **Es la decision, NO el codigo.** Lo que falta construir esta listado en el propio ADR,
> y es **Z1 · Auth 🔴**: el candado «solo Google» por usuario **no existe hoy** (cero
> coincidencias), `GOOGLE_OAUTH=0` es el valor que reparte la plantilla
> (`app.env.example:100`) y `exigir_reautenticacion` nace en `false`
> (`20260804_reautenticacion_individual.sql:34`).
>
> 🔴 **Punto abierto que BLOQUEA a PIXELED:** si el Dueño pierde su cuenta de Google y
> no fijo contraseña, **no hay puerta** — y el correo saliente del PADRE tampoco existe.
> Tres salidas escritas en el ADR; **hay que elegir una antes de aplicar el punto 2 a un
> cliente**.
>
> ⚠️ **Y un aviso de reparto de secretos**: si toda la flota comparte un solo cliente
> OAuth, el mismo `GOOGLE_CLIENT_SECRET` acaba en todos los droplets — **la misma
> objecion con la que F5.8 rechazo el JWT firmado**. Lo coherente es un cliente OAuth
> por instancia.

> [!warning] 2026-09-07 · La ficha de **F5.7 esta desalineada** — evidencia, sin replanear
> `docs/Plan_Instancias_Soberanas_v3.md:1681` sigue marcando F5.7 como **BLOQUEADA** por
> P2 y P3. **Las dos se cerraron el 20/08** y lo dice esta bóveda:
> [[ejecucion-plan-v3]]`:228` («no hay migracion; PIXELED nace como instancia nueva») y
> `:229` («todas nacen en la cuenta DO de la casa»). **No se toco el plan**: la regla es
> parar y mostrar la evidencia, no replanear. Espera decision.

> [!note] 2026-09-07 · Medido al arrancar el lunes
> `main` sigue **2 commits detras** de `fix/alta-sin-bit-de-ejecucion` (los dos de docs,
> ya empujados pero **sin fusionar** — el diario del 04/09 dice «todo fusionado» y no es
> exacto). Suites: **1073 unitarias en 100 archivos** y **112 en `apps/flota`**, verde,
> typecheck limpio; **e2e no medidas** (exigen build + el 5433).
>
> ⚠️ **La primera corrida del dia, en frio, da un rojo falso**: 11 timeouts de worker,
> 10 de 99 archivos sin correr y `npm error code 1` en 121 s. La segunda, 9,3 s y las
> 1073 en verde. No es del codigo. Y sigue varado el worktree `red2` (`384708b`,
> detached).

> [!success] 2026-09-04, cierre · **el traspaso del lunes esta escrito**
> `docs/Traspaso_20260904.md` — **empezar por ahi**. Trae los cuatro valores que faltan,
> de donde sale cada uno, y que los pasos 1, 2 y 4 de `TH-ALTAS` ya estan hechos: se
> arranca en el **paso 3**, no desde cero.
>
> Ya hay una solicitud `ensayo2` en la cola, en `pendiente`. **Sera la primera que
> ejecute el ejecutor, y eso crea un droplet de verdad** — desechable, y se destruye.

> [!important] 2026-09-04 · **F5.6 CERRADA**, y nace el panel de flota
> El droplet del ensayo está **destruido**. Las cuatro comprobaciones en verde, 75
> migraciones y **P13 contestada**: una instancia nueva nace en `MXN`.
>
> **Defecto 22, de seguridad:** el Dueño de una instancia nacía **sin obligación de
> cambiar** la contraseña que le genera el operador. Parecía cubierto por una prueba
> que lleva semanas en verde — pero prueba **otro camino**. Arreglado con su e2e vista
> en rojo primero.
>
> **Panel de flota desplegado** (ADR 0026): `space-os.io/flota/`, `padre` en `al-dia`.
> No tiene ninguna credencial: le pregunta al PADRE quién eres.
>
> **Alta desde el panel (ADR 0027): código completo, SIN desplegar.** El panel pide y
> el usuario `altas` ejecuta. Parado a propósito en el paso 3 de su tarjeta.
>
> 🗓️ **Los `.env` del ejecutor se ponen el LUNES 2026-09-07** — decidido el 04/09.
> Pasos 1 y 2 ya hechos. Detalle del día y lo que falta después, en [[2026-09-04]].
>
> ⚠️ **20 commits sin empujar** al cerrar el día.

> [!important] 2026-09-03, noche · **F5.6 EN CURSO** — hay un droplet vivo
> `ensayo` · `597612031` · `157.245.143.158`. Aprovisionado y con la base al dia;
> **falta DNS, certificado, arranque, bootstrap, comprobaciones y destruirlo**.
> Puertas 0, 1 y 2 en verde — no se repiten. Se retoma con
> `docs/evidencias/TH-F5.6_reanudar-20260904.txt`.
>
> **Cinco defectos nuevos (15-19), tres arreglados**: sin `--ssh-keys`, sin bit de
> ejecucion, sin esperar al 22, colgado por `needrestart`, y **nadie arranca la
> aplicacion** (19, sin codificar a proposito: se escribe cuando el arranque a mano
> lo demuestre). Rama `fix/alta-sin-bit-de-ejecucion`, **3 commits sin empujar**.
>
> ⚠️ La zona de `space-os.io` esta en **Cloudflare**, y el proxy por omision rompe
> el certificado de una instancia. Escrito en `docs/runbook-alta-de-owner.md:105`.
> Detalle del dia en [[2026-09-03]].

> [!warning] 2026-09-03 · **zonas todas LIBRES**, y la tarjeta de F5.6 corregida
> Nada reclamado. Trabajo del día: **Z12 · Docs** sobre `main`, sin código.
>
> `TH-F5.6` **no cerraba F5.6**: le faltaban las cuatro comprobaciones contra la
> aplicación que exige su ficha del plan —`signup` 503, `login-post` 401, el segundo
> `--bootstrap` en 404 y `update.sh --dry-run` en «sin cambios»—. Nace el
> **BLOQUE 6b**. Cotejo completo y la forma del fallo en [[2026-09-03]].
>
> Sigue en pie lo del 02/09 de abajo: las trampas de servidor y que los puntos 1‑3
> del acceso de soporte van **después** de F5.6.

> [!success] 2026-09-02 · el plan queda en DOS tareas, y las dos son instalar de cero
> **Zonas: todas LIBRES.** No hay ninguna reclamada, y no queda ninguna rama varada:
> se aterrizaron los 4 commits de bóveda del 31/08 y los 11 de
> `feat/ui-base-404-atajos`, y se borraron las siete ya fusionadas.
>
> **Cerradas hoy:** `F3.5` —DEMO deja de ser `next start` sobre el repo y pasa a ser
> un contenedor desde la imagen— y `F2.4`, que **constaba cerrada desde el 01/09 sin
> haberlo estado**. Quedan **`F5.6`** y **`F5.7`**, las dos de servidor.
>
> **Lo que hay que leer antes de tocar servidor** está en [[2026-09-02]] y en
> `docs/Traspaso_20260902.md`: cuatro trampas medidas, entre ellas que
> `systemctl disable spaces-demo` **borra** la unidad en vez de apagarla —y **aplica
> igual a `spaces-web`**— y que `instancia.env` **se sourcea**, así que un valor con
> espacios sin comillas hace que bash ejecute la segunda palabra.
>
> **Escrito y sin construir:** el modelo de acceso de soporte
> ([ADR 0025](../../docs/adr/0025-acceso-de-soporte-a-una-instancia.md), aceptado) y
> `docs/runbook-incidente-instancia.md`. Sus puntos 1-3 tocan `setup-droplet.sh`, así
> que **van después de F5.6**, no antes.
>
> ⚠️ **Todo lo que este tablero diga más abajo es del 27/08 o anterior.** Se conserva
> como historia; para el estado de hoy, [[ejecucion-plan-v3]].

> [!important] 2026-08-26 · Las Fases 3 y 4 quedan CERRADAS, con alcance declarado
> **Fase 3: 7 de 9.** Fuera `F3.5` y `F3.6`, las dos por **TH-P4** — y `F3.6`
> además **no debe** hacerse todavía: retirar el despliegue por SSH antes de que
> el canal funcione deja al proyecto **sin ningún mecanismo de despliegue**.
>
> **Fase 4: 3 de 4 con objeto.** El
> ⚠️ **Corregido el 2026-08-26 por el
> [ADR 0021](../../docs/adr/0021-demo-space-os-io-se-queda.md), que sustituye al
> 0020.** `demo.space-os.io` **SE CONSERVA**: es el nombre público de la
> demostración de las instancias hijas. **La tarjeta TH-F4.5 —borrar su registro
> A— queda CANCELADA.** El criterio 1 de `F4.5` pasa a **cumplido** y el 3 se
> **retira**. `F4.3` vuelve a **pendiente**, a la espera de decidir qué máquina
> sirve ese nombre.
>
> 🔴 **Condición aceptada, ya no tarea (ADR 0021).** Esa
> máquina sirve un sitio público con cinco organizaciones dentro hasta que su
> certificado venza el **2026-10-26**. **Abandonar el nombre no es retirarlo.**
>
> ⚠️ **Tres desfases corregidos hoy, todos del mismo tipo** — un documento que
> sobrevive a la decisión que lo invalida: el §6 del expediente pedía dos pasos
> anulados por el ADR 0020 **el mismo día**; las filas **F4.2 y F4.4** de
> [[ejecucion-plan-v3]] decían «ensayada en local» con su parte real hecha desde
> el 25/08; y no había entrada de bitácora del 26/08. **Quinta vez en esta rama.**
>
> 📄 Reporte para dirección: `docs/Reporte_Fases_3_y_4_20260826.md` y su PDF.

> [!important] 2026-08-24 · Lo que cambió hoy, en el tablero
> **Z9 · Datos** — nace `20260824_grants_tablas_futuras.sql`, la **72.ª**
> migración. Cierra el hallazgo **H1**: `alter default privileges` sin `for role`
> solo cubre lo que cree **el rol que aplicó la migración**, así que una tabla
> creada por otro rol nacía sin permisos **y sin error**. Repara en cada pasada,
> asegura por propietario derivado de `pg_tables`, y **aborta nombrando las
> tablas** si algo se escapa. ⚠️ **H2 queda abierto**: el `grant on all tables`
> incluye `schema_migrations`; estrecharlo toca **las dos** migraciones de GRANT
> a la vez.
>
> **Aprovisionamiento** — `bootstrap-auth.mjs` **valida el correo** desde hoy
> (`lib/validacion-email.mjs`): el 21/08 creó al Dueño del PADRE con el marcador
> `<el correo de Google del Dueño>` dentro. Y el epílogo de `setup-droplet.sh`
> dejó de mandar al modelo muerto (`apps/api`, comodín por tenant).
>
> **Infra** — nacen `infra/nginx/space-os.io.conf` (los dos vhosts) y
> `ecosystem.demo.config.js` (DEMO en el 3001). Los encabezados del proxy salen a
> `snippets/proxy-app.conf`, **en una sola copia**.
>
> ✅ **Los cuatro commits ROJO del 20/08 quedan AUDITADOS** — AMARILLO,
> [[auditoria-cuatro-rojo-20260820]]. **Ya no bloquean el merge.**
>
> 🛑 **Y el contexto que manda sobre todo lo demás:** se perdió el acceso al
> droplet `209.97.146.136`. Ver [[2026-08-24]].

---
# Tablero de zonas

> [!danger] 2026-08-27 · EL DROPLET VIEJO SE RETIRA — lo de abajo sobre él caduca
> **`209.97.146.136` ya no se usa** (decisión de Jochelo, 27/08) y **sus datos
> eran de prueba**: no hay organizaciones reales que rescatar. El plan v3 se
> escribió el 13/08, seis días antes de la corrección del 19/08 sobre
> `spaces_prod`, y por eso arrastraba tres censos y una migración contra datos
> que nunca fueron reales.
>
> **SEIS tareas quedan SIN OBJETO:** `F0.2`, `F1.1`, `F1.5`, `F7.1`, `F7.2`,
> `F7.3`. **La Fase 7 entera.** El plan pasa de **46 tareas a 40 con objeto**.
> (**`F0.1` no entra**: ya estaba CERRADA el 24/08 con medición — `signup 503`
> más `login 200`, que descarta que el 503 fuera una caída.)
>
> Todo lo que esta nota diga más abajo sobre **el destino de `rgb`, el censo de
> `spaces_prod`, migrar PIXELED o desenredar la Fase 7** describe un problema que
> **ya no existe**. Se conserva como historia; no es trabajo pendiente.
>
> **Y `demo.space-os.io` queda CERRADO por el [ADR 0024](../../docs/adr/0024-demo-space-os-io-es-la-demo-original-y-se-elimina.md),
> que sustituye al 0021:** ese nombre **es solo la demostración original y se
> eliminará**. No se mueve al PADRE, no se le emite certificado y no se le busca
> máquina. **`F4.3` queda SIN OBJETO** y el plan baja a **39 tareas con objeto**.
> Su certificado (26/10) pasa a ser **caducidad natural, no plazo**.
> **Ya no se pregunta.**
> Contexto: [[modelo-instancias-soberanas]] · `vault/07-Agentes/diario/2026-08-27`
>
> ⚠️ **SUSTITUIDO el 2026-11-05 por el [ADR 0050](../../docs/adr/0050-demo-space-os-io-vuelve-como-la-demo-en-el-droplet-viejo-de-g500.md)**: `demo.space-os.io` **no se elimina**, vuelve como la DEMO en el droplet viejo de g500 (guía `docs/evidencias/31-g500-viejo-como-demo-20261105.md`, sin correr). Lo de este recuadro es historia.


> [!warning] Reclama antes de escribir
> Protocolo completo en [[AGENTES]]. Si tu zona está `TOMADA`, **elige otra
> tarea** — no esperes.

**Estados:** `LIBRE` · `TOMADA` · `PAUSADA` · `REVISION`

## Zonas

| Zona | Estado | Agente | Archivos | Rama | Desde | Notas |
|---|---|---|---|---|---|---|
| Z1 · Auth 🔴 | LIBRE | — | — | — | — | ✅ **LIBERADA el 2026-10-21: SEG-21OCT aterriza en `main` y sale en `v0.12.0`.** **(21/10) SEG-21OCT, ROJO R1**: correcciones de la auditoria de seguridad del 21/10 — un Dueño solo lo restablece otro Dueño, cambiar la propia contraseña cierra las otras sesiones, limite de login tambien por cuenta. — ✅ **LIBERADA el 2026-10-07: la integración de las cinco ramas del 06/10 está en `main` (`f67d1611`).** **(06/10) INV-01, ROJO R1**: el alta de usuario puede mandar una invitación (enlace de 72 h para elegir contraseña). Sin migración. **(06/10) Verificado en su árbol:** typecheck limpio · **3415 unitarias en 247 archivos** · build · **e2e 893 de 895** (1 omitida; falla solo `grants-rol-app`, que necesita `docker run`) contra PostgreSQL 16.10 portátil con locale ICU. **Sin fusionar: ROJO R1, espera aprobación.** ✅ **la anterior, INTEGRA-RIESGOS, LIBERADA el 2026-10-06: INTEGRA-RIESGOS-Y-CALC fusionada en `main` (`a0bdd4c7`).** **(05/10) INTEGRA-RIESGOS, ROJO R1**: la cookie del tenant activo decide `Secure` con `cookieSecure()`. Ver el recuadro del 05/10 arriba. — ✅ **CERRADA (21/09): contraseña de cambios asignable por el Dueño, independiente del login — decisión explícita, ver ADR 0036.** Reintroduce `tenants.cambios_password_hash` (retirada por el ADR 0009) y `sesiones.desbloqueo_es_propio`, SOLO para el candado de dinero/catálogo; el reseteo de contraseña de terceros (`exigirReautenticacionSiempre`) sigue exigiendo la contraseña PROPIA, sin cambios, para no reabrir el hueco de impersonación que ese ADR cerró. Migración `20260921_restaura_contrasena_compartida_cambios.sql` verificada dos veces contra Postgres real y por la cadena completa de e2e (41/461+1). 1717 unitarias, typecheck limpio. Rama `feat/contrasena-compartida-control-cambios` **FUSIONADA el 21/09** por el PR #96 (`59f91b5`). La migracion llego a `spaces` y a `spaces_ver2` el 21/09 por la tarde: hasta entonces existia en `main` y **no en la base desde la que se presenta** (ver B35). — ✅ **ENCIERRO DEL PADRE ARREGLADO Y DESPLEGADO (08/09)** — PR #70, `4f3f897`, y el PADRE sirviendo desde `main` a las 16:04 UTC. Verificado por Jochelo entrando con Google: la pantalla de codigos **se ve** y el redirect es el candado, no el fallo. ⚠️ **`v0.4.0` NO lleva el arreglo** (etiqueta `745e956`, medido con `merge-base --is-ancestor`): la flota necesita `v0.4.1`. `exigir()` cortaba con 403 por los codigos (ADR 0028 · B2) y `AuthGate` pintaba «No se pudieron cargar los datos» **encima de `/codigos-recuperacion`**, que vive en `(shell)`. La redireccion estaba; la exencion de render, no. Ahora las dos salen de `salidaObligatoria()` en `compuerta.ts` — añadir un estado bloqueante ahi cubre los dos lados. La decision salio del `.tsx` porque `vitest.config.ts` no monta jsdom y ahi dentro no la probaba nadie: 15 casos en `compuerta.test.ts`, **9 en rojo antes del arreglo**. ▸ ✅ **B4 VERIFICADA (07/09)**: el 4.º cerrojo del bootstrap (Google obligatorio) con sus 4 e2e en verde, 13/13 en el archivo. ▸ ✅ **B1 CERRADA (07/09)** con e2e: 16 unitarias + 12 e2e contra Postgres real y **con el rol de la app**, no con el administrador —con el administrador la RLS no se aplica y un `qRaw` mal puesto pasaria inadvertido—. Nada de esto se USA todavia: no hay ruta ni pantalla. | ✅ **ADR 0018 CONSTRUIDO (25/08).** Un usuario puede FIJAR su primera contrasena sin teclear la anterior, con CUATRO condiciones a la vez: nunca puso la suya, la sesion se abrio con Google, tiene identidad vinculada, y NO cambia el correo en la misma peticion. La primera la hace de un solo uso. ▸ Nace `sesiones.metodo` (migracion 73) porque la sesion NO registraba como se abrio. ▸ `crearSesion` exige el metodo SIN default, a proposito. ▸ 9 pruebas, SEIS negativas. 851 unitarias · e2e 20/213+1 · `aislamiento` sin tocarse. · **ROJO-1 CERRADO (20/08), `a2353d6`, ROJO, NADA CORRIDO CONTRA PRODUCCION:** el Dueno de cada instancia dejaba de nacer con `SEED_PASSWORD ?? 'spaces123'` — **la misma en toda la flota, y el script la imprimia**. En el re-ensayo de la Fase 4 se entro con ella y el correo publico del Dueno: HTTP 200, sesion valida y los nueve modulos, incluidos `administracion` y `finanzas`. Bcrypt no protege de eso: no hay que romperla, hay que teclearla. Y el insert **no tocaba `debe_cambiar_password`** (columna `not null default false`, `20260804_reautenticacion_individual.sql:35`), asi que nacia con contrasena conocida **Y** sin obligacion de cambiarla — la peor combinacion. ✅ Ahora el alta **GENERA** la temporal, la guarda con `debe_cambiar_password = true` (el 403 de `auth.ts:167`, con `/api/auth/me` y `/api/perfil` abiertas para poder salir del estado) y la imprime **UNA vez y solo si creo la cuenta**. **`SEED_PASSWORD` se retira ENTERA**, no solo su valor por omision: una variable que fija la contrasena es el mismo riesgo en cuanto el aprovisionamiento la escriba una vez. 🔑 **Defecto NUEVO hallado al arreglar**: el `on conflict do update` **reescribia `password_hash`** — con una fija daba igual, con una generada **repetir el alta dejaria al Dueno fuera de su propia instancia**, y el script se anuncia idempotente. Cerrado con `xmax = 0`. El generador se **extrajo** a `apps/web/lib/password-temporal.mjs` (opcion (a)): dos copias de un generador de contrasenas divergen sin dar error. ⚠️ **Rompe los siete scripts de humo locales** que llevan `spaces123` dentro (`smoke-e2e`, `a1`–`a4`, `n1`, `e2e-prod-review`): contra una base recien dada de alta fallan por la contrasena y, aunque acertaran, por el 403. Es el precio, no un defecto de esos scripts. 🔵 **PENDIENTE y decidido, NO construido**: la decision del 20/08 de que el Dueno entre **solo con Google** supersede esto para esa cuenta — exige `GOOGLE_OAUTH` como requisito de entrega y **codigos de recuperacion, que no existen**. Tarea propia. — **F2.6 hecha (14/08), ROJA:** el autoregistro sale del build y **cambia de polaridad**. La bandera pasa de `NEXT_PUBLIC_AUTOREGISTRO` a `AUTOREGISTRO` y ahora **solo `=1` enciende**: ausente = APAGADO, al revés que antes (`!== '0'`). Si tocas esto, el fail-closed es el punto, no un detalle. Estaba roto en dos mitades opuestas: el SERVIDOR ya funcionaba en runtime (503/400 con la misma imagen), pero el CLIENTE venía horneado y horneado ENCENDIDO — `/login` se prerrenderiza y su HTML traía el botón «Crear cuenta» dentro, así que cada instancia habría enseñado un botón que contesta 503. Arreglado por `/api/auth/metodos/`, que ahora devuelve `{"google":…,"autoregistro":…}`; **la vía de props desde el layout NO sirve**, se resolvería en el mismo render de build. `aislamiento.e2e.test.ts` pasó SIN TOCARSE: su bloque `:200-213` ya está obsoleto pero se retira en un release posterior (expand → contract). El arnés `servidor-e2e.ts` fija `AUTOREGISTRO: '0'` explícito aunque ausente ya bastaría. **T-02 hecha (13/08):** `bootstrap-auth.mjs` ya **no tiene base por omisión**. Caía en `postgresql://spaces:spaces@localhost:5433/spaces` — la base de desarrollo con DATOS REALES, con el rol `spaces` **superusuario y `rolbypassrls`** (verificado en `pg_roles`), o sea saltándose hasta la RLS `FORCE` de `usuarios`. Era inerte mientras el insert moría con 42P10; **T-01 lo volvió operativo y con eso lo activó**. Ahora `DATABASE_URL` es obligatoria: si falta, aborta con salida 1 diciendo qué falta y cómo pasarla (bash y PowerShell). Apuntar a `spaces` sigue siendo legítimo, pero hay que **decirlo**. Probado en una base desechable (`spaces_t02_test`, ya destruida): dos corridas, 1 usuario en `rgb`, 36 permisos. **T-01 hecha (13/08):** `bootstrap-auth.mjs` estaba roto de antes, no a punto de romperse — fallaba SIEMPRE con 42P10 porque `on conflict (email)` no infiere el índice funcional `usuarios_email_lower_uidx` (`db/schema.sql:72`). Aislado eso, salía el 23502 por `tenant_id`. Se arreglaron las dos en el mismo insert: el conflicto va por `lower(email)` y la organización se resuelve por SLUG (`select … from tenants where slug='rgb'`), nunca por uuid. Si el tenant falta, **aborta con salida 1**: esa forma de insert afecta 0 filas y termina con éxito, el no-op silencioso de R2. Sesión externa cerró el 07/08 y **commiteó todo** (`e7c3517`). Google verificado en producción; ADR 0012 enmendado; `/login` ya redirige con sesión. **DESPLEGADO el 10/08**: `password_resets` aislada en producción, con respaldo y ensayo previos. El invariante de hardening vuelve a dar 0 tablas sin RLS. |
| Z2 · Tenant 🔴 | LIBRE | — | — | — | — | ✅ **LIBERADA el 2026-10-06: INTEGRA-RIESGOS-Y-CALC fusionada en `main` (`a0bdd4c7`).** **(05/10) Integrado en INTEGRA-RIESGOS** — el reclamo de `agente-rls-comentarios` (rama `docs/rls-comentarios-y-tickets`) pasa a esta rama; lo de abajo es su nota. — **(05/10) Comentarios RLS corregidos, sin cambio de comportamiento**: `tenant.ts` decia «la conexion sigue siendo superuser, asi que RLS no aplica» y `auth.ts`/`tenant.ts`/`db.ts` daban `usuarios` por exenta; es fail-closed + FORCE (`20260720_hard1_usuarios_rls.sql:136-141`) y se lee por las `auth_*` SECURITY DEFINER. La nota documenta la excepcion fail-open de `tickets` (ADR 0038). Sin fusionar ni empujar. — ✅ **B11 CERRADO (21/09): pantalla de costo de mano de obra por tipo de OT.** El PATCH y el saneo ya existian (`app/api/config/route.ts`, `sanearCostosOt`); faltaba solo la UI. Tarjeta `CostosOtCard` en Administracion → pestaña Configuracion, con un input por tipo vigente (excluye `MONTAJE_DIGITAL`). Que solo viajen los tipos TOCADOS y que vaciar un campo mande `null` explicito (vs. omitirlo si nunca se toco) salio a `lib/costos-ot-payload.ts` con su propia prueba — 10 casos, TDD en rojo antes — porque `vitest.config.ts` no monta jsdom y nada de un `.tsx` se prueba con unitarias. 1708 unitarias en verde, typecheck limpio. Nota actualizada: [[operaciones-y-ot]]. — ✅ **LIBERADA el 2026-09-18: el PR #91 aterrizo en `main`** (`ac4f71c`). 68 commits, 111 archivos, 4 migraciones, 8 endpoints. Verificado en el arbol fusionado ANTES del PR —typecheck limpio, 130 archivos / 1631 unitarias, 38 / 409 e2e, `aislamiento.e2e.test.ts` sin tocarse— y despues por `ci.yml` en maquina limpia, que es la comprobacion que ninguno de nosotros podia dar. **El historico de esta zona queda debajo.** ✅ **OLA 2 FUSIONADA el 2026-09-18 en `integra/entidades-y-reportes`, y con CERO conflictos** — contra los cuatro del 17/09. Lo que lo consiguio fue el reparto POR ARCHIVOS y que ningun agente tocara los cinco compartidos: los consolido el orquestador en un solo pase. **Medido sobre el arbol fusionado, no sobre las ramas:** typecheck limpio · `npm test` **1430 en 121 archivos** (1250 + 44 + 62 + 58 + 16, cuadra exacto) · `npm run build` verde · e2e **36 archivos / 390 pruebas + 1 saltada** con `aislamiento.e2e.test.ts` verde y sin tocarse. ⚠️ **La fusion destapo un defecto real**: `scripts/semilla-demo.test.ts` dejaba de PARSEAR porque el .mjs lleva shebang y Vitest no lo limpia cuando la linea acaba en CRLF — git guarda LF y convierte al hacer checkout, asi que la prueba pasaba en el arbol donde se escribio y moria en otro, con el mismo commit. Congelado en `.gitattributes` con `text eol=lf`. ⚠️ **NADIE HA VISTO NINGUNA PANTALLA RENDERIZADA**: `/reportes` y `/bienvenida` estan verificadas por pruebas y build, no por ojos. Falta esa pasada. ⚠️ **OLA 2 (18/09) · `cuestionario-bienvenida`, con ROJO AUTORIZADO POR JOCHELO el 18/09** — y el diseno lo usa lo MENOS posible, a proposito: el cuestionario vive DESPUES del alta, no dentro. **El flujo de alta no se toca** (`cuentas-controller.ts`, `crearTenant`, y sobre todo la puerta de UN SOLO USO del bootstrap, que se cierra para siempre en cuanto existe una organizacion). «Falta contestarlo» se DERIVA de que el tenant no tenga ninguna entidad fiscal, y los defaults de los formularios se derivan de los roles: **cero migracion y cero estado que sincronizar**. Reparto por archivos: NO toca los cinco compartidos, ni `lib/modulos.ts` ni `nav.ts` (los tiene `pantalla-reportes` esta ola) — si necesita entrada de menu o de modulo, la reporta y la integra el orquestador. ✅ **F5.3, F5.4, F5.5 y F6.1 HECHAS (26/08).** Plantillas de instancia (`infra/env/app.env.example` + `instancia.env.example` + `instancia.conf.tpl`), `provision-instancia.sh` con su runbook, y `GET /api/version`. ▸ **DOS plantillas de entorno y no una**: `update.sh` ya separaba su config (`:306`) de la de la app (`:527`); juntarlas metia las credenciales de la base en el shell del actualizador. ▸ La tarea pedia `NEXT_PUBLIC_AUTOREGISTRO` en la plantilla y esa bandera esta MUERTA desde F2.6 -- hay una prueba que prohibe que reaparezca. ▸ `SALUD_URL` pasa a `/api/version`, que CONSULTA LA BASE: la anterior (`/api/auth/metodos/`) contesta 200 con Postgres muerto, que es como estuvo el PADRE cuatro dias. ▸ F5.5 preparada y SIN FUSIONAR en `chore/retirar-scripts-pista-archivada`: depende de F3.6, que la hace una persona. 867 unitarias · e2e 23 archivos / 234+1. ▸ ✅ **F5.2 HECHA (26/08).** `POST /api/bootstrap` da de alta la PRIMERA organizacion de una instancia recien aprovisionada. TRES cerrojos a la vez: `BOOTSTRAP_TOKEN` en el entorno, que coincida, y `tenants` VACIA. El tercero la hace irrepetible sin que nadie tenga que acordarse de retirar la variable. ▸ Todo rechazo responde **404, nunca 401**: un 401 confirmaria que la ruta existe, y esta ruta viaja en la imagen de TODA la flota. ▸ Trampa que se comprobo a proposito: los 4 negativos esperan 404, que es tambien lo que devuelve una ruta inexistente -- pasarian aunque no hubiera codigo. Se verifico MUTANDO los tres cerrojos: los 6 casos caen. ▸ Se reutiliza `registrarCuentaCtrl` para que las tres puertas del alta no diverjan. 858 unitarias · e2e 22 archivos / 225+1 · `aislamiento` y `servidor-e2e` sin tocarse. ▸ ✅ **F5.1 HECHA (26/08).** La organizacion y su Dueno nacen JUNTOS o no nacen. Antes eran dos llamadas sueltas y si fallaba el usuario el tenant SOBREVIVIA: quedaba una organizacion sin nadie dentro, ocupando su slug. ▸ Nace `withTxBootstrap` en `db.ts`: transaccion que empieza SIN tenant y deja fijar el GUC a mitad, cuando el id ya existe. `withTenantTx` no servia -- fija el tenant DE LA SESION, y en un alta no hay sesion. ▸ `crearTenant` y `crearUsuario` aceptan un `client` opcional; NO se duplicaron. ▸ Probado con un TRIGGER que revienta el INSERT de usuarios: una unitaria no lo veria porque un mock no tiene transacciones. 858 unitarias · e2e 21 archivos / 219+1 · `aislamiento` sin tocarse| |
| Z3 · Inventario 🟡 | REVISION | agente-space-eyes | `lib/server/space-eye.ts`, NUEVOS `app/api/space-eyes/**`, `lib/data/space-eyes-api.ts`, `components/demo/space-eyes/`, `/space-eyes/**`, `lib/space-eyes-*.ts` | `feat/space-eyes-con-mejoras` | 07/10 | **07/10 · Responsivo, manuales y el código de Space Eye en la rama:** el módulo se ve bien de 390 a 2560 px (tarjetas en vez de tablas en celular, encabezados que bajan los botones, cuadrícula hasta 6 columnas, foto y vivo con tope de 70vh), verificado con capturas sin ventana; `vault/08-Manuales/manual-tecnico-space-eyes.md` NUEVO y el de usuario con 15 capturas; `REVISION-SPACE-EYES.md` en la raíz para Emiliano y su agente; **carpeta `space-eye/` con TODO el historial del repo de Space Eye** (servidor, agentes, app), para que la revisión y la imagen de producción salgan de un solo lugar. — **07/10 · Campañas de Operaciones → foto de prueba en la pantalla** (Space Eye: migración 024, Raspberry 0.7.4, APK 0.16.3): NUEVO `lib/server/space-eyes-campanas.ts` LEE reservas CONFIRMADA de campañas CONFIRMADA/ACTIVA con su creativo VALIDADO (qConTenant, solo lectura) y manda la lista completa a Space Eye (`POST campaigns/sincronizar`, origen `spaceos:<tenant>`), con el arte solo si cambió. ⚠️ Toca FUERA del módulo, una línea cada uno y sin cambiar su comportamiento: `app/api/estado/route.ts` (sincroniza aparte de la respuesta, respiro 2 min), `app/api/creatividades/[id]/route.ts`, `app/api/campanas/[id]/confirmar/route.ts` y `lib/server/creativos-controller.ts` (`avisarCambioDeCampanas()`, nunca lanza). NO toca `campanas-repo.ts` ni `creativos-repo.ts`. `CampanasEyes.tsx` marca «De Operaciones» sin editar. Unitarias `space-eyes-campanas.test.ts` 8/8; consulta probada en Postgres 16 real. Manual §5.2. — **07/10 · Fotos de creativos juntas cada 2/4/8/12 h y aviso al instante de pantalla apagada** (Space Eye: migracion 023, Raspberry 0.7.3, APK 0.16.2): en Creativos, «Mandar las fotos nuevas» (al momento o juntas, una por creativo, la mas nitida), aviso de que mirar por intervalos pierde los creativos que salen una vez, y medidor de datos del chip del mes contra 4 GB; en Pantalla y fallas, el interruptor del aviso rapido, y la Raspberry 0.7+ ya cuenta como equipo que vigila. Solo `CreativosConfig.tsx` y `PantallaConfig.tsx`; manual seccion 5.1. — **07/10 · Un solo QR / un archivo de microSD para varios equipos** (`9f1eb57e`, manual seccion 4). — **07/10 · Etapa 4 — ROJO (R2/R7), ESPERA A EMILIANO:** activar Space Eyes por empresa con la licencia firmada (`modulos`, `apps/flota/modulo.mjs`, columna en el panel), `update.sh` baja la licencia del padre con `LICENCIA_DEL_PADRE=1` (E150–E155, 2 mutantes), `reporte.mjs` la sirve por token, `instalar-hijo.sh --con-eyes` escribe la bandera, y el alta del panel con `con_eyes` (--con-eyes, DNS eyes., 2 GB). Sin las banderas, todo como antes. Ver ADR 0041 § Etapa 4. — **07/10 · Etapa 3 (repo Space Eye 27234bc): mudanza remota de equipos** con regreso automatico; aqui solo el manual (seccion 6). — **07/10 · Etapa 2: vincular equipos con codigo de un solo uso.** "Agregar dispositivo" genera el codigo (QR para telefono; archivo de la microSD para Raspberry que se instala sola con cloud-init; codigo para PC), lista y cancela; la puerta deja pasar `vinculaciones` y manda quien lo genero. Dependencia nueva: `qrcode-generator` 1.4.4 (MIT, sin dependencias). Manual en `vault/08-Manuales/manual-space-eyes.md`. — **07/10 · Etapa 1 de la integracion definitiva:** sin Space Eyes la empresa ve una DEMOSTRACION (datos de ejemplo marcados, "Solicitar activacion" abre un ticket); con su servidor de camaras caido, un aviso claro; equipos "pendiente de vincular" y "sin comunicacion". Todo en el layout de `/space-eyes`. — **06/10 · Raspberry operada desde SPACE OS:** boton "Reiniciar equipo" (REBOOT_DEVICE, solo Raspberry) en la ficha > Equipo; con el agente 0.7.0 (repo Space Eye) que se actualiza, instala lo que necesita y vigila la pantalla como el telefono. — **01/10 (tarde) · el panel entero de Space Eye dentro del modulo:** Galeria, Graficas, Ajustar texto, Programacion, Campanas, Verificacion y Fallas como paginas de `/space-eyes/`, y la ficha con pestanas (Fotos, En vivo, Pantalla y fallas, Creativos, Equipo); todo por la puerta `/api/space-eyes/se/`. Revisado en local con los 7 equipos reales. — **01/10 · Space Eyes con las mejoras de octubre (EN CURSO):** el modulo Space Eyes del 21/09 (lista, ficha, captura, alta) traido a `main` actual, con llave de servicio en vez de usuario y contraseña, y lo nuevo de Space Eye: fallas de pantalla, creativos detectados y espejo V2. AMARILLO: no toca sesion, tenant, migracion ni dinero (usa `inventario.ver`/`inventario.crear` tal cual). — ANTES: **ALM-01 (30/09): el almacén por tipo** (vehículo, herramienta, pantalla, equipo, cámara…). Commit 1 SIN migración, listo para revisión. Commit 2 con la migración `20261001_almacen_datos_por_tipo.sql` (placas, marca, modelo, serie, ubicación) **PENDIENTE DE APROBACIÓN DEL DUEÑO**: no fusionar sin su visto bueno. — ✅ **LIBERADA el 2026-09-18: el PR #91 aterrizo en `main`** (`ac4f71c`). 68 commits, 111 archivos, 4 migraciones, 8 endpoints. Verificado en el arbol fusionado ANTES del PR —typecheck limpio, 130 archivos / 1631 unitarias, 38 / 409 e2e, `aislamiento.e2e.test.ts` sin tocarse— y despues por `ci.yml` en maquina limpia, que es la comprobacion que ninguno de nosotros podia dar. **El historico de esta zona queda debajo.** ✅ **2026-09-18 · el selector de via de Inventario, con relieve y separado** (fusionada en `integra/entidades-y-reportes`). El boton activo llevaba `bg-surface-2` (crema) DENTRO de un contenedor `bg-surface` (blanco): mas oscuro que su propio fondo, o sea que se leia HUNDIDO, justo lo contrario del relieve que se pretendia — por eso anadir sombra a secas no habria funcionado. Se invierte figura y fondo: el riel es el crema y la pastilla activa la blanca, con `border-border-strong` y `shadow-sm`. Separacion con `gap-1.5` y `p-1`. Las clases se calculan en UNA funcion y no cuatro veces, que es la misma leccion de los dos catalogos de permisos que divergieron. ▸ Anadido el anillo de foco: no tenian NINGUNA marca de foco y `ring-accent` es la convencion que documenta `demo.css:141`. ▸ **Solo tokens que ya existian**, asi que el tema oscuro sigue bien. ⚠️ **Verificado que Tailwind EMITE las seis clases en el CSS del build** — el riesgo real aqui no es TypeScript, es una clase que no se genera y se queda sin efecto sin avisar. ⚠️ **NO abierto en un navegador**: compila y las reglas existen, nadie ha visto como queda. **Sin desplegar (10/08):** `rowToSitio` lleva un tercer parámetro `conMedia`; los listados van sin galería y `SiteFicha` la pide a `/api/sitios/:id/media`. Si añades un consumidor de `sitio.fotos`, recuerda que en los listados llega `[]` — mira `tieneFotos` — DE MAIN: **(05/10) Estado normalizado**: decía «LIBERADA (30/09: migracion APROBADA por el dueno, integrada en `integra/2026-09-30`)», que no es un estado válido; ALM-01 está en `main` (`20261001_almacen_datos_por_tipo.sql`, `bfee9ff5`), así que es **LIBRE**. ⚠️ `origin/feat/space-eyes-con-mejoras` (01/10, sin fusionar) la reclama en su copia del tablero (ver arriba). — **ALM-01 (30/09): el almacén por tipo** (vehículo, herramienta, pantalla, equipo, cámara…). Commit 1 SIN migración, listo para revisión. Commit 2 con la migración `20261001_almacen_datos_por_tipo.sql` (placas, marca, modelo, serie, ubicación) **PENDIENTE DE APROBACIÓN DEL DUEÑO**: no fusionar sin su visto bueno. — ✅ **LIBERADA el 2026-09-18: el PR #91 aterrizo en `main`** (`ac4f71c`). 68 commits, 111 archivos, 4 migraciones, 8 endpoints. Verificado en el arbol fusionado ANTES del PR —typecheck limpio, 130 archivos / 1631 unitarias, 38 / 409 e2e, `aislamiento.e2e.test.ts` sin tocarse— y despues por `ci.yml` en maquina limpia, que es la comprobacion que ninguno de nosotros podia dar. **El historico de esta zona queda debajo.** ✅ **2026-09-18 · el selector de via de Inventario, con relieve y separado** (fusionada en `integra/entidades-y-reportes`). El boton activo llevaba `bg-surface-2` (crema) DENTRO de un contenedor `bg-surface` (blanco): mas oscuro que su propio fondo, o sea que se leia HUNDIDO, justo lo contrario del relieve que se pretendia — por eso anadir sombra a secas no habria funcionado. Se invierte figura y fondo: el riel es el crema y la pastilla activa la blanca, con `border-border-strong` y `shadow-sm`. Separacion con `gap-1.5` y `p-1`. Las clases se calculan en UNA funcion y no cuatro veces, que es la misma leccion de los dos catalogos de permisos que divergieron. ▸ Anadido el anillo de foco: no tenian NINGUNA marca de foco y `ring-accent` es la convencion que documenta `demo.css:141`. ▸ **Solo tokens que ya existian**, asi que el tema oscuro sigue bien. ⚠️ **Verificado que Tailwind EMITE las seis clases en el CSS del build** — el riesgo real aqui no es TypeScript, es una clase que no se genera y se queda sin efecto sin avisar. ⚠️ **NO abierto en un navegador**: compila y las reglas existen, nadie ha visto como queda. **Sin desplegar (10/08):** `rowToSitio` lleva un tercer parámetro `conMedia`; los listados van sin galería y `SiteFicha` la pide a `/api/sitios/:id/media`. Si añades un consumidor de `sitio.fotos`, recuerda que en los listados llega `[]` — mira `tieneFotos` |
| Z4 · Arrendadores 🔴 | LIBRE | — | — | — | — | ✅ **LIBERADA el 2026-10-07: CONTRATO-CAMBIOS en `main` (`47ee0a98`), migración aprobada por el dueño y CI en verde.** **(07/10) CONTRATO-CAMBIOS, ROJO R4 + migración (forma por aprobar)**: cambiar un contrato de arrendador antes de firmarlo, con quién lo propuso y su historial. ✅ **LIBERADA el 2026-09-18: el PR #91 aterrizo en `main`** (`ac4f71c`). 68 commits, 111 archivos, 4 migraciones, 8 endpoints. Verificado en el arbol fusionado ANTES del PR —typecheck limpio, 130 archivos / 1631 unitarias, 38 / 409 e2e, `aislamiento.e2e.test.ts` sin tocarse— y despues por `ci.yml` en maquina limpia, que es la comprobacion que ninguno de nosotros podia dar. **El historico de esta zona queda debajo.** ✅ **OLA 4 CERRADA Y FUSIONADA el 2026-09-18, sin un solo conflicto.** ▸ **El agujero R2 esta CERRADO y lo reprodujo el orquestador**: el insert cruzado que pasaba en silencio ahora lo rechaza la base (`entidad_roles_entidad_tenant_fkey`). Las tres FK van contra `(id, tenant_id)`. Dos sutilezas medidas: `on delete set null` EXIGE lista de columnas o borrar una entidad fallaria en vez de dejar el documento «sin asignar», y `MATCH SIMPLE` es lo que permite que «sin asignar» siga entrando. ▸ **Tres huecos que solo se vieron abriendo la pantalla**, y pasaron typecheck + 1542 unitarias + 409 e2e: el selector del contrato solo existia si estaba INCOMPLETO, asi que un contrato VIGENTE no tenia forma de asignar su razon social. ▸ **m2 por caras CERRADO por Jochelo**, con el doble conteo medido: ningun campo de dinero se movio. ▸ La quinta dimension `luz` con reparto por predio, reusando `rentaAtribuidaPorSitio` MOVIDA y no copiada. ▸ **La entrada de menu de `/energia` NO era cosmetica**: `moduloDe()` devuelve null para lo que el NAV no conoce y `AuthGate` deja pasar a cualquier rol interno — el propio archivo declara que el NAV ES el control de acceso por ruta. **Medido sobre el arbol fusionado:** typecheck limpio · **130 archivos / 1631 pruebas** · build verde · e2e **38 archivos / 409 pruebas + 1 saltada**. El censo delato la tabla nueva por CUARTA vez (43 -> 44) y se actualizo a conciencia. ⚠️ **OLA 4 (18/09) · `multi-entidad-uso`** — decision de Jochelo: multi-entidad se ensena COMPLETO el 14/10. Pantalla de razones sociales + selector en contrato y comprobante. **Precondicion de seguridad: cierra H3**, medido por el supervisor —una fila puede colgarse de la razon social de OTRA organizacion porque las FK son planas y no pasan por RLS; hoy no se alcanza porque el repo valida antes, y se vuelve alcanzable al cablear el selector—. Migracion de FK compuesta, cubierta por el ROJO que Jochelo autorizo para la familia de entidades. **Tiene las e2e en EXCLUSIVA** (toca dinero y tenant). Dueno de `lib/modulos.ts` y `nav.ts` esta ola. ✅ **OLA 2 FUSIONADA el 2026-09-18 en `integra/entidades-y-reportes`, y con CERO conflictos** — contra los cuatro del 17/09. Lo que lo consiguio fue el reparto POR ARCHIVOS y que ningun agente tocara los cinco compartidos: los consolido el orquestador en un solo pase. **Medido sobre el arbol fusionado, no sobre las ramas:** typecheck limpio · `npm test` **1430 en 121 archivos** (1250 + 44 + 62 + 58 + 16, cuadra exacto) · `npm run build` verde · e2e **36 archivos / 390 pruebas + 1 saltada** con `aislamiento.e2e.test.ts` verde y sin tocarse. ⚠️ **La fusion destapo un defecto real**: `scripts/semilla-demo.test.ts` dejaba de PARSEAR porque el .mjs lleva shebang y Vitest no lo limpia cuando la linea acaba en CRLF — git guarda LF y convierte al hacer checkout, asi que la prueba pasaba en el arbol donde se escribio y moria en otro, con el mismo commit. Congelado en `.gitattributes` con `text eol=lf`. ⚠️ **NADIE HA VISTO NINGUNA PANTALLA RENDERIZADA**: `/reportes` y `/bienvenida` estan verificadas por pruebas y build, no por ojos. Falta esa pasada. ✅ **HECHO Y SIN FUSIONAR (17/09), commit `7545a6a`** — las dos suites en verde: **1186 unitarias en 106 archivos** y **e2e 375 + 1 saltada en 35 archivos**, `typecheck` limpio. Migracion aplicada **solo en local**: receta completa con el runner sobre base desechable (80 aplicadas, salida 0), 2.ª pasada «0 aplicadas» y el archivo reaplicado encima sin error. **NADA contra ningun servidor.** ⚠️ Tres cosas que conviene saber antes de tocar esto: (1) el censo de `esquema-sin-owner.e2e.test.ts` **sube de 40 a 43** —tres tablas nuevas—, lo delato el propio arnes y esta actualizado a conciencia; (2) el runner **no puede aplicar contra el 5433**: aborta con salida **3** por CINCO migraciones ajenas con checksum divergente, y ninguna es la nueva — desatascarlo pide `--forzar-checksum` sobre archivos de otros y eso lo decide una persona; (3) el guard del tenant se comprobo **mutandolo** (quitar el `and tenant_id` de `rolesDeEntidad` pone dos casos en rojo y nombra la consulta). **No hay pantalla**: solo backend. 🔨 **entidades fiscales del OWNER.** El catalogo de razones sociales PROPIAS (quien paga la renta, quien compra activos, quien tramita licencias, quien vende). **No confundir con `arrendador_razon_social`**, que es la razon social del arrendador —quien me cobra—: esa se queda como esta. Se añade `contratos_arrendamiento.entidad_id` **nullable a proposito** (las filas viejas se pintan «sin asignar»). ⚠️ **`entidad_id` NO es frontera de seguridad**: la unica sigue siendo `tenant_id` con RLS, y toda consulta lleva `and tenant_id = $n` explicito. Detalle en [[02-Backend/entidades-fiscales]]. — **INC-07 desplegado el 10/08** (`7d27d25`). `arrendadores_tenant_rfc_uq` hace único el RFC por organización; el nombre repetido avisa con 409 y se puede confirmar. Antes de tocar el alta: `docs/adr/0013-altas-que-no-se-pueden-duplicar.md`. **11/08:** el alta guarda `direccion` (no lo hacía) y la lista permite editar arrendadores ya dados de alta — el `PATCH` existía y no lo llamaba ninguna pantalla. El contrato exige ese domicilio DOS veces|
| Z5 · Comercial 🟡 | TOMADA | Claude (orquestador) + subagentes | `lib/seguimiento-campana.ts`, `lib/server/seguimiento-publico-*`, `lib/server/imprenta-visible-*`, `app/(app)/p/[id]/page.tsx`, `components/demo/propuestas/` | `feat/seguimiento-campana-publica` | 17/11 | **(17/11) SEG-CLIENTE**, ROJO R2+R3, espera aprobación. ✅ **LIBERADA el 2026-10-22: NEG-01 lista en `feat/comercial-negociacion` (PR #99, CI en verde con 42 e2e propias); la fusiona el dueño.** **(22/10) NEG-01 · Comercial negociación funcional, ROJO R3 (migración, forma aprobada por el dueño el 21/10)**: encima de `prospectos` — contactos, ofertas al dueño, competencia, notas, visibilidad, medidas y ubicación (buscador + pin; GPS pendiente). ✅ **LIBERADA el 2026-10-07: CPS-CPM-FOLIO en `main` (`b1a56309`), aprobada por el dueño y empujada; entra en las novedades de v0.10.0.** **(07/10) CPS-CPM-FOLIO, ROJO R4 (precio)**: «Por spot» pasa a llamarse CPS (costo por salida); unidad nueva CPM (costo por millar, la cantidad son millares de impactos); la campaña toma el folio de su propuesta y cada extensión le suma .1, .2… Sin migración. **Hecha en `641286c8`, sin fusionar (ROJO R4, espera aprobación).** Verificado en su árbol: typecheck limpio · 3517 unitarias · build · e2e 935 de 937 (1 omitida; falla solo `grants-rol-app`, que necesita `docker run`) · 8 mutantes muertos. ✅ **LIBERADA el 2026-10-06: INTEGRA-RIESGOS-Y-CALC fusionada en `main` (`a0bdd4c7`).** **(05/10) INTEGRA-RIESGOS, ROJO R4**: quitar un paquete ya no deja la propuesta por encima del tope. Ver el recuadro del 05/10 arriba. — **F1.3 hecha (13/08):** `cupoGlobalClientes()` lee `config_negocio` filtrando por `tenant_id` con el GUC, no solo apoyada en la RLS. La firma NO cambió. **INC-03 desplegado y CONFIRMADO el 10/08** junto con INC-09 (`484e768`). El barrido corrio a las 11:57 y movio las 2 campanas del ensayo en seco (`KFC`, `Propuesta para cliente 1`), ni una mas. `recomputarEstadoCampanas()` en `campanas-repo.ts` sincroniza `estado_comercial` con el calendario desde `/api/estado`. Si tocas la definición de «publicada», está en la constante `SQL_PUBLICADA` y la comparten las dos reglas — y `pipelineStage()` usa el mismo criterio para `instalada`: cámbialos juntos |
| Z6 · Operaciones 🟡 | LIBRE | — | — | — | — | ✅ **LIBERADA el 2026-09-18: el PR #91 aterrizo en `main`** (`ac4f71c`). 68 commits, 111 archivos, 4 migraciones, 8 endpoints. Verificado en el arbol fusionado ANTES del PR —typecheck limpio, 130 archivos / 1631 unitarias, 38 / 409 e2e, `aislamiento.e2e.test.ts` sin tocarse— y despues por `ci.yml` en maquina limpia, que es la comprobacion que ninguno de nosotros podia dar. **El historico de esta zona queda debajo.** ✅ **OLA 4 CERRADA Y FUSIONADA el 2026-09-18, sin un solo conflicto.** ▸ **El agujero R2 esta CERRADO y lo reprodujo el orquestador**: el insert cruzado que pasaba en silencio ahora lo rechaza la base (`entidad_roles_entidad_tenant_fkey`). Las tres FK van contra `(id, tenant_id)`. Dos sutilezas medidas: `on delete set null` EXIGE lista de columnas o borrar una entidad fallaria en vez de dejar el documento «sin asignar», y `MATCH SIMPLE` es lo que permite que «sin asignar» siga entrando. ▸ **Tres huecos que solo se vieron abriendo la pantalla**, y pasaron typecheck + 1542 unitarias + 409 e2e: el selector del contrato solo existia si estaba INCOMPLETO, asi que un contrato VIGENTE no tenia forma de asignar su razon social. ▸ **m2 por caras CERRADO por Jochelo**, con el doble conteo medido: ningun campo de dinero se movio. ▸ La quinta dimension `luz` con reparto por predio, reusando `rentaAtribuidaPorSitio` MOVIDA y no copiada. ▸ **La entrada de menu de `/energia` NO era cosmetica**: `moduloDe()` devuelve null para lo que el NAV no conoce y `AuthGate` deja pasar a cualquier rol interno — el propio archivo declara que el NAV ES el control de acceso por ruta. **Medido sobre el arbol fusionado:** typecheck limpio · **130 archivos / 1631 pruebas** · build verde · e2e **38 archivos / 409 pruebas + 1 saltada**. El censo delato la tabla nueva por CUARTA vez (43 -> 44) y se actualizo a conciencia. ⚠️ **OLA 4 (18/09) · `consumo-energia`** — decision de Jochelo: **captura mensual por predio, la hace operaciones**. Es la quinta dimension que pidio el jefe y la unica sin NADA empezado. Tabla `consumos_energia`, formulario de captura y la dimension `luz` del reporte. **El medidor es del PREDIO, no de la pantalla**, asi que el consumo se reparte entre sus pantallas reusando `rentaAtribuidaPorSitio()` — el reparto ya existe y esta probado, no se reinventa. **NO corre e2e**: el 3311 lo tiene `multi-entidad-uso`. No toca `nav.ts` ni `lib/modulos.ts`: reporta la linea que necesita. —|
| Z7 · Finanzas 🔴 | LIBRE | — | — | — | — | ✅ **LIBERADA el 2026-10-21: COB-COMP aterrizó en `main` dentro de `v0.12.0` (merge `4a966305`, CI en verde con las e2e; `v0.12.0` etiquetada y publicada por «Release»).** **(19/10) COB-COMP, ROJO R4**: el comprobante de cada pago de cliente. **Aprobado por el dueño el 19/10; sin fusionar todavía.** — ✅ **LIBERADA el 2026-10-07: la integración de las cinco ramas del 06/10 está en `main` (`f67d1611`).**  **Verificado (06/10):** typecheck limpio · unitarias en verde · build · e2e 900 de 902 (1 omitida; falla solo `grants-rol-app`, que necesita docker run) · mirado en el navegador. **Sin fusionar: la forma de `cobranza_abonos` la aprueba el dueño (regla de cambios de BD).** — **(06/10) FIN-PER, ROJO R3/R4**: «vencida» en cuotas pagadas, abonos con fecha, estado de cuenta (empresa y cliente) y dashboard por periodo. Migración nueva, sin fusionar: la forma de la tabla la aprueba el dueño. — ✅ **Z7 LIBERADA el 2026-09-18, noche — la dimension `entidad` esta hecha.** Sexta dimension del reporte: cuanto factura y cuanta renta paga cada razon social. Atribuye SOLO lo que el dato dice —`contratos.entidad_id` para la renta, `facturas.entidad_emisora_id` para el ingreso— y **no pinta margen a proposito**: la operacion y la luz no se reparten, y un margen sin dos de las cuatro fuentes de costo saldria mejor que el real. Guard de aislamiento con 8 consultas, **comprobado por mutacion**. Y el NAVEGADOR cazó dos frases falsas que las 1691 unitarias no vieron —«sin contrato» debajo de una razon social y «4 razones sociales con movimiento» con una en cero—: las dos vivian en un `.tsx`, salieron a `tabla.ts` con sus pruebas. Detalle en [[02-Backend/reportes-por-razon-social]]. ▸ ✅ **LIBERADA el 2026-09-18: el PR #91 aterrizo en `main`** (`ac4f71c`). 68 commits, 111 archivos, 4 migraciones, 8 endpoints. Verificado en el arbol fusionado ANTES del PR —typecheck limpio, 130 archivos / 1631 unitarias, 38 / 409 e2e, `aislamiento.e2e.test.ts` sin tocarse— y despues por `ci.yml` en maquina limpia, que es la comprobacion que ninguno de nosotros podia dar. **El historico de esta zona queda debajo.** ✅ **OLA 4 CERRADA Y FUSIONADA el 2026-09-18, sin un solo conflicto.** ▸ **El agujero R2 esta CERRADO y lo reprodujo el orquestador**: el insert cruzado que pasaba en silencio ahora lo rechaza la base (`entidad_roles_entidad_tenant_fkey`). Las tres FK van contra `(id, tenant_id)`. Dos sutilezas medidas: `on delete set null` EXIGE lista de columnas o borrar una entidad fallaria en vez de dejar el documento «sin asignar», y `MATCH SIMPLE` es lo que permite que «sin asignar» siga entrando. ▸ **Tres huecos que solo se vieron abriendo la pantalla**, y pasaron typecheck + 1542 unitarias + 409 e2e: el selector del contrato solo existia si estaba INCOMPLETO, asi que un contrato VIGENTE no tenia forma de asignar su razon social. ▸ **m2 por caras CERRADO por Jochelo**, con el doble conteo medido: ningun campo de dinero se movio. ▸ La quinta dimension `luz` con reparto por predio, reusando `rentaAtribuidaPorSitio` MOVIDA y no copiada. ▸ **La entrada de menu de `/energia` NO era cosmetica**: `moduloDe()` devuelve null para lo que el NAV no conoce y `AuthGate` deja pasar a cualquier rol interno — el propio archivo declara que el NAV ES el control de acceso por ruta. **Medido sobre el arbol fusionado:** typecheck limpio · **130 archivos / 1631 pruebas** · build verde · e2e **38 archivos / 409 pruebas + 1 saltada**. El censo delato la tabla nueva por CUARTA vez (43 -> 44) y se actualizo a conciencia. ✅ **OLA 2 FUSIONADA el 2026-09-18 en `integra/entidades-y-reportes`, y con CERO conflictos** — contra los cuatro del 17/09. Lo que lo consiguio fue el reparto POR ARCHIVOS y que ningun agente tocara los cinco compartidos: los consolido el orquestador en un solo pase. **Medido sobre el arbol fusionado, no sobre las ramas:** typecheck limpio · `npm test` **1430 en 121 archivos** (1250 + 44 + 62 + 58 + 16, cuadra exacto) · `npm run build` verde · e2e **36 archivos / 390 pruebas + 1 saltada** con `aislamiento.e2e.test.ts` verde y sin tocarse. ⚠️ **La fusion destapo un defecto real**: `scripts/semilla-demo.test.ts` dejaba de PARSEAR porque el .mjs lleva shebang y Vitest no lo limpia cuando la linea acaba en CRLF — git guarda LF y convierte al hacer checkout, asi que la prueba pasaba en el arbol donde se escribio y moria en otro, con el mismo commit. Congelado en `.gitattributes` con `text eol=lf`. ⚠️ **NADIE HA VISTO NINGUNA PANTALLA RENDERIZADA**: `/reportes` y `/bienvenida` estan verificadas por pruebas y build, no por ojos. Falta esa pasada. ⚠️ **OLA 2 (18/09) · REPARTO POR ARCHIVOS, no por zona** — es la leccion de la fusion del 17/09, cuando dos ramas reclamaron Z7 a la vez. Tres agentes en paralelo desde `integra/entidades-y-reportes`, cada uno con SUS archivos y prohibido tocar los cinco compartidos (`docs/Registro_Cambios.md`, `vault/07-Agentes/tablero.md`, `vault/02-Backend/_indice.md`, `vault/04-Datos/esquema.md`, `vault/04-Datos/migraciones.md`): esos los consolida el orquestador al integrar. Cada agente SI escribe su propia nota nueva de boveda, en el mismo commit que su codigo. ▸ **Z7 la toma `reportes-dimensiones`** para cerrar las tres dimensiones que hoy devuelven 501 (`trimestre`, `operacion`, `m2`). El trabajo fusionado del 17/09 sigue en REVISION sin fusionar a `main`. **NO toca `contratos-*` ni `facturas`.** Tiene las e2e EN EXCLUSIVA (puerto 3311 y `spaces_e2e`). ⚠️ **LAS DOS RAMAS RECLAMARON Z7 EL MISMO DIA, y el protocolo existe para que eso no pase.** No choco en codigo —tocaron archivos distintos— pero es una colision real: `entidades-fiscales` la tomo por UNA columna en `facturas` y `reportes-rentabilidad` por el modulo entero. **Leccion: una columna en una tabla de dinero basta para reclamar la zona, asi que dos tareas legitimas pueden necesitar Z7 a la vez; si vuelve a pasar, se reparte por archivos en el tablero ANTES de escribir, no despues.** Fusionadas a mano el 2026-09-18 en `integra/entidades-y-reportes` (4 conflictos, todos de bóveda y bitacora, ninguno de codigo). ▸ ✅ **HECHO Y SIN FUSIONAR (17/09), commit `7545a6a`.** Solo se añade la columna `entidad_emisora_id` a `facturas` —quien de mis razones sociales emite el comprobante— con FK `on delete set null` y **nullable**. **Nada de SAT**: en este producto `facturas` no timbra CFDI, son recibos/comprobantes de pago; el timbrado real llegara despues por API. Ni certificados ni complemento de pago. Ningun importe cambia  ▸ **El limite de reportes.** `GET /api/reportes/rentabilidad` nace como frontera: la analitica deja de calcularse en el navegador. Hoy `/api/estado` devuelve 23 rebanadas completas (`app/api/estado/route.ts:97-124`) y el front deriva el margen con `useStoreMemo` (`lib/data/client.ts:329`) — ese camino ya reventó una vez con **6.12 MB** y pantalla en blanco de 6-12 s (`app/api/estado/route.ts:132-141`), y con historia de años no aguanta. Tambien retira `COSTO_OPERATIVO_POR_OT = 1500` (`lib/data/derive.ts:254`) a `config_negocio.costos_ot`. ⚠️ **No corro e2e**: el 3311 y `spaces_e2e` los tiene otro agente. ▸ ✅ **HECHO Y COMMITEADO EN LOCAL (17/09), SIN PR.** Tres commits: tablero · `costos_ot` por tipo · el limite y el prorrateo. **64 pruebas nuevas, 37 en rojo antes de implementar** (6 + 31), suite completa **1222 en 109 archivos**, typecheck limpio y `npm run build` en verde con `.next/server/app/api/reportes/rentabilidad/route.js` dentro. `derive.pnl.test.ts` y `derive.anclaje-contrato.test.ts` **sin tocarse**. La migracion se aplico Y REAPLICO en una base desechable del 5433 creada para eso — sin tocar `spaces` ni `spaces_e2e`, y contra ningun servidor. ⚠️ **QUEDA PENDIENTE lo unico que vale contra la RLS de verdad**: `npm run build && npm run test:e2e`, con `aislamiento.e2e.test.ts` y una e2e nueva del endpoint (dos organizaciones con reservas en el mismo periodo). El guard unitario `reportes-repo.aislamiento.test.ts` comprueba que el `and tenant_id` **este escrito**, no que la base corte.|
| Z8 · Integraciones 🟡 | REVISION | agente-doohmain-api | `lib/server/doohmain.ts`, `lib/server/playlogs-repo.ts`, `doohmain_sdk/`, NUEVOS `lib/doohmain-estado.ts`, `app/api/campanas/[id]/doohmain-estado/`, `app/api/creatividades/[id]/doohmain/` | `feat/doohmain-api-completa` | 29/10 | **(29/10) DOOH-API**: pausar/reanudar en DOOHmain, su estado (`get_campaigns`) y el historial por pantalla (`get_metrics`). Sin migración. Filtra el tenant a mano sobre tablas del SDK sin RLS: e2e `doohmain-estado.e2e.test.ts`. Y el recordatorio al reemplazar un creativo aprobado. **Integrada en `integra/v0-12-5` el 29/10 (`9c206147`) y empujada; falta abrir el PR contra `main`.** **Probada el 29/10 contra DOOHmain real** (pantalla de pruebas `adv_004`): publicar, pausar, reanudar, historial y reemplazar funcionan; dos arreglos de estatus en `integra/v0-12-5` (`f1676bcb` la respuesta envuelta en `campaigns`, `a867350e` «Terminó»/«Programada»/«Eliminada» porque DOOHmain deja `active` fuera de fechas). Detalle en [[2026-10-29]]. — **INC-02 DESPLEGADO el 10/08** (`c610592`), con backfill de 16 reservas. ⚠️ Quedan 2 pantallas de **eyro** sin asignar («Campaña lista — publicar a DOOHmain» y «pruebas_produccion», 2 aprobados cada una): el día que alguien las apruebe, el guard las rebotará. Se cierra desde un usuario de eyro. `DOOHMAIN_PUBLISH_ENABLED=1` en producción: la publicación es REAL. `publicarCampanaEnDoohmain()` ya no manda el producto cruzado — cada pantalla recibe su pieza asignada, con `veces` como `cantDia`. Sin `spots_por_dia` NO se manda cuota (las 16 reservas de prod lo tienen en NULL). Antes de tocar: [[2026-08-10]] |
| Z9 · Datos 🔴 | LIBRE | — | — | — | — | ✅ **LIBERADA el 2026-10-22: NEG-01 lista en `feat/comercial-negociacion` (PR #99, CI en verde con 42 e2e propias); la fusiona el dueño.** **(22/10) NEG-01 · Comercial negociación funcional, ROJO R3 (migración, forma aprobada por el dueño el 21/10)**: encima de `prospectos` — contactos, ofertas al dueño, competencia, notas, visibilidad, medidas y ubicación (buscador + pin; GPS pendiente). ✅ **LIBERADA el 2026-10-21: NOTIF-USUARIO aterriza en `main` y sale en `v0.12.0`, con las 17 e2e propias en verde en el CI.** **(21/10) NOTIF-USUARIO, ROJO R3 (migración, forma aprobada por el dueño el 21/10)**: la tabla `notificaciones_usuario`: leída y borrada por persona. — ✅ **LIBERADA el 2026-10-21: COB-COMP aterrizó en `main` dentro de `v0.12.0` (merge `4a966305`, CI en verde con las e2e; `v0.12.0` etiquetada y publicada por «Release»).** **(19/10) COB-COMP, ROJO R3**: una columna nueva en `cobranza_abonos`. **Forma aprobada por el dueño el 19/10.** — ✅ **LIBERADA el 2026-10-07: CONTRATO-CAMBIOS en `main` (`47ee0a98`), migración aprobada por el dueño y CI en verde.** **(07/10) CONTRATO-CAMBIOS, ROJO R4 + migración (forma por aprobar)**: cambiar un contrato de arrendador antes de firmarlo, con quién lo propuso y su historial. ✅ **LIBERADA el 2026-10-07: la integración de las cinco ramas del 06/10 está en `main` (`f67d1611`).**  **Verificado (06/10):** typecheck limpio · unitarias en verde · build · e2e 900 de 902 (1 omitida; falla solo `grants-rol-app`, que necesita docker run) · mirado en el navegador. **Sin fusionar: la forma de `cobranza_abonos` la aprueba el dueño (regla de cambios de BD).** — **(06/10) FIN-PER**: tabla `cobranza_abonos` (cada pago con su fecha). — ✅ **Ola final del ADR 0037 CERRADA (22/09), zona liberada en el mismo commit** (`dc403dc`): `aprobado_por` era **la única de las trece FK a `usuarios` del esquema sin cláusula `on delete`**, y como `guion_instalado` limpia solo `aprobado_digest`, en cuanto alguien aprobaba UNA versión ese usuario ya no se podía borrar: `borrarUsuario()` habría dado un **500 opaco** por el 23503. Pasa a `on delete set null`. La migración se editó **en su sitio** —no es R3: no está aplicada en ninguna parte, vive solo en esta rama— y quedo **medida contra el 5433**: con la cláusula vieja el borrado da `violates foreign key constraint`, con la nueva `DELETE 1` y `aprobado_por` en `NULL`; reaplicada, los grants por columna intactos y la 2.ª corrida `0 aplicadas`. La cabecera avisa ahora de que un `grant … on all tables` futuro **destruye en silencio** la separación por columna. ⚠️ Hallazgo lateral **NO tocado**: borrar un usuario con filas en `acciones` sigue fallando por el trigger append-only, y eso es anterior a este ADR. —  ⚠️ **Z9 reclamada y LIBERADA A POSTERIORI (21/09), por `20260921_actualizaciones_instancia.sql` (ADR 0037).** La tarea 2 del plan de actualizacion elegida por instancia escribio en `db/migrations/` sin reclamar la zona primero — incumplimiento de la regla 1 de `AGENTES.md`, detectado en revision y no por disciplina propia. Se deja constancia aqui DESPUES del commit `05b38bb`, no se maquilla como si se hubiera anotado a tiempo: es justo el fallo que esta fila existe para impedir. La migracion en si fue juzgada correcta en revision de calidad (crea `actualizaciones_instancia`, sin `tenant_id` ni RLS, con los dos escritores separados por `revoke all` + `grant update` por columna — el SQL del brief no traia el `revoke` y sin el la separacion no restringia nada). ✅ **Z9 LIBERADA el 2026-09-18, noche — la dimension `entidad` esta hecha.** Sexta dimension del reporte: cuanto factura y cuanta renta paga cada razon social. Atribuye SOLO lo que el dato dice —`contratos.entidad_id` para la renta, `facturas.entidad_emisora_id` para el ingreso— y **no pinta margen a proposito**: la operacion y la luz no se reparten, y un margen sin dos de las cuatro fuentes de costo saldria mejor que el real. Guard de aislamiento con 8 consultas, **comprobado por mutacion**. Y el NAVEGADOR cazó dos frases falsas que las 1691 unitarias no vieron —«sin contrato» debajo de una razon social y «4 razones sociales con movimiento» con una en cero—: las dos vivian en un `.tsx`, salieron a `tabla.ts` con sus pruebas. Detalle en [[02-Backend/reportes-por-razon-social]]. ▸ ✅ **LIBERADA el 2026-09-18: el PR #91 aterrizo en `main`** (`ac4f71c`). 68 commits, 111 archivos, 4 migraciones, 8 endpoints. Verificado en el arbol fusionado ANTES del PR —typecheck limpio, 130 archivos / 1631 unitarias, 38 / 409 e2e, `aislamiento.e2e.test.ts` sin tocarse— y despues por `ci.yml` en maquina limpia, que es la comprobacion que ninguno de nosotros podia dar. **El historico de esta zona queda debajo.** ✅ **OLA 2 FUSIONADA el 2026-09-18 en `integra/entidades-y-reportes`, y con CERO conflictos** — contra los cuatro del 17/09. Lo que lo consiguio fue el reparto POR ARCHIVOS y que ningun agente tocara los cinco compartidos: los consolido el orquestador en un solo pase. **Medido sobre el arbol fusionado, no sobre las ramas:** typecheck limpio · `npm test` **1430 en 121 archivos** (1250 + 44 + 62 + 58 + 16, cuadra exacto) · `npm run build` verde · e2e **36 archivos / 390 pruebas + 1 saltada** con `aislamiento.e2e.test.ts` verde y sin tocarse. ⚠️ **La fusion destapo un defecto real**: `scripts/semilla-demo.test.ts` dejaba de PARSEAR porque el .mjs lleva shebang y Vitest no lo limpia cuando la linea acaba en CRLF — git guarda LF y convierte al hacer checkout, asi que la prueba pasaba en el arbol donde se escribio y moria en otro, con el mismo commit. Congelado en `.gitattributes` con `text eol=lf`. ⚠️ **NADIE HA VISTO NINGUNA PANTALLA RENDERIZADA**: `/reportes` y `/bienvenida` estan verificadas por pruebas y build, no por ojos. Falta esa pasada. ⚠️ **OLA 2 (18/09) · REPARTO POR ARCHIVOS, no por zona** — es la leccion de la fusion del 17/09, cuando dos ramas reclamaron Z7 a la vez. Tres agentes en paralelo desde `integra/entidades-y-reportes`, cada uno con SUS archivos y prohibido tocar los cinco compartidos (`docs/Registro_Cambios.md`, `vault/07-Agentes/tablero.md`, `vault/02-Backend/_indice.md`, `vault/04-Datos/esquema.md`, `vault/04-Datos/migraciones.md`): esos los consolida el orquestador al integrar. Cada agente SI escribe su propia nota nueva de boveda, en el mismo commit que su codigo. ▸ **Z9 la toma `semilla-guionada`**: los datos guionados de la demo del 14/10 (dos sitios comparables, mismas campañas, distinto numero de OT). **Base desechable SIEMPRE**, nunca `spaces` ni `spaces_e2e`. No toca `db/semilla-desarrollo.sql` ni `db/schema.sql`. ✅ **`20260907_codigos_recuperacion.sql` (07/09)**: tabla con RLS+FORCE y funcion SECURITY DEFINER, patron de `password_resets`. Aplicada y verde en las 30 corridas del arnes e2e. ⚠️ **Sube el censo de tablas de 39 a 40** — `esquema-sin-owner.e2e.test.ts` lo delato solo. **NO aplicada a ninguna base de servidor.**| **ROJO-2 CERRADO (20/08), DOS COMMITS ROJOS, NADA CORRIDO CONTRA PRODUCCION:** habia **DOS catalogos de permisos** y ganaba el que corriera ultimo, sin error y sin aviso — en el ensayo el Dueno paso de 19 permisos a 24 solo por el orden. `1edbcce` nace `20260820_catalogo_permisos_completo.sql`: el catalogo pasa a **41 filas / 9 modulos / 5 perfiles**, adoptando ENTERO el contenido que llevaba el alta. `de6860a` le quita al alta su `MATRIZ` y la deja **comprobando** que el catalogo este, negandose si no (fail-closed, criterio de T-01b). 🔑 **Lo que ensena la prueba y conviene no olvidar:** el caso «el alta no cambia ni una fila» **PASABA con la MATRIZ todavia dentro**, porque sus 36 filas son subconjunto de las 41 — lo que impide que dos listas diverjan no es que hoy coincidan, es que **solo exista una**, y eso solo se mide leyendo el archivo. ⚠️ **AMPLIA PERMISOS EN INSTANCIAS QUE YA EXISTEN**: la migracion es aditiva, asi que al actualizarse desarrollo y el droplet GANAN filas. Es la decision, no un efecto colateral. `IMPRENTA` (3) y `FINANZAS` (4, **con `facturar`** — zona R4, por decision expresa) dejan de ser roles que entran y reciben 403 en todo. ⚠️ **Rompio una e2e y hay que saberlo**: `estado-campanas.e2e.test.ts` usaba OPERACIONES como «rol que no ve comercial» y ahora SI lo ve, a proposito; se cambio el rol a IMPRENTA (`252ed12`), no la asercion. — **ROJO-3 CERRADO (20/08), DOS COMMITS:** los GRANT de la app iban a una **lista blanca de dos nombres** en **13 migraciones**, todas guardadas por existencia del rol: con cualquier otro nombre **no conceden nada y no dan error**, y el runner registra la migracion como aplicada y no reintenta nunca. Se cierra por las dos vias — `61f2668` el candado en `scripts/migrar.mjs` (se niega a aplicar DDL sin `spaces_app`, salida 1) y `3561bf9` la migracion `20260820_grants_rol_app.sql`, que concede **sin lista blanca**, aborta si el rol falta y es **lo unico que repara una instancia ya nacida sin permisos**. El nombre `spaces_app` es **fijo en toda la flota**; lo propio de cada instancia es la **contrasena**. 🔬 El candado se demostro en un **Postgres desechable SIN el rol** —salida 1, base con cero tablas, y contrafactual creando el rol— porque `pg_roles` es del **CLUSTER** y la ausencia no se puede producir dentro de la suite. ⚠️ **TARJETA HUMANA**: sobre una instancia que aun corra como `spaces_user` la migracion **ABORTA a proposito**; hay que normalizar el rol a `spaces_app` antes de que tome un release con ella. Las 13 migraciones originales **NO se tocan** (R3). — **T-05 hecha (19/08), ROJA (decide quien puede que en TODA instancia nueva), APROBADA POR JOCHELO el 19/08 con la via elegida a mano — migracion, NO bootstrap; NADA CORRIDO CONTRA PRODUCCION:** nace `20260819_semilla_rol_permisos.sql` y el catalogo de permisos **por fin viaja con el codigo**. Medido antes de escribir: base recien aprovisionada -> **5 filas / 1 modulo**; base de desarrollo -> **25 / 8 modulos / 3 roles**. `db/schema.sql:75-80` crea `rol_permisos` VACIA y lo unico que la sembraba era `20260804_modulo_inventario.sql:22`; las otras veinte se pusieron a mano hace meses y nunca entraron al repositorio — la misma leccion de `20260805_objetos_solo_en_prod.sql`, cuatro dias despues y en otra tabla. 🔑 **Lo que lo vuelve grave es que NO hay atajo para el Dueno**: `permisosDeRol` y `tienePermiso` (`apps/web/lib/server/auth.ts:126-142`) consultan la tabla sin excepcion por rol y `exigir()` es fail-closed, asi que el Dueno de una instancia nueva entraba y veia la aplicacion **entera cerrada** — ni Administracion, que es de donde da de alta a su equipo. Falla cerrado (no es fuga) pero bloqueaba F4.4 y la Fase 5 entera. El rojo lo enseño literal: `permisosDeRol('DUENO')` devolvia `{ inventario: [...] }` y **una** area abierta de 18. ✅ **Tres decisiones que conviene no rehacer**: (1) **sin `-- @tipo: datos`** — con esa marca el runner la saltaria salvo `--con-datos` y `deploy.yml:141-148` no la aplicaria NUNCA, o sea que la instancia nueva seguiria naciendo sin permisos; mismo criterio que `20260804_modulo_inventario.sql`, que tampoco la lleva. (2) El **ASSERT comprueba PRESENCIA de las 25, no el total**: un `count(*) = 25` abortaria en cualquier base donde alguien haya concedido un permiso de mas a proposito (`apps/web/scripts/a4-candado-banco.mjs:101` hace justo eso) y negarse a actualizar la flota por eso seria peor que el problema. (3) **Guard del `on conflict`**: sin la primaria (rol, modulo, accion) Postgres contesta 42P10 a secas — el mismo error que tuvo `bootstrap-auth.mjs` durante semanas (`apps/web/scripts/bootstrap-auth.mjs:151-155`) — y aqui se nombra el problema en vez de dejar el codigo. ⚠️ **CUIDADO si tocas el aprovisionamiento: hay DOS catalogos y NO coinciden.** `apps/web/scripts/bootstrap-auth.mjs:90-99` lleva su propia `MATRIZ` de **36** filas, con el modulo **`imprenta`** y con los roles **`FINANZAS`** e **`IMPRENTA`**, y **sin `inventario`** (es anterior al ADR 0010). Si en la Fase 5 el bootstrap corre despues de las migraciones, la instancia acaba con la **union: 41 filas, no 25**. Fuera de alcance a proposito (T-05 era la migracion), pero es una divergencia real y no da ningun error: hay que mirar la tabla para verla. ❌ **Lo que NO se sembro, y es deliberado**: el modulo **`imprenta`** (`apps/web/lib/modulos.ts:42`) sigue sin una sola fila — es el unico modulo del catalogo del ADR 0010 asi, y su pantalla no la abre nadie, tampoco el Dueno — y los roles **`IMPRENTA`** y **`FINANZAS`**, que `components/demo/shell/nav.ts:132-133` SI ofrece al dar de alta y que no abren nada: la misma trampa que el ADR 0010 le cerro a `CLIENTE` (`nav.ts:134`). Sembrarlos seria inventar politica de acceso. **Medido y esperando decision.** 🚫 **El encargo cita mal el hueco y hay que corregirlo**: no son «19 modulos declarados y 11 sin permisos». `lib/modulos.ts` declara **18 AREAS** y de ahi DERIVA **9 MODULOS** (`modulos.ts:57-60`); `actividad`, `almacen`, `campanas`, `clientes`, `comisiones`, `creativos`, `disponibilidad`, `integraciones` y `propuestas` son AREAS, no modulos, y **si** las gobierna un modulo con permisos (`comercial`, `operaciones`, `administracion`), o sea que SI son accesibles. El unico modulo huerfano es `imprenta`. Nace `apps/web/lib/test/permisos-semilla.e2e.test.ts` (**5 casos**, dos bases desechables `_e2e`): receta completa -> 25/8/3, reaplicar no duplica, una base que ya las tenia no cambia, y el Dueno recien creado obtiene sus 8 modulos **por `permisosDeRol`** (con `vi.mock('next/headers')` y sesion real en la base), no contando filas — es la funcion de la que cuelgan `/api/auth/login`, `/api/auth/me` y `/api/estado`. **821 unitarias sin cambio; e2e 186 + 1 saltada en 17 archivos.** `aislamiento.e2e.test.ts` paso SIN TOCARSE. **F3.3 hecha (17/08), ROJA, NADA CORRIDO CONTRA PRODUCCIÓN:** una migración ya aplicada que cambia en disco **detiene la actualización**: salida **3**, con el archivo y **los dos checksums**, y **sin aplicar nada**. ⚠️ **El plan cita mal el punto de partida** (`Plan_Instancias_Soberanas_v3.md:1012`, «Falla hoy: no hay checksum»): F3.2 ya traía `checksumDe()` y el runner ya **escribía** el hash al registrar; lo que faltaba era **compararlo al reaplicar**. Medido antes de escribir, no supuesto. La comprobación va **antes de todo, incluido `--pendientes`** —«aborta» tiene que significar sin tocar nada, y `--pendientes` es la orden que se teclea justo antes de actualizar—; el rojo lo enseñó: con `--con-datos` el runner llegaba a **aplicar** la migración de datos pendiente. ✅ **Las filas `'backfill'` se saltan la comprobación** y eso es lo que impide negarse a actualizar **toda la flota**: son las 65 que el droplet aplicó a mano sin guardar hash de origen (`20260812_schema_migrations.sql:51-56` lo declara literal), y **T-04 editó dos de esos archivos**. Medido en las dos direcciones: en el droplet se saltan por la marca; en una **instalación nueva** no queda ni una fila `'backfill'` —el `on conflict … do update` del runner las reescribe en la misma pasada— y cuadran porque el hash se calcula sobre el archivo **ya editado**. 🔑 **`--forzar-checksum` EXIGE el nombre del archivo — desviación consciente del paso 3** (`:1018-1019`, que la describe suelta): suelta perdonaría a bulto cualquier migración alterada, presente y futura, y se quedaría puesta para siempre en un `update.sh`. Con nombre, la bandera **se comprueba** —si ese archivo no diverge, o está como `'backfill'`, salida 1— que es la lección de `--instalacion-nueva` aplicada a lo único verificable aquí: no afirma un estado de la base, afirma una decisión sobre un archivo concreto. **No reaplica nada** y actualiza `checksum` pero **no `aplicada_en`** (esa fecha dice cuándo se aplicó, y forzar no aplica), así el escape **no se vuelve permanente**. ❌ **Fuera de alcance a propósito**: una fila registrada **cuyo archivo no está en la imagen** no dispara nada — es otra discrepancia y merece su propia decisión, no colarla aquí. **+8 e2e (172 + 1 saltada en 15); 821 unitarias sin cambio.** Recalculadas tres citas de `migraciones.e2e.test.ts`: `ordenar()` se define en `migrar.mjs:76` y se llama en `:236`, el `on conflict … do update` es `:627-629` y el contrato de salidas `:21-32`. **F3.2 tercer ciclo hecho (17/08), ROJO, NADA CORRIDO CONTRA PRODUCCIÓN:** **`--instalacion-nueva` ya no se cree a ciegas.** Afirmaba un hecho y nadie lo comprobaba en la dirección peligrosa: sobre una base **con historia y sin registro** —el droplet de hoy— el runner se la creía y le **reaplicaba las 67 migraciones con salida 0**, medido y visto en rojo antes de arreglarlo. Y el mensaje del guard **le pone al operador esa línea exacta para copiar**, o sea que no era un caso rebuscado: era el siguiente comando que iba a teclear. Ahora se verifica: **salida 1**, nombrando las tablas que la delatan y quién las crea, y **sin aplicar nada**. La señal se **DERIVA del repositorio, no se cablea**: las **11 tablas** que crean las migraciones y `db/schema.sql` no (`almacen_activos`, `password_resets`, `licencias`, `identidades_externas`…). Las dos partes viajan en la imagen (`Dockerfile:94-95`), así que se deriva igual en el droplet. ⚠️ **Tablas y NO índices, a propósito**: un `constraint … unique` dentro de un `create table` de `schema.sql` crea un índice con ese nombre **sin** `create index` que lo delate → se derivaría como testigo y **una instalación legítima quedaría rechazada**, que es justo lo que la bandera existe para permitir. **Cobertura y su límite**: la primera migración con tabla propia es `20260716_doohmain_playlogs.sql`, así que una base parada **antes** de esa fecha es indistinguible de una nueva por este criterio — ninguna instancia real está ahí (el droplet va por 20260810) y **la ventana peligrosa `[20260723, 20260807)` queda cubierta desde su primer archivo**, `20260723_almacen.sql`. **Fail-closed en las tres formas de no poder verificar** (sin `schema.sql`, sin señal derivable, sin poder preguntar a la base): salida 1 y nada aplicado. 🐤 **La señal puede caducar y hay canario**: `scripts/migrar.test.ts` cablea `almacen_activos` —el único nombre escrito a mano de todo el mecanismo— y se pone rojo el día que se renombre, se retire o entre en `schema.sql`; si lo ves, reelige canario, no borres la prueba. ❌ **Lo que NO se hizo, y fue decisión de Jochelo el 17/08**: la bandera **no** desaparece a favor de la señal — decidir solo por la señal convierte la pregunta explícita en otra heurística, y esa sí es **fail-open**. **Retiradas tres afirmaciones falsas y medibles** («no hay forma de distinguirlas»): lo cierto es lo más débil y preciso, que **la heurística reutilizada —la del backfill— no las distingue**. Y **recalculadas tres citas** de `migraciones.e2e.test.ts` que apuntaban mal: el `on conflict … do update` es `migrar.mjs:453-455`, `ordenar()` se define en `:68` y se llama en `:186` (y en `db-e2e.ts:145`), y el contrato de códigos de salida es `:18-24` (citado `:15-19` **se perdía el 0 y el 2**). ⛔ **Esas cuatro cifras son de la versión de `migrar.mjs` de F3.2 y quedaron superadas**: las vigentes son las de F3.3, más arriba en esta misma celda — `ordenar()` se define en `:76` y se llama en `:236`, el `on conflict … do update` es `:627-629` y el contrato de salidas `:21-32` (reverificadas el 17/08). En la versión de hoy `:68` es un `}`, `:186` un comentario, `:453-455` un mensaje de bandera y `:18-24` corta el bloque de códigos de salida. Solo `db-e2e.ts:145` sigue siendo correcta. **+8 unitarias (821 en 74) y +2 e2e (164 + 1 saltada en 15).** 🟠 Sigue sin poder pasar la 2.ª línea del comando de verificación del plan (`:994-998`). **F3.2 segundo ciclo hecho (17/08), ROJO, NADA CORRIDO CONTRA PRODUCCIÓN:** el runner **ya no supone que «sin registro» = «instancia nueva»**. Si no existe `schema_migrations` **y** la base tiene datos, se para con **salida 1** y nombra las dos salidas en vez de elegir una. ⚠️ **El punto que hay que entender antes de tocar esto: la heurística del backfill —existe `tenants` y tiene filas— NO distingue las dos bases.** Sí las distingue la señal derivada que usa el guard desde `d31a7b8`: las **11** tablas que crean las migraciones y que `db/schema.sql` no crea. Decir «son indistinguibles» a secas era falso y está medido — 359 columnas contra 512** — después de `schema.sql` la instalación recién nacida y el droplet rezagado tienen las dos el tenant `rgb` (`db/schema.sql:598`) y ninguna registro; y **las dos suposiciones hacen daño en silencio**: tratar la rezagada como nueva le reaplica meses de historia (y una base parada en `[20260723, 20260807)` aborta a mitad), y tratar la nueva como rezagada da por aplicadas 65 migraciones que **nunca corrieron**, con `schema.sql` siendo un SUBCONJUNTO al que le faltan 143 columnas (`db-e2e.ts:107-112`) — esquema incompleto y ni un error. Por eso nace la bandera **`--instalacion-nueva`**, **desviación consciente del plan** (F3.2 no la contempla): sin ella no se pueden sostener a la vez sus dos criterios de aceptación, y quien sabe cuál de los dos casos es, es el aprovisionamiento (Fase 5), no el script. Con la bandera sobre una base que **ya** tiene registro, también salida 1. La heurística de «con historia» es la **misma, literal**, que la del backfill (`20260812_schema_migrations.sql:99-110`): reutilizada, no inventada — si divergieran, runner y backfill discreparían sobre qué es una instancia nueva y eso no da error, deja un registro que miente. ✅ **Cubre de paso la tercera rotura de T-04** (ventana `[20260723, 20260807)`): no se repara reaplicando, se evita **no reaplicando**. ⚠️ **T-04 movió el terreno y hay que medirlo, no suponerlo**: el rojo del caso rezagado ya **no** aborta a los 27 como vio la auditoría — reaplica los **68 y sale 0**, o sea que el fallo se había quedado **sin síntoma**. Cerrados también: el registro que falla sale **2** y no 1 con volcado de pila (nombra lo aplicado sin constar), y **`--pendientes` cae dentro del guard** — es la orden que se teclea justo antes de actualizar, así que dejó de contestar «Aplicadas: 0» sobre una base que las tenía casi todas. **+5 casos e2e** (162 + 1 saltada en 15 archivos); 813 unitarias sin cambio. 🟠 **La 2.ª línea del comando de verificación del plan (`:994-998`) no puede pasar**: hereda `cd apps/web` y el runner vive en la raíz. **T-04 hecha (17/08), ROJA, FUERA DEL PLAN y con permiso expreso de Jochelo para EDITAR DOS MIGRACIONES YA APLICADAS (R3):** la cadena ya se reaplica entera sobre una base que ya la tiene. Eran **DOS roturas, no una** — la primera aborta la pasada y **tapa** a la siguiente, así que el censo hay que hacerlo continuando tras cada fallo: `20260720_hard1_usuarios_rls.sql` (`cannot change return type of existing function`) y `20260729_datos_contrato_documento.sql` (`add constraint` no admite `IF NOT EXISTS`). ⚠️ **La causa escrita en la fila de F3.2 era la equivocada**: quien cambia el tipo de retorno de `auth_usuario_por_sesion` es `20260804_reautenticacion_individual.sql:70-71`, **no** `20260806_identidades_externas.sql` ni `20260807_password_resets_rls.sql` — esas dos crean funciones nuevas y propias y no tocan las de julio. Patrón aplicado: **guarda delante, cero cambio de semántica**; se verificó objeto a objeto (columnas, RLS+FORCE, constraints, índices, políticas, funciones con su retorno y su cuerpo, ACLs, enums, triggers, comentarios) que **una base virgen queda IDÉNTICA** a la de `c29d700`. En `auth_usuario_por_sesion` se usó `to_regprocedure(...) is null` y **no** `drop function if exists`, a propósito: dropear degradaría a la versión de 7 columnas mientras la cadena vuelve a la migración de agosto, y `auth.ts:116-117` pide `debe_cambiar_password` en CADA petición autenticada. `db/schema.sql` **no se tocó**; `aislamiento.e2e.test.ts` pasó **sin tocarse**. Nace `apps/web/lib/test/reaplicacion.e2e.test.ts` (4 casos, ~3 s): la segunda pasada **no la cubría nadie** —`recrearEsquema()` aplica siempre sobre base vaciada— y por eso dos migraciones de JULIO llegaron rotas a agosto. ✅ **Editar los archivos cambia su checksum pero NO dispara F3.3**: en el droplet están registrados como `'backfill'`, y `20260812_schema_migrations.sql:51-56` declara que la comprobación de integridad se los salta a conciencia. Si citabas líneas de `20260720_hard1_usuarios_rls.sql`, **recalcula**: RLS+FORCE `:109-114`→`:136-141`, ASSERT `:119-130`→`:146-157`, las tres funciones `:40-87`→`:40-114`. **F3.2 hecha (17/08), ROJA, NADA CORRIDO CONTRA PRODUCCIÓN:** nace `scripts/migrar.mjs`, el runner que aplica lo PENDIENTE y lo registra. **`DATABASE_URL` es obligatoria — desviación consciente del paso 2 del plan** (`Plan_Instancias_Soberanas_v3.md:979-980`, que pedía la misma resolución que `apply-migration.mjs:16-24`): ese default es la base de desarrollo con datos reales y rol superusuario con `BYPASSRLS`, y este script ejecuta DDL, no una fila — mismo criterio que T-02 aplicó a `bootstrap-auth.mjs:10-22`. Sin la variable, salida 1. El mapa **`ANTES_DE` ya no está duplicado**: vive en el runner y `db-e2e.ts` importa `ordenar()` (si citabas `db-e2e.ts:144-151`, recalcula). El tipo `@tipo: datos` se lee de la **PRIMERA línea**, no del contenido: `20260812_schema_migrations.sql` menciona esa cadena en prosa (`:44` y `:168`) y un filtro por contenido se saltaría en silencio justo la migración que crea la tabla de registro. ⚠️ **El runner NO levanta una base virgen él solo**: `20260729_licencias_permisos.sql:96-97` aborta sin rol de aplicación y 13 migraciones dependen de él; la secuencia real es rol de app → `schema.sql` → migraciones, y de las dos primeras no se encarga nadie (`Dockerfile:94-95` no lleva `dev-rol-app.sql`). La prueba reproduce el prólogo de `recrearEsquema()`; el hueco sigue abierto para la Fase 5. ⚠️ **El ASSERT de `20260812_schema_migrations.sql:221-223`** (`archivo >= '20260812'` sobre toda la tabla) **se vuelve falso positivo en cuanto el runner registre esas dos filas**: reaplicar esa migración abortaría, y `deploy.yml:141-148` reaplica todas en cada despliegue. Hoy no muerde —nadie ha corrido el runner en el droplet— y se retira en F3.6. **F3.1 hecha (14/08), ROJA, SIN APLICAR EN PRODUCCIÓN:** nace `schema_migrations (archivo pk, checksum, aplicada_en, tipo)`, **exenta de RLS a proposito** como `folios_consecutivos` — con RLS y sin `app.tenant_id` devolveria cero filas sin error y el runner concluiria que no hay nada aplicado. El backfill lleva la lista de 65 archivos **escrita dentro del `.sql`**: un `.sql` no puede listar un directorio (`pg_ls_dir` es de superusuario y lee el disco del servidor de BD, no el repo). **Y no envejece**, que es la objecion evidente: no es «lo que haya en `db/migrations/`», es *lo que la flota tenia aplicado al 2026-08-12* — un hecho historico. Deja fuera tres cosas, cada una por su motivo: **`20260812_sin_default_tenant.sql`** (escrita y NO aplicada en prod — marcarla dejaria el DEFAULT de `tenant_id` vivo en el droplet con el registro jurando lo contrario), **`20260731_calendario_meses_cortos.sql`** (es `@tipo: datos` y `deploy.yml:141-148` no las aplica nunca en un despliegue normal, asi que no consta que corriera) y **ella misma** (la registra quien la aplique, con checksum real). Heuristica: existe `tenants` **y** tiene filas; que la tabla deba EXISTIR es el punto — en base virgen queda vacia y el runner aplica todo. El orden lexicografico deja `schema_migrations` **antes** que `sin_default_tenant` (`c` < `i`), que es el que se quiere: **no hizo falta entrada nueva en `ANTES_DE`** (`db-e2e.ts:144-151`). Una base del repo pasa de 38 a **39 tablas**. **F1.2 hecha (13/08), SIN APLICAR EN PRODUCCIÓN:** `20260812_sin_default_tenant.sql` retira el `DEFAULT` de `tenant_id` de las **23** tablas (no 21) recorriendo el catálogo, no una lista. Un insert descuidado ahora truena con 23502 en vez de nacer etiquetado como `rgb`. El guard del paso 1 **no abortó**: 0 tablas con default y sin NOT NULL. `db/schema.sql` NO se tocó — sigue creando el default y la migración lo retira, que es como nace cualquier instalación nueva. Aplicarla en prod es **F1.5 y la corre una persona**. **Al día.** Últimas migraciones aplicadas en producción el 10/08: `20260807_password_resets_rls.sql`, `20260810_notificaciones_archivada_en.sql` y `20260810_arrendadores_rfc_unico.sql`. Producción en `7d27d25`; **pendiente de aplicar queda la de F1.2** (antes no había ninguna). Invariante: 0 tablas con `tenant_id` sin RLS+FORCE |
| Z10 · UI base 🟡 | LIBRE | — | — | — | — | ✅ **LIBERADA el 2026-10-21: NOTIF-USUARIO aterriza en `main` y sale en `v0.12.0`, con las 17 e2e propias en verde en el CI.** **(21/10) NOTIF-USUARIO, ROJO R3 (migración, forma aprobada por el dueño el 21/10)**: borrar cada notificación con su botón, además de «Borrar todas». — ✅ **LIBERADA el 2026-09-18: el PR #91 aterrizo en `main`** (`ac4f71c`). 68 commits, 111 archivos, 4 migraciones, 8 endpoints. Verificado en el arbol fusionado ANTES del PR —typecheck limpio, 130 archivos / 1631 unitarias, 38 / 409 e2e, `aislamiento.e2e.test.ts` sin tocarse— y despues por `ci.yml` en maquina limpia, que es la comprobacion que ninguno de nosotros podia dar. **El historico de esta zona queda debajo.** ✅ **OLA 3 CERRADA Y FUSIONADA el 2026-09-18.** Los tres defectos venían de MIRAR la app y ninguno lo vio el typecheck ni las pruebas. ▸ El **501 se midió antes de borrarlo** (cero coincidencias en el codigo; `MOTORES` es un `Record` exhaustivo, asi que una dimension sin motor no compila). ▸ Las columnas salen de la dimension, y apareció un **cuarto defecto que no venia en el encargo**: el aviso «N pantallas no tienen contrato» se pintaba tambien en `trimestre`, donde las filas no son pantallas. ▸ **El periodo por omision lo decidio JOCHELO el 18/09: trimestre EN CURSO.** Se implemento el cerrado primero y se revirtio por su decision; `rangoDelTrimestreCerradoDe` se conserva con sus pruebas y la constante lleva escrito «no arregles esta linea», porque el siguiente lector lo tomaria por el defecto. En su lugar, aviso en ambar de periodo incompleto que **solo sale cuando el rango toca el trimestre vivo**. **Medido en el arbol fusionado:** typecheck limpio · 122 archivos / **1488 pruebas** · build verde · e2e **36 archivos / 390 pruebas + 1 saltada** — la puerta que tenia el veredicto del supervisor en ROJO. `/reportes` en **112 kB** de primera carga contra 533 de `/inicio`: el limite aguanto. ⚠️ **Abierto:** el KPI de Margen en rojo esta ARRIBA del aviso, asi que la cifra entra por el ojo antes que la explicacion. Decision de diseño, sin tomar. ⚠️ **OLA 3 (18/09) · `reportes-columnas`, y los tres hallazgos salieron de MIRAR la app, no de las pruebas.** Con la extension de Chrome conectada y el build fusionado delante: (1) el selector dice «(en preparacion)» en trimestre/operacion/m2, que YA calculan desde la ola 2 — la pantalla se escribio cuando devolvian 501 y nadie quito la etiqueta; (2) la tabla pinta solo las columnas de `sitio`, asi que «por operacion» NO ensena visitas ni horas —lo que la hace por operacion— y en trimestral el encabezado sigue diciendo PANTALLA; (3) abre en el trimestre EN CURSO, que en la semilla esta vacio, asi que lo primero que se ve es el negocio perdiendo 184 500. **Ninguno lo vio el typecheck, ni las 1430 unitarias, ni las 390 e2e.** Un agente solo, porque los tres viven en los mismos archivos. ✅ **OLA 2 FUSIONADA el 2026-09-18 en `integra/entidades-y-reportes`, y con CERO conflictos** — contra los cuatro del 17/09. Lo que lo consiguio fue el reparto POR ARCHIVOS y que ningun agente tocara los cinco compartidos: los consolido el orquestador en un solo pase. **Medido sobre el arbol fusionado, no sobre las ramas:** typecheck limpio · `npm test` **1430 en 121 archivos** (1250 + 44 + 62 + 58 + 16, cuadra exacto) · `npm run build` verde · e2e **36 archivos / 390 pruebas + 1 saltada** con `aislamiento.e2e.test.ts` verde y sin tocarse. ⚠️ **La fusion destapo un defecto real**: `scripts/semilla-demo.test.ts` dejaba de PARSEAR porque el .mjs lleva shebang y Vitest no lo limpia cuando la linea acaba en CRLF — git guarda LF y convierte al hacer checkout, asi que la prueba pasaba en el arbol donde se escribio y moria en otro, con el mismo commit. Congelado en `.gitattributes` con `text eol=lf`. ⚠️ **NADIE HA VISTO NINGUNA PANTALLA RENDERIZADA**: `/reportes` y `/bienvenida` estan verificadas por pruebas y build, no por ojos. Falta esa pasada. ⚠️ **OLA 2 (18/09) · REPARTO POR ARCHIVOS, no por zona** — es la leccion de la fusion del 17/09, cuando dos ramas reclamaron Z7 a la vez. Tres agentes en paralelo desde `integra/entidades-y-reportes`, cada uno con SUS archivos y prohibido tocar los cinco compartidos (`docs/Registro_Cambios.md`, `vault/07-Agentes/tablero.md`, `vault/02-Backend/_indice.md`, `vault/04-Datos/esquema.md`, `vault/04-Datos/migraciones.md`): esos los consolida el orquestador al integrar. Cada agente SI escribe su propia nota nueva de boveda, en el mismo commit que su codigo. ▸ **Z10 la toma `pantalla-reportes`**: UNA pantalla con selector de dimension, no cinco pantallas. Consume `/api/reportes/rentabilidad`, **nunca el store**. Solo unitarias: las e2e las tiene `reportes-dimensiones`. `Button` se bloquea solo mientras su `onClick` esté en vuelo (10/08, A5). No cambia su API y ningún formulario se tocó. La guarda vive en `lib/clic-unico.ts` y tiene sus propias pruebas. **11/08: el menú va por fases del proceso** (`nav.ts`, campo `grupo` + `GRUPOS`); si añades un módulo, ponle grupo o `nav.test.ts` se pone roja|
| Z11 · Utilidades 🟢 | LIBRE | — | — | — | — | ✅ **LIBERADA el 2026-10-21: SEG-21OCT aterriza en `main` y sale en `v0.12.0`.** **(21/10) SEG-21OCT, ROJO R1**: correcciones de la auditoria de seguridad del 21/10 — el guard de credenciales del Dueño y el rastro de navegacion solo con rutas internas. — ✅ **LIBERADA el 2026-09-22: respaldo diario de las instancias.** `infra/scripts/respaldo-diario.sh` + `conexion-pg.sh` + su arnes (16 esc · 61 comp · 0 fallos en **15 s**, con 6 mutantes que mueren). Cierra el trabajo de codigo de `docs/evidencias/11-g500-sin-respaldo-programado.md`; **el agujero no se cierra hasta que una persona corra la tarjeta 12**. `update.sh` NO se toco (verificado en el diff). Dos hallazgos de la revision: el dump nacia **0644 —la base entera legible por cualquier usuario del droplet—** y se cerro para los archivos de este guion (`update.sh` sigue igual), y mi justificacion para no tomar candado era falsa y se corrigio. Deuda declarada con guard: `conexion-pg.sh` duplica seis funciones de `update.sh` y el escenario R7 se pone rojo si divergen. — **Tarea 1 CERRADA (21/09):** decidirActualizacion() pura en scripts/actualizaciones.mjs, ADR 0037. 10/10 casos propios en verde y 1727 unitarias completas sin regresiones. Zona liberada en el mismo commit.  **T-03 hecha (14/08), ROJA por tema:** el candado de F0.3 se extiende a `.env.production.example` — la plantilla que se copia para montar una instancia real, y que quedaba fuera. Su línea 9 declaraba `COOKIE_DOMAIN=.{TENANT_SLUG}.spaces.com`, cookie **comodín de segundo nivel** del modelo de subdominios muerto el 12/08, contra el invariante 4 (`Plan_Instancias_Soberanas_v3.md:219`). **Inocua hoy** (`apps/web` no lee la variable; `cookieSesion()` `auth.ts:191-201` y `cookieCsrf()` `:216-226` no fijan `domain`, medido hoy) y **latente**: `_archive/api/src/core/auth/auth.routes.ts:17` sí la consume, así que el día que el `domain` se vuelva configurable, las instancias nacidas de esa plantilla comparten sesión por `*.spaces.com`. Fuera la línea, con el porqué escrito. `entorno.test.ts` pasa de 4 a **6 casos**: los dos nuevos leen la plantilla **dentro del `it`** (los de F0.3 la leen al cargar el módulo, y así un archivo ausente tumbaría también los casos de F2.6). El de la cookie nació rojo; el de `AUTOREGISTRO=0` nació verde y **se comprobó que muerde** poniéndolo en `=1`. **F0.3 hecha (14/08):** `entorno.test.ts` crece de 2 a **4 casos** y los dos nuevos leen `.env.example` **desde el disco**: exigen `AUTOREGISTRO=0` y que no haya `COOKIE_DOMAIN=` con valor. La mitad que faltaba de F0.3 era justo esa — el valor `=0` ya estaba (`0dbccb8`) pero **ninguna prueba lo miraba**, así que devolverlo a `=1` dejaba la suite verde y el CI mudo. Comprobado que la prueba muerde: con la plantilla en `=1` los dos casos se ponen rojos. La ruta se resuelve por `__dirname` (`lib` → `apps/web` → `apps` → raíz), no por el directorio de trabajo. Y **`COOKIE_DOMAIN=localhost` salió de la plantilla**: no lo leía ni una línea de `apps/` y contradecía el invariante 4 (cookies host-only, `auth.ts:191-201` y `:216-226`, citas verificadas hoy). **F2.6 hecha (14/08):** nace `lib/entorno.ts` con `autoregistroActivo()`, las banderas del despliegue que se deciden AL ARRANCAR. Que su prueba pueda existir es el punto: con el prefijo `NEXT_PUBLIC_` era IMPOSIBLE escribirla, porque Next inlinea el valor en el build y cambiar `process.env` entre dos llamadas no cambiaba nada. **F1.4 hecha (13/08):** nace `lib/host.ts` con `etiquetaDeHost()`, la **única** función que mira el `Host`. Una IP desnuda (`209.97.146.136`) ya no se confunde con el subdominio `209`. No resuelve marcas ni organizaciones: solo decide si el rewrite a `/portal` se dispara. Zona de entrada para agentes nuevos |
| Z12 · Docs 🟢 | LIBRE | — | — | — | — | ✅ **LIBERADA el 2026-10-22: NEG-01 lista en `feat/comercial-negociacion` (PR #99, CI en verde con 42 e2e propias); la fusiona el dueño.** **(22/10) NEG-01 · Comercial negociación funcional, ROJO R3 (migración, forma aprobada por el dueño el 21/10)**: encima de `prospectos` — contactos, ofertas al dueño, competencia, notas, visibilidad, medidas y ubicación (buscador + pin; GPS pendiente). ✅ **LIBERADA el 2026-10-21: NOTIF-USUARIO aterriza en `main` y sale en `v0.12.0`, con las 17 e2e propias en verde en el CI.** **(21/10) NOTIF-USUARIO, ROJO R3 (migración, forma aprobada por el dueño el 21/10)**: bitácora y bóveda. — ✅ **LIBERADA el 2026-10-21: SEG-21OCT aterriza en `main` y sale en `v0.12.0`.** **(21/10) SEG-21OCT, ROJO R1**: correcciones de la auditoria de seguridad del 21/10 — bitacora y boveda del lote. — ✅ **LIBERADA el 2026-10-21: COB-COMP aterrizó en `main` dentro de `v0.12.0` (merge `4a966305`, CI en verde con las e2e; `v0.12.0` etiquetada y publicada por «Release»).** **(19/10) COB-COMP.** — ✅ **LIBERADA el 2026-10-07: la integración de las cinco ramas del 06/10 está en `main` (`f67d1611`).** INV-01. **(06/10) Verificado en su árbol:** typecheck limpio · **3415 unitarias en 247 archivos** · build · **e2e 893 de 895** (1 omitida; falla solo `grants-rol-app`, que necesita `docker run`) contra PostgreSQL 16.10 portátil con locale ICU. **Sin fusionar: ROJO R1, espera aprobación.** ✅ **LIBERADA el 2026-10-06: INTEGRA-RIESGOS-Y-CALC fusionada en `main` (`a0bdd4c7`).** **(05/10) INTEGRA-RIESGOS**: la bóveda remedida contra el código del 05/10 en el mismo árbol. ⚠️ `origin/feat/space-eyes-con-mejoras` reclama también Z12 en su copia del tablero (ver arriba). — ✅ **LIBERADA el 2026-09-22 junto con Z11**: nota `vault/06-Operacion/respaldo-diario.md`, tarjeta `docs/evidencias/12-instalar-respaldo-diario.txt` (dos bloques, g500 y DEMO) y cierre parcial de la 11. Se anadieron al MOC la nota nueva y `restaurar-un-respaldo-en-local`, que **no estaba enlazada desde ningun sitio**. — ✅ **LIBERADA el 2026-09-22, ronda 2:** cerrada D8 en `docs/Supervision/ABIERTOS.md` (migración de acentos, aplicada y medida en `spaces_ver2` y en DEMO) y actualizado `docs/Guion_Summit_20261014.md` con la decisión de "dónde se presenta" — con un aviso destacado que distingue lo que sigue valiendo del guion (el recorrido) de lo que quedó medido contra un servidor local y hay que rehacer (arranque, cronómetro, guion de reinicio, enlaces). Solo `docs/`, sin tocar `infra/` ni ningún `.sh` mientras corría `pruebas-update.sh` en paralelo. — ✅ **LIBERADA el 2026-09-22, ronda 1** (rama `fix/marcar-instalado-tras-migracion`): el defecto de la primera adopción del ADR 0037 queda **cerrado en código**, no solo corregido a mano en DEMO. La nota de la bóveda, la de entorno-y-despliegue y el expediente `adr0037-demo-20260922.md` lo dicen con la causa (el flag se mide en 2b, **antes** de las migraciones, y la tabla la crea una migración que viaja en la imagen) y con lo que NO cambió: el corte de «sin cambios», el orden respecto a la salud y los siete códigos de salida. — ✅ **Ola final del ADR 0037 CERRADA (22/09), zona liberada en el mismo commit** (`dc403dc`), y **esta vez el reclamo SÍ fue a un commit propio y anterior** (`1761488`) — justo lo que denuncia el aviso de abajo. Lo gordo: **el despliegue va por DOS vehículos y la tarjeta solo seguía uno.** `update.sh` vive en el ANFITRIÓN y **nada lo actualiza solo**; el de `main` rechaza `--comprobar` con `exit 1`, así que el Paso 3 seguido tal cual daba **96 `exit 1` al día para siempre** y el ADR sin efecto. Paso 0 nuevo, fila nueva en la tabla del Paso 2, aviso en el Paso 3, y **reencuadrado el Paso 1 y el ADR**: el congelamiento empieza con el `update.sh` nuevo, no con la migración. Además: **«96 correos al día» describe un canal que no existe** (cron manda correo por la SALIDA y las dos líneas redirigen a `cron.log`; el aviso llega por `reportar_a_flota` al panel de flota) — corregido en seis sitios **sin tocar una línea de cron**, y anotado que el dueño aceptó el coste llamándolo correos. —  ⚠️ **El reclamo de esta zona (22/09) NUNCA llego a un commit — hallado en revision, ronda 1.** La tarea 7 edito el archivo EN DISCO (reclamar → trabajar → liberar) antes del primer `git add`, asi que el historial de git nunca tuvo la fila en `TOMADA`: la ventana que la regla 1 de `AGENTES.md` existe para que OTRO agente vea por git antes de escribir nunca existio para nadie. No hubo colision -era el unico agente en la zona- pero es un atajo y sienta mal precedente: la proxima vez, el commit que reclama va ANTES de tocar los archivos de la tarea, no despues junto con el resto. Se deja constancia aqui a proposito, sin reescribir el historial. · ✅ **Tarea 7 CERRADA y LIBERADA (22/09): bitacora, nota de boveda (`actualizaciones-instancia.md`, enlazada desde el MOC) y la tarjeta humana del despliegue** (`docs/evidencias/tarjeta-actualizaciones-elegidas.md`, los 7 bloqueantes en orden). Sin codigo de aplicacion — de ahi que Z12 y no otra. · 📋 **EXPEDIENTE CONJUNTO F3+F4 ABIERTO (24/08, tarde), y la hoja REORDENADA EN DOS ETAPAS.** Etapa 1 levanta DEMO entera y la verifica POR DENTRO (`127.0.0.1:3001`) con el DNS sin tocar; etapa 2 hace el dominio y repite la verificacion por fuera. 🔴 **El orden anterior tenia una ventana de 502**: reapuntaba `demo.space-os.io` al PADRE ANTES de arrancar el proceso del 3001, asi que nginx proxeaba a un puerto sin nadie escuchando, en un nombre publico con visitantes. Efecto secundario y mejora: cada criterio de F4.4 queda comprobado DOS veces, y si difieren el culpable es nginx o el DNS y no la aplicacion. Nacen `docs/evidencias/captura-f3-f4.md` —30 bloques de captura en UNA sola linea cada uno, con cinco 🚦GATE, y un **C0** que comprueba que la zona la sirve Cloudflare: de eso depende que el DNS-01 sea posible y no estaba escrito en ningun sitio— y `docs/evidencias/fase-3-y-4.md`, el expediente con toda la evidencia local medida y 28 huecos ⧗ marcados. **Van juntas porque no se pueden contar por separado**: F3.5 depende de F4.5 (P5) y las dos mueren en el mismo bloqueo, TH-P4. ▸ Medido al levantarlo: **el criterio de F3.6 NO se cumple** —`rg appleboy/ssh-action|pm2 reload .github/` da TRES resultados en `deploy.yml` donde exige cero—, y eso es correcto: retirarlo antes de F3.5 es riesgo alto por el propio plan. ▸ Y `release.yml` y `promover.yml` **ya existen**, contra lo que afirmaba `fase-2.md` el 14/08. **Sin codigo tocado.** · 📄 **SINCRONIZACION DOCUMENTAL DEL 24/08 (tarde), zona tomada y liberada en el mismo commit.** Tres desfases medidos al retomar: ▸ **`ejecucion-plan-v3.md` se quedo en el 21/08** — no estaba entre las 10 notas que se pusieron al dia esa manana, y su fila **F4.3** seguia diciendo «espera el nombre del dominio» y «subdominio propio del dominio nuevo», que contradice al **ADR 0015**: el dominio es `space-os.io`, no es nuevo, y `demo.space-os.io` **se recupera**. ▸ El hallazgo **`PG_URL_SEGURA`** seguia enseñandose como vivo en `update.sh:558-579` y **esa cita ya no resuelve**: lo sustituyo `32042e5` (19/08) por cuatro banderas sueltas. Anotado como *corregido en codigo, pendiente de auditoria* — **no se le pone color desde aqui**. ▸ 🔴 Y el que muerde: el runbook mandaba `git pull` en el PADRE esperando **72** migraciones, sin comprobar la rama. `main` tiene **66** y va **182 commits** por detras, asi que en `main` el `pull` sale verde, el contador da 66 y **DEMO nace sin la migracion 72** —el arreglo de H1— sin un solo error. El runbook §3.2 comprueba ahora la **rama**, no el contador. **Sin codigo tocado.** · 🔴 **AUDITORIA DE F3.9 + M3 CERRADA (20/08): ROJO por un hallazgo** — [[auditoria-f3-9-y-m3]]. Zona tomada y liberada sin tocar `infra/` ni codigo: la auditoria **no corrige**. `update.sh:891` publica la contrasena en el log que sube al bucket cuando el `=` de la consulta va percent-encoded (`?password%3Dsecreto`); medido, con contrafactual y con la subida ocurriendo. Cae por **M2**; atenuante: esa URL nunca conecto. **El color final lo decide Jochelo.** Lo VERDE: 33 URLs adversarias contra el parseador real, ninguna en `argv`; arnes entero 95 · 621 · 0 rojas; 13 mutantes dirigidos, 0 escapan. **Pendiente de sesion de remediacion:** el recorte de `:891` y **cinco derivas documentales** (619 vs 621 en el README, «88 escenarios» donde son 95, la cita de P7 mal en cuatro sitios, tres citas mas derivadas, y **no existe TH-F3.9**). ‹anterior› ✅ **CUATRO HALLAZGOS DE AUDITORIA CERRADOS (20/08): lo que el actualizador contaba de si mismo.** Zona tomada AL EMPEZAR y liberada en el mismo commit; solo `infra/scripts/` y la boveda. 🚨 **① La barrida de mutantes estaba ROTA, no "sin correr":** los dos mutantes de `PULL_ESPERAS` de F3.8 mutaban `${PULL_ESPERAS:-1 5 30}` **con los dos puntos**, forma que H-1 quito ese mismo dia; el validador del arnes los daba por `INVALIDO … toco 0 lineas, no una` y **`--mutantes` salia con 1 al llegar ahi**, o sea que la barrida completa era IMPOSIBLE desde el commit anterior. Reescritos contra la linea de hoy **conservando lo que cada uno sabotea** (valor por omision vacio / backoff aplanado a 1 s) y los dos **CAZADOS contra el arnes ENTERO** (20 y 5 comprobaciones en rojo). 🔢 **Y el recuento, medido y no recordado: 52 mutantes** — 43 sobre `update.sh` (`grep -c "^  probar_mutante "`) y 9 sobre `respaldo.sh`. El README decia 44, que era la cifra de antes de D1. **Los 52 pasados por las tres comprobaciones de validez: 52 validos, 0 invalidos**, o sea que ningun otro ha derivado. La barrida entera sigue SIN correrse (>5 h en esta maquina). 📋 **② La tabla de codigos de la CABECERA de `update.sh` no listaba el 6 ni el 7** dos dias despues de D1 — y ese archivo, no el README, es el que se instala en el droplet y el que se abre a las 4 de la manana; el que faltaba incluia **7 · LA BASE QUEDO VACIA**. Anadidos. **Ojo al tocar la cabecera: el `--help` imprime un rango FIJO** (`sed -n 2,131p`) y hubo que remedirlo — E73 lo caza, y lo cazo. De paso, el AVISO 5 decia «seis de los siete codigos» cuando ya eran **nueve**. 📄 **③ El ejemplo de registro publicable del README estaba caducado por D1** (`7a · base restaurada (esquema Y registro de migraciones)`, cadena que `79447d7` borro del codigo, y un `VUELTA ATRAS COMPLETA` sin su coletilla). **Regenerado de una corrida REAL** (escenario E13), no a mano. ⚖️ **④ Dos afirmaciones acotadas, las dos de la clase H1:** `pg_restore --list` valida el **indice**, no los bloques de datos —un dump truncado al 99,5% pasa el guard, el `drop` corre y la base queda vacia (codigo 7)—; y «La base NO se vacio» se afirmaba tambien cuando el que murio fue `psql` **despues** de que el servidor confirmara. Ahora el mensaje dice lo que sabe y trae los dos comandos segun lo que se encuentre; **E95 exige ahora lo CONTRARIO de lo que exigia**: que la frase incondicional NO este. 🟡 **DOS HALLAZGOS DECLARADOS Y NO ARREGLADOS:** (1) `5b · parando … y guardandolo como space-os-anterior` se registra **antes** del `rename`, asi que en la rama fallida el log conserva esa frase — mitigado por el `AVISO` posterior, pero es un **sexto sitio** del mismo patron: el log cuenta el plan, no el resultado; (2) `pruebas-vuelta-atras-real.sh` destruye su base pero **no los roles** que creo (`d1r_mig_test`, `d1r_app_test` quedan en el cluster). 🧪 Verificado: `95 escenarios · 621 comprobaciones · 0 rojas` (venia de 619), typecheck limpio, 821 unitarias.  ✅ **D1 CERRADO (20/08): la vuelta atras devuelve la base como estaba.** Zona tomada AL EMPEZAR y liberada en el mismo commit; solo `infra/scripts/` y la boveda. **Aprobado por Jochelo el 18/08** el arreglo de fondo (restaurar sobre limpio, no solo avisar). 🔑 **El defecto:** `pg_restore --clean --if-exists` solo suelta los objetos que estan DENTRO del dump, asi que lo que creo la migracion del release fallido SOBREVIVIA — medido contra PG 16.14: la tabla seguia ahi y `schema_migrations` volvia a sus filas de antes SIN ella. Con una migracion no idempotente el release **no se podia volver a aplicar nunca** («relation … already exists», salida 2, cada noche). 📏 **PRIMERO SE MIDIO que el dump BASTA**, que era la condicion de parada: el rol de la app vive en el SERVIDOR y el `drop` no lo toca; vuelven RLS, politicas, `force`, `pgcrypto`, GRANTs y `alter default privileges`; la app sigue viendo solo sus filas y **no puede** apagar la RLS; la huella vuelve identica. ⚠️ **Lo unico que el dump NO trae es `CREATE SCHEMA public`** —`pg_dump` solo emite sus GRANT—, asi que el esquema se recrea a mano con `authorization` al dueno leido antes (si no, el dueno cambia en silencio). 🧨 **Es un `drop` en un guion que corre en TODAS las instancias**, y por eso lleva cuatro cerrojos: no se dispara fuera de la vuelta atras (`VUELTA_ATRAS_EN_CURSO`), exige respaldo **que exista, no vacio y LEGIBLE** (`pg_restore --list`; esto cierra de paso el viejo `pg_restore` sin guarda `-s "$BK"`), todo lo que falla ANTES del `drop` deja la base intacta con su comando de rescate, y **el peor caso tiene codigo propio: 7 · LA BASE QUEDO VACIA**, con los dos comandos en orden. 🔢 **Dos codigos nuevos: `6`** (sirve, pero la base no volvio — o no consta) **y `7`**. Eran 7 codigos, ahora 9. 🧪 Arnes: **95 escenarios · 619 comprobaciones · 0 rojas** (rojo primero: **37** sobre 88 escenarios). Nuevos **E89-E95** y ampliados **E14/E17/E18/E86**. Predicado nuevo `antes_que`: el ORDEN es la mitad del contrato. **52 mutantes** (44 + 8); los **ocho** del cambio, **CAZADOS y contra el arnes ENTERO**, no contra copia reducida. **Barrida completa NO corrida.** 🧫 **Y un arnes NUEVO contra Postgres de verdad**, `pruebas-vuelta-atras-real.sh` (**27 comprobaciones · 0 rojas**): reproduce el defecto, la consecuencia, el arreglo y el aislamiento del rol restringido; **extrae de `update.sh`** el SQL de limpieza y la huella para que no puedan derivar; y se niega si la base no acaba en `_test`/`_e2e`. Tres mutantes se cazaron **ahi**, porque `psql` en el otro arnes es un doble y no tiene catalogo. 🔴 **DOS HALLAZGOS MEDIDOS Y NO ARREGLADOS, los dos para la Fase 5:** (1) si el rol privilegiado **no salta la RLS**, `pg_dump` NO puede volcar `config_negocio` (`force row level security`) — salida 1 con un archivo de 110 092 bytes, o sea **no vacio**: lo caza el guard por codigo de salida, no el de tamano, y esa instancia **no se actualiza nunca**; (2) si `pgcrypto` la instalo OTRO rol, la vuelta atras de HOY no restauraba **nada** («must be owner of extension», revertido entero) — **el arreglo de D1 quita esa via de fallo de paso**, porque `pgcrypto` es *trusted* desde PG13. ⚠️ **`psql` pasa a hacer falta en la vuelta atras** (solo ahi). Si una instancia no lo tiene, el update no restaura y sale 5 **sin tocar la base**. El aprovisionamiento instala `postgresql-client`, que ya trae los tres. 📏 **Y el `drop` solo alcanza a `public`**: lo que quede fuera lo denuncia la huella (codigo 6), no lo repara. ✅ **Los cinco sitios donde `update.sh` le decia al operador algo que no era verdad (20/08).** Zona tomada AL EMPEZAR y liberada en el mismo commit; solo `infra/scripts/` y la boveda. 🔑 **El defecto de fondo es uno: el script CALCULA bien y CUENTA mal.** Los dos `salir` de «VUELTA ATRAS A MEDIAS» afirmaban sin condicion que el contenedor viejo estaba «aparcado como `-anterior`», y el **comando** que iba dos lineas despues ya se calculaba bien (`comando_rescate`): el mismo mensaje se contradecia a si mismo. Si el `rename` de 5b fallo, el viejo **conserva su nombre** y `-anterior` **no existe** —lo borro el `docker rm -f` del propio 5b—, o sea que a las cuatro de la manana mandaba a mirar un contenedor que no esta. Ahora la frase sale de **`estado_del_viejo()`**, hermana de `comando_rescate()`; **si tocas una, toca la otra**. ⚠️ **`PULL_ESPERAS` cambio de semantica**: era `${PULL_ESPERAS:-1 5 30}` y los dos puntos sustituyen **tambien el valor vacio**, asi que `PULL_ESPERAS=""` daba **3 reintentos** (medido) mientras el codigo y el README juraban que era ninguno; solo un ESPACIO los apagaba. Hoy es `${PULL_ESPERAS-…}`: **ausente = tres, vacio = ninguno**. Si alguien vuelve a poner los dos puntos, E88 lo caza. 📏 **Dos afirmaciones de comentario corregidas, no arregladas**: «esos tres lo DICEN» eran **dos** —con `flock` ausente el log trae solo `ERROR update: falta flock…` porque sale ANTES del candado y `subir_log_remoto` se rinde en su primer guard, y ni siquiera existe el publicable (medido)—; y «pasan seis de los siete codigos» excepcionaba solo el 75, cuando `exit` pelados hay **tres** (el 75, `--help` con 0 y un argumento invalido con 1, los dos ultimos anteriores al candado). ⚠️ **Y una defensa que el arnes NO puede ver, como el `env VAR=…` de `correr_pg`**: el caso de `flock` ausente exigiria que `flock` no estuviera en el PATH del sistema, y el arnes monta dobles, no los quita. Esta **medido a mano** y escrito, no fijado por una prueba. 🧪 Arnes: **88 escenarios · 557 comprobaciones · 0 rojas** (rojo primero: **7** sobre 88). Nuevos **E86/E87** —los primeros que ejercitan la rama `else` de `comando_rescate`, que hasta hoy **no cubria nadie** (H2)— y **E88**; ampliados **E18/E32** con la rama contraria y **E47** con el aviso de que no hay con que subir. **44 mutantes** (35 + 9), 4 corridos aislados y cazados, **contra una copia REDUCIDA de 9 escenarios** —no contra los 88, como hicieron los ciclos anteriores—; barrida completa NO corrida. 🚫 **D1 y la restauracion de §7a NO se tocaron**: este ciclo cambio TEXTO, no comportamiento. ✅ **M3 · la conexión dejó de viajar como URL (19/08).** Zona tomada al empezar y liberada en el mismo commit; solo `infra/scripts/` y la bóveda. 🔑 **Van TRES ciclos y tres codificaciones del mismo parámetro** —`?password=`, `?PASSWORD=`, y ahora `?%70assword=` / `?passwor%64=` / `?%70%61%73%73%77%6f%72%64=`, que **libpq decodifica y usa** (medido conectando de verdad, con `scram-sha-256` **forzado** y control negativo: ojo, con el `pg_hba` por omisión de la imagen el `127.0.0.1` va por `trust` y **todo** conecta, que es como se mide esto mal)—. El fondo no era que faltara un caso: **una lista negra sobre un espacio de nombres que se decodifica no se puede demostrar completa**. Así que `pg_dump`/`pg_restore` dejan de recibir `--dbname=<url>` y reciben **`-h -p -U -d`**, con todo lo demás por variables `PG*`. **El invariante que hay que auditar en cualquier cambio de `correr_pg`: en `argv` no aparece nada que venga del `userinfo` ni de la consulta, bajo ninguna codificación.** La línea que lo hace todo es una: el **nombre** del parámetro se percent-decodifica ANTES de mirarse. Lista **blanca** de 8 parámetros, **medidos uno a uno** contra `libpq.so.5.16` —los tres de SSL exigieron levantar TLS de verdad en el Postgres efímero, porque sin eso cualquier valor da el mismo «server does not support SSL»—; lo que no está **para el update con salida 1** nombrando el parámetro, y con eso `?PASSWORD=` deja de ser un «límite aceptado». `sslpassword` se sigue descartando: `PGSSLPASSWORD` **no existe** (0 apariciones en el binario, mientras `sslcert`/`PGSSLCERT` están pegadas en los bytes 212560/212568). ⚠️ **`env VAR=… cmd` deja el secreto en el argv de `env`, y el arnés NO lo puede ver** —los dobles reciben su propio argv—: esa defensa vive solo en el comentario de `correr_pg`, no la borres. 🧪 Arnés: **85 escenarios · 532 comprobaciones · 0 rojas** (rojo primero: **45** sobre 83 escenarios). Nuevo: `argv_sin_marca`, una comprobación **global** en los 85 escenarios —toda credencial lleva una cadena marcadora y ninguna puede aparecer en `argv`—, que es el contrapunto de probar codificación por codificación. **40 mutantes**, 7 corridos aislados y **cazados**; barrida completa NO corrida (pasa de 15 h). **Tres mutantes del ciclo 3 se retiraron sin sustituto**: apuntaban a la línea que reconstruía la URL, que ya no existe. 📏 **Ojo con las citas**: M3 movió `update.sh` unas **94 líneas**; las citas `update.sh:NNN` por encima de ~790 en `ejecucion-plan-v3.md` y en las notas de días anteriores han derivado y no se remidieron (fuera de alcance). ✅ **F3.9 · ciclo 3 de correccion: la credencial que viajaba en la CONSULTA (19/08).** Zona tomada AL EMPEZAR y liberada en el mismo commit; solo `infra/scripts/` y la boveda. 🔑 **La URL se desarmaba por el `userinfo` y la consulta se pasaba ENTERA:** `postgresql://spaces@host:5433/spaces?password=secreto` llegaba tal cual al `--dbname` de `pg_dump`, o sea la contrasena en `argv`, visible con `ps` para cualquier proceso del droplet; igual con `?sslpassword=`. No es una forma inventada — libpq la acepta (medido con `psql` 16) y `pg-connection-string` 2.14.0, el parser de la app y de `migrar.mjs`, la lee **como la contrasena**. 📏 **Y GANA sobre la del `userinfo` en los dos** (medido contra un Postgres efimero: userinfo mala + consulta buena entra; al reves, «password authentication failed»), asi que la de la consulta es la que va a `PGPASSWORD`. ⚠️ **`sslpassword` se quita y se PIERDE, y eso queda dicho en el log:** `PGSSLPASSWORD` **no existe** — medido sobre `libpq.so.5` de `postgres:16-alpine`, donde `PGSSLMODE`, `PGSSLKEY`, `PGSSLCERT` y `PGSSLROOTCERT` si estan y esa tiene **cero apariciones**. Con la llave de cliente cifrada el respaldo fallara y el update se parara en `BACKUP VACIO` sin tocar nada; la salida es dejar esa llave sin cifrar. ⚠️ **Lo que NO se toca importa mas que lo que se quita:** se quitan **solo** `password` y `sslpassword` —`sslmode`, `sslrootcert`, `options`, `application_name`, `connect_timeout` y `target_session_attrs` **cambian como se conecta** y se conservan intactos—, y si no aparece ningun parametro de credencial la URL **no se reescribe**: pasa byte a byte. E77 lo fija con la clave EN MEDIO de los otros seis. 🔴 **TRES defectos propios en el mismo cambio, los tres cazados ESCRIBIENDOLO y ninguno por el arnes, que estaba en VERDE:** (a) los secretos pasados con `env PGPASSWORD=… pg_dump …`, que los deja **en el argv de `env`** — la misma fuga por otra puerta; el arnes **no puede** verlo porque los dobles reciben su propio argv, no el del proceso que los lanza; ahora son dos ramas con prefijo de asignacion de bash, con el porque escrito al lado. (b) decidir la reescritura mirando «hay contrasena» en vez de «habia algo que quitar» dejaba la URL ENTERA en argv cuando la consulta trae `?password=` **vacio**, porque esa consulta vacia **pisa** la del `userinfo` — **E79**, visto en rojo contra una copia con la condicion anterior. (c) mandar `sslpassword` por una variable de entorno **inexistente**, que «funciona» porque una variable que nadie lee tampoco estorba. Escribir el arreglo de una fuga resulto tan peligroso como la fuga. 🩹 **Tres documentos que afirmaban lo que el codigo no hace:** (1) README y cabecera prometian que la clave podia llevar `@ / ? \` **sin codificar**, y de los cuatro **solo la barra invertida** la aceptan los dos clientes —y en `instancia.env` tampoco, que lo sourcea bash—; quien siguiera esa instruccion se quedaba con una instancia **cuyo respaldo corria y cuya app y cuyas migraciones no**; ahora los dos dicen **percent-encoded siempre**, con la tabla de lo medido en el README §5; (2) «ante una URL ambigua el update se para con salida 1» **solo es cierto SIN puerto**: con puerto no se para, publica un `base=` falso y muere cuatro pasos despues como `BACKUP VACIO` —un fallo de PARSEO disfrazado de fallo de RESPALDO—; **el parseo NO se toco (fuera de alcance)**: se corrigieron los documentos, el mensaje manda ahora a mirar el `base=` antes que `pg_dump` y **E78 fija lo medido**; (3) un comentario decia que cortar por el primer `@` «ni siquiera es lo que hace libpq», y **si lo hace** — la regla del ULTIMO `@` es la de WHATWG/node-pg, y esa discrepancia entre clientes es justo **lo que hace correcta** la decision de mandar la clave por el entorno. 🧪 Arnes: de **73 · 358** a **79 escenarios · 399 comprobaciones · 0 rojas**; los cuatro escenarios nuevos de la fuga se vieron **EN ROJO (16 comprobaciones)** antes de tocar una linea, con el `--dbname=…?password=CLAVE-EN-LA-CONSULTA` a la vista. Mutantes: **37** (M1: arnes entero corrido; **barrida completa NO**; los **cinco** del cambio, aislados y CAZADOS, con la copia reducida en `infra/scripts/` y borrada despues — en `/tmp` no vale: `RAIZ` apunta a `/`). 📏 **Citas remedidas LEYENDO** (`update.sh` de 1181 a **1337** lineas): `correr_runner` **`:924-930`** (`infra/scripts/README.md:207`, segunda vez el mismo dia), el rango del `--help` de `2,113p` a **`2,121p`**, el contenedor aparcado en **`:1303`** y **`:1313`**, y el `pg_restore` sin guarda en **`:1311`**. 🔴 **Lo que NO se toco, a proposito:** multi-host y URL de socket (parada dura, fuera por decision), D1 y la restauracion de §7a, H1, el `pg_restore` sin guarda, H2, H-1, H-B, H-C. Y un limite ESCRITO: `?PASSWORD=` en mayusculas **si** viaja en argv, porque libpq rechaza esa URL y por tanto nunca ha funcionado en ninguna instancia. ✅ **F3.9 · ciclo 2 de correccion: los DOS fallos de parseo de la credencial (19/08).** Zona tomada y liberada en el mismo commit; solo `infra/scripts/` y la boveda. 🔑 **Habia dos recortes de la misma URL a 36 lineas uno del otro, y los dos estaban mal, cada uno a su manera.** 🔴 **El del log era una REGRESION de `70b8cc5`:** quitaba la consulta ANTES de cortar por el ultimo `@`, asi que una clave con `?` decapitaba la cadena y al bucket viajaba `base=spaces:cl` — usuario y prefijo de la clave. La version anterior acertaba en ese caso, y libpq acepta esa URL: es una instancia que funciona de verdad. 🔴 **El de `argv` cortaba por el PRIMER `@`** y su guard `[^@/]+@` ni dejaba entrar una clave con `/`. Medido en `argv` real: `spaces:p@ssw0rd@…` daba `--dbname=postgresql://spaces@ssw0rd@localhost…` con `PGPASSWORD=p`, y `spaces:pa/ss@…` pasaba **la URL entera** con la clave dentro. ⚠️ **Y eso no era solo una fuga: era disponibilidad.** libpq corta igual por el primer `@`, asi que esa URL no conecta —`could not translate host name "ssw0rd@…"`—, el respaldo aborta y **esa instancia no puede actualizarse nunca**. 🧩 **Ahora hay UN solo parseo y de el cuelgan los dos consumidores**: `partir_url` (`update.sh:550-585`), con `destino_de_url` (`:591-593`) y `decodificar_porciento` (`:601-607`) encima. Corta por el **ultimo** `@`; el usuario y el host tienen que parecerlo; y si no se entiende **falla cerrado**: publica `(url no parseable)` —las mismas palabras que `destinoSeguro()` de `scripts/migrar.mjs:225-232`— y el update se para con salida 1 en **`update.sh:649-664`** antes de tocar nada, porque pasar la cadena entera a `--dbname` seria justo la fuga que se quita. Una cadena `clave=valor` de libpq se publicaba **entera, con `password=` dentro**: ese es el caso que obliga al fallo cerrado. 🩹 Cae tambien la excepcion de la **barra invertida**, que dejaba la URL completa en `argv` a proposito («mejor una clave visible en `ps` que un respaldo que no corre»): se duplica antes del `printf %b` y se decodifica sin corromperla. 📋 **Arnes: 63·300 -> 73 escenarios · 358 comprobaciones · 0 rojas**, con **23 comprobaciones en rojo enseñadas antes de tocar una linea**. E62 a E72 cubren `@`, `/`, `?`, `@` repetida, `%40`, barra invertida, sin clave, sin `@`, `@` al final y lo que no es una URL, y **cada escenario afirma DOS cosas**: que sale al archivo que viaja y que llega a `argv`. 🐛 **Un defecto propio, cazado al remedir:** documentar la URL en la cabecera **descuadro el `--help`**, que es un rango de lineas FIJO y se comio cuatro lineas sin decir nada. Corregido a `2,113p` y fijado por **E73**, que lo comprueba por los dos extremos. 🧪 **Mutantes 28 -> 32** (M1: **arnes entero corrido; barrida completa NO**, solo los **cinco** que tocan el cambio, aislados y CAZADOS). El mutante viejo del hallazgo 3 ya no se puede escribir —su linea era un `sed` que dejo de existir— y lo sustituye el mismo defecto en el sitio nuevo. ⚠️ **Y una trampa del propio arnes, medida:** la copia reducida para correr solo unos mutantes **no puede vivir en `/tmp`**. `RAIZ` sale de `dirname "$0"/../..`, asi que desde `/tmp` apunta a `/`, no encuentra `respaldo.sh` y **los cinco mutantes salen CAZADOS con 200 rojas cada uno — las mismas 200 que da el arnes sin mutar**. Un CAZADO que no distingue mutante de base no prueba nada. La copia va en `infra/scripts/` y se borra despues. 📏 **Citas remedidas LEYENDO** (archivo de 1098 a **1181** lineas): las cuatro que estaban BIEN en HEAD —`correr_runner` **`:775-781`** (`infra/scripts/README.md:207`), contenedor aparcado **`:1150`**/**`:1160`**, `pg_restore` sin guarda **`:1158`**— y el rango del `--help`. 🚩 **Las de la celda de mas abajo (`:430`, `:777`, `:785`, `:1001`, `:1009`, `:1011`, `:876`, `:881`, `:882`, `:886`) NO se han tocado: ya apuntaban mal en HEAD**, medidas contra versiones anteriores del archivo. Recalcularlas restando es como se estropea una cita: se dejan como registro historico y quien las necesite, que las mida. ✅ **F3.9 · ciclo 1 de correccion: los dos invalidantes y el hallazgo 3 de su auditoria (18/08).** Zona tomada y liberada en el mismo commit; solo `infra/scripts/` y la boveda. 🔑 **Lo que fallaba no era el diseno de dos logs —eso la auditoria lo confirmo leyendo el archivo que viaja— sino TRES documentos afirmando cosas que el codigo no cumplia.** 🔴 **INVALIDANTE 1: el proceso que PIERDE el candado escribia en el log publicable de la corrida que lo TIENE.** `SPACE_OS_UPDATE_EN_CANDADO=1` se exportaba ANTES del `flock`, asi que cuando `flock -n -E 75` devolvia 75 sin ejecutar al hijo, el padre conservaba la variable, cumplia el guard de `registrar` y su linea de «ya hay otro update en marcha» caia dentro del `update-publicable.log` de la OTRA corrida — y viajaba al bucket dentro de su objeto. Justo el «mezclar dos historias» que el commit decia evitar. Ahora la marca va en la MISMA linea del `flock` (prefijo de asignacion: entra en el entorno del binario y el hijo la hereda, el padre no se queda con ella). ⚠️ **El arnes no lo veia porque E7 afirmaba `no_hubo s3cmd` y NUNCA abria el archivo que viaja**: comprobaba «no sube» y no «no escribe». De ahi los predicados `publicable_dice`/`publicable_calla`, que miran el archivo en el disco y no lo que recibio el doble de `s3cmd`. 🔴 **INVALIDANTE 2: «al terminar —salga bien o mal— subir» no se cumplia en DOCE salidas.** `respaldo.sh` no se sourceaba hasta el final del bloque de comprobaciones, y `subir_log_remoto` se rendia en su `declare -F` **en silencio**; las doce `salir "$EX_CONFIG"` anteriores escribian el publicable y no subian nada. Son los fallos de una instancia MAL APROVISIONADA, o sea la clase que uno mas quiere diagnosticar sin entrar. Ahora el `source` va **justo despues de `$CONF`** y **nueve de esas doce viajan**. 📏 **Y no puede ir antes de `$CONF`**: `respaldo.sh` deriva `SPACES_ENDPOINT` de `SPACES_REGION` EN EL MOMENTO de sourcearse, asi que una instancia con `SPACES_REGION=sfo3` acabaria hablando con el endpoint de nyc3. Las tres que siguen sin poder —falta `flock`, falta `$CONF`, falta el propio `respaldo.sh`— no tienen con que subir por definicion: las dos ultimas **lo dicen** ahora en el log (E61) y la de `flock` sale antes del candado, asi que ni siquiera tiene publicable propio. ⚠️ **La justificacion escrita en el codigo era falsa**: decia «tampoco habria credenciales que usar» y `$CONF` ya esta sourceado — lo que faltaban eran las FUNCIONES, no las llaves. 🔑 **HALLAZGO 3, prioritario aunque la auditoria lo dejo fuera: `destino_de_url` no siempre cortaba la credencial**, y su salida es la PRIMERA linea de todo log que viaja. Medido: `%40` bien, pero `spaces:p@ssw0rd@…` dejaba `ssw0rd@…` (trozo de la clave) y `spaces:pa/ss@…` salia entero, usuario incluido — el patron `[^@/]*@` exigia que el `@` llegara antes de la primera barra. La funcion es ANTERIOR a F3.9; lo que F3.9 le cambio fue el PERFIL DE RIESGO: lo que se quedaba en el droplet ahora sale a un bucket. Ahora corta por el ULTIMO `@` tras quitar la consulta; se prefiere esconder el host a mandar la clave. E62 y E63 (el arnes solo ejercitaba el `%40`, el caso que ya funcionaba). 🟡 **Menor 4, documentado y NO arreglado:** una SENAL a media subida del log **si** cambia el codigo de salida (`trap` de `respaldo.sh` → 130/129/143), y esa ventana existe ahora en TODAS las salidas, incluida la buena. El `|| true` solo cubre el FALLO. Cerrarlo exige tocar `respaldo.sh`, que esta auditado. 🟡 **Menor 5:** la boveda prometia mas asepsia de la que hay. Lo que viaja lleva `base=localhost:5433/spaces`, la URL del registry y la ruta local del dump — dentro de lo que el plan permite, pero «ni siquiera un nombre de tabla» sugeria otra cosa. Redaccion ajustada a lo que de verdad sale. 📏 **Citas remedidas LEYENDO, que `update.sh` volvio a crecer (de 1032 a 1098 lineas):** `correr_runner` paso de `:626-632` a `:692-698` (`infra/scripts/README.md:207`) — **segunda vez que se mueve el mismo dia**, y ya van seis citas mal recalculadas en esta rama. Y las de H1, que **no se tocan pero si se mueven**: la frase del contenedor aparcado estaba en `:1067` y `:1077` (eran `:1001`/`:1011`) y el `pg_restore` sin guarda `-s "$BK"` en `:1075` (era `:1009`). ⏭️ **Las cuatro se volvieron a mover el 19/08** —el archivo pasó de 1098 a **1181** lineas— y estan remedidas LEYENDO en la celda de ese ciclo, aqui arriba: `correr_runner` en **`:775-781`**, el contenedor aparcado en **`:1150`** y **`:1160`**, y el `pg_restore` sin guarda en **`:1158`**. 🧪 Arnes: de **58·278** a **63 escenarios · 300 comprobaciones · 0 rojas**; los tres primeros escenarios nuevos se vieron **EN ROJO (10 comprobaciones)** antes de tocar una linea. Mutantes: **28** (tres nuevos). ⚠️ **La barrida completa NO se corrio** —decision M1, ~25 min por mutante en esta maquina—: se corrieron **siete aislados**, los tres nuevos y los cuatro de F3.9, **todos cazados**. Esta escrito, no supuesto. 🔴 **Lo que NO se toco, a proposito:** D1 y la restauracion de §7a (tarea de Jochelo, la siguiente), H1, el `pg_restore` sin guarda `-s "$BK"` y H-1. Ni bucket, ni llave, ni regla de 90 dias, ni el comando de verificacion: siguen siendo tarjeta humana en `README.md` §8. ⚠️ **Y queda uno reportado, no arreglado:** con una clave que lleva `@` o `/` sin codificar, `PG_URL_SEGURA` parte por el PRIMER `@` (`update.sh:558-579`) y deja usuario y trozo de clave **en `argv` de `pg_dump`**, visibles en `ps`. No sale del droplet —eso lo cierra `destino_de_url`— pero es el mismo defecto de parseo en otra funcion, y es zona de la contrasena: no se toco sin encargo. · ✅ **F3.9 · el log del update viaja al bucket, sin datos de negocio dentro (18/08).** Zona tomada y liberada en el mismo commit; solo `infra/scripts/` y la boveda, nada de `apps/web` ni de `db/`. 🔑 **El diagnostico cambio la forma de la tarea, y hay que leerlo antes de tocar esto:** `update.log` **NO se puede subir**. Ahi cae, por `eco`, la salida CRUDA de las herramientas —el runner de migraciones (un error de Postgres arrastra **la fila** que lo provoco), `pg_dump`, `pg_restore`, la sonda de huella y, la peor, **`docker logs --tail 30` del contenedor nuevo en el paso 7, que son los registros de la APLICACION**—. Asi que la tarea no era «anadir una subida» sino **separar lo que el script emite de lo que emiten sus herramientas**, y eso se midio ANTES de disenar. Ahora hay **dos logs** y una sola regla los separa: `registrar` escribe en los dos, **`eco` solo en el local**. `update.log` sigue igual (todo, crudo, acumulado, solo en el droplet) y nace `update-publicable.log` (solo esta corrida, solo lineas del script mas su codigo de salida), que es **lo unico que viaja**. **No hay lista de palabras prohibidas ni filtro por regex**: un filtro se olvida de un caso y nadie se entera —lo que no se emite no puede filtrarse—. Destino `s3://space-os-logs/<instancia>/<AAAA-MM-DD-HHMM>.log`, **90 dias por regla de ciclo de vida del bucket** y ni un borrado remoto, mismo criterio que F3.7. ⚠️ **`space-os-logs` NO es `space-os-respaldos`**: dos buckets, dos retenciones (90 contra 30) y posiblemente dos permisos —con la llave de F3.7 a secas la subida da **403**—. 🔴 **Un `trap EXIT` parecia la respuesta y NO lo es:** `respaldo.sh` hace `trap - EXIT INT TERM HUP` al cerrar su subida, asi que el trap quedaria **desarmado justo en la segunda mitad** del script —la mitad en la que las cosas salen mal— y el README afirmaria algo falso. La subida cuelga de `salir()`, **la unica puerta una vez tomado el candado**, por donde pasan los siete codigos documentados; **si el proceso muere por una senal no hay log en el bucket**, y eso queda ESCRITO como limite, no disimulado. Cerrarlo de verdad exige tocar `respaldo.sh`, que esta auditado: **reportado, no arreglado**. Otras dos que conviene no descubrir tarde: el **`--dry-run` tambien manda su log** (a proposito: es la corrida obligatoria la primera vez en cada instancia) y el que se encuentra el **candado tomado no sube nada**. Una subida fallida **no cambia el codigo de salida** —seria cambiar lo que el cron lee por un problema de red— pero deja `LOG REMOTO FALLIDO`. **TDD por encima del liston del plan**: la tarea dice «prueba que falla primero: no aplica», pero eso se escribio antes de que el arnes existiera —los **12 rojos se vieron ANTES** de tocar una linea de `update.sh`—. Arnes: de **51·236 con 21 mutantes** a **58 escenarios · 278 comprobaciones · 0 rojas** y **25 mutantes · 0 escapan** (~100 min medidos). Los dobles de `s3cmd` y `aws` **guardan ahora el CONTENIDO de lo que suben**, no solo que subieron: un criterio en negativo no se comprueba mirando la linea de comandos, hay que **leer el archivo que viaja**. E53 hace escupir a proposito un RFC, un nombre de cliente, un correo y un importe, y comprueba que **los cuatro siguen en `update.log`** y **ninguno sale del droplet**; tambien fija que no salgan las llaves de Spaces **ni la contrasena de Postgres** —hoy no sale porque toda linea que nombra la conexion pasa por `destino_de_url`, y esa afirmacion existe para que un `registrar` futuro no la mande a un bucket—. Cuatro mutantes nuevos, todos validados: **subir `update.log` crudo** (el defecto de la tarea), que **`eco` escriba tambien en el publicable** (la misma fuga por la otra puerta), **subir solo cuando el update sale bien** y **no vaciar el publicable** (subiria el historico entero cada noche). ⚠️ **E6 hubo que corregirlo**: afirmaba `no_hubo 's3cmd'` como atajo de «el dump vacio no se sube», y desde F3.9 ese atajo es falso —el LOG si sube, precisamente porque el update fallo—; ahora dice lo que quiere decir: `no_hubo_regex 's3://[^ ]*\.dump'`. 📏 **`update.sh` paso de 907 a 1032 lineas y con eso se movieron todas las citas por debajo de la 110.** Remedidas LEYENDO (no restando): la frase del contenedor aparcado de H1 esta ahora en **`:1001` y `:1011`** (eran `:876`/`:886`), el `pg_restore` sin guarda `-s "$BK"` en **`:1009`** (era `:884`), `PULL_ESPERAS` en **`:430`** (era `:303-305`) y en `README.md:115` (era `:110`), la poda en **`:777`** y la subida del respaldo en **`:785`**. El rango fijo del `--help` paso de `2,103p` a `2,109p` — y el 19/08 a **`2,113p`**, esta vez porque se descubrio ROTO: la cabecera crecio y la ayuda se comio cuatro lineas sin decirlo. Desde entonces lo fija **E73**, por los dos extremos. 🚩 **Y aparecio la quinta cita mal recalculada de esta rama**: `README.md` afirmaba `update.sh:407-413` para `correr_runner` y **ya apuntaba mal antes de este commit** —en HEAD estaba en la 501—; corregida a **`:626-632`**, remedida leyendo. 🔴 **Lo que NO se toco, a proposito**: la restauracion de §7a (**D1**), H1/H2 del ciclo corto y `PULL_ESPERAS` (**H-1**, cuyas coordenadas se remidieron pero cuyo texto sigue siendo falso). **Ni bucket, ni llave, ni regla de 90 dias, ni el comando de verificacion** (`s3cmd get s3://space-os-logs/demo/...`): tarjeta humana en `README.md` §8, hermana de la de §7 y **distinta**. Y **la ultima mitad del criterio es de una persona**: la primera subida de cada instancia **se lee entera a ojo** y lo que se encontro se anota en `docs/Registro_Cambios.md`. · ✅ **F3.7 · los TRES hallazgos de su auditoria, corregidos (18/08).** Zona tomada y liberada en el mismo commit; solo `infra/scripts/` y la boveda, nada de `apps/web`. 🔑 **H1 — la poda ordenaba por NOMBRE y con eso podia borrar el respaldo de LA CORRIDA EN MARCHA**: `sort` ordena la RUTA, no la antigüedad, asi que basta un dump con otro nombre para que ordene DESPUES de `spaces_2026…` y cuente como «de los mas recientes» —y el nombre patologico **no es inventado: es el que el propio script documenta para el uso a mano** (`respaldo.sh:11` y README §7, `spaces_x.dump`)—. **Lo grave es la cadena, no el borrado**: la poda va ANTES de la subida, asi que sin ese archivo la subida se salta, el log escribe `RESPALDO REMOTO FALLIDO` **sin que haya fallado ninguna subida**, las migraciones corren igual y, si el release sale malo, el `pg_restore` de la vuelta atras apunta a un archivo que ya no existe —instancia **sin servicio, sin respaldo local y sin respaldo remoto**—. Ahora ordena por `mtime` (`find -printf '%T@'` + desempate por ruta) y **`update.sh:639-644` deja de afirmar algo falso**. ⚠️ **El hueco estaba en el arnes**: E40 **solo sembraba nombres con formato de fecha**, por eso 218 comprobaciones verdes no lo vieron. Los tres escenarios nuevos se vieron **EN ROJO (8 comprobaciones)** antes de tocar una linea, y E49 usa `touch -t` para que la antiguedad real y el nombre digan cosas distintas a proposito. **Las cinco defensas que ya estaban bien se reverificaron una a una** y siguen en pie: solo archivos regulares que casen el patron, `LEEME.txt`, subdirectorios que casen el patron, nombres que empiezan por guion y **rutas con espacios**. 🔑 **H2 — el resumen contaba lo que iba a borrar**: con los `rm` fallando quedaban los 6 dumps y la linea decia «3 respaldo(s) retirados, quedan los 3 mas recientes», lo contrario de lo ocurrido. Cuenta lo retirado, y si no pudo con todos **devuelve != 0** —lo cual, de paso, **hace alcanzable el `if !` de `update.sh` que la auditoria habia marcado como rama muerta**: la version anterior neutralizaba `set -e` con un `||` y jamas devolvia error—. 🔑 **H4 — el temporal con la llave de Spaces no se borraba si el script moria**: `rm -f "$conf"` solo corria en el camino feliz. Ahora hay **`trap` para `TERM`, `INT`, `HUP` y `EXIT`**, y **E51 lo mide matando al script de verdad** a media subida (el doble de `s3cmd` se queda 3 s abierto y el arnes le manda SIGTERM). Atenuante que sigue siendo cierto: `mktemp` lo crea 0600 y en el droplet corre como root. Arnes: de **48·218 con 17 mutantes** a **51 escenarios · 236 comprobaciones · 0 rojas** y **21 mutantes · 0 escapan** (57 min medidos). **Cinco** mutantes nuevos o rehechos, todos validados (una linea de diff, mismo numero de lineas, `bash -n` limpio): **podar por NOMBRE** (el defecto tal cual), el resumen que miente, **dos** de H4, y el de «podar del reves» reescrito porque apuntaba a una linea que ya no existe. ⚠️ **Y de ahi salio la mejor leccion del turno: el primer mutante de H4 ESCAPO.** Quitaba el `trap` de TERM y el arnes no lo veia, porque **bash ejecuta el `trap` de `EXIT` tambien cuando lo mata una senal** —medido con un guion de tres lineas: sin ningun trap el temporal sobrevive; con el de EXIT solo, se borra—. O sea que el borrado ya lo garantiza EXIT y lo unico que dan TERM/INT/HUP es **la linea de log y el codigo de salida**. Se partio en dos mutantes, uno por propiedad, y E51 gano una comprobacion (236, no 235). La conclusion vale para todo el arnes: **un mutante que escapa no siempre acusa a la prueba; a veces te esta diciendo que la linea que quitaste no era la que sostenia lo que creias**. Doble nuevo: **`rm`**, que delega en el de verdad y solo falla el borrado de un dump —unica forma de comprobar que el resumen cuenta lo que BORRO—. 🔴 **Lo que NO se toco, a proposito**: la restauracion de §7a (**D1**, ROJO abierto), la frase del contenedor aparcado de `update.sh:1150`/`:1160` —remedidas leyendo el 19/08 tras `6fb93ec`, que dejo el archivo en 1181 lineas— (eran `:872`/`:882` antes de este commit), `PULL_ESPERAS`, y el **`pg_restore` sin guarda `-s "$BK"` de `update.sh:1158` (era `:881`)** —aparece en la cadena de consecuencias de H1 pero es zona de D1: **reportado, no arreglado**—. El bucket sigue sin existir y `s3cmd ls s3://space-os-respaldos/demo/` sigue sin correrse. · ✅ **F3.7 · el respaldo sale del droplet (18/08).** Zona tomada y liberada en el mismo commit; solo `infra/scripts/`, nada de `apps/web`. Nace **`infra/scripts/respaldo.sh`** y el paso 3 de `update.sh` deja de hacer una cosa para hacer **tres**: dump, poda local y subida a Spaces. El `pg_dump` se sube a **`s3://space-os-respaldos/<instancia>/<AAAA-MM-DD-HHMM>.dump`** con `s3cmd put` o, si no hay s3cmd, `aws s3 cp --endpoint-url https://<region>.digitaloceanspaces.com`. **`gsutil` NO**: es de Google Cloud Storage y no habla con Spaces. 🔑 **La asimetría de la retención es el punto de la tarea**: **3 respaldos locales** podados por el script, **30 días en Spaces por REGLA DE CICLO DE VIDA DEL BUCKET**. En `respaldo.sh` **no hay un solo borrado remoto** y no es un olvido —*un `rm` mal escrito en un script que corre en todas las instancias es una forma elegante de perderlo todo a la vez*—; la poda remota sale como **tarjeta humana**, no como código. ✅ **Cierra D4 ENTERA**: su segunda mitad seguía abierta —`DIR_RESPALDOS` no se podaba **nunca**, el ensayo dejó diez dumps en siete minutos y en una instancia real son gigas por noche—. La poda local no es un `rm` con glob: `find -maxdepth 1 -type f -name 'spaces_*.dump'`, nunca subdirectorios, **nunca menos de 1**, y **después** de comprobar que el dump nuevo es bueno. **Las credenciales no viajan en `argv`** (`--access_key=` sería visible en `ps`): con s3cmd van en un archivo temporal con `chmod 600` pedido **antes** de escribirle el secreto dentro y borrado al terminar; con la CLI de AWS, por el entorno. Mismo criterio que sacó `PGPASSWORD` de `ps`. **Ninguna credencial entra al repositorio**: solo las variables documentadas. **Si la subida falla el update SIGUE** —el respaldo local basta para la vuelta atrás— pero el log escribe `RESPALDO REMOTO FALLIDO`. Que además salga en el reporte de flota es **F6.4: documentado y sin implementar**. ⚠️ **`respaldo.sh` se SOURCEA y si no está al lado el update se para ANTES del `pull`** (fail-closed, nada tocado). ⚠️ **Defecto encontrado al escribirlo y corregido antes de cerrar**: la poda llamada como comando suelto corría con el `set -e` de `update.sh` **activo dentro de la función**, así que un `rm` que fallara —directorio de solo lectura, bit inmutable— habría matado el update **entre el respaldo y las migraciones**, con un código a secas y sin una línea que lo explicara. Ahora va en un `if !` y su fallo es un AVISO. **TDD por encima del listón del plan**: la tarea dice *«prueba que falla primero: no aplica (infra)»*, pero eso se escribió antes de que el arnés existiera — los **11 escenarios nuevos se vieron EN ROJO (19 comprobaciones**, no 18 como dijo su ejecutor: lo remidió la auditoría**) antes de escribir una línea de `respaldo.sh`. Arnés: de **37·165 con 10 mutantes** a **48 escenarios · 218 comprobaciones · 0 rojas** y **17 mutantes · 0 escapan** (~45 min) —cifras de ESE commit, superadas por la correccion de mas arriba—, y desde hoy **los mutantes muerden también en `respaldo.sh`**: subir con `del` en vez de `put`, credenciales en argv, retención a 99, **podar del revés** (se borrarían los más nuevos), tragarse el fallo de la subida, que la subida fallida aborte el update y quitar la poda. Dobles nuevos: `s3cmd`, `aws`, `hostname` y `chmod` —este último porque en un sistema de archivos sin permisos POSIX `stat` devuelve 644 aunque el `chmod 600` se haya ejecutado, y el permiso se comprueba por lo que se **pide**—. 🔴 **El bucket NO existe todavía y el comando de verificación del plan (`s3cmd ls s3://space-os-respaldos/demo/`) NO se corrió**: crear el bucket, emitir **una llave por instancia limitada a su prefijo** y poner la **regla de 30 días** son tarjeta humana, con comando y respuesta esperada en `infra/scripts/README.md` §7. No se tocó la restauración de §7a, donde vive **D1**. · ✅ **F3.8 · el pull reintenta con backoff, la migracion no reintenta nunca (18/08).** Zona tomada y liberada en el mismo commit; solo `infra/scripts/`, nada de `apps/web`. El `docker pull` de `update.sh` va ahora con **3 reintentos y esperas de 1 s, 5 s y 30 s**, y si a la cuarta no llega aborta con codigo 1 **antes de tocar nada** —ni respaldo, ni contenedor, ni base—. Lo importante es el LIMITE: **una migracion fallida no se reintenta jamas**, y eso quedo PROBADO contando llamadas al runner (E36 con codigo 2 y E37 con codigo 3: exactamente **una**), no escrito en un comentario. Bandera nueva **`--simular-fallo-pull`** —la del comando de verificacion del plan—: falla el pull a proposito sin llamar a docker, asi que se ensaya la politica sin cortarle la red al droplet. Corrida en local: `salida: 1`, `grep -c reintento update.log` = **3**, 36.9 s de reloj y el directorio de estado VACIO. El arnes gano el doble de `sleep` (comprueba el backoff por lo que se PIDE, no por el reloj) y paso de **32·121** a **37 escenarios · 165 comprobaciones · 0 rojas**, con **10 mutantes · 0 escapan**; los tres nuevos: pull sin reintentos, backoff aplanado a 1 s y —el que corrompe bases— **reintentar la migracion fallida**. Los 21 rojos se vieron ANTES de tocar `update.sh`. **La cuarta fila de la tabla del plan (reporte al padre) es F6.4: queda DOCUMENTADA en el README y sin implementar.** No se toco la restauracion de §7a, donde vive D1. · ✅ **F3.4 · los cuatro defectos del ensayo local, corregidos (18/08).** El ensayo salio DEMOSTRADO en los nueve puntos y dejo cinco defectos; estos cuatro se arreglaron con su escenario EN ROJO antes del arreglo. **D2 · el que podia tirar un release sano:** el `\|\| echo 000` del health check concatenaba un SEGUNDO codigo, porque `-w '%{http_code}'` ya imprime uno pase lo que pase. Con un fallo de conexion solo se veia feo en el log (`intento 1/5 -> 000000`); pero con un `curl` que alcanza a leer el **200** y LUEGO sale != 0 —`--max-time` agotado a mitad del cuerpo, contenedor recien arrancado y lento— la variable valia `200000`, no casaba con `200`, **y esa es la linea que gobierna si se restaura la base**: un release SANO acababa tirado por un `pg_restore` que ademas pierde lo escrito desde el respaldo. Ahora la salida y el codigo de salida de `curl` se recogen POR SEPARADO y solo se cae a `000` si no imprimio nada. **D3 ·** los dos codigos 5 de la restauracion (`update.sh` §7a) decian «Una persona tiene que mirar esto» y callaban que en ese punto **no hay servicio** y que el contenedor viejo quedo aparcado y PARADO como `${CONTENEDOR}-anterior`. Ya dicen «La instancia queda SIN servicio» —como sus hermanas— y traen el **comando de rescate exacto**, `docker rename space-os-anterior space-os && docker start space-os`, **calculado** y no fijo: si el rename de 5b no llego a hacerse, el viejo conserva su nombre y el mensaje dice `docker start space-os` a secas. Medido en el ensayo: rescate en 8 s. **D4 (primera mitad) ·** el respaldo de 0 bytes ya no se queda junto a los buenos: se borra al abortar por `BACKUP VACIO`. **La poda de `DIR_RESPALDOS` NO se hizo aqui a proposito** —el script no borra nunca los anteriores y en una instancia real son gigas por noche—: es materia de **F3.7**. **D5 ·** el codigo 2 con la base intacta afirmaba «Tipicamente no pudo conectar o no pudo abrir la transaccion» y en el caso medido la causa fue una migracion que fallo contra un objeto ya existente; ahora **remite** al mensaje del runner, que va impreso justo encima y si es exacto. Arnes: **32 escenarios · 121 comprobaciones · 0 rojas** y **7 mutantes · 0 escapan** (~10 min; el septimo devuelve el `\|\| echo 000` y cae con 6 comprobaciones en rojo). Los 12 rojos se vieron ANTES de tocar `update.sh`. typecheck limpio y 821 unitarias en verde, sin cambio: este commit no toca `apps/web`. 🔴 **D1 NO se toco y sigue ABIERTO:** la vuelta atras no devuelve el esquema — `pg_restore --clean --if-exists` solo suelta los objetos QUE ESTAN EN EL DUMP, asi que los que creo el release fallido sobreviven, y con una migracion no idempotente la instancia se atasca en **codigo 2 en cada corrida del cron**. Toca migraciones, es ROJO, exige decision de diseno y espera a Jochelo. Mientras tanto, un codigo 4 significa «la instancia volvio», no «la base volvio tal cual estaba». · 🔴 **F3.4 SEGUNDO CICLO (17/08) — la primera version NO restauraba la base.** La auditoria de `acbbe0b` salio ROJA por dos cosas, las dos reproducidas contra la imagen real y bases desechables antes de tocar nada: (1) `update.sh` decidia si restaurar leyendo la PROSA del runner con un `sed` que exigia un punto pegado a «aplicadas», y `migrar.mjs:694-696` imprime `67 aplicadas, 1 de datos pendientes.` en cuanto hay una migracion `@tipo: datos` pendiente — y la hay, `20260731_calendario_meses_cortos.sql`, cuya primera linea ademas lleva CRLF. La cuenta caia a 0, el log decia «no corrio ninguna migracion: la base no se toca» y `pg_restore` recibia CERO llamadas: **el contenedor volvia y la base no**, en silencio; (2) el codigo 2 MENTIA en el log — con `se aplicaron 66 migraciones y no se pudieron registrar` (`migrar.mjs:687-692`, alcanzable HOY porque la imagen no lleva `20260812_schema_migrations.sql`) escribia «suele ser que no pudo conectar», justo sobre la unica pregunta que el 2 existe para responder. 🔑 **El arreglo no es un tercer patron: el script deja de leer prosa.** Toma una HUELLA de la base (columnas con sus DEFAULT, indices, restricciones, politicas RLS, funciones + contenido de `schema_migrations`) ANTES y DESPUES de migrar y compara. Medido contra Postgres real: distingue base virgen / 66 migraciones sin registro / 67 con registro, **funciona aunque `schema_migrations` no exista** (que es justo el caso del 2), y **no se mueve con un `insert`** de la version anterior sirviendo entre las dos lecturas. Si la huella no se puede leer ANTES, el update se para sin migrar (codigo 1); si no se puede releer DESPUES, **restaura por prudencia**. El numero de migraciones del log es la resta de filas de `schema_migrations` y es DECORADO. ⚠️ **El arnes ahora esta EN EL REPOSITORIO** (`infra/scripts/pruebas-update.sh`): la version anterior afirmaba «18 escenarios y 58 comprobaciones» que no existian en ningun sitio. Hoy `bash infra/scripts/pruebas-update.sh` imprime **28 escenarios · 101 comprobaciones · 0 rojas** y `--mutantes` imprime **6 mutantes · 0 escapan** (~4 min). Cada mutante se VALIDA antes de correrlo —una sola linea de diff, mismo numero de lineas, `bash -n` limpio— porque el ciclo anterior tuvo un falso verde por un `sed` que dejo el archivo vacio y «paso». Los dos que el arnes viejo NO cazaba: **quitar `export DATABASE_URL`** (en un servidor `docker run --env DATABASE_URL` no pasa nada y fallan TODAS las migraciones) y **`pg_restore` sin `--clean --if-exists --single-transaction`** (la vuelta atras moriria objeto por objeto). Tres menores mas: el contenedor nuevo se retira **por ID y no por nombre** —si el `rename` de 5b fallo, el nombre lo lleva el contenedor VIEJO y se borraba justo lo que renombrar pretendia conservar—; la contrasena sale de `argv` de `pg_dump`/`pg_restore` y viaja por `PGPASSWORD` (era visible en `ps`); y **la ventana de corte queda escrita**: conmutar es `stop`+`run`, ~10-20 s con un release bueno y **hasta ~3 min** con uno malo, asi que «el owner no se entera» hay que leerlo como «se queda en la version anterior y no pierde datos», no como «no hay corte». **Sigue SIN correrse en ningun servidor: el ensayo es F3.5.** · **F3.4 primer ciclo (17/08), ESCRITA Y NO CORRIDA EN NINGUN SERVIDOR:** nace `infra/scripts/update.sh` (+ `infra/scripts/README.md`). La instancia jala su canal, respalda, migra y **solo entonces** conmuta; si la salud falla, se devuelve sola. 🔴 **El paso 5 del plan no se puede cumplir literalmente y esto hay que saberlo antes de tocar nada**: manda correr `node scripts/migrar.mjs` **dentro de la imagen**, pero `Dockerfile:94-95` copia `db/schema.sql` y `db/migrations` y **NO copia `scripts/`** — medido contra la imagen real, `/app` trae `apps db node_modules package.json` y sin montaje el contenedor muere con `MODULE_NOT_FOUND`. Solución sin tocar F2.2 (auditada): **se MONTA** el runner de la instancia en `/app/scripts/migrar.mjs`, y funciona porque el runner resuelve rutas desde su propio archivo (`scripts/migrar.mjs:43-48`) → lee **las migraciones de la IMAGEN**. Medido con la imagen real y una base desechable (`spaces_f34_test`, ya destruida): contesta **`67 pendientes`**, las 67 de la imagen, con **68** en el repositorio — o sea que la prueba distingue de verdad imagen de repo. ⚠️ **El costo**: el runner queda versionado con el APROVISIONAMIENTO y no con la imagen; una instancia aprovisionada antes de F3.3 migraria **sin comprobacion de checksum** aunque jale imagenes nuevas. El arreglo duradero es **una linea `COPY scripts/migrar.mjs` en el `Dockerfile`** → **tarjeta para el orquestador, NO se toco**. El script ya lo prevee: sonda la imagen y si trae el runner no monta nada. 🔑 **Los cuatro codigos del runner se propagan uno a uno** (`migrar.mjs:21-32`), que es justo donde un `set -e` los aplanaria: **1** no empieza (nada tocado) · **2** la base PUDO CAMBIAR (no conmuta, **no restaura**: la version anterior esta sirviendo y un `pg_restore --clean` sobre base viva tumbaria una instancia que funciona) · **3** historia distinta (nada aplicado) · y propios: **4** vuelta atras BUENA, **5** vuelta atras fallida, **75** candado tomado. El mensaje del guard «base con datos y sin `schema_migrations`» —el estado del droplet de HOY— se **vuelca al log**, no se traga: trae el comando exacto que falta. 📌 **`schema_migrations` viaja DENTRO del dump**, asi que restaurar devuelve esquema y registro al mismo instante; si la restauracion no corre, el registro nombra migraciones que la imagen anterior no tiene y **eso no aborta nada a proposito** (el hueco que F3.3 dejo fuera existe para que esta vuelta atras sea posible). Se restaura **solo si la huella de la base dice que cambio** (segundo ciclo; antes se leia la prosa del runner y ESO era el rojo). **Un respaldo vacio DETIENE el update** (`BACKUP VACIO`), criterio de `deploy.yml:117-125`. ⚠️ Su verificacion ERA una promesa: afirmaba «18 escenarios y 58 comprobaciones» que no estaban en el repositorio (arreglado en el segundo ciclo, arriba). ⚠️ **Asume un contrato de aprovisionamiento que la Fase 5 tiene que cumplir**: `/etc/space-os/instancia.env` (0600), `/etc/space-os/app.env`, `/opt/space-os/migrar.mjs`, `flock`, `pg_dump`. Y **DATABASE_URL es la PRIVILEGIADA**, no la de `spaces_app`: si `instancia.env` y `app.env` apuntan a **bases distintas**, el script se para. Falta: el ensayo en un servidor es **F3.5** y el respaldo sale del droplet en **F3.7**. **F2.4 hecha (17/08), ESCRITA Y NO CORRIDA:** nace `.github/workflows/promover.yml`. Mueve `estable` **reetiquetando** la imagen que hoy lleva `beta`: un solo job, **sin `checkout`** —no tener el código delante es lo que impide reconstruir por descuido— y sin un solo `docker build`. 🔑 **Reetiquetar es `docker buildx imagetools create` sobre el DIGEST, no `pull` + `tag` + `push`**: lo segundo pasa por el demonio local, que guarda **una** plataforma y **vuelve a serializar** el manifiesto al empujar → digest distinto, o sea `estable` dejaría de ser el artefacto validado. Y el origen es el digest y no la etiqueta `beta` porque entre la comprobación y el reetiquetado puede entrar un release nuevo y moverla. **Tres puertas:** la versión existe **y es la de `beta` hoy** · DEMO contesta 200 en `/login/` y `/api/auth/metodos/` (la misma ruta de salud que usa F3.4, y por el mismo motivo) · **después de mover, se COMPRUEBA que el digest no cambió** — el criterio de aceptación es medible, así que se mide en el run. ⚠️ **El patrón de la versión es ESTRICTO** (`^v[0-9]+\.[0-9]+\.[0-9]+$`), **al revés que `release.yml:207`, y no se unifican**: `-rc1` es material de `beta`; en `estable` sería una precandidata corriendo en la flota entera. ⚠️ **Consecuencia de la puerta 1:** si ya salió una `beta` más nueva, la vieja **ya no se promueve por aquí** — devolver la flota es un *rollback*, y el resumen del run deja escrito su comando con el digest al que apuntaba `estable` antes (capturado **antes** de tocar nada; en la primera promoción no hay a dónde volver y lo dice, en vez de imprimir un comando impegable). ⚠️ **El smoke dice que DEMO responde, NO que DEMO corra esa versión**: eso solo lo dirá `/api/version` (F6.1, que además exige `X-Flota-Token`); el workflow ya manda la cabecera y compara **si** hay secreto, y mientras no exista la ruta escribe «NO COMPROBADO» en el resumen — un verde que se leyera como «DEMO corre esta versión» sería peor que nada. `environment: flota` es el gancho para exigir aprobación humana y **hoy no frena nada** (un entorno sin reglas se crea al vuelo). 🔴 **Debajo de este botón no hay red**: promover manda a **toda la flota** a jalar la imagen y las que ya jalaron no vuelven solas (rollback local = F3.4, que desde el 17/08 ESTA ESCRITO --`infra/scripts/update.sh`, commit acbbe0b-- pero NO corrido en ninguna maquina, y su primera auditoria salio ROJA: la vuelta atras no restauraba la base). Verificado por lectura: YAML parseado, `bash -n` en los **9** bloques `run` y **35 casos** de guard con dobles de `docker`/`curl` (sin red) — el ejercicio encontró y arregló el comando de vuelta atrás roto de la primera promoción. **F2.3 hecha (17/08), ESCRITA Y NO CORRIDA:** nace `.github/workflows/release.yml`. Un tag `v*.*.*` corre la suite **completa** y publica la imagen con **dos** etiquetas, la versión y `beta`. **El gate es el orden y no una comprobación**: el push es el último paso del último job y ese job cuelga de `needs: pruebas`, así que `beta` no se puede mover sin typecheck + unitarias + e2e en verde. ⚠️ **Su comando de verificación es de servidor** (`plan:790-795`: `git push` de un tag y `gh run`), así que **no se corrió nada**: sale como tarjeta humana y va **después de TH-P4**, que a su vez espera a **P3**. Tres cosas que el plan no sabía y sin las cuales el workflow sería rojo siempre: (1) **el job de pruebas construye antes de las e2e** — `servidor-e2e.ts:31` arranca con `npx next start`, que reutiliza el build y no construye, y un runner parte de un clon limpio sin `.next/BUILD_ID` (las 15 e2e morirían por timeout tras 636 s, con un rojo que no dice nada del código); (2) **la base del runner la monta el arnés, no el YAML** — el servicio solo crea `spaces_e2e` (lo exige el guard de `db-e2e.ts:43-60`) y el rol `spaces_app` lo crea `recrearEsquema()` con `db/dev-rol-app.sql` antes de nada, que es lo que salva el `raise exception` de `20260729_licencias_permisos.sql:96-97` — **13** migraciones exigen ese rol; montarlo por otro camino sería una segunda copia del procedimiento; (3) **dos conexiones**, `DATABASE_URL_TEST` con el superusuario y `DATABASE_URL_TEST_APP` con `spaces_app`, o el aislamiento pasaría por casualidad --lo cual es FALSO y lo corrigio la auditoria del 17/08: sin esa variable el arnes respalda con `spaces_app@localhost:5433` (`db-e2e.ts:79-81`), o sea el Docker local, que en un runner da ECONNREFUSED y rojo ruidoso, no un aislamiento silencioso. Las dos conexiones siguen siendo necesarias; el motivo era otro. 🔑 **Ni el registry ni el token están cableados**: destino en `vars.REGISTRY` y login elegido por `vars.REGISTRY_TIPO` (`docr`/`ghcr`), fail-closed si falta cualquiera de los dos — el job se para **antes** de construir y escribe en el error los comandos de TH-P4. **`estable` NO se toca aquí**: eso es F2.4. ⚠️ **Lo único que no puede verificarse desde local**: que las e2e pasen **sin `.env`** — en local `next start` carga `apps/web/.env` y en el runner no habrá ninguno. Medido lo que se podía: ningún archivo e2e lee `DO_SPACES`/`RESEND`/`SPACE_EYE`/`CFDI`/`ADMOBILIZE`, y las `NEXT_PUBLIC_*` tienen valor por omisión en las seis rutas que las leen. **F2.2 hecha (14/08):** nacen `Dockerfile` y `.dockerignore` en la raiz. Imagen de **240 MB** sobre `node:20-alpine`, tres etapas (`deps` con `npm ci` → `build` con turbo → `runtime`), y **el esquema y las 67 migraciones viajan dentro**, en `/app/db` (invariante 1: en el servidor de una instancia no hay repo clonado). ⚠️ **`**/.env*` en el `.dockerignore` es lo unico que impide hornear credenciales**: el standalone se lleva el `.env` dentro (F2.1 lo midio: mismo md5, con `GOOGLE_CLIENT_SECRET`). Comprobado DENTRO de la imagen, no solo por el ignore: `find / -name '.env*'` devuelve vacio. Los patrones `*.xlsx`/`*.pdf` van **sin `**`** a proposito — con `**` se perderia `apps/web/public/plantilla-sitios-set.xlsx`. El `docker build` real y el smoke formal son de F2.5. **F2.1 (13/08):** el build sale además en `output: 'standalone'`. **Las dos formas de arrancar conviven y las dos se probaron**: `npm start` (`next start -p 3000`, lo que usa `ecosystem.config.js` en el droplet) da 200 en `/spaces-dooh/login/`, y `node .next/standalone/apps/web/server.js` también. ⚠️ El standalone **no lleva `.next/static` ni `public/`** — el CSS del login da 404 si se arranca tal cual. No es un defecto: copiarlos es paso del `Dockerfile` (F2.2) y se verifica en F2.5. `next.config.mjs` creció 10 líneas: **las citas `next.config.mjs:N` de cinco notas se recalcularon** (basePath 8-9→19-20, HSTS 40→51, alias webpack 47-56→58-67, images 11-22→22-33). **T-01 (13/08):** los inserts de ejemplo de `db/README.md` ya ponen `tenant_id` resuelto por slug — `usuarios` y `clientes` están las dos en el bucle de RLS de `db/schema.sql:600-624`. Bóveda creada el 07/08, **validada contra el código el 10/08** y actualizada con la tarde del 10/08 ([[2026-08-10]]) |

| Z10 · UI base 🟡 | REVISION | agente-space-eyes | solo el grupo `ojos` en `components/demo/shell/nav.ts` | `feat/space-eyes-con-mejoras` | 01/10 | **01/10 · Space Eyes con las mejoras de octubre (EN CURSO):** una entrada de menu "Space Eyes" (grupo propio entre Inventario y Comercial). — ANTES: ✅ **LIBERADA el 2026-09-18: el PR #91 aterrizo en `main`** (`ac4f71c`). 68 commits, 111 archivos, 4 migraciones, 8 endpoints. Verificado en el arbol fusionado ANTES del PR —typecheck limpio, 130 archivos / 1631 unitarias, 38 / 409 e2e, `aislamiento.e2e.test.ts` sin tocarse— y despues por `ci.yml` en maquina limpia, que es la comprobacion que ninguno de nosotros podia dar. **El historico de esta zona queda debajo.** ✅ **OLA 3 CERRADA Y FUSIONADA el 2026-09-18.** Los tres defectos venían de MIRAR la app y ninguno lo vio el typecheck ni las pruebas. ▸ El **501 se midió antes de borrarlo** (cero coincidencias en el codigo; `MOTORES` es un `Record` exhaustivo, asi que una dimension sin motor no compila). ▸ Las columnas salen de la dimension, y apareció un **cuarto defecto que no venia en el encargo**: el aviso «N pantallas no tienen contrato» se pintaba tambien en `trimestre`, donde las filas no son pantallas. ▸ **El periodo por omision lo decidio JOCHELO el 18/09: trimestre EN CURSO.** Se implemento el cerrado primero y se revirtio por su decision; `rangoDelTrimestreCerradoDe` se conserva con sus pruebas y la constante lleva escrito «no arregles esta linea», porque el siguiente lector lo tomaria por el defecto. En su lugar, aviso en ambar de periodo incompleto que **solo sale cuando el rango toca el trimestre vivo**. **Medido en el arbol fusionado:** typecheck limpio · 122 archivos / **1488 pruebas** · build verde · e2e **36 archivos / 390 pruebas + 1 saltada** — la puerta que tenia el veredicto del supervisor en ROJO. `/reportes` en **112 kB** de primera carga contra 533 de `/inicio`: el limite aguanto. ⚠️ **Abierto:** el KPI de Margen en rojo esta ARRIBA del aviso, asi que la cifra entra por el ojo antes que la explicacion. Decision de diseño, sin tomar. ⚠️ **OLA 3 (18/09) · `reportes-columnas`, y los tres hallazgos salieron de MIRAR la app, no de las pruebas.** Con la extension de Chrome conectada y el build fusionado delante: (1) el selector dice «(en preparacion)» en trimestre/operacion/m2, que YA calculan desde la ola 2 — la pantalla se escribio cuando devolvian 501 y nadie quito la etiqueta; (2) la tabla pinta solo las columnas de `sitio`, asi que «por operacion» NO ensena visitas ni horas —lo que la hace por operacion— y en trimestral el encabezado sigue diciendo PANTALLA; (3) abre en el trimestre EN CURSO, que en la semilla esta vacio, asi que lo primero que se ve es el negocio perdiendo 184 500. **Ninguno lo vio el typecheck, ni las 1430 unitarias, ni las 390 e2e.** Un agente solo, porque los tres viven en los mismos archivos. ✅ **OLA 2 FUSIONADA el 2026-09-18 en `integra/entidades-y-reportes`, y con CERO conflictos** — contra los cuatro del 17/09. Lo que lo consiguio fue el reparto POR ARCHIVOS y que ningun agente tocara los cinco compartidos: los consolido el orquestador en un solo pase. **Medido sobre el arbol fusionado, no sobre las ramas:** typecheck limpio · `npm test` **1430 en 121 archivos** (1250 + 44 + 62 + 58 + 16, cuadra exacto) · `npm run build` verde · e2e **36 archivos / 390 pruebas + 1 saltada** con `aislamiento.e2e.test.ts` verde y sin tocarse. ⚠️ **La fusion destapo un defecto real**: `scripts/semilla-demo.test.ts` dejaba de PARSEAR porque el .mjs lleva shebang y Vitest no lo limpia cuando la linea acaba en CRLF — git guarda LF y convierte al hacer checkout, asi que la prueba pasaba en el arbol donde se escribio y moria en otro, con el mismo commit. Congelado en `.gitattributes` con `text eol=lf`. ⚠️ **NADIE HA VISTO NINGUNA PANTALLA RENDERIZADA**: `/reportes` y `/bienvenida` estan verificadas por pruebas y build, no por ojos. Falta esa pasada. ⚠️ **OLA 2 (18/09) · REPARTO POR ARCHIVOS, no por zona** — es la leccion de la fusion del 17/09, cuando dos ramas reclamaron Z7 a la vez. Tres agentes en paralelo desde `integra/entidades-y-reportes`, cada uno con SUS archivos y prohibido tocar los cinco compartidos (`docs/Registro_Cambios.md`, `vault/07-Agentes/tablero.md`, `vault/02-Backend/_indice.md`, `vault/04-Datos/esquema.md`, `vault/04-Datos/migraciones.md`): esos los consolida el orquestador al integrar. Cada agente SI escribe su propia nota nueva de boveda, en el mismo commit que su codigo. ▸ **Z10 la toma `pantalla-reportes`**: UNA pantalla con selector de dimension, no cinco pantallas. Consume `/api/reportes/rentabilidad`, **nunca el store**. Solo unitarias: las e2e las tiene `reportes-dimensiones`. `Button` se bloquea solo mientras su `onClick` esté en vuelo (10/08, A5). No cambia su API y ningún formulario se tocó. La guarda vive en `lib/clic-unico.ts` y tiene sus propias pruebas. **11/08: el menú va por fases del proceso** (`nav.ts`, campo `grupo` + `GRUPOS`); si añades un módulo, ponle grupo o `nav.test.ts` se pone roja |
| Z11 · Utilidades 🟢 | REVISION | agente-space-eyes | solo `lib/atajos-404.ts` | `feat/space-eyes-con-mejoras` | 01/10 | **01/10 · Space Eyes con las mejoras de octubre (EN CURSO):** un atajo por fase para el grupo nuevo, como exige `atajos-404.test.ts`. — ANTES: ✅ **LIBERADA el 2026-09-22: respaldo diario de las instancias.** `infra/scripts/respaldo-diario.sh` + `conexion-pg.sh` + su arnes (16 esc · 61 comp · 0 fallos en **15 s**, con 6 mutantes que mueren). Cierra el trabajo de codigo de `docs/evidencias/11-g500-sin-respaldo-programado.md`; **el agujero no se cierra hasta que una persona corra la tarjeta 12**. `update.sh` NO se toco (verificado en el diff). Dos hallazgos de la revision: el dump nacia **0644 —la base entera legible por cualquier usuario del droplet—** y se cerro para los archivos de este guion (`update.sh` sigue igual), y mi justificacion para no tomar candado era falsa y se corrigio. Deuda declarada con guard: `conexion-pg.sh` duplica seis funciones de `update.sh` y el escenario R7 se pone rojo si divergen. — **Tarea 1 CERRADA (21/09):** decidirActualizacion() pura en scripts/actualizaciones.mjs, ADR 0037. 10/10 casos propios en verde y 1727 unitarias completas sin regresiones. Zona liberada en el mismo commit.  **T-03 hecha (14/08), ROJA por tema:** el candado de F0.3 se extiende a `.env.production.example` — la plantilla que se copia para montar una instancia real, y que quedaba fuera. Su línea 9 declaraba `COOKIE_DOMAIN=.{TENANT_SLUG}.spaces.com`, cookie **comodín de segundo nivel** del modelo de subdominios muerto el 12/08, contra el invariante 4 (`Plan_Instancias_Soberanas_v3.md:219`). **Inocua hoy** (`apps/web` no lee la variable; `cookieSesion()` `auth.ts:191-201` y `cookieCsrf()` `:216-226` no fijan `domain`, medido hoy) y **latente**: `_archive/api/src/core/auth/auth.routes.ts:17` sí la consume, así que el día que el `domain` se vuelva configurable, las instancias nacidas de esa plantilla comparten sesión por `*.spaces.com`. Fuera la línea, con el porqué escrito. `entorno.test.ts` pasa de 4 a **6 casos**: los dos nuevos leen la plantilla **dentro del `it`** (los de F0.3 la leen al cargar el módulo, y así un archivo ausente tumbaría también los casos de F2.6). El de la cookie nació rojo; el de `AUTOREGISTRO=0` nació verde y **se comprobó que muerde** poniéndolo en `=1`. **F0.3 hecha (14/08):** `entorno.test.ts` crece de 2 a **4 casos** y los dos nuevos leen `.env.example` **desde el disco**: exigen `AUTOREGISTRO=0` y que no haya `COOKIE_DOMAIN=` con valor. La mitad que faltaba de F0.3 era justo esa — el valor `=0` ya estaba (`0dbccb8`) pero **ninguna prueba lo miraba**, así que devolverlo a `=1` dejaba la suite verde y el CI mudo. Comprobado que la prueba muerde: con la plantilla en `=1` los dos casos se ponen rojos. La ruta se resuelve por `__dirname` (`lib` → `apps/web` → `apps` → raíz), no por el directorio de trabajo. Y **`COOKIE_DOMAIN=localhost` salió de la plantilla**: no lo leía ni una línea de `apps/` y contradecía el invariante 4 (cookies host-only, `auth.ts:191-201` y `:216-226`, citas verificadas hoy). **F2.6 hecha (14/08):** nace `lib/entorno.ts` con `autoregistroActivo()`, las banderas del despliegue que se deciden AL ARRANCAR. Que su prueba pueda existir es el punto: con el prefijo `NEXT_PUBLIC_` era IMPOSIBLE escribirla, porque Next inlinea el valor en el build y cambiar `process.env` entre dos llamadas no cambiaba nada. **F1.4 hecha (13/08):** nace `lib/host.ts` con `etiquetaDeHost()`, la **única** función que mira el `Host`. Una IP desnuda (`209.97.146.136`) ya no se confunde con el subdominio `209`. No resuelve marcas ni organizaciones: solo decide si el rewrite a `/portal` se dispara. Zona de entrada para agentes nuevos |
| Z12 · Docs 🟢 | REVISION | agente-space-eyes | `docs/Registro_Cambios.md`, `vault/` (nota de Space Eyes) | `feat/space-eyes-con-mejoras` | 01/10 | **01/10 · Space Eyes con las mejoras de octubre (EN CURSO):** bitacora en lenguaje llano y la nota de la boveda. — ANTES: ✅ **LIBERADA el 2026-09-22 junto con Z11**: nota `vault/06-Operacion/respaldo-diario.md`, tarjeta `docs/evidencias/12-instalar-respaldo-diario.txt` (dos bloques, g500 y DEMO) y cierre parcial de la 11. Se anadieron al MOC la nota nueva y `restaurar-un-respaldo-en-local`, que **no estaba enlazada desde ningun sitio**. — ✅ **LIBERADA el 2026-09-22, ronda 2:** cerrada D8 en `docs/Supervision/ABIERTOS.md` (migración de acentos, aplicada y medida en `spaces_ver2` y en DEMO) y actualizado `docs/Guion_Summit_20261014.md` con la decisión de "dónde se presenta" — con un aviso destacado que distingue lo que sigue valiendo del guion (el recorrido) de lo que quedó medido contra un servidor local y hay que rehacer (arranque, cronómetro, guion de reinicio, enlaces). Solo `docs/`, sin tocar `infra/` ni ningún `.sh` mientras corría `pruebas-update.sh` en paralelo. — ✅ **LIBERADA el 2026-09-22, ronda 1** (rama `fix/marcar-instalado-tras-migracion`): el defecto de la primera adopción del ADR 0037 queda **cerrado en código**, no solo corregido a mano en DEMO. La nota de la bóveda, la de entorno-y-despliegue y el expediente `adr0037-demo-20260922.md` lo dicen con la causa (el flag se mide en 2b, **antes** de las migraciones, y la tabla la crea una migración que viaja en la imagen) y con lo que NO cambió: el corte de «sin cambios», el orden respecto a la salud y los siete códigos de salida. — ✅ **Ola final del ADR 0037 CERRADA (22/09), zona liberada en el mismo commit** (`dc403dc`), y **esta vez el reclamo SÍ fue a un commit propio y anterior** (`1761488`) — justo lo que denuncia el aviso de abajo. Lo gordo: **el despliegue va por DOS vehículos y la tarjeta solo seguía uno.** `update.sh` vive en el ANFITRIÓN y **nada lo actualiza solo**; el de `main` rechaza `--comprobar` con `exit 1`, así que el Paso 3 seguido tal cual daba **96 `exit 1` al día para siempre** y el ADR sin efecto. Paso 0 nuevo, fila nueva en la tabla del Paso 2, aviso en el Paso 3, y **reencuadrado el Paso 1 y el ADR**: el congelamiento empieza con el `update.sh` nuevo, no con la migración. Además: **«96 correos al día» describe un canal que no existe** (cron manda correo por la SALIDA y las dos líneas redirigen a `cron.log`; el aviso llega por `reportar_a_flota` al panel de flota) — corregido en seis sitios **sin tocar una línea de cron**, y anotado que el dueño aceptó el coste llamándolo correos. —  ⚠️ **El reclamo de esta zona (22/09) NUNCA llego a un commit — hallado en revision, ronda 1.** La tarea 7 edito el archivo EN DISCO (reclamar → trabajar → liberar) antes del primer `git add`, asi que el historial de git nunca tuvo la fila en `TOMADA`: la ventana que la regla 1 de `AGENTES.md` existe para que OTRO agente vea por git antes de escribir nunca existio para nadie. No hubo colision -era el unico agente en la zona- pero es un atajo y sienta mal precedente: la proxima vez, el commit que reclama va ANTES de tocar los archivos de la tarea, no despues junto con el resto. Se deja constancia aqui a proposito, sin reescribir el historial. · ✅ **Tarea 7 CERRADA y LIBERADA (22/09): bitacora, nota de boveda (`actualizaciones-instancia.md`, enlazada desde el MOC) y la tarjeta humana del despliegue** (`docs/evidencias/tarjeta-actualizaciones-elegidas.md`, los 7 bloqueantes en orden). Sin codigo de aplicacion — de ahi que Z12 y no otra. · 📋 **EXPEDIENTE CONJUNTO F3+F4 ABIERTO (24/08, tarde), y la hoja REORDENADA EN DOS ETAPAS.** Etapa 1 levanta DEMO entera y la verifica POR DENTRO (`127.0.0.1:3001`) con el DNS sin tocar; etapa 2 hace el dominio y repite la verificacion por fuera. 🔴 **El orden anterior tenia una ventana de 502**: reapuntaba `demo.space-os.io` al PADRE ANTES de arrancar el proceso del 3001, asi que nginx proxeaba a un puerto sin nadie escuchando, en un nombre publico con visitantes. Efecto secundario y mejora: cada criterio de F4.4 queda comprobado DOS veces, y si difieren el culpable es nginx o el DNS y no la aplicacion. Nacen `docs/evidencias/captura-f3-f4.md` —30 bloques de captura en UNA sola linea cada uno, con cinco 🚦GATE, y un **C0** que comprueba que la zona la sirve Cloudflare: de eso depende que el DNS-01 sea posible y no estaba escrito en ningun sitio— y `docs/evidencias/fase-3-y-4.md`, el expediente con toda la evidencia local medida y 28 huecos ⧗ marcados. **Van juntas porque no se pueden contar por separado**: F3.5 depende de F4.5 (P5) y las dos mueren en el mismo bloqueo, TH-P4. ▸ Medido al levantarlo: **el criterio de F3.6 NO se cumple** —`rg appleboy/ssh-action |pm2 reload .github/` da TRES resultados en `deploy.yml` donde exige cero—, y eso es correcto: retirarlo antes de F3.5 es riesgo alto por el propio plan. ▸ Y `release.yml` y `promover.yml` **ya existen**, contra lo que afirmaba `fase-2.md` el 14/08. **Sin codigo tocado.** · 📄 **SINCRONIZACION DOCUMENTAL DEL 24/08 (tarde), zona tomada y liberada en el mismo commit.** Tres desfases medidos al retomar: ▸ **`ejecucion-plan-v3.md` se quedo en el 21/08** — no estaba entre las 10 notas que se pusieron al dia esa manana, y su fila **F4.3** seguia diciendo «espera el nombre del dominio» y «subdominio propio del dominio nuevo», que contradice al **ADR 0015**: el dominio es `space-os.io`, no es nuevo, y `demo.space-os.io` **se recupera**. ▸ El hallazgo **`PG_URL_SEGURA`** seguia enseñandose como vivo en `update.sh:558-579` y **esa cita ya no resuelve**: lo sustituyo `32042e5` (19/08) por cuatro banderas sueltas. Anotado como *corregido en codigo, pendiente de auditoria* — **no se le pone color desde aqui**. ▸ 🔴 Y el que muerde: el runbook mandaba `git pull` en el PADRE esperando **72** migraciones, sin comprobar la rama. `main` tiene **66** y va **182 commits** por detras, asi que en `main` el `pull` sale verde, el contador da 66 y **DEMO nace sin la migracion 72** —el arreglo de H1— sin un solo error. El runbook §3.2 comprueba ahora la **rama**, no el contador. **Sin codigo tocado.** · 🔴 **AUDITORIA DE F3.9 + M3 CERRADA (20/08): ROJO por un hallazgo** — [[auditoria-f3-9-y-m3]]. Zona tomada y liberada sin tocar `infra/` ni codigo: la auditoria **no corrige**. `update.sh:891` publica la contrasena en el log que sube al bucket cuando el `=` de la consulta va percent-encoded (`?password%3Dsecreto`); medido, con contrafactual y con la subida ocurriendo. Cae por **M2**; atenuante: esa URL nunca conecto. **El color final lo decide Jochelo.** Lo VERDE: 33 URLs adversarias contra el parseador real, ninguna en `argv`; arnes entero 95 · 621 · 0 rojas; 13 mutantes dirigidos, 0 escapan. **Pendiente de sesion de remediacion:** el recorte de `:891` y **cinco derivas documentales** (619 vs 621 en el README, «88 escenarios» donde son 95, la cita de P7 mal en cuatro sitios, tres citas mas derivadas, y **no existe TH-F3.9**). ‹anterior› ✅ **CUATRO HALLAZGOS DE AUDITORIA CERRADOS (20/08): lo que el actualizador contaba de si mismo.** Zona tomada AL EMPEZAR y liberada en el mismo commit; solo `infra/scripts/` y la boveda. 🚨 **① La barrida de mutantes estaba ROTA, no "sin correr":** los dos mutantes de `PULL_ESPERAS` de F3.8 mutaban `${PULL_ESPERAS:-1 5 30}` **con los dos puntos**, forma que H-1 quito ese mismo dia; el validador del arnes los daba por `INVALIDO … toco 0 lineas, no una` y **`--mutantes` salia con 1 al llegar ahi**, o sea que la barrida completa era IMPOSIBLE desde el commit anterior. Reescritos contra la linea de hoy **conservando lo que cada uno sabotea** (valor por omision vacio / backoff aplanado a 1 s) y los dos **CAZADOS contra el arnes ENTERO** (20 y 5 comprobaciones en rojo). 🔢 **Y el recuento, medido y no recordado: 52 mutantes** — 43 sobre `update.sh` (`grep -c "^  probar_mutante "`) y 9 sobre `respaldo.sh`. El README decia 44, que era la cifra de antes de D1. **Los 52 pasados por las tres comprobaciones de validez: 52 validos, 0 invalidos**, o sea que ningun otro ha derivado. La barrida entera sigue SIN correrse (>5 h en esta maquina). 📋 **② La tabla de codigos de la CABECERA de `update.sh` no listaba el 6 ni el 7** dos dias despues de D1 — y ese archivo, no el README, es el que se instala en el droplet y el que se abre a las 4 de la manana; el que faltaba incluia **7 · LA BASE QUEDO VACIA**. Anadidos. **Ojo al tocar la cabecera: el `--help` imprime un rango FIJO** (`sed -n 2,131p`) y hubo que remedirlo — E73 lo caza, y lo cazo. De paso, el AVISO 5 decia «seis de los siete codigos» cuando ya eran **nueve**. 📄 **③ El ejemplo de registro publicable del README estaba caducado por D1** (`7a · base restaurada (esquema Y registro de migraciones)`, cadena que `79447d7` borro del codigo, y un `VUELTA ATRAS COMPLETA` sin su coletilla). **Regenerado de una corrida REAL** (escenario E13), no a mano. ⚖️ **④ Dos afirmaciones acotadas, las dos de la clase H1:** `pg_restore --list` valida el **indice**, no los bloques de datos —un dump truncado al 99,5% pasa el guard, el `drop` corre y la base queda vacia (codigo 7)—; y «La base NO se vacio» se afirmaba tambien cuando el que murio fue `psql` **despues** de que el servidor confirmara. Ahora el mensaje dice lo que sabe y trae los dos comandos segun lo que se encuentre; **E95 exige ahora lo CONTRARIO de lo que exigia**: que la frase incondicional NO este. 🟡 **DOS HALLAZGOS DECLARADOS Y NO ARREGLADOS:** (1) `5b · parando … y guardandolo como space-os-anterior` se registra **antes** del `rename`, asi que en la rama fallida el log conserva esa frase — mitigado por el `AVISO` posterior, pero es un **sexto sitio** del mismo patron: el log cuenta el plan, no el resultado; (2) `pruebas-vuelta-atras-real.sh` destruye su base pero **no los roles** que creo (`d1r_mig_test`, `d1r_app_test` quedan en el cluster). 🧪 Verificado: `95 escenarios · 621 comprobaciones · 0 rojas` (venia de 619), typecheck limpio, 821 unitarias.  ✅ **D1 CERRADO (20/08): la vuelta atras devuelve la base como estaba.** Zona tomada AL EMPEZAR y liberada en el mismo commit; solo `infra/scripts/` y la boveda. **Aprobado por Jochelo el 18/08** el arreglo de fondo (restaurar sobre limpio, no solo avisar). 🔑 **El defecto:** `pg_restore --clean --if-exists` solo suelta los objetos que estan DENTRO del dump, asi que lo que creo la migracion del release fallido SOBREVIVIA — medido contra PG 16.14: la tabla seguia ahi y `schema_migrations` volvia a sus filas de antes SIN ella. Con una migracion no idempotente el release **no se podia volver a aplicar nunca** («relation … already exists», salida 2, cada noche). 📏 **PRIMERO SE MIDIO que el dump BASTA**, que era la condicion de parada: el rol de la app vive en el SERVIDOR y el `drop` no lo toca; vuelven RLS, politicas, `force`, `pgcrypto`, GRANTs y `alter default privileges`; la app sigue viendo solo sus filas y **no puede** apagar la RLS; la huella vuelve identica. ⚠️ **Lo unico que el dump NO trae es `CREATE SCHEMA public`** —`pg_dump` solo emite sus GRANT—, asi que el esquema se recrea a mano con `authorization` al dueno leido antes (si no, el dueno cambia en silencio). 🧨 **Es un `drop` en un guion que corre en TODAS las instancias**, y por eso lleva cuatro cerrojos: no se dispara fuera de la vuelta atras (`VUELTA_ATRAS_EN_CURSO`), exige respaldo **que exista, no vacio y LEGIBLE** (`pg_restore --list`; esto cierra de paso el viejo `pg_restore` sin guarda `-s "$BK"`), todo lo que falla ANTES del `drop` deja la base intacta con su comando de rescate, y **el peor caso tiene codigo propio: 7 · LA BASE QUEDO VACIA**, con los dos comandos en orden. 🔢 **Dos codigos nuevos: `6`** (sirve, pero la base no volvio — o no consta) **y `7`**. Eran 7 codigos, ahora 9. 🧪 Arnes: **95 escenarios · 619 comprobaciones · 0 rojas** (rojo primero: **37** sobre 88 escenarios). Nuevos **E89-E95** y ampliados **E14/E17/E18/E86**. Predicado nuevo `antes_que`: el ORDEN es la mitad del contrato. **52 mutantes** (44 + 8); los **ocho** del cambio, **CAZADOS y contra el arnes ENTERO**, no contra copia reducida. **Barrida completa NO corrida.** 🧫 **Y un arnes NUEVO contra Postgres de verdad**, `pruebas-vuelta-atras-real.sh` (**27 comprobaciones · 0 rojas**): reproduce el defecto, la consecuencia, el arreglo y el aislamiento del rol restringido; **extrae de `update.sh`** el SQL de limpieza y la huella para que no puedan derivar; y se niega si la base no acaba en `_test`/`_e2e`. Tres mutantes se cazaron **ahi**, porque `psql` en el otro arnes es un doble y no tiene catalogo. 🔴 **DOS HALLAZGOS MEDIDOS Y NO ARREGLADOS, los dos para la Fase 5:** (1) si el rol privilegiado **no salta la RLS**, `pg_dump` NO puede volcar `config_negocio` (`force row level security`) — salida 1 con un archivo de 110 092 bytes, o sea **no vacio**: lo caza el guard por codigo de salida, no el de tamano, y esa instancia **no se actualiza nunca**; (2) si `pgcrypto` la instalo OTRO rol, la vuelta atras de HOY no restauraba **nada** («must be owner of extension», revertido entero) — **el arreglo de D1 quita esa via de fallo de paso**, porque `pgcrypto` es *trusted* desde PG13. ⚠️ **`psql` pasa a hacer falta en la vuelta atras** (solo ahi). Si una instancia no lo tiene, el update no restaura y sale 5 **sin tocar la base**. El aprovisionamiento instala `postgresql-client`, que ya trae los tres. 📏 **Y el `drop` solo alcanza a `public`**: lo que quede fuera lo denuncia la huella (codigo 6), no lo repara. ✅ **Los cinco sitios donde `update.sh` le decia al operador algo que no era verdad (20/08).** Zona tomada AL EMPEZAR y liberada en el mismo commit; solo `infra/scripts/` y la boveda. 🔑 **El defecto de fondo es uno: el script CALCULA bien y CUENTA mal.** Los dos `salir` de «VUELTA ATRAS A MEDIAS» afirmaban sin condicion que el contenedor viejo estaba «aparcado como `-anterior`», y el **comando** que iba dos lineas despues ya se calculaba bien (`comando_rescate`): el mismo mensaje se contradecia a si mismo. Si el `rename` de 5b fallo, el viejo **conserva su nombre** y `-anterior` **no existe** —lo borro el `docker rm -f` del propio 5b—, o sea que a las cuatro de la manana mandaba a mirar un contenedor que no esta. Ahora la frase sale de **`estado_del_viejo()`**, hermana de `comando_rescate()`; **si tocas una, toca la otra**. ⚠️ **`PULL_ESPERAS` cambio de semantica**: era `${PULL_ESPERAS:-1 5 30}` y los dos puntos sustituyen **tambien el valor vacio**, asi que `PULL_ESPERAS=""` daba **3 reintentos** (medido) mientras el codigo y el README juraban que era ninguno; solo un ESPACIO los apagaba. Hoy es `${PULL_ESPERAS-…}`: **ausente = tres, vacio = ninguno**. Si alguien vuelve a poner los dos puntos, E88 lo caza. 📏 **Dos afirmaciones de comentario corregidas, no arregladas**: «esos tres lo DICEN» eran **dos** —con `flock` ausente el log trae solo `ERROR update: falta flock…` porque sale ANTES del candado y `subir_log_remoto` se rinde en su primer guard, y ni siquiera existe el publicable (medido)—; y «pasan seis de los siete codigos» excepcionaba solo el 75, cuando `exit` pelados hay **tres** (el 75, `--help` con 0 y un argumento invalido con 1, los dos ultimos anteriores al candado). ⚠️ **Y una defensa que el arnes NO puede ver, como el `env VAR=…` de `correr_pg`**: el caso de `flock` ausente exigiria que `flock` no estuviera en el PATH del sistema, y el arnes monta dobles, no los quita. Esta **medido a mano** y escrito, no fijado por una prueba. 🧪 Arnes: **88 escenarios · 557 comprobaciones · 0 rojas** (rojo primero: **7** sobre 88). Nuevos **E86/E87** —los primeros que ejercitan la rama `else` de `comando_rescate`, que hasta hoy **no cubria nadie** (H2)— y **E88**; ampliados **E18/E32** con la rama contraria y **E47** con el aviso de que no hay con que subir. **44 mutantes** (35 + 9), 4 corridos aislados y cazados, **contra una copia REDUCIDA de 9 escenarios** —no contra los 88, como hicieron los ciclos anteriores—; barrida completa NO corrida. 🚫 **D1 y la restauracion de §7a NO se tocaron**: este ciclo cambio TEXTO, no comportamiento. ✅ **M3 · la conexión dejó de viajar como URL (19/08).** Zona tomada al empezar y liberada en el mismo commit; solo `infra/scripts/` y la bóveda. 🔑 **Van TRES ciclos y tres codificaciones del mismo parámetro** —`?password=`, `?PASSWORD=`, y ahora `?%70assword=` / `?passwor%64=` / `?%70%61%73%73%77%6f%72%64=`, que **libpq decodifica y usa** (medido conectando de verdad, con `scram-sha-256` **forzado** y control negativo: ojo, con el `pg_hba` por omisión de la imagen el `127.0.0.1` va por `trust` y **todo** conecta, que es como se mide esto mal)—. El fondo no era que faltara un caso: **una lista negra sobre un espacio de nombres que se decodifica no se puede demostrar completa**. Así que `pg_dump`/`pg_restore` dejan de recibir `--dbname=<url>` y reciben **`-h -p -U -d`**, con todo lo demás por variables `PG*`. **El invariante que hay que auditar en cualquier cambio de `correr_pg`: en `argv` no aparece nada que venga del `userinfo` ni de la consulta, bajo ninguna codificación.** La línea que lo hace todo es una: el **nombre** del parámetro se percent-decodifica ANTES de mirarse. Lista **blanca** de 8 parámetros, **medidos uno a uno** contra `libpq.so.5.16` —los tres de SSL exigieron levantar TLS de verdad en el Postgres efímero, porque sin eso cualquier valor da el mismo «server does not support SSL»—; lo que no está **para el update con salida 1** nombrando el parámetro, y con eso `?PASSWORD=` deja de ser un «límite aceptado». `sslpassword` se sigue descartando: `PGSSLPASSWORD` **no existe** (0 apariciones en el binario, mientras `sslcert`/`PGSSLCERT` están pegadas en los bytes 212560/212568). ⚠️ **`env VAR=… cmd` deja el secreto en el argv de `env`, y el arnés NO lo puede ver** —los dobles reciben su propio argv—: esa defensa vive solo en el comentario de `correr_pg`, no la borres. 🧪 Arnés: **85 escenarios · 532 comprobaciones · 0 rojas** (rojo primero: **45** sobre 83 escenarios). Nuevo: `argv_sin_marca`, una comprobación **global** en los 85 escenarios —toda credencial lleva una cadena marcadora y ninguna puede aparecer en `argv`—, que es el contrapunto de probar codificación por codificación. **40 mutantes**, 7 corridos aislados y **cazados**; barrida completa NO corrida (pasa de 15 h). **Tres mutantes del ciclo 3 se retiraron sin sustituto**: apuntaban a la línea que reconstruía la URL, que ya no existe. 📏 **Ojo con las citas**: M3 movió `update.sh` unas **94 líneas**; las citas `update.sh:NNN` por encima de ~790 en `ejecucion-plan-v3.md` y en las notas de días anteriores han derivado y no se remidieron (fuera de alcance). ✅ **F3.9 · ciclo 3 de correccion: la credencial que viajaba en la CONSULTA (19/08).** Zona tomada AL EMPEZAR y liberada en el mismo commit; solo `infra/scripts/` y la boveda. 🔑 **La URL se desarmaba por el `userinfo` y la consulta se pasaba ENTERA:** `postgresql://spaces@host:5433/spaces?password=secreto` llegaba tal cual al `--dbname` de `pg_dump`, o sea la contrasena en `argv`, visible con `ps` para cualquier proceso del droplet; igual con `?sslpassword=`. No es una forma inventada — libpq la acepta (medido con `psql` 16) y `pg-connection-string` 2.14.0, el parser de la app y de `migrar.mjs`, la lee **como la contrasena**. 📏 **Y GANA sobre la del `userinfo` en los dos** (medido contra un Postgres efimero: userinfo mala + consulta buena entra; al reves, «password authentication failed»), asi que la de la consulta es la que va a `PGPASSWORD`. ⚠️ **`sslpassword` se quita y se PIERDE, y eso queda dicho en el log:** `PGSSLPASSWORD` **no existe** — medido sobre `libpq.so.5` de `postgres:16-alpine`, donde `PGSSLMODE`, `PGSSLKEY`, `PGSSLCERT` y `PGSSLROOTCERT` si estan y esa tiene **cero apariciones**. Con la llave de cliente cifrada el respaldo fallara y el update se parara en `BACKUP VACIO` sin tocar nada; la salida es dejar esa llave sin cifrar. ⚠️ **Lo que NO se toca importa mas que lo que se quita:** se quitan **solo** `password` y `sslpassword` —`sslmode`, `sslrootcert`, `options`, `application_name`, `connect_timeout` y `target_session_attrs` **cambian como se conecta** y se conservan intactos—, y si no aparece ningun parametro de credencial la URL **no se reescribe**: pasa byte a byte. E77 lo fija con la clave EN MEDIO de los otros seis. 🔴 **TRES defectos propios en el mismo cambio, los tres cazados ESCRIBIENDOLO y ninguno por el arnes, que estaba en VERDE:** (a) los secretos pasados con `env PGPASSWORD=… pg_dump …`, que los deja **en el argv de `env`** — la misma fuga por otra puerta; el arnes **no puede** verlo porque los dobles reciben su propio argv, no el del proceso que los lanza; ahora son dos ramas con prefijo de asignacion de bash, con el porque escrito al lado. (b) decidir la reescritura mirando «hay contrasena» en vez de «habia algo que quitar» dejaba la URL ENTERA en argv cuando la consulta trae `?password=` **vacio**, porque esa consulta vacia **pisa** la del `userinfo` — **E79**, visto en rojo contra una copia con la condicion anterior. (c) mandar `sslpassword` por una variable de entorno **inexistente**, que «funciona» porque una variable que nadie lee tampoco estorba. Escribir el arreglo de una fuga resulto tan peligroso como la fuga. 🩹 **Tres documentos que afirmaban lo que el codigo no hace:** (1) README y cabecera prometian que la clave podia llevar `@ / ? \` **sin codificar**, y de los cuatro **solo la barra invertida** la aceptan los dos clientes —y en `instancia.env` tampoco, que lo sourcea bash—; quien siguiera esa instruccion se quedaba con una instancia **cuyo respaldo corria y cuya app y cuyas migraciones no**; ahora los dos dicen **percent-encoded siempre**, con la tabla de lo medido en el README §5; (2) «ante una URL ambigua el update se para con salida 1» **solo es cierto SIN puerto**: con puerto no se para, publica un `base=` falso y muere cuatro pasos despues como `BACKUP VACIO` —un fallo de PARSEO disfrazado de fallo de RESPALDO—; **el parseo NO se toco (fuera de alcance)**: se corrigieron los documentos, el mensaje manda ahora a mirar el `base=` antes que `pg_dump` y **E78 fija lo medido**; (3) un comentario decia que cortar por el primer `@` «ni siquiera es lo que hace libpq», y **si lo hace** — la regla del ULTIMO `@` es la de WHATWG/node-pg, y esa discrepancia entre clientes es justo **lo que hace correcta** la decision de mandar la clave por el entorno. 🧪 Arnes: de **73 · 358** a **79 escenarios · 399 comprobaciones · 0 rojas**; los cuatro escenarios nuevos de la fuga se vieron **EN ROJO (16 comprobaciones)** antes de tocar una linea, con el `--dbname=…?password=CLAVE-EN-LA-CONSULTA` a la vista. Mutantes: **37** (M1: arnes entero corrido; **barrida completa NO**; los **cinco** del cambio, aislados y CAZADOS, con la copia reducida en `infra/scripts/` y borrada despues — en `/tmp` no vale: `RAIZ` apunta a `/`). 📏 **Citas remedidas LEYENDO** (`update.sh` de 1181 a **1337** lineas): `correr_runner` **`:924-930`** (`infra/scripts/README.md:207`, segunda vez el mismo dia), el rango del `--help` de `2,113p` a **`2,121p`**, el contenedor aparcado en **`:1303`** y **`:1313`**, y el `pg_restore` sin guarda en **`:1311`**. 🔴 **Lo que NO se toco, a proposito:** multi-host y URL de socket (parada dura, fuera por decision), D1 y la restauracion de §7a, H1, el `pg_restore` sin guarda, H2, H-1, H-B, H-C. Y un limite ESCRITO: `?PASSWORD=` en mayusculas **si** viaja en argv, porque libpq rechaza esa URL y por tanto nunca ha funcionado en ninguna instancia. ✅ **F3.9 · ciclo 2 de correccion: los DOS fallos de parseo de la credencial (19/08).** Zona tomada y liberada en el mismo commit; solo `infra/scripts/` y la boveda. 🔑 **Habia dos recortes de la misma URL a 36 lineas uno del otro, y los dos estaban mal, cada uno a su manera.** 🔴 **El del log era una REGRESION de `70b8cc5`:** quitaba la consulta ANTES de cortar por el ultimo `@`, asi que una clave con `?` decapitaba la cadena y al bucket viajaba `base=spaces:cl` — usuario y prefijo de la clave. La version anterior acertaba en ese caso, y libpq acepta esa URL: es una instancia que funciona de verdad. 🔴 **El de `argv` cortaba por el PRIMER `@`** y su guard `[^@/]+@` ni dejaba entrar una clave con `/`. Medido en `argv` real: `spaces:p@ssw0rd@…` daba `--dbname=postgresql://spaces@ssw0rd@localhost…` con `PGPASSWORD=p`, y `spaces:pa/ss@…` pasaba **la URL entera** con la clave dentro. ⚠️ **Y eso no era solo una fuga: era disponibilidad.** libpq corta igual por el primer `@`, asi que esa URL no conecta —`could not translate host name "ssw0rd@…"`—, el respaldo aborta y **esa instancia no puede actualizarse nunca**. 🧩 **Ahora hay UN solo parseo y de el cuelgan los dos consumidores**: `partir_url` (`update.sh:550-585`), con `destino_de_url` (`:591-593`) y `decodificar_porciento` (`:601-607`) encima. Corta por el **ultimo** `@`; el usuario y el host tienen que parecerlo; y si no se entiende **falla cerrado**: publica `(url no parseable)` —las mismas palabras que `destinoSeguro()` de `scripts/migrar.mjs:225-232`— y el update se para con salida 1 en **`update.sh:649-664`** antes de tocar nada, porque pasar la cadena entera a `--dbname` seria justo la fuga que se quita. Una cadena `clave=valor` de libpq se publicaba **entera, con `password=` dentro**: ese es el caso que obliga al fallo cerrado. 🩹 Cae tambien la excepcion de la **barra invertida**, que dejaba la URL completa en `argv` a proposito («mejor una clave visible en `ps` que un respaldo que no corre»): se duplica antes del `printf %b` y se decodifica sin corromperla. 📋 **Arnes: 63·300 -> 73 escenarios · 358 comprobaciones · 0 rojas**, con **23 comprobaciones en rojo enseñadas antes de tocar una linea**. E62 a E72 cubren `@`, `/`, `?`, `@` repetida, `%40`, barra invertida, sin clave, sin `@`, `@` al final y lo que no es una URL, y **cada escenario afirma DOS cosas**: que sale al archivo que viaja y que llega a `argv`. 🐛 **Un defecto propio, cazado al remedir:** documentar la URL en la cabecera **descuadro el `--help`**, que es un rango de lineas FIJO y se comio cuatro lineas sin decir nada. Corregido a `2,113p` y fijado por **E73**, que lo comprueba por los dos extremos. 🧪 **Mutantes 28 -> 32** (M1: **arnes entero corrido; barrida completa NO**, solo los **cinco** que tocan el cambio, aislados y CAZADOS). El mutante viejo del hallazgo 3 ya no se puede escribir —su linea era un `sed` que dejo de existir— y lo sustituye el mismo defecto en el sitio nuevo. ⚠️ **Y una trampa del propio arnes, medida:** la copia reducida para correr solo unos mutantes **no puede vivir en `/tmp`**. `RAIZ` sale de `dirname "$0"/../..`, asi que desde `/tmp` apunta a `/`, no encuentra `respaldo.sh` y **los cinco mutantes salen CAZADOS con 200 rojas cada uno — las mismas 200 que da el arnes sin mutar**. Un CAZADO que no distingue mutante de base no prueba nada. La copia va en `infra/scripts/` y se borra despues. 📏 **Citas remedidas LEYENDO** (archivo de 1098 a **1181** lineas): las cuatro que estaban BIEN en HEAD —`correr_runner` **`:775-781`** (`infra/scripts/README.md:207`), contenedor aparcado **`:1150`**/**`:1160`**, `pg_restore` sin guarda **`:1158`**— y el rango del `--help`. 🚩 **Las de la celda de mas abajo (`:430`, `:777`, `:785`, `:1001`, `:1009`, `:1011`, `:876`, `:881`, `:882`, `:886`) NO se han tocado: ya apuntaban mal en HEAD**, medidas contra versiones anteriores del archivo. Recalcularlas restando es como se estropea una cita: se dejan como registro historico y quien las necesite, que las mida. ✅ **F3.9 · ciclo 1 de correccion: los dos invalidantes y el hallazgo 3 de su auditoria (18/08).** Zona tomada y liberada en el mismo commit; solo `infra/scripts/` y la boveda. 🔑 **Lo que fallaba no era el diseno de dos logs —eso la auditoria lo confirmo leyendo el archivo que viaja— sino TRES documentos afirmando cosas que el codigo no cumplia.** 🔴 **INVALIDANTE 1: el proceso que PIERDE el candado escribia en el log publicable de la corrida que lo TIENE.** `SPACE_OS_UPDATE_EN_CANDADO=1` se exportaba ANTES del `flock`, asi que cuando `flock -n -E 75` devolvia 75 sin ejecutar al hijo, el padre conservaba la variable, cumplia el guard de `registrar` y su linea de «ya hay otro update en marcha» caia dentro del `update-publicable.log` de la OTRA corrida — y viajaba al bucket dentro de su objeto. Justo el «mezclar dos historias» que el commit decia evitar. Ahora la marca va en la MISMA linea del `flock` (prefijo de asignacion: entra en el entorno del binario y el hijo la hereda, el padre no se queda con ella). ⚠️ **El arnes no lo veia porque E7 afirmaba `no_hubo s3cmd` y NUNCA abria el archivo que viaja**: comprobaba «no sube» y no «no escribe». De ahi los predicados `publicable_dice`/`publicable_calla`, que miran el archivo en el disco y no lo que recibio el doble de `s3cmd`. 🔴 **INVALIDANTE 2: «al terminar —salga bien o mal— subir» no se cumplia en DOCE salidas.** `respaldo.sh` no se sourceaba hasta el final del bloque de comprobaciones, y `subir_log_remoto` se rendia en su `declare -F` **en silencio**; las doce `salir "$EX_CONFIG"` anteriores escribian el publicable y no subian nada. Son los fallos de una instancia MAL APROVISIONADA, o sea la clase que uno mas quiere diagnosticar sin entrar. Ahora el `source` va **justo despues de `$CONF`** y **nueve de esas doce viajan**. 📏 **Y no puede ir antes de `$CONF`**: `respaldo.sh` deriva `SPACES_ENDPOINT` de `SPACES_REGION` EN EL MOMENTO de sourcearse, asi que una instancia con `SPACES_REGION=sfo3` acabaria hablando con el endpoint de nyc3. Las tres que siguen sin poder —falta `flock`, falta `$CONF`, falta el propio `respaldo.sh`— no tienen con que subir por definicion: las dos ultimas **lo dicen** ahora en el log (E61) y la de `flock` sale antes del candado, asi que ni siquiera tiene publicable propio. ⚠️ **La justificacion escrita en el codigo era falsa**: decia «tampoco habria credenciales que usar» y `$CONF` ya esta sourceado — lo que faltaban eran las FUNCIONES, no las llaves. 🔑 **HALLAZGO 3, prioritario aunque la auditoria lo dejo fuera: `destino_de_url` no siempre cortaba la credencial**, y su salida es la PRIMERA linea de todo log que viaja. Medido: `%40` bien, pero `spaces:p@ssw0rd@…` dejaba `ssw0rd@…` (trozo de la clave) y `spaces:pa/ss@…` salia entero, usuario incluido — el patron `[^@/]*@` exigia que el `@` llegara antes de la primera barra. La funcion es ANTERIOR a F3.9; lo que F3.9 le cambio fue el PERFIL DE RIESGO: lo que se quedaba en el droplet ahora sale a un bucket. Ahora corta por el ULTIMO `@` tras quitar la consulta; se prefiere esconder el host a mandar la clave. E62 y E63 (el arnes solo ejercitaba el `%40`, el caso que ya funcionaba). 🟡 **Menor 4, documentado y NO arreglado:** una SENAL a media subida del log **si** cambia el codigo de salida (`trap` de `respaldo.sh` → 130/129/143), y esa ventana existe ahora en TODAS las salidas, incluida la buena. El `|| true` solo cubre el FALLO. Cerrarlo exige tocar `respaldo.sh`, que esta auditado. 🟡 **Menor 5:** la boveda prometia mas asepsia de la que hay. Lo que viaja lleva `base=localhost:5433/spaces`, la URL del registry y la ruta local del dump — dentro de lo que el plan permite, pero «ni siquiera un nombre de tabla» sugeria otra cosa. Redaccion ajustada a lo que de verdad sale. 📏 **Citas remedidas LEYENDO, que `update.sh` volvio a crecer (de 1032 a 1098 lineas):** `correr_runner` paso de `:626-632` a `:692-698` (`infra/scripts/README.md:207`) — **segunda vez que se mueve el mismo dia**, y ya van seis citas mal recalculadas en esta rama. Y las de H1, que **no se tocan pero si se mueven**: la frase del contenedor aparcado estaba en `:1067` y `:1077` (eran `:1001`/`:1011`) y el `pg_restore` sin guarda `-s "$BK"` en `:1075` (era `:1009`). ⏭️ **Las cuatro se volvieron a mover el 19/08** —el archivo pasó de 1098 a **1181** lineas— y estan remedidas LEYENDO en la celda de ese ciclo, aqui arriba: `correr_runner` en **`:775-781`**, el contenedor aparcado en **`:1150`** y **`:1160`**, y el `pg_restore` sin guarda en **`:1158`**. 🧪 Arnes: de **58·278** a **63 escenarios · 300 comprobaciones · 0 rojas**; los tres primeros escenarios nuevos se vieron **EN ROJO (10 comprobaciones)** antes de tocar una linea. Mutantes: **28** (tres nuevos). ⚠️ **La barrida completa NO se corrio** —decision M1, ~25 min por mutante en esta maquina—: se corrieron **siete aislados**, los tres nuevos y los cuatro de F3.9, **todos cazados**. Esta escrito, no supuesto. 🔴 **Lo que NO se toco, a proposito:** D1 y la restauracion de §7a (tarea de Jochelo, la siguiente), H1, el `pg_restore` sin guarda `-s "$BK"` y H-1. Ni bucket, ni llave, ni regla de 90 dias, ni el comando de verificacion: siguen siendo tarjeta humana en `README.md` §8. ⚠️ **Y queda uno reportado, no arreglado:** con una clave que lleva `@` o `/` sin codificar, `PG_URL_SEGURA` parte por el PRIMER `@` (`update.sh:558-579`) y deja usuario y trozo de clave **en `argv` de `pg_dump`**, visibles en `ps`. No sale del droplet —eso lo cierra `destino_de_url`— pero es el mismo defecto de parseo en otra funcion, y es zona de la contrasena: no se toco sin encargo. · ✅ **F3.9 · el log del update viaja al bucket, sin datos de negocio dentro (18/08).** Zona tomada y liberada en el mismo commit; solo `infra/scripts/` y la boveda, nada de `apps/web` ni de `db/`. 🔑 **El diagnostico cambio la forma de la tarea, y hay que leerlo antes de tocar esto:** `update.log` **NO se puede subir**. Ahi cae, por `eco`, la salida CRUDA de las herramientas —el runner de migraciones (un error de Postgres arrastra **la fila** que lo provoco), `pg_dump`, `pg_restore`, la sonda de huella y, la peor, **`docker logs --tail 30` del contenedor nuevo en el paso 7, que son los registros de la APLICACION**—. Asi que la tarea no era «anadir una subida» sino **separar lo que el script emite de lo que emiten sus herramientas**, y eso se midio ANTES de disenar. Ahora hay **dos logs** y una sola regla los separa: `registrar` escribe en los dos, **`eco` solo en el local**. `update.log` sigue igual (todo, crudo, acumulado, solo en el droplet) y nace `update-publicable.log` (solo esta corrida, solo lineas del script mas su codigo de salida), que es **lo unico que viaja**. **No hay lista de palabras prohibidas ni filtro por regex**: un filtro se olvida de un caso y nadie se entera —lo que no se emite no puede filtrarse—. Destino `s3://space-os-logs/<instancia>/<AAAA-MM-DD-HHMM>.log`, **90 dias por regla de ciclo de vida del bucket** y ni un borrado remoto, mismo criterio que F3.7. ⚠️ **`space-os-logs` NO es `space-os-respaldos`**: dos buckets, dos retenciones (90 contra 30) y posiblemente dos permisos —con la llave de F3.7 a secas la subida da **403**—. 🔴 **Un `trap EXIT` parecia la respuesta y NO lo es:** `respaldo.sh` hace `trap - EXIT INT TERM HUP` al cerrar su subida, asi que el trap quedaria **desarmado justo en la segunda mitad** del script —la mitad en la que las cosas salen mal— y el README afirmaria algo falso. La subida cuelga de `salir()`, **la unica puerta una vez tomado el candado**, por donde pasan los siete codigos documentados; **si el proceso muere por una senal no hay log en el bucket**, y eso queda ESCRITO como limite, no disimulado. Cerrarlo de verdad exige tocar `respaldo.sh`, que esta auditado: **reportado, no arreglado**. Otras dos que conviene no descubrir tarde: el **`--dry-run` tambien manda su log** (a proposito: es la corrida obligatoria la primera vez en cada instancia) y el que se encuentra el **candado tomado no sube nada**. Una subida fallida **no cambia el codigo de salida** —seria cambiar lo que el cron lee por un problema de red— pero deja `LOG REMOTO FALLIDO`. **TDD por encima del liston del plan**: la tarea dice «prueba que falla primero: no aplica», pero eso se escribio antes de que el arnes existiera —los **12 rojos se vieron ANTES** de tocar una linea de `update.sh`—. Arnes: de **51·236 con 21 mutantes** a **58 escenarios · 278 comprobaciones · 0 rojas** y **25 mutantes · 0 escapan** (~100 min medidos). Los dobles de `s3cmd` y `aws` **guardan ahora el CONTENIDO de lo que suben**, no solo que subieron: un criterio en negativo no se comprueba mirando la linea de comandos, hay que **leer el archivo que viaja**. E53 hace escupir a proposito un RFC, un nombre de cliente, un correo y un importe, y comprueba que **los cuatro siguen en `update.log`** y **ninguno sale del droplet**; tambien fija que no salgan las llaves de Spaces **ni la contrasena de Postgres** —hoy no sale porque toda linea que nombra la conexion pasa por `destino_de_url`, y esa afirmacion existe para que un `registrar` futuro no la mande a un bucket—. Cuatro mutantes nuevos, todos validados: **subir `update.log` crudo** (el defecto de la tarea), que **`eco` escriba tambien en el publicable** (la misma fuga por la otra puerta), **subir solo cuando el update sale bien** y **no vaciar el publicable** (subiria el historico entero cada noche). ⚠️ **E6 hubo que corregirlo**: afirmaba `no_hubo 's3cmd'` como atajo de «el dump vacio no se sube», y desde F3.9 ese atajo es falso —el LOG si sube, precisamente porque el update fallo—; ahora dice lo que quiere decir: `no_hubo_regex 's3://[^ ]*\.dump'`. 📏 **`update.sh` paso de 907 a 1032 lineas y con eso se movieron todas las citas por debajo de la 110.** Remedidas LEYENDO (no restando): la frase del contenedor aparcado de H1 esta ahora en **`:1001` y `:1011`** (eran `:876`/`:886`), el `pg_restore` sin guarda `-s "$BK"` en **`:1009`** (era `:884`), `PULL_ESPERAS` en **`:430`** (era `:303-305`) y en `README.md:115` (era `:110`), la poda en **`:777`** y la subida del respaldo en **`:785`**. El rango fijo del `--help` paso de `2,103p` a `2,109p` — y el 19/08 a **`2,113p`**, esta vez porque se descubrio ROTO: la cabecera crecio y la ayuda se comio cuatro lineas sin decirlo. Desde entonces lo fija **E73**, por los dos extremos. 🚩 **Y aparecio la quinta cita mal recalculada de esta rama**: `README.md` afirmaba `update.sh:407-413` para `correr_runner` y **ya apuntaba mal antes de este commit** —en HEAD estaba en la 501—; corregida a **`:626-632`**, remedida leyendo. 🔴 **Lo que NO se toco, a proposito**: la restauracion de §7a (**D1**), H1/H2 del ciclo corto y `PULL_ESPERAS` (**H-1**, cuyas coordenadas se remidieron pero cuyo texto sigue siendo falso). **Ni bucket, ni llave, ni regla de 90 dias, ni el comando de verificacion** (`s3cmd get s3://space-os-logs/demo/...`): tarjeta humana en `README.md` §8, hermana de la de §7 y **distinta**. Y **la ultima mitad del criterio es de una persona**: la primera subida de cada instancia **se lee entera a ojo** y lo que se encontro se anota en `docs/Registro_Cambios.md`. · ✅ **F3.7 · los TRES hallazgos de su auditoria, corregidos (18/08).** Zona tomada y liberada en el mismo commit; solo `infra/scripts/` y la boveda, nada de `apps/web`. 🔑 **H1 — la poda ordenaba por NOMBRE y con eso podia borrar el respaldo de LA CORRIDA EN MARCHA**: `sort` ordena la RUTA, no la antigüedad, asi que basta un dump con otro nombre para que ordene DESPUES de `spaces_2026…` y cuente como «de los mas recientes» —y el nombre patologico **no es inventado: es el que el propio script documenta para el uso a mano** (`respaldo.sh:11` y README §7, `spaces_x.dump`)—. **Lo grave es la cadena, no el borrado**: la poda va ANTES de la subida, asi que sin ese archivo la subida se salta, el log escribe `RESPALDO REMOTO FALLIDO` **sin que haya fallado ninguna subida**, las migraciones corren igual y, si el release sale malo, el `pg_restore` de la vuelta atras apunta a un archivo que ya no existe —instancia **sin servicio, sin respaldo local y sin respaldo remoto**—. Ahora ordena por `mtime` (`find -printf '%T@'` + desempate por ruta) y **`update.sh:639-644` deja de afirmar algo falso**. ⚠️ **El hueco estaba en el arnes**: E40 **solo sembraba nombres con formato de fecha**, por eso 218 comprobaciones verdes no lo vieron. Los tres escenarios nuevos se vieron **EN ROJO (8 comprobaciones)** antes de tocar una linea, y E49 usa `touch -t` para que la antiguedad real y el nombre digan cosas distintas a proposito. **Las cinco defensas que ya estaban bien se reverificaron una a una** y siguen en pie: solo archivos regulares que casen el patron, `LEEME.txt`, subdirectorios que casen el patron, nombres que empiezan por guion y **rutas con espacios**. 🔑 **H2 — el resumen contaba lo que iba a borrar**: con los `rm` fallando quedaban los 6 dumps y la linea decia «3 respaldo(s) retirados, quedan los 3 mas recientes», lo contrario de lo ocurrido. Cuenta lo retirado, y si no pudo con todos **devuelve != 0** —lo cual, de paso, **hace alcanzable el `if !` de `update.sh` que la auditoria habia marcado como rama muerta**: la version anterior neutralizaba `set -e` con un `||` y jamas devolvia error—. 🔑 **H4 — el temporal con la llave de Spaces no se borraba si el script moria**: `rm -f "$conf"` solo corria en el camino feliz. Ahora hay **`trap` para `TERM`, `INT`, `HUP` y `EXIT`**, y **E51 lo mide matando al script de verdad** a media subida (el doble de `s3cmd` se queda 3 s abierto y el arnes le manda SIGTERM). Atenuante que sigue siendo cierto: `mktemp` lo crea 0600 y en el droplet corre como root. Arnes: de **48·218 con 17 mutantes** a **51 escenarios · 236 comprobaciones · 0 rojas** y **21 mutantes · 0 escapan** (57 min medidos). **Cinco** mutantes nuevos o rehechos, todos validados (una linea de diff, mismo numero de lineas, `bash -n` limpio): **podar por NOMBRE** (el defecto tal cual), el resumen que miente, **dos** de H4, y el de «podar del reves» reescrito porque apuntaba a una linea que ya no existe. ⚠️ **Y de ahi salio la mejor leccion del turno: el primer mutante de H4 ESCAPO.** Quitaba el `trap` de TERM y el arnes no lo veia, porque **bash ejecuta el `trap` de `EXIT` tambien cuando lo mata una senal** —medido con un guion de tres lineas: sin ningun trap el temporal sobrevive; con el de EXIT solo, se borra—. O sea que el borrado ya lo garantiza EXIT y lo unico que dan TERM/INT/HUP es **la linea de log y el codigo de salida**. Se partio en dos mutantes, uno por propiedad, y E51 gano una comprobacion (236, no 235). La conclusion vale para todo el arnes: **un mutante que escapa no siempre acusa a la prueba; a veces te esta diciendo que la linea que quitaste no era la que sostenia lo que creias**. Doble nuevo: **`rm`**, que delega en el de verdad y solo falla el borrado de un dump —unica forma de comprobar que el resumen cuenta lo que BORRO—. 🔴 **Lo que NO se toco, a proposito**: la restauracion de §7a (**D1**, ROJO abierto), la frase del contenedor aparcado de `update.sh:1150`/`:1160` —remedidas leyendo el 19/08 tras `6fb93ec`, que dejo el archivo en 1181 lineas— (eran `:872`/`:882` antes de este commit), `PULL_ESPERAS`, y el **`pg_restore` sin guarda `-s "$BK"` de `update.sh:1158` (era `:881`)** —aparece en la cadena de consecuencias de H1 pero es zona de D1: **reportado, no arreglado**—. El bucket sigue sin existir y `s3cmd ls s3://space-os-respaldos/demo/` sigue sin correrse. · ✅ **F3.7 · el respaldo sale del droplet (18/08).** Zona tomada y liberada en el mismo commit; solo `infra/scripts/`, nada de `apps/web`. Nace **`infra/scripts/respaldo.sh`** y el paso 3 de `update.sh` deja de hacer una cosa para hacer **tres**: dump, poda local y subida a Spaces. El `pg_dump` se sube a **`s3://space-os-respaldos/<instancia>/<AAAA-MM-DD-HHMM>.dump`** con `s3cmd put` o, si no hay s3cmd, `aws s3 cp --endpoint-url https://<region>.digitaloceanspaces.com`. **`gsutil` NO**: es de Google Cloud Storage y no habla con Spaces. 🔑 **La asimetría de la retención es el punto de la tarea**: **3 respaldos locales** podados por el script, **30 días en Spaces por REGLA DE CICLO DE VIDA DEL BUCKET**. En `respaldo.sh` **no hay un solo borrado remoto** y no es un olvido —*un `rm` mal escrito en un script que corre en todas las instancias es una forma elegante de perderlo todo a la vez*—; la poda remota sale como **tarjeta humana**, no como código. ✅ **Cierra D4 ENTERA**: su segunda mitad seguía abierta —`DIR_RESPALDOS` no se podaba **nunca**, el ensayo dejó diez dumps en siete minutos y en una instancia real son gigas por noche—. La poda local no es un `rm` con glob: `find -maxdepth 1 -type f -name 'spaces_*.dump'`, nunca subdirectorios, **nunca menos de 1**, y **después** de comprobar que el dump nuevo es bueno. **Las credenciales no viajan en `argv`** (`--access_key=` sería visible en `ps`): con s3cmd van en un archivo temporal con `chmod 600` pedido **antes** de escribirle el secreto dentro y borrado al terminar; con la CLI de AWS, por el entorno. Mismo criterio que sacó `PGPASSWORD` de `ps`. **Ninguna credencial entra al repositorio**: solo las variables documentadas. **Si la subida falla el update SIGUE** —el respaldo local basta para la vuelta atrás— pero el log escribe `RESPALDO REMOTO FALLIDO`. Que además salga en el reporte de flota es **F6.4: documentado y sin implementar**. ⚠️ **`respaldo.sh` se SOURCEA y si no está al lado el update se para ANTES del `pull`** (fail-closed, nada tocado). ⚠️ **Defecto encontrado al escribirlo y corregido antes de cerrar**: la poda llamada como comando suelto corría con el `set -e` de `update.sh` **activo dentro de la función**, así que un `rm` que fallara —directorio de solo lectura, bit inmutable— habría matado el update **entre el respaldo y las migraciones**, con un código a secas y sin una línea que lo explicara. Ahora va en un `if !` y su fallo es un AVISO. **TDD por encima del listón del plan**: la tarea dice *«prueba que falla primero: no aplica (infra)»*, pero eso se escribió antes de que el arnés existiera — los **11 escenarios nuevos se vieron EN ROJO (19 comprobaciones**, no 18 como dijo su ejecutor: lo remidió la auditoría**) antes de escribir una línea de `respaldo.sh`. Arnés: de **37·165 con 10 mutantes** a **48 escenarios · 218 comprobaciones · 0 rojas** y **17 mutantes · 0 escapan** (~45 min) —cifras de ESE commit, superadas por la correccion de mas arriba—, y desde hoy **los mutantes muerden también en `respaldo.sh`**: subir con `del` en vez de `put`, credenciales en argv, retención a 99, **podar del revés** (se borrarían los más nuevos), tragarse el fallo de la subida, que la subida fallida aborte el update y quitar la poda. Dobles nuevos: `s3cmd`, `aws`, `hostname` y `chmod` —este último porque en un sistema de archivos sin permisos POSIX `stat` devuelve 644 aunque el `chmod 600` se haya ejecutado, y el permiso se comprueba por lo que se **pide**—. 🔴 **El bucket NO existe todavía y el comando de verificación del plan (`s3cmd ls s3://space-os-respaldos/demo/`) NO se corrió**: crear el bucket, emitir **una llave por instancia limitada a su prefijo** y poner la **regla de 30 días** son tarjeta humana, con comando y respuesta esperada en `infra/scripts/README.md` §7. No se tocó la restauración de §7a, donde vive **D1**. · ✅ **F3.8 · el pull reintenta con backoff, la migracion no reintenta nunca (18/08).** Zona tomada y liberada en el mismo commit; solo `infra/scripts/`, nada de `apps/web`. El `docker pull` de `update.sh` va ahora con **3 reintentos y esperas de 1 s, 5 s y 30 s**, y si a la cuarta no llega aborta con codigo 1 **antes de tocar nada** —ni respaldo, ni contenedor, ni base—. Lo importante es el LIMITE: **una migracion fallida no se reintenta jamas**, y eso quedo PROBADO contando llamadas al runner (E36 con codigo 2 y E37 con codigo 3: exactamente **una**), no escrito en un comentario. Bandera nueva **`--simular-fallo-pull`** —la del comando de verificacion del plan—: falla el pull a proposito sin llamar a docker, asi que se ensaya la politica sin cortarle la red al droplet. Corrida en local: `salida: 1`, `grep -c reintento update.log` = **3**, 36.9 s de reloj y el directorio de estado VACIO. El arnes gano el doble de `sleep` (comprueba el backoff por lo que se PIDE, no por el reloj) y paso de **32·121** a **37 escenarios · 165 comprobaciones · 0 rojas**, con **10 mutantes · 0 escapan**; los tres nuevos: pull sin reintentos, backoff aplanado a 1 s y —el que corrompe bases— **reintentar la migracion fallida**. Los 21 rojos se vieron ANTES de tocar `update.sh`. **La cuarta fila de la tabla del plan (reporte al padre) es F6.4: queda DOCUMENTADA en el README y sin implementar.** No se toco la restauracion de §7a, donde vive D1. · ✅ **F3.4 · los cuatro defectos del ensayo local, corregidos (18/08).** El ensayo salio DEMOSTRADO en los nueve puntos y dejo cinco defectos; estos cuatro se arreglaron con su escenario EN ROJO antes del arreglo. **D2 · el que podia tirar un release sano:** el `\|\| echo 000` del health check concatenaba un SEGUNDO codigo, porque `-w '%{http_code}'` ya imprime uno pase lo que pase. Con un fallo de conexion solo se veia feo en el log (`intento 1/5 -> 000000`); pero con un `curl` que alcanza a leer el **200** y LUEGO sale != 0 —`--max-time` agotado a mitad del cuerpo, contenedor recien arrancado y lento— la variable valia `200000`, no casaba con `200`, **y esa es la linea que gobierna si se restaura la base**: un release SANO acababa tirado por un `pg_restore` que ademas pierde lo escrito desde el respaldo. Ahora la salida y el codigo de salida de `curl` se recogen POR SEPARADO y solo se cae a `000` si no imprimio nada. **D3 ·** los dos codigos 5 de la restauracion (`update.sh` §7a) decian «Una persona tiene que mirar esto» y callaban que en ese punto **no hay servicio** y que el contenedor viejo quedo aparcado y PARADO como `${CONTENEDOR}-anterior`. Ya dicen «La instancia queda SIN servicio» —como sus hermanas— y traen el **comando de rescate exacto**, `docker rename space-os-anterior space-os && docker start space-os`, **calculado** y no fijo: si el rename de 5b no llego a hacerse, el viejo conserva su nombre y el mensaje dice `docker start space-os` a secas. Medido en el ensayo: rescate en 8 s. **D4 (primera mitad) ·** el respaldo de 0 bytes ya no se queda junto a los buenos: se borra al abortar por `BACKUP VACIO`. **La poda de `DIR_RESPALDOS` NO se hizo aqui a proposito** —el script no borra nunca los anteriores y en una instancia real son gigas por noche—: es materia de **F3.7**. **D5 ·** el codigo 2 con la base intacta afirmaba «Tipicamente no pudo conectar o no pudo abrir la transaccion» y en el caso medido la causa fue una migracion que fallo contra un objeto ya existente; ahora **remite** al mensaje del runner, que va impreso justo encima y si es exacto. Arnes: **32 escenarios · 121 comprobaciones · 0 rojas** y **7 mutantes · 0 escapan** (~10 min; el septimo devuelve el `\|\| echo 000` y cae con 6 comprobaciones en rojo). Los 12 rojos se vieron ANTES de tocar `update.sh`. typecheck limpio y 821 unitarias en verde, sin cambio: este commit no toca `apps/web`. 🔴 **D1 NO se toco y sigue ABIERTO:** la vuelta atras no devuelve el esquema — `pg_restore --clean --if-exists` solo suelta los objetos QUE ESTAN EN EL DUMP, asi que los que creo el release fallido sobreviven, y con una migracion no idempotente la instancia se atasca en **codigo 2 en cada corrida del cron**. Toca migraciones, es ROJO, exige decision de diseno y espera a Jochelo. Mientras tanto, un codigo 4 significa «la instancia volvio», no «la base volvio tal cual estaba». · 🔴 **F3.4 SEGUNDO CICLO (17/08) — la primera version NO restauraba la base.** La auditoria de `acbbe0b` salio ROJA por dos cosas, las dos reproducidas contra la imagen real y bases desechables antes de tocar nada: (1) `update.sh` decidia si restaurar leyendo la PROSA del runner con un `sed` que exigia un punto pegado a «aplicadas», y `migrar.mjs:694-696` imprime `67 aplicadas, 1 de datos pendientes.` en cuanto hay una migracion `@tipo: datos` pendiente — y la hay, `20260731_calendario_meses_cortos.sql`, cuya primera linea ademas lleva CRLF. La cuenta caia a 0, el log decia «no corrio ninguna migracion: la base no se toca» y `pg_restore` recibia CERO llamadas: **el contenedor volvia y la base no**, en silencio; (2) el codigo 2 MENTIA en el log — con `se aplicaron 66 migraciones y no se pudieron registrar` (`migrar.mjs:687-692`, alcanzable HOY porque la imagen no lleva `20260812_schema_migrations.sql`) escribia «suele ser que no pudo conectar», justo sobre la unica pregunta que el 2 existe para responder. 🔑 **El arreglo no es un tercer patron: el script deja de leer prosa.** Toma una HUELLA de la base (columnas con sus DEFAULT, indices, restricciones, politicas RLS, funciones + contenido de `schema_migrations`) ANTES y DESPUES de migrar y compara. Medido contra Postgres real: distingue base virgen / 66 migraciones sin registro / 67 con registro, **funciona aunque `schema_migrations` no exista** (que es justo el caso del 2), y **no se mueve con un `insert`** de la version anterior sirviendo entre las dos lecturas. Si la huella no se puede leer ANTES, el update se para sin migrar (codigo 1); si no se puede releer DESPUES, **restaura por prudencia**. El numero de migraciones del log es la resta de filas de `schema_migrations` y es DECORADO. ⚠️ **El arnes ahora esta EN EL REPOSITORIO** (`infra/scripts/pruebas-update.sh`): la version anterior afirmaba «18 escenarios y 58 comprobaciones» que no existian en ningun sitio. Hoy `bash infra/scripts/pruebas-update.sh` imprime **28 escenarios · 101 comprobaciones · 0 rojas** y `--mutantes` imprime **6 mutantes · 0 escapan** (~4 min). Cada mutante se VALIDA antes de correrlo —una sola linea de diff, mismo numero de lineas, `bash -n` limpio— porque el ciclo anterior tuvo un falso verde por un `sed` que dejo el archivo vacio y «paso». Los dos que el arnes viejo NO cazaba: **quitar `export DATABASE_URL`** (en un servidor `docker run --env DATABASE_URL` no pasa nada y fallan TODAS las migraciones) y **`pg_restore` sin `--clean --if-exists --single-transaction`** (la vuelta atras moriria objeto por objeto). Tres menores mas: el contenedor nuevo se retira **por ID y no por nombre** —si el `rename` de 5b fallo, el nombre lo lleva el contenedor VIEJO y se borraba justo lo que renombrar pretendia conservar—; la contrasena sale de `argv` de `pg_dump`/`pg_restore` y viaja por `PGPASSWORD` (era visible en `ps`); y **la ventana de corte queda escrita**: conmutar es `stop`+`run`, ~10-20 s con un release bueno y **hasta ~3 min** con uno malo, asi que «el owner no se entera» hay que leerlo como «se queda en la version anterior y no pierde datos», no como «no hay corte». **Sigue SIN correrse en ningun servidor: el ensayo es F3.5.** · **F3.4 primer ciclo (17/08), ESCRITA Y NO CORRIDA EN NINGUN SERVIDOR:** nace `infra/scripts/update.sh` (+ `infra/scripts/README.md`). La instancia jala su canal, respalda, migra y **solo entonces** conmuta; si la salud falla, se devuelve sola. 🔴 **El paso 5 del plan no se puede cumplir literalmente y esto hay que saberlo antes de tocar nada**: manda correr `node scripts/migrar.mjs` **dentro de la imagen**, pero `Dockerfile:94-95` copia `db/schema.sql` y `db/migrations` y **NO copia `scripts/`** — medido contra la imagen real, `/app` trae `apps db node_modules package.json` y sin montaje el contenedor muere con `MODULE_NOT_FOUND`. Solución sin tocar F2.2 (auditada): **se MONTA** el runner de la instancia en `/app/scripts/migrar.mjs`, y funciona porque el runner resuelve rutas desde su propio archivo (`scripts/migrar.mjs:43-48`) → lee **las migraciones de la IMAGEN**. Medido con la imagen real y una base desechable (`spaces_f34_test`, ya destruida): contesta **`67 pendientes`**, las 67 de la imagen, con **68** en el repositorio — o sea que la prueba distingue de verdad imagen de repo. ⚠️ **El costo**: el runner queda versionado con el APROVISIONAMIENTO y no con la imagen; una instancia aprovisionada antes de F3.3 migraria **sin comprobacion de checksum** aunque jale imagenes nuevas. El arreglo duradero es **una linea `COPY scripts/migrar.mjs` en el `Dockerfile`** → **tarjeta para el orquestador, NO se toco**. El script ya lo prevee: sonda la imagen y si trae el runner no monta nada. 🔑 **Los cuatro codigos del runner se propagan uno a uno** (`migrar.mjs:21-32`), que es justo donde un `set -e` los aplanaria: **1** no empieza (nada tocado) · **2** la base PUDO CAMBIAR (no conmuta, **no restaura**: la version anterior esta sirviendo y un `pg_restore --clean` sobre base viva tumbaria una instancia que funciona) · **3** historia distinta (nada aplicado) · y propios: **4** vuelta atras BUENA, **5** vuelta atras fallida, **75** candado tomado. El mensaje del guard «base con datos y sin `schema_migrations`» —el estado del droplet de HOY— se **vuelca al log**, no se traga: trae el comando exacto que falta. 📌 **`schema_migrations` viaja DENTRO del dump**, asi que restaurar devuelve esquema y registro al mismo instante; si la restauracion no corre, el registro nombra migraciones que la imagen anterior no tiene y **eso no aborta nada a proposito** (el hueco que F3.3 dejo fuera existe para que esta vuelta atras sea posible). Se restaura **solo si la huella de la base dice que cambio** (segundo ciclo; antes se leia la prosa del runner y ESO era el rojo). **Un respaldo vacio DETIENE el update** (`BACKUP VACIO`), criterio de `deploy.yml:117-125`. ⚠️ Su verificacion ERA una promesa: afirmaba «18 escenarios y 58 comprobaciones» que no estaban en el repositorio (arreglado en el segundo ciclo, arriba). ⚠️ **Asume un contrato de aprovisionamiento que la Fase 5 tiene que cumplir**: `/etc/space-os/instancia.env` (0600), `/etc/space-os/app.env`, `/opt/space-os/migrar.mjs`, `flock`, `pg_dump`. Y **DATABASE_URL es la PRIVILEGIADA**, no la de `spaces_app`: si `instancia.env` y `app.env` apuntan a **bases distintas**, el script se para. Falta: el ensayo en un servidor es **F3.5** y el respaldo sale del droplet en **F3.7**. **F2.4 hecha (17/08), ESCRITA Y NO CORRIDA:** nace `.github/workflows/promover.yml`. Mueve `estable` **reetiquetando** la imagen que hoy lleva `beta`: un solo job, **sin `checkout`** —no tener el código delante es lo que impide reconstruir por descuido— y sin un solo `docker build`. 🔑 **Reetiquetar es `docker buildx imagetools create` sobre el DIGEST, no `pull` + `tag` + `push`**: lo segundo pasa por el demonio local, que guarda **una** plataforma y **vuelve a serializar** el manifiesto al empujar → digest distinto, o sea `estable` dejaría de ser el artefacto validado. Y el origen es el digest y no la etiqueta `beta` porque entre la comprobación y el reetiquetado puede entrar un release nuevo y moverla. **Tres puertas:** la versión existe **y es la de `beta` hoy** · DEMO contesta 200 en `/login/` y `/api/auth/metodos/` (la misma ruta de salud que usa F3.4, y por el mismo motivo) · **después de mover, se COMPRUEBA que el digest no cambió** — el criterio de aceptación es medible, así que se mide en el run. ⚠️ **El patrón de la versión es ESTRICTO** (`^v[0-9]+\.[0-9]+\.[0-9]+$`), **al revés que `release.yml:207`, y no se unifican**: `-rc1` es material de `beta`; en `estable` sería una precandidata corriendo en la flota entera. ⚠️ **Consecuencia de la puerta 1:** si ya salió una `beta` más nueva, la vieja **ya no se promueve por aquí** — devolver la flota es un *rollback*, y el resumen del run deja escrito su comando con el digest al que apuntaba `estable` antes (capturado **antes** de tocar nada; en la primera promoción no hay a dónde volver y lo dice, en vez de imprimir un comando impegable). ⚠️ **El smoke dice que DEMO responde, NO que DEMO corra esa versión**: eso solo lo dirá `/api/version` (F6.1, que además exige `X-Flota-Token`); el workflow ya manda la cabecera y compara **si** hay secreto, y mientras no exista la ruta escribe «NO COMPROBADO» en el resumen — un verde que se leyera como «DEMO corre esta versión» sería peor que nada. `environment: flota` es el gancho para exigir aprobación humana y **hoy no frena nada** (un entorno sin reglas se crea al vuelo). 🔴 **Debajo de este botón no hay red**: promover manda a **toda la flota** a jalar la imagen y las que ya jalaron no vuelven solas (rollback local = F3.4, que desde el 17/08 ESTA ESCRITO --`infra/scripts/update.sh`, commit acbbe0b-- pero NO corrido en ninguna maquina, y su primera auditoria salio ROJA: la vuelta atras no restauraba la base). Verificado por lectura: YAML parseado, `bash -n` en los **9** bloques `run` y **35 casos** de guard con dobles de `docker`/`curl` (sin red) — el ejercicio encontró y arregló el comando de vuelta atrás roto de la primera promoción. **F2.3 hecha (17/08), ESCRITA Y NO CORRIDA:** nace `.github/workflows/release.yml`. Un tag `v*.*.*` corre la suite **completa** y publica la imagen con **dos** etiquetas, la versión y `beta`. **El gate es el orden y no una comprobación**: el push es el último paso del último job y ese job cuelga de `needs: pruebas`, así que `beta` no se puede mover sin typecheck + unitarias + e2e en verde. ⚠️ **Su comando de verificación es de servidor** (`plan:790-795`: `git push` de un tag y `gh run`), así que **no se corrió nada**: sale como tarjeta humana y va **después de TH-P4**, que a su vez espera a **P3**. Tres cosas que el plan no sabía y sin las cuales el workflow sería rojo siempre: (1) **el job de pruebas construye antes de las e2e** — `servidor-e2e.ts:31` arranca con `npx next start`, que reutiliza el build y no construye, y un runner parte de un clon limpio sin `.next/BUILD_ID` (las 15 e2e morirían por timeout tras 636 s, con un rojo que no dice nada del código); (2) **la base del runner la monta el arnés, no el YAML** — el servicio solo crea `spaces_e2e` (lo exige el guard de `db-e2e.ts:43-60`) y el rol `spaces_app` lo crea `recrearEsquema()` con `db/dev-rol-app.sql` antes de nada, que es lo que salva el `raise exception` de `20260729_licencias_permisos.sql:96-97` — **13** migraciones exigen ese rol; montarlo por otro camino sería una segunda copia del procedimiento; (3) **dos conexiones**, `DATABASE_URL_TEST` con el superusuario y `DATABASE_URL_TEST_APP` con `spaces_app`, o el aislamiento pasaría por casualidad --lo cual es FALSO y lo corrigio la auditoria del 17/08: sin esa variable el arnes respalda con `spaces_app@localhost:5433` (`db-e2e.ts:79-81`), o sea el Docker local, que en un runner da ECONNREFUSED y rojo ruidoso, no un aislamiento silencioso. Las dos conexiones siguen siendo necesarias; el motivo era otro. 🔑 **Ni el registry ni el token están cableados**: destino en `vars.REGISTRY` y login elegido por `vars.REGISTRY_TIPO` (`docr`/`ghcr`), fail-closed si falta cualquiera de los dos — el job se para **antes** de construir y escribe en el error los comandos de TH-P4. **`estable` NO se toca aquí**: eso es F2.4. ⚠️ **Lo único que no puede verificarse desde local**: que las e2e pasen **sin `.env`** — en local `next start` carga `apps/web/.env` y en el runner no habrá ninguno. Medido lo que se podía: ningún archivo e2e lee `DO_SPACES`/`RESEND`/`SPACE_EYE`/`CFDI`/`ADMOBILIZE`, y las `NEXT_PUBLIC_*` tienen valor por omisión en las seis rutas que las leen. **F2.2 hecha (14/08):** nacen `Dockerfile` y `.dockerignore` en la raiz. Imagen de **240 MB** sobre `node:20-alpine`, tres etapas (`deps` con `npm ci` → `build` con turbo → `runtime`), y **el esquema y las 67 migraciones viajan dentro**, en `/app/db` (invariante 1: en el servidor de una instancia no hay repo clonado). ⚠️ **`**/.env*` en el `.dockerignore` es lo unico que impide hornear credenciales**: el standalone se lleva el `.env` dentro (F2.1 lo midio: mismo md5, con `GOOGLE_CLIENT_SECRET`). Comprobado DENTRO de la imagen, no solo por el ignore: `find / -name '.env*'` devuelve vacio. Los patrones `*.xlsx`/`*.pdf` van **sin `**`** a proposito — con `**` se perderia `apps/web/public/plantilla-sitios-set.xlsx`. El `docker build` real y el smoke formal son de F2.5. **F2.1 (13/08):** el build sale además en `output: 'standalone'`. **Las dos formas de arrancar conviven y las dos se probaron**: `npm start` (`next start -p 3000`, lo que usa `ecosystem.config.js` en el droplet) da 200 en `/spaces-dooh/login/`, y `node .next/standalone/apps/web/server.js` también. ⚠️ El standalone **no lleva `.next/static` ni `public/`** — el CSS del login da 404 si se arranca tal cual. No es un defecto: copiarlos es paso del `Dockerfile` (F2.2) y se verifica en F2.5. `next.config.mjs` creció 10 líneas: **las citas `next.config.mjs:N` de cinco notas se recalcularon** (basePath 8-9→19-20, HSTS 40→51, alias webpack 47-56→58-67, images 11-22→22-33). **T-01 (13/08):** los inserts de ejemplo de `db/README.md` ya ponen `tenant_id` resuelto por slug — `usuarios` y `clientes` están las dos en el bucle de RLS de `db/schema.sql:600-624`. Bóveda creada el 07/08, **validada contra el código el 10/08** y actualizada con la tarde del 10/08 ([[2026-08-10]]) |

> [!warning] V2-01 ya está en `main` — FUSIONADO el 10/08, pero SIN DESPLEGAR
> `/api/estado` deja de llevar el PDF de los contratos y las fotos de las
> pantallas. Verde en local (typecheck · 772 unitarias · 129 e2e · build), y
> `feat/estado-ligero` fusionada en `main`.
>
> **Lo que falta es desplegar y MEDIR.** Su métrica —`<500 kB`, `<1 s` en frío—
> **no está tomada**: la base local tiene 3 contratos sin adjuntos, así que solo
> se reproduce en producción.
>
> Al desplegar, comprobar **la firma `/firmar/[token]` y el export de
> contratos**: son los dos flujos que leían el documento.
>
> Del merge: el runbook de INC-02 conserva la versión de `main` (la EJECUTADA);
> la de la rama era la instantánea previa al despliegue.

> [!important] `eyro` es el tenant de PRUEBAS (confirmado el 10/08)
> Reclasifica el «pendiente» de Z8: las 2 pantallas sin creativo asignado son de
> `eyro`, o sea **datos de ensayo**, no un cliente esperando. Sigue siendo cierto
> que rebotarán con 409 si alguien las aprueba — pero eso es la guarda haciendo
> su trabajo, no una incidencia. Ver [[multi-tenancy-y-rls]].
>
> Lo que **no** cambia: `DOOHMAIN_PUBLISH_ENABLED=1`, así que lo que salga por
> `eyro` llega a pantallas de verdad.
>
> **Reinicio pedido y escrito, SIN EJECUTAR:**
> `docs/datos/20260810_reset_tenant_eyro.sql`. Borra todo `eyro` y lo recrea
> vacío. Antes de correrlo hay que **editar el correo del Dueño** (`\set
> duenio_email`) — el script aborta si no. Y **retirar de DOOHmain** lo que siga
> publicado: el borrado no lo baja de las pantallas y además pierde el rastro de
> qué era.

## Archivos de alto contacto

Claim aparte, aunque estés en otra zona. Lista completa en [[AGENTES]].

| Archivo | Estado | Agente | Desde |
|---|---|---|---|
| `infra/scripts/update.sh`, `Dockerfile` | LIBRE | — | ✅ **Liberada el 2026-09-22** (rama `fix/marcar-instalado-tras-migracion`): `marcar_instalado` corre también cuando la tabla la **creó la migración de esta misma corrida** —el caso de toda instancia que adopta el ADR 0037, y el que dejaba `version_instalada`/`digest_instalado` en NULL con la pantalla anunciando como nueva la versión que ya servía—. `guion_instalado` pregunta por `to_regclass` **en la misma conexión** en la que escribiría, así que sin tabla no escribe ni grita. **Cabecera intacta**: los tres hunks caen en `:2137`, `:2180` y `:2581`, el corte del `--help` (`sed -n '2,168p'`) sigue valiendo **sin remedir** y la línea 169 sigue siendo `── Cron`. El corte de «sin cambios» **no se tocó**. `pruebas-update.sh` **158 escenarios · 897 comprobaciones · 0 rojas** (eran 156 · 880), con **E148/E149 demostrados en rojo antes del arreglo**. — **Liberada el 2026-09-22** al cerrar la ola final del ADR 0037 (`dc403dc`). Solo la **cabecera** —decía «Cron: una vez al dia» y son **dos** desde la tarea 6— y un comentario del paso 2b. **Corte del `--help` REMEDIDO leyendo**: `sed -n '2,168p'` sigue valiendo porque las líneas nuevas van después de la 168, y el centinela de **E73** se movió al texto nuevo (dejarlo habría dado un verde vacío, el vicio que E73 existe para cazar). `pruebas-update.sh` **156 escenarios · 880 comprobaciones · 0 rojas**. Y el `Dockerfile`: **`docker build` corrido por primera vez con este cambio dentro** — `/app/scripts/actualizaciones.mjs` existe en el contenedor y su `import()` devuelve `decidirActualizacion`. Era el punto único de fallo de toda la función y estaba verificado solo por lectura. —  **Liberada el 2026-09-21** al cerrar la Tarea 5 del ADR 0037 (`update.sh --comprobar` obedece `actualizaciones_instancia`). Se quedan en esta lista, aunque [[AGENTES]] no los nombre: tocarlos bloquea a toda la flota de instancias. |
| `infra/scripts/instalar-hijo.sh`, `infra/scripts/provision-instancia.sh`, `infra/scripts/pruebas-instalar-hijo.sh`, `infra/scripts/pruebas-provision.sh` | LIBRE | — | **Liberada el 2026-09-22** al cerrar la ola final del ADR 0037 (`dc403dc`). **Ni una línea de cron cambió**: solo el comentario, que afirmaba que sin el `|| [ $? -eq 75 ]` «cron mandaría correo por algo que funciona bien» — **ese canal no existe**, las dos líneas redirigen stdout y stderr a `cron.log` y no hay `MAILTO`. Los dos arneses repetían la misma frase y también se corrigieron. Verde: **8·37·0** y **29·104·0**. —  **Liberada el 2026-09-22** al cerrar la Tarea 6 del ADR 0037 — el cron frecuente (`--comprobar`, cada 15 min) que se suma al de las 4:17 en los dos caminos de alta (`instalar-hijo.sh:874`, `provision-instancia.sh:841`), misma linea en ambos, tolerando el candado (75) de `update.sh` en la propia linea de cron para no mandar correo por algo que funciona bien. Verde en los dos arneses. |
| `apps/web/middleware.ts` | LIBRE | — | — |
| `apps/web/next.config.mjs` | LIBRE | — | ✅ **LIBERADA el 2026-10-21: SEG-21OCT aterriza en `main` y sale en `v0.12.0`.** 21/10 · SEG-21OCT (`fix/seguridad-auditoria-21-oct`): sin optimizador de imagenes (aviso critico de Next con AVIF) |
| `apps/web/lib/server/db.ts` | LIBRE | — | — |
| `apps/web/lib/server/auth.ts` | LIBRE | — | — |
| `apps/web/lib/server/errores.ts` | LIBRE | — | — |
| `apps/web/lib/server/uploads.ts` | LIBRE | — | ✅ **LIBERADA el 2026-10-21: SEG-21OCT aterriza en `main` y sale en `v0.12.0`.** 21/10 · SEG-21OCT (`fix/seguridad-auditoria-21-oct`): un enlace a documento solo puede ser https o data URL |
| `apps/web/lib/modulos.ts` | LIBRE | — | ✅ **LIBERADA el 2026-10-22: NEG-01 lista en `feat/comercial-negociacion` (PR #99, CI en verde con 42 e2e propias); la fusiona el dueño.** 22/10 — `comercial-opex` pasa al módulo `captacion` con API propia |
| `apps/web/components/demo/shell/nav.ts` | REVISION | agente-space-eyes (`feat/space-eyes-con-mejoras`) | 01/10 — grupo `ojos` con la entrada Space Eyes. ANTES: **2026-09-08: «Ventas» pasa a «Comercial» y «Entregar» a «Operaciones»** (rama `feat/menu-comercial-operaciones`). Solo los rotulos: las claves `vender` y `entregar` siguen igual, como manda el propio archivo — **si buscas el grupo «Comercial» en el codigo, su clave es `vender`**. Con esto CUATRO grupos se llaman igual que una de sus entradas. `nav.test.ts` 15/15: protege la estructura, no los rotulos, asi que un rotulo cambiado no pone roja ninguna prueba. ▸ 2026-08-26: el grupo «Vender» pasa a «Ventas» (solo el rotulo; la clave `vender` sigue igual) |
| `apps/web/components/demo/ui/*` | LIBRE | — | — |
| `apps/web/app/providers.tsx` | LIBRE | — | — |
| `apps/flota/cola.mjs` | LIBRE | — | **2026-09-08: `marcar()` metia los campos extra SOLO en el historial** y `avanzar.mjs` los lee de la RAIZ (`.ip`, `.intentos`, `.intentosDesde`, `.dnsOtraIp`). Con eso la maquina de estados del ADR 0029 estaba MUERTA: `ensayo4` llevo 22 h diciendo «sin ip anotada» **con la ip anotada**, y el tope de 3 certificados por hora no contaba. Ahora `extra` va a los dos sitios, con `estado` e `historial` DESPUES para que no los pise. ⚠️ Es el archivo que comparten el panel (escribe) y el ejecutor (lee), **usuarios distintos**: un cambio de forma aqui rompe al otro lado sin dar error |
| `packages/types/src/*` | LIBRE | — | — |
| `db/schema.sql` | LIBRE | — | — |
| `package.json` / `package-lock.json` | LIBRE | — | — |
| `docs/Registro_Cambios.md` | LIBRE | — | ✅ **LIBERADA el 2026-10-22: NEG-01 lista en `feat/comercial-negociacion` (PR #99, CI en verde con 42 e2e propias); la fusiona el dueño.** 22/10 · NEG-01. ANTES: ✅ **LIBERADA el 2026-10-21: NOTIF-USUARIO aterriza en `main` y sale en `v0.12.0`, con las 17 e2e propias en verde en el CI.** 21/10 · NOTIF-USUARIO (`feat/notificaciones-por-usuario`): la entrada de la bandeja por persona — ✅ **LIBERADA el 2026-10-21: SEG-21OCT aterriza en `main` y sale en `v0.12.0`.** 21/10 · SEG-21OCT (`fix/seguridad-auditoria-21-oct`): la entrada del lote de seguridad — ✅ **Liberada el 2026-09-22**: la entrada del 22/09 ya no dice «queda anotado para que no vuelva a pasar», dice que el aviso falso del estreno está corregido **en el programa que actualiza las instancias**. — **Liberada el 2026-09-22**: la entrada del 21/09 del ADR 0037 dice ahora, en lenguaje llano, las dos cosas que la pantalla afirmaba de más antes de la ola final. |

## Cómo se rellena una fila

```
| Z5 · Comercial 🟡 | TOMADA | agente-3 | lib/server/propuestas-repo.ts | feat/comercial-descuento | 07/08 14:20 | descuento por volumen |
```

Al terminar, vuelve a `LIBRE` **en el mismo commit** que cierra el trabajo.
Si te interrumpen, `PAUSADA` + dónde exactamente te quedaste (y al diario).

## Relacionadas
[[AGENTES]] · [[zonas-de-riesgo]] · [[_plantilla-diaria]] · [[MOC-Proyecto]]
