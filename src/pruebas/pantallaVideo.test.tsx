// LA PANTALLA DEL VIDEO -encargo «la pantalla del video», 24-12-2026-. Solo la lógica, nada de posición, color ni orden en
// pantalla: elegir un estilo o un filtro lo aplica y no cambia de pestaña; guardar entrega el estilo, el tono y la
// intensidad elegidos; Compartir guarda y después comparte; el atrás en «Ver completo» no cierra; Borrar necesita dos
// toques y se arrepiente solo; una toma guardada no ofrece subtítulos ni filtros; al girar no se pierde lo elegido.
import React from 'react'
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest'
import { render, act, fireEvent, cleanup, screen } from '@testing-library/react'

const TOMA = fs.readFileSync(path.join(__dirname, 'corpus', 'toma-008a7133-palabras.motor.txt'), 'utf8')
const m = vi.hoisted(() => ({
  registro: true,
  llamadas: [] as any[],
  recetas: [] as any[]
}))
vi.mock('../lib/archivosNativos', async (importOriginal) => {
  const actual: any = await importOriginal()
  return {
    ...actual,
    directorioGrabaciones: async () => '/grabaciones',
    leerTexto: async (ruta: string) => {
      if (!m.registro) throw new Error('no existe ' + ruta)
      return TOMA
    },
    extraerMiniatura: async () => '',
    guardarEnGaleria: async (ruta: string) => { m.llamadas.push(['copia', ruta]); return { ok: true, uri: 'content://media/1' } },
    guardarEnGaleriaConSubtitulos: async (ruta: string, subs: any[], estilo: string) => { m.llamadas.push(['quemada', estilo]); return { ok: true, uri: 'content://media/2' } },
    exportarAGaleria: async (ruta: string, receta: any) => { m.llamadas.push(['receta', ruta]); m.recetas.push(receta); return { ok: true, uri: 'content://media/3' } },
    borrarArchivo: async () => {},
    compartirDeGaleria: async (uri: string) => { m.llamadas.push(['compartir', uri]) }
  }
})

import ReproductorGrabacion from '../components/ReproductorGrabacion'
import { grabacionNueva } from '../datos/modelo'
import { recorteSubtitulo, recorteCara, subtituloDeMuestra, letraDeMuestra, desplazamientoParaVer } from '../lib/muestrasVisor'

const VENTANA = { ancho: window.innerWidth, alto: window.innerHeight }
function ventana(ancho: number, alto: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: ancho })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: alto })
}
const esperar = (ms = 30) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })
const toma = (extra: any = {}) => ({ ...grabacionNueva({ id: '008a7133', tituloGuion: 'Hola', duracionMs: 66000, ruta: '/grabaciones/008a7133.mp4' }), ...extra })
async function abrir(extra: any = {}, props: any = {}) {
  const r = render(<ReproductorGrabacion grabacion={toma(extra)} onCerrar={() => {}} onBorrar={() => {}} onRepetir={() => {}} {...props} />)
  await esperar()
  return r
}
const tocar = async (el: Element) => { await act(async () => { fireEvent.click(el); await new Promise((r) => setTimeout(r, 20)) }) }
const pestanaActiva = () => document.querySelector('[role="tab"][aria-selected="true"]')!.getAttribute('data-testid')
const elegida = (testid: string) => screen.getByTestId(testid).querySelector('button[aria-pressed="true"]')?.getAttribute('aria-label')

beforeEach(() => {
  m.registro = true
  m.llamadas.length = 0
  m.recetas.length = 0
  localStorage.clear()
  ventana(412, 915)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  ventana(VENTANA.ancho, VENTANA.alto)
})

