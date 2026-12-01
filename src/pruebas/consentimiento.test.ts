// -orden «Consentimiento en Europa», rama consentimiento-ue, 01-12-2026- Lo que decide lib/consentimiento.ts,
// con el plugin de Analytics, RevenueCat y Remote Config fingidos. Lógica sola: el aviso a través de <App> se
// prueba en consentimientoApp.test.tsx.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const h = vi.hoisted(() => ({
  nativo: true,
  requerido: null as boolean | null,
  fijar: vi.fn(),
  pasarId: vi.fn()
}))

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => h.nativo, isPluginAvailable: () => true } }))
vi.mock('../lib/limites', () => ({ consentimientoRequerido: () => h.requerido }))
vi.mock('../lib/analitica', () => ({ fijarConsentimiento: h.fijar }))
vi.mock('../lib/suscripcion', () => ({ pasarIdFirebaseSegunMedir: h.pasarId }))

import {
  CLAVE_CONSENTIMIENTO,
  VERSION_AVISO_CONSENTIMIENTO,
  accionDelAtras,
  aplicarConsentimiento,
  decidirConsentimiento,
  filaPrivacidadVisible,
  guardarRespuesta,
  interruptoresIniciales,
  leerRespuesta,
  type RespuestaConsentimiento
} from '../lib/consentimiento'

const TODO = { ANALYTICS_STORAGE: true, AD_STORAGE: true, AD_USER_DATA: true, AD_PERSONALIZATION: true }
const NADA = { ANALYTICS_STORAGE: false, AD_STORAGE: false, AD_USER_DATA: false, AD_PERSONALIZATION: false }
const resp = (medir: boolean, anuncios: boolean, version = VERSION_AVISO_CONSENTIMIENTO): RespuestaConsentimiento =>
  ({ medir, anuncios, fecha: '2026-12-01T13:00:00.000Z', version })
const guardar = (r: unknown) => localStorage.setItem(CLAVE_CONSENTIMIENTO, JSON.stringify(r))
const esperar = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  localStorage.clear()
  h.nativo = true
  h.requerido = null
  h.fijar.mockReset().mockResolvedValue(true)
  h.pasarId.mockReset().mockResolvedValue(undefined)
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => { vi.restoreAllMocks() })

describe('decidirConsentimiento, sin respuesta guardada', () => {
  it('requerido false: las cuatro concedidas, se recolecta y no hay aviso', () => {
    expect(decidirConsentimiento(false, null)).toEqual({ estados: TODO, recolectar: true, mostrarAviso: false })
  })
  it('requerido true: las cuatro negadas, sin recolectar y con aviso', () => {
    expect(decidirConsentimiento(true, null)).toEqual({ estados: NADA, recolectar: false, mostrarAviso: true })
  })
  it('requerido null -sin país-: las cuatro negadas, sin recolectar y sin aviso', () => {
    expect(decidirConsentimiento(null, null)).toEqual({ estados: NADA, recolectar: false, mostrarAviso: false })
  })
})

describe('decidirConsentimiento, con respuesta guardada: vale en cualquier país', () => {
  const casos: Array<[boolean, boolean]> = [[true, true], [true, false], [false, true], [false, false]]
  for (const requerido of [true, false, null]) {
    for (const [medir, anuncios] of casos) {
      it(`requerido ${String(requerido)}, medir ${medir}, anuncios ${anuncios}`, () => {
        const d = decidirConsentimiento(requerido, resp(medir, anuncios))
        expect(d.estados).toEqual({ ANALYTICS_STORAGE: medir, AD_STORAGE: anuncios, AD_USER_DATA: anuncios, AD_PERSONALIZATION: anuncios })
        expect(d.recolectar).toBe(medir || anuncios)
        expect(d.mostrarAviso).toBe(false)
      })
    }
  }
})

describe('la respuesta guardada', () => {
  it('se lee si tiene la forma y la versión vigente', () => {
    guardar(resp(true, false))
    expect(leerRespuesta()).toEqual(resp(true, false))
  })
  it('de otra versión del aviso no vale: se vuelve a preguntar', () => {
    guardar(resp(true, true, VERSION_AVISO_CONSENTIMIENTO + 1))
    expect(leerRespuesta()).toBeNull()
  })
  it('ilegible no vale', () => {
    localStorage.setItem(CLAVE_CONSENTIMIENTO, '{medir:')
    expect(leerRespuesta()).toBeNull()
    guardar({ medir: 'sí', anuncios: false, fecha: 'x', version: VERSION_AVISO_CONSENTIMIENTO })
    expect(leerRespuesta()).toBeNull()
  })
  it('guardarRespuesta la guarda con fecha ISO y la versión', async () => {
    await guardarRespuesta(true, false)
    const r = leerRespuesta()
    expect(r).toMatchObject({ medir: true, anuncios: false, version: VERSION_AVISO_CONSENTIMIENTO })
    expect(new Date(r!.fecha).toISOString()).toBe(r!.fecha)
  })
})

