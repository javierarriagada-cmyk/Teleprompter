package com.sigoteleprompter.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// SUBTÍTULOS Y COLOR -24-12-2026, parte 3-: EL COLOR DE TYPESCRIPT Y EL DE JAVA. El encargo pide que difieran en 2 de
// 255 o menos en 50 colores -80 desde «estilos y filtros», 24-12-2026-. COLORES es la salida de colorConTono -src/lib/filtros.ts- para 50 colores, tonos e
// intensidades; src/pruebas/colorConIntensidad.test.ts lee ESTA tabla y comprueba que TypeScript da esos números, y
// aquí se comprueba que el cubo de 33 con la interpolación de SingleColorLut -CuboDeColor.aplicar- da lo mismo con 2
// de 255 o menos. Los números de cada tono se leen de src/lib/tonos.json, el mismo archivo que usa la app: en las
// pruebas locales org.json es un esqueleto, así que se leen con expresiones regulares.
public class CuboDeColorTest {
    // tono, intensidad 0..100, r, g, b de entrada 0..255, y r, g, b de salida de TypeScript 0..255.
    static final String[][] COLORES = {
        // -estilos y filtros, 24-12-2026, parte 1- Las 80 filas de colores-java.txt: las 50 de antes, con Vivo recalculado,
        // y 10 de cada tono nuevo. Antes, las filas de Vivo eran:
        // { "vivo", "100", "17", "200", "90", "0.00", "216.05", "74.01" },
        // { "vivo", "75", "211", "189", "86", "219.74", "197.58", "69.06" },
        // { "vivo", "50", "71", "94", "235", "64.61", "91.43", "244.60" },
        // { "vivo", "25", "57", "111", "223", "53.18", "111.23", "227.82" },
        // { "vivo", "5", "97", "102", "107", "96.79", "101.90", "107.01" },
        // { "vivo", "100", "122", "137", "217", "121.94", "142.04", "233.38" },
        // { "vivo", "75", "232", "156", "3", "241.35", "161.80", "0.75" },
        // { "vivo", "50", "220", "146", "177", "226.69", "148.02", "183.39" },
        // { "vivo", "25", "2", "82", "181", "1.50", "80.67", "187.48" },
        // { "vivo", "5", "124", "167", "235", "123.84", "167.54", "235.60" },
        { "luminoso", "100", "0", "0", "0", "0.00", "0.00", "2.00" },
        { "calido", "100", "255", "255", "255", "255.00", "250.00", "232.00" },
        { "cine", "100", "128", "128", "128", "142.46", "134.36", "124.29" },
        { "vivo", "100", "17", "200", "90", "3.25", "214.11", "58.85" },
        { "bn", "100", "240", "30", "160", "150.97", "150.97", "150.97" },
        { "luminoso", "75", "167", "78", "161", "193.53", "87.27", "177.61" },
        { "calido", "75", "254", "173", "172", "254.75", "181.41", "154.38" },
        { "cine", "75", "44", "226", "181", "44.53", "224.80", "171.35" },
        { "vivo", "75", "211", "189", "86", "209.83", "198.54", "74.67" },
        { "bn", "75", "203", "49", "148", "156.47", "117.97", "142.72" },
        { "luminoso", "50", "59", "53", "201", "63.09", "54.82", "210.34" },
        { "calido", "50", "223", "216", "28", "231.72", "219.91", "23.89" },
        { "cine", "50", "120", "187", "93", "128.43", "189.80", "97.02" },
        { "vivo", "50", "71", "94", "235", "75.46", "89.40", "240.58" },
        { "bn", "50", "222", "107", "109", "199.49", "141.99", "142.99" },
        { "luminoso", "25", "209", "44", "40", "215.56", "43.94", "39.98" },
        { "calido", "25", "81", "96", "129", "84.79", "97.38", "124.21" },
        { "cine", "25", "249", "119", "192", "247.91", "121.12", "187.62" },
        { "vivo", "25", "57", "111", "223", "57.88", "110.09", "225.31" },
        { "bn", "25", "209", "78", "137", "196.39", "98.14", "142.39" },
        { "luminoso", "5", "216", "179", "28", "217.03", "180.27", "27.70" },
        { "calido", "5", "150", "23", "176", "151.68", "22.91", "175.09" },
        { "cine", "5", "102", "179", "65", "102.58", "179.28", "65.74" },
        { "vivo", "5", "97", "102", "107", "96.92", "101.94", "106.95" },
        { "bn", "5", "241", "110", "5", "237.62", "113.17", "13.42" },
        { "luminoso", "100", "64", "34", "170", "75.90", "33.43", "194.17" },
        { "calido", "100", "1", "73", "71", "2.00", "75.41", "59.24" },
        { "cine", "100", "106", "55", "205", "110.11", "56.96", "179.53" },
        { "vivo", "100", "122", "137", "217", "133.92", "138.80", "227.03" },
        { "bn", "100", "157", "179", "5", "169.11", "169.11", "169.11" },
        { "luminoso", "75", "141", "114", "130", "166.52", "131.48", "145.08" },
        { "calido", "75", "169", "74", "124", "193.81", "74.56", "109.79" },
        { "cine", "75", "244", "51", "132", "240.52", "53.91", "126.99" },
        { "vivo", "75", "232", "156", "3", "226.04", "165.81", "0.75" },
        { "bn", "75", "163", "166", "102", "174.83", "175.58", "159.58" },
        { "luminoso", "50", "205", "175", "72", "217.56", "187.90", "73.51" },
        { "calido", "50", "202", "254", "126", "214.52", "251.94", "114.02" },
        { "cine", "50", "48", "145", "172", "45.79", "147.80", "164.68" },
        { "vivo", "50", "220", "146", "177", "224.61", "147.99", "184.77" },
        { "bn", "50", "22", "239", "22", "79.12", "187.62", "79.12" },
        { "luminoso", "25", "62", "116", "205", "63.61", "122.11", "209.00" },
        { "calido", "25", "79", "220", "60", "81.44", "221.88", "56.54" },
        { "cine", "25", "205", "104", "110", "207.98", "105.53", "110.23" },
        { "vivo", "25", "2", "82", "181", "3.84", "79.84", "183.80" },
        { "bn", "25", "211", "203", "255", "215.95", "209.95", "248.95" },
        { "luminoso", "5", "151", "220", "78", "152.54", "220.73", "78.19" },
        { "calido", "5", "1", "65", "135", "1.05", "65.04", "134.10" },
        { "cine", "5", "165", "175", "172", "166.03", "175.37", "171.42" },
        { "vivo", "5", "124", "167", "235", "124.52", "167.30", "235.21" },
        { "bn", "5", "174", "33", "145", "171.01", "37.06", "143.46" },
        { "fresco", "100", "0", "0", "0", "0.00", "0.00", "0.00" },
        { "fresco", "100", "255", "255", "255", "250.33", "255.00", "255.00" },
        { "fresco", "100", "128", "128", "128", "143.22", "148.31", "153.35" },
        { "fresco", "75", "85", "79", "211", "96.16", "84.56", "231.37" },
        { "fresco", "75", "7", "44", "236", "12.40", "43.52", "250.25" },
        { "fresco", "75", "172", "108", "44", "183.73", "121.48", "45.72" },
        { "fresco", "50", "236", "72", "216", "240.22", "73.83", "230.20" },
        { "fresco", "50", "195", "110", "6", "201.10", "119.47", "4.32" },
        { "fresco", "25", "89", "21", "73", "92.31", "20.88", "77.54" },
        { "fresco", "5", "19", "71", "107", "19.04", "71.40", "108.11" },
        { "pelicula", "100", "0", "0", "0", "20.00", "25.00", "32.00" },
        { "pelicula", "100", "255", "255", "255", "246.00", "240.00", "222.00" },
        { "pelicula", "100", "128", "128", "128", "138.93", "135.87", "128.43" },
        { "pelicula", "75", "191", "131", "146", "194.43", "138.58", "142.20" },
        { "pelicula", "75", "90", "130", "37", "100.77", "132.82", "58.11" },
        { "pelicula", "75", "241", "104", "120", "231.64", "112.05", "116.78" },
        { "pelicula", "50", "227", "154", "194", "224.38", "159.24", "184.98" },
        { "pelicula", "50", "202", "50", "122", "198.89", "57.22", "115.76" },
        { "pelicula", "25", "34", "170", "45", "39.37", "169.83", "52.76" },
        { "pelicula", "5", "89", "176", "32", "90.10", "175.98", "33.79" },
        { "drama", "100", "0", "0", "0", "0.00", "1.00", "5.00" },
        { "drama", "100", "255", "255", "255", "252.00", "250.00", "243.00" },
        { "drama", "100", "128", "128", "128", "124.24", "124.81", "124.07" },
        { "drama", "75", "208", "192", "240", "212.05", "201.32", "226.63" },
        { "drama", "75", "96", "16", "0", "74.12", "12.52", "4.87" },
        { "drama", "75", "203", "159", "227", "202.68", "167.52", "212.33" },
        { "drama", "50", "215", "187", "207", "217.23", "192.83", "204.39" },
        { "drama", "50", "83", "135", "171", "77.90", "133.82", "166.98" },
        { "drama", "25", "255", "195", "55", "254.25", "196.36", "61.43" },
        { "drama", "5", "54", "100", "196", "53.01", "99.56", "194.82" },
    };

