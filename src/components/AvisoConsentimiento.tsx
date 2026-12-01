import React, { useEffect, useRef, useState } from 'react'
import { t, useTextos } from '../textos'
import { Interruptor } from './Interruptor'
import { interruptoresIniciales, type OrigenAviso } from '../lib/consentimiento'
import { ENLACES_SITIO } from '../lib/enlacesSitio'

// EL AVISO DE CONSENTIMIENTO -orden «Consentimiento en Europa», 01-12-2026, decisiones de Javier-. Sale al abrir
// cuando aplicarConsentimiento lo pide -consentimiento_requerido true y sin respuesta, lib/consentimiento.ts-, y
// desde Ajustes → Acerca de Sigo → «Privacidad y anuncios», directo en la segunda capa. Es un DIÁLOGO, con la forma
// y las clases de DialogoPermiso.tsx y DialogoLimiteGratis.tsx -.capa-dialogo-microfono, .dialogo-ajustes,
// .texto-dialogo, .botones-dialogo, .boton-dialogo-; el componente no escribe tamaños ni colores a mano -T209-.
// A diferencia de ellos, NO se cierra tocando afuera: hay que responder.
//   - Primera capa: título, cuerpo y tres botones. «Rechazar» y «Aceptar» con el mismo tamaño y el mismo peso
//     -.boton-dialogo.par, ninguno lleno-; «Elegir» como texto. Debajo, «Política de privacidad» -la misma URL que la
//     fila de Ajustes- y «Cómo usa Google tus datos» -policies.google.com/technologies/partner-sites, decisión de
//     Javier-.
//   - Segunda capa: dos interruptores -interruptoresIniciales: apagados la primera vez, como quedó la respuesta
//     desde Ajustes-, sus descripciones y «Guardar».
//   - El atrás del sistema lo maneja App -accionDelAtras-: no pasa por aquí.
export const ENLACE_GOOGLE_SOCIOS = 'https://policies.google.com/technologies/partner-sites'

function abrirEnlace(url: string) {
  // Como PanelAjustes: Capacitor manda los enlaces externos al navegador del sistema.
  window.open(url, '_blank')
}

interface AvisoConsentimientoProps {
  origen: OrigenAviso
  onResponder: (medir: boolean, anuncios: boolean) => void
}

export function AvisoConsentimiento({ origen, onResponder }: AvisoConsentimientoProps) {
  const idioma = useTextos()
  const [segunda, setSegunda] = useState(origen === 'ajustes')
  const [eleccion, setEleccion] = useState(() => interruptoresIniciales(origen))
  // Como DialogoPermiso: al abrirse el foco va al título y al cerrarse vuelve a donde estaba.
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
  useEffect(() => {
    if (segunda && tituloRef.current) tituloRef.current.focus({ preventScroll: true })
  }, [segunda])

  const titulo = t('consentimientoTitulo')
  return (
    // Sin onClick en la capa: tocar afuera no cierra.
    <div className="capa-dialogo-microfono" data-testid="capa-aviso-consentimiento">
      <div
        className="dialogo-ajustes"
        data-testid="aviso-consentimiento"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
      >
        <h3 ref={tituloRef} tabIndex={-1} className="dialogo-ajustes-titulo">{titulo}</h3>
        {!segunda ? (
          <>
            <p className="texto-dialogo">{t('consentimientoCuerpo')}</p>
            <div className="botones-dialogo">
              <button type="button" className="boton-dialogo par" data-testid="btn-consentimiento-rechazar" onClick={() => onResponder(false, false)}>
                {t('consentimientoRechazar')}
              </button>
              <button type="button" className="boton-dialogo par" data-testid="btn-consentimiento-aceptar" onClick={() => onResponder(true, true)}>
                {t('consentimientoAceptar')}
              </button>
            </div>
            <div className="botones-dialogo consentimiento-elegir">
              <button type="button" className="boton-dialogo" data-testid="btn-consentimiento-elegir" onClick={() => setSegunda(true)}>
                {t('consentimientoElegir')}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="fila-consentimiento">
              <div className="fila-consentimiento-textos">
                <div className="fila-consentimiento-nombre">{t('consentimientoMedir')}</div>
                <p className="texto-dialogo">{t('consentimientoMedirDetalle')}</p>
              </div>
              <Interruptor
                encendido={eleccion.medir}
                onCambiar={(v) => setEleccion((e) => ({ ...e, medir: v }))}
                etiqueta={t('consentimientoMedir')}
                testid="interruptor-consentimiento-medir"
              />
            </div>
            <div className="fila-consentimiento">
              <div className="fila-consentimiento-textos">
                <div className="fila-consentimiento-nombre">{t('consentimientoAnuncios')}</div>
                <p className="texto-dialogo">{t('consentimientoAnunciosDetalle')}</p>
              </div>
              <Interruptor
                encendido={eleccion.anuncios}
                onCambiar={(v) => setEleccion((e) => ({ ...e, anuncios: v }))}
                etiqueta={t('consentimientoAnuncios')}
                testid="interruptor-consentimiento-anuncios"
              />
            </div>
            <div className="botones-dialogo">
              <button type="button" className="boton-dialogo lleno" data-testid="btn-consentimiento-guardar" onClick={() => onResponder(eleccion.medir, eleccion.anuncios)}>
                {t('consentimientoGuardar')}
              </button>
            </div>
          </>
        )}
        <div className="enlaces-consentimiento">
          <button type="button" className="enlace-consentimiento" data-testid="enlace-consentimiento-privacidad" onClick={() => abrirEnlace(ENLACES_SITIO[idioma].privacidad)}>
            {t('consentimientoPolitica')}
          </button>
          <button type="button" className="enlace-consentimiento" data-testid="enlace-consentimiento-google" onClick={() => abrirEnlace(ENLACE_GOOGLE_SOCIOS)}>
            {t('consentimientoComoUsaGoogle')}
          </button>
        </div>
      </div>
    </div>
  )
}
