// MARCA DE GUÍA -tarea 105, PASO 2, 06-10-2026-. Portal a document.body + position fixed,
// como el menú de guiones de BibliotecaView -tarea 102-. Posición con colocarMenu: abajo si
// cabe, arriba si no, dentro de la zona segura. Sin título: solo el texto + «Entendido».
// No se cierra sola por tiempo.
//
// -como-las-mejores, bloque A, 21-12-2026- EL GLOBO. La marca pasa a ser un globo oscuro, casi opaco, de esquinas de 16, con una
// punta que apunta al control y una o dos líneas de texto: sin mano y sin «Entendido». Se cierra al tocarlo y ese
// toque la deja vista para siempre -onCerrar('entendido'), el mismo motivo que daba el botón-. Tocar afuera sigue
// cerrándola sin gastarla. Entra con --resorte-rapido-efectos. La misma pieza sirve a todas las pistas: recuadro,
// palma, idioma, subtítulos y las de mantener apretado -marcasGuia.ts-. conMano y tipoMano se aceptan todavía para
// no tocar a quien las pasa, pero ya no dibujan nada.
//
// -pistas una vez, 21-12-2026- Tocar afuera ya no la deja pendiente: la pista quedó vista al abrirse
// -abrirMarcaSiCorresponde-. El globo se cierra al tocarlo, al tocar afuera o al salir de la pantalla, y no vuelve.
// Los dos motivos siguen llegando a onCerrar por si alguien los necesita, pero ninguno gasta nada.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { bordesSeguros, colocarMenu } from '../lib/bordesSeguros'
import { movimientoApagado, MS_CHICO, CURVA_ENTRA } from './movimiento'
import { t, useTextos } from '../textos'

export type MarcaGuiaProps = {
  // El control al que apunta. Si no está en el DOM, no se dibuja.
  anclaEl: HTMLElement | null
  texto: string
  // Id del párrafo de la marca: el control anclado lo pone en aria-describedby.
  idDescripcion: string
  // 'entendido' gasta la marca; 'afuera' solo la cierra (no forever). Recuadro/palma no vuelven hasta reelegir / reencender.
  // -pistas una vez, 21-12-2026- Los dos solo la cierran: se gastó al abrirse.
  onCerrar: (motivo: 'entendido' | 'afuera') => void
  // Mano de línea limpia solo en la marca del recuadro; si no queda refinada se omite.
  conMano?: boolean
  tipoMano?: 'recuadro' | 'palma'
  alinear?: 'derecha' | 'izquierda'
  // data-testid de la burbuja.
  testid?: string
}

