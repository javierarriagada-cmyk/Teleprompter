// «¿TE AYUDO A EMPEZAR?» -te-ayudo-a-empezar, 21-12-2026-. La pantalla. La lógica -limpieza, armado, tramos, duración-
// está en lib/ayudaEmpezar.ts y los textos en textos/ayudaEmpezar.ts y en es.ts, en.ts y pt.ts. El recorrido de
// referencia es te-ayudo-completo.mp4 -carpeta para-duet-te-ayudo-21-dic-; los dibujos, 30, 31 y 32.
//
// Tres piezas, las tres dentro del editor -EditorView.tsx-:
//   - TarjetasAyuda: bajo la hoja vacía, el encabezado, la bajada y las cuatro ideas. Cada tarjeta es una mini lectura:
//     dos renglones sobre negro, el nombre y una línea. Teléfono, dos por dos; tablet, las cuatro en una fila -CSS-.
//   - HojaAyuda: la tarjeta tocada se transforma en la hoja, con resorte. Muestra el guion mientras se escribe: los
//     huecos con fondo suave, el que se llena además con borde; al confirmar, la respuesta toma su formato.
//   - TarjetaPregunta: abajo, sobre el teclado, con el brillo de Sigo. Cuatro barras de avance, «Saltar», la pregunta,
//     el campo y la flecha.
//
// No se abre otra pantalla ni se oscurece nada. Con «Quitar animaciones» del teléfono, todo aparece sin movimiento.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { t, useTextos } from '../textos'
import type { IdiomaApp } from '../lib/idioma'
import { TEXTOS_IDEAS, IdIdea, IDEAS } from '../textos/ayudaEmpezar'
import { armarGuion } from '../lib/ayudaEmpezar'
import { COLORES_TRAMO, DESTACADO, TramoFormato } from '../datos/modelo'
import { colorDeTramo, colorLetraEfectiva, familiaLectura } from './estiloLectura'
import { movimientoApagado } from './movimiento'
import { Brillo } from './Brillo'
import { IconoAtras } from './IconosApp'

// ---------------------------------------------------------------------------------------------------------------
// LAS TARJETAS
// ---------------------------------------------------------------------------------------------------------------

