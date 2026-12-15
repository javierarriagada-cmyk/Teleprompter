// EL MOTOR DE AVANCE: la interfaz que la vista, la pastilla, la ventana y la Velocidad fija usan para pedir
// dónde va el texto. -G6- La implementan dos motores: el de la voz, con el modelo adentro -motorModelo.ts-, y
// el de Velocidad fija -velocidadFija.ts, crearMotorFijo-.
//
// Aquí estaba crearMotorDeAvance, el motor viejo de la voz: la correa, los frenos de silencio, de calce, de
// fin de línea y de bloque, la inercia de la velocidad, la búsqueda ciega, el arranque de tres palabras y el
// retraso del reconocedor que compensaba. Salió en G6: el modelo decide solo dónde va la pantalla, y nadie
// empuja al motor desde afuera. Con él salieron sus parámetros -ParametrosAvance-, PALABRAS_PARA_ARRANCAR
// -con la historia de los siete, cinco y tres de septiembre- y MS_RETRASO_RECONOCEDOR. La historia completa
// queda en git, en la base de G6 -4755e55-.

export type EstadoModo = 'SIGUIENDO' | 'BUSCANDO' | 'DETENIDO'

// -G6- La traducción desde el modelo está en motorModelo.ts -estadoEn-. Los motivos 'correa', 'fin-de-linea' y
// 'fin-de-bloque' eran frenos del motor viejo y salieron con él; tUltimoCalceMs solo lo leían la conducción y el
// seguidor viejos. Antes:
//   motivoFreno: 'silencio' | 'sin-calce' | 'correa' | 'fin-de-linea' | 'fin-de-bloque' | null
//   ultimoCalce: number   // ultima palabra que el seguidor confirmo o dio por tentativa
//   tUltimoCalceMs: number // marca de tiempo ms de la ultima confirmacion/tentativo
export type EstadoAvance = {
  posicion: number            // en tokens, CON DECIMALES: es continua
  avanzando: boolean
  estado: EstadoModo
  motivoFreno: 'silencio' | 'sin-calce' | null
  // -G6, RESPUESTA-G6-1- las palabras por minuto de la lectura: el motor de la voz las mide como el viejo
  // -actualizarVelocidad, motorModelo.ts-. Antes -G6-: «El modelo no estima palabras por minuto: el motor de la voz
  // da 0 y la pastilla usa su ritmo de siempre».
  ppmEstimadas: number
  // -G6, RESPUESTA-G6-1- el token de la última sub-palabra dicha -modelo.tokenDicho()-, 0 si no se dijo ninguna.
  // Antes -G6-: «hasta dónde llegó el modelo: Math.floor(cStar)»
  ultimoCalce: number
}

// -G6- Adelgazada. confirmar, tentativo, falloCalce y voz existían porque el seguidor viejo empujaba al motor;
// ahora el motor oye directo -oirParcial, oirFinal, oirVolumen-. Antes:
//   confirmar(token: number, tMs: number): void   // el seguidor calzo
//   tentativo(token: number, tMs: number): void   // vino de un parcial
//   falloCalce(tMs: number, esParcial?: boolean): void  // el seguidor no calzo
//   voz(hayVoz: boolean, tMs: number): void       // del VAD o del motor
export interface MotorDeAvance {
  // lo que entregó el reconocedor: el parcial, el FINAL con sus palabras -con inicio y fin si los hay; si no,
  // NaN- y el volumen. tMs en el reloj de performance.now(). El motor de Velocidad fija no los oye.
  oirParcial(texto: string, tMs: number): void
  oirFinal(palabras: Array<{ w: string; ini: number; fin: number }>, tMs: number): void
  oirVolumen(rms: number, tMs: number): void
  estadoEn(tMs: number): EstadoAvance           // que mostrar AHORA
  // -motor sin pastilla, 13-10-2026- el estado del ultimo cuadro, SIN avanzar el motor. Para quien
  // solo mira -la pastilla del tiempo-: el unico que avanza el motor es el cuadro de la vista.
  leerEstado(): EstadoAvance
  irAToken(token: number, tMs: number): void    // el usuario movio el texto a mano
  reiniciar(): void
  // -motor-ventana, 15-12-2026- la primera y la última palabra que están en pantalla, desde la vista, en cada
  // cuadro. Solo la usa el modelo -el salto lejano va a lo que se ve-; el motor de Velocidad fija no la tiene.
  // Antes: no existía
  verRango?(primera: number, ultima: number): void
}
