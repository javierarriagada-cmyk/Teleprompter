import { Capacitor } from '@capacitor/core'
import type { LugarOferta } from './oferta'
import type { IdIdea } from '../textos/ayudaEmpezar'
// -tres videos sin marca, 25-12-2026-
import type { CuentaSinMarca } from './videosSinMarca'
// -Sigo+ para siempre, 25-12-2026-
import type { PlanSigoMas } from './suscripcion'

// LA ANALÍTICA DEL EMBUDO -orden «Sigo mide su embudo», 30-11-2026, decisión de Javier-. Google Ads decía que
// Sigo no convierte: RevenueCat no le podía pasar las pruebas y las compras sin el ID de instancia de Firebase, y
// Sigo no tenía Firebase Analytics nativo. Además, 6 de cada 10 personas abrían Sigo sin terminar una lectura y
// no se sabía en qué paso se caían.
//
// UNA SOLA PUERTA: registrar(evento, params), idInstancia() y -consentimiento-ue, 01-12-2026- fijarConsentimiento().
// Nadie más habla con el plugin: consentimiento.ts decide QUÉ se concede y aquí se le dice al plugin.
// Antes: «UNA SOLA PUERTA: registrar(evento, params) e idInstancia(). Nadie más habla con el plugin.»
//   - Se mide SOLO en Android nativo. El plugin -@capacitor-firebase/analytics- se carga con import() la primera
//     vez, y solo si Capacitor.isNativePlatform() y Capacitor.isPluginAvailable('FirebaseAnalytics'), igual que
//     oferta.ts carga RevenueCatUI. En la web, o sin el plugin, todo es un no-op sin aviso: no es un fallo, es
//     que ahí no se mide.
//   - Un fallo se anota con console.warn('[analitica]', …) y Sigo sigue igual. Quien llama nunca espera:
//     registrar va con void, y nunca bloquea ni retrasa una lectura, una grabación ni la oferta.
//   - Los parámetros son SOLO los de PARAMETROS, con valores de una lista cerrada. Nunca texto del guion, ni lo
//     que oyó el reconocedor, ni nombres, correos o rutas: el aviso de accesibilidad dice que la voz no sale del
//     teléfono, y eso sigue siendo cierto. Un parámetro de más se quita; un valor fuera de la lista anula el
//     evento con su console.warn.
//   - Abrir la app no tiene evento propio: first_open y session_start los registra Analytics solo.
//   - Los nombres van tal cual, en minúsculas y con guion bajo. RevenueCat manda purchase y rc_trial_start
//     desde su servidor: los nuestros llevan otro nombre para no mezclarse.

export type SiNo = 'si' | 'no'
export type ResultadoOferta = 'PURCHASED' | 'CANCELLED' | 'RESTORED' | 'ERROR' | 'NOT_PRESENTED'

