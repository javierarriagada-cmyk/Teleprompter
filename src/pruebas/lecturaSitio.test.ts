// LA DEMOSTRACIÓN DE LA PORTADA CON EL MOTOR DE HOY -sitio-motor-actual, 20-12-2026-.
//
// sitio/fuente/lectura.js -armarLectura- corre el motor de la voz de la app -el modelo adentro de
// crearMotorDelModelo- sobre la voz estimada del guion de cada idioma, y lo que sale es el JSON que
// publica la portada. Desde G6 -commit 517d236, 10-12-2026- el sitio no se armaba: lectura.js importaba el
// seguidor y la conducción viejos, que ya no existían, y ninguna prueba lo notó. Esta prueba llama a
// armarLectura en los tres idiomas y comprueba solo lógica, nada de pantalla:
//   - que el destacado nunca retrocede -trayectoria, cuadro por cuadro-;
//   - que llega a la última palabra de los párrafos leídos, con una tolerancia de 2 palabras;
//   - que en la pausa de pensar de la escena E2 el destacado no avanza más de 1 palabra;
//   - que el JSON trae los mismos campos que publicaba la portada.
// Las palabras leídas se cuentan aquí aparte -tokenizarGuion sobre el texto sin marcas-, no con lo que
// devuelve armarLectura: si la lectura se encoge, la prueba no se encoge con ella.
//
// lectura.js y los textos del sitio son JavaScript plano, fuera de src/ y sin tipos: se cargan con import()
// de una ruta en una variable, que tsc tipa como any. Así no hace falta un .d.ts ni tocar tsconfig.json.
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test, beforeAll } from 'vitest'
import { tokenizarGuion } from '../lib/tokensGuion'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const cargar = (ruta: string): Promise<any> => import(/* @vite-ignore */ ruta)

// Los campos que la portada recibe hoy -demo.js y escenas.js no cambian-: los del JSON publicado en
// sitio/public/index.html en 070ce21, en ese orden.
const CAMPOS_DATOS = ['hastaMs', 'palabrasDestacadas', 'cuadros', 'voz', 'subtitulos', 'pausa']
const CAMPOS_LECTURA = ['html', 'pantalla', 'datos', 'resumen']

type Cuadro = [number, number]
// Dónde está el destacado en el milisegundo t: el último cuadro que empezó antes o en t.
function destacadoEn(cuadros: Cuadro[], t: number): number {
  let k = 0
  for (const [ms, palabra] of cuadros) {
    if (ms > t) break
    k = palabra
  }
  return k
}

// Cuántas palabras tienen los párrafos leídos, contadas con las palabras de la app sobre el guion sin marcas.
function palabrasLeidas(guion: string[], parrafosLeidos: number, idioma: string): number {
  const sinMarcas = guion.map((p) => p.replace(/\*\*|==|\{\/\}|\{(ambar|celeste|salvia)\}/g, '')).join('\n')
  return tokenizarGuion(sinMarcas, idioma).filter((t) => t.linea < parrafosLeidos).length
}

describe.each(['es', 'en', 'pt'])('La demostración de la portada en %s, con el motor de hoy', (idioma) => {
  let lectura: any
  let leidas = 0
  beforeAll(async () => {
    const { armarLectura } = await cargar(path.join(RAIZ, 'sitio/fuente/lectura.js'))
    const textos = (await cargar(path.join(RAIZ, 'sitio/fuente/textos', `${idioma}.js`))).default
    // La voz estimada: los textos de hoy no traen toma grabada. Si algún día la traen, esta prueba tiene que
    // decir que dejó de probar la voz estimada, no pasar callada.
    expect(textos.lectura.toma, 'textos trae una toma grabada: esta prueba es de la voz estimada').toBeFalsy()
    lectura = armarLectura(RAIZ, textos.lectura, idioma)
    leidas = palabrasLeidas(textos.lectura.guion, textos.lectura.parrafosLeidos, idioma)
  }, 60000)

  test('el destacado nunca retrocede', () => {
    const cuadros: Cuadro[] = lectura.datos.cuadros
    expect(cuadros.length).toBeGreaterThan(1)
    const retrocesos = cuadros.filter((c, k) => k > 0 && c[1] < cuadros[k - 1][1]).map((c, k) => `${c[0]} ms: ${c[1]}`)
    expect(retrocesos).toEqual([])
  })

  test('llega a la última palabra de los párrafos leídos, con 2 palabras de tolerancia', () => {
    const cuadros: Cuadro[] = lectura.datos.cuadros
    const ultima = leidas - 1
    expect(ultima).toBeGreaterThan(10)
    const final = cuadros[cuadros.length - 1][1]
    expect(final, `termina en la palabra ${final}; la última leída es la ${ultima}`).toBeGreaterThanOrEqual(ultima - 2)
    // Y no se pasa a lo que no se leyó: el último párrafo está para que debajo siempre haya guion.
    expect(final).toBeLessThanOrEqual(ultima)
  })

  test('en la pausa de pensar de E2 el destacado no avanza más de 1 palabra', () => {
    const [desde, hasta] = lectura.datos.pausa as [number, number, number]
    expect(hasta - desde).toBeGreaterThan(2000)
    const alEmpezar = destacadoEn(lectura.datos.cuadros, desde)
    // Muestreado cada 16 ms -el paso del lazo-, no solo en los extremos: lo que importa es el camino.
    let mayor = alEmpezar
    for (let t = desde; t <= hasta; t += 16) mayor = Math.max(mayor, destacadoEn(lectura.datos.cuadros, t))
    expect(mayor - alEmpezar, `de ${alEmpezar} a ${mayor} entre ${desde} y ${hasta} ms`).toBeLessThanOrEqual(1)
  })

  test('el JSON trae los mismos campos que hoy', () => {
    expect(Object.keys(lectura)).toEqual(CAMPOS_LECTURA)
    const d = lectura.datos
    expect(Object.keys(d)).toEqual(CAMPOS_DATOS)
    expect(Number.isInteger(d.hastaMs)).toBe(true)
    expect(Number.isInteger(d.palabrasDestacadas)).toBe(true)
    for (const c of d.cuadros) expect(c.length === 2 && c.every(Number.isInteger)).toBe(true)
    expect(d.voz.length).toBe(leidas)
    for (const v of d.voz) expect(v.length === 2 && v.every(Number.isInteger)).toBe(true)
    expect(d.subtitulos.length).toBeGreaterThan(0)
    for (const s of d.subtitulos) {
      expect(s.length).toBe(3)
      for (const renglon of s[2]) for (const w of renglon) expect(typeof w[0] === 'string' && Number.isInteger(w[1]) && Number.isInteger(w[2])).toBe(true)
    }
    expect(d.pausa.length === 3 && d.pausa.every(Number.isInteger)).toBe(true)
    // Solo números y textos: nada de la lógica del motor viaja en el JSON.
    expect(JSON.stringify(d)).not.toMatch(/function|=>/)
  })
})
