// LA FICHA DE LA CÁMARA BRILLA JUNTO A «CON LA VOZ», A TRAVÉS DE <App> -cuadro pequeño, 0.3, 22-12-2026-. La regla de quién
// brilla se prueba en brilloBorde.test.ts; aquí, que en Grabar las dos fichas la usen: construir no es conectar.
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
import { reiniciarBrilloParaPruebas } from '../lib/brilloBorde'

const esperar = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })

describe('los dos brillos de Grabar, a través de <App>', () => {
  beforeEach(() => {
    cleanup()
    localStorage.clear()
    reiniciarBrilloParaPruebas()
    vi.spyOn(console, 'info').mockImplementation(() => {})
  })

  test('en Grabar brillan «Con la voz» y la ficha de la cámara, y el botón rojo no', async () => {
    const repo = new RepositorioMemoria()
    await repo.guardar({
      id: 'g-brillo', titulo: 'Brillo', idioma: 'es', creado: Date.now(), modificado: Date.now(), archivado: false,
      bloques: [{ id: 'b1', nombre: '', texto: 'un guion de prueba para los dos brillos de grabar' }]
    })
    render(<App repoOverride={repo} motor={new MotorFake()} />)
    fireEvent.click(await screen.findByTestId('btn-grabar-tarjeta'))
    const camara = await screen.findByTestId('ficha-camara')
    await esperar(100)
    expect(camara.querySelector('[data-brillo="camara"]')).not.toBeNull()
    expect(screen.getByTestId('ficha-modo-lectura').querySelector('[data-brillo="voz"]')).not.toBeNull()
    expect(screen.getByTestId('btn-empezar-toma').querySelector('[data-brillo]')).toBeNull()
  }, 20_000)
})
