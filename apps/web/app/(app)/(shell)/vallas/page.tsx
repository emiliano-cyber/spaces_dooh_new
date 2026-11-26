import { notFound } from 'next/navigation'
import { VallasPantalla } from '@/components/vallas/Vallas'
import { vallasActivas } from '@/lib/entorno'

// ============================================================================
//  /vallas — VALLAS (esqueleto, 19/11). Inventario: cada cuadro con su número
//  y su medida, los grupos que forman una imagen, las marcas que compiten y la
//  verificación de reglas. Ver `vault/02-Backend/vallas.md`.
//
//  OCULTA sin `VALLAS=1` (dueño, 26/11): da 404 aunque se escriba la dirección.
//  `force-dynamic` porque la bandera se lee al arrancar: prerenderizada, la
//  decidiría el build y no el `.env` de la instancia.
// ============================================================================

export const dynamic = 'force-dynamic'

export default function VallasPage() {
  if (!vallasActivas()) notFound()
  return <VallasPantalla />
}
