// Salio de App.tsx el 29-09-2026, tarea 81: el guion "Hola" que viene puesto la primera vez,
// en espanol y en ingles. Funciones puras, no dependen del estado de App. App.tsx las vuelve
// a exportar porque las pruebas -bienvenida.test.ts, detectarIdioma.test.ts- las importan de ahi.
import { Bloque, TramoFormato } from '../datos/modelo'
import { IdiomaApp } from '../lib/idioma'

// EL GUION "HOLA": el que ya viene puesto la primera vez. Los tramos se calculan buscando
// las palabras en el texto, asi el texto se puede retocar sin contar caracteres a mano.
//
// EN LOS DOS IDIOMAS -tarea 75, 27-09-2026-: se crea en el idioma de la app. El ingles es el de
// docs/ingles.txt, seccion 5, LETRA POR LETRA -lo escribio Claude y lo revisa la traductora de
// Javier-; si se retoca, se retoca alla primero. Mismos formatos que el espanol, sobre las
// palabras que los nombran.
export function tituloDeBienvenida(idioma: IdiomaApp): string {
  // -portugues-app, punto 4, 2026-10-22- Antes: return idioma === 'es' ? 'Hola' : 'Hi'
  return idioma === 'es' ? 'Hola' : idioma === 'pt' ? 'Olá' : 'Hi'
}

export function bloqueDeBienvenida(idioma: IdiomaApp): Bloque {
  // -portugues-app, punto 4, 2026-10-22- Antes: return idioma === 'es' ? bienvenidaEspanol() : bienvenidaIngles()
  return idioma === 'es' ? bienvenidaEspanol() : idioma === 'pt' ? bienvenidaPortugues() : bienvenidaIngles()
}

function tramosSobre(texto: string, marcas: Array<[string, Omit<TramoFormato, 'desde' | 'hasta'>]>): TramoFormato[] {
  // -como-las-mejores, bloque 1, 21-12-2026- Las marcas se buscan EN ORDEN, cada una desde donde terminó la
  // anterior: el Hola nuevo dice «al ritmo de tu voz» dos veces -una en ámbar, dentro de «avanza contigo…»; otra
  // en celeste, en los subtítulos- y indexOf desde el comienzo pintaba la primera dos veces. Las listas ya iban en
  // el orden del texto. Antes:
  // const tramo = (frase: string, formato: Omit<TramoFormato, 'desde' | 'hasta'>): TramoFormato => {
  //   const desde = texto.indexOf(frase)
  //   return { desde, hasta: desde + frase.length, ...formato }
  // }
  let cursor = 0
  const tramo = (frase: string, formato: Omit<TramoFormato, 'desde' | 'hasta'>): TramoFormato => {
    const desde = texto.indexOf(frase, cursor)
    if (desde >= 0) cursor = desde + frase.length
    return { desde, hasta: desde + frase.length, ...formato }
  }
  // Si alguien retoca el texto y una de estas palabras deja de estar, su tramo se cae en vez
  // de pintar desde el caracter -1.
  return marcas.map(([frase, formato]) => tramo(frase, formato)).filter((t) => t.desde >= 0).sort((a, b) => a.desde - b.desde)
}

