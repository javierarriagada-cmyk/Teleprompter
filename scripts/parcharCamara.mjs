// LA CÁMARA GRABA A 12 Mbps -30-10-2026, decisión de Javier-. Antes: 14 Mbps -18-10-2026-.
// La cámara grababa a ~20 Mbps -Javier: «altísimo»-. Al guardar con
// subtítulos o filtro la recodificación la dejaba en 12, y sin recodificar quedaba en 20, porque solo se
// guarda una copia: la misma toma salía con dos pesos. Se decidió 14 en los dos lados. La recodificación es
// nuestra -CamaraNativaPlugin.java-. La grabación la arma @capgo/camera-preview, que no deja elegir el
// bitrate; CameraX sí: Recorder.Builder.setTargetVideoEncodingBitRate.
//
// El plugin vive en node_modules, no en el repo, y cada npm install lo trae limpio. Este script le agrega
// una línea a CameraXView.java antes de cada compilación -apk.mjs y play.mjs-, justo antes de
// «Recorder recorder = recorderBuilder.build();», que en la 8.11.4 está una sola vez. Si no la encuentra
// una sola vez -otra versión del plugin-, FALLA y para la compilación: una toma que vuelve a 20 sin que
// nadie se entere es justo lo que no puede pasar. Si la línea ya está, no hace nada.
// Si quedó el parche de 14 Mbps de un armado anterior, reemplaza esa línea: agregar otra
// dejaría dos órdenes de bitrate en el plugin. Solo se reemplaza la línea marcada por Sigo.
//
// RESGUARDO DE LA CÁMARA -21-11-2026, orden «Resguardo de la cámara»-. En Play, la 1.1 (810) se cierra con
// NullPointerException dentro de @capgo/camera-preview 8.11.4: 3 problemas con 4 eventos, en un motorola aruba, un
// samsung a04e y un samsung a25x, con Android 11, 14 y 16. Dos están en CameraPreview.java:2527, en la función que
// setPreviewSize deja para después -lambda$setPreviewSize$20, vía CameraXView.java:4768-; el otro en
// CameraPreview.java:1770, en la que deja handleOrientationChange al girar el teléfono
// -lambda$handleOrientationChange$12-. La causa es la misma: el plugin deja la función para después con
// previewContainer.post, y esa función vuelve a leer el campo cameraXView, que stop() -CameraPreview.java:828- u
// onCameraStopped -:1930- ya pueden haber dejado en null si entretanto la cámara se apagó. En Sigo,
// actualizarConfigCamara -src/lib/camara.ts:538-567- llamaba a setPreviewSize por fuera de la fila de la cámara
// -enColaCamara, camara.ts:346-, y la pide TeleprompterView.tsx:798 cada vez que cambia el tamaño del contenedor,
// por ejemplo al girar: apagarCamara podía correr en medio, al salir de Grabar o al abrir la ventana flotante. Esa
// llamada ahora va en la fila -camara.ts-, y además este script le pone a CameraPreview.java, en la misma carpeta,
// tres resguardos de una línea cada uno, marcados «// Sigo: scripts/parcharCamara.mjs» -ver RESGUARDOS-:
//   a. al empezar la función de cameraXView.setPreviewSize: sin cámara, call.reject("Camera is not running") y fuera;
//   b. antes de poner la capa negra de giro: sin cámara, fuera, para no tapar la pantalla con la cámara apagada;
//   c. al empezar la función de forceAspectRatioRecalculation: sin cámara, saca la capa negra si sigue puesta y fuera.
// Cada ancla está una sola vez en la 8.11.4 y el archivo viene con fin de línea LF. Si un ancla no está exactamente
// una vez, FALLA y para el armado, igual que con el Recorder. Si los resguardos ya están, no hace nada. Subir el
// plugin no sirve: la 8.15.4 y el main de Cap-go al 19-11-2026 traen las mismas líneas.
//
// RESGUARDO AL CAMBIAR LA PROPORCION -17-12-2026-. En Play, la 1.6 (858) se cerro una vez el 16-12 con
// NullPointerException en CameraXView.java:4943, en un samsung Galaxy A07 con Android 16, al girar el telefono. Es la
// misma causa de arriba, del otro lado: al cambiar la proporcion el plugin deja para despues, con
// previewContainer.post, una funcion que lee previewContainer, y si la camara se apago entretanto ese campo ya es
// null -CameraXView.java:1033-. Este script le pone a CameraXView.java un cuarto resguardo de una linea, como primera
// linea de esa funcion: sin previewContainer, fuera -ver RESGUARDOS_VISTA-. Subir el plugin no sirve: la 8.15.8 y la
// 9.0.1 traen el mismo codigo -revisado el 17-12-2026-.
//
// LA PÁGINA NO SE VUELVE A PONER DETRÁS SI YA ESTÁ -apertura, 22-12-2026, encargo de la apertura, 5b-. Visto en un
// Galaxy A26 -versión 816-: al volver a Sigo estando en Grabar, 281 ms en negro, y no está probado por qué se va
// también el texto. Es una hipótesis, en un commit que se puede sacar solo -el 5a, la ventana sólida, va aparte-. Al
// volver, el plugin crea otra CameraXView y applyToBackVisualState vuelve a cambiarle la capa a la página
// -setLayerType-, su fondo y su transparencia, aunque ya estén así: cambiar la capa obliga a redibujar la página
// entera. El resguardo de RESGUARDOS_CAPA, en CameraPreview.java, sale de esa función si la página ya está como
// quedaría. Se decide por el ESTADO REAL de la WebView y de su padre -la capa, la transparencia y el color de fondo
// del padre-, no por toBackVisualStateActive: con la CameraXView nueva ese campo ya no dice nada de la página.
// Si el ancla no está exactamente una vez, FALLA y para el armado, como los otros.
//
// EL CERO VERDADERO DEL VIDEO -subtítulos y color, 24-12-2026, parte 1-. El subtítulo salía tarde -830 ms en una toma
// del moto g86, parejo de principio a fin- porque la app ponía el cero cuando vuelve startRecordVideo, que es el
// pedido y no el primer cuadro; entre los dos pasan de 70 a 1.100 ms según el teléfono y la vez, y el aviso
// VideoRecordEvent.Start llega antes del primer cuadro. El cero verdadero sale de VideoRecordEvent.Status: hora de
// llegada menos getRecordingStats().getRecordedDurationNanos(), el MENOR de toda la toma, sin los avisos con
// duración 0. Las tres líneas de CERO_DEL_VIDEO, en CameraXView.java: el campo public static volatile long
// sigoCeroDelVideoEpochMs, su vuelta a Long.MAX_VALUE antes de cada grabación y la cuenta en cada Status. Lo lee
// CamaraNativaPlugin.ceroDelVideo y lo usa src/lib/desfaseCamara.ts. Mismo control de anclas que los resguardos: si
// un ancla no está exactamente una vez, FALLA y para el armado.
//
// -24-12-2026, medido en el moto g86- La cuenta de Status sola quedaba 142 y 254 ms tarde en dos tomas -721 contra 579 y
// 823 contra 569, alineando el sonido que oyó Sigo con el del archivo-: la duración se avisa cuando el cuadro ya salió
// comprimido, y ese atraso cambia de una toma a otra. CameraX guarda la hora del primer cuadro del archivo en
// Recorder.mFirstRecordingVideoDataTimeUs, en el reloj de uptime: esa manda. Es un campo privado y se lee por reflexión
// -proguard-rules.pro lo conserva-; si falta o no calza -más de 3 s antes que la cuenta de Status, o después-, queda la
// cuenta de Status, que nunca es peor que lo de antes.
//
// LICENCIA: el plugin es MPL-2.0. Un archivo suyo modificado que viaja dentro del APK obliga a ofrecer el
// código fuente de ese archivo. Los archivos modificados son CameraXView.java y CameraPreview.java, y el cambio
// entero es la LINEA de abajo, la línea de RESGUARDOS_VISTA y las tres de CERO_DEL_VIDEO -CameraXView.java-, y las
// tres líneas de RESGUARDOS y la de RESGUARDOS_CAPA -CameraPreview.java-.
// Antes -hasta el 24-12-2026-: «entero es la LINEA de abajo y la línea de RESGUARDOS_VISTA -CameraXView.java-, y las
// tres líneas de RESGUARDOS y la de RESGUARDOS_CAPA -CameraPreview.java-.» Razón: el cero del video, en
// CameraXView.java.
// Antes -hasta el 22-12-2026-: «entero es la LINEA de abajo y la línea de RESGUARDOS_VISTA -CameraXView.java- y las
// tres líneas de RESGUARDOS -CameraPreview.java-.» Razón: el resguardo de la capa de la página, en CameraPreview.java.
// Antes -hasta el 17-12-2026-: «entero es la LINEA de abajo -CameraXView.java- y las tres líneas de RESGUARDOS
// -CameraPreview.java-.» Razón: el resguardo del cambio de proporción, en CameraXView.java.
// Antes -hasta el 21-11-2026-: «código fuente de ese archivo. El cambio entero es la LINEA de abajo.»
// Razón: desde el 21-11-2026 también se modifica CameraPreview.java -los tres resguardos de arriba-.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ARCHIVO = path.join(RAIZ, 'node_modules', '@capgo', 'camera-preview', 'android', 'src', 'main', 'java',
  'app', 'capgo', 'capacitor', 'camera', 'preview', 'CameraXView.java')
