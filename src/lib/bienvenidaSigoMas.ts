// -Sigo+ para siempre, 25-12-2026- esParaSiempre. Antes: import { estadoSuscripcion, suscribirSuscripcion, tieneSuscripcion } from './suscripcion'
import { estadoSuscripcion, suscribirSuscripcion, tieneSuscripcion, esParaSiempre } from './suscripcion'
import type { LugarOferta } from './oferta'
import type { ClaveTexto } from '../textos'

// LA BIENVENIDA DE SIGO+ -orden «Sigo+ se nota», 22-11-2026-. Un cliente pagó Sigo+ y no supo si había
// pagado: la oferta se cerraba y la app no cambiaba en nada visible. Aquí vive, en memoria, la bienvenida
// pendiente que dibuja BienvenidaSigoMas.tsx -en Ajustes, en la portada, en LISTO o en la pausa-.
//
// Reglas:
//   - Solo con «PURCHASED» de presentPaywall -oferta.ts- y solo cuando suscripcion.ts confirma el derecho
//     activo: si tieneSuscripcion() ya es true, en el acto; si no, se espera el cambio con
//     suscribirSuscripcion hasta PLAZO_DERECHO_MS. Si no llega, no hay bienvenida y queda un
//     console.warn('[oferta]', …).
//   - «CANCELLED», «ERROR», «NOT_PRESENTED» y «RESTORED» no dejan bienvenida: una restauración no se
//     anuncia como compra nueva.
//   - Guarda el lugar de la oferta, si es prueba -periodo TRIAL del estado- y su término -vence-.
//   - Sale una vez por compra: solo la pone el resultado de la oferta, nunca una respuesta de RevenueCat
//     ni la vuelta a primer plano. Se borra al cerrarla con la cruz. No se guarda en el teléfono.
//
// Estado para useSyncExternalStore, con suscribir/estado como suscripcion.ts.

// -Sigo+ para siempre, 25-12-2026- paraSiempre: compró para siempre -esParaSiempre, suscripcion.ts-; opcional, sin él
// es lo de hoy. Antes, sin paraSiempre.
export type BienvenidaPendiente = {
  lugar: LugarOferta
  prueba: boolean
  vence: string | null
  paraSiempre?: boolean
}

export const PLAZO_DERECHO_MS = 10_000

let pendiente: BienvenidaPendiente | null = null
const oyentes = new Set<() => void>()
function fijar(b: BienvenidaPendiente | null) {
  pendiente = b
  oyentes.forEach((f) => f())
}

export function estadoBienvenidaSigoMas(): BienvenidaPendiente | null {
  return pendiente
}
export function suscribirBienvenidaSigoMas(f: () => void): () => void {
  oyentes.add(f)
  return () => {
    oyentes.delete(f)
  }
}
// La cruz. Cerrada, no vuelve: nada más la pone de nuevo salvo otra compra.
export function cerrarBienvenidaSigoMas() {
  if (pendiente) fijar(null)
}

/** Solo pruebas: vuelve al estado de arranque. */
export function olvidarBienvenidaSigoMasParaPruebas() {
  pendiente = null
  ajustesAbiertos = 0
  oyentes.forEach((f) => f())
}

// La bienvenida con el estado de la suscripción de ese momento.
function ponerDesdeEstado(lugar: LugarOferta) {
  const e = estadoSuscripcion()
  if (e.tipo !== 'conSuscripcion') return
  // -Sigo+ para siempre- Y si es para siempre. Antes: fijar({ lugar, prueba: e.periodo === 'TRIAL', vence: e.vence ?? null })
  fijar({ lugar, prueba: e.periodo === 'TRIAL', vence: e.vence ?? null, ...(esParaSiempre(e) ? { paraSiempre: true } : {}) })
}

// Lo que hace oferta.ts con el «result» de presentPaywall. Devuelve true si quedó una bienvenida.
// No bloquea a quien abre la oferta: abrirOferta no la espera.
export function anunciarCompra(lugar: LugarOferta, resultado: string | undefined, plazoMs: number = PLAZO_DERECHO_MS): Promise<boolean> {
  if (resultado !== 'PURCHASED') return Promise.resolve(false)
  try {
    if (tieneSuscripcion()) {
      ponerDesdeEstado(lugar)
      return Promise.resolve(true)
    }
    return new Promise<boolean>((resolver) => {
      let listo = false
      let quitar: (() => void) | null = null
      const terminar = (ok: boolean) => {
        if (listo) return
        listo = true
        clearTimeout(reloj)
        if (quitar) quitar()
        if (ok) ponerDesdeEstado(lugar)
        else console.warn('[oferta]', `compra sin derecho activo tras ${plazoMs} ms; sin bienvenida`)
        resolver(ok)
      }
      const reloj = setTimeout(() => terminar(false), plazoMs)
      try {
        quitar = suscribirSuscripcion(() => {
          if (tieneSuscripcion()) terminar(true)
        })
      } catch (e) {
        console.warn('[oferta]', e)
        terminar(false)
        return
      }
      // Si el derecho llegó entre la pregunta y la suscripción.
      if (tieneSuscripcion()) terminar(true)
    })
  } catch (e) {
    console.warn('[oferta]', e)
    return Promise.resolve(false)
  }
}

