-- ============================================================================
--  20261210_ejemplos_demo.sql — EJEMPLOS para enseñar en la DEMO:
--  Inventario de pantallas, Vallas, Imprenta y Almacén.
-- ----------------------------------------------------------------------------
--  Pedido del dueño el 10/12, con demostraciones en media hora. Mismo patrón que
--  20261123_vallas_demo.sql: SQL suelto que corre psql en el droplet (los
--  scripts de semilla no viajan en la imagen).
--
--  Todo lleva el prefijo EJD- (claves, folios, números, etiquetas) o el sufijo
--  «(ejemplo)» en los nombres, para reconocerlo y quitarlo con el rollback.
--
--    · Inventario  5 pantallas digitales EJD-PAN-01..05 (disponible, ocupada,
--                  reservada, en mantenimiento, bloqueada) y 2 espectaculares
--    · Vallas      1 sitio EJD-VAL-01 con 4 vallas: grupo de 3 «una sola
--                  imagen» (EJD-G01) + 1 suelta
--    · Comercial   3 clientes y 4 campañas (activa, confirmada, cotización,
--                  completada) con sus reservas
--    · Imprenta    2 imprentas y 5 órdenes, una en cada fase (arte recibido →
--                  listo para montaje), una con fecha especial y una de vallas
--    · Almacén     8 activos (pantallas, players, módulos, vehículo,
--                  herramienta) en los cuatro estados, con sus movimientos
--
--  Uso (en el droplet, como postgres; la organización se fija a mano):
--    sudo -u postgres psql -d spaces -v ON_ERROR_STOP=1 -v org=<slug> -f 20261210_ejemplos_demo.sql
--  Idempotente. Vuelta atrás: 20261210_ejemplos_demo_rollback.sql.
-- ============================================================================

begin;

create temp table _org on commit drop as
  select id from tenants where slug = :'org';

do $$
begin
  if (select count(*) from _org) <> 1 then
    raise exception 'No hay una organizacion con ese slug. Mira los slugs con: select slug, nombre from tenants;';
  end if;
  if to_regclass('public.vallas') is null or to_regclass('public.imprentas') is null then
    raise exception 'Faltan las tablas de vallas o imprentas: actualiza la DEMO antes.';
  end if;
end $$;

-- ── Fechas: todo relativo a hoy, para que la demo cuadre cualquier día ──────
create temp table _f on commit drop as
  select current_date as hoy;

-- ── Clientes ───────────────────────────────────────────────────────────────
insert into clientes (tenant_id, nombre, razon_social, rfc, tipo, contacto)
select o.id, c.nombre, c.razon, c.rfc, 'DIRECTO', c.contacto::jsonb
  from _org o,
  (values
    ('Café Altura (ejemplo)', 'Café Altura SA de CV', 'CAL010101AA1',
     '{"nombre":"Laura Méndez","correo":"laura@ejemplo.test","telefono":"55 1111 2222"}'),
    ('Bebidas del Norte (ejemplo)', 'Bebidas del Norte SA de CV', 'BNO020202BB2',
     '{"nombre":"Jorge Ruiz","correo":"jorge@ejemplo.test","telefono":"81 3333 4444"}'),
    ('Telefonía Plus (ejemplo)', 'Telefonía Plus SA de CV', 'TPL030303CC3',
     '{"nombre":"Ana Torres","correo":"ana@ejemplo.test","telefono":"33 5555 6666"}')
  ) as c(nombre, razon, rfc, contacto)
 where not exists (select 1 from clientes x where x.tenant_id = o.id and x.nombre = c.nombre);

-- ── Inventario: pantallas digitales ────────────────────────────────────────
insert into sitios (tenant_id, clave_interna, nombre, tipo_medio, ancho, alto, caras, iluminado,
                    direccion, alcaldia, ciudad, estado, pais, lat, lng,
                    resolucion_px, tipo_contenido, spots_por_hora, duracion_spot_seg,
                    total_spots, spots_disponibles, max_clientes, horario,
                    tarifa_mensual, tarifa_publicada, estatus_comercial, estatus_operativo,
                    orientacion, vista, notas, propio)
