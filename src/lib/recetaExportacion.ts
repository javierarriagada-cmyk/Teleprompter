// LA RECETA COMÚN DE EXPORTACIÓN -tarea 87, parte B, 04-10-2026-. Es lo que el visor le pide al
// nativo al guardar una toma: con qué estilo, qué subtítulos y -después- qué tramos y qué filtro.
// Los tramos son del plan 2 y el filtro del plan 3, y aquí quedan en null. El nativo la lee en
// RecetaExportacion.java con las MISMAS reglas de validarReceta: si se cambia una, se cambia la otra.
// -04-10-2026, Javier simplifica la 87- La receta ya no lleva la altura -margenAbajo, 0,125 en
// "Normal" y 0,35 en "Para redes"-: el subtítulo va siempre a 1/6 -MARGEN_ABAJO_SUBTITULOS en
// lib/subtitulos.ts y UbicacionSubtitulos.MARGEN_ABAJO en Java-.
// -tarea 88, 04-10-2026- Los tramos ya no quedan en null: con pausas, la receta lleva los que quedan
// -recetaDe, abajo-. El filtro sigue en null.
// -tarea 96, 05-10-2026- El filtro ya no queda en null: con un filtro que no es Natural, la receta lleva
// su tono y su matriz para Media3 -lib/filtros.ts, matrizParaMedia3-. Natural sigue en null y el camino
// de hoy no cambia.
import type { EstiloSubtitulo, Subtitulo } from './subtitulos'
// -subtítulos y color, 24-12-2026, parte 3- Antes: import { esNeutro, matrizDeTono, matrizParaMedia3, type FiltroToma, type TonoFiltro } from './filtros'
import { esNeutro, datosDeTono, intensidadValida, type FiltroToma, type TonoFiltro } from './filtros'

// -tarea 88, 04-10-2026- Los tramos ya se usan: los que QUEDAN de una toma con pausas -tramos.ts,
// tramosQueQuedan-, en el reloj del archivo. Antes: "plan 2; aquí siempre null".
export type TramoMs = { desdeMs: number; hastaMs: number }
export type RecetaExportacion = {
  version: 1
  estilo: EstiloSubtitulo // de subtitulos.ts
  subtitulos: Subtitulo[] // [] si no lleva
  tramos: TramoMs[] | null // plan 2; null = la toma entera
  // -orden 2, punto 7, 26-10-2026- Marca de agua Sigo. Con marca la receta NUNCA es copia y el camino es 'receta'.
  marca?: boolean
  // -tarea 96, 05-10-2026- La forma del plan 3, 4.4, sin pielSuave -queda para su tarea-: el tono va
  // para el registro del nativo -Sigo96- y la matriz son los 16 números de RgbMatrix, por columnas. El
  // nativo no conoce los nombres: aplica los números. null = Natural, sin filtro.
  // Antes: filtro: null // plan 3; en esta tarea, siempre null. Su forma la define el plan 3: no se inventa
  filtro: FiltroReceta | null
}
// -subtítulos y color, 24-12-2026, parte 3- EL COLOR CON INTENSIDAD: la matriz de 3 filas de 4 y las tres curvas de
// 33 puntos de tonos.json, y la intensidad de 0 a 1 -la barra va de 0 a 100-. CuboDeColor.java arma con eso el cubo
// de 33 que aplica SingleColorLut. El nativo sigue sin conocer los nombres: aplica los números.
// Antes: export type FiltroReceta = { tono: TonoFiltro; matriz: number[] }
export const PUNTOS_CURVA = 33
export type FiltroReceta = { tono: TonoFiltro; matriz: number[]; curvas: number[][]; intensidad: number }
function filtroDeReceta(f: FiltroToma): FiltroReceta | null {
  const d = datosDeTono(f.tono)
  if (!d) return null
  return { tono: f.tono, matriz: d.matriz.slice(), curvas: d.curvas.map((c) => c.slice()), intensidad: intensidadValida(f.intensidad) / 100 }
}

