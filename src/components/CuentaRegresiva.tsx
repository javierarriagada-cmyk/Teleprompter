// Antes: import { useEffect, useRef } from 'react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { hapticaToqueFuerte } from '../haptica'
// Antes: import { movimientoApagado, MS_CHICO, CURVA_RESORTE } from './movimiento'
import { movimientoApagado, MS_RESORTE_RAPIDO_EFECTOS } from './movimiento'
import { RADIO_CUENTA } from '../lib/lugarCuenta'
import type { LugarCuenta, Caja } from '../lib/lugarCuenta'

// -momento heroe, 18-12-2026- colorLetra: el numero va en el color de la letra de la pareja, sin transparencia.
// Antes era blanco al 75 % fijo, y con la pareja blanca -fondo #FFFFFF, datos/modelo.ts- el velo de la cuenta
// -del color del fondo, App.tsx- dejaba el numero blanco sobre blanco. Sin colorLetra, blanco como antes.
// Antes:
// interface CuentaRegresivaProps {
//   valor: number | null // 3, 2, 1; null = no mostrar nada
// }
// -cuenta-321, 22-12-2026- LA FORMA. 'pantalla' es la de siempre, el número grande al centro: la usa la ventana flotante,
// que queda igual que hoy. 'circulo' la pide App.tsx para Leer y Grabar: el número en un círculo de 128 que nace del
// botón Empezar, con un aro que se vacía en los 3 s. Antes, sin forma ni circulo:
// interface CuentaRegresivaProps {
//   valor: number | null // 3, 2, 1; null = no mostrar nada
//   colorLetra?: string
// }
export interface CirculoCuenta {
  lugar: LugarCuenta
  // Grabar pide el aro rojo; Leer, el claro. El fondo depende además de la cámara -App.tsx-: con ella detrás, 'camara',
  // que deja ver la imagen; en recuadro u oculta, 'lleno'. Los colores viven en styles.css.
  aro: 'grabar' | 'leer'
  fondo: 'camara' | 'lleno' | 'leer'
  // Al llegar a cero: 'apagar' se achica a 0,75 y se apaga; una caja es la pastilla del tiempo, en la que se convierte.
  // null mientras cuenta. Cancelar no pasa por aquí: el círculo se va al instante.
  saliendo?: null | 'apagar' | Caja
}
interface CuentaRegresivaProps {
  valor: number | null // 3, 2, 1; null = no mostrar nada
  colorLetra?: string
  forma?: 'pantalla' | 'circulo'
  circulo?: CirculoCuenta
}

// -momento heroe, 18-12-2026- LA CUENTA ATRAS, LEGIBLE EN CUALQUIER PAREJA. Los estilos viven en .cuenta-regresiva y
// .cuenta-numero -styles.css, T209-: Source Sans 3 de 800 con cifras tabulares, a 120. El numero entra con escala de
// 0,6 a 1 -resorte rapido espacial de M3, 350 ms- y opacidad -resorte rapido de efectos, 150 ms-; el que sale se
// apaga en 150 ms. Solo transform y opacity: en este momento arranca el reconocedor -App.tsx, handleStart-.
// El ultimo numero no se apaga sobre el texto: se va con el velo, como antes. Con movimientoApagado() no hay escala
// ni salida: el numero cambia y nada mas.
// Antes: export default function CuentaRegresiva({ valor, colorLetra }: CuentaRegresivaProps) {
export default function CuentaRegresiva({ valor, colorLetra, forma = 'pantalla', circulo }: CuentaRegresivaProps) {
  const prevValorRef = useRef<number | null>(valor)
  const [saliente, setSaliente] = useState<number | null>(null)
  const animar = !movimientoApagado()

  const anteriorRef = useRef<number | null>(valor)

  useEffect(() => {
    if ((prevValorRef.current === 1 && valor === null) || valor === 0) {
      hapticaToqueFuerte()
    }
    prevValorRef.current = valor
  }, [valor])

  // -momento heroe- El numero que se va queda 150 ms apagandose, solo entre un numero y el siguiente. Va en un
  // efecto de diseno -antes de pintar-: con useEffect habria un cuadro sin el numero que sale.
  useLayoutEffect(() => {
    const anterior = anteriorRef.current
    anteriorRef.current = valor
    if (!animar || anterior === null || valor === null || anterior === valor) {
      setSaliente(null)
      return
    }
    setSaliente(anterior)
    const id = window.setTimeout(() => setSaliente(null), MS_RESORTE_RAPIDO_EFECTOS)
    return () => window.clearTimeout(id)
  }, [valor, animar])

  if (forma === 'circulo' && circulo) {
    return <Circulo valor={valor} saliente={saliente} animar={animar} circulo={circulo} />
  }

  if (valor === null) {
    return null
  }

  // Antes, todo en linea:
  // <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex',
  //   alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', zIndex: 10 }} data-testid="cuenta-regresiva">
  //   <span key={valor} style={{ fontSize: 120, fontWeight: 'bold', color: 'rgba(255, 255, 255, 0.75)',
  //     userSelect: 'none', lineHeight: 1, animation: movimientoApagado() ? 'none'
  //       : `cuentaRegresivaEntra ${MS_CHICO}ms ${CURVA_RESORTE} forwards` }}>{valor}</span>
  // </div>
  const estiloColor = { '--cuenta-color': colorLetra ?? '#FFFFFF' } as CSSProperties
  return (
    <div className="cuenta-regresiva" style={estiloColor} data-testid="cuenta-regresiva">
      {saliente !== null && (
        <span key={`sale-${saliente}`} className="cuenta-numero saliendo" aria-hidden="true">
          {saliente}
        </span>
      )}
      <span
        key={valor}
        className={`cuenta-numero${animar ? ' animada' : ''}`}
        data-testid="cuenta-numero"
        data-animada={animar ? 'si' : 'no'}
      >
        {valor}
      </span>
    </div>
  )
}

