import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { describe, expect, test } from 'vitest'

// ARMADO SEGURO PARA LA 1.4 -01-12-2026-. npm run play corre ahora la revisión del contenido del AAB
// -scripts/revisarContenidoPlay.mjs- y la anota OK o FALLA. play.mjs corre entero al importarlo, así que
// lo que decide vive en scripts/comprobacionesPlay.mjs, que estas pruebas llaman sin Java ni AAB.

const RAIZ = path.resolve(__dirname, '..', '..')
// La ruta va en una variable para que TypeScript no pida tipos de un .mjs de scripts/ -tarea85-r8.test.ts-.
const RUTA_COMPROBACIONES = path.join(RAIZ, 'scripts', 'comprobacionesPlay.mjs')
type Resultado = { ok: boolean; texto: string }
type Comprobaciones = {
  numeroDeVersion: (env: Record<string, string | undefined>, contarCommits: () => string) => number
  resultadoContenido: (r: { status: number | null; stdout?: string; stderr?: string; signal?: string | null; error?: Error }, carpeta: string) => Resultado
  finalDeSalida: (texto: string, lineas?: number) => string
}
const cargar = async (): Promise<Comprobaciones> => (await import(/* @vite-ignore */ RUTA_COMPROBACIONES)) as Comprobaciones

// Un ZIP mínimo, sin comprimir -método 0-: lo que revisarContenidoPlay.mjs sabe leer de un .aab.
function zip(archivos: Record<string, string | Buffer>): Buffer {
  const locales: Buffer[] = []
  const centrales: Buffer[] = []
  let offset = 0
  for (const [nombre, contenido] of Object.entries(archivos)) {
    const datos = Buffer.isBuffer(contenido) ? contenido : Buffer.from(contenido, 'utf8')
    const n = Buffer.from(nombre, 'utf8')
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(n.length, 26)
    local.writeUInt32LE(datos.length, 18); local.writeUInt32LE(datos.length, 22)
    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(0, 10)
    central.writeUInt32LE(datos.length, 20); central.writeUInt32LE(datos.length, 24)
    central.writeUInt16LE(n.length, 28); central.writeUInt32LE(offset, 42)
    locales.push(local, n, datos)
    centrales.push(central, n)
    offset += 30 + n.length + datos.length
  }
  const dir = Buffer.concat(centrales)
  const fin = Buffer.alloc(22)
  fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(Object.keys(archivos).length, 8)
  fin.writeUInt16LE(Object.keys(archivos).length, 10); fin.writeUInt32LE(dir.length, 12); fin.writeUInt32LE(offset, 16)
  return Buffer.concat([...locales, dir, fin])
}

// Una .so ELF64 mínima con un LOAD alineado a 16 KB y sin RELRO: lo que elf16k.mjs da por buena.
// BigInt(...) y no 64n: el tsconfig apunta a menos de ES2020 y npx tsc no acepta los literales.
function so16k(): Buffer {
  const b = Buffer.alloc(64 + 56)
  b.writeUInt32BE(0x7f454c46, 0); b[4] = 2
  b.writeBigUInt64LE(BigInt(64), 0x20); b.writeUInt16LE(56, 0x36); b.writeUInt16LE(1, 0x38)
  b.writeUInt32LE(1, 64); b.writeBigUInt64LE(BigInt(0x1000), 64 + 40); b.writeBigUInt64LE(BigInt(0x4000), 64 + 48)
  return b
}

function revisar(archivos: Record<string, string | Buffer>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'armado-seguro-'))
  const aab = path.join(dir, 'app-release.aab')
  fs.writeFileSync(aab, zip(archivos))
  const r = spawnSync(process.execPath, [path.join(RAIZ, 'scripts', 'revisarContenidoPlay.mjs'), aab, path.join(dir, 'evidencia')], { encoding: 'utf8' })
  fs.rmSync(dir, { recursive: true, force: true })
  return r
}

const JS_BIEN = 'const a=!1;x({guardarAudio:a});document.body.className="capa-guardando-toma"'