// Sin estilo o sin subtítulos no hay nada que dibujar: la receta lleva la lista vacía y es copia.
// -tarea 88- tramos: los que quedan de una toma con pausas. Sin pausas no viene -o viene vacío- y la
// receta lleva null, como hasta hoy: el camino de guardado es el de siempre. Con tramos la receta
// NUNCA es copia, aunque el estilo sea "No" -esCopia, abajo-.
// -tarea 96- filtro: el elegido en el visor. Natural -o sin filtro- deja null, como hasta hoy.
export function recetaDe(o: { estilo: EstiloSubtitulo; subtitulos: Subtitulo[]; tramos?: TramoMs[] | null; filtro?: FiltroToma | null; marca?: boolean }): RecetaExportacion {
  const lleva = o.estilo !== 'no' && Array.isArray(o.subtitulos) && o.subtitulos.length > 0
  return {
    version: 1,
    estilo: o.estilo,
    subtitulos: lleva ? o.subtitulos : [],
    // Antes: tramos: null, siempre.
    tramos: o.tramos && o.tramos.length > 0 ? o.tramos : null,
    // Antes: filtro: null, siempre.
    // -parte 3- Con curvas e intensidad; en intensidad 0 es Natural: null. Antes:
    // filtro: o.filtro && !esNeutro(o.filtro) ? { tono: o.filtro.tono, matriz: matrizParaMedia3(matrizDeTono(o.filtro.tono)) } : null,
    filtro: o.filtro && !esNeutro(o.filtro) ? filtroDeReceta(o.filtro) : null,
    // -orden 2, punto 7- Solo si true; si no, no va el campo -compatibilidad con recetas viejas-.
    ...(o.marca ? { marca: true } : {})
  }
}

// Nada que dibujar, cortar ni filtrar: el nativo copia la toma tal cual, sin recodificar.
// -tarea 96- Con filtro, NUNCA es copia: el color se cambia recodificando.
export function esCopia(r: RecetaExportacion): boolean {
  const sinSubtitulos = r.estilo === 'no' || !r.subtitulos || r.subtitulos.length === 0
  // -orden 2, punto 7- Con marca NUNCA es copia. Antes: return sinSubtitulos && r.tramos === null && r.filtro === null
  return sinSubtitulos && r.tramos === null && r.filtro === null && !r.marca
}

// POR DÓNDE SE GUARDA UNA TOMA -tomas-largas, 15-10-2026-. La decisión de guardarToma
// -ReproductorGrabacion-, sacada aquí para probarla sin el visor: lo mismo que hacía en línea.
//   'receta'      con pausas -tramos- o un filtro que no es Natural: exportarAGaleria, recodifica.
//   'subtitulos'  con subtítulos y sin lo anterior: guardarEnGaleriaConSubtitulos, recodifica.
//   'copia'       sin subtítulos, sin pausas y en Natural: guardarEnGaleria, los mismos bytes, NUNCA
//                 Media3 Transformer. Una toma de 25 min sin nada que cambiarle tardaba 6,5 min en
//                 guardarse porque el filtro recordado de otra toma la mandaba a recodificar.
export type CaminoDeGuardado = 'receta' | 'subtitulos' | 'copia'
export function caminoDeGuardado(o: { estilo: EstiloSubtitulo; subtitulos: Subtitulo[]; tramos?: TramoMs[] | null; filtro?: FiltroToma | null; marca?: boolean }): CaminoDeGuardado {
  const conSubtitulos = o.estilo !== 'no' && Array.isArray(o.subtitulos) && o.subtitulos.length > 0
  const conTramos = !!o.tramos && o.tramos.length > 0
  // -orden 2, punto 7- Con marca el camino es 'receta'. Antes: if (conTramos || !esNeutro(o.filtro)) return 'receta'
  if (conTramos || !esNeutro(o.filtro) || o.marca) return 'receta'
  return conSubtitulos ? 'subtitulos' : 'copia'
}

