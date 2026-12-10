// VELOCIDAD FIJA -tarea 106, 14-10-2026, boceto aprobado: docs/pantallas/velocidad-fija/-.
//
// El segundo modo de lectura. «Con la voz» es el de siempre: el texto sigue lo que oye el
// reconocedor -desde G6, el modelo: motorModelo.ts- y NADA de este archivo lo toca. Antes: «-seguidor.ts,
// avance.ts, conduccion.ts-», el motor viejo de la voz, que salió en G6. «Velocidad
// fija» no escucha: el texto sube solo, a un ritmo que la persona elige.
//
// SIN NUMEROS: SIETE NIVELES PROPORCIONALES. El primer boceto ofrecia de 80 a 220 palabras por minuto
// de 10 en 10; Javier lo cambio por siete niveles, cada uno 14 % mas rapido que el anterior -la
// diferencia se siente igual subiendo de 1 a 2 que de 6 a 7-. Las palabras por minuto solo mueven el
// texto y calculan la duracion: NUNCA se muestran. En pantalla hay una barra de siete tramos y TalkBack
// dice «Velocidad, nivel N de 7».
// -2026-10-28, Javier- Baja un nivel toda la escala: el piso pasa de 100 a 88 y el techo de 220 a
// 193. Siguen siete tramos al ~14 %; el nivel inicial 4 queda en 130 palabras/minuto. No se migra
// el número guardado: quien tenía nivel 4 sigue en 4 (ahora más lento). Antes: [100, 114, 130, 148,
// 169, 193, 220].
import type { EstadoAvance, MotorDeAvance } from './avance'
import { segundosDeLectura } from '../datos/modelo'
import type { Renglon } from './renglones'

export type ModoLectura = 'voz' | 'fija'

export const NIVELES_PPM = [88, 100, 114, 130, 148, 169, 193]
export const NIVELES = NIVELES_PPM.length
export const NIVEL_POR_OMISION = 4

export function acotarNivel(nivel: number): number {
  if (!Number.isFinite(nivel)) return NIVEL_POR_OMISION
  return Math.min(NIVELES, Math.max(1, Math.round(nivel)))
}

export function ppmDeNivel(nivel: number): number {
  return NIVELES_PPM[acotarNivel(nivel) - 1]
}

// Antes: ritmoDeLosUltimosSegundos -orden 2, punto 3, 26-10-2026- calculaba el ppm de la voz
// al pasar al motor fijo al límite. 27-10-2026, pasada teléfono PR 157: al límite se pausa;
// ya no hay forzada a fija ni esta función (Javier autorizó quitarla y su prueba).


// Un toque: un nivel arriba o abajo, sin salirse de 1..7.
export function subirNivel(nivel: number): number { return acotarNivel(nivel + 1) }
export function bajarNivel(nivel: number): number { return acotarNivel(nivel - 1) }

// «dura aprox.» con Velocidad fija: palabras ÷ palabras por minuto del nivel, con la MISMA cuenta de
// siempre -segundosDeLectura-.
export function segundosConNivel(palabras: number, nivel: number): number {
  return segundosDeLectura(palabras, ppmDeNivel(nivel))
}

// LO QUE SE GUARDA. Claves propias: «Con la voz» sin nada guardado es lo de siempre.
const CLAVE_MODO = 'sigo_modo_lectura'
const CLAVE_NIVEL = 'sigo_nivel_velocidad'

export function modoGuardado(): ModoLectura {
  try { return localStorage.getItem(CLAVE_MODO) === 'fija' ? 'fija' : 'voz' } catch { return 'voz' }
}
export function nivelGuardado(): number {
  try {
    const v = localStorage.getItem(CLAVE_NIVEL)
    return v === null ? NIVEL_POR_OMISION : acotarNivel(Number(v))
  } catch { return NIVEL_POR_OMISION }
}

