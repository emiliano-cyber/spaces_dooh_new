// backend/src/services/campanasAutomaticas.ts
//
// Una campana por cada creativo que detecta una pantalla, para que tenga su
// foto de CADA dia y no solo la del hallazgo (migracion 037).
//
// COMO CONSIGUE LA FOTO. El equipo ya sabe probar campanas: baja su referencia,
// la busca en cada vistazo y, en el MISMO vistazo en que la reconoce, sube una
// prueba ligada a la campana (una por campana al dia). Eso es lo que no podia
// hacer la refoto que pide el servidor: esa orden sale al terminar la vuelta y,
// para cuando el telefono dispara, el loop ya cambio. Medido en g500 el 6-dic:
// seis refotos por equipo y ninguna sirvio.
//
// LA REFERENCIA es la pantalla de la foto del hallazgo, enderezada y en color.
// Antes de usarla se comprueba que de verdad ensena ESE creativo: se le saca la
// huella y se compara con la del catalogo. Unas esquinas viejas recortarian un
// trozo de edificio, y el equipo buscaria todo el dia algo que no va a salir.
//
// CUANDO. En cada reporte de vigilancia del equipo, como mucho una vez cada
// diez minutos por equipo y sin hacerle esperar: enderezar una foto de 12 MP
// tarda segundos y el telefono esta esperando la respuesta de su reporte.
//
// VIGENCIA. Una campana automatica sigue activa mientras su creativo siga en
// rotacion: si en 7 dias no se ve, se apaga sola (y vuelve si reaparece). Asi
// el equipo no se pasa el dia buscando anuncios que ya terminaron, y el limite
// de 50 campanas que baja cada equipo se queda para lo que esta al aire.
import crypto from 'crypto';
import { pool } from '../config/database';
import { leerStored, storeBuffer } from './photoStorage.service';
import { enderezarPantallaColor, type Punto } from '../utils/enderezar';
import { calcular } from '../utils/huella';
import { diaDelSitio, desdeElDiaDelSitioMenos } from '../utils/diaDelSitio';
import { distancia, enderezarDeEquipo } from '../controllers/creativos.controller';

export const ORIGEN_AUTO = 'auto';
export const origenIdDe = (creativoId: number) => `creativo:${creativoId}`;

/** Dias sin verse tras los que la campana de un creativo se apaga. */
export const DIAS_SIN_VERSE = 7;
/** Campanas nuevas por pasada: cada una endereza una foto entera. */
const NUEVAS_POR_PASADA = 5;
/** Activas por equipo. El equipo baja 50 en total, y las vendidas van primero. */
export const MAX_ACTIVAS = 40;
const CADA_MS = 10 * 60_000;
const ANCHO_REFERENCIA = 640;

const ultimaPasada = new Map<number, number>();
const enCurso = new Set<number>();
// Creativos cuya foto no dio una referencia que ensene al creativo. No se
// reintentan en cada pasada (seria enderezar la misma foto cada diez minutos);
// si el creativo consigue otra foto, se vuelve a probar con esa.
const fallidos = new Map<number, number>();

/** El dia del sitio dentro de `n` dias, 'YYYY-MM-DD'. */
function diaDelSitioMas(n: number, ahora = new Date()): string {
  return diaDelSitio(new Date(ahora.getTime() + n * 86_400_000));
}

/** El nombre de una campana automatica. Corto: SPACE OS lo pinta en una linea. */
export function nombreDeCampana(c: { id: number; nombre: string | null; real: string | null }, equipo: string): string {
  const quien = (c.nombre || c.real || '').trim() || `Creativo #${c.id}`;
  return `Programática · ${quien} · ${equipo}`.slice(0, 200);
}

/**
 * La pasada, sin esperarla. Es lo que llama el reporte del equipo.
 * `forzar` se salta la espera de diez minutos (guion de puesta al dia).
 */
export function ponerAlDiaCampanasAuto(deviceId: number, forzar = false): Promise<number> {
  const ahora = Date.now();
  if (enCurso.has(deviceId)) return Promise.resolve(0);
  if (!forzar && ahora - (ultimaPasada.get(deviceId) ?? 0) < CADA_MS) return Promise.resolve(0);
  ultimaPasada.set(deviceId, ahora);
  enCurso.add(deviceId);
  return pasada(deviceId).finally(() => enCurso.delete(deviceId));
}

