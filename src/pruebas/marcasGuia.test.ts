import { beforeEach, describe, expect, test } from 'vitest'
import { PALABRAS_MINIMAS_PARA_DETECTAR } from '../lib/detectarIdioma'
import {
  abrirMarcaSiCorresponde,
  debeMostrarMarcaIdioma,
  debeMostrarMarcaPalma,
  debeMostrarMarcaRecuadro,
  esGuionHola,
  hayMarcaALaVista,
  hayMarcaEnSesion,
  liberarMarcaEnSesion,
  marcaYaVista,
  marcarComoVista,
  reiniciarMarcasGuiaParaPruebas,
  siguientePistaPortada,
  IdMarcaGuia,
  EstadoPortadaPistas
} from '../lib/marcasGuia'
// -pistas una vez, 21-12-2026- registrarCierreAfuera se retiró: mostrar la pista ya la gasta. Antes lo importaba.

// Tarea 105 PASO 2: solo lógica de las marcas de guía. Nada de posiciones.
describe('marcasGuia', () => {
  beforeEach(() => {
    reiniciarMarcasGuiaParaPruebas()
  })

  test('el Hola se reconoce por id bienvenida- y por el molde b-bienvenida-1', () => {
    expect(esGuionHola('bienvenida-123')).toBe(true)
    expect(esGuionHola('bienvenida-')).toBe(true)
    // El id de bloque solo, pasado como id de guion, no alcanza.
    expect(esGuionHola('b-bienvenida-1')).toBe(false)
    // El molde en los bloques sí identifica al Hola.
    expect(esGuionHola('g-copiado', ['b-bienvenida-1'])).toBe(true)
    expect(esGuionHola('g-otro', ['b-otro'])).toBe(false)
    expect(esGuionHola(null)).toBe(false)
  })

  test('cada marca sale una vez y no vuelve tras Entendido', () => {
    const comunes = {
      idGuion: 'g-1',
      enLecturaOToma: false,
      hayAvisoVoz: false,
      hayDialogoPermiso: false
    }
    expect(
      debeMostrarMarcaIdioma({
        yaVista: false,
        disparo: 'pegar',
        palabras: 3,
        umbralPalabras: PALABRAS_MINIMAS_PARA_DETECTAR,
        ...comunes
      })
    ).toBe(true)
    expect(abrirMarcaSiCorresponde('idioma', true)).toBe(true)
    // -pistas una vez, 21-12-2026- Abrirla ya la gasta. Antes: expect(marcaYaVista('idioma')).toBe(false)
    expect(marcaYaVista('idioma')).toBe(true)
    expect(hayMarcaALaVista()).toBe(true)
    marcarComoVista('idioma')
    liberarMarcaEnSesion()
    expect(marcaYaVista('idioma')).toBe(true)
    expect(hayMarcaALaVista()).toBe(false)
    expect(
      debeMostrarMarcaIdioma({
        yaVista: marcaYaVista('idioma'),
        disparo: 'pegar',
        palabras: 20,
        umbralPalabras: PALABRAS_MINIMAS_PARA_DETECTAR,
        ...comunes
      })
    ).toBe(false)
    expect(abrirMarcaSiCorresponde('idioma', true)).toBe(false)
  })

  // -pistas una vez, 21-12-2026- Regla nueva: desmontar con la pista a la vista la deja vista -se gastó al abrirse- y no
  // deja otra bloqueada. Antes: 'desmontar con la marca a la vista no la marca como vista ni deja otra bloqueada',
  // que afirmaba marcaYaVista false y que la misma volvía a abrirse.
  test('desmontar con la marca a la vista la deja vista y no deja otra bloqueada', () => {
    expect(abrirMarcaSiCorresponde('idioma', true)).toBe(true)
    expect(marcaYaVista('idioma')).toBe(true)
    expect(hayMarcaALaVista()).toBe(true)
    liberarMarcaEnSesion()
    expect(marcaYaVista('idioma')).toBe(true)
    expect(hayMarcaALaVista()).toBe(false)
    expect(abrirMarcaSiCorresponde('idioma', true)).toBe(false)
    expect(abrirMarcaSiCorresponde('recuadro', true)).toBe(true)
  })

  // -pistas una vez, 21-12-2026- Regla nueva. Antes: 'tocar afuera no la marca como vista', que afirmaba que volvía
  // la próxima vez que se hiciera la acción.
  test('tocar afuera la cierra y no vuelve', () => {
    expect(abrirMarcaSiCorresponde('idioma', true)).toBe(true)
    // Simula onCerrar('afuera'): solo libera.
    liberarMarcaEnSesion()
    expect(marcaYaVista('idioma')).toBe(true)
    expect(hayMarcaALaVista()).toBe(false)
    expect(abrirMarcaSiCorresponde('idioma', true)).toBe(false)
  })

  test('Entendido y el control sí la marcan como vista', () => {
    expect(abrirMarcaSiCorresponde('recuadro', true)).toBe(true)
    // -pistas una vez, 21-12-2026- Ya al abrirse. Antes: expect(marcaYaVista('recuadro')).toBe(false)
    expect(marcaYaVista('recuadro')).toBe(true)
    marcarComoVista('recuadro')
    liberarMarcaEnSesion()
    expect(marcaYaVista('recuadro')).toBe(true)
    expect(abrirMarcaSiCorresponde('recuadro', true)).toBe(false)

    reiniciarMarcasGuiaParaPruebas()
    // Usar el control sin haber abierto: también gasta.
    marcarComoVista('idioma')
    expect(marcaYaVista('idioma')).toBe(true)
    expect(abrirMarcaSiCorresponde('idioma', true)).toBe(false)
  })

  // Corrección Javier: cerrar idioma con Entendido y elegir Recuadro en la misma
  // sesión → sale recuadro. Antes: tope de una por apertura bloqueaba la segunda.
  test('cerrar idioma con Entendido y elegir Recuadro en la misma sesión → sale recuadro', () => {
    const comunes = {
      idGuion: 'g-1',
      enLecturaOToma: false,
      hayAvisoVoz: false,
      hayDialogoPermiso: false
    }
    expect(abrirMarcaSiCorresponde('idioma', true)).toBe(true)
    // Entendido: gasta idioma y libera la a la vista.
    marcarComoVista('idioma')
    liberarMarcaEnSesion()
    expect(marcaYaVista('idioma')).toBe(true)
    expect(hayMarcaALaVista()).toBe(false)
    expect(
      debeMostrarMarcaRecuadro({
        yaVista: false,
        fondoEsRecuadro: true,
        estadoListo: true,
        yaArrastro: false,
        ...comunes
      })
    ).toBe(true)
    expect(abrirMarcaSiCorresponde('recuadro', true)).toBe(true)
    expect(hayMarcaALaVista()).toBe(true)
  })

  // Con una a la vista no sale otra; al cerrarla (sin gastar) la siguiente puede.
  test('con una a la vista no sale otra; al cerrarla la siguiente puede', () => {
    const comunes = {
      idGuion: 'g-1',
      enLecturaOToma: false,
      hayAvisoVoz: false,
      hayDialogoPermiso: false
    }
    expect(abrirMarcaSiCorresponde('idioma', true)).toBe(true)
    expect(
      debeMostrarMarcaRecuadro({
        yaVista: false,
        fondoEsRecuadro: true,
        estadoListo: true,
        yaArrastro: false,
        ...comunes
      })
    ).toBe(false)
    expect(abrirMarcaSiCorresponde('recuadro', true)).toBe(false)
    // Cierra idioma tocando afuera (no gasta).
    liberarMarcaEnSesion()
    expect(hayMarcaEnSesion()).toBe(false)
    expect(
      debeMostrarMarcaRecuadro({
        yaVista: false,
        fondoEsRecuadro: true,
        estadoListo: true,
        yaArrastro: false,
        ...comunes
      })
    ).toBe(true)
    expect(abrirMarcaSiCorresponde('recuadro', true)).toBe(true)
  })

  test('las tres pueden salir en la misma sesión si se cierran de a una', () => {
    expect(abrirMarcaSiCorresponde('idioma', true)).toBe(true)
    marcarComoVista('idioma')
    liberarMarcaEnSesion()
    expect(abrirMarcaSiCorresponde('recuadro', true)).toBe(true)
    marcarComoVista('recuadro')
    liberarMarcaEnSesion()
    expect(abrirMarcaSiCorresponde('palma', true)).toBe(true)
    marcarComoVista('palma')
    liberarMarcaEnSesion()
    expect(marcaYaVista('idioma')).toBe(true)
    expect(marcaYaVista('recuadro')).toBe(true)
    expect(marcaYaVista('palma')).toBe(true)
    expect(hayMarcaALaVista()).toBe(false)
  })

  test('el Hola bloquea solo la del idioma; recuadro y palma salen', () => {
    const base = {
      yaVista: false,
      enLecturaOToma: false,
      hayAvisoVoz: false,
      hayDialogoPermiso: false
    }
    expect(
      debeMostrarMarcaIdioma({
        ...base,
        idGuion: 'bienvenida-99',
        disparo: 'pegar',
        palabras: 20,
        umbralPalabras: PALABRAS_MINIMAS_PARA_DETECTAR
      })
    ).toBe(false)
    expect(
      debeMostrarMarcaIdioma({
        ...base,
        idGuion: 'g-copiado',
        idsBloques: ['b-bienvenida-1'],
        disparo: 'pegar',
        palabras: 20,
        umbralPalabras: PALABRAS_MINIMAS_PARA_DETECTAR
      })
    ).toBe(false)
    expect(
      debeMostrarMarcaRecuadro({
        ...base,
        idGuion: 'bienvenida-1',
        fondoEsRecuadro: true,
        estadoListo: true,
        yaArrastro: false
      })
    ).toBe(true)
    expect(
      debeMostrarMarcaPalma({
        ...base,
        idGuion: 'g-x',
        idsBloques: ['b-bienvenida-1'],
        gestosEncendidos: true,
        motivoSinGestos: null,
        modeloBajando: false,
        pidiendoGestos: false
      })
    ).toBe(true)
  })

  test('pegado vacío no saca la marca de idioma', () => {
    const comunes = {
      yaVista: false,
      idGuion: 'g-1',
      enLecturaOToma: false,
      hayAvisoVoz: false,
      hayDialogoPermiso: false,
      umbralPalabras: PALABRAS_MINIMAS_PARA_DETECTAR
    }
    expect(debeMostrarMarcaIdioma({ ...comunes, disparo: 'pegar', palabras: 0 })).toBe(false)
    expect(debeMostrarMarcaIdioma({ ...comunes, disparo: 'pegar', palabras: 1 })).toBe(true)
  })

  test('no sale si ya eligió idioma a mano -marca vista sin abrir-', () => {
    marcarComoVista('idioma')
    expect(
      debeMostrarMarcaIdioma({
        yaVista: marcaYaVista('idioma'),
        disparo: 'blur',
        palabras: 20,
        umbralPalabras: PALABRAS_MINIMAS_PARA_DETECTAR,
        idGuion: 'g-1',
        enLecturaOToma: false,
        hayAvisoVoz: false,
        hayDialogoPermiso: false
      })
    ).toBe(false)
  })

  test('idioma en blur exige el umbral de 12 palabras; pegar con texto sí', () => {
    const comunes = {
      yaVista: false,
      idGuion: 'g-1',
      enLecturaOToma: false,
      hayAvisoVoz: false,
      hayDialogoPermiso: false,
      umbralPalabras: PALABRAS_MINIMAS_PARA_DETECTAR
    }
    expect(PALABRAS_MINIMAS_PARA_DETECTAR).toBe(12)
    expect(debeMostrarMarcaIdioma({ ...comunes, disparo: 'blur', palabras: 11 })).toBe(false)
    expect(debeMostrarMarcaIdioma({ ...comunes, disparo: 'blur', palabras: 12 })).toBe(true)
    expect(debeMostrarMarcaIdioma({ ...comunes, disparo: 'pegar', palabras: 2 })).toBe(true)
  })

  test('no sale con motivoSinGestos ni mientras el modelo baja ni pidiendoGestos', () => {
    const base = {
      yaVista: false,
      idGuion: 'g-1',
      enLecturaOToma: false,
      hayAvisoVoz: false,
      hayDialogoPermiso: false,
      gestosEncendidos: true,
      modeloBajando: false,
      pidiendoGestos: false,
      motivoSinGestos: null as 'soloFrontal' | 'noDisponible' | null
    }
    expect(debeMostrarMarcaPalma(base)).toBe(true)
    expect(debeMostrarMarcaPalma({ ...base, motivoSinGestos: 'soloFrontal' })).toBe(false)
    expect(debeMostrarMarcaPalma({ ...base, motivoSinGestos: 'noDisponible' })).toBe(false)
    expect(debeMostrarMarcaPalma({ ...base, modeloBajando: true })).toBe(false)
    expect(debeMostrarMarcaPalma({ ...base, pidiendoGestos: true })).toBe(false)
  })

  test('no sale durante toma ni con aviso de voz ni diálogo de permiso', () => {
    const base = {
      yaVista: false,
      idGuion: 'g-1',
      enLecturaOToma: false,
      hayAvisoVoz: false,
      hayDialogoPermiso: false,
      fondoEsRecuadro: true,
      estadoListo: true,
      yaArrastro: false
    }
    expect(debeMostrarMarcaRecuadro(base)).toBe(true)
    expect(debeMostrarMarcaRecuadro({ ...base, enLecturaOToma: true })).toBe(false)
    expect(debeMostrarMarcaRecuadro({ ...base, estadoListo: false })).toBe(false)
    expect(debeMostrarMarcaRecuadro({ ...base, hayAvisoVoz: true })).toBe(false)
    expect(debeMostrarMarcaRecuadro({ ...base, hayDialogoPermiso: true })).toBe(false)
  })

  test('se apaga al tocar el control señalado: marcarComoVista deja de mostrar', () => {
    for (const id of ['idioma', 'recuadro', 'palma'] as const) {
      reiniciarMarcasGuiaParaPruebas()
      marcarComoVista(id)
      expect(marcaYaVista(id)).toBe(true)
      expect(abrirMarcaSiCorresponde(id, true)).toBe(false)
    }
  })

  test('si ya arrastró el recuadro, no sale', () => {
    expect(
      debeMostrarMarcaRecuadro({
        yaVista: false,
        fondoEsRecuadro: true,
        estadoListo: true,
        yaArrastro: true,
        idGuion: 'g-1',
        enLecturaOToma: false,
        hayAvisoVoz: false,
        hayDialogoPermiso: false
      })
    ).toBe(false)
  })

  // Corrección: tocar afuera con Recuadro elegido no la vuelve a sacar al instante.
  // Antes: liberarMarcaEnSesion + efecto veía fondoEsRecuadro y la abría otra vez.
  test('tocar afuera con recuadro elegido no la vuelve a sacar', () => {
    const comunes = {
      idGuion: 'g-1',
      enLecturaOToma: false,
      hayAvisoVoz: false,
      hayDialogoPermiso: false
    }
    const opts = {
      yaVista: false,
      fondoEsRecuadro: true,
      estadoListo: true,
      yaArrastro: false,
      ...comunes
    }
    expect(debeMostrarMarcaRecuadro(opts)).toBe(true)
    expect(abrirMarcaSiCorresponde('recuadro', true)).toBe(true)
    // -pistas una vez, 21-12-2026- onCerrar('afuera') solo libera: la pista ya se gastó al abrirse. Antes:
    // registrarCierreAfuera('recuadro'), y expect(marcaYaVista('recuadro')).toBe(false)
    liberarMarcaEnSesion()
    expect(marcaYaVista('recuadro')).toBe(true)
    expect(hayMarcaALaVista()).toBe(false)
    // Condición igual → no vuelve (el efecto de TeleprompterView no llega a abrir).
    const puede = debeMostrarMarcaRecuadro({ ...opts, yaVista: marcaYaVista('recuadro') })
    expect(puede).toBe(false)
    expect(abrirMarcaSiCorresponde('recuadro', puede)).toBe(false)
  })

  // -pistas una vez, 21-12-2026- Regla nueva. Antes: 'cambiar a Detrás y volver a Recuadro sí saca la marca tras afuera',
  // que afirmaba que al volver a elegir Recuadro la pista salía otra vez.
  test('cambiar a Detrás y volver a Recuadro no la vuelve a sacar', () => {
    const comunes = {
      idGuion: 'g-1',
      enLecturaOToma: false,
      hayAvisoVoz: false,
      hayDialogoPermiso: false
    }
    expect(abrirMarcaSiCorresponde('recuadro', true)).toBe(true)
    liberarMarcaEnSesion()
    expect(
      debeMostrarMarcaRecuadro({
        yaVista: marcaYaVista('recuadro'),
        fondoEsRecuadro: false,
        estadoListo: true,
        yaArrastro: false,
        ...comunes
      })
    ).toBe(false)
    expect(
      debeMostrarMarcaRecuadro({
        yaVista: marcaYaVista('recuadro'),
        fondoEsRecuadro: true,
        estadoListo: true,
        yaArrastro: false,
        ...comunes
      })
    ).toBe(false)
    expect(abrirMarcaSiCorresponde('recuadro', true)).toBe(false)
  })

  // -pistas una vez, 21-12-2026- Regla nueva. Antes: 'tocar afuera con gestos encendidos no vuelve la palma; apagar y
  // encender sí', que afirmaba que al volver a encender los gestos la pista salía otra vez.
  test('tocar afuera con gestos encendidos no vuelve la palma; apagar y encender tampoco', () => {
    const base = {
      yaVista: false,
      idGuion: 'g-1',
      enLecturaOToma: false,
      hayAvisoVoz: false,
      hayDialogoPermiso: false,
      gestosEncendidos: true,
      motivoSinGestos: null as 'soloFrontal' | 'noDisponible' | null,
      modeloBajando: false,
      pidiendoGestos: false
    }
    expect(debeMostrarMarcaPalma(base)).toBe(true)
    expect(abrirMarcaSiCorresponde('palma', true)).toBe(true)
    liberarMarcaEnSesion()
    expect(marcaYaVista('palma')).toBe(true)
    const conVista = { ...base, yaVista: marcaYaVista('palma') }
    expect(debeMostrarMarcaPalma(conVista)).toBe(false)
    expect(debeMostrarMarcaPalma({ ...conVista, gestosEncendidos: false })).toBe(false)
    expect(debeMostrarMarcaPalma(conVista)).toBe(false)
    expect(abrirMarcaSiCorresponde('palma', true)).toBe(false)
  })
})

