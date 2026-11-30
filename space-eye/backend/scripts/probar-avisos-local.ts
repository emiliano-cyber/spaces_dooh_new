// backend/scripts/probar-avisos-local.ts
//
// El aviso por correo de las fallas, DE PUNTA A PUNTA contra un MySQL real y
// sin mandar un solo correo de verdad. Se escribio el 30/11/2026 porque el
// dueno recibia los avisos de SPACE OS y no los de Space Eye, y
// `prueba:avisos` solo prueba funciones puras: nunca habia corrido la vuelta
// del worker contra una base.
//
// Que hace:
//   · Carga el worker de verdad (`workers/avisosWorker.ts`) pero se queda con
//     la funcion que le pasa a `cron.schedule` en vez de dejarla correr cada
//     minuto: cada caso da UNA vuelta cuando el lo pide.
//   · Sustituye `fetch` SOLO para api.resend.com: registra a quien, asunto y
//     cuerpo, y contesta 200 o un error, segun el caso. Cualquier otra
//     direccion revienta: este arnes no sale a internet.
//   · Redis NO se conecta a proposito: es el caso real de "Redis no contesta",
//     y `tomarElTurno` tiene que dejar pasar la vuelta.
//   · Los modulos pesados que el worker arrastra sin usarlos (sharp, S3...) se
//     cambian por un sustituto vacio si no estan instalados.
//   · El tiempo se adelanta moviendo `detectada_en` hacia atras, no esperando.
//
// Uso (MySQL con las 37 migraciones aplicadas, time_zone '+00:00' como el
// contenedor de produccion):
//   DB_HOST=127.0.0.1 DB_PORT=<puerto> DB_NAME=spaceeye DB_USER=root \
//   JWT_SECRET=<32+> JWT_DEVICE_SECRET=<32+> REDIS_URL=redis://127.0.0.1:1 \
//   npx tsx scripts/probar-avisos-local.ts
//
// OJO: BORRA pantalla_fallas, devices de prueba y la fila de avisos_correo.
// Solo contra una base desechable; se niega si DB_NAME no es "spaceeye" o
// acaba en _test.
import Module from 'module';

// --- Sustitutos de lo que no hace falta para el correo ----------------------
const cargarOriginal = (Module as any)._load;
const vacio: any = new Proxy(function () {}, {
  get: (_t, p) => (p === '__esModule' ? false : vacio),
  apply: () => vacio,
  construct: () => vacio,
});
let cronFn: (() => void) | null = null;
(Module as any)._load = function (pedido: string, padre: any, esPrincipal: boolean) {
  if (pedido === 'node-cron') return { schedule: (_e: string, fn: () => void) => { cronFn = fn; return { stop() {} }; } };
  try {
    return cargarOriginal.call(this, pedido, padre, esPrincipal);
  } catch (err: any) {
    if (err?.code === 'MODULE_NOT_FOUND' && !pedido.startsWith('.') && !pedido.startsWith('/')) return vacio;
    throw err;
  }
};

if (!/^(spaceeye|.*_test)$/.test(process.env.DB_NAME || '')) {
  console.error('Se niega: DB_NAME tiene que ser "spaceeye" o acabar en _test (base desechable).');
  process.exit(2);
}

