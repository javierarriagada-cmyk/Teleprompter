// CÓMO SE DIBUJA UN SUBTÍTULO -encargo «subtítulos y color», 24-12-2026, parte 2-.
//
// Cuatro estilos: Limpio, Palabra, Caja y Editorial -más «No»-. Reemplazan a Amarillo, Rojo y Formal. El visor y el
// video guardado se ven IGUALES: mismas letras, medidas y tiempos. Para eso las dos puntas hacen la MISMA cuenta,
// escrita dos veces con los mismos nombres: aquí, para el visor -CapaSubtitulos en SubtitulosVisor.tsx, que dibuja
// en un canvas-, y en DibujoSubtitulo.java, para el archivo -CapaDeSubtitulos.java, que dibuja en un Bitmap-. Si se
// cambia una, se cambia la otra.
//
// La cuenta va en dos pasos:
//   maquetar(...)  dónde va cada palabra, una vez por subtítulo: no depende de la hora. Así ningún renglón se mueve.
//   piezasEn(...)  qué se dibuja en un instante: textos y cajas, cada uno con su transparencia. Lo que cambia con
//                  la hora -la entrada, la salida, la pastilla, las palabras que aparecen- se decide aquí.
// Cada punta solo mide textos -con su propia letra, la misma en las dos: los .ttf de public/fuentes- y pinta las
// piezas. La clave de las piezas -claveDePiezas- dice si algo cambió: si no, se devuelve el mismo Bitmap.
//
// LA LETRA viaja dentro de la app: Source Sans 3 en 600 y en 800, y Noto Serif en negrita cursiva -public/fuentes,
// licencia OFL-. Antes cada marca ponía la suya -el moto g86 no usa Roboto-.
//
// LO QUE EL ENCARGO NO FIJÓ Y SE DECIDIÓ AQUÍ, para que las dos puntas hagan lo mismo:
//   - el alto del renglón es 1,25 veces la letra más grande del renglón, como el de antes -1,25-;
//   - la línea de base va a 0,3 de esa letra sobre el borde de abajo del renglón -antes se usaba el descent de cada
//     letra, que el canvas del WebView 81 no entrega-;
//   - la pastilla se centra a 0,33 de la letra sobre la línea de base -la mitad de una mayúscula-;
//   - la caja de Caja lleva el aire de la muestra que aprobó Javier: renglones de 1,5 veces la letra, y 0,46 L
//     arriba y 0,4 L abajo. Antes: «cubre los renglones de arriba abajo, sin aire extra», y la letra tocaba el borde;
//   - el freno de la pastilla y la subida de Editorial son la misma curva: 1 - (1 - p)³.
//
// -estilos y filtros, 24-12-2026, parte 2- TRES ESTILOS MÁS: Impacto, Luz y Trazo. Los cuatro de arriba no cambian.
// Impacto dibuja los trozos de trozosDeImpacto -subtitulos.ts-, de un renglón cada uno; Luz enciende cada palabra
// cuando se dice, con un resplandor; Trazo subraya la palabra clave -la destacada- con una línea a mano. Lo que el
// encargo no fijó y se decidió aquí:
//   - Impacto crece desde el centro del renglón: el punto medio entre la primera y la última letra, a media altura
//     del renglón -entre su borde de arriba y el de abajo-;
//   - la sombra de Impacto no crece con el trozo -solo la letra y su lugar-;
//   - el resplandor de Luz entra con la misma rampa de la palabra -140 ms desde 50 ms antes de decirse-, hasta 55 %.
import type { EstiloSubtitulo, Subtitulo } from './subtitulos'

export type Fuente = 'sans600' | 'sans800' | 'serif'

// Las familias del visor -@font-face en styles.css, desde los mismos archivos que carga Android-.
export const FAMILIA_SANS = 'Sigo Subtitulos Sans'
export const FAMILIA_SERIF = 'Sigo Subtitulos Serif'
export function fuenteCss(f: Fuente, tamano: number): string {
  if (f === 'serif') return `italic 700 ${tamano}px "${FAMILIA_SERIF}"`
  return `${f === 'sans800' ? 800 : 600} ${tamano}px "${FAMILIA_SANS}"`
}

