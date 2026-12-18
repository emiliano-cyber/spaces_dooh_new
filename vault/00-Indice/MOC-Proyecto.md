---
tipo: moc
estado: verificado
actualizado: 2026-11-20
tags: [indice, entrada]
archivos:
  - package.json
  - apps/web/package.json
  - db/schema.sql
---

# MOC — Space OS (spaces_doohmain_nueva)

> **Punto de entrada de la bóveda.** Desde aquí se llega a cualquier nota en 1 salto.

## Qué es esto

CRM/ERP multi-organización para **publicidad exterior (OOH/DOOH)**: inventario de
pantallas y espectaculares, arrendadores y contratos de renta, propuestas
comerciales, campañas, órdenes de trabajo en campo, imprenta, facturación y
cobranza.

| Dato | Valor | Evidencia |
|---|---|---|
| Producto vivo | Una sola app Next.js con BFF integrado | `apps/web/package.json` · lo arranca **systemd**, no pm2 (`infra/systemd/spaces-web.service:83`) |
| Framework | Next.js 14.2.29, App Router | `apps/web/package.json:17` |
| Base de datos | PostgreSQL, `pg` directo (sin ORM) | `apps/web/lib/server/db.ts:2` |
| Aislamiento | RLS de Postgres por `app.tenant_id` | `apps/web/lib/server/db.ts:59` (`fijarTenant`) y `:74` (`q`) |
| Producción | **El PADRE `137.184.107.53` sirve `space-os.io`**, certificado propio hasta el **2026-11-23** con renovación automática. DEMO vive dentro de él (proceso `3001`, base `spaces_demo`) y desde el **31/08 se llama `prueba.space-os.io`** —en singular: es el `server_name` de `infra/nginx/space-os.io.conf:288`; esta celda decía `pruebas` hasta el 05/10— — nombre nuevo. **Desde el 05/11 el plan es otro** ([ADR 0050](../../docs/adr/0050-demo-space-os-io-vuelve-como-la-demo-en-el-droplet-viejo-de-g500.md), que sustituye al 0024): la DEMO se muda al droplet viejo de g500 (`142.93.113.106`) en `beta`, con el nombre **`demo.space-os.io`** y **una copia de los datos de g500 al 04/11** (se le quita la identidad, no los datos) — guía `docs/evidencias/31-g500-viejo-como-demo-20261105.md`, sin correr. Hasta que se corra, DEMO sigue en el PADRE | `infra/nginx/space-os.io.conf:133` (`space-os.io`), `:213` (`demo.`) y `:288` (`prueba.`) · [ADR 0017](../../docs/adr/0017-todo-se-concentra-en-el-padre.md) · [ADR 0050](../../docs/adr/0050-demo-space-os-io-vuelve-como-la-demo-en-el-droplet-viejo-de-g500.md) · [ADR 0024](../../docs/adr/0024-demo-space-os-io-es-la-demo-original-y-se-elimina.md) · [ADR 0022](../../docs/adr/0022-instancia-dedicada-por-owner.md) |
| Endpoints | **199** route handlers (07/12, `feat/cambio-programado-rojo`: `GET·POST /api/campanas/[id]/cambios-programados` y `DELETE …/[cambioId]`, el cambio de creativo a una hora, [[02-Backend/cambio-de-creativo-programado]]; 197 el 02/12, `integra/vallas-02-12`: `PUT·DELETE /api/sitios/[id]/excepciones`, [[02-Backend/arrendadores-y-contratos]]; 196 el 01/12, `feat/cambio-de-arte`: `GET·POST /api/campanas/[id]/cambios-arte` y `PATCH·DELETE …/[cambioId]`, los recordatorios de cambio de arte y el historial de creativos, [[02-Backend/comercial-propuestas-campanas]]; 194 el 01/12, `feat/imprenta-encuadre-vallas`: `PATCH /api/impresion/[id]/encuadre`, qué pedazo de la imagen va en cada valla, [[02-Backend/vallas]]; 193 el 26/11, `feat/vallas-venta-campana`: `GET·PUT /api/campanas/[id]/vallas`, la imagen de cada valla de la campaña, [[02-Backend/vallas]]; 192 el 26/11, `feat/sin-codigos-recuperacion`, ADR 0053: se retiran `POST /api/auth/codigo` y `/api/perfil/codigos-recuperacion`, [[flujo-recuperar-contrasena]]; 194 el 24/11, `feat/vallas-desde-inventario`: `PUT /api/vallas/orden`, la fila entera del plano tras mover una valla con flechas, [[02-Backend/vallas]]; 193 el 20/11, `feat/propuesta-mapa-y-fotos`: `GET /api/propuestas/[id]/fotos`, las fotos de los sitios de la propuesta en una consulta para el cuadro «Fotos de las pantallas» de la ficha, [[02-Backend/comercial-propuestas-campanas]]; 192 con `feat/flujo-creativo-impresion`, FLUJO-CREA: `GET /api/impresion/pendientes`, `GET /api/creativos/pendientes` y `PATCH /api/impresion/[id]/fecha-especial`, la «tarea 1» del creativo aprobado y la fecha especial de la cola, [[02-Backend/operaciones-y-ot]]; 189 en `integra/18-11` con las dos ramas del día: `POST /api/propuestas/competencia` de PROP-MARCA, [[02-Backend/comercial-propuestas-campanas]], y antes 188 con `feat/vallas-plano-por-sitio`: `GET /api/vallas/ocupacion`, qué campañas ocupan cada sitio con vallas entre dos fechas, para el plano, [[02-Backend/vallas]]; 187 el 19/11, `feat/space-eyes-campanas-excel`: `GET /api/space-eyes/campanas/excel`, el Excel de las campañas que detectó Space Eye; 186 el 19/11, `feat/vallas-esqueleto`: las siete rutas de `/api/vallas/**` —vallas, grupos, categorías de competencia y `verificar`—, [[02-Backend/vallas]]; 179 el 19/11, `feat/imprentas-y-proporcion`, IMP-REQ: `GET·POST /api/imprentas`, `PATCH /api/imprentas/[id]` y `PATCH /api/impresion/[id]/imprenta`, las imprentas con sus requisitos de arte, [[02-Backend/operaciones-y-ot]]; 176 el 18/11, `integra/18-11`, ENVIO-CLIENTE: `POST /api/propuestas/publica/[id]/creativos`, `GET /api/campanas/[id]/envios-cliente` y `GET`/`POST /api/campanas/[id]/envios-cliente/[envioId]`, el creativo que manda el cliente por la liga; 173 con `GET /api/propuestas/publica/[id]/sitios/[sitioId]`, las fotos y la ubicación del sitio para el cliente; 172 el 17/11, `integra/17-11`: las tres rutas de SEG-CLIENTE y CONTEO-DIA (`GET /api/propuestas/publica/[id]/seguimiento`, `GET`/`PATCH /api/propuestas/[id]/imprenta-visible` y `GET /api/propuestas/conteo-diario`); 169 con el CRM, ADR 0051 Fase 2: las cuatro rutas de `/api/oportunidades`, [[02-Backend/crm-oportunidades]]; 165 el 12/11, AVISOS-CANAL: `GET`/`PUT /api/perfil/avisos`; 164 el 11/11, CAMPOS-PANTALLA: `GET /api/instancia/campos-pantalla`; NETWORK-API: `GET /api/network/espacios` y `GET /api/network/espacios/[id]/foto`; 161 el 10/11, IDIOMAS-SERVIDOR: `GET`/`PUT /api/idiomas-servidor`; 160 el 03/11, IDIOMA-USUARIO: `GET`/`PUT /api/perfil/idioma`; 159 el 02/11, medido otra vez: ADR 0048 no añade rutas; 29/10, DOOH-API: `GET /api/campanas/[id]/doohmain-estado` y `POST /api/creatividades/[id]/doohmain`, y PROP-COMPLETA: `POST /api/propuestas/[id]/enviar` y `POST /api/propuestas/[id]/items`; 155 el 23/10, con `GET /api/contratos/[id]/versiones`; 154 el 22/10, con las nueve de Comercial negociación, la vista previa de DOOHmain y el horario individual) | `apps/web/app/api/**/route.ts` |
| Tablas | **82** (07/12, con `cambios_creativo_programados`, [[02-Backend/cambio-de-creativo-programado]]; 81 el 02/12, con `sitio_excepciones`, [[02-Backend/arrendadores-y-contratos]]; 80 el 01/12, con `campana_cambios_arte` y `creatividad_versiones`, CAMBIO-ARTE, [[02-Backend/comercial-propuestas-campanas]]; 78 el 26/11, con `propuesta_item_vallas` y `reserva_vallas`, VALLAS-VENTA, [[02-Backend/vallas]]; 76 el 19/11, con `vallas`, `vallas_grupos` y `competencia_categorias`, VALLAS; 73 con `imprentas`, IMP-REQ; 72 el 18/11, con `envios_creativo_cliente`, ENVIO-CLIENTE; 71 el 17/11, con `oportunidades`, `oportunidad_actividades` y `propuesta_cambios`, ADR 0051; 68 el 12/11, con `avisos_usuario`, AVISOS-CANAL; 67 el 10/11, con `apariencia_instancia`, IDIOMAS-SERVIDOR; 66 el 29/10, con `campana_extensiones`, EXT-CONTRATO; 65 el 23/10, con `contrato_versiones_firmadas`; 64 el 22/10, con las cuatro de Comercial negociación) | [[esquema]] |
| Migraciones | **151** (17/12, `feat/vallas-digitales` con `20261217_vallas_pantalla_doohmain.sql`, ROJO R3 aprobado solo para local: la pantalla de DOOHmain de cada valla, [[02-Backend/vallas]]; 150 el 07/12, `feat/cambio-programado-rojo` con `20261207_cambios_creativo_programados.sql`, ROJO R3 aprobado por el dueño; 149 el 02/12, `integra/vallas-02-12` con `20261126_vallas_tarifa_catorcenal.sql`, `20261127_propuestas_bonificacion.sql` y `20261128_sitio_excepciones.sql`; 146 el 01/12, `feat/cambio-de-arte` con `20261201_cambios_de_arte.sql`, CAMBIO-ARTE; 145 el 01/12, `feat/imprenta-encuadre-vallas` con `20261201_impresion_encuadre_vallas.sql`, VALLAS-ENCUADRE: qué pedazo de la imagen va en cada valla; 144 el 30/11, `feat/vallas-corte-imagen` con `20261130_vallas_corte_de_imagen.sql`, VALLAS-CORTE: una imagen partida en varias vallas, [[02-Backend/vallas]]; 143 el 26/11, `feat/vallas-venta-por-valla` con `20261126_vallas_silencio.sql` y `20261126_vallas_venta_por_valla.sql`, VALLAS-VENTA: el silencio, las tarifas de valla y grupo, y qué vallas vende un renglón y ocupa una reserva, [[02-Backend/vallas]]; 141 el 20/11, `feat/creativo-origen` con `20261120_z_creatividades_origen.sql` de CREA-ORIGEN: quién subió cada creativo, tres columnas en `creatividades`, [[02-Backend/operaciones-y-ot]]; 140 en `main` con `20261120_impresion_fecha_especial.sql` de FLUJO-CREA y, antes, 139 con `feat/vallas-esquinas` con `20261120_vallas_esquina.sql`: la columna `vallas.dobla`, las vallas en esquina, [[02-Backend/vallas]]; 138 el 20/11, `feat/propuesta-marca-competencia` con `20261120_propuestas_marca.sql`, PROP-MARCA: la marca de la propuesta; 137 el 19/11, `feat/vallas-decisiones` con `20261119_vallas_sembrar_competencia_por_omision.sql`, las 12 categorías de competencia por omisión en cada organización existente; 136 el 19/11, `feat/vallas-esqueleto` con `20261119_vallas_esqueleto.sql`, VALLAS: cuadros, grupos y competencia de marcas; 135 el 19/11, `feat/imprentas-y-proporcion` con `20261118_imprentas_y_requisitos.sql`, IMP-REQ: cada imprenta con sus requisitos de arte y los de la empresa; 134 el 18/11, `integra/18-11` con `20261118_envios_creativo_cliente.sql`, ENVIO-CLIENTE: el creativo del cliente espera aprobación fuera de `creatividades`; 133 con `20261118_idiomas_servidor_sin_espanol_obligatorio.sql`, IDIOMAS-SIN-ES: el español deja de ser obligatorio en «Idiomas del servidor»; 132 el 17/11 en `integra/17-11` con `20261117_propuesta_imprenta_visible.sql`, SEG-CLIENTE: la imprenta oculta al cliente por omisión; 131 en `feat/crm-comercial` con `20261117_propuesta_cambios_por_trigger.sql`: el historial de propuestas por trigger; 130 con `20261117_crm_oportunidades.sql`: el CRM comercial; 129 el 12/11, `feat/avisos-por-canal` con `20261112_avisos_por_canal.sql`: los avisos también por correo y WhatsApp sembrado; 128 el 10/11, `feat/idiomas-desde-administracion` con `20261110_idiomas_del_servidor.sql`: los idiomas del servidor se eligen con un botón; 127 el 09/11, `feat/borrar-usuarios` con `20261109_acciones_sin_fk_usuario.sql`: la bitácora deja de colgar de `usuarios` para poder eliminarlos; 126 el 05/11, `feat/portugues-documentos` con `20261105_idioma_portugues.sql`, P3 del portugués: los dos CHECK de idioma aceptan `pt`; 125 el 04/11, `integra/idiomas` con `20261103_usuarios_idioma_preferido.sql`, IDIOMA-USUARIO: el idioma de la interfaz por persona; 124 el 03/11, con `20261103_idioma_documentos_por_instancia.sql`, ADR 0049: el idioma de los documentos de la instancia no se cambia; 123 el 02/11, con `20261102_moneda_inmutable_por_instancia.sql`, ADR 0048: la moneda de la instancia no se cambia; 122 el 29/10, con `20261029_propuestas_condiciones_vigencia_vendedor.sql`, PROP-COMPLETA; 121 con `20261029_campana_extensiones.sql`, EXT-CONTRATO; 120 el 27/10, la integracion de la v0.12.4: `20261023_contrato_versiones_firmadas.sql` y `20261026_reserva_estatus_por_omision.sql`, TENT-PROP; 118 el 22/10, con `20261022_comercial_negociacion.sql`, `_campana_horario_doohmain.sql` y `_pantallas_propias.sql`) | [[migraciones]] |
| ADR | **54** (`0001`–`0054`, medido el 04/12 con `recuentos.mjs` —aquí decía 52 con el 0053 ya escrito—; el 0054, del 04/12, el alta de una empresa nueva: camino B de punta a punta, la primera instalación sin aprobación, `update.sh --recrear`, respaldo diario y zona horaria en el alta, [[modelo-instancias-soberanas]]; el 0053, del 26/11, sin códigos de recuperación y el Dueño con contraseña; el 0052, del 19/11, Vallas: un módulo encima de `sitios` con reglas enchufables; el 0051, del 17/11, el CRM comercial: oportunidades encima de prospectos y propuestas; el 0050, del 05/11, devuelve `demo.space-os.io` como la DEMO en el droplet viejo de g500 y sustituye al 0024; el 0049, del 03/11, hace el idioma de los documentos —contrato y constancia— de la instancia e inmutable; el 0048, del 02/11, la moneda) | `docs/adr/` · [[decisiones]] |

