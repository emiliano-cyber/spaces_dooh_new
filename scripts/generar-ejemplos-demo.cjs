#!/usr/bin/env node
// ============================================================================
//  generar-ejemplos-demo.cjs — 30 campañas de EJEMPLO de 2023 a 2028 (10 fijas,
//  10 digitales, 10 de vallas), con IMÁGENES de verdad, para la DEMO.
// ----------------------------------------------------------------------------
//  Pedido del dueño el 10/12/2026. Complementa `docs/datos/20261210_ejemplos_demo.sql`
//  (mismo prefijo EJD-, misma vuelta atrás: `20261210_ejemplos_demo_rollback.sql`).
//
//  Dibuja con @napi-rs/canvas (ya está en node_modules de la raíz):
//    · el ARTE de cada campaña en la proporción de su medio (espectacular,
//      pantalla 16:9, barda de vallas 4:1), que entra como creatividad;
//    · una FOTO «de calle» de cada sitio de ejemplo, con el arte vigente
//      puesto en la estructura (o «Anúnciate aquí» si está libre).
//  Las imágenes viajan como data URL JPEG dentro del SQL: la DEMO no tiene
//  DO_SPACES_* y ése es el respaldo que ya usa la app (`lib/server/storage.ts`).
//
//  Uso, desde la raíz del repo:
//    node scripts/generar-ejemplos-demo.cjs <carpeta-de-salida>
//  Deja `ejemplos_demo_2023_2028.sql` y una vista previa PNG de cada imagen.
//  El SQL se corre como el otro:
//    sudo -u postgres psql -d spaces -v ON_ERROR_STOP=1 -v org=<slug> -f ejemplos_demo_2023_2028.sql
//  Requiere haber corrido antes `20261210_ejemplos_demo.sql` (crea las imprentas).
//  Idempotente.
// ============================================================================
const fs = require('fs')
const path = require('path')
const { createCanvas } = require('@napi-rs/canvas')

const SALIDA = process.argv[2]
if (!SALIDA) {
  console.error('Uso: node scripts/generar-ejemplos-demo.cjs <carpeta-de-salida>')
  process.exit(2)
}
fs.mkdirSync(path.join(SALIDA, 'vista-previa'), { recursive: true })

