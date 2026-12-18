// Antes: import { useEffect, useRef } from 'react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { hapticaToqueFuerte } from '../haptica'
// Antes: import { movimientoApagado, MS_CHICO, CURVA_RESORTE } from './movimiento'
import { movimientoApagado, MS_RESORTE_RAPIDO_EFECTOS } from './movimiento'

// -momento heroe, 18-12-2026- colorLetra: el numero va en el color de la letra de la pareja, sin transparencia.
// Antes era blanco al 75 % fijo, y con la pareja blanca -fondo #FFFFFF, datos/modelo.ts- el velo de la cuenta
// -del color del fondo, App.tsx- dejaba el numero blanco sobre blanco. Sin colorLetra, blanco como antes.
// Antes:
// interface CuentaRegresivaProps {
//   valor: number | null // 3, 2, 1; null = no mostrar nada
// }
interface CuentaRegresivaProps {
  valor: number | null // 3, 2, 1; null = no mostrar nada
  colorLetra?: string
}

// -momento heroe, 18-12-2026- LA CUENTA ATRAS, LEGIBLE EN CUALQUIER PAREJA. Los estilos viven en .cuenta-regresiva y
// .cuenta-numero -styles.css, T209-: Source Sans 3 de 800 con cifras tabulares, a 120. El numero entra con escala de
// 0,6 a 1 -resorte rapido espacial de M3, 350 ms- y opacidad -resorte rapido de efectos, 150 ms-; el que sale se
// apaga en 150 ms. Solo transform y opacity: en este momento arranca el reconocedor -App.tsx, handleStart-.
// El ultimo numero no se apaga sobre el texto: se va con el velo, como antes. Con movimientoApagado() no hay escala
// ni salida: el numero cambia y nada mas.
export default function CuentaRegresiva({ valor, colorLetra }: CuentaRegresivaProps) {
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
