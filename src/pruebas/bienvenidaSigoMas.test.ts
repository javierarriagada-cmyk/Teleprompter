// -«Sigo+ se nota», 22-11-2026- La bienvenida tras pagar: solo lógica, sin posiciones, orden ni medidas.
// suscripcion.ts va de verdad -con fijarSuscripcionParaPruebas- y el plugin de RevenueCat UI, simulado.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const sim = vi.hoisted(() => ({
  presentPaywall: vi.fn(),
  presentCustomerCenter: vi.fn()
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => true,
    isPluginAvailable: (n: string) => n === 'RevenueCatUI'
  }
}))
vi.mock('@revenuecat/purchases-capacitor-ui', () => ({
  RevenueCatUI: {
    presentPaywall: sim.presentPaywall,
    presentCustomerCenter: sim.presentCustomerCenter
  }
}))

type Mods = {
  oferta: typeof import('../lib/oferta')
  bienvenida: typeof import('../lib/bienvenidaSigoMas')
  suscripcion: typeof import('../lib/suscripcion')
}

async function cargar(): Promise<Mods> {
  vi.resetModules()
  const suscripcion = await import('../lib/suscripcion')
  // Sin plugin de compras en jsdom: asegurarConfigurado se fuerza a true para llegar a la oferta.
  vi.spyOn(suscripcion, 'asegurarConfigurado').mockResolvedValue(true)
  vi.spyOn(suscripcion, 'sincronizarLocaleUiPurchases').mockResolvedValue(undefined)
  const bienvenida = await import('../lib/bienvenidaSigoMas')
  const oferta = await import('../lib/oferta')
  return { oferta, bienvenida, suscripcion }
}

const CON_PRUEBA = { tipo: 'conSuscripcion' as const, vence: '2026-11-29T15:00:00Z', periodo: 'TRIAL', pedidoEn: null }
const SIN_PRUEBA = { tipo: 'conSuscripcion' as const, vence: '2026-12-22T15:00:00Z', periodo: 'NORMAL', pedidoEn: null }

let avisos: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  localStorage.clear()
  sim.presentPaywall.mockReset().mockResolvedValue({ result: 'PURCHASED' })
  sim.presentCustomerCenter.mockReset().mockResolvedValue(undefined)
  vi.spyOn(console, 'info').mockImplementation(() => {})
  avisos = vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

// Deja correr las promesas pendientes -la oferta presentada y la espera del derecho-.
async function vaciar() {
  for (let i = 0; i < 10; i++) await Promise.resolve()
}