// -como-las-mejores, bloque 1, 21-12-2026- EL HOLA NUEVO. Javier aprobó el español -HOLA-NUEVO-BORRADOR-21-dic.md,
// carpeta «Sigo - Duet»-; el inglés y el portugués de Brasil -«você»- se escribieron con el mismo tono y los mismos
// formatos, y esperan su revisión. Más corto -222 palabras leídas en español- y cuenta Sigo leyéndolo. La primera
// frase es la de siempre en los tres idiomas: la tira «Así te sigue» de la portada de primera vez sale de aquí.
// Solo lo recibe quien instala desde ahora: el Hola se crea una vez -App.tsx, teleprompter_bienvenida_puesta- y
// quien ya lo tiene conserva el suyo.
function bienvenidaEspanol(): Bloque {
  // -como-las-mejores, bloque 1, 21-12-2026- Antes (desde 2026-10-29, texto aprobado entonces por Javier):
  // 'Hola. Lee esto en voz alta, con calma, como si se lo contaras a alguien.' / 'Fíjate en el texto: avanza al
  // ritmo en que hablas.…' … 'Y si tienes una idea o algo no funciona como esperabas, cuéntanos en
  // hola@sigoteleprompter.com.' / 'Tú hablas. Sigo te sigue.', con tramos sobre 'al ritmo en que hablas',
  // 'el texto te espera', 'negrita', 'colores', 'destacado amarillo', 'Control por gestos', 'Ese tiempo queda fuera
  // del video', 'al ritmo de tu voz', 'sin límite de tiempo', 'sin marca de agua', el correo y 'Sigo te sigue'.
  // -bienvenida-nueva, 2026-10-29- Texto aprobado por Javier. Antes (hasta 2026-10-29):
  // 'Hola. Lee esto en voz alta, con o sin apuro, como prefieras.' … '(correo) Que te vaya muy bien.'
  // con tramos sobre ámbar/celeste/verde nombrados y frases de grabación de prueba viejas.
  const texto = [
    'Hola. Lee esto en voz alta, con calma, como si se lo contaras a alguien.',
    '',
    'Mira el texto: avanza contigo, al ritmo de tu voz. No tienes que memorizar nada ni correr detrás de las palabras.',
    '',
    'Haz una pausa. [Respira y sonríe.] El texto te espera. Cuando vuelvas a hablar, Sigo sigue contigo.',
    '',
    'Ese es el truco: tú miras a la cámara, dices lo tuyo, y el guion está siempre donde lo necesitas.',
    '',
    'Tu guion también habla por ti. La negrita le da fuerza a una idea. Los colores marcan un cambio de tono. Y el destacado amarillo te recuerda lo que no puedes olvidar. Lo que va entre corchetes, como esa pausa de antes, es solo para ti: no se lee y no sale en el video.',
    '',
    'Cuando quieras, toca Grabar. Sigo pone el texto cerca del lente para que mires a quien te ve. Si te equivocas, pausa: ese tiempo no queda en el video. Al terminar, elige subtítulos, que salen de tu guion al ritmo de tu voz, y un filtro, y guárdalo en tu galería.',
    '',
    'Clases, videos, presentaciones, entrevistas: lo que tengas que decir, dilo mirando de frente.',
    '',
    'Con Sigo+ lees y grabas sin límite de tiempo, y tus videos salen sin marca de agua.',
    '',
    'Ahora te toca: toca + y escribe tu propio guion.',
    '',
    'Tú hablas. Sigo te sigue.'
  ].join('\n')
  return {
    id: 'b-bienvenida-1',
    nombre: '',
    texto,
    // Si alguien retoca el texto y una de estas palabras deja de estar, su tramo se cae en vez
    // de pintar desde el caracter -1 -tramosSobre, arriba-.
    // -bienvenida-nueva, 2026-10-29- El texto ya no nombra ámbar/celeste/verde uno a uno:
    // negrita sobre la palabra que la nombra; colores y destacado sobre frases relevantes;
    // el correo en celeste. Antes: tramos sobre 'ámbar','celeste','verde','sin que toques nada',
    // 'para que tu mirada vaya a la cámara','no queda en el video','Lo que ves es lo que se guarda',
    // 'No tienes que memorizar.','en el momento que quieras', etc.
    // -como-las-mejores, bloque 1, 21-12-2026- Los formatos del borrador aprobado. Antes: ver arriba.
    tramos: tramosSobre(texto, [
      ['avanza contigo, al ritmo de tu voz', { color: 'ambar' }],
      ['El texto te espera', { color: 'celeste' }],
      ['negrita', { negrita: true }],
      ['colores', { color: 'salvia' }],
      ['destacado amarillo', { destacado: true }],
      ['ese tiempo no queda en el video', { negrita: true }],
      ['al ritmo de tu voz', { color: 'celeste' }],
      ['sin límite de tiempo', { color: 'salvia' }],
      ['sin marca de agua', { destacado: true }],
      ['Sigo te sigue', { negrita: true }]
    ])
  }
}

