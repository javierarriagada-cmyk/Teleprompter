// ARMA EL SITIO sigoteleprompter.com -sitio/public/-. 27-09-2026, docs/el-sitio.md version 2.
//
//   node sitio/armar.mjs      (desde la carpeta Teleprompter, despues de npm ci)
//
// Se arma con un script, y no escribiendo el HTML a mano, por tres cosas que tienen que salir
// de la aplicacion y no de una copia que se separe:
//
//   1. LA MARCA sale del trazo de src/components/trazoMarca.ts: el logo de la pagina y el de
//      la aplicacion son la misma forma. trazoMarca.ts se LEE, no se edita.
//   2. LA LECTURA del telefono sale de correr el motor de la voz de la aplicacion -el modelo,
//      src/lib/motorModelo.ts- y sus subtitulos AQUI, al armar -sitio/fuente/lectura.js-.
//      -sitio-motor-actual, 20-12-2026- el seguidor y el avance salieron en G6. Antes: «sale de
//      correr la conduccion de la aplicacion -seguidor, avance- y sus subtitulos AQUI». A la pagina llega
//      solo un JSON de numeros. Ningun codigo de la aplicacion viaja a la pagina -todo
//      JavaScript publicado se puede leer-: ver la comprobacion del empaquetado, abajo.
//   3. LAS LETRAS son las de la aplicacion -@fontsource, las mismas que importa src/main.tsx-,
//      servidas desde el propio dominio, igual que GSAP y Lenis -sitio/fuente/vendor-: la
//      pagina no le pide nada a otro servidor, y eso es parte de lo que dice /privacidad.
//
//   4. LOS DOS IDIOMAS salen del mismo armado: las mismas plantillas y un archivo de textos por
//      idioma -sitio/fuente/textos/es.js y en.js-. Espanol en /, /privacidad y /soporte;
//      ingles en /en, /en/privacy y /en/support. La grabacion real de cada idioma, cuando
//      exista, va en textos/<idioma>.js, lectura.toma: ver sitio/fuente/lectura.js, "LA
//      LECTURA DEFINITIVA".
//
//   4. (-portugues-sitio, 2026-10-24-) LOS TRES IDIOMAS: se suma el portugues de Brasil, con el
//      mismo armado y las mismas plantillas -textos/pt.js-: /pt, /pt/privacidade, /pt/suporte,
//      /pt/ajuda y /pt/excluir-conta, las rutas que ya usa la app en portugues. El punto 4 de
//      arriba queda como estaba, y vale igual para los tres.
//
// Vite -que ya esta en el proyecto- solo se usa aca: para entender el TypeScript de src/ al
// calcular la lectura, y para juntar en un archivo el JavaScript de la pagina.
// Lo armado se sube al repositorio: Firebase publica sitio/public tal cual.
//
// NO PUBLICA. Publicar es de Javier: primero un canal de prueba,
// `firebase hosting:channel:deploy prueba` desde sitio/, y al dominio con su OK.

import fs from 'node:fs'
import path from 'node:path'
// -18-10-2026- pathToFileURL: en Windows import() no acepta C:\... -ver abajo, los idiomas-.
// Antes: import { fileURLToPath } from 'node:url'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build, createServer, transformWithEsbuild } from 'vite'
import { JSDOM } from 'jsdom'

// Una sola decisión habilita la tienda, sus metadatos y su aviso legal; queda apagada hasta aprobación.
// -04-11-2026- ENCENDIDA: ese día Sigo quedó pública en Play, con la 1.0 (792) en 37 países.
// Antes: const PLAY_PUBLICADO = false
const PLAY_PUBLICADO = true
const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.sigoteleprompter.app'
// -utm-mapa, 04-11-2026- POR QUÉ ENLACE LLEGA LA GENTE A PLAY. Cada enlace a la ficha lleva una etiqueta utm
// dentro de referrer=, que es el formato de Google Play Install Referrer. Play Console muestra solo «Fuente de
// UTM» y «Campaña de UTM», en Análisis de conversiones, y lo que tiene pocos visitantes lo junta en «Otro»
// -Ayuda de Play Console 9859173, leída el 04-11-. Por eso el lugar va en la campaña y no en utm_medium, que la
// consola no muestra, y no se agrega el idioma, que Play ya separa: dos campañas en vez de seis, con el poco
// tráfico que tiene el sitio. La Ayuda de la consola no dice el formato del vínculo, así que hay que comprobarlo
// en la consola unos días después de publicar. El & va como &amp; porque el enlace queda dentro de un href.
// Antes: los dos enlaces iban a PLAY_URL sin etiqueta.
const playCon = (lugar) => `${PLAY_URL}&amp;referrer=${encodeURIComponent(`utm_source=web&utm_campaign=${lugar}`)}`
// -quienes-somos, 20-12-2026- EL PERFIL DE SIGO EN CRUNCHBASE, con Javier como fundador: existe desde el
// 20-12-2026 y es la verificación externa del equipo. Lo enlaza la página Quiénes somos y lo nombra el JSON-LD.
// Sin LinkedIn, en ninguna parte del sitio: decisión de Javier, 20-12-2026.
const CRUNCHBASE_URL = 'https://www.crunchbase.com/organization/sigo-8bcb'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FUENTE = path.join(RAIZ, 'sitio/fuente')
const PUBLICO = path.join(RAIZ, 'sitio/public')
const leer = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8')

// ---------- 1. la marca ----------

const t = leer('src/components/trazoMarca.ts')
const cadena = (n) => {
  const m = t.match(new RegExp(`export const ${n} = '([^']+)'`))
  if (!m) throw new Error(`src/components/trazoMarca.ts ya no exporta ${n} como cadena: revisar armar.mjs.`)
  return m[1]
}
const objeto = (n) => {
  const m = t.match(new RegExp(`export const ${n} = (\\{[^}]+\\})`))
  if (!m) throw new Error(`src/components/trazoMarca.ts ya no exporta ${n} como objeto: revisar armar.mjs.`)
  return JSON.parse(m[1].replace(/(\w+):/g, '"$1":'))
}
const nombre = cadena('MARCA_TRAZO_NOMBRE')
const punto = objeto('MARCA_PUNTO')
const caja = objeto('MARCA_CAJA')
// "Sig" y el punto rojo, sin el lema: "TELEPROMPTER" es solo del arranque -trazoMarca.ts,
// "esa palabra despues no acompana a Sigo"-.
const vb = [caja.x, caja.y, caja.ancho, caja.alto].map((n) => +n.toFixed(2)).join(' ')
// Con resplandor: el punto es la luz de grabar encendida -docs/el-sitio.md, E0-. Cada marca
// lleva su propio filtro: dos ids iguales en la misma pagina se pisan.
function marca(id, { resplandor = true, etiqueta = true, rotulo = '' } = {}) {
  const brillo = resplandor
    ? `<defs><filter id="${id}" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="16"/></filter></defs><circle class="resplandor" cx="${punto.cx}" cy="${punto.cy}" r="${(punto.r * 1.35).toFixed(2)}" filter="url(#${id})"/>`
    : ''
  const aria = etiqueta ? `role="img" aria-label="${rotulo}"` : 'aria-hidden="true"'
  return `<svg class="marca-svg" viewBox="${vb}" ${aria}>${brillo}<path d="${nombre}" fill="currentColor"/><circle class="punto" cx="${punto.cx}" cy="${punto.cy}" r="${punto.r}"/></svg>`
}

