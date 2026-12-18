// -motor-banda-producto, 18-12-2026- LA FOTO DEL PROTOTIPO APROBADO. Javier probó en su teléfono -17-12, moto- el
// motor de ea64503 con la banda 20 atrás / 60 adelante, ancla en lo mostrado, corte en lo que se ve, la vuelta en el
// tramo y sin el piso de la evidencia. Al llevarla al producto se sacó todo lo demás -la ventana, la alternativa B, el
// piso de la evidencia y los interruptores- sin cambiar ningún número. Esta prueba fija que el motor limpio hace
// exactamente lo mismo que ese prototipo en los 91 casos de sinteticoBanda.ts, cuadro por cuadro.
//
// fotoBanda.json salió de la foto del PROTOTIPO -ea64503 con los parámetros aprobados-, no del motor limpio: por caso
// guarda lo que mide leerCasoBanda y una huella de cada 200 cuadros -10 s- con la pantalla -6 decimales-, tokenDicho y
// cStar de cada cuadro de 50 ms. Si una huella no calza, dice en qué caso y en qué tramo de 10 s cambió el motor.
// Si alguien cambia el motor a propósito, esta prueba tiene que fallar: no se rehace la foto sin decir por qué.
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { PARAM } from '../lib/modelo'
import { casosBanda, leerCasoBanda } from './sinteticoBanda'
import foto from './fotoBanda.json'

type Foto = { nombre: string; ok: boolean; cifras: Record<string, number | string>; cuadros: number; huellas: string[] }
const r6 = (v: number) => (Number.isNaN(v) ? 'NaN' : Number(v.toFixed(6)))

describe('la banda: el motor limpio es el prototipo aprobado', () => {
  const casos = casosBanda()
  it('los mismos 91 casos', () => {
    expect(casos.map((c) => c.nombre)).toEqual((foto as Foto[]).map((f) => f.nombre))
  })
  casos.forEach((caso, k) => {
    it(`${String(k).padStart(2, '0')} · ${caso.nombre}`, () => {
      const f = (foto as Foto[])[k]
      const filas: string[] = []
      const r = leerCasoBanda(caso, PARAM, (t, pantalla, _lector, m) => {
        filas.push(`${t}\t${pantalla.toFixed(6)}\t${m.tokenDicho()}\t${m.estado().cStar}\n`)
      })
      const huellas: string[] = []
      for (let i = 0; i < filas.length; i += 200) {
        const h = createHash('sha256')
        for (const fila of filas.slice(i, i + 200)) h.update(fila)
        huellas.push(h.digest('hex').slice(0, 10))
      }
      const { nombre: _n, grupo: _g, espera: _e, ok, ms: _ms, ...cifras } = r
      expect(ok).toBe(f.ok)
      expect(Object.fromEntries(Object.entries(cifras).map(([c, v]) => [c, r6(v)]))).toEqual(f.cifras)
      expect(filas.length).toBe(f.cuadros)
      // el primer tramo de 10 s que no calza
      const malo = huellas.findIndex((h, i) => h !== f.huellas[i])
      expect(malo, malo >= 0 ? `cambia entre ${1 + malo * 10} y ${1 + (malo + 1) * 10} s` : '').toBe(-1)
    })
  })
})
