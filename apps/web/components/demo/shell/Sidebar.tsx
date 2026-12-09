'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { ChevronDown, ChevronsDownUp, ChevronsUpDown, ExternalLink, Menu, X } from 'lucide-react'
import { useMenuPlegado } from '@/lib/menu-plegado'
import { cn } from '@/lib/cn'
import { SpaceOsMark } from '@/components/demo/ui/SpaceOsMark'
import { TOKEN_TELCO, useConfigNegocio } from '@/lib/data/client'
import { useIdioma } from '@/lib/i18n/contexto'
import { DICCIONARIOS as DIC, type ClaveTexto } from '@/lib/i18n/diccionario'
import { useSesionCtx } from './SesionContext'
import { NAV, GRUPOS, claveDeTexto, hrefActivo, rutasDe } from './nav'
import { useEdicion } from './EdicionContext'
import { navDeEdicion } from '@/lib/edicion'
import { useMenuMovil } from './MenuMovilContext'
import { conFunciones, useFunciones } from './FuncionesContext'
import { TONO } from '@/components/demo/admin/Chip'

// Globo con el nombre de la opción, para el sidebar colapsado. Va por el portal
// de Radix: un tooltip posicionado dentro del <nav> lo recortaría su
// `overflow-y-auto`. `demo-root` en el contenido porque el portal cuelga de
// <body>, fuera del árbol donde viven las variables de color (mismo patrón que
// los menús del Topbar).
function Globo({
  activo,
  texto,
  children,
}: {
  activo: boolean
  texto: string
  children: React.ReactNode
}) {
  if (!activo) return <>{children}</>
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side="right"
          sideOffset={8}
          className="demo-root z-[60] rounded-md border border-border bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-ink shadow-md data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0"
        >
          {texto}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}

