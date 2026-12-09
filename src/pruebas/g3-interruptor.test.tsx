// G3, 09-12-2026: EL INTERRUPTOR VITE_MOTOR_MODELO. Apagado, la app es exactamente la de hoy: useSeguidor no
// crea el modelo ni se suscribe al volumen, y da las mismas posiciones que la conducción de hoy llamada a mano;
// TeleprompterView calcula el ancla con anclaCompensada, como antes. Encendido, el modelo existe y da el ancla.
// El interruptor se lee en un solo lugar -src/lib/interruptorModelo.ts-; aquí se reemplaza ese módulo.
import { afterEach, describe, expect, test, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { crearSeguidor, tokenizarGuion } from '../lib/seguidor'
import { crearMotorDeAvance } from '../lib/avance'
import { Conduccion, procesarFinal, procesarParcial } from '../lib/conduccion'
import { anclaCompensada, crearCompensacion } from '../lib/compensacion'

const GUION = 'el sol sale temprano sobre la ciudad dormida y nadie lo mira salir cada mañana de invierno'
const OIDO: Array<['p' | 'f', string]> = [
  ['p', 'el sol'], ['p', 'el sol sale'], ['p', 'el sol sale temprano'], ['f', 'el sol sale temprano'],
  ['p', 'sobre la'], ['p', 'sobre la ciudad dormida'], ['f', 'sobre la ciudad dormida'],
  ['p', 'y nadie'], ['p', 'y nadie lo mira'], ['f', 'y nadie lo mira salir']
]

function conduccionDe(guion: string): Conduccion {
  const tokens = tokenizarGuion({ id: 't', titulo: 't', idioma: 'es', creado: 0, modificado: 0, bloques: [{ id: 'b', nombre: '', texto: guion }] })
  const lm = new Map<string, number>(), bm = new Map<number, number>()
  tokens.forEach((t, i) => { lm.set(`${t.bloque}-${t.linea}`, i); bm.set(t.bloque, i) })
  const limitesDeLinea = [...lm.values()].sort((a, b) => a - b)
  const motor = crearMotorDeAvance(undefined, limitesDeLinea, [...bm.values()].sort((a, b) => a - b))
  return { seguidor: crearSeguidor(tokens, { idioma: 'es' }), motor, tokens, limitesDeLinea }
}

async function cargar(encendido: boolean) {
  vi.resetModules()
  vi.doMock('../lib/interruptorModelo', () => ({ MOTOR_MODELO: encendido }))
  const modelo = await import('../lib/modelo')
  const crear = vi.spyOn(modelo, 'crearModelo')
  vi.doMock('../lib/modelo', () => ({ ...modelo, crearModelo: crear }))
  const nivel = await import('../lib/nivelVoz')
  const suscribir = vi.fn(nivel.suscribirNivelVoz)
  vi.doMock('../lib/nivelVoz', () => ({ ...nivel, suscribirNivelVoz: suscribir }))
  const { useSeguidor } = await import('../hooks/useSeguidor')
  const vista = await import('../components/TeleprompterView')
  return { useSeguidor, anclaDeLaVista: vista.anclaDeLaVista, crear, suscribir }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.doUnmock('../lib/interruptorModelo')
  vi.doUnmock('../lib/modelo')
  vi.doUnmock('../lib/nivelVoz')
})

describe('G3 · 10. interruptor apagado: la app de hoy', () => {
  test('useSeguidor no crea el modelo, no oye el volumen y da las posiciones de la conducción de hoy', async () => {
    const { useSeguidor, crear, suscribir } = await cargar(false)
    let reloj = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => reloj)
    const { result } = renderHook(() => useSeguidor(GUION))
    expect(result.current.modelo).toBeNull()
    expect(crear).not.toHaveBeenCalled()
    expect(suscribir).not.toHaveBeenCalled()

    const hoy = conduccionDe(GUION)
    for (const [k, texto] of OIDO) {
      reloj += 400
      act(() => (k === 'p' ? result.current.alRecibirParcial(texto) : result.current.alRecibirFinal(texto)))
      const esperado = k === 'p' ? procesarParcial(hoy, texto, reloj) : procesarFinal(hoy, texto, reloj)
      if (esperado) {
        expect(result.current.bloqueActual).toBe(esperado.bloque)
        expect(result.current.lineaActual).toBe(esperado.linea)
        expect(result.current.palabraActual).toBe(esperado.palabra)
      }
    }
    expect(result.current.palabraActual).toBeGreaterThan(10)
    act(() => result.current.irAToken(3))
    expect(result.current.palabraActual).toBe(3)
    expect(result.current.modelo).toBeNull()
  })

  test('TeleprompterView sin modelo: el ancla es la de anclaCompensada, y con Velocidad fija la posición', async () => {
    const { anclaDeLaVista } = await cargar(false)
    const a = crearCompensacion(), b = crearCompensacion()
    for (let k = 0; k < 40; k++) {
      const st = { posicion: Math.floor(k / 3), ultimoCalce: 100 * Math.floor(k / 3), estado: k % 7 ? 'SIGUIENDO' : 'ESPERANDO', motivoFreno: null }
      const t = 50 * k
      const deHoy = anclaCompensada(a, { posicion: st.posicion, ultimoCalce: st.ultimoCalce, siguiendo: st.estado === 'SIGUIENDO', tMs: t })
      expect(anclaDeLaVista(false, null, b, st, t)).toBe(deHoy)
      expect(anclaDeLaVista(true, null, b, st, t)).toBe(st.posicion)
    }
  })
})

describe('G3 · interruptor encendido: el modelo existe y da el ancla', () => {
  test('useSeguidor crea el modelo, lo alimenta, y la vista usa mostrar', async () => {
    const { useSeguidor, anclaDeLaVista, crear, suscribir } = await cargar(true)
    let reloj = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => reloj)
    const { result } = renderHook(() => useSeguidor(GUION))
    expect(crear).toHaveBeenCalledTimes(1)
    expect(suscribir).toHaveBeenCalledTimes(1)
    const m = result.current.modelo!
    expect(m).not.toBeNull()
    for (const [k, texto] of OIDO) {
      reloj += 400
      act(() => (k === 'p' ? result.current.alRecibirParcial(texto) : result.current.alRecibirFinal(texto)))
    }
    expect(m.estado().cStar).toBeGreaterThan(10)
    act(() => result.current.irAToken(3))
    expect(m.mostrar(reloj)).toBe(3)
    const st = { posicion: 9, ultimoCalce: 0, estado: 'SIGUIENDO', motivoFreno: null }
    expect(anclaDeLaVista(false, m, crearCompensacion(), st, reloj)).toBe(3)
    expect(anclaDeLaVista(true, m, crearCompensacion(), st, reloj)).toBe(9)
  })
})
