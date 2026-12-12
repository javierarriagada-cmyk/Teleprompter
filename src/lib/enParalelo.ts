// VARIAS LLAMADAS AL TELÉFONO A LA VEZ, CON TOPE -encargo 3, arranque en frío, 12-12-2026-.
//
// Al arrancar, Sigo mira cada toma con una llamada al lado nativo: lee su sidecar y pregunta si su
// video sigue en la galería. Hasta hoy se hacían de a una: la siguiente esperaba que volviera la
// anterior, y cada vuelta por el puente de Capacitor cuesta lo mismo aunque el trabajo sea mínimo.
// Con muchas tomas, esa espera se suma a lo que tarda en irse la pantalla de arranque.
//
// enParalelo corre fn sobre cada elemento con hasta `tope` llamadas en curso, y devuelve los
// resultados EN EL MISMO ORDEN de la lista, como el for de antes. El tope evita mandar cientos de
// mensajes juntos al puente. Si una llamada falla, falla todo, como fallaba el for: quien llama
// atrapa los errores dentro de fn, igual que antes.
export async function enParalelo<T, R>(
  elementos: readonly T[],
  tope: number,
  fn: (elemento: T, indice: number) => Promise<R>
): Promise<R[]> {
  const resultados = new Array<R>(elementos.length)
  const cuantos = Math.max(1, Math.min(Math.floor(tope) || 1, elementos.length))
  let siguiente = 0
  async function trabajador(): Promise<void> {
    while (siguiente < elementos.length) {
      const i = siguiente++
      resultados[i] = await fn(elementos[i], i)
    }
  }
  const trabajadores: Promise<void>[] = []
  for (let k = 0; k < cuantos; k++) trabajadores.push(trabajador())
  await Promise.all(trabajadores)
  return resultados
}

// Cuántas llamadas al lado nativo puede tener en curso el arranque. Ocho alcanza para que la espera
// de cada vuelta por el puente se solape con las otras, sin llenar la cola con todas las tomas.
export const TOPE_LLAMADAS_ARRANQUE = 8
