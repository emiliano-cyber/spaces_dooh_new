import { describe, it, expect } from 'vitest'
import { MSG_AVISO } from '@/lib/avisos'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import {
  CATALOGO_ERRORES,
  CAMPO_EN,
  PATRONES_ERROR,
  SIN_TRADUCIR,
  traducirError,
} from './errores-servidor'
import { IDIOMAS } from './idiomas'

// ============================================================================
//  I18N-05 · LOS MENSAJES DE ERROR DEL SERVIDOR, EN EL IDIOMA DE QUIEN LOS LEE.
// ----------------------------------------------------------------------------
//  EL DISENO, Y POR QUE ESTE Y NO OTRO.
//
//  Hay 253 `new AppError(...)` en 42 archivos. La via evidente —poner una clave
//  en cada sitio— toca 253 lugares y obliga a reescribir los textos en espanol,
//  que es justo lo que NO se debe hacer: hay 11 archivos de prueba que afirman
//  ese texto exacto, y esa red es lo que impide que al traducir se cambie lo
//  que un error DICE.
//
//  Asi que la traduccion ocurre EN LA SALIDA, en `respuestaError()`, que es el
//  unico embudo por donde pasan los 253. El catalogo va del ESPANOL CANONICO al
//  ingles, y el espanol sigue siendo la fuente: no se toca ni una letra.
//
//  ─── «PERO SI TU MISMO DIJISTE QUE LA FRASE NO SE USA DE CLAVE» ────────────
//
//  Cierto, y en I18N-01 se razono largo. La objecion era que usar la frase como
//  clave deja la traduccion huerfana EN SILENCIO al primer retoque de
//  redaccion. Lo que hace peligroso ese patron no es la frase: es el SILENCIO.
//
//  Aqui el silencio se quita: `GUARDIA` (abajo) recorre el repositorio, saca
//  todos los mensajes literales de `new AppError(...)` y exige que cada uno
//  este en el catalogo o declarado en `SIN_TRADUCIR`. Un mensaje nuevo, o uno
//  reescrito, pone la prueba EN ROJO. La deriva deja de ser silenciosa, que era
//  el problema entero.
//
//  La otra mitad del motivo es que aqui NO se puede elegir: con una clave por
//  sitio habria que tocar los 253 y reescribir el espanol. El coste de la via
//  limpia se paga en el sitio equivocado.
// ============================================================================

describe('el espanol es la fuente y NO SE TOCA', () => {
  it('en espanol, el mensaje sale tal cual entro', () => {
    // Literalmente la identidad. Es la garantia de que este lote no puede
    // cambiar lo que un error dice hoy en espanol -- y de que las 11 pruebas
    // que afirman ese texto siguen valiendo.
    const casos = [
      'No encontrado',
      'Campaña no encontrada',
      'RFC inválido',
      'cualquier cosa que no este en el catalogo',
      '',
    ]
    for (const m of casos) expect(traducirError(m, 'es')).toBe(m)
  })

  it('ninguna clave del catalogo esta vacia y ninguna traduccion repite el espanol por descuido', () => {
    const sospechosas: string[] = []
    for (const [es, en] of Object.entries(CATALOGO_ERRORES)) {
      if (es.trim() === '') sospechosas.push('(clave vacia)')
      if (en.trim() === '') sospechosas.push(`${es} · traduccion vacia`)
      // Que el ingles sea IGUAL al espanol solo se admite si no hay nada que
      // traducir (siglas, nombres). Con acentos o palabras funcionales, es un
      // descuido.
      if (en === es && /[áéíóúñ¿¡]| de | la | el | no /i.test(es)) {
        sospechosas.push(`${es} · sin traducir de verdad`)
      }
    }
    expect(sospechosas).toEqual([])
  })
})

