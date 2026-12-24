// LO QUE R8 NO PUEDE TOCAR, COMPROBADO EN EL MAPPING -tarea 85, 29-09-2026-.
//
// La versión de Play se caía al apretar Grabar: R8 había dejado Plugin.getPermissionStates
// reducido a "throw null" porque dio por hecho que la anotación @CapacitorPlugin no existe nunca
// -ver android/app/proguard-rules.pro, EL NÚCLEO DE CAPACITOR-. Nada lo avisó: la app compiló,
// abrió y leyó. Esta revisión mira los dos informes que R8 deja junto al AAB y dice qué falta,
// para que npm run play lo marque en FALLA antes de subir nada:
//   mapping.txt  qué clase y qué método quedó con qué nombre. Lo que se buscaba por nombre tiene
//                que conservar el suyo.
//   usage.txt    lo que R8 quitó. Del núcleo de Capacitor no se puede quitar nada: fue ahí donde
//                desapareció el campo PluginHandle.pluginAnnotation.
// Es una función pura -recibe los textos y devuelve la lista de problemas- para que las pruebas
// la puedan correr con un mapping del build que se caía -src/pruebas/tarea85-r8.test.ts-.

// Las clases que se leen por reflexión o por nombre y tienen que quedar con el suyo.
const CLASES_CON_SU_NOMBRE = [
  'com.getcapacitor.annotation.CapacitorPlugin',
  'com.getcapacitor.annotation.Permission',
  'com.getcapacitor.annotation.PermissionCallback',
  'com.getcapacitor.annotation.ActivityCallback',
  'com.getcapacitor.PluginMethod',
  'com.getcapacitor.Plugin',
  'com.getcapacitor.PluginHandle',
  'com.getcapacitor.Bridge',
  'app.capgo.capacitor.camera.preview.CameraPreview',
  'com.sigoteleprompter.app.VoskNativoPlugin',
  'com.sigoteleprompter.app.CamaraNativaPlugin',
  'org.vosk.LibVosk',
  // -18-10-2026- Flogger la busca por su nombre en texto. En la 0.9.1 quedó como v7.b y MediaPipe no
  // arrancaba: los gestos rotos en Play -proguard-rules.pro, FLOGGER-.
  'com.google.common.flogger.backend.system.DefaultPlatform',
  // -20-10-2026, cuenta-google- Credential Manager busca su parte de Play Services por su nombre: si R8
  // la renombra, Entrar con Google falla solo en la versión de Play -proguard-rules.pro, CREDENTIAL MANAGER-.
  'androidx.credentials.playservices.CredentialProviderPlayServicesImpl',
  // -01-12-2026, armado-seguro- Lo que llegó con #186 y lo que hasta ahora se miraba a mano en el mapping
  // -docs/play/ANTES-DE-SUBIR.txt, paso A3-. Antes: la lista terminaba en CredentialProviderPlayServicesImpl.
  // El plugin de Analytics -@capacitor-firebase/analytics 8.6.0, llegó en #186- es un @CapacitorPlugin
  // -nombre FirebaseAnalytics- y Capacitor lo busca por su nombre: sin él, Analytics no mide y
  // idInstancia() vuelve vacío. Ya lo protege proguard-rules.pro -las reglas de @CapacitorPlugin, :38 y
  // :87, y la de los que extienden Plugin, :44-, pero nadie lo comprobaba en el mapping.
  'io.capawesome.capacitorjs.plugins.firebase.analytics.FirebaseAnalyticsPlugin',
  // La compra: los dos plugins de RevenueCat -@revenuecat/purchases-capacitor y -ui, 13.7.6, en Kotlin-.
  // Capacitor los busca por su nombre, como a todo @CapacitorPlugin. Si R8 los rompe, Sigo no vende.
  'com.revenuecat.purchases.capacitor.PurchasesPlugin',
  'com.revenuecat.purchases.capacitor.ui.RevenueCatUIPlugin',
  // Dos plugins propios que MainActivity registra por clase y JavaScript llama por nombre
  // -proguard-rules.pro, com.sigoteleprompter.app.**-.
  'com.sigoteleprompter.app.CuentaGooglePlugin',
  'com.sigoteleprompter.app.GestosPlugin',
  // Play Billing abre estas actividades por su nombre: billing-8.3.0.aar trae -keepnames para las dos.
  'com.android.billingclient.api.ProxyBillingActivity',
  'com.android.billingclient.api.ProxyBillingActivityV2',
  // La 1.1 -808- se cerraba al abrir: Room busca androidx.work.impl.WorkDatabase_Impl por su nombre
  // -el de WorkDatabase con «_Impl»- y la crea con su constructor vacío -proguard-rules.pro, ROOM-. El
  // nombre se revisa aquí; el constructor, en MIEMBROS.
  'androidx.work.impl.WorkDatabase_Impl'
]

