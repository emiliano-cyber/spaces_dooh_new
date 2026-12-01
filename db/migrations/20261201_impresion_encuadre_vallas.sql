-- @tipo: esquema
-- ============================================================================
--  VALLAS-ENCUADRE · QUÉ PEDAZO DE LA IMAGEN VA EN CADA VALLA (01/12).
--  Zona ROJA R3. APROBADA POR EL DUEÑO EL 01/12 para la base local
--  `spaces_hoy`. Cualquier otra base la aplica una persona.
-- ----------------------------------------------------------------------------
--  El dueño: «se debe de dejar la opción de modificar qué se mostrará de cada
--  pedazo de la imagen cuando está cortada». Eligió: el encuadre de toda la
--  imagen sobre el tramo (mover y acercar) Y un ajuste fino por pieza, y que
--  se haga SOLO en Imprenta. Por eso vive en la orden de impresión.
--
--  Una columna:
--   · `ordenes_impresion.encuadre_vallas` jsonb: por pieza de impresión
--     (`D-1…D-3`, `G-1`) su encuadre { zoom, cx, cy, piezas: { valla: {zoom,
--     dx, dy} } }. La forma la sanea `lib/vallas/encuadre.ts` antes de
--     guardar; aquí solo se exige un objeto y un tamaño razonable.
--     '{}' = sin encuadre = el corte de siempre (a sangre, centrado).
--
--  ═══ LO QUE NO HACE ═══════════════════════════════════════════════════════
--  · No toca `db/schema.sql`, ni dinero, ni la RLS (la columna hereda la de
--    su tabla, fail-closed + FORCE).
--  · No rellena nada: el default '{}' deja todas las órdenes como estaban.
--
--  Vuelta atrás: la versión anterior no lee la columna; la ignora y corta a
--  sangre, centrado.
--
--  POSTGRESQL 14: nada posterior. Transaccional e idempotente.
-- ============================================================================

begin;

alter table ordenes_impresion add column if not exists encuadre_vallas jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'ordenes_impresion_encuadre_ck') then
    alter table ordenes_impresion add constraint ordenes_impresion_encuadre_ck
      check (jsonb_typeof(encuadre_vallas) = 'object' and pg_column_size(encuadre_vallas) <= 65536);
  end if;
end $$;

comment on column ordenes_impresion.encuadre_vallas is
  'VALLAS-ENCUADRE (01/12). Por pieza de impresión: encuadre de la imagen sobre el tramo y ajuste fino por valla. {} = a sangre, centrado.';

commit;
