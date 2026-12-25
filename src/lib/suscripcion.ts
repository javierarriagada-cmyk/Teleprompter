import { Capacitor } from '@capacitor/core'
import type { CustomerInfo, PurchasesPlugin } from '@revenuecat/purchases-capacitor'
import { CLAVE_REVENUECAT_PLAY, ID_DERECHO } from './revenuecatConfig'
import { estadoCuenta, sesionActual, suscribirCuenta, type EstadoCuenta } from './cuenta'
import { idiomaApp, suscribirIdioma, type IdiomaApp } from './idioma'
// -analytics-embudo, 30-11-2026- El ID de instancia de Firebase para RevenueCat -lib/analitica.ts-.
import { idInstancia } from './analitica'

// LA SUSCRIPCIÓN DE SIGO -orden 1 «Los cimientos del cobro», 26-10-2026-. El único lugar del código que
// dice si la persona tiene la suscripción. Todavía no hay pantallas, avisos, topes ni botones: en esta
// orden nadie lee el estado.
//
// RevenueCat va encima de Google Play Billing. El plugin -@revenuecat/purchases-capacitor- se carga con
// import() la primera vez que hace falta, como firebase en cuenta.ts, y solo en el teléfono: sin plataforma
// nativa o sin el plugin «Purchases» no se hace nada y la persona queda sin suscripción.
//
// Un fallo de RevenueCat nunca rompe ni bloquea Sigo: todo error se registra con console.warn y el estado
// queda como estaba.

export type EstadoSuscripcion =
  | { tipo: 'sinDatos' }
  | { tipo: 'sinSuscripcion' }
  // -orden 2, punto 8- periodo: periodType del derecho -TRIAL, NORMAL…-; pedidoEn: requestDate
  // de customerInfo, para el aviso sin conexión. Antes: { tipo: 'conSuscripcion'; vence: string | null }
  // -tres videos sin marca, 25-12-2026- isSandbox: RevenueCat marca así una compra de prueba -de la tienda de prueba-.
  // Opcional: ausente cuenta como compra real. Con true no se mide prueba_iniciada ni compra_hecha -oferta.ts-. Antes:
  // | { tipo: 'conSuscripcion'; vence: string | null; periodo: string | null; pedidoEn: string | null }
  // -Sigo+ para siempre, 25-12-2026- plan: qué compró -sin vencimiento, para_siempre; con vencimiento, mensual o anual
  // según el plan del derecho; otro si no se reconoce-. seCobra: customerInfo trae alguna suscripción viva -el caso de
  // quien tiene una suscripción y además el pago único-. Opcionales: lo de hoy no cambia. Antes:
  // | { tipo: 'conSuscripcion'; vence: string | null; periodo: string | null; pedidoEn: string | null; isSandbox?: boolean }
  | { tipo: 'conSuscripcion'; vence: string | null; periodo: string | null; pedidoEn: string | null; isSandbox?: boolean; plan?: PlanSigoMas; seCobra?: boolean }

// EL ESTADO, para useSyncExternalStore -como estadoCuenta y suscribirCuenta en cuenta.ts-.
// 'sinDatos' mientras RevenueCat no responde.
// -Sigo+ para siempre, 25-12-2026- Los planes, en una lista cerrada -también la de compra_hecha, analitica.ts-.
export type PlanSigoMas = 'mensual' | 'anual' | 'para_siempre' | 'otro'
// El plan del derecho -productPlanIdentifier: en Android, el plan base de la suscripción- que cuenta como mensual o
// anual. Cualquier otro, 'otro', con un aviso.
const PLANES_CON_VENCIMIENTO: Record<string, 'mensual' | 'anual'> = { mensual: 'mensual', anual: 'anual' }
export function planDelDerecho(vence: string | null, planDelProducto: string | null | undefined): PlanSigoMas {
  if (!vence) return 'para_siempre'
  const plan = typeof planDelProducto === 'string' ? PLANES_CON_VENCIMIENTO[planDelProducto] : undefined
  if (plan) return plan
  console.warn('[suscripcion]', `plan del derecho no reconocido: ${String(planDelProducto)}`)
  return 'otro'
}
// SIGO+ PARA SIEMPRE: con el derecho, sin vencimiento y sin una suscripción que se siga cobrando. Todo lo que cambia en
// pantalla para quien compró para siempre se decide con esta función, nunca mirando vence en cada pantalla. Quien tiene
// las dos cosas ve lo de la suscripción: se le sigue cobrando y tiene que poder cancelar.
export function esParaSiempre(e: EstadoSuscripcion): boolean {
  return e.tipo === 'conSuscripcion' && !e.vence && e.seCobra !== true
}

