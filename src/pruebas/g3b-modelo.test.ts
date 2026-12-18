// G3b, 09-12-2026: LA EVIDENCIA DEL SALTO Y EL ALCANCE SIN SALTO -src/lib/modelo.ts-.
// Pruebas de lógica, sin píxeles, con la misma voz simulada de g3-modelo.test.ts: parciales que crecen palabra a
// palabra cada 400 ms, 300 ms después de cada palabra, y el volumen cada 100 ms. Cada prueba se rompió a
// propósito para ver que falla -ver informe-G3b.md-.
import { describe, expect, test } from 'vitest'
import { crearModelo, PARAM, type Modelo } from '../lib/modelo'

const MS_PALABRA = 400
const LATENCIA = 300

// Lo que muestra la pantalla cada 50 ms mientras se oye 'oido' -lo que entrega Vosk, palabra a palabra-.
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
// Lee 'palabras' con su FINAL al cerrar; devuelve la hora en que terminó.
function leer(m: Modelo, palabras: string[], t0: number): number {
  const hasta = t0 + palabras.length * MS_PALABRA + LATENCIA + 50
  oirMirando(m, palabras, t0, hasta)
  const conTiempo = palabras.map((w, k) => ({ w, ini: t0 + k * MS_PALABRA, fin: t0 + (k + 1) * MS_PALABRA - 20 }))
  m.oirFinal(conTiempo, hasta)
  m.mostrar(hasta)
  return hasta
}

const RELLENO = (n: number, pref: string) => Array.from({ length: n }, (_, k) => `${pref}${String.fromCharCode(97 + (k % 26))}${String.fromCharCode(97 + (Math.floor(k / 26) % 26))}${String.fromCharCode(97 + Math.floor(k / 676))}`)

// Un guion largo como uno real -una palabra única pesa P_OIR / F_MIN = 400-, con «el en a la de que» -frecuentes-
// repartidas en el primer párrafo y, lejos, una sola vez «que de la a en el» seguidas y después palabras raras.
const FRECUENTES = ['que', 'de', 'la', 'a', 'en', 'el']
const RARAS = ['sócrates', 'habría', 'tenido', 'razón', 'contigo', 'mañana']
function guionConFrecuentes() {
  const p1: string[] = []
  const u = RELLENO(60, 'ka')
  for (let k = 0; k < 60; k++) p1.push(u[k], [...FRECUENTES].reverse()[k % 6])
  const p2 = RELLENO(520, 'kb')
  const p3 = [...FRECUENTES, ...RARAS, ...RELLENO(20, 'kc')]
  return { p1, p2, p3, guion: [...p1, ...p2, ...p3].join(' '), lejos: p1.length + p2.length }
}

