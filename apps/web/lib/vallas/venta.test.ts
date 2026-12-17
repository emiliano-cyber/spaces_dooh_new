import { describe, it, expect } from 'vitest'
import { tarifaDeVallas, opcionesDeVenta, vallasVendibles, vallasOcupadas, tarifaProporcionalDeVallas } from './venta'
import type { Valla, GrupoVallas } from './tipos'

// ============================================================================
//  LA TARIFA DE UN RENGLÓN QUE VENDE VALLAS (dueño, 26/11). El sitio de
//  prueba es el de su boceto: 9 vallas, un grupo de «una sola imagen» de tres
//  (precio único) y un silencio.
// ============================================================================

const v = (id: string, p: Partial<Valla> = {}): Valla => ({
  id,
  sitioId: 'S1',
  numero: id,
  cara: 1,
  ancho: 3,
  alto: 3,
  grupoId: null,
  posicion: null,
  notas: null,
  activo: true,
  tarifaMensual: 10_000,
  ...p,
})
const g = (id: string, p: Partial<GrupoVallas> = {}): GrupoVallas => ({
  id,
  numero: id,
  nombre: null,
  modo: 'una_imagen',
  ancho: 9,
  alto: 3,
  notas: null,
  activo: true,
  tarifaMensual: 25_000,
  ...p,
})

const VALLAS = [
  v('V-1', { grupoId: 'G-1' }),
  v('V-2', { grupoId: 'G-1' }),
  v('V-3', { grupoId: 'G-1' }),
  v('V-4'),
  v('V-5', { tarifaMensual: 12_500.5 }),
  v('V-6', { silencio: true, tarifaMensual: null }),
  v('V-7', { grupoId: 'G-2' }),
  v('V-8', { grupoId: 'G-2' }),
  v('V-9', { tarifaMensual: null }),
  v('X-1', { sitioId: 'S2' }),
  v('V-0', { activo: false }),
]
const GRUPOS = [g('G-1'), g('G-2', { modo: 'separadas', tarifaMensual: null })]
const tarifa = (elegidas: string[]) => tarifaDeVallas({ sitioId: 'S1', vallas: VALLAS, grupos: GRUPOS, elegidas })

describe('tarifaDeVallas', () => {
  it('vallas sueltas: la suma de sus tarifas, con centavos', () => {
    expect(tarifa(['V-4', 'V-5'])).toMatchObject({ ok: true, tarifa: 22_500.5, calculable: true })
  })

  it('un grupo de una sola imagen cuenta su PRECIO ÚNICO, no la suma de sus vallas', () => {
    const r = tarifa(['V-1', 'V-2', 'V-3'])
    expect(r).toMatchObject({ ok: true, tarifa: 25_000, calculable: true })
    expect(r.ok && r.partes).toEqual([{ tipo: 'grupo', grupoId: 'G-1', numero: 'G-1', vallaIds: ['V-1', 'V-2', 'V-3'], tarifa: 25_000 }])
  })

  it('grupo + suelta: precio único + tarifa de la valla', () => {
    expect(tarifa(['V-4', 'V-2', 'V-1', 'V-3'])).toMatchObject({ ok: true, tarifa: 35_000 })
  })

  it('un grupo «separadas» se vende valla por valla', () => {
    const r = tarifa(['V-7'])
    expect(r).toMatchObject({ ok: true, tarifa: 10_000 })
    expect(r.ok && r.partes[0]).toMatchObject({ tipo: 'valla', vallaId: 'V-7' })
  })

  it('una valla sin tarifa: suma lo que hay, pero NO es calculable (lo decide un gerente)', () => {
    expect(tarifa(['V-4', 'V-9'])).toMatchObject({ ok: true, tarifa: 10_000, calculable: false })
  })

  it('un grupo sin precio único tampoco es calculable', () => {
    const r = tarifaDeVallas({ sitioId: 'S1', vallas: VALLAS, grupos: [g('G-1', { tarifaMensual: null })], elegidas: ['V-1', 'V-2', 'V-3'] })
    expect(r).toMatchObject({ ok: true, tarifa: 0, calculable: false })
  })

  it('repetir una valla no la cobra dos veces', () => {
    expect(tarifa(['V-4', 'V-4'])).toMatchObject({ ok: true, tarifa: 10_000 })
  })

  it('NEGATIVO · media imagen: parte de un grupo una_imagen no se vende', () => {
    expect(tarifa(['V-1', 'V-2'])).toEqual({ ok: false, problema: 'grupo-incompleto', numero: 'G-1' })
  })

  it('NEGATIVO · un silencio no se vende', () => {
    expect(tarifa(['V-6'])).toEqual({ ok: false, problema: 'silencio', numero: 'V-6' })
  })

  it('NEGATIVO · una valla de otro sitio, de baja o inexistente es ajena', () => {
    expect(tarifa(['X-1'])).toEqual({ ok: false, problema: 'ajena' })
    expect(tarifa(['V-0'])).toEqual({ ok: false, problema: 'ajena' })
    expect(tarifa(['no-existe'])).toEqual({ ok: false, problema: 'ajena' })
  })

  it('NEGATIVO · sin vallas no es un renglón de vallas', () => {
    expect(tarifa([])).toEqual({ ok: false, problema: 'vacia' })
  })
})

