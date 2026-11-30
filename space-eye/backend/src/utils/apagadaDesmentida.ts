// backend/src/utils/apagadaDesmentida.ts
//
// LA SEGUNDA CONDICION. Un equipo no puede estar reconociendo anuncios EN una
// pantalla que el mismo declaro apagada. Cuando eso pasa, la falla se cierra
// sola y se dice por que.
//
// Es independiente de la regla de los cambios (`vueltaConContenido`), y a
// proposito:
//
//   - La de los cambios se decide al abrir, con lo que trae el propio aviso, y
//     no toca la base. Su margen contra el apagon real mas parecido es de un
//     vistazo.
//   - Esta se decide DESPUES, mientras la falla esta abierta, con una prueba que
//     no admite discusion: el ORB del equipo reconocio un creativo del catalogo
//     en esa pantalla. Un panel apagado no reconoce nada.
//
// No se pusieron como una sola condicion («rechaza si cambian los cuadros Y hay
// creativo») porque en el instante en que llega el aviso el reconocimiento de esa
// vuelta puede no haber entrado todavia -la verificacion es asincrona-, y habria
// que inventar una ventana de tiempo para esperarlo. Separadas, lo que se le
// escapa a la primera lo caza la segunda en la vuelta siguiente, sin ventanas.
//
// EL CASO QUE LO MOTIVA. PATRIOTISMO, falla 900000189: abierta el 29-nov-2026 a
// las 15:19 y cerrada por el equipo 16 h despues. Dentro de esa ventana el mismo
// equipo reconocio creativos a las 16:19, 17:19, 21:19, 23:19 y 06:20. Con esto
// se habria cerrado en la primera, una hora despues de abrirse, en vez de a la
// manana siguiente. Y mientras una `pantalla_apagada` esta abierta el equipo no
// juzga gabinetes (Seguimiento.kt: `juzgable = { !it.startsWith("zona_") }`), asi
// que esas 16 h taparon ademas un modulo que SI estaba apagado.
import { pool } from '../config/database';

/** Se cierra como 'recuperada' y no como 'descartada' A PROPOSITO: ver abajo. */
const NOTA = (n: number) =>
  `El equipo reconocio ${n === 1 ? 'un anuncio' : `${n} anuncios`} de su catalogo en esta pantalla `
  + 'mientras la daba por apagada. Un panel apagado no reconoce nada: no era un apagon, '
  + 'sino una vuelta en la que la camara perdio contraste (el sol, casi siempre).';

/**
 * Cierra la `pantalla_apagada` abierta de este equipo, si la hay, porque acaba de
 * reconocer creativos en esa misma pantalla.
 *
 * `reconocidos` son los creativos del CATALOGO que la vuelta volvio a ver. No se
 * cuentan las huellas nuevas: una pantalla oscura puede producir huellas basura
 * que nadie ha visto antes, y eso no prueba nada. Que el ORB vuelva a encontrar
 * un arte conocido, si.
 *
 * Queda en estado 'recuperada' con `cerrada_por = 'servidor'` y su nota, NO en
 * 'descartada': lo descartado entra en `silenciadas` y el equipo dejaria de
 * avisar de pantallas apagadas durante 7 dias. Un apagon de verdad al dia
 * siguiente tiene que sonar igual.
 *
 * @returns el numero de la falla que cerro, o null si no habia ninguna.
 */
export async function desmentirApagada(deviceId: number, reconocidos: number): Promise<number | null> {
  if (!deviceId || reconocidos <= 0) return null;

  const [abiertas] = await pool.query<any[]>(
    `SELECT id FROM pantalla_fallas
      WHERE device_id = ? AND tipo = 'pantalla_apagada' AND estado = 'abierta'
      ORDER BY detectada_en LIMIT 1`, [deviceId]);
  const falla = (abiertas as any[])[0];
  if (!falla) return null;

  // El WHERE repite `estado = 'abierta'`: entre el SELECT y el UPDATE el equipo
  // pudo cerrarla por su cuenta, y entonces no hay nada que desmentir.
  const [r] = await pool.query<any>(
    `UPDATE pantalla_fallas
        SET estado = 'recuperada', recuperada_en = NOW(), cerrada_por = 'servidor', nota = ?
      WHERE id = ? AND estado = 'abierta'`, [NOTA(reconocidos), falla.id]);
  if (!(r as any).affectedRows) return null;

  await pool.query(
    `INSERT INTO device_logs (device_id, level, category, message) VALUES (?, 'warning', 'pantalla', ?)`,
    [deviceId, `Falla ${falla.id} ("pantalla apagada") cerrada por el servidor: el equipo reconocio `
      + `${reconocidos} creativo(s) en esa pantalla mientras la daba por apagada.`]
  ).catch(() => null);

  console.warn(`[monitoreo] equipo ${deviceId}: falla ${falla.id} desmentida, `
    + `${reconocidos} creativo(s) reconocidos con la pantalla "apagada".`);
  return falla.id;
}
