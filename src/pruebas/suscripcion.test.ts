// -orden 1, los cimientos del cobro, 26-10-2026- Solo lógica, con RevenueCat, Capacitor y la cuenta
// simulados. Nada de posiciones ni de orden en la pantalla.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const sim = vi.hoisted(() => ({
  nativo: true,
  plugin: true,
  cuenta: { tipo: 'sinSesion' } as { tipo: string },
  uid: 'uid-123' as string | null,
  oyenteCuenta: null as null | (() => void),
  oyenteRC: null as null | ((info: any) => void),
  anonimo: false,
  configure: vi.fn(),
  getCustomerInfo: vi.fn(),
  addCustomerInfoUpdateListener: vi.fn(),
  removeCustomerInfoUpdateListener: vi.fn(),
  logIn: vi.fn(),
  logOut: vi.fn(),
  isAnonymous: vi.fn(),
  // -Sigo+ para siempre, 25-12-2026- Para restaurar una compra para siempre y leer las ofertas.
  restorePurchases: vi.fn(),
  getOfferings: vi.fn(),
  then: vi.fn()
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => sim.nativo,
    isPluginAvailable: (n: string) => sim.plugin && n === 'Purchases'
  }
}))
vi.mock('@revenuecat/purchases-capacitor', () => ({
  Purchases: {
    then: sim.then,
    configure: sim.configure,
    getCustomerInfo: sim.getCustomerInfo,
    addCustomerInfoUpdateListener: sim.addCustomerInfoUpdateListener,
    removeCustomerInfoUpdateListener: sim.removeCustomerInfoUpdateListener,
    logIn: sim.logIn,
    logOut: sim.logOut,
    isAnonymous: sim.isAnonymous,
    restorePurchases: sim.restorePurchases,
    getOfferings: sim.getOfferings
  }
}))
vi.mock('../lib/cuenta', () => ({
  estadoCuenta: () => sim.cuenta,
  suscribirCuenta: (f: () => void) => {
    sim.oyenteCuenta = f
    return () => { sim.oyenteCuenta = null }
  },
  sesionActual: async () => (sim.uid ? { uid: sim.uid, app: {} } : null)
}))

const ID = 'sigo_teleprompter_pro'
// -orden 2- periodType y requestDate van en el derecho / customerInfo.
// -Sigo+ para siempre, 25-12-2026- Con el plan del producto y las suscripciones que se cobran, si se dan. Antes:
// const conDerecho = (vence: string | null, periodType: string | null = null, requestDate: string | null = '2026-10-01T00:00:00Z') => ({
//   entitlements: { active: { [ID]: { identifier: ID, expirationDate: vence, periodType } }, all: {} },
//   requestDate
// })
const conDerecho = (
  vence: string | null,
  periodType: string | null = null,
  requestDate: string | null = '2026-10-01T00:00:00Z',
  extra: { plan?: string | null; activas?: string[] } = {}
) => ({
  entitlements: { active: { [ID]: { identifier: ID, expirationDate: vence, periodType, productPlanIdentifier: extra.plan ?? null } }, all: {} },
  ...(extra.activas ? { activeSubscriptions: extra.activas } : {}),
  requestDate
})
const sinDerecho = (requestDate: string | null = '2026-10-01T00:00:00Z') => ({ entitlements: { active: { otro: { identifier: 'otro', expirationDate: null } }, all: {} }, requestDate })

// Deja correr las promesas encadenadas.
const esperar = () => new Promise((r) => setTimeout(r, 0))

async function cargar() {
  vi.resetModules()
  return import('../lib/suscripcion')
}

