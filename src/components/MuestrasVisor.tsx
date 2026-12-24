// LAS MUESTRAS DE LA PANTALLA DEL VIDEO -encargo «la pantalla del video», 24-12-2026-. Cada muestra es un recorte
// quieto del propio video. La de subtítulos lleva «tu video» escrito con el estilo -con maquetar, piezasEn y
// pintarPiezas, como el video, no con CSS- y la de filtros, la cara con su filtro al 75. La cuenta del recorte y del
// subtítulo está en lib/muestrasVisor.ts.
//
// El cuadro sale de extraerMiniatura -el visor lo pide una vez y lo comparte con las dos pestañas-: leer el <video> en
// un canvas sale negro en Android. Dibujar una imagen en el canvas sí funciona -no se lee de vuelta-.
import React from 'react'
import type { EstiloSubtitulo } from '../lib/subtitulos'
import { letraQueCabe } from '../lib/subtitulos'
import { maquetar, piezasEn, pintarPiezas, sombraDe, fuenteCss, type Medidor } from '../lib/dibujoSubtitulo'
import { medidorDeSubtitulos, cargarLetrasDeSubtitulos } from '../lib/medirTexto'
import { recorteSubtitulo, recorteCara, subtituloDeMuestra, letraDeMuestra, MS_MUESTRA, type Recorte } from '../lib/muestrasVisor'
import { filtroCss, type TonoFiltro } from '../lib/filtros'
import { IconoSinSubtitulo } from './IconosApp'

// El oscurecido de la muestra de subtítulos: rgba(14,12,11,.35).
const OSCURO_MUESTRA = 'rgba(14, 12, 11, 0.35)'

function enJsdom(): boolean {
  return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)
}

// La imagen del cuadro, ya cargada. null mientras llega -o si no hay-.
export function useImagenDelCuadro(src: string): HTMLImageElement | null {
  const [imagen, setImagen] = React.useState<HTMLImageElement | null>(null)
  React.useEffect(() => {
    if (!src || typeof Image === 'undefined' || enJsdom()) return
    let vigente = true
    const img = new Image()
    img.onload = () => { if (vigente && img.naturalWidth > 0) setImagen(img) }
    img.onerror = () => { /* queda la imagen de antes -la miniatura- */ }
    img.src = src
    return () => { vigente = false }
  }, [src])
  return imagen
}

// La letra de los subtítulos se carga una vez antes de medir -como CapaSubtitulos-. Devuelve un número que cambia al
// llegar, para volver a dibujar.
export function useLetrasDeSubtitulos(): number {
  const [n, setN] = React.useState(0)
  React.useEffect(() => {
    let vivo = true
    if (!medidorDeSubtitulos()) return
    void cargarLetrasDeSubtitulos(['sans600', 'sans800', 'serif'].map((f) => fuenteCss(f as 'sans600', 20))).then((ok) => { if (vivo && ok) setN((x) => x + 1) })
    return () => { vivo = false }
  }, [])
  return n
}

// Prepara el canvas al lado pedido, con la densidad de la pantalla, y dibuja el recorte del cuadro.
function prepararLienzo(c: HTMLCanvasElement, lado: number, imagen: HTMLImageElement | null, recortar: (w: number, h: number) => Recorte): CanvasRenderingContext2D | null {
  if (enJsdom()) return null
  let ctx: CanvasRenderingContext2D | null = null
  try { ctx = c.getContext('2d') } catch { ctx = null }
  if (!ctx) return null
  const dpr = typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1
  const px = Math.max(1, Math.round(lado * dpr))
  if (c.width !== px) c.width = px
  if (c.height !== px) c.height = px
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, lado, lado)
  if (imagen && imagen.naturalWidth > 0 && imagen.naturalHeight > 0) {
    const r = recortar(imagen.naturalWidth, imagen.naturalHeight)
    try {
      ctx.drawImage(imagen, r.x, r.y, r.lado, r.lado, 0, 0, lado, lado)
    } catch {
      // una imagen que no se puede dibujar deja el fondo de la muestra
    }
  }
  return ctx
}

export function MuestraSubtitulo({ imagen, estilo, lado, texto, letras }: { imagen: HTMLImageElement | null; estilo: EstiloSubtitulo; lado: number; texto: string; letras: number }) {
  const lienzo = React.useRef<HTMLCanvasElement | null>(null)
  React.useLayoutEffect(() => {
    const c = lienzo.current
    if (!c) return
    const ctx = prepararLienzo(c, lado, imagen, recorteSubtitulo)
    if (!ctx) return
    ctx.fillStyle = OSCURO_MUESTRA
    ctx.fillRect(0, 0, lado, lado)
    if (estilo === 'no') return
    const medirCss = medidorDeSubtitulos()
    if (!medirCss) return
    const medir: Medidor = (t, f, tamano) => medirCss(t, fuenteCss(f, tamano))
    const s = subtituloDeMuestra(texto, estilo)
    // La letra de la muestra -LETRA_MUESTRA- en vez de la del video; si no cabe en el 88 %, letraQueCabe.
    const m = maquetar(s, estilo, lado, lado, medir, () => letraDeMuestra(estilo, lado), letraQueCabe)
    const piezas = piezasEn(m, s, estilo, MS_MUESTRA)
    // El subtítulo, al centro de la muestra -maquetar lo deja donde va en el video, abajo-.
    ctx.save()
    ctx.translate(0, lado / 2 - (m.arriba + m.abajo) / 2)
    const dpr = typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1
    pintarPiezas(ctx, piezas, sombraDe(estilo, m.letra), dpr)
    ctx.restore()
  }, [imagen, estilo, lado, texto, letras])
  return (
    <span className="pv-muestra-cuadro" style={{ width: lado, height: lado, borderRadius: (14 * lado) / 74 }}>
      <canvas ref={lienzo} className="pv-muestra-lienzo" aria-hidden="true" style={{ width: lado, height: lado }} />
      {estilo === 'no' && (
        <span className="pv-muestra-no" aria-hidden="true">
          <IconoSinSubtitulo tamano={26} />
        </span>
      )}
    </span>
  )
}

export function MuestraFiltro({ imagen, tono, lado }: { imagen: HTMLImageElement | null; tono: TonoFiltro; lado: number }) {
  const lienzo = React.useRef<HTMLCanvasElement | null>(null)
  React.useLayoutEffect(() => {
    const c = lienzo.current
    if (!c) return
    prepararLienzo(c, lado, imagen, recorteCara)
  }, [imagen, lado])
  return (
    <span className="pv-muestra-cuadro" style={{ width: lado, height: lado, borderRadius: (14 * lado) / 74 }}>
      {/* Cada una con su filtro al 75 -filtroCss sin intensidad usa los filtros de FiltrosSvg, en INTENSIDAD_INICIAL-. */}
      <canvas ref={lienzo} className="pv-muestra-lienzo" aria-hidden="true" style={{ width: lado, height: lado, filter: filtroCss(tono) }} />
    </span>
  )
}
