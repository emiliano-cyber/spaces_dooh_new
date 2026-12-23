#!/usr/bin/env node
// ============================================================================
//  generar-ejemplos-vallas-demo.cjs — EJEMPLOS de VALLAS DIGITALES y de una
//  IMAGEN PARTIDA en varias vallas, con su arte de verdad, para la DEMO.
// ----------------------------------------------------------------------------
//  Pedido del dueño el 18/12/2026, al instalar la v0.12.22 en la DEMO: «sube
//  vallas digitales y ejemplos de vallas partidas». Mismo patrón que
//  `generar-ejemplos-demo.cjs` (10/12): SQL suelto que corre psql en el
//  droplet, con las imágenes como data URL JPEG (la DEMO no tiene DO_SPACES_*).
//
//  Prefijo EJV- en claves, números y folios; los nombres llevan «(ejemplo
//  vallas)», que NO acaba en «(ejemplo)», para que la vuelta atrás del 10/12
//  (que borra '%(ejemplo)') no se lleve nada de aquí, ni al revés.
//
//    · EJV-DIG-01  Pantalla digital con 4 vallas, cada una con su pantalla de
//                  DOOHmain. Dos campañas la comparten: EJV-C01 en D1-D2 y
//                  EJV-C02 en D2-D4, así que la D2 dice «2 de 12 spots».
//                  Precio proporcional: 2 de 4 = la mitad, 3 de 4 = 3/4.
//    · EJV-PAR-01  Barda de 5: P1-P2-P3 seguidas con 25 cm entre ellas, P4 es
//                  un silencio y P5 va aparte. EJV-C03 junta P1-P3 en UNA
//                  imagen (mismo `imagen_tramo`) y pone otra en P5.
//    · EJV-PAR-02  Grupo «una sola imagen» de 3 vallas (5 + 4 + 5 m, 40 cm
//                  entre ellas, la del medio en esquina). EJV-C04 lo renta.
//    · Imprenta    EJV-OI-01 (barda, arte recibido) y EJV-OI-02 (grupo,
//                  validado): las dos enseñan el diagrama de corte con la
//                  imagen recortada y «Ajustar la imagen».
//
//  Uso, desde la raíz del repo:
//    node scripts/generar-ejemplos-vallas-demo.cjs <carpeta-de-salida>
//  Deja `ejemplos_vallas_demo.sql` y una vista previa PNG de cada arte. Se
//  corre en el droplet (como postgres: la organización se fija a mano):
//    sudo -u postgres psql -d spaces -v ON_ERROR_STOP=1 -v org=<slug> -f ejemplos_vallas_demo.sql
//  Requiere la v0.12.22 (columna `vallas.doohmain_pantalla`). Idempotente.
//  Vuelta atrás: docs/datos/20261218_vallas_digitales_y_partidas_demo_rollback.sql
// ============================================================================
const fs = require('fs')
const path = require('path')
const { createCanvas } = require('@napi-rs/canvas')

const SALIDA = process.argv[2]
if (!SALIDA) {
  console.error('Uso: node scripts/generar-ejemplos-vallas-demo.cjs <carpeta-de-salida>')
  process.exit(2)
}
fs.mkdirSync(path.join(SALIDA, 'vista-previa'), { recursive: true })
const esc = (s) => String(s).replace(/'/g, "''")
const FUENTE = '"Segoe UI", Arial, sans-serif'

// ─── El arte ───────────────────────────────────────────────────────────────
// Bandas diagonales y el texto grande A TODO LO ANCHO: en una imagen partida
// se tiene que ver que cruza las vallas y dónde cae cada corte.
function dibujarArte({ marca, lema, c1, c2, tx }, w, h, etiqueta) {
  const cv = createCanvas(w, h)
  const ctx = cv.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, c1)
  g.addColorStop(1, c2)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  for (let x = -h; x < w; x += h / 2) {
    ctx.beginPath()
    ctx.moveTo(x, h); ctx.lineTo(x + h / 4, h); ctx.lineTo(x + h / 4 + h, 0); ctx.lineTo(x + h, 0)
    ctx.closePath(); ctx.fill()
  }
  ctx.fillStyle = tx
  ctx.textBaseline = 'middle'
  const ancho = w / h > 2.5
  ctx.font = `bold ${Math.round(h * (ancho ? 0.34 : 0.2))}px ${FUENTE}`
  ctx.textAlign = 'center'
  ctx.fillText(marca, w / 2, h * (ancho ? 0.4 : 0.42), w * 0.92)
  ctx.font = `${Math.round(h * (ancho ? 0.11 : 0.07))}px ${FUENTE}`
  ctx.fillText(lema, w / 2, h * (ancho ? 0.76 : 0.66), w * 0.9)
  if (etiqueta) {
    ctx.font = `bold ${Math.round(h * 0.06)}px ${FUENTE}`
    ctx.textAlign = 'right'
    ctx.fillText(etiqueta, w - h * 0.06, h * 0.9)
  }
  return cv
}
const jpeg = (cv) => 'data:image/jpeg;base64,' + cv.toBuffer('image/jpeg', 76).toString('base64')

