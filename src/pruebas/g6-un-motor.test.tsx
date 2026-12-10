// G6: UN SOLO MOTOR DE VOZ. useSeguidor arma el modelo con el guion y su idioma, le da todo lo que oye -parciales,
// FINAL y volumen-, y los gestos lo recolocan. Reemplaza a g3-interruptor.test.tsx, que probaba la app con el
// interruptor del modelo apagado y encendido: el interruptor salió en G6 y lo de «encendido» es lo que queda.
import { afterEach, describe, expect, test, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'

const creados: Array<{ idioma: string | undefined }> = []
vi.mock('../lib/modelo', async (importOriginal) => {
  const real = await importOriginal<typeof import('../lib/modelo')>()
  return {
    ...real,
    crearModelo: (...a: Parameters<typeof real.crearModelo>) => {
      creados.push({ idioma: a[3] })
      return real.crearModelo(...a)
    }
  }
})

import { useSeguidor } from '../hooks/useSeguidor'
import { publicarNivelVoz } from '../lib/nivelVoz'
import type { MotorDelModelo } from '../lib/motorModelo'

const guion = (idioma: string, texto: string) => ({ id: 'g-' + idioma, titulo: 'g', idioma, creado: 0, modificado: 0, bloques: [{ id: 'b', nombre: '', texto }] })
const ES = 'el sol sale temprano sobre la ciudad dormida y nadie lo mira salir cada mañana de invierno'
const OIDO: Array<['p' | 'f', string]> = [
  ['p', 'el sol'], ['p', 'el sol sale'], ['p', 'el sol sale temprano'], ['f', 'el sol sale temprano'],
  ['p', 'sobre la'], ['p', 'sobre la ciudad dormida'], ['f', 'sobre la ciudad dormida'],
  ['p', 'y nadie'], ['p', 'y nadie lo mira'], ['f', 'y nadie lo mira salir']
]

afterEach(() => {
  vi.restoreAllMocks()
  creados.length = 0
})

function montar(g: ReturnType<typeof guion> | string) {
  let reloj = 1000
  vi.spyOn(performance, 'now').mockImplementation(() => reloj)
  const h = renderHook(() => useSeguidor(g))
  const motor = () => h.result.current.motorAvance as MotorDelModelo
  // un cuadro de la vista: el que llama a mostrar -estadoEn-; avisa a React si cambió la palabra
  const cuadro = () => {
    let st!: ReturnType<MotorDelModelo['estadoEn']>
    act(() => { st = motor().estadoEn(reloj) })
    return st
  }
  const pasar = (ms: number) => { reloj += ms }
  return { h, motor, cuadro, pasar, ahora: () => reloj }
}

describe('G6 · useSeguidor con un solo motor', () => {
  test('crea el modelo una vez, lo alimenta, y bloque, línea y palabra salen de la posición de la pantalla', () => {
    // -G6- React se entera desde el cuadro, cuando cambia la palabra -alCambiarPalabra, motorModelo.ts-
    const { h, motor, cuadro, pasar } = montar(ES)
    expect(creados).toHaveLength(1)
    for (const [k, texto] of OIDO) {
      pasar(400)
      act(() => (k === 'p' ? h.result.current.alRecibirParcial(texto) : h.result.current.alRecibirFinal(texto)))
      cuadro()
    }
    expect(motor().modelo.estado().cStar).toBeGreaterThan(10)
    // la palabra de React es la de la posición que mostró el último cuadro
    pasar(400)
    act(() => h.result.current.alRecibirParcial('y nadie lo mira salir'))
    const st = cuadro()
    expect(h.result.current.palabraActual).toBe(Math.floor(st.posicion))
    expect(h.result.current.palabraActual).toBeGreaterThan(10)
  })

  test('el arrastre recoloca el modelo y una toma nueva lo reinicia y lo recoloca', () => {
    const { h, motor, cuadro, pasar } = montar(ES)
    for (const [k, texto] of OIDO) {
      pasar(400)
      act(() => (k === 'p' ? h.result.current.alRecibirParcial(texto) : h.result.current.alRecibirFinal(texto)))
      cuadro()
    }
    act(() => h.result.current.irAToken(3))
    expect(h.result.current.palabraActual).toBe(3)
    expect(motor().leerEstado().posicion).toBe(3)
    pasar(16)
    expect(cuadro().posicion).toBe(3)
    expect(Math.floor(motor().modelo.estado().cStar)).toBe(3)
    act(() => h.result.current.reiniciarEn(0))
    expect(h.result.current.palabraActual).toBe(0)
    expect(motor().modelo.estado().cStar).toBe(0)
    act(() => h.result.current.reiniciarEn(7))
    expect(h.result.current.palabraActual).toBe(7)
    pasar(16)
    expect(cuadro().posicion).toBe(7)
  })

  test('el volumen llega siempre al modelo, y el aviso de voz solo cuando no hay volumen', () => {
    const { h, motor, pasar, ahora } = montar(ES)
    const oir = vi.spyOn(motor(), 'oirVolumen')
    // Sin volumen de verdad -MotorVosk web, MotorFake-: el aviso pasa como una muestra con o sin voz.
    act(() => h.result.current.alNotificarVoz(true))
    act(() => h.result.current.alNotificarVoz(false))
    expect(oir.mock.calls).toEqual([[1, ahora()], [0, ahora()]])
    // Con volumen de verdad -MotorNativo, MotorFlotante-: el volumen va directo y el aviso se ignora.
    pasar(16)
    publicarNivelVoz(0.02, ahora())
    act(() => h.result.current.alNotificarVoz(true))
    expect(oir.mock.calls.slice(2)).toEqual([[0.02, ahora()]])
  })

  test('el idioma del guion llega al modelo: en inglés compara por sonido, en portugués oye las tildes', () => {
    // inglés: lo que Vosk oye -confusiones reales de la traductora, ver fonetica.test.ts-
    const en = montar(guion('en', 'Please read this text, the words matter more than you think today.'))
    expect(creados[0].idioma).toBe('en')
    en.pasar(400)
    act(() => en.h.result.current.alRecibirParcial('please'))
    en.pasar(400)
    act(() => en.h.result.current.alRecibirParcial('please write these decks the wars'))
    expect(Math.floor(en.motor().modelo.estado().cStar)).toBe(6)
    expect(en.motor().modelo.estado().fuera).toBe(false)
    en.h.unmount()
    vi.restoreAllMocks()
    // portugués: con tildes, como las da Vosk
    const pt = montar(guion('pt', 'A mãe e o pão não são do João, são da irmã.'))
    expect(creados[1].idioma).toBe('pt')
    const oido = 'a mãe e o pão não são do joão são da irmã'.split(' ')
    for (let k = 2; k <= oido.length; k += 2) {
      pt.pasar(1000)
      act(() => pt.h.result.current.alRecibirParcial(oido.slice(0, k).join(' ')))
    }
    expect(pt.motor().modelo.estado().cStar).toBe(pt.motor().modelo.S)
    expect(pt.motor().modelo.estado().fuera).toBe(false)
  })
})
