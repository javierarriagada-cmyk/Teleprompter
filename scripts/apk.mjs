// DEL CODIGO AL TELEFONO, EN UN COMANDO.
//
//   npm run apk            construye el APK
//   npm run apk -- poner   construye e instala en lo que este conectado
//                          -el emulador, o tu telefono por cable-
//   npm run apk -- distribuir   construye y lo manda a los probadores -Firebase-
//
// POR QUE EXISTE ESTE ARCHIVO.
//
// El APK sale de tres pasos encadenados y ninguno se puede saltar:
//
//   1. vite build      arma el paquete web. Capacitor es un envoltorio: adentro
//                      del APK corre este mismo codigo, en un navegador sin barra
//                      de direcciones. Este paso no desaparece nunca.
//   2. cap sync        copia ese paquete adentro del proyecto Android.
//   3. gradlew         compila el APK de verdad.
//
// Hacerlos a mano es donde se cuelan los errores: compilar y olvidarse de
// sincronizar deja el APK con el codigo de ayer, y eso no da ningun error -da algo
// peor, que es un telefono mostrando una version vieja sin que nadie se entere-.
//
// LAS VERSIONES DE JAVA, QUE COSTARON DOS INTENTOS.
//
// Android Studio trae OpenJDK 25 y Gradle no lo soporta: "Unsupported class file
// major version 69". Con el 17 falla mas adelante, en Capacitor: "invalid source
// release: 21". El punto justo es JAVA 21, y por eso se busca ese y no el que
// venga en el PATH.
import { execFileSync, execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import { parcharCamara } from './parcharCamara.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ANDROID = path.join(RAIZ, 'android')
const APK = path.join(ANDROID, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk')
const win = process.platform === 'win32'

function buscarJava21() {
  if (process.env.JAVA_HOME && fs.existsSync(path.join(process.env.JAVA_HOME, 'bin', 'java' + (win ? '.exe' : '')))) {
    return process.env.JAVA_HOME
  }
  const candidatos = [
    path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'jdk21'),
    'C:\\Program Files\\Eclipse Adoptium\\jdk-21',
    '/usr/lib/jvm/java-21-openjdk'
  ]
  for (const c of candidatos) {
    if (fs.existsSync(path.join(c, 'bin', 'java' + (win ? '.exe' : '')))) return c
  }
  return null
}

function buscarSdk() {
  if (process.env.ANDROID_HOME && fs.existsSync(process.env.ANDROID_HOME)) return process.env.ANDROID_HOME
  const c = path.join(os.homedir(), 'AppData', 'Local', 'Android', 'Sdk')
  return fs.existsSync(c) ? c : null
}

const java = buscarJava21()
const sdk = buscarSdk()

if (!java) {
  console.error('No encuentro un Java 21.')
  console.error('Gradle no anda con el 25 que trae Android Studio ni con el 17.')
  console.error('Bajalo de https://adoptium.net (Temurin 21) y volve a intentar.')
  process.exit(1)
}
if (!sdk) {
  console.error('No encuentro el SDK de Android. Instala Android Studio o define ANDROID_HOME.')
  process.exit(1)
}

const modelo = path.join(ANDROID, 'app', 'src', 'main', 'assets', 'model-es', 'am')
if (!fs.existsSync(modelo)) {
  console.error('Falta el modelo de voz. Corre primero:  npm run modelo')
  process.exit(1)
}

const entorno = { ...process.env, JAVA_HOME: java, ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk }
function correr(cmd, args, cwd) {
  execFileSync(cmd, args, { cwd, env: entorno, stdio: 'inherit', shell: win })
}

console.log('\n[1/3] Armando el paquete web...')
// --mode android: sin el motor web -src/motor/motorWeb.ts, .env.android-. 24-09-2026.
correr('npx', ['vite', 'build', '--mode', 'android'], RAIZ)

console.log('\n[2/3] Copiandolo adentro del proyecto Android...')
correr('npx', ['cap', 'sync', 'android'], RAIZ)

// -30-10-2026- La grabación a 12 Mbps -antes 14, desde el 18-10-2026-: una línea en el plugin de la cámara, que vive en node_modules y cada
// npm install trae limpio -scripts/parcharCamara.mjs-. Si no encuentra dónde ponerla, para aquí.
parcharCamara()

// EL NUMERO DE VERSION NUNCA QUEDA POR DEBAJO DEL INSTALADO -15-10-2026-. El numero es la cuenta de
// commits -android/app/build.gradle, numeroDeVersion- y juntar ramas con squash la hace bajar: el Redmi
// tenia la 678, el APK siguiente salio 676 y Android lo rechazo como «paquete no valido». Si hay un
// telefono conectado con Sigo instalado, el APK sale con lo instalado + 1 cuando la cuenta no alcanza.
// Sin telefono, la cuenta de siempre. Nunca hace fallar la construccion.
try {
  const adb = path.join(sdk, 'platform-tools', 'adb' + (win ? '.exe' : ''))
  const cuenta = Number(execSync('git rev-list --count HEAD', { cwd: RAIZ }).toString().trim()) || 1
  const telefonos = execSync(`"${adb}" devices`, { encoding: 'utf8' })
    .split('\n').slice(1).map((l) => l.trim().split(/\s+/))
    .filter((p) => p[1] === 'device' && !p[0].startsWith('emulator-')).map((p) => p[0])
  let instalado = 0
  for (const t of telefonos) {
    const salida = execSync(`"${adb}" -s ${t} shell dumpsys package com.sigoteleprompter.app.motor`, { encoding: 'utf8' })
    const m = salida.match(/versionCode=(\d+)/)
    if (m) instalado = Math.max(instalado, Number(m[1]))
  }
  const numero = Math.max(cuenta, instalado + 1)
  if (numero !== cuenta) entorno.SIGO_VERSION_CODE = String(numero)
  console.log(`\nNumero de version: ${numero} -cuenta de commits ${cuenta}, instalado en el telefono ${instalado || 'ninguno'}-`)
} catch (e) {
  console.log(`(no se pudo mirar la version instalada: ${e.message}; va la cuenta de commits)`)
}

console.log('\n[3/3] Compilando el APK...')
// CON LA RUTA COMPLETA, NO "gradlew.bat" A SECAS. En Windows, cmd no busca en el
// directorio actual, asi que con shell:true da "no se reconoce como un comando"
// aunque el archivo este ahi al lado. Con la ruta entera anda en los dos sistemas.
correr(path.join(ANDROID, win ? 'gradlew.bat' : 'gradlew'), ['assembleDebug', '--no-daemon'], ANDROID)

const mb = (fs.statSync(APK).size / 1048576).toFixed(1)
console.log(`\nListo: ${APK}  (${mb} MB)`)

// Y UNA COPIA EN EL ESCRITORIO, con el nombre del producto.
//
// El APK de verdad vive enterrado en android/app/build/outputs/apk/debug/, que no
// es una ruta que nadie se acuerde ni encuentre para pasarla al telefono por
// cable o por Drive. Javier lo pidio el 15 de septiembre de 2026: que quede
// tambien en el Escritorio.
//
// Si el Escritorio no existe -otro sistema, otro usuario-, no pasa nada: se avisa
// y se sigue. Nunca hace fallar la construccion.
try {
  const escritorio = path.join(os.homedir(), 'Desktop')
  if (fs.existsSync(escritorio)) {
    // SIGO MOTOR -rama sigo-motor-: otro nombre, para no confundirla con la de Play. Antes: 'Sigo.apk'
    // -G1b, 08-12-2026- Con la etapa en el nombre, igual que en el teléfono. Antes: 'Sigo-Motor.apk'
    // -G6, 10-12-2026- Un solo motor. Antes, desde G5: 'Sigo-G4.apk'; antes: 'Sigo-G1b.apk'
    const copia = path.join(escritorio, 'Sigo-G6.apk')
    // SE BORRA ANTES DE COPIAR -27-09-2026-. Copiar encima conserva la fecha de creacion de
    // la primera Sigo.apk -16-09- y el peso sale identico de una vez a otra -117.225.932
    // bytes-: Javier miraba el Escritorio y creia que la APK no se habia reemplazado.
    // Borrandola, Windows la trata como nueva: creacion y modificacion quedan con la hora de
    // la construccion.
    if (fs.existsSync(copia)) fs.rmSync(copia)
    fs.copyFileSync(APK, copia)
    console.log(`Copia en el Escritorio: ${copia}`)
  }
} catch (e) {
  console.log(`(no se pudo dejar la copia en el Escritorio: ${e.message})`)
}

if (process.argv.includes('poner')) {
  const adb = path.join(sdk, 'platform-tools', 'adb' + (win ? '.exe' : ''))

  // A CUAL DE LOS DOS. Con el emulador y el telefono conectados a la vez, adb
  // install falla con "more than one device". Por eso se elige:
  //
  //   npm run apk -- poner              a lo unico que haya, o al telefono si hay dos
  //   npm run apk -- poner emulador     al emulador
  //   npm run apk -- poner telefono     al telefono, por wifi o por cable
  //
  // El telefono es el que manda por omision: el emulador sirve para mirar pantallas,
  // pero el motor solo se mide en el aparato de verdad -su microfono, su procesador
  // y su red-.
  let lista = []
  try {
    lista = execSync(`"${adb}" devices`, { encoding: 'utf8' })
      .split('\n').slice(1)
      .map((l) => l.trim().split(/\s+/))
      .filter((p) => p[1] === 'device')
      .map((p) => p[0])
  } catch {}

  const quiere = process.argv.includes('emulador') ? 'emulador'
    : process.argv.includes('telefono') ? 'telefono'
    : null

  const emuladores = lista.filter((d) => d.startsWith('emulator-'))
  const telefonos = lista.filter((d) => !d.startsWith('emulator-'))

  let destino = null
  if (quiere === 'emulador') destino = emuladores[0]
  else if (quiere === 'telefono') destino = telefonos[0]
  else destino = telefonos[0] || emuladores[0]

  if (!destino) {
    console.error('\nNo hay ningun dispositivo conectado.')
    console.error(`Comprobalo con:  "${adb}" devices`)
    console.error('El telefono necesita Depuracion inalambrica activada y estar en la misma red.')
    process.exit(1)
  }

  const cual = destino.startsWith('emulator-') ? 'el emulador' : 'el telefono'
  console.log(`\nInstalando en ${cual} (${destino})...`)
  try {
    correr(adb, ['-s', destino, 'install', '-r', APK], RAIZ)
    correr(adb, ['-s', destino, 'shell', 'monkey', '-p', 'com.sigoteleprompter.app', '-c', 'android.intent.category.LAUNCHER', '1'], RAIZ)
    console.log(`Instalado y abierto en ${cual}.`)
  } catch {
    console.error(`\nNo se pudo instalar en ${destino}.`)
  }
}

// A LOS PROBADORES, POR FIREBASE APP DISTRIBUTION -27-09-2026-.
//
//   npm run apk -- distribuir
//
// Sube el APK recien construido al grupo "probadores" del proyecto sigoteleprompter. A cada
// probador le llega un aviso y actualiza con un toque desde la app Firebase App Tester: se
// instala encima de la version anterior, conserva sus guiones y tomas, y no deja archivos
// sueltos en Descargas -en el Redmi de la traductora habia que copiar el APK a mano y buscarlo
// en la app de archivos-.
//
// Los correos de los probadores NO viven aca: estan en el grupo, en la consola de Firebase
// -App Distribution -> Probadores-. Sumar uno es:
//   npx firebase-tools appdistribution:testers:add <correo> --group-alias probadores --project sigoteleprompter
//
// La nota de la version es el titulo del ultimo commit: lo que cambio, en una linea.
if (process.argv.includes('distribuir')) {
  const APP_ID = '1:505619935722:android:449893e0c5d723d98d8293'
  let nota = 'Version de prueba'
  try { nota = execSync('git log -1 --pretty=%s', { cwd: RAIZ }).toString().trim() } catch {}
  // shell de Windows: los argumentos no se escapan solos -DEP0190-; la nota va entre comillas.
  const notaSegura = `"${nota.replace(/"/g, "'")}"`
  console.log(`\nSubiendo a los probadores: ${nota}`)
  try {
    correr('npx', ['-y', 'firebase-tools', 'appdistribution:distribute', `"${APK}"`, '--app', APP_ID,
      '--groups', 'probadores', '--release-notes', notaSegura, '--project', 'sigoteleprompter'], RAIZ)
    console.log('Listo: a los probadores les llega el aviso para actualizar.')
  } catch {
    console.error('\nNo se pudo subir a App Distribution: el APK igual quedo construido y en el Escritorio.')
  }
}