export type ParametrosDe = {
  microfono_permiso: { concedido: SiNo }
  // -te-ayudo-a-empezar, 21-12-2026- Y origen: si el guion salió de «¿Te ayudo a empezar?». Antes:
  // toma_terminada: { tipo: 'lectura' | 'grabacion'; primera: SiNo }
  // -tres videos sin marca, 25-12-2026- Y duracion: cuánto duró, sin pausas, en tramos. Antes:
  // toma_terminada: { tipo: 'lectura' | 'grabacion'; primera: SiNo; origen: OrigenGuion }
  toma_terminada: { tipo: 'lectura' | 'grabacion'; primera: SiNo; origen: OrigenGuion; duracion: DuracionToma }
  oferta_vista: { lugar: LugarOferta }
  oferta_resultado: { lugar: LugarOferta; resultado: ResultadoOferta }
  prueba_iniciada: { lugar: LugarOferta }
  // -Sigo+ para siempre, 25-12-2026- Y plan: mensual, anual, para_siempre u otro. Antes: compra_hecha: { lugar: LugarOferta }
  compra_hecha: { lugar: LugarOferta; plan: PlanSigoMas }
  // -G7, 10-12-2026- El cartel de la prueba en la portada: 'visto' una vez por instalación, 'probar' y 'cerrar' al
  // tocar. Antes: sin cartel_prueba.
  cartel_prueba: { accion: AccionCartel }
  // -portada y editor, 16-12-2026- Leer y Grabar tocados, en la portada y en la barra del editor. primera: la primera
  // vez que se toca ESE botón en la instalación. Antes: terminaba en cartel_prueba.
  leer_tocado: { lugar: LugarBoton; primera: SiNo }
  grabar_tocado: { lugar: LugarBoton; primera: SiNo }
  // -como las mejores, bloque 0, 21-12-2026- El cierre de la primera toma: que se vio y qué se tocó. Antes: terminaba
  // en grabar_tocado.
  cierre_accion: { tipo: 'lectura' | 'grabacion'; accion: AccionCierre }
  // -te-ayudo-a-empezar, 21-12-2026- «¿Te ayudo a empezar?»: qué idea se tocó, y al terminar si se respondió todo
  // -completa 'no' es que se saltó alguna-. Nunca el texto de la persona. Antes: terminaba en cierre_accion.
  ayuda_idea: { idea: IdIdea }
  ayuda_lista: { idea: IdIdea; completa: SiNo }
  // -tres videos sin marca, 25-12-2026- Antes: terminaba en ayuda_lista.
  // video_guardado: un video que quedó en la galería -solo Android, tras guardar bien-. marca: si salió con marca de
  // agua. cuenta: qué número de video limpio fue -1, 2, 3-; con marca, o del cuarto en adelante, 'despues'; con Sigo+,
  // 'sigomas'. duracion: la del video final, ya cortado.
  video_guardado: { marca: SiNo; cuenta: CuentaSinMarca; duracion: DuracionToma }
  // video_compartido: el menú de compartir de Android se abrió sin error -no se sabe si después se envió-. lugar: el
  // Compartir de la pantalla del video o el de la píldora «Video guardado».
  video_compartido: { lugar: LugarCompartido }
  // marca_pregunta: la pregunta antes de guardar el cuarto video -DialogoMarca.tsx-: que se vio y qué se eligió.
  marca_pregunta: { accion: AccionMarca }
}
// -te-ayudo-a-empezar, 21-12-2026- De dónde salió el guion de la toma: 'plantilla' si lo armó «¿Te ayudo a empezar?»
// -Guion.plantilla-, 'otro' si no.
export type OrigenGuion = 'plantilla' | 'otro'
// -portada y editor, 16-12-2026- Dónde se tocó Leer o Grabar: la tarjeta de la portada o la barra del editor.
export type LugarBoton = 'portada' | 'guion'
// -G7, 10-12-2026- Las acciones del cartel de la prueba -CartelPrueba.tsx-.
export type AccionCartel = 'visto' | 'probar' | 'cerrar'
// -como las mejores, bloque 0, 21-12-2026- Las acciones del cierre de la primera toma -CierreToma.tsx y el visor-:
// 'vista' al aparecer, y lo que se tocó. Lista cerrada, como las demás.
export type AccionCierre = 'vista' | 'escribir' | 'grabar' | 'cerrar' | 'probar'
// -tres videos sin marca, 25-12-2026- Los tramos de duración, en segundos y sin pausas -duracionDe-, los lugares del
// compartir y las acciones de la pregunta de la marca. Listas cerradas, como las demás. CuentaSinMarca vive en
// videosSinMarca.ts.
export type DuracionToma = 'hasta15' | 'de15a30' | 'de30a60' | 'de60a120' | 'mas120'
export type LugarCompartido = 'visor' | 'aviso'
export type AccionMarca = 'vista' | 'probar' | 'conMarca' | 'cerrar'
export type EventoAnalitica = keyof ParametrosDe

