// EL MOVIMIENTO DEL CUADRO PEQUEÑO -cuadro pequeño, punto 3, 22-12-2026-. El cuadro de las opciones -MenuAdjuntoAjustes-
// nace del valor escrito en la fila -el «24»- y crece hasta su tamaño; al elegir, la pastilla se desliza a la nueva y, un
// momento después, el cuadro vuelve a la fila. Videos 37 y 39 de la carpeta para-duet-cuadro-pequeno-21-dic.
//
// Cómo, sin trabas en el A10: se anima clip-path sobre el cuadro ya puesto en su tamaño final, nunca el ancho ni el alto.
// clip-path corta la sombra: se quita al entrar y se le devuelve la sombra en 100 ms. El cuadro, además, se corre con
// transform para que el recorte nazca justo sobre el valor. Lo que se va al cerrar es UNA COPIA DE DIBUJO: el estado se
// cierra en el toque, como siempre, y así un segundo toque nunca espera ni se pierde.
//
// Con movimiento reducido, o sin Web Animations -las pruebas-, no hay ninguna animación ni copia.
import { movimientoApagado } from '../lib/movimientoApagado'

export const MS_CUADRO_ABRE = 300
export const MS_CUADRO_CIERRA = 220
export const MS_CUADRO_ESPERA_ELEGIR = 350
export const MS_PASTILLA = 200
export const CURVA_CUADRO = 'cubic-bezier(0.2, 0, 0, 1)'
const RADIO_CUADRO = 26
const RADIO_ORIGEN = 14

type Caja = { left: number; top: number; width: number; height: number }

function sePuedeAnimar(el: Element | null): el is HTMLElement {
  return !!el && !movimientoApagado() && typeof (el as HTMLElement).animate === 'function'
}

// De dónde nace el cuadro: el valor escrito en la fila o en la ficha. Sin valor, la esquina derecha de la fila.
export function cajaDeOrigen(ancla: HTMLElement): Caja {
  const valor = ancla.querySelector('.fila-ajuste-valor, .ficha-ajuste-valor') as HTMLElement | null
  const r = (valor || ancla).getBoundingClientRect()
  if (valor && r.width > 0) return { left: r.left - 8, top: r.top - 4, width: r.width + 16, height: r.height + 8 }
  const alto = Math.min(32, r.height)
  return { left: r.right - 36, top: r.top + (r.height - alto) / 2, width: 32, height: alto }
}

// El recorte y el corrimiento que dejan al cuadro -m- reducido a la caja de origen -o-. El recorte se acota al cuadro y
// el corrimiento lleva ese recorte encima del origen.
function reducido(m: Caja, o: Caja): { clip: string; transform: string } {
  const ancho = Math.min(o.width, m.width)
  const alto = Math.min(o.height, m.height)
  const izq = Math.max(0, Math.min(m.width - ancho, o.left - m.left))
  const arriba = Math.max(0, Math.min(m.height - alto, o.top - m.top))
  const dx = o.left - (m.left + izq)
  const dy = o.top - (m.top + arriba)
  const der = m.width - izq - ancho
  const abajo = m.height - arriba - alto
  return {
    clip: `inset(${arriba}px ${der}px ${abajo}px ${izq}px round ${RADIO_ORIGEN}px)`,
    transform: `translate(${dx}px, ${dy}px)`
  }
}
const ENTERO = `inset(0px 0px 0px 0px round ${RADIO_CUADRO}px)`

function caja(el: HTMLElement): Caja {
  const r = el.getBoundingClientRect()
  return { left: r.left, top: r.top, width: r.width, height: r.height }
}

// ABRIR: 300 ms; el contenido aparece entre los 50 y los 190 ms, sin estirarse; la sombra entra al terminar.
export function animarApertura(menu: HTMLElement, ancla: HTMLElement | null, contenido: HTMLElement | null): void {
  if (!sePuedeAnimar(menu) || !ancla) return
  const m = caja(menu)
  if (m.width === 0) return
  const desde = reducido(m, cajaDeOrigen(ancla))
  const sombra = getComputedStyle(menu).boxShadow
  menu.style.boxShadow = 'none'
  const a = menu.animate(
    [{ clipPath: desde.clip, transform: desde.transform }, { clipPath: ENTERO, transform: 'none' }],
    { duration: MS_CUADRO_ABRE, easing: CURVA_CUADRO }
  )
  if (contenido && typeof contenido.animate === 'function') {
    contenido.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, delay: 50, easing: 'linear', fill: 'backwards' })
  }
  a.onfinish = () => {
    menu.style.boxShadow = ''
    if (sombra && sombra !== 'none') menu.animate([{ boxShadow: 'none' }, { boxShadow: sombra }], { duration: 100, easing: 'linear' })
  }
}

