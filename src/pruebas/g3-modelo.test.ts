// G3, 09-12-2026: EL MODELO ÚNICO EN LA APP -src/lib/modelo.ts- Y LAS REGLAS NUEVAS DE SALTO Y CITA.
// Pruebas de lógica, sin píxeles: guiones cortos armados aquí mismo y una voz simulada -parciales que crecen
// palabra a palabra cada 400 ms, el FINAL con los tiempos de cada palabra y el volumen cada 100 ms-.
// Cada prueba se rompió a propósito para ver que falla -ver informe-G3.md-.
import { describe, expect, test } from 'vitest'
import { crearModelo, type Modelo } from '../lib/modelo'
import { evaluarCita, evaluarSalto } from '../../scripts/ilusion'

const MS_PALABRA = 400 // 2,5 palabras por segundo, el ritmo de Javier
const LATENCIA = 300 //   lo que tarda Vosk en entregar la palabra

// Una voz: dice las palabras desde t0, una cada MS_PALABRA; cada palabra llega en un parcial LATENCIA después de
// terminarla, y la frase cierra con su FINAL -con tiempos de audio, inicio = 0-. El volumen marca voz mientras
// habla y silencio antes y después. Devuelve la hora en que terminó.
function decir(m: Modelo, palabras: string[], t0: number): number {
  const ev: Array<{ ms: number; f: () => void }> = []
  palabras.forEach((_, k) => {
    const fin = t0 + (k + 1) * MS_PALABRA
    ev.push({ ms: fin + LATENCIA, f: () => m.oirParcial(palabras.slice(0, k + 1).join(' '), fin + LATENCIA) })
  })
  const tFin = t0 + palabras.length * MS_PALABRA
  const conTiempo = palabras.map((w, k) => ({ w, ini: t0 + k * MS_PALABRA, fin: t0 + (k + 1) * MS_PALABRA - 20 }))
  ev.push({ ms: tFin + LATENCIA + 50, f: () => m.oirFinal(conTiempo, tFin + LATENCIA + 50) })
  for (let t = t0 - 1000; t <= tFin + 400; t += 100) {
    const rms = t >= t0 && t < tFin ? 0.02 : 0.001
    ev.push({ ms: t, f: () => m.oirVolumen(rms, t) })
  }
  ev.sort((a, b) => a.ms - b.ms)
  for (const e of ev) e.f()
  return tFin + LATENCIA + 50
}

