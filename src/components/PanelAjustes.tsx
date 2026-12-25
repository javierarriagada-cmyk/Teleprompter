// Antes -hasta 2026-10-11-: import React, { useEffect, useId, useRef, useState } from 'react'
// Antes -hasta 2026-10-20, cuenta-google-: import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
// useSyncExternalStore: el estado de la cuenta -src/lib/cuenta.ts-, como useTextos con el idioma.
import React, { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Brillo } from './Brillo'
import { createPortal } from 'react-dom'
import { App as CapacitorApp } from '@capacitor/app'
import {
  // -tomas-largas- Sin la ficha/fila de Subtítulos, IconoSubtitulos ya no se usa aquí. Antes:
  // IconoAtras, IconoCerrar, IconoSubtitulos, IconoTema, IconoIdioma, IconoInfo, IconoCandado, IconoAyuda, IconoCorreo,
  // Antes -hasta 2026-10-20, cuenta-google-: IconoDocumento solo, sin IconoTacho -lo usa «Borrar cuenta»-.
  IconoAtras, IconoCerrar, IconoTema, IconoIdioma, IconoInfo, IconoCandado, IconoAyuda, IconoCorreo,
  // -proxima-version, 2026-11-07- IconoCompartir, para «Compartir Sigo». Antes: IconoDocumento, IconoTacho, IconoEstrella, IconoRepetir
  // -«Sigo+ se nota», 22-11-2026- Los cuatro íconos de los beneficios de la tarjeta C1. Antes: sin la línea de abajo.
  IconoDocumento, IconoTacho, IconoEstrella, IconoRepetir, IconoCompartir,
  IconoMicrofono, IconoCamaraVideo, IconoDestello, IconoSinSenal
} from './IconosApp'
import {
  AjustesLectura, FilaAjuste, MenuAdjuntoAjustes, CheckMenu, MuestraLectura, FilasLectura, FilasPantalla,
  MenuLectura, esMenuLectura, useAnclasLectura,
  // -como-las-mejores, bloque E, 21-12-2026- El lugar de la opción en la pantalla propia.
  // -cuadro pequeño, 22-12-2026- Sin ContextoSubpantallaAjustes: el cuadro va pegado a su fila en todas las puertas.
} from './FilasAjustesLectura'
// -como-las-mejores, bloque E, 21-12-2026- La transición de una pantalla de Ajustes a otra.
import { ejeCompartido, MS_EJE_COMPARTIDO } from './ejeCompartido'
import { FichasLectura, FichasPantalla, FichaBaja } from './FichasAjustes'
import { hayCalidad } from './FichasListo'
// -proxima-version, 2026-11-07- el nombre de cada calidad en el menú de Calidad.
import { etiquetaCalidad } from '../lib/camara'
import { Interruptor } from './Interruptor'
// -tarea 106- El selector del modo de lectura y la fila Velocidad.
import { SelectorModoLectura } from './ControlesVelocidad'
import { PantallaLicencias } from './PantallaLicencias'
// -tomas-largas, 15-10-2026, decisión de Javier- Los subtítulos se eligen SOLO en el visor; Ajustes ya no los ofrece. Antes: import { ESTILOS_SUBTITULO, EstiloSubtitulo, estiloSubtituloGuardado, guardarEstiloSubtitulo } from '../lib/subtitulos'
import { IdiomaApp, idiomaApp, fijarIdioma } from '../lib/idioma'
// -proxima-version, 2026-11-07- Antes: import { ENLACES_SITIO } from '../lib/enlacesSitio'
import { ENLACES_SITIO, ENLACE_PLAY, enlaceCompartirSigo } from '../lib/enlacesSitio'
import { abrirAvisoDesdeAjustes, filaPrivacidadVisible } from '../lib/consentimiento'
import { compartirTexto } from '../lib/archivosNativos'
// -cuenta-google, orden A- Entrar con Google, salir y borrar la cuenta.
import { configuracionLista } from '../lib/firebaseConfig'
import { ErrorCuenta, ResultadoCuenta, borrarCuenta, entrar, estadoCuenta, salir, suscribirCuenta } from '../lib/cuenta'
// -orden B- El estado de la copia de seguridad, para la línea de la tarjeta de la cuenta.
import { FaseRespaldo, estadoRespaldo, suscribirRespaldo } from '../lib/respaldo'
// -orden 2, punto 6, 26-10-2026- Tarjeta Sigo+, restaurar compras y fila con Customer Center.
// -Sigo+ para siempre, 25-12-2026- esParaSiempre. Antes:
// import { restaurarCompras, ofertaTraePruebaGratis, suscripcionSinVerificar, suscribirSuscripcion, estadoSuscripcion, tieneSuscripcion } from '../lib/suscripcion'
import { restaurarCompras, ofertaTraePruebaGratis, suscripcionSinVerificar, suscribirSuscripcion, estadoSuscripcion, tieneSuscripcion, esParaSiempre } from '../lib/suscripcion'
import { abrirOferta, abrirCentroDeCliente } from '../lib/oferta'
// -«Sigo+ se nota», 22-11-2026- La bienvenida tras pagar, arriba de Ajustes.
import { registrarAjustesConBienvenida } from '../lib/bienvenidaSigoMas'
import { BienvenidaSigoMas } from './BienvenidaSigoMas'
import type { ClaveTexto } from '../textos'
import { t, useTextos, ENDONIMO_IDIOMA } from '../textos'
import { CURVA_RESORTE, MS_CHICO, movimientoApagado } from './movimiento'
// -últimos detalles, 11-10-2026- De lado el panel va angosto y junto a la ficha que lo abrió.
import useLayout from '../hooks/useLayout'

// UN SOLO PANEL DE AJUSTES EN TODA LA APP -ajustes de pantallas, cuarta vuelta, 10-10-2026-.
//
// Javier: «Un solo panel de ajustes en toda la app: el de "Ajustes de la toma", que se abre en el lugar,
// de vidrio, sin oscurecer, y se cierra con la X o tocando afuera». Es el panel que vivía dentro de
// DockListo, sacado a un componente con las secciones como parámetro. Cada puerta pide las suyas
// -seccionesDeAjustes-:
//   portada  → Lectura, Pantalla, Apariencia -tema, idioma de la app- y Acerca de Sigo;
//   editor   → Lectura y Pantalla;
//   Leer     → Lectura y Pantalla;
//   Grabar   → Lectura, Video y Pantalla.
// El título es «Ajustes» en todas, salvo Grabar, que sigue diciendo «Ajustes de la toma».
//
// Va en dos envoltorios: el dock de LISTO -DockListo, que crece hacia arriba- y, donde no hay dock
// -portada, editor, la ficha Más de lado y en tableta-, PanelAjustesFlotante, que sube desde abajo solo
// lo que su contenido pide. Los dos son el mismo vidrio con el mismo borde -styles-ajustes.css-.
//
// Las filas de Apariencia y Acerca, sus menús y la subpantalla de Acerca vivían en PantallaAjustes; se
// mudaron aquí sin cambios de marcado ni de testid. Acerca de Sigo se abre dentro del mismo panel;
// Licencias sigue siendo su propia pantalla.

// -venía de PantallaAjustes.tsx, borrada el 12-10-2026-
// Capa encima de todo, no un piso de navegacion. El atras del sistema solo
// la cierra: si se abrio desde LISTO, la lectura sigue ahi con la camara
// encendida. El engranaje de la portada y la ficha Mas llegan al mismo sitio.
//
// Cada fila muestra el valor actual. Tocar abre un dialogo; elegir aplica y
// cierra, sin "Aceptar". Los interruptores viven en la fila. Las claves de
// guardado no cambian: teleprompter_ajustes y sigo_subtitulos_estilo.

export type SeccionAjustes = 'lectura' | 'video' | 'pantalla' | 'apariencia' | 'acerca'
export type OrigenAjustes = 'portada' | 'editor' | 'leer' | 'grabar'

// -venía de PantallaAjustes.tsx, borrada el 12-10-2026-
// DESDE DONDE SE ABRE -28-09-2026-. Javier: "por que subtitulos esta en ajustes que pueden
// estar para leer". Cada puerta muestra lo suyo: el guion y Leer, solo la lectura; Grabar,
// lectura y video; la portada, todo -tambien apariencia y acerca de-.
// 28-09-2026, mas tarde: LA SECCION VIDEO SALIO DE AJUSTES EN TODAS LAS PUERTAS. Javier: la calidad
// ya esta en su ficha de Grabar, y los subtitulos pasan a la suya. Queda la lectura, y en la
// portada tambien apariencia y acerca de.

// -venía de PantallaAjustes.tsx, borrada el 12-10-2026-
// PANTALLA DE AJUSTES -tarea 77, 28-09-2026-. 06-10-2026, boceto tarea 102: secciones en cards;
// opciones en menu adjunto a la fila (sin hoja inferior ni scrim); Acerca de pasa a una subpantalla.
// Es el origen de la regla de continuidad de Javier: elegir pegado al boton, sin oscurecer la pantalla.

// Las secciones de cada puerta, en el orden en que se ven.
export function seccionesDeAjustes(origen: OrigenAjustes): SeccionAjustes[] {
  if (origen === 'portada') return ['lectura', 'pantalla', 'apariencia', 'acerca']
  if (origen === 'grabar') return ['lectura', 'video', 'pantalla']
  return ['lectura', 'pantalla']
}

// -ajustes-accesible, 25-10-2026- Las puertas donde el panel es un diálogo modal para los lectores y App
// esconde lo de atrás: la portada y el editor. Leer y Grabar -el dock de LISTO y la ficha Más- no cambian.
export function esDialogoDeAjustes(origen: OrigenAjustes): boolean {
  return origen === 'portada' || origen === 'editor'
}

// El título: «Ajustes» / «Settings» en todas las puertas; Grabar sigue con «Ajustes de la toma».
export function tituloDeAjustes(origen: OrigenAjustes): ClaveTexto {
  return origen === 'grabar' ? 'tituloAjustesToma' : 'tituloAjustes'
}

// Los nombres de los estilos, en el idioma de la app -los mismos de FichasListo y SubtitulosVisor-.
// Antes -hasta 2026-10-10, cuarta vuelta-: vivían en DockListo.tsx, que ya no dibuja la sección Video.
// -tomas-largas, 15-10-2026, decisión de Javier- Los subtítulos se eligen SOLO en el visor; Ajustes ya no los muestra. Antes:
// const CLAVE_SUBTITULO: Record<EstiloSubtitulo, ClaveTexto> = {
//   no: 'subtitulosNo', amarillo: 'subtitulosAmarillo', rojo: 'subtitulosRojo', formal: 'subtitulosFormal'
// }

// Privacidad y soporte se abren en el navegador del telefono. @capacitor/app no tiene openUrl
// -eso es de otro plugin-; en Android, Capacitor manda los enlaces externos al navegador del
// sistema, asi que window.open alcanza, y en la version web abre una pestana. 28-09-2026.
// -cuarta vuelta- Mudada sin cambios desde PantallaAjustes.tsx.
function abrirEnlace(url: string) {
  window.open(url, '_blank')
}

