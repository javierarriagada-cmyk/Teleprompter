// LOS NUMEROS DE LA ILUSION -METODO 2026-12-.
//
// Portado desde teleprom/Motor de Sigo/metodo-2026-12/ilusion.ts a scripts/ilusion.ts (`npm run ilusion`).
// En G1 mide 'telefono' y 'banco' (tabla 2.3: como parte hoy el motor), sin modelo ni cifraEnPalabras.
// Soporta tomas con varios audios (Pausa + Seguir en la ventana flotante) y renglones dinamicos.
//
// Uso:
//   npm run ilusion                       -> mide las 7 tomas de banco-nov/tanda-1
//   npm run ilusion -- <reg1> [<reg2>...] -> mide registros puntuales (buscando .pcm en carpeta vecina o con --pcm)

import fs from 'fs'
import path from 'path'
import { execSync } from 'child_process'
import { leerCorpus, repetirLectura } from '../src/lib/repetidor'
import { anclaCompensada, crearCompensacion } from '../src/lib/compensacion'
import { indiceDeRenglon, Renglon } from '../src/lib/renglones'
import { moverResorte, omegaParaAsentar } from '../src/lib/deslizar'
import { avanzarTrabado, calcularScrollTop } from '../src/components/TeleprompterView'
import { calcularVara, type AudioPcmEntrada, type ResultadoVara } from './vara'

export type CuadroIlusion = { ms: number; pos: number; trabado: number; scroll: number; vista?: number }

const DIR_NOV_DEFECTO = 'C:/Users/56990/Desktop/teleprom/02-lecturas/banco-nov/tanda-1'
const MS_MUESTRA = 100
const PAUSA_MIN_MS = 700
const MS_TRAS_PAUSA = 1000
const MS_TRAS_FUERA = 3000

export function leerCuadrosTelefono(texto: string): CuadroIlusion[] {
  const crudos: CuadroIlusion[] = []
  for (const l of texto.split(/\r?\n/)) {
    const c = l.split('\t')
    if (c.length < 3 || c[1] !== 'cuadro') continue
    const v = (k: string) => {
      const m = new RegExp(k + '=(-?[\\d.]+)').exec(c[2])
      return m ? Number(m[1]) : NaN
    }
    crudos.push({ ms: Number(c[0]), pos: v('pos'), trabado: v('trabado'), scroll: v('scroll') })
  }
  return crudos
}

type RenglonesEnTiempo = Array<{ ms: number; inicios: number[]; renglones: Renglon[] }>

function armarRenglonesEnTiempo(v: ResultadoVara, filaPx: number): RenglonesEnTiempo {
  const n = v.palabras_guion.length
  const convertir = (inicios: number[]): Renglon[] =>
    inicios.map((desde, k) => ({
      top: k * filaPx,
      alto: filaPx,
      desdeToken: desde,
      hastaToken: k + 1 < inicios.length ? inicios[k + 1] - 1 : Math.max(desde, n - 1)
    }))

  if (v.renglones_cambios.length > 0) {
    return v.renglones_cambios.map((rc) => ({
      ms: rc.ms,
      inicios: rc.inicios,
      renglones: convertir(rc.inicios)
    }))
  }
  const base = v.renglones ?? [0]
  return [{ ms: 0, inicios: base, renglones: convertir(base) }]
}

function indiceVersionRenglones(lista: RenglonesEnTiempo, t: number): number {
  let idx = 0
  for (let i = 1; i < lista.length; i++) {
    if (lista[i].ms <= t) idx = i
    else break
  }
  return idx
}

export function simularVista(texto: string, renglonesTiempo: RenglonesEnTiempo, filaPx: number): CuadroIlusion[] {
  const corpus = leerCorpus(texto)
  const rep = repetirLectura(corpus, { comoElTelefono: true })
  const comp = crearCompensacion()
  const omega = omegaParaAsentar(250)
  let trabado: number | null = null
  let scroll: number | null = null
  let vel = 0
  let msPrevio: number | null = null
  let prevVer = -1
  const r: CuadroIlusion[] = []
  for (const s of rep.serie) {
    const ver = indiceVersionRenglones(renglonesTiempo, s.ms)
    const renglones = renglonesTiempo[ver].renglones
    if (ver !== prevVer && trabado !== null && trabado >= renglones.length) {
      trabado = Math.max(0, renglones.length - 1)
    }
    prevVer = ver
    const ancla = anclaCompensada(comp, {
      posicion: s.pos,
      ultimoCalce: s.calce,
      siguiendo: s.estado === 'SIGUIENDO' && s.freno === null,
      tMs: s.ms
    })
    trabado = avanzarTrabado(trabado, indiceDeRenglon(renglones, ancla), ancla, renglones)
    const objetivo = calcularScrollTop(renglones[trabado].top, 0, filaPx)
    const dt = msPrevio === null ? 16 : Math.min(100, s.ms - msPrevio)
    if (scroll === null || s.aMano) {
      scroll = objetivo
      vel = 0
    } else {
      const e = moverResorte({ posicion: scroll, velocidad: vel }, objetivo, dt, omega)
      scroll = e.posicion
      vel = e.velocidad
    }
    msPrevio = s.ms
    r.push({ ms: s.ms, pos: s.pos, vista: ancla, trabado, scroll })
  }
  return r
}

