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
//   -motor-banda, 17-12-2026- REGLA NUEVA PARA ATRÁS: un retroceso de la pantalla de más de ATRAS_LEJOS que no hizo
//     el dedo es FALSO, siempre. La regla de arriba -reinicio y corrección- se sigue calculando y queda en 'antes'
//     para el informe, pero ya no cuenta. Por qué: el 17-12 -moto, 1:47- el lector iba en el token 113 y repitió
//     de memoria las 21 palabras del primer verso; la pantalla volvió a 25 a los 88,7 s y esta clasificación la
//     contó como corrección -la voz leía en orden ahí: estaba citando-. Sin el motor de la ventana, el mismo caso
//     contaba como reinicio a los 79,6 s -la voz nunca volvió: el lector se calló y usó el dedo-. La vara no
//     distingue una cita larga de un reinicio hasta que el lector sigue; la pantalla no puede esperar a saberlo.
//     Los reinicios -decidido el 15-12-2026- son del dedo. Antes: reinicio y corrección no contaban como falsos.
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
// antes: lo que decía la regla vieja de atrás -reinicio o correccion- cuando la nueva lo cuenta falso. Antes: no existía
export type Movimiento = { ms: number; de: number; a: number; tipo: TipoMovimiento; segundosLejos: number; antes?: TipoMovimiento }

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

