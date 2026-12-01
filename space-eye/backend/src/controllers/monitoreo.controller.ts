// backend/src/controllers/monitoreo.controller.ts
//
// Monitoreo de la pantalla: el equipo la vigila por si mismo y solo avisa cuando
// algo cambia de estado.
//
//   Camara -> analisis en el equipo -> todo bien -> nada (un resumen de cientos
//                                                    de bytes en el latido)
//                                   -> falla confirmada en varias vueltas ->
//                                      alerta + UNA foto de evidencia
//                                   -> falla que se arreglo -> recuperacion + foto
//
// Aqui se guarda la configuracion de cada pantalla (esquinas, gabinetes,
// horario), se reciben las alertas y se lleva el historial. La deteccion vive en
// el equipo (android/.../pantalla/): ver SaludAnalisis.kt para que detecta y como.
import { Request, Response } from 'express';
import { z } from 'zod';
import { pool } from '../config/database';
import { redis } from '../config/redis';
import { uploadPhoto } from '../services/photoStorage.service';
import { firmar } from '../utils/firmaArchivos';
import { configDe as configCreativos, fotosDeHoy as fotosCreativosDeHoy } from './creativos.controller';
import { encuadreDe } from './dashboard.controller';
import { horarioParaElReloj } from '../utils/relojEquipo';
import {
  fueraDeHorario, minutoDelSitio, hhmm, zonaFueContenido, vueltaConContenido,
  ZONAS_PARA_DUDAR, ZONAS_DIAS, CONFIRMACIONES_TOPE, APAGADA_CAMBIOS_FRACCION,
} from '../utils/fallasFalsas';
import { desdeElDiaDelSitio } from '../utils/diaDelSitio';
import { campanasDelEquipo } from './campanasSpaceos.controller';
import { equipoAjeno } from '../utils/dueno';
import { ordenarEquipo } from '../utils/espejo';

/** Una falla descartada a mano no vuelve a sonar en este plazo. */
const SILENCIO_DIAS = 7;

// --- Camara movida: lo que el servidor NO se cree ------------------------------
//
// La camara se juzga comparando lo FIJO de alrededor de la pantalla -el poste,
// el edificio- contra unas referencias guardadas. Si la pantalla llena casi toda
// la foto no queda nada afuera, y los agentes viejos caian entonces en comparar
// la foto ENTERA: el anuncio cambia por definicion, asi que de noche -cuando lo
// unico que brilla es la pantalla- la escena "se movia" sola. Le paso a TLALPAN
// las noches del 24, 25 y 26 de oct de 2026: tres "camara movida" seguidas,
// todas recuperadas solas a las 8:15 de la manana con la luz del dia, y en sus
// propias fotos de evidencia la pantalla se ve encendida y funcionando.
//
// El agente ya esta arreglado (RevisionCamara.kt y pi-agent/vision), pero el
// arreglo solo llega cuando el equipo se actualiza, y las APK ya estan en la
// calle. Por eso el filtro vive TAMBIEN aqui: el servidor sabe donde se marco la
// pantalla, asi que puede medir lo mismo sin preguntarle a nadie.

/** Si la pantalla ocupa mas que esto de la foto, afuera no queda con que juzgar. */
const CAMARA_SIN_AFUERA = 0.8;
/**
 * Una camara movida NO se arregla sola: la mueve el viento o un golpe, y sigue
 * movida hasta que alguien va. Un episodio que el propio equipo cierra en menos
 * de esto es, por definicion, otra cosa (la luz, casi siempre).
 */
const FALSA_HORAS = 18;
/** Episodios asi antes de dejar de creerle la camara a ese equipo, y por cuanto. */
const FALSAS_PARA_CALLAR = 2;
const FALSAS_DIAS = 30;

// --- Pantalla apagada: separar el apagon del anuncio oscuro ---------------------
//
// El aviso rapido (023) da la pantalla por apagada cuando en tres vistazos
// seguidos -unos 45 s- se ve oscura o LISA y lo de alrededor no. Eso atrapa un
// apagon en menos de un minuto, que es justo lo que hace falta. Pero un anuncio
// de fondo plano -un fundido a negro, una marca sobre color liso- se ve
// exactamente igual durante esos 45 s, y de ahi salen casi todas las falsas.
//
// El equipo no puede distinguirlos mirando solo ese rato. El servidor si, con
// algo que el equipo no tiene: el HISTORIAL. Un apagon de verdad no se arregla
// solo; espera a que alguien vaya. Un anuncio oscuro "se recupera" en cuanto
// entra el siguiente anuncio, o sea en minutos.
//
// De ahi dos cosas, y ninguna necesita tocar los equipos:
//
//   1. El episodio que el propio equipo cierra en minutos queda anotado como lo
//      que fue, para que el historial no parezca una pantalla que se apaga seis
//      veces al dia.
//   2. Si a un sitio le pasa varias veces en una semana, sus anuncios enganan al
//      aviso rapido: se le APAGA el aviso rapido a ese equipo. La revision de
//      siempre -dos vueltas seguidas, minutos u horas segun la frecuencia- sigue
//      cazando el apagon de verdad; solo deja de gritar a los 45 s. Es una
//      columna de `devices`, asi que el cambio llega al equipo en su siguiente
//      vuelta sin que nadie instale nada.

/** Por debajo de esto, lo que se apago y volvio solo era contenido, no un apagon. */
const APAGADA_FALSA_MIN = 20;
/** Episodios asi en la ventana antes de dejar de confiar en el aviso rapido. */
const APAGADAS_PARA_DUDAR = 3;
const APAGADAS_DIAS = 7;

/**
 * Se acaba de cerrar un `pantalla_apagada` que duro poco. Lo anota y, si ya van
 * varios, le quita el aviso rapido a ese equipo.
 */
