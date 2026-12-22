// -avisos de guardado, A, 22-12-2026- «GUARDANDO LA TOMA…», AL TOCAR PARAR. Encargo de la sesión de diseño
// -encargo-duet-avisos-de-guardado-22-dic.md, láminas 50-guardando-la-toma y 50-de-lado-. El de antes iba al centro,
// encima de la cara, con el cuadrado blanco de «Preparando la voz»: se veía anticuado y estorbaba. Ahora es la píldora
// oscura que comparte con «Video guardado» -AvisoVideoGuardado-, con un anillo: la pista gris y una bolita roja con
// su cola. Cuándo aparece y cuándo se va NO cambia: lo sigue decidiendo guardandoTomaVisible en App -handleStop-. Lo
// único nuevo es la salida: al terminar se apaga en 150 ms, y esa salida no demora nada, porque App ya abrió el visor
// cuando esto empieza a irse -aquí solo se queda montado lo que dura el fundido-.
// No cambian el texto, el role="status" ni el data-testid="guardando-toma": el armado para Play lo busca
// -scripts/revisarContenidoPlay.mjs-. No recibe toques. Colores y medidas en .aviso-guardando-toma -styles.css-.
import React from 'react'
import { movimientoApagado } from './movimiento'
import { t, useTextos } from '../textos'

// Lo que dura la salida -A4-. El mismo número que la transición de .aviso-guardando-toma.saliendo.
export const MS_SALE_GUARDANDO = 150

// Dónde va -A2-. De pie: 48 encima del círculo de Parar. En la tableta de pie: 28 más arriba que el aviso de siempre
// encima del dock. De lado: centrado en la columna del texto, a 24 del borde de abajo.
export type LugarGuardando = 'de-pie' | 'tableta-vertical' | 'de-lado'

interface Props {
  visible: boolean
  lugar: LugarGuardando
  // De lado: dónde empieza y termina la columna del texto, como largos CSS -App.columnaDelAviso, el mismo cálculo
  // que usa AvisoBreve-.
  columna?: { izquierda: string; derecha: string } | null
}

// EL ANILLO -A1-. 34 de lado: la pista -blanco al 16 %, trazo 3-, y lo que gira: una bolita roja de 8 de diámetro
// arriba y una cola roja de un cuarto de vuelta detrás de ella. Gira el <svg> de adelante entero, como un elemento
// HTML -.anillo-guardando-giro-: un transform sobre un <g> de SVG depende de transform-box, y en el WebView 81 es
// mejor no depender de eso. Quieto, la bolita queda arriba -A5-.
function AnilloGuardando() {
  return (
    <span className="anillo-guardando" aria-hidden="true">
      <svg className="anillo-guardando-pista" width="34" height="34" viewBox="0 0 34 34" focusable="false">
        <circle cx="17" cy="17" r="13" />
      </svg>
      <svg className="anillo-guardando-giro" width="34" height="34" viewBox="0 0 34 34" focusable="false">
        {/* La cola: de las nueve a las doce, en el sentido del giro -va detrás de la bolita-. */}
        <path className="anillo-guardando-cola" d="M 4 17 A 13 13 0 0 1 17 4" />
        <circle className="anillo-guardando-bola" cx="17" cy="4" r="4" />
      </svg>
    </span>
  )
}

export function AvisoGuardandoToma({ visible, lugar, columna = null }: Props) {
  // Se vuelve a dibujar al cambiar el idioma de la app, como BandaTomas.
  useTextos()
  // montado: se dibuja. saliendo: los 150 ms del fundido, después de que visible pasó a false.
  const [montado, setMontado] = React.useState<boolean>(visible)
  const [saliendo, setSaliendo] = React.useState<boolean>(false)
  React.useEffect(() => {
    if (visible) {
      setMontado(true)
      setSaliendo(false)
      return
    }
    if (!montado) return
    // Con las animaciones apagadas se va sin fundido: nada que esperar.
    if (movimientoApagado()) {
      setMontado(false)
      setSaliendo(false)
      return
    }
    setSaliendo(true)
    const id = setTimeout(() => {
      setMontado(false)
      setSaliendo(false)
    }, MS_SALE_GUARDANDO)
    // Si vuelve a hacer falta antes de terminar de irse -otro Parar-, el temporizador viejo no lo borra.
    return () => clearTimeout(id)
    // montado no entra a propósito: el efecto decide al cambiar visible, no al montarse o desmontarse.
  }, [visible])

  if (!montado) return null
  const quieto = movimientoApagado()
  const deLado = lugar === 'de-lado' && !!columna
  return (
    // La capa no recibe toques -pointer-events: none en .capa-guardando-toma-: nunca tapa Parar.
    // Antes, en App: <div className="capa-guardando-toma"> centrada en toda la pantalla.
    <div
      className={`capa-guardando-toma lugar-${deLado ? 'de-lado' : lugar === 'de-lado' ? 'de-pie' : lugar}`}
      style={deLado ? { left: columna!.izquierda, right: columna!.derecha } : undefined}
    >
      <div
        className={`aviso-guardando-toma${saliendo ? ' saliendo' : ''}${quieto ? ' quieto' : ''}`}
        data-testid="guardando-toma"
        role="status"
      >
        <AnilloGuardando />
        <span>{t('guardandoToma')}</span>
      </div>
    </div>
  )
}
