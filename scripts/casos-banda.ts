// -motor-banda, 17-12-2026- LOS CASOS NUEVOS DE LA BANDA, variante por variante: `npx vite-node scripts/casos-banda.ts`.
// Lee cada caso de src/pruebas/sinteticoBanda.ts con el motor de hoy -PARAM- y con las variantes de la banda, y
// -motor-banda-producto: PARAM ya es la banda 20/60-
// saca por caso si la pantalla hizo lo que tenía que hacer. --salida archivo.json guarda todo.
import fs from 'fs'
import { PARAM, type Param } from '../src/lib/modelo'
import { casosBanda, leerCasoBanda, revisarVocabulario, type ResultadoBanda } from '../src/pruebas/sinteticoBanda'

// -motor-banda-producto, 18-12-2026- la banda es el único motor -PARAM, 20 atrás y 60 adelante-. Salen las variantes
// que usaban BANDA, BANDA_ANCLA, BANDA_VISIBLE, BANDA_VUELTA, BANDA_B y K_EVIDENCIA, que ya no existen; quedan los
// anchos. --poda queda con las reglas que siguen en el motor. Las variantes que salen están en el informe del 17-12.
// Antes:
// const B: Param = { ...PARAM, BANDA: 1 }
// const VARIANTES: Array<{ nombre: string; param: Param }> = [
//   { nombre: 'hoy', param: PARAM },
//   { nombre: 'b20/40', param: { ...B, BANDA_ATRAS: 20, BANDA_ADELANTE: 40 } },
//   { nombre: 'b20/60', param: { ...B, BANDA_ATRAS: 20, BANDA_ADELANTE: 60 } },
//   { nombre: 'b20/100', param: { ...B, BANDA_ATRAS: 20, BANDA_ADELANTE: 100 } },
//   { nombre: 'b10/60', param: { ...B, BANDA_ATRAS: 10, BANDA_ADELANTE: 60 } },
//   { nombre: 'b30/60', param: { ...B, BANDA_ATRAS: 30, BANDA_ADELANTE: 60 } },
//   { nombre: 'b20/60 ancla cStar', param: { ...B, BANDA_ANCLA: 1 } },
//   { nombre: 'b20/60 visible', param: { ...B, BANDA_VISIBLE: 1 } },
//   { nombre: 'b20/60 sin vuelta', param: { ...B, BANDA_VUELTA: 0 } },
//   // -17-12 noche- la poda es solo el piso de la evidencia -ver saltos-motor.ts-. Antes: también VUELTA_MS: Infinity
//   { nombre: 'b20/100 poda', param: { ...B, BANDA_ADELANTE: 100, K_EVIDENCIA: Infinity } },
//   { nombre: 'b20/100 poda y vuelta sin hora', param: { ...B, BANDA_ADELANTE: 100, VUELTA_MS: Infinity, K_EVIDENCIA: Infinity } },
//   { nombre: 'B 35', param: { ...B, BANDA_ADELANTE: 100, BANDA_B: 35 } },
//   { nombre: 'B 55', param: { ...B, BANDA_ADELANTE: 100, BANDA_B: 55 } },
//   { nombre: 'B 80', param: { ...B, BANDA_ADELANTE: 100, BANDA_B: 80 } }
// ]
// const args = process.argv.slice(2)
// // --poda: en vez de las bandas, la banda 20/60 sin cada regla que la banda podría dejar de más -punto j del informe-.
// if (args.includes('--poda')) {
//   const b = { ...B, BANDA_ATRAS: 20, BANDA_ADELANTE: 60 }
//   VARIANTES.splice(
//     0,
//     VARIANTES.length,
//     { nombre: 'hoy', param: PARAM },
//     { nombre: 'b20/60', param: b },
//     { nombre: 'sin caducar la vuelta', param: { ...b, VUELTA_MS: Infinity } },
//     { nombre: 'sin K_EVIDENCIA', param: { ...b, K_EVIDENCIA: Infinity } },
//     { nombre: 'sin evidencia', param: { ...b, EVIDENCIA_SALTO: 0, EVIDENCIA_RELEE: 0 } },
//     { nombre: 'sin evidencia ni vuelta', param: { ...b, EVIDENCIA_SALTO: 0, EVIDENCIA_RELEE: 0, VUELTA_MS: Infinity, K_EVIDENCIA: Infinity } }
//   )
// }
const VARIANTES: Array<{ nombre: string; param: Param }> = [
  { nombre: 'banda', param: PARAM },
  { nombre: 'b20/40', param: { ...PARAM, BANDA_ATRAS: 20, BANDA_ADELANTE: 40 } },
  { nombre: 'b20/100', param: { ...PARAM, BANDA_ATRAS: 20, BANDA_ADELANTE: 100 } },
  { nombre: 'b10/60', param: { ...PARAM, BANDA_ATRAS: 10, BANDA_ADELANTE: 60 } },
  { nombre: 'b30/60', param: { ...PARAM, BANDA_ATRAS: 30, BANDA_ADELANTE: 60 } }
]
const args = process.argv.slice(2)
// --poda: en vez de los anchos, la banda sin cada regla que podría dejar de más -punto j del informe-.
if (args.includes('--poda')) {
  VARIANTES.splice(
    0,
    VARIANTES.length,
    { nombre: 'banda', param: PARAM },
    { nombre: 'sin caducar la vuelta', param: { ...PARAM, VUELTA_MS: Infinity } },
    { nombre: 'sin evidencia', param: { ...PARAM, EVIDENCIA_SALTO: 0, EVIDENCIA_RELEE: 0 } },
    { nombre: 'sin evidencia ni vuelta', param: { ...PARAM, EVIDENCIA_SALTO: 0, EVIDENCIA_RELEE: 0, VUELTA_MS: Infinity } }
  )
}
const iSal = args.indexOf('--salida')
const salida = iSal >= 0 ? args[iSal + 1] : null
const casos = casosBanda()
// -17-12- las raras tienen que ser raras: ninguna pareja a menos de 3 cambios ni parecida para el motor
console.log('vocabulario raro:', JSON.stringify(revisarVocabulario(casos)))
const todo: Record<string, ResultadoBanda[]> = {}
const f = (x: number) => (Number.isFinite(x) ? x.toFixed(1) : '-')
for (const v of VARIANTES) todo[v.nombre] = casos.map((c) => leerCasoBanda(c, v.param))
console.log(`| caso | espera | ${VARIANTES.map((v) => v.nombre).join(' | ')} |`)
console.log(`|---|---|${VARIANTES.map(() => '---').join('|')}|`)
casos.forEach((c, k) => {
  const celdas = VARIANTES.map((v) => {
    const r = todo[v.nombre][k]
    // quieta: peor atrás/peor adelante -y, con gracia, lo más adelante durante la cita-. alcanza: segundos hasta
    // seguir al lector -y, en una vuelta atrás, cuándo volvió a donde estaba-. sigue y dedo: segundos, antes.
    let det = r.espera === 'quieta' ? `${f(r.peorAtras)}/${f(r.peorAdelante)}` : `${f(r.llegaS)} s, ${f(r.antesAtras)}/${f(r.antesAdelante)}`
    if (c.graciaMs !== undefined) det += ` cita +${f(r.peorAdelanteCita)}`
    if (c.volverA !== undefined) det += ` vuelve ${f(r.vuelveS)} s`
    if (c.alFinal !== undefined) det += ` fin ${f(r.dispFinal)}`
    return `${r.ok ? 'ok' : 'FALLA'} ${det}`
  })
  console.log(`| ${c.nombre} | ${c.espera} | ${celdas.join(' | ')} |`)
})
console.log('\nfallas por variante:')
for (const v of VARIANTES) {
  const porGrupo: Record<string, number> = {}
  for (const r of todo[v.nombre]) if (!r.ok) porGrupo[r.grupo] = (porGrupo[r.grupo] ?? 0) + 1
  console.log(`  ${v.nombre}: ${todo[v.nombre].filter((r) => !r.ok).length} de ${casos.length} ${JSON.stringify(porGrupo)}  ms total ${todo[v.nombre].reduce((s, r) => s + r.ms, 0)}`)
}
if (salida) fs.writeFileSync(salida, JSON.stringify({ variantes: VARIANTES.map((v) => v.nombre), casos: casos.map((c) => c.nombre), todo }, null, 1))
