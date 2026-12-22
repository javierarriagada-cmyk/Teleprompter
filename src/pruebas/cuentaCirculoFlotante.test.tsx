// LA VENTANA FLOTANTE NO USA EL CÍRCULO -cuenta-321, 22-12-2026-. Usa el mismo CuentaRegresiva que Leer y Grabar,
// pero con la forma de siempre: el círculo lo pide App.tsx. Se renderiza la página de la ventana de verdad y se le
// manda la cuenta como se la manda lo nativo. Los fingidos son los de flotanteBandaA.test.tsx.
import React from 'react'
import { describe, test, expect, vi, afterEach } from 'vitest'
import { render, act, cleanup } from '@testing-library/react'
import 'fake-indexeddb/auto'

vi.mock('@capacitor/core', async () => {
  const actual = await vi.importActual<typeof import('@capacitor/core')>('@capacitor/core')
  return { ...actual, Capacitor: { ...actual.Capacitor, isNativePlatform: () => true } }
})
vi.mock('../lib/ventanaDePrueba', () => ({
  VentanaDePrueba: {
    addListener: vi.fn(async () => ({ remove: async () => {} })),
    estado: vi.fn(async () => ({ accesibilidad: true })),
    preferencias: vi.fn(async () => ({ transparencia: 16, fontSize: 24, anchoVentana: 358 })),
    guardarPreferencias: vi.fn(async () => {}),
    abrirAjustesAccesibilidad: vi.fn(async () => ({ pagina: 'accesibilidad' })),
    abrir: vi.fn(async () => ({ sesion: 1 })),
    enviar: vi.fn(async () => {}),
    cerrar: vi.fn(async () => {})
  }
}))

import { PaginaFlotante } from '../flotante/PaginaFlotante'

const esperar = (ms = 50) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })
function aLaPagina(m: Record<string, unknown>) {
  act(() => { window.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(m) })) })
}

describe('la ventana flotante', () => {
  afterEach(() => cleanup())

  test('4. la ventana flotante no usa el círculo: su cuenta sigue con la forma de siempre', async () => {
    render(<PaginaFlotante />)
    aLaPagina({
      tipo: 'contrato', sesion: 1, guion: 'Un guion de prueba para la ventana flotante.', idioma: 'es-ES', fontSize: 24,
      tipoFuente: 'sans', colorFondo: '#000000', colorLetra: '#FFFFFF', marginPercent: 5, columnaAngosta: false,
      lineasZona: 3, anclajeZona: 'medio', transparencia: 16, tokenInicial: 0, mostrarTiempo: true, idiomaApp: 'es'
    })
    aLaPagina({ tipo: 'geometria', sesion: 1, x: 16, y: 104, w: 358, h: 224, seguro: { l: 0, t: 32, r: 390, b: 825 } })
    aLaPagina({ tipo: 'estado', sesion: 1, cuenta: 3, enPausa: false, escuchando: false, silenciado: false })
    await esperar(50)
    const cuenta = document.querySelector('[data-testid="cuenta-regresiva"]') as HTMLElement | null
    expect(cuenta, 'la ventana flotante no mostró su cuenta').not.toBeNull()
    expect(cuenta!.getAttribute('data-forma'), 'la ventana flotante usa el círculo').toBeNull()
    expect(document.querySelector('.cuenta-circulo')).toBeNull()
    expect(cuenta!.textContent).toBe('3')
  })
})
