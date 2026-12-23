---
tipo: datos
estado: verificado
actualizado: 2026-12-17
tags: [datos, migraciones, despliegue, rojo]
archivos:
  - db/migrations/20261126_vallas_tarifa_catorcenal.sql
  - db/migrations/20261127_propuestas_bonificacion.sql
  - db/migrations/20261128_sitio_excepciones.sql
  - db/migrations/20261126_vallas_silencio.sql
  - db/migrations/20261126_vallas_venta_por_valla.sql
  - db/migrations/20261130_vallas_corte_de_imagen.sql
  - db/migrations/20261201_impresion_encuadre_vallas.sql
  - db/migrations/20261217_vallas_pantalla_doohmain.sql
  - db/migrations/20261201_cambios_de_arte.sql
  - db/migrations/20261120_z_creatividades_origen.sql
  - db/migrations/
  - db/schema.sql
  - db/semilla-desarrollo.sql
  - scripts/migrar.mjs
  - scripts/migrar.test.ts
  - apps/web/lib/test/db-e2e.ts
  - apps/web/lib/test/migraciones.e2e.test.ts
  - apps/web/lib/test/reaplicacion.e2e.test.ts
  - apps/web/lib/test/permisos-semilla.e2e.test.ts
  - db/migrations/20260805_objetos_solo_en_prod.sql
  - db/migrations/20260819_semilla_rol_permisos.sql
  - db/migrations/20260820_grants_rol_app.sql
  - db/migrations/20260820_catalogo_permisos_completo.sql
  - db/migrations/20260824_grants_tablas_futuras.sql
  - db/migrations/20260825_sesion_metodo.sql
  - db/migrations/20260826_clientes_rfc_unico.sql
  - db/migrations/20260828_reautenticacion_por_defecto.sql
  - db/migrations/20260910_pais_sin_default.sql
  - db/migrations/20260917_costos_ot_por_tipo.sql
  - db/migrations/20260917_entidades_fiscales.sql
  - db/migrations/20260921_corrige_acentos_catalogo_roles_entidad.sql
  - db/migrations/20260921_actualizaciones_instancia.sql
  - db/migrations/20260923_tickets.sql
  - db/migrations/20260928_tope_descuento_propuestas.sql
  - db/migrations/20261001_almacen_datos_por_tipo.sql
  - db/migrations/20260928_descuento_por_volumen.sql
  - db/migrations/20260928_codigo_promocional.sql
  - db/migrations/20260928_paquete_cerrado.sql
  - db/migrations/20260928_rejilla_franja_temporada.sql
  - db/migrations/20260928_vendedor_en_propuesta.sql
  - db/migrations/20260929_costo_real_ot.sql
  - db/migrations/20260929_roles_de_venta_enum.sql
  - db/migrations/20260929_roles_de_venta_matriz.sql
  - db/migrations/20260929_roles_operaciones_costear.sql
  - db/migrations/20260930_captacion.sql
  - db/migrations/20261002_franja_programada_campana.sql
  - db/migrations/20261003_codigo_aprobacion.sql
  - db/migrations/20261004_pantallas_digitales_importadas.sql
  - db/migrations/20261005_notas_de_version.sql
  - db/migrations/20261006_precio_ajustado_por_gerente.sql
  - db/migrations/20261007_calculadora_spots.sql
  - db/migrations/20261019_cobranza_abono_comprobante.sql
  - db/migrations/20261021_notificaciones_por_usuario.sql
  - db/migrations/20261022_comercial_negociacion.sql
  - db/migrations/20261022_campana_horario_doohmain.sql
  - db/migrations/20261022_pantallas_propias.sql
  - db/migrations/20261102_moneda_inmutable_por_instancia.sql
  - db/migrations/20261029_propuestas_condiciones_vigencia_vendedor.sql
  - db/migrations/20261029_campana_extensiones.sql
  - db/migrations/20261026_reserva_estatus_por_omision.sql
  - db/migrations/20261112_avisos_por_canal.sql
  - db/migrations/20261117_propuesta_imprenta_visible.sql
  - db/migrations/20261118_envios_creativo_cliente.sql
  - db/migrations/20261118_imprentas_y_requisitos.sql
  - db/migrations/20261119_vallas_esqueleto.sql
  - db/migrations/20261119_vallas_sembrar_competencia_por_omision.sql
  - db/migrations/20261120_propuestas_marca.sql
  - db/migrations/20261120_vallas_esquina.sql
  - db/migrations/20261023_contrato_versiones_firmadas.sql
---

# Migraciones

> [!important] 2026-10-05 · puesta al día — ninguna de las de abajo está ya «sin fusionar»
> Medido hoy con `node scripts/recuentos.mjs` sobre el árbol de
> `integra/riesgos-presentacion-14-oct` (salida de `main` en `09c65ca2`):
> **151 migraciones y 82 tablas** (17/12, `feat/vallas-digitales` con `20261217_vallas_pantalla_doohmain.sql`, VALLAS-DIGITALES: una columna, ninguna tabla; medido con `recuentos.mjs`).
> **150 migraciones y 82 tablas** (07/12, `feat/cambio-programado-rojo` con `20261207_cambios_creativo_programados.sql`: la tabla `cambios_creativo_programados`; medido con `recuentos.mjs`).
> **149 migraciones y 81 tablas** (02/12, `integra/vallas-02-12`: entran a `main` la tarifa por catorcena, la bonificación y las excepciones por sitio del 26/11; medido con `recuentos.mjs`).
> **146 migraciones y 80 tablas** (01/12, `feat/cambio-de-arte` con `20261201_cambios_de_arte.sql`, CAMBIO-ARTE: `campana_cambios_arte` y `creatividad_versiones`; medido con `recuentos.mjs`).
> **145 migraciones y 78 tablas** (01/12, `feat/imprenta-encuadre-vallas` con `20261201_impresion_encuadre_vallas.sql`, VALLAS-ENCUADRE: una columna, ninguna tabla; medido con `recuentos.mjs`).
> **144 migraciones y 78 tablas** (30/11, `feat/vallas-corte-imagen` con `20261130_vallas_corte_de_imagen.sql`, VALLAS-CORTE: dos columnas, ninguna tabla; medido con `recuentos.mjs`).
> **144 migraciones y 78 tablas** (26/11, rama `feat/vallas-catorcenas` con `20261126_vallas_tarifa_catorcenal.sql` —`vallas.tarifa_catorcenal` y `vallas_grupos.tarifa_catorcenal`—, VALLAS-CATORCENA; medido con `recuentos.mjs`).
> **144 migraciones y 78 tablas** (26/11, rama `feat/bonificacion` con `20261127_propuestas_bonificacion.sql` —`propuestas.bonifica_campana_id`—; medido con `recuentos.mjs`. Ojo: la rama `feat/vallas-catorcenas` también da 144 con OTRA migración; juntas serán 145).
> **144 migraciones y 79 tablas** (26/11, rama `feat/excepciones-sitio` con `20261128_sitio_excepciones.sql` —la tabla `sitio_excepciones`—; medido con `recuentos.mjs`. Ojo: `feat/vallas-catorcenas` y `feat/bonificacion` también dan 144 cada una con OTRA migración; las tres juntas serán 146).
> **143 migraciones y 78 tablas** (26/11, `feat/vallas-venta-por-valla` con `20261126_vallas_silencio.sql` —una columna— y `20261126_vallas_venta_por_valla.sql` —dos columnas de tarifa y las tablas `propuesta_item_vallas` y `reserva_vallas`—, VALLAS-VENTA; medido con `recuentos.mjs`).
> **141 migraciones y 76 tablas** (20/11, `feat/creativo-origen` con `20261120_z_creatividades_origen.sql`, CREA-ORIGEN: tres columnas en `creatividades`, ninguna tabla; medido con `recuentos.mjs`).
> **140 migraciones y 76 tablas** (20/11, `main` con `20261120_vallas_esquina.sql` y `20261120_impresion_fecha_especial.sql` juntas).
> **139 migraciones y 76 tablas** (20/11, `feat/vallas-esquinas` con `20261120_vallas_esquina.sql`: una columna y un CHECK, ninguna tabla) (20/11, 138 y 76, `feat/propuesta-marca-competencia` con `20261120_propuestas_marca.sql`: una columna, ninguna tabla) (19/11, 137 y 76, `feat/vallas-decisiones` con `20261119_vallas_sembrar_competencia_por_omision.sql`: solo filas, ninguna tabla) (19/11, 136 y 76, `feat/vallas-esqueleto` con `20261119_vallas_esqueleto.sql`: crea `vallas`, `vallas_grupos` y `competencia_categorias`) (19/11, 135 y 73, `feat/imprentas-y-proporcion` con `20261118_imprentas_y_requisitos.sql`: crea `imprentas`, IMP-REQ) (18/11, 134 y 72, `integra/18-11` con `20261118_envios_creativo_cliente.sql`: crea `envios_creativo_cliente`, ENVIO-CLIENTE) (18/11, 133 y 71, `integra/18-11` con `20261118_idiomas_servidor_sin_espanol_obligatorio.sql`: solo cambia un CHECK, ninguna tabla) (17/11, 132, `integra/17-11`: las del CRM y `20261117_propuesta_imprenta_visible.sql`) (17/11, 131, `feat/crm-comercial` con `20261117_propuesta_cambios_por_trigger.sql`: el historial de propuestas por trigger, sin tablas) (17/11, 130, con `20261117_crm_oportunidades.sql`: las tres tablas del CRM comercial, ADR 0051) (12/11, 129 y 68, `feat/avisos-por-canal` con `20261112_avisos_por_canal.sql`: crea `avisos_usuario` y la columna `usuarios.telefono_whatsapp`) (09/11, 127, `feat/borrar-usuarios` con `20261109_acciones_sin_fk_usuario.sql`: ninguna tabla ni columna, solo quita una FK) (05/11, 126, `feat/portugues-documentos` con `20261105_idioma_portugues.sql` de P3 del portugués: ninguna columna ni tabla, solo los dos CHECK) (04/11, 125, `integra/idiomas` con `20261103_usuarios_idioma_preferido.sql` de IDIOMA-USUARIO, una columna y ninguna tabla) (03/11, 124, con `20261103_idioma_documentos_por_instancia.sql`, una columna y ninguna tabla) (02/11, 123, con `20261102_moneda_inmutable_por_instancia.sql`, ninguna tabla) (29/10, 122, con `20261029_propuestas_condiciones_vigencia_vendedor.sql`, cinco columnas y ninguna tabla) (29/10, 121, con `20261029_campana_extensiones.sql`, que crea `campana_extensiones`) (22/10, 117 y 64, con `20261022_campana_horario_doohmain.sql`, tres columnas en `campanas`) (22/10, 116 y 64, con `20261022_comercial_negociacion.sql`, que crea las cuatro tablas de Comercial negociación) (21/10, 115 y 60, con `20261021_notificaciones_por_usuario.sql`, que crea `notificaciones_usuario`: esta vez el 60 es una tabla de verdad) (19/10, 114 y 59, con `20261019_cobranza_abono_comprobante.sql`; antes 113) —el «60» que decía aquí el 13/10 era falso:
> **139 migraciones y 76 tablas** (20/11, `feat/flujo-creativo-impresion` con `20261120_impresion_fecha_especial.sql`: una columna, ninguna tabla) (20/11, 138 y 76, `feat/propuesta-marca-competencia` con `20261120_propuestas_marca.sql`: una columna, ninguna tabla) (19/11, 137 y 76, `feat/vallas-decisiones` con `20261119_vallas_sembrar_competencia_por_omision.sql`: solo filas, ninguna tabla) (19/11, 136 y 76, `feat/vallas-esqueleto` con `20261119_vallas_esqueleto.sql`: crea `vallas`, `vallas_grupos` y `competencia_categorias`) (19/11, 135 y 73, `feat/imprentas-y-proporcion` con `20261118_imprentas_y_requisitos.sql`: crea `imprentas`, IMP-REQ) (18/11, 134 y 72, `integra/18-11` con `20261118_envios_creativo_cliente.sql`: crea `envios_creativo_cliente`, ENVIO-CLIENTE) (18/11, 133 y 71, `integra/18-11` con `20261118_idiomas_servidor_sin_espanol_obligatorio.sql`: solo cambia un CHECK, ninguna tabla) (17/11, 132, `integra/17-11`: las del CRM y `20261117_propuesta_imprenta_visible.sql`) (17/11, 131, `feat/crm-comercial` con `20261117_propuesta_cambios_por_trigger.sql`: el historial de propuestas por trigger, sin tablas) (17/11, 130, con `20261117_crm_oportunidades.sql`: las tres tablas del CRM comercial, ADR 0051) (12/11, 129 y 68, `feat/avisos-por-canal` con `20261112_avisos_por_canal.sql`: crea `avisos_usuario` y la columna `usuarios.telefono_whatsapp`) (09/11, 127, `feat/borrar-usuarios` con `20261109_acciones_sin_fk_usuario.sql`: ninguna tabla ni columna, solo quita una FK) (05/11, 126, `feat/portugues-documentos` con `20261105_idioma_portugues.sql` de P3 del portugués: ninguna columna ni tabla, solo los dos CHECK) (04/11, 125, `integra/idiomas` con `20261103_usuarios_idioma_preferido.sql` de IDIOMA-USUARIO, una columna y ninguna tabla) (03/11, 124, con `20261103_idioma_documentos_por_instancia.sql`, una columna y ninguna tabla) (02/11, 123, con `20261102_moneda_inmutable_por_instancia.sql`, ninguna tabla) (29/10, 122, con `20261029_propuestas_condiciones_vigencia_vendedor.sql`, cinco columnas y ninguna tabla) (29/10, 121, con `20261029_campana_extensiones.sql`, que crea `campana_extensiones`) (22/10, 117 y 64, con `20261022_campana_horario_doohmain.sql`, tres columnas en `campanas`) (22/10, 116 y 64, con `20261022_comercial_negociacion.sql`, que crea las cuatro tablas de Comercial negociación) (21/10, 115 y 60, con `20261021_notificaciones_por_usuario.sql`, que crea `notificaciones_usuario`: esta vez el 60 es una tabla de verdad) (19/10, 114 y 59, con `20261019_cobranza_abono_comprobante.sql`; antes 113) —el «60» que decía aquí el 13/10 era falso:
> `recuentos.mjs` contaba como tabla la palabra `if` de un comentario de
> `20261013_doohmain_seguimiento_unicas.sql`; corregido el 14/10 quitando los
> comentarios antes de medir— (13/10, con `20261013_sitios_pantalla_doohmain.sql`; antes 112) (13/10, con `20261013_doohmain_seguimiento_unicas.sql`; antes 111) (12/10, con `20261012_razon_social_principal.sql`; antes 110) (07/10, con `20261011_contrato_cambios_solo_insercion.sql`; antes 109) (07/10, con `20261010_contrato_cambios.sql`; antes 108 y 58) (06/10, con `20261009_propuestas_fechas_estatus.sql`; antes 107) (06/10, con `20261008_cobranza_abonos.sql`). Es el recuento vigente; los de los recuadros
> de abajo (92/52 del 28/09, 94, 99…) son fotos de su día y se dejan como tales.
>
> Lo que los recuadros dicen «sin fusionar» o «pendiente», con el commit de
> `main` donde aterrizó (`git log --first-parent`):
>
> | Migración | Decía | Entró en `main` |
> |---|---|---|
> | `20261217_vallas_pantalla_doohmain.sql` | rama `feat/vallas-digitales` (VALLAS-DIGITALES), **aprobada por el dueño SOLO para local el 17/12** (ROJO R3), aplicada a `spaces_hoy` con `apply-migration.mjs`; servidores pendiente | **Sin publicar.** `vallas.doohmain_pantalla`: cada valla digital es su propia pantalla de DOOHmain. Ver [[02-Backend/vallas]] § Vallas digitales |
> | `20261207_cambios_creativo_programados.sql` | rama `feat/cambio-programado-rojo`, **aprobada por el dueño el 07/12** (ROJO R3) | **Sin publicar.** La tabla `cambios_creativo_programados`, ver [[02-Backend/cambio-de-creativo-programado]] |
> | `20261201_cambios_de_arte.sql` | rama `feat/cambio-de-arte` (CAMBIO-ARTE), **aprobada por el dueño para local el 01/12** (ROJO R3), aplicada a `spaces_hoy`; servidores pendiente | **Sin publicar.** Dos columnas en `propuestas` y las tablas `campana_cambios_arte` y `creatividad_versiones`. Ver la sección de abajo |
> | `20261201_impresion_encuadre_vallas.sql` | rama `feat/imprenta-encuadre-vallas` (VALLAS-ENCUADRE), **aprobada por el dueño para local el 01/12** (ROJO R3), aplicada a `spaces_hoy`; servidores pendiente | **Sin publicar.** `ordenes_impresion.encuadre_vallas`: qué pedazo de la imagen va en cada valla. Ver la sección de abajo |
> | `20261130_vallas_corte_de_imagen.sql` | rama `feat/vallas-corte-imagen` (VALLAS-CORTE), **aprobada por el dueño el 30/11** (ROJO R3), aplicada a `spaces_hoy`; servidores pendiente | **Sin publicar.** `vallas.hueco_cm` y `reserva_vallas.imagen_tramo`: una imagen partida en varias vallas. Ver la sección de abajo |
> | `20261126_vallas_tarifa_catorcenal.sql` | rama `feat/vallas-catorcenas` (VALLAS-CATORCENA), **aprobada por el dueño para LOCAL el 26/11** (ROJO R3 + R4); servidores pendiente | **Sin publicar** (fusionada el 02/12). Tarifa por catorcena de valla y de grupo. Ojo con el orden: corre ANTES que `20261126_vallas_venta_por_valla.sql` (`t` < `v`) y no depende de ella |
> | `20261127_propuestas_bonificacion.sql` | rama `feat/bonificacion` (BONIFICACION), **aprobada por el dueño para LOCAL el 26/11** (ROJO R3 + R4); servidores pendiente | **Sin publicar** (fusionada el 02/12). La liga de una propuesta a la campaña pagada que bonifica |
> | `20261128_sitio_excepciones.sql` | rama `feat/excepciones-sitio` (SITIO-EXCEPCIONES), **aprobada por el dueño para LOCAL el 26/11** (ROJO R3 + R4); servidores pendiente | **Sin publicar** (fusionada el 02/12). Lo que un sitio tiene permitido por excepción |
> | `20261126_vallas_venta_por_valla.sql` | rama `feat/vallas-venta-por-valla` (VALLAS-VENTA), **aprobada por el dueño para LOCAL el 26/11** (ROJO R3 + R4); servidores pendiente | **Sin publicar.** Tarifas de valla y de grupo, y qué vallas vende un renglón y ocupa una reserva. Ver la sección de abajo |
> | `20261126_vallas_silencio.sql` | rama `feat/vallas-venta-por-valla`, **aprobada por el dueño para LOCAL el 26/11** (ROJO R3); servidores pendiente | **Sin publicar.** La columna `vallas.silencio` (hueco de la pared). Ver la sección de abajo |
> | `20261120_z_creatividades_origen.sql` | rama `feat/creativo-origen` (CREA-ORIGEN), **aprobada por el dueño para LOCAL el 20/11** (ROJO R3); servidores pendiente | **Sin publicar.** Quién subió cada creativo: `creatividades.origen`, `subido_por` y `subido_por_nombre`. Ver la sección de abajo |
> | `20261120_impresion_fecha_especial.sql` | rama `feat/flujo-creativo-impresion` (FLUJO-CREA), **aprobada por el dueño para LOCAL el 20/11** (ROJO R3); servidores pendiente | **Sin publicar.** La columna `ordenes_impresion.fecha_especial`. Ver la sección de abajo |
> | `20261120_vallas_esquina.sql` | rama `feat/vallas-esquinas`, **aprobada por el dueño para LOCAL el 20/11** (ROJO R3); servidores pendiente | **Sin publicar.** La columna `vallas.dobla` (esquinas). Ver la sección de abajo |
> | `20261120_propuestas_marca.sql` | rama `feat/propuesta-marca-competencia`, **aprobada por el dueño para LOCAL el 20/11** (ROJO R3); servidores pendiente | **Sin publicar.** La columna `propuestas.marca`. Ver la sección de abajo |
> | `20261119_vallas_sembrar_competencia_por_omision.sql` | rama `feat/vallas-decisiones`, **aprobada por el dueño para LOCAL el 19/11** (ROJO R3 + R2); servidores pendiente | **Sin publicar.** Siembra las 12 categorías de competencia por omisión en cada organización existente. Ver la sección de abajo |
> | `20261119_vallas_esqueleto.sql` | rama `feat/vallas-esqueleto` (ADR 0052), aprobada para LOCAL (`spaces_hoy`) el 19/11 (ROJO R3 + R2) | **Sin publicar.** Crea `vallas`, `vallas_grupos` y `competencia_categorias`. Ver [[02-Backend/vallas]] |
> | `20261118_imprentas_y_requisitos.sql` | rama `feat/imprentas-y-proporcion` (IMP-REQ, opción B), **aprobada por el dueño el 18/11** (ROJO R3 + R2) | **Sin publicar.** Crea `imprentas`, `config_negocio.requisitos_impresion` y `ordenes_impresion.imprenta_id` con FK compuesta. Ver la sección de abajo |
> | `20261118_envios_creativo_cliente.sql` | rama `integra/18-11` (ENVIO-CLIENTE), **aprobada por el dueño el 18/11** («Tabla temporal en la BD», ROJO R3) | **Sin publicar.** Crea `envios_creativo_cliente` y `campanas_id_tenant_uq`. Ver la sección de abajo |
> | `20261118_idiomas_servidor_sin_espanol_obligatorio.sql` | rama `integra/18-11` (IDIOMAS-SIN-ES), **aprobada por el dueño el 18/11** (ROJO R3) | **Sin publicar.** Sustituye el CHECK de `apariencia_instancia.idiomas`: ya no exige el español, sí al menos un idioma. Ver la sección de abajo |
> | `20261117_propuesta_imprenta_visible.sql` | rama `feat/seguimiento-campana-publica` (SEG-CLIENTE), **pedida por el dueño el 17/11** (ROJO R3) | **Sin publicar.** Una columna, `propuestas.imprenta_visible` (false). Ver la sección de abajo |
> | `20261117_propuesta_cambios_por_trigger.sql` | rama `feat/crm-comercial` (ADR 0051, Fase 3), **el dueño eligió el trigger el 17/11** (ROJO R3 + R4) | **Sin publicar.** Triggers en `propuestas` y `propuesta_items` que escriben `propuesta_cambios`; `crm_solo_crece()` deja borrar solo si la organización ya no existe. Probada por las e2e `propuesta-cambios` (17) y `propuestas-por-vendedor` (9) |
> | `20261117_crm_oportunidades.sql` | rama `feat/crm-comercial` (ADR 0051, Fase 2), **forma aprobada por el dueño el 17/11** (ROJO R3) | **Sin publicar.** Crea `oportunidades`, `oportunidad_actividades` y `propuesta_cambios` (las dos últimas **solo crecen**, por trigger), `propuestas.oportunidad_id` y `clientes_id_tenant_uq`. Probada por la e2e `oportunidades` (28) contra Postgres 16 real |
> | `20261112_avisos_por_canal.sql` | rama `feat/avisos-por-canal` (AVISOS-CANAL), **aprobada por el dueño el 12/11** (ROJO R3) | **Sin publicar.** Crea `avisos_usuario` y `usuarios.telefono_whatsapp`. Probada por la e2e `avisos-canal` (15) contra Postgres 16 real, idempotencia incluida |
> | `20261109_acciones_sin_fk_usuario.sql` | rama `feat/borrar-usuarios`, **aprobada por el dueño el 09/11** (ROJO R3 y R5) | **Sin publicar.** Quita solo la FK `acciones.usuario_id → usuarios`; la bitácora y su trigger append-only no se tocan. Probada por la e2e `borrar-usuario` (la prueba 3 daba 500 sin ella) |
> | `20261105_idioma_portugues.sql` | rama `feat/portugues-documentos` (P3 del portugués), **aprobada por el dueño el 05/11** (ROJO R3, y firmas) | **Sin publicar.** Ninguna tabla ni columna: suelta y vuelve a crear, con el MISMO nombre, `usuarios_idioma_preferido_valido` y `tenants_idioma_documentos_ck` con `pt` (es/en/it/pt). No toca los triggers del ADR 0049 ni ninguna fila. Aplicada dos veces sobre una base desechable y por la e2e `idioma-portugues` |
> | `20261103_usuarios_idioma_preferido.sql` | rama `feat/idioma-por-usuario` (IDIOMA-USUARIO), decisión del dueño del 03/11 (ROJO R3; supervisor ÁMBAR) | **Sin publicar.** Integrada en `integra/idiomas` el 04/11. Una columna, `usuarios.idioma_preferido text` nullable sin default, y su CHECK (`es`/`en`/`it`); no toca la RLS. Aplicada por la e2e sobre `spaces_idiomas_e2e` |
> | `20261103_idioma_documentos_por_instancia.sql` | rama `feat/idioma-instancia` (ADR 0049), **aprobada por el dueño el 03/11** (ROJO R3, y firmas) | **Sin publicar.** Una columna, `tenants.idioma_documentos text not null default 'es'` —todas las organizaciones que ya existen quedan en español—, `check in ('es','en','it')` y dos triggers: no se cambia, y uno solo por instancia. No toca contratos ni firmas. Ver [[04-Datos/esquema]] (Triggers) y [[03-Frontend/idiomas-es-en]] §12 |
> | `20261102_moneda_inmutable_por_instancia.sql` | rama `feat/moneda-por-instancia` (ADR 0048), **aprobada por el dueño el 02/11** (ROJO R3 y R4) | **Sin publicar.** Ninguna tabla ni columna. Comprueba ANTES de restringir (para con un mensaje si hay organizaciones fuera de MXN/USD o dos monedas en la base; no corrige a ciegas), alinea `config_negocio.moneda` con su organización, pone `check (moneda in ('MXN','USD'))` en `tenants` y `config_negocio` y cuatro triggers: la moneda no se cambia, una sola por instancia, y `config_negocio` la copia de su organización al nacer. Ver [[04-Datos/esquema]] (Triggers) y [[03-Frontend/idiomas-es-en]] §7 |
> | `20261029_propuestas_condiciones_vigencia_vendedor.sql` | rama `feat/propuestas-completas` (PROP-COMPLETA + P19), **aprobada por el dueño el 29/10** (ROJO R3) | **Sin publicar.** Cinco columnas, ninguna tabla: `config_negocio.condiciones_propuesta` y `vigencia_propuesta_dias` (30, check 1–365); `propuestas.condiciones`, `vigente_hasta` y `vendedor_nombre`. Rellena `vendedor_nombre` de las propuestas que ya tenían vendedor; no toca importes ni estatus. Ver [[02-Backend/comercial-propuestas-campanas]] y [[02-Backend/vendedor-en-propuesta]] |
> | `20261029_campana_extensiones.sql` | rama `feat/extender-con-contrato` (EXT-CONTRATO), **aprobada por el dueño el 29/10** (ROJO R3, forma restrict; y R4) | **Sin publicar.** Crea `campana_extensiones` (solo select e insert para la aplicación, RLS forzada, `campana_id` on delete restrict): el contrato firmado de cada extensión de campaña, sin sobrescribir `campanas.contrato_url`. No toca filas existentes. Ver [[02-Backend/comercial-propuestas-campanas]] |
> | `20261026_reserva_estatus_por_omision.sql` | rama `feat/tentativo-en-propuesta` (TENT-PROP), **aprobada por el dueño el 26/10** (ROJO R3) | **Sin publicar.** Solo cambia el `default` de `reservas.estatus` de TENTATIVA a CONFIRMADA: lo tentativo ya no es un estado de la reserva sino lo que está en una propuesta abierta. No toca filas ni el enum. Ver [[02-Backend/comercial-propuestas-campanas]] |
> | `20261023_contrato_versiones_firmadas.sql` | rama local `test/venta-propia-o-arrendada`, **diseño aprobado por el dueño el 23/10** (ROJO R3 y R4) | **SIN publicar.** Crea `contrato_versiones_firmadas` (solo select e insert para la aplicación, RLS forzada) y agrega `contrato_cambios.version_firmada`. No toca filas existentes. Ver [[02-Backend/arrendadores-y-contratos]] |
> | `20261022_pantallas_propias.sql` | rama local `fix/creativos-rotacion-y-reemplazo`, **forma aprobada por el dueño el 22/10** (ROJO R3) | **v0.12.3, SIN publicar.** Agrega `sitios.propio` y `predios.propio` (default false) y quita el NOT NULL de `predios.arrendador_id` con `predios_propio_o_arrendador_ck`. Ninguna fila existente cambia. Ver [[02-Backend/arrendadores-y-contratos]] |
> | `20261022_campana_horario_doohmain.sql` | rama `feat/horario-doohmain-e-ids`, **forma aprobada por el dueño el 22/10** («horario + días») | Sale en la **v0.12.2** (decisión del dueño). Solo agrega `campanas.doohmain_hora_inicio`, `doohmain_hora_fin` (text HH:mm, las dos o ninguna, distintas) y `doohmain_dias` (`smallint[]` 0..6, solo con horario). Sin permisos nuevos: `campanas` ya tiene `select, update` de tabla. Sin `@pg-min`. Ver [[02-Backend/integraciones-externas]] |
> | `20261022_comercial_negociacion.sql` | rama `feat/comercial-negociacion`, **forma aprobada por el dueño el 21/10** (ROJO R3; [ADR 0047](../../docs/adr/0047-comercial-negociacion-encima-de-prospectos.md)) | Sale en la **v0.12.2** (22/10, el dueño eligió fusionar y publicar). Solo agrega: 14 columnas en `prospectos`, `canal` y `contacto_nombre` en `prospecto_avances`, y `prospecto_contactos`, `prospecto_ofertas` (sin `delete`), `prospecto_competencia`, `prospecto_notas` (solo `insert`), con FK compuesta con tenant y RLS forzada. Copia el contacto `jsonb` de cada prospecto como su primer contacto (idempotente). Sin `@pg-min`: nada de PG 15. 42 e2e en verde en el CI (run `39698089041`). Ver [[03-Frontend/comercial-opex]] |
> | `20261021_notificaciones_por_usuario.sql` | rama `feat/notificaciones-por-usuario`, **forma aprobada por el dueño el 21/10** (ROJO R3) | Sale en la v0.12.0 (reescrita el 21/10: la del 20/10 nunca llegó a ningún cliente). Tabla `notificaciones_usuario` (leída y borrada por persona) y la única `notificaciones (id, tenant_id)` para su FK compuesta. Solo agrega: no rellena nada ni toca `leida`/`archivada_en`, que se siguen leyendo; el código anterior funciona con este esquema |
> | `20261019_cobranza_abono_comprobante.sql` | rama `feat/comprobante-cobranza`, **forma aprobada por el dueño el 19/10** (ROJO R3/R4; sin fusionar todavía) | `4a966305` (21/10, merge de `integra/v0-12-0`; sale en v0.12.0). `cobranza_abonos.comprobante_url` (texto, nace vacía): el recibo o la transferencia de cada pago de cliente. Solo agrega la columna; RLS y permisos ya estaban |
> | `20261013_sitios_pantalla_doohmain.sql` | rama `feat/doohmain-pantalla-por-sitio`, **forma aprobada por el dueño el 13/10** (la subió a `main` en `84b589f3`; sale en v0.11.7) | `sitios.doohmain_pantalla` (texto, sin espacios en los extremos, 1–120): a qué pantalla de DOOHmain se publica cada pantalla, capturada en la ficha (13/10) |
> | `20261013_doohmain_seguimiento_unicas.sql` | rama `fix/doohmain-publicacion`, **forma aprobada por el dueño el 13/10** | identidad en `id` y las tres únicas que el SDK de DOOHmain necesita: `20260805` creaba las tablas sin ellas y `20260901` (`if not exists`) no hacía nada, así que publicar fallaba en toda base levantada desde el repo (13/10) |
> | `20261012_razon_social_principal.sql` | rama `feat/razon-social-principal`, **forma aprobada por el dueño el 12/10** | `tenants.entidad_principal_id`: la razón social de Identidad sale de «Razones sociales» (12/10) |
> | `20261007_calculadora_spots.sql` | rama sin fusionar | `43082ac4` (01/10) |
> | `20261011_contrato_cambios_solo_insercion.sql` | rama `fix/contrato-cambios-solo-insercion` | quita `update`/`delete` que el privilegio por omisión del 24/08 daba sobre `contrato_cambios`: la 20261010 decía «solo select e insert» y era falso (07/10) |
> | `20261010_contrato_cambios.sql` | forma aprobada por el dueño el 07/10 | `47ee0a98` (07/10) |
> | `20261009_propuestas_fechas_estatus.sql` | forma aprobada por el dueño el 07/10 | `f67d1611` (07/10) |
> | `20261008_cobranza_abonos.sql` | forma aprobada por el dueño el 07/10 | `f67d1611` (07/10) |
> | `20261006_precio_ajustado_por_gerente.sql` | rama sin fusionar | `17fbd252` (01/10) |
> | `20261005_notas_de_version.sql` | PENDIENTE de aprobación | `c3398f1e` (01/10) |
> | `20260928_paquete_cerrado.sql` | SIN FUSIONAR | `8e913662` (28/09) |
> | `20260928_codigo_promocional.sql` | SIN FUSIONAR | `10e72087` (28/09) |
> | `20260928_descuento_por_volumen.sql` | SIN FUSIONAR | merge `e653f530` (28/09) |
>
> Y las **dos** del ADR 0040 —`20260929_roles_de_venta_enum.sql` y
> `20260929_roles_de_venta_matriz.sql`— están en `main` desde `276c7237`
> (29/09, merge `2590e0d7`); faltaban en el `archivos:` de esta nota, igual
> que `roles_operaciones_costear`, `costo_real_ot`, `captacion`, la rejilla y
> `vendedor_en_propuesta`. Añadidas hoy.
>
> **De datos por la primera línea, que es lo que mira el runner: una sola**,
> `20260731_calendario_meses_cortos.sql` (`head -1` de las 106). El mapa
> `ANTES_DE` está en `scripts/migrar.mjs:67-74`, con las dos excepciones de
> siempre y ninguna nueva.

