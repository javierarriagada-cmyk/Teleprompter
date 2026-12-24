// ESTILOS Y FILTROS -24-12-2026, parte 2-: IMPACTO, LUZ Y TRAZO. Solo lógica, como pide el encargo: los trozos de
// Impacto -palabras y orden, 3 palabras y 14 letras, nada después de un punto, tiempos derechos aunque el subtítulo
// empiece antes de 0-; los demás estilos reciben la lista de siempre; Luz enciende y apaga a su hora; sin palabra
// clave no hay línea; validarReceta y Java aceptan los tres. Las posiciones y los colores en pantalla no se prueban
// aquí: los mide el coordinador contra la muestra que aprobó Javier.
import { describe, test, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import {
  armarSubtitulos,
  conDestacadas,
  trozosDeImpacto,
  IMPACTO_PALABRAS,
  IMPACTO_LETRAS,
  ESTILOS_SUBTITULO,
  letraSubtitulo,
  letraQueCabe,
  type Subtitulo
} from '../lib/subtitulos'
import {
  maquetar,
  piezasEn,
  claveDePiezas,
  rampaDeLuz,
  alfaDeLuz,
  resplandorDeLuz,
  alfaDeImpacto,
  escalaDeImpacto,
  avanceDeTrazo,
  LUZ_RESPLANDOR_ALFA,
  type Pieza
} from '../lib/dibujoSubtitulo'
import { validarReceta, recetaDe } from '../lib/recetaExportacion'

const CORPUS = path.join(__dirname, 'corpus')
const TOMA = fs.readFileSync(path.join(CORPUS, 'toma-008a7133-palabras.motor.txt'), 'utf8')
const JAVA = (nombre: string) => fs.readFileSync(path.join(__dirname, '..', '..', 'android', 'app', 'src', 'main', 'java', 'com', 'sigoteleprompter', 'app', nombre), 'utf8')
const medir = (t: string, f: string, s: number) => [...t].length * s * (f === 'serif' ? 0.6 : f === 'sans800' ? 0.55 : 0.5)
const palabras = (subs: Subtitulo[]) => subs.flatMap((s) => s.renglones.flat())

const sub = (desdeMs: number, hastaMs: number, renglones: Array<Array<[string, number, number]>>, destacada?: number): Subtitulo => ({
  desdeMs, hastaMs, renglones: renglones.map((r) => r.map(([texto, d, h]) => ({ texto, desdeMs: d, hastaMs: h }))),
  ...(destacada !== undefined ? { destacada } : {})
})

describe('Impacto: trozosDeImpacto', () => {
  for (const forma of ['vertical', 'horizontal'] as const) {
    test(`${forma}: conserva las palabras y su orden, y cada trozo tiene 1 a 3 palabras y hasta 14 letras`, () => {
      const subs = conDestacadas(armarSubtitulos(TOMA, forma), TOMA)
      const trozos = trozosDeImpacto(subs, TOMA)
      const vivos = subs.filter((s) => s.hastaMs > s.desdeMs)
      expect(palabras(trozos).map((w) => w.texto)).toEqual(palabras(vivos).map((w) => w.texto))
      expect(trozos.length).toBeGreaterThan(vivos.length)
      for (const t of trozos) {
        expect(t.renglones).toHaveLength(1)
        const ws = t.renglones[0]
        expect(ws.length).toBeGreaterThanOrEqual(1)
        expect(ws.length).toBeLessThanOrEqual(IMPACTO_PALABRAS)
        if (ws.length > 1) expect(ws.map((w) => w.texto).join(' ').length).toBeLessThanOrEqual(IMPACTO_LETRAS)
        expect(t.hastaMs).toBeGreaterThanOrEqual(t.desdeMs)
      }
    })
  }

  test('las cifras son 3 palabras y 14 letras', () => {
    expect(IMPACTO_PALABRAS).toBe(3)
    expect(IMPACTO_LETRAS).toBe(14)
  })

  test('no sigue después de un punto o una coma: el signo cierra el trozo', () => {
    const s = sub(0, 3000, [[['Hola.', 0, 400], ['Soy', 400, 800], ['yo', 800, 1200]], [['y', 1200, 1600], ['tú,', 1600, 2000], ['no', 2000, 2600]]])
    const trozos = trozosDeImpacto([s], '# idioma: es\n')
    for (const t of trozos) {
      const ws = t.renglones[0].map((w) => w.texto)
      for (let i = 0; i < ws.length - 1; i++) expect(ws[i]).not.toMatch(/[.,;:!?…]$/)
    }
    expect(trozos[0].renglones[0].map((w) => w.texto)).toEqual(['Hola.'])
  })

  test('los tiempos nunca quedan al revés, también si el subtítulo empieza antes de 0, y se tocan de punta a punta', () => {
    const s = sub(-300, 1800, [[['Lo', -320, -100], ['que', -100, 150], ['dijo', 150, 500]], [['antes', 500, 900], ['de', 900, 1100], ['partir', 1100, 1700]]])
    const trozos = trozosDeImpacto([s], '# idioma: es\n')
    expect(trozos[0].desdeMs).toBe(-300)
    expect(trozos[trozos.length - 1].hastaMs).toBe(1800)
    for (let i = 0; i < trozos.length; i++) {
      expect(trozos[i].hastaMs).toBeGreaterThanOrEqual(trozos[i].desdeMs)
      if (i > 0) expect(trozos[i].desdeMs).toBe(trozos[i - 1].hastaMs)
    }
    // Lo que se dijo antes del primer cuadro queda entero bajo 0 -no se ve-, con sus tiempos derechos; uno sin
    // duración no da trozos.
    for (const t of trozosDeImpacto([sub(-900, -100, [[['Nada', -900, -500], ['antes', -500, -100]]])], '')) {
      expect(t.hastaMs).toBeLessThanOrEqual(0)
      expect(t.hastaMs).toBeGreaterThanOrEqual(t.desdeMs)
    }
    expect(trozosDeImpacto([sub(500, 500, [[['Nada', 500, 500]]])], '')).toEqual([])
  })

  test('la palabra clave viaja a su trozo, contada desde 0 en el trozo', () => {
    const s = sub(0, 3000, [[['Así', 0, 300], ['puedo', 300, 700], ['grabar', 700, 1300]], [['mi', 1300, 1500], ['video', 1500, 2200]]], 4)
    const trozos = trozosDeImpacto([s], '# idioma: es\n')
    const con = trozos.filter((t) => t.destacada !== undefined)
    expect(con).toHaveLength(1)
    expect(con[0].renglones[0][con[0].destacada!].texto).toBe('video')
  })

  test('los otros estilos reciben la misma lista de siempre', () => {
    const subs = conDestacadas(armarSubtitulos(TOMA, 'vertical'), TOMA)
    const copia = JSON.parse(JSON.stringify(subs))
    trozosDeImpacto(subs, TOMA)
    expect(subs).toEqual(copia)
    for (const e of ['limpio', 'palabra', 'caja', 'editorial', 'luz', 'trazo'] as const) {
      expect(recetaDe({ estilo: e, subtitulos: subs }).subtitulos).toBe(subs)
    }
  })
})

describe('Impacto: entra en 50 ms, crece de 0,92 a 1 en 130 ms y sale de golpe', () => {
  const s = { desdeMs: 1000, hastaMs: 1600 }
  test('la transparencia y la escala', () => {
    expect(alfaDeImpacto(s, 999)).toBe(0)
    expect(alfaDeImpacto(s, 1025)).toBeCloseTo(0.5, 12)
    expect(alfaDeImpacto(s, 1050)).toBe(1)
    expect(alfaDeImpacto(s, 1599)).toBe(1)
    expect(alfaDeImpacto(s, 1600)).toBe(0)
    expect(escalaDeImpacto(s, 1000)).toBeCloseTo(0.92, 12)
    expect(escalaDeImpacto(s, 1130)).toBeCloseTo(1, 12)
    expect(escalaDeImpacto(s, 1065)).toBeGreaterThan(0.96)
  })

  test('el tamaño de la letra entra en la clave: mientras crece, se redibuja', () => {
    const t = sub(1000, 1600, [[['sin', 1000, 1200], ['cortes', 1200, 1600]]], 1)
    const m = maquetar(t, 'impacto', 1080, 1920, medir, letraSubtitulo, letraQueCabe)
    const a = claveDePiezas(piezasEn(m, t, 'impacto', 1060))
    const b = claveDePiezas(piezasEn(m, t, 'impacto', 1100))
    expect(a).not.toBe(b)
    expect(claveDePiezas(piezasEn(m, t, 'impacto', 1200))).toBe(claveDePiezas(piezasEn(m, t, 'impacto', 1500)))
  })
})

describe('Luz: cada palabra se enciende a su hora y el resplandor se apaga después', () => {
  const w = { desdeMs: 1000, hastaMs: 1400 }
  test('al 50 % hasta 50 ms antes; sube en 140 ms en línea recta y se queda', () => {
    expect(alfaDeLuz(w, 900)).toBe(0.5)
    expect(alfaDeLuz(w, 950)).toBe(0.5)
    expect(alfaDeLuz(w, 1020)).toBeCloseTo(0.75, 12)
    expect(alfaDeLuz(w, 1090)).toBe(1)
    expect(alfaDeLuz(w, 3000)).toBe(1)
    expect(rampaDeLuz(w, 1020)).toBeCloseTo(0.5, 12)
  })

  test('el resplandor entra con la palabra hasta 55 % y se apaga en los 120 ms que siguen a su fin', () => {
    expect(resplandorDeLuz(w, 950)).toBe(0)
    expect(resplandorDeLuz(w, 1090)).toBeCloseTo(LUZ_RESPLANDOR_ALFA, 12)
    expect(resplandorDeLuz(w, 1400)).toBeCloseTo(LUZ_RESPLANDOR_ALFA, 12)
    expect(resplandorDeLuz(w, 1460)).toBeCloseTo(LUZ_RESPLANDOR_ALFA / 2, 12)
    expect(resplandorDeLuz(w, 1520)).toBe(0)
  })

  test('en las piezas: el resplandor va encima, solo mientras se dice', () => {
    const s = sub(0, 2000, [[['Así', 100, 500], ['puedo', 500, 900]]])
    const m = maquetar(s, 'luz', 1080, 1920, medir, letraSubtitulo, letraQueCabe)
    const resplandor = (p: Pieza[]) => p.filter((x) => x.tipo === 'texto' && x.sombraPropia)
    expect(resplandor(piezasEn(m, s, 'luz', 30))).toHaveLength(0)
    const enLaPrimera = piezasEn(m, s, 'luz', 300)
    expect(resplandor(enLaPrimera).map((x) => (x as { texto: string }).texto)).toEqual(['Así'])
    expect(enLaPrimera.slice(-1)[0]).toBe(resplandor(enLaPrimera)[0])
    expect(resplandor(piezasEn(m, s, 'luz', 1100))).toHaveLength(0)
  })
})

describe('Trazo: la línea bajo la palabra clave', () => {
  test('avanza en 320 ms desde 20 ms antes y se queda', () => {
    const w = { desdeMs: 1000 }
    expect(avanceDeTrazo(w, 980)).toBe(0)
    expect(avanceDeTrazo(w, 1300)).toBe(1)
    expect(avanceDeTrazo(w, 5000)).toBe(1)
    expect(avanceDeTrazo(w, 1140)).toBeGreaterThan(0.5)
  })

  test('sin palabra clave no hay línea; con clave, va primero -detrás de todo el texto-', () => {
    const sin = sub(0, 2000, [[['mi', 100, 400], ['vida', 400, 900]]])
    const m = maquetar(sin, 'trazo', 1080, 1920, medir, letraSubtitulo, letraQueCabe)
    expect(piezasEn(m, sin, 'trazo', 1500).some((x) => x.tipo === 'trazo')).toBe(false)
    const con = { ...sin, destacada: 1 }
    const m2 = maquetar(con, 'trazo', 1080, 1920, medir, letraSubtitulo, letraQueCabe)
    expect(piezasEn(m2, con, 'trazo', 350).some((x) => x.tipo === 'trazo')).toBe(false)
    const p = piezasEn(m2, con, 'trazo', 1500)
    expect(p[0].tipo).toBe('trazo')
    expect(p.filter((x) => x.tipo === 'trazo')).toHaveLength(1)
  })
})

describe('Los tres estilos en la lista, la receta y Java', () => {
  test('ocho opciones, en orden', () => {
    expect(ESTILOS_SUBTITULO.map((e) => e.valor)).toEqual(['no', 'limpio', 'palabra', 'caja', 'editorial', 'impacto', 'luz', 'trazo'])
  })

  test('validarReceta y RecetaExportacion.java aceptan impacto, luz y trazo', () => {
    const s = sub(0, 1000, [[['hola', 0, 1000]]])
    for (const e of ['impacto', 'luz', 'trazo'] as const) expect(validarReceta(recetaDe({ estilo: e, subtitulos: [s] }))).toBeNull()
    expect(validarReceta({ ...recetaDe({ estilo: 'luz', subtitulos: [s] }), estilo: 'brillo' as never })).toBe('estilo desconocido')
    const java = JAVA('RecetaExportacion.java')
    for (const e of ['impacto', 'luz', 'trazo']) expect(java).toContain(`!"${e}".equals(estilo)`)
    const dibujo = JAVA('DibujoSubtitulo.java')
    for (const e of ['impacto', 'luz', 'trazo']) expect(dibujo).toContain(`case "${e}":`)
  })
})
