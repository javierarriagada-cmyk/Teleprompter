# C11 — Cierre nativo en MediaCodec (Oppo A5 Pro, Android 15, Sigo 1.3 -823-)

Investigación del 03-12-2026, pedida en la orden «C11 y C12: dos cierres de la 1.3 (823) en Android Vitals».
**No se cambió nada de la app: este PR es solo este documento.** Se leyó el código de la 1.3 -commit `1a64748`,
`git rev-list --count` = 823- y el de `main` -`056cf32`, 1.4-, el código fuente publicado de las librerías en las
versiones exactas que lleva Sigo y el código de Android en varias ramas. **No hay teléfono, ni Oppo, ni Play Console a
mano**: lo que depende de eso queda marcado **[sin verificar]** y juntado en la sección 6.

## 0. En corto

- El cierre es un `CHECK` del propio Android, no de Sigo ni de ninguna librería: `MediaCodec` tiene una lista de
  búferes de salida «disponibles para dar a la app» y comprueba que ninguno figure como «ya lo tiene la app». Que falle
  quiere decir que el estado interno del códec quedó incoherente. **La app no puede romper esa regla con la API pública**:
  devolver un búfer dos veces solo da un error de Java, no aborta.
- **Ese `CHECK` solo se alcanza si el códec está en modo asíncrono** -con `setCallback`-. En el código de Android hay un
  solo llamador de `onOutputBufferAvailable()` y está dentro de `if (mFlags & kFlagIsAsync)`.
- En el proceso de Sigo solo hay **dos** consumidores de `MediaCodec` en modo asíncrono: **el grabador de CameraX 1.6.2**
  -codificador de video y de audio, dentro de `@capgo/camera-preview` 8.11.4- y **el decodificador de video de la WebView**
  que reproduce la toma en la galería -Chromium; la versión del Oppo no se sabe-. El **Transformer de Media3 1.9.0**, que
  guarda con subtítulos, usa el códec en modo **síncrono**: queda descartado como disparador directo -C10 no tiene que ver-.
- **Candidato más probable: el codificador de CameraX**, por cómo lo cierra y lo vuelve a armar -`flush` tras el fin de la
  toma, luego `reset` + `setCallback` nuevo + `configure` sobre el mismo códec, con una superficie de entrada persistente
  que sigue entregando cuadros viejos-. Cuadra con lo que Android corrigió en la rama QPR2 de Android 15: «callbacks
  tardíos del códec que llegan después de parado o liberado». **Es una hipótesis con mecanismo, no un hecho: no se
  reprodujo.** Confianza baja a media. El decodificador de la WebView no se puede descartar.
- **No hay un arreglo claro y probado.** Subir CameraX a 1.7.0 -que ya trae `@capgo/camera-preview` 8.15.6- no corrige este
  `CHECK`: su único cambio en el codificador es otro -un hilo nativo que se filtraba-. No lo propongo como arreglo.
- Lo que falta, en orden: el **nombre del hilo** y el **resto de la traza** en Play Console, el **modelo exacto** y la
  **versión de WebView**, y el log de CameraX en un Oppo real. Sección 6.

## 1. El cierre, leído línea por línea

```
frameworks/av/media/libstagefright/MediaCodec.cpp:7314 CHECK(!info->mOwnedByClient) failed.
android::MediaCodec::dequeuePortBuffer  <-  onOutputBufferAvailable   (hilo ALooper de libstagefright, sin marcos de Sigo)
```

Qué hace ese código -Android 15, `frameworks/av/media/libstagefright/MediaCodec.cpp`-:

- `updateBuffers()` -llamado cuando el códec entrega un búfer de salida, mensaje `kWhatDrainThisBuffer`- guarda el búfer
  en `mPortBuffers[puerto][índice]` y mete el índice en `mAvailPortBuffers[puerto]`.
- `dequeuePortBuffer()` saca el primer índice de esa lista, y dentro del cerrojo hace
  `CHECK(!info->mOwnedByClient); info->mOwnedByClient = true;`. Si ese búfer figura como «ya lo tiene la app», aborta.
- Quien suelta los búferes es `releaseOutputBuffer` -pone `mOwnedByClient = false`- o `returnBuffersToCodecOnPort()`, que
  también **vacía** `mAvailPortBuffers`. Es **el único** lugar que lo vacía; `mPortBuffers` nunca se achica.
