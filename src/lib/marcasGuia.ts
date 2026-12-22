// MARCAS DE GUÍA DE PRIMERA VEZ -tarea 105, PASO 2, 06-10-2026-.
//
// Tres marcas, una vez en la vida cada una. Un usuario nuevo: la primera vez que
// usa cada opción sale esa marca; si encuentra las tres en su primera sesión, en
// las tres le sale. Nunca dos a la vista a la vez: si hay una abierta, la otra
// espera a que se cierre; luego al hacer su acción sale.
//
// Cada una queda vista en localStorage para siempre SOLO con «Entendido» o al usar
// el control señalado -mismo try/catch que teleprompter_bienvenida_puesta-. Tocar
// afuera la cierra pero NO la gasta. Idioma: vuelve al pegar/blur de nuevo. Recuadro y
// palma: no vuelven mientras la condición siga igual — recuadro solo si el fondo sale
// de Recuadro y se vuelve a elegir; palma solo si se apagan gestos y se vuelven a encender.
// Antes: afuera no gastaba pero el efecto las volvía a sacar al instante (condición igual).
//
// La lógica es pura para probarla sin montar la UI. MarcaGuia solo dibuja.
//
// -pistas una vez, 21-12-2026- MOSTRARLA YA LA GASTA. Javier veía «Mantén apretado Leer para grabar directo» cada
// vez que abría la app: la pista se mostraba sin gastarse y solo la gastaban tocar el globo o usar el control;
// tocar afuera, entrar a leer o cerrar la app la dejaban pendiente y volvía en la visita siguiente. Ahora
// abrirMarcaSiCorresponde la deja vista en el acto. El globo se cierra al tocarlo, al tocar afuera o al salir de la
// pantalla, y no vuelve. Vale para las ocho. Para no gastar una que nadie vio, quien la abre comprueba antes que el
// control al que apunta exista. marcaYaVista decide si se abre, nunca si se cierra: una abierta sigue a la vista
// aunque ya figure como vista. Las suspensiones de recuadro y palma ya no hacen falta y quedan como «Antes:».
// Antes -hasta el 21-12-2026-, el párrafo de arriba que dice que «tocar afuera la cierra pero NO la gasta».

// -como-las-mejores, bloque A, 21-12-2026- Cinco pistas nuevas en la portada: deslizar las filas de guiones -sin globo: la primera fila se
// corre sola y vuelve- y mantener apretado Leer, un guion y una toma -en globo-. Antes:
// export type IdMarcaGuia = 'idioma' | 'recuadro' | 'palma' | 'subtitulos'
export type IdMarcaGuia = 'idioma' | 'recuadro' | 'palma' | 'subtitulos' | 'deslizarGuiones' | 'mantenerGuion' | 'mantenerLeer' | 'mantenerToma'

export const CLAVE_MARCA_IDIOMA = 'teleprompter_marca_idioma'
export const CLAVE_MARCA_RECUADRO = 'teleprompter_marca_recuadro'
export const CLAVE_MARCA_PALMA = 'teleprompter_marca_palma'
export const CLAVE_MARCA_SUBTITULOS = 'teleprompter_marca_subtitulos'
// -como-las-mejores, bloque A, 21-12-2026-
export const CLAVE_MARCA_DESLIZAR_GUIONES = 'teleprompter_marca_deslizar_guiones'
export const CLAVE_MARCA_MANTENER_GUION = 'teleprompter_marca_mantener_guion'
export const CLAVE_MARCA_MANTENER_LEER = 'teleprompter_marca_mantener_leer'
export const CLAVE_MARCA_MANTENER_TOMA = 'teleprompter_marca_mantener_toma'

// Id del bloque molde del guion Hola -bienvenida.ts-. No es id de guion.
export const ID_BLOQUE_HOLA = 'b-bienvenida-1'

const CLAVES: Record<IdMarcaGuia, string> = {
  idioma: CLAVE_MARCA_IDIOMA,
  recuadro: CLAVE_MARCA_RECUADRO,
  palma: CLAVE_MARCA_PALMA,
  subtitulos: CLAVE_MARCA_SUBTITULOS,
  deslizarGuiones: CLAVE_MARCA_DESLIZAR_GUIONES,
  mantenerGuion: CLAVE_MARCA_MANTENER_GUION,
  mantenerLeer: CLAVE_MARCA_MANTENER_LEER,
  mantenerToma: CLAVE_MARCA_MANTENER_TOMA
}

// Mientras hay una marca a la vista, no sale otra. No se persiste.
// Antes: tope de «una marca por apertura/sesión» — al salir una quedaba true y
// bloqueaba las demás aunque se hubiera cerrado con Entendido.
let marcaALaVista = false