// L -letraSubtitulo, la de UbicacionSubtitulos.letra, que no cambia- por cada medida.
type Parametros = { fuente: Fuente; tamano: number; sombra: boolean; espacio: number }
export const PARAMETROS: Record<Exclude<EstiloSubtitulo, 'no'>, Parametros> = {
  // -estilos y filtros, parte 2- Impacto: Source Sans 800 de 2,33 L, espacio de 1,05, con su propia sombra
  // -sombraDe-. Luz: Source Sans 800 de 1,33 L, espacio de 1,05, sombra de Limpio. Trazo: Source Sans 600 de 1,37 L,
  // espacio de 1,25, sombra de Limpio.
  impacto: { fuente: 'sans800', tamano: 2.33, sombra: true, espacio: 1.05 },
  luz: { fuente: 'sans800', tamano: 1.33, sombra: true, espacio: 1.05 },
  trazo: { fuente: 'sans600', tamano: 1.37, sombra: true, espacio: 1.25 },
  // Limpio: Source Sans 600 de 1,2 L, blanca, con sombra.
  limpio: { fuente: 'sans600', tamano: 1.2, sombra: true, espacio: 1 },
  // Palabra: Source Sans 800 de 1,3 L, blanca con la misma sombra, espacio entre palabras de 1,5 veces el normal.
  palabra: { fuente: 'sans800', tamano: 1.3, sombra: true, espacio: 1.5 },
  // Caja: Source Sans 600 de 1,1 L, blanca, sin sombra, sobre una sola caja.
  caja: { fuente: 'sans600', tamano: 1.1, sombra: false, espacio: 1 },
  // Editorial: Source Sans 600 de 1,1 L, blanca con la sombra de Limpio.
  editorial: { fuente: 'sans600', tamano: 1.1, sombra: true, espacio: 1 }
}
export const BLANCO = '#FFFFFF'
// La sombra: negra al 72 %, con desenfoque de 0,36 L y 0,07 L hacia abajo. El desenfoque es el de la sombra de CSS
// -shadowBlur del canvas: sigma = desenfoque / 2-; Java lo pasa al radio de setShadowLayer.
export const SOMBRA_ALFA = 0.72
export const SOMBRA_DESENFOQUE = 0.36
export const SOMBRA_ABAJO = 0.07
// Palabra: la que se dice, en #17110B sobre una pastilla #F2B866 de alto 1,3 veces la letra, 0,3 L a cada lado y
// esquinas de 0,37 L. Parte 50 ms antes de la palabra y se desliza en 110 ms.
export const PASTILLA_COLOR = '#F2B866'
export const PASTILLA_LETRA = '#17110B'
export const PASTILLA_ALTO = 1.3
export const PASTILLA_LADO = 0.3
export const PASTILLA_RADIO = 0.37
export const PASTILLA_ANTES_MS = 50
export const PASTILLA_MS = 110
// Caja: #0C0A09 al 82 %, esquinas de 0,6 L y 0,87 L a cada lado del renglón más largo.
export const CAJA_COLOR = '#0C0A09'
export const CAJA_ALFA = 0.82
export const CAJA_RADIO = 0.6
export const CAJA_LADO = 0.87
export const CAJA_ARRIBA = 0.46
export const CAJA_ABAJO = 0.4
export const CAJA_ALTO_RENGLON = 1.5
// Editorial: la destacada en Noto Serif de 1,8 L, #FFDF9E. Cada palabra aparece en 170 ms subiendo 0,2 L; la
// destacada, 0,47 L.
export const DESTACADA_TAMANO = 1.8
export const DESTACADA_COLOR = '#FFDF9E'
export const APARECE_MS = 170
export const SUBE = 0.2
export const SUBE_DESTACADA = 0.47
// El subtítulo entra en 110 ms y sale en 70 ms, solo con transparencia.
export const ENTRA_MS = 110
export const SALE_MS = 70
// -estilos y filtros, parte 2- IMPACTO: la clave en #FFD27A; sombra negra al 86 %, desenfoque de 0,6 L y 0,13 L
// hacia abajo. Cada trozo entra en 50 ms de transparencia y crece de 0,92 a 1 en 130 ms; sale sin transición.
export const IMPACTO_CLAVE = '#FFD27A'
export const IMPACTO_SOMBRA_ALFA = 0.86
export const IMPACTO_SOMBRA_DESENFOQUE = 0.6
export const IMPACTO_SOMBRA_ABAJO = 0.13
export const IMPACTO_ENTRA_MS = 50
export const IMPACTO_CRECE_MS = 130
export const IMPACTO_DESDE = 0.92
// LUZ: cada palabra al 50 %, sube a 100 % en 140 ms desde 50 ms antes de decirse. El resplandor: la misma palabra
// encima, blanca al 55 %, con sombra #FFE2AD de 0,73 L y sin corrimiento; se apaga en los 120 ms que siguen a su fin.
export const LUZ_APAGADA = 0.5
export const LUZ_ANTES_MS = 50
export const LUZ_SUBE_MS = 140
export const LUZ_RESPLANDOR_ALFA = 0.55
export const LUZ_RESPLANDOR_COLOR = '#FFE2AD'
export const LUZ_RESPLANDOR_DESENFOQUE = 0.73
export const LUZ_APAGA_MS = 120
// TRAZO: renglones de 1,42 veces la letra. La línea #F2B866 avanza en 320 ms desde 20 ms antes de la palabra clave,
// con sombra negra al 50 %, desenfoque de 0,27 L y 0,07 L hacia abajo.
export const TRAZO_ALTO_RENGLON = 1.42
export const TRAZO_COLOR = '#F2B866'
export const TRAZO_ANTES_MS = 20
export const TRAZO_MS = 320
export const TRAZO_SOMBRA_ALFA = 0.5
export const TRAZO_SOMBRA_DESENFOQUE = 0.27
export const TRAZO_SOMBRA_ABAJO = 0.07
// Las decisiones de arriba -LO QUE EL ENCARGO NO FIJÓ-.
export const ALTO_RENGLON = 1.25
export const BASE_SOBRE_ABAJO = 0.3
export const CENTRO_SOBRE_BASE = 0.33

