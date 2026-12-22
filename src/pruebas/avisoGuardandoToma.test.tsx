// -avisos de guardado, A, 22-12-2026- «GUARDANDO LA TOMA…» A TRAVÉS DE <App>. Solo lógica, nada de posición ni orden
// -encargo-duet-avisos-de-guardado-22-dic.md, Pruebas-: aparece al parar una toma con cámara, en el mismo toque; no
// aparece al parar una lectura sin grabar; se va al terminar sin demorar el visor; se va también si el guardado falla;
// y mientras está, la lectura lleva data-guardando -el reloj y el micrófono de abajo se apagan-. La cámara y el disco
// están fingidos como en tarea88-app; el corte de la grabación queda colgado hasta que la prueba lo suelta.
import React from 'react'
import { describe, test, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'
import 'fake-indexeddb/auto'

const h = vi.hoisted(() => ({
  encendida: false,
  soltarCorte: null as null | ((ruta: string) => void),
  fallarCorte: null as null | ((e: Error) => void)
}))

vi.mock('@capgo/camera-preview', () => ({
  CameraPreview: {
    start: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 }),
    stop: vi.fn().mockResolvedValue(undefined),
    setOpacity: vi.fn().mockResolvedValue(undefined),
    setPreviewSize: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 })
  }
}))
vi.mock('@capacitor/core', async () => {
  const actual = await vi.importActual<typeof import('@capacitor/core')>('@capacitor/core')
  return { ...actual, Capacitor: { ...actual.Capacitor, isNativePlatform: () => true } }
})
vi.mock('../lib/camara', async (importOriginal) => {
  const actual: any = await importOriginal()
  return {
    ...actual,
    camaraEncendida: () => h.encendida,
    ladoActual: () => 'frontal',
    encenderCamara: async () => { h.encendida = true },
    apagarCamara: async () => { h.encendida = false },
    empezarGrabacionVideo: async () => {},
    grabacionNativaEnCurso: () => true,
    // El corte queda colgado: así se ve el aviso mientras se guarda, y la prueba decide si sale bien o mal.
    cortarGrabacionVideo: () => new Promise<string>((ok, mal) => {
      h.soltarCorte = ok
      h.fallarCorte = mal
    }),
    errorDelUltimoCorte: () => null
  }
})
vi.mock('../lib/archivosNativos', async (importOriginal) => {
  const actual: any = await importOriginal()
  return {
    ...actual,
    directorioGrabaciones: async () => '/grabaciones',
    juntos: (a: string, b: string) => `${a}/${b}`,
    escribirTexto: async () => {},
    leerTexto: async () => { throw new Error('no existe') },
    listarDirectorio: async () => [],
    borrarArchivo: async () => {},
    buscarMp4Recientes: async () => [],
    moverArchivo: async (_de: string, a: string) => a,
    analizarVideo: async () => ({ duracionMs: 20_000, bytes: 5_000_000, tienePistaAudio: true, nivelRmsDb: -20, anchoPx: 1080, altoPx: 1920, rotacion: 0 }),
    bytesDe: async () => 5_000_000,
    extraerMiniatura: async (_r: string, destino: string) => destino,
    obtenerEspacioLibre: async () => null
  }
})
vi.mock('../lib/tomaVideo', async () => {
  const actual = await vi.importActual<typeof import('../lib/tomaVideo')>('../lib/tomaVideo')
  return { ...actual, recuperarTomasPendientes: async (repo: { listar: () => Promise<unknown[]> }) => repo.listar() }
})

import App from '../App'
import { RepositorioMemoria } from '../datos/RepositorioMemoria'
import { MotorFake } from '../motor/MotorFake'
import { MS_SALE_GUARDANDO, AvisoGuardandoToma } from '../components/AvisoGuardandoToma'

const esperar = (ms = 50) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })

async function abrir(boton: 'btn-grabar-tarjeta' | 'btn-leer-tarjeta') {
  const repo = new RepositorioMemoria()
  await repo.guardar({
    id: 'g-ag', titulo: 'Avisos', idioma: 'es', creado: 0, modificado: 0, archivado: false,
    bloques: [{ id: 'b1', nombre: '', texto: 'si me vieras por dentro sabrías que no duermo nunca' }]
  })
  render(<App repoOverride={repo} motor={new MotorFake()} />)
  fireEvent.click(await screen.findByTestId(boton))
  await screen.findByTestId('btn-empezar-toma')
  await esperar(50)
  fireEvent.click(screen.getByTestId('btn-empezar-toma'))
  await esperar(3200)
  fireEvent.click(screen.getByTestId('teleprompter-view-container'))
  await screen.findByTestId('btn-parar-lectura')
}

// La lectura: el elemento que lleva data-cuenta y, desde este encargo, data-guardando.
const lectura = () => document.querySelector('.alto-pantalla') as HTMLElement