let estado: EstadoSuscripcion = { tipo: 'sinDatos' }
const oyentes = new Set<() => void>()
function fijarEstado(e: EstadoSuscripcion) {
  estado = e
  oyentes.forEach((f) => f())
}
export function estadoSuscripcion(): EstadoSuscripcion {
  return estado
}
export function suscribirSuscripcion(f: () => void): () => void {
  oyentes.add(f)
  return () => {
    oyentes.delete(f)
  }
}
// true solo con 'conSuscripcion': 'sinDatos' cuenta como sin suscripción.
export function tieneSuscripcion(): boolean {
  return estado.tipo === 'conSuscripcion'
}

// -arreglo PR 157, 26-10-2026- ¿La fila «Sigo+ activo» va dentro de TarjetaCuenta?
// Antes: TarjetaCuenta llamaba tieneSuscripcion() sin suscribirse y no se redibujaba al comprar.
export function mostrarFilaSigoActivoEnCuenta(
  tipoCuenta: EstadoCuenta['tipo'],
  tipoSub: EstadoSuscripcion['tipo']
): boolean {
  return tipoCuenta === 'conSesion' && tipoSub === 'conSuscripcion'
}

/** Solo pruebas: fija el estado y avisa a los oyentes -useSyncExternalStore-. */
export function fijarSuscripcionParaPruebas(e: EstadoSuscripcion) {
  fijarEstado(e)
}

// Cada respuesta de RevenueCat trae customerInfo: con ID_DERECHO entre los derechos activos hay
// suscripción, y vence es su expirationDate -null si no tiene-.
function leerRespuesta(info: CustomerInfo | undefined) {
  if (!info) return
  const derecho = info.entitlements?.active?.[ID_DERECHO]
  // -orden 2, punto 8- Guarda periodType y requestDate. Antes: fijarEstado(derecho ? { tipo: 'conSuscripcion', vence: derecho.expirationDate ?? null } : { tipo: 'sinSuscripcion' })
  fijarEstado(derecho
    ? {
        tipo: 'conSuscripcion',
        vence: derecho.expirationDate ?? null,
        periodo: derecho.periodType ?? null,
        pedidoEn: info.requestDate ?? null,
        // -tres videos sin marca- Solo si viene: ausente es compra real.
        ...(typeof derecho.isSandbox === 'boolean' ? { isSandbox: derecho.isSandbox } : {}),
        // -Sigo+ para siempre, 25-12-2026-
        plan: planDelDerecho(derecho.expirationDate ?? null, derecho.productPlanIdentifier),
        seCobra: Array.isArray(info.activeSubscriptions) && info.activeSubscriptions.length > 0
      }
    : { tipo: 'sinSuscripcion' })
  // También sin derecho: el requestDate sirve para saber cuándo fue la última respuesta.
  if (!derecho && info.requestDate) ultimoPedidoEn = info.requestDate
  else if (derecho) ultimoPedidoEn = info.requestDate ?? null
}

// Último requestDate visto, con o sin derecho. Para el aviso sin conexión cuando hay Sigo+.
let ultimoPedidoEn: string | null = null
export function fechaUltimoPedido(): string | null {
  const e = estado
  if (e.tipo === 'conSuscripcion') return e.pedidoEn
  return ultimoPedidoEn
}

function avisar(e: unknown) {
  console.warn('[suscripcion]', e)
}

// El plugin, solo en el teléfono y con «Purchases» registrado por cap sync. null si no corre.
let pluginPromesa: Promise<{ plugin: PurchasesPlugin } | null> | null = null
function cargarPlugin(): Promise<{ plugin: PurchasesPlugin } | null> {
  if (pluginPromesa) return pluginPromesa
  pluginPromesa = (async () => {
    if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('Purchases')) return null
    const { Purchases } = await import('@revenuecat/purchases-capacitor')
    // El proxy nativo expone «then»; envolverlo evita que async lo asimile como promesa.
    // Antes: return Purchases
    return { plugin: Purchases }
  })()
  pluginPromesa.catch(() => {
    pluginPromesa = null
  })
  return pluginPromesa
}

