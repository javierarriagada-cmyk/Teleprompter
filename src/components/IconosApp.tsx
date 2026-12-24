import React from 'react'
import { CURVA_RESORTE, movimientoApagado } from './movimiento'

/** Ícono M3 Expressive que se transforma suavemente con resorte entre Play (triángulo) y Pausa (dos barras). */
// -momento heroe, 18-12-2026- transicion: el boton de empezar cambia el icono con el resorte de efectos de M3, sin
// rebote -RESORTE_EFECTOS, 200 ms-, para que la pausa no quede torcida mientras el boton rebota. Sin transicion,
// como siempre: 300 ms con CURVA_RESORTE -la pausa de la fila de la toma, App.tsx-.
// Antes: }: { esPlay?: boolean; tamano?: number } & React.SVGProps<SVGSVGElement>) {
export function IconoEmpezarAPausa({
  esPlay = true,
  tamano = 22,
  transicion,
  ...props
}: { esPlay?: boolean; tamano?: number; transicion?: string } & React.SVGProps<SVGSVGElement>) {
  const animar = !movimientoApagado()
  const transicionD = transicion ?? `d 300ms ${CURVA_RESORTE}`
  /* Antes:
  {esPlay ? <IconoEmpezar tamano={tamano} /> : <IconoPausa tamano={tamano} />}
  */
  const path1Play = "M 7 4 L 19 12 L 7 12 L 7 4 Z"
  const path1Pausa = "M 6 4 L 10 4 L 10 20 L 6 20 Z"

  const path2Play = "M 7 12 L 19 12 L 7 20 L 7 12 Z"
  const path2Pausa = "M 14 4 L 18 4 L 18 20 L 14 20 Z"

  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path
        d={esPlay ? path1Play : path1Pausa}
        style={{
          // Antes: transition: animar ? `d 300ms ${CURVA_RESORTE}` : 'none'
          transition: animar ? transicionD : 'none'
        }}
      />
      <path
        d={esPlay ? path2Play : path2Pausa}
        style={{
          // Antes: transition: animar ? `d 300ms ${CURVA_RESORTE}` : 'none'
          transition: animar ? transicionD : 'none'
        }}
      />
    </svg>
  )
}

/** Engranaje de trazo fino. Sin relleno; ocho dientes en línea, no el cog de librería.
 *
 * 23-09-2026, revision de la 70: los ocho dientes eran rayitas sueltas alrededor de
 * un circulo, y eso se leia como un SOL -Javier lo llamaba "el menu del sol" en la
 * portada, y lo dijo mirando la toma: "el engranaje, es un sol"-. Ahora es una
 * rueda dentada de verdad: un solo contorno cerrado con ocho dientes trapeciales y el
 * agujero al centro. Sigue siendo de trazo y sigue sin ser el cog de libreria: los
 * dientes son rectos, no los petalos redondeados del icono de siempre. */
export function IconoEngranaje({
  tamano = 22,
  ...props
}: { tamano?: number } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M10.23 4.61L10.44 2.12L13.56 2.12L13.77 4.61A7.6 7.6 0 0 1 15.97 5.52L17.88 3.91L20.09 6.12L18.48 8.03A7.6 7.6 0 0 1 19.39 10.23L21.88 10.44L21.88 13.56L19.39 13.77A7.6 7.6 0 0 1 18.48 15.97L20.09 17.88L17.88 20.09L15.97 18.48A7.6 7.6 0 0 1 13.77 19.39L13.56 21.88L10.44 21.88L10.23 19.39A7.6 7.6 0 0 1 8.03 18.48L6.12 20.09L3.91 17.88L5.52 15.97A7.6 7.6 0 0 1 4.61 13.77L2.12 13.56L2.12 10.44L4.61 10.23A7.6 7.6 0 0 1 5.52 8.03L3.91 6.12L6.12 3.91L8.03 5.52A7.6 7.6 0 0 1 10.23 4.61Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

/** Triangulo de play, relleno solido: a diferencia de los otros tres,
 * este no es de trazo -un triangulo solo con contorno no se lee a 22px. */
export function IconoEmpezar({
  tamano = 22,
  ...props
}: { tamano?: number } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="none"
      aria-hidden="true"
      {...props}
    >
      <path d="M8 5v14l11-7z" />
    </svg>
  )
}

