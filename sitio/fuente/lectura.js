// LA LECTURA DE LA PORTADA: que muestra la pantalla de Sigo en cada milisegundo. 27-09-2026,
// docs/el-sitio.md version 2, secciones 3 y 5.
//
// Corre EN EL PC, al armar el sitio -armar.mjs lo carga con Vite, que entiende TypeScript-,
// no en el navegador. Y corre el motor de la voz de la aplicacion, no una copia: el mismo
// modelo -src/lib/modelo.ts, crearModelo, con los parametros de fabrica PARAM: los de la 1.7,
// con la banda- adentro del mismo motor -src/lib/motorModelo.ts, crearMotorDelModelo-, con las
// palabras de src/lib/tokensGuion.ts, alimentado como lo alimenta useSeguidor.ts -los parciales
// con su texto y los FINAL con sus palabras y sus tiempos- y leido como lo lee el lazo de
// TeleprompterView.tsx -estadoEn(t).posicion-, cuadro por cuadro. Lo que sale es desde que
// palabra habria ido el destacado en la pantalla del telefono con esa voz.
// -sitio-motor-actual, 20-12-2026- Desde G6 -commit 517d236, 10-12-2026- la app tiene un solo
// motor, el modelo, y seguidor.ts y conduccion.ts ya no existen: el sitio no se armaba desde
// main y la portada seguia mostrando lo que hacia el motor viejo. Antes:
// // no en el navegador. Y corre la conduccion de la aplicacion, no una copia: el mismo
// // seguidor -src/lib/seguidor.ts-, el mismo avance -src/lib/avance.ts- y la misma conduccion
// // -src/lib/conduccion.ts-, en el mismo orden en que los llama la aplicacion -useSeguidor.ts
// // y el lazo de TeleprompterView.tsx-, cuadro por cuadro. Lo que sale es desde que palabra
// // habria ido el destacado en la pantalla del telefono con esa voz.
//
// NADA DE ESTO SE PUBLICA -Javier, 27-09-2026: "la pagina no debe incluir ni copiar la logica
// del motor"; todo JavaScript publicado se puede leer-. Lo que se publica es un JSON de
// numeros: el milisegundo y la palabra destacada, los tiempos de la voz de cada palabra -para
// la onda y los subtitulos-, y los subtitulos ya cortados. La pagina solo los dibuja. El
// renglon NO se decide aca: depende del ancho de la pantalla, y lo mide la pagina.
//
// DE DONDE SALEN LOS TIEMPOS. El texto del telefono es el de docs/el-sitio.md seccion 5, con
// sus formatos, y ninguna toma del corpus lo lee. Asi que la VOZ es estimada, como dice esa
// seccion: 150 palabras por minuto, cada palabra un poco mas larga o mas corta segun sus
// letras, y pausas en las comas, en los puntos y entre parrafos. Mas UNA pausa de pensar, a
// proposito, despues de "Si me detengo a pensar,": es la que muestra la escena E2. Con esa
// voz se escribe un registro con el mismo formato que deja una toma -lineas 'palabras
// FINAL'- y de ahi en adelante todo es lo de la aplicacion: los parciales como los entrega
// Vosk, con la demora medida del reconocedor, el motor de la voz y los subtitulos.
// -sitio-motor-actual, 20-12-2026- el motor de la voz -el modelo- en lugar del seguidor y el
// avance viejos, que salieron en G6. Antes: «... con la demora medida del reconocedor, el
// seguidor, el avance y los subtitulos.»
//
// DOS IDIOMAS -27-09-2026-: el guion, la pausa de pensar y la toma de cada idioma vienen de
// sitio/fuente/textos/<idioma>.js, en "lectura". armar.mjs llama a armarLectura una vez por
// idioma. En ingles la voz tambien es estimada, al mismo ritmo.
//
// -portugues-sitio, 2026-10-24- TRES IDIOMAS, Y CADA LECTURA CON EL IDIOMA DE SU GUION. armar.mjs pasa
// idioma -'es', 'en' o 'pt'- y aca va a tokenizarGuion y a crearSeguidor, que lo aceptan desde el #149,
// como hace la aplicacion con el idioma de cada guion. El registro de la voz estimada lleva «# idioma:»,
// como el que escribe App.tsx, para que armarSubtitulos use las palabras que atan en portugues. En
// espanol y en ingles la lectura tiene que salir identica a la de antes: se comparo el JSON publicado.
// -sitio-motor-actual, 20-12-2026- el idioma va ahora a tokenizarGuion -tokensGuion.ts- y a crearModelo,
// como en useSeguidor.ts; crearSeguidor ya no existe. Lo de arriba, «aca va a tokenizarGuion y a
// crearSeguidor», queda como historia.
//
// LA LECTURA DEFINITIVA -la grabacion real de cada idioma: en espanol la hara Javier, en ingles
// una traductora-. Como se cambia:
//   1. Grabar en Sigo una toma leyendo el guion de textos/<idioma>.js, tal cual -con la camara
//      encendida, para que la app deje el registro <id>.motor.txt de la toma-.
//   2. Copiar ese registro al repositorio -por ejemplo sitio/fuente/tomas/en.motor.txt- y poner
//      su ruta en textos/<idioma>.js, lectura.toma.
//   3. node sitio/armar.mjs. Los tiempos de la voz salen del registro -sus 'palabras FINAL'-, y
//      si trae lo que entrego el reconocedor -'oyo'-, se usa tal cual. La pausa de pensar de
//      E2 es la que haga la persona despues de lectura.pausaDespuesDe: si no hace una, la
//      comparacion no tiene que mostrar, y conviene pedirle que la haga.
// Si el guion del registro no es el de textos/<idioma>.js, el armado se para: los formatos se
// dibujan sobre ese texto.