beforeEach(() => {
  sim.nativo = true
  sim.plugin = true
  sim.cuenta = { tipo: 'sinSesion' }
  sim.uid = 'uid-123'
  sim.oyenteCuenta = null
  sim.oyenteRC = null
  sim.anonimo = false
  sim.configure.mockReset().mockResolvedValue(undefined)
  sim.getCustomerInfo.mockReset().mockResolvedValue({ customerInfo: sinDerecho() })
  sim.addCustomerInfoUpdateListener.mockReset().mockImplementation(async (f: any) => { sim.oyenteRC = f; return 'oyente-1' })
  sim.removeCustomerInfoUpdateListener.mockReset().mockResolvedValue(undefined)
  sim.logIn.mockReset().mockResolvedValue({ customerInfo: sinDerecho(), created: false })
  sim.logOut.mockReset().mockResolvedValue({ customerInfo: sinDerecho() })
  sim.isAnonymous.mockReset().mockImplementation(async () => ({ isAnonymous: sim.anonimo }))
  sim.then.mockReset().mockImplementation(() => { throw new Error('no se debe asimilar el proxy') })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
})

describe('suscripcion: sin teléfono o sin plugin no corre', () => {
  // El proxy falso falla si Promise intenta asimilarlo como thenable.
  // Antes: se devolvía Purchases directamente desde cargarPlugin.
  it('cargarPlugin resuelve sin asimilar el then del proxy nativo', async () => {
    const s = await cargar()
    expect(await s.asegurarConfigurado()).toBe(true)
    expect(sim.then).not.toHaveBeenCalled()
    expect(sim.configure).toHaveBeenCalledTimes(1)
  })

  it('sin plataforma nativa, configure no se llama y no hay suscripción', async () => {
    sim.nativo = false
    sim.getCustomerInfo.mockResolvedValue({ customerInfo: conDerecho(null) })
    const s = await cargar()
    const parar = s.vigilarSuscripcion()
    await esperar()
    expect(sim.configure).not.toHaveBeenCalled()
    expect(s.tieneSuscripcion()).toBe(false)
    parar()
  })
  it('sin el plugin Purchases, configure no se llama y no hay suscripción', async () => {
    sim.plugin = false
    sim.getCustomerInfo.mockResolvedValue({ customerInfo: conDerecho(null) })
    const s = await cargar()
    const parar = s.vigilarSuscripcion()
    await esperar()
    expect(sim.configure).not.toHaveBeenCalled()
    expect(s.tieneSuscripcion()).toBe(false)
    parar()
  })
})

describe('suscripcion: el estado sale de entitlements.active', () => {
  it('configura una vez con la clave de Play y sin appUserID', async () => {
    const s = await cargar()
    s.vigilarSuscripcion()()
    s.vigilarSuscripcion()
    await esperar()
    expect(sim.configure).toHaveBeenCalledTimes(1)
    expect(sim.configure).toHaveBeenCalledWith({ apiKey: 'goog_PZWFLDXazqFJddcGKimfIslLFOK' })
  })
  it("'sinDatos' mientras no hay respuesta, y cuenta como sin suscripción", async () => {
    sim.getCustomerInfo.mockReturnValue(new Promise(() => {}))
    const s = await cargar()
    s.vigilarSuscripcion()
    await esperar()
    expect(s.estadoSuscripcion()).toEqual({ tipo: 'sinDatos' })
    expect(s.tieneSuscripcion()).toBe(false)
  })
  it("con ID_DERECHO activo, 'conSuscripcion' con su vence", async () => {
    sim.getCustomerInfo.mockResolvedValue({ customerInfo: conDerecho('2026-11-26T00:00:00Z') })
    const s = await cargar()
    s.vigilarSuscripcion()
    await esperar()
    // -Sigo+ para siempre, 25-12-2026- Y el plan -sin plan del producto, 'otro'- y si se cobra. Antes, sin plan ni seCobra.
    expect(s.estadoSuscripcion()).toEqual({ tipo: 'conSuscripcion', vence: '2026-11-26T00:00:00Z', periodo: null, pedidoEn: '2026-10-01T00:00:00Z', plan: 'otro', seCobra: false })
    expect(s.tieneSuscripcion()).toBe(true)
  })
  it("con ID_DERECHO activo y sin expirationDate, vence es null", async () => {
    sim.getCustomerInfo.mockResolvedValue({ customerInfo: conDerecho(null) })
    const s = await cargar()
    s.vigilarSuscripcion()
    await esperar()
    // -Sigo+ para siempre- Sin vencimiento es para siempre. Antes, sin plan ni seCobra.
    expect(s.estadoSuscripcion()).toEqual({ tipo: 'conSuscripcion', vence: null, periodo: null, pedidoEn: '2026-10-01T00:00:00Z', plan: 'para_siempre', seCobra: false })
  })
  // -tres videos sin marca, 25-12-2026- isSandbox del derecho: se guarda si viene; ausente es compra real.
  it('con isSandbox en el derecho, queda en el estado; sin él, no aparece', async () => {
    const info = conDerecho(null, 'TRIAL') as any
    info.entitlements.active[ID].isSandbox = true
    sim.getCustomerInfo.mockResolvedValue({ customerInfo: info })
    const s = await cargar()
    s.vigilarSuscripcion()
    await esperar()
    // -Sigo+ para siempre- Antes, sin plan ni seCobra.
    expect(s.estadoSuscripcion()).toEqual({ tipo: 'conSuscripcion', vence: null, periodo: 'TRIAL', pedidoEn: '2026-10-01T00:00:00Z', isSandbox: true, plan: 'para_siempre', seCobra: false })
  })
  it("sin ID_DERECHO activo, 'sinSuscripcion'", async () => {
    const s = await cargar()
    s.vigilarSuscripcion()
    await esperar()
    expect(s.estadoSuscripcion()).toEqual({ tipo: 'sinSuscripcion' })
    expect(s.tieneSuscripcion()).toBe(false)
  })
})

