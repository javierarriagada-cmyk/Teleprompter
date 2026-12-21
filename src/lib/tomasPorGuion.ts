// LAS TOMAS DE CADA GUION EN LA PORTADA -como-las-mejores, bloque D, 21-12-2026-. Cada fila de guion dice cuántas
// tomas tiene: «· ● 2 tomas», «· ● 1 toma» y nada con cero. Se cuenta con las grabaciones que la app ya tiene en
// memoria, por guionId: no se lee ningún archivo. Las tomas viejas sin guionId no se cuentan en ningún guion.
import { ResumenGrabacion } from '../datos/modelo'

export function contarTomasPorGuion(grabaciones: Array<Pick<ResumenGrabacion, 'guionId'>> | null | undefined): Map<string, number> {
  const cuenta = new Map<string, number>()
  for (const g of grabaciones || []) {
    if (!g.guionId) continue
    cuenta.set(g.guionId, (cuenta.get(g.guionId) || 0) + 1)
  }
  return cuenta
}
