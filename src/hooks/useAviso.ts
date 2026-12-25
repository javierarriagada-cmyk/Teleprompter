// Salio de App.tsx el 29-09-2026, tarea 81: el aviso breve -el que aparece abajo unos
// segundos, a veces con un boton de accion-. Guarda que aviso hay y su temporizador.
// cerrarAviso hace lo que hacia el boton de accion antes de ejecutarla: limpia el
// temporizador y quita el aviso.
import { useCallback, useRef, useState } from 'react'
import { movimientoApagado } from '../lib/movimientoApagado'

export interface AvisoInfo {
  texto: string
  accionTexto?: string
  alEjecutarAccion?: () => void
  // -portugues-voz, punto 7, 2026-10-22- La acción en el color del texto del aviso, en negrita, y no en
  // --aviso-accion, que es el rojo de borrar. La pide el aviso del idioma del guion; «Deshacer» no la
  // pide y sigue en rojo.
  accionNeutra?: boolean
  // -portugues-voz, 2026-10-22- El idioma en que esta escrito el aviso, si no es el de la app. El aviso del
  // idioma del guion sale en el idioma del GUION -«Your script is in English...» con la app en español-, y
  // TalkBack elige la voz por el lang: sin el, lo leeria con voz española -lib/idioma.ts, reflejarEnDocumento-.
  idioma?: string
  // -orden 2, punto 3, 26-10-2026- Aviso tocable entero con chevron -lámina 2A-: al tocarlo corre alTocar.
  // Los avisos de hoy, con o sin botón de acción, no cambian.
  tocable?: boolean
  alTocar?: () => void
  // -pasada teléfono PR 157, 27-10-2026- Dónde flota. 'mitad' = cerca del centro.
  // 'limite': Antes = tercio superior. 2026-10-27 = borde inferior a 1/3 del alto desde abajo
  // (sobre pastilla/botones, sin tapar la línea leída). Sin colocacion, abajo como siempre.
  colocacion?: 'limite' | 'mitad'
  // Grabación sobre la cámara: fondo claro de contraste (variables --aviso-sobre-camara-*).
  contrasteGrabacion?: boolean
  // -cobro-visible avisos, 2026-10-28- Segunda línea (peso 400). Lectura del minuto 2;
  // grabación no la pasa. Antes: el aviso de lectura iba en una sola cadena.
  textoSecundario?: string
  // -avisos de guardado, B, 22-12-2026- «VIDEO GUARDADO»: la toma -idToma- y la copia recién guardada en la galería -uri-.
  // Con esto el aviso sabe si el visor está abierto en ESA toma -va sobre el video- y qué comparte su botón. compartible
  // se decide al aparecer: con el visor cerrado y en la portada lleva Compartir -AvisoBreve, AvisoVideoGuardado-.
  // -tres videos sin marca, 25-12-2026- quedan: cuántos videos sin marca de agua quedan -la segunda línea de «Video
  // guardado»-; null o ausente, sin segunda línea. Antes: guardado?: { idToma: string | null; uri: string | null; compartible: boolean }
  guardado?: { idToma: string | null; uri: string | null; compartible: boolean; quedan?: number | null }
  // Los 200 ms en que «Video guardado» se va -baja 12 y se apaga-. Los demás avisos se van de golpe, como siempre.
  saliendo?: boolean
  // Cuál aviso es: cambia con cada mostrarAviso. AvisoBreve lo usa de key para que un aviso nuevo empiece su entrada.
  serie?: number
}

// -avisos de guardado, B2- Lo que dura la salida de «Video guardado». El mismo número que .aviso-video-guardado.saliendo.
export const MS_SALE_VIDEO_GUARDADO = 200
// -avisos de guardado, B3 y B4- Lo que dura «Video guardado»: 4 s el corto, 10 s el que lleva Compartir. Son los de los
// avisos del propio Android -SnackbarHost de Material 3: SnackbarDuration.Short y Long-.
export const MS_AVISO_CORTO = 4000
export const MS_AVISO_LARGO = 10000
// -tres videos sin marca, 25-12-2026- «Video guardado» con la cuenta de videos sin marca y sin botón: 6 s.
export const MS_AVISO_CUENTA = 6000
// Lo que dura «Video guardado»: 10 s si lleva botón -Compartir en la portada o «Ver Sigo+»-; 6 s con la cuenta y sin
// botón; 4 s sin cuenta ni botón.
export function msVideoGuardado(o: { conBoton: boolean; conCuenta: boolean }): number {
  return o.conBoton ? MS_AVISO_LARGO : o.conCuenta ? MS_AVISO_CUENTA : MS_AVISO_CORTO
}

