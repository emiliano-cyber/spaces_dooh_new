import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ES_VALLAS, EN_VALLAS, IT_VALLAS, PT_VALLAS } from '@/lib/i18n/textos/vallas'

// ============================================================================
//  VALLAS-SITIO (03/12, dueño): «también se debe de poder agregar un nuevo
//  sitio para añadir nuevas vallas».
// ----------------------------------------------------------------------------
//  Vallas reutiliza el alta de sitio de Comercial (`AltaSitioDialog`) con el
//  tipo VALLA ya elegido. Los cuadros NO se crean aquí: al recargar,
//  `GET /api/vallas` le pone uno por cara al sitio nuevo
//  (`completarCuadrosDeSitiosValla`, probado en su propia suite).
//
//  El alta es un Modal con portal, que `renderToStaticMarkup` no pinta; por eso
//  se fija el cableado leyendo la fuente, como otras guardias del repo.
// ============================================================================

const leer = (rel: string) => readFileSync(join(__dirname, '..', '..', rel), 'utf8')

describe('Vallas · dar de alta un sitio nuevo', () => {
  it('la tarjeta de Vallas abre el alta de sitio con tipo VALLA y recarga al crear', () => {
    const src = leer('components/vallas/Vallas.tsx')
    expect(src).toMatch(/<AltaSitioDialog[\s\S]*?tipoInicial="VALLA"/)
    expect(src).toMatch(/onCreado=\{async \(s\) => \{[\s\S]*?await recargar\(\)/)
    // Solo quien puede crear inventario ve el botón y el alta.
    expect(src).toMatch(/\{puede && \(\s*<AltaSitioDialog/)
    // Dueño, 03/12: en Vallas se habla de sitio, no de pantalla.
    expect(src).toContain("textoPropio={t('vallas.sitio.propio')}")
    expect(src).toContain("textoCrear={t('vallas.sitio.crear')}")
  })

  it('el alta toma el tipo inicial que le pasan (Comercial sigue en ESPECTACULAR)', () => {
    const src = leer('components/demo/comercial/AltaSitioDialog.tsx')
    expect(src).toContain("tipoInicial = 'ESPECTACULAR'")
    expect(src).toContain('useState<TipoMedio>(tipoInicial)')
  })

  it('el alta avisa si el servidor la rechaza, en vez de quedarse en «Creando…»', () => {
    const src = leer('components/demo/comercial/AltaSitioDialog.tsx')
    expect(src).toMatch(/catch \(e\) \{\s*setEnviando\(false\)\s*toast\.error/)
  })

  it('los textos nuevos existen en los cuatro idiomas', () => {
    for (const k of ['vallas.lista.nuevo-sitio', 'vallas.sitio.titulo', 'vallas.sitio.subtitulo', 'vallas.sitio.creado', 'vallas.sitio.propio', 'vallas.sitio.crear'] as const) {
      for (const d of [ES_VALLAS, EN_VALLAS, IT_VALLAS, PT_VALLAS]) expect(d[k]).toBeTruthy()
    }
    expect(ES_VALLAS['vallas.sitio.creado']).toContain('{nombre}')
  })
})
