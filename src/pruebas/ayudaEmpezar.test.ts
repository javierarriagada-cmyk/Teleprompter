import { describe, expect, test, beforeEach, afterEach } from 'vitest'
import { armarGuion, limpiarRespuesta, duracionMensajeListo, IdIdea } from '../lib/ayudaEmpezar'
import { TEXTOS_IDEAS, IDEAS } from '../textos/ayudaEmpezar'
import { detectarIdioma } from '../lib/detectarIdioma'
import { fijarIdioma, IdiomaApp } from '../lib/idioma'

// «¿TE AYUDO A EMPEZAR?» -te-ayudo-a-empezar, 21-12-2026-. Solo lógica: el armado, la limpieza, los tramos, el idioma
// y la duración del mensaje final. Cómo se ve y cómo se mueve lo prueba Javier en el teléfono.

const IDIOMAS: IdiomaApp[] = ['es', 'en', 'pt']

// Las respuestas de ejemplo de TEXTOS-te-ayudo-a-empezar.md, sin los corchetes.
const EJEMPLOS: Record<IdiomaApp, Record<IdIdea, string[]>> = {
  es: {
    presentarme: ['Camila', 'hacer pan en casa', 'gente que recién empieza', 'enseñar a amasar'],
    producto: ['una vela de soya', 'relajarte al final del día', 'quienes llegan cansados', 'dura cuarenta horas'],
    clase: ['la masa madre', 'la masa necesita tiempo', 'un pan que crece toda la noche', 'prepara tu primera mezcla'],
    historia: ['hace un año', 'se me quemó el primer pan', 'mi abuela se rio y me ayudó', 'equivocarse es parte de aprender']
  },
  en: {
    presentarme: ['Camila', 'bake bread at home', 'people who are just starting', 'teaching others to knead'],
    producto: ['a soy candle', 'unwind at the end of the day', 'people who come home tired', 'it burns for forty hours'],
    clase: ['sourdough', 'dough needs time', 'a loaf that rises all night', 'make your first starter'],
    historia: ['a year ago', 'I burned my first loaf', 'my grandma laughed and helped me', 'mistakes are part of learning']
  },
  pt: {
    presentarme: ['Camila', 'pão artesanal', 'quem está começando', 'ensinar a fazer pão'],
    producto: ['uma vela de soja', 'relaxar no fim do dia', 'quem chega cansado', 'dura quarenta horas'],
    clase: ['fermentação natural', 'a massa precisa de tempo', 'um pão que cresce a noite toda', 'prepare seu primeiro fermento'],
    historia: ['há um ano', 'queimei meu primeiro pão', 'minha avó riu e me ajudou', 'errar faz parte de aprender']
  }
}

// El guion completo de cada idea, tal como lo aprobó Javier -TEXTOS-te-ayudo-a-empezar.md-.
const COMPLETOS: Record<IdiomaApp, Record<IdIdea, string>> = {
  es: {
    presentarme: 'Hola, soy Camila. Me dedico a hacer pan en casa.\nAyudo a gente que recién empieza. Lo que más disfruto es enseñar a amasar.\nSi quieres saber más, escríbeme.',
    producto: 'Te quiero mostrar una vela de soya.\nCon esto puedes relajarte al final del día. Lo recomiendo para quienes llegan cansados.\nLo mejor: dura cuarenta horas.\nSi te interesa, escríbeme.',
    clase: 'Hoy vamos a hablar de la masa madre.\nLo más importante es esto: la masa necesita tiempo.\nUn ejemplo: un pan que crece toda la noche.\nAhora te toca a ti: prepara tu primera mezcla.',
    historia: 'Esto me pasó hace un año.\nTodo empezó así: se me quemó el primer pan.\nY entonces, mi abuela se rio y me ayudó.\nDesde ese día sé algo: equivocarse es parte de aprender.\n¿Te ha pasado algo parecido?'
  },
  en: {
    presentarme: "Hi, I'm Camila. What I do is bake bread at home.\nI help people who are just starting. What I enjoy most is teaching others to knead.\nIf you want to know more, send me a message.",
    producto: "I want to show you a soy candle.\nWith this, you can unwind at the end of the day. I'd recommend it to people who come home tired.\nThe best part: it burns for forty hours.\nIf you're interested, send me a message.",
    clase: "Today we're going to talk about sourdough.\nThe most important thing is this: dough needs time.\nHere's an example: a loaf that rises all night.\nNow it's your turn: make your first starter.",
    historia: 'This happened to me a year ago.\nIt all started like this: I burned my first loaf.\nAnd then my grandma laughed and helped me.\nThat day I learned something: mistakes are part of learning.\nHas anything like that ever happened to you?'
  },
  pt: {
    presentarme: 'Oi, eu sou Camila. Trabalho com pão artesanal.\nEu ajudo quem está começando. O que mais me encanta é ensinar a fazer pão.\nSe quiser saber mais, me mande uma mensagem.',
    producto: 'Quero mostrar para você uma vela de soja.\nCom isso, você pode relaxar no fim do dia. Eu recomendo para quem chega cansado.\nO melhor: dura quarenta horas.\nSe tiver interesse, me mande uma mensagem.',
    clase: 'Hoje vamos falar sobre fermentação natural.\nO mais importante é isto: a massa precisa de tempo.\nUm exemplo: um pão que cresce a noite toda.\nAgora é a sua vez: prepare seu primeiro fermento.',
    historia: 'Isto aconteceu comigo há um ano.\nTudo começou assim: queimei meu primeiro pão.\nE então, minha avó riu e me ajudou.\nNaquele dia aprendi uma coisa: errar faz parte de aprender.\nJá aconteceu algo parecido com você?'
  }
}

