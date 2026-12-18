import React, { useState } from 'react'
// Antes -hasta 2026-10-10, cuarta vuelta-:
// import React, { useRef, useState } from 'react'
// import { IconoCerrar, IconoSubtitulos, IconoVoltear } from './IconosApp'
// import {
//   AjustesLectura, FilaAjuste, MenuAdjuntoAjustes, CheckMenu, MuestraLectura, FilasLectura, FilasPantalla,
//   MenuLectura, esMenuLectura, useAnclasLectura
// } from './FilasAjustesLectura'
// import { hayCalidad } from './FichasListo'
// import { ESTILOS_SUBTITULO, EstiloSubtitulo, estiloSubtituloGuardado, guardarEstiloSubtitulo } from '../lib/subtitulos'
// import type { ClaveTexto } from '../textos'
// import { CURVA_RESORTE, MS_CHICO, movimientoApagado } from './movimiento'
// Cuarta vuelta: el panel de Ajustes de la toma, sus filas y sus menús viven en PanelAjustes.tsx -un solo
// panel para toda la app-; el dock lo monta adentro.
import { IconoVoltear } from './IconosApp'
// -tarea 106- La ficha del modo de lectura: Con la voz o Velocidad fija.
import { FichaModoLectura } from './ControlesVelocidad'
import type { AjustesLectura } from './FilasAjustesLectura'
import { PanelAjustes } from './PanelAjustes'
import { t, useTextos } from '../textos'
// Antes: import { movimientoApagado, CURVA_RESORTE } from './movimiento'
import { movimientoApagado, CURVA_RESORTE, MS_CHICO } from './movimiento'
// -momento heroe, 18-12-2026- La fase de salida del dock.
import type { FaseAparecer } from '../hooks/useAparecer'

// GRABAR EN LISTO: UN SOLO DOCK DE VIDRIO -ajustes de pantallas, 10-10-2026, boceto 5-.
//
// Solo con el teléfono de pie y en Grabar. Todo lo que se toca antes de grabar vive en un solo panel
// abajo, translúcido: fondo oscuro al 62 %, el fondo desenfocado detrás -backdrop-filter- y un borde
// fino. Las medidas y los colores viven en styles-ajustes.css -.dock-listo-.
//
// Cerrado: arriba las fichas -FichasListo con enDock-; abajo Voltear, Grabar y lo que dura el guion.
// Abierto -el engranaje de las fichas-: el mismo dock crece hacia arriba con el panel de Ajustes de la
// toma. No es una hoja modal: no oscurece la pantalla, y tocar afuera o la X lo cierra. La fila de
// abajo sigue a la vista; tocar Grabar cierra el panel y arranca.
//
// Las filas de LECTURA y PANTALLA, sus menús y la línea de muestra son las de PantallaAjustes
// -FilasAjustesLectura.tsx-. VIDEO -Calidad y Subtítulos- existe solo aquí.
//
// -cuarta vuelta, 10-10-2026- El panel es PanelAjustes, el mismo de la portada, el editor y la ficha Más:
// en Grabar con Lectura, Video y Pantalla; en Leer -que ahora también tiene dock- con Lectura y Pantalla.
// En Leer abajo va el play de hoy al centro, nada a la izquierda y lo que dura a la derecha.

// Antes -hasta 2026-10-10, cuarta vuelta-: CLAVE_SUBTITULO y
// type MenuDock = 'letra' | 'tipo' | 'ancho' | 'colores' | 'calidad' | 'subtitulos' | null
// vivían aquí. Se mudaron a PanelAjustes.tsx con la sección Video.

