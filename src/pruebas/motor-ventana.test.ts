// -motor-ventana, 15-12-2026- LAS PROTECCIONES DEL MOTOR VIEJO Y LOS SALTOS DEL MODELO.
//
// El cambio G6 -517d236, 10-12-2026- sacó el seguidor viejo -seguidor.ts- y avance.ts. Cada regla de protección de
// esos dos archivos tiene aquí su prueba en el modelo -src/lib/modelo.ts-, que falla si la regla se rompe. Las que
// el modelo no cumple están anotadas al final de este archivo y en el informe; no se implementan en este encargo.
//
// Además: los guiones sintéticos de src/pruebas/sinteticoSaltos.ts -citas cercanas y lejanas, saltos a la vista y
// fuera de ella, una relectura- y el rango visible que llega desde la vista -renglones.ts, rangoVisible-.
import { describe, expect, test } from 'vitest'
import { crearModelo, PARAM, type Modelo, type Param } from '../lib/modelo'

// La ventana -VENTANA- queda apagada en PARAM mientras no pase la regla para aceptar -ver el informe-; estas pruebas
// la encienden para medirla. Antes: no existía.
// -motor-banda-producto, 18-12-2026- la ventana ya no existe: la banda -PARAM- corta el salto lejano en lo que se ve
// y en BANDA_ADELANTE, que es lo que la ventana hacía. Estas pruebas corren con el motor del producto. Antes:
// const CON_VENTANA: Param = { ...PARAM, VENTANA: 1 }
const CON_VENTANA: Param = PARAM
import { rangoVisible } from '../lib/renglones'
import { guionSintetico, leerCaso, type CasoSintetico } from './sinteticoSaltos'

const MS_PALABRA = 400
const LATENCIA = 300
const RELLENO = (n: number, pref: string) => Array.from({ length: n }, (_, k) => `${pref}${String.fromCharCode(97 + (k % 26))}${String.fromCharCode(97 + (Math.floor(k / 26) % 26))}${String.fromCharCode(97 + Math.floor(k / 676))}`)

