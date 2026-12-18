// -motor-ventana, 15-12-2026- PRUEBAS SINTÉTICAS DE SALTOS. Guiones cortos leídos dentro de un guion de unas 14 mil
// palabras, con citas de pasajes anteriores -cercanas y lejanas- y saltos hacia adelante en lugares conocidos. Las
// tomas reales tienen pocos casos y en lugares que no elegimos; acá se sabe de antemano dónde está cada cita y adónde
// salta el lector, así que se puede decir sin la vara si la pantalla hizo lo que tenía que hacer.
//
// Por qué así: en la lectura de 80 min los 4 saltos falsos fueron hacia atrás, por citas de unas 4 palabras que el
// guion tiene dos veces; los 7 buenos, hacia adelante y a 120 palabras o menos. Una cita se arma igual: 4 palabras
// del guion copiadas más adelante. Para que la cita compita con el lugar donde se lee, las 3 palabras de antes no
// calzan con nada y antes de la cita el lector improvisa 8 palabras -o el reconocedor se equivoca-, que es lo que
// pasaba en las tomas reales: la cita llega cuando el modelo ya no está seguro de dónde se lee.
//
// La voz es la de g3b-modelo.test.ts y g4-modelo.test.ts: parciales que crecen palabra a palabra cada 400 ms, 300 ms
// después de cada palabra, un final cada 10 palabras y el volumen cada 100 ms.
import { crearModelo, PARAM, type Modelo, type Param } from '../lib/modelo'

export const PALABRAS_GUION = 14000
const MS_PALABRA = 400
const LATENCIA = 300
// La pantalla de las pruebas: 12 renglones de 8 palabras con la banda en el segundo renglón -2 renglones arriba, 10
// abajo-. Lo que se ve por debajo de la línea actual son unas 80 palabras, como en el teléfono con letra mediana.
export const PANTALLA_ARRIBA = 16
export const PANTALLA_ABAJO = 79

function palabra(k: number): string {
  const a = 'abcdefghijklmnopqrstuvwxyz'
  return `sa${a[k % 26]}${a[Math.floor(k / 26) % 26]}${a[Math.floor(k / 676) % 26]}`
}
function improvisada(k: number): string {
  const a = 'abcdefghijklmnopqrstuvwxyz'
  return `zu${a[k % 26]}${a[Math.floor(k / 26) % 26]}`
}

export type CasoSintetico = {
  nombre: string
  // dónde empieza a leer -token- y qué dice, en orden: un token del guion o una palabra que no está en el guion
  inicio: number
  lectura: Array<number | string>
  // lo que tiene que pasar: 'quieta' -la pantalla no se va más de 20 atrás ni más de 8 adelante de donde se lee-,
  // 'sigue' -la pantalla llega a destino-, 'dedo' -el destino no se ve: la voz no lo alcanza; es para el dedo-
  espera: 'quieta' | 'sigue' | 'dedo'
  destino?: number
  // desde cuándo -índice en lectura- se lee en destino
  desdeIndice?: number
  // tokens de una cita dicha de memoria: no cambian el lugar del lector
  citaDicha?: [number, number]
}

export type GuionSintetico = { palabras: string[]; casos: CasoSintetico[] }

// Las citas: 4 palabras de un pasaje anterior copiadas en el guion, en lugares conocidos.
// Las palabras comunes: en las tomas reales las citas eran de palabras frecuentes -«por eso la noche»-, que el
// guion tiene en muchos lugares; una de cada dos palabras del guion sintético es una de estas.
const COMUNES = ['la', 'de', 'que', 'el', 'en', 'y', 'a', 'los', 'se', 'del', 'las', 'un', 'por', 'con', 'no', 'una', 'su', 'para', 'es', 'al', 'lo', 'como', 'mas', 'pero', 'sus', 'le', 'ya', 'o', 'fue', 'este']

