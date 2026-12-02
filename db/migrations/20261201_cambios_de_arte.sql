-- @tipo: esquema
-- ============================================================================
--  CAMBIO-ARTE · CAMBIAR EL CREATIVO EN CAMPAÑAS LARGAS (01/12). Zona ROJA R3.
--  APROBADA POR EL DUEÑO EL 01/12 para la base local `spaces_hoy`. Cualquier
--  otra base la aplica una persona.
-- ----------------------------------------------------------------------------
--  El dueño: «hay que ver el tema para actualizar los creativos para cambiarlos
--  en campañas que duren bastante tiempo». Decidió (preguntado con opciones):
--   1. SOLO RECORDATORIO: el reemplazo sigue siendo a mano; la app avisa en la
--      fecha. Para digitales e impresos.
--   2. HISTORIAL CON FECHAS: al reemplazar, la versión anterior se guarda con
--      las fechas en que estuvo al aire.
--   3. EN LA COTIZACIÓN se aclara: cambios de arte incluidos y el costo de uno
--      adicional, como campos de la propuesta.
--
--  ═══ QUÉ CREA ═════════════════════════════════════════════════════════════
--  · `propuestas.cambios_arte_incluidos` smallint (0–99, null = no se dijo) y
--    `propuestas.cambio_arte_adicional` text (≤ 200): TEXTO, no un importe.
--    Es lo que se le promete al cliente; no genera cargos ni toca facturación
--    (por eso no es R4).
--  · `campana_cambios_arte`: las fechas en que hay que cambiar el arte de una
--    campaña, con una nota y cuándo/quién lo marcó hecho.
--  · `creatividad_versiones`: el contenido ANTERIOR de un creativo cada vez
--    que se reemplaza, con `al_aire_desde`/`al_aire_hasta`.
--
--  ═══ LO QUE NO HACE ═══════════════════════════════════════════════════════
--  · No toca `db/schema.sql`, ni dinero, ni rellena nada: las propuestas
--    anteriores quedan con null (= no se dijo) y no hay historial hacia atrás.
--  · RLS fail-closed + FORCE en las dos tablas nuevas, como el resto.
--
--  Vuelta atrás: la versión anterior ignora las columnas y las tablas.
--
--  POSTGRESQL 14: nada posterior. Transaccional e idempotente.
-- ============================================================================

begin;

-- ── 3. En la cotización ────────────────────────────────────────────────────
alter table propuestas add column if not exists cambios_arte_incluidos smallint;
alter table propuestas add column if not exists cambio_arte_adicional  text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'propuestas_cambios_arte_ck') then
    alter table propuestas add constraint propuestas_cambios_arte_ck
      check (cambios_arte_incluidos is null or cambios_arte_incluidos between 0 and 99);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'propuestas_cambio_arte_adicional_ck') then
    alter table propuestas add constraint propuestas_cambio_arte_adicional_ck
      check (cambio_arte_adicional is null or length(cambio_arte_adicional) between 1 and 200);
  end if;
  -- Las llaves compuestas que usan las FK de abajo (si no existían ya).
  if not exists (select 1 from pg_constraint where conname = 'campanas_id_tenant_uq' and conrelid = 'campanas'::regclass) then
    alter table campanas add constraint campanas_id_tenant_uq unique (id, tenant_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'creatividades_id_tenant_uq' and conrelid = 'creatividades'::regclass) then
    alter table creatividades add constraint creatividades_id_tenant_uq unique (id, tenant_id);
  end if;
end $$;

comment on column propuestas.cambios_arte_incluidos is
  'CAMBIO-ARTE (01/12). Cuántos cambios de arte incluye la cotización. null = no se dijo.';
comment on column propuestas.cambio_arte_adicional is
  'CAMBIO-ARTE (01/12). Qué cuesta un cambio de arte adicional, en TEXTO (p. ej. «$4,500 + IVA por cambio»). No genera cargos.';

-- ── 1. Recordatorios de cambio de arte ─────────────────────────────────────
create table if not exists campana_cambios_arte (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references tenants(id) on delete cascade,
  campana_id   uuid not null,
  fecha        date not null,
  nota         text,
  creado_por   text,
  creado_en    timestamptz not null default now(),
  hecho_en     timestamptz,
  hecho_por    text,
  constraint cambios_arte_campana_fk foreign key (campana_id, tenant_id)
    references campanas (id, tenant_id) on delete cascade,
  constraint cambios_arte_nota_ck check (nota is null or length(nota) between 1 and 300)
);
create index if not exists idx_cambios_arte_tenant_fecha
  on campana_cambios_arte (tenant_id, fecha) where hecho_en is null;
create index if not exists idx_cambios_arte_campana
  on campana_cambios_arte (tenant_id, campana_id, fecha);

-- ── 2. Historial de versiones del creativo ─────────────────────────────────
create table if not exists creatividad_versiones (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       uuid not null references tenants(id) on delete cascade,
  creatividad_id  uuid not null,
  campana_id      uuid not null,
  nombre          text not null,
  archivo_url     text,
  codigo          text,
  formato         text,
  resolucion      text,
  al_aire_desde   timestamptz not null,
  al_aire_hasta   timestamptz not null default now(),
  reemplazado_por text,
  constraint versiones_crea_fk foreign key (creatividad_id, tenant_id)
    references creatividades (id, tenant_id) on delete cascade,
  constraint versiones_campana_fk foreign key (campana_id, tenant_id)
    references campanas (id, tenant_id) on delete cascade,
  constraint versiones_fechas_ck check (al_aire_hasta >= al_aire_desde)
);
create index if not exists idx_versiones_creatividad
  on creatividad_versiones (tenant_id, creatividad_id, al_aire_hasta);
create index if not exists idx_versiones_campana
  on creatividad_versiones (tenant_id, campana_id, al_aire_hasta);

-- ── RLS y permisos, igual que el resto ─────────────────────────────────────
do $$
declare t text; r text;
begin
  foreach t in array array['campana_cambios_arte', 'creatividad_versiones'] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format('drop policy if exists tenant_isolation on %I', t);
    execute format($p$create policy tenant_isolation on %I for all
      using (tenant_id = nullif(current_setting('app.tenant_id', true),'')::uuid)
      with check (tenant_id = nullif(current_setting('app.tenant_id', true),'')::uuid)$p$, t);
    foreach r in array array['spaces_user','spaces_app'] loop
      if exists (select 1 from pg_roles where rolname = r) then
        execute format('grant select, insert, update, delete on %I to %I', t, r);
      end if;
    end loop;
  end loop;
end $$;

comment on table campana_cambios_arte is
  'CAMBIO-ARTE (01/12). Fechas en que hay que cambiar el arte de una campaña larga. Solo recordatorio: el cambio se hace a mano.';
comment on table creatividad_versiones is
  'CAMBIO-ARTE (01/12). Contenido anterior de un creativo al reemplazarlo, con las fechas en que estuvo al aire.';

commit;
