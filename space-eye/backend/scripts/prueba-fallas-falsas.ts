// backend/scripts/prueba-fallas-falsas.ts
//
// Las reglas con las que el servidor deja de creerse un aviso, contra los casos
// REALES de g500 (oct-nov 2026). Las horas van en UTC, como estan en la base.
//
//   npm run prueba:fallas-falsas
//
// No toca la base de datos ni la red: son cuentas puras.
import {
  fueraDeHorario, minutoDelSitio, hhmm, zonaFueContenido, vueltaConContenido, APAGADA_CAMBIOS_FRACCION,
} from '../src/utils/fallasFalsas';

let fallos = 0;
function afirmar(ok: boolean, texto: string) {
  if (!ok) { fallos++; console.log(`  FALLA  ${texto}`); }
  else console.log(`  ok     ${texto}`);
}

const H = { inicio: '06:00', fin: '24:00' };   // el horario de AUTOPISTA
const d = (s: string) => new Date(s);

console.log('Hora del sitio');
afirmar(hhmm(minutoDelSitio(d('2026-11-11T11:11:17Z'))) === '05:11', '11:11 UTC son las 05:11 en Mexico');
afirmar(hhmm(minutoDelSitio(d('2026-11-12T05:30:00Z'))) === '23:30', '05:30 UTC son las 23:30 del dia anterior');

console.log('AUTOPISTA: las «pantalla apagada» de cada manana, antes de las 6');
for (const t of ['2026-11-11T11:11:17Z', '2026-11-08T11:20:00Z', '2026-10-29T10:10:25Z', '2026-10-14T10:43:00Z']) {
  afirmar(fueraDeHorario(d(t), H), `${t} (${hhmm(minutoDelSitio(d(t)))}) queda fuera de 06:00-24:00`);
}

console.log('Lo que SI debe entrar');
// Las de la tarde-noche de AUTOPISTA: dentro del horario, son otra historia.
afirmar(!fueraDeHorario(d('2026-11-04T21:18:00Z'), H), '15:18 entra');
afirmar(!fueraDeHorario(d('2026-11-03T21:47:00Z'), H), '15:47 entra');
afirmar(!fueraDeHorario(d('2026-11-09T01:24:36Z'), H), 'la grua de las 19:24 entra');
afirmar(!fueraDeHorario(d('2026-11-11T12:15:00Z'), H), '06:15 entra');
afirmar(!fueraDeHorario(d('2026-11-11T11:57:00Z'), H), '05:57 entra por la tolerancia (reloj y red)');
afirmar(fueraDeHorario(d('2026-11-11T11:54:00Z'), H), '05:54 ya no');
afirmar(!fueraDeHorario(d('2026-11-12T06:03:00Z'), H), '00:03 entra (fin 24:00 con tolerancia)');
afirmar(fueraDeHorario(d('2026-11-12T06:10:00Z'), H), '00:10 no');

console.log('Horarios que no dejan nada fuera');
afirmar(!fueraDeHorario(d('2026-11-11T09:00:00Z'), { inicio: '00:00', fin: '24:00' }), 'todo el dia');
afirmar(!fueraDeHorario(d('2026-11-11T09:00:00Z'), null), 'sin horario');
afirmar(!fueraDeHorario(d('2026-11-11T09:00:00Z'), undefined), 'sin pantalla');

console.log('Horario que cruza la medianoche (18:00 a 02:00)');
const N = { inicio: '18:00', fin: '02:00' };
afirmar(!fueraDeHorario(d('2026-11-12T07:00:00Z'), N), '01:00 entra');
afirmar(!fueraDeHorario(d('2026-11-12T01:00:00Z'), N), '19:00 entra');
afirmar(fueraDeHorario(d('2026-11-11T18:00:00Z'), N), '12:00 no');

console.log('Gabinetes que se arreglan solos');
// MAGNOCENTRO y PATRIOTISMO, 13-20 oct: 10, 10, 10, 15, 20, 25, 30 min
for (const m of [10, 15, 20, 25, 30]) afirmar(zonaFueContenido('zona_congelada', m), `congelado ${m} min: contenido`);
afirmar(!zonaFueContenido('zona_congelada', 240), 'congelado 4 h: puede ser de verdad');
afirmar(!zonaFueContenido('zona_apagada', 771), 'la grua (12 h 51 min): no se toca');
afirmar(zonaFueContenido('zona_apagada', 12), 'apagado 12 min: contenido');
afirmar(!zonaFueContenido('pantalla_apagada', 10), 'una pantalla entera no es un gabinete (tiene su propia regla)');
afirmar(!zonaFueContenido('zona_congelada', -1), 'sin hora de cierre no se juzga');

// --- Apagones desmentidos por el propio aviso ---------------------------------
//
// Las 17 `pantalla_apagada` de g500 que salieron de la revision por vueltas, con
// el `cambios`/`vistazos` que mando cada equipo y lo que ensena su foto de
// evidencia. Revisadas una por una el 30-nov-2026.
const det = (cambios: number, vistazos: number) => JSON.stringify({
  texto: 'Pantalla apagada en horario', camara: 'OK', cambios, vistazos,
});