async function revisarApagadaCorta(deviceId: number, fallaId: number, minutos: number) {
  const nota = `Duro ${minutos} min y el equipo la dio por recuperada solo: no fue un apagon, `
    + 'sino contenido oscuro o liso que al aviso rapido se le parece.';
  await pool.query(`UPDATE pantalla_fallas SET nota = ?, cerrada_por = 'servidor' WHERE id = ?`,
    [nota, fallaId]).catch(() => null);

  // Solo las CORTAS, que son de las que habla esta regla. Antes contaba todas
  // las que cerro el servidor, y desde que `desmentirApagada` cierra tambien las
  // que duraron horas, eso apagaria el aviso rapido con pruebas de otro
  // detector: el rapido mira foto por foto y no tiene nada que ver con la vuelta
  // que se deslumbro.
  const [f] = await pool.query<any[]>(
    `SELECT COUNT(*) n FROM pantalla_fallas
      WHERE device_id = ? AND tipo = 'pantalla_apagada' AND cerrada_por = 'servidor'
        AND recuperada_en >= NOW() - INTERVAL ? DAY
        AND TIMESTAMPDIFF(MINUTE, detectada_en, recuperada_en) < ?`,
    [deviceId, APAGADAS_DIAS, APAGADA_FALSA_MIN]);
  const n = Number((f as any[])[0]?.n || 0);
  if (n < APAGADAS_PARA_DUDAR) return;

  const [d] = await pool.query<any[]>(`SELECT salud_aviso_rapido FROM devices WHERE id = ?`, [deviceId]);
  const rapido = (d as any[])[0]?.salud_aviso_rapido;
  if (rapido === 0) return; // ya estaba apagado: no se repite el aviso
  await pool.query(`UPDATE devices SET salud_aviso_rapido = FALSE WHERE id = ?`, [deviceId]);
  await pool.query(
    // 'warning' y no 'warn': el ENUM de la columna solo acepta debug, info,
    // warning, error y critical. Con 'warn' el insert falla, y como va con
    // `.catch`, fallaba EN SILENCIO: el aviso rapido se apagaba y en la bitacora
    // no quedaba nada que lo explicara. Salio al simularlo.
    `INSERT INTO device_logs (device_id, level, category, message) VALUES (?, 'warning', 'pantalla', ?)`,
    [deviceId, `Aviso rapido de pantalla apagada APAGADO: ${n} falsas en ${APAGADAS_DIAS} dias. `
      + 'Los anuncios de este sitio se le parecen a una pantalla apagada. La revision de siempre sigue activa.']
  ).catch(() => null);
}

/**
 * Se acaba de cerrar una falla de gabinete que duro poco: era contenido (ver
 * `fallasFalsas.ts`). La anota y, si ya van varias en la semana, le pide a ese
 * equipo una confirmacion mas antes de avisar. `salud_confirmaciones` viaja en
 * su configuracion, asi que el cambio llega sin instalar nada. No se apaga la
 * vigilancia de gabinetes: solo se le exige que la falla aguante una vuelta mas,
 * y lo que el anuncio fingia en 10 minutos ya no alcanza.
 */
async function revisarZonaCorta(deviceId: number, fallaId: number, minutos: number) {
  const nota = `Duro ${minutos} min y el equipo la dio por recuperada solo: un gabinete que falla `
    + 'no se arregla sin un tecnico, asi que era el contenido (una parte del anuncio que no cambia).';
  await pool.query(`UPDATE pantalla_fallas SET nota = ?, cerrada_por = 'servidor' WHERE id = ?`,
    [nota, fallaId]).catch(() => null);

  const [f] = await pool.query<any[]>(
    `SELECT COUNT(*) n FROM pantalla_fallas
      WHERE device_id = ? AND tipo IN ('zona_apagada', 'zona_congelada') AND cerrada_por = 'servidor'
        AND recuperada_en >= NOW() - INTERVAL ? DAY`, [deviceId, ZONAS_DIAS]);
  const n = Number((f as any[])[0]?.n || 0);
  // Cada ZONAS_PARA_DUDAR episodios, un escalon: si con una confirmacion mas
  // siguen saliendo, se sube otra, hasta el tope.
  if (n < ZONAS_PARA_DUDAR || n % ZONAS_PARA_DUDAR !== 0) return;

  const [r] = await pool.query<any>(
    `UPDATE devices SET salud_confirmaciones = COALESCE(salud_confirmaciones, 2) + 1
      WHERE id = ? AND COALESCE(salud_confirmaciones, 2) < ?`, [deviceId, CONFIRMACIONES_TOPE]);
  if (!(r as any).affectedRows) return;
  const [d] = await pool.query<any[]>(`SELECT salud_confirmaciones c FROM devices WHERE id = ?`, [deviceId]);
  const c = Number((d as any[])[0]?.c);
  await pool.query(
    `INSERT INTO device_logs (device_id, level, category, message) VALUES (?, 'warning', 'pantalla', ?)`,
    [deviceId, `Fallas de gabinete: ahora se piden ${c} vueltas seguidas para avisar. Van ${n} en `
      + `${ZONAS_DIAS} dias que el equipo dio por recuperadas solo en minutos: los anuncios de este sitio `
      + 'tienen partes fijas que se le parecen a un gabinete congelado.']
  ).catch(() => null);
}

/**
 * Un aviso llego con hora de fuera del horario de la pantalla: el reloj del
 * equipo no es el del sitio (ver `fallasFalsas.ts`). Se dice en la bitacora UNA
 * vez al dia, porque es lo unico que puede arreglarlo: alguien tiene que ponerle
 * al telefono la zona horaria de Ciudad de Mexico y la hora automatica.
 */
async function anotarRelojDelSitio(deviceId: number, tipo: string, cuando: Date, horario: any) {
  const [y] = await pool.query<any[]>(
    `SELECT 1 FROM device_logs WHERE device_id = ? AND category = 'reloj'
       AND created_at >= NOW() - INTERVAL 20 HOUR LIMIT 1`, [deviceId]).catch(() => [[]] as any);
  if ((y as any[]).length) return;
  await pool.query(
    `INSERT INTO device_logs (device_id, level, category, message) VALUES (?, 'warning', 'reloj', ?)`,
    [deviceId, `Aviso «${NOMBRES[tipo] ?? tipo}» de las ${hhmm(minutoDelSitio(cuando))} (hora de Mexico), `
      + `fuera del horario de la pantalla (${horario?.inicio ?? '06:00'} a ${horario?.fin ?? '24:00'}). `
      + 'No se registro: el equipo vigila con un reloj que no es el del sitio. Hay que ponerle la zona '
      + 'horaria de Ciudad de Mexico y la hora automatica.']
  ).catch(() => null);
}

/** Cuanto de la foto ocupa la pantalla marcada (formula del cordon). */
export function areaDeLaPantalla(esquinas: [number, number][]): number {
  return Math.abs(esquinas.reduce((suma, [x1, y1], i) => {
    const [x2, y2] = esquinas[(i + 1) % esquinas.length];
    return suma + x1 * y2 - x2 * y1;
  }, 0)) / 2;
}

/**
 * Por que no creerle a este equipo que su camara se movio, o null si si se le
 * cree. El texto se guarda como nota de la falla: quien la vea en el historial
 * tiene que poder saber quien la descarto y con que argumento.
 */
