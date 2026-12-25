import { Capacitor } from '@capacitor/core'
// -analytics-embudo, 30-11-2026- estadoSuscripcion: el periodo del derecho -TRIAL o no- para prueba_iniciada o
// compra_hecha. Antes: import { tieneSuscripcion, asegurarConfigurado, sincronizarLocaleUiPurchases } from './suscripcion'
// -tres videos sin marca, 25-12-2026- suscribirSuscripcion y PLAZO_DERECHO_MS: la espera del derecho de
// abrirOfertaConResultado. Antes:
// import { tieneSuscripcion, asegurarConfigurado, sincronizarLocaleUiPurchases, estadoSuscripcion } from './suscripcion'
import { tieneSuscripcion, asegurarConfigurado, sincronizarLocaleUiPurchases, estadoSuscripcion, suscribirSuscripcion } from './suscripcion'
// -«Sigo+ se nota», 22-11-2026- La bienvenida tras pagar -bienvenidaSigoMas.ts-.
// Antes: import { anunciarCompra } from './bienvenidaSigoMas'
import { anunciarCompra, PLAZO_DERECHO_MS } from './bienvenidaSigoMas'
// -analytics-embudo, 30-11-2026- Los eventos de la oferta -lib/analitica.ts-.
import { registrar, type ResultadoOferta } from './analitica'

// LA PANTALLA DE OFERTA -orden 2 «Sigo+ en la app», punto 5, 26-10-2026-. Abre el paywall de
// RevenueCat -RevenueCatUI.presentPaywall- con la oferta vigente. Si ya hay suscripción, no hace nada.
// Antes: nunca sola encima de una lectura o grabación — solo al tocar. 27-10-2026 pasada teléfono:
// al llegar al límite de lectura o de grabación se abre sola UNA vez (limiteLectura / limiteGrabacion);
// marca, Ajustes e 'inicial' siguen como antes.
//
// El plugin -@revenuecat/purchases-capacitor-ui- se carga con import() la primera vez, y solo si
// Capacitor.isNativePlatform() y Capacitor.isPluginAvailable('RevenueCatUI'), como Purchases en
// suscripcion.ts. Un fallo se registra con console.warn('[oferta]', ...) y Sigo sigue igual.

// -proxima-version, 2026-11-07- 'antesDeGrabar' y 'antesDeLeer': «Ver Sigo+» en el aviso de límite antes de
// empezar -DialogoLimiteGratis.tsx-. Antes:
// export type LugarOferta = 'inicial' | 'limiteLectura' | 'limiteGrabacion' | 'marca' | 'ajustes'
// -G7, 10-12-2026- 'cartelPortada': «Probar» del cartel de la prueba en la portada -CartelPrueba.tsx-. De 117
// personas nuevas, 45 nunca vieron la oferta: la inicial sale recién al terminar la primera toma. Antes:
// export type LugarOferta = 'inicial' | 'limiteLectura' | 'limiteGrabacion' | 'marca' | 'ajustes' | 'antesDeGrabar' | 'antesDeLeer'
// -como las mejores, bloque 0, 21-12-2026- 'cierre': «Prueba Sigo+ 7 días gratis» de la tarjeta del cierre de la primera
// lectura. 'guardarMarca': la oferta que se abre sola al guardar un video con marca de agua, una vez por sesión. Antes:
// export type LugarOferta = 'inicial' | 'limiteLectura' | 'limiteGrabacion' | 'marca' | 'ajustes' | 'antesDeGrabar' | 'antesDeLeer' | 'cartelPortada'
// -tres videos sin marca, 25-12-2026- 'guardarMarca' pasa a ser «Probar Sigo+» de la pregunta antes de guardar el cuarto
// video -DialogoMarca.tsx-: la oferta ya no se abre sola. 'ultimoSinMarca': «Ver Sigo+» de la píldora «Video guardado»
// cuando era el último video sin marca -AvisoVideoGuardado.tsx-. Antes:
// export type LugarOferta = 'inicial' | 'limiteLectura' | 'limiteGrabacion' | 'marca' | 'ajustes' | 'antesDeGrabar' | 'antesDeLeer' | 'cartelPortada' | 'cierre' | 'guardarMarca'
export type LugarOferta = 'inicial' | 'limiteLectura' | 'limiteGrabacion' | 'marca' | 'ajustes' | 'antesDeGrabar' | 'antesDeLeer' | 'cartelPortada' | 'cierre' | 'guardarMarca' | 'ultimoSinMarca'

