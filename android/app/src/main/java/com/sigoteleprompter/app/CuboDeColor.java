package com.sigoteleprompter.app;

// EL CUBO DE COLOR DE UN TONO -encargo «subtítulos y color», 24-12-2026, parte 3-. La receta trae la matriz de 3 filas
// de 4 y las tres curvas de 33 puntos de tonos.json, y la intensidad de 0 a 1. Con eso se arma un cubo de 33 × 33 × 33
// -cubo[R][G][B], cada uno un color ARGB_8888, como lo pide SingleColorLut.createFromCube de Media3- con la cuenta del
// visor:
//     salida = entrada + intensidad × (curva(recorte(matriz × entrada)) − entrada)
// La misma de colorConTono en src/lib/filtros.ts y del filtro SVG -feColorMatrix, feComponentTransfer table y
// feComposite arithmetic-. ExportadorDeTomas la pone donde antes iba MatrizDeColor: antes de los subtítulos y la marca.
//
// EN QUÉ VALORES: como la matriz de antes, con WORKING_COLOR_SPACE_DEFAULT y SDR el cubo se aplica a los valores con
// gamma, sin linealizar, igual que el filtro en sRGB del visor -ver MatrizDeColor-. SingleColorLut interpola entre los
// puntos del cubo: dos veces bilineal en su textura y una vez lineal entre planos -fragment_shader_lut_es2.glsl de
// Media3 1.9.0-; aplicar() hace esa misma interpolación para las pruebas.
//
// En Java puro, para que JUnit lo pruebe sin android.graphics.
final class CuboDeColor {
    private CuboDeColor() {}

    static final int LADO = 33;

    private static float sujetar(float v) {
        return v < 0 ? 0 : v > 1 ? 1 : v;
    }

    // La curva de 33 puntos con interpolación lineal -curvaEn en filtros.ts-.
    static float curvaEn(float[] curva, float v) {
        int n = curva.length - 1;
        float x = sujetar(v) * n;
        int k = Math.min(n - 1, (int) Math.floor(x));
        return curva[k] + (x - k) * (curva[k + 1] - curva[k]);
    }

    // El color exacto, en 0..1 -colorConTono en filtros.ts-. matriz: 12 números, por filas, con el desplazamiento al
    // final de cada una.
    static float[] exacto(float[] matriz, float[][] curvas, float intensidad, float r, float g, float b) {
        float[] entrada = { r, g, b };
        float[] sale = new float[3];
        for (int i = 0; i < 3; i++) {
            float mezclado = sujetar(matriz[i * 4] * r + matriz[i * 4 + 1] * g + matriz[i * 4 + 2] * b + matriz[i * 4 + 3]);
            sale[i] = entrada[i] + intensidad * (curvaEn(curvas[i], mezclado) - entrada[i]);
        }
        return sale;
    }

    private static int aByte(float v) {
        return Math.round(sujetar(v) * 255f);
    }

    // El cubo para SingleColorLut.createFromCube: cubo[R][G][B], opaco.
    static int[][][] cubo(float[] matriz, float[][] curvas, float intensidad) {
        int[][][] c = new int[LADO][LADO][LADO];
        for (int r = 0; r < LADO; r++) {
            for (int g = 0; g < LADO; g++) {
                for (int b = 0; b < LADO; b++) {
                    float[] s = exacto(matriz, curvas, intensidad, r / (LADO - 1f), g / (LADO - 1f), b / (LADO - 1f));
                    c[r][g][b] = 0xFF000000 | (aByte(s[0]) << 16) | (aByte(s[1]) << 8) | aByte(s[2]);
                }
            }
        }
        return c;
    }

    // Lo que hace SingleColorLut con un color de entrada de 0 a 255: interpolación trilineal entre los puntos del cubo.
    // Devuelve el color de salida de 0 a 255, sin redondear. Para las pruebas.
    static float[] aplicar(int[][][] c, int r, int g, int b) {
        float x = r / 255f * (LADO - 1), y = g / 255f * (LADO - 1), z = b / 255f * (LADO - 1);
        int x0 = Math.min(LADO - 2, (int) Math.floor(x)), y0 = Math.min(LADO - 2, (int) Math.floor(y)), z0 = Math.min(LADO - 2, (int) Math.floor(z));
        float fx = x - x0, fy = y - y0, fz = z - z0;
        float[] sale = new float[3];
        for (int canal = 0; canal < 3; canal++) {
            int corrida = 16 - 8 * canal;
            float v = 0;
            for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) for (int k = 0; k < 2; k++) {
                float peso = (i == 0 ? 1 - fx : fx) * (j == 0 ? 1 - fy : fy) * (k == 0 ? 1 - fz : fz);
                v += peso * ((c[x0 + i][y0 + j][z0 + k] >> corrida) & 0xFF);
            }
            sale[canal] = v;
        }
        return sale;
    }
}
