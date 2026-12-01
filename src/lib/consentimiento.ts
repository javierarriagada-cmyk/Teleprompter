import { Capacitor } from '@capacitor/core'
import { consentimientoRequerido } from './limites'
import { fijarConsentimiento, type TipoConsentimiento } from './analitica'
import { pasarIdFirebaseSegunMedir } from './suscripcion'

// EL CONSENTIMIENTO EN EUROPA -orden «Consentimiento en Europa», rama consentimiento-ue, 01-12-2026, decisiones de
// Javier-. Desde la 1.4 Sigo mide con Firebase Analytics y Google Ads usa esos datos, también para mostrar
// anuncios de Sigo a quienes ya lo usaron. Google exige el consentimiento de quienes están en el Espacio
// Económico Europeo, el Reino Unido y Suiza -google.com/about/company/user-consent-policy-. Sigo no muestra
// anuncios: no hace falta una plataforma de consentimiento certificada, que Google pide solo a quien los muestra
// -support.google.com/admob/answer/13554116-, pero sí mandar el consentimiento con el modo de consentimiento.
//
// Dos funciones: aplicarConsentimiento() al abrir, apenas termina cargarLimites, y guardarRespuesta(medir,
// anuncios) desde el aviso -AvisoConsentimiento.tsx-. Lo que se decide es puro -decidirConsentimiento- y se le
// dice al plugin por la única puerta, analitica.ts -fijarConsentimiento: setConsent y DESPUÉS setEnabled-.
// Solo en Android nativo: en la web, un no-op. Un fallo se anota con console.warn('[consentimiento]', …) y nunca
// bloquea nada.
//
// LA REGLA -decisión de Javier del 01-12-2026, punto 2-. setConsent queda guardado entre aperturas, así que nada
// se deja «sin conceder»: todo se concede o se niega explícitamente.
//   - Con una respuesta guardada, se aplica esa, en CUALQUIER país: quien rechazó en España y viaja a Chile
//     sigue rechazado; quien aceptó, sigue aceptado aunque Remote Config no responda.
//   - Sin respuesta y consentimiento_requerido false: se conceden las cuatro y se recolecta.
//   - Sin respuesta y true: las cuatro negadas, la recolección apagada y el aviso.
//   - Sin respuesta y null -sin país: primera apertura sin red, o falla-: las cuatro negadas y la recolección
//     APAGADA esa sesión -decisión de Javier, punto 1-, sin aviso.
// La recolección se enciende si se concedió «Medir» o «Anuncios»: con las dos negadas, apagada, y así «Sigo te
// pide permiso antes de medir» -la política del sitio- es exacto. Medir corresponde a ANALYTICS_STORAGE;
// Anuncios, a AD_STORAGE, AD_USER_DATA y AD_PERSONALIZATION.

export const CLAVE_CONSENTIMIENTO = 'sigo_consentimiento'
// LA VERSIÓN DEL AVISO -registro del consentimiento: Google pide guardar el texto y las opciones que se
// mostraron y la fecha, user-consent-policy-help-. Si el aviso cambia lo que pide, la versión sube y una
// respuesta con otra versión no vale: se vuelve a preguntar.
export const VERSION_AVISO_CONSENTIMIENTO = 1

export interface RespuestaConsentimiento {
  medir: boolean
  anuncios: boolean
  // ISO 8601, la hora del teléfono en UTC.
  fecha: string
  version: number
}

export interface DecisionConsentimiento {
  estados: Record<TipoConsentimiento, boolean>
  recolectar: boolean
  mostrarAviso: boolean
}

export function estadosDe(medir: boolean, anuncios: boolean): Record<TipoConsentimiento, boolean> {
  return { ANALYTICS_STORAGE: medir, AD_STORAGE: anuncios, AD_USER_DATA: anuncios, AD_PERSONALIZATION: anuncios }
}

export function decidirConsentimiento(requerido: boolean | null, respuesta: RespuestaConsentimiento | null): DecisionConsentimiento {
  if (respuesta) {
    return { estados: estadosDe(respuesta.medir, respuesta.anuncios), recolectar: respuesta.medir || respuesta.anuncios, mostrarAviso: false }
  }
  if (requerido === false) return { estados: estadosDe(true, true), recolectar: true, mostrarAviso: false }
  return { estados: estadosDe(false, false), recolectar: false, mostrarAviso: requerido === true }
}

function avisar(...cosas: unknown[]) {
  console.warn('[consentimiento]', ...cosas)
}

