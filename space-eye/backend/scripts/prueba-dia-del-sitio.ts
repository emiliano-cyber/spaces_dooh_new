// backend/scripts/prueba-dia-del-sitio.ts
//
// Que dia es hoy para una pantalla. El servidor corre en UTC y las pantallas
// trabajan hasta la medianoche de Mexico: entre las 18:00 y las 24:00 -seis
// horas de cada jornada- `CURDATE()` ya era el dia siguiente.
//
//   npm run prueba:dia-del-sitio
//
// No toca la base ni la red: son cuentas puras.
import {
  diaDelSitio, diaDelSitioMenos, desdeElDiaDelSitio, desdeElDiaDelSitioMenos, ZONA_SITIO,
} from '../src/utils/diaDelSitio';

let fallos = 0;
function afirmar(ok: boolean, texto: string, extra = '') {
  if (!ok) { fallos++; console.log(`  FALLA  ${texto}  ${extra}`); }
  else console.log(`  ok     ${texto}`);
}
const d = (s: string) => new Date(s);
const iso = (x: Date) => x.toISOString();

console.log(`La zona del sitio es ${ZONA_SITIO}`);

console.log('\nLas seis horas de la tarde que el servidor daba por el dia siguiente');
// El caso medido el 30-nov-2026: MySQL decia CURDATE() = 2026-12-01 y en la
// pantalla eran las 6:18 de la tarde del 30.
afirmar(diaDelSitio(d('2026-12-01T00:18:45Z')) === '2026-11-30',
  '00:18 UTC es todavia el 30 de noviembre en la pantalla', diaDelSitio(d('2026-12-01T00:18:45Z')));
afirmar(diaDelSitio(d('2026-11-30T23:59:00Z')) === '2026-11-30', '23:59 UTC sigue siendo el 30 (17:59 local)');
afirmar(diaDelSitio(d('2026-12-01T05:59:00Z')) === '2026-11-30', '05:59 UTC del 1 es el 30 a las 23:59');
afirmar(diaDelSitio(d('2026-12-01T06:00:00Z')) === '2026-12-01', '06:00 UTC ya es el 1: ahi cambia el dia de verdad');

console.log('\nLa madrugada, que es el otro lado del mismo error');
afirmar(diaDelSitio(d('2026-11-30T05:00:00Z')) === '2026-11-29', '05:00 UTC es la noche del 29');
afirmar(diaDelSitio(d('2026-11-30T12:00:00Z')) === '2026-11-30', 'mediodia UTC son las 6 de la manana del 30');

console.log('\nEl instante en que empieza el dia del sitio (para comparar DATETIME)');
// Invierno: Mexico va en UTC-6, asi que su medianoche son las 06:00 UTC.
afirmar(iso(desdeElDiaDelSitio(d('2026-12-01T00:18:45Z'))) === '2026-11-30T06:00:00.000Z',
  'el dia del 30 de noviembre empezo a las 06:00 UTC', iso(desdeElDiaDelSitio(d('2026-12-01T00:18:45Z'))));
afirmar(iso(desdeElDiaDelSitio(d('2026-11-30T12:00:00Z'))) === '2026-11-30T06:00:00.000Z',
  'a mediodia UTC, el mismo instante de arranque');
// Y lo que NO hay que hacer: comparar un DATETIME contra la cadena del dia.
// '2026-11-30' leido como UTC son las 6 de la tarde del 29 en Mexico.
afirmar(Date.parse('2026-11-30T00:00:00Z') < desdeElDiaDelSitio(d('2026-12-01T00:18:45Z')).getTime(),
  'la CADENA del dia cae ANTES del arranque real: por eso los DATETIME van con el instante');

console.log('\nHorario de verano (Mexico lo dejo en 2022, pero la regla no lo sabe)');
// Si algun dia vuelve, o si otro sitio usa otra zona, esto es lo que tiene que
// seguir cumpliendose: el arranque del dia es medianoche LOCAL, no una resta fija.
const zonaConVerano = 'America/Denver';
afirmar(diaDelSitio(d('2026-07-15T05:00:00Z'), zonaConVerano) === '2026-07-14',
  'en verano, 05:00 UTC es todavia el 14 en Denver (UTC-6)');
afirmar(iso(desdeElDiaDelSitio(d('2026-07-15T12:00:00Z'), zonaConVerano)) === '2026-07-15T06:00:00.000Z',
  'y su dia arranca a las 06:00 UTC', iso(desdeElDiaDelSitio(d('2026-07-15T12:00:00Z'), zonaConVerano)));
afirmar(iso(desdeElDiaDelSitio(d('2026-01-15T12:00:00Z'), zonaConVerano)) === '2026-01-15T07:00:00.000Z',
  'en invierno arranca a las 07:00 UTC (UTC-7): no es una resta fija',
  iso(desdeElDiaDelSitio(d('2026-01-15T12:00:00Z'), zonaConVerano)));

console.log('\nDias hacia atras');
afirmar(diaDelSitioMenos(13, d('2026-12-01T00:18:45Z')) === '2026-11-17',
  'la tira de 14 dias del 30 de noviembre empieza el 17', diaDelSitioMenos(13, d('2026-12-01T00:18:45Z')));
afirmar(diaDelSitioMenos(0, d('2026-12-01T00:18:45Z')) === '2026-11-30', 'cero dias atras es hoy');
afirmar(iso(desdeElDiaDelSitioMenos(6, d('2026-12-01T00:18:45Z'))) === '2026-11-24T06:00:00.000Z',
  'la semana arranca el 24 a las 06:00 UTC', iso(desdeElDiaDelSitioMenos(6, d('2026-12-01T00:18:45Z'))));
// En una zona con verano, retroceder una semana cruza el cambio de hora y el
// arranque tiene que recalcularse, no arrastrarse.
afirmar(iso(desdeElDiaDelSitioMenos(6, d('2026-03-12T12:00:00Z'), zonaConVerano)) === '2026-03-06T07:00:00.000Z',
  'cruzando el cambio de hora, el arranque se vuelve a cuadrar',
  iso(desdeElDiaDelSitioMenos(6, d('2026-03-12T12:00:00Z'), zonaConVerano)));

console.log('\nEl dia de hoy, de verdad');
const hoy = diaDelSitio();
afirmar(/^\d{4}-\d{2}-\d{2}$/.test(hoy), `tiene forma de dia: ${hoy}`);
afirmar(desdeElDiaDelSitio().getTime() <= Date.now(), 'el dia de hoy ya empezo');
afirmar(Date.now() - desdeElDiaDelSitio().getTime() < 25 * 3_600_000, 'y empezo hace menos de 25 h');

console.log(fallos ? `\n${fallos} FALLA(S)` : '\nTodo en orden');
process.exit(fallos ? 1 : 0);
