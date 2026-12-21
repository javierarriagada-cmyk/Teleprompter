// EL BRILLO -como-las-mejores, bloque C, 21-12-2026, decisión de Javier: «los colores de Sigo, pero que sea ese
// efecto»-. Un borde de un pelo con cuatro manchas de color que giran en el sentido del reloj, una vuelta cada ~8 s,
// fundidas a gris entre ellas -ESPEC-BRILLO-21-dic.md, carpeta «Sigo - Duet»-. El dibujo está en Brillo.tsx y
// styles.css; aquí, quién brilla.
//
// Va en tres lugares: la ficha «Con la voz» cuando está elegida, el botón de Sigo+ para quien no paga y la placa
// «Plus» para quien paga. NUNCA DOS A LA VEZ EN LA MISMA PANTALLA: cada lugar se anota mientras está a la vista y
// brilla solo el de más prioridad. Si coinciden, gana «Con la voz».

// -te-ayudo-a-empezar, 21-12-2026- Y la tarjeta de la pregunta de «¿Te ayudo a empezar?», que vive sola en el editor. Antes:
// export type LugarBrillo = 'voz' | 'sigoMas' | 'plus'
export type LugarBrillo = 'voz' | 'sigoMas' | 'plus' | 'ayuda'

// Antes: export const PRIORIDAD_BRILLO: LugarBrillo[] = ['voz', 'sigoMas', 'plus']
export const PRIORIDAD_BRILLO: LugarBrillo[] = ['voz', 'sigoMas', 'plus', 'ayuda']

export function quienBrilla(anotados: Iterable<LugarBrillo>): LugarBrillo | null {
  const conjunto = new Set(anotados)
  for (const l of PRIORIDAD_BRILLO) if (conjunto.has(l)) return l
  return null
}

// Cuántos de cada lugar están a la vista -puede haber dos botones de Sigo+ montados, uno tapado-.
const cuenta = new Map<LugarBrillo, number>()
const oyentes = new Set<() => void>()
let actual: LugarBrillo | null = null

function avisar() {
  const anotados = [...cuenta.entries()].filter(([, n]) => n > 0).map(([l]) => l)
  const nuevo = quienBrilla(anotados)
  if (nuevo === actual) return
  actual = nuevo
  oyentes.forEach((o) => o())
}

export function anotarBrillo(lugar: LugarBrillo): () => void {
  cuenta.set(lugar, (cuenta.get(lugar) || 0) + 1)
  avisar()
  let soltado = false
  return () => {
    if (soltado) return
    soltado = true
    cuenta.set(lugar, Math.max(0, (cuenta.get(lugar) || 0) - 1))
    avisar()
  }
}

export function brilloActual(): LugarBrillo | null {
  return actual
}

export function suscribirBrillo(o: () => void): () => void {
  oyentes.add(o)
  return () => {
    oyentes.delete(o)
  }
}

// Solo para las pruebas.
export function reiniciarBrilloParaPruebas(): void {
  cuenta.clear()
  actual = null
}
