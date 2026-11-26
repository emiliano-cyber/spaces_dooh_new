import { describe, it, expect } from 'vitest'
import { trazarFila, girar, codigosDeSitio } from './trazo'
import type { CuadroPlano, FilaPlano } from './plano'

const cuadro = (numero: string, extra: Partial<CuadroPlano> = {}): CuadroPlano => ({
  id: numero,
  numero,
  ancho: 3,
  alto: 3,
  anchoRel: 1,
  altoRel: 1,
  estado: 'libre',
  ocupantes: [],
  dobla: null,
  ...extra,
})
const fila = (...cs: CuadroPlano[]): Pick<FilaPlano, 'bloques'> => ({
  bloques: cs.map((c) => ({ grupo: null, cuadros: [c], ancho: c.ancho, cortadoAntes: false, cortadoDespues: false })),
})
const pos = (f: ReturnType<typeof trazarFila>) => f.celdas.map((c) => `${c.cuadro.numero}@${c.col},${c.fila}:${c.lado}`)

describe('girar', () => {
  it('a la derecha es horario y a la izquierda al revés', () => {
    expect(girar('este', 'derecha')).toBe('sur')
    expect(girar('sur', 'derecha')).toBe('oeste')
    expect(girar('este', 'izquierda')).toBe('norte')
    expect(girar('norte', 'izquierda')).toBe('oeste')
  })
})

describe('trazarFila', () => {
  it('sin esquinas: una fila recta, el número abajo (boceto de arriba)', () => {
    const t = trazarFila(fila(cuadro('1'), cuadro('2'), cuadro('3')))
    expect(pos(t)).toEqual(['1@0,0:abajo', '2@1,0:abajo', '3@2,0:abajo'])
    expect([t.columnas, t.renglones]).toEqual([3, 1])
  })

  it('el boceto del dueño: 9-8-7-6-5, dobla a la derecha y baja 4-3-2-1', () => {
    const t = trazarFila(
      fila(cuadro('9'), cuadro('8'), cuadro('7'), cuadro('6'), cuadro('5', { dobla: 'derecha' }), cuadro('4'), cuadro('3'), cuadro('2'), cuadro('1')),
    )
    expect(pos(t)).toEqual([
      '9@0,0:arriba',
      '8@1,0:arriba',
      '7@2,0:arriba',
      '6@3,0:arriba',
      '5@4,0:arriba',
      '4@4,1:derecha',
      '3@4,2:derecha',
      '2@4,3:derecha',
      '1@4,4:derecha',
    ])
    expect([t.columnas, t.renglones]).toEqual([5, 5])
  })

  it('a la izquierda sube: la rejilla se recorre para no quedar en negativo', () => {
    const t = trazarFila(fila(cuadro('A'), cuadro('B', { dobla: 'izquierda' }), cuadro('C')))
    expect(pos(t)).toEqual(['A@0,1:abajo', 'B@1,1:abajo', 'C@1,0:derecha'])
  })

  it('NEGATIVO · la última que dobla no mueve nada (no hay siguiente)', () => {
    const t = trazarFila(fila(cuadro('A'), cuadro('B', { dobla: 'derecha' })))
    expect(pos(t)).toEqual(['A@0,0:abajo', 'B@1,0:abajo'])
  })

  it('dos esquinas a la derecha: forma de U y la tercera pared vuelve a la izquierda', () => {
    const t = trazarFila(fila(cuadro('1'), cuadro('2', { dobla: 'derecha' }), cuadro('3', { dobla: 'derecha' }), cuadro('4')))
    expect(t.celdas.map((c) => [c.cuadro.numero, c.col, c.fila, c.rumbo])).toEqual([
      ['1', 0, 0, 'este'],
      ['2', 1, 0, 'este'],
      ['3', 1, 1, 'sur'],
      ['4', 0, 1, 'oeste'],
    ])
  })

  it('fila vacía', () => {
    expect(trazarFila({ bloques: [] })).toEqual({ celdas: [], columnas: 0, renglones: 0 })
  })
})

const ocupada = (numero: string, marca: string) =>
  cuadro(numero, { estado: 'ocupada', ocupantes: [{ campanaId: marca, etiqueta: marca }] })
const sitio = (...cs: CuadroPlano[]) => ({ filas: [{ ...fila(...cs), cara: 1, tramos: [], esquinaFinal: null, anchoRel: 1 }] })

describe('codigosDeSitio', () => {
  it('el boceto: C1 = Coca Cola; S1, S2, S3 = Sprite', () => {
    const r = codigosDeSitio(sitio(ocupada('9', 'Coca Cola'), ocupada('8', 'Sprite'), ocupada('7', 'Sprite'), ocupada('6', 'Sprite'), cuadro('5')))
    expect([...r.porCuadro]).toEqual([
      ['9', 'C1'],
      ['8', 'S1'],
      ['7', 'S2'],
      ['6', 'S3'],
    ])
    expect(r.leyenda).toEqual([
      { marca: 'Coca Cola', prefijo: 'C', codigos: ['C1'] },
      { marca: 'Sprite', prefijo: 'S', codigos: ['S1', 'S2', 'S3'] },
    ])
  })

  it('dos marcas que empiezan igual se alargan hasta distinguirse (Fi / Fa); la otra se queda en una letra', () => {
    const r = codigosDeSitio(sitio(ocupada('1', 'Fiat'), ocupada('2', 'Fanta'), ocupada('3', 'Rappi')))
    expect([...r.porCuadro.values()]).toEqual(['Fi1', 'Fa1', 'R1'])
  })

  it('acentos y signos no estorban: «Éxito & Co» → E', () => {
    expect([...codigosDeSitio(sitio(ocupada('1', 'Éxito & Co'))).porCuadro.values()]).toEqual(['E1'])
  })

  it('NEGATIVO · los libres no llevan código ni salen en la leyenda', () => {
    const r = codigosDeSitio(sitio(cuadro('1'), cuadro('2')))
    expect(r.porCuadro.size).toBe(0)
    expect(r.leyenda).toEqual([])
  })
})