// --- Resend falso ---------------------------------------------------------
type Enviado = { para: string[]; asunto: string; texto: string; llave: string; de: string };
const enviados: Enviado[] = [];
let resendResponde: 'ok' | 'error' = 'ok';
const fetchReal = globalThis.fetch;
globalThis.fetch = (async (url: any, init?: any) => {
  if (!String(url).startsWith('https://api.resend.com/')) throw new Error(`el arnes no sale a internet: ${url}`);
  const b = JSON.parse(init.body);
  enviados.push({
    para: b.to, asunto: b.subject, de: b.from,
    llave: String(init.headers.Authorization || '').replace('Bearer ', ''),
    texto: String(b.html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
  });
  if (resendResponde === 'error') {
    return new Response('{"statusCode":403,"message":"You can only send testing emails to your own email address"}', { status: 403 });
  }
  return new Response('{"id":"falso"}', { status: 200 });
}) as any;
void fetchReal;

// --- Lo de verdad ---------------------------------------------------------
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { pool } = require('../src/config/database');
const { env } = require('../src/config/env');
const avisos = require('../src/controllers/avisos.controller');
require('../src/workers/avisosWorker');

const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Una vuelta del worker. La de verdad es fire-and-forget: se le da tiempo. */
async function vuelta() {
  if (!cronFn) throw new Error('el worker no se registro en cron');
  cronFn();
  await pausa(1500);
}

let fallos = 0;
const tabla: { caso: string; esperado: string; obtenido: string; ok: boolean }[] = [];
function anotar(caso: string, esperado: string, obtenido: string, ok: boolean) {
  tabla.push({ caso, esperado, obtenido, ok });
  if (!ok) fallos++;
  console.log(`${ok ? '  ok   ' : '  FALLA'} ${caso}\n         esperado: ${esperado}\n         obtenido: ${obtenido}`);
}

async function config(c: { activo: boolean; destinatarios?: string; llave?: string; remitente?: string; agrupar?: number }) {
  await pool.query(
    `UPDATE avisos_correo SET activo=?, destinatarios=?, llave=?, remitente=?, agrupar_min=?, ultimo_envio_en=NULL, ultimo_error=NULL WHERE id=1`,
    [c.activo, c.destinatarios ?? '', c.llave ?? '', c.remitente ?? '', c.agrupar ?? 15]);
}
async function limpiar() {
  await pool.query(`DELETE FROM pantalla_fallas`);
  enviados.length = 0;
  resendResponde = 'ok';
  env.RESEND_API_KEY = '';
  env.EMAIL_FROM = '';
}
async function equipo(nombre: string): Promise<number> {
  const [r] = await pool.query(
    `INSERT INTO devices (device_uid, name, auth_token_hash) VALUES (?, ?, 'x')
       ON DUPLICATE KEY UPDATE name = VALUES(name), id = LAST_INSERT_ID(id)`, [`prueba-${nombre}`, nombre]);
  return (r as any).insertId;
}
async function falla(device: number, tipo: string, hace_min: number, extra: { estado?: string; gabinete?: number; fila?: number } = {}) {
  const [r] = await pool.query(
    `INSERT INTO pantalla_fallas (device_id, tipo, fila, gabinete, estado, detectada_en)
     VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP() - INTERVAL ? MINUTE)`,
    [device, tipo, extra.fila ?? null, extra.gabinete ?? null, extra.estado ?? 'abierta', hace_min]);
  return (r as any).insertId as number;
}
async function estadoAvisos() {
  const [f] = await pool.query(`SELECT ultimo_envio_en, ultimo_error FROM avisos_correo WHERE id=1`);
  return (f as any[])[0];
}
async function avisada(id: number) {
  const [f] = await pool.query(`SELECT aviso_en FROM pantalla_fallas WHERE id=?`, [id]);
  return !!(f as any[])[0]?.aviso_en;
}

const YO = 'dueno@ejemplo.test';
const LLAVE = 're_PANELpanelPANELpanel1234';

async function main() {
  const tlalpan = await equipo('TLALPAN');
  const reforma = await equipo('REFORMA');

  // 1
  await limpiar(); await config({ activo: false, destinatarios: YO, llave: LLAVE, remitente: 'Space Eye <avisos@ejemplo.test>' });
  await falla(tlalpan, 'pantalla_apagada', 30);
  await vuelta();
  anotar('1 apagado', 'no sale nada', `${enviados.length} correo(s)`, enviados.length === 0);

  // 2 (el panel no deja guardarlo encendido sin destinatarios; se fuerza en la base)
  await limpiar(); await config({ activo: true, destinatarios: '', llave: LLAVE, remitente: 'avisos@ejemplo.test' });
  await falla(tlalpan, 'pantalla_apagada', 30);
  await vuelta();
  anotar('2 encendido sin destinatarios', 'no sale nada', `${enviados.length} correo(s)`, enviados.length === 0);

  // 3
  await limpiar(); await config({ activo: true, destinatarios: YO });
  const f3 = await falla(tlalpan, 'pantalla_apagada', 30);
  await vuelta();
  const e3 = await estadoAvisos();
  anotar('3 sin llave (ni panel ni entorno)', 'no sale; queda en el log; ultimo_error anotado',
    `${enviados.length} correo(s); ultimo_error="${e3.ultimo_error}"; aviso_en=${await avisada(f3)}`,
    enviados.length === 0 && /Sin llave/.test(e3.ultimo_error || ''));

  // 4
  await limpiar(); await config({ activo: true, destinatarios: YO, llave: LLAVE, remitente: 'Space Eye <avisos@ejemplo.test>' });
  const f4 = await falla(tlalpan, 'pantalla_apagada', 30);
  await vuelta();
  anotar('4 llave en el panel', '1 correo con la llave del panel; aviso_en marcado',
    `${enviados.length} correo(s); llave=${enviados[0]?.llave === LLAVE ? 'panel' : enviados[0]?.llave}; asunto="${enviados[0]?.asunto}"; aviso_en=${await avisada(f4)}`,
    enviados.length === 1 && enviados[0].llave === LLAVE && await avisada(f4));

  // 5
  await limpiar(); await config({ activo: true, destinatarios: YO });
  env.RESEND_API_KEY = 're_ENTORNOentornoENTORNO99'; env.EMAIL_FROM = 'onboarding@resend.dev';
  await falla(tlalpan, 'sin_imagen', 30);
  await vuelta();
  anotar('5 llave solo en el entorno (eyes.env)', '1 correo con la llave del entorno',
    `${enviados.length} correo(s); de=${enviados[0]?.de}; llave=${enviados[0]?.llave?.slice(0, 10)}…`,
    enviados.length === 1 && enviados[0].llave.startsWith('re_ENTORNO'));

  // 6
  await limpiar(); await config({ activo: true, destinatarios: YO, llave: LLAVE, remitente: 'avisos@ejemplo.test' });
  const f6 = await falla(tlalpan, 'pantalla_congelada', 5);
  await vuelta();
  const antes = enviados.length;
  await pool.query(`UPDATE pantalla_fallas SET detectada_en = UTC_TIMESTAMP() - INTERVAL 16 MINUTE WHERE id=?`, [f6]);
  await vuelta();
  await vuelta();
  anotar('6 grave de hace 5 min, luego de hace 16', 'espera (0); pasados 15 min, 1 solo correo',
    `a los 5 min: ${antes}; a los 16 min y otra vuelta: ${enviados.length}`, antes === 0 && enviados.length === 1);

  // 7
  await limpiar(); await config({ activo: true, destinatarios: `${YO}, otro@ejemplo.test`, llave: LLAVE, remitente: 'avisos@ejemplo.test' });
  await falla(tlalpan, 'pantalla_apagada', 20);
  await falla(tlalpan, 'sin_imagen', 18);
  await falla(tlalpan, 'pantalla_congelada', 17);
  await falla(reforma, 'pantalla_apagada', 20);
  await vuelta();
  const deTlalpan = enviados.filter((e) => e.asunto.includes('TLALPAN'));
  anotar('7 tres graves de TLALPAN + una de REFORMA', '2 correos: TLALPAN con las 3, REFORMA con 1; a los dos destinatarios',
    `${enviados.length} correo(s): ${enviados.map((e) => `"${e.asunto}"`).join(' · ')}; para=${enviados[0]?.para?.join(',')}`,
    enviados.length === 2 && deTlalpan.length === 1 && /3 fallas/.test(deTlalpan[0].asunto) && enviados[0].para.length === 2);

  // 8
  await limpiar(); await config({ activo: true, destinatarios: YO, llave: LLAVE, remitente: 'avisos@ejemplo.test' });
  await falla(tlalpan, 'zona_apagada', 30, { fila: 2, gabinete: 7 });
  await falla(tlalpan, 'zona_congelada', 30, { fila: 1, gabinete: 3 });
  await falla(tlalpan, 'camara_movida', 30);
  await vuelta();
  anotar('8 leves (gabinete apagado/congelado, camara movida)', 'no sale nada', `${enviados.length} correo(s)`, enviados.length === 0);

  // 9
  await limpiar(); await config({ activo: true, destinatarios: YO, llave: LLAVE, remitente: 'avisos@ejemplo.test' });
  const f9 = await falla(tlalpan, 'pantalla_apagada', 5);
  await pool.query(`UPDATE pantalla_fallas SET estado='recuperada', recuperada_en=UTC_TIMESTAMP(), cerrada_por='equipo' WHERE id=?`, [f9]);
  await pool.query(`UPDATE pantalla_fallas SET detectada_en = UTC_TIMESTAMP() - INTERVAL 20 MINUTE WHERE id=?`, [f9]);
  await falla(reforma, 'pantalla_apagada', 20, { estado: 'descartada' });
  await vuelta();
  anotar('9 grave que se recupero (o se descarto) antes de los 15 min', 'no sale nada', `${enviados.length} correo(s)`, enviados.length === 0);

  // 10
  await limpiar(); await config({ activo: true, destinatarios: YO, llave: LLAVE, remitente: 'avisos@ejemplo.test' });
  await falla(tlalpan, 'pantalla_apagada', 30);
  await vuelta();
  const primera = enviados.length;
  await vuelta(); await vuelta(); // "reinicio": la vuelta no guarda nada en memoria, solo mira aviso_en
  anotar('10 ya avisada, mas vueltas (= reinicio)', '1 correo y no se repite', `primera vuelta: ${primera}; tras dos mas: ${enviados.length}`,
    primera === 1 && enviados.length === 1);

  // 11
  await limpiar(); await config({ activo: true, destinatarios: YO, llave: LLAVE, remitente: 'avisos@ejemplo.test' });
  const f11 = await falla(tlalpan, 'pantalla_apagada', 30);
  resendResponde = 'error';
  await vuelta();
  const e11 = await estadoAvisos();
  const marcadaTrasError = await avisada(f11);
  resendResponde = 'ok';
  await vuelta();
  anotar('11 Resend contesta error y luego se recupera', 'no marca aviso_en, anota el motivo; reintenta y sale',
    `intentos=${enviados.length}; tras el error aviso_en=${marcadaTrasError}, ultimo_error="${(e11.ultimo_error || '').slice(0, 60)}…"; tras reintento aviso_en=${await avisada(f11)}`,
    !marcadaTrasError && /Resend 403/.test(e11.ultimo_error || '') && enviados.length === 2 && await avisada(f11));

  // 12
  await limpiar(); await config({ activo: true, destinatarios: YO, llave: LLAVE, remitente: 'avisos@ejemplo.test' });
  const resp: any = { status(c: number) { this.code = c; return this; }, json(b: any) { this.body = b; return this; }, code: 200 };
  await avisos.probar({} as any, resp);
  const ok12 = resp.code === 200 && resp.body?.salida === 'enviado' && enviados.length === 1;
  await config({ activo: true, destinatarios: YO });
  const resp2: any = { status(c: number) { this.code = c; return this; }, json(b: any) { this.body = b; return this; }, code: 200 };
  await avisos.probar({} as any, resp2);
  const resp3: any = { status(c: number) { this.code = c; return this; }, json(b: any) { this.body = b; return this; }, code: 200 };
  await config({ activo: true, destinatarios: YO, llave: LLAVE, remitente: 'avisos@ejemplo.test' });
  resendResponde = 'error';
  await avisos.probar({} as any, resp3);
  anotar('12 boton Probar: con llave / sin llave / Resend rechaza', '200 enviado / 200 registrado / 502 con el motivo',
    `${resp.code} ${resp.body?.salida} / ${resp2.code} ${resp2.body?.salida} / ${resp3.code} ${resp3.body?.error}`,
    ok12 && resp2.code === 200 && resp2.body?.salida === 'registrado' && resp3.code === 502);

  console.log('\n| Caso | Esperado | Obtenido | |\n|---|---|---|---|');
  for (const t of tabla) console.log(`| ${t.caso} | ${t.esperado} | ${t.obtenido.replace(/\|/g, '/')} | ${t.ok ? 'ok' : 'FALLA'} |`);
  console.log(`\n${fallos ? `${fallos} caso(s) en rojo` : 'Todos los casos en verde'}`);
  await pool.end();
  process.exit(fallos ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