// El color de la acción del aviso, solo con variables que ya existen: --color-texto es el del texto del
// aviso -AvisoBreve-, --aviso-accion el rojo de borrar.
// -ajustes-accesible, 25-10-2026- Ahora el texto del aviso es --aviso-texto -superficie invertida-. Antes: «--color-texto
// es el del texto del aviso».
// Recibe el aviso entero: con Pick<AvisoInfo, 'accionNeutra'> TypeScript rechazaba un aviso sin ese campo.
export function colorAccionAviso(info: AvisoInfo): string {
  // -ajustes-accesible, 25-10-2026, decisión de Javier- La acción neutra va en el texto del aviso invertido: con
  // --color-texto quedaba texto claro sobre aviso claro. Antes: return info.accionNeutra ? 'var(--color-texto)' : 'var(--aviso-accion)'
  return info.accionNeutra ? 'var(--aviso-texto)' : 'var(--aviso-accion)'
}

export function useAviso() {
  const [avisoInfo, setAvisoInfo] = useState<AvisoInfo | null>(null)
  // UN SOLO TEMPORIZADOR, también durante la salida de «Video guardado» -avisos de guardado, B6-: el que borra el aviso
  // y el que termina su salida van aquí, así que un aviso nuevo -mostrarAviso- o cerrarAviso los cancelan a los dos y
  // un temporizador viejo nunca borra un aviso nuevo.
  const timerAvisoRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const serieRef = useRef<number>(0)

  const mostrarAviso = useCallback((
    msg: string,
    // -portugues-voz, punto 7, 2026-10-22- Antes: opciones?: { accionTexto?: string; alEjecutarAccion?: () => void; duracionMs?: number }
    // -portugues-voz, 2026-10-22- Suma idioma. Antes: opciones?: { ...; duracionMs?: number; accionNeutra?: boolean }
    // -orden 2, punto 3- Suma tocable y alTocar. Antes: opciones?: { ...; idioma?: string }
    // -pasada teléfono PR 157- Suma colocacion y contrasteGrabacion.
    // -cobro-visible avisos, 2026-10-28- Suma textoSecundario.
    // -avisos de guardado, B, 22-12-2026- Suma guardado. Antes: opciones?: { ...; textoSecundario?: string }
    opciones?: { accionTexto?: string; alEjecutarAccion?: () => void; duracionMs?: number; accionNeutra?: boolean; idioma?: string; tocable?: boolean; alTocar?: () => void; colocacion?: 'limite' | 'mitad'; contrasteGrabacion?: boolean; textoSecundario?: string; guardado?: AvisoInfo['guardado'] }
  ) => {
    if (timerAvisoRef.current) clearTimeout(timerAvisoRef.current)
    serieRef.current += 1
    setAvisoInfo({
      texto: msg,
      accionTexto: opciones?.accionTexto,
      alEjecutarAccion: opciones?.alEjecutarAccion,
      accionNeutra: opciones?.accionNeutra,
      idioma: opciones?.idioma,
      tocable: opciones?.tocable,
      alTocar: opciones?.alTocar,
      colocacion: opciones?.colocacion,
      contrasteGrabacion: opciones?.contrasteGrabacion,
      textoSecundario: opciones?.textoSecundario,
      guardado: opciones?.guardado,
      serie: serieRef.current
    })
    const dur = opciones?.duracionMs ?? 2000
    // Antes, para todos los avisos:
    // timerAvisoRef.current = setTimeout(() => {
    //   setAvisoInfo(null)
    //   timerAvisoRef.current = null
    // }, dur)
    // -avisos de guardado, B2- «Video guardado» se va bajando 12 px en 200 ms: primero se marca saliendo y recién al
    // terminar se borra, con el mismo temporizador -B6-. Con las animaciones apagadas, o cualquier otro aviso, de golpe.
    const conSalida = !!opciones?.guardado && !movimientoApagado()
    timerAvisoRef.current = setTimeout(() => {
      if (!conSalida) {
        setAvisoInfo(null)
        timerAvisoRef.current = null
        return
      }
      setAvisoInfo((a) => (a ? { ...a, saliendo: true } : a))
      timerAvisoRef.current = setTimeout(() => {
        setAvisoInfo(null)
        timerAvisoRef.current = null
      }, MS_SALE_VIDEO_GUARDADO)
    }, dur)
  }, [])

  const cerrarAviso = useCallback(() => {
    if (timerAvisoRef.current) clearTimeout(timerAvisoRef.current)
    setAvisoInfo(null)
  }, [])

  return { avisoInfo, mostrarAviso, cerrarAviso }
}