// -pistas una vez, 21-12-2026- Retiradas: si mostrarla ya la gasta, no hay cierre afuera que suspender. Antes:
// // Tras tocar afuera, recuadro/palma no vuelven mientras la condición siga.
// // No se persisten. Idioma no usa esto: su disparo es por acción (pegar/blur).
// let suspenderRecuadroHastaSalir = false
// let suspenderPalmaHastaApagar = false

export function hayMarcaALaVista(): boolean {
  return marcaALaVista
}

// Antes: nombre hayMarcaEnSesion; el flag ya no es tope de sesión.
export function hayMarcaEnSesion(): boolean {
  return marcaALaVista
}

export function registrarMarcaEnSesion(): void {
  marcaALaVista = true
}

// Al cerrar (Entendido, afuera, usar el control o desmontar): libera para que otra
// pueda salir al hacer su acción en la misma sesión.
// Antes: solo se llamaba al desmontar o tocar afuera; con Entendido o al usar el
// control no se liberaba y las demás quedaban bloqueadas.
export function liberarMarcaEnSesion(): void {
  marcaALaVista = false
}

// -pistas una vez, 21-12-2026- Retirada: tocar afuera ya no deja nada pendiente, porque la pista se gastó al abrirse. Antes:
// // Tocar afuera: no gasta forever, pero recuadro/palma no reaparecen con la misma
// // condición. Se limpia al salir de Recuadro / apagar gestos (ver debeMostrar*).
// export function registrarCierreAfuera(id: IdMarcaGuia): void {
//   if (id === 'recuadro') suspenderRecuadroHastaSalir = true
//   else if (id === 'palma') suspenderPalmaHastaApagar = true
// }

export function marcaYaVista(id: IdMarcaGuia): boolean {
  try {
    return localStorage.getItem(CLAVES[id]) === 'true'
  } catch (e) {
    return false
  }
}

// Queda vista para siempre: «Entendido» o usar el control -ES/EN, arrastrar el recuadro,
// interruptor-. Antes: también al tocar afuera.
// -pistas una vez, 21-12-2026- Y al abrirse: abrirMarcaSiCorresponde la llama. Usar el control sin que la pista haya
// salido sigue gastándola.
export function marcarComoVista(id: IdMarcaGuia): void {
  try {
    localStorage.setItem(CLAVES[id], 'true')
  } catch (e) {}
}

// -portugues-voz, punto 7, 2026-10-22- El aviso de que el guion está en otro idioma que la app sale una
// vez por idioma del guion, guardado igual que las marcas: una clave por idioma en localStorage, con el
// mismo try/catch. Queda visto al salir: no espera «Entendido».
export const CLAVE_AVISO_IDIOMA_GUION = 'teleprompter_aviso_idioma_guion_'

export function avisoIdiomaGuionYaVisto(idioma: string): boolean {
  try {
    return localStorage.getItem(CLAVE_AVISO_IDIOMA_GUION + idioma) === 'true'
  } catch (e) {
    return false
  }
}

export function marcarAvisoIdiomaGuionVisto(idioma: string): void {
  try {
    localStorage.setItem(CLAVE_AVISO_IDIOMA_GUION + idioma, 'true')
  } catch (e) {}
}

// Solo para las pruebas: deja la marca a la vista y el almacenamiento como al abrir.
export function reiniciarMarcasGuiaParaPruebas(): void {
  marcaALaVista = false
  // -pistas una vez, 21-12-2026- Las suspensiones se retiraron. Antes:
  // suspenderRecuadroHastaSalir = false
  // suspenderPalmaHastaApagar = false
  try {
    localStorage.removeItem(CLAVE_MARCA_IDIOMA)
    localStorage.removeItem(CLAVE_MARCA_RECUADRO)
    localStorage.removeItem(CLAVE_MARCA_PALMA)
    localStorage.removeItem(CLAVE_MARCA_SUBTITULOS)
    // -como-las-mejores, bloque A, 21-12-2026- Y las de la portada.
    localStorage.removeItem(CLAVE_MARCA_DESLIZAR_GUIONES)
    localStorage.removeItem(CLAVE_MARCA_MANTENER_GUION)
    localStorage.removeItem(CLAVE_MARCA_MANTENER_LEER)
    localStorage.removeItem(CLAVE_MARCA_MANTENER_TOMA)
    // -portugues-voz, punto 7, 2026-10-22- También los avisos de idioma del guion.
    localStorage.removeItem(CLAVE_AVISO_IDIOMA_GUION + 'es')
    localStorage.removeItem(CLAVE_AVISO_IDIOMA_GUION + 'en')
    // -portugues-app, punto 5, 2026-10-22- Y el del portugués.
    localStorage.removeItem(CLAVE_AVISO_IDIOMA_GUION + 'pt')
  } catch (e) {}
}

