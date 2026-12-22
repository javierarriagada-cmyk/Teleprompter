import React from 'react'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, act, fireEvent } from '@testing-library/react'
import BibliotecaView, {
  PASOS_PISTA_DESLIZAR,
  MS_PISTA_DESLIZAR,
  MS_MOVIMIENTO_PISTA_DESLIZAR,
  PISTA_DESLIZAR_PX,
  fondoPistaDeslizar
} from '../components/BibliotecaView'
import { reiniciarMarcasGuiaParaPruebas } from '../lib/marcasGuia'
import { ResumenGuion } from '../datos/modelo'

// LA PISTA DE DESLIZAR, UN POCO MÁS LENTA -cuadro pequeño, 0.4, 22-12-2026, velocidad aprobada por Javier con el video 41-.
// Solo lógica: los tiempos aprobados y qué fondo asoma en cada momento. El resorte lo mira Javier en el teléfono.

const guion = (id: string, titulo: string): ResumenGuion => ({ id, titulo, idioma: 'es', modificado: Date.now(), palabras: 120 })

describe('Los tiempos de la pista de deslizar', () => {
  test('cada movimiento 460 ms; pasos en 0, 850, 1500 y 2350; termina a los 3100', () => {
    expect(MS_MOVIMIENTO_PISTA_DESLIZAR).toBe(460)
    expect(PASOS_PISTA_DESLIZAR).toEqual([[0, -PISTA_DESLIZAR_PX], [850, 0], [1500, PISTA_DESLIZAR_PX], [2350, 0]])
    expect(MS_PISTA_DESLIZAR).toBe(3100)
    expect(PISTA_DESLIZAR_PX).toBe(56)
  })

  test('el fondo del último lado se queda hasta que la vuelta termina', () => {
    expect(fondoPistaDeslizar(0)).toBe('borrar')
    // La vuelta de Borrar empieza a los 850 y termina a los 850 + 460.
    expect(fondoPistaDeslizar(900)).toBe('borrar')
    expect(fondoPistaDeslizar(850 + 459)).toBe('borrar')
    expect(fondoPistaDeslizar(850 + 460)).toBeNull()
    expect(fondoPistaDeslizar(1500)).toBe('archivar')
    expect(fondoPistaDeslizar(2350 + 200)).toBe('archivar')
    expect(fondoPistaDeslizar(2350 + 460)).toBeNull()
    expect(fondoPistaDeslizar(MS_PISTA_DESLIZAR)).toBeNull()
  })
})

describe('La pista en la portada', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    reiniciarMarcasGuiaParaPruebas()
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  function portada() {
    return render(
      <BibliotecaView
        guiones={[guion('a', 'Uno'), guion('b', 'Dos'), guion('c', 'Tres')]}
        onAbrir={vi.fn()}
        onCrearNuevo={vi.fn()}
        onBorrar={vi.fn()}
        onArchivar={vi.fn()}
      />
    )
  }

  test('con la fila ya de vuelta en 0, el fondo de Borrar sigue hasta que termina la vuelta', () => {
    portada()
    // La pista se decide a los 900 ms de entrar y empieza ahí.
    act(() => { vi.advanceTimersByTime(900) })
    act(() => { vi.advanceTimersByTime(10) })
    expect(screen.queryByTestId('accion-revelada-borrar-a')).not.toBeNull()
    // Empezó la vuelta -dragX ya vale 0-: el fondo sigue.
    act(() => { vi.advanceTimersByTime(850 + 100) })
    expect(screen.queryByTestId('accion-revelada-borrar-a')).not.toBeNull()
    // Terminó la vuelta: se fue.
    act(() => { vi.advanceTimersByTime(MS_MOVIMIENTO_PISTA_DESLIZAR) })
    expect(screen.queryByTestId('accion-revelada-borrar-a')).toBeNull()
    act(() => { vi.advanceTimersByTime(300) })
    expect(screen.queryByTestId('accion-revelada-archivar-a')).not.toBeNull()
  })

  test('tocar la fila corta la pista al instante, con su fondo', () => {
    portada()
    act(() => { vi.advanceTimersByTime(900) })
    act(() => { vi.advanceTimersByTime(10) })
    expect(screen.queryByTestId('accion-revelada-borrar-a')).not.toBeNull()
    fireEvent.pointerDown(screen.getByTestId('fila-guion-a'))
    expect(screen.queryByTestId('accion-revelada-borrar-a')).toBeNull()
    act(() => { vi.advanceTimersByTime(MS_PISTA_DESLIZAR) })
    expect(screen.queryByTestId('accion-revelada-archivar-a')).toBeNull()
  })
})