// La copia que se va. Una sola a la vez: si se abre otro cuadro mientras una se va, se quita al instante.
let copiaViva: HTMLElement | null = null
export function quitarCopiaDelCuadro(): void {
  if (copiaViva) copiaViva.remove()
  copiaViva = null
}

// CERRAR. elegida: la fila de opción tocada -se cierra 350 ms después de elegir, con la pastilla deslizándose a ella en
// 200-; sin elegida -afuera, atrás, Escape-, vuelve de inmediato. sinDeslizar: cuando la copia podría verse con otros
// colores -elegir el tema-, cierra sin deslizar la pastilla.
export function animarCierre(
  menu: HTMLElement,
  ancla: HTMLElement | null,
  opciones: { elegida?: HTMLElement | null; sinDeslizar?: boolean } = {}
): void {
  if (!sePuedeAnimar(menu) || !ancla || !menu.isConnected) return
  const m = caja(menu)
  if (m.width === 0) return
  quitarCopiaDelCuadro()
  const filas = Array.from(menu.querySelectorAll('.fila-menu-adjunto')) as HTMLElement[]
  const indiceElegida = opciones.elegida ? filas.indexOf(opciones.elegida) : -1
  const destinoPastilla = opciones.elegida ? opciones.elegida.getBoundingClientRect() : null
  const copia = menu.cloneNode(true) as HTMLElement
  // Solo dibujo: sin testid, ids ni roles que la confundan con el de verdad, y sin recibir toques.
  copia.removeAttribute('data-testid')
  copia.removeAttribute('role')
  copia.removeAttribute('id')
  copia.querySelectorAll('[data-testid], [id], [role], [tabindex]').forEach((el) => {
    el.removeAttribute('data-testid')
    el.removeAttribute('id')
    el.removeAttribute('role')
    el.removeAttribute('tabindex')
  })
  copia.setAttribute('aria-hidden', 'true')
  copia.style.pointerEvents = 'none'
  copia.style.left = `${m.left}px`
  copia.style.top = `${m.top}px`
  copia.style.animation = 'none'
  document.body.appendChild(copia)
  copiaViva = copia
  const hacia = reducido(m, cajaDeOrigen(ancla))
  let espera = 0
  if (indiceElegida >= 0 && destinoPastilla) {
    espera = MS_CUADRO_ESPERA_ELEGIR
    const filasCopia = Array.from(copia.querySelectorAll('.fila-menu-adjunto')) as HTMLElement[]
    const nueva = filasCopia[indiceElegida]
    const pastilla = copia.querySelector('.pastilla-menu') as HTMLElement | null
    if (nueva && pastilla && !opciones.sinDeslizar) {
      // La elegida pasa a la nueva: su letra y su ✓ también.
      const vieja = filasCopia.find((f) => f.classList.contains('elegida'))
      if (vieja && vieja !== nueva) {
        const check = vieja.querySelector('.check-menu-adjunto svg')
        const lugar = nueva.querySelector('.check-menu-adjunto')
        if (check && lugar) lugar.appendChild(check)
        vieja.classList.remove('elegida')
      }
      nueva.classList.add('elegida')
      const top = destinoPastilla.top - m.top - copia.clientTop
      pastilla.style.transition = `transform ${MS_PASTILLA}ms ${CURVA_CUADRO}`
      pastilla.style.display = ''
      // Sin elegida antes, la pastilla aparece en la nueva sin viajar.
      if (!vieja) pastilla.style.transition = 'none'
      requestAnimationFrame(() => {
        pastilla.style.transform = `translate(${destinoPastilla.left - m.left - copia.clientLeft}px, ${top}px)`
      })
    }
  }
  const a = copia.animate(
    [{ clipPath: ENTERO, transform: 'none', opacity: 1 }, { clipPath: hacia.clip, transform: hacia.transform, opacity: 0.6 }],
    { duration: MS_CUADRO_CIERRA, delay: espera, easing: CURVA_CUADRO, fill: 'forwards' }
  )
  a.onfinish = () => {
    copia.remove()
    if (copiaViva === copia) copiaViva = null
  }
}
