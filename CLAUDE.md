# SPACE OS — contexto del proyecto para agentes

Este archivo es lo primero que lee un agente que abre el repositorio. No explica el
producto: explica **dónde está escrito todo lo demás**, cómo está organizado y qué
reglas manda respetar antes de escribir la primera línea.

Si buscas cómo funciona el sistema, no lo busques aquí — está en la bóveda
(`vault/`), y este documento te dice cómo leerla.

---

## 1 · Las dos documentaciones, y para qué sirve cada una

El repositorio tiene **dos** cuerpos de documentación con propósitos distintos.
Confundirlos es el error más común al llegar.

| | `vault/` — la bóveda | `docs/` — los documentos |
|---|---|---|
| **Responde a** | ¿Cómo funciona esto **hoy**? | ¿Qué decidimos, qué cambió, cómo se opera? |
| **Naturaleza** | Descriptiva. Un espejo del código | Histórica y prescriptiva. Se acumula |
| **Caduca** | **Sí**, y rápido. Ver §5 | No: un ADR de julio sigue siendo válido como registro |
| **Formato** | Notas enlazadas entre sí, con frontmatter | Archivos sueltos: ADR, planes, runbooks, bitácora |
| **Se lee** | Antes de tocar código | Cuando necesitas el porqué de una decisión |

En `docs/` viven: los **ADR** (`docs/adr/`, van por la **0054**), los **planes**
(`docs/Plan_*.md`), los **runbooks**, las **correcciones de datos en producción**
(`docs/datos/`, cada una con su rollback capturado antes) y la **bitácora**
(`docs/Registro_Cambios.md`), que está escrita para quien no programa.

---

## 2 · La bóveda de Obsidian

### Qué es, técnicamente

**134 notas Markdown** en `vault/`, enlazadas entre sí con wikilinks. Está pensada
para abrirse con Obsidian, pero **no hay carpeta `.obsidian/` en el repositorio**:
no se versiona configuración de la herramienta. Consecuencia práctica: la bóveda es
Markdown puro y **se lee igual desde un editor, desde `cat` o desde un agente**. No
necesitas instalar nada.