describe('bienvenida de Sigo+ tras pagar', () => {
  it('PURCHASED con el derecho ya activo: queda pendiente en el acto, con el lugar, la prueba y vence', async () => {
    const m = await cargar()
    m.suscripcion.fijarSuscripcionParaPruebas({ tipo: 'sinSuscripcion' })
    // RevenueCat confirma el derecho mientras la oferta está abierta.
    sim.presentPaywall.mockImplementation(async () => {
      m.suscripcion.fijarSuscripcionParaPruebas(CON_PRUEBA)
      return { result: 'PURCHASED' }
    })
    expect(await m.oferta.abrirOferta('limiteLectura')).toBe(true)
    await vaciar()
    expect(m.bienvenida.estadoBienvenidaSigoMas()).toEqual({ lugar: 'limiteLectura', prueba: true, vence: CON_PRUEBA.vence })
  })

  it('PURCHASED y el derecho llega después, dentro de los 10 s: queda pendiente', async () => {
    vi.useFakeTimers()
    const m = await cargar()
    m.suscripcion.fijarSuscripcionParaPruebas({ tipo: 'sinSuscripcion' })
    expect(await m.oferta.abrirOferta('ajustes')).toBe(true)
    await vaciar()
    expect(m.bienvenida.estadoBienvenidaSigoMas()).toBeNull()
    await vi.advanceTimersByTimeAsync(9_000)
    m.suscripcion.fijarSuscripcionParaPruebas(SIN_PRUEBA)
    await vaciar()
    expect(m.bienvenida.estadoBienvenidaSigoMas()).toEqual({ lugar: 'ajustes', prueba: false, vence: SIN_PRUEBA.vence })
  })

  it('PURCHASED sin derecho en 10 s: no hay bienvenida y se anota [oferta]', async () => {
    vi.useFakeTimers()
    const m = await cargar()
    m.suscripcion.fijarSuscripcionParaPruebas({ tipo: 'sinSuscripcion' })
    expect(await m.oferta.abrirOferta('marca')).toBe(true)
    await vi.advanceTimersByTimeAsync(10_000)
    expect(m.bienvenida.estadoBienvenidaSigoMas()).toBeNull()
    expect(avisos.mock.calls.some((c) => c[0] === '[oferta]')).toBe(true)
    // Si el derecho llega tarde, ya no hay bienvenida.
    m.suscripcion.fijarSuscripcionParaPruebas(SIN_PRUEBA)
    await vaciar()
    expect(m.bienvenida.estadoBienvenidaSigoMas()).toBeNull()
  })

  it.each(['CANCELLED', 'ERROR', 'NOT_PRESENTED', 'RESTORED'])('%s no deja bienvenida, aunque el derecho esté activo', async (resultado) => {
    const m = await cargar()
    m.suscripcion.fijarSuscripcionParaPruebas({ tipo: 'sinSuscripcion' })
    sim.presentPaywall.mockImplementation(async () => {
      m.suscripcion.fijarSuscripcionParaPruebas(CON_PRUEBA)
      return { result: resultado }
    })
    expect(await m.oferta.abrirOferta('antesDeGrabar')).toBe(true)
    await vaciar()
    expect(m.bienvenida.estadoBienvenidaSigoMas()).toBeNull()
  })

  it('abrirOferta sigue devolviendo true al presentar, sin esperar el derecho', async () => {
    vi.useFakeTimers()
    const m = await cargar()
    m.suscripcion.fijarSuscripcionParaPruebas({ tipo: 'sinSuscripcion' })
    for (const r of ['PURCHASED', 'CANCELLED', 'RESTORED']) {
      sim.presentPaywall.mockResolvedValueOnce({ result: r })
      // Con temporizadores falsos y el derecho sin llegar, devuelve igual: no espera los 10 s.
      expect(await m.oferta.abrirOferta('inicial')).toBe(true)
    }
  })

  it('una vez cerrada no vuelve, ni con otra respuesta de RevenueCat', async () => {
    const m = await cargar()
    m.suscripcion.fijarSuscripcionParaPruebas(SIN_PRUEBA)
    await m.bienvenida.anunciarCompra('ajustes', 'PURCHASED')
    expect(m.bienvenida.estadoBienvenidaSigoMas()).not.toBeNull()
    m.bienvenida.cerrarBienvenidaSigoMas()
    expect(m.bienvenida.estadoBienvenidaSigoMas()).toBeNull()
    // Otra respuesta de RevenueCat -la vuelta a primer plano, un cambio de vence o de periodo-.
    m.suscripcion.fijarSuscripcionParaPruebas({ ...SIN_PRUEBA, vence: '2027-01-22T15:00:00Z' })
    m.suscripcion.fijarSuscripcionParaPruebas(CON_PRUEBA)
    await vaciar()
    expect(m.bienvenida.estadoBienvenidaSigoMas()).toBeNull()
  })

  it('la espera se apaga al llegar el derecho: otra respuesta no la vuelve a poner tras cerrarla', async () => {
    const m = await cargar()
    m.suscripcion.fijarSuscripcionParaPruebas({ tipo: 'sinSuscripcion' })
    const espera = m.bienvenida.anunciarCompra('limiteGrabacion', 'PURCHASED')
    m.suscripcion.fijarSuscripcionParaPruebas(CON_PRUEBA)
    expect(await espera).toBe(true)
    m.bienvenida.cerrarBienvenidaSigoMas()
    m.suscripcion.fijarSuscripcionParaPruebas(SIN_PRUEBA)
    expect(m.bienvenida.estadoBienvenidaSigoMas()).toBeNull()
  })
})

