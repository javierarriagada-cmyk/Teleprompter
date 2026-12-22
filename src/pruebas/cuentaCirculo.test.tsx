// LA CUENTA EN UN CÍRCULO, SIN PANTALLA NEGRA -cuenta-321, 22-12-2026-. Pruebas solo de lógica, a través de <App>:
// nada sobre posición ni orden. El lugar del círculo, el aro y la máscara se miden en el navegador -informe-.
import React from 'react'
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'
import 'fake-indexeddb/auto'

vi.mock('@capgo/camera-preview', () => ({
  CameraPreview: {
    start: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 }),
    stop: vi.fn().mockResolvedValue(undefined),
    setOpacity: vi.fn().mockResolvedValue(undefined),
    setPreviewSize: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 })
  }
}))

import App from '../App'
import { RepositorioMemoria } from '../datos/RepositorioMemoria'
import { MotorFake } from '../motor/MotorFake'

const esperar = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })
const TEXTO = 'Te quiero mostrar una vela de soya. Con esto puedes relajarte al final del día.'

async function abrir(puerta: 'leer' | 'grabar') {
  const repo = new RepositorioMemoria()
  await repo.guardar({
    id: 'g-cuenta', titulo: 'Cuenta', idioma: 'es', creado: Date.now(), modificado: Date.now(), archivado: false,
    bloques: [{ id: 'b1', nombre: '', texto: TEXTO }]
  })
  render(<App repoOverride={repo} motor={new MotorFake()} />)
  fireEvent.click(await screen.findByTestId(puerta === 'leer' ? 'btn-leer-tarjeta' : 'btn-grabar-tarjeta'))
  fireEvent.click(await screen.findByTestId('btn-empezar-toma'))
  await esperar(300)
}
const lectura = () => document.querySelector('[data-cuenta], .alto-pantalla, [style*="z-index: 150"]') as HTMLElement | null
const circulo = () => document.querySelector('[data-testid="cuenta-regresiva"][data-forma="circulo"]') as HTMLElement | null