// No es un engranaje. El engranaje queda para las preferencias de la
// aplicacion (portada). Este abre la ESCENA de ESTA toma: donde lees,
// espejo, tiempo y brillo. Cuatro esquinas de encuadre y la linea de
// la franja donde cae el renglon vivo.
// 23-09-2026, Tarea 70: en la toma esto se dio vuelta. La foto que
// Javier aprobo muestra un engranaje de verdad arriba a la derecha, y
// eso es lo que quedo. IconoEscena sigue aqui por si se vuelve atras.
export function IconoEscena({
  tamano = 22,
  ...props
}: { tamano?: number } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M4 8V4h4" />
      <path d="M16 4h4v4" />
      <path d="M20 16v4h-4" />
      <path d="M8 20H4v-4" />
      <path d="M6 10h12" />
    </svg>
  )
}

/** Flecha de volver hacia la izquierda de trazo fino. */
export function IconoAtras({
  tamano = 20,
  ...props
}: { tamano?: number } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M15 18l-6-6 6-6" />
    </svg>
  )
}

/** Dos barras verticales redondeadas para la pausa en lectura. */
export function IconoPausa({
  tamano = 22,
  ...props
}: { tamano?: number } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="none"
      aria-hidden="true"
      {...props}
    >
      <rect x="6" y="5" width="4" height="14" rx="1.5" />
      <rect x="14" y="5" width="4" height="14" rx="1.5" />
    </svg>
  )
}

/** Cuadrado relleno con esquinas redondeadas para detener la toma. */
export function IconoParar({
  tamano = 22,
  ...props
}: { tamano?: number } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="none"
      aria-hidden="true"
      {...props}
    >
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  )
}

/** Tacho de basura de trazo para descartar la toma desde la pausa. */
export function IconoTacho({
  tamano = 22,
  ...props
}: { tamano?: number } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    </svg>
  )
}

// LOS ICONOS DEL CAJON DE LA TOMA. 24-09-2026.
// El cajon del engranaje sigue el estandar del cajon Aa del editor: cada
// control se dibuja en vez de nombrarse. Todos son de trazo, 24x24, y usan
// el mismo marco de telefono -rect 6,2 de 12x20- cuando hablan de la
// pantalla, asi se leen como una familia.
type PropsIcono = { tamano?: number } & React.SVGProps<SVGSVGElement>

function Trazo({ tamano = 22, children, ...props }: PropsIcono & { children: React.ReactNode }) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  )
}

/** Una cruz: crear un guion. Dibujada con el trazo de la casa y no con el caracter "+", que
 *  cambia de grosor y de altura con cada tipografia -28-09-2026, junto al titulo Guiones-. */
export function IconoMas(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Trazo>
  )
}

/** Dos flechas en circulo: dar vuelta la camara. */
export function IconoVoltear(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M4.5 11a7.5 7.5 0 0 1 13.2-4.3L20 9" />
      <path d="M20 4.5V9h-4.5" />
      <path d="M19.5 13a7.5 7.5 0 0 1-13.2 4.3L4 15" />
      <path d="M4 19.5V15h4.5" />
    </Trazo>
  )
}

/** La imagen de la camara detras de todo el texto: la persona llena el telefono. */
export function IconoImagenDetras(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <rect x="6" y="2" width="12" height="20" rx="2.5" />
      <circle cx="12" cy="10" r="2.6" />
      <path d="M7.5 19.5c.9-2.6 2.6-3.9 4.5-3.9s3.6 1.3 4.5 3.9" />
    </Trazo>
  )
}

/** La imagen en un recuadro chico, en una esquina. */
export function IconoImagenRecuadro(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <rect x="6" y="2" width="12" height="20" rx="2.5" />
      <rect x="11.5" y="5" width="4" height="5.5" rx="1" fill="currentColor" stroke="none" />
      <path d="M8.5 14h7M8.5 17h5" opacity="0.55" />
    </Trazo>
  )
}

/** La imagen oculta: el ojo tachado. La camara sigue grabando. */
export function IconoImagenOculta(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
      <path d="M4 4l16 16" />
    </Trazo>
  )
}

/** La franja de lectura arriba o al medio de la pantalla. */
export function IconoFranja({ posicion, ...props }: PropsIcono & { posicion: 'arriba' | 'medio' }) {
  const y = posicion === 'arriba' ? 5.5 : 10.5
  return (
    <Trazo {...props}>
      <rect x="6" y="2" width="12" height="20" rx="2.5" />
      <rect x="8.2" y={y} width="7.6" height="3" rx="1" fill="currentColor" stroke="none" />
    </Trazo>
  )
}

