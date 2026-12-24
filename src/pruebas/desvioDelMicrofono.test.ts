import { beforeEach, describe, expect, test, vi } from 'vitest'

// La hora en que se captó cada palabra -estilos y filtros, 24-12-2026-: registroVoz.ts y DesvioDelMicrofono.java.
const anotadas: any[] = []
vi.mock('../lib/diagnostico', () => ({
  anotar: (e: any) => { anotadas.push(e) },
  msDelRegistro: (perf: number) => Math.round(perf - 1000),
  generacionDiagnostico: () => 1
}))
import { anotarPalabras, desvioEn, palabrasConTiempo } from '../motor/registroVoz'

const json = JSON.stringify({ text: 'hola lee esto', result: [
  { word: 'hola', start: 0.5, end: 0.9 },
  { word: 'lee', start: 2.0, end: 2.3 },
  { word: 'esto', start: 2.4, end: 2.8 }
] })

describe('El desvío del micrófono', () => {
  beforeEach(() => { anotadas.length = 0 })

  test('Cada momento del audio usa su desvío; sin datos, 0', () => {
    const d: Array<[number, number]> = [[0, 60], [1900, 394], [4200, 143]]
    expect(desvioEn(d, 500)).toBe(60)
    expect(desvioEn(d, 1900)).toBe(394)
    expect(desvioEn(d, 9000)).toBe(143)
    expect(desvioEn(undefined, 500)).toBe(0)
    expect(desvioEn([], 500)).toBe(0)
  })

  test('El FINAL queda con la hora corregida', () => {
    anotarPalabras(json, true, 1000, [[0, 60], [1900, 143]])
    expect(anotadas[0].palabras).toEqual([
      { w: 'hola', ini: 560, fin: 960 },
      { w: 'lee', ini: 2143, fin: 2443 },
      { w: 'esto', ini: 2543, fin: 2943 }
    ])
  })

  test('Si el desvío baja, una palabra no queda antes que la anterior', () => {
    anotarPalabras(json, true, 1000, [[0, 60], [1900, 1000], [2350, 50]])
    const p = anotadas[0].palabras
    expect(p[1].ini).toBe(3000)
    expect(p[2].ini).toBeGreaterThanOrEqual(p[1].ini)
    expect(p[2].fin).toBeGreaterThanOrEqual(p[2].ini)
  })

  test('Sin desvíos -un APK anterior o la ventana flotante- queda como siempre, y el modelo nunca los usa', () => {
    anotarPalabras(json, true, 1000)
    expect(anotadas[0].palabras[0]).toEqual({ w: 'hola', ini: 500, fin: 900 })
    expect(palabrasConTiempo(json, 1000)?.[0]).toEqual({ w: 'hola', ini: 1500, fin: 1900 })
  })
})
