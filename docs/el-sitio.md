# El sitio — sigoteleprompter.com

## Estado actual: portada de la 1.8 — 23-12-2026

Javier comparó la portada nueva con la publicada y dijo «Sí, es mejor». Está en la rama `web-1.8` y no se
publicó: publicar requiere otro sí. Lo que sigue más abajo como «portada del PR #165» describe la anterior; el
armado, el interruptor de Play, las etiquetas y las páginas interiores siguen iguales.

- **Portada:** `portada-1.8.html`, `video-1.8.html`, `estilo-1.8.css` y `momentos.js`, con sus textos en la clave
  `web18` de cada idioma. `armar.mjs` usa esta portada si el idioma tiene `web18`; sin esa clave arma
  `portada.html`, que se conserva. El armado se para si a un idioma le falta una clave de `web18`.
- **Secciones, en orden:** entrada, Tú hablas, Sigo te espera, Subtítulos -los tres estilos son botones-, video y
  descarga, ¿No sabes qué decir? y Marca lo importante, Graba mientras lees y Encima de tu cámara, Sigo gratis y
  Sigo+, cierre. Salieron «Para qué», «La app» y la sección propia de «Guiones».
- **Video:** ES `sigo-1-8-es.mp4`, PT `sigo-1-8-pt.mp4`. EN no tiene: en su lugar van una frase y la descarga.
  Los dos MP4 viven en `sitio/public/activos/video/`; el armado los toma de ahí si no están en `docs/play`.
- **Play:** se suma la etiqueta `medio`, la descarga bajo el video. Quedan `franja`, `medio` e `insignia`.
- **Ayuda y Soporte:** las notas van entre corchetes o paréntesis, y Sigo es para teléfonos y tabletas.

## Antes: portada aprobada del PR #165 — 01-11-2026

La portada de `sitio/` traslada el prototipo `875acb1` sin publicarlo. El PR #165
continúa abierto como referencia. Se arma desde la raíz con `node sitio/armar.mjs`;
`sitio/public/` es la salida versionada. No hace falta Firebase para revisarla.

### Estructura y fuentes

- `sitio/fuente/portada.html`: escenario corto E0 → E1 → E2 → E5, Video,
  Para qué, La app, Guiones, Cierre y pie editorial.
- `sitio/fuente/textos/{es,en,pt}.js`: textos visibles, etiquetas y rutas de imágenes.
  `nuevaPortada` contiene la portada aprobada y sus traducciones. Las claves anteriores
  permanecen; los comentarios «Antes:» no describen la versión actual.
- `sitio/fuente/telefono.html`: conserva los avisos E2 fuera del recorte del teléfono,
  como el prototipo. La lectura y sus datos los genera `lectura.js` en cada idioma al armar.
  No se copian el JSON del prototipo ni código del motor al JavaScript publicado.
- `estilo.css`: hoja base y hoja del prototipo integradas, fuentes en `/fuentes/`.
  No incluye `file-adapter.css`.
- `escenas.js` y `onda.js`: recorrido, medidas y onda del prototipo aprobado.
  `portada.js` inicializa el video perezoso, revelados y galería; `demo.js` lo conecta.
  `franja.js` sigue siendo el único controlador de la invitación superior.
- `pie()` y `selector()` generan los enlaces reales, idioma guardado, canonical y hreflang.
  Privacidad, términos, soporte, ayuda y borrar cuenta mantienen contenido y rutas en los
  tres idiomas. La nueva hoja y el pie también se aplican a esas páginas.
- `sitio/fuente/activos/{es,en,pt}/`: imágenes por idioma, con rutas absolutas
  `/activos/...`. El armado copia esta carpeta a `public/activos/` y la conserva al limpiar.
  `activos/PROCEDENCIA.md` distingue captura React, personas generadas y material de ficha; no se publica.

### Video por idioma

`video.archivo` decide si existe la sección: ES apunta a
`/activos/video/sigo-version-google-play-es.mp4`; EN y PT están vacíos. Así no se asigna
el video español a otro idioma. Para habilitar una versión futura, se agrega su fuente
a `docs/play/ficha/video/` y se completa la clave del idioma correspondiente.