function verdad(v: ResultadoVara) {
  // En tomas historicas de noviembre (camino !== 'flotante'), ilusion.ts sumaba inicio_audio_en_registro
  // a ocurrencias (un corrimiento de -109 a -230 ms). En la ventana flotante (camino === 'flotante'),
  // activarDiagnostico corre antes de la cuenta 3-2-1 y anotarPalabras ya escribe en msDelRegistro, asi
  // que sumar inicio (~+3000 ms) duplicaria el desplazamiento.
  const offsetOcc = v.camino === 'flotante' ? 0 : (v.inicio_audio_en_registro ?? 0)
  const occ = [...v.ocurrencias]
    .sort((a, b) => a.ini - b.ini)
    .map((o) => ({ ...o, ini: o.ini + offsetOcc, fin: o.fin + offsetOcc }))

  function x(t: number): number | null {
    let lo = 0
    let hi = occ.length - 1
    let i = -1
    while (lo <= hi) {
      const m = (lo + hi) >> 1
      if (occ[m].ini <= t) {
        i = m
        lo = m + 1
      } else {
        hi = m - 1
      }
    }
    if (i < 0) return null
    const o = occ[i]
    const sig = occ[i + 1]
    let dur: number
    if (sig && sig.tok === o.tok + 1 && sig.ini - o.ini <= 1500) dur = sig.ini - o.ini
    else dur = Math.max(150, o.fin - o.ini)
    return o.tok + Math.min(1, Math.max(0, (t - o.ini) / dur))
  }
  return { occ, x }
}

function repetidos(palabras: string[]): Set<number> {
  const vistos = new Map<string, number[]>()
  for (let i = 0; i + 2 < palabras.length; i++) {
    const k = palabras.slice(i, i + 3).join(' ')
    if (!vistos.has(k)) vistos.set(k, [])
    vistos.get(k)!.push(i)
  }
  const r = new Set<number>()
  for (const [, ini] of vistos) {
    if (ini.length > 1) {
      for (const i of ini) {
        r.add(i)
        r.add(i + 1)
        r.add(i + 2)
      }
    }
  }
  return r
}

export function medirTramoExtra(texto: string): { n: number; mediana_ms: number | null; p90_ms: number | null } {
  // Mide el tramo extra desde que el evento sale del nativo hasta que la pagina lo anota:
  // ms de 'oyo' menos 'nativo=' de la fila 'llegada' correspondiente (inmediatamente anterior).
  const diffs: number[] = []
  let ultimaLlegadaNativo: number | null = null
  let ultimaLlegadaFinal: boolean | null = null
  for (const l of texto.split(/\r?\n/)) {
    const c = l.split('\t')
    if (c.length < 3) continue
    const ms = Number(c[0])
    if (!Number.isFinite(ms)) continue
    if (c[1] === 'llegada') {
      const m = /nativo=(-?\d+)/.exec(c[2])
      if (m) {
        ultimaLlegadaNativo = Number(m[1])
        ultimaLlegadaFinal = c[2].startsWith('FINAL')
      }
    } else if (c[1] === 'oyo' && ultimaLlegadaNativo !== null) {
      const esFinal = c[2].startsWith('FINAL')
      if (ultimaLlegadaFinal === esFinal) {
        diffs.push(ms - ultimaLlegadaNativo)
      }
      ultimaLlegadaNativo = null
      ultimaLlegadaFinal = null
    }
  }
  if (diffs.length === 0) return { n: 0, mediana_ms: null, p90_ms: null }
  const s = [...diffs].sort((a, b) => a - b)
  const pick = (p: number) => s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]
  return { n: diffs.length, mediana_ms: pick(50), p90_ms: pick(90) }
}