> [!danger] 2026-11-05 · LO DE ABAJO YA NO MANDA: el ADR 0050 sustituye al 0024
> `demo.space-os.io` **no se elimina**: vuelve como **la DEMO**, servida por el
> droplet viejo de g500 (`142.93.113.106`), en `beta` y **con los datos de g500
> al 04/11 tal cual** (riesgo aceptado: datos reales de un cliente en una dirección
> pública). Decisión del dueño del 05/11, con dos hechos que el 0024 no tenía:
> una máquina libre tras la mudanza de g500 y el certificado de `prueba.` que
> caduca el 29/11 sin renovarse. Guía: `docs/evidencias/31-g500-viejo-como-demo-20261105.md`.
> El recuadro siguiente se conserva como historia.

> [!success] `demo.space-os.io` SE ELIMINARÁ — cerrado el 27/08 por el ADR 0024
> Ese nombre **no sirve más que para la demostración original** —la anterior al
> modelo de instancias— y **desaparece**. No se mueve al PADRE, no se le emite
> certificado y no se le busca máquina. La demostración de las instancias hijas
> será **una instancia hija de verdad**, la primera que nazca de `F5.7`.
>
> Con eso **`F4.3` queda sin objeto** y el plan v3 baja a **39 tareas con
> objeto**. Su certificado vence el **2026-10-26**, y eso pasa a ser su
> caducidad natural, no un plazo que obligue a nada.
>
> **Este punto giró SEIS veces en seis días** (ADR 0015 → 0016 → 0017 → 0020 →
> 0021 → 0024). Lo que costó caro no fue cambiar de idea: fue que las partes que
> **no** se decidían se rellenaran por deducción. El 0024 cierra los dos huecos
> que el 0021 dejaba abiertos —qué máquina lo sirve y qué pasa con su
> certificado—, así que **ya no se pregunta y no se infiere lo contrario**.

