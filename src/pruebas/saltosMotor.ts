// LOS SALTOS DEL MOTOR EN EL BANCO -motor-ventana, 15-12-2026-.
//
// Hasta hoy el banco repetía cada toma metiendo como arrastre a mano todo salto del teléfono de más de
// SALTO_A_MANO palabras -repetidor.ts, 'deducidos'-: el motor repetido iba donde había ido el del teléfono y el
// banco no veía ningún salto del motor, ni bueno ni falso. Con arrastres 'anotados' solo entran los que el
// registro anota -'seguidor irAToken'-, y aquí se miran los movimientos grandes de la pantalla repetida:
//
//   - MOVIMIENTO LEJANO: de un paso al siguiente la pantalla se mueve más de ADELANTE_LEJOS palabras hacia
//     adelante o más de ATRAS_LEJOS hacia atrás -mostrar, modelo.ts: CERCA y ATRAS_MAX-. Lo que el dedo movió se
//     anota aparte. Entre ATRAS_VISIBLE y ATRAS_MAX hacia atrás es la relectura de G4 B3: se cuenta aparte.
//   - BUENO O FALSO, contra la vara -scripts/vara.ts: dónde estaba de verdad la voz, palabra por palabra-:
//       hacia adelante es bueno si la voz lee en orden en el lugar nuevo -LEE_EN_ORDEN palabras entre 3 antes y
//       30 después del destino, de 8 s antes a 25 s después- y además, 3 s después del salto, la voz ya está ahí
//       -a ADELANTE_LEJOS o menos del destino, o más allá-. Sin lo segundo, una pantalla que se adelanta mientras el
//       lector improvisa, o que salta a un renglón que el lector alcanza leyendo 10 s después, contaba como buena
//       -lectura de 80 min, 12:41, 711 → 740 con el lector en 714-. Una cita corta -unas 4 palabras- no llega.
//       hacia atrás de más de ATRAS_LEJOS: si la vara tiene ahí un salto hacia atrás de la voz -saltos_naturales-
//       a 30 s y 15 palabras del movimiento, es un reinicio, salvo que la voz salte de vuelta a 40 palabras de
//       donde salió en los 120 s siguientes -eso es una cita, y es falso-. Si no, y 3 s después la voz está a
//       ADELANTE_LEJOS o menos del destino, es una CORRECCIÓN: la pantalla vuelve adonde se lee después de un salto
//       falso hacia adelante -80 min, 40:13, 2556 → 2428-. Si no, falso. Los reinicios quedan para el dedo
//       -decidido el 15-12-2026- y se informan aparte.
//   - SEGUNDOS LEJOS de un salto falso: hacia atrás, hasta que la pantalla vuelve a ATRAS_LEJOS palabras de donde
//     estaba -a la mitad del salto si fue más corto-; hacia adelante, hasta que la voz alcanza la pantalla
//     -ADELANTE_LEJOS- o la pantalla vuelve. En los dos, también si el dedo la mueve o hace otro movimiento lejano.
//     Si nada de eso pasa, hasta el final de la toma.
//   - QUIETA EN RELECTURAS E IMPROVISACIONES: los movimientos lejanos durante una relectura -vara, relecturas- o
//     una improvisación -vara, fuera-, con 2 s de holgura al final.
//
// Los buenos de una variante se comparan con los del motor de hoy -compararBuenos-: perdido si la variante no
// hace un movimiento al mismo lugar -±ADELANTE_LEJOS palabras- entre 5 s antes y 30 s después; atrasado si lo
// hace más de 250 ms después.

export const ADELANTE_LEJOS = 8
export const ATRAS_LEJOS = 20
export const ATRAS_VISIBLE = 12
export const LEE_EN_ORDEN = 6
export const ATRASO_TOLERADO_MS = 250

// Lo que se usa de la vara: dónde dijo cada palabra, los saltos de la voz, las relecturas y lo improvisado.
export type VaraSaltos = {
  ocurrencias: Array<{ tok: number; ini: number }>
  saltos_naturales: Array<{ ms: number; de_tok: number; a_tok: number; palabras: number }>
  relecturas: Array<{ desde: number; hasta: number }>
  fuera: Array<{ desde: number; hasta: number }>
}

export type PasoSerie = { ms: number; pos: number; aMano?: boolean }

export type TipoMovimiento = 'bueno' | 'falso' | 'reinicio' | 'correccion' | 'relectura' | 'mano'
export type Movimiento = { ms: number; de: number; a: number; tipo: TipoMovimiento; segundosLejos: number }

