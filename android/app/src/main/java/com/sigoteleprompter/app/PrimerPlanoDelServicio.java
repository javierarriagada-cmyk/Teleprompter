// C12, 03-12-2026: ForegroundServiceDidNotStartInTimeException en Android Vitals de la 1.3 (823), Honor X5c con Android 15.
package com.sigoteleprompter.app;

import java.util.function.BooleanSupplier;

/**
 * Las reglas del primer plano del micrófono de la ventana flotante, sin Android para poder probarlas en la JVM.
 *
 * Android exige que todo startForegroundService() termine en un startForeground() del servicio. Si no llega -por el tiempo
 * o porque el servicio se detiene antes- cierra la app con ForegroundServiceDidNotStartInTimeException. Tres caminos
 * dejaban eso sin cumplir, y los tres se cierran aquí:
 *   1. onStartCommand descartaba el pedido de una sesión vieja sin entrar a primer plano.
 *   2. onStartCommand, si startForeground fallaba, hacía stopSelf sin haber entrado.
 *   3. La sesión llamaba a stopService mientras el pedido todavía no llegaba a onStartCommand -Android baja el servicio
 *      con el primer plano pendiente y mata la app aunque onStartCommand ya tuviera startForeground en la primera línea-.
 */
final class PrimerPlanoDelServicio {
    /** Lo que el servicio sabe hacer; en la app lo implementa MicrofonoDePrueba. */
    interface Servicio {
        /** Notificación mínima y startForeground. Puede lanzar: Android rechaza el tipo o falta el permiso. */
        void entrarAPrimerPlano() throws Exception;
        void salirDePrimerPlano();
        void detener(int startId);
    }

    enum Resultado {
        /** La sesión del pedido sigue abierta: el servicio queda en primer plano sosteniéndola. */
        ACTIVO,
        /** La sesión se cerró: salió de primer plano y se detuvo. */
        DESCARTADO,
        /** La sesión se cerró pero otra sesión ya espera su pedido: se queda en primer plano para ella. */
        DESCARTADO_PARA_OTRA,
        /** startForeground falló: no hay nada más que el servicio pueda hacer para Android. */
        FALLO
    }

    // Número de sesión más alto pedido y más alto que ya llegó a startForeground. Las sesiones se numeran en orden y
    // Android entrega los pedidos en orden, así que «pedido > confirmado» es «hay un pedido en camino».
    private long pedido, confirmado;
    // Por qué falló el último startForeground, para el aviso de la ventana y el registro.
    private volatile String ultimoError = "";
    String ultimoError() { return ultimoError; }

    /** Se llama justo después de que startForegroundService() NO lanzó. */
    synchronized void pedidoEnviado(long sesion) { if (sesion > pedido) pedido = sesion; }

    /** Con un pedido en camino, stopService() haría que Android mate la app: la sesión no debe llamarlo. */
    synchronized boolean hayPedidoEnCamino() { return pedido > confirmado; }

    /** El servicio se destruyó: cualquier pedido en camino murió con él. */
    synchronized void alDestruirse() { confirmado = pedido; }

    private synchronized void confirmar(long sesion) { if (sesion > confirmado) confirmado = sesion; }

    /**
     * Todo onStartCommand que reciba un startForegroundService pasa por aquí. PRIMERO entra a primer plano y RECIÉN
     * DESPUÉS decide si la sesión sirve -esActual y seEsperaOtra se leen después, no antes-.
     * Antes -hasta el 03-12-2026-: if (!esActual(pedido)) { ...; stopSelf(startId); return START_NOT_STICKY; } y solo
     * entonces startForeground. Razón: ese return dejaba el pedido sin su primer plano y Android cerraba la app.
     */
    Resultado alLlegarElPedido(long sesion, int startId, BooleanSupplier esActual, BooleanSupplier seEsperaOtra, Servicio servicio) {
        try {
            servicio.entrarAPrimerPlano();
        } catch (Exception e) {
            // Con startForeground fallido no hay arreglo posible desde el servicio: se detiene y se dice por qué. Lo que
            // lo evita es no pedir el servicio sin permiso -sePuedePedir-.
            ultimoError = e.toString();
            servicio.detener(startId);
            return Resultado.FALLO;
        }
        confirmar(sesion);
        if (esActual.getAsBoolean()) return Resultado.ACTIVO;
        // Un pedido viejo no puede detener el primer plano de una sesión nueva -la regla que ya existía-.
        if (seEsperaOtra.getAsBoolean()) return Resultado.DESCARTADO_PARA_OTRA;
        servicio.salirDePrimerPlano();
        servicio.detener(startId);
        return Resultado.DESCARTADO;
    }

    /**
     * El servicio se pide DESPUÉS de que la ventana abrió, no antes. Si abrirVentana lanza, el servicio no se pidió y no
     * hay nada que bajar. Devuelve true si se pidió.
     * Antes -hasta el 03-12-2026-: el servicio se pedía antes de mostrarWeb(); si mostrarWeb fallaba, cerrar() llamaba a
     * stopService con el pedido en camino y Android cerraba la app.
     */
    static boolean abrirYLuegoPedir(Runnable abrirVentana, boolean conServicio, Runnable pedirServicio) {
        abrirVentana.run();
        if (!conServicio) return false;
        pedirServicio.run();
        return true;
    }

    /**
     * En Android 14 o más, startForeground con tipo micrófono lanza SecurityException si falta RECORD_AUDIO, y eso deja el
     * pedido sin primer plano. Sin el permiso no se pide el servicio. Solo se lee el permiso: no se pide ni se cambia.
     */
    static boolean sePuedePedir(int sdk, boolean permisoDeMicrofono) {
        return sdk < 34 || permisoDeMicrofono;
    }
}