const HOY = new Date('2026-12-10T12:00:00Z')
const esc = (s) => String(s).replace(/'/g, "''")
const FUENTE = '"Segoe UI", Arial, sans-serif'

// ─── Marcas ficticias ───────────────────────────────────────────────────────
const MARCAS = [
  { cliente: 'Cervecería Volcán (ejemplo)', marca: 'Volcán', lema: 'Nace del fuego. Se toma bien frío.', c1: '#7a1f0f', c2: '#e8590c', tx: '#fff4e0', forma: 'montana' },
  { cliente: 'Banco Horizonte (ejemplo)', marca: 'Horizonte', lema: 'Tu casa, a tasa fija desde 9.9 %', c1: '#0b2545', c2: '#13315c', tx: '#ffffff', forma: 'sol' },
  { cliente: 'Aerolínea Quetzal (ejemplo)', marca: 'Quetzal Air', lema: 'Cancún desde $999. Vuela hoy.', c1: '#006d77', c2: '#83c5be', tx: '#ffffff', forma: 'avion' },
  { cliente: 'Supermercados La Canasta (ejemplo)', marca: 'La Canasta', lema: 'Martes de frescos: 3x2 en frutas', c1: '#2b9348', c2: '#80b918', tx: '#ffffff', forma: 'circulos' },
  { cliente: 'Autos Kinetik (ejemplo)', marca: 'KINETIK EV', lema: '500 km con una carga. Prueba uno.', c1: '#111111', c2: '#3a3a3a', tx: '#00e5ff', forma: 'rayo' },
  { cliente: 'Café Altura (ejemplo)', marca: 'Café Altura', lema: 'Grano de Chiapas, tostado esta semana', c1: '#3e2723', c2: '#795548', tx: '#ffe0b2', forma: 'taza' },
  { cliente: 'Telefonía Plus (ejemplo)', marca: 'Plus 5G', lema: 'Ilimitado de verdad. $299 al mes.', c1: '#5a189a', c2: '#9d4edd', tx: '#ffffff', forma: 'ondas' },
  { cliente: 'Farmacias Salud Total (ejemplo)', marca: 'Salud Total', lema: 'Abiertos 24 horas, cerca de ti', c1: '#0077b6', c2: '#00b4d8', tx: '#ffffff', forma: 'cruz' },
  { cliente: 'Bebidas del Norte (ejemplo)', marca: 'Norte Cola', lema: 'El sabor que refresca la carretera', c1: '#9d0208', c2: '#dc2f02', tx: '#ffffff', forma: 'burbujas' },
  { cliente: 'Universidad Montebello (ejemplo)', marca: 'U. Montebello', lema: 'Inscripciones abiertas · Becas hasta 60 %', c1: '#14213d', c2: '#fca311', tx: '#ffffff', forma: 'libro' },
  { cliente: 'Tiendas Moda Urbana (ejemplo)', marca: 'URBANA', lema: 'Nueva colección otoño-invierno', c1: '#22223b', c2: '#c9ada7', tx: '#f2e9e4', forma: 'circulos' },
  { cliente: 'Inmobiliaria Cumbres (ejemplo)', marca: 'Cumbres Residencial', lema: 'Departamentos desde $2.4 M · Preventa', c1: '#283618', c2: '#606c38', tx: '#fefae0', forma: 'edificios' },
]

// ─── Periodos 2023 → 2028 (índice 6 es la campaña ACTIVA de hoy) ────────────
const PERIODOS = [
  ['2023-02-01', '2023-03-31'],
  ['2023-08-01', '2023-09-30'],
  ['2024-03-01', '2024-04-30'],
  ['2024-09-01', '2024-10-31'],
  ['2025-04-01', '2025-05-31'],
  ['2025-10-01', '2025-11-30'],
  ['2026-11-15', '2027-01-15'],
  ['2027-03-01', '2027-04-30'],
  ['2027-09-01', '2027-10-31'],
  ['2028-03-01', '2028-05-31'],
]
// Estado por índice: un poco de todo, coherente con la fecha.
const ESTADO = ['COMPLETADA', 'COMPLETADA', 'COMPLETADA', 'COMPLETADA', 'CANCELADA', 'LISTA_FACTURAR', 'ACTIVA', 'CONFIRMADA', 'COTIZACION', 'COTIZACION']
const meses = (a, b) => Math.max(1, Math.round((new Date(b) - new Date(a)) / (30.4 * 864e5)))

// ─── Sitios nuevos ──────────────────────────────────────────────────────────
const FIJOS = [
  ['EJD-FIJ-03', 'Espectacular Insurgentes Sur · Perisur (ejemplo)', 'Av. Insurgentes Sur 4000', 'Tlalpan', 19.3010, -99.1880, 70000],
  ['EJD-FIJ-04', 'Espectacular Periférico Norte · Satélite (ejemplo)', 'Periférico Norte km 12', 'Naucalpan', 19.5090, -99.2370, 62000],
  ['EJD-FIJ-05', 'Espectacular Calzada Zaragoza (ejemplo)', 'Calz. Ignacio Zaragoza 1800', 'Iztapalapa', 19.3990, -99.0560, 48000],
  ['EJD-FIJ-06', 'Espectacular Río Churubusco (ejemplo)', 'Av. Río Churubusco 600', 'Coyoacán', 19.3590, -99.1530, 55000],
  ['EJD-FIJ-07', 'Espectacular Constituyentes (ejemplo)', 'Av. Constituyentes 900', 'Miguel Hidalgo', 19.4010, -99.2150, 66000],
]
const PANTALLAS = [
  ['EJD-PAN-06', 'Pantalla LED Eje Central · Bellas Artes (ejemplo)', 'Eje Central Lázaro Cárdenas 2', 'Cuauhtémoc', 19.4352, -99.1412, 105000],
  ['EJD-PAN-07', 'Pantalla LED Mixcoac (ejemplo)', 'Av. Revolución 1500', 'Álvaro Obregón', 19.3740, -99.1870, 78000],
  ['EJD-PAN-08', 'Pantalla LED Viaducto Tlalpan (ejemplo)', 'Viaducto Río de la Piedad 300', 'Iztacalco', 19.4040, -99.1370, 88000],
  ['EJD-PAN-09', 'Pantalla LED Aeropuerto T1 (ejemplo)', 'Av. Capitán Carlos León s/n', 'Venustiano Carranza', 19.4340, -99.0820, 140000],
  ['EJD-PAN-10', 'Pantalla LED Coyoacán Centro (ejemplo)', 'Av. Miguel Ángel de Quevedo 900', 'Coyoacán', 19.3460, -99.1700, 72000],
]
// Vallas: [clave, nombre, dirección, alcaldía, lat, lng, tarifa, grupo, vallas[[num, ancho, posicion]]]
const BARDAS = [
  ['EJD-VAL-02', 'Vallas Av. Universidad (ejemplo)', 'Av. Universidad 1200', 'Benito Juárez', 19.3700, -99.1660, 52000,
    { numero: 'EJD-G02', nombre: 'Universidad · tres vallas, una imagen (ejemplo)', modo: 'una_imagen', ancho: 12, alto: 3 },
    [['EJD-V05', 4, 1], ['EJD-V06', 4, 2], ['EJD-V07', 4, 3]]],
  ['EJD-VAL-03', 'Vallas Calzada de los Misterios (ejemplo)', 'Calz. de los Misterios 400', 'Gustavo A. Madero', 19.4720, -99.1220, 44000,
    { numero: 'EJD-G03', nombre: 'Misterios · dos caras separadas (ejemplo)', modo: 'separadas', ancho: null, alto: null },
    [['EJD-V08', 6, 1], ['EJD-V09', 6, 2]]],
  ['EJD-VAL-04', 'Vallas Av. Tláhuac (ejemplo)', 'Av. Tláhuac 3000', 'Tláhuac', 19.2860, -99.0450, 38000,
    { numero: 'EJD-G04', nombre: 'Tláhuac · cuatro vallas, una imagen (ejemplo)', modo: 'una_imagen', ancho: 16, alto: 3 },
    [['EJD-V10', 4, 1], ['EJD-V11', 4, 2], ['EJD-V12', 4, 3], ['EJD-V13', 4, 4]]],
]

// ─── Dibujo ────────────────────────────────────────────────────────────────
function forma(ctx, m, x, y, r) {
  ctx.save()
  ctx.fillStyle = m.tx
  ctx.strokeStyle = m.tx
  ctx.globalAlpha = 0.9
  ctx.lineWidth = r * 0.12
  switch (m.forma) {
    case 'montana':
      ctx.beginPath(); ctx.moveTo(x - r, y + r * 0.7); ctx.lineTo(x, y - r * 0.8); ctx.lineTo(x + r, y + r * 0.7); ctx.closePath(); ctx.fill()
      ctx.fillStyle = m.c2; ctx.beginPath(); ctx.arc(x, y - r * 0.85, r * 0.22, 0, Math.PI * 2); ctx.fill(); break
    case 'sol':
      ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.fill()
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke() }
      break
    case 'avion':
      ctx.beginPath(); ctx.moveTo(x - r, y + r * 0.1); ctx.lineTo(x + r, y - r * 0.1); ctx.lineTo(x + r * 0.8, y + r * 0.15); ctx.closePath(); ctx.fill()
      ctx.beginPath(); ctx.moveTo(x - r * 0.1, y); ctx.lineTo(x + r * 0.2, y - r * 0.8); ctx.lineTo(x + r * 0.4, y); ctx.closePath(); ctx.fill()
      ctx.beginPath(); ctx.moveTo(x - r * 0.1, y + r * 0.05); ctx.lineTo(x + r * 0.15, y + r * 0.7); ctx.lineTo(x + r * 0.35, y + r * 0.05); ctx.closePath(); ctx.fill(); break
    case 'rayo':
      ctx.beginPath(); ctx.moveTo(x + r * 0.2, y - r); ctx.lineTo(x - r * 0.5, y + r * 0.1); ctx.lineTo(x, y + r * 0.1); ctx.lineTo(x - r * 0.2, y + r); ctx.lineTo(x + r * 0.5, y - r * 0.1); ctx.lineTo(x, y - r * 0.1); ctx.closePath(); ctx.fill(); break
    case 'taza':
      ctx.fillRect(x - r * 0.6, y - r * 0.3, r * 1.0, r * 0.9); ctx.beginPath(); ctx.arc(x + r * 0.45, y + r * 0.1, r * 0.25, -Math.PI / 2, Math.PI / 2); ctx.stroke()
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x - r * 0.1 + i * r * 0.25, y - r * 0.45); ctx.bezierCurveTo(x + i * r * 0.25, y - r * 0.7, x - r * 0.2 + i * r * 0.25, y - r * 0.8, x - r * 0.1 + i * r * 0.25, y - r); ctx.stroke() }
      break
    case 'ondas':
      for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(x - r * 0.5, y + r * 0.5, r * 0.4 * i, -Math.PI / 2, 0); ctx.stroke() }
      ctx.beginPath(); ctx.arc(x - r * 0.5, y + r * 0.5, r * 0.15, 0, Math.PI * 2); ctx.fill(); break
    case 'cruz':
      ctx.fillRect(x - r * 0.25, y - r * 0.8, r * 0.5, r * 1.6); ctx.fillRect(x - r * 0.8, y - r * 0.25, r * 1.6, r * 0.5); break
    case 'burbujas':
      for (const [dx, dy, rr] of [[0, 0, 0.45], [0.55, -0.5, 0.25], [-0.5, -0.6, 0.2], [0.4, 0.55, 0.18], [-0.6, 0.45, 0.15]]) { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2); ctx.stroke() }
      break
    case 'libro':
      ctx.beginPath(); ctx.moveTo(x, y - r * 0.5); ctx.lineTo(x - r, y - r * 0.7); ctx.lineTo(x - r, y + r * 0.6); ctx.lineTo(x, y + r * 0.8); ctx.lineTo(x + r, y + r * 0.6); ctx.lineTo(x + r, y - r * 0.7); ctx.closePath(); ctx.fill()
      ctx.strokeStyle = m.c1; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.moveTo(x, y - r * 0.5); ctx.lineTo(x, y + r * 0.8); ctx.stroke(); break
    case 'edificios':
      for (const [dx, w, h] of [[-0.9, 0.45, 1.2], [-0.4, 0.5, 1.8], [0.15, 0.4, 1.4], [0.6, 0.45, 1.0]]) ctx.fillRect(x + dx * r, y + r - h * r, w * r, h * r)
      break
    default:
      for (const [dx, dy, rr] of [[0, 0, 0.6], [0.7, 0.4, 0.3], [-0.6, -0.5, 0.35]]) { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2); ctx.fill() }
  }
  ctx.restore()
}

