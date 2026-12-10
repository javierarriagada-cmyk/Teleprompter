import { describe, test, expect } from 'vitest'
import { metaphone, suenanParecido } from '../lib/fonetica'
// -G6- Antes: import { tokenizarGuion, <el seguidor viejo> } from '../lib/seguidor'. S1 y S2 se reescriben
// contra el modelo, que ahora compara por sonido en inglés -emisiones y peso, modelo.ts-.
import { crearModelo } from '../lib/modelo'

// LA COMPARACION POR SONIDO DEL INGLES -28-09-2026, docs/ingles.txt-. Los pares salen de las
// lecturas de la traductora: lo que dijo el guion y lo que oyo Vosk.
describe('Como suena una palabra en ingles', () => {
  test('F1 Las confusiones reales del reconocedor suenan parecido', () => {
    for (const [a, b] of [['words', 'wars'], ['shows', 'chose'], ['this', 'these'], ['read', 'write'], ['text', 'decks'], ['script', 'scrape']]) {
      expect(suenanParecido(a, b), `${a}/${b}`).toBe(true)
    }
  })

  test('F2 Palabras distintas no se confunden, y las cortas nunca calzan por sonido', () => {
    for (const [a, b] of [['loud', 'allowed'], ['soft', 'supply'], ['camera', 'comma'], ['the', 'a'], ['you', 'your'], ['to', 'two'], ['it', 'at']]) {
      expect(suenanParecido(a, b), `${a}/${b}`).toBe(false)
    }
  })

  test('F3 Claves de referencia de Metaphone', () => {
    expect(metaphone('words')).toBe('WRTS')
    expect(metaphone('thought')).toBe('0T')
    expect(metaphone('knight')).toBe('NT')
    expect(metaphone('highlight')).toBe('HLT')
  })
})

// EL MODELO CON EL IDIOMA DEL GUION. Una frase hecha solo con confusiones reales de las
// lecturas de la traductora: el guion dice "read this text, the words" y Vosk oye "write these
// decks the wars". Por letras calza una sola palabra -"the"- y el modelo no se mueve; por
// sonido calzan las cinco. En espanol -o sin idioma- la comparacion es la de siempre.
// -G6- Antes: el seguidor viejo con { idioma }, y se miraba p.movio y p.hastaToken. Ahora se mira el mejor
// lugar del modelo -c*, cuántas palabras del guion se dijeron- tras oír la frase como parcial.
describe('El modelo compara por sonido solo en ingles', () => {
  const texto = 'Please read this text, the words matter more than you think today.'
  const guion = (idioma: string) => ({ id: 'g', titulo: 'g', idioma, creado: 0, modificado: 0, bloques: [{ id: 'b', nombre: '', texto }] })
  // «Please» ya dicho -un parcial antes-, y después lo que oyó Vosk
  const oir = (g: ReturnType<typeof guion> | string, idioma?: string) => {
    const m = crearModelo(g, 0, undefined, idioma)
    m.oirParcial('please', 500)
    m.oirParcial('please ' + oido, 1000)
    return m.estado()
  }
  const oido = 'write these decks the wars'

  test('S1 En ingles, lo que suena igual calza y el modelo avanza', () => {
    // Antes: expect(p.movio).toBe(true); expect(p.hastaToken).toBeGreaterThanOrEqual(5)
    const e = oir(guion('en'))
    expect(Math.floor(e.cStar)).toBeGreaterThanOrEqual(6) // please + las cinco: c* pasa la palabra 5
    expect(e.fuera).toBe(false)
  })

  test('S2 Sin ingles, la misma frase se compara solo por letras, como siempre', () => {
    const soloLetras = oir(guion('es'))
    const sinOpcion = oir(texto)
    expect(soloLetras).toEqual(sinOpcion)
    // Antes: expect(soloLetras.movio).toBe(false). Por letras no llega a «words» -la palabra 5-.
    expect(soloLetras.cStar).toBeLessThan(6)
    expect(soloLetras.fuera).toBe(true)
  })
})
