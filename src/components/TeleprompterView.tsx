import React, { useEffect, useRef, useState } from 'react'
import { MotorDeAvance, EstadoModo } from '../lib/avance'
// -G6- Antes: import { tokenizarGuion, Token } from '../lib/seguidor' -el seguidor viejo salió-
import { tokenizarGuion, Token } from '../lib/tokensGuion'
// Antes -hasta 2026-10-10-: import { Guion } from '../datos/modelo'
import { Guion, contarPalabras, duracionDeLecturaReloj } from '../datos/modelo'
// -motor-ventana- también rangoVisible. Antes: import { agruparEnRenglones, indiceDeRenglon, Renglon, MedidaToken } from '../lib/renglones'
import { agruparEnRenglones, indiceDeRenglon, Renglon, MedidaToken, rangoVisible } from '../lib/renglones'
// Antes: import { SANGRIA_PRIMERA_LINEA_PX, primeraLineaConTexto } from '../lib/cortesDeRenglon'
// -segunda vuelta- también las ligaduras.
// -espacios-del-usuario- lineasDeEspacio.
// Antes: import { SANGRIA_PRIMERA_LINEA_PX, primeraLineaConTexto, LIGADURAS_TEXTO } from '../lib/cortesDeRenglon'
import { SANGRIA_PRIMERA_LINEA_PX, primeraLineaConTexto, LIGADURAS_TEXTO, lineasDeEspacio } from '../lib/cortesDeRenglon'
import { renderFormattedLine } from './renglones'
import { anotar, diagnosticoActivo, generacionDiagnostico } from '../lib/diagnostico'
import { HERRAMIENTAS } from '../lib/herramientas'
// Aquí se importaban la compensación de la demora del reconocedor -lib/compensacion.ts- y el tipo del modelo
// aparte; salieron en G6: el ancla es la posición del motor, que con la voz ya es lo que muestra el modelo.
// -tarea 106- Velocidad fija: su motor, la duracion con el nivel y el nivel elegido.
// -correccion 1- Y las palabras a pixeles, parejo.
// Antes: import { esMotorFijo, ppmDeNivel } from '../lib/velocidadFija'
// -15-10-2026- y tokensDeLaFranja. Antes: import { esMotorFijo, ppmDeNivel, pxDePosicion, posicionDePx, renglonDePx } from '../lib/velocidadFija'
import { esMotorFijo, ppmDeNivel, pxDePosicion, posicionDePx, renglonDePx, tokensDeLaFranja } from '../lib/velocidadFija'
import { useVelocidadFija } from '../hooks/useVelocidadFija'
import { palabrasDelDestacado, segmentosDelDestacado, CajaPalabra } from '../lib/destacado'
// -13-10-2026, resorte-sin-rebote-: tambien el resorte, detras del interruptor sigo_resorte.
// Antes: import { acercarScroll } from '../lib/deslizar'
import { acercarScroll, moverResorte } from '../lib/deslizar'
import type { Layout } from '../hooks/useLayout'
import {
  abrirMarcaSiCorresponde,
  debeMostrarMarcaPalma,
  debeMostrarMarcaRecuadro,
  liberarMarcaEnSesion,
  marcarComoVista,
  marcaYaVista
  // -pistas una vez, 21-12-2026- registrarCierreAfuera se retiró: mostrar la pista ya la gasta. Antes:
  // marcaYaVista,
  // registrarCierreAfuera
} from '../lib/marcasGuia'
import { MarcaGuia } from './MarcaGuia'

// CERO DESDE EL 24-09-2026, MEDIDO. Era 2, puesto con el motor WASM -tarea 36-: el
// renglon vivo no pasaba al siguiente hasta que el motor llevaba 2 palabras adentro.
// Con el reconocedor nativo, en dos tomas de Javier -letra 18 columna completa, y
// letra 24 columna angosta-, eso dejaba el renglon vivo atras de la posicion del
// motor el 41% y el 52% del tiempo, encima de las 2 a 4 palabras que el motor ya va
// atras de la voz. Repetido sobre esas mismas tomas -scratchpad simtrabado.mjs, que
// reproduce exacto lo grabado con 2-:
//
//                          donde se lee (objetivo: renglon 2)
//   columna completa  2 ->  2: 26%  3: 74%
//                     0 ->  2: 64%  3: 35%
//   columna angosta   2 ->  2: 6%  3: 41%  4: 48%  5: 5%
//                     0 ->  2: 19%  3: 62%  4: 18%
//
// Y sin un solo salto hacia atras ni un cambio de renglon de mas: la proteccion ya
// la da el seguidor -3 palabras seguidas para ubicar- y conduccion.ts, que no deja
// pasar del renglon siguiente.
// -G6- El seguidor y conduccion.ts salieron con el motor viejo: lo que protege ahora es el modelo -sus topes
// en mostrar, modelo.ts-. El cero sigue: lo medido arriba es del renglón vivo, no del motor.
export const PALABRAS_DE_SEGURIDAD = 0

// El panel de la ventana de lectura -solo con la camara detras-: cuanto tapa,
// y cuanto se sale de la columna a cada lado.
export const ALPHA_PANEL_LECTURA = 0.45
export const MARGEN_PANEL_PX = 14

// Aquí estaba anclaDeLaVista -G3-: elegía el ancla del renglón entre el motor fijo, el modelo -con el
// interruptor- y la cuenta compensada del motor viejo. Salió en G6: con la voz, la posición del motor YA es
// mostrar(ahora) del modelo -motorModelo.ts, estadoEn-, y con Velocidad fija, la del motor fijo. El ancla es
// st.posicion, en el cuadro -abajo-.

export function avanzarTrabado(
  trabado: number | null,
  idxAncla: number,
  anclaRenglon: number,
  renglones: Renglon[],
  palabrasDeSeguridad = PALABRAS_DE_SEGURIDAD
): number {
  if (trabado === null) return idxAncla
  if (idxAncla < trabado) return idxAncla
  if (idxAncla - trabado >= 2) return idxAncla - 1
  if (idxAncla === trabado + 1) {
    const rSiguiente = renglones[trabado + 1]
    if (!rSiguiente) return idxAncla
    const palabrasRenglon = rSiguiente.hastaToken + 1 - rSiguiente.desdeToken
    const palabrasAdentro = Math.floor(anclaRenglon) - rSiguiente.desdeToken
    const umbral = Math.min(palabrasDeSeguridad, palabrasRenglon - 1)
    if (palabrasAdentro >= umbral) {
      return idxAncla
    }
  }
  return trabado
}

import { AnclajeZona, calcularBanda, calcularBgVelo, calcularTramosVelo } from './banda'
// -recuadro-arrastre- Antes: import { RecuadroCamara, EsquinaRecuadroH } from './RecuadroCamara'
import { RecuadroCamara, EsquinaRecuadroH, aceptarPosicionRecuadro } from './RecuadroCamara'
import type { FondoToma } from '../lib/fondoToma'
// Antes -hasta el 09-11-2026-: sin IconoVentanaFlotante.
import {
  IconoAtras, IconoEmpezar, IconoEmpezarAPausa, IconoVentanaFlotante
} from './IconosApp'
// Antes: import { movimientoApagado } from './movimiento'
import { movimientoApagado, RESORTE_EFECTOS, MS_RESORTE_EFECTOS } from './movimiento'
// -momento heroe, 18-12-2026- La salida del dock de LISTO: baja 16 y se apaga en 200 ms.
import { useAparecer } from '../hooks/useAparecer'
// Antes: import { familiaLectura, colorLetraEfectiva, columnaLectura, INTERLINEADO_LECTURA, MARGEN_RENGLON_LECTURA_PX } from './estiloLectura'
import { familiaLectura, colorLetraEfectiva, columnaLectura, rellenoLecturaDePie, INTERLINEADO_LECTURA, MARGEN_RENGLON_LECTURA_PX } from './estiloLectura'
import { sinCarrilRecuadroTelH } from '../lib/recuadroAbajoTelH'
import { actualizarConfigCamara } from '../lib/camara'
import { useBrilloAlCambiarEstado } from '../hooks/useBrilloAlCambiarEstado'
import { leerBrilloSistema, restaurarBrillo } from '../lib/brillo'
import { FichasListo, FichaMas, PanelFicha } from './FichasListo'
import { DockListo } from './DockListo'
// -«Sigo+ se nota», 22-11-2026- La bienvenida tras pagar, en LISTO y en la pausa.
import { BienvenidaSigoMas } from './BienvenidaSigoMas'
import type { AjustesLectura } from './FilasAjustesLectura'
import { t, useTextos } from '../textos'
import type { EstadoModeloGestos } from '../lib/gestos'

// UN RENGLON DE HOLGURA ARRIBA, Y DOS HACIA ADELANTE.
//
// Este numero se movio tres veces y conviene tener la historia junta:
//
//   1, ventana de 3   el vivo al medio. Servia mientras la marca iba POR DELANTE del lector.
//                     Javier terminaba leyendo en la linea que se borraba.
//   0, ventana de 3   desde que el renglon lo manda la evidencia, la marca va un poco ATRAS
//                     -el reconocedor tarda unas decimas, y el ojo va delante de la voz-, asi
//                     que los dos claros tenian que quedar hacia adelante. Javier: "ahora se
//                     queda usualmente en el cuarto renglon".
//   0, ventana de 4   la ventana crecio a cuatro renglones. Javier, leyendo entero el 13 de
//                     septiembre de 2026: "reacciono bastante bien, pero hacia el final
//                     estaba leyendo en el primer renglon", que es el borde de arriba: cero
//                     holgura hacia atras.
//   1, ventana de 4   PUESTO el 14 de septiembre de 2026, despues de que el arreglo del area
//                     subir junto con el arreglo de la alineacion del area segura, y dos
//                     cambios a la vez no dejan saber cual fue. Javier: "dale con la 1, sube
//                     solo la alineacion". Queda como el proximo movimiento SI despues del
//                     arreglo sigue leyendo en el primer renglon.
//
// SI ESTE NUMERO SE VUELVE A MOVER CON UNA SOLA LECTURA, hay que parar y medir en vez de
// ajustar: tres lecturas distintas pueden pedir tres valores, y ahi estariamos afinando a
// una sesion y no a una regla.
//   0.5, ventana de 4   PUESTO el 24 de septiembre de 2026, MEDIDO y no con una lectura.
//                     Con el motor ya pegado a la voz -oido propio, relevo del microfono,
//                     compensacion: 1,5 palabras de atraso- Javier leia en el renglon 2 o 3
//                     y lo que pide es "el final del primero y el segundo": lo mas cerca del
//                     lente. Repetido sobre cuatro tomas reales en las VEINTE combinaciones
//                     de letra -14 a 42, serif y sans- y columna -completa y angosta-, con
//                     los renglones medidos en su telefono -teleprom/02-lecturas/motor-24-sep,
//                     matriz.mjs-. Final del renglon 1 o renglon 2 de la ventana:
//
//                       palabras por renglon   con 1        con 0.5
//                       6 a 9                  78-86%       99%
//                       4 a 5                  67-74%       97-98%
//                       ~3,5                   61%          91%
//                       2,5 a 3,3 (letra 42)   43-57%       80-91%
//
//                     Pantalla ADELANTADA -la persona en el renglon de arriba del vivo- 0 a
//                     2% en todas: son la pausa despues de la ultima palabra de un renglon,
//                     cuando la pantalla ya paso al siguiente. El renglon que queda cortado a
//                     medias arriba es el que se acaba de terminar.
//
//                     Un solo numero para todas las combinaciones, a proposito: Javier no
//                     quiere reglas por version, el motor se tiene que adaptar solo. Lo que
//                     falta en los renglones cortos se gana bajando el atraso en PALABRAS.
//
//   0.25, ventana de 4  PUESTO el 24 de septiembre de 2026, a prueba. Javier leyo tres tomas
//                     con 0.5 -letra 18 completa, 24 y 32 angosta-: 100%, 92% y 91% en la zona,
//                     tal como predijo la matriz, ningun adelanto a mitad de renglon, y "quizas
//                     se debe ajustar mas". Con siete tomas y los mismos renglones, renglon 1 /
//                     2 / 3 o mas de la ventana:
//
//                                          0.5           0.25          0
//                       letra 18 completa  34/66/0       58/42/0       79/21/0
//                       angosta 24         19/75/7       38/61/2       62/38/0
//                       letra 42 completa  17/65/18      30/59/11      45/49/7
//
//                     0 deja sin nada visible arriba del renglon que se lee -y en la pausa de
//                     fin de renglon, el recien terminado desaparece entero-. 0.25 gana donde
//                     falta y conserva un cuarto de renglon hacia atras. Si Javier lo siente
//                     bien, el siguiente paso es 0.
//
//   0, ventana de 4     PUESTO el 24 de septiembre de 2026, a prueba. Con 0.25 Javier leyo letra
//                     14 y 24 completa y 32 angosta; "en la letra pequena pude visualizar estar
//                     en varios momentos en el renglon tercero". Y es cierto: medido por
//                     RENGLONES ENTEROS -no por avance dentro del renglon, que fue mi error en
//                     la tabla de 0.25: mezcle lo que se avanza a lo ancho con la altura-, la voz
//                     esta en el renglon de ABAJO del vivo el 16% del tiempo con letra 14, 36%
//                     con 24 completa y 29% con 32 angosta. Y el ojo va delante de la voz. Con
//                     0 el renglon vivo es el primero de la ventana: todo sube un cuarto de
//                     renglon mas. Lo que NO cambia es cuanto tiempo se esta en el renglon de
//                     abajo del vivo: eso se baja con menos atraso en palabras.
//
export const MARGEN_RENGLONES_ARRIBA = 0

// Cuanto tarda la pantalla en pasar de un renglon al siguiente. Constante de tiempo de un
// acercamiento exponencial: con 70 ms, el renglon se recorre casi entero en unos 200.
// -13-10-2026, banco del motor-: la constante y la cuenta del acercamiento viven ahora en
// lib/deslizar.ts, con este mismo valor; se reexporta aqui para quien la importaba de la vista.
// Antes: export const MS_DESLIZAR = 70
export { MS_DESLIZAR } from '../lib/deslizar'

// TOPBANDA SE RESTABA DOS VECES, Y ESO SACABA EL RENGLON VIVO DE LA VENTANA.
//
// El contenedor que hace scroll tiene paddingTop: topBanda (mas abajo, donde se arma).
// Ese padding existe para que la primera linea del guion arranque ya dentro de la ventana
// clara sin tener que desplazar nada.
//
// Pero origen es el offsetTop del primer token, y offsetTop SE MIDE DESDE EL BORDE DEL
// CONTENEDOR, asi que ya trae ese padding adentro. Restar topBanda otra vez aca desplaza de
// menos: el texto queda topBanda pixeles mas abajo de donde deberia.
//
// Medido el 13 de septiembre de 2026 montando el DOM de verdad en el navegador, con la
// palabra 144 del guion que leyo Javier -el renglon exacto donde reporto que se le escapa-:
//
//   pantalla 480, letra 24   la ventana clara va de y=190 a y=290
//                            el renglon vivo deberia caer en y=223 y caia en y=418
//                            = 5.8 renglones FUERA de la ventana
//   pantalla 720, letra 32   4.2 renglones fuera
//   pantalla 720, letra 40   3.1 renglones fuera
//
// Y explica por que "al principio se lee bien": al arrancar, este Math.max clava el scroll
// en 0, y con el padding el texto empieza JUSTO dentro de la ventana. El desfase aparece
// recien cuando el texto empieza a desplazarse, y de ahi no se va mas.
//
// Javier venia diciendo hace dos semanas que terminaba leyendo fuera de la zona marcada.
// Yo busque la causa en el motor: la posicion en palabras estaba bien todo el tiempo -0.13
// palabras de error en esa misma palabra 144-. El defecto estaba en la unica capa que nunca
// habia medido, entre la palabra y el pixel.
//
// ESTO NO LO AGARRABA NINGUNA PRUEBA porque T144 y T146 llaman a esta funcion con renglones
// inventados y nunca montan el contenedor con su padding: comprueban la formula contra si
// misma. La prueba que hace falta monta el DOM.
export function calcularScrollTop(
  pixelPos: number,
  origen: number,
  filaPx: number,
  margenRenglonesArriba = MARGEN_RENGLONES_ARRIBA
): number {
  return Math.max(0, pixelPos - origen - margenRenglonesArriba * filaPx)
}

export function posicionEnPantalla(
  pixelPos: number,
  origen: number,
  topBanda: number,
  scrollTop: number
): number {
  return topBanda + (pixelPos - origen) - scrollTop
}

