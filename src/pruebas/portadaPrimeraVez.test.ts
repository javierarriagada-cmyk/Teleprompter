// -encargo «portada y editor», 16-12-2026- Pruebas de lógica de la portada de primera vez, de Leer en voz alta directo,
// del cartel de Sigo+ esa primera vez, de los eventos leer_tocado y grabar_tocado, de la tira «Así te sigue» y del
// primer renglón de la lista. Solo lógica: nada de posiciones ni de orden en pantalla. El plugin de Analytics está
// fingido, como en analitica.test.ts.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  decidirPrimeraVez, decidirEntradaLeer, huboTomaGuardada, marcarTomaHecha, esGuionHola, CLAVE_TOMA_HECHA
} from '../lib/portadaPrimeraVez'
import { decidirCartelPrueba } from '../lib/cartelPrueba'
import { renglonesDeMuestra, posicionDelPaso, palabrasDe, pasosTotales, CARACTERES_POR_RENGLON } from '../lib/tiraAsiTeSigue'
import { primeraLineaDelTexto, CARACTERES_DE_LA_PRIMERA_LINEA } from '../datos/modelo'
import type { Guion } from '../datos/modelo'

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

async function cargarAnalitica() {
  vi.resetModules()
  return import('../lib/analitica')
}
const soltar = () => new Promise((r) => setTimeout(r, 0))

const HOLA = 'bienvenida-1765843200000'
// La entrada de una instalación nueva: solo el Hola, sin tomas, sin videos y sin suscripción.
const nueva = {
  idGuionTarjeta: HOLA,
  idsGuiones: [HOLA],
  cantidadGrabaciones: 0,
  conSuscripcion: false,
  huboToma: false
}
// Lo que decide el cartel hoy, con prueba disponible y sin cerrar.
const cartelHoy = { conSuscripcion: false, traePrueba: true, cerrado: false }

beforeEach(() => {
  localStorage.clear()
  sim.logEvent.mockReset().mockResolvedValue(undefined)
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => { vi.restoreAllMocks() })

describe('portada de primera vez: la señal', () => {
  it('1. Sin ninguna toma y con el Hola en la tarjeta: es la primera vez y no sale el cartel de Sigo+', () => {
    expect(huboTomaGuardada()).toBe(false)
    const primeraVez = decidirPrimeraVez({ ...nueva, huboToma: huboTomaGuardada() })
    expect(primeraVez).toBe(true)
    expect(decidirCartelPrueba({ ...cartelHoy, primeraVez })).toBe(false)
  })

  it('2. Con una toma terminada: ya no es la primera vez y el cartel sigue las reglas de hoy', () => {
    marcarTomaHecha()
    expect(localStorage.getItem(CLAVE_TOMA_HECHA)).toBe('1')
    const primeraVez = decidirPrimeraVez({ ...nueva, huboToma: huboTomaGuardada() })
    expect(primeraVez).toBe(false)
    // Las reglas de hoy, sin la señal y con la señal en false, dan lo mismo en cada caso.
    for (const c of [
      cartelHoy,
      { ...cartelHoy, conSuscripcion: true },
      { ...cartelHoy, traePrueba: false },
      { ...cartelHoy, traePrueba: null },
      { ...cartelHoy, cerrado: true }
    ]) {
      expect(decidirCartelPrueba({ ...c, primeraVez })).toBe(decidirCartelPrueba(c))
    }
    expect(decidirCartelPrueba({ ...cartelHoy, primeraVez })).toBe(true)
  })

  it('3. Con un guion propio en la tarjeta y sin ninguna toma: no es la primera vez', () => {
    expect(decidirPrimeraVez({ ...nueva, idGuionTarjeta: 'g-propio', idsGuiones: ['g-propio', HOLA] })).toBe(false)
    // Tampoco con el Hola en la tarjeta si en la lista hay otro guion -aunque esté archivado-.
    expect(decidirPrimeraVez({ ...nueva, idsGuiones: [HOLA, 'g-archivado'] })).toBe(false)
    // Sin guion en la tarjeta, no hay portada de primera vez.
    expect(decidirPrimeraVez({ ...nueva, idGuionTarjeta: undefined, idsGuiones: [] })).toBe(false)
  })

  it('4. Sin la marca de Analytics pero con grabaciones guardadas: no es la primera vez', () => {
    expect(localStorage.getItem('sigo_analitica_primera_toma')).toBeNull()
    expect(decidirPrimeraVez({ ...nueva, cantidadGrabaciones: 1 })).toBe(false)
  })

  it('4b. Quien venía de la 1.5 o de una 1.6 anterior: cualquiera de las marcas que ya escribía basta', () => {
    for (const clave of ['sigo_analitica_primera_toma', 'sigo_oferta_inicial_vista', CLAVE_TOMA_HECHA]) {
      localStorage.clear()
      localStorage.setItem(clave, '1')
      expect(huboTomaGuardada()).toBe(true)
      expect(decidirPrimeraVez({ ...nueva, huboToma: huboTomaGuardada() })).toBe(false)
    }
    // Con suscripción, tampoco.
    localStorage.clear()
    expect(decidirPrimeraVez({ ...nueva, conSuscripcion: true })).toBe(false)
    // Las marcas del micrófono y del aviso de límite se escriben antes de que la toma termine: no cuentan.
    localStorage.setItem('sigo_analitica_permiso_microfono', '1')
    expect(huboTomaGuardada()).toBe(false)
  })

  it('4c. Si localStorage no se puede leer, cuenta como usado: la portada queda como siempre', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('sin almacenamiento') })
    expect(huboTomaGuardada()).toBe(true)
  })

  it('el Hola se reconoce por su id en cualquier idioma', () => {
    expect(esGuionHola(HOLA)).toBe(true)
    expect(esGuionHola('g-1')).toBe(false)
    expect(esGuionHola(undefined)).toBe(false)
  })
})

