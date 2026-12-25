// LOS TRES PRIMEROS VIDEOS SIN MARCA DE AGUA -tres videos sin marca, 25-12-2026-. Sin Sigo+, en Android, los
// primeros videos que se guardan salen limpios; la persona sabe cuántos le quedan y, cuando no quedan, elige ANTES de
// guardar -DialogoMarca-. El número viene de Firebase -limiteSinMarca, limites.ts-, 3 por omisión.
//
// Qué se guarda: los id de las tomas guardadas limpias, en localStorage -clave sigo_videos_sin_marca-, porque el
// respaldo de Android ya lo incluye y vuelve al reinstalar. Se cuenta por toma: la misma toma nunca gasta dos. Si
// localStorage falla o trae algo que no sirve, se sigue con la copia en memoria y un aviso en la consola: nunca impide
// guardar.
//
// Reemplaza a decidirOfertaAlGuardarConMarca -cierreToma.ts-: la oferta ya no se abre sola después de guardar.
import { limiteSinMarca } from './limites'
import { estadoSuscripcion, suscribirSuscripcion } from './suscripcion'

export const CLAVE_VIDEOS_SIN_MARCA = 'sigo_videos_sin_marca'

// La copia en memoria: lo anotado en esta sesión, esté o no en localStorage.
const enMemoria: string[] = []

function avisar(...cosas: unknown[]) {
  console.warn('[videosSinMarca]', ...cosas)
}

function leerGuardados(): string[] {
  let guardados: string[] = []
  try {
    const crudo = localStorage.getItem(CLAVE_VIDEOS_SIN_MARCA)
    if (crudo !== null) {
      const lista: unknown = JSON.parse(crudo)
      if (Array.isArray(lista)) guardados = lista.filter((x): x is string => typeof x === 'string' && x !== '')
      else avisar('lo guardado no es una lista; sigue la copia en memoria')
    }
  } catch (e) {
    avisar('no se pudo leer; sigue la copia en memoria:', e)
  }
  const todos = guardados.slice()
  for (const id of enMemoria) if (!todos.includes(id)) todos.push(id)
  return todos
}

// Los id de las tomas que ya salieron limpias, en el orden en que salieron.
export function tomasSinMarca(): string[] {
  return leerGuardados()
}

// Límite menos los ya usados; nunca menos de cero.
export function quedanSinMarca(): number {
  return Math.max(0, limiteSinMarca() - leerGuardados().length)
}

export function yaContadaSinMarca(id: string): boolean {
  return leerGuardados().includes(id)
}

// Agrega la toma si no está y devuelve cuántos quedan.
export function anotarSinMarca(id: string): number {
  const lista = leerGuardados()
  if (!lista.includes(id)) lista.push(id)
  if (!enMemoria.includes(id)) enMemoria.push(id)
  try {
    localStorage.setItem(CLAVE_VIDEOS_SIN_MARCA, JSON.stringify(lista))
  } catch (e) {
    avisar('no se pudo guardar; queda en memoria por esta sesión:', e)
  }
  return Math.max(0, limiteSinMarca() - lista.length)
}

// Qué número de video limpio fue la toma -1 el primero-; 0 si no está.
export function numeroSinMarca(id: string): number {
  return leerGuardados().indexOf(id) + 1
}

// UN GUARDADO LIMPIO EN CURSO OCUPA SU LUGAR. Dos tomas a la vez con un solo video disponible no salen las dos
// limpias: la primera reserva; si falla, lo libera -soltarReservaSinMarca-.
const reservados = new Set<string>()
export function quedanParaReservar(id: string): number {
  const usados = leerGuardados()
  let ocupados = 0
  reservados.forEach((r) => { if (r !== id && !usados.includes(r)) ocupados += 1 })
  return Math.max(0, limiteSinMarca() - usados.length - ocupados)
}
export function reservarSinMarca(id: string): boolean {
  if (reservados.has(id)) return true
  if (quedanParaReservar(id) <= 0) return false
  reservados.add(id)
  return true
}
export function soltarReservaSinMarca(id: string): void {
  reservados.delete(id)
}

