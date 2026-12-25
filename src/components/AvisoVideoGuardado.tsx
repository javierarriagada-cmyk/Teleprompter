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
// -tres videos sin marca, 25-12-2026- LA SEGUNDA LÍNEA: cuántos videos sin marca de agua quedan -videosSinMarca.ts-.
// Con el último, y la pantalla del video abierta, «Ver Sigo+» a la derecha -abre la oferta, lugar ultimoSinMarca-. Si con
// letra grande no caben texto y botón, el botón baja a su fila, a la derecha y a 10 del texto. Dónde va: 16 sobre lo que
// esté más arriba, el borde de abajo del video o la fila del avance cuando está a la vista y sobre el video. De lado con
// un video vertical angosto -forma panel, menos de 320 de ancho- se centra en el panel, a 16 del borde seguro de abajo,
// sin tapar nunca las acciones: si no cabe con «Ver Sigo+», va solo con la cuenta.
import React from 'react'
import { movimientoApagado } from './movimiento'
import { t } from '../textos'
import { leerBordesSeguros } from '../hooks/useBordesSeguros'

export type FormaVideoGuardado = 'visor' | 'portada' | 'comun'

interface Props {
  texto: string
  forma: FormaVideoGuardado
  saliendo: boolean
  textoCompartir: string
  // Dónde va en las formas 'comun' -lo calcula AvisoBreve, como para cualquier aviso-; la del visor se mide aquí.
  lugarComun: React.CSSProperties
  onCompartir: () => void
  // -tres videos sin marca- Cuántos videos sin marca quedan -null o ausente: sin segunda línea- y el «Ver Sigo+» del
  // último. Antes, sin quedan ni onVerSigo.
  quedan?: number | null
  onVerSigo?: () => void
}

// -tres videos sin marca- La segunda línea, en el idioma de la app.
export function textoCuentaSinMarca(quedan: number | null | undefined): string | null {
  if (quedan === null || quedan === undefined || !Number.isFinite(quedan) || quedan < 0) return null
  if (quedan === 0) return t('ultimoSinMarca')
  if (quedan === 1) return t('quedaUnoSinMarca')
  return t('quedanSinMarca', { n: quedan })
}

// Lo que se mide del video del visor abierto, en píxeles de la ventana.
// -tres videos sin marca- abajo es el borde desde el que va -del video, del avance o el seguro-, y altoLibre, en el
// panel, cuánto alto le queda sin tapar las acciones. Antes: type Caja = { izquierda: number; ancho: number; abajo: number }
type Caja = { izquierda: number; ancho: number; abajo: number; altoLibre?: number }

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
  // -tres videos sin marca, 25-12-2026- El lugar nuevo. Antes:
  // return { izquierda: r.left, ancho: r.width, abajo: window.innerHeight - r.bottom }
  const forma = visor.getAttribute('data-forma')
  const verCompleto = visor.getAttribute('data-ver-completo') === 'si'
  if (forma === 'panel' && r.width < 320) {
    const abajoSeguro = leerBordesSeguros().usados.abajo
    if (verCompleto) return { izquierda: 0, ancho: window.innerWidth, abajo: abajoSeguro }
    const acciones = visor.querySelector('[data-testid="pv-acciones"]') as HTMLElement | null
    const a = acciones ? acciones.getBoundingClientRect() : null
    if (a && a.width > 0) {
      return { izquierda: a.left, ancho: a.width, abajo: abajoSeguro, altoLibre: window.innerHeight - abajoSeguro - 16 - a.bottom - 8 }
    }
    return { izquierda: 0, ancho: window.innerWidth, abajo: abajoSeguro }
  }
  let borde = r.bottom
  if (!verCompleto) {
    const avance = visor.querySelector('[data-testid="pv-avance"]') as HTMLElement | null
    const f = avance ? avance.getBoundingClientRect() : null
    if (f && f.width > 0 && f.height > 0 && f.top < r.bottom && f.bottom > r.top && f.left < r.right && f.right > r.left && f.top < borde) borde = f.top
  }
  return { izquierda: r.left, ancho: r.width, abajo: window.innerHeight - borde }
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
        // -tres videos sin marca- Y altoLibre. Antes: sin altoLibre.
        antes && c && antes.izquierda === c.izquierda && antes.ancho === c.ancho && antes.abajo === c.abajo && antes.altoLibre === c.altoLibre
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

