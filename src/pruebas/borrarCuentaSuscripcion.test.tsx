// -borrar-cuenta-suscripcion, 31-10-2026- Aviso de Sigo+ en el diálogo de borrar; claves es/en/pt.
import React from 'react'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { es } from '../textos/es'
import { en } from '../textos/en'
import { pt } from '../textos/pt'
import { fijarSuscripcionParaPruebas } from '../lib/suscripcion'

const RAIZ_SITIO_TEXTOS = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../sitio/fuente/textos')

const sim = vi.hoisted(() => ({ estado: { tipo: 'sinSesion' } as any }))
vi.mock('../lib/cuenta', () => ({
  estadoCuenta: () => sim.estado,
  suscribirCuenta: () => () => {},
  entrar: vi.fn(), salir: vi.fn(), borrarCuenta: vi.fn()
}))

import { PanelAjustes } from '../components/PanelAjustes'

const ajustes: any = {
  fontSize: 24, setFontSize: vi.fn(), columnaAngosta: false, setColumnaAngosta: vi.fn(), marginPercent: 5,
  setMarginPercent: vi.fn(), colorFondo: '#151312', setColorFondo: vi.fn(), colorLetra: '#E7E1DE',
  setColorLetra: vi.fn(), tipoFuente: 'sans', setTipoFuente: vi.fn(), mirror: false, setMirror: vi.fn(),
  mostrarTiempo: true, setMostrarTiempo: vi.fn(), letraBase: 24
}

function abrirDialogoBorrar() {
  sim.estado = { tipo: 'conSesion', correo: 'javier@ejemplo.cl' }
  render(<PanelAjustes origen="portada" ajustesLectura={ajustes} onCerrar={vi.fn()} hostMenus={null} animar={false} />)
  fireEvent.click(screen.getByTestId('fila-cuenta'))
  fireEvent.click(screen.getByTestId('btn-borrar-cuenta'))
}

afterEach(() => {
  cleanup()
  fijarSuscripcionParaPruebas({ tipo: 'sinDatos' })
})

beforeEach(() => {
  fijarSuscripcionParaPruebas({ tipo: 'sinSuscripcion' })
})

describe('diálogo borrar cuenta y Sigo+', () => {
  // -Sigo+ para siempre, 25-12-2026- Sin vencimiento ahora es una compra para siempre -abajo-: aquí, una suscripción.
  // Antes: fijarSuscripcionParaPruebas({ tipo: 'conSuscripcion', vence: null, periodo: null, pedidoEn: null })
  it('con Sigo+ muestra el aviso y el botón a Google Play; tocarlo no cierra el diálogo', () => {
    fijarSuscripcionParaPruebas({ tipo: 'conSuscripcion', vence: '2027-01-25T00:00:00Z', periodo: 'NORMAL', pedidoEn: null, plan: 'mensual', seCobra: true })
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    abrirDialogoBorrar()
    expect(screen.getByTestId('aviso-borrar-cuenta-suscripcion').textContent).toBe(es.borrarCuentaAvisoSuscripcion)
    const btn = screen.getByTestId('btn-borrar-cuenta-google-play')
    expect(btn.textContent).toBe(es.borrarCuentaIrAGooglePlay)
    fireEvent.click(btn)
    expect(open).toHaveBeenCalledWith(
      'https://play.google.com/store/account/subscriptions',
      '_blank'
    )
    // El diálogo sigue abierto: Cancelar y Borrar siguen ahí.
    expect(screen.getByTestId('dialogo-borrar-cuenta')).toBeTruthy()
    expect(screen.getByTestId('btn-borrar-cuenta-cancelar')).toBeTruthy()
    expect(screen.getByTestId('btn-borrar-cuenta-confirmar')).toBeTruthy()
    open.mockRestore()
  })

  it('sin Sigo+ el diálogo queda como hoy: sin aviso ni botón a Play', () => {
    fijarSuscripcionParaPruebas({ tipo: 'sinSuscripcion' })
    abrirDialogoBorrar()
    expect(screen.queryByTestId('aviso-borrar-cuenta-suscripcion')).toBeNull()
    expect(screen.queryByTestId('btn-borrar-cuenta-google-play')).toBeNull()
    expect(screen.getByTestId('dialogo-borrar-cuenta')).toBeTruthy()
    expect(screen.getByText(es.borrarCuentaTexto2)).toBeTruthy()
  })
})