async function porQueNoSeCree(deviceId: number, pantalla: any): Promise<string | null> {
  const esquinas = pantalla?.esquinas;
  if (Array.isArray(esquinas) && esquinas.length === 4) {
    const area = areaDeLaPantalla(esquinas as [number, number][]);
    if (area > CAMARA_SIN_AFUERA) {
      return `La pantalla ocupa el ${Math.round(area * 100)}% de la foto: afuera no queda nada fijo `
        + 'con que juzgar la camara, asi que este aviso no se sostiene.';
    }
  }
  // Sin medidas que lo expliquen, el historial: si este equipo ya acuso a su
  // camara y la "recupero" el solo un par de veces, no es la camara.
  const [f] = await pool.query<any[]>(
    `SELECT COUNT(*) n FROM pantalla_fallas
      WHERE device_id = ? AND tipo = 'camara_movida' AND cerrada_por = 'equipo'
        AND recuperada_en >= NOW() - INTERVAL ? DAY
        AND TIMESTAMPDIFF(HOUR, detectada_en, recuperada_en) < ?`,
    [deviceId, FALSAS_DIAS, FALSA_HORAS]);
  const n = Number((f as any[])[0]?.n || 0);
  if (n >= FALSAS_PARA_CALLAR) {
    return `Este equipo ya acuso a su camara ${n} veces en ${FALSAS_DIAS} dias y el mismo se desdijo `
      + `antes de ${FALSA_HORAS} h cada vez. Una camara movida no se endereza sola.`;
  }
  return null;
}

export const TIPOS = ['zona_apagada', 'zona_congelada', 'pantalla_apagada', 'pantalla_congelada', 'camara_movida', 'sin_imagen'] as const;

export const NOMBRES: Record<string, string> = {
  // «o tapado» en los dos: desde la camara no se distingue un gabinete apagado de
  // algo oscuro puesto delante. En AUTOPISTA (8-nov-2026) fue una grua.
  zona_apagada: 'Posible gabinete apagado o tapado',
  zona_congelada: 'Posible gabinete congelado o tapado',
  pantalla_apagada: 'Pantalla apagada en horario',
  pantalla_congelada: 'Pantalla congelada',
  camara_movida: 'Cámara movida',
  sin_imagen: 'Sin imagen',
  // La abre el SERVIDOR, no el equipo: el telefono no puede distinguirla de un
  // anuncio nuevo (ver `obstruccionEnFoto`). «Vehiculo» porque es lo que es el
  // 99% de las veces -un trailer parado, una grua, un camion de mudanza-, y
  // decir «obstruccion» a secas manda a buscar el problema en la pantalla.
  obstruccion_vehiculo: 'Algo tapando la pantalla (vehículo)',
};

const HORA = /^([01]\d|2[0-4]):[0-5]\d$/;

/**
 * Acomoda las 4 esquinas como las espera el equipo (arriba-izq, arriba-der,
 * abajo-der, abajo-izq), sin importar en que orden se marcaron. En la primera
 * prueba real (25-sep) se marcaron empezando por abajo: la pantalla quedaba de
 * cabeza para el analisis y los gabinetes se numeraban al reves.
 */
export function ordenarEsquinas(q: [number, number][]): [number, number][] {
  const cx = q.reduce((s, p) => s + p[0], 0) / q.length;
  const cy = q.reduce((s, p) => s + p[1], 0) / q.length;
  // Angulo alrededor del centro; con la y hacia abajo, creciente = sentido del reloj.
  const orden = [...q].sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  const inicio = orden.reduce((m, p, i) => (p[0] + p[1] < orden[m][0] + orden[m][1] ? i : m), 0);
  return [...orden.slice(inicio), ...orden.slice(0, inicio)];
}
const punto = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]);
export const pantallaSchema = z.object({
  esquinas: z.tuple([punto, punto, punto, punto]).transform((q) => ordenarEsquinas(q) as [[number, number], [number, number], [number, number], [number, number]]),
  filas: z.number().int().min(1).max(20),
  columnas: z.number().int().min(1).max(40),
  excluir: z.array(z.tuple([z.number().int().min(0), z.number().int().min(0)])).max(400).default([]),
  horario: z.object({
    inicio: z.string().regex(HORA),
    fin: z.string().regex(HORA),
  }).default({ inicio: '06:00', fin: '24:00' }),
});

function json(v: any) {
  if (v == null) return null;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return null; }
}

function clave(tipo: string, fila: number | null, columna: number | null) {
  return fila == null || columna == null ? tipo : `${tipo}:${fila}:${columna}`;
}

async function saludDe(deviceId: number) {
  const [filas] = await pool.query<any[]>(
    `SELECT salud_watch, salud_desde, salud_cada_min, salud_confirmaciones, salud_umbral, salud_max_dia,
            creative_recorrido_seg, creative_paso_seg, aprendizaje_min, salud_aviso_rapido,
            salud_cambio_minimo, salud_sin_contenido
     FROM devices WHERE id = ?`, [deviceId]);
  const d = (filas as any[])[0];
  if (!d) return null;
  const desde = d.salud_desde ? new Date(d.salud_desde).getTime() : null;
  // Cuanto aprende antes de avisar (migracion 019). Con 0 el equipo aprende solo
  // su primera vuelta.
  const aprendizajeMin = Number(d.aprendizaje_min ?? 120);
  return {
    vigilar: !!d.salud_watch,
    desde: d.salud_desde,
    aprendizaje_min: aprendizajeMin,
    aprendiendo: aprendizajeMin > 0 && !!desde && Date.now() - desde < aprendizajeMin * 60_000,
    cada_min: d.salud_cada_min,
    confirmaciones: d.salud_confirmaciones,
    umbral: Number(d.salud_umbral),
    max_dia: d.salud_max_dia,
    recorrido_seg: d.creative_recorrido_seg,
    paso_seg: d.creative_paso_seg,
    // Pantalla completa apagada: aviso en menos de un minuto (023).
    aviso_rapido: d.salud_aviso_rapido == null ? true : !!d.salud_aviso_rapido,
    // Umbrales ajustables desde la web (026). Solo se mandan si alguien los
    // cambio: sin ellos la app usa los de fabrica (8 y 0.4). APK 0.16.7+.
    ...(d.salud_cambio_minimo != null ? { cambio_minimo: Number(d.salud_cambio_minimo) } : {}),
    ...(d.salud_sin_contenido != null ? { sin_contenido: Number(d.salud_sin_contenido) } : {}),
  };
}

async function alertasDeHoy(deviceId: number) {
  const [f] = await pool.query<any[]>(
    // Por cuando LLEGO, no por la hora que dice el equipo: un aviso encolado
    // de ayer (o un reloj corrido) se saltaba el tope del dia.
    `SELECT COUNT(*) n FROM pantalla_fallas WHERE device_id = ? AND created_at >= ?`,
    [deviceId, desdeElDiaDelSitio()]);
  return Number((f as any[])[0]?.n || 0);
}

