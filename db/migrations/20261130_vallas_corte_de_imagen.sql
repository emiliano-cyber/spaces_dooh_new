-- @tipo: esquema
-- ============================================================================
--  VALLAS-CORTE · UNA IMAGEN PARTIDA EN VARIAS VALLAS (30/11). Zona ROJA R3.
--  APROBADA POR EL DUEÑO EL 30/11 (aplicada a la base local `spaces_hoy`).
--  Cualquier base que no sea la local la aplica una persona.
-- ----------------------------------------------------------------------------
--  El dueño (30/11): «determinar en imprenta cómo se imprimirá la imagen, ya
--  que con las vallas no solo puede ser un cuadro sino una imagen dividida en
--  varios cuadros por las vallas rentadas». Decidió:
--   1. Una imagen cruza varias vallas en un grupo «una sola imagen» Y TAMBIÉN
--      cuando, en la campaña, se juntan vallas contiguas rentadas.
--   2. La imagen SIGUE DETRÁS del marco o poste que separa dos vallas: se
--      diseña al ancho total, huecos incluidos, y esa franja no se imprime.
--   3. La imprenta recibe el diagrama de corte y los archivos ya cortados.
--   4. Cada pieza lleva de más el margen de la imprenta en los lados cortados.
--
--  Dos columnas:
--   · `vallas.hueco_cm`: la separación (marco, poste) entre esta valla y la
--     SIGUIENTE de su fila, en cm. null = sin medir: se calcula como 0 y la
--     imprenta ve el aviso. En la última de la fila no se usa.
--   · `reserva_vallas.imagen_tramo`: las vallas de UNA reserva con el mismo
--     número llevan UNA imagen que las cruza. null = imagen propia (o la de
--     su grupo una_imagen, que ya es una sola imagen sin marcarlo).
--
--  ═══ LO QUE NO HACE ═══════════════════════════════════════════════════════
--  · No toca `db/schema.sql`, ni dinero, ni la RLS (las columnas heredan la
--    de sus tablas, fail-closed + FORCE).
--  · No rellena nada: null en todo lo anterior = como hasta hoy.
--
--  Vuelta atrás: la versión anterior no lee las columnas; las ignora (y la
--  imprenta vuelve a ver el grupo como una sola pieza).
--
--  POSTGRESQL 14: nada posterior. Transaccional e idempotente.
-- ============================================================================

begin;

alter table vallas add column if not exists hueco_cm numeric(6,1);
alter table reserva_vallas add column if not exists imagen_tramo smallint;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'vallas_hueco_ck') then
    alter table vallas add constraint vallas_hueco_ck check (hueco_cm is null or (hueco_cm >= 0 and hueco_cm <= 1000));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'reserva_vallas_imagen_tramo_ck') then
    alter table reserva_vallas add constraint reserva_vallas_imagen_tramo_ck check (imagen_tramo is null or imagen_tramo between 1 and 999);
  end if;
end $$;

comment on column vallas.hueco_cm is
  'VALLAS-CORTE (30/11). Separación (marco, poste) en cm entre esta valla y la siguiente de su fila. null = sin medir (se toma 0 y se avisa).';
comment on column reserva_vallas.imagen_tramo is
  'VALLAS-CORTE (30/11). Mismo número dentro de una reserva = una sola imagen que cruza esas vallas. null = imagen propia.';

commit;