// Los miembros que la caída de Grabar necesitaba, cada uno en su clase. El mapping solo nombra un
// miembro si tiene código con números de línea o si R8 le cambió algo: un campo o un método de
// anotación que quedó igual no aparece. Por eso cada uno dice cómo se reconoce en el mapping, si
// tiene que estar sí o sí -los métodos con código- y cómo aparecería en usage.txt si R8 lo quitó.
const MIEMBROS = [
  { clase: 'com.getcapacitor.Plugin', nombre: 'getPermissionState', firma: 'getPermissionState(java.lang.String)', siempre: true, texto: 'Plugin.getPermissionState(String)' },
  { clase: 'com.getcapacitor.Plugin', nombre: 'getPermissionStates', firma: 'getPermissionStates()', siempre: true, texto: 'Plugin.getPermissionStates()' },
  { clase: 'com.getcapacitor.PluginHandle', nombre: 'pluginAnnotation', firma: 'pluginAnnotation', siempre: false, texto: 'PluginHandle.pluginAnnotation' },
  { clase: 'com.getcapacitor.PluginHandle', nombre: 'getPluginAnnotation', firma: 'getPluginAnnotation()', siempre: true, texto: 'PluginHandle.getPluginAnnotation()' },
  { clase: 'com.getcapacitor.annotation.CapacitorPlugin', nombre: 'permissions', firma: 'permissions()', siempre: false, texto: 'CapacitorPlugin.permissions()' },
  // -01-12-2026, armado-seguro- El constructor vacío de WorkDatabase_Impl, el que R8 quitó en la 1.1 -808-
  // -android/gradle.properties y proguard-rules.pro, ROOM-. En el mapping un constructor se llama <init>;
  // en usage.txt va con el nombre corto de la clase -«public WorkDatabase_Impl()»-, por eso trae su propia
  // forma de reconocerse ahí -enUsage-. No es «siempre»: si conserva su código sin cambios puede no
  // aparecer en el mapping, y lo que delata que falta es usage.txt.
  // -subtítulos y color, 24-12-2026, parte 1- CamaraNativaPlugin.ceroDelVideo lee por reflexión, con su nombre, el
  // campo que scripts/parcharCamara.mjs le pone a CameraXView -proguard-rules.pro, EL CERO DEL VIDEO-. Si R8 lo
  // renombra o lo quita, los subtítulos vuelven a salir tarde solo en Play.
  { clase: 'app.capgo.capacitor.camera.preview.CameraXView', nombre: 'sigoCeroDelVideoEpochMs', firma: 'sigoCeroDelVideoEpochMs', siempre: false, texto: 'CameraXView.sigoCeroDelVideoEpochMs' },
  { clase: 'androidx.camera.video.Recorder', nombre: 'mFirstRecordingVideoDataTimeUs', firma: 'mFirstRecordingVideoDataTimeUs', siempre: false, texto: 'Recorder.mFirstRecordingVideoDataTimeUs' },
  { clase: 'androidx.work.impl.WorkDatabase_Impl', nombre: '<init>', firma: '<init>()', siempre: false, texto: 'WorkDatabase_Impl() -el constructor vacío-', enUsage: /\s(WorkDatabase_Impl|<init>)\(\)/ }
]

// Lo que el compilador inventa y R8 puede quitar sin que nadie lo eche de menos: las clases de
// acceso -IA y -CC, las lambdas sintéticas y los static {} vacíos -<clinit>-.
const esSintetica = (clase) => /-(IA|CC)$|\$\$InternalSyntheticLambda|\$\$ExternalSyntheticLambda/.test(clase)
const esClinit = (linea) => /^\s+static void <clinit>\(\)\s*$/.test(linea)

