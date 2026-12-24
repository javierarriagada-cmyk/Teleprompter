package com.sigoteleprompter.app;

import org.json.JSONArray;
import org.json.JSONObject;

// LA RECETA COMÚN DE EXPORTACIÓN -tarea 87, parte B, 04-10-2026-. La arma la app
// -src/lib/recetaExportacion.ts- y llega como JSON a exportarToma. Las reglas de validación son
// las MISMAS de validarReceta en TypeScript: si se cambia una, se cambia la otra.
//
// La lectura va en dos partes para que JUnit la pruebe sin dependencias nuevas: en las pruebas
// locales de Android, org.json es un esqueleto que lanza "Method ... not mocked". desdeJson es
// delgada -solo saca los valores del JSONObject- y desdeValores, en Java puro, valida y decide.
//
// -04-10-2026, Javier simplifica la 87- La receta ya no trae margenAbajo -0,125 en "Normal", 0,35 en
// "Para redes"-: el subtítulo va siempre a 1/6, UbicacionSubtitulos.MARGEN_ABAJO. Si un JSON viejo
// lo trae, se ignora.
final class RecetaExportacion {
    final String estilo;
    // La lista de subtítulos como JSON, tal como la lee CapaDeSubtitulos. "[]" si no lleva.
    final String subtitulosJson;
    final int cantidadSubtitulos;
    // Plan 2: null = la toma entera. Aquí siempre null.
    final long[][] tramosMs;
    // -tarea 96, 05-10-2026- EL FILTRO -plan 3, fase 1-: null = Natural, sin filtro. Si viene, el tono
    // -solo para el registro Sigo96: el nativo no conoce los nombres- y los 16 números de RgbMatrix, por
    // columnas, que arma la app -lib/filtros.ts, matrizParaMedia3-. Los aplica MatrizDeColor.
    // Antes: "Plan 3: aquí siempre null. Su forma la define el plan 3." y final Object filtro = null.
    final String filtroTono;
    // -subtítulos y color, 24-12-2026, parte 3- COLOR CON INTENSIDAD: filtroMatriz ya no son los 16 números de RgbMatrix
    // sino la matriz de 3 filas de 4 de tonos.json; vienen además las tres curvas de 33 puntos y la intensidad de 0 a
    // 1. CuboDeColor arma con eso el cubo que aplica SingleColorLut -ExportadorDeTomas-.
    final float[] filtroMatriz;
    final float[][] filtroCurvas;
    final float filtroIntensidad;
    // -orden 2, punto 7, 26-10-2026- Marca de agua. Con marca NUNCA es copia.
    final boolean marca;

    // -parte 3- Con las curvas y la intensidad. Antes: (..., String filtroTono, float[] filtroMatriz, boolean marca)
    private RecetaExportacion(String estilo, String subtitulosJson, int cantidad, long[][] tramosMs,
                              String filtroTono, float[] filtroMatriz, float[][] filtroCurvas, float filtroIntensidad, boolean marca) {
        this.estilo = estilo;
        this.subtitulosJson = subtitulosJson;
        this.cantidadSubtitulos = cantidad;
        this.tramosMs = tramosMs;
        this.filtroTono = filtroTono;
        this.filtroMatriz = filtroMatriz;
        this.filtroCurvas = filtroCurvas;
        this.filtroIntensidad = filtroIntensidad;
        this.marca = marca;
    }

    boolean hayFiltro() {
        return filtroMatriz != null;
    }

    boolean hayMarca() {
        return marca;
    }