describe('suscripcion: el oyente de RevenueCat', () => {
  it('actualiza el estado y avisa a los suscritos', async () => {
    const s = await cargar()
    const aviso = vi.fn()
    s.suscribirSuscripcion(aviso)
    s.vigilarSuscripcion()
    await esperar()
    aviso.mockClear()
    sim.oyenteRC!(conDerecho('2027-01-01T00:00:00Z'))
    // -Sigo+ para siempre- Antes, sin plan ni seCobra.
    expect(s.estadoSuscripcion()).toEqual({ tipo: 'conSuscripcion', vence: '2027-01-01T00:00:00Z', periodo: null, pedidoEn: '2026-10-01T00:00:00Z', plan: 'otro', seCobra: false })
    expect(aviso).toHaveBeenCalled()
  })
  it('al dejar de vigilar se quita el oyente', async () => {
    const s = await cargar()
    const parar = s.vigilarSuscripcion()
    await esperar()
    parar()
    await esperar()
    expect(sim.removeCustomerInfoUpdateListener).toHaveBeenCalledWith({ listenerToRemove: 'oyente-1' })
  })
})

describe('suscripcion: la identidad sigue a la cuenta de Google', () => {
  it("'conSesion' llama logIn con el uid", async () => {
    const s = await cargar()
    s.vigilarSuscripcion()
    await esperar()
    sim.cuenta = { tipo: 'conSesion' }
    sim.oyenteCuenta!()
    await esperar()
    expect(sim.logIn).toHaveBeenCalledWith({ appUserID: 'uid-123' })
  })
  it("'sinSesion' llama logOut", async () => {
    sim.cuenta = { tipo: 'conSesion' }
    const s = await cargar()
    s.vigilarSuscripcion()
    await esperar()
    sim.cuenta = { tipo: 'sinSesion' }
    sim.oyenteCuenta!()
    await esperar()
    expect(sim.logOut).toHaveBeenCalled()
  })
  it("el 'sinSesion' con que arranca la cuenta no es una salida: no llama logOut", async () => {
    const s = await cargar()
    s.vigilarSuscripcion()
    await esperar()
    expect(sim.isAnonymous).not.toHaveBeenCalled()
    expect(sim.logOut).not.toHaveBeenCalled()
  })
  it('si isAnonymous dice anónimo, logOut no se llama', async () => {
    sim.cuenta = { tipo: 'conSesion' }
    sim.anonimo = true
    const s = await cargar()
    s.vigilarSuscripcion()
    await esperar()
    sim.cuenta = { tipo: 'sinSesion' }
    sim.oyenteCuenta!()
    await esperar()
    expect(sim.isAnonymous).toHaveBeenCalled()
    expect(sim.logOut).not.toHaveBeenCalled()
  })
})