Al 2026-12-17 tiene **2070 enlaces internos** sobre **151 notas**, con **3
wikilinks rotos** —los tres apuntan a ADR, que viven en `docs/` y no en la
bóveda, así que es un choque de convención más que un enlace muerto— y
**0 notas huérfanas**. Medido con `node scripts/recuentos.mjs` **en este
árbol**, al cerrar el trabajo y no antes. Las
mediciones previas daban 2064 sobre 150 (11/12, antes del diario del 17/12 con las vallas digitales), 2060 sobre 149 (08/12, antes del diario del 11/12 con Google en OutdoorStore), 2051 sobre 148 (07/12, la v0.12.19 preparada, antes del diario del 08/12 con su push), 2043 sobre 148 (07/12, `main` con el estudio, antes de lo ROJO del cambio programado), 2039 sobre 147 (07/12, antes del estudio del cambio de creativo programado), 2038 sobre 147 (07/12, las licencias, antes de la pausa en DOOHmain), 2035 sobre 146 (04/12, `main` local `2ebd326c` con el camino B, antes de las licencias para vender y el diario del 07/12), 2027 sobre 146 (04/12, `main` local `51caf399` con el manual de instalación y su diario, antes del camino B del ADR 0054), 2024 sobre 145 (03/12, antes del manual de instalación), 2020 sobre 144 (02/12, la v0.12.18 integrada, antes de VALLAS-SITIO y el diario del 03/12), 2008 sobre 144 (02/12, Space Eyes y la v0.12.17, antes de fusionar bonificación, excepciones y catorcenas), 2007 sobre 143 (01/12, la valla sola, antes de Space Eyes del 02/12 y su diario), 2006 sobre 143 (01/12, CAMBIO-ARTE, antes de la valla sola), 2001 sobre 143 (01/12, el encuadre por valla, antes de CAMBIO-ARTE), 1991 sobre 142 (30/11, `main` con el corte de imagen, antes del encuadre por valla y el diario del 01/12), 1984 sobre 142 (30/11, `main` con las vallas en Network, antes del corte de imagen), 1969 sobre 141 (26/11, `main` con Space Eyes fotos rápidas, antes de las vallas en Network), 1966 sobre 141 (26/11, `main` con la fase 2, antes de la fase 3), 1964 sobre 141 (26/11, `main` con las vallas ocultas, antes de juntarle la fase 2), 1963 sobre 141 (26/11, `feat/vallas-venta-propuesta`, la fase 2 antes de su entrada en el diario), 1963 sobre 141 (26/11, `main` con la venta por valla fase 1, antes de ocultar las vallas con `VALLAS=1`), 1956 sobre 141 (26/11, `main` con el ADR 0053, antes de juntarle la venta por valla), 1944 sobre 140 (26/11, la fase 1 antes de su entrada en el tablero), 1939 sobre 140 (26/11, antes de la fase 1 de la venta por valla), 1952 sobre 141 (26/11, `main` con el estudio de formatos, antes de quitar los códigos de recuperación), 1943 sobre 140 (26/11, `feat/sin-codigos-recuperacion` sola), 1939 sobre 140 (26/11, el botón de recuperar decidido por el servidor, antes del estudio de formatos impresos y digitales), 1938 sobre 140 (26/11, la validación del correo de recuperar, antes de arreglar el botón), 1931 sobre 139 (26/11, `main` antes de la validación del correo de recuperar contraseña), 1929 sobre 139 (26/11, antes del plano de las vallas como el boceto del dueño), 1923 sobre 138 (25/11, antes del diario del 26/11 con el dominio del correo aplazado y los planos de las vallas vistos en local), 1917 sobre 137 (24/11, `main` antes del diario del 25/11 con el correo por Resend en la DEMO y g500), 1916 sobre 137 (24/11, la rama de vallas antes del diario), 1914 sobre 137 (24/11, `main` local antes de VALLAS-INV, que enlaza la nota de vallas desde `api-endpoints` y el MOC), 1911 sobre 136 (24/11, el merge del mapa y las fotos, antes del diario del 24/11), 1906 sobre 135 (20/11, `main` antes de fusionar el mapa y las fotos en la ficha de la propuesta), 1895 sobre 134 (20/11, `main` `f3f43fa9`, antes de CREA-ORIGEN), 1888 sobre 134 (20/11, antes de las esquinas de las vallas), 1888 sobre 134 (20/11, `integra/18-11` en `0347fce4`, antes de los ajustes de PROP-MARCA —editar la marca en la ficha, «Marchio», la marca que no coincide con el cliente y las fechas imposibles—, que no cambian enlaces; aquí decía 1887, que ese árbol no daba), 1883 sobre 134 (20/11, el plano de las vallas solo, antes de integrar PROP-MARCA), 1885 sobre 134 (20/11, PROP-MARCA sola), 1880 sobre 134 (20/11, `integra/18-11` en `8f993be6`, antes del plano de las vallas, que enlaza `vallas` desde el MOC y desde `api-endpoints`), 1879 sobre 134 (19/11, el Excel de Space Eyes, antes del cierre del día), 1877 sobre 134 (19/11, `integra/18-11` en `38c14b7e`, antes de `feat/space-eyes-campanas-excel`, que suma su sección al diario con dos enlaces), 1873 sobre 134 (19/11, `integra/18-11` en `6911c588`, antes de `feat/vallas-en-comercial`, que enlaza la nota `vallas` con la del shell y suma su diario), 1870 sobre 134 (19/11, `integra/18-11` en `dc5c2f9d`, antes de `feat/vallas-en-proceso-demo`, que enlaza la nota `vallas` con la de la semilla de demostración y suma su diario), 1867 sobre 134 (19/11, `feat/vallas-esqueleto`, antes de `feat/vallas-decisiones`, que suma a la nota `vallas` y al diario las decisiones del dueño sobre la competencia), 1857 sobre 133 (19/11, `integra/18-11` en `18cbad3e`, antes de `feat/vallas-esqueleto`, que trae la nota `vallas` con su diario y su entrada del tablero), 1856 sobre 133 (19/11, `integra/18-11` antes de `feat/resumen-prospectos-nuevos`, que enlaza su entrada del diario con la nota de Comercial), 1848 sobre 132 (19/11, `feat/imprentas-y-proporcion`, antes del arreglo del envío del cliente y de enlazar el diario del 19/11, que era la nota 133 y estaba huérfana), 1840 sobre 132 (18/11, el cierre de `integra/18-11`, antes de `feat/imprentas-y-proporcion`), 1835 sobre 132 (18/11, `integra/18-11` antes de ENVIO-CLIENTE, el creativo que manda el cliente por la liga), 1833 sobre 132 (18/11, `integra/18-11` con IMP-VAL y sus respuestas), 1832 sobre 132 (18/11, `integra/18-11` con IMP-VAL antes de las respuestas del dueño: ficha, 15 MB y nginx), 1831 sobre 132 (18/11, `integra/18-11` antes de IMP-VAL, la valoración del arte para la lona en Imprenta), 1827 sobre 132 (18/11, `integra/18-11` antes de IDIOMAS-SIN-ES, el español opcional en «Idiomas del servidor»), 1826 sobre 132 (18/11, `integra/18-11` antes de la pestaña Resumen de Propuestas), 1818 sobre 131 (17/11, `integra/17-11`, antes de `integra/18-11`, que junta el CRM como Propuestas, Seguimiento, las fotos del sitio, Inventario por zona y Actualizar campaña), 1771 sobre 129 (18/11, `feat/actualizar-campana` sola), 1800 sobre 130 (17/11, el CRM solo, antes de integrar las cinco ramas del día en `integra/17-11`), 1794 sobre 130 (17/11, la Fase 3 del CRM, antes de la Fase 4), 1788 sobre 130 (17/11, la Fase 2 del CRM, antes de la Fase 3), 1771 sobre 129 (17/11, la Fase 1 del CRM, antes de la nota `crm-oportunidades`), 1767 sobre 128 (16/11, `main` con Prospección, antes del CRM), 1766 sobre 128 (16/11, la v0.12.12, antes de Prospección), 1759 sobre 126 (13/11, DASH-EDITAR solo, antes de integrar la v0.12.12), 1757 sobre 126 (13/11, la v0.12.11 en `main`, antes de DASH-EDITAR), 1756 sobre 126 (13/11, `integra/v0-12-11` recién juntada, antes de las notas de la versión), 1745 sobre 125 (13/11, `feat/dueno-dashboard-menu` con DASH-ALINEADO, antes de juntarla con AVISOS-CANAL en `integra/v0-12-11`), 1752 sobre 125 (12/11, `feat/avisos-por-canal` sola), 1741 sobre 124 (12/11, GUARD 5, DASH-METRICAS y MENU-CASCADA, antes de DASH-ALINEADO y el diario del 13/11), 1733 sobre 123 (11/11, la v0.12.10 integrada, antes de GUARD 5, DASH-METRICAS y MENU-CASCADA), 1732 sobre 123 (11/11, antes de igualar Alertas y Huecos del Dashboard), 1720 sobre 122 (11/11, la API de Network, antes de los campos de pantalla y los permisos editables), 1709 sobre 120 (09/11, la v0.12.8 cerrada, antes de la API de Network y su diario del 11/11), 1708 sobre 120 (09/11, borrar usuarios, antes de la segunda tanda de Jose), 1701 sobre 119 (06/11, `integra/v0-12-8` cerrada, antes de borrar usuarios), 1700 sobre 119 (06/11, `integra/v0-12-8` antes del cierre del día en el tablero y el MOC), 1696 sobre 118 (05/11, `integra/portugues` antes de juntarla con el arreglo de la cantidad y la guía 31 en `integra/v0-12-7`), 1693 sobre 118 (05/11, `integra/portugues` en `a97c171d`, antes de P2, las cifras del portugués a la brasileña, y de anotarla en el diario), 1692 sobre 118 (05/11, `feat/portugues-con-main` con la v0.12.6 integrada, antes de anotarla en el tablero `portugues-olas` y el diario), 1687 sobre 118 (05/11, `integra/portugues` en `bb990350`, el portugués completo antes de traer la v0.12.6 de `main`), 1676 sobre 117 (05/11, `main` en `34f36a54`, la v0.12.6 publicada, sin el portugués), 1681 sobre 118 (05/11, `integra/portugues` en `2e2a62e1`, con P3 y el L5, antes de la costura del portugués: los lotes L1–L4, sus diarios y el tablero), 1679 sobre 118 (05/11, `integra/portugues` en `e018b1bb`, antes de P3 del portugués), 1671 sobre 117 (05/11, `verificacion` en `a7953731`, antes de la ola 0 del portugués y su tablero `portugues-olas`), 1675 sobre 117 (05/11, `verificacion` antes de integrar los ajustes y D18 y de preparar la v0.12.6), 1671 sobre 117 (05/11, `verificacion` en `a91580bb`, antes de B70, B71 y la vigencia de `feat/verificacion-ajustes`), 1670 sobre 117 (05/11, `verificacion` antes de integrar `fix/space-eyes-fotos-rapidas` y `feat/space-eyes-con-mejoras` y de anotarla en el tablero), 1663 sobre 116 (05/11, `integra/idiomas` en `e6c8ca43`, antes de las notas de versión por idioma, B82 y el diario del 05/11; la cifra de 1660 que decía aquí ya no cuadraba con ese árbol), 1660 sobre 116 (04/11, con la captura de cifras por idioma), 1657 sobre 116 (04/11, `integra/idiomas` con el cierre de idiomas, antes de integrar la captura de cifras por idioma), 1656 sobre 116 (04/11, antes del cierre de idiomas), 1650 sobre 115 (04/11, `integra/idiomas` con el recorrido final del italiano, antes del pulido y su diario del 04/11), 1649 sobre 115 (04/11, antes de juntar el recorrido final del italiano), 1644 sobre 115 (04/11, `integra/idiomas` con el idioma de la instancia, antes de integrar IDIOMA-USUARIO, la preferencia de idioma por persona), 1641 sobre 115 (03/11, `feat/idioma-por-usuario` sola), 1642 sobre 115 (03/11, `feat/idioma-instancia` sola, antes de integrarla en `integra/idiomas` con B67 y B68), 1637 sobre 115 (03/11, `integra/idiomas` antes del idioma de la instancia, ADR 0049), 1631 sobre 114 (03/11, el diario del 03/11 antes de juntar la ola 0 del italiano en integra/idiomas), 1623 sobre 113 (03/11, el inglés cerrado, antes del diario del 03/11), 1622 sobre 113 (02/11, el inglés antes de la ola 5), 1620 sobre 113 (02/11, el tablero ingles-olas recien creado, antes de integrar las olas 3 y 4), 1610 sobre 112 (02/11, la integración del inglés con la moneda y el símbolo MX$, antes de la nota ingles-olas), 1609 sobre 112 (02/11, la primera vuelta del ADR 0048, antes de las correcciones del validador), 1598 sobre 112 (29/10, `integra/ingles` antes del ADR 0048 de la moneda por instancia), 1590 sobre 111 (29/10, DOOH-API y PROP-COMPLETA integradas, antes del diario del 29/10), 1589 sobre 111 (29/10, PROP-COMPLETA sola, antes de juntarla con DOOH-API), 1588 sobre 111 (29/10, DOOH-API sola), 1587 sobre 111 (29/10, la v0.12.5 integrada, antes de DOOH-API y PROP-COMPLETA), 1585 sobre 111 (29/10, el contrato de la extensión solo, antes de integrar la v0.12.5 con la ubicación y las fichas B41–B56), 1582 sobre 111 (27/10, la v0.12.4, antes de EXT-CONTRATO), 1580 sobre 111 (26/10, TENT-PROP, antes de integrar la v0.12.4 con el contrato firmado editable y la ficha de campaña), 1562 sobre 110 (23/10, el contrato firmado editable solo), 1579 sobre 111 (26/10, el rediseño de los módulos, antes de TENT-PROP), 1573 sobre 111 (26/10, DASH-REF, antes del rediseño de los módulos), 1561 sobre 110 (26/10, el ingreso y el margen del mes, antes de la nota `dashboard-inicio`), 1560 sobre 110 (22/10, la v0.12.3, antes del ingreso y el margen del mes en el Dashboard), 1559 sobre 110 (22/10, la v0.12.2 final, antes de las pantallas propias de la v0.12.3), 1558 sobre 110 (22/10, con la vista previa de DOOHmain, antes del horario individual), 1557 sobre 110 (22/10, con Comercial negociación, antes de la vista previa de DOOHmain), 1547 sobre 110 (21/10, `main` con la v0.12.0 reescrita, antes de Comercial negociación funcional), 1545 sobre 110 (21/10, el lote de seguridad antes de la bandeja de notificaciones por persona), 1544 sobre 110 (20/10, `main` con v0.12.0, antes del lote de seguridad SEG-21OCT), 1542 sobre 110 (19/10, el comprobante solo, antes de integrar la v0.12.0), 1541 sobre 110 (20/10, campos obligatorios y plegado solos), 1540 sobre 110 (14/10, antes del comprobante de cobranza), 1525 sobre 109 (13/10, v0.11.9 antes de poner la boveda al dia y del diario del 14/10), 1524 sobre 109 (13/10, v0.11.7 antes del cliente al generar la campaña), 1522 sobre 109 (13/10, la publicacion en DOOHmain antes de la pantalla por sitio), 1518 sobre 108 (12/10, v0.11.5 antes del diario del 13/10 y la publicacion en DOOHmain), 1517 sobre 108 (12/10, antes de quitar la media de los listados), 1516 sobre 108 (12/10, antes de la razón social principal), 1514 sobre 108 (11/10, la integracion de v0.11.4 antes de anotar su instalacion en g500), 1507 sobre 107 (09/10, antes de integrar las ramas de Space Eyes del 11/10), 1483 sobre 105 (08/10, la v0.11.3 antes de los diarios del 08 y 09/10 y el recuadro de CRLF), 1482 sobre 105 (08/10, Space Eyes integrado, antes del enlace del costo de OT cerrada), 1473 sobre 103 (07/10, main con v0.10.0, antes de integrar Space Eyes), 1463 sobre 102 (07/10, antes del diario del 07/10), 1461 sobre 102 (07/10, antes de los cambios de contrato), 1448 sobre 101 (06/10, antes del diario del 06/10), 1447 sobre 101 (06/10, el catalogo de la demo antes de corregir su siembra en DEMO), 1446 sobre 101 (06/10, la integracion de los riesgos y la calculadora, antes del catalogo de la demo), 1445 sobre 101 (06/10, la integracion de los riesgos del 14/10 antes de la calculadora como la HTML), 1440 sobre 101 (05/10, la boveda al dia antes del cupon, el tope vigente y nginx), 1285 sobre 100 (05/10, antes de poner la boveda al dia tras la auditoria), 1281 sobre 99 (02/10, antes del diario del 02/10), 1273 sobre 98 (01/10, antes de la calculadora de spots), 1271 sobre 98 (01/10, la tarifa calculada sin el pendiente de Google Maps), 1264 sobre 98 (01/10, antes de la tarifa calculada), 1262 sobre 98 (01/10, antes de anotar Google Maps como pendiente), 1245 sobre 97 (01/10, antes de las notas de version), 1240 sobre 96 (01/10, antes del diario del despliegue), 1238 sobre 96 (01/10, antes de corregir las pantallas digitales importadas), 1237 sobre 96 (30/09, antes del rediseno de Codigos y la regla de botones), 1231 sobre 96 (30/09, antes del cupon con aprobacion), 1229 sobre 96 (30/09, antes de acomodar OPEX), 1209 sobre 94 (30/09, antes de los dos idiomas), 1200 sobre 93 (30/09, con la franja programada, antes del diario), 1196 sobre 93 (30/09, la integracion antes de la franja programada), 1193 sobre 93 (30/09, cada rama por separado: ninguna veia los enlaces de las otras), 1189 sobre 93 (30/09, el almacen por tipo sin migracion), 1188 sobre 93 (29/09, al cerrar la captacion), 1179 sobre 92 (29/09, antes de la captacion), 1173 sobre 91 (29/09, al integrar el costo de OT), 1155 sobre 90 (29/09, los roles), 1144 sobre 89 (28/09), 1131 sobre 88 (28/09, el codigo promocional), 1121 sobre 87 (28/09, el volumen), 1109 sobre 86 (28/09, la rejilla), 1096 sobre 85 (28/09, VEND-01), 1072 sobre 84 (28/09), 1056 sobre 83 (25/09), 1045
sobre 82 (24/09), 1148
sobre 86 (23/09), 1101 sobre 85 (18/09), 753 sobre 57 (28/08), 606 sobre 48
(17/08) y 395 sobre 43 (10/08).