// ---------- los idiomas ----------

// UNA SOLA FUENTE PARA LOS TEXTOS -27-09-2026-: sitio/fuente/textos/<idioma>.js. Las plantillas
// son las mismas para los dos idiomas; cada texto es una marca {{clave}}. Asi no hay dos paginas
// copiadas a mano que se separen: una frase nueva va en los dos archivos, o el armado se para.
const IDIOMAS = {}
// -portugues-sitio, 2026-10-24- Suma el portugues de Brasil. Antes: for (const idioma of ['es', 'en']) {
for (const idioma of ['es', 'en', 'pt']) {
  // -18-10-2026- EN WINDOWS: import() con una ruta C:\... falla -«Only URLs with a scheme in: file,
  // data, and node are supported»-; con la dirección file:// anda en los dos sistemas. El sitio no se
  // podía armar en el PC de Javier. Antes: IDIOMAS[idioma] = (await import(path.join(FUENTE, 'textos', `${idioma}.js`))).default
  IDIOMAS[idioma] = (await import(pathToFileURL(path.join(FUENTE, 'textos', `${idioma}.js`)).href)).default
}
// No se cambian textos legales ni rutas al activar Play; solo las descripciones de portada.
if (PLAY_PUBLICADO) for (const t of Object.values(IDIOMAS)) {
  t.meta = { ...t.meta, descripcion: t.nuevaPortada.metaPublicada, ogDescripcion: t.nuevaPortada.ogPublicada }
}
const hojas = (o, pre = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? hojas(v, `${pre}${k}.`) : [`${pre}${k}`]))
// -portugues-sitio, 2026-10-24- LAS CLAVES ENTRE LOS TRES ARCHIVOS, no solo entre es y en: cada idioma tiene
// que tener todas las claves que tenga cualquiera de los otros. Antes:
// {
//   const es = new Set(hojas(IDIOMAS.es))
//   const en = new Set(hojas(IDIOMAS.en))
//   const faltan = [...[...es].filter((k) => !en.has(k)).map((k) => `en: ${k}`), ...[...en].filter((k) => !es.has(k)).map((k) => `es: ${k}`)]
//   if (faltan.length) throw new Error(`Los textos de los dos idiomas no tienen las mismas claves. Falta ${faltan.join(', ')}.`)
// }
{
  // -web-1.8, 23-12-2026- web18 es la portada nueva; un idioma sin web18 sigue con portada.html. Se compara aparte, abajo.
  // Antes: new Set(hojas(t))
  // Y entre los idiomas que ya tienen la portada nueva, web18 tiene que traer las mismas claves.
  const nuevas = Object.entries(IDIOMAS).filter(([, t]) => t.web18).map(([i, t]) => [i, Object.keys(t.web18)])
  const faltan18 = nuevas.flatMap(([i, c]) => [...new Set(nuevas.flatMap(([, x]) => x))].filter((k) => !c.includes(k)).map((k) => `${i}: web18.${k}`))
  if (faltan18.length) throw new Error(`La portada nueva no tiene las mismas claves en todos los idiomas. Falta ${faltan18.join(', ')}.`)
  const claves = Object.fromEntries(Object.entries(IDIOMAS).map(([i, t]) => [i, new Set(hojas(t).filter((k) => !k.startsWith('web18.')))]))
  const todas = new Set(Object.values(claves).flatMap((c) => [...c]))
  const faltan = Object.entries(claves).flatMap(([i, c]) => [...todas].filter((k) => !c.has(k)).map((k) => `${i}: ${k}`))
  if (faltan.length) throw new Error(`Los textos de los tres idiomas no tienen las mismas claves. Falta ${faltan.join(', ')}.`)
}

const DOMINIO = 'https://sigoteleprompter.com'

// -23-11-2026- Un solo grafo por portada, con el mismo editor en los tres idiomas.
function datosEstructuradosPortada(t) {
  if (!PLAY_PUBLICADO) return ''
  const editorId = `${DOMINIO}/#organization`
  const datos = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: t.meta.titulo,
        description: t.meta.descripcion,
        // -23-11-2026- Android indica disponibilidad técnica. Agregar iOS cuando salga la versión para iPhone.
        operatingSystem: 'Android',
        applicationCategory: 'UtilitiesApplication',
        url: `${DOMINIO}${t.rutas.portada}`,
        installUrl: PLAY_URL,
        inLanguage: t.idioma === 'pt' ? 'pt-BR' : t.idioma,
        offers: { '@type': 'Offer', price: '0' },
        // -23-11-2026- Sin aggregateRating ni review. Revisar las pautas de Google cuando existan reseñas reales.
        publisher: { '@id': editorId }
      },
      // -quienes-somos, 20-12-2026- La Organization suma el fundador, el país y Crunchbase, y entra la Person.
      // Antes:
      // {
      //   '@type': 'Organization',
      //   '@id': editorId,
      //   name: 'Sigo Teleprompter',
      //   url: DOMINIO,
      //   logo: `${DOMINIO}/icono.png`,
      //   email: IDIOMAS.es.correo,
      //   sameAs: [PLAY_URL]
      // }
      { ...organizacion(), email: IDIOMAS.es.correo },
      fundador(t)
    ]
  }
  return bloqueJsonLd(datos)
}

// -quienes-somos, 20-12-2026- QUIÉN HACE SIGO, PARA GOOGLE Y LAS IA. El JSON-LD dice solo lo que se lee: el nombre,
// «Chile» y el enlace a Quiénes somos están en el pie de cada página; el cargo, la ficha de Play y Crunchbase, en
// Quiénes somos, que es la url de la Person. Sin sameAs en la Person y sin LinkedIn -decisión de Javier, 20-12-.
// El email queda solo en el grafo de la portada, como estaba: Quiénes somos en inglés muestra hello@, no hola@.
const ORGANIZACION_ID = `${DOMINIO}/#organization`
const FUNDADOR_ID = `${DOMINIO}/#fundador`
function organizacion() {
  return {
    '@type': 'Organization',
    '@id': ORGANIZACION_ID,
    name: 'Sigo Teleprompter',
    url: DOMINIO,
    logo: `${DOMINIO}/icono.png`,
    founder: { '@id': FUNDADOR_ID },
    address: { '@type': 'PostalAddress', addressCountry: 'CL' },
    sameAs: [PLAY_URL, CRUNCHBASE_URL]
  }
}
function fundador(t) {
  return {
    '@type': 'Person',
    '@id': FUNDADOR_ID,
    name: t.quienesSomos.fundador,
    jobTitle: t.quienesSomos.cargo,
    worksFor: { '@id': ORGANIZACION_ID },
    url: `${DOMINIO}${t.rutas.quienesSomos}`
  }
}
// La página Quiénes somos: una AboutPage cuyo tema principal es la Organization, que nombra al fundador por @id.
function datosEstructuradosQuienesSomos(t) {
  const datos = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage',
        '@id': `${DOMINIO}${t.rutas.quienesSomos}#pagina`,
        url: `${DOMINIO}${t.rutas.quienesSomos}`,
        name: t.meta.quienesSomosTitulo,
        inLanguage: t.idioma === 'pt' ? 'pt-BR' : t.idioma,
        mainEntity: { '@id': ORGANIZACION_ID }
      },
      organizacion(),
      fundador(t)
    ]
  }
  return bloqueJsonLd(datos)
}
// Un signo < en los textos se escapa para que el navegador no lo interprete como HTML.
// -quienes-somos, 20-12-2026- Pasa a una función: ahora la usan la portada y Quiénes somos. Antes, al final de
// datosEstructuradosPortada:
//   const json = JSON.stringify(datos, null, 2).replace(/</g, '\\u003c')
//   return `<script type="application/ld+json">\n${json}\n</script>`
function bloqueJsonLd(datos) {
  const json = JSON.stringify(datos, null, 2).replace(/</g, '\\u003c')
  return `<script type="application/ld+json">\n${json}\n</script>`
}