// null si sirve; si no, por qué no. Los tramos, si vienen, van ordenados y sin encimarse.
export function validarReceta(r: RecetaExportacion): string | null {
  if (!r || r.version !== 1) return 'versión desconocida'
  // -subtítulos y color, 24-12-2026, parte 2- Los estilos nuevos, como RecetaExportacion.java. Antes:
  // if (!['no', 'amarillo', 'rojo', 'formal'].includes(r.estilo)) return 'estilo desconocido'
  // -estilos y filtros, parte 2- Con Impacto, Luz y Trazo. Antes:
  // if (!['no', 'limpio', 'palabra', 'caja', 'editorial'].includes(r.estilo)) return 'estilo desconocido'
  if (!['no', 'limpio', 'palabra', 'caja', 'editorial', 'impacto', 'luz', 'trazo'].includes(r.estilo)) return 'estilo desconocido'
  if (!Array.isArray(r.subtitulos)) return 'subtítulos no es una lista'
  if (r.tramos !== null) {
    if (!Array.isArray(r.tramos)) return 'tramos no es una lista'
    let fin = -1
    for (const t of r.tramos) {
      if (!t || !Number.isFinite(t.desdeMs) || !Number.isFinite(t.hastaMs)) return 'tramo sin cifras'
      if (t.desdeMs < 0 || t.hastaMs <= t.desdeMs) return 'tramo al revés'
      if (t.desdeMs < fin) return 'tramos desordenados'
      fin = t.hastaMs
    }
  }
  // -tarea 96, 05-10-2026- El filtro, si viene: un tono -texto, para el registro- y 16 números finitos.
  // Las mismas reglas en RecetaExportacion.java -desdeValores-. No se exige que el tono sea uno de los
  // seis: el nativo no los conoce, y así un tono nuevo no pide APK. Antes: if (r.filtro !== null)
  // return 'filtro no va en esta tarea'.
  // -subtítulos y color, 24-12-2026, parte 3- Ahora la matriz es de 12 números -3 filas de 4-, y vienen tres curvas de
  // 33 números entre 0 y 1 y una intensidad mayor que 0 y hasta 1. Las mismas reglas en RecetaExportacion.java. Antes:
  //   if (!Array.isArray(f.matriz) || f.matriz.length !== 16) return 'matriz de filtro sin 16 números'
  if (r.filtro !== null) {
    const f = r.filtro as any
    const cifra = (n: unknown) => typeof n === 'number' && Number.isFinite(n)
    if (!f || typeof f !== 'object') return 'filtro no es un objeto'
    if (typeof f.tono !== 'string' || f.tono.length === 0) return 'filtro sin tono'
    if (!Array.isArray(f.matriz) || f.matriz.length !== 12) return 'matriz de filtro sin 12 números'
    if (!f.matriz.every(cifra)) return 'matriz de filtro sin cifras'
    if (!Array.isArray(f.curvas) || f.curvas.length !== 3) return 'filtro sin tres curvas'
    for (const c of f.curvas) {
      if (!Array.isArray(c) || c.length !== PUNTOS_CURVA) return `curva de filtro sin ${PUNTOS_CURVA} puntos`
      if (!c.every((n: unknown) => cifra(n) && (n as number) >= 0 && (n as number) <= 1)) return 'curva de filtro fuera de 0..1'
    }
    if (!cifra(f.intensidad) || f.intensidad <= 0 || f.intensidad > 1) return 'intensidad de filtro fuera de 0..1'
  }
  // -orden 2, punto 7- marca, si viene, es boolean.
  if ('marca' in r && r.marca !== undefined && typeof (r as { marca?: unknown }).marca !== 'boolean') return 'marca no es boolean'
  return null
}

