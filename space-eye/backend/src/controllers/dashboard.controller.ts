// backend/src/controllers/dashboard.controller.ts
import { Request, Response } from 'express';
import { pool } from '../config/database';
import { redis } from '../config/redis';
import { z } from 'zod';
import { deleteStored, storeBuffer } from '../services/photoStorage.service';
import sharp from 'sharp';
import { getIceServers } from '../utils/turn';
import {
  armStreamWatchdog, disarmStreamWatchdog, quitarEspectador, registrarSesion, sesionDeVista, stopStream,
  unirEspectador, SesionDeVista,
} from '../utils/streamWatchdog';
import { whipDe } from '../utils/relayTelefono';
import { ordenarEquipo, publicarAEquipos, esDeV1 } from '../utils/espejo';
import { agentePcInfo, agentePiInfo, apkInfo } from '../utils/apkInfo';
import { enTramo, proximoDisparo, ventanasValidas } from '../utils/horarios';
import { env } from '../config/env';
import crypto from 'crypto';
import { firmarFilas, firmar } from '../utils/firmaArchivos';

// --- Vista en vivo de los equipos que NO son telefonos ---------------------
// La Raspberry y las PCs con camara IP no pueden hacer WebRTC punto a punto sin
// arrastrar GStreamer, asi que empujan el video al servidor de medios y el
// dashboard lo consume de ahi. Se reconocen por su app_version, que la ponemos
// nosotros ("pi-agent 0.1.0", "pc-agent 1.0.0").
export function usaServidorDeMedios(appVersion?: string | null) {
  return !!appVersion && /^(pi|pc)-agent/i.test(String(appVersion));
}

/**
 * Si la vista en vivo de este telefono se reparte por el servidor de medios
 * (varios espectadores, el telefono transmite una sola vez). Sin servidor de
 * medios configurado, o con el interruptor apagado, sigue punto a punto.
 */
export function telefonoPorServidor(appVersion?: string | null) {
  return env.VIVO_TELEFONOS_POR_SERVIDOR && !usaServidorDeMedios(appVersion) && !!servidorDeMedios();
}

// Estado de una transmision en el servidor de medios. Sin esto el dashboard
// tenia que tocar la puerta del servidor de video hasta que el equipo empezara a
// publicar, dejando una fila de errores 404 en la consola del navegador que
// parecian una falla y no lo eran.
export async function streamStatus(req: Request, res: Response) {
  const clave = String(req.query.key || '');
  // La clave la genera el backend en hexadecimal; se valida para no reenviar
  // cualquier cosa al servidor de medios.
  if (!/^[0-9a-f]{8,64}$/.test(clave)) return res.status(400).json({ error: 'clave_invalida' });

  const medios = servidorDeMedios();
  if (!medios) return res.status(503).json({ error: 'servidor_de_medios_no_configurado' });

  try {
    const auth = Buffer.from(`${medios.user}:${medios.pass}`).toString('base64');
    const r = await fetch(`${env.MEDIAMTX_API}/v3/paths/get/${clave}`, {
      headers: { Authorization: `Basic ${auth}` },
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) return res.json({ listo: false });
    const d: any = await r.json();
    res.json({ listo: d?.ready === true, pistas: d?.tracks ?? [] });
  } catch {
    // Si el servidor de medios no contesta, el dashboard sigue esperando.
    res.json({ listo: false });
  }
}

function servidorDeMedios() {
  let host = env.MEDIAMTX_HOST;
  if (!host) {
    try { host = new URL(env.PUBLIC_BASE_URL).hostname; } catch { host = ''; }
  }
  if (!host || !env.MEDIAMTX_PASS) return null;
  return {
    host,
    rtsp: env.MEDIAMTX_RTSP_PORT,
    webrtc: env.MEDIAMTX_WEBRTC_PORT,
    user: env.MEDIAMTX_USER,
    pass: env.MEDIAMTX_PASS,
    // Sin dominio publico se arma como siempre, por IP y puerto.
    whepBase: env.MEDIAMTX_WHEP_PUBLIC.replace(/\/+$/, ''),
  };
}

// ICE servers (STUN + TURN) para WebRTC. Lo consumen el dashboard y el agente.
export function iceServers(_req: Request, res: Response) {
  res.json({ iceServers: getIceServers() });
}

// --- DEVICES ---
export async function listDevices(req: Request, res: Response) {
  const { status, search, group_id } = req.query;
  // El ultimo estado de CADA equipo se busca por su indice (device_id,
  // reported_at), uno por uno (LATERAL, MySQL 8.0.14+). Antes se agrupaba TODA
  // la telemetria de la flota -un renglon por equipo por minuto, meses de
  // historia- cada vez que alguien abria Dispositivos, y la lista tardaba mas
  // cada semana. Medido en local con 21 mil reportes: 257 ms antes, 2 ms ahora,
  // mismo resultado (23-dic-2026).
  let sql = `SELECT d.*, ds.battery_pct, ds.signal_dbm, ds.network_type
             FROM devices d
             LEFT JOIN LATERAL (
               SELECT s.battery_pct, s.signal_dbm, s.network_type
                 FROM device_status s
                WHERE s.device_id = d.id
                ORDER BY s.reported_at DESC
                LIMIT 1
             ) ds ON TRUE
             WHERE 1=1`;
  const params: any[] = [];

  // Alcance de la llave de servicio. Va PRIMERO y no es opcional: una llave de
  // instancia solo ve los equipos de su dueno. Probado en local el 17-sep que
  // sin esto una organizacion nueva de SPACE OS veia camaras de g500.
  if (req.servicio?.owner) { sql += ` AND d.owner = ?`; params.push(req.servicio.owner); }

  if (status && status !== 'all') {
    if (status === 'online') {
      sql += ` AND d.online = TRUE`;
    } else if (status === 'offline') {
      sql += ` AND d.online = FALSE`;
    } else {
      sql += ` AND d.status = ?`;
      params.push(status);
    }
  }
  if (search) {
    sql += ` AND (d.name LIKE ? OR d.billboard_code LIKE ? OR d.address LIKE ?)`;
    const s = `%${search}%`;
    params.push(s, s, s);
  }
  if (group_id) {
    sql += ` AND d.group_id = ?`;
    params.push(group_id);
  }

  // Orden ALFABETICO y estable. Antes se ordenaba por online y por last_seen_at,
  // que cambia cada vez que un equipo reporta: la lista se reacomodaba sola cada
  // pocos segundos y costaba encontrar un sitio (o se hacia clic en el que no
  // era). Los fijados siguen arriba, que para eso se fijan.
  sql += ` ORDER BY d.pinned DESC, d.name ASC, d.id ASC`;

  const [rows] = await pool.query(sql, params);
  res.json({ devices: rows });
}

export async function getDevice(req: Request, res: Response) {
  const [rows] = await pool.query<any[]>(
    `SELECT * FROM devices WHERE id = ?`,
    [req.params.id]
  );
  const device = (rows as any[])[0];
  if (!device) return res.status(404).json({ error: 'not_found' });
  // Un equipo de otro dueno se contesta igual que uno que no existe: decir
  // "prohibido" ya confirmaria que ese equipo existe.
  if (req.servicio?.owner && device.owner !== req.servicio.owner) {
    return res.status(404).json({ error: 'not_found' });
  }

  const [statusRows] = await pool.query<any[]>(
    `SELECT * FROM device_status WHERE device_id = ? ORDER BY reported_at DESC LIMIT 1`,
    [req.params.id]
  );

  const [usageRows] = await pool.query<any[]>(
    `SELECT * FROM device_data_usage WHERE device_id = ?`,
    [req.params.id]
  );

  res.json({
    // Con que visor se abre la vista en vivo: el del servidor de medios o el
    // punto a punto. Lo decide el servidor, que es quien sabe si esta configurado.
    device: {
      ...device,
      vivo_por_servidor: usaServidorDeMedios(device.app_version) || telefonoPorServidor(device.app_version),
    },
    latest_status: (statusRows as any[])[0] || null,
    data_usage: (usageRows as any[])[0] || null,
  });
}

/**
 * Control de camara EN VIVO (zoom, exposicion, balance, enfoque) por HTTP.
 *
 * El dashboard de Space Eye lo manda por su socket; SPACE OS no tiene ese socket
 * (habla con Space Eye por su puerta, con la llave de la instancia), asi que
 * necesita esta ruta para mover la camara mientras mira el vivo. Mismo efecto:
 * se publica 'camera:control' y el equipo lo aplica si esta transmitiendo.
 */
export async function controlDeCamara(req: Request, res: Response) {
  // El mismo formato que el telefono ya entiende (CommandHandler.handleCameraControl):
  // { action, value?, x?, y? }.
  const schema = z.object({
    action: z.enum(['zoom', 'focus', 'lock_focus', 'unlock_focus', 'exposure', 'wb']),
    value: z.union([z.number(), z.string().max(20)]).optional(),
    x: z.number().min(0).max(1).optional(),
    y: z.number().min(0).max(1).optional(),
    // 'false' = aplicalo en el vivo pero NO lo dejes guardado. Lo manda la
    // puerta de SPACE OS por quien no puede fijar el encuadre: alla se sabe que
    // rol tiene la persona, aqui llega la llave de la instancia, que es de
    // admin. Solo quita permiso, nunca lo da, asi que no importa que viaje en
    // el cuerpo: lo peor que puede hacer un cliente con ella es no guardar.
    guardar: z.boolean().optional(),
  }).strict().superRefine((v, ctx) => {
    // La exposicion es un INDICE de compensacion y aqui no tenia tope: el 12
    // de octubre entro un -12 a TLALPAN -el minimo del sensor- y se quedo
    // puesto las 24 horas, que es la sospecha de por que acusa a su camara
    // cada noche. Un indice fuera de este rango no existe en ninguna camara:
    // la APK lo recortaria igual (coerceIn), pero en la base quedaria escrito
    // un numero que nadie puede explicar. Tambien cierra la puerta a que
    // 'exposure' llegue como texto y se guarde un NaN.
    if (v.action !== 'exposure') return;
    const n = Number(v.value);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < -12 || n > 12) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['value'], message: 'exposicion fuera de rango (-12..12, entero)' });
    }
  });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });
  const id = Number(req.params.id);
  const [f] = await pool.query<any[]>(`SELECT owner FROM devices WHERE id = ?`, [id]);
  const d = (f as any[])[0];
  if (!d || (req.servicio?.owner && d.owner !== req.servicio.owner)) return res.status(404).json({ error: 'not_found' });
  await publicarAEquipos('camera:control', { device_id: id, control: parsed.data });
  // La exposicion y el balance que se dejan en el vivo quedan como los del
  // sitio: viajan en camera_ajustes con cada orden de foto y en la vigilancia,
  // y la app (0.16.7+) los aplica al abrir la camara. Antes eran temporales y
  // la foto sin vivo salia con otra luz y otro color (Tlalpan, 12/10/2026).
  // El enfoque fijo ya lo guarda el panel con PUT /camera.
  //
  // Pero solo las deja guardadas el ADMIN (19-oct-2026). Mover el zoom, el
  // enfoque, la luz o el color EN EL VIVO lo puede hacer cualquiera que opere el
  // equipo -es mirar, y se acaba al cerrar la vista: la app no guarda nada de
  // eso-; lo que no puede es que al soltarlo quede cambiado para todos. De estas
  // seis acciones, estas dos eran las unicas que se escribian en la base, asi
  // que eran la unica forma en que mirar dejaba rastro.
  const { action, value } = parsed.data;
  const dejarGuardado = parsed.data.guardar !== false && req.user?.role === 'admin';
  if ((action === 'exposure' || action === 'wb') && dejarGuardado) {
    const clave = action === 'exposure' ? '$.exposicion' : '$.balance';
    const neutro = action === 'exposure' ? Number(value) === 0 : value === 'auto';
    if (neutro) {
      await pool.query(
        `UPDATE devices SET camera_ajustes = JSON_REMOVE(COALESCE(camera_ajustes, JSON_OBJECT()), ?) WHERE id = ?`,
        [clave, id]);
    } else {
      await pool.query(
        `UPDATE devices SET camera_ajustes = JSON_SET(COALESCE(camera_ajustes, JSON_OBJECT()), ?, ?) WHERE id = ?`,
        [clave, action === 'exposure' ? Math.round(Number(value)) : String(value), id]);
    }
  }
  res.json({ ok: true });
}