describe('La pantalla del video: elegir', () => {
  test('la toma empieza en «No» y «Natural», en la pestaña Subtítulos', async () => {
    await abrir()
    expect(pestanaActiva()).toBe('btn-subtitulos')
    expect(elegida('opciones-subtitulos')).toBe('No')
    await tocar(screen.getByTestId('btn-filtro'))
    expect(elegida('tira-filtros')).toBe('Natural')
  })

  test('elegir un estilo lo aplica y no cambia de pestaña', async () => {
    await abrir()
    await tocar(screen.getByRole('button', { name: 'Caja' }))
    expect(elegida('opciones-subtitulos')).toBe('Caja')
    expect(pestanaActiva()).toBe('btn-subtitulos')
  })

  test('elegir un filtro lo aplica al video y no cambia de pestaña; la intensidad parte en 75', async () => {
    await abrir()
    await tocar(screen.getByTestId('btn-filtro'))
    expect(screen.queryByTestId('barra-intensidad')).toBeNull()
    await tocar(screen.getByTestId('filtro-pelicula'))
    expect(elegida('tira-filtros')).toBe('Película')
    expect(pestanaActiva()).toBe('btn-filtro')
    expect((screen.getByTestId('video-grabacion') as HTMLVideoElement).style.filter).toContain('url(#')
    const barra = screen.getByTestId('barra-intensidad') as HTMLInputElement
    expect(barra.value).toBe('75')
    expect(barra.getAttribute('aria-label')).toBe('Intensidad')
  })

  test('las pestañas son pestañas para TalkBack: tablist, tab y aria-selected', async () => {
    await abrir()
    const lista = document.querySelector('[role="tablist"]')!
    const tabs = Array.from(lista.querySelectorAll('[role="tab"]'))
    expect(tabs.map((t) => t.textContent)).toEqual(['Subtítulos', 'Filtros'])
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false'])
    expect(document.querySelector('[role="tabpanel"]')!.getAttribute('aria-labelledby')).toBe(tabs[0].id)
  })
})

describe('La pantalla del video: guardar y compartir', () => {
  test('guardar entrega el estilo, el tono y la intensidad elegidos', async () => {
    const onCambio = vi.fn()
    await abrir({}, { onCambio })
    await tocar(screen.getByRole('button', { name: 'Palabra' }))
    await tocar(screen.getByTestId('btn-filtro'))
    await tocar(screen.getByTestId('filtro-calido'))
    await act(async () => { fireEvent.change(screen.getByTestId('barra-intensidad'), { target: { value: '40' } }) })
    await tocar(screen.getByTestId('guardar-galeria-desde-reproductor'))
    await esperar()
    expect(m.recetas.length).toBe(1)
    expect(m.recetas[0].estilo).toBe('palabra')
    expect(m.recetas[0].subtitulos.length).toBeGreaterThan(0)
    expect(m.recetas[0].filtro.tono).toBe('calido')
    expect(m.recetas[0].filtro.intensidad).toBeCloseTo(0.4, 5)
    expect(onCambio).toHaveBeenCalledWith(expect.objectContaining({ galeriaUri: 'content://media/3', estiloGaleria: 'palabra' }))
  })

  test('Compartir guarda y después comparte', async () => {
    await abrir()
    await tocar(screen.getByRole('button', { name: 'Limpio' }))
    const compartir = screen.getByTestId('btn-compartir-nueva')
    expect(compartir.getAttribute('aria-label')).toBe('Guardar y compartir')
    expect(compartir.textContent).toBe('Compartir')
    await tocar(compartir)
    await esperar()
    expect(m.llamadas.map((l) => l[0])).toEqual(['quemada', 'compartir'])
    expect(m.llamadas[1][1]).toBe('content://media/2')
  })

  test('una toma guardada no ofrece subtítulos ni filtros, ni los dibuja encima', async () => {
    await abrir({ galeriaUri: 'content://media/9' })
    expect(document.querySelector('[role="tablist"]')).toBeNull()
    expect(screen.queryByTestId('opciones-subtitulos')).toBeNull()
    expect(screen.queryByTestId('tira-filtros')).toBeNull()
    expect(screen.queryByTestId('capa-subtitulos')).toBeNull()
    expect((screen.getByTestId('video-grabacion') as HTMLVideoElement).style.filter).toBe('')
    expect(screen.getByTestId('btn-compartir-toma')).toBeTruthy()
    expect(screen.queryByTestId('guardar-galeria-desde-reproductor')).toBeNull()
  })
})

