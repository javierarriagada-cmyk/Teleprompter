// EL GLOBO Y LA LECTURA, A TRAVÉS DE <App> -cuadro pequeño, 0.1, 22-12-2026-. Construir no es conectar -AGENTS.md-: que la
// portada obedezca a «tapada» se prueba en globoTapado.test.tsx; aquí, que App se la pase al abrir la lectura desde la
// portada, que es donde la portada sigue montada detrás y sin aria-hidden.
import React from 'react'
import { describe, test, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'
import 'fake-indexeddb/auto'

vi.mock('@capgo/camera-preview', () => ({
  CameraPreview: {
    start: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 }),
    stop: vi.fn().mockResolvedValue(undefined),
    setOpacity: vi.fn().mockResolvedValue(undefined),
    setPreviewSize: vi.fn().mockResolvedValue({ width: 360, height: 640, x: 0, y: 0 })
  }
}))

import App from '../App'
import { RepositorioMemoria } from '../datos/RepositorioMemoria'
import { MotorFake } from '../motor/MotorFake'
import { marcarComoVista } from '../lib/marcasGuia'
import { CLAVE_TOMA_HECHA } from '../lib/portadaPrimeraVez'

const esperar = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })

describe('el globo de la portada no queda sobre la lectura, a través de <App>', () => {
  beforeEach(() => {
    cleanup()
    localStorage.clear()
    vi.spyOn(console, 'info').mockImplementation(() => {})
  })

  test('con «Mantén apretado Leer» a la vista, tocar Leer abre la lectura sin globo encima', async () => {
    // Ya hubo una toma y las dos pistas de antes están vistas: la siguiente es la de mantener apretado Leer.
    localStorage.setItem(CLAVE_TOMA_HECHA, '1')
    marcarComoVista('deslizarGuiones')
    marcarComoVista('mantenerGuion')
    const repo = new RepositorioMemoria()
    await repo.guardar({
      id: 'g-globo', titulo: 'Globo', idioma: 'es', creado: Date.now(), modificado: Date.now(), archivado: false,
      bloques: [{ id: 'b1', nombre: '', texto: 'un guion de prueba para la pista de mantener apretado' }]
    })
    render(<App repoOverride={repo} motor={new MotorFake()} />)
    const leer = await screen.findByTestId('btn-leer-tarjeta')
    await screen.findByTestId('marca-guia-mantenerLeer', undefined, { timeout: 3000 })
    // La lectura se abre por la portada, sin el toque en el ancla: lo que se prueba aquí es «tapada».
    fireEvent.click(leer)
    await screen.findByTestId('btn-empezar-toma')
    await esperar(1200)
    expect(document.querySelector('[data-testid^="marca-guia-mantener"]')).toBeNull()
  }, 20_000)
})