type Muestra = { t: number; x: number; tok: number; pos: number; aw: number; ar: number; sit: string }

export function medirIlusion(cuadros: CuadroIlusion[], v: ResultadoVara, nombre: string, filaPx = 24 * 1.4) {
  const P = (cu: CuadroIlusion) => cu.vista ?? cu.pos
  const { occ, x } = verdad(v)
  const renglonesTiempo = armarRenglonesEnTiempo(v, filaPx)
  const renglonDe = (tok: number, t: number) => {
    const ren = renglonesTiempo[indiceVersionRenglones(renglonesTiempo, t)].inicios
    let lo = 0
    let hi = ren.length - 1
    let r = 0
    while (lo <= hi) {
      const m = (lo + hi) >> 1
      if (ren[m] <= tok) {
        r = m
        lo = m + 1
      } else {
        hi = m - 1
      }
    }
    return r
  }

  const rep = repetidos(v.palabras_guion)
  const ins = v.inicio_audio_en_registro ?? 0
  const pausas = v.pausas
    .filter((p) => p.hasta - p.desde >= PAUSA_MIN_MS)
    .map((p) => ({ desde: p.desde + ins, hasta: p.hasta + ins }))
  const fuera = v.fuera.map((f) => ({ desde: f.desde + ins, hasta: f.hasta + ins }))

  const muestras: Muestra[] = []
  if (occ.length > 0 && cuadros.length > 0) {
    const t0 = occ[0].ini
    const t1 = occ[occ.length - 1].ini + 1000
    let c = 0
    for (let t = t0; t <= t1; t += MS_MUESTRA) {
      while (c + 1 < cuadros.length && cuadros[c + 1].ms <= t) c++
      const cu = cuadros[c]
      if (!cu || cu.ms > t) continue
      const xv = x(t)
      if (xv === null) continue
      const tok = Math.floor(xv)
      let sit = 'literal'
      if (fuera.some((f) => t >= f.desde && t <= f.hasta + MS_TRAS_FUERA)) sit = 'improvisacion'
      else if (pausas.some((p) => t >= p.desde && t <= p.hasta + MS_TRAS_PAUSA)) sit = 'pausa'
      else if (rep.has(tok)) sit = 'repetida'
      muestras.push({ t, x: xv, tok, pos: P(cu), aw: P(cu) - xv, ar: cu.trabado - renglonDe(tok, t), sit })
    }
  }

  // retroceso visible: el renglon vivo baja
  const retrocesos: Array<{ t: number; renglones: number; justificado: boolean }> = []
  for (let i = 1; i < cuadros.length; i++) {
    if (cuadros[i].trabado < cuadros[i - 1].trabado) {
      const t = cuadros[i].ms
      const antes = x(t - 2000)
      const despues = x(t + 500)
      const justificado = antes !== null && despues !== null && despues < antes - 2
      retrocesos.push({ t, renglones: cuadros[i - 1].trabado - cuadros[i].trabado, justificado })
    }
  }

  // salto (G1): solo cuenta el renglon vivo que avanza 2 o mas de golpe sin que la voz lo haga.
  // Si el cambio coincide con un cambio de disposicion de renglones (redimension de ventana), no cuenta.
  const saltos: Array<{ t: number; renglones: number; palabras: number; voz: number }> = []
  for (let i = 1; i < cuadros.length; i++) {
    const dRen = cuadros[i].trabado - cuadros[i - 1].trabado
    if (dRen >= 2) {
      const verPrev = indiceVersionRenglones(renglonesTiempo, cuadros[i - 1].ms)
      const verNow = indiceVersionRenglones(renglonesTiempo, cuadros[i].ms)
      if (verPrev !== verNow) continue
      const dp = P(cuadros[i]) - P(cuadros[i - 1])
      const xa = x(cuadros[i - 1].ms)
      const xb = x(cuadros[i].ms + 1000)
      const voz = xa !== null && xb !== null ? xb - xa : NaN
      if (!(voz >= dp - 1)) {
        if (!saltos.length || cuadros[i].ms - saltos[saltos.length - 1].t > 1500) {
          saltos.push({ t: cuadros[i].ms, renglones: dRen, palabras: dp, voz })
        }
      }
    }
  }

  // tiempo quieto: la voz avanzo 1,5 palabras o mas en el ultimo segundo y la pantalla menos de 0,25
  let quietas = 0
  let hablando = 0
  let racha = 0
  let peorRacha = 0
  const porT = new Map(muestras.map((m) => [m.t, m]))
  for (const m of muestras) {
    const a = porT.get(m.t - 1000)
    if (!a || m.sit === 'pausa' || m.sit === 'improvisacion') {
      racha = 0
      continue
    }
    if (m.x - a.x >= 1.5) {
      hablando++
      if (m.pos - a.pos < 0.25) {
        quietas++
        racha += MS_MUESTRA
        peorRacha = Math.max(peorRacha, racha)
      } else {
        racha = 0
      }
    } else {
      racha = 0
    }
  }

  // latencia al retomar tras una pausa
  const latencias: number[] = []
  const derivas: number[] = []
  const posEn = (t: number) => {
    if (cuadros.length === 0) return 0
    let k = 0
    for (let i = 0; i < cuadros.length && cuadros[i].ms <= t; i++) k = i
    return P(cuadros[k])
  }
  for (const p of pausas) {
    const primera = occ.find((o) => o.ini >= p.hasta - 300 && o.tipo !== 'interpolada')
    if (!primera || primera.ini - p.hasta > 800) continue
    const pAntes = posEn(p.desde)
    const pFin = posEn(primera.ini)
    derivas.push(pFin - pAntes)
    const meta = pFin + 0.5
    const mov = cuadros.find((cu) => cu.ms >= primera.ini && P(cu) >= meta)
    if (mov) latencias.push(mov.ms - primera.ini)
  }

  // cambio de renglon: cuando la voz entra a un renglon nuevo viniendo del anterior
  const cambios: number[] = []
  const cambiosAntes: number[] = []
  {
    let prevL = -1
    let prevVer = -1
    let k = 0
    let prevFin = -Infinity
    for (const o of occ) {
      if (o.tipo === 'interpolada') continue
      const ver = indiceVersionRenglones(renglonesTiempo, o.ini)
      const L = renglonDe(o.tok, o.ini)
      if (ver === prevVer && L === prevL + 1 && L >= 1) {
        while (k < cuadros.length && cuadros[k].ms < o.ini - 6000) k++
        let q = k
        let t: number | null = null
        while (q < cuadros.length && cuadros[q].ms <= o.ini + 20000) {
          if (cuadros[q].trabado >= L) {
            t = cuadros[q].ms
            break
          }
          q++
        }
        if (t !== null) {
          cambios.push(t - o.ini)
          cambiosAntes.push(t - prevFin)
        }
      }
      prevL = L
      prevVer = ver
      prevFin = o.fin
    }
  }

  const sits = ['literal', 'repetida', 'pausa', 'improvisacion', 'todas']
  const tabla: Record<string, any> = {}
  const pct = (n: number, d: number) => (d ? Math.round((1000 * n) / d) / 10 : null)
  const per = (a: number[], p: number) => {
    if (!a.length) return null
    const s = [...a].sort((x, y) => x - y)
    return Math.round(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] * 100) / 100
  }
  for (const s of sits) {
    const ms = s === 'todas' ? muestras : muestras.filter((m) => m.sit === s)
    if (!ms.length) {
      tabla[s] = { segundos: 0 }
      continue
    }
    const aw = ms.map((m) => m.aw)
    let ra = 0
    let pa = 0
    let rt = 0
    let pt = 0
    let prevT = -1
    for (const m of ms) {
      const seguido = m.t - prevT === MS_MUESTRA
      ra = m.aw >= 3 ? (seguido ? ra : 0) + MS_MUESTRA : 0
      rt = m.aw <= -4 ? (seguido ? rt : 0) + MS_MUESTRA : 0
      pa = Math.max(pa, ra)
      pt = Math.max(pt, rt)
      prevT = m.t
    }
    tabla[s] = {
      segundos: ms.length / 10,
      adelanto_mediana: per(aw, 50),
      adelanto_p10: per(aw, 10),
      adelanto_p90: per(aw, 90),
      pct_adelantada_2: pct(aw.filter((a) => a >= 2).length, aw.length),
      pct_atrasada_3: pct(aw.filter((a) => a <= -3).length, aw.length),
      peor_adelanto: Math.round(Math.max(...aw) * 10) / 10,
      peor_atraso: Math.round(Math.min(...aw) * 10) / 10,
      racha_adelanto3_s: pa / 1000,
      racha_atraso4_s: pt / 1000,
      renglon_igual: pct(ms.filter((m) => m.ar === 0).length, ms.length),
      renglon_atras1: pct(ms.filter((m) => m.ar === -1).length, ms.length),
      renglon_atras2mas: pct(ms.filter((m) => m.ar <= -2).length, ms.length),
      renglon_adelante: pct(ms.filter((m) => m.ar >= 1).length, ms.length)
    }
  }

  const min = muestras.length / 600
  return {
    nombre,
    minutos: Math.round(min * 100) / 100,
    tabla,
    retrocesos_visibles: retrocesos.length,
    retrocesos_injustificados: retrocesos.filter((r) => !r.justificado).length,
    retrocesos_detalle: retrocesos.slice(0, 12),
    peores: [...muestras]
      .sort((a, b) => Math.abs(b.aw) - Math.abs(a.aw))
      .filter((m, i, arr) => arr.findIndex((z) => Math.abs(z.t - m.t) < 20000) === i)
      .slice(0, 6)
      .map((m) => ({ t: Math.round(m.t / 100) / 10, x: Math.round(m.x * 10) / 10, pos: Math.round(m.pos * 10) / 10, sit: m.sit })),
    saltos_injustificados: saltos.length,
    saltos_detalle: saltos.slice(0, 12),
    quieto_pct_hablando: pct(quietas, hablando),
    quieto_peor_racha_s: peorRacha / 1000,
    pausas_medidas: latencias.length,
    latencia_retomar_mediana_ms: per(latencias, 50),
    latencia_retomar_max_ms: latencias.length ? Math.max(...latencias) : null,
    cambio_renglon_n: cambios.length,
    cambio_renglon_mediana_ms: per(cambios, 50),
    cambio_renglon_p10_ms: per(cambios, 10),
    cambio_renglon_p90_ms: per(cambios, 90),
    cambio_renglon_antes_pct: pct(cambiosAntes.filter((d) => d < -300).length, cambiosAntes.length),
    cambio_renglon_tarde_pct: pct(cambios.filter((d) => d > 700).length, cambios.length),
    deriva_en_pausa_max_palabras: derivas.length ? Math.round(Math.max(...derivas) * 100) / 100 : null
  }
}

