// Salio de App.tsx el 29-09-2026, tarea 81: el aviso breve que flota abajo, con su boton de
// accion si lo trae. El estado vive en hooks/useAviso.ts; enLectura es vista === 'lectura'.
import React from 'react'
import { movimientoApagado, MS_CHICO, CURVA_ENTRA } from './movimiento'
import { colorAccionAviso } from '../hooks/useAviso'
import type { AvisoInfo } from '../hooks/useAviso'
import { IconoChevron } from './IconosApp'
import { partirResalteSigo } from '../lib/partirResalteSigo'
// -avisos de guardado, B, 22-12-2026- «Video guardado» tiene su propia forma, dentro de esta misma región.
import { AvisoVideoGuardado } from './AvisoVideoGuardado'
import type { FormaVideoGuardado } from './AvisoVideoGuardado'

interface AvisoBreveProps {
  avisoInfo: AvisoInfo | null
  enLectura: boolean
  cerrarAviso: () => void
  // TELÉFONO DE LADO -tarea 82, 29-09-2026-: dónde empieza y termina la columna de texto entre
  // los rieles, como largos CSS. Con esto el aviso va abajo y centrado en la columna, a 16 más el
  // área segura: en horizontal no hay círculo abajo al centro sobre el que calcularlo.
  columnaHorizontal?: { izquierda: string; derecha: string } | null
  // TABLETA VERTICAL -tarea 83, 30-09-2026-: el aviso va encima del dock, a 16 de su borde, para
  // no taparlo; la altura la pone la hoja -styles-tableta.css, --aviso-tab-v-abajo-.
  sobreDock?: boolean
  // -avisos de guardado, B, 22-12-2026- DÓNDE VA «VIDEO GUARDADO» -lo decide App con lo que hay en pantalla-: sobre el
  // video si el visor está abierto en esa toma, con Compartir en la portada, o donde van los avisos. Y qué hace su
  // Compartir: recibe la toma y la copia guardada del aviso, que ya se cerró. Los demás avisos no lo usan.
  formaGuardado?: FormaVideoGuardado
  textoCompartirGuardado?: string
  alCompartirGuardado?: (guardado: NonNullable<AvisoInfo['guardado']>) => void
  // -tres videos sin marca, 25-12-2026- «Ver Sigo+» de la píldora del último video sin marca.
  alVerSigoGuardado?: () => void
}

