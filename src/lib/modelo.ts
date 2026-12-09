// EL MODELO ÚNICO -G3, METODO-2026-12, sección 3-. Port de teleprom/Motor de Sigo/metodo-2026-12/modelo.ts.
//
// Un solo estado -cuánta probabilidad tiene cada lugar del guion, leyendo o improvisando-, más el ritmo y
// la voz. Encendido con VITE_MOTOR_MODELO=1 -interruptorModelo.ts- reemplaza, para la pantalla, a la correa,
// el freno, la inercia, las ventanas y los techos del motor de hoy. El motor de hoy NO se borra: los dos
// conviven, y apagado el interruptor este archivo ni se usa en la app.
// Fuentes: el seguimiento de partituras con HMM -Raphael 1999, Cont 2010- y su versión con errores,
// repeticiones y saltos arbitrarios en O(N) -Nakamura y otros 2016-.
//
// Diferencias con el prototipo, todas pedidas por la orden G3:
//   - importa de ./seguidor y ./cifras, no de una ruta del PC;
//   - sin E_MAX -era P_OIR / F_MIN- ni LAT_PARCIAL_MS -estaba en 0-: quedan los 22 parámetros de 3.12;
//   - SALTA2 deja de ser parámetro: es 0,3 × SALTA1, como dice 3.12;
//   - las cifras pasan a palabras solo en castellano: en inglés y portugués una cifra es una palabra;
//   - recolocar(token) -el arrastre del texto- y reiniciar() -Parar, o un punto nuevo en LISTO-.
import type { Guion } from '../datos/modelo'
import { tokenizarGuion, normalizar } from './seguidor'
import { cifraEnPalabras } from './cifras'

