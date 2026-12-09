// La vista en vivo de la Module 3 tiene que usar el sensor completo, como la foto.
const test = require('node:test');
const assert = require('node:assert');
const { argumentosDeModoVideo } = require('../src/camara');

test('la Module 3 (normal y NoIR) transmite con el sensor completo', () => {
  assert.deepStrictEqual(argumentosDeModoVideo('imx708'), ['--mode', '2304:1296:10:P']);
  assert.deepStrictEqual(argumentosDeModoVideo('imx708_noir'), ['--mode', '2304:1296:10:P']);
  assert.deepStrictEqual(argumentosDeModoVideo('imx708_wide_noir'), ['--mode', '2304:1296:10:P']);
});

test('otro sensor, o ninguno, deja elegir a libcamera', () => {
  assert.deepStrictEqual(argumentosDeModoVideo('imx219'), []);
  assert.deepStrictEqual(argumentosDeModoVideo(null), []);
});
