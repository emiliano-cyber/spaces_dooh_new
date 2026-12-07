-- @tipo: esquema
-- ============================================================================
--  CAMBIO DE CREATIVO PROGRAMADO (07/12). Zona ROJA R3, APROBADA POR EL DUEÑO
--  el 07/12. Las bases de los servidores las migra el despliegue normal.
-- ----------------------------------------------------------------------------
--  El dueño: «actualizar campaña con horario, para que se pueda añadir el
--  creativo mañana o en un tiempo de horas». Es «Actualizar campaña» (18/11) a
--  una hora futura. Al programar, los creativos nuevos ya se subieron y están
--  PENDIENTES; aquí se guarda qué se quita, qué se aprueba, cuándo y quién lo
--  decidió. A la hora lo corre el barrido del proceso (instrumentation.ts).
--
--  Decisiones del dueño (07/12):
--   · Programan solo Dueño y Administrador.
--   · Si va MÁS de una hora tarde (servidor apagado a esa hora): DESCARTADO,
--     no se hace, y se avisa.
--   · Si DOOHmain no contesta: 3 intentos y FALLIDO; se avisa a quien lo
--     programó y al Dueño.
--
--  ═══ QUÉ CREA ═════════════════════════════════════════════════════════════
--  · `cambios_creativo_programados`, con RLS fail-closed + FORCE como el resto.
--
--  ═══ LO QUE NO HACE ═══════════════════════════════════════════════════════
--  · No toca `db/schema.sql`, ni dinero, ni otras tablas, ni rellena nada.
--  · `eliminar`/`aprobar` son arreglos de ids SIN llave foránea, a propósito:
--    un creativo borrado a mano mientras esperaba no debe borrar el cambio
--    (se ignora al ejecutar, `planAlEjecutar`), y una FK sobre arreglos no
--    existe en PostgreSQL.
--
--  Vuelta atrás: la versión anterior ignora la tabla.
--
--  POSTGRESQL 14: nada posterior. Transaccional e idempotente.
-- ============================================================================

begin;

do $$
begin
  -- La llave compuesta que usa la FK de abajo (la crea la 20261201 si no estaba).
  if not exists (select 1 from pg_constraint where conname = 'campanas_id_tenant_uq' and conrelid = 'campanas'::regclass) then
    alter table campanas add constraint campanas_id_tenant_uq unique (id, tenant_id);
  end if;
end $$;

create table if not exists cambios_creativo_programados (
  id                 uuid primary key default gen_random_uuid(),
  tenant_id          uuid not null references tenants(id) on delete cascade,
  campana_id         uuid not null,
  ejecutar_en        timestamptz not null,
  eliminar           uuid[] not null default '{}',
  aprobar            uuid[] not null default '{}',
  estado             text not null default 'PENDIENTE',
  intentos           smallint not null default 0,
  creado_por         uuid not null,
  creado_por_nombre  text not null,
  creado_en          timestamptz not null default now(),
  terminado_en       timestamptz,
  -- Qué pasó, en texto para la ficha: «Hecho», el paso que falló y su error,
  -- «Descartado: el servidor no estaba a la hora»…
  resultado          text,
  constraint cambios_prog_campana_fk foreign key (campana_id, tenant_id)
    references campanas (id, tenant_id) on delete cascade,
  constraint cambios_prog_estado_ck
    check (estado in ('PENDIENTE', 'HECHO', 'FALLIDO', 'CANCELADO', 'DESCARTADO')),
  constraint cambios_prog_intentos_ck check (intentos between 0 and 10),
  constraint cambios_prog_algo_ck check (cardinality(eliminar) + cardinality(aprobar) > 0),
  constraint cambios_prog_resultado_ck check (resultado is null or length(resultado) <= 1000)
);
-- Lo que mira el barrido cada minuto: los pendientes de una empresa por hora.
create index if not exists idx_cambios_prog_pendientes
  on cambios_creativo_programados (tenant_id, ejecutar_en) where estado = 'PENDIENTE';
create index if not exists idx_cambios_prog_campana
  on cambios_creativo_programados (tenant_id, campana_id, ejecutar_en);

-- ── RLS y permisos, igual que el resto ─────────────────────────────────────
do $$
declare r text;
begin
  alter table cambios_creativo_programados enable row level security;
  alter table cambios_creativo_programados force row level security;
  drop policy if exists tenant_isolation on cambios_creativo_programados;
  create policy tenant_isolation on cambios_creativo_programados for all
    using (tenant_id = nullif(current_setting('app.tenant_id', true),'')::uuid)
    with check (tenant_id = nullif(current_setting('app.tenant_id', true),'')::uuid);
  foreach r in array array['spaces_user','spaces_app'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('grant select, insert, update, delete on cambios_creativo_programados to %I', r);
    end if;
  end loop;
end $$;

comment on table cambios_creativo_programados is
  'Cambio de creativo programado (07/12): qué se quita y qué se aprueba en una campaña a una hora. Lo ejecuta el barrido del proceso.';

commit;
