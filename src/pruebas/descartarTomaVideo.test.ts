// ESTILOS Y FILTROS -24-12-2026, parte 3-: DESCARTAR LA TOMA PEDIDA EN EL «1». descartarTomaVideo corta la toma si es la
// que está andando y borra todo lo suyo -video, sidecar, registros, miniatura-; si la cámara no alcanzó a partir, borra
// el sidecar incompleto que dejó iniciarTomaVideo. Después no queda toma andando y la siguiente puede empezar.
import { describe, test, expect, vi, beforeEach } from 'vitest'

const estado = { fallaInicio: false }
const borrados: string[] = []
const escritos = new Map<string, string>()

vi.mock('@capacitor/core', async () => {
  const actual = await vi.importActual<typeof import('@capacitor/core')>('@capacitor/core')
  return { ...actual, Capacitor: { ...actual.Capacitor, isNativePlatform: () => true } }
})

vi.mock('../lib/camara', () => ({
  camaraEncendida: () => true,
  empezarGrabacionVideo: async () => { if (estado.fallaInicio) throw new Error('la cámara no partió') },
  grabacionNativaEnCurso: () => true,
  cortarGrabacionVideo: async () => 'file:///plugin/video_1.mp4',
  errorDelUltimoCorte: () => null,
  ceroDelVideo: async () => ({ cero: null })
}))

vi.mock('../lib/archivosNativos', () => ({
  directorioGrabaciones: async () => '/grabaciones',
  juntos: (a: string, b: string) => `${a}/${b}`,
  escribirTexto: async (ruta: string, texto: string) => { escritos.set(ruta, texto) },
  leerTexto: async () => '',
  listarDirectorio: async () => [],
  borrarArchivo: async (ruta: string) => { if (ruta) borrados.push(ruta) },
  buscarMp4Recientes: async () => [],
  moverArchivo: async (_de: string, a: string) => a,
  analizarVideo: async () => ({ duracionMs: 1200, bytes: 50000, tienePistaAudio: true, nivelRmsDb: -20 }),
  bytesDe: async () => 50000,
  extraerMiniatura: async (_r: string, destino: string) => destino
}))

describe('descartarTomaVideo', () => {
  beforeEach(() => {
    borrados.length = 0
    escritos.clear()
    estado.fallaInicio = false
  })

  test('corta la toma andando y borra su video, su sidecar y sus registros; después se puede empezar otra', async () => {
    const { iniciarTomaVideo, descartarTomaVideo, tomaEnCurso } = await import('../lib/tomaVideo')
    expect(await iniciarTomaVideo({ id: 'd1', tituloGuion: 'x' })).toBe(true)
    expect(tomaEnCurso()).toBe(true)
    await descartarTomaVideo('d1')
    expect(tomaEnCurso()).toBe(false)
    expect(borrados).toContain('file:///plugin/video_1.mp4')
    expect(borrados).toContain('/grabaciones/d1.json')
    expect(borrados.some((b) => b.startsWith('/grabaciones/d1') && b.endsWith('.motor.txt'))).toBe(true)
    expect(borrados.some((b) => b.startsWith('/grabaciones/d1') && b.endsWith('.palabras.txt'))).toBe(true)
    expect(await iniciarTomaVideo({ id: 'd2', tituloGuion: 'x' })).toBe(true)
    await descartarTomaVideo('d2')
  })

  test('si la cámara no alcanzó a partir, borra el sidecar incompleto: nada que recuperar', async () => {
    estado.fallaInicio = true
    const { iniciarTomaVideo, descartarTomaVideo, tomaEnCurso } = await import('../lib/tomaVideo')
    expect(await iniciarTomaVideo({ id: 'd3', tituloGuion: 'x' })).toBe(false)
    expect(escritos.has('/grabaciones/d3.json')).toBe(true)
    await descartarTomaVideo('d3')
    expect(tomaEnCurso()).toBe(false)
    expect(borrados).toContain('/grabaciones/d3.json')
    expect(borrados).toContain('/grabaciones/d3.mp4.part')
  })
})
