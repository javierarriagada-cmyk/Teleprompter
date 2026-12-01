// LAS PARTES DE npm run play QUE SE PUEDEN PROBAR SIN ARMAR NADA -armado-seguro, 01-12-2026-.
//
// scripts/play.mjs corre entero al importarlo: busca Java 21, arma la web, compila el AAB. Por eso lo que
// decide OK o FALLA vive aquí, como scripts/revisarR8.mjs: funciones puras que reciben datos y devuelven
// el resultado, y que src/pruebas/armadoSeguro.test.ts puede llamar sin Java, sin SDK y sin AAB.

// EL NÚMERO DE VERSIÓN, CON LA MISMA REGLA QUE GRADLE -android/app/build.gradle, numeroDeVersion()-:
// SIGO_VERSION_CODE si es un entero y, si no, la cantidad de commits -git rev-list --count HEAD-; si git
// falla, 1. play.mjs lo necesita antes de bundletool -que es quien lee el versionCode del AAB, más abajo
// en play.mjs- para nombrar la carpeta de evidencia de la revisión del contenido. contarCommits es una
// función que devuelve el texto de git o lanza un error.
export function numeroDeVersion(env, contarCommits) {
  const forzado = env.SIGO_VERSION_CODE
  if (forzado != null && /^-?\d+$/.test(forzado.trim())) return Number(forzado.trim())
  try {
    const salida = String(contarCommits()).trim()
    return /^\d+$/.test(salida) ? Number(salida) : 1
  } catch {
    return 1
  }
}

// Las últimas líneas de una salida larga. revisarContenidoPlay.mjs imprime el informe de 16 KB y el JSON
// entero del contenido: en una FALLA basta con el final, que es donde queda lo que falló o el error.
export function finalDeSalida(texto, lineas = 15) {
  const todas = String(texto || '').replace(/\r\n/g, '\n').trimEnd().split('\n')
  return todas.slice(-lineas).join('\n')
}

// LA REVISIÓN DEL CONTENIDO DEL AAB, COMO RESULTADO -docs/play/ANTES-DE-SUBIR.txt, paso A3-. Recibe lo que
// devuelve spawnSync al correr scripts/revisarContenidoPlay.mjs y la carpeta de evidencia. OK solo si
// terminó con código 0; cualquier otro código, una señal -status null- o un error al lanzarlo es FALLA,
// con el final de su salida para ver qué falló sin abrir la carpeta.
export function resultadoContenido(r, carpeta) {
  if (r && r.status === 0) {
    return { ok: true, texto: `contenido del AAB: paneles, registro del motor, service worker, guardando-toma, audio de diagnóstico y 16 KB de cada .so en OK -evidencia en ${carpeta}-` }
  }
  const motivo = r && r.error ? r.error.message : r && r.status != null ? `salió con código ${r.status}` : `se cortó${r && r.signal ? ` -${r.signal}-` : ''}`
  const salida = finalDeSalida(((r && r.stdout) || '') + ((r && r.stderr) || ''))
  return { ok: false, texto: `contenido del AAB: revisarContenidoPlay.mjs ${motivo} -evidencia en ${carpeta}-${salida ? '\n' + salida : ''}` }
}
