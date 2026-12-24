// EL DESFASE DE LA CÁMARA -encargo «subtítulos y color», 24-12-2026, parte 1-.
//
// El subtítulo salía tarde: en una toma del moto g86, 830 ms detrás de la voz, parejo de principio a fin. La
// causa: iniciarTomaVideo -tomaVideo.ts- pone el cero del registro -inicioVideoEpochMs y abrirPalabrasDeToma()-
// cuando VUELVE startRecordVideo, y eso es el pedido, no el primer cuadro. Entre el pedido y el aviso
// VideoRecordEvent.Start pasan de 70 a 1.100 ms según el teléfono y la vez, así que no sirve restar un número
// fijo. Start tampoco sirve: CameraX lo manda antes del primer cuadro.
//
// EL CERO VERDADERO sale de VideoRecordEvent.Status: hora de llegada menos getRecordedDurationNanos(), quedándose
// con el MENOR valor de toda la toma y saltándose los avisos con duración 0. Lo calcula CameraXView.java -el
// parche de scripts/parcharCamara.mjs, CERO_DEL_VIDEO; desde la medida del g86 manda la hora del primer cuadro que
// guarda CameraX y la cuenta de Status queda de respaldo- y lo entrega CamaraNativaPlugin.ceroDelVideo(). Aquí se
// convierte en el desfase y se aplica UNA sola vez, al cortar la toma:
//   a) a desdeMs y hastaMs de cada pausa del sidecar, sin bajar de 0 y antes de cerrarAbiertas;
//   b) como una línea de la cabecera del .palabras.txt y del .motor.txt -LINEA_DESFASE-;
//   c) armarPalabras -subtitulos.ts- lee esa línea y la resta de las horas de las palabras y de los calces.
// Las filas del registro quedan como están. Una toma vieja sin esa línea se ve igual que antes.
import type { PausaToma } from './tramos'

// Más de esto no es un desfase de la cámara: es un dato malo -un cero de otra toma, un reloj que saltó-.
export const DESFASE_MAXIMO_MS = 5000

// El desfase en ms, o 0 si no hay dato o no está entre 0 y DESFASE_MAXIMO_MS. motivo dice por qué se usó 0, para
// el console.warn de quien llama: nada se descarta en silencio.
export function desfaseCamara(cero: number | null | undefined, inicioVideoEpochMs: number): { ms: number; motivo: string | null } {
  if (cero === null || cero === undefined || !Number.isFinite(cero)) return { ms: 0, motivo: 'la cámara no entregó el cero del video' }
  if (!Number.isFinite(inicioVideoEpochMs) || inicioVideoEpochMs <= 0) return { ms: 0, motivo: 'la toma no tiene hora de inicio' }
  const d = Math.round(cero - inicioVideoEpochMs)
  if (d < 0 || d > DESFASE_MAXIMO_MS) return { ms: 0, motivo: `el desfase medido -${d} ms- no está entre 0 y ${DESFASE_MAXIMO_MS}` }
  return { ms: d, motivo: null }
}

// a) Las pausas, llevadas al reloj del archivo: se les resta el desfase sin bajar de 0. Una abierta -hastaMs
// null- sigue abierta: la cierra cerrarAbiertas después, con la duración medida.
export function corregirPausas(pausas: PausaToma[] | undefined, desfaseMs: number): PausaToma[] | undefined {
  if (!pausas || pausas.length === 0 || !desfaseMs) return pausas
  return pausas.map((p) => ({
    ...p,
    desdeMs: Math.max(0, p.desdeMs - desfaseMs),
    hastaMs: p.hastaMs === null ? null : Math.max(0, p.hastaMs - desfaseMs)
  }))
}

// b) La línea de la cabecera. Sin tildes, como las otras líneas de la cabecera del registro.
export function lineaDesfase(desfaseMs: number): string {
  return `# desfase de la camara (ms): ${Math.round(desfaseMs)}`
}

// c) El desfase de un registro: el de su línea, o 0 si no la tiene -una toma de antes- o si no se entiende.
export function desfaseDelRegistro(registro: string): number {
  const m = registro.match(/^# desfase de la camara \(ms\):\s*(-?\d+)\s*$/m)
  if (!m) return 0
  const d = Number(m[1])
  return Number.isFinite(d) && d >= 0 && d <= DESFASE_MAXIMO_MS ? d : 0
}