// -sitio-cuenta, 20-10-2026- Suma borrarCuenta. Antes: const PAGINAS = ['portada', 'privacidad', 'soporte', 'ayuda']
// -quienes-somos, 20-12-2026- Suma quienesSomos: con eso entra al mapa del sitio y al hreflang de los tres idiomas.
// Antes: const PAGINAS = ['portada', 'privacidad', 'terminos', 'soporte', 'ayuda', 'borrarCuenta', 'guia']
const PAGINAS = ['portada', 'privacidad', 'terminos', 'soporte', 'ayuda', 'borrarCuenta', 'guia', 'quienesSomos']
// La ruta publica -/en/privacy- al archivo que la sirve con cleanUrls -en/privacy.html-. La
// portada en ingles es en.html y no en/index.html: asi /en se sirve sin redirigir a /en/.
const archivoDe = (ruta) => (ruta === '/' ? 'index.html' : `${ruta.slice(1)}.html`)

// Lo que va en el <head> de cada pagina para el idioma: la direccion canonica, la de la misma
// pagina en el otro idioma -hreflang, con el espanol como x-default- y og:locale.
// -portugues-sitio, 2026-10-24- CON TRES IDIOMAS «el otro idioma» deja de existir: son «los otros». hreflang
// de los tres -el portugues como «pt», sin pais, para que lo encuentre tambien Portugal-, x-default sigue en
// espanol, un og:locale:alternate por cada uno de los otros dos, y scriptIdioma recibe las rutas de la
// pagina en los tres idiomas. Antes:
// function cabeceraIdioma(t, pagina) {
//   const otro = IDIOMAS[t.idioma === 'es' ? 'en' : 'es']
//   return [
//     `<link rel="canonical" href="${DOMINIO}${t.rutas[pagina]}">`,
//     `<meta property="og:url" content="${DOMINIO}${t.rutas[pagina]}">`,
//     `<meta property="og:locale" content="${t.locale}">`,
//     `<meta property="og:locale:alternate" content="${otro.locale}">`,
//     `<link rel="alternate" hreflang="es" href="${DOMINIO}${IDIOMAS.es.rutas[pagina]}">`,
//     `<link rel="alternate" hreflang="en" href="${DOMINIO}${IDIOMAS.en.rutas[pagina]}">`,
//     `<link rel="alternate" hreflang="x-default" href="${DOMINIO}${IDIOMAS.es.rutas[pagina]}">`,
//     scriptIdioma(t, otro.rutas[pagina])
//   ].join('\n')
// }
function cabeceraIdioma(t, pagina) {
  const otros = Object.values(IDIOMAS).filter((o) => o.idioma !== t.idioma)
  const rutas = Object.fromEntries(Object.values(IDIOMAS).map((o) => [o.idioma, o.rutas[pagina]]))
  return [
    `<link rel="canonical" href="${DOMINIO}${t.rutas[pagina]}">`,
    `<meta property="og:url" content="${DOMINIO}${t.rutas[pagina]}">`,
    `<meta property="og:locale" content="${t.locale}">`,
    ...otros.map((o) => `<meta property="og:locale:alternate" content="${o.locale}">`),
    ...Object.values(IDIOMAS).map((o) => `<link rel="alternate" hreflang="${o.idioma}" href="${DOMINIO}${o.rutas[pagina]}">`),
    `<link rel="alternate" hreflang="x-default" href="${DOMINIO}${IDIOMAS.es.rutas[pagina]}">`,
    scriptIdioma(t, rutas)
  ].join('\n')
}

// EL IDIOMA EN EL NAVEGADOR -27-09-2026-. Va en el <head>, antes que nada se dibuje:
//   - Si la persona eligio un idioma -tocando ES o EN, queda en localStorage-, se respeta
//     siempre: una pagina en el otro idioma la lleva a la suya. No hay bucle: cada pagina solo
//     manda a la del idioma elegido, y esa no manda a ninguna parte.
//   - La primera vez, si no eligio nada y el idioma del navegador no empieza con "es", la
//     portada en espanol la lleva a la de ingles UNA vez: queda anotado y no se repite. Nunca
//     obliga: con el selector vuelve y queda elegido. En /en no se adivina nada.
//   - A los buscadores no se los mueve: cada pagina tiene su direccion y su hreflang.
//   - Si localStorage no esta -modo privado estricto-, no se mueve a nadie.
// No es logica de la aplicacion: es la pagina recordando un idioma.
// -portugues-sitio, 2026-10-24- CON TRES IDIOMAS. Recibe las rutas de la pagina en los tres -{ es, en, pt }-,
// no una «otra»:
//   - La eleccion guardada acepta 'pt' ademas de 'es' y 'en', y lleva a la misma pagina en ese idioma.
//   - La primera vez, la portada en espanol lleva a /pt si el navegador esta en portugues -pt-BR o pt-PT,
//     todo lo que empiece con «pt»-, a /en si esta en otro idioma que no sea espanol ni portugues, y no
//     mueve a nadie si esta en espanol. Igual que antes: una sola vez y nunca a los buscadores.
// Antes:
// function scriptIdioma(t, otra) {
//   const js = `(function(){var C='sigo-idioma',A='sigo-idioma-auto',yo='${t.idioma}',otra='${otra}';` +
//     `try{var s=window.localStorage,e=s.getItem(C);` +
//     `if(e==='es'||e==='en'){if(e!==yo)location.replace(otra);}` +
//     `else if(yo==='es'&&!s.getItem(A)&&!/bot|crawl|spider|slurp|lighthouse|headless/i.test(navigator.userAgent)){s.setItem(A,'1');` +
//     `var l=(navigator.languages&&navigator.languages[0])||navigator.language||'';if(l&&!/^es/i.test(l))location.replace(otra);}}catch(_){}` +
//     (las dos lineas siguientes, el click que guarda la eleccion, no cambian)
function scriptIdioma(t, rutas) {
  const js = `(function(){var C='sigo-idioma',A='sigo-idioma-auto',yo='${t.idioma}',r=${JSON.stringify(rutas)};` +
    `try{var s=window.localStorage,e=s.getItem(C);` +
    `if(e==='es'||e==='en'||e==='pt'){if(e!==yo)location.replace(r[e]);}` +
    `else if(yo==='es'&&!s.getItem(A)&&!/bot|crawl|spider|slurp|lighthouse|headless/i.test(navigator.userAgent)){s.setItem(A,'1');` +
    `var l=(navigator.languages&&navigator.languages[0])||navigator.language||'';if(l&&/^pt/i.test(l))location.replace(r.pt);else if(l&&!/^es/i.test(l))location.replace(r.en);}}catch(_){}` +
    `document.addEventListener('click',function(v){var a=v.target&&v.target.closest?v.target.closest('a[data-idioma]'):null;` +
    `if(a){try{localStorage.setItem(C,a.getAttribute('data-idioma'));}catch(_){}}});})();`
  return `<script>${js}</script>`
}

