// scripts/prueba-campanas-auto-bd.ts — npm run prueba:campanas-auto-bd
//
// Las campanas automaticas (037) contra una base DE VERDAD, sembrada aqui.
// Hace falta una base vacia y migrada, NUNCA la de trabajo: borra y siembra.
//
//   docker exec space_eye_mysql mysql -uroot -p... -e "CREATE DATABASE space_eye_prueba"
//   DB_NAME=space_eye_prueba npx tsx src/migrar.ts
//   DB_NAME=space_eye_prueba npm run prueba:campanas-auto-bd
//
// Lo que comprueba:
//   · un creativo en rotacion con foto -> su campana, con referencia y equipo;
//   · uno que no se ve hace 10 dias, uno descartado y uno cuya foto no ensena
//     al creativo -> sin campana (el ultimo deja un aviso en la bitacora);
//   · uno que ya es de una campana VENDIDA en esa pantalla -> sin campana;
//   · una PC -> sin campanas;
//   · deja de verse, se descarta o se olvida el catalogo -> se apaga;
//   · el equipo recibe primero las vendidas;
//   · «de quien es» no confunde una automatica con el anunciante.
import sharp from 'sharp';
import { pool } from '../src/config/database';
import { storeBuffer } from '../src/services/photoStorage.service';
import { enderezarPantalla, type Punto } from '../src/utils/enderezar';
import { calcular } from '../src/utils/huella';
import { ponerAlDiaCampanasAuto } from '../src/services/campanasAutomaticas';
import { campanasDelEquipo } from '../src/controllers/campanasSpaceos.controller';
import { identificarCreativo } from '../src/controllers/creativos.controller';

if (!/prueba/.test(process.env.DB_NAME || '')) {
  console.error('Esta prueba BORRA datos: corre con DB_NAME=<una base cuyo nombre diga «prueba»>.');
  process.exit(2);
}

let fallos = 0;
function afirmar(cond: boolean, que: string) {
  console.log(`${cond ? 'ok  ' : 'FALLA'} ${que}`);
  if (!cond) fallos++;
}

const ESQUINAS: Punto[] = [[0.31, 0.21], [0.74, 0.22], [0.745, 0.59], [0.305, 0.6]];
const GIRO = 90;

async function escena(semilla: number): Promise<Buffer> {
  const ancho = 1200, alto = 900;
  const px = Buffer.alloc(ancho * alto * 3);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const o = (y * ancho + x) * 3;
      if (x > ancho * 0.3 && x < ancho * 0.75 && y > alto * 0.2 && y < alto * 0.6) {
        const bx = Math.floor((x - ancho * 0.3) / (ancho * 0.05));
        const by = Math.floor((y - alto * 0.2) / (alto * 0.05));
        px[o] = (bx * 53 * semilla + by * 17) % 256;
        px[o + 1] = (bx * 29 + by * 71 * semilla) % 256;
        px[o + 2] = ((bx + by + semilla) % 2) * 200 + 30;
      } else {
        px[o] = 100; px[o + 1] = 100; px[o + 2] = 100;
      }
    }
  }
  // La foto guardada ya trae el giro del encuadre horneado.
  return sharp(px, { raw: { width: ancho, height: alto, channels: 3 } }).rotate(GIRO).jpeg({ quality: 92 }).toBuffer();
}

async function huellaDe(foto: Buffer): Promise<string> {
  const g = await enderezarPantalla(foto, ESQUINAS, GIRO);
  return calcular(g!.datos, g!.ancho, g!.alto)!;
}

async function equipo(nombre: string, version: string): Promise<number> {
  const [r] = await pool.query<any>(
    `INSERT INTO devices (device_uid, auth_token_hash, name, app_version, creative_watch, pantalla, stream_rotation)
     VALUES (?, 'x', ?, ?, 1, ?, ?)`,
    [`prueba-${nombre}-${Date.now()}`, nombre, version, JSON.stringify({ esquinas: ESQUINAS }), GIRO]);
  return Number(r.insertId);
}

