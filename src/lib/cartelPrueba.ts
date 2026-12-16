import { abrirOferta, marcarOfertaInicialVista, type LugarOferta } from './oferta'
import { registrar } from './analitica'

// EL CARTEL DE LA PRUEBA EN LA PORTADA -orden G7, parte 1, 10-12-2026-. Analytics, primeras aperturas del 05 al
// 08-12-2026: de 117 personas nuevas, 45 nunca vieron la oferta y 38 de ellas se fueron antes de leer o grabar algo.
// La oferta inicial sale recién al terminar la primera toma -oferta.ts, abrirOfertaInicialSiCorresponde-, así que
// quien no llega ahí nunca sabe que hay prueba. Aquí vive solo la lógica; lo que se ve, en CartelPrueba.tsx.
//
//   - Aparece solo si se cumplen las tres: sin suscripción, la oferta vigente trae prueba -ofertaTraePruebaGratis()
//     da true; null o false no- y nunca se cerró.
//   - Se cierra para siempre al tocar la X o Probar, y también en cuanto se ve una suscripción -decisión de Javier,
//     10-12-2026-: aunque la suscripción termine después, el cartel no vuelve.

export const CLAVE_CARTEL_CERRADO = 'sigo_cartel_prueba_cerrado'

export function cartelCerrado(): boolean {
  try { return localStorage.getItem(CLAVE_CARTEL_CERRADO) === '1' } catch { return false }
}
// Si no se puede guardar, se dice: el cartel volvería en la próxima apertura.
export function cerrarCartel(): void {
  try {
    localStorage.setItem(CLAVE_CARTEL_CERRADO, '1')
  } catch (e) {
    console.warn('[cartel]', 'no se pudo guardar el cierre del cartel:', e)
  }
}
// Para las pruebas.
export function olvidarCartel(): void {
  try { localStorage.removeItem(CLAVE_CARTEL_CERRADO) } catch { /* */ }
}

// ¿Se muestra? Solo con las tres condiciones. traePrueba null -todavía no responde o no se pudo preguntar- no muestra.
// -portada y editor, 16-12-2026, decisión de Javier- Y nunca en la portada de primera vez -lib/portadaPrimeraVez.ts-:
// mientras no hay una toma, la portada enseña a leer y no vende. Desde la primera toma vuelve con las reglas de
// siempre. primeraVez es opcional: quien no la pasa decide como antes. No cierra el cartel: solo lo deja para después.
// Antes:
// export function decidirCartelPrueba(c: { conSuscripcion: boolean; traePrueba: boolean | null; cerrado: boolean }): boolean {
//   return !c.conSuscripcion && c.traePrueba === true && !c.cerrado
// }
export function decidirCartelPrueba(c: { conSuscripcion: boolean; traePrueba: boolean | null; cerrado: boolean; primeraVez?: boolean }): boolean {
  if (c.primeraVez === true) return false
  return !c.conSuscripcion && c.traePrueba === true && !c.cerrado
}

// X: guarda el cierre y lo anota.
export function cerrarCartelConX(): void {
  cerrarCartel()
  void registrar('cartel_prueba', { accion: 'cerrar' })
}

// Probar: guarda el cierre, lo anota y abre el paywall de siempre. Si abrirOferta da true -la oferta se presentó-,
// la oferta inicial queda vista: no vuelve a salir al terminar la primera toma. Con false -sin plugin, sin Purchases o
// error- no se marca. abrir se recibe para las pruebas.
export async function probarDesdeCartel(abrir: (lugar: LugarOferta) => Promise<boolean> = abrirOferta): Promise<boolean> {
  cerrarCartel()
  void registrar('cartel_prueba', { accion: 'probar' })
  const ok = await abrir('cartelPortada')
  if (ok) marcarOfertaInicialVista()
  return ok
}