function ajustarTexto(ctx, texto, maxAncho, tam, peso) {
  let t = tam
  do { ctx.font = `${peso} ${t}px ${FUENTE}`; t -= 2 } while (ctx.measureText(texto).width > maxAncho && t > 10)
}

/** El arte de la campaña, w×h px. */
function dibujarArte(m, w, h, anio) {
  const cv = createCanvas(w, h)
  const ctx = cv.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, m.c1); g.addColorStop(1, m.c2)
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
  // Bandas diagonales de fondo
  ctx.save(); ctx.globalAlpha = 0.08; ctx.fillStyle = '#ffffff'
  for (let i = -h; i < w; i += Math.max(60, h / 3)) { ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h * 0.6, 0); ctx.lineTo(i + h * 0.6 + h * 0.15, 0); ctx.lineTo(i + h * 0.15, h); ctx.fill() }
  ctx.restore()
  const ancha = w / h > 2.5
  const r = ancha ? h * 0.32 : Math.min(w, h) * 0.2
  const cx = ancha ? w * 0.1 : w * 0.18
  forma(ctx, m, cx, h * 0.5, r)
  const x0 = ancha ? w * 0.2 : w * 0.36
  const maxW = w - x0 - w * 0.05
  ctx.fillStyle = m.tx; ctx.textBaseline = 'alphabetic'
  ajustarTexto(ctx, m.marca, maxW, ancha ? h * 0.36 : h * 0.2, 800)
  ctx.fillText(m.marca, x0, ancha ? h * 0.48 : h * 0.45)
  ajustarTexto(ctx, m.lema, maxW, ancha ? h * 0.15 : h * 0.075, 500)
  ctx.globalAlpha = 0.95
  ctx.fillText(m.lema, x0, ancha ? h * 0.72 : h * 0.6)
  ctx.globalAlpha = 1
  // Llamado a la acción
  const cta = `Campaña ${anio}`
  ctx.font = `700 ${Math.round(ancha ? h * 0.09 : h * 0.045)}px ${FUENTE}`
  const pw = ctx.measureText(cta).width + h * 0.06
  const ph = ancha ? h * 0.14 : h * 0.075
  const py = ancha ? h * 0.8 : h * 0.7
  ctx.fillStyle = m.tx; ctx.globalAlpha = 0.18; ctx.fillRect(x0, py, pw, ph); ctx.globalAlpha = 1
  ctx.fillStyle = m.tx; ctx.fillText(cta, x0 + h * 0.03, py + ph * 0.72)
  // Marca de agua discreta
  ctx.font = `600 ${Math.round(Math.max(12, h * 0.03))}px ${FUENTE}`; ctx.globalAlpha = 0.5
  ctx.fillText('EJEMPLO · SPACE OS', w - ctx.measureText('EJEMPLO · SPACE OS').width - h * 0.03, h - h * 0.03)
  return cv
}

