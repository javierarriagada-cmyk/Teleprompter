// DÓNDE VA EL CÍRCULO DE LA CUENTA -cuenta-321, 22-12-2026-. Función pura: App mide y esta decide.
//
// El círculo nace del botón Empezar y queda con su mismo centro. De pie sube 62 px, para que el número quede sobre
// el lugar donde estaba el botón y no sobre el borde de abajo. Si los controles están a la vista -al volver de la
// pausa con la palma, o al tocar la pantalla durante la cuenta-, va 16 px por encima de ellos, contando la pastilla
// del tiempo: nunca tapa Parar. Siempre a 16 px o más del borde y de las zonas seguras.
// -revisión del PR 207, 22-12-2026- De lado, en teléfono y en tablet, los controles van en columna: la pausa encima de
// Parar, justo donde iba el círculo, y el botón de pausa tapaba el número. Con los controles en columna el círculo va a
// la izquierda de ella, a 16 px, centrado con Parar. En fila, sigue como antes. Aprobado por Javier -lámina 45-.

export const RADIO_CUENTA = 64 // el círculo mide 128
export const AIRE_CUENTA = 16
export const SUBE_DE_PIE = 62

export interface Caja { left: number; top: number; width: number; height: number }

export interface EntradaLugarCuenta {
  ancho: number
  alto: number
  dePie: boolean
  bordes: { arriba: number; abajo: number }
  // El botón Empezar al tocarlo. null al volver de la pausa: ahí no hay botón.
  boton: Caja | null
  // Lo más alto de los controles a la vista -la pastilla del tiempo o Parar-, y el centro de Parar. null sin controles.
  // columna: los controles van uno encima de otro; su borde izquierdo y la altura del centro de Parar.
  // Antes: controles: { arriba: number; centroX: number } | null
  controles: { arriba: number; centroX: number; columna?: { izquierda: number; centroY: number } } | null
}

export interface LugarCuenta {
  cx: number
  cy: number
  // De dónde nace: el centro del botón respecto del centro del círculo, y su escala inicial. Sin botón, en su lugar.
  desdeX: number
  desdeY: number
  desdeEscala: number
}

export function lugarCuenta(e: EntradaLugarCuenta): LugarCuenta {
  const R = RADIO_CUENTA
  const bx = e.boton ? e.boton.left + e.boton.width / 2 : null
  const by = e.boton ? e.boton.top + e.boton.height / 2 : null
  let cx = bx ?? e.controles?.centroX ?? e.ancho / 2
  let cy = by !== null ? by - (e.dePie ? SUBE_DE_PIE : 0) : e.alto - e.bordes.abajo - AIRE_CUENTA - R
  if (e.controles) {
    cy = e.controles.arriba - AIRE_CUENTA - R
    if (bx === null) cx = e.controles.centroX
  }
  if (e.controles?.columna) {
    cx = e.controles.columna.izquierda - AIRE_CUENTA - R
    cy = e.controles.columna.centroY
  }
  const minX = R + AIRE_CUENTA
  const maxX = e.ancho - R - AIRE_CUENTA
  const minY = e.bordes.arriba + R + AIRE_CUENTA
  const maxY = e.alto - e.bordes.abajo - R - AIRE_CUENTA
  cx = Math.min(maxX, Math.max(minX, cx))
  cy = Math.min(maxY, Math.max(minY, cy))
  const desdeEscala = e.boton ? Math.max(0.2, Math.min(1, e.boton.width / (2 * R))) : 72 / (2 * R)
  return {
    cx,
    cy,
    desdeX: bx !== null ? bx - cx : 0,
    desdeY: by !== null ? by - cy : 0,
    desdeEscala
  }
}

// La máscara del texto, de pie en el teléfono: transparente hasta 8 px sobre el círculo y completo 80 px más arriba.
// Se mide desde el borde de abajo del contenedor del texto, que es desde donde corre el degradado.
export function mascaraCuenta(lugar: { cy: number }, contenedorAbajo: number): { transparenteHasta: number; completoDesde: number } {
  const transparenteHasta = Math.max(0, contenedorAbajo - (lugar.cy - RADIO_CUENTA - 8))
  return { transparenteHasta, completoDesde: transparenteHasta + 80 }
}