interface TeleprompterViewProps {
  script: Guion | string
  currentBlockIndex?: number
  currentLineIndex: number
  currentWordIndex: number
  fontSize?: number
  marginPercent?: number
  mirror?: boolean
  lineasZona?: number
  anclajeZona?: AnclajeZona
  motorAvance?: MotorDeAvance | null
  // Aquí estaba modeloMotor -G3-, el modelo aparte para el ancla; salió en G6: está adentro de motorAvance.
  diagnostico?: boolean
  columnaAngosta?: boolean
  colorFondo?: string
  colorLetra?: string
  tipoFuente?: 'sans' | 'serif'
  isRecording?: boolean
  // Punto rojo: GRABANDO VIDEO. No es isRecording del ASR.
  grabandoVideo?: boolean
  camaraEncendida?: boolean
  fondoToma?: FondoToma
  recuadroX?: number
  recuadroY?: number
  estadoToma?: 'listo' | 'leyendo'
  conCamara?: boolean
  setAnclajeZona?: (a: AnclajeZona) => void
  setMirror?: (v: boolean) => void
  // Tamano y ancho tambien en el cajon de la toma -27-09-2026-: ver ControlesAa.tsx.
  onLetraMenos?: () => void
  onLetraMas?: () => void
  // 28-09-2026, tarea 77: la ficha Aa elige el paso; Mas abre Ajustes.
  onElegirLetra?: (n: number) => void
  onAbrirAjustes?: () => void
  setColumnaAngosta?: (v: boolean) => void
  setMarginPercent?: (v: number) => void
  mostrarTiempo?: boolean
  setMostrarTiempo?: (v: boolean) => void
  setFondoToma?: (f: FondoToma) => void
  setRecuadroX?: (x: number) => void
  setRecuadroY?: (y: number) => void
  calidadVideo?: string
  setCalidadVideo?: (q: string) => void
  calidadesSoportadas?: string[]
  minutosDisponibles?: number | null
  estabilizar?: boolean
  setEstabilizar?: (v: boolean) => void
  soportaEstabilizacion?: boolean
  onVoltear?: () => void
  onEmpezar?: () => void
  // -momento heroe, 18-12-2026- true desde que Empezar se acepta hasta que la toma empieza o no logra empezar
  // -App, arrancandoToma-. Con el, el boton queda en marcha en el camino directo de la primera vez y vuelve a
  // circulo si la toma no empieza.
  arrancandoToma?: boolean
  onVolverListo?: () => void
  onToggleControles?: () => void
  onNavegacionManual?: (token: number) => void
  onModoManualChange?: (manual: boolean) => void
  onEstadoAvanceChange?: (
    // -G6- 'correa', 'fin-de-linea' y 'fin-de-bloque' eran frenos del motor viejo. Antes:
    // motivoFreno: 'silencio' | 'sin-calce' | 'correa' | 'fin-de-linea' | 'fin-de-bloque' | null,
    motivoFreno: 'silencio' | 'sin-calce' | null,
    avanzando: boolean,
    estado?: EstadoModo
  ) => void
  // EL TELÉFONO DE LADO -tarea 82, 29-09-2026-. App lo sabe por useLayout -'tel-h'- y lo pasa acá.
  // Con esto LISTO dibuja los dos rieles, la columna queda entre ellos y el recuadro vive en una
  // esquina. false: la pantalla vertical de siempre.
  horizontal?: boolean
  // La esquina del recuadro en horizontal -sigo_recuadro_esquina_h, la guarda App-.
  esquinaRecuadroH?: EsquinaRecuadroH
  setEsquinaRecuadroH?: (e: EsquinaRecuadroH) => void
  // LA TABLETA -tarea 83, 30-09-2026-. El diseño entero, no solo "de lado": 'tab-v' dibuja LISTO
  // con barra arriba y dock abajo, y 'tab-h' usa los rieles -horizontal sigue en true- con las
  // medidas de la tableta. Sin esto -las pruebas de siempre- sale de horizontal: 'tel-h' o 'tel-v'.
  layout?: Layout
  // Si los controles de la lectura están a la vista. En la tableta vertical, con ellos vuelve la
  // barra de arriba y el texto baja lo que ella mide, para que no quede encima de la palabra viva.
  controlesVisibles?: boolean
  // -motor-ventana, 15-12-2026- Lo que tapan abajo los controles de la ventana flotante, en px: esos renglones no se
  // ven y el salto lejano del modelo no va a ellos -rangoVisible-. En Leer, 0. Antes: no existía
  tapadoAbajoPx?: number
  // -tarea 88, 04-10-2026- La toma en pausa: el punto de grabar parpadea -P9, cerrada-.
  enPausa?: boolean
  // -tarea 88- Control por gestos, para la fila del panel de la cámara -FichasListo-. El motivo lo
  // arma App: 'soloFrontal' con la trasera, 'noDisponible' si el equipo no puede.
  gestosAlGrabar?: boolean
  setGestosAlGrabar?: (v: boolean) => void
  motivoSinGestos?: 'soloFrontal' | 'noDisponible' | null
  // -tarea 104- El modelo de gestos a pedido y el aviso de la voz que falta: los arma App y van tal
  // cual a FichasListo -láminas b y c-.
  modeloGestos?: EstadoModeloGestos | null
  pidiendoGestos?: boolean
  avisoVoz?: { texto: string; onReintentar: () => void } | null
  // -tarea 105- Bloqueos de las marcas de guía (recuadro / palma).
  hayDialogoPermiso?: boolean
  hayAvisoDescargaVoz?: boolean
  // -ajustes de pantallas, 10-10-2026- Los ajustes de lectura y pantalla con sus manejadores, para el
  // panel de Ajustes de la toma del dock -los mismos que recibe PantallaAjustes, armados en App-.
  ajustesLectura?: AjustesLectura
  // -ajustes de pantallas, segunda vuelta, 10-10-2026- La voz bajándose en LISTO -fracción 0..1, o null-,
  // la misma que recibe la pastilla de BarraDeTiempo. Con el dock va adentro, en el lugar de la duración.
  preparandoVoz?: number | null
  // PROTOTIPO DE LA VENTANA FLOTANTE, 08-11-2026. Antes: estas props no existían; Empezar, el dock,
  // la flecha de volver y los paneles de la toma se dibujaban siempre que LISTO lo pidiera.
  ocultarCromoDeLeer?: boolean
  // Antes: .lectura-sobre-imagen solo iba con la cámara de Sigo o el recuadro de lado.
  sobreImagenAjena?: boolean
  // PROTOTIPO DE LA VENTANA FLOTANTE, banda A, 09-11-2026. Con «Arriba», a cuántos px del borde queda el renglón
  // que se lee: en la ventana, 52 -bajo la cabecera de 48-, con o sin controles. Antes: siempre 0 -calcularBanda
  // con paddingSuperior 0-.
  margenBandaArribaPx?: number
  // PROTOTIPO, 09-11-2026. El selector «Ventana flotante» del dock -App lo arma- y la marca chica en Empezar cuando
  // está elegido. Antes: no existían; la ficha iba suelta arriba, en App.
  selectorFlotante?: React.ReactNode
  flotanteElegido?: boolean
  // -como las mejores, bloque 0, 21-12-2026- LA TARJETA DEL CIERRE de la primera lectura -CierreToma.tsx, la arma App-.
  // En LISTO ocupa el lugar del panel de antes de leer, sola: el panel no se dibuja mientras está. El guion queda
  // apagado detrás -data-cierre- y la pantalla no se oscurece.
  cierre?: React.ReactNode
}

// LA SANGRÍA DE LA PRIMERA LÍNEA -ajustes de pantallas, 10-10-2026, boceto 2-. Con el teléfono de pie,
// la flecha de volver -btn-volver-listo, 40 a 8 del borde- tapaba unos 11 dp de la primera letra, en
// Leer y en Grabar: la flecha y el texto están en el mismo lugar en las dos puertas. Solo la primera
// línea del guion entra 14 dp hacia la derecha -text-indent, así que nunca baja: queda a la misma
// altura, pegada al lente-; si la última palabra no cabe, pasa a la segunda línea. La sangría se
// queda también leyendo, para que el texto no se mueva al empezar. Los renglones se siguen midiendo
// del DOM, como siempre.
// Antes: export const SANGRIA_PRIMERA_LINEA_PX = 14
// -editor-ancho-texto, 11-10-2026- El mismo valor vive ahora en lib/cortesDeRenglon.ts, para que el
// editor lo use sin importar este archivo -que importa App, que importa el editor-. Se sigue
// exportando desde acá con el mismo nombre; la lectura no cambia.
export { SANGRIA_PRIMERA_LINEA_PX }

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let clean = hex.replace('#', '').trim()
  if (clean.length === 3) {
    clean = clean.split('').map(c => c + c).join('')
  }
  const num = parseInt(clean, 16)
  if (isNaN(num)) return { r: 0, g: 0, b: 0 }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  }
}

// EL VELO DE LOS CONTROLES DE ABAJO -28-09-2026-. En el moto g86 el circulo de Empezar o Parar y
// la pastilla del tiempo flotaban sobre el texto y se leian mezclados con el -"o las" montado
// sobre "00:19"-. Las apps profesionales ponen esos controles en una franja oscura; aca, mientras
// los controles estan a la vista -LISTO, o al tocar la pantalla leyendo-, un velo del color del
// fondo sube desde abajo y se desvanece. Arriba NO hay velo a proposito: el renglon vivo esta
// arriba sin holgura -calcularBanda- y un velo lo apagaria. Arriba basta el vidrio de los botones.
export function VeloControles({ colorFondo }: { colorFondo: string }) {
  const { r, g, b } = hexToRgb(colorFondo)
  return (
    <div
      className="velo-controles"
      data-testid="velo-controles"
      aria-hidden="true"
      // 31-10-2026, aprobado por Javier en el Redmi en vivo: opaco. Con 0.92 pasaba un 8 % de brillo
      // y las letras blancas se notaban detras del dock. Antes: rgba(${r}, ${g}, ${b}, 0.92)
      style={{ ['--velo' as any]: `rgba(${r}, ${g}, ${b}, 1)` }}
    />
  )
}