// "ES · EN": arriba a la derecha y en el pie. Son enlaces de verdad -funcionan sin JavaScript-
// a la misma pagina en el otro idioma.
// -portugues-sitio, 2026-10-24- «ES · EN · PT», con los mismos enlaces de verdad. SIN BANDERAS -Javier, con la
// regla del W3C «Do not use flag icons to indicate languages», https://www.w3.org/TR/i18n-html-tech-lang/
// seccion 7-: una bandera es un pais, no un idioma. Antes, la ultima linea era:
//   return `<nav class="idioma idioma-${lugar}" aria-label="${t.selector.etiqueta}">${enlace('es')}<span aria-hidden="true">·</span>${enlace('en')}</nav>`
function selector(t, pagina, lugar) {
  const enlace = (i) => {
    const actual = i === t.idioma
    return `<a href="${IDIOMAS[i].rutas[pagina]}" lang="${i}" hreflang="${i}" data-idioma="${i}"${actual ? ' aria-current="page"' : ''}>${i.toUpperCase()}</a>`
  }
  return `<nav class="idioma idioma-${lugar}" aria-label="${t.selector.etiqueta}">${Object.keys(IDIOMAS).map(enlace).join('<span aria-hidden="true">·</span>')}</nav>`
}

// Antes, en el pie: <a href="mailto:hola@sigoteleprompter.com">hola@sigoteleprompter.com</a>
// en los dos idiomas. Desde el 07-10-2026 el correo es el de cada idioma -textos, correo-: en
// ingles, hello@.
// -sitio-cuenta, 20-10-2026- El pie suma «Borrar cuenta» / «Delete account». Antes, la primera línea era:
//     <li><span><a href="${t.rutas.privacidad}">${t.pie.privacidad}</a></span><span><a href="${t.rutas.soporte}">${t.pie.soporte}</a></span><span><a href="${t.rutas.ayuda}">${t.pie.ayuda}</a></span></li>
// Antes: el pie agrupaba los enlaces legales en una fila de spans; se guarda abajo como historia.
// function pie(t, pagina) {
//   return `<footer class="pie">
//   <ul>
//     <li><span><a href="${t.rutas.privacidad}">${t.pie.privacidad}</a></span><span><a href="${t.rutas.terminos}">${t.pie.terminos}</a></span><span><a href="${t.rutas.soporte}">${t.pie.soporte}</a></span><span><a href="${t.rutas.ayuda}">${t.pie.ayuda}</a></span><span><a href="${t.rutas.borrarCuenta}">${t.pie.borrarCuenta}</a></span></li>
//     <li><span><a href="mailto:${t.correo}">${t.correo}</a></span><span>© Sigo</span></li>
//   </ul>
//   ${selector(t, pagina, 'pie')}
// </footer>`
// }
// El mismo pie editorial se usa en la portada y en las páginas que ya enlazan la app y Play.
// -quienes-somos, 20-12-2026- Suma la línea «Hecho en Chile por Javier Arriagada · Quiénes somos», una sola vez y
// en todas las páginas, porque todas usan este pie. El nombre sale de quienesSomos.fundador. split/join y no
// replace: un nombre con «$» no se interpreta. Antes, la función era igual pero sin la línea pie-hecho:
//   <div class="pie-meta">…</div>
//   <p class="pie-copyright">${t.nuevaPortada.copyright}</p>
function pie(t, pagina) {
  const enlaces = ['ayuda', 'soporte', 'privacidad', 'terminos', 'borrarCuenta']
  const hecho = t.pie.hechoEn.split('{nombre}').join(t.quienesSomos.fundador)
  return `<footer class="pie">
  <ul class="pie-links">${enlaces.map(p => `<li><a href="${t.rutas[p]}">${t.pie[p]}</a></li>`).join('')}</ul>
  <div class="pie-meta"><span><a href="mailto:${t.correo}">${t.correo}</a></span>${selector(t, pagina, 'pie')}</div>
  <p class="pie-hecho">${hecho} · <a href="${t.rutas.quienesSomos}">${t.pie.quienesSomos}</a></p>
  <p class="pie-copyright">${t.nuevaPortada.copyright}</p>
  ${PLAY_PUBLICADO ? `<p class="pie-marca">${t.nuevaPortada.playAviso}</p>` : ''}
</footer>`
}

// La franja conserva la acción aprobada, con el selector real y el controlador franja.js.
// -franja, 01-11-2026- Javier sacó «Sigo está en prueba.»: queda solo la invitación. Antes:
//   <a class="franja-msg" href="#prueba">${t.prueba.franja} <span>${t.prueba.franjaAccion}</span></a>
// -play-arriba, 01-11-2026- Javier: arriba también va un botón a Play, apagado hasta publicar. Es solo
// texto, sin el logo de Play: Google no deja usar su ícono suelto en marketing, y la insignia oficial
// sigue en el cierre. Lleva otro id para que franja.js no lo trate como invitación que se cierra.
// Antes: if (PLAY_PUBLICADO) return ''
function franja(t) {
  if (PLAY_PUBLICADO) return `<div class="franja-prueba franja-play" id="franja-play">
  ${selector(t, 'portada', 'franja')}
  <a class="franja-boton" href="${playCon('franja')}">${t.nuevaPortada.playBoton}&nbsp;→</a>
</div>`
  return `<div class="franja-prueba" id="franja-prueba">
  ${selector(t, 'portada', 'franja')}
  <a class="franja-msg" href="#prueba"><span>${t.prueba.franjaAccion}</span></a>
  <button class="franja-cerrar" type="button" aria-label="${t.nuevaPortada.cerrar}" aria-controls="franja-prueba"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11"/></svg></button>
</div>`
}

// Las tres insignias son los SVG oficiales sin cambios; el idioma decide cuál se sirve.
// Antes (26-11-2026): guía y portada compartían la etiqueta insignia.
function accionPlay(t, lugar = 'insignia') {
  if (!PLAY_PUBLICADO) return textos(leer('sitio/fuente/invitacion.html'), t, 'invitacion.html')
  const idioma = { es: 'Spanish-LATAM', en: 'English', pt: 'Portuguese-Brazil' }[t.idioma]
  return `<a class="cierre-play" href="${playCon(lugar)}"><img src="/activos/google-play/GetItOnGooglePlay_Badge_Web_color_${idioma}.svg" alt="${t.nuevaPortada.playAlt}" width="189" height="56"${t.web18 && !lugar.startsWith('guia') ? ' loading="lazy"' : ''}></a>`
}