export type SaltosToma = {
  movimientos: Movimiento[]
  buenos: number
  falsos: number
  segundosFalsos: number
  reinicios: number
  correcciones: number         // la pantalla vuelve adonde se lee después de un salto falso hacia adelante
  relecturasPantalla: number   // la pantalla volvió a una relectura -ATRAS_VISIBLE a ATRAS_LEJOS-
  relecturasVoz: number        // relecturas de la vara
  relecturasConSalto: number   // de esas, en cuántas la pantalla hizo un movimiento lejano
  fueraVoz: number             // improvisaciones de la vara
  fueraConSalto: number        // de esas, en cuántas la pantalla hizo un movimiento lejano
}

// Cuántas palabras seguidas -cada una 1 a 4 después de la anterior- dijo la voz en [desde, hasta] del guion
// entre t0 y t1, la racha más larga.
function rachaEnOrden(v: VaraSaltos, desde: number, hasta: number, t0: number, t1: number): number {
  let mejor = 0
  let racha = 0
  let prev = Number.NaN
  for (const o of v.ocurrencias) {
    if (o.ini < t0 || o.ini > t1 || o.tok < desde || o.tok > hasta) continue
    if (Number.isFinite(prev) && o.tok > prev && o.tok - prev <= 4) racha++
    else if (!(Number.isFinite(prev) && o.tok === prev)) racha = 1
    prev = o.tok
    if (racha > mejor) mejor = racha
  }
  return mejor
}

// 'reinicio' si la voz saltó atrás ahí y siguió; 'cita' si saltó y volvió; null si la voz no saltó ahí.
function saltoAtrasDeLaVoz(v: VaraSaltos, ms: number, a: number): 'reinicio' | 'cita' | null {
  let r: 'reinicio' | 'cita' | null = null
  for (const s of v.saltos_naturales) {
    if (s.palabras >= -ATRAS_LEJOS) continue
    if (Math.abs(s.ms - ms) > 30000 || Math.abs(s.a_tok - a) > 15) continue
    // una cita vuelve de un salto adonde estaba; un reinicio vuelve a leer en orden hasta ahí, sin saltar
    const volvio = v.saltos_naturales.some((t) => t.ms > s.ms && t.ms <= s.ms + 120000 && t.palabras > ATRAS_LEJOS && Math.abs(t.a_tok - s.de_tok) <= 40)
    if (!volvio) return 'reinicio'
    r = 'cita'
  }
  return r
}

// Dónde está la voz en ms: la última palabra que la vara ubicó hasta ese momento.
function lectorEn(oc: Array<{ tok: number; ini: number }>, ms: number): number {
  let lo = 0
  let hi = oc.length - 1
  let i = -1
  while (lo <= hi) {
    const m = (lo + hi) >> 1
    if (oc[m].ini <= ms) {
      i = m
      lo = m + 1
    } else hi = m - 1
  }
  return i < 0 ? Number.NaN : oc[i].tok
}

