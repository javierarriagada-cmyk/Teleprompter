// -motor-banda, 17-12-2026- LOS CASOS NUEVOS DE LA BANDA, fijos. Es un estudio: el motor del producto sigue sin
// banda -PARAM.BANDA = 0-. Estas pruebas dejan dicho qué falla hoy y qué no falla con la banda 20/60, para que el
// día que se decida se mida contra lo mismo. Los casos están en sinteticoBanda.ts; la tabla entera sale con
// `npx vite-node scripts/casos-banda.ts`.
import { describe, expect, it } from 'vitest'
import { PARAM } from '../lib/modelo'
import { casosBanda, leerCasoBanda, revisarVocabulario } from './sinteticoBanda'

const casos = casosBanda()
const BANDA = { ...PARAM, BANDA: 1, BANDA_ATRAS: 20, BANDA_ADELANTE: 60 }
// -17-12- la variante que el informe recomienda medir en el teléfono: 20 atrás, 100 adelante, y sin el piso de la
// evidencia, que con la banda sobra. La hora de la vuelta se queda: sin ella la lectura de 80 min empeora.
const PODA = { ...PARAM, BANDA: 1, BANDA_ATRAS: 20, BANDA_ADELANTE: 100, K_EVIDENCIA: Infinity }
const COSTO = ['reinicios', 'cita adelante', 'saltos adelante']

describe('la banda del motor -estudio-', () => {
  it('las raras son raras: ninguna a menos de 3 cambios de otra ni parecida para el motor, ni cerca de una común', () => {
    const v = revisarVocabulario(casos)
    expect(v.raras).toBeGreaterThan(3000)
    expect(v.cerca).toBe(0)
    expect(v.deComun).toBe(0)
  })
  it('el motor de hoy repite el 17-12: la cita del primer verso se lleva la pantalla', () => {
    const c = casos.find((x) => x.grupo === '17-12')!
    const r = leerCasoBanda(c, PARAM)
    expect(r.ok).toBe(false)
    expect(r.peorAtras).toBeGreaterThan(80)
  })
  // Antes: 'con la banda 20/60 ningún caso nuevo falla', con todos los casos. Con los casos de costo eso ya no es
  // cierto, y es lo que había que ver: se separan.
  it('con la banda 20/60 y con la 20/100 podada ningún caso de lo que la banda protege falla', () => {
    for (const p of [BANDA, PODA]) {
      const malos = casos.filter((c) => !COSTO.includes(c.grupo)).map((c) => leerCasoBanda(c, p)).filter((r) => !r.ok).map((r) => r.nombre)
      expect(malos).toEqual([])
    }
  })
  // Antes: diez casos de costo fallaban con la 20/60. Eran dos errores del prototipo -el tramo de cada palabra no
  // se guardaba al volver a aplicar un parcial, y la vuelta de un salto adelante quedaba fuera del tramo-. Ya no.
  it('lo que la banda 20/60 cuesta: tres reinicios largos y un salto de 55 adelante', () => {
    const malos = casos.filter((c) => COSTO.includes(c.grupo)).map((c) => leerCasoBanda(c, BANDA)).filter((r) => !r.ok).map((r) => r.nombre)
    expect(malos).toEqual([
      'vuelve 40 atrás y relee 80 palabras',
      'vuelve 60 atrás y relee 120 palabras',
      'vuelve 110 atrás y relee 220 palabras',
      'se salta 55 palabras adelante y sigue'
    ])
  })
  // Las dos citas de 55 a 84 adelante también fallan con el motor de hoy: no son costo de la banda.
  it('lo que la banda 20/100 podada cuesta: los mismos tres reinicios largos', () => {
    const malos = casos.filter((c) => COSTO.includes(c.grupo)).map((c) => leerCasoBanda(c, PODA)).filter((r) => !r.ok).map((r) => r.nombre)
    expect(malos).toEqual([
      'vuelve 40 atrás y relee 80 palabras',
      'vuelve 60 atrás y relee 120 palabras',
      'vuelve 110 atrás y relee 220 palabras',
      'cita adelante de 30 palabras comunes: de 55 a 84 adelante, y vuelve',
      'cita adelante de 30 palabras unicas: de 55 a 84 adelante, y vuelve'
    ])
  })
  it('con la banda en 0 el modelo es el de hoy', () => {
    const c = casos.find((x) => x.grupo === '17-12')!
    expect(leerCasoBanda(c, { ...PARAM, BANDA: 0, BANDA_ATRAS: 5, BANDA_ADELANTE: 5 })).toEqual({ ...leerCasoBanda(c, PARAM), ms: expect.any(Number) })
  })
})
