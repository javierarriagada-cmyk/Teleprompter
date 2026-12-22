import React, { useState } from 'react'
import { describe, test, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, screen, cleanup, act } from '@testing-library/react'
import { PanelAjustesFlotante, PanelAjustes, OrigenAjustes } from '../components/PanelAjustes'
import { tamanoMuestraAa, anchoMuestraRenglones } from '../components/FichasAjustes'
import { AjustesLectura } from '../components/FilasAjustesLectura'
import { PAREJAS_COLOR } from '../datos/modelo'
import { es } from '../textos/es'

// EL CUADRO PEQUEÑO Y LAS FICHAS VIVAS -cuadro pequeño, 22-12-2026-. Solo lógica: qué se aplica y cuándo, qué se cierra,
// dónde cae el foco, qué guarda cada ficha. La forma y el movimiento los mira Javier en el teléfono y en las fotos.

function ajustesBase(extra: Partial<AjustesLectura> = {}): AjustesLectura {
  return {
    fontSize: 24, onElegirLetra: () => {}, tipoFuente: 'sans', setTipoFuente: () => {}, columnaAngosta: false, marginPercent: 5,
    setColumnaAngosta: () => {}, setMarginPercent: () => {}, colorFondo: '#000000', colorLetra: '#FFFFFF',
    setColorFondo: () => {}, setColorLetra: () => {}, mirror: false, setMirror: () => {}, mostrarTiempo: true,
    setMostrarTiempo: () => {}, ...extra
  }
}

// Con estado de verdad: lo que se elige vuelve a la pantalla, como en App.
function AjustesConEstado({ origen = 'portada' as OrigenAjustes, onCerrar = () => {}, alGuardarEspejo = (_v: boolean) => {} }) {
  const [fontSize, setFontSize] = useState(24)
  const [mirror, setMirror] = useState(false)
  const [colorFondo, setColorFondo] = useState('#000000')
  const [colorLetra, setColorLetra] = useState('#FFFFFF')
  return React.createElement(PanelAjustesFlotante, {
    origen,
    onCerrar,
    tema: 'oscuro',
    setTema: () => {},
    ajustesLectura: ajustesBase({
      fontSize, onElegirLetra: setFontSize, mirror,
      setMirror: (v: boolean) => { alGuardarEspejo(v); setMirror(v) },
      colorFondo, colorLetra, setColorFondo, setColorLetra
    })
  } as any)
}

describe('El cuadro pequeño', () => {
  afterEach(() => cleanup())

  test('el valor se aplica en el toque, sin esperar el cierre', () => {
    const elegir = vi.fn()
    render(React.createElement(PanelAjustesFlotante, { origen: 'portada', onCerrar: () => {}, tema: 'oscuro', setTema: () => {}, ajustesLectura: ajustesBase({ onElegirLetra: elegir }) } as any))
    fireEvent.click(screen.getByTestId('fila-tamano-letra'))
    vi.useFakeTimers()
    try {
      fireEvent.click(screen.getByTestId('opcion-letra-42'))
      // Antes de que pase un solo milisegundo: ya está aplicado.
      expect(elegir).toHaveBeenCalledWith(42)
    } finally {
      vi.useRealTimers()
    }
  })

  test('la ficha cambia en el mismo toque: el tamaño dice el nuevo valor', () => {
    render(React.createElement(AjustesConEstado))
    fireEvent.click(screen.getByTestId('fila-tamano-letra'))
    fireEvent.click(screen.getByTestId('opcion-letra-32'))
    expect(screen.getByTestId('fila-tamano-letra').getAttribute('aria-label')).toBe(`${es.tamanoLetra}, 32`)
  })

  test('con el cuadro abierto, atrás cierra el cuadro y no Ajustes', () => {
    let cerrarDentro: (() => boolean) | null = null
    const cerrar = vi.fn()
    render(React.createElement(PanelAjustes, {
      origen: 'portada', comoPantalla: true, onCerrar: cerrar, tema: 'oscuro', setTema: () => {}, hostMenus: null,
      ajustesLectura: ajustesBase(),
      onRegistrarCerrarDentro: (fn: (() => boolean) | null) => { cerrarDentro = fn }
    } as any))
    fireEvent.click(screen.getByTestId('fila-colores'))
    expect(screen.getByTestId('dialogo-colores')).toBeTruthy()
    let cerro = false
    act(() => { cerro = cerrarDentro!() })
    expect(cerro).toBe(true)
    expect(screen.queryByTestId('dialogo-colores')).toBeNull()
    expect(cerrar).not.toHaveBeenCalled()
    // Sin cuadro, atrás ya no tiene nada que cerrar adentro: lo cierra quien monta Ajustes.
    act(() => { cerro = cerrarDentro!() })
    expect(cerro).toBe(false)
  })

  test('al abrir, el foco cae en la opción elegida, no en la primera', () => {
    render(React.createElement(PanelAjustesFlotante, { origen: 'portada', onCerrar: () => {}, tema: 'oscuro', setTema: () => {}, ajustesLectura: ajustesBase({ fontSize: 32 }) } as any))
    fireEvent.click(screen.getByTestId('fila-tamano-letra'))
    expect(document.activeElement).toBe(screen.getByTestId('opcion-letra-32'))
  })

  test('los menús siguen siendo menú, con menuitemradio y aria-checked; Escape cierra', () => {
    render(React.createElement(AjustesConEstado))
    fireEvent.click(screen.getByTestId('fila-idioma'))
    const menu = screen.getByTestId('dialogo-idioma')
    expect(menu.getAttribute('role')).toBe('menu')
    expect(menu.querySelectorAll('[role="menuitemradio"][aria-checked="true"]').length).toBe(1)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByTestId('dialogo-idioma')).toBeNull()
  })
})

