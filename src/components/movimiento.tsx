import React from 'react'
import { movimientoApagado } from '../lib/movimientoApagado'

export { movimientoApagado } from '../lib/movimientoApagado'

export const CURVA_ENTRA = 'cubic-bezier(0.05, 0.7, 0.1, 1)'
export const CURVA_SALE = 'cubic-bezier(0.3, 0, 0.8, 0.15)'
export const CURVA_NORMAL = 'cubic-bezier(0.2, 0, 0, 1)'
export const CURVA_RESORTE = 'cubic-bezier(.34, 1.3, .64, 1)'

export const MS_DEDO = 100 // respuesta al toque: un color, un hundido
export const MS_CHICO = 200 // algo chico aparece en su lugar
export const MS_PANEL = 300 // un panel que se levanta
export const MS_PANTALLA = 400 // una pantalla entera

// -momento heroe, 18-12-2026- RESORTES DE MATERIAL 3 EXPRESSIVE, SOLO PARA EL MOMENTO HEROE: el boton de empezar,
// la cuenta atras y la salida del dock. Son la conversion web oficial de los resortes de M3 -tabla «Easing and
// duration tokens» de m3.material.io/styles/motion/overview/specs, vista Expressive-: el resorte rapido espacial
// es amortiguacion 0,6 y rigidez 800; los de efectos son amortiguacion 1, sin rebote. El resto de la app sigue con
// CURVA_RESORTE: no se reemplaza -encargo del 18-12-. Espejo en styles.css (--resorte-*).
export const RESORTE_RAPIDO_ESPACIAL = 'cubic-bezier(0.42, 1.67, 0.21, 0.90)'
export const MS_RESORTE_RAPIDO_ESPACIAL = 350
// El plan B, mas lento: amortiguacion 0,8 y rigidez 380.
export const RESORTE_ESPACIAL = 'cubic-bezier(0.38, 1.21, 0.22, 1.00)'
export const MS_RESORTE_ESPACIAL = 500
export const RESORTE_RAPIDO_EFECTOS = 'cubic-bezier(0.31, 0.94, 0.34, 1.00)'
export const MS_RESORTE_RAPIDO_EFECTOS = 150
export const RESORTE_EFECTOS = 'cubic-bezier(0.34, 0.80, 0.34, 1.00)'
export const MS_RESORTE_EFECTOS = 200

interface PantallaProps {
  direccion: 'adentro' | 'atras' | 'inicial'
  children: React.ReactNode
}

export function Pantalla({ direccion, children }: PantallaProps) {
  const [animando, setAnimando] = React.useState(() => !movimientoApagado())

  React.useEffect(() => {
    setAnimando(!movimientoApagado())
  }, [direccion])

  if (movimientoApagado() || !animando) {
    return <>{children}</>
  }

  const hijo = React.Children.only(children) as React.ReactElement<any>
  const nombreAnimacion =
    direccion === 'inicial'
      ? 'pantallaEntraInicial'
      : direccion === 'adentro'
      ? 'pantallaEntraAdentro'
      : 'pantallaEntraAtras'

  return React.cloneElement(hijo, {
    'data-pantalla-direccion': direccion,
    onAnimationEnd: (e: React.AnimationEvent) => {
      setAnimando(false)
      if (hijo.props && typeof hijo.props.onAnimationEnd === 'function') {
        hijo.props.onAnimationEnd(e)
      }
    },
    style: {
      ...(hijo.props.style || {}),
      animation: `${nombreAnimacion} ${MS_PANTALLA}ms ${CURVA_ENTRA} forwards`
    }
  })
}
