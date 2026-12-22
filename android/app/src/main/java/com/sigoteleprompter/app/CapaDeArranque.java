package com.sigoteleprompter.app;

import android.animation.ValueAnimator;
import android.app.Activity;
import android.graphics.drawable.Animatable2;
import android.graphics.drawable.AnimatedVectorDrawable;
import android.graphics.drawable.Drawable;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewTreeObserver;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.ImageView;

// LA CAPA DE LA APERTURA -apertura, 22-12-2026, encargo de la apertura, punto 3-.
//
// Encima de la página, MainActivity pone esta capa nativa: fondo @color/fondo_arranque y la marca animada
// -marca_arranque_animada- en 288 dp, el mismo tamaño en que Android dibuja el ícono de su pantalla de inicio. La
// pantalla de Android muestra solo el círculo quieto, y esta capa parte la animación encima de ese mismo círculo
// cuando Android la entrega. Así ya no hay nada animado que entregar a medias: era ahí donde salía el cuadro vacío.
// Lo probado en el emulador -el encargo trae la tabla-: quitar la despedida propia, el traspaso inmediato con el logo
// animado de Android y el logo en el fondo de la ventana dejaban un cuadro vacío o un pestañeo; esta variante, no.
//
// Cuándo parte, cuándo se va y el tope son de ReglaDeArranque -Java puro, con su prueba-. Aquí está lo de Android:
// - El lugar. La marca parte donde estaba el ícono de Android al salir -getIconView-; si no viene o falla, al
//   centro. La marca de la web va al centro de la página. En Android 10 y 11 esa pantalla es de la librería y puede
//   quedar corrida por las barras: si los dos lugares no coinciden, la marca se desliza hasta el de la web mientras
//   corre la animación, y al relevo están exactamente uno encima del otro. Nunca un salto.
// - El fin de la animación se sabe por su aviso -onAnimationEnd-, no por un reloj: el teléfono puede tener las
//   animaciones a 0,5 o a 2. El deslizamiento usa la misma escala, porque también es un animador.
// - Tapa los toques y TalkBack no la lee.
// - Al quitarla se resuelve Arranque.listo() y la web empieza el viaje.
// - cancelar(), al destruirse la actividad: se van el tope, las esperas y los avisos. ArranquePlugin y la capa
//   vigente son estáticos, y un tope viejo soltaría la apertura siguiente.
final class CapaDeArranque {
    private static final String ETIQUETA = "SigoApertura";
    // El ícono de la pantalla de inicio de Android sin fondo propio: 288 dp -guía de Android, «Splash screens»-.
    private static final int LADO_DP = 288;
    // Lo que dura la animación desde que parte -marca_arranque_animada.xml-, para el deslizamiento. El fin que cuenta
    // es el aviso de la animación, no este número.
    private static final long MS_ANIMACION = 900;

    private final Activity actividad;
    private final WebView pagina;
    private final ReglaDeArranque regla;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private FrameLayout capa;
    private ImageView marca;
    private AnimatedVectorDrawable animacion;
    private ValueAnimator deslizamiento;
    private boolean cancelada = false;
    // La marca formada, quieta: va al centro de la página en cuanto se sabe dónde está -el primer cuadro-.
    private boolean formada = false;
    // El lugar donde partió la marca, respecto del centro de la capa. Sin ícono de Android, el centro: 0,0.
    private float desdeX = 0f;
    private float desdeY = 0f;

    private final Runnable esperaSinSalida = new Runnable() {
        @Override
        public void run() {
            long ahora = SystemClock.uptimeMillis();
            long falta = regla.msHastaPartirSola(ahora);
            if (falta > 0) {
                handler.postDelayed(this, falta);
                return;
            }
            hacer(regla.alCumplirseLaEsperaSinSalida(ahora));
        }
    };

    private final Runnable tope = new Runnable() {
        @Override
        public void run() {
            long ahora = SystemClock.uptimeMillis();
            long falta = regla.msHastaElTope(ahora);
            if (falta > 0) {
                handler.postDelayed(this, falta);
                return;
            }
            ReglaDeArranque.Accion accion = regla.alLlegarElTope(ahora);
            if (accion == ReglaDeArranque.Accion.QUITAR) {
                Log.w(ETIQUETA, "tope de " + ReglaDeArranque.MS_TOPE + " ms: la capa se va sin esperar a la página");
            }
            hacer(accion);
        }
    };

