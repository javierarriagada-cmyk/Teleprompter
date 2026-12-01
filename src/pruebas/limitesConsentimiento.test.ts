// -orden «Consentimiento en Europa», rama consentimiento-ue, 01-12-2026- consentimiento_requerido de Remote
// Config en lib/limites.ts: solo cuenta el valor del servidor; sin red, el último recibido; si nunca hubo, null.
// Remote Config fingido.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const h = vi.hoisted(() => ({
  falla: false,
  valores: {} as Record<string, { fuente: 'remote' | 'default'; v: unknown }>
}))

vi.mock('../lib/firebaseConfig', () => ({ configuracionLista: () => true, firebaseConfig: {} }))
vi.mock('../lib/suscripcion', () => ({ tieneSuscripcion: () => false }))
vi.mock('firebase/app', () => ({ getApps: () => [{}], getApp: () => ({}), initializeApp: () => ({}) }))
vi.mock('firebase/remote-config', () => ({
  isSupported: async () => true,
  getRemoteConfig: () => ({ settings: {}, defaultConfig: {} }),
  fetchAndActivate: async () => { if (h.falla) throw new Error('sin red') ; return true },
  getValue: (_c: unknown, clave: string) => {
    const x = h.valores[clave] ?? { fuente: 'default', v: clave === 'consentimiento_requerido' ? false : 0 }
    return { getSource: () => x.fuente, asBoolean: () => x.v === true, asNumber: () => Number(x.v) }
  }
}))

import { CLAVE_ULTIMO_REQUERIDO, cargarLimites, consentimientoRequerido, olvidarLimites } from '../lib/limites'

beforeEach(() => {
  localStorage.clear()
  olvidarLimites()
  h.falla = false
  h.valores = {}
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => { vi.restoreAllMocks() })

describe('consentimiento_requerido', () => {
  it('antes de cargar, null', () => {
    expect(consentimientoRequerido()).toBeNull()
  })
  it('true del servidor: true, y se guarda como el último recibido', async () => {
    h.valores.consentimiento_requerido = { fuente: 'remote', v: true }
    await cargarLimites()
    expect(consentimientoRequerido()).toBe(true)
    expect(localStorage.getItem(CLAVE_ULTIMO_REQUERIDO)).toBe('1')
  })
  it('false del servidor: false', async () => {
    h.valores.consentimiento_requerido = { fuente: 'remote', v: false }
    await cargarLimites()
    expect(consentimientoRequerido()).toBe(false)
    expect(localStorage.getItem(CLAVE_ULTIMO_REQUERIDO)).toBe('0')
  })
  it('el valor de omisión no cuenta -falta en la consola-: null', async () => {
    await cargarLimites()
    expect(consentimientoRequerido()).toBeNull()
  })
  it('sin red: el último recibido', async () => {
    localStorage.setItem(CLAVE_ULTIMO_REQUERIDO, '1')
    h.falla = true
    await cargarLimites()
    expect(consentimientoRequerido()).toBe(true)
  })
  it('sin red y sin uno anterior: null', async () => {
    h.falla = true
    await cargarLimites()
    expect(consentimientoRequerido()).toBeNull()
  })
})