// -quienes-somos, 20-12-2026- LA FOTO DEL FUNDADOR, solo si textos/<idioma>.js la trae -quienesSomos.fundadorFoto-.
// Vacía no deja hueco: la página se arma igual. Tiene que ser un archivo del sitio -/activos/...-: una foto
// enlazada desde otro servidor sería un pedido a otro servidor, y el sitio no hace ninguno -ver /privacidad-.
function fotoFundador(t) {
  const foto = t.quienesSomos.fundadorFoto
  if (!foto) return ''
  if (!foto.startsWith('/activos/') || foto.includes('..')) throw new Error(`textos/${t.idioma}.js: quienesSomos.fundadorFoto tiene que estar en /activos/ del propio sitio, no ${foto}.`)
  return `<figure class="captura"><img src="${foto}" alt="${t.quienesSomos.fundador}" loading="lazy" decoding="async"></figure>`
}

// -quienes-somos, 20-12-2026- Los enlaces de Quiénes somos: Google Play -con su etiqueta utm, como los otros-, la
// ayuda, los términos y el perfil de Crunchbase.
function enlacesQuienesSomos(t) {
  const enlaces = [
    ...(PLAY_PUBLICADO ? [`<a href="${playCon('quienes-somos')}">${t.quienesSomos.play}</a>`] : []),
    `<a href="${t.rutas.ayuda}">${t.pie.ayuda}</a>`,
    `<a href="${t.rutas.terminos}">${t.pie.terminos}</a>`,
    `<a href="${CRUNCHBASE_URL}">${t.quienesSomos.crunchbase}</a>`
  ]
  return `<ul class="lista">\n    ${enlaces.map((a) => `<li>${a}</li>`).join('\n    ')}\n  </ul>`
}

function capturaSeccion(s) {
  return s.imagen
    ? `\n  <figure class="captura"><img src="/capturas/${s.imagen}" alt="${s.alt}" width="${s.ancho ?? 540}" height="${s.alto ?? 1111}" loading="lazy" decoding="async"></figure>`
    : ''
}

// Llena las marcas {{clave}} con los textos del idioma. Las listas de privacidad y soporte se
// arman aca. Si una marca no tiene texto, se para.
function textos(html, t, donde) {
  const derivados = {
    'privacidad.lista': t.privacidad.puntos.map((x) => `<li>${x}</li>`).join('\n    '),
    'terminos.secciones': t.terminos.secciones.map((s) => `<h2>${s.titulo}</h2>\n  ${s.parrafos.map((x) => `<p>${x}</p>`).join('\n  ')}`).join('\n  '),
    'soporte.lista': t.soporte.puntos.map((x) => `<li>${x}</li>`).join('\n    '),
    // -quienes-somos, 20-12-2026-
    'quienesSomos.foto': fotoFundador(t),
    'quienesSomos.enlaces': enlacesQuienesSomos(t),
    // -18-10-2026- LAS FOTOS VAN DESPUÉS -Javier-: el manual sale primero solo con texto, para que Ayuda
    // de la app deje de abrir una página inexistente. s.captura dice qué foto va en cada sección: queda
    // en los textos como la lista de lo que falta, pero no se muestra. Antes:
    // 'ayuda.secciones': t.ayuda.secciones.map((s) => `<h2>${s.titulo}</h2>\n  ${s.parrafos.map((x) => `<p>${x}</p>`).join('\n  ')}\n  <p class="captura">${s.captura}</p>`).join('\n  ')
    // -18-10-2026, más tarde- CON FOTO DONDE YA HAY -Javier: «saca las fotos»-: la sección con s.imagen la
    // muestra debajo del texto, con s.alt; las demás siguen solo con texto y su s.captura dice qué foto falta.
    // Las fotos salen del emulador y viven en sitio/fuente/capturas: abajo se copian a public/capturas.
    // Antes: 'ayuda.secciones': t.ayuda.secciones.map((s) => `<h2>${s.titulo}</h2>\n  ${s.parrafos.map((x) => `<p>${x}</p>`).join('\n  ')}`).join('\n  ')
    // -22-11-2026- Un enlace desde la portada identifica una sección y su captura tiene otra proporción.
    // Antes:
    // 'ayuda.secciones': t.ayuda.secciones.map((s) => `<h2>${s.titulo}</h2>\n  ${s.parrafos.map((x) => `<p>${x}</p>`).join('\n  ')}` +
    // (s.imagen ? `\n  <figure class="captura"><img src="/capturas/${s.imagen}" alt="${s.alt}" width="540" height="1111" loading="lazy" decoding="async"></figure>` : '')).join('\n  ')
    'ayuda.secciones': t.ayuda.secciones.map((s) => {
      const id = s.id ? ` id="${s.id}"` : ''
      const parrafos = s.parrafos.map((x) => `<p>${x}</p>`).join('\n  ')
      const captura = capturaSeccion(s)
      const enlace = s.enlaceGuia ? `<p><a href="${t.rutas.guia}">${t.guia.titulo}</a></p>` : ''
      return `<h2${id}>${s.titulo}</h2>\n  ${parrafos}${enlace}${captura}`
    }).join('\n  ')
  }
  return html.replace(/\{\{([\w.]+)\}\}/g, (_, clave) => {
    if (clave in derivados) return derivados[clave]
    const v = clave.split('.').reduce((o, k) => (o == null ? undefined : o[k]), t)
    if (typeof v !== 'string') throw new Error(`${donde} (${t.idioma}): no hay texto para {{${clave}}} en textos/${t.idioma}.js.`)
    return v
  })
}

// ---------- 2. la lectura ----------

// lectura.js importa el TypeScript de src/: Vite lo carga como lo cargaria una prueba. Una
// lectura por idioma: el guion del telefono es el de textos/<idioma>.js.
const servidor = await createServer({
  root: RAIZ,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] }
})
const lecturas = {}
try {
  const modulo = await servidor.ssrLoadModule('/sitio/fuente/lectura.js')
  for (const [idioma, t] of Object.entries(IDIOMAS)) {
    // -portugues-sitio, 2026-10-24- Con el idioma del guion -lectura.js-. Antes: lecturas[idioma] = modulo.armarLectura(RAIZ, t.lectura)
    lecturas[idioma] = modulo.armarLectura(RAIZ, t.lectura, idioma)
    console.log(`${idioma}: ${lecturas[idioma].resumen}`)
  }
} finally {
  await servidor.close()
}

// ---------- 3. el JavaScript de la pagina ----------