- `onOutputBufferAvailable()` recorre `while ((index = dequeuePortBuffer(kPortIndexOutput)) >= 0)` **toda** la lista. Su
  único llamador está dentro de `if (mFlags & kFlagIsAsync)` -`kWhatDrainThisBuffer`-. `dequeuePortBuffer` también lo llama el camino
  síncrono -`handleDequeueOutputBuffer`-, pero la traza del cierre nombra `onOutputBufferAvailable`, o sea el asíncrono.

**Qué dice y qué no dice el número de línea.** El `CHECK` está en la línea 6657 en `android15-release` -y las etiquetas
`android-15.0.0_r1` a `_r4`-, 6680 en `android15-qpr1-release` -`_r6` a `_r17`-, 6829 en `android15-qpr2-release` -`_r20` y
siguientes-, 7287 en `android16-release`, 7365 en `android16-qpr1-release` y 7392 en `android16-qpr2-release`. **7314 no
coincide con ninguna**: el Oppo lleva un `MediaCodec.cpp` modificado por el fabricante. Por eso no se puede decir con
certeza qué correcciones de Google tiene.

**El hilo.** Si en Play Console el hilo se llama `MediaCodec_loop` -`MediaCodec_looper` cortado a 15 letras-, el códec se
creó con la API de Java -`android.media.MediaCodec`, JNI `android_media_MediaCodec.cpp:257`-. Si se llama `NDK MediaCodec_`
-`NdkMediaCodec.cpp:413`-, lo creó una librería nativa por la API de C: **Sigo no enlaza `libmediandk` en ninguna de sus
librerías nativas** -ver sección 2-, así que eso apuntaría a un componente del sistema o de la WebView. Es el dato más
barato de conseguir y separa los candidatos. **[sin verificar: no se tiene el hilo]**

## 2. Todo lo que usa MediaCodec en Sigo

Versiones leídas de `android/app/build.gradle`, `package-lock.json` y del árbol de dependencias de Gradle
-`./gradlew :app:dependencies --configuration releaseRuntimeClasspath`, hecho sobre `main`-. Entre la 1.3 y `main` solo
cambian `@capacitor-firebase/analytics` 8.6.0 y el `versionName`: **cámara, Media3 y WebView son los mismos en las dos**.

