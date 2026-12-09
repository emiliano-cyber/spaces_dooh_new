'use client'

import { createContext, useContext } from 'react'
import type { Edicion } from '@/lib/edicion'

// La edicion de esta instancia (ver `lib/edicion.ts`). La decide el layout del
// shell en el servidor -- lee la licencia y el entorno en cada visita -- y la
// baja aqui para que el menu y la compuerta la usen sin volver a leer nada.
// Por omision `completa`: una pieza montada fuera del shell no recorta nada.
const EdicionCtx = createContext<Edicion>('completa')

export function EdicionProvider({ edicion, children }: { edicion: Edicion; children: React.ReactNode }) {
  return <EdicionCtx.Provider value={edicion}>{children}</EdicionCtx.Provider>
}

export const useEdicion = () => useContext(EdicionCtx)