export function medirSaltos(serie: PasoSerie[], vara: VaraSaltos): SaltosToma {
  const movimientos: Movimiento[] = []
  const oc = [...vara.ocurrencias].sort((x, y) => x.ini - y.ini)
  for (let k = 1; k < serie.length; k++) {
    const de = serie[k - 1].pos
    const a = serie[k].pos
    const d = a - de
    if (serie[k].aMano) {
      if (Math.abs(d) > 0.5) movimientos.push({ ms: serie[k].ms, de, a, tipo: 'mano', segundosLejos: 0 })
      continue
    }
    if (d <= ADELANTE_LEJOS && d >= -ATRAS_VISIBLE) continue
    let tipo: TipoMovimiento
    const lector3s = lectorEn(oc, serie[k].ms + 3000)
    if (d > ADELANTE_LEJOS) {
      const lee = rachaEnOrden(vara, Math.floor(a) - 3, Math.floor(a) + 30, serie[k].ms - 8000, serie[k].ms + 25000)
      tipo = lee >= LEE_EN_ORDEN && lector3s >= a - ADELANTE_LEJOS ? 'bueno' : 'falso'
    } else if (d >= -ATRAS_LEJOS) tipo = 'relectura'
    else {
      const voz = saltoAtrasDeLaVoz(vara, serie[k].ms, a)
      if (voz === 'reinicio') tipo = 'reinicio'
      else if (voz === 'cita') tipo = 'falso'
      // La pantalla llega adonde la voz ya va leyendo en orden: alcanza al lector, no es un salto falso.
      // Caso: 6b354819 de ingles-27-sep, 3:21, 252 → 178, con la voz leyendo 170-186 en orden; antes
      // se contaba falso con 17 s lejos.
      else if (Math.abs(lector3s - a) <= ADELANTE_LEJOS || rachaEnOrden(vara, Math.floor(a) - 10, Math.floor(a) + 30, serie[k].ms - 10000, serie[k].ms + 10000) >= LEE_EN_ORDEN) tipo = 'correccion'
      else tipo = 'falso'
    }
    let segundosLejos = 0
    if (tipo === 'falso' && d > 0) {
      // hacia adelante: hasta que la voz alcanza la pantalla, o la pantalla vuelve
      let fin = serie[serie.length - 1].ms
      for (let j = k + 1; j < serie.length; j++) {
        const dj = serie[j].pos - serie[j - 1].pos
        if (serie[j].aMano || lectorEn(oc, serie[j].ms) >= serie[j].pos - ADELANTE_LEJOS || serie[j].pos - de <= ADELANTE_LEJOS || dj > ADELANTE_LEJOS || dj < -ATRAS_VISIBLE) {
          fin = serie[j].ms
          break
        }
      }
      segundosLejos = (fin - serie[k].ms) / 1000
    } else if (tipo === 'falso') {
      // de vuelta: a ATRAS_LEJOS de donde estaba, o a ADELANTE_LEJOS si el salto fue más corto que eso
      const cerca = Math.min(ATRAS_LEJOS, Math.abs(d) / 2)
      let fin = serie[serie.length - 1].ms
      for (let j = k + 1; j < serie.length; j++) {
        const dj = serie[j].pos - serie[j - 1].pos
        if (serie[j].aMano || Math.abs(serie[j].pos - de) <= cerca || dj > ADELANTE_LEJOS || dj < -ATRAS_VISIBLE) {
          fin = serie[j].ms
          break
        }
      }
      segundosLejos = (fin - serie[k].ms) / 1000
    }
    movimientos.push({ ms: serie[k].ms, de, a, tipo, segundosLejos })
  }
  const lejanos = movimientos.filter((m) => m.tipo === 'bueno' || m.tipo === 'falso' || m.tipo === 'reinicio' || m.tipo === 'correccion')
  const conSalto = (tramos: Array<{ desde: number; hasta: number }>) =>
    tramos.filter((t) => lejanos.some((m) => m.ms >= t.desde && m.ms <= t.hasta + 2000)).length
  return {
    movimientos,
    buenos: movimientos.filter((m) => m.tipo === 'bueno').length,
    falsos: movimientos.filter((m) => m.tipo === 'falso').length,
    segundosFalsos: movimientos.reduce((s, m) => s + m.segundosLejos, 0),
    reinicios: movimientos.filter((m) => m.tipo === 'reinicio').length,
    correcciones: movimientos.filter((m) => m.tipo === 'correccion').length,
    relecturasPantalla: movimientos.filter((m) => m.tipo === 'relectura').length,
    relecturasVoz: vara.relecturas.length,
    relecturasConSalto: conSalto(vara.relecturas),
    fueraVoz: vara.fuera.length,
    fueraConSalto: conSalto(vara.fuera)
  }
}

export type ComparacionBuenos = {
  perdidos: Movimiento[]
  dentroDeReinicio: Movimiento[]
  atrasados: Array<{ hoy: Movimiento; atrasoMs: number }>
  adelantados: number
}

// Los saltos buenos del motor de hoy, uno por uno, en la serie de la variante: cuándo llega la pantalla a
// ADELANTE_LEJOS palabras del destino -de un salto o de a poco-, entre 5 s antes y 30 s después.
export function compararBuenos(hoy: Movimiento[], variante: PasoSerie[]): ComparacionBuenos {
  const perdidos: Movimiento[] = []
  const dentroDeReinicio: Movimiento[] = []
  const atrasados: ComparacionBuenos['atrasados'] = []
  let adelantados = 0
  for (const b of hoy.filter((m) => m.tipo === 'bueno')) {
    // un bueno de hoy que va a más de ATRAS_LEJOS detrás de la pantalla de la variante es parte de un reinicio que
    // la variante dejó al dedo: se cuenta aparte
    const antes = [...variante].reverse().find((p) => p.ms <= b.ms)
    if (antes && antes.pos - b.a > ATRAS_LEJOS) {
      dentroDeReinicio.push(b)
      continue
    }
    const llega = variante.find((p) => p.ms >= b.ms - 5000 && p.ms <= b.ms + 30000 && Math.abs(p.pos - b.a) <= ADELANTE_LEJOS)
    if (!llega) {
      perdidos.push(b)
      continue
    }
    const atraso = llega.ms - b.ms
    if (atraso > ATRASO_TOLERADO_MS) atrasados.push({ hoy: b, atrasoMs: atraso })
    else if (atraso < -ATRASO_TOLERADO_MS) adelantados++
  }
  return { perdidos, dentroDeReinicio, atrasados, adelantados }
}