// ─── Lo que se siembra ─────────────────────────────────────────────────────
const CLIENTES = [
  { cliente: 'Cervecería Volcán (ejemplo vallas)', marca: 'Volcán', lema: 'Nace del fuego. Se toma bien frío.', c1: '#7a1f0f', c2: '#e8590c', tx: '#fff4e0' },
  { cliente: 'Aerolínea Quetzal (ejemplo vallas)', marca: 'Quetzal Air', lema: 'Cancún desde $999. Vuela hoy.', c1: '#006d77', c2: '#83c5be', tx: '#ffffff' },
  { cliente: 'Autos Kinetik (ejemplo vallas)', marca: 'KINETIK EV', lema: '500 km con una carga. Prueba uno.', c1: '#111111', c2: '#3a3a3a', tx: '#00e5ff' },
  { cliente: 'Supermercados La Canasta (ejemplo vallas)', marca: 'La Canasta', lema: 'Martes de frescos: 3x2 en frutas', c1: '#2b9348', c2: '#80b918', tx: '#ffffff' },
]
const cli = (i) => CLIENTES[i]

// Artes: [clave, cliente, ancho px, alto px, etiqueta]. La proporción es la
// de la pieza donde va (la valla digital, el tramo con sus huecos, el grupo).
//   · D (pantalla 3.2 x 1.8 m) → 16:9
//   · P1-P3: 3 x 4 m + 2 huecos de 25 cm = 12.5 x 3 m
//   · P5: 4 x 3 m
//   · G: 5 + 4 + 5 m + 2 huecos de 40 cm = 14.8 x 3 m
const ARTES = [
  ['C01', 0, 1920, 1080, 'Pantalla 1 y 2'],
  ['C02', 1, 1920, 1080, 'Pantallas 2 a 4'],
  ['C03-tramo', 2, 2500, 600, 'Una imagen en P1 · P2 · P3'],
  ['C03-sola', 2, 1600, 1200, 'Solo P5'],
  ['C04', 3, 2960, 600, 'Grupo de una sola imagen'],
]
const arte = {}
for (const [clave, i, w, h, etq] of ARTES) {
  const cv = dibujarArte(cli(i), w, h, etq)
  fs.writeFileSync(path.join(SALIDA, 'vista-previa', `EJV-${clave}.jpg`), cv.toBuffer('image/jpeg', 80))
  arte[clave] = { url: jpeg(cv), res: `${w}x${h}` }
}

// ─── SQL ───────────────────────────────────────────────────────────────────
const L = []
L.push(`-- ============================================================================
--  ejemplos_vallas_demo.sql — GENERADO por scripts/generar-ejemplos-vallas-demo.cjs
--  Vallas digitales (una pantalla con 4 vallas que comparten dos campañas) e
--  imágenes partidas en varias vallas (un tramo juntado y un grupo de una sola
--  imagen), con su arte, sus reservas y dos órdenes de imprenta. Prefijo EJV-.
--    sudo -u postgres psql -d spaces -v ON_ERROR_STOP=1 -v org=<slug> -f ejemplos_vallas_demo.sql
--  Vuelta atrás: 20261218_vallas_digitales_y_partidas_demo_rollback.sql
-- ============================================================================
begin;
create temp table _org on commit drop as select id from tenants where slug = :'org';
do $$ begin
  if (select count(*) from _org) <> 1 then
    raise exception 'No hay una organizacion con ese slug. Mira los slugs con: select slug, nombre from tenants;';
  end if;
  if to_regclass('public.reserva_vallas') is null or to_regclass('public.imprentas') is null then
    raise exception 'Faltan las tablas de vallas o imprentas: actualiza la DEMO antes.';
  end if;
  if not exists (select 1 from information_schema.columns where table_name = 'vallas' and column_name = 'doohmain_pantalla')
     or not exists (select 1 from information_schema.columns where table_name = 'reserva_vallas' and column_name = 'imagen_tramo') then
    raise exception 'Faltan columnas de la v0.12.22 (vallas.doohmain_pantalla o reserva_vallas.imagen_tramo): actualiza la DEMO a v0.12.22 antes.';
  end if;
end $$;
-- Fechas relativas a hoy, para que la demo cuadre cualquier día.
create temp table _f on commit drop as select current_date as hoy;
`)