export function evaluarRegistroIlusion(
  texto: string,
  audios: AudioPcmEntrada[] = [],
  opciones: { registroNombre?: string } = {}
) {
  const v = calcularVara(texto, audios, opciones)
  const letraM = /^# letra:\s*([\d.]+)/m.exec(texto)
  const letra = letraM ? Number(letraM[1]) : 24
  const filaPx = letra * 1.4
  const renglonesTiempo = armarRenglonesEnTiempo(v, filaPx)
  const tel = leerCuadrosTelefono(texto)
  const sim = simularVista(texto, renglonesTiempo, filaPx)
  const r1 = medirIlusion(tel, v, 'telefono', filaPx)
  const r2 = medirIlusion(sim, v, 'banco', filaPx)
  const tramoExtra = medirTramoExtra(texto)
  return {
    registro: opciones.registroNombre ?? '',
    camino: v.camino,
    tramo_extra: tramoExtra,
    vara: {
      tokens: v.tokens,
      tokens_leibles: v.tokens_leibles,
      tokens_con_tiempo: v.tokens_con_tiempo,
      oidos: v.oidos.length,
      onsets_n: v.onsets.n,
      onsets_mediana_abs_ms: v.onsets.vosk_mediana_abs_ms
    },
    telefono: r1,
    banco: r2
  }
}

