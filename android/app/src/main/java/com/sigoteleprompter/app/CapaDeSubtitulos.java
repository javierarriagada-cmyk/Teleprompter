package com.sigoteleprompter.app;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;

import androidx.media3.common.util.Size;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.effect.BitmapOverlay;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * LOS SUBTITULOS QUEMADOS EN EL VIDEO QUE VA A LA GALERIA -24-09-2026-.
 *
 * Media3 Transformer vuelve a codificar la toma y, en cada cuadro, pone encima
 * lo que devuelve getBitmap: el subtitulo de ese instante, dibujado igual que en
 * el visor -SubtitulosVisor.tsx y styles.css-. Los subtitulos llegan ya armados
 * desde la app -armarSubtitulos en subtitulos.ts-, con sus renglones y la hora
 * de cada palabra: aca solo se dibujan, no se decide nada.
 *
 * Antes -hasta el 24-12-2026-: La letra es la del sistema -Roboto en Android-, en el visor y aca. La de la
 * app, Source Sans 3, viene solo como woff2, que Android no puede cargar: si
 * cada lado usara la suya, lo guardado no se veria como lo elegido.
 *
 * -subtítulos y color, 24-12-2026, parte 2- LOS CUATRO ESTILOS NUEVOS -Limpio, Palabra, Caja y Editorial-. La
 * letra ya no es la del sistema: viaja dentro de la app en .ttf -LetrasDeSubtitulos, public/fuentes- y la página
 * la carga con @font-face desde los mismos archivos. Dónde va cada palabra y qué se ve en cada instante lo decide
 * DibujoSubtitulo -la misma cuenta de src/lib/dibujoSubtitulo.ts que hace el visor-; aquí solo se mide con la
 * letra y se pintan sus piezas. Se redibuja solo cuando la clave de las piezas cambia: mientras nada se mueve,
 * se devuelve el mismo Bitmap.
 *
 * Antes -hasta el 30-10-2026-: Un bitmap nuevo solo cuando cambia lo que se ve -otro subtitulo u otra
 * palabra-: Media3 sube el bitmap a la GPU cuando getBitmap devuelve OTRO objeto,
 * asi que no se reusa el mismo pintandolo de nuevo.
 *
 * Media3 1.9.0, BitmapOverlay.getTextureId, también compara getGenerationId():
 * limpiar y dibujar el mismo bitmap actualiza la textura cuando cambia el contenido.
 * Se conserva el bitmap y solo se redibuja al cambiar la clave; sin cambios no se toca.
 * getBitmap y la subida de textura se hacen en el hilo gráfico de Media3. Se crea
 * un Canvas nuevo por dibujo para no arrastrar las transformaciones de la rotación.
 */
@UnstableApi
final class CapaDeSubtitulos extends BitmapOverlay {

    // -subtítulos y color, 24-12-2026, parte 2- Las palabras, los subtítulos y los colores son los de DibujoSubtitulo.
    // Antes:
    // private static final class Palabra {
    //     final String texto;
    //     final long desde;
    //     final long hasta;
    //     Palabra(String texto, long desde, long hasta) {
    //         this.texto = texto;
    //         this.desde = desde;
    //         this.hasta = hasta;
    //     }
    // }
    //
    // private static final class Sub {
    //     final long desde;
    //     final long hasta;
    //     final List<List<Palabra>> renglones = new ArrayList<>();
    //     Sub(long desde, long hasta) {
    //         this.desde = desde;
    //         this.hasta = hasta;
    //     }
    // }
    //
    // private static final int AMARILLO = Color.rgb(0xFF, 0xD2, 0x00);
    // private static final int ROJO = Color.rgb(0xE5, 0x32, 0x2D);
    // private static final int FRANJA = Color.argb(189, 0, 0, 0); // 0,74

    // Antes: private final List<Sub> subs = new ArrayList<>();
    private final List<DibujoSubtitulo.Sub> subs = new ArrayList<>();
    private final String estilo;
    // Cuantos grados hay que girar el cuadro para verlo derecho -la toma del
    // telefono viene en 1920x1080 con rotacion 90-.
    private final int rotacion;