function dibujarLibre(w, h) {
  return dibujarArte({ marca: 'Anúnciate aquí', lema: 'Espacio disponible · Space OS', c1: '#1f2937', c2: '#475569', tx: '#ffffff', forma: 'circulos' }, w, h, 'disponible')
}

/** Foto «de calle» del sitio con el arte puesto. tipo: fijo | pantalla | valla */
function dibujarFoto(tipo, arte, semilla, piezas) {
  const W = 1200, H = 750
  const cv = createCanvas(W, H)
  const ctx = cv.getContext('2d')
  const atardecer = semilla % 3 === 0
  const cielo = ctx.createLinearGradient(0, 0, 0, H * 0.65)
  cielo.addColorStop(0, atardecer ? '#f4a261' : '#4a90c2'); cielo.addColorStop(1, atardecer ? '#ffd6a5' : '#cfe8f7')
  ctx.fillStyle = cielo; ctx.fillRect(0, 0, W, H)
  // Edificios
  let x = 0, s = semilla * 97
  while (x < W) {
    s = (s * 9301 + 49297) % 233280
    const bw = 60 + (s % 90), bh = 120 + (s % 220)
    ctx.fillStyle = ['#8d99ae', '#a3b1c2', '#6c7a89', '#b8c4cf'][s % 4]
    ctx.fillRect(x, H * 0.65 - bh, bw, bh)
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    for (let yy = H * 0.65 - bh + 12; yy < H * 0.65 - 15; yy += 22) for (let xx = x + 8; xx < x + bw - 10; xx += 16) ctx.fillRect(xx, yy, 7, 10)
    x += bw + 4
  }
  // Calle
  ctx.fillStyle = '#3d3d3d'; ctx.fillRect(0, H * 0.65, W, H * 0.35)
  ctx.fillStyle = '#9e9e9e'; ctx.fillRect(0, H * 0.65, W, 14)
  ctx.fillStyle = '#f1f1f1'
  for (let i = 0; i < W; i += 110) ctx.fillRect(i, H * 0.84, 60, 8)
  // Coches
  for (const [cxp, col] of [[0.15, '#c1121f'], [0.55, '#ffffff'], [0.82, '#003049']]) {
    const cxx = W * cxp + (semilla % 5) * 10
    ctx.fillStyle = col; ctx.fillRect(cxx, H * 0.88, 120, 34); ctx.fillRect(cxx + 22, H * 0.86, 70, 20)
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(cxx + 25, H * 0.88 + 34, 11, 0, Math.PI * 2); ctx.arc(cxx + 95, H * 0.88 + 34, 11, 0, Math.PI * 2); ctx.fill()
  }
  if (tipo === 'valla') {
    // Barda a nivel de calle con el arte corrido
    const bx = W * 0.08, by = H * 0.43, bw = W * 0.84, bh = bw / (arte.width / arte.height)
    ctx.fillStyle = '#d6ccc2'; ctx.fillRect(bx - 16, by - 16, bw + 32, bh + 30)
    ctx.drawImage(arte, bx, by, bw, bh)
    ctx.fillStyle = '#5c5c5c'
    const n = piezas || Math.max(2, Math.round(arte.width / arte.height))
    for (let i = 0; i <= n; i++) ctx.fillRect(bx + (bw / n) * i - 4, by - 10, 8, bh + 20)
  } else {
    const bw = W * 0.5, bh = bw / (arte.width / arte.height)
    const bx = W * 0.25, by = H * 0.1
    // Poste
    ctx.fillStyle = '#4a4e57'; ctx.fillRect(W * 0.5 - 18, by + bh, 36, H * 0.65 - (by + bh))
    // Marco
    ctx.fillStyle = tipo === 'pantalla' ? '#0d0d0d' : '#5b616b'
    const m = tipo === 'pantalla' ? 18 : 10
    ctx.fillRect(bx - m, by - m, bw + m * 2, bh + m * 2)
    ctx.drawImage(arte, bx, by, bw, bh)
    if (tipo === 'pantalla') {
      // Brillo de LED
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; for (let yy = by; yy < by + bh; yy += 4) ctx.fillRect(bx, yy, bw, 1)
    } else {
      // Pasarela y lámparas
      ctx.fillStyle = '#3a3f47'; ctx.fillRect(bx - m, by + bh + m, bw + m * 2, 8)
      for (let i = 0; i < 4; i++) { ctx.fillRect(bx + (bw / 4) * i + bw / 8 - 3, by - m - 26, 6, 26); ctx.fillRect(bx + (bw / 4) * i + bw / 8 - 14, by - m - 30, 28, 8) }
    }
  }
  return cv
}

