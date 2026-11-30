// -orden «Sigo mide su embudo», 30-11-2026- lib/analitica.ts: la única puerta a Firebase Analytics. Lógica sola:
// el plugin está fingido. Lo que se mira es qué llega a logEvent -nombre y parámetros- y qué no llega nunca.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const sim = vi.hoisted(() => ({
  nativo: true,
  plugin: true,
  logEvent: vi.fn(),
  getAppInstanceId: vi.fn()
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => sim.nativo,
    isPluginAvailable: (n: string) => sim.plugin && n === 'FirebaseAnalytics'
  }
}))
vi.mock('@capacitor-firebase/analytics', () => ({
  FirebaseAnalytics: {
    logEvent: sim.logEvent,
    getAppInstanceId: sim.getAppInstanceId
  }
}))

async function cargar() {
  vi.resetModules()
  return import('../lib/analitica')
}
// registrar va sin await desde las funciones de App: se deja correr la cola de promesas.
const soltar = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  localStorage.clear()
  sim.nativo = true
  sim.plugin = true
  sim.logEvent.mockReset().mockResolvedValue(undefined)
  sim.getAppInstanceId.mockReset().mockResolvedValue({ appInstanceId: 'id-instancia-1' })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => { vi.restoreAllMocks() })

describe('analitica: en la web y sin el plugin no hace nada', () => {
  it('en la web, registrar e idInstancia no hacen nada y no lanzan', async () => {
    sim.nativo = false
    const a = await cargar()
    await expect(a.registrar('oferta_vista', { lugar: 'ajustes' })).resolves.toBeUndefined()
    await expect(a.idInstancia()).resolves.toBeNull()
    expect(sim.logEvent).not.toHaveBeenCalled()
    expect(sim.getAppInstanceId).not.toHaveBeenCalled()
    // No es un fallo: en la web no se mide, sin aviso.
    expect(console.warn).not.toHaveBeenCalled()
  })

  it('sin el plugin, registrar e idInstancia no hacen nada y no lanzan', async () => {
    sim.plugin = false
    const a = await cargar()
    await expect(a.registrar('compra_hecha', { lugar: 'marca' })).resolves.toBeUndefined()
    await expect(a.idInstancia()).resolves.toBeNull()
    expect(sim.logEvent).not.toHaveBeenCalled()
  })

  it('si el plugin falla, registrar e idInstancia no lanzan y lo dicen con [analitica]', async () => {
    sim.logEvent.mockRejectedValue(new Error('sin servicios de Google'))
    sim.getAppInstanceId.mockRejectedValue(new Error('sin servicios de Google'))
    const a = await cargar()
    await expect(a.registrar('oferta_vista', { lugar: 'ajustes' })).resolves.toBeUndefined()
    await expect(a.idInstancia()).resolves.toBeNull()
    expect(console.warn).toHaveBeenCalledWith('[analitica]', 'oferta_vista', expect.any(Error))
  })
})