select o.id, s.clave, s.nombre, 'PANTALLA_DIGITAL', s.ancho, s.alto, 1, true,
       s.dir, s.alc, 'Ciudad de México', 'CDMX', 'MX', s.lat, s.lng,
       s.res, 'VIDEO', s.sph, 10, s.sph * 18, s.disp, 6, '06:00-24:00',
       s.tarifa, s.tarifa * 1.15, s.ec::est_comercial, s.eo::est_operativo,
       s.ori, s.vista, s.notas, true
  from _org o,
  (values
    ('EJD-PAN-01', 'Pantalla LED Reforma · Ángel (ejemplo)', 8.0, 4.5,
     'Paseo de la Reforma 350, Juárez', 'Cuauhtémoc', 19.4270, -99.1676,
     '1920x1080', 6, 4, 85000, 'DISPONIBLE', 'ACTIVO', 'Norte', 'Frontal', 'Alto aforo vehicular, cerca del Ángel.'),
    ('EJD-PAN-02', 'Pantalla LED Periférico · Perisur (ejemplo)', 10.0, 5.0,
     'Anillo Periférico Sur 4690, Jardines del Pedregal', 'Coyoacán', 19.3040, -99.1900,
     '2560x1280', 6, 0, 120000, 'OCUPADO', 'ACTIVO', 'Sur', 'Frontal', 'Llena: los 6 anunciantes con campaña.'),
    ('EJD-PAN-03', 'Pantalla LED Insurgentes · WTC (ejemplo)', 7.0, 4.0,
     'Av. Insurgentes Sur 1235, Nápoles', 'Benito Juárez', 19.3937, -99.1745,
     '1920x1080', 6, 2, 95000, 'RESERVADO', 'ACTIVO', 'Poniente', 'Lateral', 'Reservada para la campaña de enero.'),
    ('EJD-PAN-04', 'Pantalla LED Polanco · Masaryk (ejemplo)', 6.0, 3.5,
     'Av. Presidente Masaryk 120, Polanco', 'Miguel Hidalgo', 19.4310, -99.1950,
     '1600x900', 6, 6, 110000, 'EN_MANTENIMIENTO', 'EN_MANTENIMIENTO', 'Oriente', 'Frontal', 'Cambio de módulos LED dañados.'),
    ('EJD-PAN-05', 'Pantalla LED Santa Fe (ejemplo)', 9.0, 5.0,
     'Av. Vasco de Quiroga 3800, Santa Fe', 'Cuajimalpa', 19.3590, -99.2610,
     '1920x1080', 6, 6, 90000, 'BLOQUEADO', 'APAGADO', 'Norte', 'Frontal', 'Bloqueada: permiso municipal en revisión.')
  ) as s(clave, nombre, ancho, alto, dir, alc, lat, lng, res, sph, disp, tarifa, ec, eo, ori, vista, notas)
on conflict (clave_interna) do nothing;

-- ── Inventario: espectaculares fijos ───────────────────────────────────────
insert into sitios (tenant_id, clave_interna, nombre, tipo_medio, ancho, alto, caras, iluminado,
                    direccion, alcaldia, ciudad, estado, pais, lat, lng,
                    tarifa_mensual, tarifa_publicada, tarifa_impresion, estatus_comercial,
                    orientacion, vista, notas, propio)