    private int anchoCuadro;
    private int altoCuadro;
    private Bitmap vacio;
    private Bitmap actual;
    private String claveActual = null;
    // -parte 2- La maqueta de cada subtítulo se arma una vez -no depende de la hora: el renglón nunca se mueve-, para
    // el tamaño en que se ve la toma derecha.
    private final java.util.Map<Integer, DibujoSubtitulo.Maqueta> maquetas = new java.util.HashMap<>();
    private int maquetaW = -1, maquetaH = -1;
    private final Paint medidor = new Paint(Paint.ANTI_ALIAS_FLAG);

    // LA MEDICIÓN DE LA CAPA -tarea 87, paso 0, 03-10-2026-. Solo en la APK de prueba: el plugin
    // llama a medirCon antes de exportar si la app es depurable. Se anota UNA línea evento=capa por
    // cada cantidad de renglones -uno y dos- la primera vez que se dibuja un subtítulo así, con la
    // geometría que usó dibujar y, contados en el bitmap, el píxel pintado más bajo y el más alto,
    // medidos desde el borde de ABAJO de la toma vista derecha. Con eso se calibra "Para redes"
    // -docs/tarea87.txt, D0-. No mueve un píxel de lo que se dibuja.
    private String idMedicion = null;
    private MedicionExport.Anotador anotador = null;
    private final java.util.Set<Integer> renglonesMedidos = new java.util.HashSet<>();
    // Lo que dejó dibujar en su última pasada, para la línea evento=capa.
    private int medW, medH, medRenglones, medGiro;
    private float medLetra, medAlto, medBase, medAscent, medDescent, medContorno, medCajaAbajo;
    // -tarea 87, subtítulos en horizontal- La letra antes del ajuste, el renglón más ancho a esa letra y
    // el ancho útil.
    private float medLetraBase, medMasAncho, medUtil;

    // -tarea 88, 04-10-2026- EL RELOJ DE LA CAPA EN UNA TOMA CON CORTES. Con tramos, exportarToma le
    // pasa dónde empieza cada tramo en el reloj de la salida, y la capa anota UNA línea Sigo88 por
    // tramo con el primer presentationTimeUs que ve en él: así Claude comprueba en el teléfono que la
    // capa recibe el reloj de la salida -ver ExportadorDeTomas.composicionConTramos-. Solo en la APK de
    // prueba -MedicionExport.activa-. No cambia lo que se dibuja.
    private long[] iniciosTramosUs = null;
    private boolean[] tramoAnotado = null;

    void anotarTramos(long[] iniciosEnSalidaUs) {
        this.iniciosTramosUs = iniciosEnSalidaUs;
        this.tramoAnotado = new boolean[iniciosEnSalidaUs.length];
    }

    private void anotarTramoSiToca(long presentationTimeUs) {
        if (iniciosTramosUs == null) return;
        int k = 0;
        while (k + 1 < iniciosTramosUs.length && presentationTimeUs >= iniciosTramosUs[k + 1]) k++;
        if (tramoAnotado[k]) return;
        tramoAnotado[k] = true;
        android.util.Log.i("Sigo88", "capa tramo=" + k + " primerUs=" + presentationTimeUs + " inicioSalidaUs=" + iniciosTramosUs[k]);
    }

    void medirCon(String id, MedicionExport.Anotador anotador) {
        this.idMedicion = id;
        this.anotador = anotador;
    }

