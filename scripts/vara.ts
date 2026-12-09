// LA VARA -METODO 2026-12-: cuando se dijo cada palabra del guion, sin mirar al motor.
//
// Portada desde teleprom/Motor de Sigo/metodo-2026-12/vara.py a TypeScript, sin dependencias nuevas.
// Uso directo opcional:
//   npx vite-node scripts/vara.ts <registro .motor.txt> <audio .pcm o -> <salida.json>
//
// 1. Palabras con tiempo de Vosk -filas 'palabras FINAL' del registro, tiempos en ms del registro-,
//    alineadas contra el guion ENTERO con programacion dinamica: acierto, sustitucion, palabra de mas,
//    palabra comida y SALTO a cualquier parte del guion -relectura o salto de texto- con costo fijo.
// 2. La energia del audio -cuadros de 10 ms a 16 kHz, PCM 16 bits little-endian- confirma CUANDO:
//    la primera palabra despues de cada silencio tiene que empezar donde la energia sube.
//    -G1b-: acepta varios audios por toma -Pausa cierra el microfono y Seguir abre uno nuevo, cada uno
//    con su fila 'oido'-.

import fs from 'fs'
import path from 'path'

export type PalabraFinal = { w: string; ini: number; fin: number; llegada: number }
export type OidoRegistro = { ms: number; inicio: number; ruta: string; muestrasPorTrozo: number }
export type CambioRenglones = { ms: number; inicios: number[] }
export type Ocurrencia = { tok: number; ini: number; fin: number; tipo: string; oido: string }
export type PausaEnergia = { desde: number; hasta: number }
export type TramoFuera = { desde: number; hasta: number; palabras: string }
export type SaltoAlineacion = { obs: number; de_sub: number; a_sub: number; ms: number }
export type EnergiaResumen = { piso_db: number; voz_db: number; umbral_db: number; ms: number }
export type OnsetDetalle = {
  onset: number
  tok: number
  palabra: string
  vosk_menos_energia: number
  pausa_ms: number
}

export type ResultadoVara = {
  registro: string
  camino: string | null
  inicio_audio_en_registro: number | null
  oidos: OidoRegistro[]
  tokens: number
  tokens_leibles: number
  tokens_con_tiempo: number
  palabras_vosk: number
  pares: number
  inserciones: number
  saltos: SaltoAlineacion[]
  tipos: Record<string, number>
  fuera: TramoFuera[]
  energia: EnergiaResumen | null
  pausas_300ms: number
  onsets: {
    n: number
    vosk_mediana_ms: number | null
    vosk_mediana_abs_ms: number | null
    vosk_p90_abs_ms: number | null
    detalle: OnsetDetalle[]
  }
  renglones: number[] | null
  renglones_cambios: CambioRenglones[]
  ocurrencias: Ocurrencia[]
  pausas: PausaEnergia[]
  palabras_guion: string[]
  alineacion: Array<{ w: string; ini: number; tok: number; p: number }>
  acotacion: boolean[]
}

export type AudioPcmEntrada = {
  pcm: Buffer
  inicioEnRegistroMs?: number
}

export function normalizarVara(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúñü\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function levenVara(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const d = new Int32Array(n + 1)
  for (let j = 0; j <= n; j++) d[j] = j
  for (let i = 1; i <= m; i++) {
    let prev = d[0]
    d[0] = i
    const ai = a.charCodeAt(i - 1)
    for (let j = 1; j <= n; j++) {
      const cur = d[j]
      const cost = ai === b.charCodeAt(j - 1) ? 0 : 1
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + cost)
      prev = cur
    }
  }
  return d[n]
}

export function similarVara(a: string, b: string): boolean {
  if (a === b) return true
  return levenVara(a, b) <= Math.max(1, Math.floor(Math.min(a.length, b.length) / 4))
}