import fs from 'node:fs'
import { leerCorpus } from '../../src/lib/repetidor'
// -sitio-motor-actual, 20-12-2026- EL MOTOR DE HOY. G6 -commit 517d236- borro seguidor.ts y
// conduccion.ts y dejo en avance.ts solo los tipos: tokenizarGuion vive en tokensGuion.ts y el
// motor es el modelo adentro de crearMotorDelModelo, como en useSeguidor.ts. Antes:
// import { tokenizarGuion, crearSeguidor } from '../../src/lib/seguidor'
// import { crearMotorDeAvance } from '../../src/lib/avance'
// import { procesarFinal, procesarParcial } from '../../src/lib/conduccion'
import { tokenizarGuion } from '../../src/lib/tokensGuion'
import { crearModelo } from '../../src/lib/modelo'
import { crearMotorDelModelo } from '../../src/lib/motorModelo'
import { palabrasDelDestacado } from '../../src/lib/destacado'
// -web-1.9, 25-12-2026- conDestacadas: la palabra clave de Editorial. Antes: import { armarSubtitulos } from ...
import { armarSubtitulos, conDestacadas } from '../../src/lib/subtitulos'

// EL TEXTO DEL TELEFONO -el guion, cuantos parrafos se leen, la pausa de pensar y la toma-
// esta en sitio/fuente/textos/<idioma>.js, "lectura". Los formatos son los del editor
// -src/datos/modelo.ts, COLORES_TRAMO y DESTACADO-: **negrita**, {ambar}...{/}, {celeste}...{/},
// {salvia}...{/} -el verde- y ==destacado==.

// La pantalla con que se dibuja: letra 26 -mas grande que la de todos los dias, porque el
// telefono de la pagina se ve chico en un telefono de verdad-, columna completa con 5% de
// margen, "donde lees" arriba. Son ajustes que la aplicacion tiene.
export const PANTALLA = { letra: 26, tipo: 'serif', angosta: false, margen: 5, anclaje: 'arriba', fondo: '#151312' }
// El ancho del telefono dibujado, en px de CSS -estilo.css, .pantalla-lectura-.
export const ANCHO_PANTALLA = 360

// ---- la voz estimada ----
const MS_POR_PALABRA = 60000 / 150
const PAUSA_COMA_MS = 260
const PAUSA_PUNTO_MS = 620
const PAUSA_PARRAFO_MS = 1100
// Lo que dura la pausa de pensar de E2 -la palabra despues de la cual va esta en textos/-.
export const PAUSA_PENSAR_MS = 2800
// Cuanto despues de la ultima palabra cierra Vosk la frase: con una pausa de este largo.
const CIERRE_FRASE_MS = 600
// Demora del reconocedor para armar los parciales -src/lib/compensacion.ts: "esa palabra
// llega 0,35 s despues de dicha: en el telefono de Javier"-.
export const DEMORA_PARCIAL_MS = 350

