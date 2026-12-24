import leven from 'leven'
import { leerCorpus } from './repetidor'
// -G6- Antes: import { tokenizarGuion } from './seguidor' -el seguidor viejo salió; los tokens viven aparte-
import { tokenizarGuion } from './tokensGuion'
// -subtítulos y color, 24-12-2026, parte 1- La línea «# desfase de la camara (ms)» de la cabecera.
import { desfaseDelRegistro } from './desfaseCamara'

// LOS SUBTITULOS DE UNA TOMA, ARMADOS CON EL GUION Y EL RELOJ DEL RECONOCEDOR.
// 24-09-2026.
//
// El TEXTO sale del guion, que esta bien escrito. El RELOJ sale de lo que oyo
// Vosk: el registro de la toma -<id>.motor.txt, tomaVideo.ts- guarda cada
// palabra de las frases cerradas con su comienzo y su fin, en milisegundos
// desde que empezo el video -anotarPalabras en MotorNativo.ts-. Lo oido se
// calza con el guion palabra por palabra, asi que los errores del reconocedor
// no se ven: en la toma 008a7133 oyo "diga" por "dice" y "tamos" por
// "estamos", y el subtitulo dice lo que dice el guion.
//
// Medido en el PC con el prototipo -teleprom/02-lecturas/subtitulos/
// armar-srt.mjs-, sobre esa toma de 66 s: 156 de las 157 palabras leidas
// tomaron su hora de lo oido y 1 se repartio por letras. Javier vio el video
// quemado: "los subtitulos estan muy bien".
//
// Lo que se tomo de FiloStudio -subBlock en editor-largo-shorts.js-: la
// palabra que no tiene hora la toma repartida POR LETRAS entre sus vecinas, y
// los renglones van parejos. Alli el tiempo de CADA palabra era estimado,
// porque el .srt solo traia el de la frase; aca es real.
//
// LA ULTIMA FRASE. Se reviso el 24-09-2026 si al cortar la toma se perdian las
// ultimas palabras: el registro se escribe al cortar el video y el motor se
// detiene despues -handleStop en App.tsx-, asi que lo que el reconocedor
// cierra al detenerse no llega al registro. En las 27 tomas guardadas no quedo
// NINGUNA palabra oida despues de la ultima frase cerrada: la pausa antes de
// apretar el boton la cierra. Si alguien corta hablando, esas palabras toman
// la hora del seguidor -el calce- y no se pierden. No se toco el orden del corte.

// DÓNDE VA EL SUBTÍTULO -tarea 87, 04-10-2026, decidido por Javier-. UNA sola posición para todo:
// el borde de abajo del bloque -la caja del último renglón- queda a 1/6 del alto de la IMAGEN,
// contado desde abajo, igual en vertical y en horizontal. La usan el visor -CapaSubtitulos, en
// SubtitulosVisor.tsx- y, del lado nativo, la MISMA cifra está en UbicacionSubtitulos.java
// -MARGEN_ABAJO-, que usa CapaDeSubtitulos.java para el archivo guardado: si se cambia una, se
// cambia la otra. Antes: un octavo -0,125, "160 sobre 1280" del prototipo-, escrito a mano en los
// dos lados.
// -subtítulos y color, 24-12-2026, parte 2- En horizontal sigue en 1/6 desde abajo -5/6 desde arriba-; en vertical
// el subtítulo termina a 0,79 del alto. La cuenta de las dos está en dibujoSubtitulo.ts -finDelSubtitulo- y en
// UbicacionSubtitulos.fin de Java. Esta constante queda con su nombre para lo que la cita: es la de horizontal.
export const MARGEN_ABAJO_SUBTITULOS = 1 / 6

export type PalabraSubtitulo = {
  texto: string      // como esta en el guion, con su puntuacion
  desdeMs: number
  hastaMs: number
}

export type Subtitulo = {
  desdeMs: number
  hastaMs: number
  renglones: PalabraSubtitulo[][]   // uno o dos
  // -subtítulos y color, 24-12-2026, parte 2- La palabra que Editorial destaca, contada de corrido en los dos
  // renglones desde 0 -palabraDestacada, abajo-. Sin ella, ninguna. Los demás estilos no la usan.
  // -estilos y filtros, parte 2- Impacto la pinta y Trazo la subraya.
  destacada?: number
}

