import React, { useEffect, useState, useSyncExternalStore } from 'react'
import { estadoSuscripcion, ofertaTraePruebaGratis, suscribirSuscripcion } from '../lib/suscripcion'
import { Brillo } from './Brillo'
import { cartelCerrado, cerrarCartel, cerrarCartelConX, decidirCartelPrueba, probarDesdeCartel } from '../lib/cartelPrueba'
import { registrarCartelVisto } from '../lib/analitica'
import { t, useTextos } from '../textos'
import { IconoCerrar } from './IconosApp'

// EL CARTEL DE LA PRUEBA -orden G7, parte 1, 10-12-2026-. Una franja chica bajo la barra de la marca, encima de la
// bienvenida Sigo+ y de «Continuar» -BibliotecaView-. Está en el flujo: corre lo de abajo y no tapa nada. No se anima
// para llamar la atención. La lógica, en lib/cartelPrueba.ts; los estilos, en styles.css -.cartel-prueba-.
//   - visible: la portada a la vista y fuera de Archivados -decisión de Javier-. BibliotecaView queda montada debajo
//     del editor y de la lectura: ahí no se dibuja ni manda «visto», igual que la bienvenida Sigo+.
//   - La pregunta a RevenueCat va sin trabar la portada: el cartel entra cuando llega la respuesta.
//   - La suscripción se lee en vivo: en cuanto se ve una, el cartel queda cerrado para siempre.
//   - primeraVez -portada y editor, 16-12-2026-: en la portada de primera vez no sale -decidirCartelPrueba-.
// Antes: export function CartelPrueba({ visible }: { visible: boolean }) {
export function CartelPrueba({ visible, primeraVez = false }: { visible: boolean; primeraVez?: boolean }) {
  useTextos()
  const estadoSub = useSyncExternalStore(suscribirSuscripcion, estadoSuscripcion, estadoSuscripcion)
  const conSuscripcion = estadoSub.tipo === 'conSuscripcion'
  const [cerrado, setCerrado] = useState<boolean>(() => cartelCerrado())
  const [traePrueba, setTraePrueba] = useState<boolean | null>(null)

  // Se pregunta una vez al montar la portada, y solo si el cartel todavía puede salir.
  useEffect(() => {
    if (cartelCerrado()) return
    let vivo = true
    void ofertaTraePruebaGratis().then((v) => { if (vivo) setTraePrueba(v) })
    return () => { vivo = false }
  }, [])

  // Se suscribió por cualquier camino: cerrado para siempre, aunque la suscripción termine después.
  useEffect(() => {
    if (!conSuscripcion || cerrado) return
    cerrarCartel()
    setCerrado(true)
  }, [conSuscripcion, cerrado])

  // Antes: const mostrar = visible && decidirCartelPrueba({ conSuscripcion, traePrueba, cerrado })
  const mostrar = visible && decidirCartelPrueba({ conSuscripcion, traePrueba, cerrado, primeraVez })

  // 'visto' una vez por instalación, la primera vez que aparece en pantalla -registrarCartelVisto lo cuida-.
  useEffect(() => {
    if (mostrar) registrarCartelVisto()
  }, [mostrar])

  if (!mostrar) return null
  return (
    <section className="cartel-prueba" data-testid="cartel-prueba" aria-label={t('cartelPruebaTitulo')}>
      <p className="cartel-prueba-texto">
        <strong className="cartel-prueba-titulo">{t('cartelPruebaTitulo')}</strong>
        <span className="cartel-prueba-punto" aria-hidden="true"> · </span>
        <span>{t('cartelPruebaTexto')}</span>
      </p>
      {/* El botón de la tarjeta Sigo+ de Ajustes -.tarjeta-sigo-mas-boton- en chico, sin reflejo ni flecha. */}
      <button
        type="button"
        className="tarjeta-sigo-mas-boton tarjeta-sigo-mas-boton-chico"
        data-testid="btn-cartel-probar"
        onClick={() => {
          setCerrado(true)
          void probarDesdeCartel()
        }}
      >
        <span className="tarjeta-sigo-mas-boton-texto">{t('cartelPruebaBoton')}</span>
        {/* -como-las-mejores, bloque C, 21-12-2026- El botón de Sigo+ brilla para quien no paga -el cartel solo sale a quien no paga-. */}
        <Brillo lugar="sigoMas" />
      </button>
      <button
        type="button"
        className="btn-deformable cartel-prueba-cerrar"
        data-testid="btn-cartel-cerrar"
        aria-label={t('cerrar')}
        title={t('cerrar')}
        onClick={() => {
          setCerrado(true)
          cerrarCartelConX()
        }}
      >
        <IconoCerrar tamano={20} />
      </button>
    </section>
  )
}
