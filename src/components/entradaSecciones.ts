// LA PORTADA APARECE DETRÁS DEL LOGO, DE ABAJO HACIA ARRIBA -apertura, 22-12-2026, encargo de la apertura, punto 4-.
//
// Hasta hoy la portada entera -.portada-cuerpo- subía 10 px y aparecía junto con el fondo de la entrada, y el logo,
// subiendo hacia la barra, cruzaba por encima del título del guion ya visible. Ahora cada sección de la portada -cada
// hijo de .portada-cuerpo- aparece cuando el borde de abajo del logo, que va subiendo, llega a 34 px por debajo del
// borde de arriba de esa sección. Las que ya están más abajo que el logo aparecen al empezar el viaje. El resultado
// es de abajo hacia arriba, con la tarjeta principal al final: el logo nunca pasa por encima de algo ya escrito.
//
// Aquí está solo la cuenta, sin documento, para probarla sola -aperturaViaje.test.ts-. Entrada.tsx mide y anima.

// Cuánto antes de que el logo llegue al borde de arriba de la sección aparece esta: 34 px por debajo de ese borde.
export const PX_ANTES_DEL_BORDE = 34
// Cada sección: 220 ms, ease-out, de transparente a visible, subiendo 12 px.
export const MS_SECCION_APARECE = 220
export const PX_SECCION_SUBE = 12

// La curva de la Y y de la escala del viaje -Entrada.tsx, curvaY-: cubic-bezier(.6, 0, .3, 1).
export const CURVA_Y_VIAJE: [number, number, number, number] = [0.6, 0, 0.3, 1]

function bezier(a: number, b: number, t: number): number {
  return 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t
}

// En qué fracción del tiempo -x, de 0 a 1- la curva llega a la fracción de camino -y- pedida. La curva sube siempre,
// así que basta con partir el intervalo por la mitad.
export function tiempoParaAvance(curva: [number, number, number, number], avance: number): number {
  if (avance <= 0) return 0
  if (avance >= 1) return 1
  const [x1, y1, x2, y2] = curva
  let bajo = 0
  let alto = 1
  for (let i = 0; i < 40; i++) {
    const t = (bajo + alto) / 2
    if (bezier(y1, y2, t) < avance) bajo = t
    else alto = t
  }
  const t = (bajo + alto) / 2
  return bezier(x1, x2, t)
}

export type MedidasViaje = {
  // El borde de abajo del logo al empezar el viaje y al llegar a la barra, en px de pantalla.
  abajoDesde: number
  abajoHasta: number
  // El borde de arriba de cada sección.
  arribaDeSecciones: number[]
  msViaje: number
}

// El retardo de cada sección, en ms desde que empieza el viaje. El borde de abajo del logo va de abajoDesde a
// abajoHasta con la curva de la Y -la escala usa la misma, así que el borde de abajo avanza con ella-.
export function retardosDeSecciones(m: MedidasViaje): number[] {
  const recorrido = m.abajoDesde - m.abajoHasta
  return m.arribaDeSecciones.map((arriba) => {
    const meta = arriba + PX_ANTES_DEL_BORDE
    // Ya está más abajo que el logo: aparece al empezar.
    if (m.abajoDesde <= meta || recorrido <= 0) return 0
    const avance = (m.abajoDesde - meta) / recorrido
    // El logo nunca llega tan arriba: aparece al terminar el viaje.
    if (avance >= 1) return m.msViaje
    return Math.round(tiempoParaAvance(CURVA_Y_VIAJE, avance) * m.msViaje)
  })
}