select o.id, s.clave, s.nombre, 'ESPECTACULAR', 12.9, 7.2, s.caras, true,
       s.dir, s.alc, 'Ciudad de México', 'CDMX', 'MX', s.lat, s.lng,
       s.tarifa, s.tarifa * 1.15, 18000, s.ec::est_comercial, 'Norte', 'Frontal', s.notas, true
  from _org o,
  (values
    ('EJD-FIJ-01', 'Espectacular Viaducto · Tlalpan (ejemplo)', 2,
     'Viaducto Miguel Alemán y Calzada de Tlalpan', 'Benito Juárez', 19.4000, -99.1410,
     65000, 'OCUPADO', 'Dos caras, iluminado.'),
    ('EJD-FIJ-02', 'Espectacular Circuito Interior (ejemplo)', 1,
     'Circuito Interior Melchor Ocampo 200', 'Miguel Hidalgo', 19.4380, -99.1720,
     55000, 'DISPONIBLE', 'Una cara, iluminado.')
  ) as s(clave, nombre, caras, dir, alc, lat, lng, tarifa, ec, notas)
on conflict (clave_interna) do nothing;

-- ── Vallas ─────────────────────────────────────────────────────────────────
insert into sitios (tenant_id, clave_interna, nombre, tipo_medio, ancho, alto, caras, iluminado,
                    direccion, alcaldia, ciudad, estado, pais, lat, lng,
                    tarifa_mensual, tarifa_publicada, tarifa_impresion, estatus_comercial, notas, propio)
select o.id, 'EJD-VAL-01', 'Vallas Calzada de Tlalpan (ejemplo)', 'VALLA', 12.0, 3.0, 1, false,
       'Calzada de Tlalpan 1500, Portales', 'Benito Juárez', 'Ciudad de México', 'CDMX', 'MX',
       19.3680, -99.1420, 48000, 55000, 9000, 'OCUPADO',
       'Barda con 4 vallas: 3 se venden juntas con una sola imagen.', true
  from _org o
on conflict (clave_interna) do nothing;

insert into vallas_grupos (tenant_id, numero, nombre, modo, ancho_m, alto_m, notas)
select o.id, 'EJD-G01', 'Tlalpan · tres vallas, una imagen (ejemplo)', 'una_imagen', 12.0, 3.0,
       'Se vende entero: un solo arte de 12 x 3 m partido en tres.'
  from _org o
on conflict do nothing;

insert into vallas (tenant_id, sitio_id, numero, cara, ancho_m, alto_m, grupo_id, posicion, notas)
select o.id, si.id, v.numero, 1, v.ancho, 3.0, g.id, v.posicion, v.notas
  from _org o
  cross join (values
    ('EJD-V01', 4.0, 'EJD-G01', 1, 'Tramo izquierdo.'),
    ('EJD-V02', 4.0, 'EJD-G01', 2, 'Tramo central.'),
    ('EJD-V03', 4.0, 'EJD-G01', 3, 'Tramo derecho.'),
    ('EJD-V04', 6.0, null,      null, 'Valla suelta, se vende sola.')
  ) as v(numero, ancho, grupo, posicion, notas)
  join sitios si on si.clave_interna = 'EJD-VAL-01' and si.tenant_id = o.id
  left join vallas_grupos g on g.tenant_id = o.id and upper(btrim(g.numero)) = v.grupo
 where not exists (select 1 from vallas x where x.tenant_id = o.id and x.numero = v.numero);

-- ── Campañas ───────────────────────────────────────────────────────────────
insert into campanas (tenant_id, folio, nombre, cliente_id, marca, tipo_campana,
                      fecha_inicio, fecha_fin, presupuesto_bruto, presupuesto_neto,
                      estado_comercial, oc_recibida, notas)