describe('Leer en voz alta', () => {
  it('5. La primera vez va directo; desde la primera toma, al panel', () => {
    expect(decidirEntradaLeer(decidirPrimeraVez({ ...nueva, huboToma: huboTomaGuardada() }))).toBe('directo')
    marcarTomaHecha()
    expect(decidirEntradaLeer(decidirPrimeraVez({ ...nueva, huboToma: huboTomaGuardada() }))).toBe('panel')
  })
})

describe('eventos leer_tocado y grabar_tocado', () => {
  it('6. Llevan solo lugar y primera, de listas cerradas; primera es «si» solo la primera vez de cada botón', async () => {
    const a = await cargarAnalitica()
    a.registrarLeerTocado('portada')
    a.registrarLeerTocado('guion')
    a.registrarGrabarTocado('guion')
    a.registrarGrabarTocado('portada')
    await soltar()
    expect(sim.logEvent.mock.calls.map((c) => c[0])).toEqual([
      { name: 'leer_tocado', params: { lugar: 'portada', primera: 'si' } },
      { name: 'leer_tocado', params: { lugar: 'guion', primera: 'no' } },
      { name: 'grabar_tocado', params: { lugar: 'guion', primera: 'si' } },
      { name: 'grabar_tocado', params: { lugar: 'portada', primera: 'no' } }
    ])
    // Valores fuera de la lista no pasan, y los lugares de la oferta no sirven para estos eventos.
    expect(a.limpiarParametros('leer_tocado', { lugar: 'ajustes' as never, primera: 'si' })).toBeNull()
    expect(a.limpiarParametros('grabar_tocado', { lugar: 'portada', primera: 'quizas' as never })).toBeNull()
    // Un parámetro de más -por ejemplo, el texto del guion- no se manda.
    const conTexto = a.limpiarParametros('leer_tocado', { lugar: 'guion', primera: 'no', texto: 'Hola' } as never)
    expect(conTexto === null || Object.keys(conTexto).sort().join() === 'lugar,primera').toBe(true)
  })

  it('6b. La marca de primera vez se gasta aunque el plugin no esté: con Analytics apagado no vuelve a decir «si»', async () => {
    const a = await cargarAnalitica()
    a.registrarLeerTocado('portada')
    await soltar()
    expect(localStorage.getItem(a.CLAVE_PRIMER_LEER)).toBe('1')
    expect(localStorage.getItem(a.CLAVE_PRIMER_GRABAR)).toBeNull()
  })
})

describe('la tira «Así te sigue»', () => {
  const texto = 'Hola. Este es tu primer guion de prueba para ver cómo funciona. [Respira.] Fíjate en el texto: avanza al ritmo en que hablas. Si te detienes, el texto te espera.'

  it('parte el Hola en renglones cortos, sin acotaciones y sin juntar dos frases', () => {
    const renglones = renglonesDeMuestra(texto)
    expect(renglones.length).toBeGreaterThan(2)
    for (const r of renglones) {
      expect(r).not.toContain('[')
      expect(r.length <= CARACTERES_POR_RENGLON || palabrasDe(r).length === 1).toBe(true)
    }
    // «Hola.» sola se junta con la frase siguiente, y un renglón no empieza a mitad de la frase anterior.
    expect(renglones[0].startsWith('Hola. Este')).toBe(true)
    expect(renglones.some((r) => r.startsWith('Fíjate'))).toBe(true)
  })

  it('avanza palabra por palabra, pasa al renglón siguiente al terminar uno y se queda en el último paso', () => {
    const renglones = renglonesDeMuestra(texto)
    const n0 = palabrasDe(renglones[0]).length
    expect(posicionDelPaso(renglones, 0)).toEqual({ frase: 0, palabra: 0 })
    expect(posicionDelPaso(renglones, n0 - 1)).toEqual({ frase: 0, palabra: n0 - 1 })
    expect(posicionDelPaso(renglones, n0)).toEqual({ frase: 1, palabra: 0 })
    const total = pasosTotales(renglones, 2)
    expect(posicionDelPaso(renglones, total + 50, 2)).toEqual(posicionDelPaso(renglones, total - 1, 2))
  })
})

describe('el primer renglón en la lista', () => {
  const guion = (textos: string[]): Guion => ({
    id: 'g', titulo: 'T', idioma: 'es', creado: 0, modificado: 0,
    bloques: textos.map((t, i) => ({ id: `b${i}`, nombre: '', texto: t }))
  })

  it('es el primer renglón con texto, sin acotaciones, y cortado al máximo', () => {
    expect(primeraLineaDelTexto(guion(['', '\n[Pausa]\nBuenos días a todos.\nSegunda línea']))).toBe('Buenos días a todos.')
    expect(primeraLineaDelTexto(guion(['']))).toBe('')
    expect(primeraLineaDelTexto(guion(['a'.repeat(500)])).length).toBe(CARACTERES_DE_LA_PRIMERA_LINEA)
  })
})
