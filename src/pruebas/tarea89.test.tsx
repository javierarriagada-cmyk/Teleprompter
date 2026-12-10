// TAREA 89 -04-10-2026-: tres defectos.
//
// DEFECTO 1 -seguimiento de lado-: no hay arreglo de conducción, porque sin los registros completos
// de las cinco tomas no se sabe si el calce del token 60 era verdadero -ver docs/tarea89.txt-. Lo que
// sí hay son líneas de registro nuevas para que Claude lo vea en el moto g86: el calce que cae fuera
// de la ventana -con dónde estaba el seguidor-, el arrastre que mueve seguidor y motor, y el diseño
// -tel-h o tel-v- con que salieron los renglones. Más una guardiana que fija la salida vertical de hoy.
//
// DEFECTO 3 -barra de tres botones-: el visor y las capas que no sumaban env(safe-area-inset-*).
import React from 'react'
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, test, vi, afterEach } from 'vitest'
import { render, act, renderHook } from '@testing-library/react'

vi.mock('../lib/archivosNativos', async (importOriginal) => {
  const actual: any = await importOriginal()
  return {
    ...actual,
    directorioGrabaciones: async () => '/grabaciones',
    leerTexto: async () => { throw new Error('sin registro') }
  }
})

import ReproductorGrabacion from '../components/ReproductorGrabacion'
import { grabacionNueva, Guion } from '../datos/modelo'
import { activarDiagnostico, anotar, comoTexto } from '../lib/diagnostico'
// -G6- Un solo motor: el seguidor, el motor de avance y la conducción salieron; queda el modelo dentro de
// motorModelo.ts. Antes:
// import { crearSeguidor, tokenizarGuion } from '../lib/seguidor'
// import { crearMotorDeAvance } from '../lib/avance'
// import { Conduccion, procesarFinal, procesarParcial, reiniciarToma } from '../lib/conduccion'
import { tokenizarGuion } from '../lib/tokensGuion'
import { crearModelo } from '../lib/modelo'
import { crearMotorDelModelo, type MotorDelModelo } from '../lib/motorModelo'
import { bloqueDeBienvenida } from '../app/bienvenida'
import { useSeguidor } from '../hooks/useSeguidor'
import { leerCorpus } from '../lib/repetidor'

const raiz = path.join(__dirname, '..')
const fuente = (rel: string) => fs.readFileSync(path.join(raiz, rel), 'utf8')

const guionHola: Guion = { id: 'hola', titulo: 'Hola', idioma: 'es', creado: 0, modificado: 0, bloques: [bloqueDeBienvenida('es')] }

// -G6- El motor de la app para un guion: el modelo dentro de motorModelo.ts, como lo arma useSeguidor. Antes
// conduccionDe armaba seguidor + motor de avance + límites de línea -la conducción, que salió en G6-:
// function conduccionDe(guion: Guion | string): Conduccion {
//   const tokens = tokenizarGuion(guion)
//   ... crearMotorDeAvance(undefined, limitesDeLinea, ...)
//   return { seguidor: crearSeguidor(tokens), motor, tokens, limitesDeLinea }
// }
function motorDe(guion: Guion | string): MotorDelModelo {
  return crearMotorDelModelo(crearModelo(guion, 0))
}
// Lo que oyó Vosk en una línea 'oyo': la frase final llega sin horas por palabra, como en repetidor.ts.
function oir(m: MotorDelModelo, oyo: { final: boolean; texto: string }, t: number) {
  if (oyo.final) m.oirFinal(oyo.texto.split(/\s+/).filter(Boolean).map((w) => ({ w, ini: NaN, fin: NaN })), t)
  else m.oirParcial(oyo.texto, t)
}

afterEach(() => activarDiagnostico(false))

