// -G6- El repetidor repite el modelo -el único motor de la voz, motorModelo.ts-. Antes repetía el motor viejo:
// import { tokenizarGuion } from './seguidor'
// import { crearSeguidor } from './seguidor'
// import { crearMotorDeAvance } from './avance'
// import { Conduccion, procesarFinal, procesarParcial } from './conduccion'
import { crearModelo, type Param } from './modelo'
import { crearMotorDelModelo } from './motorModelo'
import { detectarIdioma } from './detectarIdioma'
import { maximoDe } from './maximo'

export type EventoCorpus =
  | { ms: number; tipo: 'oyo'; texto: string; final: boolean }
  | { ms: number; tipo: 'cuadro'; posicion: number; calce: number }
  // -banco-largo, 17-10-2026- La fila 'cuadros' de la bitácora nueva: cuántos cuadros se dibujaron en
  // el tramo que termina en ms -diagnostico.ts-. Los registros de antes no la tienen.
  | { ms: number; tipo: 'cuadros'; n: number }
  // -motor-ventana, 15-12-2026- los arrastres anotados -'seguidor' 'irAToken', useSeguidor.ts- y los renglones
  // -primer token de cada renglón, TeleprompterView.recalcularGeometria-. Antes: no se leían
  | { ms: number; tipo: 'arrastre'; token: number }
  | { ms: number; tipo: 'renglones'; inicios: number[] }

export type Corpus = {
  guion: string          // el guion, reconstruido de la cabecera
  motor: string
  eventos: EventoCorpus[]
  // -motor-ventana- de la cabecera y de la fila 'pantalla', si están: la letra en px, dónde se lee y el alto del
  // contenedor del texto. Antes: no se leían
  letraPx?: number
  dondeLees?: string
  altoPantalla?: number
}

export type ResultadoRepeticion = {
  // -G6- con el modelo: cuántos 'oyo' hicieron subir el calce -lo que el motor anota en el registro-.
  // Antes: cuantos 'oyo' el seguidor logro ubicar
  ubicados: number
  totalOyo: number
  porcentajeUbicados: number
  adelantoMaximo: number    // max(posicion mostrada - ultimo calce)
  adelantoMedio: number
  cuadrosQuietos: number    // cuadros sin movimiento habiendo voz
  totalCuadros: number
  cambioVelocidadMaximo: number   // el tiron mas grande, en veces el ritmo base
  // -13-10-2026, banco del motor-: freno es st.motivoFreno, solo anotado -la vista lo usa para
  // decidir si compensa el renglon vivo y el banco lo necesita para simularlo-. No cambia nada.
  // Antes: serie: Array<{ ms: number; pos: number; calce: number; estado: string }>
  // -correccion-: aMano marca el cuadro donde se aplico un arrastre deducido -comoElTelefono-.
  // Antes: serie: Array<{ ms: number; pos: number; calce: number; estado: string; freno: string | null }>
  serie: Array<{ ms: number; pos: number; calce: number; estado: string; freno: string | null; aMano?: boolean }>
}

