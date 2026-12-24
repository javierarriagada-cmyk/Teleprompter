package com.sigoteleprompter.app;

import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.media.MediaMetadataRetriever;
import android.util.Log;
import android.view.Display;
import android.view.SurfaceView;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;

import androidx.camera.view.PreviewView;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;

@CapacitorPlugin(name = "CamaraNativa")
public class CamaraNativaPlugin extends Plugin {

    // 30-10-2026, Javier: grabación y recodificación a 12 Mbps. Antes: 14 Mbps en
    // los dos exportadores. La cámara se fija en scripts/parcharCamara.mjs.
    private static final int BITRATE_EXPORTACION = 12_000_000;

    @PluginMethod
    public void fijarModoSuperficie(PluginCall call) {
        String modo = call.getString("modo", "sistema");
        getActivity().runOnUiThread(() -> {
            try {
                View rootView = getActivity().findViewById(android.R.id.content);
                PreviewView previewView = buscarPreviewView(rootView);
                JSObject ret = new JSObject();
                if (previewView != null) {
                    if ("sistema".equalsIgnoreCase(modo)) {
                        previewView.setImplementationMode(PreviewView.ImplementationMode.PERFORMANCE);
                        SurfaceView surfaceView = buscarSurfaceView(previewView);
                        if (surfaceView != null) {
                            surfaceView.setZOrderMediaOverlay(false);
                        } else {
                            previewView.post(() -> {
                                SurfaceView sv = buscarSurfaceView(previewView);
                                if (sv != null) {
                                    sv.setZOrderMediaOverlay(false);
                                }
                            });
                        }
                    } else {
                        previewView.setImplementationMode(PreviewView.ImplementationMode.COMPATIBLE);
                    }
                    ret.put("encontrado", true);
                    ret.put("modo", modo);
                    call.resolve(ret);
                } else {
                    ret.put("encontrado", false);
                    ret.put("modo", modo);
                    call.resolve(ret);
                }
            } catch (Exception e) {
                call.reject("Error al fijar modo de superficie: " + e.getMessage(), e);
            }
        });
    }