export function MarcaGuia({
  anclaEl,
  texto,
  idDescripcion,
  onCerrar,
  conMano = false,
  tipoMano,
  alinear = 'derecha',
  testid = 'marca-guia'
}: MarcaGuiaProps) {
  useTextos()
  const refBurbuja = useRef<HTMLDivElement | null>(null)
  // -como-las-mejores, bloque A, 21-12-2026- flecha: dónde cae la punta, en px desde el borde izquierdo del globo -el centro del control-.
  // Antes: const [pos, setPos] = useState<{ top: number; left: number; arriba: boolean } | null>(null)
  const [pos, setPos] = useState<{ top: number; left: number; arriba: boolean; flecha: number } | null>(null)
  const onCerrarRef = useRef(onCerrar)
  onCerrarRef.current = onCerrar

  useLayoutEffect(() => {
    if (!anclaEl) {
      setPos(null)
      return
    }
    function colocar() {
      const burbuja = refBurbuja.current
      if (!anclaEl || !burbuja) return
      const r = anclaEl.getBoundingClientRect()
      const c = colocarMenu(
        { top: r.top, bottom: r.bottom, left: r.left, right: r.right },
        { alto: burbuja.offsetHeight, ancho: burbuja.offsetWidth },
        { alto: window.innerHeight, ancho: window.innerWidth },
        bordesSeguros(),
        alinear
      )
      // -como-las-mejores, bloque A, 21-12-2026- La punta mide 8: el globo se aparta 8 más del control y la punta cae sobre su centro,
      // sin salirse de las esquinas redondeadas. Antes: setPos({ top: c.top, left: c.left, arriba: c.arriba })
      // Como la lámina aprobada: el globo se centra bajo -o sobre- el control, a 16 de los bordes, y se aparta 12.
      const ancho = burbuja.offsetWidth
      const cx = r.left + r.width / 2
      const left = Math.max(16, Math.min(cx - ancho / 2, window.innerWidth - 16 - ancho))
      const flecha = Math.max(20, Math.min(ancho - 20, cx - left))
      setPos({ top: c.arriba ? c.top - 8 : c.top + 8, left, arriba: c.arriba, flecha })
    }
    colocar()
    const id = requestAnimationFrame(colocar)
    window.addEventListener('resize', colocar)
    window.addEventListener('scroll', colocar, true)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('resize', colocar)
      window.removeEventListener('scroll', colocar, true)
    }
  }, [anclaEl, alinear, texto, conMano])

  // Tocar afuera -ni la burbuja ni el ancla- cierra sin gastar. El ancla se deja pasar: usarlo
  // cuenta como cierre con vista -lo marca quien cablea al usar el control-.
  // -pistas una vez, 21-12-2026- Ya no «sin gastar»: la pista se gastó al abrirse. Tocar afuera solo la cierra.
  // Antes: onCerrar() sin motivo; el padre marcaba vista también al tocar afuera.
  // -cuadro pequeño, 0.1, 22-12-2026- Tocar el ancla también cierra el globo: tocar Leer con «Mantén apretado Leer…» a
  // la vista abría la lectura y el globo se quedaba encima -prueba 886-. El toque sigue su camino al control como
  // antes -aquí solo se escucha, no se detiene nada-: un toque lee, mantener apretado graba. Cuenta como 'afuera': la
  // pista ya se gastó al abrirse. Vale para todas las pistas con globo.
  // Antes: if (anclaEl && anclaEl.contains(t)) return
  useEffect(() => {
    function fuera(e: Event) {
      const t = e.target as Node | null
      if (!t) return
      if (refBurbuja.current && refBurbuja.current.contains(t)) return
      onCerrarRef.current('afuera')
    }
    // pointerdown: llega antes que el click del control. Antes: «el ancla se excluye arriba».
    document.addEventListener('pointerdown', fuera, true)
    return () => document.removeEventListener('pointerdown', fuera, true)
  }, [anclaEl])

  if (!anclaEl || typeof document === 'undefined') return null

  // -como-las-mejores, bloque A, 21-12-2026- Entra con el resorte rápido de efectos. Antes:
  // const animacion = movimientoApagado()
  //   ? 'none'
  //   : `marcaGuiaEntra ${MS_CHICO}ms ${CURVA_ENTRA} forwards`
  void MS_CHICO
  void CURVA_ENTRA
  const animacion = movimientoApagado()
    ? 'none'
    : 'marcaGuiaGlobo var(--ms-resorte-rapido-efectos, 150ms) var(--resorte-rapido-efectos, cubic-bezier(0.31, 0.94, 0.34, 1)) forwards'

  return createPortal(
    <>
      {/* Anuncio educado al aparecer -nunca assertive-. Región siempre montada: Android/Chrome
          avisan los cambios de una región que ya existía -mismo patrón que AvisoBreve-. */}
      <div role="status" aria-live="polite" className="solo-lector" data-testid="marca-guia-anuncio">
        {texto}
      </div>
      <div
        ref={refBurbuja}
        data-testid={testid}
        className={`marca-guia${pos?.arriba ? ' marca-guia-arriba' : ' marca-guia-abajo'}`}
        style={{
          position: 'fixed',
          top: pos?.top ?? -9999,
          left: pos?.left ?? 0,
          animation: animacion,
          visibility: pos ? 'visible' : 'hidden'
        }}
        // -como-las-mejores, bloque A, 21-12-2026- Tocar el globo lo cierra y lo deja visto -reemplaza al «Entendido»-. Antes:
        // onClick={(e) => e.stopPropagation()}
        role="button"
        tabIndex={0}
        aria-describedby={idDescripcion}
        onClick={(e) => {
          e.stopPropagation()
          onCerrarRef.current('entendido')
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onCerrarRef.current('entendido')
          }
        }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="marca-guia-flecha" aria-hidden="true" style={{ left: (pos?.flecha ?? 20) - 7 }} />
        {/* El primer renglón en negrita y el segundo más apagado, como la lámina aprobada. */}
        <p id={idDescripcion} className="marca-guia-texto">
          {texto.split('\n').map((renglon, i) => (
            <span key={i} className={i === 0 ? 'marca-guia-l1' : 'marca-guia-l2'}>{renglon}</span>
          ))}
        </p>
        {/* Antes -hasta el 21-12-2026-: el cuerpo con la mano y el botón «Entendido».
        <div className="marca-guia-cuerpo">
          {conMano && <ManoAnimada tipo={tipoMano ?? 'recuadro'} className="marca-guia-mano" />}
          <p id={idDescripcion} className="marca-guia-texto">
            {texto}
          </p>
        </div>
        <button
          type="button"
          className="boton-texto-ficha marca-guia-entendido"
          data-testid="marca-guia-entendido"
          onClick={() => onCerrarRef.current('entendido')}
        >
          {t('entendido')}
        </button>
        */}
      </div>
    </>,
    document.body
  )
}