> [!danger] 2026-09-28 · este bloque llegó a `main` CON LOS MARCADORES DE CONFLICTO DENTRO
> El merge `a9ec0cc` (`feat/tope-descuento`) dejó commitados en este archivo un
> `<<<<<<< HEAD`, un `=======` y un `>>>>>>> feat/tope-descuento` **alrededor
> justo de este párrafo**, con dos recuentos incompatibles a la vez —1072 sobre
> 84 y 1059 sobre 83—. Estuvo así en `main` hasta que lo encontró la tarea
> VEND-01, que venía a tocar este mismo bloque.
>
> **Y es la lección de siempre, con una vuelta de tuerca:** ningún mandato de
> git lo delata —el merge se commiteó y `git status` salía limpio—, ninguna
> prueba mira este archivo, y **es lo primero que lee un agente**. La única
> razón por la que se vio es que alguien tenía que cambiar estas cifras y las
> leyó de verdad en vez de copiarlas. Resuelto midiendo con
> `node scripts/recuentos.mjs`, que es lo que este mismo recuadro manda hacer:
> **ninguno de los dos lados del conflicto era correcto.**

> **Y ojo, esta vez la cifra BAJÓ**, que es la primera vez que pasa y conviene
> decir por qué: el 23/09 se retiraron cinco manuales de usuario caducados de
> `vault/08-Manuales/`, y con ellos se fueron sus enlaces. No falta nada — se
> quitó lo que sobraba. Pero el bloque se quedó con la cifra de ANTES del
> borrado **el mismo día en que se borró**, y así estuvo hasta medirlo. Van
> cinco. El único remedio que ha funcionado nunca es correr el script.

> **Y ojo con lo que este párrafo afirmaba hasta hoy:** decía «0 rotos y 0
> notas huérfanas» con fecha del 28/08, y **las dos afirmaciones eran falsas**
> al medirlas el 18/09. Es el mismo vicio que el recuadro de abajo denuncia,
> en el mismo archivo: una cifra de calidad copiada en vez de medida es peor
> que no tenerla, porque quien la lee deja de comprobar.

### La estructura

```
vault/
├── 00-Indice/        MOC-Proyecto · glosario · preguntas-abiertas
├── 00-Inventario/    inventario-2026-08-11 (base de los manuales)
├── 01-Arquitectura/  vision-general · stack-y-dependencias ·
│                     entorno-y-despliegue · decisiones ·
│                     modelo-instancias-soberanas
├── 02-Backend/       _indice + 28 notas (`ls vault/02-Backend`, medido el 29/09;
│                     el «10» que decia aqui llevaba semanas mal). Las de
│                     siempre: api-endpoints, autenticacion-y-sesion,
│                     multi-tenancy-y-rls, inventario-y-sitios,
│                     arrendadores-y-contratos, comercial-propuestas-campanas,
│                     operaciones-y-ot, finanzas-y-cobranza,
│                     integraciones-externas, infraestructura-servidor. Y la
│                     cadena de precio del ADR 0039 y los roles del 0040:
│                     rejilla-franja-y-temporada + descuento-por-volumen +
│                     codigo-promocional + paquete-cerrado + roles-de-venta,
│                     y la bitacora de captacion (captacion, CAP-01)
├── 03-Frontend/      _indice + shell-y-navegacion · acceso-y-sesion-ui ·
│                     idiomas-es-en (espanol/ingles: interfaz I18N-01 y
│                     errores del servidor I18N-05) ·
│                     modulos-internos · paginas-publicas ·
│                     estado-y-data-fetching
├── 04-Datos/         esquema · migraciones
├── 05-Flujos/        flujo-login · flujo-acceso-con-google ·
│                     flujo-propuesta-a-campana ·
│                     flujo-facturacion-y-cobranza · flujo-orden-de-trabajo
├── 06-Operacion/     zonas-de-riesgo · convenciones ·
│                     verificacion-de-produccion
├── 07-Agentes/       AGENTES · tablero · diario/ (una nota por día)
└── 08-Manuales/      manual-tecnico
```

El prefijo numérico impone el orden de lectura natural: índice → arquitectura →
capas → datos → flujos → operación. Las carpetas con muchas notas llevan un
`_indice.md` propio.

### El punto de entrada

**`vault/00-Indice/MOC-Proyecto.md`** es el mapa de contenidos. Su promesa de diseño
es que **desde ahí se llega a cualquier nota en un salto**. Empieza siempre por él.

Trae además la tabla de identidad del producto — cada dato con su evidencia en
código, no de memoria:

| Dato | Valor | Evidencia |
|---|---|---|
| Producto vivo | Una sola app Next.js con BFF integrado | `ecosystem.config.js:1-3` |
| Framework | Next.js 14.2.29, App Router | `apps/web/package.json:17` |
| Base de datos | PostgreSQL, `pg` directo (sin ORM) | `apps/web/lib/server/db.ts:2` |
| Aislamiento | RLS de Postgres por `app.tenant_id` | `apps/web/lib/server/db.ts:60` y `:79` |
| Endpoints | **199** route handlers | `apps/web/app/api/**/route.ts` |
| Tablas | **82** | `vault/04-Datos/esquema.md` |
| Migraciones | **151** | `vault/04-Datos/migraciones.md` |