type MenuPanel = 'letra' | 'tipo' | 'ancho' | 'colores' | 'calidad' | 'subtitulos' | 'tema' | 'idioma' | null

// Lo de la sección Video: solo Grabar la tiene.
// Antes:
// export interface DatosVideoAjustes {
//   conCamara: boolean
//   calidadVideo: string
//   setCalidadVideo?: (q: string) => void
//   calidadesSoportadas: string[]
//   minutosDisponibles: number | null
// }
export interface DatosVideoAjustes {
  conCamara: boolean
  calidadVideo: string
  setCalidadVideo?: (q: string) => void
  calidadesSoportadas: string[]
  minutosDisponibles: number | null
  estabilizar?: boolean
  setEstabilizar?: (v: boolean) => void
  soportaEstabilizacion?: boolean
}

export function PanelAjustes({
  origen,
  ajustesLectura,
  video,
  tema,
  setTema,
  onCerrar,
  onRegistrarCerrarDentro,
  hostMenus,
  animar = true,
  // -orden 2, punto 6- Avisos de restaurar compras -restaurarListo / restaurarNada-.
  mostrarAviso,
  comoPantalla = false
}: {
  origen: OrigenAjustes
  ajustesLectura: AjustesLectura
  video?: DatosVideoAjustes
  tema?: 'claro' | 'oscuro'
  setTema?: (v: 'claro' | 'oscuro') => void
  onCerrar: () => void
  // El gesto de atrás: menú abierto → Licencias → Acerca → -quien lo monta cierra el panel-.
  onRegistrarCerrarDentro?: (fn: (() => boolean) | null) => void
  // Los menús se dibujan afuera del vidrio, en este lugar -el envoltorio lo pone al lado-.
  hostMenus: HTMLElement | null
  // El panel crece hacia arriba con una animación corta, salvo que el envoltorio ya anime.
  animar?: boolean
  mostrarAviso?: (msg: string, opciones?: { duracionMs?: number }) => void
  // -como-las-mejores, bloque E, 21-12-2026- Ajustes como pantalla propia -portada y editor-: título grande que se achica al bajar, Sigo+
  // arriba, sin vista previa, y cada opción en su propia pantalla con el eje compartido.
  comoPantalla?: boolean
}) {
  const idioma = useTextos()
  const secciones = seccionesDeAjustes(origen)
  const con = (s: SeccionAjustes) => secciones.includes(s)
  const idTitulo = useId()
  const tituloRef = useRef<HTMLHeadingElement | null>(null)
  const [menu, setMenu] = useState<MenuPanel>(null)
  const [acerca, setAcerca] = useState(false)
  // -como-las-mejores, bloque E, 21-12-2026- La pantalla propia: cuánto se bajó -0 arriba, 1 desde 70 px- para achicar el título grande y
  // mostrar el chico en la barra; las dos capas -la de Ajustes y la de la opción- para el eje compartido; y el lugar
  // donde la opción dibuja sus elecciones -ContextoSubpantallaAjustes-.
  const [bajada, setBajada] = useState(0)
  const capaPrincipalRef = useRef<HTMLDivElement | null>(null)
  // -cuadro pequeño, 22-12-2026- Sin la capa de la opción. Antes:
  // const capaOpcionRef = useRef<HTMLDivElement | null>(null)
  // const [lugarOpcion, setLugarOpcion] = useState<HTMLDivElement | null>(null)
  // const menuAnteriorRef = useRef<MenuPanel>(null)
  const acercaAnteriorRef = useRef(false)
  // -cuadro pequeño, 22-12-2026- Las opciones vuelven al cuadro: ya no hay capa de la opción que entre con el eje
  // compartido. «Acerca de Sigo» sí lo sigue usando -el efecto de abajo-. Antes:
  // useLayoutEffect(() => {
  //   const antes = menuAnteriorRef.current
  //   menuAnteriorRef.current = menu
  //   if (!comoPantalla) return
  //   if (antes === null && menu !== null) ejeCompartido(capaPrincipalRef.current, capaOpcionRef.current, false)
  // }, [menu, comoPantalla])
  useLayoutEffect(() => {
    const antes = acercaAnteriorRef.current
    acercaAnteriorRef.current = acerca
    if (!comoPantalla || antes === acerca) return
    setBajada(0)
    ejeCompartido(null, capaPrincipalRef.current, !acerca)
  }, [acerca, comoPantalla])
  // -cuadro pequeño, 22-12-2026- AL ENTRAR A AJUSTES, los bloques suben 46 px y aparecen uno tras otro, 55 ms entre ellos y
  // unos 400 cada uno. Una sola vez por entrada -no se repite al volver de «Acerca de Sigo», que vuelve a dibujar la
  // lista-. Son animaciones, no estados: se puede tocar y desplazar desde el primer instante.
  useLayoutEffect(() => {
    if (!comoPantalla || movimientoApagado()) return
    const lista = capaPrincipalRef.current?.querySelector('.ajustes-desplazable')
    if (!lista) return
    const bloques: HTMLElement[] = []
    Array.from(lista.children).forEach((hijo) => {
      if (hijo.classList.contains('dock-panel-cuerpo')) bloques.push(...(Array.from(hijo.children) as HTMLElement[]))
      else bloques.push(hijo as HTMLElement)
    })
    bloques.forEach((b, i) => {
      if (typeof b.animate !== 'function') return
      b.animate(
        [{ opacity: 0, transform: 'translateY(46px)' }, { opacity: 1, transform: 'none' }],
        { duration: 400, delay: i * 55, easing: 'cubic-bezier(0.2, 0, 0, 1)', fill: 'backwards' }
      )
    })
  }, [])
  // Cerrar la opción. En la pantalla propia, la opción se va hacia la derecha y Ajustes vuelve desde la izquierda:
  // como sus elecciones se desmontan al cerrar, lo que se va es una copia de la capa.
  // -cuadro pequeño, 22-12-2026- Cerrar el cuadro ya no usa el eje compartido: el cuadro vuelve a su fila con su propia
  // copia de dibujo -movimientoCuadro.ts, MenuAdjuntoAjustes-. Antes, todo el cuerpo de abajo.
  function cerrarMenu() {
    setMenu(null)
  }
  // function cerrarMenu() {
  //   if (comoPantalla && menu !== null && capaOpcionRef.current && !movimientoApagado() && typeof capaOpcionRef.current.animate === 'function') {
  //     const capa = capaOpcionRef.current
  //     const copia = capa.cloneNode(true) as HTMLElement
  //     // La copia es solo dibujo: sin testid, sin ids ni roles que la confundan con la de verdad.
  //     copia.removeAttribute('data-testid')
  //     copia.querySelectorAll('[data-testid], [id], [role]').forEach((el) => {
  //       el.removeAttribute('data-testid')
  //       el.removeAttribute('id')
  //       el.removeAttribute('role')
  //     })
  //     copia.setAttribute('aria-hidden', 'true')
  //     copia.style.pointerEvents = 'none'
  //     capa.parentElement?.appendChild(copia)
  //     ejeCompartido(copia, capaPrincipalRef.current, true)
  //     setTimeout(() => copia.remove(), MS_EJE_COMPARTIDO + 20)
  //   }
  //   setMenu(null)
  // }

  const [licencias, setLicencias] = useState(false)
  const anclasLectura = useAnclasLectura()
  const anclaCalidad = useRef<HTMLDivElement>(null)
  // -tomas-largas, 15-10-2026, decisión de Javier- Los subtítulos se eligen SOLO en el visor; sin su fila en Ajustes. Antes: const anclaSubtitulos = useRef<HTMLDivElement>(null)
  const anclaTema = useRef<HTMLDivElement>(null)
  const anclaIdioma = useRef<HTMLDivElement>(null)
  // Los subtítulos: la MISMA clave que la ficha de hoy y el reproductor -sigo_subtitulos_estilo-.
  // -tomas-largas, 15-10-2026- OJO: el visor YA NO abre la toma con esta clave -cada toma parte en «No»,
  // decisión de Javier-. Aquí sigue siendo una preferencia que se muestra y se escribe, pero hoy no llega a
  // ninguna toma: queda a decisión de Javier quitarla o darle otro sentido.
  // -tomas-largas, 15-10-2026, decisión de Javier- Los subtítulos se eligen SOLO en el visor; Ajustes ya no los ofrece. Antes: const [estiloSub, setEstiloSub] = useState<EstiloSubtitulo>(estiloSubtituloGuardado)
  const mostrarCalidad = !!video && hayCalidad(video.conCamara, video.calidadesSoportadas)
  const conMovimiento = animar && !movimientoApagado()

  // La versión visible del paquete, solo con Acerca de Sigo. El número de
  // compilación queda para control interno -Javier, 30-10-2026-.
  // Antes: se mostraban ambos, por ejemplo «1.0 (457)».
  const conAcerca = con('acerca')
  // -orden B, segunda corrección del 20-10-2026- Las puertas donde aparece la tarjeta de la cuenta.
  const conCuenta = conAcerca && configuracionLista()
  // -orden 2, punto 6- Sigo+ se ve en las mismas puertas que Acerca -portada-, aunque Firebase no esté listo.
  const conSigo = conAcerca
  // -ubicación Sigo+, 2026-10-29- Sección Sigo+ / restaurar según suscripción.
  const estadoSub = useSyncExternalStore(suscribirSuscripcion, estadoSuscripcion, estadoSuscripcion)
  const sinVerificarSigo = useSyncExternalStore(
    suscribirSuscripcion,
    () => suscripcionSinVerificar(),
    () => suscripcionSinVerificar()
  )
  const conSuscripcion = estadoSub.tipo === 'conSuscripcion'
  const [version, setVersion] = useState<string | null>(null)
  useEffect(() => {
    // Solo en el telefono: en el navegador -y en las pruebas- el plugin no trae getInfo.
    if (!conAcerca || typeof (CapacitorApp as any).getInfo !== 'function') return
    try {
      CapacitorApp.getInfo()
        .then((i) => setVersion(i.version))
        .catch(() => setVersion(null))
    } catch {
      setVersion(null)
    }
  }, [conAcerca])

  // Guarda el elemento que tenía el foco al montarse y enfoca el título h2.
  // Al desmontarse, restaura el foco al elemento guardado si sigue en el documento.
  useEffect(() => {
    const elPrevio = document.activeElement as HTMLElement | null
    if (tituloRef.current) {
      tituloRef.current.focus({ preventScroll: true })
    }
    return () => {
      if (elPrevio && typeof elPrevio.focus === 'function' && document.body.contains(elPrevio)) {
        elPrevio.focus({ preventScroll: true })
      }
    }
  }, [])

  // El gesto de atras: menu abierto → Licencias → Acerca → (quien lo monta cierra el panel).
  useEffect(() => {
    if (!onRegistrarCerrarDentro) return
    onRegistrarCerrarDentro(() => {
      if (menu !== null) {
        // -como-las-mejores, bloque E, 21-12-2026- Antes: setMenu(null)
        cerrarMenu()
        return true
      }
      if (licencias) {
        setLicencias(false)
        return true
      }
      if (acerca) {
        setAcerca(false)
        return true
      }
      return false
    })
    return () => onRegistrarCerrarDentro(null)
  }, [menu, licencias, acerca, onRegistrarCerrarDentro])

  function alternarMenu(m: Exclude<MenuPanel, null>) {
    setMenu(menu === m ? null : m)
  }

  function elegirYCerrar(fn: () => void) {
    fn()
    // -como-las-mejores, bloque E, 21-12-2026- Antes: setMenu(null)
    cerrarMenu()
  }

  // -portugues-app, punto 3, 2026-10-22- Del mapa por idioma -lib/enlacesSitio.ts-: con dos idiomas, el
  // ternario mandaba el portugues al ingles.
  // Antes:
  // const enlacePrivacidad = idioma === 'es'
  //   ? 'https://sigoteleprompter.com/privacidad'
  //   : 'https://sigoteleprompter.com/en/privacy'
  // const enlaceSoporte = idioma === 'es'
  //   ? 'https://sigoteleprompter.com/soporte'
  //   : 'https://sigoteleprompter.com/en/support'
  const enlaces = ENLACES_SITIO[idioma]
  const enlacePrivacidad = enlaces.privacidad
  const enlaceSoporte = enlaces.soporte

  const anclaActiva =
    menu === 'calidad' ? anclaCalidad
    // -tomas-largas, 15-10-2026, decisión de Javier- Los subtítulos se eligen SOLO en el visor; sin su menú. Antes: : menu === 'subtitulos' ? anclaSubtitulos
    : menu === 'tema' ? anclaTema
    : menu === 'idioma' ? anclaIdioma
    : null

  const menus = menu && (
    <>
      {esMenuLectura(menu) && (
        <MenuLectura
          ajustes={ajustesLectura}
          anclas={anclasLectura}
          dialogo={menu}
          // -como-las-mejores, bloque E, 21-12-2026- Antes: onCerrar={() => setMenu(null)}
          onCerrar={cerrarMenu}
        />
      )}
      {anclaActiva && (
        // -como-las-mejores, bloque E, 21-12-2026- Antes: onCerrar={() => setMenu(null)}
        <MenuAdjuntoAjustes anclaRef={anclaActiva} onCerrar={cerrarMenu} testid={`dialogo-${menu}`}>
          {menu === 'calidad' && video && (
            <>
              <div className="lista-menu-adjunto">
                {video.calidadesSoportadas.map((q) => (
                  <button
                    key={q}
                    type="button"
                    data-testid={`btn-calidad-${q}`}
                    className={`fila-menu-adjunto${video.calidadVideo === q ? ' elegida' : ''}`}
                    role="menuitemradio"
                    aria-checked={video.calidadVideo === q}
                    onClick={() => elegirYCerrar(() => video.setCalidadVideo?.(q))}
                  >
                    {/* -proxima-version, 2026-11-07- cada calidad con su nombre: «1080p · Full HD». El valor de
                        la fila sigue diciendo «1080p». Antes: <span className="fila-menu-adjunto-etiqueta">{q}</span> */}
                    <span className="fila-menu-adjunto-etiqueta">{etiquetaCalidad(q)}</span>
                    <CheckMenu visible={video.calidadVideo === q} />
                  </button>
                ))}
              </div>
              {/* Lo que alcanza el espacio, como en el panel de la ficha de Calidad. */}
              {typeof video.minutosDisponibles === 'number' && (
                <div
                  data-testid="linea-minutos-disponibles"
                  className={`aviso-ficha menu-dock-aviso${video.minutosDisponibles < 2 ? ' aviso-ficha-urgente' : ''}`}
                >
                  {video.minutosDisponibles >= 2
                    ? t('minutosDisponibles', { n: Math.floor(video.minutosDisponibles) })
                    : t('menosDeDosMinutos')}
                </div>
              )}
            </>
          )}
          {/* -tomas-largas, 15-10-2026, decisión de Javier- Los subtítulos se eligen SOLO en el visor; se quita su menú de Ajustes. Antes:
          {menu === 'subtitulos' && (
            <div className="lista-menu-adjunto">
              {ESTILOS_SUBTITULO.map((e) => (
                <button
                  key={e.valor}
                  type="button"
                  data-testid={`btn-subtitulo-${e.valor}`}
                  className={`fila-menu-adjunto${estiloSub === e.valor ? ' elegida' : ''}`}
                  role="menuitemradio"
                  aria-checked={estiloSub === e.valor}
                  onClick={() => elegirYCerrar(() => {
                    setEstiloSub(e.valor)
                    guardarEstiloSubtitulo(e.valor)
                  })}
                >
                  <span className="fila-menu-adjunto-etiqueta">{t(CLAVE_SUBTITULO[e.valor])}</span>
                  <CheckMenu visible={estiloSub === e.valor} />
                </button>
              ))}
            </div>
          )}
          */}
          {menu === 'tema' && (
            <div className="lista-menu-adjunto">
              {([
                { v: 'oscuro' as const, n: t('temaOscuro') },
                { v: 'claro' as const, n: t('temaClaro') }
              ]).map((o) => (
                <button
                  key={o.v}
                  type="button"
                  className={`fila-menu-adjunto${tema === o.v ? ' elegida' : ''}`}
                  role="menuitemradio"
                  aria-label={o.n}
                  aria-checked={tema === o.v}
                  onClick={() => elegirYCerrar(() => setTema?.(o.v))}
                >
                  <span className="fila-menu-adjunto-etiqueta">{o.n}</span>
                  <CheckMenu visible={tema === o.v} />
                </button>
              ))}
            </div>
          )}
          {menu === 'idioma' && (
            <div className="lista-menu-adjunto" data-testid="selector-idioma-app">
              {/* -portugues-app, punto 3, 2026-10-22- Suma «Português». Los nombres salen de ENDONIMO_IDIOMA, cada
                  idioma en el suyo y sin banderas -P3 de docs/portugues.txt-. Antes:
                  {([
                    { v: 'es' as IdiomaApp, n: 'Español' },
                    { v: 'en' as IdiomaApp, n: 'English' }
                  ]).map((o) => ( */}
              {(['es', 'en', 'pt'] as IdiomaApp[]).map((v) => ({ v, n: ENDONIMO_IDIOMA[v] })).map((o) => (
                <button
                  key={o.v}
                  type="button"
                  lang={o.v}
                  data-testid={`btn-idioma-${o.v}`}
                  className={`fila-menu-adjunto${idiomaApp() === o.v ? ' elegida' : ''}`}
                  role="menuitemradio"
                  aria-label={o.n}
                  aria-checked={idiomaApp() === o.v}
                  onClick={() => elegirYCerrar(() => fijarIdioma(o.v))}
                >
                  <span className="fila-menu-adjunto-etiqueta">{o.n}</span>
                  <CheckMenu visible={idiomaApp() === o.v} />
                </button>
              ))}
            </div>
          )}
        </MenuAdjuntoAjustes>
      )}
    </>
  )

  // -mejoras-claridad, 21-10-2026- LA MUESTRA CON SU NOMBRE: «VISTA PREVIA» arriba del recuadro, en el estilo
  // de los títulos de sección -.dock-seccion-. Solo en este panel: el dock de LISTO no cambia.
  // -como-las-mejores, bloque E, 21-12-2026- En la pantalla propia no va la vista previa -decisión de Javier-. Antes: const muestraConEtiqueta = con('lectura') && (
  const muestraConEtiqueta = con('lectura') && !comoPantalla && (
    <>
      {/* La letra de .dock-seccion -styles-ajustes.css comparte la regla- pero no la clase: no es una sección
          del panel, es el nombre de la muestra. */}
      <div className="etiqueta-vista-previa">{t('vistaPrevia')}</div>
      <MuestraLectura ajustes={ajustesLectura} />
    </>
  )

  return (
    <>
      <div
        // -como-las-mejores, bloque E, 21-12-2026- Antes: className="dock-panel-ajustes"
        className={`dock-panel-ajustes${comoPantalla ? ' ajustes-pantalla' : ''}`}
        // Antes -hasta 2026-10-10, cuarta vuelta-: data-testid="panel-ajustes-toma" sin más, solo en el dock.
        // Es el mismo panel en todas las puertas: el mismo testid, y la puerta en data-origen.
        data-testid="panel-ajustes-toma"
        data-origen={origen}
        // -venía de PantallaAjustes.tsx, borrada el 12-10-2026-
        // UNA PANTALLA QUE TAPA TODO, DICHA COMO TAL -tarea 84, G2, 29-09-2026-. Para TalkBack era
        // un bloque más de la página: al abrirla seguía leyendo lo de atrás. role="dialog" con
        // aria-modal la marca como la capa de encima, y su nombre es el título -"Ajustes"-.
        // El panel de vidrio usa role="region"; el comentario queda como historia de la pantalla completa.
        // -ajustes-accesible, 25-10-2026- DESDE LA PORTADA Y EL EDITOR, OTRA VEZ UN DIÁLOGO. La batería del
        // agente de Firebase del 25-10: con el panel abierto, Android seguía exponiendo la pantalla de atrás y
        // el agente y TalkBack leían los botones de la portada. Se recupera lo de la tarea 84: role="dialog"
        // con aria-modal, y App esconde a los lectores la pantalla de atrás -aria-hidden, nada visual ni
        // táctil-. Leer y Grabar quedan como estaban: su panel sigue siendo role="region".
        // Antes:
        //         role="region"
        role={esDialogoDeAjustes(origen) ? 'dialog' : 'region'}
        aria-modal={esDialogoDeAjustes(origen) ? true : undefined}
        aria-labelledby={idTitulo}
        // Crece hacia arriba con una animación corta; sin movimiento si el sistema lo pide.
        style={conMovimiento ? { animation: `dock-crece ${MS_CHICO}ms ${CURVA_RESORTE} both` } : undefined}
      >
        {/* -como-las-mejores, bloque E, 21-12-2026- LA PANTALLA PROPIA. Una capa con la barra -volver y el título chico, que aparece al bajar- y la
            lista que se desplaza, que empieza con el título grande. La opción que se abre va en otra capa encima,
            con su barra y su título, y entra con el eje compartido -ejeCompartido.ts-. */}
        {comoPantalla && (
          <div className={`ajustes-barra${bajada >= 0.85 ? ' con-titulo' : ''}`} data-testid="barra-ajustes">
            <button
              type="button"
              className="ajustes-atras"
              data-testid={acerca ? 'btn-cerrar-acerca' : 'btn-cerrar-ajustes-toma'}
              aria-label={t('volver')}
              onClick={() => (acerca ? setAcerca(false) : onCerrar())}
            >
              <IconoAtras tamano={22} />
            </button>
            {/* El título chico solo existe cuando se ve: arriba, el título es el grande. */}
            <span className="ajustes-barra-titulo" aria-hidden="true">{bajada >= 0.85 ? t(acerca ? 'acercaDeSigo' : tituloDeAjustes(origen)) : ''}</span>
          </div>
        )}
        <EnvoltorioPantalla
          comoPantalla={comoPantalla}
          capaRef={capaPrincipalRef}
          onBajar={setBajada}
        >
        {comoPantalla && (
          <h2
            ref={tituloRef}
            tabIndex={-1}
            className="ajustes-titulo-grande"
            id={idTitulo}
            style={{ transform: `scale(${1 - 0.3 * bajada})`, opacity: 1 - bajada }}
          >
            {t(acerca ? 'acercaDeSigo' : tituloDeAjustes(origen))}
          </h2>
        )}
        {acerca ? (
          // ACERCA DE SIGO, EN EL MISMO PANEL -cuarta vuelta-. Antes era una subpantalla que tapaba todo
          // -PantallaAjustes, boceto tarea 102-: Versión, Privacidad, Soporte y Licencias, las mismas filas.
          <>
            {/* -como-las-mejores, bloque E, 21-12-2026- En la pantalla propia, la cabeza es la barra de arriba. */}
            {!comoPantalla && (
            <div className="dock-panel-cabeza panel-cabeza-con-volver">
              <button
                type="button"
                className="dock-panel-cerrar"
                data-testid="btn-cerrar-acerca"
                aria-label={t('volver')}
                onClick={() => setAcerca(false)}
              >
                <IconoAtras tamano={18} />
              </button>
              <h2 ref={tituloRef} tabIndex={-1} className="dock-panel-titulo" id={idTitulo}>{t('acercaDeSigo')}</h2>
              <button
                type="button"
                className="dock-panel-cerrar"
                data-testid="btn-cerrar-ajustes-toma"
                aria-label={t('cerrar')}
                onClick={onCerrar}
              >
                <IconoCerrar tamano={18} />
              </button>
            </div>
            )}
            <div className="dock-panel-cuerpo" data-testid="pantalla-acerca-sigo">
              {/* Antes: las filas de Acerca de Sigo iban sueltas dentro de dock-panel-cuerpo */}
              <div className="tarjeta-seccion-ajustes">
                <div className="fila-ajuste" data-testid="fila-version">
                  <span className="fila-ajuste-icono" aria-hidden="true"><IconoInfo tamano={22} /></span>
                  <div className="fila-ajuste-nombre">{t('version')}</div>
                  <span className="fila-ajuste-valor">{version ?? '—'}</span>
                </div>
                {/* -proxima-version, 2026-11-07- Calificar y compartir, entre Versión y Privacidad. Calificar abre
                    la ficha de Play, como «Administrar suscripción» abre la de suscripciones; no la ventana de
                    reseña dentro de la app, que Google pide no lanzar desde un botón. */}
                <FilaAjuste
                  testid="fila-calificar-sigo"
                  icono={<IconoEstrella tamano={22} />}
                  nombre={t('calificarSigo')}
                  onClick={() => abrirEnlace(ENLACE_PLAY)}
                />
                <FilaAjuste
                  testid="fila-compartir-sigo"
                  icono={<IconoCompartir tamano={22} />}
                  nombre={t('compartirSigo')}
                  onClick={() => { void compartirTexto(t('textoCompartirSigo', { url: enlaceCompartirSigo() })) }}
                />
                {/* -orden «Consentimiento en Europa», 01-12-2026, decisión de Javier- «Privacidad y anuncios», justo antes de
                    Privacidad: abre el aviso de consentimiento directo en la segunda capa, con los interruptores como
                    quedó la respuesta, para que retirarlo sea tan fácil como darlo -RGPD, art. 7.3-. Se ve si hay que
                    pedirlo o si ya hay una respuesta guardada -filaPrivacidadVisible-. Mismo candado que Privacidad: no
                    hay otro ícono de privacidad en IconosApp. */}
                {filaPrivacidadVisible() && (
                  <FilaAjuste
                    testid="fila-privacidad-anuncios"
                    icono={<IconoCandado tamano={22} />}
                    nombre={t('privacidadYAnuncios')}
                    onClick={() => abrirAvisoDesdeAjustes()}
                  />
                )}
                <FilaAjuste
                  testid="fila-privacidad"
                  icono={<IconoCandado tamano={22} />}
                  nombre={t('privacidad')}
                  onClick={() => abrirEnlace(enlacePrivacidad)}
                />
                <FilaAjuste
                  testid="fila-soporte"
                  icono={<IconoAyuda tamano={22} />}
                  nombre={t('soporte')}
                  onClick={() => abrirEnlace(enlaceSoporte)}
                />
                <FilaAjuste
                  testid="fila-licencias"
                  icono={<IconoDocumento tamano={22} />}
                  nombre={t('licencias')}
                  onClick={() => setLicencias(true)}
                />
              </div>
            </div>
          </>
        ) : (
          <>
            {!comoPantalla && (
            <div className="dock-panel-cabeza">
              {/* Antes -hasta 2026-10-10, cuarta vuelta-: {t('tituloAjustesToma')} en todas. */}
              <h2 ref={tituloRef} tabIndex={-1} className="dock-panel-titulo" id={idTitulo}>{t(tituloDeAjustes(origen))}</h2>
              <button
                type="button"
                className="dock-panel-cerrar"
                data-testid="btn-cerrar-ajustes-toma"
                aria-label={t('cerrar')}
                onClick={onCerrar}
              >
                <IconoCerrar tamano={18} />
              </button>
            </div>
            )}
            {/* -tarea 106, lamina 1- Entre la cabecera y la muestra: Con la voz | Velocidad fija. En Grabar
                el modo se elige en su ficha, arriba de las fichas. */}
            {/* -orden B, corrección del 20-10-2026, visto en el Redmi- La tarjeta de la cuenta va JUSTO debajo
                del título «Ajustes», arriba del selector y de la muestra, que siguen junto a Lectura. Antes iba
                al comienzo de dock-panel-cuerpo, debajo de los dos. */}
            {/* -orden B, segunda corrección del 20-10-2026, decisión de Javier en el Redmi- Donde está la tarjeta
                de la cuenta, solo el título con su X queda fijo: la tarjeta, el selector con su línea y la
                muestra pasan DENTRO de dock-panel-cuerpo y se desplazan junto con las secciones, como una sola
                lista -y toman el mismo ancho que las tarjetas de sección-. En las demás puertas, igual que hoy.
                Antes:
                {conAcerca && configuracionLista() && <TarjetaCuenta hostMenus={hostMenus} />}
                {origen !== 'grabar' && <SelectorModoLectura />}
                {con('lectura') && <MuestraLectura ajustes={ajustesLectura} />} */}
            {/* -orden 2, punto 6- Sin TarjetaCuenta -Firebase no listo-: Sigo+ igual va arriba del selector. */}
            {conSigo && !conCuenta && <BloqueSigo mostrarAviso={mostrarAviso} apretada={comoPantalla} />}
            {!conCuenta && origen !== 'grabar' && <SelectorModoLectura />}
            {/* -mejoras-claridad, 21-10-2026- La muestra lleva arriba la etiqueta VISTA PREVIA -muestraConEtiqueta-.
                Antes: {!conCuenta && con('lectura') && <MuestraLectura ajustes={ajustesLectura} />} */}
            {!conCuenta && muestraConEtiqueta}
            <div className="dock-panel-cuerpo">
              {/* -orden 2, punto 6, 26-10-2026- Sigo+ arriba de todo. Sale aunque TarjetaCuenta no
                  se dibuje -configuracionLista()-. Si paga con sesión, la fila va dentro de TarjetaCuenta. */}
              {/* Con TarjetaCuenta: Sigo+ va dentro del cuerpo, encima de la cuenta. */}
              {conSigo && conCuenta && <BloqueSigo mostrarAviso={mostrarAviso} apretada={comoPantalla} />}
              {conCuenta && (
                <>
                  <TarjetaCuenta hostMenus={hostMenus} />
                  {origen !== 'grabar' && <SelectorModoLectura />}
                  {/* -mejoras-claridad, 21-10-2026- Antes: {con('lectura') && <MuestraLectura ajustes={ajustesLectura} />} */}
                  {muestraConEtiqueta}
                </>
              )}
              {/* -orden B, 20-10-2026- La tarjeta de la cuenta, arriba de todo, en las mismas puertas de la
                  orden A -conAcerca y configuracionLista()- y sin título de sección. */}
              {/* -corrección del 20-10-2026- La tarjeta sube arriba del selector -ver más arriba-.
                  Antes: {conAcerca && configuracionLista() && <TarjetaCuenta hostMenus={hostMenus} />} */}
              {con('lectura') && (
                <>
                  <h3 className="dock-seccion">{t('seccionLectura')}</h3>
                  {/* Antes: FilasLectura iba suelto bajo h3.dock-seccion */}
                  {/* -cuadro pequeño, 22-12-2026- En la pantalla propia, las fichas vivas; en el panel de Leer y Grabar, las filas. */}
                  {comoPantalla ? (
                    <FichasLectura ajustes={ajustesLectura} anclas={anclasLectura} dialogo={menu} setDialogo={setMenu} />
                  ) : (
                  <div className="tarjeta-seccion-ajustes">
                    <FilasLectura
                      ajustes={ajustesLectura}
                      anclas={anclasLectura}
                      dialogo={menu}
                      setDialogo={setMenu}
                    />
                  </div>
                  )}
                </>
              )}
              {con('video') && video && (
                <>
                  <h3 className="dock-seccion">{t('seccionVideo')}</h3>
                  {/* Antes: las filas de la sección video iban sueltas bajo h3.dock-seccion */}
                  {/* -cuadro pequeño, 22-12-2026- En la pantalla propia va en segmentos, como Ayuda. Antes: <div className="tarjeta-seccion-ajustes"> */}
                  <div className={`tarjeta-seccion-ajustes${comoPantalla ? ' segmentos-ajustes' : ''}`}>
                    {/* Calidad, con la misma condición de hoy -hayCalidad-. Sin ícono: Calidad no tiene uno en
                        Sigo, y no se dibuja ninguno nuevo; el hueco del ícono queda para que alinee. */}
                    {mostrarCalidad && (
                      <div className="envoltorio-fila-con-menu" ref={anclaCalidad}>
                        <FilaAjuste
                          testid="fila-calidad"
                          icono={<span />}
                          nombre={t('calidad')}
                          valor={video.calidadVideo}
                          onClick={() => alternarMenu('calidad')}
                        />
                      </div>
                    )}
                    {/* -tomas-largas, 15-10-2026, decisión de Javier- Los subtítulos se eligen SOLO en el visor; se quita la fila Subtítulos de Ajustes -sección Video-. Antes:
                    <div className="envoltorio-fila-con-menu" ref={anclaSubtitulos}>
                      <FilaAjuste
                        testid="fila-subtitulos"
                        icono={<IconoSubtitulos tamano={22} />}
                        nombre={t('subtitulos')}
                        valor={t(CLAVE_SUBTITULO[estiloSub])}
                        onClick={() => alternarMenu('subtitulos')}
                      />
                    </div>
                    */}
                    <FilaAjuste
                      testid="fila-estabilizar"
                      icono={<span />}
                      nombre={t('estabilizar')}
                      explicacion={video.soportaEstabilizacion === false ? t('gestosNoDisponible') : t('estabilizarExplicacion')}
                      extra={(
                        <Interruptor
                          encendido={video.soportaEstabilizacion === false ? false : (video.estabilizar !== false)}
                          onCambiar={(v: boolean) => video.setEstabilizar?.(v)}
                          etiqueta={t('estabilizar')}
                          testid="switch-estabilizar"
                          deshabilitado={video.soportaEstabilizacion === false}
                        />
                      )}
                    />
                  </div>
                </>
              )}
              {con('pantalla') && (
                <>
                  <h3 className="dock-seccion">{t('seccionPantalla')}</h3>
                  {/* Antes: FilasPantalla iba suelto bajo h3.dock-seccion */}
                  {/* -cuadro pequeño, 22-12-2026- En la pantalla propia, Espejo y Mostrar tiempo son fichas que son el interruptor. */}
                  {comoPantalla ? (
                    <FichasPantalla ajustes={ajustesLectura} />
                  ) : (
                  <div className="tarjeta-seccion-ajustes">
                    <FilasPantalla ajustes={ajustesLectura} />
                  </div>
                  )}
                </>
              )}
              {con('apariencia') && (
                <>
                  <h3 className="dock-seccion">{t('seccionApariencia')}</h3>
                  {/* Antes: las filas de apariencia iban sueltas bajo h3.dock-seccion */}
                  {/* -cuadro pequeño, 22-12-2026- En la pantalla propia, Tema e Idioma son fichas bajas que abren su cuadro. */}
                  {comoPantalla ? (
                    <div className="fichas-ajustes fichas-bajas" data-testid="fichas-apariencia">
                      <FichaBaja
                        testid="fila-tema"
                        anclaRef={anclaTema}
                        icono={<IconoTema tamano={22} />}
                        nombre={t('tema')}
                        valor={tema === 'claro' ? t('temaClaro') : t('temaOscuro')}
                        onClick={() => alternarMenu('tema')}
                      />
                      <FichaBaja
                        testid="fila-idioma"
                        anclaRef={anclaIdioma}
                        icono={<IconoIdioma tamano={22} />}
                        nombre={t('idiomaDeLaApp')}
                        valor={ENDONIMO_IDIOMA[idioma]}
                        onClick={() => alternarMenu('idioma')}
                      />
                    </div>
                  ) : (
                  <div className="tarjeta-seccion-ajustes">
                    <div className="envoltorio-fila-con-menu" ref={anclaTema}>
                      <FilaAjuste
                        testid="fila-tema"
                        icono={<IconoTema tamano={22} />}
                        nombre={t('tema')}
                        valor={tema === 'claro' ? t('temaClaro') : t('temaOscuro')}
                        onClick={() => alternarMenu('tema')}
                      />
                    </div>
                    <div className="envoltorio-fila-con-menu" ref={anclaIdioma}>
                      <FilaAjuste
                        testid="fila-idioma"
                        icono={<IconoIdioma tamano={22} />}
                        nombre={t('idiomaDeLaApp')}
                        // -portugues-app, punto 3, 2026-10-22- Antes: valor={idioma === 'es' ? 'Español' : 'English'}
                        valor={ENDONIMO_IDIOMA[idioma]}
                        onClick={() => alternarMenu('idioma')}
                      />
                    </div>
                  </div>
                  )}
                </>
              )}
              {/* -cuenta-google, orden A, 20-10-2026- Cuenta, entre Apariencia y Ayuda. Sale en las mismas
                  puertas que Ayuda -conAcerca- y SOLO si los datos de Firebase ya están -configuracionLista()-:
                  mientras digan "PENDIENTE", la sección no existe. */}
              {/* -orden B, 20-10-2026, decisión de Javier: «está oculta»- La cuenta sube arriba de todo, como
                  una tarjeta sin título, justo debajo de «Ajustes» -TarjetaCuenta, al comienzo del cuerpo-.
                  Antes: {conAcerca && configuracionLista() && <SeccionCuenta />} */}
              {/* -ubicación Sigo+, 2026-10-29- Con Sigo+ activo: sección antes de Ayuda
                  (Administrar + estado Activa). Antes: fila «Sigo+ activo · Administrar» arriba /
                  dentro de TarjetaCuenta. Motivo: administración junto a Ayuda, no en la tarjeta. */}
              {conAcerca && conSuscripcion && (
                <>
                  <h3 className="dock-seccion">{t('seccionSigo')}</h3>
                  {/* -cuadro pequeño, 22-12-2026- En segmentos en la pantalla propia. Antes: <div className="tarjeta-seccion-ajustes" data-testid="seccion-sigo-mas"> */}
                  <div className={`tarjeta-seccion-ajustes${comoPantalla ? ' segmentos-ajustes' : ''}`} data-testid="seccion-sigo-mas">
                    {/* -Sigo+ para siempre, 25-12-2026- Quien compró para siempre no tiene nada que administrar: la fila
                        «Sigo+ para siempre · Activo», sin toque -sin flecha, sin onda y sin rol de botón-, como la fila de
                        Versión. Con una suscripción, la de siempre. Antes, siempre la FilaAjuste de abajo. */}
                    {esParaSiempre(estadoSub) ? (
                      <div className="fila-ajuste" data-testid="fila-sigo-para-siempre">
                        <span className="fila-ajuste-icono" aria-hidden="true"><IconoEstrella tamano={22} /></span>
                        <div className="fila-ajuste-textos">
                          <div className="fila-ajuste-nombre">{t('sigoParaSiempre')}</div>
                        </div>
                        <span className="fila-ajuste-valor">{t('sigoEstadoActivo')}</span>
                      </div>
                    ) : (
                    <FilaAjuste
                      testid="fila-administrar-suscripcion"
                      icono={<IconoEstrella tamano={22} />}
                      nombre={t('administrarSuscripcion')}
                      valor={t('sigoEstadoActiva')}
                      onClick={() => { void abrirCentroDeCliente() }}
                    />
                    )}
                    {sinVerificarSigo && (
                      <div className="fila-sigo-activo-micro" data-testid="sigo-sin-conexion">
                        {t('sinConexionVerificar')}
                      </div>
                    )}
                  </div>
                </>
              )}
              {/* -guia-sigo- Ayuda y comentarios, arriba de Acerca. */}
              {conAcerca && (
                <>
                  <h3 className="dock-seccion">{t('seccionAyuda')}</h3>
                  {/* -cuadro pequeño, 22-12-2026- En segmentos en la pantalla propia. Antes: <div className="tarjeta-seccion-ajustes"> */}
                  <div className={`tarjeta-seccion-ajustes${comoPantalla ? ' segmentos-ajustes' : ''}`}>
                    <FilaAjuste
                      testid="fila-ayuda"
                      icono={<IconoAyuda tamano={22} />}
                      nombre={t('ayuda')}
                      // -portugues-app, punto 3, 2026-10-22- Antes: onClick={() => abrirEnlace(idioma === 'es' ? 'https://sigoteleprompter.com/ayuda' : 'https://sigoteleprompter.com/en/help')}
                      onClick={() => abrirEnlace(enlaces.ayuda)}
                    />
                    <FilaAjuste
                      testid="fila-comentarios"
                      nombre={t('enviarComentarios')}
                      icono={<IconoCorreo tamano={22} />}
                      // -portugues-app, punto 3, 2026-10-22- Antes: onClick={() => abrirEnlace('mailto:' + (idioma === 'es' ? 'hola@sigoteleprompter.com' : 'hello@sigoteleprompter.com'))}
                      onClick={() => abrirEnlace('mailto:' + enlaces.correo)}
                    />
                    {/* -restauración, 2026-10-29- Con suscripción activa la restauración queda
                        en el Customer Center; se quita el botón duplicado. Sin suscripción se
                        conserva. Antes: FilaAjuste fila-restaurar-compras siempre visible. */}
                    {!conSuscripcion && (
                      <FilaAjuste
                        testid="fila-restaurar-compras"
                        nombre={t('restaurarCompras')}
                        icono={<IconoRepetir tamano={22} />}
                        onClick={() => {
                          void restaurarCompras().then((ok) => {
                            mostrarAviso?.(t(ok ? 'restaurarListo' : 'restaurarNada'), { duracionMs: 4000 })
                          })
                        }}
                      />
                    )}
                  </div>
                </>
              )}
              {conAcerca && (
                <>
                  <h3 className="dock-seccion">{t('seccionAcerca')}</h3>
                  {/* Antes: FilaAjuste acerca-de-sigo iba suelta bajo h3.dock-seccion */}
                  {/* -cuadro pequeño, 22-12-2026- En segmentos en la pantalla propia. Antes: <div className="tarjeta-seccion-ajustes"> */}
                  <div className={`tarjeta-seccion-ajustes${comoPantalla ? ' segmentos-ajustes' : ''}`}>
                    <FilaAjuste
                      testid="fila-acerca-de-sigo"
                      icono={<IconoInfo tamano={22} />}
                      nombre={t('acercaDeSigo')}
                      onClick={() => {
                        setMenu(null)
                        setAcerca(true)
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          </>
        )}
        </EnvoltorioPantalla>
        {/* -como-las-mejores, bloque E, 21-12-2026- La capa de la opción: siempre montada en la pantalla propia -así su lugar existe antes de
            abrir-, a la vista solo con una opción abierta. */}
        {/* -cuadro pequeño, 22-12-2026- Sin la capa de la opción: las opciones vuelven al cuadro pegado a su fila. Antes:
        {comoPantalla && (
          <div
            ref={capaOpcionRef}
            className={`ajustes-capa ajustes-capa-opcion${menu !== null ? ' abierta' : ''}`}
            data-testid="ajustes-opcion"
            aria-hidden={menu === null ? true : undefined}
          >
            <div className="ajustes-barra con-titulo">
              <button
                type="button"
                className="ajustes-atras"
                data-testid="btn-volver-opcion"
                aria-label={t('volver')}
                onClick={cerrarMenu}
              >
                <IconoAtras tamano={22} />
              </button>
            </div>
            <div className="ajustes-desplazable">
              {menu !== null && <h3 className="ajustes-titulo-grande">{t(TITULO_OPCION[menu])}</h3>}
              <div className="tarjeta-seccion-ajustes ajustes-elecciones" ref={setLugarOpcion} />
            </div>
          </div>
        )}
        */}
      </div>

      {/* Los menús de las filas, afuera del vidrio -un fixed adentro de un ancestro que desenfoca se
          coloca contra él y no contra la pantalla-, en el lugar que pone el envoltorio. */}
      {/* -como-las-mejores, bloque E, 21-12-2026- En la pantalla propia, las elecciones van a la capa de la opción. Antes:
          {menus && (hostMenus ? createPortal(menus, hostMenus) : menus)} */}
      {/* -cuadro pequeño, 22-12-2026- Sin el contexto de la subpantalla: el cuadro va pegado a su fila en todas las puertas. Antes:
      <ContextoSubpantallaAjustes.Provider value={comoPantalla ? lugarOpcion : null}>
        {menus && (hostMenus ? createPortal(menus, hostMenus) : menus)}
      </ContextoSubpantallaAjustes.Provider> */}
      {menus && (hostMenus ? createPortal(menus, hostMenus) : menus)}

      {/* Licencias sigue siendo su propia pantalla, encima de todo y con el tema de la app. */}
      {licencias && createPortal(<PantallaLicencias onCerrar={() => setLicencias(false)} />, document.body)}
    </>
  )
}

// -como-las-mejores, bloque E, 21-12-2026- El título de cada opción en su pantalla: el mismo nombre de su fila.
// -cuadro pequeño, 22-12-2026- Sin uso: las opciones volvieron al cuadro. Se queda por si se vuelve a la pantalla de la opción.
const TITULO_OPCION: Record<Exclude<MenuPanel, null>, ClaveTexto> = {
  letra: 'tamanoLetra',
  tipo: 'tipografia',
  ancho: 'anchoTexto',
  colores: 'coloresLectura',
  calidad: 'calidad',
  subtitulos: 'subtitulos',
  tema: 'tema',
  idioma: 'idiomaDeLaApp'
}

// -como-las-mejores, bloque E, 21-12-2026- En la pantalla propia, la capa de Ajustes con su lista que se desplaza; afuera, nada: el
// contenido va como siempre.
function EnvoltorioPantalla({
  comoPantalla,
  capaRef,
  onBajar,
  children
}: {
  comoPantalla: boolean
  capaRef: React.MutableRefObject<HTMLDivElement | null>
  onBajar: (k: number) => void
  children: React.ReactNode
}) {
  if (!comoPantalla) return <>{children}</>
  return (
    <div className="ajustes-capa" ref={capaRef}>
      <div
        className="ajustes-desplazable"
        data-testid="ajustes-desplazable"
        onScroll={(e) => onBajar(Math.max(0, Math.min(1, (e.currentTarget as HTMLDivElement).scrollTop / 70)))}
      >
        {children}
      </div>
    </div>
  )
}

// DONDE NO HAY DOCK -portada, editor, la ficha Más de lado y en tableta-: el mismo panel en el mismo
// vidrio, abajo, del alto que pide su contenido. No oscurece: la capa de atrás es transparente y tocarla
// lo cierra, como la X.
export function PanelAjustesFlotante({
  origen,
  onCerrar,
  ...resto
}: Omit<React.ComponentProps<typeof PanelAjustes>, 'hostMenus' | 'animar'>) {
  const [hostMenus, setHostMenus] = useState<HTMLDivElement | null>(null)
  const conMovimiento = !movimientoApagado()
  const layout = useLayout()
  const deLado = layout === 'tel-h' || layout === 'tab-h'
  // -ÚLTIMOS DETALLES DEL PR #87, 11-10-2026, Javier en el Redmi- Lo que cambia según dónde se abre, medido al
  // abrir:
  //   portada → el panel empieza debajo de la cabecera de la biblioteca -la marca y el engranaje enteros a la
  //             vista-; si el contenido no cabe, la lista se desplaza por dentro.
  //   de lado → 480 de ancho como máximo -styles-ajustes.css, .de-lado-, alineado con el borde de la ficha
  //             que lo abrió -Más en Leer, Ajustes de la segunda fila en Grabar-, del lado en que está.
  const [colocacion, setColocacion] = useState<React.CSSProperties>({})
  // -como-las-mejores, bloque E, 21-12-2026- Desde la portada y el editor, Ajustes es una pantalla propia, de borde a borde y con el tema de
  // la app: ni vidrio, ni colocación junto a la cabecera. La ficha Más de lado y en tableta siguen con el panel.
  const comoPantalla = esDialogoDeAjustes(origen)
  useLayoutEffect(() => {
    const estilo: React.CSSProperties = {}
    if (comoPantalla) {
      setColocacion(estilo)
      return
    }
    if (origen === 'portada') {
      const cabeza = document.querySelector('.portada-cabeza')
      const abajo = cabeza ? cabeza.getBoundingClientRect().bottom : 0
      // Si la cabecera se fue con el desplazamiento -abajo ≤ 0- queda el tope de siempre, el de la hoja.
      if (abajo > 0) {
        estilo.maxHeight = `calc(100% - ${Math.ceil(abajo)}px - var(--aire-2) - 10px - env(safe-area-inset-bottom, 0px))`
      }
    }
    if (deLado) {
      const ficha = document.querySelector('[data-testid="ficha-mas"], [data-testid="ficha-ajustes"]')
      const r = ficha ? ficha.getBoundingClientRect() : null
      const ancho = window.innerWidth
      if (r && r.left + r.width / 2 < ancho / 2) {
        estilo.left = `${Math.round(r.left)}px`
        estilo.right = 'auto'
      } else if (r) {
        estilo.right = `${Math.round(ancho - r.right)}px`
        estilo.left = 'auto'
      } else {
        estilo.left = 'auto'
      }
    }
    setColocacion(estilo)
  }, [origen, deLado, comoPantalla])
  if (comoPantalla) {
    return (
      <>
        <div
          className="panel-ajustes-flotante pantalla-ajustes"
          data-testid="panel-ajustes-flotante"
          data-origen={origen}
          style={conMovimiento ? { animation: `ajustesEntra ${MS_EJE_COMPARTIDO}ms cubic-bezier(0.2, 0, 0, 1) backwards` } : undefined}
          onClick={(e) => e.stopPropagation()}
        >
          <PanelAjustes origen={origen} onCerrar={onCerrar} {...resto} hostMenus={hostMenus} animar={false} comoPantalla />
        </div>
        <div className="menus-dock" ref={setHostMenus} />
      </>
    )
  }
  return (
    <>
      <button
        type="button"
        className="capa-panel-ajustes"
        data-testid="capa-panel-ajustes"
        aria-label={t('cerrar')}
        onClick={(e) => {
          e.stopPropagation()
          onCerrar()
        }}
      >
        {/* -últimos detalles- En el editor, entre el borde de abajo del panel y la barra del sistema asomaba el
            texto del guion: esa franja queda tapada con el suelo, como en Leer y Grabar, donde detrás está el
            lienzo. Es parte de la capa: tocarla cierra el panel, igual que afuera. */}
        {origen === 'editor' && <span className="franja-bajo-panel-ajustes" aria-hidden="true" />}
      </button>
      <div
        // Antes -hasta 2026-10-11-: className="panel-ajustes-flotante"
        className={`panel-ajustes-flotante${deLado ? ' de-lado' : ''}`}
        data-testid="panel-ajustes-flotante"
        data-origen={origen}
        // El vidrio es oscuro siempre, como el dock: adentro manda el tema oscuro.
        data-tema="oscuro"
        // Sube desde abajo con la misma animación del dock; sin movimiento si el sistema lo pide. Con relleno
        // backwards y no both: terminada, la animación no deja opacidad ni transformación puestas en la caja
        // del vidrio -con both la caja quedaba como raíz del fondo y su ::before no desenfocaba lo de atrás,
        // visto en Chromium con GPU-.
        // Antes -hasta 2026-10-11-: style={conMovimiento ? { animation: ... } : undefined}, sin colocación.
        style={conMovimiento ? { ...colocacion, animation: `dock-crece ${MS_CHICO}ms ${CURVA_RESORTE} backwards` } : colocacion}
        onClick={(e) => e.stopPropagation()}
      >
        <PanelAjustes origen={origen} onCerrar={onCerrar} {...resto} hostMenus={hostMenus} animar={false} />
      </div>
      <div data-tema="oscuro" className="menus-dock" ref={setHostMenus} />
    </>
  )
}

// LA SECCIÓN CUENTA -orden A «Entrar con Google», 20-10-2026-. Con las mismas filas y tarjetas que las
// demás secciones: FilaAjuste, .tarjeta-seccion-ajustes y la fila sin botón de Versión. El diálogo de
// borrar usa las clases del diálogo de permiso -DialogoPermiso: .capa-dialogo-microfono, .dialogo-ajustes,
// .botones-dialogo, .boton-dialogo-. Todavía no se respalda nada: eso es la orden B.
const TEXTO_ERROR_CUENTA: Record<ErrorCuenta, ClaveTexto> = {
  sinCuenta: 'cuentaErrorSinCuenta',
  sinRed: 'cuentaErrorSinRed',
  otro: 'cuentaErrorOtro'
}

// -orden B, 20-10-2026- SeccionCuenta pasa a ser TarjetaCuenta, más abajo: una tarjeta arriba de todo, sin
// título; sin sesión, la bienvenida; con sesión, una fila de dos líneas con menú. Antes:
// function SeccionCuenta() {
//   const estado = useSyncExternalStore(suscribirCuenta, estadoCuenta, estadoCuenta)
//   // La línea de la sección: un error, o «Tus guiones se quedan en este teléfono.» al cerrar sesión.
//   const [linea, setLinea] = useState<ClaveTexto | null>(null)
//   const [confirmarBorrar, setConfirmarBorrar] = useState(false)
//
//   function mostrar(r: ResultadoCuenta) {
//     // Cancelar no muestra nada.
//     setLinea('error' in r ? TEXTO_ERROR_CUENTA[r.error] : null)
//   }
//
//   return (
//     <>
//       <h3 className="dock-seccion">{t('seccionCuenta')}</h3>
//       <div className="tarjeta-seccion-ajustes" data-testid="seccion-cuenta">
//         {estado.tipo === 'conSesion' ? (
//           <>
//             <div className="fila-ajuste" data-testid="fila-cuenta-correo">
//               <span className="fila-ajuste-icono" aria-hidden="true"><IconoCorreo tamano={22} /></span>
//               <div className="fila-ajuste-nombre">{estado.correo}</div>
//             </div>
//             {/* Cerrar sesión no pregunta: no se pierde nada. */}
//             <FilaAjuste
//               testid="fila-cerrar-sesion"
//               icono={<span />}
//               nombre={t('cerrarSesion')}
//               onClick={() => {
//                 void salir().then((r) => setLinea('error' in r ? TEXTO_ERROR_CUENTA[r.error] : 'cuentaGuionesSeQuedan'))
//               }}
//             />
//             {/* En el rojo de borrar, como «Borrar» del menú del editor -.peligro, styles-ajustes.css-. */}
//             <div className="fila-cuenta-borrar peligro">
//               <FilaAjuste
//                 testid="fila-borrar-cuenta"
//                 icono={<IconoTacho tamano={22} strokeWidth={1.6} />}
//                 nombre={t('borrarCuenta')}
//                 onClick={() => setConfirmarBorrar(true)}
//               />
//             </div>
//           </>
//         ) : (
//           <div className="fila-cuenta-entrar">
//             <BotonContinuarConGoogle
//               deshabilitado={estado.tipo === 'entrando'}
//               onClick={() => {
//                 setLinea(null)
//                 void entrar().then(mostrar)
//               }}
//             />
//             <div className="fila-ajuste-explicacion">{t('cuentaRespaldoLinea')}</div>
//           </div>
//         )}
//         {linea && <div className="fila-ajuste-explicacion linea-cuenta" data-testid="linea-cuenta" role="status">{t(linea)}</div>}
//       </div>
//       {confirmarBorrar && createPortal(
//         <div className="capa-dialogo-microfono" onClick={() => setConfirmarBorrar(false)} data-testid="capa-dialogo-borrar-cuenta">
//           <div
//             className="dialogo-ajustes"
//             data-testid="dialogo-borrar-cuenta"
//             role="dialog"
//             aria-modal="true"
//             aria-label={t('borrarCuentaTitulo')}
//             onClick={(e) => e.stopPropagation()}
//           >
//             <h3 className="dialogo-ajustes-titulo">{t('borrarCuentaTitulo')}</h3>
//             <p className="texto-dialogo">{t('borrarCuentaTexto')}</p>
//             <div className="botones-dialogo">
//               <button type="button" className="boton-dialogo" data-testid="btn-borrar-cuenta-cancelar" onClick={() => setConfirmarBorrar(false)}>
//                 {t('cancelar')}
//               </button>
//               <button
//                 type="button"
//                 className="boton-dialogo lleno"
//                 data-testid="btn-borrar-cuenta-confirmar"
//                 onClick={() => {
//                   setConfirmarBorrar(false)
//                   void borrarCuenta().then(mostrar)
//                 }}
//               >
//                 {t('borrarCuenta')}
//               </button>
//             </div>
//           </div>
//         </div>,
//         document.body
//       )}
//     </>
//   )
// }

// LA TARJETA DE LA CUENTA -orden B, 20-10-2026, decisión de Javier: «está oculta», «ponle mucho ojo a lo
// estético»-. Lo primero que se ve al abrir Ajustes, con las tarjetas, letras y colores del panel
// -styles-ajustes.css y sus variables-.
//   Sin sesión: el único lugar donde Sigo invita a crear la cuenta, así que primero el beneficio: título,
//     línea en el tono secundario y el botón oficial de Google.
//   Con sesión: el «list item» de dos líneas con avatar de Material 3 -m3.material.io/components/lists-:
//     un círculo de 40 px con la inicial del correo -NO la foto: no la pedimos y la política de privacidad
//     no la nombra-, el correo arriba y el estado de la copia de seguridad abajo. Al tocarla se abre el
//     menú anclado de Ajustes -MenuAdjuntoAjustes- con «Cerrar sesión» y «Borrar cuenta».
const TEXTO_FASE: Record<FaseRespaldo, ClaveTexto> = {
  completa: 'respaldoCompleto',
  subiendo: 'respaldoSubiendo',
  esperando: 'respaldoEsperando'
}


// -orden 2, punto 6, 26-10-2026- Quien no paga: tarjeta Sigo+.
// -ubicación Sigo+, 2026-10-29- Antes: quien paga sin sesión veía fila Administrar arriba
// (tarjeta-sigo-activo); quien paga con sesión, la fila dentro de TarjetaCuenta.
// Motivo: administración pasa a la sección Sigo+ antes de Ayuda; arriba solo la invitación
// para quien no tiene suscripción.
// -«Sigo+ se nota», 22-11-2026- Al pagar, en este mismo lugar va la bienvenida A2 -BienvenidaSigoMas-, si
// está pendiente; cerrada, no queda nada arriba -la administración sigue en la sección Sigo+ antes de Ayuda-.
// Mientras este bloque está montado, Ajustes avisa que está abierto: la bienvenida sale solo aquí.
// Antes: if (paga) return null
// -como-las-mejores, bloque E, 21-12-2026- apretada: la tarjeta de Sigo+ de la pantalla propia. Antes:
// function BloqueSigo({ mostrarAviso: _mostrarAviso }: { mostrarAviso?: (msg: string, opciones?: { duracionMs?: number }) => void }) {
function BloqueSigo({ mostrarAviso: _mostrarAviso, apretada = false }: { mostrarAviso?: (msg: string, opciones?: { duracionMs?: number }) => void; apretada?: boolean }) {
  void _mostrarAviso
  const estadoSub = useSyncExternalStore(suscribirSuscripcion, estadoSuscripcion, estadoSuscripcion)
  useEffect(() => registrarAjustesConBienvenida(), [])
  const paga = estadoSub.tipo === 'conSuscripcion'
  if (paga) return <BienvenidaSigoMas lugar="ajustes" />
  // -como-las-mejores, bloque E, 21-12-2026- Antes: return <TarjetaSigoMas />
  return <TarjetaSigoMas apretada={apretada} />
}

// -«Sigo+ se nota», 22-11-2026, lámina settings-1 «tarjeta C1»- El párrafo se cambia por los cuatro beneficios de
// la oferta publicada, con su ícono; arriba «Sigo+» en Serif con el «+» en el rojo de la marca y, a la derecha,
// «7 días gratis» SOLO si ofertaTraePruebaGratis() da true -con false o null no va: nunca se promete una prueba
// sin saberla-. El botón «Ver Sigo+ →» abre la oferta como antes. Estilos: .tarjeta-sigo-mas, styles-ajustes.css.
// Antes:
//   const texto = conPrueba === false ? t('tarjetaSigoTextoSinPrueba') : t('tarjetaSigoTexto')
//   <div className="tarjeta-sigo-mas-cab"><span>{t('tarjetaSigoTitulo')}</span>
//     <span className="tarjeta-sigo-mas-punto" aria-hidden="true" /></div>
//   <p className="tarjeta-sigo-mas-texto">{texto}</p>
//   y el botón con {t('tarjetaSigoBoton')} sin flecha.
// Motivo: un párrafo no decía qué trae Sigo+; la tarjeta C1 muestra lo mismo que la oferta.
// -como-las-mejores, bloque E, 21-12-2026- LA TARJETA APRETADA, arriba de Ajustes como pantalla propia -dibujo aprobado
// 21-ajustes-sigomas-arriba.jpg-: «Sigo+» con su lema al lado, los cuatro beneficios en dos columnas con su nombre
// corto, el botón «Ver Sigo+» de 40 y el brillo en el canto. Antes: function TarjetaSigoMas() {
function TarjetaSigoMas({ apretada = false }: { apretada?: boolean }) {
  const [conPrueba, setConPrueba] = useState<boolean | null>(null)
  useEffect(() => {
    let vivo = true
    void ofertaTraePruebaGratis().then((v) => { if (vivo) setConPrueba(v) })
    return () => { vivo = false }
  }, [])
  // «Sigo+» con el «+» aparte, para darle el rojo de la marca: tarjetaSigoTitulo no cambia.
  const titulo = t('tarjetaSigoTitulo')
  const conMas = titulo.endsWith('+')
  return (
    // -como-las-mejores, bloque E, 21-12-2026- Antes: <div className="tarjeta-sigo-mas" data-testid="tarjeta-sigo-mas">
    <div className={`tarjeta-sigo-mas${apretada ? ' apretada' : ''}`} data-testid="tarjeta-sigo-mas">
      {/* -como-las-mejores, bloque C, 21-12-2026- Corrección de Javier: en Ajustes brilla la tarjeta entera, como el dibujo aprobado
          -ajustes-sigomas-brillo.mp4-, con el borde un pelo más grueso. Solo la ve quien no paga -BloqueSigo-. */}
      <Brillo lugar="sigoMas" grueso />
      <div className="tarjeta-sigo-mas-cab">
        <span className="tarjeta-sigo-mas-titulo" aria-label={titulo}>
          <span aria-hidden="true">{conMas ? titulo.slice(0, -1) : titulo}</span>
          {conMas && <span className="tarjeta-sigo-mas-mas" aria-hidden="true">+</span>}
        </span>
        {apretada && <span className="tarjeta-sigo-mas-lema">{t('tarjetaSigoLema')}</span>}
        {conPrueba === true && !apretada && (
          <span className="tarjeta-sigo-mas-etiqueta" data-testid="etiqueta-prueba-sigo-mas">{t('tarjetaSigoEtiquetaPrueba')}</span>
        )}
      </div>
      {apretada && (
        <ul className="tarjeta-sigo-mas-beneficios-cortos">
          <li><span className="tarjeta-sigo-mas-icono" aria-hidden="true"><IconoMicrofono tamano={16} strokeWidth={1.65} /></span>{t('tarjetaSigoCortoVoz')}</li>
          <li><span className="tarjeta-sigo-mas-icono" aria-hidden="true"><IconoCamaraVideo tamano={16} strokeWidth={1.65} /></span>{t('tarjetaSigoCortoTomas')}</li>
          <li><span className="tarjeta-sigo-mas-icono" aria-hidden="true"><IconoDestello tamano={16} strokeWidth={1.65} /></span>{t('tarjetaSigoCortoMarca')}</li>
          <li><span className="tarjeta-sigo-mas-icono" aria-hidden="true"><IconoSinSenal tamano={16} strokeWidth={1.65} /></span>{t('tarjetaSigoCortoSinSenal')}</li>
        </ul>
      )}
      {!apretada && (
      <ul className="tarjeta-sigo-mas-beneficios">
        <li>
          <span className="tarjeta-sigo-mas-icono" aria-hidden="true"><IconoMicrofono tamano={22} strokeWidth={1.65} /></span>
          <span>{t('tarjetaSigoBeneficioVoz')}</span>
        </li>
        <li>
          <span className="tarjeta-sigo-mas-icono" aria-hidden="true"><IconoCamaraVideo tamano={22} strokeWidth={1.65} /></span>
          <span>{t('tarjetaSigoBeneficioTomas')}</span>
        </li>
        <li>
          <span className="tarjeta-sigo-mas-icono" aria-hidden="true"><IconoDestello tamano={22} strokeWidth={1.65} /></span>
          <span>{t('tarjetaSigoBeneficioMarca')}</span>
        </li>
        <li>
          <span className="tarjeta-sigo-mas-icono" aria-hidden="true"><IconoSinSenal tamano={22} strokeWidth={1.65} /></span>
          <span>
            {t('tarjetaSigoBeneficioSinSenal')}
            <span className="tarjeta-sigo-mas-nota">{t('tarjetaSigoBeneficioSinSenalNota')}</span>
          </span>
        </li>
      </ul>
      )}
      <button
        type="button"
        className="tarjeta-sigo-mas-boton"
        data-testid="btn-ver-sigo-mas"
        onClick={() => { void abrirOferta('ajustes') }}
      >
        {/* El reflejo queda detrás del rótulo para mantenerlo legible. Antes: {t('tarjetaSigoBoton')} */}
        {/* -«Sigo+ se nota»- La flecha va aparte, escondida para TalkBack: tarjetaSigoBoton no cambia.
            Antes: <span className="tarjeta-sigo-mas-boton-texto">{t('tarjetaSigoBoton')}</span> */}
        {/* -revisión del PR 179, 22-11-2026- La flecha a 12 px del rótulo, como en la lámina -.cta, gap 12-.
            Antes: {t('tarjetaSigoBoton')}<span aria-hidden="true"> →</span>, con un espacio. */}
        <span className="tarjeta-sigo-mas-boton-texto">{t('tarjetaSigoBoton')}<span className="tarjeta-sigo-mas-flecha" aria-hidden="true">→</span></span>
      </button>
    </div>
  )
}

// Antes 2026-10-29: FilaSigoActivo (testid fila-sigo-activo, texto sigoActivo «Sigo+ activo · Administrar»).
// Motivo: administración y estado «Activa» viven en la sección Sigo+ antes de Ayuda.
// function FilaSigoActivo() { ... }

function TarjetaCuenta({ hostMenus }: { hostMenus: HTMLElement | null }) {
  const estado = useSyncExternalStore(suscribirCuenta, estadoCuenta, estadoCuenta)
  // Antes 2026-10-29: const estadoSub = useSyncExternalStore(suscribirSuscripcion, ...)
  // para mostrarFilaSigoActivoEnCuenta. Motivo: la fila salió de la tarjeta.
  // -borrar-cuenta-suscripcion, 31-10-2026- Vuelve la suscripción al store de la tarjeta para el
  // aviso del diálogo de borrar. Antes: (sin esta línea; solo el comentario de arriba).
  // Motivo: con Sigo+ el diálogo muestra aviso y botón a Play; sin suscribirse no se redibuja.
  const estadoSub = useSyncExternalStore(suscribirSuscripcion, estadoSuscripcion, estadoSuscripcion)
  void estadoSub
  const respaldo = useSyncExternalStore(suscribirRespaldo, estadoRespaldo, estadoRespaldo)
  // Debajo de la tarjeta, como en la orden A: un error, o el aviso de que se cerró la sesión.
  const [linea, setLinea] = useState<ClaveTexto | null>(null)
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [confirmarBorrar, setConfirmarBorrar] = useState(false)
  const anclaFila = useRef<HTMLDivElement>(null)

  function mostrar(r: ResultadoCuenta) {
    // Cancelar no muestra nada.
    setLinea('error' in r ? TEXTO_ERROR_CUENTA[r.error] : null)
  }

  const menu = menuAbierto && (
    <MenuAdjuntoAjustes anclaRef={anclaFila} onCerrar={() => setMenuAbierto(false)} testid="menu-cuenta">
      <div className="lista-menu-adjunto">
        {/* Cerrar sesión no pregunta: no se pierde nada. */}
        <button
          type="button"
          className="fila-menu-adjunto"
          data-testid="btn-cerrar-sesion"
          onClick={() => {
            setMenuAbierto(false)
            void salir().then((r) => setLinea('error' in r ? TEXTO_ERROR_CUENTA[r.error] : 'cuentaGuionesSeQuedan'))
          }}
        >
          <span className="fila-menu-adjunto-etiqueta">{t('cerrarSesion')}</span>
        </button>
        {/* En el rojo de borrar, como «Borrar» del menú del editor -.peligro, styles-ajustes.css-. */}
        <button
          type="button"
          className="fila-menu-adjunto peligro"
          data-testid="btn-borrar-cuenta"
          onClick={() => {
            setMenuAbierto(false)
            setConfirmarBorrar(true)
          }}
        >
          <span className="fila-menu-adjunto-etiqueta">{t('borrarCuenta')}</span>
        </button>
      </div>
    </MenuAdjuntoAjustes>
  )

  return (
    <>
      <div className="tarjeta-seccion-ajustes tarjeta-cuenta" data-testid="seccion-cuenta">
        {estado.tipo === 'conSesion' ? (
          <div className="envoltorio-fila-con-menu" ref={anclaFila}>
            <button
              type="button"
              className="fila-ajuste fila-cuenta"
              data-testid="fila-cuenta"
              aria-haspopup="menu"
              aria-expanded={menuAbierto}
              onClick={() => setMenuAbierto(!menuAbierto)}
            >
              <span className="avatar-cuenta" aria-hidden="true">{(estado.correo.trim()[0] ?? '?').toUpperCase()}</span>
              <span className="fila-ajuste-textos fila-cuenta-textos">
                <span className="fila-ajuste-nombre fila-cuenta-correo" data-testid="fila-cuenta-correo">{estado.correo}</span>
                {/* -corrección del 20-10-2026, visto en el Redmi- Clase propia: .fila-ajuste-explicacion se
                    esconde dentro de los paneles -.dock-listo y .panel-ajustes-flotante, styles-ajustes.css- y la
                    línea no se veía. Antes: <span className="fila-ajuste-explicacion" data-testid="estado-respaldo"> */}
                <span className="linea-secundaria-cuenta" data-testid="estado-respaldo">
                  {t(respaldo.demasiadoLargo ? 'respaldoDemasiadoLargo' : TEXTO_FASE[respaldo.fase])}
                </span>
              </span>
            </button>
          </div>
        ) : (
          <div className="bienvenida-cuenta">
            <h3 className="bienvenida-cuenta-titulo">{t('cuentaBienvenidaTitulo')}</h3>
            <p className="bienvenida-cuenta-linea">{t('cuentaRespaldoLinea')}</p>
            <BotonContinuarConGoogle
              deshabilitado={estado.tipo === 'entrando'}
              onClick={() => {
                setLinea(null)
                void entrar().then(mostrar)
              }}
            />
          </div>
        )}
        {/* Antes 2026-10-29: {mostrarFilaSigoActivoEnCuenta(estado.tipo, estadoSub.tipo) && <FilaSigoActivo />}
            Motivo: administración de Sigo+ pasa a la sección Sigo+ antes de Ayuda; la cuenta
            de Google conserva ubicación y funcionamiento. */}
      </div>
      {/* -corrección del 20-10-2026- La misma causa: .fila-ajuste-explicacion escondida en los paneles; desde la
          orden A no se veía. Antes: <div className="fila-ajuste-explicacion linea-cuenta" ...> */}
      {linea && <div className="linea-secundaria-cuenta linea-cuenta" data-testid="linea-cuenta" role="status">{t(linea)}</div>}
      {menu && (hostMenus ? createPortal(menu, hostMenus) : menu)}
      {confirmarBorrar && createPortal(
        <div className="capa-dialogo-microfono" onClick={() => setConfirmarBorrar(false)} data-testid="capa-dialogo-borrar-cuenta">
          <div
            className="dialogo-ajustes"
            data-testid="dialogo-borrar-cuenta"
            role="dialog"
            aria-modal="true"
            aria-label={t('borrarCuentaTitulo')}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="dialogo-ajustes-titulo">{t('borrarCuentaTitulo')}</h3>
            {/* -orden B, 20-10-2026- Dos párrafos, el patrón de Material 3: qué se pierde y que no se deshace;
                después, que el teléfono no se toca. Antes: <p className="texto-dialogo">{t('borrarCuentaTexto')}</p> */}
            <p className="texto-dialogo">{t('borrarCuentaTexto')}</p>
            <p className="texto-dialogo">{t('borrarCuentaTexto2')}</p>
            {/* -borrar-cuenta-suscripcion, 31-10-2026- Con Sigo+, aviso de que la suscripción sigue
                y botón a Google Play. Tocar el botón no cierra el diálogo; Cancelar y Borrar igual.
                Borrar no exige cancelar antes. Sin Sigo+, el diálogo queda como antes.
                Antes: (solo los dos párrafos y .botones-dialogo; sin aviso ni botón a Play).
                Motivo: borrar la cuenta no cancela el cobro en Play; Play pide detallar pasos
                adicionales -support.google.com/googleplay/android-developer/answer/13327111-. */}
            {/* -Sigo+ para siempre, 25-12-2026- Quien compró para siempre no tiene cobro que cancelar: su aviso dice que la
                compra queda en Google Play, sin el botón. Con una suscripción -también con las dos a la vez-, lo de
                siempre. Antes: {tieneSuscripcion() && ( */}
            {esParaSiempre(estadoSub) && (
              <p className="texto-dialogo" data-testid="aviso-borrar-cuenta-para-siempre">{t('borrarCuentaAvisoParaSiempre')}</p>
            )}
            {tieneSuscripcion() && !esParaSiempre(estadoSub) && (
              <>
                <p className="texto-dialogo" data-testid="aviso-borrar-cuenta-suscripcion">{t('borrarCuentaAvisoSuscripcion')}</p>
                <button
                  type="button"
                  className="boton-dialogo"
                  data-testid="btn-borrar-cuenta-google-play"
                  onClick={() => abrirEnlace('https://play.google.com/store/account/subscriptions')}
                >
                  {t('borrarCuentaIrAGooglePlay')}
                </button>
              </>
            )}
            <div className="botones-dialogo">
              <button type="button" className="boton-dialogo" data-testid="btn-borrar-cuenta-cancelar" onClick={() => setConfirmarBorrar(false)}>
                {t('cancelar')}
              </button>
              <button
                type="button"
                className="boton-dialogo lleno"
                data-testid="btn-borrar-cuenta-confirmar"
                onClick={() => {
                  setConfirmarBorrar(false)
                  // -orden B- Si falla, «No se pudo borrar la cuenta», no «No se pudo entrar».
                  // Antes: void borrarCuenta().then(mostrar)
                  void borrarCuenta().then((r) => setLinea('error' in r ? (r.error === 'otro' ? 'cuentaErrorBorrar' : TEXTO_ERROR_CUENTA[r.error]) : null))
                }}
              >
                {t('borrarCuenta')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}

// EL BOTÓN OFICIAL «CONTINUAR CON GOOGLE». Sigue las reglas de marca de Google: el logo G en sus cuatro
// colores, sin cambiarlos, a la izquierda; el texto permitido «Continuar con Google»; la letra Roboto
// Medium de 14 px, 40 px de alto, 12 px a los lados y 10 px entre el logo -20 px- y el texto; el fondo
// claro u oscuro de Google según el tema. Los colores -también los del logo- van en styles-ajustes.css,
// .boton-google: los componentes no escriben colores a mano -T209, tarea46-.
// https://developers.google.com/identity/branding-guidelines
function BotonContinuarConGoogle({ onClick, deshabilitado }: { onClick: () => void; deshabilitado?: boolean }) {
  return (
    <button type="button" className="boton-google" data-testid="btn-continuar-con-google" onClick={onClick} disabled={deshabilitado}>
      <svg className="boton-google-logo" width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
        <path className="g-rojo" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path className="g-azul" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path className="g-amarillo" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path className="g-verde" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      <span className="boton-google-texto">{t('continuarConGoogle')}</span>
    </button>
  )
}