// Dónde termina el subtítulo -el borde de abajo del último renglón-, desde arriba: en vertical a 0,79 del alto; en
// horizontal en 5/6, como antes. Cuadrado cuenta como vertical. UbicacionSubtitulos.fin en Java.
export const FIN_VERTICAL = 0.79
export const FIN_HORIZONTAL = 5 / 6
export function finDelSubtitulo(W: number, H: number): number {
  return H * (W > H ? FIN_HORIZONTAL : FIN_VERTICAL)
}

export type Medidor = (texto: string, fuente: Fuente, tamano: number) => number

export type PalabraMaquetada = {
  texto: string
  desdeMs: number
  // -parte 2- Cuándo termina de decirse: el resplandor de Luz se apaga después.
  hastaMs: number
  renglon: number
  x: number
  ancho: number
  base: number
  fuente: Fuente
  tamano: number
  destacada: boolean
}
export type Maqueta = {
  letra: number // L, ya achicada si un renglón no cabía
  palabras: PalabraMaquetada[]
  arriba: number // el borde de arriba del primer renglón
  abajo: number // el borde de abajo del último: finDelSubtitulo
  masAncho: number // el renglón más ancho, a la letra L
}

// -estilos y filtros, parte 2- La sombra de una pieza que no usa la del estilo: el resplandor de Luz y la línea de
// Trazo. color en #RRGGBB y alfa de la sombra, que se multiplica por el de la pieza.
export type SombraPropia = { color: string; alfa: number; desenfoque: number; abajo: number }

export type Pieza =
  | { tipo: 'caja'; x: number; y: number; w: number; h: number; radio: number; color: string; alfa: number }
  // -parte 2- La línea de Trazo: x, y, n y g del encargo -caminoDeTrazo-.
  | { tipo: 'trazo'; x: number; y: number; n: number; g: number; color: string; alfa: number; sombraPropia: SombraPropia }
  | {
      tipo: 'texto'
      texto: string
      x: number
      y: number
      fuente: Fuente
      tamano: number
      color: string
      alfa: number
      sombra: boolean
      // Solo se ve dentro de este rectángulo redondeado: la letra oscura bajo la pastilla.
      recorte?: { x: number; y: number; w: number; h: number; radio: number }
      // -parte 2- En vez de la sombra del estilo -el resplandor de Luz-.
      sombraPropia?: SombraPropia
    }