> Esos recuentos llevan fecha de validación **2026-12-17** (rama `feat/vallas-digitales`: las vallas en pantallas digitales — 151 migraciones con `20261217_vallas_pantalla_doohmain.sql`, ROJO R3 aprobado solo para local; 199 endpoints y 82 tablas sin cambio) (antes, **2026-12-07**, rama `feat/cambio-programado-rojo`: el cambio de creativo programado — 199 endpoints con `GET·POST /api/campanas/[id]/cambios-programados` y su `DELETE …/[cambioId]`, 82 tablas con `cambios_creativo_programados`, 150 migraciones) (antes, **2026-12-02**, rama `integra/vallas-02-12`: entran a `main` las vallas por catorcena, la bonificación y las excepciones por sitio del 26/11 — 197 endpoints con `/api/sitios/[id]/excepciones`, 81 tablas con `sitio_excepciones`, 149 migraciones) (antes, **2026-12-01**, rama `feat/cambio-de-arte`, CAMBIO-ARTE: 196 endpoints con `GET·POST /api/campanas/[id]/cambios-arte` y `PATCH·DELETE …/cambios-arte/[cambioId]`, 80 tablas con `campana_cambios_arte` y `creatividad_versiones`, 146 migraciones con `20261201_cambios_de_arte.sql`) (antes, rama `feat/imprenta-encuadre-vallas`, VALLAS-ENCUADRE: 194 endpoints con `PATCH /api/impresion/[id]/encuadre` y 145 migraciones con `20261201_impresion_encuadre_vallas.sql`; 78 tablas sin cambio. La 144, `20261130_vallas_corte_de_imagen.sql`, ya estaba y esta tabla seguía en 143) — y antes **2026-11-26** (rama `feat/vallas-venta-campana`, venta por valla fase 3: 193 endpoints con `GET·PUT /api/campanas/[id]/vallas`; 78 tablas y 143 migraciones sin cambio) (`main` local con la venta por valla fase 1 y el ADR 0053 juntos: 192 endpoints, 78 tablas y 143 migraciones) (rama `feat/vallas-venta-por-valla`, VALLAS-VENTA fase 1: `20261126_vallas_silencio.sql` y `20261126_vallas_venta_por_valla.sql` —78 tablas con `propuesta_item_vallas` y `reserva_vallas`, 143 migraciones—, sin rutas nuevas) (rama `feat/sin-codigos-recuperacion`, ADR 0053: 192 endpoints al retirar `POST /api/auth/codigo` y `/api/perfil/codigos-recuperacion`; 76 tablas y 141 migraciones sin cambio — la tabla `codigos_recuperacion` se queda sin uso) (2026-11-24, rama `feat/vallas-desde-inventario`, VALLAS-INV: 194 endpoints con `PUT /api/vallas/orden`, mover vallas con flechas desde el plano; 76 tablas y 141 migraciones sin cambio) (`main` local al fusionar `feat/propuesta-mapa-y-fotos`: 193 endpoints con `GET /api/propuestas/[id]/fotos`; 76 tablas y 141 migraciones sin cambio) (20/11, rama `feat/creativo-origen`, CREA-ORIGEN, encima de `main` `f3f43fa9`: 141 migraciones con `20261120_z_creatividades_origen.sql` —tres columnas en `creatividades`, ninguna tabla ni ruta—; 192 endpoints y 76 tablas sin cambio) (`main` local con las ramas del día juntas: 192 endpoints, 76 tablas y 140 migraciones —`20261120_vallas_esquina.sql` y `20261120_impresion_fecha_especial.sql`—, 1895 enlaces) (rama `feat/vallas-esquinas` encima de `integra/18-11` `2ad1152c`: 139 migraciones con `20261120_vallas_esquina.sql` —la columna `vallas.dobla`, ninguna tabla ni ruta—; 189 endpoints y 76 tablas sin cambio) (`integra/18-11` con las dos ramas del día juntas: 189 endpoints —`GET /api/vallas/ocupacion` y `POST /api/propuestas/competencia`—, 76 tablas y 138 migraciones —`20261120_propuestas_marca.sql`—) (rama `feat/vallas-plano-por-sitio`, encima de `integra/18-11`: una ruta nueva —`GET /api/vallas/ocupacion`, el plano de las vallas por sitio—, sin tablas ni migraciones; antes 187, 76 y 137) (19/11, rama `feat/space-eyes-campanas-excel`, encima de `integra/18-11`: una ruta nueva —`GET /api/space-eyes/campanas/excel`, el Excel de las campañas detectadas—, sin tablas ni migraciones; antes 186, 76 y 137) (rama `feat/vallas-decisiones`, encima de `integra/18-11`: la migración `20261119_vallas_sembrar_competencia_por_omision.sql` solo siembra filas —137 migraciones, sin tablas ni rutas nuevas; antes 186, 76 y 136—) (rama `feat/vallas-esqueleto`, encima de `integra/18-11`: la migración `20261119_vallas_esqueleto.sql` crea `vallas`, `vallas_grupos` y `competencia_categorias` —76 tablas, 136 migraciones— y siete rutas en `/api/vallas/**`, 186 endpoints; antes 179, 73 y 135) (rama `feat/imprentas-y-proporcion`, IMP-REQ, encima de `integra/18-11`: la migración `20261118_imprentas_y_requisitos.sql` crea `imprentas` —73 tablas, 135 migraciones— y tres rutas —`GET·POST /api/imprentas`, `PATCH /api/imprentas/[id]` y `PATCH /api/impresion/[id]/imprenta`—, 179 endpoints; antes 176, 72 y 134) (2026-11-18, rama `integra/18-11`, ENVIO-CLIENTE: la migración `20261118_envios_creativo_cliente.sql` crea `envios_creativo_cliente` —72 tablas, 134 migraciones— y tres rutas —`POST /api/propuestas/publica/[id]/creativos`, `GET /api/campanas/[id]/envios-cliente` y `GET·POST …/envios-cliente/[envioId]`—, 176 endpoints; antes 173, 71 y 133) (rama `integra/18-11`, IDIOMAS-SIN-ES: la migración `20261118_idiomas_servidor_sin_espanol_obligatorio.sql` —solo cambia el CHECK de `apariencia_instancia.idiomas`, sin tablas ni rutas; antes 132—; y una ruta nueva, `GET /api/propuestas/publica/[id]/sitios/[sitioId]` —fotos y ubicación del sitio en la liga del cliente—, sin tablas ni migraciones nuevas; antes, rama `integra/17-11`, que junta las cinco ramas del día —`feat/crm-comercial`, `feat/space-eyes-comprobantes`, `feat/seguimiento-campana-publica`, `feat/conteo-campanas-por-dia` y `feat/imprenta-creativos-y-prioridad`—: sobre lo del CRM, las tres rutas de SEG-CLIENTE y CONTEO-DIA (`GET /api/propuestas/publica/[id]/seguimiento`, `GET`/`PATCH /api/propuestas/[id]/imprenta-visible` y `GET /api/propuestas/conteo-diario`) y `20261117_propuesta_imprenta_visible.sql`, sin tablas; antes, con el CRM solo, 169, 71 y 131) (rama `feat/crm-comercial`, ADR 0051 Fases 2 a 4 —la 4, solo pantallas, no añade rutas ni tablas—: cuatro rutas de `/api/oportunidades`, tres tablas, `20261117_crm_oportunidades.sql` y `20261117_propuesta_cambios_por_trigger.sql`; antes 165, 68 y 129) (13/11, rama `integra/v0-12-11`, que junta `feat/dueno-dashboard-menu` —sin rutas ni tablas— y `feat/avisos-por-canal`; remedidos al integrarlas) (12/11, rama `feat/avisos-por-canal`, AVISOS-CANAL, encima de `integra/v0-12-10`: `GET`/`PUT /api/perfil/avisos`, la tabla `avisos_usuario` y `20261112_avisos_por_canal.sql`; el 11/11 eran 164, 67 y 128) (11/11, rama `feat/network-api-y-borrado`: NETWORK-API con `GET /api/network/espacios` y `GET /api/network/espacios/[id]/foto`, y CAMPOS-PANTALLA con `GET /api/instancia/campos-pantalla`; el `PUT` de PERMISOS-EDITABLES va en una ruta que ya existía; sin tablas ni migraciones; antes 161, 67 y 128) — y antes **2026-11-10** (rama `feat/idiomas-desde-administracion`, IDIOMAS-SERVIDOR: `GET`/`PUT /api/idiomas-servidor`, la tabla `apariencia_instancia` y `20261110_idiomas_del_servidor.sql`; antes 160, 66 y 127) — y antes **2026-11-05** (rama `feat/portugues-documentos`, P3 del portugués, encima de `integra/portugues`: la migración `20261105_idioma_portugues.sql`, sin rutas ni tablas nuevas; antes 160, 66 y 125) (2026-11-04, rama `integra/idiomas` con `feat/idioma-instancia` y `feat/idioma-por-usuario` integradas: la ruta `GET`/`PUT /api/perfil/idioma` y la migración `20261103_usuarios_idioma_preferido.sql` de IDIOMA-USUARIO, sin tablas nuevas; antes 159, 66 y 124) (2026-11-03, rama `feat/idioma-instancia`, ADR 0049, encima de `integra/idiomas`: la migración `20261103_idioma_documentos_por_instancia.sql`, sin rutas ni tablas nuevas; antes 159, 66 y 123) (2026-11-02, rama `feat/moneda-por-instancia`, ADR 0048, encima de `integra/ingles`: la migración `20261102_moneda_inmutable_por_instancia.sql`, sin rutas ni tablas nuevas; antes 159, 66 y 122) (2026-10-29, rama `integra/v0-12-5` con DOOH-API y PROP-COMPLETA integradas: cuatro rutas nuevas —`GET /api/campanas/[id]/doohmain-estado`, `POST /api/creatividades/[id]/doohmain`, `POST /api/propuestas/[id]/enviar` y `POST /api/propuestas/[id]/items`— y la migración `20261029_propuestas_condiciones_vigencia_vendedor.sql`, sin tablas nuevas; antes 155, 66 y 121) (rama `integra/v0-12-5`, que junta EXT-CONTRATO, UBIC-01 y las fichas B41–B45, B56 y D6, sin rutas ni tablas nuevas aparte de las de EXT-CONTRATO; rama `feat/extender-con-contrato`, EXT-CONTRATO: la tabla `campana_extensiones` y su migración, y el `GET` de las extensiones en la ruta que ya existía, así que los endpoints siguen en 155; el 27/10 eran 155, 65 y 120) (27/10, rama `integra/v0-12-4`, que junta el rediseño de los módulos, TENT-PROP con `20261026_reserva_estatus_por_omision.sql`, el contrato firmado editable y la ficha de campaña; el 23/10, rama `test/venta-propia-o-arrendada`, CONTRATO-FIRMADO-EDITABLE: `GET /api/contratos/[id]/versiones`, la tabla `contrato_versiones_firmadas` y su migración; el 22/10 eran 154, 64 y 118) (22/10, rama `feat/comercial-negociacion`, NEG-01: Comercial negociación deja de ser maqueta encima de `prospectos` — nueve rutas, cuatro tablas y su migración; y `GET /api/campanas/[id]/programacion-doohmain`, la vista previa de lo que se manda a DOOHmain; y el horario individual de la campaña, `PATCH …/horario-doohmain` con `20261022_campana_horario_doohmain.sql`. El 21/10 eran 143, 60 y 115) (21/10, rama `feat/notificaciones-por-usuario` sobre `main` con el lote de seguridad, todo dentro de la v0.12.0 reescrita el 21/10: una ruta —`DELETE /api/notificaciones/[id]`—, una tabla —`notificaciones_usuario`— y su migración. El 20/10 eran 142, 59 y 114, con la v0.12.0; las tablas eran 59 y no 60 porque hasta el 14/10 `recuentos.mjs` contaba un `if` de un comentario SQL como tabla —el 60 de hoy es una tabla de verdad—), medidos con
> `node scripts/recuentos.mjs` sobre este árbol. Trátalos como una
> afirmación con fecha, no como una verdad permanente — §5 explica cómo
> reverificarlos.
>
> [!danger] Y el 2026-09-28 este bloque llego a tener MARCADORES DE CONFLICTO
> commitados, con DOS cifras incompatibles a la vez
> Un merge dejo `<<<<<<< HEAD` / `=======` / `>>>>>>>` dentro de este mismo
> parrafo, afirmando 1072/84 y 1059/83 al mismo tiempo. Estuvo asi en `main`
> durante dos commits.
>
> **Por que no lo vio nadie, que es lo que hay que aprender:**
>
> - `git merge` SI lo reporto — pero la salida se miro con `| tail -6` y el
>   conflicto de este archivo quedo **fuera de la ventana**. Truncar la salida de
>   un mandato que reporta problemas es como se pierden los problemas.
> - **`git status` salia limpio**, porque ya estaba commiteado.
> - **Ninguna prueba mira este archivo.** Las 2120 seguian en verde.
> - Y encima se edito una cifra **dentro** de la region en conflicto sin ver los
>   marcadores, lo que dejo el lado de arriba correcto y el de abajo viejo.
>
> Lo caza un agente que **lee** este bloque en vez de copiarlo — que es justo lo
> que este recuadro lleva cinco versiones pidiendo. Y se comprueba en un segundo:
>
> ```
> git grep -l "^<<<<<<< HEAD$"
> ```

> [!danger] NO LOS ACTUALICES A MANO. Córrelos.
> ```
> node scripts/recuentos.mjs
> ```
> Imprime las siete de golpe, **medidas sobre el árbol donde lo corres** — y eso
> importa, porque cada worktree está en una rama distinta y da otro número.
>
> **Este archivo ha tenido las MISMAS SEIS CIFRAS MAL TRES VECES**, y la tercera
> es la que enseña algo: se corrigieron a mano en un commit y **la misma rama**
> las volvió a caducar dos commits después, al añadir cuatro `route.ts` y dos
> migraciones. El problema no es que nadie se acuerde: es que **una cifra que se
> mantiene a mano en un repositorio que crece caduca en el commit siguiente.**
>
> **Y van CUATRO — 2026-09-23, con el ADR 0038.** Esta vez el mecanismo fue
> nuevo y conviene que quede escrito: el plan de implementación tenía una tarea
> dedicada a poner la bóveda al día, **y esa tarea no listaba este archivo ni el
> MOC**. Se ejecutó entera y en verde, y las cifras se quedaron viejas *por
> seguir el plan*, no por saltárselo.
>
> La lección práctica: **una tarea de «actualizar la documentación» que no
> nombra `CLAUDE.md` y `vault/00-Indice/MOC-Proyecto.md` no está actualizando la
> documentación** — está actualizando otra cosa. Los dos son lo primero que lee
> un agente, y son los que caducan sin que nadie lo note.

