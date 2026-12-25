// -como las mejores, bloque 0, 21-12-2026- LA LÓGICA DEL CIERRE AL TERMINAR LA TOMA -lib/cierreToma.ts-. Lo que se ve
// a través de <App> está en cierreTomaApp.test.tsx.
import { describe, test, expect, beforeEach } from 'vitest'
import {
  decidirCierre, marcasDeCierre, marcarCierreVisto, olvidarCierres, datosDelCierre, formatoDuracion,
  // -tres videos sin marca, 25-12-2026- decidirOfertaAlGuardarConMarca ya no existe: la oferta no se abre sola al guardar
  // con marca. Lo que la reemplaza se prueba en videosSinMarca.test.ts. Antes, también:
  // decidirOfertaAlGuardarConMarca, reiniciarOfertaMarcaParaPruebas,
  CLAVE_CIERRE_PRIMERA_LECTURA
} from '../lib/cierreToma'
import { tokenizarGuion } from '../lib/tokensGuion'

const nuevo = { marcaPropia: false, marcaDelOtro: false, huboTomaAntes: false, grabacionesAntes: 0 }

describe('cuándo sale la tarjeta, la franja o la línea', () => {
  test('la primera lectura de quien nunca usó Sigo: la tarjeta; la primera grabación: la franja', () => {
    expect(decidirCierre({ tipo: 'lectura', ...nuevo })).toBe('tarjeta')
    expect(decidirCierre({ tipo: 'grabacion', ...nuevo })).toBe('franja')
  })

  test('con su marca propia ya puesta, la línea: cada una sale una sola vez', () => {
    expect(decidirCierre({ tipo: 'lectura', ...nuevo, marcaPropia: true })).toBe('linea')
    expect(decidirCierre({ tipo: 'grabacion', ...nuevo, marcaPropia: true })).toBe('linea')
  })

  test('«PRIMERA» NUNCA LE SALE A QUIEN YA USÓ SIGO: una toma guardada o una grabación de antes bastan', () => {
    expect(decidirCierre({ tipo: 'lectura', ...nuevo, huboTomaAntes: true })).toBe('linea')
    expect(decidirCierre({ tipo: 'grabacion', ...nuevo, huboTomaAntes: true })).toBe('linea')
    expect(decidirCierre({ tipo: 'lectura', ...nuevo, grabacionesAntes: 1 })).toBe('linea')
    expect(decidirCierre({ tipo: 'grabacion', ...nuevo, grabacionesAntes: 3 })).toBe('linea')
  })

  test('es por tipo: quien primero leyó en esta versión ve la franja en su primera grabación', () => {
    // La primera lectura escribió sigo_toma_hecha -uso previo- pero también la marca de la tarjeta.
    expect(decidirCierre({ tipo: 'grabacion', ...nuevo, huboTomaAntes: true, marcaDelOtro: true })).toBe('franja')
    expect(decidirCierre({ tipo: 'lectura', ...nuevo, huboTomaAntes: true, grabacionesAntes: 1, marcaDelOtro: true })).toBe('tarjeta')
  })

  test('las marcas quedan en localStorage y se leen por tipo', () => {
    localStorage.clear()
    olvidarCierres()
    expect(marcasDeCierre('lectura')).toEqual({ marcaPropia: false, marcaDelOtro: false })
    marcarCierreVisto('lectura')
    expect(localStorage.getItem(CLAVE_CIERRE_PRIMERA_LECTURA)).toBe('1')
    expect(marcasDeCierre('lectura')).toEqual({ marcaPropia: true, marcaDelOtro: false })
    expect(marcasDeCierre('grabacion')).toEqual({ marcaPropia: false, marcaDelOtro: true })
  })
})

describe('lo que dice el cierre', () => {
  const g = {
    id: 'g', titulo: 't', idioma: 'es', creado: 0, modificado: 0, archivado: false,
    bloques: [{ id: 'b', nombre: '', texto: 'uno dos [pausa] tres cuatro cinco seis siete ocho' }]
  }
  const tokens = tokenizarGuion(g as any, 'es')
  const texto = (b: number) => g.bloques[b].texto

  test('las palabras dichas, sin la acotación entre corchetes, y las últimas para «Llegaste hasta»', () => {
    // La posición cuenta tokens: el de la acotación está en el medio.
    const hastaSeis = tokens.findIndex((t) => texto(t.bloque).substring(t.desdeChar, t.hastaChar) === 'seis') + 1
    const d = datosDelCierre(tokens, hastaSeis, texto)
    expect(d.palabras).toBe(6)
    expect(d.extracto).toBe('…dos tres cuatro cinco seis')
    expect(d.fraccion).toBeCloseTo(6 / 8, 5)
  })

  test('sin avance: cero palabras y sin extracto', () => {
    expect(datosDelCierre(tokens, 0, texto)).toEqual({ palabras: 0, fraccion: 0, extracto: '' })
  })

  test('la duración, como el aviso de hoy', () => {
    expect(formatoDuracion(65_400)).toBe('1:05')
    expect(formatoDuracion(0)).toBe('0:00')
  })
})

// -tres videos sin marca, 25-12-2026- La oferta ya no se abre sola al guardar con marca. Antes:
// describe('la oferta al guardar con marca de agua', () => {
//   beforeEach(() => reiniciarOfertaMarcaParaPruebas())
//
//   test('una vez por sesión, no en cada guardado', () => {
//     expect(decidirOfertaAlGuardarConMarca({ conMarca: true, conSuscripcion: false })).toBe(true)
//     expect(decidirOfertaAlGuardarConMarca({ conMarca: true, conSuscripcion: false })).toBe(false)
//     expect(decidirOfertaAlGuardarConMarca({ conMarca: true, conSuscripcion: false })).toBe(false)
//   })
//
//   test('sin marca de agua o con suscripción, nunca', () => {
//     expect(decidirOfertaAlGuardarConMarca({ conMarca: false, conSuscripcion: false })).toBe(false)
//     expect(decidirOfertaAlGuardarConMarca({ conMarca: true, conSuscripcion: true })).toBe(false)
//     // Y no gasta la de la sesión.
//     expect(decidirOfertaAlGuardarConMarca({ conMarca: true, conSuscripcion: false })).toBe(true)
//   })
// })