describe('Las fichas vivas', () => {
  afterEach(() => cleanup())

  test('tocar Espejo cambia y guarda el valor, y su aria-checked', () => {
    const guardar = vi.fn()
    render(React.createElement(AjustesConEstado, { alGuardarEspejo: guardar }))
    const espejo = screen.getByTestId('switch-espejo')
    expect(espejo.getAttribute('role')).toBe('switch')
    expect(espejo.getAttribute('aria-checked')).toBe('false')
    fireEvent.click(espejo)
    expect(guardar).toHaveBeenCalledWith(true)
    expect(screen.getByTestId('switch-espejo').getAttribute('aria-checked')).toBe('true')
    expect(screen.getByTestId('switch-espejo').textContent).toContain(es.ajusteSi)
    // La explicación no se ve, pero el lector de pantalla la tiene.
    const id = screen.getByTestId('switch-espejo').getAttribute('aria-describedby')
    expect(id && document.getElementById(id)?.textContent).toBe(es.espejoExplicacion)
  })

  test('elegir una pareja cambia el valor que dice la ficha de colores', () => {
    render(React.createElement(AjustesConEstado))
    const ambar = PAREJAS_COLOR[1]
    fireEvent.click(screen.getByTestId('fila-colores'))
    fireEvent.click(screen.getByRole('menuitemradio', { name: es.parejaNegroAmbar }))
    const ficha = screen.getByTestId('fila-colores')
    expect(ficha.getAttribute('aria-label')).toBe(`${es.coloresLectura}, ${es.parejaNegroAmbar}`)
    expect(ficha.textContent).toContain(es.parejaNegroAmbar)
    expect(ficha.style.backgroundColor).not.toBe('')
    void ambar
  })

  test('con comoPantalla falso, el panel sigue con filas e interruptores', () => {
    render(React.createElement(PanelAjustesFlotante, { origen: 'leer', onCerrar: () => {}, tema: 'oscuro', setTema: () => {}, ajustesLectura: ajustesBase() } as any))
    expect(screen.queryByTestId('fichas-lectura')).toBeNull()
    expect(screen.queryByTestId('fichas-pantalla')).toBeNull()
    expect(screen.getByTestId('fila-tamano-letra').className).toContain('fila-ajuste')
    expect(screen.getByTestId('fila-espejo')).toBeTruthy()
    expect(screen.getByTestId('switch-espejo').className).toContain('interruptor')
  })

  test('la «Aa» del tamaño y los renglones del ancho siguen al valor', () => {
    expect([14, 18, 24, 32, 42].map(tamanoMuestraAa)).toEqual([20, 24, 30, 37, 44])
    expect(anchoMuestraRenglones(false, 5)).toBeGreaterThan(anchoMuestraRenglones(false, 12))
    expect(anchoMuestraRenglones(false, 12)).toBeGreaterThan(anchoMuestraRenglones(true, 5))
  })

  test('«Idioma» en la ficha, y «Sí» y «No» en los tres idiomas', async () => {
    const { en } = await import('../textos/en')
    const { pt } = await import('../textos/pt')
    expect(es.idiomaDeLaApp).toBe('Idioma')
    expect(en.idiomaDeLaApp).toBe('App language')
    expect(pt.idiomaDeLaApp).toBe('Idioma do app')
    expect([es.ajusteSi, es.ajusteNo, en.ajusteSi, en.ajusteNo, pt.ajusteSi, pt.ajusteNo]).toEqual(['Sí', 'No', 'Yes', 'No', 'Sim', 'Não'])
  })
})
