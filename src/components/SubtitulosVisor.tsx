import React from 'react'
import { hapticaSeleccion } from '../haptica'
// -subtítulos y color, 24-12-2026, parte 2- Antes:
// import { ESTILOS_SUBTITULO, EstiloSubtitulo, Subtitulo, subtituloEn, MARGEN_ABAJO_SUBTITULOS, letraSubtitulo, letraQueCabe } from '../lib/subtitulos'
// import { anchoDelRenglonMasAncho } from '../lib/medirTexto'
import { ESTILOS_SUBTITULO, EstiloSubtitulo, Subtitulo, subtituloEn, letraSubtitulo, letraQueCabe } from '../lib/subtitulos'
import { aSalida } from '../lib/tramos'
import type { TramoMs } from '../lib/recetaExportacion'
import { medidorDeSubtitulos, cargarLetrasDeSubtitulos } from '../lib/medirTexto'
import { maquetar, piezasEn, claveDePiezas, pintarPiezas, sombraDe, fuenteCss, finDelSubtitulo, type Maqueta, type Medidor } from '../lib/dibujoSubtitulo'
import { t, useTextos, ClaveTexto } from '../textos'
import { IconoSubtitulos } from './IconosApp'

// LOS SUBTITULOS EN EL VISOR DE LA TOMA -24-09-2026-.
//
// Se eligen aca y no en los ajustes de lectura porque no cambian nada de leer:
// son una decision sobre el video terminado, y aca se ve su efecto sobre la
// propia toma. Javier eligio el lugar y la forma: UN boton que se despliega
// en el visor -"ya tenemos unos ajustes llenos de Aa"-, cuatro opciones, y se
// cierra solo al elegir. Ver teleprom/00-arquitectura/
// subtitulos-lo-que-ensena-filostudio.txt, punto 2d.

// El rectangulo donde de verdad se ve la imagen dentro del <video>: el video
// se ajusta sin recortar -object-fit contain- y deja franjas si la proporcion
// no coincide. El subtitulo se mide contra la imagen, no contra el elemento,
// para que tenga el mismo tamano relativo que tendra quemado en el archivo.
function rectDeLaImagen(v: HTMLVideoElement): { x: number; y: number; w: number; h: number } | null {
  const ew = v.clientWidth
  const eh = v.clientHeight
  const vw = v.videoWidth
  const vh = v.videoHeight
  if (!ew || !eh || !vw || !vh) return null
  const escala = Math.min(ew / vw, eh / vh)
  const w = vw * escala
  const h = vh * escala
  return { x: (ew - w) / 2, y: (eh - h) / 2, w, h }
}

