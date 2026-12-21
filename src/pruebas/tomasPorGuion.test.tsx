import React from 'react'
import { describe, test, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import BibliotecaView from '../components/BibliotecaView'
import { contarTomasPorGuion } from '../lib/tomasPorGuion'
import { ResumenGuion, ResumenGrabacion } from '../datos/modelo'

// «· ● 2 TOMAS» EN CADA GUION DE LA PORTADA -como-las-mejores, bloque D, 21-12-2026-. Con cero, nada; con una,
// «1 toma»; con varias, «N tomas». Se cuenta por guionId con lo que ya está en memoria; las tomas sin guionId -las
// viejas- no cuentan en ningún guion.
const toma = (id: string, guionId?: string): ResumenGrabacion => ({
  id, guionId, tituloGuion: '', creado: 0, duracionMs: 1000, bytes: 1, ruta: '', rutaMiniatura: '', tieneAudio: true, incompleta: false
})
const guion = (id: string, titulo: string): ResumenGuion => ({ id, titulo, idioma: 'es', modificado: Date.now(), palabras: 120 })

describe('Las tomas de cada guion', () => {
  afterEach(() => cleanup())

  test('cuenta por guionId y deja afuera las tomas sin guionId', () => {
    const cuenta = contarTomasPorGuion([toma('t1', 'a'), toma('t2', 'a'), toma('t3', 'b'), toma('t4')])
    expect(cuenta.get('a')).toBe(2)
    expect(cuenta.get('b')).toBe(1)
    expect(cuenta.get('c')).toBeUndefined()
    expect([...cuenta.values()].reduce((x, y) => x + y, 0)).toBe(3)
  })

  test('la fila dice «2 tomas», «1 toma» o nada', () => {
    render(
      <BibliotecaView
        guiones={[guion('a', 'Con dos'), guion('b', 'Con una'), guion('c', 'Sin tomas')]}
        onAbrir={vi.fn()}
        onCrearNuevo={vi.fn()}
        onBorrar={vi.fn()}
        onArchivar={vi.fn()}
        grabaciones={[toma('t1', 'a'), toma('t2', 'a'), toma('t3', 'b'), toma('t4')]}
        onAbrirGrabacion={vi.fn()}
        onBorrarGrabacion={vi.fn()}
      />
    )
    expect(screen.getByTestId('fila-tomas-a').textContent).toContain('2 tomas')
    expect(screen.getByTestId('fila-tomas-b').textContent).toContain('1 toma')
    expect(screen.getByTestId('fila-tomas-b').textContent).not.toContain('tomas')
    expect(screen.queryByTestId('fila-tomas-c')).toBeNull()
  })
})