// Los lugares de la oferta, en tiempo de ejecución. Es una COPIA de LugarOferta -oferta.ts-: el Record obliga a
// TypeScript a avisar si se agrega un lugar allá y no aquí.
const LUGARES: Record<LugarOferta, true> = {
  inicial: true,
  limiteLectura: true,
  limiteGrabacion: true,
  marca: true,
  ajustes: true,
  antesDeGrabar: true,
  antesDeLeer: true,
  // -G7, 10-12-2026- El cartel de la prueba en la portada. Antes: terminaba en antesDeLeer.
  cartelPortada: true,
  // -como las mejores, bloque 0, 21-12-2026- La tarjeta del cierre y el guardado con marca de agua. Antes: terminaba
  // en cartelPortada.
  cierre: true,
  // -tres videos sin marca, 25-12-2026- «Ver Sigo+» del último video sin marca. Antes: terminaba en guardarMarca.
  guardarMarca: true,
  ultimoSinMarca: true
}
const SI_NO: readonly string[] = ['si', 'no']
const RESULTADOS: readonly ResultadoOferta[] = ['PURCHASED', 'CANCELLED', 'RESTORED', 'ERROR', 'NOT_PRESENTED']
// -G7, 10-12-2026- Las acciones del cartel, en tiempo de ejecución.
const ACCIONES_CARTEL: readonly AccionCartel[] = ['visto', 'probar', 'cerrar']
// -portada y editor, 16-12-2026- Los lugares de Leer y Grabar, en tiempo de ejecución.
const LUGARES_BOTON: readonly LugarBoton[] = ['portada', 'guion']
// -como las mejores, bloque 0, 21-12-2026- Las acciones del cierre, en tiempo de ejecución.
const ACCIONES_CIERRE: readonly AccionCierre[] = ['vista', 'escribir', 'grabar', 'cerrar', 'probar']
// -te-ayudo-a-empezar, 21-12-2026- Las ideas y los orígenes, en tiempo de ejecución. IDEAS_AYUDA es una COPIA de IdIdea:
// el Record obliga a TypeScript a avisar si se agrega una idea allá y no aquí.
const IDEAS_AYUDA_REGISTRO: Record<IdIdea, true> = { presentarme: true, producto: true, clase: true, historia: true }
const IDEAS_AYUDA: readonly string[] = Object.keys(IDEAS_AYUDA_REGISTRO)
const ORIGENES: readonly OrigenGuion[] = ['plantilla', 'otro']
// -tres videos sin marca, 25-12-2026- En tiempo de ejecución.
const DURACIONES: readonly DuracionToma[] = ['hasta15', 'de15a30', 'de30a60', 'de60a120', 'mas120']
const CUENTAS: readonly CuentaSinMarca[] = ['1', '2', '3', 'despues', 'sigomas']
const LUGARES_COMPARTIDO: readonly LugarCompartido[] = ['visor', 'aviso']
const ACCIONES_MARCA: readonly AccionMarca[] = ['vista', 'probar', 'conMarca', 'cerrar']
// -Sigo+ para siempre, 25-12-2026- Los planes de compra_hecha, en tiempo de ejecución.
const PLANES: readonly PlanSigoMas[] = ['mensual', 'anual', 'para_siempre', 'otro']
// -G7, 10-12-2026- accion, para cartel_prueba. Antes: sin accion -resultado era el último-.
const VALORES = {
  concedido: SI_NO,
  primera: SI_NO,
  tipo: ['lectura', 'grabacion'],
  lugar: Object.keys(LUGARES),
  resultado: RESULTADOS,
  accion: ACCIONES_CARTEL,
  // -te-ayudo-a-empezar, 21-12-2026- Antes: terminaba en accion.
  idea: IDEAS_AYUDA,
  completa: SI_NO,
  // -tres videos sin marca, 25-12-2026- Antes: terminaba en origen.
  origen: ORIGENES,
  duracion: DURACIONES,
  marca: SI_NO,
  cuenta: CUENTAS,
  // -Sigo+ para siempre, 25-12-2026- Antes: terminaba en cuenta.
  plan: PLANES
} as const

