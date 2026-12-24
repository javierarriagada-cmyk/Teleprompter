package com.sigoteleprompter.app;

import com.google.common.collect.ImmutableList;

// LOS EFECTOS DE VIDEO DE UNA RECETA -tarea 87, parte B, 04-10-2026-. ORDEN FIJO:
// [filtros -plan 3, vacío aquí-] -> [OverlayEffect(CapaDeSubtitulos)]. Sin recorte: no hay fase B.
// -tarea 96, 05-10-2026- El filtro ya va: [MatrizDeColor] -> [OverlayEffect(CapaDeSubtitulos)].
// -orden 2, punto 7, 26-10-2026- La marca va encima de todo, después de los subtítulos:
// [MatrizDeColor?] -> [OverlayEffect(subtitulos?)] -> [OverlayEffect(CapaDeMarca?)].
// Antes, hasta el 30-10-2026: dos OverlayEffect. Ahora un solo OverlayEffect recibe
// subtítulos y marca, en ese orden. La marca sigue encima y el filtro se aplica antes.
// Lo usa CamaraNativaPlugin.exportarToma.
@androidx.annotation.OptIn(markerClass = androidx.media3.common.util.UnstableApi.class)
final class ExportadorDeTomas {
    private ExportadorDeTomas() {}

    // La capa de la receta. null si la receta es copia: no hay nada que dibujar. El subtítulo va a
    // 1/6 del alto -UbicacionSubtitulos.MARGEN_ABAJO-; antes la receta traía su margen.
    static CapaDeSubtitulos capaDe(RecetaExportacion receta, int rotacion) throws Exception {
        if (receta.esCopia() || "no".equals(receta.estilo) || receta.cantidadSubtitulos == 0) return null;
        return new CapaDeSubtitulos(receta.subtitulosJson, receta.estilo, rotacion);
    }

    // LA TOMA CON PAUSAS -tarea 88, 04-10-2026, docs/tarea88.txt, 5.4-. Un MediaItem por tramo que
    // queda, con ClippingConfiguration, en UNA EditedMediaItemSequence; los efectos van a nivel de la
    // Composition. Mismo codificador y mismo avance: lo arma exportarToma igual que el EditedMediaItem
    // de siempre. Sin tramos no se usa: el camino de hoy no cambia.
    //
    // EN QUÉ RELOJ LE LLEGA presentationTimeUs A LA CAPA -leído en Media3 1.9.0, etiqueta 1.9.0 de
    // androidx/media-:
    //   - ExoAssetLoaderVideoRenderer.java:179: cada cuadro sale del decodificador con
    //     presentationTimeUs - streamStartPositionUs, o sea contado desde el comienzo de SU tramo.
    //   - VideoSampleExporter.java:681-688: al cambiar de EditedMediaItem registra el flujo nuevo con
    //     offsetToAddUs = initialTimestampOffsetUs + mediaItemOffsetUs, la suma de lo que duraron los
    //     tramos anteriores -:690-.
    //   - ExternalTextureManager.java:416-418: ese offset se suma al cuadro ANTES de los efectos
    //     -VideoFrameProcessor.java:310-312: "It is added to the frame timestamps before processing"-.
    //   - SingleInputVideoGraph.java:248-252: con una sola secuencia, los efectos de la Composition se
    //     ponen detrás de los del EditedMediaItem en el MISMO procesador, con el mismo offset.
    // Así, con el efecto en la Composition o en cada EditedMediaItem, la capa ve el reloj de la SALIDA.
    // Se elige la Composition: una sola capa con los subtítulos de la receta, que ya vienen en el reloj
    // de la salida -subtitulosConCortes-. Claude lo comprueba con la línea Sigo88 "capa tramo=".
    @androidx.annotation.OptIn(markerClass = androidx.media3.common.util.UnstableApi.class)
    // -orden 2- Antes: composicionConTramos(..., CapaDeSubtitulos capa) sin rotacion -la marca la pide-.
    static androidx.media3.transformer.Composition composicionConTramos(java.io.File origen, RecetaExportacion receta, CapaDeSubtitulos capa, int rotacion) {
        return composicionConTramos(origen, receta, capa, rotacion, null);
    }

    // -18-12-2026- Lo mismo, con el achique del intento 3 del guardado al final de los efectos -ver
    // achiqueDe-. null = los efectos de siempre.
    static androidx.media3.transformer.Composition composicionConTramos(java.io.File origen, RecetaExportacion receta, CapaDeSubtitulos capa, int rotacion, androidx.media3.common.Effect achique) {
        java.util.List<androidx.media3.transformer.EditedMediaItem> items = new java.util.ArrayList<>();
        for (long[] t : receta.tramosMs) {
            androidx.media3.common.MediaItem mi = new androidx.media3.common.MediaItem.Builder()
                .setUri(android.net.Uri.fromFile(origen))
                .setClippingConfiguration(new androidx.media3.common.MediaItem.ClippingConfiguration.Builder()
                    .setStartPositionMs(t[0])
                    .setEndPositionMs(t[1])
                    .build())
                .build();
            items.add(new androidx.media3.transformer.EditedMediaItem.Builder(mi).build());
        }
        androidx.media3.transformer.EditedMediaItemSequence secuencia =
            new androidx.media3.transformer.EditedMediaItemSequence.Builder(items).build();
        return new androidx.media3.transformer.Composition.Builder(secuencia)
            // -18-12-2026- Antes: .setEffects(new androidx.media3.transformer.Effects(ImmutableList.of(), efectosDeVideo(receta, capa, rotacion)))
            .setEffects(new androidx.media3.transformer.Effects(ImmutableList.of(), efectosDeVideo(receta, capa, rotacion, achique)))
            .build();
    }

