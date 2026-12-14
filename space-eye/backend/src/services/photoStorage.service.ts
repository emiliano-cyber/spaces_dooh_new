// backend/src/services/photoStorage.service.ts
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import sharp from 'sharp';
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import { env } from '../config/env';
import { pool } from '../config/database';
import { verificationQueue } from './verification.service';
import { firmar } from '../utils/firmaArchivos';

const s3 = new S3Client({
  endpoint: env.SPACES_ENDPOINT,
  region: env.SPACES_REGION,
  credentials: { accessKeyId: env.SPACES_KEY, secretAccessKey: env.SPACES_SECRET },
  forcePathStyle: false,
});

// Directorio raiz para fotos en modo local (servido por Express en /storage).
const STORAGE_ROOT = path.resolve(process.cwd(), env.STORAGE_DIR);

/** Carpeta donde viven las fotos en modo local (para medir el disco). */
export function carpetaDeFotos(): string | null {
  return env.STORAGE_DRIVER === 'local' ? STORAGE_ROOT : null;
}

// Guarda un objeto y devuelve la ruta/URL que se almacenara en la BD y usara el frontend.
async function putObject(key: string, body: Buffer, contentType: string): Promise<string> {
  if (env.STORAGE_DRIVER === 'local') {
    const dest = path.join(STORAGE_ROOT, key);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, body);
    // Ruta relativa servida por el backend: <img src="/storage/...">
    return `/storage/${key}`;
  }
  await s3.send(new PutObjectCommand({
    Bucket: env.SPACES_BUCKET, Key: key, Body: body, ContentType: contentType,
  }));
  return key;
}

// Guarda un buffer arbitrario (p.ej. el PDF de evidencia o las imagenes
// alineada/diff generadas por el ai-worker) y devuelve su ruta/URL almacenable.
export async function storeBuffer(key: string, body: Buffer, contentType: string): Promise<string> {
  return putObject(key, body, contentType);
}

