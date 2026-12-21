import { describe, test, expect, beforeEach } from 'vitest'
import { quienBrilla, anotarBrillo, brilloActual, reiniciarBrilloParaPruebas } from '../lib/brilloBorde'

// EL BRILLO -como-las-mejores, bloque C, 21-12-2026-: nunca dos a la vez en la misma pantalla; si coinciden, gana
// «Con la voz». Solo lógica: el giro lo mira Javier en el teléfono.
describe('Quién brilla', () => {
  beforeEach(() => reiniciarBrilloParaPruebas())

  test('si coinciden, gana «Con la voz»; después el botón de Sigo+; después la placa', () => {
    expect(quienBrilla(['plus', 'sigoMas', 'voz'])).toBe('voz')
    expect(quienBrilla(['plus', 'sigoMas'])).toBe('sigoMas')
    expect(quienBrilla(['plus'])).toBe('plus')
    expect(quienBrilla([])).toBeNull()
  })

  test('brilla uno solo, y al irse el que brillaba vuelve el siguiente', () => {
    const soltarSigoMas = anotarBrillo('sigoMas')
    expect(brilloActual()).toBe('sigoMas')
    const soltarVoz = anotarBrillo('voz')
    expect(brilloActual()).toBe('voz')
    soltarVoz()
    expect(brilloActual()).toBe('sigoMas')
    soltarSigoMas()
    expect(brilloActual()).toBeNull()
  })

  test('dos botones de Sigo+ montados: se va uno y el otro sigue brillando', () => {
    const a = anotarBrillo('sigoMas')
    const b = anotarBrillo('sigoMas')
    a()
    a()
    expect(brilloActual()).toBe('sigoMas')
    b()
    expect(brilloActual()).toBeNull()
  })
})