// Renglones de hasta 32 letras, dos como maximo. Una frase de 57 letras
// cortada de a 32 da tres renglones: por eso "no cabe" se decide armando los
// renglones, no contando letras.
// -tarea 87, subtítulos en horizontal, 04-10-2026, pedido de Javier- El largo del renglón depende de
// la forma del cuadro -la imagen vista derecha-: 32 letras en vertical, como siempre, y 47 en
// horizontal, que con la letra medida contra el lado corto ocupan lo mismo del ancho. UNA constante,
// la misma de UbicacionSubtitulos.java -LETRAS_VERTICAL y LETRAS_HORIZONTAL-: si se cambia una, se
// cambia la otra. Cuadrado cuenta como vertical. Antes: MAX_LETRAS_RENGLON = 32, para todo.
// -subtítulos y color, 24-12-2026, parte 2- Renglones de hasta 18 letras en vertical y 30 en horizontal, dos como
// máximo, para los estilos nuevos de letra más grande. Las mismas cifras en UbicacionSubtitulos.java.
// Antes: export const LETRAS_POR_RENGLON: Readonly<Record<FormaCuadro, number>> = { vertical: 32, horizontal: 47 }
export type FormaCuadro = 'vertical' | 'horizontal'
export const LETRAS_POR_RENGLON: Readonly<Record<FormaCuadro, number>> = { vertical: 18, horizontal: 30 }
// La de la vertical, con su nombre de siempre.
export const MAX_LETRAS_RENGLON = LETRAS_POR_RENGLON.vertical
export function formaDelCuadro(ancho: number, alto: number): FormaCuadro {
  return ancho > alto ? 'horizontal' : 'vertical'
}
export function letrasPorRenglon(forma: FormaCuadro | 'cuadrada' | null | undefined): number {
  return forma === 'horizontal' ? LETRAS_POR_RENGLON.horizontal : LETRAS_POR_RENGLON.vertical
}
// LA LETRA, contra el LADO CORTO del cuadro -mismo pedido-: 1/32 de 1920 en una imagen de 1080 de
// lado corto, o sea 60 px en 1080 y 40 en 720, en las dos orientaciones. En la vertical de 9:16 es la
// letra de siempre -1/32 del alto, la del prototipo, 40 sobre 1280-. La misma cuenta que
// UbicacionSubtitulos.letra en Java. Antes: alto / 32, que en horizontal daba 33,75 en 1080.
// -04-10-2026, aprobado por Javier- El MENOR entre lado corto / 18 y lado largo / 32: en 16:9 los dos
// dan lo mismo -60 en 1920×1080 y en 1080×1920- y ninguna vertical cambia -un 480×640 sigue en 20,
// lado largo / 32, como antes; con solo el lado corto daba 26,7-. Antes: lado corto / 18 a secas.
export const LADO_CORTO_EN_LETRAS = 18
export const LADO_LARGO_EN_LETRAS = 32
export function letraSubtitulo(ancho: number, alto: number): number {
  return Math.min(Math.min(ancho, alto) / LADO_CORTO_EN_LETRAS, Math.max(ancho, alto) / LADO_LARGO_EN_LETRAS)
}
// EL AJUSTE DEL RENGLÓN ANCHO -04-10-2026, aprobado por Javier-: si el renglón más ancho del subtítulo,
// medido a la letra "letra", pasa del 88 % del ancho de la imagen, se achica la letra de todo ese
// subtítulo en la misma proporción. La misma cuenta que UbicacionSubtitulos.letraQueCabe del archivo:
// así el visor muestra lo mismo que se guarda.
export const ANCHO_UTIL_SUBTITULOS = 0.88
export function letraQueCabe(letra: number, masAncho: number, ancho: number): number {
  const util = ancho * ANCHO_UTIL_SUBTITULOS
  return masAncho > util ? (letra * util) / masAncho : letra
}
// Una pausa de la voz de mas de esto corta el subtitulo aunque la oracion siga.
export const PAUSA_QUE_CORTA_MS = 450
export const MAX_MS_SUBTITULO = 5000
// Cuanto se queda en pantalla despues de su ultima palabra, si el siguiente
// no llego antes.
export const SE_QUEDA_MS = 600
// El seguidor anota a que palabra llego cuando la reconoce, no cuando se dijo:
// va unos 0,3 s atras de la voz -medido el 24-09-2026-. Solo se usa para las
// palabras que no tienen hora propia.
export const ATRASO_DEL_CALCE_MS = 300