describe('textos de la bienvenida', () => {
  it('el cuerpo según los siete lugares de la oferta', async () => {
    const { bienvenida } = await cargar()
    expect(bienvenida.claveCuerpoBienvenida('limiteLectura')).toBe('bienvenidaSigoCuerpoLectura')
    expect(bienvenida.claveCuerpoBienvenida('antesDeLeer')).toBe('bienvenidaSigoCuerpoLectura')
    expect(bienvenida.claveCuerpoBienvenida('limiteGrabacion')).toBe('bienvenidaSigoCuerpoGrabacion')
    expect(bienvenida.claveCuerpoBienvenida('antesDeGrabar')).toBe('bienvenidaSigoCuerpoGrabacion')
    expect(bienvenida.claveCuerpoBienvenida('marca')).toBe('bienvenidaSigoCuerpoMarca')
    expect(bienvenida.claveCuerpoBienvenida('inicial')).toBe('bienvenidaSigoCuerpoGeneral')
    expect(bienvenida.claveCuerpoBienvenida('ajustes')).toBe('bienvenidaSigoCuerpoGeneral')
    const { es } = await import('../textos/es')
    const { en } = await import('../textos/en')
    const { pt } = await import('../textos/pt')
    expect([es.bienvenidaSigoCuerpoLectura, en.bienvenidaSigoCuerpoLectura, pt.bienvenidaSigoCuerpoLectura])
      .toEqual(['Puedes seguir leyendo hasta el final.', 'You can keep reading to the end.', 'Você pode continuar lendo até o fim.'])
    expect([es.bienvenidaSigoCuerpoGrabacion, en.bienvenidaSigoCuerpoGrabacion, pt.bienvenidaSigoCuerpoGrabacion])
      .toEqual(['Puedes grabar tomas completas, sin cortes.', 'You can record full takes, uninterrupted.', 'Você pode gravar tomadas completas, sem cortes.'])
    expect([es.bienvenidaSigoCuerpoMarca, en.bienvenidaSigoCuerpoMarca, pt.bienvenidaSigoCuerpoMarca])
      .toEqual(['Puedes guardar tu video sin marca de agua.', 'You can save your video without a watermark.', 'Você pode salvar seu vídeo sem marca d’água.'])
    expect([es.bienvenidaSigoCuerpoGeneral, en.bienvenidaSigoCuerpoGeneral, pt.bienvenidaSigoCuerpoGeneral])
      .toEqual(['Lee y graba sin cortes, con Sigo+.', 'Read and record without interruptions with Sigo+.', 'Leia e grave sem cortes, com o Sigo+.'])
  })

  it('prueba con fecha: título de la prueba y su término con día, mes corto y año', async () => {
    const { bienvenida } = await cargar()
    const b = { lugar: 'ajustes' as const, prueba: true, vence: '2026-11-29T15:00:00Z' }
    for (const idioma of ['es', 'en', 'pt'] as const) {
      const tx = bienvenida.textosBienvenida(b, idioma)
      expect(tx.titulo).toBe('bienvenidaSigoTituloPrueba')
      const esperada = new Intl.DateTimeFormat({ es: 'es', en: 'en-US', pt: 'pt-BR' }[idioma], { day: 'numeric', month: 'short', year: 'numeric' })
        .format(new Date(b.vence))
      expect(tx.detalle).toEqual({ clave: 'avisoFinPrueba', fecha: esperada })
      expect(esperada).toMatch(/2026/)
    }
    const { es } = await import('../textos/es')
    const { en } = await import('../textos/en')
    const { pt } = await import('../textos/pt')
    expect([es.bienvenidaSigoTituloPrueba, en.bienvenidaSigoTituloPrueba, pt.bienvenidaSigoTituloPrueba])
      .toEqual(['Tu prueba de Sigo+ está activa', 'Your Sigo+ trial is active', 'Seu teste do Sigo+ está ativo'])
    expect([es.avisoFinPrueba, en.avisoFinPrueba, pt.avisoFinPrueba])
      .toEqual(['Tu prueba termina el {fecha}.', 'Your trial ends on {fecha}.', 'Seu teste termina em {fecha}.'])
  })

  it('prueba sin fecha válida: la línea del término no va -nunca se suman 7 días a mano-', async () => {
    const { bienvenida } = await cargar()
    for (const vence of [null, '', 'no es fecha']) {
      const tx = bienvenida.textosBienvenida({ lugar: 'inicial', prueba: true, vence }, 'es')
      expect(tx.titulo).toBe('bienvenidaSigoTituloPrueba')
      expect(tx.detalle).toBeNull()
    }
  })

  it('compra directa: «Sigo+ activo» y «Suscripción activada.», sin fecha', async () => {
    const { bienvenida } = await cargar()
    const tx = bienvenida.textosBienvenida({ lugar: 'marca', prueba: false, vence: '2026-12-22T15:00:00Z' }, 'es')
    expect(tx).toEqual({ titulo: 'bienvenidaSigoTituloActivo', cuerpo: 'bienvenidaSigoCuerpoMarca', detalle: { clave: 'bienvenidaSigoDetalleActivada' } })
    const { es } = await import('../textos/es')
    const { en } = await import('../textos/en')
    const { pt } = await import('../textos/pt')
    expect([es.bienvenidaSigoTituloActivo, en.bienvenidaSigoTituloActivo, pt.bienvenidaSigoTituloActivo]).toEqual(['Sigo+ activo', 'Sigo+ active', 'Sigo+ ativo'])
    expect([es.bienvenidaSigoDetalleActivada, en.bienvenidaSigoDetalleActivada, pt.bienvenidaSigoDetalleActivada])
      .toEqual(['Suscripción activada.', 'Subscription activated.', 'Assinatura ativada.'])
    expect([es.bienvenidaSigoCerrar, en.bienvenidaSigoCerrar, pt.bienvenidaSigoCerrar])
      .toEqual(['Cerrar confirmación', 'Dismiss confirmation', 'Fechar confirmação'])
  })

  it('la palabra «tope» no aparece en ningún idioma', async () => {
    const { es } = await import('../textos/es')
    const { en } = await import('../textos/en')
    const { pt } = await import('../textos/pt')
    for (const lang of [es, en, pt]) {
      for (const v of Object.values(lang)) expect(String(v).toLowerCase()).not.toMatch(/\btope\b/)
    }
  })
})

