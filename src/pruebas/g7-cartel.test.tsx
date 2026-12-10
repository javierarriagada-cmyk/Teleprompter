// ORDEN G7, PARTE 1 -10-12-2026-: el cartel de la prueba en la portada. Solo lógica: cuándo aparece, que no vuelve
// después de la X, de Probar o de ver una suscripción, qué marca Probar según abrirOferta, y que la analítica acepta
// el lugar y la acción nuevos. Nada de colores, tamaños ni posiciones. ofertaTraePruebaGratis está fingida.
import React from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, act, fireEvent, screen, cleanup } from '@testing-library/react'

const sim = vi.hoisted(() => ({ prueba: true as boolean | null }))
vi.mock('../lib/suscripcion', async (importOriginal) => {
  const actual: any = await importOriginal()
  return { ...actual, ofertaTraePruebaGratis: async () => sim.prueba }
})

import { CartelPrueba } from '../components/CartelPrueba'
import { decidirCartelPrueba, probarDesdeCartel, cartelCerrado, olvidarCartel, CLAVE_CARTEL_CERRADO } from '../lib/cartelPrueba'
import { fijarSuscripcionParaPruebas } from '../lib/suscripcion'
import { yaSalioOfertaInicial, olvidarOfertaInicial } from '../lib/oferta'
import { limpiarParametros } from '../lib/analitica'

const SIN = { tipo: 'sinSuscripcion' } as const
const CON = { tipo: 'conSuscripcion', vence: null, periodo: 'TRIAL', pedidoEn: null } as const

async function montar(visible = true) {
  const r = render(<CartelPrueba visible={visible} />)
  // La respuesta de ofertaTraePruebaGratis llega en la cola de promesas.
  await act(async () => { await Promise.resolve(); await Promise.resolve() })
  return r
}
const hayCartel = () => screen.queryByTestId('cartel-prueba') !== null

beforeEach(() => {
  localStorage.clear()
  olvidarCartel()
  olvidarOfertaInicial()
  sim.prueba = true
  act(() => fijarSuscripcionParaPruebas(SIN))
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'info').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('G7 parte 1: cuándo aparece el cartel', () => {
  it('la regla: solo sin suscripción y con ofertaTraePruebaGratis true', () => {
    for (const conSuscripcion of [false, true]) {
      for (const traePrueba of [true, false, null] as const) {
        expect(decidirCartelPrueba({ conSuscripcion, traePrueba, cerrado: false })).toBe(!conSuscripcion && traePrueba === true)
      }
    }
    expect(decidirCartelPrueba({ conSuscripcion: false, traePrueba: true, cerrado: true })).toBe(false)
  })

  it('en la portada: aparece solo sin suscripción y con true; con false, null o con suscripción, no', async () => {
    const casos: Array<[typeof SIN | typeof CON, boolean | null, boolean]> = [
      [SIN, true, true], [SIN, false, false], [SIN, null, false],
      [CON, true, false], [CON, false, false], [CON, null, false]
    ]
    for (const [sub, prueba, esperado] of casos) {
      localStorage.clear()
      act(() => fijarSuscripcionParaPruebas(sub))
      sim.prueba = prueba
      await montar()
      expect(hayCartel()).toBe(esperado)
      cleanup()
    }
  })

  it('con la portada fuera de la vista no aparece', async () => {
    await montar(false)
    expect(hayCartel()).toBe(false)
  })
})

describe('G7 parte 1: después de la X, de Probar o de una suscripción, no vuelve', () => {
  it('después de la X no vuelve al recargar', async () => {
    await montar()
    expect(hayCartel()).toBe(true)
    await act(async () => { fireEvent.click(screen.getByTestId('btn-cartel-cerrar')) })
    expect(hayCartel()).toBe(false)
    expect(localStorage.getItem(CLAVE_CARTEL_CERRADO)).toBe('1')
    cleanup()
    await montar()
    expect(hayCartel()).toBe(false)
  })

  it('después de Probar no vuelve al recargar', async () => {
    await montar()
    await act(async () => { fireEvent.click(screen.getByTestId('btn-cartel-probar')) })
    expect(hayCartel()).toBe(false)
    expect(cartelCerrado()).toBe(true)
    cleanup()
    await montar()
    expect(hayCartel()).toBe(false)
  })

  it('si se suscribe con el cartel a la vista, desaparece y no vuelve aunque la suscripción termine', async () => {
    await montar()
    expect(hayCartel()).toBe(true)
    act(() => fijarSuscripcionParaPruebas(CON))
    expect(hayCartel()).toBe(false)
    act(() => fijarSuscripcionParaPruebas(SIN))
    expect(hayCartel()).toBe(false)
    cleanup()
    await montar()
    expect(hayCartel()).toBe(false)
  })
})

describe('G7 parte 1: Probar y la oferta inicial', () => {
  it('con abrirOferta true marca la oferta inicial vista, y abre en cartelPortada', async () => {
    const abrir = vi.fn(async () => true)
    expect(await probarDesdeCartel(abrir)).toBe(true)
    expect(abrir).toHaveBeenCalledWith('cartelPortada')
    expect(yaSalioOfertaInicial()).toBe(true)
    expect(cartelCerrado()).toBe(true)
  })

  it('con abrirOferta false no la marca, y el cartel igual queda cerrado', async () => {
    expect(await probarDesdeCartel(async () => false)).toBe(false)
    expect(yaSalioOfertaInicial()).toBe(false)
    expect(cartelCerrado()).toBe(true)
  })
})

describe('G7 parte 1: la analítica del cartel', () => {
  it("'cartelPortada' pasa la validación como lugar de la oferta", () => {
    expect(limpiarParametros('oferta_vista', { lugar: 'cartelPortada' })).toEqual({ lugar: 'cartelPortada' })
    expect(limpiarParametros('oferta_resultado', { lugar: 'cartelPortada', resultado: 'CANCELLED' })).toEqual({ lugar: 'cartelPortada', resultado: 'CANCELLED' })
  })

  it('cartel_prueba sale con sus tres acciones y una acción inválida lo anula', () => {
    for (const accion of ['visto', 'probar', 'cerrar'] as const) {
      expect(limpiarParametros('cartel_prueba', { accion })).toEqual({ accion })
    }
    expect(limpiarParametros('cartel_prueba', { accion: 'abrir' as any })).toBeNull()
  })
})