export function leerCorpus(texto: string): Corpus {
  const lineas = texto.split(/\r?\n/)
  let guionLineas: string[] = []
  let motor = ''
  let enGuion = false

  const eventos: EventoCorpus[] = []
  let letraPx: number | undefined
  let dondeLees: string | undefined
  let altoPantalla: number | undefined

  for (const line of lineas) {
    const trimmed = line.trim()
    if (trimmed.startsWith('# motor de voz:')) {
      motor = trimmed.replace('# motor de voz:', '').trim()
    }
    // -motor-ventana- «# letra: 24 px, serif» y «# donde lees: arriba» -cabeceraMotor.ts-
    const letra = trimmed.match(/^# letra:\s*([\d.]+)\s*px/)
    if (letra) letraPx = parseFloat(letra[1])
    const donde = trimmed.match(/^# donde lees:\s*(\S+)/)
    if (donde) dondeLees = donde[1]

    if (line.includes('---------- GUION, TAL CUAL SE LEYO ----------')) {
      enGuion = true
      continue
    }

    if (enGuion) {
      if (line.startsWith('# ---') || line.startsWith('#---')) {
        enGuion = false
        continue
      }
      if (line.startsWith('# | ')) {
        guionLineas.push(line.slice(4))
        continue
      } else if (line.startsWith('# |')) {
        guionLineas.push(line.slice(3))
        continue
      }
    }

    if (!line.startsWith('#') && line.includes('\t')) {
      const partes = line.split('\t')
      if (partes.length >= 3) {
        const ms = parseInt(partes[0].trim(), 10)
        const tipo = partes[1].trim()
        const detalle = partes[2].trim()

        if (tipo === 'oyo') {
          const isFinal = detalle.startsWith('FINAL:')
          const txt = isFinal ? detalle.slice(6).trim() : (detalle.startsWith('parcial:') ? detalle.slice(8).trim() : detalle)
          eventos.push({
            ms,
            tipo: 'oyo',
            texto: txt,
            final: isFinal
          })
        } else if (tipo === 'cuadro') {
          // pos=12.50 calce=12 scroll=340 freno=-
          let pos = 0
          let calce = 0
          const posMatch = detalle.match(/pos=([\d.]+)/)
          if (posMatch) pos = parseFloat(posMatch[1])
          const calceMatch = detalle.match(/calce=(\d+)/)
          if (calceMatch) calce = parseInt(calceMatch[1], 10)

          eventos.push({
            ms,
            tipo: 'cuadro',
            posicion: pos,
            calce
          })
        } else if (tipo === 'cuadros') {
          // -banco-largo- n=300 mediana=16 p95=18 max=34 sobre50=0
          const n = detalle.match(/n=(\d+)/)
          if (n) eventos.push({ ms, tipo: 'cuadros', n: parseInt(n[1], 10) })
        } else if (tipo === 'seguidor') {
          // -motor-ventana- «irAToken token=408»: el dedo movió el texto -useSeguidor.ts, irAToken-
          const m = detalle.match(/^irAToken\s+token=(\d+)/)
          if (m) eventos.push({ ms, tipo: 'arrastre', token: parseInt(m[1], 10) })
        } else if (tipo === 'renglones') {
          const inicios = detalle.split(/\s+/).filter(Boolean).map((x) => parseInt(x, 10)).filter((x) => Number.isFinite(x))
          if (inicios.length > 0) eventos.push({ ms, tipo: 'renglones', inicios })
        } else if (tipo === 'pantalla') {
          // -motor-ventana- «tel-v 450x871»: el ancho y el alto del contenedor del texto
          const m = detalle.match(/(\d+)x(\d+)/)
          if (m) altoPantalla = parseInt(m[2], 10)
        }
      }
    }
  }

  return {
    guion: guionLineas.join('\n'),
    motor,
    eventos,
    ...(letraPx !== undefined ? { letraPx } : {}),
    ...(dondeLees !== undefined ? { dondeLees } : {}),
    ...(altoPantalla !== undefined ? { altoPantalla } : {})
  }
}

// -G6- EL MOTOR QUE SE REPITE ES EL MODELO. Lo de abajo sobre el seguidor, la conducción y el motor de avance
// era del motor viejo, que salió en G6; el reloj de los cuadros, el idioma y los arrastres siguen igual. El
// registro guarda en 'oyo' el texto de cada parcial y FINAL, sin los tiempos de cada palabra ni el volumen:
// el modelo los oye como con MotorVosk en el navegador -FINAL sin tiempos, sin volumen-. La repetición con
// tiempos y volumen, la que se compara con el teléfono, es la de npm run ilusion -simularModelo-.
//
// REPETIR COMO EL TELEFONO -13-10-2026, banco del motor-. Sin opciones, repetirLectura hace lo de
// siempre -reloj propio de 16 ms, los 'oyo' en el paso siguiente-, y lo que miran las pruebas no
// cambia. Con comoElTelefono reproduce lo que el telefono hizo en esa toma, sin tocar el motor:
//
//   - EL RELOJ ES EL DE LOS 'cuadro' DEL REGISTRO, y cada 'oyo' entra en su milisegundo. Con 16 ms
//     fijos cada calce llegaba hasta 16 ms tarde.
//   - LA PASTILLA DEL TIEMPO -components/BarraDeTiempo.tsx- TAMBIEN LLAMA A estadoEn, con una hora
//     que refresca cada 250 ms -setAhora(performance.now())- y que en cada redibujo intermedio va
//     ATRASADA: la vista se redibuja con cada calce -setPosicion de useSeguidor-. estadoEn hace
//     dt = max(0, tMs - tUltimaActualizacion) y deja tUltimaActualizacion en esa hora vieja, asi que
//     el cuadro siguiente vuelve a integrar ese tramo. Medido en las 28 tomas en espanol: sin esto
//     la repeticion iba 0,4 palabras detras del telefono en TODAS; con esto, 0,0 a 0,2. Se asume la
//     pastilla visible -"Mostrar tiempo"-: el registro no lo dice, y las cifras calzan con ella.
//     -motor sin pastilla, 13-10-2026-: YA NO SE SIMULA. El defecto se arreglo -avance.ts: el reloj
//     del motor no va para atras; BarraDeTiempo.tsx lee con leerEstado y no avanza el motor-, asi que
//     la pastilla ya no cambia donde va el texto. Las tomas viejas se repiten con el motor de hoy: lo
//     demas -reloj de los cuadros, idioma, inicio y arrastres- sigue como se grabo. El codigo de la
//     pastilla queda abajo como "Antes:".
//   - EL IDIOMA DEL SEGUIDOR, como useSeguidor: crearSeguidor(tokens, { idioma }). El registro no
//     lo trae; se saca del guion con detectarIdioma.
//   - DONDE EMPEZO DE VERDAD Y LOS ARRASTRES A MANO. Si el primer 'cuadro' no esta en 0 -la toma
//     heredo la posicion de la anterior- o si la posicion salta mas de SALTO_A_MANO palabras de
//     un cuadro al siguiente -el motor no salta: eso es el texto movido con el dedo-, se pone el
//     seguidor y el motor en el calce de ese cuadro con irAToken, como useSeguidor.irAToken.
//     Los registros de antes de la tarea 89 no anotan esos movimientos; por eso se deducen.
//   - LA BITÁCORA NUEVA -banco-largo, 17-10-2026-: un 'cuadro' solo cuando cambia y cada 5 s una fila
//     'cuadros' con cuántos se dibujaron. Los que no se escribieron se vuelven a poner -cuadrosDelTelefono,
//     abajo- con la posición del último escrito, que es la que tenían. Su hora no está: van repartidos
//     parejos en su tramo. Un registro de antes, sin filas 'cuadros', queda tal cual.
// -motor-ventana, 15-12-2026- TRES OPCIONES MÁS, para que el banco vea los saltos del motor:
//   - arrastres: 'deducidos' -lo de siempre: un salto del teléfono de más de SALTO_A_MANO es el dedo- o 'anotados':
//     solo los arrastres que el registro anota -'seguidor irAToken'-, a su hora. Con 'deducidos' cada salto del
//     motor del teléfono entraba como arrastre y el motor repetido iba ahí: el banco no veía ningún salto del
//     motor, ni bueno ni falso. Las tomas de antes de que se anotaran los arrastres no tienen ninguno.
//   - param: los parámetros del modelo -por omisión los de PARAM-, para medir cada cambio por separado.
//   - pantalla: cuántos renglones se ven sobre y bajo el renglón de la pantalla -geometriaDeToma-; en cada paso
//     va al motor la primera y la última palabra que se ven -verRango-, sacadas de la fila 'renglones' vigente.
//     Sin renglones, palabrasSinRenglones adelante.
export type PantallaRepeticion = { renglonesArriba: number; renglonesDebajo: number; palabrasSinRenglones: number }
// Antes: export type OpcionesRepeticion = { comoElTelefono?: boolean }
export type OpcionesRepeticion = {
  comoElTelefono?: boolean
  arrastres?: 'deducidos' | 'anotados'
  param?: Param
  pantalla?: PantallaRepeticion
}

// -motor-ventana- LO QUE SE VEÍA EN LA TOMA. El alto del contenedor es el de la fila 'pantalla'; las tomas de antes
// de la tarea 89 no la tienen y se usa ALTO_SUPUESTO. El alto del renglón es letra × 1,4 -filaPx en
// TeleprompterView-; sin la letra en la cabecera se saca de los cuadros: scroll / renglón trabado. El renglón de la
// pantalla queda en topBanda -calcularBanda: arriba en 0, al medio o abajo-. Se cuentan los renglones enteros.
export const ALTO_SUPUESTO = 800
export const PALABRAS_SIN_RENGLONES = 100
export type GeometriaToma = PantallaRepeticion & { filaPx: number; alto: number; supuestos: string[] }
export function geometriaDeToma(corpus: Corpus, texto?: string): GeometriaToma {
  const supuestos: string[] = []
  let alto = corpus.altoPantalla ?? 0
  if (!(alto > 0)) {
    alto = ALTO_SUPUESTO
    supuestos.push(`alto ${ALTO_SUPUESTO} px supuesto -sin fila pantalla-`)
  }
  let filaPx = corpus.letraPx ? corpus.letraPx * 1.4 : 0
  if (!(filaPx > 0) && texto) {
    // scroll = renglón trabado × filaPx + constante: la pendiente entre el primer y el último trabado
    let a: [number, number] | null = null
    let b: [number, number] | null = null
    for (const linea of texto.split(/\r?\n/)) {
      const m = linea.match(/^\d+\tcuadro\t.*scroll=(\d+).*trabado=(\d+)/)
      if (!m) continue
      const par: [number, number] = [parseInt(m[2], 10), parseInt(m[1], 10)]
      if (!a || par[0] < a[0]) a = par
      if (!b || par[0] > b[0]) b = par
    }
    if (a && b && b[0] - a[0] >= 10) {
      filaPx = (b[1] - a[1]) / (b[0] - a[0])
      supuestos.push(`renglón de ${filaPx.toFixed(1)} px sacado de los cuadros -sin letra en la cabecera-`)
    }
  }
  if (!(filaPx > 0)) {
    filaPx = 24 * 1.4
    supuestos.push('renglón de 33,6 px supuesto -sin letra ni cuadros-')
  }
  const donde = corpus.dondeLees ?? 'arriba'
  if (!corpus.dondeLees) supuestos.push('donde lees: arriba, supuesto')
  const banda = 3 * filaPx
  const topBanda = donde === 'medio' ? (alto - banda) / 2 : donde === 'abajo' ? alto - banda - 20 : 0
  const renglonesArriba = Math.max(0, Math.floor(topBanda / filaPx))
  const renglonesDebajo = Math.max(1, Math.floor((alto - topBanda) / filaPx) - 1)
  if (!corpus.eventos.some((e) => e.tipo === 'renglones')) supuestos.push(`sin renglones: ${PALABRAS_SIN_RENGLONES} palabras adelante`)
  return { renglonesArriba, renglonesDebajo, palabrasSinRenglones: PALABRAS_SIN_RENGLONES, filaPx, alto, supuestos }
}

// El renglón de una palabra en los inicios de la fila 'renglones': el último que empieza en ella o antes.
export function renglonDe(inicios: number[], token: number): number {
  let a = 0
  let b = inicios.length - 1
  if (b < 0) return 0
  if (token < inicios[0]) return 0
  while (a < b) {
    const m = (a + b + 1) >> 1
    if (inicios[m] <= token) a = m
    else b = m - 1
  }
  return a
}

type CuadroCorpus = Extract<EventoCorpus, { tipo: 'cuadro' }>

// LOS CUADROS QUE DIBUJÓ EL TELÉFONO, también los que la bitácora nueva no escribió -ver arriba-. Por
// cada fila 'cuadros' -n cuadros entre la fila anterior y su ms- se arma una grilla pareja de n horas en
// el tramo -con el primer cuadro de la toma como comienzo del primero-; cada cuadro escrito toma el
// lugar de la hora de la grilla más cercana y las que sobran son cuadros iguales al último escrito antes
// de ellas. Sin filas 'cuadros' devuelve los 'cuadro' tal cual: los registros viejos no cambian.
export function cuadrosDelTelefono(eventos: EventoCorpus[]): CuadroCorpus[] {
  const escritos = eventos.filter((e): e is CuadroCorpus => e.tipo === 'cuadro')
  const tramos = eventos.filter((e): e is Extract<EventoCorpus, { tipo: 'cuadros' }> => e.tipo === 'cuadros')
  if (tramos.length === 0) return escritos
  const salida: CuadroCorpus[] = []
  let ultimo: CuadroCorpus | null = null
  let k = 0
  let desde: number | null = null
  for (const tr of tramos) {
    const delTramo: CuadroCorpus[] = []
    while (k < escritos.length && escritos[k].ms <= tr.ms) delTramo.push(escritos[k++])
    const n = Math.max(tr.n, delTramo.length)
    const inicio = desde === null ? (delTramo.length ? delTramo[0].ms : tr.ms) : desde
    const grilla: number[] = []
    for (let j = 0; j < n; j++) {
      // El primer tramo empieza CON su primer cuadro; los demás, después de la fila anterior.
      grilla.push(desde === null ? (n === 1 ? tr.ms : inicio + ((tr.ms - inicio) * j) / (n - 1)) : inicio + ((tr.ms - inicio) * (j + 1)) / n)
    }
    const ocupado: Array<CuadroCorpus | null> = new Array(n).fill(null)
    for (const c of delTramo) {
      let mejor = -1
      for (let j = 0; j < n; j++) if (ocupado[j] === null && (mejor < 0 || Math.abs(grilla[j] - c.ms) < Math.abs(grilla[mejor] - c.ms))) mejor = j
      ocupado[mejor] = c
    }
    const lista = grilla.map((t, j) => ({ ms: ocupado[j] ? ocupado[j]!.ms : Math.round(t), c: ocupado[j] }))
    lista.sort((a, b) => a.ms - b.ms || (a.c ? -1 : 0) - (b.c ? -1 : 0))
    for (const x of lista) {
      if (x.c) ultimo = x.c
      if (x.c) salida.push(x.c)
      else if (ultimo) salida.push({ ms: x.ms, tipo: 'cuadro', posicion: ultimo.posicion, calce: ultimo.calce })
    }
    desde = tr.ms
  }
  // Lo escrito después de la última fila 'cuadros' -no debería haber: la bitácora cierra el tramo abierto-.
  while (k < escritos.length) salida.push(escritos[k++])
  return salida
}

// Antes: export const MS_RELOJ_PASTILLA = 250
export const SALTO_A_MANO = 3

export function repetirLectura(corpus: Corpus, opciones: OpcionesRepeticion = {}): ResultadoRepeticion {
  const comoTelefono = opciones.comoElTelefono === true
  // -portugues-voz, 2026-10-22- El idioma se decide antes, para que las palabras del guion se normalicen igual que
  // las del seguidor. Antes, aquí: const tokens = tokenizarGuion(corpus.guion), y el idioma abajo.
  const idioma = comoTelefono ? detectarIdioma(corpus.guion) ?? undefined : undefined
  // -G6- Los tokens los arma el modelo con el mismo idioma. Antes: const tokens = tokenizarGuion(corpus.guion, idioma)

  // -G6- El modelo con el guion y su idioma, como useSeguidor; inicio = 0: los FINAL del registro no traen
  // tiempos. Aquí se armaban los límites de línea y de bloque, el motor de avance, el seguidor y la conducción
  // viejos; salieron en G6. Antes:
  //   const motor = crearMotorDeAvance(undefined, limitesDeLinea, limitesDeBloque)
  //   const seguidor = crearSeguidor(tokens, idioma ? { idioma } : {})
  //   const cond: Conduccion = { seguidor, motor, tokens, limitesDeLinea }
  // -motor-ventana- con los parámetros de la opción, si vienen. Antes:
  // const motor = crearMotorDelModelo(crearModelo(corpus.guion, 0, undefined, idioma ?? 'es'))
  const motor = crearMotorDelModelo(crearModelo(corpus.guion, 0, opciones.param, idioma ?? 'es'))
  const anotados = opciones.arrastres === 'anotados'
  const arrastres = corpus.eventos.filter((e): e is Extract<EventoCorpus, { tipo: 'arrastre' }> => e.tipo === 'arrastre')
  const versionesRenglones = corpus.eventos.filter((e): e is Extract<EventoCorpus, { tipo: 'renglones' }> => e.tipo === 'renglones')
  let iArrastre = 0
  let iRenglones = -1

  const eventosOyo = corpus.eventos.filter((e): e is Extract<EventoCorpus, { tipo: 'oyo' }> => e.tipo === 'oyo')
  // -banco-largo, 17-10-2026- Un recorrido -lib/maximo.ts-: Math.max con «...» sobre todos los eventos
  // revienta la pila con una toma larga -«Maximum call stack size exceeded», informe del #129-. Antes:
  // const maxMs = corpus.eventos.length > 0 ? Math.max(...corpus.eventos.map((e) => e.ms)) : 0
  const maxMs = corpus.eventos.length > 0 ? maximoDe(corpus.eventos.map((e) => e.ms)) : 0

  let ubicados = 0
  let totalOyo = eventosOyo.length
  let eventoIdx = 0

  let maxAdelanto = 0
  let sumAdelanto = 0
  let countAdelanto = 0

  let cuadrosQuietos = 0
  let totalCuadros = 0

  let prevPos = 0
  let prevVRel = 0
  let maxCambioVelocidad = 0

  const serie: ResultadoRepeticion['serie'] = []
  const stepMs = 16

  // Los pasos del reloj: cada 16 ms, o -como el telefono- los 'cuadro' del registro.
  // Antes: for (let t = 0; t <= maxMs + stepMs; t += stepMs) {
  // -banco-largo- Con los cuadros que la bitácora nueva no escribió. Antes:
  // const cuadrosTel = corpus.eventos.filter((e): e is Extract<EventoCorpus, { tipo: 'cuadro' }> => e.tipo === 'cuadro')
  const cuadrosTel = cuadrosDelTelefono(corpus.eventos)
  const pasos: number[] = []
  if (comoTelefono && cuadrosTel.length > 0) for (const c of cuadrosTel) pasos.push(c.ms)
  else for (let t = 0; t <= maxMs + stepMs; t += stepMs) pasos.push(t)

  // -motor sin pastilla- la pastilla ya no se simula: aquí estaba su reloj de 250 ms, en «Antes:» desde el 13-10.
  // -G6- El arrastre recoloca el modelo -irAToken, motorModelo.ts-. Antes: seguidor.irAToken(token) y
  // motor.irAToken(token, tMs) del motor viejo.
  const aMano = (token: number, tMs: number) => {
    motor.irAToken(token, tMs)
  }
  // -motor-ventana- DONDE EMPEZÓ, CON 'anotados'. Los registros de antes no anotan los arrastres; uno hecho antes
  // de la primera voz no es parte de la lectura: es dónde se puso el texto para empezar. En ingles-27-sep a5b30cb3
  // la toma heredó 388 y a los 2,2 s, sin voz todavía, el dedo lo llevó a 0. Sin arrastres anotados, se empieza
  // donde estaba el teléfono en el último cuadro antes del primer 'oyo'. Con arrastres anotados, en el primer
  // cuadro, como siempre. Antes: siempre en el primer cuadro.
  let inicioTel = cuadrosTel.length > 0 ? cuadrosTel[0] : null
  if (anotados && arrastres.length === 0 && eventosOyo.length > 0) {
    for (const c of cuadrosTel) {
      if (c.ms >= eventosOyo[0].ms) break
      inicioTel = c
    }
  }
  if (comoTelefono && inicioTel && inicioTel.calce > 0) aMano(inicioTel.calce, cuadrosTel[0].ms)

  let tPrevio = pasos.length > 0 ? pasos[0] - stepMs : 0
  for (let k = 0; k < pasos.length; k++) {
    const t = pasos[k]
    let movidoAMano = false
    // -motor-ventana- con 'anotados', solo los arrastres del registro, cada uno a su hora. Antes, siempre deducidos:
    // if (comoTelefono && k > 0 && Math.abs(cuadrosTel[k].posicion - cuadrosTel[k - 1].posicion) > SALTO_A_MANO) {
    if (anotados) {
      while (iArrastre < arrastres.length && arrastres[iArrastre].ms <= t) {
        aMano(arrastres[iArrastre].token, arrastres[iArrastre].ms)
        movidoAMano = true
        iArrastre++
      }
    } else if (comoTelefono && k > 0 && Math.abs(cuadrosTel[k].posicion - cuadrosTel[k - 1].posicion) > SALTO_A_MANO) {
      aMano(cuadrosTel[k].calce, t)
      movidoAMano = true
    }
    // -motor-ventana- lo que se ve con la pantalla donde quedó en el paso anterior -prevPos-, como en la vista
    if (opciones.pantalla && motor.verRango) {
      while (iRenglones + 1 < versionesRenglones.length && versionesRenglones[iRenglones + 1].ms <= t) iRenglones++
      const pos = Math.max(0, Math.floor(prevPos))
      if (iRenglones >= 0) {
        const ini = versionesRenglones[iRenglones].inicios
        const r = renglonDe(ini, pos)
        const desde = Math.max(0, r - opciones.pantalla.renglonesArriba)
        const hasta = r + opciones.pantalla.renglonesDebajo
        motor.verRango(ini[desde], hasta + 1 < ini.length ? ini[hasta + 1] - 1 : motor.modelo.N - 1)
      } else motor.verRango(pos, pos + opciones.pantalla.palabrasSinRenglones)
    }
    while (eventoIdx < eventosOyo.length && eventosOyo[eventoIdx].ms <= t) {
      const ev = eventosOyo[eventoIdx]
      const tEv = comoTelefono ? ev.ms : t
      // -G6- el 'oyo' al modelo; «ubicado» si el calce subió. Antes:
      // const res = ev.final ? procesarFinal(cond, ev.texto, tEv) : procesarParcial(cond, ev.texto, tEv)
      // if (res !== null) ubicados++
      const antes = Math.floor(motor.modelo.estado().cStar)
      if (ev.final) motor.oirFinal(ev.texto.split(/\s+/).filter(Boolean).map((w) => ({ w, ini: NaN, fin: NaN })), tEv)
      else motor.oirParcial(ev.texto, tEv)
      if (Math.floor(motor.modelo.estado().cStar) > antes) ubicados++
      eventoIdx++
    }

    const st = motor.estadoEn(t)
    // Antes: const dtSec = stepMs / 1000
    const dtSec = Math.max(1, t - tPrevio) / 1000
    tPrevio = t
    const vActualSec = (st.posicion - prevPos) / dtSec
    // -G6- el ritmo base es el del modelo -palabras por segundo de voz-: el motor nuevo no estima palabras por
    // minuto. Antes: const vBaseSec = st.ppmEstimadas / 60
    const vBaseSec = motor.modelo.estado().ritmo
    const vRel = vBaseSec > 0 ? vActualSec / vBaseSec : 0

    // Antes: if (t > 0) {
    if (k > 0) {
      const diffV = Math.abs(vRel - prevVRel)
      if (diffV > maxCambioVelocidad) {
        maxCambioVelocidad = diffV
      }
    }
    prevVRel = vRel

    const adelanto = Math.max(0, st.posicion - st.ultimoCalce)
    if (adelanto > maxAdelanto) {
      maxAdelanto = adelanto
    }
    sumAdelanto += adelanto
    countAdelanto++

    // Cuadros quieto habiendo voz: si hay voz / no detenido
    if (st.estado !== 'DETENIDO' || st.avanzando) {
      totalCuadros++
      if (Math.abs(st.posicion - prevPos) < 0.00001) {
        cuadrosQuietos++
      }
    }
    prevPos = st.posicion

    serie.push({
      ms: t,
      pos: st.posicion,
      calce: st.ultimoCalce,
      estado: st.estado,
      freno: st.motivoFreno,
      ...(movidoAMano ? { aMano: true } : {})
    })
  }

  const porcentajeUbicados = totalOyo > 0 ? (ubicados / totalOyo) * 100 : 0
  const adelantoMedio = countAdelanto > 0 ? sumAdelanto / countAdelanto : 0

  return {
    ubicados,
    totalOyo,
    porcentajeUbicados,
    adelantoMaximo: maxAdelanto,
    adelantoMedio,
    cuadrosQuietos,
    totalCuadros,
    cambioVelocidadMaximo: maxCambioVelocidad,
    serie
  }
}
