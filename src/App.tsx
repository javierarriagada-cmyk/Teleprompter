// -tarea 106- useMemo para el motor de Velocidad fija.
// Antes: import React, { useCallback, useEffect, useRef, useState } from 'react'
// -portada y editor, 16-12-2026- useSyncExternalStore: la suscripción entra en la señal de primera vez.
// Antes: import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
// -cuenta-321, 22-12-2026- useLayoutEffect: la página del editor parte arriba antes de pintar el primer cuadro.
// Lo usa también el círculo de la cuenta: su lugar se mide antes de pintar.
// Antes: import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { fijarEstiloDeLaApp } from './lib/barrasDelSistema'
import { cabeceraMotor } from './lib/cabeceraMotor'
import { App as CapacitorApp } from '@capacitor/app'
import useASR from './hooks/useASR'
import { useSeguidor } from './hooks/useSeguidor'
import { useWakeLock } from './hooks/useWakeLock'
import { usePrecargaModelo } from './hooks/usePrecargaModelo'
import useLayout, { letraPorOmision } from './hooks/useLayout'
import type { EsquinaRecuadroH } from './components/RecuadroCamara'
import TeleprompterView, { VeloControles } from './components/TeleprompterView'
import BarraDeTiempo from './components/BarraDeTiempo'
// -controles-que-se-desvanecen- Aparecer y desvanecerse.
import { useAparecer } from './hooks/useAparecer'
// -tarea 106- Velocidad fija: el motor que no escucha, el modo elegido y el control al leer.
// -15-10-2026- y controlesSeVanSolos. Antes: import { crearMotorFijo } from './lib/velocidadFija'
// -proxima-version, 2026-11-07- ppmDeNivel: el ritmo del dock para el aviso de límite. Antes:
// import { crearMotorFijo, controlesSeVanSolos } from './lib/velocidadFija'
import { crearMotorFijo, controlesSeVanSolos, ppmDeNivel } from './lib/velocidadFija'
// Antes: también ritmoDeLosUltimosSegundos — 27-10-2026 retirada con la forzada a fija.
import { useVelocidadFija } from './hooks/useVelocidadFija'
import { ControlVelocidadLectura } from './components/ControlesVelocidad'
import { PanelCorpus } from './components/PanelCorpus'
// Tarea 87, paso 0 -03-10-2026-: el panel de mediciones de exportación, solo con HERRAMIENTAS.
import { PanelMediciones } from './components/PanelMediciones'
import { recibirLineaNativa } from './lib/medicionesExport'
import { anotarCamara } from './lib/medicionesCamara'
import { bloquearRecargaAutomatica } from './lib/actualizacion'
import { bloquearOrientacion, soltarOrientacion } from './lib/orientacionToma'
import { vigilarRecursos, avisoDePerdida, type PerdidaDeRecurso } from './lib/recursosToma'
import { iniciarGrabacion, detenerGrabacion } from './lib/grabadorCorpus'
import BibliotecaView from './components/BibliotecaView'
import EditorView from './components/EditorView'
import CuentaRegresiva from './components/CuentaRegresiva'
// -cuenta-321, 22-12-2026- El lugar del círculo de la cuenta y la máscara del texto.
import { lugarCuenta, mascaraCuenta } from './lib/lugarCuenta'
import type { LugarCuenta, Caja } from './lib/lugarCuenta'
import { bordesSeguros } from './lib/bordesSeguros'
import { Entrada } from './components/Entrada'
import { IndicadorCargaExpressive } from './components/DockListo'
// -atrás predictivo, 11-10-2026- Suma CURVA_SALE: la pantalla que se va al confirmar el gesto. Antes:
// import { Pantalla, movimientoApagado, MS_PANTALLA, MS_CHICO, MS_PANEL, CURVA_ENTRA, CURVA_NORMAL, CURVA_RESORTE } from './components/movimiento'
import { Pantalla, movimientoApagado, MS_PANTALLA, MS_CHICO, MS_PANEL, CURVA_ENTRA, CURVA_SALE, CURVA_NORMAL, CURVA_RESORTE } from './components/movimiento'
// -corrección del PR 94- Suma camaraConElGesto. Antes:
// import { pluginAtras, hayAdondeVolver as hayAdondeVolverAtras, conAnimacionAtras, leerBorde, leerAvance, escalaAtras, corrimientoAtras, type BordeAtras, type EstadoAtras } from './lib/atrasPredictivo'
import { pluginAtras, hayAdondeVolver as hayAdondeVolverAtras, conAnimacionAtras, camaraConElGesto, leerBorde, leerAvance, escalaAtras, corrimientoAtras, type BordeAtras, type EstadoAtras } from './lib/atrasPredictivo'
// Antes -9-nov-2026-: import { encenderCamara, apagarCamara, camaraEncendida, ladoActual, LadoCamara, obtenerCalidadesSoportadas, fijarCalidadVideo, alNegarseLaCamara, estabilizacionSoportada } from './lib/camara'
// Motivo: la ventana desde Grabar dice por qué no se cerró la cámara -errorDelUltimoApagado-.
import { encenderCamara, apagarCamara, camaraEncendida, ladoActual, LadoCamara, obtenerCalidadesSoportadas, fijarCalidadVideo, alNegarseLaCamara, estabilizacionSoportada, errorDelUltimoApagado } from './lib/camara'
import { ladosCarrilAviso } from './lib/recuadroAbajoTelH'
// -avisos de guardado, B, 22-12-2026- Suma compartirDeGaleria: el Compartir de «Video guardado» en la portada. Antes:
// import { obtenerEspacioLibre, escucharMediciones } from './lib/archivosNativos'
import { obtenerEspacioLibre, escucharMediciones, compartirDeGaleria } from './lib/archivosNativos'
import { calcularMinutosDisponibles } from './lib/espacio'
import { hapticaToqueMedio, hapticaToqueSuave, hapticaSeleccion } from './haptica'
import { IdMotor, MotorDeVoz, ResultadoVoz } from './motor/MotorDeVoz'
// -ajustes de pantallas, segunda vuelta- contarPalabras para la única estimación de la pastilla. Antes:
// import { Guion, Bloque, ResumenGuion, ResumenGrabacion, guionNuevo, generarUuid, PAREJAS_COLOR } from './datos/modelo'
// -proxima-version, 2026-11-07- segundosDeLectura y PALABRAS_POR_MINUTO: la duración del dock para el aviso de límite. Antes:
// import { Guion, Bloque, ResumenGuion, ResumenGrabacion, guionNuevo, generarUuid, PAREJAS_COLOR, contarPalabras } from './datos/modelo'
import { Guion, Bloque, ResumenGuion, ResumenGrabacion, guionNuevo, generarUuid, PAREJAS_COLOR, contarPalabras, segundosDeLectura, PALABRAS_POR_MINUTO } from './datos/modelo'
import { RepositorioGuiones } from './datos/RepositorioGuiones'
import { RepositorioIndexedDB } from './datos/RepositorioIndexedDB'
import { RepositorioMemoria } from './datos/RepositorioMemoria'
// -orden B- El respaldo de los guiones con la cuenta.
import { vigilarRespaldo } from './lib/respaldo'
import { configuracionLista } from './lib/firebaseConfig'
// -orden 1, los cimientos del cobro, 26-10-2026- RevenueCat, sin nada visible.
// -portada y editor, 16-12-2026- estadoSuscripcion y suscribirSuscripcion para la señal de primera vez.
// Antes: import { vigilarSuscripcion, tieneSuscripcion, sincronizarLocaleUiPurchases, vigilarLocaleUiPurchases } from './lib/suscripcion'
import { vigilarSuscripcion, tieneSuscripcion, sincronizarLocaleUiPurchases, vigilarLocaleUiPurchases, estadoSuscripcion, suscribirSuscripcion } from './lib/suscripcion'
// -proxima-version, 2026-11-07- y el aviso de límite antes de empezar. Antes:
// import { cargarLimites, limitesActuales, hayQueAvisar, llegoAlLimite, transcurridoSinPausas, accionAlLimiteLectura } from './lib/limites'
import { cargarLimites, limitesActuales, limiteDe, hayQueAvisar, llegoAlLimite, transcurridoSinPausas, accionAlLimiteLectura, decidirAvisoLimiteGratis, yaSalioAvisoLimite, marcarAvisoLimiteVisto, type TipoToma } from './lib/limites'
// -revisión del 08-11-2026- Cuándo se ve el disco del micrófono de la pastilla.
import { discoMicrofonoVisible } from './lib/nivelVoz'
// Antes: import { pausaUsaMotorFijo, tokenSeguidorAlVolverAVoz } from './lib/lecturaForzada'
// 27-10-2026: vía forzada a fija retirada; al límite se pausa (accionAlLimiteLectura).
// -como las mejores, bloque 0, 21-12-2026- La oferta inicial ya no se abre al terminar una toma. Antes:
// import { abrirOferta, abrirOfertaInicialSiCorresponde, decidirOfertaAlLimite } from './lib/oferta'
import { abrirOferta, decidirOfertaAlLimite } from './lib/oferta'
// -analytics-embudo, 30-11-2026- El embudo: permiso del micrófono y toma terminada -lib/analitica.ts-.
// -portada y editor, 16-12-2026- decidirTomaTerminada: la misma regla del evento decide la marca de la primera toma.
// Antes: import { registrarPermisoMicrofono, registrarTomaTerminada } from './lib/analitica'
// -como las mejores, bloque 0, 21-12-2026- y registrar, para cierre_accion. Antes:
// import { registrarPermisoMicrofono, registrarTomaTerminada, decidirTomaTerminada } from './lib/analitica'
// -tres videos sin marca, 25-12-2026- registrarVideoCompartido. Antes:
// import { registrarPermisoMicrofono, registrarTomaTerminada, decidirTomaTerminada, registrar } from './lib/analitica'
import { registrarPermisoMicrofono, registrarTomaTerminada, decidirTomaTerminada, registrar, registrarVideoCompartido } from './lib/analitica'
// -como las mejores, bloque 0, 21-12-2026- EL CIERRE AL TERMINAR LA TOMA -lib/cierreToma.ts, CierreToma.tsx-.
import { decidirCierre, marcasDeCierre, marcarCierreVisto, datosDelCierre, type DatosCierre, type FormaCierre } from './lib/cierreToma'
import { tokenizarGuion } from './lib/tokensGuion'
import { TarjetaCierre, LineaCierre } from './components/CierreToma'
import { decidirPrimeraVez, decidirEntradaLeer, huboTomaGuardada, marcarTomaHecha } from './lib/portadaPrimeraVez'
import { aplicarConsentimiento, guardarRespuesta, suscribirAbrirAviso, accionDelAtras } from './lib/consentimiento'
import { AvisoConsentimiento } from './components/AvisoConsentimiento'
import { opcionesAvisoQuedaMinuto } from './lib/avisoLimite'
import { tocaAvisoFinPrueba, marcarAvisoFinPrueba, tocaAvisoSinConexion, marcarAvisoSinConexionHoy, fechaPruebaEnIdioma } from './lib/avisosPortada'
import { RepositorioGrabaciones } from './datos/RepositorioGrabaciones'
import { RepositorioGrabacionesIndexedDB } from './datos/RepositorioGrabacionesIndexedDB'
import { RepositorioGrabacionesMemoria } from './datos/RepositorioGrabacionesMemoria'
import ReproductorGrabacion from './components/ReproductorGrabacion'
import { actualizarAccesoGrabar, tomarAccionPendiente, escucharAccionShortcut } from './lib/accesosDirectos'
import { leerPortapapeles } from './components/BarraEditorVacio'
import type { Editor } from '@tiptap/react'
import {
  iniciarTomaVideo,
  cortarTomaVideo,
  // -estilos y filtros, parte 3- La toma pedida en el «1» que se cancela con la cuenta.
  descartarTomaVideo,
  idTomaEnCurso,
  recuperarTomasPendientes,
  quitarTomasSinVideo,
  // -apertura, 22-12-2026- La revisión de tomas va después de abrir -ver revisarTomasAlAbrir-.
  tomaDeEstaSesion,
  esperarSinTomaAndando,
  enFilaDeRevision,
  PARTIDA_APP_MS,
  tomaEnCurso,
  guardandoToma,
  anotarFraseOida,
  borrarGrabacionEnDisco,
  abrirPausa,
  cerrarPausa,
  msDelVideo
} from './lib/tomaVideo'
import { debeBorrarArchivos, loteNuevo, MS_DESHACER_TOMA } from './lib/seleccionTomas'
// -tarea 88, 04-10-2026- La pausa con cortes y el control por gestos -docs/tarea88.txt-.
import { paso, EstadoPausa, Entrada as EntradaPausa, Accion as AccionPausa } from './lib/pausaToma'
import { duracionVisible, MS_MINIMO_QUE_QUEDA } from './lib/tramos'
// -tarea 104- Más el modelo de gestos a pedido: asegurarModeloGestos y encenderGestos.
// Antes: import { Gestos, decidirPreparar, MS_ENTRE_INTENTOS_PREPARAR } from './lib/gestos'
import { Gestos, decidirPreparar, MS_ENTRE_INTENTOS_PREPARAR, asegurarModeloGestos, encenderGestos, EstadoModeloGestos } from './lib/gestos'
// -portugues-voz, 2026-10-22- Suma LANG_MOTOR, el único mapa de idioma a código del motor.
import { crearVozEnSilencio, escucharRedDelNavegador, idiomaDeVoz, LANG_MOTOR, EstadoVozEnSilencio, IdiomaVoz, VozEnSilencio } from './lib/vozAPedido'
import { descargaForzada } from './lib/forzado104'
import { confirmadorNuevo, revisar as revisarGesto } from './lib/confirmadorGestos'
import { vigiaNuevo, oirParcial, oirFinal, debePedir, alPedir, alResponder, Vigia } from './lib/vigiaGestos'
// -tarea 88, segunda vuelta- El fin de la última palabra del FINAL, para el corte de la palma.
import { tomarFinUltimaPalabraEpochMs } from './lib/diagnostico'
// Antes -hasta el 09-11-2026-, sin IconoCerrar, que usa la nota de inactivo de la hoja:
// import { IconoAtras, IconoPausa, IconoParar, IconoTacho, IconoEmpezar, IconoEmpezarAPausa, IconoVentanaFlotante } from './components/IconosApp'
import { IconoAtras, IconoPausa, IconoParar, IconoTacho, IconoEmpezar, IconoEmpezarAPausa, IconoVentanaFlotante, IconoCerrar } from './components/IconosApp'
import { t, useTextos, TITULO_SIN_NOMBRE, idiomaEnFrase } from './textos'
import { idiomaApp, leerIdiomaDelTelefono } from './lib/idioma'
import { PASOS_LETRA } from './components/estiloLectura'
// -ajustes de pantallas, cuarta vuelta, 10-10-2026- Ninguna puerta abre ya la pantalla completa de Ajustes:
// todas abren el panel de vidrio en el lugar. Antes: import { PantallaAjustes } from './components/PantallaAjustes'
import { PanelAjustesFlotante } from './components/PanelAjustes'
import type { AjustesLectura } from './components/FilasAjustesLectura'
import { DialogoMicrofono } from './components/DialogoMicrofono'
// -proxima-version, 2026-11-07- El aviso de límite gratis antes de grabar o leer con voz.
import { DialogoLimiteGratis } from './components/DialogoLimiteGratis'
import { DialogoPermiso } from './components/DialogoPermiso'
import { tituloDeBienvenida, bloqueDeBienvenida } from './app/bienvenida'
import type { FondoToma } from './lib/fondoToma'
// -recuadro-arrastre- Antes: import { GUION_VACIO, sanitizarColores, sanitizarEngine, cargarAjustesGuardados, ajustarFuenteValida } from './app/ajustesIniciales'
import { GUION_VACIO, sanitizarColores, sanitizarEngine, cargarAjustesGuardados, ajustarFuenteValida, corregirRecuadroEnCero } from './app/ajustesIniciales'
// -avisos de guardado, B, 22-12-2026- Suma lo que dura «Video guardado». Antes: import { useAviso } from './hooks/useAviso'
// -tres videos sin marca, 25-12-2026- MS_AVISO_CUENTA. Antes: import { useAviso, MS_AVISO_CORTO, MS_AVISO_LARGO } from './hooks/useAviso'
import { useAviso, MS_AVISO_CORTO, MS_AVISO_LARGO, msVideoGuardado } from './hooks/useAviso'
import { pasoRachaGuardado } from './lib/rachaGuardado'
import { AvisoBreve } from './components/AvisoBreve'
// -avisos de guardado, A, 22-12-2026- «Guardando la toma…», ahora en su propio componente.
import { AvisoGuardandoToma } from './components/AvisoGuardandoToma'
import { IndicadorPrecarga } from './components/IndicadorPrecarga'
import { PanelDiagnostico } from './components/PanelDiagnostico'
// Las herramientas de prueba no viajan a Play -tarea 84, src/lib/herramientas.ts-.
// LA VENTANA FLOTANTE YA NO DEPENDE DE HERRAMIENTAS -10-11-2026-. Nacio como prototipo y todas sus entradas llevaban
// delante «HERRAMIENTAS && Capacitor.isNativePlatform()»: en Play -VITE_HERRAMIENTAS=0- la rama entera desaparecia y
// el AAB salia sin ventana aunque el codigo estuviera en main. Javier la aprobo en el g86 con la APK 820 y pasa a
// producto: ahora la condicion es solo Capacitor.isNativePlatform(). HERRAMIENTAS queda para lo que si es de prueba:
// diagnostico, corpus y mediciones.
import { HERRAMIENTAS } from './lib/herramientas'
// Prototipo del 08-11-2026: todos los usos se eliminan del paquete de Play.
// Antes -2026-11-09-: import { VentanaDePrueba, type OpcionesPruebaFlotante, type AccionPruebaFlotante } from './lib/ventanaDePrueba'
import { VentanaDePrueba, type OpcionesPruebaFlotante, type AccionPruebaFlotante, type EstadoSesionFlotante } from './lib/ventanaDePrueba'
// Antes -08-11-2026-: import { tokenAlVolver, limitarTransparencia, limitarTamanoLetra, colorConAlfa } from './lib/flotante'
// Antes -hasta el 12-12-2026-: sin ayudaAppsDescargadas -encargo 1 de Duet, Xiaomi-.
import { tokenAlVolver, limitarTransparencia, limitarTamanoLetra, colorConAlfa, siguienteHojaFlotante, ayudaAppsDescargadas, type HojaFlotante } from './lib/flotante'
import { AjustesFlotante } from './flotante/AjustesFlotante'
import { SelectorFlotante } from './flotante/SelectorFlotante'
import { guionDeLaTarjeta, avisoAlArchivar } from './lib/portada'

// Cuanto se quedan los controles a la vista despues de un toque, mientras se lee.
// -controles-que-se-desvanecen, 14-10-2026- A los 2,5 s empiezan a irse -se desvanecen en MS_PANTALLA,
// useAparecer-. Javier: «en vez que desaparezca a los 4 segundos, comience a desaparecer a los 2,5».
// Antes: const MS_CONTROLES_A_LA_VISTA = 4000
const MS_CONTROLES_A_LA_VISTA = 2500


interface AppProps {
  motor?: MotorDeVoz
  repoOverride?: RepositorioGuiones
}

type Vista = 'biblioteca' | 'editor' | 'lectura'
type EstadoToma = 'listo' | 'leyendo'

export { PAREJAS_COLOR }

// tituloDeBienvenida y bloqueDeBienvenida viven en app/bienvenida.ts desde el 29-09-2026
// -tarea 81-; se vuelven a exportar desde aca porque las pruebas las importan de '../App'.
export { tituloDeBienvenida, bloqueDeBienvenida } from './app/bienvenida'


// La esquina guardada del recuadro, o abajo a la derecha si no hay ninguna o no es válida
// -tarea 83, 30-09-2026: la leen las dos claves de la tableta-.
function leerEsquina(clave: string): EsquinaRecuadroH {
  try {
    const v = localStorage.getItem(clave)
    if (v === 'der-arriba' || v === 'der-abajo' || v === 'izq-arriba' || v === 'izq-abajo') return v
  } catch (e) {}
  return 'der-abajo'
}

// EL TIEMPO PARA DESHACER UN GUION BORRADO -mejoras de claridad, 21-10-2026-: el aviso «Guion borrado» con
// Deshacer dura 6 s -antes 5- y el guion se borra de verdad recién al terminar. Javier: «a veces uno se
// demora más en encontrarlo que en apretarlo».
const MS_DESHACER_GUION = 6000
// -apertura, 22-12-2026- El tope de la entrada en el teléfono: pase lo que pase con Arranque.listo(), a los 9 s
// desde que se monta App la entrada se suelta. Antes era de 3.000 y se reiniciaba cuando cambiaba cargado.
export const MS_TOPE_RELEVO = 9000

export default function App({ motor, repoOverride }: AppProps) {
  // El idioma de la app: al cambiarlo en el cajon de la portada, App y todo lo que cuelga de
  // ella se redibuja con los textos nuevos -textos/index.ts-.
  // -tarea 104- Además se guarda: al cambiarlo se baja en silencio la voz del otro idioma.
  // Antes: useTextos()
  const idiomaDeLaApp = useTextos()
  const repoRef = useRef<RepositorioGuiones>(repoOverride || new RepositorioIndexedDB())
  const repoGrabacionesRef = useRef<RepositorioGrabaciones>(
    repoOverride ? new RepositorioGrabacionesMemoria() : new RepositorioGrabacionesIndexedDB()
  )
  // LA CARGA INICIAL ES ASINCRONA Y PUEDE TERMINAR CON App YA DESMONTADA. Paso en el CI el
  // 26-09-2026 -corridas 290 y 291-: tarea47 termino, se desarmo el entorno de prueba, y
  // recien ahi la carga de la biblioteca llamo a un setState; React busco window y no estaba.
  // Las 341 pruebas pasaban igual y el CI quedo rojo por ese error suelto, a veces si y a
  // veces no. Cada await de la carga mira esto antes de tocar el estado.
  const montadoRef = useRef<boolean>(true)
  useEffect(() => {
    montadoRef.current = true
    return () => {
      montadoRef.current = false
    }
  }, [])
  const [usandoMemoriaFallback, setUsandoMemoriaFallback] = useState<boolean>(false)
  const [errorRepositorio, setErrorRepositorio] = useState<string | null>(null)
  // -parar-largo, 15-10-2026- Desde el primer toque de Parar hasta que se abre el visor: el botón queda
  // desactivado y se lee «Guardando la toma…». Es solo lo que se ve; la guarda está en cortarTomaVideo.
  const [guardandoTomaVisible, setGuardandoTomaVisible] = useState<boolean>(false)

  // En el teléfono la entrada se monta desde el primer render, con la marca quieta,
  // tapando la portada. El aviso del plugin (o el tope) solo suelta la animación.
  // Antes: const [mostrarEntrada, setMostrarEntrada] = useState<boolean>(false)
  const [mostrarEntrada, setMostrarEntrada] = useState<boolean>(Capacitor.isNativePlatform())
  const [entradaPuedeAnimar, setEntradaPuedeAnimar] = useState<boolean>(false)
  const [vista, setVista] = useState<Vista>('biblioteca')
  const origenLecturaRef = useRef<'biblioteca' | 'editor'>('editor')
  const [rectTarjeta, setRectTarjeta] = useState<DOMRect | null>(null)
  const prevVistaRef = useRef<Vista | null>(null)
  const [direccion, setDireccion] = useState<'adentro' | 'atras' | 'inicial'>('inicial')
  const guionModificadoRef = useRef<boolean>(false)
  // Antes: const editorRef = useRef<Editor | null>(null)
  // El editor expone pegar(texto): pega con el onPegado propio del editor.
  const editorRef = useRef<Editor | null>(null) as React.MutableRefObject<Editor | null> & { pegar?: (texto: string) => void }
  const { avisoInfo, mostrarAviso, cerrarAviso } = useAviso()

  const getNivelVista = (v: Vista): number => {
    if (v === 'biblioteca') return 1
    if (v === 'editor') return 2
    return 3
  }

  // -atrás predictivo, 11-10-2026- La vuelta que llega de un gesto de atrás confirmado con animación
  // -ver el cableado del gesto, junto a handleVolverAtras-. La consume el efecto de abajo en el cambio
  // de vista que ese mismo gesto provoca.
  const vueltaPredictivaRef = useRef<boolean>(false)

  useEffect(() => {
    if (prevVistaRef.current !== null && prevVistaRef.current !== vista) {
      const prevNivel = getNivelVista(prevVistaRef.current)
      const actualNivel = getNivelVista(vista)
      // -atrás predictivo- Si la vuelta llegó del gesto y el destino es la biblioteca, la biblioteca ya
      // estaba a la vista detrás de la pantalla que se fue: no vuelve a entrar. Con su entrada de
      // siempre -pantallaEntraAtras, desde opacidad 0- se apagaba y se volvía a prender. La vuelta al
      // editor desde Leer o Grabar abiertos desde él entra como siempre: el editor no estaba detrás.
      // Antes: setDireccion(actualNivel >= prevNivel ? 'adentro' : 'atras')
      if (!(vueltaPredictivaRef.current && vista === 'biblioteca')) {
        setDireccion(actualNivel >= prevNivel ? 'adentro' : 'atras')
      }
      vueltaPredictivaRef.current = false
    }
    prevVistaRef.current = vista
  }, [vista])

  // -cuenta-321, 22-12-2026- EL EDITOR PARTE ARRIBA Y LA PORTADA VUELVE A SU LUGAR. La página entera es la que se
  // desplaza, y el editor heredaba lo bajada que estaba la portada: medido por Javier en 8927850, con la portada al
  // final y abriendo un guion, «Guiones» quedaba a -57 px del borde en 360x712 y a -70 en 1280x800, fuera de la
  // pantalla. Ahora, al entrar al editor desde la portada -un guion o «Nuevo guion»-, la página parte en 0 antes de
  // pintar el primer cuadro; al volver con «Guiones», la portada queda donde estaba. Con el gesto de atrás sigue
  // como hoy: la portada queda arriba, como la mostró el gesto -volver, caso predictivo-. De Leer o Grabar al
  // editor no se toca. Lo bajada que está la portada se anota al desplazarse, mientras es la vista: leerlo al
  // cambiar llegaría tarde, con la página ya recortada al alto del editor. Antes, sin esto.
  const desplazamientoPortadaRef = useRef<number>(0)
  const vistaDesplazamientoRef = useRef<Vista>(vista)
  useEffect(() => {
    const alDesplazar = () => {
      if (vistaDesplazamientoRef.current !== 'biblioteca') return
      desplazamientoPortadaRef.current = (document.scrollingElement || document.documentElement).scrollTop
    }
    window.addEventListener('scroll', alDesplazar, { passive: true })
    return () => window.removeEventListener('scroll', alDesplazar)
  }, [])
  useLayoutEffect(() => {
    const antes = vistaDesplazamientoRef.current
    vistaDesplazamientoRef.current = vista
    if (antes === vista) return
    const raiz = document.scrollingElement || document.documentElement
    if (antes === 'biblioteca' && vista === 'editor') {
      raiz.scrollTop = 0
    } else if (antes === 'editor' && vista === 'biblioteca' && !vueltaPredictivaRef.current) {
      raiz.scrollTop = desplazamientoPortadaRef.current
    }
  }, [vista])

  const [guionesResumen, setGuionesResumen] = useState<ResumenGuion[]>([])
  const [guionActual, setGuionActual] = useState<Guion | null>(null)
  const [cargado, setCargado] = useState<boolean>(false)
  // -apertura, 22-12-2026- Mientras no se sepa si hay guiones o tomas, la portada no dice que no hay: deja ese lugar
  // en calma. Pasan a true al leer los guiones y la lista guardada de tomas, aunque la lectura falle.
  const [guionesSabidos, setGuionesSabidos] = useState<boolean>(false)
  const [tomasSabidas, setTomasSabidas] = useState<boolean>(false)
  // -apertura, 22-12-2026- El aviso de tomas recuperadas, guardado hasta que la persona esté en la portada.
  const [avisoRecuperadas, setAvisoRecuperadas] = useState<{ n: number; masReciente: ResumenGrabacion } | null>(null)

  // Ajustes persistentes
  // -recuadro-arrastre, 15-10-2026- El recuadro guardado en 0,0 por el error de la 0.9.1 vuelve una sola
  // vez a los de fábrica -corregirRecuadroEnCero-. Antes: const ajustesPrevios = cargarAjustesGuardados() || {}
  const ajustesPrevios = corregirRecuadroEnCero(cargarAjustesGuardados() || {})

  // EL MOTOR POR OMISION LO DECIDE EL ENTORNO.
  //
  // Corriendo como APK: VOSK NATIVO. El modelo viaja adentro de la aplicacion y la
  // biblioteca es codigo compilado, asi que no se baja nada y no se arma nada al
  // apretar Leer.
  //
  // Corriendo en un navegador: Vosk WASM, que es lo unico que hay ahi.
  //
  // POR QUE NO SE DEJA VOSK WASM DE OMISION TAMBIEN EN ANDROID. Porque baja 34 MB
  // en CADA lectura. Comprobado el 14 de septiembre de 2026 poniendo el telefono en
  // modo avion: no arranca. En el corpus se ve el efecto -el reconocedor no entrega
  // nada durante los primeros 11 a 13 segundos y la primera palabra que ubica es la
  // 13 o la 15 del guion-, y Javier leia tres renglones a ciegas cada vez.
  //
  // Antes de esto habia que elegir "Nativo (Android)" a mano en el selector. Javier
  // lo hizo y por eso funciono; cualquier otra persona arrancaba con el WASM.
  //
  // Y ANTES DE VOSK, la omision era Web Speech, que en su telefono entrega frases
  // enteras en las pausas y no los parciales densos con los que el motor fue medido:
  // leia con un reconocedor distinto del que estabamos midiendo y ninguno de los dos
  // lo sabia. Por eso la omision no se elige por comodidad, se elige por lo que el
  // motor necesita para funcionar como fue medido.
  //
  // La eleccion guardada del usuario manda sobre todo esto (siempre que sea un motor valido).
  const [engine, setEngine] = useState<IdMotor>(
    sanitizarEngine(ajustesPrevios.engine)
  )
  const [verTranscripcion, setVerTranscripcion] = useState<boolean>(Boolean(ajustesPrevios.verTranscripcion))
  const [mostrarTiempo, setMostrarTiempo] = useState<boolean>(ajustesPrevios.mostrarTiempo !== undefined ? Boolean(ajustesPrevios.mostrarTiempo) : true)
  // LA LETRA DE LA TABLETA -tarea 83, 30-09-2026-. Si los ajustes traen un tamaño guardado, manda
  // ese: no se pisa una elección previa. Si no traen ninguno, en tableta -y en el caso borde de la
  // hoja- la lectura parte en 32; en el teléfono sigue en 24, como siempre -letraPorOmision,
  // hooks/useLayout.ts-.
  const [fontSize, setFontSize] = useState<number>(() =>
    ajustesPrevios.fontSize !== undefined && ajustesPrevios.fontSize !== null
      ? ajustarFuenteValida(ajustesPrevios.fontSize)
      : letraPorOmision()
  )
  // Ajustes es capa, no piso -tarea 77, 28-09-2026-. Encima de todo; atras solo la cierra.
  const [ajustesAbiertos, setAjustesAbiertos] = useState(false)
  // Desde donde se abrio: cada puerta muestra lo suyo -PantallaAjustes, origen-.
  const [origenAjustes, setOrigenAjustes] = useState<'portada' | 'editor' | 'leer' | 'grabar'>('portada')
  const [mostrarDialogoMicrofono, setMostrarDialogoMicrofono] = useState(false)
  // -proxima-version, 2026-11-07- El aviso de límite gratis antes de empezar: el tipo y los números, o null.
  const [avisoLimiteGratis, setAvisoLimiteGratis] = useState<{ tipo: TipoToma; limiteSeg: number; segundosGuion: number } | null>(null)
  // -consentimiento-ue, 01-12-2026- EL AVISO DE CONSENTIMIENTO. pendiente: aplicarConsentimiento lo pidió al abrir y
  // espera a que no haya una toma andando. abierto: 'inicio' -la primera vez; el atrás cuenta como Rechazar- o
  // 'ajustes' -desde Acerca de Sigo, directo en la segunda capa; el atrás cierra sin cambiar nada-.
  const [avisoConsentimientoPendiente, setAvisoConsentimientoPendiente] = useState(false)
  const [avisoConsentimiento, setAvisoConsentimiento] = useState<'inicio' | 'ajustes' | null>(null)
  // La cámara negada, igual que el micrófono -tarea 84, F-: lib/camara.ts avisa y se abre el
  // mismo diálogo, con su título y su explicación.
  const [mostrarDialogoCamara, setMostrarDialogoCamara] = useState(false)
  useEffect(() => alNegarseLaCamara(() => setMostrarDialogoCamara(true)), [])
  // LA VOZ DEL IDIOMA, BAJÁNDOSE ANTES DE LEER -tarea 84, D3-. Solo en la versión de Play y solo
  // para el inglés, la primera vez: el avance real de la descarga, o el aviso de que falta
  // conexión. null es "no hay nada que mostrar", que es lo de siempre en la APK de prueba.
  // -tarea 104- Se suma 'rechazada': la persona dijo que no al diálogo de Play al apretar Empezar.
  // Antes: { estado: 'descargando' | 'sin-conexion' | 'error'; progreso: number; error: string | null } | null
  const [descargaVoz, setDescargaVoz] = useState<
    { estado: 'descargando' | 'sin-conexion' | 'rechazada' | 'error'; progreso: number; error: string | null } | null
  >(null)
  // LA VOZ PEDIDA EN SILENCIO -tarea 104, PASO 2-. Lo que va de cada idioma: bajando con su avance,
  // lista, sin conexión, en pausa o con error -lib/vozAPedido.ts-. vozBajadaN sube cada vez que una
  // termina, para que la precarga cargue el modelo recién bajado. idiomaLeido: ya se sabe el idioma de
  // la app -el plugin de Android contesta un instante después de abrir-; antes no se pide nada, para no
  // bajar el modelo equivocado.
  const [vozEnSilencio, setVozEnSilencio] = useState<Partial<Record<IdiomaVoz, EstadoVozEnSilencio>>>({})
  const [vozBajadaN, setVozBajadaN] = useState(0)
  const [idiomaLeido, setIdiomaLeido] = useState(false)
  const vozEnSilencioRef = useRef<VozEnSilencio | null>(null)
  const bajandoVozRef = useRef(false)
  // Sube al volver de LISTO: si la descarga termina después, la cuenta ya no parte en otra pantalla.
  const intentoVozRef = useRef(0)
  // MARGEN 5% POR OMISION. Javier lo eligio mirando, el 13 de septiembre de 2026: puso 5 y
  // dijo que asi queda bien. Con el tope de 90% que lleva la columna por dentro, 5% de
  // padding deja el texto en el 81% del ancho de la pantalla. Estaba en 10, que da 72%.
  // Desde el 27-09-2026 el tope es 93% -estiloLectura.ts- y el texto queda en ~83,5%.
  const [marginPercent, setMarginPercent] = useState<number>(ajustesPrevios.marginPercent !== undefined ? Number(ajustesPrevios.marginPercent) : 5)
  const [mirror, setMirror] = useState<boolean>(Boolean(ajustesPrevios.mirror))
  const [lineasZona] = useState<number>(ajustesPrevios.lineasZona !== undefined ? Number(ajustesPrevios.lineasZona) : 3)
  // "DONDE LEES" YA NO OFRECE ABAJO. Se fue el 24 de septiembre de 2026; el dueno:
  // "nadie lee abajo". El boton salio de TeleprompterView. Aca queda la consecuencia:
  // a quien lo tenia guardado le cae en arriba, que ya era el valor por omision.
  // banda.ts sigue sabiendo calcular 'abajo' -esta congelado y sus pruebas lo miden-,
  // pero desde la pantalla ya no se puede elegir.
  const [anclajeZona, setAnclajeZona] = useState<'arriba' | 'medio' | 'abajo'>(
    ajustesPrevios.anclajeZona === 'medio' ? 'medio' : 'arriba'
  )
  // DOS TEMAS, NO TRES. "Sistema" se fue el 21 de septiembre de 2026; el motivo
  // esta escrito en BibliotecaView, donde vive el control. Aca solo queda la
  // consecuencia: a quien lo tenia guardado le cae en oscuro, que ya era el
  // valor por omision.
  const [tema, setTema] = useState<'claro' | 'oscuro'>(() => {
    let yaImpuesto = false
    try {
      yaImpuesto = localStorage.getItem('teleprompter_oscuro_impuesto') === 'true'
    } catch (e) {}

    if (!yaImpuesto) {
      try {
        localStorage.setItem('teleprompter_oscuro_impuesto', 'true')
      } catch (e) {}
      return 'oscuro'
    }

    if (ajustesPrevios.tema === 'claro' || ajustesPrevios.tema === 'oscuro') {
      return ajustesPrevios.tema
    }
    return 'oscuro'
  })

  // COLUMNA ANCHA POR OMISION. Estaba en angosta y Javier lo pregunto el 13 de septiembre
  // de 2026: la angosta es una opcion para quien la quiera, no el punto de partida. En un
  // telefono la angosta deja tres o cuatro palabras por renglon y obliga a saltar de linea
  // todo el tiempo. Y ahora la eleccion se recuerda, como el resto de los ajustes.
  const [columnaAngosta, setColumnaAngosta] = useState<boolean>(
    ajustesPrevios.columnaAngosta !== undefined ? Boolean(ajustesPrevios.columnaAngosta) : false
  )

  // lado: lo que recuerda Voltear. Se persiste.
  // conCamara: de ESTA entrada. Lo pone la puerta. No se persiste.
  // El que solo lee no pide permiso ni enciende la camara.
  const [ladoCamara, setLadoCamara] = useState<LadoCamara>(() => {
    if (ajustesPrevios.ladoCamara === 'trasera' || ajustesPrevios.ladoCamara === 'frontal') {
      return ajustesPrevios.ladoCamara
    }
    if (ajustesPrevios.modoCamara === 'trasera' || ajustesPrevios.modoCamara === 'frontal') {
      return ajustesPrevios.modoCamara
    }
    return 'frontal'
  })
  const [conCamara, setConCamara] = useState<boolean>(false)
  const [estadoToma, setEstadoToma] = useState<EstadoToma>('listo')
  // La intención solo vive durante ESTE toque. Ni el límite ni un diálogo la pueden heredar.
  const intencionFlotanteRef = useRef<OpcionesPruebaFlotante | null>(null)
  const preparandoFlotanteRef = useRef(false)
  const entrandoFlotanteRef = useRef(false)
  // -9-nov-2026, orden t162u, punto 2- La apertura de la ventana en curso -VentanaDePrueba.abrir() y, si se canceló
  // mientras tanto, el retiro de su sesión-. Un Empezar posterior la espera antes de pedir la suya: Android devuelve la
  // sesión que ya existe a un abrir duplicado, y el retiro de la cancelada se llevaría la del intento nuevo.
  const aperturaFlotanteEnCursoRef = useRef<Promise<void> | null>(null)
  const sesionFlotanteRef = useRef<number | null>(null)
  const anteriorTomaFlotanteRef = useRef<EstadoToma>('listo')
  const accionesFlotanteRef = useRef<(accion: AccionPruebaFlotante) => void>(() => {})
  const [oyenteFlotanteListo, setOyenteFlotanteListo] = useState(false)
  // Antes -08-11-2026-: const [hojaFlotante, setHojaFlotante] = useState<null | 'preparacion' | 'accesibilidad'>(null). Ahora la hoja sabe si se fue a
  // Ajustes y si volvió sin activar -lib/flotante.ts, siguienteHojaFlotante-.
  const [hojaFlotante, setHojaFlotante] = useState<HojaFlotante>(null)
  // LA ELECCIÓN DEL DOCK -banda A, 09-11-2026-. Vale para esta lectura: vive solo en memoria y no va a los ajustes
  // guardados -sigo_ajustes-. Empezar con ella abre la autorización o la preparación.
  const [flotanteElegido, setFlotanteElegido] = useState(false)
  // El ancho de la banda que se va a abrir -VentanaDePrueba.anchoDeLaBandaDp-: la muestra de la preparación lo usa
  // para que se vea lo que se leerá. 358 es el de A de pie en la referencia de 390.
  const [anchoBandaFlotante, setAnchoBandaFlotante] = useState(358)
  const [transparenciaFlotante, setTransparenciaFlotante] = useState(0)
  const [fontSizeFlotante, setFontSizeFlotante] = useState(24)
  const [ventanaFlotanteAbierta, setVentanaFlotanteAbierta] = useState(false)
  const cuentaFlotanteInicioRef = useRef<number | null>(null)
  // MIENTRAS LA VENTANA ESTÁ ABIERTA, LA SESIÓN LA MANDA ANDROID -09-11-2026-. Medido en el g86: la página de Sigo,
  // atrás, deja de correr al minuto -ver el informe del PR-, y Pausa, Seguir y el límite dejaban de andar. Sigo solo
  // manda los estados de la cuenta de Empezar; después, Android -VentanaDePrueba, SesionVentana-.
  const estadoFlotanteRef = useRef({ vioCuenta: false, terminada: false })
  // -9-nov-2026, orden t160u, punto 4- La cuenta de Empezar llegó a su fin por sí misma -no la cancelaron-. La pone el
  // intervalo de handleStart al terminar; la baja cada cuenta nueva.
  const cuentaFlotanteCompletaRef = useRef(false)
  // De qué LISTO se entró a la ventana: al volver, Sigo queda en ese -Leer o Grabar-.
  const origenFlotanteRef = useRef<'leer' | 'grabar' | null>(null)
  // Desde Grabar, Empezar espera a que la cámara se apague -setConCamara(false)- y entonces abre la ventana.
  const [empezarFlotanteSinCamara, setEmpezarFlotanteSinCamara] = useState(false)
  // -9-nov-2026- Mientras se espera el cierre nativo de la cámara desde Grabar: un segundo toque no pide otro cierre.
  // El intento lo sube la salida de Grabar: un cierre que se confirma después de salir ya no abre la ventana.
  // Antes -9-nov-2026, orden t160u, punto 1-: const apagandoParaFlotanteRef = useRef(false)
  // Razón: con esa marca, un Empezar después de cancelar la preparación no hacía nada -«el cierre ya está pedido»- y
  // el cierre pendiente, ya cancelado, tampoco abría: quedaba sin ventana y sin cámara. Ahora el cierre pendiente es
  // una promesa compartida: cada Empezar la espera con su propio intento, y solo el último vivo abre la ventana.
  const cierreCamaraFlotanteRef = useRef<Promise<{ cerrada: boolean; fallo: unknown }> | null>(null)
  const intentoApagadoFlotanteRef = useRef(0)
  // El intento que todavía espera el cierre para abrir la ventana; null si se canceló -cerrar la preparación, salir de
  // Grabar- o ya se resolvió. Con null al confirmarse el cierre, nadie necesita la cámara apagada.
  const intentoEnEsperaFlotanteRef = useRef<number | null>(null)
  // Si la persona sigue en el LISTO de Grabar: lo mira el cierre cancelado para decidir si vuelve la vista previa.
  const enListoDeGrabarRef = useRef(false)
  // Lo sube el cierre cancelado para que el efecto de la cámara la vuelva a encender -ver ese efecto-.
  const [reencenderCamara, setReencenderCamara] = useState(0)
  // Con la X desde Grabar, la cámara vuelve cuando Sigo vuelve al frente, no en segundo plano.
  const grabarAlVolverAlFrenteRef = useRef(false)

  useEffect(() => {
    if (!(Capacitor.isNativePlatform())) return
    let desmontado = false
    let quitar: (() => Promise<void>) | undefined
    void (async () => {
      const oyente = await VentanaDePrueba.addListener('accion', accion => accionesFlotanteRef.current(accion))
      if (desmontado) { await oyente.remove(); return }
      quitar = () => oyente.remove()
      setOyenteFlotanteListo(true)
    })().catch(e => console.warn('SigoFlotante', 'no se pudo instalar el oyente', e))
    return () => {
      desmontado = true
      void quitar?.().catch(e => console.warn('SigoFlotante', 'no se pudo quitar el oyente', e))
    }
  }, [])

  useEffect(() => {
    if (!(Capacitor.isNativePlatform())) return
    const anterior = anteriorTomaFlotanteRef.current
    anteriorTomaFlotanteRef.current = estadoToma
    if (anterior === 'leyendo' && estadoToma === 'listo' && sesionFlotanteRef.current !== null) {
      sesionFlotanteRef.current = null
      setVentanaFlotanteAbierta(false)
      void VentanaDePrueba.cerrar()
        .catch(e => console.warn('SigoFlotante', 'cerrar falló', e))
    }
  }, [estadoToma])

  // AL VOLVER DE AJUSTES SE CONSULTA EL ESTADO REAL -banda A, 09-11-2026-. Activo: la preparación. Inactivo: el mismo
  // aviso con la nota de que sigue desactivado, para reintentar o desistir. Antes -08-11-2026-, con la hoja
  // 'accesibilidad': if (!e.accesibilidad) return -en silencio- y, si estaba activo, setHojaFlotante('preparacion').
  // Las líneas de entonces:
  //   if (!(HERRAMIENTAS && Capacitor.isNativePlatform()) || hojaFlotante !== 'accesibilidad') return
  //   void VentanaDePrueba.estado().then(e => {
  //     if (!e.accesibilidad) return
  //     console.info('SigoFlotante', `volvió a Sigo volvioSolo=${e.volvioSolo ?? false} página=${e.paginaAjustes || ''}`)
  //     setHojaFlotante('preparacion')
  //   })
  const esperandoAccesibilidad = hojaFlotante?.tipo === 'autorizacion' && hojaFlotante.esperando
  useEffect(() => {
    if (!(Capacitor.isNativePlatform()) || !esperandoAccesibilidad) return
    const sub: any = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) return
      void VentanaDePrueba.estado().then(e => {
        console.info('SigoFlotante', `volvió a Sigo accesibilidad=${e.accesibilidad} volvioSolo=${e.volvioSolo ?? false} página=${e.paginaAjustes || ''}`)
        setHojaFlotante(h => siguienteHojaFlotante(h, { tipo: 'volver', accesibilidad: e.accesibilidad }))
      }).catch(err => console.warn('SigoFlotante', 'no se pudo leer estado al volver', err))
    })
    return () => {
      try {
        if (sub && typeof sub.then === 'function') sub.then((h: any) => h?.remove?.()).catch(() => {})
        else if (sub && typeof sub.remove === 'function') sub.remove()
      } catch {}
    }
    // Antes -08-11-2026-: }, [hojaFlotante])
  }, [esperandoAccesibilidad])

  const [fondoToma, setFondoToma] = useState<FondoToma>(
    (ajustesPrevios.fondoToma === 'recuadro' || ajustesPrevios.fondoToma === 'oculta')
      ? ajustesPrevios.fondoToma
      : 'detras'
  )
  const [recuadroX, setRecuadroX] = useState<number>(
    typeof ajustesPrevios.recuadroX === 'number' ? ajustesPrevios.recuadroX : 0.64
  )
  // CONTROL POR GESTOS -tarea 88, 04-10-2026-. Apagado de fábrica. Se guarda en teleprompter_ajustes.
  const [gestosAlGrabar, setGestosAlGrabar] = useState<boolean>(ajustesPrevios.gestosAlGrabar === true)
  const [estabilizar, setEstabilizar] = useState<boolean>(
    ajustesPrevios.estabilizar !== undefined ? Boolean(ajustesPrevios.estabilizar) : true
  )
  const [recuadroY, setRecuadroY] = useState<number>(
    typeof ajustesPrevios.recuadroY === 'number' ? ajustesPrevios.recuadroY : 0.52
  )
  // LA ESQUINA DEL RECUADRO CON EL TELÉFONO DE LADO -tarea 82, A5, 29-09-2026-. Se guarda aparte,
  // en su propia clave: la posición en vertical -recuadroX, recuadroY- es un punto de la pantalla
  // vertical y no se toca al girar. Por omisión abajo a la derecha, como en la hoja de medidas.
  const [esquinaRecuadroH, setEsquinaRecuadroH] = useState<EsquinaRecuadroH>(() => {
    try {
      const v = localStorage.getItem('sigo_recuadro_esquina_h')
      if (v === 'der-arriba' || v === 'der-abajo' || v === 'izq-arriba' || v === 'izq-abajo') return v
    } catch (e) {}
    return 'der-abajo'
  })
  const elegirEsquinaRecuadroH = useCallback((e: EsquinaRecuadroH) => {
    setEsquinaRecuadroH(e)
    try {
      localStorage.setItem('sigo_recuadro_esquina_h', e)
    } catch (err) {}
  }, [])
  // LA ESQUINA DEL RECUADRO EN TABLETA -tarea 83, 30-09-2026-. Una clave por diseño, aparte de la
  // del teléfono: la zona libre de cada uno es otra -entre la barra y el dock en vertical, entre
  // los rieles de lado- y la esquina que se eligió en una no tiene por qué valer en la otra.
  const [esquinaRecuadroTabV, setEsquinaRecuadroTabV] = useState<EsquinaRecuadroH>(() => leerEsquina('sigo_recuadro_esquina_tab_v'))
  const [esquinaRecuadroTabH, setEsquinaRecuadroTabH] = useState<EsquinaRecuadroH>(() => leerEsquina('sigo_recuadro_esquina_tab_h'))
  const elegirEsquinaRecuadroTabV = useCallback((e: EsquinaRecuadroH) => {
    setEsquinaRecuadroTabV(e)
    try {
      localStorage.setItem('sigo_recuadro_esquina_tab_v', e)
    } catch (err) {}
  }, [])
  const elegirEsquinaRecuadroTabH = useCallback((e: EsquinaRecuadroH) => {
    setEsquinaRecuadroTabH(e)
    try {
      localStorage.setItem('sigo_recuadro_esquina_tab_h', e)
    } catch (err) {}
  }, [])
  // EL DISEÑO DE LA VENTANA -tarea 82, A1-: 'tel-h' es el teléfono de lado. Ver hooks/useLayout.ts.
  const layout = useLayout()
  // 30-09-2026, tarea 83: horizontal quiere decir "con rieles a los lados", y los rieles están en
  // el teléfono de lado Y en la tableta de lado -con sus propias medidas, styles-tableta.css-. La
  // tableta vertical no tiene rieles: tiene barra arriba y dock abajo -tabletaVertical-.
  const horizontal = layout === 'tel-h' || layout === 'tab-h'
  const tabletaVertical = layout === 'tab-v'
  const tableta = layout === 'tab-v' || layout === 'tab-h'
  // La esquina que vale en el diseño de ahora, y quién la guarda.
  const esquinaRecuadroActual = layout === 'tab-v' ? esquinaRecuadroTabV : layout === 'tab-h' ? esquinaRecuadroTabH : esquinaRecuadroH
  const elegirEsquinaRecuadroActual = layout === 'tab-v' ? elegirEsquinaRecuadroTabV : layout === 'tab-h' ? elegirEsquinaRecuadroTabH : elegirEsquinaRecuadroH
  const [calidadVideo, setCalidadVideo] = useState<string>(
    typeof ajustesPrevios.calidadVideo === 'string' ? ajustesPrevios.calidadVideo : '1080p'
  )
  const [calidadesSoportadas, setCalidadesSoportadas] = useState<string[]>(['1080p', '720p', '480p'])
  const [bytesLibres, setBytesLibres] = useState<number | null>(null)

  const coloresIniciales = sanitizarColores(ajustesPrevios.colorFondo, ajustesPrevios.colorLetra)
  const [colorFondo, setColorFondo] = useState<string>(coloresIniciales.colorFondo)
  const [colorLetra, setColorLetra] = useState<string>(coloresIniciales.colorLetra)
  const [tipoFuente, setTipoFuente] = useState<'sans' | 'serif'>(
    ajustesPrevios.tipoFuente === 'serif' ? 'serif' : 'sans'
  )

  // Mientras estemos arreglando el motor, toda lectura se mide. Se puede apagar si
  // alguna vez estorba, pero la omision es medir.
  // EN PLAY NO SE MIDE -tarea 84, B4, 29-09-2026-. Medir es grabar el audio de cada lectura con
  // el micrófono del navegador y guardarlo en el teléfono -lib/grabadorCorpus.ts, guardarLectura-:
  // un instrumento de prueba, que en la versión de Play ni siquiera se puede apagar, porque el
  // panel de corpus no viaja. En la APK de prueba y en el navegador sigue en true, como siempre.
  const [medirLectura, setMedirLectura] = useState<boolean>(HERRAMIENTAS)
  const [modoManual, setModoManual] = useState<boolean>(false)
  const [mostrarDiagnostico, setMostrarDiagnostico] = useState<boolean>(false)
  const [mostrarPanelCorpus, setMostrarPanelCorpus] = useState<boolean>(false)
  const [mostrarPanelMediciones, setMostrarPanelMediciones] = useState<boolean>(false)
  // LAS LÍNEAS SigoExport DEL NATIVO -tarea 87, paso 0, 03-10-2026-. Se juntan mientras la app está
  // abierta, con el panel abierto o no: el guardado desde el visor también se mide. Solo en la APK
  // de prueba -HERRAMIENTAS-; en Play esta rama no existe.
  useEffect(() => {
    if (!HERRAMIENTAS) return
    let dejar: (() => Promise<void>) | null = null
    let vigente = true
    escucharMediciones(recibirLineaNativa).then((f) => {
      if (vigente) dejar = f
      else void f()
    })
    return () => {
      vigente = false
      if (dejar) void dejar()
    }
  }, [])
  const [camaraActiva, setCamaraActiva] = useState<boolean>(false)
  // evento=camara SOLO AL ENCENDERSE -tarea 87, paso 0, 03-10-2026-. Con la cámara detrás, la franja
  // de diagnóstico se esconde y el panel no se abre en LISTO: se anota sola, un segundo y medio
  // después de encender -capgo ya armó la vista previa-. Solo en la APK de prueba.
  useEffect(() => {
    if (!HERRAMIENTAS || !camaraActiva) return
    const t = setTimeout(() => { void anotarCamara(calidadVideo).catch(() => {}) }, 1500)
    return () => clearTimeout(t)
  }, [camaraActiva, calidadVideo])
  const [grabaciones, setGrabaciones] = useState<ResumenGrabacion[]>([])
  // LA PORTADA DE PRIMERA VEZ -portada y editor, 16-12-2026, lib/portadaPrimeraVez.ts-. Sale solo si nunca terminó
  // una toma -lectura o grabación-, no hay videos ni suscripción, y en la tarjeta y en la lista solo está el Hola.
  // tomaGuardada parte de las marcas guardadas -incluida la de la oferta de bienvenida que ya escribía la 1.5- y
  // pasa a true al terminar la primera toma, sin esperar a recargar. No depende de Analytics.
  const [tomaGuardada, setTomaGuardada] = useState<boolean>(() => huboTomaGuardada())
  const estadoSubPortada = useSyncExternalStore(suscribirSuscripcion, estadoSuscripcion, estadoSuscripcion)
  const primeraVez = useMemo(() => decidirPrimeraVez({
    idGuionTarjeta: guionDeLaTarjeta(guionesResumen)?.id,
    idsGuiones: guionesResumen.map((g) => g.id),
    cantidadGrabaciones: grabaciones.length,
    conSuscripcion: estadoSubPortada.tipo === 'conSuscripcion',
    huboToma: tomaGuardada
  }), [guionesResumen, grabaciones, estadoSubPortada, tomaGuardada])
  // «Leer en voz alta» la primera vez: abre el Hola y empieza solo, sin el dock de LISTO. Ver handleLeerDirecto.
  const [empezarDirectoPendiente, setEmpezarDirectoPendiente] = useState(false)
  // -momento heroe, 18-12-2026- ARRANQUE EN CURSO: desde que Empezar se acepta hasta que la toma empieza o no logra
  // empezar -handleEmpezarDesdeListo-. Con esto el boton de empezar queda «en marcha» -cuadrado redondeado- tambien
  // en el camino directo de la primera vez, que no pasa por el boton, y vuelve a circulo si la toma no empieza
  // -microfono negado, voz sin bajar, aviso del limite gratis-: TeleprompterView, botonTransformado. Se cuenta con
  // una referencia por si llega un segundo toque mientras baja la voz.
  const [arrancandoToma, setArrancandoToma] = useState(false)
  const arranquesEnCursoRef = useRef(0)
  const [grabandoVideo, setGrabandoVideo] = useState<boolean>(false)
  const [grabacionAbierta, setGrabacionAbierta] = useState<ResumenGrabacion | null>(null)
  // -avisos de guardado, B, 22-12-2026- Para «Video guardado»: el guardado sigue aunque se cierre el visor -tarea 87-, y
  // su aviso llega por la flecha que App le pasó al visor al empezar, con el estado de ese momento. Lo de ahora va en
  // referencias: qué toma está abierta, y la última copia que el visor anotó en la galería -onCambio con galeriaUri, que
  // el visor llama siempre justo antes de avisar que guardó-.
  const grabacionAbiertaRef = useRef<ResumenGrabacion | null>(grabacionAbierta)
  // -la pantalla del video, 24-12-2026- Lo que el atrás hace primero con la pantalla del video abierta: salir de «Ver
  // completo» -ReproductorGrabacion la llena-. Devuelve true si salió.
  const salirDeVerCompletoRef = useRef<(() => boolean) | null>(null)
  grabacionAbiertaRef.current = grabacionAbierta
  const ultimaCopiaGuardadaRef = useRef<{ id: string; uri: string } | null>(null)
  // -como las mejores, bloque 0, 21-12-2026- EL CIERRE DE LA ÚLTIMA TOMA. En lectura, la tarjeta -la primera- o la
  // línea -las siguientes-; en grabación, lo que el visor muestra de esa toma -franja o dato-. Ver lib/cierreToma.ts.
  const [cierreLectura, setCierreLectura] = useState<{ forma: Exclude<FormaCierre, 'franja'>; duracionMs: number; datos: DatosCierre } | null>(null)
  const [cierreGrabacion, setCierreGrabacion] = useState<{ id: string; forma: 'franja' | 'linea'; palabras: number } | null>(null)
  // El aviso de fin de siempre -avisarFinDeToma- no sale cuando el cierre ya dijo lo mismo.
  const cierreDijoFinRef = useRef(false)
  const grabandoVideoRef = useRef<boolean>(false)

  const { estado: estadoPrecarga, progreso: progresoPrecarga, error: errorPrecarga, reintentar: reintentarPrecarga } = usePrecargaModelo(engine)

  // Sincronizar tema con documentElement
  useEffect(() => {
    if (tema === 'claro' || tema === 'oscuro') {
      document.documentElement.setAttribute('data-tema', tema)
    } else {
      document.documentElement.removeAttribute('data-tema')
    }
  }, [tema])

  // LAS BARRAS DE ANDROID SIGUEN A SIGO, NO AL TELEFONO -28-09-2026-. En el moto g86 de Javier,
  // con el modo noche en automatico y de dia, la hora y la bateria salian en iconos oscuros sobre
  // el fondo oscuro de Sigo -casi invisibles- y la barra de navegacion blanca, tambien debajo del
  // texto de la lectura. Capacitor 8 pinta las barras segun el tema del TELEFONO -SystemBars,
  // estilo DEFAULT- y los styles.xml no alcanzan. La lectura es siempre oscura: ahi, iconos claros.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const oscuro = tema !== 'claro' || vista === 'lectura'
    // TAREA 90 -04-10-2026-: el estilo pasa por barrasDelSistema.ts, que es el único que llama a
    // SystemBars. Así el visor de lado -que esconde la barra de estado y pone el estilo oscuro- y la app
    // no se pisan: mientras el visor tiene las barras, este pedido espera y se aplica al soltarlas.
    // Antes era SystemBars.setStyle(...) aquí mismo, con este comentario en el catch:
    // sin el plugin -WebView muy viejo- quedan las barras del telefono, como antes
    fijarEstiloDeLaApp(oscuro)
  }, [tema, vista])

  // Guardar ajustes en localStorage ante cambios
  useEffect(() => {
    try {
      const objetoAjustes = {
        fontSize,
        marginPercent,
        mirror,
        lineasZona,
        anclajeZona,
        mostrarTiempo,
        verTranscripcion,
        tema,
        engine,
        columnaAngosta,
        colorFondo,
        colorLetra,
        tipoFuente,
        ladoCamara,
        modoCamara: ladoCamara,
        fondoToma,
        recuadroX,
        recuadroY,
        calidadVideo,
        // -tarea 88-
        gestosAlGrabar,
        estabilizar
      }
      localStorage.setItem('teleprompter_ajustes', JSON.stringify(objetoAjustes))
    } catch (e) {
    }
  }, [fontSize, marginPercent, mirror, lineasZona, anclajeZona, mostrarTiempo, verTranscripcion, tema, engine, columnaAngosta, colorFondo, colorLetra, tipoFuente, ladoCamara, fondoToma, recuadroX, recuadroY, calidadVideo, gestosAlGrabar, estabilizar])

  useEffect(() => {
    if (vista === 'lectura' && estadoToma === 'listo' && conCamara) {
      obtenerCalidadesSoportadas().then((s) => {
        setCalidadesSoportadas(s)
        if (!s.includes(calidadVideo)) {
          const nueva = s.includes('1080p') ? '1080p' : s[0] || '1080p'
          setCalidadVideo(nueva)
          fijarCalidadVideo(nueva)
        } else {
          fijarCalidadVideo(calidadVideo)
        }
      })
      obtenerEspacioLibre().then((b) => setBytesLibres(b))
    }
  }, [vista, estadoToma, conCamara, calidadVideo])

  const cargarBiblioteca = useCallback(async () => {
    let repo = repoRef.current
    try {
      const lista = await repo.listar()
      if (!montadoRef.current) return
      setGuionesResumen(lista)
    } catch (e) {
      if (!montadoRef.current) return
      console.warn('[App] Error al acceder a RepositorioIndexedDB, cayendo a RepositorioMemoria:', e)
      repo = new RepositorioMemoria()
      repoRef.current = repo
      repoGrabacionesRef.current = new RepositorioGrabacionesMemoria()
      setUsandoMemoriaFallback(true)
      setErrorRepositorio('IndexedDB no está disponible; se está usando almacenamiento en memoria.')
      try {
        const lista = await repo.listar()
        if (!montadoRef.current) return
        setGuionesResumen(lista)
      } catch (err) {
        console.warn('[App] Error al listar de RepositorioMemoria:', err)
      }
    }
  }, [])

  // -orden B, respaldo de los guiones, 20-10-2026- Con sesión, repoRef.current pasa a ser el repositorio
  // sincronizado, que envuelve al del teléfono; sin sesión, vuelve el del teléfono -src/lib/respaldo.ts-.
  // Las llamadas a repoRef.current no cambian. Lo que baja de la nube vuelve a leer la biblioteca. Con
  // repoOverride -las pruebas- no se enciende.
  useEffect(() => {
    if (repoOverride || !configuracionLista()) return
    return vigilarRespaldo(() => repoRef.current, (r) => { repoRef.current = r }, () => { void cargarBiblioteca() })
  }, [repoOverride, cargarBiblioteca])

  // -orden 1, los cimientos del cobro, 26-10-2026- RevenueCat: pide si hay suscripción y sigue a la cuenta
  // de Google -src/lib/suscripcion.ts-. Nadie usa el estado todavía. Con repoOverride -las pruebas- no se
  // enciende.
  useEffect(() => {
    if (repoOverride) return
    return vigilarSuscripcion()
  }, [repoOverride])

  // -idioma RevenueCat UI, 2026-10-29- Cada cambio del idioma de la app vuelve a
  // sincronizar el locale de la UI de RevenueCat. Con repoOverride -pruebas- no se enciende.
  useEffect(() => {
    if (repoOverride) return
    return vigilarLocaleUiPurchases()
  }, [repoOverride])

  // -orden 2, punto 2- Los límites desde Remote Config. Con repoOverride -pruebas- no se pide.
  // -consentimiento-ue, 01-12-2026- Apenas termina, el consentimiento: consentimiento_requerido llega en la misma
  // carga y aplicarConsentimiento decide -setConsent y después setEnabled- y dice si va el aviso.
  // Antes: void cargarLimites()
  // Con repoOverride -pruebas- Remote Config sigue sin pedirse, pero el consentimiento igual se decide: sin
  // cargarLimites, consentimientoRequerido() queda en null y aplicarConsentimiento lo trata como «no se sabe».
  // Así consentimientoApp.test.tsx prueba el aviso a través de <App>. Antes: if (repoOverride) return, antes de todo.
  useEffect(() => {
    let vigente = true
    void (repoOverride ? Promise.resolve() : cargarLimites())
      .then(() => aplicarConsentimiento())
      .then((r) => { if (vigente && r.mostrarAviso) setAvisoConsentimientoPendiente(true) })
    return () => { vigente = false }
  }, [repoOverride])

  // Cargar/Migrar al arrancar
  useEffect(() => {
    async function inicializar() {
      // Primero el idioma que Android tiene para la app -si esta el plugin-: el guion Hola
      // de mas abajo se crea en ese idioma.
      await leerIdiomaDelTelefono()
      if (!montadoRef.current) return
      // -idioma RevenueCat UI, 2026-10-29- Tras conocer el idioma efectivo de Android,
      // sincronizar Purchases.overridePreferredUILocale con el de la app.
      void sincronizarLocaleUiPurchases()
      // -tarea 104- Recién ahora se sabe qué voz pedir en silencio.
      setIdiomaLeido(true)
      // Verificar si el repositorio funciona o caer a fallback si no está disponible
      try {
        await repoRef.current.listar()
      } catch (e) {
        if (!montadoRef.current) return
        console.warn('[App] Error al acceder a RepositorioIndexedDB, cayendo a RepositorioMemoria:', e)
        repoRef.current = new RepositorioMemoria()
        repoGrabacionesRef.current = new RepositorioGrabacionesMemoria()
        setUsandoMemoriaFallback(true)
        setErrorRepositorio('IndexedDB no está disponible; se está usando almacenamiento en memoria.')
      }

      let textoViejo: string | null = null
      try {
        textoViejo = localStorage.getItem('teleprompter_script')
      } catch (e) {
      }

      if (textoViejo && textoViejo.trim()) {
        const gMigrado: Guion = {
          id: 'migrado-' + Date.now(),
          titulo: t('guionImportado'),
          // El guion migrado de la version web vieja queda en espanol: esa version solo
          // existio en espanol. El titulo si va en el idioma de la app, que es quien lo pone.
          idioma: 'es',
          creado: Date.now(),
          modificado: Date.now(),
          archivado: false,
          bloques: [
            {
              id: 'b-migrado',
              nombre: '',
              texto: textoViejo
            }
          ]
        }

        try {
          await repoRef.current.guardar(gMigrado)
          try {
            localStorage.removeItem('teleprompter_script')
          } catch (e) {}
        } catch (e) {
          console.warn('[App] Error al migrar guion desde localStorage:', e)
          setErrorRepositorio('Falló la migración del guion desde localStorage.')
        }
      }

      // GUION DE BIENVENIDA: Se crea una sola vez la primera vez que se abre la aplicacion.
      // Se omite si repoOverride fue provisto (evita romper pruebas con RepositorioMemoria).
      if (!repoOverride) {
        let yaPuesta = false
        try {
          yaPuesta = localStorage.getItem('teleprompter_bienvenida_puesta') === 'true'
        } catch (e) {}

        if (!yaPuesta) {
          try {
            localStorage.setItem('teleprompter_bienvenida_puesta', 'true')
          } catch (e) {}

          const guionBienvenida: Guion = {
            id: 'bienvenida-' + Date.now(),
            // "Hola" y no "Bienvenida": Javier, el 15 de septiembre de 2026, "me parece
            // muy formal". Y hace eco con la primera linea del propio guion.
            // La marca de localStorage sigue llamandose teleprompter_bienvenida_puesta a
            // proposito: si se le cambia el nombre, a quien ya lo tenia le aparece un
            // segundo guion.
            // Desde la tarea 75 en el idioma de la app: "Hola" o "Hi", con su texto.
            titulo: tituloDeBienvenida(idiomaApp()),
            idioma: idiomaApp(),
            creado: Date.now(),
            modificado: Date.now(),
            archivado: false,
            // UN SOLO BLOQUE, NO SEIS.
            //
            // El encargo de la tarea 46 decia "cada parrafo es un bloque" y fue un error
            // mio: el editor dibuja cada bloque con su encabezado numerado y sus botones
            // de mover y borrar, asi que lo PRIMERO que veia alguien al instalar eran
            // seis "Bloque #N" -justamente la funcion que Javier dejo congelada hasta
            // definir para que sirve-.
            //
            // No hace falta: la pantalla de lectura respeta los saltos de linea del
            // autor, asi que un bloque con los parrafos separados por una linea en blanco
            // se lee exactamente igual y el editor queda limpio.
            //
            // MAS LARGO Y MOSTRANDO LO QUE SE PUEDE HACER -24-09-2026-. Javier: "ese texto
            // deberia ser mas largo, en el mismo tono, pero aprovechando mas de explicar mejor
            // las funcionalidades de la app, por ejemplo los colores", y "debe ser un texto
            // amable". Explica leyendo: la negrita, los tres colores y el destacado van puestos
            // sobre las mismas palabras que los nombran, y la nota entre corchetes es una nota
            // de verdad -el seguidor se la salta-. Lo que dice es lo que hace la aplicacion hoy.
            bloques: [bloqueDeBienvenida(idiomaApp())]
          }

          try {
            await repoRef.current.guardar(guionBienvenida)
          } catch (e) {
            console.warn('[App] Error al crear guion de bienvenida:', e)
          }
        }
      }

      await cargarBiblioteca()
      if (!montadoRef.current) return
      // -apertura, 22-12-2026, encargo de la apertura, punto 2- SIGO ESTÁ LISTA APENAS ESTÁN LOS GUIONES Y LA LISTA
      // GUARDADA DE TOMAS. Hasta hoy setCargado(true) esperaba también a recuperarTomasPendientes y a
      // quitarTomasSinVideo: mientras más videos, más tardaba en abrir. La revisión sigue después, en
      // revisarTomasAlAbrir, sin tocar ninguna toma de esta sesión. Antes, desde aquí hasta el final de inicializar:
      // try {
      //   const idsAntes = new Set((await repoGrabacionesRef.current.listar()).map((g) => g.id))
      //   const recuperadas = await recuperarTomasPendientes(repoGrabacionesRef.current)
      //   const conVideo = await quitarTomasSinVideo(repoGrabacionesRef.current)
      //   if (!montadoRef.current) return
      //   setGrabaciones(conVideo)
      //   const nuevas = recuperadas.filter((g) => !idsAntes.has(g.id))
      //   if (nuevas.length > 0) {
      //     const masReciente = [...nuevas].sort((a, b) => b.creado - a.creado)[0]
      //     const una = nuevas.length === 1
      //     mostrarAviso(
      //       una
      //         ? t('avisoTomaRecuperada')
      //         : t('avisoTomasRecuperadas', { n: nuevas.length }),
      //       {
      //         accionTexto: t('verla'),
      //         alEjecutarAccion: () => setGrabacionAbierta(masReciente),
      //         duracionMs: 5000
      //       }
      //     )
      //   }
      // } catch (e) {
      //   console.warn('[App] no se pudieron recuperar grabaciones:', e)
      //   try {
      //     const todas = await repoGrabacionesRef.current.listar()
      //     if (!montadoRef.current) return
      //     setGrabaciones(todas)
      //   } catch {}
      // }
      // if (!montadoRef.current) return
      // setCargado(true)
      setGuionesSabidos(true)
      try {
        const guardadas = await repoGrabacionesRef.current.listar()
        if (!montadoRef.current) return
        setGrabaciones(guardadas)
      } catch (e) {
        console.warn('[App] no se pudo leer la lista de tomas al abrir; queda vacía hasta la revisión:', e)
      }
      if (!montadoRef.current) return
      setTomasSabidas(true)
      setCargado(true)
      void enFilaDeRevision('al abrir', revisarTomasAlAbrir)
    }

    // -apertura, 22-12-2026- Si algo de la carga revienta, Sigo abre igual: la portada no puede quedar esperando, y
    // el aviso de «lista» -que sale cuando cargado pasa a true- tampoco. Antes: inicializar()
    inicializar().catch((e) => {
      console.warn('[App] la carga inicial falló; Sigo abre igual con lo que haya:', e)
      if (!montadoRef.current) return
      setGuionesSabidos(true)
      setTomasSabidas(true)
      setCargado(true)
    })
  }, [cargarBiblioteca, repoOverride])

  // -apertura, 22-12-2026- LA REVISIÓN DE TOMAS, DESPUÉS DE ABRIR. Lo mismo que antes hacía inicializar antes de dar
  // la portada por cargada, con cuatro cuidados: no toca ninguna toma de esta sesión -tomaDeEstaSesion-, ningún
  // video nacido desde que partió la app es candidato -PARTIDA_APP_MS-, con una toma andando espera a que termine, y
  // una toma que la persona borró -o que espera el «Deshacer»- no vuelve a la lista. Va en la misma fila que la
  // revisión de volver al frente: nunca dos a la vez.
  const tomaVisibleEnLista = (id: string) => !pendientesTomasRef.current.has(id)
  const opcionesRevision = {
    esDeEstaSesion: tomaDeEstaSesion,
    videosDesdeMs: PARTIDA_APP_MS,
    esperarSinToma: esperarSinTomaAndando,
    sigueEnLaLista: tomaVisibleEnLista
  }
  const listaParaMostrar = async () =>
    (await repoGrabacionesRef.current.listar()).filter((g) => tomaVisibleEnLista(g.id))

  async function revisarTomasAlAbrir(): Promise<void> {
    try {
      const idsAntes = new Set((await repoGrabacionesRef.current.listar()).map((g) => g.id))
      await esperarSinTomaAndando()
      const recuperadas = await recuperarTomasPendientes(repoGrabacionesRef.current, opcionesRevision)
      await esperarSinTomaAndando()
      await quitarTomasSinVideo(repoGrabacionesRef.current, opcionesRevision)
      if (!montadoRef.current) return
      // La lista se vuelve a leer al final: lo que se guardó mientras tanto -una toma recién parada- también está.
      const quedan = await listaParaMostrar()
      if (!montadoRef.current) return
      setGrabaciones(quedan)
      setGrabacionAbierta((abierta) => (abierta && !quedan.some((g) => g.id === abierta.id) && !tomaDeEstaSesion(abierta.id) ? null : abierta))
      const nuevas = recuperadas.filter((g) => !idsAntes.has(g.id) && quedan.some((q) => q.id === g.id))
      if (nuevas.length > 0) {
        const masReciente = [...nuevas].sort((a, b) => b.creado - a.creado)[0]
        // El aviso es el de siempre; si la persona está leyendo o grabando, espera a que vuelva a la portada.
        setAvisoRecuperadas({ n: nuevas.length, masReciente })
      }
    } catch (e) {
      console.warn('[App] no se pudieron recuperar grabaciones:', e)
      try {
        const todas = await listaParaMostrar()
        if (!montadoRef.current) return
        setGrabaciones(todas)
      } catch {}
    }
  }

  // -apertura, 22-12-2026- El aviso «toma recuperada» es el de siempre -mismo texto, «Verla», 5 s-. Como la
  // revisión ahora termina con Sigo abierta, puede llegar con la persona leyendo o grabando: espera a la portada.
  useEffect(() => {
    if (!avisoRecuperadas || vista !== 'biblioteca') return
    const { n, masReciente } = avisoRecuperadas
    setAvisoRecuperadas(null)
    mostrarAviso(
      n === 1
        ? t('avisoTomaRecuperada')
        : t('avisoTomasRecuperadas', { n }),
      {
        accionTexto: t('verla'),
        alEjecutarAccion: () => setGrabacionAbierta(masReciente),
        duracionMs: 5000
      }
    )
  }, [avisoRecuperadas, vista, mostrarAviso])

  const disparoEntradaRef = useRef<boolean>(false)
  const vistaRef = useRef<Vista>(vista)
  vistaRef.current = vista
  const ajustesAbiertosRef = useRef<boolean>(ajustesAbiertos)
  ajustesAbiertosRef.current = ajustesAbiertos

  // Si la persona sale de la portada, la entrada se cancela para esta apertura.
  // Antes:
  //   if (vista !== 'biblioteca' || ajustesAbiertos) {
  //     disparoEntradaRef.current = true
  //   }
  useEffect(() => {
    if (vista !== 'biblioteca' || ajustesAbiertos) {
      disparoEntradaRef.current = true
      setMostrarEntrada(false)
    }
  }, [vista, ajustesAbiertos])

  // Relevo del splash nativo al espejo SIGO en la web.
  // En el teléfono la capa ya está montada y quieta; este efecto solo suelta
  // la animación de salida cuando llega el aviso, y solo si sigue en la portada.
  // Antes (las líneas que cambiaron):
  //       disparoEntradaRef.current = true
  //       setMostrarEntrada(true)
  // (las tres veces, sin mirar si la vista seguía siendo la portada)
  // -apertura, 22-12-2026- EL AVISO DE «LISTA» SALE SIEMPRE, UNA SOLA VEZ. Comprobado en el emulador -Android 16,
  // 2 de 2-: con las animaciones del teléfono apagadas la web nunca mandaba Arranque.listo() y el logo nativo se
  // quedaba hasta el tope de 2.500 ms. La causa eran los dos return de abajo, que salían ANTES de llamar a listo():
  // el del movimiento apagado y el de disparoEntradaRef -la persona salió de la portada antes de cargar-. El aviso
  // dice que Sigo ya está dibujada, no que haya viaje: va aparte, cuando cargado pasa a true y tras dos cuadros, con
  // movimiento o sin él, en cualquier pantalla y también si falló la carga de guiones. Lo que hace la web cuando
  // vuelve la promesa lo decide soltarEntradaRef: con movimiento reducido no hay viaje -del logo quieto a la
  // portada, como hoy- y fuera de la portada la entrada ya se canceló.
  const listoMandadoRef = useRef<boolean>(false)
  // -apertura, 22-12-2026- Cuándo se montó App: el tope de la entrada se cuenta una sola vez desde aquí.
  const montadaEnMsRef = useRef<number>(Date.now())
  const soltarEntradaRef = useRef<() => void>(() => {})
  useEffect(() => {
    if (!cargado || listoMandadoRef.current) return
    if (!Capacitor.isNativePlatform()) return
    listoMandadoRef.current = true
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const alVolver = () => soltarEntradaRef.current()
        let promesa: Promise<unknown>
        try {
          promesa = Promise.resolve(registerPlugin<any>('Arranque').listo())
        } catch (e) {
          promesa = Promise.reject(e)
        }
        promesa.then(alVolver, (e) => {
          console.warn('[App] Arranque.listo() falló; la entrada sigue igual:', e)
          alVolver()
        })
      })
    })
  }, [cargado])

  useEffect(() => {
    if (movimientoApagado()) {
      setMostrarEntrada(false)
      return
    }
    // Antes:
    // if (disparoEntradaRef.current) {
    //   setMostrarEntrada(false)
    //   return
    // }
    // Re-correr el efecto (cargado pasa a true) no cancela lo ya mostrado.
    // Solo se cancela si la persona salió de la portada.
    if (disparoEntradaRef.current) {
      return
    }

    const esPortada = () => vistaRef.current === 'biblioteca' && !ajustesAbiertosRef.current

    if (!Capacitor.isNativePlatform()) {
      disparoEntradaRef.current = true
      if (esPortada()) {
        setMostrarEntrada(true)
        setEntradaPuedeAnimar(true)
      }
      return
    }

    let cancelado = false
    const soltar = () => {
      if (cancelado || disparoEntradaRef.current) return
      disparoEntradaRef.current = true
      if (esPortada()) {
        setEntradaPuedeAnimar(true)
      } else {
        setMostrarEntrada(false)
      }
    }

    // -apertura, 22-12-2026- EL TOPE SUBE DE 3.000 A 9.000 MS Y SE CUENTA UNA SOLA VEZ, DESDE QUE SE MONTA App. Hoy
    // se reiniciaba cada vez que el efecto volvía a correr -cuando cambia cargado-. El tope de la capa nativa subió
    // de 2.500 a 8.000 -ReglaDeArranque.MS_TOPE-: con la marca formada esperando quieta a una Sigo lenta, este va un
    // segundo detrás, para no soltar la entrada mientras la capa nativa todavía la tapa. Antes:
    // const timerTope = setTimeout(soltar, 3000)
    const timerTope = setTimeout(soltar, Math.max(0, MS_TOPE_RELEVO - (Date.now() - montadaEnMsRef.current)))

    // -apertura, 22-12-2026- La llamada a listo() se fue al efecto de arriba: sale siempre. Aquí queda lo que
    // pasa cuando vuelve. Antes:
    // if (cargado) {
    //   requestAnimationFrame(() => {
    //     requestAnimationFrame(() => {
    //       registerPlugin<any>('Arranque')
    //         .listo()
    //         .then(soltar)
    //         .catch(soltar)
    //         .finally(() => {
    //           clearTimeout(timerTope)
    //         })
    //     })
    //   })
    // }
    soltarEntradaRef.current = () => {
      clearTimeout(timerTope)
      soltar()
    }

    return () => {
      cancelado = true
      clearTimeout(timerTope)
      soltarEntradaRef.current = () => {}
    }
  }, [cargado])

  // -pulido-1- Si ya se avisó un guardado fallido y no ha salido bien ninguno desde entonces.
  const rachaGuardadoAvisadaRef = useRef(false)
  // Auto-guardado debounced (500ms) al modificar guionActual
  useEffect(() => {
    if (!cargado || !guionActual) return
    const timer = setTimeout(async () => {
      try {
        await repoRef.current.guardar(guionActual)
        // -pulido-1- Salió bien: se cierra la racha de fallos.
        rachaGuardadoAvisadaRef.current = pasoRachaGuardado(rachaGuardadoAvisadaRef.current, true).avisado
        await cargarBiblioteca()
      } catch (e) {
        console.warn('[App] Error al guardar guion en repositorio:', e)
        setErrorRepositorio('Error al guardar cambios en el repositorio.')
        // -pulido-1- Además se avisa, una sola vez por racha de fallos.
        const paso = pasoRachaGuardado(rachaGuardadoAvisadaRef.current, false)
        rachaGuardadoAvisadaRef.current = paso.avisado
        if (paso.avisar) mostrarAviso(t('avisoGuardadoFallo'))
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [guionActual, cargado, cargarBiblioteca])

  async function handleAbrirGuion(id: string) {
    try {
      const g = await repoRef.current.abrir(id)
      if (g) {
        setGuionActual(g)
        setVista('editor')
      } else {
        await cargarBiblioteca()
      }
    } catch (e) {
      console.warn('[App] Error al abrir guion:', e)
    }
  }

  // Un guion nuevo nace en el idioma de la app -D2-. Al escribir o pegar, el editor lo
  // corrige si el texto es de otro idioma -EditorView, detectarIdioma-.
  // Antes: async function handleCrearNuevoGuion() {
  // DOS TOQUES EN "+" DEJAN UN SOLO GUION -01-12-2026-.
  // handleCrearNuevoGuion espera cargarBiblioteca() antes de setVista('editor'). Si se
  // aprieta "+" dos veces mientras esa lista todavía no volvió, el llamado corría dos
  // veces: se guardaban dos guiones y al volver solo se borraba el último. Se midió con
  // la lista demorada 30 ms: quedaba uno vacío.
  // Mientras está en curso, un segundo llamado se ignora y devuelve null. Un ref, no un
  // estado: dos toques dentro del mismo render ven el mismo estado. Se libera siempre al
  // terminar, también si falla.
  // Antes:
  // async function handleCrearNuevoGuion(): Promise<Guion | null> {
  //   const nuevo = guionNuevo(idiomaApp())
  //   try {
  //     await repoRef.current.guardar(nuevo)
  //     setGuionActual(nuevo)
  //     guionActualRef.current = nuevo
  //     await cargarBiblioteca()
  //     setVista('editor')
  //     return nuevo
  //   } catch (e) {
  //     console.warn('[App] Error al crear nuevo guion:', e)
  //     return null
  //   }
  // }
  const creandoGuionRef = useRef<boolean>(false)
  async function handleCrearNuevoGuion(): Promise<Guion | null> {
    // Antes: no había guarda; el llamado corría siempre hasta el final.
    if (creandoGuionRef.current) return null
    creandoGuionRef.current = true
    const nuevo = guionNuevo(idiomaApp())
    try {
      await repoRef.current.guardar(nuevo)
      setGuionActual(nuevo)
      guionActualRef.current = nuevo
      await cargarBiblioteca()
      setVista('editor')
      return nuevo
    } catch (e) {
      console.warn('[App] Error al crear nuevo guion:', e)
      return null
    } finally {
      // Antes: el catch devolvía null y no había finally.
      creandoGuionRef.current = false
    }
  }

  // UN GUION QUE NO SE ESCRIBIO NO SE GUARDA.
  //
  // handleCrearNuevoGuion lo guarda en el repositorio ANTES de abrir el editor, para
  // que el guardado automatico tenga contra que guardar desde la primera tecla. El
  // efecto de eso es que apretar "+" y volver atras sin escribir nada deja un guion
  // fantasma. Javier abrio la biblioteca el 16 de septiembre de 2026 y tenia cuatro
  // "Sin titulo" seguidos, todos de haber entrado y salido.
  //
  // No se arregla al entrar -guardar mas tarde obliga a inventar un estado a medias
  // entre "no existe" y "existe"-. Se arregla al salir: si no hay titulo y no hay
  // texto, no hay nada que conservar.
  //
  // OJO: guionNuevo NO deja el titulo vacio, lo deja en 'Sin título' -TITULO_SIN_NOMBRE, que
  // se guarda asi en los dos idiomas-. Comparar contra la cadena vacia no alcanza.
  function guionSinEscribir(g: Guion | null): boolean {
    if (!g) return false
    const titulo = (g.titulo || '').trim()
    if (titulo !== '' && titulo !== TITULO_SIN_NOMBRE) return false
    return (g.bloques || []).every((b) => !b.texto || b.texto.trim() === '')
  }

  // Los dos caminos de vuelta -el boton y el gesto de atras de Android- pasan por
  // aca. Arreglar uno solo deja el fantasma entrando por el otro.
  async function salirDelEditor() {
    setSeleccionEditorAbierta(false)
    const g = guionActual
    if (guionSinEscribir(g)) {
      guionModificadoRef.current = false
      setGuionActual(null)
      try {
        await repoRef.current.borrar(g!.id)
        await cargarBiblioteca()
      } catch (e) {
        console.warn('[App] Error al descartar un guion sin escribir:', e)
      }
      setVista('biblioteca')
      return
    }
    if (guionModificadoRef.current) {
      mostrarAviso(t('guardado'))
      guionModificadoRef.current = false
    }
    setVista('biblioteca')
  }

  // handleImportarArchivo vivia aca: importaba un archivo desde el menu de la
  // portada y creaba un guion nuevo con su titulo. Se fue el 24-09-2026 junto
  // con esa entrada del menu: el editor vacio ofrece "Abrir archivo" y hace lo
  // mismo -EditorView.tsx, handleSeleccionarArchivo-.

  // handleRenombrarGuion vivia aca, para renombrar desde la lista. La lista no lo
  // llamaba -el titulo se cambia en el editor-; se fue el 24-09-2026 con la limpieza.

  const [idsPendientesBorrado, setIdsPendientesBorrado] = useState<string[]>([])
  const timerBorradoRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

  const handleBorrarGuion = useCallback((id: string) => {
    setIdsPendientesBorrado((prev) => [...prev, id])

    if (timerBorradoRef.current[id]) {
      clearTimeout(timerBorradoRef.current[id])
    }

    timerBorradoRef.current[id] = setTimeout(async () => {
      delete timerBorradoRef.current[id]
      try {
        await repoRef.current.borrar(id)
        if (guionActual && guionActual.id === id) {
          setGuionActual(null)
          setVista('biblioteca')
        }
        await cargarBiblioteca()
      } catch (e) {
        console.warn('[App] Error al borrar guion:', e)
      } finally {
        setIdsPendientesBorrado((prev) => prev.filter((i) => i !== id))
      }
      // -mejoras-claridad, 21-10-2026- 6 s y no 5, igual que el aviso: el guion se borra recién cuando el
      // aviso con Deshacer se va. Antes: }, 5000)
    }, MS_DESHACER_GUION)

    mostrarAviso(t('guionBorrado'), {
      accionTexto: t('deshacer'),
      // -mejoras-claridad, 21-10-2026- Antes: duracionMs: 5000,
      duracionMs: MS_DESHACER_GUION,
      alEjecutarAccion: () => {
        if (timerBorradoRef.current[id]) {
          clearTimeout(timerBorradoRef.current[id])
          delete timerBorradoRef.current[id]
        }
        setIdsPendientesBorrado((prev) => prev.filter((i) => i !== id))
      }
    })
  }, [guionActual, cargarBiblioteca, mostrarAviso])

  // -tarea 94- Borrar tomas marcadas. Salen de la lista al tiro. Los archivos
  // esperan a que se vaya el aviso. Si llega otra tanda, la anterior se confirma
  // porque el aviso nuevo reemplaza al anterior. A segundo plano, al tiro.
  const pendientesTomasRef = useRef<Map<string, ResumenGrabacion>>(new Map())
  const loteTomasRef = useRef<ReturnType<typeof loteNuevo> | null>(null)
  const timerTomasRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const confirmarTomasPendientes = useCallback(async () => {
    const ids = [...pendientesTomasRef.current.keys()]
    loteTomasRef.current = null
    if (timerTomasRef.current) {
      clearTimeout(timerTomasRef.current)
      timerTomasRef.current = null
    }
    for (const id of ids) {
      const g = pendientesTomasRef.current.get(id)
      pendientesTomasRef.current.delete(id)
      if (!g) continue
      try {
        await borrarGrabacionEnDisco(g)
        await repoGrabacionesRef.current.borrar(id)
      } catch (e) {
        console.warn('[App] no se pudo borrar la toma:', e)
      }
    }
    if (ids.length) setGrabaciones(await repoGrabacionesRef.current.listar())
  }, [])

  const handleBorrarTomas = useCallback((ids: string[]) => {
    if (pendientesTomasRef.current.size) {
      void confirmarTomasPendientes()
    }
    const elegidas = grabaciones.filter((g) => ids.includes(g.id))
    for (const g of elegidas) pendientesTomasRef.current.set(g.id, g)
    setGrabaciones((prev) => prev.filter((g) => !ids.includes(g.id)))
    const lote = loteNuevo(ids, Date.now())
    loteTomasRef.current = lote
    timerTomasRef.current = setTimeout(() => {
      if (loteTomasRef.current && debeBorrarArchivos(loteTomasRef.current, Date.now(), false)) {
        void confirmarTomasPendientes()
      }
    }, MS_DESHACER_TOMA)
    // -ajustes-accesible, 25-10-2026, decisión de Javier- El mismo aviso del guion borrado: mostrarAviso con
    // «Deshacer» -AvisoBreve lo dibuja «destacado» en la portada- y 6 s -MS_DESHACER_TOMA, igual que
    // MS_DESHACER_GUION-. El código no cambia aquí: cambió el plazo en lib/seleccionTomas.ts.
    mostrarAviso(t('tomasBorradas', { n: ids.length }), {
      accionTexto: t('deshacer'),
      duracionMs: MS_DESHACER_TOMA,
      alEjecutarAccion: () => {
        if (timerTomasRef.current) {
          clearTimeout(timerTomasRef.current)
          timerTomasRef.current = null
        }
        loteTomasRef.current = null
        const devueltas = ids.map((id) => pendientesTomasRef.current.get(id)).filter(Boolean) as ResumenGrabacion[]
        ids.forEach((id) => pendientesTomasRef.current.delete(id))
        setGrabaciones((prev) => [...devueltas, ...prev.filter((g) => !devueltas.some((d) => d.id === g.id))])
      }
    })
  }, [grabaciones, confirmarTomasPendientes, mostrarAviso])

  useEffect(() => {
    const sub: any = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive && loteTomasRef.current && debeBorrarArchivos(loteTomasRef.current, Date.now(), true)) {
        void confirmarTomasPendientes()
      }
    })
    return () => {
      try {
        if (sub && typeof sub.then === 'function') sub.then((h: any) => h && h.remove && h.remove()).catch(() => {})
        else if (sub && typeof sub.remove === 'function') sub.remove()
      } catch (e) {}
    }
  }, [confirmarTomasPendientes])

  async function handleArchivarGuion(id: string, archivado: boolean) {
    try {
      const g = await repoRef.current.abrir(id)
      if (g) {
        const antes = g.archivado
        g.archivado = archivado
        await repoRef.current.guardar(g)
        if (guionActual && guionActual.id === id) {
          setGuionActual({ ...g })
        }
        await cargarBiblioteca()
        // -guia-sigo- Aviso al archivar, como el borrado -lib/portada.ts, avisoAlArchivar-. Antes no avisaba.
        const aviso = avisoAlArchivar(antes, archivado, () => { void handleArchivarGuion(id, false) })
        if (aviso) {
          mostrarAviso(t(aviso.texto), {
            accionTexto: t(aviso.accionTexto),
            duracionMs: aviso.duracionMs,
            alEjecutarAccion: aviso.alEjecutarAccion
          })
        }
      }
    } catch (e) {
      console.warn('[App] Error al archivar/desarchivar guion:', e)
    }
  }

  // ACCESOS DIRECTOS DEL ÍCONO -accesos-directos, 11-10-2026-.
  // Mantiene actualizado el acceso dinámico ("Grabar «título»") con el guion de la tarjeta
  // de la portada y procesa las acciones que llegan al tocar los accesos.
  // -guia-sigo- La tarjeta y el acceso «Grabar «título»» saltan los archivados.
  // Antes: filter solo de idsPendientesBorrado.
  // -guia-sigo, corrección- Con la misma función de la tarjeta -lib/portada.ts-. Antes, en el PR 135:
  // const guionesActivosAcceso = guionesResumen.filter((g) => !idsPendientesBorrado.includes(g.id) && !g.archivado)
  // const guionPortadaAcceso = guionesActivosAcceso.length > 0 ? guionesActivosAcceso[0] : null
  const guionesActivosAcceso = guionesResumen.filter((g) => !idsPendientesBorrado.includes(g.id))
  const guionPortadaAcceso = guionDeLaTarjeta(guionesActivosAcceso) ?? null

  useEffect(() => {
    if (!cargado) return
    void actualizarAccesoGrabar(guionPortadaAcceso)
  }, [cargado, guionPortadaAcceso?.id, guionPortadaAcceso?.titulo, guionesActivosAcceso.length])

  const guionesResumenRef = useRef(guionesResumen)
  guionesResumenRef.current = guionesResumen
  const idsPendientesBorradoRef = useRef(idsPendientesBorrado)
  idsPendientesBorradoRef.current = idsPendientesBorrado
  const guionActualRef = useRef(guionActual)
  guionActualRef.current = guionActual

  const [accionPendienteShortcut, setAccionPendienteShortcut] = useState<string | null>(null)
  const procesandoShortcutRef = useRef<boolean>(false)
  const ultimaAccionRef = useRef<{ accion: string; ts: number }>({ accion: '', ts: 0 })

  const programarAccionShortcut = useCallback((accion: string) => {
    if (!accion) return
    const ahora = Date.now()
    if (
      procesandoShortcutRef.current ||
      (ultimaAccionRef.current.accion === accion && ahora - ultimaAccionRef.current.ts < 2000)
    ) {
      return
    }
    ultimaAccionRef.current = { accion, ts: ahora }
    setAccionPendienteShortcut(accion)
  }, [])

  useEffect(() => {
    let sub: { remove: () => void } | null = null
    void escucharAccionShortcut((accion) => {
      programarAccionShortcut(accion)
    }).then((s) => { sub = s })

    return () => {
      if (sub) sub.remove()
    }
  }, [programarAccionShortcut])

  useEffect(() => {
    if (!cargado || mostrarEntrada) return
    void tomarAccionPendiente().then((accion) => {
      if (accion) programarAccionShortcut(accion)
    })
  }, [cargado, mostrarEntrada, programarAccionShortcut])

  const [controlesVisibles, setControlesVisibles] = useState<boolean>(false)
  const timerControlesRef = useRef<number | null>(null)

  // -G6- 'correa', 'fin-de-linea' y 'fin-de-bloque' eran frenos del motor viejo; el estado y el freno salen
  // ahora del modelo -motorModelo.ts-. Antes:
  // useState<'silencio' | 'sin-calce' | 'correa' | 'fin-de-linea' | 'fin-de-bloque' | null>(null)
  const [motivoFreno, setMotivoFreno] = useState<'silencio' | 'sin-calce' | null>(null)
  const [avanzando, setAvanzando] = useState<boolean>(false)
  const [estadoModo, setEstadoModo] = useState<'SIGUIENDO' | 'BUSCANDO' | 'DETENIDO'>('SIGUIENDO')
  const [tInicioLecturaMs, setTInicioLecturaMs] = useState<number | null>(null)
  const [cuentaRegresiva, setCuentaRegresiva] = useState<number | null>(null)
  // -orden 2, puntos 3 y 4- Sin Sigo+: pastilla y avisos de límite de lectura.
  // Antes: también lecturaForzadaAFija / Ref — al límite pasaba a velocidad fija. 27-10-2026: se pausa.
  const [faseLimiteVoz, setFaseLimiteVoz] = useState<'aviso' | 'queda' | null>(null)
  // Antes: useState<'aviso' | 'queda' | 'fija' | null> — fase 'fija' de la forzada a fija.
  const avisoLimiteVozRef = useRef(false)
  const avisoLimiteGrabRef = useRef(false)
  const limiteAplicadoRef = useRef(false)
  // Hubo una lectura o toma esta sesión: los avisos de portada -punto 8- solo después de eso.
  const huboTomaRef = useRef(false)
  // -analytics-embudo, 30-11-2026- La toma de verdad partió: pasada la cuenta regresiva del comienzo. Se pone
  // al terminar la cuenta -handleStart- y handleStopUnaVez la lee y la baja: toma_terminada solo cuenta las
  // tomas que partieron -lib/analitica.ts, decidirTomaTerminada-. La cuenta de la pausa no la toca.
  const tomaPartioRef = useRef(false)
  // -estilos y filtros, 24-12-2026, parte 3- LA GRABACIÓN SE PIDE EN EL «1». La cámara tarda en partir -en tres tomas
  // del moto g86, de 0,57 a 0,75 s- y la primera palabra dicha apenas terminaba la cuenta se perdía. Se pide un
  // segundo antes; todo lo demás -grabando en pantalla, límites, tInicioLecturaMs, tomaPartioRef, Velocidad fija- sigue
  // partiendo al terminar la cuenta. Si la cuenta se cancela antes, la toma no existe: se espera a que parta, se corta y
  // se borra -descartarTomaAdelantada-. La hora de los subtítulos ya la corrige el desfase de la cámara -desfaseCamara.ts-:
  // el cero del registro es el pedido, y el desfase es la distancia de ese pedido al primer cuadro.
  const tomaAdelantadaRef = useRef<{ id: string; pedido: Promise<boolean>; cancelada: boolean } | null>(null)
  // El descarte que va a medias: la toma siguiente lo espera antes de pedir la suya.
  const descarteAdelantadoRef = useRef<Promise<void> | null>(null)
  // Las tomas que se están descartando: ningún otro corte las guarda.
  const idsDescartandoRef = useRef(new Set<string>())
  const pendienteAvisosPortadaRef = useRef(false)
  // -tarea 88, 04-10-2026- LA PAUSA ES UNA MÁQUINA -lib/pausaToma.ts-: el botón, el tacho y los gestos
  // entran por despachar() -más abajo- y App ejecuta lo que devuelve. enPausa y confirmandoDescarte se
  // derivan del único estado, con los mismos nombres de antes: los botones y sus testid no cambian.
  // Antes: const [enPausa, setEnPausa] = useState<boolean>(false)
  //        const [confirmandoDescarte, setConfirmandoDescarte] = useState<boolean>(false)
  const [estadoPausa, setEstadoPausa] = useState<EstadoPausa>({ tipo: 'grabando' })
  const estadoPausaRef = useRef<EstadoPausa>({ tipo: 'grabando' })
  const ponerEstadoPausa = (e: EstadoPausa) => {
    estadoPausaRef.current = e
    setEstadoPausa(e)
  }
  const enPausa = estadoPausa.tipo !== 'grabando'
  const confirmandoDescarte = estadoPausa.tipo === 'confirmando'
  // Lo pausado de la toma en curso, en ms de Date.now(): el aviso de fin dice la duración FINAL.
  const msPausadoRef = useRef(0)
  const pausaAbiertaDesdeRef = useRef<number | null>(null)
  // El símbolo grande de pausa -solo cuando pausa un gesto-: a la vista, saliendo o nada.
  const [simboloPausa, setSimboloPausa] = useState<'visible' | 'saliendo' | null>(null)
  // -controles-que-se-desvanecen- Los controles de la toma entran en MS_CHICO y se van en MS_PANTALLA:
  // siguen montados mientras salen -useAparecer-.
  const faseControles = useAparecer(estadoToma === 'leyendo' && controlesVisibles, MS_PANTALLA)
  const timerSimboloRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Referencia para la función que cierra el modal abierto si existe
  const cerrarModalRef = useRef<(() => boolean) | null>(null)
  // -atrás predictivo, 11-10-2026- Si la biblioteca tiene abierto un menú, el modo selección o su panel
  // del corpus: lo que su cerrarModalRef cerraría. Llega por el mismo registro -onRegistrarCerrarModal- y
  // decide si hay adónde volver: en la biblioteca, con algo de eso abierto, el atrás lo cierra.
  const [menuBibliotecaAbierto, setMenuBibliotecaAbierto] = useState<boolean>(false)
  const [seleccionEditorAbierta, setSeleccionEditorAbierta] = useState<boolean>(false)
  // Tarea 102 PASO 2: menus / Acerca / Licencias dentro de Ajustes consumen atras primero.
  const cerrarDentroAjustesRef = useRef<(() => boolean) | null>(null)

  const timerCuentaRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const prompterContainerRef = useRef<HTMLDivElement | null>(null)

  // -cuenta-321, 22-12-2026- EL CÍRCULO DE LA CUENTA. El botón Empezar se mide al tocarlo: el círculo nace de él.
  // Al volver de la pausa no hay botón -null-. salidaCuenta dura los 200 ms del final: 'apagar' se achica y se
  // apaga, una caja es la pastilla del tiempo en la que se convierte. Cancelar la quita al instante.
  const botonEmpezarRef = useRef<Caja | null>(null)
  const [salidaCuenta, setSalidaCuenta] = useState<null | 'apagar' | Caja>(null)
  const timerSalidaCuentaRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [lugarDeCuenta, setLugarDeCuenta] = useState<LugarCuenta | null>(null)
  const [mascaraDeCuenta, setMascaraDeCuenta] = useState<{ transparenteHasta: number; completoDesde: number } | null>(null)
  const quitarSalidaCuenta = () => {
    if (timerSalidaCuentaRef.current !== null) {
      clearTimeout(timerSalidaCuentaRef.current)
      timerSalidaCuentaRef.current = null
    }
    setSalidaCuenta(null)
  }
  // Al llegar a cero, por el camino de siempre -handleStart y empezarCuentaDePausa-. Con movimiento reducido no hay
  // salida: el círculo se va con la cuenta.
  // -revisión del PR 207, 22-12-2026- Aquí la pastilla solo se encuentra si ya estaba montada -con los controles a la
  // vista-: casi siempre se monta en el mismo cambio que deja la cuenta en null, así que esta búsqueda la perdía y el
  // círculo se achicaba siempre. La que vale es la del efecto de diseño de más abajo, con la pastilla ya montada.
  const empezarSalidaCuenta = () => {
    quitarSalidaCuenta()
    if (movimientoApagado()) return
    const pastilla = document.querySelector('.pastilla-tiempo') as HTMLElement | null
    const r = pastilla ? pastilla.getBoundingClientRect() : null
    setSalidaCuenta(r && r.width > 0 ? { left: r.left, top: r.top, width: r.width, height: r.height } : 'apagar')
    timerSalidaCuentaRef.current = setTimeout(() => {
      timerSalidaCuentaRef.current = null
      setSalidaCuenta(null)
    }, 200)
  }

  // -estilos y filtros, parte 3- La toma pedida en el «1» y no confirmada se descarta: se espera a que la cámara parta
  // -o falle-, se corta y se borra todo lo suyo. No va al índice, no abre la revisión ni cuenta como toma.
  const descartarTomaAdelantada = useCallback((motivo: string) => {
    const a = tomaAdelantadaRef.current
    if (!a) return
    tomaAdelantadaRef.current = null
    a.cancelada = true
    idsDescartandoRef.current.add(a.id)
    console.info('[toma]', `la cuenta se canceló con la grabación pedida -${motivo}-: se descarta ${a.id}`)
    const anterior = descarteAdelantadoRef.current || Promise.resolve()
    const descarte: Promise<void> = anterior
      .then(() => a.pedido)
      .then(() => descartarTomaVideo(a.id))
      .catch((e) => console.warn('[toma] no se pudo descartar la toma pedida en el «1»:', e))
      .finally(() => {
        idsDescartandoRef.current.delete(a.id)
        if (descarteAdelantadoRef.current === descarte) descarteAdelantadoRef.current = null
      })
    descarteAdelantadoRef.current = descarte
  }, [])

  const cancelarCuentaRegresiva = useCallback(() => {
    if (timerCuentaRef.current !== null) {
      clearInterval(timerCuentaRef.current)
      timerCuentaRef.current = null
    }
    setCuentaRegresiva(null)
    // -estilos y filtros, parte 3- Cancelar la cuenta con la grabación ya pedida la descarta. La de la pausa no pide.
    descartarTomaAdelantada('cuenta cancelada')
    // -cuenta-321- Si se cancela la cuenta, el círculo y la máscara se van al instante. Antes, sin esto.
    if (timerSalidaCuentaRef.current !== null) {
      clearTimeout(timerSalidaCuentaRef.current)
      timerSalidaCuentaRef.current = null
    }
    setSalidaCuenta(null)
  }, [descartarTomaAdelantada])

  useEffect(() => {
    return () => {
      cancelarCuentaRegresiva()
    }
  }, [cancelarCuentaRegresiva])

  // -revisión del PR 207, 22-12-2026- AL LLEGAR A CERO, EL CÍRCULO SE CONVIERTE EN LA PASTILLA DEL TIEMPO. La pastilla se
  // monta en el mismo cambio que deja la cuenta en null, después de empezarSalidaCuenta: se busca aquí, ya montada y
  // antes de pintar, para que el primer cuadro de la salida ya vaya hacia ella. Sin pastilla, 'apagar' se queda: se
  // achica y se apaga, como antes. Medido por la sesión de diseño a 412x915: el círculo terminaba en [158,740,254,836]
  // con la pastilla en [131,727,281,767]; con esto termina en [132,726,280,772]. Antes, sin este efecto.
  useLayoutEffect(() => {
    if (salidaCuenta !== 'apagar') return
    const pastilla = document.querySelector('.pastilla-tiempo') as HTMLElement | null
    const r = pastilla ? pastilla.getBoundingClientRect() : null
    if (r && r.width > 0) setSalidaCuenta({ left: r.left, top: r.top, width: r.width, height: r.height })
  }, [salidaCuenta])

  // -cuenta-321, 22-12-2026- DÓNDE VA EL CÍRCULO. Se mide al empezar la cuenta, cuando aparecen o se van los
  // controles -tocar la pantalla durante la cuenta-, al girar y al cambiar el tamaño. Durante la salida queda donde
  // estaba. Los controles a la vista: la pastilla del tiempo y Parar, como en el dibujo -referencia-cuenta.mjs-.
  // De pie en el teléfono también se mide la máscara del texto, desde el borde de abajo de contenedor-lectura.
  const cuentaEnPantalla = cuentaRegresiva !== null
  const controlesALaVistaEnCuenta = faseControles !== null && faseControles !== 'saliendo'
  useLayoutEffect(() => {
    if (!cuentaEnPantalla) return
    const medir = () => {
      const parar = document.querySelector('[data-testid="btn-parar-lectura"]') as HTMLElement | null
      const pastilla = document.querySelector('.pastilla-tiempo') as HTMLElement | null
      // Antes: let controles: { arriba: number; centroX: number } | null = null
      let controles: { arriba: number; centroX: number; columna?: { izquierda: number; centroY: number } } | null = null
      if (controlesALaVistaEnCuenta && parar) {
        const rp = parar.getBoundingClientRect()
        const rt = pastilla ? pastilla.getBoundingClientRect() : null
        controles = { arriba: rt && rt.width > 0 ? Math.min(rt.top, rp.top) : rp.top, centroX: rp.left + rp.width / 2 }
        // -revisión del PR 207, 22-12-2026- De lado los controles van en columna: la pausa queda encima de Parar. Ahí el
        // círculo va a la izquierda de la columna, centrado con Parar -lib/lugarCuenta.ts-. Antes, sin esto.
        const pausa = document.querySelector('[data-testid="btn-pausa-lectura"]') as HTMLElement | null
        const rpa = pausa ? pausa.getBoundingClientRect() : null
        if (rpa && rpa.width > 0 && rpa.bottom <= rp.top) {
          controles.columna = { izquierda: Math.min(rpa.left, rp.left), centroY: rp.top + rp.height / 2 }
        }
      }
      const lugar = lugarCuenta({
        ancho: window.innerWidth,
        alto: window.innerHeight,
        dePie: window.innerHeight > window.innerWidth,
        bordes: bordesSeguros(),
        boton: botonEmpezarRef.current,
        controles
      })
      setLugarDeCuenta(lugar)
      // Solo de pie en el teléfono: de lado y en tablet el círculo no toca el texto.
      const contenedor = layout === 'tel-v' ? document.querySelector('[data-testid="contenedor-lectura"]') : null
      setMascaraDeCuenta(contenedor ? mascaraCuenta(lugar, contenedor.getBoundingClientRect().bottom) : null)
    }
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [cuentaEnPantalla, controlesALaVistaEnCuenta, layout])
  // Sin cuenta ni salida, el lugar se olvida: la próxima cuenta nace de su botón y no viaja desde la anterior.
  useEffect(() => {
    if (cuentaRegresiva === null && salidaCuenta === null) {
      setLugarDeCuenta(null)
      setMascaraDeCuenta(null)
    }
  }, [cuentaRegresiva, salidaCuenta])

  useEffect(() => {
    const enLienzo = vista === 'lectura'
    if (!enLienzo || !conCamara) {
      if (!enLienzo) cancelarCuentaRegresiva()
      if (!conCamara && camaraEncendida()) {
        apagarCamara()
        setCamaraActiva(false)
      }
      if (!enLienzo && camaraEncendida()) {
        apagarCamara()
        setCamaraActiva(false)
      }
    } else {
      if (!camaraEncendida() || ladoCamara !== ladoActual()) {
        encenderCamara(ladoCamara, { fondoToma, recuadroX, recuadroY, estabilizar }).then(() => {
          setCamaraActiva(camaraEncendida())
        })
      }
    }
  // Antes -9-nov-2026, orden t160u, punto 1-: }, [vista, cancelarCuentaRegresiva, conCamara, ladoCamara, fondoToma, recuadroX, recuadroY, estabilizar])
  // Razón: reencenderCamara -la preparación flotante cancelada con la cámara ya cerrada- vuelve a pasar por aquí y,
  // con la persona todavía en Grabar, la cámara se enciende como siempre.
  }, [vista, cancelarCuentaRegresiva, conCamara, ladoCamara, fondoToma, recuadroX, recuadroY, estabilizar, reencenderCamara])

  useEffect(() => {
    enListoDeGrabarRef.current = vista === 'lectura' && conCamara && estadoToma === 'listo'
  }, [vista, conCamara, estadoToma])

  useEffect(() => {
    if (camaraActiva && (fondoToma === 'detras' || fondoToma === 'recuadro') && vista === 'lectura') {
      document.body.style.backgroundColor = 'transparent'
      document.documentElement.style.backgroundColor = 'transparent'
    } else {
      document.body.style.backgroundColor = ''
      document.documentElement.style.backgroundColor = ''
    }
    return () => {
      document.body.style.backgroundColor = ''
      document.documentElement.style.backgroundColor = ''
    }
  }, [camaraActiva, fondoToma, vista])

  const guionParaSeguidor = guionActual || GUION_VACIO

  const {
    bloqueActual,
    lineaActual,
    palabraActual,
    totalTokens,
    alRecibirParcial: seguidorParcial,
    alRecibirFinal: seguidorFinal,
    alNotificarVoz: seguidorVoz,
    // -tarea 106- Los dos se envuelven abajo para que el motor de Velocidad fija los siga.
    // Antes: irAToken, reiniciarEn, motorAvance
    irAToken: irATokenSeguidor,
    reiniciarEn: reiniciarEnSeguidor,
    motorAvance: motorDeLaVoz,
    // Aquí se recibía el modelo aparte para la vista -G3, null con el interruptor apagado-. Salió en G6: el
    // modelo está adentro de motorDeLaVoz.
  } = useSeguidor(guionParaSeguidor)

  // VELOCIDAD FIJA -tarea 106-. Con «Con la voz» -lo de siempre- todo sigue con motorDeLaVoz y nada
  // de esto interviene: motorAvance ES el motor de la voz. Con «Velocidad fija» la vista y la pastilla
  // del tiempo reciben el motor fijo, que avanza solo al ritmo del nivel.
  const velocidad = useVelocidadFija()
  const fija = velocidad.modo === 'fija'
  const motorFijo = useMemo(() => crearMotorFijo(totalTokens), [totalTokens])
  useEffect(() => {
    // Antes: if (lecturaForzadaAFija) return — no pisar el ritmo de cambiarRitmo. 27-10-2026: vía retirada.
    motorFijo.cambiarNivel(velocidad.nivel, performance.now())
  }, [motorFijo, velocidad.nivel])
  // Antes (orden 2): (fija || lecturaForzadaAFija) ? motorFijo : motorDeLaVoz — forzada al límite.
  const motorAvance = fija ? motorFijo : motorDeLaVoz
  // -correccion 1- Con Velocidad fija el token del arrastre trae fraccion -la inversa de pxDePosicion-:
  // el seguidor recibe la palabra entera y el motor fijo la fraccion, para seguir sin salto. Con la
  // voz el token ya es entero y floor no cambia nada.
  function irAToken(token: number) {
    // Antes: irATokenSeguidor(token)
    irATokenSeguidor(Math.floor(token))
    motorFijo.irAToken(token, performance.now())
  }
  // Volver a un punto en LISTO o al Parar: el motor fijo queda quieto ahí, como el de la voz.
  function reiniciarEn(token: number) {
    reiniciarEnSeguidor(token)
    motorFijo.reiniciar()
    motorFijo.irAToken(token, performance.now())
  }

  // EL MOTOR ESCUCHA EN EL IDIOMA DEL GUION, NO EN EL DE LA APP -D2-. Hasta la tarea 75 se
  // armaba `${idioma}-${IDIOMA}`, que para el ingles daba 'en-EN', un codigo que no existe.
  // MotorNativo todavia lo ignora: el modelo ingles y la eleccion por idioma los conecta
  // Claude en el telefono -docs/ingles.txt, seccion 3-.
  // Sin guion abierto -al abrir la app- vale el idioma de la app: es el del guion de bienvenida
  // y el que la persona usa, y asi la precarga silenciosa carga el modelo correcto -28-09-2026-.
  const idiomaGuion = guionActual && guionActual.idioma ? guionActual.idioma : idiomaApp()
  // -portugues-voz, 2026-10-22- UN SOLO MAPA, para el motor y para pedir el modelo: antes eran dos ternarios que podían
  // separarse, y el portugués caía en uno como 'pt' y en el otro como español. Lo que no se conoce
  // pasa por idiomaDeVoz -español, con aviso-. Antes:
  //   const langMotor = idiomaGuion === 'en' ? 'en-US' : idiomaGuion === 'es' ? 'es-ES' : idiomaGuion
  const langMotor = LANG_MOTOR[idiomaDeVoz(idiomaGuion)]

  const {
    start,
    stop,
    isRecording,
    estadoMotor,
    ultimoError,
    motorActivo,
    precargar,
    pedirMicrofono,
    abrirAjustesDeLaApp,
    asegurarVoz,
    motorListo
  } = useASR({
    engine,
    lang: langMotor,
    motor,
    acumularTexto: verTranscripcion,
    // -tarea 88- El vigía de los gestos oye la voz ANTES que el seguidor; el seguidor recibe exactamente
    // lo mismo que antes. Antes: alRecibirParcial: seguidorParcial.
    alRecibirParcial: (texto: string) => {
      oirVozParaGestos('parcial', texto)
      seguidorParcial(texto)
    },
    alRecibirFraseFinal: (e: any) => {
      oirVozParaGestos('final', e && typeof e === 'object' ? String(e.texto || '') : String(e || ''))
      if (grabandoVideoRef.current && e && String(e.texto || '').trim()) {
        anotarFraseOida()
      }
      seguidorFinal(e)
    },
    alNotificarVoz: seguidorVoz
  })
  // -proxima-version, 2026-11-08- EL DISCO DEL MICRÓFONO de la pastilla: leyendo o grabando, con la voz -no
  // con Velocidad fija- y con el micrófono abierto de verdad -isRecording de useASR, que pasa a false cuando
  // el motor se detiene-. En la pausa con la voz, ejecutarAccionPausa llama stop(): el micrófono se cierra y
  // el disco se va. En LISTO no sale.
  // -revisión del 08-11-2026- La condición vive en lib/nivelVoz.ts, con su prueba. Antes:
  //   const microfonoEscuchando = isRecording && !fija && estadoToma === 'leyendo'
  const microfonoEscuchando = discoMicrofonoVisible({ microfonoAbierto: isRecording, fija, estadoToma })

  // EL MODELO DEL IDIOMA DEL GUION, CARGADO EN SILENCIO -28-09-2026-. Al abrir la app y cada vez
  // que cambia el idioma del guion en uso. Asi Empezar no espera a desempaquetar: en una
  // instalacion limpia eso tardaba mas que los tres segundos de la cuenta. Nunca mientras se
  // lee: cambiar de modelo con el microfono abierto no se puede -VoskNativoPlugin.iniciar-.
  // -tarea 104- También cuando termina de bajar una voz -vozBajadaN-: ahí recién se puede cargar.
  // Antes: }, [motorListo, langMotor])
  useEffect(() => {
    if (!motorListo || isRecording || cuentaRegresiva !== null) return
    precargar(langMotor)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motorListo, langMotor, vozBajadaN])

  // Antes -9-nov-2026, orden t160u, punto 4-:
  // useEffect(() => {
  //   if (!(HERRAMIENTAS && Capacitor.isNativePlatform())) return
  //   if (sesionFlotanteRef.current == null) return
  //   // -09-11-2026- Después de la cuenta de Empezar el estado de la ventana es de Android: Sigo ya no lo manda.
  //   const ef = estadoFlotanteRef.current
  //   if (ef.terminada) return
  //   if (cuentaRegresiva !== null) ef.vioCuenta = true
  //   else if ((ef.vioCuenta || isRecording) && !enPausa) ef.terminada = true
  //   void VentanaDePrueba.enviar({
  //     tipo: 'estado',
  //     sesion: sesionFlotanteRef.current,
  //     cuenta: cuentaRegresiva,
  //     escuchando: isRecording,
  //     enPausa
  //   }).catch(e => console.warn('SigoFlotante', 'no se pudo enviar estado', e))
  // }, [cuentaRegresiva, isRecording, enPausa])
  // Razón: que la cuenta desapareciera contaba como cuenta terminada -también si se canceló, con isRecording en false-,
  // y Sigo mandaba su isRecording como «escuchando». Ahora Sigo dice solo lo que sabe: los números, que la cuenta
  // TERMINÓ -cuentaFlotanteCompletaRef, la pone el fin natural de la cuenta- o que se CANCELÓ. «escuchando» lo decide
  // Android con las dos confirmaciones -SesionVentana.estadoDeSigo-, que además cierra la cuenta con su propio reloj
  // aunque la página de Sigo se duerma.
  useEffect(() => {
    if (!(Capacitor.isNativePlatform())) return
    if (sesionFlotanteRef.current == null) return
    // -09-11-2026- Después de la cuenta de Empezar el estado de la ventana es de Android: Sigo ya no lo manda.
    const ef = estadoFlotanteRef.current
    if (ef.terminada) return
    let fin: { cuentaTerminada?: true; cuentaCancelada?: true } = {}
    if (cuentaRegresiva !== null) ef.vioCuenta = true
    else if (ef.vioCuenta) {
      ef.terminada = true
      fin = cuentaFlotanteCompletaRef.current ? { cuentaTerminada: true } : { cuentaCancelada: true }
      console.info('SigoFlotante', `cuenta de Empezar ${fin.cuentaTerminada ? 'terminada' : 'cancelada'} en Sigo`)
    }
    void VentanaDePrueba.enviar({
      tipo: 'estado',
      sesion: sesionFlotanteRef.current,
      cuenta: cuentaRegresiva,
      escuchando: false,
      enPausa,
      ...fin
    }).catch(e => console.warn('SigoFlotante', 'no se pudo enviar estado', e))
  }, [cuentaRegresiva, enPausa])

  // LA VOZ SE BAJA SOLA, EN SILENCIO -tarea 104, PASO 2, 06-10-2026-. Ver lib/vozAPedido.ts.
  //
  // ANTES -tarea 84, 29-09-2026-: el español venía con la instalación y la precarga al abrir NO pedía
  // ningún modelo a Play -bajar 68 MB sin que nadie lo pida no correspondía-; el inglés lo pedía
  // asegurarVoz al apretar Empezar. Motivo del cambio -Javier-: el español install-time más su copia
  // de StorageService.unpack ocupaban unos 150 MB instalados, y cada 6 MB de descarga cuestan cerca de
  // 1 % de instalaciones. Ahora ninguna voz viene con la instalación y, al abrir la app, se pide la del
  // idioma de la app, sin avisos y sin el diálogo de Play. asegurarVoz en Empezar sigue de respaldo.
  const asegurarVozRef = useRef(asegurarVoz)
  asegurarVozRef.current = asegurarVoz
  useEffect(() => {
    const voz = crearVozEnSilencio({
      // En silencio: sin el diálogo de Play -opción B, Javier-. Con el servidor de desarrollo la
      // dirección puede forzar el estado para las capturas -lib/forzado104.ts-.
      asegurar: (idioma, alProgreso) =>
        descargaForzada('t104voz', alProgreso) ||
        // -portugues-voz, 2026-10-22- El mismo mapa de langMotor. Antes:
        //   asegurarVozRef.current(idioma === 'en' ? 'en-US' : 'es-ES', alProgreso, { silencioso: true }),
        asegurarVozRef.current(LANG_MOTOR[idioma], alProgreso, { silencioso: true }),
      alCambiar: (idioma, estado) => {
        if (!montadoRef.current) return
        setVozEnSilencio((antes) => ({ ...antes, [idioma]: estado }))
        if (estado.estado === 'lista') setVozBajadaN((n) => n + 1)
      },
      escucharRed: escucharRedDelNavegador
    })
    vozEnSilencioRef.current = voz
    return () => voz.soltar()
  }, [])
  // Al abrir y al cambiar el idioma de la app: la voz de ESE idioma -la misma regla que elige entre
  // "Hola" y "Hi"-. La del otro idioma solo si se cambia, o si se entra a leer un guion en él.
  useEffect(() => {
    if (!motorListo || !idiomaLeido) return
    vozEnSilencioRef.current?.pedir(idiomaDeVoz(idiomaDeLaApp))
  }, [motorListo, idiomaLeido, idiomaDeLaApp])
  // Al entrar a Leer o Grabar: la voz del guion. Si ya está o ya se está bajando no hace nada; si no
  // hay internet, deja el aviso de abajo -lámina b-; si baja, la pastilla lo muestra -lámina a-.
  useEffect(() => {
    if (vista !== 'lectura' || !motorListo) return
    vozEnSilencioRef.current?.pedir(idiomaDeVoz(langMotor))
  }, [vista, motorListo, langMotor])

  // LO QUE SE VE EN LISTO MIENTRAS FALTA LA VOZ -tarea 104, láminas a y b-. Solo en LISTO de Leer o
  // Grabar y solo por la voz del guion: el avance de Empezar si se apretó, o el de la descarga en
  // silencio. El aviso de abajo, solo si no hay voz y no hay conexión -o si se dijo que no a Play-.
  const idiomaVozGuion = idiomaDeVoz(langMotor)
  const vozDelGuion = vozEnSilencio[idiomaVozGuion]
  const enListo = vista === 'lectura' && estadoToma === 'listo'
  const preparandoVoz: number | null = !enListo
    ? null
    : descargaVoz && descargaVoz.estado === 'descargando'
    ? descargaVoz.progreso
    : !descargaVoz && vozDelGuion && vozDelGuion.estado === 'bajando'
    ? vozDelGuion.progreso
    : null
  // -portugues-voz, punto 6, 2026-10-22- Del mapa: con el portugués son tres idiomas.
  // Antes: const nombreIdiomaVoz = t(idiomaVozGuion === 'en' ? 'idiomaEn' : 'idiomaEs')
  const nombreIdiomaVoz = idiomaEnFrase(idiomaVozGuion)
  const avisoVoz: { texto: string; onReintentar: () => void } | null = !enListo
    ? null
    : descargaVoz && (descargaVoz.estado === 'sin-conexion' || descargaVoz.estado === 'rechazada')
    ? {
        texto: descargaVoz.estado === 'sin-conexion'
          ? t('vozSinConexion', { idioma: nombreIdiomaVoz })
          : t('vozRechazada', { idioma: nombreIdiomaVoz }),
        // Venía de Empezar: Reintentar vuelve a apretarlo, como en la tarea 84.
        onReintentar: () => {
          setDescargaVoz(null)
          handleEmpezarDesdeListo()
        }
      }
    : !descargaVoz && vozDelGuion && vozDelGuion.estado === 'sin-conexion'
    ? {
        texto: t('vozSinConexion', { idioma: nombreIdiomaVoz }),
        // Venía de entrar a LISTO: Reintentar vuelve a pedir la voz; si baja, se ve la pastilla.
        onReintentar: () => vozEnSilencioRef.current?.reintentar(idiomaVozGuion)
      }
    : null

  // Los controles vuelven a irse solos. Un toque los trae, y si el que lee no aprieta nada
  // se van otra vez: si se quedaran encendidos hasta el siguiente toque, bastaria con
  // olvidarse una vez para tenerlos en pantalla el resto de la toma, que es exactamente lo
  // que se quiso evitar al hacer que desaparecieran.
  useEffect(() => {
    // -15-10-2026, Javier- CON VELOCIDAD FIJA LOS CONTROLES NO SE IBAN. La cuenta miraba solo a la voz
    // -isRecording-, y en Velocidad fija la voz no escucha en Leer -y en Grabar solo para los subtitulos-:
    // tras pausar con un toque y seguir con Play, los controles quedaban en pantalla toda la toma. Con
    // Velocidad fija cuenta el texto andando, sin pausa. Con la voz, lo de siempre.
    // Antes: const leyendo = isRecording || cuentaRegresiva !== null
    const leyendo = controlesSeVanSolos({ escuchando: isRecording, cuentaRegresiva: cuentaRegresiva !== null, fija, leyendo: estadoToma === 'leyendo', enPausa })
    if (!leyendo || !controlesVisibles) return

    timerControlesRef.current = window.setTimeout(() => {
      timerControlesRef.current = null
      setControlesVisibles(false)
    }, MS_CONTROLES_A_LA_VISTA)

    return () => {
      if (timerControlesRef.current !== null) {
        window.clearTimeout(timerControlesRef.current)
        timerControlesRef.current = null
      }
    }
  // Antes: }, [controlesVisibles, isRecording, cuentaRegresiva])
  }, [controlesVisibles, isRecording, cuentaRegresiva, fija, estadoToma, enPausa])

  // Mientras se esta leyendo, la version nueva espera. Recargar a alguien que esta leyendo a
  // camara le arruina la toma; la actualizacion se aplica sola en cuanto termina.
  useEffect(() => {
    bloquearRecargaAutomatica('leyendo', isRecording || cuentaRegresiva !== null)
  }, [isRecording, cuentaRegresiva])

  const { activo: wakeLockActivo, solicitar: solicitarWakeLock, soltar: soltarWakeLock } = useWakeLock()

  // LA ORIENTACIÓN QUEDA FIJA MIENTRAS DURA LA TOMA -tarea 91, 04-10-2026-. Javier: de Empezar a
  // Parar, en Leer y en Grabar, la pantalla se queda como estaba al empezar, como la cámara del
  // teléfono; en LISTO y en el visor gira libre. Este efecto es el ÚNICO punto de entrada y de salida:
  // entra cuando la toma pasa a LEYENDO -la cuenta de tres ya es la toma- y sale por cualquier camino
  // que la deje en LISTO -Parar, Descartar, el atrás, un error al empezar- o al desmontar App. Pausa →
  // Seguir no cambia estadoToma, así que no suelta. Al ir a segundo plano se suelta -otra app no tiene
  // por qué quedar trabada-, y al volver con la toma andando se fija la misma de antes. Ver
  // lib/orientacionToma.ts y CamaraNativaPlugin.fijarOrientacion.
  const tomaAndando = vista === 'lectura' && estadoToma === 'leyendo'
  useEffect(() => {
    if (!tomaAndando) return
    bloquearOrientacion('empezar')
    // Quitar el oyente es asíncrono -addListener devuelve una promesa-: uno que llega después de
    // terminada la toma no tiene que volver a fijarla.
    let vigente = true
    const sub: any = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (!vigente) return
      if (!isActive) soltarOrientacion('segundo-plano')
      else bloquearOrientacion('volver')
    })
    return () => {
      vigente = false
      try {
        if (sub && typeof sub.then === 'function') sub.then((h: any) => h && h.remove && h.remove()).catch(() => {})
        else if (sub && typeof sub.remove === 'function') sub.remove()
      } catch (e) {}
      soltarOrientacion('fin-de-toma')
    }
  }, [tomaAndando])

  const handleEstadoAvanceChange = useCallback((
    // -G6- Antes: motivo: 'silencio' | 'sin-calce' | 'correa' | 'fin-de-linea' | 'fin-de-bloque' | null,
    motivo: 'silencio' | 'sin-calce' | null,
    isAvanzando: boolean,
    estado?: 'SIGUIENDO' | 'BUSCANDO' | 'DETENIDO'
  ) => {
    setMotivoFreno(motivo)
    setAvanzando(isAvanzando)
    if (estado) setEstadoModo(estado)
  }, [])

  async function handleStart() {
    if (cuentaRegresiva !== null || isRecording) return
    // -cuenta-321- El botón, antes de que el panel se vaya: de ahí nace el círculo de la cuenta.
    const botonEmpezar = document.querySelector('[data-testid="btn-empezar-toma"]') as HTMLElement | null
    const rb = botonEmpezar ? botonEmpezar.getBoundingClientRect() : null
    botonEmpezarRef.current = rb && rb.width > 0 ? { left: rb.left, top: rb.top, width: rb.width, height: rb.height } : null
    quitarSalidaCuenta()
    // -tarea 88- Antes: setEnPausa(false).
    volverAGrabando()
    await solicitarWakeLock()

    // MEDIR ES PARTE DE LEER, NO UN BOTON APARTE.
    //
    // Tener "Grabar" separado de "Iniciar" no era una incomodidad, era una trampa: grabar
    // sin arrancar el motor da audio sin nada que medir, y arrancar el motor sin grabar
    // deja el cero del reloj tarde y pierde el principio de la lectura. Las dos maneras de
    // equivocarse producen una grabacion inutil, y eso recien se descubre al analizarla.
    // Lo dijo Javier el 13 de septiembre de 2026: "por que el boton de grabar con el de
    // iniciar no son el mismo".
    //
    // El audio arranca ACA, al principio de la cuenta regresiva, no al final: esos tres
    // segundos quedan de margen y ninguna palabra del comienzo se corta. Todo va al mismo
    // reloj igual, asi que el margen no estorba.
    //
    // Y VA SIN await, A PROPOSITO. Esto lo escribi mal la primera vez y rompio la lectura
    // entera: puse `await iniciarGrabacion(...)` justo aca, antes de la cuenta regresiva.
    // Pedir el microfono puede quedarse esperando -el cartel de permiso, un microfono
    // ocupado-, y con el await la cuenta regresiva no arrancaba, el motor no se encendia
    // nunca y no se movia nada. Javier: "no avanza nada y desde el principio aparece abajo
    // detenido". Escribi en el comentario de abajo que medir no puede impedir leer y
    // programe justo lo contrario.
    //
    // Ahora la grabacion arranca EN PARALELO: la lectura empieza igual pase lo que pase con
    // el microfono. Si el permiso tarda dos segundos, se pierden los dos primeros segundos
    // de audio y nada mas; para eso estan los tres segundos de cuenta regresiva de margen.
    //
    // Si no se puede grabar -permiso negado, navegador sin microfono-, la lectura sigue
    // igual. Medir no puede impedir leer; el motivo queda a la vista en el panel.
    if (medirLectura) {
      iniciarGrabacion({
        guionTitulo: guionActual ? guionActual.titulo : '(sin guion)',
        guionTexto: guionActual ? guionActual.bloques.map((b) => b.texto).join('\n') : '',
        motor: motorActivo
      }).catch(() => {
        // El panel muestra el motivo. La lectura no se interrumpe.
      })
    }

    setControlesVisibles(false)

    // EL RECONOCEDOR ARRANCA CON LA CUENTA, NO AL TERMINARLA -28-09-2026-. Arrancaba al final,
    // y eso es cargar el modelo del idioma del guion y abrir el microfono justo cuando la
    // persona empieza a hablar. Medido en todas las tomas con Grabar: el oido empezaba 1,2 s
    // despues del "1" en el moto g86 y 3,3 s en el Redmi 13C. En la lectura en vivo de la
    // traductora se perdio "Hi. Read this out loud, as" entero y el texto quedo quieto 5 s.
    // Con la cuenta de por medio, esos segundos quedan adentro de los tres de la cuenta.
    // Javier: "usualmente las personas cuando empieza la cuenta se concentran y guardan
    // silencio" -lo que se oiga en la cuenta no mueve nada que no se haya dicho-.
    // Va SIN await, como la grabacion de audio de arriba: si el motor tarda, la cuenta sigue.
    // -tarea 106- Con Velocidad fija no se escucha: el reconocedor no arranca.
    // Antes: start()
    if (!fija) start()
    cuentaFlotanteCompletaRef.current = false
    // -analytics-embudo- Una toma nueva todavía no parte: recién al terminar la cuenta.
    tomaPartioRef.current = false
    setCuentaRegresiva(3)
    if (sesionFlotanteRef.current !== null) cuentaFlotanteInicioRef.current = performance.now()

    // -estilos y filtros, parte 3- Lo que se le pasa a la cámara: igual que antes, se arma en el momento del pedido.
    const opcionesDeToma = (idToma: string) => ({
      id: idToma,
      guionId: guionActual ? guionActual.id : undefined,
      tituloGuion: guionActual ? guionActual.titulo : '(sin guion)',
      calidad: calidadVideo,
      // Para leer el registro del motor despues -tomaVideo.ts-: con que motor,
      // que letra, que ancho y que guion se leyo.
      cabeceraMotor: cabeceraMotor({
        engine,
        fontSize,
        tipoFuente,
        columnaAngosta,
        marginPercent,
        anclajeZona,
        layout,
        idioma: guionActual ? guionActual.idioma : '?',
        guionTexto: guionActual ? guionActual.bloques.map((b) => b.texto).join('\n') : ''
      }),
    })
    // -estilos y filtros, parte 3- EL PEDIDO EN EL «1», sin await: si la cámara demora más de un segundo, la cuenta no
    // espera. Si una toma anterior se está descartando, se espera a que termine -volver a empezar al tiro funciona-.
    // Pedida en esta cuenta: si después se descartó -la app fue atrás-, al terminar no se pide otra.
    let pedidaEnEstaCuenta = false
    const pedirTomaAdelantada = () => {
      if (tomaAdelantadaRef.current || !camaraEncendida()) return
      pedidaEnEstaCuenta = true
      const a: { id: string; pedido: Promise<boolean>; cancelada: boolean } = { id: generarUuid(), pedido: Promise.resolve(false), cancelada: false }
      const anterior = descarteAdelantadoRef.current || Promise.resolve()
      a.pedido = anterior
        .then(() => (a.cancelada ? false : iniciarTomaVideo(opcionesDeToma(a.id))))
        .catch(() => false)
      tomaAdelantadaRef.current = a
    }

    let c = 3
    timerCuentaRef.current = setInterval(() => {
      c -= 1
      if (c > 0) {
        setCuentaRegresiva(c)
        // -estilos y filtros, parte 3- Con el «1», la cámara.
        if (c === 1) pedirTomaAdelantada()
      } else {
        if (timerCuentaRef.current !== null) {
          clearInterval(timerCuentaRef.current)
          timerCuentaRef.current = null
        }
        if (cuentaFlotanteInicioRef.current != null) {
          const dur = performance.now() - cuentaFlotanteInicioRef.current
          console.info('SigoFlotante', `cuenta de 3 duró ${Math.round(dur)} ms`)
          if (dur > 3500) console.info('SigoFlotante', `cuenta de 3 superó 3,5 s: ${Math.round(dur)} ms`)
          cuentaFlotanteInicioRef.current = null
        }
        cuentaFlotanteCompletaRef.current = true
        // -cuenta-321- El círculo se convierte en la pastilla o se apaga en 200 ms. Antes, sin esto.
        empezarSalidaCuenta()
        setCuentaRegresiva(null)
        setTInicioLecturaMs(performance.now())
        // -orden 2- Cada toma empieza de cero: límites y forzados se reinician.
        // Antes: setLecturaForzadaAFija(false)
        setFaseLimiteVoz(null)
        avisoLimiteVozRef.current = false
        avisoLimiteGrabRef.current = false
        limiteAplicadoRef.current = false
        huboTomaRef.current = true
        // -analytics-embudo- Pasada la cuenta, la toma partió.
        tomaPartioRef.current = true
        // -tarea 106- Con Velocidad fija el texto empieza a subir al terminar la cuenta.
        if (fija) motorFijo.seguir(performance.now())
        // start() ya no va aca: arranca al empezar la cuenta -ver arriba, 28-09-2026-.
        // La grabacion de video empieza DESPUES de la cuenta, no al
        // entrar a lectura: si arranca antes, los primeros segundos
        // son una cara quieta esperando. Y VA SIN await: si el
        // grabador falla, la lectura sigue. La voz manda sobre el video.
        // -estilos y filtros, parte 3- La grabación ya se pidió en el «1»: aquí se confirma y se espera su respuesta, sin
        // await. Si en el «1» la cámara no estaba, se pide ahora, como antes. Antes:
        // if (camaraEncendida()) {
        //   const idToma = generarUuid()
        //   iniciarTomaVideo({
        //     id: idToma,
        //     guionId: guionActual ? guionActual.id : undefined,
        //     tituloGuion: guionActual ? guionActual.titulo : '(sin guion)',
        //     calidad: calidadVideo,
        //     // Para leer el registro del motor despues -tomaVideo.ts-: con que motor,
        //     // que letra, que ancho y que guion se leyo.
        //     cabeceraMotor: cabeceraMotor({
        //       engine,
        //       fontSize,
        //       tipoFuente,
        //       columnaAngosta,
        //       marginPercent,
        //       anclajeZona,
        //       layout,
        //       idioma: guionActual ? guionActual.idioma : '?',
        //       guionTexto: guionActual ? guionActual.bloques.map((b) => b.texto).join('\n') : ''
        //     }),
        //   }).then((ok) => {
        //     grabandoVideoRef.current = ok
        //     setGrabandoVideo(ok)
        //   }).catch(() => {
        //     grabandoVideoRef.current = false
        //     setGrabandoVideo(false)
        //   })
        // }
        const adelantada = tomaAdelantadaRef.current
        tomaAdelantadaRef.current = null
        const pedido = adelantada
          ? adelantada.pedido
          : !pedidaEnEstaCuenta && camaraEncendida()
          ? iniciarTomaVideo(opcionesDeToma(generarUuid()))
          : null
        if (pedido) {
          pedido.then((ok) => {
            grabandoVideoRef.current = ok
            setGrabandoVideo(ok)
          }).catch(() => {
            grabandoVideoRef.current = false
            setGrabandoVideo(false)
          })
        }
      }
    }, 1000)
  }

  async function handleEntrarLectura(
    origen: 'biblioteca' | 'editor' = 'editor',
    rect?: DOMRect,
    conCamaraEstaEntrada = false
  ) {
    origenLecturaRef.current = origen
    setRectTarjeta(rect || null)
    hapticaToqueMedio()
    setConCamara(conCamaraEstaEntrada)
    setEstadoToma('listo')
    setControlesVisibles(false)
    setVista('lectura')
  }

  // Antes: 08-11-2026, la apertura comenzaba así, sin intención ni try/finally:
  // async function handleEmpezarDesdeListo() {
  //   if (estadoToma === 'leyendo') return
  // Se conserva el camino de Empezar; el finally solo suelta la intención del instrumento.
  async function handleEmpezarDesdeListo() {
    // -banda A, 09-11-2026- Con «Ventana flotante» elegida en el dock, Empezar no empieza aquí: abre la autorización
    // o la preparación, y es el Empezar de la preparación el que llega con la intención. Antes no existía: la hoja se
    // abría desde el botón suelto de arriba.
    // Antes -2026-11-09-: && estadoToma === 'listo' && !conCamara && !fija) {
    // Motivo: la ventana también se abre desde el LISTO de Grabar; Sigo apaga su cámara antes de abrirla.
    if (Capacitor.isNativePlatform() && flotanteElegido && !intencionFlotanteRef.current
      && estadoToma === 'listo' && !fija) {
      hapticaToqueMedio()
      await abrirHojaFlotante()
      return
    }
    if (Capacitor.isNativePlatform()) {
      // -9-nov-2026, orden t162u, punto 2- Un intento nuevo con la apertura de uno cancelado todavía pendiente: espera a
      // que esa sesión se retire. Antes el toque se perdía en la línea de abajo, sin decir nada.
      const enCurso = aperturaFlotanteEnCursoRef.current
      if (entrandoFlotanteRef.current && intencionFlotanteRef.current && enCurso) {
        console.info('SigoFlotante', 'Empezar con una apertura cancelada pendiente: se espera su retiro')
        await enCurso
      }
      // Antes -9-nov-2026, orden t162u, punto 2-:
      // if (entrandoFlotanteRef.current || (preparandoFlotanteRef.current && !intencionFlotanteRef.current)) return
      // Razón: un return mudo; ahora queda en el registro.
      if (entrandoFlotanteRef.current || (preparandoFlotanteRef.current && !intencionFlotanteRef.current)) {
        console.info('SigoFlotante', 'Empezar ignorado: ya hay una entrada en curso')
        return
      }
      entrandoFlotanteRef.current = intencionFlotanteRef.current !== null
    }
    // -9-nov-2026, orden t160u, punto 1, segunda vuelta- El intento de la ventana con que se llega, si se llega con la
    // intención: antes de abrir se comprueba que siga vigente -la hoja pudo cerrarse durante el micrófono o la voz-.
    const intentoFlotante = intencionFlotanteRef.current ? intentoEnEsperaFlotanteRef.current : null
    // -momento heroe, 18-12-2026- arrancoAqui: esta llamada marco el arranque en curso; el finally lo suelta.
    let arrancoAqui = false
    try {
    if (estadoToma === 'leyendo') return
    // -momento heroe- Con «Ventana flotante» elegida el boton no se transforma -prototipo del 09-11-, igual aqui.
    if (!flotanteElegido) {
      arrancoAqui = true
      arranquesEnCursoRef.current += 1
      setArrancandoToma(true)
    }
    hapticaToqueMedio()
    // -proxima-version, 2026-11-07- EL AVISO DE LÍMITE GRATIS, ANTES DEL MICRÓFONO. Sin Sigo+, si el guion dura
    // más que el límite -de Remote Config, limitesActuales()- se dice ANTES de empezar, una vez por guion y por
    // tipo. La duración es la del dock -«dura aprox.»-, con su mismo ritmo: el del nivel con Velocidad fija y
    // 150 palabras por minuto sin ella -TeleprompterView, duracion de DockListo-. Queda marcado al mostrarse:
    // «Grabar …» vuelve a llamar a esta función y ya no sale.
    const tipoToma: TipoToma = conCamara ? 'grabacion' : 'lectura'
    const idGuion = guionParaSeguidor.id
    const decision = decidirAvisoLimiteGratis({
      tipo: tipoToma,
      fija,
      segundosGuion: segundosDeLectura(contarPalabras(guionParaSeguidor), fija ? ppmDeNivel(velocidad.nivel) : PALABRAS_POR_MINUTO),
      limites: limitesActuales(),
      conSuscripcion: tieneSuscripcion(),
      yaVisto: yaSalioAvisoLimite(idGuion, tipoToma)
    })
    if (decision.aviso) {
      marcarAvisoLimiteVisto(idGuion, tipoToma)
      setAvisoLimiteGratis({ tipo: decision.tipo, limiteSeg: decision.limiteSeg, segundosGuion: decision.segundosGuion })
      return
    }
    // EL PERMISO DEL MICROFONO, ANTES DE LA CUENTA -28-09-2026-. Ver MotorNativo.pedirMicrofono:
    // en la primera lectura el cartel de Android aparecia con la toma andando y tapaba el guion.
    // Si la persona lo niega, se lee igual, como antes: el motivo queda a la vista.
    // CAMBIO Y MOTIVO (28-09-2026): si pedirMicrofono() devuelve false, NO se empieza -no se llama
    // setEstadoToma('leyendo') ni handleStart()-: se abre el dialogo explicativo y la pantalla
    // queda en LISTO. Motivo: sin microfono el texto no avanza y, con camara, la toma saldria muda.
    // -tarea 106- Con Velocidad fija y sin cámara no se escucha nada: ni el permiso ni la voz. En
    // Grabar el micrófono sigue haciendo falta para el sonido del video.
    const sinOido = fija && !conCamara
    // Antes: si la intención flotante existía y el permiso aún no estaba dado, se descartaba
    // en silencio aquí (microfonoYaConcedidoParaPrueba) y Leer partía sin ventana.
    // Ahora el intento sigue: pedirMicrofono muestra el diálogo de siempre y, si lo da, se abre la ventana.
    const concedido = sinOido ? true : await pedirMicrofono()
    // -analytics-embudo, 30-11-2026- microfono_permiso, solo la primera vez que Sigo pide el permiso en la
    // instalación -decisión de Javier: no en cada Empezar-. Con sinOido no se pide, así que no va. Sin await.
    if (!sinOido) registrarPermisoMicrofono(concedido)
    if (!concedido) {
      setMostrarDialogoMicrofono(true)
      return
    }
    // -tarea 104- Ahora también el español viaja aparte y se pide solo al abrir la app; esto queda de
    // respaldo si todavía no llegó. Mientras baja, el avance va en la pastilla del tiempo -lámina a,
    // 'Preparando la voz…'- y no arriba; sin internet, el aviso va abajo -lámina b-. Aquí sí puede
    // salir el diálogo de Play -el que dice el tamaño-, nunca en la precarga silenciosa.
    // LA VOZ DEL GUION TIENE QUE ESTAR EN EL TELÉFONO ANTES DE LA CUENTA -tarea 84, D3, 29-09-2026-.
    // En la versión de Play el modelo inglés no viene con la instalación: la primera vez se baja
    // aquí, con el avance a la vista -IndicadorPrecarga-, y la cuenta parte cuando termina. Sin
    // internet se dice que hace falta conexión una vez, y la lectura NO parte: sin modelo el texto
    // no avanzaría y nadie sabría por qué. En la APK de prueba los dos modelos vienen dentro y
    // esto vuelve al instante, sin mostrar nada. Un segundo toque mientras baja no pide otra
    // descarga.
    // -tarea 106- Velocidad fija no usa la voz del guion: no hace falta bajarla.
    if (fija) {
      setEstadoToma('leyendo')
      setControlesVisibles(false)
      try {
        await handleStart()
      } catch (e) {
        console.warn('[App] la toma no pudo empezar:', e)
        motorFijo.pausar(performance.now())
        setEstadoToma('listo')
      }
      return
    }
    if (bajandoVozRef.current) return
    bajandoVozRef.current = true
    const intento = ++intentoVozRef.current
    let voz: ResultadoVoz
    try {
      voz = await asegurarVoz(langMotor, (fraccion) => {
        setDescargaVoz({ estado: 'descargando', progreso: fraccion, error: null })
      })
    } catch (e: any) {
      const detalle = e?.message || String(e)
      console.warn('[precarga]', detalle)
      setDescargaVoz({ estado: 'error', progreso: 0, error: detalle })
      return
    } finally {
      bajandoVozRef.current = false
    }
    if (intento !== intentoVozRef.current) return
    if (voz === 'sin-conexion') {
      setDescargaVoz({ estado: 'sin-conexion', progreso: 0, error: null })
      return
    }
    // -tarea 104- Dijo que no al diálogo de Play: se dice claro, con Reintentar, en vez de quedarse
    // esperando. 'en-pausa' no debería llegar sin silencioso; si llega, es lo mismo.
    if (voz === 'rechazada' || voz === 'en-pausa') {
      setDescargaVoz({ estado: 'rechazada', progreso: 0, error: null })
      return
    }
    setDescargaVoz(null)
    // -tarea 104- La voz ya está: si la de silencio había quedado sin conexión, que se entere -así el
    // aviso de abajo no vuelve al volver a LISTO-.
    vozEnSilencioRef.current?.reintentar(idiomaDeVoz(langMotor))
    // -9-nov-2026, orden t160u, punto 1, segunda vuelta- Cancelada mientras tanto: ni ventana ni lectura aquí. Sin esto,
    // con la intención ya soltada, seguía de largo y empezaba la lectura dentro de Sigo.
    if (intentoFlotante !== null && intentoFlotante !== intentoApagadoFlotanteRef.current) {
      console.info('SigoFlotante', `apertura cancelada antes de abrir la ventana intento=${intentoFlotante}`)
      return
    }
    if (Capacitor.isNativePlatform() && intencionFlotanteRef.current) {
      const opciones = intencionFlotanteRef.current
      intencionFlotanteRef.current = null
      // Antes -9-nov-2026, orden t162u, punto 2-:
      // // -9-nov-2026, segunda vuelta- Desde aquí ya no se cancela: se abre -o falla- y la hoja se cierra sola.
      // intentoEnEsperaFlotanteRef.current = null
      // Razón: la hoja sigue a la vista mientras Android responde a abrir(), y cerrarla ya no cancelaba nada: la
      // respuesta tardía mandaba el contrato y empezaba la cuenta y el micrófono de una lectura que la persona había
      // cortado. Ahora el intento sigue esperando hasta la respuesta; si se canceló mientras tanto, esa sesión se
      // retira por su número y no se toca nada más -ni la hoja, ni la cámara, ni un intento posterior-.
      let terminarApertura: () => void = () => {}
      const apertura = new Promise<void>((r) => { terminarApertura = r })
      aperturaFlotanteEnCursoRef.current = apertura
      const cancelado = () => intentoFlotante !== null && intentoFlotante !== intentoApagadoFlotanteRef.current
      try {
        const abierta = await VentanaDePrueba.abrir(opciones)
        if (cancelado()) {
          console.info('SigoFlotante', `preparación cerrada con abrir pendiente: se retira la sesion=${abierta.sesion} intento=${intentoFlotante}, sin contrato`)
          try {
            await VentanaDePrueba.cerrar({ sesion: abierta.sesion })
          } catch (e) {
            console.warn('SigoFlotante', `no se pudo retirar la sesion=${abierta.sesion}`, e)
          }
          return
        }
        if (intentoEnEsperaFlotanteRef.current === intentoFlotante) intentoEnEsperaFlotanteRef.current = null
        estadoFlotanteRef.current = { vioCuenta: false, terminada: false }
        if (origenFlotanteRef.current === null) origenFlotanteRef.current = 'leer'
        sesionFlotanteRef.current = abierta.sesion
        setVentanaFlotanteAbierta(true)
        setHojaFlotante(null)
        const tokenInicial = Math.floor(motorAvance?.leerEstado().posicion ?? 0)
        await VentanaDePrueba.enviar({
          tipo: 'contrato',
          sesion: abierta.sesion,
          guion: guionParaSeguidor,
          idioma: langMotor,
          fontSize: fontSizeFlotante,
          tipoFuente,
          colorFondo,
          colorLetra,
          marginPercent,
          columnaAngosta,
          lineasZona,
          anclajeZona,
          transparencia: transparenciaFlotante,
          tokenInicial,
          // Antes -08-11-2026-: mostrarTiempo
          mostrarTiempo,
          // -banda A, 09-11-2026- La página de la ventana no ve el idioma de la app: va en el contrato.
          idiomaApp: idiomaApp(),
          // -09-11-2026- El límite gratis de Leer lo cuenta Android: sin Sigo+ y sin Velocidad fija. Siempre el de
          // lectura, también desde Grabar: en la ventana se lee con la voz y Sigo no graba toma.
          // -09-12-2026, Sigo G1b- Con limiteDe, la misma regla que la app: en la APK del motor -VITE_SIGO_MOTOR- no hay
          // límite, porque ahí Sigo+ no se puede comprar; la ventana cortaba a los 4 min las lecturas largas de la
          // sección 6 del método. En Play da lo mismo que antes. Antes: limite: !tieneSuscripcion() && !fija
          limite: limiteDe('lectura') !== null && !fija
            ? { lecturaSeg: limitesActuales().lecturaSeg, avisoAntesSeg: limitesActuales().avisoAntesSeg }
            : null,
          // Cada toma empieza de cero -ver el fin de la cuenta-: al abrir no hay segundos leídos.
          leidosSeg: 0
        })
        console.info('SigoFlotante', `contrato enviado sesion=${abierta.sesion} tokenInicial=${tokenInicial}`)
      } catch (e) {
        // -9-nov-2026, orden t162u, punto 2- Cancelada mientras Android respondía: no abrió nada que retirar, y la hoja
        // -la de accesibilidad incluida- no vuelve a salir. Desistir ya devolvió Grabar si correspondía.
        if (cancelado()) {
          console.info('SigoFlotante', `apertura cancelada que además falló, intento=${intentoFlotante}: ${e instanceof Error ? e.message : String(e)}`)
          return
        }
        if (intentoEnEsperaFlotanteRef.current === intentoFlotante) intentoEnEsperaFlotanteRef.current = null
        sesionFlotanteRef.current = null
        setVentanaFlotanteAbierta(false)
        // -09-11-2026- Si se entró desde Grabar y no abrió, vuelve la cámara.
        if (origenFlotanteRef.current === 'grabar') setConCamara(true)
        origenFlotanteRef.current = null
        await avisarErrorFlotante(e)
        return
      } finally {
        if (aperturaFlotanteEnCursoRef.current === apertura) aperturaFlotanteEnCursoRef.current = null
        terminarApertura()
      }
    }
    setEstadoToma('leyendo')
    setControlesVisibles(false)
    // -tarea 91- Si la toma no logra empezar, vuelve a LISTO: antes quedaba en LEYENDO sin cuenta ni
    // motor, y ahora además con la orientación fija. Volver a LISTO la suelta -el efecto de
    // tomaAndando-. Lo que alcanzó a arrancar se apaga como al Parar.
    try {
      await handleStart()
    } catch (e) {
      console.warn('[App] la toma no pudo empezar:', e)
      cancelarCuentaRegresiva()
      setEstadoToma('listo')
    }
    } finally {
      // -momento heroe, 18-12-2026- Fin del arranque, haya empezado la toma o no.
      if (arrancoAqui) {
        arranquesEnCursoRef.current = Math.max(0, arranquesEnCursoRef.current - 1)
        if (arranquesEnCursoRef.current === 0) setArrancandoToma(false)
      }
      if (Capacitor.isNativePlatform()) {
        // Antes: también se limpiaba intencionFlotanteRef aquí, y el aviso de límite o el
        // diálogo del micrófono dejaban el siguiente intento sin ventana.
        entrandoFlotanteRef.current = false
      }
    }
  }

  async function avisarErrorFlotante(error: unknown) {
    if (!(Capacitor.isNativePlatform())) return
    const e = error as { code?: string; message?: string }
    if (e?.code === 'SIN_ACCESIBILIDAD') {
      console.info('SigoFlotante', 'hoja de accesibilidad mostrada')
      // Antes -08-11-2026-: setHojaFlotante('accesibilidad')
      setHojaFlotante(h => siguienteHojaFlotante(h, { tipo: 'empezar', accesibilidad: false }))
    } else mostrarAviso(e?.message || String(error))
  }

  function soltarIntencionFlotante() {
    intencionFlotanteRef.current = null
  }

  async function abrirHojaFlotante() {
    if (!(Capacitor.isNativePlatform()) || !oyenteFlotanteListo || estadoToma !== 'listo') return
    try {
      const prefs = await VentanaDePrueba.preferencias()
      setTransparenciaFlotante(limitarTransparencia(prefs.transparencia ?? 0))
      setFontSizeFlotante(limitarTamanoLetra(prefs.fontSize ?? fontSize, PASOS_LETRA))
      if (typeof prefs.anchoVentana === 'number' && prefs.anchoVentana > 0) setAnchoBandaFlotante(prefs.anchoVentana)
      const estado = await VentanaDePrueba.estado()
      // Antes -08-11-2026-: if (estado.accesibilidad) setHojaFlotante('preparacion') y, si no, 'accesibilidad'.
      if (!estado.accesibilidad) console.info('SigoFlotante', 'hoja de accesibilidad mostrada')
      setHojaFlotante(h => siguienteHojaFlotante(h, { tipo: 'empezar', accesibilidad: estado.accesibilidad }))
    } catch (e) {
      await avisarErrorFlotante(e)
    }
  }

  async function irAActivarAccesibilidad() {
    // Antes -08-11-2026-: console.info('SigoFlotante', 'Ir a activarlo'), sin marcar la espera.
    console.info('SigoFlotante', 'Abrir Accesibilidad')
    setHojaFlotante(h => siguienteHojaFlotante(h, { tipo: 'abrirAjustes' }))
    try {
      const r = await VentanaDePrueba.abrirAjustesAccesibilidad()
      // Antes -hasta el 12-12-2026-: console.info('SigoFlotante', `página abierta=${r.pagina}`), sin paginaNegada.
      // Razón -encargo 1 de Duet, Xiaomi-: si Android negó la página del servicio, el aviso dice dónde está el interruptor.
      console.info('SigoFlotante', `página abierta=${r.pagina} paginaNegada=${r.paginaNegada === true}`)
      setHojaFlotante(h => siguienteHojaFlotante(h, { tipo: 'ajustesAbiertos', paginaNegada: r.paginaNegada === true }))
    } catch (e) {
      await avisarErrorFlotante(e)
    }
  }

  function ahoraNoAccesibilidad() {
    console.info('SigoFlotante', 'Ahora no')
    // Antes -08-11-2026-: setHojaFlotante(null)
    // Antes -9-nov-2026-: setHojaFlotante(h => siguienteHojaFlotante(h, { tipo: 'desistir' }))
    desistirDeHojaFlotante()
  }

  // CERRAR LA PREPARACIÓN CANCELA LA APERTURA PENDIENTE -9-nov-2026, orden t160u, punto 1-. Desde Grabar, Empezar
  // espera el cierre de la cámara con la hoja a la vista; si la persona la cerraba -tocar fuera, «Ahora no»- la hoja
  // se iba pero el cierre, al confirmarse, abría la ventana igual. Ahora cerrar la hoja invalida ese intento. Si el
  // cierre de la cámara sigue pendiente, al terminar vuelve la vista previa -ver esperarCierreParaFlotante-.
  function desistirDeHojaFlotante() {
    if (intentoEnEsperaFlotanteRef.current !== null) {
      console.info('SigoFlotante', `preparación cerrada: se cancela la apertura pendiente intento=${intentoEnEsperaFlotanteRef.current}`)
      intentoEnEsperaFlotanteRef.current = null
      intentoApagadoFlotanteRef.current++
      soltarIntencionFlotante()
      // -9-nov-2026, segunda vuelta- Desde Grabar con la cámara ya cerrada -se salió de Grabar para abrir la ventana y
      // se esperaba la voz o el micrófono-: se vuelve al LISTO de Grabar, y el efecto de la cámara la enciende.
      if (origenFlotanteRef.current === 'grabar' && !conCamara) setConCamara(true)
      origenFlotanteRef.current = null
    }
    setHojaFlotante(h => siguienteHojaFlotante(h, { tipo: 'desistir' }))
  }

  // El cierre de la cámara para la ventana, uno solo aunque haya varios Empezar: el segundo espera el mismo. Al
  // terminar, si ningún intento lo espera -se canceló- y la persona sigue en el LISTO de Grabar, vuelve la vista
  // previa. Corre una vez por cierre, antes que los intentos que lo esperan: ve el intento vivo sin soltar todavía.
  function esperarCierreParaFlotante(): Promise<{ cerrada: boolean; fallo: unknown }> {
    if (cierreCamaraFlotanteRef.current) {
      console.info('SigoFlotante', 'desde Grabar: el cierre de la cámara ya está pedido; se espera el mismo')
      return cierreCamaraFlotanteRef.current
    }
    const cierre = (async () => {
      try {
        const cerrada = (await apagarCamara({ conservarSiFalla: true })) === true
        return { cerrada, fallo: cerrada ? null : new Error(errorDelUltimoApagado() || t('camaraSigueEncendida')) }
      } catch (e) {
        return { cerrada: false, fallo: e as unknown }
      }
    })()
    cierreCamaraFlotanteRef.current = cierre
    void cierre.then(({ cerrada }) => {
      if (cierreCamaraFlotanteRef.current === cierre) cierreCamaraFlotanteRef.current = null
      if (intentoEnEsperaFlotanteRef.current !== null) return
      setCamaraActiva(camaraEncendida())
      if (cerrada && enListoDeGrabarRef.current) {
        console.info('SigoFlotante', 'desde Grabar: apertura cancelada con la cámara ya cerrada; vuelve la vista previa')
        setReencenderCamara(n => n + 1)
      }
    })
    return cierre
  }

  async function empezarDesdeHojaFlotante() {
    // EL INTENTO NACE CON EL TOQUE -9-nov-2026, orden t160u, punto 1-. Antes el número se asignaba recién al apagar la
    // cámara, después de guardarPreferencias, y desde Leer no había número: cerrar la hoja durante el guardado -o
    // durante la voz- dejaba la intención vigente y la ventana se abría igual. Ahora el intento se anota aquí, antes de
    // la primera espera; desistirDeHojaFlotante lo invalida, y se comprueba antes de apagar la cámara -aquí- y antes
    // de abrir la ventana -handleEmpezarDesdeListo-.
    const intento = ++intentoApagadoFlotanteRef.current
    intentoEnEsperaFlotanteRef.current = intento
    intencionFlotanteRef.current = { servicio: true, ventana: true }
    try {
      await VentanaDePrueba.guardarPreferencias({
        transparencia: transparenciaFlotante,
        fontSize: fontSizeFlotante
      })
    } catch (e) {
      console.warn('SigoFlotante', 'no se pudieron guardar preferencias', e)
    }
    if (intento !== intentoApagadoFlotanteRef.current) {
      console.info('SigoFlotante', `preferencias guardadas para el intento ${intento}, ya cancelado: no se sigue`)
      return
    }
    // -09-11-2026- Desde Grabar: primero la cámara y su vista previa se apagan por el camino de salir de Grabar
    // -conCamara en false, el efecto de la cámara-, y con eso Empezar sigue como en Leer -ver el efecto de abajo-.
    // Antes -9-nov-2026-:
    // if (conCamara) {
    //   origenFlotanteRef.current = 'grabar'
    //   console.info('SigoFlotante', 'desde Grabar: se apaga la cámara antes de abrir la ventana')
    //   setConCamara(false)
    //   setEmpezarFlotanteSinCamara(true)
    //   return
    // }
    // Motivo -orden «Tres correcciones», fallo 1-: el efecto de la cámara llamaba a apagarCamara() sin esperarla y
    // enseguida setCamaraActiva(false), así que la ventana se abría con CameraPreview.stop() pendiente -la prueba 3
    // con un cierre de 750 ms dio la cámara encendida al abrir-. Ahora se apaga aquí y se ESPERA la confirmación:
    // solo con la cámara cerrada se sale de Grabar -conCamara en false; el efecto ya la ve apagada y no pide otro
    // cierre- y el efecto de abajo abre la ventana. Si el cierre falla, Grabar queda como estaba, con su cámara
    // -conservarSiFalla-, sin toma y sin intención flotante, y el fallo se dice con el aviso de la ventana.
    if (conCamara) {
      // Antes -9-nov-2026, orden t160u, punto 1-:
      // if (apagandoParaFlotanteRef.current) {
      //   console.info('SigoFlotante', 'desde Grabar: el cierre de la cámara ya está pedido')
      //   return
      // }
      // apagandoParaFlotanteRef.current = true
      // const intento = ++intentoApagadoFlotanteRef.current
      // origenFlotanteRef.current = 'grabar'
      // console.info('SigoFlotante', 'desde Grabar: se apaga la cámara y se espera su cierre antes de abrir la ventana')
      // let cerrada = false
      // let fallo: unknown = null
      // try {
      //   cerrada = (await apagarCamara({ conservarSiFalla: true })) === true
      //   if (!cerrada) fallo = new Error(errorDelUltimoApagado() || t('camaraSigueEncendida'))
      // } catch (e) {
      //   fallo = e
      // } finally {
      //   apagandoParaFlotanteRef.current = false
      // }
      // Razón: ver cierreCamaraFlotanteRef y desistirDeHojaFlotante.
      // Antes -9-nov-2026, orden t160u, punto 1, segunda vuelta-:
      // const intento = ++intentoApagadoFlotanteRef.current
      // intentoEnEsperaFlotanteRef.current = intento
      // Razón: el intento ya nace con el toque, arriba, antes de guardarPreferencias.
      origenFlotanteRef.current = 'grabar'
      console.info('SigoFlotante', `desde Grabar: se apaga la cámara y se espera su cierre antes de abrir la ventana intento=${intento}`)
      const { cerrada, fallo } = await esperarCierreParaFlotante()
      // Antes -9-nov-2026, orden t160u, punto 1, segunda vuelta-:
      // if (intentoEnEsperaFlotanteRef.current === intento) intentoEnEsperaFlotanteRef.current = null
      // Razón: el intento sigue esperando hasta abrir la ventana -la voz, el micrófono-: se suelta al abrir, o aquí
      // abajo si la cámara no se cerró.
      if (intento !== intentoApagadoFlotanteRef.current) {
        console.info('SigoFlotante', `desde Grabar: cierre de la cámara ${cerrada ? 'hecho' : 'fallido'} después de salir; no se abre`)
        return
      }
      if (!cerrada) {
        console.warn('SigoFlotante', 'desde Grabar: la cámara no se cerró; la ventana no se abre', fallo)
        intentoEnEsperaFlotanteRef.current = null
        soltarIntencionFlotante()
        origenFlotanteRef.current = null
        setCamaraActiva(camaraEncendida())
        // Antes -9-nov-2026, orden t160u, punto 5-: await avisarErrorFlotante(fallo)
        // Razón: a la persona le llegaba el mensaje técnico de CameraPreview.stop(). Ahora un texto que dice qué pasó y
        // que Empezar lo reintenta; el detalle técnico queda en el registro -la línea de arriba y esta-.
        console.info('SigoFlotante', `cámara no apagada, detalle: ${fallo instanceof Error ? fallo.message : String(fallo)}`)
        mostrarAviso(t('avisoCamaraNoSeApago'))
        return
      }
      setCamaraActiva(false)
      setConCamara(false)
      setEmpezarFlotanteSinCamara(true)
      return
    }
    origenFlotanteRef.current = 'leer'
    await handleEmpezarDesdeListo()
  }

  useEffect(() => {
    if (!empezarFlotanteSinCamara || conCamara || camaraActiva) return
    setEmpezarFlotanteSinCamara(false)
    void handleEmpezarDesdeListo()
  // handleEmpezarDesdeListo se lee fresco: ya con conCamara en false.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empezarFlotanteSinCamara, conCamara, camaraActiva])

  // -portada y editor, 16-12-2026- LEER EN VOZ ALTA, DIRECTO, LA PRIMERA VEZ. handleLeerDirecto entra a la lectura
  // como siempre y deja pedido el arranque; aquí, ya en LISTO, se arranca con handleEmpezarDesdeListo leído fresco
  // -el mismo camino que el botón de empezar del dock: el aviso del límite gratis si toca, el micrófono se pide
  // ahí y, si se niega, sale el diálogo de siempre-. Los ajustes son los de siempre: voz, la letra guardada y sin
  // ventana flotante. Mismo patrón que empezarFlotanteSinCamara, arriba.
  useEffect(() => {
    if (!empezarDirectoPendiente || vista !== 'lectura' || estadoToma !== 'listo') return
    setEmpezarDirectoPendiente(false)
    void handleEmpezarDesdeListo()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empezarDirectoPendiente, vista, estadoToma])

  // Con la X desde Grabar, la cámara vuelve al volver Sigo al frente.
  useEffect(() => {
    if (!(Capacitor.isNativePlatform())) return
    const sub: any = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive || !grabarAlVolverAlFrenteRef.current) return
      grabarAlVolverAlFrenteRef.current = false
      setConCamara(true)
    })
    return () => { void Promise.resolve(sub).then((h: any) => h?.remove?.()) }
  }, [])

  async function volverDesdeFlotante(token: number | undefined) {
    const destino = tokenAlVolver(token, totalTokens)
    console.info('SigoFlotante', `volver token=${destino}`)
    cancelarCuentaRegresiva()
    setTInicioLecturaMs(null)
    ponerEstadoPausa({ tipo: 'grabando' })
    try { await stop() } catch (e) { console.warn('SigoFlotante', 'stop al volver', e) }
    try { await detenerGrabacion() } catch {}
    try { await soltarWakeLock() } catch {}
    reiniciarEn(destino)
    setEstadoToma('listo')
    setControlesVisibles(false)
    setFaseLimiteVoz(null)
    setVentanaFlotanteAbierta(false)
    // -09-11-2026- Al LISTO del que se entró: desde Grabar vuelve la cámara.
    if (origenFlotanteRef.current === 'grabar') setConCamara(true)
    origenFlotanteRef.current = null
  }

  // LA VUELTA A SIGO, CON EL ESTADO DE ANDROID -09-11-2026-. La página de Sigo pudo dormir toda la lectura: lo que
  // pasó -la pausa, los segundos, el límite, la palabra- lo sabe Android. Sigo queda en LISTO en la palabra y, si se
  // llegó al límite, abre la oferta como al límite de Leer.
  async function volverConEstadoDeAndroid(tokenAccion: number | undefined) {
    let estadoAndroid: EstadoSesionFlotante | null = null
    try { estadoAndroid = await VentanaDePrueba.estadoSesion() } catch (e) { console.warn('SigoFlotante', 'estadoSesion falló', e) }
    const token = estadoAndroid?.hay && typeof estadoAndroid.token === 'number' && estadoAndroid.token >= 0
      ? estadoAndroid.token
      : tokenAccion
    console.info('SigoFlotante', `estado de Android enPausa=${estadoAndroid?.enPausa} leidosSeg=${estadoAndroid?.leidosSeg} límite=${estadoAndroid?.llegoAlLimite} token=${token}`)
    await volverDesdeFlotante(token)
    if (estadoAndroid?.hay && estadoAndroid.llegoAlLimite) {
      const lugar = decidirOfertaAlLimite('lectura', false)
      if (lugar) await abrirOferta(lugar)
    }
  }

  // -24-11-2026, donde-lees-mide- Se quitó el botón «Cerrar la ventana» del panel de Sigo -flotante-panel-sigo-:
  // Javier, se presta a confusión. Para salir de la ventana flotante quedan su «×» y «Volver a Sigo», y esta
  // función quedó sin uso. Antes:
  // async function cerrarVentanaDesdeSigo() {
  //   const token = tokenAlVolver(motorAvance?.leerEstado().posicion ?? 0, totalTokens)
  //   sesionFlotanteRef.current = null
  //   try { await VentanaDePrueba.cerrar() } catch (e) { console.warn('SigoFlotante', 'cerrar desde Sigo', e) }
  //   await volverDesdeFlotante(token)
  // }

  function handleVolverDesdeListo() {
    hapticaToqueMedio()
    // -9-nov-2026- Si la ventana esperaba el cierre de la cámara de Grabar, ya no se abre al confirmarse.
    intentoApagadoFlotanteRef.current++
    // -9-nov-2026, orden t160u, punto 1- Y nadie la espera: al salir de Grabar la vista previa no vuelve.
    intentoEnEsperaFlotanteRef.current = null
    // Si la voz en inglés se estaba bajando, sigue bajando -Play la termina igual y queda para la
    // próxima-, pero la lectura ya no parte sola al terminar -tarea 84, D3-.
    intentoVozRef.current++
    setDescargaVoz(null)
    setConCamara(false)
    setEstadoToma('listo')
    setVista(origenLecturaRef.current)
    // -orden 2, punto 8- Al volver a la portada después de leer o grabar.
    if (origenLecturaRef.current === 'biblioteca' && pendienteAvisosPortadaRef.current) {
      pendienteAvisosPortadaRef.current = false
      mostrarAvisosDePortada()
    }
  }

  function mostrarAvisosDePortada() {
    if (!huboTomaRef.current) return
    const fin = tocaAvisoFinPrueba()
    if (fin) {
      marcarAvisoFinPrueba(fin.vence)
      const fecha = fechaPruebaEnIdioma(fin.vence, idiomaApp())
      mostrarAviso(t('avisoFinPrueba', { fecha }), { duracionMs: 6000 })
      return
    }
    if (tocaAvisoSinConexion()) {
      marcarAvisoSinConexionHoy()
      mostrarAviso(t('sinConexionVerificar'), { duracionMs: 6000 })
    }
  }
  // -orden 2, punto 8- Avisos de portada al llegar a la biblioteca después de una toma.
  useEffect(() => {
    if (vista !== 'biblioteca' || !pendienteAvisosPortadaRef.current) return
    pendienteAvisosPortadaRef.current = false
    mostrarAvisosDePortada()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vista])


  async function handleLeerDirecto(id: string, rect?: DOMRect) {
    try {
      const g = await repoRef.current.abrir(id)
      if (g) {
        setGuionActual(g)
        // -portada y editor, 16-12-2026- La primera vez, «Leer en voz alta» va directo a leer con voz: se entra a
        // la lectura como siempre y se pide el arranque -efecto de empezarDirectoPendiente-. Desde la primera toma,
        // el dock de LISTO como siempre -decidirEntradaLeer-. Antes: solo await handleEntrarLectura(...).
        const directo = decidirEntradaLeer(primeraVez) === 'directo'
        await handleEntrarLectura('biblioteca', rect, false)
        if (directo) setEmpezarDirectoPendiente(true)
      }
    } catch (e) {
      console.warn('[App] Error al abrir directo para lectura:', e)
    }
  }

  async function handleGrabarDirecto(id: string, rect?: DOMRect) {
    try {
      const g = await repoRef.current.abrir(id)
      if (g) {
        setGuionActual(g)
        await handleEntrarLectura('biblioteca', rect, true)
      }
    } catch (e) {
      console.warn('[App] Error al abrir directo para grabar:', e)
    }
  }

  function handleLetraMenos() {
    const idx = PASOS_LETRA.indexOf(fontSize)
    if (idx > 0) {
      setFontSize(PASOS_LETRA[idx - 1])
    } else if (idx === 0) {
      hapticaToqueSuave()
    } else if (idx === -1) {
      const menor = PASOS_LETRA.slice().reverse().find((p) => p < fontSize)
      if (menor !== undefined) setFontSize(menor)
      else {
        setFontSize(PASOS_LETRA[0])
        hapticaToqueSuave()
      }
    }
  }

  function handleLetraMas() {
    const idx = PASOS_LETRA.indexOf(fontSize)
    if (idx >= 0 && idx < PASOS_LETRA.length - 1) {
      setFontSize(PASOS_LETRA[idx + 1])
    } else if (idx === PASOS_LETRA.length - 1) {
      hapticaToqueSuave()
    } else if (idx === -1) {
      const mayor = PASOS_LETRA.find((p) => p > fontSize)
      if (mayor !== undefined) setFontSize(mayor)
      else {
        setFontSize(PASOS_LETRA[PASOS_LETRA.length - 1])
        hapticaToqueSuave()
      }
    }
  }

  function handleElegirLetra(n: number) {
    if (!PASOS_LETRA.includes(n) || n === fontSize) return
    hapticaSeleccion()
    setFontSize(n)
  }

  function handleAbrirAjustes(origen: 'portada' | 'editor' | 'leer' | 'grabar' = 'portada') {
    hapticaToqueSuave()
    setOrigenAjustes(origen)
    setAjustesAbiertos(true)
  }

  // LOS AJUSTES DE LECTURA Y PANTALLA, ARMADOS UNA VEZ -ajustes de pantallas, 10-10-2026-. Los reciben
  // PantallaAjustes y el panel de Ajustes de la toma del dock de LISTO -TeleprompterView, DockListo-:
  // un cambio hecho en uno es el mismo ajuste que en el otro, con la misma vibración.
  const ajustesLectura: AjustesLectura = {
    fontSize,
    onElegirLetra: handleElegirLetra,
    tipoFuente,
    setTipoFuente: (v) => {
      hapticaSeleccion()
      setTipoFuente(v)
    },
    columnaAngosta,
    marginPercent,
    setColumnaAngosta,
    setMarginPercent,
    colorFondo,
    colorLetra,
    setColorFondo,
    setColorLetra,
    mirror,
    setMirror: (v) => {
      hapticaSeleccion()
      setMirror(v)
    },
    mostrarTiempo,
    setMostrarTiempo: (v) => {
      hapticaSeleccion()
      setMostrarTiempo(v)
    }
  }

  // LA CALIDAD Y EL ESPACIO DE LA TOMA, ARMADOS UNA VEZ -ajustes de pantallas, cuarta vuelta, 10-10-2026-.
  // Los reciben TeleprompterView -fichas y dock- y el panel de Ajustes que abre la ficha Más.
  const setCalidadVideoToma = (q: string) => {
    hapticaSeleccion()
    setCalidadVideo(q)
    fijarCalidadVideo(q)
  }

  const handleSetEstabilizar = (v: boolean) => {
    hapticaSeleccion()
    setEstabilizar(v)
    if (vista === 'lectura' && conCamara && estadoToma === 'listo') {
      void encenderCamara(ladoCamara, { fondoToma, recuadroX, recuadroY, estabilizar: v }).then(() => {
        setCamaraActiva(camaraEncendida())
      })
    }
  }
  const minutosDisponiblesToma =
    bytesLibres !== null
      ? calcularMinutosDisponibles(bytesLibres, calidadVideo, grabaciones)
      : null

  async function persistirResumenToma(resumen: ResumenGrabacion | null) {
    if (!resumen) return
    try {
      await repoGrabacionesRef.current.guardar(resumen)
      setGrabaciones(await repoGrabacionesRef.current.listar())
    } catch (e) {
      console.warn('[App] no se pudo guardar el indice de la toma:', e)
    }
    if (resumen.errorMudo) {
      mostrarAviso(t('avisoErrorMudo'))
    } else if (resumen.avisoMudo) {
      mostrarAviso(t('avisoMudo'))
    }
  }

  async function cortarTomaSiHay(incompleta = false): Promise<ResumenGrabacion | null> {
    if (!tomaEnCurso() && !grabandoVideoRef.current) return null
    // -estilos y filtros, parte 3- La toma pedida en el «1» que se está descartando no se guarda por ningún camino:
    // la corta y la borra descartarTomaAdelantada.
    const enCurso = idTomaEnCurso()
    if (enCurso && idsDescartandoRef.current.has(enCurso)) return null
    try {
      const resumen = await cortarTomaVideo({ incompleta })
      await persistirResumenToma(resumen)
      return resumen
    } catch (e) {
      console.warn('[App] error al cortar la toma:', e)
      return null
    } finally {
      grabandoVideoRef.current = false
      setGrabandoVideo(false)
    }
  }

  // Descartar es parar y borrar. El archivo ya esta en disco cuando se
  // pausa -el grabador escribe mientras graba, no al final-, asi que no
  // existe un camino de "nunca escribirlo". Se corta igual que en
  // handleStop y recien despues se borra del disco y del indice.
  // A diferencia de handleStop, NO se abre el visor.
  async function handleDescartarToma(): Promise<void> {
    cancelarCuentaRegresiva()
    setTInicioLecturaMs(null)
    // -tarea 88- Antes: setEnPausa(false).
    ponerEstadoPausa({ tipo: 'grabando' })
    const resumen = await cortarTomaSiHay(false)
    await stop()
    await detenerGrabacion()
    await soltarWakeLock()
    // -tarea 89, cuarta vuelta-: descartar también termina la toma -ver handleStop-.
    reiniciarEn(0)
    setEstadoToma('listo')
    setControlesVisibles(false)
    if (resumen) {
      try {
        await borrarGrabacionEnDisco(resumen)
        await repoGrabacionesRef.current.borrar(resumen.id)
        setGrabaciones(await repoGrabacionesRef.current.listar())
      } catch (e) {
        console.warn('[App] no se pudo descartar la toma:', e)
      }
    }
    mostrarAviso(t('tomaDescartada'))
  }

  // -avisos de guardado, B, 22-12-2026- «VIDEO GUARDADO». Lo que dura se decide al aparecer -fuente: los avisos de
  // Android, 4 s el corto y 10 s el largo, SnackbarHost de Material 3-: con el visor abierto en esa toma, 4 s y sin
  // botón -Compartir ya está abajo-; con el visor cerrado y en la portada, 10 s y con Compartir; en cualquier otra
  // pantalla, o con otra toma abierta, 4 s sin botón. Todo se lee de referencias: llega desde el visor, que puede estar
  // cerrado y tener la flecha de un render viejo. Si llega otro aviso, lo reemplaza como siempre -useAviso-.
  // -tres videos sin marca, 25-12-2026- Con la cuenta de videos sin marca -cuenta.quedan-, que va siempre. Lo que dura:
  // 10 s si lleva botón -Compartir en la portada, o «Ver Sigo+» con el último y la pantalla de esa toma abierta-; 6 s
  // con la cuenta y sin botón; 4 s sin cuenta ni botón. Antes:
  // function avisarVideoGuardado() {
  //   ...lo mismo, con duracionMs: compartible ? MS_AVISO_LARGO : MS_AVISO_CORTO, y guardado sin quedan
  function avisarVideoGuardado(cuenta?: { quedan: number }) {
    const copia = ultimaCopiaGuardadaRef.current
    const abierta = grabacionAbiertaRef.current
    const enEsaToma = !!copia && !!abierta && abierta.id === copia.id
    const enPortada = !abierta && vistaRef.current === 'biblioteca' && !ajustesAbiertosRef.current
    const compartible = !enEsaToma && enPortada && !!copia
    const quedan = cuenta ? cuenta.quedan : null
    const conVerSigo = quedan === 0 && enEsaToma
    mostrarAviso(t('galeriaGuardada'), {
      duracionMs: msVideoGuardado({ conBoton: compartible || conVerSigo, conCuenta: quedan !== null }),
      guardado: { idToma: copia ? copia.id : null, uri: copia ? copia.uri : null, compartible, quedan }
    })
  }
  // Dónde va mientras está: se mira en cada render.
  function formaVideoGuardado(): 'visor' | 'portada' | 'comun' {
    const g = avisoInfo?.guardado
    if (!g) return 'comun'
    if (g.idToma && grabacionAbierta && grabacionAbierta.id === g.idToma) return 'visor'
    if (g.compartible && !grabacionAbierta && vista === 'biblioteca' && !ajustesAbiertos) return 'portada'
    return 'comun'
  }
  // EL COMPARTIR DEL AVISO -B4-: el menú de compartir de Android con la copia recién guardada -la de la galería, no el
  // archivo de la grabación, que el guardado ya borró-. Si falla, lo mismo que el Compartir del visor -handleCompartir
  // en ReproductorGrabacion-: si la copia ya no existe, la toma se quita sin aviso; si no, «No se pudo compartir».
  async function compartirCopiaGuardada(g: { idToma: string | null; uri: string | null }) {
    if (!g.uri) {
      console.warn('[aviso guardado]', 'Compartir sin copia guardada: no hay qué compartir')
      mostrarAviso(t('noSeCompartio'))
      return
    }
    try {
      await compartirDeGaleria(g.uri)
      // -tres videos sin marca, 25-12-2026- El menú de Android se abrió -no se sabe si después se envió-.
      registrarVideoCompartido('aviso')
    } catch (e: any) {
      if (String(e?.message || e).includes('no existe') && g.idToma) await quitarToma(g.idToma)
      else mostrarAviso(t('noSeCompartio'))
    }
  }
  // Quitar una toma de la lista y del disco -lo que hacía el onBorrar del visor, que ahora lo usa también el aviso-.
  async function quitarToma(id: string) {
    const actual = grabaciones.find((g) => g.id === id) || grabacionAbierta
    try {
      if (actual) await borrarGrabacionEnDisco(actual)
      await repoGrabacionesRef.current.borrar(id)
      setGrabaciones(await repoGrabacionesRef.current.listar())
    } catch (e) {
      console.warn('[App] no se pudo borrar la toma:', e)
    }
    setGrabacionAbierta(null)
  }

  // EL AVISO AL PARAR SIN VIDEO -28-09-2026-. Decia "Grabado: 1:29" tambien al parar una
  // LECTURA, donde no se grabo nada -visto en el moto g86 de Javier-. Leer dice cuanto se leyo;
  // "Grabado" queda para una toma que no llego al reproductor. Era el mismo bloque copiado en
  // Salir y en Parar: ahora vive aca.
  function avisarFinDeToma(duracionMs: number | null) {
    // -estilos y filtros, 24-12-2026- Parar en la cuenta, con cámara: la toma no partió y no se grabó nada. Sin duración es
    // eso -tInicioLecturaMs se pone al terminar la cuenta-. Antes decía «Grabado».
    if (conCamara && duracionMs === null) return
    // -como las mejores, bloque 0, 21-12-2026- En lectura, la tarjeta o la línea del cierre toman el lugar de este
    // aviso. Antes: el aviso salía siempre.
    if (cierreDijoFinRef.current) {
      cierreDijoFinRef.current = false
      return
    }
    // -tarea 88- Con cámara, la duración FINAL: sin lo pausado. Leer sigue como hoy.
    if (conCamara && duracionMs !== null) duracionMs = Math.max(0, duracionMs - msPausadoAhora())
    if (duracionMs !== null && duracionMs > 0) {
      const totalSeg = Math.floor(duracionMs / 1000)
      const mins = Math.floor(totalSeg / 60)
      const segs = String(totalSeg % 60).padStart(2, '0')
      mostrarAviso(t(conCamara ? 'grabadoDuracion' : 'lecturaDuracion', { duracion: `${mins}:${segs}` }))
    } else {
      mostrarAviso(t(conCamara ? 'grabado' : 'lecturaTerminada'))
    }
  }

  // -como las mejores, bloque 0, 21-12-2026- LAS ACCIONES DE LA TARJETA DEL CIERRE. Cada una registra cierre_accion y
  // cierra la tarjeta: queda el panel de LISTO como siempre.
  function cerrarCierre(accion: 'cerrar' | 'escribir' | 'grabar' | 'probar') {
    if (cierreLectura?.forma === 'tarjeta') void registrar('cierre_accion', { tipo: 'lectura', accion })
    setCierreLectura(null)
  }
  function alEscribirDesdeCierre() {
    cerrarCierre('escribir')
    // De LISTO a la portada y de ahí al guion nuevo, por los mismos caminos de siempre -apagan la cámara y la voz-.
    handleVolverDesdeListo()
    void handleCrearNuevoGuion()
  }
  function alGrabarDesdeCierre() {
    cerrarCierre('grabar')
    // El LISTO de Grabar con el mismo guion: el mismo camino de la portada.
    void handleEntrarLectura(origenLecturaRef.current, undefined, true)
  }
  function alProbarDesdeCierre() {
    cerrarCierre('probar')
    void abrirOferta('cierre')
  }
  // El cierre de la grabación vive lo que vive su visor abierto.
  useEffect(() => {
    if (!grabacionAbierta) setCierreGrabacion(null)
  }, [grabacionAbierta])
  // La tarjeta y la línea se van cuando empieza otra toma o se sale de la lectura.
  useEffect(() => {
    if (vista !== 'lectura' || estadoToma !== 'listo' || cuentaRegresiva !== null) setCierreLectura(null)
  }, [vista, estadoToma, cuentaRegresiva])

  // -parar-largo- undefined: el toque se ignoró porque la toma se está guardando -guardandoToma, la
  // guarda única de cortarTomaVideo-. Quien llama no avisa nada. Antes: Promise<ResumenGrabacion | null>.
  async function handleStop(): Promise<ResumenGrabacion | null | undefined> {
    if (guardandoToma()) return undefined
    // -estilos y filtros, parte 3- Parar en la cuenta, con la grabación pedida en el «1», no guarda nada: no se dice
    // «Guardando la toma…». Antes: const conToma = tomaEnCurso()
    const conToma = tomaEnCurso() && !tomaAdelantadaRef.current && !idsDescartandoRef.current.has(idTomaEnCurso() || '')
    if (conToma) setGuardandoTomaVisible(true)
    try {
      return await handleStopUnaVez()
    } finally {
      if (conToma) setGuardandoTomaVisible(false)
    }
  }

  async function handleStopUnaVez(): Promise<ResumenGrabacion | null> {
    // -como las mejores, bloque 0, 21-12-2026- Lo que el cierre necesita se lee ANTES de que algo cambie: la duración
    // sin lo pausado -antes de volver a 'grabando'-, la posición del lector -antes de reiniciarEn(0)- y las señales
    // de uso previo -antes de toma_terminada y de sigo_toma_hecha, que esta misma toma escribe-.
    const duracionCierreMs = tInicioLecturaMs !== null ? Math.max(0, performance.now() - tInicioLecturaMs - msPausadoAhora()) : 0
    const posicionCierre = motorAvance?.leerEstado().posicion ?? 0
    const huboTomaAntes = huboTomaGuardada()
    const grabacionesAntes = grabaciones.length
    // -analytics-embudo- Se lee antes de cortar y se baja: un segundo Parar no cuenta la misma toma dos veces.
    const tomaPartio = tomaPartioRef.current
    tomaPartioRef.current = false
    cancelarCuentaRegresiva()
    setTInicioLecturaMs(null)
    // -tarea 88- Antes: setEnPausa(false).
    ponerEstadoPausa({ tipo: 'grabando' })
    // Antes: const resumen = await cortarTomaSiHay(false).
    let resumen = await cortarTomaSiHay(false)
    // -analytics-embudo- La toma de menos de 1 s que se borra aquí no cuenta como terminada.
    let tomaCortaBorrada = false
    // -tarea 88, punto 9- Si después de cortar lo pausado queda menos de 1 s, la toma se trata como hoy
    // se trata una toma sin video: no se abre el visor, se borra del disco y del índice, y el que llamó
    // muestra el aviso de fin de siempre. Sin mensajes nuevos.
    if (resumen && resumen.pausas && resumen.pausas.length > 0 && duracionVisible(resumen) < MS_MINIMO_QUE_QUEDA) {
      console.info('Sigo88', `toma sin video: quedan ${duracionVisible(resumen)} ms de ${resumen.duracionMs}`)
      try {
        await borrarGrabacionEnDisco(resumen)
        await repoGrabacionesRef.current.borrar(resumen.id)
        setGrabaciones(await repoGrabacionesRef.current.listar())
      } catch (e) {
        console.warn('[App] no se pudo borrar la toma sin video:', e)
      }
      resumen = null
      tomaCortaBorrada = true
    }
    // -analytics-embudo, 30-11-2026- toma_terminada: solo si la toma partió -pasada la cuenta-, el corte por límite
    // gratis sí cuenta y la de menos de 1 s que se borró no. Sin await: no retrasa el cierre de la toma.
    // -te-ayudo-a-empezar, 21-12-2026- Y si el guion salió de «¿Te ayudo a empezar?» -Guion.plantilla-. Antes:
    // registrarTomaTerminada({ partio: tomaPartio, cortaBorrada: tomaCortaBorrada, conCamara })
    // -tres videos sin marca, 25-12-2026- Con lo que duró, sin pausas -duracionCierreMs, arriba-. Antes:
    // registrarTomaTerminada({ partio: tomaPartio, cortaBorrada: tomaCortaBorrada, conCamara, deLaAyuda: !!guionActualRef.current?.plantilla })
    registrarTomaTerminada({ partio: tomaPartio, cortaBorrada: tomaCortaBorrada, conCamara, deLaAyuda: !!guionActualRef.current?.plantilla, duracionMs: duracionCierreMs })
    // -portada y editor, 16-12-2026- La marca propia de la primera toma -sigo_toma_hecha-, con la misma regla del
    // evento: desde aquí la portada deja de ser la de primera vez. Se escribe aunque Analytics esté apagado.
    const tipoTerminada = decidirTomaTerminada({ partio: tomaPartio, cortaBorrada: tomaCortaBorrada, conCamara })
    // Antes: if (decidirTomaTerminada({ partio: tomaPartio, cortaBorrada: tomaCortaBorrada, conCamara }) !== null) {
    if (tipoTerminada !== null) {
      marcarTomaHecha()
      setTomaGuardada(true)
    }
    // -como las mejores, bloque 0, 21-12-2026- EL CIERRE. Con la misma regla de toma_terminada: una toma que no partió
    // o una grabación de menos de 1 s que se borró no tiene cierre. La marca de la «primera» se escribe al decidir:
    // sale una sola vez aunque se cierre sin tocar nada.
    if (tipoTerminada !== null) {
      const forma = decidirCierre({ tipo: tipoTerminada, ...marcasDeCierre(tipoTerminada), huboTomaAntes, grabacionesAntes })
      let datos: DatosCierre = { palabras: 0, fraccion: 0, extracto: '' }
      try {
        const g = guionParaSeguidor
        datos = datosDelCierre(tokenizarGuion(g, g.idioma), posicionCierre, (b) => g.bloques[b]?.texto || '')
      } catch (e) {
        console.warn('[cierre]', 'no se pudo contar lo leído; el cierre sale sin palabras:', e)
      }
      console.info('[cierre]', `tipo=${tipoTerminada} forma=${forma} palabras=${datos.palabras} ms=${Math.round(duracionCierreMs)}`)
      if (forma !== 'linea') {
        marcarCierreVisto(tipoTerminada)
        void registrar('cierre_accion', { tipo: tipoTerminada, accion: 'vista' })
      }
      if (tipoTerminada === 'lectura') {
        setCierreLectura({ forma: forma === 'tarjeta' ? 'tarjeta' : 'linea', duracionMs: duracionCierreMs, datos })
        cierreDijoFinRef.current = true
      } else if (resumen) {
        setCierreGrabacion({ id: resumen.id, forma: forma === 'franja' ? 'franja' : 'linea', palabras: datos.palabras })
      }
    }
    await stop()
    // El audio se corta DESPUES del motor, no antes: si se cortara primero, los ultimos
    // calces quedarian anotados con un milisegundo que ya no existe en el archivo.
    await detenerGrabacion()
    await soltarWakeLock()
    // PARAR TERMINA LA TOMA -tarea 89, cuarta vuelta, 04-10-2026-. Hasta hoy nada se reiniciaba
    // aquí: el seguidor, el motor y su reloj pasaban a la toma siguiente -la toma 2 de Javier empezó
    // en pos=25.87, donde quedó la 1-. LISTO vuelve al principio del guion; si el usuario mueve el
    // texto en LISTO, la toma parte desde ahí -onNavegacionManual, abajo-. Pausa no pasa por aquí.
    reiniciarEn(0)
    setEstadoToma('listo')
    setControlesVisibles(false)
    // Antes: setLecturaForzadaAFija(false)
    setFaseLimiteVoz(null)
    // Si hubo toma, el visor la confirma. El aviso "Grabado" solo queda
    // para la salida SIN archivo: los dos juntos tapaban el mismo hecho.
    if (resumen) setGrabacionAbierta(resumen)
    // -orden 2, punto 5- Oferta inicial UNA vez, ya de vuelta en LISTO -nunca al abrir la app-.
    pendienteAvisosPortadaRef.current = true
    // -como las mejores, bloque 0, 21-12-2026, decidido por Javier- LA OFERTA GRANDE NUNCA SE ABRE SOLA AL TERMINAR UNA
    // TOMA, ni en la primera ni en la segunda. Sale en los cortes de grabación y de lectura -los límites de Remote
    // Config, como hoy- y al guardar un video con marca de agua, una vez por sesión. La marca sigo_oferta_inicial_vista
    // deja de escribirse para los nuevos; portadaPrimeraVez.ts la sigue leyendo para quien viene de la 1.5 o la 1.6.
    // Antes: void abrirOfertaInicialSiCorresponde()
    return resumen
  }

  // Ciclo de vida de la toma. No hay servicio en primer plano: esta
  // aplicacion se usa mirando el lente. Si la pantalla se va a segundo
  // plano o la actividad se destruye, se corta limpio y se escribe el
  // sidecar. Al volver, recuperarTomasPendientes promociona o marca
  // incompleta lo que haya quedado.
  useEffect(() => {
    const sub: any = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      // -estilos y filtros, parte 3- Mandar la app atrás durante la cuenta, con la grabación pedida en el «1», la
      // descarta: esa toma no partió. La cuenta sigue como hoy -la ventana flotante la usa-; al terminar no hay video,
      // como cuando la cámara no logra partir.
      if (!isActive && tomaAdelantadaRef.current) descartarTomaAdelantada('segundo plano')
      if (!isActive && (tomaEnCurso() || grabandoVideoRef.current)) {
        cortarTomaSiHay(true)
      }
      // Al volver: si mientras tanto se borro de la galeria el video de una toma
      // guardada, la toma deja de aparecer -quitarTomasSinVideo-.
      // Al volver, tambien el idioma: se pudo cambiar en Ajustes del telefono -> Apps -> Sigo
      // -> Idioma mientras la app estaba atras -IdiomaAppPlugin, 27-09-2026-. Leerlo no cambia
      // nada si sigue igual.
      if (isActive) leerIdiomaDelTelefono()
      // -apertura, 22-12-2026- En la misma fila que la revisión del arranque: nunca dos revisiones a la vez. Y la
      // lista se lee al terminar, sin las que esperan el «Deshacer», para no devolverlas ni perder una recién
      // guardada. Antes:
      // if (isActive && !tomaEnCurso()) {
      //   quitarTomasSinVideo(repoGrabacionesRef.current)
      //     .then((quedan) => {
      //       setGrabaciones(quedan)
      //       setGrabacionAbierta((abierta) => (abierta && !quedan.some((g) => g.id === abierta.id) ? null : abierta))
      //     })
      //     .catch(() => {})
      // }
      if (isActive && !tomaEnCurso()) {
        void enFilaDeRevision('al volver al frente', async () => {
          if (tomaEnCurso()) return
          await quitarTomasSinVideo(repoGrabacionesRef.current)
          const quedan = (await repoGrabacionesRef.current.listar()).filter((g) => !pendientesTomasRef.current.has(g.id))
          setGrabaciones(quedan)
          setGrabacionAbierta((abierta) => (abierta && !quedan.some((g) => g.id === abierta.id) ? null : abierta))
        })
      }
    })
    return () => {
      try {
        if (sub && typeof sub.then === 'function') {
          sub.then((h: any) => h && h.remove && h.remove()).catch(() => {})
        } else if (sub && typeof sub.remove === 'function') {
          sub.remove()
        }
      } catch {}
    }
  }, [])

  useEffect(() => {
    return () => {
      // -estilos y filtros, parte 3- La que estaba pedida en el «1» se descarta, no se guarda incompleta.
      if (tomaAdelantadaRef.current) {
        descartarTomaAdelantada('desmontar')
        return
      }
      // Antes: if (tomaEnCurso()) {
      if (tomaEnCurso() && !idsDescartandoRef.current.has(idTomaEnCurso() || '')) {
        cortarTomaVideo({ incompleta: true }).catch(() => {})
      }
    }
  }, [])

  // LA CÁMARA O EL MICRÓFONO TOMADOS POR OTRA APP -tarea 83, parte B, LS-M2, 04-10-2026-. En
  // pantalla dividida Sigo sigue al frente y el appStateChange de arriba no llega. Con la toma de Grabar
  // andando se vigilan las dos señales del nativo -lib/recursosToma.ts-; si una llega, la toma se corta
  // por el MISMO camino que al pasar a segundo plano -cortarTomaSiHay(true): queda guardada como
  // incompleta y se recupera como siempre-, la toma termina -vuelve a LISTO, como Parar pero sin abrir
  // el visor- y sale un aviso que dice qué pasó. En Leer no se vigila: no hay nada que guardar.
  async function cortarPorRecursoPerdido(p: PerdidaDeRecurso): Promise<void> {
    if (!tomaEnCurso() && !grabandoVideoRef.current) return
    console.info('Sigo83', `toma cortada: recurso=${p.recurso} motivo=${p.motivo || '-'}`)
    cancelarCuentaRegresiva()
    setTInicioLecturaMs(null)
    ponerEstadoPausa({ tipo: 'grabando' })
    await cortarTomaSiHay(true)
    try {
      setGrabaciones(await repoGrabacionesRef.current.listar())
    } catch (e) {}
    await stop()
    await detenerGrabacion()
    await soltarWakeLock()
    reiniciarEn(0)
    setEstadoToma('listo')
    setControlesVisibles(false)
    // Más largo que el aviso de siempre -2 s-: dice algo que no se ve venir.
    mostrarAviso(t(avisoDePerdida(p.recurso)), { duracionMs: 6000 })
  }
  const cortarPorRecursoPerdidoRef = useRef(cortarPorRecursoPerdido)
  cortarPorRecursoPerdidoRef.current = cortarPorRecursoPerdido
  const tomaGrabandoAndando = tomaAndando && conCamara
  useEffect(() => {
    if (!tomaGrabandoAndando) return
    let vigente = true
    let soltar: (() => void) | null = null
    vigilarRecursos((p) => {
      if (vigente) void cortarPorRecursoPerdidoRef.current(p)
    }, { camara: true }).then((f) => {
      if (vigente) soltar = f
      else f()
    })
    return () => {
      vigente = false
      soltar?.()
    }
  }, [tomaGrabandoAndando])


  // Ref para manejar el evento de botón de atrás en Android
  const handleVolverAtrasRef = useRef<() => Promise<void> | void>(() => {})
  useEffect(() => {
    handleVolverAtrasRef.current = async () => {
      // -consentimiento-ue, 01-12-2026, decisión de Javier- El aviso de consentimiento es lo PRIMERO: la primera vez el
      // atrás cuenta como Rechazar; abierto desde Ajustes, cierra sin cambiar nada -accionDelAtras-.
      if (avisoConsentimiento) {
        if (accionDelAtras(avisoConsentimiento) === 'rechazar') responderConsentimientoRef.current(false, false)
        else setAvisoConsentimiento(null)
        return
      }
      // -proxima-version, 2026-11-07- El aviso de límite gratis: el atrás lo cierra y queda en LISTO, sin empezar.
      if (avisoLimiteGratis) {
        setAvisoLimiteGratis(null)
        return
      }
      // El dialogo de microfono abierto es lo PRIMERO que se cierra -28-09-2026-.
      if (mostrarDialogoMicrofono) {
        setMostrarDialogoMicrofono(false)
        return
      }
      // Y el de la cámara, igual -tarea 84, F1-.
      if (mostrarDialogoCamara) {
        setMostrarDialogoCamara(false)
        return
      }
      // 1. Si hay un modal abierto, cerrarlo
      if (cerrarModalRef.current && cerrarModalRef.current()) {
        return
      }
      // Ajustes es capa, no piso: el atras solo la cierra. 28-09-2026.
      // 06-10-2026, tarea 102 PASO 2: primero menu adjunto / Acerca / Licencias.
      if (ajustesAbiertos) {
        if (cerrarDentroAjustesRef.current && cerrarDentroAjustesRef.current()) {
          return
        }
        setAjustesAbiertos(false)
        return
      }
      if (mostrarPanelCorpus) {
        setMostrarPanelCorpus(false)
        return
      }
      if (grabacionAbierta) {
        // -la pantalla del video, 24-12-2026- Con «Ver completo» abierto, el atrás vuelve a los controles y no cierra la
        // pantalla. Antes: solo setGrabacionAbierta(null).
        if (salirDeVerCompletoRef.current && salirDeVerCompletoRef.current()) return
        setGrabacionAbierta(null)
        return
      }
      // -como las mejores, bloque 0, 21-12-2026- La tarjeta del cierre: el atrás la cierra y queda el panel de LISTO.
      if (cierreLectura?.forma === 'tarjeta' && vista === 'lectura' && estadoToma === 'listo') {
        cerrarCierre('cerrar')
        return
      }
      // Dos pisos. Nunca salta los dos.
      // LEYENDO -> LISTO: corta la toma por el camino que ya existe.
      // LISTO -> origen: ahi se apaga la camara.
      if (vista === 'lectura') {
        if (estadoToma === 'leyendo' || isRecording || cuentaRegresiva !== null) {
          await handleStop()
          return
        }
        handleVolverDesdeListo()
        return
      }
      // 3. En el editor, volver a la biblioteca -descartando el guion si no se escribio
      if (vista === 'editor') {
        await salirDelEditor()
        return
      }
      // 4. En la biblioteca, salir de la aplicación
      // -A10, 02-12-2026- Como Android: en Android 12 o anterior todo atrás llega aquí -CaminoDelAtras.java-, también
      // el de la biblioteca sin nada abierto, y salir() hace lo que Android hace con el callback inactivo -en el 12
      // manda la tarea atrás sin cerrarla-. exitApp siempre cierra: queda para un nativo sin salir o si falla. Antes:
      // if (vista === 'biblioteca') {
      //   CapacitorApp.exitApp()
      // }
      if (vista === 'biblioteca') {
        const p = pluginAtras()
        if (p && typeof p.salir === 'function') {
          try {
            await p.salir()
            return
          } catch (e) {
            console.warn('[atras] salir como Android falló; sale con exitApp:', e)
          }
        }
        CapacitorApp.exitApp()
      }
    }
  })

  // Volver a la portada antes de la acción, de a un paso por render
  useEffect(() => {
    if (!accionPendienteShortcut) return
    // Antes:
    // const estaEnPortadaLimpia =
    //   vista === 'biblioteca' &&
    //   !mostrarDialogoMicrofono &&
    //   !mostrarDialogoCamara &&
    //   !ajustesAbiertos &&
    //   !mostrarPanelCorpus &&
    //   !grabacionAbierta
    const estaEnPortadaLimpia =
      vista === 'biblioteca' &&
      !mostrarDialogoMicrofono &&
      !mostrarDialogoCamara &&
      !ajustesAbiertos &&
      !mostrarPanelCorpus &&
      !grabacionAbierta &&
      !menuBibliotecaAbierto &&
      estadoToma === 'listo' &&
      !isRecording &&
      cuentaRegresiva === null

    if (!estaEnPortadaLimpia) {
      if (handleVolverAtrasRef.current) {
        void handleVolverAtrasRef.current()
      }
      return
    }

    if (procesandoShortcutRef.current) return
    procesandoShortcutRef.current = true

    const accion = accionPendienteShortcut
    setAccionPendienteShortcut(null)

    const ejecutar = async () => {
      try {
        if (accion === 'grabar') {
          const lista = guionesResumenRef.current.filter((g) => !idsPendientesBorradoRef.current.includes(g.id))
          if (lista.length > 0) {
            await handleGrabarDirecto(lista[0].id)
          }
        } else if (accion === 'nuevo') {
          // La espera del foco tiene un tope de 2 s
          if (typeof document !== 'undefined' && !document.hasFocus()) {
            await new Promise<void>((resolve) => {
              let resuelto = false
              const terminar = () => {
                if (resuelto) return
                resuelto = true
                if (typeof window !== 'undefined') window.removeEventListener('focus', alEnfocar)
                clearTimeout(timer)
                resolve()
              }
              const alEnfocar = () => terminar()
              const timer = setTimeout(terminar, 2000)
              if (typeof window !== 'undefined') window.addEventListener('focus', alEnfocar)
            })
          }

          const nuevoGuion = await handleCrearNuevoGuion()

          // Antes:
          // BarraEditorVacioModule.pegarTextoEnEditor(editorRef.current, textoCopiar, () => {
          //   guionModificadoRef.current = true
          // })
          // y después getText, armar un solo bloque, guardar y setGuionActual,
          // o la rama de respaldo que escribía los bloques a mano.
          // Ahora pega con el onPegado propio del editor; el editor guarda solo.
          const textoCopiar = await leerPortapapeles()
          if (textoCopiar && textoCopiar.trim() !== '' && nuevoGuion) {
            const tope = Date.now() + 2000
            while (!editorRef.current && Date.now() < tope) {
              await new Promise((r) => setTimeout(r, 50))
            }
            if (editorRef.pegar) {
              editorRef.pegar(textoCopiar)
            }
          }
        }
      } catch (e) {
        console.warn('[App] Error al ejecutar acción shortcut:', e)
      } finally {
        procesandoShortcutRef.current = false
      }
    }

    void ejecutar()
  }, [
    accionPendienteShortcut,
    vista,
    mostrarDialogoMicrofono,
    mostrarDialogoCamara,
    ajustesAbiertos,
    mostrarPanelCorpus,
    grabacionAbierta,
    menuBibliotecaAbierto,
    estadoToma,
    isRecording,
    cuentaRegresiva,
    cargarBiblioteca,
    // -como las mejores, bloque 0, 21-12-2026- la tarjeta del cierre.
    cierreLectura
  ])

  // EL GESTO DE ATRAS DE ANDROID.
  //
  // Antes de esto no habia ningun manejo del gesto en todo el proyecto, y durante
  // la lectura se llevaba la grabacion entera: se iba de la aplicacion sin pasar
  // por handleStop, asi que detenerGrabacion no corria y la lectura se perdia sin
  // ningun aviso.
  //
  // ACA NO SE EXPONE NINGUN ATAJO PARA PROBAR. La primera version colgaba este
  // mismo handler de window.__simularBotonAtras para que las pruebas lo llamaran.
  // Ademas de viajar en el APK, eso hacia que la prueba tocara una COPIA y nunca
  // comprobara que estuviera conectada al gesto: borrando el addListener de abajo,
  // el gesto quedaba muerto y T188 seguia verde. La prueba finge el plugin -ver el
  // vi.mock de pantallas.test.tsx- y captura ESTE listener.
  //
  // -atrás predictivo, 11-10-2026- UN SOLO CAMINO PARA RECIBIR EL GESTO. El 'backButton' de Capacitor
  // entregaba el gesto recién al soltar: no había con qué animar mientras el dedo se desliza. Ahora el
  // único receptor es el OnBackPressedCallback de MainActivity.java, que pasa por el plugin
  // AtrasPredictivo -lib/atrasPredictivo.ts- el inicio, el avance, el cancelado y el confirmado. El
  // confirmado corre handleVolverAtras, el mismo de siempre. El listener de abajo queda comentado: si
  // siguiera, con el manejo de Capacitor apagado no le llegaría nada, y prendido correría
  // handleVolverAtras por segunda vez en cada atrás. Las pruebas ahora fingen ese plugin y capturan
  // los oyentes de ESTE efecto -pantallas.test.tsx, tarea102.test.tsx, atrasPredictivo.test.tsx-.
  // Antes:
  // useEffect(() => {
  //   let listenerHandle: any = null
  //   const handler = () => {
  //     if (handleVolverAtrasRef.current) {
  //       handleVolverAtrasRef.current()
  //     }
  //   }
  //
  //   const sub = CapacitorApp.addListener('backButton', handler)
  //   if (sub && typeof sub.then === 'function') {
  //     sub.then((h: any) => { listenerHandle = h })
  //   } else {
  //     listenerHandle = sub
  //   }
  //
  //   return () => {
  //     if (listenerHandle && typeof listenerHandle.remove === 'function') {
  //       listenerHandle.remove()
  //     }
  //   }
  // }, [])

  // -consentimiento-ue, 01-12-2026- EL AVISO DE CONSENTIMIENTO SE MUESTRA cuando aplicarConsentimiento lo pidió y no
  // hay una toma andando -leyendo, grabando o en la cuenta-: Remote Config puede tardar hasta 60 s en responder y
  // el aviso no puede caer encima de una lectura. Si hay toma, espera a que termine; sale en la vista donde esté
  // -los accesos directos abren directo en Leer o Grabar-. Desde Ajustes -Acerca de Sigo, «Privacidad y
  // anuncios»- se abre directo en la segunda capa.
  const tomaAndandoParaAviso = estadoToma === 'leyendo' || isRecording || cuentaRegresiva !== null
  useEffect(() => {
    if (!avisoConsentimientoPendiente || tomaAndandoParaAviso || avisoConsentimiento) return
    setAvisoConsentimientoPendiente(false)
    setAvisoConsentimiento('inicio')
  }, [avisoConsentimientoPendiente, tomaAndandoParaAviso, avisoConsentimiento])
  useEffect(() => suscribirAbrirAviso(() => setAvisoConsentimiento('ajustes')), [])
  // Al responder: se guarda, se aplica -setConsent y después setEnabled- y se cierra. Sin await: el aviso se cierra ya.
  const responderConsentimiento = (medir: boolean, anuncios: boolean) => {
    setAvisoConsentimiento(null)
    void guardarRespuesta(medir, anuncios)
  }
  const responderConsentimientoRef = useRef(responderConsentimiento)
  responderConsentimientoRef.current = responderConsentimiento

  // LO QUE DECIDE EL ATRÁS. Lo mismo que recorre handleVolverAtras, en el mismo orden: primero lo abierto
  // -diálogos, el menú de la biblioteca, Ajustes, el panel del corpus, el visor-, después la toma, después
  // la vista. Con esto se sabe si hay adónde volver y si el gesto se anima.
  const estadoAtras: EstadoAtras = {
    vista,
    // -proxima-version, 2026-11-07- y el aviso de límite gratis. Antes:
    // algoAbierto: mostrarDialogoMicrofono || mostrarDialogoCamara || menuBibliotecaAbierto || seleccionEditorAbierta || ajustesAbiertos
    //   || mostrarPanelCorpus || grabacionAbierta !== null,
    // -consentimiento-ue, 01-12-2026- y el aviso de consentimiento: sin él, en la portada sin nada más abierto el
    // atrás saldría de la app sin dejar la respuesta. Antes: algoAbierto: avisoLimiteGratis !== null || mostrarDialogoMicrofono || …
    algoAbierto: avisoConsentimiento !== null || avisoLimiteGratis !== null || mostrarDialogoMicrofono || mostrarDialogoCamara || menuBibliotecaAbierto || seleccionEditorAbierta || ajustesAbiertos
      || mostrarPanelCorpus || grabacionAbierta !== null
      // -como las mejores, bloque 0, 21-12-2026- y la tarjeta del cierre.
      || (cierreLectura?.forma === 'tarjeta' && vista === 'lectura' && estadoToma === 'listo'),
    tomaAndando: estadoToma === 'leyendo' || isRecording || cuentaRegresiva !== null,
    movimientoApagado: movimientoApagado()
  }
  const estadoAtrasRef = useRef<EstadoAtras>(estadoAtras)
  estadoAtrasRef.current = estadoAtras
  const hayAdondeVolver = hayAdondeVolverAtras(estadoAtras)

  // De la web al nativo: cada vez que cambia algo que decide si hay adónde volver -la vista, abrir o
  // cerrar Ajustes, un menú, el visor-. Con false, en la biblioteca sin nada abierto, nadie recibe el
  // gesto y Android hace su propia animación de volver al inicio del teléfono: reemplaza al
  // CapacitorApp.exitApp de handleVolverAtras, que queda solo por si el aviso no llegó a tiempo.
  // -corrección del PR 94, 11-10-2026- Junto va camara: en Grabar con la cámara detrás o en recuadro, la
  // vista previa nativa se achica con el gesto igual que el texto, y eso lo hace MainActivity en cada avance
  // sin esperar a la web -lib/atrasPredictivo.ts, camaraConElGesto-. Por eso se le avisa antes, acá.
  // Antes:
  // useEffect(() => {
  //   const p = pluginAtras()
  //   if (!p) return
  //   p.hayAdondeVolver({ hay: hayAdondeVolver })
  //     .then(() => console.info('[atras]', `hayAdondeVolver=${hayAdondeVolver}`))
  //     .catch((e: unknown) => console.warn('[atras]', `hayAdondeVolver=${hayAdondeVolver} no llegó al nativo:`, e))
  // }, [hayAdondeVolver])
  const camaraAtras = camaraConElGesto(estadoAtras, camaraActiva && (fondoToma === 'detras' || fondoToma === 'recuadro'))
  useEffect(() => {
    const p = pluginAtras()
    if (!p) return
    p.hayAdondeVolver({ hay: hayAdondeVolver, camara: camaraAtras })
      .then(() => console.info('[atras]', `hayAdondeVolver=${hayAdondeVolver} camara=${camaraAtras}`))
      .catch((e: unknown) => console.warn('[atras]', `hayAdondeVolver=${hayAdondeVolver} camara=${camaraAtras} no llegó al nativo:`, e))
  }, [hayAdondeVolver, camaraAtras])

  // EL GESTO MIENTRAS EL DEDO SE DESLIZA. Solo existe cuando se anima -conAnimacionAtras-: desde el
  // editor, o desde Leer o Grabar en LISTO. desde: la vista donde empezó; los estilos se aplican solo
  // ahí, así la pantalla que llega después de confirmar no hereda el marco del gesto.
  //   arrastre  sigue al dedo, sin transición;
  //   volviendo se canceló: vuelve a su lugar con la curva de la app y después se suelta;
  //   yendose   se confirmó: termina de irse y recién ahí corre handleVolverAtras.
  // editor: el editor vive en el flujo de la página y tiene una barra fija -BarraLeerGrabar-; achicarlo
  // en su lugar dejaba la barra pegada al fondo del guion. Mientras dura el gesto pasa a un marco fijo
  // del tamaño de la pantalla -ver el render- y esto es dónde estaba, para que no se mueva al pasar.
  type GestoAtras = {
    desde: Vista
    borde: BordeAtras
    avance: number
    fase: 'arrastre' | 'volviendo' | 'yendose'
    editor: { arriba: number; izquierda: number; ancho: number; altoHueco: number } | null
  }
  const [gestoAtras, setGestoAtras] = useState<GestoAtras | null>(null)
  const gestoAtrasRef = useRef<GestoAtras | null>(null)
  gestoAtrasRef.current = gestoAtras
  const huecoEditorRef = useRef<HTMLDivElement | null>(null)
  const marcoEditorRef = useRef<HTMLDivElement | null>(null)
  const timerGestoAtrasRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Entre el confirmado animado y el final de handleVolverAtras: un confirmado repetido no vuelve dos veces.
  const volviendoPorGestoRef = useRef<boolean>(false)

  // Del nativo a la web. Un solo efecto, una sola vez, como el 'backButton' de antes.
  useEffect(() => {
    const p = pluginAtras()
    if (!p) return
    // El manejo propio de Capacitor queda apagado: si no, el gesto llega por los dos lados y
    // handleVolverAtras corre dos veces. Si esto falla, se dice. Va dentro de una promesa para que un
    // fallo al llamar -no solo al responder- también termine en el aviso y no tumbe la pantalla.
    Promise.resolve()
      .then(() => CapacitorApp.toggleBackButtonHandler({ enabled: false }))
      .then(() => console.info('[atras] el atrás de Capacitor quedó apagado'))
      .catch((e: unknown) => console.warn('[atras] no se pudo apagar el atrás de Capacitor: el gesto podría llegar dos veces', e))

    const soltarTimer = () => {
      if (timerGestoAtrasRef.current !== null) {
        clearTimeout(timerGestoAtrasRef.current)
        timerGestoAtrasRef.current = null
      }
    }

    // La vuelta, por el camino de siempre. predictiva: llega de un gesto animado que ya mostró lo de detrás.
    const volver = async (predictiva: boolean) => {
      vueltaPredictivaRef.current = predictiva
      // Desde el editor se vio la biblioteca desde arriba: que quede así al llegar. El editor está en su
      // marco fijo y transparente, y el hueco sostiene el alto de la página: subir no se ve.
      if (predictiva && gestoAtrasRef.current?.desde === 'editor') {
        const raiz = document.scrollingElement || document.documentElement
        raiz.scrollTop = 0
      }
      try {
        await handleVolverAtrasRef.current()
      } catch (e) {
        console.warn('[atras] handleVolverAtras falló:', e)
      } finally {
        volviendoPorGestoRef.current = false
        setGestoAtras(null)
      }
    }

    const alIniciar = (d: unknown) => {
      soltarTimer()
      vueltaPredictivaRef.current = false
      const e = estadoAtrasRef.current
      if (!conAnimacionAtras(e)) {
        console.info('[atras]', `inicio sin animación vista=${e.vista} abierto=${e.algoAbierto} toma=${e.tomaAndando} movimientoApagado=${e.movimientoApagado}`)
        setGestoAtras(null)
        return
      }
      let editor: GestoAtras['editor'] = null
      if (e.vista === 'editor') {
        const previo = gestoAtrasRef.current
        const el = marcoEditorRef.current?.firstElementChild as HTMLElement | null | undefined
        if (previo && previo.desde === 'editor' && previo.editor) {
          // Un gesto nuevo mientras el anterior todavía vuelve: el editor ya está en el marco, y medirlo
          // ahí daría su lugar achicado. Vale el de antes.
          editor = previo.editor
        } else if (el && huecoEditorRef.current) {
          const r = el.getBoundingClientRect()
          editor = { arriba: r.top, izquierda: r.left, ancho: r.width, altoHueco: huecoEditorRef.current.getBoundingClientRect().height }
        } else {
          console.warn('[atras] inicio en el editor sin el editor montado: sin animación')
          return
        }
      }
      setGestoAtras({ desde: e.vista, borde: leerBorde(d), avance: 0, fase: 'arrastre', editor })
    }

    const alAvanzar = (d: unknown) => {
      const avance = leerAvance(d)
      if (avance === null) {
        console.warn('[atras] avance descartado: no es un número', d)
        return
      }
      setGestoAtras((g) => (g && g.fase === 'arrastre' ? { ...g, avance } : g))
    }

    // Sin mirar gestoAtrasRef: un cancelado que llega antes de que el inicio se dibuje igual tiene que
    // soltar el marco. Sin gesto, el temporizador solo deja null donde ya había null.
    const alCancelar = () => {
      setGestoAtras((g) => (g ? { ...g, avance: 0, fase: 'volviendo' } : g))
      soltarTimer()
      timerGestoAtrasRef.current = setTimeout(() => {
        timerGestoAtrasRef.current = null
        setGestoAtras(null)
      }, MS_PANTALLA)
    }

    const alConfirmar = () => {
      if (volviendoPorGestoRef.current) {
        console.info('[atras] confirmado repetido mientras se vuelve: se ignora')
        return
      }
      soltarTimer()
      const g = gestoAtrasRef.current
      // Sin animación -o si algo cambió desde el inicio y ya no corresponde-: como siempre, al soltar.
      if (!g || g.fase !== 'arrastre' || !conAnimacionAtras(estadoAtrasRef.current)) {
        setGestoAtras(null)
        void handleVolverAtrasRef.current()
        return
      }
      volviendoPorGestoRef.current = true
      setGestoAtras({ ...g, fase: 'yendose' })
      timerGestoAtrasRef.current = setTimeout(() => {
        timerGestoAtrasRef.current = null
        void volver(true)
      }, MS_CHICO)
    }

    const escuchas = [
      p.addListener('inicio', alIniciar),
      p.addListener('avance', alAvanzar),
      p.addListener('cancelado', alCancelar),
      p.addListener('confirmado', alConfirmar)
    ]
    escuchas.forEach((escucha) => escucha.catch((e: unknown) => console.warn('[atras] no se pudo escuchar el gesto:', e)))

    return () => {
      soltarTimer()
      escuchas.forEach((escucha) => {
        escucha
          .then((h) => h.remove())
          .catch((e: unknown) => console.warn('[atras] no se pudo soltar la escucha del gesto:', e))
      })
    }
  }, [])

  // CÓMO SE VE LA PANTALLA QUE SE VA -lib/atrasPredictivo.ts, escalaAtras y corrimientoAtras-. Esquinas
  // redondeadas con el radio grande del sistema, el mismo del recorte de revelarLectura. Volviendo: la
  // curva de las pantallas -movimiento.tsx-; yéndose: la de salida, en el tiempo de algo chico.
  const avanceVisibleAtras = (g: GestoAtras): number => (g.fase === 'yendose' ? 1 : g.fase === 'volviendo' ? 0 : g.avance)
  const transicionAtras = (g: GestoAtras): string | null => (
    g.fase === 'volviendo' ? `${MS_PANTALLA}ms ${CURVA_ENTRA}` : g.fase === 'yendose' ? `${MS_CHICO}ms ${CURVA_SALE}` : null
  )
  const estiloAtras = (g: GestoAtras): React.CSSProperties => {
    const a = avanceVisibleAtras(g)
    const ancho = typeof window !== 'undefined' ? window.innerWidth : 0
    const t = transicionAtras(g)
    return {
      transform: `translateX(${corrimientoAtras(a, g.borde, ancho)}px) scale(${escalaAtras(a)})`,
      borderRadius: 'var(--redondeo-grande)',
      overflow: 'hidden',
      opacity: g.fase === 'yendose' ? 0 : 1,
      transition: t ? `transform ${t}, opacity ${t}` : 'none'
    }
  }
  const gestoEnEditor = gestoAtras && gestoAtras.desde === 'editor' && vista === 'editor' ? gestoAtras : null
  const gestoEnLectura = gestoAtras && gestoAtras.desde === 'lectura' && vista === 'lectura' ? gestoAtras : null

  // -24-09-2026: aca estaba handleClear -vaciar lo oido y reiniciar el seguidor-, sin uso desde
  // que la Tarea 34 saco el boton "Volver al inicio". Cuando B24 -detener a mitad: continuar o
  // empezar de nuevo- se haga, el reinicio es reiniciar() de useSeguidor mas clear() de useASR.
  // -04-10-2026, tarea 89, cuarta vuelta-: el reinicio al Parar ya está, y es reiniciarEn de
  // useSeguidor -handleStop y handleDescartarToma-. clear() de useASR no hace falta: solo vacía el
  // texto oído que se muestra, no lo que sigue el seguidor.

  // PAUSA Y SEGUIR VAN EN FILA -tarea 85, 29-09-2026-. Cada toque esperaba solo lo suyo: si
  // Seguir llegaba mientras Pausa todavía estaba apagando el micrófono, start() corría en
  // paralelo con el stop() anterior. En el teléfono, MotorNativo.detener() termina sacando las
  // suscripciones que tenga en ese momento, y ahí ya estaban las que el iniciar() de Seguir
  // acababa de poner: Vosk escuchaba y nadie recibía sus frases, así que ese primer Seguir no
  // arrancaba y había que pausar y seguir otra vez. Ahora cada encendido o apagado espera a que
  // termine el anterior. El botón cambia al tiro -setEnPausa- para que el toque se vea atendido.
  // El .catch es para que un fallo no deje la fila trabada: start() y stop() ya avisan el error
  // por su cuenta -ultimoError-.
  const filaPausaRef = useRef<Promise<void>>(Promise.resolve())
  // -tarea 88- La fila de siempre, ahora para las acciones pausar y reanudar de la máquina.
  const enFilaDeLaVoz = (hacer: () => Promise<void> | void): Promise<void> => {
    const turno = filaPausaRef.current.then(() => hacer()).catch(() => {})
    filaPausaRef.current = turno
    return turno
  }
  // -tarea 88- El botón de pausa entra a la máquina como 'alternar', con la hora del toque.
  // Antes:
  //   const paso = enPausa ? start : stop
  //   setEnPausa(!enPausa)
  //   const turno = filaPausaRef.current.then(() => paso()).catch(() => {})
  //   filaPausaRef.current = turno
  //   await turno
  const handleTogglePausa = async () => {
    await despachar({ tipo: 'alternar', tMs: Date.now() })
  }

  // LA MÁQUINA DE PAUSA, CABLEADA -tarea 88, 04-10-2026-. Cada entrada pasa por paso() y App ejecuta
  // las acciones que vuelven. El botón y la palma dejan así el MISMO tramo en el sidecar.
  function volverAGrabando() {
    ponerEstadoPausa({ tipo: 'grabando' })
    msPausadoRef.current = 0
    pausaAbiertaDesdeRef.current = null
  }
  function msPausadoAhora(): number {
    const abierta = pausaAbiertaDesdeRef.current
    return msPausadoRef.current + (abierta !== null ? Math.max(0, Date.now() - abierta) : 0)
  }

  // -orden 2, puntos 3 y 4- Mira el tiempo de la toma SIN pausas. Solo «Con la voz» tiene límite de
  // lectura; Grabar tiene el de grabación. Velocidad fija elegida por la persona no tiene límite.
  useEffect(() => {
    if (estadoToma !== 'leyendo' || tInicioLecturaMs === null || enPausa) return
    if (tieneSuscripcion()) return
    // -09-11-2026- Con la ventana abierta el límite lo cuenta Android -SesionVentana-: el reloj de Sigo no corre.
    if (ventanaFlotanteAbierta) return
    const id = setInterval(() => {
      if (limiteAplicadoRef.current) return
      const lim = limitesActuales()
      const trans = transcurridoSinPausas(performance.now(), tInicioLecturaMs, msPausadoAhora())
      // Lectura: solo con voz (Velocidad fija elegida no tiene este límite).
      // Antes: también !lecturaForzadaAFija y al límite forzaba fija. 27-10-2026: se pausa.
      if (!conCamara && !fija) {
        if (llegoAlLimite('lectura', trans, lim)) {
          limiteAplicadoRef.current = true
          // Antes: ritmoDeLosUltimosSegundos + motorFijo.cambiarRitmo + setLecturaForzadaAFija(true)
          // + setFaseLimiteVoz('fija') + stop(). 27-10-2026: misma pausa de siempre.
          // Antes (mismo día, punto 2): aviso tocable limiteLectura (colocacion 'limite', 8 s) →
          // alTocarLimiteLectura. Ahora: la oferta se abre SOLA una vez.
          if (accionAlLimiteLectura() === 'pausar') {
            void despachar({ tipo: 'alternar', tMs: Date.now() })
          }
          const lugarLectura = decidirOfertaAlLimite('lectura', false)
          if (lugarLectura) {
            void (async () => {
              await abrirOferta(lugarLectura)
              // Si se suscribe ahí, al reanudar ya no hay límite.
              if (tieneSuscripcion()) {
                setFaseLimiteVoz(null)
                limiteAplicadoRef.current = false
              }
            })()
          }
          return
        }
        if (hayQueAvisar('lectura', trans, lim)) {
          if (!avisoLimiteVozRef.current) {
            avisoLimiteVozRef.current = true
            // Antes: setFaseLimiteVoz('aviso') 8 s → 'queda'; la frase iba EN la pastilla
            // (BarraDeTiempo) y se veía chica/abajo. 2026-10-27: aviso propio 8 s; pastilla solo tiempo.
            setFaseLimiteVoz('queda')
            mostrarAviso(t('avisoQuedaMinutoVoz'), {
              ...opcionesAvisoQuedaMinuto(),
              // -cobro-visible avisos, 2026-10-28- Segunda línea peso 400. Antes: todo en avisoQuedaMinutoVoz.
              textoSecundario: t('avisoQuedaMinutoVozNota'),
            })
          }
        }
      }
      // Grabación.
      if (conCamara) {
        if (llegoAlLimite('grabacion', trans, lim)) {
          limiteAplicadoRef.current = true
          void (async () => {
            const duracionMs = tInicioLecturaMs ? performance.now() - tInicioLecturaMs : null
            const resumen = await handleStop()
            if (resumen === null) avisarFinDeToma(duracionMs)
            // Antes: mostrarAviso tocable limiteGrabacion (colocacion 'limite', contraste cámara, 8 s)
            // → abrirOferta al tocar. 27-10-2026: con la toma ya guardada, la oferta se abre SOLA una vez.
            const lugarGrab = decidirOfertaAlLimite('grabacion', false)
            if (lugarGrab) await abrirOferta(lugarGrab)
          })()
          return
        }
        if (hayQueAvisar('grabacion', trans, lim) && !avisoLimiteGrabRef.current) {
          avisoLimiteGrabRef.current = true
          // Antes: duracionMs: 4000, abajo. 27-10-2026: 8 s, tercio superior, contraste cámara.
          // 2026-10-27: misma colocación/estilo que lectura (borde inferior a 1/3 desde abajo, texto 20).
          mostrarAviso(t('avisoQuedaMinutoGrabacion'), opcionesAvisoQuedaMinuto())
        }
      }
    }, 250)
    return () => clearInterval(id)
  // handleStop / avisarFinDeToma / stop se leen frescos; no van en deps para no rearmar cada render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // Antes: también lecturaForzadaAFija, motorDeLaVoz, motorFijo en deps.
  // Antes -2026-11-09-: }, [estadoToma, tInicioLecturaMs, enPausa, conCamara, fija])
  }, [estadoToma, tInicioLecturaMs, enPausa, conCamara, fija, ventanaFlotanteAbierta])

  // Antes: alTocarLimiteLectura — pausaba si hacía falta, abría oferta al tocar el aviso, y al
  // suscribirse limpiaba fase/límite (antes aún reanudaba con tokenSeguidorAlVolverAVoz).
  // 27-10-2026: el aviso tocable salió; la oferta se abre sola al límite (ver efecto arriba).
  function describirEntrada(en: EntradaPausa): string {
    // -tarea 88, segunda vuelta- La palma lleva además la primera vista y el fin de la voz, en el reloj del
    // video, para que Claude vea de dónde salió el corte. Antes: if (en.tipo === 'gesto') return `gesto:${en.gesto}`
    if (en.tipo === 'gesto') {
      if (en.gesto !== 'palma') return `gesto:${en.gesto}`
      const v = (ms: number | undefined) => { const x = typeof ms === 'number' ? msDelVideo(ms) : null; return x === null ? '-' : String(x) }
      return `gesto:palma vistaVideoMs=${v(en.vistoDesdeMs)} finVozVideoMs=${v(en.finVozMs)}`
    }
    return en.tipo
  }
  function despachar(en: EntradaPausa): Promise<void> {
    const antes = estadoPausaRef.current
    const r = paso(antes, en)
    ponerEstadoPausa(r.estado)
    if (r.acciones.length > 0) {
      const enVideo = (ms: number) => { const v = msDelVideo(ms); return v === null ? '-' : String(v) }
      const detalle = r.acciones.map((a) => (a.tipo === 'pausar' ? `pausar(origen=${a.origen},videoMs=${enVideo(a.desdeMs)})` : a.tipo === 'reanudar' ? `reanudar(videoMs=${enVideo(a.hastaMs)})` : a.tipo)).join(',')
      console.info('Sigo88', `maquina entrada=${describirEntrada(en)} ${antes.tipo}->${r.estado.tipo} acciones=${detalle}`)
    }
    return Promise.all(r.acciones.map((a) => ejecutarAccionPausa(a, en))).then(() => {})
  }
  const despacharRef = useRef(despachar)
  despacharRef.current = despachar

  function mostrarSimboloPausa() {
    if (timerSimboloRef.current) clearTimeout(timerSimboloRef.current)
    setSimboloPausa('visible')
    timerSimboloRef.current = setTimeout(() => {
      // Con "reducir movimiento" se va sin desvanecerse.
      if (movimientoApagado()) {
        timerSimboloRef.current = null
        setSimboloPausa(null)
        return
      }
      setSimboloPausa('saliendo')
      timerSimboloRef.current = setTimeout(() => {
        timerSimboloRef.current = null
        setSimboloPausa(null)
      }, 300)
    }, 1000)
  }
  useEffect(() => () => { if (timerSimboloRef.current) clearTimeout(timerSimboloRef.current) }, [])

  // La MISMA cuenta de 3 s del comienzo de la toma -handleStart, CuentaRegresiva-. Al llegar a 0 entra
  // finCuenta: recién ahí vuelve la voz.
  function empezarCuentaDePausa() {
    if (timerCuentaRef.current !== null) clearInterval(timerCuentaRef.current)
    // -cuenta-321- Al volver de la pausa no hay botón Empezar: el círculo va sobre los controles, o en su lugar.
    botonEmpezarRef.current = null
    quitarSalidaCuenta()
    setCuentaRegresiva(3)
    if (sesionFlotanteRef.current !== null) cuentaFlotanteInicioRef.current = performance.now()
    let c = 3
    timerCuentaRef.current = setInterval(() => {
      c -= 1
      if (c > 0) {
        setCuentaRegresiva(c)
        return
      }
      if (timerCuentaRef.current !== null) {
        clearInterval(timerCuentaRef.current)
        timerCuentaRef.current = null
      }
      if (cuentaFlotanteInicioRef.current != null) {
        const dur = performance.now() - cuentaFlotanteInicioRef.current
        console.info('SigoFlotante', `cuenta de 3 duró ${Math.round(dur)} ms`)
        if (dur > 3500) console.info('SigoFlotante', `cuenta de 3 superó 3,5 s: ${Math.round(dur)} ms`)
        cuentaFlotanteInicioRef.current = null
      }
      // -cuenta-321- Antes, sin esto.
      empezarSalidaCuenta()
      setCuentaRegresiva(null)
      void despacharRef.current({ tipo: 'finCuenta', tMs: Date.now() })
    }, 1000)
  }

  // Terminar con la V es exactamente Parar: el mismo camino del botón rojo.
  async function pararComoElBoton() {
    hapticaToqueMedio()
    const duracionMs = tInicioLecturaMs ? performance.now() - tInicioLecturaMs : null
    const resumen = await handleStop()
    // Antes: if (!resumen) avisarFinDeToma(duracionMs)
    if (resumen === null) avisarFinDeToma(duracionMs)
  }

  // Siempre apunta a los mismos caminos reales de Pausa y Parar, sin cierres obsoletos del montaje.
  accionesFlotanteRef.current = accion => {
    if (!(Capacitor.isNativePlatform())) return
    console.info('SigoFlotante', `web recibió accion=${accion.tipo} token=${accion.token ?? ''}`)
    if (accion.sesion !== sesionFlotanteRef.current) {
      console.info('SigoFlotante', `accion descartada de sesión vieja=${accion.sesion}`)
      return
    }
    // Antes -2026-11-09-:
    // if (accion.tipo === 'pausa') {
    //   if (!enPausa) void handleTogglePausa().catch(e => console.warn('SigoFlotante', 'pausa falló', e))
    // } else if (accion.tipo === 'seguir') {
    //   if (enPausa) void handleTogglePausa().catch(e => console.warn('SigoFlotante', 'seguir falló', e))
    // } else if (accion.tipo === 'alternar') {
    //   void handleTogglePausa().catch(e => console.warn('SigoFlotante', 'alternar falló', e))
    // } else if (accion.tipo === 'volver') {
    //   sesionFlotanteRef.current = null
    //   void volverDesdeFlotante(accion.token).catch(e => console.warn('SigoFlotante', 'volver falló', e))
    // } else {
    // Motivo: con la ventana abierta, Pausa y Seguir los hace Android; la vuelta toma su estado.
    if (accion.tipo === 'pausa' || accion.tipo === 'seguir' || accion.tipo === 'alternar') {
      console.info('SigoFlotante', `accion=${accion.tipo} ignorada: la sesión la manda Android`)
    } else if (accion.tipo === 'volver') {
      sesionFlotanteRef.current = null
      void volverConEstadoDeAndroid(accion.token).catch(e => console.warn('SigoFlotante', 'volver falló', e))
    } else {
      sesionFlotanteRef.current = null
      setVentanaFlotanteAbierta(false)
      // -09-11-2026- La X desde Grabar: la cámara vuelve con Sigo al frente.
      if (origenFlotanteRef.current === 'grabar') grabarAlVolverAlFrenteRef.current = true
      origenFlotanteRef.current = null
      void pararComoElBoton().catch(e => console.warn('SigoFlotante', 'parar falló', e))
    }
  }

  function ejecutarAccionPausa(a: AccionPausa, en: EntradaPausa): Promise<void> {
    const porGesto = en.tipo === 'gesto' || en.tipo === 'finCuenta'
    switch (a.tipo) {
      case 'pausar':
        pausaAbiertaDesdeRef.current = a.desdeMs
        abrirPausa(a.desdeMs, a.origen)
        if (a.origen === 'palma') {
          // Confirmación a distancia -punto 16-: los controles, la vibración, el aviso para TalkBack
          // y el símbolo grande. Con el botón no aparece el símbolo.
          setControlesVisibles(true)
          hapticaToqueMedio()
          mostrarAviso(t('pausa'))
          mostrarSimboloPausa()
        }
        // -tarea 106- Con Velocidad fija la pausa es parar el texto.
        // Antes: pausaUsaMotorFijo(fija, lecturaForzadaAFijaRef.current) — 27-10-2026 forzada retirada.
        if (fija) {
          motorFijo.pausar(performance.now())
          return Promise.resolve()
        }
        return enFilaDeLaVoz(() => stop())
      case 'reanudar':
        if (pausaAbiertaDesdeRef.current !== null) {
          msPausadoRef.current += Math.max(0, a.hastaMs - pausaAbiertaDesdeRef.current)
          pausaAbiertaDesdeRef.current = null
        }
        cerrarPausa(a.hastaMs)
        // El reloj de la voz del vigía vuelve a empezar: los primeros 2 s no se mira.
        vigiaRef.current = vigiaNuevo(Date.now())
        if (porGesto) {
          setControlesVisibles(true)
          hapticaToqueMedio()
          mostrarAviso(t('grabando'))
        }
        // -tarea 106- Con Velocidad fija, seguir es que el texto vuelva a subir.
        // Antes: pausaUsaMotorFijo(fija, lecturaForzadaAFijaRef.current) — 27-10-2026 forzada retirada.
        if (fija) {
          motorFijo.seguir(performance.now())
          return Promise.resolve()
        }
        return enFilaDeLaVoz(() => start())
      case 'empezarCuenta':
        empezarCuentaDePausa()
        return Promise.resolve()
      case 'cancelarCuenta':
        cancelarCuentaRegresiva()
        return Promise.resolve()
      case 'terminar':
        return pararComoElBoton()
      case 'pedirConfirmacion':
        // El "¿Seguro?" del tacho se dibuja solo: confirmandoDescarte sale del estado.
        return Promise.resolve()
      case 'borrar':
        return handleDescartarToma()
    }
    return Promise.resolve()
  }

  // CONTROL POR GESTOS -tarea 88, docs/tarea88.txt, 6.1 a 6.4-. Con el interruptor apagado no se llama a
  // nada de Gestos: ni preparar. apto: 'sinProbar' hasta que preparar responde.
  const [gestosApto, setGestosApto] = useState<'sinProbar' | 'si' | 'no'>('sinProbar')
  // -tarea 104, lámina c- El modelo de gestos a pedido. pidiendoGestos: se encendió el interruptor y se
  // espera el modelo -el interruptor se ve encendido-; quiereGestosRef: si lo apagan mientras baja, no
  // se enciende al terminar. Sin el modelo, gestosAlGrabar NO se enciende -lib/gestos.ts, encenderGestos-.
  const [modeloGestos, setModeloGestos] = useState<EstadoModeloGestos>({ estado: 'nada' })
  const [pidiendoGestos, setPidiendoGestos] = useState(false)
  const quiereGestosRef = useRef(false)
  function alCambiarGestos(v: boolean) {
    hapticaSeleccion()
    if (!v) {
      quiereGestosRef.current = false
      setPidiendoGestos(false)
      setModeloGestos({ estado: 'nada' })
      setGestosAlGrabar(false)
      return
    }
    quiereGestosRef.current = true
    setPidiendoGestos(true)
    encenderGestos({
      asegurar: asegurarModeloGestos,
      alCambiar: (e) => {
        if (montadoRef.current) setModeloGestos(e)
      },
      encender: () => setGestosAlGrabar(true),
      sigueQueriendo: () => quiereGestosRef.current && montadoRef.current
    }).finally(() => {
      if (montadoRef.current) setPidiendoGestos(false)
    })
  }
  const motivoSinGestos: 'soloFrontal' | 'noDisponible' | null =
    ladoCamara === 'trasera' ? 'soloFrontal' : gestosApto === 'no' ? 'noDisponible' : null
  const quiereGestos = gestosAlGrabar && conCamara && vista === 'lectura' && ladoCamara === 'frontal' && camaraActiva
  // -tarea 88, segunda vuelta, 04-10-2026- «No disponible» falso: sin vista previa todavía, o con un cuadro
  // negro, se vuelve a intentar mientras la cámara siga encendida -lib/gestos.ts, decidirPreparar-. El lado
  // nativo guarda el reconocedor: los intentos no crean otro. Se suelta al salir, si se llamó a preparar.
  // Antes: una sola llamada a preparar, y ok false dejaba 'no' hasta que cambiara quiereGestos:
  //   Gestos.preparar().then((r) => { preparado = !!(r && r.ok); ... if (vigente) setGestosApto(preparado ? 'si' : 'no') ... })
  //     .catch(() => { if (vigente) setGestosApto('no') })
  //   y en la limpieza: if (preparado) Gestos.soltar().
  useEffect(() => {
    if (!quiereGestos) return
    let vigente = true
    let llamado = false
    let negros = 0
    let intentos = 0
    let timer: number | null = null
    const intentar = () => {
      timer = null
      llamado = true
      intentos++
      Gestos.preparar()
        .then((r) => {
          if (!vigente) return
          negros = r && r.estado === 'negro' ? negros + 1 : 0
          const d = decidirPreparar(r, negros)
          console.info('Sigo88', `gestos preparar intento=${intentos} ok=${!!(r && r.ok)} estado=${r?.estado ?? '-'}${r && r.motivo ? ` motivo=${r.motivo}` : ''} decide=${d}`)
          if (d === 'reintentar') {
            timer = window.setTimeout(intentar, MS_ENTRE_INTENTOS_PREPARAR)
            return
          }
          setGestosApto(d)
        })
        .catch((e: any) => {
          console.info('Sigo88', `gestos preparar falló: ${e?.message || e}`)
          if (vigente) setGestosApto('no')
        })
    }
    // -tarea 104- Primero el modelo: quien ya tenía los gestos encendidos de antes -0.9.0, cuando el
    // modelo venía con la instalación- lo baja aquí, con el avance en la fila. Sin internet el
    // interruptor se apaga y la fila lo dice. Antes: intentar()
    encenderGestos({
      asegurar: asegurarModeloGestos,
      alCambiar: (e) => {
        if (vigente) setModeloGestos(e)
      },
      encender: intentar,
      sigueQueriendo: () => vigente
    }).then((encendido) => {
      if (vigente && !encendido) setGestosAlGrabar(false)
    })
    return () => {
      vigente = false
      if (timer !== null) window.clearTimeout(timer)
      if (llamado) {
        console.info('Sigo88', 'gestos soltar')
        Gestos.soltar().catch(() => {})
      }
    }
  }, [quiereGestos])

  // EL VIGÍA Y SU LAZO: setInterval de 100 ms solo con el vigía activo; nunca dos pedidos en vuelo.
  const vigiaActivo = quiereGestos && grabandoVideo && gestosApto === 'si'
  const vigiaActivoRef = useRef(false)
  vigiaActivoRef.current = vigiaActivo
  const vigiaRef = useRef<Vigia>(vigiaNuevo(0))
  function oirVozParaGestos(tipo: 'parcial' | 'final', texto: string) {
    // -tarea 88, segunda vuelta- El FINAL lleva el fin de su última palabra, ya en Date.now() -lo convierte
    // tomarFinUltimaPalabraEpochMs una sola vez-. Se toma con cada FINAL, aun con el vigía apagado, para
    // que un fin viejo no quede para el FINAL siguiente. Antes:
    // const r = tipo === 'parcial' ? oirParcial(vigiaRef.current, texto, Date.now()) : oirFinal(vigiaRef.current, texto, Date.now())
    const finPalabra = tipo === 'final' ? tomarFinUltimaPalabraEpochMs() : null
    if (!vigiaActivoRef.current) return
    const r = tipo === 'parcial' ? oirParcial(vigiaRef.current, texto, Date.now()) : oirFinal(vigiaRef.current, texto, Date.now(), finPalabra)
    vigiaRef.current = r.vigia
    if (r.cambio) console.info('Sigo88', `vigia voz ${tipo} cambia`)
    if (tipo === 'final') {
      const fv = msDelVideo(r.vigia.finVozMs)
      console.info('Sigo88', `vigia final cambio=${r.cambio} conHora=${finPalabra !== null} finVozVideoMs=${fv ?? '-'}`)
    }
  }
  useEffect(() => {
    if (!vigiaActivo) return
    let vigente = true
    let confirmador = confirmadorNuevo()
    let pidiendo = false
    vigiaRef.current = vigiaNuevo(Date.now())
    const id = setInterval(() => {
      const ahora = Date.now()
      const e = estadoPausaRef.current
      const estado = e.tipo === 'pausada' ? 'pausada' : e.tipo === 'confirmando' ? 'confirmando' : 'grabando'
      if (!debePedir(vigiaRef.current, { activo: true, estado }, ahora)) {
        if (pidiendo && estado === 'grabando' && !vigiaRef.current.enVuelo && ahora - vigiaRef.current.ultimoCambioMs < 2000) pidiendo = false
        return
      }
      if (!pidiendo) {
        pidiendo = true
        console.info('Sigo88', `vigia empieza a pedir cuadros estado=${estado}`)
      }
      vigiaRef.current = alPedir(vigiaRef.current, ahora)
      Gestos.revisarCuadro()
        .then((r) => {
          if (!vigente) return
          vigiaRef.current = alResponder(vigiaRef.current)
          const sale = revisarGesto(confirmador, r)
          confirmador = sale.confirmador
          console.info('Sigo88', `revision etiqueta=${r.etiqueta} puntaje=${r.puntaje} msCuadro=${r.msCuadro ?? '-'} msReconocer=${r.msReconocer ?? '-'} estado=${estadoPausaRef.current.tipo}`)
          if (sale.confirmado) {
            const c = sale.confirmado
            // -tarea 88, segunda vuelta- Con finVozMs: la palma corta desde el fin de la última palabra.
            // Antes: { tipo: 'gesto', gesto: c.gesto, tMs: c.tMs, vistoDesdeMs: c.vistoDesdeMs }
            void despacharRef.current({ tipo: 'gesto', gesto: c.gesto, tMs: c.tMs, vistoDesdeMs: c.vistoDesdeMs, finVozMs: vigiaRef.current.finVozMs })
          }
        })
        .catch(() => {
          if (vigente) vigiaRef.current = alResponder(vigiaRef.current)
        })
    }, 100)
    return () => {
      vigente = false
      clearInterval(id)
    }
  }, [vigiaActivo])

  let textoFreno = ''
  if (estadoModo === 'BUSCANDO') {
    textoFreno = 'Buscando tu posición...'
  } else if (estadoModo === 'DETENIDO') {
    textoFreno = 'Detenido'
  } else if (!avanzando && motivoFreno) {
    if (motivoFreno === 'silencio') textoFreno = 'esperando voz'
    else if (motivoFreno === 'sin-calce') textoFreno = 'no reconozco lo que lees'
    // Aquí estaban 'adelantado, espero', 'fin de línea, espero' y 'fin de bloque, espero': los frenos de la
    // correa y de fin de línea y de bloque del motor viejo. Salieron en G6: el modelo no los tiene.
  }

  // LA TARJETA O LA PILDORA SE CONVIERTE EN LA PANTALLA DE LECTURA.
  //
  // La medicion es una sola, en el toque: BibliotecaView o EditorView manda el
  // rectangulo de la tarjeta o del boton "Leer", y aca se traduce a los cuatro huecos
  // que pide inset(). El motivo de recortar en vez de agrandar esta escrito arriba de
  // @keyframes revelarLectura.
  const huecoEntrada = (rectTarjeta && typeof window !== 'undefined')
    ? {
        arriba: Math.max(0, rectTarjeta.top),
        izquierda: Math.max(0, rectTarjeta.left),
        derecha: Math.max(0, window.innerWidth - rectTarjeta.right),
        abajo: Math.max(0, window.innerHeight - rectTarjeta.bottom)
      }
    : null

  const hayTransformacionDeEntrada = !movimientoApagado()
    && huecoEntrada !== null

  // UN RIEL DEL TELÉFONO DE LADO AL LEER -tarea 82, A4, 29-09-2026-. De lado envuelve los botones
  // en su riel -el fondo del tema, o vidrio con la cámara detrás-; en vertical los deja tal cual,
  // sin envoltorio, para que la pantalla vertical no cambie ni un elemento. hayBoton: el riel
  // izquierdo de Grabar sin pausa no tiene nada que mostrar y no se dibuja.
  const enRiel = (lado: 'izquierdo' | 'derecho', hayBoton: boolean, hijos: React.ReactNode) => {
    if (!horizontal) return hijos
    if (!hayBoton) return null
    const sobreImagen = camaraActiva && fondoToma === 'detras'
    return (
      <div
        data-testid={`riel-${lado}`}
        className={`riel-lectura riel-${lado}${lado === 'izquierdo' && conCamara ? ' riel-grabar' : ''}${sobreImagen ? ' sobre-imagen' : ''}`}
      >
        <div className="riel-fondo" aria-hidden="true" />
        {hijos}
      </div>
    )
  }

  // Dónde empieza y termina la columna, para centrar el aviso en ella -AvisoBreve-. Las mismas
  // variables que usa TeleprompterView para el relleno de la columna.
  const columnaDelAviso = () => {
    const rielIzq = conCamara ? 'var(--riel-izq-grabar)' : 'var(--riel-izq-leer)'
    const conRecuadro = camaraActiva && fondoToma === 'recuadro'
    // 31-10-2026, recuadro-abajo-ancho: con el recuadro ABAJO en teléfono de lado
    // no hay carril (CSS pone --carril-recuadro-h: 0 en [data-recuadro=abajo]), pero
    // el aviso vive fuera de ese atributo, así que aquí tampoco se suma el carril.
    // Con el recuadro ARRIBA el carril sigue. Antes: se sumaba el carril en las
    // cuatro esquinas siempre que hubiera recuadro.
    const { izquierda: recuadroIzq, derecha: recuadroDer } = ladosCarrilAviso({
      layout,
      conRecuadro,
      esquina: esquinaRecuadroActual
    })
    return {
      izquierda: `calc(${rielIzq}${recuadroIzq ? ' + var(--carril-recuadro-h)' : ''} + env(safe-area-inset-left, 0px))`,
      derecha: `calc(var(--riel-der)${recuadroDer ? ' + var(--carril-recuadro-h)' : ''} + env(safe-area-inset-right, 0px))`
    }
  }

  // LOS BOTONES DE LEER CON CONTROLES, ARMADOS UNA VEZ -tarea 83, 30-09-2026-. Hasta la 82 vivían
  // escritos adentro del bloque de los controles, y con la tableta el mismo botón va en tres
  // envoltorios: flotando en vertical, en un riel de lado, o en la barra y el dock de la tableta
  // vertical. Se arman acá para que haya una sola copia de cada uno, con su testid. En tableta el
  // lugar exacto lo pone styles-tableta.css -tab-boton-izq y tab-boton-der-: un estilo en línea le
  // ganaría a la hoja.
  //
  // Cada boton flotante lleva data-duracion-entra y data-duracion-sale: son
  // los tiempos de su entrada y su salida, y T201 de tarea45 los lee de aca.
  // Antes los llevaba el cajon panel-controles-lectura, que la 70 elimino.
  // Si se sacan, esa prueba se pone roja: no ponerle valores por omision.
  const lugarEnLinea = (lugar: React.CSSProperties): React.CSSProperties => (tableta ? {} : lugar)
  const botonSalirLectura = (
                <button
                  data-testid="btn-salir-lectura"
                  data-duracion-entra={MS_CHICO}
                  data-duracion-sale={MS_PANTALLA}
                  type="button"
                  className={`btn-deformable btn-flotante-40${tableta ? ' tab-boton-izq' : ''}`}
                  aria-label={t('salir')}
                  onClick={async (e) => {
                    e.stopPropagation()
                    hapticaToqueMedio()
                    const duracionMs = tInicioLecturaMs ? performance.now() - tInicioLecturaMs : null
                    const resumen = await handleStop()
                    // Antes: if (!resumen) avisarFinDeToma(duracionMs)
                    if (resumen === null) avisarFinDeToma(duracionMs)
                  }}
                  style={{
                    ...lugarEnLinea({
                      position: 'absolute',
                      top: 'calc(8px + env(safe-area-inset-top, 0px))',
                      // 29-09-2026, tarea 82: de lado, a 12 del borde, donde está el ‹ de LISTO.
                      left: horizontal ? 'calc(12px + env(safe-area-inset-left, 0px))' : 'calc(8px + env(safe-area-inset-left, 0px))'
                    }),
                    zIndex: 100,
                    // -controles-que-se-desvanecen, corrección 1- Relleno backwards y no forwards, como PanelAjustes: terminada,
                    // la animación no deja la opacidad congelada en 1 y la salida -opacity, styles.css- puede bajarla.
                    // Antes: animation: movimientoApagado() ? 'none' : `panelControlesEntra ${MS_CHICO}ms ${CURVA_ENTRA} forwards`
                    animation: movimientoApagado() ? 'none' : `panelControlesEntra ${MS_CHICO}ms ${CURVA_ENTRA} backwards`
                  }}
                >
                  <IconoAtras tamano={20} />
                </button>
  )

  const botonDescartarToma = (
                <button
                  data-testid="btn-descartar-toma"
                  data-duracion-entra={MS_CHICO}
                  data-duracion-sale={MS_PANTALLA}
                  data-confirmando={confirmandoDescarte ? 'si' : 'no'}
                  type="button"
                  // -tarea 83, parte B, 04-10-2026- EL TACHO VA EN LA FILA DE LA TOMA, a la derecha de
                  // Parar, a 56 como la pausa -fila-toma, styles.css-. Antes, en una esquina de arriba:
                  //   className={`btn-deformable btn-flotante-40${tableta ? ' tab-boton-izq' : ''}`}
                  className="btn-deformable btn-flotante-56 fila-toma-tacho"
                  // Antes: aria-label={t('descartarToma')}
                  aria-label={confirmandoDescarte ? t('confirmarDescartar') : t('descartarToma')}
                  onClick={async (e) => {
                    e.stopPropagation()
                    // -tarea 88- Por la máquina: en pausa pide el "¿Seguro?", y confirmando borra. Durante
                    // la cuenta de la palma, la corta. Antes:
                    //   if (!confirmandoDescarte) setConfirmandoDescarte(true)
                    //   else { setConfirmandoDescarte(false); await handleDescartarToma() }
                    await despachar({ tipo: 'tacho' })
                  }}
                  style={{
                    // -tarea 83, parte B- Sin lugar en línea: lo pone la celda de la fila. Antes:
                    //   ...lugarEnLinea({ position: 'absolute', top: 'calc(8px + env(safe-area-inset-top, 0px))',
                    //     left: horizontal ? 'calc(12px + …)' : 'calc(8px + …)' }),
                    //   con el comentario «29-09-2026, tarea 82: de lado, a 12 del borde, en el riel izquierdo.»
                    zIndex: 100,
                    // Ancho fijo y no 'auto': CSS no anima un ancho hacia 'auto', salta de golpe,
                    // y la 11.6 pide que el tacho se abra con una transicion de MS_CHICO.
                    // 96 le alcanza a '¿Seguro?' en negrita con su aire a los lados; 'Sure?' es
                    // mas corto.
                    // 40 cerrado desde el 24-09-2026: las esquinas de arriba miden lo
                    // mismo que la pausa de la otra esquina -btn-flotante-40-.
                    // -tarea 83, parte B, 04-10-2026- 56 cerrado, como la pausa a la izquierda de Parar
                    // -docs/lo-que-hay-que-saber.txt, la regla de tamaños-; abierto sigue en 96, con el
                    // alto de 56. Antes: width: confirmandoDescarte ? 96 : 40.
                    width: confirmandoDescarte ? 96 : 56,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    padding: confirmandoDescarte ? '0 var(--aire-2)' : 0,
                    borderColor: confirmandoDescarte ? 'var(--color-grabando)' : undefined,
                    color: confirmandoDescarte ? 'var(--color-grabando-texto)' : undefined,
                    fontSize: 'var(--texto-meta)',
                    fontWeight: confirmandoDescarte ? 'bold' : 'normal',
                    // Un transition en linea pisa el de .btn-deformable -styles.css- y el
                    // tacho se apretaria de golpe, sin el resorte de sus hermanos. Por eso
                    // se repiten aca el border-radius y el transform con la misma curva.
                    transition: movimientoApagado()
                      ? 'none'
                      : `width ${MS_CHICO}ms ${CURVA_ENTRA}, border-radius ${MS_CHICO}ms ${CURVA_RESORTE}, transform ${MS_CHICO}ms ${CURVA_RESORTE}`,
                    // -controles-que-se-desvanecen, corrección 1- Relleno backwards y no forwards, como PanelAjustes: terminada,
                    // la animación no deja la opacidad congelada en 1 y la salida -opacity, styles.css- puede bajarla.
                    // Antes: animation: movimientoApagado() ? 'none' : `panelControlesEntra ${MS_CHICO}ms ${CURVA_ENTRA} forwards`
                    animation: movimientoApagado() ? 'none' : `panelControlesEntra ${MS_CHICO}ms ${CURVA_ENTRA} backwards`
                  }}
                >
                  {/* -tarea 83, parte B- El ícono a 24, el de los botones de 56 -FAB de Material 3-.
                      Antes: {confirmandoDescarte ? t('seguro') : <IconoTacho tamano={24} />} */}
                  {confirmandoDescarte ? t('confirmarDescartar') : <IconoTacho tamano={24} />}
                </button>
  )

  const botonPausaLectura = (
              <button
                data-testid="btn-pausa-lectura"
                data-duracion-entra={MS_CHICO}
                data-duracion-sale={MS_PANTALLA}
                type="button"
                // -tarea 83, parte B, 04-10-2026- LA PAUSA VA AL LADO DE PARAR. Javier, queriendo
                // pausar, apretaba Parar: la pausa era de 40 en una esquina de arriba y Parar el botón
                // grande. Ahora es de 56 -el botón flotante de Material 3, m3.material.io/components/
                // floating-action-button/specs- a la izquierda de Parar en la misma fila, o encima de
                // él en la columna de lado -fila-toma, styles.css-. Antes:
                //   className={`btn-deformable btn-flotante-40${tableta ? ' tab-boton-der' : ''}`}
                className="btn-deformable btn-flotante-56"
                aria-label={enPausa ? t('seguir') : t('pausa')}
                onClick={async (e) => {
                  e.stopPropagation()
                  // -tarea 88- Confirmando, 'alternar' reanuda y deja el tacho cerrado: lo hace la
                  // máquina. Antes: setConfirmandoDescarte(false) antes de handleTogglePausa().
                  await handleTogglePausa()
                }}
                style={{
                  // -tarea 83, parte B- Sin lugar en línea: lo pone la celda de la fila. Antes:
                  //   ...lugarEnLinea({ position: 'absolute', top: 'calc(8px + env(safe-area-inset-top, 0px))',
                  //     right: horizontal ? 'calc((var(--riel-der) - 40px) / 2 + …)' : 'calc(8px + …)' }),
                  //   con el comentario «29-09-2026, tarea 82: de lado, centrada en el riel derecho -(124 - 40) / 2-.»
                  zIndex: 100,
                  // -controles-que-se-desvanecen, corrección 1- Relleno backwards y no forwards, como PanelAjustes: terminada,
                  // la animación no deja la opacidad congelada en 1 y la salida -opacity, styles.css- puede bajarla.
                  // Antes: animation: movimientoApagado() ? 'none' : `panelControlesEntra ${MS_CHICO}ms ${CURVA_ENTRA} forwards`
                  animation: movimientoApagado() ? 'none' : `panelControlesEntra ${MS_CHICO}ms ${CURVA_ENTRA} backwards`
                }}
              >
                {/* -tarea 83, parte B- A 24, el ícono del botón de 56. En pausa el mismo botón es
                    Seguir. Antes: tamano={20} en los dos. */}
                {/* Antes: {enPausa ? <IconoEmpezar tamano={24} /> : <IconoPausa tamano={24} />} */}
                <IconoEmpezarAPausa esPlay={enPausa} tamano={24} />
              </button>
  )

  const botonPararLectura = (
                <button
                  data-testid="btn-parar-lectura"
                  disabled={guardandoTomaVisible}
                  data-duracion-entra={MS_CHICO}
                  data-duracion-sale={MS_PANTALLA}
                  type="button"
                  className="btn-deformable btn-flotante-72 btn-flotante-rojo"
                  aria-label={t('parar')}
                  onClick={async (e) => {
                    e.stopPropagation()
                    hapticaToqueMedio()
                    const duracionMs = tInicioLecturaMs ? performance.now() - tInicioLecturaMs : null
                    const resumen = await handleStop()
                    // Antes: if (!resumen) avisarFinDeToma(duracionMs)
                    if (resumen === null) avisarFinDeToma(duracionMs)
                  }}
                  style={{
                    pointerEvents: 'auto',
                    // -controles-que-se-desvanecen, corrección 1- Relleno backwards y no forwards, como PanelAjustes: terminada,
                    // la animación no deja la opacidad congelada en 1 y la salida -opacity, styles.css- puede bajarla.
                    // Antes: animation: movimientoApagado() ? 'none' : `panelControlesEntra ${MS_CHICO}ms ${CURVA_ENTRA} forwards`
                    animation: movimientoApagado() ? 'none' : `panelControlesEntra ${MS_CHICO}ms ${CURVA_ENTRA} backwards`
                  }}
                >
                  {/* 44 y no 26: IconoParar dibuja su cuadrado en 12 de las 24 unidades de la
                      grilla, como los demas iconos dejan aire. A 44 el cuadrado mide los 22 px
                      que pide la 11.3 del encargo 70, y el redondeo queda en unos 3 px. */}
                  <IconoParar tamano={44} />
                </button>
  )

  // LA FILA DE LA TOMA -tarea 83, parte B, 04-10-2026, boceto aprobado: docs/pantallas/tarea83/
  // controles-*.png-. Lo estándar de las cámaras de los teléfonos: Parar al centro, a 72 y rojo; la
  // pausa a su izquierda, a 56; en pausa, el tacho a su derecha, también a 56. De pie es una fila; de
  // lado -teléfono y tableta- una columna en el riel derecho: la pausa encima de Parar y el tacho
  // debajo. Tres celdas fijas -56, 72, 56- con 32 entre ellas -.fila-toma, styles.css-: sin el tacho la
  // tercera queda vacía y Parar no se corre del centro. En Leer no hay tacho.
  const filaDeLaToma = (
    <div data-testid="fila-toma" className={`fila-toma${horizontal ? ' en-columna' : ''}`}>
      {botonPausaLectura}
      {botonPararLectura}
      {conCamara && enPausa ? botonDescartarToma : <span className="fila-toma-hueco" aria-hidden="true" />}
    </div>
  )

  // EL BORDE DEL MARCO DE LA APP -atrás predictivo, 11-10-2026-: el relleno del contenedor de abajo, en un
  // solo lugar. Lo usa también la biblioteca cuando queda debajo del editor, fuera del flujo: así detrás se
  // ve donde va a quedar al volver.
  const bordeMarco = {
    arriba: 'calc(16px + env(safe-area-inset-top, 0px))',
    abajo: 'calc(16px + env(safe-area-inset-bottom, 0px))',
    izquierda: 'calc(16px + env(safe-area-inset-left, 0px))',
    derecha: 'calc(16px + env(safe-area-inset-right, 0px))'
  }

  return (
    <div
      style={{
        // Antes, con el borde escrito acá:
        // paddingTop: vista === 'lectura' ? 0 : 'calc(16px + env(safe-area-inset-top, 0px))',
        // paddingBottom: vista === 'lectura' ? 0 : 'calc(16px + env(safe-area-inset-bottom, 0px))',
        // paddingLeft: vista === 'lectura' ? 0 : 'calc(16px + env(safe-area-inset-left, 0px))',
        // paddingRight: vista === 'lectura' ? 0 : 'calc(16px + env(safe-area-inset-right, 0px))',
        paddingTop: vista === 'lectura' ? 0 : bordeMarco.arriba,
        paddingBottom: vista === 'lectura' ? 0 : bordeMarco.abajo,
        paddingLeft: vista === 'lectura' ? 0 : bordeMarco.izquierda,
        paddingRight: vista === 'lectura' ? 0 : bordeMarco.derecha,
        // SIN fontFamily AQUI, A PROPOSITO.
        //
        // Esta linea decia fontFamily: 'sans-serif' -la palabra generica- y pisaba
        // la pila del body para TODA la aplicacion. Medido en el navegador el 20 de
        // septiembre de 2026: el body calculaba "Source Sans 3" y todo lo que colgaba
        // de aca calculaba el sans generico del navegador.
        //
        // Aparecio revisando la tarea 55: el boton "Aa" paso de serif a sans y seguia
        // sin ser el nuestro. La familia se define en un solo sitio, el body.
        maxWidth: vista === 'lectura' ? 'none' : 1200,
        margin: '0 auto'
      }}
    >

      {mostrarEntrada && (
        <Entrada
          onFinish={() => setMostrarEntrada(false)}
          desdeSplashNativo={Capacitor.isNativePlatform()}
          puedeAnimar={entradaPuedeAnimar}
        />
      )}

      {(estadoPrecarga === 'descargando' || estadoPrecarga === 'error') && (
        <IndicadorPrecarga
          estadoPrecarga={estadoPrecarga}
          progresoPrecarga={progresoPrecarga}
          errorPrecarga={errorPrecarga}
          reintentarPrecarga={reintentarPrecarga}
          idiomaVoz={idiomaVozGuion}
          oculto={camaraActiva && (fondoToma === 'detras' || fondoToma === 'recuadro') && vista === 'lectura'}
        />
      )}

      {/* HERRAMIENTAS delante -tarea 84, B1-: con --mode play la condición queda en false al armar
          y PanelDiagnostico no llega al paquete. */}
      {HERRAMIENTAS && mostrarDiagnostico && (
        <PanelDiagnostico
          ultimoError={ultimoError}
          errorRepositorio={errorRepositorio}
          camaraActiva={camaraActiva}
          fondoToma={fondoToma}
          vista={vista}
          estadoMotor={estadoMotor}
          modoManual={modoManual}
          motorActivo={motorActivo}
          wakeLockActivo={wakeLockActivo}
          textoFreno={textoFreno}
          usandoMemoriaFallback={usandoMemoriaFallback}
          engine={engine}
          setEngine={setEngine}
          verTranscripcion={verTranscripcion}
          setVerTranscripcion={setVerTranscripcion}
          setMostrarPanelCorpus={setMostrarPanelCorpus}
          setMostrarPanelMediciones={setMostrarPanelMediciones}
        />
      )}

      {/* -atrás predictivo, 11-10-2026- LA BIBLIOTECA QUEDA MONTADA DEBAJO DEL EDITOR, igual que queda debajo
          de Leer y Grabar cuando se llegó desde ella: es lo que se ve detrás mientras el dedo desliza el
          atrás desde el editor. Ahí no recibe toques -pointerEvents none-, TalkBack no la ve -aria-hidden- y
          sale del flujo de la página -position fixed, con el borde del marco-: el editor no se corre. Fuera
          del gesto está escondida -visibility hidden-: el editor no tiene fondo propio y se vería a través.
          Desde Leer o Grabar abiertos desde el editor, detrás se ve el fondo de la app: el editor no queda
          montado.
          Antes: {(vista === 'biblioteca' || (vista === 'lectura' && origenLecturaRef.current === 'biblioteca')) && ( */}
      {(vista === 'biblioteca' || vista === 'editor' || (vista === 'lectura' && origenLecturaRef.current === 'biblioteca')) && (
        // -cuenta-321, 0, 22-12-2026- Detrás de Leer y Grabar la portada no repite su entrada: solo se oscurece, como
        // hasta hoy -ver sinEntrada en movimiento.tsx-. Al volver a ella y al ir al editor, la entrada sigue igual.
        // Antes: <Pantalla direccion={direccion}>
        <Pantalla direccion={direccion} sinEntrada={vista === 'lectura'}>
          <BibliotecaView
            primeraVez={primeraVez}
            // -apertura, 22-12-2026- Mientras no se sepa, la portada no dice que no hay guiones ni tomas.
            guionesSabidos={guionesSabidos}
            tomasSabidas={tomasSabidas}
            guiones={guionesResumen.filter((g) => !idsPendientesBorrado.includes(g.id))}
            onAbrir={handleAbrirGuion}
            onLeerDirecto={handleLeerDirecto}
            onGrabarDirecto={handleGrabarDirecto}
            onCrearNuevo={handleCrearNuevoGuion}
            mostrarBotonCrear={vista === 'biblioteca'}
            onBorrar={handleBorrarGuion}
            onArchivar={handleArchivarGuion}
            onBuscarGuionCompleto={(id) => repoRef.current.abrir(id)}
            onToggleDiagnostico={() => setMostrarDiagnostico((prev) => !prev)}
            medirLectura={medirLectura}
            setMedirLectura={setMedirLectura}
            tema={tema}
            setTema={setTema}
            onAbrirAjustes={() => handleAbrirAjustes('portada')}
            // -atrás predictivo- Con la biblioteca debajo del editor, su cierre no se registra: en el editor
            // cerrarModalRef queda vacío, como cuando la biblioteca se desmontaba, y un menú olvidado ahí
            // abajo no se traga el atrás. Junto con el cierre llega si hay algo abierto -lib/atrasPredictivo-.
            // Antes: onRegistrarCerrarModal={(fn) => { cerrarModalRef.current = fn }}
            onRegistrarCerrarModal={vista === 'editor' ? undefined : (fn, hayAbierto) => {
              cerrarModalRef.current = fn
              setMenuBibliotecaAbierto(hayAbierto === true)
            }}
            aria-hidden={vista === 'editor' ? true : undefined}
            // -ajustes-accesible, 25-10-2026- Con el panel de Ajustes abierto desde la portada, la portada queda
            // escondida para TalkBack y el agente: el panel es un diálogo modal -PanelAjustes, esDialogoDeAjustes-.
            // Solo el atributo: el panel, sus menús, sus diálogos y los avisos viven fuera de la portada.
            ocultaPorAjustes={ajustesAbiertos && origenAjustes === 'portada'}
            // -cuadro pequeño, 0.1, 22-12-2026- Tapada por la lectura, Grabar, el editor, el visor de la toma o Ajustes: las
            // pistas de la portada se cierran y no abren. Detrás de Leer y Grabar la portada no tiene aria-hidden, y no se le
            // pone: cambiaría lo que lee TalkBack.
            tapada={vista !== 'biblioteca' || grabacionAbierta !== null || ajustesAbiertos}
            grabaciones={grabaciones}
            onAbrirGrabacion={(g) => setGrabacionAbierta(g)}
            onBorrarGrabacion={async (id) => {
              const actual = grabaciones.find((g) => g.id === id)
              try {
                if (actual) await borrarGrabacionEnDisco(actual)
                await repoGrabacionesRef.current.borrar(id)
                setGrabaciones(await repoGrabacionesRef.current.listar())
              } catch (e) {
                console.warn('[App] no se pudo borrar la toma:', e)
              }
              if (grabacionAbierta && grabacionAbierta.id === id) setGrabacionAbierta(null)
            }}
            onBorrarTomas={handleBorrarTomas}
            style={{
              // La biblioteca se oscurece MIENTRAS crece la ventana, no de golpe: un
              // apagon instantaneo se lee como un corte, que es justo lo que la
              // transformacion existe para evitar.
              // -atrás predictivo- Mientras el dedo desliza el atrás desde LISTO, la biblioteca se aclara
              // con el avance: es lo que se ve detrás, y a 0.15 casi no se veía. Arrastrando, sin
              // transición -sigue al dedo-; al cancelar o confirmar, con la de la pantalla que se mueve.
              // Antes: filter: vista === 'lectura' ? 'brightness(0.15)' : 'none',
              filter: vista === 'lectura'
                ? `brightness(${gestoEnLectura ? 0.15 + 0.85 * avanceVisibleAtras(gestoEnLectura) : 0.15})`
                : 'none',
              display: (camaraActiva && (fondoToma === 'detras' || fondoToma === 'recuadro') && vista === 'lectura') ? 'none' : undefined,
              // Antes: transition: movimientoApagado() ? 'none' : `filter ${MS_PANTALLA}ms ${CURVA_ENTRA}`,
              transition: movimientoApagado()
                ? 'none'
                : gestoEnLectura
                  ? (transicionAtras(gestoEnLectura) ? `filter ${transicionAtras(gestoEnLectura)}` : 'none')
                  : `filter ${MS_PANTALLA}ms ${CURVA_ENTRA}`,
              // Antes: pointerEvents: vista === 'lectura' ? 'none' : 'auto'
              pointerEvents: vista !== 'biblioteca' ? 'none' : 'auto',
              ...(vista === 'editor'
                ? {
                    position: 'fixed',
                    top: bordeMarco.arriba,
                    left: bordeMarco.izquierda,
                    right: bordeMarco.derecha,
                    visibility: gestoEnEditor ? 'visible' : 'hidden'
                  }
                : {}),
              // -botón al centro, 21-12-2026- EN LEER, LA BIBLIOTECA CONSERVA SU MARCO. Leer se dibuja sin el relleno del
              // contenedor de abajo -paddingLeft y paddingRight en 0, para llegar al borde-, y la biblioteca que queda
              // detrás, oscurecida, perdía con él sus 16 de cada lado: la luz de la marca -.portada-luz-marca, que sale
              // 16 a los lados a propósito- y el engranaje pasaban el borde de la pantalla, la página medía 428 en un
              // teléfono de 412 y la WebView centraba Leer en 428: el botón de empezar, el panel y las ventanitas de las
              // fichas quedaban 8 px a la derecha. Medido en el navegador a 360 y 412, entrando desde la portada. En
              // Grabar no pasaba porque con la cámara la biblioteca no se dibuja -display none, arriba-. Con este ancho
              // la biblioteca queda donde estaba en la portada, y la página mide lo que mide la pantalla. Antes, sin esto.
              ...(vista === 'lectura'
                ? { width: `calc(100% - ${bordeMarco.izquierda} - ${bordeMarco.derecha})` }
                : {})
            }}
          />
        </Pantalla>
      )}

      {/* -atrás predictivo, 11-10-2026- EL EDITOR EN SU MARCO MIENTRAS DURA EL GESTO. El editor vive en el
          flujo de la página -la página entera es la que se desplaza- y su barra de Leer y Grabar es fija:
          achicar el editor en su lugar dejaría la barra pegada al fondo del guion, porque un transform
          vuelve a su caja la referencia de lo fijo -razonado, no probado: no hay teléfono en la nube-.
          Mientras el dedo desliza, el marco pasa a fijo, del
          tamaño de la pantalla, con el fondo de la app, y es él lo que se achica; el editor se queda donde
          estaba -top, left y ancho medidos al empezar- y la barra queda abajo, en el marco. El hueco
          sostiene el alto de la página para que el desplazamiento no se pierda: al cancelar, el editor
          vuelve al flujo en el mismo lugar. Fuera del gesto, los dos divs no tienen estilo.
          Antes, sin el hueco, sin el marco y sin el style de EditorView -las demás props, iguales-:
          {vista === 'editor' && guionActual && (
            <Pantalla direccion={direccion}>
              <EditorView
                guion={guionActual}
                ...
              />
            </Pantalla>
          )} */}
      {/* -ajustes-accesible, 25-10-2026- Con el panel de Ajustes abierto desde el editor, el editor queda
          escondido para TalkBack y el agente -aria-hidden en el hueco, el contenedor de afuera-: el panel es un
          diálogo modal y vive fuera de él, como sus menús, sus diálogos y los avisos. Nada visual ni táctil.
          Antes: <div ref={huecoEditorRef} style={gestoEnEditor?.editor ? { height: gestoEnEditor.editor.altoHueco } : undefined}> */}
      {vista === 'editor' && guionActual && (
        <div
          ref={huecoEditorRef}
          aria-hidden={ajustesAbiertos && origenAjustes === 'editor' ? true : undefined}
          style={gestoEnEditor?.editor ? { height: gestoEnEditor.editor.altoHueco } : undefined}>
        <div
          ref={marcoEditorRef}
          style={gestoEnEditor
            ? { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'var(--bg-suelo)', ...estiloAtras(gestoEnEditor) }
            : undefined}
        >
        <Pantalla direccion={direccion}>
          <EditorView
            editorRef={editorRef}
            style={gestoEnEditor?.editor
              ? { position: 'absolute', top: gestoEnEditor.editor.arriba, left: gestoEnEditor.editor.izquierda, width: gestoEnEditor.editor.ancho, margin: 0 }
              : undefined}
            guion={guionActual}
            onChangeGuion={(nuevoG) => {
              guionModificadoRef.current = true
              setGuionActual(nuevoG)
            }}
            onVolverBiblioteca={() => { salirDelEditor() }}
            mostrarAviso={mostrarAviso}
            onBorrar={handleBorrarGuion}
            onArchivar={handleArchivarGuion}
            onEntrarLectura={(rect) => handleEntrarLectura('editor', rect, false)}
            onEntrarGrabar={(rect) => handleEntrarLectura('editor', rect, true)}
            fontSize={fontSize}
            onLetraMenos={handleLetraMenos}
            onLetraMas={handleLetraMas}
            marginPercent={marginPercent}
            setMarginPercent={setMarginPercent}
            columnaAngosta={columnaAngosta}
            setColumnaAngosta={setColumnaAngosta}
            colorFondo={colorFondo}
            setColorFondo={setColorFondo}
            colorLetra={colorLetra}
            setColorLetra={setColorLetra}
            tipoFuente={tipoFuente}
            setTipoFuente={setTipoFuente}
            onAbrirAjustes={() => handleAbrirAjustes('editor')}
            /* Antes:
            onRegistrarCerrarModal={(fn) => { cerrarModalRef.current = fn }} */
            onRegistrarCerrarModal={(fn, hayAbierto) => {
              cerrarModalRef.current = fn
              setSeleccionEditorAbierta(hayAbierto === true)
            }}
            // LAS TOMAS DE ESTE GUION, de la más nueva a la más vieja -tarea 76, 28-09-2026-.
            // Salen de grabaciones, el mismo estado de la tira: al borrar la última desde el
            // reproductor, la lista se vuelve a leer y la banda se va sola. El reproductor se
            // dibuja encima de cualquier vista -ReproductorGrabacion, más abajo-: el editor queda
            // montado debajo, con su texto y su desplazamiento, y al cerrarlo está como estaba.
            tomas={grabaciones
              .filter((g) => g.guionId === guionActual.id)
              .sort((a, b) => b.creado - a.creado)}
            onAbrirToma={(g) => setGrabacionAbierta(g)}
          />
        </Pantalla>
        </div>
        </div>
      )}

      {vista === 'lectura' && guionActual && (
        <div
          className="alto-pantalla"
          // 29-09-2026, tarea 82: con el teléfono de lado la superficie lleva .layout-tel-h y los
          // estilos del riel cuelgan de ella -styles-horizontal.css-. Va como un className que
          // pisa al de arriba solo de lado, y no en una sola cadena armada, porque A3
          // -altoPantalla.test.ts- busca el texto className="alto-pantalla" en este archivo y las
          // pruebas de hoy no se tocan. En vertical el elemento queda idéntico.
          // 30-09-2026, tarea 83: en tableta, .layout-tab-v o .layout-tab-h -styles-tableta.css-, por
          // el mismo camino.
          {...((layout !== 'tel-v' ? { className: `alto-pantalla layout-${layout}` } : {}) as { className?: string })}
          // -cuenta-321, 22-12-2026- Lo que la cuenta cambia en la lectura, por CSS -styles.css-: la pastilla del tiempo
          // espera al círculo y, de pie en el teléfono, el texto se desvanece detrás de él. TeleprompterView no se toca.
          // Antes, sin estos atributos.
          data-cuenta={cuentaRegresiva !== null ? 'contando' : salidaCuenta !== null ? 'saliendo' : undefined}
          data-cuenta-controles={cuentaRegresiva !== null && controlesALaVistaEnCuenta ? 'si' : undefined}
          // -avisos de guardado, A3, 22-12-2026- Mientras se lee «Guardando la toma…», el reloj y el micrófono de abajo se
          // apagan en 150 ms, sin moverse -styles.css, [data-guardando]-. Antes, sin este atributo.
          data-guardando={guardandoTomaVisible ? 'si' : undefined}
          data-cuenta-mascara={
            mascaraDeCuenta && lugarDeCuenta
              ? (cuentaRegresiva !== null ? 'si' : salidaCuenta !== null ? 'saliendo' : undefined)
              : undefined
          }
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            // El alto va por la clase .alto-pantalla -100vh y despues 100dvh, styles.css-: 100dvh
            // escrito aca dejaba sin Empezar a los navegadores viejos. 28-09-2026.
            zIndex: 150,
            overflow: 'hidden',
            borderRadius: 0,
            animation: hayTransformacionDeEntrada
              ? `revelarLectura ${MS_PANTALLA}ms ${CURVA_ENTRA}`
              : 'none',
            // Los cuatro huecos que hay entre el borde de la pantalla y la tarjeta o pildora:
            // eso es el recorte del que arranca la ventana.
            '--tarjeta-arriba': huecoEntrada ? `${huecoEntrada.arriba}px` : '0px',
            '--tarjeta-derecha': huecoEntrada ? `${huecoEntrada.derecha}px` : '0px',
            '--tarjeta-abajo': huecoEntrada ? `${huecoEntrada.abajo}px` : '0px',
            '--tarjeta-izquierda': huecoEntrada ? `${huecoEntrada.izquierda}px` : '0px',
            // -cuenta-321- La máscara del texto durante la cuenta, medida desde abajo de contenedor-lectura.
            '--cuenta-mascara-a': mascaraDeCuenta ? `${mascaraDeCuenta.transparenteHasta}px` : '0px',
            '--cuenta-mascara-b': mascaraDeCuenta ? `${mascaraDeCuenta.completoDesde}px` : '0px',
            // -atrás predictivo, 11-10-2026- Mientras el dedo desliza el atrás desde LISTO, la lectura se
            // achica: ya es fija y del tamaño de la pantalla, así que lo fijo de adentro no se mueve.
            // Detrás, la biblioteca si se llegó desde ella; si no, el fondo de la app.
            ...(gestoEnLectura ? estiloAtras(gestoEnLectura) : {})
          } as React.CSSProperties}
        >
          {/* -banda A, 09-11-2026- La entrada pasó al dock: SelectorFlotante, que se pasa a TeleprompterView. Antes:
          {HERRAMIENTAS && Capacitor.isNativePlatform() && estadoToma === 'listo' && !conCamara && !camaraActiva && !fija && (
            <div className="prueba-flotante-casos" role="group" aria-label={t('ventanaFlotante')}>
              <button type="button" disabled={!oyenteFlotanteListo} onClick={() => void abrirHojaFlotante()}>
                <IconoVentanaFlotante />
                {t('ventanaFlotante')}
              </button>
            </div>
          )} */}
          {Capacitor.isNativePlatform() && ventanaFlotanteAbierta && (
            <div className="flotante-panel-sigo" role="status">
              {/* -banda A, 09-11-2026- El ícono y el aviso abajo, donde la banda -arriba- no los tapa. Antes: sin ícono. */}
              <IconoVentanaFlotante tamano={36} />
              <p>{t('lecturaEnVentanaFlotante')}</p>
              {/* -24-11-2026, donde-lees-mide- Sin el botón «Cerrar la ventana»: Javier, se presta a confusión. Para
                  salir de la ventana flotante quedan su «×» y «Volver a Sigo». Antes:
              <button type="button" className="boton-dialogo lleno" onClick={() => void cerrarVentanaDesdeSigo()}>
                {t('cerrarLaVentana')}
              </button> */}
            </div>
          )}
          {/* -controles-que-se-desvanecen- Montados mientras faseControles no es null: también mientras se
              van. Antes: {estadoToma === 'leyendo' && controlesVisibles && ( */}
          {estadoToma === 'leyendo' && faseControles !== null && (
            <div className={`controles-lectura${faseControles === 'entrando' ? ' entrando' : ''}${faseControles === 'saliendo' ? ' saliendo' : ''}`}>
              {/* El velo de abajo, el mismo de LISTO -VeloControles, TeleprompterView.tsx-. */}
              {/* 29-09-2026, tarea 82: de lado no va: los controles aparecen en los rieles,
                  nunca sobre el texto. */}
              {/* 30-09-2026, tarea 83: en tableta tampoco: en vertical los controles vuelven en
                  su barra y su dock, que son franjas propias con su fondo. */}
              {!horizontal && !tabletaVertical && <VeloControles colorFondo={colorFondo} />}
              {/* LOS RIELES AL LEER, DE LADO -tarea 82, A4, 29-09-2026-. Con los controles a la
                  vista aparecen los rieles: a la izquierda salir -Leer- o el tacho -Grabar en
                  pausa-, en el lugar del ‹ de LISTO; a la derecha la pausa arriba y parar al
                  centro, en el lugar de Empezar. El riel izquierdo solo se dibuja si tiene un
                  botón. Los botones son los mismos de vertical, con sus testid: enRiel solo los
                  envuelve. Sin controles no hay rieles, pero la columna no se ensancha: su
                  relleno es el mismo -TeleprompterView-. */}
              {/* LA BARRA Y EL DOCK AL LEER, EN LA TABLETA VERTICAL -tarea 83, 30-09-2026-. Al
                  tocar la pantalla vuelven las dos franjas de LISTO: arriba salir o el tacho a la
                  izquierda y la pausa a la derecha -donde estaba Más, como en hoja-tableta.png-, y
                  abajo parar, centrado en el dock. Son los mismos botones, con sus testid: acá
                  solo cambia el envoltorio. El texto baja los 72 de la barra y el renglón vivo
                  queda justo debajo de ella -TeleprompterView, --tab-texto-arriba-: la barra no
                  se dibuja encima de la palabra viva. */}
              {tabletaVertical ? (
                <>
                  <div
                    data-testid="tab-barra"
                    className={`tab-barra tab-barra-leyendo${camaraActiva && fondoToma === 'detras' ? ' sobre-imagen' : ''}`}
                  >
                    {/* El fondo es una capa aparte, como el del riel: la franja no arma su propio
                        apilamiento y el punto rojo y la pastilla siguen por encima de ella. */}
                    <div className="tab-fondo" aria-hidden="true" />
                    {!conCamara && botonSalirLectura}
                    {/* -tarea 83, parte B- El tacho y la pausa bajan a la fila del dock. Antes:
                        {conCamara && enPausa && botonDescartarToma}
                        {botonPausaLectura} */}
                  </div>
                  <div
                    data-testid="tab-dock"
                    className={`tab-dock tab-dock-leyendo${camaraActiva && fondoToma === 'detras' ? ' sobre-imagen' : ''}`}
                  >
                    <div className="tab-fondo" aria-hidden="true" />
                    {/* -tarea 83, parte B- La fila entera, centrada en el dock. Antes: {botonPararLectura} */}
                    {filaDeLaToma}
                    {/* -tarea 106, 14-10-2026- Antes:
                    {/* -tarea 106- Tableta de pie con Velocidad fija: el control parado NO cabe aquí. Medido
                        en 820 x 1180: mide 195 px de alto y el dock 173; además cae debajo de la pastilla
                        del tiempo, a la derecha. Acostado tampoco cabe entre la fila y la pastilla: hay
                        128 px y pide 174. Queda para que Javier elija -ver el PR-; sin control por ahora. *\/}
                    Javier eligió la opción (a): el control va afuera del dock, abajo. */}
                  </div>
                  {/* -tarea 106, opción (a)- Tableta de pie con Velocidad fija: el control parado contra el
                      borde derecho, apoyado arriba del dock, como en el teléfono de pie. */}
                  {fija && (
                    <div className="sobre-tab-dock">
                      <ControlVelocidadLectura deLado={false} />
                    </div>
                  )}
                </>
              ) : (
                <>
              {/* -tarea 83, parte B- El riel izquierdo queda solo para salir, en Leer: el tacho pasó a la
                  fila. Antes: enRiel('izquierdo', (!conCamara || enPausa), …) con
                  {conCamara && enPausa && botonDescartarToma} adentro. */}
              {/* -tarea 106, lamina 3- Con Velocidad fija, de lado, el control parado va en el riel
                  izquierdo -vacío al leer; en el derecho faltaban ~100 px-. Antes:
                  {enRiel('izquierdo', !conCamara, <> */}
              {enRiel('izquierdo', !conCamara || fija, <>
              {!conCamara && botonSalirLectura}
              {horizontal && fija && (
                <div className="riel-control-velocidad"><ControlVelocidadLectura deLado /></div>
              )}
              </>)}

              {enRiel('derecho', true, <>
              {/* -tarea 83, parte B- La pausa va en la fila, con Parar. Antes: {botonPausaLectura} */}

              {/* 29-09-2026, tarea 82: de lado, parar va al centro del riel derecho, donde estaba
                  Empezar -riel-lugar-centro, styles-horizontal.css-. */}
              <div
                className={horizontal ? 'riel-lugar-centro riel-lugar-leyendo' : undefined}
                style={horizontal ? undefined : {
                  position: 'absolute',
                  bottom: 'calc(var(--circulo-desde-abajo) + env(safe-area-inset-bottom, 0px))',
                  left: 0,
                  right: 0,
                  zIndex: 100,
                  display: 'flex',
                  justifyContent: 'center',
                  pointerEvents: 'none'
                }}
              >
                {/* -tarea 83, parte B- La fila entera: de pie al centro, a la altura de siempre; de lado,
                    en columna al centro del riel derecho. Antes: {botonPararLectura} */}
                {filaDeLaToma}
                {/* -tarea 106, lamina 2- De pie con Velocidad fija: el control parado contra el borde
                    derecho, a la altura de Pausa y Parar -acostado no cabe en la fila: faltan 54 px-. */}
                {!horizontal && fija && <ControlVelocidadLectura deLado={false} />}
              </div>
              </>)}
                </>
              )}
            {/* Antes: </> */}
            </div>
          )}

          <div
            ref={prompterContainerRef}
            className="alto-pantalla"
            style={{
              width: '100%',
              // Alto: .alto-pantalla, mismo motivo que el contenedor de arriba. 28-09-2026.
            background: (camaraActiva && (fondoToma === 'detras' || fondoToma === 'recuadro')) ? 'transparent' : colorFondo,
              overflow: 'hidden',
              position: 'relative',
              transition: movimientoApagado() ? 'none' : `background-color ${MS_PANEL}ms ${CURVA_NORMAL}`
            }}
          >
            <TeleprompterView
              script={guionActual}
              currentBlockIndex={bloqueActual}
              currentLineIndex={lineaActual}
              currentWordIndex={palabraActual}
              fontSize={fontSize}
              marginPercent={marginPercent}
              mirror={mirror}
              lineasZona={lineasZona}
              anclajeZona={anclajeZona}
              motorAvance={motorAvance}
              // Aquí iba modeloMotor -G3-, el modelo aparte para el ancla; salió en G6: el modelo está en motorAvance
              diagnostico={verTranscripcion}
              columnaAngosta={columnaAngosta}
              onLetraMenos={handleLetraMenos}
              onLetraMas={handleLetraMas}
              onElegirLetra={handleElegirLetra}
              onAbrirAjustes={() => handleAbrirAjustes(conCamara ? 'grabar' : 'leer')}
              // -como las mejores, bloque 0, 21-12-2026- La tarjeta del cierre de la primera lectura.
              cierre={cierreLectura?.forma === 'tarjeta' && !conCamara ? (
                <TarjetaCierre
                  duracionMs={cierreLectura.duracionMs}
                  datos={cierreLectura.datos}
                  conPrueba={!tieneSuscripcion()}
                  onEscribir={alEscribirDesdeCierre}
                  onGrabar={alGrabarDesdeCierre}
                  onProbar={alProbarDesdeCierre}
                  onCerrar={() => cerrarCierre('cerrar')}
                />
              ) : null}
              setColumnaAngosta={setColumnaAngosta}
              setMarginPercent={setMarginPercent}
              colorFondo={colorFondo}
              colorLetra={colorLetra}
              tipoFuente={tipoFuente}
              isRecording={isRecording || cuentaRegresiva !== null}
              grabandoVideo={grabandoVideo}
              camaraEncendida={camaraActiva}
            fondoToma={fondoToma}
            recuadroX={recuadroX}
            recuadroY={recuadroY}
              estadoToma={estadoToma}
              conCamara={conCamara}
              setAnclajeZona={(a) => {
                hapticaSeleccion()
                setAnclajeZona(a)
              }}
              setMirror={setMirror}
              mostrarTiempo={mostrarTiempo}
              setMostrarTiempo={setMostrarTiempo}
              setFondoToma={(f) => {
                hapticaSeleccion()
                setFondoToma(f)
              }}
              setRecuadroX={setRecuadroX}
              setRecuadroY={setRecuadroY}
              calidadVideo={calidadVideo}
              // -cuarta vuelta- Armados una vez -setCalidadVideoToma, minutosDisponiblesToma-: los recibe también
              // el panel de Ajustes de la ficha Más. Antes, aquí:
              // setCalidadVideo={(q) => { hapticaSeleccion(); setCalidadVideo(q); fijarCalidadVideo(q) }}
              // minutosDisponibles={bytesLibres !== null ? calcularMinutosDisponibles(bytesLibres, calidadVideo, grabaciones) : null}
              setCalidadVideo={setCalidadVideoToma}
              calidadesSoportadas={calidadesSoportadas}
              minutosDisponibles={minutosDisponiblesToma}
              estabilizar={estabilizar}
              setEstabilizar={handleSetEstabilizar}
              soportaEstabilizacion={estabilizacionSoportada()}
              onVoltear={() => {
                hapticaSeleccion()
                setLadoCamara((l) => (l === 'frontal' ? 'trasera' : 'frontal'))
              }}
              onEmpezar={handleEmpezarDesdeListo}
              // -momento heroe, 18-12-2026- El boton de empezar sigue el arranque: ver arrancandoToma.
              arrancandoToma={arrancandoToma}
              onVolverListo={handleVolverDesdeListo}
              // -banda A, 09-11-2026- El selector de la ventana flotante, en el dock o en el riel. Hasta el 10-11 solo en la APK de
              // prueba y en las mismas condiciones del botón de antes.
              // Antes -2026-11-09-: estadoToma === 'listo' && !conCamara && !camaraActiva && !fija, y flotanteElegido con
              // && !conCamara && !fija. Motivo: el mismo selector va también en el LISTO de Grabar.
              selectorFlotante={Capacitor.isNativePlatform() && estadoToma === 'listo' && !fija
                ? <SelectorFlotante elegido={flotanteElegido} disponible={oyenteFlotanteListo} onCambiar={(v) => { hapticaSeleccion(); setFlotanteElegido(v) }} />
                : undefined}
              flotanteElegido={Capacitor.isNativePlatform() && flotanteElegido && !fija}
              onToggleControles={() => {
                if (estadoToma !== 'leyendo') return
                // -tarea 106- Con Velocidad fija tocar el texto pausa y sigue -con los controles a la
                // vista al pausar-. Con la voz, lo de siempre: muestra u oculta los controles.
                if (fija) {
                  if (!enPausa) setControlesVisibles(true)
                  void handleTogglePausa()
                  return
                }
                setControlesVisibles((prev) => !prev)
              }}
              // -tarea 89, cuarta vuelta-: en LISTO mover el texto es elegir desde dónde parte la toma
              // -reiniciarEn, seguidor y motor como nuevos ahí, sin el reloj del gesto-; leyendo es
              // corregir el rumbo de la toma en curso -irAToken, como siempre-.
              onNavegacionManual={estadoToma === 'listo' ? reiniciarEn : irAToken}
              onModoManualChange={setModoManual}
              onEstadoAvanceChange={handleEstadoAvanceChange}
              horizontal={horizontal}
              // 30-09-2026, tarea 83: el diseño entero -la tableta vertical no tiene rieles, tiene
              // barra y dock- y si los controles de la lectura están a la vista: con ellos vuelve
              // la barra y el texto baja lo que ella mide.
              layout={layout}
              controlesVisibles={controlesVisibles}
              esquinaRecuadroH={esquinaRecuadroActual}
              setEsquinaRecuadroH={elegirEsquinaRecuadroActual}
              // -tarea 88-
              enPausa={enPausa}
              gestosAlGrabar={gestosAlGrabar}
              // -tarea 104- Encender pasa por el modelo a pedido -alCambiarGestos-. Antes:
              //   setGestosAlGrabar={(v) => { hapticaSeleccion(); setGestosAlGrabar(v) }}
              setGestosAlGrabar={alCambiarGestos}
              motivoSinGestos={motivoSinGestos}
              modeloGestos={modeloGestos}
              pidiendoGestos={pidiendoGestos}
              avisoVoz={avisoVoz}
              // -ajustes de pantallas, 10-10-2026- El panel de Ajustes de la toma del dock.
              ajustesLectura={ajustesLectura}
              // -ajustes de pantallas, segunda vuelta- La voz bajándose en LISTO: en el dock va en el
              // lugar de la duración.
              preparandoVoz={preparandoVoz}
              hayDialogoPermiso={mostrarDialogoMicrofono || mostrarDialogoCamara}
              hayAvisoDescargaVoz={
                !!(descargaVoz && (descargaVoz.estado === 'descargando' || descargaVoz.estado === 'error'))
              }
            />
            {/* EL RELEVO del texto chico de la tarjeta al texto grande de la lectura.
                Es un velo del mismo color de fondo que se desvanece por encima, NO un
                envoltorio alrededor de TeleprompterView: envolverlo mete un elemento
                entre el contenedor y la superficie de lectura, y hay pruebas que suben
                por el arbol desde ahi. Un hermano no cambia ese camino. */}
            {hayTransformacionDeEntrada && (
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: colorFondo,
                  pointerEvents: 'none',
                  animation: `veloRelevoSale ${MS_CHICO}ms ${CURVA_ENTRA} forwards`
                }}
              />
            )}
            {/* LA CUENTA ES UN ESCENARIO, NO UN STICKER -parte 4 de la tarea 50-.
                Mientras corren los tres segundos, el guion no se lee y el cartel de
                estado del motor no se ve: un parrafo atravesado por un 3, con
                "Detenido" abajo, es lo que hacia que la cuenta pareciera pegada
                encima en vez de ser un momento propio.

                Es un velo hermano, del mismo color de fondo, NO un cambio adentro de
                TeleprompterView: ese archivo esta congelado desde la tarea 43, y el
                cartel es suyo. Tapar desde afuera no le toca una linea.

                El zIndex 6 no es decorativo: el cartel de estado esta en 5 y la
                cuenta en 10. Seis es el unico hueco que tapa el cartel sin tapar el
                numero. */}
            {/* -cuenta-321, 22-12-2026- EL VELO SALE. Al tocar Empezar la pantalla se iba al color de fondo 3 s: la persona
                dejaba de verse y perdía su primera frase justo antes de hablar. La razón del velo -que el número no
                cruzara el guion- se respeta de otra forma: el número va en un círculo, lejos del texto, y de pie en el
                teléfono el texto se desvanece detrás de él -data-cuenta-mascara, styles.css-. Se ven la cámara, el
                guion y la primera línea marcada. La ventana flotante sigue con la forma de siempre -PaginaFlotante-.
                El cartel de estado del motor que el velo tapaba -el comentario de arriba- ya no existe: TeleprompterView
                no lo dibuja desde el 24-09-2026, así que no hay nada que ocultar durante la cuenta.
                Antes:
            {cuentaRegresiva !== null && (
              <div
                data-testid="velo-cuenta-regresiva"
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: colorFondo,
                  pointerEvents: 'none',
                  zIndex: 6
                }}
              />
            )}
            -momento heroe, 18-12-2026- El numero va en el color de la letra de la pareja: con la pareja blanca el
            velo de arriba es blanco y el numero, que era blanco fijo, no se veia. Vale tambien para la cuenta al
            volver de la pausa -empezarCuentaDePausa-. Antes: <CuentaRegresiva valor={cuentaRegresiva} />
            <CuentaRegresiva valor={cuentaRegresiva} colorLetra={colorLetra} /> */}
            {lugarDeCuenta && (cuentaRegresiva !== null || salidaCuenta !== null) && (
              <CuentaRegresiva
                valor={cuentaRegresiva}
                colorLetra={colorLetra}
                forma="circulo"
                circulo={{
                  lugar: lugarDeCuenta,
                  aro: conCamara ? 'grabar' : 'leer',
                  // Grabar con la cámara detrás deja ver la imagen; en recuadro u oculta, fondo lleno. Leer, el suyo.
                  fondo: conCamara ? (fondoToma === 'detras' ? 'camara' : 'lleno') : 'leer',
                  saliendo: cuentaRegresiva === null ? salidaCuenta : null
                }}
              />
            )}
            {/* -tarea 88, punto 16- EL SÍMBOLO GRANDE DE PAUSA: solo cuando pausa un gesto. Ver
                .simbolo-pausa-grande en styles.css. */}
            {simboloPausa && (
              <div
                data-testid="simbolo-pausa-grande"
                className={`simbolo-pausa-grande${simboloPausa === 'saliendo' ? ' saliendo' : ''}`}
                aria-hidden="true"
              >
                <IconoPausa tamano={48} />
              </div>
            )}

            {/* La barra de tiempo va ADENTRO del lienzo -position relative, 100dvh-
                y se ubica sola abajo a la derecha. Afuera quedaba debajo del borde
                de la pantalla y no se veia nunca. Tarea 72. */}
            {/* -tarea 104, lámina a- También con "Mostrar tiempo" apagado mientras baja la voz: la
                pastilla dice "Preparando la voz…". Antes: {mostrarTiempo && ( */}
            {/* -ajustes de pantallas, 10-10-2026- En Grabar, de pie en el teléfono, LISTO dice lo que dura
                el guion en el dock -DockListo-: la pastilla quieta no va; al empezar vuelve el contador de
                hoy. Mientras baja la voz la pastilla sí sale. Antes: {(mostrarTiempo || preparandoVoz !== null) && ( */}
            {/* -ajustes de pantallas, segunda vuelta, 10-10-2026- Con el dock, «Preparando la voz…» va
                adentro del dock, en el lugar de la duración, y la pastilla no sale en LISTO -nunca encima
                del dock-. De lado y en tableta, sin dock, queda como hoy. Antes:
                {((mostrarTiempo && !(conCamara && layout === 'tel-v' && estadoToma === 'listo')) || preparandoVoz !== null) && ( */}
            {/* -cuarta vuelta- Leer, de pie en el teléfono, también tiene el dock con lo que dura. Antes:
                {(mostrarTiempo || preparandoVoz !== null) && !(conCamara && layout === 'tel-v' && estadoToma === 'listo') && ( */}
            {/* -proxima-version, 2026-11-08- y el disco del micrófono, que sale aunque «Mostrar tiempo» esté
                apagado: entonces solo él, en una pastilla redonda -soloMicrofono-. Antes:
                {(mostrarTiempo || preparandoVoz !== null) && !(layout === 'tel-v' && estadoToma === 'listo') && ( */}
            {(mostrarTiempo || preparandoVoz !== null || microfonoEscuchando) && !(layout === 'tel-v' && estadoToma === 'listo') && (
              <BarraDeTiempo
                motorAvance={motorAvance}
                totalTokens={totalTokens}
                // -ajustes de pantallas, segunda vuelta- Las palabras del editor: el total sale de la misma
                // cuenta que el editor y el dock -segundosDeLectura-.
                palabrasGuion={contarPalabras(guionParaSeguidor)}
                tInicioLecturaMs={tInicioLecturaMs}
                vistaPrevia={estadoToma === 'listo'}
                // 29-09-2026, tarea 82: de lado, abajo del riel derecho.
                // 30-09-2026, tarea 83: en tableta el lugar también lo pone la hoja -a la derecha
                // del dock en vertical, abajo del riel derecho de lado-.
                enRiel={horizontal || tabletaVertical}
                // -tarea 83, parte B- De pie en el teléfono, leyendo: centrada encima de la fila de la toma.
                encimaDeLaFila={layout === 'tel-v' && estadoToma === 'leyendo'}
                // 2026-10-05, tarea 83: en pausa la pastilla se congela; el transcurrido va sin pausas.
                enPausa={enPausa}
                msPausadoAhora={msPausadoAhora}
                preparandoVoz={preparandoVoz}
                // -orden 2, puntos 3 y 4-
                // SIGO MOTOR -rama sigo-motor-: sin «/ 3:00» en la barra, porque aca no hay limite -lib/limites.ts-.
                // Antes: limiteTotalSeg={conCamara && !tieneSuscripcion() ? limitesActuales().grabacionSeg : (...)}
                limiteTotalSeg={conCamara && !tieneSuscripcion() ? limitesActuales().grabacionSeg : (faseLimiteVoz === 'queda' || faseLimiteVoz === 'aviso' ? limitesActuales().lecturaSeg : null)}
                faseLimiteVoz={faseLimiteVoz}
                // Antes 2026-10-27: segundosQuedanVoz={...} para textoQuedaConVoz en la pastilla.
                // -proxima-version, 2026-11-08- El disco del micrófono.
                escuchando={microfonoEscuchando}
                soloMicrofono={!mostrarTiempo && preparandoVoz === null}
              />
            )}
          </div>
        </div>
      )}

      {/* Igual que el diagnóstico: el panel de corpus no viaja a Play -tarea 84, B1-. */}
      {HERRAMIENTAS && mostrarPanelCorpus && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'var(--bg-suelo)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 200,
            // TAREA 89 -04-10-2026-: la capa llega bajo las barras del sistema; cada lado suma su
            // borde seguro para que el panel no quede detrás de la barra de tres botones.
            paddingTop: 'calc(var(--aire-4) + env(safe-area-inset-top, 0px))',
            paddingRight: 'calc(var(--aire-4) + env(safe-area-inset-right, 0px))',
            paddingBottom: 'calc(var(--aire-4) + env(safe-area-inset-bottom, 0px))',
            paddingLeft: 'calc(var(--aire-4) + env(safe-area-inset-left, 0px))'
          }}
          onClick={() => setMostrarPanelCorpus(false)}
        >
          <div
            className="panel-superficie"
            style={{
              backgroundColor: 'var(--bg-panel)',
              color: 'var(--color-texto)',
              padding: 'var(--aire-4)',
              borderRadius: 'var(--redondeo)',
              maxWidth: 600,
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxSizing: 'border-box'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--aire-3)' }}>
              <h3 className="texto-titulo" style={{ margin: 0 }}>Medición / Panel de Corpus</h3>
              <button
                type="button"
                onClick={() => setMostrarPanelCorpus(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--color-texto)', fontSize: 'var(--texto-titulo)', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
            <PanelCorpus medir={medirLectura} setMedir={setMedirLectura} />
          </div>
        </div>
      )}

      {/* Tarea 87, paso 0 -03-10-2026-: el panel de mediciones de exportación, con el mismo marco
          que el de corpus. Tampoco viaja a Play. */}
      {HERRAMIENTAS && mostrarPanelMediciones && (
        <div
          data-testid="modal-mediciones"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'var(--bg-suelo)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 200,
            // -mezcla con la 89, 04-10-2026- El mismo marco que el de corpus, también en los bordes
            // seguros: la 89 los sumó allá para que la barra de tres botones no tape el panel. Antes:
            // padding: 'var(--aire-4)'.
            paddingTop: 'calc(var(--aire-4) + env(safe-area-inset-top, 0px))',
            paddingRight: 'calc(var(--aire-4) + env(safe-area-inset-right, 0px))',
            paddingBottom: 'calc(var(--aire-4) + env(safe-area-inset-bottom, 0px))',
            paddingLeft: 'calc(var(--aire-4) + env(safe-area-inset-left, 0px))'
          }}
          onClick={() => setMostrarPanelMediciones(false)}
        >
          <div
            className="panel-superficie"
            style={{
              backgroundColor: 'var(--bg-panel)',
              color: 'var(--color-texto)',
              padding: 'var(--aire-4)',
              borderRadius: 'var(--redondeo)',
              maxWidth: 600,
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxSizing: 'border-box'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--aire-3)' }}>
              <h3 className="texto-titulo" style={{ margin: 0 }}>Medición / Exportación</h3>
              <button
                type="button"
                data-testid="btn-cerrar-mediciones"
                onClick={() => setMostrarPanelMediciones(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--color-texto)', fontSize: 'var(--texto-titulo)', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
            <PanelMediciones grabaciones={grabaciones} calidadPedida={calidadVideo} camaraActiva={camaraActiva} />
          </div>
        </div>
      )}

      {grabacionAbierta && (
        <ReproductorGrabacion
          grabacion={grabacionAbierta}
          guiones={guionesResumen}
          // -como las mejores, bloque 0, 21-12-2026- El cierre de ESTA toma, si es la que se acaba de grabar.
          cierre={cierreGrabacion && cierreGrabacion.id === grabacionAbierta.id ? cierreGrabacion : null}
          // -la pantalla del video, 24-12-2026- El atrás pasa primero por «Ver completo».
          salirDeVerCompletoRef={salirDeVerCompletoRef}
          onCerrar={() => setGrabacionAbierta(null)}
          onRepetir={() => {
            setGrabacionAbierta(null)
            handleEmpezarDesdeListo()
          }}
          mostrarAviso={mostrarAviso}
          // -tres videos sin marca- Con la cuenta de videos sin marca. Antes: onGuardadoEnGaleria={(ok, detalle) => {
          onGuardadoEnGaleria={(ok, detalle, cuenta) => {
            if (ok) {
              hapticaToqueMedio()
              // -orden 2- detalle '' = guardó con marca: el aviso tocable lo pone el visor.
              // Antes: mostrarAviso(detalle || t('galeriaGuardada'))
              // -avisos de guardado, B, 22-12-2026- «Video guardado» con su forma nueva -avisarVideoGuardado-. Antes:
              // if (detalle !== '') mostrarAviso(detalle || t('galeriaGuardada'))
              if (detalle !== '') {
                const texto = detalle || t('galeriaGuardada')
                // -tres videos sin marca- Antes: if (texto === t('galeriaGuardada')) avisarVideoGuardado()
                if (texto === t('galeriaGuardada')) avisarVideoGuardado(cuenta)
                else mostrarAviso(texto)
              }
            } else {
              mostrarAviso(detalle || t('galeriaNoSeGuardo'))
            }
          }}
          onCambio={async (g) => {
            // -avisos de guardado, B- La copia en la galería que acaba de quedar: la que comparte el aviso.
            if (g.galeriaUri) ultimaCopiaGuardadaRef.current = { id: g.id, uri: g.galeriaUri }
            // Guardada en la galeria -o su copia ya no esta-: se anota en el
            // indice, y el visor abierto cambia de botones al tiro.
            // -tarea 87, 04-10-2026- Solo si el visor sigue abierto en ESA toma: la X mientras se
            // guarda no cancela, y al terminar el guardado no tiene que volver a abrir el visor
            // -respuesta de Claude del 04-10-. Antes: setGrabacionAbierta(g).
            setGrabacionAbierta((abierta) => (abierta && abierta.id === g.id ? g : abierta))
            try {
              await repoGrabacionesRef.current.guardar(g)
              setGrabaciones(await repoGrabacionesRef.current.listar())
            } catch (e) {
              console.warn('[App] no se pudo anotar la toma:', e)
            }
          }}
          // -avisos de guardado, B, 22-12-2026- El cuerpo pasó a quitarToma: lo usa también el Compartir de «Video guardado»
          // cuando la copia ya no está, como el Compartir del visor. Antes:
          // onBorrar={async (id) => {
          //   const actual = grabaciones.find((g) => g.id === id) || grabacionAbierta
          //   try {
          //     if (actual) await borrarGrabacionEnDisco(actual)
          //     await repoGrabacionesRef.current.borrar(id)
          //     setGrabaciones(await repoGrabacionesRef.current.listar())
          //   } catch (e) {
          //     console.warn('[App] no se pudo borrar la toma:', e)
          //   }
          //   setGrabacionAbierta(null)
          // }}
          onBorrar={quitarToma}
        />
      )}

      {/* -proxima-version, 2026-11-07- El aviso de límite gratis antes de empezar. «Grabar …» / «Leer …» cierra y
          empieza como siempre -el permiso, la cuenta, el aviso del último minuto y el corte siguen igual-. «Ver
          Sigo+» cierra y abre la oferta; al volver queda en LISTO y no empieza sola. Afuera o atrás: LISTO. */}
      {/* -banda A, 09-11-2026- LA AUTORIZACIÓN Y LA PREPARACIÓN DE LA VENTANA.
          La autorización: el ícono, el aviso aprobado con el nombre literal del servicio y, si volvió de Ajustes sin
          activarlo, la nota de que sigue desactivado; «Ahora no» o tocar afuera vuelve a LISTO y «Abrir Accesibilidad»
          se puede repetir. La preparación: la muestra con el pasaje donde está LISTO, su formato y la banda, al ancho
          de la banda que se abrirá y con tres renglones de alto a la letra elegida, sobre la mitad clara y la oscura;
          debajo -o al lado, con el teléfono de lado- la transparencia y la letra, y Empezar. En el tema claro las
          barras toman el oscuro de Empezar -styles.css, .hoja-flotante-: la crema daba 1,15 a 1 sobre el blanco.
          Antes -08-11-2026-, la hoja entera:
                {HERRAMIENTAS && Capacitor.isNativePlatform() && hojaFlotante && (
                  <div className="capa-dialogo-microfono" onClick={() => { if (hojaFlotante === 'preparacion') setHojaFlotante(null) }}>
                    <div
                      className="dialogo-ajustes hoja-flotante"
                      role="dialog"
                      aria-modal="true"
                      aria-label={hojaFlotante === 'accesibilidad' ? t('accesibilidadFlotanteTitulo') : t('ventanaFlotante')}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {hojaFlotante === 'accesibilidad' ? (
                        <>
                          <h3 className="dialogo-ajustes-titulo">{t('accesibilidadFlotanteTitulo')}</h3>
                          <p className="texto-dialogo">{t('accesibilidadFlotanteTexto')}</p>
                          <div className="botones-dialogo">
                            <button type="button" className="boton-dialogo" onClick={ahoraNoAccesibilidad}>{t('ahoraNo')}</button>
                            <button type="button" className="boton-dialogo lleno" onClick={() => void irAActivarAccesibilidad()}>{t('irAActivarlo')}</button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flotante-previa">
                            <div className="flotante-previa-mitades" aria-hidden="true" />
                            {/* La muestra es la lectura de la ventana -la orden: no un dibujo aparte-. Antes -957fc97-: un div con
                                el texto de los bloques unido, sin formato, y la letra en var(--fuente-serif) y var(--fuente-sans),
                                que no existen: salía con la letra del sistema. * /}
                            <div
                              className="flotante-previa-lectura"
                              style={{ background: colorConAlfa(colorFondo, 1 - transparenciaFlotante / 100) }}
                            >
                              {guionActual && (
                                <TeleprompterView
                                  script={guionActual}
                                  currentBlockIndex={0}
                                  currentLineIndex={0}
                                  currentWordIndex={0}
                                  fontSize={fontSizeFlotante}
                                  marginPercent={marginPercent}
                                  lineasZona={lineasZona}
                                  anclajeZona={anclajeZona}
                                  columnaAngosta={columnaAngosta}
                                  colorFondo={colorFondo}
                                  colorLetra={colorLetra}
                                  tipoFuente={tipoFuente}
                                  estadoToma="leyendo"
                                  controlesVisibles={false}
                                  ocultarCromoDeLeer
                                  sobreImagenAjena
                                />
                              )}
                            </div>
                          </div>
                          {/* Antes -957fc97-: dos <label> con <input type="range"> sin clase -la bolita azul del navegador-.
                              Ahora los controles de Aa de Sigo, compartidos con la ventana -AjustesFlotante-. * /}
                          <AjustesFlotante
                            transparencia={transparenciaFlotante}
                            fontSize={fontSizeFlotante}
                            onTransparencia={(v) => {
                              setTransparenciaFlotante(v)
                              void VentanaDePrueba.guardarPreferencias({ transparencia: v }).catch(() => {})
                            }}
                            onLetra={(v) => {
                              setFontSizeFlotante(v)
                              void VentanaDePrueba.guardarPreferencias({ fontSize: v }).catch(() => {})
                            }}
                          />
                          <div className="botones-dialogo">
                            <button type="button" className="boton-dialogo lleno" onClick={() => void empezarDesdeHojaFlotante()}>
                              {t('empezar')}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}
      */}
      {Capacitor.isNativePlatform() && hojaFlotante && (
        // -banda A, 09-11-2026- capa-hoja-flotante: la hoja va abajo, como en el boceto. Antes: className="capa-dialogo-microfono".
        // -9-nov-2026, orden t160u, punto 1- Antes:
        // <div className="capa-dialogo-microfono capa-hoja-flotante" onClick={() => setHojaFlotante(h => siguienteHojaFlotante(h, { tipo: 'desistir' }))}>
        // Razón: cerrar la preparación también cancela la apertura pendiente -desistirDeHojaFlotante-.
        <div className="capa-dialogo-microfono capa-hoja-flotante" onClick={() => desistirDeHojaFlotante()}>
          <div
            className={`dialogo-ajustes hoja-flotante hoja-flotante-${hojaFlotante.tipo}`}
            role="dialog"
            aria-modal="true"
            aria-label={hojaFlotante.tipo === 'autorizacion' ? t('accesibilidadFlotanteTitulo') : t('ventanaFlotante')}
            onClick={(e) => e.stopPropagation()}
          >
            {hojaFlotante.tipo === 'autorizacion' ? (
              <>
                <div className="hoja-flotante-icono" aria-hidden="true"><IconoVentanaFlotante tamano={22} /></div>
                <h3 className="dialogo-ajustes-titulo">{t('accesibilidadFlotanteTitulo')}</h3>
                <p className="texto-dialogo">{t('accesibilidadFlotanteTexto')}</p>
                {/* -12-12-2026, encargo 1 de Duet: Xiaomi- Android negó la página del servicio y se abrió la lista general,
                    que en Xiaomi no muestra a Sigo: esta línea dice dónde está el interruptor. Antes: solo el texto. */}
                {ayudaAppsDescargadas(hojaFlotante) && (
                  <p className="texto-dialogo" data-testid="ayuda-apps-descargadas">{t('accesibilidadFlotanteAppsDescargadas')}</p>
                )}
                {hojaFlotante.inactivo && (
                  <div className="hoja-flotante-nota" role="status" data-testid="nota-flotante-inactivo">
                    <IconoCerrar tamano={18} />
                    <span>{t('accesibilidadFlotanteInactivo')}</span>
                  </div>
                )}
                <div className="botones-dialogo">
                  <button type="button" className="boton-dialogo" onClick={ahoraNoAccesibilidad}>{t('ahoraNo')}</button>
                  <button type="button" className="boton-dialogo lleno" onClick={() => void irAActivarAccesibilidad()}>{t('abrirAccesibilidad')}</button>
                </div>
              </>
            ) : (
              <div className="hoja-flotante-cuerpo">
                <div
                  className="flotante-previa"
                  // El ancho de la banda va también aquí: la muestra mide lo que la banda -styles.css-.
                  style={{
                    ['--alto-previa' as string]: `${Math.round(3 * fontSizeFlotante * 1.4 + 16)}px`,
                    ['--ancho-previa' as string]: `${anchoBandaFlotante}px`
                  }}
                >
                  <div className="flotante-previa-mitades" aria-hidden="true" />
                  {/* La muestra es la lectura de la ventana -la orden: no un dibujo aparte-, con el ancho de la banda. */}
                  <div
                    className="flotante-previa-lectura"
                    style={{
                      background: colorConAlfa(colorFondo, 1 - transparenciaFlotante / 100),
                      ['--ancho-previa' as string]: `${anchoBandaFlotante}px`
                    }}
                  >
                    {guionActual && (
                      <TeleprompterView
                        script={guionActual}
                        currentBlockIndex={bloqueActual}
                        currentLineIndex={lineaActual}
                        currentWordIndex={palabraActual}
                        fontSize={fontSizeFlotante}
                        marginPercent={marginPercent}
                        lineasZona={lineasZona}
                        anclajeZona="arriba"
                        margenBandaArribaPx={8}
                        // El subrayado de la palabra en que va: la muestra lee el motor, no lo mueve -estadoEn-.
                        motorAvance={motorAvance}
                        columnaAngosta={columnaAngosta}
                        colorFondo={colorFondo}
                        colorLetra={colorLetra}
                        tipoFuente={tipoFuente}
                        estadoToma="leyendo"
                        controlesVisibles={false}
                        ocultarCromoDeLeer
                        sobreImagenAjena
                      />
                    )}
                  </div>
                </div>
                <div className="hoja-flotante-controles">
                  <AjustesFlotante
                    transparencia={transparenciaFlotante}
                    fontSize={fontSizeFlotante}
                    onTransparencia={(v) => {
                      setTransparenciaFlotante(v)
                      void VentanaDePrueba.guardarPreferencias({ transparencia: v }).catch(() => {})
                    }}
                    onLetra={(v) => {
                      setFontSizeFlotante(v)
                      void VentanaDePrueba.guardarPreferencias({ fontSize: v }).catch(() => {})
                    }}
                  />
                  <div className="botones-dialogo">
                    <button type="button" className="boton-dialogo lleno boton-con-icono" onClick={() => void empezarDesdeHojaFlotante()}>
                      <IconoEmpezar tamano={18} />
                      {t('empezar')}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* -consentimiento-ue, 01-12-2026- El aviso de consentimiento, encima de todo lo demás -misma capa que los
          diálogos, z-index 300-. */}
      {avisoConsentimiento && (
        <AvisoConsentimiento origen={avisoConsentimiento} onResponder={responderConsentimiento} />
      )}

      {avisoLimiteGratis && (
        <DialogoLimiteGratis
          tipo={avisoLimiteGratis.tipo}
          segundosGuion={avisoLimiteGratis.segundosGuion}
          limiteSeg={avisoLimiteGratis.limiteSeg}
          onSeguirGratis={() => {
            setAvisoLimiteGratis(null)
            void handleEmpezarDesdeListo()
          }}
          onVerSigoMas={() => {
            const lugar = avisoLimiteGratis.tipo === 'grabacion' ? 'antesDeGrabar' : 'antesDeLeer'
            setAvisoLimiteGratis(null)
            soltarIntencionFlotante()
            void abrirOferta(lugar)
          }}
          onCerrar={() => { setAvisoLimiteGratis(null); soltarIntencionFlotante() }}
        />
      )}

      {mostrarDialogoMicrofono && (
        <DialogoMicrofono
          onCerrar={() => { setMostrarDialogoMicrofono(false); soltarIntencionFlotante() }}
          onAbrirAjustes={() => {
            abrirAjustesDeLaApp()
          }}
        />
      )}

      {/* La cámara negada -tarea 84, F-: el mismo diálogo. "Abrir ajustes" abre la misma pantalla
          de Sigo en Android -VoskNativoPlugin.abrirAjustesDeLaApp-, donde están los dos permisos. */}
      {mostrarDialogoCamara && (
        <DialogoPermiso
          tipo="camara"
          onCerrar={() => setMostrarDialogoCamara(false)}
          onAbrirAjustes={() => {
            abrirAjustesDeLaApp()
          }}
        />
      )}

      {/* La voz en inglés bajándose, o el aviso de que falta conexión -tarea 84, D3-. El mismo
          IndicadorPrecarga de siempre, en una capa fija arriba -.aviso-voz, styles.css-: se abre
          desde LISTO, donde el indicador del flujo de la página queda tapado por la lectura. */}
      {/* -tarea 104- Arriba queda solo el error. El avance va en la pastilla del tiempo -lámina a- y la
          falta de conexión abajo -lámina b, avisoVoz-. Antes: {descargaVoz && ( */}
      {/* -parar-largo- Se ve al tiro el toque de Parar mientras la toma se guarda. Usa la capa de .aviso-voz. */}
      {/* -guardando, 18-10-2026- Javier, al tocar Parar: «muy pequeño y en un rincón». .aviso-voz es solo
          una capa fija arriba, sin fondo ni letra propia, y el texto quedaba pelado en la esquina, sobre la
          cámara. Ahora tiene su propio aviso al centro -.aviso-guardando-toma, styles.css-, con el
          indicador de carga de «Preparando la voz». Antes:
          <div className="aviso-voz" data-testid="guardando-toma" role="status">{t('guardandoToma')}</div> */}
      {/* -avisos de guardado, A, 22-12-2026- La píldora oscura con el anillo, abajo y sin tapar Parar -AvisoGuardandoToma-.
          Cuándo aparece y cuándo se va no cambia: guardandoTomaVisible, como antes; el componente solo se queda los 150 ms
          de su fundido de salida. Antes:
          {guardandoTomaVisible && (
            <div className="capa-guardando-toma">
              <div className="aviso-guardando-toma" data-testid="guardando-toma" role="status">
                <IndicadorCargaExpressive tamano={20} />
                <span>{t('guardandoToma')}</span>
              </div>
            </div>
          )} */}
      <AvisoGuardandoToma
        visible={guardandoTomaVisible}
        lugar={horizontal ? 'de-lado' : tabletaVertical ? 'tableta-vertical' : 'de-pie'}
        columna={horizontal ? columnaDelAviso() : null}
      />
      {descargaVoz && descargaVoz.estado === 'error' && (
        <div className="aviso-voz" data-testid="aviso-voz">
          <IndicadorPrecarga
            estadoPrecarga={descargaVoz.estado}
            progresoPrecarga={descargaVoz.progreso}
            errorPrecarga={descargaVoz.error}
            reintentarPrecarga={() => {
              setDescargaVoz(null)
              handleEmpezarDesdeListo()
            }}
            idiomaVoz={idiomaVozGuion}
            oculto={false}
          />
        </div>
      )}

      {/* UN SOLO PANEL DE AJUSTES -ajustes de pantallas, cuarta vuelta, 10-10-2026-. Javier: «Reemplaza a la
          pantalla completa de Ajustes en todas las puertas». La portada, el editor y la ficha Más de lado y en
          tableta abren aquí el panel de vidrio, abajo, sin cambiar de pantalla; de pie en LISTO lo abre el
          engranaje del dock. Antes:
          {ajustesAbiertos && (
            <PantallaAjustes
              onCerrar={() => setAjustesAbiertos(false)}
              onRegistrarCerrarDentro={(fn) => { cerrarDentroAjustesRef.current = fn }}
              origen={origenAjustes}
              // Antes -hasta 2026-10-10-: fontSize, onElegirLetra={handleElegirLetra}, tipoFuente, setTipoFuente
              // con hapticaSeleccion, columnaAngosta, marginPercent, setColumnaAngosta, setMarginPercent,
              // colorFondo, colorLetra, setColorFondo, setColorLetra, mirror y setMirror con hapticaSeleccion,
              // mostrarTiempo y setMostrarTiempo con hapticaSeleccion, escritos aquí uno por uno. Ajustes de
              // pantallas: son ajustesLectura, los mismos que recibe el panel de Ajustes de la toma.
              {...ajustesLectura}
              tema={tema}
              setTema={(v) => {
                hapticaSeleccion()
                setTema(v)
              }}
            />
          )} */}
      {ajustesAbiertos && (
        <PanelAjustesFlotante
          origen={origenAjustes}
          onCerrar={() => setAjustesAbiertos(false)}
          onRegistrarCerrarDentro={(fn) => { cerrarDentroAjustesRef.current = fn }}
          mostrarAviso={mostrarAviso}
          ajustesLectura={ajustesLectura}
          // La sección Video solo la muestra Grabar -la ficha Más de lado y en tableta-: los mismos datos que
          // recibe la toma.
          video={{
            conCamara,
            calidadVideo,
            setCalidadVideo: setCalidadVideoToma,
            calidadesSoportadas,
            minutosDisponibles: minutosDisponiblesToma,
            estabilizar,
            setEstabilizar: handleSetEstabilizar,
            soportaEstabilizacion: estabilizacionSoportada()
          }}
          tema={tema}
          setTema={(v) => {
            hapticaSeleccion()
            setTema(v)
          }}
        />
      )}

      {/* LA FRANJA DE LA HORA -28-09-2026-. Con las barras de Android transparentes, al bajar la
          portada el titulo de la tarjeta pasaba por detras de la hora y la bateria -visto en el
          moto g86-. Una franja del color del suelo, del alto del area segura, tapa lo que sube.
          En la lectura no: ahi manda el lienzo, de borde a borde. */}
      {vista !== 'lectura' && <div className="franja-hora" aria-hidden="true" />}

      {/* 29-09-2026, tarea 82: de lado el aviso va centrado en la columna, entre los rieles. Los
          anchos son las variables del riel -styles-horizontal.css-; el carril del recuadro se suma
          del lado donde está, igual que en TeleprompterView. */}
      {/* -como las mejores, bloque 0, 21-12-2026- LA LÍNEA DE LAS LECTURAS SIGUIENTES, sobre el panel de LISTO, en el
          lugar del aviso de fin de hoy. Se va con el primer toque. */}
      {cierreLectura?.forma === 'linea' && vista === 'lectura' && estadoToma === 'listo' && (
        <LineaCierre
          duracionMs={cierreLectura.duracionMs}
          palabras={cierreLectura.datos.palabras}
          onIrse={() => setCierreLectura(null)}
        />
      )}
      <AvisoBreve
        avisoInfo={avisoInfo}
        enLectura={vista === 'lectura'}
        cerrarAviso={cerrarAviso}
        columnaHorizontal={horizontal ? columnaDelAviso() : null}
        // 30-09-2026, tarea 83: en la tableta vertical, encima del dock.
        sobreDock={vista === 'lectura' && tabletaVertical}
        // -avisos de guardado, B, 22-12-2026- La forma de «Video guardado», con lo que hay en pantalla AHORA: si se vuelve
        // a abrir esa toma con el aviso puesto, pasa a ir sobre el video -B4-.
        formaGuardado={formaVideoGuardado()}
        textoCompartirGuardado={t('compartir')}
        alCompartirGuardado={(g) => { void compartirCopiaGuardada(g) }}
        // -tres videos sin marca, 25-12-2026- «Ver Sigo+» del último video sin marca.
        alVerSigoGuardado={() => { void abrirOferta('ultimoSinMarca') }}
      />
    </div>
  )
}
