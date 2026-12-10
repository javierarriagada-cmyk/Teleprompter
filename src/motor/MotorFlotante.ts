// PROTOTIPO DE LA VENTANA FLOTANTE, 08-11-2026: la lectura de Sigo sobre otra app, siguiendo la voz mientras esa app graba. Esta rama no va a main ni a Play.

import { publicarNivelVoz } from '../lib/nivelVoz'
import { EventoFinal, EventoParcial, MotorDeVoz } from './MotorDeVoz'
import { textoDe } from './textoDeVosk'
// -G3- Antes: import { anotarLlegada, anotarPalabras, type DatosResultadoVoz } from './registroVoz'
import { anotarLlegada, anotarPalabras, palabrasConTiempo, type DatosResultadoVoz } from './registroVoz'
// Aquí se importaba el interruptor del modelo -interruptorModelo.ts-; salió en G6: las palabras van siempre.

export type EventoVozFlotante = DatosResultadoVoz & {
  sesion: number
  evento: 'parcial' | 'final'
}

// Recibe los eventos que el nativo reenvía a la ventana. No abre el micrófono:
// eso lo hace App con MotorNativo, en la actividad.
export class MotorFlotante implements MotorDeVoz {
  readonly id = 'nativo' as const
  readonly nombre = 'Vosk flotante'

  private listenersParcial: ((e: EventoParcial) => void)[] = []
  private listenersFinal: ((e: EventoFinal) => void)[] = []
  private listenersError: ((e: Error) => void)[] = []
  private activo = false
  private sesion = 0
  private ceroAudioEpoch: number | null = null
  private oidoInfo: { ruta: string; muestrasPorTrozo: number } | null = null
  private oidoAnotadoEn = -1

  fijarSesion(n: number) {
    this.sesion = n
  }

  async disponible(): Promise<boolean> {
    return true
  }

  async listo(): Promise<boolean> {
    return true
  }

  async iniciar(_opciones: { lang: string }): Promise<void> {
    this.activo = true
  }

  async detener(): Promise<void> {
    this.activo = false
    // -G1b, 08-12-2026- El cero del audio y su .pcm NO se olvidan al detener: con Pausa y Seguir, el aviso de
    // la reapertura -VentanaDePrueba.avisarAperturaAudio- puede llegar antes que el iniciar de la página, y
    // si detener lo borrara la lectura quedaría sin fila 'oido'. Cada apertura nueva los reemplaza.
    // Antes -parche de Grok, 07-12-2026-: this.ceroAudioEpoch = null; this.oidoInfo = null
    publicarNivelVoz(0)
  }

  recibir(mensaje: EventoVozFlotante): void {
    // Antes -hasta G1b, 08-12-2026-: primero «if (!this.activo) return» y después la sesión.
    if (mensaje.sesion !== this.sesion) return

    // APERTURA O REAPERTURA DEL MICRÓFONO -G1b-. Se guarda aunque el motor todavía no esté activo: ver detener().
    if (typeof mensaje.inicioEpochMs === 'number') {
      this.ceroAudioEpoch = mensaje.inicioEpochMs
      this.oidoInfo = mensaje.rutaAudio
        ? { ruta: mensaje.rutaAudio, muestrasPorTrozo: mensaje.muestrasPorTrozo ?? 0 }
        : null
      this.oidoAnotadoEn = -1
    }

    if (!this.activo) return

    const campo = mensaje.evento === 'final' ? 'text' : 'partial'
    const texto = textoDe(mensaje.json, campo)
    if (typeof mensaje.rms === 'number') publicarNivelVoz(mensaje.rms)

    // Anota siempre (llegada y palabras), igual que MotorNativo.
    // EL RELOJ DEL REGISTRO -G1b, 08-12-2026-. Las funciones comunes esperan el cero del audio en el reloj de
    // performance.now(), igual que MotorNativo -ceroAudioPerf, en escuchar()-. El parche de Grok les pasaba la
    // hora del teléfono: las filas 'oido' y 'palabras' salían en 1.796.733.058.008 ms y la 'llegada' en 501,
    // y la vara no podía comparar nada. La conversión es la misma de MotorNativo.
    const ceroAudioPerf = this.ceroAudioEpoch === null ? null : this.ceroAudioEpoch - (Date.now() - performance.now())
    this.oidoAnotadoEn = anotarLlegada(
      mensaje,
      mensaje.evento === 'final',
      ceroAudioPerf,
      this.oidoInfo,
      this.oidoAnotadoEn
    )
    anotarPalabras(mensaje.json, mensaje.evento === 'final', ceroAudioPerf)

    // Solo entrega a los listeners si hay texto, igual que MotorNativo.
    if (!texto.trim()) return

    if (mensaje.evento === 'final') {
      // Tiempos en epoch ms (inicioEpochMs + start/end * 1000), no en performance.now().
      let inicioMs = Date.now()
      let finMs = Date.now()
      try {
        const o = JSON.parse(mensaje.json)
        if (Array.isArray(o.result) && o.result.length > 0 && this.ceroAudioEpoch !== null) {
          const primero = o.result[0]
          const ultimo = o.result[o.result.length - 1]
          if (typeof primero.start === 'number') inicioMs = this.ceroAudioEpoch + primero.start * 1000
          if (typeof ultimo.end === 'number') finMs = this.ceroAudioEpoch + ultimo.end * 1000
        }
      } catch {
        // Si no hay result, mantiene el comportamiento de hoy.
      }
      // -G3- con el modelo, las palabras con tiempo en el reloj de performance.now(), igual que MotorNativo.
      // Antes: this.listenersFinal.forEach((cb) => cb({ texto, inicioMs, finMs }))
      // -G6- Siempre, sin interruptor. Antes: const palabras = <interruptor> ? palabrasConTiempo(mensaje.json, ceroAudioPerf) : undefined
      const palabras = palabrasConTiempo(mensaje.json, ceroAudioPerf)
      this.listenersFinal.forEach((cb) => cb(palabras ? { texto, inicioMs, finMs, palabras } : { texto, inicioMs, finMs }))
    } else {
      this.listenersParcial.forEach((cb) => cb({ texto }))
    }
  }

  onParcial(cb: (e: EventoParcial) => void): () => void {
    this.listenersParcial.push(cb)
    return () => {
      this.listenersParcial = this.listenersParcial.filter((x) => x !== cb)
    }
  }

  onFinal(cb: (e: EventoFinal) => void): () => void {
    this.listenersFinal.push(cb)
    return () => {
      this.listenersFinal = this.listenersFinal.filter((x) => x !== cb)
    }
  }

  onError(cb: (e: Error) => void): () => void {
    this.listenersError.push(cb)
    return () => {
      this.listenersError = this.listenersError.filter((x) => x !== cb)
    }
  }
}
