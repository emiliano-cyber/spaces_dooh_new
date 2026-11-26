'use client'

import { createContext, useContext } from 'react'

// ============================================================================
//  Funciones de la instancia que se encienden con el `.env` (26/11).
// ----------------------------------------------------------------------------
//  El valor lo decide el SERVIDOR al pintar el layout del shell
//  (`vallasActivas()`, `lib/entorno.ts`) y baja por aquí al menú y a los
//  botones. Sin proveedor todo queda APAGADO: un componente que se pinte fuera
//  del shell no puede encender por descuido lo que la instancia no encendió.
// ============================================================================

export interface Funciones {
  vallas: boolean
}

export const FUNCIONES_APAGADAS: Funciones = { vallas: false }

const Ctx = createContext<Funciones>(FUNCIONES_APAGADAS)

export function FuncionesProvider({ funciones, children }: { funciones: Funciones; children?: React.ReactNode }) {
  return <Ctx.Provider value={funciones}>{children}</Ctx.Provider>
}

export function useFunciones(): Funciones {
  return useContext(Ctx)
}

// Las entradas del menú que dependen de una función apagada no se pintan.
export function conFunciones<T extends { key: string }>(items: T[], f: Funciones): T[] {
  return items.filter((n) => n.key !== 'vallas' || f.vallas)
}
