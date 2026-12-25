// -tres videos sin marca, 25-12-2026- LOS TRES PRIMEROS VIDEOS SIN MARCA, A TRAVÉS DE LA PANTALLA DEL VIDEO. Solo lógica:
// qué guardado se llama -limpio o con marca-, cuándo se pregunta, cuánto se gasta y qué se mide. Nada de posición, color
// ni orden en pantalla. La lógica pura está en videosSinMarca.test.ts; la oferta con resultado, en ofertaConResultado.test.ts.
import React from 'react'
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest'
import { render, act, fireEvent, cleanup } from '@testing-library/react'

const m = vi.hoisted(() => ({
  llamadas: [] as any[],
  falla: false,
  retener: false,
  soltar: [] as Array<(bien?: boolean) => void>,
  // -Sigo+ para siempre, 25-12-2026- Y 'noCompletada'. Antes: 'cerrada' as 'activo' | 'cerrada' | 'fallo' | 'porConfirmar',
  resultadoOferta: 'cerrada' as 'activo' | 'cerrada' | 'fallo' | 'porConfirmar' | 'noCompletada',
  esperarOferta: null as null | Promise<void>
}))
const espias = vi.hoisted(() => ({
  guardado: vi.fn(),
  compartido: vi.fn(),
  pregunta: vi.fn(),
  oferta: vi.fn(),
  ofertaSimple: vi.fn(async () => true),
  // -Sigo+ para siempre, 25-12-2026- Lo último que la pantalla le pasó a la pregunta: para llamar «Guardar con marca»
  // aunque el botón estuviera activo por error.
  propsPregunta: null as null | { onGuardarConMarca: () => void }
}))
vi.mock('../components/DialogoMarca', async (importOriginal) => {
  const actual: any = await importOriginal()
  return {
    ...actual,
    DialogoMarca: (props: any) => {
      espias.propsPregunta = props
      return actual.DialogoMarca(props)
    }
  }
})
vi.mock('@capacitor/core', async (importOriginal) => {
  const actual: any = await importOriginal()
  return { ...actual, Capacitor: { ...actual.Capacitor, isNativePlatform: () => true, convertFileSrc: (r: string) => r, getPlatform: () => 'android' } }
})
vi.mock('../lib/archivosNativos', async (importOriginal) => {
  const actual: any = await importOriginal()
  let n = 1
  const responder = () => {
    if (m.falla) return Promise.reject(new Error('el codificador falló'))
    const res = { ok: true, uri: 'content://media/' + n++ }
    if (!m.retener) return Promise.resolve(res)
    return new Promise((r, rechazar) => m.soltar.push((bien = true) => (bien ? r(res) : rechazar(new Error('el codificador falló')))))
  }
  return {
    ...actual,
    directorioGrabaciones: async () => '/grabaciones',
    leerTexto: async (ruta: string) => {
      if (ruta.endsWith('.motor.txt')) return fs.readFileSync(path.join(__dirname, 'corpus', 'toma-008a7133-palabras.motor.txt'), 'utf8')
      throw new Error('no existe ' + ruta)
    },
    analizarVideo: async () => { throw new Error('sin análisis') },
    extraerMiniatura: async () => '',
    guardarEnGaleria: async (ruta: string) => { m.llamadas.push(['limpio', ruta]); return responder() },
    guardarEnGaleriaConSubtitulos: async (ruta: string, _s: any[], estilo: string) => { m.llamadas.push(['subtitulos', ruta, estilo]); return responder() },
    exportarAGaleria: async (ruta: string, receta: any) => { m.llamadas.push([receta.marca ? 'conMarca' : 'receta', ruta, receta]); return responder() },
    borrarArchivo: async () => {},
    compartirDeGaleria: async (uri: string) => { m.llamadas.push(['compartir', uri]) }
  }
})
vi.mock('../lib/oferta', async (importOriginal) => {
  const actual: any = await importOriginal()
  return {
    ...actual,
    abrirOferta: espias.ofertaSimple,
    abrirOfertaConResultado: async (lugar: string) => {
      espias.oferta(lugar)
      if (m.esperarOferta) await m.esperarOferta
      if (m.resultadoOferta === 'activo') {
        const { fijarSuscripcionParaPruebas } = await import('../lib/suscripcion')
        fijarSuscripcionParaPruebas({ tipo: 'conSuscripcion', vence: null, periodo: 'TRIAL', pedidoEn: null })
      }
      return m.resultadoOferta
    }
  }
})
vi.mock('../lib/analitica', async (importOriginal) => {
  const actual: any = await importOriginal()
  return { ...actual, registrarVideoGuardado: espias.guardado, registrarVideoCompartido: espias.compartido, registrarMarcaPregunta: espias.pregunta }
})

