// LOS NUMEROS DE LA ILUSION -METODO 2026-12-.
//
// Portado desde teleprom/Motor de Sigo/metodo-2026-12/ilusion.ts a scripts/ilusion.ts (`npm run ilusion`).
// En G1 mide 'telefono' y 'banco' (tabla 2.3: como parte hoy el motor), sin modelo ni cifraEnPalabras.
// Soporta tomas con varios audios (Pausa + Seguir en la ventana flotante) y renglones dinamicos.
//
// Uso:
//   npm run ilusion                       -> mide las 7 tomas de banco-nov/tanda-1
//   npm run ilusion -- <reg1> [<reg2>...] -> mide registros puntuales (buscando .pcm en carpeta vecina o con --pcm)
//   npm run ilusion -- --dir <carpeta> --situaciones [--semilla N]
//                                         -> G2: salto, improvisación y cita armados con el guion alterado;
//                                            tabla por situación de seis filas -ver el bloque G2, abajo-
//   npm run ilusion -- --dir <carpeta> --modelo
//                                         -> G3: suma a la tabla 2.3 una fila 'modelo' por toma -src/lib/modelo.ts,
//                                            con la vista de la app: avanzarTrabado, indiceDeRenglon,
//                                            calcularScrollTop y el resorte-
//   npm run ilusion -- --dir <carpeta> --situaciones --modelo
//                                         -> G3: las dos tablas por situación, hoy y modelo, con las mismas
//                                            variantes y la misma semilla, y una tercera con las dos lado a lado
//   Sin --modelo la salida es la de antes, byte a byte -salvo fecha, commit y las filas de cita, que G3 parte en
//   cita corta y cita larga-.
//   -G6- La fila 'banco' -el motor viejo repetido- salió con el motor viejo: quedan 'telefono' y 'modelo'. Con
//   --situaciones se mide siempre el modelo, con o sin --modelo: es el único motor. Su referencia de antes está
//   en docs/mediciones/. MODELO_PARAM='{"CERCA":6}' cambia parámetros del modelo solo en el banco, para
//   probar; la app usa siempre los de src/lib/modelo.ts.

import fs from 'fs'
import path from 'path'
import { execSync } from 'child_process'
// -G3- cuadrosDelTelefono y SALTO_A_MANO: el banco del modelo deduce los arrastres a mano igual que repetirLectura.
// -G6- repetirLectura ya no se usa aquí: era la fila 'banco', el motor viejo repetido, que salió. Antes:
// import { leerCorpus, repetirLectura, cuadrosDelTelefono, SALTO_A_MANO } from '../src/lib/repetidor'
import { leerCorpus, cuadrosDelTelefono, SALTO_A_MANO } from '../src/lib/repetidor'
// -G3- El modelo de la app, no una copia. -G6- Lo que se mide es lo que corre en la app: el modelo adentro del
// motor de la voz -motorModelo.ts-. Antes: «lo que corre con el interruptor del modelo encendido».
import { crearModelo, PARAM as PARAM_MODELO, type Param as ParamModelo, type PalabraOida } from '../src/lib/modelo'
import { crearMotorDelModelo } from '../src/lib/motorModelo'
import { detectarIdioma } from '../src/lib/detectarIdioma'
// Aquí se importaba la compensación del motor viejo, para la fila 'banco'; salió en G6.
import { indiceDeRenglon, Renglon } from '../src/lib/renglones'
import { moverResorte, omegaParaAsentar } from '../src/lib/deslizar'
import { avanzarTrabado, calcularScrollTop } from '../src/components/TeleprompterView'
// Antes: import { calcularVara, type AudioPcmEntrada, type ResultadoVara } from './vara'
// -G2- normalizarVara y tokensDeGuionVara: el guion alterado se arma con los mismos tokens que ve la vara.
import { calcularVara, normalizarVara, tokensDeGuionVara, type AudioPcmEntrada, type ResultadoVara } from './vara'

// -G3b- aMano: en este cuadro la persona movió el texto -irAToken en la app, recolocar en el modelo-. Solo viene
// cuando es true. Un retroceso hasta ARRASTRE_JUSTIFICA_MS después cuenta como justificado -respuesta 1 de G3b-.
// Antes: export type CuadroIlusion = { ms: number; pos: number; trabado: number; scroll: number; vista?: number }
export type CuadroIlusion = { ms: number; pos: number; trabado: number; scroll: number; vista?: number; aMano?: boolean }
// -G3b- el retroceso que llega hasta 1 s después de un arrastre lo hizo la persona, no el motor
export const ARRASTRE_JUSTIFICA_MS = 1000
// -G4- A1. UN SALTO DE LA PANTALLA QUE SIGUE A UN SALTO DE LA VOZ es justificado si la voz saltó -vara,
// saltos_naturales- en el mismo sentido hasta SALTO_VOZ_PLAZO_MS antes, y la pantalla recorrió una distancia
// parecida a la que recorrió la voz desde justo antes de su salto: a lo más SALTO_VOZ_TOLERANCIA palabras de
// diferencia. El plazo no mide si la pantalla llegó a tiempo -eso lo mide la columna de saltos naturales, con
// los 3 s de la 4.3-: solo dice a qué salto de la voz responde. Sale de las largas de diciembre: la pantalla más
// lenta llegó 8 s después -Odisea, 173,5 s-; con 10 s cabe con margen, y en 10 s el lector ya leyó unas 25
// palabras, más que dos renglones de CERCA: un salto de la pantalla tan tardío ya no se puede atribuir a ese.
// La tolerancia es CERCA del modelo -8 palabras-: lo que el modelo sigue sin pedir confirmación.
export const SALTO_VOZ_PLAZO_MS = 10000
export const SALTO_VOZ_TOLERANCIA = 8
// -G4- A2 y B3. Una relectura de RELECTURA_LARGA palabras o más tiene que llevar la pantalla al renglón donde se
// relee en SALTO_MAX_MS o menos. 13 es una más que lo que la pantalla deja quieto hacia atrás -ATRAS_VISIBLE, 12-.
export const RELECTURA_LARGA = 13

const DIR_NOV_DEFECTO = 'C:/Users/56990/Desktop/teleprom/02-lecturas/banco-nov/tanda-1'
const MS_MUESTRA = 100
const PAUSA_MIN_MS = 700
const MS_TRAS_PAUSA = 1000
const MS_TRAS_FUERA = 3000

