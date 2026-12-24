// TAREA 96 -05-10-2026-: EL FILTRO VIAJA AL GUARDAR. De trayectoria, a través de <App>, con el mismo
// nativo fingido de la tarea 87 -ayudaTarea87Nativo.ts-: se abre la toma, se elige el filtro como la
// persona y se mira la receta que recibe CamaraNativa. Solo lógica: qué se manda y qué se recuerda; ni
// posiciones ni presencia de controles -docs/lo-que-hay-que-saber.txt, regla del comienzo-.
import { describe, test, expect, beforeEach, vi } from 'vitest'
import { screen, fireEvent, act, cleanup } from '@testing-library/react'
import 'fake-indexeddb/auto'
import type { ResumenGrabacion } from '../datos/modelo'
// -subtítulos y color, parte 3- La receta lleva la matriz y las curvas de tonos.json. Antes:
// import { matrizDeTono, matrizParaMedia3, valoresFeColorMatrix } from '../lib/filtros'
import { datosDeTono, matrizDeTono, valoresFeColorMatrix } from '../lib/filtros'

const h = vi.hoisted(() => ({ tomas: [] as ResumenGrabacion[], estado: null as any }))

vi.mock('@capacitor/core', async () => {
  const actual = await vi.importActual<typeof import('@capacitor/core')>('@capacitor/core')
  const ayuda = await import('./ayudaTarea87Nativo')
  h.estado = ayuda.estadoNativoNuevo()
  return {
    ...actual,
    registerPlugin: (nombre: string, impl?: any) =>
      nombre === 'CamaraNativa' ? ayuda.camaraNativaFingida(h.estado) : (actual.registerPlugin as any)(nombre, impl)
  }
})
vi.mock('@capgo/camera-preview', () => ({
  CameraPreview: { start: vi.fn(), stop: vi.fn(), setOpacity: vi.fn(), setPreviewSize: vi.fn() }
}))
vi.mock('../datos/RepositorioGrabacionesMemoria', async () => {
  const real = await vi.importActual<typeof import('../datos/RepositorioGrabacionesMemoria')>('../datos/RepositorioGrabacionesMemoria')
  class ConTomas extends real.RepositorioGrabacionesMemoria {
    constructor() {
      super()
      for (const g of h.tomas) void this.guardar(g)
    }
  }
  return { RepositorioGrabacionesMemoria: ConTomas }
})

import { abrirTomaEnApp, elegirEstilo, esperar, recetaQueLlego, tomaDePrueba } from './ayudaTarea87'

function reiniciar() {
  cleanup()
  localStorage.clear()
  const e = h.estado
  e.llamadas.length = 0
  e.apkViejo = false
  e.analisis = null
  e.retenerGuardado = false
  e.soltar.length = 0
  e.guardadoFalla = null
  e.compartirFalla = null
  h.tomas.length = 0
}

async function elegirFiltro(tono: string) {
  await act(async () => { fireEvent.click(screen.getByTestId('btn-filtro')) })
  await act(async () => { fireEvent.click(screen.getByTestId(`filtro-${tono}`)) })
}

async function guardar() {
  await act(async () => { fireEvent.click(screen.getByTestId('guardar-galeria-desde-reproductor')) })
  await esperar(50)
}