// EL ID DE INSTANCIA DE FIREBASE PARA REVENUECAT -orden «Sigo mide su embudo», 30-11-2026-. Sin el
// $firebaseAppInstanceId, RevenueCat no le puede pasar a Firebase -ni de ahí a Google Ads- las pruebas y las
// compras. Va después de que configure termina bien, UNA vez por arranque -configurar no vuelve a correr con
// configurado puesto-, y sin await: la configuración de RevenueCat no lo espera. Sin ID -web, sin el plugin, o
// Analytics no lo da-, un console.warn y nada más. Un fallo nunca toca el estado de la suscripción.
// -consentimiento-ue, 01-12-2026, decisión de Javier- Desde el consentimiento en Europa ya NO se manda solo después
// de configure: con ANALYTICS_STORAGE negado Firebase no entrega el ID -getAppInstanceId da null, referencia de
// FirebaseAnalytics para Android-. Lo manda pasarIdFirebaseSegunMedir, abajo, cuando consentimiento.ts deja
// «Medir» concedido o negado. Devuelve true si RevenueCat lo recibió.
// Antes: async function pasarIdFirebase(p: PurchasesPlugin): Promise<void>, llamada sin await desde configurar,
// con el aviso «sin ID de instancia de Firebase: RevenueCat no lo recibe en este arranque».
async function pasarIdFirebase(p: PurchasesPlugin): Promise<boolean> {
  try {
    const firebaseAppInstanceID = await idInstancia()
    if (!firebaseAppInstanceID) {
      console.warn('[suscripcion]', 'sin ID de instancia de Firebase: RevenueCat no lo recibe por ahora')
      return false
    }
    await p.setFirebaseAppInstanceID({ firebaseAppInstanceID })
    return true
  } catch (e) {
    console.warn('[suscripcion]', 'setFirebaseAppInstanceID:', e)
    return false
  }
}

// EL ID SEGÚN «MEDIR» -orden «Consentimiento en Europa», punto 4, decisión de Javier del 01-12-2026-. Depende SOLO de
// ANALYTICS_STORAGE. Concedido: el ID, UNA vez por sesión -al abrir o al aceptar en el aviso-. Negado o retirado:
// null, que borra el atributo en RevenueCat -definitions.d.ts:706, «Empty String or null will delete the
// subscriber attribute»-; si no, RevenueCat seguiría mandando a Firebase las renovaciones con el ID viejo. También
// una vez por sesión. Espera a que configure termine -setFirebaseAppInstanceID lo exige- y nunca la frena ni lanza.
let idEnviado: 'id' | 'null' | null = null
export async function pasarIdFirebaseSegunMedir(medir: boolean): Promise<void> {
  if ((medir && idEnviado === 'id') || (!medir && idEnviado === 'null')) return
  try {
    const cargado = await cargarPlugin()
    const p = cargado?.plugin ?? null
    if (!p) return
    await configurar(p)
    if (medir) {
      if (await pasarIdFirebase(p)) idEnviado = 'id'
      return
    }
    await p.setFirebaseAppInstanceID({ firebaseAppInstanceID: null })
    idEnviado = 'null'
  } catch (e) {
    console.warn('[suscripcion]', 'el ID de Firebase según el consentimiento:', e)
  }
}

// Se configura UNA sola vez, sin appUserID: el SDK reusa el último ID que guardó.
let configurado: Promise<void> | null = null
function configurar(p: PurchasesPlugin): Promise<void> {
  if (!configurado) {
    // -consentimiento-ue, 01-12-2026- El ID de Firebase ya no sale de aquí: lo manda pasarIdFirebaseSegunMedir cuando
    // el consentimiento deja «Medir» decidido. Antes -analytics-embudo, 30-11-2026-: «Al terminar bien, el ID de
    // Firebase para RevenueCat -pasarIdFirebase, sin await-», con void pasarIdFirebase(p) después del console.info.
    // Antes de eso: .then(() => { console.info('[suscripcion] configurado') })
    configurado = p.configure({ apiKey: CLAVE_REVENUECAT_PLAY }).then(() => {
      console.info('[suscripcion] configurado')
    })
    configurado.catch((e) => {
      console.warn('[suscripcion]', e)
      configurado = null
    })
  }
  return configurado
}

