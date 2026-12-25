// LAS MEDIDAS DE LA PANTALLA DEL VIDEO -encargo «la pantalla del video», 24-12-2026-. Solo la lógica: ninguna caja de
// los controles sale de los bordes seguros, y el subtítulo de un video vertical termina antes del avance. En los seis
// tamaños del encargo, guardada y sin guardar, con video vertical y horizontal.
import { describe, test, expect } from 'vitest'
import { medidasVisor, type Bordes, type Caja } from '../lib/medidasVisor'
import { FIN_VERTICAL } from '../lib/dibujoSubtitulo'
import { medidaExacta } from '../hooks/useBordesSeguros'

// Los bordes de cada tamaño: arriba la barra de estado -de lado escondida-, abajo o a un lado la barra de tres botones.
const TAMANOS: Array<{ ancho: number; alto: number; bordes: Bordes }> = [
  { ancho: 434, alto: 964, bordes: { arriba: 44, derecha: 0, abajo: 48, izquierda: 0 } },
  { ancho: 360, alto: 640, bordes: { arriba: 24, derecha: 0, abajo: 48, izquierda: 0 } },
  { ancho: 915, alto: 412, bordes: { arriba: 0, derecha: 48, abajo: 0, izquierda: 44 } },
  { ancho: 800, alto: 360, bordes: { arriba: 0, derecha: 44, abajo: 0, izquierda: 48 } },
  { ancho: 820, alto: 1180, bordes: { arriba: 24, derecha: 0, abajo: 48, izquierda: 0 } },
  { ancho: 1180, alto: 820, bordes: { arriba: 0, derecha: 0, abajo: 48, izquierda: 0 } }
]
const PROPORCIONES = [{ nombre: 'vertical', a: 9 / 16 }, { nombre: 'horizontal', a: 16 / 9 }]

function dentro(c: Caja, ancho: number, alto: number, b: Bordes) {
  const e = 0.001
  expect(c.ancho).toBeGreaterThan(0)
  expect(c.alto).toBeGreaterThan(0)
  expect(c.x).toBeGreaterThanOrEqual(b.izquierda - e)
  expect(c.y).toBeGreaterThanOrEqual(b.arriba - e)
  expect(c.x + c.ancho).toBeLessThanOrEqual(ancho - b.derecha + e)
  expect(c.y + c.alto).toBeLessThanOrEqual(alto - b.abajo + e)
}

describe('medidasVisor: las cajas quedan dentro de los bordes seguros', () => {
  for (const { ancho, alto, bordes } of TAMANOS) {
    for (const { nombre, a } of PROPORCIONES) {
      for (const guardada of [false, true]) {
        test(`${ancho}x${alto}, video ${nombre}, ${guardada ? 'guardada' : 'sin guardar'}`, () => {
          const m = medidasVisor({ ancho, alto, bordes, proporcion: a, guardada })
          dentro(m.cabecera, ancho, alto, bordes)
          dentro(m.avance, ancho, alto, bordes)
          dentro(m.acciones, ancho, alto, bordes)
          if (guardada) {
            expect(m.pestanas).toBeNull()
            expect(m.muestras).toBeNull()
          } else {
            dentro(m.pestanas!, ancho, alto, bordes)
            dentro(m.muestras!, ancho, alto, bordes)
          }
          // El video, entero y con su proporción. De pie y vertical puede empezar detrás de la barra de estado -es lo
          // pedido-; a los lados nunca sale de la pantalla.
          expect(m.video.ancho / m.video.alto).toBeCloseTo(a, 5)
          expect(m.video.x).toBeGreaterThanOrEqual(-0.001)
          expect(m.video.x + m.video.ancho).toBeLessThanOrEqual(ancho + 0.001)
          expect(m.video.y + m.video.alto).toBeLessThanOrEqual(alto + 0.001)
          if (m.forma !== 'pie') dentro(m.video, ancho, alto, bordes)
        })
      }
    }
  }
})

describe('medidasVisor: el subtítulo de un video vertical termina antes del avance', () => {
  for (const { ancho, alto, bordes } of TAMANOS) {
    for (const guardada of [false, true]) {
      test(`${ancho}x${alto}, ${guardada ? 'guardada' : 'sin guardar'}`, () => {
        const m = medidasVisor({ ancho, alto, bordes, proporcion: 9 / 16, guardada })
        const finSubtitulo = m.video.y + m.video.alto * FIN_VERTICAL
        const seCruzan = m.avance.x < m.video.x + m.video.ancho && m.avance.x + m.avance.ancho > m.video.x
        // Si el avance queda sobre el video -de pie-, el subtítulo termina antes; al lado -de lado-, no lo toca.
        if (seCruzan) expect(finSubtitulo).toBeLessThanOrEqual(m.avance.y)
        else expect(m.forma).not.toBe('pie')
      })
    }
  }
})

describe('medidasVisor: la forma de cada caso', () => {
  test('de pie, de lado con video vertical y de lado con video horizontal', () => {
    const b = { arriba: 0, derecha: 0, abajo: 0, izquierda: 0 }
    expect(medidasVisor({ ancho: 434, alto: 964, bordes: b, proporcion: 9 / 16, guardada: false }).forma).toBe('pie')
    expect(medidasVisor({ ancho: 434, alto: 964, bordes: b, proporcion: 16 / 9, guardada: false }).forma).toBe('pie')
    expect(medidasVisor({ ancho: 915, alto: 412, bordes: b, proporcion: 9 / 16, guardada: false }).forma).toBe('panel')
    expect(medidasVisor({ ancho: 915, alto: 412, bordes: b, proporcion: 16 / 9, guardada: false }).forma).toBe('columna')
  })
  test('sin proporción, la de 9:16', () => {
    const b = { arriba: 44, derecha: 0, abajo: 48, izquierda: 0 }
    const sin = medidasVisor({ ancho: 434, alto: 964, bordes: b, proporcion: null, guardada: false })
    const con = medidasVisor({ ancho: 434, alto: 964, bordes: b, proporcion: 9 / 16, guardada: false })
    expect(sin).toEqual(con)
  })
})

describe('medidaExacta: el ancho sin redondear', () => {
  test('completa el píxel que falta y no cree otra medida', () => {
    expect(medidaExacta(433, 433.7778)).toBe(433.7778)
    expect(medidaExacta(434, 434)).toBe(434)
    // Con el teclado abierto o la página ampliada, y sin visualViewport: la de siempre.
    expect(medidaExacta(964, 620.5)).toBe(964)
    expect(medidaExacta(433, undefined)).toBe(433)
  })
})
