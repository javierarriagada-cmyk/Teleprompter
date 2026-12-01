// -orden «Consentimiento en Europa», rama consentimiento-ue, 01-12-2026- El aviso conectado a través de <App>:
// que se abra cuando aplicarConsentimiento lo pide, que cada botón y el atrás lleguen a guardarRespuesta con lo
// que corresponde, y que la fila «Privacidad y anuncios» de Acerca de Sigo lo abra en la segunda capa. Construir
// no es conectar -AGENTS.md-. La decisión misma se prueba en consentimiento.test.ts; lo que se ve no se prueba.
import React from 'react'
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'
import 'fake-indexeddb/auto'

const h = vi.hoisted(() => ({
  mostrarAviso: false,
  guardar: vi.fn(),
  oyentes: {} as Record<string, Array<(d?: unknown) => void>>
}))

vi.mock('../lib/consentimiento', async (importOriginal) => {
  const real = await importOriginal<typeof import('../lib/consentimiento')>()
  return {
    ...real,
    aplicarConsentimiento: async () => ({ mostrarAviso: h.mostrarAviso }),
    guardarRespuesta: h.guardar
  }
})
// El atrás del sistema, por el plugin fingido, como en atrasPredictivo.test.tsx.
vi.mock('../lib/atrasPredictivo', async (importOriginal) => {
  const real = await importOriginal<typeof import('../lib/atrasPredictivo')>()
  const plugin = {
    hayAdondeVolver: async () => {},
    addListener: async (evento: string, cb: (d?: unknown) => void) => {
      ;(h.oyentes[evento] = h.oyentes[evento] || []).push(cb)
      return { remove: async () => {} }
    }
  }
  return { ...real, pluginAtras: () => plugin }
})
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
import { CLAVE_CONSENTIMIENTO, VERSION_AVISO_CONSENTIMIENTO } from '../lib/consentimiento'

const esperar = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })
async function atras() {
  const lista = h.oyentes.confirmado || []
  expect(lista.length).toBeGreaterThan(0)
  await act(async () => { lista[lista.length - 1](); await Promise.resolve() })
}
async function montar() {
  render(<App repoOverride={new RepositorioMemoria()} motor={new MotorFake()} />)
  await esperar(200)
}
const aviso = () => screen.queryByTestId('aviso-consentimiento')
const marcado = (id: string) => screen.getByTestId(id).getAttribute('aria-checked')

describe('el aviso de consentimiento a través de <App>', () => {
  beforeEach(() => {
    localStorage.clear()
    h.mostrarAviso = false
    h.guardar.mockReset().mockResolvedValue(undefined)
    h.oyentes = {}
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => { cleanup(); vi.restoreAllMocks() })

  test('sin pedirlo, no hay aviso ni fila en Acerca de Sigo', async () => {
    await montar()
    expect(aviso()).toBeNull()
    fireEvent.click(screen.getByTestId('btn-menu-superior-biblioteca'))
    fireEvent.click(await screen.findByTestId('fila-acerca-de-sigo'))
    expect(screen.getByTestId('fila-privacidad')).toBeTruthy()
    expect(screen.queryByTestId('fila-privacidad-anuncios')).toBeNull()
  }, 20_000)

  test('pedido: Rechazar guarda todo negado y cierra', async () => {
    h.mostrarAviso = true
    await montar()
    expect(aviso()).toBeTruthy()
    fireEvent.click(screen.getByTestId('btn-consentimiento-rechazar'))
    expect(h.guardar).toHaveBeenCalledWith(false, false)
    expect(aviso()).toBeNull()
  }, 20_000)

  test('pedido: Aceptar concede las dos', async () => {
    h.mostrarAviso = true
    await montar()
    fireEvent.click(screen.getByTestId('btn-consentimiento-aceptar'))
    expect(h.guardar).toHaveBeenCalledWith(true, true)
  }, 20_000)

  test('pedido: el atrás la primera vez cuenta como Rechazar', async () => {
    h.mostrarAviso = true
    await montar()
    await atras()
    expect(h.guardar).toHaveBeenCalledTimes(1)
    expect(h.guardar).toHaveBeenCalledWith(false, false)
    expect(aviso()).toBeNull()
  }, 20_000)

  test('pedido: Elegir parte con los interruptores apagados y Guardar manda lo elegido', async () => {
    h.mostrarAviso = true
    await montar()
    fireEvent.click(screen.getByTestId('btn-consentimiento-elegir'))
    expect(marcado('interruptor-consentimiento-medir')).toBe('false')
    expect(marcado('interruptor-consentimiento-anuncios')).toBe('false')
    fireEvent.click(screen.getByTestId('interruptor-consentimiento-medir'))
    fireEvent.click(screen.getByTestId('btn-consentimiento-guardar'))
    expect(h.guardar).toHaveBeenCalledWith(true, false)
  }, 20_000)

  test('desde Ajustes: la fila abre la segunda capa como quedó la respuesta, y el atrás cierra sin cambios', async () => {
    localStorage.setItem(CLAVE_CONSENTIMIENTO, JSON.stringify({ medir: true, anuncios: false, fecha: '2026-12-01T13:00:00.000Z', version: VERSION_AVISO_CONSENTIMIENTO }))
    await montar()
    expect(aviso()).toBeNull()
    fireEvent.click(screen.getByTestId('btn-menu-superior-biblioteca'))
    fireEvent.click(await screen.findByTestId('fila-acerca-de-sigo'))
    fireEvent.click(screen.getByTestId('fila-privacidad-anuncios'))
    expect(aviso()).toBeTruthy()
    expect(marcado('interruptor-consentimiento-medir')).toBe('true')
    expect(marcado('interruptor-consentimiento-anuncios')).toBe('false')
    await atras()
    expect(aviso()).toBeNull()
    expect(h.guardar).not.toHaveBeenCalled()
  }, 20_000)
})
