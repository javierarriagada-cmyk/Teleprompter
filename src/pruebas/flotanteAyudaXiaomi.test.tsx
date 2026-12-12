// -12-12-2026, encargo 1 de Duet: Xiaomi- LA LÍNEA DE APPS DESCARGADAS EN EL AVISO «Lee sobre otras apps».
// En Xiaomi, Android niega la página del servicio de Sigo -«Permission Denial»- y el plugin cae a la lista general de
// Accesibilidad, que no muestra a Sigo: el interruptor está en Apps descargadas. El plugin avisa con paginaNegada y el
// aviso suma una línea, en cualquier teléfono que niegue la página -decisión de Javier-. Con la página negada aparece
// la línea; con la página abierta, no. Solo lógica y texto: nada de posiciones ni orden en pantalla, eso lo mira Javier en el teléfono.
import React from 'react'
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'
import 'fake-indexeddb/auto'
import { siguienteHojaFlotante, ayudaAppsDescargadas, type HojaFlotante } from '../lib/flotante'

const h = vi.hoisted(() => ({ respuesta: { pagina: 'ACCESSIBILITY_DETAILS_SETTINGS', paginaNegada: false } as { pagina: string; paginaNegada?: boolean } }))

vi.mock('@capacitor/core', async () => {
  const actual = await vi.importActual<typeof import('@capacitor/core')>('@capacitor/core')
  return { ...actual, Capacitor: { ...actual.Capacitor, isNativePlatform: () => true } }
})
vi.mock('../lib/ventanaDePrueba', () => ({
  VentanaDePrueba: {
    addListener: vi.fn(async () => ({ remove: async () => {} })),
    estado: vi.fn(async () => ({ accesibilidad: false })),
    preferencias: vi.fn(async () => ({ transparencia: 16, fontSize: 24, anchoVentana: 358 })),
    guardarPreferencias: vi.fn(async () => {}),
    abrirAjustesAccesibilidad: vi.fn(async () => h.respuesta),
    abrir: vi.fn(async () => ({ sesion: 1 })),
    enviar: vi.fn(async () => {}),
    cerrar: vi.fn(async () => {})
  }
}))

import App from '../App'
import { RepositorioMemoria } from '../datos/RepositorioMemoria'
import { MotorFake } from '../motor/MotorFake'
import { Guion } from '../datos/modelo'
import { t } from '../textos'

const esperar = (ms = 50) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })

