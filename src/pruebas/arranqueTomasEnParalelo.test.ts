import { describe, expect, test, vi, beforeEach } from 'vitest'

// EL ARRANQUE NO ESPERA LAS TOMAS DE A UNA -encargo 3, arranque en frío, 12-12-2026-.
//
// Antes de que se vaya la pantalla de arranque, Sigo lee el sidecar de cada toma y pregunta si su video
// sigue en la galería. Eran llamadas al lado nativo de a una. Ahora van a la vez, con tope, y el resultado
// es el mismo y en el mismo orden. Además, la búsqueda de mp4 por las carpetas de la app solo se hace si
// alguna toma hay que rescatarla. Estas pruebas miran solo la lógica: cuántas llamadas hay en curso a la
// vez, el orden de lo que vuelve y si se buscó o no.

const enCurso = { ahora: 0, maximo: 0 }
const estado = {
  nombres: [] as string[],
  sidecars: new Map<string, string>(),
  enGaleria: new Set<string>(),
  busquedas: 0
}

async function contarEnCurso<T>(fn: () => T): Promise<T> {
  enCurso.ahora++
  enCurso.maximo = Math.max(enCurso.maximo, enCurso.ahora)
  // Una vuelta por el puente: la respuesta llega después, no en el mismo instante.
  await new Promise((r) => setTimeout(r, 1))
  enCurso.ahora--
  return fn()
}

vi.mock('@capacitor/core', async (importOriginal) => {
  const actual: any = await importOriginal()
  return { ...actual, Capacitor: { ...actual.Capacitor, isNativePlatform: () => true } }
})
vi.mock('../lib/archivosNativos', async (importOriginal) => {
  const actual: any = await importOriginal()
  return {
    ...actual,
    directorioGrabaciones: async () => '/grabaciones',
    listarDirectorio: async () => estado.nombres,
    leerTexto: (ruta: string) => contarEnCurso(() => {
      const t = estado.sidecars.get(ruta)
      if (t === undefined) throw new Error('no existe')
      return t
    }),
    buscarMp4Recientes: async () => { estado.busquedas++; return [] },
    existeEnGaleria: (uri: string) => contarEnCurso(() => estado.enGaleria.has(uri)),
    bytesDe: async () => 0,
    analizarVideo: async () => ({ duracionMs: 5000, bytes: 1000, tienePistaAudio: true, nivelRmsDb: -20 }),
    moverArchivo: async (_de: string, a: string) => a,
    escribirTexto: async () => {},
    borrarArchivo: async () => {},
    extraerMiniatura: async (_r: string, destino: string) => destino
  }
})

import { quitarTomasSinVideo, recuperarTomasPendientes } from '../lib/tomaVideo'
import { enParalelo, TOPE_LLAMADAS_ARRANQUE } from '../lib/enParalelo'
import { RepositorioGrabacionesMemoria } from '../datos/RepositorioGrabacionesMemoria'
import { grabacionNueva } from '../datos/modelo'

beforeEach(() => {
  enCurso.ahora = 0
  enCurso.maximo = 0
  estado.nombres = []
  estado.sidecars.clear()
  estado.enGaleria.clear()
  estado.busquedas = 0
})

function sidecarJson(id: string, estadoToma: 'lista' | 'incompleta' | 'grabando'): string {
  return JSON.stringify({ id, tituloGuion: 'Guion', creado: 1000, milisegundos: 5000, bytes: 1000, estado: estadoToma })
}

