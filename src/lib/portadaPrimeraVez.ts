import { CLAVE_PRIMERA_TOMA } from './analitica'

// LA PORTADA DE PRIMERA VEZ -encargo «portada y editor», 16-12-2026, decisión de Javier-. La tarjeta de la portada
// cambia solo para quien todavía no terminó ninguna toma -lectura o grabación- y tiene en la tarjeta el guion «Hola»
// -app/bienvenida.ts-: «Tu primer guion», la tira «Así te sigue», «Leer en voz alta» que va directo a la lectura y
// «Grabar video». Sin cartel de Sigo+ mientras tanto -cartelPrueba.ts-. En cualquier otro caso la portada queda
// exactamente como estaba. Aquí vive solo la lógica; lo que se ve, en TarjetaLectura.tsx y TiraAsiTeSigue.tsx.
//
// LA SEÑAL TIENE QUE AGUANTAR A QUIEN ACTUALIZA. «Un usuario que ya usó Sigo no puede ver la portada de primera vez.»
// Quien viene de la 1.5 no tiene la marca de la primera toma de la analítica -CLAVE_PRIMERA_TOMA, existe desde la
// 1.6, AN1-, y una 1.6 anterior pudo terminar tomas por caminos que no la escriben. Por eso basta UNA de estas para
// decir que no es la primera vez:
//   - la marca propia de esta función, CLAVE_TOMA_HECHA, que App escribe al terminar una toma que partió;
//   - la marca de la primera toma de la analítica. Se escribe en localStorage AUNQUE la recolección esté apagada
//     -AN1 y AN2, «conocido y aceptado»-: no depende de que Analytics esté encendido;
//   - la oferta inicial ya vista -sigo_oferta_inicial_vista, oferta.ts-: sale al terminar la primera toma, y la
//     1.5 ya la escribía;
//   - una grabación guardada en Videos: es una toma terminada, de cualquier versión;
//   - un guion que no es «Hola», aunque esté archivado: alguien que escribió el suyo ya usó Sigo;
//   - una suscripción a Sigo+ vigente: quien pagó ya conoce Sigo.
// Se dejan fuera a propósito el permiso del micrófono y el aviso de límite gratis: se escriben al tocar Empezar, antes
// de que la toma termine, y el encargo pide la portada hasta que termine la primera.
// Si localStorage no se puede leer, cuenta como usado -con su aviso-: es mejor perder la portada de primera vez que
// mostrársela a quien ya usó Sigo.

export const CLAVE_TOMA_HECHA = 'sigo_toma_hecha'
// La misma clave de oferta.ts -CLAVE_INICIAL-. Es una COPIA del valor: allá no se exporta y no se toca oferta.ts
// por esto. Si cambia allá, cambia aquí.
const CLAVE_OFERTA_INICIAL = 'sigo_oferta_inicial_vista'
const MARCAS_DE_TOMA = [CLAVE_TOMA_HECHA, CLAVE_PRIMERA_TOMA, CLAVE_OFERTA_INICIAL]

// El guion «Hola» se crea con id 'bienvenida-' + la hora -App.tsx, GUION DE BIENVENIDA-, en cualquier idioma.
export function esGuionHola(id: string | null | undefined): boolean {
  return typeof id === 'string' && id.startsWith('bienvenida-')
}

// ¿Quedó guardada alguna marca de una toma terminada? Lee localStorage.
export function huboTomaGuardada(): boolean {
  try {
    return MARCAS_DE_TOMA.some((clave) => localStorage.getItem(clave) === '1')
  } catch (e) {
    console.warn('[primera vez]', 'sin localStorage; la portada queda como siempre:', e)
    return true
  }
}

// App la llama al terminar una toma que partió -handleStop, junto a toma_terminada-. Si no se puede guardar, se dice:
// la portada de primera vez volvería en la próxima apertura, salvo que otra señal la tape.
export function marcarTomaHecha(): void {
  try {
    localStorage.setItem(CLAVE_TOMA_HECHA, '1')
  } catch (e) {
    console.warn('[primera vez]', 'no se pudo guardar la marca de la toma:', e)
  }
}
// Para las pruebas.
export function olvidarTomaHecha(): void {
  try { localStorage.removeItem(CLAVE_TOMA_HECHA) } catch { /* */ }
}

export type EntradaPrimeraVez = {
  // El guion de la tarjeta -guionDeLaTarjeta, portada.ts-, o undefined si no hay.
  idGuionTarjeta: string | undefined
  // Todos los guiones, archivados también.
  idsGuiones: readonly string[]
  cantidadGrabaciones: number
  conSuscripcion: boolean
  huboToma: boolean
}

export function decidirPrimeraVez(e: EntradaPrimeraVez): boolean {
  if (!esGuionHola(e.idGuionTarjeta)) return false
  if (e.huboToma || e.cantidadGrabaciones > 0 || e.conSuscripcion) return false
  return e.idsGuiones.every((id) => esGuionHola(id))
}

// La primera vez, «Leer en voz alta» va directo a la lectura con voz, sin el dock de LISTO. Después, Leer abre el
// dock como siempre.
export function decidirEntradaLeer(primeraVez: boolean): 'directo' | 'panel' {
  return primeraVez ? 'directo' : 'panel'
}