| # | Quién | Versión | En qué paso de Sigo | Modo del códec | En el proceso de Sigo |
|---|---|---|---|---|---|
| 1 | **CameraX `Recorder` / `EncoderImpl`** -`camera-video`, `camera-core`, `camera-camera2`, `camera-view`-, usado por `@capgo/camera-preview` | CameraX **1.6.2**; plugin **8.11.4** | **Grabar**: codificador de **video** AVC con superficie de entrada, 12 Mbps -parche de `scripts/parcharCamara.mjs`-, y codificador de **audio** AAC. Se arma al encender la cámara, se vuelve a armar tras cada toma y se suelta al apagarla | **Asíncrono**: `mMediaCodec.setCallback(...)`, `EncoderImpl.java:349` | Sí |
| 2 | **WebView, `<video>`** -decodificador por hardware de Chromium: `MediaCodecVideoDecoder`/`MediaCodecBridge`- | La de cada teléfono, se actualiza por Play. **[sin verificar la del Oppo]** | **Galería**: reproducir una toma -`ReproductorGrabacion.tsx`-, con saltos, filtro y subtítulos encima. Las tomas van por el servidor local `127.0.0.1` | **Asíncrono** cuando se pasa `on_buffers_available_cb`, y `MediaCodecVideoDecoder` lo pasa | Sí -la WebView corre su GPU y sus medios dentro de la app- |
| 3 | **Media3 Transformer** -`media3-transformer`, `-effect`, `-exoplayer`, `-muxer`, `-common`, `-container`, `-inspector`- | **1.9.0** -todas-. `media3-muxer` lo trae CameraX | **Guardar** con subtítulos, filtro o marca, y con los tramos de las pausas -`ExportadorDeTomas`, `CamaraNativaPlugin.guardarConSubtitulos` y `exportarToma`-: un decodificador de video AVC a superficie y un codificador de video AVC de superficie a superficie. El audio se copia sin recodificar | **Síncrono**: `DefaultCodec.java:125` crea el códec, **no hay `setCallback`** y lee con `dequeueOutputBuffer(info, 0)` -`:396`- | Sí |
| 4 | `MediaMetadataRetriever` -`getFrameAtTime`: miniaturas; `extractMetadata`: duración, rotación-, `MediaExtractor` -solo lee `MediaFormat`, nunca crea un códec- | Plataforma | Miniatura de la toma, medidas, bitrate | El decodificador de cuadros de `FrameDecoder.cpp` corre en el servicio `media.player`, **fuera del proceso de Sigo**; solo usa `setCallback` en «block model» | No |
| 5 | `MediaCodecList` -dentro de `@capgo/camera-preview`, `getSupportedVideoCodecs`- | Plataforma | Solo consulta qué códecs existen; Sigo ni siquiera la llama | No crea códec | — |
| 6 | RevenueCat `purchases-ui` 10.29.0 -con `coil-compose` 2.4.0, `lottie` 6.6.0- | 10.29.0 | La oferta de Sigo+ | Su POM no trae Media3, ExoPlayer ni nada de video | No usa |
| 7 | MediaPipe `tasks-vision` / `tasks-core` 1.0.0 -`GestosPlugin`- | 1.0.0 | Control por gestos | `libmediapipe_tasks_jni.so` enlaza `libdl libjnigraphics libEGL libGLESv2 libm libz liblog libandroid libc`: **ni `libmediandk`** | No usa |
| 8 | Vosk `vosk-android` 0.3.75, JNA 5.18.1 | — | La voz | `libvosk.so` enlaza solo `liblog libm libdl libc`; el audio entra por `AudioRecord`, que no es un códec | No usa |
| 9 | ML Kit `play-services-mlkit-barcode-scanning` 18.3.1 -viene con el plugin de cámara-, Firebase Analytics | — | Código de barras: el plugin solo lo arma sin modo video; Sigo graba en modo video | Sin códecs de medios | No usa |
| 10 | `grabadorCorpus.ts` -`MediaRecorder` de la WebView, herramienta interna del panel de corpus-, `MotorVosk` -motor web, «nunca dentro del APK»- | — | Audio solamente | El audio de `MediaRecorder` en Chromium no pasa por `MediaCodec` **[sin verificar]** | No |

Cómo se comprobó que 7 y 8 no tocan códecs: `readelf -d` y `nm -D --undefined-only` sobre los `.so` arm64 de la caché de Gradle -ninguno
importa `AMediaCodec_*`-. En el repositorio no hay ningún `.so` propio. No hay `.mp4`, `.webm` ni audio dentro de `public/` ni de `android/app/src/main`.
Sigo **no llama a `MediaCodec` directamente en ninguna línea**: lo único con «MediaCodec» en el Java de la app es `MediaFormat`
-lectura de metadatos- en `CamaraNativaPlugin.java`.

## 3. Cada candidato: qué hace con los búferes de salida y qué se sabe

### 3.1 Transformer de Media3 1.9.0 — descartado como disparador directo

- Códec síncrono: `DefaultCodec` pide la salida con `dequeueOutputBuffer(outputBufferInfo, 0)` y la suelta con
  `releaseOutputBuffer(index, render)` -`DefaultCodec.java:314-337, 396`-; no registra callback. En Android, un códec sin
  callback no entra en `onOutputBufferAvailable()`.
- `SequenceRenderersFactory.SequenceVideoRenderer` sí extiende `MediaCodecVideoRenderer` y usa el adaptador por defecto de
  ExoPlayer -que puede ser asíncrono-, pero **solo lo usa `CompositionPlayer`** -vista previa-, que Sigo no usa; la
  exportación va por `ExoAssetLoaderVideoRenderer` + `DefaultDecoderFactory` -`DefaultCodec`-.
- Incidencias: no se encontró ninguna de Media3 con este `CHECK`. La búsqueda de la cadena exacta
  `CHECK(!info->mOwnedByClient)` solo devolvió el propio código de Android y copias suyas. **[Lo que no se encontró no
  prueba que no exista.]**
- Cuidado: esto es el código de AOSP. **No se pudo comprobar que el `MediaCodec.cpp` del Oppo también lo haga así.**

### 3.2 CameraX 1.6.2 — el codificador del grabador

Lo que hace con los búferes de salida -`camera-video-1.6.2-sources.jar`, `EncoderImpl.java`-:

- Modo asíncrono: `mMediaCodec.setCallback(mMediaCodecCallback)` sin `Handler` -`:349`-.
- `onOutputBufferAvailable` -`:1219`-: si el codificador ya está parado, escribe «Receives frame after codec is reset.»
  y sale **sin devolver el búfer** -`:1222-1224`-; en los estados `CONFIGURED`, `ERROR` y `RELEASED` «no hace nada», también
  sin devolverlo -`:1308-1313`-. En `STARTED` envuelve el búfer en `EncodedDataImpl`, que lo devuelve con
  `releaseOutputBuffer(index, false)` al cerrarse -`EncodedDataImpl.java:99`-. Cada devolución tardía a un códec que ya
  cambió de estado es una carrera posible.
- **Al terminar una toma, el codificador de video con superficie de entrada no se para: se hace `flush()`** -`:933-934`-.
  El comentario de CameraX lo explica: en modo asíncrono el códec «sigue descartando» los cuadros que la cámara le manda,
  para que la cola no crezca y no congele la vista previa. Después, al volver a empezar -o al apagar la cámara- se hace
  `stop()` y `reset()` -`:318-352`: `mMediaCodec.reset()`, un `MediaCodecCallback` **nuevo**, `setCallback`, `configure` y
  `setInputSurface(superficie persistente)`-.
- La superficie de entrada es **persistente** -`MediaCodec.createPersistentInputSurface()`, `:1664`-. El comentario de
  `:1436-1439` dice que, al parar, esa superficie «guarda unos pocos cuadros viejos y los manda en el siguiente arranque».
  O sea: tras un `reset`/`start` llegan salidas del códec casi de inmediato, que pertenecen a lo anterior.
- Sigo enciende y apaga la cámara a menudo: al entrar y salir de Grabar, al girar -`setPreviewSize`, `bindCameraUseCases`
  vuelve a crear el `Recorder`-, al abrir la ventana flotante, y al cortar la toma por segundo plano o por pérdida del
  micrófono -`PerdidaDeRecursos`, `appStateChange`-.

Qué se sabe de errores en esta zona -con fuente-:

- **Aviso de 2026 sobre el mismo patrón en Android 15 a 17.** Incidencia de CameraX 573671138 -15-10-2026, CameraX 1.6.2-:
  «CameraX gets the encoder ready ahead of time so recording can start quickly, so on unbind it usually releases it in
  exactly that state [configurado y nunca iniciado]»; Google confirma que «el framework deja un hilo `C2NodeImpl`» y que lo
  reproducen con la API simple de `MediaCodec`, sin CameraX, en Pixel y Samsung con Android 15, 16 y 17 -error interno
  b/574234744-. El que reporta añade que **liberar ese `EncoderImpl` a mano «mata el proceso con un aborto nativo»**. No es
  nuestro `CHECK`, pero es el mismo terreno: el códec asíncrono con superficie de entrada, armado de antemano y soltado sin
  haberse usado, falla en el framework de Android 15 y siguientes.
- La nota de la versión **1.5.0-alpha02**: «Fixed issue where second video recording attempt fails on Oppo A5 (CPH1931)»
  -`PrematureEndOfStreamVideoQuirk`: «the video codec incorrectly sends an EOS signal when recording for the second time»-.
  Es un Oppo de otra generación, pero muestra que el códec de Oppo ya falló en **la segunda toma**, la del `reset`.
- Otros quirks de CameraX 1.6.2 sobre esta misma secuencia: `StopCodecAfterSurfaceRemovalCrashMediaServerQuirk` -el servidor de
  medios se cae al hacer `stop()` con la superficie ya quitada de la cámara-, `CodecStuckOnFlushQuirk`,
  `GLProcessingStuckOnCodecFlushQuirk` -en un modelo, usar `stop()` en vez de `flush()`- y
  `SignalEosOutputBufferNotComeQuirk`. **Ninguno incluye al Oppo A5 Pro** y ninguno menciona este `CHECK`.
- `MediaCodecInfoReportIncorrectInfoQuirk` lista varios Realme -de la misma familia que Oppo- cuyos códecs informan mal sus capacidades, y
  `ReportedVideoQualityNotSupportedQuirk` lista un Oppo -PHT110- que falla al grabar con una calidad que dice soportar.