const UNI = [
  '', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece',
  'catorce', 'quince', 'dieciseis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidos',
  'veintitres', 'veinticuatro', 'veinticinco', 'veintiseis', 'veintisiete', 'veintiocho', 'veintinueve'
]
const DEC = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa']
const CEN = [
  '', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos',
  'ochocientos', 'novecientos'
]

function menosDeMil(n: number): string[] {
  if (n === 0) return []
  if (n === 100) return ['cien']
  const r: string[] = []
  if (n >= 100) {
    r.push(CEN[Math.floor(n / 100)])
    n %= 100
  }
  if (n === 0) return r
  if (n < 30) return [...r, UNI[n]]
  r.push(DEC[Math.floor(n / 10)])
  if (n % 10) {
    r.push('y', UNI[n % 10])
  }
  return r
}

export function cifraEnPalabrasVara(p: string): string[] | null {
  if (!/^\d{1,4}$/.test(p)) return null
  const n = Number(p)
  if (n === 0) return ['cero']
  const m = Math.floor(n / 1000)
  const r = m === 1 ? ['mil'] : m > 1 ? [UNI[m], 'mil'] : []
  return [...r, ...menosDeMil(n % 1000)]
}

function percentileLineal(valores: number[], p: number): number | null {
  if (valores.length === 0) return null
  const s = [...valores].sort((a, b) => a - b)
  const pos = (p / 100) * (s.length - 1)
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  if (lo === hi) return s[lo]
  return s[lo] + (s[hi] - s[lo]) * (pos - lo)
}

function medianaLineal(valores: number[]): number | null {
  return percentileLineal(valores, 50)
}

export function analizarEnergiaPcm(
  audios: AudioPcmEntrada[],
  inicioBaseMs: number
): { energia: EnergiaResumen | null; pausas: PausaEnergia[] } {
  const validos = audios.filter((a) => a.pcm.length >= 320)
  if (validos.length === 0) return { energia: null, pausas: [] }

  // Para varios audios (Pausa + Seguir en ventana flotante), el umbral de voz se calcula sobre todo el audio
  // unido y las pausas de cada trozo se trasladan al reloj relativo al primer 'oido' -delta = inicio_k - inicio_0-.
  const segmentos: Array<{ db: Float64Array; deltaMs: number }> = []
  const todosDb: number[] = []
  const F = 160
  let totalFrames = 0

  for (let idx = 0; idx < validos.length; idx++) {
    const a = validos[idx]
    const nFrames = Math.floor(a.pcm.length / (F * 2))
    const db = new Float64Array(nFrames)
    for (let k = 0; k < nFrames; k++) {
      let sumSq = 0
      const baseByte = k * F * 2
      for (let s = 0; s < F; s++) {
        const sample = a.pcm.readInt16LE(baseByte + s * 2) / 32768.0
        sumSq += sample * sample
      }
      const val = 20 * Math.log10(Math.sqrt(sumSq / F) + 1e-9)
      db[k] = val
      todosDb.push(val)
    }
    const deltaMs = a.inicioEnRegistroMs !== undefined ? a.inicioEnRegistroMs - inicioBaseMs : 0
    segmentos.push({ db, deltaMs })
    totalFrames += nFrames
  }

  const piso = percentileLineal(todosDb, 10)
  const voz = percentileLineal(todosDb, 90)
  if (piso === null || voz === null) return { energia: null, pausas: [] }
  const umbral = piso + 0.35 * (voz - piso)
  const energia: EnergiaResumen = {
    piso_db: piso,
    voz_db: voz,
    umbral_db: umbral,
    ms: totalFrames * 10
  }

  const pausas: PausaEnergia[] = []
  for (const seg of segmentos) {
    const T = seg.db.length
    const activo = new Uint8Array(T)
    for (let k = 0; k < T; k++) activo[k] = seg.db[k] > umbral ? 1 : 0
    let k = 0
    while (k < T) {
      if (!activo[k]) {
        const a = k
        while (k < T && !activo[k]) k++
        if ((k - a) * 10 >= 300 && k < T) {
          const hastaWin = Math.min(T, k + 20)
          let sum = 0
          for (let q = k; q < hastaWin; q++) sum += activo[q]
          if (sum / (hastaWin - k) > 0.7) {
            pausas.push({ desde: a * 10 + seg.deltaMs, hasta: k * 10 + seg.deltaMs })
          }
        }
      } else {
        k++
      }
    }
  }
  pausas.sort((a, b) => a.desde - b.desde)
  return { energia, pausas }
}

