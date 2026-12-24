package com.sigoteleprompter.app;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import org.junit.Test;

// TAREA 96 -05-10-2026-: EL FILTRO EN LA RECETA, del lado de Java. Como en RecetaExportacionTest, se
// prueba desdeValores -Java puro- y no desdeJson -org.json es un esqueleto en JUnit-. Las reglas son
// las de validarReceta en TypeScript: un tono que es texto y 16 números finitos.
// -subtítulos y color, 24-12-2026, parte 2- El estilo de estas pruebas pasó de «amarillo» a «limpio».
public class RecetaFiltroTest {
    // Cálido por columnas, como lo arma lib/filtros.ts -matrizParaMedia3-.
    private static final float[] CALIDO = {
        1.06f, 0, 0, 0,
        0, 1f, 0, 0,
        0, 0, 0.92f, 0,
        0, 0, 0, 1f
    };
    private static final float[] IDENTIDAD = {
        1f, 0, 0, 0,
        0, 1f, 0, 0,
        0, 0, 1f, 0,
        0, 0, 0, 1f
    };

    // -subtítulos y color, 24-12-2026, parte 3- EL FILTRO CON INTENSIDAD: la matriz de 3 filas de 4 de tonos.json, tres
    // curvas de 33 puntos entre 0 y 1 y una intensidad mayor que 0 y hasta 1 -las reglas de validarReceta-. Antes:
    // @Test
    // public void conFiltroValidoSeLeeYNoEsCopia() {
    //     RecetaExportacion r = RecetaExportacion.desdeValores(1, "no", "[]", 0, null, "calido", CALIDO);
    //     assertTrue(r.hayFiltro());
    //     assertEquals("calido", r.filtroTono);
    //     assertArrayEquals(CALIDO, r.filtroMatriz, 0f);
    //     // Sin subtítulos ni tramos, con filtro: recodifica.
    //     assertFalse(r.esCopia());
    // }
    //
    // @Test
    // public void sinFiltroSigueSiendoCopia() {
    //     assertTrue(RecetaExportacion.desdeValores(1, "no", "[]", 0, null, null, null).esCopia());
    // }
    //
    // @Test
    // public void rechazaMatrizQueNoTiene16() {
    //     rechaza("matriz de filtro sin 16 números", "calido", new float[] { 1, 0, 0 });
    //     rechaza("matriz de filtro sin 16 números", "calido", new float[0]);
    // }
    //
    // @Test
    // public void rechazaMatrizConNaN() {
    //     float[] m = IDENTIDAD.clone();
    //     m[5] = Float.NaN;
    //     rechaza("matriz de filtro sin cifras", "vivo", m);
    //     float[] n = IDENTIDAD.clone();
    //     n[12] = Float.POSITIVE_INFINITY;
    //     rechaza("matriz de filtro sin cifras", "vivo", n);
    // }
    //
    // @Test
    // public void rechazaFiltroSinTono() {
    //     rechaza("filtro sin tono", null, CALIDO);
    //     rechaza("filtro sin tono", "", CALIDO);
    // }
    // La matriz de Cálido de tonos.json, por filas, con el desplazamiento al final de cada una.
    private static final float[] CALIDO_12 = {
        1.03148f, -0.0286f, -0.00288f, 0,
        -0.00852f, 1.0114f, -0.00288f, 0,
        -0.00852f, -0.0286f, 1.03712f, 0
    };
    private static float[][] curvasRectas() {
        float[][] c = new float[3][33];
        for (int k = 0; k < 3; k++) for (int i = 0; i < 33; i++) c[k][i] = i / 32f;
        return c;
    }

    private static RecetaExportacion conFiltro(String tono, float[] matriz, float[][] curvas, float intensidad) {
        return RecetaExportacion.desdeValores(1, "no", "[]", 0, null, tono, matriz, curvas, intensidad, false);
    }

    @Test
    public void conFiltroValidoSeLeeYNoEsCopia() {
        RecetaExportacion r = conFiltro("calido", CALIDO_12, curvasRectas(), 0.75f);
        assertTrue(r.hayFiltro());
        assertEquals("calido", r.filtroTono);
        assertArrayEquals(CALIDO_12, r.filtroMatriz, 0f);
        assertEquals(3, r.filtroCurvas.length);
        assertEquals(0.75f, r.filtroIntensidad, 0f);
        // Sin subtítulos ni tramos, con filtro: recodifica.
        assertFalse(r.esCopia());
    }