describe('la cuenta en un círculo, a través de <App>', () => {
  beforeEach(() => {
    cleanup()
    localStorage.clear()
    vi.spyOn(console, 'info').mockImplementation(() => {})
  })
  afterEach(() => cleanup())

  test('1. durante la cuenta no hay velo y el guion sigue en pantalla', async () => {
    await abrir('leer')
    expect(circulo(), 'no hay círculo de cuenta').not.toBeNull()
    expect(screen.queryByTestId('velo-cuenta-regresiva'), 'volvió el velo que tapa la pantalla').toBeNull()
    const texto = screen.getByTestId('contenedor-lectura')
    expect(texto.textContent).toContain('vela de soya')
  }, 20_000)

  test('2. Grabar y Leer piden su propio aro', async () => {
    await abrir('grabar')
    expect(circulo()!.getAttribute('data-aro')).toBe('grabar')
    // Con la cámara el fondo deja ver la imagen -detrás- o va lleno -recuadro u oculta-, nunca el de Leer.
    expect(['camara', 'lleno']).toContain(circulo()!.getAttribute('data-fondo'))
    cleanup()
    localStorage.clear()
    await abrir('leer')
    expect(circulo()!.getAttribute('data-aro')).toBe('leer')
    expect(circulo()!.getAttribute('data-fondo')).toBe('leer')
  }, 20_000)

  test('3. el cartel de estado del motor no aparece durante la cuenta', async () => {
    // Ese cartel ya no existe -TeleprompterView no lo dibuja desde el 24-09-2026-: no hay nada que ocultar, y se
    // comprueba que no aparezca mientras corre la cuenta. Decisión de Javier, 22-12-2026.
    await abrir('leer')
    expect(circulo()).not.toBeNull()
    expect(document.querySelector('[data-testid="indicador-estado-lector"]')).toBeNull()
    expect(document.body.textContent).not.toMatch(/Detenido/)
  }, 20_000)

  test('5. con movimiento reducido no hay animación', async () => {
    const original = window.matchMedia
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion: reduce'),
      media: query, onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn()
    }))
    try {
      await abrir('leer')
      const c = circulo()!
      expect(c.getAttribute('data-animada')).toBe('no')
      expect(c.querySelector('.naciendo')).toBeNull()
      expect(c.querySelector('.cuenta-aro-giro.animada')).toBeNull()
      // El aro baja en saltos con el número: con el 3, lleno.
      const giros = c.querySelectorAll('.cuenta-aro-giro') as NodeListOf<HTMLElement>
      expect(giros[0].style.transform).toBe('rotate(0deg)')
      await esperar(1000)
      expect(screen.getByTestId('cuenta-numero').textContent).toBe('2')
      expect(giros[0].style.transform).toBe('rotate(-120deg)')
    } finally {
      window.matchMedia = original
    }
  }, 20_000)

  test('6. cancelar en medio de la cuenta quita el círculo y la máscara', async () => {
    await abrir('leer')
    const l = lectura()!
    expect(l.getAttribute('data-cuenta')).toBe('contando')
    expect(l.getAttribute('data-cuenta-mascara'), 'de pie en el teléfono, la máscara debería estar puesta').toBe('si')
    // Tocar la pantalla trae los controles; Parar corta la cuenta.
    fireEvent.click(screen.getByTestId('teleprompter-view-container'))
    fireEvent.click(await screen.findByTestId('btn-parar-lectura'))
    await esperar(50)
    expect(circulo(), 'el círculo quedó tras cancelar').toBeNull()
    const l2 = lectura()
    expect(l2 && l2.getAttribute('data-cuenta-mascara'), 'la máscara quedó puesta tras cancelar').toBeFalsy()
    expect(l2 && l2.getAttribute('data-cuenta')).toBeFalsy()
  }, 20_000)

  // -revisión del PR 207, 22-12-2026- AL LLEGAR A CERO, HACIA LA PASTILLA. La pastilla del tiempo se monta en el mismo cambio
  // que deja la cuenta en null: la salida tiene que encontrarla ya montada. jsdom no mide, así que la pastilla dice su
  // caja -la medida de la sesión de diseño a 412x915-; lo demás sigue midiendo cero.
  async function hastaElFinal(): Promise<HTMLElement> {
    let c: HTMLElement | null = null
    for (let i = 0; i < 80 && !c; i++) {
      await esperar(50)
      c = document.querySelector('[data-testid="cuenta-regresiva"][data-salida]') as HTMLElement | null
    }
    expect(c, 'la cuenta no llegó a cero con su salida').not.toBeNull()
    return c!
  }

  test('7. al llegar a cero, si la pastilla se monta en ese cambio, el círculo se va hacia ella', async () => {
    const original = Element.prototype.getBoundingClientRect
    const espia = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      if (this.classList && this.classList.contains('pastilla-tiempo')) {
        return { left: 131, top: 727, width: 150, height: 40, right: 281, bottom: 767, x: 131, y: 727, toJSON: () => ({}) } as DOMRect
      }
      return original.call(this)
    })
    try {
      await abrir('leer')
      // Mientras cuenta, la pastilla todavía no está: si estuviera, la búsqueda de siempre ya la habría encontrado.
      const c = await hastaElFinal()
      expect(c.getAttribute('data-salida'), 'el círculo se apagó en vez de convertirse en la pastilla').toBe('pastilla')
      expect(c.style.getPropertyValue('--cuenta-salida')).toContain('translate(')
    } finally {
      espia.mockRestore()
    }
  }, 20_000)

  test('8. al llegar a cero sin pastilla, el círculo se achica y se apaga', async () => {
    // Sin la espía, jsdom mide cero: ninguna pastilla tiene caja, que para la salida es lo mismo que no haberla.
    await abrir('leer')
    const c = await hastaElFinal()
    expect(c.getAttribute('data-salida')).toBe('apagar')
    expect(c.style.getPropertyValue('--cuenta-salida')).toBe('scale(0.75)')
  }, 20_000)
})
