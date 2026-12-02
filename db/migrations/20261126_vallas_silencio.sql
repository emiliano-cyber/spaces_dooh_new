-- @tipo: esquema
-- ============================================================================
--  VALLAS-SILENCIO · UN HUECO EN LA PARED (26/11). Zona ROJA R3.
--  PENDIENTE DE APROBACIÓN DEL DUEÑO. Cualquier base que no sea la local la
--  aplica una persona.
-- ----------------------------------------------------------------------------
--  El boceto del dueño (26/11) trae un cuadro negro entre la esquina y la
--  valla 4: «espacio ó silencio». Es un lugar de la pared que NO es valla: no
--  se vende, no se reserva, no lleva imagen, pero ocupa su sitio en el dibujo
--  para que la pared se vea como es.
--
--  Una columna en `vallas`: `silencio` = este cuadro es un hueco. Se guarda
--  como valla (y no en otra tabla) porque ya tiene lo que necesita el dibujo:
--  sitio, cara, posición en la fila y esquina. Lleva número como cualquier
--  otra (la columna es NOT NULL y única por organización); el plano no lo
--  muestra.
--
--  ═══ LO QUE NO HACE ═══════════════════════════════════════════════════════
--  · No toca `db/schema.sql`, ni dinero, ni reservas, ni la RLS (la columna
--    hereda la de `vallas`, fail-closed + FORCE).
--  · No rellena nada: false en toda valla anterior = el plano de antes.
--
--  Lo que el CÓDIGO tiene que hacer con un silencio (en el mismo commit):
--  el plano lo pinta negro y sin número; la ocupación, las reglas de
--  competencia, la venta por valla y el conteo de vallas del sitio lo saltan.
--
--  Vuelta atrás: la versión anterior no lee la columna; la ignora (y pintaría
--  el silencio como una valla libre más).
--
--  POSTGRESQL 14: nada posterior. Transaccional e idempotente.
-- ============================================================================

begin;

alter table vallas add column if not exists silencio boolean not null default false;

comment on column vallas.silencio is
  'VALLAS-SILENCIO (26/11). Hueco de la pared: no es valla, no se vende ni se reserva ni lleva imagen. El plano lo pinta negro y sin número.';

commit;

select 'columna silencio en vallas (deberia ser 1)' k, count(*)::text v
  from information_schema.columns
 where table_name = 'vallas'
   and column_name = 'silencio';