// -Sigo+ para siempre, 25-12-2026- Quien compró para siempre no tiene cobro que cancelar: su aviso, sin el botón. Con
// las dos cosas, lo de la suscripción. Y en Ajustes, la fila «Sigo+ para siempre · Activo», sin toque.
const PARA_SIEMPRE = { tipo: 'conSuscripcion' as const, vence: null, periodo: 'NORMAL', pedidoEn: null, plan: 'para_siempre' as const, seCobra: false }
describe('Sigo+ para siempre: borrar la cuenta', () => {
  it('para siempre: su aviso y sin el botón a Google Play', () => {
    fijarSuscripcionParaPruebas(PARA_SIEMPRE)
    abrirDialogoBorrar()
    expect(screen.getByTestId('aviso-borrar-cuenta-para-siempre').textContent).toBe(es.borrarCuentaAvisoParaSiempre)
    expect(screen.queryByTestId('aviso-borrar-cuenta-suscripcion')).toBeNull()
    expect(screen.queryByTestId('btn-borrar-cuenta-google-play')).toBeNull()
    expect(screen.getByTestId('btn-borrar-cuenta-confirmar')).toBeTruthy()
  })
  it('las dos cosas: el aviso de la suscripción con su botón', () => {
    fijarSuscripcionParaPruebas({ ...PARA_SIEMPRE, seCobra: true })
    abrirDialogoBorrar()
    expect(screen.queryByTestId('aviso-borrar-cuenta-para-siempre')).toBeNull()
    expect(screen.getByTestId('aviso-borrar-cuenta-suscripcion')).toBeTruthy()
    expect(screen.getByTestId('btn-borrar-cuenta-google-play')).toBeTruthy()
  })
})

describe('Sigo+ para siempre: la sección Sigo+ de Ajustes', () => {
  function abrirAjustes() {
    sim.estado = { tipo: 'sinSesion' }
    render(<PanelAjustes origen="portada" ajustesLectura={ajustes} onCerrar={vi.fn()} hostMenus={null} animar={false} />)
  }
  it('para siempre: «Sigo+ para siempre · Activo», sin flecha, sin onda y sin rol de botón', () => {
    fijarSuscripcionParaPruebas(PARA_SIEMPRE)
    abrirAjustes()
    const fila = screen.getByTestId('fila-sigo-para-siempre')
    expect(fila.tagName).toBe('DIV')
    expect(fila.getAttribute('role')).toBeNull()
    expect(fila.querySelector('button, [role="button"], .flecha-fila')).toBeNull()
    expect(fila.querySelector('.fila-ajuste-nombre')!.textContent).toBe(es.sigoParaSiempre)
    expect(fila.querySelector('.fila-ajuste-valor')!.textContent).toBe(es.sigoEstadoActivo)
    expect(screen.queryByTestId('fila-administrar-suscripcion')).toBeNull()
  })
  it('suscripción: «Administrar suscripción · Activa», como hoy', () => {
    fijarSuscripcionParaPruebas({ tipo: 'conSuscripcion', vence: '2027-01-25T00:00:00Z', periodo: 'NORMAL', pedidoEn: null, plan: 'anual', seCobra: true })
    abrirAjustes()
    const fila = screen.getByTestId('fila-administrar-suscripcion')
    expect(fila.tagName).toBe('BUTTON')
    expect(fila.textContent).toContain(es.sigoEstadoActiva)
    expect(screen.queryByTestId('fila-sigo-para-siempre')).toBeNull()
  })
  it('las dos cosas: la fila de la suscripción', () => {
    fijarSuscripcionParaPruebas({ ...PARA_SIEMPRE, seCobra: true })
    abrirAjustes()
    expect(screen.getByTestId('fila-administrar-suscripcion')).toBeTruthy()
    expect(screen.queryByTestId('fila-sigo-para-siempre')).toBeNull()
  })
})

