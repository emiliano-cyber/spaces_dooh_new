'use client'

import { Almacenamiento } from '@/components/demo/space-eyes/Almacenamiento'

// Cuánto espacio queda para las fotos, el respaldo de cada mes y liberar
// espacio. Los permisos los exige la puerta (`inventario.ver` para mirar y
// descargar; liberar, solo el Dueño), no esta página.
export default function SpaceEyesAlmacenamientoPage() {
  return <Almacenamiento />
}
