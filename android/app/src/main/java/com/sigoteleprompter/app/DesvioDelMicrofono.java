package com.sigoteleprompter.app;

import java.util.ArrayList;
import java.util.List;

// CUÁNTO SE CORRE LA HORA DEL AUDIO -estilos y filtros, 24-12-2026-.
//
// Las palabras salen de Vosk en segundos desde el principio del audio, y ese principio se anota al volver de
// startRecording(). Pero el primer sonido no se capta en ese instante, y el sistema puede cortar el audio un momento
// cuando parte la cámara. En el moto g86, en doce tomas, el subtítulo quedaba entre 30 y 250 ms ADELANTE de la voz, y
// distinto cada vez: no sirve sumar un número fijo. AudioRecord.getTimestamp() entrega la hora en que se captó cada
// muestra; con ella el error queda bajo 100 ms: de 30 a 40 cuando el micrófono se reabrió, unos 90 cuando no.
//
// Aquí se guarda desde qué milisegundo del audio vale cada desvío. Lo usan solo los subtítulos y las pausas del video
// -registroVoz.ts, anotarPalabras-: el motor que sigue la lectura recibe los mismos tiempos de siempre.
final class DesvioDelMicrofono {
    // Menos que esto es el temblor de la medida, de 1 o 2 ms.
    static final long CAMBIO_MINIMO_MS = 8;
    // Fuera de esto es un dato malo del teléfono.
    static final long MINIMO_MS = -500;
    static final long MAXIMO_MS = 5000;

    private final List<long[]> tramos = new ArrayList<>();

    // Cuánto más tarde se captó de verdad la última muestra leída, en ms. ahoraEpochMs y ahoraNano son el mismo
    // instante en los dos relojes; cuadro y cuadroNano, lo que entrega getTimestamp; leidos, los cuadros leídos de ESTE
    // AudioRecord; audioFinEpochMs, la hora que se le suponía a la última muestra.
    static long calcular(long ahoraEpochMs, long ahoraNano, long cuadro, long cuadroNano, long leidos, int frecuencia, long audioFinEpochMs) {
        long captada = ahoraEpochMs - (ahoraNano - cuadroNano) / 1_000_000L + (leidos - cuadro) * 1000L / frecuencia;
        return captada - audioFinEpochMs;
    }

    // Devuelve false si el dato no sirve; quien llama lo dice.
    boolean anotar(long desdeAudioMs, long desvioMs) {
        if (desvioMs < MINIMO_MS || desvioMs > MAXIMO_MS) return false;
        if (tramos.isEmpty()) {
            // El primero vale desde el principio: se mide un poco después de partir.
            tramos.add(new long[] { 0, desvioMs });
            return true;
        }
        long[] ultimo = tramos.get(tramos.size() - 1);
        if (Math.abs(desvioMs - ultimo[1]) < CAMBIO_MINIMO_MS) return true;
        tramos.add(new long[] { desdeAudioMs, desvioMs });
        return true;
    }

    List<long[]> tramos() {
        return tramos;
    }
}
