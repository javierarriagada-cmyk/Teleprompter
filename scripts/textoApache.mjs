// EL TEXTO GENERAL DE APACHE 2.0 Y EL COPYRIGHT DE CADA PAQUETE -armado-seguro, 01-12-2026-.
//
// public/licencias.json guarda el texto de Apache 2.0 una sola vez -«apache»- y la pantalla de licencias lo
// muestra para cada componente Apache -src/components/PantallaLicencias.tsx-. Ese texto general sale
// siempre de scripts/textos/apache-2.0.txt: la copia oficial, tal cual, bajada de
// https://www.apache.org/licenses/LICENSE-2.0.txt el 01-12-2026 -11358 bytes, SHA-256
// cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30-. Su apéndice dice «Copyright [yyyy]
// [name of copyright owner]»: es el molde para quien la aplica, no un autor.
// Antes: scripts/licencias.mjs tomaba el texto del primer paquete que traía los términos completos, y desde
// #186 ese era el de @capacitor-firebase/analytics, con «Copyright 2022 Robin Genz» como si fuera el de
// todas las bibliotecas Apache de la app.
//
// El copyright propio de cada paquete no se pierde: licencias.mjs lo pone en la nota de su entrada -que la
// pantalla muestra sobre el texto-, con copyrightDe().
//
// Son funciones puras, aparte de licencias.mjs, porque licencias.mjs corre entero al importarlo -npm ls,
// los POM- y las pruebas -src/pruebas/armadoSeguro.test.ts- necesitan llamarlas solas.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const URL_APACHE = 'https://www.apache.org/licenses/LICENSE-2.0.txt'
export const RUTA_APACHE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'textos', 'apache-2.0.txt')

// Git en Windows puede dejar el archivo con \r\n al hacer checkout -autocrlf-: se normaliza a \n para que
// public/licencias.json salga igual en el PC de Javier y en Linux, como docs/licencias en licencias.mjs.
export const normalizar = (texto) => String(texto || '').replace(/\r\n/g, '\n')

export function leerTextoApache(ruta = RUTA_APACHE) {
  return normalizar(fs.readFileSync(ruta, 'utf8'))
}

// Las líneas de copyright de verdad de un archivo de licencia: las que empiezan con «Copyright» o «©»,
// sin el molde del apéndice de Apache -«[yyyy]», «{yyyy}», «name of copyright owner»-. Las del cuerpo de
// la licencia -«copyright notice that is included…»- van en minúscula y no cuentan.
export function copyrightDe(texto) {
  const lineas = normalizar(texto).split('\n').map((l) => l.trim())
  const vistas = new Set()
  for (const l of lineas) {
    if (!/^(Copyright|©)\s/.test(l)) continue
    if (/\[yyyy\]|\{yyyy\}|name of copyright owner/i.test(l)) continue
    vistas.add(l)
  }
  return [...vistas]
}

// La nota de un componente con el copyright de su archivo de licencia, si es Apache -decisión de Javier,
// 01-12-2026-. x es la entrada que arma licencias.mjs: { licencia, texto, nota }. Lo que no es Apache, o
// no trae copyright de verdad, queda con su nota tal cual.
export function notaApache(x) {
  const copyright = x.licencia === 'Apache-2.0' ? copyrightDe(x.texto) : []
  if (!copyright.length) return x.nota || ''
  return [x.nota, `Su archivo de licencia dice: ${copyright.join(' / ')}`].filter(Boolean).join(' ')
}

// Compara el archivo guardado con el de apache.org. Nunca falla: si no hay red o el sitio no responde,
// devuelve 'sin red'; si el texto cambió, 'distinto', y licencias.mjs lo avisa sin cortar nada -un cambio
// en apache.org no puede frenar un armado-. bajar es una función que devuelve el texto o lanza un error.
export async function compararConOficial(guardado, bajar) {
  let oficial
  try {
    oficial = await bajar()
  } catch {
    return 'sin red'
  }
  if (oficial == null) return 'sin red'
  return normalizar(oficial) === normalizar(guardado) ? 'igual' : 'distinto'
}

export async function bajarOficial() {
  const r = await fetch(URL_APACHE, { signal: AbortSignal.timeout(15000) })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.text()
}
