// LOS TEXTOS DEL SITIO EN ESPANOL. 27-09-2026.
//
// UNA SOLA FUENTE: armar.mjs arma las paginas de cada idioma con las mismas plantillas
// -sitio/fuente/*.html- y este archivo o textos/en.js. En las plantillas cada texto es una
// marca {{clave}}; aca esta lo que dice. Un texto nuevo va en los DOS archivos: si falta en
// uno, el armado se para y dice cual.
//
// Pueden llevar HTML -&nbsp; para que no quede una palabra sola, <span class="acento">-.
// En pantalla: espanol neutro, con tuteo y con tildes.

export default {
  // Portada aprobada del PR #165: las claves anteriores se conservan para no perder historia.
  nuevaPortada: {
    "rotuloComun": "Un teleprompter<br>común",
    "como": "Cómo funciona",
    "hablas": "Tú hablas. Sigo te sigue.",
    "esperaTitulo": "Sigo te espera.",
    "esperaTexto": "El texto avanza contigo y te espera cuando haces una&nbsp;pausa.",
    "subtitulosEscena": "Los subtítulos se crean con las palabras de tu guion y el tiempo de tu&nbsp;voz.",
    "videoKicker": "El video",
    "videoTitulo": "Del guion al video.",
    "videoTexto": "Los subtítulos se crean con las palabras de tu guion y el tiempo de tu voz.",
    "videoReproducir": "Reproducir video de Sigo",
    "videoPoster": "Vista previa del video de Sigo",
    "paraKicker": "Para qué",
    "paraTitulo": "Para tus videos, clases, charlas y&nbsp;presentaciones.",
    "paraTexto": "Lee tu guion a tu ritmo mientras grabas un video, preparas una clase o ensayas una presentación.",
    "videosTitulo": "Videos",
    // -22-11-2026- La tarjeta distingue los dos modos de grabar.
    // Antes: "videosTexto": "Graba con la cámara frontal o trasera, en vertical o en horizontal. Elige ver tu imagen detrás del texto, en un recuadro que puedes mover, u ocultarla mientras grabas.",
    "videosTexto": "Graba dentro de Sigo con la cámara frontal o trasera, en vertical u horizontal, y elige los subtítulos antes de guardar. Si prefieres grabar con la cámara de tu teléfono, usa la ventana flotante para leer el guion encima mientras el texto sigue tu voz.",
    "videosEnlace": "Cómo usar la ventana flotante",
    "videosAlt": "Guion con la cámara en un recuadro mientras grabas",
    "clasesTitulo": "Clases",
    "clasesTexto": "Prepara el guion de tu clase y léelo a tu ritmo. Si haces una pausa, el texto te espera.",
    "clasesAlt": "Guion de una clase sobre el ciclo del agua en la pantalla de lectura de Sigo",
    "presentacionesTitulo": "Presentaciones",
    "presentacionesTexto": "Ensaya tu presentación sin grabar. Lee el guion a tu ritmo, con el texto siguiendo tu voz.",
    "presentacionesAlt": "Guion de una presentación de resultados del trimestre en la pantalla de lectura de Sigo",
    "ensayosTitulo": "Ensayos",
    "ensayosTexto": "También puedes leer sin grabar, a velocidad fija, hasta que el texto te salga natural.",
    "ensayosAlt": "Lectura a velocidad fija, sin grabar",
    "appKicker": "La app de verdad",
    "appTitulo": "Lee, graba y exporta.",
    "appTexto": "Ajusta el tamaño de letra, la tipografía, el ancho y los colores. Usa negrita, colores y destacados en tu guion.",
    "galeriaEtiqueta": "Capturas de Sigo",
    "galeriaPosicion": "Posición del carrusel",
    "galeriaCaptura": "Captura {n} de {total}",
    "galeriaAlt1": "Sigo preparado para leer un guion con seguimiento de voz",
    "galeriaAlt2": "Guion con la vista de cámara en un recuadro",
    "galeriaAlt3": "Video con subtítulos y selector de estilo",
    "galeriaAlt4": "Editor de guion con los botones Leer y Grabar",
    "galeriaAlt5": "Ajustes con el modo Con la voz y la vista previa",
    "galeriaAlt6": "Ajustes de lectura a velocidad fija",
    "horizontalAlt": "Grabación en horizontal con el guion sobre la cámara",
    "horizontalTexto": "Graba de pie o de lado.",
    "guionesKicker": "Tus guiones a salvo",
    "guionesTitulo": "Tus guiones, contigo.",
    "guionesTexto": "Escribe, pega texto o importa archivos .txt, .md y .docx. Puedes usar Sigo sin iniciar sesión.",
    "guionesRespaldo": "Si quieres respaldar tus guiones y recuperarlos en otro teléfono, entra con Google.",
    "guionesAlt": "Ajustes con cuenta Google y respaldo de guiones",
    "planesTitulo": "Sigo gratis y Sigo+",
    "planesPregunta": "¿Puedo usar Sigo gratis en español y sin internet?",
    "planesSinConexion": "Sí. La primera vez necesitas conexión para descargar el idioma. Después puedes leer tu guion en español sin internet. Sigo sigue tu voz en el teléfono y puedes usarlo sin crear una cuenta.",
    "planesEnlace": "Qué incluye Sigo gratis",
    // -25-12-2026, la 1.9, con el sí de Javier- Antes: «Los videos guardados desde Sigo llevan marca de agua.».
    "planesGratis": "Con Sigo gratis, cada lectura por voz, también en la ventana flotante, y cada grabación dentro de Sigo tienen un tiempo máximo. Tus 3 primeros videos se guardan sin marca de agua; los siguientes la llevan. En la app ves los límites vigentes, que pueden cambiar.",
    "planesPlus": "Con Sigo+ puedes leer por voz y grabar dentro de Sigo sin límite de tiempo, y guardar tus videos sin marca de agua.",
    "planesTerminos": "Consulta las condiciones de Sigo y Sigo+",
    // Única mención de la plataforma: cuando salga la versión para iPhone se cambia aquí
    "disponibilidad": "Disponible en Android.",
    "cierreDisponible": "Pronto en Google Play",
    "cierreInvita": "Prueba Sigo antes que nadie. Escríbenos con el correo de tu cuenta de Google y te enviamos la invitación.",
    "cerrar": "Cerrar",
    "muestra": "Aa",
    "contadorInicio": "1",
    "contadorTotal": "/ 6",
    "marca": "Sigo",
    "copyright": "© Sigo",
    "playAlt": "Descargar en Google Play",
    "playBoton": "Descargar en Google Play",
    "playAviso": "Google Play y el logotipo de Google Play son marcas de Google LLC.",
    // -quienes-somos, 20-12-2026- El enlace discreto a Quiénes somos, en el cierre de la portada.
    "quienesSomos": "Quién hace Sigo",
    // -22-11-2026- La descripción breve coincide con la ficha de Play de este idioma.
    // Antes: "metaPublicada": "Sigo es el teleprompter que sigue tu voz: lees en voz alta y el texto avanza contigo. Si te detienes, te espera.",
    "metaPublicada": "Tú hablas, Sigo te sigue. Si te detienes, el texto te espera.",
    "ogPublicada": "El teleprompter que sigue tu voz.",
    "activos": "/activos/es"
},
  // Una ruta vacía omite el video: no se ofrece audio español en otro idioma.
  // -web-1.8, 23-12-2026- El video de la 1.8. Antes: "/activos/video/sigo-version-google-play-es.mp4"
  video: { archivo: "/activos/video/sigo-1-8-es.mp4" },
  // -web-1.8, 23-12-2026- La portada nueva. Textos de CONTENIDO.md -Formacion-, sacados de la ficha 1.8 aprobada.
  web18: {
    // El guion de la escena 6: las frases de «Te ayudo a empezar» de la app; {0} a {3} son los huecos.
    f1: 'Te quiero mostrar {0}.', f2: 'Con esto puedes {1}.', f3: 'Lo recomiendo para {2}.', f4: 'Lo mejor: {3}.', f5: 'Si te interesa, escríbeme.',
    mk1: 'Te quiero mostrar', mk2: 'mi curso de fotografía.', mk3nota: '[sonríe]', mk3: 'Lo mejor:', mk4: 'se aprende en un fin de semana.', mk5: 'Si te interesa, escríbeme.',
    // El cartel del video, y la frase que va en su lugar en un idioma sin video.
    cartel: '/activos/es/cartel-1-8.webp', videoFrase: '',
    pregunta1: '¿No sabes', pregunta2: 'qué decir?',
    preguntaTexto: 'Responde cuatro preguntas y tu guion queda escrito, listo para cambiarlo a tu&nbsp;gusto.',
    saltar: 'Saltar',
    q1: '¿Qué vas a mostrar?', q2: '¿Qué logras con esto?', q3: '¿A quién se lo recomiendas?', q4: '¿Qué tiene de especial?',
    r1: 'mi curso de fotografía', r2: 'sacar mejores fotos', r3: 'quienes recién empiezan', r4: 'se aprende en un fin de semana',
    h1: 'qué es', h2: 'hacer qué', h3: 'quién', h4: 'qué tiene de especial',
    marca1: 'Marca', marca2: 'lo importante.',
    marcaTexto: 'Negrita, colores y destacados. Tus notas entre corchetes o paréntesis no se leen ni salen en los&nbsp;subtítulos.',
    graba1: 'Graba', graba2: 'mientras lees.',
    grabaTexto: 'Cámara frontal o trasera, en vertical u horizontal, y lo que pausas queda fuera del&nbsp;video.',
    grabaAlt: 'Sigo grabando: el guion avanza en grande y la cámara va en un recuadro pequeño',
    encima1: 'Encima', encima2: 'de tu cámara.',
    encimaTexto: 'Lee tu guion sobre la cámara de tu teléfono u otra app, y el texto sigue tu&nbsp;voz.',
    encimaAlt: 'La ventana flotante de Sigo con el guion, sobre una cámara que está grabando',
    para: 'Para videos, clases, charlas y presentaciones.',
    guia: 'Cómo grabarte leyendo un guion',
    parar: 'Detener el movimiento', seguir: 'Seguir el movimiento',
    gratis: 'Empieza gratis.',
    gratis1: 'Sin cuenta ni suscripción.',
    // -25-12-2026, la 1.9, con el sí de Javier- Antes: «con límite de tiempo por sesión y marca de agua. En la app».
    gratis2: 'Lees con tu voz y grabas, con límite de tiempo por sesión. Tus 3 primeros videos salen sin marca de agua. En la app ves los límites vigentes, que pueden cambiar.',
    gratis3: 'A velocidad fija y sin cámara, lees sin límite de&nbsp;tiempo.',
    plus: 'Con Sigo+, sin límites.',
    plus1: 'Lees con tu voz y grabas sin límite de&nbsp;tiempo.',
    plus2: 'Tus videos se guardan sin marca de&nbsp;agua.',
    // -25-12-2026, la 1.9, con el sí de Javier- Antes: «plus3: 'Planes mensual y anual. Las».
    plus3: 'Planes mensual y anual, o un pago único. Las condiciones se ven antes de&nbsp;contratar.',
    guionesTexto: 'Escribe, pega texto o importa archivos .txt, .md y .docx. Si quieres respaldarlos y recuperarlos en otro teléfono, entra con&nbsp;Google.'
  },
  idioma: 'es',
  // og:locale y hreflang
  locale: 'es_ES',
  // Donde vive cada pagina en este idioma. armar.mjs las escribe con cleanUrls: /privacidad
  // se sirve de privacidad.html.
  // -sitio-cuenta, 20-10-2026- Suma la página para borrar la cuenta. Antes:
  // rutas: { portada: '/', privacidad: '/privacidad', soporte: '/soporte', ayuda: '/ayuda' },
  // -quienes-somos, 20-12-2026- Suma la página Quiénes somos. Antes:
  // rutas: { guia: '/grabar-video-leyendo-un-guion', portada: '/', privacidad: '/privacidad', terminos: '/terminos', soporte: '/soporte', ayuda: '/ayuda', borrarCuenta: '/borrar-cuenta' },
  rutas: { guia: '/grabar-video-leyendo-un-guion', portada: '/', privacidad: '/privacidad', terminos: '/terminos', soporte: '/soporte', ayuda: '/ayuda', borrarCuenta: '/borrar-cuenta', quienesSomos: '/quienes-somos' },

  guia: {
    "titulo": "Cómo grabarte con el celular mientras lees un guion",
    "intro": "Puedes grabar dentro de Sigo y añadir subtítulos, o leer el guion sobre la cámara de tu teléfono con la ventana flotante.",
    "dentro": "Grabar dentro de Sigo",
    "preparar": "Abre tu guion y toca <strong>Grabar</strong>. Elige <strong>Con la voz</strong> y coloca el teléfono a la altura de los ojos. Acerca el texto al lente para que puedas mirar a cámara mientras lees.",
    "guardar": "Toca el círculo para iniciar la cuenta de tres segundos. Cuando termines, elige los subtítulos en el visor si quieres incluirlos y guarda la toma.",
    "camara": "Grabar con la cámara de tu teléfono",
    "flotar": "En Android, abre el guion en Sigo y toca <strong>Leer</strong>. Elige <strong>Con la voz</strong> y <strong>Ventana flotante</strong>. La primera vez, activa el servicio de accesibilidad de Sigo siguiendo las instrucciones de la app.",
    "grabar": "Inicia la lectura, abre tu cámara y empieza a grabar desde ahí. La cámara guarda el video sin subtítulos ni marca de agua de Sigo.",
    "enlaceAyuda": "Cómo configurar la ventana flotante"
  },

  meta: {
    // -22-11-2026- Primera propuesta de título de la portada, con disponibilidad en el nombre.
    // Antes: titulo: 'Sigo — Teleprompter de voz',
    // decisión de Javier, 22-11-2026: sin plataforma, por la futura versión para iPhone
    // Antes: titulo: "Sigo — Teleprompter de voz para Android",
    titulo: 'Sigo — Teleprompter de voz',
    descripcion: 'Sigo es el teleprompter que sigue tu voz: lees en voz alta y el texto avanza contigo. Si te detienes, te espera. Pronto en Google Play.',
    ogDescripcion: 'El teleprompter que sigue tu voz. Pronto en Google Play.',
    privacidadTitulo: 'Privacidad — Sigo',
    terminosTitulo: 'Términos de uso — Sigo',
    terminosDescripcion: 'Qué incluye Sigo gratis y Sigo+, cómo se cobra y cómo cancelar.',
    // -sitio-cuenta, 20-10-2026- Ya no todo queda en el teléfono: con sesión, los guiones tienen copia en la nube.
    // Antes: privacidadDescripcion: 'Cómo trata Sigo tus guiones, tus tomas y tu voz: todo queda en tu teléfono.',
    privacidadDescripcion: 'Cómo trata Sigo tus guiones, tus tomas, tu voz y tu cuenta.',
    soporteTitulo: 'Soporte — Sigo',
    soporteDescripcion: 'Cómo avisar un problema con Sigo, el teleprompter que sigue tu voz.',
    ayudaTitulo: 'Ayuda — Sigo',
    ayudaDescripcion: 'Cómo se usa Sigo: leer, grabar, pausar, subtítulos y más.',
    borrarCuentaTitulo: 'Borrar cuenta — Sigo',
    borrarCuentaDescripcion: 'Cómo borrar tu cuenta de Sigo y la copia de seguridad de tus guiones, desde la app o sin ella.',
    // -quienes-somos, 20-12-2026- La página nueva. Sin el nombre: el nombre vive solo en quienesSomos.fundador.
    quienesSomosTitulo: 'Quiénes somos — Sigo',
    quienesSomosDescripcion: 'Quién hace Sigo, el teleprompter que sigue tu voz, por qué existe y cómo escribirnos.'
  },

  selector: { etiqueta: 'Idioma' },
  escenario: 'Sigo, escena por escena',
  capitulosEtiqueta: 'Capítulos',
  inicio: 'Sigo, inicio',

  // -22-11-2026- Decisión de Javier: la frase de marca vuelve a su redacción original.
  // Antes: entrada: { titular: 'El teleprompter que sigue&nbsp;tu&nbsp;voz.' },
  // Antes: entrada: { titular: "El teleprompter para Android que sigue tu voz." },
  entrada: { titular: 'El teleprompter que sigue&nbsp;tu&nbsp;voz.' },

  e1: { capitulo: 'Leer', titular: 'Sigue tu voz.', bajada: 'Hablas y el texto avanza contigo. Sin tocar nada.' },
  e2: { capitulo: 'Te espera', titular: 'Los demás corren. <span class="acento">Sigo te espera.</span>', bajada: 'Si te detienes a pensar, el texto espera. Cuando vuelves a hablar, sigue contigo.' },
  e3: { capitulo: 'Tu guion', titular: 'Tu guion, con intención.', bajada: 'Marca lo que quieres decir con fuerza. Pinta los cambios de tono. Destaca lo que no se te puede pasar.' },
  e4: { capitulo: 'Grabar', titular: 'Mirando al lente.', bajada: 'El texto queda bajo la cámara: miras al lente, no a la pantalla. Pausa cuando quieras y la pausa no queda en el video. Lejos del teléfono, pausa con la palma.' },
  e5: { capitulo: 'Tu video', titular: 'Subtítulos, al ritmo de tu voz.', bajada: 'Al terminar, tu video lleva subtítulos al ritmo de tu voz y el filtro que elijas. Lo que ves es lo que se guarda.' },
  // -tarea 104- Desde la tarea 104 ninguna voz viene con la instalación: se baja sola, una vez, al abrir
  // Sigo. La bajada lo dice. Antes: bajada: 'Funciona sin internet. Tu voz no sale del teléfono.'
  e6: { capitulo: 'Sin internet', titular: 'Sin internet.', bajada: 'La voz de tu idioma se baja sola la primera vez que abres Sigo. Después funciona sin internet, y tu voz no sale del teléfono.' },

  // Los tres estilos de subtitulos de la aplicacion. La pagina los usa tambien en la etiqueta
  // que va sobre el video -escenas.js, por el JSON-.
  // -web-1.9, 25-12-2026- Tres de los siete estilos de la app 1.9, con sus nombres de src/textos/es.ts. Antes:
  // estilos: { amarillo: 'Amarillo', rojo: 'Rojo', formal: 'Formal' },
  estilos: { palabra: 'Palabra', luz: 'Luz', editorial: 'Editorial' },

  tarjetas: {
    espera: 'Te detuviste: el texto espera',
    corre: 'El otro sigue corriendo',
    negrita: 'Negrita',
    ambar: 'Ámbar',
    celeste: 'Celeste',
    salvia: 'Verde',
    destacado: 'Destacado',
    lente: 'El renglón queda bajo el lente',
    camara: 'La cámara, detrás del texto',
    avion: 'Modo avión. El texto sigue.'
  },

  // Lo que se lee dentro de los telefonos.
  telefono: {
    sigo: 'Sigo',
    comun: 'Un teleprompter común',
    espera: 'Te espera',
    escapa: 'Se te escapó',
    avion: 'Modo avión'
  },

  cierre: { frase: 'El teleprompter que sigue tu&nbsp;voz.', disponible: 'Pronto en Google Play.' },

  // -sitio-cuenta, 20-10-2026- Suma Borrar cuenta. Antes:
  // pie: { privacidad: 'Privacidad', soporte: 'Soporte', ayuda: 'Ayuda' },
  // -quienes-somos, 20-12-2026- La línea «Hecho en Chile por …» del pie, con el enlace a Quiénes somos. {nombre}
  // sale de quienesSomos.fundador: el nombre está una sola vez. Antes:
  // pie: { privacidad: 'Privacidad', terminos: 'Términos', soporte: 'Soporte', ayuda: 'Ayuda', borrarCuenta: 'Borrar cuenta' },
  pie: { privacidad: 'Privacidad', terminos: 'Términos', soporte: 'Soporte', ayuda: 'Ayuda', borrarCuenta: 'Borrar cuenta', hechoEn: 'Hecho en Chile por {nombre}', quienesSomos: 'Quiénes somos' },

  // EL CORREO DE CONTACTO de cada idioma -Javier, 07-10-2026-: en espanol hola@, en ingles
  // hello@. Los dos reciben. Lo usan el pie, privacidad, soporte y la invitacion a probar.
  correo: 'hola@sigoteleprompter.com',

  // LA INVITACION A PROBAR SIGO -franja de arriba y seccion #prueba de la portada, Javier,
  // 07-10-2026-. La regla de la tarea 98 que no dejaba hablar de prueba, testers ni
  // lanzamiento queda sin efecto SOLO para esta franja y esta seccion; el resto del sitio la
  // sigue. El correo va entre antesDelCorreo y despuesDelCorreo, como enlace: sale de correo.
  prueba: {
    // -franja, 01-11-2026- Javier. Antes: franja: 'Sigo está en prueba.', franjaAccion: 'Sé de los primeros en usarlo&nbsp;→',
    franjaAccion: 'Sé uno de los primeros en probarlo&nbsp;→',
    cerrar: 'Cerrar aviso',
    titulo: 'Prueba Sigo antes que nadie',
    antesDelCorreo: 'Estamos invitando a un grupo pequeño a usar Sigo en Android antes del lanzamiento. Escríbenos a',
    despuesDelCorreo: 'con el correo de tu cuenta de Google y te enviamos la invitación.'
  },

  privacidad: {
    titulo: 'Privacidad',
    puntos: [
      // -sitio-cuenta, 20-10-2026- Con sesión hay copia en la nube. Antes: 'Tus guiones viven en tu teléfono.',
      'Tus guiones viven en tu teléfono.<small>Si inicias sesión, también hay una copia de seguridad en la nube: ver más abajo.</small>',
      'Tus tomas también.<small>Si guardas una en la galería, queda ahí.</small>',
      'Sigo usa el micrófono para seguir tu voz.<small>El reconocimiento de voz corre en el teléfono. El audio no se manda a ningún servidor.</small>',
      'Sigo usa la cámara cuando la enciendes para grabarte.<small>El video se guarda en tu teléfono y no sale de ahí.</small>',
      'Los gestos se reconocen en el teléfono.<small>Ninguna imagen sale de él.</small>',
      // Antes: 'Sigo no envía estadísticas de uso.'
      // Antes: 'Sigo no usa Firebase Analytics ni Firebase Remote Config. Firebase se usa para iniciar sesión y guardar la copia de tus guiones; esos servicios transmiten los datos técnicos necesarios para funcionar.'
      // -analytics-embudo, 30-11-2026, decisión de Javier- Sigo ahora usa Firebase Analytics -el embudo y el ID de publicidad para Google Ads-; el <small> ya no puede decir que el ID no identifica un dispositivo junto al ID de publicidad. Antes -hasta el 30-11-2026-: 'Sigo no usa Firebase Analytics. Usa Firebase Remote Config para recibir los límites de tiempo de la versión gratis.<small>Firebase recibe un ID de instalación (FID) para elegir qué valores de configuración devuelve a Sigo. Ese ID distingue una instalación y, por sí solo, no identifica a una persona ni a un dispositivo físico. <a href="https://firebase.google.com/support/privacy">Más información sobre privacidad en Firebase</a>.</small>'
      // -consentimiento-ue, 01-12-2026, decisión de Javier- La frase de Firebase se parte en dos: lo que recibe Firebase y lo que hace Google Ads, que ahora incluye los anuncios personalizados -remarketing-, y entra el permiso en Europa -el aviso de la app-. Antes: 'Firebase recibe un ID de instancia de la app y el ID de publicidad del teléfono, y Google Ads los usa para medir los anuncios de Sigo.'
      // -revisión del 188, 01-12-2026, frase aprobada por Javier- Vuelve «o de usar tus datos para anuncios» de la orden y se nombra la fila. Antes: 'antes de medir, y puedes cambiar tu respuesta cuando quieras en Ajustes, en Acerca de Sigo.'
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «si se termina una lectura o una grabación y si».
      // -web-1.9, 25-12-2026- Antes: también usa Firebase Remote Config para recibir los límites de tiempo de la versión gratis.
      'Sigo usa Firebase Analytics para saber cómo se usa la app: si se abre, si se da el permiso del micrófono, si se termina una lectura o una grabación, si se guarda o se comparte un video, con su duración aproximada y si lleva marca de agua, y si se ve o se contrata Sigo+. Analytics también registra por su cuenta datos técnicos y de uso: el modelo del teléfono, las versiones de Android y de la app, el país aproximado, el tiempo de uso y las compras hechas en Google Play. Firebase recibe un ID de instancia de la app y el ID de publicidad del teléfono. Google Ads los usa para medir los anuncios de Sigo y para mostrar anuncios personalizados de Sigo a quienes ya la usaron. Si estás en el Espacio Económico Europeo, el Reino Unido o Suiza, Sigo te pide permiso antes de medir o de usar tus datos para anuncios, y puedes cambiar tu respuesta cuando quieras en Ajustes, en Acerca de Sigo, «Privacidad y anuncios». Solo el ID de publicidad lo puedes restablecer o borrar, en los ajustes de Android. Firebase nunca recibe tu voz, el audio, tus guiones ni tus videos. Sigo también usa Firebase Remote Config para recibir la configuración de la versión gratis, como los límites de tiempo y cuántos videos se guardan sin marca de agua.<small>El ID de instancia lo crea Analytics en tu teléfono y cambia si reinstalas Sigo o borras sus datos. Remote Config usa otro, el ID de instalación (FID), para elegir qué valores de configuración devuelve a Sigo. Ninguno de los dos lleva tu nombre ni tu correo. El ID de publicidad, en cambio, identifica a tu teléfono ante los servicios de publicidad hasta que lo restableces o lo borras. <a href="https://firebase.google.com/support/privacy">Más información sobre privacidad en Firebase</a>.</small>',
      // -sitio-cuenta, 20-10-2026- Ya no es cierto: hay cuenta, opcional. Antes: 'Sigo no tiene cuentas.',
      'Iniciar sesión con Google es opcional.<small>Sigo funciona completo sin cuenta.</small>',
      // -sitio-cuenta, 20-10-2026- El inicio de sesión y la copia de seguridad -órdenes A y B-.
      'Si inicias sesión con Google, Sigo recibe tu correo, tu nombre y un identificador de cuenta.<small>Firebase guarda también el enlace a tu foto de perfil de Google, que Sigo no usa ni muestra.</small>',
      'La copia de seguridad de tus guiones se guarda en Firebase, de Google, en la región de Santiago de Chile.<small>Tus guiones viajan cifrados, y ninguna otra cuenta puede leerlos.</small>',
      'Firebase registra la dirección IP para frenar abusos.',
      'Si compras Sigo+, Google Play procesa el pago. Sigo no recibe ni ve los datos de tu tarjeta.',
      // -analytics-embudo, 30-11-2026- RevenueCat ahora recibe el ID de instancia de Firebase y le manda a Firebase las pruebas y las compras. Antes -hasta el 30-11-2026-: 'RevenueCat comprueba si Sigo+ está activa.<small>Para hacerlo, procesa el historial de compras y el identificador que usa la app: el UID de Firebase si iniciaste sesión, o un identificador anónimo de RevenueCat si no. Sigo no le envía tu nombre ni tu correo. RevenueCat puede recibir datos de moneda y configuración regional para mostrar la oferta. <a href="https://www.revenuecat.com/privacy-policy">Lee la política de privacidad de RevenueCat</a>.</small>'
      'RevenueCat comprueba si Sigo+ está activa.<small>Para hacerlo, procesa el historial de compras y el identificador que usa la app: el UID de Firebase si iniciaste sesión, o un identificador anónimo de RevenueCat si no. Sigo también le pasa el ID de instancia de Firebase Analytics, y RevenueCat le envía a Firebase, con ese ID, las pruebas, las compras y los demás cambios de tu suscripción a Sigo+, para que Google Ads mida los anuncios. Sigo no le envía tu nombre ni tu correo. RevenueCat puede recibir datos de moneda y configuración regional para mostrar la oferta. <a href="https://www.revenuecat.com/privacy-policy">Lee la política de privacidad de RevenueCat</a>.</small>',
      'Los videos nunca salen del teléfono.',
      'Para borrar tu cuenta y la copia de seguridad de tus guiones: <a href="/borrar-cuenta">sigoteleprompter.com/borrar-cuenta</a>.',
      'Este sitio no usa cookies de seguimiento ni analítica.'
    ],
    contacto: 'Si tienes una pregunta, escríbenos.'
  },

  terminos: {
    titulo: 'Términos de uso',
    // -publicado el 26-10-2026, con el sí de Javier- Antes: vigencia: 'Vigentes desde el &#123;&#123;FECHA&#125;&#125;',
    // -25-12-2026, la 1.9, con el sí de Javier- Antes: «vigencia: 'Vigentes desde el 26 de octubre de 2026'».
    vigencia: 'Vigentes desde el 25 de diciembre de 2026',
    secciones: [
      { titulo: 'Quién ofrece Sigo', parrafos: ['Sigo es un teleprompter para Android que sigue tu voz. Sigo Teleprompter es un servicio de J. Arriagada, desarrollador independiente en Chile.', 'Contacto: <a href="mailto:hola@sigoteleprompter.com">hola@sigoteleprompter.com</a>.'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «Sus videos llevan marca de agua.».
      { titulo: 'Usar Sigo gratis', parrafos: ['La versión gratis limita el tiempo de lectura por voz y grabación. Los 3 primeros videos se guardan sin marca de agua y los siguientes la llevan. <small>En la app ves los límites vigentes; pueden cambiar.</small>'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «Hay planes mensual y anual. Pagas».
      { titulo: 'Sigo+', parrafos: ['Sigo+ permite leer y grabar sin límites de tiempo y guardar videos sin marca de agua. Hay planes mensual y anual, y un pago único. Pagas el precio e impuestos que Google Play muestra para tu país.'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «cada mes o año, según el plan.'] },».
      { titulo: 'El cobro', parrafos: ['Google Play cobra en tu cuenta de Google; Sigo no recibe ni ve los datos de tu tarjeta. La suscripción se renueva automáticamente hasta cancelar: cada mes o año, según el plan. El pago único se cobra una sola vez: no se renueva.'] },
      { titulo: 'Sigo+ para siempre', parrafos: ['Con el pago único, Sigo+ no vence: lo tienes mientras Sigo esté disponible. Queda en tu cuenta de Google Play y lo recuperas en otro teléfono Android con «Restaurar compras». No tiene prueba gratis. Si ya tienes una suscripción, no se cancela sola: cancélala en Google Play.'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «7 días gratis en ambos planes a».
      { titulo: 'Prueba gratis de 7 días', parrafos: ['Google Play ofrece 7 días gratis en los planes mensual y anual a clientes nuevos sin esa suscripción, según su verificación de elegibilidad. Pide un medio de pago. Si cancelas antes de terminar los 7 días, no pagas; si no, empieza el cobro recurrente al precio y frecuencia mostrados al comprar.'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «Ajustes → «Sigo+ activo · Administrar»».
      { titulo: 'Cancelar', parrafos: ['Cancela en Google Play → Suscripciones o en Sigo: Ajustes → Sigo+ → Administrar suscripción. Evitas la renovación y mantienes Sigo+ hasta terminar lo pagado, salvo indicación de Google Play. Desinstalar no cancela.'] },
      { titulo: 'Reembolsos', parrafos: ['Solicita reembolso a Google Play según sus políticas, que dependen del país, fecha y compra. <a href="https://support.google.com/googleplay/answer/15574908">Consulta las políticas</a>. Si falla el cobro o Sigo+ no se activa, escribe a <a href="mailto:hola@sigoteleprompter.com">hola@sigoteleprompter.com</a>.'] },
      { titulo: 'Cambios de precio', parrafos: ['Google Play gestiona avisos y consentimiento según las reglas de tu país. Si no aceptas un aumento cuando te lo solicite, puedes cancelar. <a href="https://support.google.com/googleplay/android-developer/answer/12154973">Reglas de cambios de precio</a>.'] },
      { titulo: 'Tus guiones y videos', parrafos: ['Tus guiones y videos son tuyos. Sigo no los reclama ni reutiliza. Tú respondes por lo que lees, grabas y publicas y por tener los derechos necesarios.'] },
      { titulo: 'Uso correcto', parrafos: ['No uses Sigo para fines ilegales, dañar a otros ni evadir o romper el cobro.'] },
      { titulo: 'Sin garantías', parrafos: ['El reconocimiento de voz puede equivocarse. Al leer en vivo, ten el texto a mano. Esto no limita tus derechos legales.'] },
      { titulo: 'Responsabilidad', parrafos: ['Respondemos hasta donde lo permita la ley. Estos términos no limitan ni excluyen tus derechos obligatorios como consumidor.'] },
      { titulo: 'Privacidad y cuenta', parrafos: ['Lee la <a href="/privacidad">Política de privacidad</a>. Para borrar tu cuenta y la copia de seguridad, visita <a href="/borrar-cuenta">Borrar cuenta</a>.'] },
      { titulo: 'Cambios a estos términos', parrafos: ['Publicaremos aquí cada cambio con fecha. Avisaremos en la app sobre cambios importantes. La vigencia aparece al inicio.'] },
      { titulo: 'Ley aplicable', parrafos: ['Rige la ley de Chile, sin quitarte los derechos de protección al consumidor de tu país.'] }
    ]
  },


  ayuda: {
    titulo: 'Ayuda',
    intro: 'Sigo sigue tu voz. Lees en voz alta y el texto avanza contigo. Si te detienes, te espera.',
    escribirnos: 'Cómo escribirnos',
    secciones: [
      { enlaceGuia: true, titulo: 'Leer y grabar', parrafos: ['Abre un guion y toca Leer o Grabar. En la pantalla, toca el círculo para empezar. Cuenta 3 segundos y empieza.'], captura: '[CAPTURA: pantalla LISTO de Grabar, con el círculo rojo y la cuenta de 3]', imagen: 'leer-y-grabar.webp', alt: 'Grabar, antes de empezar: el guion, los controles y el círculo rojo' },
      { titulo: 'Pausar y parar', parrafos: ['Al leer o grabar, Pausa y Parar están ocultos. Toca el texto y aparecen. Con la voz se ocultan solos a los pocos segundos.', 'Lo que pasa durante la pausa no queda en el video. En pausa, el tacho descarta la toma. El gesto de atrás de Android detiene la toma y la guarda.'], captura: '[CAPTURA: leyendo, con los controles a la vista después de tocar el texto]', imagen: 'pausar-y-parar.webp', alt: 'Leyendo, con Pausa y Parar a la vista después de tocar el texto' },
      { titulo: 'Si el texto se adelanta', parrafos: ['Si te saltas una parte, arrastra el texto con el dedo hasta donde vas. Sigue desde ahí. Antes de empezar, también se arrastra para elegir desde dónde parte.'], captura: '[CAPTURA: LISTO, con el texto desplazado hacia abajo]', imagen: 'si-el-texto-se-adelanta.webp', alt: 'El texto arrastrado con el dedo para empezar más adelante' },
      // -18-10-2026- El modo se elige sobre todo en la ficha de la pantalla de antes de empezar; Ajustes de la
      // portada también lo trae -btn-modo-voz, btn-modo-fija-. Antes:
      // { titulo: 'Con la voz o con velocidad fija', parrafos: ['En Ajustes, elige Con la voz o Velocidad fija. Con la voz, el texto sigue lo que dices. Con Velocidad fija, sube solo, al ritmo que eliges.'], captura: '[CAPTURA: panel de Ajustes, selector Con la voz / Velocidad fija]' },
      { titulo: 'Con la voz o con velocidad fija', parrafos: ['Antes de empezar, toca la ficha que dice Con la voz y elige Con la voz o Velocidad fija. También se cambia en Ajustes. Con la voz, el texto sigue lo que dices. Con Velocidad fija, sube solo, al ritmo que eliges.'], captura: '[CAPTURA: LISTO, ficha del modo abierta con Con la voz / Velocidad fija]', imagen: 'con-la-voz-o-velocidad-fija.webp', alt: 'La ficha del modo abierta, con Con la voz y Velocidad fija' },
      { titulo: 'La cámara', parrafos: ['En Grabar puedes verte Detrás del texto, en un Recuadro, o con la cámara Oculta. El recuadro se arrastra. Voltear cambia de cámara. Calidad y Estabilizar están en el panel de Ajustes de la toma.'], captura: '[CAPTURA: LISTO de Grabar, panel de cámara abierto con Detrás, Recuadro y Oculta]', imagen: 'la-camara.webp', alt: 'El panel de la cámara, con Detrás, Recuadro y Oculta' },
      // -22-11-2026- Grabar con la cámara del teléfono requiere su propio recorrido de ayuda.
      {
        id: "ventana-flotante",
        titulo: "Cómo usar Sigo encima de la cámara de tu teléfono",
        parrafos: ["En Android, abre tu guion en Sigo, toca <strong>Leer</strong> y elige <strong>Con la voz</strong> y <strong>Ventana flotante</strong> antes de empezar. La primera vez, toca <strong>Abrir Accesibilidad</strong>, activa «Sigo · ventana flotante» y vuelve a Sigo. Inicia la lectura, abre la cámara de tu teléfono y graba con esa app.", "Sigo usa un servicio de accesibilidad para mostrar tu texto sobre otras apps y seguir tu voz mientras grabas. No lee tu pantalla ni lo que escribes, y tu voz no sale del teléfono.", "La app que usas para grabar guarda el video. Esa toma queda sin subtítulos ni marca de agua de Sigo. Para añadir subtítulos de Sigo, graba dentro de Sigo y elígelos en el visor antes de guardar."],
        captura: "[CAPTURA: Guion de Sigo en una ventana flotante sobre la cámara del teléfono, con los controles de grabación visibles]",
        imagen: "ventana-flotante-es.webp",
        alt: "Guion de Sigo en una ventana flotante sobre la cámara del teléfono, con los controles de grabación visibles",
        ancho: 540,
        alto: 1200,
      },
      { titulo: 'Control por gestos', parrafos: ['En el panel de la cámara, enciende Control por gestos. Solo funciona con la cámara frontal. La palma pausa o sigue. Para seguir, baja la mano y muéstrala de nuevo: cuenta 3 segundos. En pausa, la V termina la toma.'], captura: '[CAPTURA: panel de cámara, fila Control por gestos encendida]' },
      // -web-1.9, 25-12-2026- Antes: titulo: 'Subtítulos y filtro'
      { titulo: 'Subtítulos y filtros', parrafos: ['Se eligen en el visor, al terminar la toma, antes de guardar. Cada toma parte sin subtítulos. Una vez guardada, ya no se pueden poner. Lo que ves es lo que se guarda.'], captura: '[CAPTURA: visor de una toma sin guardar, con Subtítulos y Filtro a la vista]' },
      // -ayuda-album, 04-11-2026- «Películas» no era exacto: la app guarda en Movies/Sigo
      // -CamaraNativaPlugin.java, RELATIVE_PATH-, y la galería lo muestra como el álbum «Sigo». Igual que
      // galeriaGuardada en src/textos/es.ts, del 01-11. Antes:
      // { titulo: 'Guardar y compartir', parrafos: ['Guardar la deja en la galería, en Películas. Guardar y compartir abre el menú de compartir. Repetir vuelve a grabar. Borrar pide confirmación.'], captura: '[CAPTURA: visor, fila con Guardar, Guardar y compartir, Repetir y Borrar]' },
      { titulo: 'Guardar y compartir', parrafos: ['Guardar la deja en la galería, en el álbum Sigo. Guardar y compartir abre el menú de compartir. Repetir vuelve a grabar. Borrar pide confirmación.'], captura: '[CAPTURA: visor, fila con Guardar, Guardar y compartir, Repetir y Borrar]' },
      // -portugues-sitio, 2026-10-24- Desde el #149 el botón del idioma del guion abre un menú de tres idiomas -ES, EN y
      // PT-, y «ES/EN» lo explicaba mal. Antes:
      // { titulo: 'Tus guiones', parrafos: ['Toca + para crear uno. Pega texto o abre un archivo .txt, .md o .docx. En el editor, selecciona texto para negrita, colores y destacado. Lo que escribes entre corchetes es una nota: se ve, pero no se lee. ES/EN es el idioma en que Sigo escucha.'], captura: '[CAPTURA: editor con texto seleccionado y la barra de formato]', imagen: 'tus-guiones.webp', alt: 'El editor con texto seleccionado y la barra de formato arriba' },
      // -web-1.8, 23-12-2026- Antes: «Lo que escribes entre corchetes es una nota: se ve, pero no se lee.»
      { titulo: 'Tus guiones', parrafos: ['Toca + para crear uno. Pega texto o abre un archivo .txt, .md o .docx. En el editor, selecciona texto para negrita, colores y destacado. Lo que escribes entre corchetes o paréntesis es una nota: se ve, pero no se lee ni sale en los subtítulos. El botón del idioma -ES, EN o PT- es el idioma en que Sigo te escucha. Tócalo para elegir otro.'], captura: '[CAPTURA: editor con texto seleccionado y la barra de formato]', imagen: 'tus-guiones.webp', alt: 'El editor con texto seleccionado y la barra de formato arriba' },
      { titulo: 'Borrar y archivar un guion', parrafos: ['Desliza la fila, mantenla apretada, o usa el menú del editor. Al borrar sale Deshacer. Los archivados se ven en Archivados.'], captura: '[CAPTURA: lista de guiones, menú de una fila con Archivar y Borrar]', imagen: 'borrar-y-archivar.webp', alt: 'El menú de un guion, con Archivar y Borrar' },
      { titulo: 'Accesos directos', parrafos: ['Mantén apretado el ícono de Sigo en el teléfono. Nuevo guion con lo copiado crea un guion y pega lo que haya. Grabar abre directo en Grabar el guion más reciente.'], captura: '[CAPTURA: lanzador de Android, menú del ícono de Sigo con los dos accesos]' },
      { titulo: 'Ajustes', parrafos: ['En Ajustes cambias la letra, la tipografía, el ancho, los colores, el espejo y mostrar tiempo. Desde la portada también cambias el tema y el idioma de la app.'], captura: '[CAPTURA: panel de Ajustes desde la portada, secciones Lectura y Apariencia]', imagen: 'ajustes.webp', alt: 'Ajustes desde la portada: lectura, pantalla y apariencia' },
      { titulo: 'Sin conexión', parrafos: ['La voz de tu idioma y los gestos se bajan una vez. Después funcionan sin internet. Si no hay conexión la primera vez, Sigo lo avisa y ofrece reintentar.'] , captura: '[CAPTURA: aviso de sin conexión al intentar leer sin la voz bajada]' },
      // -sitio-cuenta, 20-10-2026- La cuenta y la copia de seguridad de los guiones -órdenes A y B-.
      { titulo: 'Tu cuenta y la copia de seguridad', parrafos: ['Con tu cuenta de Google, Sigo hace una copia de seguridad de tus guiones y los tienes en todos tus dispositivos. Es opcional: sin cuenta, Sigo funciona igual.', 'Para entrar, abre Ajustes desde la portada y toca Continuar con Google. Para salir, toca tu cuenta arriba de Ajustes y elige Cerrar sesión. Tus guiones siguen en el teléfono.', 'Para borrarla, toca tu cuenta y elige Borrar cuenta. Se borran tu cuenta y la copia de seguridad en la nube; los guiones del teléfono no se tocan.'], captura: '[CAPTURA: Ajustes desde la portada, con la tarjeta de la cuenta arriba: sin sesión, Nunca pierdas un guion y Continuar con Google; con sesión, el correo y Copia de seguridad completa]' },
    ]
  },
  // -quienes-somos, 20-12-2026- LA PÁGINA QUIÉNES SOMOS -sitio/fuente/quienes-somos.html-, para que Google for
  // Startups y las IA sepan quién hace Sigo: Google rechazó la postulación del 02-12-2026 porque el sitio no
  // mostraba al equipo. «Qué es Sigo» no tiene clave propia: es entrada.titular, la frase de la portada.
  //   fundador: EL NOMBRE, UNA SOLA VEZ. Lo usan esta página, la línea del pie, el texto alternativo de la foto
  //     y el JSON-LD. Si Javier prefiere «J. Arriagada», se cambia aquí y nada más.
  //   cargo: lo que dice el JSON-LD como jobTitle -Founder en inglés-; rol es lo que se lee.
  //   porQue: PROPUESTA, la aprueba Javier. En el repositorio no hay un texto suyo sobre el origen de Sigo.
  //   fundadorFoto: vacía hasta que haya una foto real. Va en el sitio -/activos/...-, nunca enlazada desde
  //     afuera; vacía, la página se arma sin hueco.
  quienesSomos: {
    titulo: 'Quiénes somos',
    queEsTitulo: 'Qué es Sigo',
    quienTitulo: 'Quién lo hace',
    fundador: 'Javier Arriagada',
    rol: 'Fundador y desarrollador',
    cargo: 'Fundador',
    independiente: 'Sigo es un proyecto independiente, hecho en Chile.',
    porQueTitulo: 'Por qué existe',
    porQue: 'Javier graba videos para su canal de YouTube y necesitaba un teleprompter que lo siguiera al hablar y lo esperara al pensar. Sigo nació de eso.',
    contactoTitulo: 'Contacto',
    enlacesTitulo: 'Enlaces',
    play: 'Sigo en Google Play',
    crunchbase: 'Sigo en Crunchbase',
    fundadorFoto: ''
  },

  soporte: {
    titulo: 'Soporte',
    // -web-1.8, 23-12-2026- Antes: «Hoy es para teléfonos Android.»
    queEs: 'Sigo es un teleprompter que sigue tu voz: lees en voz alta y el texto avanza contigo. Hoy es para teléfonos y tabletas Android.',
    avisa: 'Si algo no funciona, escríbenos y cuéntanos:',
    puntos: ['Qué teléfono usas.', 'Qué versión de Android tiene.', 'Qué estabas haciendo cuando pasó.']
  },

  // -sitio-cuenta, 20-10-2026- LA PÁGINA PARA BORRAR LA CUENTA SIN LA APP, que pide Google Play: cómo se hace,
  // qué se borra, que no se deshace y cuánto demora. sitio/fuente/borrar-cuenta.html, con el molde de soporte.
  borrarCuenta: {
    titulo: 'Borrar tu cuenta de Sigo',
    desdeLaApp: 'Desde la app: abre Sigo, toca tu cuenta arriba de Ajustes, elige Borrar cuenta y confirma. Se borran al instante tu cuenta y la copia de seguridad de tus guiones en la nube. No se puede deshacer. Los guiones de tu teléfono no se tocan.',
    sinLaApp: 'Sin la app: escríbenos a <a href="mailto:hola@sigoteleprompter.com">hola@sigoteleprompter.com</a> desde el correo de tu cuenta de Google, con el asunto «Borrar mi cuenta de Sigo». Borramos tu cuenta y la copia de seguridad de tus guiones lo antes posible, y como máximo en 7 días, y te avisamos cuando esté hecho.',
    queSeBorra: 'Qué se borra: tu cuenta de Sigo (tu correo, tu nombre, el enlace a tu foto de perfil y el identificador de la cuenta) y toda la copia de seguridad de tus guiones. No guardamos copias.',
    // -borrar-cuenta-suscripcion, 31-10-2026- Google Play enlazado. Antes: (clave inexistente).
    // Motivo: borrar la cuenta no cancela Sigo+; hay que decirlo en el sitio también.
    // -web-1.9, 25-12-2026- Antes: También borramos tu registro de compras en RevenueCat; Google conserva el suyo.'
    avisoSuscripcion: 'Si tienes Sigo+, borrar tu cuenta no cancela la suscripción. Cancélala en <a href="https://play.google.com/store/account/subscriptions">Google Play</a> para dejar de pagar. Si hiciste el pago único, tu compra queda en tu cuenta de Google Play y puedes restaurarla. También borramos tu registro de compras en RevenueCat; Google conserva el suyo.'
  },

  // EL GUION DEL TELEFONO -sitio/fuente/lectura.js-. Con los formatos del editor: **negrita**,
  // {ambar}...{/}, {celeste}...{/}, {salvia}...{/} -el verde- y ==destacado==. Un parrafo por
  // elemento.
  lectura: {
    guion: [
      'Hoy quiero contarte algo **importante**. Al grabar un video, corto o largo, leer de un papel siempre se nota. Ahora leo, hablo y {salvia}el texto me sigue{/}. {ambar}Sin apuro.{/} {celeste}Sin perder el hilo.{/} Y lo que no se me puede pasar, ==lo marco en amarillo==.',
      'Si me detengo a pensar, el texto me espera. Cuando vuelvo a hablar, sigue conmigo. Miro al lente, no a la pantalla, y quien me ve siente que le hablo directamente.',
      'Si pauso, ese tramo no queda. Al terminar, el video ya lleva sus subtítulos. Lo comparto así, tal como salió.'
    ],
    // Cuantos parrafos se leen. El ultimo no: esta para que debajo del renglon vivo siempre
    // haya guion, y para que el teleprompter comun de E2 tenga por donde correr.
    parrafosLeidos: 2,
    // La pausa de pensar de E2 va despues de esta palabra, tal como esta escrita en el guion.
    pausaDespuesDe: 'pensar,',
    // La toma real de este texto, con su registro <id>.motor.txt, cuando exista. null: la voz
    // estimada a 150 palabras por minuto. Ver lectura.js, "LA LECTURA DEFINITIVA".
    toma: null
  }
}
