// ============================================================================
//  almacenamiento.controller.ts — cuanto espacio queda, el respaldo de cada mes
//  y liberar espacio (9-dic-2026, migracion 038).
// ----------------------------------------------------------------------------
//  Tres reglas, por las que existe este archivo tal como es:
//
//   1. NADA SE BORRA SOLO. El sistema mide, avisa y deja listo el respaldo; una
//      persona lo descarga y una persona decide liberar el mes.
//   2. Un mes solo se libera si ya se DESCARGO su respaldo, y nunca el mes en
//      curso. Lo que se borra es exactamente lo que iba en el ZIP.
//   3. El ZIP no se guarda: se arma al descargarlo. Guardarlo duplicaria las
//      fotos justo cuando el disco esta por llenarse.
//
//  Las fotos que el sistema necesita para trabajar NO se borran nunca: la
//  referencia de cada creativo del catalogo (su primera y su ultima foto) y la
//  evidencia de cada falla de pantalla. Van en el ZIP igual que las demas.
// ============================================================================
import { Request, Response } from 'express';
import { promises as fs } from 'fs';
import archiver from 'archiver';
import sharp from 'sharp';
import { pool } from '../config/database';
import { carpetaDeFotos, deleteStored, leerStored } from '../services/photoStorage.service';

// La Ciudad de Mexico no cambia de horario desde oct-2022: UTC-6 todo el ano.
// Con desfase fijo, CONVERT_TZ funciona aunque MySQL no tenga cargadas las
// tablas de zonas horarias (en el contenedor no las tiene).
const DESFASE_MX = '-06:00';
const MES_LOCAL = `DATE_FORMAT(CONVERT_TZ(p.taken_at, '+00:00', '${DESFASE_MX}'), '%Y-%m')`;
const MES_VALIDO = /^\d{4}-(0[1-9]|1[0-2])$/;

// Las fotos que el sistema usa para trabajar: no se liberan nunca.
const PROTEGIDA = `(
  EXISTS (SELECT 1 FROM device_creatives dc WHERE dc.photo_id = p.id OR dc.photo_id_ultima = p.id)
  OR EXISTS (SELECT 1 FROM pantalla_fallas pf WHERE pf.photo_id = p.id OR pf.photo_recuperacion_id = p.id)
)`;

// Lo que se aparta para el sistema, la base y las imagenes: el aviso cuenta
// contra lo que queda DESPUES de esto, no contra el disco vacio.
const RESERVA_MIN_BYTES = 5 * 1024 ** 3;
const RESERVA_FRACCION = 0.1;
// La miniatura de cada foto no tiene su tamano en la base: medida en os el
// 9-dic, ~15 KB contra ~600 KB de la foto. Se cuenta como un 3% mas.
const FACTOR_MINIATURA = 1.03;

export type Nivel = 'ok' | 'aviso' | 'critico';

/** Mes en curso en la Ciudad de Mexico, `YYYY-MM`. */
export function mesEnCurso(ahora = new Date()): string {
  return new Date(ahora.getTime() - 6 * 3600 * 1000).toISOString().slice(0, 7);
}

/**
 * Que tan grave esta el espacio. Manda lo PEOR de dos medidas: el porcentaje
 * usado del disco y cuantos dias faltan al ritmo actual (un disco al 50% que
 * se llena en 5 dias es mas urgente que uno al 85% que no crece).
 */
export function nivelDeEspacio(usoPct: number, diasParaLlenar: number | null): Nivel {
  if (usoPct >= 90 || (diasParaLlenar !== null && diasParaLlenar < 7)) return 'critico';
  if (usoPct >= 80 || (diasParaLlenar !== null && diasParaLlenar < 30)) return 'aviso';
  return 'ok';
}

/** Quien hace la accion: la persona de SPACE OS si viene por su puerta. */
function quien(req: Request): string {
  const u = String(req.headers['x-spaceos-usuario'] || '').replace(/[^ -~À-ſ]/g, '').slice(0, 150).trim();
  return u || `usuario ${(req as any).user?.uid ?? '?'}`;
}

async function disco(): Promise<{ total: number; libre: number } | null> {
  const carpeta = carpetaDeFotos();
  if (!carpeta) return null;
  try {
    const s = await fs.statfs(carpeta);
    return { total: s.blocks * s.bsize, libre: s.bavail * s.bsize };
  } catch {
    return null;
  }
}