describe('suscripcion: un error de RevenueCat no rompe nada', () => {
  it('deja el estado como estaba y no lanza', async () => {
    sim.getCustomerInfo.mockResolvedValue({ customerInfo: conDerecho('2026-12-01T00:00:00Z') })
    const s = await cargar()
    s.vigilarSuscripcion()
    await esperar()
    const antes = s.estadoSuscripcion()
    sim.logIn.mockRejectedValue(new Error('sin red'))
    sim.cuenta = { tipo: 'conSesion' }
    expect(() => sim.oyenteCuenta!()).not.toThrow()
    await esperar()
    expect(s.estadoSuscripcion()).toEqual(antes)
    expect(console.warn).toHaveBeenCalledWith('[suscripcion]', expect.anything())
  })
  it('si configure falla, no lanza y el estado queda en sinDatos', async () => {
    sim.configure.mockRejectedValue(new Error('clave mala'))
    const s = await cargar()
    expect(() => s.vigilarSuscripcion()).not.toThrow()
    await esperar()
    expect(s.estadoSuscripcion()).toEqual({ tipo: 'sinDatos' })
    expect(console.warn).toHaveBeenCalledWith('[suscripcion]', expect.anything())
  })
})


describe('suscripcion: prueba por terminar y sin verificar -orden 2-', () => {
  it('pruebaPorTerminar: TRIAL con <=2 dias', async () => {
    const vence = '2026-10-27T12:00:00Z'
    sim.getCustomerInfo.mockResolvedValue({ customerInfo: conDerecho(vence, 'TRIAL', '2026-10-20T00:00:00Z') })
    const s = await cargar()
    s.vigilarSuscripcion()
    await esperar()
    const ahora = Date.parse('2026-10-26T12:00:00Z')
    expect(s.pruebaPorTerminar(ahora)).toEqual({ vence })
    expect(s.pruebaPorTerminar(Date.parse('2026-10-20T12:00:00Z'))).toBeNull()
  })
  it('pruebaPorTerminar: sin TRIAL no sale', async () => {
    sim.getCustomerInfo.mockResolvedValue({ customerInfo: conDerecho('2026-10-27T12:00:00Z', 'NORMAL') })
    const s = await cargar()
    s.vigilarSuscripcion()
    await esperar()
    expect(s.pruebaPorTerminar(Date.parse('2026-10-26T12:00:00Z'))).toBeNull()
  })
  it('suscripcionSinVerificar: >3 dias desde requestDate', async () => {
    // -Sigo+ para siempre, 25-12-2026- Sin vencimiento ahora es para siempre, que no se verifica -abajo-: aquí, una
    // suscripción mensual. Antes: conDerecho(null, 'NORMAL', '2026-10-20T00:00:00Z')
    sim.getCustomerInfo.mockResolvedValue({ customerInfo: conDerecho('2026-11-20T00:00:00Z', 'NORMAL', '2026-10-20T00:00:00Z', { plan: 'mensual', activas: ['suscripcion-de-prueba'] }) })
    const s = await cargar()
    s.vigilarSuscripcion()
    await esperar()
    expect(s.suscripcionSinVerificar(Date.parse('2026-10-24T00:00:01Z'))).toBe(true)
    expect(s.suscripcionSinVerificar(Date.parse('2026-10-22T00:00:00Z'))).toBe(false)
  })
})

