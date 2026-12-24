// EL ANCHO DE UN RENGLÓN DE SUBTÍTULO, MEDIDO CON LA LETRA DE VERDAD -tarea 87, 04-10-2026, aprobado
// por Javier-. El visor achica la letra de un subtítulo cuyo renglón más ancho pasa del 88 % de la
// imagen, como el archivo -UbicacionSubtitulos.letraQueCabe, que mide con Paint.measureText-. Aquí se
// mide con un canvas -measureText- con la misma letra del sistema que usa la capa: Roboto, 700 en
// amarillo y rojo y 400 en formal. Sin dependencias nuevas.
// Devuelve null si no se puede medir -sin canvas, o en jsdom, que no lo implementa-: entonces el visor
// deja la letra sin ajuste, como antes.
let ctx: CanvasRenderingContext2D | null | undefined
function contexto(): CanvasRenderingContext2D | null {
  if (ctx !== undefined) return ctx
  try {
    if (typeof document === 'undefined' || (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent))) ctx = null
    else ctx = document.createElement('canvas').getContext('2d')
  } catch {
    ctx = null
  }
  return ctx
}

// El ancho, en px, del renglón más ancho a la letra "letra". Los renglones van con sus palabras
// unidas por un espacio, como los dibuja la capa y como los suma anchoDe en CapaDeSubtitulos.java.
export function anchoDelRenglonMasAncho(renglones: string[], letra: number, negrita: boolean): number | null {
  const c = contexto()
  if (!c) return null
  c.font = `${negrita ? 700 : 400} ${letra}px Roboto, sans-serif`
  let max = 0
  for (const r of renglones) max = Math.max(max, c.measureText(r).width)
  return max
}

// -subtítulos y color, 24-12-2026, parte 2- EL MEDIDOR DE LOS ESTILOS NUEVOS: con la letra que viaja en la app
// -fuenteCss de dibujoSubtitulo.ts, las familias de @font-face en styles.css-, la misma que mide Android con
// Paint.measureText -CapaDeSubtitulos.medir-. null si no hay canvas, como arriba: sin medida, el visor no dibuja.
export function medidorDeSubtitulos(): ((texto: string, fuente: string) => number) | null {
  const c = contexto()
  if (!c) return null
  return (texto: string, fuente: string) => {
    c.font = fuente
    return c.measureText(texto).width
  }
}

// -parte 2- LA LETRA SE CARGA ANTES DE MEDIR. Un canvas que mide antes de que llegue la letra mide con otra, y
// el renglón queda armado con anchos que no son los del archivo. Una sola vez; true cuando las tres están.
let cargando: Promise<boolean> | null = null
export function cargarLetrasDeSubtitulos(fuentes: string[]): Promise<boolean> {
  if (cargando) return cargando
  const f = typeof document !== 'undefined' ? (document as Document & { fonts?: FontFaceSet }).fonts : undefined
  if (!f || typeof f.load !== 'function') return (cargando = Promise.resolve(false))
  cargando = Promise.all(fuentes.map((x) => f.load(x)))
    .then((r) => r.every((caras) => caras.length > 0))
    .catch((e) => {
      console.warn('[subtítulos] no se pudo cargar la letra de los subtítulos:', e)
      return false
    })
  return cargando
}
