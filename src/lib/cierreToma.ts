// EL CIERRE AL TERMINAR LA TOMA -encargo «Sigo como las mejores», bloque 0, 21-12-2026, aprobado por Javier-.
//
// Por qué: en Firebase, del 05 al 19-12, el 92 % termina su primera toma y ahí termina la sesión. Hoy, al tocar
// Parar, no hay ningún cierre. Base: el estudio del cierre de la primera toma -20-12-, variante 2 «la tarjeta» y
// opción B de la oferta.
//
// Qué se ve:
//   - primera lectura terminada: la TARJETA, en el lugar del panel de antes de leer;
//   - primera grabación terminada: la FRANJA en el visor de la toma, con Guardar como botón lleno;
//   - tomas siguientes: la LÍNEA en lectura -«✓ Leíste 1:05 · Sigo te siguió 121 palabras»- y, en grabación, la
//     duración y las palabras junto al nombre del guion en el visor.
//
// «PRIMERA» ES POR TIPO y cada una sale UNA vez, con su propia marca. Y nunca le sale a quien ya usó Sigo: además de
// no tener su marca, no puede haber ninguna señal de uso previo -huboTomaGuardada de portadaPrimeraVez.ts y
// grabaciones > 0-. Eso cubre a quien viene de la 1.5 o la 1.6.
//
// UNA LECTURA DEL ENCARGO QUE HAY QUE DECIR. La primera lectura terminada escribe sigo_toma_hecha -la portada de
// primera vez la necesita-, y esa marca es una de las señales de uso previo. Leída al pie de la letra, la regla
// dejaría sin franja a quien primero lee y después graba, aunque los dos «primera» sean de esta versión. Por eso la
// marca del OTRO tipo cuenta como prueba de que el uso empezó en esta versión: solo se escribe cuando no había uso
// previo. Quien viene de una versión anterior no tiene ninguna de las dos marcas y nunca ve ninguno de los dos.
//
// La lógica es pura para probarla sin montar la app. Lo que se ve vive en CierreToma.tsx, App.tsx y
// ReproductorGrabacion.tsx.

import type { Token } from './tokensGuion'

export const CLAVE_CIERRE_PRIMERA_LECTURA = 'sigo_cierre_primera_lectura'
export const CLAVE_CIERRE_PRIMERA_GRABACION = 'sigo_cierre_primera_grabacion'

export type TipoToma = 'lectura' | 'grabacion'
// 'tarjeta': la primera lectura. 'franja': la primera grabación, en el visor. 'linea': las tomas siguientes -en
// lectura, la píldora; en grabación, el dato junto al nombre en el visor-.
export type FormaCierre = 'tarjeta' | 'franja' | 'linea'

export type EntradaCierre = {
  tipo: TipoToma
  // La marca propia de este tipo -tarjeta o franja- ya está.
  marcaPropia: boolean
  // La del otro tipo ya está: el uso empezó en esta versión.
  marcaDelOtro: boolean
  // huboTomaGuardada() leída ANTES de esta toma -antes de registrarTomaTerminada y marcarTomaHecha-.
  huboTomaAntes: boolean
  // Las grabaciones que había ANTES de esta toma.
  grabacionesAntes: number
}

export function decidirCierre(e: EntradaCierre): FormaCierre {
  if (e.marcaPropia) return 'linea'
  const usoPrevio = e.huboTomaAntes || e.grabacionesAntes > 0
  if (usoPrevio && !e.marcaDelOtro) return 'linea'
  return e.tipo === 'lectura' ? 'tarjeta' : 'franja'
}

function leer(clave: string): boolean {
  try {
    return localStorage.getItem(clave) === '1'
  } catch (e) {
    // Sin localStorage, cuenta como vista: mejor perder una «primera» que mostrársela a quien ya usó Sigo.
    console.warn('[cierre]', `sin localStorage para ${clave}; cuenta como vista:`, e)
    return true
  }
}
function escribir(clave: string): void {
  try {
    localStorage.setItem(clave, '1')
  } catch (e) {
    console.warn('[cierre]', `no se pudo guardar ${clave}: la «primera» podría volver a salir`, e)
  }
}

