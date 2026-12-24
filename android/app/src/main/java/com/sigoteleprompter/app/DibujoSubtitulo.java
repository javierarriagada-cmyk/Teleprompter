package com.sigoteleprompter.app;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

// CÓMO SE DIBUJA UN SUBTÍTULO -encargo «subtítulos y color», 24-12-2026, parte 2-. LA MISMA CUENTA de
// src/lib/dibujoSubtitulo.ts, con los mismos nombres: maquetar -dónde va cada palabra, una vez por subtítulo- y
// piezasEn -qué se dibuja en un instante-. El visor la hace en TypeScript sobre un canvas; aquí se hace para el
// archivo, y CapaDeSubtitulos pinta las piezas en el Bitmap. Si se cambia una, se cambia la otra.
//
// En Java puro, como UbicacionSubtitulos, para que JUnit lo pruebe: medir los textos lo hace quien llama -Medidor-,
// con la misma letra del visor -LetrasDeSubtitulos, los .ttf de public/fuentes-.
final class DibujoSubtitulo {
    private DibujoSubtitulo() {}

    // Las fuentes, como en dibujoSubtitulo.ts: sans600, sans800 y serif.
    static final int SANS_600 = 0;
    static final int SANS_800 = 1;
    static final int SERIF = 2;

    interface Medidor {
        float medir(String texto, int fuente, float tamano);
    }

    static final class Parametros {
        final int fuente;
        final float tamano;
        final boolean sombra;
        final float espacio;
        Parametros(int fuente, float tamano, boolean sombra, float espacio) {
            this.fuente = fuente;
            this.tamano = tamano;
            this.sombra = sombra;
            this.espacio = espacio;
        }
    }

    // Las medidas por L -UbicacionSubtitulos.letra, que no cambia-. Las mismas de PARAMETROS en dibujoSubtitulo.ts.
    static Parametros parametros(String estilo) {
        switch (estilo) {
            case "limpio": return new Parametros(SANS_600, 1.2f, true, 1f);
            case "palabra": return new Parametros(SANS_800, 1.3f, true, 1.5f);
            case "caja": return new Parametros(SANS_600, 1.1f, false, 1f);
            case "editorial": return new Parametros(SANS_600, 1.1f, true, 1f);
            default: return null;
        }
    }

    static final int BLANCO = 0xFFFFFFFF;
    static final float SOMBRA_ALFA = 0.72f;
    static final float SOMBRA_DESENFOQUE = 0.36f;
    static final float SOMBRA_ABAJO = 0.07f;
    static final int PASTILLA_COLOR = 0xFFF2B866;
    static final int PASTILLA_LETRA = 0xFF17110B;
    static final float PASTILLA_ALTO = 1.3f;
    static final float PASTILLA_LADO = 0.3f;
    static final float PASTILLA_RADIO = 0.37f;
    static final long PASTILLA_ANTES_MS = 50;
    static final float PASTILLA_MS = 110f;
    static final int CAJA_COLOR = 0xFF0C0A09;
    static final float CAJA_ALFA = 0.82f;
    static final float CAJA_RADIO = 0.6f;
    static final float CAJA_LADO = 0.87f;
    // El aire de la muestra aprobada -ver la cabecera de dibujoSubtitulo.ts-.
    static final float CAJA_ARRIBA = 0.46f;
    static final float CAJA_ABAJO = 0.4f;
    static final float CAJA_ALTO_RENGLON = 1.5f;
    static final float DESTACADA_TAMANO = 1.8f;
    static final int DESTACADA_COLOR = 0xFFFFDF9E;
    static final float APARECE_MS = 170f;
    static final float SUBE = 0.2f;
    static final float SUBE_DESTACADA = 0.47f;
    static final float ENTRA_MS = 110f;
    static final float SALE_MS = 70f;
    // Lo que el encargo no fijó -ver la cabecera de dibujoSubtitulo.ts-.
    static final float ALTO_RENGLON = 1.25f;
    static final float BASE_SOBRE_ABAJO = 0.3f;
    static final float CENTRO_SOBRE_BASE = 0.33f;

