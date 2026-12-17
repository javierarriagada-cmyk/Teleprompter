import { REGEX_ACOTACION } from './acotaciones'

// LA TIRA «ASÍ TE SIGUE» -encargo «portada y editor», 16-12-2026, decisión de Javier-. La lógica de la tira de la
// portada de primera vez -TiraAsiTeSigue.tsx-: de qué frases sale y en qué palabra va el subrayado en cada paso. No
// escucha nada: es una muestra de cómo se mueve el texto al leer, no una lectura.
//
//   - Las frases salen del guion «Hola» en el idioma de la app -bloqueDeBienvenida, app/bienvenida.ts-, no de un
//     texto escrito aparte: si se retoca el Hola, la tira lo sigue.
//   - Se saltan las acotaciones -[...]-, como la lectura.
//   - Una frase de menos de PALABRAS_MINIMAS se junta con la siguiente: «Hola.» sola duraría menos de medio segundo
//     en el renglón vivo.
//   - El subrayado avanza una palabra por paso, a PALABRAS_POR_SEGUNDO. Al terminar una frase, el paso siguiente
//     es la primera palabra de la siguiente frase: ahí el texto sube un renglón.
//   - VUELTAS: da dos vueltas a las frases y se queda quieta en el último paso.

export const PALABRAS_POR_SEGUNDO = 2.5
export const MS_POR_PALABRA = 1000 / PALABRAS_POR_SEGUNDO
export const FRASES_DE_LA_TIRA = 4
export const VUELTAS = 2
const PALABRAS_MINIMAS = 3

export function frasesDeMuestra(texto: string, cuantas: number = FRASES_DE_LA_TIRA): string[] {
  const limpio = (texto || '').replace(new RegExp(REGEX_ACOTACION.source, REGEX_ACOTACION.flags), ' ')
  const sueltas = limpio
    .split(/\n+/)
    .flatMap((parrafo) => parrafo.split(/(?<=[.!?…])\s+/))
    .map((f) => f.replace(/\s+/g, ' ').trim())
    .filter((f) => f !== '')
  const frases: string[] = []
  let pendiente = ''
  for (const f of sueltas) {
    const junta = pendiente ? `${pendiente} ${f}` : f
    if (junta.split(' ').length < PALABRAS_MINIMAS) {
      pendiente = junta
      continue
    }
    frases.push(junta)
    pendiente = ''
    if (frases.length >= cuantas) break
  }
  if (pendiente && frases.length < cuantas) frases.push(pendiente)
  return frases
}

// LOS RENGLONES DE LA TIRA -16-12-2026-. Las frases del Hola son largas -diez a diecisiete palabras- y a 19 px en
// un teléfono caben unos treinta caracteres por renglón. Así que la tira no muestra una frase por renglón: parte
// cada frase en renglones de hasta CARACTERES_POR_RENGLON, como los partiría la lectura, y el texto sube un renglón
// al terminar cada uno. Un renglón nunca junta el final de una frase con el comienzo de la siguiente. Una palabra
// más larga que el máximo va sola en su renglón -el CSS la corta con «…» si no cabe-.
export const CARACTERES_POR_RENGLON = 26
// -16-12-2026, Javier- LOS RENGLONES SE MIDEN CON LA CAJA. Con 26 fijos, en el moto -caja de unos 320 de ancho- quedaba
// un hueco a la derecha y renglones colgando -«No tienes que memorizar ni»-. Ahora el componente mide el ancho del
// renglon y le cabe lo que cabe: ANCHO_LETRA_EM es el ancho medio de una letra en em, con margen para que la «…» del
// CSS no corte. 26 queda solo para cuando no hay medida -pruebas, primer cuadro-.
export const ANCHO_LETRA_EM = 0.52
export function caracteresParaAncho(anchoPx: number, letraPx: number = 19): number {
  if (!(anchoPx > 0) || !(letraPx > 0)) return CARACTERES_POR_RENGLON
  return Math.max(18, Math.min(44, Math.floor(anchoPx / (letraPx * ANCHO_LETRA_EM))))
}
export const RENGLONES_DE_LA_TIRA = 6

export function renglonesDeMuestra(
  texto: string,
  cuantos: number = RENGLONES_DE_LA_TIRA,
  maxCaracteres: number = CARACTERES_POR_RENGLON
): string[] {
  const renglones: string[] = []
  for (const frase of frasesDeMuestra(texto)) {
    let actual = ''
    for (const palabra of palabrasDe(frase)) {
      const junto = actual ? `${actual} ${palabra}` : palabra
      if (actual && junto.length > maxCaracteres) {
        renglones.push(actual)
        if (renglones.length >= cuantos) return renglones
        actual = palabra
      } else {
        actual = junto
      }
    }
    if (actual) {
      renglones.push(actual)
      if (renglones.length >= cuantos) return renglones
    }
  }
  return renglones
}

export function palabrasDe(frase: string): string[] {
  return frase.split(' ').filter(Boolean)
}

// Cuántos pasos tiene la tira entera: las palabras de todas las frases, por las vueltas.
export function pasosTotales(frases: readonly string[], vueltas: number = VUELTAS): number {
  return frases.reduce((n, f) => n + palabrasDe(f).length, 0) * vueltas
}

// En qué frase y en qué palabra va el subrayado en el paso dado. Pasado el último paso, se queda en el último.
export function posicionDelPaso(frases: readonly string[], paso: number, vueltas: number = VUELTAS): { frase: number; palabra: number } {
  const porVuelta = frases.reduce((n, f) => n + palabrasDe(f).length, 0)
  if (porVuelta === 0) return { frase: 0, palabra: 0 }
  const ultimo = porVuelta * vueltas - 1
  let resto = Math.max(0, Math.min(paso, ultimo)) % porVuelta
  for (let i = 0; i < frases.length; i++) {
    const n = palabrasDe(frases[i]).length
    if (resto < n) return { frase: i, palabra: resto }
    resto -= n
  }
  return { frase: frases.length - 1, palabra: 0 }
}

// LOS DOS RENGLONES DE LA TARJETA «CONTINUAR» -estetica general, 17-12-2026, encargo aprobado por Javier el 16-12-.
// La caja quieta de la portada muestra el comienzo del guion como se ve al leer: cada parrafo empieza renglon y las
// palabras se reparten hasta maxCaracteres -el que da caracteresParaAncho con el ancho medido de la caja-. Una palabra
// mas larga que el maximo va sola en su renglon y el CSS la corta con «…». Sin texto, ningun renglon: no hay caja.
export const RENGLONES_DEL_COMIENZO = 2

export function renglonesDelComienzo(
  comienzo: string,
  maxCaracteres: number = CARACTERES_POR_RENGLON,
  cuantos: number = RENGLONES_DEL_COMIENZO
): string[] {
  const renglones: string[] = []
  if (!(cuantos > 0)) return renglones
  for (const parrafo of (comienzo || '').split(/\n+/)) {
    let actual = ''
    for (const palabra of parrafo.split(/\s+/).filter(Boolean)) {
      const junto = actual ? `${actual} ${palabra}` : palabra
      if (actual && junto.length > maxCaracteres) {
        renglones.push(actual)
        if (renglones.length >= cuantos) return renglones
        actual = palabra
      } else {
        actual = junto
      }
    }
    if (actual) {
      renglones.push(actual)
      if (renglones.length >= cuantos) return renglones
    }
  }
  return renglones
}
