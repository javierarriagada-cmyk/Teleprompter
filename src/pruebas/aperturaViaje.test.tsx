import React from 'react'
import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest'
import { render, act } from '@testing-library/react'
import fs from 'fs'
import path from 'path'

import {
  Entrada, MS_MARCA_QUIETA, MS_VIAJE_MARCA, MS_FONDO_SE_APAGA, MS_LEMA_SE_APAGA,
  CLASE_ENTRADA_EN_CURSO, CLASE_MARCA_VIAJANDO
} from '../components/Entrada'
import { retardosDeSecciones, tiempoParaAvance, CURVA_Y_VIAJE, MS_SECCION_APARECE, PX_SECCION_SUBE } from '../components/entradaSecciones'

// -apertura, 22-12-2026, encargo de la apertura, punto 4- EL VIAJE, Y LA PORTADA QUE APARECE DETRÁS DEL LOGO. Solo
// lógica: los tiempos, la cuenta de cuándo aparece cada sección, y que Entrada anime cada hijo de .portada-cuerpo
// una vez, con su retardo, sin dejar nada puesto. El orden en pantalla y cómo se ve se miran en el video del informe.

describe('El viaje de la apertura', () => {
  test('los tiempos: quieta 200, viaje 650, fondo 450, TELEPROMPTER 250', () => {
    expect(MS_MARCA_QUIETA).toBe(200)
    expect(MS_VIAJE_MARCA).toBe(650)
    expect(MS_FONDO_SE_APAGA).toBe(450)
    expect(MS_LEMA_SE_APAGA).toBe(250)
    // .boton-portada lleva el mismo número del fondo escrito en styles.css.
    const css = fs.readFileSync(path.join(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const reglas = [...css.matchAll(/\.boton-portada\s*\{([^}]*)\}/g)].map((m) => m[1]).join('\n')
    expect(reglas).toContain(`transition: opacity ${MS_FONDO_SE_APAGA}ms ease-out`)
    // .portada-cuerpo ya no se anima entera: ni transición ni transform.
    const cuerpo = [...css.matchAll(/([^{}]*\.portada-cuerpo[^{}]*)\{([^}]*)\}/g)].map((m) => m[2]).join('\n')
    expect(cuerpo).not.toMatch(/transition|transform/)
  })

  test('la curva del viaje se invierte bien: el avance pedido se alcanza en el tiempo devuelto', () => {
    for (const avance of [0.1, 0.5, 0.9]) {
      const x = tiempoParaAvance(CURVA_Y_VIAJE, avance)
      expect(x).toBeGreaterThan(0)
      expect(x).toBeLessThan(1)
    }
    expect(tiempoParaAvance(CURVA_Y_VIAJE, 0.2)).toBeLessThan(tiempoParaAvance(CURVA_Y_VIAJE, 0.8))
  })

  test('cada sección aparece cuando el logo pasa: de abajo hacia arriba, la de más arriba al final, las de abajo al empezar', () => {
    // El logo baja de su borde de abajo en 520 a 60, en la barra. Secciones: tarjeta en 90, Guiones en 400, Videos
    // en 700 -ya más abajo que el logo-.
    const r = retardosDeSecciones({ abajoDesde: 520, abajoHasta: 60, arribaDeSecciones: [90, 400, 700], msViaje: 650 })
    expect(r[2]).toBe(0)
    expect(r[1]).toBeGreaterThan(0)
    expect(r[0]).toBeGreaterThan(r[1])
    expect(r[0]).toBeLessThanOrEqual(650)
    // Justo en el borde: 34 px por debajo de la sección.
    expect(retardosDeSecciones({ abajoDesde: 434, abajoHasta: 60, arribaDeSecciones: [400], msViaje: 650 })[0]).toBe(0)
  })

  describe('Entrada anima cada hijo de .portada-cuerpo', () => {
    let llamadas: Array<{ el: Element; frames: any[]; opciones: any; cancelada: boolean }> = []
    const animateOriginal = (HTMLElement.prototype as any).animate

    beforeEach(() => {
      llamadas = []
      ;(HTMLElement.prototype as any).animate = function (frames: any[], opciones: any) {
        const r = { el: this, frames, opciones, cancelada: false }
        llamadas.push(r)
        return { cancel: () => { r.cancelada = true } }
      }
      document.documentElement.classList.remove(CLASE_ENTRADA_EN_CURSO, CLASE_MARCA_VIAJANDO)
      vi.useFakeTimers()
    })

    afterEach(() => {
      ;(HTMLElement.prototype as any).animate = animateOriginal
      vi.useRealTimers()
      document.body.innerHTML = ''
    })

    function portadaFingida() {
      const rect = (top: number, alto: number) => () => ({ top, bottom: top + alto, left: 20, right: 380, width: 360, height: alto, x: 20, y: top, toJSON() {} }) as DOMRect
      const barra = document.createElement('div')
      barra.setAttribute('data-marca-portada', '')
      barra.getBoundingClientRect = rect(24, 24)
      const cuerpo = document.createElement('div')
      cuerpo.className = 'portada-cuerpo'
      const tarjeta = document.createElement('div')
      tarjeta.getBoundingClientRect = rect(90, 240)
      const guiones = document.createElement('div')
      guiones.getBoundingClientRect = rect(380, 260)
      const videos = document.createElement('div')
      videos.getBoundingClientRect = rect(700, 60)
      const vacio = document.createElement('div')
      vacio.getBoundingClientRect = rect(0, 0)
      cuerpo.append(tarjeta, guiones, videos, vacio)
      document.body.append(barra, cuerpo)
      return { tarjeta, guiones, videos, vacio }
    }

    function conMarcaMedida() {
      const original = HTMLElement.prototype.getBoundingClientRect
      HTMLElement.prototype.getBoundingClientRect = function () {
        if ((this as HTMLElement).getAttribute('data-testid') === 'marca-entrada') {
          return { top: 420, bottom: 520, left: 100, right: 300, width: 200, height: 100, x: 100, y: 420, toJSON() {} } as DOMRect
        }
        return original.call(this)
      }
      return () => { HTMLElement.prototype.getBoundingClientRect = original }
    }

    test('una vez al empezar el viaje, con su retardo, 220 ms ease-out, subiendo 12 px, y sin dejar nada al terminar', async () => {
      const { tarjeta, guiones, videos, vacio } = portadaFingida()
      const devolver = conMarcaMedida()
      try {
        const { unmount } = render(<Entrada desdeSplashNativo />)
        expect(llamadas.length).toBe(0)
        await act(async () => { await vi.advanceTimersByTimeAsync(MS_MARCA_QUIETA + 10) })
        expect(llamadas.map((l) => l.el)).toEqual([tarjeta, guiones, videos])
        expect(llamadas.some((l) => l.el === vacio)).toBe(false)
        for (const l of llamadas) {
          expect(l.opciones.duration).toBe(MS_SECCION_APARECE)
          expect(l.opciones.easing).toBe('ease-out')
          expect(l.opciones.fill).toBe('backwards')
          expect(l.frames[0]).toEqual({ opacity: 0, transform: `translateY(${PX_SECCION_SUBE}px)` })
          expect(l.frames[1]).toEqual({ opacity: 1, transform: 'none' })
        }
        const [rTarjeta, rGuiones, rVideos] = llamadas.map((l) => l.opciones.delay)
        expect(rVideos).toBe(0)
        expect(rGuiones).toBeGreaterThan(rVideos)
        expect(rTarjeta).toBeGreaterThan(rGuiones)
        await act(async () => { await vi.advanceTimersByTimeAsync(MS_VIAJE_MARCA + 10) })
        // Terminó el viaje y App la desmonta -onFinish-: las animaciones no se cancelan -la tarjeta, la última, puede
        // estar apareciendo- ni se animan otra vez.
        unmount()
        expect(llamadas.length).toBe(3)
        expect(llamadas.some((l) => l.cancelada)).toBe(false)
        for (const el of [tarjeta, guiones, videos]) {
          expect(el.getAttribute('style')).toBeNull()
          expect(el.className).toBe('')
        }
      } finally {
        devolver()
      }
    })

    test('si la entrada se desmonta a medio camino, se cancelan y la portada queda visible', async () => {
      portadaFingida()
      const devolver = conMarcaMedida()
      try {
        const { unmount } = render(<Entrada desdeSplashNativo />)
        await act(async () => { await vi.advanceTimersByTimeAsync(MS_MARCA_QUIETA + 10) })
        expect(llamadas.length).toBe(3)
        unmount()
        expect(llamadas.every((l) => l.cancelada)).toBe(true)
        expect(document.documentElement.classList.contains(CLASE_ENTRADA_EN_CURSO)).toBe(false)
      } finally {
        devolver()
      }
    })

    test('con movimiento reducido, nada de esto: la portada completa', async () => {
      portadaFingida()
      const original = window.matchMedia
      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('prefers-reduced-motion: reduce'),
        media: query, onchange: null,
        addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn()
      }))
      try {
        render(<Entrada desdeSplashNativo />)
        await act(async () => { await vi.advanceTimersByTimeAsync(MS_MARCA_QUIETA + MS_VIAJE_MARCA + 100) })
        expect(llamadas.length).toBe(0)
        expect(document.documentElement.classList.contains(CLASE_ENTRADA_EN_CURSO)).toBe(false)
      } finally {
        window.matchMedia = original
      }
    })
  })
})
