import React from 'react'
import { describe, test, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { PanelAjustesFlotante, OrigenAjustes } from '../components/PanelAjustes'

// AJUSTES COMO PANTALLA PROPIA -como-las-mejores, bloque E, 21-12-2026-. Desde la portada y el editor: una pantalla
// con su barra y su título grande, Sigo+ arriba, sin vista previa, y cada opción en su propia pantalla que se vuelve
// con la flecha. Desde Leer y Grabar sigue el panel. Solo lógica: el movimiento lo mira Javier en el teléfono.
function ajustes(origen: OrigenAjustes, onCerrar = () => {}, onElegirLetra = (_n: number) => {}) {
  return React.createElement(PanelAjustesFlotante, {
    origen,
    onCerrar,
    tema: 'oscuro',
    setTema: () => {},
    ajustesLectura: {
      fontSize: 24, onElegirLetra, tipoFuente: 'sans', setTipoFuente: () => {}, columnaAngosta: false, marginPercent: 5,
      setColumnaAngosta: () => {}, setMarginPercent: () => {}, colorFondo: '#000000', colorLetra: '#FFFFFF',
      setColorFondo: () => {}, setColorLetra: () => {}, mirror: false, setMirror: () => {}, mostrarTiempo: true,
      setMostrarTiempo: () => {}
    }
  } as any)
}

describe('Ajustes como pantalla propia', () => {
  afterEach(() => cleanup())

  test('desde la portada: barra con volver, título grande, Sigo+ arriba y sin vista previa', () => {
    render(ajustes('portada'))
    expect(screen.getByTestId('barra-ajustes')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Ajustes' })).toBeTruthy()
    expect(screen.queryByTestId('muestra-lectura-ajustes')).toBeNull()
    const lista = screen.getByTestId('ajustes-desplazable')
    const sigo = screen.getByTestId('tarjeta-sigo-mas')
    const lectura = screen.getByTestId('fila-tamano-letra')
    // Sigo+ va antes que todo lo demás de la lista.
    expect(lista.contains(sigo)).toBe(true)
    expect(sigo.compareDocumentPosition(lectura) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(sigo.className).toContain('apretada')
  })

  // -cuadro pequeño, 22-12-2026- Vuelve el cuadro: cada opción se abre en su cuadro pegado a la fila, se elige y se cierra.
  // No existe la capa ajustes-opcion. Antes:
  // test('cada opción se abre en su pantalla, se elige y vuelve; la flecha de arriba cierra Ajustes', () => {
  //   const cerrar = vi.fn()
  //   const elegir = vi.fn()
  //   render(ajustes('portada', cerrar, elegir))
  //   expect(screen.getByTestId('ajustes-opcion').className).not.toContain('abierta')
  //   fireEvent.click(screen.getByTestId('fila-tamano-letra'))
  //   const opcion = screen.getByTestId('ajustes-opcion')
  //   expect(opcion.className).toContain('abierta')
  //   expect(opcion.contains(screen.getByTestId('dialogo-letra'))).toBe(true)
  //   fireEvent.click(screen.getByTestId('opcion-letra-32'))
  //   expect(elegir).toHaveBeenCalledWith(32)
  //   expect(screen.queryByTestId('dialogo-letra')).toBeNull()
  //   expect(screen.getByTestId('ajustes-opcion').className).not.toContain('abierta')
  //   fireEvent.click(screen.getByTestId('fila-tipo-letra'))
  //   fireEvent.click(screen.getByTestId('btn-volver-opcion'))
  //   expect(screen.queryByTestId('dialogo-tipo')).toBeNull()
  //   fireEvent.click(screen.getByTestId('btn-cerrar-ajustes-toma'))
  //   expect(cerrar).toHaveBeenCalledTimes(1)
  // })
  test('cada opción se abre en su cuadro, se elige y se cierra; la flecha de arriba cierra Ajustes', () => {
    const cerrar = vi.fn()
    const elegir = vi.fn()
    render(ajustes('portada', cerrar, elegir))
    expect(screen.queryByTestId('ajustes-opcion')).toBeNull()
    fireEvent.click(screen.getByTestId('fila-tamano-letra'))
    expect(screen.getByTestId('dialogo-letra')).toBeTruthy()
    expect(screen.getByTestId('capa-dialogo-ajustes')).toBeTruthy()
    fireEvent.click(screen.getByTestId('opcion-letra-32'))
    expect(elegir).toHaveBeenCalledWith(32)
    expect(screen.queryByTestId('dialogo-letra')).toBeNull()
    fireEvent.click(screen.getByTestId('fila-tipo-letra'))
    fireEvent.click(screen.getByTestId('capa-dialogo-ajustes'))
    expect(screen.queryByTestId('dialogo-tipo')).toBeNull()
    fireEvent.click(screen.getByTestId('btn-cerrar-ajustes-toma'))
    expect(cerrar).toHaveBeenCalledTimes(1)
  })

  test('el editor también es pantalla; Leer y Grabar siguen con el panel', () => {
    render(ajustes('editor'))
    expect(screen.getByTestId('barra-ajustes')).toBeTruthy()
    cleanup()
    render(ajustes('leer'))
    expect(screen.queryByTestId('barra-ajustes')).toBeNull()
    expect(screen.getByTestId('capa-panel-ajustes')).toBeTruthy()
  })
})