// -21-11-2026- En la misma carpeta: ver RESGUARDOS.
const ARCHIVO_PREVIEW = path.join(path.dirname(ARCHIVO), 'CameraPreview.java')
export const BITRATE_GRABACION = 12_000_000
const ANCLA = /^([ \t]*)Recorder recorder = recorderBuilder\.build\(\);/gm
const PARCHE_ANTERIOR = /^([ \t]*)recorderBuilder\.setTargetVideoEncodingBitRate\(\d+\); \/\/ Sigo: scripts\/parcharCamara\.mjs\r?$/gm
const LINEA = `recorderBuilder.setTargetVideoEncodingBitRate(${BITRATE_GRABACION}); // Sigo: scripts/parcharCamara.mjs`

// Pura, para poder probarla con un texto: devuelve el archivo con la línea puesta, o tal cual si ya estaba.
export function parchar(texto) {
  const veces = [...texto.matchAll(ANCLA)].length
  if (veces !== 1) {
    throw new Error(`CameraXView.java: esperaba una vez «Recorder recorder = recorderBuilder.build();» y está ${veces}. ` +
      '¿Cambió la versión de @capgo/camera-preview? La grabación quedaría sin los 12 Mbps -scripts/parcharCamara.mjs-.')
  }
  const parches = [...texto.matchAll(PARCHE_ANTERIOR)]
  if (parches.length > 1) {
    throw new Error(`CameraXView.java: hay ${parches.length} parches de bitrate de Sigo; esperaba como máximo uno.`)
  }
  if (parches.length === 1) {
    if (texto.includes(LINEA)) return { texto, cambio: false }
    return { texto: texto.replace(PARCHE_ANTERIOR, (todo, sangria) => sangria + LINEA + (todo.endsWith('\r') ? '\r' : '')), cambio: true }
  }
  const fin = texto.includes('\r\n') ? '\r\n' : '\n'
  return { texto: texto.replace(ANCLA, (todo, sangria) => sangria + LINEA + fin + todo), cambio: true }
}