    private PreviewView buscarPreviewView(View view) {
        if (view == null) return null;
        if (view instanceof PreviewView) return (PreviewView) view;
        if (view instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) view;
            for (int i = 0; i < group.getChildCount(); i++) {
                PreviewView result = buscarPreviewView(group.getChildAt(i));
                if (result != null) return result;
            }
        }
        return null;
    }

    private SurfaceView buscarSurfaceView(View view) {
        if (view == null) return null;
        if (view instanceof SurfaceView) return (SurfaceView) view;
        if (view instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) view;
            for (int i = 0; i < group.getChildCount(); i++) {
                SurfaceView result = buscarSurfaceView(group.getChildAt(i));
                if (result != null) return result;
            }
        }
        return null;
    }

    private File dirGrabaciones() {
        File dir = new File(getContext().getFilesDir(), "grabaciones");
        if (!dir.exists()) dir.mkdirs();
        return dir;
    }

    // Capgo stopRecordVideo devuelve file:///storage/... . new File(uri)
    // no encuentra el archivo: bytes=0, mover falla, MediaExtractor falla.
    // MediaMetadataRetriever SI acepta la URI, por eso la miniatura salia
    // y el analisis no. Un solo lugar: al entrar, antes de construir File.
    private File archivoDe(String ruta) {
        if (ruta == null || ruta.isEmpty()) return new File("");
        String p = ruta.trim();
        if (p.startsWith("file:")) {
            android.net.Uri uri = android.net.Uri.parse(p);
            String path = uri.getPath();
            if (path != null && !path.isEmpty()) p = path;
        }
        return new File(p);
    }

    @PluginMethod
    public void directorioGrabaciones(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("ruta", dirGrabaciones().getAbsolutePath());
        call.resolve(ret);
    }

    // -subtítulos y color, 24-12-2026, parte 1- EL CERO VERDADERO DE LA ÚLTIMA GRABACIÓN, en epoch ms. Lo mide
    // CameraXView.java del plugin de la cámara con el parche de scripts/parcharCamara.mjs -CERO_DEL_VIDEO-: en cada
    // VideoRecordEvent.Status, hora de llegada menos getRecordedDurationNanos(), el menor de toda la toma, sin los
    // avisos con duración 0. Vuelve a Long.MAX_VALUE antes de cada grabación: sin aviso con duración, null.
    // Se lee por reflexión y no con CameraXView.sigoCeroDelVideoEpochMs a secas: el campo existe solo en el plugin
    // parchado -apk.mjs y play.mjs parchan antes de compilar-, y un armado sin el parche tiene que compilar igual y
    // decir null, no romperse. src/lib/desfaseCamara.ts lo convierte en el desfase y usa 0 si no hay dato.
    static final String CAMPO_CERO_DEL_VIDEO = "sigoCeroDelVideoEpochMs";

    @PluginMethod
    public void ceroDelVideo(PluginCall call) {
        JSObject ret = new JSObject();
        Long cero = null;
        try {
            Class<?> vista = Class.forName("app.capgo.capacitor.camera.preview.CameraXView");
            long v = vista.getField(CAMPO_CERO_DEL_VIDEO).getLong(null);
            if (v != Long.MAX_VALUE && v > 0) cero = v;
        } catch (Exception e) {
            android.util.Log.w("CamaraNativa", "ceroDelVideo: el plugin de la cámara no trae el campo del parche -" + e + "-");
        }
        if (cero == null) ret.put("cero", org.json.JSONObject.NULL);
        else ret.put("cero", cero.longValue());
        call.resolve(ret);
    }

    @PluginMethod
    public void escribirTexto(PluginCall call) {
        String ruta = call.getString("ruta");
        String contenido = call.getString("contenido", "");
        if (ruta == null) { call.reject("ruta requerida"); return; }
        try {
            File f = archivoDe(ruta);
            File padre = f.getParentFile();
            if (padre != null && !padre.exists()) padre.mkdirs();
            java.nio.file.Files.write(f.toPath(), contenido.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            JSObject ret = new JSObject();
            ret.put("ok", true);
            call.resolve(ret);
        } catch (Exception e) { call.reject("escribirTexto: " + e.getMessage(), e); }
    }

    @PluginMethod
    public void leerTexto(PluginCall call) {
        String ruta = call.getString("ruta");
        if (ruta == null) { call.reject("ruta requerida"); return; }
        try {
            byte[] data = java.nio.file.Files.readAllBytes(archivoDe(ruta).toPath());
            JSObject ret = new JSObject();
            ret.put("contenido", new String(data, java.nio.charset.StandardCharsets.UTF_8));
            call.resolve(ret);
        } catch (Exception e) { call.reject("leerTexto: " + e.getMessage(), e); }
    }

    @PluginMethod
    public void listar(PluginCall call) {
        String directorio = call.getString("directorio");
        if (directorio == null) { call.reject("directorio requerido"); return; }
        try {
            String[] nombres = archivoDe(directorio).list();
            JSArray arr = new JSArray();
            if (nombres != null) for (String n : nombres) arr.put(n);
            JSObject ret = new JSObject();
            ret.put("nombres", arr);
            call.resolve(ret);
        } catch (Exception e) { call.reject("listar: " + e.getMessage(), e); }
    }

    @PluginMethod
    public void mover(PluginCall call) {
        String desde = call.getString("desde");
        String hasta = call.getString("hasta");
        if (desde == null || hasta == null) { call.reject("desde y hasta requeridos"); return; }
        try {
            File origen = archivoDe(desde);
            File destino = archivoDe(hasta);
            File padre = destino.getParentFile();
            if (padre != null && !padre.exists()) padre.mkdirs();
            if (!origen.getAbsolutePath().equals(destino.getAbsolutePath())) {
                if (destino.exists()) destino.delete();
                if (!origen.renameTo(destino)) {
                    java.nio.file.Files.copy(origen.toPath(), destino.toPath());
                    origen.delete();
                }
            }
            JSObject ret = new JSObject();
            ret.put("ruta", destino.getAbsolutePath());
            call.resolve(ret);
        } catch (Exception e) { call.reject("mover: " + e.getMessage(), e); }
    }

    @PluginMethod
    public void borrarArchivo(PluginCall call) {
        String ruta = call.getString("ruta");
        if (ruta == null) { call.reject("ruta requerida"); return; }
        // UNA TOMA GUARDADA VIVE EN LA GALERIA -24-09-2026-: su ruta es content://.
        // Borrarla en Sigo la borra de ahi -Javier: "si se borra de la galeria de
        // sigo se borra de todos lados"-. Android deja borrar sin preguntar lo que
        // la app misma guardo; si no la deja -la app se reinstalo y ya no es la
        // duena-, se avisa con ok=false y el archivo queda en la galeria.
        if (ruta.startsWith("content:")) {
            JSObject ret = new JSObject();
            try {
                getContext().getContentResolver().delete(android.net.Uri.parse(ruta), null, null);
                ret.put("ok", true);
            } catch (Exception e) {
                ret.put("ok", false);
            }
            call.resolve(ret);
            return;
        }
        File f = archivoDe(ruta);
        if (f.exists()) f.delete();
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void bytesDe(PluginCall call) {
        String ruta = call.getString("ruta");
        if (ruta == null) { call.reject("ruta requerida"); return; }
        File f = archivoDe(ruta);
        JSObject ret = new JSObject();
        ret.put("bytes", f.exists() ? f.length() : 0);
        call.resolve(ret);
    }

    @PluginMethod
    public void analizarVideo(PluginCall call) {
        String ruta = call.getString("ruta");
        if (ruta == null) { call.reject("ruta requerida"); return; }
        File f = archivoDe(ruta);
        String path = f.getAbsolutePath();
        JSObject ret = new JSObject();
        ret.put("bytes", f.exists() ? f.length() : 0);
        ret.put("duracionMs", 0);
        // null = no se pudo comprobar. false solo si se abrio el archivo
        // y no hay pista. Acusar a una toma buena es el peor error.
        ret.put("tienePistaAudio", org.json.JSONObject.NULL);
        ret.put("nivelRmsDb", org.json.JSONObject.NULL);
        if (!f.exists()) { call.resolve(ret); return; }

        boolean hayPista = false;
        boolean extractorAbrio = false;

        MediaMetadataRetriever retriever = new MediaMetadataRetriever();
        try {
            retriever.setDataSource(path);
            String dur = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION);
            if (dur != null) {
                try { ret.put("duracionMs", Long.parseLong(dur)); } catch (NumberFormatException ignored) {}
            }
            String hasAudio = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_HAS_AUDIO);
            if ("yes".equalsIgnoreCase(hasAudio)) hayPista = true;
            // -tarea 87, parte C, 04-10-2026- La forma del archivo, con el mismo retriever: ancho y
            // alto codificados y la rotación. 0 si no se leen. La app saca la orientación
            // -src/lib/orientacion.ts-: un 1920x1080 con rotación 90 se ve de pie.
            ret.put("anchoPx", entero(retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)));
            ret.put("altoPx", entero(retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)));
            ret.put("rotacion", entero(retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION)));
        } catch (Exception ignored) {
        } finally {
            try { retriever.release(); } catch (Exception ignored) {}
        }

        MediaExtractor extractor = new MediaExtractor();
        try {
            extractor.setDataSource(path);
            extractorAbrio = true;
            for (int i = 0; i < extractor.getTrackCount(); i++) {
                MediaFormat format = extractor.getTrackFormat(i);
                String m = format.getString(MediaFormat.KEY_MIME);
                if (m != null && m.startsWith("audio/")) {
                    hayPista = true;
                    break;
                }
            }
        } catch (Exception ignored) {
        } finally {
            extractor.release();
        }

        if (hayPista) ret.put("tienePistaAudio", true);
        else if (extractorAbrio) ret.put("tienePistaAudio", false);
        call.resolve(ret);
    }

    @PluginMethod
    public void extraerMiniatura(PluginCall call) {
        String ruta = call.getString("ruta");
        String destino = call.getString("destino");
        int atMs = call.getInt("atMs", 1000);
        if (ruta == null || destino == null) { call.reject("ruta y destino requeridos"); return; }
        File origen = archivoDe(ruta);
        MediaMetadataRetriever retriever = new MediaMetadataRetriever();
        try {
            // -G7, 10-12-2026- LA CARÁTULA DE LA TOMA GUARDADA. Al guardar con efecto, la toma pasa a la copia de la
            // galería -content://- y la carátula seguía siendo el cuadro sin efecto. archivoDe y setDataSource(path) no
            // leen content://: con esa ruta se abre por el ContentResolver. Las rutas de archivo siguen igual.
            // Antes: retriever.setDataSource(origen.getAbsolutePath());
            if (ruta.startsWith("content:")) {
                retriever.setDataSource(getContext(), android.net.Uri.parse(ruta));
            } else {
                retriever.setDataSource(origen.getAbsolutePath());
            }
            Bitmap bmp = retriever.getFrameAtTime(atMs * 1000L, MediaMetadataRetriever.OPTION_CLOSEST);
            if (bmp == null) bmp = retriever.getFrameAtTime(0);
            if (bmp == null) { call.reject("no hay cuadro"); return; }
            File out = archivoDe(destino);
            File padre = out.getParentFile();
            if (padre != null && !padre.exists()) padre.mkdirs();
            try (java.io.FileOutputStream fos = new java.io.FileOutputStream(out)) {
                bmp.compress(Bitmap.CompressFormat.JPEG, 80, fos);
            }
            JSObject ret = new JSObject();
            ret.put("ruta", out.getAbsolutePath());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("extraerMiniatura: " + e.getMessage(), e);
        } finally {
            try { retriever.release(); } catch (Exception ignored) {}
        }
    }

    @PluginMethod
    public void buscarMp4Recientes(PluginCall call) {
        JSArray arr = new JSArray();
        File[] bases = new File[] {
            getContext().getCacheDir(),
            getContext().getFilesDir(),
            getContext().getExternalCacheDir(),
            getContext().getExternalFilesDir(null),
            getContext().getExternalFilesDir(android.os.Environment.DIRECTORY_MOVIES)
        };
        for (File base : bases) recogerMp4(base, arr, 0);
        JSObject ret = new JSObject();
        ret.put("rutas", arr);
        call.resolve(ret);
    }

    @PluginMethod
    public void espacioLibre(PluginCall call) {
        try {
            File dir = dirGrabaciones();
            android.os.StatFs stat = new android.os.StatFs(dir.getAbsolutePath());
            long bytesLibres = stat.getAvailableBytes();
            JSObject ret = new JSObject();
            ret.put("bytesLibres", bytesLibres);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("espacioLibre: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void guardarEnGaleria(PluginCall call) {
        String ruta = call.getString("ruta");
        if (ruta == null || ruta.isEmpty()) {
            call.reject("ruta requerida");
            return;
        }
        File origen = archivoDe(ruta);
        if (!origen.exists()) {
            call.reject("El archivo no existe: " + ruta);
            return;
        }

        // Medición -tarea 87, paso 0-: el tiempo de la copia tal cual, para comparar con la quemada.
        final long nanoInicio = System.nanoTime();
        final String idMedicion = MedicionExport.idDeArchivo(origen);
        if (MedicionExport.activa(getContext())) {
            int[] rd = rotacionYDuracion(origen);
            medir(MedicionExport.linea("guardado_inicio",
                "id", idMedicion, "modo", "copia", "estilo", "no", "margen", null,
                "dur_toma_ms", rd[1], "bytes_entrada", origen.length(), "rot_grados", rd[0]));
        }

        new Thread(() -> {
            try {
                android.net.Uri itemUri = copiarAGaleria(origen, origen.getName());
                long msGuardado = MedicionExport.msDesde(nanoInicio);
                JSObject ret = new JSObject();
                ret.put("ok", true);
                ret.put("uri", itemUri.toString());
                ret.put("msGuardado", msGuardado);
                medir(MedicionExport.linea("guardado_fin",
                    "id", idMedicion, "resultado", "ok", "msTransformer", 0, "msCopia", msGuardado,
                    "msGuardado", msGuardado, "bytes_salida", origen.length(), "cuadros", null,
                    "bitrate_salida_bps", null, "error", null));
                call.resolve(ret);
            } catch (Exception e) {
                medir(MedicionExport.linea("guardado_fin",
                    "id", idMedicion, "resultado", "error", "msTransformer", 0, "msCopia", null,
                    "msGuardado", MedicionExport.msDesde(nanoInicio), "bytes_salida", null, "cuadros", null,
                    "bitrate_salida_bps", null, "error", e.getMessage()));
                call.reject("Error al guardar en galería: " + e.getMessage(), e);
            }
        }).start();
    }

    // Copia un mp4 a Peliculas/Sigo de la galeria y devuelve su direccion. Lo usan
    // guardarEnGaleria -la toma tal cual- y guardarConSubtitulos -la quemada-.
    private android.net.Uri copiarAGaleria(File origen, String nombre) throws Exception {
                android.content.ContentResolver resolver = getContext().getContentResolver();
                android.content.ContentValues values = new android.content.ContentValues();
                values.put(android.provider.MediaStore.Video.Media.DISPLAY_NAME, nombre);
                values.put(android.provider.MediaStore.Video.Media.MIME_TYPE, "video/mp4");
                values.put(android.provider.MediaStore.Video.Media.RELATIVE_PATH, android.os.Environment.DIRECTORY_MOVIES + "/Sigo");
                values.put(android.provider.MediaStore.Video.Media.IS_PENDING, 1);

                android.net.Uri collection = android.provider.MediaStore.Video.Media.EXTERNAL_CONTENT_URI;
                android.net.Uri itemUri = resolver.insert(collection, values);
                if (itemUri == null) throw new Exception("no se pudo crear el registro en MediaStore");

                try (java.io.InputStream is = new java.io.FileInputStream(origen);
                     java.io.OutputStream os = resolver.openOutputStream(itemUri)) {
                    byte[] buffer = new byte[64 * 1024];
                    int bytesRead;
                    while ((bytesRead = is.read(buffer)) != -1) {
                        os.write(buffer, 0, bytesRead);
                    }
                }

                values.clear();
                values.put(android.provider.MediaStore.Video.Media.IS_PENDING, 0);
                resolver.update(itemUri, values, null, null);
                return itemUri;
    }

    // GUARDAR CON LOS SUBTITULOS QUEMADOS -24-09-2026-. Media3 Transformer, de
    // Google: vuelve a codificar el video con el codificador de hardware del
    // telefono y en cada cuadro pone encima CapaDeSubtitulos. El audio se copia
    // sin recomprimir. El avance va a la app como "progresoGuardado" -0 a 100-.
    // Javier, sobre el tiempo: "el que lo quiere con subtitulos sabe que el
    // proceso es mas pesado". Si el codificador falla, se rechaza y la app avisa;
    // la toma original no se toca nunca.
    @PluginMethod
    @androidx.annotation.OptIn(markerClass = androidx.media3.common.util.UnstableApi.class)
    public void guardarConSubtitulos(PluginCall call) {
        String ruta = call.getString("ruta");
        String subtitulos = call.getString("subtitulos");
        // -subtítulos y color, 24-12-2026, parte 2- Antes: String estilo = call.getString("estilo", "amarillo");
        String estilo = call.getString("estilo", "limpio");
        // Medición -tarea 87, paso 0-: msGuardado va desde que entra la llamada hasta que la copia
        // está en la galería. Es EL dato que pide el encargo.
        final long nanoInicio = System.nanoTime();
        File origen = archivoDe(ruta);
        if (!origen.exists() || subtitulos == null) {
            call.reject("El archivo no existe: " + ruta);
            return;
        }
        final String idMedicion = MedicionExport.idDeArchivo(origen);
        final boolean midiendo = MedicionExport.activa(getContext());
        int rotacion = 0;
        MediaMetadataRetriever mmr = new MediaMetadataRetriever();
        try {
            mmr.setDataSource(origen.getAbsolutePath());
            String r = mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION);
            if (r != null) rotacion = Integer.parseInt(r);
        } catch (Exception ignorada) {
            // sin rotacion conocida se dibuja como viene el cuadro
        } finally {
            try { mmr.release(); } catch (Exception ignorada) {}
        }
        final CapaDeSubtitulos capa;
        // -parte 2- La letra de los subtítulos, desde los assets -LetrasDeSubtitulos-, una sola vez.
        LetrasDeSubtitulos.preparar(getContext());
        try {
            capa = new CapaDeSubtitulos(subtitulos, estilo, rotacion);
        } catch (Exception e) {
            call.reject("subtitulos ilegibles: " + e.getMessage(), e);
            return;
        }
        if (midiendo) {
            capa.medirCon(idMedicion, this::medir);
            // -tarea 87, 04-10-2026- El margen es el de CapaDeSubtitulos, ahora 1/6 -"0.167"-.
            // Antes: "margen", "0.125".
            medir(MedicionExport.linea("guardado_inicio",
                "id", idMedicion, "modo", "subtitulos", "estilo", estilo, "margen", UbicacionSubtitulos.margenTexto(),
                "dur_toma_ms", rotacionYDuracion(origen)[1], "bytes_entrada", origen.length(), "rot_grados", rotacion));
        }
        File salida = new File(getContext().getCacheDir(), "con-subtitulos-" + System.currentTimeMillis() + ".mp4");
        String nombre = origen.getName().replace(".mp4", "") + "-subtitulos.mp4";
        android.os.Handler hilo = new android.os.Handler(android.os.Looper.getMainLooper());
        hilo.post(() -> {
            try {
                androidx.media3.transformer.EditedMediaItem item = new androidx.media3.transformer.EditedMediaItem.Builder(
                    androidx.media3.common.MediaItem.fromUri(android.net.Uri.fromFile(origen)))
                    .setEffects(new androidx.media3.transformer.Effects(
                        com.google.common.collect.ImmutableList.of(),
                        com.google.common.collect.ImmutableList.of(
                            new androidx.media3.effect.OverlayEffect(com.google.common.collect.ImmutableList.of(capa)))))
                    .build();
                final androidx.media3.transformer.Transformer[] t = new androidx.media3.transformer.Transformer[1];
                final boolean[] terminado = { false };
                // Antes: 12 Mbps -24-09-2026-. Sin pedirlo, Media3 eligio 8,7 contra ~20 de la
                // camara. Es una segunda compresion y, desde que se guarda, la UNICA
                // copia de la toma: 12 queda sobre lo que pide YouTube para 1080p
                // -8- y deja margen para cuando Instagram o WhatsApp la vuelvan a
                // comprimir. 30 minutos: unos 2,7 GB.
                // 14 Mbps -18-10-2026-. La grabacion tambien se fija a 14, para que la toma
                // nazca mas liviana y, si se recodifica, se quede en el mismo numero.
                // Antes, hasta el 30-10-2026: lo anterior. Ahora 12 Mbps por decisión de Javier,
                // tanto al grabar como al exportar, sin cambiar resolución ni fluidez.
                androidx.media3.transformer.DefaultEncoderFactory codificador = new androidx.media3.transformer.DefaultEncoderFactory.Builder(getContext())
                    .setRequestedVideoEncoderSettings(new androidx.media3.transformer.VideoEncoderSettings.Builder().setBitrate(BITRATE_EXPORTACION).build())
                    .build();
                t[0] = new androidx.media3.transformer.Transformer.Builder(getContext())
                    .setEncoderFactory(codificador)
                    .addListener(new androidx.media3.transformer.Transformer.Listener() {
                        @Override
                        public void onCompleted(androidx.media3.transformer.Composition c, androidx.media3.transformer.ExportResult r) {
                            terminado[0] = true;
                            // Medición -paso 0-: el Transformer terminó; lo que sigue es la copia.
                            final long msTransformer = MedicionExport.msDesde(nanoInicio);
                            final long nanoCopia = System.nanoTime();
                            final long bytesSalida = salida.length();
                            final Object cuadros = r.videoFrameCount > 0 ? r.videoFrameCount : null;
                            final Object bitrateSalida = r.averageVideoBitrate > 0 ? r.averageVideoBitrate : null;
                            new Thread(() -> {
                                try {
                                    android.net.Uri uri = copiarAGaleria(salida, nombre);
                                    long msCopia = MedicionExport.msDesde(nanoCopia);
                                    long msGuardado = MedicionExport.msDesde(nanoInicio);
                                    JSObject ret = new JSObject();
                                    ret.put("ok", true);
                                    ret.put("uri", uri.toString());
                                    ret.put("msGuardado", msGuardado);
                                    ret.put("msTransformer", msTransformer);
                                    ret.put("msCopia", msCopia);
                                    if (midiendo) medir(MedicionExport.linea("guardado_fin",
                                        "id", idMedicion, "resultado", "ok", "msTransformer", msTransformer,
                                        "msCopia", msCopia, "msGuardado", msGuardado, "bytes_salida", bytesSalida,
                                        "cuadros", cuadros, "bitrate_salida_bps", bitrateSalida, "error", null));
                                    call.resolve(ret);
                                } catch (Exception e) {
                                    if (midiendo) medir(MedicionExport.linea("guardado_fin",
                                        "id", idMedicion, "resultado", "error", "msTransformer", msTransformer,
                                        "msCopia", MedicionExport.msDesde(nanoCopia), "msGuardado", MedicionExport.msDesde(nanoInicio),
                                        "bytes_salida", bytesSalida, "cuadros", cuadros, "bitrate_salida_bps", bitrateSalida,
                                        "error", e.getMessage()));
                                    call.reject("Error al guardar en galería: " + e.getMessage(), e);
                                } finally {
                                    salida.delete();
                                }
                            }).start();
                        }

                        @Override
                        public void onError(androidx.media3.transformer.Composition c, androidx.media3.transformer.ExportResult r, androidx.media3.transformer.ExportException e) {
                            terminado[0] = true;
                            salida.delete();
                            if (midiendo) medir(MedicionExport.linea("guardado_fin",
                                "id", idMedicion, "resultado", "error", "msTransformer", MedicionExport.msDesde(nanoInicio),
                                "msCopia", null, "msGuardado", MedicionExport.msDesde(nanoInicio), "bytes_salida", null,
                                "cuadros", null, "bitrate_salida_bps", null, "error", e.getMessage()));
                            // C10, 01-12-2026: el código «exportacion» hace que el aviso use galeriaDetalleExportacion.
                            // Antes: call.reject("No se pudieron poner los subtítulos: " + e.getMessage(), e);
                            call.reject("No se pudieron poner los subtítulos: " + e.getMessage(), "exportacion", e);
                        }
                    })
                    .build();
                t[0].start(item, salida.getAbsolutePath());
                androidx.media3.transformer.ProgressHolder avance = new androidx.media3.transformer.ProgressHolder();
                hilo.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        if (terminado[0]) return;
                        if (t[0].getProgress(avance) == androidx.media3.transformer.Transformer.PROGRESS_STATE_AVAILABLE) {
                            JSObject d = new JSObject();
                            d.put("porcentaje", avance.progress);
                            notifyListeners("progresoGuardado", d);
                        }
                        hilo.postDelayed(this, 400);
                    }
                }, 400);
            } catch (Exception e) {
                salida.delete();
                if (midiendo) medir(MedicionExport.linea("guardado_fin",
                    "id", idMedicion, "resultado", "error", "msTransformer", null, "msCopia", null,
                    "msGuardado", MedicionExport.msDesde(nanoInicio), "bytes_salida", null, "cuadros", null,
                    "bitrate_salida_bps", null, "error", e.getMessage()));
                // C10, 01-12-2026: el código «exportacion» hace que el aviso use galeriaDetalleExportacion.
                // Antes: call.reject("No se pudieron poner los subtítulos: " + e.getMessage(), e);
                call.reject("No se pudieron poner los subtítulos: " + e.getMessage(), "exportacion", e);
            }
        });
    }

    // LA RECETA COMÚN -tarea 87, parte B, 04-10-2026-. El mismo flujo de guardarConSubtitulos
    // -que NO se cambia: queda para un APK viejo y para comparar-, pero con la receta de la app
    // -RecetaExportacion.java-: la rotación como allá; si la receta es copia, copiarAGaleria tal
    // cual; si no, Transformer con los efectos de ExportadorDeTomas. Mismo 12 Mbps, mismo avance
    // cada 400 ms, misma copia a la galería y mismo borrado del temporal, con las marcas de tiempo
    // y las líneas SigoExport del paso 0 -guardado_inicio lleva el margen, que ya no viene en la
    // receta: es el 1/6 de UbicacionSubtitulos-.
    @PluginMethod
    @androidx.annotation.OptIn(markerClass = androidx.media3.common.util.UnstableApi.class)
    public void exportarToma(PluginCall call) {
        String ruta = call.getString("ruta");
        String recetaJson = call.getString("receta");
        final long nanoInicio = System.nanoTime();
        if (ruta == null || ruta.isEmpty()) { call.reject("ruta requerida"); return; }
        File origen = archivoDe(ruta);
        if (!origen.exists()) {
            call.reject("El archivo no existe: " + ruta);
            return;
        }
        final RecetaExportacion receta;
        try {
            receta = RecetaExportacion.desdeJson(recetaJson == null ? "{}" : recetaJson);
        } catch (Exception e) {
            call.reject("receta inválida: " + e.getMessage(), e);
            return;
        }
        final String idMedicion = MedicionExport.idDeArchivo(origen);
        final boolean midiendo = MedicionExport.activa(getContext());
        int[] rd = rotacionYDuracion(origen);
        int rotacion = rd[0];

        if (receta.esCopia()) {
            // Nada que dibujar: la copia de siempre, sin recodificar -los mismos bytes-.
            if (midiendo) medir(MedicionExport.linea("guardado_inicio",
                "id", idMedicion, "modo", "copia", "estilo", receta.estilo, "margen", null,
                "dur_toma_ms", rd[1], "bytes_entrada", origen.length(), "rot_grados", rotacion));
            new Thread(() -> {
                try {
                    android.net.Uri itemUri = copiarAGaleria(origen, origen.getName());
                    long msGuardado = MedicionExport.msDesde(nanoInicio);
                    JSObject ret = new JSObject();
                    ret.put("ok", true);
                    ret.put("uri", itemUri.toString());
                    ret.put("recodifico", false);
                    ret.put("msGuardado", msGuardado);
                    // -18-12-2026- La copia no recodifica: siempre sale al primer intento.
                    ret.put("intento", 1);
                    if (midiendo) medir(MedicionExport.linea("guardado_fin",
                        "id", idMedicion, "resultado", "ok", "msTransformer", 0, "msCopia", msGuardado,
                        "msGuardado", msGuardado, "bytes_salida", origen.length(), "cuadros", null,
                        "bitrate_salida_bps", null, "error", null));
                    call.resolve(ret);
                } catch (Exception e) {
                    if (midiendo) medir(MedicionExport.linea("guardado_fin",
                        "id", idMedicion, "resultado", "error", "msTransformer", 0, "msCopia", null,
                        "msGuardado", MedicionExport.msDesde(nanoInicio), "bytes_salida", null, "cuadros", null,
                        "bitrate_salida_bps", null, "error", e.getMessage()));
                    call.reject("Error al guardar en galería: " + e.getMessage(), e);
                }
            }).start();
            return;
        }

        final CapaDeSubtitulos capa;
        // -parte 2- La letra de los subtítulos, desde los assets -LetrasDeSubtitulos-, una sola vez.
        LetrasDeSubtitulos.preparar(getContext());
        try {
            capa = ExportadorDeTomas.capaDe(receta, rotacion);
        } catch (Exception e) {
            call.reject("subtitulos ilegibles: " + e.getMessage(), e);
            return;
        }
        // C10, 01-12-2026: se quitan los tramos que empiezan después de la última muestra de
        // audio, antes de composicionConTramos. En el g86 esos tramos colgaban a Media3 y el
        // muxer abortaba. finAudioMs y cuadroAudioMs salen de la pista de audio con
        // MediaExtractor. Si no hay audio (finAudioMs <= 0), los tramos quedan tal cual.
        // No se usa setMaxDelayBetweenMuxerSamplesMs ni experimentalSetForceAudioTrack:
        // ninguno de los dos está probado, y el primero solo esconde la espera.
        final long[][] tramosOriginales = receta.tramosMs;
        final long[][] sacoAudio;
        final RecetaExportacion recetaExport;
        if (receta.tramosMs != null) {
            long[] audio = duracionYCuadroAudioMs(origen);
            TramosConAudio.Resultado filtrado = TramosConAudio.tramosConAudio(receta.tramosMs, audio[0], audio[1]);
            sacoAudio = filtrado.saco;
            recetaExport = filtrado.queda != receta.tramosMs ? receta.conTramos(filtrado.queda) : receta;
        } else {
            sacoAudio = new long[0][];
            recetaExport = receta;
        }
        // -tarea 88- Los tramos de la receta, al logcat, y la capa anota en qué reloj recibe cada uno.
        // Solo en la APK de prueba.
        // Antes: receta.tramosMs, sin filtrar los que no traen audio.
        if (midiendo && recetaExport.tramosMs != null) {
            android.util.Log.i("Sigo88", "receta tramos=" + ExportadorDeTomas.tramosTexto(recetaExport.tramosMs) + " estilo=" + recetaExport.estilo + " subtitulos=" + recetaExport.cantidadSubtitulos);
            if (capa != null) capa.anotarTramos(ExportadorDeTomas.iniciosEnSalidaUs(recetaExport.tramosMs));
        }
        // -tarea 96, 05-10-2026- El filtro de la receta, al logcat: el tono y los 16 números que van a
        // MatrizDeColor, para comprobar en el teléfono que llegó lo que se eligió. Solo en la APK de
        // prueba, como Sigo88.
        if (midiendo && receta.hayFiltro()) {
            // -subtítulos y color, parte 3- Con la intensidad: la matriz ya es la de 3 filas de 4 de tonos.json.
            android.util.Log.i("Sigo96", "receta filtro tono=" + receta.filtroTono + " intensidad=" + receta.filtroIntensidad + " matriz=" + MatrizDeColor.texto(receta.filtroMatriz) + " estilo=" + receta.estilo + " subtitulos=" + receta.cantidadSubtitulos + " tramos=" + (receta.tramosMs != null));
        }
        if (midiendo) {
            if (capa != null) capa.medirCon(idMedicion, this::medir);
            medir(MedicionExport.linea("guardado_inicio",
                "id", idMedicion, "modo", "receta", "estilo", receta.estilo, "margen", UbicacionSubtitulos.margenTexto(),
                "dur_toma_ms", rd[1], "bytes_entrada", origen.length(), "rot_grados", rotacion));
        }
        File salida = new File(getContext().getCacheDir(), "receta-" + System.currentTimeMillis() + ".mp4");
        String nombre = origen.getName().replace(".mp4", "") + "-subtitulos.mp4";
        android.os.Handler hilo = new android.os.Handler(android.os.Looper.getMainLooper());
        // EL REINTENTO -18-12-2026-. En el Galaxy A10 de Test Lab el codificador no aceptaba la
        // configuración de siempre -errorCode=4001- y la toma no se guardaba. Ahora, si Transformer
        // falla con un error del codificador -4001, 4002 o 4003-, se vuelve a intentar con una
        // configuración más conservadora, hasta tres intentos en total: ver ReintentoDeGuardado.
        // Cada intento arma un Transformer nuevo con la misma receta, los mismos tramos, el mismo
        // filtro y la misma marca, desde el mismo origen: la toma original no se toca nunca. Solo
        // cambian el codificador y, en el 3, el tamaño. Con cualquier otro error se rechaza al
        // primer intento, como antes. Si fallan los tres, el mismo rechazo de antes.
        // Antes: hilo.post(() -> { ... }) con un solo intento.
        final int[] anchoAlto = anchoYAltoDelArchivo(origen);
        final ReintentoDeGuardado.Intento[] intento = { ReintentoDeGuardado.primero(BITRATE_EXPORTACION) };
        final CapaDeSubtitulos[] capaDelIntento = { capa };
        final Runnable[] intentar = new Runnable[1];
        intentar[0] = () -> {
            final ReintentoDeGuardado.Intento este = intento[0];
            try {
                // -18-12-2026- Desde el intento 2, una capa nueva con los mismos subtítulos de la receta.
                // BitmapOverlay guarda el número de su textura y solo lo suelta en release(); si el
                // Transformer que falló no llegó a soltarla, la textura vieja no sirve en el contexto
                // gráfico del Transformer nuevo. CapaDeMarca ya se arma nueva en cada efectosDeVideo.
                if (este.numero > 1) {
                    capaDelIntento[0] = ExportadorDeTomas.capaDe(receta, rotacion);
                    if (midiendo && capaDelIntento[0] != null) {
                        capaDelIntento[0].medirCon(idMedicion, this::medir);
                        if (recetaExport.tramosMs != null) capaDelIntento[0].anotarTramos(ExportadorDeTomas.iniciosEnSalidaUs(recetaExport.tramosMs));
                    }
                }
                final CapaDeSubtitulos capaEste = capaDelIntento[0];
                // -18-12-2026- En el intento 3, el achique a 720 de lado corto al final de los efectos.
                // En los intentos 1 y 2, null: los efectos de siempre.
                final androidx.media3.common.Effect achique = ExportadorDeTomas.achiqueDe(este, anchoAlto[0], anchoAlto[1], rotacion);
                androidx.media3.transformer.EditedMediaItem item = new androidx.media3.transformer.EditedMediaItem.Builder(
                    androidx.media3.common.MediaItem.fromUri(android.net.Uri.fromFile(origen)))
                    .setEffects(new androidx.media3.transformer.Effects(
                        com.google.common.collect.ImmutableList.of(),
                        // Antes: ExportadorDeTomas.efectosDeVideo(receta, capa, rotacion)))
                        ExportadorDeTomas.efectosDeVideo(receta, capaEste, rotacion, achique)))
                    .build();
                final androidx.media3.transformer.Transformer[] t = new androidx.media3.transformer.Transformer[1];
                final boolean[] terminado = { false };
                // 14 Mbps, como guardarConSubtitulos -ver allá por qué-. -18-10-2026- Antes: 12 Mbps, como guardarConSubtitulos -ver allá por qué-.
                // Antes, hasta el 30-10-2026: 14 Mbps. Ahora ambos exportadores usan BITRATE_EXPORTACION.
                // -18-12-2026- El bitrate es el del intento: 12 Mbps -BITRATE_EXPORTACION- en el 1, 8 en
                // el 2 y 5 en el 3. En el 2 y el 3, sin parámetros de rendimiento: RATE_UNSET en los dos
                // hace que DefaultEncoderFactory no ponga ni KEY_OPERATING_RATE ni KEY_PRIORITY -javadoc
                // de VideoEncoderSettings.Builder.setEncoderPerformanceParameters y de RATE_UNSET, Media3
                // 1.9.0-. Con NO_VALUE, lo de siempre, pone operating-rate=2147483647 y priority=1, que
                // es lo que el A10 no aceptó.
                // Antes: .setRequestedVideoEncoderSettings(new androidx.media3.transformer.VideoEncoderSettings.Builder().setBitrate(BITRATE_EXPORTACION).build())
                androidx.media3.transformer.VideoEncoderSettings.Builder ajustes = new androidx.media3.transformer.VideoEncoderSettings.Builder().setBitrate(este.bitrate);
                if (este.sinParametrosDeRendimiento) {
                    ajustes.setEncoderPerformanceParameters(
                        androidx.media3.transformer.VideoEncoderSettings.RATE_UNSET,
                        androidx.media3.transformer.VideoEncoderSettings.RATE_UNSET);
                }
                androidx.media3.transformer.DefaultEncoderFactory codificador = new androidx.media3.transformer.DefaultEncoderFactory.Builder(getContext())
                    .setRequestedVideoEncoderSettings(ajustes.build())
                    .build();
                t[0] = new androidx.media3.transformer.Transformer.Builder(getContext())
                    .setEncoderFactory(codificador)
                    .addListener(new androidx.media3.transformer.Transformer.Listener() {
                        @Override
                        public void onCompleted(androidx.media3.transformer.Composition c, androidx.media3.transformer.ExportResult r) {
                            terminado[0] = true;
                            // -18-12-2026- Si salió en un intento posterior al primero, se anota para leerlo en Test Lab.
                            if (este.numero > 1) Log.i("SigoGuardar", "guardado en el intento " + este.numero);
                            final long msTransformer = MedicionExport.msDesde(nanoInicio);
                            final long nanoCopia = System.nanoTime();
                            final long bytesSalida = salida.length();
                            final Object cuadros = r.videoFrameCount > 0 ? r.videoFrameCount : null;
                            final Object bitrateSalida = r.averageVideoBitrate > 0 ? r.averageVideoBitrate : null;
                            new Thread(() -> {
                                try {
                                    android.net.Uri uri = copiarAGaleria(salida, nombre);
                                    long msCopia = MedicionExport.msDesde(nanoCopia);
                                    long msGuardado = MedicionExport.msDesde(nanoInicio);
                                    JSObject ret = new JSObject();
                                    ret.put("ok", true);
                                    ret.put("uri", uri.toString());
                                    ret.put("recodifico", true);
                                    ret.put("msGuardado", msGuardado);
                                    ret.put("msTransformer", msTransformer);
                                    ret.put("msCopia", msCopia);
                                    // -18-12-2026- En qué intento salió: 1, 2 o 3.
                                    ret.put("intento", este.numero);
                                    if (midiendo) medir(MedicionExport.linea("guardado_fin",
                                        "id", idMedicion, "resultado", "ok", "msTransformer", msTransformer,
                                        "msCopia", msCopia, "msGuardado", msGuardado, "bytes_salida", bytesSalida,
                                        "cuadros", cuadros, "bitrate_salida_bps", bitrateSalida, "error", null));
                                    call.resolve(ret);
                                } catch (Exception e) {
                                    if (midiendo) medir(MedicionExport.linea("guardado_fin",
                                        "id", idMedicion, "resultado", "error", "msTransformer", msTransformer,
                                        "msCopia", MedicionExport.msDesde(nanoCopia), "msGuardado", MedicionExport.msDesde(nanoInicio),
                                        "bytes_salida", bytesSalida, "cuadros", cuadros, "bitrate_salida_bps", bitrateSalida,
                                        "error", e.getMessage()));
                                    call.reject("Error al guardar en galería: " + e.getMessage(), e);
                                } finally {
                                    salida.delete();
                                }
                            }).start();
                        }

                        @Override
                        public void onError(androidx.media3.transformer.Composition c, androidx.media3.transformer.ExportResult r, androidx.media3.transformer.ExportException e) {
                            terminado[0] = true;
                            salida.delete();
                            // -18-12-2026- El siguiente intento, o null si no hay más -ReintentoDeGuardado-.
                            final ReintentoDeGuardado.Intento otro = ReintentoDeGuardado.siguiente(este.numero, e.errorCode);
                            // -18-12-2026- La línea guardado_fin va solo al final, como antes: una por guardado.
                            // Antes: if (midiendo) medir(...) en cada error.
                            if (otro == null && midiendo) medir(MedicionExport.linea("guardado_fin",
                                "id", idMedicion, "resultado", "error", "msTransformer", MedicionExport.msDesde(nanoInicio),
                                "msCopia", null, "msGuardado", MedicionExport.msDesde(nanoInicio), "bytes_salida", null,
                                "cuadros", null, "bitrate_salida_bps", null, "error", e.getMessage()));
                            // C10, 01-12-2026: el registro con los tramos y lo que sacó tramosConAudio, sin el guion.
                            // -18-12-2026- Con el número de intento. Antes: registrarErrorAlGuardar(e, tramosOriginales, sacoAudio);
                            registrarErrorAlGuardar(e, tramosOriginales, sacoAudio, este.numero);
                            if (otro != null) {
                                // -18-12-2026- El temporal ya se borró arriba. El avance vuelve a empezar y se
                                // arma un Transformer nuevo, fuera de este aviso de error.
                                intento[0] = otro;
                                JSObject d = new JSObject();
                                d.put("porcentaje", 0);
                                notifyListeners("progresoGuardado", d);
                                hilo.post(intentar[0]);
                                return;
                            }
                            // C10, 01-12-2026: el código «exportacion» hace que el aviso use galeriaDetalleExportacion.
                            // Antes: call.reject("No se pudieron poner los subtítulos: " + e.getMessage(), e);
                            call.reject("No se pudieron poner los subtítulos: " + e.getMessage(), "exportacion", e);
                        }
                    })
                    .build();
                // -tarea 88- Con tramos, la Composition de ExportadorDeTomas: un MediaItem por tramo que
                // queda. Sin tramos, el EditedMediaItem de siempre. Antes: t[0].start(item, ...) a secas.
                // C10: si tramosConAudio no deja ninguno, no se arma una exportación vacía.
                // Antes: if (receta.tramosMs != null) t[0].start(ExportadorDeTomas.composicionConTramos(origen, receta, capa, rotacion), salida.getAbsolutePath());
                if (receta.tramosMs != null && (recetaExport.tramosMs == null || recetaExport.tramosMs.length == 0)) {
                    throw new IllegalStateException("No quedan tramos con audio");
                }
                // -18-12-2026- Con la capa y el achique del intento.
                // Antes: if (recetaExport.tramosMs != null) t[0].start(ExportadorDeTomas.composicionConTramos(origen, recetaExport, capa, rotacion), salida.getAbsolutePath());
                if (recetaExport.tramosMs != null) t[0].start(ExportadorDeTomas.composicionConTramos(origen, recetaExport, capaEste, rotacion, achique), salida.getAbsolutePath());
                else t[0].start(item, salida.getAbsolutePath());
                androidx.media3.transformer.ProgressHolder avance = new androidx.media3.transformer.ProgressHolder();
                hilo.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        if (terminado[0]) return;
                        if (t[0].getProgress(avance) == androidx.media3.transformer.Transformer.PROGRESS_STATE_AVAILABLE) {
                            JSObject d = new JSObject();
                            d.put("porcentaje", avance.progress);
                            notifyListeners("progresoGuardado", d);
                        }
                        hilo.postDelayed(this, 400);
                    }
                }, 400);
            } catch (Exception e) {
                salida.delete();
                if (midiendo) medir(MedicionExport.linea("guardado_fin",
                    "id", idMedicion, "resultado", "error", "msTransformer", null, "msCopia", null,
                    "msGuardado", MedicionExport.msDesde(nanoInicio), "bytes_salida", null, "cuadros", null,
                    "bitrate_salida_bps", null, "error", e.getMessage()));
                // C10, 01-12-2026: el registro con los tramos y lo que sacó tramosConAudio, sin el guion.
                // -18-12-2026- Con el número de intento. Antes: registrarErrorAlGuardar(e, tramosOriginales, sacoAudio);
                registrarErrorAlGuardar(e, tramosOriginales, sacoAudio, este.numero);
                // C10, 01-12-2026: el código «exportacion» hace que el aviso use galeriaDetalleExportacion.
                // Antes: call.reject("No se pudieron poner los subtítulos: " + e.getMessage(), e);
                call.reject("No se pudieron poner los subtítulos: " + e.getMessage(), "exportacion", e);
            }
        };
        hilo.post(intentar[0]);
    }

    // ===================================================================================
    // LAS MEDICIONES DE EXPORTACIÓN -tarea 87, paso 0, 03-10-2026-. Solo para el panel de
    // mediciones de la APK de prueba -PanelMediciones.tsx-. Nada de esto cambia lo que hace la
    // app: escribe al logcat -etiqueta SigoExport, formato de MedicionExport.java- y mide.
    // ===================================================================================

    // Escribe la línea al logcat y se la manda al panel. Solo si la app es depurable.
    private void medir(String linea) {
        if (!MedicionExport.activa(getContext())) return;
        android.util.Log.i(MedicionExport.ETIQUETA, linea);
        JSObject d = new JSObject();
        d.put("linea", linea);
        notifyListeners("medicion", d);
    }

    // C10, 01-12-2026: una línea SigoGuardar en el onError y en el catch de exportarToma.
    // Lleva e.errorCode -si es ExportException-, el mensaje, los tramos y lo que sacó
    // tramosConAudio. Nada del guion.
    // -18-12-2026- Con el número de intento al final -intento=1, 2 o 3-, para leer en Test Lab cuál falló.
    // Antes: private static void registrarErrorAlGuardar(Exception e, long[][] tramosMs, long[][] saco) {
    private static void registrarErrorAlGuardar(Exception e, long[][] tramosMs, long[][] saco, int intento) {
        String codigo = "-";
        if (e instanceof androidx.media3.transformer.ExportException) {
            codigo = String.valueOf(((androidx.media3.transformer.ExportException) e).errorCode);
        }
        Log.w("SigoGuardar", "errorCode=" + codigo
            + " mensaje=" + e.getMessage()
            + " tramos=" + (tramosMs == null ? "" : ExportadorDeTomas.tramosTexto(tramosMs))
            // Antes: + " saco=" + (saco == null || saco.length == 0 ? "" : ExportadorDeTomas.tramosTexto(saco)));
            + " saco=" + (saco == null || saco.length == 0 ? "" : ExportadorDeTomas.tramosTexto(saco))
            + " intento=" + intento);
    }

    // C10, 01-12-2026: duración y cuadro de la pista de audio, para tramosConAudio.
    // KEY_DURATION viene en microsegundos; se pasa a milisegundos. cuadroAudioMs =
    // 1024 * 1000 / KEY_SAMPLE_RATE, redondeado hacia arriba. Sin pista de audio, o si
    // MediaExtractor falla, 0 y 0: tramosConAudio deja los tramos tal cual.
    private static long[] duracionYCuadroAudioMs(File f) {
        MediaExtractor ex = new MediaExtractor();
        try {
            ex.setDataSource(f.getAbsolutePath());
            for (int i = 0; i < ex.getTrackCount(); i++) {
                MediaFormat fmt = ex.getTrackFormat(i);
                String mime = fmt.getString(MediaFormat.KEY_MIME);
                if (mime == null || !mime.startsWith("audio/")) continue;
                long finAudioMs = 0;
                if (fmt.containsKey(MediaFormat.KEY_DURATION)) {
                    finAudioMs = fmt.getLong(MediaFormat.KEY_DURATION) / 1000;
                }
                long cuadroAudioMs = 0;
                if (fmt.containsKey(MediaFormat.KEY_SAMPLE_RATE)) {
                    int hz = fmt.getInteger(MediaFormat.KEY_SAMPLE_RATE);
                    if (hz > 0) cuadroAudioMs = (1024L * 1000 + hz - 1) / hz;
                }
                return new long[] { finAudioMs, cuadroAudioMs };
            }
            return new long[] { 0, 0 };
        } catch (Exception e) {
            Log.w("SigoGuardar", "no se pudo leer la pista de audio: " + e.getMessage());
            return new long[] { 0, 0 };
        } finally {
            ex.release();
        }
    }

    // [rotación en grados, duración en ms] del archivo; 0 si no se leen.
    private static int[] rotacionYDuracion(File f) {
        int[] r = { 0, 0 };
        MediaMetadataRetriever mmr = new MediaMetadataRetriever();
        try {
            mmr.setDataSource(f.getAbsolutePath());
            String rot = mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION);
            if (rot != null) r[0] = Integer.parseInt(rot);
            String dur = mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION);
            if (dur != null) r[1] = (int) Math.min(Integer.MAX_VALUE, Long.parseLong(dur));
        } catch (Exception ignorada) {
        } finally {
            try { mmr.release(); } catch (Exception ignorada) {}
        }
        return r;
    }

    // -18-12-2026- Ancho y alto del video tal como está en el archivo, sin girar -la rotación va
    // aparte, en rotacionYDuracion-. Para el tamaño del intento 3 del guardado: ver
    // ReintentoDeGuardado.tamanoDeSalida. { 0, 0 } si MediaMetadataRetriever no los da.
    private static int[] anchoYAltoDelArchivo(File f) {
        int[] r = { 0, 0 };
        MediaMetadataRetriever mmr = new MediaMetadataRetriever();
        try {
            mmr.setDataSource(f.getAbsolutePath());
            r[0] = entero(mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH));
            r[1] = entero(mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT));
        } catch (Exception ignorada) {
        } finally {
            try { mmr.release(); } catch (Exception ignorada) {}
        }
        return r;
    }

    private static int entero(String v) {
        if (v == null) return 0;
        try { return Integer.parseInt(v.trim()); } catch (NumberFormatException e) { return 0; }
    }

    // LA FORMA REAL DEL ARCHIVO -P0-2-. Lo que analizarVideo no da: ancho y alto codificados,
    // rotación, fps, bitrate, y los datos del audio. No cambia analizarVideo -eso es la parte C-.
    // La línea evento=forma la arma la app, porque la calidad de la toma solo la sabe el índice.
    @PluginMethod
    public void medirToma(PluginCall call) {
        String ruta = call.getString("ruta");
        if (ruta == null) { call.reject("ruta requerida"); return; }
        File f = archivoDe(ruta);
        new Thread(() -> {
            JSObject ret = new JSObject();
            ret.put("existe", f.exists());
            ret.put("bytes", f.exists() ? f.length() : 0);
            ret.put("duracionMs", 0);
            ret.put("anchoPx", 0);
            ret.put("altoPx", 0);
            ret.put("rotacion", 0);
            ret.put("fps", 0);
            ret.put("bitrateBps", 0);
            ret.put("mimeVideo", "");
            ret.put("mimeAudio", "");
            ret.put("audioHz", 0);
            ret.put("audioCanales", 0);
            if (!f.exists()) { call.resolve(ret); return; }
            long duracionMs = 0;
            int cuadros = 0;
            MediaMetadataRetriever mmr = new MediaMetadataRetriever();
            try {
                mmr.setDataSource(f.getAbsolutePath());
                duracionMs = entero(mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION));
                ret.put("duracionMs", duracionMs);
                ret.put("anchoPx", entero(mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)));
                ret.put("altoPx", entero(mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)));
                ret.put("rotacion", entero(mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION)));
                ret.put("bitrateBps", entero(mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_BITRATE)));
                cuadros = entero(mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_FRAME_COUNT));
            } catch (Exception ignorada) {
            } finally {
                try { mmr.release(); } catch (Exception ignorada) {}
            }
            double fps = 0;
            MediaExtractor ex = new MediaExtractor();
            try {
                ex.setDataSource(f.getAbsolutePath());
                for (int i = 0; i < ex.getTrackCount(); i++) {
                    MediaFormat fmt = ex.getTrackFormat(i);
                    String mime = fmt.getString(MediaFormat.KEY_MIME);
                    if (mime == null) continue;
                    if (mime.startsWith("video/")) {
                        ret.put("mimeVideo", mime);
                        if (fmt.containsKey(MediaFormat.KEY_FRAME_RATE)) {
                            try { fps = fmt.getInteger(MediaFormat.KEY_FRAME_RATE); }
                            catch (Exception e) {
                                try { fps = fmt.getFloat(MediaFormat.KEY_FRAME_RATE); } catch (Exception ignorada) {}
                            }
                        }
                    } else if (mime.startsWith("audio/")) {
                        ret.put("mimeAudio", mime);
                        if (fmt.containsKey(MediaFormat.KEY_SAMPLE_RATE)) ret.put("audioHz", fmt.getInteger(MediaFormat.KEY_SAMPLE_RATE));
                        if (fmt.containsKey(MediaFormat.KEY_CHANNEL_COUNT)) ret.put("audioCanales", fmt.getInteger(MediaFormat.KEY_CHANNEL_COUNT));
                    }
                }
            } catch (Exception ignorada) {
            } finally {
                ex.release();
            }
            // Sin KEY_FRAME_RATE en el archivo: cuadros entre duración.
            if (fps <= 0 && cuadros > 0 && duracionMs > 0) fps = cuadros * 1000.0 / duracionMs;
            ret.put("fps", Math.round(fps * 100) / 100.0);
            call.resolve(ret);
        }).start();
    }

    // Una línea armada por la app -lib/medicionesExport.ts- al logcat.
    @PluginMethod
    public void anotarMedicion(PluginCall call) {
        String linea = call.getString("linea");
        JSObject ret = new JSObject();
        boolean escrita = linea != null && !linea.isEmpty() && MedicionExport.activa(getContext());
        if (escrita) android.util.Log.i(MedicionExport.ETIQUETA, linea);
        ret.put("escrita", escrita);
        call.resolve(ret);
    }

    @PluginMethod
    public void equipoMedicion(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("modelo", android.os.Build.MODEL);
        ret.put("android", android.os.Build.VERSION.RELEASE);
        String version = "";
        try {
            version = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0).versionName;
        } catch (Exception ignorada) {}
        ret.put("app", version == null ? "" : version);
        ret.put("depurable", MedicionExport.activa(getContext()));
        call.resolve(ret);
    }

    // BORRAR LAS COPIAS DE MEDICIÓN -decidido el 03-10-. Solo las uris que el panel anotó al medir,
    // y solo de la galería -content://media/-. Si Android no deja borrar una -la app se reinstaló y
    // ya no es dueña-, va en fallidas y el panel la deja en su lista.
    @PluginMethod
    public void borrarCopiasDeMedicion(PluginCall call) {
        JSArray uris = call.getArray("uris");
        if (uris == null) { call.reject("uris requeridas"); return; }
        new Thread(() -> {
            JSArray borradas = new JSArray();
            JSArray fallidas = new JSArray();
            android.content.ContentResolver resolver = getContext().getContentResolver();
            for (int i = 0; i < uris.length(); i++) {
                String u = uris.optString(i, "");
                if (u == null || !u.startsWith("content://media/")) { fallidas.put(u); continue; }
                try {
                    android.net.Uri uri = android.net.Uri.parse(u);
                    if (!existeEnGaleria(uri) || resolver.delete(uri, null, null) > 0) borradas.put(u);
                    else fallidas.put(u);
                } catch (Exception e) {
                    fallidas.put(u);
                }
            }
            JSObject ret = new JSObject();
            ret.put("borradas", borradas);
            ret.put("fallidas", fallidas);
            call.resolve(ret);
        }).start();
    }

    // Si la copia de una toma sigue en la galeria. Javier, 24-09-2026: "si no
    // encuentra un video porque se elimino, solo no aparece".
    private boolean existeEnGaleria(android.net.Uri uri) {
        try (android.database.Cursor c = getContext().getContentResolver().query(uri, new String[] { android.provider.MediaStore.MediaColumns._ID }, null, null, null)) {
            return c != null && c.moveToFirst();
        } catch (Exception e) {
            return false;
        }
    }

    @PluginMethod
    public void existeEnGaleria(PluginCall call) {
        String uriTexto = call.getString("uri");
        JSObject ret = new JSObject();
        ret.put("existe", uriTexto != null && !uriTexto.isEmpty() && existeEnGaleria(android.net.Uri.parse(uriTexto)));
        call.resolve(ret);
    }

    // COMPARTIR LA TOMA GUARDADA -24-09-2026-. Una toma que ya esta en la galeria
    // no ofrece Guardar ni Subtitulos: ofrece Compartir -Javier: "debemos tender a
    // lo simple"-. Se comparte la copia de la galeria, la que se guardo con su
    // estilo de subtitulos, por el menu de Android. Sin biblioteca nueva: es un
    // Intent. Si esa copia ya no existe -la borraron desde la galeria-, se avisa
    // con "no existe" y la toma vuelve a ofrecer Guardar.
    @PluginMethod
    public void compartir(PluginCall call) {
        String uriTexto = call.getString("uri");
        if (uriTexto == null || uriTexto.isEmpty()) {
            call.reject("uri requerida");
            return;
        }
        android.net.Uri uri = android.net.Uri.parse(uriTexto);
        if (!existeEnGaleria(uri)) {
            call.reject("no existe");
            return;
        }
        android.content.Intent envio = new android.content.Intent(android.content.Intent.ACTION_SEND);
        envio.setType("video/mp4");
        envio.putExtra(android.content.Intent.EXTRA_STREAM, uri);
        envio.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
        android.content.Intent menu = android.content.Intent.createChooser(envio, null);
        menu.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
        getActivity().startActivity(menu);
        call.resolve();
    }

    // COMPARTIR SIGO -proxima-version, 2026-11-07-. El menú de compartir de Android con un texto que trae el
    // enlace a la ficha de Play, desde Acerca de Sigo. Igual que compartir con el video, pero text/plain y
    // EXTRA_TEXT: sin bibliotecas nuevas.
    @PluginMethod
    public void compartirTexto(PluginCall call) {
        String texto = call.getString("texto");
        if (texto == null || texto.isEmpty()) {
            call.reject("texto requerido");
            return;
        }
        android.content.Intent envio = new android.content.Intent(android.content.Intent.ACTION_SEND);
        envio.setType("text/plain");
        envio.putExtra(android.content.Intent.EXTRA_TEXT, texto);
        android.content.Intent menu = android.content.Intent.createChooser(envio, null);
        getActivity().startActivity(menu);
        call.resolve();
    }

    // LA URI QUE OTRA APLICACION PUEDE LEER -tomas-grandes, 15-10-2026-. Una toma guardada ya es una
    // content:// de la galeria y va tal cual, como en compartir. Una sin guardar es un archivo privado en
    // files/grabaciones: va por el FileProvider del manifiesto -${applicationId}.fileprovider,
    // res/xml/file_paths.xml, "grabaciones"-; el permiso de lectura lo da el Intent con
    // FLAG_GRANT_READ_URI_PERMISSION. La ruta se lee con archivoDe, el mismo lugar de siempre.
    private android.net.Uri uriParaOtraApp(String ruta) {
        String r = ruta.trim();
        if (r.startsWith("content:")) return android.net.Uri.parse(r);
        return androidx.core.content.FileProvider.getUriForFile(
            getContext(), getContext().getPackageName() + ".fileprovider", archivoDe(r));
    }

    // LA DIRECCIÓN DE UNA TOMA EN EL SERVIDOR LOCAL -visor-servidor, 17-10-2026-.
    // Anota la toma y devuelve una dirección con identificador opaco. La ruta no va en la
    // dirección. Si el servidor no arranca, rechaza.
    @PluginMethod
    public void direccionDeToma(PluginCall call) {
        String ruta = call.getString("ruta");
        if (ruta == null || ruta.isEmpty()) {
            call.reject("ruta requerida");
            return;
        }
        try {
            ServidorLocal s = ServidorLocal.obtener(getContext());
            JSObject ret = new JSObject();
            ret.put("url", s.anotar(ruta));
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("servidor: " + e.getMessage());
        }
    }

    // Antes -tomas-grandes-: abrirConReproductor, ACTION_VIEW para tomas de más de 2^31.
    // El visor ya no lo usa: todas las tomas van por el servidor local.

    // LAS TOMAS DE MAS DE 2.147.483.647 BYTES SE VEN CON EL REPRODUCTOR DEL SISTEMA -tomas-grandes,
    // 15-10-2026-. Medido en el Redmi con una toma de 5,29 GB: ClienteWebDeTomas contesta bien los rangos
    // -206, el tamaño real-, pero el reproductor de la WebView falla al leer desde el primer byte pasado
    // 2^31 -PIPELINE_ERROR_READ en ffmpeg_demuxer-. Es un limite de la WebView; la galeria la reproduce.
    // ACTION_VIEW de lectura, SIN createChooser: Android abre el reproductor que la persona usa -o le
    // pregunta, como siempre-. No es compartir: compartir es ACTION_SEND con menu. De compartir se toma
    // solo como pasa la uri y el permiso. Si no hay ninguna aplicacion que abra video, se rechaza con
    // "sin aplicacion" -el visor lo avisa-; cualquier otro problema, con su mensaje.
    @PluginMethod
    public void abrirConReproductor(PluginCall call) {
        String ruta = call.getString("ruta");
        if (ruta == null || ruta.isEmpty()) {
            call.reject("ruta requerida");
            return;
        }
        android.net.Uri uri;
        try {
            uri = uriParaOtraApp(ruta);
        } catch (Exception e) {
            call.reject("sin uri: " + e.getMessage());
            return;
        }
        android.content.Intent ver = new android.content.Intent(android.content.Intent.ACTION_VIEW);
        ver.setDataAndType(uri, "video/mp4");
        ver.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try {
            getActivity().startActivity(ver);
        } catch (android.content.ActivityNotFoundException e) {
            call.reject("sin aplicacion");
            return;
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
            return;
        }
        call.resolve();
    }

    // SIN FILTRO DE EDAD, a proposito. Quien decide cual es el archivo de
    // una toma es emparejarMp4PorTiempo, contra la ventana del sidecar, y
    // eso es preciso: el nombre que pone Capgo lleva la marca de arranque
    // y cae unos 100 ms despues de creado.
    //
    // Habia un tope de 30 minutos y dejaba fuera la toma de hace 40, que es
    // JUSTO el caso para el que existe la recuperacion: alguien que vuelve a
    // abrir la aplicacion despues, o al otro dia. Medido el 21 de septiembre
    // de 2026: archivo de las 13:15, aplicacion abierta a las 13:55, y la
    // tarjeta quedaba en cero bytes con 47 MB de video al lado.
    //
    // El tope de profundidad 3 se queda: eso es para no barrer todo el
    // almacenamiento del telefono.
    private void recogerMp4(File dir, JSArray arr, int profundidad) {
        if (dir == null || !dir.isDirectory() || profundidad > 3) return;
        File[] hijos = dir.listFiles();
        if (hijos == null) return;
        for (File f : hijos) {
            if (f.isDirectory()) recogerMp4(f, arr, profundidad + 1);
            else {
                String n = f.getName().toLowerCase();
                if (n.endsWith(".mp4") || n.endsWith(".mp4.part")) {
                    arr.put(f.getAbsolutePath());
                }
            }
        }
    }

    @PluginMethod
    public void fijarBrillo(PluginCall call) {
        Double valor = call.getDouble("valor", -1.0);
        getActivity().runOnUiThread(() -> {
            try {
                Window w = getActivity().getWindow();
                WindowManager.LayoutParams lp = w.getAttributes();
                lp.screenBrightness = valor == null ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE : valor.floatValue();
                w.setAttributes(lp);
                JSObject ret = new JSObject();
                ret.put("ok", true);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Error al fijar brillo: " + e.getMessage(), e);
            }
        });
    }

    // El brillo del sistema, de 0 a 1, para que la barra de brillo del
    // cajon de la toma parta de donde esta la pantalla. Leer este ajuste no
    // pide permiso; escribirlo si, y por eso el brillo de la toma se pone en
    // la ventana -fijarBrillo- y no en el sistema. 24-09-2026.
    @PluginMethod
    public void leerBrillo(PluginCall call) {
        try {
            int v = android.provider.Settings.System.getInt(
                getContext().getContentResolver(),
                android.provider.Settings.System.SCREEN_BRIGHTNESS,
                128
            );
            JSObject ret = new JSObject();
            ret.put("valor", Math.min(1.0, v / 255.0));
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Error al leer brillo: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void restaurarBrillo(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                Window w = getActivity().getWindow();
                WindowManager.LayoutParams lp = w.getAttributes();
                lp.screenBrightness = WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
                w.setAttributes(lp);
                JSObject ret = new JSObject();
                ret.put("ok", true);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Error al restaurar brillo: " + e.getMessage(), e);
            }
        });
    }

    // LA ORIENTACIÓN DE LA TOMA -tarea 91, 04-10-2026-. Mientras dura una toma -de Empezar a Parar, en
    // Leer y en Grabar- la pantalla se queda en la orientación que tenía al empezar, como la cámara del
    // teléfono. La web lo pide desde un solo lugar -src/lib/orientacionToma.ts-. Va en este plugin
    // porque es el de la toma y ya maneja la ventana de la actividad -fijarBrillo-: sin plugin nuevo.
    // El mapeo de la rotación está en OrientacionDeToma, con su prueba JVM.
    private static final String ETIQUETA_ORIENTACION = "SigoOrientacion";
    // La que pedía la actividad antes de fijar -la del manifiesto, UNSPECIFIED-; null si no hay nada fijado.
    private Integer orientacionAntesDeLaToma = null;
    // La que se fijó al empezar: al volver de segundo plano con la toma andando se fija la misma.
    private Integer orientacionDeLaToma = null;

    private Display pantallaDe(Activity a) {
        if (android.os.Build.VERSION.SDK_INT >= 30) return a.getDisplay();
        return a.getWindowManager().getDefaultDisplay();
    }

    @PluginMethod
    public void fijarOrientacion(PluginCall call) {
        boolean repetir = Boolean.TRUE.equals(call.getBoolean("repetir", false));
        Activity a = getActivity();
        a.runOnUiThread(() -> {
            try {
                Display d = pantallaDe(a);
                int rotacion = d != null ? d.getRotation() : 0;
                boolean ahoraVertical = a.getResources().getConfiguration().orientation == Configuration.ORIENTATION_PORTRAIT;
                boolean natural = OrientacionDeToma.naturalEsVertical(rotacion, ahoraVertical);
                int calculada = OrientacionDeToma.paraRotacion(rotacion, natural);
                int fijar = repetir && orientacionDeLaToma != null ? orientacionDeLaToma : calculada;
                if (orientacionAntesDeLaToma == null) orientacionAntesDeLaToma = a.getRequestedOrientation();
                orientacionDeLaToma = fijar;
                // -tarea 83, parte B, 04-10-2026- En pantallas de 600 dp o más -la tableta- Android 16 ignora
                // esta llamada con targetSdk 36, y se acepta: ahí la toma sigue al girar y cambia el diseño
                // -medidas-implementacion.md:29-. Sin la excepción de compatibilidad. Ver orientacionToma.ts.
                a.setRequestedOrientation(fijar);
                Log.i(ETIQUETA_ORIENTACION, "fijar rotacion=" + OrientacionDeToma.grados(rotacion)
                    + " natural=" + (natural ? "vertical" : "horizontal")
                    + " ahora=" + (ahoraVertical ? "vertical" : "horizontal")
                    + " orientacion=" + OrientacionDeToma.nombre(fijar) + "(" + fijar + ")"
                    + " repetir=" + repetir
                    + " anterior=" + OrientacionDeToma.nombre(orientacionAntesDeLaToma) + "(" + orientacionAntesDeLaToma + ")");
                JSObject ret = new JSObject();
                ret.put("rotacion", OrientacionDeToma.grados(rotacion));
                ret.put("orientacion", OrientacionDeToma.nombre(fijar));
                ret.put("valor", fijar);
                ret.put("anterior", OrientacionDeToma.nombre(orientacionAntesDeLaToma));
                ret.put("natural", natural ? "vertical" : "horizontal");
                call.resolve(ret);
            } catch (Exception e) {
                Log.w(ETIQUETA_ORIENTACION, "no se pudo fijar: " + e.getMessage());
                call.reject("Error al fijar la orientación: " + e.getMessage(), e);
            }
        });
    }

    @PluginMethod
    public void soltarOrientacion(PluginCall call) {
        // olvidar=false al ir a segundo plano: se suelta, pero la toma sigue y al volver se fija la misma.
        boolean olvidar = !Boolean.FALSE.equals(call.getBoolean("olvidar", true));
        Activity a = getActivity();
        a.runOnUiThread(() -> {
            try {
                int volver = orientacionAntesDeLaToma != null ? orientacionAntesDeLaToma : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
                a.setRequestedOrientation(volver);
                orientacionAntesDeLaToma = null;
                if (olvidar) orientacionDeLaToma = null;
                Display d = pantallaDe(a);
                int rotacion = d != null ? d.getRotation() : 0;
                Log.i(ETIQUETA_ORIENTACION, "soltar orientacion=" + OrientacionDeToma.nombre(volver) + "(" + volver + ")"
                    + " rotacion=" + OrientacionDeToma.grados(rotacion) + " olvidar=" + olvidar);
                JSObject ret = new JSObject();
                ret.put("orientacion", OrientacionDeToma.nombre(volver));
                ret.put("rotacion", OrientacionDeToma.grados(rotacion));
                call.resolve(ret);
            } catch (Exception e) {
                Log.w(ETIQUETA_ORIENTACION, "no se pudo soltar: " + e.getMessage());
                call.reject("Error al soltar la orientación: " + e.getMessage(), e);
            }
        });
    }

    // LA CÁMARA O EL MICRÓFONO SE PIERDEN EN PLENA TOMA -tarea 83, parte B, LS-M2, 04-10-2026-. Con la
    // toma de Grabar andando, la web pide vigilar -src/lib/recursosToma.ts- y este plugin mira las dos
    // señales que explica PerdidaDeRecursos: la vista previa que deja de transmitir con la actividad al
    // frente, y la grabación propia que el sistema silencia. Si una dice que se perdió, avisa UNA vez con
    // el evento recursoPerdido -{ recurso: 'camara' | 'microfono', motivo }- y la web corta la toma como
    // al pasar a segundo plano. soltarRecursos deja de mirar. Sin dependencias nuevas: camera-view ya está
    // en build.gradle y AudioManager es del sistema.
    private static final String ETIQUETA_RECURSOS = "SigoRecursos";
    private boolean vigilandoRecursos = false;
    private boolean recursoPerdidoAvisado = false;
    private boolean actividadAlFrente = true;
    private boolean vistaPreviaTransmitia = false;
    private PreviewView vistaPreviaVigilada = null;
    private androidx.lifecycle.Observer<PreviewView.StreamState> observadorVistaPrevia = null;
    private android.media.AudioManager.AudioRecordingCallback observadorGrabacion = null;

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        actividadAlFrente = false;
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        actividadAlFrente = true;
    }

    private void avisarRecursoPerdido(String recurso, String motivo) {
        if (recursoPerdidoAvisado) return;
        recursoPerdidoAvisado = true;
        Log.i(ETIQUETA_RECURSOS, "perdido recurso=" + recurso + " motivo=" + motivo);
        JSObject d = new JSObject();
        d.put("recurso", recurso);
        d.put("motivo", motivo);
        notifyListeners("recursoPerdido", d);
    }

    private void dejarDeVigilarRecursos() {
        vigilandoRecursos = false;
        if (vistaPreviaVigilada != null && observadorVistaPrevia != null) {
            vistaPreviaVigilada.getPreviewStreamState().removeObserver(observadorVistaPrevia);
        }
        vistaPreviaVigilada = null;
        observadorVistaPrevia = null;
        if (observadorGrabacion != null) {
            try {
                android.media.AudioManager am = (android.media.AudioManager) getContext().getSystemService(android.content.Context.AUDIO_SERVICE);
                if (am != null) am.unregisterAudioRecordingCallback(observadorGrabacion);
            } catch (Exception e) {
                Log.w(ETIQUETA_RECURSOS, "no se pudo quitar el observador del micrófono: " + e.getMessage());
            }
        }
        observadorGrabacion = null;
    }

    @PluginMethod
    public void vigilarRecursos(PluginCall call) {
        boolean camara = Boolean.TRUE.equals(call.getBoolean("camara", false));
        Activity a = getActivity();
        if (a == null) {
            call.reject("Sin actividad para vigilar la cámara y el micrófono");
            return;
        }
        a.runOnUiThread(() -> {
            try {
                dejarDeVigilarRecursos();
                vigilandoRecursos = true;
                recursoPerdidoAvisado = false;
                boolean camaraVigilada = false;
                if (camara) {
                    PreviewView pv = buscarPreviewView(a.findViewById(android.R.id.content));
                    if (pv != null) {
                        vistaPreviaVigilada = pv;
                        vistaPreviaTransmitia = pv.getPreviewStreamState().getValue() == PreviewView.StreamState.STREAMING;
                        observadorVistaPrevia = (estado) -> {
                            boolean ahora = estado == PreviewView.StreamState.STREAMING;
                            if (PerdidaDeRecursos.camaraPerdida(vigilandoRecursos, vistaPreviaTransmitia, ahora, actividadAlFrente)) {
                                avisarRecursoPerdido("camara", "vista-previa-detenida");
                            }
                            vistaPreviaTransmitia = ahora;
                        };
                        pv.getPreviewStreamState().observeForever(observadorVistaPrevia);
                        camaraVigilada = true;
                    }
                }
                boolean microfonoVigilado = false;
                android.media.AudioManager am = (android.media.AudioManager) getContext().getSystemService(android.content.Context.AUDIO_SERVICE);
                if (am != null) {
                    observadorGrabacion = new android.media.AudioManager.AudioRecordingCallback() {
                        @Override
                        public void onRecordingConfigChanged(java.util.List<android.media.AudioRecordingConfiguration> configs) {
                            java.util.List<Boolean> silenciadas = new java.util.ArrayList<>();
                            if (configs != null) for (android.media.AudioRecordingConfiguration c : configs) silenciadas.add(c.isClientSilenced());
                            if (PerdidaDeRecursos.microfonoPerdido(vigilandoRecursos, silenciadas)) {
                                avisarRecursoPerdido("microfono", "silenciado-por-el-sistema");
                            }
                        }
                    };
                    am.registerAudioRecordingCallback(observadorGrabacion, new android.os.Handler(android.os.Looper.getMainLooper()));
                    microfonoVigilado = true;
                }
                Log.i(ETIQUETA_RECURSOS, "vigilar camara=" + camaraVigilada + " microfono=" + microfonoVigilado);
                JSObject r = new JSObject();
                r.put("camara", camaraVigilada);
                r.put("microfono", microfonoVigilado);
                call.resolve(r);
            } catch (Exception e) {
                call.reject("Error al vigilar la cámara y el micrófono: " + e.getMessage(), e);
            }
        });
    }

    @PluginMethod
    public void soltarRecursos(PluginCall call) {
        Activity a = getActivity();
        if (a == null) {
            call.resolve();
            return;
        }
        a.runOnUiThread(() -> {
            dejarDeVigilarRecursos();
            Log.i(ETIQUETA_RECURSOS, "soltar");
            call.resolve();
        });
    }
}
