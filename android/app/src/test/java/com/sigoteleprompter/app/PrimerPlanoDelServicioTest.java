// C12, 03-12-2026: el primer plano del servicio de micrófono de la ventana flotante, sin Android.
package com.sigoteleprompter.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.junit.Test;

// Android cierra la app con ForegroundServiceDidNotStartInTimeException si un startForegroundService no termina en
// startForeground. Cada prueba lleva el REGISTRO de lo que hizo el servicio, en orden: lo que importa es que
// startForeground vaya primero y que ningún camino termine sin él. Cada una se verificó ROMPIENDO el mecanismo -ver el PR-.
public class PrimerPlanoDelServicioTest {
    static final class Registro implements PrimerPlanoDelServicio.Servicio {
        final List<String> hechas = new ArrayList<>();
        Exception falla;
        @Override public void entrarAPrimerPlano() throws Exception {
            hechas.add("startForeground");
            if (falla != null) throw falla;
        }
        @Override public void salirDePrimerPlano() { hechas.add("stopForeground"); }
        @Override public void detener(int startId) { hechas.add("stopSelf " + startId); }
    }

    // La lectura de «¿la sesión sirve?» queda en el mismo registro, para ver que ocurre DESPUÉS de startForeground.
    static java.util.function.BooleanSupplier mira(Registro r, String que, boolean valor) {
        return () -> { r.hechas.add(que); return valor; };
    }

    @Test public void sesionCerradaEntreElPedidoYLaLlegada_igualEntraAPrimerPlano_yDespuesSeDetiene() {
        // Camino a del informe: la sesión se cerró -por ejemplo porque mostrarWeb falló- antes de onStartCommand.
        PrimerPlanoDelServicio p = new PrimerPlanoDelServicio();
        Registro r = new Registro();
        p.pedidoEnviado(7);
        PrimerPlanoDelServicio.Resultado res = p.alLlegarElPedido(7, 3, mira(r, "esActual", false), mira(r, "seEsperaOtra", false), r);
        assertEquals(PrimerPlanoDelServicio.Resultado.DESCARTADO, res);
        assertEquals(Arrays.asList("startForeground", "esActual", "seEsperaOtra", "stopForeground", "stopSelf 3"), r.hechas);
    }

    @Test public void sesionVigente_quedaEnPrimerPlanoSinDetenerse() {
        PrimerPlanoDelServicio p = new PrimerPlanoDelServicio();
        Registro r = new Registro();
        p.pedidoEnviado(7);
        assertEquals(PrimerPlanoDelServicio.Resultado.ACTIVO, p.alLlegarElPedido(7, 1, mira(r, "esActual", true), mira(r, "seEsperaOtra", false), r));
        assertEquals(Arrays.asList("startForeground", "esActual"), r.hechas);
    }

    @Test public void pedidoViejoConOtraSesionEsperando_entraPeroNoBajaElPrimerPlanoDeLaNueva() {
        PrimerPlanoDelServicio p = new PrimerPlanoDelServicio();
        Registro r = new Registro();
        p.pedidoEnviado(7);
        p.pedidoEnviado(8);
        assertEquals(PrimerPlanoDelServicio.Resultado.DESCARTADO_PARA_OTRA, p.alLlegarElPedido(7, 1, mira(r, "esActual", false), mira(r, "seEsperaOtra", true), r));
        assertEquals(Arrays.asList("startForeground", "esActual", "seEsperaOtra"), r.hechas);
        // El pedido de la nueva sigue en camino: la sesión nueva no debe poder detener todavía.
        assertTrue(p.hayPedidoEnCamino());
    }

    @Test public void pedidoSinSesion_intentNuloOMenosUno_tambienEntraAPrimerPlano() {
        // onStartCommand puede recibir un intent nulo: aun así hay un startForegroundService que responder.
        PrimerPlanoDelServicio p = new PrimerPlanoDelServicio();
        Registro r = new Registro();
        assertEquals(PrimerPlanoDelServicio.Resultado.DESCARTADO, p.alLlegarElPedido(-1, 1, () -> false, () -> false, r));
        assertEquals("startForeground", r.hechas.get(0));
    }