// El trozo del mapping de una clase: su línea "clase -> nombre:" y las de sus miembros, que van
// con sangría o son comentarios #.
function seccion(mapping, clase) {
  const lineas = mapping.split('\n')
  const i = lineas.findIndex((l) => l.startsWith(clase + ' -> '))
  if (i < 0) return null
  let fin = i + 1
  while (fin < lineas.length && (/^\s/.test(lineas[fin]) || lineas[fin].startsWith('#'))) fin++
  return lineas.slice(i, fin).join('\n')
}

// usage.txt: cada clase de la que R8 quitó algo va sin sangría -con ":" y debajo, con sangría, lo
// que quitó- o sin ":" si la quitó entera. Devuelve { clase: [miembros] }, con null si fue entera.
function leerUsage(usage) {
  const quitado = {}
  let actual = null
  for (const l of usage.split('\n')) {
    if (!l.trim()) continue
    if (/^\s/.test(l)) {
      if (actual && quitado[actual]) quitado[actual].push(l)
    } else if (l.trimEnd().endsWith(':')) {
      actual = l.trimEnd().slice(0, -1)
      // -01-12-2026, revisión de armado-seguro- Una clase puede venir DOS veces en usage.txt, una por cada
      // pasada de R8: en la 1.1 -808- androidx.work.impl.WorkDatabase_Impl está en la línea 44899, con
      // «public void <init>()», y otra vez en la 104061, sin él. La segunda se suma a la primera.
      // Antes: quitado[actual] = [], que borraba la primera, y la revisión no veía el constructor quitado
      // de la 808 -comprobado contra su usage.txt real-. Si ya estaba quitada entera -null-, sigue así.
      if (!(actual in quitado)) quitado[actual] = []
    } else {
      actual = null
      quitado[l.trim()] = null
    }
  }
  return quitado
}

export function revisarR8(mapping, usage) {
  const problemas = []
  for (const clase of CLASES_CON_SU_NOMBRE) {
    const s = seccion(mapping, clase)
    if (!s) problemas.push(`${clase} no está en el mapping`)
    else if (!s.startsWith(`${clase} -> ${clase}:`)) problemas.push(`${clase} quedó renombrada: ${s.split('\n')[0]}`)
  }
  const quitado = leerUsage(usage)
  for (const m of MIEMBROS) {
    const lineas = (seccion(mapping, m.clase) || '').split('\n').filter((l) => /^\s/.test(l) && l.includes(' ' + m.firma))
    const deClase = quitado[m.clase]
    // -01-12-2026, armado-seguro- Un miembro puede traer su propia forma de reconocerse en usage.txt
    // -enUsage, el constructor de WorkDatabase_Impl-. Antes: siempre new RegExp(`\\s${m.nombre}(\\(|\\s*$)`),
    // que con '<init>' nunca encontraría «WorkDatabase_Impl()».
    const enUsage = m.enUsage || new RegExp(`\\s${m.nombre}(\\(|\\s*$)`)
    if (deClase === null || (deClase && deClase.some((l) => enUsage.test(l)))) {
      problemas.push(`${m.texto}: R8 lo quitó -usage.txt-`)
    } else if (lineas.some((l) => !l.trimEnd().endsWith('-> ' + m.nombre))) {
      problemas.push(`${m.texto} quedó con otro nombre en el mapping`)
    } else if (m.siempre && lineas.length === 0) {
      problemas.push(`${m.texto} no está en el mapping`)
    }
  }
  // Del núcleo de Capacitor no se quita nada que no sea sintético.
  const delNucleo = Object.entries(quitado).filter(([clase, miembros]) =>
    clase.startsWith('com.getcapacitor.') && !esSintetica(clase) && (miembros === null || miembros.some((l) => !esClinit(l))))
  if (delNucleo.length > 0) {
    const nombres = delNucleo.map(([clase, miembros]) => (miembros === null ? `${clase} -entera-` : clase))
    problemas.push(`R8 quitó cosas del núcleo de Capacitor -usage.txt-: ${nombres.slice(0, 5).join(', ')}${nombres.length > 5 ? ` y ${nombres.length - 5} más` : ''}`)
  }
  return problemas
}
