// LAS MUESTRAS DE LA PANTALLA DEL VIDEO -encargo «la pantalla del video», 24-12-2026-. Cada estilo de subtítulo y cada
// filtro se elige tocando una muestra: un recorte del propio video, quieto. Aquí va solo la cuenta -qué parte del
// cuadro se recorta, qué subtítulo se escribe y con qué letra-; lo dibuja MuestrasVisor.tsx con las mismas funciones
// del video -maquetar, piezasEn y pintarPiezas-, así la muestra es igual a lo que se guarda.
import type { EstiloSubtitulo, Subtitulo, PalabraSubtitulo } from './subtitulos'

export type Recorte = { x: number; y: number; lado: number }

// El cuadro de referencia del dibujo aprobado: 540 x 960. Ahí la muestra de subtítulos es el cuadrado de 300 que
// empieza en (110, 600) y la de filtros, con la cara, el de 400 que empieza en (75, 95).
const REF_ANCHO = 540
const REF_ALTO = 960

// Un cuadro de 9:16 -con un poco de holgura, los videos traen 1080 x 1920, 720 x 1280 o 1088 x 1920-.
export function esNueveDieciseis(ancho: number, alto: number): boolean {
  if (!(ancho > 0) || !(alto > 0)) return false
  return Math.abs(ancho / alto - REF_ANCHO / REF_ALTO) < 0.02
}

// La muestra de subtítulos. En otras formas, el tercio de abajo al centro: un cuadrado de un tercio del alto, pegado
// abajo -sin pasarse del ancho-.
export function recorteSubtitulo(ancho: number, alto: number): Recorte {
  if (esNueveDieciseis(ancho, alto)) {
    const k = ancho / REF_ANCHO
    return { x: 110 * k, y: 600 * k, lado: 300 * k }
  }
  const lado = Math.min(alto / 3, ancho)
  return { x: (ancho - lado) / 2, y: alto - lado, lado }
}

// La muestra de filtros, con la cara. En otras formas, el cuadrado mayor centrado arriba.
export function recorteCara(ancho: number, alto: number): Recorte {
  if (esNueveDieciseis(ancho, alto)) {
    const k = ancho / REF_ANCHO
    return { x: 75 * k, y: 95 * k, lado: 400 * k }
  }
  const lado = Math.min(ancho, alto)
  return { x: (ancho - lado) / 2, y: 0, lado }
}

// La letra L de cada estilo en una muestra de 74; en otro lado, en proporción. Si no cabe en el 88 %, letraQueCabe.
export const LADO_MUESTRA = 74
export const LETRA_MUESTRA: Record<Exclude<EstiloSubtitulo, 'no'>, number> = {
  limpio: 13,
  palabra: 11.4,
  caja: 12,
  editorial: 12,
  impacto: 10,
  luz: 13,
  trazo: 13
}
export function letraDeMuestra(estilo: Exclude<EstiloSubtitulo, 'no'>, lado: number): number {
  return (LETRA_MUESTRA[estilo] * lado) / LADO_MUESTRA
}

// El instante que se dibuja: la segunda palabra ya dicha -la clave- y el subtítulo ya entrado. La primera se dice de
// 0 a 300 ms y la segunda de 300 a 1300; a los 700 ya terminó toda entrada -la pastilla, la luz y la línea de Trazo-.
export const MS_MUESTRA = 700
const DESDE_CLAVE = 300
const HASTA_CLAVE = 1300
const HASTA_SUBTITULO = 5000

// El subtítulo de la muestra, de «tu video» -subtituloMuestra-, partido por el espacio: la última palabra es la clave.
// Editorial va en dos renglones -lo de antes arriba, la clave abajo- e Impacto solo con la clave.
export function subtituloDeMuestra(texto: string, estilo: Exclude<EstiloSubtitulo, 'no'>): Subtitulo {
  const partes = texto.trim().split(/\s+/).filter(Boolean)
  const clave = partes.length > 0 ? partes[partes.length - 1] : ''
  const antes = partes.slice(0, -1)
  const paso = antes.length > 0 ? DESDE_CLAVE / antes.length : 0
  const primeras: PalabraSubtitulo[] = antes.map((t, i) => ({ texto: t, desdeMs: i * paso, hastaMs: (i + 1) * paso }))
  const ultima: PalabraSubtitulo = { texto: clave, desdeMs: DESDE_CLAVE, hastaMs: HASTA_CLAVE }
  if (estilo === 'impacto' || primeras.length === 0) {
    return { desdeMs: estilo === 'impacto' ? DESDE_CLAVE : 0, hastaMs: HASTA_SUBTITULO, renglones: [[ultima]], destacada: 0 }
  }
  if (estilo === 'editorial') {
    return { desdeMs: 0, hastaMs: HASTA_SUBTITULO, renglones: [primeras, [ultima]], destacada: primeras.length }
  }
  return { desdeMs: 0, hastaMs: HASTA_SUBTITULO, renglones: [[...primeras, ultima]], destacada: primeras.length }
}

// Al entrar en una pestaña la muestra elegida queda entera a la vista: cuánto hay que desplazar la fila -o la columna-
// para eso. inicio y largo son los de la muestra dentro de la fila; visible, lo que se ve; aire, lo que se deja al
// borde. Si ya se ve entera, no se mueve.
export function desplazamientoParaVer(actual: number, inicio: number, largo: number, visible: number, aire = 16): number {
  if (inicio - aire < actual) return Math.max(0, inicio - aire)
  if (inicio + largo + aire > actual + visible) return Math.max(0, inicio + largo + aire - visible)
  return actual
}