export function claveDe(tipo: TipoToma): string {
  return tipo === 'lectura' ? CLAVE_CIERRE_PRIMERA_LECTURA : CLAVE_CIERRE_PRIMERA_GRABACION
}
export function marcasDeCierre(tipo: TipoToma): { marcaPropia: boolean; marcaDelOtro: boolean } {
  return {
    marcaPropia: leer(claveDe(tipo)),
    marcaDelOtro: leer(claveDe(tipo === 'lectura' ? 'grabacion' : 'lectura'))
  }
}
// Se escribe al decidir la tarjeta o la franja: sale una sola vez aunque se cierre sin tocar nada.
export function marcarCierreVisto(tipo: TipoToma): void {
  escribir(claveDe(tipo))
}
// Para las pruebas.
export function olvidarCierres(): void {
  try {
    localStorage.removeItem(CLAVE_CIERRE_PRIMERA_LECTURA)
    localStorage.removeItem(CLAVE_CIERRE_PRIMERA_GRABACION)
  } catch { /* */ }
}

// LO QUE DICE EL CIERRE. palabras: hasta dónde llegó el lector, en palabras dichas -sin las acotaciones entre
// corchetes, que no se leen-. fraccion: cuánto del guion, de 0 a 1. extracto: las últimas palabras leídas, para
// «Llegaste hasta «…»». Con posición 0 o sin tokens, todo en cero y sin extracto.
export type DatosCierre = { palabras: number; fraccion: number; extracto: string }

export const PALABRAS_DEL_EXTRACTO = 5

export function datosDelCierre(
  tokens: readonly Pick<Token, 'esAcotacion' | 'bloque' | 'desdeChar' | 'hastaChar'>[],
  posicion: number,
  textoDeBloque: (bloque: number) => string
): DatosCierre {
  const hasta = Math.max(0, Math.min(tokens.length, Math.floor(posicion)))
  const leidos = tokens.slice(0, hasta).filter((t) => !t.esAcotacion)
  const total = tokens.filter((t) => !t.esAcotacion).length
  if (leidos.length === 0 || total === 0) return { palabras: 0, fraccion: 0, extracto: '' }
  const ultimos = leidos.slice(-PALABRAS_DEL_EXTRACTO)
  const texto = ultimos.map((t) => textoDeBloque(t.bloque).substring(t.desdeChar, t.hastaChar)).join(' ')
  return {
    palabras: leidos.length,
    fraccion: Math.min(1, leidos.length / total),
    extracto: (leidos.length > ultimos.length ? '…' : '') + texto
  }
}

// «1:05». La duración sin lo pausado la calcula App, como el aviso de hoy.
export function formatoDuracion(ms: number): string {
  const totalSeg = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(totalSeg / 60)}:${String(totalSeg % 60).padStart(2, '0')}`
}

// -tres videos sin marca, 25-12-2026- La oferta ya no se abre sola después de guardar con marca: al cuarto video se
// pregunta ANTES de guardar -videosSinMarca.ts, DialogoMarca.tsx-. Lo que se elige en la sesión vive en
// videosSinMarca.ts. Antes:
// // LA OFERTA AL GUARDAR CON MARCA DE AGUA -decisión de Javier, 21-12-2026-: una vez por SESIÓN, no en cada guardado.
// // La sesión es la vida del proceso: no se guarda en el disco. Nunca impide guardar: quien llama guarda igual.
// let ofertaMarcaEnSesion = false
// export function decidirOfertaAlGuardarConMarca(e: { conMarca: boolean; conSuscripcion: boolean }): boolean {
//   if (!e.conMarca || e.conSuscripcion) return false
//   if (ofertaMarcaEnSesion) return false
//   ofertaMarcaEnSesion = true
//   return true
// }
// // Para las pruebas.
// export function reiniciarOfertaMarcaParaPruebas(): void {
//   ofertaMarcaEnSesion = false
// }