const jpeg = (cv, calidad) => 'data:image/jpeg;base64,' + cv.toBuffer('image/jpeg', calidad).toString('base64')

// ─── Campañas ──────────────────────────────────────────────────────────────
const campanas = []
const tipos = [
  { pref: 'EJD-F', tipo: 'OOH', medio: 'fijo', sitios: FIJOS.map((f) => f[0]), w: 1600, h: 893, desplaza: 0, nombre: 'Espectaculares' },
  { pref: 'EJD-D', tipo: 'DOOH', medio: 'pantalla', sitios: PANTALLAS.map((p) => p[0]), w: 1920, h: 1080, desplaza: 4, nombre: 'Pantallas' },
  { pref: 'EJD-VC', tipo: 'OOH', medio: 'valla', sitios: BARDAS.map((b) => b[0]), w: 2000, h: 500, desplaza: 8, nombre: 'Vallas' },
]
for (const t of tipos) {
  for (let i = 0; i < 10; i++) {
    const m = MARCAS[(i + t.desplaza) % MARCAS.length]
    const [ini, fin] = PERIODOS[i]
    const anio = ini.slice(0, 4)
    let sitios
    if (t.medio === 'valla') sitios = [t.sitios[i % 3]]
    else sitios = [t.sitios[i % 5], t.sitios[(i + 2) % 5]]
    // La barda de 16 m (4 vallas) es 16:3, no 4:1.
    let w = t.w, h = t.h
    if (t.medio === 'valla') { const b = BARDAS[i % 3]; w = 2000; h = Math.round(2000 / ((b[7].ancho ?? b[8].reduce((a, v) => a + v[1], 0)) / 3)) }
    const arte = dibujarArte(m, w, h, anio)
    const folio = `${t.pref}${String(i + 1).padStart(2, '0')}`
    fs.writeFileSync(path.join(SALIDA, 'vista-previa', `${folio}-arte.jpg`), arte.toBuffer('image/jpeg', 80))
    campanas.push({
      folio, i, t, m, ini, fin, anio, sitios, arte, w, h,
      estado: ESTADO[i],
      nombre: `${m.marca} · ${['Lanzamiento', 'Temporada', 'Promoción', 'Marca', 'Regreso a clases', 'Verano', 'Fin de año', 'Primavera', 'Aniversario', 'Expansión'][i]} ${anio} · ${t.nombre} (ejemplo)`,
      dataArte: jpeg(arte, 72),
    })
  }
}

// ─── Fotos de cada sitio (las nuevas y las 8 del primer SQL) ────────────────
const hoyISO = HOY.toISOString().slice(0, 10)
function arteVigente(clave) {
  const c = campanas.find((c) => c.sitios.includes(clave) && c.ini <= hoyISO && hoyISO <= c.fin && c.estado !== 'CANCELADA')
    || campanas.filter((c) => c.sitios.includes(clave) && c.fin < hoyISO && c.estado !== 'CANCELADA').pop()
  return c ? c.arte : null
}
const fotos = {}
const todosLosSitios = [
  ...FIJOS.map((f) => [f[0], 'fijo']), ...PANTALLAS.map((p) => [p[0], 'pantalla']), ...BARDAS.map((b) => [b[0], 'valla']),
  ['EJD-PAN-01', 'pantalla'], ['EJD-PAN-02', 'pantalla'], ['EJD-PAN-03', 'pantalla'], ['EJD-PAN-04', 'pantalla'], ['EJD-PAN-05', 'pantalla'],
  ['EJD-FIJ-01', 'fijo'], ['EJD-FIJ-02', 'fijo'], ['EJD-VAL-01', 'valla'],
]
todosLosSitios.forEach(([clave, tipo], k) => {
  let arte = arteVigente(clave)
  if (!arte) {
    const m = MARCAS[(k * 5) % MARCAS.length]
    arte = clave === 'EJD-VAL-01' ? dibujarArte(m, 2000, 500, '2026') : tipo === 'fijo' ? dibujarLibre(1600, 893) : dibujarArte(m, 1920, 1080, '2026')
  }
  const barda = BARDAS.find((b) => b[0] === clave)
  const foto = dibujarFoto(tipo, arte, k + 1, barda ? barda[8].length : clave === 'EJD-VAL-01' ? 4 : 0)
  fs.writeFileSync(path.join(SALIDA, 'vista-previa', `${clave}-foto.jpg`), foto.toBuffer('image/jpeg', 80))
  fotos[clave] = jpeg(foto, 70)
})