> [!warning] No confundas «90 endpoints» con «los 72 endpoints censados»
> El censo de validación de entrada del 26/08 (`721557d`, `e125dee`) revisó **72**
> route handlers: los que reciben cuerpo. Es un subconjunto, no el total. Un
> commit que diga «72 endpoints» habla de ese censo; el total de
> `app/api/**/route.ts` medido el **27/08** es **90**.
>
> **2026-10-05 · el 90 es historia:** el total medido hoy con
> `node scripts/recuentos.mjs` es **124** —la tabla de arriba—. La lección no
> cambia: «72» es un censo parcial y no se confunde con el total, sea cual sea
> el total del día.

## Antes de tocar nada

> [!warning] Lectura obligatoria para cualquier agente
> 1. [[AGENTES]] — el contrato de trabajo en paralelo
> 2. [[zonas-de-riesgo]] — qué es ROJO, AMARILLO y VERDE
> 3. [[tablero]] — qué zonas están tomadas ahora mismo

## Mapa

### 00 · Índice
- [[glosario]] — términos del dominio (predio, modalidad, divisor, candado…)
- [[preguntas-abiertas]] — lo que **no** se pudo determinar leyendo el código

### 01 · Arquitectura
- [[vision-general]] — diagrama de componentes y por qué hay una sola pista viva
- [[stack-y-dependencias]] — versiones reales y por qué están fijadas
- [[entorno-y-despliegue]] — local, CI (con e2e desde el 07/09), imagen del registro, `update.sh` por cron y el respaldo diario
- [[decisiones]] — los 42 ADR y las decisiones deducidas del código
- [[modelo-instancias-soberanas]] — una instancia por owner: avance de la corrección del 12/08, costos y calendario

