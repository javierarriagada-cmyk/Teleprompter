package com.sigoteleprompter.app;

// QUIÉN DECIDE EL ATRÁS EN ANDROID 12 O ANTERIOR -A10, 02-12-2026-.
//
// Desde el atrás predictivo -11-10-2026- el callback de MainActivity nace inactivo y la web lo prende y lo
// apaga con hayAdondeVolver. Inactivo, Android hace lo suyo: sale al inicio del teléfono. Eso deja la
// decisión en el ÚLTIMO AVISO que llegó al nativo, no en lo que la web tiene abierto ahora. Si ese aviso
// se atrasa o no llega, la web tiene Ajustes abierto, el callback sigue inactivo y el atrás saca a Sigo al
// inicio: sin cierre ni excepción, y la X funciona porque no pasa por el nativo. Es lo que Test Lab vio en
// el Galaxy A10 -Android 10, WebView 81- tras cerrar la oferta de Sigo+. En el emulador con Android 10 no
// se logró que el aviso se perdiera solo; dejando el nativo en false con Ajustes abierto, el síntoma es el
// mismo -PR de la rama a10-atras-tras-oferta, «Lo reproducido»-.
//
// En Android 12 o anterior -SDK < 33- no hay gesto predictivo: el atrás es una tecla que llega a
// Activity.onBackPressed recién al soltar, y no hay animación del sistema que preparar antes. Ahí el atrás
// no necesita un aviso previo: se le pregunta a la web en el momento, con lo que tiene abierto en ese
// instante, y si no hay adónde volver la web pide salir como Android -AtrasPredictivoPlugin.salir-. Desde
// el 13 -SDK 33- el sistema necesita saber ANTES de que empiece el gesto si la app lo recibe, para animar
// la vuelta al inicio: ahí sigue el callback con el aviso de la web, como hasta hoy.
//
// Si la web todavía no escucha el atrás -arranque, antes de que App.tsx registre sus oyentes-, decide el
// despachador de siempre: el callback con el último aviso, o Android.
//
// Es Java puro para probarlo en la JVM -CaminoDelAtrasTest-. Lo usa MainActivity.onBackPressed.
final class CaminoDelAtras {
    // Android 13: desde aquí el atrás se anuncia con OnBackInvokedCallback antes del gesto.
    static final int SDK_ATRAS_PREDICTIVO = 33;

    private CaminoDelAtras() {}

    // ¿El atrás va directo a la web, sin mirar si el callback está activo? Solo bajo el 13 y con la web
    // escuchando. Si no, decide el despachador de androidx: el callback con el último aviso, o Android.
    static boolean directoALaWeb(int sdkInt, boolean webEscucha) {
        return sdkInt < SDK_ATRAS_PREDICTIVO && webEscucha;
    }
}
