// EL EDITOR PARTE ARRIBA Y LA PORTADA VUELVE A SU LUGAR -cuenta-321, 22-12-2026-. Pruebas solo de lógica, a través de
// <App>. La página entera es la que se desplaza: en jsdom documentElement guarda su scrollTop, y App anota lo bajada que
// está la portada al recibir 'scroll'. Se comprueba que al entrar al editor desde la portada la página parte en 0, que
// al volver con «Guiones» se repone, y que el gesto de atrás no la repone: la portada queda arriba, como la mostró el
// gesto. Lo que se ve -cuadro a cuadro y en los cuatro tamaños- se midió en el navegador, va en el informe.
// Los fingidos del plugin del atrás, de Capacitor y de la cámara son los de atrasPredictivo.test.tsx.
import React from 'react'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, act, fireEvent, screen, cleanup } from '@testing-library/react'
import 'fake-indexeddb/auto'

const h = vi.hoisted(() => ({
  oyentes: {} as Record<string, Array<(d?: unknown) => void>>,
  hay: [] as boolean[],
  camara: [] as Array<boolean | undefined>,
  eventosCapacitor: [] as string[],
  exitApp: null as null | ((...a: unknown[]) => void),
  toggle: null as null | ((...a: unknown[]) => unknown),
  encendida: false,
  lado: 'frontal' as 'frontal' | 'trasera',
  salidas: 0,
  salirFalla: false
}))

vi.mock('@capacitor/app', () => {
  const exitApp = vi.fn()
  const toggleBackButtonHandler = vi.fn().mockResolvedValue(undefined)
  h.exitApp = exitApp
  h.toggle = toggleBackButtonHandler
  return {
    App: {
      addListener: (evento: string) => {
        h.eventosCapacitor.push(evento)
        return Promise.resolve({ remove: () => {} })
      },
      exitApp,
      toggleBackButtonHandler
    }
  }
})

vi.mock('../lib/atrasPredictivo', async (importOriginal) => {
  const real = await importOriginal<typeof import('../lib/atrasPredictivo')>()
  const plugin = {
    // Antes: hayAdondeVolver: async ({ hay }: { hay: boolean }) => { h.hay.push(hay) },
    hayAdondeVolver: async ({ hay, camara }: { hay: boolean; camara?: boolean }) => {
      h.hay.push(hay)
      h.camara.push(camara)
    },
    addListener: async (evento: string, cb: (d?: unknown) => void) => {
      ;(h.oyentes[evento] = h.oyentes[evento] || []).push(cb)
      return { remove: async () => {} }
    },
    // -A10, 02-12-2026- El nativo nuevo: salir como Android. Antes: el plugin fingido terminaba en addListener.
    salir: async () => {
      h.salidas++
      if (h.salirFalla) throw new Error('salir fingido que falla')
    }
  }
  return { ...real, pluginAtras: () => plugin }
})

// -corrección del PR 94- La cámara de Grabar, fingida como en tarea83-controles.test.tsx: prender y
// apagar solo cambian h.encendida, y la vista previa de Capgo no se toca.
vi.mock('@capgo/camera-preview', () => ({
  CameraPreview: {
    start: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 }),
    stop: vi.fn().mockResolvedValue(undefined),
    setOpacity: vi.fn().mockResolvedValue(undefined),
    setPreviewSize: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 })
  }
}))
vi.mock('../lib/camara', async (importOriginal) => {
  const real = await importOriginal<typeof import('../lib/camara')>()
  return {
    ...real,
    camaraEncendida: () => h.encendida,
    ladoActual: () => h.lado,
    encenderCamara: async (lado: 'frontal' | 'trasera') => { h.lado = lado; h.encendida = true },
    apagarCamara: async () => { h.encendida = false }
  }
})

import App from '../App'
import { RepositorioMemoria } from '../datos/RepositorioMemoria'

async function nativo(evento: 'inicio' | 'avance' | 'cancelado' | 'confirmado', datos?: unknown) {
  const lista = h.oyentes[evento] || []
  expect(lista.length).toBeGreaterThan(0)
  await act(async () => {
    lista[lista.length - 1](datos)
    await Promise.resolve()
  })
}
const esperar = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })
const raiz = () => document.documentElement
async function bajarA(y: number) {
  await act(async () => {
    raiz().scrollTop = y
    window.dispatchEvent(new Event('scroll'))
  })
}

async function abrirApp() {
  const repo = new RepositorioMemoria()
  await repo.guardar({
    id: 'g-desplaza', titulo: 'Desplaza', idioma: 'es', creado: Date.now(), modificado: Date.now(), archivado: false,
    bloques: [{ id: 'b1', nombre: '', texto: 'un guion de prueba para el desplazamiento de la portada' }]
  })
  render(<App repoOverride={repo} />)
  await screen.findByTestId('fila-guion-g-desplaza')
  await esperar(100)
}

describe('el editor parte arriba y la portada vuelve a su lugar', () => {
  beforeEach(() => {
    h.oyentes = {}
    h.hay = []
    h.camara = []
    h.encendida = false
    h.eventosCapacitor = []
    h.salidas = 0
    h.salirFalla = false
    localStorage.clear()
    raiz().scrollTop = 0
  })
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    raiz().scrollTop = 0
  })

  test('abrir un guion con la portada bajada deja la página en 0, y volver con «Guiones» repone lo bajada', async () => {
    await abrirApp()
    await bajarA(500)
    await act(async () => { fireEvent.click(screen.getByTestId('fila-guion-g-desplaza')) })
    await screen.findByTestId('input-titulo-guion')
    expect(raiz().scrollTop, 'el editor heredó lo bajada de la portada').toBe(0)
    // Lo que se baja en el editor no cuenta como lugar de la portada.
    await bajarA(40)
    await act(async () => { fireEvent.click(document.querySelector('.volver-guiones') as HTMLElement) })
    await esperar(50)
    expect(screen.queryByTestId('input-titulo-guion')).toBeNull()
    expect(raiz().scrollTop, 'la portada no quedó donde estaba').toBe(500)
  }, 20_000)

  test('«Nuevo guion» con la portada bajada también parte en 0', async () => {
    await abrirApp()
    await bajarA(320)
    await act(async () => { fireEvent.click(screen.getByTestId('btn-crear-guion')) })
    await screen.findByTestId('input-titulo-guion')
    expect(raiz().scrollTop).toBe(0)
  }, 20_000)

  test('con el gesto de atrás la portada queda arriba, como la mostró el gesto: no se repone', async () => {
    await abrirApp()
    await bajarA(500)
    await act(async () => { fireEvent.click(screen.getByTestId('fila-guion-g-desplaza')) })
    await screen.findByTestId('input-titulo-guion')
    await bajarA(120)
    await nativo('inicio', { borde: 'izquierdo' })
    await nativo('avance', { avance: 0.5 })
    await nativo('confirmado')
    await esperar(500)
    expect(screen.queryByTestId('input-titulo-guion')).toBeNull()
    expect(raiz().scrollTop, 'el gesto de atrás repuso lo bajada de la portada').toBe(0)
  }, 20_000)
})