// --- Equipo -------------------------------------------------------------------

/**
 * Todo lo que el equipo necesita antes de una vuelta. Unos cientos de bytes.
 * Reemplaza a /api/device/creativos para la APK 0.15.0; la Raspberry sigue con
 * aquel hasta que tenga el mismo analisis.
 */
export async function paraElEquipo(req: Request, res: Response) {
  const did = req.device!.did;
  const [filas] = await pool.query<any[]>(`SELECT pantalla, stream_rotation, clock_offset_s FROM devices WHERE id = ?`, [did]);
  const d = (filas as any[])[0];
  if (!d) return res.status(404).json({ error: 'not_found' });

  const creativos = await configCreativos(did);
  const salud = await saludDe(did);

  const [abiertas] = await pool.query<any[]>(
    `SELECT id, tipo, fila, columna FROM pantalla_fallas WHERE device_id = ? AND estado = 'abierta'`, [did]);
  const [descartadas] = await pool.query<any[]>(
    `SELECT DISTINCT tipo, fila, columna FROM pantalla_fallas
     WHERE device_id = ? AND estado = 'descartada' AND recuperada_en >= NOW() - INTERVAL ? DAY`, [did, SILENCIO_DIAS]);

  // El horario va traducido al reloj del equipo, que es con el que lo compara
  // (un telefono 2 h atrasado revisaba de 8:00 a 2:00).
  const pantalla = json(d.pantalla);
  if (pantalla && pantalla.horario) pantalla.horario = horarioParaElReloj(pantalla.horario, Number(d.clock_offset_s) || 0);
  res.json({
    pantalla,
    encuadre: { ...(await encuadreDe(did)), rotation: Number(d.stream_rotation) || 0 },
    creativos: creativos && {
      ...creativos,
      restantes_hoy: Math.max(0, creativos.max_dia - (await fotosCreativosDeHoy(did))),
      // Las campanas vendidas en SPACE OS para esta pantalla: el equipo baja su
      // referencia y manda una foto de prueba al dia cuando la reconoce.
      campanas: await campanasDelEquipo(did).catch((err) => {
        // Las campanas NUNCA pueden dejar al equipo sin vigilar: sin ellas
        // sigue todo lo demas (paso en el ensayo del 6-oct con un SQL roto).
        console.error('[campanas] no se pudieron leer las del equipo:', err?.message);
        return [];
      }),
    },
    salud: salud && {
      ...salud,
      restantes_hoy: Math.max(0, salud.max_dia - (await alertasDeHoy(did))),
      abiertas: (abiertas as any[]).map((a) => ({ id: a.id, tipo: a.tipo, fila: a.fila, columna: a.columna })),
      silenciadas: (descartadas as any[]).map((a) => clave(a.tipo, a.fila, a.columna)),
    },
  });
}

/** El resumen de la ultima vuelta, que llega pegado al reporte de estado. */
export async function registrarResumen(deviceId: number, salud: any) {
  await pool.query(`UPDATE devices SET salud_ultimo = ? WHERE id = ?`,
    [JSON.stringify({ ...salud, recibido: new Date().toISOString() }), deviceId]);
}

/**
 * El equipo abre o cierra una falla. Solo llega cuando algo cambia de estado,
 * con su foto de evidencia.
 *
 * Aunque el equipo ya evita repetir, aqui tambien: si ya hay una abierta igual
 * (mismo tipo y gabinete) se devuelve esa. Un reintento tras un corte de red no
 * debe duplicar la alerta.
 */