- **Notas de versión de CameraX 1.6.2 → 1.7.0 -18-11-2026-:** ninguna menciona este `CHECK` ni un cierre nativo en
  `MediaCodec.cpp`. Diferencia de `EncoderImpl.java` entre 1.6.2 y 1.7.0: **solo** agrega
  `VideoEncoderLeaksThreadOnReleaseWithoutStartQuirk` -hacer `start()` justo antes de `release()` si el códec está solo
  configurado, en Android 10 o más- y quita la cuenta de pausas. **El manejo de `flush`, `reset` y de los búferes de salida
  es idéntico.**

### 3.3 WebView -Chromium-, `<video>` de la galería

- Chromium crea el decodificador de hardware con `MediaCodecVideoDecoder`, que pasa `on_buffers_available_cb` al
  `MediaCodecBridge` -`media_codec_video_decoder.cc`, línea 757-, y eso activa el modo asíncrono -`MediaCodecBridge.java`:
  `enableAsyncApi` → `mMediaCodec.setCallback(new MediaCodecCallback(this), sCallbackHandler)`-.
- Su `MediaCodecBridge` trata el reinicio en modo asíncrono -`prepareAsyncApiForRestart`, «may be some unhandled callbacks when using
  the async API»-: el equipo de Chromium ya conoce el mismo tipo de carrera y la cubre del lado de la app.
- Incidencias: no se encontró ninguna de Chromium con este `CHECK`. **[sin verificar la versión de la WebView del Oppo, ni si el
  decodificador de hardware está activo ahí.]**
- Contra este candidato: es el decodificador que usa toda app con `<video>` en esa WebView; un error así en un Oppo debería verse también en otras apps. A favor: la galería de Sigo reproduce a 12 Mbps, con saltos y con la superficie de la WebView.

### 3.4 El `CHECK` en Android: versiones con y sin corrección relacionada

- `android15-release` -`1863cb0`, 25-07-2024-: sin la corrección de abajo. Lo mismo `android15-qpr1-release` -`10ff44e`, 18-12-2024-
  y las etiquetas `android-15.0.0_r1` a `_r17`.
- **`android15-qpr2-release`** -`749410f`, 26-03-2025- y las etiquetas desde `android-15.0.0_r20`: agregan el interruptor
  `codec_buffer_state_cleanup` -`media/aconfig/codec_fwk.aconfig`: «Bugfix flag for more buffer state cleanup in MediaCodec»,
  bug 343502509-. Con él encendido:
  - en `kWhatDrainThisBuffer` -y `kWhatFillThisBuffer`- los búferes que llegan tarde se **devuelven** también en los estados
    `INITIALIZED` y `UNINITIALIZED`, no solo en `FLUSHING`, `STOPPING` y `RELEASING`. El comentario del código dice:
    «Late callbacks from the codec could arrive here after the codec is already stopped or released»;
  - al entrar a `INITIALIZED` o `UNINITIALIZED` se vacían `mCSD` y `mLeftover`.
  Sin él, un búfer tardío cae en el `else` -en `INITIALIZED` ya no hay modo asíncrono, porque `setState` lo apaga-, se queda en
  `mAvailPortBuffers` y **nadie lo limpia** hasta el siguiente `flush`/`stop`/`release`.
- `set_state_early` -bug 298613712, ya en `android15-release`-: «setting state early to avoid a race condition».
- Antes, abril de 2024 -bug 332769500, «MediaCodec: fix 0-sized buffer handling»-: el `CHECK(!info->mOwnedByClient)` se movió
  dentro del cerrojo `mBufferLock`. Ya está en todas las ramas de Android 15 leídas.
- **No se sabe si el Oppo A5 Pro lleva esas correcciones** -su `MediaCodec.cpp` no coincide con ninguna rama- **ni si el interruptor
  está encendido** en su build **[sin verificar]**.

**El mecanismo que cuadra con el `CHECK`, leído en el código -no reproducido-:**

1. CameraX hace `flush()` y luego `stop()`/`reset()` sobre un códec asíncrono mientras la superficie persistente sigue mandando
   cuadros viejos.
2. Un `kWhatDrainThisBuffer` tardío llega con el códec ya en `INITIALIZED` -o `UNINITIALIZED`-. En la versión sin la corrección, se hace
   `updateBuffers` -el índice X entra en `mAvailPortBuffers`- y no se devuelve.