// RESGUARDOS DE CameraPreview.java -21-11-2026, ver la cabecera-. Cada uno es una línea marcada por Sigo que se pone
// junto a un ancla de la 8.11.4: «dentro» va como primera línea de la función que el ancla abre -una sangría más-, y
// «antes» va justo arriba del ancla, con su misma sangría. cameraXView, call y rotationOverlay son los nombres del
// plugin: el campo de la cámara, la llamada de setPreviewSize y el campo de la capa negra de giro.
const MARCA = '// Sigo: scripts/parcharCamara.mjs'
export const RESGUARDOS = [
  {
    ancla: 'cameraXView.setPreviewSize(x, y, width, height, () -> {',
    lugar: 'dentro',
    linea: `if (cameraXView == null) { call.reject("Camera is not running"); return; } ${MARCA}`
  },
  {
    ancla: '// Create and show a black full-screen overlay during rotation',
    lugar: 'antes',
    linea: `if (cameraXView == null) return; ${MARCA}`
  },
  {
    ancla: 'cameraXView.forceAspectRatioRecalculation(ar, null, null, () -> {',
    lugar: 'dentro',
    linea: 'if (cameraXView == null) { if (rotationOverlay != null && rotationOverlay.getParent() != null) ' +
      `((ViewGroup) rotationOverlay.getParent()).removeView(rotationOverlay); rotationOverlay = null; return; } ${MARCA}`
  }
]

