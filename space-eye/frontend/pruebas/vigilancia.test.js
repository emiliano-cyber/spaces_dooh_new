// Quien puede vigilar que, segun el agente que corre el equipo.   node --test "frontend/pruebas/*.test.js"
//
// Esto esta aqui porque el mismo portero se equivoco DOS veces, y las dos en
// silencio: el interruptor salia gris y nadie sabia que el equipo si sabia.
//
//   · REVOLUCION 267 (PC): «este equipo no sabe vigilar su pantalla». Cierto a
//     medias. La PC no reconoce creativos por si misma, pero desde la
//     migracion 034 los cataloga el SERVIDOR con las fotos que ese equipo ya
//     sube. El candado apagaba tambien esa mitad, que no necesita al agente,
//     y el sitio se quedaba sin catalogo por nada.
//   · Las Raspberry: «la Raspberry todavia no la tiene», cuando `monitor.py`
//     -el port del Monitor.kt del telefono- vigila fallas desde la 0.7.0.
//
// La regla que sale de las dos: el portero mira la VERSION, no la familia, y
// hay DOS preguntas, no una. Misma leccion que `sinVistaEnVivo` en el panel.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// El panel no es un modulo: se carga como lo cargaria el navegador, con lo
// minimo simulado para que el componente se pueda construir.
const codigo = fs.readFileSync(
  path.join(__dirname, '..', 'src', 'js', 'pages', 'device-detail.js'), 'utf8');
const ctx = {
  location: { pathname: '/device-detail.html', hash: '', search: '' },
  history: { replaceState() {} },
  document: { getElementById: () => null, addEventListener() {} },
  localStorage: { getItem: () => null, setItem() {} },
  API: {}, requireAuth() {}, Alpine: { data() {}, start() {} },
  fetch: () => Promise.reject(new Error('sin red')),
  setInterval: () => 0, clearInterval() {}, setTimeout: () => 0,
  console,
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(codigo, ctx);

const panel = (app_version) => {
  const c = ctx.deviceDetail();
  c.device = app_version === null ? null : { app_version };
  return c;
};

// [version, vigila fallas, puede catalogar creativos, que equipo es]
const CASOS = [
  ['0.15.0', true, true, 'celular con la app que vigila'],
  ['0.16.24', true, true, 'celular al dia'],
  ['1.0.0', true, true, 'celular 1.x: mayor > 0 basta'],
  ['0.14.0', false, false, 'celular viejo: no sabe ninguna de las dos'],
  ['0.9.1', false, false, 'celular muy viejo'],

  ['pi-agent 0.7.0', true, true, 'Raspberry desde la que vigila (monitor.py)'],
  ['pi-agent 0.7.12', true, true, 'Raspberry al dia'],
  ['pi-agent 0.6.0', false, false, 'Raspberry anterior a monitor.py'],

  ['pc-agent 1.6.0', false, true, 'PC al dia: cataloga el servidor, fallas no'],
  ['pc-agent 1.2.0', false, true, 'PC publicada hoy: igual cataloga el servidor'],
  ['pc-agent 1.0.0', false, true, 'PC vieja: el catalogo nunca dependio de ella'],

  ['', false, false, 'equipo sin version declarada'],
  [null, false, false, 'equipo sin version'],
  ['loquesea', false, false, 'version ilegible'],
];

for (const [v, fallas, creativos, que] of CASOS) {
  test(`${String(v) || '(vacio)'} — ${que}`, () => {
    const c = panel(v);
    assert.strictEqual(c.vigilaFallas(), fallas, 'vigilancia de fallas');
    assert.strictEqual(c.sabeVigilar(), creativos, 'catalogo de creativos');
  });
}

test('en una PC se ofrece el catalogo, nunca la vigilancia de fallas', () => {
  const c = panel('pc-agent 1.6.0');
  // Es la combinacion con la que el panel decide ensenar «aqui cataloga el
  // servidor» en vez de «este equipo no sabe vigilar». Si algun dia las dos
  // dieran lo mismo, el aviso volveria a mentir.
  assert.ok(c.sabeVigilar() && !c.vigilaFallas());
});

test('una PC nunca puede encender la vigilancia de fallas, suba la version que suba', () => {
  for (const v of ['pc-agent 1.0.0', 'pc-agent 1.6.0', 'pc-agent 2.0.0', 'pc-agent 9.9.9']) {
    assert.strictEqual(panel(v).vigilaFallas(), false, v);
  }
});

test('la familia se lee de la version, no al reves', () => {
  // Un equipo que se anuncia raro no debe colarse como celular moderno.
  assert.strictEqual(panel('pc-agent v1.6.0').sabeVigilar(), true, 'con la v delante');
  assert.strictEqual(panel('PI-AGENT 0.7.1').vigilaFallas(), true, 'en mayusculas');
  assert.strictEqual(panel('  0.15.2  ').vigilaFallas(), true, 'con espacios');
});