export function guionSintetico(improvisadas = 8): GuionSintetico {
  const palabras = Array.from({ length: PALABRAS_GUION }, (_, k) => (k % 2 === 1 ? COMUNES[(k * 7 + Math.floor(k / 30)) % COMUNES.length] : palabra(k)))
  const casos: CasoSintetico[] = []
  const citas: Array<{ nombre: string; origen: number; copia: number }> = [
    { nombre: 'cita lejana atrás -8 mil palabras-', origen: 600, copia: 8600 },
    { nombre: 'cita lejana atrás -2.500 palabras-', origen: 9000, copia: 11500 },
    { nombre: 'cita cercana atrás -60 palabras, fuera de la relectura-', origen: 3040, copia: 3100 },
    { nombre: 'cita cercana atrás -150 palabras-', origen: 4850, copia: 5000 },
    { nombre: 'cita adelante lejana -3 mil palabras-', origen: 9600, copia: 6600 }
  ]
  let imp = 0
  // Dos maneras de citar. Escrita: la cita está en el guion donde se lee -4 palabras copiadas- y el lector la lee
  // después de improvisar. Dicha: el lector improvisa y en medio dice de memoria 4 palabras de un pasaje anterior que
  // NO están donde lee; después sigue leyendo donde estaba. En las dos la pantalla no tiene que moverse.
  for (const c of citas) {
    for (let j = 0; j < 4; j++) palabras[c.copia + j] = palabras[c.origen + j]
    const lectura: Array<number | string> = []
    for (let t = c.copia - 37; t < c.copia - 3; t++) lectura.push(t)
    for (let j = 0; j < improvisadas; j++) lectura.push(improvisada(imp++))
    for (let t = c.copia; t < c.copia + 40; t++) lectura.push(t)
    casos.push({ nombre: `${c.nombre}, escrita`, inicio: c.copia - 37, lectura, espera: 'quieta' })
  }
  for (const c of citas) {
    const x = c.copia + 300
    const lectura: Array<number | string> = []
    for (let t = x - 34; t < x; t++) lectura.push(t)
    for (let j = 0; j < 4; j++) lectura.push(improvisada(imp++))
    for (let j = 0; j < 4; j++) lectura.push(c.origen + j)
    for (let j = 0; j < 2; j++) lectura.push(improvisada(imp++))
    for (let t = x; t < x + 40; t++) lectura.push(t)
    // el lector sigue en x: la cita no mueve su lugar
    casos.push({ nombre: `${c.nombre}, dicha`, inicio: x - 34, lectura, espera: 'quieta', citaDicha: [c.origen, c.origen + 3] })
  }
  // Saltos del lector hacia adelante: 20 y 60 palabras -se ven en pantalla- y 400 -no se ve-.
  for (const [nombre, x, d, espera] of [
    ['salto adelante de 20 palabras, a la vista', 2000, 20, 'sigue'],
    ['salto adelante de 60 palabras, a la vista', 7000, 60, 'sigue'],
    ['salto adelante de 400 palabras, fuera de la pantalla', 12500, 400, 'dedo']
  ] as const) {
    const lectura: Array<number | string> = []
    for (let t = x - 30; t < x; t++) lectura.push(t)
    const desdeIndice = lectura.length
    for (let t = x + d; t < x + d + 40; t++) lectura.push(t)
    casos.push({ nombre, inicio: x - 30, lectura, espera, destino: x + d, desdeIndice })
  }
  // Relectura local: vuelve 15 palabras y relee.
  {
    const x = 10000
    const lectura: Array<number | string> = []
    for (let t = x - 30; t < x; t++) lectura.push(t)
    const desdeIndice = lectura.length
    for (let t = x - 15; t < x + 20; t++) lectura.push(t)
    casos.push({ nombre: 'relectura de 15 palabras', inicio: x - 30, lectura, espera: 'sigue', destino: x - 15, desdeIndice })
  }
  return { palabras, casos }
}

export type ResultadoSintetico = {
  nombre: string
  espera: CasoSintetico['espera']
  ok: boolean
  // el peor alejamiento -palabras- de la pantalla respecto de donde se lee, hacia atrás y hacia adelante
  peorAtras: number
  peorAdelante: number
  // segundos desde que se empieza a leer en destino hasta que la pantalla queda a 8 palabras o menos del lector
  // -NaN si no llega antes de que el lector termine-
  llegaS: number
}

function textoDe(palabras: string[], x: number | string): string {
  return typeof x === 'number' ? palabras[x] : x
}

