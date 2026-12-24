// LAS BARRAS DE ANDROID, ENTRE LA APP Y EL VISOR DE LADO -tarea 90, 04-10-2026-.
//
// Hasta la 89 solo App.tsx tocaba las barras: el estilo según el tema -App.tsx, «LAS BARRAS DE ANDROID
// SIGUEN A SIGO»-. El visor de lado también las toca: al abrirse esconde la barra de estado -como
// cualquier reproductor de video de lado- y pone el estilo oscuro, porque el visor de lado es siempre
// oscuro y con la app en claro los íconos de la barra de tres botones saldrían oscuros sobre él. Al
// cerrarse, al volver de pie o al desmontarse, la muestra otra vez y devuelve el estilo de la app.
//
// Este módulo es el único que llama a SystemBars, para que las dos cosas no se pisen: mientras el visor
// de lado tiene las barras, el estilo que pide App se guarda y se aplica al soltarlas.
//
// La API es la de @capacitor/core 8 que Sigo ya usa -SystemBars, core-plugins.d.ts: setStyle :342,
// show :348, hide :354, bar?: SystemBarType :304-312-. En Android hide({ bar: StatusBar }) hace
// WindowInsetsControllerCompat.hide(statusBars()) -SystemBars.java:302-324-. Sin plugin nuevo. Se
// muestra con bar StatusBar y no con show() a secas, que mostraría también la de navegación: el visor
// solo deshace lo que hizo.
//
// -la pantalla del video, 24-12-2026- La pantalla del video también las toma DE PIE, pero solo con el estilo oscuro:
// de pie la barra de estado no se esconde -el video empieza detrás de ella-. De lado sigue como arriba. Al girar con
// la pantalla abierta, tomarBarrasParaElVisor(esconder) esconde o muestra la barra de estado según el lado, sin soltar
// el estilo; al cerrar, soltarBarrasDelVisor muestra la barra si estaba escondida y devuelve el estilo de la app.
import { Capacitor, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core'
import { anotarVisorLado } from './registroVisorLado'

let estiloDeLaApp: SystemBarsStyle | null = null
let visorLasTiene = false
let msDelHide = 0
// -la pantalla del video- Si la barra de estado está escondida: de pie el visor tiene las barras -el estilo- sin esconderla.
let escondida = false

function nativo(): boolean {
  try {
    return Capacitor.isNativePlatform()
  } catch (e) {
    return false
  }
}

function aplicarEstilo(estilo: SystemBarsStyle) {
  SystemBars.setStyle({ style: estilo }).catch(() => {
    // sin el plugin -WebView muy viejo- quedan las barras del teléfono, como antes
  })
}

// App pide su estilo -oscuro con el tema oscuro o en la lectura-. Si el visor de lado tiene las barras,
// se guarda y espera.
export function fijarEstiloDeLaApp(oscuro: boolean) {
  estiloDeLaApp = oscuro ? SystemBarsStyle.Dark : SystemBarsStyle.Light
  if (!nativo() || visorLasTiene) return
  aplicarEstilo(estiloDeLaApp)
}

export function visorDeLadoTieneLasBarras(): boolean {
  return visorLasTiene
}

export function msDesdeQueSeOculto(): number | null {
  // -la pantalla del video- Solo con la barra escondida. Antes: return visorLasTiene ? Math.round(performance.now() - msDelHide) : null
  return escondida ? Math.round(performance.now() - msDelHide) : null
}

// -la pantalla del video, 24-12-2026- Con esconder: de lado true, de pie false. Antes:
// export function tomarBarrasParaElVisor() {
//   if (visorLasTiene) return
//   visorLasTiene = true
//   msDelHide = performance.now()
//   anotarVisorLado('barras', { accion: 'hide', bar: 'StatusBar', estilo: 'Dark', nativo: nativo() })
//   if (!nativo()) return
//   SystemBars.hide({ bar: SystemBarType.StatusBar }).catch(() => {})
//   aplicarEstilo(SystemBarsStyle.Dark)
// }
export function tomarBarrasParaElVisor(esconder = true) {
  const primera = !visorLasTiene
  visorLasTiene = true
  if (esconder && !escondida) {
    escondida = true
    msDelHide = performance.now()
    anotarVisorLado('barras', { accion: 'hide', bar: 'StatusBar', estilo: 'Dark', nativo: nativo() })
    if (nativo()) SystemBars.hide({ bar: SystemBarType.StatusBar }).catch(() => {})
  } else if (!esconder && escondida) {
    escondida = false
    anotarVisorLado('barras', { accion: 'show', bar: 'StatusBar', estilo: 'Dark', nativo: nativo() })
    if (nativo()) SystemBars.show({ bar: SystemBarType.StatusBar }).catch(() => {})
  } else if (primera) {
    anotarVisorLado('barras', { accion: 'estilo', estilo: 'Dark', nativo: nativo() })
  }
  if (primera && nativo()) aplicarEstilo(SystemBarsStyle.Dark)
}

// -la pantalla del video- Muestra la barra solo si estaba escondida. Antes:
// export function soltarBarrasDelVisor() {
//   if (!visorLasTiene) return
//   visorLasTiene = false
//   const estilo = estiloDeLaApp ?? SystemBarsStyle.Dark
//   anotarVisorLado('barras', { accion: 'show', bar: 'StatusBar', estilo: estilo === SystemBarsStyle.Dark ? 'Dark' : 'Light', nativo: nativo() })
//   if (!nativo()) return
//   SystemBars.show({ bar: SystemBarType.StatusBar }).catch(() => {})
//   aplicarEstilo(estilo)
// }
export function soltarBarrasDelVisor() {
  if (!visorLasTiene) return
  visorLasTiene = false
  const estabaEscondida = escondida
  escondida = false
  const estilo = estiloDeLaApp ?? SystemBarsStyle.Dark
  anotarVisorLado('barras', { accion: estabaEscondida ? 'show' : 'estilo', bar: 'StatusBar', estilo: estilo === SystemBarsStyle.Dark ? 'Dark' : 'Light', nativo: nativo() })
  if (!nativo()) return
  if (estabaEscondida) SystemBars.show({ bar: SystemBarType.StatusBar }).catch(() => {})
  aplicarEstilo(estilo)
}
