// ESTILOS Y FILTROS -24-12-2026, parte 3-: QUE NO SE PIERDA LA PRIMERA PALABRA. La grabación se pide cuando aparece el
// «1», un segundo antes de que termine la cuenta; todo lo demás sigue partiendo al terminarla. Si la cuenta se cancela
// con la grabación ya pedida, la toma se descarta entera -descartarTomaVideo-: no queda en la lista, no abre la
// revisión, no cuenta como toma, y volver a empezar al tiro funciona. Solo lógica: nada de posiciones ni colores.
import React from 'react'
import { describe, test, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import 'fake-indexeddb/auto'
import App from '../App'
import { RepositorioMemoria } from '../datos/RepositorioMemoria'
import { MotorFake } from '../motor/MotorFake'
import { grabacionNueva } from '../datos/modelo'
import * as tomaVideo from '../lib/tomaVideo'

vi.mock('@capgo/camera-preview', () => ({
  CameraPreview: {
    start: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 }),
    stop: vi.fn().mockResolvedValue(undefined),
    setOpacity: vi.fn().mockResolvedValue(undefined),
    setPreviewSize: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 })
  }
}))

let enCurso: string | null = null
const pedidas: Array<{ id: string; ms: number }> = []
const descartadas: string[] = []
const cortadas: string[] = []
let t0 = 0

vi.mock('../lib/tomaVideo', async () => {
  const actual = await vi.importActual<typeof import('../lib/tomaVideo')>('../lib/tomaVideo')
  return {
    ...actual,
    tomaEnCurso: () => enCurso !== null,
    idTomaEnCurso: () => enCurso,
    iniciarTomaVideo: vi.fn(async (o: { id: string }) => {
      // La toma anterior ya se descartó: si no, la cámara estaría tomada.
      expect(enCurso).toBeNull()
      pedidas.push({ id: o.id, ms: performance.now() - t0 })
      enCurso = o.id
      return true
    }),
    cortarTomaVideo: vi.fn(async () => {
      const id = enCurso || 'sin-toma'
      enCurso = null
      cortadas.push(id)
      return grabacionNueva({ id, tituloGuion: 'Guion uno', ruta: `/${id}.mp4`, duracionMs: 4000, bytes: 120000 })
    }),
    descartarTomaVideo: vi.fn(async (id: string) => {
      if (enCurso === id) enCurso = null
      descartadas.push(id)
    }),
    recuperarTomasPendientes: async (repo: { listar: () => Promise<unknown[]> }) => repo.listar()
  }
})

vi.mock('../lib/camara', async () => {
  const actual = await vi.importActual<typeof import('../lib/camara')>('../lib/camara')
  return { ...actual, camaraEncendida: () => true }
})

async function portadaConGuion() {
  const repo = new RepositorioMemoria()
  await repo.guardar({
    id: 'g-uno',
    titulo: 'Guion uno',
    idioma: 'es',
    creado: Date.now(),
    modificado: Date.now(),
    archivado: false,
    bloques: [{ id: 'b1', nombre: '', texto: 'Hola, este es el texto para la toma' }]
  })
  render(<App repoOverride={repo} motor={new MotorFake()} />)
  await screen.findByTestId('btn-leer-tarjeta')
}

const esperar = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })

async function empezar() {
  fireEvent.click(screen.getByTestId('btn-empezar-toma'))
  t0 = performance.now()
}

async function pararEnLaCuenta() {
  fireEvent.click(screen.getByTestId('teleprompter-view-container'))
  fireEvent.click(await screen.findByTestId('btn-parar-lectura'))
}

describe('Parte 3: la grabación se pide en el «1»', () => {
  beforeEach(() => {
    localStorage.clear()
    enCurso = null
    pedidas.length = 0
    descartadas.length = 0
    cortadas.length = 0
    vi.clearAllMocks()
  })

  test('con el 3 y el 2 no se pide; con el 1, sí; al terminar la cuenta no se pide otra', async () => {
    await portadaConGuion()
    fireEvent.click(screen.getByTestId('btn-grabar-tarjeta'))
    await screen.findByTestId('btn-empezar-toma')
    await empezar()
    await esperar(1500)
    expect(pedidas).toHaveLength(0)
    await esperar(700)
    expect(pedidas).toHaveLength(1)
    // Un segundo antes del final: entre el segundo 2 y el 3 de la cuenta.
    expect(pedidas[0].ms).toBeGreaterThan(1800)
    expect(pedidas[0].ms).toBeLessThan(2600)
    expect(screen.getByTestId('teleprompter-view-container').getAttribute('data-estado-toma')).not.toBe('listo')
    await esperar(1100)
    expect(pedidas).toHaveLength(1)
    expect(tomaVideo.iniciarTomaVideo).toHaveBeenCalledTimes(1)
    expect(descartadas).toHaveLength(0)
  }, 10000)

  test('PARAR EN EL «1» NO DEJA RASTRO: se descarta esa misma toma, no se guarda, no abre la revisión; y volver a empezar al tiro funciona', async () => {
    await portadaConGuion()
    fireEvent.click(screen.getByTestId('btn-grabar-tarjeta'))
    await screen.findByTestId('btn-empezar-toma')
    await empezar()
    await esperar(2200)
    expect(pedidas).toHaveLength(1)
    await pararEnLaCuenta()
    await waitFor(() => expect(descartadas).toEqual([pedidas[0].id]))
    // Ningún otro corte la guardó, y no hay revisión ni toma en la lista.
    expect(cortadas).toHaveLength(0)
    expect(screen.queryByTestId('reproductor-grabacion')).toBeNull()
    expect(enCurso).toBeNull()
    // Ni dice que se grabó algo.
    expect(screen.getByTestId('region-aviso').textContent).not.toMatch(/Grabado/)
    // Otra vez, al tiro, y ahora hasta el final.
    await waitFor(() => expect(screen.getByTestId('teleprompter-view-container').getAttribute('data-estado-toma')).toBe('listo'))
    await empezar()
    await esperar(3300)
    expect(pedidas).toHaveLength(2)
    expect(pedidas[1].id).not.toBe(pedidas[0].id)
    expect(enCurso).toBe(pedidas[1].id)
    expect(descartadas).toHaveLength(1)
  }, 15000)

  test('parar ANTES del «1» no pide nada ni descarta nada', async () => {
    await portadaConGuion()
    fireEvent.click(screen.getByTestId('btn-grabar-tarjeta'))
    await screen.findByTestId('btn-empezar-toma')
    await empezar()
    await esperar(800)
    await pararEnLaCuenta()
    await esperar(2500)
    expect(pedidas).toHaveLength(0)
    expect(descartadas).toHaveLength(0)
  }, 10000)
})
