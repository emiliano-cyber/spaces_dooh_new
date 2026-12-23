import { describe, it, expect } from 'vitest'
import {
  FILTROS,
  VISTA_LISTA_INICIAL,
  empresaQueAplica,
  leerVistaLista,
  serializarVistaLista,
} from './space-eyes-vista-lista'

// ============================================================================
//  La vista del listado de Space Eyes que recuerda cada navegador: qué filtro
//  y qué empresa. Pedido del dueño el 17-dic-2026: «que siempre se guarde la
//  configuración de la vista que haya escogido el usuario».
//
//  Lo que se fija aquí es que la preferencia NUNCA rompa la pantalla: viene de
//  localStorage, y localStorage puede traer cualquier cosa — basura, una
//  versión vieja de la aplicación, o nada.
// ============================================================================

describe('leer la preferencia guardada', () => {
  it('sin nada guardado: todos los equipos y todas las empresas', () => {
    expect(leerVistaLista(null)).toEqual(VISTA_LISTA_INICIAL)
    expect(VISTA_LISTA_INICIAL).toEqual({ filtro: 'todos', empresa: 'todas' })
  })

  it('lo que se guardó vuelve igual', () => {
    const v = { filtro: 'sin-linea' as const, empresa: 'Grupo G500' }
    expect(leerVistaLista(serializarVistaLista(v))).toEqual(v)
  })

  it('cada filtro que existe se puede guardar y recuperar', () => {
    for (const filtro of FILTROS) {
      expect(leerVistaLista(JSON.stringify({ filtro })).filtro).toBe(filtro)
    }
  })

  it('basura no rompe nada: vuelve al valor de fábrica', () => {
    expect(leerVistaLista('{no es json')).toEqual(VISTA_LISTA_INICIAL)
    expect(leerVistaLista('42')).toEqual(VISTA_LISTA_INICIAL)
    expect(leerVistaLista('null')).toEqual(VISTA_LISTA_INICIAL)
    expect(leerVistaLista('[]')).toEqual(VISTA_LISTA_INICIAL)
  })

  it('un filtro que ya no existe no deja la pantalla vacía', () => {
    // Si mañana se quita un filtro, quien lo tenía guardado abre en «Todos»,
    // no en una lista sin equipos y sin pestaña encendida.
    expect(leerVistaLista(JSON.stringify({ filtro: 'bateria' })).filtro).toBe('todos')
  })

  it('campos de tipo equivocado se descartan uno por uno, no todo', () => {
    expect(leerVistaLista(JSON.stringify({ filtro: 'atencion', empresa: 7 }))).toEqual({
      filtro: 'atencion',
      empresa: 'todas',
    })
    expect(leerVistaLista(JSON.stringify({ filtro: 3, empresa: 'ASNET' }))).toEqual({
      filtro: 'todos',
      empresa: 'ASNET',
    })
  })

  it('una empresa vacía es como no haber elegido ninguna', () => {
    expect(leerVistaLista(JSON.stringify({ empresa: '' })).empresa).toBe('todas')
  })
})

describe('la empresa guardada frente a la flota de hoy', () => {
  it('se respeta cuando la empresa sigue ahí', () => {
    expect(empresaQueAplica('ASNET', ['ASNET', 'G500'])).toBe('ASNET')
  })

  it('«todas» es «todas» aunque no haya flota', () => {
    expect(empresaQueAplica('todas', [])).toBe('todas')
  })

  it('mientras la flota carga no se esconde nada', () => {
    expect(empresaQueAplica('ASNET', [])).toBe('todas')
  })

  it('una empresa que ya no existe enseña la flota entera, no una lista vacía', () => {
    // El caso real: se migró el último equipo de esa empresa. Si se filtrara
    // igual, la pantalla abriría en blanco y parecería que se perdió la flota.
    expect(empresaQueAplica('SE FUE', ['ASNET', 'G500'])).toBe('todas')
  })
})

// 23-dic-2026: la vista es de CADA usuario, y la última lista se pinta al entrar.
import { claveVistaLista, leerListaGuardada, serializarListaGuardada, CLAVE_VISTA_LISTA } from './space-eyes-vista-lista'

describe('la vista de cada usuario', () => {
  it('cada usuario tiene su clave; sin usuario, la del navegador', () => {
    expect(claveVistaLista('u1')).toBe(`${CLAVE_VISTA_LISTA}:u1`)
    expect(claveVistaLista('u2')).not.toBe(claveVistaLista('u1'))
    expect(claveVistaLista(undefined)).toBe(CLAVE_VISTA_LISTA)
    expect(claveVistaLista(null)).toBe(CLAVE_VISTA_LISTA)
  })
})

describe('la última lista vista', () => {
  const ahora = Date.UTC(2026, 11, 23, 12)
  it('vuelve igual si es de hoy', () => {
    const equipos = [{ id: 1, nombre: 'A' }]
    expect(leerListaGuardada(serializarListaGuardada(equipos, ahora - 60_000), ahora)).toEqual(equipos)
  })
  it('más de un día, basura o nada: no se enseña', () => {
    expect(leerListaGuardada(serializarListaGuardada([{ id: 1 }], ahora - 25 * 3600_000), ahora)).toBeNull()
    expect(leerListaGuardada('{no es json', ahora)).toBeNull()
    expect(leerListaGuardada('{"en":"ayer","equipos":[]}', ahora)).toBeNull()
    expect(leerListaGuardada('{"en":1,"equipos":{}}', ahora)).toBeNull()
    expect(leerListaGuardada(null, ahora)).toBeNull()
  })
})
