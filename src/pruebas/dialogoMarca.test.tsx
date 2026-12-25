// -tres videos sin marca, 25-12-2026- LA PREGUNTA ANTES DE GUARDAR EL CUARTO VIDEO -DialogoMarca.tsx- y sus textos en los
// tres idiomas. Solo lógica: qué dice, cuándo va la línea de la prueba, que va por portal y que los toques no suben.
import React from 'react'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'

const h = vi.hoisted(() => ({ prueba: true as boolean | null }))
vi.mock('../lib/suscripcion', async (importOriginal) => {
  const actual: any = await importOriginal()
  return { ...actual, ofertaTraePruebaGratis: async () => h.prueba }
})

import { DialogoMarca } from '../components/DialogoMarca'
import { fijarIdioma } from '../lib/idioma'
import { es } from '../textos/es'
import { en } from '../textos/en'
import { pt } from '../textos/pt'

beforeEach(() => {
  fijarIdioma('es')
  h.prueba = true
})
afterEach(() => cleanup())

async function mostrar(props: Partial<React.ComponentProps<typeof DialogoMarca>> = {}) {
  const f = { onGuardarConMarca: vi.fn(), onProbar: vi.fn(), onCerrar: vi.fn() }
  const padre = vi.fn()
  await act(async () => {
    render(
      <div data-testid="pantalla" onClick={padre} onPointerDown={padre}>
        <DialogoMarca limite={3} esperando={false} porConfirmar={false} {...f} {...props} />
      </div>
    )
  })
  await act(async () => { await new Promise((r) => setTimeout(r, 0)) })
  return { ...f, padre }
}

describe('la pregunta de la marca', () => {
  test('título, texto con el límite y, con prueba gratis, la línea de la prueba y «Probar Sigo+»', async () => {
    await mostrar()
    expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe(es.marcaTitulo)
    expect(screen.getByTestId('dialogo-marca').textContent).toContain(es.marcaTexto.replace('{n}', '3'))
    expect(screen.getByTestId('linea-prueba-marca').textContent).toBe(es.marcaPrueba)
    expect(screen.getByTestId('btn-marca-probar').textContent).toBe(es.marcaProbar)
    expect(screen.getByTestId('btn-marca-guardar').textContent).toBe(es.marcaGuardarCon)
  })

  test('sin prueba gratis, sin la línea y el botón lleno dice «Ver Sigo+»', async () => {
    h.prueba = false
    await mostrar()
    expect(screen.queryByTestId('linea-prueba-marca')).toBeNull()
    expect(screen.getByTestId('btn-marca-probar').textContent).toBe(es.avisoLimiteVerSigoMas)
  })

  test('con un solo video gratis, el texto en singular', async () => {
    await mostrar({ limite: 1 })
    expect(screen.getByTestId('dialogo-marca').textContent).toContain(es.marcaTextoUno)
  })

  test('va por portal a document.body, y ningún toque llega a la pantalla de abajo', async () => {
    const { padre, onCerrar, onGuardarConMarca } = await mostrar()
    const capa = screen.getByTestId('capa-dialogo-marca')
    expect(capa.parentElement).toBe(document.body)
    expect(screen.getByTestId('pantalla').contains(capa)).toBe(false)
    fireEvent.pointerDown(screen.getByTestId('btn-marca-guardar'))
    fireEvent.click(screen.getByTestId('btn-marca-guardar'))
    expect(onGuardarConMarca).toHaveBeenCalledTimes(1)
    fireEvent.click(capa)
    expect(onCerrar).toHaveBeenCalledTimes(1)
    expect(padre).not.toHaveBeenCalled()
  })

  test('tocar dentro del diálogo no cierra; Escape cierra', async () => {
    const { onCerrar } = await mostrar()
    fireEvent.click(screen.getByTestId('dialogo-marca'))
    expect(onCerrar).not.toHaveBeenCalled()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onCerrar).toHaveBeenCalledTimes(1)
  })

  test('esperando: los dos sin responder y el lleno dice «Un momento…»; por confirmar: solo «Guardar con marca» sin responder', async () => {
    const f = await mostrar({ esperando: true })
    expect(screen.getByTestId('btn-marca-probar').textContent).toBe(es.marcaConfirmando)
    fireEvent.click(screen.getByTestId('btn-marca-probar'))
    fireEvent.click(screen.getByTestId('btn-marca-guardar'))
    expect(f.onProbar).not.toHaveBeenCalled()
    expect(f.onGuardarConMarca).not.toHaveBeenCalled()
    cleanup()
    const g = await mostrar({ porConfirmar: true })
    fireEvent.click(screen.getByTestId('btn-marca-guardar'))
    expect(g.onGuardarConMarca).not.toHaveBeenCalled()
    fireEvent.click(screen.getByTestId('btn-marca-probar'))
    expect(g.onProbar).toHaveBeenCalledTimes(1)
  })

  test('el foco va al título al abrir', async () => {
    await mostrar()
    expect(document.activeElement).toBe(screen.getByRole('heading'))
  })
})

describe('los textos nuevos, en los tres idiomas', () => {
  const CLAVES = ['quedanSinMarca', 'quedaUnoSinMarca', 'ultimoSinMarca', 'marcaTitulo', 'marcaTexto', 'marcaTextoUno', 'marcaPrueba',
    'marcaGuardarCon', 'marcaProbar', 'marcaConfirmando', 'ofertaNoAbrio', 'marcaPorConfirmar'] as const
  test('están en es, en y pt, tal como se pidieron', () => {
    for (const c of CLAVES) for (const t of [es, en, pt]) expect(typeof (t as any)[c]).toBe('string')
    expect(es.marcaTexto).toBe('Ya usaste tus {n} videos gratis sin marca de\u00a0agua. Con Sigo+ guardas este y todos los que vengan sin marca, y grabas sin límite de tiempo.')
    expect(en.marcaTexto).toBe('You’ve used your {n} free videos without a watermark. With Sigo+, you save this one and every video after it without a watermark, and record with no time limit.')
    expect(pt.marcaTexto).toBe("Você já usou seus {n} vídeos grátis sem marca\u00a0d'água. Com o Sigo+, você salva este e todos os próximos sem marca e grava sem limite de tempo.")
    expect([es.marcaProbar, en.marcaProbar, pt.marcaProbar]).toEqual(['Probar Sigo+', 'Try Sigo+', 'Testar o Sigo+'])
    expect([es.marcaPorConfirmar, en.ofertaNoAbrio, pt.marcaConfirmando]).toEqual([
      // -Sigo+ para siempre, 25-12-2026- «compra». Antes: 'Tu suscripción se está confirmando. Inténtalo en un momento.'
      'Tu compra se está confirmando. Inténtalo en un momento.', 'Couldn’t open Sigo+. Check your connection.', 'Um momento…'
    ])
  })
  test('«de agua» y «marca d\'água» no se parten: espacio duro', () => {
    for (const c of CLAVES) {
      expect((es as any)[c]).not.toMatch(/ de agua/)
      expect((pt as any)[c]).not.toMatch(/marca d'água/)
    }
    expect(es.ultimoSinMarca).toContain('de\u00a0agua')
    expect(pt.ultimoSinMarca).toContain('marca\u00a0d\'água')
  })
  test('el diálogo en inglés y en portugués', async () => {
    for (const [idioma, t] of [['en', en], ['pt', pt]] as const) {
      fijarIdioma(idioma)
      await mostrar()
      expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe(t.marcaTitulo)
      expect(screen.getByTestId('btn-marca-probar').textContent).toBe(t.marcaProbar)
      cleanup()
    }
  })
})
