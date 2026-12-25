// THE SITE'S TEXT IN ENGLISH -los textos del sitio en ingles-. 27-09-2026.
//
// Mismas claves que textos/es.js: armar.mjs arma /en, /en/privacy y /en/support con las
// mismas plantillas que la version en espanol. Si falta una clave, el armado se para.
//
// EL INGLES SE ESCRIBE, NO SE TRADUCE -Javier, 27-09-2026-: el mismo tono, frases que diria
// alguien que habla ingles, titulares cortos y con fuerza. La marca Sigo no se traduce.

export default {
  // Portada aprobada del PR #165: las claves anteriores se conservan para no perder historia.
  nuevaPortada: {
    "rotuloComun": "A regular<br>teleprompter",
    "como": "How it works",
    "hablas": "You speak. Sigo follows.",
    "esperaTitulo": "Sigo waits for you.",
    "esperaTexto": "The text moves with you and waits when you&nbsp;pause.",
    "subtitulosEscena": "Captions use the words in your script and the timing of your&nbsp;voice.",
    "videoKicker": "The video",
    "videoTitulo": "From script to video.",
    "videoTexto": "Captions use the words in your script and the timing of your voice.",
    "videoReproducir": "Play the Sigo video",
    "videoPoster": "Preview of the Sigo video",
    "paraKicker": "What it’s for",
    "paraTitulo": "For your videos, classes, talks and&nbsp;presentations.",
    "paraTexto": "Read your script at your own pace while recording a video, preparing a class or rehearsing a presentation.",
    "videosTitulo": "Videos",
    // -22-11-2026- La tarjeta distingue los dos modos de grabar.
    // Antes: "videosTexto": "Record with the front or rear camera, in portrait or landscape. See yourself behind the text, in a movable window, or keep the camera view hidden while recording.",
    "videosTexto": "Record in Sigo with the front or rear camera, in portrait or landscape, and choose your captions before saving. If you prefer to record with your phone’s camera app, use the floating window to read your script while the text follows your voice.",
    "videosEnlace": "How to use the floating window",
    "videosAlt": "Script with the camera in a movable window while recording",
    "clasesTitulo": "Classes",
    "clasesTexto": "Prepare your class script and read at your own pace. When you pause, the text waits.",
    "clasesAlt": "A class script about the water cycle on Sigo’s reading screen",
    "presentacionesTitulo": "Presentations",
    "presentacionesTexto": "Rehearse your presentation without recording. Read at your own pace as the text follows your voice.",
    "presentacionesAlt": "A quarterly results presentation script on Sigo’s reading screen",
    "ensayosTitulo": "Rehearsals",
    "ensayosTexto": "You can also read without recording, at a fixed speed, until the words feel natural.",
    "ensayosAlt": "Fixed-speed reading without recording",
    "appKicker": "The app itself",
    "appTitulo": "Read, record and export.",
    "appTexto": "Adjust text size, font, width and colors. Add bold text, colors and highlights to your script.",
    "galeriaEtiqueta": "Sigo screenshots",
    "galeriaPosicion": "Carousel position",
    "galeriaCaptura": "Screenshot {n} of {total}",
    "galeriaAlt1": "Sigo ready to read a script with voice following",
    "galeriaAlt2": "Script with the camera view in a movable window",
    "galeriaAlt3": "Video with captions",
    "galeriaAlt4": "Script editor with the Read and Record buttons",
    "galeriaAlt5": "Settings showing voice mode and the preview",
    "galeriaAlt6": "Fixed-speed reading settings",
    "horizontalAlt": "Landscape recording with the script over the camera",
    "horizontalTexto": "Record in portrait or landscape.",
    "guionesKicker": "Keep your scripts safe",
    "guionesTitulo": "Your scripts, with you.",
    "guionesTexto": "Write, paste text or import .txt, .md and .docx files. You can use Sigo without signing in.",
    "guionesRespaldo": "To back up your scripts and recover them on another phone, sign in with Google.",
    "guionesAlt": "Settings with Google sign-in and script backup",
    "planesTitulo": "Sigo Free and Sigo+",
    "planesPregunta": "Can I use Sigo for free in English and offline?",
    "planesSinConexion": "Yes. Connect to the internet the first time to download your language. After that, you can read your script in English offline. Sigo follows your voice on your phone, and you can use it without an account.",
    "planesEnlace": "What you get with Sigo Free",
    // -25-12-2026, la 1.9, con el sí de Javier- Antes: «Videos saved from Sigo have a watermark.».
    "planesGratis": "With Sigo Free, each voice-following reading session, including in the floating window, and each recording in Sigo has a time limit. Your first 3 videos are saved without a watermark; later ones have one. You can see the current limits in the app, and they may change.",
    "planesPlus": "With Sigo+, you can read with voice following and record in Sigo with no time limit, and save your videos without a watermark.",
    "planesTerminos": "See the terms for Sigo and Sigo+",
    // Única mención de la plataforma: cuando salga la versión para iPhone se cambia aquí
    "disponibilidad": "Available on Android.",
    "cierreDisponible": "Coming soon to Google Play",
    "cierreInvita": "Be among the first to try Sigo. Email us from your Google account and we’ll send you an invitation.",
    "cerrar": "Close",
    "muestra": "Aa",
    "contadorInicio": "1",
    "contadorTotal": "/ 6",
    "marca": "Sigo",
    "copyright": "© Sigo",
    "playAlt": "Get it on Google Play",
    "playBoton": "Get it on Google Play",
    "playAviso": "Google Play and the Google Play logo are trademarks of Google LLC.",
    // -quienes-somos, 20-12-2026- El enlace discreto a Quiénes somos, en el cierre de la portada.
    "quienesSomos": "Who makes Sigo",
    // -22-11-2026- La descripción breve coincide con la ficha de Play de este idioma.
    // Antes: "metaPublicada": "Sigo is the teleprompter that follows your voice: read aloud and the text moves with you. When you pause, it waits.",
    "metaPublicada": "You speak, Sigo follows. If you pause, the script waits for you.",
    "ogPublicada": "The teleprompter that follows your voice.",
    "activos": "/activos/en"
},
  // Una ruta vacía omite el video: no se ofrece audio español en otro idioma.
  video: { archivo: "" },
  // -web-1.8, 23-12-2026- LA PORTADA NUEVA. Los textos son los de Formacion -TEXTOS-EN-PT.md-; f1 a f5, las preguntas y las
  // pistas son las de «Te ayudo a empezar» de la app en este idioma. {0} a {3} son los huecos.
  web18: {
    f1: 'I want to show you {0}.',
    f2: 'With this, you can {1}.',
    f3: 'I’d recommend it to {2}.',
    f4: 'The best part: {3}.',
    f5: 'If you’re interested, send me a message.',
    mk1: 'I want to show you',
    mk2: 'my photography course.',
    mk3nota: '[smile]',
    mk3: 'The best part:',
    mk4: 'you can learn it in a weekend.',
    mk5: 'If you’re interested, send me a message.',
    cartel: '',
    videoFrase: 'You pause, and Sigo waits. You speak again, and it picks up with you.',
    pregunta1: 'Not sure',
    pregunta2: 'what to say?',
    preguntaTexto: 'Answer four questions and your script is written, ready for you to change as you&nbsp;like.',
    saltar: 'Skip',
    q1: 'What will you show?',
    q2: 'What can people do with it?',
    q3: 'Who would love it?',
    q4: 'What makes it special?',
    r1: 'my photography course',
    r2: 'take better photos',
    r3: 'beginners',
    r4: 'you can learn it in a weekend',
    h1: 'what it is',
    h2: 'do what',
    h3: 'who',
    h4: 'what makes it special',
    marca1: 'Mark',
    marca2: 'what matters.',
    marcaTexto: 'Bold, colors and highlights. Notes in brackets or parentheses are just for you: they stay out of the reading and the&nbsp;captions.',
    graba1: 'Record',
    graba2: 'while you read.',
    grabaTexto: 'Front or rear camera, portrait or landscape, and whatever you pause stays out of the&nbsp;video.',
    grabaAlt: 'Sigo recording: the script scrolls in large type and the camera sits in a small window',
    encima1: 'On top',
    encima2: 'of your camera.',
    encimaTexto: 'Read your script on top of your phone’s camera or another app, and the text follows your&nbsp;voice.',
    encimaAlt: 'Sigo’s floating window with the script, over a camera that is recording',
    para: 'For videos, classes, talks and presentations.',
    guia: 'How to record yourself reading a script',
    parar: 'Pause the animation',
    seguir: 'Play the animation',
    gratis: 'Start for free.',
    gratis1: 'No account, no subscription.',
    // -25-12-2026, la 1.9, con el sí de Javier- Antes: «with a time limit per session and a watermark. The app».
    gratis2: 'Read with your voice and record, with a time limit per session. Your first 3 videos have no watermark. The app shows the current limits, which may change.',
    gratis3: 'At fixed speed and without the camera, you read with no time&nbsp;limit.',
    plus: 'With Sigo+, no limits.',
    plus1: 'Read with your voice and record with no time&nbsp;limit.',
    plus2: 'Your videos are saved without a&nbsp;watermark.',
    // -25-12-2026, la 1.9, con el sí de Javier- Antes: «plus3: 'Monthly and yearly plans. Terms are shown before you&nbsp;subscribe.'».
    plus3: 'Monthly and yearly plans, or a one-time payment. Terms are shown before you&nbsp;buy.',
    guionesTexto: 'Write, paste text or import .txt, .md and .docx files. To back them up and recover them on another phone, sign in with&nbsp;Google.'
  },
  idioma: 'en',
  locale: 'en_US',
  // -sitio-cuenta, 20-10-2026- Suma la página para borrar la cuenta. Antes:
  // rutas: { portada: '/en', privacidad: '/en/privacy', soporte: '/en/support', ayuda: '/en/help' },
  // -quienes-somos, 20-12-2026- Suma la página About. Antes:
  // rutas: { guia: '/en/record-video-while-reading-a-script', portada: '/en', privacidad: '/en/privacy', terminos: '/en/terms', soporte: '/en/support', ayuda: '/en/help', borrarCuenta: '/en/delete-account' },
  rutas: { guia: '/en/record-video-while-reading-a-script', portada: '/en', privacidad: '/en/privacy', terminos: '/en/terms', soporte: '/en/support', ayuda: '/en/help', borrarCuenta: '/en/delete-account', quienesSomos: '/en/about' },

  guia: {
    "titulo": "How to record yourself on your phone while reading a script",
    "intro": "Record in Sigo to add captions, or read your script over your phone’s camera app using the floating window.",
    "dentro": "Record in Sigo",
    "preparar": "Open your script and tap <strong>Record</strong>. Choose <strong>With your voice</strong> and set your phone at eye level. Keep the text close to the lens so you can look toward the camera as you read.",
    "guardar": "Tap the circle to start the three-second countdown. When you finish, choose captions in the viewer if you want them, then save your take.",
    "camara": "Record with your phone’s camera app",
    "flotar": "On Android, open your script in Sigo and tap <strong>Read</strong>. Choose <strong>With your voice</strong> and <strong>Floating window</strong>. The first time, follow the prompts to turn on Sigo’s accessibility service.",
    "grabar": "Start reading, open your camera app and record there. That app saves the video without Sigo captions or a Sigo watermark.",
    "enlaceAyuda": "How to set up the floating window"
  },

  meta: {
    // -22-11-2026- Primera propuesta de título de la portada, con disponibilidad en el nombre.
    // Antes: titulo: 'Sigo — The teleprompter that follows your voice',
    // decisión de Javier, 22-11-2026: sin plataforma, por la futura versión para iPhone
    // Antes: titulo: "Sigo — Voice Teleprompter for Android",
    titulo: 'Sigo — Voice Teleprompter',
    descripcion: 'Sigo is the teleprompter that follows your voice: read out loud and the text keeps pace with you. Pause, and it waits. Coming soon to Google Play.',
    ogDescripcion: 'The teleprompter that follows your voice. Coming soon to Google Play.',
    privacidadTitulo: 'Privacy — Sigo',
    terminosTitulo: 'Terms of Use — Sigo',
    terminosDescripcion: 'What Sigo Free and Sigo+ include, how billing works and how to cancel.',
    // -sitio-cuenta, 20-10-2026- Ya no todo queda en el teléfono: con sesión, los guiones tienen copia en la nube.
    // Antes: privacidadDescripcion: 'How Sigo handles your scripts, your takes and your voice: everything stays on your phone.',
    privacidadDescripcion: 'How Sigo handles your scripts, your takes, your voice and your account.',
    soporteTitulo: 'Support — Sigo',
    soporteDescripcion: 'How to report a problem with Sigo, the teleprompter that follows your voice.',
    ayudaTitulo: 'Help — Sigo',
    ayudaDescripcion: 'How to use Sigo: read, record, pause, captions and more.',
    borrarCuentaTitulo: 'Delete account — Sigo',
    borrarCuentaDescripcion: 'How to delete your Sigo account and the backup of your scripts, from the app or without it.',
    // -quienes-somos, 20-12-2026- La página nueva. Sin el nombre: el nombre vive solo en quienesSomos.fundador.
    quienesSomosTitulo: 'About — Sigo',
    quienesSomosDescripcion: 'Who makes Sigo, the teleprompter that follows your voice, why it exists and how to reach us.'
  },

  selector: { etiqueta: 'Language' },
  escenario: 'Sigo, scene by scene',
  capitulosEtiqueta: 'Chapters',
  inicio: 'Sigo, home',

  // -22-11-2026- Decisión de Javier: la frase de marca vuelve a su redacción original.
  // Antes: entrada: { titular: 'The teleprompter that follows your&nbsp;voice.' },
  // Antes: entrada: { titular: "The Android teleprompter that follows your voice." },
  entrada: { titular: 'The teleprompter that follows your&nbsp;voice.' },

  e1: { capitulo: 'Read', titular: 'You talk. It&nbsp;follows.', bajada: 'Speak, and the text moves with you. No hands, no scrolling.' },
  e2: { capitulo: 'It waits', titular: 'Others keep scrolling. <span class="acento">Sigo waits.</span>', bajada: 'Stop to think, and the text waits for you. Start talking again, and it picks up right where you are.' },
  e3: { capitulo: 'Your script', titular: 'Mark what matters.', bajada: 'Bold the lines you want to land. Color the shifts in tone. Highlight what you can’t afford to miss.' },
  e4: { capitulo: 'Record', titular: 'Eyes on the lens.', bajada: 'The text sits under the camera: you look at the lens, not the screen. Pause whenever you like, and the pause stays out of the video. Away from the phone, pause with your palm.' },
  e5: { capitulo: 'Your video', titular: 'Captions that keep time.', bajada: 'When you’re done, your video has captions in time with your voice and the filter you choose. What you see is what gets saved.' },
  // -tarea 104- No voice comes with the install anymore: it downloads once, on its own, when Sigo first
  // opens. Antes: bajada: 'Works without internet. Your voice never leaves your phone.'
  e6: { capitulo: 'Offline', titular: 'No signal? No problem.', bajada: 'The voice for your language downloads on its own the first time you open Sigo. After that it works offline, and your voice never leaves your phone.' },

  // -web-1.9, 25-12-2026- Tres de los siete estilos de la app 1.9, con sus nombres de src/textos/en.ts. Antes:
  // estilos: { amarillo: 'Yellow', rojo: 'Red', formal: 'Formal' },
  estilos: { palabra: 'Word', luz: 'Glow', editorial: 'Editorial' },

  tarjetas: {
    espera: 'You paused: the text waits',
    corre: 'The other one keeps going',
    negrita: 'Bold',
    ambar: 'Amber',
    celeste: 'Sky blue',
    salvia: 'Green',
    destacado: 'Highlight',
    lente: 'Your line sits under the lens',
    camara: 'The camera, behind the text',
    avion: 'Airplane mode. Still reading.'
  },

  telefono: {
    sigo: 'Sigo',
    comun: 'A regular teleprompter',
    espera: 'Waiting for you',
    escapa: 'You missed it',
    avion: 'Airplane mode'
  },

  cierre: { frase: 'The teleprompter that follows your&nbsp;voice.', disponible: 'Coming soon to Google Play.' },

  // -sitio-cuenta, 20-10-2026- Suma Borrar cuenta. Antes:
  // pie: { privacidad: 'Privacy', soporte: 'Support', ayuda: 'Help' },
  // -quienes-somos, 20-12-2026- La línea «Hecho en Chile por …» del pie, con el enlace a Quiénes somos. {nombre}
  // sale de quienesSomos.fundador: el nombre está una sola vez. Antes:
  // pie: { privacidad: 'Privacy', terminos: 'Terms', soporte: 'Support', ayuda: 'Help', borrarCuenta: 'Delete account' },
  pie: { privacidad: 'Privacy', terminos: 'Terms', soporte: 'Support', ayuda: 'Help', borrarCuenta: 'Delete account', hechoEn: 'Made in Chile by {nombre}', quienesSomos: 'About' },

  // EL CORREO DE CONTACTO en ingles -Javier, 07-10-2026-: hello@. Antes las paginas en ingles
  // decian hola@, el de espanol. Los dos reciben.
  correo: 'hello@sigoteleprompter.com',

  // LA INVITACION A PROBAR SIGO -ver textos/es.js, prueba-.
  prueba: {
    // -franja, 01-11-2026- Ver textos/es.js. Antes: franja: 'Sigo is in testing.', franjaAccion: 'Be one of the first to use it&nbsp;→',
    franjaAccion: 'Be one of the first to try it&nbsp;→',
    cerrar: 'Close notice',
    titulo: 'Try Sigo before anyone else',
    antesDelCorreo: 'We’re inviting a small group to use Sigo on Android before launch. Write to',
    despuesDelCorreo: 'with your Google account email and we’ll send you the invitation.'
  },

  privacidad: {
    titulo: 'Privacy',
    puntos: [
      // -sitio-cuenta, 20-10-2026- Con sesión hay copia en la nube. Antes: 'Your scripts live on your phone.',
      'Your scripts live on your phone.<small>If you sign in, there is also a backup in the cloud: see below.</small>',
      'So do your takes.<small>If you save one to your gallery, that’s where it stays.</small>',
      'Sigo uses the microphone to follow your voice.<small>Speech recognition runs on the phone. Your audio is never sent to any server.</small>',
      'Sigo uses the camera when you turn it on to record yourself.<small>The video is saved on your phone and stays there.</small>',
      'Gestures are recognized on the phone.<small>No image leaves it.</small>',
      // Antes: 'Sigo no envía estadísticas de uso.'
      // Antes: 'Sigo does not use Firebase Analytics or Firebase Remote Config. Sigo uses Firebase for sign-in and script backups; those services send the technical data needed to work.'
      // -analytics-embudo, 30-11-2026, decisión de Javier- Sigo ahora usa Firebase Analytics -el embudo y el ID de publicidad para Google Ads-; el <small> ya no puede decir que el ID no identifica un dispositivo junto al ID de publicidad. Antes -hasta el 30-11-2026-: 'Sigo does not use Firebase Analytics. It uses Firebase Remote Config to fetch the free version’s time limits.<small>Firebase receives a Firebase installation ID (FID) to choose which configuration values to return to Sigo. The ID identifies an installation; by itself, it does not identify a person or a physical device. <a href="https://firebase.google.com/support/privacy">More about Firebase privacy</a>.</small>'
      // -consentimiento-ue, 01-12-2026, decisión de Javier- La frase de Firebase se parte en dos, suma los anuncios personalizados y el permiso en Europa, como en es.js. Antes: 'Firebase receives an app instance ID and your phone’s advertising ID, and Google Ads uses them to measure Sigo’s ads.'
      // -revisión del 188, 01-12-2026, frase aprobada por Javier- Vuelve «o de usar tus datos para anuncios» de la orden y se nombra la fila. Antes: 'before measuring, and you can change your answer at any time in Settings, under About Sigo.'
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «whether a reading or a recording is finished, and whether».
      // -web-1.9, 25-12-2026- Antes: also uses Firebase Remote Config to fetch the free version’s time limits.
      'Sigo uses Firebase Analytics to understand how the app is used: whether it is opened, whether microphone access is granted, whether a reading or a recording is finished, whether a video is saved or shared, with its approximate length and whether it has a watermark, and whether Sigo+ is viewed or purchased. Analytics also records some technical and usage data on its own: your phone model, the Android and app versions, your approximate country, time spent in the app, and purchases made on Google Play. Firebase receives an app instance ID and your phone’s advertising ID. Google Ads uses them to measure Sigo’s ads and to show personalized Sigo ads to people who have already used it. If you are in the European Economic Area, the United Kingdom or Switzerland, Sigo asks for your permission before measuring or using your data for ads, and you can change your answer at any time in Settings, under About Sigo, “Privacy and ads”. Only the advertising ID can be reset or deleted, in Android settings. Firebase never receives your voice, audio, scripts or videos. Sigo also uses Firebase Remote Config to fetch the free version’s settings, such as time limits and how many videos are saved without a watermark.<small>Analytics creates the app instance ID on your phone, and it changes if you reinstall Sigo or clear its data. Remote Config uses a different one, the Firebase installation ID (FID), to choose which configuration values to return to Sigo. Neither contains your name or email. The advertising ID, on the other hand, identifies your phone to advertising services until you reset or delete it. <a href="https://firebase.google.com/support/privacy">More about Firebase privacy</a>.</small>',
      // -sitio-cuenta, 20-10-2026- Ya no es cierto: hay cuenta, opcional. Antes: 'Sigo has no accounts.',
      'Signing in with Google is optional.<small>Sigo works fully without an account.</small>',
      // -sitio-cuenta, 20-10-2026- El inicio de sesión y la copia de seguridad -órdenes A y B-.
      'If you sign in with Google, Sigo receives your email, your name and an account identifier.<small>Firebase also stores the link to your Google profile photo, which Sigo doesn’t use or show.</small>',
      'The backup of your scripts is stored in Firebase, by Google, in the Santiago de Chile region.<small>Your scripts travel encrypted, and no other account can read them.</small>',
      'Firebase records the IP address to prevent abuse.',
      'If you buy Sigo+, Google Play processes the payment. Sigo does not receive or see your card details.',
      // -analytics-embudo, 30-11-2026- RevenueCat ahora recibe el ID de instancia de Firebase y le manda a Firebase las pruebas y las compras. Antes -hasta el 30-11-2026-: 'RevenueCat checks whether Sigo+ is active.<small>To do this, it processes purchase history and the identifier used by the app: your Firebase UID if you signed in, or an anonymous RevenueCat identifier if you did not. Sigo does not send it your name or email. RevenueCat may receive currency and locale data to show the offer. <a href="https://www.revenuecat.com/privacy-policy">Read RevenueCat’s privacy policy</a>.</small>'
      'RevenueCat checks whether Sigo+ is active.<small>To do this, it processes purchase history and the identifier used by the app: your Firebase UID if you signed in, or an anonymous RevenueCat identifier if you did not. Sigo also gives it the Firebase Analytics app instance ID, and RevenueCat sends your Sigo+ trials, purchases and other subscription changes to Firebase with that ID, so Google Ads can measure the ads. Sigo does not send it your name or email. RevenueCat may receive currency and locale data to show the offer. <a href="https://www.revenuecat.com/privacy-policy">Read RevenueCat’s privacy policy</a>.</small>',
      'Videos never leave the phone.',
      'To delete your account and the backup of your scripts: <a href="/en/delete-account">sigoteleprompter.com/en/delete-account</a>.',
      'This site uses no tracking cookies and no analytics.'
    ],
    contacto: 'Questions? Write to us.'
  },

  terminos: {
    titulo: 'Terms of Use',
    // -publicado el 26-10-2026, con el sí de Javier- Antes: vigencia: 'Effective &#123;&#123;FECHA&#125;&#125;',
    // -25-12-2026, la 1.9, con el sí de Javier- Antes: «vigencia: 'Effective October 26, 2026'».
    vigencia: 'Effective December 25, 2026',
    secciones: [
      { titulo: 'Who provides Sigo', parrafos: ['Sigo is an Android teleprompter that follows your voice. Sigo Teleprompter is a service by J. Arriagada, an independent developer in Chile.', 'Contact: <a href="mailto:hello@sigoteleprompter.com">hello@sigoteleprompter.com</a>.'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «Videos have a watermark.».
      { titulo: 'Using Sigo for free', parrafos: ['The free version limits voice-guided reading and recording time. The first 3 videos are saved without a watermark; later ones have one. <small>Current limits appear in the app and may change.</small>'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «Monthly and yearly plans are available. You pay».
      { titulo: 'Sigo+', parrafos: ['Sigo+ removes time limits on reading and recording and lets you save videos without a watermark. There are monthly and yearly plans, and a one-time payment. You pay the price and taxes Google Play shows for your country.'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «monthly or yearly, depending on your plan.'] },».
      { titulo: 'Billing', parrafos: ['Google Play charges your Google account; Sigo does not receive or see your card details. Your subscription renews automatically until canceled: monthly or yearly, depending on your plan. The one-time payment is charged once and does not renew.'] },
      { titulo: 'Sigo+ for life', parrafos: ['With the one-time payment, Sigo+ does not expire: it is yours for as long as Sigo is available. It stays in your Google Play account and you can recover it on another Android phone with “Restore purchases”. It has no free trial. An existing subscription is not canceled automatically: cancel it in Google Play.'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «7 days free on both plans to».
      { titulo: '7-day free trial', parrafos: ['Google Play offers 7 days free on the monthly and yearly plans to new customers who have not had that subscription. Play checks eligibility and asks for a payment method. Cancel before the 7 days end and you will not pay; otherwise, recurring billing starts at the price and frequency shown at purchase.'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «Settings → “Sigo+ active · Manage”».
      { titulo: 'Canceling', parrafos: ['Cancel in Google Play → Subscriptions, or in Sigo: Settings → Sigo+ → Manage subscription. This stops renewal. Sigo+ remains available until the paid period ends, unless Google Play says otherwise. Uninstalling does not cancel.'] },
      { titulo: 'Refunds', parrafos: ['Request a Google Play refund under its policies, which depend on country, date and purchase. <a href="https://support.google.com/googleplay/answer/15574908">Read the policies</a>. If a charge fails or Sigo+ does not activate, email <a href="mailto:hello@sigoteleprompter.com">hello@sigoteleprompter.com</a>.'] },
      { titulo: 'Price changes', parrafos: ['Google Play manages notices and consent under your country’s rules. If you do not accept an increase when asked, you can cancel. <a href="https://support.google.com/googleplay/android-developer/answer/12154973">Price change rules</a>.'] },
      { titulo: 'Your scripts and videos', parrafos: ['Your scripts and videos are yours. Sigo does not claim or reuse them. You are responsible for their content and for having the rights to use it.'] },
      { titulo: 'Acceptable use', parrafos: ['Do not use Sigo illegally, to harm others, or to evade or break billing.'] },
      { titulo: 'No guarantees', parrafos: ['Speech recognition can make mistakes. Keep the text handy when reading live. Your legal rights remain.'] },
      { titulo: 'Liability', parrafos: ['We are responsible only as far as the law allows. These terms do not limit or exclude your mandatory consumer rights.'] },
      { titulo: 'Privacy and account', parrafos: ['Read the <a href="/en/privacy">Privacy Policy</a>. To delete your account and backup, visit <a href="/en/delete-account">Delete account</a>.'] },
      { titulo: 'Changes to these terms', parrafos: ['We will post changes and dates here, and notify you in the app about important changes. The effective date appears above.'] },
      { titulo: 'Governing law', parrafos: ['Chilean law applies, without taking away consumer protection rights in your country.'] }
    ]
  },


  ayuda: {
    titulo: 'Help',
    intro: 'Sigo follows your voice. You read out loud and the text keeps pace with you. Pause, and it waits.',
    escribirnos: 'How to write to us',
    secciones: [
      { enlaceGuia: true, titulo: 'Read and record', parrafos: ['Open a script and tap Read or Record. On the screen, tap the circle to start. It counts down 3 seconds and begins.'], captura: '[CAPTURA: Grabar LISTO screen, with the red circle and the 3-second countdown]' },
      { titulo: 'Pause and stop', parrafos: ['While reading or recording, Pause and Stop are hidden. Tap the text and they appear. With voice they hide on their own after a few seconds.', 'What happens during the pause stays out of the video. While paused, the trash icon discards the take. The Android back gesture stops the take and saves it.'], captura: '[CAPTURA: reading, with controls visible after tapping the text]' },
      { titulo: 'If the text gets ahead', parrafos: ['If you skip a part, drag the text with your finger to where you are. Continue from there. Before starting, you can also drag to choose where it begins.'], captura: '[CAPTURA: LISTO, with the text scrolled down]' },
      // -18-10-2026- The mode is chosen mainly on the chip of the screen before starting; Settings on the home
      // screen has it too -btn-modo-voz, btn-modo-fija-. Before:
      // { titulo: 'With voice or fixed speed', parrafos: ['In Settings, choose With voice or Fixed speed. With voice, the text follows what you say. With Fixed speed, it scrolls on its own, at the pace you choose.'], captura: '[CAPTURA: Settings panel, With voice / Fixed speed selector]' },
      { titulo: 'With your voice or fixed speed', parrafos: ['Before you start, tap the chip that says With your voice and choose With your voice or Fixed speed. You can also change it in Settings. With your voice, the text follows what you say. With Fixed speed, it scrolls on its own, at the pace you choose.'], captura: '[CAPTURA: LISTO, mode chip open with With your voice / Fixed speed]' },
      { titulo: 'The camera', parrafos: ['In Record you can see yourself Behind the text, in a Frame, or with the camera Hidden. The frame can be dragged. Flip switches cameras. Quality and Stabilize are in the take Settings panel.'], captura: '[CAPTURA: Grabar LISTO, camera panel open with Behind, Frame and Hidden]' },
      // -22-11-2026- Grabar con la cámara del teléfono requiere su propio recorrido de ayuda.
      {
        id: "ventana-flotante",
        titulo: "How to use Sigo over your phone’s camera app",
        parrafos: ["On Android, open your script in Sigo, tap <strong>Read</strong>, then select <strong>With your voice</strong> and <strong>Floating window</strong> before you start. The first time, tap <strong>Open Accessibility settings</strong>, turn on “Sigo · floating window”, and return to Sigo. Start reading, open your phone’s camera app, and record there.", "Sigo uses an accessibility service to show your script over other apps and follow your voice while you record. It doesn’t read your screen or what you type, and your voice never leaves your phone.", "The app you record with saves the video. That recording has no Sigo captions or watermark. To add Sigo captions, record in Sigo and choose them in the viewer before saving."],
        captura: "[CAPTURA: Sigo’s script in a floating window over the phone’s camera app, with recording controls visible]",
        alt: "Sigo’s script in a floating window over the phone’s camera app, with recording controls visible",
      },
      { titulo: 'Gesture control', parrafos: ['In the camera panel, turn on Gesture control. It only works with the front camera. The palm pauses or resumes. To resume, lower your hand and show it again: it counts down 3 seconds. While paused, the V ends the take.'], captura: '[CAPTURA: camera panel, Gesture control row turned on]' },
      // -web-1.9, 25-12-2026- Antes: titulo: 'Captions and filter'
      { titulo: 'Captions and filters', parrafos: ['They are chosen in the viewer, when the take ends, before saving. Each take starts with no captions. Once saved, they cannot be added. What you see is what gets saved.'], captura: '[CAPTURA: viewer of an unsaved take, with Captions and Filter visible]' },
      // -ayuda-album, 04-11-2026- Ver textos/es.js. Antes:
      // { titulo: 'Save and share', parrafos: ['Save puts it in the gallery, in Movies. Save and share opens the share menu. Repeat records again. Delete asks for confirmation.'], captura: '[CAPTURA: viewer, row with Save, Save and share, Repeat and Delete]' },
      { titulo: 'Save and share', parrafos: ['Save puts it in the gallery, in the Sigo album. Save and share opens the share menu. Repeat records again. Delete asks for confirmation.'], captura: '[CAPTURA: viewer, row with Save, Save and share, Repeat and Delete]' },
      // -portugues-sitio, 2026-10-24- Desde el #149 el botón del idioma del guion abre un menú de tres idiomas -ES, EN y
      // PT-, y «ES/EN» lo explicaba mal. Antes:
      // { titulo: 'Your scripts', parrafos: ['Tap + to create one. Paste text or open a .txt, .md or .docx file. In the editor, select text for bold, colors and highlight. What you write in brackets is a note: it shows, but it is not read. ES/EN is the language Sigo listens in.'], captura: '[CAPTURA: editor with text selected and the format bar]' },
      // -web-1.8, 23-12-2026- Antes: «What you write in brackets is a note: it shows, but it is not read.»
      { titulo: 'Your scripts', parrafos: ['Tap + to create one. Paste text or open a .txt, .md or .docx file. In the editor, select text for bold, colors and highlight. What you write in brackets or parentheses is a note: it shows, but it isn’t read and stays out of the captions. The language button -ES, EN or PT- is the language Sigo listens to you in. Tap it to pick another.'], captura: '[CAPTURA: editor with text selected and the format bar]' },
      { titulo: 'Delete and archive a script', parrafos: ['Swipe the row, hold it, or use the editor menu. Deleting shows Undo. Archived scripts are in Archived.'], captura: '[CAPTURA: script list, row menu with Archive and Delete]' },
      { titulo: 'Shortcuts', parrafos: ['Hold the Sigo icon on your phone. New script with what was copied creates a script and pastes whatever is there. Record opens Record directly with the most recent script.'], captura: '[CAPTURA: Android launcher, Sigo icon menu with the two shortcuts]' },
      { titulo: 'Settings', parrafos: ['In Settings you change the letter size, typeface, width, colors, mirror and show time. From the home screen you also change the theme and the app language.'], captura: '[CAPTURA: Settings panel from home, Reading and Appearance sections]' },
      { titulo: 'Offline', parrafos: ['The voice for your language and the gestures download once. After that they work without internet. If there is no connection the first time, Sigo says so and offers to retry.'] , captura: '[CAPTURA: offline notice when trying to read without the voice downloaded]' },
      // -sitio-cuenta, 20-10-2026- The account and the backup of the scripts -orders A and B-.
      { titulo: 'Your account and backup', parrafos: ['With your Google account, Sigo backs up your scripts and you have them on all your devices. It’s optional: without an account, Sigo works the same.', 'To sign in, open Settings from the home screen and tap Continue with Google. To sign out, tap your account at the top of Settings and choose Sign out. Your scripts stay on the phone.', 'To delete it, tap your account and choose Delete account. Your account and the cloud backup are deleted; the scripts on the phone aren’t affected.'], captura: '[CAPTURE: Settings from the home screen, with the account card at the top: signed out, Never lose a script and Continue with Google; signed in, the email and Backup complete]' },
    ]
  },
  // -quienes-somos, 20-12-2026- LA PÁGINA ABOUT: lo mismo que es.js, quienesSomos.
  quienesSomos: {
    titulo: 'About',
    queEsTitulo: 'What Sigo is',
    quienTitulo: 'Who makes it',
    fundador: 'Javier Arriagada',
    rol: 'Founder and developer',
    cargo: 'Founder',
    independiente: 'Sigo is an independent project, made in Chile.',
    porQueTitulo: 'Why it exists',
    porQue: 'Javier records videos for his YouTube channel and needed a teleprompter that would follow him while speaking and wait for him while thinking. That is how Sigo started.',
    contactoTitulo: 'Contact',
    enlacesTitulo: 'Links',
    play: 'Sigo on Google Play',
    crunchbase: 'Sigo on Crunchbase',
    fundadorFoto: ''
  },

  soporte: {
    titulo: 'Support',
    // -web-1.8, 23-12-2026- Antes: «Today it’s for Android phones.»
    queEs: 'Sigo is a teleprompter that follows your voice: you read out loud and the text keeps pace with you. Today it’s for Android phones and tablets.',
    avisa: 'If something isn’t working, write to us and tell us:',
    puntos: ['Which phone you’re using.', 'Which version of Android it runs.', 'What you were doing when it happened.']
  },

  // -sitio-cuenta, 20-10-2026- LA PÁGINA PARA BORRAR LA CUENTA SIN LA APP, que pide Google Play: cómo se hace,
  // qué se borra, que no se deshace y cuánto demora. sitio/fuente/borrar-cuenta.html, con el molde de soporte.
  borrarCuenta: {
    titulo: 'Delete your Sigo account',
    desdeLaApp: 'From the app: open Sigo, tap your account at the top of Settings, choose Delete account and confirm. Your account and the backup of your scripts in the cloud are deleted right away. This can\'t be undone. The scripts on your phone aren\'t affected.',
    sinLaApp: 'Without the app: write to us at <a href="mailto:hello@sigoteleprompter.com">hello@sigoteleprompter.com</a> from the email of your Google account, with the subject "Delete my Sigo account". We delete your account and the backup of your scripts as soon as possible, within 7 days at most, and let you know when it\'s done.',
    queSeBorra: 'What gets deleted: your Sigo account (your email, your name, the link to your profile photo and the account identifier) and the whole backup of your scripts. We don\'t keep copies.',
    // -borrar-cuenta-suscripcion, 31-10-2026- Same key as es.js. Antes: (did not exist).
    // -web-1.9, 25-12-2026- Antes: We also delete your purchase record at RevenueCat; Google keeps its own.'
    avisoSuscripcion: 'If you have Sigo+, deleting your account doesn\'t cancel your subscription. Cancel it in <a href="https://play.google.com/store/account/subscriptions">Google Play</a> to stop paying. If you made the one-time payment, your purchase stays in your Google Play account and you can restore it. We also delete your purchase record at RevenueCat; Google keeps its own.'
  },

  // THE SCRIPT ON THE PHONE. La misma idea que el de espanol y los mismos formatos. El
  // apostrofo va recto -I'm, can't-: es lo que escribe un teclado, y el guion es un guion.
  lectura: {
    guion: [
      'Today I want to tell you something **important**. In a short video or a long one, reading off a sheet of paper always shows. Now I read, I talk, and {salvia}the text follows me{/}. {ambar}No rushing.{/} {celeste}No losing my place.{/} And whatever I can\'t afford to miss, ==I mark in yellow==.',
      'If I stop to think, the text waits for me. When I start talking again, it keeps up with me. I look at the lens, not at the screen, and whoever is watching feels I\'m talking straight to them.',
      'If I pause, that stretch stays out. When I\'m done the video already has its captions. I share it just as it came out.'
    ],
    parrafosLeidos: 2,
    pausaDespuesDe: 'think,',
    // LA GRABACION REAL -la hara una traductora-: la ruta de su registro <id>.motor.txt desde
    // la carpeta Teleprompter. El registro tiene que traer este guion tal cual -el que la app
    // escribe en su cabecera-. Ver lectura.js, "LA LECTURA DEFINITIVA".
    toma: null
  }
}