// Un subtitulo no termina en "de la" o "que": esas palabras pasan al siguiente,
// con la que las completa.
// EL INGLES -27-09-2026, docs/ingles.txt-: lo mismo con "the", "of", "to"... Van en la misma
// lista y no en una por idioma: no se pisan -"a" ata en los dos- y asi un subtitulo no
// necesita saber el idioma del guion. Se comparan despues de norm(): sin apostrofo -"i'm"
// queda "im"-.
const ATADAS = new Set((
  'a al como con de del el en entre la las lo los mi mas o para pero por que se si sin su sus tan te tu un una y ya ' +
  'an the of to in on at by for with from into onto about as and or but nor so if than that this these those ' +
  'my your his her its our their im youre were theyre is are was be not no very just'
).split(' '))

// -portugues-voz, 2026-10-22- EL PORTUGUÉS, EN SU PROPIA LISTA. Se usa SOLO cuando el guion de la toma es pt -la línea
// «# idioma: pt» del registro-, sumada a la de arriba: "de", "que", "a", "para" también atan en
// portugués. No va en ATADAS porque "dos" o "da" cierran bien una frase en español -«los dos»-.
const ATADAS_PT = new Set((
  'os as e em com do da dos das na nos nas num numa pelo pela pelos pelas ao aos um uma meu minha seu sua'
).split(' '))

// -portugues-voz, 2026-10-22- El idioma del guion de la toma, de la línea «# idioma:» de la cabecera -App.tsx la escribe
// en cabeceraMotor, que va en el .palabras.txt y en el .motor.txt-. Una toma de antes sin esa línea
// da undefined y se arma como siempre.
function idiomaDelRegistro(registro: string): string | undefined {
  const m = registro.match(/^# idioma:\s*(\S+)/m)
  return m ? m[1] : undefined
}

function atadasDe(idioma: string | undefined): Set<string> {
  return idioma === 'pt' ? new Set([...ATADAS, ...ATADAS_PT]) : ATADAS
}

function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]/g, '')
}

function parecido(a: string, b: string): number {
  if (a === b) return 1
  if (!a || !b) return 0
  return 1 - leven(a, b) / Math.max(a.length, b.length)
}

type Oida = { w: string; a: number; b: number }
type Calce = { ms: number; token: number }

// -subtítulos y color, 24-12-2026, parte 1- Las horas del registro llevan el cero del PEDIDO de grabar; el video
// empieza d ms después -la línea «# desfase de la camara (ms)», desfaseCamara.ts-. Se resta aquí, al leer: las
// filas del registro quedan como están, y una toma de antes, sin la línea, da d = 0 y se arma como siempre.
function leerOidasYCalces(registro: string): { oidas: Oida[]; calces: Calce[] } {
  const oidas: Oida[] = []
  const calces: Calce[] = []
  const d = desfaseDelRegistro(registro)
  for (const linea of registro.split(/\r?\n/)) {
    if (linea.startsWith('#')) continue
    const c = linea.split('\t')
    if (c.length < 3) continue
    if (c[1] === 'palabras' && c[2].startsWith('FINAL')) {
      // Antes: for (const m of ...) oidas.push({ w: norm(m[1]), a: +m[2], b: +m[3] })
      for (const m of c[2].matchAll(/(\S+)@(-?\d+)-(-?\d+)/g)) oidas.push({ w: norm(m[1]), a: +m[2] - d, b: +m[3] - d })
    } else if (c[1] === 'calce') {
      // "token N: ..." = el seguidor llego hasta la palabra N, contando desde 0.
      const m = c[2].match(/^token (\d+):/)
      // Antes: if (m) calces.push({ ms: +c[0], token: +m[1] })
      if (m) calces.push({ ms: +c[0] - d, token: +m[1] })
    }
  }
  return { oidas, calces }
}

// forma: la del cuadro de la toma, que decide el largo del renglón -sin dato, vertical-.
// -tarea 88, 04-10-2026, refactor sin cambio de conducta- El armado de las palabras con hora pasó a
// armarPalabras, y esto es cortarEnSubtitulos(armarPalabras(...)). Así subtitulosConCortes -abajo-
// parte de las mismas palabras. Antes el cuerpo de armarPalabras estaba aquí y terminaba en
// return cortarEnSubtitulos(palabras, maxLetras).
export function armarSubtitulos(registro: string, forma: FormaCuadro | 'cuadrada' | null = 'vertical'): Subtitulo[] {
  // -portugues-voz, 2026-10-22- Con las palabras que atan en el idioma del guion. Antes:
  //   return cortarEnSubtitulos(armarPalabras(registro), letrasPorRenglon(forma))
  return cortarEnSubtitulos(armarPalabras(registro), letrasPorRenglon(forma), [], atadasDe(idiomaDelRegistro(registro)))
}

