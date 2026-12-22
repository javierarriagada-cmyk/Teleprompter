import { Capacitor } from '@capacitor/core'
// -analytics-embudo, 30-11-2026- estadoSuscripcion: el periodo del derecho -TRIAL o no- para prueba_iniciada o
// compra_hecha. Antes: import { tieneSuscripcion, asegurarConfigurado, sincronizarLocaleUiPurchases } from './suscripcion'
import { tieneSuscripcion, asegurarConfigurado, sincronizarLocaleUiPurchases, estadoSuscripcion } from './suscripcion'
// -«Sigo+ se nota», 22-11-2026- La bienvenida tras pagar -bienvenidaSigoMas.ts-.
import { anunciarCompra } from './bienvenidaSigoMas'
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
export type LugarOferta = 'inicial' | 'limiteLectura' | 'limiteGrabacion' | 'marca' | 'ajustes' | 'antesDeGrabar' | 'antesDeLeer' | 'cartelPortada' | 'cierre' | 'guardarMarca'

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

// Abre la oferta. Devuelve true si se presentó; false si no -con suscripción, sin plugin, o error-.
// -«Sigo+ se nota», 22-11-2026- La firma y lo que devuelve no cambian; adentro, el resultado de la compra
// deja pendiente la bienvenida de Sigo+ -ver abajo-.
export async function abrirOferta(lugar: LugarOferta): Promise<boolean> {
  console.info('[oferta]', lugar)
  if (tieneSuscripcion()) return false
  try {
    // Antes: presentPaywall sin esperar Purchases.configure() — en el teléfono:
    // «Purchases is not configured» y {"result":"ERROR"}. 27-10-2026: asegurar primero.
    const listo = await asegurarConfigurado()
    if (!listo) {
      console.warn('[oferta]', 'Purchases no configurado; no se abre la oferta')
      return false
    }
    // Se extrae tras await: cargarPluginUI devuelve una caja, no el proxy thenable.
    // Antes: const ui = await cargarPluginUI()
    const cargado = await cargarPluginUI()
    const ui = cargado?.plugin
    // -G7, 10-12-2026, parte 3- Un return mudo: sin el plugin RevenueCatUI la oferta no se abría y no quedaba ni un
    // aviso -Purchases no configurado sí lo decía-. Antes: if (!ui) return false
    if (!ui) { console.warn('[oferta]', 'sin el plugin RevenueCatUI; no se abre la oferta'); return false }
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
    void anunciarCompra(lugar, respuesta?.result)
      .then((confirmada) => {
        if (!confirmada) return
        const e = estadoSuscripcion()
        const prueba = e.tipo === 'conSuscripcion' && e.periodo === 'TRIAL'
        void registrar(prueba ? 'prueba_iniciada' : 'compra_hecha', { lugar })
      })
      .catch(avisar)
    return true
  } catch (e) {
    avisar(e)
    return false
  }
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