select o.id, c.folio, c.nombre, cl.id, c.marca, c.tipo::tipo_campana,
       f.hoy + c.ini, f.hoy + c.fin, c.monto, c.monto, c.estado::est_comercial_campana,
       c.oc, c.notas
  from _org o cross join _f f cross join
  (values
    ('EJD-C01', 'Temporada navideña Café Altura (ejemplo)', 'Café Altura (ejemplo)', 'Café Altura',
     'HIBRIDA', -10, 20, 298000, 'ACTIVA', true, 'Vallas de Tlalpan + espectacular + pantalla Perisur.'),
    ('EJD-C02', 'Lanzamiento Bebidas del Norte (ejemplo)', 'Bebidas del Norte (ejemplo)', 'Norte Cola',
     'DOOH', 25, 55, 95000, 'CONFIRMADA', true, 'Pantalla Insurgentes en enero.'),
    ('EJD-C03', 'Plan 5G Telefonía Plus (ejemplo)', 'Telefonía Plus (ejemplo)', 'Plus 5G',
     'OOH', 40, 70, 55000, 'COTIZACION', false, 'Espectacular Circuito Interior, en cotización.'),
    ('EJD-C04', 'Buen Fin Telefonía Plus (ejemplo)', 'Telefonía Plus (ejemplo)', 'Plus',
     'DOOH', -45, -15, 85000, 'COMPLETADA', true, 'Terminada: ya tiene comprobantes.')
  ) as c(folio, nombre, cliente, marca, tipo, ini, fin, monto, estado, oc, notas)
  join clientes cl on cl.tenant_id = o.id and cl.nombre = c.cliente
on conflict (folio) do nothing;

-- ── Reservas (qué sitio ocupa cada campaña) ────────────────────────────────
insert into reservas (tenant_id, campana_id, sitio_id, fecha_inicio, fecha_fin, precio,
                      estatus, tarifa_unitaria, cantidad, spots_por_dia, tipo_venta)
select o.id, ca.id, si.id, ca.fecha_inicio, ca.fecha_fin, r.precio,
       r.estatus::est_reserva, r.precio, 1, r.spots, r.tv::tipo_venta
  from _org o
  cross join (values
    ('EJD-C01', 'EJD-VAL-01', 48000,  'CONFIRMADA', null, 'FIXED_PKG'),
    ('EJD-C01', 'EJD-FIJ-01', 130000, 'CONFIRMADA', null, 'FIXED_PKG'),
    ('EJD-C01', 'EJD-PAN-02', 120000, 'CONFIRMADA', 108,  'SOV'),
    ('EJD-C02', 'EJD-PAN-03', 95000,  'CONFIRMADA', 108,  'SOV'),
    ('EJD-C03', 'EJD-FIJ-02', 55000,  'TENTATIVA',  null, 'FIXED_PKG'),
    ('EJD-C04', 'EJD-PAN-01', 85000,  'CONFIRMADA', 108,  'SOV')
  ) as r(folio, clave, precio, estatus, spots, tv)
  join campanas ca on ca.folio = r.folio and ca.tenant_id = o.id
  join sitios si on si.clave_interna = r.clave and si.tenant_id = o.id
 where not exists (select 1 from reservas x
                    where x.tenant_id = o.id and x.campana_id = ca.id and x.sitio_id = si.id);

-- Las vallas que ocupa la reserva de Tlalpan (las 3 del grupo). Solo si la
-- base ya tiene la venta por valla (20261126).
do $$
begin
  if to_regclass('public.reserva_vallas') is not null then
    execute $q$
      insert into reserva_vallas (tenant_id, reserva_id, valla_id, imagen_tramo)
      select o.id, r.id, v.id, v.posicion
        from _org o
        join campanas ca on ca.folio = 'EJD-C01' and ca.tenant_id = o.id
        join sitios si on si.clave_interna = 'EJD-VAL-01' and si.tenant_id = o.id
        join reservas r on r.campana_id = ca.id and r.sitio_id = si.id
        join vallas v on v.sitio_id = si.id and v.numero in ('EJD-V01','EJD-V02','EJD-V03')
      on conflict do nothing $q$;
  end if;
end $$;

-- ── Imprenta ───────────────────────────────────────────────────────────────
insert into imprentas (tenant_id, nombre, requisitos)
select o.id, i.nombre, '{}'::jsonb
  from _org o,
  (values ('Gran Formato del Valle (ejemplo)'), ('Lonas Express (ejemplo)')) as i(nombre)
 where not exists (select 1 from imprentas x where x.tenant_id = o.id and x.nombre = i.nombre);

