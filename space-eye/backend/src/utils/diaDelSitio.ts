// backend/src/utils/diaDelSitio.ts
//
// QUE DIA ES HOY, PARA UNA PANTALLA.
//
// El servidor corre en UTC (`docker exec space-eyes-api-1 date`), asi que
// `CURDATE()` cambia de dia a las 18:00 de Mexico. Las pantallas trabajan de
// 06:00 a 24:00: eso deja SEIS HORAS cada tarde -un tercio de la jornada- en
// las que el servidor ya cree que es manana.
//
// Lo que rompia, medido el 30-nov-2026:
//
//   · la foto del dia de un creativo tomada a las 7 de la tarde se archivaba
//     como la foto de manana, y al dia siguiente el COALESCE la conservaba: la
//     tira de dias ensenaba la imagen de la vispera;
//   · `pedirFotoDelDia` buscaba las filas de `CURDATE()` -manana-, no encontraba
//     foto en ninguna y pedia fotos de mas, que son datos moviles del sitio;
//   · los topes diarios (`fotosDeHoy`, `refotosDeHoy`, `alertasDeHoy`) se
//     reiniciaban a las 18:00: seis fotos antes y seis despues;
//   · y las filas se partian en dos. Los agentes que saben contar mandan SU dia
//     -el del sitio, ver `diaDe` en auditoria.controller- y los telefonos no, asi
//     que caian en `CURDATE()`. La foto, que siempre usaba `CURDATE()`, podia
//     acabar en una fila distinta de las apariciones a las que pertenece.
//
// La zona se resuelve con `Intl`, no con `CONVERT_TZ`: las tablas de husos de
// MySQL no siempre estan cargadas, y esto ademas se puede probar sin base
// (`npm run prueba:dia-del-sitio`). El horario de verano sale gratis: lo sabe
// `Intl`, no nosotros.
//
// COMO SE USA, Y ES LO UNICO QUE HAY QUE ACORDARSE:
//
//   · columna DATE (`device_creative_dias.dia`)  -> `diaDelSitio()`, la cadena.
//   · columna DATETIME (`taken_at`, `created_at`) -> `desdeElDiaDelSitio()`, el
//     instante. Comparar un DATETIME contra la CADENA '2026-11-30' seria
//     compararlo contra las 00:00 UTC, o sea las 6 de la tarde del dia ANTERIOR
//     en Mexico: el mismo error con otra cara.
import { ZONA_SITIO } from './fallasFalsas';

export { ZONA_SITIO };

/** El dia del sitio, 'YYYY-MM-DD'. Para las columnas DATE. */
export function diaDelSitio(ahora: Date = new Date(), zona = ZONA_SITIO): string {
  // 'en-CA' da ISO (2026-11-30) sin tener que recomponer las partes a mano.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(ahora);
}

/** El dia del sitio hace `atras` dias, 'YYYY-MM-DD'. */
export function diaDelSitioMenos(atras: number, ahora: Date = new Date(), zona = ZONA_SITIO): string {
  return diaDelSitio(new Date(ahora.getTime() - atras * 86_400_000), zona);
}

/**
 * El instante en que empezo el dia del sitio. Para comparar DATETIME.
 *
 * Se calcula buscando el desfase de la zona en ese momento y restandoselo a la
 * medianoche nominal. Dos pasadas porque el desfase que importa es el del
 * resultado, no el de ahora: la noche en que cambia el horario de verano, el
 * primero puede ser el equivocado.
 */
export function desdeElDiaDelSitio(ahora: Date = new Date(), zona = ZONA_SITIO): Date {
  const dia = diaDelSitio(ahora, zona);
  // Se RESTA: en Mexico el desfase es -6 h, y su medianoche son las 06:00 UTC.
  let t = Date.parse(`${dia}T00:00:00Z`) - desfaseMs(ahora, zona);
  t = Date.parse(`${dia}T00:00:00Z`) - desfaseMs(new Date(t), zona);
  return new Date(t);
}

/** El instante en que empezo el dia del sitio hace `atras` dias. */
export function desdeElDiaDelSitioMenos(atras: number, ahora: Date = new Date(), zona = ZONA_SITIO): Date {
  const d = desdeElDiaDelSitio(ahora, zona);
  // Por los dias de 23 y 25 horas: se retrocede y se vuelve a cuadrar.
  return desdeElDiaDelSitio(new Date(d.getTime() - atras * 86_400_000 + 12 * 3_600_000), zona);
}

/** Cuanto hay que SUMARLE a UTC para tener la hora de la zona, en milisegundos. */
function desfaseMs(cuando: Date, zona: string): number {
  const p = new Intl.DateTimeFormat('en-GB', {
    timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(cuando);
  const v = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  const local = Date.UTC(v('year'), v('month') - 1, v('day'), v('hour'), v('minute'), v('second'));
  // Al segundo: los husos reales no tienen fracciones de segundo.
  return local - Math.floor(cuando.getTime() / 1000) * 1000;
}