export type Sombra = { alfa: number; desenfoque: number; abajo: number }

const sujetar = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const frenar = (p: number) => 1 - Math.pow(1 - sujetar(p), 3)

// Cada palabra con su letra: la destacada de Editorial va en serif y más grande.
function letraDe(estilo: Exclude<EstiloSubtitulo, 'no'>, destacada: boolean): { fuente: Fuente; tamano: number } {
  if (estilo === 'editorial' && destacada) return { fuente: 'serif', tamano: DESTACADA_TAMANO }
  return { fuente: PARAMETROS[estilo].fuente, tamano: PARAMETROS[estilo].tamano }
}

// -parte 2- Los estilos que usan la palabra clave: Editorial la agranda, Impacto la pinta y Trazo la subraya.
const CON_CLAVE: Array<Exclude<EstiloSubtitulo, 'no'>> = ['editorial', 'impacto', 'trazo']

function anchosDe(s: Subtitulo, estilo: Exclude<EstiloSubtitulo, 'no'>, L: number, medir: Medidor) {
  const p = PARAMETROS[estilo]
  const espacio = medir(' ', p.fuente, p.tamano * L) * p.espacio
  let k = 0
  const renglones = s.renglones.map((r) => {
    const ws = r.map((w) => {
      // -parte 2- Antes: const destacada = estilo === 'editorial' && s.destacada === k
      const destacada = CON_CLAVE.includes(estilo) && s.destacada === k
      k++
      const f = letraDe(estilo, destacada)
      return { w, destacada, fuente: f.fuente, tamano: f.tamano * L, ancho: medir(w.texto, f.fuente, f.tamano * L) }
    })
    const ancho = ws.reduce((t, x) => t + x.ancho, 0) + espacio * Math.max(0, ws.length - 1)
    return { ws, ancho }
  })
  return { renglones, espacio, masAncho: renglones.reduce((m, r) => Math.max(m, r.ancho), 0) }
}

// L es la de UbicacionSubtitulos.letra -letraSubtitulo-. Si un renglón no cabe en 0,88 del ancho, letraQueCabe.
export function maquetar(
  s: Subtitulo,
  estilo: Exclude<EstiloSubtitulo, 'no'>,
  W: number,
  H: number,
  medir: Medidor,
  letraSubtitulo: (W: number, H: number) => number,
  letraQueCabe: (letra: number, masAncho: number, ancho: number) => number
): Maqueta {
  const L0 = letraSubtitulo(W, H)
  let m = anchosDe(s, estilo, L0, medir)
  const L = letraQueCabe(L0, m.masAncho, W)
  if (L !== L0) m = anchosDe(s, estilo, L, medir)
  const abajo = finDelSubtitulo(W, H)
  const palabras: PalabraMaquetada[] = []
  let y = abajo
  const porRenglon: PalabraMaquetada[][] = []
  for (let i = m.renglones.length - 1; i >= 0; i--) {
    const r = m.renglones[i]
    const mayor = r.ws.reduce((t, x) => Math.max(t, x.tamano), 0)
    // -parte 2- Trazo, 1,42. Antes: const alto = (estilo === 'caja' ? CAJA_ALTO_RENGLON : ALTO_RENGLON) * mayor
    const alto = (estilo === 'caja' ? CAJA_ALTO_RENGLON : estilo === 'trazo' ? TRAZO_ALTO_RENGLON : ALTO_RENGLON) * mayor
    const base = y - BASE_SOBRE_ABAJO * mayor
    let x = (W - r.ancho) / 2
    const fila: PalabraMaquetada[] = []
    for (const q of r.ws) {
      fila.push({ texto: q.w.texto, desdeMs: q.w.desdeMs, hastaMs: q.w.hastaMs, renglon: i, x, ancho: q.ancho, base, fuente: q.fuente, tamano: q.tamano, destacada: q.destacada })
      x += q.ancho + m.espacio
    }
    porRenglon[i] = fila
    y -= alto
  }
  for (const fila of porRenglon) palabras.push(...fila)
  return { letra: L, palabras, arriba: y, abajo, masAncho: m.masAncho }
}