describe('opcionesDeVenta', () => {
  it('el grupo una_imagen es UNA opción; las sueltas y las de «separadas», una cada una; sin silencios ni bajas', () => {
    const o = opcionesDeVenta({ sitioId: 'S1', vallas: VALLAS, grupos: GRUPOS })
    expect(o.map((x) => (x.tipo === 'grupo' ? `${x.numero}(${x.vallaIds.join('+')})` : x.numero))).toEqual([
      'G-1(V-1+V-2+V-3)',
      'V-4',
      'V-5',
      'V-7',
      'V-8',
      'V-9',
    ])
  })
})

describe('vallasVendibles', () => {
  it('solo las activas del sitio que no son silencio', () => {
    expect(vallasVendibles(VALLAS, 'S1').map((x) => x.id)).toEqual(['V-1', 'V-2', 'V-3', 'V-4', 'V-5', 'V-7', 'V-8', 'V-9'])
  })
})

describe('vallasOcupadas (fase 4)', () => {
  it('una reserva que sabe sus vallas ocupa solo ésas', () => {
    const m = vallasOcupadas({ sitioId: 'S1', vallas: VALLAS, ocupaciones: [{ sitioId: 'S1', campanaNombre: 'Sprite', vallaIds: ['V-4', 'V-5'] }] })
    expect([...m]).toEqual([['V-4', 'Sprite'], ['V-5', 'Sprite']])
  })
  it('una reserva sin vallas ocupa todas las vendibles del sitio (sin el silencio)', () => {
    const m = vallasOcupadas({ sitioId: 'S1', vallas: VALLAS, ocupaciones: [{ sitioId: 'S1', campanaNombre: 'Coca', vallaIds: null }] })
    expect([...m.keys()]).toEqual(vallasVendibles(VALLAS, 'S1').map((x) => x.id))
  })
  it('otro sitio no cuenta; la primera campaña que ocupa una valla es la que se nombra', () => {
    const m = vallasOcupadas({
      sitioId: 'S1',
      vallas: VALLAS,
      ocupaciones: [
        { sitioId: 'S2', campanaNombre: 'Otra', vallaIds: null },
        { sitioId: 'S1', campanaNombre: 'Primera', vallaIds: ['V-7'] },
        { sitioId: 'S1', campanaNombre: 'Segunda', vallaIds: ['V-7', 'V-8'] },
      ],
    })
    expect([...m]).toEqual([['V-7', 'Primera'], ['V-8', 'Segunda']])
  })
})

