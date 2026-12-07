---
tipo: indice
estado: verificado
actualizado: 2026-11-17
tags: [backend, indice]
archivos:
  - apps/web/app/api/
  - apps/web/lib/server/
  - scripts/recuentos.mjs
---

# Índice — Backend

El backend es un **BFF dentro de la propia app Next**: **124** Route Handlers
sobre **170** archivos `.ts` en `apps/web/lib/server/` (**85** de código y 85
de pruebas `*.test.ts`).
No hay servicio aparte.

> [!warning] 2026-10-05 · esta nota decía 99 handlers con el árbol en 124
> Medido hoy con `node scripts/recuentos.mjs` (endpoints **124**) y
> `ls apps/web/lib/server/*.ts | wc -l` (**170**; sin `*.test.ts`, **85**). La
> tabla de abajo seguía llamando «los 96 endpoints» a [[api-endpoints]], que a
> su vez documentaba 100: tres cifras distintas en dos notas y ninguna era la
> del código. Y la tabla de archivos más grandes era de antes del ADR 0039:
> `propuestas-repo.ts` ha pasado de 593 a 1461 líneas.

> [!tip] Recuento medido el 2026-09-21, en esta rama, con `node scripts/recuentos.mjs`
> Decía 96/105 (18/09) y ya se había quedado atrás, otra vez, dos commits
> después de medirse. `find app/api -name route.ts | wc -l` y `ls lib/server/*.ts
> | wc -l` cuadran con lo que imprime el script. La medición del 27/08 decía 90 y
> 89, y las dos se habían quedado atrás. Y ojo con
> el modo en que este número engaña al fusionar: la rama de entidades midió 94 y
> la de reportes se negó a dar cifra, **y las dos tenían razón en su árbol** —
> juntas nacen `/api/entidades`, `/api/entidades/[id]` y
> `/api/reportes/rentabilidad`. Si lo necesitas exacto, corre esas dos líneas en
> TU árbol: cada worktree está en una rama distinta y da un recuento distinto.

## Notas de este apartado

