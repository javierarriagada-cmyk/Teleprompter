// G1b, 08-12-2026: EL REGISTRO DE LA VENTANA FLOTANTE SE PUEDE MEDIR. Prueba de lógica, sin píxeles.
//
// Arma el registro por el camino real de la ventana: los mensajes 'voz' que manda VentanaDePrueba.java
// entran a MotorFlotante.recibir -dos aperturas del micrófono, como Pausa y Seguir-, y la página le pone
// la cabecera común con el guion y «# camino: flotante». Después lo pasa por la vara y por la ilusión
// -scripts/vara.ts y scripts/ilusion.ts, lo mismo que corre npm run ilusion-.
//
// El segundo parche de Grok anotaba la fila 'oido' y las palabras en la hora del teléfono -1.796.733.058.008
// ms- y la llegada en el reloj del registro -501 ms-: compilaba y la vara no alineaba nada. Por eso esta
// prueba mira también que todo quede en el mismo reloj.
import { describe, expect, test } from 'vitest'
import { activarDiagnostico, comoTexto } from '../lib/diagnostico'
import { cabeceraMotor } from '../lib/cabeceraMotor'
import { MotorFlotante } from '../motor/MotorFlotante'
import { calcularVara } from '../../scripts/vara'

const GUION = 'hola mundo querido\nadiós amigo mío'

function final(palabras: [string, number, number][]): string {
  return JSON.stringify({
    text: palabras.map((p) => p[0]).join(' '),
    result: palabras.map(([word, start, end]) => ({ word, start, end, conf: 1 }))
  })
}

function registroDeVentana(): string {
  activarDiagnostico(true)
  const motor = new MotorFlotante()
  motor.fijarSesion(7)
  void motor.iniciar({ lang: 'es' })
  const finales: { texto: string; inicioMs: number; finMs: number }[] = []
  motor.onFinal((e) => finales.push(e))

  // Primera apertura: el aviso llega como un 'voz' vacío con el cero del audio y su .pcm.
  const cero1 = Date.now()
  motor.recibir({ sesion: 7, evento: 'parcial', json: '{}', inicioEpochMs: cero1, rutaAudio: '/oido/1.pcm', muestrasPorTrozo: 320 })
  motor.recibir({
    sesion: 7, evento: 'final', json: final([['hola', 0.2, 0.5], ['mundo', 0.6, 0.9], ['querido', 1.0, 1.5]]),
    llegadaEpochMs: cero1 + 1700, audioFinMs: 1600, leidoEpochMs: cero1 + 1610, procesadoEpochMs: cero1 + 1650, relevos: 0
  })

  // Pausa y Seguir: el aviso de la reapertura puede llegar con el motor detenido -ver MotorFlotante.detener-.
  void motor.detener()
  const cero2 = cero1 + 5000
  motor.recibir({ sesion: 7, evento: 'parcial', json: '{}', inicioEpochMs: cero2, rutaAudio: '/oido/2.pcm', muestrasPorTrozo: 320 })
  void motor.iniciar({ lang: 'es' })
  motor.recibir({
    sesion: 7, evento: 'final', json: final([['adiós', 0.1, 0.5], ['amigo', 0.6, 0.9], ['mío', 1.0, 1.3]]),
    llegadaEpochMs: cero2 + 1500, audioFinMs: 1400, leidoEpochMs: cero2 + 1410, procesadoEpochMs: cero2 + 1450, relevos: 1
  })

  // Una FINAL vacía se anota pero no llega al seguidor -igual que MotorNativo-.
  motor.recibir({ sesion: 7, evento: 'final', json: '{"text":""}', llegadaEpochMs: cero2 + 2000 })

  expect(finales.map((f) => f.texto)).toEqual(['hola mundo querido', 'adiós amigo mío'])
  // La FINAL va en la hora del teléfono, con el tiempo de sus palabras, como la de la app.
  expect(finales[0].inicioMs).toBeCloseTo(cero1 + 200, 0)
  expect(finales[1].finMs).toBeCloseTo(cero2 + 1300, 0)

  const cabecera = cabeceraMotor({
    engine: 'nativo', fontSize: 24, tipoFuente: 'sans', columnaAngosta: false, marginPercent: 10,
    anclajeZona: 'arriba', layout: 'flotante', idioma: 'es', guionTexto: GUION, camino: 'flotante'
  })
  return cabecera + '\n' + comoTexto()
}

describe('G1b: el registro de la ventana flotante, con dos aperturas del micrófono', () => {
  test('todas las filas quedan en el reloj del registro', () => {
    const texto = registroDeVentana()
    const oidos = texto.split('\n').filter((l) => /\toido\t/.test(l))
    expect(oidos).toHaveLength(2)
    // Ningún número de la hora del teléfono -trece cifras- en las filas oido, llegada ni palabras.
    const filas = texto.split('\n').filter((l) => /\t(oido|llegada|palabras)\t/.test(l))
    for (const f of filas) expect(f).not.toMatch(/\d{13}/)
    // La segunda apertura queda unos 5 s después de la primera, como en el teléfono.
    const inicios = oidos.map((l) => Number(/inicio=(-?\d+)/.exec(l)![1]))
    expect(inicios[1] - inicios[0]).toBeGreaterThan(4900)
    expect(inicios[1] - inicios[0]).toBeLessThan(5100)
  })

  test('la vara lee el guion y los dos audios, como camino flotante', () => {
    const texto = registroDeVentana()
    const v = calcularVara(texto)
    expect(v.camino).toBe('flotante')
    expect(v.oidos.map((o) => o.ruta)).toEqual(['/oido/1.pcm', '/oido/2.pcm'])
    expect(v.tokens).toBe(6)
    expect(v.palabras_vosk).toBe(6)
    expect(v.tokens_con_tiempo).toBe(6)
    // Las palabras de la segunda apertura caen después de las de la primera.
    const porTok = [...v.ocurrencias].sort((a, b) => a.tok - b.tok)
    expect(porTok[3].ini).toBeGreaterThan(porTok[2].fin + 3000)
    // La ilusión entera -evaluarRegistroIlusion- no se corre acá: además de la vara necesita las filas de
    // cuadros que anota el seguidor de la página, y sin ellas repetirLectura se cae -repetidor.ts:274, de G1-.
    // Con un registro sacado del teléfono se comprueba con npm run ilusion.
  })
})