async function creativo(did: number, foto: Buffer, phash: string, haceDias: number, extra: Record<string, any> = {}) {
  const ruta = await storeBuffer(`prueba-campanas/${did}/${phash.slice(0, 8)}-${Math.random()}.jpg`, foto, 'image/jpeg');
  const [p] = await pool.query<any>(
    `INSERT INTO photos (device_id, storage_path, taken_at, source) VALUES (?, ?, NOW(), 'creative_change')`, [did, ruta]);
  const [c] = await pool.query<any>(
    `INSERT INTO device_creatives (device_id, phash, photo_id, ultima_vez, descartado, campaign_id)
     VALUES (?, ?, ?, NOW() - INTERVAL ? DAY, ?, ?)`,
    [did, phash, p.insertId, haceDias, extra.descartado ? 1 : 0, extra.campaign_id ?? null]);
  return Number(c.insertId);
}

async function campanaDe(creativoId: number) {
  const [f] = await pool.query<any[]>(
    `SELECT c.*, (SELECT GROUP_CONCAT(device_id) FROM campaign_devices WHERE campaign_id = c.id) AS equipos
       FROM campaigns c WHERE origen = 'auto' AND origen_id = ?`, [`creativo:${creativoId}`]);
  return (f as any[])[0] ?? null;
}

