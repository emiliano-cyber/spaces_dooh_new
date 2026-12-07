// scripts/prueba-campanas-auto.ts — npm run prueba:campanas-auto
//
// Lo que se puede probar sin base de las campanas automaticas (037):
//
//   1. La referencia EN COLOR recorta la MISMA pantalla que la version en gris
//      con la que el servidor y los agentes sacan la huella. Si no, el equipo
//      buscaria todo el dia un recorte distinto del que ve. Se comprueba con la
//      huella: la de la referencia llevada a gris tiene que casar con la de
//      enderezarPantalla, con giro y sin el.
//   2. El nombre de la campana: el que puso una persona gana, luego el de la
//      campana vendida, y si no hay ninguno, el numero del creativo.
import sharp from 'sharp';
import { enderezarPantalla, enderezarPantallaColor, type Punto } from '../src/utils/enderezar';
import { calcular } from '../src/utils/huella';
import { nombreDeCampana } from '../src/services/campanasAutomaticas';

let fallos = 0;
function afirmar(cond: boolean, que: string) {
  console.log(`${cond ? 'ok  ' : 'FALLA'} ${que}`);
  if (!cond) fallos++;
}

function bits(a: string, b: string): number {
  let n = 0;
  for (let i = 0; i < a.length; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) { n += x & 1; x >>= 1; }
  }
  return n;
}

/** Una escena: fondo gris con ruido y una «pantalla» con un anuncio inventado. */
async function escena(ancho: number, alto: number): Promise<Buffer> {
  const px = Buffer.alloc(ancho * alto * 3);
  let s = 7;
  const azar = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) % 40);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const o = (y * ancho + x) * 3;
      const dentro = x > ancho * 0.3 && x < ancho * 0.75 && y > alto * 0.2 && y < alto * 0.6;
      if (dentro) {
        // El «anuncio»: bloques de colores y franjas, con detalle para la huella.
        const bx = Math.floor((x - ancho * 0.3) / (ancho * 0.05));
        const by = Math.floor((y - alto * 0.2) / (alto * 0.05));
        px[o] = (bx * 53 + by * 17) % 256;
        px[o + 1] = (bx * 29 + by * 71) % 256;
        px[o + 2] = ((bx + by) % 2) * 200 + 30;
      } else {
        const g = 90 + azar();
        px[o] = g; px[o + 1] = g; px[o + 2] = g;
      }
    }
  }
  return sharp(px, { raw: { width: ancho, height: alto, channels: 3 } }).jpeg({ quality: 92 }).toBuffer();
}

async function huellaDeColor(jpeg: Buffer): Promise<string | null> {
  // La referencia llevada a la pantalla del agente: 320 de ancho y en gris.
  const IMAGEN_ENTERA: Punto[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const g = await enderezarPantalla(jpeg, IMAGEN_ENTERA, 0);
  return g ? calcular(g.datos, g.ancho, g.alto) : null;
}

async function main() {
  // Un poco de perspectiva, como en campo.
  const esquinas: Punto[] = [[0.31, 0.21], [0.74, 0.22], [0.745, 0.59], [0.305, 0.6]];

  console.log('\n1) La referencia en color es la misma pantalla');
  for (const giro of [0, 90, 180, 270]) {
    // La foto guardada YA trae el giro horneado: se gira la escena igual.
    const base = await escena(1200, 900);
    const foto = giro ? await sharp(base).rotate(giro).jpeg({ quality: 92 }).toBuffer() : base;
    const gris = await enderezarPantalla(foto, esquinas, giro);
    const ref = await enderezarPantallaColor(foto, esquinas, giro, 640);
    afirmar(!!gris && !!ref, `giro ${giro}: se recortan las dos`);
    if (!gris || !ref) continue;
    const h1 = calcular(gris.datos, gris.ancho, gris.alto);
    const h2 = await huellaDeColor(ref);
    const d = h1 && h2 ? bits(h1, h2) : 256;
    afirmar(d <= 12, `giro ${giro}: la huella casa (${d} bits, tolerancia de campo 24)`);
    const meta = await sharp(ref).metadata();
    afirmar(meta.width === 640, `giro ${giro}: sale a 640 px de ancho (${meta.width}x${meta.height})`);
  }

  console.log('\n2) Esquinas que no sirven');
  const foto = await escena(400, 300);
  afirmar(await enderezarPantallaColor(foto, [[0, 0], [1, 0]] as any, 0) === null, 'dos esquinas: null');
  afirmar(await enderezarPantallaColor(foto, [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], 0) === null,
    'cuatro iguales: null');
  afirmar(await enderezarPantallaColor(Buffer.from('no es un jpeg'), [[0, 0], [1, 0], [1, 1], [0, 1]], 0) === null,
    'foto ilegible: null');

  console.log('\n3) El nombre de la campana');
  afirmar(nombreDeCampana({ id: 7, nombre: 'Danone Oikos', real: 'Otra' }, 'TLALPAN') === 'Programática · Danone Oikos · TLALPAN',
    'gana el nombre que puso una persona');
  afirmar(nombreDeCampana({ id: 7, nombre: null, real: 'Danone dic' }, 'TLALPAN') === 'Programática · Danone dic · TLALPAN',
    'si no, el de la campana vendida');
  afirmar(nombreDeCampana({ id: 7, nombre: '  ', real: null }, 'TLALPAN') === 'Programática · Creativo #7 · TLALPAN',
    'si no, el numero del creativo');
  afirmar(nombreDeCampana({ id: 1, nombre: 'x'.repeat(300), real: null }, 'E').length === 200, 'cabe en la columna');

  console.log(fallos ? `\n${fallos} FALLAS` : '\nTodo bien');
  process.exit(fallos ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
