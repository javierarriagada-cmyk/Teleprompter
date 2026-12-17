import { describe, test, expect } from 'vitest'
import { comienzoDelTexto, CARACTERES_DEL_COMIENZO, Guion } from '../datos/modelo'
import { renglonesDelComienzo, caracteresParaAncho, RENGLONES_DEL_COMIENZO } from '../lib/tiraAsiTeSigue'
import { RepositorioMemoria } from '../datos/RepositorioMemoria'

// LA TARJETA «CONTINUAR» CON EL COMIENZO DEL GUION -estetica general, 17-12-2026, encargo aprobado por Javier el 16-12-.
// Solo logica: de que texto sale la caja y como se parte en dos renglones. Nada de posicion ni orden en pantalla.

function guion(textos: string[]): Guion {
  return {
    id: 'g1', titulo: 'Prueba', idioma: 'es', creado: 1, modificado: 1,
    bloques: textos.map((texto, i) => ({ id: `b${i}`, nombre: '', texto }))
  }
}

describe('comienzoDelTexto', () => {
  test('junta los primeros parrafos con salto de linea, sin acotaciones ni renglones vacios', () => {
    expect(comienzoDelTexto(guion(['Hola.\n\n[pausa] Hoy te cuento   algo.', 'Segundo bloque.'])))
      .toBe('Hola.\nHoy te cuento algo.\nSegundo bloque.')
  })
  test('se corta en CARACTERES_DEL_COMIENZO', () => {
    const largo = 'palabra '.repeat(60)
    const c = comienzoDelTexto(guion([largo, 'otro']))
    expect(c.length).toBeLessThanOrEqual(CARACTERES_DEL_COMIENZO)
    expect(c.includes('otro')).toBe(false)
  })
  test('sin texto, vacio', () => {
    expect(comienzoDelTexto(guion(['', '   ', '[solo acotacion]']))).toBe('')
  })
  test('el resumen de la lista lo trae, sin leer nada mas', async () => {
    const repo = new RepositorioMemoria()
    await repo.guardar(guion(['Primer parrafo.', 'Segundo parrafo.']))
    const [r] = await repo.listar()
    expect(r.comienzo).toBe('Primer parrafo.\nSegundo parrafo.')
  })
})

describe('renglonesDelComienzo', () => {
  test('dos renglones: cada parrafo empieza renglon, como al leer', () => {
    expect(renglonesDelComienzo('Hola.\nHoy te cuento algo.', 26)).toEqual(['Hola.', 'Hoy te cuento algo.'])
  })
  test('un parrafo largo se reparte por palabras hasta el maximo', () => {
    const r = renglonesDelComienzo('uno dos tres cuatro cinco seis siete ocho nueve diez', 14)
    expect(r).toHaveLength(RENGLONES_DEL_COMIENZO)
    for (const renglon of r) expect(renglon.length).toBeLessThanOrEqual(14)
    expect(r[0]).toBe('uno dos tres')
  })
  test('una palabra mas larga que el maximo va sola', () => {
    expect(renglonesDelComienzo('Supercalifragilistico corto', 10)).toEqual(['Supercalifragilistico', 'corto'])
  })
  test('un solo renglon si el texto cabe en uno; ninguno si no hay texto', () => {
    expect(renglonesDelComienzo('Hola a todos.', 26)).toEqual(['Hola a todos.'])
    expect(renglonesDelComienzo('', 26)).toEqual([])
    expect(renglonesDelComienzo('  \n ', 26)).toEqual([])
  })
  test('el ancho medido de la caja decide cuanto cabe', () => {
    const angosto = renglonesDelComienzo('uno dos tres cuatro cinco seis siete ocho nueve diez once doce', caracteresParaAncho(200))
    const ancho = renglonesDelComienzo('uno dos tres cuatro cinco seis siete ocho nueve diez once doce', caracteresParaAncho(320))
    expect(ancho[0].length).toBeGreaterThan(angosto[0].length)
  })
})