> [!warning] 2026-10-01 · `20261007_calculadora_spots.sql` — forma **aprobada** por el dueño, rama **sin fusionar**
> **2026-10-05: ya en `main` (`43082ac4`).** Rama `feat/calculadora-spots` (ADR 0042). Cuatro columnas en `propuesta_items`,
> **ninguna tabla** (el recuento de tablas no cambia):
>
> | Columna | Tipo | Quién escribe |
> |---|---|---|
> | `espacios_comprados` | `integer`, NULL | Solo `crearPropuesta()`, ya validado por `resolverCalculadora()`. Lo retiene la reserva al generar la campaña |
> | `horas_dia` | `numeric(4,2)`, NULL | Ídem. Techo: la franja o el horario de la pantalla |
> | `roadblock` | `boolean` **NOT NULL DEFAULT false** | Ídem. false = lo de siempre |
> | `prima_roadblock_pct` | `numeric(5,2)`, NULL | Ídem; > 0 solo con `comercial.aprobar` |
>
> Cinco CHECK en `do $$` contra `pg_constraint` (idempotentes también a medias):
> `espacios_comprados > 0`, `horas_dia` en (0, 24], prima en [0, 100], prima ≠ 0
> solo con `roadblock`, y `roadblock` ⇒ `espacios_comprados` no nulo. Aborta si
> `propuesta_items` no tiene RLS ENABLE+FORCE y `tenant_isolation`. GRANT de
> tabla repetido. **Sin backfill**: no se sabe con qué espacios ni horas se
> cotizó lo viejo. Nada de PG15. Lo fija `calculadora-spots.e2e.test.ts` §1
> (tipos, default, que cada CHECK rechaza con `23514` y que el rol de la app
> escribe lo bueno). Detalle en [[02-Backend/calculadora-de-spots]].

> [!warning] 2026-10-01 · `20261006_precio_ajustado_por_gerente.sql` — forma **aprobada** por el dueño, rama **sin fusionar**
> **2026-10-05: ya en `main` (`17fbd252`).** Rama `feat/precio-ajustado-por-gerente` (PRECIO-01, hallazgo B40). Dos columnas
> en `propuesta_items`, **ninguna tabla** (el recuento de tablas no cambia):
>
> | Columna | Tipo | Quién escribe |
> |---|---|---|
> | `tarifa_calculada` | `numeric(14,2)`, NULL | Solo `crearPropuesta()`, con la tarifa que calculó el controller (`lib/tarifa-calculada.ts`). NULL = línea anterior al 01/10, o pantalla sin tarifa a la que un gerente le puso precio |
> | `precio_ajustado_por` | `uuid` → `usuarios(id)` **on delete set null**, NULL | Solo `crearPropuesta()`, con el usuario de la SESIÓN, y solo si el precio se apartó de la tarifa. NULL = a la tarifa |
>
> FK de **una** columna con `on delete set null` simple (nada de `set null (col)`,
> que es de PG15): mismo criterio que `propuestas.usuario_id` y
> `codigo_aprobado_por`, porque el id sale de la sesión y no del cuerpo. La FK
> va en un `do $$` contra `pg_constraint`: idempotente también a medias. Aborta
> si `propuesta_items` no tiene RLS ENABLE+FORCE y `tenant_isolation`. GRANT de
> tabla repetido (`select, insert, update`) aunque los de tabla ya cubren
> columnas nuevas. **Sin backfill**: la tarifa de HOY no es la de entonces.
> Lo fija `precio-ajustado.e2e.test.ts` §1 (tipos, FK `confdeltype = 'n'`, y que
> el rol de la app escribe las dos). Detalle en
> [[02-Backend/comercial-propuestas-campanas]].