// -guardando, 18-10-2026- tamano: el aviso de «Guardando la toma…» -App.tsx- lo usa más grande, al centro
// de la pantalla. El espacio hasta el texto crece con él. Sin tamano queda como siempre: 12 y 8.
// Antes: export function IndicadorCargaExpressive() { ... width: 12, height: 12, marginRight: 8,
export function IndicadorCargaExpressive({ tamano = 12 }: { tamano?: number } = {}) {
  const animar = !movimientoApagado()
  return (
    <span
      data-testid="indicador-carga-expressive"
      aria-hidden="true"
      style={{
        display: 'inline-block',
        flexShrink: 0,
        width: tamano,
        height: tamano,
        marginRight: Math.round(tamano * 2 / 3),
        verticalAlign: 'middle',
        backgroundColor: 'currentColor',
        borderRadius: animar ? '50%' : '3px',
        animation: animar
          // La silueta cambia con el resorte de la app -CURVA_RESORTE, movimiento.tsx-, el mismo de
          // Grabar y Play. Antes: 'girarCargaM3 2s linear infinite, siluetaCargaM3 3s cubic-bezier(.34, 1.3, .64, 1) infinite'
          ? `girarCargaM3 2s linear infinite, siluetaCargaM3 3s ${CURVA_RESORTE} infinite`
          : 'none'
      }}
    />
  )
}

// El visor comparte un solo indicador para sus cuatro botones, sin cambiar el guardado.
// La caja de 26 conserva el lugar del ícono. El círculo ya está montado antes del primer
// porcentaje para que el arco y la pista aparezcan sin salto al dejar la carga Expressive.
export function IndicadorGuardado({ avance }: { avance: number | null }) {
  const mascara = `avance-guardado-${React.useId().replace(/:/g, '')}`
  const animar = !movimientoApagado()
  const porcentaje = Math.round(avance ?? 0)
  const arco = {
    strokeDashoffset: 100 - porcentaje,
    transition: animar ? `stroke-dashoffset ${MS_CHICO}ms ${CURVA_RESORTE}` : 'none'
  }
  return (
    <span className="indicador-guardado" data-testid="indicador-guardado" data-estado={avance === null ? 'carga' : 'determinado'} aria-hidden="true">
      {avance === null && <IndicadorCargaExpressive tamano={26} />}
      <svg
        className="indicador-guardado-circulo"
        viewBox="0 0 26 26"
        data-testid="circulo-avance-guardado"
        data-avance={avance === null ? undefined : porcentaje}
        aria-hidden="true"
        focusable="false"
        style={{ opacity: avance === null ? 0 : 1, transition: animar ? `opacity ${MS_CHICO}ms ${CURVA_RESORTE}` : 'none' }}
      >
        <defs>
          {/* Blanco y negro solo operan la máscara: dejan ver el video en el hueco de 1,
              sin añadir colores visibles ni pintar un fondo falso sobre él. */}
          <mask id={mascara} maskUnits="userSpaceOnUse" x="0" y="0" width="26" height="26">
            <rect width="26" height="26" fill="white" />
            <circle cx="13" cy="13" r="10.5" fill="none" stroke="black" strokeWidth="4.5" pathLength="100" strokeDasharray="100" strokeLinecap="round" transform="rotate(-90 13 13)" style={{ ...arco, opacity: porcentaje > 0 ? 1 : 0 }} />
          </mask>
        </defs>
        <circle className="indicador-guardado-pista" cx="13" cy="13" r="10.5" mask={`url(#${mascara})`} />
        <circle className="indicador-guardado-arco" cx="13" cy="13" r="10.5" pathLength="100" strokeDasharray="100" transform="rotate(-90 13 13)" style={{ ...arco, opacity: porcentaje > 0 ? 1 : 0 }} />
      </svg>
    </span>
  )
}

