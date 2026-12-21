// EL CIERRE AL TERMINAR LA TOMA, LO QUE SE VE -encargo «Sigo como las mejores», bloque 0, 21-12-2026-. La lógica de
// cuándo sale cada forma vive en lib/cierreToma.ts.
//
// TarjetaCierre: la primera lectura. OCUPA EL LUGAR DEL PANEL DE ANTES DE LEER, sola -corrección de diseño del
// encargo-: no flota encima del panel ni del texto. El guion queda apagado detrás y la pantalla no se oscurece.
// El cuadrado de Parar se vuelve un visto con el resorte rápido espacial de la 1.7 y la tarjeta crece desde él
// con el resorte de efectos. Con movimiento reducido, un fundido de 150 ms y nada viaja.
//
// LineaCierre: las lecturas siguientes. Una línea y nada más; se va con el primer toque, sin animación del visto.
import React, { useEffect, useRef } from 'react'
import { IconoCerrar } from './IconosApp'
import { movimientoApagado } from './movimiento'
import { t, useTextos } from '../textos'
import type { DatosCierre } from '../lib/cierreToma'
import { formatoDuracion } from '../lib/cierreToma'

// El visto: un cuadrado redondeado -el Parar- que se vuelve ✓. Trazo, no relleno: se dibuja con stroke-dashoffset.
export function VistoCierre({ animar }: { animar: boolean }) {
  return (
    <svg className={`visto-cierre${animar ? ' animar' : ''}`} width={28} height={28} viewBox="0 0 28 28" aria-hidden="true">
      <rect className="visto-cierre-cuadro" x="4" y="4" width="20" height="20" rx="6" />
      <path className="visto-cierre-trazo" d="M8 14.5 L12.5 19 L20.5 9.5" pathLength={1} />
    </svg>
  )
}

export function textoPalabras(n: number): string {
  return n === 1 ? t('cierrePalabraUna') : t('cierrePalabras', { n })
}

export type TarjetaCierreProps = {
  duracionMs: number
  datos: DatosCierre
  // Sin suscripción: «Prueba Sigo+ 7 días gratis», en gris y sin precio -opción B-. Con suscripción, nada de la oferta.
  conPrueba: boolean
  onEscribir: () => void
  onGrabar: () => void
  onProbar: () => void
  onCerrar: () => void
}

export function TarjetaCierre({ duracionMs, datos, conPrueba, onEscribir, onGrabar, onProbar, onCerrar }: TarjetaCierreProps) {
  useTextos()
  const ref = useRef<HTMLDivElement | null>(null)
  const quieta = movimientoApagado()
  const onCerrarRef = useRef(onCerrar)
  onCerrarRef.current = onCerrar

  // Tocar fuera de la tarjeta la cierra -un toque, «never block Done»-. Se escucha en la fase de captura con
  // pointerdown, como las marcas de guía, y se arma un cuadro después de aparecer: el toque que terminó la toma no
  // la cierra.
  useEffect(() => {
    let armado = false
    const id = requestAnimationFrame(() => { armado = true })
    function fuera(e: Event) {
      if (!armado) return
      const objetivo = e.target as Node | null
      if (objetivo && ref.current && ref.current.contains(objetivo)) return
      onCerrarRef.current()
    }
    document.addEventListener('pointerdown', fuera, true)
    return () => {
      cancelAnimationFrame(id)
      document.removeEventListener('pointerdown', fuera, true)
    }
  }, [])

  return (
    <div
      ref={ref}
      className={`tarjeta-cierre${quieta ? ' quieta' : ''}`}
      role="dialog"
      aria-labelledby="tarjeta-cierre-titulo"
      data-testid="tarjeta-cierre"
    >
      <div className="tarjeta-cierre-cabecera">
        <VistoCierre animar={!quieta} />
        <h2 id="tarjeta-cierre-titulo" className="tarjeta-cierre-titulo">{t('cierrePrimeraLectura')}</h2>
        <button type="button" className="tarjeta-cierre-cerrar" aria-label={t('cierreCerrar')} data-testid="btn-cerrar-cierre" onClick={onCerrar}>
          <IconoCerrar tamano={20} />
        </button>
      </div>
      <div className="tarjeta-cierre-datos">
        <span className="tarjeta-cierre-duracion" data-testid="cierre-duracion">{formatoDuracion(duracionMs)}</span>
        <span className="tarjeta-cierre-lado">
          {datos.palabras > 0 && <span className="tarjeta-cierre-palabras" data-testid="cierre-palabras">{textoPalabras(datos.palabras)}</span>}
          <span className="tarjeta-cierre-siguio">{t('cierreTeSiguio')}</span>
        </span>
      </div>
      {datos.palabras > 0 && (
        <div className="tarjeta-cierre-avance">
          <div className="tarjeta-cierre-barra" aria-hidden="true">
            <span style={{ ['--fraccion' as any]: String(datos.fraccion) }} />
          </div>
          <p className="tarjeta-cierre-llegaste" data-testid="cierre-llegaste">{t('cierreLlegaste', { extracto: datos.extracto })}</p>
        </div>
      )}
      <div className="tarjeta-cierre-acciones">
        <button type="button" className="boton-cierre-lleno" data-testid="btn-cierre-escribir" onClick={onEscribir}>
          {t('cierreEscribirGuion')}
        </button>
        <button type="button" className="boton-cierre-texto" data-testid="btn-cierre-grabar" onClick={onGrabar}>
          {t('cierreGrabarVideo')}
        </button>
      </div>
      {conPrueba && (
        <button type="button" className="tarjeta-cierre-prueba" data-testid="btn-cierre-probar" onClick={onProbar}>
          {t('cierreProbarSigoMas')}
        </button>
      )}
    </div>
  )
}

export function textoLineaLectura(duracionMs: number, palabras: number): string {
  const duracion = formatoDuracion(duracionMs)
  if (palabras <= 0) return t('cierreLineaLecturaSinPalabras', { duracion })
  if (palabras === 1) return t('cierreLineaLecturaUna', { duracion })
  return t('cierreLineaLectura', { duracion, n: palabras })
}

// La línea de las lecturas siguientes: «✓ Leíste 1:05 · Sigo te siguió 121 palabras». Se va con el primer toque en
// cualquier parte -lo pide quien la monta con onIrse-, o cuando empieza otra toma.
export function LineaCierre({ duracionMs, palabras, onIrse }: { duracionMs: number; palabras: number; onIrse: () => void }) {
  useTextos()
  const onIrseRef = useRef(onIrse)
  onIrseRef.current = onIrse
  useEffect(() => {
    let armado = false
    const id = requestAnimationFrame(() => { armado = true })
    const alTocar = () => { if (armado) onIrseRef.current() }
    document.addEventListener('pointerdown', alTocar, true)
    return () => {
      cancelAnimationFrame(id)
      document.removeEventListener('pointerdown', alTocar, true)
    }
  }, [])
  return (
    <div className="linea-cierre" role="status" aria-live="polite" data-testid="linea-cierre">
      <span className="linea-cierre-visto" aria-hidden="true">✓</span>
      <span>{textoLineaLectura(duracionMs, palabras)}</span>
    </div>
  )
}

export default TarjetaCierre