async function main() {
  await pool.query(`SET FOREIGN_KEY_CHECKS = 0`);
  for (const t of ['campaign_devices', 'campaigns', 'device_creatives', 'photos', 'device_logs', 'devices']) {
    await pool.query(`DELETE FROM ${t}`);
  }
  await pool.query(`SET FOREIGN_KEY_CHECKS = 1`);

  const tel = await equipo('TLALPAN PRUEBA', '0.16.7');
  const pc = await equipo('REVOLUCION PRUEBA', 'pc-agent 1.4.0');

  const fotos = await Promise.all([1, 2, 3, 4, 5].map(escena));
  const huellas = await Promise.all(fotos.map(huellaDe));

  // Una campana VENDIDA en esta pantalla, con el arte del creativo 5.
  const [v] = await pool.query<any>(
    `INSERT INTO campaigns (name, advertiser, start_date, end_date, active, creative_path)
     VALUES ('Vendida', 'Cliente', CURDATE() - INTERVAL 1 DAY, CURDATE() + INTERVAL 30 DAY, TRUE, NULL)`);
  const vendida = Number(v.insertId);
  await pool.query(`INSERT INTO campaign_devices (campaign_id, device_id) VALUES (?, ?)`, [vendida, tel]);

  const enRotacion = await creativo(tel, fotos[0], huellas[0], 0);
  const viejo = await creativo(tel, fotos[1], huellas[1], 10);
  const descartado = await creativo(tel, fotos[2], huellas[2], 0, { descartado: true });
  // Su foto ensena OTRO anuncio: la referencia no serviria.
  const fotoAjena = await creativo(tel, fotos[3], huellas[0].replace(/^./, (c) => (parseInt(c, 16) ^ 15).toString(16)).split('').reverse().join(''), 0);
  const deVendida = await creativo(tel, fotos[4], huellas[4], 0, { campaign_id: vendida });
  const dePc = await creativo(pc, fotos[0], huellas[0], 0);

  console.log('\n1) La primera pasada');
  const creadas = await ponerAlDiaCampanasAuto(tel, true);
  afirmar(creadas === 1, `crea una sola campana (${creadas})`);
  const c1 = await campanaDe(enRotacion);
  afirmar(!!c1 && !!c1.active, 'el creativo en rotacion tiene su campana activa');
  afirmar(c1?.equipos === String(tel), 'ligada a su equipo y a nadie mas');
  afirmar(!!c1?.creative_path && /^[0-9a-f]{64}$/.test(c1?.creative_sha || ''), 'con referencia y huella del arte');
  afirmar(c1?.verification_enabled === 0, 'sin verificacion con IA (su arte ES la foto)');
  afirmar(/^Programática · Creativo #\d+ · TLALPAN PRUEBA$/.test(c1?.name || ''), `nombre: ${c1?.name}`);
  afirmar(!(await campanaDe(viejo)), 'el que no se ve hace 10 dias: sin campana');
  afirmar(!(await campanaDe(descartado)), 'el descartado: sin campana');
  afirmar(!(await campanaDe(fotoAjena)), 'el de foto que no lo ensena: sin campana');
  const [aviso] = await pool.query<any[]>(
    `SELECT message FROM device_logs WHERE device_id = ? AND message LIKE 'Campana automatica NO creada%'`, [tel]);
  afirmar((aviso as any[]).length === 1, 'y deja el aviso en la bitacora');
  afirmar(!(await campanaDe(deVendida)), 'el de una campana vendida en esa pantalla: sin campana');

  await ponerAlDiaCampanasAuto(pc, true);
  afirmar(!(await campanaDe(dePc)), 'una PC: sin campanas');

  console.log('\n2) Lo que recibe el equipo');
  const lista = await campanasDelEquipo(tel);
  afirmar(lista.length === 1 && lista[0].id === c1.id,
    `solo la automatica con arte y vigente (${JSON.stringify(lista.map((x) => x.id))}; la vendida no tiene arte de verdad)`);
  await pool.query(`UPDATE campaigns SET creative_path = 'creatividades/x.jpg' WHERE id = ?`, [vendida]);
  const lista2 = await campanasDelEquipo(tel);
  afirmar(lista2[0]?.id === vendida && lista2[1]?.id === c1.id, 'las vendidas van primero');

  console.log('\n3) «De quien es» no se confunde');
  afirmar((await identificarCreativo(huellas[0])) === null, 'la automatica no cuenta como anunciante');

  console.log('\n4) Se apaga sola');
  await ponerAlDiaCampanasAuto(tel, true);
  afirmar(!!(await campanaDe(enRotacion)).active, 'otra pasada: sigue activa y no se duplica');
  const [n] = await pool.query<any[]>(`SELECT COUNT(*) n FROM campaigns WHERE origen = 'auto'`);
  afirmar(Number((n as any[])[0].n) === 1, 'sigue habiendo una');

  await pool.query(`UPDATE device_creatives SET ultima_vez = NOW() - INTERVAL 8 DAY WHERE id = ?`, [enRotacion]);
  await ponerAlDiaCampanasAuto(tel, true);
  afirmar(!(await campanaDe(enRotacion)).active, 'una semana sin verse: apagada');

  await pool.query(`UPDATE device_creatives SET ultima_vez = NOW() WHERE id = ?`, [enRotacion]);
  await ponerAlDiaCampanasAuto(tel, true);
  const vuelta = await campanaDe(enRotacion);
  afirmar(!!vuelta.active, 'reaparece: se vuelve a encender');
  const [hasta] = await pool.query<any[]>(`SELECT DATEDIFF(?, CURDATE()) d`, [vuelta.end_date]);
  afirmar(Number((hasta as any[])[0].d) >= 6, 'y su vigencia se estira una semana');

  await pool.query(`UPDATE device_creatives SET nombre = 'Danone Oikos' WHERE id = ?`, [enRotacion]);
  await ponerAlDiaCampanasAuto(tel, true);
  afirmar((await campanaDe(enRotacion)).name === 'Programática · Danone Oikos · TLALPAN PRUEBA',
    'le ponen nombre al creativo: la campana lo toma');

  await pool.query(`UPDATE device_creatives SET descartado = 1 WHERE id = ?`, [enRotacion]);
  await ponerAlDiaCampanasAuto(tel, true);
  afirmar(!(await campanaDe(enRotacion)).active, 'descartado: apagada');

  await pool.query(`UPDATE device_creatives SET descartado = 0 WHERE id = ?`, [enRotacion]);
  await ponerAlDiaCampanasAuto(tel, true);
  await pool.query(`DELETE FROM device_creatives WHERE device_id = ?`, [tel]);
  await ponerAlDiaCampanasAuto(tel, true);
  const olvidada = await campanaDe(enRotacion);
  afirmar(!!olvidada && !olvidada.active, 'catalogo olvidado: apagada, pero no borrada');

  await pool.query(`UPDATE devices SET creative_campanas_auto = 0 WHERE id = ?`, [tel]);
  await pool.query(`UPDATE campaigns SET active = TRUE WHERE id = ?`, [olvidada.id]);
  await ponerAlDiaCampanasAuto(tel, true);
  afirmar(!(await campanaDe(enRotacion)).active, 'apagado el interruptor del equipo: todas apagadas');

  console.log(fallos ? `\n${fallos} FALLAS` : '\nTodo bien');
  await pool.end();
  process.exit(fallos ? 1 : 0);
}

main().catch(async (e) => { console.error(e); await pool.end().catch(() => null); process.exit(1); });
