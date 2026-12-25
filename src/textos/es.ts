// LOS TEXTOS DE LA APP EN ESPANOL -tarea 75, 27-09-2026-. Todo lo que el usuario ve o
// escucha -lo escrito, aria-label, title, placeholder, avisos- sale de aca o de en.ts, con
// las mismas claves. en.ts se declara con el tipo de este archivo: si falta una clave en
// ingles, tsc no compila.
//
// Espanol neutro: sin voseo, sin chilenismos. Las variables van entre llaves -{n}- y las
// reemplaza t() -textos/index.ts-.
//
// NO VIVEN ACA: el panel de diagnostico -la franja, "Ver transcripcion en vivo" y
// PanelCorpus-, que se elimina antes de publicar -P1f-; los mensajes de consola; el guion
// Hola, que es un texto largo con sus formatos y vive en App.tsx -bloqueDeBienvenida-.
export const es = {
  leer: 'Leer',
  grabar: 'Grabar',
  sinTitulo: 'Sin título',
  // Antes: seguro: '¿Seguro?',
  confirmarDescartar: '¿Descartar?',
  confirmarBorrar: '¿Borrar?',
  cerrar: 'Cerrar',
  borrar: 'Borrar',
  // "eliminar" se fue el 28-09-2026: el tacho dice lo mismo que "borrar" en toda la app.
  toma: 'Toma',
  volver: 'Volver',
  ajustesApp: 'Ajustes de la app',
  tema: 'Tema',
  temaClaro: 'Claro',
  temaOscuro: 'Oscuro',
  // -cuadro pequeño, 22-12-2026- En la ficha de Ajustes, corto. Antes: idiomaDeLaApp: 'Idioma de la app',
  idiomaDeLaApp: 'Idioma',
  // -cuadro pequeño, 22-12-2026- El valor de las fichas Espejo y Mostrar tiempo de Ajustes.
  ajusteSi: 'Sí',
  ajusteNo: 'No',
  buscar: 'Buscar',
  guiones: 'Guiones',
  archivados: 'Archivados',
  archivadosConteo: 'Archivados · {n}',
  // La lista plegada -tarea 76, 28-09-2026-: {n} es el total de guiones de la lista, sin
  // archivados.
  verTodosGuiones: 'Ver todos · {n}',
  verMenosGuiones: 'Ver menos',
  marcaArchivado: '(Archivado)',
  archivar: 'Archivar',
  desarchivar: 'Desarchivar',
  sinCoincidencias: 'No se encontraron guiones que coincidan con "{busqueda}".',
  sinArchivados: 'No hay guiones archivados.',
  listaVacia: 'No hay guiones en la lista principal.',
  volverATusGuiones: '‹ Volver a tus guiones',
  crearGuion: 'Crear nuevo guion',
  sinGuiones: 'Sin guiones',
  escribePrimerGuion: 'Escribe tu primer guion',
  resumenSinGuiones: '0 guiones',
  // -pulido-1- Sin tilde, como en el resto de la app. Antes: resumenUnGuion: '1 guión',
  resumenUnGuion: '1 guion',
  resumenGuiones: '{n} guiones',
  resumenUnMinuto: '1 minuto de lectura',
  resumenMinutos: '{n} minutos de lectura',
  hoy: 'hoy',
  ayer: 'ayer',
  haceDias: 'hace {n} días',
  haceUnaSemana: 'hace 1 semana',
  haceSemanas: 'hace {n} semanas',
  vacio: 'vacío',
  // -mejoras-claridad, 21-10-2026- La duración que es una estimación: «≈18 min», minutos redondeados.
  duracionAproximada: '≈{minutos} min',
  // -mejoras-claridad- La etiqueta chica arriba del título de la tarjeta grande y la palabra del «+».
  continuarConEsteGuion: 'Continuar con este guion',
  // -portada y editor, 16-12-2026- La portada de primera vez -lib/portadaPrimeraVez.ts-, la leyenda de la tira y
  // Videos vacío en una línea. tuHablasSigoTeSigue es la promesa de los anuncios: la misma del sitio y del Hola.
  tuPrimerGuion: 'Tu primer guion',
  leerEnVozAlta: 'Leer en voz alta',
  grabarVideo: 'Grabar video',
  asiTeSigue: 'Así te sigue',
  tuHablasSigoTeSigue: 'Tú hablas. Sigo te sigue.',
  videosVacioUnaLinea: 'Cuando grabes, tus tomas quedan aquí.',
  nuevoGuion: 'Nuevo guion',
  videos: 'Videos',
  videosVacio: 'Tus videos aparecerán aquí.',
  // Sin videos, con dibujo -tarea 76, 28-09-2026-. videosVacio se queda: es la línea del
  // 27-09 y la nombra el glosario de docs/ingles.txt.
  videosVacioTitulo: 'Aún no tienes videos',
  videosVacioLinea: 'Abre un guion y toca Grabar. Tus tomas aparecerán aquí.',
  // La banda de tomas del guion abierto -BandaTomas.tsx-. La miniatura no lleva más texto
  // que su duración: el lector de pantalla la nombra con tomaDuracion.
  tomasConteo: 'Tomas · {n}',
  tomaDuracion: 'Toma · {duracion}',
  incompleta: 'incompleta',
  sinAudio: 'sin audio',
  metaErrorMudo: 'el motor oyo y el archivo no tiene sonido',
  metaAvisoMudo: 'no se oye audio en este archivo',
  compartir: 'Compartir',
  // La palabra chica bajo la flecha de guardar -28-09-2026-; la frase larga queda para lectores de pantalla.
  guardar: 'Guardar',
  guardarEnGaleria: 'Guardar en galería',
  guardando: 'Guardando…',
  guardandoAvance: 'Guardando… {n}%',
  // -parar-largo- Mientras se guarda la toma al tocar Parar.
  guardandoToma: 'Guardando la toma…',
  repetir: 'Repetir',
  masAcciones: 'Más acciones',
  repetirToma: 'Repetir toma',
  // Los controles propios del reproductor -28-09-2026-.
  reproducir: 'Reproducir',
  avanceDelVideo: 'Avance del video',
  subtitulos: 'Subtítulos',
  subtitulosNo: 'No',
  // -subtítulos y color, 24-12-2026, parte 2- Los cuatro estilos nuevos. Antes:
  // subtitulosAmarillo: 'Amarillo',
  // subtitulosRojo: 'Rojo',
  // subtitulosFormal: 'Formal',
  subtitulosLimpio: 'Limpio',
  subtitulosPalabra: 'Palabra',
  subtitulosCaja: 'Caja',
  subtitulosEditorial: 'Editorial',
  // -estilos y filtros, 24-12-2026, parte 2- Tres estilos más.
  subtitulosImpacto: 'Impacto',
  subtitulosLuz: 'Luz',
  subtitulosTrazo: 'Trazo',
  // -tarea 96, 05-10-2026- Los filtros de la toma, en el visor. "Filtro" y no "Tono": Javier, es el
  // nombre más reconocido.
  filtro: 'Filtro',
  filtroNatural: 'Natural',
  filtroCalido: 'Cálido',
  // -subtítulos y color, 24-12-2026, parte 3- Cine reemplaza a Frío. Antes: filtroFrio: 'Frío',
  filtroCine: 'Cine',
  filtroVivo: 'Vivo',
  // -parte 3- Luminoso reemplaza a Suave. Antes: filtroSuave: 'Suave',
  filtroLuminoso: 'Luminoso',
  // -parte 3- La barra que aparece debajo de la tira con un tono puesto.
  filtroIntensidad: 'Intensidad',
  // -estilos y filtros, 24-12-2026, parte 1- Tres tonos nuevos.
  filtroFresco: 'Fresco',
  filtroPelicula: 'Película',
  filtroDrama: 'Drama',
  filtroBN: 'B/N',
  // -tarea 87, 04-10-2026- Guardar y compartir -E1-. La posición de los subtítulos y el tiempo
  // estimado se sacaron el mismo día -Javier simplifica la 87-.
  guardarYCompartir: 'Guardar y compartir',
  compartirTrasGuardar: 'Quedó guardada, pero no se pudo compartir',
  avisoTomaRecuperada: 'Se recuperó una toma de una sesión interrumpida.',
  avisoTomasRecuperadas: 'Se recuperaron {n} tomas de una sesión interrumpida.',
  verla: 'Verla',
  guardado: 'Guardado',
  // -pulido-1- El auto-guardado falló: se avisa una vez por racha de fallos -App.tsx-.
  avisoGuardadoFallo: 'No se pudo guardar. Tus cambios siguen en pantalla.',
  guionBorrado: 'Guion borrado',
  guionArchivado: 'Guion archivado',
  sinSubtitulos: 'Esta toma no tiene subtítulos.',
  // -la pantalla del video, 24-12-2026- La pestaña de los filtros, los dos botones de «Ver completo» y el texto de las
  // muestras de subtítulos -partido por el espacio, la última palabra es la clave-.
  filtros: 'Filtros',
  verCompleto: 'Ver completo',
  volverAControles: 'Volver a los controles',
  subtituloMuestra: 'tu video',
  seccionAyuda: 'Ayuda',
  ayuda: 'Ayuda',
  enviarComentarios: 'Enviar comentarios',
  // -cuenta-google, orden A, 20-10-2026- La sección Cuenta de Ajustes: entrar con Google, salir y borrar la cuenta.
  seccionCuenta: 'Cuenta',
  continuarConGoogle: 'Continuar con Google',
  // -orden B, 20-10-2026- Texto nuevo. Antes: cuentaRespaldoLinea: 'Respalda tus guiones y tenlos en todos tus dispositivos.',
  cuentaRespaldoLinea: 'Inicia sesión y tus guiones quedan a salvo y en todos tus dispositivos.',
  cerrarSesion: 'Cerrar sesión',
  // -orden B, 20-10-2026- Texto nuevo. Antes: cuentaGuionesSeQuedan: 'Tus guiones se quedan en este teléfono.',
  cuentaGuionesSeQuedan: 'Cerraste sesión. Tus guiones siguen en este teléfono.',
  borrarCuenta: 'Borrar cuenta',
  borrarCuentaTitulo: '¿Borrar tu cuenta de Sigo?',
  // -orden B, 20-10-2026- Texto nuevo. Antes: borrarCuentaTexto: 'Se borran tu cuenta y la copia de tus guiones en la nube. Los guiones de este teléfono se quedan.',
  borrarCuentaTexto: 'Se borrarán tu cuenta y la copia de seguridad de tus guiones en la nube. No se puede deshacer.',
  cancelar: 'Cancelar',
  // -orden B, 20-10-2026- Texto nuevo. Antes: cuentaErrorSinCuenta: 'No hay una cuenta de Google en este teléfono.',
  cuentaErrorSinCuenta: 'No hay una cuenta de Google en este teléfono. Agrega una en los Ajustes del teléfono.',
  cuentaErrorSinRed: 'Sin conexión. Inténtalo de nuevo cuando tengas internet.',
  cuentaErrorOtro: 'No se pudo entrar. Inténtalo de nuevo.',
  // -orden B, 20-10-2026- La tarjeta de la cuenta arriba de Ajustes, el segundo párrafo del diálogo de
  // borrar, la línea de estado de la copia de seguridad -el término de Android y Google Fotos- y el error
  // de borrar la cuenta, que antes decía «No se pudo entrar».
  cuentaBienvenidaTitulo: 'Nunca pierdas un guion',
  borrarCuentaTexto2: 'Los guiones de este teléfono no se tocan.',
  // -borrar-cuenta-suscripcion, 31-10-2026- Aviso y botón a Google Play cuando hay Sigo+.
  // Antes: (no existían; el diálogo no mencionaba la suscripción).
  // Motivo: borrar la cuenta no cancela el cobro en Play; hay que decirlo y dar el camino.
  borrarCuentaAvisoSuscripcion: 'Tu suscripción a Sigo+ sigue activa y se seguirá cobrando. Para dejar de pagar, cancélala en Google Play.',
  borrarCuentaIrAGooglePlay: 'Ir a Google Play',
  respaldoCompleto: 'Copia de seguridad completa',
  respaldoSubiendo: 'Haciendo copia de seguridad…',
  respaldoEsperando: 'Esperando conexión',
  respaldoDemasiadoLargo: 'Un guion es demasiado largo para la copia de seguridad; queda solo en este teléfono.',
  cuentaErrorBorrar: 'No se pudo borrar la cuenta. Inténtalo de nuevo.',
  deshacer: 'Deshacer',
  // -tarea 94, 05-10-2026- Selección de tomas. {n} es la cuenta.
  tomasSeleccionadas: '{n} seleccionadas',
  seleccionarTodo: 'Seleccionar todo',
  tomasBorradas: '{n} tomas borradas',
  tomaDescartada: 'Toma descartada',
  // -tarea 83, parte B, LS-M2- Otra app tomó la cámara o el micrófono en plena toma.
  tomaCortadaCamara: 'Otra app tomó la cámara. La toma se cortó y quedó guardada como incompleta.',
  tomaCortadaMicrofono: 'Otra app tomó el micrófono. La toma se cortó y quedó guardada como incompleta.',
  grabado: 'Grabado',
  grabadoDuracion: 'Grabado: {duracion}',
  // Al parar una lectura -28-09-2026-: antes decia Grabado aunque no se grababa nada.
  lecturaDuracion: 'Lectura: {duracion}',
  lecturaTerminada: 'Lectura terminada',
  avisoErrorMudo: 'El motor oyo y el archivo no tiene sonido',
  avisoMudo: 'No se oye audio en este archivo',
  // -aviso-video-guardado, 01-11-2026- Javier: basta decir que quedó guardado. Además «Películas» no era
  // exacto: el video queda en Movies/Sigo. Antes: galeriaGuardada: 'Quedó en la galería del teléfono, en Películas.',
  // -avisos de guardado, B, 22-12-2026- El aviso nuevo, con su visto: corto y sin punto final. Antes:
  // galeriaGuardada: 'Tu video quedó guardado.',
  galeriaGuardada: 'Video guardado',
  galeriaNoSeGuardo: 'No se pudo guardar en la galería',
  galeriaNoSeGuardoPorque: 'No se pudo guardar en la galería: {detalle}',
  // C10, 01-12-2026: el {detalle} cuando el plugin rechaza con el código «exportacion».
  galeriaDetalleExportacion: 'no se pudo preparar el video',
  noSeCompartio: 'No se pudo compartir',
  // -tomas-grandes- La toma grande se abre con otra aplicación y no hay ninguna que abra video.
  sinAppParaVideo: 'No hay una aplicación para ver el video',
  noSeAbrioVideo: 'No se pudo abrir el video',
  // -visor-servidor- El servidor local no arrancó.
  servidorNoArranco: 'No se pudo preparar el video',
  guionImportado: 'Guion importado',
  descargandoModelo: 'Descargando modelo de voz para uso offline:',
  // Antes: errorModelo: 'Error descargando modelo de voz Vosk: {detalle}.',
  errorModelo: 'No se pudo descargar la voz. Revisa tu conexión y toca Reintentar.',
  desconocido: 'Desconocido',
  reintentar: 'Reintentar',
  ajustesLectura: 'Ajustes de lectura',
  idiomaDelGuion: 'Idioma del guion: {idioma}',
  idiomaEspanol: 'Español',
  idiomaIngles: 'Inglés',
  // -portugues-voz, punto 6, 2026-10-22- El tercer idioma del guion, para el aria-label del botón.
  idiomaPortugues: 'Portugués',
  tituloDelGuion: 'Título del guion',
  metaEditor: '{palabras} palabras · {duracion}',
  tipografia: 'Tipografía',
  coloresLectura: 'Colores de lectura',
  parejaNegroBlanco: 'Negro con blanco',
  parejaNegroAmbar: 'Negro con ámbar',
  // 05-10-2026, tarea 95: las dos parejas que vuelven de A9 -modelo.ts, PAREJAS_COLOR-.
  parejaNegroVerde: 'Negro con verde',
  parejaGrisHueso: 'Gris con hueso',
  parejaBlancoNegro: 'Blanco con negro',
  // Antes: errorAbrirArchivo: 'Error al abrir archivo: {detalle}',
  archivoNoSoportado: 'No se puede abrir {nombre}. Usa un archivo .txt, .md o .docx.',
  archivoSinTexto: 'Ese archivo no tiene texto para importar.',
  archivoNoSeImporto: 'No se pudo abrir el archivo. Inténtalo de nuevo.',
  formatoSeleccion: 'Formato del texto seleccionado',
  negrita: 'Negrita',
  // La letra del boton de negrita: la inicial de la palabra, como en cualquier procesador
  // de texto del idioma.
  letraNegrita: 'N',
  ambar: 'Ámbar',
  celeste: 'Celeste',
  verde: 'Verde',
  destacado: 'Destacado',
  acotacion: 'Acotación',
  botonAcotacion: '[...] Acotación',
  // -pulido-1- Puntos suspensivos de un carácter. Antes: placeholderGuion: 'Escribe el texto...\n\nEj: …' -el resto igual-.
  // Antes: placeholderGuion: 'Escribe el texto…\n\nEj: Hola, hoy te quiero contar cómo usar Sigo para grabar tus videos mirando a la cámara.',
  // 08-11-2026, tanda-08-nov: la invitación y el ejemplo van en dos claves, para pintarlos aparte.
  placeholderGuion: 'Escribe el texto…',
  // -te-ayudo-a-empezar, 21-12-2026- Debajo de la hoja vacía, el texto aprobado: el ejemplo largo competía con las
  // tarjetas de «¿Te ayudo a empezar?», que ya muestran cómo empieza un guion. Antes:
  // ejemploGuion: 'Ej: Hola, hoy te quiero contar cómo usar Sigo para grabar tus videos mirando a la cámara.',
  ejemploGuion: 'Tal como lo dirías hablando.',
  pegarTexto: 'Pegar texto',
  abrirArchivo: 'Abrir archivo',
  // -pulido-1- Puntos suspensivos de un carácter. Antes: leyendoArchivo: 'Leyendo...',
  leyendoArchivo: 'Leyendo…',
  tamanoLetra: 'Tamaño de letra',
  letraMenos: 'Disminuir letra panel',
  letraMas: 'Aumentar letra panel',
  anchoTexto: 'Ancho del texto',
  ancho: 'Ancho',
  medio: 'Medio',
  angosto: 'Angosto',
  salir: 'Salir',
  descartarToma: 'Descartar toma',
  pausa: 'Pausa',
  seguir: 'Seguir',
  parar: 'Parar',
  // -pulido-1- Sin tilde. Antes: guionSinBloques: 'Guión sin bloques',
  guionSinBloques: 'Guion sin bloques',
  grabando: 'Grabando',
  // -tarea 88, 04-10-2026- Control por gestos, en el panel de la cámara de LISTO.
  controlPorGestos: 'Control por gestos',
  controlPorGestosExplicacion: 'Palma: pausar o seguir. En pausa, la V termina la toma.',
  gestosSoloFrontal: 'Solo con la cámara frontal.',
  gestosNoDisponible: 'No disponible en este teléfono.',
  ajustesEscena: 'Ajustes de la escena',
  imagenCamara: 'Imagen de la cámara',
  imagenDetras: 'Detrás',
  imagenRecuadro: 'Recuadro',
  imagenOculta: 'Oculta',
  voltearCamara: 'Voltear cámara',
  camaraSigueEncendida: 'la cámara sigue encendida',
  calidadVideo: 'Calidad del video',
  dondeLees: 'Dónde lees',
  leerArriba: 'Leer arriba',
  leerAlMedio: 'Leer al medio',
  minutosDisponibles: 'Te alcanzan unos {n} minutos',
  menosDeDosMinutos: 'Quedan menos de 2 minutos de espacio',
  espejoYTiempo: 'Espejo y tiempo',
  espejo: 'Espejo',
  mostrarTiempo: 'Mostrar tiempo',
  brillo: 'Brillo',
  empezar: 'Empezar',
  duracionEstimada: 'duración estimada del guion',
  tiempoTranscurrido: 'tiempo transcurrido y total estimado',
  // Claves nuevas al final -tarea 77, 28-09-2026-: el orden de las anteriores no se toca.
  fichaArriba: 'Arriba',
  fichaAlMedio: 'Al medio',
  fichaCamaraDetras: 'Detrás',
  fichaCamaraRecuadro: 'Recuadro',
  fichaCamaraOculta: 'Oculta',
  fichaMas: 'Más',
  brilloAuto: 'Auto',
  brilloAutomatico: 'Automático',
  tituloAjustes: 'Ajustes',
  seccionLectura: 'Lectura',
  seccionVideo: 'Video',
  seccionApariencia: 'Apariencia',
  seccionAcerca: 'Acerca de',
  acercaDeSigo: 'Acerca de Sigo',
  tipoSans: 'Sans',
  tipoSerif: 'Serif',
  version: 'Versión',
  // -proxima-version, 2026-11-07- Acerca de Sigo: calificar en Play y compartir la app.
  // -08-11-2026- El texto sale de Google Play: en la ficha de cada app, el botón para reseñar dice «Escribe una
  // opinión», bajo «Comparte tu opinión con otros usuarios» -es-419-. Aquí va en infinitivo, como «Compartir Sigo».
  // Javier, ante «Calificar Sigo»: «casi le decimos danos buena o mala nota». La clave queda igual.
  // Antes: calificarSigo: 'Calificar Sigo',
  // -08-11-2026, más tarde- VUELVE «Calificar Sigo». «Escribir una opinión» se confundía con «Enviar comentarios»
  // -el correo privado, en Ajustes-, y el estudio de Grok el chat volvió con poco acceso a las apps. Javier: «por
  // mientras dejemoslo tal cual, calificar sigo y punto». Antes: calificarSigo: 'Escribir una opinión',
  calificarSigo: 'Calificar Sigo',
  compartirSigo: 'Compartir Sigo',
  textoCompartirSigo: 'Sigo es un teleprompter que sigue tu voz: {url}',
  // -proxima-version, 2026-11-07- El aviso de límite gratis antes de grabar o leer con voz -DialogoLimiteGratis.tsx-.
  limiteUnMinuto: "1 minuto",
  limiteMinutos: "{n} minutos",
  limiteMinutosCorto: "{n} min",
  avisoLimiteTitulo: "Tu guion dura aprox. {d}",
  avisoLimiteTextoGrabar: "Gratis, cada toma dura hasta {tiempo}. Con Sigo+ grabas tomas completas, sin marca de agua.",
  avisoLimiteTextoLeer: "Gratis, Sigo sigue tu voz hasta {tiempo}. Con velocidad fija, sin límite. Con Sigo+, Sigo te sigue hasta el final.",
  avisoLimitePrueba: "7 días gratis.",
  avisoLimiteGrabar: "Grabar {corto}",
  avisoLimiteLeer: "Leer {corto}",
  avisoLimiteVerSigoMas: "Ver Sigo+",
  // -orden «Consentimiento en Europa», 01-12-2026, decisiones de Javier- EL AVISO DE CONSENTIMIENTO -AvisoConsentimiento.tsx-
  // y su fila en Acerca de Sigo. El cuerpo nombra los anuncios personalizados y el ID de publicidad, como pide la lista
  // de Google para la primera capa -user-consent-policy-help-, y la frase de la voz es la de Javier del 01-12-2026: los
  // guiones se respaldan en Firestore con sesión, así que no se puede decir que «nunca salen del teléfono». Antes -el
  // cuerpo de la orden, que no llegó a la app-: «Sigo usa Google Analytics para saber cómo se usa la app, y Google Ads
  // para medir sus anuncios y mostrarlos a quienes ya la usaron. Tu voz, tus guiones y tus videos nunca salen del
  // teléfono. Puedes cambiar tu respuesta cuando quieras en Ajustes.» consentimientoComoUsaGoogle enlaza
  // policies.google.com/technologies/partner-sites -decisión de Javier-.
  consentimientoTitulo: 'Tu privacidad',
  consentimientoCuerpo: 'Sigo usa Google Analytics para saber cómo se usa la app, y Google Ads para medir sus anuncios y mostrar anuncios personalizados de Sigo a quienes ya la usaron, con el ID de publicidad del teléfono. Tu voz nunca sale del teléfono, y Google Analytics y Google Ads nunca reciben tus guiones ni tus videos. Puedes cambiar tu respuesta cuando quieras en Ajustes, en Acerca de Sigo.',
  consentimientoAceptar: 'Aceptar',
  consentimientoRechazar: 'Rechazar',
  consentimientoElegir: 'Elegir',
  consentimientoGuardar: 'Guardar',
  consentimientoMedir: 'Medir cómo se usa Sigo',
  consentimientoMedirDetalle: 'Aperturas, lecturas, grabaciones y la oferta. Nunca tu voz ni tus guiones.',
  consentimientoAnuncios: 'Anuncios de Sigo',
  consentimientoAnunciosDetalle: 'Medir los anuncios de Sigo y mostrártelos en otras apps y sitios.',
  consentimientoPolitica: 'Política de privacidad',
  consentimientoComoUsaGoogle: 'Cómo usa Google tus datos',
  privacidadYAnuncios: 'Privacidad y anuncios',
  privacidad: 'Privacidad',
  soporte: 'Soporte',
  licencias: 'Licencias de código abierto',
  licenciaSinTexto: 'Sin texto de licencia.',
  espejoExplicacion: 'Para usar con un vidrio de teleprompter',
  lineaMuestraLectura: 'Lee esto en voz alta, sin apuro.',
  // -mejoras-claridad, 21-10-2026- La etiqueta arriba de la línea de muestra.
  vistaPrevia: 'Vista previa',
  // Dialogo de permiso de microfono -28-09-2026-.
  microfonoTitulo: 'Sigo necesita el micrófono',
  microfonoExplicacion: 'Escucha tu voz para avanzar el texto al ritmo en que lees. La voz se reconoce en el teléfono, sin internet.',
  ahoraNo: 'Ahora no',
  abrirAjustes: 'Abrir ajustes',
  // Diálogo de permiso de cámara -tarea 84, F1, 29-09-2026-: mismo diálogo que el del micrófono.
  camaraTitulo: 'Sigo necesita la cámara',
  camaraExplicacion: 'La cámara filma mientras lees. La imagen y el video quedan en el teléfono.',
  // La voz en inglés se baja de Google Play la primera vez -tarea 84, D3-.
  // -tarea 104- Ahora la voz de cualquier idioma se baja de Play -también el español-: {idioma} es
  // idiomaEs o idiomaEn. Sale abajo, donde se abren los paneles de las fichas, en el color normal del
  // texto -el rojo queda para grabar y borrar, Javier-.
  // Antes: vozSinConexion: 'Para leer en inglés hace falta conexión una vez, para bajar la voz en inglés. Después funciona sin internet.',
  vozSinConexion: 'Para leer en {idioma} hace falta conexión una vez, para bajar la voz. Después funciona sin internet.',
  // El idioma dentro de una frase, en minúscula -vozSinConexion, vozRechazada-. idiomaEspanol es el
  // de la lista, con mayúscula.
  idiomaEs: 'español',
  idiomaEn: 'inglés',
  idiomaPt: 'portugués',
  // -portugues-voz, punto 7, 2026-10-22- El guion está en español y la app en inglés: el aviso va en el
  // idioma del guion, por eso este texto sale con la app en inglés -avisoIdiomaGuion, textos/index.ts-.
  avisoIdiomaGuion: 'Tu guion está en español. ¿Quieres usar Sigo en español?',
  avisoIdiomaGuionAccion: 'Pasar a español',
  // -tarea 104, lámina a- En la pastilla del tiempo, al lado de Empezar, mientras baja la voz.
  preparandoVoz: 'Preparando la voz…',
  // -tarea 104- Al apretar Empezar Play preguntó si bajar con datos móviles y la persona dijo que no.
  vozRechazada: 'La voz en {idioma} se va a bajar cuando tengas Wi-Fi. Para bajarla ahora con datos, toca Reintentar y acepta.',
  // -tarea 104, lámina c- La fila de Control por gestos mientras baja su modelo, y sin internet.
  preparandoGestos: 'Preparando los gestos… {n} %',
  gestosSinConexion: 'Para usar gestos hace falta conexión una vez, para bajarlos. Después funcionan sin internet.',
  gestosRechazados: 'Los gestos se van a bajar cuando tengas Wi-Fi. Para bajarlos ahora con datos, enciende el interruptor y acepta.',
  // El nombre del campo del título del guion para el lector de pantalla -tarea 84, G3-.
  nombreCampoTitulo: 'Título del guion',
  // La flecha de las fichas de Grabar, para el lector de pantalla -tarea 93, 05-10-2026-.
  masOpciones: 'Más opciones',
  menosOpciones: 'Menos opciones',
  // Marcas de guía de primera vez -tarea 105, PASO 2-.
  entendido: 'Entendido',
  marcaGuiaIdioma: 'Sigo escucha tu voz en este idioma. Tócalo si tu guion es en otro.',
  // {idioma} es idiomaEs / idiomaEn -minúscula en español-.
  marcaGuiaIdiomaDetectado: 'Tu guion está en {idioma}: Sigo te escuchará en {idioma}. Toca para cambiarlo.',
  // -como-las-mejores, bloque A, 21-12-2026- Pistas en globo, en dos renglones -el \n es el corte-. Antes: 'Arrástralo a donde no te tape.'
  marcaGuiaRecuadro: 'Arrástralo con el dedo.\nDéjalo donde no te tape.',
  // Antes: 'Para seguir, baja la mano y vuelve a mostrar la palma: cuenta 3 segundos.'
  // Por qué cambió: explicaba solo seguir, no pausar ni dejar de hablar.
  // -como-las-mejores, bloque A, 21-12-2026- Texto aprobado por Javier. Antes: 'Para pausar, deja de hablar y muestra la palma. Para seguir, baja la mano y muéstrala de nuevo: cuenta 3 segundos.'
  marcaGuiaPalma: 'Deja de hablar y muestra la palma para pausar.\nMuéstrala otra vez para seguir.',
  marcaGuiaSubtitulos: 'Elige aquí los subtítulos antes de guardar.',
  // -como-las-mejores, bloque A, 21-12-2026- Las pistas de mantener apretado y deslizar -marcasGuia.ts-.
  marcaGuiaMantenerLeer: 'Mantén apretado Leer para grabar directo.',
  marcaGuiaMantenerGuion: 'Mantén apretado un guion para ver más opciones.',
  marcaGuiaMantenerToma: 'Mantén apretada una toma para elegir varias.',
  // -como-las-mejores, bloque D, 21-12-2026- Cuántas tomas tiene cada guion, en su fila de la portada.
  filaTomasUna: '1 toma',
  filaTomas: '{n} tomas',
  // -como-las-mejores, bloque E, 21-12-2026- La tarjeta de Sigo+ apretada, arriba de Ajustes.
  tarjetaSigoLema: 'Habla. Sigo te sigue, sin cortes.',
  tarjetaSigoCortoVoz: 'Voz sin cortes',
  tarjetaSigoCortoTomas: 'Tomas completas',
  tarjetaSigoCortoMarca: 'Sin marca de agua',
  tarjetaSigoCortoSinSenal: 'Sin señal',
  // Ajustes de pantallas -10-10-2026-: el dock de LISTO en Grabar, de pie en el teléfono. Los rótulos
  // de los grupos de fichas, Voltear de la fila de abajo, la duración y el panel de Ajustes de la toma.
  rotuloGrupoTexto: 'Texto',
  rotuloGrupoCamara: 'Cámara',
  voltear: 'Voltear',
  duraAprox: 'dura aprox.',
  tituloAjustesToma: 'Ajustes de la toma',
  seccionPantalla: 'Pantalla',
  calidad: 'Calidad',
  estabilizar: 'Estabilizar',
  estabilizarExplicacion: 'Corrige el temblor de la mano. Recorta un poco los bordes.',
  // Accesos directos del ícono -11-10-2026-.
  accesoGrabar: 'Grabar',
  accesoGrabarTitulo: 'Grabar «{titulo}»',
  // Tarea 106 «Velocidad fija» -14-10-2026-: el modo de lectura y la velocidad en siete niveles.
  modoLectura: 'Modo de lectura',
  modoConLaVoz: 'Con la voz',
  modoVelocidadFija: 'Velocidad fija',
  modoVozCorto: 'Voz',
  explicacionModoVoz: 'El texto sigue tu voz.',
  explicacionModoFija: 'El texto sube solo, a la velocidad que elijas.',
  velocidad: 'Velocidad',
  rotuloVelocidad: 'velocidad',
  sigueTuVoz: 'sigue tu voz',
  velocidadNivel: 'Velocidad, nivel {n} de 7',
  velocidadFijaNivel: 'Velocidad fija, nivel {n} de 7',
  masLento: 'Más lento',
  masRapido: 'Más rápido',
  // -orden 2 «Sigo+ en la app», 26-10-2026-.
  // Antes 2026-10-27: 'Te queda 1 minuto con voz.'
  // Antes 2026-10-28: 'Te queda 1 minuto con voz. Con velocidad fija, sin límite.' (una sola línea).
  avisoQuedaMinutoVoz: 'Te queda 1 minuto con voz.',
  avisoQuedaMinutoVozNota: 'Con velocidad fija, sin límite.',
  textoQuedaConVoz: '{t} con voz',
  limiteLectura: 'Con Sigo+, Sigo te sigue hasta el final.',
  avisoQuedaMinutoGrabacion: 'Te queda 1 minuto de grabación.',
  limiteGrabacion: 'Con Sigo+, graba tomas completas, sin cortes.',
  tarjetaSigoTitulo: 'Sigo+',
  // -«Sigo+ se nota», 22-11-2026- La tarjeta C1 cambia el párrafo por los cuatro beneficios de la oferta publicada.
  // Antes: tarjetaSigoTexto: 'Lee y graba sin cortes. 7 días gratis.',
  // Antes: tarjetaSigoTextoSinPrueba: 'Lee y graba sin cortes.',
  tarjetaSigoBoton: 'Ver Sigo+',
  restaurarCompras: 'Restaurar compras',
  restaurarListo: 'Sigo+ está activo.',
  restaurarNada: 'No encontramos compras de Sigo+ en esta cuenta de Google.',
  sigoActivo: 'Sigo+ activo · Administrar',
  // -idioma/ubicación Sigo+, 2026-10-29- Sección Sigo+ antes de Ayuda (estado y administrar por separado).
  seccionSigo: 'Sigo+',
  administrarSuscripcion: 'Administrar suscripción',
  sigoEstadoActiva: 'Activa',
  avisoGuardarSinMarca: 'Con Sigo+, tus videos sin marca de agua.',
  // -tres videos sin marca, 25-12-2026- La píldora «Video guardado» con la cuenta, y la pregunta antes de guardar el
  // cuarto video -DialogoMarca.tsx-. {n}: el límite vigente -limiteSinMarca-; con 1, marcaTextoUno. Espacio duro
  // -\u00a0- entre «de» y «agua» -en pt, entre «marca» y «d'água»-: no se parten.
  quedanSinMarca: 'Te quedan {n} videos sin marca de\u00a0agua',
  quedaUnoSinMarca: 'Te queda 1 video sin marca de\u00a0agua',
  ultimoSinMarca: 'Era el último sin marca de\u00a0agua',
  marcaTitulo: '¿Guardar sin marca de\u00a0agua?',
  marcaTexto: 'Ya usaste tus {n} videos gratis sin marca de\u00a0agua. Con Sigo+ guardas este y todos los que vengan sin marca, y grabas sin límite de tiempo.',
  marcaTextoUno: 'Ya usaste tu video gratis sin marca de\u00a0agua. Con Sigo+ guardas este y todos los que vengan sin marca, y grabas sin límite de tiempo.',
  marcaPrueba: 'Los primeros 7 días son gratis.',
  marcaGuardarCon: 'Guardar con marca',
  marcaProbar: 'Probar Sigo+',
  marcaConfirmando: 'Un momento…',
  ofertaNoAbrio: 'No se pudo abrir Sigo+. Revisa tu conexión.',
  // -Sigo+ para siempre, 25-12-2026- «compra» en lugar de «suscripción». Antes: marcaPorConfirmar: 'Tu suscripción se está confirmando. Inténtalo en un momento.',
  marcaPorConfirmar: 'Tu compra se está confirmando. Inténtalo en un momento.',
  // -Sigo+ para siempre, 25-12-2026- Para quien compró para siempre: la bienvenida, la fila de Ajustes y borrar la cuenta;
  // y el pago que no se completó: puede quedar pendiente, y no se promete que se recibió.
  bienvenidaSigoDetalleParaSiempre: 'Es tuyo para siempre.',
  sigoParaSiempre: 'Sigo+ para siempre',
  sigoEstadoActivo: 'Activo',
  borrarCuentaAvisoParaSiempre: 'Tu compra de Sigo+ no se borra: queda en tu cuenta de Google Play y puedes restaurarla.',
  ofertaNoCompletada: 'No se pudo completar. Si tu pago quedó pendiente, Sigo+ se activa cuando se confirme.',
  avisoFinPrueba: 'Tu prueba termina el {fecha}.',
  sinConexionVerificar: 'Conéctate un momento para verificar Sigo+.',
  // Arreglos chicos de uso -estudio 1-.
  nadaCopiado: 'No hay texto copiado',
  abrirEnEditor: 'Abrir en el editor',
  // PROTOTIPO DE LA VENTANA FLOTANTE, 08-11-2026.
  ventanaFlotante: 'Ventana flotante',
  transparenciaFondo: 'Transparencia del fondo',
  // Banda A, 09-11-2026: el aviso aprobado en los bocetos. Antes: accesibilidadFlotanteTitulo: 'Para seguir tu voz sobre otras apps'
  accesibilidadFlotanteTitulo: 'Lee sobre otras apps',
  // Antes: accesibilidadFlotanteTexto: 'Android solo deja que Sigo te escuche mientras otra app graba si activas “Sigo · prueba flotante” en Accesibilidad. Sigo no lee tu pantalla ni lo que escribes.'
  // -10-11-2026- El aviso dice para qué es el servicio de accesibilidad y qué pasa con la voz: Play lo exige en la app
  // misma, antes de pedir el permiso -ayuda answer/10964491 y answer/10144311-. Antes -10-11-2026-: accesibilidadFlotanteTexto: 'Sigo usa el micrófono para seguir tu voz mientras grabas con otra app. En Accesibilidad, activa «Sigo · ventana flotante» y vuelve a Sigo. Este servicio no lee tu pantalla ni lo que escribes.',
  accesibilidadFlotanteTexto: 'Sigo usa un servicio de accesibilidad para mostrar tu texto sobre otras apps y seguir tu voz mientras grabas. No lee tu pantalla ni lo que escribes, y tu voz no sale del teléfono. Actívalo: «Sigo · ventana flotante».',
  // Antes: irAActivarlo: 'Ir a activarlo' -la clave cambió de nombre con el texto-.
  abrirAccesibilidad: 'Abrir Accesibilidad',
  // -12-12-2026, encargo 1 de Duet: Xiaomi- La línea del aviso cuando Android niega la página del servicio y se abre
  // la lista general. Sirve en los dos casos vistos: en Xiaomi Sigo está un nivel más adentro, en Apps descargadas; en
  // el Moto g86 ya aparece en la lista. Texto de Javier, 12-12-2026. El nombre del servicio es el de accesibilidadFlotanteTexto.
  accesibilidadFlotanteAppsDescargadas: 'Busca Sigo · ventana flotante. En algunos teléfonos está dentro de Apps descargadas.',
  consecuenciaFlotante: 'Lees encima de la cámara u otra app',
  accesibilidadFlotanteInactivo: '«Sigo · ventana flotante» sigue desactivado.',
  lecturaEnVentanaFlotante: 'La lectura está en la ventana flotante',
  // -24-11-2026, donde-lees-mide- Se quitó el botón «Cerrar la ventana» del panel de Sigo: se presta a
  // confusión; para salir quedan el «×» de la ventana y «Volver a Sigo». Antes: cerrarLaVentana: 'Cerrar la ventana',
  volverASigo: 'Volver a Sigo',
  avisoMicrofonoQuitado: 'Android le quitó el micrófono a Sigo. El texto espera aquí.',
  // -9-nov-2026, orden t160u, punto 5- Los dos fallos que se pueden reintentar, aparte del micrófono quitado:
  // la cámara que no se apagó al abrir la ventana desde Grabar, y el micrófono que no abrió en la ventana.
  avisoCamaraNoSeApago: 'No se pudo apagar la cámara, así que la ventana flotante no se abrió. Toca Empezar para intentarlo de nuevo.',
  avisoMicrofonoNoAbrio: 'No se pudo abrir el micrófono. Toca Seguir para intentarlo de nuevo.',
  moverVentana: 'Mover la ventana',
  cambiarTamano: 'Cambiar el tamaño',
  cerrarSeleccion: 'Cerrar selección',
  // -«Sigo+ se nota», 22-11-2026- La bienvenida tras pagar -BienvenidaSigoMas.tsx-, la placa «Plus» de la
  // portada y la tarjeta C1 de Ajustes. Sin la palabra «tope». El detalle con la prueba reusa avisoFinPrueba
  // -«Tu prueba termina el {fecha}.»-, que ya dice lo mismo en los tres idiomas.
  bienvenidaSigoTituloPrueba: 'Tu prueba de Sigo+ está activa',
  bienvenidaSigoTituloActivo: 'Sigo+ activo',
  bienvenidaSigoCuerpoLectura: 'Puedes seguir leyendo hasta el final.',
  bienvenidaSigoCuerpoGrabacion: 'Puedes grabar tomas completas, sin cortes.',
  bienvenidaSigoCuerpoMarca: 'Puedes guardar tu video sin marca de agua.',
  bienvenidaSigoCuerpoGeneral: 'Lee y graba sin cortes, con Sigo+.',
  bienvenidaSigoDetalleActivada: 'Suscripción activada.',
  bienvenidaSigoCerrar: 'Cerrar confirmación',
  placaPlus: 'Plus',
  marcaSigoPlus: 'Sigo+',
  tarjetaSigoEtiquetaPrueba: '7 días gratis',
  tarjetaSigoBeneficioVoz: 'Lee con voz sin que se corte',
  tarjetaSigoBeneficioTomas: 'Graba tomas completas, sin cortes',
  tarjetaSigoBeneficioMarca: 'Tus videos, sin marca de agua',
  tarjetaSigoBeneficioSinSenal: 'Te sigue aunque no tengas señal',
  tarjetaSigoBeneficioSinSenalNota: 'Basta con descargar el idioma',
  // -G7, 10-12-2026- El cartel de la prueba en la portada -CartelPrueba.tsx-. Sin «gratis» ni precio: eso lo dice
  // la pantalla de oferta de RevenueCat, donde Play lo exige. Antes: sin estas tres claves.
  cartelPruebaTitulo: 'Prueba Sigo+ 7 días',
  cartelPruebaTexto: 'Lee y graba sin límite de tiempo.',
  cartelPruebaBoton: 'Probar',
  // -como las mejores, bloque 0, 21-12-2026- EL CIERRE AL TERMINAR LA TOMA -CierreToma.tsx, App.tsx y el visor-.
  // «Sigo te siguió» queda igual también con Velocidad fija: es la promesa de la marca -decisión de Javier-.
  cierrePrimeraLectura: "Tu primera lectura",
  cierrePalabras: "{n} palabras",
  cierrePalabraUna: "1 palabra",
  cierreTeSiguio: "Sigo te siguió, a tu ritmo.",
  cierreLlegaste: "Llegaste hasta «{extracto}»",
  cierreEscribirGuion: "Escribir mi guion",
  cierreGrabarVideo: "Grabar un video",
  cierreProbarSigoMas: "Prueba Sigo+ 7 días gratis",
  cierreCerrar: "Cerrar",
  cierreLineaLectura: "Leíste {duracion} · Sigo te siguió {n} palabras",
  cierreLineaLecturaUna: "Leíste {duracion} · Sigo te siguió 1 palabra",
  cierreLineaLecturaSinPalabras: "Leíste {duracion}",
  cierrePrimeraToma: "Tu primera toma · {duracion}",
  cierreTeSiguioPalabras: "Sigo te siguió {n} palabras",
  cierreTeSiguioUnaPalabra: "Sigo te siguió 1 palabra",
  cierreDatoToma: "{duracion} · Sigo te siguió {n} palabras",
  cierreDatoTomaUna: "{duracion} · Sigo te siguió 1 palabra",
  cierreGuardarEnGaleria: "Guardar en la galería",
  // -te-ayudo-a-empezar, 21-12-2026- «¿Te ayudo a empezar?»: la pantalla. Las ideas están en textos/ayudaEmpezar.ts.
  ayudaEncabezado: '¿Te ayudo a empezar?',
  ayudaBajada: 'Respondes cuatro preguntas y tu guion queda escrito.',
  ayudaSaltar: 'Saltar',
  ayudaSiguiente: 'Siguiente',
  ayudaListo: 'Tu guion está listo',
}

export type ClaveTexto = keyof typeof es
export type Textos = Record<ClaveTexto, string>