// LOS 22 PARÁMETROS -3.12-. Cada uno tiene un significado que se puede medir; los valores de partida son
// los del prototipo y los cambios de G3 llevan su «Antes:» con el número medido que los justifica.
export const PARAM = {
  // 1. transiciones: qué puede pasar entre una palabra oída y la siguiente -suman ~1; se normaliza igual-
  SIG: 0.8, //            era la palabra siguiente del guion
  // -G3- Antes: SALTA1: 0.05. Con 0,08 una palabra que Vosk no oyó se recupera antes: toma 6, tarde 16 → 15,1 %
  // y peor atraso −9,3 → −8,5; toma 5, peor atraso −8,8 → −6,7; toma 7, renglón 57,7 → 58,3 %. Lo único que
  // empeoró: toma 5, quieto 2,6 → 2,7 % -ver informe-G3.md, tabla de cambios, paso 5-.
  SALTA1: 0.08, //        se comió una palabra -o Vosk no la oyó-; comerse dos vale 0,3 de esto
  // -G3- Antes: SOBRA: 0.04. Una palabra que no se parece a nada pesa E_OTRA en todos lados, así que con 0,04
  // «seguir» -0,8 × 0,1- le ganaba a «sobra» y la pantalla avanzaba con cada palabra que Vosk inventaba: la
  // cita corta de 6 palabras pasaba al renglón siguiente con «sobre» -desvío +1,7-. Con 0,08 quedan las 4
  // citas cortas en su renglón y el tiempo quieto baja en 5 de las 7 tomas -toma 1: 4,0 → 2,1 %; toma 7 sube
  // 2,4 → 2,5-.
  SOBRA: 0.08, //         palabra de más suelta: repetición, muletilla
  SALIR: 0.02, //         empieza a improvisar
  ATRAS: 0.03, //         relee: vuelve hasta ATRAS_MAX palabras
  // -G3- Antes: LEJOS: 0.0001. Con 0,001 el mejor lugar cruza antes al párrafo nuevo: saltos 10 → 11 de 14 y
  // citas largas que vuelven 4 → 5 de 7; literal, frase repetida y pausa no cambiaron en ninguna toma.
  LEJOS: 0.001, //        salta a cualquier parte del guion -párrafo, página-
  SEGUIR_FUERA: 0.85, //  improvisando, sigue improvisando
  VOLVER_LEJOS: 0.002, // termina de improvisar y retoma en otra parte
  // 2. pesos: cuánto pesa cada coincidencia -razón de verosimilitud contra una palabra cualquiera-
  P_OIR: 0.8, //          Vosk oye bien una palabra del guion -medido: 85-89 % exactas-
  F_MIN: 0.002, //        frecuencia mínima: una palabra única pesa a lo más P_OIR / F_MIN
  E_PARECIDA: 0.3, //     parecida -4 letras o más-: 30 % de la exacta
  E_OTRA: 0.1, //         no se parece: Vosk la cambió por otra
  // 3. tiempo y voz
  RITMO_INICIAL: 2.3, //  palabras por segundo de voz, hasta que llega el primer FINAL con 3 palabras
  // -G3- Antes: EXTRA_MAX: 0.7. Con la regla del renglón nuevo con voz -mostrar- el adelanto ya no empuja de
  // renglón en las pausas, y 0,9 baja el tiempo quieto en las 7 tomas -toma 5: 2,7 → 2,5 %- y el retomar
  // -toma 7: 521 → 401 ms-; ningún otro número de 4.3 empeoró.
  EXTRA_MAX: 0.9, //      cuánto puede ir la pantalla delante de la última palabra oída
  RITMO_FACTOR: 0.85, //  fracción del ritmo con que se adelanta: adelantarse se nota más que ir medio paso atrás
  VOZ_FACTOR: 3, //       hay voz si el volumen pasa 3 veces el piso de los últimos 15 s
  RMS_MIN: 0.0005, //     y además este mínimo: con el micrófono mudo el piso es casi 0
  // 4. pantalla -3.10-
  CERCA: 8, //            hasta 8 palabras adelante se sigue sin pedir confirmación
  ATRAS_VISIBLE: 12, //   hacia atrás, hasta 12 palabras -lo que se ve arriba- no se mueve nunca
  CONF_SEGUIR: 0.5, //    masa a ±2 del mejor lugar para moverse
  CONF_SALTO: 0.9, //     y para un salto lejano
  // -G3- Antes: PALABRAS_SALTO: 6. Con 6, solo 2 de 14 saltos llegaban al renglón nuevo en 3 s -mediana 4,1 s- y
  // solo 2 de 7 citas largas volvían al hueco en 3 s. Se cuentan desde que el mejor lugar ya saltó -que pide 1 a
  // 3 palabras-: con 2 el salto se cree a la 3.ª-5.ª palabra del lugar nuevo, y una cita corta -hasta 6- ya
  // terminó cuando llega esa palabra, por el retraso de Vosk. Saltos 2 → 10 de 14; literal sin cambios.
  PALABRAS_SALTO: 2 //    palabras seguidas, en orden y con confianza, que confirman un salto lejano
}
export type Param = typeof PARAM

// Constantes de estructura, que no se afinan -3.12-: la relectura llega hasta 20 palabras atrás, con razón
// 0,85 -volver 1 es más probable que volver 20-, y el piso de la voz es el percentil 15 de las últimas 150
// muestras de volumen -unos 15 s: Vosk entrega una cada ~100 ms-.
const ATRAS_MAX = 20
const ATRAS_RAZON = 0.85
const VOZ_MUESTRAS = 150
const VOZ_PERCENTIL = 0.15
// comerse dos palabras es 0,3 veces tan probable como comerse una -3.12, SALTA2 = 0,3 × SALTA1-
const SALTA2_DE_SALTA1 = 0.3
// -G3- cuánto antes del comienzo de la palabra siguiente se queda la pantalla mientras no hay voz nueva -ver
// mostrar-: lo justo para que el renglón sea el de la palabra oída. No se afina: es una fracción de sub-palabra.
const FIN_DE_PALABRA = 0.001

export type PalabraOida = { w: string; ini: number; fin: number }

export type Modelo = {
  N: number
  S: number
  oirParcial(texto: string, ms: number): void
  oirFinal(pal: PalabraOida[], ms: number): void
  oirVolumen(rms: number, ms: number): void
  mostrar(ms: number): number
  recolocar(token: number): void
  reiniciar(): void
  estado(): { cStar: number; conf: number; fuera: boolean; ritmo: number; vozActual: boolean; leyendo: number; desdeSalto: number }
}

