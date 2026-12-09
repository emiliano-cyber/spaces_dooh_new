-- migrations/038_respaldos_por_mes.sql
-- El espacio de las fotos: respaldo por mes y liberar espacio (9-dic-2026).
--
-- LO QUE PIDIO EL CLIENTE
-- -----------------------
-- Que la gente sepa cuanto espacio le queda, que el sistema le avise antes de
-- que se llene, y que tenga a la mano el respaldo para descargarlo y despues
-- liberar espacio. Nada se borra solo: el sistema avisa y prepara, la persona
-- decide.
--
-- POR QUE NO SE GUARDA EL ZIP
-- ---------------------------
-- El respaldo de un mes se arma AL DESCARGARLO, foto por foto, directo a la
-- respuesta. Guardarlo en el servidor duplicaria las fotos justo cuando el
-- disco esta por llenarse, que es cuando mas se necesita. Esta tabla solo
-- recuerda QUIEN lo descargo y CUANDO: liberar un mes exige que alguien lo haya
-- bajado antes.
CREATE TABLE IF NOT EXISTS respaldos_mes (
  mes              CHAR(7) NOT NULL COMMENT 'YYYY-MM, hora de la Ciudad de Mexico',
  descargado_en    TIMESTAMP NULL,
  descargado_por   VARCHAR(150) NULL,
  descargas        INT UNSIGNED NOT NULL DEFAULT 0,
  fotos_respaldadas INT UNSIGNED NULL COMMENT 'Cuantas fotos llevaba la ultima descarga completa',
  liberado_en      TIMESTAMP NULL,
  liberado_por     VARCHAR(150) NULL,
  fotos_borradas   INT UNSIGNED NOT NULL DEFAULT 0,
  bytes_liberados  BIGINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (mes)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
