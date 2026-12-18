// LOS SALTOS DEL MOTOR, VARIANTE POR VARIANTE -motor-ventana, 15-12-2026-: `npm run saltos`.
//
// Repite las tomas del banco -y los registros que se pasen como argumento- con tres modelos: el de hoy -72e965c,
// sin los cambios A, B y C de modelo.ts-, +A+B -la vuelta caduca a los 60 s y el piso de la evidencia con K = 10- y
// +ventana -además, el salto lejano solo a lo que se ve-. Por grupo saca los saltos del motor -saltosMotor.ts:
// buenos, falsos y sus segundos lejos, reinicios, la pantalla en relecturas e improvisaciones-, los buenos de hoy
// perdidos o atrasados en cada variante y las cifras de siempre del banco -bancoMotor.ts-.
//
// -motor-banda-producto, 18-12-2026- la banda es el único motor: sin variantes de fábrica, solo 'banda' -PARAM-.
// La primera variante es la referencia de los buenos perdidos y atrasados -antes era siempre 'hoy'-. Para comparar
// con el motor de antes hay que correr el banco en esa versión. Antes: tres modelos, el de hoy primero.
//
// La repetición usa solo los arrastres anotados y lo que se veía en cada toma -geometriaDeToma, repetidor.ts-.
// La verdad de dónde estaba la voz es la vara -scripts/vara.ts-.
//
//   npm run saltos                               los cuatro grupos del banco
//   npm run saltos -- otra.motor.txt             además ese registro, como grupo propio
//   npm run saltos -- --salida /tmp/saltos.json  guarda todo; sin --salida solo imprime
//   npm run saltos -- --detalle otra.motor.txt   y la lista de movimientos de esa toma, uno por uno
//
// Un registro que no está en el repositorio -la lectura de 80 minutos- se pasa con su ruta y no se guarda nada
// de él en docs/: la salida va donde diga --salida.

import fs from 'fs'
import path from 'path'
import { PARAM, type Param } from '../src/lib/modelo'
import { medirTomaEnBanco, cifrasDe, juntarCrudos, type CrudosToma, type CifrasBanco } from '../src/pruebas/bancoMotor'
import { leerCorpus } from '../src/lib/repetidor'
import { tokenizarGuion } from '../src/lib/tokensGuion'
import { medirSaltos, compararBuenos, medirPerdidas, contarHablados, type SaltosToma, type Movimiento, type PasoSerie, type Perdidas } from '../src/pruebas/saltosMotor'
import { calcularVara } from './vara'

// -motor-banda-producto- salen HOY, AB y VENTANA: usaban K_EVIDENCIA y VENTANA, que ya no existen. Antes:
// export const HOY: Param = { ...PARAM, VUELTA_MS: Infinity, K_EVIDENCIA: Infinity, VENTANA: 0 }
// export const AB: Param = { ...HOY, VUELTA_MS: 60000, K_EVIDENCIA: 10 }
// export const VENTANA: Param = { ...AB, VENTANA: 1 }
// export const VARIANTES: Array<{ nombre: string; param: Param }> = [
//   { nombre: 'hoy', param: HOY },
//   { nombre: '+A+B', param: AB },
//   { nombre: '+ventana', param: VENTANA }
// ]
export const VARIANTES: Array<{ nombre: string; param: Param }> = [{ nombre: 'banda', param: PARAM }]

const GRUPOS: Array<{ nombre: string; archivos: string[]; sinTelefono?: boolean }> = [
  { nombre: 'Español', archivos: tomasEn('docs/registros/motor-24-sep') },
  { nombre: 'Inglés', archivos: tomasEn('docs/registros/ingles-27-sep') },
  { nombre: 'Larralde', archivos: tomasEn('docs/registros/tarea89') },
  { nombre: 'Largas', archivos: tomasEn('docs/registros/largas'), sinTelefono: true }
]

function tomasEn(carpeta: string): string[] {
  if (!fs.existsSync(carpeta)) return []
  const r: string[] = []
  for (const e of fs.readdirSync(carpeta, { withFileTypes: true })) {
    const p = path.join(carpeta, e.name)
    if (e.isDirectory()) r.push(...tomasEn(p))
    else if (e.name.endsWith('.motor.txt')) r.push(p)
  }
  return r.sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
}