// La transparencia del subtítulo entero: entra en 110 ms y sale en 70 ms.
export function alfaDelSubtitulo(s: { desdeMs: number; hastaMs: number }, ms: number): number {
  return sujetar(Math.min((ms - s.desdeMs) / ENTRA_MS, (s.hastaMs - ms) / SALE_MS))
}

export function sombraDe(estilo: Exclude<EstiloSubtitulo, 'no'>, L: number): Sombra | null {
  // -parte 2- Impacto lleva la suya, más fuerte y más abajo.
  if (estilo === 'impacto') return { alfa: IMPACTO_SOMBRA_ALFA, desenfoque: IMPACTO_SOMBRA_DESENFOQUE * L, abajo: IMPACTO_SOMBRA_ABAJO * L }
  return PARAMETROS[estilo].sombra ? { alfa: SOMBRA_ALFA, desenfoque: SOMBRA_DESENFOQUE * L, abajo: SOMBRA_ABAJO * L } : null
}

type Rect = { x: number; y: number; w: number; h: number }
function rectPastilla(w: PalabraMaquetada, L: number): Rect {
  const h = PASTILLA_ALTO * w.tamano
  const cy = w.base - CENTRO_SOBRE_BASE * w.tamano
  return { x: w.x - PASTILLA_LADO * L, y: cy - h / 2, w: w.ancho + 2 * PASTILLA_LADO * L, h }
}

// -parte 2- El color de la palabra clave en cada estilo: Trazo la deja blanca -la marca es la línea-.
function colorDe(estilo: Exclude<EstiloSubtitulo, 'no'>, destacada: boolean): string {
  if (!destacada) return BLANCO
  return estilo === 'editorial' ? DESTACADA_COLOR : estilo === 'impacto' ? IMPACTO_CLAVE : BLANCO
}

// -parte 2- Impacto: la transparencia del trozo -entra en 50 ms y sale de golpe- y cuánto creció.
export function alfaDeImpacto(s: { desdeMs: number; hastaMs: number }, ms: number): number {
  if (ms >= s.hastaMs) return 0
  return sujetar((ms - s.desdeMs) / IMPACTO_ENTRA_MS)
}
export function escalaDeImpacto(s: { desdeMs: number }, ms: number): number {
  return IMPACTO_DESDE + (1 - IMPACTO_DESDE) * frenar((ms - s.desdeMs) / IMPACTO_CRECE_MS)
}

// -parte 2- Luz: la transparencia de una palabra -de 0,5 a 1- y la de su resplandor -de 0 a 0,55 y vuelta a 0-.
export function rampaDeLuz(w: { desdeMs: number }, ms: number): number {
  return sujetar((ms - (w.desdeMs - LUZ_ANTES_MS)) / LUZ_SUBE_MS)
}
export function alfaDeLuz(w: { desdeMs: number }, ms: number): number {
  return LUZ_APAGADA + (1 - LUZ_APAGADA) * rampaDeLuz(w, ms)
}
export function resplandorDeLuz(w: { desdeMs: number; hastaMs: number }, ms: number): number {
  return LUZ_RESPLANDOR_ALFA * rampaDeLuz(w, ms) * (1 - sujetar((ms - w.hastaMs) / LUZ_APAGA_MS))
}

// -parte 2- Trazo: cuánto avanzó la línea, de 0 a 1.
export function avanceDeTrazo(w: { desdeMs: number }, ms: number): number {
  return frenar((ms - (w.desdeMs - TRAZO_ANTES_MS)) / TRAZO_MS)
}

