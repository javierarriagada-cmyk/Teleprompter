import { useEffect, useRef, useState } from 'react'
// -G6- El seguidor viejo salió: los tokens viven en tokensGuion.ts y el motor de la voz es el modelo
// -motorModelo.ts-. Antes:
// import { crearSeguidor, Posicion, tokenizarGuion, Token } from '../lib/seguidor'
// import { crearMotorDeAvance, MotorDeAvance } from '../lib/avance'
import { tokenizarGuion, Token } from '../lib/tokensGuion'
import { MotorDeAvance } from '../lib/avance'
import { crearRegistro, RegistroDeLectura } from '../lib/registro'
import { EventoFinal } from '../motor/MotorDeVoz'
import { Guion } from '../datos/modelo'
// Aquí se importaban la conducción vieja -procesarParcial, procesarFinal, reiniciarToma- y el interruptor del
// modelo; salieron en G6: el modelo oye directo y es el único motor, sin interruptor.
import { anotar } from '../lib/diagnostico'
import { crearModelo } from '../lib/modelo'
import { crearMotorDelModelo, MotorDelModelo } from '../lib/motorModelo'
import { suscribirNivelVoz } from '../lib/nivelVoz'

// -G6- Lo que devuelve el aviso de voz a un modelo que no recibe volumen -MotorVosk web y MotorFake-: una
// muestra sobre el umbral de voz del modelo -RMS_MIN, 0,0005- o una muda. Ver alNotificarVoz, abajo.
const RMS_AVISO_CON_VOZ = 1
const RMS_AVISO_SIN_VOZ = 0

// -G6- La posición de React: bloque, línea y palabra del token donde va la pantalla. Antes era la Posicion del
// seguidor viejo, con desdeToken, hastaToken y movio.
type PosicionReact = { bloque: number; linea: number; palabra: number }