| Nota | Cubre |
|---|---|
| [[api-endpoints]] | Los 124 endpoints con método, guard y módulo |
| [[autenticacion-y-sesion]] | Cookie, sesión, CSRF, RBAC, reautenticación |
| [[roles-de-venta]] | **ADR 0040**: los cuatro roles nuevos y su matriz (86 filas · 10 módulos · 8 roles), el retiro de `COMERCIAL` **de uso y no del esquema**, por qué son DOS migraciones (un valor de enum no se usa en la transacción que lo añade), el módulo `precios`, y **los dos guards del Dueño** con su carrera resuelta por `for update` |
| [[multi-tenancy-y-rls]] | Aislamiento entre organizaciones |
| [[inventario-y-sitios]] | Pantallas, predios, modalidades, importación |
| [[arrendadores-y-contratos]] | Arrendadores, contratos, rentas, firma — la razón social de quien me **COBRA** |
| [[entidades-fiscales]] | Las razones sociales **PROPIAS** del owner: quien **PAGA**, compra activos, tramita licencias o vende |
| [[multi-entidad-en-uso]] | El día en que las razones sociales dejaron de ser solo backend: la pantalla y la asignación en contratos y facturas |
| [[comercial-propuestas-campanas]] | Propuestas, reservas, campañas, creativos |
| [[operaciones-y-ot]] | Órdenes de trabajo, evidencias, imprenta, almacén |
| [[finanzas-y-cobranza]] | Facturación, candado, parcialidades |
| [[reportes-rentabilidad]] | El límite `/api/reportes/*` y el prorrateo por periodo |
| [[reportes-dimensiones]] | Las cuatro dimensiones y la atribución **consciente del periodo** |
| [[reportes-por-razon-social]] | La sexta dimensión: cuánto pasa por cada razón social, y por qué no pinta margen |
| [[tarifa-publicada-vs-neta]] | La séptima: qué tarifa se **publicó** y qué entró de ella. Las dos convenciones de precio y el guard que las sobrevive |
| [[rejilla-franja-y-temporada]] | **ADR 0039, Fase 1**: el precio deja de ser un número y pasa a ser `f(pantalla, unidad, franja, fecha)`. Las dos decisiones de diseño, el congelado, y la franja en el CMS (desde el 22/10 viaja a DOOHmain al publicar) |
| [[descuento-por-volumen]] | **ADR 0039, Fase 2**: «compra 50 spots y pagas 40». Por qué la escala cuelga de la organización y por qué los tramos son planos; si el volumen cuenta contra el tope; y cómo se congela |
| [[codigo-promocional]] | **ADR 0039, Fase 3**: «usa este código y ten un 20 % adicional». Cómo se resuelve **la carrera del último uso** con un `for update`; por qué el canje se cuenta al APLICAR y no al aprobar; por qué el cupón **no** cuenta contra el tope; y cómo se congela |
| [[paquete-cerrado]] | **ADR 0039, Fase 4**: «estas cinco pantallas, prime, un mes: 180 000». El único escalón que **sustituye** el precio en vez de modificarlo. Cómo se **reparte** entre las pantallas cuadrando al peso (mayor resto); por qué un paquete **no admite volumen** y solo admite cupón con su bandera; por qué sale con **raya** del reporte publicada vs neta; y cómo se congela |
| [[calculadora-de-spots]] | **ADR 0043** (sustituye las decisiones 1-3 del 0042): la calculadora da la **cantidad** y el **precio** de una pantalla digital como la calculadora HTML del dueño —loop = ocupación de hoy + la línea, precio = tarifa mensual ÷ spots—. Por qué la ocupación son las campañas vigentes en los dos lados, por qué las horas del precio son las del horario, cómo se lee el horario de texto libre, y el **Roadblock** con su prima solo de gerente |
| [[captacion]] | **CAP-01**: la bitácora de captación — clientes, arrendadores, predios y pantallas que se están trabajando. El vendedor ve **lo suyo** (por permiso `captacion.aprobar`, no por rol); aprobar crea el registro real en **dos pasos** con reclamo bloqueado; la bitácora **solo crece** (sin update ni delete para la app) |
| [[energia-consumos]] | La quinta dimensión: el recibo de luz, su captura mensual y el reparto por caras |
| [[recibos-cfe-pdf]] | **Subir el PDF de CFE**: las dos codificaciones del recibo, por qué el `Total` impreso NO es el costo del periodo, el reparto de un recibo bimestral en meses de calendario, y el emparejamiento con el predio **sin tocar el esquema** |
| [[vendedor-en-propuesta]] | La octava: quién vendió y cuánto descuento concedió. El dato que faltaba, y el histórico que no se puede recuperar |
| [[conteo-campanas-por-dia]] | **CONTEO-DIA (17/11)**: creadas y aprobadas por día y por vendedor. Por qué se cuenta sobre propuestas (la campaña nace aprobada), quién ve qué (el vendedor solo lo suyo, por sesión) y por qué el día se corta en la zona del negocio |
| [[avisos-por-canal]] | **12/11**: los avisos de la campana también por correo, por **Resend o Brevo** (`EMAIL_PROVEEDOR`), a quien los enciende en Configuración → Avisos; **WhatsApp sembrado** (teléfono y columna, sin envío); recuperar contraseña **solo por correo**. Por qué solo sale lo nuevo y por qué la aceptación pública reparte después del `commit` |
| [[crm-oportunidades]] | **ADR 0051, Fase 2** (17/11): las oportunidades del CRM comercial — lo que el cliente quiere (presupuesto, fechas, plazas, medios) y su etapa, encima de los prospectos `CLIENTE` y las propuestas. FK compuestas con tenant, la línea de tiempo **solo crece** por trigger, y el vendedor ve **lo suyo** por `comercial.aprobar` |
| [[vallas]] | **Esqueleto (19/11, ADR 0052)**: cada valla (cuadro) con su número y su medida dentro de un sitio, los grupos con número propio y modo «una sola imagen» o «separadas» (la medida del arte es la del grupo), las categorías de marcas que compiten, y **dónde se enchufan las reglas nuevas** (`lib/vallas/reglas/`). La regla de competencia avisa por `POST /api/vallas/verificar`; sin conectar a la reserva |
| [[formatos-impreso-y-digital]] | **Estudio (26/11), sin hacer**: qué formatos impresos y digitales faltan en el inventario — «digital» mezclado con el formato, «rotativo» que en la industria es prismático impreso, el importador que pierde parabús/mupi, material e iluminación para la imprenta, código OpenOOH y ficha técnica para las pantallas |
| [[cambio-de-creativo-programado]] | **Hecho (07/12)**: cambiar el creativo de una campaña a una hora (mañana, en unas horas) sin nadie delante. Empresa explícita para el trabajo de fondo (`contexto-fondo.ts`, R2) y la tabla `cambios_creativo_programados` (R3), los dos aprobados por el dueño |
| [[network-api]] | **11/11**: la API que la nueva app de Network consulta con su token — las pantallas con el switch encendido, su ficha pública y sus días libres con la regla del alta. Por qué recorre las organizaciones bajo RLS y qué datos no salen |
| [[costo-real-de-ot]] | **OT-COSTO-01**: lo que de verdad costó cada visita, y que **SUSTITUYE** a la tarifa por tipo en vez de sumarse. Por qué la columna es nullable y sin DEFAULT; por qué el `0` no es el vacío; por qué la captura es una ruta propia con candado de dinero y no un campo de `cerrar`; y el aviso que dice **cuántas van medidas y cuántas estimadas** — el único hueco del reporte que no se ve. Trae el renombrado a **margen bruto**, y dónde queda escrito que **bruto no es neto** |
| [[cuestionario-bienvenida]] | El cuestionario que crea las razones sociales del owner al entrar |
| [[integraciones-externas]] | DOOHmain, Space Eye, S3, Resend, Google, cron |
| [[infraestructura-servidor]] | Pool, errores, folios, rate limit, subidas |
| [[actualizaciones-instancia]] | ADR 0037: cada instancia elige si toma la versión nueva — el mapa de las cuatro piezas |
| [[notas-de-version]] | Las notas de cada versión (`apps/web/novedades.json`): cómo las escribe un desarrollador en el mismo PR, la puerta de `release.yml` que no publica sin ellas, y cómo llegan al cliente — antes de instalar (Dueño/Administrador) y una vez después (todos) |

