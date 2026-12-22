// -avisos de guardado, B, 22-12-2026- «VIDEO GUARDADO» A TRAVÉS DE <App>. Solo lógica, nada de posición ni orden
// -encargo-duet-avisos-de-guardado-22-dic.md, Pruebas-: con el visor abierto en la toma, sin botón y 4 s; cerrado y en
// la portada, con botón y 10 s; en la lectura, sin botón; al volver a abrir la toma con el aviso puesto, pasa a ir
// sobre el video; el botón comparte la copia guardada y no el archivo original, que ya se borró; si compartir falla, lo
// mismo que el Compartir del visor; otro aviso lo reemplaza y su duración no se corta; un guardado que falla sigue con
// su aviso de siempre. El CamaraNativa fingido es el de la tarea 87 -ayudaTarea87Nativo-.
import React from 'react'
import { describe, test, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'
import 'fake-indexeddb/auto'
import type { ResumenGrabacion } from '../datos/modelo'
import { es } from '../textos/es'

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

import App from '../App'
import { RepositorioMemoria } from '../datos/RepositorioMemoria'
import { MotorFake } from '../motor/MotorFake'
import { guionDePrueba, tomaDePrueba, esperar } from './ayudaTarea87'
import { MS_AVISO_CORTO, MS_AVISO_LARGO, MS_SALE_VIDEO_GUARDADO } from '../hooks/useAviso'

// La copia que deja guardarEnGaleria en el CamaraNativa fingido, y el archivo de la grabación, que el guardado borra.
const COPIA = 'content://media/copia'
const ORIGINAL = '/grabaciones/008a7133.mp4'

function reiniciar() {
  cleanup()
  localStorage.clear()
  const e = h.estado
  if (e) {
    e.llamadas.length = 0
    e.apkViejo = false
    e.analisis = null
    e.retenerGuardado = false
    e.soltar.length = 0
    e.guardadoFalla = null
    e.compartirFalla = null
  }
  h.tomas.length = 0
  h.tomas.push(tomaDePrueba({ orientacion: 'vertical' }))
}

// La portada con el guion y la toma -la tira «Videos»-.
async function abrirPortada() {
  const repo = new RepositorioMemoria()
  await repo.guardar(guionDePrueba())
  await act(async () => {
    render(<App repoOverride={repo} motor={new MotorFake()} />)
    await new Promise((r) => setTimeout(r, 600))
  })
}
// La toma desde la tira de la portada: al cerrar el visor se vuelve a la portada.
async function abrirTomaDesdePortada() {
  const tarjeta = await screen.findByTestId('tarjeta-grabacion-008a7133')
  await act(async () => {
    fireEvent.click(tarjeta.querySelector('button')!)
    await new Promise((r) => setTimeout(r, 80))
  })
  await screen.findByTestId('guardar-galeria-desde-reproductor')
}
async function guardar() {
  await act(async () => { fireEvent.click(screen.getByTestId('guardar-galeria-desde-reproductor')) })
  await esperar(40)
}
async function cerrarVisor() {
  await act(async () => { fireEvent.click(screen.getByTestId('btn-cerrar-reproductor')) })
  expect(screen.queryByTestId('reproductor-grabacion')).toBeNull()
}
async function soltarGuardado() {
  await act(async () => {
    h.estado.soltar.forEach((f: () => void) => f())
    await new Promise((r) => setTimeout(r, 60))
  })
}
const aviso = () => screen.queryByTestId('aviso-video-guardado')
const forma = () => aviso()?.parentElement?.getAttribute('data-forma') ?? null
const boton = () => screen.queryByTestId('btn-compartir-aviso-guardado')
const llamadasCompartir = () => h.estado.llamadas.filter(([n]: [string]) => n === 'compartir').map(([, o]: [string, any]) => o.uri)

// Que siga hasta casi el final y se haya ido poco después -con su salida de 200 ms-.
async function comprobarDuracion(ms: number) {
  await esperar(ms - 450)
  expect(aviso()).not.toBeNull()
  await esperar(450 + MS_SALE_VIDEO_GUARDADO + 250)
  expect(aviso()).toBeNull()
}

describe('«Video guardado» a través de <App>', () => {
  beforeEach(reiniciar)

  test('VG1 con el visor abierto en la toma: sobre el video, sin botón y 4 s, en la región que ya estaba', async () => {
    await abrirPortada()
    await abrirTomaDesdePortada()
    const region = screen.getByTestId('region-aviso')
    await guardar()
    expect(aviso()).not.toBeNull()
    expect(aviso()!.textContent).toBe(es.galeriaGuardada)
    expect(forma()).toBe('visor')
    expect(boton()).toBeNull()
    // B7: dentro de la región role="status" de siempre, que es la misma -no se creó otra-, y el visto no se anuncia.
    expect(region.contains(aviso())).toBe(true)
    expect(screen.getByTestId('region-aviso')).toBe(region)
    expect(document.querySelectorAll('[role="status"][data-testid="region-aviso"]').length).toBe(1)
    expect(aviso()!.querySelector('.visto-guardado')!.getAttribute('aria-hidden')).toBe('true')
    // Sin región propia: ni la píldora ni nada adentro es otra región viva.
    expect(aviso()!.getAttribute('role')).toBeNull()
    expect(aviso()!.querySelector('[role="status"]')).toBeNull()
    await comprobarDuracion(MS_AVISO_CORTO)
  }, 30_000)

  test('VG2 cerrado y en la portada: con Compartir y 10 s', async () => {
    await abrirPortada()
    await abrirTomaDesdePortada()
    h.estado.retenerGuardado = true
    await guardar()
    await cerrarVisor()
    await soltarGuardado()
    expect(aviso()).not.toBeNull()
    expect(forma()).toBe('portada')
    expect(boton()!.textContent).toBe(es.compartir)
    // Cerrado no se abre el menú de compartir solo -tarea 87-: solo con el botón.
    expect(llamadasCompartir()).toEqual([])
    await comprobarDuracion(MS_AVISO_LARGO)
  }, 40_000)

  test('VG3 el botón comparte la copia guardada y no el archivo original, y el aviso se va', async () => {
    await abrirPortada()
    await abrirTomaDesdePortada()
    h.estado.retenerGuardado = true
    await guardar()
    await cerrarVisor()
    await soltarGuardado()
    // El original ya se borró al guardar: queda solo la copia.
    expect(h.estado.llamadas.some(([n, o]: [string, any]) => n === 'borrarArchivo' && o.ruta === ORIGINAL)).toBe(true)
    await act(async () => { fireEvent.click(boton()!) })
    await esperar(30)
    expect(llamadasCompartir()).toEqual([COPIA])
    expect(aviso()).toBeNull()
  }, 30_000)

  test('VG4 si compartir falla, lo mismo que el Compartir del visor: «No se pudo compartir»', async () => {
    await abrirPortada()
    await abrirTomaDesdePortada()
    h.estado.retenerGuardado = true
    await guardar()
    await cerrarVisor()
    await soltarGuardado()
    h.estado.compartirFalla = 'el menú no se abrió'
    await act(async () => { fireEvent.click(boton()!) })
    await esperar(30)
    expect(screen.getByText(es.noSeCompartio)).not.toBeNull()
    // Y si la copia ya no existe, la toma se quita sin aviso, como en el visor.
    cleanup()
    reiniciar()
    await abrirPortada()
    await abrirTomaDesdePortada()
    h.estado.retenerGuardado = true
    await guardar()
    await cerrarVisor()
    await soltarGuardado()
    h.estado.compartirFalla = 'no existe'
    await act(async () => { fireEvent.click(boton()!) })
    await esperar(80)
    expect(screen.queryByTestId('tarjeta-grabacion-008a7133')).toBeNull()
    expect(screen.queryByText(es.noSeCompartio)).toBeNull()
  }, 40_000)

  test('VG5 en la lectura: sin botón y 4 s', async () => {
    await abrirPortada()
    await abrirTomaDesdePortada()
    h.estado.retenerGuardado = true
    await guardar()
    await cerrarVisor()
    await act(async () => { fireEvent.click(screen.getByTestId('btn-leer-tarjeta')) })
    await screen.findByTestId('btn-empezar-toma')
    await soltarGuardado()
    expect(aviso()).not.toBeNull()
    expect(forma()).toBe('comun')
    expect(boton()).toBeNull()
    await comprobarDuracion(MS_AVISO_CORTO)
  }, 30_000)

  test('VG6 si vuelve a abrir esa toma con el aviso puesto, pasa a ir sobre el video, sin botón', async () => {
    await abrirPortada()
    await abrirTomaDesdePortada()
    h.estado.retenerGuardado = true
    await guardar()
    await cerrarVisor()
    await soltarGuardado()
    expect(forma()).toBe('portada')
    const tarjeta = screen.getByTestId('tarjeta-grabacion-008a7133')
    await act(async () => {
      fireEvent.click(tarjeta.querySelector('button')!)
      await new Promise((r) => setTimeout(r, 80))
    })
    expect(screen.getByTestId('reproductor-grabacion')).not.toBeNull()
    expect(forma()).toBe('visor')
    expect(boton()).toBeNull()
  }, 30_000)

  test('VG7 otro aviso lo reemplaza y su duración no se corta, tampoco durante la salida', async () => {
    await abrirPortada()
    await abrirTomaDesdePortada()
    await guardar()
    expect(forma()).toBe('visor')
    // Ya guardada, el Compartir del visor; si falla, su aviso de 2 s reemplaza a «Video guardado» poco antes de que este
    // se vaya. A los 4 s de «Video guardado» -su temporizador viejo- el aviso nuevo sigue.
    await esperar(MS_AVISO_CORTO - 700)
    h.estado.compartirFalla = 'el menú no se abrió'
    await act(async () => { fireEvent.click(screen.getByTestId('btn-compartir-toma')) })
    await esperar(30)
    expect(aviso()).toBeNull()
    expect(screen.getByText(es.noSeCompartio)).not.toBeNull()
    await esperar(700 + MS_SALE_VIDEO_GUARDADO + 200)
    expect(screen.getByText(es.noSeCompartio)).not.toBeNull()
  }, 30_000)

  test('VG8 un guardado que falla sigue mostrando su aviso de siempre', async () => {
    await abrirPortada()
    await abrirTomaDesdePortada()
    h.estado.guardadoFalla = 'el codificador se cayó'
    await guardar()
    expect(aviso()).toBeNull()
    expect(screen.getByText(es.galeriaNoSeGuardoPorque.replace('{detalle}', 'el codificador se cayó'))).not.toBeNull()
  }, 30_000)
})