// LAS PALABRAS DEL GUION CON SU HORA, en el reloj del video -tarea 88: era el cuerpo de armarSubtitulos-.
export function armarPalabras(registro: string): PalabraSubtitulo[] {
  const corpus = leerCorpus(registro)
  if (!corpus.guion.trim()) return []
  // Las acotaciones entre corchetes no se dicen -B9- y no van al subtitulo.
  // -portugues-voz, 2026-10-22- Con el idioma del guion de la toma. Antes: const todos = tokenizarGuion(corpus.guion)
  const todos = tokenizarGuion(corpus.guion, idiomaDelRegistro(registro))
  const tokens = todos
    .filter((t) => !t.esAcotacion)
    .map((t) => ({ abs: t.tokenAbsoluto, n: norm(t.palabra), texto: corpus.guion.substring(t.desdeChar, t.hastaChar) }))
    .filter((t) => t.n)
  if (!tokens.length) return []

  const { oidas, calces } = leerOidasYCalces(registro)
  const ultimoCalce = calces.reduce((m, c) => Math.max(m, c.token), -1)
  const G = Math.min(tokens.length, Math.max(ultimoCalce + 6, oidas.length + 20))
  const O = oidas.length

  // Calzar lo oido con el guion: programacion dinamica. Calzar vale segun el
  // parecido; saltarse una palabra -del guion o de lo oido- cuesta. Se puede
  // terminar en cualquier punto del guion: nadie lee el guion entero siempre.
  const SALTO = -0.4
  const S: Float64Array[] = Array.from({ length: O + 1 }, () => new Float64Array(G + 1))
  const P: Int8Array[] = Array.from({ length: O + 1 }, () => new Int8Array(G + 1))
  for (let i = 1; i <= O; i++) { S[i][0] = S[i - 1][0] + SALTO; P[i][0] = 1 }
  for (let j = 1; j <= G; j++) { S[0][j] = S[0][j - 1] + SALTO; P[0][j] = 2 }
  for (let i = 1; i <= O; i++) {
    for (let j = 1; j <= G; j++) {
      const p = parecido(oidas[i - 1].w, tokens[j - 1].n)
      const diag = S[i - 1][j - 1] + (p >= 0.6 ? p : -0.8)
      const arriba = S[i - 1][j] + SALTO
      const izq = S[i][j - 1] + SALTO
      if (diag >= arriba && diag >= izq) { S[i][j] = diag; P[i][j] = 0 }
      else if (arriba >= izq) { S[i][j] = arriba; P[i][j] = 1 }
      else { S[i][j] = izq; P[i][j] = 2 }
    }
  }
  let fin = 0
  if (O > 0) {
    fin = 1
    for (let j = 1; j <= G; j++) if (S[O][j] > S[O][fin]) fin = j
  }

  const tiempo: Array<{ a: number | null; b: number } | null> = new Array(tokens.length).fill(null)
  {
    let i = O
    let j = fin
    while (i > 0 && j > 0) {
      if (P[i][j] === 0) {
        if (parecido(oidas[i - 1].w, tokens[j - 1].n) >= 0.6) tiempo[j - 1] = { a: oidas[i - 1].a, b: oidas[i - 1].b }
        i--; j--
      } else if (P[i][j] === 1) i--
      else j--
    }
  }

  // Lo que se dijo despues de la ultima frase cerrada no tiene hora propia: se
  // usa la del seguidor, menos su atraso.
  const finUltimaOida = O ? oidas[O - 1].b : -Infinity
  for (const c of calces) {
    if (c.ms <= finUltimaOida) continue
    const k = tokens.findIndex((t) => t.abs >= c.token)
    const idx = k < 0 ? tokens.length - 1 : (tokens[k].abs === c.token ? k : k - 1)
    if (idx < 0 || idx < fin - 1) continue
    if (tiempo[idx] === null) tiempo[idx] = { a: null, b: c.ms - ATRASO_DEL_CALCE_MS }
    fin = Math.max(fin, idx + 1)
  }
  if (fin === 0) return []

  // Las palabras sin hora de comienzo se reparten POR LETRAS entre las vecinas.
  const hora: Array<{ a: number; b: number }> = new Array(fin)
  {
    let k = 0
    while (k < fin) {
      const t = tiempo[k]
      if (t && t.a !== null) { hora[k] = { a: t.a, b: t.b }; k++; continue }
      let m = k
      while (m < fin && !(tiempo[m] && tiempo[m]!.a !== null)) m++
      const siguiente = m < fin ? tiempo[m]! : null
      const desde = k > 0 ? hora[k - 1].b : (siguiente ? (siguiente.a as number) - 400 * (m - k) : 0)
      let hasta = siguiente ? (siguiente.a as number) : (tiempo[m - 1]?.b ?? desde + 400 * (m - k))
      if (hasta <= desde) hasta = desde + 150 * (m - k)
      const pesos = tokens.slice(k, m).map((x) => Math.max(2, x.n.length))
      const total = pesos.reduce((s, x) => s + x, 0)
      let t0 = desde
      for (let q = k; q < m; q++) {
        const d = ((hasta - desde) * pesos[q - k]) / total
        hora[q] = { a: t0, b: t0 + d }
        t0 += d
      }
      k = m
    }
  }

  const palabras: PalabraSubtitulo[] = []
  for (let k = 0; k < fin; k++) palabras.push({ texto: tokens[k].texto, desdeMs: hora[k].a, hastaMs: hora[k].b })

  // Antes: return cortarEnSubtitulos(palabras, maxLetras) -ahora lo hace armarSubtitulos-.
  return palabras
}

