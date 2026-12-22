// LAS FICHAS VIVAS DE AJUSTES -cuadro pequeño, punto 4, 22-12-2026-. La lista de Ajustes se sentía como una foto quieta:
// en la pantalla propia -portada y editor, comoPantalla- Lectura, Pantalla y Apariencia pasan a fichas que muestran su
// propio ajuste. Es una mezcla a propósito: fichas arriba y lista sobria abajo -39-fichas-vivas.mp4, carpeta
// para-duet-cuadro-pequeno-21-dic-. El panel de Leer y Grabar sigue con sus filas -FilasLectura, FilasPantalla-.
//
// Los data-testid de las filas se conservan en su ficha. La muestra es un dibujo -aria-hidden-; el nombre y el valor se
// leen como en la fila: «Tamaño de letra, 24». Tocar una ficha la hunde a 0,97 -styles-ajustes.css-.
import React, { useLayoutEffect, useRef, useState } from 'react'
import { IconoEspejo, IconoReloj } from './IconosApp'
import { familiaLectura, colorLetraEfectiva } from './estiloLectura'
import { t } from '../textos'
import { movimientoApagado } from '../lib/movimientoApagado'
import { AjustesLectura, AnclasLectura, MenuLectura, nombreAncho, nombrePareja } from './FilasAjustesLectura'

// La «Aa» del tamaño crece con el valor: 20, 24, 30, 37 y 44 px para 14, 18, 24, 32 y 42. Se dibuja a 44 y se escala
// -con el resorte de la casa, transform-; un valor que no está en la lista toma el más cercano.
export const AA_POR_TAMANO: Array<[number, number]> = [[14, 20], [18, 24], [24, 30], [32, 37], [42, 44]]
export function tamanoMuestraAa(fontSize: number): number {
  let mejor = AA_POR_TAMANO[0]
  for (const par of AA_POR_TAMANO) if (Math.abs(par[0] - fontSize) < Math.abs(mejor[0] - fontSize)) mejor = par
  return mejor[1]
}
const AA_BASE = 44

// Los tres renglones del ancho: toman el ancho elegido, más angostos en cada paso.
export function anchoMuestraRenglones(columnaAngosta: boolean, marginPercent: number): number {
  if (columnaAngosta) return 62
  if (marginPercent === 12) return 81
  return 100
}

function FichaLectura({
  testid,
  nombre,
  valor,
  anclaRef,
  onClick,
  muestra,
  className = '',
  estilo
}: {
  testid: string
  nombre: string
  valor: string
  anclaRef: React.RefObject<HTMLDivElement>
  onClick: () => void
  muestra: React.ReactNode
  className?: string
  estilo?: React.CSSProperties
}) {
  return (
    <div className="envoltorio-ficha-ajuste" ref={anclaRef}>
      <button
        type="button"
        className={`ficha-ajuste ficha-lectura ${className}`}
        data-testid={testid}
        aria-label={`${nombre}, ${valor}`}
        onClick={onClick}
        style={estilo}
      >
        <span className="ficha-ajuste-muestra" aria-hidden="true">{muestra}</span>
        <span className="ficha-ajuste-nombre">{nombre}</span>
        <span className="ficha-ajuste-valor">{valor}</span>
      </button>
    </div>
  )
}

