// PROTOTIPO DE LA VENTANA FLOTANTE, 08-11-2026: mide si Sigo puede seguir la voz mientras otra app graba video con sonido. Esta rama no va a main ni a Play.
package com.sigoteleprompter.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;

/** Sostiene el primer plano, nunca abre un AudioRecord. El único reconocedor sigue siendo Vosk. */
public class MicrofonoDePrueba extends Service {
    private static final String CANAL = "sigo_prueba_flotante";
    private long sesion;

    @Override public IBinder onBind(Intent intent) { return null; }

    // C12, 03-12-2026: lo que Android exige a todo onStartCommand de un startForegroundService es llamar a startForeground,
    // sin excepción: si no, cierra la app con ForegroundServiceDidNotStartInTimeException -Honor X5c, Android 15-. Por eso
    // primero entra a primer plano y RECIÉN DESPUÉS mira si la sesión sirve -PrimerPlanoDelServicio-.
    // Antes -hasta el 03-12-2026-:
    //     long pedido = intent != null ? intent.getLongExtra("sesion", -1) : -1;
    //     if (!VentanaDePrueba.esActual(pedido)) {
    //         VentanaDePrueba.anotar(pedido, "servicio descartado: sesión vieja o cerrada");
    //         // Un pedido viejo no puede detener el primer plano de una sesión nueva.
    //         if (!VentanaDePrueba.seEsperaServicio()) stopSelf(startId);
    //         return START_NOT_STICKY;
    //     }
    //     sesion = pedido;
    //     try { ...canal y ServiceCompat.startForeground... VentanaDePrueba.servicioConfirmado(sesion, true, null); }
    //     catch (Exception e) { VentanaDePrueba.servicioConfirmado(sesion, false, e.toString()); stopSelf(startId); }
    //     return START_NOT_STICKY;
    // Razón: el descarte de la sesión vieja y el catch terminaban sin startForeground.
    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        long pedido = intent != null ? intent.getLongExtra("sesion", -1) : -1;
        PrimerPlanoDelServicio.Resultado r = VentanaDePrueba.PRIMER_PLANO.alLlegarElPedido(pedido, startId,
            () -> VentanaDePrueba.esActual(pedido), VentanaDePrueba::seEsperaServicio, new PrimerPlanoDelServicio.Servicio() {
                @Override public void entrarAPrimerPlano() { entrarAPrimerPlanoConNotificacionMinima(); }
                @Override public void salirDePrimerPlano() { ServiceCompat.stopForeground(MicrofonoDePrueba.this, ServiceCompat.STOP_FOREGROUND_REMOVE); }
                @Override public void detener(int id) { stopSelf(id); }
            });
        switch (r) {
            case ACTIVO:
                sesion = pedido;
                VentanaDePrueba.servicioConfirmado(sesion, true, null);
                break;
            case FALLO:
                VentanaDePrueba.servicioConfirmado(pedido, false, VentanaDePrueba.PRIMER_PLANO.ultimoError());
                break;
            case DESCARTADO_PARA_OTRA:
                VentanaDePrueba.anotar(pedido, "servicio descartado: sesión vieja o cerrada, queda en primer plano para la sesión que espera");
                break;
            default:
                VentanaDePrueba.anotar(pedido, "servicio descartado: sesión vieja o cerrada, salió de primer plano y se detuvo");
        }
        return START_NOT_STICKY;
    }
    // La notificación mínima: el canal y lo imprescindible. Es lo mismo que mostraba antes; solo cambió cuándo se muestra.
    private void entrarAPrimerPlanoConNotificacionMinima() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        NotificationChannel canal = new NotificationChannel(CANAL, getString(R.string.flotante_canal), NotificationManager.IMPORTANCE_LOW);
        canal.setSound(null, null);
        canal.enableVibration(false);
        nm.createNotificationChannel(canal);
        ServiceCompat.startForeground(this, 8108,
            new NotificationCompat.Builder(this, CANAL)
                .setSmallIcon(R.drawable.prueba_microfono)
                .setContentTitle(getString(R.string.flotante_servicio_nombre))
                .setContentText(getString(R.string.flotante_aviso))
                .setSilent(true).setOngoing(true).build(),
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.R ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE : 0);
    }
    @Override public void onTaskRemoved(Intent raiz) {
        if (!VentanaDePrueba.esActual(sesion) && VentanaDePrueba.seEsperaServicio()) {
            VentanaDePrueba.anotar(sesion, "onTaskRemoved descartado: servicio de sesión vieja");
            return;
        }
        VentanaDePrueba.cerrarNumero(sesion, "onTaskRemoved");
        stopSelf();
        super.onTaskRemoved(raiz);
    }
    @Override public void onDestroy() {
        // C12: con el servicio destruido, ningún pedido sigue en camino -la sesión ya puede llamar a stopService sin riesgo-.
        VentanaDePrueba.PRIMER_PLANO.alDestruirse();
        VentanaDePrueba.servicioConfirmado(sesion, false, "onDestroy del servicio");
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }
}