> **Este archivo ya los tuvo mal TRES VECES, y por eso conviene decirlo aquí:**
> entre el 10/08 y el 28/08 arrastró seis cifras desfasadas —endpoints, tablas,
> migraciones, notas, enlaces y el número de ADR— **mientras la bóveda estaba
> al día**. Y volvió a pasar: al 18/09 arrastraba **las mismas seis**, otra vez
> con el MOC ya correcto. La segunda vez no la delató nadie leyendo: la delató
> una auditoría que las midió una por una. La lección no es «actualízalas»,
> es que **este bloque hay que medirlo, no releerlo**. Es el sitio que más caro cuesta tener mal: es lo primero que lee un
> agente, y arranca con seis números falsos antes de abrir una sola nota.

### Cómo está escrita cada nota

Todas llevan **frontmatter** YAML con la misma forma:

```yaml
---
tipo: arquitectura        # moc · arquitectura · operacion · contrato · tablero · ...
estado: verificado        # verificado | en-curso
actualizado: 2026-08-13   # fecha de la última validación contra el código
tags: [instancias, despliegue, flota]
archivos:                 # los archivos reales que la nota describe
  - db/schema.sql
  - apps/web/middleware.ts
---
```

El campo **`actualizado:`** es el que da o quita autoridad a la nota: dice hasta
cuándo se comprobó contra el código. El campo **`archivos:`** permite el camino
inverso — saber qué nota describe el archivo que estás por tocar.

Dentro del cuerpo:

- **Wikilinks** entre notas, con dobles corchetes y el nombre del archivo sin
  extensión. Los que apuntan a subcarpeta llevan la ruta (`02-Backend/_indice`).
- **Citas con `archivo.ts:línea`** por todas partes. Es la convención más valiosa de
  la bóveda y también la más frágil: ver el aviso de §5.
- **Callouts de Obsidian** (`> [!warning]`, `> [!danger]`, `> [!important]`,
  `> [!tip]`, `> [!note]`) para separar lo obligatorio de lo informativo. Se leen
  bien en texto plano aunque no los renderice nada.

---

## 3 · Lectura obligatoria antes de escribir código

El propio MOC lo marca como obligatorio, en este orden:

1. **`vault/07-Agentes/AGENTES.md`** — el contrato de trabajo en paralelo.
2. **`vault/06-Operacion/zonas-de-riesgo.md`** — qué es ROJO, AMARILLO y VERDE.
3. **`vault/07-Agentes/tablero.md`** — qué zonas están tomadas ahora mismo.

### AGENTES — las cinco reglas

1. **Reclama tu zona en el tablero antes de escribir.** Si está tomada, elige otra
   tarea; no esperes.
2. **Una rama por agente.** Nunca commitees en la rama de otro, nunca rebases
   trabajo ajeno.
3. **Commits pequeños.** Uno por cambio coherente.
4. **La nota de la bóveda se actualiza en el MISMO commit que cambia el código.**
5. **Si tu cambio toca sesión, tenant, migración o dinero → es ROJO.** Para y pide
   aprobación humana.

El código está particionado en **12 zonas** (`Z1 · Auth` … `Z12 · Docs`), derivadas
de qué archivos cambian juntos, con **dueño único a la vez**. Aparte hay una lista
de **archivos de alto contacto** que se reclaman por separado aunque estés en otra
zona, porque tocarlos bloquea a los demás: `middleware.ts`, `next.config.mjs`,
`lib/server/db.ts`, `lib/server/auth.ts`, `lib/server/errores.ts`, `lib/modulos.ts`,
`components/demo/shell/nav.ts`, `db/schema.sql`, `package.json` y
`docs/Registro_Cambios.md`, entre otros.

### Zonas de riesgo — la regla de oro

> Si el cambio toca **sesión, tenant, migración o dinero**, es ROJO aunque parezca
> de una línea.

Las siete zonas rojas son: autenticación y sesión (R1), aislamiento entre
organizaciones por RLS (R2), migraciones ya aplicadas en producción (R3), dinero
irreversible (R4), borrados en cascada (R5), configuración de nginx y del proceso
(R6) y la escritura sin sanear de la configuración de una instancia (R7).

**R2 merece atención especial porque su modo de fallo no da error**: usar `qRaw`
donde tocaba `q` hace que una consulta devuelva cero filas en silencio, o datos de
otra empresa. Ya pasó dos veces, y una dejó el desbloqueo de usuarios inservible un
despliegue entero.

> **Las pruebas unitarias no ven los fallos de RLS**: simulan la base. Los dos
> peores fallos de aislamiento del proyecto pasaron las unitarias sin despeinarse.
> Todo lo que toque tenant o sesión necesita `cd apps/web && npm run test:e2e`.

---

## 4 · Convenciones que el código da por supuestas

Están completas en `vault/06-Operacion/convenciones.md`. Lo mínimo:

- **Todo en español**: archivos, funciones, variables, columnas, comentarios y
  mensajes de error. Los únicos anglicismos son los del framework (`page.tsx`,
  `route.ts`) y los del dominio (DOOH, spot).
- **Capas fijas**: `route.ts` → `*-controller.ts` → `*-repo.ts` → `db.ts`. El SQL
  vive en el repo, nunca en el route, y siempre parametrizado. Toda operación por
  `id` lleva `and tenant_id = $n` como segunda capa sobre la RLS.
- **Los comentarios explican el porqué, no el qué**, y documentan el fallo que
  motivó la decisión. Media docena de comentarios de este repo son lo único que
  impide que el mismo error vuelva: no se borran al refactorizar.
- **Commits convencionales en español y sin acentos**:
  `fix(seguridad): el desbloqueo leia usuarios sin contexto de tenant`. El cuerpo se
  usa de verdad: explica el porqué, lo que apareció al hacerlo y qué se verificó.
- **Dos suites, y las dos se corren desde `apps/web/`**: `cd apps/web && npm test`
  (unitarias, sin Docker) y `cd apps/web && npm run test:e2e` (integración contra
  Postgres real en el 5433, en serie, contra un Next real en el puerto 3311).

> [!warning] No copies de aquí un recuento de pruebas — mídelo
> **Crecen con cada tarea.** De 789 el 12/08 a **1005 en 94 archivos** el 28/08,
> y las e2e de 12 a **29 archivos**. Cualquier cifra escrita aquí caduca al
> siguiente commit, y **este archivo ya la tuvo mal tres veces** — la última
> arrastró seis recuentos desfasados durante dieciocho días **mientras la bóveda
> estaba al día**. Si necesitas el número, córrelo:
> `cd apps/web && npm test`.
>
> **Y ojo con dónde lo corres:** cada worktree está en una rama distinta y da un
> recuento distinto. Mídelo en el mismo árbol donde vas a trabajar, no en otro.
- **Migraciones** `YYYYMMDD_descripcion.sql`, transaccionales e idempotentes. **No
  se edita una ya aplicada** y **no se toca `db/schema.sql` directo**.
- **La bitácora es parte del trabajo**: si el cambio se nota desde la aplicación,
  tiene entrada en `docs/Registro_Cambios.md`, en lenguaje llano.

> [!warning] Los scripts de pruebas NO existen en la raíz del repo
> `test`, `test:e2e` y `typecheck` viven en `apps/web/package.json`. Corridos desde
> la raíz devuelven `npm error Missing script`, que es fácil de confundir con «el
> entorno está roto». La raíz solo tiene `build`, `dev`, `lint`, `format` y
> `check-types` (este último delega en turbo). **Antepón siempre `cd apps/web`.**

> [!danger] Las e2e exigen un build de Next hecho ANTES, o fallan las 12 en falso
> `apps/web/lib/test/servidor-e2e.ts:31` arranca el servidor con `npx next start`,
> que **reutiliza el build existente y no construye nada**. En un worktree recién
> clonado no hay `.next/BUILD_ID`, así que **todos** los archivos e2e mueren con «El
> servidor de pruebas no respondió … tras 60 s» — y tardan **636 s** en hacerlo.
> El rojo no dice nada del código: dice que falta el build.
>
> ```
> cd apps/web && npm run build && npm run test:e2e   # 61 s con el build hecho
> ```
>
> Comprobado el 2026-08-13, y otra vez el 28/08 al abrir un worktree nuevo
> desde `main`: el síntoma es idéntico y sigue sin decir nada del código.

> [!danger] Y la tercera de la familia: MUTAR CONTRA LAS e2e SIN RECONSTRUIR
> da «sobrevive» en FALSO — y es la peor, porque miente a favor
> Encontrada el **2026-09-28** midiendo la Fase 3 del ADR 0039. Tres mutantes
> dieron **SOBREVIVE**, incluido el que quitaba el `for update` que resuelve una
> carrera por el último uso de un cupón. **Ninguno era un fallo de la prueba:**
> `servidor-e2e.ts:31` arranca con `npx next start`, que **reutiliza el build y no
> compila nada**, así que las e2e estaban ejerciendo **el código de antes de
> mutar**.
>
> **Por qué es la peor de las tres.** Las otras dos de esta familia fallan hacia
> el rojo: una página en blanco o doce e2e muertas se ven y se investigan. Ésta
> falla **hacia el verde**: te dice que tu prueba no protege nada cuando en
> realidad sí protege, y la reacción natural —reescribir la prueba para «que
> muerda»— te deja peor de lo que estabas.
>
> **La regla, y no admite atajo:**
>
> ```
> mutar → npm run build → npm run test:e2e → restaurar → npm run build
> ```
>
> Un `npm run build` **por cada mutante**, antes de medirlo. Si eso es demasiado
> caro para tu lote, **muta contra las unitarias y di en el informe que las e2e no
> se mutaron** — que es lo que hizo la Fase 1, y es honesto. Lo que no vale es
> mutar contra e2e sin reconstruir y apuntar el resultado.