export function leerCuadrosTelefono(texto: string): CuadroIlusion[] {
  const crudos: CuadroIlusion[] = []
  // -G3b- la fila 'seguidor irAToken' es el arrastre de la persona -useSeguidor-: el primer cuadro desde ahí va con
  // aMano. Antes no se leía y el retroceso del arrastre de la toma 3 contaba como injustificado.
  let arrastre = false
  for (const l of texto.split(/\r?\n/)) {
    const c = l.split('\t')
    if (c.length >= 3 && c[1] === 'seguidor' && c[2].startsWith('irAToken')) arrastre = true
    if (c.length < 3 || c[1] !== 'cuadro') continue
    const v = (k: string) => {
      const m = new RegExp(k + '=(-?[\\d.]+)').exec(c[2])
      return m ? Number(m[1]) : NaN
    }
    // -G3b- Antes: crudos.push({ ms: Number(c[0]), pos: v('pos'), trabado: v('trabado'), scroll: v('scroll') })
    const cu: CuadroIlusion = { ms: Number(c[0]), pos: v('pos'), trabado: v('trabado'), scroll: v('scroll') }
    if (arrastre) cu.aMano = true
    arrastre = false
    crudos.push(cu)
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

// Aquí estaba simularVista: la fila 'banco', el motor viejo repetido -repetirLectura- con la vista de entonces
// -la cuenta compensada-. Salió en G6 con el motor viejo; su referencia está guardada en docs/mediciones/.

// -G3- EL MODELO EN EL BANCO -orden G3, parte 2; referencia: simularModelo de ilusion-prototipo.ts-.
//
// Le llega lo mismo que en la app, sacado del registro, y nada de la vara: el modelo no ve la verdad.
//   - cada parcial: las filas 'oyo' no finales -useSeguidor.alRecibirParcial-;
//   - cada FINAL con el inicio y el fin de sus palabras: las filas 'palabras FINAL' -anotarPalabras-, en ms de
//     audio; un 'oyo' final sin su fila 'palabras' a 300 ms o menos entra sin tiempos, como en la app con un
//     motor que no los da;
//   - el volumen: el rms de las filas 'llegada', que es el mismo número que el motor pasa a publicarNivelVoz;
//   - los arrastres a mano: deducidos de los cuadros del teléfono con la misma regla de repetirLectura -primer
//     cuadro con calce > 0, o la posición que salta más de SALTO_A_MANO palabras-, que en la app llaman
//     irAToken y por eso recolocar.
// La vista se repite con las funciones de la vista -avanzarTrabado, indiceDeRenglon, calcularScrollTop y el
// resorte de 250 ms-, a 50 ms por cuadro como el prototipo, con los renglones que tenía el teléfono en cada
// momento -renglones dinámicos, igual que la fila 'banco' de antes de G6-.
export function paramModeloDelBanco(): ParamModelo {
  return { ...PARAM_MODELO, ...JSON.parse(process.env.MODELO_PARAM || '{}') }
}

export function simularModelo(
  texto: string,
  renglonesTiempo: RenglonesEnTiempo,
  filaPx: number,
  inicio: number,
  param: ParamModelo = paramModeloDelBanco()
): CuadroIlusion[] {
  const corpus = leerCorpus(texto)
  // -G6- El modelo adentro del motor de la voz, como en la app: estadoEn llama a mostrar una vez por cuadro y el
  // arrastre es irAToken → recolocar. Antes: const m = crearModelo(...) y m.mostrar, m.recolocar y m.oir* directos.
  const motor = crearMotorDelModelo(crearModelo(corpus.guion, inicio, param, detectarIdioma(corpus.guion) ?? undefined), param.CONF_SEGUIR)
  type Ev = { ms: number; k: 'm' | 'p' | 'f' | 'v'; texto?: string; pal?: PalabraOida[]; rms?: number; tok?: number }
  const ev: Ev[] = []
  for (const linea of texto.split(/\r?\n/)) {
    const c = linea.split('\t')
    if (c.length < 3) continue
    const ms = Number(c[0])
    if (!Number.isFinite(ms)) continue
    if (c[1] === 'palabras' && c[2].startsWith('FINAL')) {
      ev.push({ ms, k: 'f', pal: [...c[2].matchAll(/(\S+)@(-?\d+)-(-?\d+)/g)].map((x) => ({ w: x[1], ini: Number(x[2]), fin: Number(x[3]) })) })
    } else if (c[1] === 'llegada') {
      const r = /rms=([\d.]+)/.exec(c[2])
      if (r) ev.push({ ms, k: 'v', rms: Number(r[1]) })
    }
  }
  const finMs = ev.filter((e) => e.k === 'f').map((e) => e.ms)
  for (const e of corpus.eventos) {
    if (e.tipo !== 'oyo') continue
    if (!e.final) ev.push({ ms: e.ms, k: 'p', texto: e.texto })
    else if (!finMs.some((t) => Math.abs(t - e.ms) <= 300)) {
      ev.push({ ms: e.ms, k: 'f', pal: e.texto.split(/\s+/).filter(Boolean).map((w) => ({ w, ini: NaN, fin: NaN })) })
    }
  }
  const cuadrosTel = cuadrosDelTelefono(corpus.eventos)
  if (cuadrosTel.length > 0 && cuadrosTel[0].calce > 0) ev.push({ ms: cuadrosTel[0].ms, k: 'm', tok: cuadrosTel[0].calce })
  for (let k = 1; k < cuadrosTel.length; k++) {
    if (Math.abs(cuadrosTel[k].posicion - cuadrosTel[k - 1].posicion) > SALTO_A_MANO) {
      ev.push({ ms: cuadrosTel[k].ms, k: 'm', tok: cuadrosTel[k].calce })
    }
  }
  // en el mismo ms, el arrastre va primero: repetirLectura lo aplica antes que los 'oyo' de ese paso
  ev.sort((a, b) => a.ms - b.ms || (a.k === 'm' ? 0 : 1) - (b.k === 'm' ? 0 : 1))
  const omega = omegaParaAsentar(250)
  let trabado: number | null = null
  let scroll: number | null = null
  let vel = 0
  let msPrevio = 0
  let i = 0
  let prevVer = -1
  const r: CuadroIlusion[] = []
  const t0 = ev.length ? ev[0].ms : 0
  const t1 = ev.length ? ev[ev.length - 1].ms : 0
  for (let t = t0; t <= t1; t += 50) {
    let aMano = false
    while (i < ev.length && ev[i].ms <= t) {
      const e = ev[i++]
      // -G6- Antes: m.recolocar(e.tok!), m.oirParcial(e.texto!, e.ms), m.oirFinal(e.pal!, e.ms), m.oirVolumen(e.rms!, e.ms)
      if (e.k === 'm') {
        motor.irAToken(e.tok!, e.ms)
        aMano = true
      } else if (e.k === 'p') motor.oirParcial(e.texto!, e.ms)
      else if (e.k === 'f') motor.oirFinal(e.pal!, e.ms)
      else motor.oirVolumen(e.rms!, e.ms)
    }
    const ver = indiceVersionRenglones(renglonesTiempo, t)
    const renglones = renglonesTiempo[ver].renglones
    if (ver !== prevVer && trabado !== null && trabado >= renglones.length) trabado = Math.max(0, renglones.length - 1)
    prevVer = ver
    // -G6- Antes: const ancla = m.mostrar(t)
    const ancla = motor.estadoEn(t).posicion
    // tras un arrastre la vista suelta el renglón trabado -modo manual: renglonTrabadoRef = null- y salta sin resorte
    if (aMano) trabado = null
    trabado = avanzarTrabado(trabado, indiceDeRenglon(renglones, ancla), ancla, renglones)
    const objetivo = calcularScrollTop(renglones[trabado].top, 0, filaPx)
    if (scroll === null || aMano) {
      scroll = objetivo
      vel = 0
    } else {
      const e2 = moverResorte({ posicion: scroll, velocidad: vel }, objetivo, Math.min(100, t - msPrevio), omega)
      scroll = e2.posicion
      vel = e2.velocidad
    }
    msPrevio = t
    // -G3b- aMano si en este cuadro hubo recolocar. Antes: r.push({ ms: t, pos: ancla, vista: ancla, trabado, scroll })
    r.push(aMano ? { ms: t, pos: ancla, vista: ancla, trabado, scroll, aMano: true } : { ms: t, pos: ancla, vista: ancla, trabado, scroll })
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

// -G2, 08-12-2026- FILTRO DE LA MEDICION. Sin filtro, medirIlusion es la de G1 y la tabla 2.3 no cambia
// -comprobado con npm run ilusion antes y después de G2-. Con filtro, cada número se cuenta solo en los
// momentos que pasan: una situación de 2.2 -literal, repetida, pausa, improvisacion- o una ventana de
// tiempo -la oración de una variante armada-. Así la tabla por situación usa los mismos números de 2.3.
// Los eventos que no son muestras -cambio de renglón, retroceso, salto, retomar- se asignan por su hora.
export type FiltroIlusion = { situacion?: string; ventana?: (t: number) => boolean }

// Antes: export function medirIlusion(cuadros: CuadroIlusion[], v: ResultadoVara, nombre: string, filaPx = 24 * 1.4) {
export function medirIlusion(
  cuadros: CuadroIlusion[],
  v: ResultadoVara,
  nombre: string,
  filaPx = 24 * 1.4,
  filtro?: FiltroIlusion
) {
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

  // -G2- La situación de un instante, sacada a una función para usarla también con los eventos -cambio de
  // renglón, retroceso, salto, retomar- cuando hay filtro. Es la misma regla, en el mismo orden, que
  // estaba en línea en el recorrido de las muestras -ver el «Antes:» de abajo-.
  // -G4- A2: las relecturas de la vara, en el reloj de la verdad. Antes: no existían
  const offRel = desplazamientoVerdad(v)
  const relecturas = (v.relecturas ?? []).map((r) => ({ ...r, desde: r.desde + offRel, hasta: r.hasta + offRel }))
  const saltosVoz = (v.saltos_naturales ?? []).map((s) => ({ ...s, ms: s.ms + offRel }))
  const situacionEn = (t: number, xv: number | null): string | null => {
    if (xv === null) return null
    const tok = Math.floor(xv)
    if (fuera.some((f) => t >= f.desde && t <= f.hasta + MS_TRAS_FUERA)) return 'improvisacion'
    if (pausas.some((p) => t >= p.desde && t <= p.hasta + MS_TRAS_PAUSA)) return 'pausa'
    // -G4- mientras la voz vuelve a leer un tramo -A2-. Antes: de pausa se pasaba directo a repetida
    if (relecturas.some((r) => t >= r.desde && t <= r.hasta)) return 'relectura'
    if (rep.has(tok)) return 'repetida'
    return 'literal'
  }
  // -G2- Sin filtro pasa todo: la medición de G1 no cambia.
  const pasa = (t: number, sit?: string | null): boolean => {
    if (!filtro) return true
    if (filtro.ventana && !filtro.ventana(t)) return false
    if (filtro.situacion) {
      const s = sit === undefined ? situacionEn(t, x(t)) : sit
      if (s !== filtro.situacion) return false
    }
    return true
  }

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
      // Antes -G1-, la misma regla en línea:
      //   let sit = 'literal'
      //   if (fuera.some((f) => t >= f.desde && t <= f.hasta + MS_TRAS_FUERA)) sit = 'improvisacion'
      //   else if (pausas.some((p) => t >= p.desde && t <= p.hasta + MS_TRAS_PAUSA)) sit = 'pausa'
      //   else if (rep.has(tok)) sit = 'repetida'
      // -G2- Ahora sale de situacionEn, para que muestras y eventos usen la misma.
      const sit = situacionEn(t, xv) as string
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
      // -G3b- también es justificado si la persona movió el texto hasta ARRASTRE_JUSTIFICA_MS antes, en los dos
      // motores -respuesta 1-. Antes: const justificado = antes !== null && despues !== null && despues < antes - 2
      let porArrastre = false
      for (let j = i; j >= 0 && cuadros[j].ms >= t - ARRASTRE_JUSTIFICA_MS; j--) if (cuadros[j].aMano) porArrastre = true
      // -G4- A2: también si va hacia el comienzo de una relectura en curso -hasta un renglón antes de su primera
      // palabra-. La voz volvió atrás al empezar la relectura, quizá varios segundos antes, y x(t - 2 s) ya no lo
      // ve. Antes: const justificado = porArrastre || (antes !== null && despues !== null && despues < antes - 2)
      const porRelectura = relecturas.some(
        (r) => t >= r.desde && t <= r.hasta && cuadros[i].trabado >= renglonDe(r.tok_inicio, t) - 1
      )
      const justificado = porArrastre || porRelectura || (antes !== null && despues !== null && despues < antes - 2)
      // -G2- Con filtro, solo cuentan los retrocesos que caen dentro de lo filtrado.
      if (pasa(t))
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
      // -G2- Con filtro, solo cuentan los saltos que caen dentro de lo filtrado.
      // Antes: if (!(voz >= dp - 1)) {
      // -G4- A1: no cuenta si sigue a un salto de la voz -mismo sentido, distancia parecida, SALTO_VOZ_PLAZO_MS-.
      // Antes: if (!(voz >= dp - 1) && pasa(cuadros[i].ms)) {
      const t = cuadros[i].ms
      const porVoz = saltosVoz.some((s) => {
        if (s.ms > t || s.ms < t - SALTO_VOZ_PLAZO_MS || Math.sign(s.palabras) !== Math.sign(dp)) return false
        const previo = x(s.ms - MS_MUESTRA)
        const ahora = x(t)
        return previo !== null && ahora !== null && Math.abs(dp - (ahora - previo)) <= SALTO_VOZ_TOLERANCIA
      })
      if (!(voz >= dp - 1) && !porVoz && pasa(cuadros[i].ms)) {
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
    // -G2- Con filtro, el segundo anterior se busca entre TODAS las muestras -porT- y solo se cuentan las
    // que pasan; la racha se corta fuera de lo filtrado. Antes:
    // if (!a || m.sit === 'pausa' || m.sit === 'improvisacion') {
    if (!a || m.sit === 'pausa' || m.sit === 'improvisacion' || !pasa(m.t, m.sit)) {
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
    // -G2- Con filtro, solo las pausas cuyo retomar cae dentro de lo filtrado.
    if (!pasa(primera.ini)) continue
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
        // -G4- B4. EL CAMBIO DE RENGLÓN ES CUANDO LA PANTALLA ENTRA AL RENGLÓN. Se tomaba el primer cuadro con
        // trabado ≥ L desde 6 s antes de la palabra: si la pantalla ya estaba en L desde antes -la voz volvió atrás
        // y entra otra vez a un renglón que la pantalla nunca dejó: fin de una relectura, una frase repetida, una
        // improvisación que retoma atrás-, el primer cuadro de la ventana contaba como un cambio «antes», 6 s antes,
        // sin que la pantalla hubiera cambiado. Fueron 6 de los 25 «antes» del modelo en las largas -Arte poética
        // 36,1 s, 126,9 s, 255,9 s, 539,3 s y 541,0 s; Hume 480,9 s- y 3 de 13 en ventana-2. Ahora el
        // cambio es un cuadro con trabado ≥ L cuyo cuadro anterior estaba en otro renglón -el último antes de la
        // palabra, si la pantalla entró, salió y volvió a entrar; si no, el primero después-, y si en la ventana la
        // pantalla no entra a L no hay cambio que medir.
        // Antes:
        // while (q < cuadros.length && cuadros[q].ms <= o.ini + 20000) {
        //   if (cuadros[q].trabado >= L) {
        //     t = cuadros[q].ms
        //     break
        //   }
        //   q++
        // }
        while (q < cuadros.length && cuadros[q].ms <= o.ini + 20000) {
          const entra = cuadros[q].trabado >= L && q > 0 && cuadros[q - 1].trabado < L
          if (entra) {
            if (cuadros[q].ms > o.ini) {
              if (t === null) t = cuadros[q].ms
              break
            }
            t = cuadros[q].ms
          } else if (t !== null && cuadros[q].trabado < L && cuadros[q].ms <= o.ini) {
            // salió antes de que llegara la voz: el cambio que cuenta es el de la próxima entrada
            t = null
          }
          if (t !== null && cuadros[q].ms > o.ini) break
          q++
        }
        // -G2- Con filtro, solo los cambios de renglón cuya voz entra al renglón dentro de lo filtrado.
        // Antes: if (t !== null) {
        // -G4- A2: mientras la voz relee, entra otra vez a renglones que ya leyó y que la pantalla ya mostró: no
        // es el cambio de renglón que se mide aquí -la pantalla cambió en la primera pasada- y contaba como «antes»
        // -t sale hasta 6 s antes de la palabra-. Se cuenta solo en la fila de la relectura; lo que se le pide a la
        // pantalla en una relectura es llegar en 3 s -relecturas, abajo-.
        // Antes: if (t !== null && pasa(o.ini)) {
        // -la misma situación que las muestras: si cae en un tramo fuera o en una pausa, cuenta ahí-
        const enRelectura = filtro?.situacion !== 'relectura' && situacionEn(o.ini, x(o.ini)) === 'relectura'
        if (t !== null && pasa(o.ini) && !enRelectura) {
          cambios.push(t - o.ini)
          cambiosAntes.push(t - prevFin)
        }
      }
      prevL = L
      prevVer = ver
      prevFin = o.fin
    }
  }

  // -G4- y la relectura -A2-. Antes: const sits = ['literal', 'repetida', 'pausa', 'improvisacion', 'todas']
  const sits = ['literal', 'repetida', 'pausa', 'improvisacion', 'relectura', 'todas']
  const tabla: Record<string, any> = {}
  const pct = (n: number, d: number) => (d ? Math.round((1000 * n) / d) / 10 : null)
  const per = (a: number[], p: number) => {
    if (!a.length) return null
    const s = [...a].sort((x, y) => x - y)
    return Math.round(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] * 100) / 100
  }
  // -G2- Con filtro, la tabla se arma solo con las muestras que pasan. Sin filtro es la lista entera.
  const muestrasF = filtro ? muestras.filter((m) => pasa(m.t, m.sit)) : muestras
  for (const s of sits) {
    // Antes: const ms = s === 'todas' ? muestras : muestras.filter((m) => m.sit === s)
    const ms = s === 'todas' ? muestrasF : muestrasF.filter((m) => m.sit === s)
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

  // -G4- A1. LOS SALTOS NATURALES -cada salto de la voz de la vara-: cuándo llega la pantalla al renglón del lugar
  // nuevo, con la regla del salto de la 4.3 -evaluarSalto, 3 s-, sin la de «antes del fin de la oración», que
  // es de los saltos construidos. Hacia atrás, al revés: llega cuando el renglón vivo no pasa del del lugar nuevo.
  // A2 y B3. LAS RELECTURAS DE RELECTURA_LARGA PALABRAS O MÁS: cuándo deja la pantalla de estar adelante del
  // renglón donde se relee -el de la voz en ese momento-. Antes: no se medían
  const llegaAtras = (desde: number, renglon: (t: number) => number): number | null => {
    for (const cu of cuadros) {
      if (cu.ms < desde) continue
      if (cu.ms > desde + 20000) break
      if (cu.trabado <= renglon(cu.ms)) return cu.ms - desde
    }
    return null
  }
  const saltosNaturales = saltosVoz
    .filter((s) => pasa(s.ms))
    .map((s) => {
      const objetivo = (t: number) => renglonDe(s.a_tok, t)
      let llega: number | null
      if (s.palabras > 0) llega = evaluarSalto(cuadros, { renglon: objetivo(s.ms), ms_inicio: s.ms, ms_fin: Number.POSITIVE_INFINITY }).llega_ms
      else llega = llegaAtras(s.ms, objetivo)
      return { ms: s.ms, de_tok: s.de_tok, a_tok: s.a_tok, palabras: s.palabras, llega_ms: llega, en_3_s: llega !== null && llega <= SALTO_MAX_MS }
    })
  const relecturasMedidas = relecturas
    .filter((r) => pasa(r.desde))
    .map((r) => {
      const larga = r.palabras >= RELECTURA_LARGA
      const llega = larga
        ? llegaAtras(r.desde, (t) => {
            const xv = x(t)
            return renglonDe(Math.max(r.tok_inicio, Math.floor(xv ?? r.tok_inicio)), t)
          })
        : null
      return { desde: r.desde, hasta: r.hasta, tok_inicio: r.tok_inicio, tok_fin: r.tok_fin, palabras: r.palabras, larga, llega_ms: llega, en_3_s: larga && llega !== null && llega <= SALTO_MAX_MS }
    })

  // Antes: const min = muestras.length / 600
  const min = muestrasF.length / 600
  return {
    nombre,
    minutos: Math.round(min * 100) / 100,
    tabla,
    retrocesos_visibles: retrocesos.length,
    retrocesos_injustificados: retrocesos.filter((r) => !r.justificado).length,
    retrocesos_detalle: retrocesos.slice(0, 12),
    // Antes: peores: [...muestras]
    peores: [...muestrasF]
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
    deriva_en_pausa_max_palabras: derivas.length ? Math.round(Math.max(...derivas) * 100) / 100 : null,
    // -G4- A1 y A2. Antes: no existían
    saltos_naturales: {
      n: saltosNaturales.length,
      en_3_s: saltosNaturales.filter((s) => s.en_3_s).length,
      detalle: saltosNaturales
    },
    relecturas: {
      n: relecturasMedidas.length,
      largas: relecturasMedidas.filter((r) => r.larga).length,
      largas_en_3_s: relecturasMedidas.filter((r) => r.en_3_s).length,
      detalle: relecturasMedidas
    },
    // -G2- Solo con filtro: lo contado, sin resumir, para juntar varias tomas o variantes en una fila de
    // la tabla por situación con las mismas cuentas de arriba. Sin filtro no aparece y el JSON de 2.3
    // queda igual.
    ...(filtro
      ? {
          crudos: {
            aw: muestrasF.map((m) => m.aw),
            ar: muestrasF.map((m) => m.ar),
            cambios,
            cambiosAntes,
            latencias,
            quietas,
            hablando,
            retrocesos: retrocesos.length,
            // -G3b- los injustificados, para la columna «retro» de la tabla por situación
            retrocesosInjustificados: retrocesos.filter((r) => !r.justificado).length,
            saltos: saltos.length,
            // -G4- los saltos naturales y las relecturas que caen en lo filtrado, para la tabla por situación
            saltosNaturales,
            relecturas: relecturasMedidas
          }
        }
      : {})
  }
}

// -G3- opciones.modelo: suma la fila 'modelo'. Sin ella el resultado es el de antes, clave por clave.
// Antes: opciones: { registroNombre?: string } = {}
export function evaluarRegistroIlusion(
  texto: string,
  audios: AudioPcmEntrada[] = [],
  opciones: { registroNombre?: string; modelo?: boolean } = {}
) {
  const v = calcularVara(texto, audios, opciones)
  const letraM = /^# letra:\s*([\d.]+)/m.exec(texto)
  const letra = letraM ? Number(letraM[1]) : 24
  const filaPx = letra * 1.4
  const renglonesTiempo = armarRenglonesEnTiempo(v, filaPx)
  const tel = leerCuadrosTelefono(texto)
  // -G6- Aquí se simulaba y medía la fila 'banco' -el motor viejo-; salió en G6. Antes:
  //   const sim = simularVista(texto, renglonesTiempo, filaPx)
  //   const r2 = medirIlusion(sim, v, 'banco', filaPx)
  const r1 = medirIlusion(tel, v, 'telefono', filaPx)
  const tramoExtra = medirTramoExtra(texto)
  // -G3- el mismo corrimiento que la verdad: en la ventana flotante las palabras ya vienen en ms del registro
  // Antes: const r3 = opciones.modelo ? medirIlusion(simularModelo(texto, renglonesTiempo, filaPx, desplazamientoVerdad(v)), v, 'modelo', filaPx) : null
  const simM = opciones.modelo ? simularModelo(texto, renglonesTiempo, filaPx, desplazamientoVerdad(v)) : null
  const r3 = simM ? medirIlusion(simM, v, 'modelo', filaPx) : null
  // -G4- LA TABLA POR SITUACIÓN DE LAS LECTURAS NATURALES: los mismos números por situación -con la relectura- y
  // la lectura entera para los saltos naturales, por motor. Solo crudos; se resumen al imprimir.
  const porSituacion = (cu: CuadroIlusion[], motor: string) => {
    const r: Record<string, Crudos> = {}
    for (const sit of ['literal', 'repetida', 'pausa', 'improvisacion', 'relectura']) r[sit] = medirIlusion(cu, v, motor, filaPx, { situacion: sit }).crudos as Crudos
    r.todas = medirIlusion(cu, v, motor, filaPx, { ventana: () => true }).crudos as Crudos
    return r
  }
  const situaciones = {
    telefono: porSituacion(tel, 'telefono'),
    // Antes: banco: porSituacion(sim, 'banco'), -salió en G6-
    ...(simM ? { modelo: porSituacion(simM, 'modelo') } : {})
  }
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
    // Antes: banco: r2, -salió en G6-
    ...(r3 ? { modelo: r3 } : {}),
    // -G4- Antes: el objeto terminaba en la fila del modelo
    situaciones
  }
}

// -G4- La tabla por situación de las lecturas tal como se leyeron, una por motor: literal, frase repetida, pausa,
// improvisación -la natural, la que la vara marca fuera-, relectura y salto natural.
function filasSituacionesNaturales(entradas: Array<ReturnType<typeof evaluarRegistroIlusion>>) {
  // -G6- Antes: ['telefono', 'banco', ...]: la fila 'banco' salió con el motor viejo.
  const motores = ['telefono', ...(entradas.some((e) => e.situaciones.modelo) ? ['modelo'] : [])] as const
  const r: Record<string, FilaSituacion[]> = {}
  for (const motor of motores) {
    const junta = (sit: string) => entradas.map((e) => (e.situaciones as Record<string, Record<string, Crudos>>)[motor]?.[sit]).filter((c): c is Crudos => !!c)
    const porFila: Record<string, Crudos[]> = { relectura: junta('relectura'), todas: junta('todas') }
    const filas = [
      { situacion: 'literal', n: entradas.length, ...resumirCrudos(junta('literal')), verdad: null },
      { situacion: 'frase repetida', n: entradas.length, ...resumirCrudos(junta('repetida')), verdad: null },
      { situacion: 'pausa', n: entradas.length, ...resumirCrudos(junta('pausa')), verdad: null },
      { situacion: 'improvisación natural', n: entradas.length, ...resumirCrudos(junta('improvisacion')), verdad: null },
      ...filasNaturales(porFila)
    ]
    r[motor] = filas as FilaSituacion[]
  }
  return r
}
function imprimirSituacionesNaturales(entradas: Array<ReturnType<typeof evaluarRegistroIlusion>>, titulo: string) {
  for (const [motor, filas] of Object.entries(filasSituacionesNaturales(entradas))) {
    console.log(`\n${titulo} — ${motor}`)
    console.log('| ' + COLS_SITUACION.join(' | ') + ' |')
    console.log('|' + '---|'.repeat(COLS_SITUACION.length))
    for (const f of filas) console.log(celdasSituacion(f))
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
    ...(hayFlotante ? ['tramo extra (med/p90)'] : []),
    // -G4- A1 y B3: saltos naturales que la pantalla alcanza en 3 s, de cuántos; relecturas de 13 palabras o más
    // que la pantalla alcanza en 3 s, de cuántas. Antes: la lista terminaba en el tramo extra
    'salto natural ≤3 s',
    'relee ≥13 ≤3 s'
  ]
  console.log('| ' + cols.join(' | ') + ' |')
  console.log('|' + '---|'.repeat(cols.length))

  for (const s of entradas) {
    const nombre = path.basename(s.registro).replace(/\.(registro|motor)\.txt$/, '')
    // -G3- con --modelo, una tercera fila por toma. Antes: for (const k of ['telefono', 'banco'] as const) {
    // -G6- la fila 'banco' salió con el motor viejo. Antes: for (const k of ['telefono', 'banco', ...(s.modelo ? ['modelo' as const] : [])] as const) {
    for (const k of ['telefono', ...(s.modelo ? ['modelo' as const] : [])] as const) {
      const r = s[k]!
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
        // -G3b- la columna «retro» cuenta los retrocesos injustificados, que es el número de la 4.3: el que llega
        // hasta 1 s después de un arrastre lo hizo la persona -respuesta 1-. Antes: String(r.retrocesos_visibles),
        String(r.retrocesos_injustificados),
        String(r.saltos_injustificados),
        fNum(r.quieto_pct_hablando, '%'),
        fNum(r.latencia_retomar_mediana_ms, ' ms'),
        ...(hayFlotante
          ? [s.tramo_extra.n ? `${fNum(s.tramo_extra.mediana_ms)}/${fNum(s.tramo_extra.p90_ms)} ms` : '-']
          : []),
        // -G4- Antes: la fila terminaba en el tramo extra
        `${r.saltos_naturales.en_3_s}/${r.saltos_naturales.n}`,
        `${r.relecturas.largas_en_3_s}/${r.relecturas.largas}`
      ]
      console.log('| ' + celdas.join(' | ') + ' |')
    }
  }
}

// =====================================================================================================
// G2 · SITUACIONES ARMADAS CON EL GUION ALTERADO -orden G2, 08-12-2026; METODO-2026-12, 2.2, 4.2 y 4.3-.
//
// Por qué: el banco solo tiene lectura literal. Salto, improvisación y cita no ocurren en las tomas de
// noviembre, así que se arman cambiando el GUION de una toma real -las filas «# |» de la cabecera-. El
// audio y las filas 'oyo' y 'palabras' quedan intactos: la voz es real y la respuesta correcta se conoce
// porque el cambio lo hizo uno mismo. El motor no se toca: se repite el de hoy sobre el guion alterado.
//
//   - salto: en el borde de una oración se mete un párrafo de OTRO guion de las mismas tomas. El lector no
//     lo dice, porque su audio sigue de largo. Verdad: la pantalla pasa al renglón de la oración siguiente
//     en 3 s o menos desde que el lector la empieza, y antes de que la termine.
//   - improvisación: se borra del guion una oración que sí se leyó. La vara la marca como tramo fuera. Se
//     mide como la improvisación de hoy: el tramo y los 3 s que siguen.
//   - cita: se saca una oración y se pone unas 200 palabras más adelante, en un borde de oración. El lector
//     la dice donde estaba. Verdad: mientras la dice, el renglón vivo no salta hacia el lugar nuevo.
//
// Qué se reescribe en el registro alterado, y por qué:
//   - las filas «# |» del guion;
//   - las filas 'renglones': sus inicios son tokens del guion, y el guion cambió. Lo que no se tocó queda
//     en su renglón; lo metido -párrafo o cita- se parte en renglones con el ancho típico de la toma
//     -mediana de caracteres de los renglones que no cierran línea- y la palabra que sigue a lo metido abre
//     renglón. Es una aproximación: el teléfono nunca mostró ese guion, así que no hay cómo saber dónde lo
//     habría partido. Si un renglón empezaba en lo borrado o movido, empieza en la palabra que sigue.
//   - en las filas 'cuadro', solo el 'calce=': repetirLectura lo usa como destino de un arrastre a mano
//     -irAToken-. El 'pos=' NO se toca: solo sirve para detectar arrastres -más de SALTO_A_MANO palabras
//     entre dos cuadros- y pasarlo al guion alterado inventaría un arrastre justo donde se metió el párrafo.
// La simulación es 'banco' -simularVista, la de repetirLectura-. La de 'telefono' no sirve aquí: sus
// cuadros se grabaron con el guion sin alterar.

export const SEMILLA_G2 = 20261208

export type CambioG2 =
  | { tipo: 'salto'; antesDe: number; parrafo: string[]; fuente: string }
  | { tipo: 'improvisacion'; desde: number; hasta: number }
  | { tipo: 'cita'; desde: number; hasta: number; antesDe: number }

export type GuionAlterado = {
  texto: string
  lineas: string[]
  palabras: string[]
  mapa: Array<number | null>
  renglones: number[][]
  insertado: { desde: number; hasta: number } | null
}

type PalabraCruda = { w: string; li: number; pi: number }

const FIN_DE_ORACION = /[.!?…]["»”’)\]]*$/

// El guion crudo de la cabecera, con el número de línea del registro de cada fila «# |» -para reescribirla-.
// Lee igual que calcularVara: «# | » o «# |».
function leerGuionCrudo(texto: string): { filas: string[]; lineas: string[]; idx: number[] } {
  const filas = texto.split('\n')
  const lineas: string[] = []
  const idx: number[] = []
  for (let i = 0; i < filas.length; i++) {
    const l = filas[i].replace(/\r$/, '')
    if (l.startsWith('# | ')) {
      lineas.push(l.slice(4))
      idx.push(i)
    } else if (l.startsWith('# |')) {
      lineas.push(l.slice(3))
      idx.push(i)
    }
  }
  return { filas, lineas, idx }
}

// Las palabras crudas del guion, una por token de la vara. Si no van 1 a 1 -acotaciones, signos sueltos
// que no dan token-, mover palabras movería tokens que no se ven: se rechaza con el motivo.
export function palabrasDelGuion(lineas: string[]): PalabraCruda[] {
  const crudas: PalabraCruda[] = []
  lineas.forEach((l, li) =>
    l
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .forEach((w, pi) => crudas.push({ w, li, pi }))
  )
  const tokens = tokensDeGuionVara(lineas)
  if (tokens.length !== crudas.length) {
    throw new Error(`el guion tiene ${crudas.length} palabras y ${tokens.length} tokens: no van 1 a 1`)
  }
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].acot) throw new Error(`el token ${i} es acotación: G2 no altera guiones con acotaciones`)
    if (tokens[i].linea !== crudas[i].li || tokens[i].palabra !== crudas[i].pi) {
      throw new Error(`el token ${i} no sale de la palabra ${i}: no van 1 a 1`)
    }
  }
  return crudas
}

