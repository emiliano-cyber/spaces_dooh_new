-- migrations/039_campana_auto_borrada.sql
-- Una campana automatica que alguien borra se queda borrada.
--
-- Desde el 14-dic-2026 las campanas se pueden borrar desde el panel (lo pidio
-- el cliente al ver 40 campanas en Insurgentes, la mayoria basura de un
-- recorte de cabeza). Una campana a mano se borra y ya. La automatica, en
-- cambio, la vuelve a crear la siguiente pasada (services/campanasAutomaticas)
-- mientras su creativo siga en rotacion: borrarla tiene que dejar dicho, en el
-- creativo, que ya no la quiere.
--
--   device_creatives.sin_campana_auto  1 = no crearle campana automatica a
--                                      este creativo (alguien borro la suya).
ALTER TABLE device_creatives
  ADD COLUMN sin_campana_auto TINYINT(1) NOT NULL DEFAULT 0
    COMMENT 'Su campana automatica se borro a mano: no recrearla';
