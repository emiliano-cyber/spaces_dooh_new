-- @tipo: esquema
-- ============================================================================
--  VALLAS-VENTA · VENDER POR VALLA Y SABER QUÉ IMAGEN VA EN CADA UNA (26/11).
--  Zona ROJA R3 (migración) y R4 (dinero). PENDIENTE DE APROBACIÓN DEL DUEÑO.
--  Cualquier base que no sea la local la aplica una persona.
-- ----------------------------------------------------------------------------
--  Lo que decidió el dueño el 26/11:
--
--   1. «Por valla y por sitio se maneja separado»: un renglón de propuesta
--      vende el SITIO ENTERO (con la tarifa del sitio, como hoy) o VALLAS
--      SUELTAS (cada una con su tarifa; el renglón suma las elegidas).
--   2. «Si un sitio de 3 vallas se usa como solo una imagen, se considera un
--      precio único»: un grupo `una_imagen` se vende entero y a SU precio, no
--      a la suma de sus vallas.
--   3. «Si se compra el sitio completo, poner qué imágenes van en cada sitio»:
--      la campaña dice qué creativo va en cada valla.
--
--  CÓMO SE ACOMODA SIN MOVER LO DEMÁS (la decisión de diseño que manda):
--  el renglón de propuesta (`propuesta_items`) y la reserva (`reservas`)
--  SIGUEN SIENDO UNO POR SITIO. Más de cuarenta lugares los leen por
--  `sitio_id` —disponibilidad, reportes, contratos, imprenta, OT, Space Eyes,
--  DOOHmain, el congelado económico, los paquetes— y ninguno se toca. Lo nuevo
--  cuelga DEBAJO de cada uno, en dos tablas hijas:
--
--    propuesta_item_vallas  qué vallas vende ese renglón.
--                           SIN FILAS = el sitio entero (lo de hoy).
--    reserva_vallas         qué vallas ocupa esa reserva, y qué creativo va
--                           en cada una. SIN FILAS = el sitio entero (toda
--                           reserva anterior a hoy).
--
--  El PRECIO del renglón se sigue guardando en `propuesta_items.precio`, así
--  que la cadena (volumen, descuento, código, paquete, comisión, IVA, el
--  congelado) no cambia una línea: lo único nuevo es de dónde sale la tarifa
--  base cuando el renglón trae vallas. Para eso, dos tarifas de lista:
--
--    vallas.tarifa_mensual         la de una valla suelta.
--    vallas_grupos.tarifa_mensual  el precio único de un grupo una_imagen.
--
--  Mensuales, como `sitios.tarifa_mensual`: es la unidad con la que hoy se
--  tarifa un sitio de vallas. NULL = sin tarifa capturada (no se puede vender
--  suelta; el sitio entero sigue funcionando igual).
--
--  LLAVES COMPUESTAS (id, tenant_id). Los chequeos de FK saltan la RLS, así
--  que una FK simple dejaría colgar una fila de un renglón, reserva, valla o
--  creativo de OTRA organización. Es el mismo criterio de
--  `20261119_vallas_esqueleto.sql`. Para poder usarlas, se agrega
--  UNIQUE (id, tenant_id) a `vallas`, `propuesta_items` y `reservas`: `id` ya es la llave primaria, así que no puede fallar por
--  datos y no cambia ninguna consulta.
--
--  BORRADOS (R5):
--  · Borrar un renglón o una reserva borra sus filas hijas (cascade): son
--    parte de él y no tienen sentido solas.
--  · Borrar una VALLA vendida o reservada se IMPIDE (restrict): perderla
--    dejaría una campaña sin saber dónde estaba. Para quitarla del módulo se
--    da de baja (activo = false), como ya se hace.
--  · Borrar un creativo deja la valla sin imagen (set null), no borra la
--    fila de la reserva.
--
--  ═══ LO QUE NO HACE ═══════════════════════════════════════════════════════
--  · No toca `db/schema.sql`, ni `propuesta_items.precio`, ni `reservas.precio`,
--    ni ninguna fila existente: todo renglón y toda reserva de antes se queda
--    sin filas hijas = sitio entero, exactamente como hoy.
--  · No cambia la disponibilidad por sitio. Que un sitio quede «parcialmente
--    vendido» y otra campaña pueda tomar las vallas libres es CÓDIGO (la
--    ocupación lee `reserva_vallas`), no esquema.
--
--  Vuelta atrás: la versión anterior no lee ni las columnas ni las tablas
--  nuevas. Los renglones vendidos por valla se verían como sitio entero
--  (mismo precio guardado, que es lo que se cobró).
--
--  POSTGRESQL 14: nada posterior. Transaccional e idempotente.
-- ============================================================================

begin;

-- ─── Tarifas de lista ───────────────────────────────────────────────────────
alter table vallas        add column if not exists tarifa_mensual numeric(14,2);
alter table vallas_grupos add column if not exists tarifa_mensual numeric(14,2);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'vallas_tarifa_ck'
                  and conrelid = 'vallas'::regclass) then
    alter table vallas add constraint vallas_tarifa_ck
      check (tarifa_mensual is null or tarifa_mensual >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'vallas_grupos_tarifa_ck'
                  and conrelid = 'vallas_grupos'::regclass) then
    alter table vallas_grupos add constraint vallas_grupos_tarifa_ck
      check (tarifa_mensual is null or tarifa_mensual >= 0);
  end if;