describe('Tarea 89, defecto 1: el registro muestra lo que hoy no se ve', () => {
  // -G6, RESPUESTA-G6-1 punto 3a- La línea 'ventana' salió de diagnostico.ts con el motor viejo, que era el único
  // que la anotaba; las otras dos se siguen probando igual. Antes:
  //   anotar({ tipo: 'ventana', token: 60, ref: 0, desde: 0, hasta: 40, final: true, seguidor: 62 } as any)
  //   expect(txt).toMatch(/ventana\tFUERA FINAL token=60 ref=0 desde=0 hasta=40 seguidor=62/)
  test('las tres líneas nuevas se escriben legibles', () => {
    activarDiagnostico(true)
    anotar({ tipo: 'seguidor', evento: 'irAToken', token: 55 } as any)
    anotar({ tipo: 'pantalla', diseno: 'tel-h', ancho: 915, alto: 411 } as any)
    const txt = comoTexto()
    expect(txt).toMatch(/seguidor\tirAToken token=55/)
    expect(txt).toMatch(/pantalla\ttel-h 915x411/)
  })

  // -G6- Aquí estaba «un calce fuera de la ventana anota "ventana FUERA" y el motor no se mueve». Se borró en G6:
  // la ventana del seguidor viejo -conduccion.ts, que rechazaba un calce lejos del motor- ya no existe; el modelo
  // no tiene esa ventana ni anota 'ventana FUERA'.

  test('el arrastre que mueve seguidor y motor queda anotado', () => {
    activarDiagnostico(true)
    const { result } = renderHook(() => useSeguidor(guionHola))
    act(() => { (result.current as any).irAToken(55) })
    expect(comoTexto()).toMatch(/seguidor\tirAToken token=55/)
  })

  test('los renglones del registro llevan el diseño con que salieron', () => {
    // -mezcla con la 83, 04-10-2026- Con la tableta la línea anota el diseño entero -disenoRef-. Antes:
    // toMatch(/tipo: 'pantalla', diseno: horizontalRef\.current \? 'tel-h' : 'tel-v'/)
    expect(fuente('components/TeleprompterView.tsx')).toMatch(/tipo: 'pantalla', diseno: disenoRef\.current/)
    // -G1b, 08-12-2026- La cabecera pasó a lib/cabeceraMotor.ts. Antes: expect(fuente('App.tsx')).toMatch(/# diseño: /)
    expect(fuente('lib/cabeceraMotor.ts')).toMatch(/# diseño: /)
  })
})

// -G6- Aquí estaban las dos guardianas del vertical -«toma a5bc922c (Hola, de pie): mismas posiciones que hoy» y
// «lectura Larralde 2026-09-13-1148 (de pie): mismas posiciones y ningún calce fuera de la ventana»-, con
// POSICIONES_VERTICALES_DE_HOY y LARRALDE_VERTICAL_DE_HOY. Se borraron en G6: fijaban las posiciones de la
// conducción vieja -main 71166e5- y su ventana; esas posiciones ya no las produce nadie. Lo que hace el modelo
// toma por toma lo fija el banco -npm run ilusion, fila modelo-.

// LAS CINCO TOMAS DE VERDAD -tarea 89, tercera vuelta, 04-10-2026-. Extractos de la rama
// registros-tarea89 -commit 176d635-: solo la cabecera -el guion "Larralde" tal cual se leyó- y las
// líneas 'oyo', en src/pruebas/corpus/tarea89/. Se repiten por la conducción en el mismo orden en que
// Javier las grabó y SIN reiniciar entre una y otra donde el teléfono tampoco reinició: la toma 2
// empieza en pos=25.87 -donde quedó la 1- y la 5 en calce=1 -donde quedó la 4-, según la primera línea
// 'cuadro' de cada registro. La 3 y la 4 empiezan en 0.
// CORRECCIÓN -cuarta vuelta, 04-10-2026-: esa herencia era el DEFECTO, no el diseño -Javier y Claude-.
// Parar termina la toma y la siguiente parte limpia -reiniciarToma, conduccion.ts-. Las pruebas que
// encadenaban tomas ahora pasan por reiniciarToma entre una y otra, como hace la App al Parar. Lo de
// arriba sigue siendo lo que pasó en el teléfono -por eso se deja-: la 3 y la 4 empezaron limpias porque
// algo cambió el objeto guion antes -ver docs/tarea89.txt, "CUARTA VUELTA"-.
const T89 = path.join(__dirname, 'corpus', 'tarea89')
const TOMA = {
  1: '1-vertical-1080p-1b30bd7e.oyo.txt',
  2: '2-vertical-720p-47c29ca5.oyo.txt',
  3: '3-vertical-480p-d910b9ae.oyo.txt',
  4: '4-de-lado-1080p-58e1b5f8.oyo.txt',
  5: '5-de-lado-1080p-4c98b14d.oyo.txt'
} as const
const corpusDe = (n: keyof typeof TOMA) => leerCorpus(fs.readFileSync(path.join(T89, TOMA[n]), 'utf8'))

// Repite una toma sobre un motor -nuevo o el que dejó la anterior- y devuelve la posición del
// motor cada 2 s. El reloj sigue corriendo entre tomas, como en el teléfono.
// -G6- Sobre el motor del modelo. Antes: function repetirToma(c: Conduccion, n: keyof typeof TOMA): number[] {
let relojTomas = 0
function repetirToma(c: MotorDelModelo, n: keyof typeof TOMA): number[] {
  const corpus = corpusDe(n)
  const oyos = corpus.eventos.filter((e: any) => e.tipo === 'oyo') as any[]
  const fin = oyos[oyos.length - 1].ms + 3000
  const base = relojTomas
  const posiciones: number[] = []
  let k = 0
  for (let t = 0; t <= fin; t += 16) {
    while (k < oyos.length && oyos[k].ms <= t) {
      // -G6- Antes: procesarFinal / procesarParcial(c, oyos[k].texto, base + t) -la conducción-.
      oir(c, oyos[k], base + t)
      k++
    }
    // -G6- Antes: c.motor.estadoEn(base + t)
    if (t % 2000 < 16) posiciones.push(Math.round(c.estadoEn(base + t).posicion))
  }
  relojTomas = base + fin + 5000
  return posiciones
}
const guionLarralde = () => corpusDe(1).guion

describe('Tarea 89, defecto 1: Larralde de pie, las tomas 1, 2 y 3 no cambian', () => {
  test('las cinco tomas son del mismo guion', () => {
    const g = guionLarralde()
    for (const n of [2, 3, 4, 5] as const) expect(corpusDe(n).guion).toBe(g)
    const tokens = tokenizarGuion(g)
    // El título se repite en el párrafo 2: "Se llama 'Si me vieras por dentro'. Es una obra".
    expect(tokens.slice(0, 6).map((t) => t.palabra).join(' ')).toBe('si me vieras por dentro larralde')
    expect(tokens.slice(53, 61).map((t) => t.palabra).join(' ')).toBe('si me vieras por dentro es una obra')
  })

  // AJUSTADA -cuarta vuelta-: era "la 2 seguida sobre lo que dejó la 1" y esperaba
  // [26, 26, 26, 27, 40, 46, 51, 57, 60, 61] -la 2 partía en 26, heredado de la 1-. Con Parar entre las
  // dos, la 2 parte en 0 y da lo mismo que la 2 sola. La toma 1 -guardiana de pie- no cambia.
  // -G6- REESCRITA contra el motor del modelo: Parar -reiniciar- sigue dejando la toma siguiente limpia, y eso es
  // lo que se prueba. Salen las cifras fijas de la conducción vieja -toma 1 [0, 1, 2, 2, 12, 17, 21, 25, 26] y
  // toma 2 [0, 0, 0, 0, 14, 39, 51, 57, 60, 61]-: eran del seguidor viejo. Antes:
  //   const c = conduccionDe(guionLarralde())
  //   expect(repetirToma(c, 1)).toEqual([0, 1, 2, 2, 12, 17, 21, 25, 26])
  //   reiniciarToma(c, 0)
  //   const segunda = repetirToma(c, 2)
  //   expect(segunda).toEqual([0, 0, 0, 0, 14, 39, 51, 57, 60, 61])
  test('toma 1 -de pie, 1080p-, nueva; Parar; y la 2 -720p- parte limpia, igual que sola', () => {
    relojTomas = 0
    const c = motorDe(guionLarralde())
    const primera = repetirToma(c, 1)
    expect(Math.max(...primera)).toBeGreaterThan(0)
    c.reiniciar()
    expect(Math.round(c.estadoEn(relojTomas).posicion)).toBe(0)
    const segunda = repetirToma(c, 2)
    expect(segunda[0]).toBe(0)
    relojTomas = 0
    expect(repetirToma(motorDe(guionLarralde()), 2)).toEqual(segunda)
  })

  // -G6- Aquí estaba «toma 3 -de pie, 480p-, nueva», que esperaba [0, 0, 5, 6, 14, 20, 26, 30, 31]. Se borró en G6:
  // solo fijaba las posiciones de la conducción vieja; la toma 3 la mide el banco con el modelo.
})

describe('Tarea 89, defecto 1: Larralde de lado, las tomas 4 y 5 mueven la posición', () => {
  // -G6- Aquí estaba «toma 4 -de lado, 1080p-, nueva: el motor sale de 0». Se borró en G6: probaba el arreglo de
  // la tarea 89 en el seguidor viejo -un solo 'ventana FUERA' en el token 58 y 'seguidor devuelto token=1'-; la
  // ventana y el seguidor ya no existen.

  // OJO, LO QUE ESTA PRUEBA NO DICE: la toma 5 se grabó con la pantalla en 0, y la persona leyó el
  // título. Con el arreglo la 4 deja el texto en ~31, así que esas mismas frases ya no son las que
  // se leerían: lo único que prueba es que la 5 no arranca trabada -en el teléfono empezó en
  // calce=1, freno=sin-calce, y no salió de ahí-. La toma 5 sola, sin la 4 antes, tampoco avanza en
  // sus 12 s: ver docs/tarea89.txt, "lo que no calza".
  // AJUSTADA -cuarta vuelta-: era "toma 5 seguida sobre lo que dejó la 4: no queda trabada en 0", con
  // expect(Math.max(...pos)).toBeGreaterThan(0). Pasaba SOLO por la herencia: la 5 quedaba quieta en el
  // 31 que dejó la 4 -[31, 31, 31, 31, 31, 31, 31]-, no porque avanzara. Con Parar entre las dos, la 5
  // parte en 0 sin calce ni freno de la 4 y da lo mismo que la 5 sola: quieta en 0 sus 12 s. Eso es lo
  // que el oído entregó -"sí por dentro las por dentro la ral de"-, y queda en "lo que no calza".
  test('toma 5 -de lado-, después de Parar la 4: parte limpia en 0, igual que sola, sin el 31 de la 4', () => {
    relojTomas = 0
    // -G6- Sobre el motor del modelo; Parar es reiniciar. Antes: conduccionDe(...), reiniciarToma(c, 0) y
    // c.motor.estadoEn(relojTomas).
    const c = motorDe(guionLarralde())
    repetirToma(c, 4)
    c.reiniciar()
    const st = c.estadoEn(relojTomas)
    expect(Math.round(st.posicion)).toBe(0)
    expect(st.ultimoCalce).toBe(0)
    // -G6- tUltimoCalceMs salió del estado con el motor viejo. Antes: expect(st.tUltimoCalceMs).toBe(0)
    const pos = repetirToma(c, 5)
    relojTomas = 0
    // -G6- Antes: repetirToma(conduccionDe(guionLarralde()), 5)
    expect(pos).toEqual(repetirToma(motorDe(guionLarralde()), 5))
    expect(pos[0]).toBe(0)
  })
})