// LOS TEXTOS DE LA BIENVENIDA. El cuerpo según el lugar de la oferta: los ocho lugares de LugarOferta.
// -G7, 10-12-2026- 'cartelPortada', con el cuerpo general de 'inicial' -decisión de Javier-: el cartel no viene de un
// límite ni de la marca. Antes: «…los siete lugares de LugarOferta.», sin cartelPortada.
const CUERPO: Record<LugarOferta, ClaveTexto> = {
  limiteLectura: 'bienvenidaSigoCuerpoLectura',
  antesDeLeer: 'bienvenidaSigoCuerpoLectura',
  limiteGrabacion: 'bienvenidaSigoCuerpoGrabacion',
  antesDeGrabar: 'bienvenidaSigoCuerpoGrabacion',
  marca: 'bienvenidaSigoCuerpoMarca',
  inicial: 'bienvenidaSigoCuerpoGeneral',
  ajustes: 'bienvenidaSigoCuerpoGeneral',
  cartelPortada: 'bienvenidaSigoCuerpoGeneral',
  // -como las mejores, bloque 0, 21-12-2026- La tarjeta del cierre, con el cuerpo general; el guardado con marca de
  // agua, con el de la marca: viene de ella. Antes: terminaba en cartelPortada.
  cierre: 'bienvenidaSigoCuerpoGeneral',
  guardarMarca: 'bienvenidaSigoCuerpoMarca',
  // -tres videos sin marca, 25-12-2026- «Ver Sigo+» de la píldora del último video sin marca.
  ultimoSinMarca: 'bienvenidaSigoCuerpoMarca'
}
export function claveCuerpoBienvenida(lugar: LugarOferta): ClaveTexto {
  return CUERPO[lugar]
}

export type TextosBienvenida = {
  titulo: ClaveTexto
  cuerpo: ClaveTexto
  // El detalle: con la prueba, su término con la fecha ya escrita; sin una fecha válida, null -la línea
  // no va: nunca se suman 7 días a mano-. Sin la prueba, «Suscripción activada.».
  detalle: { clave: ClaveTexto; fecha?: string } | null
}

const LOCALE_FECHA: Record<'es' | 'en' | 'pt', string> = { es: 'es', en: 'en-US', pt: 'pt-BR' }

// La fecha de vence, en el idioma de la app: día, mes corto y año. null si no es una fecha válida.
export function fechaTerminoPrueba(vence: string | null, idioma: 'es' | 'en' | 'pt'): string | null {
  if (!vence) return null
  const d = new Date(vence)
  if (Number.isNaN(d.getTime())) return null
  return new Intl.DateTimeFormat(LOCALE_FECHA[idioma], { day: 'numeric', month: 'short', year: 'numeric' }).format(d)
}

export function textosBienvenida(b: BienvenidaPendiente, idioma: 'es' | 'en' | 'pt'): TextosBienvenida {
  const cuerpo = claveCuerpoBienvenida(b.lugar)
  // -Sigo+ para siempre, 25-12-2026- Para siempre, «Es tuyo para siempre.» en lugar de «Suscripción activada.».
  if (b.paraSiempre) return { titulo: 'bienvenidaSigoTituloActivo', cuerpo, detalle: { clave: 'bienvenidaSigoDetalleParaSiempre' } }
  if (!b.prueba) return { titulo: 'bienvenidaSigoTituloActivo', cuerpo, detalle: { clave: 'bienvenidaSigoDetalleActivada' } }
  const fecha = fechaTerminoPrueba(b.vence, idioma)
  return {
    titulo: 'bienvenidaSigoTituloPrueba',
    cuerpo,
    detalle: fecha ? { clave: 'avisoFinPrueba', fecha } : null
  }
}

// DÓNDE SE VE. Si Ajustes -la puerta de la portada, la que tiene el lugar de la tarjeta Sigo+- está
// abierto, sale solo ahí; al cerrarlo sin cerrar la bienvenida, se ve en la portada. PanelAjustes avisa
// al montarse y al irse.
let ajustesAbiertos = 0
export function registrarAjustesConBienvenida(): () => void {
  ajustesAbiertos += 1
  oyentes.forEach((f) => f())
  let quitado = false
  return () => {
    if (quitado) return
    quitado = true
    ajustesAbiertos = Math.max(0, ajustesAbiertos - 1)
    oyentes.forEach((f) => f())
  }
}
export function hayAjustesConBienvenida(): boolean {
  return ajustesAbiertos > 0
}