const empaquetado = await build({
  root: RAIZ,
  configFile: false,
  logLevel: 'warn',
  publicDir: false,
  build: {
    write: false,
    target: 'es2019',
    minify: 'esbuild',
    lib: { entry: path.join(FUENTE, 'demo.js'), formats: ['iife'], name: 'Sigo', fileName: () => 'sitio.js' }
  }
})
const salida = (Array.isArray(empaquetado) ? empaquetado[0] : empaquetado).output
// NINGUN CODIGO DE LA APLICACION EN LA PAGINA. Todo lo que el empaquetado junto tiene que ser
// de sitio/fuente, y nunca lectura.js -que si usa la aplicacion, pero solo aca, al armar- ni
// los textos -van en el HTML-. Si alguien agrega un import de src/ o de una biblioteca, se para.
const modulos = Object.values(salida[0].modules || {}).length ? Object.keys(salida[0].modules) : salida[0].moduleIds
// -18-10-2026- EN WINDOWS el empaquetado nombra los módulos con / -C:/Users/...- y FUENTE viene con \:
// no calzaba ninguno y todos salían como ajenos. Se comparan los dos con /, que en Linux no cambia nada.
// Antes: const ajenos = (modulos || []).filter((m) => !m.startsWith(FUENTE + path.sep) || m.endsWith(`${path.sep}lectura.js`) || m.includes(`${path.sep}vendor${path.sep}`) || m.includes(`${path.sep}textos${path.sep}`))
const conBarras = (p) => p.replace(/\\/g, '/')
const fuenteConBarras = conBarras(FUENTE) + '/'
const ajenos = (modulos || []).filter((m) => {
  const b = conBarras(m)
  return !b.startsWith(fuenteConBarras) || b.endsWith('/lectura.js') || b.includes('/vendor/') || b.includes('/textos/')
})
if (salida.length !== 1 || !modulos || !modulos.length || ajenos.length) {
  throw new Error(`El JavaScript de la pagina junta algo que no es de sitio/fuente: ${ajenos.join(', ') || '(sin lista de modulos)'}. A la pagina no viaja codigo de la aplicacion: lo que haga falta se calcula en lectura.js y va en el JSON.`)
}
const codigo = salida[0].code

// ---------- 4. las paginas ----------

// Sin los comentarios: explican la hoja a quien la edita, no a quien la baja.
const estilo = leer('sitio/fuente/estilo.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*\n+/g, '\n').trim()

// -web-1.8, 23-12-2026- LA HOJA DE LA PORTADA NUEVA: suma la suya y deja afuera las reglas de las secciones que ya no
// tiene -carrusel, usos, resguardo, paginas interiores-, para no pesar mas que la anterior.
const SIN_USO = /\.(acento|idioma-arriba|prueba-titulo|prueba-texto|interior|cabecera|lista|correo|captura|seccion-ancha|interno|kicker|franja-msg|interno-video|video-copy|video-nota|proto-tel-guiones|usos-editorial|uso-momento|uso-pantalla|uso-copy|uso-enlace|galeria-[a-z]+|g-wide|resguardo|resguardo-copy|resguardo-foto|cierre-disp|cierre-accion|cierre-invita|cierre-mail|idiomas)(?![\w-])/
const compacta = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/([^{}]+)\{([^{}]*)\}/g, (todo, sel, decl) => {
  const quedan = sel.split(',').filter((s) => !SIN_USO.test(s))
  return quedan.length ? `${quedan.join(',').trim()}{${decl.replace(/\s+/g, ' ').trim()}}\n` : ''
}).replace(/@media[^{}]*\{\s*\}/g, '').replace(/\n\s+/g, '\n').trim()
const estilo18 = (await transformWithEsbuild(compacta(leer('sitio/fuente/estilo.css') + leer('sitio/fuente/estilo-1.8.css')), 'estilo.css', { loader: 'css', minify: true, target: ['chrome87', 'safari14'] })).code.trim()

// -web-1.8- El guion de la escena 6, con sus huecos en el estado inicial: el primero activo, los demas vacios.
function hojaGuion(w) {
  const frase = (f) => f.replace(/\{(\d)\}/, (_, i) => { const n = +i + 1; return `<b class="hueco ${n === 1 ? 'activa' : 'vacio'}" data-n="${n}"><i>${w['h' + n]}</i><span>${w['r' + n]}</span></b>` })
  return [[w.f1], [w.f2, w.f3], [w.f4], [w.f5]].map((p) => `          <p>${p.map(frase).join(' ')}</p>`).join('\n')
}

// -web-1.8- La descarga del medio. En un idioma sin video toma su lugar, con una frase: el enlace #video sigue llegando.
function descargaMedio(t) {
  if (t.video.archivo) return `<div class="descarga-medio">${accionPlay(t, 'medio')}</div>`
  return `<div class="descarga-medio sin-video" id="video"><p class="titular">${t.web18.videoFrase.split(/(?<=\.) /).map((f) => `<span>${f}</span>`).join(' ')}</p>${accionPlay(t, 'medio')}</div>`
}

function llenar(texto, valores, donde) {
  let html = texto
  for (const [marca, valor] of Object.entries(valores)) {
    // split/join y no replace: el texto puede traer "$&" y replace lo interpretaria.
    const partes = html.split(marca)
    if (partes.length !== 2) throw new Error(`${donde}: la marca ${marca} aparece ${partes.length - 1} veces, tiene que aparecer una.`)
    html = partes.join(valor)
  }
  const sobrante = html.match(/\/\*@[\w-]+\*\/|<!--@[\w-]+-->|@(guion|nombre|rotulo)@|\{\{[\w.]+\}\}/)
  if (sobrante) throw new Error(`${donde}: quedo sin llenar ${sobrante[0]}.`)
  return html
}