    // -parte 2- Con las palabras y la destacada de DibujoSubtitulo, y el estilo revisado: uno desconocido no se dibuja
    // a ciegas. Antes:
    // CapaDeSubtitulos(String subtitulosJson, String estilo, int rotacion) throws Exception {
    //     this.estilo = estilo;
    //     this.rotacion = ((rotacion % 360) + 360) % 360;
    //     JSONArray arr = new JSONArray(subtitulosJson);
    //     for (int i = 0; i < arr.length(); i++) {
    //         JSONObject o = arr.getJSONObject(i);
    //         Sub s = new Sub(o.getLong("desdeMs"), o.getLong("hastaMs"));
    //         JSONArray rs = o.getJSONArray("renglones");
    //         for (int j = 0; j < rs.length(); j++) {
    //             JSONArray ws = rs.getJSONArray(j);
    //             List<Palabra> r = new ArrayList<>();
    //             for (int k = 0; k < ws.length(); k++) {
    //                 JSONObject w = ws.getJSONObject(k);
    //                 r.add(new Palabra(w.getString("texto"), w.getLong("desdeMs"), w.getLong("hastaMs")));
    //             }
    //             s.renglones.add(r);
    //         }
    //         subs.add(s);
    //     }
    // }
    CapaDeSubtitulos(String subtitulosJson, String estilo, int rotacion) throws Exception {
        if (DibujoSubtitulo.parametros(estilo) == null) throw new IllegalArgumentException("estilo desconocido: " + estilo);
        this.estilo = estilo;
        this.rotacion = ((rotacion % 360) + 360) % 360;
        JSONArray arr = new JSONArray(subtitulosJson);
        for (int i = 0; i < arr.length(); i++) {
            JSONObject o = arr.getJSONObject(i);
            DibujoSubtitulo.Sub s = new DibujoSubtitulo.Sub(o.getLong("desdeMs"), o.getLong("hastaMs"));
            s.destacada = o.optInt("destacada", -1);
            JSONArray rs = o.getJSONArray("renglones");
            for (int j = 0; j < rs.length(); j++) {
                JSONArray ws = rs.getJSONArray(j);
                List<DibujoSubtitulo.Palabra> r = new ArrayList<>();
                for (int k = 0; k < ws.length(); k++) {
                    JSONObject w = ws.getJSONObject(k);
                    r.add(new DibujoSubtitulo.Palabra(w.getString("texto"), w.getLong("desdeMs"), w.getLong("hastaMs")));
                }
                s.renglones.add(r);
            }
            subs.add(s);
        }
    }

    @Override
    public void configure(Size videoSize) {
        super.configure(videoSize);
        anchoCuadro = videoSize.getWidth();
        altoCuadro = videoSize.getHeight();
        vacio = null;
        actual = null;
        claveActual = null;
    }

