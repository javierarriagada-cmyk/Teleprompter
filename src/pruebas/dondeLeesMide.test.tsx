// «DÓNDE LEES» MIDE DE NUEVO -24-11-2026, rama donde-lees-mide-.
//
// Un cliente con la 1.2 tenía «Dónde lees» en Al medio, lo pasó a Arriba y, en la toma siguiente, el
// texto quedó pegado arriba: al soltarlo volvía siempre al mismo lugar adelantado. El efecto que mide
// los renglones -recalcularGeometria, TeleprompterView.tsx- no volvía a correr al cambiar topBanda, y el
// ResizeObserver no se entera: paddingTop: topBanda y un paddingBottom que resta topBanda suman siempre
// lo mismo. Con la tipografía pasa igual: cambia dónde se corta cada renglón sin cambiar el contenedor.
//
// Solo lógica: con el texto montado, el cambio tiene que volver a medir los renglones, y al soltar,
// tokenEnLaBanda() -a través de onNavegacionManual- tiene que devolver el token que de verdad está en la
// banda. Falla si se sacan topBanda o tipoFuente de las dependencias del efecto -comprobado rompiéndolo,
// la salida va en el informe del PR-. Nada de posiciones de botones.
import React from 'react'
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import TeleprompterView from '../components/TeleprompterView'
// -G6- el motor de la vista es el modelo envuelto. Antes: import { <motor de avance viejo> } from '../lib/avance'
import { crearMotorDelModelo } from '../lib/motorModelo'
import { crearModelo } from '../lib/modelo'

vi.mock('@capgo/camera-preview', () => ({
  CameraPreview: {
    start: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 }),
    stop: vi.fn().mockResolvedValue(undefined),
    setOpacity: vi.fn().mockResolvedValue(undefined),
    setPreviewSize: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 })
  }
}))

async function esperar(ms: number) {
  await act(async () => { await new Promise((r) => setTimeout(r, ms)) })
}

const FILA = 24 * 1.4
const ALTO = 720
// Cuántas palabras entran en un renglón con cada tipografía: la serif es más ancha y corta antes.
const POR_RENGLON = { sans: 4, serif: 3 }
let origCH: PropertyDescriptor | undefined
let origOT: PropertyDescriptor | undefined

// ResizeObserver como el del navegador: mira la caja de CONTENIDO -alto menos los dos rellenos-, en
// unidades de 1/64 px, y avisa al observar y cada vez que cambia. jsdom no lo trae. En Chrome headless,
// al pasar de Al medio a Arriba no avisó en 73 de 77 combinaciones de alto y letra -diagnóstico del
// 24-11-2026-; esta imitación no avisa nunca, que es el caso del cliente.
class ResizeObserverComoChrome {
  cb: () => void
  objetivos: HTMLElement[] = []
  ultimo = new Map<HTMLElement, string>()
  id: ReturnType<typeof setInterval>
  constructor(cb: () => void) {
    this.cb = cb
    this.id = setInterval(() => this.revisar(), 16)
  }
  caja(el: HTMLElement) {
    return String(Math.round((ALTO - parseFloat(el.style.paddingTop || '0') - parseFloat(el.style.paddingBottom || '0')) * 64))
  }
  revisar() {
    for (const el of this.objetivos) {
      const c = this.caja(el)
      if (this.ultimo.get(el) !== c) { this.ultimo.set(el, c); this.cb() }
    }
  }
  observe(el: HTMLElement) { this.objetivos.push(el) }
  unobserve() {}
  disconnect() { clearInterval(this.id); this.objetivos = [] }
}

beforeEach(() => {
  ;(globalThis as any).ResizeObserver = ResizeObserverComoChrome
  origCH = Object.getOwnPropertyDescriptor(window.HTMLElement.prototype, 'clientHeight')
  origOT = Object.getOwnPropertyDescriptor(window.HTMLElement.prototype, 'offsetTop')
  Object.defineProperty(window.HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return ALTO } })
  // Como el navegador: offsetTop de cada palabra = paddingTop VIGENTE del contenedor + su renglón, y el
  // renglón depende de la tipografía VIGENTE.
  Object.defineProperty(window.HTMLElement.prototype, 'offsetTop', {
    configurable: true,
    get(this: HTMLElement) {
      const t = this.dataset && this.dataset.token
      if (t === undefined) return 0
      const cont = this.closest('[data-testid="contenedor-lectura"]') as HTMLElement | null
      const pad = cont ? parseFloat(cont.style.paddingTop || '0') : 0
      let el: HTMLElement | null = this
      while (el && !el.style.fontFamily) el = el.parentElement
      const porRenglon = el && el.style.fontFamily.includes('Serif') ? POR_RENGLON.serif : POR_RENGLON.sans
      return pad + Math.floor(Number(t) / porRenglon) * FILA
    }
  })
})
afterEach(() => {
  delete (globalThis as any).ResizeObserver
  if (origCH) Object.defineProperty(window.HTMLElement.prototype, 'clientHeight', origCH)
  else delete (window.HTMLElement.prototype as any).clientHeight
  if (origOT) Object.defineProperty(window.HTMLElement.prototype, 'offsetTop', origOT)
  else delete (window.HTMLElement.prototype as any).offsetTop
})

