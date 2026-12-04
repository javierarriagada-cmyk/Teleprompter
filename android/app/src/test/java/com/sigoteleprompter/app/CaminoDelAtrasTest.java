package com.sigoteleprompter.app;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

// QUIÉN DECIDE EL ATRÁS -A10, 02-12-2026-: la regla de CaminoDelAtras. Java puro, corre en la JVM sin teléfono.
// El primer caso es el del Galaxy A10 -Android 10, SDK 29-: la web con Ajustes abierto y el callback del nativo
// todavía inactivo. Antes del arreglo ese atrás lo decidía el despachador y salía al inicio.
public class CaminoDelAtrasTest {

    // Android 10 con la web escuchando: directo a la web, aunque el último aviso haya dejado el callback inactivo.
    @Test
    public void android10_con_la_web_escuchando_va_directo_a_la_web() {
        assertTrue(CaminoDelAtras.directoALaWeb(29, true));
    }

    // Android 11 y 12 -SDK 30 a 32-: igual, tampoco hay gesto predictivo.
    @Test
    public void android11_y_12_van_directo_a_la_web() {
        assertTrue(CaminoDelAtras.directoALaWeb(30, true));
        assertTrue(CaminoDelAtras.directoALaWeb(31, true));
        assertTrue(CaminoDelAtras.directoALaWeb(32, true));
    }

    // Desde Android 13 -SDK 33, el S25 está en 36- sigue el callback con el aviso: el sistema lo necesita antes
    // del gesto para animar la vuelta al inicio.
    @Test
    public void desde_android13_decide_el_callback() {
        assertFalse(CaminoDelAtras.directoALaWeb(33, true));
        assertFalse(CaminoDelAtras.directoALaWeb(34, true));
        assertFalse(CaminoDelAtras.directoALaWeb(36, true));
    }

    // Si la web todavía no escucha -arranque-, decide el despachador de siempre, también en Android 10.
    @Test
    public void sin_la_web_escuchando_decide_el_despachador() {
        assertFalse(CaminoDelAtras.directoALaWeb(29, false));
        assertFalse(CaminoDelAtras.directoALaWeb(36, false));
    }
}