3. Se hace `configure` y `start`, ya asíncrono otra vez. El primer `onOutputBufferAvailable()` recorre **toda** la lista y entrega a la
   app, antes que nada, ese índice X viejo. Si la app no lo devuelve -CameraX, en `CONFIGURED` o ya parado, «no hace nada» y no llama a
   `releaseOutputBuffer`; ver 3.2-, X queda como «de la app».
4. Cuando el códec reutiliza el índice X para un cuadro nuevo, `updateBuffers` lo vuelve a meter en la lista y el siguiente
   `dequeuePortBuffer` falla el `CHECK`: sin marcos de Java, en el hilo del códec.

Es solo un camino posible. También encajaría un códec del fabricante que entregue dos veces el mismo índice, sin pasar por nada de lo
anterior.

## 4. El candidato más probable y por qué

**Primero: el codificador de video de CameraX -con superficie de entrada persistente y modo asíncrono-**, en la secuencia
«fin de toma → `flush` → `reset` + `setCallback` + `configure` -en la toma siguiente o al apagar la cámara-». Por qué:

1. Es el único consumidor asíncrono de la app que cambia de estado a cada rato: se arma, se hace `flush`, se hace `reset`, se
   reconfigura y se suelta, varias veces por sesión. El decodificador de la WebView hace `flush` solo al saltar en una toma.
2. La secuencia coincide con lo que Android corrigió en QPR2 -callbacks tardíos tras parar o reiniciar-.
3. La superficie persistente manda cuadros viejos justo después del `reset`, que es cuando un callback tardío haría daño.
4. Hay precedentes recientes, con fuente, de fallos del framework de Android 15 a 17 con ese mismo tipo de códec -incidencia 573671138- y
   de un Oppo que ya falló en «la segunda toma» -1.5.0-alpha02-.
5. La grabación es el uso principal de Sigo; es lo que más corre en los teléfonos.
6. La traza no trae marcos de Java, y es lo esperable en cualquiera de los dos candidatos: los búferes llegan por el hilo del códec.

**Lo que lo contradice o lo debilita:** no hay ninguna incidencia pública de CameraX con este `CHECK` -con la cadena exacta y con las notas
de versión-; los cierres con este `CHECK` no aparecen en las notas de versión de CameraX; el aviso de 2026 es
otro error; y el modo asíncrono del decodificador de la WebView cumple igual que el de CameraX. **Sin el hilo, el modelo y los pasos del
usuario no se pueden separar.** Confianza: baja a media.

**Segundo: el decodificador de video de la WebView en la galería** -modo asíncrono, `flush` al saltar-. **Descartados:** Media3 -modo síncrono-,
Vosk, MediaPipe, ML Kit, RevenueCat y `MediaMetadataRetriever` -fuera del proceso-. El «relevo del micrófono» de la 1.3 tampoco: usa
`AudioRecord`, no un códec.

## 5. Arreglo: no hay uno claro y probado

- **No se propone cambiar código.** No hay una versión de CameraX, Media3 ni del plugin de cámara de la que conste que corrija este `CHECK`.
- **Subir CameraX a 1.7.0 -estable el 18-11-2026-** es posible: `@capgo/camera-preview` 8.15.6 ya lo trae -`camerax_version = "1.7.0"`- y
  Sigo declara `camera-view:1.6.2` en `app/build.gradle`. **No lo recomiendo como arreglo de C11**: no toca el `flush`/`reset` ni los búferes,
  y agrega un `start()` antes de cada `release()` de un códec nuevo, que cambia las llamadas nativas en Android 10 o más. Además, el plugin
  que usa Sigo lleva tres resguardos y un parche de bitrate -`scripts/parcharCamara.mjs`- que habría que revisar.
- Lo que sí haría falta antes de tocar nada: reproducirlo en un Oppo, o tener el hilo y los pasos -sección 6-.

## 6. Qué falta saber y cómo averiguarlo

1. **Play Console → Android Vitals → Fallos → el grupo de este cierre → «Detalles»:**
   - La traza **completa**: el **nombre del hilo** -`MediaCodec_loop` o `NDK MediaCodec_`- y los marcos que siguen a `onOutputBufferAvailable`
     -`onMessageReceived`, `AHandler::deliverMessage`-. Si salen `CCodec` u otras librerías del fabricante, se ve de quién es el códec.
   - **Modelo exacto** -código `CPH...`-, **versión de Android y número de compilación**, **versión de WebView** si aparece, cuántos
     usuarios, y si ocurre con la **1.1 -810-**, la **1.2**, la **1.3 -823-** y la **1.4 -837-**. Si solo está en la 1.3, importa qué cambió en ella:
     «Cerrar la ventana» y «Dónde lees».
   - Si hay «primer plano/segundo plano» y el tiempo desde que se abrió la app.