> [!warning] 2026-10-01 · `20261005_notas_de_version.sql` — **PENDIENTE de aprobación del dueño**
> **2026-10-05: ya en `main` (`c3398f1e`).** Rama `feat/notas-de-version`, **sin fusionar** (al 01/10): ninguna migración aterriza en
> `main` sin que el dueño vea su forma. Una columna en
> `actualizaciones_instancia`, **ninguna tabla** (el recuento de tablas no
> cambia):
>
> | Columna | Tipo | Quién escribe / quién lee |
> |---|---|---|
> | `notas_disponibles` | `jsonb`, NULL | La escribe `update.sh` (sonda de estado, rol privilegiado) con la entrada de `novedades.json` de la imagen NUEVA; la lee `GET /api/actualizaciones`. NULL = sin notas |
>
> **Ningún `grant` nuevo, a propósito**: el `select` de tabla de `20260921` ya
> cubre la columna, y el `update` de la app es por columna, así que la nueva
> nace sin él. Lo comprueba `migraciones.e2e.test.ts` («notas_disponibles:
> jsonb, nullable, la app la LEE y NO la puede escribir»), **en rojo** antes de
> existir la migración.
>
> **La trampa que tiene, y que ya está resuelta en `update.sh`:** la sonda
> corre con la imagen nueva contra la base VIEJA, así que la primera
> `--comprobar` tras publicar esta versión llega **antes** que esta migración.
> La sonda mira `information_schema.columns` antes de escribir la columna; sin
> eso, `42703` en cada corrida y la instancia **no podría instalar nunca** la
> versión que trae la columna. Consecuencia aceptada: la primera vez, el dueño
> no ve las notas de esa versión antes de instalarla. Detalle en
> [[02-Backend/notas-de-version]].

> [!success] 2026-10-01 · `20261004_pantallas_digitales_importadas.sql`
> **Aprobada por el dueño el 2026-10-01.** Corrección de DATOS que va como
> `@tipo: esquema` **a propósito**: con `@tipo: datos`, `update.sh` la saltaría
> y ninguna instancia la tomaría sola, que es justo lo que falló.
>
> Pone `tipo_medio = 'PANTALLA_DIGITAL'` en las pantallas que el importador
> anterior al 29/09 dejó con su estructura física, y que por eso **se
> reservaban como fijas** (DEMO, 01/10: 10 pantallas del CSV, cargadas el 25/09).
> Criterio: las TRES marcas que el importador viejo ponía solo a las digitales
> —`exhibicion` digital/rotativo, `PROGRAMATICO`, `total_spots` no nulo—. Un
> prisma rotativo (TRADICIONAL, sin slots) no se toca. **No corrige campañas ni
> reservas ya creadas**: decisión del dueño, por los candados de impresión y
> facturación. Idempotente.
>
> Prueba: `apps/web/lib/test/pantallas-digitales-importadas.e2e.test.ts`
> (9 casos, 3 negativos), **en rojo** con el `update` desactivado y verde con él.
> Detalle de la causa en [[02-Backend/inventario-y-sitios]].

> [!success] 2026-09-30 · `20261003_codigo_aprobacion.sql` — COD-03
> **Aprobada por el dueño el 2026-09-30, con su forma.** Tres columnas en
> `propuestas` (`codigo_estado`, `codigo_aprobado_por`, `codigo_aprobado_en`),
> tres CHECK y un índice parcial — detalle en [[04-Datos/esquema]]. Aborta si
> `propuestas` no tuviera RLS ENABLE+FORCE, igual que PROG-01.
>
> **Lleva backfill, y es parte del esquema, no `@tipo: datos`**: el CHECK
> `propuestas_codigo_revision_ck` no se podría añadir sobre una base con un solo
> cupón aplicado sin rellenar antes su estado. Los cupones existentes quedan
> `APROBADO` (el cliente ya los vio). Idempotente: solo toca filas con cupón y
> **sin** estado.
>
> Fecha **03/10** para ordenar después de `20261002_franja_programada_campana.sql`.
> **Los nombres de los CHECK no son cosméticos**: Postgres los evalúa por orden
> de nombre, y `revision` va detrás de `pareja`, así que el mensaje que
> `codigo-promocional.e2e.test.ts` espera de `propuestas_codigo_pareja_ck` no
> cambia (medido en 14 y 16).
>
> Probada en **PostgreSQL 14.24** y **16** desechables: historia completa
> hasta la anterior, un cupón «de ayer» sembrado, la nueva aplicada **dos
> veces** → APROBADO, `aprobado_en = canjeado_en`, los cuatro CHECK/FK
> rechazando lo que deben, y la baja del aprobador dejando `aprobado_por` en
> NULL sin romper nada. Y en la e2e (`codigo-aprobacion.e2e.test.ts` §1), en una
> base propia. Sin `@pg-min`. LF en disco.

> [!success] 2026-09-30 · `20261002_franja_programada_campana.sql` — PROG-01
> **Aprobada por el dueño el 2026-09-30** (toda forma de base se aprueba antes de
> aterrizar en `main`).
>
> Una columna: **`campanas.franja_programada_id uuid`**, nullable y sin default,
> con FK **compuesta** `(franja_programada_id, tenant_id) → franjas_horarias (id,
> tenant_id) on delete restrict` y un índice parcial. Es la franja en la que la
> campaña **se transmite**, aparte de la **contratada** (`reservas.franja_id`),
> que no se toca. No es tabla nueva: `campanas` ya tiene `tenant_isolation` con
> ENABLE+FORCE, y la migración **lo comprueba y aborta** si faltara en vez de
> recrear la política de una tabla viva.
>
> Lleva la fecha del **02/10** aunque se escribió el 30/09 para ordenar después
> de `20261001_almacen_datos_por_tipo.sql` (otra rama). `restrict` y no
> `set null` porque `on delete set null (col)` es sintaxis de la 15.
>
> Probada en **PostgreSQL 14.24** (`postgres:14-alpine` desechable: esquema + 98
> migraciones —se omiten la `@pg-min: 15` del 18/09 y la `@tipo: datos`—, 0
> fallos, segunda pasada idempotente) y en **16.14** con el runner real
> (`--instalacion-nueva`: «99 aplicadas», segunda pasada idempotente). Sin
> `@pg-min`. LF en disco. Ver [[02-Backend/rejilla-franja-y-temporada]].

> [!note] 2026-09-29 · `20260929_roles_operaciones_costear.sql` — FINANZAS costea una OT
> La **quinta acción** del RBAC: `operaciones.costear`. Cinco filas —`costear`
> para DUENO, ADMINISTRADOR, OPERACIONES y FINANZAS, más `operaciones.ver` para
> FINANZAS— y ni un cambio de esquema.
>
> **Existe para no dar `operaciones.crear`.** Ese permiso no es «capturar un
> costo»: es **crear y CERRAR órdenes de trabajo**. La factura de la cuadrilla le
> llega a Finanzas, así que son ellos quienes saben el importe — pero el trabajo
> de campo no es suyo.
>
> **El DUEÑO lleva su fila explícita: no hay bypass.** `tienePermiso` consulta la
> tabla sin excepción para ningún rol, así que una acción nueva sin la fila del
> Dueño lo deja fuera de su propia instancia.
>
> **El nombre empieza por `roles_` por el ORDEN**: inserta filas para
> `ADMINISTRADOR`, que añade la del enum, y `roles_de_venta_*` < `roles_operaciones_*`
> ('d' < 'o'). Con `ot_` o `costear_` correría antes y moriría con «invalid input
> value for enum». Lo fija `scripts/migrar.test.ts`.
>
> Y **esto es de TODA LA FLOTA**: `rol_permisos` no tiene `tenant_id`. Detalle en
> [[roles-de-venta]].


> [!danger] 2026-09-29 · `20260929_roles_de_venta_*.sql` — ADR 0040, y son **DOS**
> `..._enum.sql` añade los cuatro valores nuevos de `rol_demo`
> (`ADMINISTRADOR`, `DIRECTOR_COMERCIAL`, `GERENTE_VENTAS`, `VENDEDOR`) **y nada
> más**. `..._matriz.sql` los usa: siembra las 50 filas nuevas de `rol_permisos`,
> **borra las cinco de `COMERCIAL`**, pasa a `VENDEDOR` a quien lo tuviera y
> cambia el DEFAULT de `usuarios.rol`.
>
> **Son dos archivos por una regla de Postgres, no por gusto:** un valor de enum
> recién añadido **no se puede usar en la transacción que lo añadió**
> —«*unsafe use of new value*»—, y las migraciones de este repositorio son
> transaccionales. Medido contra **PostgreSQL 14.24**, que es lo que corre g500.
> La partición funciona porque el runner aplica **cada archivo con su propia
> `cli.query()`**: dos archivos, dos transacciones, misma conexión.
>
> El orden sale del lexicográfico (`e` < `m`) y **no** se añadió a `ANTES_DE`:
> se fija con una prueba en `scripts/migrar.test.ts` y con un **guard dentro de
> la segunda**, que se niega a correr si los valores no existen ya.
>
> La segunda trae además **un guard de zona R2**: `usuarios` es fail-closed +
> FORCE, así que se niega a empezar si `current_user` no es `rolsuper` ni
> `rolbypassrls` — sin él, el `update` afectaría a **cero filas en silencio**.
> Comprobado como `spaces_app`: sale con código 3 y lo dice.
>
> Estado final medido: **86 filas · 10 módulos · 8 roles**, default
> `'VENDEDOR'::rol_demo`, 10 valores en el enum. Detalle en [[roles-de-venta]].
>
> **`COMERCIAL` NO se quita del enum** y no se puede: exigiría recrear el tipo
> entero. Se retira **de uso**.
>
> [!danger] ANTES de aplicarla, en CADA instancia, captura la lista
> ```sql
> select id, email from usuarios where rol = 'COMERCIAL';
> ```
> Después de aplicarla **no hay forma de distinguir un convertido de un vendedor
> de nacimiento**, así que sin esa lista la vuelta atrás queda incompleta. Es el
> único paso de este cambio que NO se puede hacer después.

> [!note] 2026-09-28 · `20260928_paquete_cerrado.sql` — ADR 0039, Fase 4
> Tres tablas —`paquetes`, `paquete_sitios` y `paquete_aplicaciones`— más cinco
> columnas en `propuestas` (`paquete_nombre`, `paquete_precio`,
> `paquete_admite_codigo`, `paquete_aplicado_en`, `paquete_composicion`) y una en
> `reservas` (`paquete_parte`). Aditiva entera, transaccional e idempotente: **no
> toca una sola fila existente**, ni ninguna restricción anterior, ni
> `db/schema.sql`. No mueve ni un importe — las tres tablas **nacen vacías** y las
> columnas en NULL / false.
>
> **SIN FUSIONAR al 2026-09-28**: espera la aprobación del dueño, requisito desde
> ese día para todo cambio de base de datos. **2026-10-05: aprobada y en `main`
> (`8e913662`).**
>
> **Añade `sitios_id_tenant_uq`** sobre una tabla existente, y es lo único que
> toca de lo anterior: hace falta para que la FK de `paquete_sitios` a `sitios`
> pueda ser **compuesta con el tenant** — sin ella un paquete podría declararse
> con la pantalla de otra organización. Es un único sobre la clave primaria más el
> tenant, así que no puede fallar por datos. Repite además con guarda
> `propuestas_id_tenant_uq`, que ya añade la Fase 3 (que corre antes por orden
> lexicográfico, `c` < `p`): una migración que depende de otra sin decirlo es como
> se rompe una base nueva.
>
> **Verificada DOS veces sobre una base creada para eso** (`spaces_paq_mig2`): la
> primera aplica 93 y sale 0, la segunda dice «0 aplicadas» y sale 0, con **55
> tablas** al final. El archivo **no tiene CRLF**: su sha256 no cambia al quitar
> los retornos de carro.
>
> Nada de lo que usa es posterior a **PostgreSQL 14** —índice de expresión,
> `trunc()`, `jsonb`, FK compuestas—, así que **no lleva `@pg-min`**. Ver
> [[02-Backend/paquete-cerrado]].

> [!success] 2026-09-30 · `20261001_almacen_datos_por_tipo.sql` — ALM-01 · **APROBADA por el dueño el 2026-09-30**
> Cinco columnas `text` nullable y sin default en `almacen_activos` —`marca`,
> `modelo`, `numero_serie`, `placas`, `ubicacion`— y dos CHECK:
> `almacen_activos_placas_solo_vehiculo` (`placas is null or tipo_activo =
> 'VEHICULO'`) y `almacen_activos_datos_largo` (120/120/120/20/200). No crea
> tabla, no toca una fila existente ni la RLS/GRANT de la tabla, que cubren las
> columnas nuevas solas. Fecha del **01/10** para ordenar después de
> `20260930_captacion.sql`.
>
> **No pone CHECK sobre `tipo_activo` a propósito:** la ruta aceptaba texto
> libre hasta el 30/09, y un CHECK `not valid` haría fallar el UPDATE de
> estado de esas filas al moverlas. La última fila de su verificación cuenta
> cuántas hay fuera del catálogo.
>
> Probada en **PostgreSQL 14.24** (`postgres:14-alpine` desechable: dos pasadas
> idénticas, los dos CHECK muerden, una fila vieja con texto libre se sigue
> moviendo) y en el 16 del arnés e2e. Sin `@pg-min`. Ver [[operaciones-y-ot]].

> [!note] 2026-09-29 · `20260930_captacion.sql` — CAP-01
> Dos tablas —`prospectos` y `prospecto_avances`— y **14 filas** de
> `rol_permisos` para el módulo `captacion` (el VENDEDOR sin `aprobar`). Lleva la
> fecha del **30** aunque se escribió el 29 a propósito: así ordena **después** de
> todas las del 29, que ya pueden estar aplicadas en alguna base.
>
> Probada en **PostgreSQL 16** (copia de g500, dos corridas: 1 y 0) y en
> **PostgreSQL 14.24**. Sin `@pg-min`. Ver [[02-Backend/captacion]].

> [!note] 2026-09-28 · `20260928_codigo_promocional.sql` — ADR 0039, Fase 3
> Dos tablas —`codigos_promocionales` y `canjes_codigo`— más cuatro columnas:
> `propuestas.codigo_texto`, `propuestas.codigo_descuento_pct`,
> `propuestas.codigo_canjeado_en` y `reservas.codigo_descuento_pct`. Aditiva
> entera, transaccional e idempotente: **no toca una sola fila existente**, ni
> ninguna restricción anterior, ni `db/schema.sql`. No mueve ni un importe — las
> dos tablas **nacen vacías** y las columnas en 0 / NULL.
>
> **SIN FUSIONAR al 2026-09-28**: espera la aprobación del dueño, requisito desde
> ese día para todo cambio de base de datos. **2026-10-05: aprobada y en `main`
> (`10e72087`).**
>
> **Añade `propuestas_id_tenant_uq`** sobre una tabla existente, y es lo único que
> toca de lo anterior: hace falta para que la FK de `canjes_codigo` a `propuestas`
> pueda ser **compuesta con el tenant**. Es un único sobre la clave primaria más
> el tenant, así que no puede fallar por datos.
>
> **Orden**: se aplica ANTES que `20260928_descuento_por_volumen.sql` por orden
> lexicográfico (`codigo` < `descuento`), y es correcto y comprobado: no depende
> de ella en nada — solo toca `propuestas`, `reservas` y `tenants`, que ya existen
> en `db/schema.sql`.
>
> **No lleva `@pg-min`**: el único índice de expresión es `upper(codigo)`, que
> existe desde siempre y que este repositorio ya usa en
> `usuarios_email_lower_uidx`. Nada posterior a PostgreSQL 14.
>
> Verificado: runner **dos veces** sobre `spaces_cod_mig` (base creada para eso) —
> la primera aplica **92** y sale 0, la segunda dice `0 aplicadas` y sale 0, con
> **52 tablas** al final. El archivo en disco no tiene CRLF: su sha256 no cambia
> al quitar los retornos de carro.
>
> Ver [[02-Backend/codigo-promocional]].

> [!note] 2026-09-28 · `20260928_descuento_por_volumen.sql` — ADR 0039, Fase 2
> Una tabla, `escalas_volumen`, más tres columnas:
> `propuesta_items.descuento_volumen_pct`, `propuesta_items.volumen_desde` y
> `reservas.descuento_volumen_pct`. Aditiva entera, transaccional e idempotente:
> **no toca una sola fila existente**, ni ninguna restricción anterior, ni
> `db/schema.sql`. No mueve ni un importe — la escala **nace vacía** y las tres
> columnas nacen en 0.
>
> **2026-10-05: aprobada y en `main` (merge `e653f530`).** **SIN FUSIONAR al 2026-09-28**: espera la aprobación del dueño, que desde ese
> día es requisito para todo cambio de base de datos. El motivo es concreto: cada
> migración que entra a `main` acaba corriendo en **g500**, la única instancia con
> datos de cliente reales, y su runner se para en seco si algo no cuadra.
>
> **Ordena ANTES que la de la rejilla** (`d` < `r` en el mismo día) y eso es
> correcto y comprobado: no depende de ella en nada — solo toca `propuesta_items`,
> `reservas` y `tenants`, que ya existen en `db/schema.sql`. Se aplicó en ese
> orden sobre una base creada de cero y salió 0.
>
> **No lleva `@pg-min`, y esta vez sin rodeos**: las tres columnas de su índice
> único son `NOT NULL`, así que la trampa de los NULL que obligó a la Fase 1 a
> usar `COALESCE` aquí no existe. Nada de lo que usa es posterior a PostgreSQL 14.
>
> Verificado: runner **dos veces** sobre `spaces_vol_mig2` (base creada para eso)
> — la primera aplica **91** y sale 0, la segunda dice `0 aplicadas` y sale 0, con
> **50 tablas** al final. El archivo en disco no tiene CRLF: su sha256 no cambia
> al quitar los `
`.
>
> Ver [[02-Backend/descuento-por-volumen]].

> [!note] 2026-09-28 · TRES TABLAS NUEVAS — la rejilla de precios (ADR 0039, Fase 1)
> `20260928_rejilla_franja_temporada.sql` — `franjas_horarias`, `temporadas` y
> `sitio_tarifas`, más dos columnas: `propuesta_items.franja_id` y
> `reservas.franja_id`. Aditiva entera, transaccional e idempotente: **no toca
> una sola fila existente**, ni ninguna restricción anterior, ni `db/schema.sql`.
> No mueve ni un importe — la rejilla **nace vacía**, y por eso todo se sigue
> vendiendo exactamente como el día antes.
>
> **La trampa de PostgreSQL 14 que esquiva, y es la razón de su forma.** El único
> de `sitio_tarifas` NO puede ser un `unique (sitio_id, unidad, franja_id,
> temporada_id)`: en el estándar dos NULL no son iguales, así que admitiría **dos
> filas «sin franja»** de la misma pantalla y unidad, o sea dos precios para la
> misma venta, ganando el que quisiera el `order by`. `nulls not distinct` lo
> arregla en la **15** y **g500 corre 14.24** — un `@pg-min: 15` pararía la cola
> entera de la única instancia con datos de cliente. Se resuelve con un índice de
> EXPRESIÓN, `coalesce(franja_id, '00000000-…'::uuid)`, que funciona en 14. El
> `on conflict` de `rejilla-repo.ts` tiene que repetir esas expresiones letra por
> letra, y una prueba lo fija.
>
> **Las FK a franja y temporada SÍ son compuestas `(id, tenant_id)`**, al revés
> que `usuario_id` del mismo día, y el motivo es que aquí el agujero **sí es
> alcanzable**: `franja_id` entra por el CUERPO de la petición —la elige el
> vendedor en un selector—, no de la sesión. Y se puede en 14: lo que exigía la 15
> en `20260918_entidad_tenant_compuesto.sql` era `on delete set null (columna)`,
> no la FK compuesta.
>
> `propuesta_items.franja_id` y `reservas.franja_id` van con **`on delete
> restrict`**: una franja contratada es un hecho. Por eso el repositorio **no
> ofrece borrado** — la baja es lógica (`activo`). Consecuencia que conviene tener
> escrita: **borrar un TENANT con franjas contratadas fallaría por ese restrict.**
> Hoy solo borra tenants el arnés de integración, sobre bases sin franjas.
>
> **Lo que NO hace:** no prohíbe el solape en la base. Una franja que cruza la
> medianoche son dos tramos y una restricción de exclusión necesitaría
> `btree_gist`, que no está garantizada en la flota. El guardián es
> `apps/web/lib/rejilla.ts`. Ver [[02-Backend/rejilla-franja-y-temporada]].
>
> **Medido, no copiado:** `node scripts/recuentos.mjs` sobre este árbol
> (`feat/rejilla-franja-temporada`) da **91 migraciones** y **49 tablas**. Runner
> corrido **dos veces** sobre una base creada para eso (`spaces_rejilla_mig`,
> `schema.sql` de base): la primera aplica 90 y sale 0, la segunda dice
> `0 aplicadas` y sale 0. Y comprobado contra la base, no deducido del DDL: la FK
> compuesta **rechaza** una tarifa de una organización colgada de la franja de
> otra, y el índice **rechaza** la segunda fila «sin franja».