/** Espejo: un triangulo y su reflejo a los dos lados de un eje. */
export function IconoEspejo(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M12 3v18" strokeDasharray="2 2.2" />
      <path d="M9 7L4 17h5Z" />
      <path d="M15 7l5 10h-5Z" fill="currentColor" />
    </Trazo>
  )
}

/** Reloj: mostrar el tiempo de la toma. */
export function IconoReloj(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Trazo>
  )
}

/** Sol: los extremos de la barra de brillo. Rayos cortos y separados del
 * centro, para que no se confunda con el engranaje -ese error ya paso-. */
export function IconoSol(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <circle cx="12" cy="12" r="3.6" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </Trazo>
  )
}


/** Chevron hacia abajo: "Ver todos" en la portada -tarea 76, 28-09-2026-. Al desplegar la
 * lista gira 180 grados en su lugar -BibliotecaView.tsx-, así que se dibuja una sola vez,
 * apuntando a lo que va a aparecer. */
export function IconoChevron(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M6 9l6 6 6-6" />
    </Trazo>
  )
}

// LOS SIMBOLOS UNIVERSALES -28-09-2026-. Javier: "existen algunos simbolos y formas que son de
// un uso internacional... no los estamos utilizando". Se dibujan con la convencion de Android,
// que es donde vive Sigo: compartir son los tres nodos -el cuadrado con flecha es de iPhone- y
// guardar es la flecha a la bandeja -el disquete es "guardar documento", no "bajar el video al
// telefono"-. Compartir, Borrar, Repetir y Cerrar van solos; Guardar, Archivar y Subtitulos con
// su palabra chica debajo o al lado. Decision de Javier sobre un dibujo.

/** Flecha hacia abajo a una bandeja: guardar la toma en la galeria. */
export function IconoGuardar(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M12 4v11" />
      <path d="M7 10l5 5 5-5" />
      <path d="M5 19.5h14" />
    </Trazo>
  )
}

/** Tres nodos unidos: compartir, como en Android. */
export function IconoCompartir(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <circle cx="18" cy="5" r="2.6" />
      <circle cx="6" cy="12" r="2.6" />
      <circle cx="18" cy="19" r="2.6" />
      <path d="M8.3 10.7l7.4-4.4" />
      <path d="M8.3 13.3l7.4 4.4" />
    </Trazo>
  )
}

/** Una sola flecha en circulo, hacia atras: repetir la toma. No las dos flechas de
 *  IconoVoltear -dar vuelta la camara-, que ademas se leen como "recargar". */
export function IconoRepetir(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </Trazo>
  )
}

/** Una ventana delante de otra: la lectura flotante sobre otra app. */
export function IconoVentanaFlotante(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <rect x="3" y="6" width="13" height="14" rx="2" />
      <rect x="8" y="3" width="13" height="14" rx="2" />
    </Trazo>
  )
}

/** Una X: cerrar. */
export function IconoCerrar(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </Trazo>
  )
}

/** Cuatro esquinas: ver el video completo -la pantalla del video, 24-12-2026-. Con el trazo de los demás. */
export function IconoVerCompleto(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9" />
      <path d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9" />
      <path d="M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15" />
      <path d="M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" />
    </Trazo>
  )
}

/** Un círculo cruzado: la muestra «No» de los subtítulos -la pantalla del video, 24-12-2026-. */
export function IconoSinSubtitulo(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M6 6l12 12" />
    </Trazo>
  )
}

/** Una caja con su tapa: archivar un guion. */
export function IconoArchivar(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <rect x="2.5" y="3.5" width="19" height="5" rx="1" />
      <path d="M4.5 8.5V19a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8.5" />
      <path d="M10 12.5h4" />
    </Trazo>
  )
}

/** CC en un recuadro: subtitulos. Las dos C son arcos, no letras: una letra cambia con la
 *  tipografia -ver IconoMas-. */
export function IconoSubtitulos(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <rect x="2" y="5" width="20" height="14" rx="3" />
      <path d="M10.2 10.2a2.3 2.3 0 1 0 0 3.6" />
      <path d="M17.2 10.2a2.3 2.3 0 1 0 0 3.6" />
    </Trazo>
  )
}

/** Tres círculos que se cruzan: el filtro de la toma -tarea 96, 05-10-2026-. Es el dibujo con que se
 *  reconocen los filtros de fotos: la mezcla de tres luces. */
export function IconoFiltro(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <circle cx="12" cy="8.6" r="5" />
      <circle cx="8.6" cy="14.6" r="5" />
      <circle cx="15.4" cy="14.6" r="5" />
    </Trazo>
  )
}