    static final class Palabra {
        final String texto;
        final long desde;
        final long hasta;
        Palabra(String texto, long desde, long hasta) {
            this.texto = texto;
            this.desde = desde;
            this.hasta = hasta;
        }
    }

    static final class Sub {
        final long desde;
        final long hasta;
        final List<List<Palabra>> renglones = new ArrayList<>();
        // La que destaca Editorial, contada de corrido; -1 si ninguna. La decide la app -palabraDestacada-.
        int destacada = -1;
        Sub(long desde, long hasta) {
            this.desde = desde;
            this.hasta = hasta;
        }
    }

    static final class PalabraMaquetada {
        String texto;
        long desde;
        int renglon;
        float x, ancho, base, tamano;
        int fuente;
        boolean destacada;
    }

    static final class Maqueta {
        float letra;
        float letraBase;
        float masAncho;
        float arriba;
        float abajo;
        final List<PalabraMaquetada> palabras = new ArrayList<>();
    }

    // Una pieza: CAJA o TEXTO, como Pieza en dibujoSubtitulo.ts.
    static final int CAJA = 0;
    static final int TEXTO = 1;

    static final class Pieza {
        int tipo;
        String texto;
        float x, y, w, h, radio;
        int fuente;
        float tamano;
        int color;
        float alfa;
        boolean sombra;
        boolean recorte;
        float rx, ry, rw, rh, rradio;
    }

    private static float sujetar(float v) {
        return v < 0 ? 0 : v > 1 ? 1 : v;
    }

    static float frenar(float p) {
        float q = 1 - sujetar(p);
        return 1 - q * q * q;
    }

    private static final class Medida {
        Palabra w;
        boolean destacada;
        int fuente;
        float tamano;
        float ancho;
    }

    private static final class Anchos {
        final List<List<Medida>> renglones = new ArrayList<>();
        final List<Float> anchoRenglon = new ArrayList<>();
        float espacio;
        float masAncho;
    }

    private static Anchos anchosDe(Sub s, String estilo, float L, Medidor medir) {
        Parametros p = parametros(estilo);
        Anchos a = new Anchos();
        a.espacio = medir.medir(" ", p.fuente, p.tamano * L) * p.espacio;
        int k = 0;
        for (List<Palabra> r : s.renglones) {
            List<Medida> ws = new ArrayList<>();
            float ancho = 0;
            for (int j = 0; j < r.size(); j++) {
                Medida m = new Medida();
                m.w = r.get(j);
                m.destacada = "editorial".equals(estilo) && s.destacada == k;
                k++;
                m.fuente = m.destacada ? SERIF : p.fuente;
                m.tamano = (m.destacada ? DESTACADA_TAMANO : p.tamano) * L;
                m.ancho = medir.medir(m.w.texto, m.fuente, m.tamano);
                if (j > 0) ancho += a.espacio;
                ancho += m.ancho;
                ws.add(m);
            }
            a.renglones.add(ws);
            a.anchoRenglon.add(ancho);
            a.masAncho = Math.max(a.masAncho, ancho);
        }
        return a;
    }

