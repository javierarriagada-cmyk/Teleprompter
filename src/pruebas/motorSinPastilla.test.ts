// EL MOTOR TIENE UN SOLO DUEÑO -motor sin pastilla, 13-10-2026-: lo avanza el cuadro de la vista. Una
// hora vieja -la de la pastilla del tiempo- no lo mueve, y leerEstado no lo avanza. Solo logica.
// -G6- Reescrita contra el motor nuevo -el modelo envuelto, motorModelo.ts-: lo que se prueba es lo mismo. La
// lectura de antes daba calces sueltos al motor viejo; ahora el modelo oye parciales con el guion, de a dos
// palabras cada 400 ms. Antes: crearMotorDeAvance() con m.voz(true, t) y m.tentativo(token, t).
import { describe, expect, test } from 'vitest'
import type { MotorDeAvance } from '../lib/avance'
import { crearModelo } from '../lib/modelo'
import { crearMotorDelModelo } from '../lib/motorModelo'

const GUION = Array.from({ length: 60 }, (_, i) => ['casa', 'perro', 'luna', 'verde', 'mesa', 'cielo'][i % 6] + ' ' + ['rojo', 'agua', 'sol', 'piedra', 'tren', 'mar', 'pan'][i % 7]).join(' ')
const PALABRAS = GUION.split(' ')

// Una lectura corta: parciales cada 400 ms y cuadros cada 16 ms, con `entreCuadros` llamado entre dos
// cuadros. Devuelve las posiciones de cada cuadro.
function leer(entreCuadros: (m: MotorDeAvance, t: number, ultimoCuadro: number) => void): number[] {
  const m = crearMotorDelModelo(crearModelo(GUION, 0))
  const pos: number[] = []
  let token = 0
  let ultimo = 0
  for (let t = 1000; t <= 6000; t += 16) {
    if (t % 400 < 16) {
      token += 2
      m.oirVolumen(0.05, t)
      m.oirParcial(PALABRAS.slice(0, token).join(' '), t)
    } else m.oirVolumen(0.05, t)
    entreCuadros(m, t, ultimo)
    pos.push(m.estadoEn(t).posicion)
    ultimo = t
  }
  return pos
}

describe('Motor sin pastilla', () => {
  test('estadoEn con una hora vieja entre dos cuadros no cambia la posicion del cuadro siguiente', () => {
    const sola = leer(() => {})
    const conHoraVieja = leer((m, _t, ultimo) => { if (ultimo > 0) m.estadoEn(ultimo - 200) })
    expect(sola[sola.length - 1]).toBeGreaterThan(10)
    expect(conHoraVieja).toEqual(sola)
  })

  test('leerEstado no avanza el motor y devuelve la posicion del ultimo cuadro', () => {
    const sola = leer(() => {})
    const leyendo = leer((m, _t, ultimo) => {
      if (ultimo > 0) expect(m.leerEstado().posicion).toBe(m.estadoEn(ultimo - 1).posicion)
      m.leerEstado()
    })
    expect(leyendo).toEqual(sola)
  })
})
