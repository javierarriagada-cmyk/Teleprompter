// -orden «Sigo mide su embudo», 30-11-2026- Los eventos de la oferta -oferta.ts- con la bienvenida de verdad
// -bienvenidaSigoMas.ts, anunciarCompra- y Analytics fingido. prueba_iniciada o compra_hecha salen solo cuando
// anunciarCompra confirma el derecho activo; una restauración, un cierre o una compra sin derecho no cuentan.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

type Estado =
  | { tipo: 'sinSuscripcion' }
  | { tipo: 'conSuscripcion'; vence: string | null; periodo: string | null; pedidoEn: string | null }

const sim = vi.hoisted(() => ({
  estado: { tipo: 'sinSuscripcion' } as any,
  oyentes: new Set<() => void>(),
  // Lo que deja la compra en el estado de RevenueCat al volver de la oferta; null: el derecho no llega.
  derechoTrasCompra: null as string | null,
  presentPaywall: vi.fn(),
  logEvent: vi.fn()
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => true,
    isPluginAvailable: (n: string) => n === 'RevenueCatUI' || n === 'FirebaseAnalytics'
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
  // -Sigo+ para siempre, 25-12-2026- La bienvenida lo pregunta; la misma regla de suscripcion.ts.
  esParaSiempre: (e: any) => e.tipo === 'conSuscripcion' && !e.vence && e.seCobra !== true,
  estadoSuscripcion: () => sim.estado,
  suscribirSuscripcion: (f: () => void) => { sim.oyentes.add(f); return () => sim.oyentes.delete(f) },
  asegurarConfigurado: async () => true,
  sincronizarLocaleUiPurchases: async () => {}
}))

function fijar(e: Estado) {
  sim.estado = e
  sim.oyentes.forEach((f) => f())
}

async function cargar() {
  vi.resetModules()
  return import('../lib/oferta')
}
const nombres = () => sim.logEvent.mock.calls.map((c) => c[0].name)
const soltar = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  localStorage.clear()
  sim.estado = { tipo: 'sinSuscripcion' }
  sim.oyentes.clear()
  sim.derechoTrasCompra = null
  sim.logEvent.mockReset().mockResolvedValue(undefined)
  sim.presentPaywall.mockReset()
  vi.spyOn(console, 'info').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

// La oferta devuelve «result»; con PURCHASED y un periodo, el derecho llega un poco después, como RevenueCat.
function oferta(result: string) {
  sim.presentPaywall.mockImplementation(async () => {
    if (sim.derechoTrasCompra) {
      const periodo = sim.derechoTrasCompra
      setTimeout(() => fijar({ tipo: 'conSuscripcion', vence: '2026-12-07T00:00:00Z', periodo, pedidoEn: null }), 5)
    }
    return { result }
  })
}

describe('los eventos de la oferta', () => {
  it('oferta_vista sale con la oferta abierta, sin esperar su resultado; oferta_resultado, apenas vuelve', async () => {
    // La oferta queda abierta: oferta_vista ya salió y oferta_resultado todavía no. registrar va sin await -la
    // oferta no espera a la analítica-, así que no se mira el orden de logEvent contra presentPaywall.
    let cerrar!: (r: { result: string }) => void
    sim.presentPaywall.mockImplementation(() => new Promise((r) => { cerrar = r }))
    const o = await cargar()
    const promesa = o.abrirOferta('limiteGrabacion')
    await vi.waitFor(() => expect(nombres()).toContain('oferta_vista'))
    expect(sim.presentPaywall).toHaveBeenCalledTimes(1)
    expect(nombres()).not.toContain('oferta_resultado')
    cerrar({ result: 'CANCELLED' })
    expect(await promesa).toBe(true)
    await vi.waitFor(() => expect(nombres()).toContain('oferta_resultado'))
    expect(sim.logEvent).toHaveBeenCalledWith({ name: 'oferta_vista', params: { lugar: 'limiteGrabacion' } })
    expect(sim.logEvent).toHaveBeenCalledWith({ name: 'oferta_resultado', params: { lugar: 'limiteGrabacion', resultado: 'CANCELLED' } })
  })

  it('prueba_iniciada sale con TRIAL', async () => {
    sim.derechoTrasCompra = 'TRIAL'
    oferta('PURCHASED')
    const o = await cargar()
    await o.abrirOferta('antesDeLeer')
    await vi.waitFor(() => expect(nombres()).toContain('prueba_iniciada'))
    expect(sim.logEvent).toHaveBeenCalledWith({ name: 'prueba_iniciada', params: { lugar: 'antesDeLeer' } })
    expect(nombres()).not.toContain('compra_hecha')
  })

  it('compra_hecha sale sin TRIAL', async () => {
    sim.derechoTrasCompra = 'NORMAL'
    oferta('PURCHASED')
    const o = await cargar()
    await o.abrirOferta('marca')
    await vi.waitFor(() => expect(nombres()).toContain('compra_hecha'))
    // -Sigo+ para siempre, 25-12-2026- Y el plan del estado: este estado fingido no trae plan, así que 'otro'. Antes:
    // expect(sim.logEvent).toHaveBeenCalledWith({ name: 'compra_hecha', params: { lugar: 'marca' } })
    expect(sim.logEvent).toHaveBeenCalledWith({ name: 'compra_hecha', params: { lugar: 'marca', plan: 'otro' } })
    expect(nombres()).not.toContain('prueba_iniciada')
  })

  it('con RESTORED o CANCELLED, ninguno de los dos, aunque haya derecho', async () => {
    for (const result of ['RESTORED', 'CANCELLED']) {
      sim.estado = { tipo: 'sinSuscripcion' }
      sim.derechoTrasCompra = 'NORMAL'
      oferta(result)
      const o = await cargar()
      await o.abrirOferta('ajustes')
      await new Promise((r) => setTimeout(r, 30))
    }
    expect(nombres()).not.toContain('prueba_iniciada')
    expect(nombres()).not.toContain('compra_hecha')
    expect(nombres().filter((n) => n === 'oferta_resultado')).toHaveLength(2)
  })

  it('PURCHASED sin derecho a tiempo: ninguno de los dos', async () => {
    vi.useFakeTimers()
    oferta('PURCHASED')
    const o = await cargar()
    await o.abrirOferta('inicial')
    await vi.advanceTimersByTimeAsync(10_001)
    expect(nombres()).toContain('oferta_resultado')
    expect(nombres()).not.toContain('prueba_iniciada')
    expect(nombres()).not.toContain('compra_hecha')
  })

  it('un fallo del plugin de Analytics no frena abrirOferta', async () => {
    sim.logEvent.mockRejectedValue(new Error('Analytics caído'))
    sim.derechoTrasCompra = 'TRIAL'
    oferta('PURCHASED')
    const o = await cargar()
    expect(await o.abrirOferta('ajustes')).toBe(true)
    expect(sim.presentPaywall).toHaveBeenCalledTimes(1)
    await new Promise((r) => setTimeout(r, 30))
    expect(console.warn).toHaveBeenCalledWith('[analitica]', expect.any(String), expect.any(Error))
  })
})