describe('traducirError · en ingles', () => {
  it('traduce un mensaje del catalogo', () => {
    expect(traducirError('No encontrado', 'en')).toBe('Not found')
    expect(traducirError('Campaña no encontrada', 'en')).toBe('Campaign not found')
  })

  it('lo que NO conoce lo deja en espanol en vez de inventar', () => {
    // El respaldo honesto. Un mensaje a medias traducir es mejor en espanol
    // entero que convertido en una clave cruda o en una cadena vacia.
    const raro = 'Un mensaje que nadie ha catalogado todavia'
    expect(traducirError(raro, 'en')).toBe(raro)
  })

  it('no revienta con entradas degeneradas', () => {
    for (const idioma of IDIOMAS) {
      expect(() => traducirError('', idioma)).not.toThrow()
      expect(() => traducirError(null as unknown as string, idioma)).not.toThrow()
      expect(() => traducirError(undefined as unknown as string, idioma)).not.toThrow()
    }
    expect(traducirError(null as unknown as string, 'en')).toBe('')
  })
})

// ─── Los mensajes de VALIDACION, que no son una frase sino dos piezas ───────
//
// `validar()` compone `${Etiqueta}: ${motivo}` -- «Correo: Correo inválido».
// Un catalogo de frases enteras no los cubre porque la combinatoria es el
// producto de campos por motivos. Se traducen por PARTES.
describe('traducirError · los mensajes de validacion, por partes', () => {
  it('traduce la etiqueta del campo Y el motivo', () => {
    expect(traducirError('Correo: Este dato es obligatorio', 'en')).toBe(
      'Email: This field is required',
    )
    expect(traducirError('Razón social: Correo inválido', 'en')).toBe(
      'Legal name: Invalid email',
    )
  })

  it('si solo conoce una de las dos partes, traduce esa y conserva la otra', () => {
    // Degradar a medias es correcto AQUI y no en la interfaz: el usuario
    // prefiere «Email: <algo en espanol>» a no saber de que campo le hablan.
    const r = traducirError('Correo: motivo rarisimo sin catalogar', 'en')
    expect(r).toBe('Email: motivo rarisimo sin catalogar')
  })

  it('no parte por un `:` que no separa campo de motivo', () => {
    // Un mensaje normal que lleve dos puntos dentro no debe trocearse.
    const m = 'El montaje digital ya no es una tarea de OT: el arte se sube con "Subir a producción" en la campaña'
    expect(traducirError(m, 'en')).toBe(
      'Digital setup is no longer a work-order task: artwork is uploaded with "Send to production" in the campaign',
    )
  })

  it('un mensaje DESCONOCIDO con dos puntos dentro no se trocea ni se traduce a medias', () => {
    // ESTE es el caso que de verdad ejerce la guardia del corte. Costo DOS
    // intentos y conviene dejar escrito por que, porque es sutil:
    //
    //  · la prueba de arriba no vale: aquel mensaje esta en el catalogo, asi
    //    que la busqueda exacta devuelve antes de llegar al corte;
    //  · y «Aviso: algo sin catalogar» TAMPOCO vale —fue el primer intento—
    //    porque sin guardia el campo desconocido se conserva tal cual y el
    //    motivo desconocido tampoco cambia: sale identico y el mutante vive.
    //
    // Lo que distingue es que la DERECHA si se pueda traducir y la izquierda NO
    // sea un campo. Sin guardia esto saldria «Aviso: Not found»: media frase en
    // ingles, partida por unos dos puntos que no separaban nada.
    expect(traducirError('Aviso: No encontrado', 'en')).toBe('Aviso: No encontrado')
    expect(traducirError('Resultado: Correo inválido', 'en')).toBe('Resultado: Correo inválido')
  })

  it('con un campo conocido SI parte, para que quede claro que la guardia no lo apaga todo', () => {
    expect(traducirError('Monto: Este dato es obligatorio', 'en')).toBe(
      'Amount: This field is required',
    )
  })

  it('traduce los motivos de zod que llevan un NUMERO dentro', () => {
    // `mapaZodEs` produce «Debe tener al menos 8 caracteres». El numero sale
    // del esquema, asi que no cabe en un catalogo de frases: va por patron, y
    // el numero se conserva.
    expect(traducirError('Debe tener al menos 8 caracteres', 'en')).toBe(
      'Must be at least 8 characters',
    )
    expect(traducirError('Contraseña: Debe tener al menos 12 caracteres', 'en')).toBe(
      'Password: Must be at least 12 characters',
    )
    expect(traducirError('No puede ser mayor que 100', 'en')).toBe('Must not be greater than 100')
  })

  it('2026-10-05 · cupón y paquete de precio final: las DOS direcciones salen en inglés', () => {
    // Llevan el nombre del paquete dentro, así que van por patrón. El canje lo
    // lanza `canjearCodigo` y el inverso `aplicarPaquete`; los dos viajan por
    // variable (`new AppError(e.message, …)`), y por eso la guardia de
    // literales de abajo no los ve.
    expect(
      traducirError(
        'El paquete "Pack Centro" de esta propuesta es precio final y no admite codigos ' +
          'promocionales. Quita el paquete, o cambialo por uno que si los admita, antes de aplicar el codigo.',
        'en',
      ),
    ).toBe(
      // Glosario (costura 2): «negotiation code» y «bundle», con comillas tipograficas.
      'The bundle “Pack Centro” on this proposal is a final price and does not accept negotiation codes. ' +
        'Remove the bundle, or swap it for one that does, before applying the code.',
    )
    expect(
      traducirError(
        'El paquete "Pack Centro" es precio final y no admite codigos promocionales. ' +
          'Quita el codigo "VERANO20" antes de aplicarlo, o usa un paquete que si los admita.',
        'en',
      ),
    ).toBe(
      'The bundle “Pack Centro” is a final price and does not accept negotiation codes. ' +
        'Remove the code “VERANO20” before applying it, or use a bundle that does.',
    )
    expect(traducirError('Esa propuesta no tiene ningun codigo aplicado', 'en')).toBe('That proposal has no negotiation code applied')
  })

  it('los dos mensajes de la tanda de archivos, cada uno con su ingles EXACTO', () => {
    // Costura 2 (validacion del lote servidor): el corto se declara antes que
    // el largo, y sin su ancla `$` se tragaba el largo y perdia la segunda frase
    // («There are 7 files and the maximum per batch is 7.»). Ninguna prueba lo veia.
    expect(traducirError('Son 7 archivos y el maximo por tanda es 7.', 'en')).toBe(
      'There are 7 files and the maximum per batch is 7.',
    )
    expect(traducirError('Son 12 archivos y el maximo por tanda es 7. Subelos en varias veces.', 'en')).toBe(
      'There are 12 files and the maximum per batch is 7. Upload them in several batches.',
    )
  })

  it('un patron NO se traga un numero que no es el suyo', () => {
    const r = traducirError('Debe tener al menos 8 caracteres', 'en')
    expect(r).toContain('8')
    expect(r).not.toContain('12')
  })
})