describe('analitica: cada evento con su nombre y solo sus parámetros', () => {
  it('los seis eventos salen tal cual, con sus parámetros y nada más', async () => {
    const a = await cargar()
    await a.registrar('microfono_permiso', { concedido: 'no' })
    await a.registrar('toma_terminada', { tipo: 'grabacion', primera: 'si' })
    await a.registrar('oferta_vista', { lugar: 'limiteLectura' })
    await a.registrar('oferta_resultado', { lugar: 'limiteLectura', resultado: 'CANCELLED' })
    await a.registrar('prueba_iniciada', { lugar: 'antesDeGrabar' })
    await a.registrar('compra_hecha', { lugar: 'inicial' })
    expect(sim.logEvent.mock.calls.map((c) => c[0])).toEqual([
      { name: 'microfono_permiso', params: { concedido: 'no' } },
      { name: 'toma_terminada', params: { tipo: 'grabacion', primera: 'si' } },
      { name: 'oferta_vista', params: { lugar: 'limiteLectura' } },
      { name: 'oferta_resultado', params: { lugar: 'limiteLectura', resultado: 'CANCELLED' } },
      { name: 'prueba_iniciada', params: { lugar: 'antesDeGrabar' } },
      { name: 'compra_hecha', params: { lugar: 'inicial' } }
    ])
  })

  it('nunca sale texto del guion: un parámetro de más se quita y un valor ajeno anula el evento', async () => {
    const a = await cargar()
    const texto = 'si me vieras por dentro sabrías que no duermo nunca'
    await a.registrar('toma_terminada', { tipo: 'lectura', primera: 'no', guion: texto, oido: texto } as any)
    await a.registrar('oferta_vista', { lugar: texto } as any)
    await a.registrar('oferta_resultado', { lugar: 'ajustes', resultado: undefined } as any)
    expect(sim.logEvent).toHaveBeenCalledTimes(1)
    expect(sim.logEvent).toHaveBeenCalledWith({ name: 'toma_terminada', params: { tipo: 'lectura', primera: 'no' } })
    const todo = JSON.stringify([sim.logEvent.mock.calls, (console.warn as any).mock.calls])
    expect(todo).not.toContain('vieras')
  })

  it('idInstancia devuelve el ID de Analytics, y null si no viene', async () => {
    const a = await cargar()
    expect(await a.idInstancia()).toBe('id-instancia-1')
    sim.getAppInstanceId.mockResolvedValue({})
    expect(await a.idInstancia()).toBeNull()
  })
})

describe('analitica: las marcas de primera vez', () => {
  it("toma_terminada da primera 'si' una sola vez", async () => {
    const a = await cargar()
    a.registrarTomaTerminada({ partio: true, cortaBorrada: false, conCamara: false })
    a.registrarTomaTerminada({ partio: true, cortaBorrada: false, conCamara: true })
    a.registrarTomaTerminada({ partio: true, cortaBorrada: false, conCamara: false })
    await soltar()
    expect(sim.logEvent.mock.calls.map((c) => c[0].params)).toEqual([
      { tipo: 'lectura', primera: 'si' },
      { tipo: 'grabacion', primera: 'no' },
      { tipo: 'lectura', primera: 'no' }
    ])
    expect(localStorage.getItem(a.CLAVE_PRIMERA_TOMA)).toBe('1')
  })

  it('toma_terminada no sale si la toma no partió ni con la grabación corta que se borra; sí con el corte por límite', async () => {
    const a = await cargar()
    // Atrás o Salir durante la cuenta: handleStop sin toma andando.
    expect(a.decidirTomaTerminada({ partio: false, cortaBorrada: false, conCamara: false })).toBeNull()
    // Menos de 1 s después de cortar lo pausado: se borra -tarea 88, punto 9-.
    expect(a.decidirTomaTerminada({ partio: true, cortaBorrada: true, conCamara: true })).toBeNull()
    // El corte por límite gratis llega a handleStop con la toma andando: cuenta.
    expect(a.decidirTomaTerminada({ partio: true, cortaBorrada: false, conCamara: true })).toBe('grabacion')
    a.registrarTomaTerminada({ partio: false, cortaBorrada: false, conCamara: false })
    a.registrarTomaTerminada({ partio: true, cortaBorrada: true, conCamara: true })
    await soltar()
    expect(sim.logEvent).not.toHaveBeenCalled()
    // La marca de primera queda para la primera toma que sí cuenta.
    expect(localStorage.getItem(a.CLAVE_PRIMERA_TOMA)).toBeNull()
  })

  it('microfono_permiso sale solo la primera vez que se pide el permiso', async () => {
    const a = await cargar()
    a.registrarPermisoMicrofono(false)
    a.registrarPermisoMicrofono(true)
    a.registrarPermisoMicrofono(true)
    await soltar()
    expect(sim.logEvent).toHaveBeenCalledTimes(1)
    expect(sim.logEvent).toHaveBeenCalledWith({ name: 'microfono_permiso', params: { concedido: 'no' } })
  })
})
