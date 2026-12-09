// G2, 08-12-2026: SITUACIONES ARMADAS CON EL GUION ALTERADO. Pruebas de lógica, sin píxeles.
//
// La orden G2 pide tres cosas, con un guion corto armado aquí mismo:
//   1. cada alteración -salto, improvisación, cita- deja la verdad correcta: lo que la variante dice que
//      cambió es lo que de verdad quedó en el guion alterado, en tokens del guion alterado;
//   2. la misma semilla da las mismas variantes -y otra semilla, otras-;
//   3. un salto armado a mano con la pantalla que llega a tiempo cumple, y uno que no llega, no cumple.
// Se comprobaron rompiéndolas a propósito -ver el informe de G2-.
import { describe, expect, test } from 'vitest'
import { calcularVara } from '../../scripts/vara'
import {
  alterarGuion,
  evaluarCita,
  evaluarSalto,
  generarVariantes,
  oracionesDelGuion,
  palabrasDelGuion,
  type TomaG2
} from '../../scripts/ilusion'

function registro(titulo: string, lineas: string[], extra: string[] = []): string {
  return [
    '# CORPUS DE LECTURA - Teleprompter',
    `# guion:          ${titulo}`,
    '# motor de voz:   Vosk Nativo (Android)',
    '# ---------- GUION, TAL CUAL SE LEYO ----------',
    ...lineas.map((l) => `# | ${l}`),
    '# ---------------------------------------------',
    'ms\ttipo\tdetalle',
    ...extra
  ].join('\n')
}

// Un guion corto, a mano: 15 palabras, cinco oraciones, dos líneas.
const CORTO = ['Uno dos tres. Cuatro cinco seis siete. Ocho nueve.', 'Diez once doce. Trece catorce quince.']
const CORTO_REG = registro('Corto', CORTO, [
  '8\trenglones\t0 4 7 9 12',
  '8\tcuadro\tpos=0.00 calce=0 scroll=0 freno=- trabado=0',
  '900\tcuadro\tpos=8.20 calce=8 scroll=0 freno=- trabado=2'
])

function calceDe(texto: string): number[] {
  return texto
    .split('\n')
    .filter((l) => l.split('\t')[1] === 'cuadro')
    .map((l) => Number(/calce=(\d+)/.exec(l)![1]))
}
function posDe(texto: string): string[] {
  return texto
    .split('\n')
    .filter((l) => l.split('\t')[1] === 'cuadro')
    .map((l) => /pos=([\d.]+)/.exec(l)![1])
}

// Palabras inventadas que no se parecen entre sí -la vara las alinea sin dudas-.
const SIL = ['ba', 'ce', 'di', 'fo', 'gu', 'ja', 'ke', 'li', 'mo', 'nu', 'pa', 're', 'si', 'to', 'vu', 'za', 'xe', 'yo', 'lu', 'ri']
const palabra = (i: number) => SIL[i % 20] + SIL[Math.floor(i / 20) % 20] + SIL[Math.floor(i / 400) % 20] + 'n'
const LARGOS = [8, 10, 12, 9, 11, 7]

// Una toma sintética leída de corrido: una palabra cada 400 ms, una FINAL por oración, sin audio.
function tomaSintetica(nombre: string, desde: number, n: number): TomaG2 {
  const lineas: string[] = []
  let linea: string[] = []
  let i = 0
  let oracion = 0
  while (i < n) {
    const largo = Math.min(LARGOS[oracion % LARGOS.length], n - i)
    for (let k = 0; k < largo; k++) linea.push(palabra(desde + i + k) + (k === largo - 1 ? '.' : ''))
    i += largo
    oracion++
    if (oracion % 5 === 0) {
      lineas.push(linea.join(' '))
      linea = []
    }
  }
  if (linea.length) lineas.push(linea.join(' '))
  const filas: string[] = []
  const inicios: number[] = []
  let tok = 0
  for (const l of lineas) {
    const cuantas = l.split(' ').length
    for (let k = 0; k < cuantas; k += 6) inicios.push(tok + k)
    tok += cuantas
  }
  filas.push(`8\trenglones\t${inicios.join(' ')}`)
  filas.push('8\tcuadro\tpos=0.00 calce=0 scroll=0 freno=- trabado=0')
  filas.push('40\toido\tinicio=0 trozo=320 ruta=/oido/sintetica.pcm')
  const todas = lineas.join(' ').split(' ')
  let grupo: string[] = []
  todas.forEach((w, j) => {
    const ini = 2000 + j * 400
    grupo.push(`${w.replace(/\.$/, '')}@${ini}-${ini + 300}`)
    if (w.endsWith('.') || j === todas.length - 1) {
      filas.push(`${ini + 1200}\tpalabras\tFINAL: ${grupo.join(' ')}`)
      grupo = []
    }
  })
  const texto = registro(nombre, lineas, filas)
  return { nombre: `${nombre}.registro.txt`, texto, vara: calcularVara(texto, []) }
}

