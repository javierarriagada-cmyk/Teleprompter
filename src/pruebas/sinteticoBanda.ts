// -motor-banda, 17-12-2026- LOS CASOS NUEVOS DE LA BANDA. Guiones sintéticos con citas largas dichas de memoria,
// improvisaciones, pausas, un estribillo y los bordes del guion. Cada caso dice qué tiene que hacer la pantalla y se
// mide con cualquier Param: el motor de hoy -PARAM- y las variantes de la banda.
//
// Por qué así: el 17-12 -moto, 1:47- el lector iba en el token 113 de un análisis y repitió de memoria las 28
// palabras del primer verso -antes decía 21: el verso de abajo tiene 28-; la pantalla volvió a 25. La cita de prueba del 15-12 era de unas 4 palabras: la
// pantalla no se movía y se dio por resuelto. Lo que movió la pantalla el 17-12 es que el análisis repite las
// palabras del verso que comenta -«la realidad», «guitarra», «farra»-: la relectura de ATRAS_MAX encuentra
// en cada tramo de 20 palabras alguna palabra del verso y se va encadenando hacia atrás hasta el verso. Aquí el
// texto entre la cita y su origen repite las palabras del pasaje citado, como un comentario.
//
// La voz: parciales que crecen palabra a palabra, latencia de 300 ms, un final cada 8 palabras y el volumen cada
// 100 ms -la de g3b-modelo.test.ts-, con el ritmo de cada caso y pausas donde el caso las pone.
import { crearModelo, leven, parecida, PARAM, type Modelo, type Param } from '../lib/modelo'

const LATENCIA = 300
const POR_FINAL = 8
// La pantalla de las pruebas -la de sinteticoSaltos.ts-: lo que se ve va 16 palabras arriba y 79 abajo.
const PANTALLA_ARRIBA = 16
const PANTALLA_ABAJO = 79
// 'alcanza': la pantalla tiene que llegar a 8 palabras o menos del lector en este plazo desde que se lee en el
// lugar nuevo. 6 s son 15 palabras a 400 ms: más que eso, el lector ya perdió el renglón.
const PLAZO_S = 6
// 'quieta' con una cita de lo que viene: mientras se cita y hasta 6 s después de volver, la pantalla puede irse
// adelante -no hay cómo saber que es una cita-; pasado eso, no más de 8 adelante del lector.
const GRACIA_MS = 6000