describe('enParalelo', () => {
  test('devuelve los resultados en el orden de la lista, aunque terminen en otro orden', async () => {
    const r = await enParalelo([30, 1, 15, 5], 4, async (ms, i) => {
      await new Promise((res) => setTimeout(res, ms))
      return `${i}:${ms}`
    })
    expect(r).toEqual(['0:30', '1:1', '2:15', '3:5'])
  })

  test('no pasa del tope de llamadas en curso', async () => {
    let ahora = 0
    let maximo = 0
    await enParalelo(Array.from({ length: 20 }, (_, i) => i), 3, async () => {
      ahora++
      maximo = Math.max(maximo, ahora)
      await new Promise((res) => setTimeout(res, 1))
      ahora--
    })
    expect(maximo).toBe(3)
  })

  test('si una llamada falla, falla todo, como el for de antes', async () => {
    await expect(enParalelo([1, 2, 3], 2, async (n) => {
      if (n === 2) throw new Error('falló la 2')
      return n
    })).rejects.toThrow('falló la 2')
  })

  test('una lista vacía vuelve vacía, y un tope raro no la cuelga', async () => {
    expect(await enParalelo([], 8, async (n: number) => n)).toEqual([])
    expect(await enParalelo([1, 2], 0, async (n) => n * 2)).toEqual([2, 4])
  })
})

describe('Al arrancar, las tomas se miran a la vez', () => {
  test('las preguntas a la galería van a la vez y la lista que queda conserva el orden', async () => {
    const repo = new RepositorioGrabacionesMemoria()
    for (let i = 0; i < 12; i++) {
      const uri = `content://media/${i}`
      if (i % 4 !== 1) estado.enGaleria.add(uri)
      await repo.guardar(grabacionNueva({ id: `t${i}`, tituloGuion: 'A', ruta: uri, galeriaUri: uri }))
    }
    const ordenAntes = (await repo.listar()).map((g) => g.id)

    const quedan = await quitarTomasSinVideo(repo)

    const esperadas = ordenAntes.filter((id) => Number(id.slice(1)) % 4 !== 1)
    expect(quedan.map((g) => g.id)).toEqual(esperadas)
    expect((await repo.listar()).map((g) => g.id).sort()).toEqual([...esperadas].sort())
    expect(enCurso.maximo).toBeGreaterThan(1)
    expect(enCurso.maximo).toBeLessThanOrEqual(TOPE_LLAMADAS_ARRANQUE)
  })

  test('los sidecars se leen a la vez', async () => {
    const repo = new RepositorioGrabacionesMemoria()
    for (let i = 0; i < 10; i++) {
      const id = `s${i}`
      await repo.guardar(grabacionNueva({ id, tituloGuion: 'A', ruta: `/grabaciones/${id}.mp4`, bytes: 1000 }))
      estado.nombres.push(`${id}.json`, `${id}.mp4`)
      estado.sidecars.set(`/grabaciones/${id}.json`, sidecarJson(id, 'lista'))
    }

    await recuperarTomasPendientes(repo)

    expect(enCurso.maximo).toBeGreaterThan(1)
    expect(enCurso.maximo).toBeLessThanOrEqual(TOPE_LLAMADAS_ARRANQUE)
  })

  test('si todas las tomas están listas y en el índice, no se buscan mp4 por las carpetas', async () => {
    const repo = new RepositorioGrabacionesMemoria()
    for (const id of ['a', 'b']) {
      await repo.guardar(grabacionNueva({ id, tituloGuion: 'A', ruta: `/grabaciones/${id}.mp4`, bytes: 1000 }))
      estado.nombres.push(`${id}.json`, `${id}.mp4`)
      estado.sidecars.set(`/grabaciones/${id}.json`, sidecarJson(id, 'lista'))
    }

    const lista = await recuperarTomasPendientes(repo)

    expect(estado.busquedas).toBe(0)
    expect(lista.map((g) => g.id).sort()).toEqual(['a', 'b'])
  })

  test('si una toma quedó a medias, se buscan mp4 una vez, como antes', async () => {
    const repo = new RepositorioGrabacionesMemoria()
    await repo.guardar(grabacionNueva({ id: 'a', tituloGuion: 'A', ruta: '/grabaciones/a.mp4', bytes: 1000 }))
    estado.nombres.push('a.json', 'a.mp4', 'cortada.json')
    estado.sidecars.set('/grabaciones/a.json', sidecarJson('a', 'lista'))
    estado.sidecars.set('/grabaciones/cortada.json', sidecarJson('cortada', 'grabando'))

    const lista = await recuperarTomasPendientes(repo)

    expect(estado.busquedas).toBe(1)
    expect(lista.map((g) => g.id).sort()).toEqual(['a', 'cortada'])
  })
})