const guion = {
  id: 'g-donde-lees', titulo: 'donde lees', idioma: 'es', creado: 1, modificado: 1,
  bloques: [{ id: 'b1', nombre: '', texto: Array.from({ length: 60 }, (_, i) => 'pa' + i).join(' ') }]
} as any

type Ajustes = { anclaje: 'arriba' | 'medio'; tipo: 'sans' | 'serif' }

function vista(a: Ajustes, motor: ReturnType<typeof crearMotorDelModelo>, alNavegar: (t: number) => void) {
  return (
    <TeleprompterView script={guion} currentLineIndex={0} currentWordIndex={0}
      anclajeZona={a.anclaje} tipoFuente={a.tipo} fontSize={24} columnaAngosta={false} estadoToma="listo"
      motorAvance={motor} onNavegacionManual={alNavegar} />
  )
}

// Arrastra el texto hasta dejar el renglón `renglon` en la banda y suelta. Con Arriba la banda está en
// scrollTop + 0, así que el renglón en la banda es scrollTop / FILA.
async function arrastrarYSoltar(cont: HTMLElement, renglon: number) {
  // Como en T85c: touchstart y touchmove -jsdom no pone clientX en los eventos de puntero-.
  fireEvent.touchStart(cont, { touches: [{ clientX: 100, clientY: 600 }] })
  fireEvent.touchMove(cont, { touches: [{ clientX: 100, clientY: 200 }] })
  cont.scrollTop = renglon * FILA
  fireEvent.touchEnd(cont)
  await esperar(1200)
}

async function montarYCambiar(antes: Ajustes, despues: Ajustes) {
  // Antes: const motor = <motor de avance viejo>()
  const motor = crearMotorDelModelo(crearModelo(guion, 0))
  const soltados: number[] = []
  const alNavegar = (t: number) => { soltados.push(t); motor.reiniciar(); if (t > 0) motor.irAToken(t, 0) }
  const r = render(vista(antes, motor, alNavegar))
  const cont = r.container.querySelector('[data-testid="contenedor-lectura"]') as HTMLElement
  await esperar(300)
  r.rerender(vista(despues, motor, alNavegar))
  await esperar(300)
  return { r, cont, soltados }
}

describe('«Dónde lees» y la tipografía vuelven a medir los renglones', () => {
  test('de Al medio a Arriba: al soltar, el token es el que está en la banda, y el inicio queda en el inicio', async () => {
    const { r, cont, soltados } = await montarYCambiar({ anclaje: 'medio', tipo: 'sans' }, { anclaje: 'arriba', tipo: 'sans' })
    expect(cont.style.paddingTop).toBe('0px')

    // Renglón 5 en la banda: con 4 palabras por renglón, la palabra 20. Con los renglones medidos con
    // Al medio -todos corridos unos 293 px-, el más cercano era el 0.
    await arrastrarYSoltar(cont, 5)
    expect(soltados[soltados.length - 1]).toBe(5 * POR_RENGLON.sans)

    // De vuelta al inicio, como el cliente: la palabra 0, y el texto se queda ahí.
    await arrastrarYSoltar(cont, 0)
    expect(soltados[soltados.length - 1]).toBe(0)
    expect(cont.scrollTop).toBe(0)
    r.unmount()
  })

  test('de sans a serif: al soltar, el token es el que está en la banda con los cortes nuevos', async () => {
    const { r, cont, soltados } = await montarYCambiar({ anclaje: 'arriba', tipo: 'sans' }, { anclaje: 'arriba', tipo: 'serif' })

    // Renglón 5 en la banda: con la serif son 3 palabras por renglón, la palabra 15. Con los cortes de la
    // sans habría devuelto la 20.
    await arrastrarYSoltar(cont, 5)
    expect(soltados[soltados.length - 1]).toBe(5 * POR_RENGLON.serif)
    r.unmount()
  })
})
