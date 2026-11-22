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