// Lo que se dibuja a la hora ms, en el reloj de los subtítulos. Vacío si no se ve nada.
export function piezasEn(m: Maqueta, s: Subtitulo, estilo: Exclude<EstiloSubtitulo, 'no'>, ms: number): Pieza[] {
  // -parte 2- Impacto entra y sale a su manera. Antes: const g = alfaDelSubtitulo(s, ms)
  const g = estilo === 'impacto' ? alfaDeImpacto(s, ms) : alfaDelSubtitulo(s, ms)
  if (g <= 0) return []
  const L = m.letra
  const p = PARAMETROS[estilo]
  const piezas: Pieza[] = []
  // -parte 2- Con el color de la clave de cada estilo. Antes: color: w.destacada ? DESTACADA_COLOR : BLANCO
  const texto = (w: PalabraMaquetada, alfa: number, y = w.base): Pieza => ({
    tipo: 'texto', texto: w.texto, x: w.x, y, fuente: w.fuente, tamano: w.tamano,
    color: colorDe(estilo, w.destacada), alfa, sombra: p.sombra
  })
  if (estilo === 'impacto') {
    // Crece desde el centro del renglón: el lugar y el tamaño de cada palabra, por la escala.
    const k = escalaDeImpacto(s, ms)
    const izq = m.palabras.reduce((t, w) => Math.min(t, w.x), Infinity)
    const der = m.palabras.reduce((t, w) => Math.max(t, w.x + w.ancho), -Infinity)
    const cx = (izq + der) / 2
    const cy = (m.arriba + m.abajo) / 2
    for (const w of m.palabras) {
      piezas.push({ ...texto(w, g), x: cx + (w.x - cx) * k, y: cy + (w.base - cy) * k, tamano: w.tamano * k } as Pieza)
    }
    return piezas
  }
  if (estilo === 'luz') {
    const resplandores: Pieza[] = []
    for (const w of m.palabras) {
      piezas.push(texto(w, g * alfaDeLuz(w, ms)))
      const r = resplandorDeLuz(w, ms)
      if (r > 0) {
        resplandores.push({
          ...texto(w, g * r), sombra: false,
          sombraPropia: { color: LUZ_RESPLANDOR_COLOR, alfa: 1, desenfoque: LUZ_RESPLANDOR_DESENFOQUE * L, abajo: 0 }
        } as Pieza)
      }
    }
    // El resplandor va encima de todo el texto.
    return piezas.concat(resplandores)
  }
  if (estilo === 'trazo') {
    // La línea bajo la clave, detrás de todo el texto. Sin clave, no hay línea.
    const w = m.palabras.find((x) => x.destacada)
    const avance = w ? avanceDeTrazo(w, ms) : 0
    if (w && avance > 0) {
      piezas.push({
        tipo: 'trazo', x: w.x - 0.1 * L, y: w.base + 0.2 * w.tamano, n: (w.ancho + 0.2 * L) * avance, g: 0.15 * w.tamano,
        color: TRAZO_COLOR, alfa: g,
        sombraPropia: { color: '#000000', alfa: TRAZO_SOMBRA_ALFA, desenfoque: TRAZO_SOMBRA_DESENFOQUE * L, abajo: TRAZO_SOMBRA_ABAJO * L }
      })
    }
    for (const v of m.palabras) piezas.push(texto(v, g))
    return piezas
  }
  if (estilo === 'caja') {
    // Una sola caja para los dos renglones, centrada en el renglón más largo.
    const izq = m.palabras.reduce((t, w) => Math.min(t, w.x), Infinity)
    const der = m.palabras.reduce((t, w) => Math.max(t, w.x + w.ancho), -Infinity)
    piezas.push({ tipo: 'caja', x: izq - CAJA_LADO * L, y: m.arriba - CAJA_ARRIBA * L, w: der - izq + 2 * CAJA_LADO * L, h: m.abajo - m.arriba + (CAJA_ARRIBA + CAJA_ABAJO) * L, radio: CAJA_RADIO * L, color: CAJA_COLOR, alfa: CAJA_ALFA * g })
    for (const w of m.palabras) piezas.push(texto(w, g))
    return piezas
  }
  if (estilo === 'editorial') {
    // Cada palabra aparece cuando se dice; las que faltan no se ven, pero su lugar ya está.
    for (const w of m.palabras) {
      const q = sujetar((ms - w.desdeMs) / APARECE_MS)
      if (q <= 0) continue
      const sube = (w.destacada ? SUBE_DESTACADA : SUBE) * L
      piezas.push(texto(w, g * q, w.base + (1 - frenar(q)) * sube))
    }
    return piezas
  }
  for (const w of m.palabras) piezas.push(texto(w, g))
  if (estilo !== 'palabra') return piezas
  // LA PASTILLA de Palabra: sobre la última palabra que empezó a decirse -contando 50 ms antes-.
  let k = -1
  for (let j = 0; j < m.palabras.length; j++) if (ms >= m.palabras[j].desdeMs - PASTILLA_ANTES_MS) k = j
  if (k < 0) return piezas
  const w = m.palabras[k]
  const avance = sujetar((ms - (w.desdeMs - PASTILLA_ANTES_MS)) / PASTILLA_MS)
  const destino = rectPastilla(w, L)
  let r = destino
  let alfa = 1
  if (k === 0 || m.palabras[k - 1].renglon !== w.renglon) {
    // Al cambiar de renglón -o en la primera palabra- no viaja: aparece en 110 ms.
    alfa = avance
  } else {
    const desde = rectPastilla(m.palabras[k - 1], L)
    const e = frenar(avance)
    r = { x: desde.x + (destino.x - desde.x) * e, y: desde.y + (destino.y - desde.y) * e, w: desde.w + (destino.w - desde.w) * e, h: desde.h + (destino.h - desde.h) * e }
  }
  if (alfa <= 0) return piezas
  const radio = PASTILLA_RADIO * L
  piezas.push({ tipo: 'caja', x: r.x, y: r.y, w: r.w, h: r.h, radio, color: PASTILLA_COLOR, alfa: g * alfa })
  // El color de la letra cambia justo donde la tapa la pastilla: la letra oscura, recortada a la pastilla.
  for (const v of m.palabras) {
    if (v.renglon !== w.renglon || v.x > r.x + r.w || v.x + v.ancho < r.x) continue
    piezas.push({ tipo: 'texto', texto: v.texto, x: v.x, y: v.base, fuente: v.fuente, tamano: v.tamano, color: PASTILLA_LETRA, alfa: g * alfa, sombra: false, recorte: { ...r, radio } })
  }
  return piezas
}