    private static String tonosJson() throws Exception {
        String dir = System.getProperty("user.dir");
        String[] candidatos = { "../../src/lib/tonos.json", "../src/lib/tonos.json", "src/lib/tonos.json" };
        for (String c : candidatos) {
            File f = new File(dir, c);
            if (f.exists()) return new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8);
        }
        throw new IllegalStateException("no encuentro src/lib/tonos.json desde " + dir);
    }

    private static float[] numeros(String texto) {
        Matcher m = Pattern.compile("-?\\d+(?:\\.\\d+)?(?:[eE]-?\\d+)?").matcher(texto);
        List<Float> l = new ArrayList<>();
        while (m.find()) l.add(Float.parseFloat(m.group()));
        float[] r = new float[l.size()];
        for (int i = 0; i < r.length; i++) r[i] = l.get(i);
        return r;
    }

    // { matriz de 12, curva R, curva G, curva B } del tono.
    static float[][] datosDe(String json, String tono) {
        int i = json.indexOf("\"" + tono + "\"");
        int im = json.indexOf("\"matriz\"", i);
        float[] matriz = numeros(json.substring(json.indexOf('[', im) + 1, json.indexOf(']', im)));
        int ic = json.indexOf("\"curvas\"", i);
        float[][] d = new float[4][];
        d[0] = matriz;
        int desde = json.indexOf('[', ic) + 1;
        for (int k = 0; k < 3; k++) {
            int a = json.indexOf('[', desde);
            int b = json.indexOf(']', a);
            d[k + 1] = numeros(json.substring(a + 1, b));
            desde = b + 1;
        }
        return d;
    }

    @Test
    public void elCuboDeJavaDifiereDeTypeScriptEn2De255OMenos() throws Exception {
        String json = tonosJson();
        Map<String, int[][][]> cubos = new HashMap<>();
        float peor = 0;
        for (String[] c : COLORES) {
            float[][] d = datosDe(json, c[0]);
            assertEquals(12, d[0].length);
            for (int k = 1; k < 4; k++) assertEquals(33, d[k].length);
            float intensidad = Integer.parseInt(c[1]) / 100f;
            String clave = c[0] + "|" + c[1];
            int[][][] cubo = cubos.get(clave);
            if (cubo == null) {
                cubo = CuboDeColor.cubo(d[0], new float[][] { d[1], d[2], d[3] }, intensidad);
                cubos.put(clave, cubo);
            }
            float[] sale = CuboDeColor.aplicar(cubo, Integer.parseInt(c[2]), Integer.parseInt(c[3]), Integer.parseInt(c[4]));
            for (int k = 0; k < 3; k++) {
                float ts = Float.parseFloat(c[5 + k]);
                float dif = Math.abs(sale[k] - ts);
                peor = Math.max(peor, dif);
                assertTrue(c[0] + " " + c[1] + " (" + c[2] + "," + c[3] + "," + c[4] + ") canal " + k + ": Java " + sale[k] + ", TypeScript " + ts, dif <= 2f);
            }
            // Y la cuenta exacta de Java es la de TypeScript, sin el cubo.
            float[] exacto = CuboDeColor.exacto(d[0], new float[][] { d[1], d[2], d[3] }, intensidad,
                Integer.parseInt(c[2]) / 255f, Integer.parseInt(c[3]) / 255f, Integer.parseInt(c[4]) / 255f);
            for (int k = 0; k < 3; k++) assertEquals(Float.parseFloat(c[5 + k]), exacto[k] * 255f, 0.02f);
        }
        System.out.println("CuboDeColorTest: mayor diferencia entre el cubo y TypeScript, " + peor + " de 255, en " + COLORES.length + " colores");
    }

    @Test
    public void elCuboEsDe33YOpaco() {
        float[] identidad = { 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0 };
        float[] recta = new float[33];
        for (int i = 0; i < 33; i++) recta[i] = i / 32f;
        int[][][] c = CuboDeColor.cubo(identidad, new float[][] { recta, recta, recta }, 1f);
        assertEquals(33, c.length);
        assertEquals(33, c[0].length);
        assertEquals(33, c[0][0].length);
        // Con la identidad y la curva recta, cada punto es su propio color: el cubo no cambia nada.
        assertEquals(0xFF000000, c[0][0][0]);
        assertEquals(0xFFFFFFFF, c[32][32][32]);
        float[] medio = CuboDeColor.aplicar(c, 100, 150, 200);
        assertEquals(100f, medio[0], 0.5f);
        assertEquals(150f, medio[1], 0.5f);
        assertEquals(200f, medio[2], 0.5f);
    }
}
