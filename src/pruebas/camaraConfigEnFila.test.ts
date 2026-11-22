// RESGUARDO DE LA CÁMARA -21-11-2026, orden «Resguardo de la cámara», punto 2-. lib/camara.ts, actualizarConfigCamara:
// entra en la fila de la cámara -enColaCamara-, igual que encenderCamara y apagarCamara. En Play, la 1.1 (810) se cerraba
// con NullPointerException en @capgo/camera-preview cuando un apagado corría mientras setPreviewSize seguía pendiente.
// El simulacro de @capgo/camera-preview es el mismo de camaraCierreConfirmado.test.ts; aquí setPreviewSize y stop()
// quedan en manos de la prueba -promesas controladas- para que el cruce se vea.
// Antes -hasta el 21-11-2026, revisión del PR #178-: import { describe, test, expect, vi, beforeEach } from 'vitest'
// Razón: la prueba de la fila trabada usa relojes simulados y los suelta en afterEach.
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'

const stop = vi.hoisted(() => ({ impl: async () => {} }))
vi.mock('@capgo/camera-preview', () => ({
  CameraPreview: {
    start: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 }),
    stop: vi.fn(() => stop.impl()),
    setOpacity: vi.fn().mockResolvedValue(undefined),
    setPreviewSize: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 })
  }
}))

import { CameraPreview } from '@capgo/camera-preview'
// Antes -hasta el 21-11-2026, revisión del PR #178-:
// import { encenderCamara, apagarCamara, camaraEncendida, actualizarConfigCamara } from '../lib/camara'
import { encenderCamara, apagarCamara, camaraEncendida, actualizarConfigCamara, ESPERA_MAXIMA_TAMANO_MS } from '../lib/camara'

const ok = { width: 360, height: 640, x: 0, y: 0 }
const pausa = (ms = 20) => new Promise((r) => setTimeout(r, ms))

describe('actualizarConfigCamara va en la fila de la cámara', () => {
  beforeEach(async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    stop.impl = async () => {}
    await apagarCamara()
    await encenderCamara('frontal')
    expect(camaraEncendida()).toBe(true)
    vi.mocked(CameraPreview.stop).mockClear()
    vi.mocked(CameraPreview.setOpacity).mockClear()
    vi.mocked(CameraPreview.setPreviewSize).mockClear()
  })

  // Esta es la que falla si actualizarConfigCamara sale de la fila: apagarCamara encuentra la fila vacía y llama a
  // stop() en el acto, con setPreviewSize todavía pendiente -el cruce de Play-.
  test('con setPreviewSize todavía pendiente, apagarCamara() no llama a stop() hasta que setPreviewSize termina', async () => {
    let terminar!: (v: any) => void
    vi.mocked(CameraPreview.setPreviewSize).mockImplementationOnce(() => new Promise((r) => { terminar = r }) as any)
    const config = actualizarConfigCamara({ fondoToma: 'detras', vistaW: 360, vistaH: 640 })
    await pausa()
    expect(CameraPreview.setPreviewSize).toHaveBeenCalledTimes(1)
    const cierre = apagarCamara({ conservarSiFalla: true })
    await pausa()
    expect(CameraPreview.stop).not.toHaveBeenCalled()
    terminar(ok)
    await config
    expect(await cierre).toBe(true)
    expect(CameraPreview.stop).toHaveBeenCalledTimes(1)
    expect(camaraEncendida()).toBe(false)
  })

  test('con la cámara apagada en la fila antes de su turno, no llama ni a setOpacity ni a setPreviewSize', async () => {
    let soltar!: () => void
    stop.impl = () => new Promise<void>((r) => { soltar = r })
    const cierre = apagarCamara()
    // Se pide con la cámara todavía marcada como encendida: el apagado sigue en curso.
    expect(camaraEncendida()).toBe(true)
    const config = actualizarConfigCamara({ fondoToma: 'detras', vistaW: 360, vistaH: 640 })
    await pausa()
    soltar()
    expect(await cierre).toBe(true)
    await config
    expect(camaraEncendida()).toBe(false)
    expect(CameraPreview.setOpacity).not.toHaveBeenCalled()
    expect(CameraPreview.setPreviewSize).not.toHaveBeenCalled()
  })

  test('un rechazo de setPreviewSize se anota con console.warn y no traba la fila', async () => {
    vi.mocked(CameraPreview.setPreviewSize).mockRejectedValueOnce(new Error('Camera is not running'))
    await actualizarConfigCamara({ fondoToma: 'detras', vistaW: 360, vistaH: 640 })
    expect(console.warn).toHaveBeenCalledWith('[Camara] Error al actualizar setPreviewSize:', expect.any(Error))
    const resultado = await Promise.race([apagarCamara().then(() => 'terminó'), pausa(500).then(() => 'colgada')])
    expect(resultado).toBe('terminó')
    expect(CameraPreview.stop).toHaveBeenCalledTimes(1)
    expect(camaraEncendida()).toBe(false)
  })

  test('con la cámara encendida, el cuerpo de siempre: opacidad 1 y setPreviewSize', async () => {
    await actualizarConfigCamara({ fondoToma: 'detras', vistaW: 360, vistaH: 640 })
    expect(CameraPreview.setOpacity).toHaveBeenCalledWith({ opacity: 1 })
    expect(CameraPreview.setPreviewSize).toHaveBeenCalledTimes(1)
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  // -21-11-2026, revisión del PR #178- Falla si se saca la espera máxima: un setPreviewSize que nunca responde dejaba la
  // fila esperando para siempre y apagarCamara() no llegaba nunca a stop(). Ver ESPERA_MAXIMA_TAMANO_MS en lib/camara.ts.
  test('un setPreviewSize que nunca responde no traba la fila: a los 2 s el apagado sigue', async () => {
    vi.useFakeTimers()
    vi.mocked(CameraPreview.setPreviewSize).mockImplementationOnce(() => new Promise(() => {}) as any)
    const config = actualizarConfigCamara({ fondoToma: 'detras', vistaW: 360, vistaH: 640 })
    const cierre = apagarCamara()
    await vi.advanceTimersByTimeAsync(ESPERA_MAXIMA_TAMANO_MS - 1)
    expect(CameraPreview.stop).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    await config
    expect(await cierre).toBe(true)
    expect(CameraPreview.stop).toHaveBeenCalledTimes(1)
    expect(console.warn).toHaveBeenCalledWith('[Camara] Error al actualizar setPreviewSize:', expect.any(Error))
  })
})