function tramoSobre(texto: string, tramos: { desde: number; hasta: number }[], pedazo: string) {
  return tramos.filter((t) => texto.slice(t.desde, t.hasta) === pedazo)
}

describe('el armado', () => {
  for (const idioma of IDIOMAS) {
    for (const idea of IDEAS) {
      test(`${idioma} ${idea}: completo, como lo aprobó Javier`, () => {
        expect(armarGuion(idea, EJEMPLOS[idioma][idea], idioma).texto).toBe(COMPLETOS[idioma][idea])
      })
      test(`${idioma} ${idea}: saltar cada pregunta quita su frase entera`, () => {
        const frases = TEXTOS_IDEAS[idioma][idea].frases
        for (let k = 0; k < 4; k++) {
          const respuestas = [...EJEMPLOS[idioma][idea]]
          respuestas[k] = ''
          const { texto } = armarGuion(idea, respuestas, idioma)
          // La respuesta saltada no está, y las demás sí.
          expect(texto).not.toContain(EJEMPLOS[idioma][idea][k])
          for (let j = 0; j < 4; j++) if (j !== k) expect(texto).toContain(EJEMPLOS[idioma][idea][j])
          // Ni su comienzo: la frase se fue entera.
          const plantilla = frases.find((f) => f.texto.includes('{' + k + '}'))!.texto
          const comienzo = plantilla.slice(0, plantilla.indexOf('{')).trim()
          if (comienzo) expect(texto).not.toContain(comienzo)
        }
      })
      test(`${idioma} ${idea}: saltando todas queda la hoja en blanco`, () => {
        expect(armarGuion(idea, ['', '', '', ''], idioma).texto).toBe('')
        expect(armarGuion(idea, [undefined, '  ', undefined, ''], idioma).texto).toBe('')
      })
    }
  }

  test('sin el nombre, Presentarme empieza con el saludo solo, como en la referencia', () => {
    expect(armarGuion('presentarme', ['', 'hacer pan', '', ''], 'es').texto).toBe('Hola. Me dedico a hacer pan.\nSi quieres saber más, escríbeme.')
  })
})