describe('aplicarConsentimiento al abrir', () => {
  it('requerido true sin respuesta: niega todo, apaga la recolección y pide el aviso', async () => {
    h.requerido = true
    expect(await aplicarConsentimiento()).toEqual({ mostrarAviso: true })
    expect(h.fijar).toHaveBeenCalledWith(NADA, false)
  })
  it('requerido false sin respuesta: concede todo y recolecta', async () => {
    h.requerido = false
    expect(await aplicarConsentimiento()).toEqual({ mostrarAviso: false })
    expect(h.fijar).toHaveBeenCalledWith(TODO, true)
  })
  it('la respuesta guardada se vuelve a aplicar en cada apertura, aunque Remote Config no responda', async () => {
    guardar(resp(false, true))
    for (let i = 0; i < 2; i++) await aplicarConsentimiento()
    expect(h.fijar).toHaveBeenCalledTimes(2)
    expect(h.fijar).toHaveBeenNthCalledWith(2, { ANALYTICS_STORAGE: false, AD_STORAGE: true, AD_USER_DATA: true, AD_PERSONALIZATION: true }, true)
  })
  it('el ID para RevenueCat depende solo de «Medir»', async () => {
    guardar(resp(true, false))
    await aplicarConsentimiento()
    await esperar()
    expect(h.pasarId).toHaveBeenLastCalledWith(true)
    guardar(resp(false, true))
    await aplicarConsentimiento()
    await esperar()
    expect(h.pasarId).toHaveBeenLastCalledWith(false)
  })
  it('si el plugin falla, no se toca RevenueCat y no lanza', async () => {
    h.requerido = false
    h.fijar.mockResolvedValue(false)
    expect(await aplicarConsentimiento()).toEqual({ mostrarAviso: false })
    await esperar()
    expect(h.pasarId).not.toHaveBeenCalled()
  })
  it('en la web, un no-op: ni el plugin ni RevenueCat', async () => {
    h.nativo = false
    h.requerido = true
    expect(await aplicarConsentimiento()).toEqual({ mostrarAviso: true })
    await guardarRespuesta(true, true)
    await esperar()
    expect(h.fijar).not.toHaveBeenCalled()
    expect(h.pasarId).not.toHaveBeenCalled()
  })
})

describe('guardarRespuesta aplica lo elegido', () => {
  it('Rechazar: todo negado y la recolección apagada; retirar después manda null a RevenueCat', async () => {
    h.requerido = true
    await guardarRespuesta(true, true)
    await esperar()
    expect(h.fijar).toHaveBeenLastCalledWith(TODO, true)
    expect(h.pasarId).toHaveBeenLastCalledWith(true)
    await guardarRespuesta(false, false)
    await esperar()
    expect(h.fijar).toHaveBeenLastCalledWith(NADA, false)
    expect(h.pasarId).toHaveBeenLastCalledWith(false)
  })
})

describe('el aviso: interruptores, atrás y la fila de Ajustes', () => {
  it('la primera vez los interruptores parten apagados, aunque haya algo guardado', () => {
    expect(interruptoresIniciales('inicio', null)).toEqual({ medir: false, anuncios: false })
    expect(interruptoresIniciales('inicio', resp(true, true))).toEqual({ medir: false, anuncios: false })
  })
  it('desde Ajustes, como quedó la respuesta; sin respuesta, apagados', () => {
    expect(interruptoresIniciales('ajustes', resp(true, false))).toEqual({ medir: true, anuncios: false })
    expect(interruptoresIniciales('ajustes', null)).toEqual({ medir: false, anuncios: false })
  })
  it('el atrás: la primera vez es Rechazar; desde Ajustes, cerrar', () => {
    expect(accionDelAtras('inicio')).toBe('rechazar')
    expect(accionDelAtras('ajustes')).toBe('cerrar')
  })
  it('la fila se ve con requerido true o con una respuesta guardada', () => {
    expect(filaPrivacidadVisible(true)).toBe(true)
    expect(filaPrivacidadVisible(false)).toBe(false)
    expect(filaPrivacidadVisible(null)).toBe(false)
    guardar(resp(false, false))
    expect(filaPrivacidadVisible(false)).toBe(true)
    expect(filaPrivacidadVisible(null)).toBe(true)
  })
})