// Los parámetros de cada evento: ninguno más.
export const PARAMETROS: { [E in EventoAnalitica]: readonly (keyof ParametrosDe[E] & keyof typeof VALORES)[] } = {
  microfono_permiso: ['concedido'],
  // -te-ayudo-a-empezar, 21-12-2026- Y origen. Antes: toma_terminada: ['tipo', 'primera'],
  // -tres videos sin marca, 25-12-2026- Y duracion. Antes: toma_terminada: ['tipo', 'primera', 'origen'],
  toma_terminada: ['tipo', 'primera', 'origen', 'duracion'],
  oferta_vista: ['lugar'],
  oferta_resultado: ['lugar', 'resultado'],
  prueba_iniciada: ['lugar'],
  // -Sigo+ para siempre, 25-12-2026- Y plan. Antes: compra_hecha: ['lugar'],
  compra_hecha: ['lugar', 'plan'],
  // -G7, 10-12-2026- Antes: terminaba en compra_hecha.
  cartel_prueba: ['accion'],
  // -portada y editor, 16-12-2026- Antes: terminaba en cartel_prueba.
  leer_tocado: ['lugar', 'primera'],
  grabar_tocado: ['lugar', 'primera'],
  // -como las mejores, bloque 0, 21-12-2026- Antes: terminaba en grabar_tocado.
  cierre_accion: ['tipo', 'accion'],
  // -te-ayudo-a-empezar, 21-12-2026- Antes: terminaba en cierre_accion.
  ayuda_idea: ['idea'],
  ayuda_lista: ['idea', 'completa'],
  // -tres videos sin marca, 25-12-2026- Antes: terminaba en ayuda_lista.
  video_guardado: ['marca', 'cuenta', 'duracion'],
  video_compartido: ['lugar'],
  marca_pregunta: ['accion']
}

// -portada y editor, 16-12-2026- UN PARÁMETRO CON OTRA LISTA EN UN EVENTO. «lugar» es el de la oferta en los eventos
// de la oferta y el del botón en leer_tocado y grabar_tocado: la lista del evento manda sobre la de VALORES. Así un
// lugar de la oferta no pasa en leer_tocado, ni 'portada' en oferta_vista. Antes: solo VALORES, una lista por nombre.
const VALORES_DEL_EVENTO: { [E in EventoAnalitica]?: Partial<Record<keyof typeof VALORES, readonly string[]>> } = {
  leer_tocado: { lugar: LUGARES_BOTON },
  grabar_tocado: { lugar: LUGARES_BOTON },
  // -como las mejores, bloque 0, 21-12-2026- accion es la del cierre, no la del cartel. Antes: terminaba en grabar_tocado.
  cierre_accion: { accion: ACCIONES_CIERRE },
  // -tres videos sin marca, 25-12-2026- lugar es el del compartir, no el de la oferta; accion, la de la pregunta de la
  // marca. Antes: terminaba en cierre_accion.
  video_compartido: { lugar: LUGARES_COMPARTIDO },
  marca_pregunta: { accion: ACCIONES_MARCA }
}

function avisar(...cosas: unknown[]) {
  console.warn('[analitica]', ...cosas)
}

// Solo los parámetros del evento, y solo con valores de la lista. null si falta uno o trae un valor ajeno.
export function limpiarParametros<E extends EventoAnalitica>(evento: E, params: ParametrosDe[E]): Record<string, string> | null {
  const permitidos = PARAMETROS[evento]
  if (!permitidos) {
    avisar(`evento desconocido: ${String(evento)}`)
    return null
  }
  const limpios: Record<string, string> = {}
  for (const clave of permitidos) {
    const valor = (params as Record<string, unknown> | null | undefined)?.[clave]
    // -portada y editor, 16-12-2026- La lista del evento, si tiene una. Antes: (VALORES[clave] as readonly string[])
    const lista = (VALORES_DEL_EVENTO[evento]?.[clave] ?? VALORES[clave]) as readonly string[]
    if (typeof valor !== 'string' || !lista.includes(valor)) {
      // No se escribe el valor: podría ser justo lo que no tiene que salir.
      avisar(`${evento} descartado: ${clave} fuera de la lista`)
      return null
    }
    limpios[clave] = valor
  }
  return limpios
}

