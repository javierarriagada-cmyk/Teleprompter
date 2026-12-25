// LA PREGUNTA ANTES DE GUARDAR EL CUARTO VIDEO -tres videos sin marca, 25-12-2026-. Cuando ya no quedan videos sin
// marca -videosSinMarca.ts-, se pregunta ANTES de guardar: «Guardar con marca» o «Probar Sigo+». La misma forma, clases
// y foco de DialogoLimiteGratis, pero sin useCerrarAfuera: ese cierra al apoyar el dedo y el toque que sigue caería en
// el botón de abajo -Borrar, por ejemplo-. Aquí se cierra con el onClick de la capa y con Escape.
//
// Dónde se dibuja: la pantalla del video va en z-index 400 y con data-tema="oscuro"; los diálogos de siempre van en 300.
// Este va con createPortal a document.body, entre la pantalla del video y los avisos -999-, con el tema de la app: en
// claro sale blanco. React sube los eventos también por el portal: la capa los para todos, para que ningún toque llegue
// a la pantalla del video.
//
// Lo que pasa al elegir lo decide ReproductorGrabacion: aquí solo se muestra y se avisa.
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { t, useTextos } from '../textos'
import { ofertaTraePruebaGratis } from '../lib/suscripcion'

interface DialogoMarcaProps {
  // Cuántos videos sin marca había -el límite vigente-: con 1 se usa marcaTextoUno.
  limite: number
  // Probar Sigo+ está esperando la oferta: los dos botones no responden y el lleno dice marcaConfirmando.
  esperando: boolean
  // Pagó y el derecho no se confirmó: «Guardar con marca» no responde mientras esta pregunta siga abierta.
  porConfirmar: boolean
  onGuardarConMarca: () => void
  onProbar: () => void
  // Tocar afuera o Escape -el atrás de Android lo lleva ReproductorGrabacion-.
  onCerrar: () => void
}

function parar(e: React.SyntheticEvent) {
  e.stopPropagation()
}

export function DialogoMarca({ limite, esperando, porConfirmar, onGuardarConMarca, onProbar, onCerrar }: DialogoMarcaProps) {
  useTextos()
  const [conPrueba, setConPrueba] = useState(false)
  useEffect(() => {
    let vigente = true
    ofertaTraePruebaGratis()
      .then((r) => { if (vigente) setConPrueba(r === true) })
      .catch((e) => console.warn('[DialogoMarca] no se supo si hay prueba gratis:', e))
    return () => { vigente = false }
  }, [])
  // El foco, como en DialogoLimiteGratis: al título al abrir y de vuelta adonde estaba al cerrar.
  const tituloRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const elPrevio = document.activeElement as HTMLElement | null
    if (tituloRef.current) tituloRef.current.focus({ preventScroll: true })
    return () => {
      if (elPrevio && typeof elPrevio.focus === 'function' && document.body.contains(elPrevio)) {
        elPrevio.focus({ preventScroll: true })
      }
    }
  }, [])
  // Escape cierra -quien llama decide si se puede mientras espera-.
  const cerrarRef = useRef(onCerrar)
  cerrarRef.current = onCerrar
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrarRef.current()
    }
    document.addEventListener('keydown', alTeclear)
    return () => document.removeEventListener('keydown', alTeclear)
  }, [])

  const titulo = t('marcaTitulo')
  const texto = limite === 1 ? t('marcaTextoUno') : t('marcaTexto', { n: limite })
  const lleno = esperando ? t('marcaConfirmando') : conPrueba ? t('marcaProbar') : t('avisoLimiteVerSigoMas')
  const capa = (
    <div
      className="capa-dialogo-microfono capa-dialogo-marca"
      data-testid="capa-dialogo-marca"
      onClick={(e) => {
        e.stopPropagation()
        onCerrar()
      }}
      onPointerDown={parar}
      onPointerUp={parar}
      onMouseDown={parar}
      onMouseUp={parar}
      onTouchStart={parar}
      onTouchEnd={parar}
      onKeyDown={parar}
    >
      <div
        className="dialogo-ajustes dialogo-marca"
        data-testid="dialogo-marca"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        aria-busy={esperando}
        onClick={parar}
      >
        <h3 ref={tituloRef} tabIndex={-1} className="dialogo-ajustes-titulo">{titulo}</h3>
        <p className="texto-dialogo">{texto}</p>
        {conPrueba && <p className="texto-dialogo linea-prueba-marca" data-testid="linea-prueba-marca">{t('marcaPrueba')}</p>}
        <div className="botones-dialogo botones-dialogo-marca">
          <button
            type="button"
            className="boton-dialogo"
            data-testid="btn-marca-guardar"
            disabled={esperando || porConfirmar}
            onClick={() => { if (!esperando && !porConfirmar) onGuardarConMarca() }}
          >
            {t('marcaGuardarCon')}
          </button>
          <button
            type="button"
            className="boton-dialogo lleno"
            data-testid="btn-marca-probar"
            disabled={esperando}
            aria-busy={esperando}
            onClick={() => { if (!esperando) onProbar() }}
          >
            {lleno}
          </button>
        </div>
      </div>
    </div>
  )
  if (typeof document === 'undefined' || !document.body) return capa
  return createPortal(capa, document.body)
}
