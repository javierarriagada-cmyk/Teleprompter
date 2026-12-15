// EL MOTOR DE LA VOZ -G6-: el modelo -modelo.ts- adentro de la interfaz que la vista ya usa, MotorDeAvance.
//
// Hasta G4 corrían dos motores a la vez: el modelo decidía el renglón de la pantalla y el seguidor viejo
// -seguidor, conducción, motor de avance y compensación- seguía entero al lado para el subrayado, la pastilla,
// el registro y los gestos. Ahora hay uno solo: lo que oye el reconocedor va al modelo, y todo lo que la
// pantalla pide sale de lo que el modelo muestra.
//
// LA TRADUCCIÓN, DECIDIDA EN LA ORDEN G6 -con e = modelo.estado()-:
//   posicion     = modelo.mostrar(t)
//   ultimoCalce  = modelo.tokenDicho() -el token de la última sub-palabra dicha; 0 si no se dijo ninguna-
//                  -G6, primera vuelta: c* cuenta sub-palabras y quien lo lee espera un token-. Antes: Math.floor(e.cStar)
//   ppmEstimadas = las palabras por minuto, con el mismo cálculo del motor viejo -actualizarVelocidad, abajo-
//   motivoFreno  = 'silencio' sin voz; 'sin-calce' con voz si el modelo no está «seguro»; si no, null
//   estado       = 'DETENIDO' sin voz; 'BUSCANDO' si no está «seguro»; si no, 'SIGUIENDO'
//   avanzando    = la posición es mayor que en el cuadro anterior
// «Seguro» es la misma condición con que el modelo decide si avanza -mostrar, modelo.ts-:
// !fuera && conf >= CONF_SEGUIR && leyendo >= 2.
//
// mostrar() NO se puede llamar dos veces en el mismo instante: guarda la hora del cuadro -el alcance- y cada
// llamada puede dar hasta ALCANCE_LIBRE palabras más. Por eso estadoEn llama a mostrar una sola vez por hora
// distinta: si se le pide la misma hora otra vez devuelve lo mismo, y avanzando se compara contra la última
// hora distinta, para que dos preguntas en el mismo cuadro no den un «no avanza» falso. Quien solo mira
// -la pastilla, la ventana, useSeguidor- usa leerEstado, que no calcula.
import { PARAM, type Modelo, type PalabraOida } from './modelo'
import type { EstadoAvance, MotorDeAvance } from './avance'
import { anotar } from './diagnostico'

export interface MotorDelModelo extends MotorDeAvance {
  readonly modelo: Modelo
  // Quién se entera cuando cambia la palabra de la pantalla -useSeguidor, para bloque, línea y palabra de React-.
  // Se avisa desde estadoEn, con la misma posición que dibuja el cuadro, y solo cuando cambia la palabra: React
  // se vuelve a pintar al ritmo de las palabras, no 60 veces por segundo. null lo quita.
  alCambiarPalabra(oyente: ((palabra: number) => void) | null): void
}

// -G6, RESPUESTA-G6-1- recién creado, 150 palabras por minuto hasta medir -como el motor viejo-. Antes: ppmEstimadas: 0
const QUIETO: EstadoAvance = { posicion: 0, avanzando: false, estado: 'DETENIDO', motivoFreno: 'silencio', ppmEstimadas: 150, ultimoCalce: 0 }