describe('Tarea 96: el filtro de la toma', () => {
  beforeEach(reiniciar)

  test('ELEGIR CÁLIDO Y GUARDAR MANDA LA MATRIZ DE CÁLIDO, aunque no haya subtítulos', async () => {
    h.tomas.push(tomaDePrueba({ orientacion: 'vertical' }))
    await abrirTomaEnApp('008a7133')
    await elegirEstilo('No')
    await elegirFiltro('calido')
    await guardar()
    const receta = recetaQueLlego(h.estado)
    expect(receta).not.toBeNull()
    expect(receta.estilo).toBe('no')
    expect(receta.filtro.tono).toBe('calido')
    // -parte 3- La matriz de 12, las tres curvas y la intensidad en que parte, 75. Antes:
    // // Los 16 números, no solo el tono.
    // expect(receta.filtro.matriz).toEqual(matrizParaMedia3(matrizDeTono('calido')))
    expect(receta.filtro.matriz).toEqual(datosDeTono('calido')!.matriz)
    expect(receta.filtro.curvas).toEqual(datosDeTono('calido')!.curvas)
    expect(receta.filtro.intensidad).toBe(0.75)
    const nombres = h.estado.llamadas.map(([n]: [string]) => n)
    expect(nombres).not.toContain('guardarEnGaleria')
  })

  test('CON NATURAL Y SIN SUBTÍTULOS SIGUE SIENDO COPIA', async () => {
    h.tomas.push(tomaDePrueba({ orientacion: 'vertical' }))
    await abrirTomaEnApp('008a7133')
    await elegirEstilo('No')
    await elegirFiltro('natural')
    await guardar()
    const nombres = h.estado.llamadas.map(([n]: [string]) => n)
    expect(nombres).toContain('guardarEnGaleria')
    expect(nombres).not.toContain('exportarToma')
  })

  // -tomas-largas, 15-10-2026- Cada toma parte en Natural: el filtro ya no se recuerda.
  // Antes: test('el filtro elegido se recuerda en sigo_filtro y el video lo lleva con la matriz de B/N', ...
  //   expect(JSON.parse(localStorage.getItem('sigo_filtro')!)).toEqual({ version: 1, tono: 'bn' })
  test('el filtro elegido NO se recuerda en sigo_filtro y el video lo lleva con la matriz de B/N', async () => {
    h.tomas.push(tomaDePrueba({ orientacion: 'vertical' }))
    await abrirTomaEnApp('008a7133')
    await elegirFiltro('bn')
    expect(localStorage.getItem('sigo_filtro')).toBeNull()
    const raiz = screen.getByTestId('reproductor-grabacion')
    const video = raiz.querySelector('[data-testid="video-grabacion"]') as HTMLVideoElement
    // -parte 3- El video lleva su propio filtro, con la intensidad en el nombre. Antes:
    // expect(video.style.filter).toBe('url(#filtro-sigo-bn)')
    // const fe = raiz.querySelector('#filtro-sigo-bn feColorMatrix')
    // expect(fe?.getAttribute('values')).toBe(valoresFeColorMatrix(matrizDeTono('bn')))
    // expect(raiz.querySelector('#filtro-sigo-bn')?.getAttribute('color-interpolation-filters')).toBe('sRGB')
    expect(video.style.filter).toBe('url(#filtro-sigo-video-bn-75)')
    const fe = raiz.querySelector('#filtro-sigo-video-bn-75 feColorMatrix')
    expect(fe?.getAttribute('values')).toBe(valoresFeColorMatrix(matrizDeTono('bn')))
    expect(raiz.querySelector('#filtro-sigo-video-bn-75')?.getAttribute('color-interpolation-filters')).toBe('sRGB')
  })

  test('una toma guardada no lleva filtro encima: la copia de la galería ya lo trae', async () => {
    localStorage.setItem('sigo_filtro', JSON.stringify({ version: 1, tono: 'bn' }))
    h.tomas.push(tomaDePrueba({ orientacion: 'vertical', galeriaUri: 'content://media/1', ruta: 'content://media/1' }))
    // Guardada: sin ficha de Subtítulos que esperar.
    await abrirTomaEnApp('008a7133', false)
    const raiz = await screen.findByTestId('reproductor-grabacion')
    const video = raiz.querySelector('[data-testid="video-grabacion"]') as HTMLVideoElement
    expect(video.style.filter).toBe('')
  })
  // -subtítulos y color, 24-12-2026, parte 3- LA INTENSIDAD. Parte en 75 con cada tono, cambiar de tono
  // la vuelve a 75 y en 0 la toma se copia tal cual, como con Natural.
  test('la intensidad parte en 75, vuelve a 75 al cambiar de tono y cambia el filtro del video al tiro', async () => {
    h.tomas.push(tomaDePrueba({ orientacion: 'vertical' }))
    await abrirTomaEnApp('008a7133')
    expect(screen.queryByTestId('barra-intensidad')).toBeNull()
    await elegirFiltro('calido')
    const barra = screen.getByTestId('barra-intensidad') as HTMLInputElement
    expect(barra.value).toBe('75')
    expect(barra.min).toBe('0')
    expect(barra.max).toBe('100')
    expect(barra.step).toBe('5')
    await act(async () => { fireEvent.change(barra, { target: { value: '40' } }) })
    expect(screen.getByTestId('valor-intensidad').textContent).toBe('40')
    const video = screen.getByTestId('reproductor-grabacion').querySelector('[data-testid="video-grabacion"]') as HTMLVideoElement
    expect(video.style.filter).toBe('url(#filtro-sigo-video-calido-40)')
    await act(async () => { fireEvent.click(screen.getByTestId('filtro-vivo')) })
    expect((screen.getByTestId('barra-intensidad') as HTMLInputElement).value).toBe('75')
    await act(async () => { fireEvent.click(screen.getByTestId('filtro-natural')) })
    expect(screen.queryByTestId('barra-intensidad')).toBeNull()
  })

  test('con un tono en 0 la toma se copia sin recodificar, como con Natural', async () => {
    h.tomas.push(tomaDePrueba({ orientacion: 'vertical' }))
    await abrirTomaEnApp('008a7133')
    await elegirEstilo('No')
    await elegirFiltro('cine')
    await act(async () => { fireEvent.change(screen.getByTestId('barra-intensidad'), { target: { value: '0' } }) })
    const video = screen.getByTestId('reproductor-grabacion').querySelector('[data-testid="video-grabacion"]') as HTMLVideoElement
    expect(video.style.filter).toBe('')
    await guardar()
    const nombres = h.estado.llamadas.map(([n]: [string]) => n)
    expect(nombres).toContain('guardarEnGaleria')
    expect(nombres).not.toContain('exportarToma')
  })
})