// -motor-banda, revisión- lo más adelante que leyó la voz entre desde y hasta -ms-; NaN si no leyó. Antes: no existía
function maxVoz(oc: Array<{ tok: number; ini: number }>, desde: number, hasta: number): number {
  let m = Number.NaN
  for (const o of oc) if (o.ini >= desde && o.ini <= hasta && !(o.tok <= m)) m = o.tok
  return m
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

// -motor-banda, revisión- LAS ACOTACIONES NO SE DICEN. hablados[t]: cuántos tokens dichos -sin acotaciones- hay
// antes del token t. Con él la distancia de un movimiento se cuenta en palabras dichas: la pantalla que pasa sobre un
// verso entre corchetes avanza 20 o 30 tokens y el lector solo 3 palabras -toma-25 y toma-34: 46 «falsos» hacia
// adelante de hoy y de la banda eran eso-. Sin hablados, en tokens, como antes. Antes: siempre en tokens
export function enHablados(hablados: number[] | undefined, pos: number): number {
  if (!hablados || !hablados.length) return pos
  const t = Math.max(0, Math.min(hablados.length - 1, Math.floor(pos)))
  return hablados[t] + (pos - Math.floor(pos))
}
export function contarHablados(esAcotacion: boolean[]): number[] {
  const h: number[] = []
  let n = 0
  for (const a of esAcotacion) {
    h.push(n)
    if (!a) n++
  }
  h.push(n)
  return h
}

export function medirSaltos(serie: PasoSerie[], vara: VaraSaltos, hablados?: number[]): SaltosToma {
  const movimientos: Movimiento[] = []
  const oc = [...vara.ocurrencias].sort((x, y) => x.ini - y.ini)
  for (let k = 1; k < serie.length; k++) {
    const de = serie[k - 1].pos
    const a = serie[k].pos
    const d0 = a - de
    // -motor-banda, revisión- la distancia en palabras dichas -enHablados-. Antes: const d = a - de
    const d = hablados ? enHablados(hablados, a) - enHablados(hablados, de) : d0
    if (serie[k].aMano) {
      if (Math.abs(d0) > 0.5) movimientos.push({ ms: serie[k].ms, de, a, tipo: 'mano', segundosLejos: 0 })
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
    // -motor-banda- la regla nueva: atrás de ATRAS_LEJOS sin el dedo es falso. Antes: reinicio y correccion quedaban
    // -motor-banda, revisión- una corrección de verdad es la pantalla que vuelve a la voz después de haberse ido
    // adelante: en los 30 s antes, la voz no llegó a ADELANTE_LEJOS de donde estaba la pantalla. Esa no es falsa
    // -se contaba dos veces: el salto falso adelante y su vuelta-. Si la voz sí estuvo con la pantalla, el retroceso
    // la sacó de donde se leía -la cita del 17-12: la voz iba en 113 a los 78 s- y es falso. Antes: toda
    // corrección de más de ATRAS_LEJOS era falsa
    const vozMax = maxVoz(oc, serie[k].ms - 30000, serie[k].ms)
    const adelantada = Number.isFinite(vozMax) && vozMax < de - ADELANTE_LEJOS
    let antes: TipoMovimiento | undefined
    if (d < -ATRAS_LEJOS && (tipo === 'reinicio' || (tipo === 'correccion' && !adelantada))) {
      antes = tipo
      tipo = 'falso'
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
    movimientos.push({ ms: serie[k].ms, de, a, tipo, segundosLejos, ...(antes ? { antes } : {}) })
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

// -motor-banda, 17-12-2026- PERDIDO Y VUELTO SOLO. Un tramo en que la pantalla está a más de ATRAS_LEJOS palabras
// de donde lee la voz -atrás o adelante- mientras la voz lee el guion -la vara ubicó una palabra en los últimos
// VOZ_RECIENTE_MS-, por PERDIDO_MIN_MS o más. Termina cuando la pantalla vuelve a ADELANTE_LEJOS o menos de la voz:
// VUELTO SOLO si el dedo no la movió en el tramo, AL DEDO si la movió; SIN VOLVER si la toma termina antes. Lo que
// se quiere saber de la banda: si el motor que hoy se pierde y vuelve solo sigue volviendo con el tramo.
// Límite: la vara pone a la voz donde calzan las palabras; en una cita larga dicha de memoria la pone en el pasaje
// citado, y una pantalla quieta cuenta ahí como perdida -17-12, 1:18 a 1:31-.
export const PERDIDO_MIN_MS = 2000
export const VOZ_RECIENTE_MS = 3000
// -motor-banda, revisión- los segundos son de voz: una pausa o una improvisación sin palabras del guion no suma
// -antes sumaba todo, hasta que la pantalla volvía-. Y el tramo en que la pantalla no se movió y la voz volvió a
// ella se separa: CITA si la voz volvió de un salto -vara, saltos_naturales: el lector citaba y la pantalla estaba
// bien-, ESPERA si volvió leyendo en orden -un reinicio: la pantalla esperó a que el lector llegara-. Antes: los
// dos eran 'solo'
export type FinPerdida = 'solo' | 'espera' | 'cita' | 'dedo' | 'sin volver'
export type Perdidas = { tramos: number; vueltoSolo: number; espera: number; cita: number; alDedo: number; sinVolver: number; segundos: number; segundosEspera: number; segundosCita: number; lista: Array<{ ms: number; hastaMs: number; fin: FinPerdida; peor: number; segundos: number }> }

export function medirPerdidas(serie: PasoSerie[], vara: VaraSaltos, hablados?: number[]): Perdidas {
  const oc = [...vara.ocurrencias].sort((x, y) => x.ini - y.ini)
  const r: Perdidas = { tramos: 0, vueltoSolo: 0, espera: 0, cita: 0, alDedo: 0, sinVolver: 0, segundos: 0, segundosEspera: 0, segundosCita: 0, lista: [] }
  let desde = Number.NaN
  let dedo = false
  let peor = 0
  let conVoz = 0 // ms de voz dentro del tramo
  let ultimo = Number.NaN // ms de la última muestra con voz
  let posDesde = 0
  let movio = false
  const cerrar = (hasta: number, fin0: 'solo' | 'dedo' | 'sin volver', posHasta: number) => {
    if (conVoz >= PERDIDO_MIN_MS) {
      let fin: FinPerdida = fin0
      if (fin0 === 'solo' && !movio && Math.abs(posHasta - posDesde) <= ADELANTE_LEJOS) {
        const salto = vara.saltos_naturales.some((t) => t.ms >= desde && t.ms <= hasta + 1000 && Math.abs(t.a_tok - posHasta) <= ATRAS_LEJOS)
        fin = salto ? 'cita' : 'espera'
      }
      const seg = conVoz / 1000
      r.tramos++
      if (fin === 'solo') r.vueltoSolo++
      else if (fin === 'espera') r.espera++
      else if (fin === 'cita') r.cita++
      else if (fin === 'dedo') r.alDedo++
      else r.sinVolver++
      if (fin === 'cita') r.segundosCita += seg
      else r.segundos += seg
      if (fin === 'espera') r.segundosEspera += seg
      r.lista.push({ ms: desde, hastaMs: hasta, fin, peor, segundos: seg })
    }
    desde = Number.NaN
    dedo = false
    peor = 0
    conVoz = 0
    movio = false
  }
  for (const p of serie) {
    if (Number.isFinite(desde) && p.aMano) dedo = true
    if (Number.isFinite(desde) && Math.abs(p.pos - posDesde) > ADELANTE_LEJOS) movio = true
    const i = ultimaHasta(oc, p.ms)
    if (i < 0 || p.ms - oc[i].ini > VOZ_RECIENTE_MS) continue
    const gap = enHablados(hablados, p.pos) - enHablados(hablados, oc[i].tok) // -revisión- en palabras dichas
    if (Number.isFinite(desde) && Number.isFinite(ultimo) && p.ms - ultimo <= VOZ_RECIENTE_MS) conVoz += p.ms - ultimo
    ultimo = p.ms
    if (!Number.isFinite(desde)) {
      if (gap < -ATRAS_LEJOS || gap > ATRAS_LEJOS) {
        desde = p.ms
        peor = gap
        posDesde = p.pos
        conVoz = 0
      }
    } else {
      if (Math.abs(gap) > Math.abs(peor)) peor = gap
      if (Math.abs(gap) <= ADELANTE_LEJOS) cerrar(p.ms, dedo ? 'dedo' : 'solo', p.pos)
    }
  }
  if (Number.isFinite(desde) && serie.length) cerrar(serie[serie.length - 1].ms, dedo ? 'dedo' : 'sin volver', serie[serie.length - 1].pos)
  return r
}
function ultimaHasta(oc: Array<{ tok: number; ini: number }>, ms: number): number {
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
  return i
}
