import type { IdiomaApp } from '../lib/idioma'

// «¿TE AYUDO A EMPEZAR?» -te-ayudo-a-empezar, 21-12-2026-: las cuatro ideas en los tres idiomas, tal como las aprobó
// Javier el 21-12-2026 -TEXTOS-te-ayudo-a-empezar.md-. Son textos de la app, así que viven aquí con es.ts, en.ts y
// pt.ts; los textos de la pantalla -encabezado, bajada, Saltar, «Tu guion está listo»- están en esos tres.
//
// Cada idea trae:
//   - titulo y bajada: lo que dice la tarjeta, y el título que queda en el guion.
//   - muestra: los dos renglones de la mini lectura de la tarjeta.
//   - preguntas: la pregunta, lo que muestra el hueco vacío en la hoja y el ejemplo tenue del campo vacío.
//   - frases: el guion, frase por frase. {0} a {3} es el hueco de cada respuesta; cada hueco es dueño de su frase
//     -saltar una pregunta quita la frase entera-. parrafo: la frase abre un párrafo nuevo.
// El formato de cada hueco -negrita, color, destacado- no depende del idioma y está en lib/ayudaEmpezar.ts.

export type IdIdea = 'presentarme' | 'producto' | 'clase' | 'historia'
export const IDEAS: IdIdea[] = ['presentarme', 'producto', 'clase', 'historia']

export type FraseIdea = { texto: string; parrafo?: boolean }
export type TextosIdea = {
  titulo: string
  bajada: string
  muestra: [string, string]
  // hueco: lo que muestra la hoja en el hueco mientras la pregunta no tiene respuesta.
  preguntas: Array<{ pregunta: string; hueco: string; ejemplo: string }>
  frases: FraseIdea[]
}

