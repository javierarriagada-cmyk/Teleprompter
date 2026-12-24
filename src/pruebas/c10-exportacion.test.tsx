// -subtítulos y color, 24-12-2026, parte 2- Los estilos viejos de estas pruebas pasaron a los nuevos: Amarillo es
// Limpio, Rojo es Palabra y Formal es Caja. Lo que cada prueba comprueba no cambió, salvo donde se dice.
// C10, 01-12-2026: si el plugin rechaza con el código «exportacion», el {detalle} de
// galeriaNoSeGuardoPorque sale de galeriaDetalleExportacion, en los tres idiomas. El
// mensaje nativo no se muestra. <ReproductorGrabacion> solo, con vi.mock de
// '../lib/archivosNativos' como en tarea87-compartir.test.tsx.
import React from 'react'
import { elegirEstiloEnVisor } from './ayudaEstiloVisor'
import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest'
import { render, act, fireEvent, screen, cleanup } from '@testing-library/react'
import fs from 'fs'
import path from 'path'

const TOMA = fs.readFileSync(path.join(__dirname, 'corpus', 'toma-008a7133-palabras.motor.txt'), 'utf8')
const m = vi.hoisted(() => ({
  error: null as { message: string; code?: string } | null,
}))

vi.mock('../lib/archivosNativos', async (importOriginal) => {
  const actual: any = await importOriginal()
  const fallarOResolver = async (uri: string) => {
    if (m.error) {
      const e = new Error(m.error.message) as Error & { code?: string }
      if (m.error.code) e.code = m.error.code
      throw e
    }
    return { ok: true, uri }
  }
  return {
    ...actual,
    directorioGrabaciones: async () => '/grabaciones',
    leerTexto: async () => TOMA,
    analizarVideo: async () => { throw new Error('sin análisis') },
    guardarEnGaleria: async () => fallarOResolver('content://media/1'),
    guardarEnGaleriaConSubtitulos: async () => fallarOResolver('content://media/2'),
    exportarAGaleria: async () => fallarOResolver('content://media/3'),
    borrarArchivo: async () => {},
  }
})

import ReproductorGrabacion from '../components/ReproductorGrabacion'
import { grabacionNueva } from '../datos/modelo'
import { es } from '../textos/es'
import { en } from '../textos/en'
import { pt } from '../textos/pt'
import { t } from '../textos'
import { fijarIdioma, IdiomaApp } from '../lib/idioma'

const toma = () =>
  grabacionNueva({ id: '008a7133', tituloGuion: 'Hola', duracionMs: 66000, ruta: '/grabaciones/008a7133.mp4', orientacion: 'vertical' })

async function abrirYGuardar() {
  const onGuardadoEnGaleria = vi.fn()
  render(<ReproductorGrabacion grabacion={toma()} onCerrar={() => {}} onBorrar={() => {}} onRepetir={() => {}} onGuardadoEnGaleria={onGuardadoEnGaleria} />)
  await act(async () => { await new Promise((r) => setTimeout(r, 20)) })
  // El aria-label del estilo sigue al idioma de la app: Amarillo, Yellow, Amarelo.
  await elegirEstiloEnVisor(t('subtitulosLimpio'))
  await act(async () => {
    fireEvent.click(screen.getByTestId('guardar-galeria-desde-reproductor'))
    await new Promise((r) => setTimeout(r, 20))
  })
  return onGuardadoEnGaleria
}

describe('C10: el aviso de exportación en los tres idiomas', () => {
  beforeEach(() => {
    cleanup()
    localStorage.clear()
    m.error = null
    fijarIdioma('es')
  })

  afterEach(() => {
    fijarIdioma('es')
  })

  test('galeriaDetalleExportacion tiene el texto pedido en es, en y pt', () => {
    expect(es.galeriaDetalleExportacion).toBe('no se pudo preparar el video')
    expect(en.galeriaDetalleExportacion).toBe('the video couldn’t be prepared')
    expect(pt.galeriaDetalleExportacion).toBe('não foi possível preparar o vídeo')
  })

  test('con el código exportacion, el {detalle} sale de galeriaDetalleExportacion en los tres idiomas', async () => {
    m.error = { message: 'No se pudieron poner los subtítulos: Muxer error', code: 'exportacion' }
    const textos: Record<IdiomaApp, typeof es> = { es, en, pt }
    for (const idioma of ['es', 'en', 'pt'] as const) {
      cleanup()
      fijarIdioma(idioma)
      const onGuardadoEnGaleria = await abrirYGuardar()
      const esperado = t('galeriaNoSeGuardoPorque', { detalle: textos[idioma].galeriaDetalleExportacion })
      expect(onGuardadoEnGaleria).toHaveBeenCalledWith(false, esperado)
      expect(esperado).toContain(textos[idioma].galeriaDetalleExportacion)
      expect(esperado).not.toContain('Muxer error')
    }
  })

  test('sin el código exportacion, el detalle sigue siendo el mensaje del plugin', async () => {
    m.error = { message: 'Error al guardar en galería: disco lleno' }
    const onGuardadoEnGaleria = await abrirYGuardar()
    expect(onGuardadoEnGaleria).toHaveBeenCalledWith(
      false,
      t('galeriaNoSeGuardoPorque', { detalle: 'Error al guardar en galería: disco lleno' }),
    )
  })
})
