// «¿TE AYUDO A EMPEZAR?» -te-ayudo-a-empezar, 21-12-2026-. El 44 % de quienes instalan Sigo no llega a leer nada, y
// una hoja en blanco no ayuda. La persona elige una idea, responde cuatro preguntas cortas y queda con su guion
// escrito, con formato, listo para leer. Sin inteligencia artificial y sin internet: es armar frases.
//
// Aquí está solo la lógica, pura para probarla sin montar nada: la limpieza de cada respuesta, el armado del guion
// con sus tramos y la duración del mensaje final. Los textos están en textos/ayudaEmpezar.ts. La pantalla es
// components/AyudaEmpezar.tsx.
//
// Sigue la referencia que Javier dejó probada -referencia-textos-y-armado.js, 21-12-2026-: el mismo comportamiento,
// escrito de nuevo y con los tramos calculados frase por frase, no copiado.
import { IdiomaApp, idiomaApp } from './idioma'
import type { Guion, TramoFormato } from '../datos/modelo'
import { duracionAproximada, duracionDeLectura, guionNuevo, segundosDeLectura } from '../datos/modelo'
import { HOLA_SIN_NOMBRE, IdIdea, IDEAS, TEXTOS_IDEAS } from '../textos/ayudaEmpezar'

export type { IdIdea } from '../textos/ayudaEmpezar'
export { IDEAS } from '../textos/ayudaEmpezar'

// EL FORMATO DE CADA GUION -encargo, 2.3-. Igual en los tres idiomas. 'respuesta': el tramo cae sobre lo que
// escribió la persona. 'frase': sobre la frase entera, sin el punto final -«Lo mejor: dura cuarenta horas»-.
type FormatoHueco = { formato: Omit<TramoFormato, 'desde' | 'hasta'>; sobre: 'respuesta' | 'frase' }
export const FORMATO_IDEAS: Record<IdIdea, Partial<Record<number, FormatoHueco>>> = {
  presentarme: {
    0: { formato: { negrita: true }, sobre: 'respuesta' },
    1: { formato: { color: 'ambar' }, sobre: 'respuesta' },
    2: { formato: { destacado: true }, sobre: 'respuesta' }
  },
  producto: {
    0: { formato: { negrita: true }, sobre: 'respuesta' },
    1: { formato: { color: 'celeste' }, sobre: 'respuesta' },
    3: { formato: { destacado: true }, sobre: 'frase' }
  },
  clase: {
    0: { formato: { negrita: true }, sobre: 'respuesta' },
    1: { formato: { color: 'ambar' }, sobre: 'respuesta' },
    3: { formato: { destacado: true }, sobre: 'frase' }
  },
  historia: {
    0: { formato: { negrita: true }, sobre: 'respuesta' },
    2: { formato: { color: 'celeste' }, sobre: 'respuesta' },
    3: { formato: { destacado: true }, sobre: 'respuesta' }
  }
}

// OTRAS FORMAS DE DECIR EL COMIENZO DEL NOMBRE -encargo, 2.4-. Se quitan como el comienzo repetido.
const OTROS_COMIENZOS_NOMBRE: Record<IdiomaApp, string[]> = {
  es: ['me llamo', 'mi nombre es', 'yo soy'],
  en: ['i am', 'im', 'my name is'],
  pt: ['sou', 'me chamo', 'meu nome é', 'eu me chamo']
}