    // Dónde empieza cada tramo en el reloj de la SALIDA, en microsegundos: para la línea Sigo88 de la
    // capa. Java puro, para JUnit.
    static long[] iniciosEnSalidaUs(long[][] tramosMs) {
        long[] inicios = new long[tramosMs.length];
        long acumulado = 0;
        for (int i = 0; i < tramosMs.length; i++) {
            inicios[i] = acumulado * 1000;
            acumulado += tramosMs[i][1] - tramosMs[i][0];
        }
        return inicios;
    }

    // Los tramos como texto, para el logcat: "0-4200,7800-30000".
    static String tramosTexto(long[][] tramosMs) {
        StringBuilder b = new StringBuilder();
        for (long[] t : tramosMs) {
            if (b.length() > 0) b.append(',');
            b.append(t[0]).append('-').append(t[1]);
        }
        return b.toString();
    }

    // -orden 2- Antes: efectosDeVideo(receta, capa) sin rotacion.
    static ImmutableList<androidx.media3.common.Effect> efectosDeVideo(RecetaExportacion receta, CapaDeSubtitulos capa, int rotacion) {
        return efectosDeVideo(receta, capa, rotacion, null);
    }

    // -18-12-2026- Lo mismo, con el achique del intento 3 del guardado AL FINAL, después de la marca:
    // se achica el cuadro ya compuesto, con filtro, subtítulos y marca. null = los efectos de siempre.
    static ImmutableList<androidx.media3.common.Effect> efectosDeVideo(RecetaExportacion receta, CapaDeSubtitulos capa, int rotacion, androidx.media3.common.Effect achique) {
        ImmutableList.Builder<androidx.media3.common.Effect> efectos = ImmutableList.builder();
        // 1. Filtros -plan 3-: vacío en esta tarea -receta.filtro es siempre null-.
        // -tarea 96, 05-10-2026- Ya no está vacío: el filtro de la receta, ANTES de la capa, para que los
        // subtítulos no se tiñan -en B/N siguen amarillos-. Sin filtro, nada: el camino de hoy.
        // -subtítulos y color, 24-12-2026, parte 3- COLOR CON INTENSIDAD: en el mismo lugar, el cubo de 33 del tono
        // -CuboDeColor, con la matriz, las curvas y la intensidad de la receta- con SingleColorLut de Media3. Antes:
        // if (receta.hayFiltro()) efectos.add(new MatrizDeColor(receta.filtroMatriz));
        if (receta.hayFiltro()) {
            efectos.add(androidx.media3.effect.SingleColorLut.createFromCube(
                CuboDeColor.cubo(receta.filtroMatriz, receta.filtroCurvas, receta.filtroIntensidad)));
        }
        // 2. Capas en una sola pasada gráfica; OverlayEffect conserva su orden FIFO.
        ImmutableList.Builder<androidx.media3.effect.TextureOverlay> capas = ImmutableList.builder();
        // Antes: subtítulos y marca tenían cada uno su OverlayEffect.
        // Antes: if (capa != null) efectos.add(...); // «encima de todo»
        if (capa != null) capas.add(capa);
        // 3. -orden 2, punto 7- Marca de agua, encima de todo, después de los subtítulos.
        if (receta.hayMarca()) capas.add(new CapaDeMarca(rotacion));
        ImmutableList<androidx.media3.effect.TextureOverlay> capasOrdenadas = capas.build();
        if (!capasOrdenadas.isEmpty()) efectos.add(new androidx.media3.effect.OverlayEffect(capasOrdenadas));
        // 4. -18-12-2026- El achique del intento 3, al final de la lista.
        if (achique != null) efectos.add(achique);
        return efectos.build();
    }

    // EL ACHIQUE DEL INTENTO 3 -18-12-2026-. null si el intento no pide lado corto -1 y 2- o si la
    // toma ya es igual o más chica: no se agranda. ancho y alto son los del archivo, sin girar.
    // Media3 gira el cuadro antes de los efectos, así que el achique recibe la toma ya derecha y el
    // tamaño se pide derecho: una toma de pie queda de pie -ReintentoDeGuardado.tamanoDeSalida-.
    // Se pide el tamaño exacto, con los dos lados pares, y no Presentation.createForShortSide(720):
    // esa no redondea a par -divisor 1- y agranda una toma más chica. La diferencia de proporción
    // es de menos de un píxel, por eso LAYOUT_STRETCH_TO_FIT: ni franjas ni recorte.
    // Si no se conoce el tamaño de la toma, createForShortSide, que respeta la orientación igual.
    static androidx.media3.common.Effect achiqueDe(ReintentoDeGuardado.Intento intento, int ancho, int alto, int rotacion) {
        if (intento.ladoCorto <= 0) return null;
        int[] salida = ReintentoDeGuardado.tamanoDeSalida(ancho, alto, rotacion, intento.ladoCorto);
        if (salida == null) return androidx.media3.effect.Presentation.createForShortSide(intento.ladoCorto);
        int[] derecha = ReintentoDeGuardado.tamanoDeSalida(ancho, alto, rotacion, 0);
        if (salida[0] == derecha[0] && salida[1] == derecha[1]) return null;
        return androidx.media3.effect.Presentation.createForWidthAndHeight(
            salida[0], salida[1], androidx.media3.effect.Presentation.LAYOUT_STRETCH_TO_FIT);
    }
}
