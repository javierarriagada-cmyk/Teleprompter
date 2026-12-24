import { test } from 'node:test'
import assert from 'node:assert/strict'
// Antes -hasta el 21-11-2026-: import { parchar } from '../parcharCamara.mjs'
// Razón: también se prueban los resguardos de CameraPreview.java.
import { parchar, parcharPreview, RESGUARDOS } from '../parcharCamara.mjs'

const ancla = '    Recorder recorder = recorderBuilder.build();'
const parche = (n) => `    recorderBuilder.setTargetVideoEncodingBitRate(${n}); // Sigo: scripts/parcharCamara.mjs`

test('migra el parche anterior sin dejar dos órdenes y conserva los saltos de Windows', () => {
  const original = [parche(14_000_000), ancla, ''].join('\r\n')
  const resultado = parchar(original)
  assert.equal(resultado.cambio, true)
  assert.equal(resultado.texto, [parche(12_000_000), ancla, ''].join('\r\n'))
  assert.deepEqual(parchar(resultado.texto), { texto: resultado.texto, cambio: false })
})

test('aplica el parche también a una instalación limpia del plugin', () => {
  assert.equal(parchar(ancla).texto, `${parche(12_000_000)}\n${ancla}`)
})

test('detiene el parche si el plugin cambió o ya tiene órdenes duplicadas', () => {
  assert.throws(() => parchar('otra forma de armar Recorder'), /esperaba una vez/)
  assert.throws(() => parchar([parche(14_000_000), parche(12_000_000), ancla].join('\n')), /hay 2 parches/)
})

// -21-11-2026, orden «Resguardo de la cámara»- CameraPreview.java: los tres resguardos de cámara apagada. El texto de
// prueba copia las tres anclas de la 8.11.4 con su sangría, entre líneas de relleno.
const MARCA = '// Sigo: scripts/parcharCamara.mjs'
const preview = (fin = '\n') => [
  '    public void setPreviewSize(PluginCall call) {',
  '        cameraXView.setPreviewSize(x, y, width, height, () -> {',
  '            int[] bounds = cameraXView.getCurrentPreviewBounds();',
  '        });',
  '            .runOnUiThread(() -> {',
  '                // Create and show a black full-screen overlay during rotation',
  '                ViewGroup rootView = null;',
  '                cameraXView.forceAspectRatioRecalculation(ar, null, null, () -> {',
  '                    int[] bounds = cameraXView.getCurrentPreviewBounds();',
  '                });',
  ''
].join(fin)
const lineasMarcadas = (t) => t.split('\n').filter((l) => l.includes(MARCA))

test('CameraPreview.java: los tres resguardos quedan puestos una vez cada uno, en su lugar', () => {
  const { texto, cambio } = parcharPreview(preview())
  assert.equal(cambio, true)
  assert.equal(lineasMarcadas(texto).length, 3)
  for (const r of RESGUARDOS) assert.equal(texto.split(r.linea).length - 1, 1, r.ancla)
  const l = texto.split('\n')
  assert.equal(l[2], `            if (cameraXView == null) { call.reject("Camera is not running"); return; } ${MARCA}`)
  assert.equal(l[6], `                if (cameraXView == null) return; ${MARCA}`)
  assert.equal(l[7], '                // Create and show a black full-screen overlay during rotation')
  assert.match(l[10], /^ {20}if \(cameraXView == null\) \{ if \(rotationOverlay != null && rotationOverlay\.getParent\(\) != null\) \(\(ViewGroup\) rotationOverlay\.getParent\(\)\)\.removeView\(rotationOverlay\); rotationOverlay = null; return; \} \/\/ Sigo: scripts\/parcharCamara\.mjs$/)
  assert.equal(texto.includes('\r'), false)
})

test('CameraPreview.java: correrlo dos veces no cambia nada', () => {
  const una = parcharPreview(preview()).texto
  assert.deepEqual(parcharPreview(una), { texto: una, cambio: false })
})

