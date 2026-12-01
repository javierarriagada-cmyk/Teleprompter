// -orden «Consentimiento en Europa», 01-12-2026- suscripcion.ts le pasa a RevenueCat el ID de instancia de Firebase
// -setFirebaseAppInstanceID- según «Medir» -ANALYTICS_STORAGE-: concedido, el ID, después de configure y una vez por
// sesión; negado o retirado, null. configure ya no lo manda solo y nunca lo espera. Lógica sola, con RevenueCat y
// Analytics fingidos.
// Antes -orden «Sigo mide su embudo», 30-11-2026-: «suscripcion.ts le pasa a RevenueCat el ID de instancia de
// Firebase -setFirebaseAppInstanceID- después de que configure termina bien, una vez por arranque, sin frenarla.»
// Las pruebas de entonces llamaban solo a asegurarConfigurado y esperaban el ID; con el consentimiento, el ID
// depende de lo que se concedió y lo pide pasarIdFirebaseSegunMedir.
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

describe('el ID de Firebase para RevenueCat, según «Medir»', () => {
  it('configure solo ya no manda el ID', async () => {
    const s = await cargar()
    expect(await s.asegurarConfigurado()).toBe(true)
    await esperar()
    expect(sim.getAppInstanceId).not.toHaveBeenCalled()
    expect(sim.setFirebaseAppInstanceID).not.toHaveBeenCalled()
  })

  it('con «Medir» concedido, setFirebaseAppInstanceID va después de configure, con el id, una vez por sesión', async () => {
    const s = await cargar()
    await s.pasarIdFirebaseSegunMedir(true)
    await s.pasarIdFirebaseSegunMedir(true)
    expect(sim.orden).toEqual(['configure', 'setFirebaseAppInstanceID'])
    expect(sim.setFirebaseAppInstanceID).toHaveBeenCalledTimes(1)
    expect(sim.setFirebaseAppInstanceID).toHaveBeenCalledWith({ firebaseAppInstanceID: 'id-instancia-1' })
  })

  it('con «Medir» negado o retirado, se manda null una vez y nunca el id', async () => {
    const s = await cargar()
    await s.pasarIdFirebaseSegunMedir(false)
    await s.pasarIdFirebaseSegunMedir(false)
    expect(sim.getAppInstanceId).not.toHaveBeenCalled()
    expect(sim.setFirebaseAppInstanceID).toHaveBeenCalledTimes(1)
    expect(sim.setFirebaseAppInstanceID).toHaveBeenCalledWith({ firebaseAppInstanceID: null })
  })

  it('aceptar y después retirar: primero el id y después null', async () => {
    const s = await cargar()
    await s.pasarIdFirebaseSegunMedir(true)
    await s.pasarIdFirebaseSegunMedir(false)
    expect(sim.setFirebaseAppInstanceID.mock.calls).toEqual([[{ firebaseAppInstanceID: 'id-instancia-1' }], [{ firebaseAppInstanceID: null }]])
  })

  it('sin id, setFirebaseAppInstanceID no se llama, queda el aviso y la próxima vez se vuelve a pedir', async () => {
    sim.getAppInstanceId.mockResolvedValueOnce({})
    const s = await cargar()
    await s.pasarIdFirebaseSegunMedir(true)
    expect(console.warn).toHaveBeenCalledWith('[suscripcion]', expect.stringContaining('sin ID de instancia'))
    expect(sim.setFirebaseAppInstanceID).not.toHaveBeenCalled()
    await s.pasarIdFirebaseSegunMedir(true)
    expect(sim.setFirebaseAppInstanceID).toHaveBeenCalledWith({ firebaseAppInstanceID: 'id-instancia-1' })
  })

  it('si configure falla, no se pide el id', async () => {
    sim.configure.mockRejectedValue(new Error('sin red'))
    const s = await cargar()
    await s.pasarIdFirebaseSegunMedir(true)
    expect(await s.asegurarConfigurado()).toBe(false)
    expect(sim.getAppInstanceId).not.toHaveBeenCalled()
    expect(sim.setFirebaseAppInstanceID).not.toHaveBeenCalled()
  })

  it('un fallo del plugin de Analytics no frena la configuración de RevenueCat', async () => {
    // Analytics no responde nunca: configurar no lo espera.
    sim.getAppInstanceId.mockImplementation(() => new Promise(() => {}))
    const s = await cargar()
    void s.pasarIdFirebaseSegunMedir(true)
    expect(await s.asegurarConfigurado()).toBe(true)
    // Y si responde con un error, tampoco lanza.
    sim.getAppInstanceId.mockRejectedValue(new Error('Analytics caído'))
    const s2 = await cargar()
    await s2.pasarIdFirebaseSegunMedir(true)
    expect(await s2.asegurarConfigurado()).toBe(true)
    expect(console.warn).toHaveBeenCalledWith('[analitica]', 'getAppInstanceId:', expect.any(Error))
    expect(sim.setFirebaseAppInstanceID).not.toHaveBeenCalled()
  })

  it('si setFirebaseAppInstanceID falla, queda el aviso y la suscripción sigue configurada', async () => {
    sim.setFirebaseAppInstanceID.mockRejectedValue(new Error('RevenueCat sin configurar'))
    const s = await cargar()
    await s.pasarIdFirebaseSegunMedir(true)
    expect(console.warn).toHaveBeenCalledWith('[suscripcion]', 'setFirebaseAppInstanceID:', expect.any(Error))
    expect(await s.asegurarConfigurado()).toBe(true)
  })
})