// ─── Estado comercial de los sitios nuevos, según sus reservas ──────────────
function estatusSitio(clave) {
  const cs = campanas.filter((c) => c.sitios.includes(clave) && c.estado !== 'CANCELADA')
  if (cs.some((c) => c.ini <= hoyISO && hoyISO <= c.fin)) return 'OCUPADO'
  if (cs.some((c) => c.ini > hoyISO && c.estado === 'CONFIRMADA')) return 'RESERVADO'
  return 'DISPONIBLE'
}

// ─── SQL ───────────────────────────────────────────────────────────────────
const L = []
L.push(`-- ============================================================================
--  ejemplos_demo_2023_2028.sql — GENERADO por scripts/generar-ejemplos-demo.cjs
--  30 campañas de ejemplo (10 fijas, 10 digitales, 10 de vallas) de 2023 a 2028,
--  con su arte (creatividad JPEG), sus reservas, órdenes de imprenta y una foto
--  de cada sitio. Prefijo EJD-. Vuelta atrás: 20261210_ejemplos_demo_rollback.sql
--    sudo -u postgres psql -d spaces -v ON_ERROR_STOP=1 -v org=<slug> -f ejemplos_demo_2023_2028.sql
-- ============================================================================
begin;
create temp table _org on commit drop as select id from tenants where slug = :'org';
do $$ begin
  if (select count(*) from _org) <> 1 then raise exception 'No hay una organizacion con ese slug: select slug, nombre from tenants;'; end if;
  if to_regclass('public.vallas') is null or to_regclass('public.imprentas') is null then raise exception 'Faltan tablas de vallas o imprentas: actualiza la DEMO antes.'; end if;
end $$;
`)
// Clientes
L.push(`insert into clientes (tenant_id, nombre, razon_social, tipo)
select o.id, c.nombre, c.razon, 'DIRECTO' from _org o, (values
${MARCAS.map((m) => `  ('${esc(m.cliente)}', '${esc(m.cliente.replace(' (ejemplo)', ' SA de CV'))}')`).join(',\n')}
) as c(nombre, razon)
 where not exists (select 1 from clientes x where x.tenant_id = o.id and x.nombre = c.nombre);
`)
// Imprentas (por si no se corrió el primer SQL)
L.push(`insert into imprentas (tenant_id, nombre, requisitos)
select o.id, i.nombre, '{}'::jsonb from _org o, (values ('Gran Formato del Valle (ejemplo)'), ('Lonas Express (ejemplo)')) as i(nombre)
 where not exists (select 1 from imprentas x where x.tenant_id = o.id and x.nombre = i.nombre);
`)
// Sitios fijos
for (const [clave, nombre, dir, alc, lat, lng, tarifa] of FIJOS) {
  L.push(`insert into sitios (tenant_id, clave_interna, nombre, tipo_medio, ancho, alto, caras, iluminado, direccion, alcaldia, ciudad, estado, pais, lat, lng,
  tarifa_mensual, tarifa_publicada, tarifa_impresion, estatus_comercial, orientacion, vista, notas, propio, fotos, imagen_promocional)
select o.id, '${clave}', '${esc(nombre)}', 'ESPECTACULAR', 12.9, 7.2, 1, true, '${esc(dir)}', '${esc(alc)}', 'Ciudad de México', 'CDMX', 'MX', ${lat}, ${lng},
  ${tarifa}, ${Math.round(tarifa * 1.15)}, 18000, '${estatusSitio(clave)}', 'Norte', 'Frontal', 'Espectacular de ejemplo con historia 2023-2028.', true,
  array['${fotos[clave]}'], '${fotos[clave]}'
from _org o on conflict (clave_interna) do nothing;`)
}
// Pantallas
for (const [clave, nombre, dir, alc, lat, lng, tarifa] of PANTALLAS) {
  L.push(`insert into sitios (tenant_id, clave_interna, nombre, tipo_medio, ancho, alto, caras, iluminado, direccion, alcaldia, ciudad, estado, pais, lat, lng,
  resolucion_px, tipo_contenido, spots_por_hora, duracion_spot_seg, total_spots, spots_disponibles, max_clientes, horario,
  tarifa_mensual, tarifa_publicada, estatus_comercial, orientacion, vista, notas, propio, fotos, imagen_promocional)
select o.id, '${clave}', '${esc(nombre)}', 'PANTALLA_DIGITAL', 8, 4.5, 1, true, '${esc(dir)}', '${esc(alc)}', 'Ciudad de México', 'CDMX', 'MX', ${lat}, ${lng},
  '1920x1080', 'VIDEO', 6, 10, 108, ${estatusSitio(clave) === 'OCUPADO' ? 2 : 6}, 6, '06:00-24:00',
  ${tarifa}, ${Math.round(tarifa * 1.15)}, '${estatusSitio(clave)}', 'Poniente', 'Frontal', 'Pantalla de ejemplo con historia 2023-2028.', true,
  array['${fotos[clave]}'], '${fotos[clave]}'
from _org o on conflict (clave_interna) do nothing;`)
}
// Bardas de vallas, grupos y vallas
for (const [clave, nombre, dir, alc, lat, lng, tarifa, g, vs] of BARDAS) {
  const ancho = vs.reduce((a, v) => a + v[1], 0)
  L.push(`insert into sitios (tenant_id, clave_interna, nombre, tipo_medio, ancho, alto, caras, iluminado, direccion, alcaldia, ciudad, estado, pais, lat, lng,
  tarifa_mensual, tarifa_publicada, tarifa_impresion, estatus_comercial, notas, propio, fotos, imagen_promocional)
select o.id, '${clave}', '${esc(nombre)}', 'VALLA', ${ancho}, 3, 1, false, '${esc(dir)}', '${esc(alc)}', 'Ciudad de México', 'CDMX', 'MX', ${lat}, ${lng},
  ${tarifa}, ${Math.round(tarifa * 1.15)}, 9000, '${estatusSitio(clave)}', 'Barda de vallas de ejemplo con historia 2023-2028.', true,
  array['${fotos[clave]}'], '${fotos[clave]}'
from _org o on conflict (clave_interna) do nothing;
insert into vallas_grupos (tenant_id, numero, nombre, modo, ancho_m, alto_m, notas)
select o.id, '${g.numero}', '${esc(g.nombre)}', '${g.modo}', ${g.ancho ?? 'null'}, ${g.alto ?? 'null'}, 'Grupo de ejemplo.'
from _org o on conflict do nothing;
insert into vallas (tenant_id, sitio_id, numero, cara, ancho_m, alto_m, grupo_id, posicion, notas)
select o.id, si.id, v.numero, v.cara, v.ancho, 3, g.id, v.posicion, 'Valla de ejemplo.'
from _org o cross join (values ${vs.map((v) => `('${v[0]}', ${v[1]}, ${v[2]}, ${g.modo === 'separadas' ? v[2] : 1})`).join(', ')}) as v(numero, ancho, posicion, cara)
join sitios si on si.clave_interna = '${clave}' and si.tenant_id = o.id
left join vallas_grupos g on g.tenant_id = o.id and upper(btrim(g.numero)) = '${g.numero}'
where not exists (select 1 from vallas x where x.tenant_id = o.id and x.numero = v.numero);`)
}
// Fotos de los 8 sitios del primer SQL (solo si no tienen)
for (const clave of ['EJD-PAN-01', 'EJD-PAN-02', 'EJD-PAN-03', 'EJD-PAN-04', 'EJD-PAN-05', 'EJD-FIJ-01', 'EJD-FIJ-02', 'EJD-VAL-01']) {
  L.push(`update sitios set fotos = array['${fotos[clave]}'], imagen_promocional = coalesce(imagen_promocional, '${fotos[clave]}')
 where clave_interna = '${clave}' and tenant_id = (select id from _org) and cardinality(fotos) = 0;`)
}
// Campañas, creatividades, reservas, vallas reservadas, órdenes de imprenta
const imprentas = ['Gran Formato del Valle (ejemplo)', 'Lonas Express (ejemplo)']
for (const c of campanas) {
  const tarifaDe = (clave) => [...FIJOS, ...PANTALLAS, ...BARDAS].find((s) => s[0] === clave)[6]
  const n = meses(c.ini, c.fin)
  const precios = c.sitios.map((s) => tarifaDe(s) * n)
  const total = precios.reduce((a, b) => a + b, 0)
  const pasada = ['COMPLETADA', 'LISTA_FACTURAR'].includes(c.estado)
  const confirmada = ['COMPLETADA', 'LISTA_FACTURAR', 'ACTIVA', 'CONFIRMADA'].includes(c.estado)
  L.push(`insert into campanas (tenant_id, folio, nombre, cliente_id, marca, tipo_campana, fecha_inicio, fecha_fin, presupuesto_bruto, presupuesto_neto,
  estado_comercial, oc_recibida, fotos_comprobatorias, reporte_publicacion, notas)
select o.id, '${c.folio}', '${esc(c.nombre)}', cl.id, '${esc(c.m.marca)}', '${c.t.tipo}', '${c.ini}', '${c.fin}', ${total}, ${Math.round(total * 0.85)},
  '${c.estado}', ${confirmada}, ${pasada}, ${pasada}, 'Campaña de ejemplo ${c.anio}.'
from _org o join clientes cl on cl.tenant_id = o.id and cl.nombre = '${esc(c.m.cliente)}'
on conflict (folio) do nothing;
insert into creatividades (tenant_id, campana_id, nombre, archivo_url, formato, resolucion, estatus_validacion, origen, subido_por_nombre)
select o.id, ca.id, '${esc(c.m.marca)} · arte ${c.anio}', '${c.dataArte}', 'image/jpeg', '${c.w}x${c.h}',
  '${c.estado === 'COTIZACION' ? 'PENDIENTE' : c.estado === 'CANCELADA' ? 'RECHAZADA' : 'VALIDADA'}', null, 'Ejemplo'
from _org o join campanas ca on ca.folio = '${c.folio}' and ca.tenant_id = o.id
where not exists (select 1 from creatividades x where x.campana_id = ca.id);`)
  c.sitios.forEach((clave, k) => {
    const digital = c.t.medio === 'pantalla'
    const estRes = c.estado === 'CANCELADA' ? 'CANCELADA' : c.estado === 'COTIZACION' ? 'TENTATIVA' : 'CONFIRMADA'
    L.push(`insert into reservas (tenant_id, campana_id, sitio_id, fecha_inicio, fecha_fin, precio, estatus, tarifa_unitaria, cantidad, spots_por_dia, tipo_venta, creativos)
select o.id, ca.id, si.id, ca.fecha_inicio, ca.fecha_fin, ${precios[k]}, '${estRes}', ${tarifaDe(clave)}, ${n}, ${digital ? 108 : 'null'}, '${digital ? 'SOV' : 'FIXED_PKG'}',
  ${digital && estRes !== 'CANCELADA'
    ? `coalesce((select jsonb_build_array(jsonb_build_object('creatividadId', cr.id::text, 'veces', 108)) from creatividades cr where cr.campana_id = ca.id and cr.estatus_validacion = 'VALIDADA' limit 1), '[]'::jsonb)`
    : `'[]'::jsonb`}
from _org o join campanas ca on ca.folio = '${c.folio}' and ca.tenant_id = o.id
join sitios si on si.clave_interna = '${clave}' and si.tenant_id = o.id
where not exists (select 1 from reservas x where x.campana_id = ca.id and x.sitio_id = si.id);`)
  })
  if (c.t.medio === 'valla') {
    const b = BARDAS.find((x) => x[0] === c.sitios[0])
    const unaImagen = b[7].modo === 'una_imagen'
    L.push(`do $$ begin if to_regclass('public.reserva_vallas') is not null then
  insert into reserva_vallas (tenant_id, reserva_id, valla_id, imagen_tramo, creatividad_id)
  select o.id, r.id, v.id, ${unaImagen ? 'v.posicion' : 'null'}, (select cr.id from creatividades cr where cr.campana_id = ca.id limit 1)
  from _org o join campanas ca on ca.folio = '${c.folio}' and ca.tenant_id = o.id
  join sitios si on si.clave_interna = '${b[0]}' and si.tenant_id = o.id
  join reservas r on r.campana_id = ca.id and r.sitio_id = si.id
  join vallas v on v.sitio_id = si.id and v.numero like 'EJD-V%'
  on conflict do nothing;
end if; end $$;`)
  }
  if (c.t.medio !== 'pantalla' && c.estado !== 'CANCELADA') {
    const fase = pasada || c.estado === 'ACTIVA' ? 'LISTO_MONTAJE' : c.i === 7 ? 'EN_PRODUCCION' : c.i === 8 ? 'VALIDADO' : 'ARTE_RECIBIDO'
    c.sitios.forEach((clave, k) => {
      const b = BARDAS.find((x) => x[0] === clave)
      const ancho = b ? b[8].reduce((a, v) => a + v[1], 0) : 12.9
      const alto = b ? 3 : 7.2
      L.push(`insert into ordenes_impresion (tenant_id, folio, campana_id, sitio_id, material, ancho, alto, estatus, proveedor, imprenta_id, prueba_color_aprobada)
select o.id, '${c.folio}-OI${k + 1}', ca.id, si.id, '${b ? 'Vinil microperforado' : ['Lona front 13 oz', 'Lona mesh', 'Lona front 15 oz'][c.i % 3]}', ${ancho}, ${alto},
  '${fase}', im.nombre, im.id, ${fase !== 'ARTE_RECIBIDO'}
from _org o join campanas ca on ca.folio = '${c.folio}' and ca.tenant_id = o.id
join sitios si on si.clave_interna = '${clave}' and si.tenant_id = o.id
join imprentas im on im.tenant_id = o.id and im.nombre = '${imprentas[(c.i + k) % 2]}'
on conflict (folio) do nothing;`)
    })
  }
}
L.push(`
select 'campanas EJD-F/D/VC' as que, count(*) from campanas where tenant_id = (select id from _org) and folio ~ '^EJD-(F|D|VC)[0-9]'
union all select 'creatividades', count(*) from creatividades cr join campanas c on c.id = cr.campana_id where c.tenant_id = (select id from _org) and c.folio ~ '^EJD-(F|D|VC)[0-9]'
union all select 'reservas', count(*) from reservas r join campanas c on c.id = r.campana_id where c.tenant_id = (select id from _org) and c.folio ~ '^EJD-(F|D|VC)[0-9]'
union all select 'ordenes_impresion', count(*) from ordenes_impresion where tenant_id = (select id from _org) and folio ~ '^EJD-(F|VC)[0-9]'
union all select 'sitios con foto', count(*) from sitios where tenant_id = (select id from _org) and clave_interna like 'EJD-%' and cardinality(fotos) > 0
union all select 'vallas', count(*) from vallas where tenant_id = (select id from _org) and numero like 'EJD-%';
commit;
`)
const archivo = path.join(SALIDA, 'ejemplos_demo_2023_2028.sql')
fs.writeFileSync(archivo, L.join('\n'))
console.log(`${archivo}: ${(fs.statSync(archivo).size / 1048576).toFixed(1)} MB, ${campanas.length} campañas, ${Object.keys(fotos).length} fotos`)