const largo = (ws: PalabraSubtitulo[]) => ws.reduce((s, x) => s + x.texto.length, 0) + Math.max(0, ws.length - 1)

// Renglones parejos, como armar(L) de FiloStudio: si la frase ocupa dos
// renglones, se busca el ancho mas chico que siga dando dos, para que no quede
// uno largo y uno cojo.
export function partirEnRenglones(ws: PalabraSubtitulo[], maxLetras: number = MAX_LETRAS_RENGLON): PalabraSubtitulo[][] {
  const armar = (L: number) => {
    const ls: PalabraSubtitulo[][] = []
    let cur: PalabraSubtitulo[] = []
    for (const w of ws) {
      if (cur.length && largo([...cur, w]) > L) { ls.push(cur); cur = [] }
      cur.push(w)
    }
    if (cur.length) ls.push(cur)
    return ls
  }
  // Antes: armar(MAX_LETRAS_RENGLON) y L < MAX_LETRAS_RENGLON.
  let ls = armar(maxLetras)
  if (ls.length > 1) {
    for (let L = Math.ceil(largo(ws) / ls.length); L < maxLetras; L++) {
      const t = armar(L)
      if (t.length === ls.length) { ls = t; break }
    }
  }
  return ls
}

// -tarea 88- uniones: dónde quedan, en el reloj de la SALIDA, las uniones de una toma con cortes. En una
// unión se corta SIEMPRE, como en un punto: "de la" no pasa al siguiente. Y ningún subtítulo dura más
// allá de la unión que sigue a su última palabra. Sin uniones, todo igual que antes.
// -portugues-voz, 2026-10-22- atadas: las palabras que no cierran un subtítulo, según el idioma -atadasDe-. Antes:
// function cortarEnSubtitulos(palabras: PalabraSubtitulo[], maxLetras: number = MAX_LETRAS_RENGLON, uniones: number[] = []): Subtitulo[] {
function cortarEnSubtitulos(palabras: PalabraSubtitulo[], maxLetras: number = MAX_LETRAS_RENGLON, uniones: number[] = [], atadas: Set<string> = ATADAS): Subtitulo[] {
  const grupos: PalabraSubtitulo[][] = []
  let actual: PalabraSubtitulo[] = []
  for (const x of palabras) {
    if (actual.length) {
      const prev = actual[actual.length - 1]
      const pausa = x.desdeMs - prev.hastaMs
      const cruzaUnion = uniones.some((u) => prev.hastaMs <= u && u <= x.desdeMs)
      // Antes: const cierra = /[.?!:;…]$/.test(prev.texto). Una unión cierra como un punto.
      const cierra = /[.?!:;…]$/.test(prev.texto) || cruzaUnion
      const coma = /[,—–)]$/.test(prev.texto)
      const noCabe = partirEnRenglones([...actual, x], maxLetras).length > 2
      const muyLargo = x.hastaMs - actual[0].desdeMs > MAX_MS_SUBTITULO
      if (cierra || pausa > PAUSA_QUE_CORTA_MS || noCabe || muyLargo || (coma && largo(actual) > maxLetras)) {
        // En un punto o en una pausa real manda la voz; solo cuando se corta por
        // espacio o por tiempo, "de la" pasa al subtitulo siguiente.
        const pasan: PalabraSubtitulo[] = []
        if (!cierra && pausa <= PAUSA_QUE_CORTA_MS) {
          // -portugues-voz, 2026-10-22- Antes: ... && ATADAS.has(norm(actual[actual.length - 1].texto))) ...
          while (actual.length > 2 && pasan.length < 2 && atadas.has(norm(actual[actual.length - 1].texto))) pasan.unshift(actual.pop()!)
        }
        grupos.push(actual)
        actual = pasan
      }
    }
    actual.push(x)
  }
  if (actual.length) grupos.push(actual)

  return grupos.map((ws, q) => {
    const siguiente = q + 1 < grupos.length ? grupos[q + 1][0].desdeMs : Infinity
    const fin = ws[ws.length - 1].hastaMs
    // -tarea 88- La unión que viene después de su última palabra lo corta: no pasa al otro tramo.
    const union = uniones.filter((u) => u >= fin).reduce((m, u) => Math.min(m, u), Infinity)
    return {
      desdeMs: Math.max(0, ws[0].desdeMs),
      // Antes: Math.min(siguiente, ws[ws.length - 1].hastaMs + SE_QUEDA_MS).
      hastaMs: Math.min(siguiente, fin + SE_QUEDA_MS, union),
      renglones: partirEnRenglones(ws, maxLetras)
    }
  })
}

