package com.sigoteleprompter.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class DesvioDelMicrofonoTest {
    // Un audio de 1 s que se suponía terminado en 11.000 y se captó 143 ms después.
    @Test
    public void calculaLaHoraDeCaptura() {
        // El cuadro 8.000 -medio segundo- se captó 100 ms antes de ahora; faltan otros 500 ms hasta el 16.000.
        assertEquals(143, DesvioDelMicrofono.calcular(10_743, 5_000_000_000L, 8_000, 4_900_000_000L, 16_000, 16_000, 11_000));
    }

    @Test
    public void elPrimeroValeDesdeElPrincipioYElTemblorNoAbreOtroTramo() {
        DesvioDelMicrofono d = new DesvioDelMicrofono();
        assertTrue(d.anotar(20, 92));
        assertTrue(d.anotar(120, 91));
        assertTrue(d.anotar(1_900, 394));
        assertEquals(2, d.tramos().size());
        assertEquals(0, d.tramos().get(0)[0]);
        assertEquals(1_900, d.tramos().get(1)[0]);
        assertEquals(394, d.tramos().get(1)[1]);
    }

    @Test
    public void unDatoMaloNoEntra() {
        DesvioDelMicrofono d = new DesvioDelMicrofono();
        assertFalse(d.anotar(20, 60_000));
        assertFalse(d.anotar(20, -60_000));
        assertTrue(d.tramos().isEmpty());
    }
}