// LOS ICONOS DE LAS FILAS DE AJUSTES -28-09-2026-. El dibujo aprobado llevaba un icono a la izquierda
// de cada fila; la pantalla salio sin ellos y Javier lo noto: "con dibujito... mejor espaciado".
// Mismo trazo que el resto -Trazo, 1.6-.

/** Una A grande y una chica: el tamano de letra. */
export function IconoTamanoLetra(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M3 19l5.5-14 5.5 14M5 14h7" />
      <path d="M15 19l3-8 3 8M16.2 16h3.6" />
    </Trazo>
  )
}

/** Una T con remates: la tipografia. */
export function IconoTipografia(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M5 7V5h14v2" />
      <path d="M12 5v14" />
      <path d="M9 19h6" />
    </Trazo>
  )
}

/** Dos margenes y renglones entre ellos: el ancho del texto. */
export function IconoAnchoTexto(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M3 4v16M21 4v16" />
      <path d="M7.5 9h9M7.5 12h9M7.5 15h6" />
    </Trazo>
  )
}

/** Una paleta: los colores de lectura. */
export function IconoPaleta(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.3-1-1.6-1-2.6 0-.9.7-1.5 1.7-1.5H17a4 4 0 0 0 4-4c0-4.5-4-8.2-9-8.2z" />
      <circle cx="7.5" cy="11" r="1" />
      <circle cx="10" cy="7" r="1" />
      <circle cx="15" cy="7.5" r="1" />
    </Trazo>
  )
}

/** Una luna: el tema. */
export function IconoTema(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
    </Trazo>
  )
}

/** Un globo: el idioma de la app. */
export function IconoIdioma(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z" />
    </Trazo>
  )
}

// -14-10-2026, tarea 106 «Velocidad fija», paso 0-: el modo de lectura. Tomados de Material Symbols
// -mic y speed- y redibujados con el trazo de la casa, 24x24 y 1.6, como el resto.

/** Un microfono: leer con la voz. Material Symbols «mic». */
export function IconoMicrofono(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
      <path d="M12 17.5V21" />
    </Trazo>
  )
}

/** Una camara de video: grabar tomas completas -tarjeta C1 de Sigo+, «Sigo+ se nota», 22-11-2026-.
 *  Material Symbols «videocam», en trazo. No habia uno en Sigo.
 *  -revisión del PR 179, 22-11-2026- El trazo exacto de la lamina settings-1 -laminas.js, icons[1]-: Javier
 *  quiere lo que se mando, sin diferencias al armar. Antes: rect x 3, y 6.5, 12.5 x 11, rx 2.5 y
 *  path «M15.5 10.5l5-3v9l-5-3». */
export function IconoCamaraVideo(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <rect x="3" y="6" width="13" height="12" rx="3" />
      <path d="m16 10 5-3v10l-5-3" />
    </Trazo>
  )
}

/** Un destello de cuatro puntas: los videos sin marca de agua -tarjeta C1 de Sigo+, 22-11-2026-.
 *  -revisión del PR 179, 22-11-2026- El trazo exacto de la lamina, una estrella de cuatro puntas sola
 *  -laminas.js, icons[2]-. Antes: la estrella curva de «auto_awesome» con un «+» chico abajo a la derecha
 *  -«M12 3.5c.6 3.9 …z», «M18.5 15.5v4», «M16.5 17.5h4»-, que la lamina no tiene. */
export function IconoDestello(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4Z" />
    </Trazo>
  )
}

/** La senal tachada: seguir la voz sin conexion -tarjeta C1 de Sigo+, 22-11-2026-.
 *  -revisión del PR 179, 22-11-2026- El wifi tachado de la lamina -laminas.js, icons[3]-: arcos de wifi y
 *  una diagonal. Antes: «signal_cellular_off», tres barras -«M6 19v-3», «M11 19v-7», «M16 19v-11»- y la
 *  diagonal «M3.5 4.5l17 15»; en la lamina es el wifi, no la senal del celular. */
export function IconoSinSenal(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="m4 4 16 16M3 9a15 15 0 0 1 5-3m4-1a15 15 0 0 1 9 4M6 12a10 10 0 0 1 5-2m5 1a10 10 0 0 1 2 1M9 15a5 5 0 0 1 6 0M12 19h.01" />
    </Trazo>
  )
}

/** Un velocimetro: la velocidad fija. Material Symbols «speed». */
export function IconoVelocimetro(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M4.2 18a9 9 0 1 1 15.6 0" />
      <path d="M12 14.5l4.5-5" />
      <circle cx="12" cy="14.5" r="1.4" />
    </Trazo>
  )
}