// El Hola en ingles. Es de docs/ingles.txt, seccion 5, letra por letra -tambien los
// apostrofos rectos: son los que escribe el teclado del telefono-. Los formatos son los que
// esa seccion lista, con el mismo mecanismo. El correo es el ingles -D6-.
function bienvenidaIngles(): Bloque {
  // -como-las-mejores, bloque 1, 21-12-2026- Antes (desde 2026-10-29): 'Hi. Read this out loud, at your own pace,
  // as if you were telling someone a story.' / 'Watch the text: it moves at the pace you speak.…' … 'let us know at
  // hello@sigoteleprompter.com.' / 'You speak. Sigo follows.', con los tramos paralelos al español de entonces.
  // -bienvenida-nueva, 2026-10-29- Propuesta EN para revisión lingüística. Antes (hasta 2026-10-29):
  // 'Hi. Read this out loud, as slowly or as quickly as you like.' … 'All the best.'
  const texto = [
    'Hi. Read this out loud, at your own pace, as if you were telling someone a story.',
    '',
    "Watch the text: it moves with you, at the pace of your voice. You don't have to memorize anything or chase the words.",
    '',
    'Take a pause. [Breathe and smile.] The text waits for you. When you start speaking again, Sigo is right there with you.',
    '',
    "That's the trick: you look at the camera, say what you came to say, and the script is always right where you need it.",
    '',
    "Your script speaks for you, too. Bold gives an idea more weight. Colors mark a change in tone. And the yellow highlight reminds you of what you can't forget. Anything in square brackets, like that pause earlier, is just for you: it isn't read out and it doesn't show up in the video.",
    '',
    "Whenever you're ready, tap Record. Sigo puts the text near the lens so you look at whoever is watching. If you slip up, pause: that time stays out of the video. When you're done, choose captions, which come from your script in time with your voice, and a filter, then save it to your gallery.",
    '',
    'Classes, videos, presentations, interviews: whatever you have to say, say it looking straight ahead.',
    '',
    'With Sigo+, you read and record without a time limit, and your videos come out without a watermark.',
    '',
    "Now it's your turn: tap + and write your own script.",
    '',
    'You speak. Sigo follows.'
  ].join('\n')
  return {
    id: 'b-bienvenida-1',
    nombre: '',
    texto,
    // -bienvenida-nueva, 2026-10-29- Misma lógica que el español: bold sobre la palabra; colores
    // y destacado sobre frases. Antes: amber/light blue/green nombrados y extras de grabación vieja.
    // -como-las-mejores, bloque 1, 21-12-2026- Los mismos formatos que el español nuevo. Antes: 'at the pace you
    // speak', 'the text waits for you', 'bold', 'colors', 'yellow highlight', 'Gesture control', 'That time stays out
    // of the video', 'in time with your voice', 'without a time limit', 'without a watermark', el correo, 'Sigo follows'.
    tramos: tramosSobre(texto, [
      ['it moves with you, at the pace of your voice', { color: 'ambar' }],
      ['The text waits for you', { color: 'celeste' }],
      ['Bold', { negrita: true }],
      ['Colors', { color: 'salvia' }],
      ['yellow highlight', { destacado: true }],
      ['that time stays out of the video', { negrita: true }],
      ['in time with your voice', { color: 'celeste' }],
      ['without a time limit', { color: 'salvia' }],
      ['without a watermark', { destacado: true }],
      ['Sigo follows', { negrita: true }]
    ])
  }
}