// -G2, 08-12-2026- LOS TOKENS DEL GUION, como los ve la vara: acotaciones entre [] o () marcadas. Es el
// mismo recorrido que tenía calcularVara en línea -ver su «Antes:»-, ahora exportado para que las situaciones
// armadas -scripts/ilusion.ts, --situaciones- sepan qué token es cada palabra cruda del guion alterado.
// Cada token anota la línea del guion -cada fila «# |» de la cabecera- y el número de palabra cruda
// -separada por espacios- de la que salió: con eso G2 comprueba que palabra y token van 1 a 1 antes de
// mover nada.
export type TokenGuionVara = { w: string; acot: boolean; linea: number; palabra: number }

export function tokensDeGuionVara(guion: string[]): TokenGuionVara[] {
  const tokens: TokenGuionVara[] = []
  let acot = false
  for (let li = 0; li < guion.length; li++) {
    const frags = guion[li].trim().split(/\s+/).filter(Boolean)
    for (let pi = 0; pi < frags.length; pi++) {
      const frag = frags[pi]
      let buf = ''
      const cerrar = () => {
        const n = normalizarVara(buf)
        if (n) tokens.push({ w: n, acot, linea: li, palabra: pi })
        buf = ''
      }
      for (const ch of frag) {
        if (ch === '[' || ch === '(') {
          cerrar()
          acot = true
        } else if (ch === ']' || ch === ')') {
          cerrar()
          acot = false
        } else {
          buf += ch
        }
      }
      cerrar()
    }
  }
  return tokens
}