## Las tres capas

`route.ts` (guard + HTTP) → `*-controller.ts` (zod + reglas) → `*-repo.ts` (SQL).
Detalle en [[vision-general]] y [[convenciones]].

## Los archivos más grandes

Tamaño = superficie de conflicto entre agentes. Ver [[AGENTES]].

Medido el **2026-10-05** con `wc -l apps/web/lib/server/*.ts`, sin las
pruebas.

| Archivo | Líneas | Zona |
|---|---|---|
| `lib/server/arrendadores-repo.ts` | 1498 | [[arrendadores-y-contratos]] |
| `lib/server/propuestas-repo.ts` | 1461 | [[comercial-propuestas-campanas]] |
| `lib/server/campanas-repo.ts` | 1392 | [[comercial-propuestas-campanas]] |
| `lib/server/sitios-repo.ts` | 741 | [[inventario-y-sitios]] |
| `lib/server/codigos-repo.ts` | 609 | [[codigo-promocional]] |
| `lib/server/arrendadores-controller.ts` | 505 | [[arrendadores-y-contratos]] |
| `lib/server/reportes-repo.ts` | 467 | [[reportes-rentabilidad]] |
| `lib/server/paquetes-repo.ts` | 460 | [[paquete-cerrado]] |
| `lib/server/captacion-repo.ts` | 444 | [[captacion]] |
| `lib/server/usuarios-repo.ts` | 443 | [[autenticacion-y-sesion]] |
| `lib/server/propuestas-controller.ts` | 428 | [[comercial-propuestas-campanas]] |
| `lib/server/doohmain.ts` | 403 | [[integraciones-externas]] |

## Relacionadas
[[MOC-Proyecto]] · [[03-Frontend/_indice|Índice de Frontend]] · [[esquema]] ·
[[zonas-de-riesgo]]