// El Hola: id del GUION que empieza con 'bienvenida-' -App.tsx- O el molde de bloque
// b-bienvenida-1. Antes: solo el id del guion; b-bienvenida-1 se descartaba porque no es
// id de guion, pero el molde también identifica al Hola.
export function esGuionHola(
  idGuion: string | null | undefined,
  idsBloques?: Array<string | null | undefined> | null
): boolean {
  if (typeof idGuion === 'string' && idGuion.startsWith('bienvenida-')) return true
  if (idsBloques && idsBloques.some((id) => id === ID_BLOQUE_HOLA)) return true
  return false
}

// Condiciones comunes: ni durante lectura/toma, ni encima de aviso de voz o diálogo de
// permiso, ni si ya hay otra marca a la vista.
// Antes: también rechazaban el Hola. Eso solo tiene sentido para la marca del idioma.
export type CondicionesComunes = {
  idGuion?: string | null
  idsBloques?: Array<string | null | undefined> | null
  enLecturaOToma: boolean
  hayAvisoVoz: boolean
  hayDialogoPermiso: boolean
}

export function condicionesComunesOk(c: CondicionesComunes): boolean {
  if (c.enLecturaOToma) return false
  if (c.hayAvisoVoz) return false
  if (c.hayDialogoPermiso) return false
  if (marcaALaVista) return false
  return true
}

// Idioma: pegar/importar con al menos una palabra, o blur con ≥12 -mismo umbral que
// detectarIdioma-. Pegado vacío no sale. Si ya tocó ES/EN, no sale -marca vista afuera-.
export type DisparoIdioma = 'pegar' | 'blur'

export function debeMostrarMarcaIdioma(opts: {
  yaVista: boolean
  disparo: DisparoIdioma
  palabras: number
  umbralPalabras: number
} & CondicionesComunes): boolean {
  if (opts.yaVista) return false
  if (esGuionHola(opts.idGuion, opts.idsBloques)) return false
  if (!condicionesComunesOk(opts)) return false
  // Pegar/importar sin texto: no sale.
  if (opts.disparo === 'pegar' && opts.palabras < 1) return false
  if (opts.disparo === 'blur' && opts.palabras < opts.umbralPalabras) return false
  return true
}

// Recuadro: primera vez que el fondo pasa a 'recuadro' con estadoToma listo.
// Si ya arrastró, no sale.
export function debeMostrarMarcaRecuadro(opts: {
  yaVista: boolean
  fondoEsRecuadro: boolean
  estadoListo: boolean
  yaArrastro: boolean
  // -como-las-mejores, bloque A, 21-12-2026- Corrección de Javier: con el menú de «Imagen de la cámara» abierto, el recuadro queda tapado.
  // La pista espera a que se cierre y apunta al recuadro a la vista. Opcional: sin el dato, como antes.
  menuAbierto?: boolean
} & CondicionesComunes): boolean {
  // -pistas una vez, 21-12-2026- Sin suspensión: al abrirse ya quedó vista, y yaVista la detiene. Antes:
  // // Si el fondo ya no es Recuadro, se puede volver a elegir después.
  // // Antes: sin esta suspensión; al tocar afuera el efecto la sacaba otra vez al instante.
  // if (!opts.fondoEsRecuadro) {
  //   suspenderRecuadroHastaSalir = false
  // } else if (suspenderRecuadroHastaSalir) {
  //   return false
  // }
  if (opts.yaVista) return false
  if (opts.yaArrastro) return false
  if (!opts.fondoEsRecuadro || !opts.estadoListo) return false
  if (opts.menuAbierto) return false
  if (!condicionesComunesOk(opts)) return false
  return true
}