// El lazo de la aplicacion corre a unos 60 cuadros por segundo -requestAnimationFrame-.
const PASO_MS = 16

// ---------- el texto y sus formatos ----------

// Saca las marcas y devuelve el texto plano con sus tramos -desde, hasta, formato-.
function leerFormatos(parrafos) {
  const tramos = []
  const lineas = []
  let base = 0
  for (const p of parrafos) {
    let plano = ''
    let i = 0
    const abiertos = {}
    while (i < p.length) {
      if (p.startsWith('**', i)) {
        abrirOCerrar('negrita')
        i += 2
      } else if (p.startsWith('==', i)) {
        abrirOCerrar('destacado')
        i += 2
      } else if (p.startsWith('{/}', i)) {
        const color = Object.keys(abiertos).find((k) => k !== 'negrita' && k !== 'destacado')
        if (!color) throw new Error(`GUION: "{/}" sin color abierto en "${p}".`)
        abrirOCerrar(color)
        i += 3
      } else if (p[i] === '{') {
        const fin = p.indexOf('}', i)
        const color = p.slice(i + 1, fin)
        if (!['ambar', 'celeste', 'salvia'].includes(color)) throw new Error(`GUION: color "${color}" no es de la aplicacion.`)
        abrirOCerrar(color)
        i = fin + 1
      } else {
        plano += p[i]
        i++
      }
    }
    if (Object.keys(abiertos).length) throw new Error(`GUION: quedo abierto ${Object.keys(abiertos).join(', ')}.`)
    lineas.push(plano)
    base += plano.length + 1

    function abrirOCerrar(formato) {
      const aqui = base + plano.length
      if (formato in abiertos) {
        tramos.push({ desde: abiertos[formato], hasta: aqui, formato })
        delete abiertos[formato]
      } else {
        abiertos[formato] = aqui
      }
    }
  }
  return { texto: lineas.join('\n'), tramos }
}

// ---------- el registro de la voz estimada ----------

// -portugues-sitio, 2026-10-24- En portugues la regla de abajo borraba ã, õ, ç, â, ê y ô: «não» quedaba «no» en
// el registro, y el seguidor -que con 'pt' deja «nao», seguidor.ts, normalizar- no la reconocia. Con 'pt' se
// separa primero la letra de su tilde -NFD- y se borra solo la tilde, como en seguidor.ts. Con 'es' y 'en',
// exactamente como antes. Antes:
// const normalizar = (s) => s.toLowerCase().replace(/[^a-z0-9áéíóúñü]/gi, '')
const normalizar = (s, idioma) => (idioma === 'pt' ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s).toLowerCase().replace(/[^a-z0-9áéíóúñü]/gi, '')