2. **Los pasos del usuario.** La orden pide cruzarlos con la traza y no están en este PR. Con ellos se separa «grabando o cortando una
   toma» -CameraX- de «mirando una toma en la galería» -WebView-.
3. **El log de CameraX en un Oppo real.** CameraX escribe `Logger.d/w` con las etiquetas **`VideoEncoder`** y **`AudioEncoder`**, **sin pedir
   nada**: el nivel por defecto es `DEBUG` -`Logger.java:63`-. Antes del cierre deberían verse líneas como `mMediaCodec.flush()`,
   `mMediaCodec.reset()`, `mMediaCodec.setCallback()`, `Receives frame after codec is reset.`. Comando:
   `adb logcat -v threadtime | grep -E "VideoEncoder|AudioEncoder|MediaCodec|CCodec|libc"`. Si «Receives frame after codec is reset.» aparece justo
   antes del aborto, apoya el mecanismo de la sección 3.4.
4. **Probar la secuencia, en un teléfono**: tomas cortas seguidas -grabar, parar, volver a grabar- y encender/apagar la cámara con la cámara
   frontal y la trasera; y aparte, **saltar** repetidamente dentro de una toma de la galería. Mismo teléfono, cada una por separado.
5. **`ApplicationExitInfo`** -Android 11 o más-: al abrir la app, `getHistoricalProcessExitReasons` entrega `REASON_CRASH_NATIVE` con la traza
   completa del cierre del Oppo; permite guardar el hilo y el último paso de la app. Es un cambio de código y de producto: no se hizo.
6. **Firebase Test Lab**: la prueba «grabar y parar muchas veces» en los Android 15 que haya; el Oppo A5 Pro probablemente no está en el catálogo.
7. **El `MediaCodec.cpp` del Oppo** no se puede leer. Pregunta útil al fabricante, o buscar en `adb shell getprop` el valor de
   `ro.build.version.security_patch` y `ro.build.version.release_or_codename` del teléfono, para ubicarlo respecto de QPR2. **[sin verificar]**

## 7. Qué se reprodujo y qué no

- **Se reprodujo: nada del cierre.** No hay Oppo, ni un emulador con el `MediaCodec.cpp` del fabricante -no coincide con ninguna rama de
  Android-; un emulador estándar no puede mostrar un error de un `CHECK` ajeno. No se hizo un arnés propio: un intento que no falle no
  probaría nada, y el cierre depende de una carrera dentro del sistema.
- **Sí se comprobó, leyendo y midiendo:** que el `CHECK` está en `dequeuePortBuffer` y solo se alcanza en modo asíncrono -único llamador comprobado en `android15-release`, `android15-qpr1-release`, `android15-qpr2-release`, `android16-release` y `android16-qpr2-release`-; que el Transformer de Media3 1.9.0 es síncrono; que CameraX 1.6.2 usa modo asíncrono, `flush` tras el fin de la toma, `reset` +
  `setCallback` nuevo y una superficie persistente; que 1.7.0 no cambia eso; que MediaPipe, Vosk y JNA no importan ninguna función de códec
  nativo; que RevenueCat UI no trae Media3; y que `main` y la 1.3 llevan las mismas versiones de cámara y Media3.
- **No se comprobó:** que el Oppo corra la corrección `codec_buffer_state_cleanup`; que el mecanismo de la sección 3.4 ocurra en un teléfono;
  la versión de WebView del Oppo; si el decodificador de hardware de la WebView está activo en ese teléfono; qué hace Chromium con los búferes en
  esa versión; el nombre del hilo.

## 8. Fuentes -leídas el 03-12-2026-