// La clave de lo que se ve: si no cambió, no se vuelve a dibujar -en Java, se devuelve el mismo Bitmap-. Las
// posiciones a la décima de píxel y la transparencia en pasos de 1/255, lo que se alcanza a ver.
// -estilos y filtros, parte 2- Con el tamaño de la letra -Impacto crece-, la línea de Trazo y el resplandor de Luz.
// Antes:
// return piezas.map((x) => x.tipo === 'caja'
//   ? `c${n(x.x)},${n(x.y)},${n(x.w)},${n(x.h)},${a(x.alfa)}`
//   : `t${x.texto}|${n(x.x)},${n(x.y)},${x.color},${a(x.alfa)}${x.recorte ? `|${n(x.recorte.x)},${n(x.recorte.w)}` : ''}`).join(';')
export function claveDePiezas(piezas: Pieza[]): string {
  const n = (v: number) => Math.round(v * 10)
  const a = (v: number) => Math.round(v * 255)
  return piezas.map((x) => x.tipo === 'caja'
    ? `c${n(x.x)},${n(x.y)},${n(x.w)},${n(x.h)},${a(x.alfa)}`
    : x.tipo === 'trazo'
    ? `l${n(x.x)},${n(x.y)},${n(x.n)},${n(x.g)},${a(x.alfa)}`
    : `t${x.texto}|${n(x.x)},${n(x.y)},${n(x.tamano)},${x.color},${a(x.alfa)}${x.recorte ? `|${n(x.recorte.x)},${n(x.recorte.w)}` : ''}${x.sombraPropia ? '|r' : ''}`).join(';')
}

