import { describe, test, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import {
  RUTA_MARCA, RUTA_MARCA_CIRCULO, RUTA_MARCA_FORMADA, RUTA_MAIN_ACTIVITY, RUTA_CAPA_ARRANQUE,
  leerAnimaciones, sinComentariosJava, sinComentariosXml
} from './marcaArranque'

// -apertura, 22-12-2026, encargo de la apertura, punto 3- LA PARTE DE ANDROID, LEÍDA DESDE SUS ARCHIVOS. La regla de
// cuándo parte la animación y cuándo se va la capa tiene su prueba en Java -ReglaDeArranqueTest-; estas cuidan los
// dibujos, los tiempos y que MainActivity y la capa estén conectadas como dice el encargo. Nada de esto reemplaza
// mirarlo en un teléfono: el destello solo se ve ahí.

const raiz = process.cwd()
const leer = (ruta: string) => fs.readFileSync(ruta, 'utf8')

function bloque(xml: string, nombre: string): string {
  const m = new RegExp(`<(path|group)[^>]*android:name="${nombre}"[^>]*>`).exec(xml)
  if (!m) throw new Error(`No esta ${nombre}`)
  return m[0]
}

function atributos(b: string): Record<string, string> {
  const salida: Record<string, string> = {}
  for (const m of b.matchAll(/android:([A-Za-z]+)="([^"]*)"/g)) salida[m[1]] = m[2]
  return salida
}

describe('La apertura en Android', () => {
  test('la pantalla de Android muestra solo el círculo, quieto, idéntico a la línea con que parte la animación', () => {
    const circulo = sinComentariosXml(leer(RUTA_MARCA_CIRCULO))
    expect(circulo).not.toContain('animated-vector')
    expect((circulo.match(/<path/g) || []).length).toBe(1)
    const marca = leer(RUTA_MARCA)
    expect(atributos(bloque(circulo, 'linea'))).toEqual(atributos(bloque(marca, 'linea')))
    expect(atributos(bloque(circulo, 'linea')).strokeAlpha).toBe('1')
    // El mismo lienzo y la misma caja que la animación: el mismo lugar y el mismo tamaño.
    const caja = (xml: string) => /<vector[\s\S]*?>/.exec(xml)![0].match(/android:(width|height|viewportWidth|viewportHeight)="[^"]*"/g)
    expect(caja(circulo)).toEqual(caja(marca))
  })

  test('la marca formada es la animación en su último cuadro, y nada más', () => {
    const marca = leer(RUTA_MARCA)
    const formada = leer(RUTA_MARCA_FORMADA)
    const finales: Record<string, Record<string, string>> = {
      linea: { trimPathStart: '1' },
      nombre: { fillAlpha: '1' },
      lema_grupo: { translateY: '0' },
      lema: { fillAlpha: '1' },
      bola: { translateX: '0', translateY: '0' },
      punto: { fillAlpha: '1' }
    }
    for (const [nombre, valores] of Object.entries(finales)) {
      const enFormada = atributos(bloque(formada, nombre))
      expect(enFormada, nombre).toEqual({ ...atributos(bloque(marca, nombre)), ...valores })
    }
    // Y esos valores finales son los de los animadores.
    const anim = leerAnimaciones()
    expect(anim.linea.find((a) => a.propiedad === 'trimPathStart')!.valorFinal).toBe('1')
    for (const n of ['nombre', 'lema', 'punto']) expect(anim[n].find((a) => a.propiedad === 'fillAlpha')!.valorFinal).toBe('1')
    expect(anim.lema_grupo[0].valorFinal).toBe('0')
    expect((anim.bola[0].trayecto || '').trim().endsWith('0,0')).toBe(true)
  })

  test('los tiempos de la animación son los de hoy por 0,72', () => {
    const anim = leerAnimaciones()
    const tramo = (t: string, p: string) => {
      const a = anim[t].find((x) => x.propiedad === p)!
      return [a.desde, a.hasta]
    }
    expect(tramo('punto', 'fillAlpha')).toEqual([108, 151])
    expect(tramo('bola', 'traslado')).toEqual([108, 828])
    expect(tramo('linea', 'trimPathStart')).toEqual([108, 696])
    expect(tramo('lema', 'fillAlpha')).toEqual([468, 828])
    expect(tramo('lema_grupo', 'translateY')).toEqual([468, 828])
    expect(tramo('nombre', 'fillAlpha')).toEqual([648, 900])
  })

  test('MainActivity: sin retener la pantalla de Android, la quita al instante y pone la capa encima de la página', () => {
    const java = sinComentariosJava(leer(RUTA_MAIN_ACTIVITY))
    expect(java).not.toContain('setKeepOnScreenCondition')
    expect(java).not.toContain('DURACION_MARCA_MS')
    const salida = /setOnExitAnimationListener\(proveedor -> \{([\s\S]*?)\n        \}\);/.exec(java)
    expect(salida, 'no está el oyente de la salida').not.toBeNull()
    expect(salida![1]).toContain('proveedor.getIconView()')
    expect(salida![1]).toContain('alSalirLaPantallaDeAndroid(icono)')
    expect(salida![1]).toContain('proveedor.remove()')
    expect(salida![1], 'la pantalla de Android vuelve a desvanecerse').not.toMatch(/animate\(\)|setDuration/)
    // La capa, después de super.onCreate -ahí está la página- y cancelada al destruirse la actividad.
    expect(java).toMatch(/super\.onCreate\(savedInstanceState\);[\s\S]*?new CapaDeArranque\(this, [\s\S]*?savedInstanceState != null\)/)
    expect(java).toMatch(/public void onDestroy\(\) \{[\s\S]*?miCapa\.cancelar\(\)[\s\S]*?super\.onDestroy\(\)/)
    // El aviso de la web llega por otro hilo: pasa al hilo principal antes de tocar la capa.
    expect(java).toMatch(/notificarListo\(\) \{[\s\S]*?Looper\.getMainLooper\(\)[\s\S]*?alAvisarLaWeb\(\)/)
  })

  test('la capa: fondo de @color/fondo_arranque, 288 dp, tapa los toques, TalkBack no la lee y mide con uptimeMillis', () => {
    const capa = sinComentariosJava(leer(RUTA_CAPA_ARRANQUE))
    expect(capa).toContain('getColor(R.color.fondo_arranque)')
    expect(capa, 'el color va escrito a mano').not.toMatch(/0x[Ff]{2}151312|#151312/)
    expect(capa).toMatch(/LADO_DP = 288/)
    expect(capa).toContain('setClickable(true)')
    expect(capa).toContain('IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS')
    expect(capa).toContain('SystemClock.uptimeMillis()')
    expect(capa).not.toContain('System.currentTimeMillis')
    // La capa se quita dentro del aviso de página pintada, y al quitarla se resuelve listo().
    expect(capa).toMatch(/onComplete\(long id\) \{[\s\S]*?hacer\(regla\.alPintarseLaPagina\(id\)\)/)
    expect(capa).toMatch(/private void quitar\(\) \{[\s\S]*?removeView\(capa\)[\s\S]*?ArranquePlugin\.resolverListo\(\)/)
    // Al cancelarse no queda ninguna espera.
    expect(capa).toMatch(/void cancelar\(\) \{[\s\S]*?handler\.removeCallbacksAndMessages\(null\)/)
  })

  test('el color de la capa es el del arranque y el de la entrada de la web', () => {
    const colores = leer(path.join(raiz, 'android/app/src/main/res/values/colors.xml'))
    expect(colores).toContain('<color name="fondo_arranque">#151312</color>')
  })
})
