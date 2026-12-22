import { describe, test, expect, vi, beforeEach } from 'vitest'

// -apertura, 22-12-2026, encargo de la apertura, punto 2- SIGO ABRE SIN ESPERAR LA REVISIÓN DE LAS TOMAS. La
// revisión corre después, con Sigo abierta, y alguien puede grabar en medio. Solo lógica: la revisión no toca una
// toma de esta sesión -también en el hueco entre el sidecar «lista» y el índice-, ninguna toma vieja adopta un video
// nacido desde que partió la app, una toma borrada durante la revisión no revive, con una toma andando la revisión
// espera, y nunca corren dos revisiones a la vez.

const estado = {
  enCurso: false,
  bytes: {} as Record<string, number>,
  nombres: [] as string[],
  archivos: {} as Record<string, string>,
  recientes: [] as string[],
  analisis: 0,
  alAnalizar: null as null | ((ruta: string) => void)
}

vi.mock('@capacitor/core', async () => {
  const actual = await vi.importActual<typeof import('@capacitor/core')>('@capacitor/core')
  return { ...actual, Capacitor: { ...actual.Capacitor, isNativePlatform: () => true } }
})

vi.mock('../lib/camara', () => ({
  camaraEncendida: () => true,
  empezarGrabacionVideo: async () => { estado.enCurso = true },
  grabacionNativaEnCurso: () => estado.enCurso,
  cortarGrabacionVideo: async () => {
    estado.enCurso = false
    return '/movies/CameraPreview/video_9999999999999.mp4'
  },
  errorDelUltimoCorte: () => null
}))

vi.mock('../lib/archivosNativos', () => ({
  directorioGrabaciones: async () => '/grabaciones',
  juntos: (a: string, b: string) => `${a}/${b}`,
  escribirTexto: async (ruta: string, texto: string) => {
    estado.archivos[ruta] = texto
    const nombre = ruta.split('/').pop()!
    if (ruta.startsWith('/grabaciones/') && !estado.nombres.includes(nombre)) estado.nombres.push(nombre)
  },
  leerTexto: async (ruta: string) => {
    if (!(ruta in estado.archivos)) throw new Error('no existe ' + ruta)
    return estado.archivos[ruta]
  },
  listarDirectorio: async () => [...estado.nombres],
  borrarArchivo: async (ruta: string) => {
    delete estado.archivos[ruta]
    estado.nombres = estado.nombres.filter((n) => `/grabaciones/${n}` !== ruta)
  },
  buscarMp4Recientes: async () => [...estado.recientes],
  moverArchivo: async (_de: string, a: string) => a,
  analizarVideo: async (ruta: string) => {
    estado.analisis += 1
    if (estado.alAnalizar) estado.alAnalizar(ruta)
    return { duracionMs: 3000, bytes: estado.bytes[ruta] || 0, tienePistaAudio: true, nivelRmsDb: -20 }
  },
  bytesDe: async (ruta: string) => estado.bytes[ruta] || 0,
  extraerMiniatura: async (_r: string, destino: string) => destino,
  existeEnGaleria: async () => true
}))

function repoEnMemoria(inicial: any[] = []) {
  const guardadas = new Map<string, any>(inicial.map((g) => [g.id, g]))
  return {
    guardadas,
    repo: {
      listar: async () => [...guardadas.values()],
      guardar: async (g: any) => { guardadas.set(g.id, g) },
      borrar: async (id: string) => { guardadas.delete(id) }
    } as any
  }
}

function sidecarViejo(id: string, extra: Record<string, unknown> = {}) {
  estado.archivos[`/grabaciones/${id}.json`] = JSON.stringify({
    version: 1, id, tituloGuion: 'x', creado: 1000, estado: 'incompleta', milisegundos: 3000,
    bytes: 0, tienePistaAudio: null, frasesOidas: 0, ...extra
  })
  estado.nombres.push(`${id}.json`)
}

const esperarUnPoco = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  estado.enCurso = false
  estado.bytes = {}
  estado.nombres = []
  estado.archivos = {}
  estado.recientes = []
  estado.analisis = 0
  estado.alAnalizar = null
})

