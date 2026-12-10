// G6: LA PALABRA SUBRAYADA ESTÁ EN EL RENGLÓN QUE MUESTRA LA PANTALLA.
//
// Hasta G4 había dos motores: el modelo decidía el renglón y el seguidor viejo el subrayado, y podían decir
// otra cosa. Ahora los dos salen de la misma posición -estadoEn del motor nuevo, motorModelo.ts-, una vez por
// cuadro. Esta prueba monta la vista con el motor de verdad -el modelo adentro-, lee un guion de corrido y, en
// cada cuadro, mira dos cosas: que el subrayado empiece en la palabra de la posición de ese cuadro y que esa
// palabra esté en el renglón que la pantalla muestra -el trabado, el mismo que va al registro-.
import React from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { act, render } from '@testing-library/react'

const cuadros: Array<{ posicion: number; trabado: number }> = []
vi.mock('../lib/diagnostico', async (importOriginal) => {
  const real = await importOriginal<typeof import('../lib/diagnostico')>()
  return {
    ...real,
    anotar: (e: any) => {
      if (e.tipo === 'cuadro') cuadros.push({ posicion: e.posicion, trabado: e.trabado })
      return real.anotar(e)
    }
  }
})
vi.mock('@capgo/camera-preview', () => ({
  CameraPreview: {
    start: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 }),
    stop: vi.fn().mockResolvedValue(undefined),
    setOpacity: vi.fn().mockResolvedValue(undefined),
    setPreviewSize: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 })
  }
}))

import TeleprompterView from '../components/TeleprompterView'
import { crearModelo } from '../lib/modelo'
import { crearMotorDelModelo } from '../lib/motorModelo'

const FILA = 24 * 1.4
const ALTO = 720
const POR_RENGLON = 4
// Palabras que no se repiten: la lectura es de corrido y sin dudas, sin saltos del modelo.
const PALABRAS = Array.from({ length: 80 }, (_, i) => 'pa' + i)
const GUION = { id: 'g', titulo: 'g', idioma: 'es', creado: 1, modificado: 1, bloques: [{ id: 'b', nombre: '', texto: PALABRAS.join(' ') }] } as any

const originales: Record<string, PropertyDescriptor | undefined> = {}
const propiedades: Record<string, (el: HTMLElement) => number> = {
  clientHeight: () => ALTO,
  clientWidth: () => 360,
  // Como el navegador: cada palabra en su renglón -4 por renglón- y su lugar en él.
  offsetTop: (el) => {
    const t = el.dataset && el.dataset.token
    if (t === undefined) return 0
    const cont = el.closest('[data-testid="contenedor-lectura"]') as HTMLElement | null
    return (cont ? parseFloat(cont.style.paddingTop || '0') : 0) + Math.floor(Number(t) / POR_RENGLON) * FILA
  },
  offsetLeft: (el) => (el.dataset && el.dataset.token !== undefined ? (Number(el.dataset.token) % POR_RENGLON) * 80 : 0),
  offsetWidth: (el) => (el.dataset && el.dataset.token !== undefined ? 70 : 0),
  offsetHeight: (el) => (el.dataset && el.dataset.token !== undefined ? 24 : 0)
}
beforeEach(() => {
  cuadros.length = 0
  for (const [k, f] of Object.entries(propiedades)) {
    originales[k] = Object.getOwnPropertyDescriptor(window.HTMLElement.prototype, k)
    Object.defineProperty(window.HTMLElement.prototype, k, { configurable: true, get(this: HTMLElement) { return f(this) } })
  }
})
afterEach(() => {
  vi.restoreAllMocks()
  for (const k of Object.keys(propiedades)) {
    if (originales[k]) Object.defineProperty(window.HTMLElement.prototype, k, originales[k]!)
    else delete (window.HTMLElement.prototype as any)[k]
  }
})

const unCuadro = () => act(async () => { await new Promise((r) => requestAnimationFrame(() => r(null))) })

describe('G6 · el subrayado y el renglón salen de la misma posición', () => {
  test('en cada cuadro de una lectura de corrido, la palabra subrayada está en el renglón que muestra la pantalla', async () => {
    let reloj = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => reloj)
    const motor = crearMotorDelModelo(crearModelo(GUION, 0))
    const r = render(
      <TeleprompterView script={GUION} currentLineIndex={0} currentWordIndex={0}
        anclajeZona="arriba" fontSize={24} columnaAngosta={false} estadoToma="leyendo" motorAvance={motor} />
    )
    const cont = r.container.querySelector('[data-testid="contenedor-lectura"]') as HTMLElement
    await unCuadro()
    // De corrido, a 2,5 palabras por segundo: un parcial cada 400 ms con una palabra más, cuadros cada 100 ms y
    // el volumen en cada cuadro -voz, con un respiro cada 5 para que el modelo tenga su piso-.
    let dichas = 0
    let paso = 0
    const revisados: number[] = []
    while (dichas < 50) {
      reloj += 100
      paso++
      motor.oirVolumen(paso % 5 === 0 ? 0.001 : 0.05, reloj)
      if (paso % 4 === 0) {
        dichas++
        // un parcial con lo dicho de la frase en curso -frases de 8 palabras-, como Vosk
        motor.oirParcial(PALABRAS.slice(dichas - 1 - ((dichas - 1) % 8), dichas).join(' '), reloj)
      }
      const antes = cuadros.length
      await unCuadro()
      if (cuadros.length === antes) continue
      const c = cuadros[cuadros.length - 1]
      const visibles = Array.from(r.container.querySelectorAll('.capsula-destacado'))
        .map((x) => x as HTMLElement)
        .filter((x) => x.style.opacity === '1')
      if (visibles.length === 0) continue
      // la primera línea de subrayado -la de más arriba- es la de la palabra en que va
      const arriba = Math.min(...visibles.map((x) => Number(x.dataset.renglon)))
      const pad = parseFloat(cont.style.paddingTop || '0')
      const palabra = Math.floor(c.posicion)
      // el subrayado empieza en la palabra de la posición de este cuadro...
      expect(arriba).toBe(pad + Math.floor(palabra / POR_RENGLON) * FILA)
      // ...y esa palabra está en el renglón que muestra la pantalla
      expect(Math.floor(palabra / POR_RENGLON)).toBe(c.trabado)
      revisados.push(palabra)
    }
    // se leyó de verdad: muchos cuadros revisados y la pantalla pasó por varios renglones
    expect(revisados.length).toBeGreaterThan(150)
    expect(Math.max(...revisados)).toBeGreaterThan(40)
    expect(new Set(cuadros.map((c) => c.trabado)).size).toBeGreaterThan(8)
    r.unmount()
  }, 30000)
})