// -17-12-2026- El resguardo de CameraXView.java -ver la cabecera-. «previewContainer.post(() -> {» está varias veces en
// el archivo, así que el ancla es el comentario de arriba, que está una sola vez, y el lugar es «dentro de la
// siguiente»: la línea que sigue al ancla abre la función y el resguardo va como su primera línea.
export const RESGUARDOS_VISTA = [
  {
    ancla: '// Update grid overlay bounds after aspect ratio change',
    abre: 'previewContainer.post(() -> {',
    lugar: 'dentro de la siguiente',
    linea: `if (previewContainer == null) return; ${MARCA}`
  }
]

// -apertura, 22-12-2026- El resguardo de la capa de la página, en CameraPreview.java -ver la cabecera-. Va como primera
// cosa dentro del try de applyToBackVisualState, justo antes de que ponga el fondo del padre: si la capa, la
// transparencia y el fondo del padre ya son los que pondría, sale sin tocar nada. Va aparte de RESGUARDOS para que
// este commit se pueda sacar solo.
export const RESGUARDOS_CAPA = [
  {
    ancla: 'if (ToBackCompositorHelper.shouldTransparentizeWebViewParent() && webViewParent != null) {',
    lugar: 'antes',
    linea: 'if (webView.getLayerType() == ToBackCompositorHelper.resolveWebViewLayerType() ' +
      '&& webView.getAlpha() == ToBackCompositorHelper.resolveWebViewAlpha(originalWebViewAlpha != null ? originalWebViewAlpha : 1f) ' +
      '&& (webViewParent == null || !ToBackCompositorHelper.shouldTransparentizeWebViewParent() ' +
      '|| (webViewParent.getBackground() instanceof android.graphics.drawable.ColorDrawable ' +
      '&& ((android.graphics.drawable.ColorDrawable) webViewParent.getBackground()).getColor() == ToBackCompositorHelper.resolveWebViewBackgroundColor()))) ' +
      `return; ${MARCA}`
  }
]

// -subtítulos y color, 24-12-2026, parte 1- El cero verdadero del video, en CameraXView.java -ver la cabecera-. Las
// tres van «antes» de su ancla, con su misma sangría: el campo junto al de la grabación en curso, la vuelta a
// Long.MAX_VALUE en startRecordVideo justo antes de armar el oyente, y la cuenta como primera cosa del oyente.
// La hora es System.currentTimeMillis(), el mismo reloj que Date.now() en la página.
export const CAMPO_CERO = 'sigoCeroDelVideoEpochMs'
export const CAMPO_PRIMER_CUADRO = 'mFirstRecordingVideoDataTimeUs'
export const CERO_DEL_VIDEO = [
  {
    ancla: 'private Recording currentRecording;',
    lugar: 'antes',
    linea: `public static volatile long ${CAMPO_CERO} = Long.MAX_VALUE; ${MARCA}`
  },
  {
    ancla: '// Create recording event listener',
    lugar: 'antes',
    linea: `${CAMPO_CERO} = Long.MAX_VALUE; ${MARCA}`
  },
  {
    ancla: 'if (videoRecordEvent instanceof VideoRecordEvent.Start) {',
    lugar: 'antes',
    // Antes -hasta la medida en el g86, el mismo 24-12-2026-: sin el try, solo la cuenta de Status.
    linea: 'if (videoRecordEvent instanceof VideoRecordEvent.Status) { ' +
      'long sigoNs = videoRecordEvent.getRecordingStats().getRecordedDurationNanos(); ' +
      'if (sigoNs > 0) { long sigoCero = System.currentTimeMillis() - sigoNs / 1000000L; ' +
      `try { java.lang.reflect.Field sigoCampo = Recorder.class.getDeclaredField("${CAMPO_PRIMER_CUADRO}"); sigoCampo.setAccessible(true); ` +
      'long sigoPrimero = System.currentTimeMillis() - (android.os.SystemClock.uptimeMillis() - sigoCampo.getLong(videoCapture.getOutput()) / 1000L); ' +
      'if (sigoPrimero <= sigoCero && sigoCero - sigoPrimero <= 3000L) sigoCero = sigoPrimero; } ' +
      'catch (Exception sigoError) { Log.w(TAG, "Sigo: sin la hora del primer cuadro, queda la de Status", sigoError); } ' +
      `if (sigoCero < ${CAMPO_CERO}) ${CAMPO_CERO} = sigoCero; } } ${MARCA}`
  }
]

