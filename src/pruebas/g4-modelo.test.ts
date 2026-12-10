// G4, 09-12-2026: LA RELECTURA LARGA VUELVE -src/lib/modelo.ts, orden G4, parte B3-.
// Pruebas de lógica, sin píxeles, con la misma voz simulada de g3b-modelo.test.ts: parciales que crecen palabra a
// palabra cada 400 ms, 300 ms después de cada palabra, y el volumen cada 100 ms.
//   1. el lector lee 40 palabras y vuelve 15 atrás a releer: la pantalla vuelve al renglón releído en 3 s o menos;
//   2. la misma relectura sin evidencia suficiente -EVIDENCIA_RELEE inalcanzable- no mueve la pantalla atrás: así
//      se ve que la vuelta sale de la regla de la relectura y no de otra parte.
import { describe, expect, test } from 'vitest'
import { crearModelo, PARAM, type Modelo } from '../lib/modelo'

const MS_PALABRA = 400
const LATENCIA = 300

function oirMirando(m: Modelo, oido: string[], t0: number, hasta: number): Array<[number, number]> {
  const ev: Array<{ ms: number; f: () => void }> = []
  oido.forEach((_, k) => {
    const fin = t0 + (k + 1) * MS_PALABRA
    ev.push({ ms: fin + LATENCIA, f: () => m.oirParcial(oido.slice(0, k + 1).join(' '), fin + LATENCIA) })
  })
  const tFin = t0 + oido.length * MS_PALABRA
  for (let t = t0 - 1000; t <= hasta; t += 100) ev.push({ ms: t, f: () => m.oirVolumen(t >= t0 && t < tFin ? 0.02 : 0.001, t) })
  ev.sort((a, b) => a.ms - b.ms)
  const serie: Array<[number, number]> = []
  let i = 0
  for (let t = t0; t <= hasta; t += 50) {
    while (i < ev.length && ev[i].ms <= t) ev[i++].f()
    serie.push([t, m.mostrar(t)])
  }
  return serie
}
function leer(m: Modelo, palabras: string[], t0: number): number {
  const hasta = t0 + palabras.length * MS_PALABRA + LATENCIA + 50
  oirMirando(m, palabras, t0, hasta)
  const conTiempo = palabras.map((w, k) => ({ w, ini: t0 + k * MS_PALABRA, fin: t0 + (k + 1) * MS_PALABRA - 20 }))
  m.oirFinal(conTiempo, hasta)
  m.mostrar(hasta)
  return hasta
}
const RELLENO = (n: number, pref: string) => Array.from({ length: n }, (_, k) => `${pref}${String.fromCharCode(97 + (k % 26))}${String.fromCharCode(97 + (Math.floor(k / 26) % 26))}${String.fromCharCode(97 + Math.floor(k / 676))}`)

describe('G4 · B3: la relectura larga vuelve', () => {
  const palabras = RELLENO(200, 'ra')
  const guion = palabras.join(' ')
  // lee 0 a 39 -en 4 FINAL de 10- y vuelve a la 25: relee 15 palabras, 25 a 36
  function releer(param = PARAM) {
    const m = crearModelo(guion, 0, param)
    let t = 1000
    for (let k = 0; k < 40; k += 10) t = leer(m, palabras.slice(k, k + 10), t + 200)
    const antes = m.mostrar(t)
    const t0 = t + 300
    const serie = oirMirando(m, palabras.slice(25, 37), t0, t0 + 12 * MS_PALABRA + 1000)
    return { antes, t0, serie }
  }

  test('la pantalla vuelve al renglón releído en 3 s o menos', () => {
    const { antes, t0, serie } = releer()
    expect(antes).toBeGreaterThan(38)
    const vuelve = serie.find(([, a]) => a <= 32)
    expect(vuelve).toBeDefined()
    expect(vuelve![0] - t0).toBeLessThanOrEqual(3000)
    // y después sigue al lector hacia adelante, sin volver a la primera pasada
    expect(serie[serie.length - 1][1]).toBeLessThan(39)
  })

  test('sin la evidencia de la relectura la pantalla no vuelve', () => {
    const { serie } = releer({ ...PARAM, EVIDENCIA_RELEE: 1e9 })
    for (const [, a] of serie) expect(a).toBeGreaterThan(36)
  })
})