// GET /api/almacenamiento
export async function resumen(_req: Request, res: Response) {
  const d = await disco();
  const [[fotos]] = await pool.query<any[]>(
    `SELECT COUNT(*) AS n, COALESCE(SUM(file_size_bytes), 0) AS bytes FROM photos`,
  );
  const [[semana]] = await pool.query<any[]>(
    `SELECT COALESCE(SUM(file_size_bytes), 0) AS bytes,
            GREATEST(1, LEAST(7, DATEDIFF(NOW(), MIN(taken_at)) + 1)) AS dias
       FROM photos WHERE taken_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`,
  );
  const [meses] = await pool.query<any[]>(
    `SELECT ${MES_LOCAL} AS mes, COUNT(*) AS fotos, COALESCE(SUM(p.file_size_bytes), 0) AS bytes,
            SUM(${PROTEGIDA}) AS protegidas,
            MIN(p.taken_at) AS desde, MAX(p.taken_at) AS hasta
       FROM photos p GROUP BY mes ORDER BY mes DESC`,
  );
  const [registros] = await pool.query<any[]>(`SELECT * FROM respaldos_mes`);
  const porMes = new Map((registros as any[]).map((r) => [r.mes, r]));

  const bytesFotos = Math.round(Number(fotos.bytes) * FACTOR_MINIATURA);
  const ritmoDia = Math.round((Number(semana.bytes) * FACTOR_MINIATURA) / Number(semana.dias || 1));
  let disponible: number | null = null;
  let usoPct = 0;
  let dias: number | null = null;
  if (d) {
    const reserva = Math.max(RESERVA_MIN_BYTES, d.total * RESERVA_FRACCION);
    disponible = Math.max(0, Math.floor(d.libre - reserva));
    usoPct = Math.round(((d.total - d.libre) / d.total) * 1000) / 10;
    dias = ritmoDia > 0 ? Math.floor(disponible / ritmoDia) : null;
  }
  const actual = mesEnCurso();

  res.json({
    disco: d ? { total: d.total, libre: d.libre, disponible, uso_pct: usoPct } : null,
    fotos: { cantidad: Number(fotos.n), bytes: bytesFotos },
    ritmo_bytes_dia: ritmoDia,
    dias_para_llenar: dias,
    nivel: d ? nivelDeEspacio(usoPct, dias) : 'ok',
    meses: (meses as any[]).map((m) => {
      const r = porMes.get(m.mes);
      const enCurso = m.mes === actual;
      return {
        mes: m.mes,
        fotos: Number(m.fotos),
        bytes: Math.round(Number(m.bytes) * FACTOR_MINIATURA),
        protegidas: Number(m.protegidas) || 0,
        desde: m.desde,
        hasta: m.hasta,
        en_curso: enCurso,
        descargado_en: r?.descargado_en ?? null,
        descargado_por: r?.descargado_por ?? null,
        descargas: r?.descargas ?? 0,
        // Si llegaron fotos DESPUES de la ultima descarga, ese respaldo ya no
        // es completo: hay que bajarlo otra vez antes de liberar.
        respaldo_al_dia: !!r?.descargado_en && Number(r.fotos_respaldadas) >= Number(m.fotos),
        liberado_en: r?.liberado_en ?? null,
        liberado_por: r?.liberado_por ?? null,
        fotos_borradas: r?.fotos_borradas ?? 0,
        se_puede_liberar: !enCurso && !!r?.descargado_en
          && Number(r.fotos_respaldadas) >= Number(m.fotos)
          && Number(m.fotos) - (Number(m.protegidas) || 0) > 0,
      };
    }),
    // Lo que se libera y lo que no, dicho por el servidor para que la pantalla
    // no lo invente.
    reglas: {
      aviso_pct: 80,
      critico_pct: 90,
      se_conservan: 'La referencia de cada creativo del catálogo y la evidencia de cada falla de pantalla.',
    },
  });
}

/** Nombre de archivo seguro dentro del ZIP. */
function limpio(t: string): string {
  return String(t || 'equipo').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 ._-]+/g, '').trim().replace(/\s+/g, '_').slice(0, 60) || 'equipo';
}