type Sub = { w: string; tok: number; frac: number }

function leven(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[b.length]
}
function parecida(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 2) return false
  return leven(a, b) <= Math.max(1, Math.floor(Math.min(a.length, b.length) / 4))
}

// guion: el de la app -con su idioma- o el texto del registro. inicio: el cero del audio de Vosk en el reloj
// de los eventos -las FINAL traen ms de audio-. En el banco es inicio_audio_en_registro; en la app los motores
// ya entregan las palabras en el reloj de performance.now() -ceroAudioPerf + start × 1000, ver
// palabrasConTiempo en motor/registroVoz.ts-, así que ahí inicio es 0. idioma: si no viene, el del guion; un
// guion de texto suelto se toma en castellano, como el prototipo.
export function crearModelo(guion: Guion | string, inicio: number, p: Param = PARAM, idioma?: string): Modelo {
  const idiomaGuion = idioma ?? (typeof guion === 'string' ? 'es' : guion.idioma || 'es')
  const enCastellano = idiomaGuion.toLowerCase().startsWith('es')
  const tokens = tokenizarGuion(guion)
  const N = tokens.length
  // El guion como lo dice la voz: sin acotaciones y, en castellano, con las cifras en palabras -«1971» son 5:
  // mil novecientos setenta y uno-. En inglés y portugués cifraEnPalabras no sirve -da palabras castellanas-:
  // la cifra queda como una palabra.
  const L: Sub[] = []
  tokens.forEach((t, i) => {
    if (t.esAcotacion) return
    const partes = (enCastellano ? cifraEnPalabras(t.palabra) : null) ?? [t.palabra]
    partes.forEach((w, j) => L.push({ w, tok: i, frac: j / partes.length }))
  })
  const S = L.length
  const cuenta = new Map<string, number>()
  for (const s of L) cuenta.set(s.w, (cuenta.get(s.w) ?? 0) + 1)
  // Antes -prototipo-: Math.min(p.E_MAX, p.P_OIR / Math.max(f, p.F_MIN)). E_MAX valía P_OIR / F_MIN, que es
  // justo el tope que ya pone el max con F_MIN: el min no cambiaba nada y sobraba un nombre.
  const eExacta = new Float64Array(S)
  for (let k = 0; k < S; k++) eExacta[k] = p.P_OIR / Math.max(cuenta.get(L[k].w)! / S, p.F_MIN)
  const unicas = [...cuenta.keys()]
  const idxU = new Map(unicas.map((u, i) => [u, i]))
  const subU = Int32Array.from(L.map((s) => idxU.get(s.w)!))
  const cacheE = new Map<string, Float64Array>()
  function emisiones(w: string): Float64Array {
    const hecha = cacheE.get(w)
    if (hecha) return hecha
    const clase = new Int8Array(unicas.length)
    for (let u = 0; u < unicas.length; u++) {
      const t = unicas[u]
      clase[u] = w === t ? 1 : w.length >= 4 && t.length >= 4 && parecida(w, t) ? 2 : 0
    }
    const e = new Float64Array(S)
    for (let k = 0; k < S; k++) {
      const c = clase[subU[k]]
      e[k] = c === 1 ? eExacta[k] : c === 2 ? p.E_PARECIDA * eExacta[k] : p.E_OTRA
    }
    cacheE.set(w, e)
    return e
  }
  const gAtras = Array.from({ length: ATRAS_MAX }, (_, b) => ((1 - ATRAS_RAZON) * Math.pow(ATRAS_RAZON, b)) / (1 - Math.pow(ATRAS_RAZON, ATRAS_MAX)))
  const volver = 1 - p.SEGUIR_FUERA - p.VOLVER_LEJOS
  const salta2 = SALTA2_DE_SALTA1 * p.SALTA1

  // Un paso del filtro: R[c] = prob. de estar leyendo con c sub-palabras ya dichas; F[c], improvisando después
  // de c. Costo O(S × 25): el salto a cualquier parte se suma una vez -Nakamura 2016-.
  function paso(R: Float64Array, F: Float64Array, w: string): [Float64Array, Float64Array] {
    const e = emisiones(w)
    const R2 = new Float64Array(S + 1)
    const F2 = new Float64Array(S + 1)
    let totR = 0
    let totF = 0
    for (let c = 0; c <= S; c++) {
      const a = R[c]
      const f = F[c]
      totR += a
      totF += f
      if (a > 1e-15) {
        if (c < S) R2[c + 1] += a * p.SIG * e[c]
        if (c + 1 < S) R2[c + 2] += a * p.SALTA1 * e[c + 1]
        if (c + 2 < S) R2[c + 3] += a * salta2 * e[c + 2]
        R2[c] += a * p.SOBRA
        F2[c] += a * p.SALIR
        for (let b = 1; b <= ATRAS_MAX && c - b >= 0; b++) R2[c - b + 1] += a * p.ATRAS * gAtras[b - 1] * e[c - b]
      }
      if (f > 1e-15) {
        F2[c] += f * p.SEGUIR_FUERA
        if (c < S) R2[c + 1] += f * volver * 0.7 * e[c]
        if (c >= 1) R2[c] += f * volver * 0.15 * e[c - 1]
        if (c + 1 < S) R2[c + 2] += f * volver * 0.15 * e[c + 1]
      }
    }
    const lejos = (totR * p.LEJOS + totF * p.VOLVER_LEJOS) / Math.max(1, S)
    for (let k = 0; k < S; k++) R2[k + 1] += lejos * e[k]
    let z = 0
    for (let c = 0; c <= S; c++) z += R2[c] + F2[c]
    for (let c = 0; c <= S; c++) {
      R2[c] /= z
      F2[c] /= z
    }
    return [R2, F2]
  }

  // Puesto de control en el último FINAL; cada parcial se re-aplica desde ahí -Vosk corrige sus parciales-,
  // guardando el estado tras cada palabra para no repetir el prefijo que no cambió.
  let cpR: Float64Array = new Float64Array(S + 1)
  let cpF: Float64Array = new Float64Array(S + 1)
  let cache: Array<{ w: string; R: Float64Array; F: Float64Array }> = []
  function avanzar(ws: string[]) {
    let i = 0
    while (i < cache.length && i < ws.length && cache[i].w === ws[i]) i++
    cache.length = i
    let R = i ? cache[i - 1].R : cpR
    let F = i ? cache[i - 1].F : cpF
    for (; i < ws.length; i++) {
      ;[R, F] = paso(R, F, ws[i])
      cache.push({ w: ws[i], R, F })
    }
    return { R, F }
  }

  let R: Float64Array = cpR
  let F: Float64Array = cpF
  let cStar = 0
  let conf = 1
  let fuera = false
  let nEnFrase = 0
  // Palabras del comienzo de la frase en curso que no cuentan: las que ya se habían oído cuando la persona
  // arrastró el texto -recolocar-. Sin esto, el parcial siguiente re-aplicaría desde el lugar nuevo palabras
  // dichas en el viejo.
  let descartar = 0
  let tUltima = Number.NEGATIVE_INFINITY
  let ritmo = p.RITMO_INICIAL
  let disp = 0
  let vozMs: number[] = []
  let vozAcum: number[] = []
  let ventana: number[] = []
  let vozActual = false
  // Dos contadores, por palabra oída -3.10-. 'leyendo': palabras seguidas fuera de la improvisación -tras
  // improvisar hacen falta 2 para mover la pantalla: un «de» o un «la» sueltos no la arrastran-.
  // 'desdeSalto': palabras desde que el mejor lugar dio un salto -más de 2 atrás o más de lo que alcanzan las
  // palabras nuevas-. Un salto lejano de la pantalla se cree solo con PALABRAS_SALTO: una cita corta no la
  // mueve. Quedarse atrás NO es un salto: si el mejor lugar avanzó en orden, se alcanza.
  let prevCStar = 0
  let desdeSalto = 1e9
  let leyendo = 0

  function ponerEn(c: number) {
    cpR = new Float64Array(S + 1)
    cpF = new Float64Array(S + 1)
    cpR[c] = 1
    cache = []
    R = cpR
    F = cpF
    cStar = c
    conf = 1
    fuera = false
    prevCStar = c
    disp = c
    desdeSalto = 1e9
    leyendo = 0
    tUltima = Number.NEGATIVE_INFINITY
  }
  ponerEn(0)

  function resumir() {
    let best = 0
    let bv = -1
    let totF = 0
    for (let c = 0; c <= S; c++) {
      if (R[c] > bv) {
        bv = R[c]
        best = c
      }
      totF += F[c]
    }
    let cerca = 0
    for (let c = Math.max(0, best - 2); c <= Math.min(S, best + 2); c++) cerca += R[c]
    cStar = best
    conf = cerca
    fuera = totF > 0.5
  }
  function nuevasPalabras(n: number) {
    if (n <= 0) return
    const avance = cStar - prevCStar
    if (avance < -2 || avance > 2 * n + 2) desdeSalto = 0
    else desdeSalto += n
    leyendo = fuera ? 0 : leyendo + n
    prevCStar = cStar
  }
  const palabrasDe = (texto: string) => normalizar(texto).split(' ').filter(Boolean)

  function oirParcial(texto: string, ms: number) {
    const ws = palabrasDe(texto)
    ;({ R, F } = avanzar(ws.slice(descartar)))
    resumir()
    // Antes -prototipo-: tUltima = ms - p.LAT_PARCIAL_MS, con LAT_PARCIAL_MS = 0. El adelanto cuenta desde
    // que llega el parcial -3.10-.
    if (ws.length > nEnFrase) {
      tUltima = ms
      nuevasPalabras(ws.length - Math.max(nEnFrase, descartar))
    }
    nEnFrase = ws.length
  }
  function oirFinal(pal: PalabraOida[], ms: number) {
    const todas = pal.flatMap((x) => palabrasDe(x.w))
    const ws = todas.slice(descartar)
    ;({ R, F } = avanzar(ws))
    cpR = R
    cpF = F
    cache = []
    resumir()
    nuevasPalabras(todas.length - Math.max(nEnFrase, descartar))
    nEnFrase = 0
    descartar = 0
    const ult = pal[pal.length - 1]
    if (ult) tUltima = Number.isFinite(ult.fin) ? ult.fin + inicio : ms - 1000
    // ritmo: palabras por segundo de VOZ -sin silencios de más de 250 ms-
    if (pal.length >= 3 && Number.isFinite(pal[0].ini)) {
      let voz = 0
      for (let k = 0; k < pal.length; k++) {
        voz += pal[k].fin - pal[k].ini
        if (k && pal[k].ini - pal[k - 1].fin < 250) voz += Math.max(0, pal[k].ini - pal[k - 1].fin)
      }
      if (voz > 500) ritmo = Math.min(4.5, Math.max(1, 0.7 * ritmo + 0.3 * (pal.length / (voz / 1000))))
    }
  }
  function oirVolumen(rms: number, ms: number) {
    ventana.push(rms)
    if (ventana.length > VOZ_MUESTRAS) ventana.shift()
    const orden = [...ventana].sort((a, b) => a - b)
    const piso = orden[Math.floor(VOZ_PERCENTIL * (orden.length - 1))]
    vozActual = rms > Math.max(piso * p.VOZ_FACTOR, p.RMS_MIN)
    const prevMs = vozMs.length ? vozMs[vozMs.length - 1] : ms
    const prevAc = vozAcum.length ? vozAcum[vozAcum.length - 1] : 0
    vozMs.push(ms)
    vozAcum.push(prevAc + (vozActual ? ms - prevMs : 0))
  }
  function vozHasta(t: number): number {
    let lo = 0
    let hi = vozMs.length - 1
    let i = -1
    while (lo <= hi) {
      const m = (lo + hi) >> 1
      if (vozMs[m] <= t) {
        i = m
        lo = m + 1
      } else hi = m - 1
    }
    if (i < 0) return 0
    const sigueVoz = i + 1 < vozMs.length ? vozAcum[i + 1] > vozAcum[i] : vozActual
    return vozAcum[i] + (sigueVoz ? t - vozMs[i] : 0)
  }
  const posDe = (c: number) => (c < S ? L[c].tok + L[c].frac : N)
  function aToken(cf: number): number {
    const c0 = Math.max(0, Math.min(S, Math.floor(cf)))
    if (c0 >= S) return N
    const fr = Math.min(1, Math.max(0, cf - c0))
    return posDe(c0) + fr * (posDe(c0 + 1) - posDe(c0))
  }
  // la primera sub-palabra del token -o la siguiente que se dice, si el token es una acotación-
  function subDeToken(token: number): number {
    for (let k = 0; k < S; k++) if (L[k].tok >= token) return k
    return S
  }

  // Lo que muestra la pantalla -3.10-: la posición más probable, adelantada por el ritmo mientras hay voz
  // -a lo más EXTRA_MAX-; nunca retrocede de a poco; un salto lejano solo con PALABRAS_SALTO palabras.
  function mostrar(ms: number): number {
    const seguro = !fuera && conf >= p.CONF_SEGUIR && leyendo >= 2
    let objetivo = cStar
    if (seguro && Number.isFinite(tUltima)) {
      objetivo = cStar + Math.min(p.EXTRA_MAX, (p.RITMO_FACTOR * ritmo * Math.max(0, vozHasta(ms) - vozHasta(tUltima))) / 1000)
      // -G3- EL RENGLÓN NUEVO EMPIEZA CON VOZ. c* es «cuántas palabras se dijeron»: oír la última palabra de un
      // renglón deja c* en la primera del siguiente, y la pantalla cambiaba de renglón aunque el lector siguiera
      // terminando esa palabra o hiciera la pausa del fin de la línea. Medido en la toma 5 -letra grande, 2,5
      // palabras por renglón-: 29 tramos adelantados, casi todos con el ancla en k+1,0 y la verdad en k+0,5.
      // Sin voz desde la última palabra oída la pantalla se queda al final de esa palabra; con 50 ms de voz -el
      // lector ya dice la siguiente- cruza. Antes: el objetivo era c* tal cual cuando aún no había voz.
      if (objetivo === cStar && cStar > 0) objetivo = cStar - FIN_DE_PALABRA
    }
    const d = objetivo - disp
    const lejos = d > p.CERCA || d < -p.ATRAS_VISIBLE
    if (!lejos) {
      if (d >= 0 && seguro) disp = objetivo // nunca hacia atrás de a poco
    } else if (seguro && conf >= p.CONF_SALTO && desdeSalto >= p.PALABRAS_SALTO) disp = objetivo
    return aToken(disp)
  }

  // EL ARRASTRE -irAToken en useSeguidor-. La persona dijo dónde está: todo pasa a «leyendo en ese token», con
  // la pantalla ahí. El ritmo y la voz se quedan: son de la persona, no del lugar. Lo que ya se oyó de la frase
  // en curso no cuenta -descartar-.
  function recolocar(token: number) {
    ponerEn(subDeToken(Math.max(0, Math.min(N, Math.floor(token)))))
    descartar = nEnFrase
  }
  // UNA TOMA NUEVA -reiniciarEn en useSeguidor: Parar, o un punto nuevo en LISTO-. Como recién creado.
  function reiniciar() {
    ponerEn(0)
    nEnFrase = 0
    descartar = 0
    ritmo = p.RITMO_INICIAL
    vozMs = []
    vozAcum = []
    ventana = []
    vozActual = false
  }

  return {
    N,
    S,
    oirParcial,
    oirFinal,
    oirVolumen,
    mostrar,
    recolocar,
    reiniciar,
    estado: () => ({ cStar, conf, fuera, ritmo, vozActual, leyendo, desdeSalto })
  }
}
