import React from 'react'
import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest'
import { render, act, screen } from '@testing-library/react'
import 'fake-indexeddb/auto'

import App from '../App'
import { RepositorioMemoria } from '../datos/RepositorioMemoria'
import { t } from '../textos'

// -apertura, 22-12-2026, encargo de la apertura, punto 2, a través de <App>- Sigo queda lista apenas están los
// guiones y la lista guardada de tomas: la revisión de tomas no la detiene. Y mientras no se sabe si hay guiones o
// tomas, la portada no dice que no hay.

let llamadasListo = 0
let revisionesEmpezadas = 0
let nativo = true

vi.mock('@capacitor/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@capacitor/core')>()
  return {
    ...actual,
    Capacitor: {
      ...actual.Capacitor,
      isNativePlatform: () => nativo
    },
    registerPlugin: (name: string, options?: any) => {
      if (name === 'Arranque') {
        return { listo: () => { llamadasListo += 1; return new Promise<void>(() => {}) } }
      }
      return actual.registerPlugin(name, options)
    }
  }
})

// La revisión de tomas no termina nunca: si la apertura la esperara, Sigo no quedaría lista.
vi.mock('../lib/tomaVideo', async () => {
  const actual = await vi.importActual<typeof import('../lib/tomaVideo')>('../lib/tomaVideo')
  return {
    ...actual,
    recuperarTomasPendientes: () => { revisionesEmpezadas += 1; return new Promise(() => {}) }
  }
})

async function dejarCorrer(ms: number) {
  for (let i = 0; i < Math.ceil(ms / 50); i++) {
    await act(async () => {
      await Promise.resolve()
      await vi.advanceTimersByTimeAsync(50)
    })
  }
}

describe('La apertura: Sigo lista sin esperar la revisión de tomas', () => {
  beforeEach(() => {
    llamadasListo = 0
    revisionesEmpezadas = 0
    nativo = true
    localStorage.clear()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('con la revisión de tomas sin terminar, Sigo queda lista: listo() sale y la portada está', async () => {
    render(<App repoOverride={new RepositorioMemoria()} />)
    await dejarCorrer(500)
    expect(revisionesEmpezadas).toBe(1)
    expect(llamadasListo).toBe(1)
    expect(screen.getByTestId('tarjeta-lectura-portada')).toBeTruthy()
  })

  test('sin guiones cargados todavía no dice «Sin guiones» ni que no hay tomas; cargados y vacíos, sí', async () => {
    nativo = false
    const repo = new RepositorioMemoria()
    let soltarCarga: () => void = () => {}
    const cargaLenta = new Promise<void>((r) => { soltarCarga = r })
    const listarOriginal = repo.listar.bind(repo)
    let primera = true
    repo.listar = async () => {
      if (primera) { primera = false; await cargaLenta }
      return listarOriginal()
    }
    render(<App repoOverride={repo} />)
    await dejarCorrer(200)
    const tarjeta = screen.getByTestId('tarjeta-lectura-portada')
    expect(tarjeta.getAttribute('data-en-espera')).toBe('si')
    expect(tarjeta.textContent).not.toContain(t('sinGuiones'))
    expect(screen.queryByTestId('videos-vacio')).toBeNull()
    expect(document.body.textContent).not.toContain(t('videosVacioUnaLinea'))

    await act(async () => { soltarCarga(); await Promise.resolve() })
    await dejarCorrer(300)
    const despues = screen.getByTestId('tarjeta-lectura-portada')
    expect(despues.getAttribute('data-en-espera')).toBeNull()
    expect(despues.textContent).toContain(t('sinGuiones'))
    expect(screen.queryByTestId('videos-vacio')).not.toBeNull()
  })
})