import ReproductorGrabacion from '../components/ReproductorGrabacion'
import { grabacionNueva, ResumenGrabacion } from '../datos/modelo'
import { fijarSuscripcionParaPruebas } from '../lib/suscripcion'
import { reiniciarSesionSinMarcaParaPruebas, quedanSinMarca, tomasSinMarca, CLAVE_VIDEOS_SIN_MARCA } from '../lib/videosSinMarca'
import { olvidarLimites } from '../lib/limites'
import { es } from '../textos/es'

const toma = (id: string, extra: Partial<ResumenGrabacion> = {}) =>
  grabacionNueva({ id, tituloGuion: 'Hola', duracionMs: 66000, ruta: `/grabaciones/${id}.mp4`, orientacion: 'vertical', ...extra })

async function esperar(ms = 20) {
  await act(async () => { await new Promise((r) => setTimeout(r, ms)) })
}
function abrir(g: ResumenGrabacion) {
  const props = { onCambio: vi.fn(), onGuardadoEnGaleria: vi.fn(), mostrarAviso: vi.fn(), onCerrar: vi.fn(), salir: { current: null as null | (() => boolean) } }
  const r = render(
    <ReproductorGrabacion grabacion={g} onCerrar={props.onCerrar} onBorrar={() => {}} onRepetir={() => {}} onCambio={props.onCambio}
      onGuardadoEnGaleria={props.onGuardadoEnGaleria} mostrarAviso={props.mostrarAviso} salirDeVerCompletoRef={props.salir} />
  )
  return { ...props, ...r }
}
async function tocar(testid: string) {
  await act(async () => { fireEvent.click(document.querySelector(`[data-testid="${testid}"]`) as HTMLElement) })
  await esperar(30)
}
const pregunta = () => document.querySelector('[data-testid="dialogo-marca"]')
const guardados = () => m.llamadas.filter((l) => l[0] !== 'compartir')

beforeEach(() => {
  localStorage.clear()
  reiniciarSesionSinMarcaParaPruebas()
  olvidarLimites()
  fijarSuscripcionParaPruebas({ tipo: 'sinSuscripcion' })
  m.llamadas = []
  m.falla = false
  m.retener = false
  m.soltar = []
  m.resultadoOferta = 'cerrada'
  m.esperarOferta = null
  // -Sigo+ para siempre- propsPregunta no es un espía. Antes: Object.values(espias).forEach((f) => f.mockClear())
  Object.values(espias).forEach((f: any) => f && typeof f.mockClear === 'function' && f.mockClear())
  espias.propsPregunta = null
})
afterEach(() => cleanup())

