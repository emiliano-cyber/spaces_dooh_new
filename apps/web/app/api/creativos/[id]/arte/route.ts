import { exigir } from '@/lib/server/auth'
import { creativoTieneOrdenImpresion } from '@/lib/server/impresion-repo'
import { q1 } from '@/lib/server/db'
import { decodificarDataUrl } from '@/lib/data-url'
import { imagenDeHtml } from '@/lib/creativo-html'
import { tenantActual } from '@/lib/server/tenant'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// ============================================================================
//  GET /api/creativos/:id/arte — El arte del creativo, servido como archivo.
// ----------------------------------------------------------------------------
//  POR QUÉ EXISTE: hasta ahora el arte viajaba INCRUSTADO en `/api/estado`, el
//  endpoint que hidrata todo el shell. Medido en producción: 2,977 kB en cuatro
//  creativos de G500, sobre una base de datos que entera pesa 21 MB. O sea que
//  cada carga de página se traía casi 3 MB de imágenes para pintar unos KPI que
//  no usan ninguna. Las consultas nunca fueron el problema —la más pesada tarda
//  0.077 ms—, el problema era el peso de la respuesta.
//
//  Ahora `archivoUrl` apunta AQUÍ y el navegador pide el arte solo en la
//  pantalla que lo enseña, en paralelo y con caché. Mismo patrón que el logo.
//
//  CON sesión, al revés que el logo: un logo es la marca que la empresa enseña,
//  pero el arte de una campaña es material del cliente y no tiene por qué poder
//  verlo cualquiera con el id. Va por `comercial.ver`, que es el permiso que ya
//  exige la pantalla de Creativos, y la RLS acota el tenant por debajo.
// ============================================================================

export async function GET(req: Request, { params }: { params: { id: string } }) {
  // IMP-CREA (17/11) · Imprenta enseña el arte de las campañas que imprime.
  // Quien no tiene `comercial.ver` pero sí `imprenta.ver` puede verlo, y SOLO
  // si ese creativo es de una campaña con orden de impresión: no se abre el
  // arte de toda la empresa a la imprenta, solo el que tiene que imprimir.
  let g = await exigir('comercial', 'ver')
  if (!g.ok && g.status === 403) {
    const gi = await exigir('imprenta', 'ver')
    if (gi.ok && (await creativoTieneOrdenImpresion(params.id))) g = gi
  }
  if (!g.ok) return new Response(null, { status: g.status })

  // CAMBIO-ARTE (01/12) · `?version=<id>`: el arte de una versión ANTERIOR
  // del creativo (`creatividad_versiones`), para el historial de la campaña.
  // Mismo permiso; la versión tiene que ser de ESTE creativo y de esta
  // organización (además de la RLS), si no 404.
  const version = new URL(req.url).searchParams.get('version')
  if (version != null && !/^[0-9a-f-]{36}$/i.test(version)) return new Response(null, { status: 404 })
  const r = version
    ? await q1<{ archivo_url: string | null; codigo: string | null }>(
        'select archivo_url, codigo from creatividad_versiones where id = $1 and creatividad_id = $2 and tenant_id = $3',
        [version, params.id, await tenantActual()],
      )
    : await q1<{ archivo_url: string | null; codigo: string | null }>(
        'select archivo_url, codigo from creatividades where id = $1',
        [params.id],
      )
  if (!r) return new Response(null, { status: 404 })

  // Tres formas de guardar lo mismo, por historia, y el ORDEN importa:
  //
  //  1. `archivo_url` como data URL de imagen — el caso directo.
  //  2. HTML que ENVUELVE una imagen (`imagenAHtml`): se sirve la IMAGEN, no el
  //     documento. Esto no es un atajo, es lo que hace que la rejilla funcione:
  //     cada uno de esos documentos pesa ~1 MB y lleva un desenfoque de 28 px,
  //     así que once miniaturas montadas como HTML dejan al navegador
  //     inutilizable — comprobado, el renderizador se cuelga. La interfaz ya
  //     extraía la imagen así cuando el arte viajaba en el payload; al dejar de
  //     mandarlo, la extracción se mudó aquí.
  //  3. HTML de verdad — se sirve tal cual.
  const img =
    decodificarDataUrl(r.archivo_url) ??
    decodificarDataUrl(imagenDeHtml(r.codigo)) ??
    decodificarDataUrl(imagenDeHtml(htmlDeDataUrl(r.archivo_url)))

  const cuerpo: BodyInit | null = img
    ? new Uint8Array(img.bytes)
    : (r.codigo ?? htmlDeDataUrl(r.archivo_url))
  if (!cuerpo) return new Response(null, { status: 404 })

  const tipo = img ? img.tipo : 'text/html; charset=utf-8'

  return new Response(cuerpo, {
    status: 200,
    headers: {
      'Content-Type': tipo,

      // El mismo blindaje que la ruta del logo, y aquí importa MÁS: un creativo
      // HTML es código que sube una persona, y servirlo desde nuestro origen
      // sin esto sería ejecutarlo con nuestras cookies delante al abrir la URL
      // directa. La pantalla ya lo mete en un <iframe sandbox>, pero eso protege
      // el iframe, no a quien pegue la URL en la barra de direcciones.
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',

      // PRIVADA, no `public`: lleva material de un cliente y va detrás de
      // sesión. `public` autorizaría a un proxy compartido a guardarlo y
      // servírselo a otro. El arte de un creativo no cambia —para reemplazarlo
      // se sube otro y cambia el id—, así que una hora es holgado y seguro.
      'Cache-Control': 'private, max-age=3600',
    },
  })
}

// Un `data:text/html,...` sin base64 (se guardaron así algunos creativos de
// código). `decodificarDataUrl` los rechaza a propósito —solo sirve imágenes—
// así que el texto se saca aquí.
function htmlDeDataUrl(dataUrl: string | null): string | null {
  if (!dataUrl) return null
  const m = /^data:text\/html[^,]*,([\s\S]*)$/i.exec(dataUrl.trim())
  if (!m) return null
  try {
    return decodeURIComponent(m[1])
  } catch {
    // Un `%` suelto sin escapar hace estallar `decodeURIComponent`. El
    // contenido crudo sigue siendo mejor que un 500.
    return m[1]
  }
}