// -Sigo+ para siempre, 25-12-2026- Qué compró la persona: el plan del derecho y si además se le cobra una suscripción.
// esParaSiempre decide las pantallas: sin vencimiento y sin ningún cobro vivo. Con las dos cosas, manda la suscripción.
describe('Sigo+ para siempre: el plan y esParaSiempre', () => {
  async function con(info: any) {
    sim.getCustomerInfo.mockResolvedValue({ customerInfo: info })
    const s = await cargar()
    s.vigilarSuscripcion()
    await esperar()
    return s
  }
  const vence = '2027-01-25T00:00:00Z'
  it('sin vencimiento: para siempre', async () => {
    const s = await con(conDerecho(null, 'NORMAL'))
    expect(s.estadoSuscripcion()).toMatchObject({ tipo: 'conSuscripcion', vence: null, plan: 'para_siempre', seCobra: false })
    expect(s.esParaSiempre(s.estadoSuscripcion())).toBe(true)
    expect(s.tieneSuscripcion()).toBe(true)
  })
  it.each(['mensual', 'anual'] as const)('%s: su plan, y no es para siempre', async (plan) => {
    const s = await con(conDerecho(vence, 'NORMAL', undefined, { plan, activas: ['suscripcion-de-prueba'] }))
    expect(s.estadoSuscripcion()).toMatchObject({ plan, seCobra: true })
    expect(s.esParaSiempre(s.estadoSuscripcion())).toBe(false)
    expect(console.warn).not.toHaveBeenCalled()
  })
  it('plan desconocido: otro, dicho en la consola, y no es para siempre', async () => {
    const s = await con(conDerecho(vence, 'NORMAL', undefined, { plan: 'semanal', activas: ['suscripcion-de-prueba'] }))
    expect(s.estadoSuscripcion()).toMatchObject({ plan: 'otro' })
    expect(console.warn).toHaveBeenCalledWith('[suscripcion]', expect.stringContaining('semanal'))
    expect(s.esParaSiempre(s.estadoSuscripcion())).toBe(false)
  })
  it('compra para siempre con una suscripción viva: se ve lo de la suscripción', async () => {
    const s = await con(conDerecho(null, 'NORMAL', undefined, { activas: ['suscripcion-de-prueba'] }))
    expect(s.estadoSuscripcion()).toMatchObject({ vence: null, plan: 'para_siempre', seCobra: true })
    expect(s.esParaSiempre(s.estadoSuscripcion())).toBe(false)
  })
  it('prueba gratis: no es para siempre', async () => {
    const s = await con(conDerecho(vence, 'TRIAL', undefined, { plan: 'mensual', activas: ['suscripcion-de-prueba'] }))
    expect(s.estadoSuscripcion()).toMatchObject({ periodo: 'TRIAL', plan: 'mensual' })
    expect(s.esParaSiempre(s.estadoSuscripcion())).toBe(false)
  })
  it('sin el derecho: no es para siempre', async () => {
    const s = await con(sinDerecho())
    expect(s.estadoSuscripcion()).toEqual({ tipo: 'sinSuscripcion' })
    expect(s.esParaSiempre(s.estadoSuscripcion())).toBe(false)
    expect(s.esParaSiempre({ tipo: 'sinDatos' })).toBe(false)
  })
  it('para siempre nunca pide verificar sin conexión, aunque pasen más de 3 días', async () => {
    const s = await con(conDerecho(null, 'NORMAL', '2026-10-20T00:00:00Z'))
    expect(s.suscripcionSinVerificar(Date.parse('2026-12-24T00:00:00Z'))).toBe(false)
  })
  it('pruebaPorTerminar y ofertaTraePruebaGratis con un plan sin vencimiento y sin defaultOption', async () => {
    const s = await con(conDerecho(null, 'TRIAL'))
    expect(s.pruebaPorTerminar(Date.parse('2026-10-02T00:00:00Z'))).toBeNull()
    sim.getOfferings.mockResolvedValue({ current: { availablePackages: [{ product: { identifier: 'producto-de-prueba' } }, { product: {} }, {}] } })
    expect(await s.ofertaTraePruebaGratis()).toBe(false)
    expect(console.warn).not.toHaveBeenCalled()
  })
  it('restaurar una compra para siempre deja Sigo+ activo', async () => {
    const s = await con(sinDerecho())
    sim.restorePurchases.mockResolvedValue({ customerInfo: conDerecho(null, 'NORMAL') })
    expect(await s.restaurarCompras()).toBe(true)
    expect(s.esParaSiempre(s.estadoSuscripcion())).toBe(true)
  })
})