El armado copia el MP4 desde esa carpeta, sin duplicarlo en `sitio/fuente/`. Antes de tocar
reproducir no existe un elemento video ni se pide el MP4; el póster sí es una imagen lazy.

### Interruptor de Google Play

En `sitio/armar.mjs`: **`const PLAY_PUBLICADO = true`** desde el 04-11-2026, el día que Sigo
quedó pública en Play. Antes: «En `sitio/armar.mjs`: **`const PLAY_PUBLICADO = false`**.»

- `false`: franja de prueba, «Pronto en Google Play» e invitación por correo, sin insignia.
- `true`: desaparecen esos tres anuncios; arriba aparece el botón a la ficha, que es solo
  texto, y en el cierre la insignia oficial del
  idioma enlazada a la ficha pública; la descripción y Open Graph usan las claves sin
  «Pronto»; el pie de todas las páginas suma el aviso de marca de Google.

Este cambio no publica nada. Hace falta volver a armar; desplegar requiere otro encargo.
Los SVG oficiales se guardan sin modificar en `activos/google-play/`, con origen y SHA-256.
La insignia mide 56 px de alto y tiene 14 px de espacio libre sobre fondo liso.

### Etiquetas de los enlaces a Play, robots y mapa del sitio (04-11-2026)

- Los dos enlaces a la ficha llevan `referrer=utm_source=web&utm_campaign=<lugar>`: el botón de
  arriba se marca con `franja` y la insignia del cierre, con `insignia`. Esto se arma en `playCon`, en
  `sitio/armar.mjs`. Play Console muestra solo la fuente y la campaña de UTM, en Análisis de conversiones, y
  junta en «Otro» lo que tiene pocos visitantes (Ayuda 9859173). Por eso no se usa `utm_medium` ni se
  separa por idioma. Si el formato del vínculo funciona, hay que comprobarlo en la consola unos días después de
  publicar.
- `robots.txt` y `sitemap.xml` se arman con las mismas rutas que las páginas: son 18 direcciones, una por
  página e idioma. Search Console ya tiene verificado el dominio. El mapa se envía desde ahí.

### Revisión local y límites

Las herramientas necesarias están en `sitio/herramientas/`, con su dependencia de captura
ya usada en el prototipo; no se agregan dependencias a la app. Ver su `LEEME.md`.
`revisar-sitio.cjs` sirve `sitio/public/` por HTTP con rutas limpias y cierra el servidor
al terminar. Revisa /, /en, /pt y los interiores a 360, 392, 768 y 1440 px. Los PNG y JSON
de revisión van fuera del repo, en `C:\Users\56990\Desktop\sitio-real-capturas`.

Se revisan ambas posiciones del interruptor y se deja **true**, con `public/` rearmado.
Antes, hasta el 04-11-2026: «Se revisan ambas posiciones del interruptor y se deja **false**, con
`public/` rearmado.»
Las pruebas de la aplicación siguen siendo de lógica, sin fijar posiciones ni tamaños.
La captura del navegador no certifica comportamiento nativo en Android.

### Corrección del PR #168

No quedan imágenes provisionales. Las cámaras de EN/PT muestran las personas generadas
`persona-A.png` (uso-videos y phone-02) y `persona-C.png` (horizontal phone-08), con
licencia comercial en `docs/play/ficha/herramientas/fuente/LICENCIA-personas.txt`.
La imagen solo ocupa el recuadro de cámara con `object-fit: cover`; no se cambian controles.
Las cámaras españolas permanecen intactas.

`phone-05`, `phone-06` y `uso-ensayos` en español se recapturaron, por excepción expresa,
con el perfil limpio de Guiones, sin foco ni tomas de ejemplo, conservando contenido y
dimensiones. Antes: phone-05 tenía foco, 0:42 y sombra detrás de la cuenta; las otras dos,
esa misma sombra. EN/PT usaban antes la señal de prueba de Chrome.

Los alt de phone-03/04/05 describen ahora las imágenes que efectivamente se muestran,
en los tres idiomas. La composición española de phone-03 y los recortes de las fichas
EN/PT se conservan; sus alt no prometen controles que no aparezcan.

