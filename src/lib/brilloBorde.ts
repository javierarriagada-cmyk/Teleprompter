// EL BRILLO -como-las-mejores, bloque C, 21-12-2026, decisión de Javier: «los colores de Sigo, pero que sea ese
// efecto»-. Un borde de un pelo con cuatro manchas de color que giran en el sentido del reloj, una vuelta cada ~8 s,
// fundidas a gris entre ellas -ESPEC-BRILLO-21-dic.md, carpeta «Sigo - Duet»-. El dibujo está en Brillo.tsx y
// styles.css; aquí, quién brilla.
//
// Va en cuatro lugares: la ficha «Con la voz» cuando está elegida, la ficha de la cámara de Grabar -«Detrás», «Recuadro»
// u «Oculta», en dorado y marfil-, el botón de Sigo+ para quien no paga y la placa «Plus» para quien paga -y, en el editor,
// la tarjeta de «¿Te ayudo a empezar?», «ayuda»-. Cada lugar
// se anota mientras está a la vista y brilla solo el de más prioridad, CON UNA SOLA PAREJA QUE BRILLA JUNTA: «voz» y
// «camara». Con cualquiera de las dos a la vista, Sigo+ y «Plus» no brillan.
// -cuadro pequeño, 0.3, 22-12-2026, decisión de Javier del 21-12: en Grabar brillan los dos botones más importantes-.
// Antes: «Va en tres lugares: la ficha «Con la voz» cuando está elegida, el botón de Sigo+ para quien no paga y la placa
// «Plus» para quien paga. NUNCA DOS A LA VEZ EN LA MISMA PANTALLA: cada lugar se anota mientras está a la vista y
// brilla solo el de más prioridad. Si coinciden, gana «Con la voz».»

// -te-ayudo-a-empezar, 21-12-2026- Y la tarjeta de la pregunta de «¿Te ayudo a empezar?», que vive sola en el editor.
// -cuadro pequeño, 0.3, 22-12-2026- Y la ficha de la cámara. «ayuda» conserva su lugar en la regla, al final, y no brilla
// junto a ningún otro: la única pareja sigue siendo «voz» y «camara». Antes:
// export type LugarBrillo = 'voz' | 'sigoMas' | 'plus'
// export type LugarBrillo = 'voz' | 'sigoMas' | 'plus' | 'ayuda'  -te-ayudo-a-empezar, 21-12-2026-
export type LugarBrillo = 'voz' | 'camara' | 'sigoMas' | 'plus' | 'ayuda'

// Antes: export const PRIORIDAD_BRILLO: LugarBrillo[] = ['voz', 'sigoMas', 'plus']
// Antes: export const PRIORIDAD_BRILLO: LugarBrillo[] = ['voz', 'sigoMas', 'plus', 'ayuda']  -te-ayudo-a-empezar, 21-12-2026-
export const PRIORIDAD_BRILLO: LugarBrillo[] = ['voz', 'camara', 'sigoMas', 'plus', 'ayuda']

// La única pareja que brilla junta.
export const PAREJA_BRILLO: LugarBrillo[] = ['voz', 'camara']

// El de más prioridad entre los anotados -el primero de quienesBrillan-.
export function quienBrilla(anotados: Iterable<LugarBrillo>): LugarBrillo | null {
  const conjunto = new Set(anotados)
  for (const l of PRIORIDAD_BRILLO) if (conjunto.has(l)) return l
  return null
}

// Los que brillan ahora: el de más prioridad y, si es de la pareja, también el otro de la pareja que esté a la vista.
export function quienesBrillan(anotados: Iterable<LugarBrillo>): LugarBrillo[] {
  const conjunto = new Set(anotados)
  const primero = quienBrilla(conjunto)
  if (!primero) return []
  if (!PAREJA_BRILLO.includes(primero)) return [primero]
  return PAREJA_BRILLO.filter((l) => conjunto.has(l))
}

// Cuántos de cada lugar están a la vista -puede haber dos botones de Sigo+ montados, uno tapado-.
const cuenta = new Map<LugarBrillo, number>()
const oyentes = new Set<() => void>()
let actual: LugarBrillo | null = null
// -cuadro pequeño, 0.3, 22-12-2026- La lista entera de los que brillan; actual sigue siendo el primero.
let brillan: LugarBrillo[] = []

// Antes:
// function avisar() {
//   const anotados = [...cuenta.entries()].filter(([, n]) => n > 0).map(([l]) => l)
//   const nuevo = quienBrilla(anotados)
//   if (nuevo === actual) return
//   actual = nuevo
//   oyentes.forEach((o) => o())
// }
function avisar() {
  const anotados = [...cuenta.entries()].filter(([, n]) => n > 0).map(([l]) => l)
  const nuevos = quienesBrillan(anotados)
  if (nuevos.length === brillan.length && nuevos.every((l, i) => l === brillan[i])) return
  brillan = nuevos
  actual = nuevos[0] ?? null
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

// -cuadro pequeño, 0.3, 22-12-2026- ¿Brilla este lugar ahora? Con la pareja pueden ser dos.
export function brillaAhora(lugar: LugarBrillo): boolean {
  return brillan.includes(lugar)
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
  brillan = []
}
