import React from 'react'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, act, fireEvent } from '@testing-library/react'
import BibliotecaView from '../components/BibliotecaView'
import { marcarComoVista, marcaYaVista, hayMarcaEnSesion, reiniciarMarcasGuiaParaPruebas } from '../lib/marcasGuia'
import { ResumenGuion, ResumenGrabacion } from '../datos/modelo'

// EL GLOBO NO QUEDA ENCIMA DE OTRA PANTALLA -cuadro pequeño, 0.1, 22-12-2026-. Prueba 886 de Javier: con «Mantén apretado
// Leer para grabar directo» a la vista, tocar Leer abría la lectura y el globo se quedaba encima. Dos causas: tocar el
// ancla no cerraba el globo -MarcaGuia, efecto fuera- y la portada, montada detrás de Leer y Grabar, no se enteraba de
// que estaba tapada -BibliotecaView, prop tapada-. Solo lógica: qué está a la vista y qué se llama, no dónde.

const guion = (id: string, titulo: string): ResumenGuion => ({ id, titulo, idioma: 'es', modificado: Date.now(), palabras: 120 })
const toma = (id: string, guionId: string): ResumenGrabacion => ({
  id, guionId, tituloGuion: '', creado: 0, duracionMs: 1000, bytes: 1, ruta: '', rutaMiniatura: '', tieneAudio: true, incompleta: false
})
const guiones = [guion('a', 'Uno'), guion('b', 'Dos'), guion('c', 'Tres')]

function Portada({ tapada = false, onLeer = vi.fn() }: { tapada?: boolean; onLeer?: () => void }) {
  return (
    <BibliotecaView
      guiones={guiones}
      onAbrir={vi.fn()}
      onLeerDirecto={onLeer}
      onCrearNuevo={vi.fn()}
      onBorrar={vi.fn()}
      onArchivar={vi.fn()}
      grabaciones={[toma('t1', 'a')]}
      onAbrirGrabacion={vi.fn()}
      onBorrarGrabacion={vi.fn()}
      tapada={tapada}
    />
  )
}

// Deja como siguiente la pista de mantener apretado Leer: las dos de antes ya vistas.
function siguienteEsLeer() {
  marcarComoVista('deslizarGuiones')
  marcarComoVista('mantenerGuion')
}

describe('El globo de una pista no queda sobre otra pantalla', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    reiniciarMarcasGuiaParaPruebas()
    siguienteEsLeer()
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  test('abrir la pista, pasar a la lectura: no queda ninguna a la vista y no vuelve', () => {
    const { rerender } = render(<Portada />)
    act(() => { vi.advanceTimersByTime(950) })
    expect(screen.queryByTestId('marca-guia-mantenerLeer')).not.toBeNull()
    expect(marcaYaVista('mantenerLeer')).toBe(true)
    rerender(<Portada tapada />)
    expect(screen.queryByTestId('marca-guia-mantenerLeer')).toBeNull()
    // Liberada: otra pista -de otra pantalla- puede salir.
    expect(hayMarcaEnSesion()).toBe(false)
    // Mientras sigue tapada no abre ninguna, por mucho que pase el tiempo.
    act(() => { vi.advanceTimersByTime(3000) })
    expect(document.querySelector('[data-testid^="marca-guia-mantener"]')).toBeNull()
  })

  // Grabar, el editor, el visor de la toma y Ajustes llegan a la portada por la misma puerta: tapada. App la calcula
  // -vista distinta de biblioteca, una toma abierta o Ajustes abierto-; aquí se prueba que la portada la obedece.
  test.each(['Grabar', 'el editor', 'el visor', 'Ajustes'])('lo mismo tapada por %s', () => {
    const { rerender } = render(<Portada />)
    act(() => { vi.advanceTimersByTime(950) })
    expect(screen.queryByTestId('marca-guia-mantenerLeer')).not.toBeNull()
    rerender(<Portada tapada />)
    expect(document.querySelector('[data-testid^="marca-guia-"]')).toBeNull()
  })

  test('tocar el ancla cierra el globo y su acción ocurre una vez', () => {
    const onLeer = vi.fn()
    render(<Portada onLeer={onLeer} />)
    act(() => { vi.advanceTimersByTime(950) })
    const leer = screen.getByTestId('btn-leer-tarjeta')
    expect(screen.queryByTestId('marca-guia-mantenerLeer')).not.toBeNull()
    fireEvent.pointerDown(leer)
    expect(screen.queryByTestId('marca-guia-mantenerLeer')).toBeNull()
    fireEvent.pointerUp(leer)
    fireEvent.click(leer)
    expect(onLeer).toHaveBeenCalledTimes(1)
  })

  test('con la portada tapada antes de los 900 ms no se abre ni se gasta ninguna', () => {
    const { rerender } = render(<Portada />)
    act(() => { vi.advanceTimersByTime(500) })
    rerender(<Portada tapada />)
    act(() => { vi.advanceTimersByTime(2000) })
    expect(document.querySelector('[data-testid^="marca-guia-"]')).toBeNull()
    expect(marcaYaVista('mantenerLeer')).toBe(false)
    expect(hayMarcaEnSesion()).toBe(false)
  })

  test('al volver a la portada empieza otra visita: sale la siguiente, la cerrada no vuelve', () => {
    const { rerender } = render(<Portada />)
    act(() => { vi.advanceTimersByTime(950) })
    expect(screen.queryByTestId('marca-guia-mantenerLeer')).not.toBeNull()
    rerender(<Portada tapada />)
    rerender(<Portada />)
    act(() => { vi.advanceTimersByTime(950) })
    expect(screen.queryByTestId('marca-guia-mantenerLeer')).toBeNull()
    expect(screen.queryByTestId('marca-guia-mantenerToma')).not.toBeNull()
  })
})