// -pasada teléfono PR 157, 27-10-2026- Al llegar al límite, la oferta se pide SOLA una vez.
// Antes: aviso tocable (limiteLectura / limiteGrabacion) y abrirOferta solo al tocar.
// Devuelve el lugar a abrir, o null si ya se pidió en este alcance del límite.
export function decidirOfertaAlLimite(
  tipo: 'lectura' | 'grabacion',
  yaPedidaEnEsteLimite: boolean
): 'limiteLectura' | 'limiteGrabacion' | null {
  if (yaPedidaEnEsteLimite) return null
  return tipo === 'lectura' ? 'limiteLectura' : 'limiteGrabacion'
}

const CLAVE_INICIAL = 'sigo_oferta_inicial_vista'

export function yaSalioOfertaInicial(): boolean {
  try { return localStorage.getItem(CLAVE_INICIAL) === '1' } catch { return false }
}
export function marcarOfertaInicialVista() {
  try { localStorage.setItem(CLAVE_INICIAL, '1') } catch { /* sin guardado */ }
}
// Para las pruebas.
export function olvidarOfertaInicial() {
  try { localStorage.removeItem(CLAVE_INICIAL) } catch { /* */ }
}

type PluginUI = {
  presentPaywall: (options?: { offering?: unknown }) => Promise<{ result: string }>
  presentCustomerCenter: () => Promise<void>
}

let pluginPromesa: Promise<{ plugin: PluginUI } | null> | null = null
function cargarPluginUI(): Promise<{ plugin: PluginUI } | null> {
  if (pluginPromesa) return pluginPromesa
  pluginPromesa = (async () => {
    if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('RevenueCatUI')) return null
    const mod = await import('@revenuecat/purchases-capacitor-ui')
    // El proxy de Capacitor expone «then»; el envoltorio impide que async lo asimile.
    // Antes: return mod.RevenueCatUI as PluginUI
    return { plugin: mod.RevenueCatUI as PluginUI }
  })()
  pluginPromesa.catch(() => { pluginPromesa = null })
  return pluginPromesa
}

function avisar(e: unknown) {
  console.warn('[oferta]', e)
}

// -tres videos sin marca, 25-12-2026- LO QUE ERA abrirOferta PASA A SER presentarOferta, la función común de
// abrirOferta y de abrirOfertaConResultado -abajo-: abre la oferta y devuelve si se presentó y el «result» tal cual.
// Los eventos y anunciarCompra salen una sola vez, aquí. Antes era la cabeza de abrirOferta:
// // Abre la oferta. Devuelve true si se presentó; false si no -con suscripción, sin plugin, o error-.
// // -«Sigo+ se nota», 22-11-2026- La firma y lo que devuelve no cambian; adentro, el resultado de la compra
// // deja pendiente la bienvenida de Sigo+ -ver abajo-.
// export async function abrirOferta(lugar: LugarOferta): Promise<boolean> {
type OfertaPresentada =
  | { presentada: true; resultado: string | undefined }
  | { presentada: false; motivo: 'conSuscripcion' | 'sinConfigurar' | 'sinPlugin' | 'excepcion' }