// COLORES DE LECTURA: la ficha entera pintada con la pareja elegida. Al elegir otra, la pareja nueva se derrama sobre la
// ficha desde abajo en un círculo que crece en 500 ms -una copia con los colores nuevos y clip-path: circle(), que se
// quita al terminar-. Los textos cambian de color dentro del círculo. Lo que más le gustó a Javier.
function FichaColores({ ajustes, anclaRef, onClick }: { ajustes: AjustesLectura; anclaRef: React.RefObject<HTMLDivElement>; onClick: () => void }) {
  const actual = { fondo: ajustes.colorFondo, letra: ajustes.colorLetra }
  const [base, setBase] = useState(actual)
  const [derrame, setDerrame] = useState<{ fondo: string; letra: string } | null>(null)
  const capaRef = useRef<HTMLSpanElement>(null)
  const cambio = base.fondo !== actual.fondo || base.letra !== actual.letra
  useLayoutEffect(() => {
    if (!cambio) return
    const sePuede = !movimientoApagado() && typeof document !== 'undefined' && typeof document.body.animate === 'function'
    if (!sePuede) {
      setBase(actual)
      setDerrame(null)
      return
    }
    setDerrame(actual)
  }, [actual.fondo, actual.letra])
  useLayoutEffect(() => {
    const capa = capaRef.current
    if (!derrame || !capa) return
    const a = capa.animate(
      [{ clipPath: 'circle(0px at 50% 115%)' }, { clipPath: 'circle(260px at 50% 115%)' }],
      { duration: 500, easing: 'cubic-bezier(0.2, 0, 0, 1)', fill: 'forwards' }
    )
    a.onfinish = () => {
      setBase(derrame)
      setDerrame(null)
    }
    return () => { a.onfinish = null }
  }, [derrame])
  const cara = (p: { fondo: string; letra: string }) => (
    <>
      <span className="ficha-ajuste-muestra" aria-hidden="true"><span className="ficha-aa-colores">Aa</span></span>
      <span className="ficha-ajuste-nombre">{t('coloresLectura')}</span>
      <span className="ficha-ajuste-valor">{nombrePareja(p.fondo, p.letra)}</span>
    </>
  )
  return (
    <div className="envoltorio-ficha-ajuste" ref={anclaRef}>
      <button
        type="button"
        className="ficha-ajuste ficha-lectura ficha-colores"
        data-testid="fila-colores"
        aria-label={`${t('coloresLectura')}, ${nombrePareja(actual.fondo, actual.letra)}`}
        onClick={onClick}
        style={{ backgroundColor: base.fondo, color: colorLetraEfectiva(base.fondo, base.letra) }}
      >
        {cara(base)}
        {derrame && (
          <span
            ref={capaRef}
            className="ficha-colores-derrame"
            aria-hidden="true"
            style={{ backgroundColor: derrame.fondo, color: colorLetraEfectiva(derrame.fondo, derrame.letra), clipPath: 'circle(0px at 50% 115%)' }}
          >
            {cara(derrame)}
          </span>
        )}
      </button>
    </div>
  )
}

// LECTURA: cuatro fichas, de a dos por fila -cuatro en una fila en la tableta-.
export function FichasLectura({
  ajustes,
  anclas,
  dialogo,
  setDialogo
}: {
  ajustes: AjustesLectura
  anclas: AnclasLectura
  dialogo: string | null
  setDialogo: (d: MenuLectura | null) => void
}) {
  const alternar = (d: MenuLectura) => setDialogo(dialogo === d ? null : d)
  const aa = tamanoMuestraAa(ajustes.fontSize)
  const ancho = anchoMuestraRenglones(ajustes.columnaAngosta, ajustes.marginPercent)
  const serif = ajustes.tipoFuente === 'serif'
  return (
    <div className="fichas-ajustes fichas-lectura" data-testid="fichas-lectura">
      <FichaLectura
        testid="fila-tamano-letra"
        nombre={t('tamanoLetra')}
        valor={String(ajustes.fontSize)}
        anclaRef={anclas.letra}
        onClick={() => alternar('letra')}
        muestra={<span className="ficha-aa-tamano" style={{ fontSize: AA_BASE, transform: `scale(${aa / AA_BASE})` }}>Aa</span>}
      />
      <FichaLectura
        testid="fila-tipo-letra"
        nombre={t('tipografia')}
        valor={serif ? t('tipoSerif') : t('tipoSans')}
        anclaRef={anclas.tipo}
        onClick={() => alternar('tipo')}
        muestra={(
          <>
            <span className="ficha-ag" style={{ fontFamily: familiaLectura('sans'), opacity: serif ? 0.35 : 1 }}>Ag</span>
            <span className="ficha-ag" style={{ fontFamily: familiaLectura('serif'), opacity: serif ? 1 : 0.35 }}>Ag</span>
          </>
        )}
      />
      <FichaLectura
        testid="fila-ancho-texto"
        nombre={t('anchoTexto')}
        valor={nombreAncho(ajustes.columnaAngosta, ajustes.marginPercent)}
        anclaRef={anclas.ancho}
        onClick={() => alternar('ancho')}
        muestra={(
          <span className="ficha-renglones" style={{ width: `${ancho}%` }}>
            <i />
            <i />
            <i />
          </span>
        )}
      />
      <FichaColores ajustes={ajustes} anclaRef={anclas.colores} onClick={() => alternar('colores')} />
    </div>
  )
}