describe('La pantalla del video: Ver completo y el atrás', () => {
  test('el atrás en «Ver completo» vuelve a los controles y no cierra; con los controles, deja cerrar', async () => {
    const onCerrar = vi.fn()
    const salir: { current: (() => boolean) | null } = { current: null }
    await abrir({}, { onCerrar, salirDeVerCompletoRef: salir })
    expect(salir.current).toBeTypeOf('function')
    expect(salir.current!()).toBe(false)
    await tocar(screen.getByTestId('btn-ver-completo'))
    expect(screen.getByTestId('reproductor-grabacion').getAttribute('data-ver-completo')).toBe('si')
    let salio = false
    await act(async () => { salio = salir.current!() })
    expect(salio).toBe(true)
    expect(screen.getByTestId('reproductor-grabacion').getAttribute('data-ver-completo')).toBe('no')
    expect(onCerrar).not.toHaveBeenCalled()
  })

  test('«Ver completo» usa el mismo <video> y un toque en cualquier parte vuelve', async () => {
    await abrir()
    const antes = screen.getByTestId('video-grabacion')
    await tocar(screen.getByTestId('btn-ver-completo'))
    expect(screen.getByTestId('video-grabacion')).toBe(antes)
    const volver = screen.getByTestId('btn-volver-a-controles')
    expect(volver.getAttribute('aria-label')).toBe('Volver a los controles')
    await tocar(volver)
    expect(screen.getByTestId('reproductor-grabacion').getAttribute('data-ver-completo')).toBe('no')
    expect(screen.getByTestId('video-grabacion')).toBe(antes)
  })

  test('en App, el atrás pasa primero por «Ver completo» antes de cerrar la pantalla', () => {
    const app = fs.readFileSync(path.join(__dirname, '..', 'App.tsx'), 'utf8')
    const i = app.indexOf('if (grabacionAbierta) {\n')
    const bloque = app.slice(i, app.indexOf('\n      }\n', i))
    expect(bloque).toContain('if (salirDeVerCompletoRef.current && salirDeVerCompletoRef.current()) return')
    expect(bloque.indexOf('if (salirDeVerCompletoRef')).toBeLessThan(bloque.lastIndexOf('setGrabacionAbierta(null)'))
    expect(app).toContain('salirDeVerCompletoRef={salirDeVerCompletoRef}')
  })
})

describe('La pantalla del video: Borrar', () => {
  test('necesita dos toques', async () => {
    const onBorrar = vi.fn()
    await abrir({}, { onBorrar })
    const borrar = screen.getByTestId('borrar-desde-reproductor')
    await tocar(borrar)
    expect(onBorrar).not.toHaveBeenCalled()
    expect(borrar.getAttribute('data-confirmando')).toBe('si')
    expect(borrar.textContent).toBe('¿Borrar?')
    await tocar(borrar)
    expect(onBorrar).toHaveBeenCalledWith('008a7133')
  })

  test('se arrepiente solo a los 4 segundos', async () => {
    const onBorrar = vi.fn()
    await abrir({}, { onBorrar })
    vi.useFakeTimers()
    const borrar = screen.getByTestId('borrar-desde-reproductor')
    act(() => { fireEvent.click(borrar) })
    expect(borrar.getAttribute('data-confirmando')).toBe('si')
    act(() => { vi.advanceTimersByTime(3900) })
    expect(borrar.getAttribute('data-confirmando')).toBe('si')
    act(() => { vi.advanceTimersByTime(200) })
    expect(borrar.getAttribute('data-confirmando')).toBe('no')
    expect(borrar.textContent).toBe('Borrar')
    expect(onBorrar).not.toHaveBeenCalled()
  })

  test('tocar otra cosa lo devuelve a «Borrar»', async () => {
    const onBorrar = vi.fn()
    await abrir({}, { onBorrar })
    const borrar = screen.getByTestId('borrar-desde-reproductor')
    await tocar(borrar)
    expect(borrar.getAttribute('data-confirmando')).toBe('si')
    await act(async () => { fireEvent.pointerDown(screen.getByTestId('btn-filtro')) })
    expect(borrar.getAttribute('data-confirmando')).toBe('no')
    expect(onBorrar).not.toHaveBeenCalled()
  })
})