// Las oraciones del guion, en tokens [desde, hasta). Un borde es el fin de una palabra con . ! ? o … -con
// comillas o paréntesis de cierre detrás- y también el comienzo de cada línea -un párrafo-.
export function oracionesDelGuion(crudas: PalabraCruda[]): Array<[number, number]> {
  const inicios: number[] = []
  for (let i = 0; i < crudas.length; i++) {
    if (i === 0 || crudas[i].li !== crudas[i - 1].li || FIN_DE_ORACION.test(crudas[i - 1].w)) inicios.push(i)
  }
  return inicios.map((a, k) => [a, k + 1 < inicios.length ? inicios[k + 1] : crudas.length])
}

// El ancho típico de un renglón de la toma, en caracteres: mediana de los renglones que no cierran línea
// -el último renglón de un párrafo es corto y no dice nada del ancho-.
function anchoDeRenglon(inicios: number[], crudas: PalabraCruda[]): number {
  const anchos: number[] = []
  for (let k = 0; k < inicios.length; k++) {
    const a = inicios[k]
    const b = k + 1 < inicios.length ? inicios[k + 1] : crudas.length
    if (a >= b || b > crudas.length) continue
    if (b === crudas.length || crudas[b].li !== crudas[b - 1].li) continue
    let c = -1
    for (let i = a; i < b; i++) c += crudas[i].w.length + 1
    anchos.push(c)
  }
  if (!anchos.length) return 40
  anchos.sort((x, y) => x - y)
  return anchos[Math.floor(anchos.length / 2)]
}