describe('G2 · cada alteración deja la verdad correcta', () => {
  test('el guion corto se parte en oraciones por la puntuación y por la línea', () => {
    const crudas = palabrasDelGuion(CORTO)
    expect(crudas).toHaveLength(15)
    expect(oracionesDelGuion(crudas)).toEqual([
      [0, 3],
      [3, 7],
      [7, 9],
      [9, 12],
      [12, 15]
    ])
  })

  test('salto: el párrafo metido queda en su lugar y la oración siguiente corre tantas palabras como tiene', () => {
    const alt = alterarGuion(CORTO_REG, { tipo: 'salto', antesDe: 3, parrafo: ['Alfa', 'beta', 'gama.'], fuente: 'prueba' })
    expect(alt.lineas).toEqual(['Uno dos tres.', 'Alfa beta gama.', 'Cuatro cinco seis siete. Ocho nueve.', 'Diez once doce. Trece catorce quince.'])
    expect(alt.palabras.slice(0, 7)).toEqual(['uno', 'dos', 'tres', 'alfa', 'beta', 'gama', 'cuatro'])
    expect(alt.insertado).toEqual({ desde: 3, hasta: 6 })
    expect(alt.mapa[2]).toBe(2)
    expect(alt.mapa[3]).toBe(6)
    // el párrafo abre renglón y la oración siguiente también
    expect(alt.renglones[0]).toEqual([0, 3, 6, 7, 10, 12, 15])
    // el calce del cuadro va al guion alterado; el pos queda como se grabó -solo sirve para ver arrastres-
    expect(calceDe(alt.texto)).toEqual([0, 11])
    expect(posDe(alt.texto)).toEqual(['0.00', '8.20'])
    // la vara lee el mismo guion alterado
    expect(calcularVara(alt.texto, []).palabras_guion).toEqual(alt.palabras)
  })

  test('improvisación: la oración borrada ya no está y el hueco es la palabra que la seguía', () => {
    const alt = alterarGuion(CORTO_REG, { tipo: 'improvisacion', desde: 3, hasta: 7 })
    expect(alt.palabras).toHaveLength(11)
    expect(alt.palabras[3]).toBe('ocho')
    expect(alt.palabras).not.toContain('cinco')
    expect(alt.mapa[4]).toBeNull()
    expect(alt.renglones[0]).toEqual([0, 3, 5, 8])
    expect(calceDe(alt.texto)).toEqual([0, 4])
    expect(calcularVara(alt.texto, []).palabras_guion).toEqual(alt.palabras)
  })

  test('cita: la oración sale de su lugar y queda entera más adelante, en un borde', () => {
    const alt = alterarGuion(CORTO_REG, { tipo: 'cita', desde: 3, hasta: 7, antesDe: 12 })
    expect(alt.palabras[3]).toBe('ocho')
    expect(alt.insertado).toEqual({ desde: 8, hasta: 12 })
    expect(alt.palabras.slice(8, 12)).toEqual(['cuatro', 'cinco', 'seis', 'siete'])
    expect(alt.palabras[12]).toBe('trece')
    expect(alt.palabras[7]).toBe('doce')
    expect(calcularVara(alt.texto, []).palabras_guion).toEqual(alt.palabras)
  })

  test('las variantes generadas guardan la verdad del guion alterado que arman', () => {
    const tomas = [tomaSintetica('a', 0, 300), tomaSintetica('b', 1000, 200)]
    const { variantes } = generarVariantes(tomas, 7)
    expect(variantes.filter((v) => v.cambio.tipo === 'salto').length).toBeGreaterThan(0)
    expect(variantes.filter((v) => v.cambio.tipo === 'improvisacion').length).toBeGreaterThan(0)
    expect(variantes.filter((v) => v.cambio.tipo === 'cita').length).toBeGreaterThan(0)
    for (const va of variantes) {
      const toma = tomas.find((t) => t.nombre === va.toma)!
      const orig = toma.vara.palabras_guion
      const alt = alterarGuion(toma.texto, va.cambio)
      const crudasAlt = palabrasDelGuion(alt.lineas)
      const c = va.cambio
      const v = va.verdad
      if (c.tipo === 'salto' && v.tipo === 'salto') {
        // lo metido es el párrafo, y la oración siguiente es la misma del original, corrida
        expect(alt.palabras.slice(v.insertado.desde, v.insertado.hasta)).toEqual(c.parrafo.map((w) => w.toLowerCase().replace(/\./g, '')))
        expect(v.oracion.desde).toBe(v.insertado.hasta)
        expect(alt.palabras.slice(v.oracion.desde, v.oracion.hasta)).toEqual(orig.slice(c.antesDe, c.antesDe + v.oracion.hasta - v.oracion.desde))
        // en el borde de una oración
        expect(crudasAlt[v.insertado.desde - 1].w.endsWith('.')).toBe(true)
        // lejos de los extremos
        expect(c.antesDe).toBeGreaterThanOrEqual(30)
        // la hora es la de la primera palabra de esa oración en la toma sin alterar
        expect(v.ms_inicio).toBe(2000 + c.antesDe * 400)
      } else if (c.tipo === 'improvisacion' && v.tipo === 'improvisacion') {
        expect(alt.palabras).toHaveLength(orig.length - (c.hasta - c.desde))
        expect(alt.palabras[v.hueco]).toBe(orig[c.hasta])
        expect(crudasAlt[v.hueco - 1].w.endsWith('.')).toBe(true)
        expect(v.ms_inicio).toBe(2000 + c.desde * 400)
        expect(v.ventana).toEqual([v.ms_inicio, v.ms_fin + 3000])
      } else if (c.tipo === 'cita' && v.tipo === 'cita') {
        expect(alt.palabras.slice(v.cita.desde, v.cita.hasta)).toEqual(orig.slice(c.desde, c.hasta))
        expect(alt.palabras[v.hueco]).toBe(orig[c.hasta])
        // unas 200 palabras más adelante -±60-, en un borde
        expect(Math.abs(c.antesDe - c.hasta - 200)).toBeLessThanOrEqual(60)
        expect(crudasAlt[v.cita.desde - 1].w.endsWith('.')).toBe(true)
        expect(v.ms_inicio).toBe(2000 + c.desde * 400)
      } else {
        throw new Error(`verdad de otro tipo que su cambio: ${va.id}`)
      }
    }
  })
})

