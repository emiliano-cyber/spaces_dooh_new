-- ============================================================================
--  20261218_vallas_digitales_y_partidas_demo_rollback.sql — quita los ejemplos
--  de vallas digitales e imágenes partidas que deja
--  `scripts/generar-ejemplos-vallas-demo.cjs` (prefijo EJV-, nombres con
--  «(ejemplo vallas)»). No toca los ejemplos EJD- del 10/12 ni los DEMO- del
--  23/11.
--    sudo -u postgres psql -d spaces -v ON_ERROR_STOP=1 -v org=<slug> -f 20261218_vallas_digitales_y_partidas_demo_rollback.sql
-- ============================================================================
begin;
create temp table _org on commit drop as select id from tenants where slug = :'org';
do $$ begin
  if (select count(*) from _org) <> 1 then
    raise exception 'No hay una organizacion con ese slug. Mira los slugs con: select slug, nombre from tenants;';
  end if;
end $$;

delete from ordenes_impresion where tenant_id = (select id from _org) and folio like 'EJV-%';
delete from reserva_vallas rv using reservas r, campanas c
 where r.id = rv.reserva_id and c.id = r.campana_id
   and c.tenant_id = (select id from _org) and c.folio like 'EJV-%';
delete from reservas r using campanas c
 where c.id = r.campana_id and c.tenant_id = (select id from _org) and c.folio like 'EJV-%';
delete from creatividades cr using campanas c
 where c.id = cr.campana_id and c.tenant_id = (select id from _org) and c.folio like 'EJV-%';
delete from campanas where tenant_id = (select id from _org) and folio like 'EJV-%';
delete from vallas where tenant_id = (select id from _org) and numero like 'EJV-%';
delete from vallas_grupos where tenant_id = (select id from _org) and numero like 'EJV-%';
delete from sitios where tenant_id = (select id from _org) and clave_interna like 'EJV-%';
delete from imprentas where tenant_id = (select id from _org) and nombre like '%(ejemplo vallas)';
delete from clientes where tenant_id = (select id from _org) and nombre like '%(ejemplo vallas)';
commit;
