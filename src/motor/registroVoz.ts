// Funciones comunes para anotar el registro de voz (filas oido, llegada, palabras).
// Extraídas de MotorNativo para que MotorFlotante las use igual, sin copiarlas.
// Solo se encienden en HERRAMIENTAS (APK de prueba).
// -G1b, 08-12-2026- ceroAudioPerf va SIEMPRE en el reloj de performance.now(), no en la hora del teléfono:
// quien tenga inicioEpochMs lo convierte antes, con inicioEpochMs - (Date.now() - performance.now()).

import { anotar, msDelRegistro, generacionDiagnostico } from '../lib/diagnostico'

export type DatosResultadoVoz = {
  json: string
  llegadaEpochMs?: number
  audioFinMs?: number
  leidoEpochMs?: number
  procesadoEpochMs?: number
  rms?: number
  relevos?: number
  inicioEpochMs?: number
  rutaAudio?: string
  muestrasPorTrozo?: number
  // Solo en el final: [desde qué ms del audio, cuántos ms más tarde se captó de verdad]. Ver desvioEn.
  desvios?: Array<[number, number]>
}

// -estilos y filtros, 24-12-2026- LA HORA EN QUE SE CAPTÓ, PARA LOS SUBTÍTULOS. El micrófono entrega el primer sonido
// después de abrirse, y distinto cada vez: el subtítulo quedaba de 30 a 250 ms adelante de la voz -moto g86, 12
// tomas-. DesvioDelMicrofono.java lo mide y aquí se le suma a cada palabra lo de su momento. palabrasConTiempo, la del
// modelo que sigue la lectura, no lo usa: ese está ajustado con los tiempos de siempre.
export function desvioEn(desvios: Array<[number, number]> | undefined, audioMs: number): number {
  let d = 0
  for (const [desde, valor] of desvios ?? []) {
    if (desde > audioMs) break
    d = valor
  }
  return d
}

export function anotarOidoSiCorresponde(
  oidoInfo: { ruta: string; muestrasPorTrozo: number } | null,
  ceroAudioPerf: number | null,
  oidoAnotadoEn: number,
  generacionActual: number
): number {
  if (oidoInfo && ceroAudioPerf !== null && oidoAnotadoEn !== generacionActual) {
    anotar({
      tipo: 'oido',
      inicio: msDelRegistro(ceroAudioPerf),
      ruta: oidoInfo.ruta,
      muestrasPorTrozo: oidoInfo.muestrasPorTrozo
    })
    return generacionActual
  }
  return oidoAnotadoEn
}

export function anotarLlegada(
  d: DatosResultadoVoz,
  final: boolean,
  ceroAudioPerf: number | null,
  oidoInfo: { ruta: string; muestrasPorTrozo: number } | null,
  oidoAnotadoEn: number
): number {
  if (typeof d.llegadaEpochMs !== 'number') return oidoAnotadoEn
  const aRegistro = (epoch: number) => msDelRegistro(epoch - (Date.now() - performance.now()))
  const nuevaGen = anotarOidoSiCorresponde(oidoInfo, ceroAudioPerf, oidoAnotadoEn, generacionDiagnostico())
  anotar({
    tipo: 'llegada',
    final,
    nativo: aRegistro(d.llegadaEpochMs),
    audio: typeof d.audioFinMs === 'number' && ceroAudioPerf !== null ? msDelRegistro(ceroAudioPerf + d.audioFinMs) : undefined,
    leido: typeof d.leidoEpochMs === 'number' ? aRegistro(d.leidoEpochMs) : undefined,
    procesado: typeof d.procesadoEpochMs === 'number' ? aRegistro(d.procesadoEpochMs) : undefined,
    rms: d.rms,
    relevos: d.relevos
  })
  return nuevaGen
}

// -G3- LAS PALABRAS DE UN FINAL, PARA EL MODELO -desde G6, siempre; antes solo con el interruptor del modelo-. Las mismas que anotarPalabras escribe en el
// registro, pero en el reloj de performance.now() -ceroAudioPerf + start × 1000-, que es el de mostrar(ahora) en
// TeleprompterView. Así el modelo recibe inicio = 0: el cero del audio ya va sumado, y cada escuchar() -Pausa y
// Seguir en la ventana flotante- trae el suyo. Sin cero del audio o sin palabras, undefined: el modelo usa
// entonces la hora de llegada, como el prototipo con un FINAL sin tiempos.
export function palabrasConTiempo(
  json: string,
  ceroAudioPerf: number | null
): Array<{ w: string; ini: number; fin: number }> | undefined {
  if (ceroAudioPerf === null) return undefined
  try {
    const lista = JSON.parse(json).result
    if (!Array.isArray(lista) || lista.length === 0) return undefined
    return lista.map((p: { word: string; start: number; end: number }) => ({
      w: String(p.word),
      ini: ceroAudioPerf + p.start * 1000,
      fin: ceroAudioPerf + p.end * 1000
    }))
  } catch {
    return undefined
  }
}

export function anotarPalabras(json: string, final: boolean, ceroAudioPerf: number | null, desvios?: Array<[number, number]>): void {
  if (ceroAudioPerf === null) return
  try {
    const o = JSON.parse(json)
    const lista = final ? o.result : o.partial_result
    if (!Array.isArray(lista) || lista.length === 0) return
    const cero = ceroAudioPerf
    // Al cambiar de micrófono el desvío puede bajar: una palabra nunca queda antes que la anterior.
    let piso = -Infinity
    anotar({
      tipo: 'palabras',
      final,
      // Antes: ini: msDelRegistro(cero + p.start * 1000), fin: msDelRegistro(cero + p.end * 1000)
      palabras: lista.map((p: { word: string; start: number; end: number }) => {
        const d = desvioEn(desvios, p.start * 1000)
        const ini = Math.max(piso, cero + p.start * 1000 + d)
        const fin = Math.max(ini, cero + p.end * 1000 + d)
        piso = ini
        return { w: String(p.word), ini: msDelRegistro(ini), fin: msDelRegistro(fin) }
      })
    })
  } catch {
    // Un JSON raro no puede tumbar la lectura: la vara es opcional.
  }
}
