// DÓNDE VA EL CÍRCULO DE LA CUENTA -lib/lugarCuenta.ts-, sin pantalla: la función pura que App llama con lo medido.
// -revisión del PR 207, 22-12-2026- De lado los controles van en columna y la pausa tapaba el número: con columna el
// círculo va a su izquierda, a 16 px, centrado con Parar. En fila sigue 16 px por encima. Las medidas son las de la
// sesión de diseño: [673,142,801,270] en 915x412.
import { describe, test, expect } from 'vitest'
import { lugarCuenta, RADIO_CUENTA, AIRE_CUENTA } from '../lib/lugarCuenta'

const sinBordes = { arriba: 0, abajo: 0 }

describe('el lugar del círculo de la cuenta', () => {
  test('con los controles en columna, a la izquierda de ella y centrado con Parar', () => {
    const l = lugarCuenta({
      ancho: 915, alto: 412, dePie: false, bordes: sinBordes,
      boton: { left: 833, top: 170, width: 72, height: 72 },
      controles: { arriba: 120, centroX: 853, columna: { izquierda: 817, centroY: 206 } }
    })
    expect([l.cx - RADIO_CUENTA, l.cy - RADIO_CUENTA, l.cx + RADIO_CUENTA, l.cy + RADIO_CUENTA]).toEqual([673, 142, 801, 270])
    expect(817 - (l.cx + RADIO_CUENTA)).toBe(AIRE_CUENTA)
  })

  test('con los controles en fila, 16 px por encima, como antes', () => {
    const l = lugarCuenta({
      ancho: 412, alto: 915, dePie: true, bordes: sinBordes,
      boton: { left: 170, top: 800, width: 72, height: 72 },
      controles: { arriba: 727, centroX: 206 }
    })
    expect(l.cx).toBe(206)
    expect(l.cy).toBe(727 - AIRE_CUENTA - RADIO_CUENTA)
  })

  test('al volver de la pausa con la columna, tampoco hay botón y vale lo mismo', () => {
    const l = lugarCuenta({
      ancho: 1280, alto: 800, dePie: false, bordes: sinBordes, boton: null,
      controles: { arriba: 300, centroX: 1240, columna: { izquierda: 1160, centroY: 400 } }
    })
    expect([l.cx - RADIO_CUENTA, l.cy - RADIO_CUENTA]).toEqual([1016, 336])
  })
})
