// La vista en vivo de la Raspberry: cada cuadro con su hora pareja (14-dic) y
// que siga al reloj real, para que el vivo no se vaya atrasando (23-dic).
const test = require('node:test');
const assert = require('node:assert');
const { argumentosCamara, argumentosFfmpeg, opcionesDeCaudalParejo, horaQueSigueAlReloj } = require('../src/transmision');

test('la camara sigue mandando H.264 crudo (mpegts no llego a publicar en la Pi real)', () => {
  const a = argumentosCamara({ ancho: 1280, alto: 720, fps: 15, bitrate: 1520640, ajustes: ['--saturation', '0.8'] });
  assert.strictEqual(a[a.indexOf('--libav-format') + 1], 'h264');
  assert.ok(a.includes('--saturation'), 'conserva los ajustes de color del sitio');
  assert.strictEqual(a[a.indexOf('--framerate') + 1], '15');
});

test('ffmpeg: la hora sigue al reloj real para que el vivo no se atrase (0.7.25)', () => {
  const f = argumentosFfmpeg('rtsp://x/y', 25);
  assert.ok(f.includes('-use_wallclock_as_timestamps'), 'parte de la hora de llegada');
  assert.ok(f.indexOf('-use_wallclock_as_timestamps') < f.indexOf('-i'), 'es de la ENTRADA');
  assert.strictEqual(f[f.indexOf('-framerate') + 1], '25');
  const bsf = f[f.indexOf('-bsf:v') + 1];
  assert.strictEqual(bsf, horaQueSigueAlReloj(25));
  assert.ok(bsf.startsWith('setts=ts=if(N'));
  assert.ok(!/[^\\],/.test(bsf), 'las comas van escapadas: sin escapar, -bsf las toma como otro filtro');
  assert.ok(bsf.includes('PREV_OUTPTS+0.5*1/(25*TB)'), 'nunca menos de medio cuadro entre dos');
  assert.strictEqual(f[f.indexOf('-c') + 1], 'copy');
  assert.strictEqual(f[f.length - 1], 'rtsp://x/y');
});

test('respaldo: la hora por numero de cuadro, como en 0.7.17-0.7.24', () => {
  const f = argumentosFfmpeg('rtsp://x/y', 15, { horaFija: true });
  assert.ok(!f.includes('-use_wallclock_as_timestamps'));
  assert.ok(f.indexOf('-framerate') < f.indexOf('-i'), '-framerate es de la ENTRADA');
  assert.strictEqual(f[f.indexOf('-bsf:v') + 1], 'setts=ts=N/(15*TB)');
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
