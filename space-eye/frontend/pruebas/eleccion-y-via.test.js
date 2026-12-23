// Elegir varias fotos y borrarlas, y la via del tablero que se recuerda.
//   node --test "frontend/pruebas/*.test.js"
//
// Las dos cosas se pidieron el 17-dic y las dos son de las que no se notan en
// una revision rapida:
//
//   · El tablero abria SIEMPRE en «Todos». Quien sale a levantar equipos
//     caidos volvia a elegir «Sin conexion» cada vez que entraba o volvia de
//     la ficha de un equipo.
//   · En la galeria se podian elegir varias fotos, pero solo para bajarlas en
//     un zip; borrar seguia siendo la papelera foto por foto.
//
// Lo que se fija aqui: que una preferencia guardada NUNCA deje el tablero sin
// equipos y sin pestana encendida, y que un borrado a medias no mienta — lo
// que no se pudo borrar se queda elegido, para que el segundo intento sea
// volver a pulsar el mismo boton.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// El panel no es un modulo: se carga como lo cargaria el navegador, con lo
// minimo simulado para que el componente se pueda construir.
function cargar(archivo, extra = {}) {
  const codigo = fs.readFileSync(
    path.join(__dirname, '..', 'src', 'js', 'pages', archivo), 'utf8');
  const ctx = {
    location: { pathname: '/' + archivo.replace('.js', '.html'), hash: '', search: '' },
    history: { replaceState() {} },
    document: { getElementById: () => null, addEventListener() {} },
    localStorage: { getItem: () => null, setItem() {} },
    URLSearchParams,
    API: {}, requireAuth: () => true, Alpine: { data() {}, start() {} },
    dashboardSocket: { connect() {}, on() {} },
    fetch: () => Promise.reject(new Error('sin red')),
    setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
    console,
    ...extra,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(codigo, ctx);
  return ctx;
}

// ─── La galeria: elegir varias y borrarlas ─────────────────────────────────

const FOTO = (id) => ({ id, device_name: 'Reforma 222', taken_at: '2026-12-17T10:00:00Z' });

function galeria({ borra = async () => {}, dice = true } = {}) {
  const ctx = cargar('gallery.js');
  ctx.API.delete = borra;
  // El componente pregunta con `window.confirmar`, y en esta caja
  // `window` es el propio contexto.
  ctx.confirmar = async () => dice;
  const g = ctx.gallery();
  g.photos = [FOTO(1), FOTO(2), FOTO(3)];
  g.loadPhotos = async () => { g.recargo = (g.recargo || 0) + 1; };
  g.avisos = [];
  g.showToast = (msg, tipo) => g.avisos.push([tipo, msg]);
  return g;
}

test('elegir una foto la añade, y volver a pulsarla la quita', () => {
  const g = galeria();
  assert.strictEqual(g.cuantasElegidas, 0);
  g.alternarElegida(2);
  assert.strictEqual(g.cuantasElegidas, 1);
  g.alternarElegida(2);
  assert.strictEqual(g.cuantasElegidas, 0);
});

test('«elegir las de esta pagina» las elige, y si ya estan todas las quita', () => {
  const g = galeria();
  g.elegirPagina();
  assert.strictEqual(g.cuantasElegidas, 3);
  assert.strictEqual(g.todaLaPagina, true);
  g.elegirPagina();
  assert.strictEqual(g.cuantasElegidas, 0);
});

test('sin fotos en la pagina, «toda la pagina» es falso (si no, el boton mentiria)', () => {
  const g = galeria();
  g.photos = [];
  assert.strictEqual(g.todaLaPagina, false);
});

test('la eleccion NO se pierde al pasar de pagina', () => {
  const g = galeria();
  g.alternarElegida(1);
  g.photos = [FOTO(4), FOTO(5)]; // otra pagina
  assert.strictEqual(g.cuantasElegidas, 1);
  assert.strictEqual(g.todaLaPagina, false);
});

test('borrar las elegidas las borra todas y lo dice', async () => {
  const pedidos = [];
  const g = galeria({ borra: async (url) => { pedidos.push(url); } });
  g.elegirPagina();
  await g.borrarElegidas();
  assert.deepStrictEqual(pedidos, ['/api/photos/1', '/api/photos/2', '/api/photos/3']);
  assert.strictEqual(g.cuantasElegidas, 0);
  assert.deepStrictEqual(g.avisos, [['success', 'Se eliminaron 3 fotografías']]);
  assert.strictEqual(g.recargo, 1); // la pagina se rellena con las que siguen
});

test('una sola elegida se dice en singular', async () => {
  const g = galeria();
  g.alternarElegida(2);
  await g.borrarElegidas();
  assert.deepStrictEqual(g.avisos, [['success', 'Se eliminó 1 fotografía']]);
});

test('lo que no se pudo borrar SE QUEDA ELEGIDO, y se dice cuantas fueron', async () => {
  // El caso que importa: si las fallidas se quitaran de la seleccion, el
  // segundo intento seria buscar a mano cuales no se habian ido.
  const g = galeria({
    borra: async (url) => { if (url.endsWith('/2')) throw new Error('403'); },
  });
  g.elegirPagina();
  await g.borrarElegidas();
  assert.strictEqual(g.cuantasElegidas, 1);
  assert.strictEqual(g.elegidas[2], true);
  assert.deepStrictEqual(g.avisos, [
    ['info', 'Se eliminaron 2; 1 no se pudieron eliminar y siguen elegidas'],
  ]);
  // Las que si se fueron salen de la rejilla; la que no, se queda.
  assert.deepStrictEqual(g.photos.map((p) => p.id), [2]);
});

test('si no se pudo borrar ninguna, no se dice que se borro nada', async () => {
  const g = galeria({ borra: async () => { throw new Error('sin red'); } });
  g.elegirPagina();
  await g.borrarElegidas();
  assert.strictEqual(g.cuantasElegidas, 3);
  assert.deepStrictEqual(g.avisos, [
    ['error', 'No se pudo eliminar ninguna de las fotografías elegidas'],
  ]);
  assert.strictEqual(g.recargo, undefined); // nada cambio: no hay que recargar
});

test('sin nada elegido el boton no pide nada', async () => {
  const pedidos = [];
  const g = galeria({ borra: async (url) => { pedidos.push(url); } });
  await g.borrarElegidas();
  assert.deepStrictEqual(pedidos, []);
  assert.deepStrictEqual(g.avisos, []);
});

test('si se dice que no en la pregunta, no se borra nada', async () => {
  const pedidos = [];
  const g = galeria({ borra: async (url) => { pedidos.push(url); }, dice: false });
  g.elegirPagina();
  await g.borrarElegidas();
  assert.deepStrictEqual(pedidos, []);
  assert.strictEqual(g.cuantasElegidas, 3);
});

test('borrar una sola foto tambien la saca de la eleccion', async () => {
  const g = galeria();
  g.alternarElegida(1);
  await g.deletePhoto(1);
  assert.strictEqual(g.cuantasElegidas, 0);
});

// ─── El tablero: la via que se recuerda ────────────────────────────────────

function tablero(guardado) {
  const escrito = [];
  const ctx = cargar('dashboard.js', {
    localStorage: {
      getItem: (k) => (k === 'se:tablero-via' ? guardado : null),
      setItem: (k, v) => escrito.push([k, v]),
    },
  });
  const d = ctx.dashboard();
  d.loadDevices = async () => {};
  d.loadFallas = () => {};
  return { d, escrito };
}

test('sin nada guardado el tablero abre en «Todos»', async () => {
  const { d } = tablero(null);
  await d.init();
  assert.strictEqual(d.filter, 'all');
});

test('la via guardada se respeta al entrar', async () => {
  for (const via of ['all', 'online', 'offline', 'maintenance']) {
    const { d } = tablero(via);
    await d.init();
    assert.strictEqual(d.filter, via);
  }
});

test('una via que ya no existe no deja el tablero sin pestana encendida', async () => {
  // Si manana se quita «maintenance», quien la tenia guardada abre en «Todos»
  // y no en una lista vacia con los cuatro botones apagados.
  for (const basura of ['bateria', '', '{json', null, 'ONLINE']) {
    const { d } = tablero(basura);
    await d.init();
    assert.strictEqual(d.filter, 'all', `con ${JSON.stringify(basura)}`);
  }
});

test('elegir una via la guarda', () => {
  const { d, escrito } = tablero(null);
  d.elegirVia('offline');
  assert.strictEqual(d.filter, 'offline');
  assert.deepStrictEqual(escrito, [['se:tablero-via', 'offline']]);
});