/** Una i en un circulo: la version. */
export function IconoInfo(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 7.8v.2" />
    </Trazo>
  )
}

/** -pulido-1- Una flecha hacia abajo sobre una línea: algo se está bajando -la voz, IndicadorPrecarga-.
 *  Reemplaza al emoji ⏬, con el trazo de la casa. */
export function IconoDescarga(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M12 4v11" />
      <path d="M7.5 10.5 12 15l4.5-4.5" />
      <path d="M5 19.5h14" />
    </Trazo>
  )
}

/** -pulido-1- Un triángulo con un signo de exclamación: algo falló -IndicadorPrecarga-. Reemplaza al
 *  emoji ⚠️; IconoInfo no sirve, su «i» dice «más información» y no «falló». */
export function IconoAdvertencia(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M10.3 4.3 2.9 17.5A2 2 0 0 0 4.6 20.5h14.8a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9.5v4.5" />
      <path d="M12 17.2v.2" />
    </Trazo>
  )
}

/** Un candado: la privacidad. */
export function IconoCandado(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Trazo>
  )
}

/** Un sobre: enviar comentarios. Mismo trazo 1.6 que el resto. */
export function IconoCorreo(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </Trazo>
  )
}

/** Un signo de pregunta en un circulo: el soporte. */
export function IconoAyuda(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.6" />
      <path d="M12 17v.2" />
    </Trazo>
  )
}

/** Una hoja con lineas: las licencias -tarea 102 PASO 2-. No reusa IconoInfo
 *  (ese es Version en Acerca de). Mismo trazo 1.6 que el resto. */
export function IconoDocumento(props: PropsIcono) {
  return (
    <Trazo {...props}>
      <path d="M7 3.5h7.5L19 8v12.5a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-16a1 1 0 0 1 1-1z" />
      <path d="M14.5 3.5V8H19" />
      <path d="M9 12h6" />
      <path d="M9 15.5h6" />
      <path d="M9 19h4" />
    </Trazo>
  )
}

/** ESTRELLA DE SIGO+ ACTIVO -orden 2, punto 6, 26-10-2026-. La misma de la lámina 4A. */
export function IconoEstrella({ tamano = 22, ...props }: { tamano?: number } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M12 3l2.4 5 5.6.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.6-.8z" />
    </svg>
  )
}

/** SIN VIDEOS -tarea 76, 28-09-2026-. Un visor de cámara: cuatro esquinas en L en el rojo de
 * grabar y, adentro, una filmadora de líneas con el triángulo de reproducir. Javier lo eligió
 * de la imagen de una auditoría; está hecho con las piezas de este archivo.
 *
 * Mide 96 x 72 y el viewBox es del mismo tamaño A PROPÓSITO: con un viewBox de 24 escalado a 96,
 * el trazo de 1.6 saldría cuatro veces más grueso que el de los demás iconos. Así, 1.6 es 1.6.
 *
 * El rojo es var(--color-grabando) -el único rojo de la pantalla- y va en style y no en el
 * atributo stroke: un var() en un atributo de presentación no lo lee cualquier WebView. Lo
 * demás toma currentColor, que TiraGrabaciones pinta con --color-apagado. */
export function IconoSinVideos(props: React.SVGProps<SVGSVGElement>) {
  const rojo: React.CSSProperties = { stroke: 'var(--color-grabando)' }
  return (
    <svg
      width={96}
      height={72}
      viewBox="0 0 96 72"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {/* El visor: cuatro L con la esquina redondeada. */}
      <path d="M4 18V8a4 4 0 0 1 4-4h10" style={rojo} />
      <path d="M78 4h10a4 4 0 0 1 4 4v10" style={rojo} />
      <path d="M92 54v10a4 4 0 0 1-4 4H78" style={rojo} />
      <path d="M18 68H8a4 4 0 0 1-4-4V54" style={rojo} />
      {/* La filmadora, centrada en el visor: el cuerpo y el lente trapecio a la derecha. */}
      <rect x="26" y="24" width="32" height="24" rx="5" />
      <path d="M58 32l12-6v20l-12-6" />
      {/* Reproducir, relleno y con las puntas suavizadas por el mismo trazo redondeado. */}
      <path d="M39 30.5l7.5 5.5-7.5 5.5z" style={{ ...rojo, fill: 'var(--color-grabando)' }} />
    </svg>
  )
}