### 02 · Backend
- [[02-Backend/_indice|Índice de Backend]] — mapa de la capa servidor
- [[api-endpoints]] — los endpoints con método, guard y módulo (124 medidos el 05/10; la cifra de su título es la de su última revisión)
- [[autenticacion-y-sesion]] — cookie, sesión, CSRF, permisos, reautenticación
- [[multi-tenancy-y-rls]] — cómo se aísla cada organización
- [[inventario-y-sitios]] — pantallas, modalidades, importación
- [[arrendadores-y-contratos]] — predios, contratos, rentas, firmas
- [[comercial-propuestas-campanas]] — propuestas, reservas, campañas
- [[02-Backend/rejilla-franja-y-temporada]] — ADR 0039 Fase 1: el precio pasa a ser `f(pantalla, unidad, franja, fecha)`; el congelado, y la franja en el CMS (desde el 22/10 viaja a DOOHmain al publicar; manual en otro CMS)
- [[02-Backend/descuento-por-volumen]] — ADR 0039 Fase 2: «compra 50 spots y pagas 40». La escala cuelga de la organización y los tramos son PLANOS; el volumen cuenta contra el tope (decisión abierta); el servidor resuelve el porcentaje, no el navegador
- [[02-Backend/codigo-promocional]] — ADR 0039 Fase 3: «usa este código y ten un 20 % adicional». La carrera del último uso la resuelve un `for update` sobre la fila del cupón; el canje se cuenta al APLICAR, no al aprobar; el cupón NO cuenta contra el tope (decisión abierta); y borrar el cupón no mueve una propuesta aprobada
- [[02-Backend/paquete-cerrado]] — ADR 0039 Fase 4: «estas cinco pantallas, prime, un mes: 180 000». El único escalón que SUSTITUYE el precio en vez de modificarlo; el reparto a prorrata cuadra al peso por el método del mayor resto; el paquete es precio final (ni volumen ni cupón salvo bandera, que nace apagada); sale con RAYA del reporte publicada vs neta; y borrar el paquete no mueve una propuesta aprobada
- [[02-Backend/roles-de-venta]] — ADR 0040: los CUATRO roles de venta y su matriz (**86 filas · 10 módulos · 8 roles**); `COMERCIAL` se retira DE USO y no del esquema —un valor de enum no se puede quitar—; **son DOS migraciones** porque un valor recién añadido no se puede usar en la transacción que lo añadió (medido en PostgreSQL 14.24); el módulo `precios`, que existe porque «cotizar» y «crear un cupón» eran el mismo permiso; y **los dos guards del Dueño**, con la carrera resuelta por un `for update` en UNA sola sentencia
- [[02-Backend/calculadora-de-spots]] — ADR 0043 (sustituye 1-3 del 0042): la calculadora cuenta como la calculadora HTML del dueño — la CANTIDAD (loop = ocupación de hoy + la línea, fracciones sumadas y un solo redondeo al final) y el PRECIO (tarifa mensual ÷ spots de un anunciante al mes); el servidor recalcula los dos y rechaza lo que no cuadre; el Roadblock compra el loop entero y su prima es solo de gerente
- [[02-Backend/captacion]] — CAP-01: la bitácora de captación. Prospectos de cliente, arrendador, predio o pantalla con sus etapas; el vendedor ve lo suyo y no se aprueba solo; al aprobar nace el registro real, y dos aprobaciones a la vez crean UNO
- [[02-Backend/vendedor-en-propuesta]] — el vendedor de una propuesta, y la octava dimensión de reportes
- [[02-Backend/conteo-campanas-por-dia]] — creadas y aprobadas por día y por vendedor (17/11); el vendedor ve solo lo suyo y el día se corta en la zona del negocio
- [[02-Backend/network-api]] — la API de Network (11/11): la nueva app consulta con `x-network-token` las pantallas con el switch encendido, ficha pública y días libres
- [[02-Backend/avisos-por-canal]] — los avisos de la campana también por correo (12/11): Resend o Brevo por `EMAIL_PROVEEDOR`, cada quien elige en Configuración → Avisos; WhatsApp sembrado; recuperar contraseña solo por correo
- [[02-Backend/tarifa-publicada-vs-neta]] — la séptima dimensión: tarifa publicada contra neta
- [[02-Backend/reportes-rentabilidad]] — el módulo de reportes de rentabilidad
- [[02-Backend/reportes-dimensiones]] — las cuatro dimensiones de rentabilidad
- [[02-Backend/reportes-por-razon-social]] — la sexta dimensión: `entidad`
- [[02-Backend/entidades-fiscales]] — las razones sociales del owner
- [[02-Backend/multi-entidad-en-uso]] — multi-entidad en uso
- [[02-Backend/energia-consumos]] — consumo de luz: la captura y la quinta dimensión
- [[02-Backend/recibos-cfe-pdf]] — subir el PDF del recibo de CFE
- [[02-Backend/cuestionario-bienvenida]] — el cuestionario de bienvenida
- [[operaciones-y-ot]] — órdenes de trabajo, evidencias, imprenta
- [[02-Backend/vallas]] — vallas (esqueleto, 19/11): cuadros, grupos y sus dos numeraciones, competencia de marcas y las reglas enchufables
- [[02-Backend/formatos-impreso-y-digital]] — estudio del 26/11 (sin hacer): formatos impresos y digitales que le faltan al inventario
- [[02-Backend/costo-real-de-ot]] — OT-COSTO-01: lo que de verdad costó cada visita, y que **SUSTITUYE** a la tarifa por tipo en vez de sumarse; `NULL` no es `0` y por eso la columna no lleva DEFAULT; la captura es una ruta propia con candado de dinero, no un campo de `cerrar`; y el reporte DICE cuántas visitas van medidas y cuántas estimadas — el único hueco del reporte que no se ve en la tabla. Trae el renombrado a **margen bruto** y dónde queda escrito que **bruto no es neto**
- [[finanzas-y-cobranza]] — facturación, candado, parcialidades
- [[integraciones-externas]] — DOOHmain, Space Eye, Spaces S3, Resend, Google
- [[infraestructura-servidor]] — pool, errores, folios, rate limit, subidas
- [[actualizaciones-instancia]] — ADR 0037: cada instancia elige si toma la versión nueva; el mapa de las cuatro piezas
- [[notas-de-version]] — las notas de cada versión (`apps/web/novedades.json`): se escriben en el mismo PR, `release.yml` no publica sin ellas, el Dueño las ve antes de instalar y todos una vez después

