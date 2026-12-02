-- @tipo: esquema
-- ============================================================================
--  SITIO-EXCEPCIONES · LO QUE UN SITIO TIENE PERMITIDO POR EXCEPCIÓN (26/11).
--  Zona ROJA R3 (+ R4: deja vender lo que hoy se bloquea). Aprobada por el
--  dueño SOLO para la base local; cualquier otra la aplica una persona.
-- ----------------------------------------------------------------------------
--  Lo pidió el dueño al ver la pantalla de la competencia («permitir misma
--  categoría», «permitir contrato vencido», con quién lo autorizó). Decidió:
--
--   · CONTRATO_INCOMPLETO — el sitio se puede vender aunque su contrato de
--     arrendamiento esté INCOMPLETO. Hoy eso es un 409
--     (`exigirContratoCompleto`, ADR 0003). Un contrato VENCIDO ya se vendía
--     antes y sigue igual.
--   · MISMA_CATEGORIA — en el sitio conviven marcas de la misma categoría: el
--     aviso de competencia (que nunca bloquea) deja de salir ahí.
--   · Solo el Dueño o un Administrador las ponen o las quitan, y queda quién,
--     cuándo y por qué.
--
--  Una fila por sitio y tipo. Quitar la excepción BORRA la fila: la historia
--  queda en la bitácora `acciones`, como el resto de cambios de inventario.
--  `usuario_id` va SIN llave a `usuarios` a propósito, con el nombre congelado
--  al lado (igual que `propuestas.vendedor_nombre`): si el usuario se borra,
--  la excepción no se cae y sigue diciendo quién la autorizó.
--
--  ═══ LO QUE NO HACE ═══════════════════════════════════════════════════════
--  · No toca `db/schema.sql` ni ninguna fila existente: sin filas = las
--    reglas de antes, idénticas.
--
--  Vuelta atrás: la versión anterior no lee la tabla; vuelve a bloquear el
--  contrato incompleto y a avisar en todo sitio.
--
--  POSTGRESQL 14: nada posterior. Transaccional e idempotente.
-- ============================================================================

begin;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'sitios_id_tenant_uq'
                  and conrelid = 'sitios'::regclass) then
    alter table sitios add constraint sitios_id_tenant_uq unique (id, tenant_id);
  end if;
end $$;

create table if not exists sitio_excepciones (
  tenant_id       uuid not null references tenants(id) on delete cascade,
  sitio_id        uuid not null,
  tipo            text not null,
  motivo          text not null,
  usuario_id      uuid,
  usuario_nombre  text not null,
  creado_en       timestamptz not null default now(),
  primary key (sitio_id, tipo),
  constraint sitio_excepciones_tipo_ck check (tipo in ('CONTRATO_INCOMPLETO', 'MISMA_CATEGORIA')),
  constraint sitio_excepciones_motivo_ck check (length(btrim(motivo)) between 3 and 500),
  constraint sitio_excepciones_sitio_fkey
    foreign key (sitio_id, tenant_id) references sitios (id, tenant_id) on delete cascade
);
create index if not exists idx_sitio_excepciones_tenant on sitio_excepciones (tenant_id);

comment on table sitio_excepciones is
  'SITIO-EXCEPCIONES (26/11). Lo que un sitio tiene permitido por excepción: CONTRATO_INCOMPLETO (se vende aunque el contrato esté incompleto) y MISMA_CATEGORIA (no avisa competencia). Las pone el Dueño o un Admin; sin filas = reglas de siempre.';

alter table sitio_excepciones enable row level security;
alter table sitio_excepciones force row level security;
drop policy if exists tenant_isolation on sitio_excepciones;
create policy tenant_isolation on sitio_excepciones for all
  using (tenant_id = nullif(current_setting('app.tenant_id', true),'')::uuid)
  with check (tenant_id = nullif(current_setting('app.tenant_id', true),'')::uuid);

do $$
declare r text;
begin
  foreach r in array array['spaces_user','spaces_app'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('grant select, insert, update, delete on sitio_excepciones to %I', r);
      execute format('revoke truncate on sitio_excepciones from %I', r);
    end if;
  end loop;
end $$;

commit;

select 'tabla sitio_excepciones con RLS forzada (deberia ser 1)' k, count(*)::text v
  from pg_class
 where relname = 'sitio_excepciones' and relrowsecurity and relforcerowsecurity;