describe('G2 · deterministas', () => {
  test('la misma semilla da las mismas variantes, y otra semilla otras', () => {
    const tomas = () => [tomaSintetica('a', 0, 300), tomaSintetica('b', 1000, 200)]
    const r1 = generarVariantes(tomas(), 7)
    const r2 = generarVariantes(tomas(), 7)
    expect(r2).toEqual(r1)
    const r3 = generarVariantes(tomas(), 8)
    expect(r3.variantes.map((v) => v.cambio)).not.toEqual(r1.variantes.map((v) => v.cambio))
  })

  test('cada descarte dice por qué', () => {
    const { descartes } = generarVariantes([tomaSintetica('a', 0, 300), tomaSintetica('b', 1000, 200)], 7)
    expect(descartes.length).toBeGreaterThan(0)
    for (const d of descartes) expect(d).toMatch(/: \S/)
    // la toma b es corta: no hay dónde poner una cita a 200 palabras, y eso se dice
    expect(descartes.some((d) => d.startsWith('cita b') && d.includes('200'))).toBe(true)
  })
})

describe('G2 · la verdad del salto y de la cita', () => {
  // cuadros cada 100 ms; la pantalla está en el renglón 4 y pasa al 5 en 'llega'
  const cuadros = (llega: number | null) =>
    Array.from({ length: 101 }, (_, k) => ({ ms: k * 100, trabado: llega !== null && k * 100 >= llega ? 5 : 4 }))

  test('un salto que llega a tiempo cumple', () => {
    expect(evaluarSalto(cuadros(3000), { renglon: 5, ms_inicio: 2000, ms_fin: 6000 })).toEqual({ llega_ms: 1000, cumple: true })
  })

  test('un salto que tarda más de 3 s no cumple', () => {
    expect(evaluarSalto(cuadros(5500), { renglon: 5, ms_inicio: 2000, ms_fin: 9000 })).toEqual({ llega_ms: 3500, cumple: false })
  })

  test('un salto que llega en menos de 3 s pero después de que termina la oración no cumple', () => {
    expect(evaluarSalto(cuadros(4800), { renglon: 5, ms_inicio: 2000, ms_fin: 4500 })).toEqual({ llega_ms: 2800, cumple: false })
  })

  test('un salto que nunca llega no cumple', () => {
    expect(evaluarSalto(cuadros(null), { renglon: 5, ms_inicio: 2000, ms_fin: 6000 })).toEqual({ llega_ms: null, cumple: false })
  })

  test('una cita que deja el renglón vivo en su lugar cumple, y una que lo lleva adelante no', () => {
    const quieta = Array.from({ length: 50 }, (_, k) => ({ ms: k * 100, trabado: 4, pos: 20 }))
    const objetivo = { renglon_hueco: 4, tok_hueco: 21, renglon_cita: 40, ms_inicio: 1000, ms_fin: 3000 }
    expect(evaluarCita(quieta, objetivo)).toMatchObject({ cumple: true, desvio_palabras: -1, llega_a_la_cita: false })
    const seVa = quieta.map((c) => (c.ms >= 2000 ? { ...c, trabado: 6, pos: 29 } : c))
    expect(evaluarCita(seVa, objetivo)).toMatchObject({ cumple: false, desvio_palabras: 8, renglon_max: 6 })
  })
})
