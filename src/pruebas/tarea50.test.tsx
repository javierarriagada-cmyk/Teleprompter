import React from 'react'
import { describe, test, expect, beforeEach, vi } from 'vitest'
// Antes: import { render, screen, act, fireEvent } from '@testing-library/react'
// -T253, 01-12-2026- Suma waitFor: la prueba espera el resultado en vez de dormir un tiempo fijo.
import { render, screen, act, fireEvent, waitFor } from '@testing-library/react'
import fs from 'fs'
import path from 'path'
import 'fake-indexeddb/auto'
import App from '../App'
import BibliotecaView, { resetearPrimerMontajeBiblioteca } from '../components/BibliotecaView'
import { RepositorioMemoria } from '../datos/RepositorioMemoria'
import { Guion } from '../datos/modelo'
// -apertura, 22-12-2026- Antes: CENTRO, RADIO_VISIBLE, leerMarca, leerAnimaciones, finDeLaAnimacion, puntosDelTrazo.
import { CENTRO, RADIO_VISIBLE, leerMarca, leerAnimaciones, finDeLaAnimacion, puntosDelTrazo, sinComentariosJava, sinComentariosXml, RUTA_CAPA_ARRANQUE, RUTA_REGLA_ARRANQUE } from './marcaArranque'

describe('Pruebas TAREA 50 - Un Solo Mundo (T240-T252)', () => {
  const rootDir = process.cwd()
  const pathMarcaArranque = path.join(rootDir, 'android/app/src/main/res/drawable/marca_arranque.xml')
  const pathMarcaAnimada = path.join(rootDir, 'android/app/src/main/res/drawable/marca_arranque_animada.xml')
  const pathForeground = path.join(rootDir, 'android/app/src/main/res/drawable/ic_launcher_foreground.xml')
  const pathMarcaIcono = path.join(rootDir, 'android/app/src/main/res/drawable/ic_marca.xml')
  const pathAnimatorDir = path.join(rootDir, 'android/app/src/main/res/animator')
  const pathMainActivity = path.join(rootDir, 'android/app/src/main/java/com/sigoteleprompter/app/MainActivity.java')
  const pathStylesXml = path.join(rootDir, 'android/app/src/main/res/values/styles.xml')
  const pathColorsXml = path.join(rootDir, 'android/app/src/main/res/values/colors.xml')
  const pathColorsNightXml = path.join(rootDir, 'android/app/src/main/res/values-night/colors.xml')

  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-tema')
    resetearPrimerMontajeBiblioteca()
  })

  test('T240 - OSCURO AL ABRIR.', () => {
    localStorage.clear()
    render(<App />)
    expect(document.documentElement.getAttribute('data-tema')).toBe('oscuro')
  })

  test('T241 - :root define tokens oscuros.', () => {
    const cssPath = path.resolve(rootDir, 'src/styles.css')
    const css = fs.readFileSync(cssPath, 'utf8')

    const rootBlockMatch = css.match(/:root\s*\{([^}]+)\}/)
    expect(rootBlockMatch).not.toBeNull()

    const rootContent = rootBlockMatch![1]
    expect(rootContent).toContain('--bg-suelo: #151312')
    expect(rootContent).toContain('--color-acento: #E7E1DE')
    expect(rootContent).not.toContain('#F3F1ED')
    expect(rootContent).not.toContain('#0F8377')
  })

  test('T242 - Ningun fillAlpha por debajo de 0.60 en iconos.', () => {
    const checkFile = (filePath: string) => {
      const xml = fs.readFileSync(filePath, 'utf8')
      const matches = xml.matchAll(/fillAlpha="([^"]+)"/g)
      for (const match of matches) {
        const val = parseFloat(match[1])
        expect(val, `fillAlpha ${val} en ${filePath} debe ser >= 0.60`).toBeGreaterThanOrEqual(0.60)
      }
    }
    checkFile(pathForeground)
    checkFile(pathMarcaIcono)
  })

  test('T243 - Path del punto con fill #E11D2E en iconos y splash.', () => {
    const xmlFg = fs.readFileSync(pathForeground, 'utf8')
    const xmlMarca = fs.readFileSync(pathMarcaIcono, 'utf8')
    const xmlSplash = fs.readFileSync(pathMarcaArranque, 'utf8')

    expect(xmlFg).toContain('fillColor="#E11D2E"')
    expect(xmlMarca).toContain('fillColor="#E11D2E"')
    expect(xmlSplash).toContain('@color/marca_punto')
  })

  // T244-T248 miraban los cinco renglones y el punto que latia. Desde el
  // 24-09-2026 la marca es "Sig" y la bola -trazoMarca.ts-; las guardianas
  // cuidan lo mismo sobre el dibujo nuevo, leido con marcaArranque.ts.
  test('T244 - La bola va a la derecha del centro en marca_arranque.xml.', () => {
    expect(leerMarca().punto.cx, 'Centro X de la bola debe ser mayor que 216').toBeGreaterThan(216)
  })

  test('T245 - EL DIBUJO ESTA ADENTRO DEL CIRCULO.', () => {
    const marca = leerMarca()
    for (const [x, y] of puntosDelTrazo(marca.trazoNombre)) {
      expect(Math.hypot(x - CENTRO, y - CENTRO), `el nombre se sale en ${x},${y}`).toBeLessThanOrEqual(RADIO_VISIBLE)
    }
    const p = marca.punto
    expect(Math.hypot(p.cx - CENTRO, p.cy - CENTRO) + p.r).toBeLessThanOrEqual(RADIO_VISIBLE)
    expect(marca.radioLinea + p.r).toBeLessThanOrEqual(RADIO_VISIBLE)
  })

  test('T246 - NADIE QUEDA INVISIBLE EN LA SPLASH.', () => {
    const anim = leerAnimaciones()
    const marca = leerMarca()
    for (const [target, propiedad, alfa] of [
      ['nombre', 'fillAlpha', marca.alfaNombre],
      ['punto', 'fillAlpha', marca.alfaPunto],
      ['linea', 'strokeAlpha', marca.alfaLinea]
    ] as const) {
      if (alfa === '0') {
        expect((anim[target] || []).some((a) => a.propiedad === propiedad && a.valorFinal === '1'), `${target} queda invisible`).toBe(true)
      }
    }
  })

  // -apertura, 22-12-2026- LA PANTALLA DE ANDROID NO ANIMA, Y EL FIN DE LA ANIMACIÓN SE SABE POR SU AVISO. La pantalla
  // de Android muestra el círculo quieto, sin duración declarada; la animación la corre CapaDeArranque y su fin llega
  // por onAnimationEnd, no por un reloj -el teléfono puede tener las animaciones a 0,5 o a 2-. Sigue cuidando que la
  // capa no se vaya antes de que la animación termine. Antes:
  // test('T247 - ...La duracion declarada sigue en 1000, y MainActivity sostiene la marca hasta que la animacion termina.'
  //   expect(stylesXml).toContain('name="windowSplashScreenAnimationDuration">1000')
  //   DURACION_MARCA_MS = fin + sostenido, con fin === finDeLaAnimacion()
  test('T247 - LA ANIMACION Y EL ATRIBUTO NO SE CONTRADICEN. La pantalla de Android no anima ni declara duración, y la capa espera el aviso de fin de la animación.', () => {
    const stylesXml = sinComentariosXml(fs.readFileSync(pathStylesXml, 'utf8'))
    expect(stylesXml).not.toContain('windowSplashScreenAnimationDuration')
    expect(stylesXml).toContain('name="windowSplashScreenAnimatedIcon">@drawable/marca_arranque_circulo')
    const capa = sinComentariosJava(fs.readFileSync(RUTA_CAPA_ARRANQUE, 'utf8'))
    expect(capa).toContain('registerAnimationCallback')
    expect(capa).toMatch(/onAnimationEnd[\s\S]*?regla\.alTerminarLaAnimacion\(\)/)
    expect(capa).toContain('ValueAnimator.areAnimatorsEnabled()')
    expect(finDeLaAnimacion()).toBe(900)
  })

  test('T248 - LA BOLA TERMINA ENCENDIDA.', () => {
    const alfas = leerAnimaciones().punto.filter((a) => a.propiedad === 'fillAlpha')
    expect(alfas[alfas.length - 1].valorFinal).toBe('1')
  })

  // -apertura, 22-12-2026- LA CAPA ESPERA LAS TRES COSAS: la animación terminada, el aviso de la web -listo()- y la
  // página pintada -postVisualStateCallback-, con su tope. Era «la retención espera las dos cosas» con
  // setKeepOnScreenCondition, listoParaMostrar, DURACION_MARCA_MS y el postDelayed de 2500. Antes:
  // expect(javaCode).toContain('setKeepOnScreenCondition')
  // expect(javaCode).toContain('listoParaMostrar')
  // expect(javaCode).toContain('DURACION_MARCA_MS')
  // expect(javaCode).toMatch(/postDelayed\([\s\S]*?2500\)/)
  test('T249 - LA CAPA ESPERA LAS TRES COSAS.', () => {
    const javaCode = sinComentariosJava(fs.readFileSync(pathMainActivity, 'utf-8'))
    expect(javaCode).toMatch(/capa\.alAvisarLaWeb\(\)/)
    const regla = sinComentariosJava(fs.readFileSync(RUTA_REGLA_ARRANQUE, 'utf-8'))
    expect(regla).toMatch(/if \(terminada && webLista && !pedida && !quitada\)/)
    expect(regla).toMatch(/alPintarseLaPagina\(long numero\)[\s\S]*?if \(terminada && webLista\)/)
    const capa = sinComentariosJava(fs.readFileSync(RUTA_CAPA_ARRANQUE, 'utf-8'))
    expect(capa).toContain('postVisualStateCallback')
    expect(capa).toMatch(/static final long MS_TOPE|regla\.msHastaElTope/)
  })

  test('T250 - DURANTE LA CUENTA NO HAY CARTEL DE ESTADO.', async () => {
    vi.useFakeTimers()
    try {
      const repo = new RepositorioMemoria()
      const guion = {
        id: 'g-t250',
        titulo: 'Guion T250',
        idioma: 'es',
        creado: Date.now(),
        modificado: Date.now(),
        bloques: [{ id: 'b1', nombre: '', texto: 'Texto de prueba T250' }]
      }
      await repo.guardar(guion)

      let container: HTMLElement
      await act(async () => {
        const res = render(<App repoOverride={repo} />)
        container = res.container
        await vi.advanceTimersByTimeAsync(600)
      })

      const fila = container!.querySelector('[data-testid^="fila-guion"]') as HTMLElement
      await act(async () => {
        fireEvent.click(fila)
        await vi.advanceTimersByTimeAsync(100)
      })

      const btnLeer = container!.querySelector('[data-testid="btn-leer-guion-fijo"]') as HTMLElement
      await act(async () => {
        fireEvent.click(btnLeer)
        await vi.advanceTimersByTimeAsync(100)
      })
      await act(async () => {
        fireEvent.click(screen.getByTestId('btn-empezar-toma'))
        await vi.advanceTimersByTimeAsync(500)
      })

      expect(container!.querySelector('[data-testid="cuenta-regresiva"]')).not.toBeNull()

      // LA VERSION ANTERIOR DE ESTA PRUEBA NO COMPROBABA NADA. Solo miraba que
      // [data-testid="indicador-estado-lector"] no estuviera en el documento, y a los
      // 500 ms de apretar Leer el motor todavia no puso ningun texto, asi que ese nodo
      // NO EXISTE TODAVIA por su cuenta. La prueba pasaba en verde sin que nada lo
      // escondiera: se comprobo dejando el codigo sin el velo y quedaba verde igual.
      //
      // Lo que de verdad resuelve la parte 4 es un velo opaco por encima, asi que eso
      // es lo que se comprueba: que existe mientras corre la cuenta, que es opaco, y
      // que su zIndex cae entre el del cartel -5- y el de la cuenta -10-, que es la
      // unica franja que tapa el cartel sin tapar el numero.
      // -cuenta-321, 22-12-2026- EL VELO SALIÓ: la cuenta va en un círculo, lejos del texto, y el guion queda a la
      // vista. El cartel de estado del motor ya no existe -TeleprompterView no lo dibuja desde el 24-09-2026-: se
      // comprueba que no aparece durante la cuenta. Antes:
      // const velo = container!.querySelector('[data-testid="velo-cuenta-regresiva"]') as HTMLElement
      // expect(velo, 'no hay velo tapando el guion durante la cuenta').not.toBeNull()
      // expect(velo.style.backgroundColor).not.toBe('')
      // const capa = parseInt(velo.style.zIndex, 10)
      // expect(capa).toBeGreaterThan(5)
      // expect(capa).toBeLessThan(10)
      expect(container!.querySelector('[data-testid="velo-cuenta-regresiva"]')).toBeNull()
      expect(container!.querySelector('[data-testid="indicador-estado-lector"]')).toBeNull()
      expect(container!.querySelector('[data-testid="cuenta-regresiva"]')!.getAttribute('data-forma')).toBe('circulo')

      // Y cuando la cuenta termina, el círculo se va: no puede quedar encima de la lectura.
      // Antes: «Y cuando la cuenta termina, el velo se va: no puede quedar tapando la lectura.»
      await act(async () => {
        await vi.advanceTimersByTimeAsync(4000)
      })
      // Antes: expect(container!.querySelector('[data-testid="velo-cuenta-regresiva"]')).toBeNull()
      expect(container!.querySelector('[data-testid="cuenta-regresiva"]')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  // T251 CAMBIO EL 28-09-2026: la fila sin titulo muestra las primeras palabras del texto, no
  // "Sin título" -Javier, tras el agente de pruebas de Firebase-. Sigue sin abrir el guion entero.
  test('T251 - LA FILA SIN TITULO MUESTRA SUS PRIMERAS PALABRAS, sin abrir el guion.', async () => {
    const repo = new RepositorioMemoria()

    const now = Date.now()
    const guionPortada: Guion = {
      id: 'g-portada',
      titulo: 'Guion Portada',
      idioma: 'es',
      creado: now + 5000,
      modificado: now + 5000,
      bloques: [{ id: 'bp', nombre: '', texto: 'Texto portada' }]
    }

    const guionSinTitulo2: Guion = {
      id: 'g-sin-titulo-2',
      titulo: '',
      idioma: 'es',
      creado: now,
      modificado: now,
      bloques: [{ id: 'b2', nombre: '', texto: 'Cuerpo del segundo guion sin titulo' }]
    }

    await repo.guardar(guionSinTitulo2)
    await repo.guardar(guionPortada)

    const buscarSpy = vi.spyOn(repo, 'abrir')

    let container: HTMLElement
    await act(async () => {
      const res = render(<App repoOverride={repo} />)
      container = res.container
      await new Promise((r) => setTimeout(r, 600))
    })

    const fila = container!.querySelector('[data-testid="fila-guion-g-sin-titulo-2"]') as HTMLElement
    expect(fila).not.toBeNull()
    expect(fila.textContent).toContain('Cuerpo del segundo guion sin titulo')
    expect(fila.textContent).not.toContain('Sin título')
    expect(buscarSpy).not.toHaveBeenCalledWith('g-sin-titulo-2')
  })

  // T253 - APRETAR "+" Y VOLVER SIN ESCRIBIR NO DEJA UN GUION.
  //
  // handleCrearNuevoGuion guarda el guion en el repositorio antes de abrir el editor,
  // asi que entrar y salir sin escribir dejaba un "Sin título" en la biblioteca.
  // Javier abrio la suya el 16 de septiembre de 2026 y tenia cuatro seguidos.
  //
  // Van las dos mitades: que salir de verdad no lo deje, y que los DOS caminos de
  // vuelta -el boton y el gesto de atras de Android- pasen por la misma funcion. La
  // parte estatica existe porque el gesto no se puede disparar desde aca sin fingir
  // el plugin, y arreglar un solo camino deja el fantasma entrando por el otro.
  //
  // -T253, 01-12-2026- LA PRUEBA FALLABA A RATOS, CORRIDA SOLA Y CON LA MAQUINA CARGADA: «quedo un
  // guion fantasma en el repositorio: expected 1 to be +0». NO ERA LA APP, ERA LA PRUEBA. Lo que pasaba:
  //  1. El guion nuevo arma su autoguardado -App.tsx, el efecto de 500 ms sobre guionActual-.
  //  2. La prueba apretaba «Guiones» DENTRO de un act(async) que ademas dormia 50 ms. Dentro de un act
  //     asincrono React no confirma el render hasta que el act termina, asi que salirDelEditor ya habia
  //     hecho setGuionActual(null) y borrar, pero el efecto del autoguardado seguia vivo: su limpieza
  //     -clearTimeout- todavia no habia corrido.
  //  3. Si la espera entre abrir el editor y apretar «Guiones» -dos getByRole, que en jsdom cuestan cientos
  //     de ms con la maquina cargada- hacia caer los 500 ms del autoguardado dentro de ese act, el timer
  //     disparaba guardar(guion viejo) DESPUES del borrar: el guion volvia al repositorio.
  //  Se midio -ver el PR-: con la maquina cargada la secuencia era guardar, borrar, guardar. Fuera de un
  //  act -como en el telefono, donde el toque confirma el render al terminar el evento- no se reprodujo en
  //  ninguno de los barridos alrededor de los 500 ms, ni con el boton ni con el gesto de atras.
  //
  // Lo que se hace ahora: se espera al editor con findByTestId en vez de dormir 50 ms, se aprieta
  // «Guiones» con un fireEvent suelto -confirma el render y corre la limpieza del autoguardado antes de
  // seguir- y se espera el resultado con waitFor. NO se baja ninguna comprobacion: sigue exigiendo que el
  // guion exista antes y que no quede despues.
  //
  // Una pista que se probo y NO era la causa: que cargar la lista tarde y «Guiones» caiga en la biblioteca.
  // En la biblioteca no existe ningun boton «Guiones» -es un titulo-, asi que con la lista demorada la
  // prueba falla distinto -«Unable to find an accessible element with the role "button"»-, no con el
  // guion fantasma.
  //
  test('T253 - UN GUION QUE NO SE ESCRIBIO NO SE QUEDA.', async () => {
    const repo = new RepositorioMemoria()
    render(<App repoOverride={repo} />)

    const btnCrear = await screen.findByTestId('btn-crear-guion')
    // Antes: await act(async () => { fireEvent.click(btnCrear); await new Promise((r) => setTimeout(r, 50)) })
    fireEvent.click(btnCrear)
    // Se espera al editor abierto: handleCrearNuevoGuion guarda, recarga la lista y recien ahi abre.
    await screen.findByTestId('editor-guion')

    // PRIMERO SE COMPRUEBA QUE EXISTE. Sin esto la prueba pasa sola: si el guion
    // nunca llego a crearse, al final hay cero igual y no se comprueba nada. Se vio
    // desactivando el descarte y quedando verde.
    const reciencreado = await repo.listar()
    expect(reciencreado.length, 'el guion no se llego a crear').toBe(1)

    // Estamos en el editor, sin escribir nada
    expect(screen.getByRole('button', { name: /Guiones/ })).not.toBeNull()

    // Antes: await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Guiones/ })); await new Promise((r) => setTimeout(r, 50)) })
    fireEvent.click(screen.getByRole('button', { name: /Guiones/ }))

    // Antes: const guardados = await repo.listar(); expect(guardados.length, '...').toBe(0)
    await waitFor(async () => {
      expect((await repo.listar()).length, 'quedo un guion fantasma en el repositorio').toBe(0)
    })

    // Y los dos caminos de vuelta usan la misma salida
    const fuenteApp = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8')
    expect(fuenteApp).toContain('onVolverBiblioteca={() => { salirDelEditor() }}')
    expect(fuenteApp).toMatch(/vista === 'editor'\)\s*\{\s*await salirDelEditor\(\)/)
  })

  // -T253, 01-12-2026- EL AUTOGUARDADO NO PUEDE RESUCITAR UN GUION QUE SE DESCARTO.
  //
  // Es el mecanismo por el que fallaba T253 con la maquina cargada: el efecto de App.tsx guarda guionActual
  // 500 ms despues de cada cambio, y salirDelEditor lo borra al volver. Si la limpieza del efecto no corre
  // al hacer setGuionActual(null), el timer sigue vivo y guarda el guion viejo DESPUES del borrar.
  // T253 ya no lo mira -espera el resultado y sale-, asi que lo cuidan estas dos, que esperan MAS que el
  // autoguardado antes de mirar. Una vuelve enseguida -el timer nunca llega a correr- y la otra vuelve
  // despues de que el autoguardado ya corrio una vez -el guion estaba guardado dos veces antes de borrarse-.
  async function abrirEditorYVolver(esperaEnElEditorMs: number) {
    const repo = new RepositorioMemoria()
    render(<App repoOverride={repo} />)
    fireEvent.click(await screen.findByTestId('btn-crear-guion'))
    await screen.findByTestId('editor-guion')
    expect((await repo.listar()).length, 'el guion no se llego a crear').toBe(1)
    if (esperaEnElEditorMs > 0) await new Promise((r) => setTimeout(r, esperaEnElEditorMs))
    fireEvent.click(screen.getByRole('button', { name: /Guiones/ }))
    await waitFor(async () => {
      expect((await repo.listar()).length, 'no se descarto el guion').toBe(0)
    })
    // Mas que los 500 ms del autoguardado: si algo lo resucita, ya tuvo tiempo.
    await new Promise((r) => setTimeout(r, 700))
    expect((await repo.listar()).length, 'el autoguardado resucito un guion que se descarto').toBe(0)
  }

  test('T253b - VOLVER ENSEGUIDA: EL AUTOGUARDADO NO RESUCITA EL GUION.', async () => {
    await abrirEditorYVolver(0)
  })

  test('T253c - VOLVER DESPUES DEL AUTOGUARDADO: EL GUION SE BORRA Y NO VUELVE.', async () => {
    await abrirEditorYVolver(650)
  })

  // DOS TOQUES EN "+" DEJAN UN SOLO GUION -01-12-2026-.
  //
  // handleCrearNuevoGuion espera cargarBiblioteca() antes de abrir el editor. Si se aprieta
  // "+" dos veces mientras esa lista todavía no volvió, el llamado corre dos veces: se
  // guardan dos guiones y al volver solo se borra el último. Se midió con repo.listar
  // demorado 30 ms: quedaba uno vacío. El arreglo ignora el segundo llamado mientras el
  // primero está en curso. Esta prueba reproduce esos dos toques y exige que, al volver
  // sin escribir, no quede ninguno.
  test('DOS TOQUES EN "+" DEJAN UN SOLO GUION.', async () => {
    // Antes: const repo = new RepositorioMemoria()
    class RepositorioListarLento extends RepositorioMemoria {
      async listar() {
        const lista = await super.listar()
        await new Promise((r) => setTimeout(r, 30))
        return lista
      }
    }
    const repo = new RepositorioListarLento()
    render(<App repoOverride={repo} />)

    const btnCrear = await screen.findByTestId('btn-crear-guion')
    fireEvent.click(btnCrear)
    await new Promise((r) => setTimeout(r, 5))
    fireEvent.click(btnCrear)
    await screen.findByTestId('editor-guion')

    fireEvent.click(screen.getByRole('button', { name: /Guiones/ }))
    await waitFor(async () => {
      expect((await repo.listar()).length, 'quedo un guion fantasma despues de un doble toque en "+"').toBe(0)
    })
  })

  test('T252 - LOS DOS COLORS.XML DEFINEN LOS MISMOS CUATRO NOMBRES Y VALORES.', () => {
    const xmlDay = fs.readFileSync(pathColorsXml, 'utf8')
    const xmlNight = fs.readFileSync(pathColorsNightXml, 'utf8')

    expect(xmlDay).toBe(xmlNight)
    expect(xmlDay).toContain('name="fondo_arranque">#151312')
    expect(xmlDay).toContain('name="marca_trazo">#E7E1DE')
    expect(xmlDay).toContain('name="marca_trazo_apagado">#8A837C')
    expect(xmlDay).toContain('name="marca_punto">#E11D2E')
  })
})