// La respuesta guardada, o null si no hay, no se puede leer o es de otra versión del aviso.
export function leerRespuesta(): RespuestaConsentimiento | null {
  try {
    const crudo = localStorage.getItem(CLAVE_CONSENTIMIENTO)
    if (!crudo) return null
    const r = JSON.parse(crudo) as Partial<RespuestaConsentimiento> | null
    if (!r || typeof r.medir !== 'boolean' || typeof r.anuncios !== 'boolean' || typeof r.fecha !== 'string') {
      avisar('respuesta guardada ilegible: se vuelve a preguntar')
      return null
    }
    if (r.version !== VERSION_AVISO_CONSENTIMIENTO) {
      avisar(`respuesta de la versión ${String(r.version)} del aviso; la vigente es ${VERSION_AVISO_CONSENTIMIENTO}: se vuelve a preguntar`)
      return null
    }
    return { medir: r.medir, anuncios: r.anuncios, fecha: r.fecha, version: r.version }
  } catch (e) {
    avisar('no se pudo leer la respuesta guardada:', e)
    return null
  }
}

// La fila «Privacidad y anuncios» de Acerca de Sigo se ve si hay que pedirlo o si ya hay una respuesta -decisión
// de Javier, 01-12-2026-: sin red, consentimientoRequerido() es null y la fila no puede desaparecer para quien
// ya respondió, que tiene que poder retirar el consentimiento -RGPD, art. 7.3-.
export function filaPrivacidadVisible(requerido: boolean | null = consentimientoRequerido()): boolean {
  return requerido === true || leerRespuesta() !== null
}

async function aplicar(d: DecisionConsentimiento): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  const ok = await fijarConsentimiento(d.estados, d.recolectar)
  if (!ok) return
  // El ID para RevenueCat depende SOLO de «Medir» -decisión de Javier-: concedido, el ID; negado, null.
  void pasarIdFirebaseSegunMedir(d.estados.ANALYTICS_STORAGE)
}

// Al abrir, apenas termina cargarLimites. Devuelve si hay que mostrar el aviso. Nunca lanza.
export async function aplicarConsentimiento(): Promise<{ mostrarAviso: boolean }> {
  try {
    const d = decidirConsentimiento(consentimientoRequerido(), leerRespuesta())
    await aplicar(d)
    return { mostrarAviso: d.mostrarAviso }
  } catch (e) {
    avisar(e)
    return { mostrarAviso: false }
  }
}

// La respuesta del aviso: se guarda con la fecha y la versión, y se aplica. Si no se puede guardar, igual se
// aplica en esta sesión -con su aviso- y la próxima vez se vuelve a preguntar. Nunca lanza.
export async function guardarRespuesta(medir: boolean, anuncios: boolean): Promise<void> {
  const respuesta: RespuestaConsentimiento = { medir, anuncios, fecha: new Date().toISOString(), version: VERSION_AVISO_CONSENTIMIENTO }
  try {
    localStorage.setItem(CLAVE_CONSENTIMIENTO, JSON.stringify(respuesta))
  } catch (e) {
    avisar('no se guardó la respuesta; vale solo en esta sesión:', e)
  }
  try {
    await aplicar(decidirConsentimiento(consentimientoRequerido(), respuesta))
  } catch (e) {
    avisar(e)
  }
}

// EL AVISO, DE AFUERA HACIA ADENTRO. Dos cosas que decide la lógica y no el componente -AvisoConsentimiento.tsx-:
//   - Los interruptores de la segunda capa: la primera vez parten APAGADOS -el RGPD no acepta casillas
//     premarcadas, considerando 32-; desde Ajustes, como quedó la respuesta guardada.
//   - El atrás del sistema: la primera vez cuenta como Rechazar; desde Ajustes cierra sin cambiar nada -decisión
//     de Javier, 01-12-2026: si no, volver atrás borraría un consentimiento ya dado-.
export type OrigenAviso = 'inicio' | 'ajustes'
export function interruptoresIniciales(origen: OrigenAviso, guardada: RespuestaConsentimiento | null = leerRespuesta()): { medir: boolean; anuncios: boolean } {
  if (origen === 'ajustes' && guardada) return { medir: guardada.medir, anuncios: guardada.anuncios }
  return { medir: false, anuncios: false }
}
export function accionDelAtras(origen: OrigenAviso): 'rechazar' | 'cerrar' {
  return origen === 'inicio' ? 'rechazar' : 'cerrar'
}

// La fila de Acerca de Sigo le pide a App que abra el aviso, directo en la segunda capa. Un oyente, como
// suscribirCuenta: así PanelAjustes no tiene que recibir el aviso por sus dos envoltorios.
const oyentesAviso = new Set<() => void>()
export function suscribirAbrirAviso(fn: () => void): () => void {
  oyentesAviso.add(fn)
  return () => { oyentesAviso.delete(fn) }
}
export function abrirAvisoDesdeAjustes(): void {
  if (oyentesAviso.size === 0) avisar('nadie escucha la fila «Privacidad y anuncios»: el aviso no se abre')
  for (const fn of oyentesAviso) fn()
}