    // -parte 2- getBitmap, estadoDe y dibujar de los estilos viejos. Antes:
    // @Override
    // public Bitmap getBitmap(long presentationTimeUs) {
    //     anotarTramoSiToca(presentationTimeUs);
    //     long ms = presentationTimeUs / 1000;
    //     int indice = -1;
    //     for (int i = 0; i < subs.size(); i++) {
    //         Sub s = subs.get(i);
    //         if (ms < s.desde) break;
    //         if (ms < s.hasta) { indice = i; break; }
    //     }
    //     if (indice < 0) {
    //         if (vacio == null) vacio = Bitmap.createBitmap(Math.max(1, anchoCuadro), Math.max(1, altoCuadro), Bitmap.Config.ARGB_8888);
    //         return vacio;
    //     }
    //     Sub s = subs.get(indice);
    //     // Lo que cambia la imagen: el subtitulo y, en los estilos que marcan
    //     // palabras, cuantas van dichas y cual se esta diciendo.
    //     StringBuilder clave = new StringBuilder().append(indice);
    //     if (!"formal".equals(estilo)) {
    //         for (List<Palabra> r : s.renglones) for (Palabra w : r) clave.append(estadoDe(w, ms));
    //     }
    //     String k = clave.toString();
    //     if (actual != null && k.equals(claveActual)) return actual;
    //     if (actual == null) actual = Bitmap.createBitmap(anchoCuadro, altoCuadro, Bitmap.Config.ARGB_8888);
    //     else actual.eraseColor(Color.TRANSPARENT);
    //     dibujar(new Canvas(actual), s, ms);
    //     if (anotador != null && renglonesMedidos.add(s.renglones.size())) medirCapa(actual);
    //     claveActual = k;
    //     return actual;
    // }
    //
    // // 0 por decir, 1 diciendose, 2 dicha -como data-estado en el visor-.
    // private static int estadoDe(Palabra w, long ms) {
    //     if (ms >= w.hasta) return 2;
    //     if (ms >= w.desde) return 1;
    //     return 0;
    // }
    //
    // private void dibujar(Canvas c, Sub s, long ms) {
    //     // Se dibuja DERECHO, en el tamano en que se ve la toma, y se gira al
    //     // cuadro tal como viene del archivo.
    //     boolean ladeado = rotacion == 90 || rotacion == 270;
    //     boolean cuadroYaDerecho = ladeado ? altoCuadro > anchoCuadro : true;
    //     int W = anchoCuadro;
    //     int H = altoCuadro;
    //     // Medición -paso 0-: cómo se giró el dibujo, para contar los píxeles en la toma vista derecha.
    //     medGiro = 0;
    //     if (ladeado && !cuadroYaDerecho) medGiro = rotacion;
    //     else if (rotacion == 180 && !cuadroYaDerecho) medGiro = 180;
    //     if (ladeado && !cuadroYaDerecho) {
    //         W = altoCuadro;
    //         H = anchoCuadro;
    //         if (rotacion == 90) {
    //             c.translate(0, altoCuadro);
    //             c.rotate(-90);
    //         } else {
    //             c.translate(anchoCuadro, 0);
    //             c.rotate(90);
    //         }
    //     } else if (rotacion == 180 && !cuadroYaDerecho) {
    //         c.translate(anchoCuadro, altoCuadro);
    //         c.rotate(180);
    //     }
    //
    //     boolean formal = "formal".equals(estilo);
    //     // Las mismas medidas que el visor: letra de 1/32 del alto, renglones de
    //     // 1,25, un octavo del alto desde abajo, 6% de margen a los lados.
    //     // -tarea 87, 04-10-2026, Javier simplifica la 87- Ya no es un octavo: un sexto del alto,
    //     // en vertical y en horizontal -UbicacionSubtitulos.MARGEN_ABAJO, la misma cifra del visor-.
    //     // -tarea 87, subtítulos en horizontal- Contra el lado corto. Antes: float letra = H / 32f;
    //     float letra = UbicacionSubtitulos.letra(W, H);
    //     Paint relleno = new Paint(Paint.ANTI_ALIAS_FLAG);
    //     relleno.setTypeface(Typeface.create("sans-serif", formal ? Typeface.NORMAL : Typeface.BOLD));
    //     relleno.setTextSize(letra);
    //     float anchoMax = W * UbicacionSubtitulos.ANCHO_UTIL;
    //     // Un renglon demasiado ancho para el cuadro -una toma horizontal con letra
    //     // grande- achica la letra de todo el subtitulo, en vez de salirse.
    //     float espacio = relleno.measureText(" ");
    //     float masAncho = 0;
    //     for (List<Palabra> r : s.renglones) masAncho = Math.max(masAncho, anchoDe(r, relleno, espacio));
    //     medLetraBase = letra;
    //     medMasAncho = masAncho;
    //     medUtil = anchoMax;
    //     // Antes: letra = letra * anchoMax / masAncho, escrito aquí. Ahora en UbicacionSubtitulos.
    //     if (masAncho > anchoMax) {
    //         letra = UbicacionSubtitulos.letraQueCabe(letra, masAncho, W);
    //         relleno.setTextSize(letra);
    //         espacio = relleno.measureText(" ");
    //     }
    //     Paint contorno = new Paint(relleno);
    //     contorno.setStyle(Paint.Style.STROKE);
    //     contorno.setStrokeJoin(Paint.Join.ROUND);
    //     contorno.setStrokeWidth(letra * 0.14f);
    //     contorno.setColor(Color.BLACK);
    //
    //     float alto = letra * 1.25f;
    //     int n = s.renglones.size();
    //     // Antes: float base = H * (1 - 0.125f) - (n - 1) * alto;
    //     float base = UbicacionSubtitulos.base(H, alto, n);
    //     Paint.FontMetrics fm = relleno.getFontMetrics();
    //     // Medición -paso 0-: la geometría tal como se usa abajo. caja_abajo es lo que queda entre
    //     // el borde de abajo de la caja de descent del último renglón y el borde de abajo.
    //     medW = W;
    //     medH = H;
    //     medLetra = letra;
    //     medAlto = alto;
    //     medRenglones = n;
    //     medBase = base;
    //     medAscent = -fm.ascent;
    //     medDescent = fm.descent;
    //     medContorno = formal ? 0f : letra * 0.14f;
    //     medCajaAbajo = H - ((base + (n - 1) * alto - fm.descent) + fm.descent);
    //     for (int i = 0; i < n; i++) {
    //         List<Palabra> r = s.renglones.get(i);
    //         float ancho = anchoDe(r, relleno, espacio);
    //         float x = (W - ancho) / 2f;
    //         float y = base + i * alto - fm.descent;
    //         if (formal) {
    //             Paint franja = new Paint(Paint.ANTI_ALIAS_FLAG);
    //             franja.setColor(FRANJA);
    //             float px = letra * 0.4f;
    //             float py = letra * 0.08f;
    //             c.drawRoundRect(new RectF(x - px, y + fm.ascent - py, x + ancho + px, y + fm.descent + py), letra * 0.12f, letra * 0.12f, franja);
    //         }
    //         for (Palabra w : r) {
    //             float aw = relleno.measureText(w.texto);
    //             int estado = estadoDe(w, ms);
    //             if (formal) {
    //                 relleno.setColor(Color.WHITE);
    //                 c.drawText(w.texto, x, y, relleno);
    //             } else if ("rojo".equals(estilo) && estado == 1) {
    //                 Paint caja = new Paint(Paint.ANTI_ALIAS_FLAG);
    //                 caja.setColor(ROJO);
    //                 float p = letra * 0.1f;
    //                 c.drawRoundRect(new RectF(x - p, y + fm.ascent, x + aw + p, y + fm.descent), letra * 0.14f, letra * 0.14f, caja);
    //                 relleno.setColor(Color.WHITE);
    //                 c.drawText(w.texto, x, y, relleno);
    //             } else {
    //                 c.drawText(w.texto, x, y, contorno);
    //                 relleno.setColor("amarillo".equals(estilo) && estado > 0 ? AMARILLO : Color.WHITE);
    //                 c.drawText(w.texto, x, y, relleno);
    //             }
    //             x += aw + espacio;
    //         }
    //     }
    // }
    @Override
    public Bitmap getBitmap(long presentationTimeUs) {
        anotarTramoSiToca(presentationTimeUs);
        long ms = presentationTimeUs / 1000;
        int indice = -1;
        for (int i = 0; i < subs.size(); i++) {
            DibujoSubtitulo.Sub s = subs.get(i);
            if (ms < s.desde) break;
            if (ms < s.hasta) { indice = i; break; }
        }
        List<DibujoSubtitulo.Pieza> piezas = indice < 0
            ? new ArrayList<>()
            : DibujoSubtitulo.piezasEn(maquetaDe(indice), subs.get(indice), estilo, ms);
        if (piezas.isEmpty()) {
            if (vacio == null) vacio = Bitmap.createBitmap(Math.max(1, anchoCuadro), Math.max(1, altoCuadro), Bitmap.Config.ARGB_8888);
            return vacio;
        }
        // Lo que cambia la imagen: las piezas. Mientras nada se mueve, el mismo Bitmap.
        String k = indice + "|" + DibujoSubtitulo.claveDePiezas(piezas);
        if (actual != null && k.equals(claveActual)) return actual;
        // -alfa directo, 24-12-2026- El de la vuelta anterior quedó sin premultiplicar, y Canvas solo dibuja en uno
        // premultiplicado: se devuelve antes de borrarlo. Antes: else actual.eraseColor(Color.TRANSPARENT);
        if (actual == null) actual = Bitmap.createBitmap(anchoCuadro, altoCuadro, Bitmap.Config.ARGB_8888);
        else {
            actual.setPremultiplied(true);
            actual.eraseColor(Color.TRANSPARENT);
        }
        DibujoSubtitulo.Sub s = subs.get(indice);
        dibujar(new Canvas(actual), maquetaDe(indice), s, piezas);
        if (anotador != null && renglonesMedidos.add(s.renglones.size())) medirCapa(actual);
        aAlfaDirecto(actual);
        claveActual = k;
        return actual;
    }