function resolverAudiosParaRegistro(registroRuta: string, texto: string, carpetaOido?: string): AudioPcmEntrada[] {
  const dirOido = carpetaOido ?? path.join(path.dirname(path.dirname(registroRuta)), 'oido')
  const audios: AudioPcmEntrada[] = []
  for (const l of texto.split(/\r?\n/)) {
    const c = l.split('\t')
    if (c.length < 3 || c[1] !== 'oido') continue
    const mIni = /inicio=(-?\d+)/.exec(c[2])
    const mRuta = /ruta=(\S+)/.exec(c[2])
    if (!mRuta) continue
    const nombreBase = path.basename(mRuta[1])
    const candidatos = [
      mRuta[1],
      path.join(dirOido, nombreBase),
      path.join(path.dirname(registroRuta), nombreBase)
    ]
    const hallado = candidatos.find((p) => fs.existsSync(p))
    if (hallado) {
      audios.push({
        pcm: fs.readFileSync(hallado),
        inicioEnRegistroMs: mIni ? Number(mIni[1]) : undefined
      })
    }
  }
  return audios
}

function fNum(n: number | null | undefined, suf = ''): string {
  return n !== null && n !== undefined && Number.isFinite(n) ? `${n}${suf}` : '-'
}

function imprimirTabla23(entradas: Array<ReturnType<typeof evaluarRegistroIlusion>>, titulo: string) {
  const hayFlotante = entradas.some((e) => e.camino === 'flotante')
  console.log(`\n${titulo}`)
  const cols = [
    'toma',
    'motor',
    'renglon =',
    'uno atras',
    'adelantado',
    'cambio med',
    'tarde',
    'antes',
    'peor adel',
    'retro',
    'saltos',
    'quieto',
    'retomar',
    ...(hayFlotante ? ['tramo extra (med/p90)'] : [])
  ]
  console.log('| ' + cols.join(' | ') + ' |')
  console.log('|' + '---|'.repeat(cols.length))

  for (const s of entradas) {
    const nombre = path.basename(s.registro).replace(/\.(registro|motor)\.txt$/, '')
    for (const k of ['telefono', 'banco'] as const) {
      const r = s[k]
      const t = r.tabla.todas
      const celdas = [
        nombre,
        k,
        fNum(t?.renglon_igual, '%'),
        fNum(t?.renglon_atras1, '%'),
        fNum(t?.renglon_adelante, '%'),
        fNum(r.cambio_renglon_mediana_ms, ' ms'),
        fNum(r.cambio_renglon_tarde_pct, '%'),
        fNum(r.cambio_renglon_antes_pct, '%'),
        t?.peor_adelanto !== undefined ? (t.peor_adelanto >= 0 ? `+${t.peor_adelanto}` : String(t.peor_adelanto)) : '-',
        String(r.retrocesos_visibles),
        String(r.saltos_injustificados),
        fNum(r.quieto_pct_hablando, '%'),
        fNum(r.latencia_retomar_mediana_ms, ' ms'),
        ...(hayFlotante
          ? [s.tramo_extra.n ? `${fNum(s.tramo_extra.mediana_ms)}/${fNum(s.tramo_extra.p90_ms)} ms` : '-']
          : [])
      ]
      console.log('| ' + celdas.join(' | ') + ' |')
    }
  }
}