    @Test public void siStartForegroundFalla_seIntentoYSeDice() {
        // Camino b: el catch. Falla el tipo o falta el permiso: no se puede arreglar desde el servicio, pero tiene que
        // haberse intentado primero y quedar el motivo.
        PrimerPlanoDelServicio p = new PrimerPlanoDelServicio();
        Registro r = new Registro();
        r.falla = new SecurityException("sin RECORD_AUDIO");
        p.pedidoEnviado(7);
        assertEquals(PrimerPlanoDelServicio.Resultado.FALLO, p.alLlegarElPedido(7, 2, mira(r, "esActual", true), mira(r, "seEsperaOtra", false), r));
        assertEquals(Arrays.asList("startForeground", "stopSelf 2"), r.hechas);
        assertTrue(p.ultimoError().contains("sin RECORD_AUDIO"));
    }

    @Test public void conUnPedidoEnCamino_laSesionNoPuedeLlamarAStopService() {
        // Camino c, el de la apertura que falla: abrir() pide el servicio y cerrar() lo detiene en el mismo turno.
        PrimerPlanoDelServicio p = new PrimerPlanoDelServicio();
        assertFalse(p.hayPedidoEnCamino());
        p.pedidoEnviado(7);
        assertTrue(p.hayPedidoEnCamino());
        Registro r = new Registro();
        p.alLlegarElPedido(7, 1, () -> true, () -> false, r);
        assertFalse(p.hayPedidoEnCamino());
    }

    @Test public void unPedidoNuevoVuelveAMarcarElCamino_yLaLlegadaDeUnoViejoNoLoBorra() {
        PrimerPlanoDelServicio p = new PrimerPlanoDelServicio();
        Registro r = new Registro();
        p.pedidoEnviado(7);
        p.alLlegarElPedido(7, 1, () -> true, () -> false, r);
        p.pedidoEnviado(8);
        assertTrue(p.hayPedidoEnCamino());
        // Llega de nuevo el 7 -un reenvío-: el 8 sigue en camino.
        p.alLlegarElPedido(7, 2, () -> false, () -> true, new Registro());
        assertTrue(p.hayPedidoEnCamino());
        p.alLlegarElPedido(8, 3, () -> true, () -> false, new Registro());
        assertFalse(p.hayPedidoEnCamino());
    }

    @Test public void siElServicioSeDestruye_ningunPedidoSigueEnCamino() {
        PrimerPlanoDelServicio p = new PrimerPlanoDelServicio();
        p.pedidoEnviado(7);
        p.alDestruirse();
        assertFalse(p.hayPedidoEnCamino());
    }

    @Test public void siLaVentanaNoAbre_elServicioNoSePide() {
        // Camino c por mostrarWeb: la ventana falla, no se pidió nada y por tanto cerrar() no tiene nada que bajar.
        List<String> hechas = new ArrayList<>();
        try {
            PrimerPlanoDelServicio.abrirYLuegoPedir(() -> { hechas.add("ventana"); throw new IllegalStateException("sin WindowManager"); }, true, () -> hechas.add("servicio"));
            fail("la falla de la ventana tenía que llegar a quien llamó");
        } catch (IllegalStateException esperada) {
            assertEquals(Arrays.asList("ventana"), hechas);
        }
    }

    @Test public void conLaVentanaAbierta_elServicioSePideDespues() {
        List<String> hechas = new ArrayList<>();
        assertTrue(PrimerPlanoDelServicio.abrirYLuegoPedir(() -> hechas.add("ventana"), true, () -> hechas.add("servicio")));
        assertEquals(Arrays.asList("ventana", "servicio"), hechas);
        hechas.clear();
        assertFalse(PrimerPlanoDelServicio.abrirYLuegoPedir(() -> hechas.add("ventana"), false, () -> hechas.add("servicio")));
        assertEquals(Arrays.asList("ventana"), hechas);
    }

    @Test public void sinPermisoDeMicrofono_enAndroid14OMas_noSePideElServicio() {
        assertFalse(PrimerPlanoDelServicio.sePuedePedir(34, false));
        assertFalse(PrimerPlanoDelServicio.sePuedePedir(35, false));
        assertTrue(PrimerPlanoDelServicio.sePuedePedir(35, true));
        // Antes de Android 14 la falta del permiso no lanza en startForeground: se pide como siempre.
        assertTrue(PrimerPlanoDelServicio.sePuedePedir(29, false));
        assertTrue(PrimerPlanoDelServicio.sePuedePedir(33, false));
    }
}