// Pura, igual que parchar(): devuelve CameraPreview.java con los tres resguardos puestos, o tal cual si ya estaban.
// Trabaja por líneas y conserva el fin de línea del archivo: con CRLF, la línea nueva también lleva su \r.
// -17-12-2026- con resguardos y nombre: también pone RESGUARDOS_VISTA en CameraXView.java. Antes:
// export function parcharPreview(texto) {
export function parcharPreview(texto, resguardos = RESGUARDOS, nombre = 'CameraPreview.java') {
  const lineas = texto.split('\n')
  const crlf = texto.includes('\r\n')
  const sinCr = (l) => l.endsWith('\r') ? l.slice(0, -1) : l
  // Primero se revisan todas las anclas: si una falla, no se toca nada.
  const posiciones = resguardos.map((r) => {
    const donde = []
    lineas.forEach((l, i) => { if (sinCr(l).trim() === r.ancla) donde.push(i) })
    if (donde.length !== 1) {
      throw new Error(`${nombre}: esperaba una vez «${r.ancla}» y está ${donde.length}. ` +
        '¿Cambió la versión de @capgo/camera-preview? La cámara quedaría sin el resguardo -scripts/parcharCamara.mjs-.')
    }
    // -17-12-2026- «dentro de la siguiente»: la línea que sigue al ancla tiene que abrir la función. Antes: no existía
    if (r.lugar === 'dentro de la siguiente' && sinCr(lineas[donde[0] + 1] ?? '').trim() !== r.abre) {
      throw new Error(`${nombre}: después de «${r.ancla}» esperaba «${r.abre}». ` +
        '¿Cambió la versión de @capgo/camera-preview? La cámara quedaría sin el resguardo -scripts/parcharCamara.mjs-.')
    }
    return r.lugar === 'dentro de la siguiente' ? donde[0] + 1 : donde[0]
  })
  const nuevas = []
  resguardos.forEach((r, k) => {
    // -17-12-2026- «dentro de la siguiente» se pone igual que «dentro», sobre la línea que abre. Antes: sin esta línea
    const dentro = r.lugar === 'dentro' || r.lugar === 'dentro de la siguiente'
    const i = posiciones[k]
    const sangria = sinCr(lineas[i]).match(/^[ \t]*/)[0]
    const vecina = dentro ? lineas[i + 1] : lineas[i - 1]
    if (vecina !== undefined && sinCr(vecina).trim() === r.linea) return
    const veces = lineas.filter((l) => sinCr(l).trim() === r.linea).length
    if (veces > 0) {
      throw new Error(`${nombre}: el resguardo de «${r.ancla}» está fuera de lugar -scripts/parcharCamara.mjs-.`)
    }
    nuevas.push({
      despuesDe: dentro ? i : i - 1,
      texto: (dentro ? sangria + '    ' : sangria) + r.linea + (crlf ? '\r' : '')
    })
  })
  if (nuevas.length === 0) return { texto, cambio: false }
  // De abajo hacia arriba, para que las posiciones sigan valiendo.
  nuevas.sort((a, b) => b.despuesDe - a.despuesDe).forEach((n) => lineas.splice(n.despuesDe + 1, 0, n.texto))
  return { texto: lineas.join('\n'), cambio: true }
}

