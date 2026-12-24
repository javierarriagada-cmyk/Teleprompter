// SUBTÍTULOS Y COLOR -24-12-2026, parte 2-: LOS CUATRO ESTILOS NUEVOS. Solo lógica, como pide el encargo: el corte en
// 18 y 30 letras y qué palabra destaca Editorial en los tres idiomas. Las posiciones y los colores en pantalla no se
// prueban aquí: los mide el coordinador contra la muestra que aprobó Javier.
import { describe, test, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { armarSubtitulos, palabraDestacada, conDestacadas, LETRAS_POR_RENGLON, ESTILOS_SUBTITULO, type Subtitulo } from '../lib/subtitulos'
import { validarReceta, recetaDe } from '../lib/recetaExportacion'

const TOMA = fs.readFileSync(path.join(__dirname, 'corpus', 'toma-008a7133-palabras.motor.txt'), 'utf8')
const JAVA = (nombre: string) => fs.readFileSync(path.join(__dirname, '..', '..', 'android', 'app', 'src', 'main', 'java', 'com', 'sigoteleprompter', 'app', nombre), 'utf8')
const renglon = (r: { texto: string }[]) => r.map((w) => w.texto).join(' ')

describe('Los renglones: hasta 18 letras de pie y 30 de lado, dos como máximo', () => {
  for (const [forma, max] of [['vertical', 18], ['horizontal', 30]] as const) {
    test(`${forma}: ningún renglón pasa de ${max} letras, salvo una palabra sola más larga, y nunca hay tres`, () => {
      const subs = armarSubtitulos(TOMA, forma)
      expect(subs.length).toBeGreaterThan(20)
      let llenos = 0
      for (const s of subs) {
        expect(s.renglones.length).toBeGreaterThanOrEqual(1)
        expect(s.renglones.length).toBeLessThanOrEqual(2)
        for (const r of s.renglones) {
          const t = renglon(r)
          if (r.length > 1) expect(t.length, t).toBeLessThanOrEqual(max)
          if (t.length > max - 6) llenos++
        }
      }
      // El largo se usa de verdad: hay renglones cerca del tope.
      expect(llenos).toBeGreaterThan(5)
    })
  }

  test('las cifras de TypeScript y de Java son las mismas', () => {
    expect(LETRAS_POR_RENGLON).toEqual({ vertical: 18, horizontal: 30 })
    expect(JAVA('UbicacionSubtitulos.java')).toMatch(/static final int LETRAS_VERTICAL = 18;/)
    expect(JAVA('UbicacionSubtitulos.java')).toMatch(/static final int LETRAS_HORIZONTAL = 30;/)
  })
})

describe('La palabra que destaca Editorial', () => {
  test('español: la más larga de 5 letras o más que no esté atada; si empatan, la última', () => {
    expect(palabraDestacada(['Hay', 'una', 'idea', 'antigua', 'que'], 'es')).toBe(3)
    // «concepción» y «naturaleza» tienen 10 letras: gana la última.
    expect(palabraDestacada(['la', 'concepción', 'trágica', 'de', 'la', 'naturaleza'], 'es')).toBe(5)
    // La puntuación no cuenta como letra: «humana.» tiene 6 y le gana a «sesgo» con 5.
    expect(palabraDestacada(['sesgo', 'humana.'], 'es')).toBe(1)
    // «entre» tiene 5 letras pero está entre las atadas.
    expect(palabraDestacada(['entre', 'ellos', 'dos'], 'es')).toBe(1)
    // Nada de 5 letras: ninguna.
    expect(palabraDestacada(['No', 'dice', 'solo', 'que'], 'es')).toBe(-1)
  })

  test('inglés: las atadas del inglés no destacan aunque sean largas', () => {
    expect(palabraDestacada(['think', 'about', 'their', 'choices'], 'en')).toBe(3)
    expect(palabraDestacada(['these', 'those', 'about'], 'en')).toBe(-1)
    // «they're» se compara sin apóstrofo -theyre- y está atada; «world» empata con «think» y gana la última.
    expect(palabraDestacada(["they're", 'think', 'world'], 'en')).toBe(2)
  })

  test('portugués: suma sus atadas solo cuando el guion es pt', () => {
    // «minha» ata en portugués; en español no.
    expect(palabraDestacada(['a', 'minha', 'casa'], 'pt')).toBe(-1)
    expect(palabraDestacada(['a', 'minha', 'casa'], 'es')).toBe(1)
    expect(palabraDestacada(['pelas', 'ruas', 'antigas'], 'pt')).toBe(2)
    expect(palabraDestacada(['coração', 'saudade'], 'pt')).toBe(1)
  })

  test('conDestacadas usa el idioma del registro y no cambia nada más', () => {
    const sub = (ws: string[]): Subtitulo => ({ desdeMs: 0, hastaMs: 1000, renglones: [ws.map((t, i) => ({ texto: t, desdeMs: i * 100, hastaMs: i * 100 + 90 }))] })
    const subs = [sub(['a', 'minha', 'casa']), sub(['uno', 'dos'])]
    const pt = conDestacadas(subs, '# idioma: pt\n')
    expect(pt[0].destacada).toBeUndefined()
    const es = conDestacadas(subs, '# idioma: es\n')
    expect(es[0].destacada).toBe(1)
    expect(es[1].destacada).toBeUndefined()
    expect({ ...es[0], destacada: undefined }).toEqual({ ...subs[0], destacada: undefined })
    // Contada de corrido en los dos renglones.
    const dos: Subtitulo = { desdeMs: 0, hastaMs: 1000, renglones: [[{ texto: 'hay', desdeMs: 0, hastaMs: 1 }], [{ texto: 'cuidado', desdeMs: 2, hastaMs: 3 }]] }
    expect(conDestacadas([dos], '')[0].destacada).toBe(1)
  })
})

describe('Los estilos en la receta', () => {
  test('No, Limpio, Palabra, Caja, Editorial, Impacto, Luz y Trazo; los viejos ya no pasan, en TypeScript ni en Java', () => {
    // -estilos y filtros, 24-12-2026, parte 2- Con Impacto, Luz y Trazo al final. Antes:
    // expect(ESTILOS_SUBTITULO.map((e) => e.valor)).toEqual(['no', 'limpio', 'palabra', 'caja', 'editorial'])
    expect(ESTILOS_SUBTITULO.map((e) => e.valor)).toEqual(['no', 'limpio', 'palabra', 'caja', 'editorial', 'impacto', 'luz', 'trazo'])
    for (const e of ESTILOS_SUBTITULO) {
      expect(validarReceta(recetaDe({ estilo: e.valor, subtitulos: [] }))).toBeNull()
      expect(JAVA('RecetaExportacion.java')).toContain(`"${e.valor}".equals(estilo)`)
    }
    for (const viejo of ['amarillo', 'rojo', 'formal']) {
      expect(validarReceta({ ...recetaDe({ estilo: 'no', subtitulos: [] }), estilo: viejo as 'no' })).toBe('estilo desconocido')
    }
  })
})