// Un solo estado para toda la app: la ficha, el panel, el dock y la toma leen y escriben el mismo.
type EstadoVelocidad = { modo: ModoLectura; nivel: number }
let estado: EstadoVelocidad | null = null
const oyentes = new Set<() => void>()
export function estadoVelocidad(): EstadoVelocidad {
  if (estado === null) estado = { modo: modoGuardado(), nivel: nivelGuardado() }
  return estado
}
export function suscribirVelocidad(f: () => void): () => void {
  oyentes.add(f)
  return () => { oyentes.delete(f) }
}
function cambiar(nuevo: EstadoVelocidad) {
  estado = nuevo
  oyentes.forEach((f) => f())
}
export function fijarModo(modo: ModoLectura) {
  try { localStorage.setItem(CLAVE_MODO, modo) } catch { /* sin guardado, sigue en memoria */ }
  cambiar({ ...estadoVelocidad(), modo })
}
export function fijarNivel(nivel: number) {
  const n = acotarNivel(nivel)
  try { localStorage.setItem(CLAVE_NIVEL, String(n)) } catch { /* sin guardado, sigue en memoria */ }
  cambiar({ ...estadoVelocidad(), nivel: n })
}
// Para las pruebas: vuelve a leer lo guardado.
export function olvidarEstadoVelocidad() { estado = null }

// EL MOTOR DE VELOCIDAD FIJA. Habla el mismo idioma que el de la voz -MotorDeAvance-, asi la vista,
// la pastilla del tiempo y el arrastre a mano lo usan sin saber cual es. No oye: oirParcial, oirFinal y
// oirVolumen no hacen nada. -G6- Antes: «confirmar, tentativo, falloCalce y voz no hacen nada», la interfaz
// del motor viejo. Avanza solo mientras corre -seguir/pausar-, a las palabras por
// minuto del nivel, y se detiene en la ultima palabra.
export interface MotorFijo extends MotorDeAvance {
  readonly esFijo: true
  seguir(tMs: number): void
  pausar(tMs: number): void
  cambiarNivel(nivel: number, tMs: number): void
  // Antes: cambiarRitmo(ppm, tMs) — ritmo exacto al forzar fija al límite (orden 2, 26-10-2026).
  // 27-10-2026: vía retirada; al límite se pausa. Javier autorizó quitar cambiarRitmo.
  corriendo(): boolean
}

export function esMotorFijo(m: MotorDeAvance | null | undefined): m is MotorFijo {
  return !!m && (m as Partial<MotorFijo>).esFijo === true
}

export function crearMotorFijo(totalTokens: number, nivel: number = NIVEL_POR_OMISION): MotorFijo {
  let posicion = 0
  let ppm = ppmDeNivel(nivel)
  let corre = false
  let tPrevio: number | null = null
  const ultimo = Math.max(0, totalTokens - 1)
  let ultimoEstado: EstadoAvance = armar(0)

  // -G6- tMs ya no se guarda en el estado -tUltimoCalceMs salió-; queda la firma para no tocar a quien llama.
  function armar(_tMs: number): EstadoAvance {
    return {
      posicion,
      avanzando: corre && posicion < ultimo,
      estado: 'SIGUIENDO',
      motivoFreno: null,
      ppmEstimadas: ppm,
      // La «ultima palabra oida» es la que esta pasando: la vista no adelanta nada -no hay demora
      // del reconocedor que compensar-.
      // -G6- tUltimoCalceMs salió de EstadoAvance con la conducción vieja. Antes: ultimoCalce: Math.floor(posicion),
      // tUltimoCalceMs: tMs
      ultimoCalce: Math.floor(posicion)
    }
  }
  function avanzarHasta(tMs: number) {
    if (corre && tPrevio !== null && tMs > tPrevio) {
      posicion = Math.min(ultimo, posicion + ((tMs - tPrevio) * ppm) / 60000)
    }
    tPrevio = tMs
  }

  return {
    esFijo: true,
    // -G6- Antes: confirmar() {}, tentativo() {}, falloCalce() {}, voz() {}
    oirParcial() {},
    oirFinal() {},
    oirVolumen() {},
    estadoEn(tMs: number) {
      avanzarHasta(tMs)
      ultimoEstado = armar(tMs)
      return ultimoEstado
    },
    leerEstado() {
      return ultimoEstado
    },
    irAToken(token: number, tMs: number) {
      posicion = Math.max(0, Math.min(ultimo, token))
      tPrevio = tMs
      ultimoEstado = armar(tMs)
    },
    reiniciar() {
      posicion = 0
      corre = false
      tPrevio = null
      ultimoEstado = armar(0)
    },
    seguir(tMs: number) {
      corre = true
      tPrevio = tMs
    },
    pausar(tMs: number) {
      avanzarHasta(tMs)
      corre = false
      ultimoEstado = armar(tMs)
    },
    cambiarNivel(n: number, tMs: number) {
      // Lo andado hasta ahora va al ritmo de antes; desde aqui, al nuevo.
      avanzarHasta(tMs)
      ppm = ppmDeNivel(n)
    },
    // Antes: cambiarRitmo(ppmExacto, tMs) — 27-10-2026 retirada con la forzada a fija.
    corriendo() {
      return corre
    }
  }
}