// La voz de g3b-modelo.test.ts: parciales que crecen palabra a palabra cada 400 ms, 300 ms después.
function oirMirando(m: Modelo, oido: string[], t0: number, hasta: number, vozHasta?: number): Array<[number, number]> {
  const ev: Array<{ ms: number; f: () => void }> = []
  oido.forEach((_, k) => {
    const fin = t0 + (k + 1) * MS_PALABRA
    ev.push({ ms: fin + LATENCIA, f: () => m.oirParcial(oido.slice(0, k + 1).join(' '), fin + LATENCIA) })
  })
  const tFin = vozHasta ?? t0 + oido.length * MS_PALABRA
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

const g = guionSintetico()

// -motor-banda-producto, 18-12-2026- EL SALTO DE 60 A LA VISTA QUEDA FUERA DE LA BANDA. La banda deja existir el
// filtro hasta BANDA_ADELANTE -60 sub-palabras- delante de la pantalla, y para seguir un salto el lector tiene que
// decir unas palabras más allá del destino: en este guion se sigue un salto de 50 palabras -2,7 s- y uno de 55 ya
// no -medido el 18-12-. Es el mismo costo que Javier aceptó con el prototipo: «se salta 55 palabras adelante y
// sigue», uno de los 4 de los 91 casos de sinteticoBanda que la banda no cumple. El caso de 60 se cambia por dos
// pruebas que miden lo que la banda promete: un salto de 45 a la vista se sigue en 3 s o menos, como pedía el de 60,
// y el de 60 queda para el dedo -la pantalla no se va-. Antes:
// for (const caso of g.casos) {
//   test(caso.nombre, () => {
//     const r = leerCaso(g, caso, CON_VENTANA)
//     expect(r, JSON.stringify(r)).toMatchObject({ ok: true })
//   })
// }
const SESENTA = 'salto adelante de 60 palabras, a la vista'
// el salto de 45, armado como los de sinteticoSaltos -30 palabras leídas, el salto y 40 desde el destino-, en el
// mismo lugar del guion que el de 60
function saltoAdelante(d: number, espera: CasoSintetico['espera']): CasoSintetico {
  const x = 7000
  const lectura: Array<number | string> = []
  for (let t = x - 30; t < x; t++) lectura.push(t)
  const desdeIndice = lectura.length
  for (let t = x + d; t < x + d + 40; t++) lectura.push(t)
  return { nombre: `salto adelante de ${d} palabras, a la vista`, inicio: x - 30, lectura, espera, destino: x + d, desdeIndice }
}
const CUARENTA_Y_CINCO = saltoAdelante(45, 'sigue')

describe('motor-ventana · guiones sintéticos dentro de uno de 14 mil palabras', () => {
  for (const caso of g.casos) {
    if (caso.nombre === SESENTA) continue
    test(caso.nombre, () => {
      const r = leerCaso(g, caso, CON_VENTANA)
      expect(r, JSON.stringify(r)).toMatchObject({ ok: true })
    })
  }
  test('salto adelante de 45 palabras, a la vista -dentro de la banda-: la pantalla lo sigue', () => {
    const r = leerCaso(g, CUARENTA_Y_CINCO, CON_VENTANA)
    expect(r, JSON.stringify(r)).toMatchObject({ ok: true })
  })
  test('salto adelante de 60 palabras, a la vista -fuera de la banda-: queda para el dedo, la pantalla no se va', () => {
    const caso = { ...g.casos.find((c) => c.nombre === SESENTA)!, espera: 'dedo' as const }
    const r = leerCaso(g, caso, CON_VENTANA)
    expect(r, JSON.stringify(r)).toMatchObject({ ok: true })
  })
})

describe('motor-ventana · protecciones del seguidor viejo y de avance.ts', () => {
  // 1. seguidor.ts, VENTANA_ATRAS: hacia atrás se buscaba solo el largo de la frase más 5 palabras. En el modelo:
  // ATRAS hasta ATRAS_MAX -la relectura local- y el término lejano hacia atrás en cero -VENTANA, ventanaLejos-. La
  // cumple a medias: relecturas locales encadenadas todavía llevan la pantalla más atrás, pero no de una vez. Un
  // lector que vuelve 100 palabras y relee en orden: con el término lejano la pantalla vuelve a los 2,3 s; sin él, en
  // los primeros 3 s no se va más de ATRAS_MAX atrás -medido: vuelve a los 5,9 s, encadenando relecturas-.
  // -motor-banda-producto, 18-12-2026- con la banda el encadenamiento también tiene tope: el filtro no existe más
  // de BANDA_ATRAS -20- detrás de la pantalla, así que la relectura encadenada no pasa de ahí. Es el 17-12
  // -motor-banda.test.ts-. Este caso de 100 atrás queda para el dedo -los reinicios largos que la banda cuesta-.
  const reinicio: CasoSintetico = (() => {
    const x = 6000
    const lectura: Array<number | string> = []
    for (let t = x - 30; t < x; t++) lectura.push(t)
    for (let t = x - 100; t < x - 60; t++) lectura.push(t)
    return { nombre: 'vuelve 100 palabras y relee', inicio: x - 30, lectura, espera: 'quieta' }
  })()
  test('1 · hacia atrás no hay salto lejano: en 3 s la pantalla no se va más atrás que la relectura local', () => {
    const pantalla = leerPantalla(reinicio)
    // cuadros de 50 ms; el reinicio empieza en la palabra 30 -12 s, cuadro 240-
    const primeros = pantalla.slice(240, 300)
    expect(Math.min(...primeros)).toBeGreaterThanOrEqual(6000 - 22)
  })

  // 2. seguidor.ts, VENTANA_ADELANTE: hacia adelante se buscaba a lo más 40 palabras. En el modelo: solo lo que se ve
  // por debajo de la línea actual -verRango-. Un salto de 400 palabras no se sigue; uno de 60, a la vista, sí.
  // -motor-banda-producto, 18-12-2026- con la banda, además, solo hasta BANDA_ADELANTE: el de 60 queda fuera -ver
  // arriba, SESENTA- y el que se sigue en 3 s o menos es el de 45. El de 60 ahora tampoco se sigue. Antes:
  // const cerca = g.casos.find((c) => c.nombre.startsWith('salto adelante de 60'))!
  // expect(leerCaso(g, lejos, CON_VENTANA).llegaS).toBeNaN()
  // expect(leerCaso(g, cerca, CON_VENTANA).llegaS).toBeLessThanOrEqual(3)
  test('2 · adelante, solo lo que se ve', () => {
    const lejos = g.casos.find((c) => c.nombre.startsWith('salto adelante de 400'))!
    const sesenta = g.casos.find((c) => c.nombre === SESENTA)!
    expect(leerCaso(g, lejos, CON_VENTANA).llegaS).toBeNaN()
    expect(leerCaso(g, CUARENTA_Y_CINCO, CON_VENTANA).llegaS).toBeLessThanOrEqual(3)
    expect(leerCaso(g, sesenta, CON_VENTANA).llegaS).toBeNaN()
  })

  // 2b. Si la vista no manda el rango -no llega, o es viejo-, el modelo no se queda sin seguir: usa
  // VENTANA_SIN_RANGO palabras. El salto de 60 se sigue igual y el de 400 no.
  // -motor-banda-producto, 18-12-2026- sin VENTANA_SIN_RANGO: sin el rango el salto llega a BANDA_ADELANTE, también
  // 60. El salto que se sigue es el de 45 y el de 60 queda fuera, como en la 2. Antes:
  // const cerca = g.casos.find((c) => c.nombre.startsWith('salto adelante de 60'))!
  // expect(leerCaso(g, cerca, CON_VENTANA, false).llegaS).toBeLessThanOrEqual(3)
  test('2b · sin el rango de la vista el motor sigue', () => {
    const lejos = g.casos.find((c) => c.nombre.startsWith('salto adelante de 400'))!
    const sesenta = g.casos.find((c) => c.nombre === SESENTA)!
    expect(leerCaso(g, CUARENTA_Y_CINCO, CON_VENTANA, false).llegaS).toBeLessThanOrEqual(3)
    expect(leerCaso(g, sesenta, CON_VENTANA, false).llegaS).toBeNaN()
    expect(leerCaso(g, lejos, CON_VENTANA, false).llegaS).toBeNaN()
    // y la lectura de corrido sigue igual que con el rango
    const corrido = g.casos.find((c) => c.nombre.startsWith('relectura'))!
    expect(leerCaso(g, corrido, CON_VENTANA, false).ok).toBe(true)
  })

  // 3. seguidor.ts, SALTO_PARCIAL_SIN_EXACTAS y PALABRAS_EXACTAS_PARA_SALTAR: un parcial no saltaba más de 5
  // palabras con palabras solo parecidas; pedía 2 idénticas. En el modelo: PALABRAS_SALTO y EVIDENCIA_SALTO, que
  // suman eExacta -solo lo idéntico-. Cuatro palabras parecidas -una letra cambiada- 30 palabras adelante, a la
  // vista, no mueven la pantalla.
  test('3 · un salto lejano no se hace con palabras solo parecidas', () => {
    expect(saltaConParecidas(CON_VENTANA)).toBe(false)
  })

  // 4. avance.ts, la correa -adelantoMaximo- y la predicción con techo: el texto nunca se pone más de unas palabras
  // delante de la última que se oyó. En el modelo: EXTRA_MAX. Con voz y sin palabras reconocidas durante 8 s la
  // pantalla no pasa de la última palabra oída más EXTRA_MAX.
  test('4 · la pantalla no se adelanta a lo oído', () => {
    // a lo más una palabra -EXTRA_MAX es 0,9; el seguidor viejo permitía 3, adelantoMaximo-
    expect(adelantoSinPalabras(CON_VENTANA)).toBeLessThanOrEqual(1)
  })

  // 5. avance.ts, «PERO NUNCA HACIA ATRÁS»: cuando el blanco baja un poco, el texto se queda quieto. En el modelo:
  // mostrar no retrocede de a poco -d < 0 dentro de ATRAS_VISIBLE no mueve la pantalla-. El reconocedor corrige el parcial
  // hacia atrás -de 6 palabras a 4- y la pantalla no vuelve.
  test('5 · la pantalla no retrocede de a poco', () => {
    expect(retrocesoConCorreccion(CON_VENTANA)).toBe(0)
  })

  // 6. avance.ts, «EL RELOJ DEL MOTOR NO VA PARA ATRÁS»: una hora anterior a la última no mueve nada. En el modelo:
  // mostrar con una hora vieja devuelve lo mismo.
  test('6 · una hora vieja no mueve la pantalla', () => {
    const palabras = RELLENO(80, 'rv')
    const m = crearModelo(palabras.join(' '), 0, CON_VENTANA)
    const t = leer(m, palabras.slice(0, 12), 1000)
    // con voz: la pantalla se adelanta un poco a lo oído -EXTRA_MAX-, y con una hora vieja ese adelanto sería menor
    let tt = t
    for (let k = 0; k < 6; k++) {
      tt = t + 100 + k * 100
      m.oirVolumen(k % 2 === 1 ? 0.001 : 0.02, tt)
      m.mostrar(tt)
    }
    const ahora = m.mostrar(tt)
    expect(ahora).toBeGreaterThan(12)
    expect(m.mostrar(tt - 250)).toBe(ahora)
    expect(m.mostrar(tt)).toBe(ahora)
  })

  // 7. avance.ts, PALABRAS_PARA_ARRANCAR = 3: el texto no se mueve con la primera palabra. En el modelo: seguro pide
  // leyendo >= 2. Con una sola palabra oída la pantalla no se mueve.
  test('7 · con una sola palabra la pantalla no arranca', () => {
    const palabras = RELLENO(80, 'ra')
    const m = crearModelo(palabras.join(' '), 0, CON_VENTANA)
    const serie = oirMirando(m, palabras.slice(0, 1), 1000, 2500)
    for (const [, a] of serie) expect(a).toBe(0)
  })
})

function leerPantalla(caso: CasoSintetico, param: Param = CON_VENTANA): number[] {
  // la misma lectura de leerCaso, pero devuelve la pantalla cuadro a cuadro
  const r: number[] = []
  leerCaso(g, caso, param, true, (a) => r.push(a))
  return r
}

function saltaConParecidas(param: Param): boolean {
  const palabras = RELLENO(200, 'pa')
  const m = crearModelo(palabras.join(' '), 0, param)
  let t = 1000
  for (let k = 0; k < 30; k += 10) t = leer(m, palabras.slice(k, k + 10), t + 200)
  const antes = m.mostrar(t)
  // 30 palabras adelante de donde se lee, con la primera letra cambiada: suenan casi igual
  const parecidas = palabras.slice(60, 66).map((w) => 'x' + w.slice(1))
  const serie = oirMirando(m, parecidas, t + 300, t + 300 + 6 * MS_PALABRA + 3000)
  return serie.some(([, a]) => a > antes + 20)
}

function adelantoSinPalabras(param: Param): number {
  const palabras = RELLENO(80, 'ad')
  const m = crearModelo(palabras.join(' '), 0, param)
  const t = leer(m, palabras.slice(0, 12), 1000)
  // hay voz 8 s más -a ratos, como al hablar- pero el reconocedor no entrega nada
  let peor = 0
  for (let k = 0; k < 80; k++) {
    const tt = t + 100 + k * 100
    m.oirVolumen(k % 2 === 1 ? 0.001 : 0.02, tt)
    peor = Math.max(peor, m.mostrar(tt))
  }
  return peor - 12
}

function retrocesoConCorreccion(param: Param): number {
  const palabras = RELLENO(80, 'co')
  const m = crearModelo(palabras.join(' '), 0, param)
  let t = leer(m, palabras.slice(0, 10), 1000)
  const t0 = t + 300
  const oido = palabras.slice(10, 16)
  for (let k = 0; k < oido.length; k++) {
    t = t0 + (k + 1) * MS_PALABRA + LATENCIA
    m.oirVolumen(0.02, t)
    m.oirParcial(oido.slice(0, k + 1).join(' '), t)
    m.mostrar(t)
  }
  const antes = m.mostrar(t + 50)
  let peor = 0
  // el reconocedor corrige: el parcial pasa de 6 palabras a 4
  for (let k = 0; k < 10; k++) {
    const tt = t + 100 + k * 100
    if (k === 0) m.oirParcial(oido.slice(0, 4).join(' '), tt)
    m.oirVolumen(0.001, tt)
    peor = Math.max(peor, antes - m.mostrar(tt))
  }
  return peor
}

describe('motor-ventana · el rango visible que llega desde la vista', () => {
  // renglones de 8 palabras: 0, 8, 16...
  const renglones = Array.from({ length: 200 }, (_, k) => ({ top: k * 40, alto: 40, desdeToken: k * 8, hastaToken: k * 8 + 7 }))
  test('cambia con la altura de la pantalla -al rotar-', () => {
    const vertical = rangoVisible(renglones, 400, 800, 40)!
    const horizontal = rangoVisible(renglones, 400, 360, 40)!
    expect(vertical.primera).toBe(80)
    expect(vertical.ultima - vertical.primera).toBeGreaterThan(horizontal.ultima - horizontal.primera)
    expect(horizontal.ultima).toBeLessThan(vertical.ultima)
  })
  test('cambia con la letra -renglones más altos, menos palabras-', () => {
    const grandes = renglones.map((r, k) => ({ ...r, top: k * 80, alto: 80 }))
    const chica = rangoVisible(renglones, 400, 800, 40)!
    const grande = rangoVisible(grandes, 800, 800, 80)!
    expect(grande.ultima - grande.primera).toBeLessThan(chica.ultima - chica.primera)
  })
  test('en la ventana flotante no cuenta lo que tapan los controles', () => {
    const libre = rangoVisible(renglones, 0, 400, 40)!
    const tapada = rangoVisible(renglones, 0, 400, 40, 48)!
    expect(tapada.ultima).toBeLessThan(libre.ultima)
  })
  test('sin renglones no hay rango, y el modelo sigue', () => {
    expect(rangoVisible([], 0, 400, 40)).toBeNull()
    const palabras = RELLENO(80, 'sr')
    const m = crearModelo(palabras.join(' '), 0, CON_VENTANA)
    m.verRango(Number.NaN, Number.NaN)
    const t = leer(m, palabras.slice(0, 20), 1000)
    expect(m.mostrar(t)).toBeGreaterThan(17)
  })
})

// LAS QUE EL MODELO NO CUMPLE TAL CUAL -solo se anotan; no se implementan en este encargo-:
// - seguidor.ts, VENTANA_LINEAS_ADELANTE = 3: un parcial no buscaba más de 3 renglones adelante. El modelo no
//   distingue parcial de final para el salto: un parcial salta a lo que se ve con PALABRAS_SALTO y EVIDENCIA_SALTO.
// - avance.ts, el ancla de un parcial que ningún final confirma se suelta a las 40 palabras, y un final sin calce no
//   confirma el parcial. El modelo no tiene ancla de parcial: el final rehace el filtro -REVISION_PARCIAL-.