    // -alfa directo, 24-12-2026- EL COLOR SIN MULTIPLICAR POR SU TRANSPARENCIA. Android guarda el bitmap con el color ya
    // multiplicado por el alfa, y Media3 1.9.0 -insert_overlay_fragment_shader_methods.glsl, getMixColor- lo vuelve a
    // multiplicar al mezclarlo con el video. Lo opaco y lo negro no cambian, pero lo blanco a medias se oscurece: en el
    // moto g86 las palabras apagadas de Luz, blancas al 50 %, salían grises en el archivo y claras en el visor. Aquí se
    // deja el color entero, que es lo que esa mezcla espera. Solo en la zona dibujada: el cuadro completo son dos
    // millones de píxeles y se redibuja muchas veces por segundo.
    private final RectF zonaDibujada = new RectF();
    private int[] pixeles;

    private void aAlfaDirecto(Bitmap b) {
        int x = Math.max(0, (int) Math.floor(zonaDibujada.left));
        int y = Math.max(0, (int) Math.floor(zonaDibujada.top));
        int w = Math.min(b.getWidth(), (int) Math.ceil(zonaDibujada.right)) - x;
        int h = Math.min(b.getHeight(), (int) Math.ceil(zonaDibujada.bottom)) - y;
        if (w <= 0 || h <= 0) return;
        if (pixeles == null || pixeles.length < w * h) pixeles = new int[w * h];
        // getPixels entrega el color sin premultiplicar; con el bitmap marcado así, setPixels lo guarda tal cual.
        b.getPixels(pixeles, 0, w, x, y, w, h);
        b.setPremultiplied(false);
        b.setPixels(pixeles, 0, w, x, y, w, h);
    }