export default function TeleprompterView({
  script,
  currentBlockIndex = 0,
  currentLineIndex,
  fontSize = 28,
  marginPercent = 10,
  mirror = false,
  lineasZona = 3,
  anclajeZona = 'arriba',
  motorAvance,
  // Antes: modeloMotor = null, -salió en G6-
  diagnostico = false,
  columnaAngosta = true,
  colorFondo = '#000000',
  colorLetra = '#FFFFFF',
  tipoFuente = 'sans',
  isRecording = false,
  grabandoVideo = false,
  camaraEncendida = false,
  fondoToma = 'detras',
  recuadroX = 0.64,
  recuadroY = 0.52,
  estadoToma = 'leyendo',
  conCamara = false,
  setAnclajeZona,
  setMirror,
  onLetraMenos,
  onLetraMas,
  onElegirLetra,
  onAbrirAjustes,
  setColumnaAngosta,
  setMarginPercent,
  mostrarTiempo = true,
  setMostrarTiempo,
  setFondoToma,
  setRecuadroX,
  setRecuadroY,
  calidadVideo = '1080p',
  setCalidadVideo,
  calidadesSoportadas = [],
  minutosDisponibles = null,
  estabilizar,
  setEstabilizar,
  soportaEstabilizacion,
  onVoltear,
  onEmpezar,
  arrancandoToma = false,
  onVolverListo,
  onToggleControles,
  onNavegacionManual,
  onModoManualChange,
  onEstadoAvanceChange,
  horizontal = false,
  esquinaRecuadroH = 'der-abajo',
  setEsquinaRecuadroH,
  layout,
  controlesVisibles = false,
  tapadoAbajoPx = 0,
  enPausa = false,
  gestosAlGrabar = false,
  setGestosAlGrabar,
  motivoSinGestos = null,
  modeloGestos = null,
  pidiendoGestos = false,
  avisoVoz = null,
  ajustesLectura,
  preparandoVoz = null,
  hayDialogoPermiso = false,
  hayAvisoDescargaVoz = false,
  ocultarCromoDeLeer = false,
  sobreImagenAjena = false,
  margenBandaArribaPx = 0,
  selectorFlotante,
  flotanteElegido = false,
  cierre = null
}: TeleprompterViewProps) {
  useTextos()
  const containerRef = useRef<HTMLDivElement | null>(null)
  // La superficie entera -tarea 83-: su rectángulo es la ventana de la lectura, y con la cámara
  // detrás en tableta la vista previa se pone ahí -lib/camara.ts, ventanaMedida-.
  const superficieRef = useRef<HTMLDivElement | null>(null)
  const diseno: Layout = layout ?? (horizontal ? 'tel-h' : 'tel-v')
  const tabletaVertical = diseno === 'tab-v'
  const tableta = diseno === 'tab-v' || diseno === 'tab-h'
  // null = automatico: el brillo es el del sistema hasta que se toca la barra.
  const [brillo, setBrillo] = useState<number | null>(null)
  const [brilloSistema, setBrilloSistema] = useState<number | null>(null)

  useBrilloAlCambiarEstado(brillo)

  useEffect(() => {
    return () => {
      restaurarBrillo()
    }
  }, [])

  const modoManualRef = useRef(false)
  const finManualRef = useRef<number | null>(null)
  const [arrastrandoRecuadro, setArrastrandoRecuadro] = React.useState(false)
  // -tarea 105- Marcas de guía del recuadro y de la palma.
  const [marcaActiva, setMarcaActiva] = useState<'recuadro' | 'palma' | null>(null)
  const [anclaMarcaEl, setAnclaMarcaEl] = useState<HTMLElement | null>(null)
  // Si la posición ya no es la de fábrica, la persona arrastró en una sesión anterior.
  const arrastroRecuadroRef = useRef(recuadroX !== 0.64 || recuadroY !== 0.52)
  function alArrastrandoRecuadro(v: boolean) {
    setArrastrandoRecuadro(v)
    if (v) {
      arrastroRecuadroRef.current = true
      marcarComoVista('recuadro')
      if (marcaActiva === 'recuadro') {
        setMarcaActiva(null)
        setAnclaMarcaEl(null)
      }
      // Liberar: arrastrar gasta la marca y deja libre para otra en esta sesión.
      liberarMarcaEnSesion()
    }
  }
  function cerrarMarcaActiva(motivo: 'entendido' | 'afuera') {
    // -pistas una vez, 21-12-2026- La pista quedó vista al abrirse -abrirMarcaSiCorresponde-: tocarla o tocar afuera
    // solo la cierran. Antes:
    // if (marcaActiva) {
    //   if (motivo === 'entendido') {
    //     marcarComoVista(marcaActiva)
    //   } else {
    //     // Antes: marcarComoVista(marcaActiva) también al tocar afuera.
    //     // No gasta forever, pero no reaparece mientras recuadro/gestos sigan igual.
    //     registrarCierreAfuera(marcaActiva)
    //   }
    // }
    void motivo
    // Antes: liberar solo con afuera/desmontar; Entendido dejaba el tope de sesión.
    liberarMarcaEnSesion()
    setMarcaActiva(null)
    setAnclaMarcaEl(null)
  }
  const marcaActivaRef = useRef(marcaActiva)
  marcaActivaRef.current = marcaActiva
  // Si se sale de Grabar con la marca a la vista: no queda vista; se libera la sesión.
  // -pistas una vez, 21-12-2026- Sí queda vista: se gastó al abrirse. Salir solo la cierra y libera.
  useEffect(() => {
    return () => {
      if (marcaActivaRef.current) {
        liberarMarcaEnSesion()
      }
    }
  }, [])
  // 28-09-2026, tarea 77: el cajon panel-ajustes-toma y el engranaje de LISTO
  // se fueron. Queda panelFicha: un panel chico a la vez, pegado a su ficha.
  // panelTomaAbierto era el cajon entero, y se cerraba tambien arrastrandolo
  // hacia abajo -como el Aa-; ese arrastre se fue con el cajon.
  const [botonTransformado, setBotonTransformado] = useState(false)
  useEffect(() => {
    if (estadoToma === 'listo') {
      setBotonTransformado(false)
    }
  }, [estadoToma])
  // -momento heroe, 18-12-2026- EL BOTON SIGUE EL ARRANQUE. Mientras App arranca la toma, el boton queda en marcha
  // -tambien en el camino directo de la primera vez, que no lo toca-. Si el arranque termina y la toma sigue en LISTO
  // -microfono negado, la voz no bajo, el aviso del limite gratis-, vuelve a circulo. Antes solo volvia al volver
  // estadoToma a 'listo', y en esos casos estadoToma nunca habia dejado 'listo': el boton quedaba cuadrado.
  const arrancandoAntesRef = useRef(arrancandoToma)
  useEffect(() => {
    const antes = arrancandoAntesRef.current
    arrancandoAntesRef.current = arrancandoToma
    if (arrancandoToma && !antes) {
      setBotonTransformado(true)
    } else if (!arrancandoToma && antes && estadoToma === 'listo') {
      setBotonTransformado(false)
    }
  }, [arrancandoToma, estadoToma])
  const [panelFicha, setPanelFicha] = React.useState<PanelFicha>(null)
  // La barra de brillo parte del brillo que tiene la pantalla ahora.
  useEffect(() => {
    if (panelFicha !== 'brillo' || brillo !== null) return
    let vivo = true
    leerBrilloSistema().then((v) => { if (vivo) setBrilloSistema(v) })
    return () => { vivo = false }
  }, [panelFicha, brillo])

  const guionObj: Guion = typeof script === 'string' ? {
    id: 'temp',
    titulo: 'Temp',
    idioma: 'es',
    creado: 0,
    modificado: 0,
    bloques: [{ id: 'b1', nombre: '', texto: script }]
  } : script

  const tokensRef = useRef<Token[]>(tokenizarGuion(guionObj))

  useEffect(() => {
    tokensRef.current = tokenizarGuion(guionObj)
  }, [script])

  // -tarea 105- Marca del recuadro: primera vez que el fondo pasa a 'recuadro' en LISTO.
  // Solo se marca vista si el ancla está en el DOM -si no, se reintenta en el siguiente frame-.
  // -pistas una vez, 21-12-2026- Esa comprobación es la que impide gastar una pista que nadie vio: abrir ya la gasta.
  useEffect(() => {
    if (marcaActiva) return
    const comunes = {
      idGuion: guionObj.id,
      idsBloques: (guionObj.bloques || []).map((b) => b.id),
      enLecturaOToma: estadoToma !== 'listo',
      hayAvisoVoz: !!avisoVoz || hayAvisoDescargaVoz,
      hayDialogoPermiso
    }
    const puede = debeMostrarMarcaRecuadro({
      yaVista: marcaYaVista('recuadro'),
      fondoEsRecuadro: fondoToma === 'recuadro' && camaraEncendida,
      estadoListo: estadoToma === 'listo',
      yaArrastro: arrastroRecuadroRef.current,
      // -como-las-mejores, bloque A, 21-12-2026- Con un panel de las fichas abierto -el de «Imagen de la cámara» tapa el recuadro- la pista
      // espera a que se cierre.
      menuAbierto: panelFicha !== null,
      ...comunes
    })
    if (!puede) return
    let cancelado = false
    const intentar = () => {
      if (cancelado) return
      const el = document.querySelector('[data-testid="recuadro-camara"]') as HTMLElement | null
      if (!el) return
      if (!abrirMarcaSiCorresponde('recuadro', true)) return
      setAnclaMarcaEl(el)
      setMarcaActiva('recuadro')
    }
    intentar()
    const id = requestAnimationFrame(intentar)
    return () => {
      cancelado = true
      cancelAnimationFrame(id)
    }
  // -como-las-mejores, bloque A, 21-12-2026- panelFicha en las dependencias. Antes: sin panelFicha.
  }, [fondoToma, estadoToma, camaraEncendida, avisoVoz, hayAvisoDescargaVoz, hayDialogoPermiso, marcaActiva, guionObj.id, panelFicha])

  // -tarea 105- Marca de la palma: primera vez que se encienden los gestos.
  // Espera mientras modeloGestos.estado === 'bajando' o pidiendoGestos (diálogo de Play).
  // preparandoGestos es SOLO la clave i18n, no el estado.
  useEffect(() => {
    if (marcaActiva) return
    const modeloBajando = !!(modeloGestos && modeloGestos.estado === 'bajando')
    const comunes = {
      idGuion: guionObj.id,
      idsBloques: (guionObj.bloques || []).map((b) => b.id),
      enLecturaOToma: estadoToma !== 'listo',
      hayAvisoVoz: !!avisoVoz || hayAvisoDescargaVoz,
      hayDialogoPermiso
    }
    const puede = debeMostrarMarcaPalma({
      yaVista: marcaYaVista('palma'),
      gestosEncendidos: !!gestosAlGrabar,
      motivoSinGestos: motivoSinGestos ?? null,
      modeloBajando,
      pidiendoGestos: !!pidiendoGestos,
      ...comunes
    })
    if (!puede) return
    let cancelado = false
    const intentar = () => {
      if (cancelado) return
      const el = document.querySelector('[data-testid="switch-gestos"]') as HTMLElement | null
      if (!el) return
      if (!abrirMarcaSiCorresponde('palma', true)) return
      setAnclaMarcaEl(el)
      setMarcaActiva('palma')
    }
    intentar()
    const id = requestAnimationFrame(intentar)
    return () => {
      cancelado = true
      cancelAnimationFrame(id)
    }
  }, [gestosAlGrabar, motivoSinGestos, modeloGestos, pidiendoGestos, estadoToma, avisoVoz, hayAvisoDescargaVoz, hayDialogoPermiso, marcaActiva, guionObj.id])

  // Si se apaga el interruptor de gestos con la marca de palma a la vista, cuenta como usada.
  useEffect(() => {
    if (marcaActiva !== 'palma') return
    if (gestosAlGrabar || pidiendoGestos) return
    marcarComoVista('palma')
    liberarMarcaEnSesion()
    setMarcaActiva(null)
    setAnclaMarcaEl(null)
  }, [gestosAlGrabar, pidiendoGestos, marcaActiva])

  // aria-describedby del control anclado mientras la marca está a la vista.
  useEffect(() => {
    if (!marcaActiva || !anclaMarcaEl) return
    const id = marcaActiva === 'recuadro' ? 'marca-guia-recuadro-desc' : 'marca-guia-palma-desc'
    const prev = anclaMarcaEl.getAttribute('aria-describedby')
    anclaMarcaEl.setAttribute('aria-describedby', id)
    return () => {
      if (prev) anclaMarcaEl.setAttribute('aria-describedby', prev)
      else anclaMarcaEl.removeAttribute('aria-describedby')
    }
  }, [marcaActiva, anclaMarcaEl])

  const filaPx = fontSize * 1.4
  const alturaLineaPx = filaPx + 16
  const [altoLineaViva, setAltoLineaViva] = React.useState<number>(filaPx)
  const [altoContenedor, setAltoContenedor] = React.useState<number>(0)
  const [anchoContenedor, setAnchoContenedor] = React.useState<number>(0)
  // Donde esta la columna de texto, a lo ancho: el panel de la ventana de
  // lectura va detras de ella cuando el texto esta sobre la camara.
  const [columnaX, setColumnaX] = React.useState<{ izquierda: number; ancho: number } | null>(null)
  const { topBanda, altoBanda } = altoContenedor > 0
    // ARRIBA, SIN HOLGURA -24-09-2026-. Eran 20 px entre el borde de arriba del texto y
    // la ventana. Ver REFERENCIA DEL RENGLON VIVO, en el lazo.
    // Antes -hasta el 09-11-2026-: calcularBanda(altoContenedor, filaPx, lineasZona, anclajeZona, 0, 20, altoLineaViva)
    ? calcularBanda(altoContenedor, filaPx, lineasZona, anclajeZona, margenBandaArribaPx, 20, altoLineaViva)
    : { topBanda: 0, altoBanda: 0 }

  const isWhiteBg = colorFondo.toUpperCase() === '#FFFFFF'
  const colorTextoEfectivo = colorLetraEfectiva(colorFondo, colorLetra)
  const fontFamilyCss = familiaLectura(tipoFuente)

  const renglonesRef = useRef<Renglon[]>([])
  // -motor-ventana- lo que tapan los controles de la ventana, para el lazo sin rehacerlo. Antes: no existía
  const tapadoAbajoRef = useRef(tapadoAbajoPx)
  tapadoAbajoRef.current = tapadoAbajoPx
  // En que encendido del registro se anotaron los renglones. La toma lo enciende
  // DESPUES de que la vista midio sus renglones -el video empieza con la lectura-,
  // asi que el lazo los vuelve a anotar la primera vez que lo ve encendido.
  const renglonesAnotadosRef = useRef<number>(-1)
  const origenRef = useRef<number>(0)
  const scrollSuaveRef = useRef<number | null>(null)
  // EL RESORTE -lib/deslizar.ts, 13-10-2026-, ENCENDIDO salvo localStorage sigo_resorte = '0'. Javier
  // lo dejo encendido de fabrica el 14-10-2026 despues de dos lecturas en el Redmi: el tiron de
  // arranque bajo de 412 a 125 px/s, termina en el mismo tiempo y sigue igual.
  // Antes: EL RESORTE -lib/deslizar.ts, 13-10-2026-, APAGADO salvo localStorage sigo_resorte = '1'. Se lee
  // Se lee una vez al entrar a leer, no en cada cuadro. velocidadScrollRef es la otra mitad del estado del
  // resorte -px/ms-; reiniciarResorteRef pide al lazo partir del scroll real con velocidad cero.
  const resorteRef = useRef(false)
  const velocidadScrollRef = useRef(0)
  const reiniciarResorteRef = useRef(true)
  const renglonTrabadoRef = useRef<number | null>(null)
  // Aquí estaban la compensación de la demora del reconocedor -lib/compensacion.ts- y la ref del modelo aparte
  // -G3-; salieron en G6: el motor de la voz es el modelo y su posición ya es lo que se muestra.
  // EL DESTACADO DE LECTURA -lib/destacado.ts-. Tres capsulas -una por renglon; con la regla
  // de 4 a 6 palabras se usan a lo sumo dos- que el lazo mueve tocando su estilo directo: la
  // vista entera no se vuelve a dibujar en cada palabra. clave evita medir si nada cambio.
  const capsulasRef = useRef<Array<HTMLDivElement | null>>([null, null, null])
  const destacadoPrevRef = useRef<{ clave: string; renglones: Renglon[] | null }>({ clave: '', renglones: null })
  // -tarea 106- La franja de foco de Velocidad fija: el ultimo renglon pintado.
  const franjaPrevRef = useRef<{ clave: string; renglones: Renglon[] | null }>({ clave: '', renglones: null })
  const velocidad = useVelocidadFija()
  const estadoTomaRef = useRef(estadoToma)
  estadoTomaRef.current = estadoToma
  // Al entrar a leer se lee el interruptor del resorte, una vez. Con movimiento reducido, como hoy.
  useEffect(() => {
    if (estadoToma !== 'leyendo') return
    // -14-10-2026-: encendido salvo '0'; si localStorage falla, encendido.
    // Antes:
    // let encendido = false
    // try {
    //   encendido = window.localStorage.getItem('sigo_resorte') === '1'
    // } catch (e) {
    //   encendido = false
    // }
    let encendido = true
    try {
      encendido = window.localStorage.getItem('sigo_resorte') !== '0'
    } catch (e) {
      encendido = true
    }
    resorteRef.current = encendido && !movimientoApagado()
    reiniciarResorteRef.current = true
    velocidadScrollRef.current = 0
  }, [estadoToma])
  // -tarea 89, 04-10-2026-: el diseño, para la línea 'pantalla' del registro. En una referencia
  // porque recalcularGeometria y el lazo no se rearman al girar el teléfono.
  const horizontalRef = useRef(horizontal)
  horizontalRef.current = horizontal
  // -mezcla con la 83, 04-10-2026- Con la tableta, «horizontal» también es tab-h, y tab-v no lo es:
  // la línea 'pantalla' anota el diseño entero -diseno, arriba- para no confundir una tableta con un
  // teléfono. Antes: diseno: horizontalRef.current ? 'tel-h' : 'tel-v'.
  const disenoRef = useRef(diseno)
  disenoRef.current = diseno
  const ultimoCuadroRef = useRef<number | null>(null)

  const recalcularGeometria = React.useCallback(() => {
    const container = containerRef.current
    if (!container) return
    const alto = container.clientHeight || 0
    setAltoContenedor(alto)
    setAnchoContenedor(container.clientWidth || 0)
    const columna = container.querySelector('[data-testid="columna-texto"]') as HTMLElement | null
    if (columna && columna.offsetWidth > 0) {
      setColumnaX({ izquierda: columna.offsetLeft, ancho: columna.offsetWidth })
    }
    const els = container.querySelectorAll('[data-token]')
    const medidas: MedidaToken[] = Array.from(els).map(el => ({
      token: Number((el as HTMLElement).dataset.token),
      top: (el as HTMLElement).offsetTop
    }))
    const r = agruparEnRenglones(medidas, filaPx)
    renglonesRef.current = r
    // Para medir el atraso en RENGLONES y no solo en palabras -24-09-2026-: el primer
    // token de cada renglon. No cuesta nada con el registro apagado.
    anotar({ tipo: 'renglones', inicios: r.map((x) => x.desdeToken) })
    // -tarea 89-: el diseño y el tamaño con que salieron estos renglones.
    anotar({ tipo: 'pantalla', diseno: disenoRef.current, ancho: container.clientWidth || 0, alto: alto })
    renglonesAnotadosRef.current = generacionDiagnostico()
    origenRef.current = medidas.length > 0 ? medidas[0].top : 0
  }, [filaPx])

  useEffect(() => {
    renglonTrabadoRef.current = null
    recalcularGeometria()
    const container = containerRef.current
    if (!container) return
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        recalcularGeometria()
      })
      observer.observe(container)
      return () => observer.disconnect()
    }
  // 29-09-2026, tarea 82: también al cambiar de diseño y de lado del recuadro. El relleno de la
  // columna cambia sin que el contenedor cambie de tamaño, y el ResizeObserver no se entera.
  // 30-09-2026, tarea 83: y al cambiar de diseño -girar la tableta en plena toma-, para que el
  // renglón vivo se ancle de nuevo en su palabra con la columna nueva.
  // 24-11-2026, donde-lees-mide: y al cambiar dónde se lee -anclajeZona, que mueve topBanda- y la
  // tipografía -tipoFuente-.
  // El contenedor lleva paddingTop: topBanda y un paddingBottom que le resta topBanda, así que su
  // alto no cambia y el ResizeObserver no se entera; la tipografía cambia dónde se corta cada
  // renglón sin cambiar el tamaño del contenedor. Con los renglones viejos, un cliente con la 1.2
  // pasó de Al medio a Arriba y el texto quedó pegado arriba: al soltarlo, tokenEnLaBanda()
  // devolvía un token unas 11 líneas más adelante y la toma partía de ahí.
  // Antes: }, [script, fontSize, columnaAngosta, marginPercent, recalcularGeometria, horizontal, esquinaRecuadroH, fondoToma, camaraEncendida, diseno])
  }, [script, fontSize, columnaAngosta, marginPercent, recalcularGeometria, horizontal, esquinaRecuadroH, fondoToma, camaraEncendida, diseno, topBanda, tipoFuente])

  // Donde quedo dibujado el hueco del recuadro -RecuadroCamara, onRect-: la camara va ahi.
  const [rectRecuadro, setRectRecuadro] = React.useState<{ x: number; y: number; width: number; height: number } | undefined>(undefined)

  useEffect(() => {
    if (!conCamara) return
    // LA CÁMARA DETRÁS EN TABLETA CUBRE LA VENTANA -tarea 83, 30-09-2026-. Se mide la superficie de
    // la lectura -fija, de borde a borde de la ventana- y no window.screen: en ventana dividida o
    // en un plegable la pantalla física es otra cosa. En el teléfono queda como estaba -la 82-.
    const r = tableta && superficieRef.current ? superficieRef.current.getBoundingClientRect() : null
    const ventanaMedida = r && r.width > 0 && r.height > 0
      ? { x: r.left, y: r.top, width: r.width, height: r.height }
      : undefined
    actualizarConfigCamara({
      fondoToma,
      recuadroX,
      recuadroY,
      vistaW: anchoContenedor || (typeof window !== 'undefined' ? window.innerWidth : 360),
      vistaH: altoContenedor || (typeof window !== 'undefined' ? window.innerHeight : 640),
      rectRecuadro: fondoToma === 'recuadro' ? rectRecuadro : undefined,
      ventanaMedida
    })
  }, [conCamara, fondoToma, recuadroX, recuadroY, anchoContenedor, altoContenedor, rectRecuadro, tableta])

  useEffect(() => {
    if (motorAvance || isRecording) return
    const el = containerRef.current
    if (!el) return
    const target = el.querySelector(`[data-block="${currentBlockIndex}"][data-line="${currentLineIndex}"]`) as HTMLElement
    if (target) {
      const top = target.offsetTop - topBanda
      if (typeof el.scrollTo === 'function') {
        el.scrollTo({ top, behavior: 'smooth' })
      } else {
        el.scrollTop = top
      }
    }
  }, [currentBlockIndex, currentLineIndex, motorAvance, isRecording, topBanda])

  useEffect(() => {
    if (!containerRef.current) return
    const target = containerRef.current.querySelector(`[data-block="${currentBlockIndex}"][data-line="${currentLineIndex}"]`) as HTMLElement
    if (target) {
      const h = target.clientHeight || filaPx
      setAltoLineaViva(h)
    }
  }, [currentBlockIndex, currentLineIndex, filaPx])

  const pointerStartPosRef = useRef<{ x: number; y: number } | null>(null)
  const isDraggingGestureRef = useRef<boolean>(false)

  // LOS AVISOS DE LOS GESTOS VIVEN EN UNA REFERENCIA, NO EN LAS DEPENDENCIAS DEL EFECTO -tarea 85,
  // 29-09-2026-. App le pasa funciones nuevas en cada dibujo: onToggleControles es una flecha
  // escrita en el JSX e irAToken -onNavegacionManual- se crea en cada vuelta de useSeguidor. Con
  // ellas en las dependencias, el efecto de los gestos se desarmaba y se volvía a armar cada vez
  // que App se dibujaba, y su limpieza borraba el temporizador que apaga el modo manual. Mostrar
  // los controles dibuja App al tiro, así que el temporizador no alcanzaba a correr nunca:
  // modoManualRef quedaba en true y el lazo dejaba de escribir el scrollTop hasta el siguiente
  // arrastre. Javier lo vio en su moto g86: tras Seguir el texto no lo acompañaba, y arrastrarlo
  // lo enderezaba. filaPx y topBanda van también aquí: tokenEnLaBanda los lee al soltar, y un
  // cambio de letra en medio de un arrastre tampoco puede borrar el temporizador.
  // -correccion 1- fija: al soltar el arrastre con Velocidad fija, la posicion sale de la inversa.
  // Antes:
  // const gestosRef = useRef({ onNavegacionManual, onModoManualChange, onToggleControles, filaPx, topBanda })
  // gestosRef.current = { onNavegacionManual, onModoManualChange, onToggleControles, filaPx, topBanda }
  const fijaGestos = esMotorFijo(motorAvance)
  const gestosRef = useRef({ onNavegacionManual, onModoManualChange, onToggleControles, filaPx, topBanda, fija: fijaGestos })
  gestosRef.current = { onNavegacionManual, onModoManualChange, onToggleControles, filaPx, topBanda, fija: fijaGestos }

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const MS_PARA_SOLTAR = 350

    function tokenEnLaBanda(): number {
      const tokens = tokensRef.current
      const cont = containerRef.current
      if (!cont || tokens.length === 0) return 0
      const { filaPx, topBanda } = gestosRef.current

      const origen = origenRef.current
      // El renglon vivo esta en scrollTop + topBanda + MARGEN_RENGLONES_ARRIBA renglones
      // -REFERENCIA DEL RENGLON VIVO, en el lazo-. Era origen + un renglon, de cuando el
      // margen era 1 y el vivo se media desde el primer token.
      void origen
      const buscado = cont.scrollTop + topBanda + MARGEN_RENGLONES_ARRIBA * filaPx

      const renglones = renglonesRef.current
      // -correccion 1- Con Velocidad fija el motor sigue desde donde quedo la pantalla, con fraccion:
      // la inversa de pxDePosicion. Con la voz, el renglon mas cercano, como siempre.
      if (gestosRef.current.fija && renglones.length > 0) return posicionDePx(buscado, renglones)
      if (renglones.length > 0) {
        let mejorToken = 0
        let mejorDist = Infinity
        for (const r of renglones) {
          const d = Math.abs(r.top - buscado)
          if (d < mejorDist) {
            mejorDist = d
            mejorToken = r.desdeToken
          }
        }
        return mejorToken
      }

      return 0
    }

    function empezar(e: Event) {
      isDraggingGestureRef.current = false
      if ('clientX' in (e as PointerEvent)) {
        const pe = e as PointerEvent
        pointerStartPosRef.current = { x: pe.clientX, y: pe.clientY }
      } else if ('touches' in (e as TouchEvent) && (e as TouchEvent).touches.length > 0) {
        const te = (e as TouchEvent).touches[0]
        pointerStartPosRef.current = { x: te.clientX, y: te.clientY }
      }

      // Si el dedo vuelve mientras corre la espera de un arrastre anterior, el modo manual
      // sigue: se borra la espera y la vuelve a poner terminar().
      if (finManualRef.current !== null) {
        window.clearTimeout(finManualRef.current)
        finManualRef.current = null
      }
      // EL DEDO QUE SE APOYA TODAVÍA NO ES UN ARRASTRE -tarea 85, 29-09-2026-. Aquí se encendía
      // el modo manual en cuanto el dedo tocaba el texto, y un toque es casi siempre el que
      // muestra u oculta los controles, justo antes de Pausa o de Seguir. El modo manual se
      // enciende recién cuando el dedo se mueve más de 8 px -mover- o con la rueda.
      if (e.type === 'wheel') entrarAModoManual()
    }

    function entrarAModoManual() {
      if (modoManualRef.current) return
      modoManualRef.current = true
      // El dedo mueve el texto: al volver, el resorte parte de donde quedo y quieto.
      reiniciarResorteRef.current = true
      const { onModoManualChange } = gestosRef.current
      if (onModoManualChange) onModoManualChange(true)
    }

    function mover(e: Event) {
      if (pointerStartPosRef.current) {
        let cx = 0
        let cy = 0
        if ('clientX' in (e as PointerEvent)) {
          const pe = e as PointerEvent
          cx = pe.clientX
          cy = pe.clientY
        } else if ('touches' in (e as TouchEvent) && (e as TouchEvent).touches.length > 0) {
          const te = (e as TouchEvent).touches[0]
          cx = te.clientX
          cy = te.clientY
        }
        const dist = Math.hypot(cx - pointerStartPosRef.current.x, cy - pointerStartPosRef.current.y)
        if (dist > 8) {
          isDraggingGestureRef.current = true
          // Ahora sí es un arrastre: desde aquí el lazo deja de pisar lo que mueve el dedo.
          entrarAModoManual()
        }
      }
    }

    function terminar(e: Event) {
      if ('type' in e && (e.type === 'wheel' || e.type === 'touchmove')) {
        isDraggingGestureRef.current = true
      }

      const { onToggleControles } = gestosRef.current
      if (!isDraggingGestureRef.current && onToggleControles) {
        onToggleControles()
      }

      pointerStartPosRef.current = null

      // UN TOQUE NO MUEVE EL TEXTO, ASÍ QUE NO LE DICE NADA AL MOTOR -tarea 85, 29-09-2026-. La
      // espera de 350 ms y el irAToken del final corrían también tras un toque. irAToken
      // reinicia el arranque del motor -otra vez siete palabras antes de moverse- y pone al
      // seguidor en el renglón que esté en la ventana aunque la persona esté en otro. Queda
      // solo para cuando hubo arrastre o rueda: ahí la persona sí eligió dónde seguir.
      if (!modoManualRef.current) return

      if (finManualRef.current !== null) window.clearTimeout(finManualRef.current)
      finManualRef.current = window.setTimeout(() => {
        finManualRef.current = null
        modoManualRef.current = false
        reiniciarResorteRef.current = true
        const { onModoManualChange, onNavegacionManual } = gestosRef.current
        if (onModoManualChange) onModoManualChange(false)
        if (onNavegacionManual) onNavegacionManual(tokenEnLaBanda())
      }, MS_PARA_SOLTAR)
    }

    el.addEventListener('pointerdown', empezar)
    el.addEventListener('touchstart', empezar, { passive: true })
    el.addEventListener('pointermove', mover)
    el.addEventListener('touchmove', mover, { passive: true })
    el.addEventListener('wheel', empezar, { passive: true })
    el.addEventListener('pointerup', terminar)
    el.addEventListener('touchend', terminar)
    el.addEventListener('wheel', terminar, { passive: true })

    return () => {
      el.removeEventListener('pointerdown', empezar)
      el.removeEventListener('touchstart', empezar)
      el.removeEventListener('pointermove', mover)
      el.removeEventListener('touchmove', mover)
      el.removeEventListener('wheel', empezar)
      el.removeEventListener('pointerup', terminar)
      el.removeEventListener('touchend', terminar)
      el.removeEventListener('wheel', terminar)
      if (finManualRef.current !== null) window.clearTimeout(finManualRef.current)
    }
  // topBanda: tokenEnLaBanda la usa desde el 24-09-2026; con anclaje medio o abajo cambia al medir.
  // Desde la tarea 85 -29-09-2026- topBanda, filaPx y los avisos se leen de gestosRef: si
  // estuvieran aquí, cada dibujo de App desarmaría el efecto y su limpieza borraría la espera
  // que apaga el modo manual -ver gestosRef-. El efecto se arma una vez por contenedor.
  }, [])

  useEffect(() => {
    if (!motorAvance) return

    let animId: number
    const animate = () => {
      const tAhora = performance.now()
      const st = motorAvance.estadoEn(tAhora)
      if (onEstadoAvanceChange) {
        onEstadoAvanceChange(st.motivoFreno, st.avanzando, st.estado)
      }

      // -24-09-2026: aca se calculaba textoEstadoLector -"En pausa", "Detenido"- con un
      // setState en cada cuadro, para un cartel que ya no se pinta -ver el comentario del
      // cartel del motor, mas abajo-. Se saco: cada cambio redibujaba la vista entera. Y
      // tInicioBuscandoRef, que solo se escribia.

      let renglones = renglonesRef.current
      if (renglones.length === 0) {
        recalcularGeometria()
        renglones = renglonesRef.current
      }

      const origen = origenRef.current
      // LA CUENTA VIVE EN UN SOLO LUGAR. Aca estaba repetida a mano, asi que la funcion
      // calcularScrollTop -la que miran las pruebas- no era la que corria en la pantalla.
      //
      // Y EL BLANCO ES EL PIXEL DEL RENGLON, NO EL INTERPOLADO. Con pixelDePosicion, decir
      // las cuatro palabras de un renglon desplazaba la pantalla un renglon entero repartido
      // desde la primera palabra: el renglon que se esta leyendo se iba subiendo mientras se
      // lo leia. Con pixelDeRenglon la pantalla se queda quieta durante todo el renglon y se
      // mueve una sola vez al cruzar al siguiente.
      // Y NO PASA DEL RENGLON DONDE ESTA LA ULTIMA PALABRA QUE SE OYO.
      //
      // avance.ts ya tiene este invariante escrito, y en mayusculas: "EL TEXTO NUNCA SE
      // MUESTRA MAS DE adelantoMaximo PALABRAS POR DELANTE DE LA ULTIMA PALABRA QUE EL
      // RECONOCEDOR UBICO EN EL GUION", con adelantoMaximo = 3. Se cumple siempre.
      //
      // El problema es la UNIDAD. Tres palabras de adelanto, con los 4.1 palabras por
      // renglon medidos en la lectura de Javier, son tres cuartos de renglon: si la ultima
      // palabra oida cae en cualquiera de las tres ultimas posiciones de un renglon -3 de
      // cada 4 palabras- la pantalla ya tiene permiso para estar en el siguiente. El tope se
      // respeta y el renglon se va igual.
      //
      // Aca se aplica el mismo tope en renglones: el renglon mostrado es el de la evidencia,
      // no el de la posicion estimada. Si no te oyo, no se mueve.
      //
      // El min con st.posicion NO es una precaucion de mas: durante el arranque de 7
      // palabras, y en silencio, y en DETENIDO, es posicion la que se queda quieta mientras
      // ultimoCalce sigue avanzando. Sin ese min, el texto se movia durante el arranque.
      //
      // -24-09-2026: y mientras SIGUE, se le suma lo que la persona alcanza a decir en la
      // demora medida del reconocedor -lib/compensacion.ts, con las cifras-. En el
      // arranque, en silencio y en DETENIDO no hay compensacion: queda el min de siempre.
      // -G6- Todo lo de arriba sobre el tope de avance.ts, el arranque y la compensación era del motor viejo, que
      // salió en G6. El ancla es la posición del modelo, que tiene sus propios topes -EXTRA_MAX, el renglón nuevo
      // con voz, el alcance: mostrar, modelo.ts-. Aquí se reiniciaba la compensación en el modo manual.
      // -tarea 106- Con Velocidad fija no hay reconocedor ni demora que compensar: el renglon es el
      // de la posicion del motor fijo. -G6- Antes seguía: «Con la voz, la cuenta de siempre, sin tocar.» -la
      // compensación del motor viejo, que salió-.
      const fija = esMotorFijo(motorAvance)
      // -G6- EL ANCLA ES LA POSICIÓN DEL MOTOR: con la voz es mostrar(tAhora) del modelo -estadoEn, motorModelo.ts,
      // una sola llamada por cuadro, como antes-; con Velocidad fija, la del motor fijo. Antes:
      // const anclaRenglon = anclaDeLaVista(fija, modeloMotorRef.current, compensacionRef.current, st, tAhora)
      const anclaRenglon = st.posicion
      const idxAncla = indiceDeRenglon(renglones, anclaRenglon)
      if (modoManualRef.current) renglonTrabadoRef.current = null
      renglonTrabadoRef.current = avanzarTrabado(
        renglonTrabadoRef.current,
        idxAncla,
        anclaRenglon,
        renglones
      )
      const renglonTrabado = renglones[renglonTrabadoRef.current]
      // REFERENCIA DEL RENGLON VIVO: topBanda, NO origen -24-09-2026, visto en el telefono-.
      //
      // origen es donde descansa el primer token, y trae adentro el paddingTop -topBanda,
      // 20 px- MAS el margen de 16 px de la primera linea. Restarlo dejaba el renglon vivo
      // 36 px por debajo del borde de arriba del texto, SIEMPRE, con cualquier letra. Con
      // la camara detras no hay velo, asi que en esos 36 px se ven los renglones ya leidos:
      // con letra 14 -19,6 px por renglon- casi dos. Grabando la pantalla de Javier con
      // letra 14, cuando decia "que nunca vamos a poder superar" ese renglon era el TERCERO
      // de arriba, y el dijo "la regla general fue el tercer renglon". Con letra 42 los 36
      // px no alcanzan a un renglon: por eso la letra grande andaba mejor y la chica no.
      //
      // Con topBanda de referencia el vivo cae exactamente en topBanda + MARGEN renglones
      // del borde de arriba, que es lo que dice posicionEnPantalla. Y topBanda arriba es 0.
      void origen
      // -correccion 1, Velocidad fija- El blanco sale de la posicion a pixeles constantes, no del
      // renglon trabado: sube un poco cada cuadro. Con la voz, lo de siempre.
      // Antes:
      // const topObjetivo = calcularScrollTop(
      //   renglonTrabado ? renglonTrabado.top : 0,
      //   topBanda,
      //   filaPx
      // )
      const topObjetivo = fija
        ? calcularScrollTop(pxDePosicion(st.posicion, renglones), topBanda, filaPx)
        : calcularScrollTop(
          renglonTrabado ? renglonTrabado.top : 0,
          topBanda,
          filaPx
        )

      // Y ESE CAMBIO SE DESLIZA, NO SALTA.
      //
      // El movimiento continuo se puso en su momento para matar los saltitos que Javier
      // reporto el primer dia -68% de los cuadros congelados y tirones entre medio-. Si el
      // desplazamiento cambia de golpe un renglon, vuelve eso.
      //
      // Aca el blanco cambia una vez por renglon y la pantalla lo alcanza con un acercamiento
      // exponencial: MS_DESLIZAR es la constante de tiempo, asi que un renglon se recorre en
      // algo mas de 200 ms. Regular, siempre igual, y sin parar en el medio.
      const dtCuadro = ultimoCuadroRef.current === null ? 16 : Math.min(100, tAhora - ultimoCuadroRef.current)
      ultimoCuadroRef.current = tAhora
      // -14-10-2026-: el primer cuadro de la vista no tiene de donde venir: arranca en el objetivo.
      const primerCuadro = scrollSuaveRef.current === null
      if (scrollSuaveRef.current === null) scrollSuaveRef.current = topObjetivo
      // -13-10-2026, banco del motor-: la misma cuenta, sacada a lib/deslizar.ts para que el banco
      // la simule sin copiarla.
      // Antes:
      // const acercamiento = 1 - Math.exp(-dtCuadro / MS_DESLIZAR)
      // scrollSuaveRef.current += (topObjetivo - scrollSuaveRef.current) * acercamiento
      // if (Math.abs(topObjetivo - scrollSuaveRef.current) < 0.5) scrollSuaveRef.current = topObjetivo
      // -13-10-2026, resorte-sin-rebote-: con el interruptor, el resorte sin rebote. Sin el, igual
      // que siempre. Al reiniciar parte del scroll real y quieto: no salta ni arrastra velocidad vieja.
      // Antes: scrollSuaveRef.current = acercarScroll(scrollSuaveRef.current, topObjetivo, dtCuadro)
      // -correccion 1- Con Velocidad fija el blanco ya avanza parejo: si queda a un renglon o menos se
      // escribe tal cual, sin resorte -el resorte lo atrasaba y lo volvia escalones-. Un salto mayor
      // -tocar un renglon, volver en LISTO, renglones rehechos por la letra o el giro- va con el resorte,
      // como hoy. Con la voz, igual que siempre.
      // Antes: if (resorteRef.current && !modoManualRef.current) {
      if ((resorteRef.current || fija) && !modoManualRef.current) {
        if (reiniciarResorteRef.current) {
          reiniciarResorteRef.current = false
          // -14-10-2026, resorte-de-fabrica-: LA CAUSA DE T158 Y T170. Al montar la vista el reinicio
          // tomaba scrollTop -0, nadie lo habia escrito todavia- en vez del objetivo que la linea de
          // arriba acababa de poner: el resorte subia desde el principio del guion durante 250 ms y
          // la vista se leia a medio camino -T158: 50,5 y 50,75 de 168; T170: la base a medio
          // camino del renglon 1, y 67,2 es justo el renglon 2, no una pasada-. acercarScroll no lo
          // sufria porque no reinicia. En el primer cuadro se respeta el objetivo; despues, como antes.
          // Antes: if (containerRef.current) scrollSuaveRef.current = containerRef.current.scrollTop
          if (containerRef.current && !primerCuadro) scrollSuaveRef.current = containerRef.current.scrollTop
          velocidadScrollRef.current = 0
        }
        // Antes, sin el if de Velocidad fija:
        // const r = moverResorte({ posicion: scrollSuaveRef.current, velocidad: velocidadScrollRef.current }, topObjetivo, dtCuadro)
        // scrollSuaveRef.current = r.posicion
        // velocidadScrollRef.current = r.velocidad
        if (fija && Math.abs(topObjetivo - scrollSuaveRef.current) <= filaPx) {
          scrollSuaveRef.current = topObjetivo
          velocidadScrollRef.current = 0
        } else {
          const r = moverResorte({ posicion: scrollSuaveRef.current, velocidad: velocidadScrollRef.current }, topObjetivo, dtCuadro)
          scrollSuaveRef.current = r.posicion
          velocidadScrollRef.current = r.velocidad
        }
      } else {
        scrollSuaveRef.current = acercarScroll(scrollSuaveRef.current, topObjetivo, dtCuadro)
      }
      const top = scrollSuaveRef.current

      // -motor-ventana, 15-12-2026- LO QUE SE VE VA AL MOTOR: la primera y la última palabra en pantalla, con el
      // texto donde queda en este cuadro -o donde lo dejó el dedo-. El salto lejano del modelo solo va ahí
      // -modelo.ts, VENTANA-. Sin renglones o sin alto manda NaN y el modelo usa su ventana fija. Antes: no existía
      if (motorAvance?.verRango) {
        const scrollVisto = modoManualRef.current && containerRef.current ? containerRef.current.scrollTop : top
        const r = altoContenedor > 0 ? rangoVisible(renglones, scrollVisto, altoContenedor, filaPx, tapadoAbajoRef.current) : null
        motorAvance.verRango(r ? r.primera : Number.NaN, r ? r.ultima : Number.NaN)
      }

      if (diagnostico && containerRef.current) {
        const el = document.getElementById('diag-prompter')
        if (el) el.textContent = `pos=${st.posicion.toFixed(1)} calce=${st.ultimoCalce} scroll=${Math.round(top)} freno=${st.motivoFreno || "-"}`
      }

      // LA TERCERA CAPA DEL CORPUS: que estaba mostrando la pantalla en este instante.
      //
      // diagnostico.ts define esta capa desde hace tiempo pero NADIE LA ESCRIBIA: se
      // guardaba lo que oyo el reconocedor y donde calzo el seguidor, y no lo unico que
      // el lector ve de verdad. Sin esta linea no hay con que hacer la resta que mide el
      // motor -posicion mostrada menos posicion realmente dicha-, que es el numero del
      // paso 2 del plan.
      //
      // Va aca, DESPUES de calcular top y ANTES de escribirlo, para que quede anotado el
      // mismo valor que se dibuja. No cuesta nada mientras el diagnostico este apagado:
      // anotar() devuelve en la primera linea si no esta activo.
      if (diagnosticoActivo() && renglonesAnotadosRef.current !== generacionDiagnostico() && renglonesRef.current.length > 0) {
        anotar({ tipo: 'renglones', inicios: renglonesRef.current.map((x) => x.desdeToken) })
        // -tarea 89, 04-10-2026-: con qué diseño y tamaño salieron esos renglones.
        anotar({ tipo: 'pantalla', diseno: disenoRef.current, ancho: containerRef.current?.clientWidth || 0, alto: containerRef.current?.clientHeight || 0 })
        renglonesAnotadosRef.current = generacionDiagnostico()
      }
      // -banco-largo, 17-10-2026- Solo en la APK de prueba: en Play la bitácora no existe y el cuadro no se
      // arma. Antes: anotar({ ... }) en cada cuadro, en todas las versiones.
      if (HERRAMIENTAS) anotar({
        tipo: 'cuadro',
        posicion: st.posicion,
        calce: st.ultimoCalce,
        scroll: Math.round(top),
        freno: st.motivoFreno || '-',
        trabado: renglonTrabadoRef.current ?? idxAncla
      })

      if (!modoManualRef.current && containerRef.current && altoContenedor > 0) {
        containerRef.current.scrollTop = top
      }

      // EL DESTACADO DE LECTURA -lib/destacado.ts-: desde la posicion del motor, N palabras
      // hacia adelante. Solo leyendo. Si el motor perdio el hilo -sin calce- queda tenue: no
      // puede afirmar "aqui estas" con la misma fuerza.
      {
        const cont = containerRef.current
        const leyendo = estadoTomaRef.current === 'leyendo'
        const n = palabrasDelDestacado(tokensRef.current.length / Math.max(1, renglones.length))
        const inicio = Math.max(0, Math.floor(st.posicion))
        // -tarea 106- Con Velocidad fija no hay subrayado: guia la franja de foco, abajo.
        // Antes: const alfa = !leyendo ? 0 : st.motivoFreno === 'sin-calce' ? 0.35 : 1
        const alfa = !leyendo || fija ? 0 : st.motivoFreno === 'sin-calce' ? 0.35 : 1
        const clave = `${alfa}|${inicio}|${n}|${filaPx}`
        const previo = destacadoPrevRef.current
        if (cont && (clave !== previo.clave || previo.renglones !== renglones)) {
          previo.clave = clave
          previo.renglones = renglones
          const cajas: CajaPalabra[] = []
          for (let i = inicio; i < Math.min(tokensRef.current.length, inicio + n); i++) {
            const el = cont.querySelector(`[data-token="${i}"]`) as HTMLElement | null
            if (el) cajas.push({ izquierda: el.offsetLeft, arriba: el.offsetTop, ancho: el.offsetWidth, alto: el.offsetHeight })
          }
          const segs = alfa > 0 ? segmentosDelDestacado(cajas) : []
          // Un poco mas ancha que las palabras, como un resaltador: el aire es del tamano de la
          // letra, asi se ve igual con cualquier letra.
          //
          // -24-09-2026: ahora es una LINEA bajo las palabras -lib/destacado.ts, arriba-. El
          // grosor va con la letra -2 px con letra 14, casi 4 con letra 42- y la linea cae al
          // pie de la caja de la palabra, bajo las letras.
          const letra = filaPx / 1.4
          const aireX = letra * 0.04
          const grosor = Math.max(2, letra * 0.09)
          // CADA LINEA SE QUEDA EN SU RENGLON -24-09-2026-. Se asignaban por orden: la primera
          // linea al primer renglon de la ventana. Al pasar la ventana al renglon siguiente, la
          // linea del renglon viejo cruzaba en diagonal al nuevo y la que ya estaba en el nuevo
          // se apagaba. Javier: "aparecen en el nuevo renglon aproximadamente desde la mitad, eso
          // le quita un poco el efecto de deslizamiento". Ahora cada linea recuerda su renglon
          // -data-renglon, su arriba- y lo sigue: la del renglon nuevo solo se alarga, y la del
          // viejo se encoge hacia el final de su renglon mientras se apaga.
          const caps = capsulasRef.current.filter((c): c is HTMLDivElement => c !== null)
          const usadas = new Set<HTMLDivElement>()
          const asignada = new Map<number, HTMLDivElement>()
          for (let k = 0; k < segs.length; k++) {
            const enSuRenglon = caps.find((c) => !usadas.has(c) && c.style.opacity !== '0' && c.style.opacity !== '' && Number(c.dataset.renglon) === segs[k].arriba)
            if (enSuRenglon) { usadas.add(enSuRenglon); asignada.set(k, enSuRenglon) }
          }
          for (let k = 0; k < segs.length; k++) {
            if (asignada.has(k)) continue
            const libre = caps.find((c) => !usadas.has(c) && (c.style.opacity === '0' || c.style.opacity === ''))
              || caps.find((c) => !usadas.has(c))
            if (libre) { usadas.add(libre); asignada.set(k, libre) }
          }
          for (const c of caps) {
            if (usadas.has(c)) continue
            if (c.style.opacity !== '0' && c.style.opacity !== '') {
              // Se va: se encoge hacia el final de su renglon y se apaga.
              const izq = parseFloat(c.style.left) || 0
              const ancho = parseFloat(c.style.width) || 0
              c.style.left = `${izq + ancho}px`
              c.style.width = '0px'
            }
            c.style.opacity = '0'
          }
          asignada.forEach((c, k) => {
            const s = segs[k]
            // Una capsula que estaba apagada aparece DONDE va, sin barrer desde su lugar viejo.
            // Y nace desde el comienzo de su tramo, con ancho cero, para crecer hacia adelante.
            const estabaApagada = c.style.opacity === '' || c.style.opacity === '0'
            const transicion = c.style.transition
            if (estabaApagada) {
              c.style.transition = 'none'
              c.style.left = `${s.izquierda - aireX}px`
              c.style.top = `${s.arriba + s.alto - grosor / 2}px`
              c.style.width = '0px'
              void c.offsetWidth
              c.style.transition = transicion
            }
            c.dataset.renglon = String(s.arriba)
            c.style.left = `${s.izquierda - aireX}px`
            c.style.top = `${s.arriba + s.alto - grosor / 2}px`
            c.style.width = `${s.ancho + 2 * aireX}px`
            c.style.height = `${grosor}px`
            c.style.borderRadius = `${grosor / 2}px`
            c.style.opacity = String(alfa)
          })
        }
      }

      // LA FRANJA DE FOCO -tarea 106, solo Velocidad fija y leyendo-: el renglon de arriba -el trabado,
      // donde se lee- al 100 %, el resto al 45 %. Se reescribe solo cuando cambia el renglon. Con la voz
      // la clave queda vacia y no se toca ningun token: la pantalla es la de siempre.
      {
        const cont = containerRef.current
        const enFranja = fija && estadoTomaRef.current === 'leyendo'
        // -correccion 1- El renglon encendido es el del pixel de la posicion, no el trabado de la voz.
        // Antes: const idx = renglonTrabadoRef.current ?? idxAncla
        const idx = enFranja ? renglonDePx(pxDePosicion(st.posicion, renglones), renglones) : (renglonTrabadoRef.current ?? idxAncla)
        const clave = enFranja ? `${idx}|${renglones.length}` : ''
        const previo = franjaPrevRef.current
        if (cont && (clave !== previo.clave || (enFranja && previo.renglones !== renglones))) {
          // -15-10-2026- Dos renglones encendidos, el que se lee y el que viene -tokensDeLaFranja,
          // lib/velocidadFija.ts-. Antes:
          // const desde = enFranja ? renglones[idx]?.desdeToken ?? 0 : 0
          // const hasta = enFranja ? renglones[idx + 1]?.desdeToken ?? Infinity : 0
          const franja = enFranja ? tokensDeLaFranja(idx, renglones) : { desde: 0, hasta: 0 }
          const desde = franja.desde
          const hasta = franja.hasta
          if (enFranja || previo.clave !== '') {
            cont.querySelectorAll('[data-token]').forEach((nodo) => {
              const el = nodo as HTMLElement
              const i = Number(el.dataset.token)
              el.style.opacity = !enFranja || (i >= desde && i < hasta) ? '' : '0.45'
            })
          }
          previo.clave = clave
          previo.renglones = renglones
        }
      }

      animId = requestAnimationFrame(animate)
    }

    animId = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(animId)
  // altoContenedor TAMBIEN -24-09-2026-: el lazo solo escribe el scroll con altoContenedor > 0,
  // y hasta hoy se enteraba de rebote, porque al medirse el contenedor cambiaba topBanda -de 0
  // a 20- y eso rehacia el lazo. Con topBanda 0 arriba ya no cambia, y el texto no se movia:
  // lo agarraron T158 y T170.
  }, [motorAvance, onEstadoAvanceChange, topBanda, filaPx, diagnostico, recalcularGeometria, altoContenedor])

  if (!guionObj.bloques || guionObj.bloques.length === 0) {
    return (
      <div style={{ background: colorFondo, color: '#888', padding: 20, textAlign: 'center', fontFamily: fontFamilyCss }}>
        <em>{t('guionSinBloques')}</em>
      </div>
    )
  }

  // PROTOTIPO DE LA VENTANA FLOTANTE -revisión del 957fc97, 08-11-2026-. Sobre la imagen de otra app la lectura
  // va igual que con la cámara de Sigo detrás: sin el velo ni la banda de Leer, con el panel donde se lee y el
  // halo E -B16, tarea 82-. Con solo la clase del halo, el velo de Leer tapaba la cámara arriba y abajo.
  // Antes: const textoSobreImagen = camaraEncendida && fondoToma === 'detras'
  const textoSobreImagen = (camaraEncendida && fondoToma === 'detras') || sobreImagenAjena

  // LA COLUMNA ENTRE LOS RIELES -tarea 82, A3 y A5, 29-09-2026-. En el teléfono de lado el relleno
  // lateral no es marginPercent: es el ancho del riel más 28 de aire -20 con el recuadro-, y del
  // lado del recuadro se suma su carril de 168 -144 más 12 a cada lado-. Si el recuadro está a la
  // izquierda la columna pasa a la derecha. Las medidas viven en styles-horizontal.css; acá solo
  // se elige cuál va a cada lado. Son las mismas en LISTO y leyendo, así que al empezar la columna
  // no se mueve.
  const recuadroEnPantalla = camaraEncendida && fondoToma === 'recuadro'
  const recuadroALaIzquierda = recuadroEnPantalla && esquinaRecuadroH.startsWith('izq')
  const varRielIzq = conCamara ? 'var(--riel-izq-grabar)' : 'var(--riel-izq-leer)'
  const varAireColumna = recuadroEnPantalla ? 'var(--columna-aire-h-recuadro)' : 'var(--columna-aire-h)'
  const rellenoIzqH = `calc(${varRielIzq} + ${recuadroALaIzquierda ? 'var(--carril-recuadro-h) + ' : ''}${varAireColumna})`
  const rellenoDerH = `calc(var(--riel-der) + ${recuadroEnPantalla && !recuadroALaIzquierda ? 'var(--carril-recuadro-h) + ' : ''}${varAireColumna})`

  const bgBanda = isWhiteBg
    ? 'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.03) 25%, rgba(0, 0, 0, 0.075) 50%, rgba(0, 0, 0, 0.03) 75%, transparent 100%)'
    : 'linear-gradient(to bottom, transparent 0%, rgba(255, 255, 255, 0.03) 25%, rgba(255, 255, 255, 0.075) 50%, rgba(255, 255, 255, 0.03) 75%, transparent 100%)'

  const rgbFondo = hexToRgb(colorFondo)
  const bgVelo = calcularBgVelo(topBanda, filaPx, rgbFondo, textoSobreImagen)

  // LOS PEDAZOS DE LISTO QUE CAMBIAN DE LUGAR SEGÚN EL DISEÑO -tarea 82, 29-09-2026-. El mismo ‹,
  // las mismas fichas y el mismo Empezar -con sus testid- van en vertical donde siempre y de lado
  // en los rieles. Se arman una vez acá para no tener dos copias que después se desalineen.
  // EL DOCK DE LISTO -ajustes de pantallas, 10-10-2026-: solo en Grabar y con el teléfono de pie. En
  // horizontal y en tableta, por ahora, solo cambia el orden de las fichas -FichasListo-.
  // -cuarta vuelta, 10-10-2026- Leer también: el mismo dock, con TEXTO, PANTALLA y el engranaje arriba y el
  // play de hoy abajo al centro. Antes: const conDock = conCamara && !horizontal && !tableta
  // Antes: const conDock = !horizontal && !tableta
  const conDock = !ocultarCromoDeLeer && !horizontal && !tableta
  // -como las mejores, bloque 0, 21-12-2026- La tarjeta del cierre solo en LISTO.
  const hayCierre = !!cierre && estadoToma === 'listo' && !ocultarCromoDeLeer
  // -momento heroe, 18-12-2026- La fase del dock de LISTO: a la vista en LISTO, saliendo 200 ms al empezar.
  const faseDock = useAparecer(estadoToma === 'listo', MS_RESORTE_EFECTOS)
  // Sin ajustesLectura -las pruebas que montan TeleprompterView sola- el panel muestra los valores que
  // llegan; lo que no tiene manejador acá no cambia y lo dice en la consola. App siempre los pasa.
  const sinManejador = (que: string) => () => {
    console.warn(`[TeleprompterView] ${que}: sin ajustesLectura, el cambio no llega a App`)
  }
  const ajustesLecturaDeRespaldo: AjustesLectura = {
    fontSize, onElegirLetra, tipoFuente, setTipoFuente: sinManejador('tipografía'), columnaAngosta, marginPercent,
    setColumnaAngosta: (v) => setColumnaAngosta?.(v), setMarginPercent: (v) => setMarginPercent?.(v),
    colorFondo, colorLetra, setColorFondo: sinManejador('color de fondo'), setColorLetra: sinManejador('color de letra'),
    mirror, setMirror: (v) => setMirror?.(v), mostrarTiempo, setMostrarTiempo: (v) => setMostrarTiempo?.(v)
  }

  const botonVolverListo = ocultarCromoDeLeer ? null : (
    <>
      {/* La flecha usa el tratamiento comun de 32 -btn-flotante-32, styles.css-,
          igual que la flecha del estado leyendo en App.tsx. Hasta la revision
          de la 70 era opaca -bg-superficie y borde gris- con el icono a 22, y
          al lado de la otra se veian dos flechas distintas para la misma
          salida. El encargo 70 decia que este boton no se tocaba y a la vez,
          en la 9.3, que la otra flecha copiaba su tratamiento translucido,
          que no tenia: se resolvio por la seccion 11, que manda. 23-09-2026.
          24-09-2026: sube a 40, el tamano del engranaje de la otra esquina.
          El dueno: "el boton de volver ... esta desproporcionado por ser mas
          pequeno que el engranaje". Las dos esquinas de arriba son el mismo
          objeto y el mismo tamano; el 32 de "esquina secundaria" se fue. */}
      <button
        data-testid="btn-volver-listo"
        type="button"
        // 30-09-2026, tarea 83: en tableta el lugar lo pone la hoja -tab-boton-izq,
        // styles-tableta.css-: en la barra de arriba en vertical, arriba del riel de lado.
        className={`btn-deformable btn-flotante-40${tableta ? ' tab-boton-izq' : ''}`}
        onClick={(e) => {
          e.stopPropagation()
          onVolverListo?.()
        }}
        aria-label={t('volver')}
        style={tableta ? { zIndex: 10 } : {
          position: 'absolute',
          top: 'calc(8px + env(safe-area-inset-top, 0px))',
          // 29-09-2026, tarea 82: de lado, arriba del riel izquierdo a 12 del borde.
          left: horizontal ? 'calc(12px + env(safe-area-inset-left, 0px))' : 'calc(8px + env(safe-area-inset-left, 0px))',
          zIndex: 10
        }}
      >
        <IconoAtras tamano={20} />
      </button>
    </>
  )

  // Antes -hasta 2026-10-10-: const fichasListo = (enRiel: boolean) => (
  // Ajustes de pantallas: con abrirAjustesToma son las fichas del dock -enDock- y el engranaje abre el
  // panel de Ajustes de la toma en vez de la pantalla de Ajustes.
  const fichasListo = (enRiel: boolean, abrirAjustesToma?: () => void) => (
      ocultarCromoDeLeer ? null : <FichasListo
        fontSize={fontSize}
        onLetraMenos={onLetraMenos}
        onLetraMas={onLetraMas}
        onElegirLetra={onElegirLetra}
        conCamara={conCamara}
        fondoToma={fondoToma}
        setFondoToma={setFondoToma}
        onVoltear={onVoltear}
        anclajeZona={anclajeZona}
        setAnclajeZona={setAnclajeZona}
        brillo={brillo}
        setBrillo={setBrillo}
        calidadVideo={calidadVideo}
        setCalidadVideo={setCalidadVideo}
        calidadesSoportadas={calidadesSoportadas}
        minutosDisponibles={minutosDisponibles}
        panelAbierto={panelFicha}
        setPanelAbierto={setPanelFicha}
        onAbrirAjustes={onAbrirAjustes}
        horizontal={enRiel}
        // 30-09-2026, tarea 83: en tableta las fichas son las grandes de la hoja -44 de alto-; de
        // lado, además, a lo ancho del riel. En la tableta vertical Más va en la barra de arriba.
        grandes={tableta}
        anchas={tableta && enRiel}
        masAparte={tabletaVertical}
        gestosAlGrabar={gestosAlGrabar}
        setGestosAlGrabar={setGestosAlGrabar}
        motivoSinGestos={motivoSinGestos}
        modeloGestos={modeloGestos}
        pidiendoGestos={pidiendoGestos}
        avisoVoz={avisoVoz}
        enDock={!!abrirAjustesToma}
        onAbrirAjustesToma={abrirAjustesToma}
      />
  )

  const botonEmpezar = ocultarCromoDeLeer ? null : (
    <button
      data-testid="btn-empezar-toma"
      type="button"
      // 29-09-2026, tarea 82, parte C: en vertical, sobre la pareja de fondo blanco,
      // Empezar de Leer va en su variante oscura -empezar-sobre-blanco, styles.css-.
      // De lado vive en el riel, que sigue al tema: ahí manda styles-horizontal.css.
      // 30-09-2026, tarea 83: en tableta Empezar vive en el dock o en el riel, que también siguen
      // al tema: tampoco lleva la variante sobre blanco.
      // 2026-10-05, tarea 83: en Grabar, de pie en el teléfono y sobre la pareja blanca, el halo va gris
      // oscuro -halo-sobre-claro, styles.css-: el blanco no se veía. Antes, sin esa clase:
      // className={`btn-deformable ${conCamara ? 'btn-empezar-grabar' : 'btn-empezar-leer'}${… ' empezar-sobre-blanco' : ''}`}
      // -últimos detalles del PR #87, 11-10-2026- Dentro del dock -oscuro siempre- el play de Leer va en su
      // versión clara, también con el fondo de lectura blanco: sin empezar-sobre-blanco con dock. Antes:
      // className={`btn-deformable ${conCamara ? 'btn-empezar-grabar' : 'btn-empezar-leer'}${!conCamara && !horizontal && !tableta && isWhiteBg ? ' empezar-sobre-blanco' : ''}${conCamara && !horizontal && !tableta && isWhiteBg ? ' halo-sobre-claro' : ''}`}
      // -momento heroe, 18-12-2026- btn-empezar-heroe lleva el tamano, la forma y el resorte de M3 -styles.css-; en-marcha
      // es el cuadrado redondeado de 72 con radio 22 al soltar, y apaga el latido. sin-movimiento: con quitar
      // animaciones cambia de forma sin transicion. Antes:
      // className={`btn-deformable ${conCamara ? 'btn-empezar-grabar' : 'btn-empezar-leer'}${!conCamara && !horizontal && !tableta && !conDock && isWhiteBg ? ' empezar-sobre-blanco' : ''}${conCamara && !horizontal && !tableta && isWhiteBg ? ' halo-sobre-claro' : ''}`}
      className={`btn-deformable btn-empezar-heroe ${conCamara ? 'btn-empezar-grabar' : 'btn-empezar-leer'}${!conCamara && !horizontal && !tableta && !conDock && isWhiteBg ? ' empezar-sobre-blanco' : ''}${conCamara && !horizontal && !tableta && isWhiteBg ? ' halo-sobre-claro' : ''}${botonTransformado ? ' en-marcha' : ''}${movimientoApagado() ? ' sin-movimiento' : ''}`}
      data-en-marcha={botonTransformado ? 'si' : 'no'}
      aria-label={t('empezar')}
      onClick={(e) => {
        e.stopPropagation()
        // PROTOTIPO, 09-11-2026: con «Ventana flotante» elegida Empezar abre la hoja de la ventana y no empieza aquí;
        // el play no se vuelve pausa. Antes: setBotonTransformado(true) siempre.
        if (!flotanteElegido) setBotonTransformado(true)
        onEmpezar?.()
      }}
      // -momento heroe, 18-12-2026- Los estilos en linea pasan a .btn-empezar-heroe -T209-: el radio en linea le
      // ganaba al :active de .btn-deformable y el boton no cambiaba de forma al apretarlo. Antes:
      // style={{ pointerEvents: 'auto', width: 72, height: 72, padding: 0, cursor: 'pointer', display: 'flex',
      //   alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--redondeo-pildora)' }}
    >
      {/* Antes: {conCamara ? <span className="punto-grabar" aria-hidden="true" /> : <IconoEmpezar tamano={30} />} */}
      {conCamara ? (
        <span className={`punto-grabar${botonTransformado ? ' cuadrado' : ''}`} aria-hidden="true" />
      ) : (
        // -momento heroe, 18-12-2026- El icono va con el resorte de efectos, sin rebote, 200 ms.
        // Antes: <IconoEmpezarAPausa esPlay={!botonTransformado} tamano={30} />
        <IconoEmpezarAPausa esPlay={!botonTransformado} tamano={30} transicion={`d ${MS_RESORTE_EFECTOS}ms ${RESORTE_EFECTOS}`} />
      )}
      {/* PROTOTIPO, 09-11-2026: la marca de que esta lectura va a la ventana flotante -boceto A-. */}
      {flotanteElegido && (
        <span className="marca-empezar-flotante" aria-hidden="true"><IconoVentanaFlotante tamano={14} /></span>
      )}
    </button>
  )

  const allTokens = tokensRef.current

  // La primera línea con texto del guion -ver SANGRIA_PRIMERA_LINEA_PX-. Solo con el teléfono de pie:
  // de lado la flecha va en el riel y en tableta en la barra de arriba; ahí no tapa el texto.
  const sangrarPrimeraLinea = !horizontal && !tableta
  let primeraLinea: { bloque: number; linea: number } | null = null
  if (sangrarPrimeraLinea) {
    for (let b = 0; b < guionObj.bloques.length && !primeraLinea; b++) {
      const ls = (guionObj.bloques[b].texto || '').split(/\r?\n/)
      // Antes: const l = ls.findIndex((x) => x.trim() !== '')
      // -editor-ancho-texto- La misma cuenta, ahora compartida con el editor -lib/cortesDeRenglon.ts-.
      const l = primeraLineaConTexto(ls)
      if (l >= 0) primeraLinea = { bloque: b, linea: l }
    }
  }

  return (
    <div
      ref={superficieRef}
      data-testid="teleprompter-view-container"
      data-estado-toma={estadoToma}
      // -como las mejores, bloque 0, 21-12-2026- Con la tarjeta del cierre, el guion apagado detrás -styles.css-.
      data-cierre={hayCierre ? 'si' : 'no'}
      // LO QUE LA HOJA DE LA TABLETA NECESITA SABER -tarea 83, 30-09-2026-. styles-tableta.css
      // cuelga de acá cuánto baja el texto y cuánto se reserva abajo: en LISTO y con los controles
      // a la vista el texto va debajo de la barra; leyendo sin controles sube los 72 de la barra y
      // el renglón vivo queda pegado arriba, cerca del lente. Y si hay recuadro, de qué lado está.
      data-layout={diseno}
      data-tab-texto={estadoToma === 'listo' ? 'listo' : controlesVisibles ? 'controles' : 'lectura'}
      data-recuadro={recuadroEnPantalla ? (esquinaRecuadroH.endsWith('arriba') ? 'arriba' : 'abajo') : 'no'}
      data-con-camara={conCamara ? 'si' : 'no'}
      data-columna={columnaAngosta ? 'angosta' : 'completo'}
      data-fondo={colorFondo}
      data-letra={colorTextoEfectivo}
      onClick={() => {
        // Tocar el texto cierra el panel de la ficha -tarea 77, 28-09-2026-.
        if (estadoToma === 'listo' && panelFicha) {
          setPanelFicha(null)
          return
        }
        if (estadoToma !== 'leyendo') return
        if (!isDraggingGestureRef.current && onToggleControles) {
          onToggleControles()
        }
      }}
      style={{
        overflow: 'hidden',
        height: '100%',
        minHeight: 360,
        // EL AREA SEGURA SE APLICA UNA SOLA VEZ, Y AQUI: A TODA LA SUPERFICIE DE LECTURA.
        //
        // La tarea 35 se la sumo al paddingTop del contenedor que hace scroll, que es solo el
        // TEXTO. La banda se dibuja en top: topBanda y el velo se calcula con topBanda, los
        // dos SIN area segura. Resultado: en un telefono con muesca o barra de estado, el
        // texto quedaba corrido hacia abajo respecto de la ventana clara por exactamente esos
        // pixeles -del orden de un renglon-, y el renglon vivo dejaba de caer donde la ventana
        // decia.
        //
        // Javier lo detecto comparando dos lecturas: "algo cambio de la lectura anterior, no
        // estaba subiendo a leer al primer renglon".
        //
        // Es la misma forma de error de todo este arreglo: DOS LUGARES CALCULANDO LA MISMA
        // POSICION Y UNO SOLO ACTUALIZADO. Igual que topBanda restado dos veces, que el tope
        // del motor en palabras mientras la pantalla iba en renglones, que el 90% multiplicado
        // por el margen.
        //
        // Poniendola aca, la banda, el velo y el texto se corren JUNTOS y siguen alineados.
        //
        // Va envuelta en calc() a proposito: jsdom descarta un env() suelto -lo deja en cadena
        // vacia- y adentro de calc() lo conserva. Es CSS valido igual y permite que la prueba
        // pueda comprobar que esta puesta.
        paddingTop: 'calc(env(safe-area-inset-top, 0px))',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'calc(env(safe-area-inset-left, 0px))',
        paddingRight: 'calc(env(safe-area-inset-right, 0px))',
        background: (camaraEncendida && (fondoToma === 'detras' || fondoToma === 'recuadro')) ? 'transparent' : colorFondo,
        color: colorTextoEfectivo,
        fontFamily: fontFamilyCss,
        boxSizing: 'border-box',
        position: 'relative'
      }}
    >

      {/* Recuadro chico de cámara */}
      {camaraEncendida && fondoToma === 'recuadro' && (
        <RecuadroCamara
          recuadroX={recuadroX}
          recuadroY={recuadroY}
          colorFondo={colorFondo}
          arrastrable={estadoToma === 'listo'}
          // -recuadro-arrastre, 15-10-2026- Solo se guarda una posición válida -aceptarPosicionRecuadro-. Antes:
          // onChangePosicion={(x, y) => {
          //   setRecuadroX?.(x)
          //   setRecuadroY?.(y)
          // }}
          onChangePosicion={(x, y) => {
            aceptarPosicionRecuadro(x, y, (vx, vy) => {
              setRecuadroX?.(vx)
              setRecuadroY?.(vy)
            })
          }}
          onArrastrandoChange={alArrastrandoRecuadro}
          onRect={setRectRecuadro}
          // 29-09-2026, tarea 82: de lado, 144 x 81 en una esquina de la zona libre.
          // 30-09-2026, tarea 83: en tableta también vive en una esquina -180 x 240 entre la barra
          // y el dock en vertical, 256 x 144 entre los rieles de lado-; la medida y la zona las
          // pone styles-tableta.css. diseno es para que al girar se suelte la posición del dedo.
          horizontal={horizontal || tabletaVertical ? { esquina: esquinaRecuadroH, onEsquina: (e) => setEsquinaRecuadroH?.(e), diseno } : null}
        />
      )}

      {/* -recuadro-arrastre, 15-10-2026- SE QUITA LA CAPA QUE REENVIABA EL DEDO AL RECUADRO. Sin
          touch-action: none, el toque que empezaba en ella la WebView lo tomaba como desplazamiento y
          cancelaba el puntero; el pointercancel llega con clientX y clientY en 0 y el recuadro quedaba
          guardado en 0,0 -RecuadroCamara.tsx, «LA CAUSA DEL 0,0»-. Ahora el recuadro recibe el dedo directo,
          por su asa -RecuadroCamara.tsx, «EL ASA DEL RECUADRO»-. Antes:
          Capa transparente exactamente sobre el recuadro de la cámara en LISTO (zIndex 5, por encima del texto zIndex 1) para capturar el arrastre sobre el recuadro y pasárselo a RecuadroCamara
          {estadoToma === 'listo' && camaraEncendida && fondoToma === 'recuadro' && (() => {
            const wContenedor = anchoContenedor || (typeof window !== 'undefined' ? window.innerWidth : 360)
            const hContenedor = altoContenedor || (typeof window !== 'undefined' ? window.innerHeight : 640)
            const leftPx = rectRecuadro
              ? rectRecuadro.x - (superficieRef.current ? superficieRef.current.getBoundingClientRect().left : 0)
              : recuadroX * wContenedor
            const topPx = rectRecuadro
              ? rectRecuadro.y - (superficieRef.current ? superficieRef.current.getBoundingClientRect().top : 0)
              : recuadroY * hContenedor
            const widthPx = rectRecuadro ? rectRecuadro.width : wContenedor * 0.32
            const heightPx = rectRecuadro ? rectRecuadro.height : widthPx * (4 / 3)
          
            return (
              <div
                data-testid="capa-recuadro-arrastre"
                style={{
                  position: 'absolute',
                  left: leftPx,
                  top: topPx,
                  width: widthPx,
                  height: heightPx,
                  zIndex: 5,
                  pointerEvents: 'auto',
                  background: 'transparent'
                }}
                onPointerDown={(e) => {
                  e.stopPropagation()
                  const recuadroEl = document.querySelector('[data-testid="recuadro-camara"]') as HTMLElement | null
                  if (recuadroEl) {
                    const EventCtor = typeof PointerEvent !== 'undefined' ? PointerEvent : CustomEvent
                    recuadroEl.dispatchEvent(new EventCtor('pointerdown', e.nativeEvent as any))
                  }
                }}
                onPointerMove={(e) => {
                  e.stopPropagation()
                  const recuadroEl = document.querySelector('[data-testid="recuadro-camara"]') as HTMLElement | null
                  if (recuadroEl) {
                    const EventCtor = typeof PointerEvent !== 'undefined' ? PointerEvent : CustomEvent
                    recuadroEl.dispatchEvent(new EventCtor('pointermove', e.nativeEvent as any))
                  }
                }}
                onPointerUp={(e) => {
                  e.stopPropagation()
                  const recuadroEl = document.querySelector('[data-testid="recuadro-camara"]') as HTMLElement | null
                  if (recuadroEl) {
                    const EventCtor = typeof PointerEvent !== 'undefined' ? PointerEvent : CustomEvent
                    recuadroEl.dispatchEvent(new EventCtor('pointerup', e.nativeEvent as any))
                  }
                }}
                onPointerCancel={(e) => {
                  e.stopPropagation()
                  const recuadroEl = document.querySelector('[data-testid="recuadro-camara"]') as HTMLElement | null
                  if (recuadroEl) {
                    const EventCtor = typeof PointerEvent !== 'undefined' ? PointerEvent : CustomEvent
                    recuadroEl.dispatchEvent(new EventCtor('pointercancel', e.nativeEvent as any))
                  }
                }}
              />
            )
          })()}
      */}

      {/* PUNTO ROJO: GRABANDO VIDEO, no "el motor esta escuchando".
          Hasta la tarea 64 este punto lo encendia isRecording, que viene del
          reconocedor de voz -src/hooks/useASR.ts- y quiere decir que el motor
          esta oyendo. Osea que se prendia cada vez que se leia, hubiera camara
          o no, y B14 dice que el punto rojo es GRABANDO. Ahora lo enciende
          grabandoVideo, que solo es cierto despues de la cuenta regresiva y si
          el grabador arranco de verdad.
          04-10-2026 -tarea 83, parte B, B23-: queda SOLO arriba a la derecha, en las mismas
          coordenadas; la pausa bajó a la fila de la toma y ya no está a su lado. Antes:
          24-09-2026: ARRIBA A LA DERECHA, AL LADO DE LA PAUSA. Estaba a 16 px de
          la esquina y el boton de pausa -la esquina de 40, App.tsx- lo tapaba
          cada vez que aparecian los controles: pendiente B22. Primero lo movi
          arriba al centro, bajo el lente, y el dueno lo corrigio: "su posicion es
          arriba a la derecha". Queda en la esquina, a la izquierda de la pausa y
          alineado con su centro: siempre a la vista, esten o no los controles.
          Y es el rojo de grabar de la aplicacion, no uno parecido. */}
      {grabandoVideo && (
        <div
          data-testid="punto-grabando"
          // 30-09-2026, tarea 83: en tableta el lugar lo pone la hoja -punto-tab, styles-tableta.css-:
          // a la izquierda de la pausa, 12 de aire y el mismo centro, como en el teléfono.
          // -tarea 88, 04-10-2026- En pausa parpadea: 1 s encendido y 1 s apagado; con movimiento reducido, un
          // anillo rojo sin relleno -styles.css, .punto-grabando.en-pausa-. Antes: className="punto-grabando".
          // Mezcla de la 83 con la 88 -04-10-2026-: las dos clases juntas. Antes, en la 83:
          //   className={`punto-grabando${tableta ? ' punto-tab' : ''}`}
          className={`punto-grabando${tableta ? ' punto-tab' : ''}${enPausa ? ' en-pausa' : ''}`}
          data-pausa={enPausa ? 'si' : 'no'}
          style={tableta ? undefined : {
            // La pausa: top 8, right 8, 40 x 40. El punto de 10 va a su izquierda,
            // 12 px de aire, con el centro a la misma altura: 8 + 20 - 5.
            top: 'calc(23px + env(safe-area-inset-top, 0px))',
            // 29-09-2026, tarea 82: de lado la pausa va centrada en el riel derecho -a (124 - 40) / 2
            // del borde-, así que el punto queda a la mitad del riel + 20 + 12 del borde. Mismo
            // alto -23- y los mismos 12 de aire.
            right: horizontal
              ? 'calc(var(--riel-der) / 2 + 32px + env(safe-area-inset-right, 0px))'
              : 'calc(60px + env(safe-area-inset-right, 0px))'
          }}
          title={t('grabando')}
        />
      )}

      {/* Overlay Visual de la Banda de Lectura (Luz/Sombra degradado).
          Tampoco con la camara detras: seria una tercera capa sobre el panel. */}
      {altoContenedor > 0 && !textoSobreImagen && (
        <div
          data-testid="banda-lectura"
          style={{
            position: 'absolute',
            // 29-09-2026, tarea 82: de lado, como el velo, solo sobre la columna.
            left: horizontal ? `calc(${varRielIzq}${recuadroALaIzquierda ? ' + var(--carril-recuadro-h)' : ''} + env(safe-area-inset-left, 0px))` : 0,
            right: horizontal ? `calc(var(--riel-der)${recuadroEnPantalla && !recuadroALaIzquierda ? ' + var(--carril-recuadro-h)' : ''} + env(safe-area-inset-right, 0px))` : 0,
            top: topBanda,
            height: altoBanda,
            pointerEvents: 'none',
            zIndex: 2,
            background: bgBanda
          }}
        />
      )}

      {/* EL PANEL DE LA VENTANA DE LECTURA. 24-09-2026.
          Con la camara detras, la ventana clara -donde se lee- era la parte MAS
          transparente de la pantalla: alpha 0.00 del velo, el texto directo sobre
          la imagen. Justo al reves de lo que necesita el que lee.
          Primero se probo una franja vertical en todo el alto, y encima del velo
          horizontal armaba un cuadriculado: "pusiste una franja al medio, sobre
          la otra franja que estaba, ahora se ve muy raro". El dueno aclaro lo que
          mostraba la foto: la franja "abarca orientativamente donde vas leyendo,
          que es arriba". Asi que es un panel del alto de la ventana de lectura
          -los mismos bordes que usa el velo, calcularTramosVelo- y del ancho de
          la columna, con las esquinas redondeadas y el borde difuminado. Queda
          quieto: el texto pasa por el. Marca donde leer y le da contraste justo
          ahi. Solo es la vista del que lee: la camara graba la imagen limpia. */}
      {textoSobreImagen && columnaX && altoContenedor > 0 && (() => {
        const ventana = calcularTramosVelo(topBanda, filaPx, true)[1]
        return (
          <div
            data-testid="panel-lectura"
            className="panel-lectura"
            style={{
              // DOS CORRECCIONES, MEDIDAS EN EL TELEFONO -24-09-2026-. El texto va
              // adentro del area segura -la barra de estado, 45 px en el moto g86- y
              // este panel no: sin sumarla quedaba corrido hacia arriba y cubria dos
              // renglones en vez de cuatro -"llega a dos renglones, deberian ser unos
              // 4"-. Y los cuatro renglones casi siempre cruzan un salto de parrafo,
              // que suma MARGEN_RENGLON_LECTURA_PX: el panel lo incluye.
              top: `calc(env(safe-area-inset-top, 0px) + ${ventana.desdePx}px)`,
              height: ventana.hastaPx - ventana.desdePx + MARGEN_RENGLON_LECTURA_PX,
              left: columnaX.izquierda - MARGEN_PANEL_PX,
              width: columnaX.ancho + 2 * MARGEN_PANEL_PX,
              ['--panel-color' as string]: `rgba(${rgbFondo.r}, ${rgbFondo.g}, ${rgbFondo.b}, ${ALPHA_PANEL_LECTURA})`
            }}
          />
        )
      })()}

      {/* Velo de opacidad asimétrica de borde a borde.
          CON LA CAMARA DETRAS NO VA: la guia de donde leer es el panel de arriba.
          Los dos juntos eran dos sombras distintas sobre el texto -el panel en la
          ventana y el velo debajo-, y el dueno lo vio dos veces: "nuevamente
          estan dos sombras sobre un texto". Una sola capa, como en la foto que
          trajo: el panel donde se lee y el resto del texto sobre la imagen. */}
      {/* -tarea 106- El velo vuelve con Velocidad fija, igual que hoy -decision de Javier, 14-10-2026-.
          Se probo esconderlo leyendo con Velocidad fija, por si oscurecia de mas la franja de foco. Antes:
          {altoContenedor > 0 && !textoSobreImagen && !(esMotorFijo(motorAvance) && estadoToma === 'leyendo') && ( */}
      {altoContenedor > 0 && !textoSobreImagen && (
        <div
          data-testid="velo-lectura"
          style={{
            position: 'absolute',
            // 29-09-2026, tarea 82: de lado el velo va solo sobre la columna -entre los rieles y
            // sin el carril del recuadro-. De borde a borde oscurecía el hueco del recuadro, y la
            // lámina aprobada lo muestra limpio: la persona tiene que verse bien ahí.
            left: horizontal ? `calc(${varRielIzq}${recuadroALaIzquierda ? ' + var(--carril-recuadro-h)' : ''} + env(safe-area-inset-left, 0px))` : 0,
            right: horizontal ? `calc(var(--riel-der)${recuadroEnPantalla && !recuadroALaIzquierda ? ' + var(--carril-recuadro-h)' : ''} + env(safe-area-inset-right, 0px))` : 0,
            top: 0,
            bottom: 0,
            // 29-09-2026, tarea 82: de lado el ancho sale de left y right -la columna-.
            width: horizontal ? 'auto' : '100%',
            pointerEvents: 'none',
            zIndex: 3,
            background: bgVelo
          }}
        />
      )}

      {/* El cartel del motor ("Detenido") no pertenece a esta pantalla.
          El que lee mira el lente. textoEstadoLector se sigue calculando
          por si el diagnostico lo quiere; no se pinta encima del renglon.
          -24-09-2026: ya no se calcula; el diagnostico tiene el freno en cada cuadro. */}

      <div
        ref={containerRef}
        data-testid="contenedor-lectura"
        // Sobre la imagen de la camara las letras llevan una sombra suave, como
        // los subtitulos: separa cada letra de lo que tenga detras. Oscura para
        // letra clara, clara para la letra negra de la pareja blanca.
        /* 31-10-2026, recuadro-abajo-ancho: con el recuadro abajo en teléfono de lado
           el texto pasa sobre la imagen del recuadro —mismo halo que «detrás»— sin
           tocar textoSobreImagen (velo, banda y panel siguen igual). Antes: la clase
           solo iba con textoSobreImagen (= cámara detrás). */
        // Antes: className={(textoSobreImagen || sinCarrilRecuadroTelH(...)) ? `lectura-sobre-imagen...`}
        className={(textoSobreImagen || sobreImagenAjena || sinCarrilRecuadroTelH(diseno, recuadroEnPantalla, esquinaRecuadroH))
          ? `lectura-sobre-imagen${isWhiteBg ? ' letra-oscura' : ''}`
          : undefined}
        style={{
          height: '100%',
          overflowY: 'auto',
          // 29-09-2026, tarea 82: de lado, el relleno de la columna entre los rieles -ver
          // rellenoIzqH-; en vertical, marginPercent como siempre.
          // Antes: paddingLeft: horizontal ? rellenoIzqH : tabletaVertical ? 'var(--columna-lado-tab-v)' : `${marginPercent}%`,
          // Antes: paddingRight: horizontal ? rellenoDerH : tabletaVertical ? 'var(--columna-lado-tab-v)' : `${marginPercent}%`,
          // -editor-ancho-texto, 11-10-2026- El mismo valor, ahora de rellenoLecturaDePie -estiloLectura.ts-:
          // el editor lo toma de ahí para que su columna corte los renglones igual que esta.
          paddingLeft: horizontal ? rellenoIzqH : tabletaVertical ? 'var(--columna-lado-tab-v)' : rellenoLecturaDePie(marginPercent).paddingLeft,
          paddingRight: horizontal ? rellenoDerH : tabletaVertical ? 'var(--columna-lado-tab-v)' : rellenoLecturaDePie(marginPercent).paddingRight,
          // 30-09-2026, tarea 83: en la tableta vertical, 56 de la hoja más los 28 de aire de la
          // columna del boceto -styles-tableta.css-; marginPercent es del teléfono.
          // EL FONDO DE LA PAREJA, PARA EL HALO E -tarea 82, parte B, 29-09-2026-. styles.css
          // -.lectura-sobre-imagen- pinta las diez sombras con esta variable. Es el dato que eligió
          // la persona -colorFondo-, no un color escrito acá. Va siempre, haya o no cámara: solo
          // se usa dentro de .lectura-sobre-imagen.
          ['--fondo-lectura' as string]: colorFondo,
          paddingTop: topBanda,
          // EL ULTIMO RENGLON TIENE QUE PODER LLEGAR A LA BARRA DE LECTURA.
          //
          // Decia calc(100% - ...), y LOS PORCENTAJES EN padding SE CALCULAN SOBRE EL ANCHO
          // del contenedor, no sobre el alto. En un telefono ese 100% son unos 400 px de
          // ancho y no los 700 y pico de alto que hacen falta: el mismo error de unidad que
          // el alto de pantalla clavado en 480.
          //
          // Javier lo reporto el 13 de septiembre de 2026 despues de leer el guion entero:
          // "cuando llegue al final del guion tuve que seguir leyendo hacia abajo y ya no
          // siguio subiendo, y es obvio por que se le acabo el texto que arrastrar".
          //
          // Cuanto hace falta reservar, exacto: para que el ultimo renglon aparezca a la
          // altura de la barra -que esta en topBanda + MARGEN_RENGLONES_ARRIBA renglones- el
          // desplazamiento tiene que poder llegar a (ultimoTop - origen) - margen. El tope
          // que permite el navegador es scrollHeight - alto del contenedor. Despejando queda
          // esto, y sale del alto MEDIDO, no de una constante.
          paddingBottom: `${Math.max(0, altoContenedor - topBanda - (MARGEN_RENGLONES_ARRIBA + 1) * filaPx)}px`,
          transform: mirror ? 'scaleX(-1)' : 'none',
          boxSizing: 'border-box',
          position: 'relative',
          zIndex: 1,
          // EN LISTO EL TEXTO NO RECIBE EL DEDO, Y ES POR EL RECUADRO.
          //
          // RecuadroCamara vive en zIndex 0 -tiene que estar debajo para que se
          // vea la camara nativa, RecuadroCamara.tsx:176-. Esta capa esta en 1.
          // Si ademas recibe punteros, se traga el pointerdown y el recuadro no
          // se entera: deja de seguir al dedo.
          //
          // PrepararView tenia pointerEvents 'none' fijo y por eso el arrastre
          // andaba -medido en la tarea 59: de 260,289 a 55,511-. Al mudar el
          // chrome aca en la 66 se perdio, porque en LEYENDO esta capa SI
          // necesita los punteros para la navegacion manual, que PrepararView
          // no tenia. Javier lo vio en el telefono: "el recuadro ya no sigue al
          // dedo".
          //
          // Entonces depende del estado, no es un valor fijo: en LISTO el texto
          // es una vista previa y nadie lo navega; en LEYENDO manda el gesto.
          // Antes: pointerEvents: estadoToma === 'listo' ? 'none' : 'auto'
          // Ahora en LISTO el texto recibe el dedo para desplazarse y elegir desde dónde parte la toma.
          // El arrastre sobre el recuadro de la cámara se atiende mediante la capa transparente encima.
          pointerEvents: 'auto'
        }}
      >
        {/* EL DESTACADO DE LECTURA -lib/destacado.ts-. Detras del texto: zIndex -1 dentro del
            contenedor, que con position relative y zIndex 1 es su propio contexto de
            apilamiento. Vive adentro del que hace scroll, asi que se desplaza con el texto, y
            las medidas son offsetLeft/offsetTop de las palabras, que no cambian con el scroll
            ni con el espejo. Neutro a proposito: no es el destacado amarillo del editor. */}
        <div
          aria-hidden="true"
          data-testid="capa-destacado"
          style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, zIndex: -1, pointerEvents: 'none' }}
        >
          {[0, 1, 2].map((k) => (
            <div
              key={k}
              ref={(el) => { capsulasRef.current[k] = el }}
              className="capsula-destacado"
              style={{
                position: 'absolute',
                opacity: 0,
                // La linea: el crema de la aplicacion -#E7E1DE, --color-acento- sobre fondo
                // oscuro o la camara; sobre el fondo blanco, oscura.
                background: isWhiteBg ? 'rgba(0, 0, 0, 0.55)' : 'rgba(231, 225, 222, 0.85)',
                transition: movimientoApagado()
                  ? 'none'
                  : 'left 240ms cubic-bezier(0.2, 0.8, 0.2, 1), top 240ms cubic-bezier(0.2, 0.8, 0.2, 1), width 240ms cubic-bezier(0.2, 0.8, 0.2, 1), height 240ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 200ms ease'
              }}
            />
          ))}
        </div>
        <div
          data-testid="columna-texto"
          style={{
            fontSize,
            // LAS LIGADURAS APAGADAS -editor-ancho-texto, segunda vuelta, 11-10-2026, aprobado por Javier-.
            // El editor las tiene apagadas -Tiptap- y la lectura no: la misma palabra podía medir distinto
            // y cortar en otro lugar. Misma propiedad y mismo valor que el editor -LIGADURAS_TEXTO-.
            fontVariantLigatures: LIGADURAS_TEXTO,
            // 29-09-2026, tarea 82: de lado la columna completa se topa en 56ch -unos 51
            // caracteres a 800 y 55 a 844-; la angosta -22ch- no cambia.
            // Con el teléfono de pie ahora el Angosto usa la nueva expresión.
            // 30-09-2026, tarea 83: en tableta, el mismo camino con el tope de la hoja -60ch en
            // vertical y 58ch de lado, styles-tableta.css-.
            maxWidth: (horizontal || tabletaVertical) && !columnaAngosta ? 'var(--columna-tope-h)' : columnaLectura(columnaAngosta, !(horizontal || tabletaVertical)).maxWidth,
            margin: '0 auto',
            width: '100%',
            // EN COLUMNA ANGOSTA EL TEXTO VA CENTRADO.
            //
            // La caja ya estaba centrada -medido en la app publicada, pantalla de 375: 56 px
            // de hueco a cada lado- pero el texto adentro iba a la izquierda. Con renglones
            // de 22 caracteres la bandera derecha queda muy marcada y el bloque se lee
            // corrido. Javier, 13 de septiembre de 2026: "en angosta no esta centrado el
            // texto, sigue orientado desde la izquierda".
            //
            // Es lo habitual en un teleprompter: con el renglon corto, centrar mantiene el
            // ojo anclado en el medio, que es donde esta el lente de la camara.
            //
            // SOLO EN ANGOSTA. En ancho completo el renglon es largo y centrar ahi obliga a
            // buscar donde empieza cada linea.
            //
            // NO TOCA LA GEOMETRIA DE LA LECTURA: agruparEnRenglones y pixelDeRenglon miran
            // offsetTop, que es vertical. Centrar mueve el texto a lo ancho y nada mas.
            textAlign: columnaLectura(columnaAngosta, !(horizontal || tabletaVertical)).textAlign
          }}
        >
          {guionObj.bloques.map((bloque, bIdx) => {
            const lineas = (bloque.texto || '').split(/\r?\n/)
            // -espacios-del-usuario- Las líneas vacías que ocupan un renglón -lineasDeEspacio-.
            const deEspacio = lineasDeEspacio(lineas)
            let charOffset = 0

            return (
              <div key={bloque.id || bIdx} className="block-container" style={{ marginBottom: 24 }}>
                {bloque.nombre && (
                  <div style={{ fontSize: Math.max(14, fontSize * 0.5), color: '#888', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>
                    [{bloque.nombre}]
                  </div>
                )}
                {lineas.map((linea: string, lIdx: number) => {
                  const lineStart = charOffset
                  let newlineLen = 1
                  if (bloque.texto && bloque.texto.substring(lineStart + linea.length, lineStart + linea.length + 2) === '\r\n') {
                    newlineLen = 2
                  }
                  charOffset = lineStart + linea.length + newlineLen

                  const lineTokens = allTokens.filter(t => t.bloque === bIdx && t.linea === lIdx)

                  return (
                    <div
                      key={lIdx}
                      className="line"
                      data-block={bIdx}
                      data-line={lIdx}
                      // -ajustes de pantallas, 10-10-2026- textIndent: solo la primera línea del guion, de pie.
                      // -espacios-del-usuario, 14-10-2026- La línea vacía que ocupa renglón mide un renglón de
                      // lectura, sin márgenes. Las demás, como hoy. Antes: margin: `${MARGEN_RENGLON_LECTURA_PX}px 0`,
                      style={{
                        fontSize,
                        margin: deEspacio[lIdx] ? 0 : `${MARGEN_RENGLON_LECTURA_PX}px 0`,
                        minHeight: deEspacio[lIdx] ? fontSize * INTERLINEADO_LECTURA : undefined,
                        lineHeight: INTERLINEADO_LECTURA,
                        textIndent: primeraLinea && primeraLinea.bloque === bIdx && primeraLinea.linea === lIdx
                          ? SANGRIA_PRIMERA_LINEA_PX
                          : undefined
                      }}
                    >
                      {renderFormattedLine(linea, lineStart, lineTokens, bloque.tramos, colorFondo)}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>

      {estadoToma === 'listo' && (
        <>
          {/* 29-09-2026, tarea 82: de lado NO va el velo: los controles ya no están encima del
              texto, están en los rieles. */}
          {/* 30-09-2026, tarea 83: en la tableta vertical tampoco: el dock es una franja propia. */}
          {!horizontal && !tabletaVertical && <VeloControles colorFondo={colorFondo} />}
          {/* EL RIEL IZQUIERDO DE LISTO -tarea 82, A2, 29-09-2026-. De lado, el ‹ arriba y las
              fichas en columna debajo -112 de ancho en Leer, 128 en Grabar-. El riel es un
              envoltorio sin z-index -no arma su propio apilamiento- para que el ‹ y las fichas
              sigan por encima de capa-panel-ficha como en vertical; el fondo es una capa aparte
              debajo de ellos. En vertical el ‹ queda donde estaba. */}
          {horizontal ? (
            <div
              data-testid="riel-izquierdo"
              className={`riel-lectura riel-izquierdo${conCamara ? ' riel-grabar' : ''}${textoSobreImagen ? ' sobre-imagen' : ''}`}
            >
              <div className="riel-fondo" aria-hidden="true" />
              {botonVolverListo}
              {!arrastrandoRecuadro && fichasListo(true)}
              {/* PROTOTIPO, 09-11-2026: de lado, el selector de la ventana flotante va al pie del riel izquierdo. */}
              {!arrastrandoRecuadro && selectorFlotante && <div className="riel-lugar-selector-flotante">{selectorFlotante}</div>}
            </div>
          ) : tabletaVertical ? (
            // LA BARRA DE ARRIBA DE LA TABLETA VERTICAL -tarea 83, 30-09-2026-. 72 de alto más el
            // área segura: el ‹ a la izquierda, el título del guion al centro y Más a la derecha
            // -el mismo botón, con su testid-. Al empezar desaparece y el texto sube.
            <div
              data-testid="tab-barra"
              className={`tab-barra${textoSobreImagen ? ' sobre-imagen' : ''}`}
            >
              {botonVolverListo}
              <div className="tab-titulo" data-testid="tab-titulo">{guionObj.titulo}</div>
              {/* Antes -hasta 2026-10-05-: {!arrastrandoRecuadro && ( */}
              {/* 05-10-2026, tarea 93: en Grabar Más no va acá -Ajustes vive en la segunda fila de fichas-. */}
              {!arrastrandoRecuadro && !conCamara && (
                <div className="tab-lugar-mas">
                  <FichaMas setPanelAbierto={setPanelFicha} onAbrirAjustes={onAbrirAjustes} grande />
                </div>
              )}
            </div>
          ) : botonVolverListo}

          {/* ARRIBA A LA DERECHA: EL ENGRANAJE. Las dos puertas, siempre.
              Hasta la 69 este rincon lo peleaban dos botones -el ⟳ en Grabar
              y el de la escena en Leer- y por eso la 69 solo se atrevio con
              Leer. En la 70 el rincon es del engranaje en las dos puertas y
              el ⟳ se mudo adentro del panel: decision de Javier, 23-09-2026. */}
          {/* 28-09-2026, tarea 77: EL ENGRANAJE Y EL CAJON DE LA TOMA SE FUERON. Las fichas
              de abajo dicen su valor y abren un panel chico solo con sus opciones
              -FichasListo.tsx-; lo que se elige una vez vive en la pantalla de Ajustes,
              que abre la ficha Mas. Del cajon siguen valiendo, ahora en FichasListo: la
              imagen y voltear -voltear es una accion, no una eleccion-; la calidad va en
              texto -"720p es un dato", Javier, 24-09-2026-; sin "abajo" en donde lees
              -"nadie lee abajo", 24-09-2026-; el brillo parte del del sistema -lib/brillo.ts-.
              Todo se esconde mientras se arrastra el recuadro, como el circulo. El testid
              btn-engranaje-toma queda en la ficha Mas. */}
          {panelFicha && (
            <button
              type="button"
              className="capa-panel-ficha"
              data-testid="capa-panel-ficha"
              aria-label={t('cerrar')}
              onClick={(e) => {
                e.stopPropagation()
                setPanelFicha(null)
              }}
            />
          )}
          {/* Antes -hasta 2026-10-10-: {!horizontal && !tabletaVertical && !arrastrandoRecuadro && fichasListo(false)}
              Ajustes de pantallas: en Grabar, de pie en el teléfono, las fichas van dentro del dock. */}
          {!horizontal && !tabletaVertical && !conDock && !arrastrandoRecuadro && fichasListo(false)}

          {/* EL RIEL DERECHO DE LISTO -tarea 82, A2-. Más arriba -en Leer y en Grabar, decisión
              de Javier-, Empezar al centro del alto útil y la pastilla abajo -la monta App,
              BarraDeTiempo con enRiel-. En vertical, Empezar abajo al centro como siempre. */}
          {horizontal ? (
            <div
              data-testid="riel-derecho"
              className={`riel-lectura riel-derecho${textoSobreImagen ? ' sobre-imagen' : ''}`}
            >
              <div className="riel-fondo" aria-hidden="true" />
              {/* Antes -hasta 2026-10-05-: {!arrastrandoRecuadro && ( */}
              {/* 05-10-2026, tarea 93: en Grabar Más sale del riel derecho -Ajustes vive en la segunda
                  columna de fichas-. Rompe la regla de la tarea 82 "Más en el mismo lugar en Leer y en
                  Grabar": en Leer sigue aquí. */}
              {!arrastrandoRecuadro && !conCamara && (
                <div className="riel-lugar-arriba riel-lugar-ficha-mas">
                  <FichaMas setPanelAbierto={setPanelFicha} onAbrirAjustes={onAbrirAjustes} grande={tableta} />
                </div>
              )}
              {!arrastrandoRecuadro && <div className="riel-lugar-centro">{botonEmpezar}</div>}
            </div>
          ) : tabletaVertical ? (
            // EL DOCK DE LA TABLETA VERTICAL -tarea 83-. 172 de alto más el área segura: las fichas
            // grandes en una fila centrada y Empezar 16 más abajo. La pastilla la monta App, a la
            // derecha del dock -BarraDeTiempo con enRiel-. El panel de cada ficha se abre encima.
            <div
              data-testid="tab-dock"
              className={`tab-dock${textoSobreImagen ? ' sobre-imagen' : ''}`}
            >
              {!arrastrandoRecuadro && fichasListo(false)}
              {!arrastrandoRecuadro && <div className="tab-lugar-empezar">{botonEmpezar}</div>}
              {/* PROTOTIPO, 09-11-2026, corrección de la banda A: en la tableta vertical el selector de la ventana
                  flotante faltaba. Va en su propio lugar, a la izquierda de Empezar y en su misma fila -la pastilla
                  está a la derecha-, sin tapar las fichas ni Empezar. Las condiciones son las de App, que lo entrega. */}
              {!arrastrandoRecuadro && selectorFlotante && <div className="tab-lugar-selector-flotante">{selectorFlotante}</div>}
            </div>
          ) : conDock ? (
            // -momento heroe, 18-12-2026- El dock de LISTO se dibuja abajo, fuera de este bloque, para que al empezar
            // no desaparezca de golpe: baja 16 y se apaga en 200 ms -faseDock-. Antes estaba aqui
            // <DockListo ... /> -el mismo, sin cambios de props salvo fase y enMarcha-.
            null
          ) : (
            <>
            {/* ABAJO AL CENTRO: EMPEZAR. Un circulo translucido flotando sobre
                el fondo, SIN cajon detras. El cajon -panel-controles-listo- se
                elimino en la 70: la foto aprobada no lo tiene y se comia el
                ultimo tercio del texto.

                El centrado lo hace ESTE div, no un transform inline en el
                boton: .btn-deformable hace su efecto de apretado con transform
                -styles.css:255-267- y un transform inline le gana a la hoja de
                estilos y lo deja muerto. pointerEvents none en el contenedor y
                auto en el boton para que la franja invisible no se coma los
                toques del texto que pasa por debajo. */}
            <div
              style={{
                position: 'absolute',
                bottom: 'calc(var(--circulo-desde-abajo) + env(safe-area-inset-bottom, 0px))',
                left: 0,
                right: 0,
                zIndex: 10,
                display: arrastrandoRecuadro ? 'none' : 'flex',
                justifyContent: 'center',
                pointerEvents: 'none'
              }}
            >
              {/* EL CIRCULO SIGUE EL ESTANDAR DE LOS BOTONES DE ESA PUERTA.
                  24-09-2026, el dueno: "ese boton de play que esta abajo tambien
                  deberia estar con el estandar de los botones que graban". Con
                  camara es Grabar: borde rojo, relleno rojo tenue y el punto
                  rojo en vez del triangulo -.btn-grabar, styles.css-. Sin camara
                  es Leer: crema lleno con el triangulo. Antes era un circulo
                  negro translucido igual en las dos puertas. */}
              {botonEmpezar}
            </div>
            </>
          )}
        </>
      )}

      {/* -momento heroe, 18-12-2026- EL DOCK DE LISTO, DE PIE EN EL TELEFONO. Antes vivia dentro del bloque de LISTO y
          se desmontaba de golpe al empezar. Ahora sigue montado mientras sale -faseDock, useAparecer- y despues se va.
          Mismo lugar en el arbol con o sin LISTO, para que React no lo vuelva a montar al empezar. */}
      {/* -como las mejores, bloque 0, 21-12-2026- LA TARJETA DEL CIERRE, en el lugar del panel de antes de leer. De
          pie en el teléfono, donde va el dock; de lado y en la tableta, abajo, en el lugar de Empezar. */}
      {hayCierre && (
        <div className={`lugar-cierre${conDock ? ' en-dock' : ''}`} data-testid="lugar-cierre">{cierre}</div>
      )}
      {/* Antes: {conDock && faseDock !== null && ( -sin la tarjeta del cierre-. */}
      {conDock && faseDock !== null && !hayCierre && (
        // GRABAR EN LISTO, DE PIE EN EL TELÉFONO: UN SOLO DOCK DE VIDRIO -ajustes de pantallas,
        // 10-10-2026, boceto 5-. Las fichas arriba, con el engranaje que abre Ajustes de la toma en
        // el mismo dock; abajo Voltear, el Grabar de siempre y lo que dura el guion. Al empezar se
        // va y vuelve el contador de hoy -la pastilla de BarraDeTiempo, la monta App-.
        <DockListo
          fichas={(abrirAjustes) => fichasListo(false, abrirAjustes)}
          // -«Sigo+ se nota», 22-11-2026- La bienvenida tras pagar va arriba de todo en el dock: entre el
          // texto y Empezar, sin velo, y el dock crece hacia arriba con ella. Antes: encabezado={selectorFlotante}
          encabezado={<><BienvenidaSigoMas lugar="lectura" className="en-dock" />{selectorFlotante}</>}
          botonGrabar={botonEmpezar}
          onVoltear={onVoltear}
          // La misma condición del Voltear del panel de la cámara: la ficha Cámara está con la cámara.
          conVoltear={conCamara}
          // -tarea 106- Con Velocidad fija, palabras ÷ palabras por minuto del nivel.
          // Antes: duracion={duracionDeLecturaReloj(contarPalabras(guionObj))}
          duracion={velocidad.modo === 'fija'
            ? duracionDeLecturaReloj(contarPalabras(guionObj), ppmDeNivel(velocidad.nivel))
            : duracionDeLecturaReloj(contarPalabras(guionObj))}
          // Como la pastilla que reemplaza en LISTO: la apaga Mostrar tiempo.
          mostrarDuracion={mostrarTiempo}
          preparandoVoz={preparandoVoz}
          ajustesLectura={ajustesLectura ?? ajustesLecturaDeRespaldo}
          conCamara={conCamara}
          calidadVideo={calidadVideo}
          setCalidadVideo={setCalidadVideo}
          calidadesSoportadas={calidadesSoportadas}
          minutosDisponibles={minutosDisponibles}
          estabilizar={estabilizar}
          setEstabilizar={setEstabilizar}
          soportaEstabilizacion={soportaEstabilizacion}
          oculto={arrastrandoRecuadro}
          // -momento heroe, 18-12-2026- Al empezar el dock baja 16 y se apaga en 200 ms -resorte de efectos-; el
          // boton se ve cambiar de forma mientras se va. Con quitar animaciones se va de inmediato -useAparecer-.
          fase={faseDock}
          // -momento heroe- El brillo del lugar de Grabar toma la forma del boton en marcha.
          enMarcha={botonTransformado}
        />
      )}

      {/* -«Sigo+ se nota», 22-11-2026- LA BIENVENIDA TRAS PAGAR, EN LISTO Y EN LA PAUSA. En el espacio libre entre
          el texto y Empezar o Seguir, sin velo. De pie en LISTO va dentro del dock -arriba-; aquí, los demás casos:
          de pie en la pausa, encima de la fila de la toma; de lado, al pie de la columna entre los rieles; en la
          tableta vertical, encima del dock. El lugar lo da .lugar-bienvenida-lectura -styles.css-. Sin bienvenida
          pendiente BienvenidaSigoMas no dibuja nada y el envoltorio no recibe toques. */}
      {((estadoToma === 'listo' && !conDock && !ocultarCromoDeLeer) || (estadoToma === 'leyendo' && enPausa)) && (
        <div
          className={`lugar-bienvenida-lectura ${horizontal ? 'de-lado' : tabletaVertical ? 'tableta-vertical' : 'de-pie'}${conCamara ? ' con-camara' : ''}`}
        >
          <BienvenidaSigoMas lugar="lectura" />
        </div>
      )}

      {/* -tarea 105- Marca de guía (recuadro o palma). Una sola a la vez; la sesión la reserva marcasGuia. */}
      {marcaActiva && (
        <MarcaGuia
          anclaEl={anclaMarcaEl}
          texto={marcaActiva === 'recuadro' ? t('marcaGuiaRecuadro') : t('marcaGuiaPalma')}
          idDescripcion={marcaActiva === 'recuadro' ? 'marca-guia-recuadro-desc' : 'marca-guia-palma-desc'}
          onCerrar={cerrarMarcaActiva}
          conMano={marcaActiva === 'recuadro' || marcaActiva === 'palma'}
          tipoMano={marcaActiva === 'palma' ? 'palma' : 'recuadro'}
          alinear={marcaActiva === 'recuadro' ? 'izquierda' : 'derecha'}
          testid={marcaActiva === 'recuadro' ? 'marca-guia-recuadro' : 'marca-guia-palma'}
        />
      )}
    </div>
  )
}