// La vista en vivo de la Raspberry tiene que llevar la hora de cada cuadro desde
// la camara: con la hora de llegada el video se veia a tirones (14-dic-2026).
const test = require('node:test');
const assert = require('node:assert');
const { argumentosCamara, argumentosFfmpeg } = require('../src/transmision');

test('la camara envuelve el video en MPEG-TS, que lleva la hora de cada cuadro', () => {
  const a = argumentosCamara({ ancho: 1280, alto: 720, fps: 15, bitrate: 1520640, ajustes: ['--saturation', '0.8'] });
  assert.strictEqual(a[a.indexOf('--libav-format') + 1], 'mpegts');
  assert.ok(a.includes('--saturation'), 'conserva los ajustes de color del sitio');
  assert.strictEqual(a[a.indexOf('--intra') + 1], '15');
});

test('ffmpeg lee MPEG-TS y NO inventa la hora de llegada', () => {
  const f = argumentosFfmpeg('rtsp://x/y');
  assert.strictEqual(f[f.indexOf('-i') - 1], 'mpegts');
  assert.ok(!f.includes('-use_wallclock_as_timestamps'));
  assert.strictEqual(f[f.indexOf('-c') + 1], 'copy');
  assert.strictEqual(f[f.length - 1], 'rtsp://x/y');
});