// -consentimiento-ue- setConsent y setEnabled, de @capacitor-firebase/analytics 8.6.0 -definitions.d.ts-. Antes: solo
// logEvent y getAppInstanceId.
type PluginAnalitica = {
  logEvent: (o: { name: string; params?: Record<string, string> }) => Promise<void>
  getAppInstanceId: () => Promise<{ appInstanceId?: string }>
  setConsent: (o: { type: TipoConsentimiento; status: 'GRANTED' | 'DENIED' }) => Promise<void>
  setEnabled: (o: { enabled: boolean }) => Promise<void>
}

let pluginPromesa: Promise<{ plugin: PluginAnalitica } | null> | null = null
function cargarPlugin(): Promise<{ plugin: PluginAnalitica } | null> {
  if (pluginPromesa) return pluginPromesa
  pluginPromesa = (async () => {
    if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('FirebaseAnalytics')) return null
    const mod = await import('@capacitor-firebase/analytics')
    // El proxy de Capacitor expone «then»; el envoltorio impide que async lo asimile -como oferta.ts-.
    return { plugin: mod.FirebaseAnalytics as unknown as PluginAnalitica }
  })()
  pluginPromesa.catch(() => { pluginPromesa = null })
  return pluginPromesa
}

// Registra un evento. Nunca lanza; quien llama no espera -void registrar(...)-.
export async function registrar<E extends EventoAnalitica>(evento: E, params: ParametrosDe[E]): Promise<void> {
  try {
    const limpios = limpiarParametros(evento, params)
    if (!limpios) return
    const cargado = await cargarPlugin()
    if (!cargado) return
    await cargado.plugin.logEvent({ name: evento, params: limpios })
  } catch (e) {
    avisar(evento, e)
  }
}

// El ID de instancia de la app que da Analytics -el $firebaseAppInstanceId de RevenueCat-. null en la web, sin el
// plugin, si Analytics no lo da o si falla. Nunca lanza.
export async function idInstancia(): Promise<string | null> {
  try {
    const cargado = await cargarPlugin()
    if (!cargado) return null
    const r = await cargado.plugin.getAppInstanceId()
    return typeof r?.appInstanceId === 'string' && r.appInstanceId !== '' ? r.appInstanceId : null
  } catch (e) {
    avisar('getAppInstanceId:', e)
    return null
  }
}

// EL CONSENTIMIENTO, AL PLUGIN -orden «Consentimiento en Europa», 01-12-2026, decisión de Javier-. Los cuatro
// tipos del modo de consentimiento v2, con los nombres de ConsentType del plugin. El plugin recibe uno por
// llamada. El ORDEN es el de la ayuda de Firebase -configure-data-collection?platform=android-: primero los
// cuatro setConsent y DESPUÉS setEnabled; así nada se recolecta con el consentimiento de antes. El manifiesto
// abre con la recolección apagada -firebase_analytics_collection_enabled false-. Los dos ajustes quedan
// guardados entre aperturas. true si el plugin aceptó todo; false en la web, sin el plugin o con un fallo
// -con su console.warn-. Nunca lanza.
export type TipoConsentimiento = 'ANALYTICS_STORAGE' | 'AD_STORAGE' | 'AD_USER_DATA' | 'AD_PERSONALIZATION'
export const TIPOS_CONSENTIMIENTO: readonly TipoConsentimiento[] = ['ANALYTICS_STORAGE', 'AD_STORAGE', 'AD_USER_DATA', 'AD_PERSONALIZATION']
export async function fijarConsentimiento(estados: Record<TipoConsentimiento, boolean>, recolectar: boolean): Promise<boolean> {
  try {
    const cargado = await cargarPlugin()
    if (!cargado) return false
    for (const type of TIPOS_CONSENTIMIENTO) {
      await cargado.plugin.setConsent({ type, status: estados[type] ? 'GRANTED' : 'DENIED' })
    }
    await cargado.plugin.setEnabled({ enabled: recolectar })
    return true
  } catch (e) {
    avisar('setConsent/setEnabled:', e)
    return false
  }
}