async function pasada(deviceId: number): Promise<number> {
  const [eq] = await pool.query<any[]>(
    `SELECT name, pantalla, stream_rotation, creative_watch, creative_campanas_auto,
            creative_tolerancia, app_version
       FROM devices WHERE id = ?`, [deviceId]);
  const d = (eq as any[])[0];
  if (!d) return 0;

  // Sin vigilancia nadie va a buscar la referencia, y una PC no sabe probar
  // campanas: su catalogo lo arma el servidor (pc-agent no trae el modulo).
  const sirve = !!d.creative_watch && !!d.creative_campanas_auto && !/^pc-agent/i.test(String(d.app_version || ''));
  if (!sirve) {
    await pool.query(
      `UPDATE campaigns c JOIN campaign_devices cd ON cd.campaign_id = c.id
          SET c.active = FALSE
        WHERE cd.device_id = ? AND c.origen = ? AND c.active = TRUE`, [deviceId, ORIGEN_AUTO]);
    return 0;
  }

  const recientes = desdeElDiaDelSitioMenos(DIAS_SIN_VERSE);
  const hasta = diaDelSitioMas(DIAS_SIN_VERSE);

  // 1. Las que ya existen: activas mientras su creativo siga en rotacion, y la
  //    vigencia se estira con cada dia en que se ve. Y el nombre sigue al del
  //    creativo: quien le pone «Danone Oikos» en su ficha lo ve asi en la
  //    campana, sin buscarla. Sin nombre puesto, la campana se queda como esta.
  await pool.query(
    `UPDATE campaigns c
       JOIN device_creatives dc ON c.origen = ? AND c.origen_id = CONCAT('creativo:', dc.id)
        SET c.active = (dc.descartado = 0 AND dc.ultima_vez >= ?),
            c.end_date = IF(dc.ultima_vez >= ?, GREATEST(c.end_date, ?), c.end_date),
            c.name = IF(TRIM(IFNULL(dc.nombre, '')) = '', c.name,
                        LEFT(CONCAT('Programática · ', TRIM(dc.nombre), ' · ', ?), 200))
      WHERE dc.device_id = ?`,
    [ORIGEN_AUTO, recientes, recientes, hasta, String(d.name || `Equipo ${deviceId}`), deviceId]);
  // El creativo ya no existe («volver a aprender» borra el catalogo): su
  // campana se apaga. No se borra: sus pruebas siguen siendo comprobantes.
  await pool.query(
    `UPDATE campaigns c JOIN campaign_devices cd ON cd.campaign_id = c.id
        SET c.active = FALSE
      WHERE cd.device_id = ? AND c.origen = ? AND c.active = TRUE
        AND NOT EXISTS (SELECT 1 FROM device_creatives dc
                         WHERE dc.device_id = cd.device_id AND CONCAT('creativo:', dc.id) = c.origen_id)`,
    [deviceId, ORIGEN_AUTO]);

  const [act] = await pool.query<any[]>(
    `SELECT COUNT(*) n FROM campaigns c JOIN campaign_devices cd ON cd.campaign_id = c.id
      WHERE cd.device_id = ? AND c.origen = ? AND c.active = TRUE`, [deviceId, ORIGEN_AUTO]);
  const cupo = MAX_ACTIVAS - Number((act as any[])[0]?.n ?? 0);
  if (cupo <= 0) return 0;

  // 2. Los creativos en rotacion que todavia no tienen la suya. Se salta el que
  //    ya es de una campana VENDIDA en esta pantalla: esa ya toma su prueba, y
  //    dos pruebas del mismo anuncio al dia serian datos tirados.
  const [cands] = await pool.query<any[]>(
    `SELECT dc.id, dc.phash, dc.nombre, dc.photo_id, vend.name AS real_nombre, vend.advertiser AS real_anunciante,
            p.storage_path, p.display_rotation
       FROM device_creatives dc
       JOIN photos p ON p.id = dc.photo_id
       LEFT JOIN campaigns vend ON vend.id = dc.campaign_id AND (vend.origen IS NULL OR vend.origen <> ?)
      WHERE dc.device_id = ? AND dc.descartado = 0 AND dc.sin_campana_auto = 0 AND dc.ultima_vez >= ?
        AND NOT EXISTS (SELECT 1 FROM campaigns c WHERE c.origen = ? AND c.origen_id = CONCAT('creativo:', dc.id))
        AND NOT EXISTS (SELECT 1 FROM campaign_devices cd JOIN campaigns v ON v.id = cd.campaign_id
                         WHERE cd.device_id = dc.device_id AND v.id = dc.campaign_id AND v.active = TRUE
                           AND (v.origen IS NULL OR v.origen <> ?))
      ORDER BY dc.ultima_vez DESC
      LIMIT ?`,
    [ORIGEN_AUTO, deviceId, recientes, ORIGEN_AUTO, ORIGEN_AUTO, NUEVAS_POR_PASADA * 3]);

  let esquinas: Punto[] | null = null;
  try {
    const p = typeof d.pantalla === 'string' ? JSON.parse(d.pantalla) : d.pantalla;
    if (Array.isArray(p?.esquinas) && p.esquinas.length === 4) esquinas = p.esquinas;
  } catch { esquinas = null; }
  if (!esquinas) return 0; // sin pantalla marcada no hay vigilancia que valga

  const tolerancia = Number(d.creative_tolerancia ?? 24);
  let creadas = 0;
  for (const c of cands as any[]) {
    if (creadas >= Math.min(NUEVAS_POR_PASADA, cupo)) break;
    if (fallidos.get(Number(c.id)) === Number(c.photo_id)) continue;
    try {
      // El giro es el de ESA foto, no el del equipo: la prueba de una campana
      // llega ya derecha y una foto por horario de una Pi de cabeza, cruda.
      const giro = Number(c.display_rotation) || 0;
      const ok = await crearUna(deviceId, String(d.name || `Equipo ${deviceId}`), c, esquinas, giro, tolerancia);
      if (ok) creadas++;
      else fallidos.set(Number(c.id), Number(c.photo_id));
    } catch (err) {
      console.error(`[campanas-auto] equipo ${deviceId}, creativo ${c.id}:`, (err as any)?.message);
    }
  }
  return creadas;
}

