// -orden «Sigo mide su embudo», 30-11-2026- suscripcion.ts le pasa a RevenueCat el ID de instancia de Firebase
// -setFirebaseAppInstanceID- después de que configure termina bien, una vez por arranque, sin frenarla. Lógica
// sola, con RevenueCat y Analytics fingidos.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const sim = vi.hoisted(() => ({
  orden: [] as string[],
  configure: vi.fn(),
  setFirebaseAppInstanceID: vi.fn(),
  getAppInstanceId: vi.fn()
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => true,
    isPluginAvailable: (n: string) => n === 'Purchases' || n === 'FirebaseAnalytics'
  }
}))
vi.mock('@revenuecat/purchases-capacitor', () => ({
  Purchases: {
    configure: sim.configure,
    setFirebaseAppInstanceID: sim.setFirebaseAppInstanceID
  }
}))
vi.mock('@capacitor-firebase/analytics', () => ({
  FirebaseAnalytics: { logEvent: vi.fn(), getAppInstanceId: sim.getAppInstanceId }
}))
vi.mock('../lib/cuenta', () => ({
  estadoCuenta: () => ({ tipo: 'sinSesion' }),
  suscribirCuenta: () => () => {},
  sesionActual: async () => null
}))

async function cargar() {
  vi.resetModules()
  return import('../lib/suscripcion')
}
const esperar = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  sim.orden = []
  sim.configure.mockReset().mockImplementation(async () => { sim.orden.push('configure') })
  sim.setFirebaseAppInstanceID.mockReset().mockImplementation(async () => { sim.orden.push('setFirebaseAppInstanceID') })
  sim.getAppInstanceId.mockReset().mockResolvedValue({ appInstanceId: 'id-instancia-1' })
  vi.spyOn(console, 'info').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => { vi.restoreAllMocks() })

describe('el ID de Firebase para RevenueCat', () => {
  it('setFirebaseAppInstanceID va después de configure, con el id, una vez por arranque', async () => {
    const s = await cargar()
    expect(await s.asegurarConfigurado()).toBe(true)
    expect(await s.asegurarConfigurado()).toBe(true)
    await vi.waitFor(() => expect(sim.setFirebaseAppInstanceID).toHaveBeenCalled())
    await esperar()
    expect(sim.orden).toEqual(['configure', 'setFirebaseAppInstanceID'])
    expect(sim.setFirebaseAppInstanceID).toHaveBeenCalledTimes(1)
    expect(sim.setFirebaseAppInstanceID).toHaveBeenCalledWith({ firebaseAppInstanceID: 'id-instancia-1' })
  })

  it('sin id, setFirebaseAppInstanceID no se llama y queda el aviso', async () => {
    sim.getAppInstanceId.mockResolvedValue({})
    const s = await cargar()
    expect(await s.asegurarConfigurado()).toBe(true)
    await vi.waitFor(() => expect(console.warn).toHaveBeenCalledWith('[suscripcion]', expect.stringContaining('sin ID de instancia')))
    expect(sim.setFirebaseAppInstanceID).not.toHaveBeenCalled()
  })

  it('si configure falla, no se pide el id', async () => {
    sim.configure.mockRejectedValue(new Error('sin red'))
    const s = await cargar()
    expect(await s.asegurarConfigurado()).toBe(false)
    await esperar()
    expect(sim.getAppInstanceId).not.toHaveBeenCalled()
    expect(sim.setFirebaseAppInstanceID).not.toHaveBeenCalled()
  })

  it('un fallo del plugin de Analytics no frena la configuración de RevenueCat', async () => {
    // Analytics no responde nunca: configurar no lo espera.
    sim.getAppInstanceId.mockImplementation(() => new Promise(() => {}))
    const s = await cargar()
    expect(await s.asegurarConfigurado()).toBe(true)
    // Y si responde con un error, tampoco lanza.
    sim.getAppInstanceId.mockRejectedValue(new Error('Analytics caído'))
    const s2 = await cargar()
    expect(await s2.asegurarConfigurado()).toBe(true)
    await vi.waitFor(() => expect(console.warn).toHaveBeenCalledWith('[analitica]', 'getAppInstanceId:', expect.any(Error)))
    expect(sim.setFirebaseAppInstanceID).not.toHaveBeenCalled()
  })

  it('si setFirebaseAppInstanceID falla, queda el aviso y la suscripción sigue configurada', async () => {
    sim.setFirebaseAppInstanceID.mockRejectedValue(new Error('RevenueCat sin configurar'))
    const s = await cargar()
    expect(await s.asegurarConfigurado()).toBe(true)
    await vi.waitFor(() => expect(console.warn).toHaveBeenCalledWith('[suscripcion]', 'setFirebaseAppInstanceID:', expect.any(Error)))
    expect(await s.asegurarConfigurado()).toBe(true)
  })
})
