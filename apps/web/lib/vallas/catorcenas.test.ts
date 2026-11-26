import { describe, it, expect } from 'vitest'
import { catorcenaDe, catorcena, catorcenasDelAnio, catorcenasEnPeriodo, etiquetaCatorcena } from './catorcenas'

// ============================================================================
//  EL CALENDARIO DE CATORCENAS (dueño, 26/11): el dato que manda es el de su
//  pantalla — la 18 de 2026 va del 01/09 al 14/09/2026.
// ============================================================================

describe('calendario de catorcenas', () => {
  it('la 18 de 2026 es la del dueño: 01/09 al 14/09/2026', () => {
    expect(catorcena(2026, 18)).toEqual({ anio: 2026, numero: 18, inicio: '2026-09-01', fin: '2026-09-14' })
  })

  it('cualquier día dentro de ella cae en la 18; el 15/09 ya es la 19', () => {
    expect(etiquetaCatorcena(catorcenaDe('2026-09-01'))).toBe('18/2026')
    expect(etiquetaCatorcena(catorcenaDe('2026-09-14'))).toBe('18/2026')
    expect(catorcenaDe('2026-09-15')).toEqual({ anio: 2026, numero: 19, inicio: '2026-09-15', fin: '2026-09-28' })
  })

  it('2026 empieza el 06/01 y tiene 26; los días antes son la última de 2025', () => {
    const anio = catorcenasDelAnio(2026)
    expect(anio).toHaveLength(26)
    expect(anio[0]).toMatchObject({ numero: 1, inicio: '2026-01-06', fin: '2026-01-19' })
    expect(anio[25]).toMatchObject({ numero: 26, inicio: '2026-12-22', fin: '2027-01-04' })
    expect(catorcenaDe('2026-01-05')).toMatchObject({ anio: 2025, fin: '2026-01-05' })
  })

  it('la cadena sigue sin huecos: la 1 de 2027 empieza el día después de la 26 de 2026', () => {
    expect(catorcena(2027, 1)).toMatchObject({ inicio: '2027-01-05', fin: '2027-01-18' })
    for (const anio of [2025, 2026, 2027, 2028, 2030]) {
      const l = catorcenasDelAnio(anio)
      expect(l.length === 26 || l.length === 27).toBe(true)
      for (let i = 1; i < l.length; i++) {
        const d = (Date.parse(l[i].inicio) - Date.parse(l[i - 1].fin)) / 86_400_000
        expect(d).toBe(1)
      }
    }
  })

  it('un número fuera del año no existe', () => {
    expect(catorcena(2026, 0)).toBeNull()
    expect(catorcena(2026, 27)).toBeNull()
  })
})

describe('catorcenasEnPeriodo', () => {
  it('cuenta las catorcenas de un periodo cortado exacto', () => {
    expect(catorcenasEnPeriodo('2026-09-01', '2026-09-14')).toBe(1)
    expect(catorcenasEnPeriodo('2026-09-01', '2026-09-28')).toBe(2)
    expect(catorcenasEnPeriodo('2026-12-22', '2027-01-18')).toBe(2)
  })
  it('a media catorcena (o al revés, o mal escrito) → null', () => {
    expect(catorcenasEnPeriodo('2026-09-02', '2026-09-14')).toBeNull()
    expect(catorcenasEnPeriodo('2026-09-01', '2026-09-30')).toBeNull()
    expect(catorcenasEnPeriodo('2026-09-14', '2026-09-01')).toBeNull()
    expect(catorcenasEnPeriodo('01/09/2026', '2026-09-14')).toBeNull()
  })
})