describe('por catorcena (26/11)', () => {
  const CAT = VALLAS.map((x) => ({ ...x, tarifaCatorcenal: x.silencio ? null : 6_000 }))
  const GCAT = GRUPOS.map((x) => ({ ...x, tarifaCatorcenal: 14_000 }))
  it('usa la tarifa catorcenal propia: grupo a su precio único + suelta a la suya', () => {
    const r = tarifaDeVallas({ sitioId: 'S1', vallas: CAT, grupos: GCAT, elegidas: ['V-1', 'V-2', 'V-3', 'V-4'], unidad: 'catorcenal' })
    expect(r).toMatchObject({ ok: true, tarifa: 20_000, calculable: true })
  })
  it('sin tarifa catorcenal no se deriva del mes: queda sin calcular', () => {
    const r = tarifaDeVallas({ sitioId: 'S1', vallas: VALLAS, grupos: GRUPOS, elegidas: ['V-4'], unidad: 'catorcenal' })
    expect(r).toMatchObject({ ok: true, tarifa: 0, calculable: false })
  })
  it('sin unidad sigue siendo la mensual de siempre', () => {
    const a = tarifaDeVallas({ sitioId: 'S1', vallas: CAT, grupos: GCAT, elegidas: ['V-4'] })
    expect(a).toMatchObject({ ok: true, tarifa: 10_000 })
    expect(opcionesDeVenta({ sitioId: 'S1', vallas: CAT, grupos: GCAT, unidad: 'catorcenal' })[0].tarifa).toBe(14_000)
  })
})

describe('vallasOcupadas en una pantalla DIGITAL (VALLAS-DIGITALES, 17/12)', () => {
  const ocup = [
    { sitioId: 'S1', campanaId: 'a', campanaNombre: 'Sprite', vallaIds: ['V-4'] },
    { sitioId: 'S1', campanaId: 'b', campanaNombre: 'Fanta', vallaIds: ['V-4', 'V-5'] },
  ]
  it('con capacidad 3, dos campañas no llenan ninguna valla', () => {
    expect(vallasOcupadas({ sitioId: 'S1', vallas: VALLAS, ocupaciones: ocup, capacidad: 3 }).size).toBe(0)
  })
  it('NEGATIVO · con capacidad 2, la valla que tiene dos campañas se llena, y se nombran las dos', () => {
    const m = vallasOcupadas({ sitioId: 'S1', vallas: VALLAS, ocupaciones: ocup, capacidad: 2 })
    expect([...m]).toEqual([['V-4', 'Sprite, Fanta']])
  })
  it('sin tope (null) nunca está ocupada', () => {
    expect(vallasOcupadas({ sitioId: 'S1', vallas: VALLAS, ocupaciones: ocup, capacidad: null }).size).toBe(0)
  })
})

// VALLAS-DIGITALES (dueño, 17/12) · en una pantalla DIGITAL, elegir vallas se
// cobra por spots como la pantalla: la tarifa del sitio (con su franja o su
// calculadora) repartida entre sus vallas VENDIBLES. En S1 son 8: V-1…V-5, V-7,
// V-8 y V-9 (V-6 es silencio y V-0 está de baja).
describe('tarifaProporcionalDeVallas (pantalla DIGITAL)', () => {
  const prop = (tarifaSitio: number, elegidas: string[]) =>
    tarifaProporcionalDeVallas({ tarifaSitio, sitioId: 'S1', vallas: VALLAS, elegidas })

  it('2 de 8 vallas = la cuarta parte de la tarifa del sitio', () => {
    expect(prop(30_000, ['V-4', 'V-5'])).toEqual({ tarifa: 7_500, elegidas: 2, total: 8 })
  })

  it('todas las vendibles = la tarifa del sitio entero, ni un centavo más', () => {
    expect(prop(30_000, ['V-1', 'V-2', 'V-3', 'V-4', 'V-5', 'V-7', 'V-8', 'V-9']).tarifa).toBe(30_000)
  })

  it('redondea al centavo, igual en el navegador y en el servidor', () => {
    expect(prop(1_000, ['V-4', 'V-5', 'V-7']).tarifa).toBe(375)
    expect(prop(100, ['V-4', 'V-5', 'V-7']).tarifa).toBe(37.5)
    expect(prop(10, ['V-4', 'V-5', 'V-7']).tarifa).toBe(3.75)
    expect(prop(1, ['V-4', 'V-5', 'V-7']).tarifa).toBe(0.38)
  })

  it('NEGATIVO · repetir una valla, o colar un silencio, una de baja u otra de otro sitio, no cobra de más', () => {
    expect(prop(30_000, ['V-4', 'V-4', 'V-6', 'V-0', 'X-1']).tarifa).toBe(3_750)
  })
})