> [!note] 2026-09-28 · `propuestas.usuario_id` — el VENDEDOR (VEND-01)
> `20260928_vendedor_en_propuesta.sql` — **columna**, no tabla. Aditiva e
> idempotente: `uuid` **nullable, sin DEFAULT**, FK a `usuarios(id)`
> **`on delete set null`**, e índice `(usuario_id, tenant_id)`.
>
> **Lo que hay que entender de que sea NULLABLE, porque es la decisión:** todo
> lo capturado antes de hoy queda **sin vendedor para siempre** y no hay de
> dónde deducirlo —la bitácora `acciones` guarda el NOMBRE de la propuesta como
> texto libre, no su id—. Rellenarlo con «alguien» convertiría una laguna en una
> afirmación falsa **sobre dinero**: le acreditaría a una persona las ventas y
> los descuentos de todos los demás. El reporte sabe pintar el hueco («Sin
> vendedor», con su importe y su aviso). Mismo criterio que el DEFAULT de tenant
> que retiró `20260812_sin_default_tenant.sql`.
>
> **Y la FK es PLANA a propósito**, contra el criterio del 18/09: la sintaxis
> compuesta con `on delete set null (columna)` exige **PostgreSQL 15** y la
> flota no está toda ahí (**g500 corre 14.24**), así que un `@pg-min: 15` más
> pararía su cola entera. El agujero que cerraría no es alcanzable —`usuario_id`
> sale de `usuarioActual()`, la misma sesión que da el tenant— y la lectura está
> filtrada por `tenant_id`. Anotado para repuntarla cuando la flota suba. Ver
> [[02-Backend/vendedor-en-propuesta]].
>
> **Medido, no copiado:** `node scripts/recuentos.mjs` sobre este árbol
> (`feat/vendedor-en-propuesta`) da **90 migraciones** y **46 tablas** — las
> tablas no se mueven porque esto es una columna. Y el runner corrido **dos
> veces seguidas** sobre una base creada para eso (`spaces_vend_mig`,
> `schema.sql` de base): la primera aplica 89 y sale 0, la segunda dice
> `0 aplicadas` y sale 0. Verificado además en la base que el DDL prometía:
> `is_nullable = YES`, `column_default` nulo y `confdeltype = 'n'`.

> [!note] 2026-09-28 · `tope_descuento_pct` — el techo de descuento por organización
> `20260928_tope_descuento_propuestas.sql` — **columna**, no tabla: una más en
> `config_negocio`, que es una fila por tenant desde el ADR 0011. Aditiva e
> idempotente, `numeric(5,2) not null default 100` con
> `check (>= 0 and <= 100)`.
>
> **Lo que hay que entender del DEFAULT, porque es la decisión y no el detalle:**
> 100 % es exactamente lo que hacía el código antes de existir el tope
> (`descuentoValido` nunca dejó pasar más de 100), así que **desplegarla no
> invalida ninguna propuesta viva**. Un default «prudente» —20, 30— habría
> convertido de golpe en inválidas las propuestas que ya lo superan, y eso lo
> decide cada dueño, no una migración. Mismo criterio que el ADR 0008 con
> `max_clientes_pantalla`: la regla **nace apagada**.
>
> **Medido, no copiado:** `node scripts/recuentos.mjs` sobre este árbol
> (`feat/tope-descuento`) da **89 migraciones** y **46 tablas** — las tablas no
> se mueven porque esto es una columna. Y el runner corrido **dos veces
> seguidas** sobre una base creada para eso: la primera aplica 88 y sale 0, la
> segunda dice `0 aplicadas` y sale 0. Los recuentos de los recuadros de abajo
> —88 y 46, 87 y 45— son los del 23/09 y el 21/09 y se quedan ahí como lo que
> son: afirmaciones con fecha.

> [!note] 2026-09-23 · `tickets` — ADR 0038, el buzón de soporte del cliente
> `20260923_tickets.sql` — tabla nueva **de negocio**: lleva `tenant_id`, RLS y
> FORCE como cualquier otra, porque el ticket es dato del owner. Lo que la
> distingue es quién la lee por el otro lado: la ruta del PANEL la atraviesa a
> propósito con `qRaw`, y eso está documentado en `tickets-repo.ts` y probado en
> pareja (aísla al cliente / atraviesa el panel). Ver
> [ADR 0038](../../docs/adr/0038-los-tickets-de-soporte-viven-en-la-instancia.md).
>
> **Medido, no copiado:** `node scripts/recuentos.mjs` sobre este árbol
> (`feat/tickets-de-soporte`) da **88 migraciones** y **46 tablas** tras
> aplicarlas todas. Los recuentos del recuadro de abajo —87 y 45— eran los
> del **21/09** y se quedan ahí como lo que son: una afirmación con fecha.
>
> [!danger] Y el defecto que costó una revisión entera: **nació SIN GRANT**
> Era la **única** de las seis migraciones que crean tabla sin conceder un solo
> permiso al rol de la app. Contadas una por una: tracking **5**, códigos **3**,
> entidades **6**, energía **5**, actualizaciones **16**, tickets **0**. El
> motivo por el que las otras cinco lo llevan está escrito en
> `20260917_entidades_fiscales.sql:193`: «En producción las tablas las posee otro
> rol, así que el GRANT es explícito».
>
> **Y ninguna prueba podía verlo, por construcción.** `recrearEsquema()` crea
> todo con el rol PROPIETARIO y aplica antes
> `20260824_grants_tablas_futuras.sql`, que fija privilegios POR OMISIÓN para las
> tablas que cree ese mismo rol: `tickets` nacía con permisos aunque su migración
> no concediera ninguno. En una instancia real la tabla se crea, la migración
> sale **0**, y después `spaces_app` no puede leerla — **y ningún error apunta a
> permisos**. Lo mismo pasa en el 5433: al reaplicarla a mano el 23/09 los GRANT
> ya estaban, puestos por los privilegios por omisión y no por ella.
>
> Lo cierra `apps/web/lib/test/grants-tickets.e2e.test.ts`, que reproduce el caso
> de PRODUCCIÓN y no el del arnés — base desechable con `schema.sql` y la
> migración, sin privilegios por omisión de por medio — y en rojo daba
> `permission denied for table tickets` en la lectura **y** en la escritura.
>
> **Qué se hizo con el registro, que es la parte que este repositorio ya ha
> pagado cara:** la migración estaba aplicada en el 5433 y en `spaces_e2e`, así
> que al cambiar el archivo cambió su sha256 y `scripts/migrar.mjs` salía con
> **código 3**. `spaces_e2e` se recrea de cero en cada corrida, así que no
> necesita nada. Sobre el 5433 se hicieron los dos pasos **en este orden**:
> primero **reaplicar el archivo entero** con `psql` (es idempotente: `create
> table if not exists`, `create index if not exists`, `drop policy if exists`,
> y el `grant` lo es por naturaleza), para que la base tuviera de verdad lo que
> el archivo nuevo describe; y **después**
> `node scripts/migrar.mjs --forzar-checksum=20260923_tickets.sql`, que pone al
> día lo que el registro AFIRMA y **no reaplica nada**. Al revés habría grabado
> una mentira. Comprobado al cerrar: el sha256 del archivo en disco coincide con
> `git show HEAD:db/migrations/20260923_tickets.sql | sha256sum`, que es el
> canónico, y `--pendientes` vuelve a salir limpio.

> [!note] 2026-09-21 (tarde) · `actualizaciones_instancia` — ADR 0037, el buzón de la instancia
> `20260921_actualizaciones_instancia.sql` — tabla nueva, de LA INSTANCIA (sin
> `tenant_id`, sin RLS, hermana de `schema_migrations` y no de `config_negocio`
> por lo que explica el propio ADR): una sola fila posible (`check (id)` sobre
> una pk booleana) donde la aplicación escribe la preferencia del dueño y el
> actualizador escribe lo que hay disponible. Ver
> [ADR 0037](../../docs/adr/0037-cada-instancia-elige-si-toma-la-version-nueva.md).
> Mapa completo en [[actualizaciones-instancia]].
>
> **Medido, no copiado (al 21/09; hoy son 88 y 46 — ver el recuadro del
> 23/09 arriba):** `node scripts/recuentos.mjs` sobre este árbol daba
> **87 migraciones** y **45 tablas** tras aplicarlas todas. Verde en
> `cd apps/web && npm run test:e2e -- migraciones` (34/34) y en la suite e2e
> completa (463 pasadas, 1 skip, igual que antes de este cambio). Idempotente,
> comprobado a mano contra `localhost:5433/spaces`: la primera corrida de
> `node scripts/migrar.mjs` aplicó **1**, la segunda **0**.
>
> **El hallazgo que vale la pena repetir en cualquier tabla con escritores
> separados por columna:** `20260820_grants_rol_app.sql` y
> `20260824_grants_tablas_futuras.sql` conceden por OMISIÓN
> `select+insert+update+delete` de tabla COMPLETA a `spaces_app`/`spaces_user`
> sobre cualquier tabla nueva que cree el propietario que corre las
> migraciones — y un privilegio de TABLA completo gana siempre a uno por
> COLUMNA. La receta del brief de esta tarea traía el `grant update (columnas)`
> sin el `revoke all` previo, y la prueba «el rol de la app puede leer todo, y
> escribir SOLO lo del dueño» lo delató en rojo: la app sí podía escribir
> `digest_disponible` pese al grant por columna. Se corrigió añadiendo
> `revoke all on actualizaciones_instancia from %I` antes del `grant` — ver la
> cabecera de la migración.

> [!note] 2026-09-21 · un `update` para corregir dos acentos sembrados el 17/09
> `20260921_corrige_acentos_catalogo_roles_entidad.sql` — D8 de
> `docs/Supervision/ABIERTOS.md`, autorizada por el dueño. `20260917_entidades_fiscales.sql`
> sembró `LICENCIAS` y `OPERACION` con la `etiqueta` sin acento; como esa
> migración ya está APLICADA (no se edita), se corrige con un `update` nuevo,
> idempotente porque su `where` compara también la etiqueta vieja. Las otras
> tres etiquetas del catálogo no se tocaron. Ver
> [[02-Backend/entidades-fiscales]].

> [!note] 2026-09-17 · una migración nueva, y dos recuentos remedidos
> `20260917_entidades_fiscales.sql` — el catálogo de razones sociales propias del
> owner, [[02-Backend/entidades-fiscales]]. Crea **tres** tablas
> (`entidades_fiscales`, `entidad_roles`, `catalogo_roles_entidad`) y añade dos
> columnas nullable a `contratos_arrendamiento` y `facturas`.
>
> Medido al escribirla, no copiado: **81 archivos** en `db/migrations/` y
> **exactamente UNO** con `@tipo: datos` en su primera línea
> (`20260731_calendario_meses_cortos.sql`), o sea **80 de esquema**. El runner lo
> dice él mismo al acabar: «80 aplicadas, 1 de datos pendientes».
>
> **Esa cifra es de su rama, y la fusión la movió a 82 / 81 de esquema**: el
> mismo día nació también `20260917_costos_ot_por_tipo.sql`, en otra rama y sin
> que ninguna de las dos pudiera verla. Es el modo exacto en que un recuento
> caduca aquí — no por el paso del tiempo, por una fusión.
>
> **Aplicada y verificada solo en LOCAL**, contra ningún servidor: la receta
> completa sobre una base desechable con
> `node scripts/migrar.mjs --instalacion-nueva` (salida 0), segunda pasada
> «0 aplicadas» y el archivo reaplicado a mano encima sin error — idempotente por
> las dos vías. Y en `spaces_e2e` en cada corrida del arnés.
>
> > [!warning] La base de desarrollo del 5433 NO la pudo aplicar, y no es por esta migración
> > `node scripts/migrar.mjs` contra `localhost:5433/spaces` aborta con **salida
> > 3**: cinco migraciones **ya aplicadas** tienen otro contenido en disco
> > (`20260812_schema_migrations`, `20260812_sin_default_tenant`,
> > `20260819_semilla_rol_permisos`, `20260820_catalogo_permisos_completo`,
> > `20260820_grants_rol_app`). Es el guard de F3.3 haciendo su trabajo, y
> > **ninguna de las cinco es la nueva** — la divergencia ya estaba ahí. No se
> > tocó: desatascarlo pide `--forzar-checksum` archivo por archivo sobre
> > migraciones ajenas, y eso es una decisión de una persona, no un paso de
> > tarea.

> [!danger] ZONA ROJA
> Una migración ya aplicada en producción **no se edita nunca**. Se escribe una
> nueva. Ver [[zonas-de-riesgo]].
>
> **Excepción registrada, y única: T-04 (17/08).** Jochelo autorizó editar dos
> migraciones ya aplicadas para volver reaplicable la cadena. La condición que
> lo hizo aceptable —y la que hay que exigir si vuelve a plantearse— es que
> **toda edición sea un no-op semántico en una instalación limpia**: se comprobó
> objeto a objeto que una base virgen queda idéntica. Ver «La cadena tiene que
> poder reaplicarse», abajo.

> [!warning] DOS migraciones llevan prosa desfasada, y NO se corrige — son dos, no una
> Sus comentarios describen un `db/schema.sql` que ya no existe: el que sembraba
> el tenant `rgb` y ponía el `DEFAULT` de `tenant_id`. Lo cambió `9d609f0` el
> 2026-08-19 y las citas de las dos apuntan hoy a otra cosa.
>
> | Archivo | Lo que dice | Lo que es verdad hoy |
> |---|---|---|
> | `20260812_schema_migrations.sql:66-67` | «en cuanto `schema.sql` ha corrido siempre hay al menos un tenant (`db/schema.sql:598` siembra 'rgb')» | El esquema nace **sin ninguna organización** (`db/schema.sql:598-611`). Tras `schema.sql`, una base recién nacida tiene `tenants` **vacía** |
> | `20260812_sin_default_tenant.sql:3` y `:5` | «Ese default (`db/schema.sql:615`)» y «`config_negocio` ya nació sin él (`db/schema.sql:626+`)» | `:615` es hoy `t text;`; el bucle (`db/schema.sql:631-640`) ya no crea ningún `DEFAULT`, y el comentario de `config_negocio` está en `db/schema.sql:647-650` |
>
> **Editarlas les cambia el `sha256`**, y ninguna de las dos está marcada
> `'backfill'` —la primera se excluye a sí misma del backfill a propósito, la
> segunda ni siquiera entra—, así que toda base que ya las tenga registradas
> abortaría con **salida 3** hasta que alguien teclee `--forzar-checksum` (ver «La
> historia tiene que cuadrar»). Un comentario no vale eso. **Queda anotado aquí,
> que es donde se busca.**

> [!warning] 2026-09-10 · dos avisos de esta nota YA NO SON CIERTOS, medidos
> Esta nota es del 31/08 y dos de sus advertencias envejecieron. **Medido el
> 09/09 sobre la instancia de g500 y sobre el droplet viejo**, no deducido:
>
> - **`schema_migrations` sí está en producción.** La instancia de g500 reporta
>   **78 aplicadas + 1 de datos pendiente**. Lo que no la tiene es el **droplet
>   viejo**, que va en 66 sin registro — y esa es la firma que el runner sabe
>   resolver (`scripts/migrar.mjs:513-528`).
> - **`20260826_clientes_rfc_unico.sql` sí está aplicada** en las instancias, y
>   se aplicó limpia: su guard no encontró ni un RFC duplicado.
>
> Evidencia: `docs/evidencias/migracion-g500-E2-censo.md`. Lo que sigue siendo
> cierto es el criterio: **verde en pruebas no significa aplicada en ninguna
> base real**, y hay que mirar `schema_migrations` de cada base.

## Cómo funciona

- **84 archivos** en `db/migrations/`, nombrados `YYYYMMDD_descripcion.sql`
  (medidos el 2026-09-18 sobre el árbol fusionado; eran 80 el 10/09 y 75 el
  31/08). Las dos últimas son **`20260917_costos_ot_por_tipo.sql`** y
  **`20260917_entidades_fiscales.sql`**; la anterior era
  **`20260910_pais_sin_default.sql`**, que le quita a `sitios.pais` el
  `not null default 'PE'` que arrastraba del origen peruano del producto —
  cierra la última mitad de **DATA-01**, la que el 26/08 no se pudo tocar
  porque exigía justo esto. **No toca ninguna fila** a propósito: los datos ya
  escritos se corrigen aparte, por decisión explícita
  (`docs/datos/20260910_pais_mx_g500.sql`), porque cambiar datos de un cliente
  no puede ser el efecto colateral de un despliegue. El anterior es
  **`20260828_reautenticacion_por_defecto.sql`** (28/08), que cambia el DEFAULT
  de `tenants.exigir_reautenticacion` a `true` para que **toda organización nueva
  nazca pidiendo la contraseña** en los cambios sensibles — ver
  [[finanzas-y-cobranza]]. Antes va **`20260826_clientes_rfc_unico.sql`** (26/08),
  que le da a `clientes` el mismo RFC único por tenant que el ADR 0013 le dio a
  `arrendadores`; y antes `20260825_sesion_metodo.sql` (columna `metodo` en
  `sesiones`, la que sostiene el ADR 0018) y `20260824_grants_tablas_futuras.sql`,
  que cierra el hallazgo **H1** de [[auditoria-cuatro-rojo-20260820]]: los GRANT
  de la app alcanzan ahora a las tablas que crea **cualquier** rol, no solo el
  que aplicó la migración. **Repara** en cada pasada, **asegura** hacia adelante
  por propietario derivado de `pg_tables`, y **aborta nombrando** las tablas si
  alguna se queda fuera.

  > [!tip] Ninguna de las tres nuevas crea tabla
  > Siguen siendo **39** ([[esquema]]). `sesion_metodo` añade columna,
  > `clientes_rfc_unico` un índice único y `reautenticacion_por_defecto` **solo
  > cambia un DEFAULT, sin tocar una fila**: el recuento de tablas y el de
  > migraciones se mueven por separado, y confundirlos es lo que hizo que el
  > MOC llevara dos cifras distintas de migraciones a la vez.

  > [!success] `20260826_clientes_rfc_unico.sql` YA ESTÁ APLICADA — medido el 09/09
  > Decía aquí que estaba escrita y sin aplicar, y su propia cabecera lo repite
  > (`:4-7`): **las dos afirmaciones envejecieron**. Está aplicada en las
  > instancias, y **se aplicó limpia**: su guard —que aborta nombrando los RFC
  > repetidos— no encontró ninguno.
  >
  > Lo que sigue siendo cierto, y es lo que había que conservar de este aviso:
  > **verde en pruebas no significa aplicada en ninguna base real**, porque el
  > arnés construye el esquema desde cero en cada corrida. Se comprueba mirando
  > `schema_migrations` de la base concreta.
