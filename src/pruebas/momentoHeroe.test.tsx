// -encargo «momento heroe», 18-12-2026- Pruebas de logica del momento heroe: el color de la cuenta, el boton de
// empezar «en marcha» al empezar y su vuelta si la toma no empieza, el camino directo de la primera vez y la cuenta
// sin animacion con el movimiento apagado. Solo logica: nada de posiciones ni de orden en pantalla.
import React from 'react'
import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest'
import { render, act, fireEvent, screen, waitFor } from '@testing-library/react'
import 'fake-indexeddb/auto'
import App from '../App'
import CuentaRegresiva from '../components/CuentaRegresiva'
import { RepositorioMemoria } from '../datos/RepositorioMemoria'
import { Guion } from '../datos/modelo'
import { MotorDeVoz } from '../motor/MotorDeVoz'

// Motor que deja el permiso del microfono en suspenso hasta que la prueba lo suelta: asi se ve el boton mientras
// la toma esta arrancando.
class MotorPermisoEnSuspenso implements MotorDeVoz {
  readonly id = 'fake' as const
  readonly nombre = 'Motor Permiso En Suspenso'
  private soltarPermiso: ((ok: boolean) => void) | null = null
  pedidos = 0

  async disponible(): Promise<boolean> { return true }
  async listo(): Promise<boolean> { return true }
  async iniciar(): Promise<void> {}
  async detener(): Promise<void> {}
  pedirMicrofono(): Promise<boolean> {
    this.pedidos += 1
    return new Promise((r) => { this.soltarPermiso = r })
  }
  async abrirAjustesDeLaApp(): Promise<void> {}
  soltar(ok: boolean) { this.soltarPermiso?.(ok); this.soltarPermiso = null }

  onParcial(): () => void { return () => {} }
  onFinal(): () => void { return () => {} }
  onError(): () => void { return () => {} }
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))

function guionDePrueba(id: string, titulo: string): Guion {
  return {
    id,
    titulo,
    idioma: 'es',
    creado: Date.now(),
    modificado: Date.now(),
    bloques: [{ id: 'b1', nombre: '', texto: 'Hola. Este es un texto inventado para probar el boton.' }]
  }
}

function fingirMovimientoReducido(reducido: boolean) {
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: reducido && q.includes('prefers-reduced-motion'),
    media: q,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false
  }))
}

beforeEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('momento heroe: la cuenta atras', () => {
  test('1. CuentaRegresiva usa el color de la letra que recibe: con la pareja blanca, el numero no es blanco', () => {
    // La pareja blanca: fondo blanco y letra negra. Antes el numero era siempre blanco -blanco sobre blanco-.
    render(<CuentaRegresiva valor={3} colorLetra="#000000" />)
    const cuenta = screen.getByTestId('cuenta-regresiva')
    const color = cuenta.style.getPropertyValue('--cuenta-color')
    expect(color).toBe('#000000')
    expect(color.toLowerCase()).not.toBe('#ffffff')
    expect(screen.getByTestId('cuenta-numero').textContent).toBe('3')
  })

  test('4. Con movimiento apagado, la cuenta no tiene animacion', () => {
    fingirMovimientoReducido(true)
    const { rerender } = render(<CuentaRegresiva valor={3} colorLetra="#000000" />)
    let numero = screen.getByTestId('cuenta-numero')
    expect(numero.getAttribute('data-animada')).toBe('no')
    expect(numero.classList.contains('animada')).toBe(false)
    // Al cambiar de numero tampoco queda un numero saliente animado.
    rerender(<CuentaRegresiva valor={2} colorLetra="#000000" />)
    numero = screen.getByTestId('cuenta-numero')
    expect(numero.getAttribute('data-animada')).toBe('no')
    expect(document.querySelectorAll('.cuenta-numero.saliendo').length).toBe(0)
  })

  test('4b. Con movimiento encendido, la cuenta si se anima -control de la prueba 4-', () => {
    fingirMovimientoReducido(false)
    render(<CuentaRegresiva valor={3} colorLetra="#000000" />)
    const numero = screen.getByTestId('cuenta-numero')
    expect(numero.getAttribute('data-animada')).toBe('si')
    expect(numero.classList.contains('animada')).toBe(true)
  })
})

describe('momento heroe: el boton de empezar', () => {
  test('2. El boton queda «en marcha» al empezar y vuelve a su forma si la toma no empieza', async () => {
    const motor = new MotorPermisoEnSuspenso()
    const repo = new RepositorioMemoria()
    await repo.guardar(guionDePrueba('g-heroe', 'Guion inventado'))

    render(<App motor={motor} repoOverride={repo} />)
    await act(async () => { await esperar(100) })

    await act(async () => {
      fireEvent.click(screen.getByTestId('fila-guion-g-heroe'))
      await esperar(100)
    })
    await act(async () => {
      fireEvent.click(screen.getByTestId('btn-leer-guion-fijo'))
      await esperar(100)
    })

    const boton = screen.getByTestId('btn-empezar-toma')
    expect(boton.getAttribute('data-en-marcha')).toBe('no')

    await act(async () => {
      fireEvent.click(boton)
      await esperar(50)
    })
    // Mientras se pide el microfono, el boton ya cambio de forma.
    await waitFor(() => expect(motor.pedidos).toBe(1))
    expect(screen.getByTestId('btn-empezar-toma').getAttribute('data-en-marcha')).toBe('si')

    // Se niega el microfono: la toma no empieza y el boton vuelve a ser circulo.
    await act(async () => {
      motor.soltar(false)
      await esperar(100)
    })
    const contenedor = screen.getByTestId('teleprompter-view-container')
    expect(contenedor.getAttribute('data-estado-toma')).toBe('listo')
    await waitFor(() =>
      expect(screen.getByTestId('btn-empezar-toma').getAttribute('data-en-marcha')).toBe('no')
    )
  })

  test('3. En el camino directo de la primera vez, el boton queda «en marcha»', async () => {
    const motor = new MotorPermisoEnSuspenso()
    const repo = new RepositorioMemoria()
    // La primera vez: solo el Hola, sin tomas ni videos. El id lleva el prefijo del Hola -esGuionHola-.
    await repo.guardar(guionDePrueba('bienvenida-1765843200000', 'Hola'))

    render(<App motor={motor} repoOverride={repo} />)
    await act(async () => { await esperar(150) })

    await act(async () => {
      fireEvent.click(await screen.findByTestId('btn-leer-tarjeta'))
      await esperar(150)
    })

    // Sin tocar Empezar: la lectura arranca sola y el boton ya esta transformado mientras se pide el microfono.
    await waitFor(() => expect(motor.pedidos).toBe(1))
    expect(screen.getByTestId('btn-empezar-toma').getAttribute('data-en-marcha')).toBe('si')

    await act(async () => {
      motor.soltar(false)
      await esperar(100)
    })
  })
})