    // El tamaño en que se ve la toma derecha: el cuadro, girado si viene de lado.
    private int[] tamanoDerecho() {
        boolean ladeado = rotacion == 90 || rotacion == 270;
        boolean cuadroYaDerecho = ladeado ? altoCuadro > anchoCuadro : true;
        if (ladeado && !cuadroYaDerecho) return new int[] { altoCuadro, anchoCuadro };
        return new int[] { anchoCuadro, altoCuadro };
    }

    private DibujoSubtitulo.Maqueta maquetaDe(int indice) {
        int[] wh = tamanoDerecho();
        if (wh[0] != maquetaW || wh[1] != maquetaH) {
            maquetas.clear();
            maquetaW = wh[0];
            maquetaH = wh[1];
        }
        DibujoSubtitulo.Maqueta m = maquetas.get(indice);
        if (m == null) {
            m = DibujoSubtitulo.maquetar(subs.get(indice), estilo, wh[0], wh[1], this::medir);
            maquetas.put(indice, m);
        }
        return m;
    }

    // Mide con la misma letra que pinta: la de LetrasDeSubtitulos, como el canvas del visor.
    private float medir(String texto, int fuente, float tamano) {
        medidor.setTypeface(LetrasDeSubtitulos.de(fuente));
        medidor.setTextSize(tamano);
        return medidor.measureText(texto);
    }

    // -parte 2- Un color con el alfa dado -de 0 a 255-.
    private static int conAlfa(int color, float alfa) {
        int a = Math.round(Math.max(0f, Math.min(255f, alfa)));
        return (a << 24) | (color & 0xFFFFFF);
    }

    private static Path redondeado(float x, float y, float w, float h, float r) {
        Path p = new Path();
        float rr = Math.max(0, Math.min(r, Math.min(w / 2f, h / 2f)));
        p.addRoundRect(new RectF(x, y, x + w, y + h), rr, rr, Path.Direction.CW);
        return p;
    }