export function useSeguidor(guionEntrada: Guion | string) {
  // Antes: useState<Posicion>({ bloque: 0, linea: 0, palabra: 0, desdeToken: 0, hastaToken: 0, movio: false })
  const [posicion, setPosicion] = useState<PosicionReact>({ bloque: 0, linea: 0, palabra: 0 })
  // Antes: useState<MotorDeAvance | null>(null), con el motor viejo
  const [motorAvance, setMotorAvance] = useState<MotorDeAvance | null>(null)
  // Aquí estaba seguidorRef, el seguidor viejo; salió en G6: el modelo decide solo.
  // Antes: useRef<MotorDeAvance | null>(null)
  const motorAvanceRef = useRef<MotorDelModelo | null>(null)
  const registroRef = useRef<RegistroDeLectura | null>(null)

  const tokensRef = useRef<Token[]>([])
  // Aquí estaban limitesDeLineaRef -para la correa de la conducción vieja- y bloqueConfirmadoRef; salieron en
  // G6 con ella. -G6, RESPUESTA-G6-1 punto 3a- También salió limitesBloqueMapRef: se llenaba y nadie lo leía, ni
  // antes de G6. Bloque, línea y palabra salen del token -Token.bloque, .linea, .indiceEnLinea-. Antes:
  //   const limitesBloqueMapRef = useRef<Map<number, number>>(new Map())
  // -G6- ¿Llegó volumen de verdad? MotorNativo y MotorFlotante lo publican -publicarNivelVoz- antes de entregar
  // cada parcial y FINAL; desde la primera muestra, el aviso de voz ya no hace falta y se ignora.
  const hayVolumenRef = useRef(false)

  useEffect(() => {
    let guion: Guion
    if (typeof guionEntrada === 'string') {
      guion = {
        id: 'temporal',
        titulo: 'Guion temporal',
        idioma: 'es',
        creado: Date.now(),
        modificado: Date.now(),
        bloques: [
          {
            id: 'bloque-1',
            nombre: '',
            texto: guionEntrada
          }
        ]
      }
    } else {
      guion = guionEntrada
    }

    const tokens = tokenizarGuion(guion)
    tokensRef.current = tokens

    // -G6, punto 3a- Aquí se armaban los mapas de fin de línea y de fin de bloque. Solo los usaba el motor viejo
    // -abajo, en el Antes de crearMotorDeAvance-; el de bloque se guardaba en limitesBloqueMapRef y nadie lo leía.
    // Antes:
    //   const limitesLineaMap = new Map<string, number>()
    //   const limitesBloqueMap = new Map<number, number>()
    //   for (let i = 0; i < tokens.length; i++) {
    //     const t = tokens[i]
    //     const claveLinea = `${t.bloque}-${t.linea}`
    //     limitesLineaMap.set(claveLinea, i)
    //     limitesBloqueMap.set(t.bloque, i)
    //   }
    //   limitesBloqueMapRef.current = limitesBloqueMap
    // -G6- Aquí se ordenaban los límites de línea y de bloque para el motor viejo -su correa y sus frenos de fin
    // de línea y de bloque-; salieron con él. Bloque, línea y palabra salen ahora del token -Token.bloque,
    // .linea, .indiceEnLinea-. Antes:
    //   const limitesDeLinea = Array.from(limitesLineaMap.values()).sort((a, b) => a - b)
    //   const limitesDeBloque = Array.from(limitesBloqueMap.values()).sort((a, b) => a - b)
    //   const motor = crearMotorDeAvance(undefined, limitesDeLinea, limitesDeBloque)
    //   seguidorRef.current = crearSeguidor(tokens, { idioma: guion.idioma })
    // -G6- EL MODELO CON EL GUION Y SU IDIOMA: en inglés compara también por sonido y en portugués normaliza
    // las tildes como el guion -modelo.ts-. inicio = 0: los motores ya entregan las palabras del FINAL en el
    // reloj de performance.now() -palabrasConTiempo, registroVoz.ts-. Antes: crearModelo(guion, 0), y solo con
    // el interruptor encendido.
    const motor = crearMotorDelModelo(crearModelo(guion, 0, undefined, guion.idioma || 'es'))
    motor.alCambiarPalabra(ponerPalabra)
    motorAvanceRef.current = motor
    setMotorAvance(motor)
    registroRef.current = crearRegistro()
    // Antes: setPosicion({ bloque: 0, linea: 0, palabra: 0, desdeToken: 0, hastaToken: 0, movio: false })
    setPosicion({ bloque: 0, linea: 0, palabra: 0 })
    // -tarea 89, 04-10-2026-: un seguidor y un motor nuevos empiezan de 0. Si esto pasa en medio
    // de una toma, el registro lo tiene que mostrar.
    anotar({ tipo: 'seguidor', evento: 'creado', token: 0 })
  }, [guionEntrada])

  // EL VOLUMEN, AL MODELO: el mismo rms que los motores publican para el disco del micrófono
  // -publicarNivelVoz-, en el reloj de performance.now(). -G6- Siempre; antes solo con el interruptor.
  useEffect(() => {
    return suscribirNivelVoz((rms, tMs) => {
      hayVolumenRef.current = true
      if (motorAvanceRef.current) motorAvanceRef.current.oirVolumen(rms, tMs)
    })
  }, [])

  // -G6- LA POSICIÓN DE REACT SALE DE LA PANTALLA: el token donde va el texto, con la misma posición que dibuja el
  // cuadro -estadoEn-, cada vez que cambia la palabra. No se calcula en cada cuadro: React se vuelve a pintar al
  // ritmo de las palabras, no 60 veces por segundo.
  // CHOQUE CON LA ORDEN G6, ANOTADO EN EL INFORME: la orden pide Math.floor(mostrar(ahora)) tras cada oirParcial u
  // oirFinal. mostrar no se puede llamar entre dos cuadros sin mover la pantalla -guarda la hora del cuadro y cada
  // llamada da hasta ALCANCE_LIBRE palabras más, motorModelo.ts-: medido en el banco, esa llamada de más cambia la
  // fila modelo de las 7 tomas. Y leer lo del último cuadro tras cada oir -leerEstado- deja a React una frase
  // atrás: con MotorFake -T9, T21- el renglón resaltado no llega nunca. Por eso avisa el motor, desde el cuadro.
  // Javier lo aprobó en RESPUESTA-G6-1, punto 2.
  function ponerPalabra(k: number) {
    const tokens = tokensRef.current
    if (tokens.length === 0) return
    const t = tokens[Math.max(0, Math.min(tokens.length - 1, k))]
    setPosicion((p) => (p.bloque === t.bloque && p.linea === t.linea && p.palabra === t.indiceEnLinea ? p : { bloque: t.bloque, linea: t.linea, palabra: t.indiceEnLinea }))
  }

  // Aquí estaba obtenerConduccion, que juntaba el seguidor y el motor viejos; salió en G6.

  function alRecibirParcial(texto: string) {
    const motor = motorAvanceRef.current
    if (!motor) return
    // -G6- el parcial solo va al modelo; él anota el calce. Antes: además procesarParcial con el seguidor viejo.
    motor.oirParcial(texto, performance.now())
  }

  function alRecibirFinal(fraseFinal: string | EventoFinal) {
    const motor = motorAvanceRef.current
    const reg = registroRef.current
    if (!motor) return

    const tMs = performance.now()
    const texto = typeof fraseFinal === 'string' ? fraseFinal : (fraseFinal?.texto || '')
    const inicioMs = typeof fraseFinal === 'string' ? tMs - 1000 : (fraseFinal?.inicioMs || tMs - 1000)
    const finMs = typeof fraseFinal === 'string' ? tMs : (fraseFinal?.finMs || tMs)
    // El FINAL al modelo, con el inicio y el fin de cada palabra si el motor los dio; si no, sin tiempos
    // -NaN-: el modelo usa la hora de llegada.
    const conTiempo = typeof fraseFinal === 'string' ? undefined : fraseFinal?.palabras
    // -G6, RESPUESTA-G6-1- el token de la última sub-palabra dicha -modelo.tokenDicho()-, no c*: el registro
    // guarda índices de token. Antes: const antes = Math.floor(motor.modelo.estado().cStar)
    const antes = motor.modelo.tokenDicho()
    motor.oirFinal(conTiempo ?? texto.split(/\s+/).filter(Boolean).map((w) => ({ w, ini: NaN, fin: NaN })), tMs)
    // -G6- EL REGISTRO DE LA LECTURA: lo que antes llenaba el seguidor viejo con su calce -desde y hasta qué
    // token calzó la frase- lo llena el modelo: desde donde estaba hasta donde llegó con este FINAL. Antes:
    //   const pos = procesarFinal(cond, texto, tMs)
    //   if (pos) { bloqueConfirmadoRef.current = pos.bloque; reg.anotar({ desdeToken: pos.desdeToken, hastaToken: pos.hastaToken, ... }); setPosicion(pos) }
    // -G6, RESPUESTA-G6-1- con tokenDicho; desde es 0 si antes no se había dicho ninguna. Antes:
    //   const despues = Math.floor(motor.modelo.estado().cStar)
    //   if (reg && despues > antes) { reg.anotar({ desdeToken: antes, ...
    const despues = motor.modelo.tokenDicho()
    if (reg && despues !== null && (antes === null || despues > antes)) {
      reg.anotar({
        desdeToken: antes ?? 0,
        hastaToken: despues,
        inicioMs,
        finMs,
        textoReconocido: texto
      })
    }
  }

  // -G6- EL AVISO DE VOZ. useASR lo da con cada parcial y FINAL de cualquier motor. Con MotorNativo y
  // MotorFlotante no hace falta: el modelo ya recibe el volumen de verdad, y en cuanto llega la primera
  // muestra el aviso se ignora. Con los que no dan volumen -MotorVosk en el navegador y MotorFake- pasa al
  // modelo como una muestra de volumen sobre su umbral de voz -con voz- o muda -sin voz-.
  // OJO, medido en G6: el umbral del modelo es 3 veces el piso de las últimas 150 muestras -oirVolumen-, y
  // useASR solo avisa «hay voz»; con todas las muestras iguales el piso es esa misma muestra y el modelo
  // nunca ve voz. Así el modelo sigue sin el adelanto por la voz -mostrar-: la pantalla va con c* y lo
  // demás no cambia. Está en el informe. Antes: motorAvanceRef.current.voz(hayVoz, performance.now())
  function alNotificarVoz(hayVoz: boolean) {
    if (hayVolumenRef.current) return
    if (motorAvanceRef.current) {
      motorAvanceRef.current.oirVolumen(hayVoz ? RMS_AVISO_CON_VOZ : RMS_AVISO_SIN_VOZ, performance.now())
    }
  }

  function irAToken(token: number) {
    const motor = motorAvanceRef.current
    const tokens = tokensRef.current
    if (!motor || tokens.length === 0) return

    const destino = Math.max(0, Math.min(token, tokens.length - 1))
    // -G6- el arrastre recoloca el modelo -motorModelo.ts, irAToken → recolocar-. Antes: además
    // seg.irAToken(destino) del seguidor viejo y el modelo aparte.
    motor.irAToken(destino, performance.now())
    // -tarea 89-: el arrastre del texto mueve el motor. El registro lo dice.
    anotar({ tipo: 'seguidor', evento: 'irAToken', token: destino })

    const t = tokens[destino]
    // Antes: bloqueConfirmadoRef.current = t.bloque; setPosicion({ ..., desdeToken: destino, hastaToken: destino, movio: true })
    setPosicion({ bloque: t.bloque, linea: t.linea, palabra: t.indiceEnLinea })
  }

  // PARAR TERMINA LA TOMA -tarea 89, cuarta vuelta, 04-10-2026-. El motor como recién creado, puesto en
  // `token`: 0 al Parar, o donde el usuario deja el texto en LISTO. Pausa → Seguir no pasa por aquí.
  // -G6- Una toma nueva es el modelo reiniciado y recolocado -motorModelo.ts-. Antes lo hacía reiniciarToma de
  // la conducción vieja, con el seguidor y el motor viejos, y el modelo aparte.
  function reiniciarEn(token: number) {
    const motor = motorAvanceRef.current
    const tokens = tokensRef.current
    if (!motor || tokens.length === 0) return
    const destino = Math.max(0, Math.min(token, Math.max(0, tokens.length - 1)))
    motor.reiniciar()
    if (destino > 0) motor.irAToken(destino, performance.now())
    if (registroRef.current) registroRef.current.limpiar()
    anotar({ tipo: 'seguidor', evento: 'reiniciado', token: destino })
    const t = tokens[destino]
    // Antes: bloqueConfirmadoRef.current = t.bloque; setPosicion({ ..., movio: destino > 0 })
    setPosicion({ bloque: t.bloque, linea: t.linea, palabra: t.indiceEnLinea })
  }

  return {
    bloqueActual: posicion.bloque,
    lineaActual: posicion.linea,
    palabraActual: posicion.palabra,
    totalTokens: tokensRef.current.length,
    // Aquí estaba movio, del seguidor viejo: nadie lo leía. Salió en G6.
    alRecibirParcial,
    alRecibirFinal,
    alNotificarVoz,
    irAToken,
    reiniciarEn,
    motorAvance,
    registro: registroRef.current
    // Aquí estaba modelo, el modelo aparte para la vista -null con el interruptor apagado-. Salió en G6: el
    // modelo está adentro de motorAvance.
  }
}
