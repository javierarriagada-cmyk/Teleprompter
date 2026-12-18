package com.sigoteleprompter.app;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

// EL REINTENTO DEL GUARDADO -18-12-2026-. Qué hace exportarToma cuando Transformer falla: el
// siguiente intento según el que falló y su errorCode, y el tamaño del intento 3. Java puro
// -ReintentoDeGuardado-: corre en la JVM sin teléfono. Solo lógica, nada de pantalla.
public class ReintentoDeGuardadoTest {

    // El A10 de Test Lab: el codificador no arranca con la configuración de siempre.
    @Test
    public void falla_el_1_con_4001_va_el_2_a_8_mbps_sin_rendimiento_mismo_tamano() {
        ReintentoDeGuardado.Intento i = ReintentoDeGuardado.siguiente(1, 4001);
        assertNotNull(i);
        assertEquals(2, i.numero);
        assertEquals(8_000_000, i.bitrate);
        assertTrue(i.sinParametrosDeRendimiento);
        assertEquals(0, i.ladoCorto);
    }

    @Test
    public void falla_el_2_con_4003_va_el_3_a_5_mbps_lado_corto_720() {
        ReintentoDeGuardado.Intento i = ReintentoDeGuardado.siguiente(2, 4003);
        assertNotNull(i);
        assertEquals(3, i.numero);
        assertEquals(5_000_000, i.bitrate);
        assertTrue(i.sinParametrosDeRendimiento);
        assertEquals(720, i.ladoCorto);
    }

    // 4002 también es del codificador: reintenta igual.
    @Test
    public void falla_el_1_con_4002_tambien_reintenta() {
        ReintentoDeGuardado.Intento i = ReintentoDeGuardado.siguiente(1, 4002);
        assertNotNull(i);
        assertEquals(2, i.numero);
    }

    @Test
    public void falla_el_3_con_4001_no_hay_mas() {
        assertNull(ReintentoDeGuardado.siguiente(3, 4001));
    }

    // Cualquier error que no sea del codificador se rechaza al primer intento, como antes.
    @Test
    public void falla_el_1_con_un_error_que_no_es_del_codificador_no_hay_mas() {
        assertNull(ReintentoDeGuardado.siguiente(1, 7000));
        assertNull(ReintentoDeGuardado.siguiente(1, 4000));
        assertNull(ReintentoDeGuardado.siguiente(1, 4004));
        assertNull(ReintentoDeGuardado.siguiente(1, 1000));
        assertNull(ReintentoDeGuardado.siguiente(2, 7000));
    }

    @Test
    public void los_errores_del_codificador() {
        assertTrue(ReintentoDeGuardado.esErrorDelCodificador(4001));
        assertTrue(ReintentoDeGuardado.esErrorDelCodificador(4002));
        assertTrue(ReintentoDeGuardado.esErrorDelCodificador(4003));
        assertFalse(ReintentoDeGuardado.esErrorDelCodificador(4000));
        assertFalse(ReintentoDeGuardado.esErrorDelCodificador(4004));
        assertFalse(ReintentoDeGuardado.esErrorDelCodificador(7000));
    }

    // El primero es el de siempre: el bitrate que se le pasa, con los parámetros de rendimiento.
    @Test
    public void el_primero_es_el_de_siempre() {
        ReintentoDeGuardado.Intento i = ReintentoDeGuardado.primero(12_000_000);
        assertEquals(1, i.numero);
        assertEquals(12_000_000, i.bitrate);
        assertFalse(i.sinParametrosDeRendimiento);
        assertEquals(0, i.ladoCorto);
    }

    // Una toma de pie guardada acostada con rotación 90 sale de pie.
    @Test
    public void toma_de_pie_1920x1080_rotacion_90_sale_720x1280() {
        assertArrayEquals(new int[] { 720, 1280 }, ReintentoDeGuardado.tamanoDeSalida(1920, 1080, 90, 720));
        assertArrayEquals(new int[] { 720, 1280 }, ReintentoDeGuardado.tamanoDeSalida(1920, 1080, 270, 720));
    }

    @Test
    public void toma_acostada_1920x1080_rotacion_0_sale_1280x720() {
        assertArrayEquals(new int[] { 1280, 720 }, ReintentoDeGuardado.tamanoDeSalida(1920, 1080, 0, 720));
        assertArrayEquals(new int[] { 1280, 720 }, ReintentoDeGuardado.tamanoDeSalida(1920, 1080, 180, 720));
    }

    // De pie sin rotación -el archivo ya viene de pie-.
    @Test
    public void toma_de_pie_1080x1920_rotacion_0_sale_720x1280() {
        assertArrayEquals(new int[] { 720, 1280 }, ReintentoDeGuardado.tamanoDeSalida(1080, 1920, 0, 720));
    }

    @Test
    public void toma_de_1280x720_no_se_agranda() {
        assertArrayEquals(new int[] { 1280, 720 }, ReintentoDeGuardado.tamanoDeSalida(1280, 720, 0, 720));
        assertArrayEquals(new int[] { 640, 480 }, ReintentoDeGuardado.tamanoDeSalida(640, 480, 0, 720));
        assertArrayEquals(new int[] { 480, 640 }, ReintentoDeGuardado.tamanoDeSalida(640, 480, 90, 720));
    }

    // 1080x1922: 1922 * 720 / 1080 = 1281,3 -> 1282. 1080x1921: 1280,7 -> 1280. Nunca impar.
    @Test
    public void un_tamano_impar_al_escalar_se_redondea_a_par() {
        assertArrayEquals(new int[] { 720, 1282 }, ReintentoDeGuardado.tamanoDeSalida(1080, 1922, 0, 720));
        assertArrayEquals(new int[] { 720, 1280 }, ReintentoDeGuardado.tamanoDeSalida(1080, 1921, 0, 720));
        assertArrayEquals(new int[] { 1282, 720 }, ReintentoDeGuardado.tamanoDeSalida(1080, 1922, 90, 720));
        int[] t = ReintentoDeGuardado.tamanoDeSalida(1088, 2341, 0, 720);
        assertEquals(720, t[0]);
        assertEquals(0, t[1] % 2);
    }

    // Sin tamaño conocido -MediaMetadataRetriever no lo dio- no hay cuenta.
    @Test
    public void sin_tamano_de_la_toma_no_hay_cuenta() {
        assertNull(ReintentoDeGuardado.tamanoDeSalida(0, 1080, 0, 720));
        assertNull(ReintentoDeGuardado.tamanoDeSalida(1920, 0, 90, 720));
    }
}