// LAS MARCAS DE «PRIMERA VEZ», en localStorage. true solo la primera vez en la instalación; la marca queda
// puesta en el acto. Si no se puede leer o escribir, false con su aviso: mejor perder una «primera» que
// contarla dos veces.
export const CLAVE_PRIMERA_TOMA = 'sigo_analitica_primera_toma'
export const CLAVE_PERMISO_MICROFONO = 'sigo_analitica_permiso_microfono'
function primeraVez(clave: string): boolean {
  try {
    if (localStorage.getItem(clave) === '1') return false
    localStorage.setItem(clave, '1')
    return true
  } catch (e) {
    avisar(`sin localStorage para ${clave}:`, e)
    return false
  }
}

// microfono_permiso -decisión de Javier, 30-11-2026-: solo la PRIMERA vez que Sigo pide el permiso en la
// instalación, no en cada Empezar. Ya dado, pedirMicrofono vuelve true sin preguntar y el evento diría «si»
// en cada lectura. Con sinOido no se pide el permiso: App no llama aquí.
export function registrarPermisoMicrofono(concedido: boolean): void {
  if (!primeraVez(CLAVE_PERMISO_MICROFONO)) return
  void registrar('microfono_permiso', { concedido: concedido ? 'si' : 'no' })
}

// toma_terminada -decisiones de Javier, 30-11-2026-. Solo si la toma de verdad partió, pasada la cuenta
// regresiva: el atrás o Salir durante la cuenta también pasan por handleStop y no cuentan. El corte por límite
// gratis SÍ cuenta -pasa por handleStop con la toma andando-. La grabación de menos de 1 s que se borra -tarea
// 88, punto 9- NO cuenta. tipo: 'grabacion' con cámara, 'lectura' sin ella.
export function decidirTomaTerminada(t: { partio: boolean; cortaBorrada: boolean; conCamara: boolean }): 'lectura' | 'grabacion' | null {
  if (!t.partio || t.cortaBorrada) return null
  return t.conCamara ? 'grabacion' : 'lectura'
}
// -te-ayudo-a-empezar, 21-12-2026- Con el origen del guion: 'plantilla' si lo armó «¿Te ayudo a empezar?». Opcional para
// no tocar a quien no lo sabe: sin él, 'otro'. tipo y primera no cambian. Antes, la firma sin plantilla y:
// void registrar('toma_terminada', { tipo, primera: primeraVez(CLAVE_PRIMERA_TOMA) ? 'si' : 'no' })
// -tres videos sin marca, 25-12-2026- Con duracionMs, obligatorio: lo que duró sin pausas -duracionCierreMs, App.tsx-.
// Sin él el evento no saldría -limpiarParametros descarta el evento entero si falta un parámetro-. Antes:
// export function registrarTomaTerminada(t: { partio: boolean; cortaBorrada: boolean; conCamara: boolean; deLaAyuda?: boolean }): void {
//   const tipo = decidirTomaTerminada(t)
//   if (!tipo) return
//   void registrar('toma_terminada', { tipo, primera: primeraVez(CLAVE_PRIMERA_TOMA) ? 'si' : 'no', origen: t.deLaAyuda ? 'plantilla' : 'otro' })
// }
export function registrarTomaTerminada(t: { partio: boolean; cortaBorrada: boolean; conCamara: boolean; deLaAyuda?: boolean; duracionMs: number }): void {
  const tipo = decidirTomaTerminada(t)
  if (!tipo) return
  void registrar('toma_terminada', { tipo, primera: primeraVez(CLAVE_PRIMERA_TOMA) ? 'si' : 'no', origen: t.deLaAyuda ? 'plantilla' : 'otro', duracion: duracionDe(t.duracionMs) })
}