    static Maqueta maquetar(Sub s, String estilo, float W, float H, Medidor medir) {
        float L0 = UbicacionSubtitulos.letra(W, H);
        Anchos a = anchosDe(s, estilo, L0, medir);
        float L = UbicacionSubtitulos.letraQueCabe(L0, a.masAncho, W);
        if (L != L0) a = anchosDe(s, estilo, L, medir);
        Maqueta m = new Maqueta();
        m.letra = L;
        m.letraBase = L0;
        m.masAncho = a.masAncho;
        m.abajo = UbicacionSubtitulos.fin(W, H);
        float y = m.abajo;
        List<List<PalabraMaquetada>> porRenglon = new ArrayList<>();
        for (int i = 0; i < a.renglones.size(); i++) porRenglon.add(null);
        for (int i = a.renglones.size() - 1; i >= 0; i--) {
            List<Medida> r = a.renglones.get(i);
            float mayor = 0;
            for (Medida q : r) mayor = Math.max(mayor, q.tamano);
            float alto = ("caja".equals(estilo) ? CAJA_ALTO_RENGLON : ALTO_RENGLON) * mayor;
            float base = y - BASE_SOBRE_ABAJO * mayor;
            float x = (W - a.anchoRenglon.get(i)) / 2f;
            List<PalabraMaquetada> fila = new ArrayList<>();
            for (Medida q : r) {
                PalabraMaquetada w = new PalabraMaquetada();
                w.texto = q.w.texto;
                w.desde = q.w.desde;
                w.renglon = i;
                w.x = x;
                w.ancho = q.ancho;
                w.base = base;
                w.fuente = q.fuente;
                w.tamano = q.tamano;
                w.destacada = q.destacada;
                fila.add(w);
                x += q.ancho + a.espacio;
            }
            porRenglon.set(i, fila);
            y -= alto;
        }
        for (List<PalabraMaquetada> fila : porRenglon) m.palabras.addAll(fila);
        m.arriba = y;
        return m;
    }

    static float alfaDelSubtitulo(Sub s, long ms) {
        return sujetar(Math.min((ms - s.desde) / ENTRA_MS, (s.hasta - ms) / SALE_MS));
    }

    private static Pieza texto(PalabraMaquetada w, float alfa, float y, boolean sombra) {
        Pieza p = new Pieza();
        p.tipo = TEXTO;
        p.texto = w.texto;
        p.x = w.x;
        p.y = y;
        p.fuente = w.fuente;
        p.tamano = w.tamano;
        p.color = w.destacada ? DESTACADA_COLOR : BLANCO;
        p.alfa = alfa;
        p.sombra = sombra;
        return p;
    }

    private static Pieza caja(float x, float y, float w, float h, float radio, int color, float alfa) {
        Pieza p = new Pieza();
        p.tipo = CAJA;
        p.x = x;
        p.y = y;
        p.w = w;
        p.h = h;
        p.radio = radio;
        p.color = color;
        p.alfa = alfa;
        return p;
    }

    // {x, y, w, h} de la pastilla sobre una palabra.
    private static float[] rectPastilla(PalabraMaquetada w, float L) {
        float h = PASTILLA_ALTO * w.tamano;
        float cy = w.base - CENTRO_SOBRE_BASE * w.tamano;
        return new float[] { w.x - PASTILLA_LADO * L, cy - h / 2f, w.ancho + 2 * PASTILLA_LADO * L, h };
    }

