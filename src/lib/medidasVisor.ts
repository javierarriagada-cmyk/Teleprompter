// LAS MEDIDAS DE LA PANTALLA DEL VIDEO -24-12-2026-. Una sola regla para el teléfono y la tableta, de pie y de
// lado, con el video vertical u horizontal. Son las del dibujo que aprobó Javier. Todo en dp -px de CSS-.
export interface Bordes { arriba: number; derecha: number; abajo: number; izquierda: number }
export interface Caja { x: number; y: number; ancho: number; alto: number }
export interface MedidasVisor {
  // 'pie': los controles van sobre el video. 'panel': de lado con un video vertical, al costado. 'columna': de lado
  // con un video horizontal, el avance debajo del video y lo demás en una columna.
  forma: 'pie' | 'panel' | 'columna'
  video: Caja
  cabecera: Caja
  avance: Caja
  // Las pestañas y las muestras no existen en una toma guardada.
  pestanas: Caja | null
  muestras: Caja | null
  acciones: Caja
  // El lado de cada muestra y el alto de Guardar.
  muestra: number
  altoGuardar: number
}

export const ALTO_CABECERA = 56
export const ALTO_FILA = 48
export const ANCHO_CONTROLES = 640
export const ANCHO_PANEL = 480
// Lo que ocupa el nombre bajo la muestra.
export const ALTO_NOMBRE = 22
// Donde termina el subtítulo en un video vertical -FIN_VERTICAL, dibujoSubtitulo.ts-.
const FIN_SUBTITULO = 0.79

export function medidasVisor(p: {
  ancho: number
  alto: number
  bordes: Bordes
  // Ancho dividido por alto del video. Sin dato, 9/16.
  proporcion?: number | null
  guardada: boolean
}): MedidasVisor {
  const { ancho: W, alto: H, bordes: b, guardada } = p
  const a = p.proporcion && Number.isFinite(p.proporcion) && p.proporcion > 0 ? p.proporcion : 9 / 16
  const horizontal = a > 1
  const deLado = W > H && W >= 600
  const compacto = deLado ? H - b.arriba - b.abajo < 400 : H < 800
  const muestra = compacto ? 64 : 74
  const altoGuardar = compacto ? 52 : 56
  const aire = compacto ? 6 : 12
  const altoMuestras = muestra + ALTO_NOMBRE

  if (!deLado) {
    const ancho = Math.min(W, ANCHO_CONTROLES)
    const x = (W - ancho) / 2
    const yAcciones = H - b.abajo - aire - altoGuardar
    const yMuestras = yAcciones - aire - altoMuestras
    const yPestanas = yMuestras - ALTO_FILA
    const yAvance = (guardada ? yAcciones - aire : yPestanas) - ALTO_FILA
    let video: Caja
    if (horizontal) {
      const y0 = b.arriba + ALTO_CABECERA
      const libre = Math.max(0, yAvance - y0)
      const alto = Math.min((W > ANCHO_CONTROLES ? W - 48 : W) / a, libre)
      video = { x: (W - alto * a) / 2, y: y0 + (libre - alto) / 2, ancho: alto * a, alto }
    } else {
      // Desde arriba, detrás de la barra de estado. Llena el ancho, salvo que el subtítulo quedaría bajo el avance.
      const alto = Math.max(0, Math.min(W / a, (yAvance - 8) / FIN_SUBTITULO, H))
      video = { x: (W - alto * a) / 2, y: 0, ancho: alto * a, alto }
    }
    return {
      forma: 'pie', video, muestra, altoGuardar,
      cabecera: { x: 0, y: b.arriba, ancho: W, alto: ALTO_CABECERA },
      avance: { x, y: yAvance, ancho, alto: ALTO_FILA },
      pestanas: guardada ? null : { x, y: yPestanas, ancho, alto: ALTO_FILA },
      muestras: guardada ? null : { x, y: yMuestras, ancho, alto: altoMuestras },
      acciones: { x, y: yAcciones, ancho, alto: altoGuardar }
    }
  }

  const util = Math.max(0, W - b.izquierda - b.derecha)
  const altoUtil = Math.max(0, H - b.arriba - b.abajo)
  if (horizontal) {
    const altoTope = Math.max(0, altoUtil - ALTO_FILA)
    const columna = Math.max(204, Math.min(300, util - altoTope * a))
    const anchoVideo = Math.max(0, Math.min(util - columna, altoTope * a))
    const alto = anchoVideo / a
    const y = b.arriba + (altoUtil - alto - ALTO_FILA) / 2
    const x = b.izquierda + anchoVideo
    const ancho = util - anchoVideo
    // En la columna: Guardar a todo el ancho y, debajo, Repetir, Borrar y Compartir.
    const yAcciones = H - b.abajo - 8 - 104
    const yMuestras = b.arriba + ALTO_CABECERA + 46
    return {
      forma: 'columna', muestra: Math.min(96, (ancho - 42) / 2), altoGuardar: 48,
      video: { x: b.izquierda, y, ancho: anchoVideo, alto },
      cabecera: { x, y: b.arriba, ancho, alto: ALTO_CABECERA },
      avance: { x: b.izquierda, y: y + alto, ancho: anchoVideo, alto: ALTO_FILA },
      pestanas: guardada ? null : { x, y: b.arriba + ALTO_CABECERA, ancho, alto: 46 },
      muestras: guardada ? null : { x, y: yMuestras, ancho, alto: Math.max(0, yAcciones - 10 - yMuestras) },
      acciones: { x, y: yAcciones, ancho, alto: 104 }
    }
  }
  // El video a todo el alto y el panel al lado; el grupo, centrado.
  const anchoVideo = Math.min(altoUtil * a, Math.max(0, util - 320))
  const alto = anchoVideo / a
  const ancho = Math.min(ANCHO_PANEL, util - anchoVideo)
  const xVideo = b.izquierda + (util - anchoVideo - ancho) / 2
  const x = xVideo + anchoVideo
  const altoPanel = ALTO_CABECERA + ALTO_FILA + (guardada ? 0 : ALTO_FILA + altoMuestras) + altoGuardar + 3 * aire
  const y = b.arriba + (altoUtil - altoPanel) / 2
  const yAvance = y + ALTO_CABECERA
  const yPestanas = yAvance + ALTO_FILA
  const yMuestras = yPestanas + ALTO_FILA
  return {
    forma: 'panel', muestra, altoGuardar,
    video: { x: xVideo, y: b.arriba + (altoUtil - alto) / 2, ancho: anchoVideo, alto },
    cabecera: { x, y, ancho, alto: ALTO_CABECERA },
    avance: { x, y: yAvance, ancho, alto: ALTO_FILA },
    pestanas: guardada ? null : { x, y: yPestanas, ancho, alto: ALTO_FILA },
    muestras: guardada ? null : { x, y: yMuestras, ancho, alto: altoMuestras },
    acciones: { x, y: (guardada ? yPestanas : yMuestras + altoMuestras) + 2 * aire, ancho, alto: altoGuardar }
  }
}