test('CameraPreview.java: falla si un ancla falta o está repetida, y nombra el ancla y el archivo', () => {
  for (const r of RESGUARDOS) {
    const sin = preview().split('\n').filter((l) => l.trim() !== r.ancla).join('\n')
    assert.throws(() => parcharPreview(sin), (e) => e.message.startsWith('CameraPreview.java:') && e.message.includes(`«${r.ancla}» y está 0`))
    const doble = preview().split('\n').flatMap((l) => l.trim() === r.ancla ? [l, l] : [l]).join('\n')
    assert.throws(() => parcharPreview(doble), (e) => e.message.startsWith('CameraPreview.java:') && e.message.includes(`«${r.ancla}» y está 2`))
  }
})

test('CameraPreview.java: conserva los fines de línea CRLF', () => {
  const { texto } = parcharPreview(preview('\r\n'))
  assert.equal(lineasMarcadas(texto).length, 3)
  assert.equal(texto.split('\n').every((l, i, todas) => i === todas.length - 1 || l.endsWith('\r')), true)
  assert.equal(texto.replace(/\r\n/g, '\n'), parcharPreview(preview()).texto)
  assert.deepEqual(parcharPreview(texto), { texto, cambio: false })
})

// -17-12-2026- CameraXView.java: el resguardo del cambio de proporción -NPE de la 858 en CameraXView.java:4943-. El
// texto copia el ancla de la 8.11.4 con su sangría, y otra «previewContainer.post(() -> {» que no se toca.
import { RESGUARDOS_VISTA } from '../parcharCamara.mjs'
const vista = (fin = '\n') => [
  '            previewContainer.post(() -> {',
  '                updateGridOverlayBounds();',
  '            });',
  '                // Update grid overlay bounds after aspect ratio change',
  '                previewContainer.post(() -> {',
  '                    Log.d(',
  '                        TAG,',
  ''
].join(fin)

test('CameraXView.java: el resguardo queda como primera línea de la función que sigue al ancla, y solo ahí', () => {
  const { texto, cambio } = parcharPreview(vista(), RESGUARDOS_VISTA, 'CameraXView.java')
  assert.equal(cambio, true)
  const l = texto.split('\n')
  assert.equal(l[5], `                    if (previewContainer == null) return; ${MARCA}`)
  assert.equal(l[6], '                    Log.d(')
  assert.equal(lineasMarcadas(texto).length, 1)
  assert.deepEqual(parcharPreview(texto, RESGUARDOS_VISTA, 'CameraXView.java'), { texto, cambio: false })
  assert.equal(parcharPreview(vista('\r\n'), RESGUARDOS_VISTA, 'CameraXView.java').texto.replace(/\r\n/g, '\n'), texto)
})

test('CameraXView.java: falla si falta el ancla o si la línea siguiente ya no abre la función', () => {
  const sin = vista().split('\n').filter((l) => !l.includes('aspect ratio change')).join('\n')
  assert.throws(() => parcharPreview(sin, RESGUARDOS_VISTA, 'CameraXView.java'), /^Error: CameraXView\.java: esperaba una vez/)
  const otra = vista().replace('                previewContainer.post(() -> {\n                    Log', '                otraCosa();\n                    Log')
  assert.throws(() => parcharPreview(otra, RESGUARDOS_VISTA, 'CameraXView.java'), /después de «\/\/ Update grid overlay bounds after aspect ratio change» esperaba/)
})

// -apertura, 22-12-2026, 5b- CameraPreview.java: el resguardo de la capa de la página, justo antes de que
// applyToBackVisualState ponga el fondo del padre. El texto copia el ancla de la 8.11.4 con su sangría.
import { RESGUARDOS_CAPA } from '../parcharCamara.mjs'
const capa = (fin = '\n') => [
  '        Runnable apply = () -> {',
  '            try {',
  '                if (!toBackVisualStateActive || visualStateOwner == null || cameraXView != visualStateOwner) {',
  '                    return;',
  '                }',
  '                if (ToBackCompositorHelper.shouldTransparentizeWebViewParent() && webViewParent != null) {',
  '                    webViewParent.setBackgroundColor(ToBackCompositorHelper.resolveWebViewBackgroundColor());',
  '                }',
  '                webView.setLayerType(ToBackCompositorHelper.resolveWebViewLayerType(), null);',
  ''
].join(fin)