    static RecetaExportacion desdeJson(String json) throws Exception {
        JSONObject o = new JSONObject(json);
        int version = o.optInt("version", 0);
        String estilo = o.optString("estilo", "");
        JSONArray subs = o.optJSONArray("subtitulos");
        long[][] tramos = null;
        if (o.has("tramos") && !o.isNull("tramos")) {
            JSONArray ts = o.getJSONArray("tramos");
            tramos = new long[ts.length()][];
            for (int i = 0; i < ts.length(); i++) {
                JSONObject t = ts.getJSONObject(i);
                tramos[i] = new long[] { t.getLong("desdeMs"), t.getLong("hastaMs") };
            }
        }
        // -tarea 96- El filtro: el tono y la matriz tal como vienen. Lo que falte o no sea número llega
        // como null o NaN y lo rechaza desdeValores, con el mismo motivo que validarReceta.
        // Antes: boolean hayFiltro = o.has("filtro") && !o.isNull("filtro"), y se rechazaba entero.
        boolean hayFiltro = o.has("filtro") && !o.isNull("filtro");
        String filtroTono = null;
        float[] filtroMatriz = null;
        // -parte 3- Las curvas y la intensidad: lo que falte llega como null o NaN y lo rechaza desdeValores.
        float[][] filtroCurvas = null;
        float filtroIntensidad = Float.NaN;
        if (hayFiltro) {
            JSONObject f = o.optJSONObject("filtro");
            if (f == null) throw new IllegalArgumentException("filtro no es un objeto");
            filtroTono = f.isNull("tono") ? null : f.optString("tono", null);
            JSONArray m = f.optJSONArray("matriz");
            if (m != null) {
                filtroMatriz = new float[m.length()];
                for (int i = 0; i < m.length(); i++) filtroMatriz[i] = (float) m.optDouble(i, Double.NaN);
            }
            // Un filtro sin matriz no es "sin filtro": se rechaza.
            if (filtroMatriz == null) filtroMatriz = new float[0];
            JSONArray cs = f.optJSONArray("curvas");
            if (cs != null) {
                filtroCurvas = new float[cs.length()][];
                for (int i = 0; i < cs.length(); i++) {
                    JSONArray c = cs.optJSONArray(i);
                    if (c == null) continue;
                    filtroCurvas[i] = new float[c.length()];
                    for (int j = 0; j < c.length(); j++) filtroCurvas[i][j] = (float) c.optDouble(j, Double.NaN);
                }
            }
            filtroIntensidad = (float) f.optDouble("intensidad", Double.NaN);
        }
        // -orden 2, punto 7- marca: si no viene, false. Si viene y no es boolean, desdeValores lo rechaza vía opt.
        boolean marca = o.optBoolean("marca", false);
        if (o.has("marca") && !o.isNull("marca") && !(o.opt("marca") instanceof Boolean)) {
            throw new IllegalArgumentException("marca no es boolean");
        }
        // -parte 3- Antes: return desdeValores(..., tramos, filtroTono, filtroMatriz, marca);
        return desdeValores(version, estilo, subs == null ? null : subs.toString(), subs == null ? -1 : subs.length(), tramos, filtroTono, filtroMatriz, filtroCurvas, filtroIntensidad, marca);
    }

    // Java puro: lo que valida y decide. Lanza IllegalArgumentException con el motivo, como
    // validarReceta en TypeScript.
    // -tarea 96- Los dos últimos son el filtro: filtroMatriz null = sin filtro -Natural-. Antes el último
    // era boolean hayFiltro, y con true se rechazaba siempre.
    // Compatibilidad con las pruebas y llamadas de antes -sin marca-.
    // Antes: static RecetaExportacion desdeValores(..., String filtroTono, float[] filtroMatriz) { ... sin marca }
    static RecetaExportacion desdeValores(int version, String estilo, String subtitulosJson, int cantidad,
                                          long[][] tramos, String filtroTono, float[] filtroMatriz) {
        return desdeValores(version, estilo, subtitulosJson, cantidad, tramos, filtroTono, filtroMatriz, false);
    }

    // -orden 2, punto 7- marca al final. Las mismas reglas que validarReceta en TypeScript.
    // -parte 3- Sin curvas ni intensidad: solo sirve sin filtro -filtroMatriz null-; con matriz, se rechaza por las
    // curvas que faltan. Antes era el cuerpo de la validación.
    static RecetaExportacion desdeValores(int version, String estilo, String subtitulosJson, int cantidad,
                                          long[][] tramos, String filtroTono, float[] filtroMatriz, boolean marca) {
        return desdeValores(version, estilo, subtitulosJson, cantidad, tramos, filtroTono, filtroMatriz, null, Float.NaN, marca);
    }