// Fija la orientacion por defecto del stream (0/90/180/270) para este dispositivo.
// Solo admin (ver ruta). Todos la ven al abrir/recargar la vista en vivo.
export async function setStreamRotation(req: Request, res: Response) {
  const schema = z.object({ rotation: z.number().int().refine((v) => [0, 90, 180, 270].includes(v), 'invalid_rotation') });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });

  // El giro de las fotos va con el de la vista: como se fija la vista asi deben
  // salir las fotos. Las que se toman con el vivo abierto ya salian derechas;
  // las de la vigilancia y las programadas (sin vivo) salian de lado porque
  // photo_rotation se quedaba en 0 (Tlalpan, 12/10/2026). Solo cambia como se
  // MUESTRAN las fotos nuevas: el archivo no se toca (ver photoStorage).
  const [r] = await pool.query<any>(
    `UPDATE devices SET stream_rotation = ?, photo_rotation = ? WHERE id = ?`,
    [parsed.data.rotation, parsed.data.rotation, req.params.id]
  );
  if ((r as any).affectedRows === 0) return res.status(404).json({ error: 'not_found' });
  res.json({ ok: true, rotation: parsed.data.rotation });
}

// Encuadre fijo del dispositivo: que lente usa y cuanto zoom.
//
// El zoom de la vista en vivo no llegaba a las fotos programadas (sin stream, la
// captura abre la camara con Camera2 y no heredaba ningun ajuste). Guardandolo
// aqui, el backend lo mete en el payload de cada TAKE_PHOTO y aplica igual a la
// foto por horario que a la manual. Solo admin (ver ruta).
// Ajustes de imagen del equipo. Lo que no entienda su agente lo ignora, asi que
// un mismo formulario sirve para telefono, Raspberry y camara IP.
const ajustesSchema = z.object({
  centro_x: z.number().min(0).max(1).optional(),
  centro_y: z.number().min(0).max(1).optional(),
  brillo: z.number().min(-1).max(1).optional(),
  contraste: z.number().min(0).max(2).optional(),
  saturacion: z.number().min(0).max(2).optional(),
  nitidez: z.number().min(0).max(2).optional(),
  ev: z.number().min(-10).max(10).optional(),
  awb: z.enum(['auto', 'incandescent', 'tungsten', 'fluorescent', 'indoor', 'daylight', 'cloudy']).optional(),
  // Ganancias manuales de blanco. Son las que sirven contra el tinte morado de
  // la camara sin filtro infrarrojo: el automatico se despista justo con eso.
  awb_rojo: z.number().min(0.1).max(8).nullable().optional(),
  awb_azul: z.number().min(0.1).max(8).nullable().optional(),
  ruido: z.enum(['auto', 'off', 'cdn_off', 'cdn_fast', 'cdn_hq']).optional(),
  // --- Los dos del TELEFONO, que faltaban ---------------------------------
  //
  // `exposicion` y `balance` son los mandos de la APK. Los escribe el vivo con
  // JSON_SET (ver `cameraControl`) y los lee la APK en cada foto, pero NO
  // estaban declarados aqui, y zod borra en silencio lo que no declara.
  //
  // Dos consecuencias, las dos mudas. Al guardar el panel de imagen de un
  // telefono, la exposicion y el balance que el vivo habia dejado puestos se
  // iban: el 200 decia que si. Y el tramo de noche de un telefono guardaba su
  // perfil `{ exposicion: -4 }` como `{}`, asi que las horas quedaban escritas,
  // el perfil vacio, y la pantalla volvia a decir «sin tramo de noche» sin que
  // nada explicara por que. Medido en local el 17-nov-2026 con la pantalla
  // nueva de «Brillo por horas»: el equipo 14 quedo con `{}` y 19:00-07:00.
  //
  // El rango es el mismo que exige el control en vivo (-12..12, entero): un
  // indice fuera de ahi no existe en ninguna camara.
  exposicion: z.number().int().min(-12).max(12).optional(),
  balance: z.enum(['auto', 'daylight', 'cloudy', 'incandescent', 'fluorescent']).optional(),
  // --- Exposicion y lineas de la pantalla ---------------------------------
  // 'brillo' NO sirve para una pantalla de LED: suma luz sobre la imagen ya
  // revelada y no puede devolver un canal recortado. Medido en la Raspberry el
  // 27-ago: el 21.4% de los pixeles de la pantalla tenia un canal pegado en
  // 250. Lo que lo evita es exponer menos, y eso son estos mandos.
  medicion: z.enum(['centre', 'spot', 'average', 'matrix']).optional(),
  // El punto del cuadro donde la Raspberry mide la luz (pi-agent 0.7.24), como
  // tocar la pantalla en el celular. Manda sobre `medicion`. Va sobre el cuadro
  // COMPLETO del sensor, no sobre el recorte del zoom.
  medicion_x: z.number().min(0).max(1).optional(),
  medicion_y: z.number().min(0).max(1).optional(),
  // Exposicion fija en microsegundos (0 = automatico). Al fijarla conviene
  // fijar tambien la ganancia, o la foto queda a merced de la hora del dia.
  obturador: z.number().int().min(0).max(200000).optional(),
  ganancia: z.number().min(0).max(16).optional(),
  // Cuadros a promediar (1 = un disparo, como siempre). Es lo que borra las
  // LINEAS del LED: el patron de bandas cae en fase distinta en cada cuadro
  // -correlacion medida entre dos capturas: -0.10-, asi que promediando N la
  // amplitud baja con la raiz de N. Con 16 cuadros va del 40% al 10%.
  cuadros: z.number().int().min(1).max(32).optional(),
  // Enfoque fijo del sitio. En un espectacular la distancia NO cambia nunca, asi
  // que el autofoco continuo solo estorba: cada vez que pasa un creativo de
  // muchos colores la camara vuelve a buscar foco y la imagen "salta". Con esto
  // el enfoque se bloquea al abrir la vista en vivo, para todos y siempre, sin
  // depender de que alguien se acuerde de pulsar el boton.
  enfoque_fijo: z.boolean().optional(),
  // Donde enfocar antes de bloquear (0..1 sobre el cuadro). Por omision, el
  // centro; conviene apuntarlo a la pantalla, no al cielo.
  enfoque_x: z.number().min(0).max(1).optional(),
  enfoque_y: z.number().min(0).max(1).optional(),
  // Perfil de color del sensor (Raspberry). 'noir' es el que libcamera elige
  // solo con la camara sin filtro infrarrojo, pensado para vigilancia nocturna:
  // de dia deja la imagen lechosa. 'estandar' junto con ganancias de blanco a
  // mano devuelve cielo, nubes y colores naturales.
  perfil: z.enum(['auto', 'noir', 'estandar']).optional(),
  hflip: z.boolean().optional(),
  vflip: z.boolean().optional(),
});

