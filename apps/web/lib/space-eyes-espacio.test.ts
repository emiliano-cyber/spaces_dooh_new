import { describe, it, expect } from 'vitest'
import { formatoBytes, nombreDeMes } from './space-eyes-espacio'

describe('formatoBytes', () => {
  it('elige la unidad y un decimal', () => {
    expect(formatoBytes(0)).toBe('0 B')
    expect(formatoBytes(6773174, 'en')).toBe('6.5 MB')
    expect(formatoBytes(82086711296, 'en')).toBe('76.4 GB')
  })
  it('usa el separador decimal del idioma', () => {
    expect(formatoBytes(6773174, 'pt')).toBe('6,5 MB')
  })
  it('sin decimales desde 100', () => {
    expect(formatoBytes(150 * 1024 ** 3, 'en')).toBe('150 GB')
  })
})

describe('nombreDeMes', () => {
  it('nombra el mes en el idioma, sin correrse por la zona horaria', () => {
    expect(nombreDeMes('2026-12', 'es')).toBe('diciembre de 2026')
    expect(nombreDeMes('2027-01', 'en')).toBe('January 2027')
  })
  it('deja tal cual lo que no es un mes', () => {
    expect(nombreDeMes('x', 'es')).toBe('x')
  })
})