async function presentarOferta(lugar: LugarOferta): Promise<OfertaPresentada> {
  console.info('[oferta]', lugar)
  // Antes: if (tieneSuscripcion()) return false
  if (tieneSuscripcion()) return { presentada: false, motivo: 'conSuscripcion' }
  try {
    // Antes: presentPaywall sin esperar Purchases.configure() — en el teléfono:
    // «Purchases is not configured» y {"result":"ERROR"}. 27-10-2026: asegurar primero.
    const listo = await asegurarConfigurado()
    if (!listo) {
      console.warn('[oferta]', 'Purchases no configurado; no se abre la oferta')
      // Antes: return false
      return { presentada: false, motivo: 'sinConfigurar' }
    }
    // Se extrae tras await: cargarPluginUI devuelve una caja, no el proxy thenable.
    // Antes: const ui = await cargarPluginUI()
    const cargado = await cargarPluginUI()
    const ui = cargado?.plugin
    // -G7, 10-12-2026, parte 3- Un return mudo: sin el plugin RevenueCatUI la oferta no se abría y no quedaba ni un
    // aviso -Purchases no configurado sí lo decía-. Antes: if (!ui) return false
    // -tres videos sin marca- Antes: if (!ui) { console.warn(...); return false }
    if (!ui) { console.warn('[oferta]', 'sin el plugin RevenueCatUI; no se abre la oferta'); return { presentada: false, motivo: 'sinPlugin' } }
    // -idioma RevenueCat UI, 2026-10-29- Locale de la app antes de abrir, por si el SDK
    // aún no lo aplicó. Await: no abrir con el idioma anterior.
    await sincronizarLocaleUiPurchases()
    // presentPaywall sin offering: la oferta vigente -current- del panel de RevenueCat.
    // -«Sigo+ se nota», 22-11-2026- Se lee el «result»: con «PURCHASED» queda pendiente la bienvenida, cuando
    // suscripcion.ts confirma el derecho -anunciarCompra, bienvenidaSigoMas.ts-. No se espera ese derecho
    // aquí: quien llama sigue recibiendo true apenas la oferta se presentó, y Sigo queda donde estaba.
    // Antes: await ui.presentPaywall() -sin mirar el resultado: un cliente pagó y no supo si había pagado-.
    // -analytics-embudo, 30-11-2026- oferta_vista justo antes de presentPaywall, ya con el plugin, y
    // oferta_resultado apenas vuelve, con el «result» tal cual. Sin await: la oferta no espera a la analítica.
    void registrar('oferta_vista', { lugar })
    const respuesta = await ui.presentPaywall()
    void registrar('oferta_resultado', { lugar, resultado: respuesta?.result as ResultadoOferta })
    // -analytics-embudo, 30-11-2026, decisión de Javier- prueba_iniciada o compra_hecha cuando anunciarCompra
    // confirma el derecho activo -el mismo punto donde queda la bienvenida, sin tocar bienvenidaSigoMas.ts-:
    // prueba_iniciada si el periodo es TRIAL, compra_hecha si no. Con RESTORED, CANCELLED, ERROR, NOT_PRESENTED o
    // sin derecho a tiempo, anunciarCompra da false y no sale ninguno: una restauración no es una compra.
    // Antes: void anunciarCompra(lugar, respuesta?.result).catch(avisar)
    // -tres videos sin marca, 25-12-2026- UNA COMPRA DE PRUEBA NO ES UNA VENTA: con isSandbox en el derecho
    // -suscripcion.ts- no salen prueba_iniciada ni compra_hecha, y queda dicho en la consola. La bienvenida sí. Antes:
    // .then((confirmada) => {
    //   if (!confirmada) return
    //   const e = estadoSuscripcion()
    //   const prueba = e.tipo === 'conSuscripcion' && e.periodo === 'TRIAL'
    //   void registrar(prueba ? 'prueba_iniciada' : 'compra_hecha', { lugar })
    // })
    void anunciarCompra(lugar, respuesta?.result)
      .then((confirmada) => {
        if (!confirmada) return
        const e = estadoSuscripcion()
        if (e.tipo === 'conSuscripcion' && e.isSandbox === true) {
          console.info('[oferta]', 'compra de prueba -isSandbox-: no se mide prueba_iniciada ni compra_hecha')
          return
        }
        const prueba = e.tipo === 'conSuscripcion' && e.periodo === 'TRIAL'
        // -Sigo+ para siempre, 25-12-2026- compra_hecha suma el plan, del estado: mensual, anual, para_siempre u otro.
        // prueba_iniciada no cambia. Antes: void registrar(prueba ? 'prueba_iniciada' : 'compra_hecha', { lugar })
        if (prueba) void registrar('prueba_iniciada', { lugar })
        else void registrar('compra_hecha', { lugar, plan: e.tipo === 'conSuscripcion' && e.plan ? e.plan : 'otro' })
      })
      .catch(avisar)
    // Antes: return true
    return { presentada: true, resultado: respuesta?.result }
  } catch (e) {
    avisar(e)
    // Antes: return false
    return { presentada: false, motivo: 'excepcion' }
  }
}

// Abre la oferta. Devuelve true si se presentó -aunque vuelva con ERROR o CANCELLED-; false si no -con suscripción,
// sin configurar, sin plugin o con una excepción-. Responde al tiro, apenas vuelve la oferta: no espera el derecho.
// -tres videos sin marca, 25-12-2026- Lo de hoy, sobre presentarOferta.
export async function abrirOferta(lugar: LugarOferta): Promise<boolean> {
  const r = await presentarOferta(lugar)
  return r.presentada
}