// -portugues-app, punto 4, 2026-10-22- El Hola en portugues de Brasil. Es de docs/portugues.txt, seccion 5,
// letra por letra: lo escribio Grok y lo revisa el papa de Javier; si se retoca, se retoca alla primero.
// Mismos formatos que el espanol y el ingles, sobre las palabras que los nombran, y los mismos extra de la
// grabacion de prueba. El correo es hola@ -P4 de docs/portugues.txt-.
// -como-las-mejores, bloque 1, 21-12-2026- El texto nuevo lo escribió Claude, con «você», y espera la misma
// revisión. Ya no lleva el correo ni la grabación de prueba de antes.
function bienvenidaPortugues(): Bloque {
  // -como-las-mejores, bloque 1, 21-12-2026- Antes (desde 2026-10-29): 'Olá. Leia isto em voz alta, com calma, como
  // se estivesse contando algo para alguém.' / 'Repare no texto: ele avança no ritmo da sua fala.…' … 'conte para a
  // gente em hola@sigoteleprompter.com.' / 'Você fala. O Sigo acompanha.', con los tramos paralelos al español de
  // entonces.
  // -bienvenida-nueva, 2026-10-29- Propuesta pt-BR para revisión lingüística. Antes (hasta 2026-10-29):
  // 'Olá. Leia isto em voz alta, devagar ou depressa…' … 'Tudo de bom!'
  const texto = [
    'Olá. Leia isto em voz alta, com calma, como se estivesse contando algo para alguém.',
    '',
    'Repare no texto: ele avança com você, no ritmo da sua voz. Você não precisa decorar nada nem correr atrás das palavras.',
    '',
    'Faça uma pausa. [Respire e sorria.] O texto espera por você. Quando voltar a falar, o Sigo continua com você.',
    '',
    'Esse é o truque: você olha para a câmera, diz o que tem para dizer, e o roteiro está sempre onde você precisa.',
    '',
    'Seu roteiro também fala por você. O negrito dá força a uma ideia. As cores marcam uma mudança de tom. E o destaque amarelo lembra você do que não pode esquecer. O que vai entre colchetes, como aquela pausa de antes, é só para você: não é lido e não aparece no vídeo.',
    '',
    'Quando quiser, toque em Gravar. O Sigo coloca o texto perto da lente para você olhar para quem está assistindo. Se errar, pause: esse tempo não fica no vídeo. No final, escolha as legendas, que saem do seu roteiro no ritmo da sua voz, e um filtro, e salve na sua galeria.',
    '',
    'Aulas, vídeos, apresentações, entrevistas: o que você tiver para dizer, diga olhando de frente.',
    '',
    "Com o Sigo+, você lê e grava sem limite de tempo, e seus vídeos saem sem marca d'água.",
    '',
    'Agora é a sua vez: toque em + e escreva o seu próprio roteiro.',
    '',
    'Você fala. O Sigo acompanha.'
  ].join('\n')
  return {
    id: 'b-bienvenida-1',
    nombre: '',
    texto,
    // -bienvenida-nueva, 2026-10-29- Misma lógica. Antes: âmbar/azul-claro/verde nombrados y
    // extras 'sem você tocar em nada', 'não fica no vídeo', 'O que você vê…', etc.
    // -como-las-mejores, bloque 1, 21-12-2026- Los mismos formatos que el español nuevo. Antes: 'no ritmo da sua
    // fala', 'o texto espera por você', 'negrito', 'cores', 'destaque amarelo', 'Controle por gestos', 'Esse tempo fica
    // fora do vídeo', 'no ritmo da sua voz', 'sem limite de tempo', "sem marca d'água", el correo, 'O Sigo acompanha'.
    tramos: tramosSobre(texto, [
      ['ele avança com você, no ritmo da sua voz', { color: 'ambar' }],
      ['O texto espera por você', { color: 'celeste' }],
      ['negrito', { negrita: true }],
      ['cores', { color: 'salvia' }],
      ['destaque amarelo', { destacado: true }],
      ['esse tempo não fica no vídeo', { negrita: true }],
      ['no ritmo da sua voz', { color: 'celeste' }],
      ['sem limite de tempo', { color: 'salvia' }],
      ["sem marca d'água", { destacado: true }],
      ['O Sigo acompanha', { negrita: true }]
    ])
  }
}