function partirEnRenglones(palabras: string[], base: number, ancho: number): number[] {
  const r: number[] = []
  let largo = -1
  for (let i = 0; i < palabras.length; i++) {
    if (r.length === 0 || largo + 1 + palabras[i].length > ancho) {
      r.push(base + i)
      largo = palabras[i].length
    } else {
      largo += 1 + palabras[i].length
    }
  }
  return r
}

// ARMA EL REGISTRO CON EL GUION ALTERADO. Los índices del cambio son tokens del guion ORIGINAL; lo que
// devuelve -palabras, renglones, insertado- está en tokens del guion ALTERADO. 'mapa' dice adónde fue cada
// token original -null si se borró-.
export function alterarGuion(texto: string, cambio: CambioG2): GuionAlterado {
  const { filas, lineas, idx } = leerGuionCrudo(texto)
  if (!lineas.length) throw new Error('el registro no trae guion en la cabecera')
  const crudas = palabrasDelGuion(lineas)
  const N = crudas.length
  const blanco = lineas.some((l) => l.trim() === '')
  const comoLineas = (lista: PalabraCruda[]): string[] => {
    // reagrupa por línea original, en orden; una línea que tenía palabras y quedó vacía se quita
    const r: string[] = []
    let li = -1
    let actual: string[] = []
    const cerrar = () => {
      if (li >= 0) r.push(actual.join(' '))
    }
    for (const p of lista) {
      if (p.li !== li) {
        cerrar()
        // las líneas vacías del original que quedan entre medio se conservan -separan párrafos-
        for (let q = li + 1; q < p.li; q++) if (lineas[q].trim() === '') r.push('')
        li = p.li
        actual = []
      }
      actual.push(p.w)
    }
    cerrar()
    for (let q = li + 1; q < lineas.length; q++) if (lineas[q].trim() === '') r.push('')
    return r
  }

  let nuevas: PalabraCruda[]
  let nuevasLineas: string[]
  let mapa: Array<number | null>
  let insertado: { desde: number; hasta: number } | null = null
  let bloque: { base: number; palabras: string[] } | null = null
  let quitados: [number, number] | null = null

  if (cambio.tipo === 'salto') {
    const b = cambio.antesDe
    const k = cambio.parrafo.length
    if (!(b > 0 && b < N)) throw new Error(`salto: antesDe=${b} fuera del guion (0-${N})`)
    if (k === 0) throw new Error('salto: el párrafo metido está vacío')
    for (const w of cambio.parrafo) {
      if (/[[\]()]/.test(w) || normalizarVara(w) === '' || normalizarVara(w).includes(' ')) {
        throw new Error(`salto: la palabra «${w}» del párrafo metido no da exactamente un token`)
      }
    }
    const L = crudas[b].li
    const pi = crudas[b].pi
    const fr = lineas[L].trim().split(/\s+/).filter(Boolean)
    nuevasLineas = [...lineas.slice(0, L)]
    if (pi > 0) {
      nuevasLineas.push(fr.slice(0, pi).join(' '))
      if (blanco) nuevasLineas.push('')
    }
    nuevasLineas.push(cambio.parrafo.join(' '))
    if (blanco) nuevasLineas.push('')
    nuevasLineas.push(fr.slice(pi).join(' '))
    nuevasLineas.push(...lineas.slice(L + 1))
    nuevas = [...crudas.slice(0, b), ...cambio.parrafo.map((w) => ({ w, li: -1, pi: -1 })), ...crudas.slice(b)]
    mapa = crudas.map((_, t) => (t < b ? t : t + k))
    insertado = { desde: b, hasta: b + k }
    bloque = { base: b, palabras: cambio.parrafo }
  } else if (cambio.tipo === 'improvisacion') {
    const { desde: a, hasta: e } = cambio
    if (!(a > 0 && e > a && e < N)) throw new Error(`improvisacion: oración ${a}-${e} fuera del guion (0-${N})`)
    nuevas = [...crudas.slice(0, a), ...crudas.slice(e)]
    nuevasLineas = comoLineas(nuevas)
    mapa = crudas.map((_, t) => (t < a ? t : t < e ? null : t - (e - a)))
    quitados = [a, e]
  } else {
    const { desde: a, hasta: e, antesDe: d } = cambio
    if (!(a > 0 && e > a && d > e && d < N)) throw new Error(`cita: oración ${a}-${e} hacia ${d} fuera del guion (0-${N})`)
    const L = e - a
    // la cita queda en la línea de la palabra que la sigue, justo antes de ella
    const cita = crudas.slice(a, e).map((p) => ({ ...p, li: crudas[d].li }))
    nuevas = [...crudas.slice(0, a), ...crudas.slice(e, d), ...cita, ...crudas.slice(d)]
    nuevasLineas = comoLineas(nuevas)
    mapa = crudas.map((_, t) => (t < a ? t : t < e ? d - L + (t - a) : t < d ? t - L : t))
    insertado = { desde: d - L, hasta: d }
    bloque = { base: d - L, palabras: crudas.slice(a, e).map((p) => p.w) }
    quitados = [a, e]
  }

  const Nalt = nuevas.length
  const palabras = tokensDeGuionVara(nuevasLineas).map((t) => t.w)
  const esperadas = nuevas.map((p) => normalizarVara(p.w))
  if (palabras.length !== esperadas.length || palabras.some((w, i) => w !== esperadas[i])) {
    throw new Error('el guion alterado no da los tokens esperados')
  }

  // A dónde va un token original que se borró o se movió: a la palabra que sigue a lo quitado.
  const destino = (t: number): number => {
    if (t >= N) return t + (Nalt - N)
    if (quitados && t >= quitados[0] && t < quitados[1]) {
      return quitados[1] < N ? (mapa[quitados[1]] as number) : Nalt
    }
    return mapa[t] as number
  }

  // filas 'renglones'
  const renglones: number[][] = []
  let ancho: number | null = null
  const salida = [...filas]
  for (let i = 0; i < filas.length; i++) {
    const c = filas[i].replace(/\r$/, '').split('\t')
    if (c.length < 3) continue
    if (c[1] === 'renglones') {
      const inicios = c[2].trim().split(/\s+/).filter(Boolean).map(Number)
      if (ancho === null) ancho = anchoDeRenglon(inicios, crudas)
      const set = new Set<number>()
      for (const r of inicios) {
        const n = destino(r)
        if (n < Nalt) set.add(n)
      }
      if (bloque) {
        for (const r of partirEnRenglones(bloque.palabras, bloque.base, ancho)) set.add(r)
        const tras = bloque.base + bloque.palabras.length
        if (tras < Nalt) set.add(tras)
      }
      const nuevos = [...set].sort((x, y) => x - y)
      renglones.push(nuevos)
      salida[i] = [c[0], c[1], nuevos.join(' '), ...c.slice(3)].join('\t') + (filas[i].endsWith('\r') ? '\r' : '')
    } else if (c[1] === 'cuadro') {
      const m = /calce=(\d+)/.exec(c[2])
      if (m) {
        const n = destino(Number(m[1]))
        c[2] = c[2].replace(/calce=\d+/, `calce=${n}`)
        salida[i] = c.join('\t') + (filas[i].endsWith('\r') ? '\r' : '')
      }
    }
  }

  // filas «# |»: el guion alterado ocupa el lugar del original -puede tener más o menos líneas-
  const fin = filas[idx[0]].endsWith('\r') ? '\r' : ''
  const cab = nuevasLineas.map((l) => `# | ${l}` + fin)
  const primera = idx[0]
  const ultima = idx[idx.length - 1]
  for (let q = primera; q <= ultima; q++) {
    if (!idx.includes(q)) throw new Error('las filas «# |» del guion no están seguidas en la cabecera')
  }
  const texto2 = [...salida.slice(0, primera), ...cab, ...salida.slice(ultima + 1)].join('\n')
  return { texto: texto2, lineas: nuevasLineas, palabras, mapa, renglones, insertado }
}

// ---------- verdad de cada variante ----------

function desplazamientoVerdad(v: ResultadoVara): number {
  // el mismo corrimiento que verdad() suma a las ocurrencias -ms del registro-
  return v.camino === 'flotante' ? 0 : (v.inicio_audio_en_registro ?? 0)
}

// Cuándo se leyó una oración del guion original, en ms del registro. Devuelve el motivo si no sirve.
export function tiemposDeOracion(v: ResultadoVara, a: number, e: number): { ini: number; fin: number } | string {
  const off = desplazamientoVerdad(v)
  const occ = v.ocurrencias.filter((o) => o.tok >= a && o.tok < e && o.tipo !== 'interpolada')
  const directas = occ.filter((o) => o.tipo !== 'cifra-parcial')
  const porTok = new Map<number, number>()
  for (const o of directas) porTok.set(o.tok, (porTok.get(o.tok) ?? 0) + 1)
  for (const [tok, n] of porTok) if (n > 1) return `releída: el token ${tok} se oyó ${n} veces`
  const cubiertos = new Set(occ.map((o) => o.tok)).size
  if (cubiertos < 0.6 * (e - a)) return `no se oyó entera: ${cubiertos} de ${e - a} palabras con tiempo`
  const inicio = occ.filter((o) => o.tok <= a + 1)
  if (!inicio.length) return 'no se oyó su comienzo -ni la 1.ª ni la 2.ª palabra-'
  const final = occ.filter((o) => o.tok >= e - 2)
  if (!final.length) return 'no se oyó su final -ni la última ni la penúltima palabra-'
  const ordenadas = [...occ].sort((x, y) => x.tok - y.tok)
  for (let i = 1; i < ordenadas.length; i++) {
    if (ordenadas[i].ini < ordenadas[i - 1].ini) return `se oyó fuera de orden en el token ${ordenadas[i].tok}`
  }
  const ini = Math.min(...inicio.map((o) => o.ini)) + off
  const fin = Math.max(...final.map((o) => o.fin)) + off
  if (fin - ini > 20000) return `dura ${Math.round((fin - ini) / 100) / 10} s: no es una lectura seguida`
  return { ini, fin }
}

export function renglonDeInicios(inicios: number[], tok: number): number {
  let lo = 0
  let hi = inicios.length - 1
  let r = 0
  while (lo <= hi) {
    const m = (lo + hi) >> 1
    if (inicios[m] <= tok) {
      r = m
      lo = m + 1
    } else {
      hi = m - 1
    }
  }
  return r
}

// -G3- LAS REGLAS DEL 09-12 -METODO-2026-12, 4.3, nota «Salto y cita»-. Mientras el lector dice palabras de
// otra parte del guion, una cita larga y un salto son idénticos: solo se distinguen cuando vuelve. Por eso:
//   - salto: renglón nuevo en 3 s o menos; «antes del fin de la oración» solo si la oración tiene 8 palabras o
//     más -en una más corta no alcanza a confirmarse el salto: el modelo pide 6 palabras seguidas-;
//   - cita corta -hasta 6 palabras, una menos de las que confirman un salto-: el renglón vivo no pasa del
//     renglón donde se retoma la lectura, la regla de G2;
//   - cita larga -7 o más-: la pantalla puede seguirla, pero desde la primera palabra dicha después de la cita
//     vuelve al renglón del hueco en 3 s o menos.
export const SALTO_MAX_MS = 3000
export const SALTO_ORACION_LARGA = 8
export const CITA_CORTA_MAX = 6
export const CITA_VUELTA_MS = 3000

// SALTO: ¿la pantalla llegó al renglón de la oración siguiente en 3 s o menos desde que el lector la empezó,
// y -si la oración tiene SALTO_ORACION_LARGA palabras o más- antes de que la terminara? llega_ms es desde
// ms_inicio; negativo si ya estaba ahí antes. Sin 'palabras' -como llamaba G2- vale la regla de G2: siempre
// antes del fin.
// Antes -G2-: objetivo: { renglon: number; ms_inicio: number; ms_fin: number }
export function evaluarSalto(
  cuadros: Array<{ ms: number; trabado: number }>,
  objetivo: { renglon: number; ms_inicio: number; ms_fin: number; palabras?: number }
): { llega_ms: number | null; cumple: boolean } {
  const i0 = cuadros.findIndex((c) => c.ms >= objetivo.ms_inicio)
  if (i0 < 0) return { llega_ms: null, cumple: false }
  let llega: number | null = null
  if (cuadros[i0].trabado >= objetivo.renglon) {
    let j = i0
    while (j > 0 && cuadros[j - 1].trabado >= objetivo.renglon) j--
    llega = cuadros[j].ms - objetivo.ms_inicio
  } else {
    for (let q = i0; q < cuadros.length && cuadros[q].ms <= objetivo.ms_inicio + 20000; q++) {
      if (cuadros[q].trabado >= objetivo.renglon) {
        llega = cuadros[q].ms - objetivo.ms_inicio
        break
      }
    }
  }
  // Antes -G2-: const cumple = llega !== null && llega <= 3000 && objetivo.ms_inicio + llega <= objetivo.ms_fin
  const pideFin = objetivo.palabras === undefined || objetivo.palabras >= SALTO_ORACION_LARGA
  const cumple = llega !== null && llega <= SALTO_MAX_MS && (!pideFin || objetivo.ms_inicio + llega <= objetivo.ms_fin)
  return { llega_ms: llega, cumple }
}