// -cuenta-321, 22-12-2026- EL CÍRCULO. Solo se animan transform y opacity: en este momento arranca el reconocedor
// -App.tsx, handleStart-. El aro se vacía con dos mitades que giran, no con stroke-dashoffset: cada mitad es un
// medio aro recortado por su mitad del círculo; al girar 180° sale de ella. Primero se va la de la izquierda -0 a
// 1,5 s- y después la de la derecha -1,5 a 3 s-, así lo que queda arranca siempre arriba, como el dibujo.
// Con movimiento reducido no crece ni se achica: el aro baja un tercio por segundo, en saltos, siguiendo al número.
// No recibe toques: tocar la pantalla hace lo mismo que hoy.
function Circulo({ valor, saliente, animar, circulo }: { valor: number | null; saliente: number | null; animar: boolean; circulo: CirculoCuenta }) {
  const { lugar, saliendo } = circulo
  const R = RADIO_CUENTA
  if (valor === null && !saliendo) return null
  // Con movimiento reducido, lo que falta del aro según el número: 3 lleno, 2 sin un tercio, 1 sin dos tercios.
  const quitado = valor === null ? 360 : Math.max(0, Math.min(3, 3 - valor)) * 120
  const giroIzq = animar ? undefined : { transform: `rotate(${-Math.min(180, quitado)}deg)` }
  const giroDer = animar ? undefined : { transform: `rotate(${-Math.max(0, quitado - 180)}deg)` }
  let salida = 'scale(0.75)'
  if (saliendo && saliendo !== 'apagar') {
    const px = saliendo.left + saliendo.width / 2 - lugar.cx
    const py = saliendo.top + saliendo.height / 2 - lugar.cy
    salida = `translate(${px}px, ${py}px) scale(${saliendo.width / (2 * R)}, ${saliendo.height / (2 * R)})`
  }
  const estilo = {
    transform: `translate(${lugar.cx - R}px, ${lugar.cy - R}px)`,
    '--cuenta-color': '#FFFFFF',
    '--cuenta-desde': `translate(${lugar.desdeX}px, ${lugar.desdeY}px) scale(${lugar.desdeEscala})`,
    '--cuenta-salida': salida
  } as CSSProperties
  const clases = ['cuenta-circulo-cuerpo', animar ? 'naciendo' : '', saliendo ? 'saliendo' : ''].filter(Boolean).join(' ')
  return (
    <div
      className="cuenta-regresiva cuenta-circulo"
      style={estilo}
      data-testid="cuenta-regresiva"
      data-forma="circulo"
      data-aro={circulo.aro}
      data-fondo={circulo.fondo}
      // -revisión del PR 207- Hacia dónde se va al llegar a cero: la pastilla del tiempo o apagarse. Antes, sin esto.
      data-salida={!saliendo ? undefined : saliendo === 'apagar' ? 'apagar' : 'pastilla'}
      data-animada={animar ? 'si' : 'no'}
      aria-hidden={valor === null ? 'true' : undefined}
    >
      <div className={clases} data-testid="cuenta-circulo">
        <span className="cuenta-aro-pista" />
        <span className="cuenta-aro-mitad izquierda">
          <span className={`cuenta-aro-giro${animar ? ' animada' : ''}`} style={giroIzq}><span className="cuenta-aro-anillo" /></span>
        </span>
        <span className="cuenta-aro-mitad derecha">
          <span className={`cuenta-aro-giro${animar ? ' animada' : ''}`} style={giroDer}><span className="cuenta-aro-anillo" /></span>
        </span>
        {saliente !== null && (
          <span key={`sale-${saliente}`} className="cuenta-numero saliendo" aria-hidden="true">
            {saliente}
          </span>
        )}
        {valor !== null && (
          <span
            key={valor}
            className={`cuenta-numero${animar ? ' animada' : ''}`}
            data-testid="cuenta-numero"
            data-animada={animar ? 'si' : 'no'}
          >
            {valor}
          </span>
        )}
      </div>
    </div>
  )
}