insert into ordenes_impresion (tenant_id, folio, campana_id, sitio_id, material, ancho, alto,
                               estatus, proveedor, imprenta_id, prueba_color_aprobada, fecha_especial)
select o.id, oi.folio, ca.id, si.id, oi.material, oi.ancho, oi.alto,
       oi.estatus::est_orden_impresion, im.nombre, im.id, oi.aprobada,
       case when oi.especial then (select hoy from _f) + 3 end
  from _org o
  cross join (values
    ('EJD-OI-01', 'EJD-C03', 'EJD-FIJ-02', 'Lona front 13 oz',      12.9, 7.2, 'ARTE_RECIBIDO', 'Lonas Express (ejemplo)',          false, false),
    ('EJD-OI-02', 'EJD-C01', 'EJD-VAL-01', 'Vinil microperforado',  12.0, 3.0, 'VALIDADO',      'Gran Formato del Valle (ejemplo)', true,  true),
    ('EJD-OI-03', 'EJD-C01', 'EJD-FIJ-01', 'Lona front 13 oz',      12.9, 7.2, 'EN_PRODUCCION', 'Gran Formato del Valle (ejemplo)', true,  false),
    ('EJD-OI-04', 'EJD-C02', 'EJD-FIJ-02', 'Lona mesh',             12.9, 7.2, 'IMPRESO',       'Lonas Express (ejemplo)',          true,  false),
    ('EJD-OI-05', 'EJD-C04', 'EJD-FIJ-01', 'Lona front 13 oz',      12.9, 7.2, 'LISTO_MONTAJE', 'Gran Formato del Valle (ejemplo)', true,  false)
  ) as oi(folio, campana, clave, material, ancho, alto, estatus, imprenta, aprobada, especial)
  join campanas ca on ca.folio = oi.campana and ca.tenant_id = o.id
  join sitios si on si.clave_interna = oi.clave and si.tenant_id = o.id
  join imprentas im on im.nombre = oi.imprenta and im.tenant_id = o.id
on conflict (folio) do nothing;

-- ── Almacén ────────────────────────────────────────────────────────────────
insert into almacen_activos (tenant_id, etiqueta, descripcion, tipo_activo, estado, sitio_id,
                             marca, modelo, numero_serie, placas, ubicacion, notas)
select o.id, a.etq, a.descr, a.tipo, a.estado::est_activo, si.id,
       a.marca, a.modelo, a.serie, a.placas, a.ubic, a.notas
  from _org o
  cross join (values
    ('EJD-A01', 'Pantalla LED P6 exterior 8x4.5 m (ejemplo)', 'PANTALLA', 'INSTALADO',  'EJD-PAN-01', 'Absen',    'AX6 Pro',   'ABX-2024-0101', null,      null,                 'Instalada en Reforma.'),
    ('EJD-A02', 'Pantalla LED P8 exterior 10x5 m (ejemplo)',  'PANTALLA', 'INSTALADO',  'EJD-PAN-02', 'Unilumin', 'UpadIV',    'UNL-2023-0442', null,      null,                 'Instalada en Perisur.'),
    ('EJD-A03', 'Pantalla LED P6 de repuesto (ejemplo)',      'PANTALLA', 'EN_ALMACEN', null,         'Absen',    'AX6 Pro',   'ABX-2024-0177', null,      'Bodega Iztapalapa',  'Lista para instalar.'),
    ('EJD-A04', 'Player de contenido BrightSign (ejemplo)',   'PLAYER',   'EN_TRASLADO', null,        'BrightSign','XT1144',   'BS-77810',      null,      'En camino a Polanco', 'Reemplazo del player de Masaryk.'),
    ('EJD-A05', 'Caja de 20 módulos LED P6 (ejemplo)',        'REFACCION','EN_ALMACEN', null,         'Absen',    'Módulo P6', 'LOTE-0912',     null,      'Bodega Iztapalapa',  'Refacciones para mantenimiento.'),
    ('EJD-A06', 'Camioneta de instalación (ejemplo)',         'VEHICULO', 'EN_ALMACEN', null,         'Nissan',   'NP300',     '3N6AD33A0LK000001', 'ABC-123-D', 'Bodega Iztapalapa', 'Con escalera y arnés.'),
    ('EJD-A07', 'Andamio tubular 10 m (ejemplo)',             'HERRAMIENTA','EN_ALMACEN', null,       'Cuprum',   'AT-10',     null,            null,      'Bodega Iztapalapa',  null),
    ('EJD-A08', 'Pantalla LED P10 dañada (ejemplo)',          'PANTALLA', 'BAJA',       null,         'Genérica', 'P10',       'GEN-2019-0003', null,      null,                 'Dada de baja por granizo.')
  ) as a(etq, descr, tipo, estado, clave, marca, modelo, serie, placas, ubic, notas)
  left join sitios si on si.clave_interna = a.clave and si.tenant_id = o.id
 where not exists (select 1 from almacen_activos x where x.tenant_id = o.id and x.etiqueta = a.etq);

