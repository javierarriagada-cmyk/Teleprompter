package com.sigoteleprompter.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertSame;
import static org.junit.Assert.assertTrue;

import java.util.Arrays;
import org.junit.Test;

// C10, 01-12-2026: tramosConAudio, con los números de la toma C10. finAudioMs = 6037 y
// cuadroAudioMs = 22 -1024 * 1000 / 48000, redondeado hacia arriba- salvo que se diga
// otra cosa. Los tres casos que en el emulador dieron Muxer error quedan en [0-3000].
public class TramosConAudioTest {

    private static final long FIN = 6037;
    private static final long CUADRO = 22;

    private static TramosConAudio.Resultado filtrar(long[][] tramos) {
        return TramosConAudio.tramosConAudio(tramos, FIN, CUADRO);
    }

    private static void assertTramos(long[][] esperado, long[][] actual) {
        assertTrue(
            "esperado " + Arrays.deepToString(esperado) + " y salió " + Arrays.deepToString(actual),
            Arrays.deepEquals(esperado, actual)
        );
    }

    @Test
    public void tramoQueAlcanzaLaUltimaMuestraQuedaIgual() {
        long[][] tramos = new long[][]{{0, 3000}, {6000, 6060}};
        TramosConAudio.Resultado r = filtrar(tramos);
        assertTramos(new long[][]{{0, 3000}, {6000, 6060}}, r.queda);
        assertEquals(0, r.saco.length);
        assertSame(tramos, r.queda);
    }

    @Test
    public void losTresQueFallaronEnElEmuladorQuedanSinElUltimo() {
        long[][] a = new long[][]{{0, 3000}, {6035, 6060}};
        long[][] b = new long[][]{{0, 3000}, {6040, 6060}};
        long[][] c = new long[][]{{0, 3000}, {6045, 6100}};
        TramosConAudio.Resultado ra = filtrar(a);
        TramosConAudio.Resultado rb = filtrar(b);
        TramosConAudio.Resultado rc = filtrar(c);
        assertTramos(new long[][]{{0, 3000}}, ra.queda);
        assertTramos(new long[][]{{6035, 6060}}, ra.saco);
        assertTramos(new long[][]{{0, 3000}}, rb.queda);
        assertTramos(new long[][]{{6040, 6060}}, rb.saco);
        assertTramos(new long[][]{{0, 3000}}, rc.queda);
        assertTramos(new long[][]{{6045, 6100}}, rc.saco);
    }

    @Test
    public void elBordeConElMargenSeSaca() {
        TramosConAudio.Resultado r = filtrar(new long[][]{{0, 3000}, {6016, 6060}});
        assertTramos(new long[][]{{0, 3000}}, r.queda);
        assertTramos(new long[][]{{6016, 6060}}, r.saco);
    }

    @Test
    public void unTramoCortoEnMedioNoSeToca() {
        long[][] tramos = new long[][]{{0, 3000}, {3500, 3510}};
        TramosConAudio.Resultado r = filtrar(tramos);
        assertTramos(new long[][]{{0, 3000}, {3500, 3510}}, r.queda);
        assertEquals(0, r.saco.length);
        assertSame(tramos, r.queda);
    }

    @Test
    public void sinCortesQuedaIgual() {
        long[][] tramos = new long[][]{{0, 6060}};
        TramosConAudio.Resultado r = filtrar(tramos);
        assertTramos(new long[][]{{0, 6060}}, r.queda);
        assertEquals(0, r.saco.length);
        assertSame(tramos, r.queda);
    }

    @Test
    public void sinAudioLosTramosQuedanTalCual() {
        long[][] tramos = new long[][]{{0, 3000}, {6035, 6060}};
        TramosConAudio.Resultado r = TramosConAudio.tramosConAudio(tramos, 0, CUADRO);
        assertTramos(new long[][]{{0, 3000}, {6035, 6060}}, r.queda);
        assertEquals(0, r.saco.length);
        assertSame(tramos, r.queda);
    }

    @Test
    public void unSoloTramoDespuesDelAudioQuedaVacio() {
        TramosConAudio.Resultado r = filtrar(new long[][]{{6035, 6060}});
        assertEquals(0, r.queda.length);
        assertTramos(new long[][]{{6035, 6060}}, r.saco);
    }

    @Test
    public void laCopiaConElVideoCortoQuedaIgual() {
        long[][] tramos = new long[][]{{0, 3000}, {5850, 6030}};
        TramosConAudio.Resultado r = filtrar(tramos);
        assertTramos(new long[][]{{0, 3000}, {5850, 6030}}, r.queda);
        assertEquals(0, r.saco.length);
        assertSame(tramos, r.queda);
    }
}