// confSeguir: la de los parámetros con que se creó el modelo -PARAM si no se pasó otra-.
export function crearMotorDelModelo(modelo: Modelo, confSeguir: number = PARAM.CONF_SEGUIR): MotorDelModelo {
  let ultimo: EstadoAvance = QUIETO
  let tUltimo = Number.NaN
  // EL CALCE DEL REGISTRO -subtítulos de Grabar, subtitulos.ts-: hasta qué palabra llegó el modelo con cada
  // cosa que oyó. Se anota solo cuando sube respecto del último anotado; si no sube, «no calzó» -null-. Hacia
  // atrás no se anota: un subtítulo ya armado no se deshace. Lo pidió Javier en G6.
  // -G6, RESPUESTA-G6-1- el calce es el token de la última sub-palabra dicha -modelo.tokenDicho()-, que es lo
  // que subtitulos.ts espera: un índice de token. Se anota cuando sube ese token. Antes: Math.floor(cStar), que
  // cuenta sub-palabras -sin acotaciones, con las cifras en palabras- y además es una más que la última dicha.
  let calceAnotado = -1
  let oyentePalabra: ((palabra: number) => void) | null = null

  // LAS PALABRAS POR MINUTO -G6, RESPUESTA-G6-1-. La barra de tiempo calcula con ellas lo que falta; con 0 lo
  // hacía siempre a ritmo fijo. Es el mismo cálculo del motor viejo -actualizarVelocidad, avance.ts hasta G6-, con
  // sus mismos valores: las muestras de los últimos 3000 ms, al menos 1500 ms entre la más vieja y la más nueva,
  // la medida entre 40 y 400, suavizada con 0,3, y 150 hasta medir. Se alimenta con el token dicho y la hora de lo
  // oído cada vez que sube el calce: nada por cuadro.
  const PPM_INICIAL = 150
  const SUAVIZADO_VELOCIDAD = 0.3
  const MS_VENTANA_VELOCIDAD = 3000
  let ppmEstimadas = PPM_INICIAL
  let muestrasVelocidad: Array<{ tMs: number; token: number }> = []
  function actualizarVelocidad(token: number, tMs: number) {
    muestrasVelocidad.push({ tMs, token })
    const limiteTiempo = tMs - MS_VENTANA_VELOCIDAD
    muestrasVelocidad = muestrasVelocidad.filter((m) => m.tMs >= limiteTiempo)
    if (muestrasVelocidad.length < 2) return
    const masViejo = muestrasVelocidad[0]
    const masNuevo = muestrasVelocidad[muestrasVelocidad.length - 1]
    const dt = masNuevo.tMs - masViejo.tMs
    const dToken = masNuevo.token - masViejo.token
    if (dt < 1500 || dToken <= 0) return
    const medida = (dToken / dt) * 60000
    const acotada = Math.min(400, Math.max(40, medida))
    ppmEstimadas = SUAVIZADO_VELOCIDAD * acotada + (1 - SUAVIZADO_VELOCIDAD) * ppmEstimadas
  }

  function anotarCalce(texto: string, tMs: number) {
    // -G6, RESPUESTA-G6-1- Antes: const c = Math.floor(modelo.estado().cStar)
    const c = modelo.tokenDicho()
    if (c !== null && c > calceAnotado) {
      calceAnotado = c
      anotar({ tipo: 'calce', token: c, texto })
      actualizarVelocidad(c, tMs)
    } else anotar({ tipo: 'calce', token: null, texto })
  }

  return {
    modelo,
    oirParcial(texto: string, tMs: number) {
      modelo.oirParcial(texto, tMs)
      // -G6, RESPUESTA-G6-1- con la hora, para las palabras por minuto. Antes: anotarCalce(texto)
      anotarCalce(texto, tMs)
    },
    oirFinal(palabras: PalabraOida[], tMs: number) {
      modelo.oirFinal(palabras, tMs)
      // -G6, RESPUESTA-G6-1- con la hora, para las palabras por minuto. Antes: anotarCalce(palabras.map((p) => p.w).join(' '))
      anotarCalce(palabras.map((p) => p.w).join(' '), tMs)
    },
    oirVolumen(rms: number, tMs: number) {
      modelo.oirVolumen(rms, tMs)
    },
    estadoEn(tMs: number): EstadoAvance {
      // Una hora vieja -anterior al último cuadro- tampoco calcula: mostrar guardaría esa hora como la del último
      // cuadro y el siguiente daría otro paso. En la app solo el cuadro llama aquí, con horas que crecen; lo
      // sostiene la prueba «Motor sin pastilla», que el motor viejo ya cumplía.
      if (tMs === tUltimo || tMs < tUltimo) return ultimo
      const posicion = modelo.mostrar(tMs)
      const anterior = ultimo.posicion
      const e = modelo.estado()
      const seguro = !e.fuera && e.conf >= confSeguir && e.leyendo >= 2
      ultimo = {
        posicion,
        avanzando: posicion > anterior,
        estado: !e.vozActual ? 'DETENIDO' : !seguro ? 'BUSCANDO' : 'SIGUIENDO',
        motivoFreno: !e.vozActual ? 'silencio' : !seguro ? 'sin-calce' : null,
        // -G6, RESPUESTA-G6-1- Antes: ppmEstimadas: 0, y ultimoCalce: Math.floor(e.cStar)
        ppmEstimadas,
        ultimoCalce: modelo.tokenDicho() ?? 0
      }
      tUltimo = tMs
      if (oyentePalabra && Math.floor(posicion) !== Math.floor(anterior)) oyentePalabra(Math.floor(posicion))
      return ultimo
    },
    leerEstado(): EstadoAvance {
      return ultimo
    },
    alCambiarPalabra(oyente) {
      oyentePalabra = oyente
    },
    // El arrastre: la persona dijo dónde está. El modelo se recoloca ahí, el cuadro siguiente vuelve a calcular
    // aunque llegue con la misma hora, y lo que miran la pastilla y la ventana ya dice el lugar nuevo -como
    // hacía el motor viejo-. El calce anotado queda en el lugar nuevo: desde ahí vuelve a subir.
    irAToken(token: number, _tMs: number) {
      modelo.recolocar(token)
      const destino = Math.max(0, Math.min(modelo.N, Math.floor(token)))
      // -G6, RESPUESTA-G6-1- el token dicho tras recolocar. Las muestras de velocidad de antes del arrastre ya no
      // sirven -como en el motor viejo-; las palabras por minuto se quedan. Antes: const c = Math.floor(modelo.estado().cStar)
      const c = modelo.tokenDicho()
      calceAnotado = c ?? -1
      muestrasVelocidad = []
      ultimo = { ...ultimo, posicion: destino, avanzando: false, ultimoCalce: c ?? 0 }
      tUltimo = Number.NaN
    },
    // -motor-ventana, 15-12-2026- lo que se ve, desde la vista: va tal cual al modelo -verRango-. Antes: no existía
    verRango(primera: number, ultima: number) {
      modelo.verRango(primera, ultima)
    },
    // Una toma nueva: el modelo como recién creado, la pantalla en 0 y el calce desde el principio.
    reiniciar() {
      modelo.reiniciar()
      calceAnotado = -1
      // -G6, RESPUESTA-G6-1- una toma nueva vuelve a 150 palabras por minuto, como el motor viejo.
      ppmEstimadas = PPM_INICIAL
      muestrasVelocidad = []
      ultimo = QUIETO
      tUltimo = Number.NaN
    }
  }
}