// LO QUE SE ELIGIÓ EN ESTA SESIÓN, en memoria como antes ofertaMarcaEnSesion. «Guardar con marca» deja de preguntar
// hasta que se cierre la app. Si pagó y el derecho no se confirmó -porConfirmar-, vuelve a preguntar aunque antes
// haya elegido la marca: quizá ya tiene Sigo+.
let eligioConMarca = false
let porConfirmar = false
export function anotarEligioConMarca(): void {
  eligioConMarca = true
}
export function anotarPorConfirmar(): void {
  porConfirmar = true
}
export function yaEligioConMarca(): boolean {
  return eligioConMarca && !porConfirmar
}

export type DecisionGuardado = 'limpio' | 'preguntar' | 'conMarca'
// En la web y con Sigo+, como hoy: limpio y sin gastar -eso lo decide quien guarda-. Una toma ya contada sale
// siempre limpia.
export function decidirGuardado(e: { nativa: boolean; conSuscripcion: boolean; quedan: number; yaContada: boolean; yaEligioConMarca: boolean }): DecisionGuardado {
  if (!e.nativa || e.conSuscripcion) return 'limpio'
  if (e.yaContada) return 'limpio'
  if (e.quedan > 0) return 'limpio'
  return e.yaEligioConMarca ? 'conMarca' : 'preguntar'
}

// Qué número va en video_guardado.cuenta -analitica.ts-: el número de video limpio; con marca, o del cuarto en
// adelante, 'despues'; con Sigo+, 'sigomas'.
export type CuentaSinMarca = '1' | '2' | '3' | 'despues' | 'sigomas'
export function cuentaDelGuardado(e: { conSuscripcion: boolean; conMarca: boolean; numero: number }): CuentaSinMarca {
  if (e.conSuscripcion) return 'sigomas'
  if (e.conMarca || e.numero < 1 || e.numero > 3) return 'despues'
  return String(e.numero) as '1' | '2' | '3'
}

// RECIÉN ABIERTA LA APP la suscripción puede estar en sinDatos: se espera su primer estado, hasta plazoMs. true si
// llegó; si no, quien llama sigue como sin Sigo+. Así quien paga no gasta un video ni recibe la pregunta.
export const PLAZO_ESPERA_SUSCRIPCION_MS = 3000
export function esperarEstadoSuscripcion(plazoMs: number = PLAZO_ESPERA_SUSCRIPCION_MS): Promise<boolean> {
  if (estadoSuscripcion().tipo !== 'sinDatos') return Promise.resolve(true)
  return new Promise<boolean>((resolver) => {
    let listo = false
    let quitar: (() => void) | null = null
    const terminar = (ok: boolean) => {
      if (listo) return
      listo = true
      clearTimeout(reloj)
      if (quitar) quitar()
      resolver(ok)
    }
    const reloj = setTimeout(() => terminar(false), plazoMs)
    quitar = suscribirSuscripcion(() => {
      if (estadoSuscripcion().tipo !== 'sinDatos') terminar(true)
    })
    if (estadoSuscripcion().tipo !== 'sinDatos') terminar(true)
  })
}

// UNA TOMA SE GUARDA UNA SOLA VEZ A LA VEZ, aunque se cierre y se vuelva a abrir su pantalla. Antes el candado
// -guardando- vivía solo en ReproductorGrabacion y se perdía al cerrarla. Los id que se están guardando viven aquí,
// fuera del componente; la pantalla los lee para mostrarse guardando.
const guardandose = new Set<string>()
const oyentesGuardado = new Set<() => void>()
function avisarGuardados() {
  oyentesGuardado.forEach((f) => f())
}
export function tomaGuardandose(id: string): boolean {
  return guardandose.has(id)
}
// true si empezó; false si esa toma ya se estaba guardando.
export function empezarGuardadoDeToma(id: string): boolean {
  if (guardandose.has(id)) return false
  guardandose.add(id)
  avisarGuardados()
  return true
}
export function terminarGuardadoDeToma(id: string): void {
  if (guardandose.delete(id)) avisarGuardados()
}
export function suscribirGuardados(f: () => void): () => void {
  oyentesGuardado.add(f)
  return () => {
    oyentesGuardado.delete(f)
  }
}

/** Solo pruebas: vuelve al estado de arranque de la app -lo de localStorage queda, como al reabrirla-. */
export function reiniciarSesionSinMarcaParaPruebas(): void {
  enMemoria.length = 0
  reservados.clear()
  guardandose.clear()
  eligioConMarca = false
  porConfirmar = false
  avisarGuardados()
}
