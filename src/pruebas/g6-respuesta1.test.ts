// G6, RESPUESTA-G6-1: lo que pidió Javier sobre el motor único. (1) el calce del registro es el token de la
// última sub-palabra dicha; (3b) la memoria del modelo no crece con el largo de la lectura; (6) la barra de
// tiempo mide las palabras por minuto de verdad. Sin temporizadores: las horas se pasan a mano.
import { afterEach, describe, expect, test } from 'vitest'
import { crearModelo } from '../lib/modelo'
import { crearMotorDelModelo } from '../lib/motorModelo'
import { tokenizarGuion } from '../lib/tokensGuion'
import { activarDiagnostico, comoTexto } from '../lib/diagnostico'

afterEach(() => activarDiagnostico(false))

const calces = () => comoTexto().split('\n').filter((l) => l.includes('\tcalce\t')).map((l) => l.split('\t')[2])

describe('G6, RESPUESTA-G6-1 punto 1: el calce es el token de la última palabra dicha', () => {
  // Una acotación al principio -no es sub-palabra- y una cifra que se dice en cinco -«mil novecientos treinta y
  // seis»-. Dicho hasta «ciudad», el modelo cuenta 15 sub-palabras, pero «ciudad» es el token 11 del guion: con
  // Math.floor(cStar) el calce sería 15 y subtitulos.ts cortaría el subtítulo cuatro palabras más allá.
  const GUION = '[sonríe] En 1936 llegaron los barcos al puerto viejo de la ciudad y nadie salió a recibirlos esa noche'
  test('el calce anotado es el índice del token, no la cuenta de sub-palabras', () => {
    const tokens = tokenizarGuion(GUION)
    expect(tokens[0].esAcotacion).toBe(true)
    expect(tokens[11].palabra).toBe('ciudad')
    const motor = crearMotorDelModelo(crearModelo(GUION, 0, undefined, 'es'))
    activarDiagnostico(true)
    const dicho = 'en mil novecientos treinta y seis llegaron los barcos al puerto viejo de la ciudad'.split(' ')
    let t = 1000
    for (let k = 1; k <= dicho.length; k++) {
      t += 300
      motor.oirVolumen(0.1, t)
      motor.oirParcial(dicho.slice(0, k).join(' '), t)
      for (let j = 0; j < 5; j++) {
        t += 20
        motor.oirVolumen(0.1, t)
        motor.estadoEn(t)
      }
    }
    const conToken = calces().filter((c) => c.startsWith('token '))
    const ultimo = conToken[conToken.length - 1]
    expect(ultimo).toMatch(/^token 11: /)
    expect(motor.modelo.estado().cStar).toBeGreaterThanOrEqual(15)
    // Sube de a uno o más, nunca baja: un subtítulo ya armado no se deshace.
    const numeros = conToken.map((c) => Number(c.match(/^token (\d+)/)![1]))
    for (let i = 1; i < numeros.length; i++) expect(numeros[i]).toBeGreaterThan(numeros[i - 1])
  })
})

// Un guion largo de palabras que no se repiten seguidas.
const PALABRAS = ('casa perro luna mesa campo verde noche barco puerto calle libro tarde fuego piedra nube arena ' +
  'monte cielo viento lago').split(' ')
function guionLargo(n: number): string {
  const out: string[] = []
  for (let i = 0; i < n; i++) out.push(PALABRAS[(i * 7 + Math.floor(i / PALABRAS.length)) % PALABRAS.length])
  return out.join(' ')
}

describe('G6, RESPUESTA-G6-1 punto 6: las palabras por minuto', () => {
  test('leyendo a unas 100 palabras por minuto, la barra estima unas 100 y no 150', () => {
    const g = guionLargo(200)
    const pal = g.split(' ')
    const motor = crearMotorDelModelo(crearModelo(g, 0, undefined, 'es'))
    expect(motor.estadoEn(0).ppmEstimadas).toBe(150)
    let t = 1000
    let frase: string[] = []
    // Una palabra cada 600 ms = 100 por minuto, durante 60 palabras. Un FINAL cada 8 palabras, como Vosk.
    for (let k = 0; k < 60; k++) {
      frase.push(pal[k])
      for (let j = 0; j < 6; j++) {
        t += 100
        motor.oirVolumen(0.1, t)
        motor.estadoEn(t)
      }
      if (frase.length === 8) {
        motor.oirFinal(frase.map((w) => ({ w, ini: Number.NaN, fin: Number.NaN })), t)
        frase = []
      } else motor.oirParcial(frase.join(' '), t)
    }
    const ppm = motor.estadoEn(t).ppmEstimadas
    expect(ppm).toBeGreaterThan(85)
    expect(ppm).toBeLessThan(115)
  })
})

describe('G6, RESPUESTA-G6-1 punto 3b: la memoria del modelo no crece con la lectura', () => {
  test('una lectura simulada de 60 minutos deja la memoria plana', () => {
    const g = guionLargo(400)
    const pal = g.split(' ')
    const modelo = crearModelo(g, 0, undefined, 'es')
    const motor = crearMotorDelModelo(modelo)
    let t = 1000
    let k = 0
    let n = 0
    let frase: string[] = []
    const fotos: Array<{ min: number; voz: number; cacheE: number }> = []
    // 60 minutos, volumen cada 100 ms. Lee el guion; cuando se termina, lo arrastra al principio -recolocar- y
    // sigue. Cada 10 palabras dice una que no está en el guion y que no se repite -llena el caché de emisiones-.
    // Cada 5 minutos, un silencio de 40 s: la hora de lo último oído se queda quieta.
    while (t < 1000 + 60 * 60000) {
      const minuto = Math.floor((t - 1000) / 60000)
      const enSilencio = minuto % 5 === 4 && (t - 1000) % 60000 < 40000
      for (let j = 0; j < 6; j++) {
        t += 100
        motor.oirVolumen(enSilencio ? 0.001 : 0.1, t)
        motor.estadoEn(t)
      }
      if (enSilencio) continue
      n++
      frase.push(n % 10 === 0 ? `ruido${n}` : pal[k++])
      if (k >= pal.length) {
        k = 0
        motor.irAToken(0, t)
      }
      if (frase.length === 8) {
        motor.oirFinal(frase.map((w) => ({ w, ini: Number.NaN, fin: Number.NaN })), t)
        frase = []
      } else motor.oirParcial(frase.join(' '), t)
      if ((t - 1000) % 600000 < 600 && t > 600000) fotos.push({ min: Math.round((t - 1000) / 60000), ...modelo.memoria() })
    }
    const fin = modelo.memoria()
    // 36.000 muestras de volumen y más de 500 palabras distintas: sin tope, voz llegaría a 36.000.
    expect(fin.voz).toBeLessThan(1024 + 400)
    expect(fin.cacheE).toBeLessThanOrEqual(256)
    for (const f of fotos) {
      expect(f.voz).toBeLessThan(1024 + 400)
      expect(f.cacheE).toBeLessThanOrEqual(256)
    }
    expect(fotos.length).toBeGreaterThanOrEqual(4)
  })
})