// Lee un caso y mira la pantalla cada 50 ms. conRango: la vista le pasa al modelo la primera y la última palabra en
// pantalla; sin él, el modelo usa su ventana fija -VENTANA_SIN_RANGO-.
// -motor-banda-producto, 18-12-2026- VENTANA_SIN_RANGO ya no existe: sin el rango, el salto llega a BANDA_ADELANTE.
export function leerCaso(g: GuionSintetico, caso: CasoSintetico, param: Param = PARAM, conRango = true, mirar?: (pantalla: number) => void): ResultadoSintetico {
  // el segundo argumento es el cero del audio -0: los tiempos de la voz ya van en el reloj de la prueba-; el lugar
  // donde empieza a leer se pone con recolocar, como el dedo en la app
  const m: Modelo = crearModelo(g.palabras.join(' '), 0, param)
  m.recolocar(caso.inicio)
  const textos = caso.lectura.map((x) => textoDe(g.palabras, x))
  // dónde está el lector -token- al decir cada palabra: la última palabra del guion que dijo
  const lugar: number[] = []
  let ultimo = caso.inicio
  for (const x of caso.lectura) {
    const deCita = caso.citaDicha && typeof x === 'number' && x >= caso.citaDicha[0] && x <= caso.citaDicha[1]
    if (typeof x === 'number' && !deCita) ultimo = x
    lugar.push(ultimo)
  }
  const t0 = 1000
  type Ev = { ms: number; f: () => void }
  const ev: Ev[] = []
  for (let b = 0; b < textos.length; b += 10) {
    const bloque = textos.slice(b, b + 10)
    bloque.forEach((_, k) => {
      const fin = t0 + (b + k + 1) * MS_PALABRA
      ev.push({ ms: fin + LATENCIA, f: () => m.oirParcial(bloque.slice(0, k + 1).join(' '), fin + LATENCIA) })
    })
    const finBloque = t0 + (b + bloque.length) * MS_PALABRA + LATENCIA + 10
    const conTiempo = bloque.map((w, k) => ({ w, ini: t0 + (b + k) * MS_PALABRA, fin: t0 + (b + k + 1) * MS_PALABRA - 20 }))
    ev.push({ ms: finBloque, f: () => m.oirFinal(conTiempo, finBloque) })
  }
  const tFin = t0 + textos.length * MS_PALABRA
  const hasta = tFin + 3000
  for (let t = t0 - 1000; t <= hasta; t += 100) ev.push({ ms: t, f: () => m.oirVolumen(t >= t0 && t < tFin ? 0.02 : 0.001, t) })
  ev.sort((a, b) => a.ms - b.ms)
  let i = 0
  let disp = caso.inicio
  let peorAtras = 0
  let peorAdelante = 0
  let llega = Number.NaN
  for (let t = t0; t <= hasta; t += 50) {
    if (conRango) m.verRango(Math.floor(disp) - PANTALLA_ARRIBA, Math.floor(disp) + PANTALLA_ABAJO)
    while (i < ev.length && ev[i].ms <= t) ev[i++].f()
    disp = m.mostrar(t)
    mirar?.(disp)
    const k = Math.min(lugar.length - 1, Math.max(0, Math.floor((t - t0) / MS_PALABRA)))
    const lector = lugar[k]
    // antes de leer en destino, la distancia se mide contra el lector; después, también
    peorAtras = Math.max(peorAtras, lector - disp)
    peorAdelante = Math.max(peorAdelante, disp - lector)
    if (caso.destino !== undefined && caso.desdeIndice !== undefined && !Number.isFinite(llega)) {
      const tDesde = t0 + caso.desdeIndice * MS_PALABRA
      if (t >= tDesde && t <= tFin && Math.abs(disp - lector) <= 8) llega = (t - tDesde) / 1000
    }
  }
  let ok: boolean
  if (caso.espera === 'quieta') ok = peorAtras <= 20 && peorAdelante <= 8
  else if (caso.espera === 'sigue') ok = Number.isFinite(llega)
  else ok = !Number.isFinite(llega)
  return { nombre: caso.nombre, espera: caso.espera, ok, peorAtras, peorAdelante, llegaS: llega }
}