describe('la limpieza', () => {
  // La tabla del encargo, 2.4, completa.
  const casos: Array<[IdiomaApp, IdIdea, number, string, string]> = [
    ['es', 'presentarme', 0, 'SOY Camila.', 'Hola, soy Camila.'],
    ['es', 'presentarme', 0, 'Soyla', 'Hola, soy Soyla.'],
    ['es', 'presentarme', 1, 'mededico a vender', 'Me dedico a vender.'],
    ['es', 'presentarme', 1, 'al diseño', 'Me dedico al diseño.'],
    ['es', 'presentarme', 1, 'Soy abogada', 'Soy abogada.'],
    ['es', 'historia', 1, 'así soy yo', 'Todo empezó así: así soy yo.'],
    ['en', 'presentarme', 0, 'I’m Ana', "Hi, I'm Ana."],
    ['en', 'presentarme', 1, 'what Ido is teach', 'What I do is teach.'],
    ['en', 'presentarme', 1, "I'm a lawyer", "I'm a lawyer."],
    ['en', 'historia', 1, 'this morning I was late', 'It all started like this: this morning I was late.'],
    ['pt', 'presentarme', 0, 'eusou João', 'Oi, eu sou João.'],
    ['pt', 'presentarme', 1, 'TRABALHO COM vendas.', 'Trabalho com vendas.'],
    ['pt', 'presentarme', 1, 'Sou advogada', 'Sou advogada.']
  ]
  for (const [idioma, idea, k, escribe, queda] of casos) {
    test(`${idioma}, ${idea} ${k}: «${escribe}» queda «${queda}»`, () => {
      const respuestas = ['', '', '', '']
      respuestas[k] = escribe
      const { texto } = armarGuion(idea, respuestas, idioma)
      // La frase del hueco es el primer renglón -o el que sigue al saludo sin nombre-.
      expect(texto.split('\n')[0].replace(/^(Hola|Hi|Oi)\. /, '')).toBe(queda)
    })
  }

  test('las otras formas de decir el nombre también se quitan', () => {
    const nombre = (idioma: IdiomaApp, r: string) => armarGuion('presentarme', [r, '', '', ''], idioma).texto.split('\n')[0]
    expect(nombre('es', 'Me llamo Camila')).toBe('Hola, soy Camila.')
    expect(nombre('es', 'mi nombre es Camila')).toBe('Hola, soy Camila.')
    expect(nombre('en', 'My name is Ana')).toBe("Hi, I'm Ana.")
    expect(nombre('en', 'I am Ana')).toBe("Hi, I'm Ana.")
    expect(nombre('pt', 'Me chamo João')).toBe('Oi, eu sou João.')
    expect(nombre('pt', 'Meu nome é João')).toBe('Oi, eu sou João.')
    expect(nombre('pt', 'Sou João')).toBe('Oi, eu sou João.')
  })

  test('nunca «Hola, soy Soy Camila», escrito como sea', () => {
    for (const r of ['Soy Camila', 'soy camila', 'SOY  Camila', 'Hola, soy Camila', 'hola soy Camila.', 'soy, Camila']) {
      const t = armarGuion('presentarme', [r, '', '', ''], 'es').texto
      expect(t.toLowerCase()).not.toMatch(/soy soy|hola, soy hola/)
      expect(t.toLowerCase().startsWith('hola, soy camila.')).toBe(true)
    }
  })

  test('«de el» queda «del» y el tramo toma la palabra entera', () => {
    const r = armarGuion('clase', ['el ahorro', '', '', ''], 'es')
    expect(r.texto).toBe('Hoy vamos a hablar del ahorro.')
    expect(tramoSobre(r.texto, r.tramos, 'del ahorro')).toHaveLength(1)
  })

  test('limpiarRespuesta sola: un corte entre el comienzo y la respuesta', () => {
    expect(limpiarRespuesta('Hola, soy ', 'Soyla', 'es')).toBe('Soyla')
    expect(limpiarRespuesta('Hola, soy ', 'soy: Camila', 'es')).toBe('Camila')
    expect(limpiarRespuesta('Me dedico a ', 'me dedico a vender', 'es')).toBe('vender')
  })
})