// -portugues-sitio, 2026-10-24- Recibe el idioma del guion: para normalizar y para la linea «# idioma:». Antes:
// function registroEstimado(texto, tokens, pausaDespuesDe) {
//   const letras = tokens.map((t) => normalizar(texto.substring(t.desdeChar, t.hastaChar)).length || 1)
function registroEstimado(texto, tokens, pausaDespuesDe, idioma) {
  const letras = tokens.map((t) => normalizar(texto.substring(t.desdeChar, t.hastaChar), idioma).length || 1)
  const media = letras.reduce((s, x) => s + x, 0) / letras.length
  const voz = []
  let t = 400
  tokens.forEach((tok, k) => {
    const dur = MS_POR_PALABRA * (0.45 + (0.55 * letras[k]) / media)
    voz.push([Math.round(t), Math.round(t + dur * 0.86)])
    t += dur
    const crudo = texto.substring(tok.desdeChar, tok.hastaChar)
    const siguiente = tokens[k + 1]
    if (crudo === pausaDespuesDe) t += PAUSA_PENSAR_MS
    else if (siguiente && siguiente.linea !== tok.linea) t += PAUSA_PARRAFO_MS
    else if (/[.?!]$/.test(crudo)) t += PAUSA_PUNTO_MS
    else if (/[,;:]$/.test(crudo)) t += PAUSA_COMA_MS
  })
  // Frases como las cierra Vosk: donde la voz calla mas de medio segundo.
  const lineas = []
  let frase = []
  tokens.forEach((tok, k) => {
    frase.push(k)
    const silencio = k + 1 < tokens.length ? voz[k + 1][0] - voz[k][1] : Infinity
    if (silencio > 500) {
      // -portugues-sitio, 2026-10-24- Con el idioma. Antes: ...${normalizar(texto.substring(tokens[j].desdeChar, tokens[j].hastaChar))}@...
      const palabras = frase.map((j) => `${normalizar(texto.substring(tokens[j].desdeChar, tokens[j].hastaChar), idioma)}@${voz[j][0]}-${voz[j][1]}`)
      lineas.push(`${voz[k][1] + CIERRE_FRASE_MS}\tpalabras\tFINAL: ${palabras.join(' ')}`)
      frase = []
    }
  })
  const registro = [
    '# REGISTRO DEL MOTOR DE UNA TOMA',
    '# toma: voz estimada de la pagina -sitio/fuente/lectura.js-',
    '# motor de voz: estimado',
    // -portugues-sitio, 2026-10-24- El idioma del guion, como lo escribe App.tsx: armarSubtitulos lo lee para
    // saber que palabras atan -subtitulos.ts, idiomaDelRegistro-. Antes no habia esta linea.
    `# idioma: ${idioma}`,
    `# letra: ${PANTALLA.letra} px, ${PANTALLA.tipo}`,
    `# columna: completa, margen ${PANTALLA.margen}%`,
    `# donde lees: ${PANTALLA.anclaje}`,
    '# ---------- GUION, TAL CUAL SE LEYO ----------',
    ...texto.split('\n').map((l) => `# | ${l}`),
    '# ---------------------------------------------',
    '',
    'ms\ttipo\tdetalle',
    ...lineas
  ].join('\n')
  return { registro, voz }
}

// ---------- lo que recibio la aplicacion ----------

function leerPalabras(registro) {
  const frases = []
  for (const linea of registro.split(/\r?\n/)) {
    if (linea.startsWith('#')) continue
    const c = linea.split('\t')
    if (c.length < 3 || c[1] !== 'palabras' || !c[2].startsWith('FINAL')) continue
    const palabras = [...c[2].matchAll(/(\S+)@(-?\d+)-(-?\d+)/g)].map((m) => ({ w: m[1], desde: +m[2], hasta: +m[3] }))
    if (palabras.length) frases.push({ ms: +c[0], palabras })
  }
  return frases
}

// { ms, final, texto } en orden. Si el registro trae lo que entrego el reconocedor -'oyo'-,
// se usa tal cual; si no, se arman los parciales palabra por palabra.
// -sitio-motor-actual, 20-12-2026- UN FINAL LLEVA SUS PALABRAS CON TIEMPOS: el modelo las recibe
// asi -oirFinal, { w, ini, fin }-, como se las da useSeguidor.ts con lo que entrega Vosk. Salen
// de las lineas 'palabras FINAL' del registro -leerPalabras-. Con 'oyo', el FINAL toma las
// palabras de la linea 'palabras FINAL' de hasta 300 ms de distancia, como scripts/ilusion.ts;
// si no hay, van sin tiempos -NaN-, como en useSeguidor.ts cuando el motor no los da, y el
// modelo usa la hora de llegada. Antes, los eventos eran solo { ms, final, texto }:
//   if (oyo.length) return oyo.map((e) => ({ ms: e.ms, final: e.final, texto: e.texto }))
//   ...
//   eventos.push({ ms: f.ms, final: true, texto: f.palabras.map((x) => x.w).join(' ') })
const comoOidas = (palabras) => palabras.map((p) => ({ w: p.w, ini: p.desde, fin: p.hasta }))
function eventosDelReconocedor(registro, corpus) {
  const oyo = corpus.eventos.filter((e) => e.tipo === 'oyo')
  const frases = leerPalabras(registro)
  if (oyo.length) {
    return oyo.map((e) => {
      if (!e.final) return { ms: e.ms, final: false, texto: e.texto }
      const f = frases.find((x) => Math.abs(x.ms - e.ms) <= 300)
      const palabras = f ? comoOidas(f.palabras) : e.texto.split(/\s+/).filter(Boolean).map((w) => ({ w, ini: NaN, fin: NaN }))
      return { ms: e.ms, final: true, texto: e.texto, palabras }
    })
  }
  if (!frases.length) throw new Error('El registro no trae lineas "oyo" ni "palabras FINAL": no hay tiempos.')
  const eventos = []
  for (const f of frases) {
    f.palabras.forEach((p, k) => {
      // Un parcial nunca llega despues de la frase cerrada que lo contiene.
      const ms = Math.min(f.ms, p.hasta + DEMORA_PARCIAL_MS)
      eventos.push({ ms, final: false, texto: f.palabras.slice(0, k + 1).map((x) => x.w).join(' ') })
    })
    eventos.push({ ms: f.ms, final: true, texto: f.palabras.map((x) => x.w).join(' '), palabras: comoOidas(f.palabras) })
  }
  return eventos.sort((a, b) => a.ms - b.ms || (a.final ? 1 : 0) - (b.final ? 1 : 0))
}