L.push(`-- ── Clientes e imprenta ───────────────────────────────────────────────────
insert into clientes (tenant_id, nombre, razon_social, tipo)
select o.id, c.nombre, c.razon, 'DIRECTO' from _org o, (values
${CLIENTES.map((c) => `  ('${esc(c.cliente)}', '${esc(c.cliente.replace(' (ejemplo vallas)', ' SA de CV'))}')`).join(',\n')}
) as c(nombre, razon)
 where not exists (select 1 from clientes x where x.tenant_id = o.id and x.nombre = c.nombre);
insert into imprentas (tenant_id, nombre, requisitos)
select o.id, 'Gran Formato Vallas (ejemplo vallas)', '{}'::jsonb from _org o
 where not exists (select 1 from imprentas x where x.tenant_id = o.id and x.nombre = 'Gran Formato Vallas (ejemplo vallas)');
`)

L.push(`-- ── Sitios ────────────────────────────────────────────────────────────────
-- La pantalla: total_spots = 12, así que cada valla admite 12 campañas a la vez.
insert into sitios (tenant_id, clave_interna, nombre, tipo_medio, ancho, alto, caras, iluminado,
                    direccion, alcaldia, ciudad, estado, pais, lat, lng,
                    resolucion_px, tipo_contenido, spots_por_hora, duracion_spot_seg,
                    total_spots, spots_disponibles, max_clientes, horario,
                    tarifa_mensual, tarifa_publicada, estatus_comercial, orientacion, vista, notas, propio)
select o.id, 'EJV-DIG-01', 'Torre de pantallas Mitikah · 4 vallas digitales (ejemplo vallas)', 'PANTALLA_DIGITAL',
       12.8, 1.8, 1, true, 'Av. Río Churubusco 601, Xoco', 'Benito Juárez', 'Ciudad de México', 'CDMX', 'MX',
       19.3600, -99.1690, '1920x1080', 'VIDEO', 12, 10, 12, 10, 12, '06:00-24:00',
       96000, 110400, 'OCUPADO', 'Norte', 'Frontal',
       'Cuatro pantallas en una sola estructura. Cada una es su propia pantalla de DOOHmain y se vende por spots.', true
  from _org o
on conflict (clave_interna) do nothing;

insert into sitios (tenant_id, clave_interna, nombre, tipo_medio, ancho, alto, caras, iluminado,
                    direccion, alcaldia, ciudad, estado, pais, lat, lng,
                    tarifa_mensual, tarifa_publicada, tarifa_impresion, estatus_comercial, notas, propio)
select o.id, s.clave, s.nombre, 'VALLA', s.ancho, 3, 1, false, s.dir, s.alc, 'Ciudad de México', 'CDMX', 'MX',
       s.lat, s.lng, s.tarifa, round(s.tarifa * 1.15), 9000, 'OCUPADO', s.notas, true
  from _org o, (values
    ('EJV-PAR-01', 'Barda Viaducto · 5 vallas (ejemplo vallas)', 19.0, 'Viaducto Miguel Alemán 300, Narvarte', 'Benito Juárez',
     19.4020, -99.1560, 60000, 'Tres vallas seguidas que se pueden juntar en una imagen, un silencio y una valla aparte.'),
    ('EJV-PAR-02', 'Muro Insurgentes · una imagen en 3 vallas (ejemplo vallas)', 14.8, 'Av. Insurgentes Sur 800, Del Valle', 'Benito Juárez',
     19.3870, -99.1740, 52000, 'Grupo de una sola imagen: un arte de 14.8 x 3 m partido en tres, con la del medio en esquina.')
  ) as s(clave, nombre, ancho, dir, alc, lat, lng, tarifa, notas)
on conflict (clave_interna) do nothing;
`)

