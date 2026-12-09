import { useEffect, useRef, useState } from 'react'
import { crearSeguidor, Posicion, tokenizarGuion, Token } from '../lib/seguidor'
import { crearMotorDeAvance, MotorDeAvance } from '../lib/avance'
import { crearRegistro, RegistroDeLectura } from '../lib/registro'
import { EventoFinal } from '../motor/MotorDeVoz'
import { Guion } from '../datos/modelo'
import { Conduccion, procesarFinal, procesarParcial, reiniciarToma } from '../lib/conduccion'
import { anotar } from '../lib/diagnostico'
// -G3- El modelo único -METODO-2026-12, sección 3-, solo con VITE_MOTOR_MODELO=1. Apagado ni se crea.
import { MOTOR_MODELO } from '../lib/interruptorModelo'
import { crearModelo, Modelo } from '../lib/modelo'
import { suscribirNivelVoz } from '../lib/nivelVoz'

export function useSeguidor(guionEntrada: Guion | string) {
  const [posicion, setPosicion] = useState<Posicion>({ bloque: 0, linea: 0, palabra: 0, desdeToken: 0, hastaToken: 0, movio: false })
  const [motorAvance, setMotorAvance] = useState<MotorDeAvance | null>(null)
  const seguidorRef = useRef<ReturnType<typeof crearSeguidor> | null>(null)
  const motorAvanceRef = useRef<MotorDeAvance | null>(null)
  const registroRef = useRef<RegistroDeLectura | null>(null)

  const tokensRef = useRef<Token[]>([])
  const limitesDeLineaRef = useRef<number[]>([])
  const limitesBloqueMapRef = useRef<Map<number, number>>(new Map())
  const bloqueConfirmadoRef = useRef<number>(0)
  // -G3- El modelo convive con el seguidor de hoy: el seguidor sigue dando la posición a la pastilla, al registro
  // y a los gestos; el modelo solo da el renglón de la pantalla -mostrar, en TeleprompterView-. Ref para los
  // eventos, estado para que la vista lo reciba.
  const modeloRef = useRef<Modelo | null>(null)
  const [modelo, setModelo] = useState<Modelo | null>(null)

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

    const limitesLineaMap = new Map<string, number>()
    const limitesBloqueMap = new Map<number, number>()

    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i]
      const claveLinea = `${t.bloque}-${t.linea}`
      limitesLineaMap.set(claveLinea, i)
      limitesBloqueMap.set(t.bloque, i)
    }

    limitesBloqueMapRef.current = limitesBloqueMap

    const limitesDeLinea = Array.from(limitesLineaMap.values()).sort((a, b) => a - b)
    limitesDeLineaRef.current = limitesDeLinea
    const limitesDeBloque = Array.from(limitesBloqueMap.values()).sort((a, b) => a - b)

    const motor = crearMotorDeAvance(undefined, limitesDeLinea, limitesDeBloque)
    // El idioma del guion: en ingles el seguidor tambien compara por sonido -seguidor.ts-.
    seguidorRef.current = crearSeguidor(tokens, { idioma: guion.idioma })
    motorAvanceRef.current = motor
    setMotorAvance(motor)
    registroRef.current = crearRegistro()
    bloqueConfirmadoRef.current = 0
    setPosicion({ bloque: 0, linea: 0, palabra: 0, desdeToken: 0, hastaToken: 0, movio: false })
    // -tarea 89, 04-10-2026-: un seguidor y un motor nuevos empiezan de 0. Si esto pasa en medio
    // de una toma, el registro lo tiene que mostrar.
    anotar({ tipo: 'seguidor', evento: 'creado', token: 0 })
    // -G3- Donde se crea el seguidor se crea el modelo, con el mismo guion. inicio = 0: los motores ya entregan
    // las palabras del FINAL en el reloj de performance.now() -palabrasConTiempo, registroVoz.ts-.
    if (MOTOR_MODELO) {
      modeloRef.current = crearModelo(guion, 0)
      setModelo(modeloRef.current)
    }
  }, [guionEntrada])

  // -G3- EL VOLUMEN, AL MODELO: el mismo rms que los motores publican para el disco del micrófono
  // -publicarNivelVoz-, en el reloj de performance.now(). Apagado no hay suscripción.
  useEffect(() => {
    if (!MOTOR_MODELO) return
    return suscribirNivelVoz((rms, tMs) => {
      if (modeloRef.current) modeloRef.current.oirVolumen(rms, tMs)
    })
  }, [])

  function obtenerConduccion(): Conduccion | null {
    const seg = seguidorRef.current
    const motor = motorAvanceRef.current
    if (!seg || !motor) return null
    return {
      seguidor: seg,
      motor,
      tokens: tokensRef.current,
      limitesDeLinea: limitesDeLineaRef.current
    }
  }

  function alRecibirParcial(texto: string) {
    const cond = obtenerConduccion()
    if (!cond) return

    const tMs = performance.now()
    // -G3- el modelo oye cada parcial, también los que el seguidor de hoy no ubica
    if (modeloRef.current) modeloRef.current.oirParcial(texto, tMs)
    const pos = procesarParcial(cond, texto, tMs)
    if (pos) {
      setPosicion(pos)
    }
  }

  function alRecibirFinal(fraseFinal: string | EventoFinal) {
    const cond = obtenerConduccion()
    const reg = registroRef.current
    if (!cond) return

    const tMs = performance.now()
    const texto = typeof fraseFinal === 'string' ? fraseFinal : (fraseFinal?.texto || '')
    const inicioMs = typeof fraseFinal === 'string' ? tMs - 1000 : (fraseFinal?.inicioMs || tMs - 1000)
    const finMs = typeof fraseFinal === 'string' ? tMs : (fraseFinal?.finMs || tMs)
    // -G3- el FINAL al modelo, con el inicio y el fin de cada palabra si el motor los dio; si no, sin tiempos
    // -NaN-: el modelo usa la hora de llegada.
    if (modeloRef.current) {
      const conTiempo = typeof fraseFinal === 'string' ? undefined : fraseFinal?.palabras
      modeloRef.current.oirFinal(conTiempo ?? texto.split(/\s+/).filter(Boolean).map((w) => ({ w, ini: NaN, fin: NaN })), tMs)
    }

    const pos = procesarFinal(cond, texto, tMs)
    if (pos) {
      bloqueConfirmadoRef.current = pos.bloque
      if (reg) {
        reg.anotar({
          desdeToken: pos.desdeToken,
          hastaToken: pos.hastaToken,
          inicioMs,
          finMs,
          textoReconocido: texto
        })
      }
      setPosicion(pos)
    }
  }

  function alNotificarVoz(hayVoz: boolean) {
    if (motorAvanceRef.current) {
      motorAvanceRef.current.voz(hayVoz, performance.now())
    }
  }

  function irAToken(token: number) {
    const seg = seguidorRef.current
    const motor = motorAvanceRef.current
    const tokens = tokensRef.current
    if (!seg || !motor || tokens.length === 0) return

    const destino = Math.max(0, Math.min(token, tokens.length - 1))
    seg.irAToken(destino)
    motor.irAToken(destino, performance.now())
    // -G3- el arrastre también recoloca el modelo: la persona dijo dónde está
    if (modeloRef.current) modeloRef.current.recolocar(destino)
    // -tarea 89-: el arrastre del texto mueve los dos y reinicia el arranque del motor.
    anotar({ tipo: 'seguidor', evento: 'irAToken', token: destino })

    const t = tokens[destino]
    bloqueConfirmadoRef.current = t.bloque
    setPosicion({ bloque: t.bloque, linea: t.linea, palabra: t.indiceEnLinea, desdeToken: destino, hastaToken: destino, movio: true })
  }

  // PARAR TERMINA LA TOMA -tarea 89, cuarta vuelta, 04-10-2026-. Seguidor y motor como recién
  // creados, puestos en `token`: 0 al Parar, o donde el usuario deja el texto en LISTO. Lo hace
  // reiniciarToma -conduccion.ts-, el único punto de reinicio entre tomas. Pausa → Seguir no pasa por
  // aquí. Antes: reiniciar() de abajo -sin uso- no limpiaba fallosParcialesSeguidos ni dejaba elegir dónde.
  function reiniciarEn(token: number) {
    const seg = seguidorRef.current
    const motor = motorAvanceRef.current
    const tokens = tokensRef.current
    if (!seg || !motor || tokens.length === 0) return
    const destino = reiniciarToma({ seguidor: seg, motor, tokens }, token)
    // -G3- una toma nueva: el modelo como recién creado, puesto en el mismo token que el seguidor
    if (modeloRef.current) {
      modeloRef.current.reiniciar()
      if (destino > 0) modeloRef.current.recolocar(destino)
    }
    if (registroRef.current) registroRef.current.limpiar()
    anotar({ tipo: 'seguidor', evento: 'reiniciado', token: destino })
    const t = tokens[destino]
    bloqueConfirmadoRef.current = t.bloque
    setPosicion({ bloque: t.bloque, linea: t.linea, palabra: t.indiceEnLinea, desdeToken: destino, hastaToken: destino, movio: destino > 0 })
  }

  return {
    bloqueActual: posicion.bloque,
    lineaActual: posicion.linea,
    palabraActual: posicion.palabra,
    totalTokens: tokensRef.current.length,
    movio: posicion.movio,
    alRecibirParcial,
    alRecibirFinal,
    alNotificarVoz,
    irAToken,
    reiniciarEn,
    motorAvance,
    registro: registroRef.current,
    // -G3- null con el interruptor apagado
    modelo
  }
}
