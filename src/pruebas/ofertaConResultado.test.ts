// -tres videos sin marca, 25-12-2026- abrirOfertaConResultado -oferta.ts-: cómo volvió la oferta -activo, cerrada,
// fallo o por confirmar-, para la pregunta antes de guardar el cuarto video. abrirOferta responde lo de hoy, al tiro.
// Y una compra de prueba -isSandbox- no se mide como prueba iniciada ni como compra. Con la bienvenida de verdad
// -bienvenidaSigoMas.ts- y Analytics fingido, como analiticaOferta.test.ts.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const sim = vi.hoisted(() => ({
  estado: { tipo: 'sinSuscripcion' } as any,
  oyentes: new Set<() => void>(),
  // Lo que deja la compra en el estado de RevenueCat al volver de la oferta; null: el derecho no llega.
  derechoTrasCompra: null as null | { periodo: string; isSandbox?: boolean },
  plugin: true,
  configurado: true,
  presentPaywall: vi.fn(),
  logEvent: vi.fn()
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => true,
    isPluginAvailable: (n: string) => (n === 'RevenueCatUI' ? sim.plugin : n === 'FirebaseAnalytics')
  }
}))
vi.mock('@revenuecat/purchases-capacitor-ui', () => ({
  RevenueCatUI: { presentPaywall: sim.presentPaywall, presentCustomerCenter: vi.fn() }
}))
vi.mock('@capacitor-firebase/analytics', () => ({
  FirebaseAnalytics: { logEvent: sim.logEvent, getAppInstanceId: vi.fn().mockResolvedValue({}) }
}))
vi.mock('../lib/suscripcion', () => ({
  tieneSuscripcion: () => sim.estado.tipo === 'conSuscripcion',
  estadoSuscripcion: () => sim.estado,
  suscribirSuscripcion: (f: () => void) => { sim.oyentes.add(f); return () => sim.oyentes.delete(f) },
  asegurarConfigurado: async () => sim.configurado,
  sincronizarLocaleUiPurchases: async () => {}
}))

function fijar(e: any) {
  sim.estado = e
  sim.oyentes.forEach((f) => f())
}
async function cargar() {
  vi.resetModules()
  return import('../lib/oferta')
}
const nombres = () => sim.logEvent.mock.calls.map((c) => c[0].name)

// La oferta devuelve «result»; con un derecho, llega un poco después, como RevenueCat.
function oferta(result: string) {
  sim.presentPaywall.mockImplementation(async () => {
    const d = sim.derechoTrasCompra
    if (d) setTimeout(() => fijar({ tipo: 'conSuscripcion', vence: null, periodo: d.periodo, pedidoEn: null, ...(d.isSandbox !== undefined ? { isSandbox: d.isSandbox } : {}) }), 5)
    return { result }
  })
}

