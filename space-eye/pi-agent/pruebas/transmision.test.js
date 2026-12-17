// La vista en vivo de la Raspberry: cada cuadro con su hora pareja, no la de
// llegada. Con la de llegada el video se veia a tirones (14-dic-2026).
const test = require('node:test');
const assert = require('node:assert');
const { argumentosCamara, argumentosFfmpeg, opcionesDeCaudalParejo } = require('../src/transmision');

test('la camara sigue mandando H.264 crudo (mpegts no llego a publicar en la Pi real)', () => {
  const a = argumentosCamara({ ancho: 1280, alto: 720, fps: 15, bitrate: 1520640, ajustes: ['--saturation', '0.8'] });
  assert.strictEqual(a[a.indexOf('--libav-format') + 1], 'h264');
  assert.ok(a.includes('--saturation'), 'conserva los ajustes de color del sitio');
  assert.strictEqual(a[a.indexOf('--framerate') + 1], '15');
});

test('ffmpeg numera los cuadros parejos a los fps pedidos y NO usa la hora de llegada', () => {
  const f = argumentosFfmpeg('rtsp://x/y', 15);
  assert.ok(!f.includes('-use_wallclock_as_timestamps'));
  assert.strictEqual(f[f.indexOf('-framerate') + 1], '15');
  assert.ok(f.indexOf('-framerate') < f.indexOf('-i'), '-framerate es de la ENTRADA');
  // La hora la escribe setts por numero de cuadro: con genpts solo, en la Pi
  // real llegaban todos en el instante 0 (0.7.16).
  assert.strictEqual(f[f.indexOf('-bsf:v') + 1], 'setts=ts=N/(15*TB)');
  assert.strictEqual(argumentosFfmpeg('rtsp://x/y', 20)[f.indexOf('-bsf:v') + 1], 'setts=ts=N/(20*TB)');
  assert.strictEqual(f[f.indexOf('-c') + 1], 'copy');
  assert.strictEqual(f[f.length - 1], 'rtsp://x/y');
});

test('caudal parejo: ningun cuadro pesa mas que ~3 promedio y la clave va cada 2 s', () => {
  const a = argumentosCamara({ ancho: 1280, alto: 720, fps: 15, bitrate: 1500000 });
  assert.strictEqual(a[a.indexOf('--libav-video-codec-opts') + 1], 'maxrate=1500000;bufsize=300000;tune=zerolatency;preset=ultrafast');
  assert.strictEqual(a[a.indexOf('--intra') + 1], '30');
  assert.ok(a.indexOf('--libav-video-codec-opts') < a.indexOf('-o'));
});

test('sin caudal parejo (respaldo) queda como antes', () => {
  const a = argumentosCamara({ ancho: 1280, alto: 720, fps: 15, bitrate: 1500000, suave: false });
  assert.ok(!a.includes('--libav-video-codec-opts'));
  assert.strictEqual(a[a.indexOf('--intra') + 1], '15');
  assert.strictEqual(opcionesDeCaudalParejo(1520640, 15), 'maxrate=1520640;bufsize=304128;tune=zerolatency;preset=ultrafast');
});
