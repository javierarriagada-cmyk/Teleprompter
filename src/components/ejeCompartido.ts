// EL EJE COMPARTIDO -como-las-mejores, bloque E, 21-12-2026-. La transición de Ajustes al entrar a una opción y al
// volver, como la aprobó Javier en el video de las transiciones: la pantalla que se va se corre 30 px hacia el lado
// contrario y se desvanece en el primer tercio; la que llega entra desde 30 px del otro lado y aparece. ~300 ms,
// CURVA_NORMAL. Al volver, al revés. Con movimiento reducido -o sin Web Animations, como en las pruebas-, nada.
import { movimientoApagado } from './movimiento'

export const MS_EJE_COMPARTIDO = 300
const CURVA = 'cubic-bezier(0.2, 0, 0, 1)'
const DX = 30

export function ejeCompartido(sale: HTMLElement | null, entra: HTMLElement | null, volver: boolean): void {
  if (movimientoApagado()) return
  const s = volver ? DX : -DX
  if (sale && typeof sale.animate === 'function') {
    sale.animate(
      [
        { transform: 'translateX(0)', opacity: 1 },
        { transform: `translateX(${s}px)`, opacity: 0, offset: 0.35 },
        { transform: `translateX(${s}px)`, opacity: 0 }
      ],
      { duration: MS_EJE_COMPARTIDO, easing: CURVA }
    )
  }
  if (entra && typeof entra.animate === 'function') {
    entra.animate(
      [
        { transform: `translateX(${-s}px)`, opacity: 0 },
        { transform: `translateX(${-s * 0.7}px)`, opacity: 0, offset: 0.3 },
        { transform: 'translateX(0)', opacity: 1 }
      ],
      { duration: MS_EJE_COMPARTIDO, easing: CURVA }
    )
  }
}