- Se aplican en **orden lexicográfico** del nombre, **con dos excepciones** (ver
  abajo) que declara `scripts/migrar.mjs`.
- **La tabla de control `schema_migrations` ya está en producción**, medido el
  09/09: la instancia de g500 reporta **78 aplicadas + 1 de datos pendiente**.
  La crea `20260812_schema_migrations.sql`. **La excepción es el droplet viejo**,
  que sigue en **66 sin registro** — y esa pareja (historia sin registro) es la
  firma que el runner detecta y sabe resolver, negándose a adivinar
  (`scripts/migrar.mjs:513-528`). Herramienta de migraciones de terceros
  (`migrate`, Prisma Migrate) no hay ninguna: el runner es propio y vive en
  **`scripts/migrar.mjs`** desde el 17/08 (F3.2).
- En producción se aplican **a mano como `postgres`**:
  ```
  sudo -u postgres psql -d spaces_prod -v ON_ERROR_STOP=1 -f <archivo>.sql
  ```
- El arnés de pruebas las reaplica todas desde cero
  (`apps/web/lib/test/db-e2e.ts`, `recrearEsquema()`).

> [!important] El estado real se sabe preguntándole a CADA base, y ya se puede
> Desde que `schema_migrations` está aplicada, la pregunta «¿en qué versión de
> esquema está esta máquina?» tiene respuesta sin ir a mirar a mano — que era el
> problema que la tabla venía a resolver con una instancia por owner. Lo que **no**
> cambia: el repositorio nunca sabe qué corrió en una máquina concreta. Se
> pregunta a la base:
>
> ```
> sudo -u postgres psql -d <base> -Atc "select count(*) from schema_migrations"
> ```
>
> Y si esa consulta falla porque la tabla no existe **y la base tiene datos**, es
> una instalación con historia sin registro: no se adivina, se le aplica primero
> el backfill. Ver [[preguntas-abiertas]].

## La tabla de control (`schema_migrations`)

La crea `20260812_schema_migrations.sql`. Existe porque con **una instancia por
owner** deja de haber alguien mirando: sin registro no hay forma de saber en qué
versión de esquema está un droplet.

| Columna | Para qué |
|---|---|
| `archivo` (PK) | El nombre del `.sql`, tal cual. La PK es lo que hace imposible registrar dos veces lo mismo |
| `checksum` | `sha256` del archivo aplicado, o `'backfill'` |
| `aplicada_en` | Cuándo. En las filas de backfill, cuándo se **rellenó** el registro |
| `tipo` | `esquema` o `datos`, para que el runner omita las de datos — el mismo criterio que aplicaba `deploy.yml:141-148` antes de retirarse el 31/08 |

**Sin RLS a propósito**, igual que `folios_consecutivos`: es infraestructura de
la instancia, no dato de negocio. Con RLS activa y sin `app.tenant_id` fijado
devolvería cero filas —sin error— y el runner concluiría que no hay nada
aplicado.

### El backfill, y las tres cosas que deja FUERA

Sin él, la primera corrida del runner en el droplet «aplicaría» la historia
entera: el registro nacería mintiendo. Y hasta el 17/08 habría hecho algo peor
que mentir —**abortar a mitad**—, porque dos de esas migraciones no se podían
reaplicar; eso lo arregló T-04, abajo.

La lista de 65 archivos va **escrita dentro de la migración**: un `.sql` no
puede listar un directorio (`pg_ls_dir` es de superusuario y leería el disco del
servidor de base de datos, no el repo). Y **no envejece**, que es la objeción
evidente: no es «lo que haya en `db/migrations/`», es *lo que la flota tenía
aplicado al 2026-08-12*. Un hecho histórico. Lo que se escriba mañana debe
aplicarse de verdad.

Quedan fuera, cada una por su motivo:

| Fuera | Por qué |
|---|---|
| `20260812_sin_default_tenant.sql` | Escrita pero **no aplicada en producción** (F1.2 → F1.5). Marcarla dejaría el `DEFAULT` de `tenant_id` vivo en el droplet, con el registro jurando lo contrario |
| `20260731_calendario_meses_cortos.sql` | Es `@tipo: datos`, y esas `deploy.yml` no las aplica nunca en un despliegue normal. No consta que corriera, así que no se afirma |
| La propia `20260812_schema_migrations.sql` | La registra quien la aplique, y así queda con su checksum real en vez de `'backfill'` |

**Heurística de «base con historia»:** existe `tenants` **y** tiene filas. Que la
tabla deba existir es el punto: en una base recién creada, donde ni `schema.sql`
ha corrido, no hay historia que respetar y `schema_migrations` queda vacía para
que el runner lo aplique todo. El runner **reutiliza esta misma heurística** en su
guard, en vez de inventarse otra (ver «El guard», abajo).

> [!important] Desde el 19/08 la heurística SÍ distingue una instalación nueva
> **Hasta esa fecha no lo hacía, y esta nota lo decía así**: `schema.sql` sembraba
> el tenant `rgb`, de modo que **en cuanto corría, la heurística ya decía «con
> historia»**. Era el peor sitio posible para esa frase, porque es la que se lee
> justo antes de decidir si una base es nueva o rezagada.
>
> El esquema ya no siembra ninguna organización (`db/schema.sql:598-611`, desde
> `9d609f0`), así que tras `schema.sql` una base recién nacida tiene `tenants`
> **vacía** y el backfill **no dispara**: sale por el segundo `return` del bloque,
> con el NOTICE *«Base con esquema pero sin organizaciones: no hay historia que
> respetar»* (`20260812_schema_migrations.sql:107-110`). Medido el 19/08 —lo fija
> `apps/web/lib/test/migraciones.e2e.test.ts:324-327`, que exige **cero** filas
> `'backfill'` tras la primera corrida sobre base vacía.
>
> Lo que **no** cambia: en una base que ya tiene organización —el droplet— la
> heurística sigue diciendo «con historia» en cuanto se la pregunta, así que esta
> migración solo es segura aplicada **en su turno**, después de las 65. Lo que
> desapareció es el falso positivo de la instalación recién nacida. Y la prosa de
> la propia migración (`:66-67`) todavía cuenta la versión vieja: ver el aviso del
> principio de esta nota.

## El runner (`scripts/migrar.mjs`)

Es lo que corre una instancia al actualizarse (lo invocará `update.sh`, F3.4).
Sustituye al bucle de `deploy.yml:141-148`, que reaplica **todas** las
migraciones en cada despliegue y no deja registro.

```
DATABASE_URL=postgresql://usuario:clave@host:puerto/base node scripts/migrar.mjs
                                                          node scripts/migrar.mjs --pendientes  # lista, no aplica
                                                          node scripts/migrar.mjs --con-datos   # incluye las @tipo: datos
                                                          node scripts/migrar.mjs --instalacion-nueva  # la base acaba de nacer
                                                          node scripts/migrar.mjs --forzar-checksum=AAAAMMDD_x.sql  # esa se reescribio a conciencia
```

**Códigos de salida** (`scripts/migrar.mjs:21-33`), que es lo único que mira el
`set -e` de `update.sh`: **0** nada que hacer o todo aplicado y registrado; **1**
no se puede ni empezar (falta `DATABASE_URL`, **no existe el rol de aplicación**,
argumento desconocido, no se sabe si la base es nueva o rezagada, o una bandera
afirma algo que la base desmiente);
**2** una migración falló, o se aplicaron y no se pudieron registrar; **3** el
registro y la imagen no cuentan la misma historia.

> [!warning] Se corre desde la RAÍZ del repositorio, no desde `apps/web`
> El script vive en `scripts/`, no en `apps/web/scripts/`. El comando de
> verificación de F3.2 (`Plan_Instancias_Soberanas_v3.md:994-998`) hereda un `cd
> apps/web` de su primera línea y por eso su segunda línea falla con
> `Cannot find module … apps\web\scripts\migrar.mjs`. Es un defecto del plan, no
> del runner.

| Decisión | Por qué |
|---|---|
| **Tiene que existir un rol de aplicación** —`spaces_app` o `spaces_user`—: si no, salida 1 y no se aplica nada | **13 migraciones** conceden sus GRANT a una lista blanca de dos nombres —`20260715_arr_m6_rol_restringido.sql:21` y `:38`, y el `foreach r in array array['spaces_user','spaces_app']` de otras once—, todas guardadas por existencia del rol. Con cualquier otro nombre **no conceden nada y no dan error**: el runner registra la migración como aplicada y no vuelve a intentarlo nunca. Medido el 2026-08-20 (ROJO-3). Los **dos** nombres son los que saben conceder las migraciones; lo propio de cada instancia es la **contraseña**. Un nombre libre **no es posible hoy**: una base virgen con otro nombre aborta en `20260729_licencias_permisos.sql:88-97` (archivo 52 de 70) |
| **`DATABASE_URL` obligatoria**: sin ella aborta con salida 1 | Desviación consciente de `apply-migration.mjs:16-24`, que cae en un default local. Ese default es la base de **desarrollo con datos reales**, cuyo rol `spaces` es superusuario con `BYPASSRLS`. Es lo que T-02 le quitó a `bootstrap-auth.mjs`, y aquí pesa más: este script ejecuta **DDL** |
| Solo imprime `host:puerto/base` | El destino se registra **sin credenciales**, igual que `apply-migration.mjs:28-37` |
| Sin registro **y con datos** = se para y pregunta (salida 1) | La heurística que mira ahí —la del backfill— no distingue una instancia rezagada de una recién instalada, y las dos suposiciones hacen daño en silencio. Ver «El guard», abajo |
| `--instalacion-nueva` **se verifica** contra la base (salida 1 si no se sostiene) | Una afirmación que nadie comprueba es una heurística con otro nombre. Ver «La bandera afirma, y se comprueba», abajo |
| Una migración ya aplicada que cambió en disco **aborta** (salida 3) | El registro guarda el `sha256` de lo aplicado. Si el archivo de la imagen ya no es ese, nadie sabe describir el estado sobre el que se aplicaría lo pendiente. Ver «La historia tiene que cuadrar», abajo |
| La tabla de registro la crea una migración, no el runner | El runner **no duplica ese DDL**: una segunda copia es la forma de que las dos dejen de coincidir. Lo aplicado antes de que la tabla exista se registra en cuanto aparece |
| Cada archivo con **su propia transacción** | **48 de los 68** traen su `begin; … commit;`, y envolverlos en otra no anida: el `commit` de dentro cerraría el de fuera. Los otros 20 viajan como sentencia simple, que Postgres ejecuta en su transacción implícita. En los dos casos, si el archivo falla no queda aplicado a medias. Se aborta **sin registrarlo** y con el nombre del archivo en el error (salida 2) |
| Si aplica y **no puede registrar**, salida 2 | El insert del registro también puede fallar (permisos, disco, réplica en solo lectura). Escapaba sin capturar, o sea salida **1 con volcado de pila** —«no se pudo ni empezar»— sobre una base que sí cambió. El 2 es lo que un `set -e` necesita distinguir para saber si hay que ir a mirar |
| Las `@tipo: datos` se **omiten** y se nombran | Mismo criterio que `deploy.yml:151-159`: reescriben filas y no se deshacen solas. Pero una migración que no se aplica y que nadie menciona es una que se olvida |
| El tipo se lee de la **primera línea** | `20260812_schema_migrations.sql` **menciona** la cadena `-- @tipo: datos` en su prosa (`:44` y `:168`). Un filtro por «el archivo contiene la marca» se saltaría, en silencio, justo la migración que crea la tabla de registro. Lo ancla `scripts/migrar.test.ts` |

### El guard: «sin registro» NO significa «instancia nueva»

Era la suposición del primer runner, y en el único servidor que hoy existe es
exactamente al revés: el droplet lleva meses con las migraciones aplicadas a mano
y **sin** `schema_migrations`, porque la crea una migración que nadie ha aplicado
todavía. Leído como «instancia nueva», el runner le reaplicaba **su historia
entera**.

**Hasta el 19/08 la heurística que el runner reutiliza aquí —la del backfill:
existe `tenants` y tiene filas— no las distinguía**, porque después de
`schema.sql` las dos enseñaban el tenant `rgb` y ninguna tenía registro. Desde que
el esquema nace sin organización (`db/schema.sql:598-611`) **sí las separa**: una
base recién creada tiene `tenants` vacía y este guard ya no le sale al paso. La
pregunta explícita se queda de todas formas —una heurística que hoy acierta no es
una respuesta— y sigue habiendo una segunda señal, la de `testigosDeHistoria()`,
que es la que **verifica** la bandera (ver «La bandera afirma, y se comprueba»).
Lo escribe así el propio runner en `scripts/migrar.mjs:377-386`. **Las dos
suposiciones hacen daño, por lados opuestos:**

| Suposición equivocada | Qué pasa |
|---|---|
| La rezagada tratada como nueva | Reaplica la historia. Desde T-04 la cadena aguanta una segunda pasada, pero una base parada en la ventana `[20260723, 20260807)` **aborta a mitad** y queda con migraciones aplicadas y **cero** registradas |
| La nueva tratada como rezagada | El backfill da por aplicadas 65 migraciones que **nunca corrieron**, y `schema.sql` es un SUBCONJUNTO de lo desplegado (le faltan 143 columnas, `db-e2e.ts:107-112`). El esquema queda incompleto **sin dar un solo error** |

Así que **el runner no adivina: se para con salida 1 y pregunta**, nombrando las
dos salidas — aplicar primero `20260812_schema_migrations.sql` si la instancia
tiene historia, o repetir con `--instalacion-nueva` si acaba de nacer. La
heurística de «base con historia» es la **misma, literal**, que la del backfill
(`20260812_schema_migrations.sql:99-110`): existe `tenants` y tiene filas. Si las
dos divergieran, runner y backfill discreparían sobre qué es una instancia nueva,
y esa discrepancia no da error: deja un registro que miente.

### La bandera afirma, y se comprueba

`--instalacion-nueva` declara un hecho —«esta base acaba de nacer»— y **el runner
lo verifica antes de creérselo**. Las dos direcciones, porque las dos hacen daño:

| Sobre qué base | Qué pasa |
|---|---|
| Con `schema_migrations` | Se rechaza (salida 1): el registro desmiente a la bandera, y quien la teclea cree estar hablando de otra base |
| Sin registro pero **con historia** | Se rechaza (salida 1) nombrando las tablas que la delatan y quién las crea. **No se aplica nada** |
| Recién nacida (rol de app + `schema.sql`) | Se acepta, y lo dice en voz alta: `--instalacion-nueva verificada: ninguna de las 11 tablas …` |

La segunda fila es la que faltaba, y no era un caso rebuscado: **el mensaje del
guard le pone al operador esa línea exacta para copiar**. Tecleada sobre el
droplet de hoy —que es rezagado, no nuevo— le reaplicaba las 67 migraciones **con
salida 0**, en silencio.

**La señal se DERIVA del repositorio, no se escribe a mano:** `schema.sql` dice
qué tablas trae una instalación recién nacida (es lo único que se le aplica, con
el rol de app), y las migraciones dicen cuáles añaden ellas. La diferencia son
**11 tablas** —`almacen_activos`, `password_resets`, `licencias`,
`identidades_externas`…— que en una base recién nacida **no pueden existir**. Si
alguna existe, la bandera miente. Las dos partes viajan en la imagen
(`Dockerfile:94-95` copia `db/schema.sql` y `db/migrations`), así que la
derivación funciona igual en el droplet que en el repo.

> [!warning] Por qué tablas y no índices, y por qué eso importa
> Los índices darían más resolución y también **falsos positivos**: un
> `constraint … unique` declarado dentro de un `create table` de `schema.sql`
> crea un índice con ese nombre **sin** que haya ningún `create index` que lo
> delate, así que se derivaría como testigo y una instalación legítima quedaría
> rechazada — justo lo que la bandera existe para permitir. Un nombre de **tabla**
> solo puede venir de un `create table`, y eso se lee igual de bien en los dos
> lados.

**Cobertura y su límite, dicho en voz alta:** la primera migración que crea tabla
propia es `20260716_doohmain_playlogs.sql`, así que una base parada **antes** de
esa fecha es indistinguible de una nueva por este criterio. Ninguna instancia real
está ahí (el droplet va por `20260810`) y **la ventana peligrosa —`[20260723,
20260807)`, donde reaplicar aborta a mitad— queda cubierta desde su primer
archivo**, que es `20260723_almacen.sql`.

**Fail-closed en las tres formas de no poder verificar** —sin `schema.sql` que
leer, sin señal derivable, o sin poder preguntárselo a la base—: salida 1 y no se
aplica nada. Una verificación que ante la duda deja pasar no verifica, decora.

> [!important] La señal puede caducar, y hay un canario para que se oiga
> El día que `almacen_activos` se renombre, se retire o entre en `schema.sql`, la
> derivación pierde cobertura **en silencio**. Por eso `scripts/migrar.test.ts`
> lleva un caso escrito a mano —el único nombre cableado de todo el mecanismo— que
> se pone **rojo** ese día. Quien lo vea: comprobar que quedan testigos
> suficientes y volver a elegir el canario, no borrar la prueba.

> [!note] La bandera **no** desaparece a favor de la señal
> Sería tentador dejar que el runner decidiera solo mirando los testigos. No:
> convertiría una pregunta explícita en otra heurística, y esa heurística es
> **fail-open** —una base sin testigos se daría por nueva sin que nadie lo haya
> afirmado—. Descartado expresamente el 17/08. La bandera se queda; lo que gana es
> comprobación.

> [!danger] El orden importa y no es simétrico
> Sobre una instalación recién creada, aplicar `20260812_schema_migrations.sql`
> **antes** que el resto es justo lo que NO hay que hacer: su backfill da por
> aplicadas las 65 históricas. En una instalación nueva esa migración debe llegar
> **en su turno**, aplicada por el runner después de las 65 — que es lo que el
> propio archivo asume al decir que «acaban de aplicarse en esta misma pasada»
> (`:66-70`).

Lo cubren **cinco** casos en `migraciones.e2e.test.ts`, que montan el droplet de
hoy (rol de app → `schema.sql` → la historia anterior al corte, sin registro) y
comprueban que el runner **se niega y no toca la base**, que `--pendientes`
tampoco contesta «Aplicadas: 0», que **`--instalacion-nueva` tampoco cuela sobre
esa base**, y que tras aplicar el registro el runner aplica **solo lo que falta**
— las 65 filas siguen marcadas `'backfill'`, que es el rastro que dejaría lo
contrario.

> [!warning] El runner NO levanta una base virgen él solo
> `20260729_licencias_permisos.sql:96-97` aborta si no existe un rol de
> aplicación con grants, y **13 migraciones** dependen de ese rol. La secuencia
> real de una instancia es **crear el rol de app → `schema.sql` → migraciones**,
> y de las dos primeras hoy no se encarga nadie: `Dockerfile:94-95` copia solo
> `db/schema.sql` y `db/migrations`, y `db/dev-rol-app.sql` no viaja en la
> imagen (además es de desarrollo: en producción el rol es `spaces_user`).
> `recrearEsquema()` lo resuelve aplicando `dev-rol-app.sql` primero, y la prueba
> de la base vacía reproduce ese mismo prólogo. Queda abierto para el
> aprovisionamiento (Fase 5) — que además es **quien tendrá que pasar
> `--instalacion-nueva`**: es el único que sabe con certeza que la base acaba de
> nacer.