Se restituyeron los 26 comentarios de origin/main (11 en escenas.js, 15 en onda.js)
como comentarios propios junto al código, con «Antes:» donde describen el recorrido viejo.
Las notas internas `PROCEDENCIA.md` y `ORIGEN.md` permanecen en fuente; el armado filtra
todos los `.md` de los activos públicos. La revisión visual sigue siendo del navegador,
sin certificar cámara ni reconocimiento nativos de Android.

## Antes: versión 2 del sitio y criterio de su recorrido largo

Lo que sigue se conserva como historia. La estructura vigente es la descrita arriba.


Version 2, 27-09-2026. Reemplaza a la primera, que produjo una pagina correcta y plana. Javier
sobre esa pagina: "parece una landing page de bajo presupuesto", "la parte de abajo la podria
haber hecho yo en word". Esta version empieza por la vara.

Antes de empezar: `docs/lo-que-hay-que-saber.txt` -producto, tono, reglas-.

## 1. La vara

Una pagina de producto de nivel mundial. El que entra tiene que decir "wow" en los primeros
tres segundos y querer bajar para ver que sigue. Si una seccion podria estar en un documento
de Word, esta mal. Si parece plantilla, esta mal.

Referentes, y que tomar de cada uno -estudiarlos antes de escribir codigo-:

- **Apple, paginas de producto (iPhone, AirPods, Vision Pro).** El producto fijo en pantalla
  mientras el scroll lo transforma: gira, se acerca, cambia lo que muestra. Titulares enormes.
  Una idea por pantalla.
- **Linear.** La interfaz del producto como protagonista, nitida a gran escala, iluminada sobre
  fondo oscuro, con brillo y profundidad.
- **Stripe.** Movimiento que explica: cada animacion muestra como funciona algo.
- **Raycast y Arc.** Personalidad y detalle en las microinteracciones.
- **Ganadores de Awwwards (Site of the Day / of the Year).** Coreografia de scroll, tipografia
  como imagen, transiciones entre escenas.

### Lo que se miro el 27-09-2026, y que se toma

- **flighty.com** -app de un solo producto, premio Apple Design 2023-. El telefono queda FIJO
  al centro mientras se baja, y una pildora de capitulos pegada abajo -Preflight / At the
  airport / After landing- cambia lo que muestra la pantalla. Alrededor del telefono flotan
  tarjetas con los momentos que la app resuelve -"Mom landed in New York", "Gate changed"-,
  que aparecen y se apagan. El fondo pasa de claro a oscuro con el scroll. **Para Sigo:** el
  telefono fijo con una pildora de capitulos -Leer · Te espera · Tu guion · Grabar ·
  Subtitulos · Sin internet- y tarjetas flotantes con los momentos de quien lee -"Te
  detuviste: el texto espera", "El renglon queda bajo el lente"-.
- **halide.cam** -camara para iPhone-. Entrada con telefonos inclinados en 3D flotando sobre
  un fondo desenfocado de su mundo. Despues, **una comparacion lado a lado** que prueba la
  diferencia sin explicarla. **Para Sigo:** la comparacion que nadie mas puede hacer -ver E2-.
- **apple.com/airpods-pro** -"Get the highlights"-. Un carrusel horizontal de peliculas
  cortas por funcion, con una pildora de progreso y play. Titulares enormes de una linea
  -"Take a closer look."- que separan capitulos. **Para Sigo:** titulares de capitulo de una
  linea, y los detalles -espejo, recuadro, calidad, brillo- en un carrusel de clips cortos
  en vez de una lista.

## 2. Libertad tecnica

El sitio no es la app: se usan las herramientas que usan esas paginas.

- **GSAP con ScrollTrigger** -gratis desde 2025, incluidos sus plugins-, **Lenis** para el
  scroll suave, **Three.js** si el telefono en 3D lo pide. Pueden ir desde cdn.jsdelivr.net
  o incluidas en `sitio/`.