    CapaDeArranque(Activity actividad, WebView pagina, boolean recreada) {
        this.actividad = actividad;
        this.pagina = pagina;
        boolean animacionesPrendidas = ValueAnimator.areAnimatorsEnabled();
        this.regla = new ReglaDeArranque(SystemClock.uptimeMillis(), animacionesPrendidas, recreada);
        if (!animacionesPrendidas) Log.i(ETIQUETA, "animaciones del teléfono apagadas: la marca sale formada");
        if (recreada) Log.i(ETIQUETA, "actividad recreada en plena apertura: la marca sale formada");
    }

    void montar() {
        View decor = actividad.getWindow().getDecorView();
        if (!(decor instanceof ViewGroup)) {
            Log.w(ETIQUETA, "sin vista raíz donde poner la capa: Sigo abre sin ella");
            ArranquePlugin.resolverListo();
            return;
        }
        capa = new FrameLayout(actividad);
        capa.setBackgroundColor(actividad.getColor(R.color.fondo_arranque));
        // Tapa los toques: mientras esté, nada llega a la portada.
        capa.setClickable(true);
        capa.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        marca = new ImageView(actividad);
        marca.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        int lado = Math.round(LADO_DP * actividad.getResources().getDisplayMetrics().density);
        capa.addView(marca, new FrameLayout.LayoutParams(lado, lado, Gravity.CENTER));
        ((ViewGroup) decor).addView(capa, new ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        ReglaDeArranque.Accion primera = regla.alMontarse();
        if (primera == ReglaDeArranque.Accion.NINGUNA) {
            // El primer cuadro de la animación, quieta: el círculo encendido, igual que la pantalla de Android.
            animacion = animacionNueva();
            marca.setImageDrawable(animacion);
            dibujarLaPagina(false);
        }
        capa.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            @Override
            public boolean onPreDraw() {
                if (capa != null) capa.getViewTreeObserver().removeOnPreDrawListener(this);
                if (cancelada) return true;
                if (formada) ponerEnElCentroDeLaPagina();
                regla.alPrimerCuadro(SystemClock.uptimeMillis());
                handler.postDelayed(esperaSinSalida, ReglaDeArranque.MS_SIN_SALIDA);
                return true;
            }
        });
        handler.postDelayed(tope, regla.msHastaElTope(SystemClock.uptimeMillis()));
        hacer(primera);
    }

    // Android entregó su pantalla. icono: su vista del ícono, o null si no vino.
    void alSalirLaPantallaDeAndroid(View icono) {
        if (cancelada || capa == null) return;
        float[] desde = desplazamientoHasta(icono);
        desdeX = desde[0];
        desdeY = desde[1];
        hacer(regla.alSalirLaPantallaDeAndroid());
    }

    // La web llamó a Arranque.listo().
    void alAvisarLaWeb() {
        if (cancelada) return;
        if (capa == null) {
            ArranquePlugin.resolverListo();
            return;
        }
        hacer(regla.alAvisarLaWeb());
    }

    void cancelar() {
        cancelada = true;
        handler.removeCallbacksAndMessages(null);
        soltarAnimacion();
        if (deslizamiento != null) deslizamiento.cancel();
    }

    private void hacer(ReglaDeArranque.Accion accion) {
        if (cancelada) return;
        switch (accion) {
            case PARTIR:
            case PARTIR_DE_NUEVO:
                partir(accion == ReglaDeArranque.Accion.PARTIR_DE_NUEVO);
                break;
            case MOSTRAR_FORMADA:
                mostrarFormada();
                break;
            case PEDIR_PAGINA_PINTADA:
                pedirPaginaPintada();
                break;
            case QUITAR:
                quitar();
                break;
            case NINGUNA:
            default:
                break;
        }
    }

    private void partir(boolean deNuevo) {
        if (marca == null) return;
        Log.i(ETIQUETA, deNuevo ? "Android entregó su pantalla después: la animación vuelve a partir" : "parte la animación");
        // Un dibujo nuevo, no reset(): así ningún aviso de fin de la vuelta anterior se cuela en esta.
        soltarAnimacion();
        animacion = animacionNueva();
        marca.setImageDrawable(animacion);
        final AnimatedVectorDrawable esta = animacion;
        esta.registerAnimationCallback(new Animatable2.AnimationCallback() {
            @Override
            public void onAnimationEnd(Drawable drawable) {
                if (cancelada || esta != animacion) return;
                dibujarLaPagina(true);
                hacer(regla.alTerminarLaAnimacion());
            }
        });
        esta.start();
        deslizar();
    }

    // La marca va de donde partió -el ícono de Android- al centro de la página, en lo que dura la animación.
    private void deslizar() {
        if (deslizamiento != null) deslizamiento.cancel();
        final float[] hasta = desplazamientoHasta(pagina);
        marca.setTranslationX(desdeX);
        marca.setTranslationY(desdeY);
        if (desdeX == hasta[0] && desdeY == hasta[1]) return;
        deslizamiento = ValueAnimator.ofFloat(0f, 1f);
        deslizamiento.setDuration(MS_ANIMACION);
        deslizamiento.addUpdateListener(new ValueAnimator.AnimatorUpdateListener() {
            @Override
            public void onAnimationUpdate(ValueAnimator a) {
                float f = (float) a.getAnimatedValue();
                marca.setTranslationX(desdeX + (hasta[0] - desdeX) * f);
                marca.setTranslationY(desdeY + (hasta[1] - desdeY) * f);
            }
        });
        deslizamiento.start();
    }

    private void mostrarFormada() {
        if (marca == null) return;
        soltarAnimacion();
        dibujarLaPagina(true);
        marca.setImageResource(R.drawable.marca_arranque_formada);
        formada = true;
        // Al centro de la página, que es donde la espera la de la web. Recién en el primer cuadro se sabe dónde; si
        // ya pasó, ahora.
        if (capa != null && capa.isLaidOut()) ponerEnElCentroDeLaPagina();
    }

    private void ponerEnElCentroDeLaPagina() {
        if (marca == null) return;
        float[] hasta = desplazamientoHasta(pagina);
        marca.setTranslationX(hasta[0]);
        marca.setTranslationY(hasta[1]);
    }

    private void pedirPaginaPintada() {
        final long numero = regla.pedidoActual();
        if (pagina == null) {
            hacer(regla.alPintarseLaPagina(numero));
            return;
        }
        try {
            pagina.postVisualStateCallback(numero, new WebView.VisualStateCallback() {
                @Override
                public void onComplete(long id) {
                    // La capa se quita dentro de este mismo aviso, sin otra espera.
                    if (cancelada) return;
                    hacer(regla.alPintarseLaPagina(id));
                }
            });
        } catch (RuntimeException e) {
            // Sin el aviso de la página, decide el tope: la capa nunca queda puesta para siempre.
            Log.w(ETIQUETA, "postVisualStateCallback falló; la capa espera el tope", e);
        }
    }

    private void quitar() {
        dibujarLaPagina(true);
        handler.removeCallbacksAndMessages(null);
        soltarAnimacion();
        if (deslizamiento != null) deslizamiento.cancel();
        if (capa != null && capa.getParent() instanceof ViewGroup) {
            ((ViewGroup) capa.getParent()).removeView(capa);
        }
        capa = null;
        marca = null;
        Log.i(ETIQUETA, "capa fuera: la web empieza el viaje");
        ArranquePlugin.resolverListo();
    }

    // -22-12-2026, medido en el moto g86- MIENTRAS LA MARCA SE FORMA, LA PÁGINA NO SE DIBUJA. El primer dibujo del
    // WebView -WebViewFunctor::drawGl- corre en el mismo hilo que dibuja la animación: 121 ms en frío, y recién instalada
    // la bolita quedó quieta 467 ms y saltó. La página está tapada: con alfa 0 Android se la salta y la web sigue
    // cargando igual. Vuelve a 1 con la marca ya formada y quieta, donde esa espera no se ve.
    private void dibujarLaPagina(boolean si) {
        if (pagina != null) pagina.setAlpha(si ? 1f : 0f);
    }

    private AnimatedVectorDrawable animacionNueva() {
        Drawable d = actividad.getDrawable(R.drawable.marca_arranque_animada);
        return (AnimatedVectorDrawable) (d != null ? d.mutate() : null);
    }

    private void soltarAnimacion() {
        if (animacion != null) {
            animacion.clearAnimationCallbacks();
            animacion.stop();
            animacion = null;
        }
    }

    // Cuánto hay que correr la marca -centrada en la capa- para que su centro caiga en el centro de la vista dada.
    // Sin vista, o si falla la medida, 0,0: el centro de la capa.
    private float[] desplazamientoHasta(View vista) {
        float[] cero = new float[] {0f, 0f};
        if (vista == null || capa == null) return cero;
        try {
            int[] enVista = new int[2];
            int[] enCapa = new int[2];
            vista.getLocationOnScreen(enVista);
            capa.getLocationOnScreen(enCapa);
            if (vista.getWidth() == 0 || vista.getHeight() == 0 || capa.getWidth() == 0 || capa.getHeight() == 0) return cero;
            float cx = enVista[0] + vista.getWidth() / 2f - (enCapa[0] + capa.getWidth() / 2f);
            float cy = enVista[1] + vista.getHeight() / 2f - (enCapa[1] + capa.getHeight() / 2f);
            return new float[] {cx, cy};
        } catch (RuntimeException e) {
            Log.w(ETIQUETA, "no se pudo medir el lugar; queda al centro", e);
            return cero;
        }
    }
}
