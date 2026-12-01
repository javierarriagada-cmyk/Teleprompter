package com.sigoteleprompter.app;

// TRAMOS QUE TRAEN AUDIO -C10, 01-12-2026-. En el moto g86, una toma de 6 s con una pausa no
// se guardó: «Muxer error». Al guardar, exportarToma arma un EditedMediaItem por cada tramo
// que queda -ExportadorDeTomas.composicionConTramos-. En el g86 el último tramo empezaba en
// ~6,0 s y no traía ninguna muestra de audio: Media3 no creó decodificador de audio para él
// y se quedó esperando audio que no existe. A los 10 s el muxer abortó.
//
// La toma C10 tiene un video de 6,06 s y un audio de 6,037 s. Las muestras de audio son de
// 21,3 ms -1024 a 48 kHz- y la última empieza en 6,031 s. Reproducido en el emulador con la
// APK de main 955843b y la misma toma, la receta se mandó directo a exportarToma, sin filtro
// ni marca -el filtro no tiene nada que ver-:
//   [0-3000, 6000-6060], [0-3000, 6020-6060] y [0-3000, 6030-6060]  guardan
//   [0-3000, 6035-6060], [0-3000, 6040-6060] y [0-3000, 6045-6100]  Muxer error
//   [0-3000, 3500-3510]  guarda: un tramo de 10 ms, más corto que una muestra, en medio
//   [0-3000, 6025-6035]  guarda: 10 ms que alcanzan a tocar la última muestra
// El borde es la última muestra de audio: un tramo que empieza después de ella no tiene
// audio y cuelga la exportación.
//
// El caso al revés NO falla. Con una copia de la C10 con el video cortado en 5,83 s y el
// audio entero hasta 6,037 s, [0-3000, 5700-6030] y [0-3000, 5850-6030] -un tramo sin
// ningún cuadro de video- guardan. No se toca el lado del video: recortarlo cortaría voz.
//
// Esta función deja solo los tramos que empiezan antes de finAudioMs - cuadroAudioMs.
// Con la C10 eso es 6037 - 21 = 6016. Es un cuadro de audio de margen: así cada tramo
// trae al menos una muestra entera, sin depender de cómo redondee Media3. Lo que se
// pierde son, como mucho, unos 45 ms de video sin voz al final. No recorta el final de
// ningún tramo. finAudioMs <= 0 significa que la toma no tiene audio: los tramos quedan
// tal cual. Devuelve también lo que sacó, para el registro SigoGuardar.
final class TramosConAudio {
    private TramosConAudio() {}

    static final class Resultado {
        final long[][] queda;
        final long[][] saco;

        Resultado(long[][] queda, long[][] saco) {
            this.queda = queda;
            this.saco = saco;
        }
    }

    static Resultado tramosConAudio(long[][] tramosMs, long finAudioMs, long cuadroAudioMs) {
        if (tramosMs == null || finAudioMs <= 0) {
            return new Resultado(tramosMs, new long[0][]);
        }
        long borde = finAudioMs - cuadroAudioMs;
        int nQueda = 0;
        int nSaco = 0;
        for (long[] t : tramosMs) {
            if (t[0] < borde) nQueda++;
            else nSaco++;
        }
        if (nSaco == 0) return new Resultado(tramosMs, new long[0][]);
        long[][] queda = new long[nQueda][];
        long[][] saco = new long[nSaco][];
        int iQ = 0;
        int iS = 0;
        for (long[] t : tramosMs) {
            long[] copia = new long[] { t[0], t[1] };
            if (t[0] < borde) queda[iQ++] = copia;
            else saco[iS++] = copia;
        }
        return new Resultado(queda, saco);
    }
}
