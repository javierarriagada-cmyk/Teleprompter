// -avisos de guardado, B2 y B6, 22-12-2026- EL TEMPORIZADOR DE «VIDEO GUARDADO», con el reloj fingido: dura lo que se
// pidió, después se marca saliendo 200 ms y recién ahí se borra; un aviso nuevo lo reemplaza y ningún temporizador viejo
// lo borra, tampoco durante la salida; con las animaciones apagadas se va de golpe; los demás avisos, como siempre.
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useAviso, MS_AVISO_CORTO, MS_SALE_VIDEO_GUARDADO } from '../hooks/useAviso'

const GUARDADO = { idToma: 't1', uri: 'content://media/copia', compartible: false }

describe('useAviso con «Video guardado»', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  test('UA1 dura lo pedido, sale 200 ms y se borra', () => {
    const { result } = renderHook(() => useAviso())
    act(() => { result.current.mostrarAviso('Video guardado', { duracionMs: MS_AVISO_CORTO, guardado: GUARDADO }) })
    act(() => { vi.advanceTimersByTime(MS_AVISO_CORTO - 1) })
    expect(result.current.avisoInfo?.saliendo).toBeFalsy()
    act(() => { vi.advanceTimersByTime(1) })
    expect(result.current.avisoInfo?.saliendo).toBe(true)
    act(() => { vi.advanceTimersByTime(MS_SALE_VIDEO_GUARDADO - 1) })
    expect(result.current.avisoInfo).not.toBeNull()
    act(() => { vi.advanceTimersByTime(1) })
    expect(result.current.avisoInfo).toBeNull()
  })

  test('UA2 un aviso nuevo durante la salida no lo borra el temporizador viejo', () => {
    const { result } = renderHook(() => useAviso())
    act(() => { result.current.mostrarAviso('Video guardado', { duracionMs: MS_AVISO_CORTO, guardado: GUARDADO }) })
    act(() => { vi.advanceTimersByTime(MS_AVISO_CORTO + 100) })
    expect(result.current.avisoInfo?.saliendo).toBe(true)
    act(() => { result.current.mostrarAviso('Otro', { duracionMs: 2000 }) })
    expect(result.current.avisoInfo?.texto).toBe('Otro')
    expect(result.current.avisoInfo?.saliendo).toBeFalsy()
    // Pasado el final de la salida vieja, sigue; se va a sus 2000.
    act(() => { vi.advanceTimersByTime(MS_SALE_VIDEO_GUARDADO) })
    expect(result.current.avisoInfo?.texto).toBe('Otro')
    act(() => { vi.advanceTimersByTime(2000 - MS_SALE_VIDEO_GUARDADO - 1) })
    expect(result.current.avisoInfo?.texto).toBe('Otro')
    act(() => { vi.advanceTimersByTime(1) })
    expect(result.current.avisoInfo).toBeNull()
  })

  test('UA3 un aviso nuevo antes del final: su duración no se corta', () => {
    const { result } = renderHook(() => useAviso())
    act(() => { result.current.mostrarAviso('Video guardado', { duracionMs: MS_AVISO_CORTO, guardado: GUARDADO }) })
    act(() => { vi.advanceTimersByTime(MS_AVISO_CORTO - 500) })
    act(() => { result.current.mostrarAviso('Otro', { duracionMs: 2000 }) })
    act(() => { vi.advanceTimersByTime(500 + MS_SALE_VIDEO_GUARDADO) })
    expect(result.current.avisoInfo?.texto).toBe('Otro')
    expect(result.current.avisoInfo?.saliendo).toBeFalsy()
    act(() => { vi.advanceTimersByTime(2000 - 500 - MS_SALE_VIDEO_GUARDADO - 1) })
    expect(result.current.avisoInfo?.texto).toBe('Otro')
  })

  test('UA4 con las animaciones apagadas se va de golpe, sin salida', () => {
    const original = window.matchMedia
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as any
    try {
      const { result } = renderHook(() => useAviso())
      act(() => { result.current.mostrarAviso('Video guardado', { duracionMs: MS_AVISO_CORTO, guardado: GUARDADO }) })
      act(() => { vi.advanceTimersByTime(MS_AVISO_CORTO) })
      expect(result.current.avisoInfo).toBeNull()
    } finally {
      window.matchMedia = original
    }
  })

  test('UA5 los demás avisos siguen yéndose de golpe', () => {
    const { result } = renderHook(() => useAviso())
    act(() => { result.current.mostrarAviso('Lectura terminada') })
    act(() => { vi.advanceTimersByTime(2000) })
    expect(result.current.avisoInfo).toBeNull()
  })
})
