// -avisos de guardado, B, 22-12-2026- «VIDEO GUARDADO», AL GUARDAR EN LA GALERÍA. Encargo de la sesión de diseño
// -encargo-duet-avisos-de-guardado-22-dic.md, láminas 49-video-guardado-final y 49-de-lado-. El de antes -«Tu video
// quedó guardado.»- tapaba la parte de abajo de Compartir y Borrar y se iba de golpe. Ahora es la píldora oscura de
// «Guardando la toma…» -AvisoGuardandoToma- con un círculo rojo y su visto, en uno de tres lugares:
//   visor   -B3- el visor está abierto en ESA toma: centrado sobre el video, 16 por encima de su borde de abajo, sin
//           botón -Compartir ya está abajo- y sin recibir toques. Sigue al video si el teléfono gira.
//   portada -B4- el visor se cerró mientras se guardaba y se está en la portada: abajo al centro, con Compartir.
//   comun   -B4- en cualquier otra pantalla o con otra toma abierta: sin botón, donde AvisoBreve pone los avisos.
// Lo dibuja AvisoBreve, DENTRO de su región role="status" que está siempre montada -B7-: no hay otra región. El
// círculo y el visto llevan aria-hidden. Colores y tiempos en .aviso-video-guardado -styles.css-.
import React from 'react'
import { movimientoApagado } from './movimiento'

export type FormaVideoGuardado = 'visor' | 'portada' | 'comun'

interface Props {
  texto: string
  forma: FormaVideoGuardado
  saliendo: boolean
  textoCompartir: string
  // Dónde va en las formas 'comun' -lo calcula AvisoBreve, como para cualquier aviso-; la del visor se mide aquí.
  lugarComun: React.CSSProperties
  onCompartir: () => void
}

// Lo que se mide del video del visor abierto, en píxeles de la ventana.
type Caja = { izquierda: number; ancho: number; abajo: number }

// EL VIDEO DEL VISOR: el <video> de ReproductorGrabacion -de pie, de lado y en tableta lleva el mismo testid-. Si no
// mide nada -todavía sin cargar-, la caja que lo contiene.
function medirVideo(): Caja | null {
  if (typeof document === 'undefined') return null
  const visor = document.querySelector('[data-testid="reproductor-grabacion"]')
  if (!visor) return null
  let el = visor.querySelector('[data-testid="video-grabacion"]') as HTMLElement | null
  let r = el ? el.getBoundingClientRect() : null
  if (!r || r.width <= 0 || r.height <= 0) {
    el = visor.querySelector('.visor-video') as HTMLElement | null
    r = el ? el.getBoundingClientRect() : null
  }
  if (!r || r.width <= 0 || r.height <= 0) return null
  return { izquierda: r.left, ancho: r.width, abajo: window.innerHeight - r.bottom }
}

// SIGUE AL VIDEO -B3-. Mientras el aviso va sobre el video, cada cuadro se vuelve a medir: así lo sigue si el teléfono
// gira, si el visor se desplaza o si el video termina de cargar y cambia de forma. Solo vive lo que dura el aviso -4 s-,
// y el estado cambia solo si la medida cambió.
function useCajaDelVideo(activo: boolean): Caja | null {
  const [caja, setCaja] = React.useState<Caja | null>(() => (activo ? medirVideo() : null))
  React.useEffect(() => {
    if (!activo) {
      setCaja(null)
      return
    }
    // Sin requestAnimationFrame -el entorno de las pruebas puede no tenerlo- se mide cada 16 ms.
    const pedir = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f: () => void) => setTimeout(f, 16) as unknown as number
    const soltar = typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : (n: number) => clearTimeout(n as unknown as ReturnType<typeof setTimeout>)
    let cuadro = 0
    let vigente = true
    const paso = () => {
      if (!vigente) return
      const c = medirVideo()
      setCaja((antes) =>
        antes && c && antes.izquierda === c.izquierda && antes.ancho === c.ancho && antes.abajo === c.abajo
          ? antes
          : c
      )
      cuadro = pedir(paso)
    }
    paso()
    return () => {
      vigente = false
      soltar(cuadro)
    }
  }, [activo])
  return caja
}

// B1. EL VISTO: un círculo de 32 en --color-grabando con un visto blanco. El trazo se dibuja con pathLength 1 y
// stroke-dasharray 1 -.visto-guardado-trazo-.
function VistoGuardado() {
  return (
    <span className="visto-guardado" aria-hidden="true">
      <svg width="32" height="32" viewBox="0 0 32 32" focusable="false">
        <circle cx="16" cy="16" r="16" />
        <path className="visto-guardado-trazo" pathLength={1} d="M 10 16.5 L 14.2 20.6 L 22.2 12.2" />
      </svg>
    </span>
  )
}

export function AvisoVideoGuardado({ texto, forma, saliendo, textoCompartir, lugarComun, onCompartir }: Props) {
  const caja = useCajaDelVideo(forma === 'visor')
  // Sin video que medir -recién abierto- va donde va cualquier aviso, hasta que se pueda medir.
  const sobreElVideo = forma === 'visor' && caja !== null
  const conCompartir = forma === 'portada'
  const quieto = movimientoApagado()
  const lugar: React.CSSProperties = sobreElVideo
    ? { left: caja!.izquierda, width: caja!.ancho, bottom: caja!.abajo + 16 }
    : forma === 'portada'
    ? { left: 0, right: 0, bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }
    : lugarComun
  return (
    <div className={`capa-video-guardado${sobreElVideo ? ' sobre-video' : ''}`} data-forma={forma} style={lugar}>
      <div
        data-testid="aviso-video-guardado"
        className={`aviso-video-guardado${conCompartir ? ' con-accion' : ''}${saliendo ? ' saliendo' : ''}${quieto ? ' quieto' : ''}`}
      >
        <VistoGuardado />
        <span className="texto-video-guardado">{texto}</span>
        {conCompartir && (
          <button
            type="button"
            data-testid="btn-compartir-aviso-guardado"
            className="btn-compartir-aviso-guardado"
            onClick={onCompartir}
          >
            {textoCompartir}
          </button>
        )}
      </div>
    </div>
  )
}