// Antes -ManoArrastre, dibujo a mano con trazo 1.6-:
// Mano de línea limpia al lado del texto del recuadro -peso de trazo tipo iconos Sigo, 1.6-.
// Si no convence en dispositivo se puede omitir pasando conMano={false}.
// function ManoArrastre({ className }: { className?: string }) {
//   return (
//     <svg className={className} width={40} height={44} viewBox="0 0 40 44" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
//       {/* Palma */}
//       <ellipse cx="22" cy="22" rx="9" ry="10" />
//       {/* Dedos */}
//       <path d="M16 20 V8" />
//       <path d="M20 19 V5" />
//       <path d="M24 19 V6" />
//       <path d="M28 20 V10" />
//       {/* Pulgar */}
//       <path d="M14 24 L6 18" />
//       {/* Flecha de arrastre hacia abajo-izquierda */}
//       <path d="M14 34 L4 42" />
//       <path d="M4 42 L12 41" />
//       <path d="M4 42 L5 34" />
//     </svg>
//   )
// }
// -guia-sigo- Manos animadas de Material Symbols, Apache 2.0.
// pan_tool: https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/pan_tool/default/24px.svg
// front_hand: https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/front_hand/default/24px.svg
function ManoAnimada({ tipo, className }: { tipo: 'recuadro' | 'palma'; className?: string }) {
  const [quieta, setQuieta] = React.useState(false)
  React.useEffect(() => {
    const alTocar = () => setQuieta(true)
    window.addEventListener('pointerdown', alTocar)
    return () => window.removeEventListener('pointerdown', alTocar)
  }, [])
  const reducido = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const clase = `mano-animada mano-${tipo}${quieta || reducido ? ' quieta' : ''}`
  const path = tipo === 'recuadro'
    ? 'M402-40q-30 0-56-13.5T303-92L48-465l24-23q19-19 45-22t47 12l116 81v-383q0-17 11.5-28.5T320-840q17 0 28.5 11.5T360-800v537L212-367l157 229q5 8 14 13t19 5h278q33 0 56.5-23.5T760-200v-560q0-17 11.5-28.5T800-800q17 0 28.5 11.5T840-760v560q0 66-47 113T680-40H402Zm38-440v-400q0-17 11.5-28.5T480-920q17 0 28.5 11.5T520-880v400h-80Zm160 0v-360q0-17 11.5-28.5T640-880q17 0 28.5 11.5T680-840v360h-80ZM486-300Z'
    : 'M480-480v-400q0-17 11.5-28.5T520-920q17 0 28.5 11.5T560-880v400h-80Zm-160 0v-360q0-17 11.5-28.5T360-880q17 0 28.5 11.5T400-840v360h-80ZM500-40q-142 0-241-99t-99-241v-380q0-17 11.5-28.5T200-800q17 0 28.5 11.5T240-760v380q0 109 75.5 184.5T500-120q109 0 184.5-75.5T760-380v-140q-17 0-28.5 11.5T720-480v160H600q-33 0-56.5 23.5T520-240v40h-80v-40q0-66 47-113t113-47h40v-400q0-17 11.5-28.5T680-840q17 0 28.5 11.5T720-800v207q10-3 19.5-5t20.5-2h80v220q0 142-99 241T500-40Zm40-320Z'
  return (
    <svg className={`${className ?? ''} ${clase}`} width={40} height={44} viewBox="0 -960 960 960" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

export default MarcaGuia