// UNA RESPUESTA QUE YA ES LA FRASE ENTERA la reemplaza: «Soy abogada» no puede quedar detrás de «Me dedico a».
// Por idea y hueco, como en la referencia.
const RESPUESTA_ENTERA: Record<IdiomaApp, Partial<Record<string, RegExp>>> = {
  es: { 'presentarme:1': /^(yo )?soy /i },
  en: { 'presentarme:1': /^(i|i'm|im|i am) /i, 'presentarme:3': /^i /i },
  pt: { 'presentarme:1': /^(eu )?sou /i }
}

// Apóstrofos curvos y tildes sueltas pasan a ': «I’m Ana» es «I'm Ana».
function apostrofoRecto(s: string): string {
  return s.replace(/[\u2018\u2019\u00b4`]/g, "'")
}

// Espacios de más afuera y adentro, apóstrofo recto, y sin el punto final -ni espacios- del final.
function normalizarRespuesta(r: string): string {
  return apostrofoRecto(r.trim().replace(/\s+/g, ' ')).replace(/[.\s]+$/, '')
}

function escaparRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// LA LIMPIEZA -encargo, 2.4-. El campo no muestra el comienzo de la frase, así que habrá quien lo escriba de nuevo.
// Quita el comienzo repetido, entero o sus últimas palabras, sin mirar mayúsculas y aunque falte o sobre un espacio
// dentro de él -«mededico a vender»-. Entre el comienzo y la respuesta tiene que haber un corte: «Soyla» es un
// nombre. Si la frase termina en dos puntos, una sola palabra no basta: en «empezó así: así soy yo» no se quita
// nada. antes: lo que va antes del hueco en la frase, como «Hola, soy ».
export function limpiarRespuesta(antes: string, respuesta: string, idioma: IdiomaApp, idea?: IdIdea, hueco?: number): string {
  const r = normalizarRespuesta(respuesta)
  const palabras = apostrofoRecto(antes).trim().split(/\s+/).filter(Boolean).map((p) => p.replace(/[,:;¡!¿?]/g, ''))
  const terminaEnDosPuntos = /:\s*$/.test(antes)
  const candidatos: string[][] = []
  for (let n = 0; n < palabras.length - (terminaEnDosPuntos ? 1 : 0); n++) candidatos.push(palabras.slice(n))
  if (idea === 'presentarme' && hueco === 0) {
    for (const o of OTROS_COMIENZOS_NOMBRE[idioma]) candidatos.push(o.split(' '))
  }
  // El más largo primero: «Hola, soy» antes que «soy».
  candidatos.sort((a, b) => b.join('').length - a.join('').length)
  for (const c of candidatos) {
    if (c.length === 0 || c.join('') === '') continue
    const patron = new RegExp('^[¡¿]?' + c.map(escaparRegex).join('[\\s,]*') + '(?:\\s*[:,]\\s*|\\s+)(?=\\S)', 'i')
    const m = r.match(patron)
    if (m) return r.slice(m[0].length)
  }
  return r
}

// LAS CONTRACCIONES DEL ESPAÑOL: «a el» y «a al» quedan en «al»; «de el» y «de del», en «del».
function contraer(s: string): string {
  return s
    .replace(/\ba al /g, 'al ')
    .replace(/\bde del /g, 'del ')
    .replace(/\ba el (?=[a-zñáéíóú])/g, 'al ')
    .replace(/\bde el (?=[a-zñáéíóú])/g, 'del ')
}

export type GuionArmado = {
  texto: string
  tramos: TramoFormato[]
  // Dónde quedó cada respuesta en el texto, por hueco: la hoja lo usa para pintar el hueco que se está llenando.
  // Un hueco saltado o sin respuesta no está.
  huecos: Partial<Record<number, { desde: number; hasta: number }>>
  // Los tramos de cada hueco: la hoja pinta el formato de una respuesta solo cuando ya se confirmó.
  tramosPorHueco: Partial<Record<number, TramoFormato[]>>
}

type Pieza = { texto: string; parrafo: boolean; tramos: TramoFormato[]; hueco?: { k: number; desde: number; hasta: number } }

// Una frase con su hueco ya lleno. null si la respuesta está vacía: saltar una pregunta quita la frase entera.
function armarFrase(plantilla: string, idea: IdIdea, k: number, respuesta: string, idioma: IdiomaApp): Omit<Pieza, 'parrafo'> | null {
  const i = plantilla.indexOf('{' + k + '}')
  const antes = plantilla.slice(0, i)
  const despues = plantilla.slice(i + 3)
  const r = normalizarRespuesta(respuesta)
  if (!r) return null
  const formato = FORMATO_IDEAS[idea][k]
  // La respuesta que ya es la frase entera la reemplaza, con mayúscula y su punto.
  const entera = RESPUESTA_ENTERA[idioma][idea + ':' + k]
  if (entera && entera.test(r)) {
    const cuerpo = r[0].toUpperCase() + r.slice(1)
    const punto = /[?!…]$/.test(cuerpo) ? '' : '.'
    const cola = / $/.test(plantilla) ? ' ' : ''
    const tramos = formato ? [{ desde: 0, hasta: cuerpo.length, ...formato.formato }] : []
    return { texto: cuerpo + punto + cola, tramos, hueco: { k, desde: 0, hasta: cuerpo.length } }
  }
  let respuestaLimpia = limpiarRespuesta(antes, r, idioma, idea, k)
  let prefijo = antes
  if (idioma === 'es') {
    // Las contracciones en la frase entera: pueden cruzar el borde -«Me dedico a» + «al diseño»-.
    const unida = contraer(prefijo + respuestaLimpia)
    respuestaLimpia = contraer(respuestaLimpia)
    prefijo = unida.slice(0, unida.length - respuestaLimpia.length)
  }
  // Tras «?», «!» o «…» no va el punto de la plantilla.
  const cola = /[?!…]$/.test(respuestaLimpia) ? despues.replace(/^\./, '') : despues
  const texto = prefijo + respuestaLimpia + cola
  // Si la contracción tomó la palabra del borde -«de el mar» es «del mar»-, el hueco empieza en esa palabra.
  let desde = prefijo.length
  while (desde > 0 && /[\p{L}]/u.test(texto[desde - 1])) desde--
  const hasta = prefijo.length + respuestaLimpia.length
  const tramos: TramoFormato[] = []
  if (formato) {
    // El punto final queda fuera del tramo.
    if (formato.sobre === 'frase') tramos.push({ desde: 0, hasta, ...formato.formato })
    else tramos.push({ desde, hasta, ...formato.formato })
  }
  return { texto, tramos, hueco: { k, desde, hasta } }
}

// EL ARMADO -encargo, 2.2 y 2.3-. respuestas: una por pregunta, vacía o undefined si se saltó o todavía no se
// responde. Si no hay ninguna respuesta, la hoja queda en blanco. Cada hueco es dueño de su frase: saltar una
// pregunta quita la frase entera. Sin el nombre, «Presentarme» empieza con «Hola.», como en la referencia.
export function armarGuion(idea: IdIdea, respuestas: Array<string | undefined>, idioma: IdiomaApp): GuionArmado {
  if (!respuestas.some((r) => r && normalizarRespuesta(r))) return { texto: '', tramos: [], huecos: {}, tramosPorHueco: {} }
  const piezas: Pieza[] = []
  for (const frase of TEXTOS_IDEAS[idioma][idea].frases) {
    const m = frase.texto.match(/\{(\d)\}/)
    if (!m) {
      piezas.push({ texto: frase.texto, parrafo: !!frase.parrafo, tramos: [] })
      continue
    }
    const k = Number(m[1])
    const armada = armarFrase(frase.texto, idea, k, respuestas[k] ?? '', idioma)
    if (armada) {
      piezas.push({ ...armada, parrafo: !!frase.parrafo })
    } else if (idea === 'presentarme' && k === 0) {
      piezas.push({ texto: HOLA_SIN_NOMBRE[idioma], parrafo: !!frase.parrafo, tramos: [] })
    }
    // Una frase saltada se va entera, con su corte de párrafo: lo que sigue se pega al párrafo anterior, como en
    // la referencia.
  }
  let texto = ''
  const tramos: TramoFormato[] = []
  const huecos: GuionArmado['huecos'] = {}
  const tramosPorHueco: GuionArmado['tramosPorHueco'] = {}
  for (const p of piezas) {
    if (p.parrafo && texto !== '') texto = texto.replace(/ +$/, '') + '\n'
    const base = texto.length
    texto += p.texto
    const corridos = p.tramos.map((tr) => ({ ...tr, desde: tr.desde + base, hasta: tr.hasta + base }))
    tramos.push(...corridos)
    if (p.hueco) {
      huecos[p.hueco.k] = { desde: p.hueco.desde + base, hasta: p.hueco.hasta + base }
      tramosPorHueco[p.hueco.k] = corridos
    }
  }
  texto = texto.replace(/\s+$/, '')
  return { texto, tramos, huecos, tramosPorHueco }
}

// La respuesta de cada pregunta ya contestada, tal como queda en la hoja -sin el comienzo repetido-. La pantalla la
// usa para volver a una pregunta con su respuesta.
export function preguntasDe(idea: IdIdea, idioma: IdiomaApp) {
  return TEXTOS_IDEAS[idioma][idea].preguntas
}

// LA DURACIÓN DEL MENSAJE FINAL -encargo, 2.5-. Solo para «Tu guion está listo · 12 s». Con menos de 60 segundos,
// los segundos -la misma cuenta que Leer muestra como «0:12»-; desde 60, «≈1 min», como el resto de la app. Sin
// fórmula nueva: segundosDeLectura y duracionAproximada de datos/modelo.ts. duracionDeLectura daría lo mismo bajo
// 60, pero desde 60 dice «1:05 min», y el encargo pide los minutos aproximados.
export function duracionMensajeListo(palabras: number): string {
  const segundos = segundosDeLectura(palabras)
  if (segundos < 60) return duracionDeLectura(palabras)
  return duracionAproximada(palabras)
}

// EL GUION DE LA AYUDA -encargo, 2.5 y 2.6-. Se crea con guionNuevo(idiomaApp()), porque el motor escucha en
// guion.idioma, y toma el lugar del guion vacío que estaba abierto -su id y su fecha de creación, para que siga siendo
// el mismo guion-. El título es el nombre de la idea, y plantilla recuerda la idea para toma_terminada. Con la hoja
// en blanco -se saltó todo- queda como un guion vacío cualquiera, sin título ni plantilla.
export function guionDeLaAyuda(base: Guion, idea: IdIdea, respuestas: Array<string | undefined>, idioma: IdiomaApp = idiomaApp()): Guion {
  const nuevo = guionNuevo(idioma)
  const { texto, tramos } = armarGuion(idea, respuestas, idioma)
  const bloque = { ...nuevo.bloques[0], id: base.bloques?.[0]?.id ?? nuevo.bloques[0].id, texto, tramos }
  const guion: Guion = { ...nuevo, id: base.id, creado: base.creado, archivado: base.archivado ?? false, bloques: [bloque] }
  if (texto !== '') {
    guion.titulo = TEXTOS_IDEAS[idioma][idea].titulo
    guion.plantilla = idea
  }
  return guion
}

// Las ideas, en el orden de las tarjetas.
export function ideasEnOrden(): IdIdea[] {
  return [...IDEAS]
}