> [!danger] El ASSERT de `20260812_schema_migrations.sql:221-223` y este runner
> Ese ASSERT comprueba `archivo >= '20260812'` sobre **toda** la tabla, sin
> distinguir una fila del backfill de una que ponga legítimamente el runner. En
> cuanto el runner registre `20260812_schema_migrations.sql` o
> `20260812_sin_default_tenant.sql`, **reaplicar esa migración aborta** — y
> `deploy.yml:141-148` reaplicaba todas en cada despliegue.
>
> **Esa mitad del riesgo desapareció el 2026-08-31: F3.6 retiró `deploy.yml`**,
> así que ya no existe el workflow que abortaría. Lo que **no** desaparece es el
> ASSERT: sigue en la migración, y sigue abortando si alguien reaplica esos dos
> archivos después de que el runner los registre. El disparador ahora sería
> `update.sh`, no el workflow viejo.

### La historia tiene que cuadrar: el checksum de lo ya aplicado (F3.3, 17/08)

`schema_migrations.checksum` guarda el `sha256` de lo que se aplicó. Desde el
17/08 el runner **lo compara** antes de tocar nada: si un archivo ya registrado
llega con otro contenido, la instancia **se niega a actualizarse** (salida 3),
nombra el archivo y enseña **los dos checksums**. Escribir el checksum ya lo
hacía F3.2; lo que faltaba —y es lo que añade F3.3— era compararlo.

Que la comprobación vaya **antes de todo**, incluido `--pendientes`, es el punto:
«aborta» tiene que significar *sin tocar nada*, no *a mitad*. Y `--pendientes` es
la orden que se teclea justo antes de actualizar, así que tampoco puede callarse.

| Fila del registro | Qué hace el runner |
|---|---|
| Checksum real que **coincide** | Sigue: la migración está aplicada y no se reaplica |
| Checksum real que **no** coincide | **Salida 3**, sin aplicar nada, nombrando archivo y los dos hashes |
| `'backfill'` | **Se la salta a conciencia** |
| Archivo pendiente (sin fila) | Nada que comparar: se aplica |

> [!important] La excepción de `'backfill'` es lo que impide negarse a actualizar la flota entera
> Esas filas son las 65 migraciones que el droplet aplicó **a mano** antes del
> 2026-08-12; nadie guardó el hash de origen, y por eso
> `20260812_schema_migrations.sql:51-56` deja escrito que la marca existe *«para
> que la comprobación de integridad de F3.3 se las salte a conciencia»*.
> Inventar hoy un checksum afirmaría que lo aplicado coincide con lo que hay en
> disco, que es precisamente lo que no se sabe.
>
> **No es teórico: T-04 editó dos de esos archivos.** Medido en las dos
> direcciones, ninguna muerde: en el droplet están marcados `'backfill'` y se
> saltan; y en una **instalación nueva** el runner los aplica él mismo y los
> registra con su checksum real —calculado sobre el archivo ya editado—, así que
> coinciden. (En una instalación nueva **no queda ni una fila `'backfill'`**, y
> desde el 19/08 por **dos** motivos que apuntan al mismo sitio: el backfill ni
> siquiera dispara —`schema.sql` dejó de sembrar organización, así que sale por su
> NOTICE «Base con esquema pero sin organizaciones»—; y aunque disparara, el `on
> conflict … do update` del runner (`scripts/migrar.mjs:631-632`) reescribiría esas
> 65 filas con el checksum real en la misma pasada. Lo mide
> `apps/web/lib/test/migraciones.e2e.test.ts:324-327`.)

**`--forzar-checksum=<archivo>` es el escape, y exige el nombre del archivo.**
Desviación consciente del paso 3 de F3.3, que la describe sin argumento:

- **suelta, perdonaría a bulto** cualquier migración alterada, presente y futura
  — justo lo que la comprobación existe para impedir— y se quedaría puesta para
  siempre en el `update.sh` de alguien. Sin nombre, **salida 1**;
- nombrando el archivo, perdonar es una decisión sobre **uno concreto**, y el
  runner **puede comprobarla**: si ese archivo no diverge —o está registrado como
  `'backfill'`, donde no hay nada que forzar—, **salida 1**. Es la lección que
  costó dos ciclos con `--instalacion-nueva`, aplicada a lo que aquí sí se puede
  verificar: la bandera no afirma un estado de la base, afirma una decisión sobre
  un archivo, y lo verificable es que ese archivo sea de verdad el que diverge;
- **no reaplica nada**: pone al día lo que el registro *afirma*. Actualiza el
  `checksum` y **no** `aplicada_en` — esa fecha dice cuándo se aplicó el archivo,
  y forzar el checksum no lo aplica. Con eso el escape **no se vuelve
  permanente**: la corrida siguiente ya no necesita la bandera.

> [!note] Lo que F3.3 deja fuera, dicho en voz alta
> Una fila registrada **cuyo archivo no viaja en la imagen** también es una
> discrepancia —una instancia por delante de su propia imagen— y **no** dispara
> nada: la comprobación solo mira los archivos que están en los dos lados. Se dejó
> fuera a propósito: F3.3 es sobre contenido alterado, y abortar ahí rechazaría de
> paso el día que se retire una migración del repositorio, que merece su propia
> decisión.

Lo cubren **ocho** casos en `migraciones.e2e.test.ts`, sobre una base desechable
que llega al estado del droplet ya puesto al día —así conviven filas `'backfill'`
y filas con checksum real—: la alterada aborta con 3, **con `--con-datos` la
migración de datos pendiente sigue sin aplicarse** (prueba de que aborta antes del
bucle), `--pendientes` tampoco calla, la fila `'backfill'` se salta, y las tres
formas de usar `--forzar-checksum` (acepta y pone al día; rechaza el archivo que
no diverge; rechaza la bandera suelta).

## La cadena tiene que poder REAPLICARSE (T-04, 17/08)

`deploy.yml:141-148` reaplica **todas** las migraciones de esquema en cada
despliegue y confía en que sean idempotentes. Esa confianza **no la comprobaba
nadie**: `recrearEsquema()` las aplica siempre sobre una base recién vaciada, o
sea que ejercita la primera pasada y **nunca la segunda**. Por eso el repo llegó
al 17/08 con dos migraciones de julio que abortaban al reaplicarse, y se
descubrieron auditando F3.2 en vez de en CI.

| Rotura | Error | Por qué |
|---|---|---|
| `20260720_hard1_usuarios_rls.sql` | `cannot change return type of existing function` | `create or replace` no puede devolver `auth_usuario_por_sesion` a su forma de julio después de que `20260804_reautenticacion_individual.sql:70-71` le añadiera la columna `debe_cambiar_password` |
| `20260729_datos_contrato_documento.sql` | `constraint "contrato_dia_pago_ck" ... already exists` | `add constraint` **no admite `IF NOT EXISTS`** en Postgres |

Fueron **dos, no una**: la primera aborta la pasada y tapa a la siguiente, así
que el censo hay que hacerlo continuando tras cada fallo.

> [!important] La causa NO es la que quedó escrita el 17/08
> El veredicto de F3.2 ([[07-Agentes/ejecucion-plan-v3]]) atribuye el cambio de tipo de
> retorno a `20260806_identidades_externas.sql` y `20260807_password_resets_rls
> .sql`. **No es así**, y se comprueba en un grep: esas dos crean funciones
> nuevas y propias (`auth_usuario_por_identidad`, `auth_reset_por_token`) y no
> tocan las de julio. Quien redefine `auth_usuario_por_sesion` es
> `20260804_reautenticacion_individual.sql:70-71`, y lo dice en su propio
> comentario (`:65-69`).

**El patrón: guarda delante, no cambio de semántica.** Cada edición es un no-op
en una instalación limpia:

- `20260729_datos_contrato_documento.sql` envuelve los dos `add constraint` en un
  `do $$ … if not exists (select 1 from pg_constraint …) $$`, que es el patrón ya
  usado en `20260715_arr_m2_tablas.sql:45-59`.
- `20260720_hard1_usuarios_rls.sql:78-101` guarda la creación de
  `auth_usuario_por_sesion` con `to_regprocedure(...) is null`. Aquí **no** se usó
  el `drop function if exists` habitual, y la razón está escrita en el archivo
  (`:59-77`): dropear y recrear **degradaría** la función a la versión de 7
  columnas durante los segundos que la cadena tarda en volver a la migración de
  agosto, y `auth.ts:116-117` pide `debe_cambiar_password` en **cada** petición
  autenticada. Si la cadena abortara en ese hueco (`ON_ERROR_STOP=1`), la
  instancia se queda sin resolver ni una sesión.

Lo cubre **`apps/web/lib/test/reaplicacion.e2e.test.ts`** (4 casos): monta el
prólogo real de una instancia, aplica la cadena tres veces sobre la misma base y
comprueba además que **el esquema converge** — una reaplicación que no da error
pero deja una función en su forma vieja sería el mismo fallo silencioso, sin
rojo. El censo lista **todas** las roturas, no solo la primera.

> [!note] Editar el archivo cambia su checksum, y aun así **no** dispara F3.3
> Ya no es una previsión: F3.3 está implementada desde el 17/08 y se midió.
> En el droplet estas migraciones están registradas por el backfill con el valor
> literal `'backfill'`, y `20260812_schema_migrations.sql:51-56` declara que esa
> marca existe *«para que la comprobación de integridad se las salte a
> conciencia»*. Como el checksum de origen nunca se guardó, no hay nada con lo
> que comparar y no hay alarma que disparar. **En una instalación nueva tampoco
> muerde, pero por el motivo contrario**: ahí las aplica el runner y las registra
> con el checksum del archivo **ya editado**, así que cuadra. Ver «La historia
> tiene que cuadrar», arriba.

## Dos migraciones cuyo nombre miente sobre el orden

El mapa `ANTES_DE` vive en **`scripts/migrar.mjs:67-74`** (verificado el 2026-10-05) y se declara **una sola
vez**: `db-e2e.ts` tenía su copia y desde el 17/08 la importa (`ordenar()`). Dos
copias divergen, y divergir aquí significa que las pruebas apliquen en un orden y
el droplet en otro. **Si aplicas por orden alfabético a ciegas, estas dos
fallan:**

| Debe ir ANTES | Que | Por qué |
|---|---|---|
| `20260720_hard1_usuarios_rls.sql` | `20260720_hard1_rls_todas_tablas.sql` | La segunda comprueba que `usuarios` ya tenga RLS+FORCE, y la pone la primera (`r` < `u`) |
| `20260727_contrato_incompleto_enum.sql` | `20260727_contrato_incompleto.sql` | La segunda usa el valor `'INCOMPLETO'`, y lo añade la primera (`.` < `_`) |

No se renombraron a propósito: *«renombrar migraciones ya aplicadas confunde a
quien compare el repo con lo desplegado»* (`scripts/migrar.mjs`).

## Hitos

> [!success] 2026-08-28 · Estas CINCO ya están aplicadas en el PADRE
> Esta tabla decía de ellas «escrita, NO aplicada en producción», y era cierto
> cuando se escribió. **Hoy no.** No hace falta comprobarlas una a una: el
> recuento lo zanja.
>
> El PADRE marcaba **73 aplicadas** en sus dos bases —`spaces_prod` y
> `spaces_demo`— cuando `db/migrations/` tenía **74 archivos**, medido el 27/08 y
> el 28/08 (`docs/evidencias/despliegue-padre-20260827.md`, paso V12). La única
> que faltaba era **`20260731_calendario_meses_cortos.sql`**, que el runner omite
> a propósito por ir marcada `-- @tipo: datos` y solo entra con `--con-datos`.
>
> **74 − 1 = 73.** El conteo cuadraba.

> [!warning] Esa cuenta ya no es la de hoy — hay una migración más (31/08)
> El repositorio tiene **75** archivos desde el 28/08:
> `20260828_reautenticacion_por_defecto.sql`, que **no lleva `@tipo`** y por
> tanto cuenta como de esquema. La cuenta esperada pasa a ser **75 − 1 = 74**.
>
> **Que el PADRE la tenga aplicada NO está comprobado aquí**: esta revisión se
> hizo contra el repositorio y no se entró al servidor. Es una lectura, y la
> corre una persona:
>
> ```bash
> # En el PADRE, contra cada base:
> psql -d spaces_prod -c "select count(*) from schema_migrations;"
> ```
>
> Si da 73, falta aplicarla, y su efecto importa: es la que hace que **toda
> organización nueva nazca pidiendo la contraseña** en las ocho rutas sensibles,
> tres de ellas de dinero. Ver [[finanzas-y-cobranza]].

| Migración | Qué cambió |
|---|---|
| `20260629_bitacora_append_only.sql` | `acciones` deja de poder editarse |
| `20260715_arr_m2_tablas.sql` | `predios`, `arrendador_razon_social` |
| `20260715_arr_m5_rls_failclosed.sql` | **Primer endurecimiento de RLS** |
| `20260715_arr_m6_rol_restringido.sql` | Rol de app sin BYPASSRLS |
| `20260716_control_cambios.sql` | `sesiones.desbloqueo_expira_en` |
| `20260720_hard1_usuarios_rls.sql` | `usuarios` FORCE + las 3 funciones `auth_*` + ASSERT del rol |
| `20260720_hard1_rls_todas_tablas.sql` | Fail-closed en 16 tablas + funciones de token público |
| `20260723_password_resets.sql` | Recuperar contraseña |
| `20260727_contrato_incompleto_enum.sql` | Valor `INCOMPLETO` (ADR 0001) |
| `20260728_cobro_parcialidades.sql` | Cobro en cuotas |
| `20260729_firma_contrato.sql` | `contrato_firmas` |
| `20260804_folios_consecutivos.sql` | Fin de los folios aleatorios |
| `20260804_reautenticacion_individual.sql` | ADR 0009 — quita el secreto compartido |
| `20260805_config_negocio_por_tenant.sql` | ADR 0011 |
| `20260805_objetos_solo_en_prod.sql` | **Ver abajo** |
| `20260806_identidades_externas.sql` | ADR 0012 — aplicada en prod el 07/08 11:13 |
| `20260807_password_resets_rls.sql` | `password_resets` pasa a fail-closed — aplicada en prod el 10/08 09:14 |
| `20260810_notificaciones_archivada_en.sql` | `notificaciones.archivada_en` |
| `20260810_arrendadores_rfc_unico.sql` | `arrendadores_tenant_rfc_uq` — un RFC, un propietario (ADR 0013) |
| `20260812_sin_default_tenant.sql` | Retira el `DEFAULT` de `tenant_id` de las 23 tablas — **aplicada en el PADRE** (ver el aviso del 28/08) (eso es F1.2 → F1.5) |
| `20260819_semilla_rol_permisos.sql` | El catálogo de permisos viaja con el código: **25 filas · 8 módulos · 3 roles** (ver abajo) — **aplicada en el PADRE** (ver el aviso del 28/08), donde es no-op |
| `20260812_schema_migrations.sql` | Nace la tabla de control y su backfill (F3.1) — **aplicada en el PADRE** (ver el aviso del 28/08). Va **antes** que `sin_default_tenant` por orden lexicográfico (`c` < `i`), que es justo el orden que se quiere: así el runner registra las 65 históricas y aplica de verdad la de F1.2 |
| `20260820_catalogo_permisos_completo.sql` | El catálogo COMPLETO: **41 filas · 9 módulos · 5 perfiles** (ver abajo) — **aplicada en el PADRE** (ver el aviso del 28/08). Cierra ROJO-2: hasta el 20/08 había **dos** catálogos y ganaba el que corriera último |
| `20260820_grants_rol_app.sql` | Los GRANT del rol de aplicación **sin lista blanca**: concede a los candidatos que existan y **aborta si no hay ninguno** (ROJO-3) — **aplicada en el PADRE** (ver el aviso del 28/08). El nombre se **declara** con `ROL_APP` / `space_os.rol_app`, y sin declaración valen `spaces_app` y `spaces_user`, así que **el droplet actual se actualiza sin tocarle el rol**. ⚠️ Límite medido: una base virgen con nombre nuevo aborta antes, en `20260729_licencias_permisos.sql:88-97` (archivo 52 de 70) |

## La migración que revela el mayor riesgo del proyecto

`20260805_objetos_solo_en_prod.sql` documenta que **hasta el 05/08/2026 el
repositorio no podía construir una base de datos que funcionara**.

Al montar las pruebas de integración se comparó columna a columna una base
levantada desde el repo contra `spaces_prod`: **faltaban 27 columnas**, de tres
objetos creados a mano en producción y nunca versionados.

No era cosmético:
- `creativos-repo.ts:103` hace `update creatividades set retirado_en = now()` →
  **retirar un creativo fallaba** en cualquier entorno nuevo.
- `playlogs-repo` consultaba dos tablas de caché de DOOHmain que nada creaba.

> [!danger] La lección que hay que conservar
> Un objeto creado a mano en producción y no versionado **no falla donde se
> creó**: falla en el entorno nuevo, o en la recuperación desde cero, que es el
> peor momento posible. Cualquier cambio de esquema va como migración, siempre.

## El catálogo de permisos también estaba solo en la base (19/08)

Exactamente la misma lección de la sección anterior, cuatro días después y en
otra tabla: **`rol_permisos` se configuró a mano y nunca entró al repositorio.**

Medido antes de escribir la migración:

| Base | `rol_permisos` |
|---|---|
| Recién aprovisionada (rol de app → `db/schema.sql` → `migrar.mjs --instalacion-nueva`) | **5 filas · 1 módulo** |
| De desarrollo | **25 filas · 8 módulos · 3 roles** (antes del 20/08; con la migración del 20/08, **41 · 9 · 5**) |

`db/schema.sql:75-80` crea la tabla vacía y el único sembrado que viajaba en la
cadena era `20260804_modulo_inventario.sql:22` — las cinco filas de `inventario`
del ADR 0010. Las otras veinte no estaban en ninguna parte de lo que se
despliega.

> [!danger] Y no hay red debajo: el Dueño no tiene atajo
> `permisosDeRol` y `tienePermiso` (`apps/web/lib/server/auth.ts:126-142`) son
> consultas directas a la tabla, **sin excepción para ningún rol**, y `exigir()`
> es fail-closed. Con cinco filas de `inventario`, el Dueño de una instancia
> recién creada entraba y la veía **entera cerrada** — ni Administración, desde
> donde da de alta a su equipo. No es una fuga: es una instancia inservible
> desde el minuto uno. Bloqueaba F4.4 y toda la Fase 5.

`20260819_semilla_rol_permisos.sql` sembró las 25 y
`20260820_catalogo_permisos_completo.sql` las lleva a **41 · 9 · 5**, las dos
con `on conflict do nothing`. Tres decisiones que conviene no rehacer:

- **Migración y no `bootstrap-auth.mjs`** (decisión de Jochelo, 19/08). El
  catálogo es configuración de producto, idéntica en toda la flota, y así llega
  también a las instancias que ya existan cuando se actualicen. El bootstrap
  crea la identidad de **cada** instancia, que es lo contrario.
- **No lleva `-- @tipo: datos`.** Con esa marca el runner la saltaría salvo
  `--con-datos` y `deploy.yml:141-148` no la aplicaría nunca, así que la
  instancia nueva seguiría naciendo sin permisos. Mismo criterio que
  `20260804_modulo_inventario.sql`, que tampoco la lleva.