export function TarjetasAyuda({ onElegir }: { onElegir: (idea: IdIdea, rect: DOMRect | null) => void }) {
  const idioma = useTextos()
  return (
    <section className="ayuda-empezar" data-testid="ayuda-empezar" aria-labelledby="ayuda-empezar-titulo">
      <h2 id="ayuda-empezar-titulo" className="ayuda-empezar-titulo">{t('ayudaEncabezado')}</h2>
      <p className="ayuda-empezar-bajada">{t('ayudaBajada')}</p>
      <div className="ayuda-tarjetas">
        {IDEAS.map((idea) => {
          const x = TEXTOS_IDEAS[idioma][idea]
          return (
            <button
              key={idea}
              type="button"
              className="ayuda-tarjeta"
              data-testid={`ayuda-idea-${idea}`}
              onClick={(e) => onElegir(idea, (e.currentTarget.querySelector('.ayuda-tarjeta-lectura') as HTMLElement | null)?.getBoundingClientRect() ?? null)}
            >
              <span className="ayuda-tarjeta-lectura" aria-hidden="true">
                <span className="ayuda-tarjeta-l1">{x.muestra[0]}</span>
                <span className="ayuda-tarjeta-l2">{x.muestra[1]}</span>
              </span>
              <span className="ayuda-tarjeta-nombre">{x.titulo}</span>
              <span className="ayuda-tarjeta-linea">{x.bajada}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------------------------------------------
// LA HOJA
// ---------------------------------------------------------------------------------------------------------------

export type EstadoAyuda = {
  idea: IdIdea
  // La pregunta a la vista, de 0 a 3.
  paso: number
  // Las respuestas confirmadas con la flecha. Vacía: saltada.
  respuestas: string[]
  // Lo que está escrito en el campo ahora.
  borrador: string
}

// Lo que muestra la hoja: las respuestas confirmadas, el borrador de la pregunta a la vista y, en los huecos que
// faltan, su nombre tenue -«qué es», «quién»-. Saltar quita la frase entera.
export function vistaDeLaHoja(e: EstadoAyuda, idioma: IdiomaApp) {
  const preguntas = TEXTOS_IDEAS[idioma][e.idea].preguntas
  const respuestas = preguntas.map((p, k) => {
    if (k < e.paso) return e.respuestas[k] || ''
    if (k === e.paso) return e.borrador.trim() ? e.borrador : p.hueco
    return p.hueco
  })
  return armarGuion(e.idea, respuestas, idioma)
}

type Trozo = { texto: string; hueco?: number; tramos: TramoFormato[] }

// Parte el texto en trozos con el mismo formato -cortes en cada borde de tramo y de hueco-, y los trozos en párrafos.
function partirEnParrafos(texto: string, cortesDe: Array<{ desde: number; hasta: number; hueco?: number; tramo?: TramoFormato }>): Trozo[][] {
  const bordes = new Set<number>([0, texto.length])
  for (const c of cortesDe) {
    bordes.add(c.desde)
    bordes.add(c.hasta)
  }
  for (let i = 0; i < texto.length; i++) if (texto[i] === '\n') { bordes.add(i); bordes.add(i + 1) }
  const orden = [...bordes].filter((b) => b >= 0 && b <= texto.length).sort((a, b) => a - b)
  const parrafos: Trozo[][] = [[]]
  for (let i = 0; i < orden.length - 1; i++) {
    const desde = orden[i]
    const hasta = orden[i + 1]
    const pedazo = texto.slice(desde, hasta)
    if (pedazo === '\n') {
      parrafos.push([])
      continue
    }
    const dentro = cortesDe.filter((c) => c.desde <= desde && c.hasta >= hasta && c.hasta > c.desde)
    const hueco = dentro.find((c) => c.hueco !== undefined)?.hueco
    const tramos = dentro.filter((c) => c.tramo).map((c) => c.tramo as TramoFormato)
    parrafos[parrafos.length - 1].push({ texto: pedazo, hueco, tramos })
  }
  return parrafos
}

export function HojaAyuda({
  estado,
  idioma,
  rectOrigen,
  fontSize,
  tipoFuente,
  colorFondo,
  colorLetra,
  limiteAbajo
}: {
  estado: EstadoAyuda
  idioma: IdiomaApp
  // Dónde estaba la mini lectura de la tarjeta tocada: la hoja crece desde ahí.
  rectOrigen: DOMRect | null
  fontSize: number
  tipoFuente: 'sans' | 'serif'
  colorFondo: string
  colorLetra: string
  // Hasta dónde puede llegar la hoja, en px desde arriba de la pantalla: el borde de arriba de la tarjeta de la
  // pregunta, que va sobre el teclado.
  limiteAbajo: number
}) {
  const refHoja = useRef<HTMLDivElement | null>(null)
  const refScroll = useRef<HTMLDivElement | null>(null)
  const [desvanecer, setDesvanecer] = useState<{ arriba: boolean; abajo: boolean }>({ arriba: false, abajo: false })
  const [entrada, setEntrada] = useState<React.CSSProperties | null>(null)
  const [top, setTop] = useState<number | null>(null)

  // LA TARJETA SE TRANSFORMA EN LA HOJA. Se mide la hoja ya en su lugar y se dibuja primero donde estaba la mini
  // lectura, con transform; al cuadro siguiente vuelve a su lugar con el resorte. Solo transform: el texto no se
  // vuelve a medir.
  useLayoutEffect(() => {
    const el = refHoja.current
    if (!el) return
    setTop(el.getBoundingClientRect().top)
    if (!rectOrigen || movimientoApagado()) return
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) return
    const sx = rectOrigen.width / r.width
    const sy = rectOrigen.height / r.height
    setEntrada({
      transform: `translate(${rectOrigen.left - r.left}px, ${rectOrigen.top - r.top}px) scale(${sx}, ${sy})`,
      transformOrigin: '0 0',
      transition: 'none'
    })
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        setEntrada({
          transform: 'none',
          transformOrigin: '0 0',
          transition: 'transform var(--ms-resorte-espacial, 500ms) var(--resorte-espacial, cubic-bezier(0.38, 1.21, 0.22, 1))'
        })
      )
    )
    return () => cancelAnimationFrame(id)
    // Solo al nacer la hoja.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const armado = vistaDeLaHoja(estado, idioma)
  // Los tramos se pintan solo en las respuestas confirmadas; los huecos que faltan llevan su fondo suave.
  const cortes: Array<{ desde: number; hasta: number; hueco?: number; tramo?: TramoFormato }> = []
  for (const [kTexto, rango] of Object.entries(armado.huecos)) {
    const k = Number(kTexto)
    if (!rango) continue
    if (k >= estado.paso) cortes.push({ ...rango, hueco: k })
    else for (const tr of armado.tramosPorHueco[k] || []) cortes.push({ desde: tr.desde, hasta: tr.hasta, tramo: tr })
  }
  const parrafos = partirEnParrafos(armado.texto, cortes)

  // EL RENGLÓN QUE SE ESCRIBE QUEDA SIEMPRE A LA VISTA, ENTERO. Si la respuesta no cabe, manda el último renglón,
  // donde está el cursor: se desliza la hoja hasta que el final del hueco quede adentro.
  useLayoutEffect(() => {
    const caja = refScroll.current
    if (!caja) return
    const hueco = caja.querySelector('[data-hueco-actual="si"]') as HTMLElement | null
    if (hueco) {
      const rects = hueco.getClientRects()
      const ultimo = rects.length ? rects[rects.length - 1] : hueco.getBoundingClientRect()
      const primero = rects.length ? rects[0] : ultimo
      const c = caja.getBoundingClientRect()
      const margen = 8
      if (ultimo.bottom > c.bottom - margen) caja.scrollTop += ultimo.bottom - (c.bottom - margen)
      else if (primero.top < c.top + margen && ultimo.bottom - primero.top < c.height) caja.scrollTop -= c.top + margen - primero.top
    }
    medirDesvanecer()
  })

  function medirDesvanecer() {
    const caja = refScroll.current
    if (!caja) return
    const arriba = caja.scrollTop > 1
    const abajo = caja.scrollTop + caja.clientHeight < caja.scrollHeight - 1
    setDesvanecer((d) => (d.arriba === arriba && d.abajo === abajo ? d : { arriba, abajo }))
  }

  const letra = colorLetraEfectiva(colorFondo, colorLetra)
  const alto = top !== null ? Math.max(120, limiteAbajo - top - 12) : undefined
  const mascara = desvanecer.arriba || desvanecer.abajo
    ? `linear-gradient(to bottom, ${desvanecer.arriba ? 'transparent 0, #000 36px' : '#000 0'}, ${desvanecer.abajo ? '#000 calc(100% - 36px), transparent 100%' : '#000 100%'})`
    : undefined

  return (
    <div
      ref={refHoja}
      className="ayuda-hoja"
      data-testid="ayuda-hoja"
      // La hoja llega hasta la tarjeta de la pregunta, como en el dibujo, aunque el guion sea corto.
      style={{ background: colorFondo, ...(entrada || {}), height: alto }}
    >
      <div
        ref={refScroll}
        className="ayuda-hoja-scroll"
        onScroll={medirDesvanecer}
        style={{
          height: alto,
          boxSizing: 'border-box',
          fontSize,
          fontFamily: familiaLectura(tipoFuente),
          color: letra,
          WebkitMaskImage: mascara,
          maskImage: mascara
        }}
      >
        {parrafos.map((trozos, i) => (
          <p key={i} className="ayuda-hoja-parrafo">
            {trozos.map((tr, j) => {
              if (tr.hueco !== undefined) {
                const actual = tr.hueco === estado.paso
                const lleno = actual && estado.borrador.trim() !== ''
                return (
                  <span
                    key={j}
                    className={`ayuda-hueco${actual ? ' ayuda-hueco-actual' : ''}${lleno ? ' ayuda-hueco-lleno' : ''}`}
                    data-hueco-actual={actual ? 'si' : undefined}
                    data-testid={`ayuda-hueco-${tr.hueco}`}
                  >
                    {tr.texto}
                  </span>
                )
              }
              return <TrozoConFormato key={j} trozo={tr} colorFondo={colorFondo} />
            })}
          </p>
        ))}
      </div>
    </div>
  )
}

// Un trozo confirmado, con su formato. El destacado se pinta de izquierda a derecha en 0,6 s, con la letra oscura
// solo donde ya hay amarillo -.ayuda-destacado-entra, styles.css-.
function TrozoConFormato({ trozo, colorFondo }: { trozo: Trozo; colorFondo: string }) {
  if (trozo.tramos.length === 0) return <>{trozo.texto}</>
  const negrita = trozo.tramos.some((x) => x.negrita)
  const color = trozo.tramos.find((x) => x.color)?.color as keyof typeof COLORES_TRAMO | undefined
  const destacado = trozo.tramos.some((x) => x.destacado)
  const estilo: React.CSSProperties = {}
  if (negrita) estilo.fontWeight = 700
  if (color && !destacado) estilo.color = colorDeTramo(color, colorFondo)
  if (destacado) {
    return (
      <span className={`ayuda-destacado${movimientoApagado() ? '' : ' ayuda-destacado-entra'}`} style={{ ...estilo, ['--destacado-fondo' as any]: DESTACADO.fondo, ['--destacado-letra' as any]: DESTACADO.letra }}>
        <span className="ayuda-destacado-letra">{trozo.texto}</span>
      </span>
    )
  }
  return <span style={estilo}>{trozo.texto}</span>
}

// ---------------------------------------------------------------------------------------------------------------
// LA TARJETA DE LA PREGUNTA
// ---------------------------------------------------------------------------------------------------------------

// El alto del teclado, desde visualViewport: con el teclado encima de la ventana -sin redimensionar-, la tarjeta sube
// lo que él tapa. Si la ventana se achica, da 0 y la tarjeta queda abajo de la ventana, que ya está sobre el teclado.
export function useAltoTeclado(): number {
  const [alto, setAlto] = useState(0)
  useEffect(() => {
    const vv: any = typeof window !== 'undefined' ? (window as any).visualViewport : null
    if (!vv) return
    const medir = () => setAlto(Math.max(0, Math.round(window.innerHeight - (vv.height + vv.offsetTop))))
    medir()
    vv.addEventListener('resize', medir)
    vv.addEventListener('scroll', medir)
    return () => {
      vv.removeEventListener('resize', medir)
      vv.removeEventListener('scroll', medir)
    }
  }, [])
  return alto
}

export function TarjetaPregunta({
  estado,
  idioma,
  altoTeclado,
  onBorrador,
  onSiguiente,
  onSaltar,
  refTarjeta
}: {
  estado: EstadoAyuda
  idioma: IdiomaApp
  altoTeclado: number
  onBorrador: (texto: string) => void
  onSiguiente: () => void
  onSaltar: () => void
  refTarjeta?: React.Ref<HTMLDivElement>
}) {
  useTextos()
  const pregunta = TEXTOS_IDEAS[idioma][estado.idea].preguntas[estado.paso]
  const refCampo = useRef<HTMLTextAreaElement | null>(null)

  // El campo crece de 50 a 74 px -dos renglones- y desde ahí se desliza hacia arriba con el cursor a la vista. Nunca
  // corre el texto de lado: es un textarea que parte las palabras en renglones.
  useLayoutEffect(() => {
    const c = refCampo.current
    if (!c) return
    c.style.height = 'auto'
    const alto = Math.min(74, Math.max(50, c.scrollHeight))
    c.style.height = alto + 'px'
    if (c.scrollHeight > alto) c.scrollTop = c.scrollHeight
  }, [estado.borrador, estado.paso])

  // Al cambiar de pregunta, el foco sigue en el campo: el teclado no baja entre una y otra.
  useEffect(() => {
    const c = refCampo.current
    if (!c) return
    c.focus()
    const fin = c.value.length
    try { c.setSelectionRange(fin, fin) } catch (e) { /* algunos teclados no lo permiten: el cursor queda donde está */ }
  }, [estado.paso])

  return (
    <div
      ref={refTarjeta}
      className="ayuda-pregunta"
      data-testid="ayuda-pregunta"
      style={{ bottom: `calc(${altoTeclado}px + var(--aire-2) + ${altoTeclado > 0 ? '0px' : 'env(safe-area-inset-bottom, 0px)'})` }}
    >
      <Brillo lugar="ayuda" />
      <div className="ayuda-pregunta-arriba">
        <div className="ayuda-barras" role="progressbar" aria-valuemin={1} aria-valuemax={4} aria-valuenow={estado.paso + 1}>
          {[0, 1, 2, 3].map((k) => (
            <span key={k} className={`ayuda-barra${k < estado.paso ? ' ayuda-barra-hecha' : k === estado.paso ? ' ayuda-barra-actual' : ''}`} />
          ))}
        </div>
        <button type="button" className="ayuda-saltar" data-testid="ayuda-saltar" onClick={onSaltar}>
          {t('ayudaSaltar')}
        </button>
      </div>
      <label className="ayuda-pregunta-texto" htmlFor="ayuda-campo">{pregunta.pregunta}</label>
      <div className="ayuda-pregunta-fila">
        <textarea
          id="ayuda-campo"
          ref={refCampo}
          className="ayuda-campo"
          data-testid="ayuda-campo"
          rows={1}
          value={estado.borrador}
          placeholder={pregunta.ejemplo}
          // Sin mayúscula automática, salvo en el nombre.
          autoCapitalize={estado.idea === 'presentarme' && estado.paso === 0 ? 'words' : 'none'}
          enterKeyHint="next"
          onChange={(e) => onBorrador(e.target.value.replace(/\n/g, ' '))}
          onKeyDown={(e) => {
            // «Siguiente» del teclado hace lo mismo que la flecha.
            if (e.key === 'Enter') {
              e.preventDefault()
              onSiguiente()
            }
          }}
        />
        <button type="button" className="ayuda-flecha" data-testid="ayuda-flecha" aria-label={t('ayudaSiguiente')} onClick={onSiguiente}>
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </div>
  )
}

// La barra de arriba recogida: la flecha de volver y el título a su lado. Al terminar, todo vuelve.
export function CabeceraAyuda({ titulo, onVolver }: { titulo: string; onVolver: () => void }) {
  useTextos()
  return (
    <div className="ayuda-cabecera" data-testid="ayuda-cabecera">
      <button type="button" className="ayuda-volver" data-testid="ayuda-volver" aria-label={t('volver')} onClick={onVolver}>
        <IconoAtras tamano={22} />
      </button>
      <span className="ayuda-cabecera-titulo texto-display">{titulo}</span>
    </div>
  )
}