// -motor-banda-producto, 18-12-2026- con la banda el salto lejano solo existe hasta BANDA_ADELANTE -60- delante de la
// pantalla: a 628 palabras, donde estaba el lugar lejano de estas pruebas, no hay salto con ninguna evidencia. Las
// tres se reescriben con el lugar lejano 45 palabras delante de la pantalla -guionConFrecuentesCerca: las mismas
// palabras y el mismo largo, así que pesan lo mismo; solo cambia dónde queda «que de la a en el»- y los mismos
// umbrales. Una cuarta prueba que, fuera de la banda, no hay salto aunque la evidencia sobre. Antes, con SIN_VENTANA
// -VENTANA: 0, que ya no existe- y el lugar lejano en el token 640:
// // -motor-ventana- El salto lejano ahora solo va a lo que se ve, y baja con la distancia -VENTANA y VENTANA_RAZON
// // en modelo.ts-: a 588 palabras, como el lugar lejano de estas pruebas, ya no salta nunca por la voz. Estas pruebas
// // miden la evidencia del salto, así que corren con el término lejano repartido en todo el guion, como antes.
// // Antes: con PARAM.
// const SIN_VENTANA = { ...PARAM, VENTANA: 0 }
//
// describe('G3b · el salto lejano pide evidencia', () => {
//   test('cuatro palabras frecuentes que calzan seguidas lejos no confirman nada', () => {
//     const { p1, p3, guion, lejos } = guionConFrecuentes()
//     const m = crearModelo(guion, 0, SIN_VENTANA)
//     const t = leer(m, p1.slice(0, 12), 1000)
//     const serie = oirMirando(m, p3.slice(0, 4), t + 300, t + 300 + 4 * MS_PALABRA + 2000)
//     // la pantalla no va al lugar lejano -token 600-: queda cerca del hueco -token 12-
//     for (const [, a] of serie) expect(a).toBeLessThan(lejos - 20)
//     expect(m.estado().evidencia).toBeLessThan(PARAM.EVIDENCIA_SALTO)
//   })
//
//   test('seis frecuentes seguidas: con la regla de G3 la pantalla saltaba; con la evidencia, no', () => {
//     // EVIDENCIA_SALTO = 0 es la regla de G3 -solo PALABRAS_SALTO-: así muestra que la prueba mide algo.
//     const { p1, p3, guion, lejos } = guionConFrecuentes()
//     const llegaCon = (param: typeof PARAM) => {
//       const m = crearModelo(guion, 0, param)
//       const t = leer(m, p1.slice(0, 12), 1000)
//       return oirMirando(m, p3.slice(0, 6), t + 300, t + 300 + 6 * MS_PALABRA + 2000).some(([, a]) => a >= lejos)
//     }
//     expect(llegaCon({ ...SIN_VENTANA, EVIDENCIA_SALTO: 0 })).toBe(true)
//     expect(llegaCon(SIN_VENTANA)).toBe(false)
//   })
//
//   test('dos palabras raras ya juntan la evidencia; con la tercera la pantalla salta, en 3 s o menos', () => {
//     const { p1, p3, guion, lejos } = guionConFrecuentes()
//     const m = crearModelo(guion, 0, SIN_VENTANA)
//     const t = leer(m, p1.slice(0, 12), 1000)
//     const raras = p3.slice(6, 10) // sócrates habría tenido razón: una vez cada una en el guion
//     const t0 = t + 300
//     oirMirando(m, raras.slice(0, 2), t0, t0 + 2 * MS_PALABRA + LATENCIA + 50)
//     expect(m.estado().evidencia).toBeGreaterThanOrEqual(PARAM.EVIDENCIA_SALTO)
//     const m2 = crearModelo(guion, 0, SIN_VENTANA)
//     const t2 = leer(m2, p1.slice(0, 12), 1000)
//     const serie = oirMirando(m2, raras, t2 + 300, t2 + 300 + 5000)
//     const llega = serie.find(([, a]) => a >= lejos + 6)
//     expect(llega).toBeDefined()
//     expect(llega![0] - (t2 + 300)).toBeLessThanOrEqual(3000)
//   })
// })

// El guion de guionConFrecuentes con el primer párrafo partido: 24 palabras, 33 de relleno, «que de la a en el» y las
// raras en el token 57 -45 delante de la pantalla, que queda en el 12-, y después el resto del párrafo y el relleno.
function guionConFrecuentesCerca() {
  const { p1, p2, p3 } = guionConFrecuentes()
  const relleno = p2.slice(0, 33)
  const antes = [...p1.slice(0, 24), ...relleno]
  const resto = [...p1.slice(24), ...p2.slice(33)]
  return { p1, p3, guion: [...antes, ...p3, ...resto].join(' '), lejos: antes.length }
}

