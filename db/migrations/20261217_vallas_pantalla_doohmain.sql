-- @tipo: esquema
-- ============================================================================
--  VALLAS-DIGITALES · CADA VALLA DIGITAL ES SU PROPIA PANTALLA DE DOOHMAIN (17/12).
--  Zona ROJA R3. APROBADA POR EL DUEÑO EL 17/12 SOLO para la base local
--  `spaces_hoy`. Cualquier otra base la aplica una persona.
-- ----------------------------------------------------------------------------
--  El dueño eligió que, en una pantalla digital con vallas, cada valla sea su
--  propia pantalla de DOOHmain, con su loop y su imagen. Hasta hoy DOOHmain
--  recibía UNA pantalla por sitio (`sitios.doohmain_pantalla`) y la imagen que
--  se ponía en cada valla nunca le llegaba.
--
--  Una columna:
--   · `vallas.doohmain_pantalla` text: el nombre de la pantalla TAL COMO LO
--     CONOCE DOOHmain (la misma regla que `sitios.doohmain_pantalla`, del
--     13/10: sin espacios alrededor, 1 a 120 caracteres). NULL = la valla no
--     tiene pantalla propia.
--
--  Cómo se usa (`lib/server/doohmain.ts`, `leerPlan`): si alguna valla de la
--  reserva tiene pantalla propia, la reserva se publica POR VALLA, cada una con
--  su imagen; si ninguna la tiene, se publica por el sitio, como siempre.
--
--  ═══ LO QUE NO HACE ═══════════════════════════════════════════════════════
--  · No toca `db/schema.sql`, ni dinero, ni la RLS (la columna hereda la de su
--    tabla, fail-closed + FORCE).
--  · No rellena nada: todas las vallas nacen en NULL y se publican como antes.
--
--  Vuelta atrás: la versión anterior no lee la columna; publica por el sitio.
--
--  POSTGRESQL 14: nada posterior. Transaccional e idempotente.
-- ============================================================================

begin;

alter table vallas add column if not exists doohmain_pantalla text;

do $$ begin
  if not exists (
    select 1 from pg_constraint
     where conname = 'vallas_doohmain_pantalla_ck' and conrelid = 'vallas'::regclass
  ) then
    alter table vallas
      add constraint vallas_doohmain_pantalla_ck
      check (doohmain_pantalla is null
             or (doohmain_pantalla = btrim(doohmain_pantalla)
                 and length(doohmain_pantalla) between 1 and 120));
  end if;
end $$;

comment on column vallas.doohmain_pantalla is
  'VALLAS-DIGITALES (17/12). Pantalla de DOOHmain propia de esta valla. NULL = sin pantalla propia: la reserva se publica por el sitio.';

commit;