describe('armado seguro: la revisión del contenido en npm run play', () => {
  test('anota FALLA si revisarContenidoPlay sale con un código distinto de 0, con el final de su salida', async () => {
    const { resultadoContenido } = await cargar()
    const salida = Array.from({ length: 40 }, (_, i) => `línea ${i + 1}`).join('\n')
    const r = resultadoContenido({ status: 1, stdout: salida, stderr: 'Error: No hay JavaScript' }, 'evidencia')
    expect(r.ok).toBe(false)
    expect(r.texto).toContain('salió con código 1')
    expect(r.texto).toContain('No hay JavaScript')
    expect(r.texto).not.toContain('línea 20\n')
    expect(resultadoContenido({ status: 2, stdout: '' }, 'e').ok).toBe(false)
    // Cortado por una señal o sin poder lanzarlo: tampoco es OK.
    expect(resultadoContenido({ status: null, signal: 'SIGKILL' }, 'e').ok).toBe(false)
    expect(resultadoContenido({ status: null, error: new Error('spawn ENOENT') }, 'e').texto).toContain('spawn ENOENT')
  })

  test('anota OK solo con código 0', async () => {
    const { resultadoContenido } = await cargar()
    const r = resultadoContenido({ status: 0, stdout: '{}' }, '.herramientas/evidencia-play/900')
    expect(r.ok).toBe(true)
    expect(r.texto).toContain('.herramientas/evidencia-play/900')
  })

  test('la carpeta de evidencia usa la regla de Gradle: SIGO_VERSION_CODE y, si no, la cuenta de commits', async () => {
    const { numeroDeVersion } = await cargar()
    expect(numeroDeVersion({ SIGO_VERSION_CODE: ' 950 ' }, () => '900')).toBe(950)
    expect(numeroDeVersion({}, () => '900\n')).toBe(900)
    expect(numeroDeVersion({ SIGO_VERSION_CODE: 'abc' }, () => '900')).toBe(900)
    expect(numeroDeVersion({}, () => { throw new Error('sin git') })).toBe(1)
  })

  test('con el revisor de verdad: un AAB limpio da código 0 y uno con un panel de prueba, FALLA', async () => {
    const { resultadoContenido } = await cargar()
    const limpio = { 'base/assets/public/assets/index.js': JS_BIEN, 'base/lib/arm64-v8a/libprueba.so': so16k() }
    expect(revisar(limpio).status).toBe(0)
    const conPanel = { ...limpio, 'base/assets/public/assets/index.js': JS_BIEN + ';id="panel-corpus"' }
    const r = revisar(conPanel)
    expect(r.status).not.toBe(0)
    expect(resultadoContenido(r, 'e').ok).toBe(false)
    // Sin la contraprueba -guardando-toma- tampoco pasa: una carpeta vacía no puede dar OK.
    expect(revisar({ ...limpio, 'base/assets/public/assets/index.js': 'const a=!1;x({guardarAudio:a})' }).status).not.toBe(0)
  })

  test('play.mjs corre la revisión después de la de R8 y sobre el AAB recién armado, también con -- sinR8', () => {
    const play = fs.readFileSync(path.join(RAIZ, 'scripts', 'play.mjs'), 'utf8')
    const r8 = play.indexOf('const problemas = revisarR8(')
    const contenido = play.indexOf("'revisarContenidoPlay.mjs'), AAB, evidencia]")
    const bundletool = play.indexOf('if (await asegurarBundletool())')
    expect(r8).toBeGreaterThan(0)
    expect(contenido).toBeGreaterThan(r8)
    expect(bundletool).toBeGreaterThan(contenido)
    expect(play).toContain("path.join(HERRAMIENTAS, 'evidencia-play', String(versionCode))")
    // El bloque no está dentro del if de sinR8: corre en los dos casos.
    const bloque = play.slice(play.lastIndexOf('\n{\n', contenido), contenido)
    expect(bloque).not.toContain('sinR8')
  })
})

// EL TEXTO GENERAL DE APACHE -scripts/textoApache.mjs-. Desde #186 public/licencias.json mostraba como texto
// de Apache 2.0 de toda la app la copia de @capacitor-firebase/analytics, con «Copyright 2022 Robin Genz».
const RUTA_TEXTO_APACHE = path.join(RAIZ, 'scripts', 'textoApache.mjs')
type TextoApache = {
  RUTA_APACHE: string
  leerTextoApache: (ruta?: string) => string
  copyrightDe: (texto: string) => string[]
  notaApache: (x: { licencia: string; texto?: string; nota?: string }) => string
  compararConOficial: (guardado: string, bajar: () => Promise<string | null>) => Promise<'igual' | 'distinto' | 'sin red'>
}
const cargarApache = async (): Promise<TextoApache> => (await import(/* @vite-ignore */ RUTA_TEXTO_APACHE)) as TextoApache
// Un año de verdad después de «Copyright»: el apéndice oficial trae el molde «[yyyy]», que no es un autor.
const AUTOR = /Copyright\s+(\(c\)\s*|©\s*)?(19|20)\d{2}/i

