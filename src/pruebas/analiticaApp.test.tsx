// -orden «Sigo mide su embudo», 30-11-2026- El embudo conectado a través de <App>: que handleEmpezarDesdeListo y
// handleStop le pasen a lib/analitica lo que corresponde. Construir no es conectar -AGENTS.md-: la decisión
// -decidirTomaTerminada, las marcas de primera vez- se prueba en analitica.test.ts; aquí, que App la llame con
// la toma que partió, y sin ella cuando se sale durante la cuenta.
import React from 'react'
import { describe, test, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'
import 'fake-indexeddb/auto'

const espias = vi.hoisted(() => ({
  permiso: vi.fn(),
  toma: vi.fn()
}))
vi.mock('../lib/analitica', async (importOriginal) => {
  const actual: any = await importOriginal()
  return { ...actual, registrarPermisoMicrofono: espias.permiso, registrarTomaTerminada: espias.toma }
})
vi.mock('@capgo/camera-preview', () => ({
  CameraPreview: {
    start: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 }),
    stop: vi.fn().mockResolvedValue(undefined),
    setOpacity: vi.fn().mockResolvedValue(undefined),
    setPreviewSize: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 })
  }
}))
vi.mock('../lib/tomaVideo', async () => {
  const actual = await vi.importActual<typeof import('../lib/tomaVideo')>('../lib/tomaVideo')
  return { ...actual, recuperarTomasPendientes: async (repo: { listar: () => Promise<unknown[]> }) => repo.listar() }
})

import App from '../App'
import { RepositorioMemoria } from '../datos/RepositorioMemoria'
import { MotorFake } from '../motor/MotorFake'

const esperar = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })

async function leerHastaListo() {
  const repo = new RepositorioMemoria()
  await repo.guardar({
    id: 'g-embudo', titulo: 'Embudo', idioma: 'es', creado: Date.now(), modificado: Date.now(), archivado: false,
    bloques: [{ id: 'b1', nombre: '', texto: 'si me vieras por dentro sabrías que no duermo nunca' }]
  })
  render(<App repoOverride={repo} motor={new MotorFake()} />)
  fireEvent.click(await screen.findByTestId('btn-leer-tarjeta'))
  await screen.findByTestId('btn-empezar-toma')
  await esperar(50)
}

describe('el embudo a través de <App>', () => {
  beforeEach(() => {
    cleanup()
    localStorage.clear()
    espias.permiso.mockReset()
    espias.toma.mockReset()
    vi.spyOn(console, 'info').mockImplementation(() => {})
  })

  test('Leer pasada la cuenta y Parar: el permiso del micrófono y la toma que partió, como lectura', async () => {
    await leerHastaListo()
    fireEvent.click(screen.getByTestId('btn-empezar-toma'))
    await esperar(3200)
    expect(espias.permiso).toHaveBeenCalledTimes(1)
    expect(espias.permiso).toHaveBeenCalledWith(true)
    fireEvent.click(screen.getByTestId('teleprompter-view-container'))
    await act(async () => { fireEvent.click(await screen.findByTestId('btn-parar-lectura')) })
    await esperar(50)
    expect(espias.toma).toHaveBeenCalledTimes(1)
    // -te-ayudo-a-empezar, 21-12-2026- Y deLaAyuda: el Hola no salió de la ayuda. Antes, sin deLaAyuda.
    // -tres videos sin marca, 25-12-2026- Y duracionMs, lo que duró sin pausas. Antes: toHaveBeenCalledWith({ partio: true, cortaBorrada: false, conCamara: false, deLaAyuda: false })
    expect(espias.toma).toHaveBeenCalledWith({ partio: true, cortaBorrada: false, conCamara: false, deLaAyuda: false, duracionMs: expect.any(Number) })
  }, 20_000)

  test('Salir durante la cuenta: handleStop llega sin toma que haya partido', async () => {
    await leerHastaListo()
    fireEvent.click(screen.getByTestId('btn-empezar-toma'))
    await esperar(300)
    fireEvent.click(screen.getByTestId('teleprompter-view-container'))
    await act(async () => { fireEvent.click(await screen.findByTestId('btn-salir-lectura')) })
    await esperar(50)
    expect(espias.toma).toHaveBeenCalledTimes(1)
    // -te-ayudo-a-empezar, 21-12-2026- Y deLaAyuda. Antes, sin deLaAyuda.
    // -tres videos sin marca, 25-12-2026- Y duracionMs, lo que duró sin pausas. Antes: toHaveBeenCalledWith({ partio: false, cortaBorrada: false, conCamara: false, deLaAyuda: false })
    expect(espias.toma).toHaveBeenCalledWith({ partio: false, cortaBorrada: false, conCamara: false, deLaAyuda: false, duracionMs: expect.any(Number) })
  }, 20_000)
})