// PARA SABER CÓMO VOLVIÓ LA OFERTA -tres videos sin marca, 25-12-2026-. abrirOferta devuelve true aunque se cancele o
// falle; la pregunta antes de guardar el cuarto video -DialogoMarca- necesita saber si quedó con Sigo+ para guardar
// ese mismo video limpio.
// - 'activo': tieneSuscripcion() es true al volver, sea cual sea el resultado, o llega dentro de PLAZO_DERECHO_MS
//   después de PURCHASED o RESTORED.
// - 'porConfirmar': PURCHASED o RESTORED sin el derecho en ese plazo.
// - 'cerrada': CANCELLED.
// - 'fallo': NOT_PRESENTED, sin plugin, sin configurar o una excepción.
// - 'noCompletada': la oferta SÍ se presentó y volvió con ERROR. Un pago que se confirma después -un pago pendiente-
//   puede volver así: Sigo+ llega solo cuando se confirma -addCustomerInfoUpdateListener, suscripcion.ts-.
//   -Sigo+ para siempre, 25-12-2026- Antes, ERROR era 'fallo': «Revisa tu conexión», falso para quien acaba de pagar.
// La espera del derecho es aparte de anunciarCompra -que da false al tiro con RESTORED- y no deja bienvenida: la
// bienvenida sigue saliendo solo donde sale hoy.
// -Sigo+ para siempre- Y 'noCompletada'. Antes: export type ResultadoConOferta = 'activo' | 'cerrada' | 'fallo' | 'porConfirmar'
export type ResultadoConOferta = 'activo' | 'cerrada' | 'fallo' | 'porConfirmar' | 'noCompletada'
export async function abrirOfertaConResultado(lugar: LugarOferta, plazoMs: number = PLAZO_DERECHO_MS): Promise<ResultadoConOferta> {
  const r = await presentarOferta(lugar)
  if (tieneSuscripcion()) return 'activo'
  if (!r.presentada) {
    console.warn('[oferta]', `no se presentó -${r.motivo}-: fallo`)
    return 'fallo'
  }
  if (r.resultado === 'PURCHASED' || r.resultado === 'RESTORED') {
    const llego = await esperarDerecho(plazoMs)
    if (!llego) console.warn('[oferta]', `${r.resultado} sin derecho activo tras ${plazoMs} ms: por confirmar`)
    return llego ? 'activo' : 'porConfirmar'
  }
  if (r.resultado === 'CANCELLED') return 'cerrada'
  // -Sigo+ para siempre, 25-12-2026- Se presentó y volvió con ERROR: no se completó -puede estar pendiente-.
  if (r.resultado === 'ERROR') {
    console.warn('[oferta]', 'la oferta volvió con ERROR: no se completó')
    return 'noCompletada'
  }
  console.warn('[oferta]', `la oferta volvió con ${String(r.resultado)}: fallo`)
  return 'fallo'
}

function esperarDerecho(plazoMs: number): Promise<boolean> {
  if (tieneSuscripcion()) return Promise.resolve(true)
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
    try {
      quitar = suscribirSuscripcion(() => {
        if (tieneSuscripcion()) terminar(true)
      })
    } catch (e) {
      avisar(e)
      terminar(false)
      return
    }
    if (tieneSuscripcion()) terminar(true)
  })
}

// 'inicial': UNA sola vez en la instalación, al terminar la primera lectura o toma, ya de vuelta
// en la pantalla de antes. Nunca al abrir la app. Si ya salió, no hace nada.
export async function abrirOfertaInicialSiCorresponde(): Promise<boolean> {
  if (yaSalioOfertaInicial()) return false
  if (tieneSuscripcion()) {
    marcarOfertaInicialVista()
    return false
  }
  const ok = await abrirOferta('inicial')
  // Antes: marcarOfertaInicialVista() siempre — se perdía si presentPaywall fallaba
  // o la oferta aún no estaba publicada. 26-10-2026, arreglo PR 157: solo si ok.
  if (ok) marcarOfertaInicialVista()
  return ok
}

// El Customer Center -quien paga o está en prueba, Ajustes-.
export async function abrirCentroDeCliente(): Promise<void> {
  try {
    // Antes: presentCustomerCenter sin Purchases.configure(). 27-10-2026: asegurar primero.
    const listo = await asegurarConfigurado()
    if (!listo) {
      console.warn('[oferta]', 'Purchases no configurado; no se abre el centro de cliente')
      return
    }
    // Se extrae tras await: cargarPluginUI devuelve una caja, no el proxy thenable.
    // Antes: const ui = await cargarPluginUI()
    const cargado = await cargarPluginUI()
    const ui = cargado?.plugin
    if (!ui) return
    // -idioma RevenueCat UI, 2026-10-29- Locale de la app antes de abrir. Await.
    await sincronizarLocaleUiPurchases()
    await ui.presentCustomerCenter()
  } catch (e) {
    avisar(e)
  }
}