> [!danger] Y su hermana: reconstruir `.next` con un `next start` YA CORRIENDO
> deja la página EN BLANCO, sin un solo error
> Pasó el **2026-09-18** y costó un diagnóstico entero. El servidor arrancó con
> un `BUILD_ID` y un `npm run build` posterior lo cambió, así que el navegador
> pedía chunks de un build **que ya no existía**. React no arranca y la página
> queda en blanco: ni error de red, ni 500, ni nada en el log del servidor. Se
> parece exactamente a un defecto de código y no lo es.
>
> Se diagnostica comparando el `BUILD_ID` que sirve el proceso con
> `cat apps/web/.next/BUILD_ID`. La regla es simple:
>
> ```
> build PRIMERO, servidor DESPUÉS      # y si reconstruyes, reinicia
> ```
>
> Y al reiniciar, **mata al dueño del puerto**
> (`Get-NetTCPConnection -LocalPort <puerto>`), no al envoltorio de `npx`:
> matar el envoltorio deja al hijo sirviendo el build viejo, que es la misma
> trampa otra vez y más difícil de ver.

> [!danger] Y NO SIEMPRE se queda en blanco — a veces sirve código viejo tan campante
> El recuadro de arriba decía «deja la página en blanco» como si pasara siempre.
> **No pasa siempre, y el caso bueno es el peligroso.** Encontrado el
> **2026-09-18 por la tarde**, al arrancar el ensayo del guion del Summit: el
> proceso del 3399 llevaba corriendo desde las **11:30** y el build de disco era
> de las **17:16** —casi seis horas— y **la aplicación se veía perfecta**.
> Inventario, reportes, todo. Estaba sirviendo el código de la mañana sin dar una
> sola señal.
>
> El motivo es que los trozos de código viven en `/_next/static/chunks/` y **no
> llevan el `BUILD_ID` en la ruta**: mientras un trozo conserve su nombre, el
> servidor viejo lo sirve sin quejarse. La pantalla se queda en blanco **solo
> cuando el nombre cambia**, o sea según lo que hayas tocado. Un fallo que
> aparece a veces es peor que uno constante, porque el constante se ve.
>
> **Consecuencia práctica, y es la que importa: «se ve bien» NO prueba que el
> servidor sirva el build de disco.** Si has reconstruido, el estado de la
> pantalla no te dice nada; compara las dos cadenas o reinicia. Reiniciar cuesta
> **376 ms**, que es menos de lo que cuesta dudarlo.

> [!danger] `next dev` deja el botón «Entrar» MUERTO para siempre, sin un solo error
> Encontrado el **2026-09-18** levantando el entorno para el manual, y es la
> tercera de esta misma familia: un entorno que se ve roto y **no lo está**.
>
> `next dev` usa `eval()` para el Fast Refresh de React. La CSP del 28/08 trae
> `script-src 'self' 'unsafe-inline'` **sin `'unsafe-eval'`**
> (`apps/web/next.config.mjs:103`, aplicada globalmente por `headers()`), así que
> el navegador lo bloquea, React **nunca hidrata**, y el botón de login queda
> deshabilitado sin ningún mensaje. Parece un defecto de la pantalla y es del
> entorno.
>
> **El rodeo, y no se toca la CSP de producción por esto:**
>
> ```
> cd apps/web && npm run build && npm start
> ```

> [!danger] Y la peor de todas, porque `git status` NO puede delatarla:
> el árbol de trabajo en CRLF **bloquea toda migración futura**
> Diagnosticada el **2026-09-21**. El síntoma: `node scripts/migrar.mjs` sale con
> **código 3** — «una migracion YA APLICADA tiene otro contenido en disco» — y
> **no aplica nada**. Parece que alguien editó una migración aplicada, que es lo
> que el repositorio prohíbe. **No es eso.**
>
> El runner registra el **sha256 del archivo tal como está en disco**. Con
> `core.autocrlf=true` —que es lo que hay en esta máquina— un checkout deja
> CRLF, y el checksum de una migración **depende de en qué máquina se hizo el
> checkout**. `.gitattributes` congela `db/migrations/*.sql` a `text eol=lf`
> desde el 18/09, **pero git no reescribe un archivo que ya está en disco**: los
> que ya estaban se quedaron en CRLF para siempre.
>
> **Y aquí está lo que lo hace caro:** con el atributo `text`, git normaliza al
> commitear, así que **`git status` sale LIMPIO** con el árbol en CRLF. No hay
> ningún mandato de git que te lo diga. Medido ese día: **30 de 86** migraciones
> en CRLF en un árbol que `git status` daba por limpio, y **29 divergencias**
> contra `spaces_ver2` — la base de la demostración del SUMMIT.
>
> **Cómo se ve, y cómo se arregla.** El diagnóstico es comparar el archivo con su
> variante sin CR; si el hash cambia, hay CRLF:
>
> ```bash
> for f in db/migrations/*.sql; do
>   [ "$(sha256sum < "$f")" != "$(tr -d '\r' < "$f" | sha256sum)" ] && echo "CRLF: $f"
> done
> ```
>
> Y la cura es **rematerializar el árbol desde git**, con `git status` limpio
> antes (si no, se lleva por delante una migración sin commitear):
>
> ```bash
> git status --short db/migrations/     # tiene que salir VACIO
> rm -f db/migrations/*.sql && git checkout -- db/migrations/
> ```
>
> **No uses `--forzar-checksum` para esto.** Esa bandera le dice al registro que
> el contenido nuevo es el bueno, y aquí el contenido nuevo es el **equivocado**:
> el registro estaba bien y el disco mal. Forzarlo graba la mentira.
>
> **Ojo con el sentido del error**, que es lo que confunde: si el registro de una
> base se escribió desde un árbol CRLF, arreglar el árbol **rompe esa base** y
> deja de romper las demás. Es el mismo defecto con el signo cambiado, y ya pasó
> dos veces (B2 y B23). La señal de que vas bien: el hash del archivo en disco
> tiene que coincidir con `git show HEAD:<ruta> | sha256sum`, que es el canónico.
>
> Y hay bases **exentas sin que se note**: las filas con el centinela
> `'backfill'` se saltan la comprobación (`scripts/migrar.mjs:199`), y
> `spaces_e2e` se recrea de cero en cada corrida, así que su registro se escribe
> **siempre desde el disco de hoy**. Consecuencia: **las e2e en verde no ven nada
> de esto, por construcción.**

### La trampa del orden de migraciones

El orden **no es lexicográfico puro**. El mapa `ANTES_DE` con las dos excepciones
reales vive en **`scripts/migrar.mjs:61`** desde el 17/08 (F3.2) y se declara una
sola vez: `apps/web/lib/test/db-e2e.ts` tenía una copia y ahora importa
`ordenar()` de ahí (`db-e2e.ts:165`). Cualquier cosa que aplique migraciones tiene que reproducir
ese orden o una base nueva no levanta.

### Las bases son de PRUEBAS — incluida la de producción

> **Corregido el 2026-08-19 por Jochelo.** Hasta esa fecha este apartado afirmaba que
> el 5433 tenía «datos reales» y prohibía borrar. **Era falso**, y esa frase hizo que
> media docena de ensayos se ataran las manos sin necesidad.

`db/docker-compose.yml` levanta Postgres en el **5433** con la base `spaces`. Esa base,
la de integración (`spaces_e2e`) y **también `spaces_prod` en el droplet** son **datos de
prueba**: se pueden reiniciar y borrar si conviene, y **preguntar antes ya no hace falta**.

Consecuencia práctica más importante: **una migración contra producción no arriesga datos
de clientes**, así que se puede ensayar contra ella. Lo que sí sigue costando es el tiempo
de dejar el servicio caído, y eso no lo cambia nada de esto.

> [!warning] El guard del arnés se queda, y no es una contradicción
> El arnés **sigue negándose a apuntar a una base cuyo nombre no acabe en `_e2e` o
> `_test`**, porque `recrearEsquema()` hace `drop schema public cascade` y ese guard evita
> el borrado **accidental** —el que nadie decidió—. Que los datos sean de prueba no
> significa que convenga perderlos a mitad de una corrida sin enterarse. **No lo
> desactives**: si quieres reiniciar una base, hazlo a propósito y por su nombre.

---

## 5 · La bóveda caduca — y cómo comprobarlo

Es su propiedad más importante y la que más fácil se olvida. Se escribió el 07/08 y
**en cinco horas quedaron obsoletas cuatro afirmaciones**. Última validación
completa contra el código: **2026-08-10**.

`convenciones.md` documenta cuatro chequeos mecánicos, que hay que correr al retomar
el proyecto tras unos días y siempre después de un lote grande de commits:

1. **Los recuentos cuadran** — endpoints, migraciones y tablas contra lo que afirman
   el MOC, `api-endpoints`, `esquema` y `migraciones`.
2. **Todo wikilink resuelve y ninguna nota queda huérfana.**
3. **Toda ruta citada existe** — ojo: las rutas se escriben relativas al repo *o* a
   `apps/web`, hay que probar las dos bases; y `Test-Path` trata `[id]` como comodín,
   así que hace falta `-LiteralPath` o dan falsos negativos todas las rutas
   dinámicas de Next.
4. **Los números de línea no han derivado** — el que más deriva encuentra y el único
   que no es binario.

> **Un archivo que crece invalida todas sus citas de golpe.** `lib/server/auth.ts`
> pasó de 188 a 230 líneas al añadir una función, y con eso **ocho citas de cinco
> notas distintas** apuntaron a la línea equivocada. Ninguna daba error: solo
> mandaban al sitio erróneo.

Y lo que ningún script detecta: que una nota describa correctamente algo que **ya se
decidió de otra forma**. Para eso, `git log --since` y la bitácora desde la fecha
del último `actualizado:`.

### Aviso vigente sobre otra documentación

`README.md` en la raíz **está desactualizado**: describe un backend Fastify
(`apps/api`), rutas `/var/www/spaces-dooh` y despliegue automático en cada push.
Nada de eso es cierto. La pista Fastify/Prisma está archivada en `_archive/api`.
Hay **una sola pista viva**: `apps/web`, Next con BFF integrado sobre `db/schema.sql`.

---

## 6 · Ramas: dónde se trabaja qué