- Canvas, SVG, WebGL, video: lo que haga falta.
- Rendimiento: fluido -60 cuadros- en un Android de gama media -la referencia es un moto g86-,
  primera pantalla en menos de 2,5 s. Imagenes y videos livianos.

## 3. El protagonista: la pantalla de Sigo

El centro de toda la pagina es **un telefono con la pantalla de lectura de Sigo**, dibujado en
HTML/CSS -nitido a cualquier escala, sin capturas pixeladas-. Lleva lo que hace unica la
lectura de Sigo, visible:

- la letra de lectura -Source Serif 4-, grande, sobre el fondo oscuro;
- **negrita**, palabras en **ambar #F0C070, celeste #8FB8DE y verde #9CC5A1**, y el
  **destacado amarillo #FFE066** con letra #111 -los formatos del editor, `COLORES_TRAMO` y
  `DESTACADO` de `src/datos/modelo.ts`-;
- la **linea crema bajo las palabras que se estan diciendo**;
- el **velo**: la zona de lectura clara arriba, el resto mas tenue;
- el texto **avanzando con los tiempos reales** de una lectura.

Para los tiempos ya existe el armado de la version 1: `sitio/fuente/lectura.js` corre al armar
y produce el JSON `[ms, palabra]`; `sitio/fuente/demo.js` lo dibuja. Se reutiliza. El guion que
se muestra tiene que llevar los formatos puestos -ver 5-.

## 4. El guion de la pagina, escena por escena

Cada escena es una pantalla completa, con el telefono como protagonista y el scroll como hilo.
Los textos que ve la gente van en espanol neutro, con tuteo, y con tildes.

**E0 — Entrada.** Negro profundo. La marca "Sig●" enorme -el trazo de
`src/components/trazoMarca.ts`, que se LEE y no se edita-, con el punto rojo encendido como la
luz de grabacion de una camara, con un resplandor. Titular gigante: *El teleprompter que sigue
tu voz.* El telefono sube a escena con la lectura ya en movimiento. Una luz tibia barre desde
arriba, donde esta el lente.

**E1 — Sigue tu voz.** El telefono queda fijo al centro. Una onda de voz dibujada -sincronizada
con los mismos tiempos- entra por un costado y cada palabra se enciende cuando la onda la
alcanza. Texto: *Hablas y el texto avanza contigo. Sin tocar nada.* El titular se arma palabra
por palabra con el scroll.

**E2 — Te espera. La comparacion.** Dos telefonos lado a lado, con la MISMA lectura y la misma
onda de voz. El de la izquierda es un teleprompter comun, que corre a velocidad fija. El de la
derecha es Sigo. Cuando la voz hace una pausa -la onda se aplana-, el de la izquierda sigue
corriendo y la frase que se iba a decir se escapa por arriba. Sigo se queda quieto, el punto
rojo respira, y cuando la voz vuelve, sigue. Nadie mas puede mostrar esto, y se entiende en
dos segundos, sin sonido. Texto: *Los demas corren. Sigo te espera.* y debajo: *Si te
detienes a pensar, el texto espera. Cuando vuelves a hablar, sigue contigo.* Sin nombres de
otras aplicaciones: el de la izquierda es "un teleprompter comun".

**E3 — Tu guion, con intencion.** Con el scroll, el mismo texto se va pintando en el telefono:
aparece la negrita, se colorean palabras en ambar, celeste y verde, el destacado amarillo barre
una frase. Texto: *Marca lo que quieres decir con fuerza. Pinta los cambios de tono. Destaca lo
que no se te puede pasar.*

**E4 — Mirando al lente.** El telefono gira en 3D con el scroll hasta mostrar la camara
frontal; un haz de luz une el lente con el renglon que se lee, justo debajo. Texto: *El texto
queda bajo la camara. Tu mirada va al lente, no a la pantalla.* Luego el modo de grabacion: la
imagen de camara detras del texto -una escena abstracta con luz y desenfoque, sin caras
inventadas- y el panel translucido de lectura encima.

**E5 — Subtitulos.** El telefono se vuelve un cuadro de video. Los subtitulos aparecen palabra
por palabra, y con el scroll cambian entre los tres estilos de la app -amarillo, rojo, formal-.
Texto: *Al terminar, tu video lleva subtitulos que salen de tu guion, al ritmo de tu voz.*