// ---------- el HTML del guion ----------

function escaparHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

// Como TeleprompterView.tsx: una linea por renglon del guion, cada palabra en un
// <span data-token="N"> con el numero de tokenizarGuion. Los formatos van como clases -la
// pagina los pinta en la escena E3-. El espacio entre dos palabras destacadas tambien se
// destaca, como en el editor: el amarillo es una sola franja.
function htmlDelGuion(texto, tokens, tramos) {
  // Una palabra toma el formato si se cruza con el tramo: "**importante**." pone la negrita en
  // "importante." entero, que es lo que es una palabra para el seguidor. Un espacio, solo si
  // queda adentro.
  const formatosDe = (desde, hasta) => tramos.filter((tr) => tr.desde < hasta && tr.hasta > desde).map((tr) => `f-${tr.formato}`)
  const formatosDelEspacio = (desde, hasta) => tramos.filter((tr) => desde >= tr.desde && hasta <= tr.hasta).map((tr) => `f-${tr.formato}`)
  const lineas = texto.split('\n')
  let offset = 0
  const partes = []
  lineas.forEach((linea, l) => {
    const propios = tokens.filter((t) => t.linea === l)
    let html = ''
    let cursor = offset
    for (const t of propios) {
      const entre = texto.substring(cursor, t.desdeChar)
      if (entre) {
        const f = cursor > offset ? formatosDelEspacio(cursor, t.desdeChar).filter((x) => x === 'f-destacado') : []
        html += f.length ? `<span class="${f.join(' ')}">${escaparHtml(entre)}</span>` : escaparHtml(entre)
      }
      const f = formatosDe(t.desdeChar, t.hastaChar)
      html += `<span data-token="${t.tokenAbsoluto}"${f.length ? ` class="${f.join(' ')}"` : ''}>${escaparHtml(texto.substring(t.desdeChar, t.hastaChar))}</span>`
      cursor = t.hastaChar
    }
    html += escaparHtml(texto.substring(cursor, offset + linea.length))
    partes.push(`<div class="line">${html}</div>`)
    offset += linea.length + 1
  })
  return partes.join('')
}

// ---------- todo junto ----------