// UNA FICHA BAJA: 68 de alto, ícono, nombre y valor. Tema e Idioma abren su cuadro.
export function FichaBaja({
  testid,
  icono,
  nombre,
  valor,
  onClick,
  anclaRef
}: {
  testid: string
  icono: React.ReactNode
  nombre: string
  valor: string
  onClick: () => void
  anclaRef?: React.RefObject<HTMLDivElement>
}) {
  return (
    <div className="envoltorio-ficha-ajuste" ref={anclaRef}>
      <button type="button" className="ficha-ajuste ficha-baja" data-testid={testid} aria-label={`${nombre}, ${valor}`} onClick={onClick}>
        <span className="ficha-baja-icono" aria-hidden="true">{icono}</span>
        <span className="ficha-baja-textos">
          <span className="ficha-ajuste-nombre">{nombre}</span>
          <span className="ficha-ajuste-valor">{valor}</span>
        </span>
      </button>
    </div>
  )
}

// UNA FICHA QUE ES EL INTERRUPTOR: la ficha entera es el botón role="switch". Encendida toma el fondo del texto con la
// letra inversa y las esquinas pasan a 34; dice «Sí» o «No». Fondo, letra y esquinas cambian en 200 ms.
function FichaInterruptor({
  testid,
  icono,
  nombre,
  encendido,
  onCambiar,
  explicacion
}: {
  testid: string
  icono: React.ReactNode
  nombre: string
  encendido: boolean
  onCambiar: (v: boolean) => void
  explicacion?: string
}) {
  const idExplicacion = `${testid}-explicacion`
  return (
    <div className="envoltorio-ficha-ajuste">
      <button
        type="button"
        role="switch"
        aria-checked={encendido}
        aria-label={nombre}
        aria-describedby={explicacion ? idExplicacion : undefined}
        data-testid={testid}
        className={`ficha-ajuste ficha-baja ficha-interruptor${encendido ? ' encendida' : ''}`}
        onClick={(e) => {
          e.stopPropagation()
          onCambiar(!encendido)
        }}
      >
        <span className="ficha-baja-icono" aria-hidden="true">{icono}</span>
        <span className="ficha-baja-textos">
          <span className="ficha-ajuste-nombre">{nombre}</span>
          <span className="ficha-ajuste-valor" aria-hidden="true">{encendido ? t('ajusteSi') : t('ajusteNo')}</span>
        </span>
      </button>
      {/* La explicación de Espejo ya no se ve en la ficha -decisión de Javier, 21-12-: queda para el lector de pantalla. */}
      {explicacion && <span id={idExplicacion} className="solo-lector">{explicacion}</span>}
    </div>
  )
}

// PANTALLA: Espejo y Mostrar tiempo, de a dos por fila.
export function FichasPantalla({ ajustes }: { ajustes: AjustesLectura }) {
  return (
    <div className="fichas-ajustes fichas-bajas" data-testid="fichas-pantalla">
      <FichaInterruptor
        testid="switch-espejo"
        icono={<IconoEspejo tamano={22} />}
        nombre={t('espejo')}
        explicacion={t('espejoExplicacion')}
        encendido={ajustes.mirror}
        onCambiar={ajustes.setMirror}
      />
      <FichaInterruptor
        testid="switch-mostrar-tiempo"
        icono={<IconoReloj tamano={22} />}
        nombre={t('mostrarTiempo')}
        encendido={ajustes.mostrarTiempo}
        onCambiar={ajustes.setMostrarTiempo}
      />
    </div>
  )
}