// -motor-banda-producto, 18-12-2026- sale --banda: las variantes del estudio -la banda prendida o no, sus anchos, el
// ancla, la vuelta, la poda y la B- usaban parámetros que ya no existen. El estudio está en el informe del 17-12, en
// Drive. Las anchas que quedan se prueban con --variante 'b20/100={"BANDA_ADELANTE":100}'. Antes:
// // -motor-banda, 17-12-2026- --banda: las variantes del estudio de la banda, sobre el motor de b1db191 -PARAM, con
// // la ventana-, que pasa a ser 'hoy'. Cada --variante va entonces sobre PARAM. Antes: no existía
// const BASE_BANDA: Param = { ...PARAM, BANDA: 1 }
// const ESTUDIO_BANDA: Array<{ nombre: string; param: Param }> = [
//   { nombre: 'hoy', param: PARAM },
//   { nombre: 'b20/40', param: { ...BASE_BANDA, BANDA_ATRAS: 20, BANDA_ADELANTE: 40 } },
//   { nombre: 'b20/60', param: { ...BASE_BANDA, BANDA_ATRAS: 20, BANDA_ADELANTE: 60 } },
//   { nombre: 'b20/100', param: { ...BASE_BANDA, BANDA_ATRAS: 20, BANDA_ADELANTE: 100 } },
//   { nombre: 'b10/60', param: { ...BASE_BANDA, BANDA_ATRAS: 10, BANDA_ADELANTE: 60 } },
//   { nombre: 'b30/60', param: { ...BASE_BANDA, BANDA_ATRAS: 30, BANDA_ADELANTE: 60 } },
//   // -motor-banda, revisión- la banda sin la vuelta en el tramo, la 20/100 sin las reglas que sobran y la alternativa B
//   { nombre: 'b20/60 sin vuelta', param: { ...BASE_BANDA, BANDA_VUELTA: 0 } },
//   // -17-12 noche- la poda es solo el piso de la evidencia: sin él da igual en todo. Quitar además la hora de la vuelta
//   // mejora un falso de toma-34 y empeora uno de la lectura de 80 min -12:41, 3,3 → 10,2 s-: una vuelta vieja que no
//   // caduca tapa la nueva. Se queda. Antes: 'b20/100 poda' era también VUELTA_MS: Infinity
//   { nombre: 'b20/100 poda', param: { ...BASE_BANDA, BANDA_ADELANTE: 100, K_EVIDENCIA: Infinity } },
//   { nombre: 'b20/100 poda y vuelta sin hora', param: { ...BASE_BANDA, BANDA_ADELANTE: 100, VUELTA_MS: Infinity, K_EVIDENCIA: Infinity } },
//   { nombre: 'B 55', param: { ...BASE_BANDA, BANDA_ADELANTE: 100, BANDA_B: 55 } }
// ]
// let sobre: Param = AB
// const args = process.argv.slice(2)
// // -motor-banda, revisión- --en-tokens: las distancias en tokens, con las acotaciones, como antes del 17-12
// const SIN_ACOTACIONES = args.includes('--en-tokens')
// if (args.includes('--banda')) {
//   args.splice(args.indexOf('--banda'), 1)
//   VARIANTES.splice(0, VARIANTES.length, ...ESTUDIO_BANDA)
//   sobre = PARAM
// }
const sobre: Param = PARAM
const args = process.argv.slice(2)
// -motor-banda, revisión- --en-tokens: las distancias en tokens, con las acotaciones, como antes del 17-12
const SIN_ACOTACIONES = args.includes('--en-tokens')
// --solo a,b: solo esas variantes -'hoy' siempre-. Antes: no existía
// -motor-banda-producto- la primera siempre. Antes: const quedan = new Set(['hoy', ...args[i + 1].split(',')])
if (args.includes('--solo')) {
  const i = args.indexOf('--solo')
  const quedan = new Set([VARIANTES[0].nombre, ...args[i + 1].split(',')])
  args.splice(i, 2)
  for (let k = VARIANTES.length - 1; k >= 0; k--) if (!quedan.has(VARIANTES[k].nombre)) VARIANTES.splice(k, 1)
}
// --variante nombre=JSON: una variante más, sobre +A+B -los valores "Inf" son Infinity-. --grupos A,B: solo esos
// grupos del banco -y los registros pasados como argumento-. Sirven para barrer los parámetros de la ventana.
// -motor-banda-producto- las variantes van sobre PARAM, el motor de la banda.
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--variante') {
    const [nombre, json] = args[i + 1].split(/=(.*)/s)
    VARIANTES.push({ nombre, param: { ...sobre, ...JSON.parse(json, (_k, x) => (x === 'Inf' ? Infinity : x)) } })
    args.splice(i, 2)
    i--
  } else if (args[i] === '--grupos') {
    const quedan = new Set(args[i + 1].split(','))
    for (let k = GRUPOS.length - 1; k >= 0; k--) if (!quedan.has(GRUPOS[k].nombre)) GRUPOS.splice(k, 1)
    args.splice(i, 2)
    i--
  }
}
let salida: string | null = null
const detalle = new Set<string>()
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--salida') salida = args[++i]
  else if (args[i] === '--detalle') {
    const a = args[++i]
    detalle.add(path.resolve(a))
    if (!GRUPOS.some((g) => g.archivos.some((x) => path.resolve(x) === path.resolve(a)))) GRUPOS.push({ nombre: path.basename(a).replace(/\.motor\.txt(\.gz)?$/, ''), archivos: [a] })
  } else GRUPOS.push({ nombre: path.basename(args[i]).replace(/\.motor\.txt(\.gz)?$/, ''), archivos: [args[i]] })
}

