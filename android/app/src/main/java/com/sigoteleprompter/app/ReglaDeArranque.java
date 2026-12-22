package com.sigoteleprompter.app;

// CUÁNDO PARTE LA ANIMACIÓN DE LA APERTURA Y CUÁNDO SE VA LA CAPA -apertura, 22-12-2026, encargo de la apertura,
// punto 3-.
//
// El destello de hoy -logo, un cuadro vacío, logo o portada; en un Galaxy S25, 5 de 6 aperturas- aparecía cuando
// Android le entregaba a la app su pantalla de logo animada -setOnExitAnimationListener-. Ahora esa pantalla muestra
// solo el círculo fino, quieto -marca_arranque_circulo.xml-, y encima de la página va una capa nativa de Sigo
// -CapaDeArranque- con la animación de la marca. Esta clase es la regla de esa capa, sin Android, para probarla en la
// JVM -ReglaDeArranqueTest-, como CaminoDelAtras:
//
// - La animación parte cuando Android entrega su pantalla -la salida-. Si la salida no llega, parte sola a los
//   700 ms contados desde el PRIMER CUADRO DIBUJADO de la capa, no desde onCreate: antes de ese cuadro no hay nada
//   a la vista que animar.
// - Si la salida llega después de que partió sola, vuelve a cero y parte de nuevo: estaba tapada, no la vio nadie.
// - Con las animaciones del teléfono apagadas no hay aviso de fin que esperar: la capa muestra al tiro la marca
//   formada. Lo mismo si la actividad se vuelve a crear en plena apertura: la animación no se repite.
// - La capa se va SOLO cuando la animación terminó, la web avisó listo() y la página ya está pintada
//   -WebView.postVisualStateCallback-. Se pide la página pintada recién cuando están las dos primeras; si la
//   animación vuelve a partir mientras tanto, la respuesta no cuenta y se pide otra al terminar.
// - El tope: a los 8 s desde que se creó la capa, se va aunque la página no conteste. Sigo nunca queda tapada.
//   Antes el tope era de 2,5 s -el postDelayed de MainActivity-: con la marca formada esperando quieta, 2,5 s
//   cortaban aperturas lentas a medio camino.
//
// Todos los tiempos en el mismo reloj, SystemClock.uptimeMillis, que no cambia con la hora del teléfono.
final class ReglaDeArranque {
    static final long MS_SIN_SALIDA = 700;
    static final long MS_TOPE = 8000;

    enum Accion {
        // Nada que hacer.
        NINGUNA,
        // Partir la animación desde su primer cuadro.
        PARTIR,
        // La animación ya había partido sola: vuelve a cero y parte de nuevo.
        PARTIR_DE_NUEVO,
        // Mostrar la marca ya formada, sin animación.
        MOSTRAR_FORMADA,
        // Pedirle a la WebView el aviso de página pintada.
        PEDIR_PAGINA_PINTADA,
        // Quitar la capa y resolver listo().
        QUITAR
    }

    private final long creadaEn;
    private final boolean formadaDesdeElComienzo;
    private long primerCuadroEn = -1;
    private boolean partio = false;
    private boolean terminada = false;
    private boolean webLista = false;
    private boolean pedida = false;
    // Cada pedido de página pintada lleva su número: una respuesta vieja -de antes de volver a partir- no cuenta.
    private long pedido = 0;
    private boolean quitada = false;

    // animacionesPrendidas: ValueAnimator.areAnimatorsEnabled(). recreada: la actividad se volvió a crear.
    ReglaDeArranque(long creadaEn, boolean animacionesPrendidas, boolean recreada) {
        this.creadaEn = creadaEn;
        this.formadaDesdeElComienzo = !animacionesPrendidas || recreada;
    }

    // Lo primero, al montar la capa.
    Accion alMontarse() {
        if (formadaDesdeElComienzo) {
            terminada = true;
            return Accion.MOSTRAR_FORMADA;
        }
        return Accion.NINGUNA;
    }

    // El primer cuadro dibujado de la capa. Desde aquí cuentan los 700 ms sin salida.
    void alPrimerCuadro(long ahora) {
        if (primerCuadroEn < 0) primerCuadroEn = ahora;
    }

    // Cuánto falta para los 700 ms sin salida, o -1 si todavía no hay primer cuadro.
    long msHastaPartirSola(long ahora) {
        if (primerCuadroEn < 0) return -1;
        return Math.max(0, primerCuadroEn + MS_SIN_SALIDA - ahora);
    }

    Accion alCumplirseLaEsperaSinSalida(long ahora) {
        if (quitada || partio || formadaDesdeElComienzo) return Accion.NINGUNA;
        if (primerCuadroEn < 0 || ahora - primerCuadroEn < MS_SIN_SALIDA) return Accion.NINGUNA;
        partio = true;
        return Accion.PARTIR;
    }

    // Android entregó su pantalla: se quita al instante y en ese momento parte la animación.
    Accion alSalirLaPantallaDeAndroid() {
        if (quitada || formadaDesdeElComienzo) return Accion.NINGUNA;
        if (partio) {
            terminada = false;
            pedida = false;
            return Accion.PARTIR_DE_NUEVO;
        }
        partio = true;
        return Accion.PARTIR;
    }

    Accion alTerminarLaAnimacion() {
        if (quitada || !partio) return Accion.NINGUNA;
        terminada = true;
        return quizasPedirLaPagina();
    }

    // La web llamó a Arranque.listo(): la portada ya está dibujada.
    Accion alAvisarLaWeb() {
        if (quitada) return Accion.NINGUNA;
        webLista = true;
        return quizasPedirLaPagina();
    }

    // El número del último pedido de página pintada: la capa lo manda con postVisualStateCallback.
    long pedidoActual() {
        return pedido;
    }

    // La WebView contestó que la página ya está pintada, para el pedido con ese número.
    Accion alPintarseLaPagina(long numero) {
        if (quitada || !pedida || numero != pedido) return Accion.NINGUNA;
        pedida = false;
        if (terminada && webLista) {
            quitada = true;
            return Accion.QUITAR;
        }
        return Accion.NINGUNA;
    }

    long msHastaElTope(long ahora) {
        return Math.max(0, creadaEn + MS_TOPE - ahora);
    }

    Accion alLlegarElTope(long ahora) {
        if (quitada) return Accion.NINGUNA;
        if (ahora - creadaEn < MS_TOPE) return Accion.NINGUNA;
        quitada = true;
        return Accion.QUITAR;
    }

    boolean quitada() {
        return quitada;
    }

    private Accion quizasPedirLaPagina() {
        if (terminada && webLista && !pedida && !quitada) {
            pedida = true;
            pedido += 1;
            return Accion.PEDIR_PAGINA_PINTADA;
        }
        return Accion.NINGUNA;
    }
}