// Antes: export function AvisoBreve({ avisoInfo, enLectura, cerrarAviso, columnaHorizontal = null, sobreDock = false }: AvisoBreveProps) {
// -tres videos sin marca, 25-12-2026- Con alVerSigoGuardado. Antes:
// export function AvisoBreve({ avisoInfo, enLectura, cerrarAviso, columnaHorizontal = null, sobreDock = false, formaGuardado = 'comun', textoCompartirGuardado = '', alCompartirGuardado }: AvisoBreveProps) {
export function AvisoBreve({ avisoInfo, enLectura, cerrarAviso, columnaHorizontal = null, sobreDock = false, formaGuardado = 'comun', textoCompartirGuardado = '', alCompartirGuardado, alVerSigoGuardado }: AvisoBreveProps) {
  const enRieles = enLectura && !!columnaHorizontal
  // -mejoras-claridad, 21-10-2026- EL AVISO CON ACCIÓN -«Guion borrado · Deshacer»- EN EL TELÉFONO DE PIE, FUERA DE LA LECTURA:
  // más arriba -encima de los botones y barras de abajo, como pone Material 3 sus avisos, y no pegado al
  // borde-, un poco más grande, y la acción con 48 de alto. Javier: «a veces uno se demora más en
  // encontrarlo que en apretarlo». En la lectura, de lado y sobre el dock sigue como estaba.
  const destacado = !!avisoInfo?.accionTexto && !enLectura && !enRieles && !sobreDock
  // -cobro-visible avisos, 2026-10-28- Caja compartida: minuto 2 ('limite') e invitación marca ('mitad').
  const cajaM3 = avisoInfo?.colocacion === 'limite' || avisoInfo?.colocacion === 'mitad'
  const partesSigo = avisoInfo?.tocable ? partirResalteSigo(avisoInfo.texto) : null
  return (
    /* EL LECTOR DE PANTALLA ANUNCIA EL AVISO -tarea 84, G1, 29-09-2026-. role="status" con
       aria-live="polite": TalkBack lo lee cuando termina lo que estaba diciendo, sin cortar a la
       persona. La región está SIEMPRE montada y el aviso aparece adentro: una región viva que
       nace junto con su texto muchas veces no se anuncia -Android y Chrome solo avisan los
       CAMBIOS de una región que ya existía-. No ocupa lugar: el aviso de adentro es fixed. La
       duración del aviso no cambia -useAviso-. */
    <div role="status" aria-live="polite" data-testid="region-aviso">
      {/* -avisos de guardado, B7, 22-12-2026- «Video guardado» se anuncia aquí, una sola vez, como cualquier aviso: no
          tiene región propia. key: un aviso nuevo empieza su entrada aunque el anterior también fuera «Video guardado». */}
      {avisoInfo && avisoInfo.guardado && (
        <AvisoVideoGuardado
          key={avisoInfo.serie}
          texto={avisoInfo.texto}
          forma={formaGuardado}
          saliendo={!!avisoInfo.saliendo}
          textoCompartir={textoCompartirGuardado}
          // Donde AvisoBreve pone hoy un aviso sin acción -abajo de todo-: las mismas reglas de más abajo.
          lugarComun={{
            bottom: sobreDock
              ? 'calc(var(--aviso-tab-v-abajo) + env(safe-area-inset-bottom, 0px))'
              : enRieles
              ? 'calc(16px + env(safe-area-inset-bottom, 0px))'
              : enLectura
              ? 'calc(var(--circulo-desde-abajo) + 72px + var(--aire-3) + env(safe-area-inset-bottom, 0px))'
              : 'calc(var(--aire-5) + env(safe-area-inset-bottom, 0px))',
            left: enRieles && columnaHorizontal ? columnaHorizontal.izquierda : 0,
            right: enRieles && columnaHorizontal ? columnaHorizontal.derecha : 0
          }}
          onCompartir={() => {
            const guardado = avisoInfo.guardado!
            cerrarAviso()
            if (alCompartirGuardado) alCompartirGuardado(guardado)
          }}
          // -tres videos sin marca- La segunda línea y «Ver Sigo+»: al tocarlo se cierra el aviso y se abre la oferta.
          quedan={avisoInfo.guardado.quedan ?? null}
          onVerSigo={alVerSigoGuardado ? () => {
            cerrarAviso()
            alVerSigoGuardado()
          } : undefined}
        />
      )}
      {/* Toast / Aviso Breve */}
      {/* -avisos de guardado, B- Todos los demás avisos, como siempre. Antes: {avisoInfo && ( */}
      {avisoInfo && !avisoInfo.guardado && (
        <div
          data-testid="aviso-flotante"
          /* -cobro-visible avisos, 2026-10-28- 'limite' y 'mitad': caja M3 medium + elev 1. Antes: cápsula. */
          className={`aviso-breve${cajaM3 ? ' aviso-caja-m3' : ''}`}
          // -portugues-voz, 2026-10-22- El idioma del aviso si no es el de la app -useAviso, idioma-: TalkBack lo lee
          // con la voz de ese idioma. Sin idioma no lleva lang y vale el de la página, como antes.
          lang={avisoInfo.idioma}
          style={{
            position: 'fixed',
            // SOBRE LA BARRA DE ANDROID Y CENTRADO -28-09-2026-. En el moto g86 el aviso quedaba
            // medio tapado por la barra de navegacion -no sumaba el area segura- y corrido a la
            // derecha: se centraba con translateX(-50%), y la animacion panelSube, que tambien
            // usa transform, lo pisaba. Ahora se centra con margenes, sin transform.
            // En la lectura, encima del circulo de 72 -Empezar o Parar-: a 32 px quedaba montado
            // sobre el, visto en el moto g86 el mismo dia.
            // 29-09-2026, tarea 82: en el teléfono de lado va a 16 más el área segura y entre
            // los rieles -columnaHorizontal-; en vertical sigue exactamente como arriba.
            // -pasada teléfono PR 157, 27-10-2026- colocacion 'limite'/'mitad'.
            // Antes: siempre bottom según sobreDock / enRieles / enLectura / destacado.
            // 'limite' Antes 2026-10-27: top tercio superior. Ahora: borde inferior a 1/3 desde abajo.
            ...(avisoInfo.colocacion === 'limite'
              ? {
                  top: 'auto' as const,
                  bottom: 'calc(100vh / 3)'
                }
              : avisoInfo.colocacion === 'mitad'
              ? {
                  // Cerca del centro, no abajo.
                  top: '42%',
                  bottom: 'auto' as const
                }
              : {
                  bottom: sobreDock
                    ? 'calc(var(--aviso-tab-v-abajo) + env(safe-area-inset-bottom, 0px))'
                    : enRieles
                    ? 'calc(16px + env(safe-area-inset-bottom, 0px))'
                    : enLectura
                    ? 'calc(var(--circulo-desde-abajo) + 72px + var(--aire-3) + env(safe-area-inset-bottom, 0px))'
                    : destacado
                    ? 'calc(var(--aviso-accion-abajo) + env(safe-area-inset-bottom, 0px))'
                    // Antes, también con acción: 'calc(var(--aire-5) + env(safe-area-inset-bottom, 0px))'
                    : 'calc(var(--aire-5) + env(safe-area-inset-bottom, 0px))'
                }),
            // 'limite' Antes 2026-10-27: left/right 16, maxWidth none.
            // 2026-10-28: márgenes 32, max 480 centrado (también 'mitad' / invitación marca).
            // Sin transform (panelSube).
            ...(cajaM3
              ? {
                  left: 32,
                  right: 32,
                  width: 'auto' as const,
                  maxWidth: 480,
                  marginLeft: 'auto',
                  marginRight: 'auto'
                }
              : {
                  left: enRieles && columnaHorizontal ? columnaHorizontal.izquierda : 0,
                  right: enRieles && columnaHorizontal ? columnaHorizontal.derecha : 0,
                  marginLeft: 'auto',
                  marginRight: 'auto',
                  width: 'max-content',
                  maxWidth: 'calc(100% - 2 * var(--aire-4))'
                }),
            // Tanda 2, 15-10-2026: fondo, canto y sombra en .aviso-breve -styles.css-. Antes:
            // backgroundColor: 'var(--bg-superficie)', border: '1px solid var(--color-borde)',
            // -ajustes-accesible, 25-10-2026, decisión de Javier- Texto sobre la superficie invertida. Antes: color: 'var(--color-texto)',
            // -pasada teléfono PR 157- contrasteGrabacion: fondo claro legible sobre la cámara.
            // 2026-10-27: 'limite' también usa el contraste claro (lectura y grabación).
            // Antes 2026-10-28 'mitad': color --aviso-texto y fondo de .aviso-breve (tema).
            // Ahora caja cobro: mismo fondo claro cálido que el aviso del minuto 2.
            color: (avisoInfo.contrasteGrabacion || cajaM3)
              ? 'var(--aviso-sobre-camara-texto)'
              : 'var(--aviso-texto)',
            ...((avisoInfo.contrasteGrabacion || cajaM3)
              ? { backgroundColor: 'var(--aviso-sobre-camara-fondo)' }
              : {}),
            // -mejoras-claridad, 21-10-2026- Destacado: más aire a la izquierda, 56 de alto y letra de 16. Antes, siempre:
            // padding: 'var(--aire-2) var(--aire-3)', fontSize: 'var(--texto-cuerpo)'
            // -pasada teléfono PR 157- avisos de límite: var(--texto-titulo) = 18.
            // 2026-10-27 'limite': texto 20 negrita, relleno aire-3 / aire-4.
            // 2026-10-28 caja cobro: relleno parejo 4 lados (aire-3); sin alto fijo.
            padding: cajaM3
              ? 'var(--aire-3)'
              : destacado ? 'var(--aire-1) var(--aire-2) var(--aire-1) var(--aire-4)' : 'var(--aire-2) var(--aire-3)',
            minHeight: destacado ? 56 : undefined,
            boxSizing: 'border-box',
            // Antes 2026-10-28: siempre --redondeo-pildora. Caja cobro → --forma-media.
            borderRadius: cajaM3 ? 'var(--forma-media)' : 'var(--redondeo-pildora)',
            fontSize: avisoInfo.colocacion === 'limite'
              ? 'var(--texto-aviso-limite)'
              : avisoInfo.colocacion === 'mitad'
              ? 'var(--texto-titulo)'
              : destacado ? 16 : 'var(--texto-cuerpo)',
            // 'mitad' Antes: 600 todo el texto. 2026-10-28: base 400; «Sigo+» en negrita adentro.
            fontWeight: avisoInfo.colocacion === 'limite' ? 700 : avisoInfo.colocacion === 'mitad' ? 400 : 600,
            zIndex: 999,
            // -orden 2, punto 3- También tocable. Antes: pointerEvents: avisoInfo.accionTexto ? 'auto' : 'none',
            pointerEvents: (avisoInfo.accionTexto || avisoInfo.tocable) ? 'auto' : 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: cajaM3 ? 'center' : undefined,
            gap: 'var(--aire-3)',
            // Sin alto fijo ni recorte: crece con pantalla chica o texto del sistema ampliado.
            height: cajaM3 ? 'auto' : undefined,
            overflow: cajaM3 ? 'visible' : undefined,
            whiteSpace: cajaM3 ? 'normal' : undefined,
            animation: movimientoApagado() ? 'none' : `panelSube ${MS_CHICO}ms ${CURVA_ENTRA} forwards`
          }}
        >
          {/* -orden 2, punto 3, 26-10-2026- Forma tocable entera con chevron -lámina 2A-. Los avisos
              con botón de acción o sin nada siguen igual. */}
          {avisoInfo.tocable ? (
            <button
              type="button"
              data-testid="aviso-tocable"
              onClick={() => {
                cerrarAviso()
                if (avisoInfo.alTocar) avisoInfo.alTocar()
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'inherit',
                font: 'inherit',
                fontWeight: 'inherit',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--aire-2)',
                padding: 0,
                margin: 0,
                // -cobro-visible avisos, 2026-10-28- Ancho completo de la caja; flecha con espacio propio.
                width: '100%',
                minWidth: 0,
                textAlign: 'center'
              }}
            >
              {/* Texto centrado; «Sigo+» negrita. flex 1 para que la flecha no quede debajo. */}
              <span
                style={{
                  flex: 1,
                  minWidth: 0,
                  textAlign: 'center',
                  fontWeight: 400
                }}
              >
                {partesSigo ? (
                  <>
                    {partesSigo.antes}
                    <span style={{ fontWeight: 700 }}>{partesSigo.resalte}</span>
                    {partesSigo.despues}
                  </>
                ) : (
                  avisoInfo.texto
                )}
              </span>
              {/* El chevron apunta a la derecha: en IconosApp mira abajo; se gira −90°.
                  flexShrink 0: su propio espacio; el texto no pasa por debajo. */}
              <span
                aria-hidden="true"
                style={{ display: 'inline-flex', flexShrink: 0, transform: 'rotate(-90deg)' }}
              >
                <IconoChevron tamano={20} />
              </span>
            </button>
          ) : (
            <>
              {/* -cobro-visible avisos, 2026-10-28- Lectura: dos líneas (negrita + peso 400).
                  Grabación: solo texto. Frases enteras; bajan de línea sin cortarse. */}
              {avisoInfo.textoSecundario ? (
                <span
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: 0,
                    minWidth: 0,
                    maxWidth: '100%'
                  }}
                >
                  <span style={{ fontWeight: 700 }}>{avisoInfo.texto}</span>
                  <span style={{ fontWeight: 400 }}>{avisoInfo.textoSecundario}</span>
                </span>
              ) : (
                <span>{avisoInfo.texto}</span>
              )}
              {avisoInfo.accionTexto && (
                <button
                  onClick={() => {
                    cerrarAviso()
                    if (avisoInfo.alEjecutarAccion) avisoInfo.alEjecutarAccion()
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    // -mejoras-claridad, 21-10-2026- --aviso-accion: en claro, var(--color-acento) -el crema de los botones claros- sobre el aviso blanco daba
                    // 1,3 a 1 y no se leía; ahora 6,0 a 1. En oscuro sigue siendo --color-acento. Antes: color: 'var(--color-acento)',
                    // -portugues-voz, punto 7, 2026-10-22- Si el aviso pide la acción neutra -el del idioma del guion-, el color
                    // del texto del aviso; si no, el rojo de siempre. Antes: color: 'var(--aviso-accion)',
                    color: colorAccionAviso(avisoInfo),
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    // -mejoras-claridad, 21-10-2026- Destacado: 16 y un área de toque de 48 de alto. Antes: fontSize: 'var(--texto-cuerpo)', padding: 0
                    fontSize: destacado ? 16 : 'var(--texto-cuerpo)',
                    padding: destacado ? '0 var(--aire-3)' : 0,
                    minHeight: destacado ? 48 : undefined,
                    minWidth: destacado ? 48 : undefined
                  }}
                >
                  {avisoInfo.accionTexto}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
