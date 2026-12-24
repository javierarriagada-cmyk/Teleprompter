// SUBTÍTULOS Y COLOR -24-12-2026, parte 1-: EL DESFASE DE LA CÁMARA -desfaseCamara.ts, tomaVideo.ts, subtitulos.ts-.
// El cero del registro era el PEDIDO de grabar, no el primer cuadro. Al cortar, la toma pide el cero verdadero y la
// diferencia corrige las pausas del sidecar, se escribe en la cabecera del .palabras.txt y del .motor.txt, y
// armarPalabras la resta de las palabras y de los calces. Sin la línea, todo igual que antes.
import { describe, test, expect, vi, beforeEach } from 'vitest'
import fs from 'fs'
import path from 'path'

const escritos = vi.hoisted(() => new Map<string, string>())
const estado = vi.hoisted(() => ({ cero: null as number | null, ceroFalla: false }))

vi.mock('@capacitor/core', async () => {
  const actual = await vi.importActual<typeof import('@capacitor/core')>('@capacitor/core')
  return { ...actual, Capacitor: { ...actual.Capacitor, isNativePlatform: () => true } }
})
vi.mock('../lib/camara', () => ({
  camaraEncendida: () => true,
  empezarGrabacionVideo: async () => {},
  grabacionNativaEnCurso: () => true,
  cortarGrabacionVideo: async () => 'file:///plugin/video_1.mp4',
  errorDelUltimoCorte: () => null,
  ceroDelVideo: async () => {
    if (estado.ceroFalla) throw new Error('not implemented')
    return estado.cero
  }
}))
vi.mock('../lib/archivosNativos', () => ({
  directorioGrabaciones: async () => '/grabaciones',
  juntos: (a: string, b: string) => `${a}/${b}`,
  escribirTexto: async (ruta: string, texto: string) => { escritos.set(ruta, texto) },
  leerTexto: async () => { throw new Error('no existe') },
  listarDirectorio: async () => [],
  borrarArchivo: async () => {},
  buscarMp4Recientes: async () => [],
  moverArchivo: async (_de: string, a: string) => a,
  analizarVideo: async () => ({ duracionMs: 30_000, bytes: 5_000_000, tienePistaAudio: true, nivelRmsDb: -20 }),
  bytesDe: async () => 5_000_000,
  extraerMiniatura: async (_r: string, destino: string) => destino
}))

import { desfaseCamara, corregirPausas, desfaseDelRegistro, lineaDesfase, DESFASE_MAXIMO_MS } from '../lib/desfaseCamara'
import { armarPalabras, armarSubtitulos } from '../lib/subtitulos'

const TOMA = fs.readFileSync(path.join(__dirname, 'corpus', 'toma-008a7133-palabras.motor.txt'), 'utf8')
// La línea va en la cabecera, antes del guion, como la escribe tomaVideo.
const conDesfase = (registro: string, ms: number) => registro.replace('# motor de voz:', `${lineaDesfase(ms)}\n# motor de voz:`)

