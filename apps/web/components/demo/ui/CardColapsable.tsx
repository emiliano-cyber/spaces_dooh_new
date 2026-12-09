'use client'

import * as React from 'react'
import { useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Card, CardHeader, CardTitle, CardContent } from './Card'
import { CLAVE_PLEGADAS, leerPlegadas, conPlegada } from '@/lib/secciones-plegadas'
import { useTexto } from '@/lib/i18n/contexto'

// ============================================================================
//  Tarjeta con encabezado plegable. Mismo gesto que las secciones de la ficha
//  de campaña: clic en el encabezado abre y cierra.
//
//  Existe como primitiva compartida y no copiada en cada pantalla porque la
//  ficha de campaña ya tenía su propia `Seccion` local: una segunda copia suelta
//  es como divergen dos pantallas que deberían plegarse igual.
//
//  El contenido se DESMONTA al cerrar, no se esconde con CSS. Así una tabla
//  larga deja de pesar en el DOM, que es media razón para poder plegarla. El
//  precio es que su estado interno (la página de un paginador, una fila
//  desplegada) se reinicia al volver a abrir; para estas tarjetas es lo
//  aceptable.
//
//  Accesibilidad: el encabezado entero responde al ratón, pero quien navega con
//  teclado necesita un control REAL — de ahí el botón del galón con
//  `aria-expanded`. Un `div` con onClick no recibe foco ni anuncia su estado, y
//  la sección quedaría inalcanzable sin ratón.
// ============================================================================

export function CardColapsable({
  titulo,
  icono,
  subtitulo,
  resumen,
  accion,
  id,
  defaultAbierto = true,
  className,
  headerClassName,
  contentClassName,
  children,
}: {
  titulo: string
  icono?: React.ReactNode
  // Se pliega CON el título: es explicación de la sección, no contenido. Si
  // quedara visible al cerrar, la tarjeta cerrada seguiría ocupando tres
  // líneas y plegarla no ahorraría nada.
  subtitulo?: React.ReactNode
  // Cifras del encabezado («3 vencidas · $12,000 por pagar»). Va DENTRO del
  // área que pliega, al contrario que `accion`: es texto, y pulsar sobre texto
  // esperando que pliegue y que no pase nada es de las cosas que se sienten
  // rotas sin saber por qué.
  resumen?: React.ReactNode
  // Botones propios de la sección (descargar, añadir…). Van fuera del área que
  // pliega: pulsarlos no debe cerrar la tarjeta.
  accion?: React.ReactNode
  // PLEG-01 · con `id` (estable y único en la app, p. ej. «finanzas.cobranza»)
  // la tarjeta RECUERDA si la persona la dejó plegada, en su navegador. Sin
  // `id` se comporta como siempre: abierta al cargar.
  id?: string
  defaultAbierto?: boolean
  className?: string
  headerClassName?: string
  contentClassName?: string
  children: React.ReactNode
}) {
  const t = useTexto()
  const [abierto, setAbierto] = useState(defaultAbierto)
  // Lo guardado se lee DESPUÉS de montar y no en el `useState`: el servidor no
  // tiene localStorage, y leerlo en el primer render daría un HTML distinto al
  // del cliente (error de hidratación). El precio es un parpadeo de un cuadro
  // en las tarjetas que la persona dejó plegadas.
  useEffect(() => {
    if (!id) return
    try {
      if (leerPlegadas(localStorage.getItem(CLAVE_PLEGADAS)).includes(id)) setAbierto(false)
    } catch {
      // Modo privado o almacenamiento bloqueado: se queda como venía.
    }
  }, [id])

  function alternar() {
    const nuevo = !abierto
    setAbierto(nuevo)
    if (!id) return
    try {
      const lista = leerPlegadas(localStorage.getItem(CLAVE_PLEGADAS))
      localStorage.setItem(CLAVE_PLEGADAS, JSON.stringify(conPlegada(lista, id, !nuevo)))
    } catch {
      // Sin almacenamiento la tarjeta se pliega igual; solo no lo recuerda.
    }
  }
  return (
    // Plegada no se estira: en una fila `items-stretch` (Dashboard, alertas y
    // huecos) se quedaría como un recuadro vacío con la altura de la vecina.
    <Card className={cn(!abierto && 'self-start', className)}>
      <CardHeader
        className={cn(
          'flex cursor-pointer select-none flex-row flex-wrap items-center justify-between gap-2',
          headerClassName,
        )}
        onClick={alternar}
      >
        <div className="min-w-0">
          <CardTitle className="flex min-w-0 items-center gap-1.5">
            {icono}
            {titulo}
          </CardTitle>
          {abierto && subtitulo ? <div className="mt-0.5 text-[12px] text-muted">{subtitulo}</div> : null}
        </div>
        {resumen ? <div className="ml-auto min-w-0 max-w-full">{resumen}</div> : null}
        <div className="ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          {accion}
          <button
            type="button"
            aria-expanded={abierto}
            aria-label={t(abierto ? 'compartidos.plegar.minimizar' : 'compartidos.plegar.expandir', { titulo })}
            onClick={alternar}
            className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded border-0 bg-transparent text-muted fino:h-8 fino:w-8 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <ChevronDown className={cn('h-4 w-4 transition-transform', abierto && 'rotate-180')} />
          </button>
        </div>
      </CardHeader>
      {abierto && <CardContent className={contentClassName}>{children}</CardContent>}
    </Card>
  )
}