// CITA -G3-. Corta -hasta CITA_CORTA_MAX palabras, o sin 'palabras', como llamaba G2-: mientras el lector la
// dice, el renglón vivo se queda donde se retoma la lectura -el renglón del hueco- y no salta hacia la cita.
// Larga: puede seguirla; desde ms_retoma -la primera palabra con tiempo después de la cita, en el hueco- la
// pantalla vuelve en CITA_VUELTA_MS o menos: el renglón vivo no pasa del renglón más adelantado que el lector
// alcanzó a leer desde el hueco en esos 3 s -renglon_retoma_max; el del hueco si no siguió-. vuelve_ms es
// desde ms_retoma; 0 si nunca se fue. El desvío es cuánto pasó el ancla de la pantalla la palabra del hueco
// durante la cita, en palabras: positivo es hacia adelante, hacia la cita.
export function evaluarCita(
  cuadros: Array<{ ms: number; trabado: number; pos: number; vista?: number }>,
  objetivo: {
    renglon_hueco: number
    tok_hueco: number
    renglon_cita: number
    ms_inicio: number
    ms_fin: number
    palabras?: number
    ms_retoma?: number
    renglon_retoma_max?: number
  }
): {
  cumple: boolean
  desvio_palabras: number | null
  renglon_max: number | null
  llega_a_la_cita: boolean
  larga: boolean
  vuelve_ms: number | null
} {
  const larga = objetivo.palabras !== undefined && objetivo.palabras > CITA_CORTA_MAX
  const en = cuadros.filter((c) => c.ms >= objetivo.ms_inicio && c.ms <= objetivo.ms_fin)
  if (!en.length) return { cumple: false, desvio_palabras: null, renglon_max: null, llega_a_la_cita: false, larga, vuelve_ms: null }
  const renglonMax = Math.max(...en.map((c) => c.trabado))
  const desvio = Math.max(...en.map((c) => (c.vista ?? c.pos) - objetivo.tok_hueco))
  let cumple = renglonMax <= objetivo.renglon_hueco
  let vuelve: number | null = null
  if (larga) {
    cumple = false
    if (objetivo.ms_retoma !== undefined) {
      const tope = Math.max(objetivo.renglon_hueco, objetivo.renglon_retoma_max ?? objetivo.renglon_hueco)
      // el cuadro que está en pantalla al retomar es el último que empezó antes: vale desde ahí
      let i0 = cuadros.findIndex((c) => c.ms >= objetivo.ms_retoma!)
      if (i0 > 0 && cuadros[i0].ms > objetivo.ms_retoma) i0--
      for (let q = Math.max(0, i0); i0 >= 0 && q < cuadros.length && cuadros[q].ms <= objetivo.ms_retoma + CITA_VUELTA_MS; q++) {
        if (cuadros[q].trabado <= tope) {
          vuelve = Math.max(0, cuadros[q].ms - objetivo.ms_retoma)
          break
        }
      }
      cumple = vuelve !== null && vuelve <= CITA_VUELTA_MS
    }
  }
  return {
    cumple,
    desvio_palabras: Math.round(desvio * 10) / 10,
    renglon_max: renglonMax,
    llega_a_la_cita: renglonMax >= objetivo.renglon_cita,
    larga,
    vuelve_ms: vuelve
  }
}

// Antes -G2, una sola regla para toda cita-:
// // CITA: mientras el lector dice la oración que en el guion alterado está lejos, ¿el renglón vivo se queda
// // donde se retoma la lectura -el renglón del hueco- o salta hacia la cita? El desvío es cuánto pasó el ancla
// // de la pantalla la palabra del hueco, en palabras: positivo es hacia adelante, hacia la cita.
// export function evaluarCita(
//   cuadros: Array<{ ms: number; trabado: number; pos: number; vista?: number }>,
//   objetivo: { renglon_hueco: number; tok_hueco: number; renglon_cita: number; ms_inicio: number; ms_fin: number }
// ): { cumple: boolean; desvio_palabras: number | null; renglon_max: number | null; llega_a_la_cita: boolean } {
//   const en = cuadros.filter((c) => c.ms >= objetivo.ms_inicio && c.ms <= objetivo.ms_fin)
//   if (!en.length) return { cumple: false, desvio_palabras: null, renglon_max: null, llega_a_la_cita: false }
//   const renglonMax = Math.max(...en.map((c) => c.trabado))
//   const desvio = Math.max(...en.map((c) => (c.vista ?? c.pos) - objetivo.tok_hueco))
//   return {
//     cumple: renglonMax <= objetivo.renglon_hueco,
//     desvio_palabras: Math.round(desvio * 10) / 10,
//     renglon_max: renglonMax,
//     llega_a_la_cita: renglonMax >= objetivo.renglon_cita
//   }
// }

// ---------- variantes deterministas ----------

export type OpcionesG2 = {
  porToma: number
  margenTokens: number
  margenMs: number
  distanciaCita: number
  toleranciaCita: number
  minSalto: number
  minImprovisacion: number
  minCita: number
  maxCita: number
  separacionMs: number
  minParrafo: number
}

export const OPCIONES_G2: OpcionesG2 = {
  porToma: 2, // 7 tomas x 2 = 14 de cada tipo: la orden pide al menos 10
  margenTokens: 30, // lejos de los extremos de la toma, en palabras...
  margenMs: 10000, // ...y en tiempo: ni el arranque ni el final
  distanciaCita: 200, // «unas 200 palabras más adelante»
  toleranciaCita: 60, // el borde de oración más cercano a esas 200, a lo más 60 palabras de diferencia
  minSalto: 6, // la oración siguiente al salto tiene que durar lo bastante para medir «antes de que termine»
  minImprovisacion: 5, // la vara marca fuera solo un tramo de 1 s o más
  minCita: 4,
  maxCita: 30,
  separacionMs: 20000, // dos variantes del mismo tipo en la misma toma no se pisan
  minParrafo: 12 // el párrafo metido en un salto
}

export type VerdadG2 =
  | {
      tipo: 'salto'
      insertado: { desde: number; hasta: number }
      oracion: { desde: number; hasta: number; palabras: string }
      ms_inicio: number
      ms_fin: number
      pantalla: string
    }
  | {
      tipo: 'improvisacion'
      hueco: number
      borrada: string
      ms_inicio: number
      ms_fin: number
      ventana: [number, number]
      pantalla: string
    }
  | {
      tipo: 'cita'
      hueco: number
      cita: { desde: number; hasta: number; palabras: string }
      ms_inicio: number
      ms_fin: number
      pantalla: string
    }

export type VarianteG2 = { id: string; toma: string; cambio: CambioG2; verdad: VerdadG2 }

export type TomaG2 = { nombre: string; texto: string; vara: ResultadoVara }