const paginas = {}
for (const [idioma, t] of Object.entries(IDIOMAS)) {
  const lectura = lecturas[idioma]
  if (/<\/script/i.test(JSON.stringify(lectura.datos))) throw new Error('Los datos de la lectura traen "</script": romperian la pagina.')
  const telefono = (nombre, rotulo) => llenar(textos(leer('sitio/fuente/telefono.html'), t, 'telefono.html'), { '@nombre@': nombre, '@rotulo@': rotulo, '@guion@': lectura.html }, 'telefono.html')
  const marcaInterior = `<a href="${t.rutas.portada}" aria-label="${t.inicio}">${marca('', { resplandor: false, etiqueta: false })}</a>`
  const comunes = (pagina) => ({
    '/*@estilo*/': estilo,
    '<!--@cabecera-idioma-->': cabeceraIdioma(t, pagina),
    // Antes: todas las páginas tenían el selector flotante; la portada lo integra en la franja.
    ...(pagina === 'portada' ? { '<!--@franja-->': franja(t) } : { '<!--@selector-->': selector(t, pagina, 'arriba') }),
    '<!--@pie-->': pie(t, pagina)
  })
  paginas[archivoDe(t.rutas.portada)] = llenar(textos(leer(`sitio/fuente/${t.web18 ? 'portada-1.8.html' : 'portada.html'}`), t, 'portada.html'), {
    ...comunes('portada'),
    ...(t.web18 ? { '/*@estilo*/': estilo18 } : {}),
    '<!--@datos-estructurados-->': datosEstructuradosPortada(t),
    // El HTML del video no existe sin una versión en este idioma; tampoco se solicita el MP4.
    '<!--@video-->': t.video.archivo ? textos(leer(`sitio/fuente/${t.web18 ? 'video-1.8.html' : 'video.html'}`), t, 'video.html') : '',
    '<!--@accion-play-->': accionPlay(t),
    ...(t.web18 ? { '<!--@descarga-medio-->': descargaMedio(t), '<!--@hoja-guion-->': hojaGuion(t.web18) } : {}),
    '<!--@marca-->': marca(`resplandor-entrada-${idioma}`, { rotulo: t.nuevaPortada.marca }),
    '<!--@marca-cierre-->': marca(`resplandor-cierre-${idioma}`, { rotulo: t.nuevaPortada.marca }),
    '<!--@telefono-sigo-->': telefono('sigo', t.telefono.sigo),
    '<!--@telefono-comun-->': telefono('comun', t.web18 ? t.nuevaPortada.rotuloComun.replace('<br>', ' ') : t.nuevaPortada.rotuloComun),
    '/*@datos*/': JSON.stringify({ ...lectura.datos, estilos: t.estilos })
  }, `portada.html (${idioma})`)
  paginas[archivoDe(t.rutas.guia)] = llenar(textos(leer('sitio/fuente/guia.html'), t, 'guia.html'), {
    ...comunes('guia'),
    '<!--@marca-->': marcaInterior,
    '<!--@accion-play-->': accionPlay(t, 'guia-grabar'),
    '<!--@captura-grabar-->': capturaSeccion(t.ayuda.secciones.find(s => s.enlaceGuia)),
    '<!--@captura-flotante-->': capturaSeccion(t.ayuda.secciones.find(s => s.id === 'ventana-flotante'))
  }, 'guia.html (' + idioma + ')')
  paginas[archivoDe(t.rutas.privacidad)] = llenar(textos(leer('sitio/fuente/privacidad.html'), t, 'privacidad.html'), { ...comunes('privacidad'), '<!--@marca-->': marcaInterior }, `privacidad.html (${idioma})`)
  paginas[archivoDe(t.rutas.terminos)] = llenar(textos(leer('sitio/fuente/terminos.html'), t, 'terminos.html'), { ...comunes('terminos'), '<!--@marca-->': marcaInterior }, `terminos.html (${idioma})`)
  paginas[archivoDe(t.rutas.soporte)] = llenar(textos(leer('sitio/fuente/soporte.html'), t, 'soporte.html'), { ...comunes('soporte'), '<!--@marca-->': marcaInterior }, `soporte.html (${idioma})`)
  // -18-10-2026- LA PÁGINA DE AYUDA -#134-: el PR la sumó a PAGINAS, al pie y a los textos, pero no la
  // escribía. Faltaba esta línea, y sitio/public quedaba sin ayuda.html ni en/help.html, mientras el
  // botón Ayuda de la app -#135- ya llevaba a /ayuda y daba 404.
  paginas[archivoDe(t.rutas.ayuda)] = llenar(textos(leer('sitio/fuente/ayuda.html'), t, 'ayuda.html'), { ...comunes('ayuda'), '<!--@marca-->': marcaInterior }, `ayuda.html (${idioma})`)
  // -sitio-cuenta, 20-10-2026- La página para borrar la cuenta sin la app. Sin esta línea no sale -lo que pasó
  // con Ayuda, #134-.
  paginas[archivoDe(t.rutas.borrarCuenta)] = llenar(textos(leer('sitio/fuente/borrar-cuenta.html'), t, 'borrar-cuenta.html'), { ...comunes('borrarCuenta'), '<!--@marca-->': marcaInterior }, `borrar-cuenta.html (${idioma})`)
  // -quienes-somos, 20-12-2026- Quiénes somos. Sin esta línea no sale, aunque esté en PAGINAS -lo que pasó con Ayuda, #134-.
  // -quienes-somos, 20-12-2026, punto 3- Suma el JSON-LD AboutPage. Antes: { ...comunes('quienesSomos'), '<!--@marca-->': marcaInterior }
  paginas[archivoDe(t.rutas.quienesSomos)] = llenar(textos(leer('sitio/fuente/quienes-somos.html'), t, 'quienes-somos.html'), { ...comunes('quienesSomos'), '<!--@marca-->': marcaInterior, '<!--@datos-estructurados-->': datosEstructuradosQuienesSomos(t) }, `quienes-somos.html (${idioma})`)
}

// Lo que arma este script, y nada mas: lo que quede de un armado anterior se borra.
// -18-10-2026- Y las fotos del manual, en capturas. Antes: [..., 'sitio.js', 'fuentes', 'vendor', 'icono.png']
// -utm-mapa, 04-11-2026- Y robots.txt y sitemap.xml, que se arman abajo. Antes: [..., 'capturas', 'activos'])
const armados = new Set([...Object.keys(paginas).map((a) => a.split('/')[0]), 'sitio.js', 'fuentes', 'vendor', 'icono.png', 'capturas', 'activos', 'robots.txt', 'sitemap.xml'])
// Antes de limpiar se comprueba el destino absoluto: una ruta ajena al sitio nunca se borra.
if (path.resolve(PUBLICO) !== path.resolve(RAIZ, 'sitio/public')) throw new Error('Destino de armado fuera de sitio/public.')
for (const viejo of fs.readdirSync(PUBLICO)) {
  if (armados.has(viejo)) continue
  fs.rmSync(path.join(PUBLICO, viejo), { recursive: true })
  console.log(`sitio/public/${viejo} borrado: ya no lo arma este script`)
}

// -18-10-2026- LAS FOTOS DEL MANUAL, tal cual desde sitio/fuente/capturas. La carpeta se rehace entera: una
// foto que se saca de la fuente no queda servida.
fs.rmSync(path.join(PUBLICO, 'capturas'), { recursive: true, force: true })
fs.mkdirSync(path.join(PUBLICO, 'capturas'), { recursive: true })
for (const foto of fs.readdirSync(path.join(FUENTE, 'capturas'))) {
  fs.copyFileSync(path.join(FUENTE, 'capturas', foto), path.join(PUBLICO, 'capturas', foto))
}

// Los activos se publican desde una sola fuente; el MP4 aprobado se conserva únicamente en docs/play.
// -sitio-motor-actual, 20-12-2026- EL VIDEO DESDE EL REPO. docs/play/ficha/video/<archivo> no está en el
// repositorio -solo sus licencias-, pero el mismo MP4 ya está publicado en sitio/public/activos/video/. Si falta
// en docs, se usa el publicado, tal cual: se lee ANTES de borrar activos -abajo se rehace la carpeta entera- y se
// escribe con los mismos bytes, sin reemplazarlo por otro archivo. Si no está en ninguno de los dos, el armado se
// para diciendo cuál falta. Antes, este bloque no existía y el copiado de abajo leía solo docs: sin ese archivo
// el armado se paraba con un ENOENT de copyFileSync, después de haber borrado sitio/public/activos.
const videos = []
for (const t of Object.values(IDIOMAS)) {
  if (!t.video.archivo) continue
  if (!t.video.archivo.startsWith('/activos/video/') || t.video.archivo.includes('..')) throw new Error('Ruta de video fuera de /activos/video/.')
  const archivo = path.basename(t.video.archivo)
  const enDocs = path.join(RAIZ, 'docs/play/ficha/video', archivo)
  const publicado = path.join(PUBLICO, 'activos/video', archivo)
  if (fs.existsSync(enDocs)) {
    videos.push({ archivo, origen: enDocs })
  } else if (fs.existsSync(publicado)) {
    videos.push({ archivo, bytes: fs.readFileSync(publicado) })
    console.log(`video ${archivo}: no está en docs/play/ficha/video; se usa el ya publicado en sitio/public/activos/video, sin cambios`)
  } else {
    throw new Error(`Falta el video ${archivo} de textos/${t.idioma}.js -video.archivo-: no está en docs/play/ficha/video/ ni en sitio/public/activos/video/.`)
  }
}
fs.rmSync(path.join(PUBLICO, 'activos'), { recursive: true, force: true })
// Antes: se copiaba toda la carpeta, incluidas las notas internas .md. La web solo necesita los activos.
fs.cpSync(path.join(FUENTE, 'activos'), path.join(PUBLICO, 'activos'), {
  recursive: true,
  filter: (origen) => path.extname(origen).toLowerCase() !== '.md'
})
// -sitio-motor-actual, 20-12-2026- Cada video desde donde se encontró arriba: docs, o los bytes del ya publicado.
// La ruta ya se comprobó arriba. Antes:
// for (const t of Object.values(IDIOMAS)) {
//   if (!t.video.archivo) continue
//   if (!t.video.archivo.startsWith('/activos/video/') || t.video.archivo.includes('..')) throw new Error('Ruta de video fuera de /activos/video/.')
//   const archivo = path.basename(t.video.archivo)
//   fs.mkdirSync(path.join(PUBLICO, 'activos/video'), { recursive: true })
//   fs.copyFileSync(path.join(RAIZ, 'docs/play/ficha/video', archivo), path.join(PUBLICO, 'activos/video', archivo))
// }
for (const v of videos) {
  fs.mkdirSync(path.join(PUBLICO, 'activos/video'), { recursive: true })
  const destino = path.join(PUBLICO, 'activos/video', v.archivo)
  if (v.origen) fs.copyFileSync(v.origen, destino)
  else fs.writeFileSync(destino, v.bytes)
}