L.push(`-- ── Grupo y vallas ────────────────────────────────────────────────────────
insert into vallas_grupos (tenant_id, numero, nombre, modo, ancho_m, alto_m, tarifa_mensual, notas)
select o.id, 'EJV-G01', 'Insurgentes · tres vallas, una imagen (ejemplo vallas)', 'una_imagen', 14.8, 3, 52000,
       'Se vende entero: un solo arte de 14.8 x 3 m, huecos incluidos.'
  from _org o
on conflict do nothing;

insert into vallas (tenant_id, sitio_id, numero, cara, ancho_m, alto_m, grupo_id, posicion, notas,
                    dobla, silencio, tarifa_mensual, hueco_cm, doohmain_pantalla)
select o.id, si.id, v.numero, 1, v.ancho, v.alto, g.id, v.posicion, v.notas,
       v.dobla, v.silencio, v.tarifa, v.hueco, v.pantalla
  from _org o
  cross join (values
    -- Pantalla digital: sin tarifa propia (se cobra por spots, proporcional).
    ('EJV-D1', 'EJV-DIG-01', 3.2, 1.8, null::text, null::int, 'Pantalla 1, la de la izquierda.', null::text, false, null::numeric, null::numeric, 'EJEMPLO Mitikah 1'),
    ('EJV-D2', 'EJV-DIG-01', 3.2, 1.8, null, null, 'Pantalla 2: la comparten dos campañas.', null, false, null, null, 'EJEMPLO Mitikah 2'),
    ('EJV-D3', 'EJV-DIG-01', 3.2, 1.8, null, null, 'Pantalla 3.', null, false, null, null, 'EJEMPLO Mitikah 3'),
    ('EJV-D4', 'EJV-DIG-01', 3.2, 1.8, null, null, 'Pantalla 4, la de la derecha.', null, false, null, null, 'EJEMPLO Mitikah 4'),
    -- Barda: P1-P3 seguidas (25 cm de marco entre ellas), P4 silencio, P5 aparte.
    ('EJV-P1', 'EJV-PAR-01', 4, 3, null, null, 'Tramo izquierdo.', null, false, 15000, 25, null),
    ('EJV-P2', 'EJV-PAR-01', 4, 3, null, null, 'Tramo central.', null, false, 15000, 25, null),
    ('EJV-P3', 'EJV-PAR-01', 4, 3, null, null, 'Tramo derecho.', null, false, 15000, 0, null),
    ('EJV-P4', 'EJV-PAR-01', 2, 3, null, null, 'Silencio: hueco de la barda, no se vende.', null, true, null, 0, null),
    ('EJV-P5', 'EJV-PAR-01', 4, 3, null, null, 'Valla aparte, después del silencio.', null, false, 15000, null, null),
    -- Grupo de una sola imagen: 5 + 4 + 5 m, 40 cm entre ellas.
    ('EJV-G1', 'EJV-PAR-02', 5, 3, 'EJV-G01', 1, 'Cuadro izquierdo.', null, false, null, 40, null),
    ('EJV-G2', 'EJV-PAR-02', 4, 3, 'EJV-G01', 2, 'Cuadro central: aquí el muro dobla.', 'derecha', false, null, 40, null),
    ('EJV-G3', 'EJV-PAR-02', 5, 3, 'EJV-G01', 3, 'Cuadro derecho, en la otra cara del muro.', null, false, null, null, null)
  ) as v(numero, sitio, ancho, alto, grupo, posicion, notas, dobla, silencio, tarifa, hueco, pantalla)
  join sitios si on si.clave_interna = v.sitio and si.tenant_id = o.id
  left join vallas_grupos g on g.tenant_id = o.id and upper(btrim(g.numero)) = v.grupo
 where not exists (select 1 from vallas x where x.tenant_id = o.id and upper(btrim(x.numero)) = v.numero);
`)

// Campañas: [folio, cliente, nombre, tipo, ini, fin, monto, estado]
const CAMPANAS = [
  ['EJV-C01', 0, 'Volcán · pantallas 1 y 2 de Mitikah (ejemplo vallas)', 'DOOH', -5, 25, 48000, 'ACTIVA'],
  ['EJV-C02', 1, 'Quetzal Air · pantallas 2 a 4 de Mitikah (ejemplo vallas)', 'DOOH', -2, 28, 72000, 'ACTIVA'],
  ['EJV-C03', 2, 'Kinetik EV · imagen partida en la barda Viaducto (ejemplo vallas)', 'OOH', 3, 33, 60000, 'CONFIRMADA'],
  ['EJV-C04', 3, 'La Canasta · muro de una sola imagen (ejemplo vallas)', 'OOH', 6, 36, 52000, 'CONFIRMADA'],
]
L.push(`-- ── Campañas ──────────────────────────────────────────────────────────────
insert into campanas (tenant_id, folio, nombre, cliente_id, marca, tipo_campana, fecha_inicio, fecha_fin,
                      presupuesto_bruto, presupuesto_neto, estado_comercial, oc_recibida, notas)
select o.id, c.folio, c.nombre, cl.id, c.marca, c.tipo::tipo_campana, f.hoy + c.ini, f.hoy + c.fin,
       c.monto, c.monto, c.estado::est_comercial_campana, true, 'Campaña de ejemplo de vallas.'
  from _org o cross join _f f cross join (values
${CAMPANAS.map(([fo, i, n, t, a, b, m, e]) => `    ('${fo}', '${esc(cli(i).cliente)}', '${esc(cli(i).marca)}', '${esc(n)}', '${t}', ${a}, ${b}, ${m}, '${e}')`).join(',\n')}
  ) as c(folio, cliente, marca, nombre, tipo, ini, fin, monto, estado)
  join clientes cl on cl.tenant_id = o.id and cl.nombre = c.cliente
on conflict (folio) do nothing;
`)

