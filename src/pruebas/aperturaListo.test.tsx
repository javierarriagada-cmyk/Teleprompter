import React from 'react'
import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest'
import { render, act, screen, fireEvent } from '@testing-library/react'
import 'fake-indexeddb/auto'

import App, { MS_TOPE_RELEVO } from '../App'
import { CLASE_MARCA_VIAJANDO } from '../components/Entrada'
import { RepositorioMemoria } from '../datos/RepositorioMemoria'

// -apertura, 22-12-2026, encargo de la apertura, punto 1- EL AVISO DE «LISTA» SALE SIEMPRE, UNA SOLA VEZ.
// Visto en el emulador con Android 16, 2 de 2: con las animaciones del teléfono apagadas la web nunca mandaba
// Arranque.listo() y el logo se quedaba hasta el tope. Estas pruebas cuentan las llamadas a listo() a través de
// <App>: con movimiento, con movimiento reducido, fuera de la portada antes de cargar y con la carga fallando.

let llamadasListo = 0
let resolverListo: () => void = () => {}

vi.mock('@capacitor/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@capacitor/core')>()
  return {
    ...actual,
    Capacitor: {
      ...actual.Capacitor,
      isNativePlatform: () => true
    },
    registerPlugin: (name: string, options?: any) => {
      if (name === 'Arranque') {
        return {
          listo: () => {
            llamadasListo += 1
            return new Promise<void>((resolve) => { resolverListo = resolve })
          }
        }
      }
      return actual.registerPlugin(name, options)
    }
  }
})

function fingirMovimientoReducido(reducido: boolean) {
  const original = window.matchMedia
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reducido && query.includes('prefers-reduced-motion: reduce'),
    media: query, onchange: null,
    addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn()
  }))
  return () => { window.matchMedia = original }
}

async function dejarCorrer(ms: number) {
  for (let i = 0; i < Math.ceil(ms / 50); i++) {
    await act(async () => {
      await Promise.resolve()
      await vi.advanceTimersByTimeAsync(50)
    })
  }
}

describe('La apertura: el aviso de «lista» sale una vez, siempre', () => {
  beforeEach(() => {
    llamadasListo = 0
    resolverListo = () => {}
    localStorage.clear()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('con movimiento, listo() sale una vez y la entrada espera su vuelta', async () => {
    const devolver = fingirMovimientoReducido(false)
    try {
      render(<App repoOverride={new RepositorioMemoria()} />)
      await dejarCorrer(500)
      expect(llamadasListo).toBe(1)
      expect(screen.queryByTestId('capa-entrada-espejo')).not.toBeNull()
      await act(async () => { resolverListo(); await Promise.resolve() })
      await dejarCorrer(500)
      expect(llamadasListo).toBe(1)
    } finally {
      devolver()
    }
  })

  test('con movimiento reducido, listo() sale igual, una vez, y no hay viaje', async () => {
    const devolver = fingirMovimientoReducido(true)
    try {
      render(<App repoOverride={new RepositorioMemoria()} />)
      await dejarCorrer(500)
      expect(llamadasListo).toBe(1)
      expect(screen.queryByTestId('capa-entrada-espejo')).toBeNull()
      await act(async () => { resolverListo(); await Promise.resolve() })
      await dejarCorrer(500)
      expect(llamadasListo).toBe(1)
      expect(screen.queryByTestId('capa-entrada-espejo')).toBeNull()
    } finally {
      devolver()
    }
  })

  test('si la persona sale de la portada antes de cargar, listo() sale igual, una vez', async () => {
    const devolver = fingirMovimientoReducido(false)
    // Los guiones tardan: la persona abre los ajustes antes de que Sigo termine de cargar.
    const repo = new RepositorioMemoria()
    let soltarCarga: () => void = () => {}
    const cargaLenta = new Promise<void>((r) => { soltarCarga = r })
    const listarOriginal = repo.listar.bind(repo)
    let primera = true
    repo.listar = async () => {
      if (primera) { primera = false; await cargaLenta }
      return listarOriginal()
    }
    try {
      render(<App repoOverride={repo} />)
      await dejarCorrer(100)
      expect(llamadasListo).toBe(0)
      await act(async () => { fireEvent.click(screen.getByTestId('btn-menu-superior-biblioteca')) })
      expect(screen.queryByTestId('capa-entrada-espejo')).toBeNull()
      await act(async () => { soltarCarga(); await Promise.resolve() })
      await dejarCorrer(500)
      expect(llamadasListo).toBe(1)
    } finally {
      devolver()
    }
  })

  test('si falla la carga de guiones, listo() sale igual, una vez', async () => {
    const devolver = fingirMovimientoReducido(false)
    const repo = new RepositorioMemoria()
    repo.listar = async () => { throw new Error('sin base de datos') }
    try {
      render(<App repoOverride={repo} />)
      await dejarCorrer(500)
      expect(llamadasListo).toBe(1)
    } finally {
      devolver()
    }
  })

  // -apertura, 22-12-2026, punto 3- EL TOPE DE LA ENTRADA ES DE 9 S Y SE CUENTA UNA SOLA VEZ, DESDE QUE SE MONTA App.
  // Antes era de 3 s y se reiniciaba cuando cargado cambiaba: con la carga a los 2 s, se soltaba a los 5.
  test('sin respuesta de listo(), la entrada se suelta a los 9 s desde el montaje, aunque cargado cambie en medio', async () => {
    expect(MS_TOPE_RELEVO).toBe(9000)
    const devolver = fingirMovimientoReducido(false)
    const repo = new RepositorioMemoria()
    const listarOriginal = repo.listar.bind(repo)
    let primera = true
    repo.listar = async () => {
      if (primera) { primera = false; await new Promise((r) => setTimeout(r, 2000)) }
      return listarOriginal()
    }
    try {
      render(<App repoOverride={repo} />)
      await dejarCorrer(2500)
      expect(llamadasListo).toBe(1)
      await dejarCorrer(6300)
      expect(document.documentElement.classList.contains(CLASE_MARCA_VIAJANDO), 'se soltó antes de los 9 s').toBe(false)
      expect(screen.queryByTestId('capa-entrada-espejo')).not.toBeNull()
      await dejarCorrer(300)
      expect(document.documentElement.classList.contains(CLASE_MARCA_VIAJANDO), 'no se soltó a los 9 s').toBe(true)
    } finally {
      devolver()
      document.documentElement.classList.remove(CLASE_MARCA_VIAJANDO, 'entrada-en-curso')
    }
  })
})