- **El ASSERT comprueba PRESENCIA, no el total.** Un `count(*) = 25` abortaría
  en cualquier base donde alguien haya concedido un permiso de más a propósito
  —`apps/web/scripts/a4-candado-banco.mjs:101` hace justo eso— y negarse a
  actualizar la flota por eso sería peor que el problema.

> [!important] Lo que la migración del 19/08 dejaba sin decidir, DECIDIDO el 20/08
> Aquella se negó a sembrar `imprenta` y los perfiles `IMPRENTA` y `FINANZAS`
> porque hacerlo era **inventar política de acceso**, y eso se decide, no se
> deduce. Quedó medido y esperando decisión, y la decisión llegó al cerrar
> **ROJO-2**: manda el contenido que llevaba el alta y se adopta **entero**.
>
> `20260820_catalogo_permisos_completo.sql` añade **16 filas** sobre aquellas 25:
>
> | Perfil | Gana |
> |---|---|
> | **DUEÑO** (19 → 24) | `imprenta` completo, `operaciones: aprobar`, `network: crear` |
> | **OPERACIONES** (1 → 5) | `operaciones: ver/crear`, y mirar `comercial` e `imprenta` |
> | **IMPRENTA** (0 → 3) | `imprenta: ver/crear` y mirar `operaciones`. **Sin `aprobar`** |
> | **FINANZAS** (0 → 4) | `finanzas: ver/crear/**facturar**` y el tablero |
>
> `facturar` para FINANZAS es **dinero irreversible (R4)** y va por decisión
> expresa: un Finanzas que no puede facturar obliga al Dueño a hacer el trabajo
> diario, y eso acaba con todo el mundo entrando como Dueño — que es peor. La
> traza de quién facturó no cambia. `CLIENTE` sigue fuera, por el ADR 0010.

> [!warning] Esto AMPLÍA permisos en instancias que ya existen
> La migración es aditiva, así que al actualizarse desarrollo y el droplet
> **ganan filas**. No es un efecto colateral: es la decisión. Pero conviene
> decirlo antes, no descubrirlo después en un tablero de producción.

Lo fija `apps/web/lib/test/permisos-semilla.e2e.test.ts` (6 casos, dos bases
desechables): la receta completa deja **41 · 9 · 5**, el reparto por perfil es
24/5/5/3/4, reaplicar las dos migraciones no duplica, una base que ya las tenía
no cambia, y —el que importa— un Dueño recién creado obtiene sus **nueve**
módulos **a través de `permisosDeRol`**, que es la función de la que cuelgan
`/api/auth/login`, `/api/auth/me` y `/api/estado`. Al Dueño ya no le queda **ni
un área cerrada**.

## Antes de aplicar en producción

Del `Runbook_Deploy_Fase1_Arrendadores.md` y `DESPLIEGUE_GOOGLE.txt`:

1. **Respaldo** `pg_dump` comprimido, con nombre y hora.
2. **Ensayo en rollback**: correr la migración dentro de una transacción que
   termine en `ROLLBACK` y comprobar salida 0.
3. Aplicar con `ON_ERROR_STOP=1`.
4. **Verificar el resultado**, no solo que no diera error (p. ej. `rls=t`,
   `force=t`, la función creada).
5. Anotar en una nota `DESPLIEGUE_*.txt` que ya se ejecutó, con la hora.

## Orden de despliegue

> [!warning] Migración primero, código después
> ADR 0009 lo deja escrito: al revés, el código lee columnas que no existirían.
> La excepción es una función **apagada por flag** (caso de Google), donde el
> código pudo viajar antes porque, apagado, nada tocaba la tabla nueva — y eso
> **se comprobó expresamente** antes de desplegar.

## Relacionadas
[[esquema]] · [[multi-tenancy-y-rls]] · [[entorno-y-despliegue]] ·
[[zonas-de-riesgo]] · [[convenciones]] · [[MOC-Proyecto]]

## 2026-09-01 · `20260901_doohmain_tracking.sql`

Las **tres tablas de seguimiento de DOOHmain** —`doohmain_remote_campaigns`,
`doohmain_remote_lists` y `media_uploads`— entran al registro de migraciones.

**Por qué importa que estén aquí y no sueltas.** Son las que sostienen la
**idempotencia de las publicaciones**: registran qué campaña, qué arte y qué
sublista ya existen en DOOHmain para que un reintento no publique dos veces. Su
DDL vivía en `doohmain_sdk/schema.sql` con la instrucción «aplicar una vez a
mano», y la auditoría del 2026-09-01 encontró que **nadie las aplicaba en una
instancia nueva**: `provision-instancia.sh` corre `db/schema.sql` y
`db/migrations/`, y ese archivo no está en ninguno de los dos.

> [!warning] No llevan `tenant_id` ni RLS, y es una decisión
> Aceptada a sabiendas el 2026-09-01: en el modelo de instancias soberanas cada
> instancia es de un solo owner. **El riesgo, si alguna vez alojara dos
> organizaciones**: el `unique (version)` las haría chocar, y la segunda vería la
> campaña de la primera como «ya publicada». Hoy no ocurre — el PADRE es el único
> con dos organizaciones y no publica. Cerrarlo de verdad exige tocar el SDK de
> Python.

> [!tip] Concede los permisos ella misma, y no por omisión
> No se apoya en el `alter default privileges` de `20260820_grants_rol_app.sql`,
> que se escribió **sin `for role`** — hallazgo H1 del 24/08. Si esta migración la
> aplicara otro rol, las tres tablas nacerían **sin permisos y sin error**, y el
> SDK publicaría bien sin poder registrar que publicó: el reintento duplicaría.

## `20260917_costos_ot_por_tipo.sql` — el costo de una OT deja de estar a fuego

Añade `config_negocio.costos_ot jsonb not null default '{}'` con un CHECK de
forma (`jsonb_typeof = 'object'`) y su bloque de comprobación. Retira la
constante `COSTO_OPERATIVO_POR_OT = 1500` de `apps/web/lib/data/derive.ts:254`
al código compartido `apps/web/lib/costos-ot.ts`. Detalle en
[[02-Backend/operaciones-y-ot]] y [[02-Backend/reportes-rentabilidad]].

> [!tip] El CHECK de forma existe porque el fallo sin él no da error
> Un `'[]'` o un `'3'` entrarían en la columna y el lector los trataría como
> «sin configurar» **en silencio**. Es el modo de fallo que este repo persigue:
> no revienta, solo miente. Con el CHECK es un 23514 en la escritura.

Aplicada y reaplicada **en local sobre una base desechable** el 17/09 (creada y
borrada en el mismo Postgres del 5433, sin tocar `spaces` ni `spaces_e2e`):
segunda pasada sin error, `costos_ot` = `jsonb` `NOT NULL` con default `'{}'`,
el arreglo rechazado por el CHECK y el objeto aceptado. **Contra ningún
servidor.**

**Hay 84 archivos en `db/migrations/`** y **44 tablas**, medidos el 2026-09-18
con `node scripts/recuentos.mjs`, que existe justo para que esta cifra no se
vuelva a mantener a mano — este párrafo la ha tenido mal **tres veces**. Ya
caducó otra vez con la del 21/09 de abajo: vuelve a correr el script si la
necesitas, no sumes a mano. **Al 2026-10-05 da 106 archivos y 57 tablas** —y
caducará igual—.

> [!success] 2026-09-21 — `20260921_restaura_contrasena_compartida_cambios.sql`
> Trae de vuelta `tenants.cambios_password_hash` (ADR 0036, enmienda al 0009 —
> la del 04/08 se retiró a propósito y no se edita). Añade además
> `sesiones.desbloqueo_es_propio`: distingue si el desbloqueo vigente se
> concedió con la contraseña PROPIA o con la compartida, porque solo la propia
> sirve para `exigirReautenticacionSiempre` (resetear la contraseña de un
> tercero). Aditiva, sin `drop`. Verificada aplicándola dos veces seguidas
> contra Postgres real (segunda vez: `UPDATE 0` en las dos sentencias, sin
> error) y ejercitada de nuevo por la cadena completa de migraciones en el
> arnés de e2e (41 archivos / 461 pruebas). Detalle del mecanismo en
> [[02-Backend/autenticacion-y-sesion]].

> [!important] Las dos del 18/09, que no constaban en esta nota
> Se añadieron sin su entrada aquí, contra la regla 4 de `AGENTES.md`:
>
> **`20260918_consumos_energia.sql`** — el recibo de luz por predio y mes, con
> RLS fail-closed y FORCE, unicidad por `(tenant_id, predio, periodo, medidor)`
> con `coalesce` para que dos recibos SIN medidor no entren los dos, y anclaje
> excluyente a predio **o** a pantalla suelta, porque `sitios.predio_id` es
> nullable y el consumo de una pantalla sin predio no tendría dónde ir.
>
> **`20260918_entidad_tenant_compuesto.sql`** — **la que cierra el agujero R2.**
> Añade `unique (id, tenant_id)` a `entidades_fiscales` y repunta las tres FK a
> la pareja, porque las comprobaciones de clave ajena **no pasan por RLS** y se
> podía colgar una fila de la razón social de otra organización. Dos sutilezas
> medidas: `on delete set null` **exige lista de columnas** o borrar una entidad
> fallaría en vez de dejar el documento «sin asignar», y `MATCH SIMPLE` —el de
> omisión— es lo que permite que «sin asignar» siga entrando.
>
> Las dos se ensayaron el 18/09 **por el camino real**: base con historia y con
> datos, runner de verdad, y también la secuencia fea —FK creadas de cero sobre
> filas ya asignadas—. Salida 0 en las dos, datos intactos, y segunda pasada
> idempotente. Este
párrafo ha tenido la cifra mal dos veces seguidas: traía 76 (del 10/09) y la
rama de reportes la corrigió a 81 y 42 sin poder ver las tres tablas que la rama
de entidades añadía en paralelo. Si la necesitas, cuéntala, no la copies.

> **`20260929_costo_real_ot.sql`** — **OT-COSTO-01.** Añade
> `ordenes_trabajo.costo_real numeric(14,2)`, **nullable y sin DEFAULT**, con un
> `check` de no negativo. Aditiva e idempotente, y **no mueve ni un importe** el
> día que se aplica: todas las órdenes existentes quedan en `NULL` y siguen
> entrando al reporte con la estimación por tipo.
>
> Tres cosas que conviene no repetir mal:
>
> · **Sin DEFAULT 0**, y es la decisión que más importa. Un cero por omisión
>   convertiría «no se sabe» en la afirmación «no costó nada» sobre todas las
>   filas a la vez, desplomando el costo de operación del reporte y disparando el
>   margen, sin un solo error. Mismo criterio que
>   `20260812_sin_default_tenant.sql` y que el `usuario_id` de
>   `20260928_vendedor_en_propuesta.sql`.
>
> · **Sin `@pg-min`**, a propósito. Usa `add column if not exists` + `check` por
>   `do $$`, que son de siempre. **Ensayada en PostgreSQL 14.24** —el motor que
>   corre g500— y en el 16: las dos pasadas en verde, la segunda idempotente.
>   Cualquier sintaxis de 15 habría hecho que el guard del runner (salida 4)
>   parara la cola entera de esa base.
>
> · **El `check` se comprobó MORDIENDO**, no leyendo: un
>   `update … set costo_real = -1` contra la base real falla con
>   `ordenes_trabajo_costo_real_no_negativo`, y un `= 0` pasa. Un costo negativo
>   SUBE el margen porque entra restando, así que esta es la capa que protege a
>   la tabla de un `psql` o de una corrección de datos a mano.
>
> Runner ×2 contra base desechable: **94 aplicadas** en la primera pasada, **0**
> en la segunda, sin divergencia de checksum. Ver [[02-Backend/costo-real-de-ot]].

## `20261120_z_creatividades_origen.sql` — quién subió cada creativo (20/11)

`@tipo: esquema`, transaccional e idempotente (`add column if not exists` y los
dos constraints dentro de un `do $$` que mira `pg_constraint`). Añade a
`creatividades` tres columnas que admiten null, cada una con su `comment on
column`: `origen text` (check `creatividades_origen_ck`: `CLIENTE` | `INTERNO`
| null), `subido_por uuid` (FK `creatividades_subido_por_fk` →
`usuarios(id) on delete set null`) y `subido_por_nombre text` (el nombre
congelado). **Sin backfill, a propósito**: el envío del cliente se borra al
aprobarlo y la bitácora guarda el nombre del creativo, no su id, así que nada se
sabe con certeza; todo lo anterior queda NULL, «Origen desconocido».

**La FK es simple y no compuesta `(subido_por, tenant_id)`**: los usuarios se
borran de verdad y `on delete set null` sobre una FK compuesta anularía también
`tenant_id` (not null), con lo que borrar al usuario fallaría; la forma
`set null (subido_por)` es de PostgreSQL 15 y aquí se exige la 14. El id sale
siempre de la sesión (`origenInterno`), nunca del cuerpo.

**El nombre lleva `z_`** para ir, por orden lexicográfico (`ordenar()`),
**después** de las otras tres del 20/11 (`impresion_fecha_especial`,
`propuestas_marca`, `vallas_esquina`), que pueden estar ya aplicadas en una base
local; no toca `ANTES_DE` (comprobado con `ordenar()`). LF. Vuelta atrás: los
tres `drop column if exists`. Lo prueba `lib/test/creativo-origen.e2e.test.ts`
(tipos, nullable, comentarios, el check y el borrado del usuario que conserva el
nombre). Ver [[02-Backend/operaciones-y-ot]].

## `20261120_impresion_fecha_especial.sql` — la fecha especial de una orden de impresión (20/11)

`@tipo: esquema`, transaccional e idempotente (`add column if not exists`). Añade
`ordenes_impresion.fecha_especial date` (NULL = manda el inicio de la campaña),
con su `comment on column`. Sin default ni backfill: toda orden anterior queda en
NULL y la cola de Imprenta no cambia al aplicarla. No toca la RLS (la columna
hereda la de la tabla). Se fija con `PATCH /api/impresion/[id]/fecha-especial`
o al «Mandar a impresión»; la usa `lib/prioridad-imprenta.ts`. Por nombre va
antes de `20261120_propuestas_marca.sql` y no depende de ella; no toca
`ANTES_DE` (comprobado con `ordenar()`). Vuelta atrás: `drop column if exists`.
Lo prueba `lib/test/flujo-creativo-impresion.e2e.test.ts` (columna `date`,
nullable, con comentario). Ver [[02-Backend/operaciones-y-ot]].

## `20261201_cambios_de_arte.sql` — cambiar el arte en campañas largas (01/12)

Aditiva e idempotente. `propuestas.cambios_arte_incluidos smallint` (0–99) y `propuestas.cambio_arte_adicional text` (≤ 200), con sus CHECK por nombre; `campana_cambios_arte` (fecha, nota, hecho_en/hecho_por; FK compuesta a `campanas` con `on delete cascade`) y `creatividad_versiones` (el contenido anterior de un creativo con `al_aire_desde`/`al_aire_hasta`; FK compuesta a `creatividades` y `campanas`). Crea la llave `creatividades_id_tenant_uq` si faltaba. RLS fail-closed + FORCE y permisos a `spaces_user`/`spaces_app`, como el resto. Sin rellenar nada. Vuelta atrás: la versión anterior ignora columnas y tablas. Ver [[02-Backend/comercial-propuestas-campanas]].

## `20261201_impresion_encuadre_vallas.sql` — qué pedazo de la imagen va en cada valla (01/12)

Una columna, aditiva e idempotente: `ordenes_impresion.encuadre_vallas jsonb not null default '{}'` con el CHECK `ordenes_impresion_encuadre_ck` (objeto y ≤ 64 KB). La forma la sanea `lib/vallas/encuadre.ts` antes de guardar y al leer. `{}` = el corte de siempre. Vuelta atrás: la versión anterior ignora la columna. Ver [[02-Backend/vallas]].

## `20261130_vallas_corte_de_imagen.sql` — una imagen partida en varias vallas (30/11)

Dos columnas, aditiva e idempotente, con sus CHECK por nombre:
`vallas.hueco_cm numeric(6,1)` (0–1000; la separación —marco, poste— hasta la
siguiente valla de la fila; null = sin medir) y `reserva_vallas.imagen_tramo
smallint` (1–999; mismo número dentro de una reserva = una imagen que cruza
esas vallas). Sin rellenar nada: null en todo lo anterior = como hasta hoy.
Vuelta atrás: la versión anterior ignora las columnas. Ver [[02-Backend/vallas]].

## `20261126_vallas_venta_por_valla.sql` — vender por valla y la imagen de cada una (26/11)

`@tipo: esquema`, transaccional e idempotente; ROJO R3 + R4, aprobada por el dueño para
local. Ensayada dos veces sobre una copia desechable de `spaces_hoy` antes de aplicarla.

- `vallas.tarifa_mensual` y `vallas_grupos.tarifa_mensual` (`numeric(14,2)`, CHECK
  `>= 0` con nombre): la tarifa de lista de la valla suelta y el **precio único** del
  grupo `una_imagen`. NULL = no se vende suelta / sin precio único.
- `unique (id, tenant_id)` en `vallas`, `propuesta_items` y `reservas`
  (`*_id_tenant_uq`): `id` ya es la llave primaria, no puede fallar por datos.
- `propuesta_item_vallas` (renglón → vallas que vende) y `reserva_vallas` (reserva →
  vallas que ocupa, con `creatividad_id`): FK compuestas al renglón/reserva
  (`cascade`) y a la valla (`restrict`: una valla vendida no se borra). **Sin filas =
  el sitio entero**, así que nada de lo anterior cambia. RLS fail-closed + FORCE y los
  GRANT de las demás.
- `reserva_vallas.creatividad_id` es FK **simple** con `on delete set null`: los
  creativos se borran de verdad (`creativos-repo.ts:239`) y el `set null (columna)` de
  una FK compuesta es de PostgreSQL 15. La organización la cuida el código.

El renglón y la reserva siguen siendo uno por sitio: más de cuarenta lugares los leen
por `sitio_id` y ninguno se toca. Ver [[02-Backend/vallas]] § «Venta por valla».

## `20261126_vallas_silencio.sql` — un hueco en la pared (26/11)

`@tipo: esquema`. `vallas.silencio boolean not null default false`: el cuadro negro del
boceto del dueño. Ocupa su lugar en la fila; no se vende, no se reserva, no lleva
imagen ni entra en un grupo (lo hace cumplir el código). Ordena antes que
`..._venta_por_valla` ('s' < 'v'); ninguna depende de la otra.

## `20261120_vallas_esquina.sql` — la pared dobla después de una valla (20/11)

`@tipo: esquema`, transaccional e idempotente. Añade `vallas.dobla text`
(`add column if not exists`) y el CHECK `vallas_dobla_ck` (`dobla is null or dobla in
('izquierda','derecha')`), creado en un `do $$` solo si no existe en `pg_constraint`;
más su `comment on column`. No rellena nada: NULL = sigue recta, el plano de antes.
Aplicada solo a la base de e2e (el dueño la aprobó para local). Ordena después de
`20261120_propuestas_marca.sql` ('v' > 'p') y de las `20261119_vallas_*`, sin tocar
`ANTES_DE` (comprobado con `ordenar()`). La semilla de la demo detecta si falta la
columna (`sinEsquinas`) y siembra las vallas rectas. Ver [[02-Backend/vallas]].

## `20261120_propuestas_marca.sql` — la marca de una propuesta (20/11)