    // -subtítulos y color, 24-12-2026, parte 3- Con las curvas y la intensidad. Las mismas reglas que validarReceta.
    static RecetaExportacion desdeValores(int version, String estilo, String subtitulosJson, int cantidad,
                                          long[][] tramos, String filtroTono, float[] filtroMatriz, float[][] filtroCurvas,
                                          float filtroIntensidad, boolean marca) {
        if (version != 1) throw new IllegalArgumentException("versión desconocida");
        // -subtítulos y color, 24-12-2026, parte 2- Los estilos nuevos, como validarReceta. Antes:
        // if (!"no".equals(estilo) && !"amarillo".equals(estilo) && !"rojo".equals(estilo) && !"formal".equals(estilo)) {
        //     throw new IllegalArgumentException("estilo desconocido");
        // }
        // -estilos y filtros, 24-12-2026, parte 2- Con Impacto, Luz y Trazo. Antes:
        // if (!"no".equals(estilo) && !"limpio".equals(estilo) && !"palabra".equals(estilo) && !"caja".equals(estilo) && !"editorial".equals(estilo)) {
        if (!"no".equals(estilo) && !"limpio".equals(estilo) && !"palabra".equals(estilo) && !"caja".equals(estilo) && !"editorial".equals(estilo)
            && !"impacto".equals(estilo) && !"luz".equals(estilo) && !"trazo".equals(estilo)) {
            throw new IllegalArgumentException("estilo desconocido");
        }
        if (subtitulosJson == null || cantidad < 0) throw new IllegalArgumentException("subtítulos no es una lista");
        if (tramos != null) {
            long fin = -1;
            for (long[] t : tramos) {
                if (t == null || t.length != 2) throw new IllegalArgumentException("tramo sin cifras");
                if (t[0] < 0 || t[1] <= t[0]) throw new IllegalArgumentException("tramo al revés");
                if (t[0] < fin) throw new IllegalArgumentException("tramos desordenados");
                fin = t[1];
            }
        }
        // -tarea 96, 05-10-2026- Las reglas de validarReceta: un tono que es texto no vacío y 16 números
        // finitos. No se exige que el tono sea uno de los seis: así un tono nuevo no pide APK.
        // Antes: if (hayFiltro) throw new IllegalArgumentException("filtro no va en esta tarea").
        // -subtítulos y color, 24-12-2026, parte 3- 12 números -3 filas de 4-, tres curvas de 33 puntos entre 0 y 1 y una
        // intensidad mayor que 0 y hasta 1, como validarReceta. Antes:
        //     if (filtroMatriz.length != 16) throw new IllegalArgumentException("matriz de filtro sin 16 números");
        // y return new RecetaExportacion(estilo, subtitulosJson, cantidad, tramos, filtroMatriz == null ? null : filtroTono, filtroMatriz, marca);
        if (filtroMatriz != null) {
            if (filtroTono == null || filtroTono.isEmpty()) throw new IllegalArgumentException("filtro sin tono");
            if (filtroMatriz.length != 12) throw new IllegalArgumentException("matriz de filtro sin 12 números");
            for (float n : filtroMatriz) {
                if (Float.isNaN(n) || Float.isInfinite(n)) throw new IllegalArgumentException("matriz de filtro sin cifras");
            }
            if (filtroCurvas == null || filtroCurvas.length != 3) throw new IllegalArgumentException("filtro sin tres curvas");
            for (float[] c : filtroCurvas) {
                if (c == null || c.length != CuboDeColor.LADO) throw new IllegalArgumentException("curva de filtro sin 33 puntos");
                for (float n : c) {
                    if (Float.isNaN(n) || Float.isInfinite(n) || n < 0 || n > 1) throw new IllegalArgumentException("curva de filtro fuera de 0..1");
                }
            }
            if (Float.isNaN(filtroIntensidad) || Float.isInfinite(filtroIntensidad) || filtroIntensidad <= 0 || filtroIntensidad > 1) {
                throw new IllegalArgumentException("intensidad de filtro fuera de 0..1");
            }
        }
        return new RecetaExportacion(estilo, subtitulosJson, cantidad, tramos, filtroMatriz == null ? null : filtroTono, filtroMatriz,
            filtroMatriz == null ? null : filtroCurvas, filtroMatriz == null ? Float.NaN : filtroIntensidad, marca);
    }

    // Nada que dibujar, cortar ni filtrar: se copia la toma tal cual, sin recodificar.
    // -tarea 96- Con filtro, NUNCA es copia. Antes: ... && filtro == null, con filtro siempre null.
    // -orden 2, punto 7- Con marca NUNCA es copia. Antes: return sinSubtitulos && tramosMs == null && filtroMatriz == null;
    boolean esCopia() {
        boolean sinSubtitulos = "no".equals(estilo) || cantidadSubtitulos == 0;
        return sinSubtitulos && tramosMs == null && filtroMatriz == null && !marca;
    }

    // C10, 01-12-2026: la misma receta con los tramos que quedan tras tramosConAudio.
    // El resto no cambia. No vuelve a validar: los tramos ya eran válidos y solo se
    // quitan los que no traen audio.
    RecetaExportacion conTramos(long[][] tramosMs) {
        // -parte 3- Antes: new RecetaExportacion(estilo, subtitulosJson, cantidadSubtitulos, tramosMs, filtroTono, filtroMatriz, marca)
        return new RecetaExportacion(estilo, subtitulosJson, cantidadSubtitulos, tramosMs, filtroTono, filtroMatriz, filtroCurvas, filtroIntensidad, marca);
    }
}