describe('los tramos', () => {
  test('cada tramo cae sobre su respuesta, sin el punto final', () => {
    for (const idioma of IDIOMAS) {
      const e = EJEMPLOS[idioma]
      const p = armarGuion('presentarme', e.presentarme, idioma)
      expect(tramoSobre(p.texto, p.tramos, e.presentarme[0])[0]).toMatchObject({ negrita: true })
      expect(tramoSobre(p.texto, p.tramos, e.presentarme[1])[0]).toMatchObject({ color: 'ambar' })
      expect(tramoSobre(p.texto, p.tramos, e.presentarme[2])[0]).toMatchObject({ destacado: true })
      expect(p.tramos).toHaveLength(3)

      const pr = armarGuion('producto', e.producto, idioma)
      expect(tramoSobre(pr.texto, pr.tramos, e.producto[0])[0]).toMatchObject({ negrita: true })
      expect(tramoSobre(pr.texto, pr.tramos, e.producto[1])[0]).toMatchObject({ color: 'celeste' })
      const loMejor = pr.texto.split('\n')[2].replace(/\.$/, '')
      expect(tramoSobre(pr.texto, pr.tramos, loMejor)[0]).toMatchObject({ destacado: true })
      expect(pr.tramos).toHaveLength(3)

      const c = armarGuion('clase', e.clase, idioma)
      expect(tramoSobre(c.texto, c.tramos, e.clase[0])[0]).toMatchObject({ negrita: true })
      expect(tramoSobre(c.texto, c.tramos, e.clase[1])[0]).toMatchObject({ color: 'ambar' })
      const teToca = c.texto.split('\n')[3].replace(/\.$/, '')
      expect(tramoSobre(c.texto, c.tramos, teToca)[0]).toMatchObject({ destacado: true })
      expect(c.tramos).toHaveLength(3)

      const h = armarGuion('historia', e.historia, idioma)
      expect(tramoSobre(h.texto, h.tramos, e.historia[0])[0]).toMatchObject({ negrita: true })
      expect(tramoSobre(h.texto, h.tramos, e.historia[2])[0]).toMatchObject({ color: 'celeste' })
      expect(tramoSobre(h.texto, h.tramos, e.historia[3])[0]).toMatchObject({ destacado: true })
      expect(h.tramos).toHaveLength(3)

      // El punto final queda fuera de todos.
      for (const g of [p, pr, c, h]) for (const tr of g.tramos) expect(g.texto[tr.hasta - 1]).not.toBe('.')
    }
  })

  test('el tramo de una pregunta saltada desaparece', () => {
    for (const idioma of IDIOMAS) {
      for (const idea of IDEAS) {
        const completos = armarGuion(idea, EJEMPLOS[idioma][idea], idioma).tramos.length
        for (let k = 0; k < 4; k++) {
          const respuestas = [...EJEMPLOS[idioma][idea]]
          respuestas[k] = ''
          const r = armarGuion(idea, respuestas, idioma)
          const tiene = k in ({ presentarme: { 0: 1, 1: 1, 2: 1 }, producto: { 0: 1, 1: 1, 3: 1 }, clase: { 0: 1, 1: 1, 3: 1 }, historia: { 0: 1, 2: 1, 3: 1 } } as any)[idea]
          expect(r.tramos.length).toBe(completos - (tiene ? 1 : 0))
          // Y los que quedan siguen sobre texto que existe.
          for (const tr of r.tramos) expect(tr.hasta).toBeLessThanOrEqual(r.texto.length)
        }
      }
    }
  })
})

describe('el idioma', () => {
  let antes: IdiomaApp
  beforeEach(() => {
    antes = 'es'
  })
  afterEach(() => fijarIdioma(antes))

  test('el texto armado, completo o saltando una pregunta, nunca cambia a otro idioma con detectarIdioma', () => {
    for (const idioma of IDIOMAS) {
      for (const idea of IDEAS) {
        const completo = armarGuion(idea, EJEMPLOS[idioma][idea], idioma).texto
        expect([idioma, null]).toContain(detectarIdioma(completo))
        for (let k = 0; k < 4; k++) {
          const respuestas = [...EJEMPLOS[idioma][idea]]
          respuestas[k] = ''
          expect([idioma, null]).toContain(detectarIdioma(armarGuion(idea, respuestas, idioma).texto))
        }
      }
    }
  })
})

describe('la duración del mensaje final', () => {
  test('59 segundos sale en segundos; 60, en minutos', () => {
    // 150 palabras por minuto: 147 palabras son 59 s; 150 son 60 s.
    expect(duracionMensajeListo(30)).toBe('12 s')
    expect(duracionMensajeListo(147)).toBe('59 s')
    expect(duracionMensajeListo(150)).toMatch(/1 min/)
    expect(duracionMensajeListo(150)).toMatch(/≈/)
  })
})