export function DockListo({
  fichas,
  botonGrabar,
  onVoltear,
  conVoltear,
  duracion,
  mostrarDuracion,
  preparandoVoz = null,
  ajustesLectura,
  conCamara,
  calidadVideo,
  setCalidadVideo,
  calidadesSoportadas,
  minutosDisponibles,
  estabilizar,
  setEstabilizar,
  soportaEstabilizacion,
  oculto = false,
  encabezado,
  fase = 'visible',
  enMarcha = false
}: {
  // Las fichas de la fila de arriba: FichasListo con enDock, que llama a abrirAjustes con el engranaje.
  fichas: (abrirAjustes: () => void) => React.ReactNode
  // El botón de Grabar de hoy -btn-empezar-toma-, el mismo de siempre.
  botonGrabar: React.ReactNode
  onVoltear?: () => void
  // Voltear aparece con la misma condición que el Voltear del panel de la cámara.
  conVoltear: boolean
  // Lo que dura el guion, con la misma estimación del editor -duracionDeLecturaReloj-.
  duracion: string
  mostrarDuracion: boolean
  // -ajustes de pantallas, segunda vuelta, 10-10-2026- Mientras baja la voz -fracción 0..1-, el lugar de
  // la duración dice «Preparando la voz…» con el porcentaje; al terminar -null- vuelve la duración.
  // Como la pastilla de hoy, sale aunque Mostrar tiempo esté apagado.
  preparandoVoz?: number | null
  ajustesLectura: AjustesLectura
  conCamara: boolean
  calidadVideo: string
  setCalidadVideo?: (q: string) => void
  calidadesSoportadas: string[]
  minutosDisponibles: number | null
  estabilizar?: boolean
  setEstabilizar?: (v: boolean) => void
  soportaEstabilizacion?: boolean
  // Mientras se arrastra el recuadro el dock no se ve, como hoy las fichas y el círculo.
  oculto?: boolean
  // PROTOTIPO DE LA VENTANA FLOTANTE, 09-11-2026: el selector «Ventana flotante», arriba de las fichas -boceto A-.
  // Antes: no existía.
  encabezado?: React.ReactNode
  // -momento heroe, 18-12-2026- La fase del dock -useAparecer, TeleprompterView-: 'saliendo' al empezar la toma, baja
  // 16 y se apaga en 200 ms -.dock-listo.saliendo, styles-ajustes.css-. Antes: no existia; se desmontaba de golpe.
  fase?: FaseAparecer
  // -momento heroe- El boton de empezar esta en marcha -cuadrado redondeado-: el brillo del lugar toma su forma.
  enMarcha?: boolean
}) {
  useTextos()
  const [abierto, setAbierto] = useState(false)
  // Antes -hasta 2026-10-10, cuarta vuelta-: const [menu, setMenu] = useState<MenuDock>(null), las anclas
  // -useAnclasLectura, anclaCalidad, anclaSubtitulos-, estiloSub y mostrarCalidad. Viven en PanelAjustes.
  // Donde PanelAjustes pone sus menús: al lado del dock, afuera del vidrio.
  const [hostMenus, setHostMenus] = useState<HTMLDivElement | null>(null)
  const animar = !movimientoApagado()

  function cerrar() {
    // Antes -hasta 2026-10-10, cuarta vuelta-: setMenu(null) -el menú abierto se va con el panel-.
    setAbierto(false)
  }

  // Antes -hasta 2026-10-10, cuarta vuelta-:
  // function alternarMenu(m: Exclude<MenuDock, null>) {
  //   setMenu(menu === m ? null : m)
  // }

  return (
    <>
      {/* Tocar afuera cierra el panel. Transparente: no oscurece la pantalla. */}
      {abierto && !oculto && (
        <button
          type="button"
          className="capa-dock-ajustes"
          data-testid="capa-dock-ajustes"
          aria-label={t('cerrar')}
          onClick={(e) => {
            e.stopPropagation()
            cerrar()
          }}
        />
      )}
      <div
        // -momento heroe, 18-12-2026- saliendo: al empezar. Antes: className={`dock-listo${abierto ? ' abierto' : ''}`}
        className={`dock-listo${abierto ? ' abierto' : ''}${fase === 'saliendo' ? ' saliendo' : ''}`}
        data-fase={fase ?? 'visible'}
        data-testid="dock-listo"
        data-abierto={abierto ? 'si' : 'no'}
        // El dock es oscuro siempre -fondo al 62 %-: adentro manda el tema oscuro, también con la
        // pareja blanca.
        data-tema="oscuro"
        style={oculto ? { display: 'none' } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        {abierto ? (
          // Antes -hasta 2026-10-10, cuarta vuelta-: el panel estaba escrito aquí -dock-panel-ajustes con
          // panel-ajustes-toma, el título tituloAjustesToma, btn-cerrar-ajustes-toma, MuestraLectura y en
          // dock-panel-cuerpo LECTURA -FilasLectura-, VIDEO -fila-calidad con hayCalidad, fila-subtitulos- y
          // PANTALLA -FilasPantalla-, con la animación dock-crece-. Es PanelAjustes, sin cambios de marcado.
          <PanelAjustes
            origen={conCamara ? 'grabar' : 'leer'}
            ajustesLectura={ajustesLectura}
            video={{ conCamara, calidadVideo, setCalidadVideo, calidadesSoportadas, minutosDisponibles, estabilizar, setEstabilizar, soportaEstabilizacion }}
            onCerrar={cerrar}
            hostMenus={hostMenus}
            animar={animar}
          />
        ) : (
          // -tarea 106, lamina 5- En Grabar la ficha del modo va en su propia linea arriba de las fichas:
          // junto a Voltear no cabe.
          // Antes: fichas(() => setAbierto(true))
          <>
            {encabezado}
            {conVoltear && <div className="linea-modo-lectura"><FichaModoLectura variante="enLinea" /></div>}
            {fichas(() => setAbierto(true))}
          </>
        )}

        <div className="dock-fila-abajo">
          <div className="dock-lugar-voltear">
            {/* -tarea 106, lamina 4- En Leer, abajo a la izquierda: la ficha del modo con «sigue tu voz»
                o la barra chica debajo. */}
            {!conVoltear && <FichaModoLectura variante="abajo" />}
            {conVoltear && (
              <button
                type="button"
                className="dock-voltear"
                data-testid="btn-voltear-listo"
                aria-label={t('voltearCamara')}
                onClick={(e) => {
                  e.stopPropagation()
                  onVoltear?.()
                }}
              >
                <span className="dock-voltear-circulo" aria-hidden="true"><IconoVoltear tamano={20} /></span>
                <span className="dock-rotulo-chico">{t('voltear')}</span>
              </button>
            )}
          </div>
          {/* Grabar: el botón de hoy, con un brillo rojo suave alrededor. Con el panel abierto, tocarlo
              lo cierra y arranca -el toque llega igual al botón-. */}
          {/* -cuarta vuelta- En Leer el lugar es el mismo, sin el brillo rojo: el rojo es de grabar.
              Antes: <div className="dock-lugar-grabar" onClickCapture={cerrar}> */}
          {/* -momento heroe, 18-12-2026- en-marcha: el brillo toma el radio del boton en marcha -sin :has()-.
              Antes: <div className={`dock-lugar-grabar${conCamara ? '' : ' sin-brillo'}`} onClickCapture={cerrar}> */}
          <div className={`dock-lugar-grabar${conCamara ? '' : ' sin-brillo'}${enMarcha ? ' en-marcha' : ''}`} onClickCapture={cerrar}>
            {botonGrabar}
          </div>
          <div className="dock-lugar-duracion" data-testid="dock-duracion">
            {/* -ajustes de pantallas, segunda vuelta- Antes, solo: {mostrarDuracion && ( ...la duración... )} */}
            {preparandoVoz !== null ? (
              <span
                className="dock-preparando-voz"
                data-testid="dock-preparando-voz"
                aria-label={`${t('preparandoVoz')} ${Math.round(preparandoVoz * 100)} %`}
              >
                {/* Antes:
                <span className="dock-duracion">{Math.round(preparandoVoz * 100)} %</span>
                */}
                <span className="dock-duracion" style={{ display: 'inline-flex', alignItems: 'center' }}>
                  <IndicadorCargaExpressive />
                  <span>{Math.round(preparandoVoz * 100)} %</span>
                </span>
                <span className="dock-rotulo-chico">{t('preparandoVoz')}</span>
              </span>
            ) : mostrarDuracion && (
              <>
                <span className="dock-duracion" data-testid="dock-duracion-valor">{duracion}</span>
                <span className="dock-rotulo-chico">{t('duraAprox')}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Los menús de las filas, afuera del dock -el desenfoque del dock haría que un fixed se colocara
          contra el dock y no contra la pantalla-. En tema oscuro, como el dock.
          Antes -hasta 2026-10-10, cuarta vuelta-: aquí iban, con {abierto && menu && (...)}, MenuLectura, el
          menú de Calidad -dialogo-calidad con btn-calidad-*, linea-minutos-disponibles- y el de Subtítulos
          -dialogo-subtitulos con btn-subtitulo-*-. Los dibuja PanelAjustes, en este mismo lugar. */}
      <div data-tema="oscuro" className="menus-dock" ref={setHostMenus} />
    </>
  )
}