describe('tres videos sin marca: la regla', () => {
  test('cuatro guardados seguidos: tres sin marca, y el cuarto pregunta sin guardar', async () => {
    for (const [i, id] of ['t1', 't2', 't3'].entries()) {
      const v = abrir(toma(id))
      await esperar()
      await tocar('guardar-galeria-desde-reproductor')
      expect(guardados()[i][0]).toBe('limpio')
      expect(v.onGuardadoEnGaleria).toHaveBeenLastCalledWith(true, es.galeriaGuardada, { quedan: 2 - i })
      cleanup()
    }
    expect(quedanSinMarca()).toBe(0)
    // La medición: qué número de video limpio fue, sin marca, y la duración del video.
    expect(espias.guardado.mock.calls.map((c) => c[0])).toEqual([
      { conMarca: false, cuenta: '1', duracionMs: 66000 },
      { conMarca: false, cuenta: '2', duracionMs: 66000 },
      { conMarca: false, cuenta: '3', duracionMs: 66000 }
    ])
    abrir(toma('t4'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    expect(pregunta()).not.toBeNull()
    expect(guardados()).toHaveLength(3)
    expect(espias.pregunta).toHaveBeenCalledWith('vista')
  })

  test('un guardado que falla no gasta', async () => {
    m.falla = true
    const v = abrir(toma('f1'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    expect(v.onGuardadoEnGaleria).toHaveBeenCalledWith(false, expect.any(String))
    expect(quedanSinMarca()).toBe(3)
    expect(espias.guardado).not.toHaveBeenCalled()
  })

  test('la misma toma dos veces gasta uno', async () => {
    abrir(toma('una'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    cleanup()
    // La copia se borró de la galería: la toma vuelve a ofrecer Guardar.
    abrir(toma('una'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    expect(guardados().map((l) => l[0])).toEqual(['limpio', 'limpio'])
    expect(tomasSinMarca()).toEqual(['una'])
    expect(quedanSinMarca()).toBe(2)
  })

  test('con Sigo+ no gasta y se guarda limpio', async () => {
    fijarSuscripcionParaPruebas({ tipo: 'conSuscripcion', vence: null, periodo: 'NORMAL', pedidoEn: null })
    const v = abrir(toma('s1'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    expect(guardados()[0][0]).toBe('limpio')
    expect(quedanSinMarca()).toBe(3)
    expect(v.onGuardadoEnGaleria).toHaveBeenCalledWith(true, es.galeriaGuardada)
    expect(espias.guardado).toHaveBeenCalledWith(expect.objectContaining({ conMarca: false, cuenta: 'sigomas' }))
  })

  test('con localStorage roto se puede guardar igual, y cuenta en memoria', async () => {
    const leer = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('roto') })
    const escribir = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('roto') })
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const v = abrir(toma('r1'))
      await esperar()
      await tocar('guardar-galeria-desde-reproductor')
      expect(guardados()[0][0]).toBe('limpio')
      expect(v.onGuardadoEnGaleria).toHaveBeenCalledWith(true, es.galeriaGuardada, { quedan: 2 })
      expect(quedanSinMarca()).toBe(2)
    } finally {
      leer.mockRestore()
      escribir.mockRestore()
      aviso.mockRestore()
    }
  })
})

describe('tres videos sin marca: la pregunta', () => {
  beforeEach(() => {
    localStorage.setItem(CLAVE_VIDEOS_SIN_MARCA, JSON.stringify(['a', 'b', 'c']))
  })

  test('«Guardar con marca» guarda con marca, y el siguiente de la sesión no pregunta', async () => {
    const v = abrir(toma('m1'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    await tocar('btn-marca-guardar')
    expect(pregunta()).toBeNull()
    expect(guardados().map((l) => l[0])).toEqual(['conMarca'])
    // Al terminar, solo «Video guardado», sin insistir.
    expect(v.onGuardadoEnGaleria).toHaveBeenCalledWith(true, es.galeriaGuardada)
    expect(v.mostrarAviso).not.toHaveBeenCalled()
    expect(espias.pregunta.mock.calls.map((c) => c[0])).toEqual(['vista', 'conMarca'])
    expect(espias.guardado).toHaveBeenCalledWith({ conMarca: true, cuenta: 'despues', duracionMs: 66000 })
    cleanup()
    const v2 = abrir(toma('m2'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    expect(pregunta()).toBeNull()
    expect(guardados().map((l) => l[0])).toEqual(['conMarca', 'conMarca'])
    // El siguiente, con el aviso que se toca, como hoy.
    expect(v2.mostrarAviso).toHaveBeenCalledWith(es.avisoGuardarSinMarca, expect.objectContaining({ tocable: true }))
    expect(quedanSinMarca()).toBe(0)
  })

  test('suscribirse en la pregunta guarda ESE video sin marca, con el estilo, el filtro y los cortes elegidos', async () => {
    m.resultadoOferta = 'activo'
    abrir(toma('p1', { pausas: [{ desdeMs: 10000, hastaMs: 20000, origen: 'boton' } as any] }))
    await esperar()
    await act(async () => { fireEvent.click(document.querySelector('[data-testid="btn-subtitulos"]') as HTMLElement) })
    await act(async () => { fireEvent.click(document.querySelector('[data-testid="opciones-subtitulos"] button[aria-label="Palabra"]') as HTMLElement) })
    await tocar('btn-filtro')
    await tocar('filtro-pelicula')
    await tocar('guardar-galeria-desde-reproductor')
    expect(pregunta()).not.toBeNull()
    await tocar('btn-marca-probar')
    await esperar(50)
    expect(espias.oferta).toHaveBeenCalledWith('guardarMarca')
    expect(pregunta()).toBeNull()
    const [tipo, ruta, receta] = guardados()[0]
    expect(tipo).toBe('receta')
    expect(ruta).toBe('/grabaciones/p1.mp4')
    expect(receta.marca).toBeUndefined()
    expect(receta.estilo).toBe('palabra')
    expect(receta.filtro && receta.filtro.tono).toBe('pelicula')
    expect(receta.tramos && receta.tramos.length).toBeGreaterThan(0)
    // Con Sigo+ no gasta.
    expect(quedanSinMarca()).toBe(0)
    expect(tomasSinMarca()).toEqual(['a', 'b', 'c'])
    expect(espias.pregunta.mock.calls.map((c) => c[0])).toEqual(['vista', 'probar'])
  })

  test('desde Compartir, suscribirse guarda sin marca y además comparte', async () => {
    m.resultadoOferta = 'activo'
    abrir(toma('c1'))
    await esperar()
    await tocar('btn-compartir-nueva')
    expect(pregunta()).not.toBeNull()
    await tocar('btn-marca-probar')
    await esperar(50)
    expect(m.llamadas.map((l) => l[0])).toEqual(['limpio', 'compartir'])
    expect(espias.compartido).toHaveBeenCalledWith('visor')
  })

  // -Sigo+ para siempre, 25-12-2026- Y 'noCompletada', como 'fallo' pero con su aviso, 6 s. Antes: ['cerrada', 'fallo', 'porConfirmar']
  test.each(['cerrada', 'fallo', 'porConfirmar', 'noCompletada'] as const)('si la oferta vuelve %s, no se guarda y la pregunta sigue', async (r) => {
    m.resultadoOferta = r
    const v = abrir(toma('o-' + r))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    await tocar('btn-marca-probar')
    await esperar(50)
    expect(pregunta()).not.toBeNull()
    expect(guardados()).toHaveLength(0)
    if (r === 'fallo') expect(v.mostrarAviso).toHaveBeenCalledWith(es.ofertaNoAbrio, expect.anything())
    if (r === 'porConfirmar') expect(v.mostrarAviso).toHaveBeenCalledWith(es.marcaPorConfirmar, expect.anything())
    if (r === 'noCompletada') {
      expect(v.mostrarAviso).toHaveBeenCalledWith(es.ofertaNoCompletada, { duracionMs: 6000 })
      expect(v.mostrarAviso).not.toHaveBeenCalledWith(es.ofertaNoAbrio, expect.anything())
    }
    const conMarca = document.querySelector('[data-testid="btn-marca-guardar"]') as HTMLButtonElement
    expect(conMarca.disabled).toBe(r === 'porConfirmar')
  })

  test('por confirmar no deja guardar con marca, y si la confirmación llega con la pregunta abierta, guarda sin marca', async () => {
    m.resultadoOferta = 'porConfirmar'
    abrir(toma('pc'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    await tocar('btn-marca-probar')
    await esperar(50)
    await tocar('btn-marca-guardar')
    expect(guardados()).toHaveLength(0)
    await act(async () => { fijarSuscripcionParaPruebas({ tipo: 'conSuscripcion', vence: null, periodo: 'NORMAL', pedidoEn: null }) })
    await esperar(50)
    expect(pregunta()).toBeNull()
    expect(guardados().map((l) => l[0])).toEqual(['limpio'])
  })

  // -Sigo+ para siempre, 25-12-2026- Una oferta que no se completó deja guardar con marca, como un fallo.
  test('no completada: la pregunta sigue y «Guardar con marca» guarda con marca', async () => {
    m.resultadoOferta = 'noCompletada'
    abrir(toma('nc'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    await tocar('btn-marca-probar')
    await esperar(50)
    expect(pregunta()).not.toBeNull()
    await tocar('btn-marca-guardar')
    expect(pregunta()).toBeNull()
    expect(guardados().map((l) => l[0])).toEqual(['conMarca'])
  })

  // -Sigo+ para siempre, 25-12-2026- Faltaba de la cuarta parte. Con la pregunta por confirmar, «Guardar con marca» no
  // guarda aunque el botón no estuviera desactivado: se llama directo, saltándose el botón. La protege la línea
  // `if (!p || p.esperando || p.porConfirmar) return` de guardarConMarcaDesdePregunta.
  test('por confirmar: llamar «Guardar con marca» directo, sin el botón, tampoco guarda', async () => {
    m.resultadoOferta = 'porConfirmar'
    abrir(toma('pd'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    await tocar('btn-marca-probar')
    await esperar(50)
    expect(espias.propsPregunta).not.toBeNull()
    await act(async () => { espias.propsPregunta!.onGuardarConMarca() })
    await esperar(50)
    expect(guardados()).toHaveLength(0)
    expect(pregunta()).not.toBeNull()
    expect(espias.pregunta.mock.calls.map((c) => c[0])).not.toContain('conMarca')
  })

  test('mientras se espera la oferta, los botones no responden y el atrás se consume sin cerrar nada', async () => {
    let soltarOferta: () => void = () => {}
    m.esperarOferta = new Promise<void>((r) => { soltarOferta = r })
    const v = abrir(toma('e1'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    await tocar('btn-marca-probar')
    const lleno = document.querySelector('[data-testid="btn-marca-probar"]') as HTMLButtonElement
    expect(lleno.textContent).toBe(es.marcaConfirmando)
    expect(lleno.disabled).toBe(true)
    expect((document.querySelector('[data-testid="btn-marca-guardar"]') as HTMLButtonElement).disabled).toBe(true)
    let consumido = false
    await act(async () => { consumido = v.salir.current!() })
    expect(consumido).toBe(true)
    await tocar('capa-dialogo-marca')
    expect(pregunta()).not.toBeNull()
    await act(async () => { soltarOferta() })
    await esperar(30)
    expect(pregunta()).not.toBeNull()
  })

  test('el atrás cierra la pregunta y no la pantalla; tocar afuera también; cerrar se mide una vez', async () => {
    const v = abrir(toma('b1'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    let consumido = false
    await act(async () => { consumido = v.salir.current!() })
    expect(consumido).toBe(true)
    expect(pregunta()).toBeNull()
    expect(v.onCerrar).not.toHaveBeenCalled()
    // Sin pregunta, el atrás vuelve a ser de la pantalla.
    await act(async () => { consumido = v.salir.current!() })
    expect(consumido).toBe(false)
    await tocar('guardar-galeria-desde-reproductor')
    await tocar('capa-dialogo-marca')
    expect(pregunta()).toBeNull()
    expect(v.onCerrar).not.toHaveBeenCalled()
    expect(guardados()).toHaveLength(0)
    expect(espias.pregunta.mock.calls.map((c) => c[0])).toEqual(['vista', 'cerrar', 'vista', 'cerrar'])
    // Cerrar no cuenta como elección: el siguiente vuelve a preguntar.
    await tocar('guardar-galeria-desde-reproductor')
    expect(pregunta()).not.toBeNull()
  })

  test('si la pantalla se desmonta mientras se espera la oferta, lo que llega no guarda ni comparte', async () => {
    m.resultadoOferta = 'activo'
    let soltarOferta: () => void = () => {}
    m.esperarOferta = new Promise<void>((r) => { soltarOferta = r })
    abrir(toma('d1'))
    await esperar()
    await tocar('btn-compartir-nueva')
    await tocar('btn-marca-probar')
    cleanup()
    await act(async () => { soltarOferta() })
    await esperar(50)
    expect(m.llamadas).toHaveLength(0)
  })
})

describe('tres videos sin marca: guardados a la vez', () => {
  test('cerrar la pantalla mientras guarda: cuenta una vez y avisa; al volver a abrirla no parte otro guardado', async () => {
    m.retener = true
    const v = abrir(toma('x1'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    expect(guardados()).toHaveLength(1)
    v.unmount()
    // Vuelve a abrir la misma toma mientras se sigue guardando: se ve guardando y Guardar no parte otro.
    abrir(toma('x1'))
    await esperar()
    const boton = document.querySelector('[data-testid="guardar-galeria-desde-reproductor"]') as HTMLButtonElement
    expect(boton.disabled).toBe(true)
    await act(async () => { fireEvent.click(boton) })
    await tocar('btn-compartir-nueva')
    expect(guardados()).toHaveLength(1)
    await act(async () => { m.soltar.forEach((f) => f()) })
    await esperar(50)
    expect(tomasSinMarca()).toEqual(['x1'])
    expect(v.onGuardadoEnGaleria).toHaveBeenCalledWith(true, es.galeriaGuardada, { quedan: 2 })
    expect(espias.guardado).toHaveBeenCalledTimes(1)
  })

  // -Sigo+ para siempre, 25-12-2026- Faltaba de la cuarta parte. Si Sigo+ llega mientras se guarda un video limpio,
  // ese video no cuenta. La protege `!conSuscripcionAlVolver` en `const cuenta = reservado && !conSuscripcionAlVolver ? ...`.
  test('si Sigo+ se activa mientras se guarda un video limpio, ese video no cuenta', async () => {
    localStorage.setItem(CLAVE_VIDEOS_SIN_MARCA, JSON.stringify(['a', 'b']))
    m.retener = true
    const v = abrir(toma('s1'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    expect(guardados().map((l) => l[0])).toEqual(['limpio'])
    await act(async () => { fijarSuscripcionParaPruebas({ tipo: 'conSuscripcion', vence: null, periodo: 'NORMAL', pedidoEn: null, plan: 'para_siempre', seCobra: false }) })
    await act(async () => { m.soltar.forEach((f) => f()) })
    await esperar(50)
    expect(tomasSinMarca()).toEqual(['a', 'b'])
    expect(v.onGuardadoEnGaleria).toHaveBeenCalledWith(true, es.galeriaGuardada)
    expect(espias.guardado).toHaveBeenCalledWith(expect.objectContaining({ conMarca: false }))
  })

  test('dos tomas a la vez con un solo video disponible: sale una limpia, y si esa falla, el lugar se libera', async () => {
    localStorage.setItem(CLAVE_VIDEOS_SIN_MARCA, JSON.stringify(['a', 'b']))
    m.retener = true
    const primera = abrir(toma('y1'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    expect(guardados().map((l) => l[0])).toEqual(['limpio'])
    primera.unmount()
    abrir(toma('y2'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    // El único lugar está reservado: pregunta.
    expect(pregunta()).not.toBeNull()
    await tocar('capa-dialogo-marca')
    expect(guardados()).toHaveLength(1)
    // La primera falla: el lugar se libera, y la segunda sale limpia.
    m.retener = false
    await act(async () => { m.soltar.forEach((f) => f(false)) })
    await esperar(30)
    expect(tomasSinMarca()).toEqual(['a', 'b'])
    await tocar('guardar-galeria-desde-reproductor')
    expect(pregunta()).toBeNull()
    expect(guardados().map((l) => l[0])).toEqual(['limpio', 'limpio'])
    expect(tomasSinMarca()).toEqual(['a', 'b', 'y2'])
  })
})

describe('tres videos sin marca: recién abierta la app -sinDatos-', () => {
  test('si llega Sigo+ dentro de la espera, limpio y sin gastar; el botón ya está en «guardando»', async () => {
    fijarSuscripcionParaPruebas({ tipo: 'sinDatos' })
    abrir(toma('sd1'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    expect((document.querySelector('[data-testid="guardar-galeria-desde-reproductor"]') as HTMLButtonElement).disabled).toBe(true)
    expect(guardados()).toHaveLength(0)
    await act(async () => { fijarSuscripcionParaPruebas({ tipo: 'conSuscripcion', vence: null, periodo: 'NORMAL', pedidoEn: null }) })
    await esperar(50)
    expect(guardados().map((l) => l[0])).toEqual(['limpio'])
    expect(quedanSinMarca()).toBe(3)
  })

  test('si no llega en 3 s, sigue la regla como sin Sigo+ -y lo dice en la consola-', async () => {
    localStorage.setItem(CLAVE_VIDEOS_SIN_MARCA, JSON.stringify(['a', 'b', 'c']))
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {})
    fijarSuscripcionParaPruebas({ tipo: 'sinDatos' })
    abrir(toma('sd2'))
    await esperar()
    await tocar('guardar-galeria-desde-reproductor')
    await esperar(3100)
    expect(pregunta()).not.toBeNull()
    expect(guardados()).toHaveLength(0)
    expect(aviso).toHaveBeenCalledWith('[marca]', expect.stringContaining('3 s'))
    aviso.mockRestore()
  }, 10_000)
})