end $$;

comment on column vallas.tarifa_mensual is
  'VALLAS-VENTA (26/11). Tarifa de lista mensual de la valla vendida suelta. NULL = no se vende suelta. La de un grupo una_imagen va en vallas_grupos.tarifa_mensual.';
comment on column vallas_grupos.tarifa_mensual is
  'VALLAS-VENTA (26/11). Precio único mensual del grupo cuando es una_imagen: se vende entero a este precio, no a la suma de sus vallas.';

-- ─── Llaves compuestas para las FK ──────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['vallas','propuesta_items','reservas'] loop
    if not exists (select 1 from pg_constraint where conname = t || '_id_tenant_uq'
                    and conrelid = t::regclass) then
      execute format('alter table %I add constraint %I unique (id, tenant_id)', t, t || '_id_tenant_uq');
    end if;
  end loop;
end $$;

-- ─── Qué vallas vende un renglón de propuesta ──────────────────────────────
create table if not exists propuesta_item_vallas (
  tenant_id          uuid not null references tenants(id) on delete cascade,
  propuesta_item_id  uuid not null,
  valla_id           uuid not null,
  creado_en          timestamptz not null default now(),
  primary key (propuesta_item_id, valla_id),
  constraint propuesta_item_vallas_item_fkey
    foreign key (propuesta_item_id, tenant_id) references propuesta_items (id, tenant_id) on delete cascade,
  constraint propuesta_item_vallas_valla_fkey
    foreign key (valla_id, tenant_id) references vallas (id, tenant_id) on delete restrict
);
create index if not exists idx_propuesta_item_vallas_valla on propuesta_item_vallas (tenant_id, valla_id);

comment on table propuesta_item_vallas is
  'VALLAS-VENTA (26/11). Vallas que vende un renglón de propuesta. Sin filas = el sitio entero (lo de antes). El precio sigue en propuesta_items.precio.';

-- ─── Qué vallas ocupa una reserva, y qué creativo va en cada una ───────────
create table if not exists reserva_vallas (
  tenant_id       uuid not null references tenants(id) on delete cascade,
  reserva_id      uuid not null,
  valla_id        uuid not null,
  creatividad_id  uuid,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  primary key (reserva_id, valla_id),
  constraint reserva_vallas_reserva_fkey
    foreign key (reserva_id, tenant_id) references reservas (id, tenant_id) on delete cascade,
  constraint reserva_vallas_valla_fkey
    foreign key (valla_id, tenant_id) references vallas (id, tenant_id) on delete restrict,
  -- FK SIMPLE a propósito. Los creativos se BORRAN de verdad
  -- (`creativos-repo.ts:239`), y al borrarse la valla tiene que quedarse sin
  -- imagen, no impedir el borrado. Con la llave compuesta, `set null`
  -- pondría también tenant_id en null, y el `set null (columna)` que lo
  -- evita es de PostgreSQL 15. La organización la cuida el CÓDIGO: solo
  -- acepta un creativo de la MISMA campaña que la reserva.
  constraint reserva_vallas_creatividad_fkey
    foreign key (creatividad_id) references creatividades (id) on delete set null
);
create index if not exists idx_reserva_vallas_valla on reserva_vallas (tenant_id, valla_id);

drop trigger if exists trg_reserva_vallas_upd on reserva_vallas;
create trigger trg_reserva_vallas_upd before update on reserva_vallas
  for each row execute function set_actualizado_en();

comment on table reserva_vallas is
  'VALLAS-VENTA (26/11). Vallas que ocupa una reserva y el creativo de cada una. Sin filas = la reserva ocupa el sitio entero (toda reserva anterior). En un grupo una_imagen todas sus vallas llevan el mismo creativo.';

-- ─── RLS fail-closed + FORCE ───────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['propuesta_item_vallas','reserva_vallas'] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format('drop policy if exists tenant_isolation on %I', t);
    execute format($p$create policy tenant_isolation on %I for all
      using (tenant_id = nullif(current_setting('app.tenant_id', true),'')::uuid)
      with check (tenant_id = nullif(current_setting('app.tenant_id', true),'')::uuid)$p$, t);
  end loop;
end $$;

do $$
declare r text;
begin
  foreach r in array array['spaces_user','spaces_app'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('grant select, insert, update, delete on propuesta_item_vallas, reserva_vallas to %I', r);
      execute format('revoke truncate on propuesta_item_vallas, reserva_vallas from %I', r);
    end if;
  end loop;
end $$;

commit;

select 'columnas tarifa_mensual (deberia ser 2)' k, count(*)::text v
  from information_schema.columns
 where table_name in ('vallas','vallas_grupos') and column_name = 'tarifa_mensual'
union all
select 'tablas nuevas con RLS forzada (deberia ser 2)', count(*)::text
  from pg_class
 where relname in ('propuesta_item_vallas','reserva_vallas') and relrowsecurity and relforcerowsecurity
union all
select 'llaves (id, tenant_id) (deberia ser 3)', count(*)::text
  from pg_constraint
 where conname in ('vallas_id_tenant_uq','propuesta_items_id_tenant_uq','reservas_id_tenant_uq');