// LOS TRAMOS DE DURACIÓN -tres videos sin marca, 25-12-2026-. En segundos enteros -como formatoDuracion los muestra- y
// sin pausas. Cada tramo incluye su tope: 15 s es hasta15, 30 s es de15a30.
export function duracionDe(ms: number): DuracionToma {
  const seg = Math.floor(Math.max(0, Number.isFinite(ms) ? ms : 0) / 1000)
  if (seg <= 15) return 'hasta15'
  if (seg <= 30) return 'de15a30'
  if (seg <= 60) return 'de30a60'
  if (seg <= 120) return 'de60a120'
  return 'mas120'
}

// -tres videos sin marca, 25-12-2026- Los tres eventos nuevos. Nunca títulos, texto, rutas ni id de tomas.
export function registrarVideoGuardado(v: { conMarca: boolean; cuenta: CuentaSinMarca; duracionMs: number }): void {
  void registrar('video_guardado', { marca: v.conMarca ? 'si' : 'no', cuenta: v.cuenta, duracion: duracionDe(v.duracionMs) })
}
export function registrarVideoCompartido(lugar: LugarCompartido): void {
  void registrar('video_compartido', { lugar })
}
export function registrarMarcaPregunta(accion: AccionMarca): void {
  void registrar('marca_pregunta', { accion })
}

// -te-ayudo-a-empezar, 21-12-2026- ayuda_idea al tocar una tarjeta y ayuda_lista al terminar. Solo valores de la lista.
export function registrarAyudaIdea(idea: IdIdea): void {
  void registrar('ayuda_idea', { idea })
}
export function registrarAyudaLista(idea: IdIdea, completa: boolean): void {
  void registrar('ayuda_lista', { idea, completa: completa ? 'si' : 'no' })
}

// cartel_prueba 'visto' -G7, 10-12-2026, orden G7 parte 1-: UNA vez por instalación, la primera vez que el cartel de la
// prueba aparece en pantalla. Con la misma marca de «primera vez» que microfono_permiso: si la recolección está
// apagada, la marca se gasta igual -conocido y aceptado en AN1, decisiones-de-diseno.txt- y el SDK no manda nada.
export const CLAVE_CARTEL_VISTO = 'sigo_analitica_cartel_prueba_visto'
export function registrarCartelVisto(): void {
  if (!primeraVez(CLAVE_CARTEL_VISTO)) return
  void registrar('cartel_prueba', { accion: 'visto' })
}

// LEER Y GRABAR TOCADOS -encargo «portada y editor», 16-12-2026, decisión de Javier-. Al tocar Leer o Grabar en la
// tarjeta de la portada -lugar 'portada'- y en la barra del editor -lugar 'guion'-. primera: 'si' solo la primera vez
// que se toca ese botón en la instalación, con la misma marca de «primera vez» de arriba: con la recolección apagada
// la marca se gasta igual -conocido y aceptado en AN1- y el SDK no manda nada. Nada del guion ni de la persona.
export const CLAVE_PRIMER_LEER = 'sigo_analitica_primer_leer_tocado'
export const CLAVE_PRIMER_GRABAR = 'sigo_analitica_primer_grabar_tocado'
export function registrarLeerTocado(lugar: LugarBoton): void {
  void registrar('leer_tocado', { lugar, primera: primeraVez(CLAVE_PRIMER_LEER) ? 'si' : 'no' })
}
export function registrarGrabarTocado(lugar: LugarBoton): void {
  void registrar('grabar_tocado', { lugar, primera: primeraVez(CLAVE_PRIMER_GRABAR) ? 'si' : 'no' })
}