describe('La apertura: la revisión de tomas va después y no pisa la sesión', () => {
  test('AT1 el hueco: una toma recién parada -sidecar «lista», sesión en null, todavía fuera del índice- no sale como recuperada', async () => {
    const { iniciarTomaVideo, cortarTomaVideo, recuperarTomasPendientes, tomaDeEstaSesion, tomaEnCurso } = await import('../lib/tomaVideo')
    expect(await iniciarTomaVideo({ id: 'at1-recien', tituloGuion: 'x' })).toBe(true)
    estado.bytes['/movies/CameraPreview/video_9999999999999.mp4'] = 5000
    const resumen = await cortarTomaVideo()
    expect(resumen).not.toBeNull()
    expect(tomaEnCurso()).toBe(false)
    expect(JSON.parse(estado.archivos['/grabaciones/at1-recien.json']).estado).toBe('lista')
    // App todavía no la guardó en el índice: ese es el hueco.
    const { repo, guardadas } = repoEnMemoria()
    const lista = await recuperarTomasPendientes(repo, { esDeEstaSesion: tomaDeEstaSesion })
    expect(guardadas.has('at1-recien')).toBe(false)
    expect(lista.some((g) => g.id === 'at1-recien')).toBe(false)
  })

  test('AT2 una toma vieja no adopta un video nacido después de abrir, aunque caiga dentro de los 20 s', async () => {
    const { recuperarTomasPendientes } = await import('../lib/tomaVideo')
    const partida = 1_000_000_000_000
    sidecarViejo('at2-vieja', { creado: partida - 8000, milisegundos: 3000, estado: 'grabando' })
    const nuevo = `/movies/CameraPreview/video_${partida + 2000}.mp4`
    estado.recientes = [nuevo]
    estado.bytes[nuevo] = 9000
    const { repo, guardadas } = repoEnMemoria()
    await recuperarTomasPendientes(repo, { videosDesdeMs: partida })
    expect(guardadas.get('at2-vieja')).toBeDefined()
    expect(guardadas.get('at2-vieja').ruta).not.toBe(nuevo)
  })

  test('AT3 una toma borrada durante la revisión no revive: ni con su .json borrado, ni esperando el «Deshacer»', async () => {
    const { recuperarTomasPendientes } = await import('../lib/tomaVideo')
    sidecarViejo('at3-borrada')
    sidecarViejo('at3-deshacer')
    sidecarViejo('at3-queda')
    // Mientras la revisión analiza el video de at3-borrada, la persona la borra: borrarGrabacionEnDisco se lleva su
    // .json de la carpeta.
    estado.alAnalizar = (ruta) => {
      if (ruta.includes('at3-borrada')) {
        delete estado.archivos['/grabaciones/at3-borrada.json']
        estado.nombres = estado.nombres.filter((n) => n !== 'at3-borrada.json')
      }
    }
    const { repo, guardadas } = repoEnMemoria()
    await recuperarTomasPendientes(repo, { sigueEnLaLista: (id) => id !== 'at3-deshacer' })
    expect(guardadas.has('at3-borrada')).toBe(false)
    expect(estado.archivos['/grabaciones/at3-borrada.json']).toBeUndefined()
    expect(guardadas.has('at3-deshacer')).toBe(false)
    expect(guardadas.has('at3-queda')).toBe(true)
  })

  test('AT4 una toma que estaba en el índice y salió mientras se revisaba no vuelve', async () => {
    const { recuperarTomasPendientes } = await import('../lib/tomaVideo')
    // Una toma «lista» con la acusación de mudo dudosa: la revisión la vuelve a mirar.
    sidecarViejo('at4-indice', { estado: 'lista' })
    const ya = { id: 'at4-indice', creado: 1000, duracionMs: 3000, bytes: 0, ruta: '/grabaciones/at4-indice.mp4.part', rutaMiniatura: '', tieneAudio: false, incompleta: false, errorMudo: true }
    const { repo, guardadas } = repoEnMemoria([ya])
    estado.alAnalizar = () => { guardadas.delete('at4-indice') }
    await recuperarTomasPendientes(repo, {})
    expect(guardadas.has('at4-indice')).toBe(false)
  })

  test('AT5 con una toma andando, la revisión no analiza videos ni saca miniaturas hasta que termine', async () => {
    const { iniciarTomaVideo, cortarTomaVideo, recuperarTomasPendientes, esperarSinTomaAndando, tomaDeEstaSesion } = await import('../lib/tomaVideo')
    sidecarViejo('at5-vieja')
    expect(await iniciarTomaVideo({ id: 'at5-andando', tituloGuion: 'x' })).toBe(true)
    const { repo, guardadas } = repoEnMemoria()
    const revision = recuperarTomasPendientes(repo, { esperarSinToma: esperarSinTomaAndando, esDeEstaSesion: tomaDeEstaSesion })
    for (let i = 0; i < 10; i++) await esperarUnPoco()
    expect(estado.analisis).toBe(0)
    estado.bytes['/movies/CameraPreview/video_9999999999999.mp4'] = 5000
    await cortarTomaVideo()
    await revision
    expect(estado.analisis).toBeGreaterThan(0)
    expect(guardadas.has('at5-vieja')).toBe(true)
    expect(guardadas.has('at5-andando')).toBe(false)
  })

  test('AT6 quitarTomasSinVideo no quita una toma de esta sesión', async () => {
    const { quitarTomasSinVideo } = await import('../lib/tomaVideo')
    const g = { id: 'at6-sesion', creado: 1, duracionMs: 1, bytes: 1, ruta: '/grabaciones/at6-sesion.mp4', rutaMiniatura: '' }
    const { repo, guardadas } = repoEnMemoria([g])
    // bytesDe da 0: sin la regla, se quitaría.
    await quitarTomasSinVideo(repo, { esDeEstaSesion: (id) => id === 'at6-sesion' })
    expect(guardadas.has('at6-sesion')).toBe(true)
    await quitarTomasSinVideo(repo)
    expect(guardadas.has('at6-sesion')).toBe(false)
  })

  test('AT7 nunca dos revisiones a la vez: la segunda empieza cuando termina la primera, aunque la primera falle', async () => {
    const { enFilaDeRevision } = await import('../lib/tomaVideo')
    const orden: string[] = []
    let soltarPrimera: () => void = () => {}
    const primera = enFilaDeRevision('primera', async () => {
      orden.push('empieza 1')
      await new Promise<void>((r) => { soltarPrimera = r })
      orden.push('termina 1')
      throw new Error('falla a propósito')
    })
    const segunda = enFilaDeRevision('segunda', async () => { orden.push('empieza 2') })
    for (let i = 0; i < 5; i++) await esperarUnPoco()
    expect(orden).toEqual(['empieza 1'])
    soltarPrimera()
    await primera
    await segunda
    expect(orden).toEqual(['empieza 1', 'termina 1', 'empieza 2'])
  })
})
