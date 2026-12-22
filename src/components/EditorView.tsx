import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
// -mejoras-claridad, 21-10-2026- Suma duracionAproximada. Antes: import { Guion, Bloque, TramoFormato, ResumenGrabacion, contarPalabras, duracionDeLectura, PAREJAS_COLOR, COLORES_TRAMO } from '../datos/modelo'
// -mejoras-claridad, 2026-10-21- duracionDeLectura ya no se usa aquí: las dos duraciones del editor son aproximadas.
// Antes: import { Guion, Bloque, TramoFormato, ResumenGrabacion, contarPalabras, duracionDeLectura, duracionAproximada, PAREJAS_COLOR, COLORES_TRAMO } from '../datos/modelo'
import { Guion, Bloque, TramoFormato, ResumenGrabacion, contarPalabras, duracionAproximada, PAREJAS_COLOR, COLORES_TRAMO } from '../datos/modelo'
import { consolidarGuion } from '../datos/consolidar'
import { importarArchivo } from '../datos/importarArchivo'
import { hapticaSeleccion } from '../haptica'
import { movimientoApagado, MS_DEDO, MS_CHICO, MS_PANTALLA, CURVA_ENTRA, CURVA_SALE, CURVA_RESORTE } from './movimiento'
import { IconoEmpezar, IconoCerrar } from './IconosApp'
import { EditorCabecera } from './EditorCabecera'
import { BarraEditorVacio, pegarTextoEnEditor } from './BarraEditorVacio'
import { BarraLeerGrabar } from './BarraLeerGrabar'
import { EditorGuion } from './EditorGuion'
import type { Editor } from '@tiptap/react'
import { t, useTextos, numeroLocal, TITULO_SIN_NOMBRE, ClaveTexto, NOMBRE_IDIOMA, ENDONIMO_IDIOMA, idiomaEnFrase, avisoIdiomaGuion } from '../textos'
import { MenuAdjuntoAjustes, CheckMenu } from './FilasAjustesLectura'
import { detectarIdioma, PALABRAS_MINIMAS_PARA_DETECTAR } from '../lib/detectarIdioma'
import {
  abrirMarcaSiCorresponde,
  debeMostrarMarcaIdioma,
  liberarMarcaEnSesion,
  marcarComoVista,
  marcaYaVista,
  hayMarcaALaVista,
  avisoIdiomaGuionYaVisto,
  marcarAvisoIdiomaGuionVisto
} from '../lib/marcasGuia'
import { fijarIdioma } from '../lib/idioma'
import { MarcaGuia } from './MarcaGuia'
// -te-ayudo-a-empezar, 21-12-2026- «¿Te ayudo a empezar?».
import { TarjetasAyuda, HojaAyuda, TarjetaPregunta, CabeceraAyuda, EstadoAyuda, useAltoTeclado } from './AyudaEmpezar'
import { guionDeLaAyuda, duracionMensajeListo, IdIdea } from '../lib/ayudaEmpezar'
import { TEXTOS_IDEAS } from '../textos/ayudaEmpezar'
import { registrarAyudaIdea, registrarAyudaLista } from '../lib/analitica'
import { idiomaApp } from '../lib/idioma'

// reubicarTramos vivia aca: con el <textarea>, cada tecla llegaba como un
// texto nuevo entero y habia que adivinar donde habia quedado cada marca
// comparando el viejo con el nuevo. Tiptap lleva las marcas pegadas al texto,
// asi que ya no hay nada que adivinar. Se fue el 24-09-2026; su guardiana,
// T101, ahora prueba lo mismo sobre el editor -pruebas.test.tsx-.

interface EditorViewProps {
  guion: Guion
  onChangeGuion: (nuevoGuion: Guion) => void
  onVolverBiblioteca: () => void
  onEntrarLectura: (rect?: DOMRect) => void
  fontSize?: number
  onLetraMenos?: () => void
  onLetraMas?: () => void
  marginPercent?: number
  setMarginPercent?: (m: number) => void
  // Espejo, "donde lees" y "mostrar tiempo" YA NO ESTAN ACA. Son de la toma
  // -cambian entre una toma y otra- y viven en el engranaje del lienzo. El
  // panel del editor es del TEXTO: tamano, ancho, tipografia y parejas de
  // color. Si alguno vuelve a aparecer en los dos lados, se rompe la regla de
  // las tres familias y "donde lees" vuelve a estar duplicado, que es de donde
  // salio esta tarea.
  columnaAngosta?: boolean
  setColumnaAngosta?: (v: boolean) => void
  colorFondo?: string
  setColorFondo?: (c: string) => void
  colorLetra?: string
  setColorLetra?: (c: string) => void
  tipoFuente?: 'sans' | 'serif'
  setTipoFuente?: (f: 'sans' | 'serif') => void
  // El Tema tampoco esta aca, y por el mismo motivo: no es del texto, es de la
  // aplicacion. Vive en el menu de la portada, junto a idioma y vibracion.
  // -24-09-2026: la vibracion salio de ese menu; la decide el telefono.-
  onEntrarGrabar?: (rect?: DOMRect) => void
  onRegistrarCerrarModal?: (fn: (() => boolean) | null, hayAbierto?: boolean) => void
  // 28-09-2026, tarea 77: el Aa abre la pantalla de Ajustes de App, la misma de la portada y de
  // LISTO. Javier: "ya ni siquiera tenemos coherencia dentro de los ajustes de la app".
  onAbrirAjustes?: () => void
  // LAS TOMAS DE ESTE GUION -tarea 76, 28-09-2026-: App.tsx las filtra por guionId y las
  // ordena de la más nueva a la más vieja. Van en la banda de abajo -BandaTomas.tsx-, y un
  // toque abre el reproductor, que App dibuja encima de cualquier vista.
  tomas?: ResumenGrabacion[]
  onAbrirToma?: (g: ResumenGrabacion) => void
  'data-pantalla-direccion'?: string
  style?: React.CSSProperties
  onAnimationEnd?: (e: React.AnimationEvent) => void
  editorRef?: React.MutableRefObject<Editor | null>
  // -portugues-voz, punto 7, 2026-10-22- Con accionNeutra. Antes:
  // mostrarAviso?: (msg: string, opciones?: { accionTexto?: string; alEjecutarAccion?: () => void; duracionMs?: number }) => void
  // -portugues-voz, 2026-10-22- Suma idioma -el del texto del aviso-. Antes: opciones?: { ...; accionNeutra?: boolean }
  mostrarAviso?: (msg: string, opciones?: { accionTexto?: string; alEjecutarAccion?: () => void; duracionMs?: number; accionNeutra?: boolean; idioma?: string }) => void
  // -guia-sigo- Borrar y archivar desde el menú del editor.
  onBorrar?: (id: string) => void
  onArchivar?: (id: string, archivado: boolean) => void
}