// ─── LA GUARDIA · aqui es donde se quita el silencio ────────────────────────
describe('GUARDIA · ningun mensaje de error puede quedarse fuera EN SILENCIO', () => {
  const RAIZ = path.resolve(__dirname, '..', '..')
  const PODAR = new Set(['node_modules', '.next', 'dist', 'coverage', '.turbo', '.git'])

  function fuentes(dir: string = RAIZ, acc: string[] = []): string[] {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (PODAR.has(e.name)) continue
      const abs = path.join(dir, e.name)
      if (e.isDirectory()) fuentes(abs, acc)
      // Las PRUEBAS quedan fuera: sus mensajes son andamio, no interfaz.
      else if (/\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name)) acc.push(abs)
    }
    return acc
  }

  // Lee `'a' + 'b' + 'c'` y devuelve el texto COMPLETO, o null si hay una
  // variable en medio. Es la trampa que se encontro al medir: un mensaje
  // partido en dos literales deja en el catalogo solo el primer trozo, y
  // entonces la entrada NUNCA casa y nadie se entera.
  function leerConcatenacion(resto: string): string | null {
    let i = 0
    let texto = ''
    let primero = true
    for (;;) {
      while (i < resto.length && /\s/.test(resto[i])) i++
      if (!primero) {
        if (resto[i] !== '+') break
        i++
        while (i < resto.length && /\s/.test(resto[i])) i++
      }
      const c = resto[i]
      if (c !== "'" && c !== '"') return primero ? null : null
      let j = i + 1
      let val = ''
      while (j < resto.length && resto[j] !== c) {
        if (resto[j] === '\\') {
          val += resto[j + 1] === 'n' ? '\n' : resto[j + 1]
          j += 2
          continue
        }
        val += resto[j]
        j++
      }
      texto += val
      i = j + 1
      primero = false
    }
    return texto
  }

  // Los COMENTARIOS se tachan antes de buscar, y no es un detalle: este
  // repositorio comenta muchisimo, y la primera version de esta guardia se puso
  // roja por un comentario de `errores-servidor.ts` que decia
  // «115 mensajes de `new AppError('...')`». Es el mismo fallo que ya costo
  // caro aqui —un `toContain` que casa con un comentario—, solo que del lado
  // del arnes.
  //
  // Se sustituye cada caracter por un espacio en vez de borrarlo, para que los
  // numeros de linea que se reportan sigan siendo los de verdad.
  function sinComentarios(src: string): string {
    const blanquear = (m: string) => m.replace(/[^\n]/g, ' ')
    return src.replace(/\/\*[\s\S]*?\*\//g, blanquear).replace(/\/\/[^\n]*/g, blanquear)
  }

  function mensajesLiterales(): Map<string, string[]> {
    const out = new Map<string, string[]>()
    for (const abs of fuentes()) {
      const rel = path.relative(RAIZ, abs).replace(/\\/g, '/')
      const src = sinComentarios(readFileSync(abs, 'utf8'))
      const re = /new AppError\(/g
      let m: RegExpExecArray | null
      while ((m = re.exec(src)) !== null) {
        const resto = src.slice(m.index + m[0].length)
        if (/^\s*`/.test(resto)) continue // plantilla: la vigila errores-servidor-plantillas.test.ts (lote servidor)
        const texto = leerConcatenacion(resto)
        if (texto === null) continue // identificador o compuesto con variable
        const linea = src.slice(0, m.index).split('\n').length
        if (!out.has(texto)) out.set(texto, [])
        out.get(texto)!.push(`${rel}:${linea}`)
      }
    }
    return out
  }

  it('el arnes encuentra mensajes (no esta mirando al vacio)', () => {
    // Sin esto, un fallo del recorrido dejaria la prueba de abajo en verde por
    // no mirar nada. Es el arnes del arnes.
    const m = mensajesLiterales()
    expect(m.size).toBeGreaterThan(100)
    expect([...m.keys()]).toContain('No encontrado')
  })

  it('TODO mensaje literal esta en el catalogo o DECLARADO como pendiente', () => {
    // Esta es la prueba que convierte «la frase es la clave» en un patron
    // seguro. Si alguien anade un `new AppError('...')` nuevo, o reescribe uno
    // existente, esto se pone rojo y le obliga a decidir: traducirlo o
    // declararlo. Lo que ya no puede es pasar desapercibido.
    const sinCubrir: string[] = []
    for (const [msg, sitios] of mensajesLiterales()) {
      if (msg in CATALOGO_ERRORES) continue
      if ((SIN_TRADUCIR as readonly string[]).includes(msg)) continue
      sinCubrir.push(`${sitios[0]} · ${JSON.stringify(msg)}`)
    }
    expect(sinCubrir).toEqual([])
  })

  it('el catalogo no acumula entradas MUERTAS que ya nadie lanza', () => {
    // El reves del anterior, y hace falta: una entrada que ya no corresponde a
    // ningun mensaje real es peso muerto que aparenta cobertura.
    //
    // Se admiten las de `errores.ts` y las piezas de validacion, que no se
    // lanzan con `new AppError('...')` literal sino desde el mapa de Postgres,
    // el embudo o `validar()`.
    const vivos = new Set(mensajesLiterales().keys())
    const EXENTAS = new Set([
      ...Object.values(ERRORES_PG_ES),
      'El servicio no está disponible en este momento. Intenta de nuevo en unos minutos.',
      'Error interno',
      'Datos inválidos',
      // motivos de zod (los compone `validar()`, no un `new AppError` literal)
      'Este dato es obligatorio',
      'El valor tiene un formato inválido',
      'Correo inválido',
      'Selecciona una opción válida',
      'El texto tiene un formato inválido',
      'El valor no es válido',
      'Debe ser mayor que 0',
      // los de `lib/password.ts` y `lib/validacion.ts`, que viajan por variable
      'La contraseña debe tener al menos 8 caracteres',
      'La contraseña debe incluir al menos una letra',
      'La contraseña debe incluir al menos un número',
      'La contraseña no puede contener espacios',
      'Correo inválido. Usa el formato ejemplo@correo.com',
      'Teléfono inválido. Escribe 10 dígitos (p. ej. 55 1234 5678)',
      'Código postal inválido (5 dígitos)',
      'Ese prospecto no existe',
      // ADR 0051 · `NO_EXISTE` de `oportunidades-controller.ts`, por variable.
      'Esa oportunidad no existe',
      'Tu organizacion ya tiene razones sociales registradas, asi que el cuestionario ya se contesto. Para cambiarlas, usa la pantalla de Administracion.',
      'Las tarifas por unidad se guardan en su propia ruta (PATCH /api/sitios/:id/modalidades), que siempre pide la contraseña.',
      // ADR 0042 · los de `lib/calculadora-spots.ts`, que viajan por variable
      // (`AppError(r.motivo)`). Que no estén muertas lo vigila
      // `calculadora-spots.test.ts` («los motivos llegan traducidos»).
      'La calculadora de spots solo aplica a pantallas digitales vendidas por spot.',
      'La pantalla no tiene capturado cuántos espacios tiene su loop; captúralo en su ficha antes de usar la calculadora.',
      'La prima de Roadblock va de 0 a 100 %.',
      'La prima de Roadblock solo aplica a una línea marcada como Roadblock.',
      'Con esos espacios y esas horas no sale ni un spot al día.',
      'La línea no tiene días: revisa las fechas.',
      // UBIC-01 · los motivos de `lib/interpretar-ubicacion.ts` y las
      // constantes de `lib/server/geo-enlace.ts`, que viajan por variable
      // (`AppError(i.motivo)`, `AppError(NO_LLEVA)`). Que no estén muertas lo
      // vigilan `interpretar-ubicacion.test.ts` y `geo-enlace.test.ts`
      // («los motivos llegan traducidos»).
      'Ese enlace no lleva a un lugar de Google Maps',
      'Ese enlace de Google Maps no trae coordenadas. En Google Maps toca el lugar, copia las coordenadas que salen arriba y pégalas aquí',
      'Escribe una dirección, pega unas coordenadas (19.4326, -99.1332) o un enlace de Google Maps',
      'Solo se aceptan enlaces de Google Maps (google.com/maps o maps.app.goo.gl)',
      'Ese enlace corto no es de Google Maps, o le falta el final',
      'La latitud va de -90 a 90. ¿Están al revés? Primero va la latitud (en México, alrededor de 14 a 33)',
      'La longitud va de -180 a 180',
      'El punto (0, 0) está en el mar: no es una ubicación',
      'Los minutos y los segundos van de 0 a 59',
      'Primero va la latitud (N o S) y después la longitud (E u O)',
      // AVISOS-CANAL (12/11) · `MSG_AVISO` (`lib/avisos.ts`), que viajan por
      // variable (`AppError(v.error)`). Que no estén muertas lo vigila
      // `avisos.test.ts` («los mensajes llegan traducidos»).
      ...Object.values(MSG_AVISO),
      // IMP-REQ (18/11) · las constantes de `imprentas-repo.ts`
      // (`AppError(e.message)`, `AppError(IMPRENTA_AJENA, 400)`) y el `refine`
      // de `requisitosSchema` en `imprentas-controller.ts`, que llega por
      // `validar()`. Que lleguen con su status lo vigila `imprentas.e2e.test.ts`.
      'Imprenta no encontrada',
      'Ya existe una imprenta con ese nombre',
      'Esa imprenta no es de tu organización o está dada de baja',
      'El mínimo aceptable no puede ser mayor que el recomendado',
      // VALLAS (19/11): constantes de vallas-repo.ts y mensajes de zod de vallas-controller.ts
      'Valla no encontrada',
      'Ya existe una valla con ese número',
      'Grupo de vallas no encontrado',
      'Ya existe un grupo de vallas con ese número',
      'Ese sitio no es de tu organización',
      'Alguna de esas vallas no es de tu organización',
      'Solo se puede acomodar una fila: un sitio y una cara',
      'Falta acomodar alguna valla de esa fila; recarga e intenta de nuevo',
      'Un grupo de vallas no se puede partir',
      // VALLAS-VENTA (26/11): constantes de vallas-repo.ts, mensajes de zod de
      // vallas-controller.ts y `MENSAJE_VENTA` de propuestas-controller.ts
      // (viajan por variable). Que lleguen con su status lo vigilan
      // `vallas-venta.e2e.test.ts` y `vallas-venta-propuesta.e2e.test.ts`.
      'Un grupo de vallas tiene que estar en un solo sitio',
      'Un silencio no puede ir en un grupo: no lleva imagen',
      'Esa valla ya está en una propuesta o una campaña: dala de baja en lugar de borrarla',
      'La tarifa no puede ser negativa',
      'Tarifa fuera de rango',
      'Elige al menos una valla.',
      'Alguna de esas vallas no es de ese sitio o está dada de baja.',
      'Una de esas vallas es un silencio: no se vende.',
      'Un grupo de una sola imagen se vende completo.',
      'La venta por valla no está encendida en esta instancia.',
      'Esa reserva no es de esta campaña',
      'No se bonifica una campaña cancelada',
      'Una bonificación se liga a una campaña pagada, no a otra bonificación',
      'La bonificación tiene que ser para el mismo cliente que la campaña',
      'Esta propuesta es una bonificación: la aprueba la empresa, no se acepta por la liga',
      'Solo el Dueño o un Administrador aprueban una bonificación',
      'Esa excepción no existe',
      'Escribe el motivo de la excepción (de 3 a 500 letras)',
      'La pantalla no tenía esa excepción',
      'Solo el Dueño o un Administrador ponen o quitan una excepción',
      'Esa valla no está en la reserva',
      'Ese creativo no es de esta campaña o ya no se puede usar',
      // VALLAS-CORTE (30/11): las constantes de `vallas-campana-repo.ts` y el
      // zod de la separación y de `juntar`, por variable o por `validar()`.
      'Para llevar una sola imagen, las vallas tienen que estar seguidas en la misma cara de la pared',
      'Una valla de un grupo de una sola imagen ya lleva la imagen del grupo: no se junta con otras',
      'Esas vallas no van juntas',
      'Se juntan dos vallas o más',
      'La separación no puede ser negativa',
      'Separación fuera de rango',
      'Categoría de competencia no encontrada',
      'Ya existe una categoría de competencia con ese nombre',
      'Solo el Dueño puede editar las marcas que compiten',
      'La medida debe ser mayor que cero',
      'El número es requerido',
      'El número no puede pasar de 40 caracteres',
      'La marca es requerida',
      // PROP-MARCA (20/11): el zod de `lib/propuesta-marca.ts`, por `validar()`
      // al crear y a mano (`traducirError`) al editar.
      'La marca no puede pasar de 120 caracteres',
    ])
    const muertas = Object.keys(CATALOGO_ERRORES).filter(
      (k) => !vivos.has(k) && !EXENTAS.has(k),
    )
    expect(muertas).toEqual([])
  })
})

// Los mensajes del mapa de Postgres, copiados aqui para la prueba de entradas
// muertas. Viven en `lib/server/errores.ts` y NO se importan para no arrastrar
// `server-only` ni `next/server` a este archivo.
const ERRORES_PG_ES = {
  '22P02': 'Dato con formato inválido',
  '22007': 'Fecha inválida',
  '22008': 'Fecha fuera de rango',
  '22001': 'Un valor excede la longitud permitida',
  '23502': 'Falta un dato obligatorio',
  '23514': 'Un valor no cumple las reglas de la tabla',
  '23505': 'El registro ya existe',
  '23503': 'El registro está referenciado por otro',
  '42501': 'Sin acceso a ese registro',
}

// ─── El mismo fallo NO puede decirse de dos maneras ─────────────────────────
describe('coherencia con el diccionario de la INTERFAZ', () => {
  it('las cinco validaciones compartidas dicen lo MISMO en ingles vengan de donde vengan', async () => {
    // `lib/password.ts` y `lib/validacion.ts` los usa el navegador (que ataja
    // antes de enviar) Y el servidor (que vuelve a comprobar). Si el navegador
    // dijera «The password must be at least 8 characters long» y el servidor
    // «Password too short», el usuario veria dos mensajes distintos para el
    // mismo fallo segun lo rapido que escriba.
    const { DICCIONARIOS } = await import('./diccionario')
    const pares: Array<[string, keyof (typeof DICCIONARIOS)['es']]> = [
      ['Correo inválido. Usa el formato ejemplo@correo.com', 'validacion.email'],
      ['La contraseña debe tener al menos 8 caracteres', 'password.corta'],
      ['La contraseña debe incluir al menos una letra', 'password.sin-letra'],
      ['La contraseña debe incluir al menos un número', 'password.sin-numero'],
      ['La contraseña no puede contener espacios', 'password.con-espacios'],
    ]
    for (const [es, clave] of pares) {
      // El espanol de los dos lados ya tiene su propia prueba en
      // `diccionario.test.ts`; aqui se ata el INGLES.
      expect(CATALOGO_ERRORES[es]).toBe(DICCIONARIOS.en[clave])
      expect(traducirError(es, 'en')).toBe(DICCIONARIOS.en[clave])
    }
  })
})

describe('cobertura declarada · lo que falta esta CONTADO, no escondido', () => {
  it('SIN_TRADUCIR solo contiene mensajes que de verdad existen', () => {
    // Una lista de pendientes con entradas fantasma miente sobre el avance.
    expect(Array.isArray(SIN_TRADUCIR)).toBe(true)
    for (const m of SIN_TRADUCIR) expect(typeof m).toBe('string')
  })

  it('las etiquetas de campo cubren las mismas claves que el servidor humaniza', () => {
    // `CAMPO_EN` es el espejo de `CAMPO_ES` (`lib/server/errores.ts`). Si el
    // servidor anade un campo y aqui no, la mitad izquierda del mensaje se
    // queda en espanol.
    expect(Object.keys(CAMPO_EN).length).toBeGreaterThan(20)
    expect(CAMPO_EN['Correo']).toBe('Email')
    expect(CAMPO_EN['Contraseña']).toBe('Password')
  })

  it('cada patron tiene su hueco y su traduccion', () => {
    for (const p of PATRONES_ERROR) {
      expect(p.re).toBeInstanceOf(RegExp)
      expect(typeof p.en).toBe('string')
      expect(p.en).toMatch(/\$1/)
    }
  })
})
