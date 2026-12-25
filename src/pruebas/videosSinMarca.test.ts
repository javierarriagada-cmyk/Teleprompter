// -tres videos sin marca, 25-12-2026- La lógica pura de videosSinMarca.ts y el número de Firebase -limites.ts-. Lo que se
// ve a través de la pantalla del video está en tresVideosSinMarca.test.tsx.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const h = vi.hoisted(() => ({
  falla: false,
  valores: {} as Record<string, { fuente: 'remote' | 'default'; v: unknown }>
}))
vi.mock('../lib/firebaseConfig', () => ({ configuracionLista: () => true, firebaseConfig: {} }))
vi.mock('firebase/app', () => ({ getApps: () => [{}], getApp: () => ({}), initializeApp: () => ({}) }))
vi.mock('firebase/remote-config', () => ({
  isSupported: async () => true,
  getRemoteConfig: () => ({ settings: {}, defaultConfig: {} }),
  fetchAndActivate: async () => { if (h.falla) throw new Error('sin red'); return true },
  getValue: (_c: unknown, clave: string) => {
    const x = h.valores[clave] ?? { fuente: 'default', v: 0 }
    return { getSource: () => x.fuente, asBoolean: () => x.v === true, asNumber: () => Number(x.v) }
  }
}))

import {
  CLAVE_VIDEOS_SIN_MARCA, quedanSinMarca, anotarSinMarca, yaContadaSinMarca, numeroSinMarca, tomasSinMarca, decidirGuardado,
  reservarSinMarca, soltarReservaSinMarca, quedanParaReservar, anotarEligioConMarca, anotarPorConfirmar, yaEligioConMarca,
  cuentaDelGuardado, esperarEstadoSuscripcion, empezarGuardadoDeToma, terminarGuardadoDeToma, tomaGuardandose,
  suscribirGuardados, reiniciarSesionSinMarcaParaPruebas
} from '../lib/videosSinMarca'
import {
  cargarLimites, olvidarLimites, limiteSinMarca, armarVideosSinMarca, videosSinMarcaValido, VIDEOS_SIN_MARCA_POR_OMISION,
  CLAVE_VIDEOS_SIN_MARCA_REMOTA
} from '../lib/limites'
import { fijarSuscripcionParaPruebas } from '../lib/suscripcion'

beforeEach(() => {
  localStorage.clear()
  reiniciarSesionSinMarcaParaPruebas()
  olvidarLimites()
  h.falla = false
  h.valores = {}
})
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers() })

describe('la cuenta', () => {
  it('quienes ya usan la app parten con tres', () => {
    expect(quedanSinMarca()).toBe(3)
  })
  it('anotar resta uno por toma; la misma toma no gasta dos', () => {
    expect(anotarSinMarca('a')).toBe(2)
    expect(anotarSinMarca('a')).toBe(2)
    expect(anotarSinMarca('b')).toBe(1)
    expect(anotarSinMarca('c')).toBe(0)
    expect(anotarSinMarca('d')).toBe(0)
    expect(quedanSinMarca()).toBe(0)
    expect(numeroSinMarca('b')).toBe(2)
    expect(numeroSinMarca('z')).toBe(0)
    expect(yaContadaSinMarca('a')).toBe(true)
    expect(yaContadaSinMarca('z')).toBe(false)
  })
  it('sobrevive a cerrar y abrir la app: queda en localStorage', () => {
    anotarSinMarca('a')
    anotarSinMarca('b')
    reiniciarSesionSinMarcaParaPruebas()
    expect(JSON.parse(localStorage.getItem(CLAVE_VIDEOS_SIN_MARCA)!)).toEqual(['a', 'b'])
    expect(quedanSinMarca()).toBe(1)
    expect(tomasSinMarca()).toEqual(['a', 'b'])
  })
  it('con localStorage roto sigue con la copia en memoria, avisa y nunca impide guardar', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('roto') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('roto') })
    expect(quedanSinMarca()).toBe(3)
    expect(anotarSinMarca('a')).toBe(2)
    expect(quedanSinMarca()).toBe(2)
    expect(aviso).toHaveBeenCalled()
  })
  it('lo guardado que no sirve se ignora con un aviso', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {})
    localStorage.setItem(CLAVE_VIDEOS_SIN_MARCA, '{"no":"lista"}')
    expect(quedanSinMarca()).toBe(3)
    localStorage.setItem(CLAVE_VIDEOS_SIN_MARCA, 'basura')
    expect(quedanSinMarca()).toBe(3)
    localStorage.setItem(CLAVE_VIDEOS_SIN_MARCA, JSON.stringify(['a', 3, null, 'b']))
    expect(quedanSinMarca()).toBe(1)
    expect(aviso).toHaveBeenCalled()
  })
})

describe('decidirGuardado', () => {
  const base = { nativa: true, conSuscripcion: false, quedan: 3, yaContada: false, yaEligioConMarca: false }
  it('quedan: limpio', () => {
    expect(decidirGuardado(base)).toBe('limpio')
    expect(decidirGuardado({ ...base, quedan: 1 })).toBe('limpio')
  })
  it('no quedan y no eligió: preguntar; ya eligió con marca: conMarca', () => {
    expect(decidirGuardado({ ...base, quedan: 0 })).toBe('preguntar')
    expect(decidirGuardado({ ...base, quedan: 0, yaEligioConMarca: true })).toBe('conMarca')
  })
  it('una toma ya contada es siempre limpio', () => {
    expect(decidirGuardado({ ...base, quedan: 0, yaContada: true })).toBe('limpio')
    expect(decidirGuardado({ ...base, quedan: 0, yaContada: true, yaEligioConMarca: true })).toBe('limpio')
  })
  it('en la web y con Sigo+, como hoy: limpio', () => {
    expect(decidirGuardado({ ...base, nativa: false, quedan: 0 })).toBe('limpio')
    expect(decidirGuardado({ ...base, conSuscripcion: true, quedan: 0 })).toBe('limpio')
  })
})