export function CapaSubtitulos({
  video,
  subtitulos,
  estilo,
  cortes
}: {
  video: HTMLVideoElement | null
  subtitulos: Subtitulo[]
  estilo: EstiloSubtitulo
  // -tarea 88, 04-10-2026- Los cortes de una toma con pausas, en el reloj del archivo. Los subtítulos
  // vienen en el de la SALIDA -subtitulosConCortes, los mismos que se queman-: la hora del video se
  // lleva a la salida con aSalida; dentro de un corte no se muestra nada. Sin cortes, como siempre.
  cortes?: TramoMs[]
}) {
  const [ms, setMs] = React.useState(0)
  const [rect, setRect] = React.useState<{ x: number; y: number; w: number; h: number } | null>(null)

  React.useEffect(() => {
    if (!video) return
    const medir = () => setRect(rectDeLaImagen(video))
    medir()
    video.addEventListener('loadedmetadata', medir)
    let obs: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      obs = new ResizeObserver(medir)
      obs.observe(video)
    }
    return () => {
      video.removeEventListener('loadedmetadata', medir)
      obs?.disconnect()
    }
  }, [video])

  // El karaoke necesita la hora del video mas seguido que timeupdate -unas
  // cuatro veces por segundo-: mientras reproduce, se lee en cada cuadro.
  React.useEffect(() => {
    if (!video || estilo === 'no') return
    let id = 0
    // Antes: setMs(video.currentTime * 1000).
    const leer = () => {
      const ms = video.currentTime * 1000
      if (!cortes || cortes.length === 0) return setMs(ms)
      const enSalida = aSalida(ms, cortes)
      setMs(enSalida === null ? -1 : enSalida)
    }
    const bucle = () => {
      leer()
      if (!video.paused && !video.ended) id = requestAnimationFrame(bucle)
    }
    const alReproducir = () => { cancelAnimationFrame(id); id = requestAnimationFrame(bucle) }
    video.addEventListener('play', alReproducir)
    video.addEventListener('seeked', leer)
    video.addEventListener('timeupdate', leer)
    leer()
    if (!video.paused) alReproducir()
    return () => {
      cancelAnimationFrame(id)
      video.removeEventListener('play', alReproducir)
      video.removeEventListener('seeked', leer)
      video.removeEventListener('timeupdate', leer)
    }
  }, [video, estilo, cortes])

  // -subtítulos y color, 24-12-2026, parte 2- LOS ESTILOS NUEVOS SE DIBUJAN EN UN CANVAS, con la misma cuenta que el
  // archivo -dibujoSubtitulo.ts y DibujoSubtitulo.java- y la misma letra -los .ttf de public/fuentes-. El texto de
  // siempre sigue debajo, invisible -.subtitulo-texto-: dice qué subtítulo y en qué estado va cada palabra. Sin canvas
  // -jsdom- no se dibuja nada y la letra queda sin ajuste.
  // La letra se espera: medir antes de que llegue arma renglones con otros anchos. Cuando llega, se vuelve a armar.
  const [letras, setLetras] = React.useState(0)
  React.useEffect(() => {
    let vivo = true
    // Sin la letra -o sin canvas para medir- no hay nada que volver a armar.
    if (!medidorDeSubtitulos()) return
    void cargarLetrasDeSubtitulos(['sans600', 'sans800', 'serif'].map((f) => fuenteCss(f as 'sans600', 20))).then((ok) => { if (vivo && ok) setLetras((n) => n + 1) })
    return () => { vivo = false }
  }, [])
  const maquetas = React.useRef<{ clave: string; porSub: Map<Subtitulo, Maqueta> }>({ clave: '', porSub: new Map() })
  const lienzo = React.useRef<HTMLCanvasElement | null>(null)
  // El canvas va junto con la clave: al pasar por «No» o por un hueco sin subtítulo se desmonta, y el que vuelve está
  // en blanco aunque la clave sea la misma. Antes: const pintado = React.useRef('')
  const pintado = React.useRef<{ c: HTMLCanvasElement | null; clave: string }>({ c: null, clave: '' })

  const s = estilo === 'no' || !rect ? null : subtituloEn(subtitulos, ms)
  const medirCss = React.useMemo(() => medidorDeSubtitulos(), [])
  const medir: Medidor | null = medirCss ? (texto, f, tamano) => medirCss(texto, fuenteCss(f, tamano)) : null
  let maqueta: Maqueta | null = null
  if (s && rect && medir && estilo !== 'no') {
    const clave = `${estilo}|${rect.w}|${rect.h}|${letras}`
    if (maquetas.current.clave !== clave) maquetas.current = { clave, porSub: new Map() }
    maqueta = maquetas.current.porSub.get(s) || null
    if (!maqueta) {
      maqueta = maquetar(s, estilo, rect.w, rect.h, medir, letraSubtitulo, letraQueCabe)
      maquetas.current.porSub.set(s, maqueta)
    }
  }
  const dpr = typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1
  const piezas = maqueta && s && estilo !== 'no' ? piezasEn(maqueta, s, estilo, ms) : []
  const claveDibujo = maqueta && rect ? `${rect.w}|${rect.h}|${dpr}|${claveDePiezas(piezas)}` : ''

  // Se redibuja solo cuando algo cambia, como el Bitmap del archivo.
  React.useLayoutEffect(() => {
    const c = lienzo.current
    if (!c || !rect || !maqueta || estilo === 'no') return
    if (pintado.current.c === c && pintado.current.clave === claveDibujo) return
    let ctx: CanvasRenderingContext2D | null = null
    // jsdom no tiene canvas -como lib/medirTexto.ts-: ahí no se pinta.
    if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return
    try { ctx = c.getContext('2d') } catch { ctx = null }
    if (!ctx) return
    const w = Math.max(1, Math.round(rect.w * dpr))
    const h = Math.max(1, Math.round(rect.h * dpr))
    if (c.width !== w) c.width = w
    if (c.height !== h) c.height = h
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, rect.w, rect.h)
    pintarPiezas(ctx, piezas, sombraDe(estilo, maqueta.letra), dpr)
    pintado.current = { c, clave: claveDibujo }
  })

  if (estilo === 'no' || !rect) return null
  if (!s) return null
  // -tarea 87, 04-10-2026, aprobado por Javier- La letra del cuadro y, si el renglón más ancho no cabe
  // en el 88 % de la imagen, la misma letra achicada que tendrá quemada -letraQueCabe, la cuenta de
  // UbicacionSubtitulos.java-. Medido con canvas y Roboto -lib/medirTexto.ts-; sin medida, sin ajuste.
  // -parte 2- Ahora la mide maquetar con la letra del estilo. Antes:
  // const masAncho = anchoDelRenglonMasAncho(s.renglones.map((r) => r.map((w) => w.texto).join(' ')), letraBase, estilo !== 'formal')
  // const letra = masAncho === null ? letraBase : letraQueCabe(letraBase, masAncho, rect.w)
  const letraBase = letraSubtitulo(rect.w, rect.h)
  const letra = maqueta ? maqueta.letra : letraBase

  return (
    <div
      className="capa-subtitulos"
      data-testid="capa-subtitulos"
      data-estilo={estilo}
      data-letra-base={letraBase}
      aria-hidden="true"
      style={{
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        // La letra es una proporcion del alto de la imagen, igual que tendra
        // quemada: 1/32 del alto, la del prototipo que Javier aprobo -40 sobre
        // 1280-.
        // -tarea 87, subtítulos en horizontal- Contra el lado corto de la imagen, la misma cuenta del
        // archivo: en vertical es la de siempre; en horizontal ya no sale chica. Antes: rect.h / 32.
        // Antes, en esta misma tarea: letraSubtitulo(rect.w, rect.h), sin el ajuste del renglón ancho.
        fontSize: letra
      }}
    >
      <canvas ref={lienzo} className="capa-subtitulos-lienzo" data-testid="lienzo-subtitulos" style={{ width: rect.w, height: rect.h }} />
      {/* -tarea 87, 04-10-2026- Un sexto del alto de la imagen, en vertical y en horizontal: la
          constante compartida de lib/subtitulos.ts, la misma cifra del archivo guardado. Antes:
          marginBottom: rect.h * 0.125. */}
      {/* -parte 2- Lo que queda bajo el final del subtítulo -finDelSubtitulo-: 1/6 en horizontal y 0,21 en vertical.
          Antes: marginBottom: rect.h * MARGEN_ABAJO_SUBTITULOS. */}
      <div className="subtitulo subtitulo-texto" style={{ marginBottom: rect.h - finDelSubtitulo(rect.w, rect.h) }}>
        {s.renglones.map((r, i) => (
          <div key={i} className="subtitulo-renglon">
            {r.map((w, j) => {
              const estado = ms >= w.hastaMs ? 'dicha' : ms >= w.desdeMs ? 'diciendose' : 'por-decir'
              return (
                <React.Fragment key={j}>
                  {j > 0 ? ' ' : ''}
                  <span className="subtitulo-palabra" data-estado={estado}>{w.texto}</span>
                </React.Fragment>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

// La muestra de cada opcion: su "Aa" dibujado como se vera el subtitulo, como
// las parejas del cajon Aa. Se reconoce sin leer el nombre.
// -subtítulos y color, 24-12-2026, parte 2- UNA MUESTRA VIVA de cada estilo, con el mismo aspecto de hoy -el «Aa»
// en su tarjeta-: la letra, los colores, la pastilla, la caja y la destacada de cada uno, andando -styles.css,
// .muestra-subtitulo-. Antes:
// function Muestra({ estilo }: { estilo: EstiloSubtitulo }) {
//   return (
//     <span className="muestra-subtitulo" data-estilo={estilo}>
//       <span data-estado="dicha">A</span><span data-estado={estilo === 'no' ? 'dicha' : 'por-decir'}>a</span>
//     </span>
//   )
// }
function Muestra({ estilo }: { estilo: EstiloSubtitulo }) {
  return (
    <span className="muestra-subtitulo" data-estilo={estilo}>
      <span data-estado="dicha">A</span><span data-estado={estilo === 'no' ? 'dicha' : 'por-decir'}>a</span>
    </span>
  )
}

// Los nombres de los estilos, por idioma. ESTILOS_SUBTITULO -lib/subtitulos.ts- sigue siendo
// la lista de estilos y el orden; su campo nombre es el espanol de siempre y no se toca desde
// aca -subtitulos.ts lo trabaja Claude en el telefono-. Lo que se muestra sale de t().
// -parte 2- Antes:
// const CLAVE_ESTILO: Record<EstiloSubtitulo, ClaveTexto> = {
//   no: 'subtitulosNo',
//   amarillo: 'subtitulosAmarillo',
//   rojo: 'subtitulosRojo',
//   formal: 'subtitulosFormal'
// }
const CLAVE_ESTILO: Record<EstiloSubtitulo, ClaveTexto> = {
  no: 'subtitulosNo',
  limpio: 'subtitulosLimpio',
  palabra: 'subtitulosPalabra',
  caja: 'subtitulosCaja',
  editorial: 'subtitulosEditorial',
  // -estilos y filtros, parte 2-
  impacto: 'subtitulosImpacto',
  luz: 'subtitulosLuz',
  trazo: 'subtitulosTrazo'
}
function nombreDeEstilo(estilo: EstiloSubtitulo): string {
  const clave = CLAVE_ESTILO[estilo]
  return clave ? t(clave) : estilo
}

// -tarea 87, A4, 04-10-2026- Tres props opcionales; sin ellas queda EXACTAMENTE como antes:
//   abierto y onAbrir: el visor sabe si el panel está abierto -esconde el nombre de la toma para
//   que el video gane alto- y lo maneja él;
//   desactivado: mientras se guarda, la ficha no se abre -respuesta de Claude del 04-10-.
export function SelectorSubtitulos({
  estilo,
  onCambiar,
  abierto: abiertoDeAfuera,
  onAbrir,
  desactivado
}: {
  estilo: EstiloSubtitulo
  onCambiar: (e: EstiloSubtitulo) => void
  abierto?: boolean
  onAbrir?: (abierto: boolean) => void
  desactivado?: boolean
}) {
  useTextos()
  const [abiertoPropio, setAbiertoPropio] = React.useState(false)
  const abierto = abiertoDeAfuera ?? abiertoPropio
  const setAbierto = (a: boolean | ((previo: boolean) => boolean)) => {
    const nuevo = typeof a === 'function' ? a(abierto) : a
    setAbiertoPropio(nuevo)
    onAbrir?.(nuevo)
  }
  const nombre = nombreDeEstilo(estilo)
  // -estilos y filtros, 24-12-2026, parte 2- Ocho opciones no caben en una fila: se deslizan, como la tira de
  // filtros, y al abrir se ve la elegida.
  const filaRef = React.useRef<HTMLDivElement | null>(null)
  React.useEffect(() => {
    if (!abierto) return
    const activa = filaRef.current?.querySelector('button[aria-pressed="true"]') as HTMLElement | null
    try { activa?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }) } catch { /* sin desplazar no pasa nada */ }
  }, [abierto])
  return (
    <div className="selector-subtitulos">
      <button
        type="button"
        data-testid="btn-subtitulos"
        aria-expanded={abierto}
        disabled={desactivado}
        className={`btn-deformable boton-subtitulos${estilo !== 'no' ? ' con-subtitulos' : ''}`}
        onClick={() => setAbierto((a) => !a)}
      >
        {/* El CC delante de la palabra -28-09-2026-: el simbolo que todo el mundo reconoce. */}
        <IconoSubtitulos tamano={20} />
        <span className="boton-subtitulos-nombre">{t('subtitulos')}</span>
        <span className="boton-subtitulos-valor">{nombre}</span>
        <svg className="boton-subtitulos-flecha" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: abierto ? 'rotate(180deg)' : 'none' }}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {abierto && (
        <div className="opciones-subtitulos" role="group" aria-label={t('subtitulos')} data-testid="opciones-subtitulos" ref={filaRef}>
          {ESTILOS_SUBTITULO.map((e) => (
            <button
              key={e.valor}
              type="button"
              aria-pressed={estilo === e.valor}
              aria-label={nombreDeEstilo(e.valor)}
              title={nombreDeEstilo(e.valor)}
              className={`btn-deformable opcion-subtitulos${estilo === e.valor ? ' activa' : ''}`}
              onClick={() => {
                hapticaSeleccion()
                onCambiar(e.valor)
                setAbierto(false)
              }}
            >
              <Muestra estilo={e.valor} />
              <span className="opcion-subtitulos-nombre">{nombreDeEstilo(e.valor)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
