// Cabecera del registro del motor: la misma para la app y para la ventana flotante.
// Incluye el guion tal cual se leyó, que la vara necesita para alinear.

export type DatosCabecera = {
  engine: string
  fontSize: number
  tipoFuente: string
  columnaAngosta: boolean
  marginPercent: number
  anclajeZona: string
  layout: string
  idioma: string
  guionTexto: string
  camino?: string
}

export function cabeceraMotor(d: DatosCabecera): string {
  const lineas = [
    `# motor de voz: ${d.engine}`,
    `# letra: ${d.fontSize} px, ${d.tipoFuente}`,
    `# columna: ${d.columnaAngosta ? 'angosta' : 'completa'}, margen ${d.marginPercent}%`,
    `# donde lees: ${d.anclajeZona}`,
    // EL DISEÑO DE LA PANTALLA -tarea 89, 04-10-2026-. Para separar en el registro las
    // tomas de pie -tel-v- de las de lado -tel-h-: de lado no avanzaba y desde el
    // registro no se sabía cómo estaba el teléfono. Va con el tamaño de la ventana.
    // -mezcla con la 83, 04-10-2026- El diseño entero, con la tableta: «horizontal» también
    // es tab-h. Antes: ${horizontal ? 'tel-h' : 'tel-v'}.
    // -G1b, 08-12-2026- Toda la cabecera vino de App.tsx a este archivo, común con la ventana flotante.
    `# diseño: ${d.layout}, ventana ${typeof window !== 'undefined' ? window.innerWidth : 0}x${typeof window !== 'undefined' ? window.innerHeight : 0}`,
    // El idioma del guion -28-09-2026-: elige el reconocedor y, en ingles, la
    // comparacion por sonido del seguidor. Sin esto habia que deducirlo del texto.
    `# idioma: ${d.idioma}`,
    '# ---------- GUION, TAL CUAL SE LEYO ----------',
    ...d.guionTexto.split('\n').map((l) => `# | ${l}`),
    '# ---------------------------------------------'
  ]
  if (d.camino) lineas.unshift(`# camino: ${d.camino}`)
  return lineas.join('\n')
}