export async function setCamera(req: Request, res: Response) {
  const schema = z.object({
    // 'wide' = gran angular (0.5x). Si el equipo no lo tiene, la APK cae al principal.
    lens: z.enum(['main', 'wide']).optional(),
    zoom: z.number().min(0).max(1).optional(),
    ajustes: ajustesSchema.nullable().optional(),
    // Lo que cambia dentro del tramo de noche, y el tramo (migracion 030). Las
    // horas van en hora LOCAL del sitio y pueden cruzar la medianoche. Mandar
    // null en cualquiera de las tres apaga el tramo.
    ajustes_noche: ajustesSchema.nullable().optional(),
    noche_inicio: z.string().regex(/^\d{1,2}:\d{2}$/).nullable().optional(),
    noche_fin: z.string().regex(/^\d{1,2}:\d{2}$/).nullable().optional(),
    // Giro que se aplica a la foto AL RECIBIRLA. Distinto de stream_rotation,
    // que solo gira la vista en vivo en el navegador y no toca el archivo: hay
    // un equipo con la vista en 90 cuya foto necesita 180.
    photo_rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input', details: parsed.error.flatten() });

  const d = parsed.data;
  const campos: string[] = [];
  const valores: any[] = [];
  if (d.lens !== undefined) { campos.push('camera_lens = ?'); valores.push(d.lens); }
  if (d.zoom !== undefined) { campos.push('camera_zoom = ?'); valores.push(d.zoom); }
  if (d.ajustes !== undefined) {
    campos.push('camera_ajustes = ?');
    valores.push(d.ajustes ? JSON.stringify(d.ajustes) : null);
  }
  if (d.ajustes_noche !== undefined) {
    campos.push('camera_ajustes_noche = ?');
    valores.push(d.ajustes_noche ? JSON.stringify(d.ajustes_noche) : null);
  }
  if (d.noche_inicio !== undefined) { campos.push('noche_inicio = ?'); valores.push(d.noche_inicio || null); }
  if (d.noche_fin !== undefined) { campos.push('noche_fin = ?'); valores.push(d.noche_fin || null); }
  if (d.photo_rotation !== undefined) { campos.push('photo_rotation = ?'); valores.push(d.photo_rotation); }
  if (!campos.length) return res.status(400).json({ error: 'no_fields' });

  const [r] = await pool.query<any>(
    `UPDATE devices SET ${campos.join(', ')} WHERE id = ?`,
    [...valores, req.params.id]
  );
  if ((r as any).affectedRows === 0) return res.status(404).json({ error: 'not_found' });
  res.json({ ok: true, ...d });
}

// Guarda la posicion de la marca de informacion (overlay) del dispositivo.
// x/y = centro del bloque de texto en % (0-100). Solo admin (ver ruta).
export async function setOverlay(req: Request, res: Response) {
  const styleSchema = z.object({
    size: z.number().min(0.5).max(8).optional(),
    weight: z.enum(['normal', 'bold']).optional(),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    shadow: z.boolean().optional(),
    bg: z.boolean().optional(),
    align: z.enum(['left', 'center', 'right']).optional(),
    letterSpacing: z.number().min(-0.5).max(2).optional(),
    lineSpacing: z.number().min(0.8).max(3).optional(),
  }).optional();
  const schema = z.object({
    x: z.number().min(0).max(100),
    y: z.number().min(0).max(100),
    enabled: z.boolean().optional(),
    style: styleSchema,
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });

  const { x, y, enabled, style } = parsed.data;
  const sets = ['overlay_x = ?', 'overlay_y = ?'];
  const values: any[] = [x, y];
  if (enabled !== undefined) { sets.push('overlay_enabled = ?'); values.push(enabled); }
  if (style !== undefined) { sets.push('overlay_style = ?'); values.push(JSON.stringify(style)); }

  const [r] = await pool.query<any>(`UPDATE devices SET ${sets.join(', ')} WHERE id = ?`, [...values, req.params.id]);
  if ((r as any).affectedRows === 0) return res.status(404).json({ error: 'not_found' });
  res.json({ ok: true, overlay_x: x, overlay_y: y, overlay_enabled: enabled ?? true, overlay_style: style ?? null });
}

export async function updateDevice(req: Request, res: Response) {
  const schema = z.object({
    name: z.string().optional(),
    billboard_code: z.string().optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    group_id: z.number().nullable().optional(),
    status: z.enum(['active', 'inactive', 'maintenance', 'provisioning']).optional(),
    // Coordenadas del sitio. Estan en la tabla desde el principio y con indice
    // (idx_devices_location), pero no habia por donde escribirlas: ninguna
    // pantalla de la flota tiene posicion. Ademas de ubicarla en un mapa, es lo
    // que permite calcular la luz de SU sitio -amanecer, mediodia solar,
    // atardecer-, y esa luz es la que decide si la foto sale con rayas o limpia:
    // a mediodia el obturador se acorta y el parpadeo del LED aparece en bandas.
    // Sin coordenadas, las franjas de las fotos se eligen a ojo.
    lat: z.number().min(-90).max(90).nullable().optional(),
    lng: z.number().min(-180).max(180).nullable().optional(),
    stream_quality: z.enum(['low', 'medium', 'high']).optional(),
    capture_quality: z.enum(['low', 'medium', 'high']).optional(),
    pinned: z.boolean().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });

  const fields = Object.entries(parsed.data).filter(([, v]) => v !== undefined);
  if (fields.length === 0) return res.status(400).json({ error: 'no_fields' });

  const sets = fields.map(([k]) => `${k} = ?`).join(', ');
  const values = fields.map(([, v]) => v);

  await pool.query(`UPDATE devices SET ${sets} WHERE id = ?`, [...values, req.params.id]);
  res.json({ ok: true });
}

// Elimina un dispositivo y todo lo asociado (fotos, estado, comandos, logs caen
// por FK ON DELETE CASCADE; los archivos de fotos se borran del almacenamiento).
export async function deleteDevice(req: Request, res: Response) {
  const id = req.params.id;
  const [rows] = await pool.query<any[]>(`SELECT id FROM devices WHERE id = ?`, [id]);
  if (!(rows as any[])[0]) return res.status(404).json({ error: 'not_found' });

  const [photos] = await pool.query<any[]>(
    `SELECT storage_path, thumbnail_path FROM photos WHERE device_id = ?`,
    [id]
  );
  for (const p of photos as any[]) {
    await deleteStored(p.storage_path);
    if (p.thumbnail_path) await deleteStored(p.thumbnail_path);
  }

  await pool.query(`DELETE FROM devices WHERE id = ?`, [id]);
  res.json({ ok: true });
}

// Version del APK publicado, para que el dashboard sepa quien esta atrasado.
// Que version hay publicada para CADA tipo de equipo.
//
// Antes solo devolvia la del APK, y el dashboard comparaba con ella a todo el
// mundo: una PC con "pc-agent 1.1.0" nunca coincide con "0.13.0", asi que salia
// "atrasado" para siempre, incluso recien actualizada. Con la Raspberry el
// problema seria peor, porque ahi el boton de actualizar es lo unico que evita
// un viaje al sitio y hay que poder confiar en lo que dice.
//
// Los campos del APK siguen en la raiz para no romper a quien ya los leia.
export function appVersion(_req: Request, res: Response) {
  res.json({ ...apkInfo(), agente_pc: agentePcInfo(), agente_pi: agentePiInfo() });
}

/** Zona en que estan los sitios: lo que marca el reloj cuando se dice "las 7". */
export const ZONA_DEL_SITIO = 'America/Mexico_City';

/** Los campos JSON llegan como texto o ya parseados segun el driver. */
function ajustesJson(valor: any): Record<string, any> | null {
  if (!valor) return null;
  if (typeof valor !== 'string') return valor;
  try { return JSON.parse(valor); } catch { return null; }
}

// Lente y zoom guardados del equipo, para adjuntarlos a las ordenes de foto.
export async function encuadreDe(deviceId: number, ahora: Date = new Date()) {
  const [rows] = await pool.query<any[]>(
    `SELECT camera_lens, camera_zoom, camera_ajustes,
            camera_ajustes_noche, noche_inicio, noche_fin
       FROM devices WHERE id = ?`,
    [deviceId]
  );
  const d = (rows as any[])[0];
  if (!d) return {};

  // Los ajustes finos (color, exposicion, centro del recorte) viajan con el
  // encuadre en TODAS las ordenes de foto y de vista en vivo. Solo se mandan si
  // hay algo configurado, para no engordar cada orden sin necesidad.
  //
  // Y dentro del tramo de noche se encima lo que ese tramo declare (migracion
  // 030). Se ENCIMA, no sustituye: quien configura el brillo de noche no quiere
  // perder el centro del recorte ni el balance de blancos del sitio. Por eso un
  // perfil de noche con una sola clave cambia esa sola clave.
  const dia = ajustesJson(d.camera_ajustes);
  const noche = ajustesJson(d.camera_ajustes_noche);
  const esDeNoche = !!noche && !!d.noche_inicio && !!d.noche_fin &&
    enTramo(ahora, String(d.noche_inicio), String(d.noche_fin), ZONA_DEL_SITIO);
  const ajustes = esDeNoche ? { ...(dia ?? {}), ...noche } : dia;

  return {
    camera_lens: d.camera_lens || 'main',
    camera_zoom: Number(d.camera_zoom) || 0,
    ...(ajustes && Object.keys(ajustes).length ? { camera_ajustes: ajustes } : {}),
  };
}

export async function sendCommand(req: Request, res: Response) {
  const schema = z.object({
    command_type: z.enum(['TAKE_PHOTO', 'START_STREAM', 'STOP_STREAM', 'UPDATE_CONFIG', 'REBOOT_APP', 'SYNC_SCHEDULE', 'CHANGE_QUALITY', 'UPDATE_APP', 'REBOOT_DEVICE']),
    payload: z.any().optional(),
    priority: z.number().min(1).max(9).default(5),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });

  const deviceId = req.params.id;
  const { command_type, priority } = parsed.data;
  let { payload } = parsed.data;

  // El encuadre fijo del equipo viaja en la orden: asi la APK lo aplica tanto si
  // toma la foto durante un stream como si abre la camara desde cero. Tambien en
  // START_STREAM, para que la vista en vivo muestre el mismo encuadre que tendra
  // la foto (si no, se encuadraria contra algo distinto de lo que se recibe).
  if (command_type === 'TAKE_PHOTO' || command_type === 'START_STREAM') {
    payload = { ...(payload ?? {}), ...(await encuadreDe(Number(deviceId))) };
    // ESTA foto, con otro encuadre, SIN cambiar el del sitio.
    //
    // Antes no habia forma: la foto salia siempre al encuadre guardado, asi que
    // quien queria una toma mas cerrada tenia que pulsar "Fijar encuadre" -y eso
    // cambia el sitio para todos, tira el catalogo de creativos del equipo y lo
    // deja un dia sin reconocer nada-. Era la causa, no la mala intencion: en
    // G500 tres pantallas acabaron torcidas asi.
    //
    // Ahora se pide con la orden y vale solo para esta captura. No se escribe en
    // la base, no sale en ninguna otra foto y la programada sigue usando el
    // encuadre del sitio. Por eso va en un campo aparte y no reutilizando
    // camera_zoom: el encuadre fijo tiene que seguir siendo lo que manda por
    // omision, y lo de una vez tiene que pedirse a proposito.
    const t = (payload as any).encuadre_temporal;
    delete (payload as any).encuadre_temporal;
    if (t && typeof t === 'object') {
      const z = Number(t.zoom);
      if (Number.isFinite(z)) (payload as any).camera_zoom = Math.min(1, Math.max(0, z));
      if (t.lens === 'main' || t.lens === 'wide') (payload as any).camera_lens = t.lens;
      if (t.ajustes && typeof t.ajustes === 'object') {
        (payload as any).camera_ajustes = { ...((payload as any).camera_ajustes ?? {}), ...t.ajustes };
      }
    }
  }

  // La orden de actualizar lleva de donde bajar el programa, su huella y que
  // version se espera: el equipo verifica antes de instalar y no reinstala la
  // misma.
  //
  // Cada tipo de equipo baja lo suyo. Los telefonos, el APK; las PCs con camara
  // IP, su propio ejecutable. Antes esto solo contemplaba Android, asi que a un
  // sitio con PC no habia forma de actualizarlo por red: habia que ir. Y se noto
  // -REVOLUCION 267 llevaba TRES versiones de atraso sin que se viera en el
  // dashboard, porque el numero de version no cambiaba.
  if (command_type === 'UPDATE_APP') {
    // En el espejo, los equipos de V1 (los de la flota de siempre) NO se
    // actualizan desde aqui: la app nueva viene con la direccion de este
    // servidor y el telefono se mudaria solo, sin control. Se actualizan desde
    // V1, o se mudan a proposito (docs/MUDANZA_DE_EQUIPOS.md). Los equipos
    // propios del espejo (ids >= BASE_PROPIO) si se actualizan.
    if (esDeV1(Number(deviceId))) {
      return res.status(409).json({
        error: 'espejo_no_actualiza_equipos_de_v1',
        mensaje: 'Este equipo es de la flota de V1: se actualiza alla, o se muda primero.',
      });
    }
    const [filas] = await pool.query<any[]>(`SELECT app_version FROM devices WHERE id = ?`, [deviceId]);
    const version = String((filas as any[])[0]?.app_version || '');

    const esPc = /^pc-agent/i.test(version);
    const esPi = /^pi-agent/i.test(version);

    // Cada tipo de equipo baja lo suyo: los telefonos el APK, las PCs con camara
    // IP su ejecutable, y la Raspberry un paquete con su codigo. Hasta la v0.2.0
    // del pi-agent esta rama contestaba "sin_actualizacion_remota" y la Pi era el
    // unico equipo de la flota que seguia exigiendo viajar al sitio.
    const publicado = esPc ? agentePcInfo() : esPi ? agentePiInfo() : apkInfo();
    if (!publicado.disponible) {
      return res.status(409).json({
        error: esPc ? 'agente_no_publicado' : esPi ? 'agente_pi_no_publicado' : 'apk_no_publicado',
      });
    }

    const archivo = esPc ? 'SpaceEyeAgente.exe'
      : esPi ? 'space-eye-pi-agent.tar.gz'
      : 'space-eye.apk';

    payload = {
      url: `${env.PUBLIC_BASE_URL || ''}/${archivo}`,
      sha256: publicado.sha256,
      version_code: publicado.version_code,
      version: publicado.version,
      ...(payload ?? {}),
    };
  }

  // Equipos que transmiten por el servidor de medios: se les da una ruta al azar
  // y de un solo uso. El equipo recibe a donde publicar y el dashboard de donde
  // ver; la ruta deja de existir en cuanto se corta la transmision.
  let stream: { modo: string; whep: string } | null = null;
  let sesionNueva: Partial<SesionDeVista> | null = null;
  // Cada pestaña se identifica sola: casi todos entran con la misma cuenta, asi
  // que el usuario no sirve para saber quien se fue.
  const visor = typeof payload?.visor === 'string' ? payload.visor.slice(0, 64) : '';

  // Alguien deja de mirar. Si quedan otros viendo, la transmision sigue: antes
  // el primero que cerraba le cortaba el video a todos. `forzar` es para cuando
  // hay que reabrir de verdad (cambio de lente: es otra camara fisica).
  if (command_type === 'STOP_STREAM' && visor && !payload?.forzar) {
    const quedan = quitarEspectador(Number(deviceId), visor);
    if (quedan > 0) return res.json({ command_id: null, siguen_mirando: quedan });
  }

  if (command_type === 'START_STREAM') {
    const [filas] = await pool.query<any[]>(`SELECT app_version FROM devices WHERE id = ?`, [deviceId]);
    const version = (filas as any[])[0]?.app_version;
    const porServidorDeMedios = usaServidorDeMedios(version);
    const telefonoRepartido = telefonoPorServidor(version);
    const abierta = sesionDeVista(Number(deviceId));

    // Ya hay alguien viendo este equipo. Antes esto no se comprobaba y la segunda
    // persona se llevaba la camara: el primero se quedaba con la imagen congelada
    // (telefonos) o en negro (relay), sin ningun aviso para ninguno de los dos.
    if (abierta) {
      if (abierta.modo === 'relay' && abierta.whep) {
        // El servidor de medios reparte el MISMO video a cuantos quieran verlo, y
        // al equipo no le cuesta un byte de mas: publica una sola vez. Asi que se
        // le devuelve la transmision que ya esta corriendo, sin molestar al
        // equipo con otra orden. Vale para la Raspberry, las PCs y los telefonos.
        if (visor) unirEspectador(Number(deviceId), visor);
        return res.json({
          command_id: null,
          compartida: true,
          con: abierta.nombre,
          desde: new Date(abierta.desde).toISOString(),
          stream: { modo: 'relay', whep: abierta.whep },
        });
      }

      // Punto a punto (telefonos sin servidor de medios, o una foto que el
      // servidor esta tomando por la vista): cada espectador seria OTRA conexion
      // de video saliendo del telefono, o sea el doble de datos moviles. No se
      // comparte a proposito; se avisa quien la tiene.
      return res.status(409).json({
        error: 'vista_ocupada',
        con: abierta.nombre,
        desde: new Date(abierta.desde).toISOString(),
        minutos: Math.max(1, Math.round((Date.now() - abierta.desde) / 60000)),
      });
    }

    if (porServidorDeMedios) {
      const medios = servidorDeMedios();
      if (!medios) return res.status(503).json({ error: 'servidor_de_medios_no_configurado' });
      const clave = crypto.randomBytes(12).toString('hex');
      payload = {
        ...(payload ?? {}),
        publish_url: `rtsp://${medios.user}:${medios.pass}@${medios.host}:${medios.rtsp}/${clave}`,
      };
      // La direccion que abrira el NAVEGADOR. Con dominio publico va por el
      // proxy en https; sin el, por IP y puerto como hasta ahora.
      stream = {
        modo: 'relay',
        whep: medios.whepBase
          ? `${medios.whepBase}/${clave}/whep`
          : `http://${medios.host}:${medios.webrtc}/${clave}/whep`,
      };
    } else if (telefonoRepartido) {
      // El telefono no cambia nada: manda su oferta por el socket como siempre.
      // Quien la contesta es el backend, entregandosela al servidor de medios
      // (deviceSocket.ts). Los navegadores ven desde ahi.
      const medios = servidorDeMedios()!;
      const clave = crypto.randomBytes(12).toString('hex');
      stream = {
        modo: 'relay',
        whep: medios.whepBase
          ? `${medios.whepBase}/${clave}/whep`
          : `http://${medios.host}:${medios.webrtc}/${clave}/whep`,
      };
      sesionNueva = { whip: whipDe(clave) };
    }

    // La sesion se anota ANTES de mandarle la orden al equipo: su oferta de
    // video puede volver en menos de lo que tarda el resto de esta funcion, y
    // tiene que encontrar ya a donde entregarse.
    const [u] = await pool.query<any[]>(`SELECT full_name FROM users WHERE id = ?`, [req.user!.uid]);
    // Red de seguridad: ninguna transmision queda viva mas de 3 minutos aunque
    // el navegador nunca mande el STOP_STREAM (pestaña cerrada, red caida...).
    armStreamWatchdog(Number(deviceId));
    // Se anota quien abrio la vista, para poder decirselo al siguiente que llegue.
    registrarSesion(Number(deviceId), {
      ...(sesionNueva ?? {}),
      userId: req.user!.uid,
      nombre: (u as any[])[0]?.full_name || 'otro usuario',
      desde: Date.now(),
      modo: stream ? 'relay' : 'p2p',
      whep: stream?.whep,
    });
    if (visor) unirEspectador(Number(deviceId), visor);
  }

  const commandId = await ordenarEquipo(Number(deviceId), command_type, payload, {
    prioridad: priority, creadoPor: req.user!.uid,
  });

  if (command_type === 'STOP_STREAM') {
    disarmStreamWatchdog(Number(deviceId));
  }

  res.json({ command_id: commandId, ...(stream ? { stream } : {}) });
}

/**
 * Foto ya, en varios equipos a la vez.
 *
 * Antes solo se podia pedir entrando al detalle de cada equipo, uno por uno: una
 * ronda de evidencia de toda la flota eran seis pantallas y seis esperas. Sin
 * device_ids se le pide a todos los que no estan dados de baja.
 */
/** Manda una orden a un equipo y devuelve su id. */
async function enviarOrden(
  deviceId: number,
  tipo: string,
  payload: any,
  userId: number | null,
  scheduleId: number | null = null,
) {
  return ordenarEquipo(deviceId, tipo, payload, { prioridad: 1, creadoPor: userId, scheduleId });
}

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Cuanto se le da a la camara para abrirse y asentar enfoque y exposicion antes
// de disparar, y cuanto se espera despues para que la foto suba antes de cortar.
const ESPERA_CAMARA_MS = 6000;
const ESPERA_SUBIDA_MS = 7000;

/**
 * Foto tomada DESDE la vista en vivo, para que todas salgan iguales.
 *
 * El problema que resuelve: en los telefonos hay dos formas de tomar una foto y
 * dan resultados distintos. Con la vista en vivo abierta la foto sale de la
 * sesion de camara que ya lleva rato funcionando -enfoque y exposicion
 * asentados, encuadre del sitio aplicado, orientacion la del visor-. Sin visor,
 * las APK anteriores a la v0.12.0 abren la camara en frio y disparan al
 * instante: sale desenfocada y con otro encuadre.
 *
 * En vez de esperar a que alguien pueda ir a cada sitio a instalar la APK nueva,
 * el servidor hace lo mismo que haria una persona: abre la vista, toma la foto y
 * cierra. Asi TODAS las fotos salen por el mismo camino.
 *
 * No cuesta datos moviles extra: si nadie esta mirando, la conexion de video
 * nunca llega a establecerse y el telefono no transmite nada. Solo viaja el
 * ofrecimiento inicial, que son un par de kilobytes.
 *
 * NO se hace en la Raspberry ni en las camaras IP: ahi el agente CORTA la
 * transmision para poder tomar la foto (es el mismo sensor), asi que abrir el
 * stream antes no aportaria nada y si gastaria ancho de banda de subida.
 */
export async function capturaPorStream(
  eq: any,
  opciones: { userId?: number | null; scheduleId?: number | null; extra?: any } = {},
) {
  const userId = opciones.userId ?? null;
  const scheduleId = opciones.scheduleId ?? null;
  const encuadre = await encuadreDe(eq.id);
  const yaAbierta = sesionDeVista(eq.id);

  try {
    if (!yaAbierta) {
      await enviarOrden(eq.id, 'START_STREAM', encuadre, userId);
      armStreamWatchdog(eq.id);
      registrarSesion(eq.id, {
        userId,
        nombre: scheduleId ? 'una foto programada' : 'una captura automática',
        desde: Date.now(),
        modo: 'p2p',
      });
      await dormir(ESPERA_CAMARA_MS);
    }

    // La orientacion del visor viaja en la orden: es lo que hace que la foto
    // quede como se ve en la vista en vivo.
    const giro = Number(eq.stream_rotation) || 0;
    await enviarOrden(
      eq.id,
      'TAKE_PHOTO',
      { ...(opciones.extra ?? {}), ...encuadre, ...(giro ? { rotation: giro } : {}) },
      userId,
      scheduleId,
    );

    if (!yaAbierta) {
      await dormir(ESPERA_SUBIDA_MS);
      // Si mientras tanto una persona abrio el visor, no se le corta.
      const ahora = sesionDeVista(eq.id);
      if (!ahora || ahora.userId === userId) {
        await stopStream(eq.id, 'captura terminada');
      }
    }
  } catch (err) {
    console.error(`[captura] equipo ${eq.id}:`, (err as any)?.message);
    // Que no quede una transmision colgada por un fallo a media orquestacion.
    if (!yaAbierta) await stopStream(eq.id, 'fallo en la captura').catch(() => {});
  }
}

export async function capturarAhora(req: Request, res: Response) {
  const schema = z.object({
    device_ids: z.array(z.number()).optional(),
    // Por omision la foto se toma desde la vista en vivo, para que todas salgan
    // iguales. `via_stream: false` vuelve a la captura directa de siempre.
    via_stream: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });

  const columnas = `id, name, online, app_version, stream_rotation`;
  let equipos: any[];
  if (parsed.data.device_ids?.length) {
    const [filas] = await pool.query<any[]>(
      `SELECT ${columnas} FROM devices WHERE id IN (?)`,
      [parsed.data.device_ids]
    );
    equipos = filas as any[];
  } else {
    const [filas] = await pool.query<any[]>(
      `SELECT ${columnas} FROM devices WHERE status NOT IN ('inactive','maintenance') ORDER BY name`
    );
    equipos = filas as any[];
  }

  if (equipos.length === 0) return res.status(404).json({ error: 'sin_equipos' });

  const porStream = parsed.data.via_stream !== false;
  const resultado: { device_id: number; name: string; online: boolean; via: string }[] = [];

  for (const eq of equipos) {
    // La Raspberry y las camaras IP van por el camino directo: ahi la foto ya
    // sale de la misma configuracion, y abrir el stream solo gastaria subida.
    const usaVisor = porStream && !usaServidorDeMedios(eq.app_version) && !!eq.online;

    if (usaVisor) {
      // En segundo plano: son ~13 segundos por equipo y el navegador no puede
      // quedarse esperando. Todos arrancan a la vez, no en fila.
      void capturaPorStream(eq, { userId: req.user!.uid });
    } else {
      await enviarOrden(eq.id, 'TAKE_PHOTO', await encuadreDe(eq.id), req.user!.uid);
    }

    resultado.push({
      device_id: eq.id,
      name: eq.name,
      online: !!eq.online,
      via: usaVisor ? 'vista en vivo' : 'directa',
    });
  }

  // Los equipos apagados reciben la orden cuando vuelvan, si no vencio antes:
  // se avisa cuantos son para que nadie espere una foto que no va a llegar.
  res.json({
    enviados: resultado.length,
    en_linea: resultado.filter(r => r.online).length,
    por_vista_en_vivo: resultado.filter(r => r.via === 'vista en vivo').length,
    segundos_aprox: resultado.some(r => r.via === 'vista en vivo')
      ? Math.round((ESPERA_CAMARA_MS + ESPERA_SUBIDA_MS) / 1000)
      : 0,
    equipos: resultado,
  });
}

// --- PHOTOS ---
/**
 * La ULTIMA foto de cada equipo (23-dic-2026), para la lista de Dispositivos.
 *
 * SPACE OS pedia las 60 fotos mas recientes de la flota y de ahi sacaba la
 * ultima de cada equipo. Eran dos problemas: ordenar y CONTAR todas las fotos
 * de la flota en cada visita (lento, y peor cada dia), y que un equipo en
 * vigilancia continua llenaba las 60 y los demas se quedaban sin miniatura.
 * Aqui se busca una por equipo, por el indice (device_id, taken_at).
 */
export async function listUltimasFotos(req: Request, res: Response) {
  const params: any[] = [];
  let alcance = '';
  if (req.servicio?.owner) { alcance = ` AND d.owner = ?`; params.push(req.servicio.owner); }
  const [rows] = await pool.query<any[]>(
    `SELECT p.*,
            DATE_ADD(p.taken_at, INTERVAL d.clock_offset_s SECOND) AS taken_at,
            p.taken_at AS taken_at_equipo, d.clock_offset_s,
            d.name as device_name,
            d.overlay_x, d.overlay_y, d.overlay_enabled, d.overlay_style
       FROM devices d
       JOIN photos p ON p.id = (
         SELECT p2.id FROM photos p2 WHERE p2.device_id = d.id ORDER BY p2.taken_at DESC LIMIT 1
       )
      WHERE 1=1${alcance}`,
    params,
  );
  const fotos = firmarFilas(rows as any[]).map((p) => ({
    ...p,
    gps_lat: p.gps_lat == null ? null : Number(p.gps_lat),
    gps_lng: p.gps_lng == null ? null : Number(p.gps_lng),
  }));
  res.json({ photos: fotos });
}

export async function listPhotos(req: Request, res: Response) {
  const { device_id, campaign_id, from, to, source, creativo, page = '1', limit = '20' } = req.query;
  // `taken_at` sale corregido con el desfase del reloj del equipo (migracion
  // 018). Se corrige AL LEER y no al guardar: asi el crudo sigue en la tabla
  // -es el unico testigo de que ese reloj esta mal- y poner el desfase en 0
  // deshace la correccion sin restaurar nada.
  // `campaign_name`: de que campana es la prueba. La galeria sabia QUE una foto
  // es de campana (p.source) pero no DE CUAL, y la pantalla no podia decirlo.
  let sql = `SELECT p.*,
                    DATE_ADD(p.taken_at, INTERVAL d.clock_offset_s SECOND) AS taken_at,
                    p.taken_at AS taken_at_equipo, d.clock_offset_s,
                    d.name as device_name,
                    d.overlay_x, d.overlay_y, d.overlay_enabled, d.overlay_style,
                    c.name as campaign_name
             FROM photos p JOIN devices d ON p.device_id = d.id
             LEFT JOIN campaigns c ON c.id = p.campaign_id WHERE 1=1`;
  // Las condiciones se escriben UNA vez y las usan la lista y el conteo.
  //
  // Antes eran dos juegos distintos: la lista filtraba por fecha, origen y
  // equipo, y el conteo solo por equipo. El total salia de mas en cuanto habia
  // un filtro de fecha -«1 de 3204» con doce fotos en pantalla- y la pantalla
  // tenia que taparlo diciendo «filtradas» en vez del numero. Con el mismo
  // `donde` para las dos, el total es el total y se puede decir cuantas fotos
  // tiene una campana, que es justo lo que hacia falta para los comprobantes.
  //
  // Y sigue llevando el alcance del servicio, que es lo que de verdad no puede
  // faltar: sin `d.owner` en el conteo, una llave de instancia recibia sus
  // pocas fotos pero el total de toda la flota. No ve contenido ajeno, pero
  // sabe cuanto hay, y la paginacion se vuelve mentira.
  const donde: string[] = [];
  const params: any[] = [];

  // Mismo alcance que en la lista de equipos: una foto pertenece a su equipo.
  if (req.servicio?.owner) { donde.push(`d.owner = ?`); params.push(req.servicio.owner); }

  if (device_id) { donde.push(`p.device_id = ?`); params.push(device_id); }
  // Las fotos de una campana son DOS cosas, y las dos son comprobantes:
  //
  //   · las que se pidieron PARA ella (p.campaign_id, la prueba de campana);
  //   · y todas en las que salio su anuncio, aunque la foto fuera por horario.
  //
  // Lo segundo es lo que se pidio el 24-nov-2026 -«en fotos programadas sale
  // un creativo de la campana»- y hasta la 035 no se podia preguntar: la foto
  // no sabia que anuncio ensenaba (034) y el anuncio no sabia de quien era.
  // Juntarlas aqui es lo que hace que el numero de la tarjeta de la campana
  // sea el numero de comprobantes que de verdad hay.
  if (campaign_id) {
    donde.push(`(p.campaign_id = ? OR EXISTS (
      SELECT 1 FROM device_creatives dc
       WHERE dc.device_id = p.device_id AND dc.phash = p.creativo AND dc.campaign_id = ?))`);
    params.push(campaign_id, campaign_id);
  }
  if (from) { donde.push(`p.taken_at >= ?`); params.push(from); }
  if (to) { donde.push(`p.taken_at <= ?`); params.push(to); }
  if (source) { donde.push(`p.source = ?`); params.push(source); }
  // Todas las fotos en las que salio ESTE creativo (034): los comprobantes de
  // una campana, sin abrirlas una por una.
  if (creativo) { donde.push(`p.creativo = ?`); params.push(String(creativo).toLowerCase()); }

  const filtros = donde.length ? ` AND ${donde.join(' AND ')}` : '';
  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `${sql}${filtros} ORDER BY p.taken_at DESC LIMIT ? OFFSET ?`,
    [...params, Number(limit), offset]
  );

  const [countResult] = await pool.query<any[]>(
    `SELECT COUNT(*) as total FROM photos p JOIN devices d ON d.id = p.device_id WHERE 1=1${filtros}`,
    params,
  );

  // Las rutas salen FIRMADAS: /storage exige firma desde el 2026-09-14.
  // GPS como NUMERO: mysql2 entrega las DECIMAL como texto ("19.43260000") y
  // SPACE OS lo formatea con toFixed; con texto su ficha del equipo tronaba
  // entera en cuanto un telefono mandaba ubicacion (g500, 09/10).
  const fotos = firmarFilas(rows as any[]).map((p) => ({
    ...p,
    gps_lat: p.gps_lat == null ? null : Number(p.gps_lat),
    gps_lng: p.gps_lng == null ? null : Number(p.gps_lng),
  }));
  // De que campana son, cuando se esta mirando una sola. Es el mismo caso que
  // el creativo -un filtro al que se llega desde otra pantalla- y la galeria
  // necesita poder titularlo: un `campaign_id=7` en la barra de direcciones no
  // le dice a nadie que esta mirando los comprobantes de Dessea.
  let campanaNombre: string | null = null;
  if (campaign_id) {
    const [ca] = await pool.query<any[]>(`SELECT name FROM campaigns WHERE id = ?`, [campaign_id]);
    campanaNombre = (ca as any[])[0]?.name ?? null;
  }

  let creativoNombre: string | null = null;
  if (creativo) {
    const [c] = await pool.query<any[]>(
      `SELECT nombre FROM device_creatives WHERE phash = ? AND nombre IS NOT NULL LIMIT 1`,
      [String(creativo).toLowerCase()]
    );
    creativoNombre = (c as any[])[0]?.nombre ?? null;
  }

  // `exacto` lo dice el SERVIDOR y no lo adivina la pantalla.
  //
  // SPACE OS y Space Eye se despliegan por separado: la pantalla nueva puede
  // estar hablando con un Space Eye viejo, cuyo total si era aproximado. Si
  // fuera la pantalla la que decidiera «ya es exacto», ensenaria un numero
  // redondo y falso en toda instancia sin actualizar. Al venir en la respuesta,
  // la de antes no lo manda, la pantalla no lo ve y sigue siendo prudente.
  res.json({
    photos: fotos,
    total: (countResult as any[])[0]?.total || 0,
    exacto: true,
    // De quien son, cuando se esta mirando un solo creativo: con eso la
    // galeria puede titular el filtro y nombrar el paquete que se baja.
    //
    // La consulta va aqui, suelta, y no importando una funcion de
    // `creativos.controller`: ese modulo ya importa de este (`encuadreDe`), y
    // hacerlo en los dos sentidos crea un ciclo que hoy funciona de milagro
    // -porque ambas se llaman dentro de funciones- y revienta el dia que
    // alguien mueva una constante al nivel del modulo.
    creativo_nombre: creativoNombre,
    campana_nombre: campanaNombre,
  });
}

// Elimina una foto tomada por error: borra archivos (full + thumb) y la fila.
// La FK ON DELETE CASCADE elimina tambien su verificacion si existiera.
export async function deletePhoto(req: Request, res: Response) {
  const [rows] = await pool.query<any[]>(
    `SELECT p.storage_path, p.thumbnail_path, d.owner
       FROM photos p JOIN devices d ON d.id = p.device_id WHERE p.id = ?`,
    [req.params.id]
  );
  const photo = (rows as any[])[0];
  // Una foto de un equipo de otro dueno se contesta como si no existiera, igual
  // que en la lista: una llave de instancia no borra lo de otra (23-dic-2026).
  if (!photo || (req.servicio?.owner && photo.owner !== req.servicio.owner)) {
    return res.status(404).json({ error: 'not_found' });
  }

  await deleteStored(photo.storage_path);
  if (photo.thumbnail_path) await deleteStored(photo.thumbnail_path);
  await pool.query(`DELETE FROM photos WHERE id = ?`, [req.params.id]);

  res.json({ ok: true });
}

/**
 * Borrar VARIAS fotos de una vez (23-dic-2026). La galeria borraba las
 * elegidas una por una -veinte fotos, veinte viajes, con su "3/20"-. Ahora va
 * una sola orden con la lista. Solo se borran las del alcance de quien pide;
 * las demas se ignoran como si no existieran. Devuelve cuales se borraron, para
 * que la pantalla deje elegidas solo las que no.
 */
const MAX_BORRAR_DE_UNA_VEZ = 500;
export async function deletePhotos(req: Request, res: Response) {
  const crudos = Array.isArray(req.body?.ids) ? req.body.ids : null;
  if (!crudos) return res.status(400).json({ error: 'invalid_input' });
  const ids = [...new Set(crudos.map(Number).filter((n: number) => Number.isInteger(n) && n > 0))] as number[];
  if (!ids.length) return res.json({ ok: true, borradas: [] });
  if (ids.length > MAX_BORRAR_DE_UNA_VEZ) return res.status(400).json({ error: 'demasiadas', max: MAX_BORRAR_DE_UNA_VEZ });

  const params: any[] = [ids];
  let alcance = '';
  if (req.servicio?.owner) { alcance = ` AND d.owner = ?`; params.push(req.servicio.owner); }
  const [rows] = await pool.query<any[]>(
    `SELECT p.id, p.storage_path, p.thumbnail_path
       FROM photos p JOIN devices d ON d.id = p.device_id
      WHERE p.id IN (?)${alcance}`,
    params,
  );
  const fotos = rows as any[];
  if (!fotos.length) return res.json({ ok: true, borradas: [] });

  // Primero el renglon: si se cae a la mitad, una foto sin renglon es un
  // archivo huerfano; un renglon sin archivo seria una foto rota en la galeria.
  await pool.query(`DELETE FROM photos WHERE id IN (?)`, [fotos.map((f) => f.id)]);
  // Los archivos de 8 en 8: rapido sin ahogar el disco ni el almacenamiento.
  for (let i = 0; i < fotos.length; i += 8) {
    await Promise.all(fotos.slice(i, i + 8).flatMap((f) => [
      deleteStored(f.storage_path).catch(() => {}),
      f.thumbnail_path ? deleteStored(f.thumbnail_path).catch(() => {}) : Promise.resolve(),
    ]));
  }
  res.json({ ok: true, borradas: fotos.map((f) => Number(f.id)) });
}

// Registros remotos de un device (para diagnostico de equipos en campo).
export async function listDeviceLogs(req: Request, res: Response) {
  const { level, limit = '100' } = req.query;
  let sql = `SELECT id, level, category, message, metadata, logged_at
             FROM device_logs WHERE device_id = ?`;
  const params: any[] = [req.params.id];

  if (level && level !== 'all') {
    sql += ` AND level = ?`;
    params.push(level);
  }
  sql += ` ORDER BY logged_at DESC LIMIT ?`;
  params.push(Math.min(Number(limit) || 100, 500));

  const [rows] = await pool.query(sql, params);
  res.json({ logs: rows });
}

// --- SCHEDULES ---
export async function listSchedules(req: Request, res: Response) {
  const [rows] = await pool.query(
    `SELECT s.*, d.name as device_name, g.name as group_name, c.name as campaign_name,
       (SELECT COUNT(*) FROM photos p WHERE p.schedule_id = s.id) as fotos,
       (SELECT COUNT(*) FROM photos p WHERE p.schedule_id = s.id
          AND p.taken_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) as fotos_semana
     FROM schedules s
     LEFT JOIN devices d ON s.device_id = d.id
     LEFT JOIN device_groups g ON s.group_id = g.id
     LEFT JOIN campaigns c ON s.campaign_id = c.id
     ORDER BY s.active DESC, s.name ASC`
  );
  res.json({ schedules: rows });
}

const ventanaSchema = z.object({
  ini: z.string().regex(/^\d{1,2}:\d{2}$/),
  fin: z.string().regex(/^\d{1,2}:\d{2}$/),
});

const scheduleSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  device_id: z.number().nullable().optional(),
  group_id: z.number().nullable().optional(),
  campaign_id: z.number().nullable().optional(),
  frequency_type: z.enum(['interval', 'cron', 'specific_times', 'random_windows']),
  interval_minutes: z.number().int().min(1).optional(),
  cron_expression: z.string().optional(),
  specific_times: z.array(z.string()).optional(),
  windows: z.array(ventanaSchema).optional(),
  timezone: z.string().default('America/Mexico_City'),
  valid_from: z.string().nullable().optional(),
  valid_until: z.string().nullable().optional(),
});

