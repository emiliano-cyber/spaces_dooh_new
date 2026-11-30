// backend/scripts/prueba-apagada-desmentida.ts
//
// La SEGUNDA condicion contra la base de datos de verdad: un equipo que
// reconoce anuncios en una pantalla que el mismo declaro apagada se desmiente
// solo, y la falla se cierra con su explicacion.
//
//   npm run prueba:apagada-desmentida            (DEVICE_ID=900000006 por omision)
//
// Crea sus propias fallas de prueba y las borra al terminar, pase lo que pase.
// Necesita la base del entorno local (backend/.env); no toca la red ni g500.
import { pool } from '../src/config/database';
import { desmentirApagada } from '../src/utils/apagadaDesmentida';

const DID = Number(process.env.DEVICE_ID ?? 900000006);
const OTRO = Number(process.env.OTRO_DEVICE_ID ?? 900000016);

let fallos = 0;
function afirmar(ok: boolean, texto: string, extra = '') {
  if (!ok) { fallos++; console.log(`  FALLA  ${texto}  ${extra}`); }
  else console.log(`  ok     ${texto}`);
}

const creadas: number[] = [];

/**
 * Las `pantalla_apagada` que ya estaban abiertas en esta base antes de la
 * prueba. Hay que apartarlas: `desmentirApagada` cierra LA abierta del equipo, y
 * si queda una vieja del entorno local cerraria esa en vez de la de la prueba.
 * Se devuelven exactamente como estaban en la limpieza.
 */
type Previa = { id: number; estado: string; recuperada_en: Date | null; cerrada_por: string | null; nota: string | null };
let previas: Previa[] = [];

async function apartarLasQueYaEstaban() {
  const [f] = await pool.query<any[]>(
    `SELECT id, estado, recuperada_en, cerrada_por, nota FROM pantalla_fallas
      WHERE device_id IN (?, ?) AND tipo = 'pantalla_apagada' AND estado = 'abierta'`, [DID, OTRO]);
  previas = f as Previa[];
  if (!previas.length) return;
  await pool.query(
    `UPDATE pantalla_fallas SET estado = 'recuperada', recuperada_en = NOW(), cerrada_por = 'servidor'
      WHERE id IN (?)`, [previas.map((p) => p.id)]);
  console.log(`(apartadas ${previas.length} fallas abiertas que ya estaban: ${previas.map((p) => p.id).join(', ')})`);
}

async function devolverLasQueYaEstaban() {
  for (const p of previas) {
    await pool.query(
      `UPDATE pantalla_fallas SET estado = ?, recuperada_en = ?, cerrada_por = ?, nota = ? WHERE id = ?`,
      [p.estado, p.recuperada_en, p.cerrada_por, p.nota, p.id]).catch(() => null);
  }
  if (previas.length) console.log(`(devueltas ${previas.length} fallas a como estaban)`);
}

async function abrir(deviceId: number, tipo: string, haceHoras = 2): Promise<number> {
  const [r] = await pool.query<any>(
    `INSERT INTO pantalla_fallas (device_id, tipo, confianza, detectada_en, detalle, estado)
     VALUES (?, ?, 1, NOW() - INTERVAL ? HOUR, ?, 'abierta')`,
    [deviceId, tipo, haceHoras, JSON.stringify({ texto: 'prueba', cambios: 12, vistazos: 16 })]);
  const id = Number((r as any).insertId);
  creadas.push(id);
  return id;
}

async function leer(id: number) {
  const [f] = await pool.query<any[]>(
    `SELECT estado, cerrada_por, nota, recuperada_en FROM pantalla_fallas WHERE id = ?`, [id]);
  return (f as any[])[0];
}

async function main() {
  const [eq] = await pool.query<any[]>(`SELECT id FROM devices WHERE id IN (?, ?)`, [DID, OTRO]);
  if ((eq as any[]).length < 2) {
    console.log(`Hacen falta los equipos ${DID} y ${OTRO} en esta base. `
      + 'Pasa DEVICE_ID y OTRO_DEVICE_ID con dos que existan.');
    process.exit(2);
  }

  await apartarLasQueYaEstaban();

  console.log('Una pantalla apagada que reconoce anuncios se cierra sola');
  const a = await abrir(DID, 'pantalla_apagada');
  const cerrada = await desmentirApagada(DID, 3);
  afirmar(cerrada === a, `cierra la falla abierta (${a})`, `devolvio ${cerrada}`);
  const ra = await leer(a);
  afirmar(ra.estado === 'recuperada', 'queda como recuperada', ra.estado);
  afirmar(ra.cerrada_por === 'servidor', 'cerrada por el servidor', ra.cerrada_por);
  afirmar(ra.recuperada_en != null, 'con su hora de cierre');
  afirmar(/3 anuncios/.test(ra.nota ?? ''), 'la nota dice cuantos anuncios reconocio', ra.nota ?? '(sin nota)');

  // Lo descartado entra en `silenciadas` y callaria al equipo 7 dias: un apagon
  // de verdad manana tiene que sonar igual.
  console.log('Pero NO se silencia el tipo');
  afirmar(ra.estado !== 'descartada', 'no queda descartada, asi que no entra en «silenciadas»');

  console.log('Lo que no debe tocar');
  const b = await abrir(DID, 'pantalla_apagada');
  afirmar((await desmentirApagada(DID, 0)) === null, 'sin creativos reconocidos no cierra nada');
  afirmar((await leer(b)).estado === 'abierta', 'la falla sigue abierta');

  const c = await abrir(DID, 'pantalla_congelada');
  afirmar((await desmentirApagada(DID, 2)) === b, 'cierra la apagada, no la congelada');
  afirmar((await leer(c)).estado === 'abierta', 'la congelada sigue abierta');

  const d = await abrir(OTRO, 'pantalla_apagada');
  afirmar((await desmentirApagada(DID, 2)) === null, 'no queda nada abierto de este equipo');
  afirmar((await leer(d)).estado === 'abierta', 'la del otro equipo no se toca');

  console.log('Se puede llamar siempre, aunque no haya nada que desmentir');
  afirmar((await desmentirApagada(DID, 5)) === null, 'sin falla abierta devuelve null');
  afirmar((await desmentirApagada(0, 5)) === null, 'sin equipo devuelve null');

  console.log('Una zona apagada no es una pantalla apagada');
  const e = await abrir(DID, 'zona_apagada');
  afirmar((await desmentirApagada(DID, 4)) === null, 'un gabinete apagado se respeta');
  afirmar((await leer(e)).estado === 'abierta', 'sigue abierta: un modulo muerto no lo desmiente un anuncio');
}

main()
  .catch((err) => { fallos++; console.error('  FALLA  ', err?.message ?? err); })
  .finally(async () => {
    await devolverLasQueYaEstaban();
    if (creadas.length) {
      await pool.query(`DELETE FROM pantalla_fallas WHERE id IN (?)`, [creadas]).catch(() => null);
      await pool.query(`DELETE FROM device_logs WHERE device_id IN (?, ?) AND category = 'pantalla'
                          AND message LIKE 'Falla %cerrada por el servidor%'
                          AND created_at >= NOW() - INTERVAL 5 MINUTE`, [DID, OTRO]).catch(() => null);
      console.log(`\n(limpieza: ${creadas.length} fallas de prueba borradas)`);
    }
    console.log(fallos ? `\n${fallos} FALLA(S)` : '\nTodo en orden');
    // Explicito: este guion importa config/database, que deja Redis abierto y
    // el proceso no sale solo.
    process.exit(fallos ? 1 : 0);
  });