test('CameraPreview.java: el resguardo de la capa va justo antes del fondo del padre, decide por el estado real y no por toBackVisualStateActive', () => {
  const { texto, cambio } = parcharPreview(capa(), RESGUARDOS_CAPA, 'CameraPreview.java')
  assert.equal(cambio, true)
  const l = texto.split('\n')
  assert.equal(l[5], `                ${RESGUARDOS_CAPA[0].linea}`)
  assert.equal(l[6], '                if (ToBackCompositorHelper.shouldTransparentizeWebViewParent() && webViewParent != null) {')
  const linea = RESGUARDOS_CAPA[0].linea
  assert.match(linea, /webView\.getLayerType\(\) == ToBackCompositorHelper\.resolveWebViewLayerType\(\)/)
  assert.match(linea, /webViewParent\.getBackground\(\)/)
  assert.doesNotMatch(linea, /toBackVisualStateActive/)
  assert.ok(linea.endsWith(`return; ${MARCA}`))
  assert.deepEqual(parcharPreview(texto, RESGUARDOS_CAPA, 'CameraPreview.java'), { texto, cambio: false })
  assert.equal(parcharPreview(capa('\r\n'), RESGUARDOS_CAPA, 'CameraPreview.java').texto.replace(/\r\n/g, '\n'), texto)
})

test('CameraPreview.java: el resguardo de la capa falla si su ancla falta o está repetida', () => {
  const ancla = RESGUARDOS_CAPA[0].ancla
  const sin = capa().split('\n').filter((l) => l.trim() !== ancla).join('\n')
  assert.throws(() => parcharPreview(sin, RESGUARDOS_CAPA, 'CameraPreview.java'), /esperaba una vez .* y está 0/)
  const doble = capa().split('\n').flatMap((l) => l.trim() === ancla ? [l, l] : [l]).join('\n')
  assert.throws(() => parcharPreview(doble, RESGUARDOS_CAPA, 'CameraPreview.java'), /y está 2/)
})

test('la cabecera de licencia nombra el resguardo de la capa entre los cambios al plugin MPL-2.0', async () => {
  const fs = await import('node:fs')
  const cabecera = fs.readFileSync(new URL('../parcharCamara.mjs', import.meta.url), 'utf8').split('import fs')[0]
  const licencia = cabecera.slice(cabecera.indexOf('LICENCIA: el plugin es MPL-2.0'))
  assert.match(licencia.split('// Antes')[0], /la de RESGUARDOS_CAPA -CameraPreview\.java-/)
})

// -subtítulos y color, 24-12-2026, parte 1- CameraXView.java: el cero verdadero del video. El texto copia las tres
// anclas de la 8.11.4 con su sangría, entre líneas de relleno.
import { CERO_DEL_VIDEO, CAMPO_CERO } from '../parcharCamara.mjs'
const grabacion = (fin = '\n') => [
  '    private VideoCapture<Recorder> videoCapture;',
  '    private Recording currentRecording;',
  '    private File currentVideoFile;',
  '        FileOutputOptions outputOptions = outputOptionsBuilder.build();',
  '',
  '        // Create recording event listener',
  '        androidx.core.util.Consumer<VideoRecordEvent> videoRecordEventListener = (videoRecordEvent) -> {',
  '            if (videoRecordEvent instanceof VideoRecordEvent.Start) {',
  '                Log.d(TAG, "Video recording started");',
  ''
].join(fin)