describe('textos de Sigo+ para siempre', () => {
  it('en es, en y pt, tal como se pidieron', () => {
    expect([es.bienvenidaSigoDetalleParaSiempre, en.bienvenidaSigoDetalleParaSiempre, pt.bienvenidaSigoDetalleParaSiempre])
      .toEqual(['Es tuyo para siempre.', "It's yours for life.", 'É seu para sempre.'])
    expect([es.sigoParaSiempre, en.sigoParaSiempre, pt.sigoParaSiempre]).toEqual(['Sigo+ para siempre', 'Sigo+ for life', 'Sigo+ para sempre'])
    expect([es.sigoEstadoActivo, en.sigoEstadoActivo, pt.sigoEstadoActivo]).toEqual(['Activo', 'Active', 'Ativo'])
    expect([es.borrarCuentaAvisoParaSiempre, en.borrarCuentaAvisoParaSiempre, pt.borrarCuentaAvisoParaSiempre]).toEqual([
      'Tu compra de Sigo+ no se borra: queda en tu cuenta de Google Play y puedes restaurarla.',
      "Your Sigo+ purchase isn't deleted: it stays in your Google Play account and you can restore it.",
      'Sua compra do Sigo+ não é excluída: ela fica na sua conta do Google Play e você pode restaurá-la.'
    ])
    expect([es.ofertaNoCompletada, en.ofertaNoCompletada, pt.ofertaNoCompletada]).toEqual([
      'No se pudo completar. Si tu pago quedó pendiente, Sigo+ se activa cuando se confirme.',
      "It couldn't be completed. If your payment is pending, Sigo+ activates once it's confirmed.",
      'Não foi possível concluir. Se o seu pagamento ficou pendente, o Sigo+ será ativado quando for confirmado.'
    ])
    expect([es.marcaPorConfirmar, en.marcaPorConfirmar, pt.marcaPorConfirmar]).toEqual([
      'Tu compra se está confirmando. Inténtalo en un momento.',
      'Your purchase is being confirmed. Try again in a moment.',
      'Sua compra está sendo confirmada. Tente de novo em instantes.'
    ])
  })
  it('ningún texto promete que el pago se recibió', () => {
    for (const t of [es, en, pt]) for (const c of ['ofertaNoCompletada', 'marcaPorConfirmar'] as const) {
      expect((t as any)[c]).not.toMatch(/recibi|received|recebi/i)
    }
  })
})

describe('textos borrar-cuenta-suscripcion', () => {
  it('claves de la app en es, en y pt con el texto pedido', () => {
    expect(es.borrarCuentaAvisoSuscripcion).toBe(
      'Tu suscripción a Sigo+ sigue activa y se seguirá cobrando. Para dejar de pagar, cancélala en Google Play.'
    )
    expect(en.borrarCuentaAvisoSuscripcion).toBe(
      "Your Sigo+ subscription stays active and you'll keep being charged. To stop paying, cancel it in Google Play."
    )
    expect(pt.borrarCuentaAvisoSuscripcion).toBe(
      'Sua assinatura do Sigo+ continua ativa e continuará sendo cobrada. Para parar de pagar, cancele no Google Play.'
    )
    expect(es.borrarCuentaIrAGooglePlay).toBe('Ir a Google Play')
    expect(en.borrarCuentaIrAGooglePlay).toBe('Go to Google Play')
    expect(pt.borrarCuentaIrAGooglePlay).toBe('Ir para o Google Play')
  })

  it('claves del sitio en es, en y pt con Google Play enlazado', () => {
    // Lee los .js del sitio como texto: no tienen .d.ts y tsc no los tipa desde src/.
    const url = 'https://play.google.com/store/account/subscriptions'
    const leer = (idioma: string) =>
      fs.readFileSync(path.join(RAIZ_SITIO_TEXTOS, `${idioma}.js`), 'utf8')
    const esTxt = leer('es')
    const enTxt = leer('en')
    const ptTxt = leer('pt')
    expect(esTxt).toMatch(/avisoSuscripcion:\s*'/)
    expect(enTxt).toMatch(/avisoSuscripcion:\s*'/)
    expect(ptTxt).toMatch(/avisoSuscripcion:\s*'/)
    expect(esTxt).toContain(`<a href="${url}">Google Play</a>`)
    expect(enTxt).toContain(`<a href="${url}">Google Play</a>`)
    expect(ptTxt).toContain(`<a href="${url}">Google Play</a>`)
    expect(esTxt).toContain('Si tienes Sigo+, borrar tu cuenta no cancela la suscripción.')
    expect(esTxt).toContain('También borramos tu registro de compras en RevenueCat; Google conserva el suyo.')
    // En el .js el apóstrofo va escapado: doesn\'t
    expect(enTxt).toContain("deleting your account doesn\\'t cancel your subscription.")
    expect(enTxt).toContain('We also delete your purchase record at RevenueCat; Google keeps its own.')
    expect(ptTxt).toContain('Se você tem o Sigo+, excluir sua conta não cancela a assinatura.')
    expect(ptTxt).toContain('Também excluímos seu registro de compras na RevenueCat; o Google mantém o dele.')
  })
})