### 03 · Frontend
- [[03-Frontend/_indice|Índice de Frontend]] — mapa de la capa cliente
- [[shell-y-navegacion]] — layouts, sidebar, topbar, guards de UI
- [[acceso-y-sesion-ui]] — login, recuperar, autoregistro
- [[campos-ocultos-pantalla]] — campos del alta de pantalla que cada instancia oculta al instalarse (11/11)
- [[idiomas-es-en]] — la aplicación en español e inglés: cómo se detecta, cómo se cambia, y por qué el dinero no se mueve
- [[ingles-olas]] — el tablero de la traducción al inglés: olas, ramas, veredictos y lo que falta
- [[italiano-olas]] — el tablero de la versión en italiano: la ola 0, los lotes y las decisiones del dueño
- [[portugues-olas]] — el tablero de la versión en portugués (Brasil): la ola 0, la caída al español y los lotes propuestos
- [[modulos-internos]] — las pantallas del shell (eran 22 el 31/08; el recuento de hoy está en la propia nota)
- [[03-Frontend/pantalla-reportes]] — la pantalla de reportes de rentabilidad
- [[03-Frontend/dashboard-inicio]] — el Dashboard de inicio: de dónde sale cada número y quién lo ve
- [[03-Frontend/comercial-opex]] — Prospección, antes Comercial negociación (ruta `/comercial-opex`, en el grupo Inventario desde el 16/11): prospección de arrendadores. Funcional desde NEG-01 (22/10), encima de Captación: ficha, visibilidad, medidas, ubicación (buscador + pin; GPS pendiente), contactos, ofertas al dueño, competencia y notas
- [[paginas-publicas]] — portal, firma, propuesta compartible, OT móvil
- [[estado-y-data-fetching]] — React Query, zustand, el parche de `fetch`

