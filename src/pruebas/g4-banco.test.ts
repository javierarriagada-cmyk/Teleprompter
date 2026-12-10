// G4, 09-12-2026: EL BANCO RECONOCE EL SALTO DE LA VOZ Y LA RELECTURA -orden G4, parte A-. Pruebas de lógica,
// sin audio: un guion corto armado aquí, una lectura armada palabra por palabra y una pantalla armada a mano.
//   1. un salto de la voz: la vara lo encuentra como salto natural, y el salto de la pantalla que lo sigue no
//      cuenta como injustificado; el mismo salto de la pantalla sin salto de la voz, sí;
//   2. un tramo leído dos veces: la vara lo marca como relectura, y el retroceso de la pantalla hacia su
//      comienzo no cuenta como injustificado; sin la relectura, sí.
import { describe, expect, test } from 'vitest'
import { calcularVara } from '../../scripts/vara'
import { medirIlusion, type CuadroIlusion } from '../../scripts/ilusion'

// Palabras inventadas que no se parecen entre sí -la vara las alinea sin dudas-, como en g2-situaciones.
const SIL = ['ba', 'ce', 'di', 'fo', 'gu', 'ja', 'ke', 'li', 'mo', 'nu', 'pa', 're', 'si', 'to', 'vu', 'za', 'xe', 'yo', 'lu', 'ri']
const palabra = (i: number) => SIL[i % 20] + SIL[Math.floor(i / 20) % 20] + 'n'
// 40 palabras en 4 renglones de 10
const GUION = [0, 1, 2, 3].map((l) => Array.from({ length: 10 }, (_, k) => palabra(10 * l + k)).join(' '))

// La lectura: los tokens en el orden en que se dicen, una palabra cada 400 ms desde 1 s, en FINAL de a 5.
function registro(orden: number[]): { texto: string; tiempo: (q: number) => number } {
  const tiempo = (q: number) => 1000 + 400 * q
  const filas: string[] = ['8\trenglones\t0 10 20 30']
  for (let q = 0; q < orden.length; q += 5) {
    const tramo = orden.slice(q, q + 5)
    const fin = tiempo(q + tramo.length - 1) + 300
    filas.push(`${fin + 900}\tpalabras\tFINAL: ${tramo.map((t, k) => `${palabra(t)}@${tiempo(q + k)}-${tiempo(q + k) + 300}`).join(' ')}`)
  }
  const texto = [
    '# CORPUS DE LECTURA - Teleprompter',
    '# guion:          G4',
    '# ---------- GUION, TAL CUAL SE LEYO ----------',
    ...GUION.map((l) => `# | ${l}`),
    '# ---------------------------------------------',
    'ms\ttipo\tdetalle',
    ...filas
  ].join('\n')
  return { texto, tiempo }
}

// La pantalla, a mano: cada 50 ms, en la posición que diga 'pos' para ese momento; renglones de 10.
function pantalla(desde: number, hasta: number, pos: (t: number) => number): CuadroIlusion[] {
  const r: CuadroIlusion[] = []
  for (let t = desde; t <= hasta; t += 50) {
    const p = pos(t)
    r.push({ ms: t, pos: p, vista: p, trabado: Math.min(3, Math.floor(p / 10)), scroll: 0 })
  }
  return r
}
const rango = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, k) => a + k)

describe('G4 · A1: el salto de la voz', () => {
  // lee 0 a 9, salta al 20 -se deja el renglón 1 entero- y lee 20 a 34
  const orden = [...rango(0, 9), ...rango(20, 34)]
  const { texto, tiempo } = registro(orden)
  const v = calcularVara(texto, [])
  const tSalto = tiempo(10)

  test('la vara encuentra un salto natural de 10 palabras, del 9 al 20', () => {
    expect(v.saltos_naturales).toEqual([{ ms: tSalto, de_tok: 9, a_tok: 20, palabras: 10 }])
    expect(v.relecturas).toEqual([])
  })

  test('la pantalla que salta detrás de la voz -1,5 s después- no es un salto injustificado y llega en 3 s', () => {
    const cu = pantalla(500, tiempo(orden.length) + 500, (t) => (t < tSalto + 1500 ? Math.min(9.5, (t - 1000) / 400) : 20 + (t - tSalto) / 400))
    const m = medirIlusion(cu, v, 'prueba')
    expect(m.saltos_injustificados).toBe(0)
    expect(m.saltos_naturales.n).toBe(1)
    expect(m.saltos_naturales.en_3_s).toBe(1)
  })

  test('el mismo salto de la pantalla sin salto de la voz sí es injustificado', () => {
    const recta = registro(rango(0, 24))
    const vr = calcularVara(recta.texto, [])
    expect(vr.saltos_naturales).toEqual([])
    const cu = pantalla(500, recta.tiempo(25) + 500, (t) => (t < tSalto + 1500 ? Math.min(9.5, (t - 1000) / 400) : 20 + (t - tSalto) / 400))
    expect(medirIlusion(cu, vr, 'prueba').saltos_injustificados).toBe(1)
  })
})

describe('G4 · A2: el tramo leído dos veces', () => {
  // lee 0 a 19, vuelve al 5 y lee 5 a 29: relee 15 palabras
  const orden = [...rango(0, 19), ...rango(5, 29)]
  const { texto, tiempo } = registro(orden)
  const v = calcularVara(texto, [])
  const tVuelve = tiempo(20)

  test('la vara marca la relectura del 5 al 19, 15 palabras, y no la cuenta como salto', () => {
    expect(v.relecturas.length).toBe(1)
    expect(v.relecturas[0]).toMatchObject({ desde: tVuelve, tok_inicio: 5, tok_fin: 19, palabras: 15, origen: 'alineacion' })
    expect(v.saltos_naturales).toEqual([])
  })

  test('el retroceso de la pantalla hacia el comienzo de la relectura -1,5 s después- es justificado y llega en 3 s', () => {
    // la pantalla sigue hasta el 19,5 y a los 1,5 s de la relectura vuelve al renglón 0, donde se relee
    const cu = pantalla(500, tiempo(orden.length) + 500, (t) => (t < tVuelve ? (t - 1000) / 400 : t < tVuelve + 1500 ? 19.5 : 5 + (t - tVuelve) / 400))
    const m = medirIlusion(cu, v, 'prueba')
    expect(m.retrocesos_visibles).toBe(1)
    expect(m.retrocesos_injustificados).toBe(0)
    expect(m.relecturas.largas).toBe(1)
    expect(m.relecturas.largas_en_3_s).toBe(1)
    expect(m.tabla.relectura.segundos).toBeGreaterThan(0)
  })

  test('el mismo retroceso sin relectura de la voz sí es injustificado', () => {
    const recta = registro(rango(0, 39))
    const vr = calcularVara(recta.texto, [])
    expect(vr.relecturas).toEqual([])
    const cu = pantalla(500, recta.tiempo(40) + 500, (t) => (t < tVuelve ? (t - 1000) / 400 : t < tVuelve + 1500 ? 19.5 : 5 + (t - tVuelve) / 400))
    expect(medirIlusion(cu, vr, 'prueba').retrocesos_injustificados).toBe(1)
  })
})
