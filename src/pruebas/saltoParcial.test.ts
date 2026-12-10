import { describe, expect, test } from 'vitest'
import fs from 'fs'
import path from 'path'
import { leerCorpus } from '../lib/repetidor'
// -G6- Reescrita contra el motor nuevo: lo que oyó el reconocedor va al modelo -motorModelo.ts-, ya no al
// seguidor viejo con su conducción. Lo que se espera es lo mismo: la pantalla no se va al segundo párrafo.
// Antes: import { tokenizarGuion, <el seguidor viejo> } from '../lib/seguidor', el motor de avance viejo y
// procesarFinal/procesarParcial de la conducción.
import { crearModelo } from '../lib/modelo'
import { crearMotorDelModelo } from '../lib/motorModelo'

// La toma a5bc922c de Javier -24-09-2026, guion de bienvenida, 7 s-: lo que oyo
// el reconocedor, tal cual. A los 2,3 s oyo a medias "le estan volviendo" por
// "Lee esto en voz alta", y el seguidor salto a "Se esta moviendo", palabra 19,
// del segundo parrafo. Ver SALTO_PARCIAL_SIN_EXACTAS en seguidor.ts.
const TOMA = fs.readFileSync(path.join(__dirname, 'corpus', 'toma-a5bc922c-salto.motor.txt'), 'utf8')

function repetir(texto: string) {
  const corpus = leerCorpus(texto)
  // Antes: tokens, límites de línea y bloque, el motor de avance viejo y la conducción con el seguidor
  const motor = crearMotorDelModelo(crearModelo(corpus.guion, 0))
  const calces: Array<{ frase: string; calce: number | null }> = []
  const posiciones: number[] = []
  const oyos = corpus.eventos.filter((e: any) => e.tipo === 'oyo') as any[]
  let k = 0
  const fin = oyos[oyos.length - 1].ms + 16
  for (let t = 0; t <= fin; t += 16) {
    while (k < oyos.length && oyos[k].ms <= t) {
      // Antes: procesarFinal / procesarParcial, y el calce era r.hastaToken
      const antes = motor.leerEstado().ultimoCalce
      if (oyos[k].final) motor.oirFinal(oyos[k].texto.split(/\s+/).filter(Boolean).map((w: string) => ({ w, ini: Number.NaN, fin: Number.NaN })), t)
      else motor.oirParcial(oyos[k].texto, t)
      const c = Math.floor(motor.modelo.estado().cStar)
      calces.push({ frase: oyos[k].texto, calce: c > antes ? c : null })
      k++
    }
    posiciones.push(motor.estadoEn(t).posicion)
  }
  return { calces, posiciones }
}

describe('Un parcial no hace saltar la pantalla lejos con palabras solo parecidas', () => {
  test('LA TOMA DEL SALTO: "le estan volviendo" no la lleva al segundo parrafo, y la pantalla sigue la voz', () => {
    const { calces, posiciones } = repetir(TOMA)
    // -G6- La condición sobre el calce de esa frase salió: el calce era del seguidor viejo -no calzaba lejos con
    // palabras solo parecidas-, y la orden G6 borra lo que prueba el calce. El modelo sí pone su mejor lugar en
    // 20 con esa frase -c*-, pero la pantalla no lo sigue: lo prueban las dos condiciones de abajo, que quedan.
    // Antes:
    //   const salto = calces.find((c) => c.frase === 'le están volviendo')!
    //   expect(salto.calce === null || salto.calce < 10).toBe(true)
    void calces
    // En toda la toma se leyo hasta "con o sin", la palabra 8. La pantalla nunca
    // se va al segundo parrafo -empieza en la palabra 12-.
    expect(Math.max(...posiciones)).toBeLessThan(12)
    // Y si sigue la voz: al final esta en el primer parrafo, pasado "voz alta".
    expect(posiciones[posiciones.length - 1]).toBeGreaterThan(5)
  })
})
