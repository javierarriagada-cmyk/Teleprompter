import React, { useState } from 'react'
import { describe, expect, test, beforeEach, afterEach } from 'vitest'
import { render, fireEvent, act, screen } from '@testing-library/react'
import 'fake-indexeddb/auto'
import EditorView from '../components/EditorView'
import { Guion, guionNuevo } from '../datos/modelo'
import { fijarIdioma, IdiomaApp } from '../lib/idioma'
import { guionDeLaAyuda } from '../lib/ayudaEmpezar'
import { escribirEnGuion } from './ayudaEditor'

// «¿TE AYUDO A EMPEZAR?» A TRAVÉS DEL EDITOR -te-ayudo-a-empezar, 21-12-2026-. Lógica, no posición ni orden: que las
// tarjetas salgan con la hoja vacía y se vayan con texto, que cada respuesta quede en el guion al tocar la flecha, que
// saltar quite la frase, que volver lleve a la anterior con su respuesta, y el idioma y la plantilla del guion.

function Editor({ inicial, alCambiar }: { inicial: Guion; alCambiar: (g: Guion) => void }) {
  const [guion, setGuion] = useState(inicial)
  return (
    <EditorView
      guion={guion}
      onChangeGuion={(g) => {
        setGuion(g)
        alCambiar(g)
      }}
      onVolverBiblioteca={() => {}}
      onEntrarLectura={() => {}}
    />
  )
}

function montar(idioma: IdiomaApp = 'es') {
  fijarIdioma(idioma)
  let ultimo: Guion = guionNuevo(idioma)
  const vistas = render(<Editor inicial={ultimo} alCambiar={(g) => (ultimo = g)} />)
  return { ...vistas, guion: () => ultimo }
}

function responder(texto: string) {
  const campo = screen.getByTestId('ayuda-campo') as HTMLTextAreaElement
  fireEvent.change(campo, { target: { value: texto } })
  fireEvent.keyDown(campo, { key: 'Enter' })
}

describe('¿Te ayudo a empezar? en el editor', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => fijarIdioma('es'))

  test('las tarjetas salen con la hoja vacía, se van al escribir y vuelven al borrar todo', () => {
    montar()
    expect(screen.getByTestId('ayuda-empezar')).toBeTruthy()
    expect(screen.getAllByTestId(/^ayuda-idea-/)).toHaveLength(4)
    escribirEnGuion('Hola a todos')
    expect(screen.queryByTestId('ayuda-empezar')).toBeNull()
    escribirEnGuion('')
    expect(screen.getByTestId('ayuda-empezar')).toBeTruthy()
  })

  test('cada respuesta queda en el guion al tocar la flecha, y al final queda el guion listo', () => {
    const m = montar()
    fireEvent.click(screen.getByTestId('ayuda-idea-producto'))
    expect(screen.getByTestId('ayuda-pregunta')).toBeTruthy()
    expect(screen.queryByTestId('ayuda-empezar')).toBeNull()
    // Mientras se escribe, nada se guarda: solo con la flecha.
    fireEvent.change(screen.getByTestId('ayuda-campo'), { target: { value: 'una vela de soya' } })
    expect(m.guion().bloques[0].texto).toBe('')
    fireEvent.click(screen.getByTestId('ayuda-flecha'))
    expect(m.guion().bloques[0].texto).toBe('Te quiero mostrar una vela de soya.\nSi te interesa, escríbeme.')
    responder('relajarte al final del día')
    responder('quienes llegan cansados')
    responder('dura cuarenta horas')
    expect(m.guion().bloques[0].texto).toBe(
      'Te quiero mostrar una vela de soya.\nCon esto puedes relajarte al final del día. Lo recomiendo para quienes llegan cansados.\nLo mejor: dura cuarenta horas.\nSi te interesa, escríbeme.'
    )
    expect(m.guion().titulo).toBe('Un producto')
    expect(m.guion().plantilla).toBe('producto')
    expect(m.guion().bloques[0].tramos).toHaveLength(3)
    expect(screen.queryByTestId('ayuda-pregunta')).toBeNull()
    expect(screen.getByTestId('ayuda-listo').textContent).toBe('Tu guion está listo · 12 s')
  })

  test('saltar todas deja la hoja en blanco y vuelven las tarjetas', () => {
    const m = montar()
    fireEvent.click(screen.getByTestId('ayuda-idea-historia'))
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByTestId('ayuda-saltar'))
    expect(m.guion().bloques[0].texto).toBe('')
    expect(m.guion().plantilla).toBeUndefined()
    expect(screen.getByTestId('ayuda-empezar')).toBeTruthy()
  })

  test('volver lleva a la pregunta anterior con su respuesta, y desde la primera a las tarjetas', () => {
    montar()
    fireEvent.click(screen.getByTestId('ayuda-idea-clase'))
    responder('la masa madre')
    expect(screen.getByText('¿Cuál es la idea principal?')).toBeTruthy()
    fireEvent.click(screen.getByTestId('ayuda-volver'))
    expect(screen.getByText('¿Cuál es el tema?')).toBeTruthy()
    expect((screen.getByTestId('ayuda-campo') as HTMLTextAreaElement).value).toBe('la masa madre')
    fireEvent.click(screen.getByTestId('ayuda-volver'))
    expect(screen.getByTestId('ayuda-empezar')).toBeTruthy()
  })

  test('el guion queda en el idioma de la app, en es, en y pt', () => {
    for (const idioma of ['es', 'en', 'pt'] as IdiomaApp[]) {
      const m = montar(idioma)
      fireEvent.click(screen.getByTestId('ayuda-idea-presentarme'))
      responder('Camila')
      expect(m.guion().idioma).toBe(idioma)
      m.unmount()
    }
  })

  test('guionDeLaAyuda crea el guion con el idioma de la app aunque el vacío tuviera otro', () => {
    for (const idioma of ['es', 'en', 'pt'] as IdiomaApp[]) {
      fijarIdioma(idioma)
      const otro = guionNuevo(idioma === 'es' ? 'en' : 'es')
      const g = guionDeLaAyuda(otro, 'clase', ['x', '', '', ''])
      expect(g.idioma).toBe(idioma)
      expect(g.id).toBe(otro.id)
    }
  })

  test('si se borra todo el texto, el guion deja de ser de la ayuda', () => {
    const m = montar()
    fireEvent.click(screen.getByTestId('ayuda-idea-presentarme'))
    for (const r of ['Camila', 'vender', 'gente', 'enseñar']) responder(r)
    expect(m.guion().plantilla).toBe('presentarme')
    escribirEnGuion('')
    expect(m.guion().plantilla).toBeUndefined()
  })
})