// LOS SUBTÍTULOS DE UNA TOMA CON CORTES -tarea 88, 04-10-2026, docs/tarea88.txt, 5.1-. Son los que se
// queman al guardar Y los que muestra el visor: lo que se ve es lo que queda. Los cortes vienen en el
// reloj del archivo -tramos.ts, tramosACortar-; los subtítulos salen en el de la SALIDA.
//   - La palabra cuyo MEDIO cae en un corte se va.
//   - La que pisa el borde de un corte se recorta a ese borde.
//   - Las uniones -cada corte llevado a la salida- cortan siempre.
// Sin cortes es exactamente armarSubtitulos. Respeta la forma del cuadro -32 o 47 letras, tarea 87-.
export function subtitulosConCortes(
  registro: string,
  forma: FormaCuadro | 'cuadrada' | null,
  cortes: Array<{ desdeMs: number; hastaMs: number }>
): Subtitulo[] {
  if (!cortes || cortes.length === 0) return armarSubtitulos(registro, forma)
  const ordenados = [...cortes].sort((a, b) => a.desdeMs - b.desdeMs)
  // Del archivo a la salida, para un instante que no cae dentro de un corte -o cae justo en su borde-.
  const menosAntes = (t: number) => t - ordenados.reduce((s, c) => s + (c.hastaMs <= t ? c.hastaMs - c.desdeMs : 0), 0)
  const quedan: PalabraSubtitulo[] = []
  for (const w of armarPalabras(registro)) {
    const medio = (w.desdeMs + w.hastaMs) / 2
    if (ordenados.some((c) => medio >= c.desdeMs && medio < c.hastaMs)) continue
    let d = w.desdeMs
    let h = w.hastaMs
    for (const c of ordenados) {
      if (c.hastaMs <= d || c.desdeMs >= h) continue
      if (medio < c.desdeMs) h = Math.min(h, c.desdeMs)
      else d = Math.max(d, c.hastaMs)
    }
    quedan.push({ texto: w.texto, desdeMs: menosAntes(d), hastaMs: menosAntes(h) })
  }
  const uniones = ordenados.map((c) => menosAntes(c.hastaMs))
  // -portugues-voz, 2026-10-22- Con las atadas del idioma. Antes: return cortarEnSubtitulos(quedan, letrasPorRenglon(forma), uniones)
  return cortarEnSubtitulos(quedan, letrasPorRenglon(forma), uniones, atadasDe(idiomaDelRegistro(registro)))
}

