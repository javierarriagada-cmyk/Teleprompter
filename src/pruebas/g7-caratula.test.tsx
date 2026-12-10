// ORDEN G7, PARTE 2 -10-12-2026-: la carátula de una toma guardada sale de la copia de la galería. <ReproductorGrabacion>
// solo, con vi.mock de '../lib/archivosNativos' como en tarea88-visor.test.tsx. Lo que se mira: que el onCambio del
// guardado lleve la rutaMiniatura nueva cuando extraerMiniatura responde -y la vieja se borre después-, y la vieja
// cuando falla -sin borrar nada y con su console.warn('[miniatura]')-. También el momento: sobre la copia cortada.
import React from 'react'
import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest'
import { render, act, fireEvent, screen, cleanup } from '@testing-library/react'
import fs from 'fs'
import path from 'path'

const TOMA = fs.readFileSync(path.join(__dirname, 'corpus', 'toma-008a7133-palabras.motor.txt'), 'utf8')
const m = vi.hoisted(() => ({ llamadas: [] as any[], miniaturaFalla: false }))

vi.mock('../lib/archivosNativos', async (importOriginal) => {
  const actual: any = await importOriginal()
  return {
    ...actual,
    directorioGrabaciones: async () => '/grabaciones',
    leerTexto: async () => TOMA,
    analizarVideo: async () => { throw new Error('sin análisis') },
    guardarEnGaleria: async (ruta: string) => { m.llamadas.push(['tal cual', ruta]); return { ok: true, uri: 'content://media/1' } },
    guardarEnGaleriaConSubtitulos: async (ruta: string) => { m.llamadas.push(['quemada', ruta]); return { ok: true, uri: 'content://media/2' } },
    exportarAGaleria: async (ruta: string) => { m.llamadas.push(['receta', ruta]); return { ok: true, uri: 'content://media/3' } },
    extraerMiniatura: async (ruta: string, destino: string, atMs: number) => {
      m.llamadas.push(['miniatura', ruta, destino, atMs])
      if (m.miniaturaFalla) throw new Error('no hay cuadro')
      return destino
    },
    borrarArchivo: async (ruta: string) => { m.llamadas.push(['borrar', ruta]) },
    compartirDeGaleria: async () => {}
  }
})

import ReproductorGrabacion from '../components/ReproductorGrabacion'
import { grabacionNueva, ResumenGrabacion } from '../datos/modelo'

const VIEJA = '/grabaciones/008a7133.jpg'
const toma = (extra: Partial<ResumenGrabacion> = {}) =>
  grabacionNueva({ id: '008a7133', tituloGuion: 'Hola', duracionMs: 66000, ruta: '/grabaciones/008a7133.mp4', rutaMiniatura: VIEJA, orientacion: 'vertical', ...extra })

async function guardar(g: ResumenGrabacion) {
  const onCambio = vi.fn()
  render(<ReproductorGrabacion grabacion={g} onCerrar={() => {}} onBorrar={() => {}} onRepetir={() => {}} onCambio={onCambio} onGuardadoEnGaleria={() => {}} />)
  await act(async () => { await new Promise((r) => setTimeout(r, 20)) })
  await act(async () => {
    fireEvent.click(screen.getByTestId('guardar-galeria-desde-reproductor'))
    await new Promise((r) => setTimeout(r, 20))
  })
  return onCambio
}

let avisos: unknown[][] = []
beforeEach(() => {
  cleanup()
  localStorage.clear()
  m.llamadas.length = 0
  m.miniaturaFalla = false
  avisos = []
  vi.spyOn(console, 'warn').mockImplementation((...a: unknown[]) => { avisos.push(a) })
})
afterEach(() => { vi.restoreAllMocks() })

describe('G7 parte 2: la carátula de la toma guardada', () => {
  test('si extraerMiniatura responde, onCambio lleva la carátula nueva, sacada de la copia, y la vieja se borra', async () => {
    const onCambio = await guardar(toma())
    const nueva = '/grabaciones/008a7133-guardada.jpg'
    expect(m.llamadas).toContainEqual(['miniatura', 'content://media/1', nueva, 3000])
    expect(onCambio).toHaveBeenCalledWith(expect.objectContaining({ galeriaUri: 'content://media/1', rutaMiniatura: nueva }))
    expect(m.llamadas).toContainEqual(['borrar', VIEJA])
    expect(avisos.some((a) => a[0] === '[miniatura]')).toBe(false)
  })

  test('si extraerMiniatura falla, onCambio lleva la vieja, no se borra y queda el aviso [miniatura]', async () => {
    m.miniaturaFalla = true
    const onCambio = await guardar(toma())
    expect(onCambio).toHaveBeenCalledWith(expect.objectContaining({ galeriaUri: 'content://media/1', rutaMiniatura: VIEJA }))
    expect(m.llamadas).not.toContainEqual(['borrar', VIEJA])
    expect(avisos.some((a) => a[0] === '[miniatura]')).toBe(true)
  })

  test('con la copia cortada, el momento va sobre la duración final y no sobre el archivo con pausas', async () => {
    // Pausa de 0 a 10 s: en el archivo el primer tramo que queda parte a los 10 s -msDeMiniatura daría 13000-; la
    // copia ya va cortada y dura 56 s, así que el cuadro va a los 3 s de la copia.
    const onCambio = await guardar(toma({ pausas: [{ desdeMs: 0, hastaMs: 10000, origen: 'boton' }] }))
    expect(m.llamadas).toContainEqual(['miniatura', 'content://media/3', '/grabaciones/008a7133-guardada.jpg', 3000])
    expect(onCambio).toHaveBeenCalledWith(expect.objectContaining({ duracionMs: 56000, rutaMiniatura: '/grabaciones/008a7133-guardada.jpg' }))
  })

  test('sin pausas, una toma corta lleva el cuadro a su mitad, como al grabar', async () => {
    await guardar(toma({ duracionMs: 4000 }))
    expect(m.llamadas).toContainEqual(['miniatura', 'content://media/1', '/grabaciones/008a7133-guardada.jpg', 2000])
  })
})