/**
 * El schedule debe traer los datos de su tipo de frecuencia.
 *
 * Sin equipo, grupo ni campana NO es un error: significa "toda la flota", que es
 * lo que se quiere casi siempre con seis equipos. No hay ningun grupo dado de
 * alta, asi que obligar a elegir destino solo dejaba la opcion de uno por uno.
 */
function revisarSchedule(d: any): string | null {
  // Al editar, estos campos vienen de la base y segun el driver pueden llegar
  // como texto en vez de arreglo.
  const comoLista = (v: any) => (typeof v === 'string' ? (() => { try { return JSON.parse(v); } catch { return null; } })() : v);

  if (d.frequency_type === 'interval' && !d.interval_minutes) return 'falta_intervalo';
  if (d.frequency_type === 'cron' && !d.cron_expression) return 'falta_cron';
  if (d.frequency_type === 'specific_times' && !comoLista(d.specific_times)?.length) return 'faltan_horas';
  if (d.frequency_type === 'random_windows' && !ventanasValidas(comoLista(d.windows))) return 'faltan_franjas';
  return null;
}

export async function createSchedule(req: Request, res: Response) {
  const parsed = scheduleSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input', details: parsed.error.flatten() });

  const d = parsed.data;
  const falla = revisarSchedule(d);
  if (falla) return res.status(400).json({ error: falla });

  // El primer disparo se calcula igual que los siguientes. Antes se guardaba la
  // hora actual para todo lo que no fuera un intervalo, asi que un horario de
  // "8 de la manana" tomaba una foto en el instante mismo de crearlo.
  const nextFire = proximoDisparo(d, false);

  const [result] = await pool.query<any>(
    `INSERT INTO schedules (name, description, device_id, group_id, campaign_id, frequency_type,
       interval_minutes, cron_expression, specific_times, windows, timezone, valid_from, valid_until, next_fire_at, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [d.name, d.description ?? null, d.device_id ?? null, d.group_id ?? null, d.campaign_id ?? null,
     d.frequency_type, d.interval_minutes ?? null, d.cron_expression ?? null,
     d.specific_times ? JSON.stringify(d.specific_times) : null,
     d.windows ? JSON.stringify(d.windows) : null,
     d.timezone, d.valid_from ?? null, d.valid_until ?? null, nextFire, req.user!.uid]
  );

  res.json({ schedule_id: (result as any).insertId, next_fire_at: nextFire });
}

export async function updateSchedule(req: Request, res: Response) {
  const parsed = scheduleSchema.partial().extend({ active: z.boolean().optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input', details: parsed.error.flatten() });

  const cambios = Object.entries(parsed.data).filter(([, v]) => v !== undefined);
  if (cambios.length === 0) return res.status(400).json({ error: 'no_fields' });

  const [filas] = await pool.query<any[]>(`SELECT * FROM schedules WHERE id = ?`, [req.params.id]);
  const actual = (filas as any[])[0];
  if (!actual) return res.status(404).json({ error: 'not_found' });

  // Se valida y se reprograma sobre el schedule COMPLETO (lo guardado mas lo que
  // cambia), no sobre el parche suelto: si no, cambiar solo las franjas dejaba el
  // proximo disparo apuntando a las franjas viejas.
  const fusion: any = { ...actual, ...parsed.data };
  const falla = revisarSchedule(fusion);
  if (falla) return res.status(400).json({ error: falla });

  const campos = cambios.map(([k]) => `${k} = ?`);
  const valores: any[] = cambios.map(([k, v]) =>
    (k === 'specific_times' || k === 'windows') ? JSON.stringify(v) : v
  );

  // Reprogramar cuando cambia el cuando, o cuando se reactiva un schedule
  // pausado (su next_fire_at quedo en el pasado y no significa nada).
  const cambioElCuando = cambios.some(([k]) =>
    ['frequency_type', 'interval_minutes', 'cron_expression', 'specific_times', 'windows', 'timezone'].includes(k)
  );
  const seReactiva = parsed.data.active === true && !actual.active;

  if (cambioElCuando || seReactiva) {
    campos.push('next_fire_at = ?');
    valores.push(proximoDisparo(fusion, false));
  }

  await pool.query(`UPDATE schedules SET ${campos.join(', ')} WHERE id = ?`, [...valores, req.params.id]);
  res.json({ ok: true });
}

export async function deleteSchedule(req: Request, res: Response) {
  await pool.query(`DELETE FROM schedules WHERE id = ?`, [req.params.id]);
  res.json({ ok: true });
}

// --- CAMPAIGNS ---
export async function listCampaigns(req: Request, res: Response) {
  const [rows] = await pool.query(
    `SELECT c.*,
       (SELECT COUNT(*) FROM campaign_devices cd WHERE cd.campaign_id = c.id) as device_count,
       -- La MISMA cuenta que devuelve la galeria al filtrar por esta campana
       -- (035). Si contara solo p.campaign_id, la tarjeta diria 12 y al
       -- pulsarla saldrian 400: el numero es la etiqueta del enlace y tiene
       -- que ser el numero al que lleva.
       (SELECT COUNT(*) FROM photos p
         WHERE p.campaign_id = c.id
            OR EXISTS (SELECT 1 FROM device_creatives dc
                        WHERE dc.device_id = p.device_id AND dc.phash = p.creativo
                          AND dc.campaign_id = c.id)) as photo_count
     FROM campaigns c ORDER BY c.created_at DESC`
  );
  // creative_path se muestra con <img> en la pantalla de campanas: va firmada.
  res.json({ campaigns: firmarFilas(rows as any[]) });
}

export async function createCampaign(req: Request, res: Response) {
  const schema = z.object({
    name: z.string().min(1),
    advertiser: z.string().optional(),
    start_date: z.string(),
    end_date: z.string(),
    verification_enabled: z.boolean().default(false),
    expected_text: z.string().optional(),
    min_ssim_score: z.number().default(0.7),
    max_phash_distance: z.number().default(10),
    device_ids: z.array(z.number()).optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' });

  const d = parsed.data;

  const [result] = await pool.query<any>(
    `INSERT INTO campaigns (name, advertiser, start_date, end_date, verification_enabled,
       expected_text, min_ssim_score, max_phash_distance, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [d.name, d.advertiser ?? null, d.start_date, d.end_date, d.verification_enabled,
     d.expected_text ?? null, d.min_ssim_score, d.max_phash_distance, req.user!.uid]
  );

  const campaignId = (result as any).insertId;

  if (d.device_ids && d.device_ids.length > 0) {
    const values = d.device_ids.map(did => [campaignId, did]);
    await pool.query(
      `INSERT INTO campaign_devices (campaign_id, device_id) VALUES ?`,
      [values]
    );
  }

  res.json({ campaign_id: campaignId });
}

/**
 * Sube la creatividad de referencia de una campana.
 *
 * Es la imagen contra la que se compara lo que hay en la pantalla. Sin ella la
 * campana no puede verificarse ni buscarse: el sistema no sabe que esta buscando.
 * Faltaba en la pantalla de campanas, asi que la unica campana existente llevaba
 * la verificacion activada sin poder hacer nada.
 *
 * Se guarda con la foto del sitio, no en la base: son imagenes de varios cientos
 * de kilobytes.
 */
export async function subirCreatividad(req: Request, res: Response) {
  if (!req.file) return res.status(400).json({ error: 'sin_archivo' });

  const campaignId = Number(req.params.id);
  const [filas] = await pool.query<any[]>(`SELECT id FROM campaigns WHERE id = ?`, [campaignId]);
  if (!(filas as any[])[0]) return res.status(404).json({ error: 'not_found' });

  const ext = req.file.mimetype === 'image/png' ? 'png' : 'jpg';
  // Se normaliza a un tamano razonable: la referencia se usa para comparar
  // formas y color, no hace falta que pese lo que la original.
  const imagen = await sharp(req.file.buffer)
    .resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
    .toBuffer();

  const ruta = await storeBuffer(
    `creatividades/${campaignId}/referencia.${ext}`,
    imagen,
    req.file.mimetype
  );

  // creative_sha: el equipo vuelve a bajar la referencia solo si cambia.
  // origen_sha: lo manda SPACE OS al sincronizar, para no resubir el mismo arte.
  const origenSha = typeof req.body?.origen_sha === 'string' && /^[0-9a-f]{64}$/.test(req.body.origen_sha)
    ? req.body.origen_sha : null;
  await pool.query(
    `UPDATE campaigns SET creative_path = ?, creative_sha = ?, origen_sha = COALESCE(?, origen_sha) WHERE id = ?`,
    [ruta, crypto.createHash('sha256').update(imagen).digest('hex'), origenSha, campaignId]
  );
  // Firmada tambien aqui: la vista previa se pinta con esta misma respuesta.
  res.json({ ok: true, creative_path: firmar(ruta) });
}

/** Editar una campana: datos, vigencia, verificacion y equipos. */
export async function actualizarCampana(req: Request, res: Response) {
  const schema = z.object({
    name: z.string().min(1).optional(),
    advertiser: z.string().nullable().optional(),
    start_date: z.string().optional(),
    end_date: z.string().optional(),
    active: z.boolean().optional(),
    verification_enabled: z.boolean().optional(),
    expected_text: z.string().nullable().optional(),
    device_ids: z.array(z.number()).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input', details: parsed.error.flatten() });

  const d = parsed.data;
  const campaignId = Number(req.params.id);

  const campos = Object.entries(d).filter(([k, v]) => k !== 'device_ids' && v !== undefined);
  if (campos.length) {
    await pool.query(
      `UPDATE campaigns SET ${campos.map(([k]) => `${k} = ?`).join(', ')} WHERE id = ?`,
      [...campos.map(([, v]) => v), campaignId]
    );
  }

  // Los equipos se reemplazan enteros: es lo que espera quien edita la lista.
  if (d.device_ids) {
    await pool.query(`DELETE FROM campaign_devices WHERE campaign_id = ?`, [campaignId]);
    if (d.device_ids.length) {
      await pool.query(
        `INSERT INTO campaign_devices (campaign_id, device_id) VALUES ?`,
        [d.device_ids.map((id) => [campaignId, id])]
      );
    }
  }

  res.json({ ok: true });
}

/**
 * Borra una campana. Sus fotos se quedan (son comprobantes): solo pierden la
 * liga (photos.campaign_id es ON DELETE SET NULL).
 *
 * - Las que llegan solas de SPACE OS (origen 'spaceos:...') no se borran aqui:
 *   la siguiente sincronizacion las devolveria. Se quitan desde Operaciones.
 * - Las automaticas (origen 'auto') las recrearia la siguiente pasada mientras
 *   su creativo siga en rotacion: se marca el creativo para que no (039).
 */
export async function borrarCampana(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'invalid_input' });
  const [filas] = await pool.query<any[]>(
    `SELECT id, name, origen, origen_id, creative_path FROM campaigns WHERE id = ?`, [id]);
  const c = (filas as any[])[0];
  if (!c) return res.status(404).json({ error: 'not_found' });
  if (String(c.origen ?? '').startsWith('spaceos:')) {
    return res.status(409).json({ error: 'de_operaciones', mensaje: 'Esta campaña llega de Operaciones: se quita desde ahí.' });
  }

  if (c.origen === 'auto') {
    const m = /^creativo:(\d+)$/.exec(String(c.origen_id ?? ''));
    if (m) await pool.query(`UPDATE device_creatives SET sin_campana_auto = 1 WHERE id = ?`, [Number(m[1])]);
  }
  await pool.query(`DELETE FROM campaigns WHERE id = ?`, [id]);

  // El arte se borra si ninguna otra campana lo usa.
  if (c.creative_path) {
    const [otras] = await pool.query<any[]>(
      `SELECT COUNT(*) n FROM campaigns WHERE creative_path = ?`, [c.creative_path]);
    if (!Number((otras as any[])[0]?.n)) await deleteStored(String(c.creative_path)).catch(() => null);
  }
  res.json({ ok: true, id, nombre: c.name });
}

export async function getCampaign(req: Request, res: Response) {
  const [rows] = await pool.query<any[]>(
    `SELECT * FROM campaigns WHERE id = ?`,
    [req.params.id]
  );
  const campaign = (rows as any[])[0];
  if (!campaign) return res.status(404).json({ error: 'not_found' });

  const [devices] = await pool.query(
    `SELECT d.id, d.name, d.billboard_code
     FROM devices d JOIN campaign_devices cd ON d.id = cd.device_id
     WHERE cd.campaign_id = ?`,
    [req.params.id]
  );

  res.json({ campaign, devices });
}

// --- VERIFICATIONS ---
export async function listVerifications(req: Request, res: Response) {
  const { campaign_id, is_correct, page = '1', limit = '20' } = req.query;
  let sql = `SELECT v.*, p.storage_path, p.thumbnail_path,
                    DATE_ADD(p.taken_at, INTERVAL d.clock_offset_s SECOND) AS taken_at,
                    d.name as device_name
             FROM verifications v
             JOIN photos p ON v.photo_id = p.id
             JOIN devices d ON p.device_id = d.id
             WHERE 1=1`;
  const params: any[] = [];

  if (campaign_id) { sql += ` AND v.campaign_id = ?`; params.push(campaign_id); }
  if (is_correct !== undefined) { sql += ` AND v.is_correct = ?`; params.push(is_correct === 'true'); }

  const offset = (Number(page) - 1) * Number(limit);
  sql += ` ORDER BY v.processed_at DESC LIMIT ? OFFSET ?`;
  params.push(Number(limit), offset);

  const [rows] = await pool.query(sql, params);
  res.json({ verifications: firmarFilas(rows as any[]) });
}