Código de Android -`frameworks/av`, `MediaCodec.cpp`-:
- `https://android.googlesource.com/platform/frameworks/av/+/refs/heads/android15-release/media/libstagefright/MediaCodec.cpp` -línea 6657-
- `https://android.googlesource.com/platform/frameworks/av/+/refs/heads/android15-qpr1-release/media/libstagefright/MediaCodec.cpp` -6680-
- `https://android.googlesource.com/platform/frameworks/av/+/refs/heads/android15-qpr2-release/media/libstagefright/MediaCodec.cpp` -6829; con `codec_buffer_state_cleanup`-
- `https://android.googlesource.com/platform/frameworks/av/+/refs/heads/android16-release/media/libstagefright/MediaCodec.cpp` -7287-; `android16-qpr1-release` -7365-; `android16-qpr2-release` -7392-
- `https://android.googlesource.com/platform/frameworks/av/+/refs/heads/main/media/aconfig/codec_fwk.aconfig` -`codec_buffer_state_cleanup`, bug 343502509; `set_state_early`, 298613712-
- `https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android15-qpr2-release/media/jni/android_media_MediaCodec.cpp` -`MediaCodec_looper`, línea 257-
- `https://android.googlesource.com/platform/frameworks/av/+/refs/heads/android15-qpr2-release/media/ndk/NdkMediaCodec.cpp` -`NDK MediaCodec_looper`, línea 413-
- `https://android.googlesource.com/platform/frameworks/av/+/refs/heads/android15-qpr2-release/media/libstagefright/FrameDecoder.cpp` -decodificador de cuadros, en `media.player`-
- Movimiento del `CHECK` dentro del cerrojo -bug 332769500-: `https://github.com/AOSPA/android_frameworks_av/commit/68af8e59ac741a739408c1941ff24f33949debe3`

CameraX y Media3 -código fuente publicado en Google Maven, `-sources.jar`-:
- `https://dl.google.com/dl/android/maven2/androidx/camera/camera-video/1.6.2/camera-video-1.6.2-sources.jar` y `.../1.7.0/camera-video-1.7.0-sources.jar` -`EncoderImpl.java`, `EncodedDataImpl.java`, `compat/quirk/*`-
- `https://dl.google.com/dl/android/maven2/androidx/media3/media3-transformer/1.9.0/media3-transformer-1.9.0-sources.jar` -`DefaultCodec.java`, `SequenceRenderersFactory.java`-
- `https://developer.android.com/jetpack/androidx/releases/camera` -notas de 1.5.0-alpha02, 1.6.2, 1.7.0-rc02 y 1.7.0-
- Incidencia de CameraX 573671138 y su corrección: `https://issuetracker.google.com/issues/573671138` y `https://android-review.googlesource.com/4375770`
- Origen del `flush` en lugar de `stop`: `https://github.com/alhia/androidx/commit/c3e8257f1478f45a328a76d63a153bef568f17be`

Chromium:
- `https://chromium.googlesource.com/chromium/src/+/refs/heads/main/media/gpu/android/media_codec_video_decoder.cc` -línea 757-
- `https://chromium.googlesource.com/chromium/src/+/refs/heads/main/media/base/android/java/src/org/chromium/media/MediaCodecBridge.java` -modo asíncrono, `prepareAsyncApiForRestart`-
- `https://chromium.googlesource.com/chromium/src/+/refs/heads/main/media/base/android/media_codec_bridge_impl.cc` -línea 487-

Plugin de cámara: `@capgo/camera-preview` 8.11.4 -el de Sigo- y 8.15.6 -última; usa CameraX 1.7.0-; `https://repo1.maven.org/maven2/com/revenuecat/purchases/purchases-ui/10.29.0/purchases-ui-10.29.0.pom`.

**Búsquedas sin resultado útil:** la cadena exacta `CHECK(!info->mOwnedByClient) failed` con `onOutputBufferAvailable`, y esa cadena junto a Oppo, Realme, ColorOS, MediaTek, CameraX y Media3,
no devolvieron ninguna incidencia pública con este cierre.

## 9. Próximo paso propuesto

Conseguir el punto 1 de la sección 6 -hilo, traza completa, modelo, WebView y versiones afectadas- y los pasos del usuario. Con eso se decide entre dos caminos:
a) si el hilo es `MediaCodec_loop` y los pasos son grabar o cortar: la prueba del punto 3 y 4 en un Oppo y, solo con el log en la mano, evaluar CameraX 1.7.0 o
un cambio en el orden en que Sigo apaga la cámara; b) si son «mirar una toma»: probar la galería con saltos y revisar la versión de WebView. Mientras tanto, nada que cambiar en la app.