// -parte 2- La línea de Trazo, con T = tamaño de la letra y g = 0,15 T: cuatro curvas cuadráticas, como en el
// encargo. Recibe quien dibuja -quadraticCurveTo del canvas; Path.quadTo en Java-.
export function caminoDeTrazo(
  x: number, y: number, n: number, g: number,
  mover: (x: number, y: number) => void,
  curva: (cx: number, cy: number, x: number, y: number) => void
): void {
  mover(x, y + 0.35 * g)
  curva(x + 0.45 * n, y - 0.55 * g, x + n, y - 0.1 * g)
  curva(x + n + 0.5 * g, y + 0.25 * g, x + n - 0.2 * g, y + 0.5 * g)
  curva(x + 0.5 * n, y + 0.35 * g, x + 0.2 * g, y + 0.95 * g)
  curva(x - 0.4 * g, y + 0.7 * g, x, y + 0.35 * g)
}

// Un color #RRGGBB con su alfa, para shadowColor.
function rgba(hex: string, alfa: number): string {
  const v = parseInt(hex.slice(1), 16)
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${alfa})`
}

// El rectángulo redondeado como camino, sin roundRect -que el WebView 81 no tiene-.
export function caminoRedondeado(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.lineTo(x + w - rr, y)
  ctx.arcTo(x + w, y, x + w, y + rr, rr)
  ctx.lineTo(x + w, y + h - rr)
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr)
  ctx.lineTo(x + rr, y + h)
  ctx.arcTo(x, y + h, x, y + h - rr, rr)
  ctx.lineTo(x, y + rr)
  ctx.arcTo(x, y, x + rr, y, rr)
  ctx.closePath()
}

// Pinta las piezas en un canvas. escala: los píxeles del canvas por cada píxel de la maqueta -el devicePixelRatio
// del visor-. Las sombras del canvas no siguen la transformación: su desenfoque y su corrimiento van por escala.
export function pintarPiezas(ctx: CanvasRenderingContext2D, piezas: Pieza[], sombra: Sombra | null, escala: number): void {
  for (const x of piezas) {
    ctx.save()
    ctx.globalAlpha = x.alfa
    if (x.tipo === 'caja') {
      caminoRedondeado(ctx, x.x, x.y, x.w, x.h, x.radio)
      ctx.fillStyle = x.color
      ctx.fill()
    } else if (x.tipo === 'trazo') {
      // -parte 2- La línea de Trazo: un camino relleno con su sombra.
      ctx.beginPath()
      caminoDeTrazo(x.x, x.y, x.n, x.g, (a, b) => ctx.moveTo(a, b), (a, b, c, d) => ctx.quadraticCurveTo(a, b, c, d))
      ctx.closePath()
      ctx.fillStyle = x.color
      ctx.shadowColor = rgba(x.sombraPropia.color, x.sombraPropia.alfa)
      ctx.shadowBlur = x.sombraPropia.desenfoque * escala
      ctx.shadowOffsetX = 0
      ctx.shadowOffsetY = x.sombraPropia.abajo * escala
      ctx.fill()
    } else {
      if (x.recorte) {
        caminoRedondeado(ctx, x.recorte.x, x.recorte.y, x.recorte.w, x.recorte.h, x.recorte.radio)
        ctx.clip()
      }
      ctx.font = fuenteCss(x.fuente, x.tamano)
      ctx.textBaseline = 'alphabetic'
      ctx.textAlign = 'left'
      ctx.fillStyle = x.color
      if (x.sombraPropia) {
        // -parte 2- El resplandor de Luz.
        ctx.shadowColor = rgba(x.sombraPropia.color, x.sombraPropia.alfa)
        ctx.shadowBlur = x.sombraPropia.desenfoque * escala
        ctx.shadowOffsetX = 0
        ctx.shadowOffsetY = x.sombraPropia.abajo * escala
      } else if (x.sombra && sombra) {
        ctx.shadowColor = `rgba(0, 0, 0, ${sombra.alfa})`
        ctx.shadowBlur = sombra.desenfoque * escala
        ctx.shadowOffsetX = 0
        ctx.shadowOffsetY = sombra.abajo * escala
      }
      ctx.fillText(x.texto, x.x, x.y)
    }
    ctx.restore()
  }
}