// Contenido del sidebar (cabecera + navegación + pie). Se reutiliza para el
// aside de desktop (que puede ir colapsado a modo icono) y el drawer retráctil
// de móvil (siempre expandido).
function SidebarContent({
  onNavegar,
  colapsado = false,
  onAlternarColapso,
}: {
  onNavegar?: () => void
  colapsado?: boolean
  onAlternarColapso?: () => void
}) {
  const pathname = usePathname()
  const { sesion } = useSesionCtx()
  const config = useConfigNegocio()
  // I18N-01. El menú se traduce POR LA CLAVE QUE CADA ENTRADA YA TIENE
  // (`n.key`, `g.key`), no por su rótulo. Es lo que permite que
  // `components/demo/shell/nav.ts` —ARCHIVO DE ALTO CONTACTO— no cambie ni una
  // línea: el `label` sigue siendo la verdad en español y el diccionario cuelga
  // de la misma clave estable que ya usaban `AuthGate` y `nav.test.ts`.
  //
  // El respaldo a `n.label` no debería dispararse —`diccionario.test.ts` exige
  // que las 26 entradas y los 5 grupos existan en los dos idiomas— pero está
  // porque añadir una entrada al menú y olvidar su texto no puede dejar un
  // hueco en blanco en la barra de todo el mundo.
  const { t, idioma } = useIdioma()
  const rotulo = (clave: string, respaldo: string) =>
    clave in DIC[idioma] ? t(clave as ClaveTexto) : respaldo
  const rol = sesion?.usuario.rol ?? 'DUENO'

  // Cliente externo: no ve módulos internos, sólo su portal.
  // Y sin lo que la instancia no encendió (Vallas, 26/11: `VALLAS=1`), y solo
  // lo que existe en esta edicion: en una instancia de solo Space Eyes el menu
  // es el de Space Eyes mas Administracion (`lib/edicion.ts`).
  const funciones = useFunciones()
  const edicion = useEdicion()
  const items = conFunciones(navDeEdicion(edicion, NAV).filter((n) => n.roles.includes(rol)), funciones)

  // El menú va por fases del proceso (ver `nav.ts`). Se arma aquí y no en el
  // arreglo para que un grupo SIN ítems visibles no deje su título colgando:
  // un rol de Operaciones ve dos entradas, no seis encabezados vacíos.
  const secciones = GRUPOS
    .map((g) => ({ ...g, items: items.filter((n) => n.grupo === g.key) }))
    .filter((g) => g.items.length > 0)

  // Normaliza el basePath para marcar el activo.
  const norm = (p: string) => p.replace(/\/spaces-dooh/, '').replace(/\/$/, '') || '/'
  const here = norm(pathname ?? '/')
  // UN solo ítem encendido: el de href más largo (ver `hrefActivo`).
  // ADR 0051 · con las rutas de `tambien`: en /propuestas se enciende «CRM».
  // La única excepción sería un espejo (`NavItem.espejoDe`): la MISMA ruta en
  // dos grupos se encendería en los dos, a propósito. Hoy no hay ninguno (el de
  // Vallas se retiró el 20/11).
  const activo = hrefActivo(here, items.flatMap((n) => rutasDe(n).map(norm)))
  const esActivo = (n: { href: string; tambien?: string[] }) => rutasDe(n).map(norm).includes(activo ?? '')

  // MENU-CASCADA (12/11): qué secciones van plegadas a su título, por navegador.
  const {
    plegada: estaPlegada,
    alternar: alternarSeccion,
    alternarTodas,
    hayDesplegadas,
    listo: menuListo,
  } = useMenuPlegado(GRUPOS.map((g) => g.key))
  // Las secciones con título que ve este rol: las que el botón del pie pliega.
  const plegables = secciones.filter((g, i) => !!g.titulo && i > 0).map((g) => g.key)

  // Un enlace del menú. Una sola vez para los tres sitios donde se pinta: la
  // lista plana, el cuerpo de una sección, y la entrada actual de una sección
  // plegada. `oculto` lo saca del tabulador; `sufijo` evita la clave repetida.
  const itemNav = (n: (typeof items)[number], o: { oculto?: boolean; sufijo?: string } = {}) => {
    const active = esActivo(n)
    const Icon = n.icon
    // Insignia (19/11, «En proceso» de Vallas): la pastilla del Dashboard en
    // tono aviso y más chica, al final del renglón. Colapsado no cabe: va
    // dentro del globo y del texto accesible.
    const insignia = n.insignia ? rotulo(`nav.insignia.${n.insignia}`, '') : ''
    // Un espejo (Vallas en Comercial, 19/11) se traduce con la clave de su original.
    const nombre = rotulo(`nav.${claveDeTexto(n)}`, n.label)
    return (
      <li key={o.sufijo ? `${n.key}-${o.sufijo}` : n.key}>
        <Globo activo={colapsado} texto={insignia ? `${nombre} · ${insignia}` : nombre}>
          <Link
            href={n.href}
            onClick={onNavegar}
            tabIndex={o.oculto ? -1 : undefined}
            aria-current={active ? 'page' : undefined}
            // Colapsado: el label sigue en el DOM como sr-only para no
            // dejar el enlace sin nombre accesible. El globo visible lo
            // pone <Globo>; sin `title` para no encimar el nativo.
            className={cn(
              'relative flex items-center rounded text-[13px] leading-none transition-colors duration-150',
              colapsado ? 'h-9 justify-center' : 'min-h-[44px] gap-2.5 px-2.5 py-1.5 lg:min-h-0',
              active
                ? 'bg-accent-soft font-medium text-ink before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-0.5 before:rounded-full before:bg-accent'
                : 'text-muted hover:bg-surface-2 hover:text-ink',
            )}
          >
            <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-accent' : '')} strokeWidth={1.75} />
            <span className={cn(colapsado && 'sr-only')}>{nombre}</span>
            {insignia && (
              <span
                className={cn(
                  colapsado
                    ? 'sr-only'
                    : cn('ml-auto shrink-0 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[10px] font-medium leading-none', TONO.aviso),
                )}
              >
                {insignia}
              </span>
            )}
          </Link>
        </Globo>
      </li>
    )
  }

  return (
    <TooltipPrimitive.Provider delayDuration={150} skipDelayDuration={300}>
      <div
        className={cn(
          'flex h-14 items-center border-b border-border',
          colapsado ? 'justify-center px-0' : 'gap-2.5 px-3',
        )}
      >
        {/* Colapsado: el toggle ocupa la cabecera él solo. La barra mide 64px y
            no caben logo y botón en la misma fila sin apretarlos; se prioriza el
            botón, que es la única forma de volver a expandir. */}
        {/* 40px y no 28: el logo de la organización es lo primero que se busca
            para saber «dónde estoy», y a 28 quedaba por debajo del texto de al
            lado. La cabecera mide 56, así que 40 deja 8 de aire arriba y abajo;
            más que eso obliga a crecer la barra o a sacar el nombre. El hueco
            reservado es cuadrado (`h-10 w-10`) aunque el logo no lo sea:
            `object-contain` lo encaja dentro sin deformarlo, y así un logo
            apaisado no desplaza el nombre a un sitio distinto en cada tenant. */}
        {!colapsado && (
          config?.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={config.logoUrl} alt={t('sidebar.logo-alt')} className="h-10 w-10 shrink-0 rounded object-contain" />
          ) : (
            <SpaceOsMark className="h-10 w-10 shrink-0" />
          )
        )}
        {!colapsado && (
          <div className="min-w-0 flex-1 leading-tight">
            <div className="demo-wordmark truncate text-[15px] text-ink">
              {/* `||` y no `??`: el seed trae cadena vacía hasta que hidrata, y
                  una cadena vacía no es nullish — dejaba el rótulo en blanco. */}
              {config?.nombreTenant || 'Space OS'}
            </div>
            <div className="text-[10px] text-muted">AS SPACE OS</div>
          </div>
        )}
        {onAlternarColapso && (
          <Globo activo texto={colapsado ? t('sidebar.expandir') : t('sidebar.colapsar')}>
            <button
              type="button"
              onClick={onAlternarColapso}
              aria-label={colapsado ? t('sidebar.expandir') : t('sidebar.colapsar')}
              aria-expanded={!colapsado}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </Globo>
        )}
      </div>

      {/* `min-h-0` es lo que permite que este nav se encoja por debajo de su
          contenido dentro del flex column; sin él el pie se empujaría fuera de
          la pantalla. El overflow queda como red de seguridad para viewports
          muy bajos (<580px), pero con el interlineado de abajo los 18 módulos
          caben sin scroll en una pantalla de portátil normal. */}
      <nav className={cn('min-h-0 flex-1 overflow-y-auto', colapsado ? 'px-1.5 py-1.5' : 'px-2 py-1.5')}>
        {items.length === 0 ? (
          colapsado ? (
            <Globo activo texto={t('sidebar.abrir-portal')}>
              <Link
                href={`/portal/${TOKEN_TELCO}`}
                onClick={onNavegar}
                className="flex h-10 items-center justify-center rounded text-info hover:bg-surface-2"
              >
                <ExternalLink className="h-4 w-4" />
                <span className="sr-only">{t('sidebar.abrir-portal')}</span>
              </Link>
            </Globo>
          ) : (
            <div className="px-2 py-4">
              <p className="text-[13px] text-muted">
                {t('sidebar.solo-portal')}
              </p>
              <Link
                href={`/portal/${TOKEN_TELCO}`}
                onClick={onNavegar}
                className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-info hover:underline"
              >
                {t('sidebar.abrir-portal')} <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          )
        ) : (
          <ul className="space-y-px">
            {secciones.flatMap((seccion, iSeccion) => {
              const conTitulo = !!seccion.titulo && iSeccion > 0
              // Sin título (Dashboard) o con el menú en modo icono: lista plana
              // como siempre. Colapsado NO cabe texto, así que la sección se
              // marca con una línea y se ven todos los iconos.
              if (!conTitulo || colapsado) {
                return [
                  conTitulo ? <li key={`sep-${seccion.key}`} aria-hidden className="mx-2 my-1.5 border-t border-border" /> : null,
                  ...seccion.items.map((n) => itemNav(n)),
                ]
              }
              const plegada = estaPlegada(seccion.key)
              const actual = seccion.items.find((n) => esActivo(n))
              const nombre = rotulo(`nav.grupo.${seccion.key}`, seccion.titulo ?? '')
              return [
                // MENU-CASCADA (12/11): el título es el botón que pliega la
                // sección a su nombre. Sigue siendo un <h2> para quien navega
                // por encabezados. Plegada, dice cuántas opciones guarda.
                <li key={`tit-${seccion.key}`}>
                  <h2>
                    <button
                      type="button"
                      onClick={() => alternarSeccion(seccion.key)}
                      aria-label={nombre}
                      aria-expanded={!plegada}
                      aria-controls={`menu-seccion-${seccion.key}`}
                      className={cn(
                        // `bg-transparent`: sin él el navegador le pone a un
                        // <button> su gris de siempre (visto el 12/11).
                        'group mt-1.5 flex min-h-[40px] w-full items-center gap-2 rounded bg-transparent px-2.5 py-1.5 text-left text-[12px] lg:min-h-0 lg:text-[10px] font-semibold uppercase tracking-wider transition-colors duration-150 hover:bg-surface-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent',
                        plegada && actual ? 'text-accent' : 'text-muted',
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate">{nombre}</span>
                      {plegada && (
                        <span className="demo-num rounded-full bg-surface-2 px-1.5 text-[10px] font-medium normal-case tracking-normal text-muted group-hover:bg-surface">
                          {seccion.items.length}
                        </span>
                      )}
                      <ChevronDown
                        className={cn(
                          'h-3.5 w-3.5 shrink-0 motion-reduce:transition-none',
                          menuListo && 'transition-transform duration-200',
                          plegada && '-rotate-90',
                        )}
                        strokeWidth={2}
                        aria-hidden
                      />
                    </button>
                  </h2>
                </li>,
                // El cuerpo se abre y se cierra ANIMANDO la altura con el truco
                // de `grid-template-rows: 0fr → 1fr`, que no necesita medir
                // nada. Plegado, sus enlaces salen del orden del tabulador
                // (`aria-hidden` + `tabIndex=-1`): invisibles pero
                // alcanzables con el teclado sería peor que no tenerlos.
                // La rejilla va EN el <li> y no en un <div> dentro: como
                // `list-item`, el <li> conservaba su propia caja de línea y
                // una sección plegada dejaba 15 px de hueco debajo (medido en
                // el navegador el 12/11).
                <li
                  key={`cuerpo-${seccion.key}`}
                  id={`menu-seccion-${seccion.key}`}
                  aria-hidden={plegada || undefined}
                  className={cn(
                    'grid motion-reduce:transition-none',
                    menuListo && 'transition-[grid-template-rows,opacity] duration-200 ease-out',
                    plegada ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100',
                  )}
                >
                  <ul className="min-h-0 space-y-px overflow-hidden">
                    {seccion.items.map((n) => itemNav(n, { oculto: plegada }))}
                  </ul>
                </li>,
                // Plegada pero con la pantalla actual dentro: esa entrada se
                // queda a la vista bajo el título, para no perder dónde estás.
                plegada && actual ? itemNav(actual, { sufijo: 'actual' }) : null,
              ]
            })}
          </ul>
        )}
      </nav>

      {/* Pie anclado al fondo: `shrink-0` evita que el flex lo comprima cuando la
          lista de módulos es larga. El toggle de colapso vive ahora en la
          cabecera, arriba. */}
      <div className="mt-auto flex shrink-0 items-center justify-between gap-2 border-t border-border">
        {!colapsado && (
          <p className="px-2.5 py-1.5 text-[10px] leading-none text-muted">
            {t('sidebar.derechos')}
          </p>
        )}
        {/* MENU-CASCADA · plegar o desplegar todo de un toque. Si queda alguna
            sección abierta, las pliega todas; si no, las abre. */}
        {!colapsado && plegables.length > 0 && (
          <Globo activo texto={hayDesplegadas(plegables) ? t('sidebar.plegar-todo') : t('sidebar.desplegar-todo')}>
            <button
              type="button"
              onClick={() => alternarTodas(plegables)}
              aria-label={hayDesplegadas(plegables) ? t('sidebar.plegar-todo') : t('sidebar.desplegar-todo')}
              className="mr-1 flex shrink-0 items-center justify-center rounded bg-transparent text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent h-[44px] w-[44px] lg:h-7 lg:w-7"
            >
              {hayDesplegadas(plegables) ? (
                <ChevronsDownUp className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <ChevronsUpDown className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </button>
          </Globo>
        )}
      </div>
    </TooltipPrimitive.Provider>
  )
}

export function Sidebar() {
  const { abierto, cerrar, colapsado, montado, alternarColapso } = useMenuMovil()
  const { t } = useIdioma()

  return (
    <>
      {/* Desktop: aside fijo, colapsable a modo icono desde el botón del pie.
          `montado` evita animar el ancho al aplicar la preferencia guardada en
          el primer render. */}
      <aside
        className={cn(
          'hidden shrink-0 flex-col border-r border-border bg-surface lg:flex',
          montado && 'transition-[width] duration-200',
          colapsado ? 'w-16' : 'w-60',
        )}
      >
        <SidebarContent colapsado={colapsado} onAlternarColapso={alternarColapso} />
      </aside>

      {/* Móvil: drawer retráctil con backdrop */}
      <div className={cn('lg:hidden', abierto ? '' : 'pointer-events-none')} aria-hidden={!abierto}>
        {/* Backdrop */}
        <div
          onClick={cerrar}
          className={cn(
            'fixed inset-0 z-40 bg-black/40 transition-opacity duration-200',
            abierto ? 'opacity-100' : 'opacity-0',
          )}
        />
        {/* Panel */}
        <aside
          className={cn(
            'fixed left-0 top-0 z-50 flex h-full w-64 max-w-[80%] flex-col border-r border-border bg-surface transition-transform duration-200',
            abierto ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <button
            type="button"
            onClick={cerrar}
            aria-label={t('shell.topbar.cerrar-menu')}
            className="absolute right-1 top-1 z-10 flex h-[44px] w-[44px] items-center justify-center rounded border-0 bg-transparent text-muted hover:bg-surface-2"
          >
            <X className="h-4 w-4" />
          </button>
          <SidebarContent onNavegar={cerrar} />
        </aside>
      </div>
    </>
  )
}