test('CameraXView.java: el cero del video queda en sus tres lugares, una vez cada uno', () => {
  const { texto, cambio } = parcharPreview(grabacion(), CERO_DEL_VIDEO, 'CameraXView.java')
  assert.equal(cambio, true)
  const l = texto.split('\n')
  assert.equal(l[1], `    public static volatile long ${CAMPO_CERO} = Long.MAX_VALUE; ${MARCA}`)
  assert.equal(l[2], '    private Recording currentRecording;')
  assert.equal(l[6], `        ${CAMPO_CERO} = Long.MAX_VALUE; ${MARCA}`)
  assert.equal(l[7], '        // Create recording event listener')
  // La hora del primer cuadro manda y la cuenta de Status queda de respaldo. Antes: una sola expresión con la cuenta.
  assert.match(l[9], /getDeclaredField\("mFirstRecordingVideoDataTimeUs"\)/)
  assert.match(l[9], /if \(sigoPrimero <= sigoCero && sigoCero - sigoPrimero <= 3000L\) sigoCero = sigoPrimero; \} catch \(Exception/)
  assert.match(l[9], /^ {12}if \(videoRecordEvent instanceof VideoRecordEvent\.Status\) \{ long sigoNs = videoRecordEvent\.getRecordingStats\(\)\.getRecordedDurationNanos\(\); if \(sigoNs > 0\) \{ long sigoCero = System\.currentTimeMillis\(\) - sigoNs \/ 1000000L; try \{ .* \} if \(sigoCero < sigoCeroDelVideoEpochMs\) sigoCeroDelVideoEpochMs = sigoCero; \} \} \/\/ Sigo: scripts\/parcharCamara\.mjs$/)
  assert.equal(l[10], '            if (videoRecordEvent instanceof VideoRecordEvent.Start) {')
  assert.equal(lineasMarcadas(texto).length, 3)
})

test('CameraXView.java: el cero del video es idempotente y conserva CRLF', () => {
  const una = parcharPreview(grabacion(), CERO_DEL_VIDEO, 'CameraXView.java').texto
  assert.deepEqual(parcharPreview(una, CERO_DEL_VIDEO, 'CameraXView.java'), { texto: una, cambio: false })
  const crlf = parcharPreview(grabacion('\r\n'), CERO_DEL_VIDEO, 'CameraXView.java').texto
  assert.equal(crlf.replace(/\r\n/g, '\n'), una)
  assert.deepEqual(parcharPreview(crlf, CERO_DEL_VIDEO, 'CameraXView.java'), { texto: crlf, cambio: false })
})

test('CameraXView.java: el cero del video falla si un ancla cambia, falta o está repetida, sin tocar nada', () => {
  for (const r of CERO_DEL_VIDEO) {
    const cambiada = grabacion().split('\n').map((l) => l.trim() === r.ancla ? l + ' // otra versión' : l).join('\n')
    assert.throws(() => parcharPreview(cambiada, CERO_DEL_VIDEO, 'CameraXView.java'), (e) => e.message.startsWith('CameraXView.java:') && e.message.includes(`«${r.ancla}» y está 0`))
    const doble = grabacion().split('\n').flatMap((l) => l.trim() === r.ancla ? [l, l] : [l]).join('\n')
    assert.throws(() => parcharPreview(doble, CERO_DEL_VIDEO, 'CameraXView.java'), (e) => e.message.includes(`«${r.ancla}» y está 2`))
  }
})

test('la cabecera de licencia nombra las líneas del cero del video entre los cambios al plugin MPL-2.0', async () => {
  const fs = await import('node:fs')
  const cabecera = fs.readFileSync(new URL('../parcharCamara.mjs', import.meta.url), 'utf8').split('import fs')[0]
  const licencia = cabecera.slice(cabecera.indexOf('LICENCIA: el plugin es MPL-2.0'))
  assert.match(licencia.split('// Antes')[0], /las tres de CERO_DEL_VIDEO -CameraXView\.java-/)
})