describe('G3b · el salto lejano pide evidencia', () => {
  test('cuatro palabras frecuentes que calzan seguidas lejos no confirman nada', () => {
    const { p1, p3, guion, lejos } = guionConFrecuentesCerca()
    const m = crearModelo(guion, 0)
    const t = leer(m, p1.slice(0, 12), 1000)
    const serie = oirMirando(m, p3.slice(0, 4), t + 300, t + 300 + 4 * MS_PALABRA + 2000)
    // la pantalla no va al lugar lejano -token 57-: queda cerca del hueco -token 12-
    for (const [, a] of serie) expect(a).toBeLessThan(lejos - 20)
    expect(m.estado().evidencia).toBeLessThan(PARAM.EVIDENCIA_SALTO)
  })

  test('seis frecuentes seguidas: con la regla de G3 la pantalla saltaba; con la evidencia, no', () => {
    // EVIDENCIA_SALTO = 0 es la regla de G3 -solo PALABRAS_SALTO-: así muestra que la prueba mide algo.
    const { p1, p3, guion, lejos } = guionConFrecuentesCerca()
    const llegaCon = (param: typeof PARAM) => {
      const m = crearModelo(guion, 0, param)
      const t = leer(m, p1.slice(0, 12), 1000)
      return oirMirando(m, p3.slice(0, 6), t + 300, t + 300 + 6 * MS_PALABRA + 2000).some(([, a]) => a >= lejos)
    }
    expect(llegaCon({ ...PARAM, EVIDENCIA_SALTO: 0 })).toBe(true)
    expect(llegaCon(PARAM)).toBe(false)
  })

  test('dos palabras raras ya juntan la evidencia; con la tercera la pantalla salta, en 3 s o menos', () => {
    const { p1, p3, guion, lejos } = guionConFrecuentesCerca()
    const m = crearModelo(guion, 0)
    const t = leer(m, p1.slice(0, 12), 1000)
    const raras = p3.slice(6, 10) // sócrates habría tenido razón: una vez cada una en el guion
    const t0 = t + 300
    oirMirando(m, raras.slice(0, 2), t0, t0 + 2 * MS_PALABRA + LATENCIA + 50)
    expect(m.estado().evidencia).toBeGreaterThanOrEqual(PARAM.EVIDENCIA_SALTO)
    const m2 = crearModelo(guion, 0)
    const t2 = leer(m2, p1.slice(0, 12), 1000)
    const serie = oirMirando(m2, raras, t2 + 300, t2 + 300 + 5000)
    const llega = serie.find(([, a]) => a >= lejos + 6)
    expect(llega).toBeDefined()
    expect(llega![0] - (t2 + 300)).toBeLessThanOrEqual(3000)
  })

  // -motor-banda-producto, 18-12-2026- fuera de la banda no hay salto aunque la evidencia sobre: las seis raras y diez
  // palabras más, todas una vez en el guion, en el token 640 -el lugar lejano de antes-. Para que no pase sola, con
  // una banda tan ancha como el guion la misma lectura sí salta.
  test('fuera de la banda no hay salto aunque la evidencia sobre', () => {
    const { p1, p3, guion, lejos } = guionConFrecuentes()
    const dicho = p3.slice(6, 22)
    const masLejos = (param: typeof PARAM) => {
      const m = crearModelo(guion, 0, param)
      const t = leer(m, p1.slice(0, 12), 1000)
      let max = 0
      let evidencia = 0
      for (const [, a] of oirMirando(m, dicho, t + 300, t + 300 + dicho.length * MS_PALABRA + 3000)) max = Math.max(max, a)
      evidencia = m.estado().evidencia
      return { max, evidencia }
    }
    const banda = masLejos(PARAM)
    expect(banda.max).toBeLessThan(12 + PARAM.BANDA_ADELANTE)
    expect(masLejos({ ...PARAM, BANDA_ADELANTE: 10000 }).max).toBeGreaterThanOrEqual(lejos + 6)
  })
})

describe('G3b · alcanzar no es saltar', () => {
  test('tras tres palabras mal oídas la pantalla alcanza al lector sin avanzar más de 2 palabras en un cuadro', () => {
    const ws = RELLENO(80, 'ma')
    const m = crearModelo(ws.join(' '), 0)
    const t = leer(m, ws.slice(0, 20), 1000)
    // el lector sigue leyendo 20..31; Vosk cambia la 21, la 22 y la 23 por otras -como «si que agallas» por «si
    // callado y»-: el modelo queda fuera y la pantalla espera. Sin el alcance, al volver avanzaba 4 palabras de golpe.
    const oido = ws.slice(20, 32).map((w, k) => (k >= 1 && k <= 3 ? `zz${k}qq` : w))
    const serie = oirMirando(m, oido, t + 300, t + 300 + 12 * MS_PALABRA + 1500)
    let mayor = 0
    for (let k = 1; k < serie.length; k++) mayor = Math.max(mayor, serie[k][1] - serie[k - 1][1])
    expect(mayor).toBeLessThanOrEqual(PARAM.ALCANCE_LIBRE + 1e-9)
    // y alcanza: al final está en la última palabra oída
    expect(serie[serie.length - 1][1]).toBeGreaterThanOrEqual(31)
  })
})