const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`
const f1 = (x: number) => (Number.isFinite(x) ? x.toFixed(1) : '-')

type PorVariante = { perdidas: Perdidas[]; cambiados: Array<{ toma: string; m: Movimiento }>; saltos: SaltosToma[]; crudos: CrudosToma[]; perdidos: number; atrasados: Array<{ toma: string; ms: number; de: number; a: number; atrasoMs: number }>; perdidosLista: Array<{ toma: string; ms: number; de: number; a: number }>; reinicioLista: Array<{ toma: string; ms: number; de: number; a: number }>; archivos: string[] }
// -motor-banda- tomas con un reinicio largo del lector -medidos el 15-12: 38 y 109 palabras en toma-30-min, 127 en
// la inglesa 6b354819-. Antes: no existía
const TOMAS_CON_REINICIO = ['toma-30-min', '6b354819']
const resultado: any = { variantes: VARIANTES.map((v) => v.nombre), grupos: [] }
// -motor-banda- además: perdido -tramos, vuelto solo / al dedo / sin volver, segundos- y cuántos falsos de atrás
// eran reinicio o corrección con la regla vieja -viejos-. Antes: sin esas columnas
const filas: string[] = ['| grupo | variante | buenos | falsos | s falsos | viejos | buenos perdidos | buenos atrasados | relecturas c/ salto | improvisaciones c/ salto | perdido: tramos (solo/espera/dedo/sin) | s perdido (espera) | cita quieta: tramos / s | atraso med | p90 | vivo% | +abajo% | cambios | sin reinicios: atraso med / p90 / vivo% |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|']

for (const g of GRUPOS) {
  const porVar: Record<string, PorVariante> = {}
  for (const v of VARIANTES) porVar[v.nombre] = { perdidas: [], cambiados: [], saltos: [], crudos: [], perdidos: 0, atrasados: [], perdidosLista: [], reinicioLista: [], archivos: [] }
  const tomas: any[] = []
  for (const a of g.archivos) {
    const texto = fs.readFileSync(a, 'utf8')
    const vara = calcularVara(texto, [], { registroNombre: path.basename(a) })
    // -motor-banda, revisión- las distancias en palabras dichas: las acotaciones no se dicen -contarHablados-
    const corpus = leerCorpus(texto)
    const hablados = SIN_ACOTACIONES ? undefined : contarHablados(tokenizarGuion(corpus.guion).map((x) => !!x.esAcotacion))
    let movHoy: Movimiento[] = []
    const toma: any = { archivo: path.basename(a), variantes: {} }
    for (const v of VARIANTES) {
      const r = medirTomaEnBanco(texto, { sinTelefono: g.sinTelefono, param: v.param })
      const serie: PasoSerie[] = r.serie ?? []
      const s = medirSaltos(serie, vara, hablados)
      const pv = porVar[v.nombre]
      pv.saltos.push(s)
      const per = medirPerdidas(serie, vara, hablados)
      pv.perdidas.push(per)
      for (const m of s.movimientos) if (m.antes) pv.cambiados.push({ toma: path.basename(a), m })
      pv.crudos.push(r.crudos)
      pv.archivos.push(path.basename(a))
      // -motor-banda-producto- la referencia es la primera variante. Antes: if (v.nombre === 'hoy') movHoy = s.movimientos
      if (v === VARIANTES[0]) movHoy = s.movimientos
      else {
        const c = compararBuenos(movHoy, serie)
        pv.perdidos += c.perdidos.length
        for (const p of c.perdidos) pv.perdidosLista.push({ toma: path.basename(a), ms: p.ms, de: p.de, a: p.a })
        for (const p of c.dentroDeReinicio) pv.reinicioLista.push({ toma: path.basename(a), ms: p.ms, de: p.de, a: p.a })
        for (const x of c.atrasados) pv.atrasados.push({ toma: path.basename(a), ms: x.hoy.ms, de: x.hoy.de, a: x.hoy.a, atrasoMs: x.atrasoMs })
      }
      toma.variantes[v.nombre] = { saltos: s, cifras: r.cifras }
      if (detalle.has(path.resolve(a))) {
        console.log(`\n${path.basename(a)} · ${v.nombre}`)
        for (const m of s.movimientos) console.log(`  ${mmss(m.ms)}  ${m.ms}  ${m.de.toFixed(0)} → ${m.a.toFixed(0)}  ${m.tipo}${m.antes ? ` (antes ${m.antes})` : ''}${m.segundosLejos ? `  ${m.segundosLejos.toFixed(1)} s lejos` : ''}`)
        for (const x of per.lista) console.log(`  perdido ${mmss(x.ms)}–${mmss(x.hastaMs)} peor ${x.peor.toFixed(0)} · ${x.fin}`)
      }
    }
    tomas.push(toma)
  }
  const grupo: any = { nombre: g.nombre, tomas: tomas.length, variantes: {} }
  for (const v of VARIANTES) {
    const pv = porVar[v.nombre]
    const suma = (f: (s: SaltosToma) => number) => pv.saltos.reduce((x, s) => x + f(s), 0)
    const cifras: CifrasBanco = cifrasDe(juntarCrudos(pv.crudos))
    // -motor-banda- las mismas cifras sin las tomas donde el lector volvió a empezar un trozo largo -los reinicios de
    // 38, 109 y 127 palabras-: ahí la banda deja la pantalla donde estaba, a propósito. Antes: no existía
    const sinReinicio = pv.crudos.filter((_c, k) => !TOMAS_CON_REINICIO.some((t) => pv.archivos[k].startsWith(t)))
    const cifrasSinReinicio: CifrasBanco | null = sinReinicio.length ? cifrasDe(juntarCrudos(sinReinicio)) : null
    const r = {
      buenos: suma((s) => s.buenos),
      falsos: suma((s) => s.falsos),
      segundosFalsos: suma((s) => s.segundosFalsos),
      reinicios: suma((s) => s.reinicios),
      correcciones: suma((s) => s.correcciones),
      relecturasVoz: suma((s) => s.relecturasVoz),
      relecturasConSalto: suma((s) => s.relecturasConSalto),
      fueraVoz: suma((s) => s.fueraVoz),
      fueraConSalto: suma((s) => s.fueraConSalto),
      perdidos: pv.perdidos,
      perdidosLista: pv.perdidosLista,
      reinicioLista: pv.reinicioLista,
      atrasados: pv.atrasados,
      cifras,
      cifrasSinReinicio,
      perdidasTramos: pv.perdidas.reduce((x, q) => x + q.tramos, 0),
      vueltoSolo: pv.perdidas.reduce((x, q) => x + q.vueltoSolo, 0),
      alDedo: pv.perdidas.reduce((x, q) => x + q.alDedo, 0),
      sinVolver: pv.perdidas.reduce((x, q) => x + q.sinVolver, 0),
      espera: pv.perdidas.reduce((x, q) => x + q.espera, 0),
      cita: pv.perdidas.reduce((x, q) => x + q.cita, 0),
      segundosPerdido: pv.perdidas.reduce((x, q) => x + q.segundos, 0),
      segundosEspera: pv.perdidas.reduce((x, q) => x + q.segundosEspera, 0),
      segundosCita: pv.perdidas.reduce((x, q) => x + q.segundosCita, 0),
      cambiados: pv.cambiados.map((c) => ({ toma: c.toma, ms: c.m.ms, de: c.m.de, a: c.m.a, antes: c.m.antes, segundosLejos: c.m.segundosLejos }))
    }
    grupo.variantes[v.nombre] = r
    // -motor-banda-producto- la primera variante no se compara. Antes: v.nombre === 'hoy' en las dos
    const comp = v === VARIANTES[0] ? '-' : String(r.perdidos)
    const atr = v === VARIANTES[0] ? '-' : `${r.atrasados.length}${r.atrasados.length ? ` (máx ${(Math.max(...r.atrasados.map((x) => x.atrasoMs)) / 1000).toFixed(1)} s)` : ''}`
    filas.push(`| ${g.nombre} (${tomas.length}) | ${v.nombre} | ${r.buenos} | ${r.falsos} | ${f1(r.segundosFalsos)} | ${r.cambiados.length} | ${comp} | ${atr} | ${r.relecturasConSalto} de ${r.relecturasVoz} | ${r.fueraConSalto} de ${r.fueraVoz} | ${r.perdidasTramos - r.cita} (${r.vueltoSolo}/${r.espera}/${r.alDedo}/${r.sinVolver}) | ${f1(r.segundosPerdido)} (${f1(r.segundosEspera)}) | ${r.cita} / ${f1(r.segundosCita)} | ${f1(cifras.atrasoMedio)} | ${f1(cifras.atrasoP90)} | ${cifras.renglonVivo.toFixed(0)} | ${cifras.masAbajo.toFixed(0)} | ${cifras.cambiosDeRenglon} | ${r.cifrasSinReinicio ? `${f1(r.cifrasSinReinicio.atrasoMedio)} / ${f1(r.cifrasSinReinicio.atrasoP90)} / ${r.cifrasSinReinicio.renglonVivo.toFixed(0)}` : '-'} |`)
  }
  resultado.grupos.push(grupo)
}

console.log('\n' + filas.join('\n'))
for (const g of resultado.grupos) {
  for (const v of VARIANTES) {
    const r = g.variantes[v.nombre]
    for (const c of r.cambiados) console.log(`  ${g.nombre} ${v.nombre}: falso que antes era ${c.antes}: ${c.toma} ${mmss(c.ms)} ${c.de.toFixed(0)} → ${c.a.toFixed(0)}, ${c.segundosLejos.toFixed(1)} s lejos`)
    for (const p of r.reinicioLista) console.log(`  ${g.nombre} ${v.nombre}: dentro de un reinicio, al dedo: ${p.toma} ${mmss(p.ms)} ${p.de.toFixed(0)} → ${p.a.toFixed(0)}`)
    for (const p of r.perdidosLista) console.log(`  ${g.nombre} ${v.nombre}: perdido ${p.toma} ${mmss(p.ms)} ${p.de.toFixed(0)} → ${p.a.toFixed(0)}`)
    for (const p of r.atrasados) console.log(`  ${g.nombre} ${v.nombre}: atrasado ${p.toma} ${mmss(p.ms)} ${p.de.toFixed(0)} → ${p.a.toFixed(0)} en ${(p.atrasoMs / 1000).toFixed(2)} s`)
  }
}
if (salida) {
  fs.mkdirSync(path.dirname(salida), { recursive: true })
  fs.writeFileSync(salida, JSON.stringify(resultado, null, 1) + '\n')
  console.log(`\nguardado en ${salida}`)
}