describe('La pantalla del video: girar', () => {
  test('al girar no se pierde lo elegido: estilo, filtro, intensidad y pestaña', async () => {
    await abrir()
    await tocar(screen.getByRole('button', { name: 'Editorial' }))
    await tocar(screen.getByTestId('btn-filtro'))
    await tocar(screen.getByTestId('filtro-drama'))
    await act(async () => { fireEvent.change(screen.getByTestId('barra-intensidad'), { target: { value: '55' } }) })
    expect(screen.getByTestId('reproductor-grabacion').getAttribute('data-visor')).toBe('pie')
    await act(async () => { ventana(915, 411); window.dispatchEvent(new Event('resize')) })
    await esperar()
    expect(screen.getByTestId('reproductor-grabacion').getAttribute('data-visor')).toBe('lado')
    expect(pestanaActiva()).toBe('btn-filtro')
    expect(elegida('tira-filtros')).toBe('Drama')
    expect((screen.getByTestId('barra-intensidad') as HTMLInputElement).value).toBe('55')
    await tocar(screen.getByTestId('btn-subtitulos'))
    expect(elegida('opciones-subtitulos')).toBe('Editorial')
  })
})

describe('Las muestras: el recorte y el subtítulo', () => {
  test('en un cuadro de 9:16, el recorte del dibujo aprobado; en otras formas, el tercio de abajo y el cuadrado de arriba', () => {
    expect(recorteSubtitulo(540, 960)).toEqual({ x: 110, y: 600, lado: 300 })
    expect(recorteCara(540, 960)).toEqual({ x: 75, y: 95, lado: 400 })
    const s = recorteSubtitulo(1080, 1920)
    expect(s).toEqual({ x: 220, y: 1200, lado: 600 })
    expect(recorteSubtitulo(1920, 1080)).toEqual({ x: 780, y: 720, lado: 360 })
    expect(recorteCara(1920, 1080)).toEqual({ x: 420, y: 0, lado: 1080 })
  })

  test('«tu video»: la última palabra es la clave; Editorial en dos renglones e Impacto solo con la clave', () => {
    const limpio = subtituloDeMuestra('tu video', 'limpio')
    expect(limpio.renglones.map((r) => r.map((w) => w.texto))).toEqual([['tu', 'video']])
    expect(limpio.destacada).toBe(1)
    const editorial = subtituloDeMuestra('tu video', 'editorial')
    expect(editorial.renglones.map((r) => r.map((w) => w.texto))).toEqual([['tu'], ['video']])
    expect(editorial.destacada).toBe(1)
    const impacto = subtituloDeMuestra('seu vídeo', 'impacto')
    expect(impacto.renglones.map((r) => r.map((w) => w.texto))).toEqual([['vídeo']])
    expect(impacto.destacada).toBe(0)
  })

  test('la letra de cada estilo en una muestra de 74, y en proporción en otro lado', () => {
    expect(letraDeMuestra('limpio', 74)).toBe(13)
    expect(letraDeMuestra('palabra', 74)).toBeCloseTo(11.4, 5)
    expect(letraDeMuestra('impacto', 74)).toBe(10)
    expect(letraDeMuestra('limpio', 64)).toBeCloseTo((13 * 64) / 74, 5)
  })

  test('al entrar en la pestaña, la elegida queda entera a la vista', () => {
    expect(desplazamientoParaVer(0, 500, 74, 400, 16)).toBe(190)
    expect(desplazamientoParaVer(300, 100, 74, 400, 16)).toBe(84)
    expect(desplazamientoParaVer(100, 200, 74, 400, 16)).toBe(100)
  })
})