### 04 · Datos
- [[esquema]] — diagrama ER y las tablas (57 medidas el 05/10)
- [[migraciones]] — las migraciones en orden (106 medidas el 05/10), y las trampas de orden
- [[04-Datos/semilla-de-demostracion]] — el guion de datos de la demo del 14/10

### 05 · Flujos
- [[flujo-login]] — del clic a la cookie
- [[flujo-recuperar-contrasena]] — el correo de «olvidé mi contraseña» y lo que falta para encenderlo (26/11)
- [[flujo-acceso-con-google]] — ADR 0012, desplegado y apagado
- [[flujo-propuesta-a-campana]] — el flujo principal del producto
- [[flujo-facturacion-y-cobranza]] — el candado y las parcialidades
- [[flujo-orden-de-trabajo]] — campo, evidencias y cierre

### 06 · Operación
- [[zonas-de-riesgo]] — ROJO / AMARILLO / VERDE con evidencia
- [[convenciones]] — cómo se escribe código y documentación aquí
- [[verificacion-de-produccion]] — comandos para comprobar qué corre de verdad
  en el droplet y qué hay en `spaces_prod` (sin ejecutar)
- [[respaldo-diario]] — el respaldo por reloj de cada instancia, y en qué se
  diferencia del que hace `update.sh` antes de migrar
- [[restaurar-un-respaldo-en-local]] — el camino de vuelta: qué hacer con un
  `.dump` una vez lo tienes

### 07 · Agentes
- [[AGENTES]] — particionado, claims, ramas, conflictos
- [[tablero]] — estado vivo de las zonas
- [[ejecucion-plan-v3]] — estado vivo de la ejecución del plan v3, tarea por tarea
- [[auditoria-f3-9-y-m3]] — **ROJO (20/08)**: la contraseña sale al bucket de logs
  cuando el `=` de la consulta va percent-encoded