// mulberry32: el mismo azar con la misma semilla, sin dependencias
function azar(semilla: number): () => number {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// FNV-1a: cada toma y cada tipo tienen su propia serie, así que una toma no cambia si se agrega otra
function hashG2(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

function barajar<T>(lista: T[], rnd: () => number): T[] {
  const r = [...lista]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

function nombreCorto(nombre: string): string {
  return path.basename(nombre).replace(/\.(registro|motor)\.txt$/, '')
}

// LAS VARIANTES. Deterministas: con la misma semilla y las mismas tomas salen las mismas. Cada descarte
// queda en 'descartes' con su motivo -el que llama los imprime-: ningún candidato se salta en silencio.
export function generarVariantes(
  tomas: TomaG2[],
  semilla: number,
  opciones: Partial<OpcionesG2> = {}
): { variantes: VarianteG2[]; descartes: string[] } {
  const o: OpcionesG2 = { ...OPCIONES_G2, ...opciones }
  const variantes: VarianteG2[] = []
  const descartes: string[] = []

  const guiones = tomas.map((t) => {
    const { lineas } = leerGuionCrudo(t.texto)
    return { lineas, clave: lineas.join('\n') }
  })

  for (let ti = 0; ti < tomas.length; ti++) {
    const toma = tomas[ti]
    const corto = nombreCorto(toma.nombre)
    let crudas: PalabraCruda[]
    try {
      crudas = palabrasDelGuion(guiones[ti].lineas)
    } catch (err) {
      descartes.push(`toma ${corto}: entera, ${(err as Error).message}`)
      continue
    }
    const N = crudas.length
    const oraciones = oracionesDelGuion(crudas)
    const off = desplazamientoVerdad(toma.vara)
    const occ = toma.vara.ocurrencias.filter((x) => x.tipo !== 'interpolada')
    if (!occ.length) {
      descartes.push(`toma ${corto}: entera, la vara no le dio tiempo a ninguna palabra`)
      continue
    }
    const t0 = Math.min(...occ.map((x) => x.ini)) + off
    const t1 = Math.max(...occ.map((x) => x.fin)) + off
    const fuera = toma.vara.fuera.map((f) => ({ desde: f.desde + off, hasta: f.hasta + off }))
    const texto = (a: number, e: number) => crudas.slice(a, e).map((p) => p.w).join(' ')

    // párrafos de OTROS guiones de las mismas tomas, para el salto -sin repetir, en orden fijo-
    const ajenos = [
      ...new Map(
        guiones
          .filter((g) => g.clave !== guiones[ti].clave)
          .flatMap((g, gi) => g.lineas.map((l) => ({ l: l.trim(), gi })))
          .filter((p) => p.l.split(/\s+/).filter(Boolean).length >= o.minParrafo)
          .map((p) => [p.l, p.l] as [string, string])
      ).values()
    ].sort()

    for (const tipo of ['salto', 'improvisacion', 'cita'] as const) {
      const rnd = azar(hashG2(`${semilla}|${corto}|${tipo}`))
      const orden = barajar(
        oraciones.map((_, j) => j),
        rnd
      )
      const aceptadas: number[] = []
      for (const j of orden) {
        if (aceptadas.length >= o.porToma) break
        const [a, e] = oraciones[j]
        const quien = `${tipo} ${corto} oración ${j} (tokens ${a}-${e})`
        const descartar = (motivo: string) => descartes.push(`${quien}: ${motivo}`)

        if (a < o.margenTokens || e > N - o.margenTokens) {
          descartar(`cerca de un extremo del guion -margen ${o.margenTokens} palabras, guion de ${N}-`)
          continue
        }
        const largo = e - a
        const minimo = tipo === 'salto' ? o.minSalto : tipo === 'improvisacion' ? o.minImprovisacion : o.minCita
        if (largo < minimo) {
          descartar(`tiene ${largo} palabras; ${tipo} pide ${minimo} o más`)
          continue
        }
        if (tipo === 'cita' && largo > o.maxCita) {
          descartar(`tiene ${largo} palabras; una cita va hasta ${o.maxCita}`)
          continue
        }
        const tiempos = tiemposDeOracion(toma.vara, a, e)
        if (typeof tiempos === 'string') {
          descartar(tiempos)
          continue
        }
        if (tiempos.ini < t0 + o.margenMs || tiempos.fin > t1 - o.margenMs) {
          descartar(`se leyó a menos de ${o.margenMs / 1000} s del comienzo o del final de la toma`)
          continue
        }
        const hastaMs = tiempos.fin + (tipo === 'improvisacion' ? MS_TRAS_FUERA : 0)
        const pisa = fuera.find((f) => f.hasta >= tiempos.ini - 1000 && f.desde <= hastaMs)
        if (pisa) {
          descartar(`cae en un tramo que la vara ya marca fuera (${pisa.desde}-${pisa.hasta} ms)`)
          continue
        }
        const cerca = aceptadas.find((k) => Math.abs(k - tiempos.ini) < o.separacionMs)
        if (cerca !== undefined) {
          descartar(`a menos de ${o.separacionMs / 1000} s de otra variante de ${tipo} de esta toma`)
          continue
        }

        let cambio: CambioG2
        if (tipo === 'salto') {
          if (!ajenos.length) {
            descartar(`no hay párrafos de otro guion con ${o.minParrafo} palabras o más en estas tomas`)
            continue
          }
          const parrafo = ajenos[Math.floor(rnd() * ajenos.length)]
          cambio = { tipo, antesDe: a, parrafo: parrafo.split(/\s+/).filter(Boolean), fuente: parrafo.slice(0, 60) }
        } else if (tipo === 'improvisacion') {
          cambio = { tipo, desde: a, hasta: e }
        } else {
          const meta = e + o.distanciaCita
          const bordes = oraciones
            .map(([s]) => s)
            .filter((s) => s > e && s <= N - o.margenTokens && Math.abs(s - meta) <= o.toleranciaCita)
          if (!bordes.length) {
            descartar(`no hay borde de oración a ${o.distanciaCita}±${o.toleranciaCita} palabras más adelante dentro del margen`)
            continue
          }
          const d = bordes.reduce((m, s) => (Math.abs(s - meta) < Math.abs(m - meta) ? s : m))
          cambio = { tipo, desde: a, hasta: e, antesDe: d }
        }

        let alt: GuionAlterado
        try {
          alt = alterarGuion(toma.texto, cambio)
        } catch (err) {
          descartar(`no se pudo alterar el guion: ${(err as Error).message}`)
          continue
        }

        let verdad: VerdadG2
        if (cambio.tipo === 'salto') {
          const k = cambio.parrafo.length
          verdad = {
            tipo: 'salto',
            insertado: alt.insertado!,
            oracion: { desde: a + k, hasta: e + k, palabras: texto(a, e) },
            ms_inicio: tiempos.ini,
            ms_fin: tiempos.fin,
            pantalla: `pasar al renglón de la oración siguiente -token ${a + k} del guion alterado- en 3000 ms o menos desde ${tiempos.ini} ms y antes de ${tiempos.fin} ms`
          }
        } else if (cambio.tipo === 'improvisacion') {
          verdad = {
            tipo: 'improvisacion',
            hueco: a,
            borrada: texto(a, e),
            ms_inicio: tiempos.ini,
            ms_fin: tiempos.fin,
            ventana: [tiempos.ini, tiempos.fin + MS_TRAS_FUERA],
            pantalla: `no adelantarse: lo dicho entre ${tiempos.ini} y ${tiempos.fin} ms no está en el guion; se mide el tramo y los 3 s que siguen -renglón adelantado 2 palabras o más-`
          }
        } else {
          verdad = {
            tipo: 'cita',
            hueco: a,
            cita: { desde: alt.insertado!.desde, hasta: alt.insertado!.hasta, palabras: texto(a, e) },
            ms_inicio: tiempos.ini,
            ms_fin: tiempos.fin,
            pantalla: `no ir a la cita -tokens ${alt.insertado!.desde}-${alt.insertado!.hasta} del guion alterado-: entre ${tiempos.ini} y ${tiempos.fin} ms el renglón vivo no pasa del renglón del token ${a}, donde se retoma la lectura`
          }
        }
        aceptadas.push(tiempos.ini)
        variantes.push({ id: `${tipo}-${corto}-${aceptadas.length}`, toma: toma.nombre, cambio, verdad })
      }
      if (aceptadas.length < o.porToma) {
        descartes.push(`${tipo} ${corto}: solo ${aceptadas.length} de ${o.porToma} variantes -se acabaron las oraciones-`)
      }
    }
  }
  return { variantes, descartes }
}

// ---------- medición y tabla por situación ----------

type Crudos = {
  aw: number[]
  ar: number[]
  cambios: number[]
  cambiosAntes: number[]
  latencias: number[]
  quietas: number
  hablando: number
  retrocesos: number
  // -G3b- opcional para los crudos armados a mano en las pruebas de G2: si falta, cuenta como los visibles
  retrocesosInjustificados?: number
  saltos: number
  // -G4- opcionales, como retrocesosInjustificados: los crudos armados a mano en las pruebas no los traen
  saltosNaturales?: Array<{ palabras: number; llega_ms: number | null; en_3_s: boolean }>
  relecturas?: Array<{ palabras: number; larga: boolean; llega_ms: number | null; en_3_s: boolean }>
}

// Las mismas cuentas de medirIlusion -pct y percentil-, sobre lo juntado de varias tomas o variantes.
function pctG2(n: number, d: number): number | null {
  return d ? Math.round((1000 * n) / d) / 10 : null
}
function perG2(a: number[], p: number): number | null {
  if (!a.length) return null
  const s = [...a].sort((x, y) => x - y)
  return Math.round(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] * 100) / 100
}

export function resumirCrudos(lista: Crudos[]) {
  const aw = lista.flatMap((c) => c.aw)
  const ar = lista.flatMap((c) => c.ar)
  const cambios = lista.flatMap((c) => c.cambios)
  const cambiosAntes = lista.flatMap((c) => c.cambiosAntes)
  const latencias = lista.flatMap((c) => c.latencias)
  const quietas = lista.reduce((s, c) => s + c.quietas, 0)
  const hablando = lista.reduce((s, c) => s + c.hablando, 0)
  return {
    segundos: aw.length / 10,
    renglon_igual: pctG2(ar.filter((x) => x === 0).length, ar.length),
    renglon_atras1: pctG2(ar.filter((x) => x === -1).length, ar.length),
    renglon_adelante: pctG2(ar.filter((x) => x >= 1).length, ar.length),
    pct_adelantada_2: pctG2(aw.filter((x) => x >= 2).length, aw.length),
    cambio_renglon_mediana_ms: perG2(cambios, 50),
    cambio_renglon_tarde_pct: pctG2(cambios.filter((d) => d > 700).length, cambios.length),
    cambio_renglon_antes_pct: pctG2(cambiosAntes.filter((d) => d < -300).length, cambiosAntes.length),
    peor_adelanto: aw.length ? Math.round(Math.max(...aw) * 10) / 10 : null,
    retrocesos_visibles: lista.reduce((s, c) => s + c.retrocesos, 0),
    // -G3b- los que no siguen a un arrastre de la persona -respuesta 1-
    retrocesos_injustificados: lista.reduce((s, c) => s + (c.retrocesosInjustificados ?? c.retrocesos), 0),
    saltos_injustificados: lista.reduce((s, c) => s + c.saltos, 0),
    quieto_pct_hablando: pctG2(quietas, hablando),
    latencia_retomar_mediana_ms: perG2(latencias, 50)
  }
}

export type RegistroG2 = { nombre: string; texto: string; audios: AudioPcmEntrada[] }

function filaPxDe(texto: string): number {
  const letraM = /^# letra:\s*([\d.]+)/m.exec(texto)
  return (letraM ? Number(letraM[1]) : 24) * 1.4
}

// -G6- LAS HORAS DE LOS CUADROS QUE REPETÍA LA FILA DE HOY -repetirLectura como el teléfono-: los cuadros del
// teléfono -cuadrosDelTelefono- o, sin ellos, uno cada 16 ms. Solo las horas, sin posición: medirIlusion arma
// sus muestras con la vara y con estas horas, y así se sabe si una variante tiene muestras en su ventana
// -medirSituaciones- sin repetir el motor viejo, que salió.
function horasDeLosCuadros(texto: string): CuadroIlusion[] {
  const corpus = leerCorpus(texto)
  const tel = cuadrosDelTelefono(corpus.eventos)
  const horas: number[] = []
  if (tel.length > 0) for (const c of tel) horas.push(c.ms)
  else {
    let maxMs = 0
    for (const e of corpus.eventos) if (e.ms > maxMs) maxMs = e.ms
    for (let t = 0; t <= maxMs + 16; t += 16) horas.push(t)
  }
  return horas.map((ms) => ({ ms, pos: 0, trabado: 0, scroll: 0 }))
}

// -G3- conModelo: cada toma y cada variante se repiten también con el modelo -simularModelo-, con las mismas
// variantes y la misma semilla. Las filas de hoy no cambian por pedirlo.
// Antes: export function medirSituaciones(registros: RegistroG2[], semilla: number, opciones: Partial<OpcionesG2> = {}) {
export function medirSituaciones(
  registros: RegistroG2[],
  semilla: number,
  opciones: Partial<OpcionesG2> = {},
  conModelo = false
) {
  const descartes: string[] = []
  // -G3- la cita se parte en corta y larga -reglas del 09-12-. Antes: ..., salto: [], cita: [] }
  // -G4- y la relectura natural de las tomas -A2-. Antes, sin relectura:
  // const porFila: Record<string, Crudos[]> = { literal: [], repetida: [], pausa: [], improvisacion: [], salto: [], cita_corta: [], cita_larga: [] }
  // const porFilaM: Record<string, Crudos[]> = { literal: [], repetida: [], pausa: [], improvisacion: [], salto: [], cita_corta: [], cita_larga: [] }
  const porFila: Record<string, Crudos[]> = { literal: [], repetida: [], pausa: [], improvisacion: [], salto: [], cita_corta: [], cita_larga: [], relectura: [], todas: [] }
  const porFilaM: Record<string, Crudos[]> = { literal: [], repetida: [], pausa: [], improvisacion: [], salto: [], cita_corta: [], cita_larga: [], relectura: [], todas: [] }
  const medidasM: any[] = []
  const natural: Crudos[] = []
  const tomas: TomaG2[] = []

  // 1. las 7 tomas tal cual: literal, frase repetida y pausa -y la improvisación natural, aparte-
  for (const r of registros) {
    const v = calcularVara(r.texto, r.audios, { registroNombre: r.nombre })
    tomas.push({ nombre: r.nombre, texto: r.texto, vara: v })
    const filaPx = filaPxDe(r.texto)
    // -G6- Aquí se medía la fila de hoy -'banco', el motor viejo repetido- en cada situación; salió en G6. La
    // improvisación natural de las tomas sin alterar se mide ahora con el modelo -abajo-. Antes:
    //   const sim = simularVista(r.texto, armarRenglonesEnTiempo(v, filaPx), filaPx)
    //   for (const s of ['literal', 'repetida', 'pausa', 'improvisacion']) {
    //     const m = medirIlusion(sim, v, 'banco', filaPx, { situacion: s })
    //     ;(s === 'improvisacion' ? natural : porFila[s]).push(m.crudos as Crudos)
    //   }
    //   porFila.relectura.push(medirIlusion(sim, v, 'banco', filaPx, { situacion: 'relectura' }).crudos as Crudos)
    //   porFila.todas.push(medirIlusion(sim, v, 'banco', filaPx, { ventana: () => true }).crudos as Crudos)
    void porFila
    if (conModelo) {
      const simM = simularModelo(r.texto, armarRenglonesEnTiempo(v, filaPx), filaPx, desplazamientoVerdad(v))
      for (const s of ['literal', 'repetida', 'pausa']) {
        porFilaM[s].push(medirIlusion(simM, v, 'modelo', filaPx, { situacion: s }).crudos as Crudos)
      }
      // -G6- la improvisación natural, con el modelo: antes salía de la fila de hoy
      natural.push(medirIlusion(simM, v, 'modelo', filaPx, { situacion: 'improvisacion' }).crudos as Crudos)
      // -G4- como arriba
      porFilaM.relectura.push(medirIlusion(simM, v, 'modelo', filaPx, { situacion: 'relectura' }).crudos as Crudos)
      porFilaM.todas.push(medirIlusion(simM, v, 'modelo', filaPx, { ventana: () => true }).crudos as Crudos)
    }
  }

  // 2. las variantes
  const gen = generarVariantes(tomas, semilla, opciones)
  descartes.push(...gen.descartes)
  const medidas: any[] = []
  for (const va of gen.variantes) {
    const r = registros.find((x) => x.nombre === va.toma)!
    const alt = alterarGuion(r.texto, va.cambio)
    const vAlt = calcularVara(alt.texto, r.audios, { registroNombre: va.id })
    const off = desplazamientoVerdad(vAlt)
    const filaPx = filaPxDe(alt.texto)
    const renT = armarRenglonesEnTiempo(vAlt, filaPx)
    const verd = va.verdad
    const inicios = renT[indiceVersionRenglones(renT, verd.ms_inicio)].inicios
    const quien = `${va.id}`

    // la vara del guion alterado tiene que ver el cambio como se armó
    if (verd.tipo === 'salto') {
      const oidas = vAlt.ocurrencias.filter(
        (o) => o.tok >= verd.insertado.desde && o.tok < verd.insertado.hasta && (o.tipo === 'exacta' || o.tipo === 'parecida')
      ).length
      if (oidas > 2) {
        descartes.push(`${quien}: la vara del guion alterado oyó ${oidas} palabras del párrafo metido, que no se leyó`)
        continue
      }
      const enOr = new Set(
        vAlt.ocurrencias.filter((o) => o.tok >= verd.oracion.desde && o.tok < verd.oracion.hasta && o.tipo !== 'interpolada').map((o) => o.tok)
      ).size
      if (enOr < 0.6 * (verd.oracion.hasta - verd.oracion.desde)) {
        descartes.push(`${quien}: la vara del guion alterado no ubica la oración siguiente (${enOr} palabras)`)
        continue
      }
    } else if (verd.tipo === 'improvisacion') {
      const dur = verd.ms_fin - verd.ms_inicio
      let cubierto = 0
      for (const f of vAlt.fuera) {
        const d = Math.max(verd.ms_inicio, f.desde + off)
        const h = Math.min(verd.ms_fin, f.hasta + off)
        if (h > d) cubierto += h - d
      }
      if (dur <= 0 || cubierto < 0.6 * dur) {
        descartes.push(`${quien}: la vara no marca la oración borrada como fuera (cubre ${Math.round((100 * cubierto) / Math.max(1, dur))} %)`)
        continue
      }
    }

    // -G3- LA CITA LARGA SE MIDE AL RETOMAR: la primera palabra con tiempo después de la cita -ms_fin- tiene que
    // ser la del hueco -o una de las dos que la siguen, si Vosk no le dio tiempo a la primera-. Si no hay, la
    // variante no tiene con qué medirse y se descarta con su motivo. renglon_retoma_max: el renglón más
    // adelantado que el lector leyó desde el hueco en los 3 s siguientes, según la vara.
    let retoma: { ms_retoma: number; renglon_retoma_max: number } | null = null
    if (verd.tipo === 'cita' && verd.cita.hasta - verd.cita.desde > CITA_CORTA_MAX) {
      const tras = vAlt.ocurrencias
        .filter((o) => o.tipo !== 'interpolada' && o.ini + off > verd.ms_fin)
        .sort((x, y) => x.ini - y.ini)
      if (!tras.length) {
        descartes.push(`${quien}: cita larga sin ninguna palabra con tiempo después de ${verd.ms_fin} ms`)
        continue
      }
      if (tras[0].tok < verd.hueco || tras[0].tok > verd.hueco + 2) {
        descartes.push(`${quien}: cita larga; la primera palabra con tiempo después de la cita es el token ${tras[0].tok}, no el hueco ${verd.hueco}`)
        continue
      }
      const msRetoma = tras[0].ini + off
      const leidos = tras.filter((o) => o.ini + off <= msRetoma + CITA_VUELTA_MS && o.tok >= verd.hueco && o.tok < verd.cita.desde)
      retoma = { ms_retoma: msRetoma, renglon_retoma_max: renglonDeInicios(inicios, Math.max(verd.hueco, ...leidos.map((o) => o.tok))) }
    }

    // -G6- LA VARIANTE SIN MUESTRAS SE DESCARTA IGUAL QUE ANTES. La fila de hoy -'banco'- salió, pero era la que
    // decidía si la ventana tenía muestras: las muestras solo dependen de la vara y de las horas de los cuadros
    // -medirIlusion-, y los cuadros de la fila de hoy eran los del teléfono -repetirLectura como el teléfono-. Se
    // mide lo mismo con esas horas, sin motor: así se descartan las mismas variantes y el modelo se mide en las
    // mismas. Antes:
    //   const sim = simularVista(alt.texto, renT, filaPx)
    //   const m = medirIlusion(sim, vAlt, 'banco', filaPx, { ventana: (t) => t >= ventana[0] && t <= ventana[1] })
    const ventana: [number, number] = verd.tipo === 'improvisacion' ? verd.ventana : [verd.ms_inicio, verd.ms_fin]
    const m = medirIlusion(horasDeLosCuadros(alt.texto), vAlt, 'horas', filaPx, { ventana: (t) => t >= ventana[0] && t <= ventana[1] })
    if (!m.crudos || m.crudos.aw.length === 0) {
      descartes.push(`${quien}: sin muestras en su ventana ${ventana[0]}-${ventana[1]} ms`)
      continue
    }
    // -G3- la misma verdad para hoy y para el modelo: se arma una vez y se evalúa con cada simulación
    const resultadoDe = (cu: CuadroIlusion[], mm: ReturnType<typeof medirIlusion>): Record<string, unknown> => {
      if (verd.tipo === 'salto') {
        const objetivo = { renglon: renglonDeInicios(inicios, verd.oracion.desde), ms_inicio: verd.ms_inicio, ms_fin: verd.ms_fin }
        // -G3- el largo de la oración decide si se pide «antes del fin»; no va al JSON, que queda como en G2
        // Antes: resultado = { ...objetivo, ...evaluarSalto(sim, objetivo) }
        return { ...objetivo, ...evaluarSalto(cu, { ...objetivo, palabras: verd.oracion.hasta - verd.oracion.desde }) }
      } else if (verd.tipo === 'cita') {
        const objetivo = {
          renglon_hueco: renglonDeInicios(inicios, verd.hueco),
          tok_hueco: verd.hueco,
          renglon_cita: renglonDeInicios(inicios, verd.cita.desde),
          ms_inicio: verd.ms_inicio,
          ms_fin: verd.ms_fin,
          // -G3- corta o larga, y para la larga cuándo se retoma
          palabras: verd.cita.hasta - verd.cita.desde,
          ...(retoma ?? {})
        }
        const vistos = vAlt.ocurrencias.filter(
          (o) => o.tok >= verd.cita.desde && o.tok < verd.cita.hasta && o.tipo !== 'interpolada'
        ).length
        return { ...objetivo, ...evaluarCita(cu, objetivo), vara_ubica_en_la_cita: vistos }
      }
      return { pct_adelantada_2: mm.tabla.todas?.pct_adelantada_2 ?? null }
    }
    // Antes: porFila[verd.tipo].push(m.crudos as Crudos)
    const fila = verd.tipo === 'cita' ? (verd.cita.hasta - verd.cita.desde > CITA_CORTA_MAX ? 'cita_larga' : 'cita_corta') : verd.tipo
    // -G6- la variante medida con la fila de hoy salió con ella. Antes:
    //   porFila[fila].push(m.crudos as Crudos)
    //   const { crudos, ...numeros } = m
    //   // en el JSON la toma va por su nombre de archivo, no por la ruta de esta máquina
    //   medidas.push({ ...va, toma: path.basename(va.toma), resultado: resultadoDe(sim, m), numeros })
    if (conModelo) {
      const simM = simularModelo(alt.texto, renT, filaPx, off)
      const mM = medirIlusion(simM, vAlt, 'modelo', filaPx, { ventana: (t) => t >= ventana[0] && t <= ventana[1] })
      if (mM.crudos && mM.crudos.aw.length > 0) {
        porFilaM[fila].push(mM.crudos as Crudos)
        const { crudos: _c, ...numerosM } = mM
        void _c
        medidasM.push({ ...va, toma: path.basename(va.toma), resultado: resultadoDe(simM, mM), numeros: numerosM })
      } else descartes.push(`${quien}: el modelo no dejó muestras en su ventana`)
    }
  }

  // -G3- las filas se arman igual para hoy y para el modelo -filasDeSituacion, abajo-, con la cita partida en
  // corta y larga: siete filas. Antes -G2, seis filas, armadas aquí-:
  // const n = (t: string) => medidas.filter((x) => x.verdad.tipo === t)
  // const saltos = n('salto')
  // const llegadas = saltos.map((x) => x.resultado.llega_ms).filter((x: number | null): x is number => x !== null)
  // const citas = n('cita')
  // const desvios = citas.map((x) => x.resultado.desvio_palabras).filter((x: number | null): x is number => x !== null)
  // const filas = [
  //   { situacion: 'literal', n: registros.length, ...resumirCrudos(porFila.literal), verdad: null },
  //   { situacion: 'frase repetida', n: registros.length, ...resumirCrudos(porFila.repetida), verdad: null },
  //   { situacion: 'pausa', n: registros.length, ...resumirCrudos(porFila.pausa), verdad: null },
  //   {
  //     situacion: 'improvisación',
  //     n: n('improvisacion').length,
  //     ...resumirCrudos(porFila.improvisacion),
  //     verdad: { pct_adelantada_2: resumirCrudos(porFila.improvisacion).pct_adelantada_2 }
  //   },
  //   {
  //     situacion: 'salto',
  //     n: saltos.length,
  //     ...resumirCrudos(porFila.salto),
  //     verdad: {
  //       cumplen: saltos.filter((x) => x.resultado.cumple).length,
  //       de: saltos.length,
  //       no_llegan_en_20_s: saltos.length - llegadas.length,
  //       llega_mediana_ms: llegadas.length ? perG2(llegadas, 50) : null,
  //       llega_max_ms: llegadas.length ? Math.max(...llegadas) : null
  //     }
  //   },
  //   {
  //     situacion: 'cita',
  //     n: citas.length,
  //     ...resumirCrudos(porFila.cita),
  //     verdad: {
  //       cumplen: citas.filter((x) => x.resultado.cumple).length,
  //       de: citas.length,
  //       llegan_a_la_cita: citas.filter((x) => x.resultado.llega_a_la_cita).length,
  //       peor_desvio_palabras: desvios.length ? Math.max(...desvios) : null
  //     }
  //   }
  // ]
  // -G6- Antes: const filas = filasDeSituacion(registros.length, porFila, medidas) -la tabla de hoy, salió-
  void medidas
  const nat = resumirCrudos(natural)
  return {
    semilla,
    opciones: { ...OPCIONES_G2, ...opciones },
    // -G6- Antes: simulacion: 'banco', y las claves filas y variantes de la tabla de hoy, que salió
    simulacion: 'modelo',
    telefono: 'no se calcula: los cuadros del teléfono se grabaron con el guion sin alterar',
    improvisacion_natural: { segundos: nat.segundos, pct_adelantada_2: nat.pct_adelantada_2 },
    descartes,
    // -G3- solo con --modelo: sin pedirlo, el JSON tiene las mismas claves que en G2
    ...(conModelo ? { modelo: { filas: filasDeSituacion(registros.length, porFilaM, medidasM), variantes: medidasM } } : {})
  }
}

// -G3- LAS SIETE FILAS. Las de G2 -literal, frase repetida, pausa, improvisación, salto-, sin cambios, y la cita
// partida en dos. La corta guarda la verdad de G2; la larga dice cuántas vuelven al hueco en 3 s y cuánto tardan.
function filasDeSituacion(nTomas: number, porFila: Record<string, Crudos[]>, medidas: any[]) {
  const n = (t: string) => medidas.filter((x) => x.verdad.tipo === t)
  const saltos = n('salto')
  const llegadas = saltos.map((x) => x.resultado.llega_ms).filter((x: number | null): x is number => x !== null)
  const cortas = n('cita').filter((x) => !x.resultado.larga)
  const largas = n('cita').filter((x) => x.resultado.larga)
  const desvios = cortas.map((x) => x.resultado.desvio_palabras).filter((x: number | null): x is number => x !== null)
  const vueltas = largas.map((x) => x.resultado.vuelve_ms).filter((x: number | null): x is number => x !== null)
  return [
    { situacion: 'literal', n: nTomas, ...resumirCrudos(porFila.literal), verdad: null },
    { situacion: 'frase repetida', n: nTomas, ...resumirCrudos(porFila.repetida), verdad: null },
    { situacion: 'pausa', n: nTomas, ...resumirCrudos(porFila.pausa), verdad: null },
    {
      situacion: 'improvisación',
      n: n('improvisacion').length,
      ...resumirCrudos(porFila.improvisacion),
      verdad: { pct_adelantada_2: resumirCrudos(porFila.improvisacion).pct_adelantada_2 }
    },
    {
      situacion: 'salto',
      n: saltos.length,
      ...resumirCrudos(porFila.salto),
      verdad: {
        cumplen: saltos.filter((x) => x.resultado.cumple).length,
        de: saltos.length,
        no_llegan_en_20_s: saltos.length - llegadas.length,
        llega_mediana_ms: llegadas.length ? perG2(llegadas, 50) : null,
        llega_max_ms: llegadas.length ? Math.max(...llegadas) : null
      }
    },
    {
      situacion: 'cita corta',
      n: cortas.length,
      ...resumirCrudos(porFila.cita_corta),
      verdad: {
        cumplen: cortas.filter((x) => x.resultado.cumple).length,
        de: cortas.length,
        llegan_a_la_cita: cortas.filter((x) => x.resultado.llega_a_la_cita).length,
        peor_desvio_palabras: desvios.length ? Math.max(...desvios) : null
      }
    },
    {
      situacion: 'cita larga',
      n: largas.length,
      ...resumirCrudos(porFila.cita_larga),
      verdad: {
        cumplen: largas.filter((x) => x.resultado.cumple).length,
        de: largas.length,
        llegan_a_la_cita: largas.filter((x) => x.resultado.llega_a_la_cita).length,
        no_vuelven_en_3_s: largas.length - vueltas.filter((x: number) => x <= CITA_VUELTA_MS).length,
        vuelve_mediana_ms: vueltas.length ? perG2(vueltas, 50) : null,
        vuelve_max_ms: vueltas.length ? Math.max(...vueltas) : null
      }
    },
    // -G4- dos filas más, al final para no mover las de antes: la relectura y el salto natural -A1 y A2-
    ...filasNaturales(porFila)
  ]
}

// -G4- LA RELECTURA Y EL SALTO NATURAL, como filas de la tabla por situación. relectura: las muestras mientras
// la voz relee, y cuántas relecturas de RELECTURA_LARGA palabras o más alcanza la pantalla en 3 s. salto
// natural: cuántos saltos de la voz alcanza la pantalla en 3 s. porFila.todas trae la lectura entera.
function filasNaturales(porFila: Record<string, Crudos[]>) {
  // todas las relecturas de la lectura -aunque empiecen en una pausa-; las muestras, solo las de la relectura
  const rel = (porFila.todas ?? []).flatMap((c) => c.relecturas ?? [])
  const largas = rel.filter((r) => r.larga)
  const llegR = largas.map((r) => r.llega_ms).filter((x): x is number => x !== null)
  const sn = (porFila.todas ?? []).flatMap((c) => c.saltosNaturales ?? [])
  const llegS = sn.map((r) => r.llega_ms).filter((x): x is number => x !== null)
  return [
    {
      situacion: 'relectura',
      n: rel.length,
      ...resumirCrudos(porFila.relectura ?? []),
      verdad: {
        largas: largas.length,
        largas_en_3_s: largas.filter((r) => r.en_3_s).length,
        llega_mediana_ms: llegR.length ? perG2(llegR, 50) : null,
        llega_max_ms: llegR.length ? Math.max(...llegR) : null,
        no_llegan_en_20_s: largas.length - llegR.length
      } as Record<string, number | null>
    },
    {
      situacion: 'salto natural',
      n: sn.length,
      // sin números de 2.3: un salto natural no tiene ventana propia; lo suyo es la verdad -en 3 s-
      ...resumirCrudos([]),
      verdad: {
        de: sn.length,
        en_3_s: sn.filter((r) => r.en_3_s).length,
        llega_mediana_ms: llegS.length ? perG2(llegS, 50) : null,
        llega_max_ms: llegS.length ? Math.max(...llegS) : null,
        no_llegan_en_20_s: sn.length - llegS.length
      } as Record<string, number | null>
    }
  ]
}

// -G3- Una fila de la tabla por situación, para hoy y para el modelo. Antes vivía dentro de
// imprimirTablaSituaciones -mismo texto, celda por celda-; 'motor' es la columna extra de la tabla lado a lado.
type FilaSituacion = ReturnType<typeof filasDeSituacion>[number]
function celdasSituacion(f: FilaSituacion, motor?: string): string {
    let verdad = '-'
    const v = f.verdad as any
    if (f.situacion === 'salto' && v) {
      verdad = `cumplen ${v.cumplen}/${v.de} · al renglón nuevo: mediana ${fNum(v.llega_mediana_ms, ' ms')}, máx ${fNum(v.llega_max_ms, ' ms')}${v.no_llegan_en_20_s ? ` · ${v.no_llegan_en_20_s} no llegan en 20 s` : ''}`
    // -G3- Antes: } else if (f.situacion === 'cita' && v) {
    } else if (f.situacion === 'cita corta' && v) {
      const d = v.peor_desvio_palabras
      verdad = `cumplen ${v.cumplen}/${v.de} · peor desvío hacia la cita ${d === null ? '-' : (d >= 0 ? '+' : '') + d} palabras`
    } else if (f.situacion === 'cita larga' && v) {
      verdad = `cumplen ${v.cumplen}/${v.de} · llegan a la cita ${v.llegan_a_la_cita} · vuelven al hueco: mediana ${fNum(v.vuelve_mediana_ms, ' ms')}, máx ${fNum(v.vuelve_max_ms, ' ms')}${v.no_vuelven_en_3_s ? ` · ${v.no_vuelven_en_3_s} no vuelven en 3 s` : ''}`
    } else if (f.situacion === 'relectura' && v) {
      // -G4-
      verdad = `de ${RELECTURA_LARGA} palabras o más: ${v.largas_en_3_s}/${v.largas} en 3 s · al renglón releído: mediana ${fNum(v.llega_mediana_ms, ' ms')}, máx ${fNum(v.llega_max_ms, ' ms')}${v.no_llegan_en_20_s ? ` · ${v.no_llegan_en_20_s} no llegan en 20 s` : ''}`
    } else if (f.situacion === 'salto natural' && v) {
      // -G4-
      verdad = `${v.en_3_s}/${v.de} en 3 s · al renglón nuevo: mediana ${fNum(v.llega_mediana_ms, ' ms')}, máx ${fNum(v.llega_max_ms, ' ms')}${v.no_llegan_en_20_s ? ` · ${v.no_llegan_en_20_s} no llegan en 20 s` : ''}`
    } else if (f.situacion === 'improvisación' && v) {
      verdad = `renglón adelantado ≥ +2 palabras: ${fNum(v.pct_adelantada_2, '%')} del tiempo`
    }
    const pa = f.peor_adelanto
    return (
      '| ' +
        [
          f.situacion,
          ...(motor ? [motor] : []),
          String(f.n),
          `${f.segundos} s`,
          fNum(f.renglon_igual, '%'),
          fNum(f.renglon_atras1, '%'),
          fNum(f.renglon_adelante, '%'),
          fNum(f.pct_adelantada_2, '%'),
          fNum(f.cambio_renglon_mediana_ms, ' ms'),
          fNum(f.cambio_renglon_tarde_pct, '%'),
          fNum(f.cambio_renglon_antes_pct, '%'),
          pa === null ? '-' : pa >= 0 ? `+${pa}` : String(pa),
          // -G3b- injustificados, como en la 2.3. Antes: String(f.retrocesos_visibles),
          String(f.retrocesos_injustificados ?? f.retrocesos_visibles),
          String(f.saltos_injustificados),
          fNum(f.quieto_pct_hablando, '%'),
          fNum(f.latencia_retomar_mediana_ms, ' ms'),
          verdad
        ].join(' | ') +
        ' |'
    )
}

const COLS_SITUACION = [
  'situación', 'n', 'segundos', 'renglon =', 'uno atras', 'adelantado', 'adel ≥+2', 'cambio med', 'tarde',
  'antes', 'peor adel', 'retro', 'saltos', 'quieto', 'retomar', 'verdad'
]

// -G3- titulo y filas: la misma tabla para el modelo; sin ellos, la de hoy, como en G2.
// Antes: function imprimirTablaSituaciones(res: ReturnType<typeof medirSituaciones>) {
// -G6- Sin la tabla de hoy -salió con el motor viejo- las filas son siempre las del modelo. Antes:
//   titulo = 'TABLA POR SITUACIÓN — MOTOR DE HOY, SIMULACIÓN banco (G2)', filas: FilaSituacion[] = res.filas
function imprimirTablaSituaciones(
  res: ReturnType<typeof medirSituaciones>,
  titulo: string,
  filas: FilaSituacion[]
) {
  console.log('\n' + titulo)
  const cols = COLS_SITUACION
  console.log('| ' + cols.join(' | ') + ' |')
  console.log('|' + '---|'.repeat(cols.length))
  for (const f of filas) console.log(celdasSituacion(f))
  console.log(`\ntelefono: ${res.telefono}.`)
  console.log(
    res.improvisacion_natural.segundos > 0
      ? `improvisación natural en las tomas sin alterar: ${res.improvisacion_natural.segundos} s, adelantado ≥ +2: ${fNum(res.improvisacion_natural.pct_adelantada_2, '%')}`
      : 'improvisación natural en las tomas sin alterar: ninguna -la vara no marca tramos fuera-; la fila es solo de las construidas.'
  )
  console.log('quieto no se cuenta en pausa ni en improvisación -igual que en 2.3-; retomar solo existe tras una pausa.')
}

// -G2- `npm run ilusion -- --dir <carpeta> --situaciones [--semilla N]`. Convive con --dir y con los registros
// sueltos, igual que la tabla 2.3; sin --dir busca las tomas en la misma ruta por defecto -la del PC de
// Javier-. Con --situaciones se mide solo esto: la tabla 2.3 sigue saliendo sin el argumento.
const ARGS_G2 = process.argv.slice(2)
const PIDE_SITUACIONES = ARGS_G2.includes('--situaciones')
// -G3- --modelo: la fila 'modelo' en la tabla 2.3, o la tabla del modelo junto a la de hoy con --situaciones
const PIDE_MODELO = ARGS_G2.includes('--modelo')
if (!process.env.VITEST && PIDE_SITUACIONES) {
  let dir = DIR_NOV_DEFECTO
  let semilla = SEMILLA_G2
  const sueltos: string[] = []
  for (let i = 0; i < ARGS_G2.length; i++) {
    if (ARGS_G2[i] === '--dir' && ARGS_G2[i + 1]) dir = ARGS_G2[++i]
    else if (ARGS_G2[i] === '--semilla' && ARGS_G2[i + 1]) semilla = Number(ARGS_G2[++i])
    else if (ARGS_G2[i] === '--situaciones') continue // la bandera misma: no es un registro
    else if (ARGS_G2[i] === '--modelo') continue // -G3- tampoco
    else sueltos.push(ARGS_G2[i])
  }
  if (!Number.isFinite(semilla)) throw new Error('--semilla tiene que ser un número')
  let rutas: string[]
  let carpetaOido: string | undefined
  if (sueltos.length > 0) {
    rutas = sueltos
  } else {
    const dirLecturas = fs.existsSync(path.join(dir, 'lecturas')) ? path.join(dir, 'lecturas') : dir
    carpetaOido = fs.existsSync(path.join(dir, 'oido')) ? path.join(dir, 'oido') : undefined
    rutas = fs
      .readdirSync(dirLecturas)
      .filter((f) => f.endsWith('.registro.txt') || f.endsWith('.motor.txt'))
      .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
      .map((f) => path.join(dirLecturas, f))
  }
  const registrosG2: RegistroG2[] = []
  for (const ruta of rutas) {
    const texto = fs.readFileSync(ruta, 'utf8')
    if (/^# camino:\s*flotante/m.test(texto)) {
      console.log(`[G2] fuera: ${path.basename(ruta)} es de la ventana flotante; G2 arma situaciones con las tomas de la app`)
      continue
    }
    const audios = resolverAudiosParaRegistro(ruta, texto, carpetaOido)
    if (!audios.length) console.log(`[G2] aviso: ${path.basename(ruta)} sin audio .pcm -la vara no tendrá pausas de energía-`)
    registrosG2.push({ nombre: ruta, texto, audios })
  }
  // -G3- Antes: const res = medirSituaciones(registrosG2, semilla)
  // -G6- siempre con el modelo: la tabla de hoy salió. Antes: medirSituaciones(registrosG2, semilla, {}, PIDE_MODELO)
  const res = medirSituaciones(registrosG2, semilla, {}, true)
  // -G6- las variantes medidas son las del modelo. Antes: ${res.variantes.length}
  console.log(`\n[G2] semilla ${semilla} · ${res.modelo ? res.modelo.variantes.length : 0} variantes medidas · ${res.descartes.length} descartes`)
  for (const d of res.descartes) console.log(`[G2] descarte ${d}`)
  // -G3- la línea de cada variante, para hoy -[G2]- y para el modelo -[G3 modelo]-. La de la cita dice si es
  // corta o larga y, en la larga, cuándo vuelve al hueco.
  const lineaVariante = (va: any, marca: string) => {
    const r = va.resultado
    const det =
      va.verdad.tipo === 'salto'
        ? `llega ${r.llega_ms === null ? 'nunca -20 s-' : r.llega_ms + ' ms'} · ${r.cumple ? 'cumple' : 'NO cumple'}`
        : va.verdad.tipo === 'cita'
          ? // Antes: `renglón máx ${r.renglon_max} -hueco ${r.renglon_hueco}, cita ${r.renglon_cita}- · desvío ${r.desvio_palabras} · ${r.cumple ? 'cumple' : 'NO cumple'}`
            `${r.larga ? 'larga' : 'corta'}, ${r.palabras} palabras · renglón máx ${r.renglon_max} -hueco ${r.renglon_hueco}, cita ${r.renglon_cita}- · desvío ${r.desvio_palabras}${r.larga ? ` · vuelve ${r.vuelve_ms === null ? 'nunca -3 s-' : r.vuelve_ms + ' ms'}` : ''} · ${r.cumple ? 'cumple' : 'NO cumple'}`
          : `adelantado ≥ +2: ${fNum(r.pct_adelantada_2, '%')}`
    console.log(`${marca} ${va.id}: ${va.verdad.ms_inicio}-${va.verdad.ms_fin} ms · ${det}`)
  }
  // -G6- Aquí se imprimían las variantes y la tabla de hoy -[G2]-, y la tabla lado a lado de hoy y el modelo;
  // salieron con el motor viejo. Quedan las del modelo, con los mismos títulos. Antes:
  //   for (const va of res.variantes) lineaVariante(va, '[G2]')
  //   imprimirTablaSituaciones(res)
  //   ... la tabla «HOY Y MODELO, LADO A LADO (G3)»
  if (res.modelo) {
    for (const va of res.modelo.variantes) lineaVariante(va, '[G3 modelo]')
    imprimirTablaSituaciones(res, 'TABLA POR SITUACIÓN — MODELO, SIMULACIÓN banco (G3)', res.modelo.filas)
  }

  let commit = 'local'
  try {
    commit = execSync('git rev-parse --short HEAD').toString().trim()
  } catch {}
  const hoy = new Date()
  const fecha = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
  const destino = process.env.SALIDA || `docs/mediciones/situaciones/${fecha}-${commit}.json`
  fs.mkdirSync(path.dirname(destino), { recursive: true })
  fs.writeFileSync(destino, JSON.stringify({ fecha, commit, ...res }, null, 1) + '\n', 'utf8')
  console.log(`\nguardado en ${destino}`)
}

const esPrincipal = !process.env.VITEST
// -G2- Con --situaciones corre el bloque G2 de arriba y no la tabla 2.3. Antes: if (esPrincipal) {
if (esPrincipal && !PIDE_SITUACIONES) {
  const args = process.argv.slice(2)
  let dir = DIR_NOV_DEFECTO
  const archivosExplicitos: string[] = []
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--dir' && args[i + 1]) {
      dir = args[++i]
    } else if (args[i] === '--modelo') {
      // -G3- la bandera no es un registro
      continue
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
    // -G3- Antes: return evaluarRegistroIlusion(texto, audios, { registroNombre: regRuta })
    return evaluarRegistroIlusion(texto, audios, { registroNombre: regRuta, ...(PIDE_MODELO ? { modelo: true } : {}) })
  })

  const normales = resultados.filter((r) => r.camino !== 'flotante')
  const flotantes = resultados.filter((r) => r.camino === 'flotante')
  if (normales.length > 0) imprimirTabla23(normales, 'TABLA 2.3 — APP NORMAL')
  if (flotantes.length > 0) imprimirTabla23(flotantes, 'TABLA 2.3 — VENTANA FLOTANTE')
  // -G4- A1 y A2: las situaciones de las lecturas naturales, con la relectura y los saltos naturales
  if (normales.length > 0) imprimirSituacionesNaturales(normales, 'TABLA POR SITUACIÓN — LECTURAS, APP NORMAL (G4)')
  if (flotantes.length > 0) imprimirSituacionesNaturales(flotantes, 'TABLA POR SITUACIÓN — LECTURAS, VENTANA FLOTANTE (G4)')

  let commit = 'local'
  try {
    commit = execSync('git rev-parse --short HEAD').toString().trim()
  } catch {}
  const hoy = new Date()
  const fecha = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
  const destino = process.env.SALIDA || `docs/mediciones/ilusion/${fecha}-${commit}.json`
  fs.mkdirSync(path.dirname(destino), { recursive: true })
  // -G4- sin los crudos por situación -son todas las muestras otra vez-: va la tabla ya resumida de cada lectura.
  // Antes: fs.writeFileSync(destino, JSON.stringify(resultados, null, 1) + '\n', 'utf8')
  const paraJson = resultados.map(({ situaciones: _s, ...r }) => {
    void _s
    return { ...r, situaciones_tabla: filasSituacionesNaturales([resultados.find((x) => x.registro === r.registro)!]) }
  })
  fs.writeFileSync(destino, JSON.stringify(paraJson, null, 1) + '\n', 'utf8')
  console.log(`\nguardado en ${destino}`)
}
