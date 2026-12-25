package com.sigoteleprompter.app;

import android.app.Activity;
import android.app.Application;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Window;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

// LAS BARRAS DE LA OFERTA DE SIGO+, SIEMPRE OSCURAS -25-12-2026-.
//
// Visto en un moto g86, Android 16, con el teléfono en modo claro: en la oferta, la barra de abajo salía gris clara y
// la hora, oscura sobre fondo oscuro. AppTheme.Oferta ya pide íconos claros, pero no alcanza: PaywallActivity de
// RevenueCat -purchases-ui 10.29.0, visto con javap- llama en su onCreate a EdgeToEdge.enable sin estilo, y ese
// valor por omisión elige los colores según el modo claro u oscuro DEL TELÉFONO, no según el tema de la pantalla.
//
// Por eso se corrige DESPUÉS de su onCreate -onActivityPostCreated, Android 10, el mínimo de Sigo-: barras
// transparentes, sin el velo de contraste, e íconos claros. No cambia los márgenes ni nada de lo que dibuja RevenueCat.
final class BarrasDeLaOferta implements Application.ActivityLifecycleCallbacks {
    // Por nombre: si RevenueCat la renombra, la oferta sigue igual y solo se pierde este retoque.
    private static final String PANTALLA_DE_LA_OFERTA = "com.revenuecat.purchases.ui.revenuecatui.activity.PaywallActivity";

    private static boolean puesta = false;

    private BarrasDeLaOferta() {}

    // Una sola vez por proceso: MainActivity puede crearse de nuevo. No guarda ninguna pantalla.
    static void vigilar(Application aplicacion) {
        if (puesta) return;
        puesta = true;
        aplicacion.registerActivityLifecycleCallbacks(new BarrasDeLaOferta());
    }

    @Override
    @SuppressWarnings("deprecation") // Los colores de barra rigen hasta Android 14; desde el 15 no hacen nada.
    public void onActivityPostCreated(Activity pantalla, Bundle estado) {
        if (!PANTALLA_DE_LA_OFERTA.equals(pantalla.getClass().getName())) return;
        Window ventana = pantalla.getWindow();
        ventana.setStatusBarColor(Color.TRANSPARENT);
        ventana.setNavigationBarColor(Color.TRANSPARENT);
        ventana.setStatusBarContrastEnforced(false);
        ventana.setNavigationBarContrastEnforced(false);
        WindowInsetsControllerCompat barras = WindowCompat.getInsetsController(ventana, ventana.getDecorView());
        barras.setAppearanceLightStatusBars(false);
        barras.setAppearanceLightNavigationBars(false);
    }

    @Override public void onActivityCreated(Activity pantalla, Bundle estado) {}
    @Override public void onActivityStarted(Activity pantalla) {}
    @Override public void onActivityResumed(Activity pantalla) {}
    @Override public void onActivityPaused(Activity pantalla) {}
    @Override public void onActivityStopped(Activity pantalla) {}
    @Override public void onActivitySaveInstanceState(Activity pantalla, Bundle estado) {}
    @Override public void onActivityDestroyed(Activity pantalla) {}
}