`@tipo: esquema`, transaccional e idempotente (`add column if not exists`). Añade
`propuestas.marca text` (NULL = cuenta el nombre del cliente), con su `comment on
column`. No rellena nada: toda propuesta anterior queda en NULL, que es exactamente
el comportamiento de antes. La longitud (120) la acota el servidor, no un CHECK. La
usa la competencia de marcas de Vallas al crear la propuesta y pasa a
`campanas.marca` al generar la campaña. Ver [[comercial-propuestas-campanas]].
Ordena después de las de Vallas por nombre; no toca `ANTES_DE`.

## `20261119_vallas_sembrar_competencia_por_omision.sql` — las categorías de competencia que trae cada organización (19/11)

Decisión del dueño del 19/11 (ROJO R3 + R2; aprobada para la base local, servidores
pendiente): cada organización trae doce categorías de marcas que compiten. Esta
migración es para las que **ya existían**; las nuevas las siembra el alta
(`crearOrgConDueno` → `sembrarCompetenciaPorOmision`). Lista y razones en
[[02-Backend/vallas]] (§ Categorías por omisión).

- **`@tipo: esquema`** aunque solo inserte filas, como
  `20261012_razon_social_principal.sql`: `update.sh` no pasa `--con-datos` y con
  `datos` las instancias existentes nunca las recibirían.
- **RLS forzada**: fija `app.tenant_id` organización por organización dentro del
  `do $$` y lo limpia al final (el patrón de `razon_social_principal`).
- **Idempotente**: `on conflict do nothing` contra
  `competencia_categorias_tenant_nombre_uidx`. Una categoría propia con el mismo
  nombre se respeta tal cual. Sin consulta final de comprobación: con la RLS
  forzada daría cero y engañaría.
- **Orden**: el nombre lleva `sembrar_` para ir DESPUÉS de
  `20261119_vallas_esqueleto.sql` ('s' > 'e'); con `competencia_` ('c' < 'e')
  habría corrido antes de que existiera la tabla. Sin entrada en `ANTES_DE`.
- **La lista está también en TS** (`lib/vallas/competencia-por-omision.ts`) y
  `competencia-por-omision.test.ts` exige que sean idénticas. Esta migración no
  se edita: una lista nueva va en otra.
- Medido en `vallas.e2e.test.ts` (aplicada dos veces: 12 por organización, sin
  duplicar, respetando la propia) y `esquema-sin-owner` (sin organizaciones no
  hace nada).
- Vuelta atrás: `delete from competencia_categorias where nombre in (…las 12…)`
  por organización, como superusuario (la app no tiene DELETE). Ojo: también
  borraría las que el Dueño ya editó con ese nombre.

## `20261118_imprentas_y_requisitos.sql` — cada imprenta con sus requisitos de arte (18/11)

Aprobada por el dueño el 18/11 (opción B, ROJO R3 + R2): «la imprenta puede ser
de cualquiera». `@tipo: esquema`, transaccional e idempotente (`if not exists`,
`drop … if exists`, los `add constraint` dentro de `do $$ … if not exists`).
Nada posterior a PostgreSQL 14 (g500 corre 14.24).

- **Solo agrega.** `config_negocio.requisitos_impresion jsonb not null default
  '{}'` (check de objeto); la tabla `imprentas` (`nombre` 1–120, único por
  organización con `lower(btrim(nombre))`, `requisitos jsonb`, `activo`,
  trigger de `actualizado_en`); y `ordenes_impresion.imprenta_id uuid` opcional
  con índice parcial. `proveedor` (texto) se conserva.
- **R2.** RLS fail-closed + FORCE en `imprentas`. La orden apunta con **FK
  compuesta** `(imprenta_id, tenant_id)` → `imprentas_id_tenant_uq`: los
  chequeos de FK saltan la RLS y con una FK simple una orden podría apuntar a
  la imprenta de otra organización. `on delete restrict`; la baja es lógica y
  los roles de la app tienen `select, insert, update` **sin DELETE**.
- **Orden del día**: va después de `…_envios_creativo_cliente` y
  `…_idiomas_servidor_sin_espanol_obligatorio` por nombre, sin entrada en
  `ANTES_DE`: no depende de ninguna de las dos (solo de `config_negocio`,
  `ordenes_impresion` y `set_actualizado_en()`, que son del esquema base).
- **Ninguna fila cambia**: la versión anterior funciona con la migración puesta.
- Medido en `imprentas.e2e.test.ts` (RLS con el rol de la app, la FK compuesta
  rechazando la imprenta ajena, sin DELETE) y en `esquema-sin-owner` (73 tablas).
- Vuelta atrás: el código anterior ignora la tabla y las dos columnas.

Ver [[02-Backend/operaciones-y-ot]] (§ Imprentas y sus requisitos de arte).

## `20261118_envios_creativo_cliente.sql` — el creativo que manda el cliente, en espera (18/11)

Aprobada por el dueño el 18/11 (ROJO R3), eligiendo «Tabla temporal en la BD»:
el archivo que sube el cliente desde la liga **no puede entrar a
`creatividades`** hasta que lo aprueba un Dueño o Administrador, y fuera de la
base no había dónde guardarlo (el contenedor de una instancia no tiene volumen
de escritura y `update.sh` lo reemplaza). `@tipo: esquema`, transaccional e
idempotente.

- Añade `campanas_id_tenant_uq unique (id, tenant_id)` (con guard
  `pg_constraint`), para la FK compuesta.
- Crea `envios_creativo_cliente`: FK `(campana_id, tenant_id)` → `campanas` y
  `(sitio_id, tenant_id)` → `sitios`, las dos `on delete cascade`; checks de
  estatus (`PENDIENTE`/`RECHAZADO`), tipo (JPG/PNG/WebP), nombre (1–200),
  tamaño > 0 y «pendiente con archivo, rechazado sin él».
- RLS fail-closed + FORCE con la política `tenant_isolation` de siempre y
  grants a `spaces_user`/`spaces_app` guardados por existencia del rol.
- **Ninguna fila existente cambia.** Vuelta atrás: `drop table
  envios_creativo_cliente` (solo hay envíos en espera; lo aprobado ya vive en
  `creatividades`) y, si se quiere, `drop constraint campanas_id_tenant_uq`.
- Medido en `envios-creativo-cliente.e2e.test.ts` (RLS con el rol de la app
  directo) y en `esquema-sin-owner.e2e.test.ts` (72 tablas).

Ver [[02-Backend/comercial-propuestas-campanas]] (ENVIO-CLIENTE).

## `20261118_idiomas_servidor_sin_espanol_obligatorio.sql` — los idiomas del servidor sin el español obligatorio (18/11)

Aprobada por el dueño el 18/11 (ROJO R3): en «Idiomas del servidor» el español
pasa a ser una casilla más («también sin marcar y elegible»). `@tipo: esquema`,
transaccional e idempotente (`drop constraint if exists` + `add`).

- Sustituye `apariencia_instancia_idiomas_ck`: de `idiomas <@ {es,en,it,pt} and
  'es' = any (idiomas)` a `idiomas <@ {es,en,it,pt} and cardinality(idiomas) >= 1`.
  `NULL` sigue siendo «mandan las variables». **La del 10/11 no se edita.**
- **Ninguna fila cambia**: todo lo que cumplía el CHECK viejo cumple el nuevo.
- La lista vacía sigue prohibida (un servidor sin idiomas no pinta nada), y un
  idioma desconocido también. Medido en `idiomas-servidor-sin-espanol.e2e.test.ts`:
  acepta `['en','pt']`, rechaza `{}` y `['en','fr']`, y aplicarla dos veces deja
  el mismo CHECK.
- Vuelta atrás: el código anterior siempre añadía el español, así que nunca
  escribe una lista que el CHECK nuevo rechace; volver a exigir el español pide
  antes devolver `es` a las filas que no lo tengan.

Ver [[03-Frontend/idiomas-es-en]] (§14.1).

## `20261117_propuesta_imprenta_visible.sql` — ¿ve el cliente quién imprime? (17/11)

Pedida por el dueño el 17/11 (ROJO R3). `@tipo: esquema`, transaccional e
idempotente (`add column if not exists`). Añade `propuestas.imprenta_visible
boolean not null default false`, con comentario de columna.

- **`false` para todas las filas existentes**: al aplicarla nadie ve un nombre
  de imprenta que antes no veía. Decisión del dueño: «lo de la imprenta por
  default está siempre oculto».
- Vive en la propuesta y no en la campaña: la liga es de la propuesta y el
  dueño del permiso (el vendedor creador, `usuario_id`) también.
- Ninguna tabla nueva; no toca RLS ni grants (la columna hereda los de
  `propuestas`).
- Vuelta atrás: el código anterior ignora la columna.

Ver [[02-Backend/comercial-propuestas-campanas]] (§ Seguimiento en la liga).

## `20261117_propuesta_cambios_por_trigger.sql` — el historial de propuestas lo escribe la base (17/11)

El dueño eligió el 17/11 (ROJO R3 + R4) que el historial campo por campo lo
escriba un trigger y no cada función de `propuestas-repo.ts`, donde cuatro no
usan transacción. `@tipo: esquema`, idempotente (`create or replace`, `drop
trigger if exists`). **No crea tablas.**

- `propuestas_registrar_cambio()` y `propuesta_items_registrar_cambio()`, `after`
  por fila: comparan `to_jsonb(old)` con `to_jsonb(new)` y escriben una fila por
  columna cambiada, con lista de exclusión (derivadas, ids, folio, token).
- El autor sale de `app.usuario_id` / `app.usuario_nombre` (los fija `db.ts`).
- `crm_solo_crece()` se reemplaza: deja pasar el DELETE solo si el tenant ya no
  existe (borrar una organización entera).

Vuelta atrás: quitar los dos triggers con una migración nueva; el código
anterior no depende de ellos. Ver [[02-Backend/crm-oportunidades]].

## `20261117_crm_oportunidades.sql` — las oportunidades del CRM comercial (17/11)

Forma aprobada por el dueño el 17/11 (ROJO R3, ADR 0051 §1 a §4). `@tipo: esquema`,
transaccional e idempotente. **Solo agrega**:

- `clientes_id_tenant_uq` — el `unique (id, tenant_id)` que `clientes` no tenía y
  que hace falta para una FK compuesta hacia ella.
- `oportunidades` — FK compuestas con tenant a `prospectos` y `clientes`
  (`restrict`), CHECK de al menos uno de los dos, de etapa, de presupuesto y
  fechas, y de motivo al perder. Sin `delete` para la app.
- `oportunidad_actividades` y `propuesta_cambios` — **solo crecen**: trigger
  `crm_solo_crece()` contra update y delete (también al superusuario; TRUNCATE
  no lo dispara, a propósito) y solo `select, insert` para la app. Ninguna lleva
  FK a `usuarios` (la lección de `20261109_acciones_sin_fk_usuario.sql`), y
  `propuesta_cambios.propuesta_id` tampoco a `propuestas`, para sobrevivir al
  borrado de un borrador.
- `propuestas.oportunidad_id` — opcional, FK compuesta, `restrict`.

Vuelta atrás: el código anterior no lee nada de esto. Consecuencia que se ve:
borrar un cliente con oportunidades da **409** (antes no había nada que lo
impidiera). Probada por `lib/test/oportunidades.e2e.test.ts` (28, en rojo sin la
migración) y por `esquema-sin-owner`, que sube de 68 a 71 tablas. Ver
[[02-Backend/crm-oportunidades]].

## `20261112_avisos_por_canal.sql` — los avisos también por correo, WhatsApp sembrado (12/11)

Aprobada por el dueño el 12/11 (ROJO R3). `@tipo: esquema`, transaccional e
idempotente. Crea `avisos_usuario` (qué tipo de aviso quiere cada persona por
qué canal) con RLS fail-closed + FORCE y grants a `spaces_user`/`spaces_app`, y
añade `usuarios.telefono_whatsapp` con un check E.164.

- **Sin filas al aplicarla**: nadie empieza a recibir correos que no pidió.
- `canal` con check (`correo`, `whatsapp`); `tipo` sin check, para que un tipo
  nuevo no exija migración.
- No toca `auth_usuario_por_sesion()` ni `auth_usuario_por_email()`.
- Vuelta atrás: el código anterior ignora la tabla y la columna; no hace falta
  deshacer nada.

Probada contra Postgres 16 real por `lib/test/avisos-canal.e2e.test.ts` (15
casos, uno corre la migración por segunda vez) y por `esquema-sin-owner`, que
subió de 67 a 68 tablas. Ver [[02-Backend/avisos-por-canal]].

## `20261109_acciones_sin_fk_usuario.sql` — la bitácora deja de colgar de `usuarios` (09/11)

Aprobada por el dueño el 09/11, junto con el botón «Eliminar» de Administración
(borrado REAL para cualquiera, tenga o no historial).

**El choque que arregla.** `acciones.usuario_id` era `references usuarios(id) on
delete set null`, y `acciones` es append-only por trigger
(`20260629_bitacora_append_only.sql`, incluso para el superusuario). El `set null`
es un UPDATE: el trigger lo rechazaba y el DELETE del usuario caía en 500. **Solo
se podía borrar a quien nunca hizo nada**, desde junio, sin que se viera porque
no había botón.

**Por qué quitar la FK y no abrir el trigger.** Así la bitácora no se toca:
conserva el id y el `usuario_nombre` congelado, y su garantía sigue entera. Un id
que apunta a un usuario borrado es lo correcto en un registro histórico.

- Busca la FK por lo que es (de `acciones.usuario_id` a `usuarios`) en
  `pg_constraint`, no por nombre; no hace nada si ya no está. Idempotente y
  transaccional. `@tipo: esquema`.
- Lo prueba `apps/web/lib/test/borrar-usuario.e2e.test.ts`, prueba 3 (roja con 500
  antes de la migración, verde después).

## `20261105_idioma_portugues.sql` — la base aprende `pt` (05/11, P3 del portugués)

Aprobada por el dueño el 05/11 («Sí, igual que italiano»). Las dos columnas que
guardan un idioma nacieron el 03/11 con `check (… in ('es','en','it'))`. Esta
migración las abre a `pt` y nada más:

- `usuarios.idioma_preferido` → `usuarios_idioma_preferido_valido` admite
  `null`, `es`, `en`, `it` y `pt`.
- `tenants.idioma_documentos` → `tenants_idioma_documentos_ck` admite `es`,
  `en`, `it` y `pt`. Los dos triggers del ADR 0049 (no se cambia, uno por
  instancia) no se tocan: no nombran idiomas.

**Mismo nombre de restricción a propósito.** Si alguien reaplicara la cadena
entera, la del 03/11 de `usuarios` ve que la restricción existe y no la recrea
corta; la de `tenants` sí la recrea corta, pero esta va detrás (orden
lexicográfico) y la vuelve a abrir.

No cambia ninguna fila: lo que existe sigue en `es`. Imprime tres filas para
confirmarla (cuentas fuera de es/en/it/pt = 0; organizaciones fuera = 0;
triggers = 2). Vuelta atrás en la cabecera (solo si ninguna fila tiene `pt`).

Medido el 05/11: la cadena entera (125 de esquema) sobre una base desechable
(`spaces_pt_mig_test`) y después esta migración dos veces más: mismas
restricciones, mismas filas, `fr` y `pt-BR` rechazados. El archivo en disco va
en LF. Y la e2e `apps/web/lib/test/idioma-portugues.e2e.test.ts` la reaplica
sobre la base de integración.

## `20261103_idioma_documentos_por_instancia.sql` — el idioma de los documentos de la instancia no se cambia (03/11, ADR 0049)

Decisión del dueño (03/11): el idioma de los **papeles y contratos** (es, en o
it) se elige al crear la instancia y no se cambia; el de la interfaz es de cada
persona. Añade `tenants.idioma_documentos` con DEFAULT `'es'`, así que **toda
instancia que ya existe queda en español** y sus contratos se redactan y cotejan
como ayer. No hay paso de comprobación previa como en la moneda: no hay ningún
valor viejo que validar.

Lectura antes de aplicarla (no cambia nada): ninguna. Después, para
confirmarla, la propia migración imprime tres filas (fuera de es/en/it = 0;
idiomas distintos = 1; triggers = 2).

Medido el 03/11 sobre la base de integración (`recrearEsquema()`): todas en
`es`, dos triggers, y aplicarla dos veces no cambia nada
(`apps/web/lib/test/idioma-instancia.e2e.test.ts`).

## `20261102_moneda_inmutable_por_instancia.sql` — la moneda de la instancia no se cambia (02/11, ADR 0048)

Decisión del dueño (02/11): cada instancia trabaja en **MXN o USD**, se elige al
crearla y **no se puede cambiar**. Los importes guardados no llevan moneda
propia: cambiarla los reinterpretaría sin convertirlos.

**Antes de aplicarla en una instancia con datos**, que la corra una persona
(lectura, no cambia nada):

```sql
select moneda, count(*) from tenants group by moneda;          -- una sola fila, MXN
select c.tenant_id, c.moneda, t.moneda
  from config_negocio c join tenants t on t.id = c.tenant_id
 where c.moneda is distinct from t.moneda;                      -- la migración las alinea
select count(*) from contratos_arrendamiento
 where moneda = 'USD' and congelado_en is not null;             -- contratos USD ya congelados
```

La última no la usa la migración: cuenta los contratos cuyo texto firmado lleva
la letra vieja («PESOS … M.N.» en un contrato USD). La app los coteja con esa
regla y no aparecen alterados (ver [[02-Backend/arrendadores-y-contratos]]),
pero conviene saber cuántos hay.

Si la primera da algo que no sea **una** fila en `MXN` o `USD`, la migración
**se para** (paso 0) con un mensaje y no aplica nada: hay que decidir la moneda
y corregirla en `docs/datos/` con su rollback. Es a propósito: elegir la moneda
de una organización es justo la decisión que esta migración protege.

Medido el 02/11 sobre la base de integración (`recrearEsquema()`, que aplica
las migraciones sobre una base con organización, como el droplet): todas en
`MXN`, cuatro triggers creados, y aplicarla dos veces no cambia nada
(`apps/web/lib/test/moneda-instancia.e2e.test.ts`).

## `20261103_usuarios_idioma_preferido.sql` — el idioma de la interfaz, por persona (03/11)

Decisión del dueño (03/11): «el idioma de papeles y contratos es fijo al crearse
la app en cada server, pero el idioma de lo demás se debe poder configurar por
usuario y navegador». Añade `usuarios.idioma_preferido` (`text`, **nullable,
sin default**) y el CHECK `usuarios_idioma_preferido_valido` (`es`/`en`/`it`).

- **`null` en todas las filas al aplicarla**: sin que nadie toque «Mi cuenta»
  el comportamiento es el de antes. Sin assert de «todas en null» a propósito:
  la reaplicación de la cadena (`deploy.yml`) la corre sobre bases donde la
  gente ya eligió.
- CHECK y no enum: un cuarto idioma es soltar y volver a crear el CHECK en una
  transacción; `alter type … add value` no siempre corre dentro de una.
- No toca la RLS (la columna hereda las políticas fail-closed de `usuarios`) ni
  `auth_usuario_por_sesion()`/`auth_usuario_por_email()` (cambiar su
  `returns table` rompe la reaplicación, ver `20260907_solo_google.sql`).
- Idempotente (`add column if not exists` + el CHECK guardado por
  `pg_constraint`) y transaccional. `@tipo: esquema`.

Lo prueba `lib/test/idioma-por-usuario.e2e.test.ts` (la columna nace vacía,
guardar/leer con la RLS de verdad, otra persona y otra empresa no la ven).