// -Sigo+ para siempre, 25-12-2026- Quien compró para siempre ve «Es tuyo para siempre.» en lugar de «Suscripción
// activada.». Con una suscripción viva además de la compra, lo de la suscripción. La regla es esParaSiempre.
describe('bienvenida de Sigo+ para siempre', () => {
  const PARA_SIEMPRE = { tipo: 'conSuscripcion' as const, vence: null, periodo: 'NORMAL', pedidoEn: null, plan: 'para_siempre' as const, seCobra: false }
  it('compra para siempre: «Es tuyo para siempre.»', async () => {
    const m = await cargar()
    m.suscripcion.fijarSuscripcionParaPruebas(PARA_SIEMPRE)
    await m.bienvenida.anunciarCompra('marca', 'PURCHASED')
    const b = m.bienvenida.estadoBienvenidaSigoMas()!
    expect(b.paraSiempre).toBe(true)
    expect(m.bienvenida.textosBienvenida(b, 'es')).toEqual({ titulo: 'bienvenidaSigoTituloActivo', cuerpo: 'bienvenidaSigoCuerpoMarca', detalle: { clave: 'bienvenidaSigoDetalleParaSiempre' } })
  })
  it('suscripción: «Suscripción activada.», como hoy', async () => {
    const m = await cargar()
    m.suscripcion.fijarSuscripcionParaPruebas({ ...SIN_PRUEBA, plan: 'mensual', seCobra: true })
    await m.bienvenida.anunciarCompra('marca', 'PURCHASED')
    const b = m.bienvenida.estadoBienvenidaSigoMas()!
    expect(b.paraSiempre).toBeUndefined()
    expect(m.bienvenida.textosBienvenida(b, 'es').detalle).toEqual({ clave: 'bienvenidaSigoDetalleActivada' })
  })
  it('las dos cosas: lo de la suscripción', async () => {
    const m = await cargar()
    m.suscripcion.fijarSuscripcionParaPruebas({ ...PARA_SIEMPRE, seCobra: true })
    await m.bienvenida.anunciarCompra('ajustes', 'PURCHASED')
    const b = m.bienvenida.estadoBienvenidaSigoMas()!
    expect(b.paraSiempre).toBeUndefined()
    expect(m.bienvenida.textosBienvenida(b, 'es').detalle).toEqual({ clave: 'bienvenidaSigoDetalleActivada' })
  })
  it('restaurar una compra para siempre no trae bienvenida', async () => {
    const m = await cargar()
    m.suscripcion.fijarSuscripcionParaPruebas(PARA_SIEMPRE)
    expect(await m.bienvenida.anunciarCompra('ajustes', 'RESTORED')).toBe(false)
    expect(m.bienvenida.estadoBienvenidaSigoMas()).toBeNull()
  })
})
