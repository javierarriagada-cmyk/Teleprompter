import { describe, test, expect, beforeEach } from 'vitest'
// -cuadro pequeño, 0.3, 22-12-2026- Con quienesBrillan y brillaAhora. Antes:
// import { quienBrilla, anotarBrillo, brilloActual, reiniciarBrilloParaPruebas } from '../lib/brilloBorde'
import { quienBrilla, quienesBrillan, anotarBrillo, brilloActual, brillaAhora, reiniciarBrilloParaPruebas } from '../lib/brilloBorde'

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

// LA PAREJA -cuadro pequeño, 0.3, 22-12-2026, decisión de Javier-: en Grabar brillan juntas «Con la voz» y la ficha de la
// cámara. Es la única pareja; con cualquiera de las dos a la vista, Sigo+ y «Plus» no brillan. Los casos de arriba, entre
// «voz», «sigoMas» y «plus», siguen valiendo.
describe('La pareja voz y cámara', () => {
  beforeEach(() => reiniciarBrilloParaPruebas())

  test('«voz» y «camara» a la vista brillan las dos', () => {
    expect(quienesBrillan(['voz', 'camara'])).toEqual(['voz', 'camara'])
    const a = anotarBrillo('voz')
    const b = anotarBrillo('camara')
    expect(brillaAhora('voz')).toBe(true)
    expect(brillaAhora('camara')).toBe(true)
    a()
    b()
  })

  test('con «camara» sola, brilla ella', () => {
    expect(quienesBrillan(['camara'])).toEqual(['camara'])
    const soltar = anotarBrillo('camara')
    expect(brillaAhora('camara')).toBe(true)
    expect(brilloActual()).toBe('camara')
    soltar()
    expect(brillaAhora('camara')).toBe(false)
  })

  test('con cualquiera de las dos, «sigoMas» y «plus» no brillan', () => {
    expect(quienesBrillan(['camara', 'sigoMas', 'plus'])).toEqual(['camara'])
    expect(quienesBrillan(['voz', 'sigoMas', 'plus'])).toEqual(['voz'])
    expect(quienesBrillan(['voz', 'camara', 'sigoMas', 'plus'])).toEqual(['voz', 'camara'])
    const s = anotarBrillo('sigoMas')
    const p = anotarBrillo('plus')
    const c = anotarBrillo('camara')
    expect(brillaAhora('sigoMas')).toBe(false)
    expect(brillaAhora('plus')).toBe(false)
    c()
    expect(brillaAhora('sigoMas')).toBe(true)
    s()
    p()
  })

  test('entre los demás sigue brillando uno solo', () => {
    expect(quienesBrillan(['sigoMas', 'plus'])).toEqual(['sigoMas'])
    expect(quienBrilla(['plus', 'sigoMas', 'camara'])).toBe('camara')
  })
})

// «AYUDA» EN LA REGLA -cuadro pequeño, 0.3, 22-12-2026, en la rama de «¿Te ayudo a empezar?»-. La tarjeta de la pregunta
// conserva su lugar, al final, y no brilla junto a ningún otro: la única pareja sigue siendo «voz» y «camara».
describe('«ayuda» y la pareja', () => {
  beforeEach(() => reiniciarBrilloParaPruebas())

  test('«ayuda» sola brilla; con cualquier otro a la vista, no', () => {
    expect(quienesBrillan(['ayuda'])).toEqual(['ayuda'])
    expect(quienesBrillan(['ayuda', 'plus'])).toEqual(['plus'])
    expect(quienesBrillan(['ayuda', 'sigoMas'])).toEqual(['sigoMas'])
    expect(quienesBrillan(['ayuda', 'camara'])).toEqual(['camara'])
    expect(quienesBrillan(['ayuda', 'voz', 'camara'])).toEqual(['voz', 'camara'])
  })

  test('«ayuda» nunca hace pareja', () => {
    const a = anotarBrillo('ayuda')
    const v = anotarBrillo('voz')
    expect(brillaAhora('voz')).toBe(true)
    expect(brillaAhora('ayuda')).toBe(false)
    v()
    expect(brillaAhora('ayuda')).toBe(true)
    a()
  })
})