describe('armado seguro: el texto general de Apache', () => {
  test('el texto general de licencias.json es el de scripts/textos/apache-2.0.txt y no nombra a ningún autor', async () => {
    const { RUTA_APACHE, leerTextoApache } = await cargarApache()
    expect(RUTA_APACHE).toBe(path.join(RAIZ, 'scripts', 'textos', 'apache-2.0.txt'))
    const guardado = fs.readFileSync(RUTA_APACHE, 'utf8').replace(/\r\n/g, '\n')
    expect(leerTextoApache()).toBe(guardado)
    const licencias = JSON.parse(fs.readFileSync(path.join(RAIZ, 'public', 'licencias.json'), 'utf8'))
    expect(licencias.apache).toBe(guardado)
    expect(guardado).toContain('TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION')
    expect(guardado).toContain('Copyright [yyyy] [name of copyright owner]')
    expect(guardado).not.toMatch(AUTOR)
    expect(guardado).not.toContain('Robin Genz')
  })

  test('el copyright de cada paquete Apache queda en la nota de su entrada', async () => {
    const licencias = JSON.parse(fs.readFileSync(path.join(RAIZ, 'public', 'licencias.json'), 'utf8'))
    const analytics = licencias.componentes.find((c: { nombre: string }) => c.nombre === '@capacitor-firebase/analytics')
    expect(analytics.licencia).toBe('Apache-2.0')
    expect(analytics.nota).toContain('Copyright 2022 Robin Genz')
    const { notaApache } = await cargarApache()
    const texto = 'Apache License\n      copyright notice that is included\n   Copyright 2022 Robin Genz\n   Copyright [yyyy] [name of copyright owner]'
    expect(notaApache({ licencia: 'Apache-2.0', texto, nota: '' })).toBe('Su archivo de licencia dice: Copyright 2022 Robin Genz')
    // Lo que no es Apache guarda su propio texto: la nota no cambia.
    expect(notaApache({ licencia: 'MIT', texto: 'Copyright 2020 Alguien', nota: 'x' })).toBe('x')
  })

  test('el molde del apéndice y el cuerpo de la licencia no cuentan como copyright', async () => {
    const { copyrightDe, leerTextoApache } = await cargarApache()
    expect(copyrightDe(leerTextoApache())).toEqual([])
    expect(copyrightDe('   Copyright {yyyy} {name of copyright owner}\r\n   Copyright 2010-2021 James Coglan\r\n')).toEqual(['Copyright 2010-2021 James Coglan'])
  })

  test('los finales de línea de Windows no cambian el texto', async () => {
    const { leerTextoApache, RUTA_APACHE, compararConOficial } = await cargarApache()
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apache-'))
    const conCrlf = path.join(dir, 'apache-2.0.txt')
    fs.writeFileSync(conCrlf, fs.readFileSync(RUTA_APACHE, 'utf8').replace(/\n/g, '\r\n'))
    expect(leerTextoApache(conCrlf)).toBe(leerTextoApache())
    fs.rmSync(dir, { recursive: true, force: true })
    expect(await compararConOficial(leerTextoApache(), async () => leerTextoApache().replace(/\n/g, '\r\n'))).toBe('igual')
  })

  test('la comparación con apache.org avisa si cambió y no falla sin red', async () => {
    const { compararConOficial, leerTextoApache } = await cargarApache()
    const guardado = leerTextoApache()
    expect(await compararConOficial(guardado, async () => guardado)).toBe('igual')
    expect(await compararConOficial(guardado, async () => guardado + 'otra cosa')).toBe('distinto')
    expect(await compararConOficial(guardado, async () => { throw new Error('fetch failed') })).toBe('sin red')
    expect(await compararConOficial(guardado, async () => null)).toBe('sin red')
  })

  test('licencias.mjs ya no toma el texto de Apache de un paquete', () => {
    const fuente = fs.readFileSync(path.join(RAIZ, 'scripts', 'licencias.mjs'), 'utf8')
    const activas = fuente.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n')
    expect(activas).toContain('const textoApache = leerTextoApache()')
    expect(activas).not.toContain("x.texto.includes('TERMS AND CONDITIONS")
    // La comparación con apache.org no corta el comando: no hay process.exit en ese camino.
    const desde = activas.indexOf('const comparacion')
    expect(activas.slice(desde, activas.indexOf('const generado', desde))).not.toContain('process.exit')
  })
})