    @Test
    public void sinFiltroSigueSiendoCopia() {
        assertTrue(RecetaExportacion.desdeValores(1, "no", "[]", 0, null, null, null).esCopia());
        assertTrue(RecetaExportacion.desdeValores(1, "no", "[]", 0, null, null, null, null, Float.NaN, false).esCopia());
    }

    @Test
    public void rechazaMatrizQueNoTiene12() {
        rechaza("matriz de filtro sin 12 números", "calido", new float[] { 1, 0, 0 }, curvasRectas(), 0.75f);
        rechaza("matriz de filtro sin 12 números", "calido", IDENTIDAD, curvasRectas(), 0.75f);
    }

    @Test
    public void rechazaMatrizConNaN() {
        float[] m = CALIDO_12.clone();
        m[5] = Float.NaN;
        rechaza("matriz de filtro sin cifras", "vivo", m, curvasRectas(), 0.75f);
    }

    @Test
    public void rechazaFiltroSinTono() {
        rechaza("filtro sin tono", null, CALIDO_12, curvasRectas(), 0.75f);
        rechaza("filtro sin tono", "", CALIDO_12, curvasRectas(), 0.75f);
    }

    @Test
    public void rechazaCurvasMalas() {
        rechaza("filtro sin tres curvas", "calido", CALIDO_12, null, 0.75f);
        rechaza("filtro sin tres curvas", "calido", CALIDO_12, new float[2][33], 0.75f);
        rechaza("curva de filtro sin 33 puntos", "calido", CALIDO_12, new float[][] { new float[33], new float[33], new float[32] }, 0.75f);
        float[][] fuera = curvasRectas();
        fuera[1][4] = 1.2f;
        rechaza("curva de filtro fuera de 0..1", "calido", CALIDO_12, fuera, 0.75f);
        // La forma de antes -16 números y sin curvas- ya no pasa.
        try {
            RecetaExportacion.desdeValores(1, "limpio", "[]", 0, null, "calido", CALIDO_12);
            fail("aceptó un filtro sin curvas");
        } catch (IllegalArgumentException e) {
            assertEquals("filtro sin tres curvas", e.getMessage());
        }
    }

    @Test
    public void rechazaIntensidadFueraDeRango() {
        rechaza("intensidad de filtro fuera de 0..1", "calido", CALIDO_12, curvasRectas(), 0f);
        rechaza("intensidad de filtro fuera de 0..1", "calido", CALIDO_12, curvasRectas(), 1.01f);
        rechaza("intensidad de filtro fuera de 0..1", "calido", CALIDO_12, curvasRectas(), Float.NaN);
        assertEquals(1f, conFiltro("calido", CALIDO_12, curvasRectas(), 1f).filtroIntensidad, 0f);
    }

    @Test
    public void laIdentidadEsNoOpYCalidoNo() {
        assertTrue(new MatrizDeColor(IDENTIDAD).isNoOp(1080, 1920));
        assertFalse(new MatrizDeColor(CALIDO).isNoOp(1080, 1920));
    }

    @Test
    public void matrizDeColorDevuelveLosMismosNumeros() {
        float[] m = CALIDO.clone();
        MatrizDeColor efecto = new MatrizDeColor(m);
        // Una copia: cambiar el arreglo de afuera no cambia el filtro.
        m[0] = 9f;
        assertArrayEquals(CALIDO, efecto.getMatrix(0, false), 0f);
    }

    // -parte 3- Con curvas e intensidad. Antes:
    // private static void rechaza(String motivo, String tono, float[] matriz) {
    //     try {
    //         RecetaExportacion.desdeValores(1, "limpio", "[]", 0, null, tono, matriz);
    //         fail("aceptó un filtro inválido: " + motivo);
    //     } catch (IllegalArgumentException e) {
    //         assertEquals(motivo, e.getMessage());
    //     }
    // }
    private static void rechaza(String motivo, String tono, float[] matriz, float[][] curvas, float intensidad) {
        try {
            RecetaExportacion.desdeValores(1, "limpio", "[]", 0, null, tono, matriz, curvas, intensidad, false);
            fail("aceptó un filtro inválido: " + motivo);
        } catch (IllegalArgumentException e) {
            assertEquals(motivo, e.getMessage());
        }
    }
}