// -pasada teléfono PR 157, 27-10-2026- La UI (paywall / Customer Center) exige Purchases.configure()
// antes; si no, presentPaywall falla con «Purchases is not configured». Misma configurar() que
// vigilarSuscripcion — sin duplicar. Devuelve si quedó listo.
export async function asegurarConfigurado(): Promise<boolean> {
  try {
    // Se extrae tras await: cargarPlugin devuelve una caja para no asimilar el proxy.
    // Antes: const p = await cargarPlugin()
    const cargado = await cargarPlugin()
    const p = cargado?.plugin ?? null
    if (!p) return false
    await configurar(p)
    return true
  } catch (e) {
    // configurar ya registró el warn; por si cargarPlugin falló sin pasar por ahí.
    console.warn('[suscripcion]', e)
    return false
  }
}


// -idioma RevenueCat UI, 2026-10-29- El idioma de la APP (idioma.ts), no el del guion.
// Purchases.overridePreferredUILocale: es→'es', en→'en', pt→'pt-BR'.
export function localeUiDeIdiomaApp(idioma: IdiomaApp): string {
  if (idioma === 'es') return 'es'
  if (idioma === 'pt') return 'pt-BR'
  return 'en'
}

// Aplica el locale a la UI de RevenueCat (paywall / Customer Center). Hay que haber
// configurado Purchases antes; si no, el SDK rechaza. Fallos: console.warn, Sigo sigue.
export async function sincronizarLocaleUiPurchases(idioma: IdiomaApp = idiomaApp()): Promise<void> {
  try {
    const cargado = await cargarPlugin()
    const p = cargado?.plugin ?? null
    if (!p) return
    await configurar(p)
    await p.overridePreferredUILocale({ locale: localeUiDeIdiomaApp(idioma) })
  } catch (e) {
    console.warn('[suscripcion]', 'overridePreferredUILocale:', e)
  }
}

// Cada cambio del idioma de la app vuelve a sincronizar. Devuelve con qué dejar de escuchar.
export function vigilarLocaleUiPurchases(): () => void {
  return suscribirIdioma(() => {
    void sincronizarLocaleUiPurchases()
  })
}

// EL CICLO, como vigilarRespaldo: pide customerInfo al arrancar, escucha los cambios y sigue a la cuenta
// de Google -con sesión, el uid de Firebase es el ID en RevenueCat; nunca el correo-. Devuelve con qué
// dejar de vigilar.
export function vigilarSuscripcion(): () => void {
  if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('Purchases')) return () => {}
  let vivo = true
  let idOyente: string | null = null
  // Una cosa a la vez: configurar, después cada cambio de cuenta en el orden en que llegó.
  let ocupado: Promise<{ plugin: PurchasesPlugin } | null> = (async () => {
    // La caja mantiene el proxy fuera de la resolución de la promesa async.
    // Antes: const p = await cargarPlugin()
    const cargado = await cargarPlugin()
    const p = cargado?.plugin ?? null
    if (!p) return null
    await configurar(p)
    // La promesa de la cola también debe conservar la caja, no resolver con el proxy.
    // Antes: return p
    return cargado
  })()

  function enCola(paso: (p: PurchasesPlugin) => Promise<void>) {
    ocupado = ocupado.then(async (cargado) => {
      const p = cargado?.plugin ?? null
      if (p && vivo) await paso(p).catch(avisar)
      // La cola retiene la caja: resolver con p volvería a asimilar el thenable.
      // Antes: return p
      return cargado
    }, (e) => {
      avisar(e)
      return null
    })
  }

  enCola(async (p) => {
    leerRespuesta((await p.getCustomerInfo()).customerInfo)
  })
  enCola(async (p) => {
    const id = await p.addCustomerInfoUpdateListener((info) => leerRespuesta(info))
    if (vivo) idOyente = id
    else await p.removeCustomerInfoUpdateListener({ listenerToRemove: id })
  })

  // LA IDENTIDAD SIGUE A LA CUENTA DE GOOGLE. Solo cuando estadoCuenta() PASA a otro tipo: el 'sinSesion'
  // con que arranca cuenta.ts no es una salida, todavía no responde Firebase.
  let anterior: EstadoCuenta['tipo'] | null = null
  function revisar() {
    const tipo = estadoCuenta().tipo
    if (tipo === anterior) return
    const primera = anterior === null
    anterior = tipo
    if (tipo === 'conSesion') {
      enCola(async (p) => {
        const sesion = await sesionActual()
        if (!sesion) return
        leerRespuesta((await p.logIn({ appUserID: sesion.uid })).customerInfo)
      })
    } else if (tipo === 'sinSesion' && !primera) {
      enCola(async (p) => {
        // logOut con un usuario anónimo es un error de RevenueCat: se pregunta antes.
        if ((await p.isAnonymous()).isAnonymous) return
        leerRespuesta((await p.logOut()).customerInfo)
      })
    }
  }
  const quitarCuenta = suscribirCuenta(revisar)
  revisar()

  return () => {
    vivo = false
    quitarCuenta()
    void ocupado.then(async (cargado) => {
      const p = cargado?.plugin ?? null
      if (p && idOyente !== null) {
        const id = idOyente
        idOyente = null
        await p.removeCustomerInfoUpdateListener({ listenerToRemove: id }).catch(avisar)
      }
    })
  }
}


