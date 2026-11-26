-- @tipo: esquema
-- ============================================================================
--  VALLAS-CATORCENA · VENDER VALLAS POR CATORCENA (26/11).
--  Zona ROJA R3 (migración) y R4 (dinero). Aprobada por el dueño para LOCAL;
--  cualquier otra base la aplica una persona.
-- ----------------------------------------------------------------------------
--  Lo que decidió el dueño el 26/11, viendo la pantalla de la competencia
--  («Asignación Vallas», Catorcena 18 = 01/09 al 14/09/2026):
--
--   1. Las vallas también se venden POR CATORCENA, con un precio PROPIO que
--      se captura (no derivado del mes): «tarifa catorcenal propia».
--   2. Las catorcenas van por un CALENDARIO FIJO NUMERADO; eso vive en el
--      código (`lib/vallas/catorcenas.ts`), no en la base.
--
--  Dos tarifas de lista más, al lado de las mensuales de
--  `20261126_vallas_venta_por_valla.sql`:
--
--    vallas.tarifa_catorcenal         la de una valla suelta, por catorcena.
--    vallas_grupos.tarifa_catorcenal  el precio único de un grupo una_imagen,
--                                     por catorcena.
--
--  NULL = sin tarifa capturada: el renglón por catorcena queda «sin tarifa
--  calculada» y solo un gerente le pone precio, como cualquier pantalla sin
--  tarifa. No se deriva del mes a propósito (decisión del dueño).
--
--  Nada más: el precio del renglón se sigue guardando en
--  `propuesta_items.precio` y recorre la misma cadena de siempre.
--
--  Vuelta atrás: `alter table vallas drop column if exists tarifa_catorcenal;
--  alter table vallas_grupos drop column if exists tarifa_catorcenal;` (se
--  pierden las tarifas capturadas; las propuestas ya hechas guardan su precio).
-- ============================================================================

begin;

alter table vallas        add column if not exists tarifa_catorcenal numeric(14,2);
alter table vallas_grupos add column if not exists tarifa_catorcenal numeric(14,2);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'vallas_tarifa_catorcenal_ck'
                  and conrelid = 'vallas'::regclass) then
    alter table vallas add constraint vallas_tarifa_catorcenal_ck
      check (tarifa_catorcenal is null or tarifa_catorcenal >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'vallas_grupos_tarifa_catorcenal_ck'
                  and conrelid = 'vallas_grupos'::regclass) then
    alter table vallas_grupos add constraint vallas_grupos_tarifa_catorcenal_ck
      check (tarifa_catorcenal is null or tarifa_catorcenal >= 0);
  end if;
end $$;

comment on column vallas.tarifa_catorcenal is
  'VALLAS-CATORCENA (26/11). Tarifa de lista por catorcena de la valla vendida suelta. NULL = no tiene precio por catorcena. La de un grupo una_imagen va en vallas_grupos.tarifa_catorcenal.';
comment on column vallas_grupos.tarifa_catorcenal is
  'VALLAS-CATORCENA (26/11). Precio único por catorcena del grupo cuando es una_imagen.';

commit;

select 'columnas tarifa_catorcenal (deberia ser 2)' k, count(*)::text v
  from information_schema.columns
 where table_name in ('vallas','vallas_grupos') and column_name = 'tarifa_catorcenal'
union all
select 'checks de tarifa catorcenal (deberia ser 2)', count(*)::text
  from pg_constraint
 where conname in ('vallas_tarifa_catorcenal_ck', 'vallas_grupos_tarifa_catorcenal_ck');