// Borra un objeto almacenado (foto o thumbnail) tanto en local como en Spaces.
// Silencioso: si el archivo ya no existe no es un error.
export async function deleteStored(storagePath: string): Promise<void> {
  try {
    if (storagePath.startsWith('/storage/')) {
      const key = storagePath.replace(/^\/storage\//, '');
      await fs.unlink(path.join(STORAGE_ROOT, key)).catch(() => {});
    } else if (env.STORAGE_DRIVER === 'spaces') {
      await s3.send(new DeleteObjectCommand({ Bucket: env.SPACES_BUCKET, Key: storagePath }));
    }
  } catch {
    /* borrado best-effort */
  }
}

// Lee de vuelta un objeto guardado (local o en Spaces). Lo usa la referencia de
// campana que baja el equipo: se reduce aqui y no viaja la original.
export async function leerStored(storagePath: string): Promise<Buffer> {
  if (storagePath.startsWith('/storage/')) {
    const key = storagePath.replace(/^\/storage\//, '');
    const ruta = path.join(STORAGE_ROOT, key);
    // Nada de salirse de la carpeta de fotos con un "../" en la ruta guardada.
    if (!ruta.startsWith(STORAGE_ROOT + path.sep)) throw new Error('ruta_invalida');
    return fs.readFile(ruta);
  }
  const res = await fetch(resolveStorageUrl(storagePath), { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

// Convierte una storage_path guardada en BD a una URL descargable por el worker.
// - Ya es http(s): se devuelve tal cual.
// - Empieza con '/': modo local, se antepone PUBLIC_BASE_URL.
// - En otro caso: se asume clave de Spaces/S3 y se construye la URL publica.
export function resolveStorageUrl(storagePath: string): string {
  if (/^https?:\/\//i.test(storagePath)) return storagePath;
  // El ai-worker descarga esto con un GET pelado, sin cabeceras, asi que la
  // autorizacion tiene que ir DENTRO de la URL. Vigencia larga a proposito: la
  // verificacion pasa por una cola y puede tardar en salir de ella.
  if (storagePath.startsWith('/')) return `${env.PUBLIC_BASE_URL}${firmar(storagePath, 24 * 3600)}`;
  return `${env.SPACES_ENDPOINT}/${env.SPACES_BUCKET}/${storagePath}`;
}

interface UploadParams {
  deviceId: number;
  fileBuffer: Buffer;
  mimetype: string;
  taken_at: Date;
  command_id?: number;
  schedule_id?: number;
  campaign_id?: number;
  gps_lat?: number;
  gps_lng?: number;
  source: string;
  watermark_baked?: boolean;
  phash?: string;
}

/** Origenes de foto que el equipo entrega ya con la orientacion del vivo. */
const FOTOS_YA_DERECHAS = new Set(['falla', 'creative_change', 'campana']);

/**
 * Agentes que NO giran la foto al tomarla, traiga la orden `rotation` o no:
 * la Raspberry (`pi-agent x.y.z`) y la PC (`pc-agent x.y.z`). Misma regla que
 * usa el dashboard para saber que paquete mandarles al actualizar.
 */
export function agenteIgnoraGiro(appVersion?: string | null): boolean {
  return /^(pi|pc)-agent/i.test(String(appVersion ?? ''));
}

/** Si la orden que pidio la foto le dijo a la app cuanto girarla. */
async function ordenTraeGiro(commandId?: number | null): Promise<boolean> {
  if (!commandId) return false;
  const [filas] = await pool.query<any[]>(`SELECT payload FROM commands WHERE id = ?`, [commandId]);
  let p = (filas as any[])[0]?.payload;
  if (typeof p === 'string') { try { p = JSON.parse(p); } catch { p = null; } }
  return p != null && typeof p === 'object' && Number.isFinite(Number(p.rotation));
}

/**
 * Cuanto habria que girar ESTA foto al mostrarla (photo_rotation). No se toca
 * el archivo. No se gira si la app ya la entrego derecha: ver ordenTraeGiro.
 */
export async function giroAlMostrar(deviceId: number, commandId?: number | null, source?: string | null): Promise<number> {
  try {
    // Las fotos de la VIGILANCIA (evidencia de falla, creativo nuevo, prueba
    // de campaña) ya salen del equipo giradas con la orientacion del vivo
    // (Monitor: camara.enderezar(jpeg, rotation)). Girarlas otra vez al
    // mostrarlas las dejaba de lado (Magnocentro, 12/10/2026).
    if (source && FOTOS_YA_DERECHAS.has(source)) return 0;
    // La app endereza la foto (con o sin visor abierto) SOLO si la orden le dijo
    // como: payload.rotation, que manda el boton de la vista en vivo. El boton de
    // la ficha, la vigilancia y las programadas no lo mandan: esas salen crudas,
    // haya vivo abierto o no, y se giran al mostrarlas (Tlalpan, 12/10/2026).
    // Antes se suponia que "hay vivo abierto" = "ya viene derecha", y la foto de
    // la ficha con un vivo abierto en otra pestaña salia de lado.
    const [filas] = await pool.query<any[]>(
      `SELECT photo_rotation, app_version FROM devices WHERE id = ?`,
      [deviceId]
    );
    const fila = (filas as any[])[0];
    // Solo la APK obedece `payload.rotation` al tomar la foto. La Raspberry y la
    // PC la ignoran y suben la foto CRUDA aunque la orden traiga el giro: si se
    // creyera que ya viene derecha, sale de cabeza (Prueba Insurgentes, Pi
    // montada al reves, 9-dic-2026). Su vigilancia si endereza: eso lo cubre
    // FOTOS_YA_DERECHAS, arriba.
    if (!agenteIgnoraGiro(fila?.app_version) && await ordenTraeGiro(commandId)) return 0;
    const giro = Number(fila?.photo_rotation) || 0;
    return [90, 180, 270].includes(giro) ? giro : 0;
  } catch {
    return 0; // ante la duda, no se gira
  }
}

export async function uploadPhoto(p: UploadParams) {
  // El origen lo decide el servidor, no el equipo. La APK manda "on_demand"
  // siempre (esta escrito fijo en CommandHandler), asi que una foto por horario
  // llegaba etiquetada como manual y el historial quedaba inservible para
  // distinguir la evidencia programada. Si la foto trae schedule_id, vino de una
  // programacion: punto. Asi queda bien tambien en los equipos que no se pueden
  // actualizar por red.
  const source = p.schedule_id ? 'scheduled' : p.source;

  const id = randomUUID();
  const date = p.taken_at.toISOString().slice(0, 10);
  const ext = p.mimetype === 'image/jpeg' ? 'jpg' : 'png';
  const fullPath = `photos/${date}/${p.deviceId}/${id}.${ext}`;
  const thumbPath = `thumbs/${date}/${p.deviceId}/${id}.jpg`;

  const meta = await sharp(p.fileBuffer).metadata();
  const thumb = await sharp(p.fileBuffer).resize(400, 400, { fit: 'inside' }).jpeg({ quality: 70 }).toBuffer();

  const [storedFull, storedThumb] = await Promise.all([
    putObject(fullPath, p.fileBuffer, p.mimetype),
    putObject(thumbPath, thumb, 'image/jpeg'),
  ]);

  const [result] = await pool.query<any>(
    `INSERT INTO photos
     (device_id, campaign_id, command_id, schedule_id, storage_path, thumbnail_path,
      file_size_bytes, width, height, taken_at, gps_lat, gps_lng, source, watermark_baked, phash,
      display_rotation)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [p.deviceId, p.campaign_id ?? null, p.command_id ?? null, p.schedule_id ?? null,
     storedFull, storedThumb, p.fileBuffer.length, meta.width, meta.height, p.taken_at,
     p.gps_lat ?? null, p.gps_lng ?? null, source, p.watermark_baked ?? true,
     p.phash ? p.phash.toLowerCase() : null,
     await giroAlMostrar(p.deviceId, p.command_id, source)]
  );

  if (p.campaign_id) {
    const [c] = await pool.query<any[]>(
      `SELECT verification_enabled FROM campaigns WHERE id = ?`,
      [p.campaign_id]
    );
    if ((c as any[])[0]?.verification_enabled) {
      await verificationQueue.add('verify', { photo_id: (result as any).insertId });
      await pool.query(`UPDATE photos SET verification_status='queued' WHERE id=?`, [(result as any).insertId]);
    }
  }
  return { photo_id: (result as any).insertId, storage_path: storedFull };
}