// -orden 2, punto 8- ¿La prueba termina en 2 días o menos? periodType TRIAL -los tipos lo dan en
// mayúsculas- y expirationDate.
export function pruebaPorTerminar(ahoraMs: number = Date.now()): { vence: string } | null {
  const e = estado
  if (e.tipo !== 'conSuscripcion') return null
  if (!e.vence) return null
  const periodo = (e.periodo || '').toUpperCase()
  if (periodo !== 'TRIAL') return null
  const venceMs = Date.parse(e.vence)
  if (!Number.isFinite(venceMs)) return null
  const quedan = venceMs - ahoraMs
  if (quedan < 0 || quedan > 2 * 24 * 60 * 60 * 1000) return null
  return { vence: e.vence }
}

// -orden 2, punto 8- Sigo+ activo y la última respuesta tiene más de 3 días.
// -Sigo+ para siempre, 25-12-2026- Para siempre no hay vencimiento que verificar: no sale. Antes, solo:
// if (!tieneSuscripcion()) return false
export function suscripcionSinVerificar(ahoraMs: number = Date.now()): boolean {
  if (!tieneSuscripcion()) return false
  if (esParaSiempre(estado)) return false
  const pedido = fechaUltimoPedido()
  if (!pedido) return false
  const ms = Date.parse(pedido)
  if (!Number.isFinite(ms)) return false
  return ahoraMs - ms > 3 * 24 * 60 * 60 * 1000
}

// Restaurar compras -Ajustes-. Devuelve si quedó con suscripción.
export async function restaurarCompras(): Promise<boolean> {
  try {
    // Se extrae tras await: cargarPlugin devuelve una caja para no asimilar el proxy.
    // Antes: const p = await cargarPlugin()
    const cargado = await cargarPlugin()
    const p = cargado?.plugin ?? null
    if (!p) return tieneSuscripcion()
    await configurar(p)
    leerRespuesta((await p.restorePurchases()).customerInfo)
    return tieneSuscripcion()
  } catch (e) {
    avisar(e)
    return tieneSuscripcion()
  }
}

// ¿La oferta vigente trae fase gratis? -Android: freePhase del defaultOption del producto actual-.
// null si no se pudo preguntar.
export async function ofertaTraePruebaGratis(): Promise<boolean | null> {
  try {
    // Se extrae tras await: cargarPlugin devuelve una caja para no asimilar el proxy.
    // Antes: const p = await cargarPlugin()
    const cargado = await cargarPlugin()
    const p = cargado?.plugin ?? null
    if (!p) return null
    await configurar(p)
    const offs = await p.getOfferings()
    const actual = offs.current
    if (!actual) return false
    for (const pkg of actual.availablePackages || []) {
      const opt = pkg.product?.defaultOption
      if (opt?.freePhase) return true
    }
    return false
  } catch (e) {
    avisar(e)
    return null
  }
}
