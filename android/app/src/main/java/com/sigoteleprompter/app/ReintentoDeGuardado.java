package com.sigoteleprompter.app;

// EL REINTENTO DEL GUARDADO -18-12-2026-. En el Galaxy A10 de Test Lab -Android 10-
// guardar una toma con filtro fallaba siempre con errorCode=4001
// -ExportException.ERROR_CODE_ENCODER_INIT_FAILED-: el codificador no aceptaba la configuración
// -1920x1080, 12 Mbps, operating-rate=2147483647, priority=1- y Sigo se rendía al primer intento.
// Lo vio Test Lab en la 858 (1.6), la 871 y la 872 (1.7). La marca de agua también pasa por
// Transformer, así que en un teléfono así un usuario sin Sigo+ podría no guardar ninguna toma.
//
// Esta clase decide qué hace exportarToma cuando Transformer falla: hasta tres intentos, cada uno
// más conservador que el anterior. Solo con los errores del codificador; con cualquier otro error
// se rechaza al primer intento, como antes. Java puro, sin Android, para JUnit
// -ReintentoDeGuardadoTest-. La usa CamaraNativaPlugin.exportarToma.
//
//   Intento 1: como antes. Tamaño de la toma, 12 Mbps -BITRATE_EXPORTACION-, y los parámetros de
//              rendimiento que elija DefaultEncoderFactory.
//   Intento 2: mismo tamaño, 8 Mbps, sin parámetros de rendimiento -ni operating-rate ni priority-.
//   Intento 3: lado corto a 720 px, 5 Mbps, sin parámetros de rendimiento.
final class ReintentoDeGuardado {
    private ReintentoDeGuardado() {}

    static final int INTENTOS = 3;

    // Los errores del codificador, copiados de androidx.media3.transformer.ExportException -Media3
    // 1.9.0-. Se copian los números para que esta clase no dependa de Media3 ni de Android.
    static final int ERROR_CODIFICADOR_NO_ARRANCA = 4001;   // ERROR_CODE_ENCODER_INIT_FAILED
    static final int ERROR_CODIFICADOR_FALLO = 4002;        // ERROR_CODE_ENCODING_FAILED
    static final int ERROR_FORMATO_NO_SOPORTADO = 4003;     // ERROR_CODE_ENCODING_FORMAT_UNSUPPORTED

    static final int BITRATE_INTENTO_2 = 8_000_000;
    static final int BITRATE_INTENTO_3 = 5_000_000;
    static final int LADO_CORTO_INTENTO_3 = 720;

    // Lo que cambia en un intento. ladoCorto 0 = mismo tamaño que la toma.
    static final class Intento {
        final int numero;
        final int bitrate;
        final boolean sinParametrosDeRendimiento;
        final int ladoCorto;

        Intento(int numero, int bitrate, boolean sinParametrosDeRendimiento, int ladoCorto) {
            this.numero = numero;
            this.bitrate = bitrate;
            this.sinParametrosDeRendimiento = sinParametrosDeRendimiento;
            this.ladoCorto = ladoCorto;
        }
    }

    // El primer intento: el de siempre, con el bitrate de siempre.
    static Intento primero(int bitrateDeSiempre) {
        return new Intento(1, bitrateDeSiempre, false, 0);
    }

    static boolean esErrorDelCodificador(int errorCode) {
        return errorCode == ERROR_CODIFICADOR_NO_ARRANCA
            || errorCode == ERROR_CODIFICADOR_FALLO
            || errorCode == ERROR_FORMATO_NO_SOPORTADO;
    }

    // Dado el intento que falló y su errorCode, el siguiente intento. null = no hay más: se rechaza.
    static Intento siguiente(int intentoQueFallo, int errorCode) {
        if (!esErrorDelCodificador(errorCode)) return null;
        if (intentoQueFallo == 1) return new Intento(2, BITRATE_INTENTO_2, true, 0);
        if (intentoQueFallo == 2) return new Intento(3, BITRATE_INTENTO_3, true, LADO_CORTO_INTENTO_3);
        return null;
    }

    // El tamaño de salida cuando el intento pide un lado corto: { ancho, alto } de la toma vista
    // DERECHA. ancho y alto son los del archivo -como los da MediaMetadataRetriever, sin girar- y
    // rotacion la del archivo. Media3 gira el cuadro antes de los efectos -VideoSampleExporter,
    // applyDecoderRotation-, así que el tamaño se calcula ya girado: una toma de 1920x1080 con
    // rotación 90 sale de pie, 720x1280, no 405x720. No agranda: si el lado corto ya es igual o
    // menor, queda el tamaño de la toma. El lado largo se redondea a par: los codificadores piden
    // tamaños pares. null si no se conoce el tamaño de la toma.
    static int[] tamanoDeSalida(int ancho, int alto, int rotacion, int ladoCorto) {
        if (ancho <= 0 || alto <= 0) return null;
        int giro = ((rotacion % 360) + 360) % 360;
        int w = (giro == 90 || giro == 270) ? alto : ancho;
        int h = (giro == 90 || giro == 270) ? ancho : alto;
        int corto = Math.min(w, h);
        if (ladoCorto <= 0 || corto <= ladoCorto) return new int[] { w, h };
        if (w <= h) return new int[] { ladoCorto, par((double) h * ladoCorto / w) };
        return new int[] { par((double) w * ladoCorto / h), ladoCorto };
    }

    // El par más cercano.
    static int par(double x) {
        return (int) Math.round(x / 2.0) * 2;
    }
}
