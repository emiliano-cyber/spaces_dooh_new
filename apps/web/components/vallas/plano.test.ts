import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ProveedorIdioma } from '@/lib/i18n/contexto'
import type { Idioma } from '@/lib/i18n/idiomas'
import { armarPlano } from '@/lib/vallas/plano'
import type { Valla, GrupoVallas } from '@/lib/vallas/tipos'

// ============================================================================
//  PLANO DE LAS VALLAS (dueño, 20/11) · se rinde el componente REAL, en los
//  cuatro idiomas, con el boceto que aprobó el dueño:
//
//    Sitio: Periférico Sur 4500          (boceto del dueño, 26/11)
//    ┌──┬──┬──┐
//    │P1│P2│P3│   P1, P2, P3 = Pepsi
//    └──┴──┴──┘   G-001 (Una sola imagen) · V-001, V-002
//    V-001 V-002 V-003
//
//  (Aquí las reservas son por sitio: con Pepsi, el sitio entero sale ocupado.)
// ============================================================================

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/vallas',
}))

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
})

const v = (p: Partial<Valla> & { id: string; numero: string }): Valla => ({
  sitioId: 'S1',
  cara: null,
  ancho: 6,
  alto: 3,
  grupoId: null,
  posicion: null,
  notas: null,
  activo: true,
  ...p,
})

const VALLAS = [
  v({ id: 'a', numero: 'V-001', grupoId: 'g1', posicion: 1 }),
  v({ id: 'b', numero: 'V-002', grupoId: 'g1', posicion: 2 }),
  v({ id: 'c', numero: 'V-003', ancho: 12 }),
]
const GRUPOS: GrupoVallas[] = [
  { id: 'g1', numero: 'G-001', nombre: null, modo: 'una_imagen', ancho: 12, alto: 3, notas: null, activo: true },
]
const SITIOS = [{ id: 'S1', nombre: 'Periférico Sur 4500' }]

const TEXTO: Record<Idioma, { sitio: string; libre: string; modo: string; cuadro: string; ocupada: string }> = {
  es: { sitio: 'Sitio: Periférico Sur 4500', libre: 'Libre', modo: 'G-001 (Una sola imagen)', cuadro: 'Valla V-003, 12 × 3 m, Libre', ocupada: 'Valla V-001, 6 × 3 m, Ocupada por Pepsi, Telcel' },
  en: { sitio: 'Site: Periférico Sur 4500', libre: 'Free', modo: 'G-001 (Single image)', cuadro: 'Poster panel V-003, 12 × 3 m, Free', ocupada: 'Poster panel V-001, 6 × 3 m, Occupied by Pepsi, Telcel' },
  it: { sitio: 'Sito: Periférico Sur 4500', libre: 'Libero', modo: 'G-001 (Immagine unica)', cuadro: 'Poster V-003, 12 × 3 m, Libero', ocupada: 'Poster V-001, 6 × 3 m, Occupato da Pepsi, Telcel' },
  pt: { sitio: 'Ponto: Periférico Sur 4500', libre: 'Livre', modo: 'G-001 (Imagem única)', cuadro: 'Outdoor V-003, 12 × 3 m, Livre', ocupada: 'Outdoor V-001, 6 × 3 m, Ocupado por Pepsi, Telcel' },
}

async function pintar(idioma: Idioma, ocupado: boolean): Promise<string> {
  const { PlanoDeSitio } = await import('./PlanoVallas')
  const [sitio] = armarPlano({
    vallas: VALLAS,
    grupos: GRUPOS,
    sitios: SITIOS,
    ocupaciones: ocupado
      ? [
          { sitioId: 'S1', marca: 'Pepsi', campanaId: 'k1', campanaNombre: 'Pepsi Navidad', inicio: '2026-11-20', fin: '2026-12-20' },
          { sitioId: 'S1', marca: 'Telcel', campanaId: 'k2', campanaNombre: 'Telcel', inicio: '2026-11-25', fin: '2026-12-20' },
        ]
      : [],
  })
  return renderToStaticMarkup(createElement(ProveedorIdioma, { idioma }, createElement(PlanoDeSitio, { sitio })))
}