// Lo que muestra la pantalla cuadro a cuadro -cada 50 ms, como la vista- mientras se oye una voz: la serie de
// [ms, ancla] para mirar cuándo llega o si alguna vez retrocede.
function decirMirando(m: Modelo, palabras: string[], t0: number, hasta: number): Array<[number, number]> {
  const ev: Array<{ ms: number; f: () => void }> = []
  palabras.forEach((_, k) => {
    const fin = t0 + (k + 1) * MS_PALABRA
    ev.push({ ms: fin + LATENCIA, f: () => m.oirParcial(palabras.slice(0, k + 1).join(' '), fin + LATENCIA) })
  })
  const tFin = t0 + palabras.length * MS_PALABRA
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

// -motor-banda-producto, 18-12-2026- decir con la pantalla dibujando: como decir -parciales, FINAL y volumen- y, a la
// vez, un cuadro cada 50 ms como la vista. La banda se ancla en lo mostrado: sin cuadros la pantalla no se mueve y la
// banda tampoco. Devuelve la hora en que termino y la serie [ms, ancla]. Antes: no existia
function decirConCuadros(m: Modelo, palabras: string[], t0: number): { fin: number; serie: Array<[number, number]> } {
  const ev: Array<{ ms: number; f: () => void }> = []
  palabras.forEach((_, k) => {
    const fin = t0 + (k + 1) * MS_PALABRA
    ev.push({ ms: fin + LATENCIA, f: () => m.oirParcial(palabras.slice(0, k + 1).join(' '), fin + LATENCIA) })
  })
  const tFin = t0 + palabras.length * MS_PALABRA
  const fin = tFin + LATENCIA + 50
  const conTiempo = palabras.map((w, k) => ({ w, ini: t0 + k * MS_PALABRA, fin: t0 + (k + 1) * MS_PALABRA - 20 }))
  ev.push({ ms: fin, f: () => m.oirFinal(conTiempo, fin) })
  for (let t = t0 - 1000; t <= tFin + 400; t += 100) ev.push({ ms: t, f: () => m.oirVolumen(t >= t0 && t < tFin ? 0.02 : 0.001, t) })
  ev.sort((a, b) => a.ms - b.ms)
  const serie: Array<[number, number]> = []
  let i = 0
  for (let t = t0; t <= fin; t += 50) {
    while (i < ev.length && ev[i].ms <= t) ev[i++].f()
    serie.push([t, m.mostrar(t)])
  }
  while (i < ev.length) ev[i++].f()
  return { fin, serie }
}

// La pantalla, en renglones: el renglón vivo es el del token que muestra el ancla. Aquí cada renglón tiene 8
// palabras -lo que cabe en un teléfono con la letra de Sigo-. Las reglas de 4.3 miden en renglones.
const POR_RENGLON = 8
const renglonDe = (ancla: number) => Math.floor(Math.floor(ancla) / POR_RENGLON)

// palabras de relleno distintas entre sí, para que ninguna se repita en el guion
const RELLENO = (n: number, pref: string) => Array.from({ length: n }, (_, k) => `${pref}${String.fromCharCode(97 + (k % 26))}${String.fromCharCode(97 + Math.floor(k / 26))}`)

describe('G3 · el modelo sigue la lectura', () => {
  test('1. lectura literal: avanza una posición por palabra', () => {
    const guion = 'el sol sale temprano sobre la ciudad dormida cada mañana'
    const m = crearModelo(guion, 0)
    const ws = guion.split(' ')
    let t = 1000
    for (let k = 0; k < ws.length; k++) {
      m.oirVolumen(0.001, t - 500)
      m.oirParcial(ws.slice(0, k + 1).join(' '), t)
      expect(m.estado().cStar).toBe(k + 1)
      t += MS_PALABRA
    }
    // y la pantalla, sin voz nueva, queda en la última palabra oída
    expect(Math.floor(m.mostrar(t))).toBe(ws.length - 1)
  })

  test('2. «1971» se dice en 5 palabras y la pantalla avanza 1 token', () => {
    const m = crearModelo('nació en 1971 en un pueblo chico', 0)
    const t = decir(m, ['nació', 'en'], 1000)
    const antes = m.mostrar(t)
    const t2 = decir(m, ['mil', 'novecientos', 'setenta', 'y', 'uno'], t + 200)
    const despues = m.mostrar(t2)
    // la cifra es el token 2: antes la pantalla está al comienzo de ella, después al comienzo del token 3
    expect(antes).toBeCloseTo(2, 2)
    expect(despues).toBeCloseTo(3, 2)
    expect(m.N).toBe(7)
    expect(m.S).toBe(11)
  })

  test('3. «lo citamos en» tres veces: se queda en la primera', () => {
    const a = RELLENO(10, 'pa')
    const b = RELLENO(14, 'pb')
    const c = RELLENO(14, 'pc')
    const guion = [...a, 'lo', 'citamos', 'en', 'matrimonios', ...b, 'lo', 'citamos', 'en', 'sus', ...c, 'lo', 'citamos', 'en', 'cartas'].join(' ')
    const m = crearModelo(guion, 0)
    const t = decir(m, [...a, 'lo', 'citamos', 'en'], 1000)
    // la primera repetición son los tokens 10-12: la pantalla, en el 13; la segunda empieza en 28
    expect(Math.round(m.mostrar(t))).toBe(13)
  })

  test('4. cinco palabras improvisadas no mueven la pantalla', () => {
    const ws = RELLENO(20, 'gu')
    const m = crearModelo(ws.join(' '), 0)
    const t = decir(m, ws.slice(0, 10), 1000)
    // el hueco es el token 10, en el renglón 1 -tokens 8 a 15-
    expect(renglonDe(m.mostrar(t))).toBe(1)
    const serie = decirMirando(m, ['entonces', 'bueno', 'como', 'les', 'decía'], t + 300, t + 300 + 5 * MS_PALABRA + 1500)
    // el renglón vivo no se mueve; y en palabras, nunca llega a +2 del hueco -la medida de improvisación de 2.2-.
    // Ojo: la primera palabra desconocida sí puede valer como la siguiente mal oída -hasta +1,7-.
    for (const [, a] of serie) {
      expect(renglonDe(a)).toBe(1)
      expect(a - 10).toBeLessThan(2)
    }
  })

  test('5. un salto con 8 palabras leídas mueve la pantalla en 3 s o menos', () => {
    const p1 = RELLENO(30, 'ua')
    const p2 = RELLENO(30, 'ub')
    const p3 = RELLENO(30, 'uc')
    const m = crearModelo([...p1, ...p2, ...p3].join(' '), 0)
    const t = decir(m, p1.slice(0, 12), 1000)
    // se salta del token 12 al 60 -el tercer párrafo- y se leen 8 palabras
    const t0 = t + 300
    const serie = decirMirando(m, p3.slice(0, 8), t0, t0 + 5000)
    const llega = serie.find(([, a]) => a >= 60)
    expect(llega).toBeDefined()
    expect(llega![0] - t0).toBeLessThanOrEqual(3000)
  })

  test('6. una cita de 4 palabras no mueve la pantalla', () => {
    const p1 = RELLENO(30, 'va')
    const p2 = RELLENO(40, 'vb')
    const m = crearModelo([...p1, ...p2].join(' '), 0)
    const t = decir(m, p1.slice(0, 12), 1000)
    expect(m.mostrar(t)).toBeCloseTo(12, 2)
    // dice 4 palabras del token 50: el renglón vivo no pasa del renglón donde se retoma -el del token 12, el 1-
    const serie = decirMirando(m, p2.slice(20, 24), t + 300, t + 300 + 4 * MS_PALABRA + 1000)
    for (const [, a] of serie) expect(renglonDe(a)).toBeLessThanOrEqual(renglonDe(12))
  })

  // -motor-banda-producto, 18-12-2026, decision de Javier- LA CITA SE DICE CON CUADROS Y EL LIMITE ES 3,5 S. Antes la
  // cita y lo anterior se decian sin dibujar ningun cuadro: la pantalla quedaba en 0 mientras el modelo seguia, cosa
  // que en un telefono no pasa -la vista dibuja cada 50 ms-. Asi el motor de antes volvia en 2,7 s; con la banda,
  // anclada en lo mostrado, la pantalla no pasaba de 46 en la cita. Dibujando cuadros, el motor de antes -b1db191- y
  // la banda hacen exactamente lo mismo: siguen la cita hasta 72 y vuelven al hueco en 3,50 s. Con el relleno de
  // antes -'wa' y 'wb'- ninguno de los dos volvia: 'waab' y 'wbab' son «parecidas» -leven 1- y la pantalla se iba a
  // 52; por eso el hueco y la cita usan palabras que no se parecen. Javier eligio aceptar 3,5 s antes que dejar la
  // prueba roja. Antes:
  // test('7. una cita de 12 palabras: al retomar, la pantalla vuelve al hueco en 3 s o menos', () => {
  //   const p1 = RELLENO(30, 'wa')
  //   const p2 = RELLENO(60, 'wb')
  //   const m = crearModelo([...p1, ...p2].join(' '), 0)
  //   const t = decir(m, p1.slice(0, 12), 1000)
  //   // la cita: 12 palabras del token 60; la pantalla puede seguirla
  //   const t1 = decir(m, p2.slice(30, 42), t + 300)
  //   expect(m.mostrar(t1)).toBeGreaterThan(60)
  //   // retoma en el hueco -token 12- y la pantalla vuelve
  //   const t0 = t1 + 300
  //   const serie = decirMirando(m, p1.slice(12, 22), t0, t0 + 5000)
  //   const vuelve = serie.find(([, a]) => a >= 12 && a < 30)
  //   expect(vuelve).toBeDefined()
  //   expect(vuelve![0] - t0).toBeLessThanOrEqual(3000)
  // })
  test('7. una cita de 12 palabras: al retomar, la pantalla vuelve al hueco en 3,5 s o menos', () => {
    const p1 = RELLENO(30, 'qa')
    const p2 = RELLENO(60, 'zo')
    const m = crearModelo([...p1, ...p2].join(' '), 0)
    const t = decirConCuadros(m, p1.slice(0, 12), 1000).fin
    // la cita: 12 palabras del token 60; la pantalla la sigue
    const cita = decirConCuadros(m, p2.slice(30, 42), t + 300)
    expect(Math.max(...cita.serie.map(([, a]) => a))).toBeGreaterThan(60)
    // retoma en el hueco -token 12- y la pantalla vuelve
    const t0 = cita.fin + 300
    const serie = decirMirando(m, p1.slice(12, 22), t0, t0 + 5000)
    const vuelve = serie.find(([, a]) => a >= 12 && a < 30)
    expect(vuelve).toBeDefined()
    expect(vuelve![0] - t0).toBeLessThanOrEqual(3500)
  })

  test('8. nunca retrocede de a poco: releer 8 palabras atrás no la baja', () => {
    const ws = RELLENO(50, 'xa')
    const m = crearModelo(ws.join(' '), 0)
    const t = decir(m, ws.slice(0, 30), 1000)
    let previa = m.mostrar(t)
    // relee desde el token 22 -8 atrás, dentro de lo que se ve arriba-
    const serie = decirMirando(m, ws.slice(22, 28), t + 300, t + 300 + 6 * MS_PALABRA + 1500)
    for (const [, a] of serie) {
      expect(a).toBeGreaterThanOrEqual(previa)
      previa = a
    }
  })

  test('9. recolocar(token) deja la pantalla en ese token', () => {
    const ws = RELLENO(60, 'ya')
    const m = crearModelo(ws.join(' '), 0)
    const t = decir(m, ws.slice(0, 10), 1000)
    m.recolocar(41)
    expect(m.mostrar(t + 10)).toBe(41)
    expect(m.estado().cStar).toBe(41)
    // y sigue leyendo desde ahí
    const t2 = decir(m, ws.slice(41, 45), t + 500)
    expect(Math.round(m.mostrar(t2))).toBe(45)
    // reiniciar la vuelve al comienzo
    m.reiniciar()
    expect(m.mostrar(t2 + 10)).toBe(0)
  })

  test('las cifras pasan a palabras solo en castellano', () => {
    expect(crearModelo('nació en 1971', 0).S).toBe(7)
    expect(crearModelo('born in 1971', 0, undefined, 'en').S).toBe(3)
    expect(crearModelo('nasceu em 1971', 0, undefined, 'pt').S).toBe(3)
  })
})

describe('G3 · las reglas nuevas de salto y cita -METODO 4.3, nota del 09-12-', () => {
  const cuadros = (llegaEn: number | null, renglon = 5) =>
    Array.from({ length: 120 }, (_, k) => ({ ms: k * 100, trabado: llegaEn !== null && k * 100 >= llegaEn ? renglon : 2, pos: 0 }))

  test('11a. salto: en una oración de 6 palabras basta llegar en 3 s, aunque sea después de que termina', () => {
    expect(evaluarSalto(cuadros(4800), { renglon: 5, ms_inicio: 2000, ms_fin: 4500, palabras: 6 })).toEqual({ llega_ms: 2800, cumple: true })
  })
  test('11b. salto: en una de 8 palabras o más tiene que llegar antes del fin', () => {
    expect(evaluarSalto(cuadros(4800), { renglon: 5, ms_inicio: 2000, ms_fin: 4500, palabras: 8 })).toEqual({ llega_ms: 2800, cumple: false })
    expect(evaluarSalto(cuadros(5500), { renglon: 5, ms_inicio: 2000, ms_fin: 9000, palabras: 6 })).toEqual({ llega_ms: 3500, cumple: false })
  })

  const base = { renglon_hueco: 4, tok_hueco: 21, renglon_cita: 40, ms_inicio: 1000, ms_fin: 3000 }
  const serie = (f: (ms: number) => number) => Array.from({ length: 100 }, (_, k) => ({ ms: k * 100, trabado: f(k * 100), pos: 20 }))
  test('11c. cita corta: cumple si el renglón vivo no pasa del hueco, y no si pasa', () => {
    expect(evaluarCita(serie(() => 4), { ...base, palabras: 5 })).toMatchObject({ cumple: true, larga: false })
    expect(evaluarCita(serie((ms) => (ms >= 2000 ? 5 : 4)), { ...base, palabras: 5 })).toMatchObject({ cumple: false, larga: false })
  })
  test('11d. cita larga: puede seguirla, pero al retomar vuelve al hueco en 3 s; si no vuelve, no cumple', () => {
    const vaYVuelve = serie((ms) => (ms >= 2000 && ms < 5500 ? 40 : 4))
    expect(evaluarCita(vaYVuelve, { ...base, palabras: 12, ms_retoma: 3400, renglon_retoma_max: 5 })).toMatchObject({ cumple: true, larga: true, vuelve_ms: 2100 })
    const seQueda = serie((ms) => (ms >= 2000 ? 40 : 4))
    expect(evaluarCita(seQueda, { ...base, palabras: 12, ms_retoma: 3400, renglon_retoma_max: 5 })).toMatchObject({ cumple: false, larga: true, vuelve_ms: null })
  })
})