- [[auditoria-cuatro-rojo-20260820]] — auditoría de los cuatro ROJO del 20/08
- [[_plantilla-diaria]] — plantilla del diario
- [[07-Agentes/diario/2026-12-18]] — **última entrada**: v0.12.22 fusionada (PR #128) y la etiqueta corregida; ejemplos EJV- de vallas digitales e imágenes partidas para la DEMO, probados en local y Chrome
- [[07-Agentes/diario/2026-12-17]] — vallas en pantallas digitales — se comparten por spots, cada valla con su pantalla de DOOHmain, precio proporcional, plano por spots; probado en Chrome. Rama `feat/vallas-digitales` sin empujar
- [[07-Agentes/diario/2026-12-11]] — OutdoorStore (209.38.128.7, `os.space-os.io`), el primer outdoor, con acceso con Google usando el mismo cliente OAuth que g500
- [[07-Agentes/diario/2026-11-30]] — avisos de Space Eye que no llegan por correo (se configuran en su propio panel, no en SPACE OS) y las vallas en la API de Network, diseñadas sin código ([[02-Backend/network-api]])
- [[07-Agentes/diario/2026-11-26]] — el dominio del correo será el del correo que dejó el dueño, aplazado; planos de las vallas recorridos en local (3421) para acordar la vista, con la duda de la escala; estudio de formatos impresos y digitales ([[02-Backend/formatos-impreso-y-digital]])
- [[07-Agentes/diario/2026-11-25]] — correo por Resend encendido en la DEMO y en g500 (una sola clave, remitente de pruebas `onboarding@resend.dev` hasta verificar dominio); `docker restart` no relee `app.env`, hay que recrear el contenedor
- [[07-Agentes/diario/2026-11-19]] — recorrido en Chrome de `integra/18-11`; el creativo del cliente va solo a la pantalla que eligió (decisión del dueño, `fix/envio-cliente-solo-su-pantalla`); imprentas con sus requisitos y la proporción en la liga, recorridos sobre `spaces_hoy`
- [[2026-11-17]] — el CRM comercial decidido (ADR 0051: oportunidades encima de prospectos CLIENTE y propuestas, historial campo por campo) y sus cuatro fases: la lista por cliente, las oportunidades en la base y la API, el historial por trigger con cada vendedor viendo lo suyo, y la pantalla `/crm` con embudo y ficha; después, el cotejo con y sin IVA (la tasa de cada cliente) y la probabilidad de cierre quitada por el dueño; en `feat/crm-comercial` sin empujar
- [[2026-11-13]] — qué falta para llevar todo a `main` (v0.12.10 ya fusionada), DASH-ALINEADO (el Dashboard sin huecos) la `integra/v0-12-11` con el Dashboard, el menú y los avisos por correo, sin la paleta (ya en `main`), y DASH-EDITAR, «Personalizar» sobre el propio tablero, en `feat/personalizar-dashboard`
- [[2026-11-12]] — la etiqueta `v0.12.10` quedó en el commit de la v0.12.9 (el PR no estaba fusionado); AVISOS-CANAL (avisos por correo con Resend o Brevo, WhatsApp sembrado, contraseña solo por correo) en `feat/avisos-por-canal`; y el rol del Dueño inmutable, «Personalizar» en el Dashboard y el menú en cascada en `feat/dueno-dashboard-menu`. Las dos sin empujar
- [[2026-11-11]] — la API de Network para la app nueva, eliminar usuarios solo Dueño/Administrador, los campos del alta de pantalla por instancia (al instalar) y la matriz de permisos editable por el Dueño; rama `feat/network-api-y-borrado` sin empujar
- [[2026-11-06]] — la v0.12.8 integrada (idioma en la barra + Space Eyes de Jose, sin empujar); la guía 31 corrida, la DEMO sirve en `demo.space-os.io` desde el droplet viejo de g500 (con las llaves de g500 salvo DOOHmain)
- [[2026-11-05]] — las notas de versión en inglés e italiano, B82 (cambiar de idioma con un diálogo de cifras abierto) y la rama `verificacion`, todas las ramas juntas antes de `main`
- [[2026-11-04]] — el pulido final del italiano (B69, B72, la paginación y el barrido global del HTML italiano)
- [[2026-11-03]] — el inglés terminado (olas 5–7), las e2e que caían por la tarde, la demo sembrada en DEMO, la semilla completa, el PDF para socios y el arranque del italiano con el idioma de la instancia para los contratos
- [[2026-10-29]] — DOOHmain probado contra una pantalla real (pausa, estado, historial, reemplazo), sus dos defectos de estatus, y PROP-COMPLETA integrada en la v0.12.5
- [[2026-10-07]] — las cinco ramas del 06/10 en `main`, los cambios de contrato antes de firmar, las licencias de Space Eyes para José y las notas de `v0.10.0`
- [[2026-10-06]] — seis ramas esperando al dueño (invitación, finanzas por periodo, tablero de propuestas, Space Eyes, slots libres, descuento 0.00) y el entorno local de pruebas
- [[2026-10-05]] — auditoría de la bóveda, cuatro riesgos y la bóveda al día para el 14/10
- [[2026-10-02]] — el registro lleno y el PADRE en blanco
- [[2026-10-01]] — lo publicado, las dos minas del PADRE y las digitales que se reservaban como fijas
- [[2026-09-30]] — el diario conjunto del 29 y el 30 de septiembre
- [[2026-09-18]] · [[2026-09-17]] · [[2026-09-15]] · [[2026-09-14]] ·
  [[2026-09-11]] — las entradas de mediados de septiembre (enlazadas desde el
  MOC el 05/10: antes solo se llegaba a ellas en dos saltos)
- [[2026-09-09]] — el alta completa desde el panel, de punta a punta y por primera vez
- [[2026-09-08]] — el candado del ADR 0028 encerró al PADRE
- [[2026-09-07]] — el ejecutor de altas arranca, y falla en el sitio previsto
- [[2026-09-04]] — F5.6 cerrada, y el panel de flota nace con dos ADR
- [[2026-09-03]] — la tarjeta de F5.6 no cerraba F5.6
- [[2026-09-02]] — DEMO pasa a ser una instancia (F3.5), y
  F2.4 resulta que llevaba un día cerrada EN FALSO
- [[2026-08-31]] — el registry existe, F2.3 cerrada
- [[2026-08-27]] —: la CSP en modo reporte destapa que la pista
  archivada seguía ejecutándose en producción; se retiran nueve rutas
- [[2026-08-25]] — el PADRE nunca había hablado con su base,
  y cuatro documentos lo daban por vivo
- [[2026-08-24]] — la Fase 4 se queda sin su objeto… y la misma tarde se
  desmiente: el acceso al droplet viejo **nunca se perdió**
- [[2026-08-21]] — el droplet PADRE en pie, y los siete
  defectos que solo aparecen corriendo el procedimiento en un servidor real
- [[2026-08-20]] — los tres ROJO del re-ensayo de la Fase 4, cerrados; el
  catálogo de permisos completo y la contraseña del Dueño
- [[2026-08-19]] — la fuga de credenciales cerrada al cuarto intento, la Fase 4
  ensayada, y «las bases son de pruebas»
- [[2026-08-18]] — turno nocturno de guardia: F3.4 ensayada, F3.8, F3.7 y la poda;
  F3.9 en dos ciclos
- [[2026-08-17]] — el runner de migraciones en tres ciclos, T-04, F3.3, el
  workflow de release y `update.sh`
- [[2026-08-14]] — expedientes de evidencia, Fase 2 y el registro cerrado en toda la flota
- [[2026-08-13]] — entra el plan v3 con sus tres agentes; Fase 1 cerrada en local
- [[2026-08-12]] — nace el plan del servidor padre
- [[2026-08-11]] — el menú lateral cuenta el proceso
- [[2026-08-10]] — despliegues del día + V2-01
- [[2026-08-07]] — creación de la bóveda y la tarde de Google

### 00 · Inventario
- [[inventario-2026-08-11]] — base de los primeros manuales
- [[inventario-2026-09-15]] — el inventario del 15/09, base del manual técnico vigente

### 08 · Manuales
Llevan fecha en el nombre: cada corrida escribe uno nuevo en vez de pisar el
anterior. **Queda SOLO el último de cada clase** — los cuatro anteriores se
retiraron el 24/09, y siguen en el historial de git para quien los necesite.
- [[manual-tecnico-2026-09-15]] — entrada para un dev nuevo: arquitectura, datos, API,
  entornos, despliegue y operación. 31 pendientes al cierre
- [[manual-usuario-2026-09-18]] — **el vigente**. Para quien usa la aplicación sin saber
  programar, ordenado por tarea y con los controles nombrados por su rótulo real.
  **Desde el 05/10 lleva arriba la lista de secciones que ya no corresponden**
  (recibo de luz, novedades, todo lo posterior al 28/09); el técnico, igual.

> [!warning] Esta lista decía que el vigente era el del **25/08**
> Y era falso: existían el del 15/09 y el del 18/09 cuando se escribió eso. Un
> índice que nombra «el vigente» y se queda corto es peor que no nombrarlo, porque
> quien lo lee deja de comprobar. Corregido el 24/09 al retirar los antiguos.

> [!tip] Esta bóveda caduca
> Última validación contra el código: **31/08/2026**. El procedimiento para
> repetirla (cuatro chequeos y sus cuatro trampas) está en [[convenciones]].
> Lo medido ese día: **90** route handlers, **75** migraciones, **39** tablas,
> **24** ADR, **22** pantallas del shell, **127 archivos en `app/`** y **67
> componentes**; **804 enlaces internos, 0 rotos, 0 huérfanas** sobre **57**
> notas, y **0 líneas citadas fuera de rango**.
>
> (Eran 753 el 28/08. La subida es de esta misma revisión: la lista de abajo
> enlaza una por una las notas revalidadas, y eso son ~30 enlaces nuevos.)
>
> Respecto del **28/08** se movieron las migraciones (74 → **75**, por
> `20260828_reautenticacion_por_defecto.sql`) y desapareció
> `.github/workflows/deploy.yml` (F3.6). Endpoints, tablas y ADR siguen igual.

> [!important] 2026-10-05 · las cifras del recuadro de arriba son HISTORIA
> El recuadro conserva lo medido el 31/08 (90 · 75 · 39 · 24 · 804 sobre 57) y
> se deja así a propósito: es el registro de aquella validación. **Hoy**,
> con `node scripts/recuentos.mjs` sobre la rama
> `integra/riesgos-presentacion-14-oct`: **124** endpoints, **57** tablas,
> **106** migraciones, **42** ADR, **100** notas, **1287** enlaces internos,
> **2** wikilinks rotos (los dos a ADR, que viven en `docs/`) y **0** huérfanas
> —medido ANTES de esta revisión, que añade enlaces al MOC—. Al cerrarla, el
> script daba **1432** enlaces, **2** rotos (los mismos) y **0** huérfanas, con
> otras cuatro revisiones de la bóveda en curso en el mismo árbol: la cifra
> buena es la que dé el script cuando lo corras tú, no este párrafo.
>
> Revalidadas contra el código el 05/10, nota a nota: este MOC, [[glosario]],
> [[preguntas-abiertas]], [[vision-general]], [[stack-y-dependencias]],
> [[entorno-y-despliegue]], [[decisiones]] y [[modelo-instancias-soberanas]].
> Los dos manuales recibieron un aviso de caducidad arriba y **conservan su
> fecha**: son fotografías.
>
> Y se corrigió un nombre que este MOC llevaba mal desde el 31/08: DEMO es
> **`prueba.space-os.io`**, en singular (`infra/nginx/space-os.io.conf:288`).
> Además, el mapa no enlazaba **28 notas** que ya existían (las de reportes,
> multi-entidad, energía, CFE, OPEX, el inventario del 15/09 y catorce entradas
> del diario): no eran huérfanas —otras notas las enlazaban—, pero rompían la
> promesa de «cualquier nota en un salto». Ya están arriba.

> [!warning] Qué se revalidó el 31/08 y qué NO — la lista, para que nadie la suponga
> No todas las notas se comprobaron igual, y la diferencia importa más que el
> número de arriba.
>
> **Revalidadas contra el código, nota a nota (17):** [[MOC-Proyecto]] ·
> [[glosario]] · [[preguntas-abiertas]] · [[inventario-2026-08-11]] (solo su
> aviso de caducidad) · [[stack-y-dependencias]] · [[entorno-y-despliegue]] ·
> [[modelo-instancias-soberanas]] · [[infraestructura-servidor]] ·
> [[integraciones-externas]] · [[finanzas-y-cobranza]] · [[operaciones-y-ot]] ·
> [[03-Frontend/_indice|Índice de Frontend]] · [[paginas-publicas]] ·
> [[estado-y-data-fetching]] · [[migraciones]] · [[flujo-login]] ·
> [[flujo-acceso-con-google]] · [[AGENTES]] · [[manual-tecnico-2026-09-15]] (con aviso).
>
> **Solo con los cuatro chequeos mecánicos, sin releer su contenido contra el
> código (8):** [[inventario-y-sitios]] · [[arrendadores-y-contratos]] ·
> [[comercial-propuestas-campanas]] · [[shell-y-navegacion]] ·
> [[acceso-y-sesion-ui]] · [[flujo-orden-de-trabajo]] ·
> [[flujo-facturacion-y-cobranza]] · [[flujo-propuesta-a-campana]].
>
> **Sus citas resuelven y ninguna línea se salió de rango**, así que no hay nada
> roto que se pueda medir. Lo que no se comprobó es lo que ningún script detecta:
> que describan correctamente algo **que ya se decidió de otra forma**. Por eso
> **conservan su fecha vieja (07 al 14 de agosto) a propósito** — ponerles la de
> hoy sería justo el fallo que [[AGENTES]] describe: una nota caducada con fecha
> nueva se cree.
>
> Son notas de dominio (inventario, arrendadores, comercial, shell), que es la
> parte que menos movieron los cambios de infraestructura del 27 al 31. Es una
> apuesta razonable, no una comprobación.

## Advertencia sobre la documentación existente

`README.md` en la raíz **está desactualizado**: describe un backend Fastify
(`apps/api`), rutas `/var/www/spaces-dooh` y despliegue automático en cada push.
Nada de eso es cierto hoy — ver [[vision-general]] y [[entorno-y-despliegue]].