// -pistas una vez, 21-12-2026- CADA PISTA SALE UNA VEZ EN LA VIDA. Javier veía «Mantén apretado Leer para grabar
// directo» cada vez que abría la app: mostrarla no la gastaba. Ahora sí. Solo lógica.
describe('pistas una vez en la vida', () => {
  beforeEach(() => {
    reiniciarMarcasGuiaParaPruebas()
  })

  const OCHO: IdMarcaGuia[] = ['deslizarGuiones', 'mantenerGuion', 'mantenerLeer', 'mantenerToma', 'idioma', 'recuadro', 'palma', 'subtitulos']

  for (const id of OCHO) {
    test(`${id}: se abre, se cierra sin tocarla y no vuelve a abrirse`, () => {
      expect(abrirMarcaSiCorresponde(id, true)).toBe(true)
      // Se cierra sin tocarla: afuera, al salir de la pantalla o al cerrar la app. Ninguno llama a marcarComoVista.
      liberarMarcaEnSesion()
      expect(marcaYaVista(id)).toBe(true)
      expect(abrirMarcaSiCorresponde(id, true)).toBe(false)
      // Como al abrir la app de nuevo: lo de la memoria se pierde, lo guardado queda.
      reiniciarSoloLaMemoria()
      expect(abrirMarcaSiCorresponde(id, true)).toBe(false)
    })
  }

  // Cierra la app sin tocar localStorage: la marca a la vista vive solo en memoria.
  function reiniciarSoloLaMemoria() {
    liberarMarcaEnSesion()
  }

  const portada: EstadoPortadaPistas = { filasGuiones: 3, tomas: 2, huboPrimeraToma: true, portadaPrimeraVez: false, hayAlgoEncima: false }

  test('siguientePistaPortada: la ignorada no se repite y en la visita siguiente toca la que sigue', () => {
    // Visita 1: deslizar. Se abre y se ignora -la portada se tapa, sin tocarla-.
    const v1 = siguientePistaPortada(portada)
    expect(v1).toBe('deslizarGuiones')
    expect(abrirMarcaSiCorresponde(v1!, true)).toBe(true)
    liberarMarcaEnSesion()
    // Visita 2: la que sigue.
    const v2 = siguientePistaPortada(portada)
    expect(v2).toBe('mantenerGuion')
    expect(abrirMarcaSiCorresponde(v2!, true)).toBe(true)
    liberarMarcaEnSesion()
    // Visita 3: mantenerLeer, la que Javier veía en cada visita.
    const v3 = siguientePistaPortada(portada)
    expect(v3).toBe('mantenerLeer')
    expect(abrirMarcaSiCorresponde(v3!, true)).toBe(true)
    liberarMarcaEnSesion()
    // Visita 4 y 5: mantenerToma y después ninguna. mantenerLeer no vuelve.
    const v4 = siguientePistaPortada(portada)
    expect(v4).toBe('mantenerToma')
    expect(abrirMarcaSiCorresponde(v4!, true)).toBe(true)
    liberarMarcaEnSesion()
    expect(siguientePistaPortada(portada)).toBeNull()
  })

  test('una pista que no llegó a abrirse porque había otra a la vista no queda gastada', () => {
    expect(abrirMarcaSiCorresponde('idioma', true)).toBe(true)
    expect(abrirMarcaSiCorresponde('recuadro', true)).toBe(false)
    expect(marcaYaVista('recuadro')).toBe(false)
    liberarMarcaEnSesion()
    expect(abrirMarcaSiCorresponde('recuadro', true)).toBe(true)
  })

  test('una pista que no puede salir no queda gastada', () => {
    expect(abrirMarcaSiCorresponde('mantenerLeer', false)).toBe(false)
    expect(marcaYaVista('mantenerLeer')).toBe(false)
  })
})
