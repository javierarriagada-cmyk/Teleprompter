import { describe, test, expect, beforeEach } from 'vitest'
import {
  siguientePistaPortada,
  debeMostrarMarcaRecuadro,
  abrirMarcaSiCorresponde,
  liberarMarcaEnSesion,
  marcarComoVista,
  marcaYaVista,
  reiniciarMarcasGuiaParaPruebas,
  IdMarcaGuia,
  EstadoPortadaPistas
} from '../lib/marcasGuia'
import { es } from '../textos/es'

// LAS PISTAS EN GLOBO -como-las-mejores, bloque A, 21-12-2026-. Solo lógica: cuándo sale cada pista y en qué orden.
// El dibujo del globo -MarcaGuia.tsx- lo prueba Javier en el teléfono.

const base: EstadoPortadaPistas = { filasGuiones: 3, tomas: 2, huboPrimeraToma: true, portadaPrimeraVez: false, hayAlgoEncima: false }
const ningunaVista = () => false

describe('Pistas de la portada', () => {
  beforeEach(() => reiniciarMarcasGuiaParaPruebas())

  test('el orden: deslizar, mantener un guion, mantener Leer, mantener una toma', () => {
    const vistas = new Set<IdMarcaGuia>()
    const orden: Array<IdMarcaGuia | null> = []
    for (let i = 0; i < 5; i++) {
      const id = siguientePistaPortada(base, (x) => vistas.has(x))
      orden.push(id)
      if (id) vistas.add(id)
    }
    expect(orden).toEqual(['deslizarGuiones', 'mantenerGuion', 'mantenerLeer', 'mantenerToma', null])
  })

  test('mantener apretado nunca en la portada de primera vez ni antes de la primera toma', () => {
    const soloDeslizarVisto = (x: IdMarcaGuia) => x === 'deslizarGuiones'
    expect(siguientePistaPortada({ ...base, portadaPrimeraVez: true }, ningunaVista)).toBeNull()
    expect(siguientePistaPortada({ ...base, huboPrimeraToma: false }, soloDeslizarVisto)).toBeNull()
    // Antes de la primera toma, deslizar sí puede enseñarse si hay dos filas.
    expect(siguientePistaPortada({ ...base, huboPrimeraToma: false }, ningunaVista)).toBe('deslizarGuiones')
  })

  test('deslizar necesita dos filas; con una sola, mantener un guion puede salir igual', () => {
    expect(siguientePistaPortada({ ...base, filasGuiones: 1 }, ningunaVista)).toBe('mantenerGuion')
    expect(siguientePistaPortada({ ...base, filasGuiones: 0 }, ningunaVista)).toBe('mantenerLeer')
  })

  test('sin tomas no hay pista de la toma', () => {
    const casiTodas = (x: IdMarcaGuia) => x !== 'mantenerToma'
    expect(siguientePistaPortada({ ...base, tomas: 0 }, casiTodas)).toBeNull()
    expect(siguientePistaPortada({ ...base, tomas: 1 }, casiTodas)).toBe('mantenerToma')
  })

  test('de a una: con otra marca a la vista o algo encima, no sale ninguna', () => {
    expect(siguientePistaPortada({ ...base, hayAlgoEncima: true }, ningunaVista)).toBeNull()
    expect(abrirMarcaSiCorresponde('palma', true)).toBe(true)
    expect(siguientePistaPortada(base, ningunaVista)).toBeNull()
    liberarMarcaEnSesion()
    expect(siguientePistaPortada(base, ningunaVista)).toBe('deslizarGuiones')
  })

  test('tocar el globo la deja vista para siempre: queda en localStorage', () => {
    expect(marcaYaVista('mantenerLeer')).toBe(false)
    marcarComoVista('mantenerLeer')
    expect(marcaYaVista('mantenerLeer')).toBe(true)
    expect(localStorage.getItem('teleprompter_marca_mantener_leer')).toBe('true')
  })
})

describe('Pista del recuadro', () => {
  beforeEach(() => reiniciarMarcasGuiaParaPruebas())
  const comunes = { enLecturaOToma: false, hayAvisoVoz: false, hayDialogoPermiso: false }

  test('sale después de cerrar el menú de «Imagen de la cámara», no con el menú abierto', () => {
    const recuadro = { yaVista: false, fondoEsRecuadro: true, estadoListo: true, yaArrastro: false, ...comunes }
    expect(debeMostrarMarcaRecuadro({ ...recuadro, menuAbierto: true })).toBe(false)
    expect(debeMostrarMarcaRecuadro({ ...recuadro, menuAbierto: false })).toBe(true)
  })
})

describe('Textos de las pistas', () => {
  test('la palma y el recuadro dicen lo aprobado, en dos renglones', () => {
    expect(es.marcaGuiaPalma).toBe('Deja de hablar y muestra la palma para pausar.\nMuéstrala otra vez para seguir.')
    expect(es.marcaGuiaRecuadro).toBe('Arrástralo con el dedo.\nDéjalo donde no te tape.')
    expect(es.marcaGuiaMantenerLeer).toBe('Mantén apretado Leer para grabar directo.')
    expect(es.marcaGuiaMantenerGuion).toBe('Mantén apretado un guion para ver más opciones.')
    expect(es.marcaGuiaMantenerToma).toBe('Mantén apretada una toma para elegir varias.')
  })
})
