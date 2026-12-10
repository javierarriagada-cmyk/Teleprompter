// G3b, 09-12-2026: LA VENTANA FLOTANTE, CON EL MODELO. PaginaFlotante le pasa a su TeleprompterView el modelo
// de useSeguidor -modeloMotor-, igual que App.tsx. Encendido el interruptor, la vista de la ventana recibe el
// modelo; apagado, recibe null y la ventana es la de hoy. La vista se reemplaza por una que solo guarda lo que
// recibe; el interruptor se reemplaza en su único módulo -src/lib/interruptorModelo.ts-.
// Se rompió a propósito -sin modeloMotor={modeloMotor} en PaginaFlotante- y la prueba del encendido falla.
// -G6- REESCRITA: el interruptor y la prop modeloMotor salieron en G6. Ahora hay un solo motor: la ventana recibe
// motorAvance de useSeguidor, que es el modelo dentro de motorModelo.ts. Se prueba que lo que recibe la vista de
// la ventana es ese motor y que trae el modelo. La prueba «apagado: recibe null» se borró: ya no hay apagado.
import React from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'

const esperar = (ms = 30) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })

function aLaPagina(m: Record<string, unknown>) {
  act(() => { window.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(m) })) })
}

// -G6- Sin interruptor que encender. Antes:
// async function abrirVentana(encendido: boolean) {
//   vi.resetModules()
//   vi.doMock('../lib/interruptorModelo', () => ({ MOTOR_MODELO: encendido }))
async function abrirVentana() {
  vi.resetModules()
  const recibido: Array<Record<string, unknown>> = []
  vi.doMock('../components/TeleprompterView', async (original) => {
    const real: any = await original()
    return {
      ...real,
      default: (props: Record<string, unknown>) => {
        recibido.push(props)
        return null
      }
    }
  })
  ;(window as any).sigo = { postMessage: () => {} }
  const { PaginaFlotante } = await import('../flotante/PaginaFlotante')
  render(<PaginaFlotante />)
  aLaPagina({
    tipo: 'contrato', sesion: 7, guion: { id: 'g', titulo: 'A', idioma: 'es', creado: 0, modificado: 0, archivado: false, bloques: [{ id: 'b', nombre: '', texto: 'hola lee esto con calma' }] },
    idioma: 'es-ES', fontSize: 24, tipoFuente: 'sans', colorFondo: '#000000', colorLetra: '#FFFFFF', marginPercent: 5,
    columnaAngosta: false, lineasZona: 3, anclajeZona: 'medio', transparencia: 16, tokenInicial: 0, mostrarTiempo: true, idiomaApp: 'es'
  })
  aLaPagina({ tipo: 'geometria', sesion: 7, x: 16, y: 104, w: 358, h: 224, seguro: { l: 0, t: 32, r: 390, b: 825 } })
  await esperar()
  return recibido
}

afterEach(() => {
  cleanup()
  delete (window as any).sigo
  vi.restoreAllMocks()
  // -G6- Antes: vi.doUnmock('../lib/interruptorModelo') -el interruptor salió-.
  vi.doUnmock('../components/TeleprompterView')
})

describe('G3b · la ventana flotante y el modelo', () => {
  // -G6- Antes: «encendido: la vista de la ventana recibe el modelo», con abrirVentana(true) y
  // expect(ultimo.modeloMotor).toBeTruthy() / typeof (ultimo.modeloMotor as any).mostrar === 'function'.
  test('la vista de la ventana recibe el motor del modelo', async () => {
    const recibido = await abrirVentana()
    expect(recibido.length).toBeGreaterThan(0)
    const ultimo = recibido[recibido.length - 1]
    expect(ultimo.motorAvance).toBeTruthy()
    expect(typeof (ultimo.motorAvance as any).modelo.mostrar).toBe('function')
  })

  // -G6- Aquí estaba «apagado: la vista de la ventana recibe null, como hoy». Se borró en G6: el interruptor
  // VITE_MOTOR_MODELO ya no existe; no hay ventana sin modelo.
})