// PALABRAS A PIXELES, PAREJO -correccion 1, 14-10-2026-. Medido en el telefono -.motor.txt, nivel 4-:
// la posicion del motor fijo subia pareja, pero la pantalla seguia la cadena de la voz -renglon trabado,
// blanco que cambia una vez por renglon- y quedaba quieta 2 a 3 s para despues saltar ~33 px en 250 ms.
// Con Velocidad fija el texto sube a pixeles por segundo constantes: un solo factor para todo el
// texto, del primer renglon al ultimo, sin escalones por renglon. Con la voz no se usa.
export function pxPorPalabra(renglones: Renglon[]): number {
  if (renglones.length < 2) return 0
  const primero = renglones[0]
  const ultimo = renglones[renglones.length - 1]
  const palabras = ultimo.desdeToken - primero.desdeToken
  return palabras > 0 ? (ultimo.top - primero.top) / palabras : 0
}

// El pixel de una posicion -en palabras, con fraccion-. Sin renglones, 0; con uno, su top.
export function pxDePosicion(posicion: number, renglones: Renglon[]): number {
  if (renglones.length === 0) return 0
  const primero = renglones[0]
  return primero.top + (posicion - primero.desdeToken) * pxPorPalabra(renglones)
}

// La inversa: la posicion -en palabras- de un pixel. Para soltar el arrastre donde quedo la pantalla.
// Sin renglones, o con uno solo, 0 -o el primer token-: no hay con que dividir.
export function posicionDePx(px: number, renglones: Renglon[]): number {
  if (renglones.length === 0) return 0
  const k = pxPorPalabra(renglones)
  const primero = renglones[0]
  if (k === 0) return primero.desdeToken
  return primero.desdeToken + (px - primero.top) / k
}

// El renglon de un pixel, para la franja de foco: el i con renglones[i].top <= px < renglones[i+1].top.
// Antes del primero, 0; despues del ultimo, el ultimo.
export function renglonDePx(px: number, renglones: Renglon[]): number {
  let i = 0
  while (i + 1 < renglones.length && renglones[i + 1].top <= px) i++
  return i
}

// LA FRANJA DE FOCO ENCIENDE DOS RENGLONES -15-10-2026, Javier-. Con el texto subiendo parejo, el renglon
// encendido es el que acaba de llegar a la altura de lectura, y se va enseguida: «se enciende pero como
// esta en automatico se va pronto». Encendidos el que se lee y el que viene, el siguiente ya esta listo
// cuando se termina el primero. Se probo pensar encender antes un solo renglon -medio renglon antes de
// llegar-: dura menos en su sitio y el problema se repetia.
export const RENGLONES_FRANJA = 2

// Los tokens encendidos: desde el primero del renglon idx hasta antes del primero del renglon idx + n.
// Al final del texto, hasta el ultimo -Infinity-.
export function tokensDeLaFranja(idx: number, renglones: Renglon[], n: number = RENGLONES_FRANJA): { desde: number; hasta: number } {
  return {
    desde: renglones[idx]?.desdeToken ?? 0,
    hasta: renglones[idx + n]?.desdeToken ?? Infinity
  }
}

// LOS CONTROLES DE LA LECTURA SE VAN SOLOS -15-10-2026, Javier-: si cuenta la espera de 4 s de App.tsx
// -MS_CONTROLES_A_LA_VISTA-. Con la voz, mientras el reconocedor escucha o corre la cuenta regresiva.
// Con Velocidad fija la voz no escucha en Leer -y en Grabar solo para subtitulos-: cuenta el texto
// andando, sin pausa. Antes solo miraba la voz, y con Velocidad fija los controles no se iban nunca.
export function controlesSeVanSolos(e: { escuchando: boolean; cuentaRegresiva: boolean; fija: boolean; leyendo: boolean; enPausa: boolean }): boolean {
  return e.escuchando || e.cuentaRegresiva || (e.fija && e.leyendo && !e.enPausa)
}
