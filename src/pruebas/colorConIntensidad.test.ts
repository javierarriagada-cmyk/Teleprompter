// SUBTÍTULOS Y COLOR -24-12-2026, parte 3-: EL COLOR CON INTENSIDAD, solo lógica. salida = entrada + intensidad ×
// (curva(recorte(matriz × entrada)) − entrada), con los números de src/lib/tonos.json sin tocar. Aquí: TypeScript da
// la tabla COLORES de CuboDeColorTest.java -la que Java compara con su cubo de 33, a 2 de 255 o menos-, en 0 la toma
// es copia, el filtro del visor mezcla con el original y la receta lleva lo mismo que Java valida.
import { describe, test, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import TONOS_JSON from '../lib/tonos.json'
import {
  colorConTono,
  curvaEn,
  datosDeTono,
  esNeutro,
  filtroCss,
  filtroSvgDe,
  intensidadValida,
  INTENSIDAD_INICIAL,
  TONOS,
  type TonoFiltro
} from '../lib/filtros'
import { caminoDeGuardado, esCopia, recetaDe, validarReceta, type RecetaExportacion } from '../lib/recetaExportacion'

const RAIZ = resolve(__dirname, '../..')
const JAVA = readFileSync(resolve(RAIZ, 'android/app/src/test/java/com/sigoteleprompter/app/CuboDeColorTest.java'), 'utf8')
// -estilos y filtros, parte 1- Solo las filas vivas: las de Vivo de antes quedaron comentadas en el Java. Antes:
// const FILAS = [...JAVA.matchAll(/\{ "(\w+)", "(\d+)", "(\d+)", "(\d+)", "(\d+)", "([\d.]+)", "([\d.]+)", "([\d.]+)" \}/g)]
const FILAS = [...JAVA.matchAll(/^\s*\{ "(\w+)", "(\d+)", "(\d+)", "(\d+)", "(\d+)", "([\d.]+)", "([\d.]+)", "([\d.]+)" \}/gm)]

describe('parte 3: el color de TypeScript es el de la tabla que Java compara con su cubo', () => {
  // -estilos y filtros, 24-12-2026, parte 1- 80 colores y ocho tonos. Antes:
  // test('50 colores, con los cinco tonos y varias intensidades', () => {
  //   expect(FILAS).toHaveLength(50)
  //   expect(new Set(FILAS.map((f) => f[1]))).toEqual(new Set(['luminoso', 'calido', 'cine', 'vivo', 'bn']))
  test('80 colores, con los ocho tonos y varias intensidades', () => {
    expect(FILAS).toHaveLength(80)
    expect(new Set(FILAS.map((f) => f[1]))).toEqual(new Set(['luminoso', 'fresco', 'calido', 'vivo', 'cine', 'pelicula', 'drama', 'bn']))
    for (const t of ['fresco', 'pelicula', 'drama']) expect(FILAS.filter((f) => f[1] === t)).toHaveLength(10)
  })

  test('colorConTono da cada fila con menos de medio centésimo de 255', () => {
    for (const f of FILAS) {
      const [, tono, i, r, g, b, er, eg, eb] = f
      const sale = colorConTono(tono as TonoFiltro, [Number(r) / 255, Number(g) / 255, Number(b) / 255], Number(i) / 100)
      expect(sale[0] * 255).toBeCloseTo(Number(er), 1)
      expect(sale[1] * 255).toBeCloseTo(Number(eg), 1)
      expect(sale[2] * 255).toBeCloseTo(Number(eb), 1)
    }
  })
})

describe('parte 3: la fórmula', () => {
  test('los números son los de tonos.json: 12 de matriz y tres curvas de 33 entre 0 y 1', () => {
    const json = (TONOS_JSON as any).tonos
    for (const t of TONOS.filter((x) => x.valor !== 'natural')) {
      const d = datosDeTono(t.valor)!
      expect(d).toBe(json[t.valor])
      expect(d.matriz).toHaveLength(12)
      expect(d.curvas).toHaveLength(3)
      for (const c of d.curvas) {
        expect(c).toHaveLength(33)
        for (const v of c) expect(v >= 0 && v <= 1).toBe(true)
      }
    }
    expect(datosDeTono('natural')).toBeNull()
  })

  test('curvaEn interpola en línea recta entre los 33 puntos y recorta fuera de 0..1', () => {
    const c = Array.from({ length: 33 }, (_, i) => (i % 2 ? 1 : 0))
    expect(curvaEn(c, 0)).toBe(0)
    expect(curvaEn(c, 1 / 32)).toBeCloseTo(1, 12)
    expect(curvaEn(c, 1.5 / 32)).toBeCloseTo(0.5, 12)
    expect(curvaEn(c, -1)).toBe(0)
    expect(curvaEn(c, 2)).toBe(c[32])
  })

  test('intensidad 0 deja el color; 1 da la curva de la matriz recortada', () => {
    const d = datosDeTono('vivo')!
    const rgb: [number, number, number] = [0.9, 0.2, 0.05]
    expect(colorConTono('vivo', rgb, 0)).toEqual(rgb)
    const uno = colorConTono('vivo', rgb, 1)
    for (let k = 0; k < 3; k++) {
      const m = d.matriz
      const mezcla = Math.min(1, Math.max(0, m[k * 4] * rgb[0] + m[k * 4 + 1] * rgb[1] + m[k * 4 + 2] * rgb[2] + m[k * 4 + 3]))
      expect(uno[k]).toBeCloseTo(curvaEn(d.curvas[k], mezcla), 12)
      // La mitad queda a medio camino.
      expect(colorConTono('vivo', rgb, 0.5)[k]).toBeCloseTo((rgb[k] + uno[k]) / 2, 12)
    }
    expect(colorConTono('natural', rgb, 1)).toEqual(rgb)
  })

  test('la intensidad va de 0 a 100 de 5 en 5 y parte en 75', () => {
    expect(INTENSIDAD_INICIAL).toBe(75)
    expect(intensidadValida(undefined)).toBe(75)
    expect(intensidadValida(NaN)).toBe(75)
    expect(intensidadValida(-10)).toBe(0)
    expect(intensidadValida(130)).toBe(100)
    expect(intensidadValida(42)).toBe(40)
    expect(intensidadValida(43)).toBe(45)
  })
})

describe('parte 3: intensidad 0 es Natural -la toma se copia sin recodificar-', () => {
  test('esNeutro, la receta sin filtro, copia y camino de copia', () => {
    for (const t of TONOS) {
      const f = { version: 1 as const, tono: t.valor, intensidad: 0 }
      expect(esNeutro(f)).toBe(true)
      const r = recetaDe({ estilo: 'no', subtitulos: [], filtro: f })
      expect(r.filtro).toBeNull()
      expect(esCopia(r)).toBe(true)
      expect(caminoDeGuardado({ estilo: 'no', subtitulos: [], filtro: f })).toBe('copia')
      expect(filtroCss(t.valor, 0)).toBeUndefined()
    }
    expect(esNeutro({ version: 1, tono: 'cine', intensidad: 5 })).toBe(false)
    // Un tono que ya no existe -Frío o Suave de una toma vieja- también es Natural.
    expect(esNeutro({ version: 1, tono: 'frio' as TonoFiltro, intensidad: 75 })).toBe(true)
  })
})

describe('parte 3: el filtro del visor', () => {
  test('mezcla con el original: k2 es la intensidad y k3 lo que falta para 1', () => {
    for (const i of [5, 40, 75, 100]) {
      const f = filtroSvgDe('calido', i)!
      expect(f.k2).toBeCloseTo(i / 100, 12)
      expect(f.k2 + f.k3).toBeCloseTo(1, 12)
      expect(f.tablas.map((t) => t.split(' ').length)).toEqual([33, 33, 33])
      expect(f.matriz.split(' ')).toHaveLength(20)
    }
    expect(filtroSvgDe('natural', 75)).toBeNull()
  })

  test('las miniaturas usan siempre 75 y el video su intensidad', () => {
    expect(filtroCss('cine')).toBe('url(#filtro-sigo-cine)')
    expect(filtroCss('cine', 40)).toBe('url(#filtro-sigo-video-cine-40)')
    expect(filtroCss('natural', 40)).toBeUndefined()
  })
})

describe('parte 3: la receta lleva tono, matriz, curvas e intensidad, y validarReceta revisa lo mismo que Java', () => {
  const base = recetaDe({ estilo: 'no', subtitulos: [], filtro: { version: 1, tono: 'luminoso', intensidad: 60 } })
  const con = (filtro: unknown): RecetaExportacion => ({ ...base, filtro: filtro as any })

  test('una receta con tono', () => {
    expect(base.filtro).toEqual({ tono: 'luminoso', matriz: datosDeTono('luminoso')!.matriz, curvas: datosDeTono('luminoso')!.curvas, intensidad: 0.6 })
    expect(esCopia(base)).toBe(false)
    expect(validarReceta(base)).toBeNull()
  })

  test('los rechazos, con las mismas palabras que RecetaExportacion.java', () => {
    const f = base.filtro!
    expect(validarReceta(con({ ...f, tono: '' }))).toBe('filtro sin tono')
    expect(validarReceta(con({ ...f, matriz: f.matriz.slice(0, 11) }))).toBe('matriz de filtro sin 12 números')
    const conNaN = f.matriz.slice()
    conNaN[3] = NaN
    expect(validarReceta(con({ ...f, matriz: conNaN }))).toBe('matriz de filtro sin cifras')
    expect(validarReceta(con({ ...f, curvas: f.curvas.slice(0, 2) }))).toBe('filtro sin tres curvas')
    expect(validarReceta(con({ ...f, curvas: [f.curvas[0], f.curvas[1], f.curvas[2].slice(1)] }))).toBe('curva de filtro sin 33 puntos')
    const fuera = f.curvas.map((c) => c.slice())
    fuera[2][7] = 1.3
    expect(validarReceta(con({ ...f, curvas: fuera }))).toBe('curva de filtro fuera de 0..1')
    expect(validarReceta(con({ ...f, intensidad: 0 }))).toBe('intensidad de filtro fuera de 0..1')
    expect(validarReceta(con({ ...f, intensidad: 1.2 }))).toBe('intensidad de filtro fuera de 0..1')
    expect(validarReceta(con({ ...f, intensidad: 1 }))).toBeNull()
    // Las mismas palabras están en el Java.
    const java = readFileSync(resolve(RAIZ, 'android/app/src/main/java/com/sigoteleprompter/app/RecetaExportacion.java'), 'utf8')
    for (const motivo of ['filtro sin tono', 'matriz de filtro sin 12 números', 'matriz de filtro sin cifras', 'filtro sin tres curvas',
      'curva de filtro sin 33 puntos', 'curva de filtro fuera de 0..1', 'intensidad de filtro fuera de 0..1']) {
      expect(java).toContain(`"${motivo}"`)
    }
  })
})