describe('lo elegido en la sesión', () => {
  it('«Guardar con marca» queda por la sesión; por confirmar vuelve a preguntar', () => {
    expect(yaEligioConMarca()).toBe(false)
    anotarEligioConMarca()
    expect(yaEligioConMarca()).toBe(true)
    anotarPorConfirmar()
    expect(yaEligioConMarca()).toBe(false)
    reiniciarSesionSinMarcaParaPruebas()
    expect(yaEligioConMarca()).toBe(false)
  })
})

describe('un guardado limpio en curso ocupa su lugar', () => {
  it('dos tomas con un solo lugar: reserva una; si falla, se libera', () => {
    anotarSinMarca('a')
    anotarSinMarca('b')
    expect(reservarSinMarca('x')).toBe(true)
    expect(quedanParaReservar('y')).toBe(0)
    expect(reservarSinMarca('y')).toBe(false)
    // La propia reserva no se cuenta contra sí misma.
    expect(quedanParaReservar('x')).toBe(1)
    soltarReservaSinMarca('x')
    expect(reservarSinMarca('y')).toBe(true)
  })
})

describe('una toma se guarda una sola vez a la vez', () => {
  it('el candado vive fuera de la pantalla y avisa a quien escucha', () => {
    const oyente = vi.fn()
    const quitar = suscribirGuardados(oyente)
    expect(empezarGuardadoDeToma('t')).toBe(true)
    expect(tomaGuardandose('t')).toBe(true)
    expect(empezarGuardadoDeToma('t')).toBe(false)
    terminarGuardadoDeToma('t')
    expect(tomaGuardandose('t')).toBe(false)
    expect(oyente).toHaveBeenCalledTimes(2)
    quitar()
  })
})

describe('cuentaDelGuardado', () => {
  it('el número de video limpio; con marca o del cuarto en adelante, despues; con Sigo+, sigomas', () => {
    expect(cuentaDelGuardado({ conSuscripcion: false, conMarca: false, numero: 1 })).toBe('1')
    expect(cuentaDelGuardado({ conSuscripcion: false, conMarca: false, numero: 3 })).toBe('3')
    expect(cuentaDelGuardado({ conSuscripcion: false, conMarca: false, numero: 4 })).toBe('despues')
    expect(cuentaDelGuardado({ conSuscripcion: false, conMarca: true, numero: 0 })).toBe('despues')
    expect(cuentaDelGuardado({ conSuscripcion: true, conMarca: false, numero: 0 })).toBe('sigomas')
  })
})

describe('la espera de sinDatos', () => {
  it('si llega el estado dentro del plazo, true', async () => {
    fijarSuscripcionParaPruebas({ tipo: 'sinDatos' })
    const p = esperarEstadoSuscripcion(3000)
    setTimeout(() => fijarSuscripcionParaPruebas({ tipo: 'conSuscripcion', vence: null, periodo: 'NORMAL', pedidoEn: null }), 20)
    expect(await p).toBe(true)
  })
  it('si no llega en 3 s, false', async () => {
    vi.useFakeTimers()
    fijarSuscripcionParaPruebas({ tipo: 'sinDatos' })
    const p = esperarEstadoSuscripcion()
    await vi.advanceTimersByTimeAsync(3001)
    expect(await p).toBe(false)
  })
  it('con un estado ya conocido, no espera', async () => {
    fijarSuscripcionParaPruebas({ tipo: 'sinSuscripcion' })
    expect(await esperarEstadoSuscripcion()).toBe(true)
  })
})

describe('el número desde Firebase -videos_sin_marca-', () => {
  it('por omisión 3; entero de 1 a 20; otro valor, el de omisión', () => {
    expect(VIDEOS_SIN_MARCA_POR_OMISION).toBe(3)
    expect(CLAVE_VIDEOS_SIN_MARCA_REMOTA).toBe('videos_sin_marca')
    expect(armarVideosSinMarca(1)).toBe(1)
    expect(armarVideosSinMarca(5)).toBe(5)
    expect(armarVideosSinMarca(20)).toBe(20)
    for (const malo of [0, 21, 2.5, -1, NaN, null, undefined]) expect(armarVideosSinMarca(malo as any)).toBe(3)
    expect(videosSinMarcaValido('5')).toBe(false)
  })
  it('remoto 1: queda uno; remoto 5: quedan cinco; uno que no sirve: tres', async () => {
    h.valores[CLAVE_VIDEOS_SIN_MARCA_REMOTA] = { fuente: 'remote', v: 1 }
    await cargarLimites()
    expect(limiteSinMarca()).toBe(1)
    expect(quedanSinMarca()).toBe(1)
    olvidarLimites()
    h.valores[CLAVE_VIDEOS_SIN_MARCA_REMOTA] = { fuente: 'remote', v: 5 }
    await cargarLimites()
    expect(quedanSinMarca()).toBe(5)
    olvidarLimites()
    h.valores[CLAVE_VIDEOS_SIN_MARCA_REMOTA] = { fuente: 'remote', v: 99 }
    await cargarLimites()
    expect(limiteSinMarca()).toBe(3)
  })
  it('sin red vale 3, y olvidarLimites lo reinicia', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    h.valores[CLAVE_VIDEOS_SIN_MARCA_REMOTA] = { fuente: 'remote', v: 7 }
    await cargarLimites()
    expect(limiteSinMarca()).toBe(7)
    olvidarLimites()
    expect(limiteSinMarca()).toBe(3)
    h.falla = true
    await cargarLimites()
    expect(limiteSinMarca()).toBe(3)
  })
})