export const TEXTOS_IDEAS: Record<IdiomaApp, Record<IdIdea, TextosIdea>> = {
  es: {
    presentarme: {
      titulo: 'Presentarme',
      bajada: 'Quién eres y qué haces',
      muestra: ['Hola, soy Camila.', 'Me dedico a…'],
      preguntas: [
        { pregunta: '¿Cómo te llamas?', hueco: 'tu nombre', ejemplo: 'Camila' },
        { pregunta: '¿A qué te dedicas?', hueco: 'lo que haces', ejemplo: 'vender casas…' },
        { pregunta: '¿A quién ayudas?', hueco: 'a quién', ejemplo: 'quienes recién parten…' },
        { pregunta: '¿Qué es lo que más disfrutas?', hueco: 'lo que más te gusta', ejemplo: 'enseñar…' }
      ],
      frases: [
        { texto: 'Hola, soy {0}. ' },
        { texto: 'Me dedico a {1}.' },
        { texto: 'Ayudo a {2}. ', parrafo: true },
        { texto: 'Lo que más disfruto es {3}.' },
        { texto: 'Si quieres saber más, escríbeme.', parrafo: true }
      ]
    },
    producto: {
      titulo: 'Un producto',
      bajada: 'Qué es y por qué sirve',
      muestra: ['Te quiero mostrar', 'algo que…'],
      preguntas: [
        { pregunta: '¿Qué vas a mostrar?', hueco: 'qué es', ejemplo: 'un curso…' },
        { pregunta: '¿Qué logras con esto?', hueco: 'hacer qué', ejemplo: 'dormir mejor…' },
        { pregunta: '¿A quién se lo recomiendas?', hueco: 'quién', ejemplo: 'quienes recién parten…' },
        { pregunta: '¿Qué tiene de especial?', hueco: 'qué tiene de especial', ejemplo: 'se hace a mano…' }
      ],
      frases: [
        { texto: 'Te quiero mostrar {0}.' },
        { texto: 'Con esto puedes {1}. ', parrafo: true },
        { texto: 'Lo recomiendo para {2}.' },
        { texto: 'Lo mejor: {3}.', parrafo: true },
        { texto: 'Si te interesa, escríbeme.', parrafo: true }
      ]
    },
    clase: {
      titulo: 'Una clase',
      bajada: 'Una idea bien contada',
      muestra: ['Hoy vamos a hablar', 'de algo simple.'],
      preguntas: [
        { pregunta: '¿Cuál es el tema?', hueco: 'el tema', ejemplo: 'el ahorro…' },
        { pregunta: '¿Cuál es la idea principal?', hueco: 'la idea principal', ejemplo: 'una frase' },
        { pregunta: '¿Qué ejemplo darías?', hueco: 'un ejemplo', ejemplo: 'algo que hayas visto…' },
        { pregunta: '¿Qué pueden practicar?', hueco: 'qué practicar', ejemplo: 'prueba con tu nombre…' }
      ],
      frases: [
        { texto: 'Hoy vamos a hablar de {0}.' },
        { texto: 'Lo más importante es esto: {1}.', parrafo: true },
        { texto: 'Un ejemplo: {2}.', parrafo: true },
        { texto: 'Ahora te toca a ti: {3}.', parrafo: true }
      ]
    },
    historia: {
      titulo: 'Una historia',
      bajada: 'Lo que te pasó',
      muestra: ['Esto me pasó', 'hace un año.'],
      preguntas: [
        { pregunta: '¿Cuándo pasó?', hueco: 'cuándo', ejemplo: 'cuando era niño…' },
        { pregunta: '¿Cómo empezó?', hueco: 'cómo empezó', ejemplo: 'iba tarde al trabajo…' },
        { pregunta: '¿Qué pasó después?', hueco: 'lo que vino después', ejemplo: 'sonó el teléfono…' },
        { pregunta: '¿Qué aprendiste?', hueco: 'lo que aprendiste', ejemplo: 'pedir ayuda está bien' }
      ],
      frases: [
        { texto: 'Esto me pasó {0}.' },
        { texto: 'Todo empezó así: {1}.', parrafo: true },
        { texto: 'Y entonces, {2}.', parrafo: true },
        { texto: 'Desde ese día sé algo: {3}.', parrafo: true },
        { texto: '¿Te ha pasado algo parecido?', parrafo: true }
      ]
    }
  },
  en: {
    presentarme: {
      titulo: 'About me',
      bajada: 'Who you are, what you do',
      muestra: ["Hi, I'm Camila.", 'What I do is…'],
      preguntas: [
        { pregunta: "What's your name?", hueco: 'your name', ejemplo: 'Camila' },
        { pregunta: 'What do you do?', hueco: 'what you do', ejemplo: 'sell houses…' },
        { pregunta: 'Who do you help?', hueco: 'who', ejemplo: 'beginners…' },
        { pregunta: 'What do you enjoy most?', hueco: 'what you love', ejemplo: 'teaching…' }
      ],
      frases: [
        { texto: "Hi, I'm {0}. " },
        { texto: 'What I do is {1}.' },
        { texto: 'I help {2}. ', parrafo: true },
        { texto: 'What I enjoy most is {3}.' },
        { texto: 'If you want to know more, send me a message.', parrafo: true }
      ]
    },
    producto: {
      titulo: 'A product',
      bajada: "What it is, why it's useful",
      muestra: ['I want to show you', 'something that…'],
      preguntas: [
        { pregunta: 'What will you show?', hueco: 'what it is', ejemplo: 'a course…' },
        { pregunta: 'What can people do with it?', hueco: 'do what', ejemplo: 'sleep better…' },
        { pregunta: 'Who would love it?', hueco: 'who', ejemplo: 'beginners…' },
        { pregunta: 'What makes it special?', hueco: 'what makes it special', ejemplo: "it's handmade…" }
      ],
      frases: [
        { texto: 'I want to show you {0}.' },
        { texto: 'With this, you can {1}. ', parrafo: true },
        { texto: "I'd recommend it to {2}." },
        { texto: 'The best part: {3}.', parrafo: true },
        { texto: "If you're interested, send me a message.", parrafo: true }
      ]
    },
    clase: {
      titulo: 'A lesson',
      bajada: 'One idea, well told',
      muestra: ["Today we're", 'going to talk…'],
      preguntas: [
        { pregunta: "What's the topic?", hueco: 'the topic', ejemplo: 'saving money…' },
        { pregunta: "What's the main idea?", hueco: 'the main idea', ejemplo: 'one sentence' },
        { pregunta: 'Can you give an example?', hueco: 'an example', ejemplo: "something you've seen…" },
        { pregunta: 'What can they practice?', hueco: 'what to practice', ejemplo: 'try it with your name…' }
      ],
      frases: [
        { texto: "Today we're going to talk about {0}." },
        { texto: 'The most important thing is this: {1}.', parrafo: true },
        { texto: "Here's an example: {2}.", parrafo: true },
        { texto: "Now it's your turn: {3}.", parrafo: true }
      ]
    },
    historia: {
      titulo: 'A story',
      bajada: 'What happened to you',
      muestra: ['This happened', 'to me a year ago.'],
      preguntas: [
        { pregunta: 'When did it happen?', hueco: 'when', ejemplo: 'when I was a kid…' },
        { pregunta: 'How did it start?', hueco: 'how it started', ejemplo: 'I was late for work…' },
        { pregunta: 'What happened next?', hueco: 'what came next', ejemplo: 'the phone rang…' },
        { pregunta: 'What did you learn?', hueco: 'what you learned', ejemplo: "it's okay to ask for help" }
      ],
      frases: [
        { texto: 'This happened to me {0}.' },
        { texto: 'It all started like this: {1}.', parrafo: true },
        { texto: 'And then {2}.', parrafo: true },
        { texto: 'That day I learned something: {3}.', parrafo: true },
        { texto: 'Has anything like that ever happened to you?', parrafo: true }
      ]
    }
  },
  pt: {
    presentarme: {
      titulo: 'Sobre mim',
      bajada: 'Quem você é e o que faz',
      muestra: ['Oi, eu sou Camila.', 'Trabalho com…'],
      preguntas: [
        { pregunta: 'Como você se chama?', hueco: 'seu nome', ejemplo: 'Camila' },
        { pregunta: 'Com o que você trabalha?', hueco: 'o que você faz', ejemplo: 'vendas…' },
        { pregunta: 'Quem você ajuda?', hueco: 'quem', ejemplo: 'quem está começando…' },
        { pregunta: 'O que mais encanta você?', hueco: 'o que você ama', ejemplo: 'ensinar…' }
      ],
      frases: [
        { texto: 'Oi, eu sou {0}. ' },
        { texto: 'Trabalho com {1}.' },
        { texto: 'Eu ajudo {2}. ', parrafo: true },
        { texto: 'O que mais me encanta é {3}.' },
        { texto: 'Se quiser saber mais, me mande uma mensagem.', parrafo: true }
      ]
    },
    producto: {
      titulo: 'Um produto',
      bajada: 'O que é e para que serve',
      muestra: ['Quero mostrar para', 'você algo que…'],
      preguntas: [
        { pregunta: 'O que você vai mostrar?', hueco: 'o que é', ejemplo: 'um curso…' },
        { pregunta: 'O que dá para fazer com isso?', hueco: 'fazer o quê', ejemplo: 'dormir melhor…' },
        { pregunta: 'Para quem você recomenda?', hueco: 'quem', ejemplo: 'quem está começando…' },
        { pregunta: 'O que tem de especial?', hueco: 'o que tem de especial', ejemplo: 'é feito à mão…' }
      ],
      frases: [
        { texto: 'Quero mostrar para você {0}.' },
        { texto: 'Com isso, você pode {1}. ', parrafo: true },
        { texto: 'Eu recomendo para {2}.' },
        { texto: 'O melhor: {3}.', parrafo: true },
        { texto: 'Se tiver interesse, me mande uma mensagem.', parrafo: true }
      ]
    },
    clase: {
      titulo: 'Uma aula',
      bajada: 'Uma ideia bem contada',
      muestra: ['Hoje vamos falar', 'sobre algo simples.'],
      preguntas: [
        { pregunta: 'Qual é o tema?', hueco: 'o tema', ejemplo: 'economizar…' },
        { pregunta: 'Qual é a ideia principal?', hueco: 'a ideia principal', ejemplo: 'uma frase' },
        { pregunta: 'Que exemplo você daria?', hueco: 'um exemplo', ejemplo: 'algo que você viu…' },
        { pregunta: 'O que podem praticar?', hueco: 'o que praticar', ejemplo: 'teste com seu nome…' }
      ],
      frases: [
        { texto: 'Hoje vamos falar sobre {0}.' },
        { texto: 'O mais importante é isto: {1}.', parrafo: true },
        { texto: 'Um exemplo: {2}.', parrafo: true },
        { texto: 'Agora é a sua vez: {3}.', parrafo: true }
      ]
    },
    historia: {
      titulo: 'Uma história',
      bajada: 'Algo que você viveu',
      muestra: ['Isto aconteceu', 'comigo há um ano.'],
      preguntas: [
        { pregunta: 'Quando aconteceu?', hueco: 'quando', ejemplo: 'quando eu era criança…' },
        { pregunta: 'Como começou?', hueco: 'como começou', ejemplo: 'eu estava atrasado…' },
        { pregunta: 'O que aconteceu depois?', hueco: 'o que veio depois', ejemplo: 'o telefone tocou…' },
        { pregunta: 'O que você aprendeu?', hueco: 'o que você aprendeu', ejemplo: 'pedir ajuda faz bem' }
      ],
      frases: [
        { texto: 'Isto aconteceu comigo {0}.' },
        { texto: 'Tudo começou assim: {1}.', parrafo: true },
        { texto: 'E então, {2}.', parrafo: true },
        { texto: 'Naquele dia aprendi uma coisa: {3}.', parrafo: true },
        { texto: 'Já aconteceu algo parecido com você?', parrafo: true }
      ]
    }
  }
}

// El saludo que queda si se salta el nombre de «Presentarme»: la referencia probada deja «Hola.» y sigue.
export const HOLA_SIN_NOMBRE: Record<IdiomaApp, string> = { es: 'Hola. ', en: 'Hi. ', pt: 'Oi. ' }
