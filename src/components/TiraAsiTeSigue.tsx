import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { bloqueDeBienvenida } from '../app/bienvenida'
// -16-12-2026- caracteresParaAncho y RENGLONES_DE_LA_TIRA: los renglones salen del ancho medido.
// Antes: import { renglonesDeMuestra, palabrasDe, posicionDelPaso, MS_POR_PALABRA, VUELTAS } from '../lib/tiraAsiTeSigue'
// -estetica general, 17-12-2026- renglonesDelComienzo, para la caja quieta de la tarjeta «Continuar». Antes:
// import { renglonesDeMuestra, palabrasDe, posicionDelPaso, MS_POR_PALABRA, VUELTAS, caracteresParaAncho, RENGLONES_DE_LA_TIRA, CARACTERES_POR_RENGLON } from '../lib/tiraAsiTeSigue'
import { renglonesDeMuestra, palabrasDe, posicionDelPaso, MS_POR_PALABRA, VUELTAS, caracteresParaAncho, RENGLONES_DE_LA_TIRA, CARACTERES_POR_RENGLON, renglonesDelComienzo } from '../lib/tiraAsiTeSigue'
import { movimientoApagado, MS_PANEL, CURVA_NORMAL } from './movimiento'
import { t, useTextos } from '../textos'

// LA TIRA «ASÍ TE SIGUE» -encargo «portada y editor», 16-12-2026, decisión de Javier-. Va en la tarjeta de la
// portada SOLO la primera vez -lib/portadaPrimeraVez.ts-, bajo el título «Hola». Un rectángulo casi negro con tres
// renglones del Hola: el del medio es el vivo -blanco, con una franja suave detrás- y los de arriba y abajo van
// atenuados. Una palabra del renglón vivo lleva el subrayado ROJO de la marca. La lógica -frases y pasos- vive en
// lib/tiraAsiTeSigue.ts; las medidas y los colores, en styles.css -.tira-asi-*-.
//   - El subrayado avanza palabra por palabra a 2,5 palabras por segundo. Al terminar un renglón, el texto sube un
//     renglón con la curva de la casa -MS_PANEL y CURVA_NORMAL, movimiento.tsx-.
//   - Se detiene tras dos vueltas, y mientras la tarjeta está fuera de la vista. Quieta con prefers-reduced-motion
//     -movimientoApagado()-.
//   - NO pide ni escucha el micrófono: es una muestra, no una lectura.
//   - El texto es el del Hola en el idioma de la app, no uno escrito aparte.
// Para TalkBack la columna que se mueve va escondida: lo que dice la tira ya lo dice la etiqueta y, en la tarjeta,
// la leyenda «Tú hablas. Sigo te sigue.».

// El renglón vivo arranca en la segunda frase: así, desde el primer cuadro, hay un renglón arriba y otro abajo.
const FRASE_INICIAL = 1
// Alto de un renglón si el navegador no lo da -jsdom-: 19 px con interlineado 1,35.
const ALTO_RENGLON_SIN_MEDIDA = 26