describe('«Guardando la toma…» a través de <App>', () => {
  beforeEach(async () => {
    // Una prueba que falló a la mitad deja el corte colgado y la guarda de tomaVideo puesta: el Parar de la siguiente
    // se ignoraría. Se suelta aquí para que cada prueba falle solo por lo suyo.
    if (h.soltarCorte) {
      h.soltarCorte('file:///plugin/sobra.mp4')
      await new Promise((r) => setTimeout(r, 300))
    }
    cleanup()
    localStorage.clear()
    h.encendida = false
    h.soltarCorte = null
    h.fallarCorte = null
    vi.spyOn(console, 'info').mockImplementation(() => {})
  })

  test('AG1 aparece en el mismo toque de Parar con cámara, apaga el reloj y se va sin demorar el visor', async () => {
    await abrir('btn-grabar-tarjeta')
    expect(screen.queryByTestId('guardando-toma')).toBeNull()
    expect(lectura().getAttribute('data-guardando')).toBeNull()
    // El toque, sin esperar nada: el aviso ya está.
    act(() => { fireEvent.click(screen.getByTestId('btn-parar-lectura')) })
    const aviso = screen.getByTestId('guardando-toma')
    expect(aviso.getAttribute('role')).toBe('status')
    expect(aviso.textContent).toContain('Guardando la toma')
    // El anillo no se anuncia.
    expect(aviso.querySelector('.anillo-guardando')!.getAttribute('aria-hidden')).toBe('true')
    expect(lectura().getAttribute('data-guardando')).toBe('si')
    await esperar(100)
    expect(h.soltarCorte).not.toBeNull()
    // Sigue mientras el corte no vuelve.
    expect(screen.getByTestId('guardando-toma').className).not.toContain('saliendo')
    await act(async () => {
      h.soltarCorte!('file:///plugin/video_1.mp4')
      await new Promise((r) => setTimeout(r, 30))
    })
    // El visor ya está abierto mientras el aviso todavía se está yendo: la salida no lo demora.
    await screen.findByTestId('reproductor-grabacion')
    const saliendo = screen.queryByTestId('guardando-toma')
    if (saliendo) expect(saliendo.className).toContain('saliendo')
    await esperar(MS_SALE_GUARDANDO + 50)
    expect(screen.queryByTestId('guardando-toma')).toBeNull()
  }, 30_000)

  test('AG2 al parar una lectura sin grabar no aparece', async () => {
    await abrir('btn-leer-tarjeta')
    act(() => { fireEvent.click(screen.getByTestId('btn-parar-lectura')) })
    expect(screen.queryByTestId('guardando-toma')).toBeNull()
    await esperar(200)
    expect(screen.queryByTestId('guardando-toma')).toBeNull()
    expect(lectura()?.getAttribute('data-guardando') ?? null).toBeNull()
  }, 30_000)

  test('AG3 si el guardado falla, también se va', async () => {
    await abrir('btn-grabar-tarjeta')
    act(() => { fireEvent.click(screen.getByTestId('btn-parar-lectura')) })
    expect(screen.getByTestId('guardando-toma')).toBeTruthy()
    await esperar(100)
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    await act(async () => {
      h.fallarCorte!(new Error('el codificador se cayó'))
      await new Promise((r) => setTimeout(r, 300))
    })
    await esperar(MS_SALE_GUARDANDO + 50)
    expect(screen.queryByTestId('guardando-toma')).toBeNull()
    expect(screen.queryByTestId('reproductor-grabacion')).toBeNull()
  }, 30_000)

  // El componente solo: la salida y las animaciones apagadas, sin pasar por App.
  test('AG4 la salida dura 150 ms, y si vuelve a hacer falta mientras se va, el temporizador viejo no lo borra', async () => {
    const { rerender } = render(<AvisoGuardandoToma visible={true} lugar="de-pie" />)
    expect(screen.getByTestId('guardando-toma').className).not.toContain('saliendo')
    rerender(<AvisoGuardandoToma visible={false} lugar="de-pie" />)
    expect(screen.getByTestId('guardando-toma').className).toContain('saliendo')
    await esperar(MS_SALE_GUARDANDO + 30)
    expect(screen.queryByTestId('guardando-toma')).toBeNull()
    // Otra vez, y a la mitad de la salida vuelve a hacer falta.
    rerender(<AvisoGuardandoToma visible={true} lugar="de-pie" />)
    rerender(<AvisoGuardandoToma visible={false} lugar="de-pie" />)
    await esperar(MS_SALE_GUARDANDO / 2)
    rerender(<AvisoGuardandoToma visible={true} lugar="de-pie" />)
    await esperar(MS_SALE_GUARDANDO + 30)
    expect(screen.getByTestId('guardando-toma').className).not.toContain('saliendo')
  })

  test('AG5 con las animaciones apagadas aparece completo -quieto- y se va sin esperar', async () => {
    const original = window.matchMedia
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as any
    try {
      const { rerender } = render(<AvisoGuardandoToma visible={true} lugar="de-pie" />)
      expect(screen.getByTestId('guardando-toma').className).toContain('quieto')
      rerender(<AvisoGuardandoToma visible={false} lugar="de-pie" />)
      await esperar(0)
      expect(screen.queryByTestId('guardando-toma')).toBeNull()
    } finally {
      window.matchMedia = original
    }
  })
})
