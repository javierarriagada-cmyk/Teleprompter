// ORDEN G7, PARTE 1 -10-12-2026-: cartel_prueba por la única puerta -lib/analitica.ts-, con el plugin fingido como en
// analitica.test.ts. Lo que se mira es qué llega a logEvent: 'visto' una sola vez por instalación y nada con una
// acción inválida.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const sim = vi.hoisted(() => ({ logEvent: vi.fn() }))
vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => true,
    isPluginAvailable: (n: string) => n === 'FirebaseAnalytics'
  }
}))
vi.mock('@capacitor-firebase/analytics', () => ({
  FirebaseAnalytics: { logEvent: sim.logEvent, getAppInstanceId: vi.fn() }
}))

async function cargar() {
  vi.resetModules()
  return import('../lib/analitica')
}
const soltar = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  localStorage.clear()
  sim.logEvent.mockReset().mockResolvedValue(undefined)
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => { vi.restoreAllMocks() })

describe('G7: cartel_prueba en Analytics', () => {
  it("'visto' sale una sola vez por instalación", async () => {
    const a = await cargar()
    a.registrarCartelVisto()
    a.registrarCartelVisto()
    await soltar()
    const b = await cargar()
    b.registrarCartelVisto()
    await soltar()
    expect(sim.logEvent.mock.calls.map((c) => c[0])).toEqual([{ name: 'cartel_prueba', params: { accion: 'visto' } }])
  })

  it('probar y cerrar salen tal cual; una acción inválida no se manda', async () => {
    const a = await cargar()
    await a.registrar('cartel_prueba', { accion: 'probar' })
    await a.registrar('cartel_prueba', { accion: 'cerrar' })
    await a.registrar('cartel_prueba', { accion: 'otra' as any })
    await a.registrar('oferta_vista', { lugar: 'cartelPortada' })
    expect(sim.logEvent.mock.calls.map((c) => c[0])).toEqual([
      { name: 'cartel_prueba', params: { accion: 'probar' } },
      { name: 'cartel_prueba', params: { accion: 'cerrar' } },
      { name: 'oferta_vista', params: { lugar: 'cartelPortada' } }
    ])
  })
})
