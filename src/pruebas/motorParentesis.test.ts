import { describe, expect, test } from 'vitest'
// -G6- Reescrita contra el motor nuevo -el modelo envuelto, motorModelo.ts-. Antes: el seguidor viejo, el motor de
// avance y la conducción, y se miraban el calce del seguidor -posicionToken- y el ultimoCalce del motor. Ahora
// se mira lo que muestra la pantalla -la posición de cada cuadro, estadoEn-, que es lo que el lector ve.
import { tokenizarGuion } from '../lib/tokensGuion'
import { crearModelo } from '../lib/modelo'
import { crearMotorDelModelo, type MotorDelModelo } from '../lib/motorModelo'

// -motor-parentesis, 15-10-2026-: la toma de 25 min de Javier en chico. Una acotación entre
// paréntesis cuyas palabras se repiten más abajo, fuera de ella -como la (1.) y "si tú me vieras por
// dentro"-. Ver docs/mediciones/motor-parentesis/EXPLICACION.txt.
const GUION = [
  'la casa estaba quieta cuando llegamos tarde',
  'y nadie quiso abrir la puerta del patio',
  '(si me vieras por dentro sabrías lo que busco)',
  'el orden primero viene de la costumbre',
  // -revisión del PR #126- ocho palabras más: el ancla se suelta solo si va más de 40 adelante.
  'después el miedo pide permiso para quedarse un rato largo entre las cosas de siempre',
  'si tú me vieras por dentro tú encuentras lo que busco',
  'y la tarde se cerró sobre nosotros'
].join('\n')

// Antes: conduccion() armaba tokens, límites de línea y bloque, el motor de avance y el seguidor viejos.
type Lectura = { motor: MotorDelModelo; t: number; maximo: number }
const TOKENS = tokenizarGuion(GUION)
function lectura(): Lectura {
  return { motor: crearMotorDelModelo(crearModelo(GUION, 0)), t: 0, maximo: 0 }
}
const indice = (palabra: string, desde = 0) => TOKENS.findIndex((t, i) => i >= desde && t.palabra === palabra)
// La palabra que muestra la pantalla en este cuadro.
const enPantalla = (l: Lectura) => Math.floor(l.motor.estadoEn(l.t).posicion)
// Unos cuadros de 50 ms, con voz, y lo más lejos que llegó la pantalla.
function cuadros(l: Lectura, n = 10) {
  for (let k = 0; k < n; k++) {
    l.t += 50
    l.motor.oirVolumen(k % 5 === 0 ? 0.001 : 0.05, l.t)
    l.maximo = Math.max(l.maximo, enPantalla(l))
  }
}
// EN LA PALABRA O RECIÉN PASADA. c* cuenta las palabras dichas; con voz después de la última, la pantalla cruza
// al comienzo de la siguiente -el renglón nuevo empieza con voz, mostrar, modelo.ts-. Lo que el seguidor viejo
// decía con su calce -«en costumbre»- es, en la pantalla, costumbre o el comienzo de la palabra que sigue.
function enLaPalabra(l: Lectura, palabra: number) {
  expect(enPantalla(l)).toBeGreaterThanOrEqual(palabra)
  expect(enPantalla(l)).toBeLessThanOrEqual(palabra + 1)
}
function parcial(l: Lectura, texto: string, ms: number) { l.t += ms; l.motor.oirParcial(texto, l.t); cuadros(l, 1) }
function final(l: Lectura, texto: string, ms: number) {
  l.t += ms
  l.motor.oirFinal(texto.split(' ').map((w) => ({ w, ini: Number.NaN, fin: Number.NaN })), l.t)
  cuadros(l, 1)
}

// Las dos primeras líneas, frase por frase, como finales; el motor corre entre una y otra.
// -revisión del PR #126- con soloParciales, desde esa frase no hay finales.
function leerHastaLaAcotacion(l: Lectura, soloParciales = Infinity) {
  const frases = ['la casa estaba quieta', 'cuando llegamos tarde', 'y nadie quiso abrir', 'la puerta del patio']
  for (const [i, f] of frases.entries()) {
    for (let k = 1; k < f.split(' ').length; k++) parcial(l, f.split(' ').slice(0, k + 1).join(' '), 300)
    if (i < soloParciales) final(l, f, 300)
    cuadros(l)
  }
}