// -portugues-sitio, 2026-10-24- Recibe el idioma del guion -armar.mjs, t.idioma-. Antes:
// export function armarLectura(raiz, { guion, parrafosLeidos, pausaDespuesDe, toma }) {
//   ...
//   const tokens = tokenizarGuion(texto)
export function armarLectura(raiz, { guion, parrafosLeidos, pausaDespuesDe, toma }, idioma) {
  if (!['es', 'en', 'pt'].includes(idioma)) throw new Error(`armarLectura: idioma "${idioma}" no es es, en ni pt.`)
  const TOMA = toma
  const { texto, tramos } = leerFormatos(guion)
  const tokens = tokenizarGuion(texto, idioma)

  let registro
  let voz
  if (TOMA) {
    registro = fs.readFileSync(`${raiz}/${TOMA}`, 'utf8')
    if (leerCorpus(registro).guion.trim() !== texto.trim()) {
      throw new Error(`${TOMA}: su guion no es el de textos/, lectura.guion. Los formatos se dibujan sobre ese texto.`)
    }
    // La voz de la toma, palabra por palabra, para la onda y los subtitulos.
    const subs = armarSubtitulos(registro).flatMap((s) => s.renglones.flat())
    voz = subs.map((w) => [Math.round(w.desdeMs), Math.round(w.hastaMs)])
  } else {
    const leidos = tokens.filter((t) => t.linea < parrafosLeidos)
    // -portugues-sitio, 2026-10-24- Con el idioma. Antes: ;({ registro, voz } = registroEstimado(texto, leidos, pausaDespuesDe))
    ;({ registro, voz } = registroEstimado(texto, leidos, pausaDespuesDe, idioma))
  }

  const corpus = leerCorpus(registro)
  const eventos = eventosDelReconocedor(registro, corpus)
  const hasta = Math.max(...voz.map((v) => v[1])) + 900

  // -sitio-motor-actual, 20-12-2026- COMO useSeguidor.ts HOY: el modelo con el guion y su idioma,
  // inicio 0 -los tiempos del registro ya estan en el reloj de la lectura- y los parametros de
  // fabrica -PARAM, los de la 1.7 con la banda: no se pasan otros-, adentro del motor de la voz.
  // Los limites de linea y de bloque eran del motor de avance viejo -su correa y sus frenos- y
  // salieron con el en G6. Antes:
  //   // Como useSeguidor.ts: limites de linea y de bloque, el motor de avance y el seguidor.
  //   const limitesLinea = new Map()
  //   const limitesBloque = new Map()
  //   tokens.forEach((t, i) => { limitesLinea.set(`${t.bloque}-${t.linea}`, i); limitesBloque.set(t.bloque, i) })
  //   const limitesDeLinea = [...limitesLinea.values()].sort((a, b) => a - b)
  //   const limitesDeBloque = [...limitesBloque.values()].sort((a, b) => a - b)
  //   const motor = crearMotorDeAvance(undefined, limitesDeLinea, limitesDeBloque)
  //   // -portugues-sitio, 2026-10-24- Con el idioma del guion, como useSeguidor.ts. Antes: const seguidor = crearSeguidor(tokens)
  //   const seguidor = crearSeguidor(tokens, { idioma })
  //   const conduccion = { seguidor, motor, tokens, limitesDeLinea }
  // LO QUE NO LLEGA AL MOTOR, A PROPOSITO: el volumen -oirVolumen- y lo que se ve -verRango-. La voz
  // estimada no tiene volumen -en la app lo publica MotorNativo-, y el renglon lo mide la pagina, no
  // este armado. Sin volumen el modelo no se adelanta por la voz; sin lo que se ve, la banda llega a
  // BANDA_ADELANTE -modelo.ts-. Es lo mismo que pasa en la app con MotorVosk web y MotorFake.
  const motor = crearMotorDelModelo(crearModelo(texto, 0, undefined, idioma))

  // CUANTAS PALABRAS DESTACA: palabrasDelDestacado de la aplicacion, con las palabras por
  // renglon estimadas -la columna, el 90% de ANCHO_PANTALLA menos el margen, sobre media letra
  // por caracter, y el largo medio de las palabras-. La regla va de 4 a 6.
  const anchoColumnaPx = ANCHO_PANTALLA * (1 - (2 * PANTALLA.margen) / 100) * 0.9
  const letrasPorPalabra = tokens.reduce((s, t) => s + (t.hastaChar - t.desdeChar) + 1, 0) / tokens.length
  const palabrasPorRenglon = anchoColumnaPx / (PANTALLA.letra * 0.5) / letrasPorPalabra
  const n = palabrasDelDestacado(palabrasPorRenglon)

  const cuadros = []
  let i = 0
  let ubicados = 0
  let recibidos = 0
  let previo = -1
  for (let t = 0; t <= hasta; t += PASO_MS) {
    while (i < eventos.length && eventos[i].ms <= t) {
      const e = eventos[i++]
      recibidos++
      // -sitio-motor-actual, 20-12-2026- Al motor de la voz, como useSeguidor.ts: el parcial con su
      // texto y el FINAL con sus palabras y sus tiempos, cada uno con la hora en que llego -alla,
      // performance.now() al recibirlo-. «Ubicada» es una entrega con que subio la ultima palabra
      // dicha del modelo -tokenDicho-, que es el calce que anota motorModelo.ts. Un FINAL repite las
      // palabras de sus parciales, asi que casi nunca sube: el umbral de abajo, la mitad, lo aguanta.
      // Antes:
      //   if (e.final ? procesarFinal(conduccion, e.texto, t) : procesarParcial(conduccion, e.texto, t)) ubicados++
      const antes = motor.modelo.tokenDicho()
      if (e.final) motor.oirFinal(e.palabras, e.ms)
      else motor.oirParcial(e.texto, e.ms)
      const despues = motor.modelo.tokenDicho()
      if (despues !== null && (antes === null || despues > antes)) ubicados++
    }
    // Como el lazo de TeleprompterView.tsx: el destacado va desde la posicion del motor.
    const destacado = Math.max(0, Math.floor(motor.estadoEn(t).posicion))
    if (destacado !== previo) {
      cuadros.push([t, destacado])
      previo = destacado
    }
  }

  // NADA FALLA EN SILENCIO.
  // -sitio-motor-actual, 20-12-2026- «El motor», no «el seguidor», que ya no existe. Antes:
  //   throw new Error(`El seguidor ubico ${ubicados} de ${recibidos} entregas del reconocedor: la pantalla no avanzaria.`)
  if (recibidos === 0 || ubicados / recibidos < 0.5) {
    throw new Error(`El motor de la voz ubico ${ubicados} de ${recibidos} entregas del reconocedor: la pantalla no avanzaria.`)
  }
  const ultimo = cuadros[cuadros.length - 1][1]
  if (ultimo < voz.length - 3) {
    throw new Error(`El destacado termina en la palabra ${ultimo} y la voz llega a la ${voz.length - 1}: el motor no llego al final de la lectura.`)
  }

  // Los subtitulos de la toma, cortados como los corta la aplicacion. Se publican ya cortados:
  // [desde, hasta, [[ [texto, desde, hasta], ... ], ...]].
  // -web-1.9, 25-12-2026- La palabra clave la elige la aplicacion -conDestacadas- y va marcada con un 1 al final
  // de su lista: la pagina no repite esa regla. Va en la palabra y no en el subtitulo para que el subtitulo
  // siga siendo [desde, hasta, renglones], que es lo que comprueba lecturaSitio.test.ts.
  // Antes: armarSubtitulos(registro).map(...), y cada palabra [texto, desde, hasta].
  const subtitulos = conDestacadas(armarSubtitulos(registro), registro).map((s) => {
    let k = 0
    return [
      Math.round(s.desdeMs), Math.round(s.hastaMs),
      s.renglones.map((r) => r.map((w) => [w.texto, Math.round(w.desdeMs), Math.round(w.hastaMs), ...(k++ === s.destacada ? [1] : [])]))
    ]
  })

  const pausa = (() => {
    const k = tokens.findIndex((t) => texto.substring(t.desdeChar, t.hastaChar) === pausaDespuesDe)
    return k >= 0 && k + 1 < voz.length ? [voz[k][1], voz[k + 1][0], k] : null
  })()
  // NADA FALLA EN SILENCIO: sin la pausa de pensar, la escena E2 no tiene que mostrar.
  if (!pausa) throw new Error(`lectura.pausaDespuesDe "${pausaDespuesDe}" no esta en el guion, o es su ultima palabra leida: E2 se queda sin pausa.`)

  return {
    html: htmlDelGuion(texto, tokens, tramos),
    pantalla: PANTALLA,
    datos: { hastaMs: hasta, palabrasDestacadas: n, cuadros, voz, subtitulos, pausa },
    resumen: `${TOMA || 'voz estimada'}: ${tokens.length} palabras, ${(hasta / 1000).toFixed(1)} s; ${recibidos} entregas del reconocedor, ${ubicados} ubicadas; ${n} palabras destacadas; ${cuadros.length} cambios del destacado; ${subtitulos.length} subtitulos; pausa de pensar ${pausa ? `${pausa[0]}-${pausa[1]} ms` : 'no encontrada'}.`
  }
}