export function calcularVara(
  textoRegistro: string,
  audios: AudioPcmEntrada[] = [],
  opciones: { registroNombre?: string } = {}
): ResultadoVara {
  const guion: string[] = []
  const finales: PalabraFinal[] = []
  const oidos: OidoRegistro[] = []
  const renglonesCambios: CambioRenglones[] = []
  let renglones: number[] | null = null
  let camino: string | null = null

  for (const raw of textoRegistro.split(/\r?\n/)) {
    const l = raw.replace(/\r$/, '')
    if (l.startsWith('# | ')) {
      guion.push(l.slice(4))
      continue
    }
    if (l.startsWith('# |')) {
      guion.push(l.slice(3))
      continue
    }
    const camM = /^# camino:\s*(\S+)/.exec(l)
    if (camM) {
      camino = camM[1]
      continue
    }
    const c = l.split('\t')
    if (c.length < 3) continue
    const msLinea = Number(c[0])
    if (c[1] === 'palabras' && c[2].startsWith('FINAL: ')) {
      for (const p of c[2].slice(7).split(' ')) {
        const m = /^(.*)@(-?\d+)-(-?\d+)$/.exec(p)
        if (m) {
          const w = normalizarVara(m[1])
          if (w) {
            finales.push({
              w,
              ini: Number(m[2]),
              fin: Number(m[3]),
              llegada: msLinea
            })
          }
        }
      }
    } else if (c[1] === 'oido') {
      const mIni = /inicio=(-?\d+)/.exec(c[2])
      const mTrozo = /trozo=(\d+)/.exec(c[2])
      const mRuta = /ruta=(\S+)/.exec(c[2])
      if (mIni) {
        oidos.push({
          ms: Number.isFinite(msLinea) ? msLinea : 0,
          inicio: Number(mIni[1]),
          muestrasPorTrozo: mTrozo ? Number(mTrozo[1]) : 0,
          ruta: mRuta ? mRuta[1] : ''
        })
      }
    } else if (c[1] === 'renglones') {
      const inicios = c[2].trim().split(/\s+/).filter(Boolean).map(Number)
      renglones = inicios
      if (Number.isFinite(msLinea)) {
        renglonesCambios.push({ ms: msLinea, inicios })
      }
    }
  }

  const inicio = oidos.length > 0 ? oidos[0].inicio : null

  // tokens del guion, igual que vara.py: acotaciones entre [] o () marcadas
  // -G2, 08-12-2026- El recorrido se movió a tokensDeGuionVara -arriba-, sin cambiar nada, para que el
  // guion alterado de scripts/ilusion.ts se arme con exactamente los mismos tokens que ve la vara.
  // Antes: el mismo recorrido estaba aquí, en línea:
  //   const tokens: Array<{ w: string; acot: boolean }> = []
  //   let acot = false
  //   for (const linea of guion) {
  //     for (const frag of linea.trim().split(/\s+/).filter(Boolean)) {
  //       let buf = ''
  //       const cerrar = () => {
  //         const n = normalizarVara(buf)
  //         if (n) tokens.push({ w: n, acot })
  //         buf = ''
  //       }
  //       for (const ch of frag) {
  //         if (ch === '[' || ch === '(') {
  //           cerrar()
  //           acot = true
  //         } else if (ch === ']' || ch === ')') {
  //           cerrar()
  //           acot = false
  //         } else {
  //           buf += ch
  //         }
  //       }
  //       cerrar()
  //     }
  //   }
  const tokens: Array<{ w: string; acot: boolean }> = tokensDeGuionVara(guion)
  const N = tokens.length

  // sub-tokens: una cifra se compara con las palabras con que se dice -«1971» = mil novecientos setenta y uno-
  const sub: string[] = []
  const subTok: number[] = []
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    const formas = cifraEnPalabrasVara(t.w)
    for (const w of formas ?? [t.w]) {
      sub.push(w)
      subTok.push(i)
    }
  }
  const S = sub.length
  const subAcot = subTok.map((k) => tokens[k].acot)

  // ---------- 1. Vosk contra el guion, con saltos ----------
  const M_EXACTA = 3.0
  const M_EXACTA_CORTA = 1.5
  const M_PARECIDA = 2.0
  const M_OTRA = -1.0
  const INSERCION = -0.6
  const RELEER = 3.0
  const RELEER_MAX = 20
  const SALTO = 14.0

  const C = new Float64Array(S + 1)
  for (let k = 0; k < S; k++) {
    C[k + 1] = C[k] + (subAcot[k] ? 0.0 : 1.0)
  }
  const obs = finales
  const Mo = obs.length

  function puntajePar(w: string, s: string): number {
    if (w === s) return s.length >= 4 ? M_EXACTA : M_EXACTA_CORTA
    if (w.length >= 4 && s.length >= 4 && similarVara(w, s)) return M_PARECIDA
    return M_OTRA
  }

  const unicasSet = new Set(sub)
  const unicas = Array.from(unicasSet).sort()
  const posU = new Map<string, number>()
  unicas.forEach((u, k) => posU.set(u, k))
  const subIdx = new Int32Array(S)
  for (let k = 0; k < S; k++) subIdx[k] = posU.get(sub[k])!
  const cacheFila = new Map<string, Float64Array>()
  function puntajeFila(w: string): Float64Array {
    let f = cacheFila.get(w)
    if (!f) {
      const porUnica = new Float64Array(unicas.length)
      for (let u = 0; u < unicas.length; u++) porUnica[u] = puntajePar(w, unicas[u])
      f = new Float64Array(S)
      for (let k = 0; k < S; k++) f[k] = porUnica[subIdx[k]]
      cacheFila.set(w, f)
    }
    return f
  }

  const NEG = -1e9
  const stride = S + 1
  const desdeDel = new Int32Array((Mo + 1) * stride)
  const origen = new Int32Array((Mo + 1) * stride)
  const eleccion = new Int8Array((Mo + 1) * stride)

  let prev = new Float64Array(stride)
  prev[0] = 0.0
  for (let j = 1; j <= S; j++) prev[j] = -SALTO

  const pasadaBorrado = (fila: Float64Array, i: number, out: Float64Array) => {
    const base = i * stride
    let maxVal = -Infinity
    let maxIdx = 0
    for (let j = 0; j <= S; j++) {
      const v = fila[j] + C[j]
      if (v > maxVal) maxVal = v
      if (v >= maxVal - 1e-9) maxIdx = j
      desdeDel[base + j] = maxIdx
      out[j] = maxVal - C[j]
    }
  }

  let cur = new Float64Array(stride)
  pasadaBorrado(prev, 0, cur)
  prev = cur

  const pj = new Float64Array(stride)
  const src = new Int32Array(stride)
  const nueva = new Float64Array(stride)

  for (let i = 0; i < Mo; i++) {
    for (let j = 0; j <= S; j++) {
      pj[j] = prev[j]
      src[j] = j
    }
    for (let d = 1; d <= RELEER_MAX; d++) {
      const lim = S + 1 - d
      for (let j = 0; j < lim; j++) {
        const cand = prev[j + d] - RELEER
        if (cand > pj[j] + 1e-9) {
          pj[j] = cand
          src[j] = j + d
        }
      }
    }
    let g = 0
    let maxPrev = prev[0]
    for (let j = 1; j <= S; j++) {
      if (prev[j] > maxPrev) {
        maxPrev = prev[j]
        g = j
      }
    }
    const candSalto = maxPrev - SALTO
    for (let j = 0; j <= S; j++) {
      if (candSalto > pj[j] + 1e-9) {
        pj[j] = candSalto
        src[j] = g
      }
    }

    const sc = puntajeFila(obs[i].w)
    const rowBase = (i + 1) * stride

    // j = 0: solo insercion es valida (m[0] = NEG)
    const ins0 = pj[0] + INSERCION
    if (NEG >= ins0) {
      nueva[0] = NEG
      eleccion[rowBase] = 1
      origen[rowBase] = 0
    } else {
      nueva[0] = ins0
      eleccion[rowBase] = 2
      origen[rowBase] = src[0]
    }
    for (let j = 1; j <= S; j++) {
      const mj = pj[j - 1] + sc[j - 1]
      const ins = pj[j] + INSERCION
      if (mj >= ins) {
        nueva[j] = mj
        eleccion[rowBase + j] = 1
        origen[rowBase + j] = src[j - 1]
      } else {
        nueva[j] = ins
        eleccion[rowBase + j] = 2
        origen[rowBase + j] = src[j]
      }
    }
    cur = new Float64Array(stride)
    pasadaBorrado(nueva, i + 1, cur)
    prev = cur
  }

  let jBest = 0
  let maxFin = prev[0]
  for (let j = 1; j <= S; j++) {
    if (prev[j] > maxFin) {
      maxFin = prev[j]
      jBest = j
    }
  }

  const pares: Array<[number, number, number]> = []
  const inserciones: number[] = []
  const saltos: SaltoAlineacion[] = []
  let j = jBest
  for (let i = Mo; i >= 1; i--) {
    const rowBase = i * stride
    j = desdeDel[rowBase + j]
    let llegada: number
    if (eleccion[rowBase + j] === 1) {
      pares.push([i - 1, j - 1, puntajePar(obs[i - 1].w, sub[j - 1])])
      llegada = j - 1
    } else {
      inserciones.push(i - 1)
      llegada = j
    }
    const k = origen[rowBase + j]
    if (k !== llegada) {
      saltos.push({ obs: i - 1, de_sub: k, a_sub: llegada, ms: obs[i - 1].ini })
    }
    j = k
  }
  pares.reverse()
  inserciones.reverse()
  saltos.reverse()

  let ocurrencias: Ocurrencia[] = []
  for (const [io, js, sc] of pares) {
    const tok = subTok[js]
    const primeraSub = js === 0 || subTok[js - 1] !== tok
    if (!primeraSub) continue
    const tipo =
      sc === M_EXACTA || sc === M_EXACTA_CORTA ? 'exacta' : sc === M_PARECIDA ? 'parecida' : 'sustituida'
    ocurrencias.push({ tok, ini: obs[io].ini, fin: obs[io].fin, tipo, oido: obs[io].w })
  }
  const cifrasSinInicio = new Map<string, Ocurrencia>()
  for (const [io, js] of pares) {
    const tok = subTok[js]
    if (!ocurrencias.some((o) => o.tok === tok && Math.abs(o.ini - obs[io].ini) < 3000)) {
      const clave = `${tok}_${Math.floor(obs[io].ini / 3000)}`
      if (!cifrasSinInicio.has(clave)) {
        cifrasSinInicio.set(clave, {
          tok,
          ini: obs[io].ini,
          fin: obs[io].fin,
          tipo: 'cifra-parcial',
          oido: obs[io].w
        })
      }
    }
  }
  ocurrencias.push(...cifrasSinInicio.values())
  ocurrencias.sort((a, b) => a.ini - b.ini)

  // tokens comidos dentro de una corrida en orden: se interpolan si el hueco es de 1 a 3 tokens
  const interp: Ocurrencia[] = []
  for (let i = 0; i + 1 < ocurrencias.length; i++) {
    const a = ocurrencias[i]
    const b = ocurrencias[i + 1]
    const hueco = b.tok - a.tok - 1
    if (hueco >= 1 && hueco <= 3 && b.ini > a.ini) {
      for (let q = 1; q <= hueco; q++) {
        if (tokens[a.tok + q].acot) continue
        const t = a.ini + ((b.ini - a.ini) * q) / (hueco + 1)
        interp.push({ tok: a.tok + q, ini: Math.trunc(t), fin: Math.trunc(t), tipo: 'interpolada', oido: '' })
      }
    }
  }
  ocurrencias = [...ocurrencias, ...interp].sort((a, b) => a.ini - b.ini)

  // tramos fuera del guion: palabras de mas seguidas que duran 1 s o mas
  const fuera: TramoFuera[] = []
  let run: number[] = []
  for (const k of [...inserciones, null]) {
    if (k !== null && run.length > 0 && k === run[run.length - 1] + 1) {
      run.push(k)
      continue
    }
    if (run.length > 0) {
      const a = obs[run[0]].ini
      const b = obs[run[run.length - 1]].fin
      if (b - a >= 1000) {
        fuera.push({ desde: a, hasta: b, palabras: run.map((q) => obs[q].w).join(' ') })
      }
    }
    run = k !== null ? [k] : []
  }

  // ---------- 2. Energia (soporta 1 o varios audios) ----------
  const audiosConInicio = audios.map((a, idx) => ({
    pcm: a.pcm,
    inicioEnRegistroMs: a.inicioEnRegistroMs ?? (oidos[idx]?.inicio ?? inicio ?? 0)
  }))
  const { energia, pausas } = analizarEnergiaPcm(audiosConInicio, inicio ?? 0)

  // ---------- comprobaciones ----------
  const onsets: OnsetDetalle[] = []
  for (const p of pausas) {
    const on = p.hasta
    // En tomas flotantes con inicio > 0, o.ini ya viene en el reloj del registro mientras que
    // p.hasta esta relativo al inicio del primer audio. En las tomas de noviembre (inicio < 0),
    // vara.py comparo o.ini directo contra p.hasta. Para mantener compatibilidad exacta con vara2-*.json
    // y soportar ventanas con inicio grande, si camino === 'flotante' comparamos en reloj del registro.
    const onComp = camino === 'flotante' ? on + (inicio ?? 0) : on
    const cand = ocurrencias.filter((o) => o.tipo !== 'interpolada' && Math.abs(o.ini - onComp) <= 600)
    if (cand.length > 0) {
      let mejor = cand[0]
      for (const o of cand) {
        if (Math.abs(o.ini - onComp) < Math.abs(mejor.ini - onComp)) mejor = o
      }
      onsets.push({
        onset: on,
        tok: mejor.tok,
        palabra: tokens[mejor.tok].w,
        vosk_menos_energia: mejor.ini - onComp,
        pausa_ms: p.hasta - p.desde
      })
    }
  }

  const leidos = new Set<number>()
  for (let i = 0; i < N; i++) if (!tokens[i].acot) leidos.add(i)
  const conTiempo = new Set<number>()
  for (const o of ocurrencias) if (leidos.has(o.tok)) conTiempo.add(o.tok)
  const tipos: Record<string, number> = {}
  for (const o of ocurrencias) tipos[o.tipo] = (tipos[o.tipo] ?? 0) + 1

  const voskDiffs = onsets.map((o) => o.vosk_menos_energia)
  const voskAbs = voskDiffs.map((x) => Math.abs(x))

  return {
    registro: opciones.registroNombre ?? '',
    camino,
    inicio_audio_en_registro: inicio,
    oidos,
    tokens: N,
    tokens_leibles: leidos.size,
    tokens_con_tiempo: conTiempo.size,
    palabras_vosk: Mo,
    pares: pares.length,
    inserciones: inserciones.length,
    saltos,
    tipos,
    fuera,
    energia,
    pausas_300ms: pausas.length,
    onsets: {
      n: onsets.length,
      vosk_mediana_ms: medianaLineal(voskDiffs),
      vosk_mediana_abs_ms: medianaLineal(voskAbs),
      vosk_p90_abs_ms: percentileLineal(voskAbs, 90),
      detalle: onsets
    },
    renglones,
    renglones_cambios: renglonesCambios,
    ocurrencias,
    pausas,
    palabras_guion: tokens.map((t) => t.w),
    alineacion: [
      ...pares.map(([io, js, sc]) => ({ w: obs[io].w, ini: obs[io].ini, tok: subTok[js], p: sc })),
      ...inserciones.map((io) => ({ w: obs[io].w, ini: obs[io].ini, tok: -1, p: 0 }))
    ],
    acotacion: tokens.map((t) => t.acot)
  }
}

const esPrincipal =
  !process.env.VITEST &&
  process.env.SIGO_VARA_CLI === '1'
if (esPrincipal) {
  const [registro, pcmPath, salida] = process.argv.slice(2)
  if (!registro || !salida) {
    console.error('Uso: npx vite-node scripts/vara.ts <registro.motor.txt> <audio.pcm o -> <salida.json>')
    process.exit(1)
  }
  const texto = fs.readFileSync(registro, 'utf8')
  const audios: AudioPcmEntrada[] =
    pcmPath && pcmPath !== '-' ? pcmPath.split(',').map((p) => ({ pcm: fs.readFileSync(p) })) : []
  const res = calcularVara(texto, audios, { registroNombre: registro })
  fs.writeFileSync(salida, JSON.stringify(res, null, 1), 'utf8')
  const resumen: Record<string, unknown> = { ...res }
  delete resumen.ocurrencias
  delete resumen.pausas
  delete resumen.renglones
  delete resumen.renglones_cambios
  delete resumen.palabras_guion
  delete resumen.acotacion
  resumen.onsets = { ...res.onsets, detalle: undefined }
  console.log(JSON.stringify(resumen, null, 1))
}