// LOS TRES ESTILOS, CERRADOS -Javier, 24-09-2026-: el amarillo del prototipo,
// uno rojo y uno formal, negro. Mas "no". Paquetes cerrados que se ven andando
// sobre la toma, no diez controles sueltos -como los paquetes de Canva y como
// el cajon Aa-.
// -subtítulos y color, 24-12-2026, parte 2- CUATRO ESTILOS NUEVOS: Limpio, Palabra, Caja y Editorial, más «No».
// Reemplazan a Amarillo, Rojo y Formal. Siguen siendo paquetes cerrados; cómo se dibuja cada uno, en
// dibujoSubtitulo.ts y DibujoSubtitulo.java. Antes:
// export type EstiloSubtitulo = 'no' | 'amarillo' | 'rojo' | 'formal'
// export const ESTILOS_SUBTITULO: Array<{ valor: EstiloSubtitulo; nombre: string }> = [
//   { valor: 'no', nombre: 'No' },
//   { valor: 'amarillo', nombre: 'Amarillo' },
//   { valor: 'rojo', nombre: 'Rojo' },
//   { valor: 'formal', nombre: 'Formal' }
// ]
// -estilos y filtros, 24-12-2026, parte 2- Tres más: Impacto, Luz y Trazo. Antes:
// export type EstiloSubtitulo = 'no' | 'limpio' | 'palabra' | 'caja' | 'editorial'
// export const ESTILOS_SUBTITULO: Array<{ valor: EstiloSubtitulo; nombre: string }> = [
//   { valor: 'no', nombre: 'No' },
//   { valor: 'limpio', nombre: 'Limpio' },
//   { valor: 'palabra', nombre: 'Palabra' },
//   { valor: 'caja', nombre: 'Caja' },
//   { valor: 'editorial', nombre: 'Editorial' }
// ]
export type EstiloSubtitulo = 'no' | 'limpio' | 'palabra' | 'caja' | 'editorial' | 'impacto' | 'luz' | 'trazo'
export const ESTILOS_SUBTITULO: Array<{ valor: EstiloSubtitulo; nombre: string }> = [
  { valor: 'no', nombre: 'No' },
  { valor: 'limpio', nombre: 'Limpio' },
  { valor: 'palabra', nombre: 'Palabra' },
  { valor: 'caja', nombre: 'Caja' },
  { valor: 'editorial', nombre: 'Editorial' },
  { valor: 'impacto', nombre: 'Impacto' },
  { valor: 'luz', nombre: 'Luz' },
  { valor: 'trazo', nombre: 'Trazo' }
]
export function esEstiloSubtitulo(v: unknown): v is EstiloSubtitulo {
  return typeof v === 'string' && ESTILOS_SUBTITULO.some((e) => e.valor === v)
}

// LA PALABRA QUE DESTACA EDITORIAL -parte 2-: una por subtítulo, la más larga que no esté en las atadas y tenga 5
// letras o más; si empatan, la última; si no hay, ninguna. Las letras se cuentan sin la puntuación. Las atadas son
// las del idioma del guion de la toma -atadasDe-. Devuelve su lugar contado de corrido en los renglones, o -1.
const LETRAS_DESTACADA = 5
export function palabraDestacada(textos: string[], idioma?: string): number {
  const atadas = atadasDe(idioma)
  let mejor = -1
  let largoMejor = 0
  textos.forEach((t, i) => {
    const letras = (t.match(/\p{L}/gu) || []).length
    if (letras < LETRAS_DESTACADA || atadas.has(norm(t))) return
    if (letras >= largoMejor) { mejor = i; largoMejor = letras }
  })
  return mejor
}

// Los subtítulos con su palabra destacada, según el idioma del registro. No cambia nada más.
export function conDestacadas(subs: Subtitulo[], registro: string): Subtitulo[] {
  const idioma = idiomaDelRegistro(registro)
  return subs.map((s) => {
    const k = palabraDestacada(s.renglones.flat().map((w) => w.texto), idioma)
    return k < 0 ? s : { ...s, destacada: k }
  })
}

