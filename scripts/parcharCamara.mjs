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
// LICENCIA: el plugin es MPL-2.0. Un archivo suyo modificado que viaja dentro del APK obliga a ofrecer el
// código fuente de ese archivo. Los archivos modificados son CameraXView.java y CameraPreview.java, y el cambio
// entero es la LINEA de abajo -CameraXView.java- y las tres líneas de RESGUARDOS -CameraPreview.java-.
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

// Pura, igual que parchar(): devuelve CameraPreview.java con los tres resguardos puestos, o tal cual si ya estaban.
// Trabaja por líneas y conserva el fin de línea del archivo: con CRLF, la línea nueva también lleva su \r.
export function parcharPreview(texto) {
  const lineas = texto.split('\n')
  const crlf = texto.includes('\r\n')
  const sinCr = (l) => l.endsWith('\r') ? l.slice(0, -1) : l
  // Primero se revisan todas las anclas: si una falla, no se toca nada.
  const posiciones = RESGUARDOS.map((r) => {
    const donde = []
    lineas.forEach((l, i) => { if (sinCr(l).trim() === r.ancla) donde.push(i) })
    if (donde.length !== 1) {
      throw new Error(`CameraPreview.java: esperaba una vez «${r.ancla}» y está ${donde.length}. ` +
        '¿Cambió la versión de @capgo/camera-preview? La cámara quedaría sin el resguardo -scripts/parcharCamara.mjs-.')
    }
    return donde[0]
  })
  const nuevas = []
  RESGUARDOS.forEach((r, k) => {
    const i = posiciones[k]
    const sangria = sinCr(lineas[i]).match(/^[ \t]*/)[0]
    const vecina = r.lugar === 'dentro' ? lineas[i + 1] : lineas[i - 1]
    if (vecina !== undefined && sinCr(vecina).trim() === r.linea) return
    const veces = lineas.filter((l) => sinCr(l).trim() === r.linea).length
    if (veces > 0) {
      throw new Error(`CameraPreview.java: el resguardo de «${r.ancla}» está fuera de lugar -scripts/parcharCamara.mjs-.`)
    }
    nuevas.push({
      despuesDe: r.lugar === 'dentro' ? i : i - 1,
      texto: (r.lugar === 'dentro' ? sangria + '    ' : sangria) + r.linea + (crlf ? '\r' : '')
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
  const { texto, cambio } = parchar(original)
  const originalPreview = fs.readFileSync(ARCHIVO_PREVIEW, 'utf8')
  const preview = parcharPreview(originalPreview)
  if (cambio) fs.writeFileSync(ARCHIVO, texto)
  if (preview.cambio) fs.writeFileSync(ARCHIVO_PREVIEW, preview.texto)
  console.log(cambio
    ? 'Cámara: la grabación queda a 12 Mbps -CameraXView.java del plugin, parchado-'
    : 'Cámara: CameraXView.java ya graba a 12 Mbps')
  console.log(preview.cambio
    ? 'Cámara: CameraPreview.java queda con los tres resguardos de cámara apagada -parchado-'
    : 'Cámara: CameraPreview.java ya tiene los tres resguardos')
}

// Suelto también: node scripts/parcharCamara.mjs
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) parcharCamara()