export async function reportarFalla(req: Request, res: Response) {
  const did = req.device!.did;
  const opcional = (v: unknown) => (v === '' || v == null ? undefined : v);
  const schema = z.object({
    evento: z.enum(['abrir', 'recuperar']),
    tipo: z.enum(TIPOS),
    fila: z.preprocess(opcional, z.coerce.number().int().min(0).max(40).optional()),
    columna: z.preprocess(opcional, z.coerce.number().int().min(0).max(40).optional()),
    confianza: z.preprocess(opcional, z.coerce.number().min(0).max(1).default(0)),
    detectada_en: z.preprocess(opcional, z.coerce.date().optional()),
    falla_id: z.preprocess(opcional, z.coerce.number().int().optional()),
    // 20000 y no 4000: "media pantalla apagada" en una cuadricula grande manda
    // cientos de gabinetes, y el rechazo dejaba esa alerta sin registrar.
    detalle: z.string().max(20000).optional().refine((v) => {
      if (v == null) return true;
      try { JSON.parse(v); return true; } catch { return false; }
    }, 'detalle_no_es_json'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input', detalle: parsed.error.issues });
  const e = parsed.data;
  const fila = e.fila ?? null;
  const columna = e.columna ?? null;

  // La alerta importa mas que su foto: si la evidencia llega dañada (un corte a
  // media subida), la falla se registra igual, sin foto.
  const guardarFoto = async () => {
    if (!req.file) return null;
    try {
      const r = await uploadPhoto({
        deviceId: did, fileBuffer: req.file.buffer, mimetype: req.file.mimetype,
        taken_at: e.detectada_en ?? new Date(), source: 'falla', watermark_baked: true,
      });
      return r.photo_id;
    } catch (err) {
      console.error('[monitoreo] evidencia ilegible, la falla se guarda sin foto:', (err as any)?.message);
      return null;
    }
  };

  const [geo] = await pool.query<any[]>(`SELECT name, pantalla, clock_offset_s FROM devices WHERE id = ?`, [did]);
  const pantalla = json((geo as any[])[0]?.pantalla);
  // La hora viene del reloj del equipo; se endereza con lo que se le midio de
  // desfase, igual que las fotos. Si no, en un equipo corrido 2 h la falla
  // decia una hora y su foto de evidencia otra.
  const desfase = Number((geo as any[])[0]?.clock_offset_s) || 0;
  const detectadaEn = e.detectada_en ? new Date(e.detectada_en.getTime() + desfase * 1000) : new Date();
  const gabinete = fila != null && columna != null && pantalla?.columnas ? fila * pantalla.columnas + columna + 1 : null;

  if (e.evento === 'abrir') {
    const [ya] = await pool.query<any[]>(
      `SELECT id FROM pantalla_fallas WHERE device_id = ? AND estado = 'abierta' AND tipo = ?
         AND fila <=> ? AND columna <=> ? LIMIT 1`, [did, e.tipo, fila, columna]);
    if ((ya as any[]).length) return res.json({ id: (ya as any[])[0].id, repetida: true });

    // Fuera del horario de la pantalla el equipo no vigila: si llega un aviso de
    // esa hora, su reloj no es el del sitio. 422 y no 200: el telefono la olvida
    // (FALLA_RECHAZADA) en vez de darla por abierta, y si a la hora buena la
    // pantalla sigue mal, la vuelve a ver y ese aviso SI entra.
    if (fueraDeHorario(detectadaEn, pantalla?.horario)) {
      await anotarRelojDelSitio(did, e.tipo, detectadaEn, pantalla?.horario);
      console.warn(`[monitoreo] equipo ${did}: "${e.tipo}" de las ${hhmm(minutoDelSitio(detectadaEn))}, `
        + 'fuera del horario de la pantalla. No se registra.');
      return res.status(422).json({ error: 'fuera_de_horario', hora_sitio: hhmm(minutoDelSitio(detectadaEn)) });
    }

    // Una vuelta en la que el contenido CAMBIO no puede ser una pantalla sin
    // contenido: es la camara, deslumbrada, la que dejo de ver (ver la nota de
    // `vueltaConContenido`). 422 como el de fuera de horario, y por lo mismo: el
    // equipo la olvida en vez de darla por abierta, y si la pantalla de verdad
    // esta apagada, la vuelta siguiente -con el contenido ya quieto- la abre.
    //
    // Se rechaza, no se guarda como descartada: lo descartado entra en
    // `silenciadas` y callaria las pantallas apagadas de ese equipo 7 dias.
    // Queda en la bitacora para poder auditar el umbral con datos de verdad.
    if (vueltaConContenido(e.tipo, e.detalle)) {
      const d = ((): any => { try { return JSON.parse(e.detalle || '{}'); } catch { return {}; } })();
      await pool.query(
        `INSERT INTO device_logs (device_id, level, category, message) VALUES (?, 'warning', 'pantalla', ?)`,
        [did, `Aviso de "pantalla apagada" no registrado: el contenido cambio ${d.cambios} de ${d.vistazos} `
          + `vistazos de la vuelta (el tope es ${Math.round(APAGADA_CAMBIOS_FRACCION * 100)}%). `
          + 'La pantalla estaba reproduciendo; la camara perdio contraste.']
      ).catch(() => null);
      console.warn(`[monitoreo] equipo ${did}: "pantalla apagada" con ${d.cambios}/${d.vistazos} `
        + 'cambios de contenido. No se registra.');
      return res.status(422).json({ error: 'pantalla_con_contenido', cambios: d.cambios, vistazos: d.vistazos });
    }

    // Camara movida de la que el servidor no se cree una palabra: se registra
    // -con su evidencia, para poder revisarlo- pero nace descartada. Asi entra
    // en `silenciadas` y el equipo deja de repetirla durante SILENCIO_DIAS, no
    // suena en el dashboard y no manda correo a nadie de madrugada.
    if (e.tipo === 'camara_movida') {
      const motivo = await porQueNoSeCree(did, pantalla);
      if (motivo) {
        const photoId = await guardarFoto();
        const [r] = await pool.query<any>(
          `INSERT INTO pantalla_fallas (device_id, tipo, fila, columna, gabinete, confianza, detectada_en,
                                        photo_id, detalle, estado, recuperada_en, cerrada_por, nota)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'descartada', NOW(), 'servidor', ?)`,
          [did, e.tipo, fila, columna, gabinete, e.confianza, detectadaEn, photoId, e.detalle ?? null, motivo]);
        console.warn(`[monitoreo] equipo ${did}: "camara movida" descartada por el servidor. ${motivo}`);
        return res.json({ id: (r as any).insertId, descartada: true });
      }
    }

    const salud = await saludDe(did);
    if (salud && (await alertasDeHoy(did)) >= salud.max_dia) {
      return res.status(429).json({ error: 'tope_diario' });
    }

    const photoId = await guardarFoto();
    const [r] = await pool.query<any>(
      `INSERT INTO pantalla_fallas (device_id, tipo, fila, columna, gabinete, confianza, detectada_en, photo_id, detalle)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [did, e.tipo, fila, columna, gabinete, e.confianza, detectadaEn, photoId, e.detalle ?? null]);
    const id = (r as any).insertId;
    await avisar(did, id, 'abierta');
    return res.json({ id });
  }

  // Recuperar: por numero si viene, si no, la abierta del mismo tipo y gabinete.
  const [cual] = await pool.query<any[]>(
    e.falla_id
      ? `SELECT id FROM pantalla_fallas WHERE id = ? AND device_id = ? AND estado = 'abierta'`
      : `SELECT id FROM pantalla_fallas WHERE device_id = ? AND estado = 'abierta' AND tipo = ? AND fila <=> ? AND columna <=> ? LIMIT 1`,
    e.falla_id ? [e.falla_id, did] : [did, e.tipo, fila, columna]);
  const abierta = (cual as any[])[0];
  // Ya cerrada (a mano, o un reintento): no es un error para el equipo.
  if (!abierta) return res.json({ id: e.falla_id ?? 0, ya_cerrada: true });
  const photoId = await guardarFoto();
  await pool.query(
    `UPDATE pantalla_fallas SET estado = 'recuperada', recuperada_en = NOW(), cerrada_por = 'equipo',
       photo_recuperacion_id = ? WHERE id = ?`, [photoId, abierta.id]);
  // Un apagon que se arregla solo en minutos no era un apagon. Se mira DESPUES
  // de cerrarla -con `recuperada_en` ya puesto- para medir con la misma hora
  // que ensena el historial.
  if (e.tipo === 'pantalla_apagada') {
    const [m] = await pool.query<any[]>(
      `SELECT TIMESTAMPDIFF(MINUTE, detectada_en, recuperada_en) min FROM pantalla_fallas WHERE id = ?`,
      [abierta.id]);
    const minutos = Number((m as any[])[0]?.min ?? 0);
    if (minutos >= 0 && minutos < APAGADA_FALSA_MIN) {
      await revisarApagadaCorta(did, abierta.id, minutos).catch((err) =>
        console.error('[monitoreo] no se pudo revisar la apagada corta:', err?.message));
    }
  }
  if (e.tipo === 'zona_apagada' || e.tipo === 'zona_congelada') {
    const [m] = await pool.query<any[]>(
      `SELECT TIMESTAMPDIFF(MINUTE, detectada_en, recuperada_en) min FROM pantalla_fallas WHERE id = ?`,
      [abierta.id]);
    const minutos = Number((m as any[])[0]?.min ?? -1);
    if (zonaFueContenido(e.tipo, minutos)) {
      await revisarZonaCorta(did, abierta.id, minutos).catch((err) =>
        console.error('[monitoreo] no se pudo revisar el gabinete corto:', err?.message));
    }
  }
  await avisar(did, abierta.id, 'recuperada');
  res.json({ id: abierta.id });
}

/** Aviso en vivo a los dashboards abiertos. */
async function avisar(deviceId: number, fallaId: number, estado: string) {
  try {
    const [f] = await pool.query<any[]>(
      `SELECT f.*, d.name AS equipo FROM pantalla_fallas f JOIN devices d ON d.id = f.device_id WHERE f.id = ?`, [fallaId]);
    const falla = (f as any[])[0];
    await redis.publish('pantalla:falla', JSON.stringify({
      device_id: deviceId, id: fallaId, estado, tipo: falla?.tipo, nombre: nombreDe(falla?.tipo, falla?.fila),
      equipo: falla?.equipo, gabinete: falla?.gabinete,
    }));
  } catch (err) {
    console.error('[monitoreo] no se pudo avisar:', (err as any)?.message);
  }
}

// --- Dashboard ------------------------------------------------------------------

const SELECT_FALLAS = `
  SELECT f.id, f.device_id, d.name AS equipo, f.tipo, f.fila, f.columna, f.gabinete, f.confianza, f.estado,
         f.detectada_en, f.recuperada_en, f.cerrada_por, f.nota, f.detalle,
         p.storage_path AS evidencia, p.thumbnail_path AS evidencia_mini,
         pr.storage_path AS evidencia_recuperacion, pr.thumbnail_path AS evidencia_recuperacion_mini
  FROM pantalla_fallas f
  JOIN devices d ON d.id = f.device_id
  LEFT JOIN photos p ON p.id = f.photo_id
  LEFT JOIN photos pr ON pr.id = f.photo_recuperacion_id`;

/** El nombre de una falla; si abarca varios gabinetes, dice "varios". */
export function nombreDe(tipo: string, fila: number | null) {
  if (fila == null && tipo === 'zona_apagada') return 'Varios gabinetes apagados o tapados';
  if (fila == null && tipo === 'zona_congelada') return 'Varios gabinetes congelados o tapados';
  return NOMBRES[tipo] ?? tipo;
}

function presentar(filas: any[]) {
  return filas.map((f) => ({
    ...f,
    nombre: nombreDe(f.tipo, f.fila),
    detalle: json(f.detalle),
    evidencia: f.evidencia ? firmar(f.evidencia) : null,
    evidencia_mini: f.evidencia_mini ? firmar(f.evidencia_mini) : null,
    evidencia_recuperacion: f.evidencia_recuperacion ? firmar(f.evidencia_recuperacion) : null,
    evidencia_recuperacion_mini: f.evidencia_recuperacion_mini ? firmar(f.evidencia_recuperacion_mini) : null,
  }));
}

/** La pantalla de un equipo: configuracion, ultima vuelta e historial. */
export async function deEquipo(req: Request, res: Response) {
  const did = Number(req.params.id);
  if (await equipoAjeno(req, did)) return res.status(404).json({ error: 'not_found' });
  const [filas] = await pool.query<any[]>(`SELECT pantalla, salud_ultimo FROM devices WHERE id = ?`, [did]);
  const d = (filas as any[])[0];
  if (!d) return res.status(404).json({ error: 'not_found' });
  const [fallas] = await pool.query<any[]>(`${SELECT_FALLAS} WHERE f.device_id = ? ORDER BY f.detectada_en DESC LIMIT 100`, [did]);
  res.json({
    pantalla: json(d.pantalla),
    salud: await saludDe(did),
    ultimo: json(d.salud_ultimo),
    fallas: presentar(fallas as any[]),
  });
}

/**
 * Marcar la pantalla. Otras esquinas u otra cuadricula son otra imagen: lo que
 * se aprendio (creativos, zonas que nunca cambian) ya no vale y se empieza de
 * cero. Solo el horario o las zonas excluidas NO reinician nada.
 */
export async function configurarPantalla(req: Request, res: Response) {
  const parsed = pantallaSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input', detalle: parsed.error.issues });
  const nueva = parsed.data;
  const did = Number(req.params.id);

  const [filas] = await pool.query<any[]>(`SELECT pantalla, app_version FROM devices WHERE id = ?`, [did]);
  if (!(filas as any[]).length) return res.status(404).json({ error: 'not_found' });
  const antes = json((filas as any[])[0].pantalla);
  // La Raspberry y las PCs no usan la pantalla marcada para reconocer
  // creativos: marcarla no invalida nada suyo y NO debe borrarles el historial.
  const usaLaPantalla = !/^(pi|pc)-agent/i.test(String((filas as any[])[0].app_version || ''));
  const cambioImagen = usaLaPantalla && (!antes
    || JSON.stringify(antes.esquinas) !== JSON.stringify(nueva.esquinas)
    || antes.filas !== nueva.filas || antes.columnas !== nueva.columnas);

  await pool.query(`UPDATE devices SET pantalla = ? WHERE id = ?`, [JSON.stringify(nueva), did]);
  if (cambioImagen) {
    await pool.query(
      `UPDATE devices SET creative_desde = IF(creative_watch, NOW(), creative_desde),
                          salud_desde = IF(salud_watch, NOW(), salud_desde) WHERE id = ?`, [did]);
    await pool.query(`DELETE FROM device_creatives WHERE device_id = ?`, [did]);
  }
  res.json({ ok: true, reiniciado: cambioImagen });
}

export async function configurarSalud(req: Request, res: Response) {
  const schema = z.object({
    vigilar: z.boolean().optional(),
    // 5 y 15 min son para PRUEBAS (probar una falla sin esperar una hora).
    cada_min: z.number().int().min(5).max(720).optional(),
    confirmaciones: z.number().int().min(1).max(6).optional(),
    umbral: z.number().min(0.3).max(0.95).optional(),
    max_dia: z.number().int().min(1).max(50).optional(),
    // Minutos de aprendizaje, para creativos y fallas: 0 = solo la primera vuelta.
    aprendizaje_min: z.number().int().min(0).max(1440).optional(),
    aviso_rapido: z.boolean().optional(),
    // null = volver al de fabrica.
    cambio_minimo: z.number().min(2).max(30).nullable().optional(),
    sin_contenido: z.number().min(0.1).max(0.8).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });
  const d = parsed.data;
  const campos: string[] = [];
  const valores: any[] = [];
  if (d.vigilar !== undefined) {
    // Solo al ENCENDERLA empieza el aprendizaje; volver a guardar "encendida"
    // lo reiniciaba sin motivo.
    campos.push('salud_desde = IF(? AND salud_watch, salud_desde, ?)', 'salud_watch = ?');
    valores.push(d.vigilar, d.vigilar ? new Date() : null, d.vigilar);
  }
  if (d.cada_min !== undefined) { campos.push('salud_cada_min = ?'); valores.push(d.cada_min); }
  if (d.confirmaciones !== undefined) { campos.push('salud_confirmaciones = ?'); valores.push(d.confirmaciones); }
  if (d.umbral !== undefined) { campos.push('salud_umbral = ?'); valores.push(d.umbral); }
  if (d.max_dia !== undefined) { campos.push('salud_max_dia = ?'); valores.push(d.max_dia); }
  if (d.aprendizaje_min !== undefined) { campos.push('aprendizaje_min = ?'); valores.push(d.aprendizaje_min); }
  if (d.aviso_rapido !== undefined) { campos.push('salud_aviso_rapido = ?'); valores.push(d.aviso_rapido ? 1 : 0); }
  if (d.cambio_minimo !== undefined) { campos.push('salud_cambio_minimo = ?'); valores.push(d.cambio_minimo); }
  if (d.sin_contenido !== undefined) { campos.push('salud_sin_contenido = ?'); valores.push(d.sin_contenido); }
  if (!campos.length) return res.status(400).json({ error: 'no_fields' });
  await pool.query(`UPDATE devices SET ${campos.join(', ')} WHERE id = ?`, [...valores, req.params.id]);
  res.json({ ok: true, salud: await saludDe(Number(req.params.id)) });
}

/** Historial de la flota, para la pagina de alertas. */
export async function listar(req: Request, res: Response) {
  const schema = z.object({
    estado: z.enum(['abierta', 'recuperada', 'descartada']).optional(),
    device_id: z.coerce.number().int().optional(),
    limit: z.coerce.number().int().min(1).max(500).default(200),
  });
  const parsed = schema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });
  const q = parsed.data;
  const where: string[] = [];
  const vals: any[] = [];
  if (q.estado) { where.push('f.estado = ?'); vals.push(q.estado); }
  if (q.device_id) { where.push('f.device_id = ?'); vals.push(q.device_id); }
  const [filas] = await pool.query<any[]>(
    `${SELECT_FALLAS} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY f.estado = 'abierta' DESC, f.detectada_en DESC LIMIT ?`,
    [...vals, q.limit]);
  const [cuenta] = await pool.query<any[]>(`SELECT COUNT(*) n FROM pantalla_fallas WHERE estado = 'abierta'`);
  // Los indicadores de la pagina cuentan TODO, no solo las filas que caben en
  // la lista (antes contaban las 200 que llegaban).
  const [porEstado] = await pool.query<any[]>(
    `SELECT estado, COUNT(*) n FROM pantalla_fallas ${q.device_id ? 'WHERE device_id = ?' : ''} GROUP BY estado`,
    q.device_id ? [q.device_id] : []);
  const cuentas: Record<string, number> = { abierta: 0, recuperada: 0, descartada: 0 };
  for (const r of porEstado as any[]) cuentas[r.estado] = Number(r.n);
  res.json({ abiertas: Number((cuenta as any[])[0]?.n || 0), cuentas, fallas: presentar(filas as any[]) });
}

/**
 * Cerrar a mano: "descartada" (no era una falla: el equipo no vuelve a avisar de
 * ESA zona en SILENCIO_DIAS) o "recuperada" (se arreglo y ya no hace falta
 * esperar a que el equipo lo compruebe).
 */
// --- La foto de cuando la imagen volvio (migracion 032) -----------------------
//
// Una falla que se cierra SOLA trae su foto: la sube el equipo con el evento de
// recuperacion. Una que cierra una PERSONA desde el panel no traia ninguna, y
// el historial se quedaba con la prueba de que se fue y ninguna de que volvio.
// Esa es justo la mitad que hace falta para cobrarle a un cliente -o para
// defenderse de el- cuando se discute una caida.
//
// Asi que al marcarla a mano se le pide una foto al equipo y se apunta cuando
// se pidio. La foto llega por el camino de SIEMPRE (POST /api/device/photos):
// no hay ruta nueva, ni mensaje nuevo, ni APK nueva. Al guardarse, `adjuntarFoto`
// mira si ese equipo tenia una pedida hace poco.
//
// LA VENTANA CADUCA, y no por prolijidad: un equipo apagado no contesta hoy y
// puede contestar manana al encender. Sin caducidad, su primera foto del dia
// siguiente entraria como «asi volvio la imagen» con horas de retraso, y una
// prueba falsa es peor que ninguna. Pasados estos minutos, lo que llegue se
// guarda como la foto normal que es.
const FOTO_ESPERA_MIN = 20;

/**
 * Pedirle al equipo una foto para dejar constancia de que la imagen volvio.
 *
 * Nunca tumba la respuesta al panel: si el equipo esta apagado o la orden no
 * entra, la falla queda marcada igual -que es lo que la persona pidio- y
 * simplemente no habra foto. Decirle «no se pudo recuperar» por eso seria
 * mentir sobre lo que si se hizo.
 */
async function pedirFotoDeRecuperacion(deviceId: number, fallaId: number, usuarioId: number) {
  try {
    await ordenarEquipo(deviceId, 'TAKE_PHOTO', await encuadreDe(deviceId), { creadoPor: usuarioId });
    await pool.query(`UPDATE pantalla_fallas SET foto_pedida_en = NOW() WHERE id = ?`, [fallaId]);
  } catch (err) {
    console.error('[monitoreo] no se pudo pedir la foto de recuperacion:', (err as any)?.message);
  }
}

/**
 * ¿Esta foto es la que esperaba una falla recuperada a mano? Si lo es, se queda
 * con ella. La llama el camino de subida de fotos y devuelve el id de la falla
 * que se la llevo, o null.
 *
 * Se toma la MAS RECIENTE de las que esperan: si alguien cerro dos fallas del
 * mismo equipo con segundos de diferencia, la foto es de la ultima que miro.
 * Y `foto_pedida_en` se limpia al adjuntarla, para que la siguiente foto del
 * equipo -la de por horario, por ejemplo- no vuelva a entrar aqui.
 */
export async function adjuntarFotoDeRecuperacion(deviceId: number, photoId: number): Promise<number | null> {
  const [filas] = await pool.query<any[]>(
    `SELECT id FROM pantalla_fallas
      WHERE device_id = ? AND estado = 'recuperada' AND cerrada_por = 'usuario'
        AND photo_recuperacion_id IS NULL AND foto_pedida_en IS NOT NULL
        AND foto_pedida_en >= NOW() - INTERVAL ? MINUTE
      ORDER BY foto_pedida_en DESC LIMIT 1`,
    [deviceId, FOTO_ESPERA_MIN]);
  const falla = (filas as any[])[0];
  if (!falla) return null;
  await pool.query(
    `UPDATE pantalla_fallas SET photo_recuperacion_id = ?, foto_pedida_en = NULL WHERE id = ?`,
    [photoId, falla.id]);
  return Number(falla.id);
}

// --- Algo delante de la pantalla (lo ve el servidor) -------------------------
//
// La abre el servidor al recibir una foto de «creativo nuevo» que en realidad
// es la pantalla de siempre con algo tapandola (ver `obstruccionEnFoto`). Y la
// cierra el servidor tambien, en cuanto una foto posterior vuelve a reconocer
// un creativo limpio: el equipo no sabe que esta falla existe, asi que si no la
// cerrara nadie se quedaria encendida para siempre, y una alerta que no se
// apaga deja de mirarse.

/** Una sola abierta por equipo: un camion parado manda muchas fotos seguidas. */
export async function abrirObstruccion(
  deviceId: number, photoId: number | null, parecido: number, nota: string,
): Promise<number | null> {
  const [ya] = await pool.query<any[]>(
    `SELECT id FROM pantalla_fallas
      WHERE device_id = ? AND tipo = 'obstruccion_vehiculo' AND estado = 'abierta' LIMIT 1`, [deviceId]);
  if ((ya as any[]).length) return null;
  // `detalle` es una columna JSON -lo que manda el equipo son los gabinetes de
  // una zona-, asi que la MEDIDA va ahi en JSON y la frase para leer va en
  // `nota`, que es texto y es lo que ensena el historial. Meter la frase en
  // `detalle` revienta con ER_INVALID_JSON_TEXT, y como abrir la falla nunca
  // puede tumbar la subida de la foto, el error se lo tragaba el `catch` de
  // quien llama: la falla no se creaba y nada lo decia. (Cazado probandolo.)
  const [r] = await pool.query<any>(
    `INSERT INTO pantalla_fallas (device_id, tipo, confianza, detectada_en, photo_id, detalle, nota)
     VALUES (?, 'obstruccion_vehiculo', ?, NOW(), ?, ?, ?)`,
    [deviceId, Math.min(1, Math.max(0, parecido)), photoId,
     JSON.stringify({ parecido: Math.round(parecido * 100) / 100 }), nota]);
  const id = (r as any).insertId;
  await avisar(deviceId, id, 'abierta');
  return id;
}

/** La cierra cuando la pantalla vuelve a verse limpia. Devuelve cuantas cerro. */
export async function cerrarObstruccion(deviceId: number, photoId: number | null): Promise<number> {
  const [r] = await pool.query<any>(
    `UPDATE pantalla_fallas
        SET estado = 'recuperada', recuperada_en = NOW(), cerrada_por = 'servidor',
            photo_recuperacion_id = ?, nota = 'La pantalla volvio a verse entera'
      WHERE device_id = ? AND tipo = 'obstruccion_vehiculo' AND estado = 'abierta'`,
    [photoId, deviceId]);
  return Number((r as any).affectedRows || 0);
}

export async function actualizar(req: Request, res: Response) {
  const schema = z.object({
    estado: z.enum(['recuperada', 'descartada']),
    nota: z.string().max(500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });
  const [r] = await pool.query<any>(
    `UPDATE pantalla_fallas SET estado = ?, recuperada_en = NOW(), cerrada_por = 'usuario', user_id = ?, nota = ?
     WHERE id = ? AND estado = 'abierta'`,
    [parsed.data.estado, req.user!.uid, parsed.data.nota ?? null, req.params.id]);
  if (!(r as any).affectedRows) return res.status(404).json({ error: 'no_abierta' });
  const [f] = await pool.query<any[]>(`SELECT device_id, tipo FROM pantalla_fallas WHERE id = ?`, [req.params.id]);
  const falla = (f as any[])[0];
  await avisar(falla.device_id, Number(req.params.id), parsed.data.estado);
  // Solo al RECUPERAR. Una descartada no es «volvio la imagen», es «esto nunca
  // fue una falla»: pedir una foto ahi gastaria dato para probar nada.
  const pedida = parsed.data.estado === 'recuperada';
  if (pedida) await pedirFotoDeRecuperacion(falla.device_id, Number(req.params.id), req.user!.uid);
  const ajuste = parsed.data.estado === 'descartada' ? await aprenderDeDescarte(falla.device_id, falla.tipo) : null;
  res.json({ ok: true, foto_pedida: pedida, ...(ajuste ? { ajuste } : {}) });
}

/**
 * Calificar una deteccion como «No es falla» ENSEÑA al equipo, ademas de
 * silenciarla 7 dias: ajusta los umbrales de ESE equipo, que viajan en su
 * configuracion (APK 0.16.7+), sin actualizar nada.
 *
 *   - pantalla_congelada falsa: el mismo anuncio se repitio toda la revision
 *     (Magnocentro, 12/10/2026). La revision dura 2 min mas (tope 15) para
 *     alcanzar a ver el ciclo de anuncios entero.
 *   - pantalla_apagada falsa: se exige una pantalla mas lisa (sin_contenido
 *     baja 0.05, minimo 0.2).
 *   - fallas de gabinete: basta el silencio de 7 dias de esa zona.
 *
 * Devuelve, en palabras, lo que cambio (para mostrarlo), o null.
 */
async function aprenderDeDescarte(deviceId: number, tipo: string): Promise<string | null> {
  if (tipo === 'pantalla_congelada') {
    const [r] = await pool.query<any>(
      `UPDATE devices SET creative_recorrido_seg = LEAST(900, COALESCE(creative_recorrido_seg, 270) + 120)
       WHERE id = ? AND COALESCE(creative_recorrido_seg, 270) < 900`, [deviceId]);
    if (!(r as any).affectedRows) return null;
    const [d] = await pool.query<any[]>(`SELECT creative_recorrido_seg s FROM devices WHERE id = ?`, [deviceId]);
    return `La revisión ahora dura ${Math.round(Number((d as any[])[0].s) / 60 * 10) / 10} min para ver el ciclo de anuncios completo`;
  }
  if (tipo === 'pantalla_apagada') {
    const [r] = await pool.query<any>(
      `UPDATE devices SET salud_sin_contenido = GREATEST(0.20, COALESCE(salud_sin_contenido, 0.40) - 0.05)
       WHERE id = ? AND COALESCE(salud_sin_contenido, 0.40) > 0.20`, [deviceId]);
    if (!(r as any).affectedRows) return null;
    const [d] = await pool.query<any[]>(`SELECT salud_sin_contenido s FROM devices WHERE id = ?`, [deviceId]);
    return `Ahora exige una pantalla más lisa para avisar (${Math.round(Number((d as any[])[0].s) * 100)}% de lo normal)`;
  }
  return null;
}
