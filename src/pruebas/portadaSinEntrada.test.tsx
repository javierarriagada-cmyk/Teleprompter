// LA PORTADA DETRÁS DE LEER Y GRABAR NO REPITE SU ENTRADA -cuenta-321, 0, 22-12-2026-, a través de <App>.
// Al cambiar la dirección a 'adentro', la portada que queda detrás corría pantallaEntraAdentro -desde translateX(24px)-
// y la página quedaba 24 px más ancha que la pantalla mientras duraba. Lo que se prueba es la lógica: con la vista en
// lectura la portada no pide animación -no lleva data-pantalla-direccion ni animation-, y al volver a ella sí pide la
// suya. El ancho en píxeles no se puede medir en jsdom: va en la tabla del informe, medido en el navegador.
import React from 'react'
import { describe, test, expect, beforeEach, vi } from 'vitest'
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

async function portadaConGuion() {
  const repo = new RepositorioMemoria()
  await repo.guardar({
    id: 'g-entrada', titulo: 'Entrada', idioma: 'es', creado: Date.now(), modificado: Date.now(), archivado: false,
    bloques: [{ id: 'b1', nombre: '', texto: 'un guion de prueba para la entrada de la portada' }]
  })
  const r = render(<App repoOverride={repo} motor={new MotorFake()} />)
  await screen.findByTestId('btn-leer-tarjeta')
  return r
}

// La portada es la raíz que contiene la tarjeta de Leer; Pantalla le pone el atributo y la animación a esa raíz.
const raizPortada = () => {
  const tarjeta = screen.getByTestId('tarjeta-lectura-portada')
  return tarjeta.closest('[data-pantalla-direccion]') as HTMLElement | null
}

describe('la portada detrás de Leer y Grabar no repite su entrada', () => {
  beforeEach(() => {
    cleanup()
    localStorage.clear()
    vi.spyOn(console, 'info').mockImplementation(() => {})
  })

  test('al abrir Leer la portada no pide animación, y al volver a ella sí pide la de atrás', async () => {
    await portadaConGuion()
    fireEvent.click(screen.getByTestId('btn-leer-tarjeta'))
    await screen.findByTestId('btn-empezar-toma')
    await esperar(100)
    // Sigue montada detrás -se oscurece-, pero sin entrada propia.
    expect(screen.getByTestId('tarjeta-lectura-portada')).toBeTruthy()
    expect(raizPortada(), 'la portada de atrás pidió una animación de entrada').toBeNull()
    expect(document.querySelector('[style*="pantallaEntraAdentro"]')).toBeNull()

    fireEvent.click(screen.getByTestId('teleprompter-view-container'))
    fireEvent.click(await screen.findByTestId('btn-volver-listo'))
    await esperar(100)
    const raiz = raizPortada()
    expect(raiz, 'al volver, la portada no pidió su entrada').not.toBeNull()
    expect(raiz!.getAttribute('data-pantalla-direccion')).toBe('atras')
    expect(raiz!.style.animation).toContain('pantallaEntraAtras')
  }, 20_000)

  test('al abrir Grabar la portada tampoco pide animación', async () => {
    await portadaConGuion()
    fireEvent.click(screen.getByTestId('btn-grabar-tarjeta'))
    await screen.findByTestId('btn-empezar-toma')
    await esperar(100)
    expect(document.querySelector('[data-pantalla-direccion="adentro"]')).toBeNull()
    expect(document.querySelector('[style*="pantallaEntraAdentro"]')).toBeNull()
  }, 20_000)
})
