-- @tipo: esquema
-- ============================================================================
--  BONIFICACIÓN · UNA PROPUESTA QUE BONIFICA A UNA CAMPAÑA PAGADA (dueño, 26/11).
--  Zona ROJA R3 (migración) y R4 (dinero: reportes y comisiones). Aprobada por
--  el dueño para LOCAL; cualquier otra base la aplica una persona.
-- ----------------------------------------------------------------------------
--  Lo que decidió el dueño, viendo la pantalla de la competencia («Negocio:
--  VENTA» y la campaña «LAROUSSE BONIFICACION»):
--
--   1. Una bonificación PUEDE LLEVAR PRECIO (no siempre es $0): se factura lo
--      que tenga, como cualquier campaña.
--   2. Va LIGADA, obligatoriamente, a una campaña pagada: la que compensa o
--      premia. Nadie regala espacio sin motivo.
--   3. Solo el Dueño o un Admin la aprueban (un vendedor puede proponerla).
--   4. En lo comercial cuenta APARTE: no es venta, ni entra en la tasa de
--      cierre ni en comisiones; sí ocupa inventario.
--
--  UNA SOLA COLUMNA, a propósito:
--
--    propuestas.bonifica_campana_id   NULL = venta normal (todo lo de hoy).
--                                     Con valor = bonificación de ESA campaña.
--
--  Una bandera `es_bonificacion` más la liga serían dos datos que pueden
--  contradecirse (una bonificación sin campaña, o una venta con campaña
--  bonificada). Con una columna, «es bonificación» y «a quién bonifica» son el
--  mismo dato y la regla 2 se cumple sola. La campaña que nace de la propuesta
--  lo sabe por `campanas.propuesta_id`.
--
--  FK COMPUESTA (bonifica_campana_id, tenant_id) → campanas(id, tenant_id):
--  los chequeos de FK saltan la RLS, y una simple dejaría bonificar una campaña
--  de OTRA organización. `campanas_id_tenant_uq` ya existe
--  (`20261118_envios_creativo_cliente.sql`).
--
--  BORRADO (R5): borrar la campaña pagada que tiene bonificaciones colgando se
--  IMPIDE (restrict). Perder la liga dejaría espacio regalado sin motivo.
--
--  Vuelta atrás: `alter table propuestas drop column if exists
--  bonifica_campana_id;` (las bonificaciones vuelven a contar como ventas).
-- ============================================================================

begin;

alter table propuestas add column if not exists bonifica_campana_id uuid;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'propuestas_bonifica_campana_fkey'
                  and conrelid = 'propuestas'::regclass) then
    alter table propuestas add constraint propuestas_bonifica_campana_fkey
      foreign key (bonifica_campana_id, tenant_id) references campanas (id, tenant_id) on delete restrict;
  end if;
end $$;

create index if not exists idx_propuestas_bonifica_campana
  on propuestas (tenant_id, bonifica_campana_id) where bonifica_campana_id is not null;

comment on column propuestas.bonifica_campana_id is
  'BONIFICACION (26/11). NULL = venta normal. Con valor: esta propuesta es una bonificación de esa campaña pagada; no cuenta como venta ni comisión, sí ocupa inventario y se factura lo que cobre.';

commit;

select 'columna bonifica_campana_id (deberia ser 1)' k, count(*)::text v
  from information_schema.columns
 where table_name = 'propuestas' and column_name = 'bonifica_campana_id'
union all
select 'fk compuesta (deberia ser 1)', count(*)::text
  from pg_constraint where conname = 'propuestas_bonifica_campana_fkey';