// falla, equipo, hora del sitio, cambios, vistazos
const FALSAS: [number, string, string, number, number][] = [
  [900000190, 'AUTOPISTA',   '29-nov 15:19', 13, 14],
  [900000189, 'PATRIOTISMO', '29-nov 15:19', 12, 16],
  [900000185, 'AUTOPISTA',   '23-nov 13:17', 13, 14],  // a mano: «la camara no tenia brillo»
  [900000181, 'AUTOPISTA',   '20-nov 16:06',  9, 15],
  [900000177, 'AUTOPISTA',   '15-nov 15:17', 15, 16],
  [900000176, 'TLALPAN',     '15-nov 09:20', 10, 13],
  [900000156, 'AUTOPISTA',   '04-nov 15:18', 13, 14],  // se dio por apagon real el 11-nov; no lo era
  [900000154, 'AUTOPISTA',   '03-nov 15:47', 13, 14],
  [900000151, 'AUTOPISTA',   '02-nov 14:16', 13, 14],
];

// Las que NO se tocan: las dos reales, y las que quedan por debajo del corte.
const RESPETADAS: [number, string, string, number, number, string][] = [
  [900000174, 'TLALPAN',     '14-nov 08:20',  0, 13, 'APAGADA DE VERDAD (salida de video del VIPLEX)'],
  [900000128, 'PATRIOTISMO', '15-oct 18:36',  9, 17, 'APAGADA DE VERDAD (noche con lluvia)'],
  [900000191, 'TLALPAN',     '30-nov 09:21',  0, 12, 'a mano: «Reflejo del sol»'],
  [900000178, 'TLALPAN',     '18-nov 08:21',  0, 17, ''],
  [900000170, 'PATRIOTISMO', '12-nov 12:18',  3, 17, ''],
  [900000146, 'TLALPAN',     '31-oct 09:17',  5, 15, ''],
  [900000125, 'AUTOPISTA',   '15-oct 05:32',  1, 17, ''],
  [900000108, 'MAGNOCENTRO', '12-oct 16:06',  5, 17, ''],
];

console.log(`Apagones falsos: la vuelta vio cambiar el contenido (tope ${APAGADA_CAMBIOS_FRACCION})`);
for (const [id, eq, cuando, c, v] of FALSAS) {
  afirmar(vueltaConContenido('pantalla_apagada', det(c, v)),
    `${id} ${eq} ${cuando}: ${c}/${v} = ${(c / v).toFixed(2)} -> se rechaza`);
}

console.log('Lo que NO se toca');
for (const [id, eq, cuando, c, v, nota] of RESPETADAS) {
  afirmar(!vueltaConContenido('pantalla_apagada', det(c, v)),
    `${id} ${eq} ${cuando}: ${c}/${v} = ${(c / v).toFixed(2)} -> entra${nota ? `  [${nota}]` : ''}`);
}

console.log('El borde');
// 0.53 es la apagada de verdad de PATRIOTISMO con lluvia; 0.60, la encendida de
// AUTOPISTA. Un vistazo de diferencia: por eso hay una segunda condicion
// (desmentirApagada), que se prueba aparte con npm run prueba:apagada-desmentida.
afirmar(!vueltaConContenido('pantalla_apagada', det(9, 17)), '9 de 17 (0.53) entra: el apagon real mas parecido');
afirmar(vueltaConContenido('pantalla_apagada', det(9, 15)), '9 de 15 (0.60) se rechaza: justo en el tope');
afirmar(!vueltaConContenido('pantalla_apagada', det(8, 15)), '8 de 15 (0.53) entra');

console.log('Lo que esta regla no juzga');
afirmar(!vueltaConContenido('pantalla_apagada', JSON.stringify({ rapido: true, vistazos: 3 })),
  'el aviso rapido no trae cambios: pasa de largo');
afirmar(!vueltaConContenido('pantalla_apagada', JSON.stringify({ vistazos: 3 })), 'sin `cambios` no se juzga');
afirmar(!vueltaConContenido('pantalla_apagada', JSON.stringify({ cambios: 12, vistazos: 0 })),
  'sin vistazos no se juzga');
afirmar(!vueltaConContenido('pantalla_congelada', det(0, 16)), 'una congelada no es una apagada');
afirmar(!vueltaConContenido('zona_apagada', det(13, 14)), 'un gabinete tampoco');
afirmar(!vueltaConContenido('pantalla_apagada', 'esto no es json'), 'un detalle roto no se juzga');
afirmar(!vueltaConContenido('pantalla_apagada', undefined), 'sin detalle no se juzga');
afirmar(!vueltaConContenido('pantalla_apagada', null), 'con detalle nulo tampoco');

console.log(fallos ? `\n${fallos} FALLA(S)` : '\nTodo en orden');
process.exit(fallos ? 1 : 0);
