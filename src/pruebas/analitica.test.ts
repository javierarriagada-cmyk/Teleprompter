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
    // -Sigo+ para siempre, 25-12-2026- compra_hecha lleva el plan. Antes: { lugar: 'marca' }
    await expect(a.registrar('compra_hecha', { lugar: 'marca', plan: 'anual' })).resolves.toBeUndefined()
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
    // -te-ayudo-a-empezar, 21-12-2026- Con origen. Antes: { tipo: 'grabacion', primera: 'si' }
    // -tres videos sin marca, 25-12-2026- Con duracion. Antes: { tipo: 'grabacion', primera: 'si', origen: 'plantilla' }
    await a.registrar('toma_terminada', { tipo: 'grabacion', primera: 'si', origen: 'plantilla', duracion: 'de15a30' })
    await a.registrar('oferta_vista', { lugar: 'limiteLectura' })
    await a.registrar('oferta_resultado', { lugar: 'limiteLectura', resultado: 'CANCELLED' })
    await a.registrar('prueba_iniciada', { lugar: 'antesDeGrabar' })
    // -Sigo+ para siempre- Con plan. Antes: { lugar: 'inicial' }
    await a.registrar('compra_hecha', { lugar: 'inicial', plan: 'para_siempre' })
    expect(sim.logEvent.mock.calls.map((c) => c[0])).toEqual([
      { name: 'microfono_permiso', params: { concedido: 'no' } },
      { name: 'toma_terminada', params: { tipo: 'grabacion', primera: 'si', origen: 'plantilla', duracion: 'de15a30' } },
      { name: 'oferta_vista', params: { lugar: 'limiteLectura' } },
      { name: 'oferta_resultado', params: { lugar: 'limiteLectura', resultado: 'CANCELLED' } },
      { name: 'prueba_iniciada', params: { lugar: 'antesDeGrabar' } },
      { name: 'compra_hecha', params: { lugar: 'inicial', plan: 'para_siempre' } }
    ])
  })

  it('nunca sale texto del guion: un parámetro de más se quita y un valor ajeno anula el evento', async () => {
    const a = await cargar()
    const texto = 'si me vieras por dentro sabrías que no duermo nunca'
    // -te-ayudo-a-empezar, 21-12-2026- Con origen. Antes: { tipo: 'lectura', primera: 'no', guion: texto, oido: texto }
    // -tres videos sin marca- Con duracion. Antes: { tipo: 'lectura', primera: 'no', origen: 'otro', guion: texto, oido: texto }
    await a.registrar('toma_terminada', { tipo: 'lectura', primera: 'no', origen: 'otro', duracion: 'hasta15', guion: texto, oido: texto } as any)
    await a.registrar('oferta_vista', { lugar: texto } as any)
    await a.registrar('oferta_resultado', { lugar: 'ajustes', resultado: undefined } as any)
    expect(sim.logEvent).toHaveBeenCalledTimes(1)
    expect(sim.logEvent).toHaveBeenCalledWith({ name: 'toma_terminada', params: { tipo: 'lectura', primera: 'no', origen: 'otro', duracion: 'hasta15' } })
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
    a.registrarTomaTerminada({ partio: true, cortaBorrada: false, conCamara: false, duracionMs: 40_000 })
    a.registrarTomaTerminada({ partio: true, cortaBorrada: false, conCamara: true, duracionMs: 40_000 })
    a.registrarTomaTerminada({ partio: true, cortaBorrada: false, conCamara: false, duracionMs: 40_000 })
    await soltar()
    // -te-ayudo-a-empezar, 21-12-2026- Con origen 'otro': ninguna dice que salió de la ayuda. Antes, sin origen.
    expect(sim.logEvent.mock.calls.map((c) => c[0].params)).toEqual([
      // -tres videos sin marca- Con duracion: 40 s es de30a60.
      { tipo: 'lectura', primera: 'si', origen: 'otro', duracion: 'de30a60' },
      { tipo: 'grabacion', primera: 'no', origen: 'otro', duracion: 'de30a60' },
      { tipo: 'lectura', primera: 'no', origen: 'otro', duracion: 'de30a60' }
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
    a.registrarTomaTerminada({ partio: false, cortaBorrada: false, conCamara: false, duracionMs: 40_000 })
    a.registrarTomaTerminada({ partio: true, cortaBorrada: true, conCamara: true, duracionMs: 40_000 })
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

// -te-ayudo-a-empezar, 21-12-2026- «¿Te ayudo a empezar?»: los eventos aceptan solo sus valores.
describe('analitica: te ayudo a empezar', () => {
  it('ayuda_idea, ayuda_lista y el origen de toma_terminada aceptan solo sus valores', async () => {
    const a = await cargar()
    a.registrarAyudaIdea('producto')
    a.registrarAyudaLista('producto', true)
    a.registrarAyudaLista('historia', false)
    a.registrarTomaTerminada({ partio: true, cortaBorrada: false, conCamara: false, deLaAyuda: true, duracionMs: 40_000 })
    await soltar()
    expect(sim.logEvent.mock.calls.map((c) => c[0])).toEqual([
      { name: 'ayuda_idea', params: { idea: 'producto' } },
      { name: 'ayuda_lista', params: { idea: 'producto', completa: 'si' } },
      { name: 'ayuda_lista', params: { idea: 'historia', completa: 'no' } },
      { name: 'toma_terminada', params: { tipo: 'lectura', primera: 'si', origen: 'plantilla', duracion: 'de30a60' } }
    ])
    sim.logEvent.mockClear()
    // Un valor ajeno anula el evento, y nunca sale el texto de la persona.
    await a.registrar('ayuda_idea', { idea: 'Hola, soy Camila' } as any)
    await a.registrar('ayuda_lista', { idea: 'clase', completa: 'quizas' } as any)
    await a.registrar('toma_terminada', { tipo: 'lectura', primera: 'no', origen: 'Camila' } as any)
    await a.registrar('ayuda_idea', { idea: 'clase', respuesta: 'Camila' } as any)
    expect(sim.logEvent.mock.calls.map((c) => c[0])).toEqual([{ name: 'ayuda_idea', params: { idea: 'clase' } }])
    expect(JSON.stringify([sim.logEvent.mock.calls, (console.warn as any).mock.calls])).not.toContain('Camila')
  })
})

// -tres videos sin marca, 25-12-2026- Los eventos nuevos: cada uno con sus valores; uno fuera de la lista no sale.
describe('analitica: tres videos sin marca', () => {
  it('video_guardado, video_compartido y marca_pregunta salen con sus valores', async () => {
    const a = await cargar()
    a.registrarVideoGuardado({ conMarca: false, cuenta: '1', duracionMs: 15_000 })
    a.registrarVideoGuardado({ conMarca: true, cuenta: 'despues', duracionMs: 15_001 })
    a.registrarVideoGuardado({ conMarca: false, cuenta: 'sigomas', duracionMs: 200_000 })
    a.registrarVideoCompartido('visor')
    a.registrarVideoCompartido('aviso')
    for (const accion of ['vista', 'probar', 'conMarca', 'cerrar'] as const) a.registrarMarcaPregunta(accion)
    await soltar()
    expect(sim.logEvent.mock.calls.map((c) => c[0])).toEqual([
      { name: 'video_guardado', params: { marca: 'no', cuenta: '1', duracion: 'hasta15' } },
      { name: 'video_guardado', params: { marca: 'si', cuenta: 'despues', duracion: 'hasta15' } },
      { name: 'video_guardado', params: { marca: 'no', cuenta: 'sigomas', duracion: 'mas120' } },
      { name: 'video_compartido', params: { lugar: 'visor' } },
      { name: 'video_compartido', params: { lugar: 'aviso' } },
      { name: 'marca_pregunta', params: { accion: 'vista' } },
      { name: 'marca_pregunta', params: { accion: 'probar' } },
      { name: 'marca_pregunta', params: { accion: 'conMarca' } },
      { name: 'marca_pregunta', params: { accion: 'cerrar' } }
    ])
  })

  it('los tramos de duración incluyen su tope', async () => {
    const a = await cargar()
    expect(a.duracionDe(0)).toBe('hasta15')
    expect(a.duracionDe(15_000)).toBe('hasta15')
    expect(a.duracionDe(15_999)).toBe('hasta15')
    expect(a.duracionDe(16_000)).toBe('de15a30')
    expect(a.duracionDe(30_000)).toBe('de15a30')
    expect(a.duracionDe(31_000)).toBe('de30a60')
    expect(a.duracionDe(60_000)).toBe('de30a60')
    expect(a.duracionDe(61_000)).toBe('de60a120')
    expect(a.duracionDe(120_000)).toBe('de60a120')
    expect(a.duracionDe(121_000)).toBe('mas120')
    expect(a.duracionDe(NaN)).toBe('hasta15')
  })

  it('un valor fuera de la lista, o uno que falta, anula el evento entero', async () => {
    const a = await cargar()
    await a.registrar('video_guardado', { marca: 'si', cuenta: '4', duracion: 'hasta15' } as any)
    await a.registrar('video_guardado', { marca: 'si', cuenta: '1' } as any)
    await a.registrar('video_compartido', { lugar: 'ajustes' } as any)
    await a.registrar('video_compartido', { lugar: 'portada' } as any)
    await a.registrar('marca_pregunta', { accion: 'visto' } as any)
    await a.registrar('toma_terminada', { tipo: 'lectura', primera: 'no', origen: 'otro' } as any)
    // El lugar de la oferta no pasa como lugar del compartir, ni el del compartir como lugar de la oferta.
    await a.registrar('oferta_vista', { lugar: 'visor' } as any)
    expect(sim.logEvent).not.toHaveBeenCalled()
    await a.registrar('oferta_vista', { lugar: 'ultimoSinMarca' })
    expect(sim.logEvent).toHaveBeenCalledWith({ name: 'oferta_vista', params: { lugar: 'ultimoSinMarca' } })
  })
})