// Creatividades: [clave del arte, folio, nombre]
const CREAS = [
  ['C01', 'EJV-C01', 'Volcán · pantallas Mitikah'],
  ['C02', 'EJV-C02', 'Quetzal Air · pantallas Mitikah'],
  ['C03-tramo', 'EJV-C03', 'Kinetik · tramo P1-P3 (12.5 x 3 m)'],
  ['C03-sola', 'EJV-C03', 'Kinetik · valla P5 (4 x 3 m)'],
  ['C04', 'EJV-C04', 'La Canasta · muro 14.8 x 3 m'],
]
L.push(`-- ── Creatividades (el arte, validado) ─────────────────────────────────────`)
for (const [clave, folio, nombre] of CREAS) {
  L.push(`insert into creatividades (tenant_id, campana_id, nombre, archivo_url, formato, resolucion, estatus_validacion, subido_por_nombre)
select o.id, ca.id, '${esc(nombre)} (ejemplo vallas)', '${arte[clave].url}', 'image/jpeg', '${arte[clave].res}', 'VALIDADA', 'Ejemplo'
  from _org o join campanas ca on ca.folio = '${folio}' and ca.tenant_id = o.id
 where not exists (select 1 from creatividades x where x.campana_id = ca.id and x.nombre = '${esc(nombre)} (ejemplo vallas)');`)
}

