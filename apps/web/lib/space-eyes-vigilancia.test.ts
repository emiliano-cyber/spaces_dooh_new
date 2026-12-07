import { describe, it, expect } from 'vitest'
import { agente, vigilaFallas, catalogaCreativos, catalogaElServidor } from './space-eyes-vigilancia'

// Estos porteros deciden si un interruptor sale gris. Se equivocaron DOS veces
// y las dos en silencio: nadie ve un aviso que falta, solo un sitio que lleva
// meses sin catálogo. Por eso la tabla lleva las versiones que corren de verdad
// en la flota, no ejemplos inventados.

// [version, vigila fallas, cataloga creativos, qué equipo es]
const CASOS: [string | null, boolean, boolean, string][] = [
  ['0.15.0', true, true, 'celular con la app que vigila'],
  ['0.16.7', true, true, 'celular al día (los cuatro de g500)'],
  ['1.0.0', true, true, 'celular 1.x: mayor > 0 basta'],
  ['0.14.0', false, false, 'celular viejo: no sabe ninguna de las dos'],
  ['0.9.1', false, false, 'celular muy viejo'],

  ['pi-agent 0.7.0', true, true, 'Raspberry desde la que vigila (monitor.py)'],
  ['pi-agent 0.7.6', true, true, 'Raspberry de g500'],
  ['pi-agent 0.7.11', true, true, 'Raspberry al día: 11 > 7, no "0.7.11 < 0.7.6"'],
  ['pi-agent 0.6.0', false, false, 'Raspberry anterior a monitor.py'],

  ['pc-agent 1.6.0', false, true, 'PC al día: cataloga el servidor, fallas no'],
  ['pc-agent 1.2.0', false, true, 'PC vieja: el catálogo nunca dependió de ella'],
  ['pc-agent 1.0.0', false, true, 'PC más vieja todavía'],

  ['', false, false, 'equipo sin versión declarada'],
  [null, false, false, 'equipo sin versión'],
  ['loquesea', false, false, 'versión ilegible'],
]

describe('quién puede vigilar qué', () => {
  for (const [v, fallas, creativos, que] of CASOS) {
    it(`${v || '(vacío)'} — ${que}`, () => {
      expect(vigilaFallas(v)).toBe(fallas)
      expect(catalogaCreativos(v)).toBe(creativos)
    })
  }

  it('en una PC se ofrece el catálogo, nunca la vigilancia de fallas', () => {
    // Si algún día las dos dieran lo mismo, el aviso volvería a mentir.
    expect(catalogaElServidor('pc-agent 1.6.0')).toBe(true)
    expect(catalogaElServidor('0.16.7')).toBe(false)
    expect(catalogaElServidor('pi-agent 0.7.6')).toBe(false)
  })

  it('una PC no vigila fallas suba la versión que suba', () => {
    for (const v of ['pc-agent 1.0.0', 'pc-agent 1.6.0', 'pc-agent 2.0.0', 'pc-agent 9.9.9']) {
      expect(vigilaFallas(v)).toBe(false)
    }
  })

  it('la familia se lee de la versión, no al revés', () => {
    expect(agente('pc-agent v1.6.0')).toEqual({ familia: 'pc-agent', mayor: 1, menor: 6 })
    expect(agente('PI-AGENT 0.7.1')?.familia).toBe('pi-agent')
    expect(agente('  0.15.2  ')?.familia).toBe('apk')
    expect(agente('loquesea')).toBe(null)
  })
})
