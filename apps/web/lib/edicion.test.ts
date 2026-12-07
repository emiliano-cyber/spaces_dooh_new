import { describe, expect, it } from 'vitest'
import { INICIO_EYES, areasEnEdicion, edicionDeInstancia, inicioEnEdicion, modulosDePermiso, muestraEnEdicion, navDeEdicion, nombreDeModuloEnEdicion, rutaPermitida } from './edicion'
import { NAV } from '@/components/demo/shell/nav'
import { areasDeModulo } from './modulos'

const licencia = (extra: object = {}) =>
  JSON.stringify({ instancia: 'ojos', dominio: 'ojos.mx', vence: '2027-01-01', aviso_dias: 30, gracia_dias: 15, ...extra })

describe('edicionDeInstancia', () => {
  it('sin licencia ni variable: SPACE OS completo (toda instancia de hoy)', () => {
    expect(edicionDeInstancia(null, undefined)).toBe('completa')
  })

  it('la licencia con edicion eyes manda', () => {
    expect(edicionDeInstancia(licencia({ edicion: 'eyes', modulos: ['space-eyes'] }), undefined)).toBe('eyes')
  })

  it('licencia sin el campo: decide la variable del alta', () => {
    expect(edicionDeInstancia(licencia(), 'eyes')).toBe('eyes')
    expect(edicionDeInstancia(licencia(), undefined)).toBe('completa')
  })

  it('sin licencia (hijo administrado): decide la variable', () => {
    expect(edicionDeInstancia(null, ' EYES ')).toBe('eyes')
    expect(edicionDeInstancia(null, 'completa')).toBe('completa')
  })

  it('una licencia ilegible o con un valor raro no recorta nada por si sola', () => {
    expect(edicionDeInstancia('{roto', undefined)).toBe('completa')
    expect(edicionDeInstancia(licencia({ edicion: 'otra' }), undefined)).toBe('completa')
  })
})

describe('rutaPermitida', () => {
  it('completa: todo', () => {
    expect(rutaPermitida('completa', '/finanzas')).toBe(true)
  })

  it('eyes: el modulo y lo indispensable, nada mas', () => {
    for (const r of ['/space-eyes', '/space-eyes/', '/space-eyes/123', '/space-eyes/galeria', '/administracion', '/configuracion', '/codigos-recuperacion', '/novedades']) {
      expect(rutaPermitida('eyes', r), r).toBe(true)
    }
    for (const r of ['/', '/inicio', '/inventario', '/campanas', '/finanzas', '/space-eyesX']) {
      expect(rutaPermitida('eyes', r), r).toBe(false)
    }
  })

  // Las salidas obligatorias de la compuerta tienen que seguir abiertas: si no,
  // un usuario con contrasena temporal rebotaria entre ellas y este desvio.
  it('eyes deja abiertas las salidas obligatorias de la compuerta', () => {
    expect(rutaPermitida('eyes', '/configuracion')).toBe(true)
    expect(rutaPermitida('eyes', '/codigos-recuperacion')).toBe(true)
  })

  it('el inicio de la edicion eyes es una ruta permitida (no hay bucle)', () => {
    expect(rutaPermitida('eyes', INICIO_EYES)).toBe(true)
  })
})

describe('navDeEdicion sobre el menu real', () => {
  it('completa: el menu entero, sin tocar', () => {
    expect(navDeEdicion('completa', NAV)).toEqual(NAV)
  })

  it('eyes: las entradas de Space Eyes y Administracion', () => {
    const claves = navDeEdicion('eyes', NAV).map((n) => n.key)
    expect(claves).toContain('space-eyes')
    expect(claves).toContain('space-eyes-ajustes')
    expect(claves).toContain('administracion')
    expect(claves).not.toContain('dashboard')
    expect(claves).not.toContain('campanas')
    expect(claves.every((k) => k.startsWith('space-eyes') || k === 'administracion')).toBe(true)
  })
})

describe('inicioEnEdicion', () => {
  it('completa: la portada de su rol, como siempre', () => {
    expect(inicioEnEdicion('completa', '/inicio', true)).toBe('/inicio')
  })

  it('eyes: al modulo', () => {
    expect(inicioEnEdicion('eyes', '/inicio', true)).toBe(INICIO_EYES)
  })

  // Sin esto: /space-eyes (no autorizado) -> /operaciones (fuera de edicion)
  // -> /space-eyes, para siempre.
  it('eyes y un rol que no ve el modulo: a una ruta abierta que no rebota', () => {
    const destino = inicioEnEdicion('eyes', '/operaciones', false)
    expect(rutaPermitida('eyes', destino)).toBe(true)
    expect(NAV.some((n) => n.href === destino)).toBe(false)
  })
})

describe('Administracion en solo Space Eyes', () => {
  const MODULOS = ['dashboard', 'comercial', 'inventario', 'finanzas', 'administracion'].map((key) => ({ key, label: key }))

  it('completa: la matriz, las areas y todas las piezas, sin tocar', () => {
    expect(modulosDePermiso('completa', MODULOS)).toEqual(MODULOS)
    expect(areasEnEdicion('completa', areasDeModulo('inventario'))).toEqual(areasDeModulo('inventario'))
    expect(nombreDeModuloEnEdicion('completa', 'inventario')).toBeNull()
    for (const p of ['organizaciones', 'config-negocio', 'candado'] as const) expect(muestraEnEdicion('completa', p)).toBe(true)
  })

  it('eyes: la matriz deja la fila que controla Space Eyes y Administracion', () => {
    expect(modulosDePermiso('eyes', MODULOS).map((m) => m.key)).toEqual(['inventario', 'administracion'])
    expect(nombreDeModuloEnEdicion('eyes', 'inventario')).toBe('Space Eyes')
    expect(nombreDeModuloEnEdicion('eyes', 'administracion')).toBeNull()
  })

  // Si Space Eyes dejara de colgar de `inventario`, la fila que se ensena
  // dejaria de controlar las camaras: esta prueba lo atrapa.
  it('la fila que se llama Space Eyes es la que de verdad lo controla', () => {
    expect(areasDeModulo('inventario').some((a) => a.clave === 'space-eyes')).toBe(true)
    expect(areasEnEdicion('eyes', areasDeModulo('inventario')).map((a) => a.clave)).toEqual(['space-eyes'])
  })

  it('eyes: sin CRMs, sin configuracion del negocio y sin el boton del candado', () => {
    for (const p of ['organizaciones', 'config-negocio', 'candado'] as const) expect(muestraEnEdicion('eyes', p)).toBe(false)
  })
})
