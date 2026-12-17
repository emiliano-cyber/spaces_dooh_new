// Medir la luz en un punto del cuadro, como tocar la pantalla en el celular.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { Camara, ajustesDeLuz, puntoDeMedicion, pesosDeMedicion } = require('../src/camara');
const { Puente } = require('../src/puente');

const valorDe = (args, b) => (args.includes(b) ? args[args.indexOf(b) + 1] : null);

function camaraCon(zonas, carpeta = 'pisp') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'luz-'));
  fs.mkdirSync(path.join(dir, carpeta));
  const modo = { weights: Array(zonas).fill(1) };
  const canal = { metering_modes: { spot: modo } };
  fs.writeFileSync(path.join(dir, carpeta, 'imx708_noir.json'),
    JSON.stringify({ version: 2, algorithms: [{ 'rpi.lux': {} }, { 'rpi.agc': { channels: [canal, canal] } }] }));
  const c = new Camara({});
  c._modo = 'libcamera';
  c._sensor = 'imx708_noir';
  c._dirPerfiles = dir;
  c._dirTemporal = dir;
  return c;
}

test('la zona que mas pesa es la del punto, tambien en las esquinas', () => {
  for (const [x, y, zona] of [[0, 0, 0], [1, 0, 14], [0, 1, 210], [1, 1, 224], [0.5, 0.5, 112]]) {
    const p = pesosDeMedicion({ x, y });
    assert.strictEqual(p.length, 225);
    assert.strictEqual(p.indexOf(Math.max(...p)), zona);
    assert.ok(Math.max(...p) === 15 && p.every((n) => Number.isInteger(n) && n >= 0 && n <= 15));
  }
  assert.strictEqual(pesosDeMedicion({ x: 0, y: 0 })[224], 0);
});

test('sin punto, o quitandolo con null, no se mide en la esquina', () => {
  assert.strictEqual(puntoDeMedicion({}), null);
  assert.strictEqual(puntoDeMedicion({ medicion_x: null, medicion_y: null }), null);
  assert.strictEqual(puntoDeMedicion({ medicion_x: 0.5 }), null);
});

test('el vivo abre con el perfil del sensor y la medicion en el punto', async () => {
  const args = await camaraCon(225).argumentosDeCaptura({ ajustes: { medicion_x: 0.9, medicion_y: 0.1, medicion: 'spot', ev: -1 } });
  assert.strictEqual(valorDe(args, '--metering'), 'custom');
  assert.strictEqual(args.filter((a) => a === '--metering').length, 1);
  assert.strictEqual(valorDe(args, '--ev'), '-1');
  const perfil = JSON.parse(fs.readFileSync(valorDe(args, '--tuning-file'), 'utf8'));
  for (const c of perfil.algorithms[1]['rpi.agc'].channels) assert.strictEqual(c.metering_modes.custom.weights.length, 225);
});

test('si la camara no deja, sale la foto con la medicion de siempre y se avisa', async () => {
  const c = camaraCon(15, 'vc4');
  const args = await c.argumentosDeCaptura({ ajustes: { medicion_x: 0.5, medicion_y: 0.5, medicion: 'spot' } });
  assert.strictEqual(valorDe(args, '--metering'), 'spot');
  assert.strictEqual(valorDe(args, '--tuning-file'), null);
  assert.match(c.tomarAviso(), /medicion normal/);
});

test('la vigilancia toma con la luz del sitio y sin el recorte', async () => {
  assert.deepStrictEqual(ajustesDeLuz(null), {});
  const pedidas = [];
  const p = new Puente({
    camara: { tomarFoto: async (o) => { pedidas.push(o); return Buffer.from('x'); } },
    api: { monitoreo: async () => ({ encuadre: { camera_ajustes: { ev: -1, medicion_x: 0.2, medicion_y: 0.3, centro_x: 0.1, hflip: true, cuadros: 16 } } }) },
    ocupada: () => false, log: () => {}, dirEstado: '.',
  });
  const url = await p.iniciar();
  const pedir = (r) => new Promise((ok, mal) => http.get(url + r, { headers: { 'x-puente': p.secreto } }, (res) => { res.resume(); res.on('end', ok); }).on('error', mal));
  try {
    await pedir('/monitoreo');
    await pedir('/camara/tomar');
  } finally { p.detener(); }
  assert.deepStrictEqual(pedidas, [{ ajustes: { ev: -1, medicion_x: 0.2, medicion_y: 0.3 } }]);
});