// Palma: primera vez que se enciende Control por gestos con motivoSinGestos nulo.
// Espera mientras el modelo baja -estado === 'bajando'-; preparandoGestos es solo la clave i18n.
// También espera con diálogo de Play -pidiendoGestos- o de permiso.
export function debeMostrarMarcaPalma(opts: {
  yaVista: boolean
  gestosEncendidos: boolean
  motivoSinGestos: 'soloFrontal' | 'noDisponible' | null
  modeloBajando: boolean
  pidiendoGestos: boolean
} & CondicionesComunes): boolean {
  // -pistas una vez, 21-12-2026- Sin suspensión: al abrirse ya quedó vista, y yaVista la detiene. Antes:
  // // Si los gestos se apagan, se pueden volver a encender después.
  // // Antes: sin esta suspensión; al tocar afuera el efecto la sacaba otra vez al instante.
  // if (!opts.gestosEncendidos) {
  //   suspenderPalmaHastaApagar = false
  // } else if (suspenderPalmaHastaApagar) {
  //   return false
  // }
  if (opts.yaVista) return false
  if (!opts.gestosEncendidos) return false
  if (opts.motivoSinGestos != null) return false
  if (opts.modeloBajando) return false
  if (opts.pidiendoGestos) return false
  if (!condicionesComunesOk(opts)) return false
  return true
}


// Subtítulos: primera vez que se abre una toma con subtítulos para elegir y sin guardar.
export function debeMostrarMarcaSubtitulos(opts: {
  yaVista: boolean
  tieneSubtitulos: boolean
  sinGuardar: boolean
} & CondicionesComunes): boolean {
  if (opts.yaVista) return false
  if (!opts.tieneSubtitulos || !opts.sinGuardar) return false
  if (!condicionesComunesOk(opts)) return false
  return true
}

// Si puede salir: marca que hay una a la vista. NO la deja vista: eso solo con
// Entendido o el control. Antes: marcarComoVista(id) al abrir; y el tope era de
// sesión (no se liberaba con Entendido).
// -pistas una vez, 21-12-2026- Vuelve a dejarla vista al abrir: mostrarla la gasta. El tope sigue siendo de una a la
// vista, no de sesión. Quien llama comprueba antes que el control al que apunta exista. Antes, el cuerpo sin
// marcarComoVista(id): registrarMarcaEnSesion(); return true
export function abrirMarcaSiCorresponde(id: IdMarcaGuia, puede: boolean): boolean {
  if (!puede) return false
  if (marcaYaVista(id)) return false
  if (marcaALaVista) return false
  registrarMarcaEnSesion()
  marcarComoVista(id)
  return true
}

// -como-las-mejores, bloque A, 21-12-2026- LAS PISTAS DE LA PORTADA. Una por visita a la portada, nunca dos a la vez, en este orden:
//   1. deslizarGuiones: con dos filas de guiones o más, la primera fila se corre sola ~56 px -asoma Borrar-, vuelve
//      con resorte, se corre al otro lado -asoma Archivar- y vuelve. No es un globo: queda vista al correr.
//   2. mantenerGuion: «Mantén apretado un guion para ver más opciones.», sobre la primera fila. Espera a deslizar.
//   3. mantenerLeer: «Mantén apretado Leer para grabar directo.», sobre Leer de la tarjeta.
//   4. mantenerToma: «Mantén apretada una toma para elegir varias.», sobre la primera toma de Videos.
// Corrección de Javier: las de mantener apretado nunca en la portada de primera vez ni antes de la primera toma.
// La tira de Videos no tiene deslizar -TiraGrabaciones.tsx: se desplaza en horizontal y los gestos chocarían-, así
// que deslizar solo se enseña en la lista de guiones. Una por visita: si salieran seguidas al cerrar la anterior,
// serían una cadena de globos.
export type EstadoPortadaPistas = {
  filasGuiones: number
  tomas: number
  huboPrimeraToma: boolean
  portadaPrimeraVez: boolean
  hayAlgoEncima: boolean
}

export const ORDEN_PISTAS_PORTADA: IdMarcaGuia[] = ['deslizarGuiones', 'mantenerGuion', 'mantenerLeer', 'mantenerToma']

export function siguientePistaPortada(e: EstadoPortadaPistas, yaVista: (id: IdMarcaGuia) => boolean = marcaYaVista): IdMarcaGuia | null {
  if (e.hayAlgoEncima || marcaALaVista) return null
  if (e.portadaPrimeraVez) return null
  for (const id of ORDEN_PISTAS_PORTADA) {
    if (yaVista(id)) continue
    if (id === 'deslizarGuiones') {
      if (e.filasGuiones >= 2) return id
      continue
    }
    if (!e.huboPrimeraToma) return null
    if (id === 'mantenerGuion') {
      if (e.filasGuiones < 1) continue
      // En la lista, deslizar va antes que mantener: si deslizar no se pudo enseñar todavía -una sola fila-, mantener
      // sí puede salir; si se puede enseñar, ya salió arriba.
      return id
    }
    if (id === 'mantenerLeer') return id
    if (id === 'mantenerToma') {
      if (e.tomas >= 1) return id
      continue
    }
  }
  return null
}