    private void dibujar(Canvas c, DibujoSubtitulo.Maqueta m, DibujoSubtitulo.Sub s, List<DibujoSubtitulo.Pieza> piezas) {
        // Se dibuja DERECHO, en el tamano en que se ve la toma, y se gira al
        // cuadro tal como viene del archivo.
        boolean ladeado = rotacion == 90 || rotacion == 270;
        boolean cuadroYaDerecho = ladeado ? altoCuadro > anchoCuadro : true;
        int W = anchoCuadro;
        int H = altoCuadro;
        medGiro = 0;
        if (ladeado && !cuadroYaDerecho) medGiro = rotacion;
        else if (rotacion == 180 && !cuadroYaDerecho) medGiro = 180;
        if (ladeado && !cuadroYaDerecho) {
            W = altoCuadro;
            H = anchoCuadro;
            if (rotacion == 90) {
                c.translate(0, altoCuadro);
                c.rotate(-90);
            } else {
                c.translate(anchoCuadro, 0);
                c.rotate(90);
            }
        } else if (rotacion == 180 && !cuadroYaDerecho) {
            c.translate(anchoCuadro, altoCuadro);
            c.rotate(180);
        }
        float L = m.letra;
        // -alfa directo- La zona que se pinta: el ancho entero y los renglones con 3 L de aire, donde caben la sombra más
        // grande, el resplandor, la pastilla y lo que sube la clave de Editorial. En los píxeles del cuadro, ya girada.
        zonaDibujada.set(0, m.arriba - 3 * L, W, m.abajo + 3 * L);
        c.getMatrix().mapRect(zonaDibujada);
        // La sombra: negra al 72 %, con el desenfoque de una sombra de CSS llevado al radio de Android.
        // -estilos y filtros, 24-12-2026, parte 2- La del estilo -sombraDe-: Impacto lleva la suya. Antes:
        // float radioSombra = DibujoSubtitulo.radioDeSombra(DibujoSubtitulo.SOMBRA_DESENFOQUE * L);
        // float abajoSombra = DibujoSubtitulo.SOMBRA_ABAJO * L;
        float[] sombraEstilo = DibujoSubtitulo.sombraDe(estilo, L);
        float alfaSombra = sombraEstilo != null ? sombraEstilo[0] : 0f;
        float radioSombra = DibujoSubtitulo.radioDeSombra(sombraEstilo != null ? sombraEstilo[1] : 0f);
        float abajoSombra = sombraEstilo != null ? sombraEstilo[2] : 0f;
        Paint pintura = new Paint(Paint.ANTI_ALIAS_FLAG);
        for (DibujoSubtitulo.Pieza x : piezas) {
            int alfa = Math.round(Math.max(0f, Math.min(1f, x.alfa)) * 255);
            pintura.reset();
            pintura.setAntiAlias(true);
            if (x.tipo == DibujoSubtitulo.CAJA) {
                pintura.setColor(x.color);
                pintura.setAlpha(alfa);
                c.drawPath(redondeado(x.x, x.y, x.w, x.h, x.radio), pintura);
                continue;
            }
            if (x.tipo == DibujoSubtitulo.TRAZO) {
                // -parte 2- La línea de Trazo: un camino relleno con su sombra.
                final Path camino = new Path();
                DibujoSubtitulo.caminoDeTrazo(x.x, x.y, x.n, x.g, new DibujoSubtitulo.Camino() {
                    @Override public void mover(float a, float b) { camino.moveTo(a, b); }
                    @Override public void curva(float a, float b, float cx, float cy) { camino.quadTo(a, b, cx, cy); }
                });
                camino.close();
                pintura.setStyle(Paint.Style.FILL);
                pintura.setColor(x.color);
                pintura.setAlpha(alfa);
                pintura.setShadowLayer(DibujoSubtitulo.radioDeSombra(x.sombraDesenfoque), 0, x.sombraAbajo, conAlfa(x.sombraColor, x.sombraAlfa * alfa));
                c.drawPath(camino, pintura);
                continue;
            }
            int guardado = c.save();
            if (x.recorte) c.clipPath(redondeado(x.rx, x.ry, x.rw, x.rh, x.rradio));
            pintura.setTypeface(LetrasDeSubtitulos.de(x.fuente));
            pintura.setTextSize(x.tamano);
            pintura.setColor(x.color);
            pintura.setAlpha(alfa);
            // La sombra con su propio alfa: el 72 % por la transparencia de la pieza, como globalAlpha en el canvas.
            // -parte 2- Con la sombra del estilo, o la propia -el resplandor de Luz-. Antes:
            // if (x.sombra) pintura.setShadowLayer(radioSombra, 0, abajoSombra, Color.argb(Math.round(DibujoSubtitulo.SOMBRA_ALFA * alfa), 0, 0, 0));
            if (x.sombraPropia) {
                pintura.setShadowLayer(DibujoSubtitulo.radioDeSombra(x.sombraDesenfoque), 0, x.sombraAbajo, conAlfa(x.sombraColor, x.sombraAlfa * alfa));
            } else if (x.sombra && sombraEstilo != null) {
                pintura.setShadowLayer(radioSombra, 0, abajoSombra, Color.argb(Math.round(alfaSombra * alfa), 0, 0, 0));
            }
            c.drawText(x.texto, x.x, x.y, pintura);
            c.restoreToCount(guardado);
        }
        // Medición -paso 0-: la geometría que se usó. caja_abajo es lo que queda entre el borde de abajo del último
        // renglón y el borde de abajo de la toma.
        int n = s.renglones.size();
        medW = W;
        medH = H;
        medLetra = L;
        medLetraBase = m.letraBase;
        medMasAncho = m.masAncho;
        medUtil = W * UbicacionSubtitulos.ANCHO_UTIL;
        medAlto = n > 0 ? (m.abajo - m.arriba) / n : 0;
        medRenglones = n;
        medBase = m.palabras.isEmpty() ? 0 : m.palabras.get(0).base;
        medAscent = 0;
        medDescent = 0;
        medContorno = 0;
        medCajaAbajo = H - m.abajo;
    }