describe('motor-parentesis B: el parcial mal oído que calza en la repetición no deja la pantalla allá', () => {
  // -G6- Antes: «los finales que no calzan devuelven la ventana a lo confirmado» -el ancla del motor viejo se
  // soltaba a lo confirmado, «tarde»-. Ese mecanismo salió. Lo que queda es lo que ve el lector: tras el
  // parcial mal oído y dos finales que no calzan, el final de la línea que sigue lleva la pantalla ahí.
  test('un parcial calza en la repetición, más abajo; los finales que no calzan no la confirman y el final siguiente lleva la pantalla al texto que sigue', () => {
    const l = lectura()
    leerHastaLaAcotacion(l, 2)
    const tarde = indice('tarde')
    expect(enPantalla(l)).toBeGreaterThan(tarde)
    const dicho = 'si tú me vieras por dentro tú encuentras'.split(' ')
    for (let k = 2; k <= dicho.length; k++) parcial(l, dicho.slice(0, k).join(' '), 250)
    final(l, 'y si yo hablara con vos de lo que nunca dije', 300)
    cuadros(l, 30)
    final(l, 'ruido sin nada que ver con nada', 300)
    cuadros(l, 30)
    // Y sigue leyendo: la línea que sigue a la acotación.
    for (const f of ['el orden primero viene', 'de la costumbre']) {
      const p = f.split(' ')
      for (let k = 2; k <= p.length; k++) parcial(l, p.slice(0, k).join(' '), 250)
      final(l, f, 300)
      cuadros(l, 30)
    }
    enLaPalabra(l, indice('costumbre'))
  })
})

describe('motor-parentesis A: la acotación leída se sigue como texto', () => {
  // La lectura de la acotación en voz alta, frase por frase, y la línea que sigue.
  function leerLaAcotacionYSeguir(): Lectura {
    const l = lectura()
    leerHastaLaAcotacion(l)
    for (const f of ['si me vieras por dentro', 'sabrías lo que busco', 'el orden primero viene', 'de la costumbre']) {
      const palabras = f.split(' ')
      for (let k = 2; k <= palabras.length; k++) parcial(l, palabras.slice(0, k).join(' '), 250)
      final(l, f, 300)
      cuadros(l)
    }
    cuadros(l, 30)
    return l
  }

  test('leer la acotación en voz alta y seguir deja la pantalla en el texto que sigue', () => {
    const l = leerLaAcotacionYSeguir()
    // Antes: el seguidor y el ultimoCalce del motor en costumbre.
    enLaPalabra(l, indice('costumbre'))
  })

  // -G6- CHOQUE CON LA ORDEN, ANOTADO EN EL INFORME. El seguidor viejo seguía la acotación leída como texto y su
  // calce nunca iba a la repetición -«expect(maximo).toBe(costumbre)»-. El modelo no tiene las palabras de las
  // acotaciones entre sus sub-palabras -S-, y «si me vieras por dentro» leído calza en la repetición de la línea
  // 6: medido, la pantalla va a 52 al oír «dentro», llega a 57 con «sabrías lo que busco» y vuelve a «el
  // orden» -27- con «el orden primero», 3,2 s después. Es lo que ya hace la pantalla con el modelo desde G3 -la
  // fila modelo del banco no cambió en G6-, y la orden prohíbe tocar lo que el modelo calcula. Queda como
  // test.fails: dice lo que la app hacía con el motor viejo y hoy no hace; si alguien lo arregla, avisa.
  test.fails('CHOQUE G6: leyendo la acotación, la pantalla nunca va a la repetición de la línea 6', () => {
    const l = leerLaAcotacionYSeguir()
    expect(l.maximo).toBeLessThan(indice('si', indice('costumbre')))
  })

  test('si la acotación no se lee, se salta como siempre', () => {
    const l = lectura()
    leerHastaLaAcotacion(l)
    final(l, 'el orden primero viene de la costumbre', 300)
    cuadros(l, 30)
    // Antes: procesarFinal no nulo y el seguidor en costumbre
    enLaPalabra(l, indice('costumbre'))
  })
})