    static List<Pieza> piezasEn(Maqueta m, Sub s, String estilo, long ms) {
        List<Pieza> piezas = new ArrayList<>();
        float g = alfaDelSubtitulo(s, ms);
        if (g <= 0) return piezas;
        float L = m.letra;
        Parametros p = parametros(estilo);
        if ("caja".equals(estilo)) {
            float izq = Float.POSITIVE_INFINITY;
            float der = Float.NEGATIVE_INFINITY;
            for (PalabraMaquetada w : m.palabras) {
                izq = Math.min(izq, w.x);
                der = Math.max(der, w.x + w.ancho);
            }
            piezas.add(caja(izq - CAJA_LADO * L, m.arriba - CAJA_ARRIBA * L, der - izq + 2 * CAJA_LADO * L, m.abajo - m.arriba + (CAJA_ARRIBA + CAJA_ABAJO) * L, CAJA_RADIO * L, CAJA_COLOR, CAJA_ALFA * g));
            for (PalabraMaquetada w : m.palabras) piezas.add(texto(w, g, w.base, p.sombra));
            return piezas;
        }
        if ("editorial".equals(estilo)) {
            for (PalabraMaquetada w : m.palabras) {
                float q = sujetar((ms - w.desde) / APARECE_MS);
                if (q <= 0) continue;
                float sube = (w.destacada ? SUBE_DESTACADA : SUBE) * L;
                piezas.add(texto(w, g * q, w.base + (1 - frenar(q)) * sube, p.sombra));
            }
            return piezas;
        }
        for (PalabraMaquetada w : m.palabras) piezas.add(texto(w, g, w.base, p.sombra));
        if (!"palabra".equals(estilo)) return piezas;
        int k = -1;
        for (int j = 0; j < m.palabras.size(); j++) if (ms >= m.palabras.get(j).desde - PASTILLA_ANTES_MS) k = j;
        if (k < 0) return piezas;
        PalabraMaquetada w = m.palabras.get(k);
        float avance = sujetar((ms - (w.desde - PASTILLA_ANTES_MS)) / PASTILLA_MS);
        float[] r = rectPastilla(w, L);
        float alfa = 1f;
        if (k == 0 || m.palabras.get(k - 1).renglon != w.renglon) {
            alfa = avance;
        } else {
            float[] d = rectPastilla(m.palabras.get(k - 1), L);
            float e = frenar(avance);
            r = new float[] { d[0] + (r[0] - d[0]) * e, d[1] + (r[1] - d[1]) * e, d[2] + (r[2] - d[2]) * e, d[3] + (r[3] - d[3]) * e };
        }
        if (alfa <= 0) return piezas;
        float radio = PASTILLA_RADIO * L;
        piezas.add(caja(r[0], r[1], r[2], r[3], radio, PASTILLA_COLOR, g * alfa));
        for (PalabraMaquetada v : m.palabras) {
            if (v.renglon != w.renglon || v.x > r[0] + r[2] || v.x + v.ancho < r[0]) continue;
            Pieza t = texto(v, g * alfa, v.base, false);
            t.color = PASTILLA_LETRA;
            t.recorte = true;
            t.rx = r[0];
            t.ry = r[1];
            t.rw = r[2];
            t.rh = r[3];
            t.rradio = radio;
            piezas.add(t);
        }
        return piezas;
    }

    // La misma clave de claveDePiezas en dibujoSubtitulo.ts: si no cambió, se devuelve el mismo Bitmap.
    static String claveDePiezas(List<Pieza> piezas) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < piezas.size(); i++) {
            Pieza x = piezas.get(i);
            if (i > 0) b.append(';');
            if (x.tipo == CAJA) {
                b.append('c').append(d(x.x)).append(',').append(d(x.y)).append(',').append(d(x.w)).append(',').append(d(x.h)).append(',').append(a(x.alfa));
            } else {
                b.append('t').append(x.texto).append('|').append(d(x.x)).append(',').append(d(x.y)).append(',')
                    .append(String.format(Locale.ROOT, "#%06X", x.color & 0xFFFFFF)).append(',').append(a(x.alfa));
                if (x.recorte) b.append('|').append(d(x.rx)).append(',').append(d(x.rw));
            }
        }
        return b.toString();
    }

    private static long d(float v) {
        return Math.round(v * 10);
    }

    private static long a(float v) {
        return Math.round(v * 255);
    }

    // EL DESENFOQUE DE LA SOMBRA EN ANDROID. El encargo lo da como el de una sombra de CSS -el shadowBlur del canvas
    // del visor: sigma = desenfoque / 2-. Paint.setShadowLayer recibe un RADIO, y Skia lo convierte en sigma con
    // 0,57735 · radio + 0,5 -SkBlurMask::ConvertRadiusToSigma-. Este es el radio que da el mismo sigma. Un radio 0
    // saca la sombra entera, así que nunca baja de 0,01.
    static float radioDeSombra(float desenfoque) {
        float sigma = desenfoque / 2f;
        return Math.max(0.01f, (sigma - 0.5f) / 0.57735f);
    }
}