    // Recorre el bitmap una vez y busca el píxel pintado -alfa mayor que cero, la franja del formal
    // incluida- más bajo y más alto, en filas de la toma vista derecha. Una sola vez por cantidad de
    // renglones: son ~2 millones de píxeles en 1080x1920.
    private void medirCapa(Bitmap b) {
        try {
            int bw = b.getWidth();
            int bh = b.getHeight();
            int[] fila = new int[bw];
            int yMin = Integer.MAX_VALUE;
            int yMax = Integer.MIN_VALUE;
            for (int by = 0; by < bh; by++) {
                b.getPixels(fila, 0, bw, 0, by, bw, 1);
                for (int bx = 0; bx < bw; bx++) {
                    if ((fila[bx] >>> 24) == 0) continue;
                    int y;
                    if (medGiro == 90) y = bx;
                    else if (medGiro == 270) y = anchoCuadro - 1 - bx;
                    else if (medGiro == 180) y = altoCuadro - 1 - by;
                    else y = by;
                    if (y < yMin) yMin = y;
                    if (y > yMax) yMax = y;
                }
            }
            Object pintadoAbajo = yMax == Integer.MIN_VALUE ? null : MedicionExport.decimal(medH - (yMax + 1));
            Object pintadoArriba = yMin == Integer.MAX_VALUE ? null : MedicionExport.decimal(medH - yMin);
            anotador.anotar(MedicionExport.linea("capa",
                "id", idMedicion,
                "H_px", medH,
                "W_px", medW,
                "letra_px", MedicionExport.decimal(medLetra),
                "alto_renglon_px", MedicionExport.decimal(medAlto),
                "renglones", medRenglones,
                "base_px", MedicionExport.decimal(medBase),
                "ascent_px", MedicionExport.decimal(medAscent),
                "descent_px", MedicionExport.decimal(medDescent),
                "contorno_px", MedicionExport.decimal(medContorno),
                "caja_abajo_px", MedicionExport.decimal(medCajaAbajo),
                "pintado_abajo_px", pintadoAbajo,
                "pintado_arriba_px", pintadoArriba,
                // -tarea 87, subtítulos en horizontal-
                "letra_base_px", MedicionExport.decimal(medLetraBase),
                "renglon_ancho_px", MedicionExport.decimal(medMasAncho),
                "util_px", MedicionExport.decimal(medUtil),
                "letras_renglon", UbicacionSubtitulos.letrasPorRenglon(medW, medH)));
        } catch (Exception e) {
            // una medición que falla no puede romper el guardado
        }
    }

    // -parte 2- Lo mide DibujoSubtitulo con medir(). Antes:
    // private static float anchoDe(List<Palabra> r, Paint p, float espacio) {
    //     float a = 0;
    //     for (int i = 0; i < r.size(); i++) {
    //         if (i > 0) a += espacio;
    //         a += p.measureText(r.get(i).texto);
    //     }
    //     return a;
    // }
}