function generarIdBloque(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'b-' + Date.now() + '-' + Math.random().toString(36).substring(2, 9)
}

// Los nombres de idioma salen de aca para el boton ES / EN del guion. Hasta la
// Tarea 72 el panel Aa tenia un <select> para elegir el idioma del guion,
// y se quito: en el APK el motor nativo ignora el idioma -MotorNativo.ts,
// iniciar()- porque el unico modelo de voz que viaja es el de espanol.
// Elegir otro idioma no cambiaba lo que escucha el motor: era un control
// falso. El producto es para hablantes de espanol -decision del dueno,
// 23-09-2026-. Guion.idioma se sigue guardando: si algun dia viajan otros
// modelos, el dato ya esta y el control vuelve.
// EL CONTROL VOLVIO -tarea 75, 27-09-2026-: el modelo ingles viaja en el APK -D3 de
// docs/ingles.txt- y el guion lleva su idioma, detectado solo al escribir -D2-. Son dos
// idiomas y un toque los alterna: no hace falta un <select> ni un cajon. Hasta que Claude
// conecte MotorNativo con el modelo ingles en el telefono, elegir EN todavia no cambia lo
// que escucha el motor.
// La linea de meta ya no lleva el nombre del idioma: lo dice el boton, a la vista.
// -portugues-voz, punto 6, 2026-10-22- Con el portugués son tres idiomas y un toque ya no alcanza para
// alternarlos: el botón abre un menú de tres. El mapa pasó a textos/index.ts -NOMBRE_IDIOMA-, junto al
// de los nombres en frase. Antes:
// const NOMBRE_IDIOMA: Record<string, ClaveTexto> = {
//   es: 'idiomaEspanol',
//   en: 'idiomaIngles'
// }
const IDIOMAS_GUION: Array<'es' | 'en' | 'pt'> = ['es', 'en', 'pt']