insert into almacen_movimientos (tenant_id, activo_id, tipo, motivo, sitio_id, fecha)
select o.id, ac.id, m.tipo::tipo_mov_almacen, m.motivo, si.id, now() + m.dias * interval '1 day'
  from _org o
  cross join (values
    ('EJD-A01', 'ENTRADA',  'Compra a proveedor',              null,         -120),
    ('EJD-A01', 'SALIDA',   'Instalación en Reforma',          'EJD-PAN-01', -100),
    ('EJD-A02', 'ENTRADA',  'Compra a proveedor',              null,         -300),
    ('EJD-A02', 'SALIDA',   'Instalación en Perisur',          'EJD-PAN-02', -280),
    ('EJD-A03', 'ENTRADA',  'Compra de repuesto',              null,         -20),
    ('EJD-A04', 'ENTRADA',  'Compra a proveedor',              null,         -15),
    ('EJD-A04', 'TRASLADO', 'Envío a Polanco por mantenimiento','EJD-PAN-04', -1),
    ('EJD-A05', 'ENTRADA',  'Lote de refacciones',             null,         -30),
    ('EJD-A06', 'ENTRADA',  'Alta de vehículo',                null,         -400),
    ('EJD-A07', 'ENTRADA',  'Compra de herramienta',           null,         -200),
    ('EJD-A08', 'ENTRADA',  'Compra a proveedor',              null,         -900),
    ('EJD-A08', 'BAJA',     'Dañada por granizo',              null,         -60)
  ) as m(etq, tipo, motivo, clave, dias)
  join almacen_activos ac on ac.etiqueta = m.etq and ac.tenant_id = o.id
  left join sitios si on si.clave_interna = m.clave and si.tenant_id = o.id
 where not exists (select 1 from almacen_movimientos x
                    where x.tenant_id = o.id and x.activo_id = ac.id
                      and x.tipo = m.tipo::tipo_mov_almacen and x.motivo = m.motivo);

-- ── Lo que quedó ───────────────────────────────────────────────────────────
select 'sitios' as que, count(*) from sitios where tenant_id = (select id from _org) and clave_interna like 'EJD-%'
union all select 'vallas', count(*) from vallas where tenant_id = (select id from _org) and numero like 'EJD-%'
union all select 'campanas', count(*) from campanas where tenant_id = (select id from _org) and folio like 'EJD-%'
union all select 'reservas', count(*) from reservas r join campanas c on c.id = r.campana_id where c.tenant_id = (select id from _org) and c.folio like 'EJD-%'
union all select 'ordenes_impresion', count(*) from ordenes_impresion where tenant_id = (select id from _org) and folio like 'EJD-%'
union all select 'almacen_activos', count(*) from almacen_activos where tenant_id = (select id from _org) and etiqueta like 'EJD-%'
union all select 'almacen_movimientos', count(*) from almacen_movimientos m join almacen_activos a on a.id = m.activo_id where a.tenant_id = (select id from _org) and a.etiqueta like 'EJD-%';

commit;