L.push(`
-- ── Reservas (una por sitio; las vallas cuelgan debajo) ───────────────────
-- Digitales: por spots (SOV, 108 al día) y precio proporcional: 96 000 x 2/4
-- y x 3/4. Impresas: la suma de las tarifas de las vallas, o el precio único
-- del grupo.
insert into reservas (tenant_id, campana_id, sitio_id, fecha_inicio, fecha_fin, precio, estatus,
                      tarifa_unitaria, cantidad, spots_por_dia, tipo_venta, creativos)
select o.id, ca.id, si.id, ca.fecha_inicio, ca.fecha_fin, r.precio, 'CONFIRMADA', r.precio, 1, r.spots,
       r.tv::tipo_venta,
       case when r.spots is null then '[]'::jsonb
            else coalesce((select jsonb_agg(jsonb_build_object('creatividadId', cr.id::text, 'veces', r.spots))
                             from creatividades cr where cr.campana_id = ca.id), '[]'::jsonb) end
  from _org o cross join (values
    ('EJV-C01', 'EJV-DIG-01', 48000, 108,       'SOV'),
    ('EJV-C02', 'EJV-DIG-01', 72000, 108,       'SOV'),
    ('EJV-C03', 'EJV-PAR-01', 60000, null::int, 'FIXED_PKG'),
    ('EJV-C04', 'EJV-PAR-02', 52000, null,      'FIXED_PKG')
  ) as r(folio, clave, precio, spots, tv)
  join campanas ca on ca.folio = r.folio and ca.tenant_id = o.id
  join sitios si on si.clave_interna = r.clave and si.tenant_id = o.id
 where not exists (select 1 from reservas x where x.campana_id = ca.id and x.sitio_id = si.id);

-- Qué vallas ocupa cada reserva, con su imagen. \`imagen_tramo\`: el mismo
-- número en P1, P2 y P3 = UNA imagen que cruza las tres.
insert into reserva_vallas (tenant_id, reserva_id, valla_id, imagen_tramo, creatividad_id)
select o.id, r.id, v.id, x.tramo, cr.id
  from _org o cross join (values
    ('EJV-C01', 'EJV-D1', null::int, 'Volcán · pantallas Mitikah'),
    ('EJV-C01', 'EJV-D2', null,      'Volcán · pantallas Mitikah'),
    ('EJV-C02', 'EJV-D2', null,      'Quetzal Air · pantallas Mitikah'),
    ('EJV-C02', 'EJV-D3', null,      'Quetzal Air · pantallas Mitikah'),
    ('EJV-C02', 'EJV-D4', null,      'Quetzal Air · pantallas Mitikah'),
    ('EJV-C03', 'EJV-P1', 1,         'Kinetik · tramo P1-P3 (12.5 x 3 m)'),
    ('EJV-C03', 'EJV-P2', 1,         'Kinetik · tramo P1-P3 (12.5 x 3 m)'),
    ('EJV-C03', 'EJV-P3', 1,         'Kinetik · tramo P1-P3 (12.5 x 3 m)'),
    ('EJV-C03', 'EJV-P5', null,      'Kinetik · valla P5 (4 x 3 m)'),
    ('EJV-C04', 'EJV-G1', null,      'La Canasta · muro 14.8 x 3 m'),
    ('EJV-C04', 'EJV-G2', null,      'La Canasta · muro 14.8 x 3 m'),
    ('EJV-C04', 'EJV-G3', null,      'La Canasta · muro 14.8 x 3 m')
  ) as x(folio, valla, tramo, crea)
  join campanas ca on ca.folio = x.folio and ca.tenant_id = o.id
  join vallas v on v.tenant_id = o.id and upper(btrim(v.numero)) = x.valla
  join reservas r on r.campana_id = ca.id and r.sitio_id = v.sitio_id
  left join creatividades cr on cr.campana_id = ca.id and cr.nombre = x.crea || ' (ejemplo vallas)'
on conflict do nothing;

-- ── Imprenta: las dos imágenes partidas ───────────────────────────────────
insert into ordenes_impresion (tenant_id, folio, campana_id, sitio_id, material, ancho, alto, estatus,
                               proveedor, imprenta_id, prueba_color_aprobada)
select o.id, x.folio, ca.id, si.id, 'Vinil microperforado', x.ancho, 3, x.estatus::est_orden_impresion,
       im.nombre, im.id, x.aprobada
  from _org o cross join (values
    ('EJV-OI-01', 'EJV-C03', 'EJV-PAR-01', 19.0, 'ARTE_RECIBIDO', false),
    ('EJV-OI-02', 'EJV-C04', 'EJV-PAR-02', 14.8, 'VALIDADO',      true)
  ) as x(folio, campana, clave, ancho, estatus, aprobada)
  join campanas ca on ca.folio = x.campana and ca.tenant_id = o.id
  join sitios si on si.clave_interna = x.clave and si.tenant_id = o.id
  join imprentas im on im.tenant_id = o.id and im.nombre = 'Gran Formato Vallas (ejemplo vallas)'
on conflict (folio) do nothing;

-- ── Lo que quedó ──────────────────────────────────────────────────────────
select 'sitios' as que, count(*) from sitios where tenant_id = (select id from _org) and clave_interna like 'EJV-%'
union all select 'vallas', count(*) from vallas where tenant_id = (select id from _org) and numero like 'EJV-%'
union all select 'vallas con pantalla DOOHmain', count(*) from vallas where tenant_id = (select id from _org) and numero like 'EJV-%' and doohmain_pantalla is not null
union all select 'campanas', count(*) from campanas where tenant_id = (select id from _org) and folio like 'EJV-%'
union all select 'creatividades', count(*) from creatividades cr join campanas c on c.id = cr.campana_id where c.tenant_id = (select id from _org) and c.folio like 'EJV-%'
union all select 'reservas', count(*) from reservas r join campanas c on c.id = r.campana_id where c.tenant_id = (select id from _org) and c.folio like 'EJV-%'
union all select 'vallas reservadas', count(*) from reserva_vallas rv join reservas r on r.id = rv.reserva_id join campanas c on c.id = r.campana_id where c.tenant_id = (select id from _org) and c.folio like 'EJV-%'
union all select 'ordenes_impresion', count(*) from ordenes_impresion where tenant_id = (select id from _org) and folio like 'EJV-%';
commit;
`)
const archivo = path.join(SALIDA, 'ejemplos_vallas_demo.sql')
fs.writeFileSync(archivo, L.join('\n'))
console.log(`${archivo}: ${(fs.statSync(archivo).size / 1048576).toFixed(2)} MB, ${ARTES.length} artes`)