describe('El desfase de la cámara', () => {
  beforeEach(() => {
    escritos.clear()
    estado.cero = null
    estado.ceroFalla = false
  })

  test('las palabras se corren exactamente el desfase; sin la línea, nada cambia', () => {
    const antes = armarPalabras(TOMA)
    expect(antes.length).toBeGreaterThan(100)
    expect(desfaseDelRegistro(TOMA)).toBe(0)
    // Sin la línea es la misma toma de siempre: las mismas palabras y los mismos subtítulos.
    expect(armarPalabras(TOMA)).toEqual(antes)
    const despues = armarPalabras(conDesfase(TOMA, 830))
    expect(despues.length).toBe(antes.length)
    for (let i = 0; i < antes.length; i++) {
      expect(despues[i].texto).toBe(antes[i].texto)
      expect(despues[i].desdeMs).toBeCloseTo(antes[i].desdeMs - 830, 6)
      expect(despues[i].hastaMs).toBeCloseTo(antes[i].hastaMs - 830, 6)
    }
    // Los subtítulos salen de esas palabras: también 830 ms antes.
    const s0 = armarSubtitulos(TOMA)[3]
    const s1 = armarSubtitulos(conDesfase(TOMA, 830))[3]
    expect(s1.desdeMs).toBeCloseTo(s0.desdeMs - 830, 6)
  })

  test('los calces también se corren: lo dicho después de la última frase toma la hora del seguidor menos el desfase', () => {
    const registro = [
      '# REGISTRO DEL MOTOR DE UNA TOMA',
      '# ---------- GUION, TAL CUAL SE LEYO ----------',
      '# | uno dos tres cuatro cinco seis',
      '# ---------------------------------------------',
      '',
      'ms\ttipo\tdetalle',
      '2000\tpalabras\tFINAL: uno@1000-1400 dos@1500-1900',
      '5000\tcalce\ttoken 4: cinco',
      ''
    ].join('\n')
    const antes = armarPalabras(registro)
    const despues = armarPalabras(conDesfase(registro.replace('# ---------- GUION', '# motor de voz: nativo\n# ---------- GUION'), 600))
    expect(antes.map((w) => w.texto)).toEqual(['uno', 'dos', 'tres', 'cuatro', 'cinco'])
    expect(despues.map((w) => w.texto)).toEqual(antes.map((w) => w.texto))
    // «cinco» solo tiene la hora del calce: 5000 - 300 de atraso, y ahora 600 menos.
    expect(antes[4].hastaMs).toBe(4700)
    expect(despues[4].hastaMs).toBe(4100)
    for (let i = 0; i < antes.length; i++) expect(despues[i].desdeMs).toBeCloseTo(antes[i].desdeMs - 600, 6)
  })

  test('fuera de 0..5000, o sin dato, vale 0 y dice por qué', () => {
    expect(desfaseCamara(1_000_830, 1_000_000)).toEqual({ ms: 830, motivo: null })
    expect(desfaseCamara(1_000_000, 1_000_000)).toEqual({ ms: 0, motivo: null })
    expect(desfaseCamara(1_000_000 + DESFASE_MAXIMO_MS, 1_000_000).ms).toBe(DESFASE_MAXIMO_MS)
    for (const malo of [1_000_000 + DESFASE_MAXIMO_MS + 1, 999_999, null, undefined, NaN]) {
      const d = desfaseCamara(malo as number | null, 1_000_000)
      expect(d.ms).toBe(0)
      expect(d.motivo).toBeTruthy()
    }
    // Una línea con un número fuera de rango tampoco corre nada.
    expect(desfaseDelRegistro('# desfase de la camara (ms): 9000\n')).toBe(0)
    expect(armarPalabras(conDesfase(TOMA, 9000))).toEqual(armarPalabras(TOMA))
  })

  test('las pausas bajan el desfase sin pasar de 0, y la abierta sigue abierta', () => {
    const pausas = [
      { desdeMs: 300, hastaMs: 2000, origen: 'boton' as const },
      { desdeMs: 9000, hastaMs: null, origen: 'palma' as const }
    ]
    expect(corregirPausas(pausas, 500)).toEqual([
      { desdeMs: 0, hastaMs: 1500, origen: 'boton' },
      { desdeMs: 8500, hastaMs: null, origen: 'palma' }
    ])
    expect(corregirPausas(pausas, 0)).toBe(pausas)
    expect(corregirPausas(undefined, 500)).toBeUndefined()
  })

  test('A TRAVÉS DE LA TOMA: al cortar, el sidecar y las dos cabeceras llevan el desfase medido', async () => {
    const reloj = vi.spyOn(Date, 'now').mockReturnValue(1_000_000)
    const t = await import('../lib/tomaVideo')
    expect(await t.iniciarTomaVideo({ id: 'des1', tituloGuion: 'x', cabeceraMotor: '# letra: 40 px' })).toBe(true)
    t.abrirPausa(1_005_000, 'boton')
    t.cerrarPausa(1_008_000)
    t.abrirPausa(1_020_000, 'palma')
    // El primer cuadro llegó 700 ms después del pedido.
    estado.cero = 1_000_700
    reloj.mockReturnValue(1_031_000)
    const r = await t.cortarTomaVideo()
    reloj.mockRestore()
    expect(r!.pausas).toEqual([
      { desdeMs: 4300, hastaMs: 7300, origen: 'boton' },
      // La abierta se corrige y después la cierra la duración medida.
      { desdeMs: 19_300, hastaMs: 30_000, origen: 'palma' }
    ])
    expect(JSON.parse(escritos.get('/grabaciones/des1.json')!).pausas[0]).toEqual({ desdeMs: 4300, hastaMs: 7300, origen: 'boton' })
    const palabras = escritos.get('/grabaciones/des1.palabras.txt')!
    const motor = escritos.get('/grabaciones/des1.motor.txt')!
    for (const cabecera of [palabras, motor]) {
      expect(cabecera).toMatch(/^# desfase de la camara \(ms\): 700$/m)
      expect(cabecera).toMatch(/^# pausa desdeMs=4300 hastaMs=7300 origen=boton$/m)
      expect(desfaseDelRegistro(cabecera)).toBe(700)
    }
  })

  test('A TRAVÉS DE LA TOMA: un cero fuera de rango o un APK sin el método dejan 0, con aviso, y las pausas como estaban', async () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {})
    for (const caso of ['lejos', 'falla'] as const) {
      escritos.clear()
      aviso.mockClear()
      const reloj = vi.spyOn(Date, 'now').mockReturnValue(2_000_000)
      const t = await import('../lib/tomaVideo')
      expect(await t.iniciarTomaVideo({ id: `des-${caso}`, tituloGuion: 'x' })).toBe(true)
      t.abrirPausa(2_005_000, 'boton')
      t.cerrarPausa(2_008_000)
      estado.cero = 2_000_000 + DESFASE_MAXIMO_MS + 1
      estado.ceroFalla = caso === 'falla'
      const r = await t.cortarTomaVideo()
      reloj.mockRestore()
      expect(r!.pausas).toEqual([{ desdeMs: 5000, hastaMs: 8000, origen: 'boton' }])
      expect(escritos.get(`/grabaciones/des-${caso}.palabras.txt`)!).toMatch(/^# desfase de la camara \(ms\): 0$/m)
      expect(aviso.mock.calls.some((c) => String(c.join(' ')).includes('desfase de la cámara: se usa 0'))).toBe(true)
    }
    aviso.mockRestore()
  })
})