async function crearUna(
  deviceId: number,
  equipo: string,
  c: any,
  esquinas: Punto[],
  giro: number,
  tolerancia: number,
): Promise<boolean> {
  const jpeg = await leerStored(String(c.storage_path));

  // ¿La foto ensena de verdad a este creativo con las esquinas de hoy?
  const gris = await enderezarDeEquipo(deviceId, jpeg, giro);
  const huella = gris ? calcular(gris.datos, gris.ancho, gris.alto) : null;
  const bits = huella ? distancia(huella, String(c.phash)) : 256;
  if (bits > tolerancia) {
    await pool.query(
      `INSERT INTO device_logs (device_id, level, category, message) VALUES (?, 'warning', 'creative', ?)`,
      [deviceId, `Campana automatica NO creada para el creativo #${c.id}: su foto, recortada con las esquinas `
        + `de la pantalla, no se parece a el (${bits} bits). Revisa el recuadro de la pantalla.`]
    ).catch(() => null);
    return false;
  }

  const referencia = await enderezarPantallaColor(jpeg, esquinas, giro, ANCHO_REFERENCIA);
  if (!referencia) return false;
  const ruta = await storeBuffer(`creatividades/auto/${deviceId}/${c.id}.jpg`, referencia, 'image/jpeg');
  const sha = crypto.createHash('sha256').update(referencia).digest('hex');

  const nombre = nombreDeCampana({ id: Number(c.id), nombre: c.nombre ?? null, real: c.real_nombre ?? null }, equipo);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query(
      `INSERT INTO campaigns (name, advertiser, start_date, end_date, verification_enabled, active,
                             origen, origen_id, creative_path, creative_sha)
       VALUES (?, ?, ?, ?, FALSE, TRUE, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE creative_path = VALUES(creative_path), creative_sha = VALUES(creative_sha),
         active = TRUE, end_date = GREATEST(end_date, VALUES(end_date))`,
      [nombre, c.real_anunciante ?? null, diaDelSitio(), diaDelSitioMas(DIAS_SIN_VERSE),
       ORIGEN_AUTO, origenIdDe(Number(c.id)), ruta, sha]);
    const [f] = await conn.query<any[]>(
      `SELECT id FROM campaigns WHERE origen = ? AND origen_id = ?`, [ORIGEN_AUTO, origenIdDe(Number(c.id))]);
    const campanaId = Number((f as any[])[0].id);
    await conn.query(`INSERT IGNORE INTO campaign_devices (campaign_id, device_id) VALUES (?, ?)`, [campanaId, deviceId]);
    await conn.commit();
    await pool.query(
      `INSERT INTO device_logs (device_id, level, category, message) VALUES (?, 'info', 'creative', ?)`,
      [deviceId, `Campana automatica «${nombre}» creada: el equipo tomara una foto al dia del creativo #${c.id}.`]
    ).catch(() => null);
    return true;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}