// -tres videos sin marca, 25-12-2026- Con la segunda línea y «Ver Sigo+». Antes:
// export function AvisoVideoGuardado({ texto, forma, saliendo, textoCompartir, lugarComun, onCompartir }: Props) {
//   const caja = useCajaDelVideo(forma === 'visor')
//   // Sin video que medir -recién abierto- va donde va cualquier aviso, hasta que se pueda medir.
//   const sobreElVideo = forma === 'visor' && caja !== null
//   const conCompartir = forma === 'portada'
//   const quieto = movimientoApagado()
//   const lugar: React.CSSProperties = sobreElVideo
//     ? { left: caja!.izquierda, width: caja!.ancho, bottom: caja!.abajo + 16 }
//     : forma === 'portada'
//     ? { left: 0, right: 0, bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }
//     : lugarComun
//   return (
//     <div className={`capa-video-guardado${sobreElVideo ? ' sobre-video' : ''}`} data-forma={forma} style={lugar}>
//       <div
//         data-testid="aviso-video-guardado"
//         className={`aviso-video-guardado${conCompartir ? ' con-accion' : ''}${saliendo ? ' saliendo' : ''}${quieto ? ' quieto' : ''}`}
//       >
//         <VistoGuardado />
//         <span className="texto-video-guardado">{texto}</span>
//         {conCompartir && (
//           <button
//             type="button"
//             data-testid="btn-compartir-aviso-guardado"
//             className="btn-compartir-aviso-guardado"
//             onClick={onCompartir}
//           >
//             {textoCompartir}
//           </button>
//         )}
//       </div>
//     </div>
//   )
// }
export function AvisoVideoGuardado({ texto, forma, saliendo, textoCompartir, lugarComun, onCompartir, quedan = null, onVerSigo }: Props) {
  const caja = useCajaDelVideo(forma === 'visor')
  // Sin video que medir -recién abierto- va donde va cualquier aviso, hasta que se pueda medir.
  const sobreElVideo = forma === 'visor' && caja !== null
  const conCompartir = forma === 'portada'
  const cuenta = textoCuentaSinMarca(quedan)
  // «Ver Sigo+» solo con el último y la pantalla del video abierta; nunca si en el panel no cabe sin tapar las acciones.
  // altoConBoton: lo que mide la píldora con el botón, la última vez que se dibujó con él -abajo-. No depende de si el
  // botón está: no oscila, y vuelve si el espacio crece -por ejemplo, cuando la pantalla pasa a toma guardada-.
  const [altoConBoton, setAltoConBoton] = React.useState<number | null>(null)
  const cabeVerSigo = !caja || caja.altoLibre === undefined || altoConBoton === null || altoConBoton <= caja.altoLibre
  const conVerSigo = forma === 'visor' && quedan === 0 && !!onVerSigo && cabeVerSigo
  const conBoton = conCompartir || conVerSigo
  const quieto = movimientoApagado()
  const lugar: React.CSSProperties = sobreElVideo
    ? { left: caja!.izquierda, width: caja!.ancho, bottom: caja!.abajo + 16 }
    : forma === 'portada'
    ? { left: 0, right: 0, bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }
    : lugarComun
  // EL BOTÓN BAJA A SU FILA si no cabe junto al texto -letra grande-: se mide después de dibujar. Bajar solo cambia el
  // margen de arriba, que no cambia dónde se corta la fila: no oscila.
  const pildoraRef = React.useRef<HTMLDivElement>(null)
  const textosRef = React.useRef<HTMLSpanElement>(null)
  const botonRef = React.useRef<HTMLButtonElement>(null)
  const [botonAbajo, setBotonAbajo] = React.useState(false)
  React.useLayoutEffect(() => {
    const medir = () => {
      const tx = textosRef.current
      const b = botonRef.current
      const abajo = !!tx && !!b && b.offsetHeight > 0 && b.offsetTop >= tx.offsetTop + tx.offsetHeight - 1
      setBotonAbajo((antes) => (antes === abajo ? antes : abajo))
    }
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  })
  // NUNCA TAPA LAS ACCIONES: en el panel, si la píldora con «Ver Sigo+» no cabe sobre ellas, va solo con la cuenta.
  React.useLayoutEffect(() => {
    if (!conVerSigo) return
    const el = pildoraRef.current
    const alto = el ? el.offsetHeight : 0
    if (alto > 0 && alto !== altoConBoton) setAltoConBoton(alto)
  })
  const clases = ['aviso-video-guardado']
  if (conBoton) clases.push('con-accion')
  if (cuenta) clases.push('con-cuenta')
  if (conVerSigo) clases.push('con-ver-sigo')
  if (saliendo) clases.push('saliendo')
  if (quieto) clases.push('quieto')
  return (
    <div className={`capa-video-guardado${sobreElVideo ? ' sobre-video' : ''}`} data-forma={forma} style={lugar}>
      <div ref={pildoraRef} data-testid="aviso-video-guardado" className={clases.join(' ')}>
        <VistoGuardado />
        <span ref={textosRef} className="textos-video-guardado">
          <span className="texto-video-guardado">{texto}</span>
          {cuenta && <span className="cuenta-sin-marca" data-testid="cuenta-sin-marca">{cuenta}</span>}
        </span>
        {conCompartir && (
          <button
            ref={botonRef}
            type="button"
            data-testid="btn-compartir-aviso-guardado"
            className={`btn-compartir-aviso-guardado${botonAbajo ? ' boton-abajo' : ''}`}
            onClick={onCompartir}
          >
            {textoCompartir}
          </button>
        )}
        {conVerSigo && (
          <button
            ref={botonRef}
            type="button"
            data-testid="btn-ver-sigo-aviso-guardado"
            className={`btn-ver-sigo-aviso-guardado${botonAbajo ? ' boton-abajo' : ''}`}
            onClick={onVerSigo}
          >
            {t('avisoLimiteVerSigoMas')}
          </button>
        )}
      </div>
    </div>
  )
}
