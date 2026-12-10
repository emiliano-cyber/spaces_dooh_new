-- Vuelta atrás de 20261210_ejemplos_demo.sql: borra SOLO lo EJD- / «(ejemplo)».
--   sudo -u postgres psql -d spaces -v ON_ERROR_STOP=1 -v org=<slug> -f 20261210_ejemplos_demo_rollback.sql
-- Si durante la demo se crearon cosas colgadas de estos ejemplos (OTs,
-- facturas, propuestas), el borrado de campañas o sitios puede parar por llave
-- foránea: bórralas primero desde la aplicación.
begin;
create temp table _org on commit drop as select id from tenants where slug = :'org';

delete from almacen_movimientos m using almacen_activos a
 where a.id = m.activo_id and a.tenant_id = (select id from _org) and a.etiqueta like 'EJD-%';
delete from almacen_activos where tenant_id = (select id from _org) and etiqueta like 'EJD-%';
delete from ordenes_impresion where tenant_id = (select id from _org) and folio like 'EJD-%';
delete from imprentas where tenant_id = (select id from _org) and nombre like '%(ejemplo)';
delete from reservas r using campanas c
 where c.id = r.campana_id and c.tenant_id = (select id from _org) and c.folio like 'EJD-%';
delete from campanas where tenant_id = (select id from _org) and folio like 'EJD-%';
delete from vallas where tenant_id = (select id from _org) and numero like 'EJD-%';
delete from vallas_grupos where tenant_id = (select id from _org) and numero like 'EJD-%';
delete from sitios where tenant_id = (select id from _org) and clave_interna like 'EJD-%';
delete from clientes where tenant_id = (select id from _org) and nombre like '%(ejemplo)';
commit;