**Todo el trabajo de instancias soberanas está en `main` desde el 2026-08-28**
(PR #10, 310 commits). La rama `feat/servidor-padre-instancias` y su worktree
`.claude/worktrees/servidor-padre` **ya no existen**: se retiraron al aterrizar.

> Si un documento te manda entrar a ese worktree, está viejo. Y si te dice que el
> trabajo de instancias «no va en la rama principal», eso era cierto hasta el
> 28/08: se aisló mientras estaba a medio hacer, y se fusionó cuando dejó de
> estarlo.

| Rama | Worktree | Para qué |
|---|---|---|
| **`main`** | — | **La base, y donde vive el trabajo de instancias.** Protegida por `ci.yml` (typecheck + test + build) y `lockfile-check.yml` |
| `feat/ui-base-404-atajos` | raíz del repo | UI base y atajos del 404 |
| ~~`integra/entidades-y-reportes`~~ | — | **ATERRIZADA el 18/09**, PR #91 (`ac4f71c`): multi-entidad y el modulo de reportes. 68 commits. Ya no existe como trabajo pendiente |
| **`chore/retirar-scripts-pista-archivada`** | — | **F5.5, preparada y SIN FUSIONAR.** Depende de F3.6, que espera el registry. **No la borres** |
| `docs/manual-usuario-y-reglas-agentes` | — | Ya absorbida; redundante |

### Cómo se trabaja ahora

Una rama por tarea, salida de `main`, y **PR en vez de fusión local**. El motivo
no es ceremonia: `ci.yml` corre typecheck, pruebas y build **en una máquina
limpia**, que es una verificación independiente de la que hagas tú aquí. Los dos
merges del 28/08 se hicieron así.

```powershell
cd C:/Users/Server/spaces_doohmain_nueva
git fetch emiliano main:main
git worktree add -b <tipo>/<asunto> .claude/worktrees/<asunto> main
cd .claude/worktrees/<asunto>
npm install
copy ../../../apps/web/.env       apps/web/.env
copy ../../../apps/web/.env.local apps/web/.env.local
cd db; docker compose up -d      # Postgres de desarrollo en el 5433
```

Sin `node_modules` ni `.env` no corre ni la primera prueba.

> [!warning] El worktree raíz está en `feat/ui-base-404-atajos`, no en `main`
> No cambies de rama ahí para trabajar: abre un worktree. Y como `main` no está
> desplegado en ninguno, para actualizarlo se usa `git fetch emiliano main:main`,
> que no necesita checkout.

### El PADRE despliega desde `main`

Desde el 28/08, `/var/www/Spaces` en `137.184.107.53` está en `main`. Antes
seguía a `feat/servidor-padre-instancias`, y dejarlo así habría hecho que sus
`git pull` no trajeran nada **sin dar ningún error**.

Y la secuencia de despliegue **ya no es `pm2 restart`**: la aplicación la arranca
systemd como el usuario `padre`. Está en
`vault/01-Arquitectura/entorno-y-despliegue.md` y en
`docs/evidencias/padre-fuera-de-root-20260828.md` §5.

### Remotos — cuidado con este

| Remoto | URL | Estado |
|---|---|---|
| **`emiliano`** | `emiliano-cyber/spaces_dooh_new` | **El vivo.** Aquí se empuja |
| `origin` | `CarlosMend87/spaces-dooh` | **Muerto: 408 commits atrás.** No empujar |

---

## 7 · Estado del trabajo de instancias soberanas

El modelo aprobado el 2026-08-12 sustituyó al diseño anterior de subdominios por
tenant. **Un solo código, muchas instancias**: cada owner corre su copia completa en
su propio droplet, con su base y su dominio. Se trabaja una vez en el **PADRE**, se
prueba en **DEMO**, y cada instancia jala la versión estable. La RLS no desaparece:
queda como defensa en profundidad dentro de cada instancia, pero deja de ser el
modelo de negocio.

El contexto completo —qué cambió, qué costó, qué está bloqueado y por quién— está en
**`vault/01-Arquitectura/modelo-instancias-soberanas.md`**.

### Cuál es el plan vigente

> **Ojo, hay dos y solo uno manda.** `docs/Plan_Instancias_Soberanas_v3.md` es el
> vigente: **46 tareas**, marcado *aprobado para ejecución* el 2026-08-13, y declara
> en su cabecera que **sustituye al v2**, que queda archivado. El v2
> (`Plan_Instancias_Soberanas_v2.md`, 40 tareas, commit `9e244c7`) sigue en `docs/`
> como historia. Si una instrucción cita 40 tareas, viene del plan viejo.

`docs/prompt-ejecucion-plan-v3.md` trae cómo se arranca una sesión de ejecución.

### Reglas de esa ejecución

- **Una tarea = un commit**, en el orden del plan, respetando su campo «Depende de».
- **TDD literal**: primero la prueba que la tarea describe, **en rojo y a la vista**;
  la implementación va en un paso separado.
- Al terminar, se corre el **comando de verificación exacto** de la tarea. No se
  parafrasea ni se sustituye.
- **Nada de `ssh`, `doctl` ni `curl` contra producción.** Cuando una tarea pide un
  comando contra un servidor, se escribe para que lo corra una persona.
- **`apps/web/lib/test/aislamiento.e2e.test.ts` tiene que pasar sin tocarse.** Si una
  tarea obliga a abrirlo, esa tarea está mal.
- **No se replanea.** Si el repositorio contradice una tarea, se para y se muestra la
  evidencia con `archivo:línea`.

### Lo que está detenido — al 2026-08-31

**El proyecto ya no está limitado por trabajo, sino por decisiones.** De las 10
tareas que quedaban con objeto, **9 esperaban el nombre del registry de imágenes**.
Ese nombre llegó el 31/08 y **F2.3 se cerró el mismo día, con imagen publicada**.
Y la auditoría de esa tarde encontró que **F5.3 y F5.4 ya estaban hechas** —el
trabajo se hizo en las siete semanas de la rama larga y el tablero no lo recogió—:
**quedan 7**, y la Fase 5 va por **5 de 8**, no 3. Evidencia medida en
`docs/evidencias/auditoria-f5-31-agosto.md`. Y con **F8.2** hecha esa misma tarde,
**la Fase 8 queda completa** y bajan a **6**.

> [!success] 2026-08-31 · el registry existe
> **`registry.digitalocean.com/registryspaces`**, NYC3, **plan gratuito** (500 MiB,
> un repositorio). Lo que queda de esas 9 no es decidir: es que **una persona ponga
> las tres claves y empuje la primera etiqueta** —
> `docs/evidencias/registry-TH-P4b.txt`, que **sustituye a `registry-TH-P4.txt`**.
>
> El nombre **no se quema en ningún workflow ni script**: entra por `vars.REGISTRY`.
> Los workflows ya están escritos y **paran en seco cuando faltan las variables, a
> propósito** (`release.yml:183-189`).
>
> **Y ya está medido**: con `v0.0.1-rc2` dentro, el registro marca **11 %** de
> 500 MiB, o sea **~55 MiB** la primera versión completa. **El plan gratuito
> sobra y no hay que subir a Basic.** Lo que falta por saber es el **coste
> incremental**, que es el número que manda: las versiones comparten capas, así
> que la segunda dirá si cada release cuesta ~6 % (caben ~15) o ~11 % (caben ~9).
> Se lee en el mismo sitio tras el próximo `release.yml`.

> [!success] 2026-08-31 · F2.3 CERRADA — la primera imagen existe
> `v0.0.1-rc2` publicada en el canal `beta`, digest `sha256:12089fb4…`, con
> **1009 unitarias y 295 e2e en verde**. Detalle del recorrido en
> [[01-Arquitectura/entorno-y-despliegue]].
>
> **La Fase 2 pasa a 5 de 6.** Lo único que le falta es **F2.4**, y esa no la
> desbloquea el registry: espera la decisión de qué dirección representa a DEMO.

Fases cerradas: **0, 1, 2, 3, 4, 6 y 8** — la **3** al cerrarse **F3.5** y la **2**
al cerrarse **F2.4**, las dos el **2026-09-02**. La 5 en 6 de 8. **Quedan DOS**:
`F5.6` y `F5.7`, y las dos son «instalar de cero».

> [!success] 2026-09-02, tarde · **F2.4 CERRADA, y esta vez medida**
> `v0.3.0` promovida a **`estable`**. Es la primera versión que llega de verdad al
> canal que consumen las instancias — la del 01/09 nunca llegó, ver el aviso de
> abajo.
>
> **Lo que lo hace un cierre y no una afirmación:** el propio workflow releyó el
> digest del registro después de reetiquetar y comprobó que coincide con el
> validado. Ese paso **es** el criterio de aceptación de F2.4, y hoy pasó en verde
> por primera vez.
>
> Costó **cuatro intentos**, y ninguno por el código de la aplicación:
> `DEMO_URL` pegada con un espacio delante · el workflow viejo, porque
> `workflow_dispatch` toma el archivo de la rama que se elige y se lanzó antes de
> fusionar · la versión pegada con un punto detrás (`'v0.3.0.'`) · y por fin.
>
> **Los tres primeros los cazaron los guards con el valor entre comillas**, que es
> lo único que hace visible un espacio o un punto. Ninguno llegó a tocar el
> registro.

> [!danger] 2026-09-02, mañana · **F2.4 llevaba un día CERRADA EN FALSO**
> Este archivo, la bitácora y la bóveda decían que `v0.1.0` se promovió a
> `estable` el 01/09. **No ocurrió.** Al correr «Promover a estable» de verdad
> por primera vez, el propio workflow leyó el registro y dijo:
>
> > `No había 'estable' antes de este run: no hay digest al que volver.`
>
> Comprobado que el camino de fallo **no borra la etiqueta** —
> `promover.yml` imprime y sale—, así que no hay explicación alternativa: si
> aquel run hubiera llegado a reetiquetar, `estable` existiría hoy. Lo más
> probable es que fallara en la primera puerta, porque **`DEMO_URL` no existía
> como variable del repositorio hasta el 02/09**.
>
> **Y había una segunda razón por la que no podía cerrarse:** su criterio de
> aceptación —que promover no cambie el digest— **era imposible de cumplir**.
> `imagetools create` no reetiqueta: envuelve el manifiesto en un índice nuevo,
> y eso cambia el digest siempre que el origen sea de una sola plataforma, que
> es lo que produce `release.yml` con `docker build` a secas. Arreglado el 02/09
> reetiquetando con `crane copy`, que reescribe los mismos bytes.
>
> **Y quedó MEDIDO en el registro**, que es lo que convirtió la deducción en
> hecho: `beta` era `manifest.v2+json` con digest `sha256:6494bbca…` —una imagen
> de una plataforma— y `estable` era `manifest.list.v2+json` con digest
> `sha256:f09c09d9…` envolviendo exactamente esa imagen. La huella de
> `imagetools create`, y la prueba de que `release.yml` no produce índices.
>
> **La lección es la de siempre aquí, y van muchas:** el commit `2d707ec` afirmó
> como hecho —«v0.1.0 promovida al canal `estable`»— algo que nadie midió, y de
> ahí lo copiaron tres documentos. **Un cierre se declara con la salida del run
> delante, no con la tarea escrita.**

> [!success] 2026-09-02 · F3.5 CERRADA — DEMO ya es una instancia
> El proceso del **3001** en el PADRE dejó de ser `next start` sobre el repositorio
> y es **un contenedor desde la imagen del registro**, con `update.sh` y cron — el
> mismo camino que recorrerá un cliente. Ejecutado en el servidor, no simulado:
> registro real, digest real, y una migración real sobre una base con historia.
>
> **Expediente con cada línea del log: `docs/evidencias/f3-5-demo-instancia-20260902.md`.**
> Lo esencial: respaldo previo de **177 135 bytes** (ya no vacío), `74 → 75`
> migraciones decidido por **huella de la base** y no por la prosa del runner —con
> lo que **D1 de F3.4 queda enterrado**, y precisamente con el archivo que lo
> mataba—, salud en verde al 2.º intento, `login` y `metodos` a **200** desde fuera,
> y la 2.ª corrida diciendo `sin cambios`: idempotencia demostrada.
>
> **Aparecieron cuatro defectos más, y ninguno se veía leyendo:** `systemctl disable`
> **borra** la unidad de DEMO en vez de apagarla —es un symlink al repo, así que la
> vuelta atrás escrita en las tarjetas no funcionaba, y **aplica igual a
> `spaces-web`**—, y `instancia.env` **se sourcea** (`update.sh:700`), así que un
> valor con espacios sin comillas hace que bash **ejecute** la segunda palabra.
>
> **Y la cuenta es 75, no 76**: las `@tipo: datos` entran solo con `--con-datos`
> (`scripts/migrar.mjs:7`), que `update.sh` no pasa a propósito.

> [!warning] Lo de abajo sobre «convertir DEMO» y el censo YA ESTÁ HECHO
> El censo se hizo el 31/08 y la conversión el **02/09**. Si un documento te manda
> decidir si DEMO se contenariza, o te propone un ADR para ello, describe una
> decisión **ya tomada y ejecutada**. Se conserva como historia del recorrido.

> [!important] Antes de tomar la siguiente tarea, lee la revisión del 31/08
> `docs/evidencias/revision-fases-31-agosto.md`. **El plan v3 es del 13 de agosto y
> describe una arquitectura que cambió el 27 y el 28**: tres de las seis tareas que
> quedan tienen la ficha desalineada con el repositorio.
>
> Lo más importante que encontró: **el cuello de botella es uno solo, y no es una
> decisión.** DEMO **no es una instancia** —corre `next start` desde el repo
> clonado (`infra/systemd/spaces-demo.service:77`), no desde la imagen—, y por eso
> **F3.5 no se puede ejecutar** (`update.sh` actualiza contenedores) y **F2.4
> tampoco** (`promover.yml:127-129` exige una `DEMO_URL` con `https`, y DEMO no
> tiene nombre desde el ADR 0024). **Las dos se destraban con el mismo trabajo.**
>
> **2026-11-05:** lo del ADR 0024 ya no manda. El [ADR 0050](docs/adr/0050-demo-space-os-io-vuelve-como-la-demo-en-el-droplet-viejo-de-g500.md)
> lo sustituye: `demo.space-os.io` **no se elimina**, vuelve como la DEMO en el
> droplet viejo de g500. Ver el recuadro al final de esta sección.

> **De las 6 que quedan, ninguna es trabajo de codigo en la maquina de desarrollo.**
> Cuatro son de servidor (F3.5, F3.6, F5.6, F5.7), una espera la decision de DEMO
> (F2.4) y **F5.5** es una rama ya preparada (`chore/retirar-scripts-pista-archivada`)
> que solo espera a F3.6.

> [!danger] La Fase 7 ya no existe, y seis tareas más quedaron sin objeto
> El **ADR 0023** (27/08) sacó el droplet viejo del modelo al confirmarse que
> **sus datos eran de prueba**. Con eso `F0.2`, `F1.1`, `F1.5`, `F7.1`, `F7.2` y
> `F7.3` dejaron de tener sentido — no se cancelaron, perdieron su objeto. Y el
> **ADR 0024** dejó sin objeto `F4.3`. **El plan pasa de 46 tareas a 39.**
>
> Si un documento te habla del censo de `spaces_prod`, del destino del tenant
> `rgb` o de migrar PIXELED, describe un problema que **ya no existe**.

**Queda UNA decisión abierta** — la primera se cerró el 31/08:

1. ~~**El nombre del registry.**~~ **CERRADA el 2026-08-31**: `registryspaces`,
   NYC3, plan gratuito. Tarjeta vigente:
   `docs/evidencias/registry-TH-P4b.txt`.
2. **Qué dirección representa a DEMO** para el smoke de promoción. Y ojo, porque
   es fácil darla por resuelta con la anterior: `promover.yml:120-134` exige
   `DEMO_URL` y valida contra ella **antes** de promover. Apuntarla a
   `demo.space-os.io` haría que el smoke **validara la máquina equivocada**, que
   corre código del 11/08. **`F2.4` no se desbloquea con el registry.**

> [!important] 2026-11-05 · `demo.space-os.io` NO se elimina: vuelve como la DEMO (ADR 0050)
> Lo que este archivo decía hasta hoy —que `demo.space-os.io` «es la demo
> original y se elimina» (ADR 0024) y que apuntar `DEMO_URL` ahí «validaría la
> máquina equivocada»— **dejó de ser cierto por decisión del dueño del 05/11**.
> El droplet viejo de g500 (`142.93.113.106`, libre tras la mudanza de la guía 30)
> se convierte en la DEMO, en `beta`, con el nombre `demo.space-os.io` y **con
> los datos de g500 al 04/11 tal cual** (se le quita la identidad de g500, no sus
> datos; riesgo aceptado: datos reales de un cliente en una dirección pública). Guía para una persona:
> `docs/evidencias/31-g500-viejo-como-demo-20261105.md`, **sin correr**.
>
> - **Hoy** la DEMO sigue siendo el contenedor `space-os-demo` del PADRE
>   (`prueba.space-os.io`), y con ella se promueve la v0.12.6.
> - **`DEMO_URL` cambia a `https://demo.space-os.io/spaces-dooh`** —con el
>   *basePath*: `promover.yml` prueba `$DEMO_URL/login/`— solo cuando la DEMO
>   nueva corra la versión que se vaya a promover (guía 31 §6).
> - El certificado de `prueba.space-os.io` **caduca el 29/11 y no se renueva**:
>   si para entonces `DEMO_URL` no ha cambiado, no se puede promover.

> **P4-bis quedó resuelta** el 14/08: la bandera del autoregistro salió del build
> (`F2.6`) y cambió de polaridad — ahora **solo `AUTOREGISTRO=1` enciende**, y
> ausente significa apagado. El artefacto vuelve a ser idéntico para toda la
> flota, que era la contradicción.

---

## 8 · Antes de pedir un merge

La lista está en `AGENTES.md`:

- [ ] Zona liberada en el tablero
- [ ] `cd apps/web && npm run typecheck` limpio
- [ ] `cd apps/web && npm test` en verde
- [ ] `cd apps/web && npm run test:e2e` si tocaste auth, tenant, dinero o migraciones
- [ ] Nota de la bóveda actualizada **en el mismo commit**
- [ ] Entrada en la bitácora, si se nota desde la aplicación
- [ ] Ningún secreto en el diff

---

## Corridas nocturnas — modelo de instancias soberanas

El plan vigente es el v3 (`docs/Plan_Instancias_Soberanas_v3.md`). El reparto de trabajo nocturno
vive en `docs/noche/PLAN-NOCHE.md`; se lanza con `/noche` y se reanuda con `/noche continuar`.

Reglas que aplican a cualquier sesión en este repo, no solo de noche:

- **Nadie edita código en el servidor de una instancia.** Todo nace en el PADRE. El update es pull.
- **No se toca** `apps/web/lib/test/aislamiento.e2e.test.ts` (invariante 7), ni
  `apps/web/lib/test/servidor-e2e.ts`, ni `db/schema.sql` directo (los cambios van por migración).
  Si una tarea obliga a abrirlos, esa tarea rompió el comportamiento de hoy: se para y se dice.
- **Los 14 invariantes** están en la §3 de `docs/noche/PLAN-NOCHE.md`. Se leen antes de tocar
  código de multi-tenancy, altas, migraciones o infraestructura.
- **Prueba primero, en rojo.** Una tarea sin su rojo demostrado no está hecha. Los casos negativos
  son el corazón: el aislamiento se demuestra por lo que impide.
- **Commits en español**, `tipo(ámbito): descripción en minúscula`. Uno por tarea con sentido.
- **Nunca** `ssh`, `curl` a producción, `doctl`, `psql` contra un servidor, `certbot`, `pm2`,
  `git push`, `git tag`, `gh`. Los comandos contra servidores se escriben para que los corra una
  persona. Las tareas de servidor que quedan (**F3.5, F3.6, F5.6, F5.7**) las corre una persona.
  `F4.5` y `F6.3` ya se cerraron, y la **Fase 7 dejó de existir** (ADR 0023).
- **Las decisiones de negocio no las decide Claude.** Quedan dos abiertas: el **nombre del
  registry** y **qué dirección representa a DEMO** para el smoke de promoción (§7). En modo
  desatendido se aparca la tarea y se escribe la entrada en `docs/noche/DECISIONES-<fecha>.md`.
  Aparcar la tarea, nunca la noche. Y nunca elegir "lo razonable" para no perder tiempo.
- **Ningún valor real quemado** en archivos versionados: ni dominios, ni IPs, ni tokens, ni el
  nombre del registry. Van como parámetro (`REGISTRY`, `__DOMINIO__`).