const esPrincipal = !process.env.VITEST
if (esPrincipal) {
  const args = process.argv.slice(2)
  let dir = DIR_NOV_DEFECTO
  const archivosExplicitos: string[] = []
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--dir' && args[i + 1]) {
      dir = args[++i]
    } else {
      archivosExplicitos.push(args[i])
    }
  }

  let registros: string[] = []
  let carpetaOido: string | undefined
  if (archivosExplicitos.length > 0) {
    registros = archivosExplicitos
  } else {
    const dirLecturas = fs.existsSync(path.join(dir, 'lecturas')) ? path.join(dir, 'lecturas') : dir
    carpetaOido = fs.existsSync(path.join(dir, 'oido')) ? path.join(dir, 'oido') : undefined
    registros = fs
      .readdirSync(dirLecturas)
      .filter((f) => f.endsWith('.registro.txt') || f.endsWith('.motor.txt'))
      .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
      .map((f) => path.join(dirLecturas, f))
  }

  const resultados = registros.map((regRuta) => {
    const texto = fs.readFileSync(regRuta, 'utf8')
    const audios = resolverAudiosParaRegistro(regRuta, texto, carpetaOido)
    return evaluarRegistroIlusion(texto, audios, { registroNombre: regRuta })
  })

  const normales = resultados.filter((r) => r.camino !== 'flotante')
  const flotantes = resultados.filter((r) => r.camino === 'flotante')
  if (normales.length > 0) imprimirTabla23(normales, 'TABLA 2.3 — APP NORMAL')
  if (flotantes.length > 0) imprimirTabla23(flotantes, 'TABLA 2.3 — VENTANA FLOTANTE')

  let commit = 'local'
  try {
    commit = execSync('git rev-parse --short HEAD').toString().trim()
  } catch {}
  const hoy = new Date()
  const fecha = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
  const destino = process.env.SALIDA || `docs/mediciones/ilusion/${fecha}-${commit}.json`
  fs.mkdirSync(path.dirname(destino), { recursive: true })
  fs.writeFileSync(destino, JSON.stringify(resultados, null, 1) + '\n', 'utf8')
  console.log(`\nguardado en ${destino}`)
}
