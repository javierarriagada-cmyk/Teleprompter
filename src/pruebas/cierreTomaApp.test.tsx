// -como las mejores, bloque 0, 21-12-2026- EL CIERRE A TRAVÉS DE <App>. Construir no es conectar -AGENTS.md-: la
// decisión está en cierreToma.test.ts; aquí, que App la use al tocar Parar, que la tarjeta ocupe el lugar del panel de
// LISTO y que la oferta grande ya no se abra sola al terminar una toma.
import React from 'react'
import { describe, test, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'
import 'fake-indexeddb/auto'

// La oferta inicial también se espía: si alguien la vuelve a llamar al terminar una toma, la prueba lo ve aunque por
// dentro llame al abrirOferta de verdad.
const espias = vi.hoisted(() => ({ oferta: vi.fn(async () => false), inicial: vi.fn(async () => false), evento: vi.fn(async () => {}) }))
vi.mock('../lib/oferta', async (importOriginal) => {
  const actual: any = await importOriginal()
  return { ...actual, abrirOferta: espias.oferta, abrirOfertaInicialSiCorresponde: espias.inicial }
})
vi.mock('../lib/analitica', async (importOriginal) => {
  const actual: any = await importOriginal()
  return { ...actual, registrar: espias.evento }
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

async function abrirLeer() {
  const repo = new RepositorioMemoria()
  await repo.guardar({
    id: 'g-cierre', titulo: 'Cierre', idioma: 'es', creado: Date.now(), modificado: Date.now(), archivado: false,
    bloques: [{ id: 'b1', nombre: '', texto: 'hace casi seiscientos años un orfebre de maguncia tuvo una idea' }]
  })
  render(<App repoOverride={repo} motor={new MotorFake()} />)
  fireEvent.click(await screen.findByTestId('btn-leer-tarjeta'))
  await screen.findByTestId('btn-empezar-toma')
  await esperar(50)
}

async function leerYParar() {
  fireEvent.click(screen.getByTestId('btn-empezar-toma'))
  await esperar(3200)
  fireEvent.click(screen.getByTestId('teleprompter-view-container'))
  await act(async () => { fireEvent.click(await screen.findByTestId('btn-parar-lectura')) })
  await esperar(80)
}

describe('el cierre de la toma a través de <App>', () => {
  beforeEach(() => {
    cleanup()
    localStorage.clear()
    espias.oferta.mockClear()
    espias.inicial.mockClear()
    espias.evento.mockClear()
    vi.spyOn(console, 'info').mockImplementation(() => {})
  })

  test('la primera lectura: la tarjeta en el lugar del panel, y ninguna oferta se abre sola', async () => {
    await abrirLeer()
    await leerYParar()
    expect(screen.getByTestId('tarjeta-cierre')).toBeTruthy()
    expect(screen.getByTestId('lugar-cierre')).toBeTruthy()
    // El panel de antes de leer no se dibuja mientras está la tarjeta: la tarjeta va sola.
    expect(screen.queryByTestId('dock-listo')).toBeNull()
    expect(screen.getByTestId('teleprompter-view-container').getAttribute('data-cierre')).toBe('si')
    // Ninguna oferta al terminar la toma, ni la inicial.
    expect(espias.oferta).not.toHaveBeenCalled()
    expect(espias.inicial).not.toHaveBeenCalled()
    expect(espias.evento).toHaveBeenCalledWith('cierre_accion', { tipo: 'lectura', accion: 'vista' })
    // «Prueba Sigo+ 7 días gratis» abre la oferta solo al tocarlo, con su lugar.
    await act(async () => { fireEvent.click(screen.getByTestId('btn-cierre-probar')) })
    expect(espias.oferta).toHaveBeenCalledWith('cierre')
    expect(espias.evento).toHaveBeenCalledWith('cierre_accion', { tipo: 'lectura', accion: 'probar' })
    expect(screen.queryByTestId('tarjeta-cierre')).toBeNull()
    expect(screen.getByTestId('dock-listo')).toBeTruthy()
  }, 30_000)

  test('la segunda lectura: solo la línea, sin tarjeta y sin oferta', async () => {
    await abrirLeer()
    await leerYParar()
    fireEvent.click(screen.getByTestId('btn-cerrar-cierre'))
    await esperar(50)
    await leerYParar()
    expect(screen.queryByTestId('tarjeta-cierre')).toBeNull()
    expect(screen.getByTestId('linea-cierre').textContent).toMatch(/Leíste \d+:\d\d/)
    expect(espias.oferta).not.toHaveBeenCalled()
    expect(espias.inicial).not.toHaveBeenCalled()
  }, 40_000)

  test('quien ya usó Sigo -una toma guardada de antes- no ve «Tu primera lectura»', async () => {
    localStorage.setItem('sigo_toma_hecha', '1')
    await abrirLeer()
    await leerYParar()
    expect(screen.queryByTestId('tarjeta-cierre')).toBeNull()
    expect(screen.getByTestId('linea-cierre')).toBeTruthy()
    expect(espias.oferta).not.toHaveBeenCalled()
    expect(espias.inicial).not.toHaveBeenCalled()
  }, 30_000)
})