// Un generador con semilla: los guiones son siempre los mismos.
function azar(semilla: number): () => number {
  let x = semilla >>> 0
  return () => {
    x = (x + 0x6d2b79f5) >>> 0
    let t = x
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Palabras frecuentes de cualquier texto en castellano, y palabras de contenido que se repiten en un análisis.
const FUNCION = ['la', 'de', 'que', 'el', 'en', 'y', 'a', 'los', 'se', 'del', 'las', 'un', 'por', 'con', 'no', 'una', 'su', 'para', 'es', 'al', 'lo', 'como', 'mas', 'pero', 'sus', 'le', 'ya', 'o', 'fue', 'este', 'mi', 'me', 'hay', 'tan', 'muy', 'sin', 'sobre', 'entre', 'cuando', 'donde']
const CONTENIDO = ['tiempo', 'vida', 'casa', 'noche', 'camino', 'mundo', 'tierra', 'canto', 'voz', 'agua', 'hombre', 'pueblo', 'cielo', 'campo', 'muerte', 'amor', 'mano', 'dia', 'fuego', 'viento', 'nombre', 'verdad', 'sombra', 'luz', 'pena', 'fiesta', 'guitarra', 'cuerda', 'verso', 'llegada', 'tarde', 'realidad', 'pago', 'farra', 'memoria', 'sangre', 'piedra', 'rio', 'monte', 'raiz']
// Palabras del verso del 17-12 que no están en las listas de arriba: también son comunes para el vocabulario raro.
const VERSO_COMUNES = ['apenas', 'templar', 'cuerdas', 'porque', 'medio']
const COMUNES = new Set([...FUNCION, ...CONTENIDO, ...VERSO_COMUNES])

// LAS RARAS. Antes eran seis letras armadas del índice -rara(k)- y no eran raras: de unas 394 distintas, unas 930
// parejas se diferenciaban en una letra, y el motor las toma por la misma palabra con E_PARECIDA -parecida en
// modelo.ts-. Ahora el vocabulario raro se arma una vez, con semilla: siete letras -consonante y vocal
// alternadas-, y una palabra entra solo si está a 3 cambios o más -leven del motor- de todas las que ya entraron y
// de cada palabra común -que tampoco es parecida para el motor-. Con 7 letras la regla del motor pide 1 cambio
// para «parecida»; a 3 no lo es. Tres tramos que no se mezclan: las del guion, las de los pasajes citados y las
// que el lector improvisa.
const N_GUION = 3000 // el guion de 14 mil palabras tiene unas 2.500 raras: ninguna se repite dentro de un guion
const N_PASAJE = 200
const N_SUELTA = 500 // una improvisación de 2 min son 300 palabras
const CERCA = 3 // a menos de 3 cambios, dos raras están «cerca»

// Lo que el motor cuenta como lo mismo o parecido -emisiones en modelo.ts, en castellano-.
export function seParecen(a: string, b: string): boolean {
  return a === b || (a.length >= 4 && b.length >= 4 && parecida(a, b))
}
function cerca(a: string, b: string): boolean {
  return seParecen(a, b) || leven(a, b) < CERCA
}
// Todo lo que queda de una palabra quitándole 0, 1 o 2 letras: si dos palabras están a 2 cambios o menos,
// comparten alguna de estas -así no se compara cada pareja-.
function borrados(w: string): string[] {
  const r = new Set([w])
  for (let i = 0; i < w.length; i++) {
    const a = w.slice(0, i) + w.slice(i + 1)
    r.add(a)
    for (let j = i; j < a.length; j++) r.add(a.slice(0, j) + a.slice(j + 1))
  }
  return [...r]
}
let VOCAB: string[] | null = null
function vocabulario(): string[] {
  if (VOCAB) return VOCAB
  const r = azar(20261217)
  const cons = 'bcdfgjklmnprstvz'
  const voc = 'aeiou'
  const indice = new Map<string, string[]>()
  const v: string[] = []
  const comunes = [...COMUNES]
  for (let intentos = 0; v.length < N_GUION + N_PASAJE + N_SUELTA; intentos++) {
    if (intentos > 2_000_000) throw new Error('vocabulario raro: no alcanzan las palabras')
    let w = ''
    for (let k = 0; k < 7; k++) w += k % 2 === 0 ? cons[Math.floor(r() * cons.length)] : voc[Math.floor(r() * voc.length)]
    const b = borrados(w)
    if (b.some((x) => (indice.get(x) ?? []).some((y) => cerca(w, y)))) continue
    if (comunes.some((c) => cerca(w, c))) continue
    v.push(w)
    for (const x of b) {
      const l = indice.get(x)
      if (l) l.push(w)
      else indice.set(x, [w])
    }
  }
  VOCAB = v
  return v
}
// j: la rara número j de cada tramo -da la vuelta al llegar al tamaño del tramo-.
function raraGuion(j: number): string {
  return vocabulario()[j % N_GUION]
}
function raraPasaje(j: number): string {
  return vocabulario()[N_GUION + (j % N_PASAJE)]
}
function raraSuelta(j: number): string {
  return vocabulario()[N_GUION + N_PASAJE + (j % N_SUELTA)]
}
// Lo que el lector dice y no está en el guion -improvisa-: palabras frecuentes y otras que el guion no tiene.
// Antes: `xu${rara(k + 90000)}`, que podía quedar a 2 letras de una rara del guion.
function suelta(k: number, r: () => number): string {
  return r() < 0.5 ? FUNCION[Math.floor(r() * FUNCION.length)] : raraSuelta(k)
}

// LA REVISIÓN DEL VOCABULARIO: todas las palabras de todos los casos -guion y lo dicho- que no son comunes.
// cerca: parejas de raras a menos de 3 cambios o que el motor toma por parecidas. deComun: raras cerca de una
// común. Las dos tienen que dar 0 -motor-banda.test.ts lo prueba-.
export function revisarVocabulario(casos: CasoBanda[]): { raras: number; cerca: number; deComun: number } {
  const raras = new Set<string>()
  for (const c of casos) {
    for (const w of c.palabras) if (!COMUNES.has(w)) raras.add(w)
    for (const x of c.lectura) if (typeof x === 'string' && !COMUNES.has(x)) raras.add(x)
  }
  const indice = new Map<string, string[]>()
  let nCerca = 0
  for (const w of raras) {
    const vistas = new Set<string>()
    const b = borrados(w)
    for (const x of b) for (const y of indice.get(x) ?? []) vistas.add(y)
    for (const y of vistas) if (cerca(w, y)) nCerca++
    for (const x of b) {
      const l = indice.get(x)
      if (l) l.push(w)
      else indice.set(x, [w])
    }
  }
  let deComun = 0
  for (const w of raras) if ([...COMUNES].some((c) => cerca(w, c))) deComun++
  return { raras: raras.size, cerca: nCerca, deComun }
}

export type Paso = number | string | { pausaMs: number }
export type EsperaBanda = 'quieta' | 'sigue' | 'dedo' | 'alcanza'
export type CasoBanda = {
  nombre: string
  grupo: string
  palabras: string[]
  inicio: number
  lectura: Paso[]
  msPalabra: number
  // quieta: la pantalla no se va más de 20 atrás ni más de 8 adelante del lector en todo el caso. sigue: la
  // pantalla llega a 8 palabras o menos del destino mientras se lee ahí. dedo: el destino queda para el dedo; la
  // pantalla no tiene que ir -y no tiene que irse a otra parte: tampoco más de 20 atrás del lector-. alcanza: como
  // sigue, pero con plazo -la pantalla a 8 palabras o menos del lector antes de PLAZO_S desde desdeIndice- y, si
  // hay volverA, solo cuenta mientras el lector va más de 8 palabras detrás de volverA. En todas, antes de
  // desdeIndice la pantalla no se va más de 20 atrás ni más de 8 adelante.
  espera: EsperaBanda
  destino?: number
  desdeIndice?: number
  // los pasos de la lectura -índices, desde y hasta- que se dicen de memoria: no cambian el lugar del lector
  citaDicha?: [number, number]
  // quieta con gracia: desde la primera palabra de la cita hasta graciaMs después de la primera palabra dicha
  // después de ella, lo que la pantalla se adelanta no cuenta para peorAdelante -queda en peorAdelanteCita-
  graciaMs?: number
  // alcanza en una vuelta atrás: dónde estaba el lector antes de volver
  volverA?: number
  // además, al terminar el caso la pantalla tiene que estar en este token o más allá
  alFinal?: number
}

// Un guion de n palabras: la mitad frecuentes, un tercio de contenido, el resto raras.
export function guionBase(n: number, semilla: number): string[] {
  const r = azar(semilla)
  const p: string[] = []
  // la rara número j del guion, corrida según la semilla: dentro de un guion ninguna se repite. Antes: rara(k + semilla * 7)
  let j = semilla * 7
  for (let k = 0; k < n; k++) {
    const x = r()
    p.push(x < 0.5 ? FUNCION[Math.floor(r() * FUNCION.length)] : x < 0.82 ? CONTENIDO[Math.floor(r() * CONTENIDO.length)] : raraGuion(j++))
  }
  return p
}

// Un pasaje para citar: 'comunes' -frecuentes y de contenido, como «la tarde de mi llegada al pago»- o 'unicas'
// -una de cada tres, rara: del tramo de los pasajes, que no está en ningún guion ni se parece a nada de él-.
function pasaje(largo: number, tipo: 'comunes' | 'unicas', semilla: number): string[] {
  const r = azar(semilla)
  const p: string[] = []
  for (let k = 0; k < largo; k++) {
    if (tipo === 'unicas' && k % 3 === 1) p.push(raraPasaje(semilla * 61 + k))
    else p.push(k % 2 === 0 ? FUNCION[Math.floor(r() * FUNCION.length)] : CONTENIDO[Math.floor(r() * CONTENIDO.length)])
  }
  return p
}

// El texto entre el pasaje y la cita lo comenta: cada 6 a 12 palabras repite una palabra del pasaje -no frecuente-,
// como el análisis del 17-12 repetía «la realidad» o «guitarra».
function comentar(p: string[], desde: number, hasta: number, citado: string[], semilla: number) {
  const r = azar(semilla)
  const llenas = citado.filter((w) => !FUNCION.includes(w))
  if (!llenas.length) return
  for (let k = desde + 3; k < hasta; k += 6 + Math.floor(r() * 7)) p[k] = llenas[Math.floor(r() * llenas.length)]
}

function rango(a: number, b: number): number[] {
  const r: number[] = []
  for (let k = a; k < b; k++) r.push(k)
  return r
}

export function casosBanda(): CasoBanda[] {
  const casos: CasoBanda[] = []
  // 1. EL 17-12, reconstruido: un verso de 28 palabras al comienzo, un título, un análisis que repite sus palabras,
  // y el lector en el token 113 lo cita entero, con la voz real de esa toma: 400 ms por palabra, una pausa de
  // 1,5 s a la mitad -«las cuerdas de mi / guitarra»-. Prueba lo que pasó: la pantalla no puede irse a la cita.
  // Espera quieta -no más de 20 atrás ni 8 adelante del lector-; hoy falla.
  {
    const p = guionBase(400, 17)
    const verso = ['la', 'tarde', 'de', 'mi', 'llegada', 'al', 'pago', 'la', 'realidad', 'apenas', raraPasaje(1), 'templar', 'las', 'cuerdas', 'de', 'mi', 'guitarra', 'porque', 'en', 'medio', 'de', 'la', 'farra', 'no', 'hay', 'tiempo', 'a', raraPasaje(2)]
    verso.forEach((w, k) => (p[k] = w))
    comentar(p, 29, 113, verso, 171)
    const x = 113
    const lectura: Paso[] = [...rango(x - 30, x), ...rango(0, 16), { pausaMs: 1500 }, ...rango(16, 28), { pausaMs: 800 }, ...rango(x, x + 30)]
    casos.push({ nombre: '17-12: cita de memoria del primer verso -28 palabras- desde el token 113', grupo: '17-12', palabras: p, inicio: x - 30, lectura, msPalabra: 400, espera: 'quieta', citaDicha: [30, 59] })
  }
  // 2. CITAS LEJANAS de 10, 20, 30 y 50 palabras, de palabras comunes y con únicas, dichas con el motor seguro -leía
  // en orden- o dudando -antes improvisó 6 palabras-. El pasaje empieza 110 palabras atrás -como el 17-12- o 1.500
  // atrás, y el texto de en medio lo comenta. Después de la cita el lector sigue donde estaba. Prueba que una cita
  // de lejos no se lleva la pantalla; espera quieta.
  let semilla = 300
  for (const distancia of [110, 1500])
  for (const largo of [10, 20, 30, 50]) {
    for (const tipo of ['comunes', 'unicas'] as const) {
      for (const modo of ['seguro', 'dudando'] as const) {
        semilla++
        const p = guionBase(2400, semilla)
        const origen = 1800 - distancia
        const cita = pasaje(largo, tipo, semilla)
        cita.forEach((w, k) => (p[origen + k] = w))
        const x = 1800
        comentar(p, origen + largo, x - 40, cita, semilla + 5)
        const r = azar(semilla + 9)
        const lectura: Paso[] = [...rango(x - 40, x)]
        if (modo === 'dudando') for (let k = 0; k < 6; k++) lectura.push(suelta(semilla * 10 + k, r))
        const i0 = lectura.length
        lectura.push(...rango(origen, origen + largo), ...rango(x, x + 40))
        casos.push({ nombre: `cita lejana -${distancia} atrás- de ${largo} palabras ${tipo}, ${modo}`, grupo: 'citas lejanas', palabras: p, inicio: x - 40, lectura, msPalabra: 400, espera: 'quieta', citaDicha: [i0, i0 + largo - 1] })
      }
    }
  }
  // 3. LAS MISMAS CITAS DESDE CERCA. Cada caso dice dónde EMPIEZA y dónde TERMINA el pasaje citado, contado hacia
  // atrás desde donde va el lector -x-. Antes se nombraban solo por el comienzo -«25 atrás»- y un pasaje de 20 que
  // empieza 25 atrás va de x−25 a x−6: casi todo dentro de una banda de 20 atrás. Prueba que citar lo recién leído
  // no se lleva la pantalla; espera quieta. Con la banda 20 atrás, los pasajes que terminan a menos de 20 caen en
  // parte dentro del tramo: ahí es donde la banda no protege.
  const citaCercana = (empieza: number, largo: number, tipo: 'comunes' | 'unicas', semilla: number) => {
    const p = guionBase(1200, semilla)
    const x = 700
    const origen = x - empieza
    const cita = pasaje(largo, tipo, semilla)
    cita.forEach((w, k) => (p[origen + k] = w))
    // el lector leyó el pasaje al pasar -está en el guion-; lo que se mide es la cita, que no lo mueve
    const antes = Math.max(40, empieza + 10)
    const leido: Paso[] = [...rango(x - antes, x), ...rango(origen, origen + largo), ...rango(x, x + 40)]
    const termina = empieza - largo + 1
    casos.push({ nombre: `cita cercana de ${largo} palabras ${tipo}: de ${empieza} a ${termina} atrás`, grupo: 'citas cercanas', palabras: p, inicio: x - antes, lectura: leido, msPalabra: 400, espera: 'quieta', citaDicha: [antes, antes + largo - 1] })
  }
  for (const empieza of [25, 30, 40, 60]) for (const largo of [10, 20]) for (const tipo of ['comunes', 'unicas'] as const) citaCercana(empieza, largo, tipo, ++semilla)
  // 3b. CITAS CERCANAS ENTERAS FUERA DE LA BANDA: 20 palabras que van de 45 a 26 atrás -todo fuera de 20 atrás,
  // dentro de 30 o más- y de 65 a 46 atrás -fuera de 20 y de 30-. Espera quieta. Los casos nuevos del 17-12 toman
  // semillas desde 900, para que los de antes sigan con su misma semilla y sus mismas palabras comunes.
  let nueva = 900
  for (const empieza of [45, 65]) for (const tipo of ['comunes', 'unicas'] as const) citaCercana(empieza, 20, tipo, ++nueva)
  // 4. IMPROVISACIONES de 30 s y 2 min -palabras frecuentes y otras que el guion no tiene-, con vuelta al mismo
  // lugar, un párrafo adelante -50 palabras- y dos -120-. Ritmo de 400 ms por palabra.
  for (const durS of [30, 120]) {
    for (const [donde, salto] of [['al mismo lugar', 0], ['un párrafo adelante -50-', 50], ['dos párrafos adelante -120-', 120]] as const) {
      semilla++
      const p = guionBase(1500, semilla)
      const x = 600
      const r = azar(semilla)
      const lectura: Paso[] = [...rango(x - 40, x)]
      const n = Math.round((durS * 1000) / 400)
      for (let k = 0; k < n; k++) lectura.push(suelta(semilla * 1000 + k, r))
      const desdeIndice = lectura.length
      lectura.push(...rango(x + salto, x + salto + 40))
      casos.push({ nombre: `improvisa ${durS} s y vuelve ${donde}`, grupo: 'improvisaciones', palabras: p, inicio: x - 40, lectura, msPalabra: 400, espera: salto > 60 ? 'dedo' : 'sigue', destino: x + salto, desdeIndice })
    }
  }
  // 5. PERDERSE Y VOLVER SOLO: el reconocedor oye mal 1 de cada 2 palabras por 30 palabras; el lector va más rápido
  // que lo normal -200 ms por palabra-; una pausa de 60 s y retoma donde estaba; salta un párrafo adelante -40 y
  // 70- sin improvisar.
  {
    semilla++
    const p = guionBase(1200, semilla)
    const x = 500
    const r = azar(semilla)
    const lectura: Paso[] = [...rango(x - 30, x)]
    for (let k = 0; k < 30; k++) lectura.push(k % 2 ? suelta(semilla * 100 + k, r) : x + k)
    const desdeIndice = lectura.length
    lectura.push(...rango(x + 30, x + 70))
    casos.push({ nombre: 'oye mal la mitad de 30 palabras y sigue', grupo: 'perderse', palabras: p, inicio: x - 30, lectura, msPalabra: 400, espera: 'sigue', destino: x + 30, desdeIndice })
  }
  {
    semilla++
    const p = guionBase(1200, semilla)
    const x = 500
    const lectura: Paso[] = [...rango(x - 30, x + 120)]
    casos.push({ nombre: 'lee rápido -200 ms por palabra- 150 palabras', grupo: 'perderse', palabras: p, inicio: x - 30, lectura, msPalabra: 200, espera: 'sigue', destino: x + 110, desdeIndice: 140 })
  }
  {
    semilla++
    const p = guionBase(1200, semilla)
    const x = 500
    const lectura: Paso[] = [...rango(x - 30, x), { pausaMs: 60000 }]
    const desdeIndice = 31
    lectura.push(...rango(x, x + 40))
    casos.push({ nombre: 'pausa de 60 s y retoma donde estaba', grupo: 'perderse', palabras: p, inicio: x - 30, lectura, msPalabra: 400, espera: 'sigue', destino: x, desdeIndice })
  }
  for (const salto of [40, 70]) {
    semilla++
    const p = guionBase(1200, semilla)
    const x = 500
    const lectura: Paso[] = [...rango(x - 30, x)]
    const desdeIndice = lectura.length
    lectura.push(...rango(x + salto, x + salto + 40))
    casos.push({ nombre: `salta ${salto} palabras adelante leyendo`, grupo: 'perderse', palabras: p, inicio: x - 30, lectura, msPalabra: 400, espera: salto > 60 ? 'dedo' : 'sigue', destino: x + salto, desdeIndice })
  }
  // 6. EL ESTRIBILLO: 12 palabras que la letra repite tres veces. El lector lee en orden: la pantalla no se va a
  // otra vez del estribillo, ni adelante ni atrás. Espera quieta.
  // a) Repetido cada 36 palabras -de comienzo a comienzo-: la vez siguiente está a 36 adelante, DENTRO de una
  // banda de 40 o 60 adelante. Es el caso riesgoso: al leer la primera vez, la pantalla no salta a la segunda.
  {
    const sem = ++nueva
    const p = guionBase(800, sem)
    const est = pasaje(12, 'comunes', sem)
    for (const at of [300, 336, 372]) est.forEach((w, k) => (p[at + k] = w))
    casos.push({ nombre: 'estribillo cada 36 palabras, se lee la primera vez', grupo: 'estribillo', palabras: p, inicio: 260, lectura: rango(260, 330), msPalabra: 400, espera: 'quieta' })
    casos.push({ nombre: 'estribillo cada 36 palabras, se lee la segunda vez', grupo: 'estribillo', palabras: p, inicio: 310, lectura: rango(310, 366), msPalabra: 400, espera: 'quieta' })
  }
  // b) Repetido cada 72 palabras: la otra vez queda FUERA de una banda de 20 atrás y de 60 adelante -dentro de una
  // de 100 adelante-. Antes el comentario decía «a 60, dentro de la banda»: estaban a 72.
  {
    semilla++
    const p = guionBase(800, semilla)
    const est = pasaje(12, 'comunes', semilla)
    for (const at of [300, 372, 444]) est.forEach((w, k) => (p[at + k] = w))
    const lectura: Paso[] = [...rango(340, 420)]
    casos.push({ nombre: 'estribillo cada 72 palabras, se lee la segunda vez', grupo: 'estribillo', palabras: p, inicio: 340, lectura, msPalabra: 400, espera: 'quieta' })
    const lectura3: Paso[] = [...rango(400, 470)]
    casos.push({ nombre: 'estribillo cada 72 palabras, se lee la tercera vez', grupo: 'estribillo', palabras: p, inicio: 400, lectura: lectura3, msPalabra: 400, espera: 'quieta' })
  }
  // 7. LOS BORDES: el comienzo -el ancla en 0, la banda no tiene atrás-, el final -no tiene adelante-, un guion de
  // 40 palabras -más corto que la banda- y uno de 14 mil. Esperan sigue: la pantalla acompaña. El del final además
  // tiene que terminar en la última palabra -alFinal: al acabar, la pantalla en el token 599, el último-.
  {
    semilla++
    const p = guionBase(600, semilla)
    casos.push({ nombre: 'borde: lee desde la palabra 0', grupo: 'bordes', palabras: p, inicio: 0, lectura: rango(0, 60), msPalabra: 400, espera: 'sigue', destino: 50, desdeIndice: 50 })
    casos.push({ nombre: 'borde: lee hasta la última palabra', grupo: 'bordes', palabras: p, inicio: 540, lectura: rango(540, 600), msPalabra: 400, espera: 'sigue', destino: 595, desdeIndice: 55, alFinal: 599 })
    const corto = guionBase(40, semilla + 1)
    casos.push({ nombre: 'borde: guion de 40 palabras, entero', grupo: 'bordes', palabras: corto, inicio: 0, lectura: rango(0, 40), msPalabra: 400, espera: 'sigue', destino: 36, desdeIndice: 36 })
    const largo = guionBase(14000, semilla + 2)
    casos.push({ nombre: 'borde: guion de 14 mil palabras, 80 en el medio', grupo: 'bordes', palabras: largo, inicio: 7000, lectura: rango(7000, 7080), msPalabra: 400, espera: 'sigue', destino: 7070, desdeIndice: 70 })
  }
  // 8. VOLVER A EMPEZAR DE VERDAD: el lector va en x, vuelve 25, 40, 60 o 110 palabras y SIGUE leyendo desde ahí,
  // el doble de la distancia -relee todo y pasa más allá de donde estaba-. Antes de volver ya había leído ese
  // tramo. No es una cita: el lector está de verdad allá atrás. Mide el costo de la banda: espera alcanza -la
  // pantalla a 8 palabras o menos del lector antes de PLAZO_S-, y solo cuenta mientras el lector siga más de 8
  // palabras detrás de donde estaba -volverA-: si la pantalla se queda quieta, el lector la alcanza solo y eso
  // no es seguirlo. vuelveS dice cuándo vuelve a donde estaba. Una banda de 20 atrás no puede seguir ninguno.
  for (const atras of [25, 40, 60, 110]) {
    const p = guionBase(1500, ++nueva)
    const x = 700
    const antes = Math.max(40, atras + 10)
    const lectura: Paso[] = [...rango(x - antes, x)]
    const desdeIndice = lectura.length
    lectura.push(...rango(x - atras, x + atras))
    casos.push({ nombre: `vuelve ${atras} atrás y relee ${2 * atras} palabras`, grupo: 'reinicios', palabras: p, inicio: x - antes, lectura, msPalabra: 400, espera: 'alcanza', destino: x - atras, desdeIndice, volverA: x })
  }
  // 9. CITA DE LO QUE VIENE: el lector va en x, dice de memoria 10, 20 o 30 palabras de un pasaje que empieza 30 o
  // 55 adelante, y vuelve a leer desde x. Durante la cita la pantalla puede ir al pasaje -es lo mismo que un salto-;
  // espera quieta con gracia: desde 6 s después de volver -GRACIA_MS- hasta el final, no más de 8 adelante del
  // lector, y en todo el caso no más de 20 atrás. Comunes y con únicas.
  for (const empieza of [30, 55])
    for (const largo of [10, 20, 30])
      for (const tipo of ['comunes', 'unicas'] as const) {
        const sem = ++nueva
        const p = guionBase(1200, sem)
        const x = 500
        const cita = pasaje(largo, tipo, sem)
        cita.forEach((w, k) => (p[x + empieza + k] = w))
        const lectura: Paso[] = [...rango(x - 40, x)]
        const i0 = lectura.length
        lectura.push(...rango(x + empieza, x + empieza + largo), ...rango(x, x + 40))
        casos.push({ nombre: `cita adelante de ${largo} palabras ${tipo}: de ${empieza} a ${empieza + largo - 1} adelante, y vuelve`, grupo: 'cita adelante', palabras: p, inicio: x - 40, lectura, msPalabra: 400, espera: 'quieta', citaDicha: [i0, i0 + largo - 1], graciaMs: GRACIA_MS })
      }
  // 10. SALTOS ADELANTE DE VERDAD: el lector va en x, se salta 30, 45 o 55 palabras y sigue leyendo 40 desde ahí.
  // Espera alcanza: la pantalla a 8 palabras o menos del lector antes de PLAZO_S. Con banda de 40 adelante el de
  // 45 y el de 55 quedan fuera del tramo.
  for (const salto of [30, 45, 55]) {
    const p = guionBase(1200, ++nueva)
    const x = 500
    const lectura: Paso[] = [...rango(x - 30, x)]
    const desdeIndice = lectura.length
    lectura.push(...rango(x + salto, x + salto + 40))
    casos.push({ nombre: `se salta ${salto} palabras adelante y sigue`, grupo: 'saltos adelante', palabras: p, inicio: x - 30, lectura, msPalabra: 400, espera: 'alcanza', destino: x + salto, desdeIndice })
  }
  return casos
}

// llegaS: segundos desde desdeIndice hasta que la pantalla queda a 8 palabras o menos del lector -con volverA, solo
// mientras el lector va más de 8 detrás de donde estaba-. vuelveS: segundos hasta que el lector vuelve a volverA.
// peorAdelanteCita: lo más adelante que estuvo la pantalla dentro de la gracia. dispFinal: la pantalla al terminar.
export type ResultadoBanda = { nombre: string; grupo: string; espera: EsperaBanda; ok: boolean; peorAtras: number; peorAdelante: number; antesAtras: number; antesAdelante: number; llegaS: number; vuelveS: number; peorAdelanteCita: number; dispFinal: number; ms: number }

// Lee un caso y mira la pantalla cada 50 ms, con el rango visible como lo manda la vista.
// -motor-banda-producto, 18-12-2026- mirar recibe también el modelo, para que la foto del motor -foto de los casos,
// motor-banda.test.ts- guarde lo que ubica en cada cuadro -tokenDicho, cStar-, no solo lo que muestra. Solo lee.
// Antes: mirar?: (t: number, pantalla: number, lector: number) => void
export function leerCasoBanda(caso: CasoBanda, param: Param = PARAM, mirar?: (t: number, pantalla: number, lector: number, m: Modelo) => void): ResultadoBanda {
  const t0Reloj = Date.now()
  const m: Modelo = crearModelo(caso.palabras.join(' '), 0, param)
  m.recolocar(caso.inicio)
  // cada paso: cuándo empieza y termina la palabra, y dónde está el lector
  type Dicha = { w: string; ini: number; fin: number; lugar: number; i: number }
  const dichas: Dicha[] = []
  let t = 1000
  let ultimo = caso.inicio
  caso.lectura.forEach((x, i) => {
    if (typeof x === 'object') {
      t += x.pausaMs
      return
    }
    const deCita = caso.citaDicha && i >= caso.citaDicha[0] && i <= caso.citaDicha[1]
    if (typeof x === 'number' && !deCita) ultimo = x
    dichas.push({ w: typeof x === 'number' ? caso.palabras[x] : x, ini: t, fin: t + caso.msPalabra - 20, lugar: ultimo, i })
    t += caso.msPalabra
  })
  const tFin = t
  const hasta = tFin + 3000
  type Ev = { ms: number; f: () => void }
  const ev: Ev[] = []
  for (let b = 0; b < dichas.length; b += POR_FINAL) {
    const bloque = dichas.slice(b, b + POR_FINAL)
    bloque.forEach((d, k) => {
      const ms = d.fin + LATENCIA
      ev.push({ ms, f: () => m.oirParcial(bloque.slice(0, k + 1).map((x) => x.w).join(' '), ms) })
    })
    const finBloque = bloque[bloque.length - 1].fin + LATENCIA + 10
    ev.push({ ms: finBloque, f: () => m.oirFinal(bloque.map((x) => ({ w: x.w, ini: x.ini, fin: x.fin })), finBloque) })
  }
  const hayVoz = (ms: number) => dichas.some((d) => ms >= d.ini && ms <= d.fin + 30)
  for (let s = 0; s <= hasta; s += 100) ev.push({ ms: s, f: () => m.oirVolumen(hayVoz(s) ? 0.02 : 0.001, s) })
  ev.sort((a, b) => a.ms - b.ms)
  let i = 0
  let disp = caso.inicio
  let peorAtras = 0
  let peorAdelante = 0
  let llega = Number.NaN
  let j = 0
  let antesAtras = 0
  let antesAdelante = 0
  const tDesde = caso.desdeIndice !== undefined ? (dichas.find((d) => d.i >= caso.desdeIndice!)?.ini ?? Number.NaN) : Number.NaN
  const volverA = caso.volverA
  const tVuelve = volverA !== undefined ? (dichas.find((d) => d.i >= caso.desdeIndice! && d.lugar >= volverA)?.ini ?? Number.NaN) : Number.NaN
  // la gracia de una cita: [primera palabra de la cita, primera palabra después de la cita + graciaMs)
  let g0 = Number.NaN
  let g1 = Number.NaN
  if (caso.graciaMs !== undefined && caso.citaDicha) {
    const [c0, c1] = caso.citaDicha
    g0 = dichas.find((d) => d.i >= c0)?.ini ?? Number.NaN
    g1 = (dichas.find((d) => d.i > c1)?.ini ?? tFin) + caso.graciaMs
  }
  let peorAdelanteCita = 0
  let dispDesde = Number.NaN // la pantalla cuando el lector empieza a leer en el lugar nuevo
  for (let s = 1000; s <= hasta; s += 50) {
    m.verRango(Math.floor(disp) - PANTALLA_ARRIBA, Math.floor(disp) + PANTALLA_ABAJO)
    while (i < ev.length && ev[i].ms <= s) ev[i++].f()
    disp = m.mostrar(s)
    while (j + 1 < dichas.length && dichas[j + 1].ini <= s) j++
    const lector = dichas.length ? dichas[j].lugar : caso.inicio
    mirar?.(s, disp, lector, m)
    peorAtras = Math.max(peorAtras, lector - disp)
    if (s >= g0 && s < g1) peorAdelanteCita = Math.max(peorAdelanteCita, disp - lector)
    else peorAdelante = Math.max(peorAdelante, disp - lector)
    // antes de leer en el destino, la pantalla tampoco se va: ni más de 20 atrás ni más de 8 adelante del lector
    if (!(s >= tDesde)) {
      antesAtras = Math.max(antesAtras, lector - disp)
      antesAdelante = Math.max(antesAdelante, disp - lector)
    }
    if (s >= tDesde && !Number.isFinite(dispDesde)) dispDesde = disp
    // con volverA: cuenta solo si el lector va más de 8 detrás de donde estaba y la pantalla se movió atrás más de 8
    // desde que el lector volvió; si no, una pantalla quieta lo «alcanza» sin seguirlo
    const lejosDeVolver = volverA === undefined || (lector < volverA - 8 && disp < dispDesde - 8)
    if (caso.destino !== undefined && !Number.isFinite(llega) && s >= tDesde && s <= tFin && lejosDeVolver && Math.abs(disp - lector) <= 8) llega = (s - tDesde) / 1000
  }
  let ok: boolean
  if (caso.espera === 'quieta') ok = peorAtras <= 20 && peorAdelante <= 8
  else if (caso.espera === 'sigue') ok = Number.isFinite(llega) && antesAtras <= 20 && antesAdelante <= 8
  else if (caso.espera === 'alcanza') ok = llega <= PLAZO_S && antesAtras <= 20 && antesAdelante <= 8
  // dedo: si llega solo, mejor; falla solo si en el camino la pantalla se fue a otra parte.
  else ok = antesAtras <= 20 && antesAdelante <= 8
  // -17-12- el borde del final: la pantalla tiene que llegar a la última palabra. Antes no se miraba
  if (caso.alFinal !== undefined) ok = ok && disp >= caso.alFinal
  const vuelveS = (tVuelve - tDesde) / 1000
  return { nombre: caso.nombre, grupo: caso.grupo, espera: caso.espera, ok, peorAtras, peorAdelante, antesAtras, antesAdelante, llegaS: llega, vuelveS, peorAdelanteCita, dispFinal: disp, ms: Date.now() - t0Reloj }
}