// Antes -hasta el 21-11-2026-: parchaba solo CameraXView.java.
// export function parcharCamara() {
//   const original = fs.readFileSync(ARCHIVO, 'utf8')
//   const { texto, cambio } = parchar(original)
//   if (cambio) fs.writeFileSync(ARCHIVO, texto)
//   console.log(cambio
//     ? 'Cámara: la grabación queda a 12 Mbps -CameraXView.java del plugin, parchado-'
//     : 'Cámara: CameraXView.java ya graba a 12 Mbps')
// }
// Razón: ahora también pone los resguardos de CameraPreview.java. Los dos archivos se revisan antes de escribir
// ninguno: si un ancla falla, el armado para sin dejar el plugin a medio parchar.
export function parcharCamara() {
  const original = fs.readFileSync(ARCHIVO, 'utf8')
  // -17-12-2026- el bitrate y después el resguardo del cambio de proporción, en el mismo archivo. Antes:
  // const { texto, cambio } = parchar(original)
  const bitrate = parchar(original)
  const vista = parcharPreview(bitrate.texto, RESGUARDOS_VISTA, 'CameraXView.java')
  // -subtítulos y color, 24-12-2026- Y el cero verdadero del video, en el mismo archivo. Antes:
  // const texto = vista.texto
  // const cambio = bitrate.cambio || vista.cambio
  const ceroVideo = parcharPreview(vista.texto, CERO_DEL_VIDEO, 'CameraXView.java')
  const texto = ceroVideo.texto
  const cambio = bitrate.cambio || vista.cambio || ceroVideo.cambio
  const originalPreview = fs.readFileSync(ARCHIVO_PREVIEW, 'utf8')
  // -apertura, 22-12-2026- Los tres resguardos y después el de la capa de la página, en el mismo archivo. Antes:
  // const preview = parcharPreview(originalPreview)
  const tres = parcharPreview(originalPreview)
  const capa = parcharPreview(tres.texto, RESGUARDOS_CAPA, 'CameraPreview.java')
  const preview = { texto: capa.texto, cambio: tres.cambio || capa.cambio }
  if (cambio) fs.writeFileSync(ARCHIVO, texto)
  if (preview.cambio) fs.writeFileSync(ARCHIVO_PREVIEW, preview.texto)
  // -17-12-2026- el aviso del bitrate mira solo el bitrate. Antes: console.log(cambio
  console.log(bitrate.cambio
    ? 'Cámara: la grabación queda a 12 Mbps -CameraXView.java del plugin, parchado-'
    : 'Cámara: CameraXView.java ya graba a 12 Mbps')
  console.log(vista.cambio
    ? 'Cámara: CameraXView.java queda con el resguardo del cambio de proporción -parchado-'
    : 'Cámara: CameraXView.java ya tiene el resguardo del cambio de proporción')
  console.log(ceroVideo.cambio
    ? 'Cámara: CameraXView.java queda midiendo el cero verdadero del video -parchado-'
    : 'Cámara: CameraXView.java ya mide el cero verdadero del video')
  // -apertura, 22-12-2026- Antes: console.log(preview.cambio
  console.log(tres.cambio
    ? 'Cámara: CameraPreview.java queda con los tres resguardos de cámara apagada -parchado-'
    : 'Cámara: CameraPreview.java ya tiene los tres resguardos')
  console.log(capa.cambio
    ? 'Cámara: CameraPreview.java ya no vuelve a poner detrás la página si ya está -parchado-'
    : 'Cámara: CameraPreview.java ya tiene el resguardo de la capa de la página')
}

// Suelto también: node scripts/parcharCamara.mjs
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) parcharCamara()