const escapar = (s: string) => s.replace(/'/g, '&#x27;')

describe.each(['es', 'en', 'it', 'pt'] as Idioma[])('el plano de un sitio en %s', (idioma) => {
  it('dice el sitio y cada número FUERA del cuadro; la medida va en el aria-label, no dibujada', async () => {
    const html = await pintar(idioma, false)
    expect(html).toContain(escapar(TEXTO[idioma].sitio))
    for (const n of ['V-001', 'V-002', 'V-003']) expect(html).toMatch(new RegExp(`<span aria-hidden="true"[^>]*>${n}</span>`))
    expect(html).not.toContain('>6 × 3 m<')
  })

  it('marca el grupo con su número y su modo (marco y leyenda)', async () => {
    const html = await pintar(idioma, false)
    expect(html).toContain(`role="group" aria-label="${escapar(TEXTO[idioma].modo)}"`)
    expect(html.split(escapar(TEXTO[idioma].modo)).length - 1).toBeGreaterThanOrEqual(2)
  })

  it('cada cuadro lleva aria-label con número, medida y estado', async () => {
    expect(await pintar(idioma, false)).toContain(`aria-label="${escapar(TEXTO[idioma].cuadro)}"`)
    expect(await pintar(idioma, true)).toContain(`aria-label="${escapar(TEXTO[idioma].ocupada)}"`)
  })

  it('ocupado: el código de la marca adentro (P1, P2, P3) y la leyenda «P1, P2, P3 = Pepsi»', async () => {
    const html = await pintar(idioma, true)
    for (const c of ['P1', 'P2', 'P3']) expect(html).toContain(`>${c}</span>`)
    expect(html).toContain('>P1, P2, P3 = Pepsi<')
  })

  it('NEGATIVO · libre: el cuadro va vacío, sin código y sin leyenda de marca', async () => {
    const html = await pintar(idioma, false)
    expect(html).not.toMatch(/>P\d<\/span>/)
    expect(html).not.toContain(' = ')
  })
})

describe('los cuadros son iguales (boceto del dueño, 26/11)', () => {
  it('todos del mismo tamaño aunque midan distinto, y pegados en fila', async () => {
    const html = await pintar('es', false)
    const estilos = [...html.matchAll(/data-cuadro="(V-\d+)"[^>]*style="left:(\d+)px;top:(\d+)px;width:(\d+)px;height:(\d+)px"/g)].map((m) => m.slice(1))
    expect(estilos.map((e) => e[0])).toEqual(['V-001', 'V-002', 'V-003'])
    // V-003 mide 12 m y V-001 6 m: mismo cuadro.
    expect(new Set(estilos.map((e) => `${e[3]}x${e[4]}`)).size).toBe(1)
    // Misma altura, y cada uno a un paso del anterior (bordes encimados).
    expect(new Set(estilos.map((e) => e[2])).size).toBe(1)
    const izq = estilos.map((e) => Number(e[1]))
    expect(izq[1] - izq[0]).toBe(izq[2] - izq[1])
  })
})

// ============================================================================
//  «Dibujar plano» en la propuesta (dueño, 20/11 noche) · el cuerpo del plano
//  (`PlanoVallas`) se reutiliza con los sitios y las fechas de la propuesta:
//  sin campos de fecha (las fechas son las de la propuesta) y con un texto
//  propio cuando ninguno de esos sitios tiene vallas.
// ============================================================================
describe('PlanoVallas con sitios y fechas fijos (la propuesta)', () => {
  async function cuerpo(p: Record<string, unknown>) {
    const { PlanoVallas } = await import('./PlanoVallas')
    return renderToStaticMarkup(
      createElement(ProveedorIdioma, { idioma: 'es' }, createElement(PlanoVallas, { vallas: VALLAS, grupos: GRUPOS, ...p } as never)),
    )
  }

  it('sin fechas fijas pinta los campos Desde/Hasta (la pantalla de Vallas)', async () => {
    expect(await cuerpo({})).toContain('type="date"')
  })

  it('con fechas fijas no hay campos de fecha: se dice el periodo', async () => {
    const html = await cuerpo({ sitioIds: ['S1'], fechas: { desde: '2026-12-01', hasta: '2026-12-31' } })
    expect(html).not.toContain('type="date"')
    expect(html).toContain('01/12/2026')
    expect(html).toContain('31/12/2026')
    expect(html).toContain('>V-001<')
  })

  it('ninguno de los sitios tiene vallas → el texto que se le pase, y ningún cuadro', async () => {
    const html = await cuerpo({
      sitioIds: ['S9'],
      fechas: { desde: '2026-12-01', hasta: '2026-12-31' },
      textoVacio: 'Ninguno de los sitios de esta propuesta tiene vallas dadas de alta',
    })
    expect(html).toContain('Ninguno de los sitios de esta propuesta tiene vallas dadas de alta')
    expect(html).not.toContain('>V-001<')
  })

  it('con fechas fijas vacías (aún no se eligen) lo dice en vez de marcar todo libre', async () => {
    const html = await cuerpo({ sitioIds: ['S1'], fechas: { desde: '', hasta: '' } })
    expect(html).toContain('Elige las fechas para ver qué está ocupado.')
  })
})

// ============================================================================
//  ESQUINAS (dueño, 20/11; dibujo del 26/11): la pared dobla DE VERDAD. El
//  cuadro de después de la esquina queda debajo (derecha) o encima
//  (izquierda) del que dobla, en L, como en el boceto: 9-8-7-6-5 y abajo
//  4-3-2-1. El aria-label del cuadro lo sigue diciendo.
// ============================================================================
describe.each([
  ['es', 'Valla E-002, 6 × 3 m, Libre, en esquina, dobla a la derecha'],
  ['en', 'Poster panel E-002, 6 × 3 m, Free, on a corner, turns right'],
] as const)('la esquina en el plano (%s)', (idioma, aria) => {
  async function pintarEsquina(vallas: Valla[], grupos: GrupoVallas[] = []) {
    const { PlanoDeSitio } = await import('./PlanoVallas')
    const [sitio] = armarPlano({ vallas, grupos, sitios: SITIOS, ocupaciones: [] })
    return renderToStaticMarkup(createElement(ProveedorIdioma, { idioma }, createElement(PlanoDeSitio, { sitio })))
  }
  const lugar = (html: string, n: string) => {
    const m = html.match(new RegExp(`data-cuadro="${n}"[^>]*style="left:(\\d+)px;top:(\\d+)px`))!
    return { x: Number(m[1]), y: Number(m[2]) }
  }

  it('a la derecha: el siguiente queda DEBAJO del de la esquina, y el aria-label lo dice', async () => {
    const html = await pintarEsquina([
      v({ id: 'e1', numero: 'E-001' }),
      v({ id: 'e2', numero: 'E-002', dobla: 'derecha' }),
      v({ id: 'e3', numero: 'E-003' }),
    ])
    expect(html).toContain(`aria-label="${escapar(aria)}"`)
    const [a, b, c] = ['E-001', 'E-002', 'E-003'].map((n) => lugar(html, n))
    expect(b.y).toBe(a.y)
    expect(b.x).toBeGreaterThan(a.x)
    expect(c.x).toBe(b.x)
    expect(c.y).toBeGreaterThan(b.y)
  })

  it('a la izquierda: el siguiente queda ENCIMA', async () => {
    const html = await pintarEsquina([v({ id: 'e1', numero: 'E-001', dobla: 'izquierda' }), v({ id: 'e2', numero: 'E-002' })])
    const [a, b] = ['E-001', 'E-002'].map((n) => lugar(html, n))
    expect(b.x).toBe(a.x)
    expect(b.y).toBeLessThan(a.y)
  })

  it('NEGATIVO · la última valla que dobla no mueve nada: fila recta', async () => {
    const html = await pintarEsquina([v({ id: 'e1', numero: 'E-001' }), v({ id: 'e2', numero: 'E-002', dobla: 'derecha' })])
    const [a, b] = ['E-001', 'E-002'].map((n) => lugar(html, n))
    expect(b.y).toBe(a.y)
  })

  it('un grupo que cruza la esquina lleva un marco por cada lado de la L', async () => {
    const html = await pintarEsquina(
      [
        v({ id: 'e1', numero: 'E-001', grupoId: 'g1', posicion: 1, dobla: 'derecha' }),
        v({ id: 'e2', numero: 'E-002', grupoId: 'g1', posicion: 2 }),
      ],
      GRUPOS,
    )
    expect(html.split('role="group"').length - 1).toBe(2)
  })
})

// ============================================================================
//  TOCAR (dueño, 24/11; dibujo del 26/11). Tocar un cuadro dice abajo su
//  número, su medida y su estado. Con acciones (la pantalla de Vallas, quien
//  puede escribir) ahí mismo están «Editar» y las dos flechas; en la orilla la
//  flecha sale DESHABILITADA. Sin acciones (propuesta, liga del cliente) solo
//  se lee.
// ============================================================================
describe('plano con acciones', () => {
  async function pintarCon(acciones: boolean, elegidoInicial: string | null) {
    const { PlanoDeSitio } = await import('./PlanoVallas')
    const [sitio] = armarPlano({ vallas: VALLAS, grupos: GRUPOS, sitios: [{ id: 'S1', nombre: 'Periférico Sur 4500' }], ocupaciones: [] })
    const props = acciones ? { sitio, elegidoInicial, acciones: { editar: () => {}, mover: () => {} } } : { sitio, elegidoInicial }
    return renderToStaticMarkup(createElement(ProveedorIdioma, { idioma: 'es' as Idioma }, createElement(PlanoDeSitio, props)))
  }
  const botones = (html: string) =>
    [...html.matchAll(/<button[^>]*?(disabled="")?[^>]*aria-label="([^"]+)"/g)].map((m) => ({ label: m[2], deshabilitado: /disabled=""/.test(m[0]) }))
  const flecha = (html: string, l: string) => botones(html).find((x) => x.label === l)!

  it('sin tocar nada no hay detalle', async () => {
    expect(await pintarCon(true, null)).not.toContain('role="status"')
  })

  it('tocado: número, medida y estado debajo del dibujo', async () => {
    const html = await pintarCon(false, 'c')
    expect(html).toMatch(/role="status"[\s\S]*>V-003<[\s\S]*12 × 3 m[\s\S]*Libre/)
  })

  it('NEGATIVO · sin acciones (propuesta y liga): ni Editar ni flechas', async () => {
    const html = await pintarCon(false, 'a')
    expect(html).not.toContain('Editar')
    expect(html).not.toContain('Mover ')
  })

  it('con acciones, «Editar» del cuadro tocado', async () => {
    const b = botones(await pintarCon(true, 'b'))
    expect(b.filter((x) => x.label.startsWith('Editar')).map((x) => x.label)).toEqual(['Editar V-002'])
  })

  it('las flechas de la orilla están deshabilitadas: de la fila y del grupo', async () => {
    const a = await pintarCon(true, 'a')
    expect(flecha(a, 'Mover V-001 a la izquierda').deshabilitado).toBe(true) // orilla del grupo
    expect(flecha(a, 'Mover V-001 a la derecha').deshabilitado).toBe(false)
    expect(flecha(await pintarCon(true, 'b'), 'Mover V-002 a la derecha').deshabilitado).toBe(true) // orilla del grupo
    const c = await pintarCon(true, 'c')
    expect(flecha(c, 'Mover V-003 a la izquierda').deshabilitado).toBe(false) // salta el grupo
    expect(flecha(c, 'Mover V-003 a la derecha').deshabilitado).toBe(true) // orilla de la fila
  })
})

// ============================================================================
//  SILENCIO (boceto del dueño, 26/11): el cuadro NEGRO, sin número y sin
//  tocarse. Ocupa su lugar: la valla de después queda a un paso más.
// ============================================================================
describe('el silencio en el dibujo', () => {
  async function pintarConSilencio() {
    const { PlanoDeSitio } = await import('./PlanoVallas')
    const [sitio] = armarPlano({
      vallas: [v({ id: 's1', numero: 'S-001' }), v({ id: 's2', numero: 'S-002', silencio: true }), v({ id: 's3', numero: 'S-003' })],
      grupos: [],
      sitios: SITIOS,
      ocupaciones: [],
    })
    return renderToStaticMarkup(createElement(ProveedorIdioma, { idioma: 'es' as Idioma }, createElement(PlanoDeSitio, { sitio })))
  }

  it('negro, con su aria-label, y la valla de después a dos pasos de la primera', async () => {
    const html = await pintarConSilencio()
    expect(html).toMatch(/role="img" data-silencio="" aria-label="Silencio \(espacio sin valla\)"/)
    const x = (n: string) => Number(html.match(new RegExp(`data-cuadro="${n}"[^>]*style="left:(\\d+)px`))![1])
    const silencio = Number(html.match(/data-silencio=""[^>]*style="left:(\d+)px/)![1])
    expect(silencio - x('S-001')).toBe(x('S-003') - silencio)
  })

  it('NEGATIVO · ni número, ni botón: no se toca ni se elige', async () => {
    const html = await pintarConSilencio()
    expect(html).not.toContain('>S-002<')
    expect(html).not.toContain('data-cuadro="S-002"')
  })
})