export default function EditorView({
  guion,
  onChangeGuion,
  onVolverBiblioteca,
  onEntrarLectura,
  fontSize = 24,
  onLetraMenos,
  onLetraMas,
  marginPercent = 5,
  setMarginPercent,
  columnaAngosta = false,
  setColumnaAngosta,
  colorFondo = PAREJAS_COLOR[0].fondo,
  setColorFondo,
  colorLetra = PAREJAS_COLOR[0].letra,
  setColorLetra,
  tipoFuente = 'sans',
  setTipoFuente,
  onEntrarGrabar,
  onRegistrarCerrarModal,
  onAbrirAjustes,
  tomas = [],
  onAbrirToma,
  'data-pantalla-direccion': dataPantallaDireccion,
  style,
  onAnimationEnd,
  editorRef: editorRefExternal,
  mostrarAviso,
  onBorrar,
  onArchivar
}: EditorViewProps) {
  // -portugues-voz, punto 7, 2026-10-22- Se guarda el idioma de la app para el aviso del idioma del guion.
  // Antes: useTextos() sin guardar lo que devuelve.
  const idiomaDeApp = useTextos()
  // 28-09-2026, tarea 77: el cajon Aa del editor -CajonAaEditor, mostrarModalAjustes, su Escape y
  // su registro para el atras del telefono- se fue. El Aa abre la pantalla de Ajustes: un solo
  // estilo de ajustes en toda la app, con la muestra viva arriba.

  const idGuionLimpioRef = useRef<string | null>(null)

  // Auto-consolidar y limpiar guiones SOLO AL ABRIR UN GUION NUEVO (por id)
  useEffect(() => {
    if (!guion || !guion.id) return
    if (idGuionLimpioRef.current === guion.id) {
      return
    }
    idGuionLimpioRef.current = guion.id
    if (guion.bloques && guion.bloques.length > 0) {
      const consolidado = consolidarGuion(guion)
      if (consolidado !== guion) {
        onChangeGuion(consolidado)
      }
    }
  }, [guion, onChangeGuion])

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [cargandoArchivo, setCargandoArchivo] = useState(false)
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null)

  // Antes: const editorRef = useRef<Editor | null>(null)
  const editorRefLocal = useRef<Editor | null>(null)
  const editorRef = editorRefExternal || editorRefLocal
  const [hayTextoSeleccionado, setHayTextoSeleccionado] = useState(false)
  const [tituloEnfocado, setTituloEnfocado] = useState(false)
  // El texto del guion tiene el foco -tarea 76-: mientras se escribe, en el título o en el
  // texto, la banda de tomas se esconde para devolverle el espacio al texto y al teclado.
  const [textoEnfocado, setTextoEnfocado] = useState(false)
  // -te-ayudo-a-empezar, 21-12-2026- «¿TE AYUDO A EMPEZAR?» -AyudaEmpezar.tsx, lib/ayudaEmpezar.ts-. ayuda: las preguntas en
  // curso, o null. rectAyuda: dónde estaba la tarjeta tocada, para que la hoja crezca desde ahí. listo: el texto que
  // dejó la ayuda al terminar; mientras el guion siga igual, sobre Leer y Grabar dice «Tu guion está listo · 12 s».
  const [ayuda, setAyuda] = useState<EstadoAyuda | null>(null)
  const [rectAyuda, setRectAyuda] = useState<DOMRect | null>(null)
  const [listo, setListo] = useState<string | null>(null)
  const refPreguntaAyuda = useRef<HTMLDivElement | null>(null)
  const [limiteHojaAyuda, setLimiteHojaAyuda] = useState<number>(typeof window !== 'undefined' ? window.innerHeight : 800)
  const altoTeclado = useAltoTeclado()
  const ayudaRef = useRef<EstadoAyuda | null>(ayuda)
  ayudaRef.current = ayuda
  // La hoja llega hasta el borde de arriba de la tarjeta de la pregunta, que sube con el teclado.
  useLayoutEffect(() => {
    if (!ayuda) return
    const el = refPreguntaAyuda.current
    if (!el) return
    const medir = () => setLimiteHojaAyuda(el.getBoundingClientRect().top)
    medir()
    const RO = (window as any).ResizeObserver
    const ro = RO ? new RO(medir) : null
    ro?.observe(el)
    return () => ro?.disconnect()
  }, [ayuda?.paso, ayuda?.idea, altoTeclado, ayuda !== null])
  // -tarea 105- Marca de guía del idioma: 'base' o 'detectado' (1-bis) mientras está a la vista.
  const [marcaIdioma, setMarcaIdioma] = useState<'base' | 'detectado' | null>(null)
  const [idiomaAnclaEl, setIdiomaAnclaEl] = useState<HTMLElement | null>(null)
  const idiomaBtnRef = useRef<HTMLButtonElement | null>(null)
  // -portugues-voz, punto 6, 2026-10-22- El menú de idiomas, colgado del mismo botón.
  const [menuIdiomaAbierto, setMenuIdiomaAbierto] = useState(false)
  // Si idiomaSegunTexto acaba de cambiar el idioma, la marca usa el texto 1-bis.
  const idiomaAutoCambiadoRef = useRef(false)
  const montadoEditorRef = useRef(true)
  const marcaIdiomaRef = useRef(marcaIdioma)
  marcaIdiomaRef.current = marcaIdioma
  const blurMarcaTimerRef = useRef<number | null>(null)
  useLayoutEffect(() => {
    if (marcaIdioma) setIdiomaAnclaEl(idiomaBtnRef.current)
    else setIdiomaAnclaEl(null)
  }, [marcaIdioma])
  // -portugues-voz, punto 7, 2026-10-22- EL AVISO DEL IDIOMA DEL GUION: si el guion está en otro idioma que
  // la app, un aviso en el idioma del guion ofrece pasar la app a ese idioma -fijarIdioma-. Una vez por
  // idioma del guion, también con el guion en portugués desde portugues-app, punto 5, porque la app ya tiene
  // portugués -2026-10-24-. Antes: «nunca con el guion en portugués», cuando la app no lo tenía. Espera a que se
  // cierre la marca de guía: con una a la vista no sale, y vuelve a mirar cuando marcaIdioma cambia. La espera corta deja que la marca que
  // dispara el pegar -en una microtarea- salga primero.
  useEffect(() => {
    if (!mostrarAviso || marcaIdioma) return
    const aviso = avisoIdiomaGuion(guion.idioma || 'es', idiomaDeApp)
    if (!aviso || avisoIdiomaGuionYaVisto(aviso.idioma)) return
    const id = window.setTimeout(() => {
      if (marcaIdiomaRef.current || hayMarcaALaVista()) return
      if (avisoIdiomaGuionYaVisto(aviso.idioma)) return
      marcarAvisoIdiomaGuionVisto(aviso.idioma)
      mostrarAviso(aviso.texto, {
        accionTexto: aviso.accionTexto,
        accionNeutra: aviso.accionNeutra,
        // -portugues-voz, 2026-10-22- El aviso va en el idioma del guion: que TalkBack lo lea con esa voz.
        idioma: aviso.idioma,
        duracionMs: 6000,
        alEjecutarAccion: () => fijarIdioma(aviso.idioma)
      })
    }, MS_PANTALLA)
    return () => window.clearTimeout(id)
  }, [guion.idioma, idiomaDeApp, marcaIdioma, mostrarAviso])

  // Si se desmonta con la marca a la vista: no queda vista y se libera la de la sesión.
  // -pistas una vez, 21-12-2026- Sí queda vista: se gastó al abrirse. Desmontar solo la cierra y libera.
  // El disparo blur espera MS_PANTALLA y se cancela aquí si ya no hay editor.
  useEffect(() => {
    montadoEditorRef.current = true
    return () => {
      montadoEditorRef.current = false
      if (blurMarcaTimerRef.current != null) {
        window.clearTimeout(blurMarcaTimerRef.current)
        blurMarcaTimerRef.current = null
      }
      if (marcaIdiomaRef.current) {
        liberarMarcaEnSesion()
      }
    }
  }, [])
  useEffect(() => {
    if (onRegistrarCerrarModal) {
      // -te-ayudo-a-empezar, 21-12-2026- Con las preguntas a la vista, el atrás del teléfono vuelve a la pregunta
      // anterior, y desde la primera a las tarjetas -volverAyuda-.
      if (ayuda) {
        onRegistrarCerrarModal(() => {
          volverAyuda()
          return true
        }, true)
      } else if (hayTextoSeleccionado) {
        onRegistrarCerrarModal(() => {
          const ed = editorRef.current
          if (ed) {
            ed.commands.setTextSelection(ed.state.selection.to)
          }
          setHayTextoSeleccionado(false)
          return true
        }, true)
      } else {
        onRegistrarCerrarModal(null, false)
      }
    }
    return () => {
      if (onRegistrarCerrarModal) {
        onRegistrarCerrarModal(null, false)
      }
    }
  // -te-ayudo-a-empezar, 21-12-2026- Y ayuda. Antes: [hayTextoSeleccionado, onRegistrarCerrarModal]
  }, [hayTextoSeleccionado, onRegistrarCerrarModal, ayuda])

  const [barraLeerVisible, setBarraLeerVisible] = useState(true)
  const ultimoScrollTopRef = useRef<number>(0)
  const timerScrollStopRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    function handleScroll() {
      const currentScrollTop = window.scrollY || document.documentElement.scrollTop || 0
      const diff = currentScrollTop - ultimoScrollTopRef.current

      if (diff > 5) {
        setBarraLeerVisible(false)
      } else if (diff < -5) {
        setBarraLeerVisible(true)
      }

      ultimoScrollTopRef.current = currentScrollTop

      if (timerScrollStopRef.current) clearTimeout(timerScrollStopRef.current)
      timerScrollStopRef.current = setTimeout(() => {
        setBarraLeerVisible(true)
      }, 300)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      if (timerScrollStopRef.current) clearTimeout(timerScrollStopRef.current)
    }
  }, [])

  function handleTituloChange(nuevoTitulo: string) {
    onChangeGuion({
      ...guion,
      titulo: nuevoTitulo,
      modificado: Date.now()
    })
  }

  async function handleSeleccionarArchivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    e.target.value = ''
    setCargandoArchivo(true)
    setErrorArchivo(null)

    try {
      // El formato se mira antes de importar para poder decirlo en el idioma de la app: el
      // mensaje de importarArchivo esta en espanol -es de la capa de datos-. Es la misma lista
      // que acepta importarArchivo: .txt, .md y .docx.
      if (!/\.(txt|md|docx)$/i.test(file.name || '')) {
        setErrorArchivo(t('archivoNoSoportado', { nombre: file.name }))
        return
      }
      const resultado = await importarArchivo(file)
      if (resultado.bloques.length === 0) {
        setErrorArchivo(t('archivoSinTexto'))
        return
      }

      const textoAInsertar = resultado.bloques.map((b) => b.texto).join('\n\n')
      const b0 = (guion.bloques && guion.bloques[0])
        ? guion.bloques[0]
        : { id: generarIdBloque(), nombre: '', texto: '', tramos: [] }

      const textoExistente = b0.texto || ''
      const textoNuevo = !textoExistente.trim()
        ? textoAInsertar
        : textoExistente + '\n\n' + textoAInsertar

      const tituloNuevo = (!guion.titulo || !guion.titulo.trim() || guion.titulo === TITULO_SIN_NOMBRE)
        ? resultado.titulo
        : guion.titulo

      onChangeGuion({
        ...guion,
        ...idiomaSegunTexto(textoNuevo),
        titulo: tituloNuevo,
        bloques: [{ ...b0, texto: textoNuevo }],
        modificado: Date.now()
      })
      // -tarea 105- Justo después de importar con «Abrir archivo».
      // El guion del props aún no se actualizó: se cuentan las palabras del texto nuevo.
      const palabrasImport = textoNuevo.trim().split(/\s+/).filter(Boolean).length
      queueMicrotask(() => intentarMarcaIdioma('pegar', palabrasImport))
    } catch (err: any) {
      // El detalle de importarArchivo -en espanol, capa de datos- va a la consola; en la
      // pantalla, la frase en el idioma de la app.
      console.warn('[EditorView] no se pudo importar el archivo:', err)
      setErrorArchivo(t('archivoNoSeImporto'))
    } finally {
      setCargandoArchivo(false)
    }
  }

  // El formato se aplica sobre el editor, que lo dibuja en el acto y avisa el
  // cambio por onCambio -texto y tramos, como se guarda-. Negrita y color van
  // y vuelven: tocar de nuevo el mismo lo saca.
  function aplicarFormatoEnSeleccion(opciones: { negrita?: boolean; destacado?: boolean; color?: 'ambar' | 'celeste' | 'salvia' }) {
    const editor = editorRef.current
    if (!editor || editor.state.selection.empty) return
    if (opciones.negrita) {
      editor.chain().focus().toggleBold().run()
    }
    if (opciones.destacado) {
      editor.chain().focus().toggleMark('destacado').run()
    }
    if (opciones.color) {
      if (editor.isActive('colorTramo', { color: opciones.color })) {
        editor.chain().focus().unsetMark('colorTramo').run()
      } else {
        editor.chain().focus().setMark('colorTramo', { color: opciones.color }).run()
      }
    }
  }

  function handleAcotacion() {
    const editor = editorRef.current
    if (!editor) return
    const { from, to } = editor.state.selection
    editor.chain().focus().insertContentAt(to, ']').insertContentAt(from, '[').run()
  }

  // EL IDIOMA DEL GUION SE DETECTA AL ESCRIBIR O PEGAR -D2, tarea 75-. Si el texto dice
  // otro idioma que el guardado, se cambia; si la persona lo eligio a mano -idiomaElegido-,
  // se queda como lo dejo. Con menos de 12 palabras o un texto mezclado, detectarIdioma no
  // decide y el guion se queda con el que tenia.
  function idiomaSegunTexto(texto: string): { idioma?: string } {
    if (guion.idiomaElegido) {
      idiomaAutoCambiadoRef.current = false
      return {}
    }
    const detectado = detectarIdioma(texto)
    if (detectado && detectado !== guion.idioma) {
      idiomaAutoCambiadoRef.current = true
      return { idioma: detectado }
    }
    idiomaAutoCambiadoRef.current = false
    return {}
  }

  // -tarea 105- Intenta sacar la marca de idioma. disparo 'pegar' = pegar/importar;
  // 'blur' exige ≥12 palabras -mismo umbral que detectarIdioma-.
  function intentarMarcaIdioma(disparo: 'pegar' | 'blur', palabrasOverride?: number) {
    // Tras pegar, el guion del props puede estar viejo: se lee el editor o el override.
    let palabras = palabrasOverride
    if (palabras === undefined) {
      if (disparo === 'pegar' && editorRef.current) {
        const texto = editorRef.current.getText()
        palabras = texto.trim() ? texto.trim().split(/\s+/).filter(Boolean).length : 0
      } else {
        palabras = contarPalabras(guion)
      }
    }
    const puede = debeMostrarMarcaIdioma({
      yaVista: marcaYaVista('idioma'),
      disparo,
      palabras,
      umbralPalabras: PALABRAS_MINIMAS_PARA_DETECTAR,
      idGuion: guion.id,
      idsBloques: (guion.bloques || []).map((b) => b.id),
      enLecturaOToma: false,
      hayAvisoVoz: false,
      hayDialogoPermiso: false
    })
    // -pistas una vez, 21-12-2026- Abrir la gasta: sin el botón del idioma en pantalla, MarcaGuia no se dibujaría y
    // la pista quedaría gastada sin que nadie la viera. Antes, sin esta comprobación.
    if (puede && !idiomaBtnRef.current) return
    if (!abrirMarcaSiCorresponde('idioma', puede)) return
    setMarcaIdioma(idiomaAutoCambiadoRef.current ? 'detectado' : 'base')
  }

  // Expone pegar(texto) por el editorRef: pega con el onPegado propio del editor,
  // el que detecta el idioma del guion. Antes: el acceso pegaba desde App con un
  // onPegado vacío y reescribía los bloques a mano.
  if (editorRefExternal) {
    (editorRefExternal as React.MutableRefObject<Editor | null> & { pegar?: (texto: string) => void }).pegar =
      (texto: string) => {
        pegarTextoEnEditor(editorRef.current, texto, () => {
          queueMicrotask(() => intentarMarcaIdioma('pegar'))
        })
      }
  }

    function cerrarMarcaIdioma(motivo: 'entendido' | 'afuera') {
    // -pistas una vez, 21-12-2026- Quedó vista al abrirse: tocarla o tocar afuera solo la cierran. Antes:
    // if (motivo === 'entendido') {
    //   marcarComoVista('idioma')
    // } else {
    //   // Antes: marcarComoVista('idioma') también al tocar afuera.
    // }
    void motivo
    // Antes: liberar solo con afuera/desmontar; Entendido dejaba el tope de sesión
    // y bloqueaba recuadro/palma en la misma apertura.
    liberarMarcaEnSesion()
    setMarcaIdioma(null)
  }

  // -portugues-voz, punto 6, 2026-10-22- El botón abre el menú de tres idiomas; elegir uno lo fija.
  // Antes el toque alternaba ES y EN: idioma: guion.idioma === 'en' ? 'es' : 'en', dentro de
  // handleAlternarIdioma, que hacía lo de la marca y el cambio en el mismo toque.
  function handleAlternarIdioma() {
    hapticaSeleccion()
    // -tarea 105- Tocar ES/EN cuenta como marca vista, aunque no hubiera salido.
    marcarComoVista('idioma')
    // Liberar por si la marca estaba a la vista: otra puede salir en esta sesión.
    liberarMarcaEnSesion()
    setMarcaIdioma(null)
    setMenuIdiomaAbierto((v) => !v)
  }

  function handleElegirIdioma(idioma: 'es' | 'en' | 'pt') {
    hapticaSeleccion()
    setMenuIdiomaAbierto(false)
    onChangeGuion({
      ...guion,
      idioma,
      idiomaElegido: true,
      modificado: Date.now()
    })
  }

  function handleEditorCambio(nuevoTexto: string, nuevosTramos: TramoFormato[]) {
    const b0 = (guion.bloques && guion.bloques[0])
      ? guion.bloques[0]
      : { id: generarIdBloque(), nombre: '', texto: '', tramos: [] }
    // -te-ayudo-a-empezar, 21-12-2026- Si se borra todo el texto, el guion deja de ser de la ayuda: se quita plantilla.
    // Antes: onChangeGuion({ ...guion, ...idiomaSegunTexto(nuevoTexto), bloques: [...], modificado: Date.now() })
    const nuevo: Guion = {
      ...guion,
      ...idiomaSegunTexto(nuevoTexto),
      bloques: [{ ...b0, texto: nuevoTexto, tramos: nuevosTramos }],
      modificado: Date.now()
    }
    if (nuevoTexto.trim() === '' && nuevo.plantilla) delete nuevo.plantilla
    onChangeGuion(nuevo)
  }

  // -te-ayudo-a-empezar, 21-12-2026- LAS PREGUNTAS. Cada respuesta se guarda en el guion al tocar la flecha: si la app
  // se cierra a la mitad, queda lo escrito, sin huecos ni marcas -guionDeLaAyuda arma solo lo confirmado-.
  function elegirIdea(idea: IdIdea, rect: DOMRect | null) {
    hapticaSeleccion()
    registrarAyudaIdea(idea)
    setListo(null)
    setRectAyuda(rect)
    setAyuda({ idea, paso: 0, respuestas: ['', '', '', ''], borrador: '' })
  }
  function confirmarAyuda(respuesta: string) {
    const a = ayudaRef.current
    if (!a) return
    const respuestas = [...a.respuestas]
    respuestas[a.paso] = respuesta.trim()
    // Solo lo confirmado hasta esta pregunta: lo que se respondió más adelante y se dejó atrás al volver, también.
    const confirmadas = respuestas.map((r, k) => (k <= a.paso || r ? r : ''))
    const nuevo = guionDeLaAyuda(guion, a.idea, confirmadas, idiomaApp())
    onChangeGuion({ ...nuevo, modificado: Date.now() })
    if (a.paso >= 3) {
      registrarAyudaLista(a.idea, respuestas.every((r) => r.trim() !== ''))
      setAyuda(null)
      setRectAyuda(null)
      setListo(nuevo.bloques[0]?.texto ? nuevo.bloques[0].texto : null)
      return
    }
    setAyuda({ ...a, respuestas, paso: a.paso + 1, borrador: respuestas[a.paso + 1] || '' })
  }
  function volverAyuda() {
    const a = ayudaRef.current
    if (!a) return
    if (a.paso > 0) {
      setAyuda({ ...a, paso: a.paso - 1, borrador: a.respuestas[a.paso - 1] || '' })
      return
    }
    // Desde la primera, a las tarjetas: la hoja vuelve a quedar vacía.
    const vacio = guionDeLaAyuda(guion, a.idea, ['', '', '', ''], idiomaApp())
    onChangeGuion({ ...vacio, modificado: Date.now() })
    setAyuda(null)
    setRectAyuda(null)
  }

  const numPalabras = contarPalabras(guion)
  // LA DURACION ES UNA SOLA EN TODA LA APP -28-09-2026-. Aca se redondeaba a minutos enteros
  // -Math.round, y minimo 1-: con 5 palabras decia "1 min" arriba y "2 s" abajo, y el guion Hola
  // "3 min" en el editor y "2:34 min" en la portada. Lo mostraron las capturas del agente de
  // pruebas de Firebase. Ahora sale de duracionDeLectura, la misma de la portada y de la tarjeta.
  const idiomaGuion = guion.idioma || 'es'
  const claveNombreIdioma: ClaveTexto | undefined = NOMBRE_IDIOMA[idiomaGuion as 'es' | 'en' | 'pt']
  const nombreIdioma = claveNombreIdioma ? t(claveNombreIdioma) : idiomaGuion
  // -mejoras-claridad, 21-10-2026- «2631 palabras · ≈18 min». Antes:
  // const resumenMeta = t('metaEditor', { palabras: numeroLocal(numPalabras), duracion: duracionDeLectura(numPalabras) })
  const resumenMeta = t('metaEditor', { palabras: numeroLocal(numPalabras), duracion: duracionAproximada(numPalabras) })


  const btnLeerRef = useRef<HTMLButtonElement>(null)

  // LA BANDA DE TOMAS -tarea 76-. Vive con Leer y Grabar, así que existe cuando ellos existen:
  // con el guion vacío -Pegar texto y Abrir archivo- no hay banda. Mientras se escribe no se
  // ve. hayBanda, y no bandaVisible, es lo que agranda el relleno de abajo: si el relleno se
  // achicara al tomar el foco, con la página al fondo el navegador recortaría el desplazamiento
  // y el texto saltaría justo cuando se empieza a escribir.
  const hayBanda = tomas.length > 0 && numPalabras > 0 && !!onAbrirToma
  const bandaVisible = hayBanda && !tituloEnfocado && !textoEnfocado

  const bloqueUnico: Bloque = (guion.bloques && guion.bloques[0])
    ? guion.bloques[0]
    : { id: 'b-inicial', nombre: '', texto: '', tramos: [] }
  // -te-ayudo-a-empezar, 21-12-2026- «Tu guion está listo · 12 s» mientras el texto siga siendo el que dejó la ayuda.
  const mensajeListo = !ayuda && listo !== null && numPalabras > 0 && bloqueUnico.texto === listo
    ? `${t('ayudaListo')} · ${duracionMensajeListo(numPalabras)}`
    : undefined

  return (
    <div
      data-pantalla-direccion={dataPantallaDireccion}
      onAnimationEnd={onAnimationEnd}
      style={{
        maxWidth: 800,
        margin: '0 auto',
        // Con la banda de tomas, el relleno de abajo crece lo que mide la banda y su aire hasta
        // los botones -var(--alto-banda-tomas) y var(--aire-3)-: el final del guion no queda
        // tapado. Tarea 76, 28-09-2026.
        // ARRIBA, SIN LA BARRA DE ESTADO -28-09-2026-. Era calc(20px + env(safe-area-inset-top)), y
        // el marco de App.tsx ya suma 16px + esa misma area segura: en el editor se contaba DOS
        // veces y quedaba una franja negra de ~80 px sobre "Guiones". Javier, en el telefono: "ese
        // espacio deberia ser la mitad". La portada no la suma: queda igual que ella.
        // -portada y editor, 16-12-2026- Más la cápsula de Leer y Grabar: su aire de arriba y de abajo
        // -2 × var(--aire-2)- y sus dos bordes de 1 -.capsula-leer-grabar-. Así el final del guion termina sobre la
        // cápsula y no tapado por ella ni por la tapa de abajo.
        // Antes: hayBanda
        //   ? 'var(--aire-4) var(--aire-4) calc(130px + var(--alto-banda-tomas) + var(--aire-3) + env(safe-area-inset-bottom, 0px)) var(--aire-4)'
        //   : 'var(--aire-4) var(--aire-4) calc(130px + env(safe-area-inset-bottom, 0px)) var(--aire-4)',
        // -te-ayudo-a-empezar, 21-12-2026- Más 36 con el mensaje del final, que va en su propia línea sobre la cápsula.
        // Antes: el mismo relleno sin el sumando del mensaje.
        padding: hayBanda
          ? `var(--aire-4) var(--aire-4) calc(130px + 2 * var(--aire-2) + 2px + var(--alto-banda-tomas) + var(--aire-3) + ${mensajeListo ? '36px' : '0px'} + env(safe-area-inset-bottom, 0px)) var(--aire-4)`
          : `var(--aire-4) var(--aire-4) calc(130px + 2 * var(--aire-2) + 2px + ${mensajeListo ? '36px' : '0px'} + env(safe-area-inset-bottom, 0px)) var(--aire-4)`,
        position: 'relative',
        ...style
      }}
    >
      <input
        type="file"
        ref={fileInputRef}
        accept=".txt,.md,.docx"
        onChange={handleSeleccionarArchivo}
        style={{ display: 'none' }}
      />

      {/* -te-ayudo-a-empezar, 21-12-2026- Con las preguntas, la barra de arriba se recoge: queda la flecha de volver y el
          título sube a su lado. Al terminar, todo vuelve. */}
      {ayuda && (
        <CabeceraAyuda titulo={TEXTOS_IDEAS[idiomaDeApp][ayuda.idea].titulo} onVolver={volverAyuda} />
      )}
      {!ayuda && (
      <EditorCabecera
        guion={guion}
        onVolverBiblioteca={onVolverBiblioteca}
        idiomaGuion={idiomaGuion}
        nombreIdioma={nombreIdioma}
        onAlternarIdioma={handleAlternarIdioma}
        onAbrirAjustes={() => onAbrirAjustes?.()}
        editorRef={editorRef}
        idiomaBtnRef={idiomaBtnRef}
        idiomaDescribedBy={marcaIdioma ? 'marca-guia-idioma-desc' : undefined}
        onBorrar={onBorrar}
        onArchivar={onArchivar}
      />
      )}

      {/* Titulo es el titulo: Display, editable, sin etiqueta ni recuadro.
          El placeholder dice "Título del guion" y no "Sin título": el primero
          dice QUE HACER, el segundo solo describe un estado y se lee como una
          etiqueta puesta por el sistema. Ojo con la linea de abajo: la
          comparacion con 'Sin título' es contra el titulo GUARDADO en el
          modelo, no contra este placeholder. Son dos cosas distintas que hasta
          hoy decian la misma frase. Se cambio el 23 de septiembre de 2026. */}
      {!ayuda && (
      <div style={{ marginBottom: 'var(--aire-2)' }}>
        <input
          type="text"
          value={guion.titulo === TITULO_SIN_NOMBRE ? '' : guion.titulo}
          onChange={(e) => handleTituloChange(e.target.value)}
          onFocus={() => setTituloEnfocado(true)}
          onBlur={() => setTituloEnfocado(false)}
          placeholder={t('tituloDelGuion')}
          // EL NOMBRE PARA EL LECTOR -tarea 84, G3, 29-09-2026-. El placeholder no es un nombre:
          // desaparece al escribir y TalkBack decía solo "cuadro de edición". Clave aparte y no
          // la del placeholder: el placeholder dice qué hacer, el nombre dice qué es.
          aria-label={t('nombreCampoTitulo')}
          className="texto-display"
          data-testid="input-titulo-guion"
          style={{
            width: '100%',
            padding: 'var(--aire-1) var(--aire-2)',
            border: 'none',
            outline: 'none',
            backgroundColor: tituloEnfocado ? 'var(--bg-fila)' : 'transparent',
            color: 'var(--color-texto)',
            boxSizing: 'border-box',
            borderRadius: 'var(--redondeo)',
            transition: `background-color ${MS_CHICO}ms ${CURVA_ENTRA}`
          }}
        />
      </div>
      )}

      {/* Resumen meta bajo el titulo - solo si numPalabras > 0 */}
      {!ayuda && numPalabras > 0 && (
        <div
          data-testid="contador-palabras-editor"
          className="texto-meta"
          style={{
            color: 'var(--color-apagado)',
            marginTop: 'calc(-1 * var(--aire-1))',
            marginBottom: 'var(--aire-4)',
            paddingLeft: 'var(--aire-2)',
            paddingBottom: 'var(--aire-3)',
            // La linea separa el NOMBRE del guion de lo que se va a LEER. Las dos
            // cosas estan en Source Serif 4 y se funden sin nada en el medio.
            // Va en var(--bg-panel) y no en var(--color-borde): el borde a fuerza
            // completa sobre var(--bg-suelo) es una raya que grita. Esta tiene que
            // separar, no anunciarse.
            // Aparece con la misma condicion que el contador -numPalabras > 0- y
            // no con una propia: con el guion vacio no hay nada que separar, y el
            // dibujo del estado vacio que aprobo Javier no tiene linea.
            borderBottom: '1px solid var(--bg-panel)'
          }}
        >
          {resumenMeta}
        </div>
      )}


      {errorArchivo && (
        <div
          style={{
            color: 'var(--color-grabando)',
            backgroundColor: 'var(--bg-suelo)',
            border: '1px solid var(--color-borde)',
            padding: 'var(--aire-2) var(--aire-3)',
            borderRadius: 'var(--redondeo)',
            marginBottom: 'var(--aire-4)',
            fontSize: 'var(--texto-cuerpo)',
            fontWeight: 'bold'
          }}
        >
          {/* Antes: {t('errorAbrirArchivo', { detalle: errorArchivo })} */}
          {errorArchivo}
        </div>
      )}

      {/* -te-ayudo-a-empezar, 21-12-2026- Con las preguntas, la tarjeta tocada se transforma en la hoja que se escribe sola. */}
      {ayuda && (
        <HojaAyuda
          estado={ayuda}
          idioma={idiomaDeApp}
          rectOrigen={rectAyuda}
          fontSize={fontSize}
          tipoFuente={tipoFuente}
          colorFondo={colorFondo}
          colorLetra={colorLetra}
          limiteAbajo={limiteHojaAyuda}
        />
      )}
      {ayuda && (
        <TarjetaPregunta
          estado={ayuda}
          idioma={idiomaDeApp}
          altoTeclado={altoTeclado}
          refTarjeta={refPreguntaAyuda}
          onBorrador={(texto) => setAyuda((a) => (a ? { ...a, borrador: texto } : a))}
          onSiguiente={() => confirmarAyuda(ayudaRef.current?.borrador || '')}
          onSaltar={() => confirmarAyuda('')}
        />
      )}

      {/* Hoja Única de Texto */}
      {/* onFocus y onBlur escuchan el foco del editor -Tiptap, contenteditable- desde afuera:
          en React suben como focusin y focusout. Tarea 76: la banda de tomas se esconde
          mientras se escribe. La barra de formato no le quita el foco al editor -sus botones
          hacen preventDefault-, así que no la hace volver. */}
      {!ayuda && (
      <div
        // -te-ayudo-a-empezar, 21-12-2026- Vacía, la hoja se achica para que «¿Te ayudo a empezar?» se vea debajo
        // -.hoja-con-ayuda, styles.css-. Antes, sin className.
        className={numPalabras === 0 ? 'hoja-con-ayuda' : undefined}
        style={{ position: 'relative' }}
        onFocus={() => setTextoEnfocado(true)}
        onBlur={() => {
          setTextoEnfocado(false)
          // -tarea 105- Teclado cerrado y guion con ≥12 palabras. Espera lo que dura el
          // cambio de pantalla: el toque que quita el foco suele ser Leer/Grabar/«‹ Guiones»
          // y desmonta el editor; si ya no estamos montados, no sale la marca.
          // Antes: intentarMarcaIdioma('blur') al tiro.
          if (blurMarcaTimerRef.current != null) {
            window.clearTimeout(blurMarcaTimerRef.current)
          }
          blurMarcaTimerRef.current = window.setTimeout(() => {
            blurMarcaTimerRef.current = null
            if (!montadoEditorRef.current) return
            intentarMarcaIdioma('blur')
          }, MS_PANTALLA)
        }}
      >
        {/* Controles de formato: SOLO SI HAY TEXTO SELECCIONADO */}
        {/* LA BARRA DE FORMATO FLOTA ARRIBA, NO EMPUJA EL GUION. Tarea 72.
            Hasta la 72 se insertaba en el flujo, justo arriba del textarea:
            seleccionar una palabra empujaba todo el guion para abajo y el que
            seleccionaba perdia de vista lo que habia seleccionado.
            Ahora sale por un portal a document.body, fija arriba de la
            pantalla, encima de la fila "‹ Guiones … Aa". Es el patron de
            Android para la seleccion -la barra de accion contextual-. No
            depende del teclado, y se ve aunque el guion este desplazado.
            Los botones conservan su onMouseDown con preventDefault: eso es lo
            que evita que el textarea pierda la seleccion al tocarlos. */}
        {hayTextoSeleccionado && createPortal(
          <div
            data-testid={`barra-formato-${bloqueUnico.id}`}
            role="toolbar"
            aria-label={t('formatoSeleccion')}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              zIndex: 150,
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--aire-3)',
              paddingTop: 'calc(8px + env(safe-area-inset-top, 0px))',
              paddingBottom: 8,
              paddingLeft: 'calc(var(--aire-4) + env(safe-area-inset-left, 0px))',
              paddingRight: 'calc(var(--aire-4) + env(safe-area-inset-right, 0px))',
              backgroundColor: 'var(--bg-panel)',
              borderBottom: '1px solid var(--color-borde)',
              animation: movimientoApagado() ? 'none' : `panelControlesEntra ${MS_CHICO}ms ${CURVA_ENTRA} forwards`
            }}
          >
            <button
              type="button"
              className="btn-deformable"
              data-testid="btn-cerrar-seleccion"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                const ed = editorRef.current
                if (ed) {
                  ed.commands.setTextSelection(ed.state.selection.to)
                }
                setHayTextoSeleccionado(false)
              }}
              style={{
                width: 48,
                height: 48,
                padding: 0,
                border: 'none',
                backgroundColor: 'transparent',
                color: 'var(--color-texto)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
              title={t('cerrarSeleccion')}
              aria-label={t('cerrarSeleccion')}
            >
              <IconoCerrar tamano={22} />
            </button>
            <button
              type="button"
              className="btn-deformable"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => aplicarFormatoEnSeleccion({ negrita: true })}
              style={{
                width: 40,
                height: 40,
                padding: 0,
                fontWeight: 'bold',
                fontSize: 'var(--texto-titulo)',
                border: '1px solid var(--color-borde)',
                backgroundColor: 'var(--bg-suelo)',
                color: 'var(--color-texto)',
                cursor: 'pointer'
              }}
              title={t('negrita')}
              aria-label={t('negrita')}
            >
              {t('letraNegrita')}
            </button>
            <div style={{ display: 'flex', gap: 'var(--aire-2)', alignItems: 'center' }}>
              {([
                { color: 'ambar' as const, titulo: t('ambar'), testid: 'btn-color-ambar' },
                { color: 'celeste' as const, titulo: t('celeste'), testid: undefined },
                { color: 'salvia' as const, titulo: t('verde'), testid: undefined }
              ]).map((c) => (
                <button
                  key={c.color}
                  type="button"
                  /* Antes: className="btn-deformable" */
                  className="btn-deformable btn-color-seleccion"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => aplicarFormatoEnSeleccion({ color: c.color })}
                  style={{
                    width: 32,
                    height: 32,
                    padding: 0,
                    border: '2px solid var(--bg-panel)',
                    boxShadow: '0 0 0 1px var(--color-borde)',
                    backgroundColor: COLORES_TRAMO[c.color],
                    cursor: 'pointer'
                  }}
                  title={c.titulo}
                  aria-label={c.titulo}
                  data-testid={c.testid}
                />
              ))}
            </div>
            {/* Destacado: fondo amarillo, letra negra. El boton se dibuja como
                lo que hace. 24-09-2026. */}
            <button
              type="button"
              className="btn-deformable btn-destacado-barra"
              data-testid="btn-destacado"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => aplicarFormatoEnSeleccion({ destacado: true })}
              title={t('destacado')}
              aria-label={t('destacado')}
            >
              ab
            </button>
            <button
              type="button"
              className="btn-deformable"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleAcotacion}
              style={{
                height: 40,
                padding: '0 var(--aire-3)',
                border: '1px solid var(--color-borde)',
                backgroundColor: 'var(--bg-suelo)',
                color: 'var(--color-texto)',
                cursor: 'pointer',
                fontSize: 'var(--texto-meta)'
              }}
              title={t('acotacion')}
            >
              {t('botonAcotacion')}
            </button>
          </div>,
          document.body
        )}

        {/* El data-testid existe porque hasta hoy SEIS pruebas encontraban este
            textarea por su placeholder exacto -getByPlaceholderText('Escribe el
            texto...')-. O sea que el texto que ve el usuario era, sin que nadie lo
            decidiera, una llave de las pruebas: no se podia mejorar una palabra sin
            romper seis archivos. El testid corta ese amarre.
            El ejemplo y la invitación desaparecen con la primera letra, como el
            placeholder de antes. 08-11-2026, tanda-08-nov: el ejemplo pasa a su
            propia clave y se pinta aparte, más chico. Antes: el ejemplo iba adentro
            del placeholder y no como un párrafo aparte: un párrafo de ayuda ocupa
            lugar para siempre, el placeholder desaparece solo con la primera letra.
            "Sigo" va con mayuscula inicial y no "SIGO": es un nombre, no una sigla.
            24-09-2026: el textarea se fue -Tarea 73, Tiptap-. El editor lleva
            data-testid="editor-guion" y las pruebas escriben en el con
            src/pruebas/ayudaEditor.ts; el amarre al placeholder sigue cortado. */}
        <EditorGuion
          texto={bloqueUnico.texto}
          tramos={bloqueUnico.tramos || []}
          onCambio={handleEditorCambio}
          onSeleccion={setHayTextoSeleccionado}
          editorRef={editorRef}
          placeholder={t('placeholderGuion')}
          ejemplo={t('ejemploGuion')}
          fontSize={fontSize}
          tipoFuente={tipoFuente}
          colorFondo={colorFondo}
          colorLetra={colorLetra}
          columnaAngosta={columnaAngosta}
          marginPercent={marginPercent}
          onPegado={() => queueMicrotask(() => intentarMarcaIdioma('pegar'))}
        />
        {/* CUANTO VA A DURAR, MIENTRAS SE ESCRIBE -27-09-2026-. Una auditoria proponia
            "0 palabras · ~0s"; las palabras no le dicen nada a quien va a grabar, el tiempo
            si. Mismo formato que la portada -duracionDeLectura-. Vacio no dice nada. */}
        {numPalabras > 0 && (
          <div data-testid="duracion-editor" className="texto-meta" style={{ color: 'var(--color-apagado)', marginTop: 'var(--aire-3)' }}>
            {/* -mejoras-claridad, 2026-10-21- La misma «≈18 min» de la línea de arriba, pedido de Javier: dos
                formatos en la misma pantalla confundían. Antes: {duracionDeLectura(numPalabras)} */}
            {duracionAproximada(numPalabras)}
          </div>
        )}
        {/* -te-ayudo-a-empezar, 21-12-2026- LA HOJA VACÍA. La hoja para escribir sigue arriba, y debajo «¿Te ayudo a empezar?»
            con sus cuatro ideas. Si la persona escribe, pega o abre un archivo, las tarjetas se van; si borra todo, vuelven. */}
        {numPalabras === 0 && <TarjetasAyuda onElegir={elegirIdea} />}
      </div>
      )}

      {/* Barra fija abajo cuando numPalabras === 0 (posicionada con bottom: 'calc(32px + env(safe-area-inset-bottom, 0px))' en BarraEditorVacio): Pegar texto y Abrir archivo */}
      {!ayuda && numPalabras === 0 && (
        <BarraEditorVacio
          guion={guion}
          fontSize={fontSize}
          editorRef={editorRef}
          fileInputRef={fileInputRef}
          cargandoArchivo={cargandoArchivo}
          onPegado={() => queueMicrotask(() => intentarMarcaIdioma('pegar'))}
          mostrarAviso={mostrarAviso}
        />
      )}

      {/* Botón de Leer en voz alta Fijo Abajo - Solo cuando hay palabras */}
      {/* -te-ayudo-a-empezar, 21-12-2026- Y sin las preguntas a la vista. Antes: {numPalabras > 0 && ( */}
      {!ayuda && numPalabras > 0 && (
        <BarraLeerGrabar
          guion={guion}
          fontSize={fontSize}
          barraLeerVisible={barraLeerVisible}
          bandaVisible={bandaVisible}
          btnLeerRef={btnLeerRef}
          onEntrarLectura={onEntrarLectura}
          onEntrarGrabar={onEntrarGrabar}
          tomas={tomas}
          onAbrirToma={onAbrirToma}
          // -portada y editor, 16-12-2026- el negro de la hoja, para la tapa bajo la cápsula.
          colorHoja={colorFondo}
          // -te-ayudo-a-empezar, 21-12-2026- «Tu guion está listo · 12 s» mientras el texto siga siendo el que dejó la ayuda.
          mensaje={mensajeListo}
        />
      )}

      {/* -portugues-voz, punto 6, 2026-10-22- El menú de idiomas del guion: los mismos componentes del menú
          adjunto de Ajustes. Cada idioma se nombra en el suyo, con su lang. */}
      {menuIdiomaAbierto && (
        <MenuAdjuntoAjustes anclaRef={idiomaBtnRef} onCerrar={() => setMenuIdiomaAbierto(false)} testid="menu-idioma-guion">
          <div className="lista-menu-adjunto">
            {IDIOMAS_GUION.map((i) => (
              <button
                key={i}
                type="button"
                lang={i}
                data-testid={`btn-idioma-guion-${i}`}
                className={`fila-menu-adjunto${idiomaGuion === i ? ' elegida' : ''}`}
                role="menuitemradio"
                aria-checked={idiomaGuion === i}
                onClick={() => handleElegirIdioma(i)}
              >
                <span className="fila-menu-adjunto-etiqueta">{ENDONIMO_IDIOMA[i]}</span>
                <CheckMenu visible={idiomaGuion === i} />
              </button>
            ))}
          </div>
        </MenuAdjuntoAjustes>
      )}

      {/* -tarea 105- Marca de guía del idioma, anclada a btn-idioma-guion. */}
      {marcaIdioma && (
        <MarcaGuia
          anclaEl={idiomaAnclaEl}
          texto={
            marcaIdioma === 'detectado'
              ? t('marcaGuiaIdiomaDetectado', {
                  // -portugues-voz, punto 6, 2026-10-22- Del mapa. Antes: idioma: t(idiomaGuion === 'en' ? 'idiomaEn' : 'idiomaEs')
                  idioma: idiomaEnFrase(idiomaGuion)
                })
              : t('marcaGuiaIdioma')
          }
          idDescripcion="marca-guia-idioma-desc"
          onCerrar={cerrarMarcaIdioma}
          alinear="derecha"
          testid="marca-guia-idioma"
        />
      )}
    </div>
  )
}