beforeEach(() => {
  localStorage.clear()
  sim.estado = { tipo: 'sinSuscripcion' }
  sim.oyentes.clear()
  sim.derechoTrasCompra = null
  sim.plugin = true
  sim.configurado = true
  sim.logEvent.mockReset().mockResolvedValue(undefined)
  sim.presentPaywall.mockReset()
  vi.spyOn(console, 'info').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('abrirOfertaConResultado', () => {
  it('activo: PURCHASED con el derecho dentro del plazo', async () => {
    sim.derechoTrasCompra = { periodo: 'TRIAL' }
    oferta('PURCHASED')
    const o = await cargar()
    expect(await o.abrirOfertaConResultado('guardarMarca')).toBe('activo')
  })

  it('activo: RESTORED con el derecho dentro del plazo, sin bienvenida', async () => {
    sim.derechoTrasCompra = { periodo: 'NORMAL' }
    oferta('RESTORED')
    const o = await cargar()
    expect(await o.abrirOfertaConResultado('guardarMarca')).toBe('activo')
    const b = await import('../lib/bienvenidaSigoMas')
    expect(b.estadoBienvenidaSigoMas()).toBeNull()
  })

  it('activo: con el derecho ya activo al volver, sea cual sea el resultado', async () => {
    sim.presentPaywall.mockImplementation(async () => {
      sim.estado = { tipo: 'conSuscripcion', vence: null, periodo: 'NORMAL', pedidoEn: null }
      return { result: 'CANCELLED' }
    })
    const o = await cargar()
    expect(await o.abrirOfertaConResultado('guardarMarca')).toBe('activo')
  })

  it('por confirmar: PURCHASED o RESTORED sin el derecho en el plazo', async () => {
    vi.useFakeTimers()
    for (const result of ['PURCHASED', 'RESTORED']) {
      oferta(result)
      const o = await cargar()
      const promesa = o.abrirOfertaConResultado('guardarMarca')
      await vi.advanceTimersByTimeAsync(10_001)
      expect(await promesa).toBe('porConfirmar')
    }
  })

  it('cerrada: CANCELLED', async () => {
    oferta('CANCELLED')
    const o = await cargar()
    expect(await o.abrirOfertaConResultado('guardarMarca')).toBe('cerrada')
  })

  it('fallo: ERROR, NOT_PRESENTED, sin plugin, sin configurar o una excepción, cada uno con su aviso', async () => {
    for (const result of ['ERROR', 'NOT_PRESENTED']) {
      oferta(result)
      const o = await cargar()
      expect(await o.abrirOfertaConResultado('guardarMarca')).toBe('fallo')
    }
    sim.plugin = false
    expect(await (await cargar()).abrirOfertaConResultado('guardarMarca')).toBe('fallo')
    sim.plugin = true
    sim.configurado = false
    expect(await (await cargar()).abrirOfertaConResultado('guardarMarca')).toBe('fallo')
    sim.configurado = true
    sim.presentPaywall.mockRejectedValue(new Error('se cayó'))
    expect(await (await cargar()).abrirOfertaConResultado('guardarMarca')).toBe('fallo')
    expect((console.warn as any).mock.calls.filter((c: any[]) => c[0] === '[oferta]').length).toBeGreaterThanOrEqual(5)
  })

  it('los eventos de la oferta salen una sola vez, como con abrirOferta', async () => {
    sim.derechoTrasCompra = { periodo: 'TRIAL' }
    oferta('PURCHASED')
    const o = await cargar()
    await o.abrirOfertaConResultado('guardarMarca')
    await vi.waitFor(() => expect(nombres()).toContain('prueba_iniciada'))
    expect(nombres().filter((n) => n === 'oferta_vista')).toHaveLength(1)
    expect(nombres().filter((n) => n === 'oferta_resultado')).toHaveLength(1)
    expect(nombres().filter((n) => n === 'prueba_iniciada')).toHaveLength(1)
  })
})

describe('abrirOferta responde lo de hoy', () => {
  it('true apenas vuelve la oferta, aunque sea ERROR o CANCELLED, y sin esperar el derecho', async () => {
    for (const result of ['ERROR', 'CANCELLED', 'PURCHASED']) {
      oferta(result)
      const o = await cargar()
      expect(await o.abrirOferta('ajustes')).toBe(true)
    }
  })
  it('false con suscripción previa, sin configurar, sin plugin o con una excepción', async () => {
    sim.estado = { tipo: 'conSuscripcion', vence: null, periodo: 'NORMAL', pedidoEn: null }
    expect(await (await cargar()).abrirOferta('ajustes')).toBe(false)
    sim.estado = { tipo: 'sinSuscripcion' }
    sim.configurado = false
    expect(await (await cargar()).abrirOferta('ajustes')).toBe(false)
    sim.configurado = true
    sim.plugin = false
    expect(await (await cargar()).abrirOferta('ajustes')).toBe(false)
    sim.plugin = true
    sim.presentPaywall.mockRejectedValue(new Error('se cayó'))
    expect(await (await cargar()).abrirOferta('ajustes')).toBe(false)
  })
})

describe('una compra de prueba no se mide como venta', () => {
  it('con isSandbox true no salen prueba_iniciada ni compra_hecha, y queda dicho en la consola', async () => {
    for (const periodo of ['TRIAL', 'NORMAL']) {
      sim.estado = { tipo: 'sinSuscripcion' }
      sim.derechoTrasCompra = { periodo, isSandbox: true }
      oferta('PURCHASED')
      const o = await cargar()
      await o.abrirOferta('guardarMarca')
      await new Promise((r) => setTimeout(r, 30))
    }
    expect(nombres()).not.toContain('prueba_iniciada')
    expect(nombres()).not.toContain('compra_hecha')
    expect(console.info).toHaveBeenCalledWith('[oferta]', expect.stringContaining('isSandbox'))
  })
  it('con isSandbox false o ausente, sí', async () => {
    sim.derechoTrasCompra = { periodo: 'NORMAL', isSandbox: false }
    oferta('PURCHASED')
    await (await cargar()).abrirOferta('marca')
    await vi.waitFor(() => expect(nombres()).toContain('compra_hecha'))
    sim.estado = { tipo: 'sinSuscripcion' }
    sim.derechoTrasCompra = { periodo: 'TRIAL' }
    oferta('PURCHASED')
    await (await cargar()).abrirOferta('marca')
    await vi.waitFor(() => expect(nombres()).toContain('prueba_iniciada'))
  })
})
