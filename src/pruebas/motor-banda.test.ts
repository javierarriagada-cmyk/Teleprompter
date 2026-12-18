// -motor-banda, 17-12-2026- LOS CASOS NUEVOS DE LA BANDA, fijos. Es un estudio: el motor del producto sigue sin
// banda -PARAM.BANDA = 0-. Estas pruebas dejan dicho qué falla hoy y qué no falla con la banda 20/60, para que el
// día que se decida se mida contra lo mismo. Los casos están en sinteticoBanda.ts; la tabla entera sale con
// `npx vite-node scripts/casos-banda.ts`.
// -motor-banda-producto, 18-12-2026- ya no es un estudio: la banda 20/60 con lo que se ve es el motor -PARAM-. Estas
// pruebas dejan dicho qué hace la banda y qué cuesta, y la foto -motor-banda-foto.test.ts- que el motor limpio hace
// lo mismo que el prototipo que Javier probó en el teléfono.
import { describe, expect, it } from 'vitest'
import { PARAM } from '../lib/modelo'
import { casosBanda, leerCasoBanda, revisarVocabulario } from './sinteticoBanda'

const casos = casosBanda()
// -motor-banda-producto- BANDA es PARAM: sin el interruptor BANDA, que ya no existe. Desde el 18-12 la banda corta además
// el salto adelante en lo que se ve -antes BANDA_VISIBLE 0 aquí- y no tiene el piso de la evidencia. Antes:
// const BANDA = { ...PARAM, BANDA: 1, BANDA_ATRAS: 20, BANDA_ADELANTE: 60 }
const BANDA = { ...PARAM, BANDA_ATRAS: 20, BANDA_ADELANTE: 60 }
// -17-12- la variante que el informe recomienda medir en el teléfono: 20 atrás, 100 adelante, y sin el piso de la
// evidencia, que con la banda sobra. La hora de la vuelta se queda: sin ella la lectura de 80 min empeora.
// -motor-banda-producto- el piso de la evidencia ya no existe: PODA es la banda 20/100, con lo que se ve. Antes:
// const PODA = { ...PARAM, BANDA: 1, BANDA_ATRAS: 20, BANDA_ADELANTE: 100, K_EVIDENCIA: Infinity }
const PODA = { ...PARAM, BANDA_ATRAS: 20, BANDA_ADELANTE: 100 }
const COSTO = ['reinicios', 'cita adelante', 'saltos adelante']

describe('la banda del motor -estudio-', () => {
  it('las raras son raras: ninguna a menos de 3 cambios de otra ni parecida para el motor, ni cerca de una común', () => {
    const v = revisarVocabulario(casos)
    expect(v.raras).toBeGreaterThan(3000)
    expect(v.cerca).toBe(0)
    expect(v.deComun).toBe(0)
  })
  // -motor-banda-producto, 18-12-2026- reemplaza a 'el motor de hoy repite el 17-12' y a 'con la banda en 0 el modelo
  // es el de hoy': las dos probaban el motor sin banda -PARAM con BANDA 0-, que ya no existe. Esta fija lo que la
  // banda arregla: el 17-12 -lectura 1797526540202, 88,7 s- la pantalla fue de 113 a 25 con la cita del primer verso.
  // Con la banda, desde la primera palabra citada hasta el final, la pantalla nunca baja de 113 − 20. Para que no
  // pase sola, el mismo caso con una banda tan ancha como el guion repite el 17-12: la pantalla se va a la cita.
  // Antes:
  // it('el motor de hoy repite el 17-12: la cita del primer verso se lleva la pantalla', () => {
  //   const c = casos.find((x) => x.grupo === '17-12')!
  //   const r = leerCasoBanda(c, PARAM)
  //   expect(r.ok).toBe(false)
  //   expect(r.peorAtras).toBeGreaterThan(80)
  // })
  it('el 17-12 con la banda: durante la cita del primer verso la pantalla nunca baja de 113 − 20', () => {
    const c = casos.find((x) => x.grupo === '17-12')!
    // cuándo empieza la cita: la lectura parte a los 1.000 ms, cada palabra dura msPalabra y las pausas, lo suyo
    let t0 = 1000
    for (let i = 0; i < c.citaDicha![0]; i++) {
      const x = c.lectura[i]
      t0 += typeof x === 'object' ? x.pausaMs : c.msPalabra
    }
    const masBaja = (p: typeof PARAM) => {
      let min = Infinity
      leerCasoBanda(c, p, (t, pantalla) => {
        if (t >= t0) min = Math.min(min, pantalla)
      })
      return min
    }
    expect(masBaja(PARAM)).toBeGreaterThanOrEqual(113 - 20)
    expect(masBaja({ ...PARAM, BANDA_ATRAS: 1000, BANDA_ADELANTE: 1000 })).toBeLessThan(113 - 80)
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
  // -motor-banda-producto- sale: el interruptor BANDA ya no existe -ver la del 17-12, arriba-. Antes:
  // it('con la banda en 0 el modelo es el de hoy', () => {
  //   const c = casos.find((x) => x.grupo === '17-12')!
  //   expect(leerCasoBanda(c, { ...PARAM, BANDA: 0, BANDA_ATRAS: 5, BANDA_ADELANTE: 5 })).toEqual({ ...leerCasoBanda(c, PARAM), ms: expect.any(Number) })
  // })
})