export function TiraAsiTeSigue() {
  const idioma = useTextos()
  // -16-12-2026- Cada «frase» de la tira es un renglón de la lectura -renglonesDeMuestra-: las frases enteras del
  // Hola no caben en un renglón a 19 px. Antes: frasesDeMuestra(bloqueDeBienvenida(idioma).texto)
  // -16-12-2026- maxCaracteres sale del ancho del renglon -efecto de abajo-. Antes:
  // const frases = useMemo(() => renglonesDeMuestra(bloqueDeBienvenida(idioma).texto), [idioma])
  const [maxCaracteres, setMaxCaracteres] = useState(CARACTERES_POR_RENGLON)
  const frases = useMemo(
    () => renglonesDeMuestra(bloqueDeBienvenida(idioma).texto, RENGLONES_DE_LA_TIRA, maxCaracteres),
    [idioma, maxCaracteres]
  )
  const porVuelta = useMemo(() => frases.reduce((n, f) => n + palabrasDe(f).length, 0), [frases])
  const inicio = useMemo(
    () => frases.slice(0, Math.min(FRASE_INICIAL, frases.length)).reduce((n, f) => n + palabrasDe(f).length, 0),
    [frases]
  )
  const [paso, setPaso] = useState(0)
  const [enVista, setEnVista] = useState(true)
  const quieta = movimientoApagado()
  const total = porVuelta * VUELTAS

  const cajaRef = useRef<HTMLDivElement>(null)
  const columnaRef = useRef<HTMLDivElement>(null)
  const renglonesRef = useRef<Array<HTMLParagraphElement | null>>([])
  const [desplazamiento, setDesplazamiento] = useState(0)
  const anteriorRef = useRef<number>(-1)
  const [conTransicion, setConTransicion] = useState(false)

  // Al cambiar de idioma, la tira vuelve a empezar.
  useEffect(() => { setPaso(0) }, [frases])

  // -16-12-2026- EL ANCHO DEL RENGLON: el de la ventana menos los 8 de cada lado del renglon -.tira-asi-renglon-.
  // Se vuelve a medir si la caja cambia -giro, ventana dividida-. Sin ResizeObserver queda el valor fijo.
  useEffect(() => {
    const caja = cajaRef.current
    if (!caja) return
    const medir = () => {
      const ventana = caja.querySelector('.tira-asi-ventana') as HTMLElement | null
      const ancho = (ventana?.clientWidth ?? 0) - 16
      const letra = columnaRef.current && typeof window.getComputedStyle === 'function'
        ? parseFloat(window.getComputedStyle(columnaRef.current).fontSize) || 19
        : 19
      setMaxCaracteres(caracteresParaAncho(ancho, letra))
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const obs = new ResizeObserver(medir)
    obs.observe(caja)
    return () => obs.disconnect()
  }, [])

  // Fuera de la vista no avanza. Sin IntersectionObserver -jsdom-, se cuenta como a la vista.
  useEffect(() => {
    const caja = cajaRef.current
    if (!caja || typeof IntersectionObserver === 'undefined') return
    const observador = new IntersectionObserver((entradas) => {
      const e = entradas[entradas.length - 1]
      if (e) setEnVista(e.isIntersecting)
    })
    observador.observe(caja)
    return () => observador.disconnect()
  }, [])

  // Un paso cada MS_POR_PALABRA, hasta las dos vueltas.
  useEffect(() => {
    // -16-12-2026- se detiene en el paso total y no en total - 1: el paso total cae donde empezo -la primera
    // palabra de la segunda frase-, con un renglon arriba y otro abajo. En total - 1 caia en la primera frase y el
    // renglon de arriba quedaba vacio. Antes: paso >= total - 1
    if (quieta || !enVista || porVuelta === 0 || paso >= total) return
    const id = window.setTimeout(() => setPaso((p) => p + 1), MS_POR_PALABRA)
    return () => window.clearTimeout(id)
  }, [quieta, enVista, porVuelta, paso, total])

  const { frase: fraseViva, palabra: palabraViva } = porVuelta === 0
    ? { frase: 0, palabra: 0 }
    : posicionDelPaso(frases, (inicio + paso) % porVuelta, 1)

  // El renglón vivo queda siempre en el segundo renglón de la ventana. Al volver a la primera frase -fin de una
  // vuelta- salta sin animar: subir hacia atrás se leería como un retroceso.
  useLayoutEffect(() => {
    const renglon = renglonesRef.current[fraseViva]
    const columna = columnaRef.current
    const alto = columna && typeof window.getComputedStyle === 'function'
      ? parseFloat(window.getComputedStyle(columna).lineHeight) || ALTO_RENGLON_SIN_MEDIDA
      : ALTO_RENGLON_SIN_MEDIDA
    setDesplazamiento(alto - (renglon?.offsetTop ?? 0))
    setConTransicion(!quieta && anteriorRef.current >= 0 && fraseViva > anteriorRef.current)
    anteriorRef.current = fraseViva
  }, [fraseViva, quieta, frases])

  return (
    <div ref={cajaRef} className="tira-asi" data-testid="tira-asi-te-sigue">
      <span className="tira-asi-etiqueta">{t('asiTeSigue')}</span>
      <div className="tira-asi-ventana" aria-hidden="true">
        <div
          ref={columnaRef}
          className="tira-asi-columna"
          style={{
            transform: `translateY(${desplazamiento}px)`,
            transition: conTransicion ? `transform ${MS_PANEL}ms ${CURVA_NORMAL}` : 'none'
          }}
        >
          {frases.map((f, i) => (
            <p
              key={i}
              ref={(el) => { renglonesRef.current[i] = el }}
              className={i === fraseViva ? 'tira-asi-renglon tira-asi-renglon-vivo' : 'tira-asi-renglon'}
            >
              {i === fraseViva
                ? palabrasDe(f).map((p, j) => (
                    <React.Fragment key={j}>
                      <span className={j === palabraViva ? 'tira-asi-palabra-viva' : undefined}>{p}</span>
                      {' '}
                    </React.Fragment>
                  ))
                : f}
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}

// LA LEYENDA BAJO LA TIRA -16-12-2026-: cuatro barras de voz en el rojo de la marca y «Tú hablas. Sigo te sigue.».
// Las barras laten suave -@keyframes tiraAsiBarra, styles.css- y quedan quietas con prefers-reduced-motion. Es la
// promesa de los anuncios: el texto es el mismo del sitio en cada idioma.
export function LeyendaVoz() {
  useTextos()
  return (
    <div className="leyenda-voz" data-testid="leyenda-voz">
      <span className="leyenda-voz-barras" aria-hidden="true">
        <span /><span /><span /><span />
      </span>
      <span>{t('tuHablasSigoTeSigue')}</span>
    </div>
  )
}

// EL COMIENZO DEL GUION EN LA TARJETA «CONTINUAR» -estetica general, 17-12-2026, encargo aprobado por Javier el 16-12-.
// La misma caja casi negra de la tira «Asi te sigue», pero quieta: sin subrayado, sin animacion, sin rotulo y sin la
// leyenda de la voz. Dos renglones del guion, como se ven al leer: el primero vivo -blanco, con la banda suave- y el
// segundo apagado. El texto llega ya resumido -ResumenGuion.comienzo, modelo.ts-: la portada no lee textos completos.
// Los renglones se miden con la caja, como en la tira. Sin texto no hay caja: lo decide TarjetaLectura.
export function ComienzoDelGuion({ texto }: { texto: string }) {
  const [maxCaracteres, setMaxCaracteres] = useState(CARACTERES_POR_RENGLON)
  const renglones = useMemo(() => renglonesDelComienzo(texto, maxCaracteres), [texto, maxCaracteres])
  const cajaRef = useRef<HTMLDivElement>(null)
  const columnaRef = useRef<HTMLDivElement>(null)

  // El ancho del renglon: el de la ventana menos los 8 de cada lado del renglon, igual que en la tira.
  useEffect(() => {
    const caja = cajaRef.current
    if (!caja) return
    const medir = () => {
      const ventana = caja.querySelector('.tira-asi-ventana') as HTMLElement | null
      const ancho = (ventana?.clientWidth ?? 0) - 16
      const letra = columnaRef.current && typeof window.getComputedStyle === 'function'
        ? parseFloat(window.getComputedStyle(columnaRef.current).fontSize) || 19
        : 19
      setMaxCaracteres(caracteresParaAncho(ancho, letra))
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const obs = new ResizeObserver(medir)
    obs.observe(caja)
    return () => obs.disconnect()
  }, [])

  if (renglones.length === 0) return null
  return (
    <div ref={cajaRef} className="tira-asi tira-asi-quieta" data-testid="comienzo-del-guion" aria-hidden="true">
      <div className="tira-asi-ventana">
        <div ref={columnaRef} className="tira-asi-columna">
          {renglones.map((r, i) => (
            <p key={i} className={i === 0 ? 'tira-asi-renglon tira-asi-renglon-vivo' : 'tira-asi-renglon'}>
              {r}
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}