**E6 — Sin internet.** Las barras de senal del telefono se apagan una a una, aparece el modo
avion, y el texto sigue avanzando igual. Texto: *Funciona sin internet. Tu voz no sale del
telefono.*

**E7 — Cierre.** La marca enorme otra vez, la frase, y *Pronto en Google Play.* -texto, no
boton, hasta que exista la ficha-. Pie: Privacidad · Soporte · hola@sigoteleprompter.com ·
© Sigo.

## 5. El guion que se lee en el telefono

Usar un texto que muestre los formatos como se usarian de verdad, por ejemplo:

> Hoy quiero contarte algo **importante**. Durante anos grabe videos mirando un papel,
> y se notaba. Ahora leo, hablo y el texto me sigue. *[ambar]* Sin apuro. *[celeste]* Sin
> perder el hilo. Y lo que no se me puede pasar, *[destacado]* lo marco en amarillo.

Los tiempos: se arman con `lectura.js` sobre una toma real del corpus; si el texto del telefono
no coincide con una toma, se estiman a un ritmo natural -150 palabras por minuto, pausa en los
puntos- y se dice en el informe que son estimados.

## 6. Como se ve

- Paleta de la app: suelo #151312, y para la entrada un negro mas hondo #0B0A09; letra
  #E7E1DE; crema #F2ECE8; apagado #9C948E. El rojo #E11D2E es la luz de grabacion: no pinta
  fondos ni botones.
- Letras: Source Serif 4 para titulares y lectura, Source Sans 3 para el resto. Escala
  generosa: titulares de 96 a 160 px en computador, de 44 a 64 px en telefono.
- Luz y materia: resplandores tibios, grano de pelicula sutil, profundidad, sombras largas del
  telefono.
- Movimiento coreografiado y ligado al scroll. Con `prefers-reduced-motion`, cada escena se
  muestra quieta en su mejor cuadro.
- **Primero el telefono**: perfecta en 360-430 px vertical -la mayoria llegara desde Play o
  redes-, y espectacular en 1280-1920 px.

## 7. Pocas reglas, que no se discuten

- **Nada de la logica de la app en lo publicado.** Todo JavaScript publicado se puede leer:
  ni copiado ni reescrito el seguidor, el avance, la conduccion, el destacado, la banda. Lo
  que la pagina muestra sale del JSON armado -ver 3-. La comprobacion de `armar.mjs` que
  detiene el armado si `demo.js` importa algo de `src/` se mantiene.
- Solo lo que es cierto hoy: sigue la voz, espera, funciona sin internet, graba con el texto
  bajo el lente, subtitulos en tres estilos, formatos del editor. Nada de precios, IA, "el
  mejor", usuarios, otros idiomas, version web.
  Antes: la página no contaba la pausa con cortes, el control por gestos, los filtros ni
  Guardar y compartir. -tarea 98, 05-10-2026- Van en las escenas de Grabar y de Subtítulos,
  no en cuatro escenas nuevas: cuatro más alargaban la página.
- Sin nombres de otras aplicaciones. Sin botones que no lleven a nada.
- `/privacidad` y `/soporte` se mantienen, con el mismo nivel visual. En privacidad, nombrar
  el microfono y la camara: la app los usa y nada sale del telefono.

## 8. Como se trabaja

- Rama `sitio-nuevo`, el mismo pull request #48. Solo `sitio/` y este documento.
- Antes de programar: una nota corta en el PR con los referentes que miraste y que tomas de
  cada uno, escena por escena.
- Al terminar: capturas de cada escena a 390 px y a 1440 px en el PR, y que quedo sin hacer.
- No se publica en Firebase: eso lo hacemos aca, primero en un canal de prueba.

## 9. Terminado es

- Las ocho escenas estan, coreografiadas con el scroll, con el telefono de protagonista.
- Se ve y se mueve fluido en un telefono de 390 px y en un computador de 1440 px.
- El telefono muestra negrita, los tres colores, el destacado y la linea.
- Ninguna seccion se podria haber hecho en Word.
