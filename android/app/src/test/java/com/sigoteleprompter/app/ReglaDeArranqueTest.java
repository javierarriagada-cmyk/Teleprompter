package com.sigoteleprompter.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

// LA REGLA DE LA CAPA DE LA APERTURA -apertura, 22-12-2026-: cuándo parte la animación y cuándo se va la capa.
// Java puro, corre en la JVM sin teléfono, como CaminoDelAtrasTest. Los tiempos van en ms desde que se creó la capa.
public class ReglaDeArranqueTest {
    private static final ReglaDeArranque.Accion NINGUNA = ReglaDeArranque.Accion.NINGUNA;
    private static final ReglaDeArranque.Accion PARTIR = ReglaDeArranque.Accion.PARTIR;
    private static final ReglaDeArranque.Accion PARTIR_DE_NUEVO = ReglaDeArranque.Accion.PARTIR_DE_NUEVO;
    private static final ReglaDeArranque.Accion MOSTRAR_FORMADA = ReglaDeArranque.Accion.MOSTRAR_FORMADA;
    private static final ReglaDeArranque.Accion PEDIR = ReglaDeArranque.Accion.PEDIR_PAGINA_PINTADA;
    private static final ReglaDeArranque.Accion QUITAR = ReglaDeArranque.Accion.QUITAR;

    private static ReglaDeArranque normal() {
        ReglaDeArranque r = new ReglaDeArranque(0, true, false);
        assertEquals(NINGUNA, r.alMontarse());
        return r;
    }

    // El camino de siempre: Android entrega su pantalla, la animación parte, termina, la web avisa, la página se
    // pinta y la capa se va.
    @Test
    public void la_capa_se_va_solo_con_animacion_terminada_web_lista_y_pagina_pintada() {
        ReglaDeArranque r = normal();
        r.alPrimerCuadro(50);
        assertEquals(PARTIR, r.alSalirLaPantallaDeAndroid());
        assertEquals(NINGUNA, r.alAvisarLaWeb());
        assertFalse(r.quitada());
        assertEquals(PEDIR, r.alTerminarLaAnimacion());
        assertEquals(QUITAR, r.alPintarseLaPagina(r.pedidoActual()));
        assertTrue(r.quitada());
    }

    // La web avisa después de que terminó la animación: recién ahí se pide la página pintada.
    @Test
    public void la_web_tarde_pide_la_pagina_al_avisar() {
        ReglaDeArranque r = normal();
        r.alSalirLaPantallaDeAndroid();
        assertEquals(NINGUNA, r.alTerminarLaAnimacion());
        assertEquals(PEDIR, r.alAvisarLaWeb());
        assertEquals(QUITAR, r.alPintarseLaPagina(r.pedidoActual()));
    }

    // Sin la página pintada la capa no se va, aunque estén las otras dos.
    @Test
    public void sin_pagina_pintada_la_capa_espera() {
        ReglaDeArranque r = normal();
        r.alSalirLaPantallaDeAndroid();
        r.alAvisarLaWeb();
        r.alTerminarLaAnimacion();
        assertFalse(r.quitada());
    }

    // Sin la salida de Android, la animación parte sola a los 700 ms del PRIMER CUADRO, no de la creación.
    @Test
    public void sin_salida_parte_a_los_700_del_primer_cuadro() {
        ReglaDeArranque r = normal();
        assertEquals(-1, r.msHastaPartirSola(0));
        r.alPrimerCuadro(400);
        assertEquals(700, r.msHastaPartirSola(400));
        assertEquals(NINGUNA, r.alCumplirseLaEsperaSinSalida(1099));
        assertEquals(PARTIR, r.alCumplirseLaEsperaSinSalida(1100));
        assertEquals(NINGUNA, r.alCumplirseLaEsperaSinSalida(1200));
    }

    // Si la salida llega después de que partió sola, vuelve a cero: estaba tapada, no la vio nadie. Y un fin de la
    // vuelta anterior ya contado no basta: hay que esperar el fin de la nueva.
    @Test
    public void la_salida_tarde_vuelve_a_partir() {
        ReglaDeArranque r = normal();
        r.alPrimerCuadro(0);
        assertEquals(PARTIR, r.alCumplirseLaEsperaSinSalida(700));
        r.alAvisarLaWeb();
        assertEquals(PEDIR, r.alTerminarLaAnimacion());
        long pedidoViejo = r.pedidoActual();
        assertEquals(PARTIR_DE_NUEVO, r.alSalirLaPantallaDeAndroid());
        // La respuesta del pedido de antes de volver a partir no cuenta, ni antes ni después del fin de la nueva.
        assertEquals(NINGUNA, r.alPintarseLaPagina(pedidoViejo));
        assertFalse(r.quitada());
        assertEquals(PEDIR, r.alTerminarLaAnimacion());
        assertEquals(NINGUNA, r.alPintarseLaPagina(pedidoViejo));
        assertFalse(r.quitada());
        assertEquals(QUITAR, r.alPintarseLaPagina(r.pedidoActual()));
    }

    // Con las animaciones del teléfono apagadas, la marca sale formada y nadie espera un aviso de fin.
    @Test
    public void animaciones_apagadas_formada_sin_esperar() {
        ReglaDeArranque r = new ReglaDeArranque(0, false, false);
        assertEquals(MOSTRAR_FORMADA, r.alMontarse());
        assertEquals(NINGUNA, r.alSalirLaPantallaDeAndroid());
        r.alPrimerCuadro(0);
        assertEquals(NINGUNA, r.alCumplirseLaEsperaSinSalida(800));
        assertEquals(PEDIR, r.alAvisarLaWeb());
        assertEquals(QUITAR, r.alPintarseLaPagina(r.pedidoActual()));
    }

    // La actividad recreada en plena apertura: la animación no se repite.
    @Test
    public void recreada_formada_sin_repetir() {
        ReglaDeArranque r = new ReglaDeArranque(0, true, true);
        assertEquals(MOSTRAR_FORMADA, r.alMontarse());
        assertEquals(NINGUNA, r.alSalirLaPantallaDeAndroid());
        assertEquals(NINGUNA, r.alTerminarLaAnimacion());
        assertEquals(PEDIR, r.alAvisarLaWeb());
    }

    // El tope: a los 8 s la capa se va aunque la página no conteste. Una sola vez.
    @Test
    public void el_tope_quita_la_capa_a_los_8_s() {
        ReglaDeArranque r = new ReglaDeArranque(1000, true, false);
        r.alMontarse();
        assertEquals(8000, ReglaDeArranque.MS_TOPE);
        assertEquals(8000, r.msHastaElTope(1000));
        assertEquals(NINGUNA, r.alLlegarElTope(8999));
        assertEquals(QUITAR, r.alLlegarElTope(9000));
        assertEquals(NINGUNA, r.alLlegarElTope(9500));
        assertEquals(NINGUNA, r.alAvisarLaWeb());
    }

    // Quitada, nada la vuelve a poner ni la vuelve a quitar.
    @Test
    public void quitada_no_hace_nada_mas() {
        ReglaDeArranque r = normal();
        r.alSalirLaPantallaDeAndroid();
        r.alAvisarLaWeb();
        r.alTerminarLaAnimacion();
        assertEquals(QUITAR, r.alPintarseLaPagina(r.pedidoActual()));
        assertEquals(NINGUNA, r.alSalirLaPantallaDeAndroid());
        assertEquals(NINGUNA, r.alPintarseLaPagina(r.pedidoActual()));
        assertEquals(NINGUNA, r.alLlegarElTope(100000));
    }
}
