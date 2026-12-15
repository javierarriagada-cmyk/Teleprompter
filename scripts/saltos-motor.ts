// LOS SALTOS DEL MOTOR, VARIANTE POR VARIANTE -motor-ventana, 15-12-2026-: `npm run saltos`.
//
// Repite las tomas del banco -y los registros que se pasen como argumento- con tres modelos: el de hoy -72e965c,
// sin los cambios A, B y C de modelo.ts-, +A+B -la vuelta caduca a los 60 s y el piso de la evidencia con K = 10- y
// +ventana -además, el salto lejano solo a lo que se ve-. Por grupo saca los saltos del motor -saltosMotor.ts:
// buenos, falsos y sus segundos lejos, reinicios, la pantalla en relecturas e improvisaciones-, los buenos de hoy
// perdidos o atrasados en cada variante y las cifras de siempre del banco -bancoMotor.ts-.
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
import { medirSaltos, compararBuenos, type SaltosToma, type Movimiento, type PasoSerie } from '../src/pruebas/saltosMotor'
import { calcularVara } from './vara'

export const HOY: Param = { ...PARAM, VUELTA_MS: Infinity, K_EVIDENCIA: Infinity, VENTANA: 0 }
export const AB: Param = { ...HOY, VUELTA_MS: 60000, K_EVIDENCIA: 10 }
export const VENTANA: Param = { ...AB, VENTANA: 1 }
export const VARIANTES: Array<{ nombre: string; param: Param }> = [
  { nombre: 'hoy', param: HOY },
  { nombre: '+A+B', param: AB },
  { nombre: '+ventana', param: VENTANA }
]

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

const args = process.argv.slice(2)
// --variante nombre=JSON: una variante más, sobre +A+B -los valores "Inf" son Infinity-. --grupos A,B: solo esos
// grupos del banco -y los registros pasados como argumento-. Sirven para barrer los parámetros de la ventana.
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--variante') {
    const [nombre, json] = args[i + 1].split(/=(.*)/s)
    VARIANTES.push({ nombre, param: { ...AB, ...JSON.parse(json, (_k, x) => (x === 'Inf' ? Infinity : x)) } })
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

type PorVariante = { saltos: SaltosToma[]; crudos: CrudosToma[]; perdidos: number; atrasados: Array<{ toma: string; ms: number; de: number; a: number; atrasoMs: number }>; perdidosLista: Array<{ toma: string; ms: number; de: number; a: number }>; reinicioLista: Array<{ toma: string; ms: number; de: number; a: number }> }
const resultado: any = { variantes: VARIANTES.map((v) => v.nombre), grupos: [] }
const filas: string[] = ['| grupo | variante | buenos | falsos | s falsos | reinicios | correcciones | buenos perdidos | buenos atrasados | relecturas c/ salto | improvisaciones c/ salto | atraso med | p90 | vivo% | +abajo% | cambios |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|']

for (const g of GRUPOS) {
  const porVar: Record<string, PorVariante> = {}
  for (const v of VARIANTES) porVar[v.nombre] = { saltos: [], crudos: [], perdidos: 0, atrasados: [], perdidosLista: [], reinicioLista: [] }
  const tomas: any[] = []
  for (const a of g.archivos) {
    const texto = fs.readFileSync(a, 'utf8')
    const vara = calcularVara(texto, [], { registroNombre: path.basename(a) })
    let movHoy: Movimiento[] = []
    const toma: any = { archivo: path.basename(a), variantes: {} }
    for (const v of VARIANTES) {
      const r = medirTomaEnBanco(texto, { sinTelefono: g.sinTelefono, param: v.param })
      const serie: PasoSerie[] = r.serie ?? []
      const s = medirSaltos(serie, vara)
      const pv = porVar[v.nombre]
      pv.saltos.push(s)
      pv.crudos.push(r.crudos)
      if (v.nombre === 'hoy') movHoy = s.movimientos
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
        for (const m of s.movimientos) console.log(`  ${mmss(m.ms)}  ${m.ms}  ${m.de.toFixed(0)} → ${m.a.toFixed(0)}  ${m.tipo}${m.segundosLejos ? `  ${m.segundosLejos.toFixed(1)} s lejos` : ''}`)
      }
    }
    tomas.push(toma)
  }
  const grupo: any = { nombre: g.nombre, tomas: tomas.length, variantes: {} }
  for (const v of VARIANTES) {
    const pv = porVar[v.nombre]
    const suma = (f: (s: SaltosToma) => number) => pv.saltos.reduce((x, s) => x + f(s), 0)
    const cifras: CifrasBanco = cifrasDe(juntarCrudos(pv.crudos))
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
      cifras
    }
    grupo.variantes[v.nombre] = r
    const comp = v.nombre === 'hoy' ? '-' : String(r.perdidos)
    const atr = v.nombre === 'hoy' ? '-' : `${r.atrasados.length}${r.atrasados.length ? ` (máx ${(Math.max(...r.atrasados.map((x) => x.atrasoMs)) / 1000).toFixed(1)} s)` : ''}`
    filas.push(`| ${g.nombre} (${tomas.length}) | ${v.nombre} | ${r.buenos} | ${r.falsos} | ${f1(r.segundosFalsos)} | ${r.reinicios} | ${r.correcciones} | ${comp} | ${atr} | ${r.relecturasConSalto} de ${r.relecturasVoz} | ${r.fueraConSalto} de ${r.fueraVoz} | ${f1(cifras.atrasoMedio)} | ${f1(cifras.atrasoP90)} | ${cifras.renglonVivo.toFixed(0)} | ${cifras.masAbajo.toFixed(0)} | ${cifras.cambiosDeRenglon} |`)
  }
  resultado.grupos.push(grupo)
}

console.log('\n' + filas.join('\n'))
for (const g of resultado.grupos) {
  for (const v of VARIANTES.slice(1)) {
    const r = g.variantes[v.nombre]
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