// -estilos y filtros, 24-12-2026, parte 2- LOS TROZOS DE IMPACTO, tal como llegaron en trozosDeImpacto.ts -probada con
// tres tomas reales-. Se aplica después de conDestacadas, solo con el estilo Impacto, y la misma lista va al visor y
// a la receta -ReproductorGrabacion-. Los demás estilos reciben la de siempre.
// IMPACTO: cada subtítulo se parte en trozos de un renglón, de 1 a 3 palabras y hasta 14 letras contando espacios. Un
// trozo evita terminar en una palabra atada -«de», «la»-, evita durar menos de 350 ms y no sigue después de un signo.
// Dura hasta que empieza el siguiente; el último, hasta el fin del subtítulo. Va después de conDestacadas.
export const IMPACTO_PALABRAS = 3
export const IMPACTO_LETRAS = 14
export const IMPACTO_MINIMO_MS = 350
export function trozosDeImpacto(subs: Subtitulo[], registro: string): Subtitulo[] {
  const atadas = atadasDe(idiomaDelRegistro(registro))
  const salida: Subtitulo[] = []
  for (const s of subs) {
    // Lo que se dijo antes del primer cuadro queda con hora anterior a 0: no se ve en ningún estilo.
    if (s.hastaMs <= s.desdeMs) continue
    const ws = s.renglones.flat()
    const largo = (a: number, b: number) => ws.slice(a, b).reduce((t, w) => t + w.texto.length, 0) + (b - a - 1)
    const hasta = (b: number) => (b < ws.length ? Math.max(s.desdeMs, ws[b].desdeMs) : s.hastaMs)
    const desde = (a: number) => (a === 0 ? s.desdeMs : Math.max(s.desdeMs, ws[a].desdeMs))
    // Se busca la partición más barata del subtítulo entero.
    const costo = (a: number, b: number): number => {
      let c = 1
      if (b < ws.length && atadas.has(norm(ws[b - 1].texto))) c += 6
      const dura = hasta(b) - desde(a)
      if (dura <= 0) c += 1000
      else if (dura < IMPACTO_MINIMO_MS) c += 4
      for (let i = a; i < b - 1; i++) if (/[.,;:!?…]["'»”)]*$/.test(ws[i].texto)) c += 8
      return c
    }
    const mejor: number[] = [0]
    const previo: number[] = [0]
    for (let b = 1; b <= ws.length; b++) {
      mejor[b] = Infinity
      for (let a = Math.max(0, b - IMPACTO_PALABRAS); a < b; a++) {
        if (b - a > 1 && largo(a, b) > IMPACTO_LETRAS) continue
        const c = mejor[a] + costo(a, b)
        if (c < mejor[b]) { mejor[b] = c; previo[b] = a }
      }
    }
    const trozos: Subtitulo[] = []
    for (let b = ws.length; b > 0; b = previo[b]) {
      const a = previo[b]
      const k = s.destacada ?? -1
      trozos.unshift({ desdeMs: desde(a), hastaMs: hasta(b), renglones: [ws.slice(a, b)], ...(k >= a && k < b ? { destacada: k - a } : {}) })
    }
    salida.push(...trozos)
  }
  return salida
}

// -tomas-largas, 15-10-2026, decisión de Javier- Los subtítulos se eligen SOLO en el visor y cada toma
// parte en «No»: nadie lee ni escribe ya 'sigo_subtitulos_estilo'. Antes:
// // Se recuerda la ultima eleccion: el que siempre los quiere no toca nada. Es
// // una comodidad de este telefono, no un dato: si se pierde, vuelve a "no".
// // -tomas-largas, 15-10-2026- El visor ya no la lee ni la escribe -cada toma parte en «No»-; la leen y
// // escriben solo la ficha de LISTO y el panel de Ajustes, que la muestran.
// const CLAVE_ESTILO = 'sigo_subtitulos_estilo'
// export function estiloSubtituloGuardado(): EstiloSubtitulo {
//   try {
//     const v = localStorage.getItem(CLAVE_ESTILO)
//     if (v && ESTILOS_SUBTITULO.some((e) => e.valor === v)) return v as EstiloSubtitulo
//   } catch (e) {
//   }
//   return 'no'
// }
// export function guardarEstiloSubtitulo(estilo: EstiloSubtitulo): void {
//   try {
//     localStorage.setItem(CLAVE_ESTILO, estilo)
//   } catch (e) {
//   }
// }

// El subtitulo que corresponde a un instante del video, o null.
export function subtituloEn(subtitulos: Subtitulo[], ms: number): Subtitulo | null {
  for (const s of subtitulos) {
    if (ms < s.desdeMs) return null
    if (ms < s.hastaMs) return s
  }
  return null
}