describe('la hoja: paginaNegada', () => {
  function avisoEsperando(): HojaFlotante {
    const hoja = siguienteHojaFlotante(null, { tipo: 'empezar', accesibilidad: false })
    return siguienteHojaFlotante(hoja, { tipo: 'abrirAjustes' })
  }
  test('página negada: aparece la línea, y sigue al volver con el servicio inactivo', () => {
    let hoja = siguienteHojaFlotante(avisoEsperando(), { tipo: 'ajustesAbiertos', paginaNegada: true })
    expect(ayudaAppsDescargadas(hoja)).toBe(true)
    hoja = siguienteHojaFlotante(hoja, { tipo: 'volver', accesibilidad: false })
    expect(hoja).toEqual({ tipo: 'autorizacion', inactivo: true, esperando: false, paginaNegada: true })
    expect(ayudaAppsDescargadas(hoja)).toBe(true)
  })
  test('la respuesta puede llegar después de volver: la línea aparece igual', () => {
    let hoja = siguienteHojaFlotante(avisoEsperando(), { tipo: 'volver', accesibilidad: false })
    hoja = siguienteHojaFlotante(hoja, { tipo: 'ajustesAbiertos', paginaNegada: true })
    expect(ayudaAppsDescargadas(hoja)).toBe(true)
  })
  test('página abierta: no aparece la línea y la hoja es la de siempre', () => {
    let hoja = siguienteHojaFlotante(avisoEsperando(), { tipo: 'ajustesAbiertos', paginaNegada: false })
    expect(hoja).toEqual({ tipo: 'autorizacion', inactivo: false, esperando: true })
    expect(ayudaAppsDescargadas(hoja)).toBe(false)
    hoja = siguienteHojaFlotante(hoja, { tipo: 'volver', accesibilidad: false })
    expect(hoja).toEqual({ tipo: 'autorizacion', inactivo: true, esperando: false })
    expect(ayudaAppsDescargadas(hoja)).toBe(false)
  })
  test('un reintento con la página abierta quita la línea; activo va a la preparación', () => {
    let hoja = siguienteHojaFlotante(avisoEsperando(), { tipo: 'ajustesAbiertos', paginaNegada: true })
    hoja = siguienteHojaFlotante(hoja, { tipo: 'ajustesAbiertos', paginaNegada: false })
    expect(ayudaAppsDescargadas(hoja)).toBe(false)
    hoja = siguienteHojaFlotante(siguienteHojaFlotante(avisoEsperando(), { tipo: 'ajustesAbiertos', paginaNegada: true }), { tipo: 'volver', accesibilidad: true })
    expect(hoja).toEqual({ tipo: 'preparacion' })
    expect(ayudaAppsDescargadas(hoja)).toBe(false)
  })
  test('la respuesta fuera del aviso no cambia nada', () => {
    expect(siguienteHojaFlotante(null, { tipo: 'ajustesAbiertos', paginaNegada: true })).toBeNull()
    const prep: HojaFlotante = { tipo: 'preparacion' }
    expect(siguienteHojaFlotante(prep, { tipo: 'ajustesAbiertos', paginaNegada: true })).toBe(prep)
  })
})

const guionCorto: Guion = {
  id: 'g-x', titulo: 'Xiaomi', idioma: 'es', creado: 0, modificado: 0, archivado: false,
  bloques: [{ id: 'b1', nombre: '', texto: 'hola lee esto en voz alta con calma como si se lo contaras a alguien que te escucha' }]
}

describe('a través de <App>: «Abrir Accesibilidad» y la línea', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(console, 'info').mockImplementation(() => {})
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  async function abrirAvisoYAccesibilidad() {
    const repo = new RepositorioMemoria()
    await repo.guardar(guionCorto)
    render(<App repoOverride={repo} motor={new MotorFake()} />)
    fireEvent.click(await screen.findByTestId('btn-leer-tarjeta'))
    fireEvent.click(await screen.findByTestId('selector-flotante'))
    await esperar(30)
    fireEvent.click(screen.getByTestId('btn-empezar-toma'))
    await esperar(80)
    expect(document.querySelector('.hoja-flotante-autorizacion')).not.toBeNull()
    expect(screen.queryByTestId('ayuda-apps-descargadas')).toBeNull()
    fireEvent.click(screen.getByText(t('abrirAccesibilidad')))
    await esperar(50)
  }

  test('con la página negada, el aviso muestra la línea', async () => {
    h.respuesta = { pagina: 'ACTION_ACCESSIBILITY_SETTINGS', paginaNegada: true }
    await abrirAvisoYAccesibilidad()
    const linea = screen.getByTestId('ayuda-apps-descargadas')
    expect(linea.textContent).toBe(t('accesibilidadFlotanteAppsDescargadas'))
  }, 20000)

  test('con la página abierta, el aviso no cambia', async () => {
    h.respuesta = { pagina: 'ACCESSIBILITY_DETAILS_SETTINGS', paginaNegada: false }
    await abrirAvisoYAccesibilidad()
    expect(screen.queryByTestId('ayuda-apps-descargadas')).toBeNull()
  }, 20000)

  test('una APK sin paginaNegada deja el aviso como estaba', async () => {
    h.respuesta = { pagina: 'ACTION_ACCESSIBILITY_SETTINGS' }
    await abrirAvisoYAccesibilidad()
    expect(screen.queryByTestId('ayuda-apps-descargadas')).toBeNull()
  }, 20000)
})
