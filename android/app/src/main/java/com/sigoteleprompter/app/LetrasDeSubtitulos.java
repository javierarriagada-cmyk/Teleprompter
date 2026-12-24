package com.sigoteleprompter.app;

import android.content.Context;
import android.graphics.Typeface;
import android.util.Log;

// LA LETRA DE LOS SUBTÍTULOS VIAJA DENTRO DE LA APP -encargo «subtítulos y color», 24-12-2026, parte 2-.
// SourceSans3-600.ttf, SourceSans3-800.ttf y NotoSerif-BoldItalic.ttf -licencia OFL, docs/licencias-extra.json- viven
// en public/fuentes: Vite los copia a dist y cap sync los deja en los assets, en public/fuentes. La página los carga
// con @font-face desde los mismos archivos -styles.css-. Así el visor y el archivo guardado usan la MISMA letra en
// todos los teléfonos: antes cada marca ponía la suya, y el moto g86 no usa Roboto.
//
// Se cargan una sola vez. Si un archivo falta -un armado sin cap sync-, se usa la letra del sistema y se dice en el
// registro: el subtítulo sale igual, pero no igual al visor.
final class LetrasDeSubtitulos {
    private LetrasDeSubtitulos() {}

    static final String CARPETA = "public/fuentes/";
    static final String[] ARCHIVOS = { "SourceSans3-600.ttf", "SourceSans3-800.ttf", "NotoSerif-BoldItalic.ttf" };

    private static final Typeface[] letras = new Typeface[3];
    private static boolean preparadas = false;

    static synchronized void preparar(Context contexto) {
        if (preparadas || contexto == null) return;
        for (int i = 0; i < ARCHIVOS.length; i++) {
            try {
                letras[i] = Typeface.createFromAsset(contexto.getAssets(), CARPETA + ARCHIVOS[i]);
            } catch (Exception e) {
                letras[i] = null;
                Log.w("CamaraNativa", "subtítulos: no se pudo cargar " + CARPETA + ARCHIVOS[i] + " -" + e + "-; va la letra del sistema");
            }
        }
        preparadas = true;
    }

    // La letra de una fuente de DibujoSubtitulo -SANS_600, SANS_800, SERIF-.
    static synchronized Typeface de(int fuente) {
        Typeface t = fuente >= 0 && fuente < letras.length ? letras[fuente] : null;
        if (t != null) return t;
        if (!preparadas) Log.w("CamaraNativa", "subtítulos: las letras no se prepararon; va la letra del sistema");
        if (fuente == DibujoSubtitulo.SERIF) return Typeface.create(Typeface.SERIF, Typeface.BOLD_ITALIC);
        return Typeface.create("sans-serif", fuente == DibujoSubtitulo.SANS_800 ? Typeface.BOLD : Typeface.NORMAL);
    }
}