// GET /api/almacenamiento/respaldos/:mes/zip
export async function descargarMes(req: Request, res: Response) {
  const mes = String(req.params.mes);
  if (!MES_VALIDO.test(mes)) return res.status(400).json({ error: 'mes_invalido' });

  const [filas] = await pool.query<any[]>(
    `SELECT p.id, p.storage_path, p.taken_at, p.source, p.width, p.height, p.file_size_bytes, p.display_rotation,
            DATE_FORMAT(CONVERT_TZ(p.taken_at, '+00:00', '${DESFASE_MX}'), '%Y-%m-%d') AS dia,
            DATE_FORMAT(CONVERT_TZ(p.taken_at, '+00:00', '${DESFASE_MX}'), '%H-%i-%s') AS hora,
            d.id AS device_id, d.name AS equipo, c.name AS campana
       FROM photos p
       JOIN devices d ON d.id = p.device_id
       LEFT JOIN campaigns c ON c.id = p.campaign_id
      WHERE ${MES_LOCAL} = ?
      ORDER BY p.taken_at`,
    [mes],
  );
  const lista = filas as any[];
  if (!lista.length) return res.status(404).json({ error: 'mes_sin_fotos' });

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="respaldo-fotos-${mes}.zip"`);
  res.setHeader('Cache-Control', 'no-store');

  // Las fotos ya son JPEG: comprimirlas otra vez cuesta CPU y no ahorra nada.
  const zip = archiver('zip', { store: true });
  let fallo = false;
  zip.on('error', () => { fallo = true; res.destroy(); });
  zip.pipe(res);

  const indice = ['id,equipo,fecha,hora,origen,campana,ancho,alto,bytes,archivo'];
  let faltantes = 0;
  for (const f of lista) {
    if (fallo || res.destroyed) break;
    const archivo = `${limpio(f.equipo)}_${f.device_id}/${f.dia}/${f.hora}_${f.id}.jpg`;
    try {
      let jpeg = await leerStored(f.storage_path);
      // La foto se guarda como sale del sensor y se gira AL MOSTRARLA
      // (display_rotation). En el respaldo tiene que salir como se ve en el
      // panel: una camara montada al reves daria un ZIP de fotos de cabeza.
      const giro = Number(f.display_rotation) || 0;
      if ([90, 180, 270].includes(giro)) jpeg = await sharp(jpeg).rotate(giro).jpeg({ quality: 92 }).toBuffer();
      zip.append(jpeg, { name: archivo, date: new Date(f.taken_at) });
    } catch {
      faltantes++;
      continue;
    }
    const campana = String(f.campana ?? '').replace(/"/g, '""');
    indice.push(`${f.id},"${String(f.equipo).replace(/"/g, '""')}",${f.dia},${f.hora.replace(/-/g, ':')},${f.source},"${campana}",${f.width},${f.height},${f.file_size_bytes},${archivo}`);
  }
  if (fallo || res.destroyed) return;
  zip.append('﻿' + indice.join('\r\n') + '\r\n', { name: 'indice.csv' });
  if (faltantes) zip.append(`${faltantes} foto(s) del mes no se pudieron leer del almacenamiento y no van en este respaldo.\r\n`, { name: 'AVISO.txt' });
  await zip.finalize();

  // Solo cuenta como respaldo una descarga que se mando ENTERA.
  res.on('finish', () => {
    pool.query(
      `INSERT INTO respaldos_mes (mes, descargado_en, descargado_por, descargas, fotos_respaldadas)
       VALUES (?, NOW(), ?, 1, ?)
       ON DUPLICATE KEY UPDATE descargado_en = NOW(), descargado_por = VALUES(descargado_por),
         descargas = descargas + 1, fotos_respaldadas = VALUES(fotos_respaldadas)`,
      [mes, quien(req), lista.length - faltantes],
    ).catch(() => {});
  });
}

// POST /api/almacenamiento/respaldos/:mes/liberar   { confirmar: "YYYY-MM" }
export async function liberarMes(req: Request, res: Response) {
  const mes = String(req.params.mes);
  if (!MES_VALIDO.test(mes)) return res.status(400).json({ error: 'mes_invalido' });
  if (String(req.body?.confirmar ?? '') !== mes) {
    return res.status(400).json({ error: 'confirmacion_no_coincide', detalle: `Escribe ${mes} para confirmar.` });
  }
  if (mes >= mesEnCurso()) return res.status(409).json({ error: 'mes_en_curso' });

  const [[r]] = await pool.query<any[]>(`SELECT * FROM respaldos_mes WHERE mes = ?`, [mes]);
  if (!r?.descargado_en) return res.status(409).json({ error: 'sin_respaldo', detalle: 'Primero descarga el respaldo de este mes.' });

  const [[cuenta]] = await pool.query<any[]>(`SELECT COUNT(*) AS n FROM photos p WHERE ${MES_LOCAL} = ?`, [mes]);
  if (Number(cuenta.n) > Number(r.fotos_respaldadas || 0)) {
    return res.status(409).json({ error: 'respaldo_incompleto', detalle: 'Llegaron fotos después de la descarga: descarga el respaldo otra vez.' });
  }

  const [filas] = await pool.query<any[]>(
    `SELECT p.id, p.storage_path, p.thumbnail_path, p.file_size_bytes
       FROM photos p WHERE ${MES_LOCAL} = ? AND NOT ${PROTEGIDA}`,
    [mes],
  );
  const lista = filas as any[];
  let bytes = 0;
  for (let i = 0; i < lista.length; i += 200) {
    const lote = lista.slice(i, i + 200);
    const ids = lote.map((f) => f.id);
    // La foto del dia de un creativo apunta a la foto; se suelta, no se borra
    // el dia (el registro de que salio ese dia se queda).
    await pool.query(`UPDATE device_creative_dias SET photo_id = NULL WHERE photo_id IN (?)`, [ids]);
    await pool.query(`DELETE FROM photos WHERE id IN (?)`, [ids]);
    for (const f of lote) {
      await deleteStored(f.storage_path);
      if (f.thumbnail_path) await deleteStored(f.thumbnail_path);
      bytes += Number(f.file_size_bytes) || 0;
    }
  }
  await pool.query(
    `UPDATE respaldos_mes SET liberado_en = NOW(), liberado_por = ?,
       fotos_borradas = fotos_borradas + ?, bytes_liberados = bytes_liberados + ?,
       fotos_respaldadas = GREATEST(0, CAST(fotos_respaldadas AS SIGNED) - ?)
     WHERE mes = ?`,
    [quien(req), lista.length, Math.round(bytes * FACTOR_MINIATURA), lista.length, mes],
  );
  res.json({ ok: true, mes, fotos_borradas: lista.length, bytes_liberados: Math.round(bytes * FACTOR_MINIATURA) });
}