// -23-11-2026- Las notas internas se quedan en la fuente. Se quitan después de resolver los marcadores,
// usando sus posiciones en el HTML original para conservar intactos scripts, estilos y espacios.
function quitarComentariosHtml(html) {
  const dom = new JSDOM(html, { includeNodeLocations: true })
  const { document, NodeFilter } = dom.window
  const rangos = []
  const recorrer = (raiz) => {
    const nodos = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_COMMENT)
    for (let nodo = nodos.nextNode(); nodo; nodo = nodos.nextNode()) {
      if (nodo.nodeType === dom.window.Node.COMMENT_NODE) {
        const rango = dom.nodeLocation(nodo)
        if (html.startsWith('<!--', rango.startOffset)) rangos.push(rango)
      } else if (nodo.localName === 'template' && nodo.content) {
        recorrer(nodo.content)
      }
    }
  }
  recorrer(document)
  dom.window.close()

  const partes = []
  let desde = 0
  for (const { startOffset, endOffset } of rangos.sort((a, b) => a.startOffset - b.startOffset)) {
    partes.push(html.slice(desde, startOffset))
    desde = endOffset
  }
  partes.push(html.slice(desde))
  return partes.join('')
}

for (const [archivo, html] of Object.entries(paginas)) {
  fs.mkdirSync(path.dirname(path.join(PUBLICO, archivo)), { recursive: true })
  // Se eliminan blancos finales del HTML generado, sin borrar los comentarios de la fuente.
  // Antes: fs.writeFileSync(path.join(PUBLICO, archivo), html.replace(/[ \t]+$/gm, ''))
  const limpio = quitarComentariosHtml(html.replace(/[ \t]+$/gm, ''))
  fs.writeFileSync(path.join(PUBLICO, archivo), limpio)
  console.log(`sitio/public/${archivo}`, Buffer.byteLength(limpio), 'bytes')
}
fs.writeFileSync(path.join(PUBLICO, 'sitio.js'), codigo)
console.log('sitio/public/sitio.js', Buffer.byteLength(codigo), 'bytes')

// -utm-mapa, 04-11-2026- ROBOTS Y MAPA DEL SITIO, armados con las mismas rutas que las páginas: si se agrega una
// página, entra sola. Hasta hoy los dos daban 404. Según Google, un sitio de unas 500 páginas o menos y bien
// enlazado no necesariamente necesita mapa -Search Central, «Información general sobre los sitemaps», leída el
// 04-11-. Igual cuesta poco y sirve para enviarlo a Search Console, donde el dominio ya está verificado.
// El mapa no repite hreflang, porque ya va en el <head> de cada página. Tampoco lleva lastmod, para no poner una
// fecha que no sea la del último cambio real.
const direcciones = PAGINAS.flatMap((p) => Object.values(IDIOMAS).map((t) => `${DOMINIO}${t.rutas[p]}`))
const mapa = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${direcciones.map((d) => `  <url><loc>${d}</loc></url>`).join('\n')}
</urlset>
`
fs.writeFileSync(path.join(PUBLICO, 'sitemap.xml'), mapa)
console.log('sitio/public/sitemap.xml', direcciones.length, 'direcciones')
fs.writeFileSync(path.join(PUBLICO, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${DOMINIO}/sitemap.xml\n`)
console.log('sitio/public/robots.txt')

// ---------- 5. letras y bibliotecas ----------

fs.mkdirSync(path.join(PUBLICO, 'fuentes'), { recursive: true })
const letras = [
  ['source-serif-4', 'source-serif-4-latin-400-normal.woff2'],
  ['source-serif-4', 'source-serif-4-latin-600-normal.woff2'],
  ['source-sans-3', 'source-sans-3-latin-400-normal.woff2'],
  ['source-sans-3', 'source-sans-3-latin-600-normal.woff2'],
  // -web-1.9, 25-12-2026- La de los estilos Palabra y Luz de la demostracion.
  ['source-sans-3', 'source-sans-3-latin-800-normal.woff2']
]
for (const [paquete, archivo] of letras) {
  fs.copyFileSync(path.join(RAIZ, 'node_modules/@fontsource', paquete, 'files', archivo), path.join(PUBLICO, 'fuentes', archivo))
}
// -web-1.9, 25-12-2026- La palabra clave de Editorial va en la misma letra que lleva la app -public/fuentes-, con su
// licencia, que sale de public/licencias.json: la pagina y la app no pueden decir dos cosas distintas.
fs.copyFileSync(path.join(RAIZ, 'public/fuentes/NotoSerif-BoldItalic.ttf'), path.join(PUBLICO, 'fuentes/NotoSerif-BoldItalic.ttf'))
{
  const buscar = (o) => (Array.isArray(o) ? o : Object.values(o)).flatMap((x) => (x && typeof x === 'object' ? (x.nombre === 'Noto Serif Bold Italic' ? [x] : buscar(x)) : []))
  const [noto] = buscar(JSON.parse(leer('public/licencias.json')))
  if (!noto || !noto.texto) throw new Error('public/licencias.json ya no trae la licencia de Noto Serif Bold Italic.')
  fs.writeFileSync(path.join(PUBLICO, 'fuentes', 'OFL-noto-serif.txt'), noto.texto)
}
// Las dos familias son SIL Open Font License: la licencia viaja con las letras.
fs.copyFileSync(path.join(RAIZ, 'node_modules/@fontsource/source-serif-4/LICENSE'), path.join(PUBLICO, 'fuentes', 'OFL-source-serif-4.txt'))
fs.copyFileSync(path.join(RAIZ, 'node_modules/@fontsource/source-sans-3/LICENSE'), path.join(PUBLICO, 'fuentes', 'OFL-source-sans-3.txt'))

fs.mkdirSync(path.join(PUBLICO, 'vendor'), { recursive: true })
for (const archivo of fs.readdirSync(path.join(FUENTE, 'vendor'))) {
  fs.copyFileSync(path.join(FUENTE, 'vendor', archivo), path.join(PUBLICO, 'vendor', archivo))
}
