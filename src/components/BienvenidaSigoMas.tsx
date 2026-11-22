import React, { useSyncExternalStore } from 'react'
import {
  cerrarBienvenidaSigoMas,
  estadoBienvenidaSigoMas,
  hayAjustesConBienvenida,
  suscribirBienvenidaSigoMas,
  textosBienvenida
} from '../lib/bienvenidaSigoMas'
import { t, useTextos } from '../textos'

// LA BIENVENIDA A2, «VIDRIO CÁLIDO» -orden «Sigo+ se nota», 22-11-2026, láminas welcome-2-dark/light-.
// Aparece donde está la persona tras pagar y no tapa nada: ocupa su propio espacio y corre lo de abajo.
//   - 'ajustes': arriba de Ajustes, donde estaba la tarjeta de Sigo+ -PanelAjustes, BloqueSigo-.
//   - 'portada': entre la barra de la marca y la tarjeta «Continuar con este guion» -BibliotecaView-.
//   - 'lectura': en LISTO o en la pausa, entre el texto y Empezar o Seguir, sin velo -TeleprompterView-.
// Si Ajustes está abierto, sale solo en Ajustes -hayAjustesConBienvenida-. Se cierra solo con la cruz:
// sin temporizador ni gesto. El alto es automático: con la letra grande del teléfono no se recorta.
// Las medidas y los colores van en styles-ajustes.css -.bienvenida-sigo-mas-.
export function BienvenidaSigoMas({ lugar, className }: { lugar: 'ajustes' | 'portada' | 'lectura'; className?: string }) {
  const idioma = useTextos()
  const pendiente = useSyncExternalStore(suscribirBienvenidaSigoMas, estadoBienvenidaSigoMas, estadoBienvenidaSigoMas)
  const conAjustes = useSyncExternalStore(suscribirBienvenidaSigoMas, hayAjustesConBienvenida, hayAjustesConBienvenida)
  if (!pendiente) return null
  if (lugar !== 'ajustes' && conAjustes) return null
  const textos = textosBienvenida(pendiente, idioma)
  return (
    <section
      className={`bienvenida-sigo-mas${className ? ` ${className}` : ''}`}
      data-testid={`bienvenida-sigo-mas-${lugar}`}
      role="status"
      // El toque no llega a lo de atrás -en la lectura, tocar el texto muestra u oculta los controles-.
      onClick={(e) => e.stopPropagation()}
    >
      <span className="bienvenida-sigo-mas-linea" aria-hidden="true" />
      <h2 className="bienvenida-sigo-mas-titulo">{t(textos.titulo)}</h2>
      <p className="bienvenida-sigo-mas-cuerpo">{t(textos.cuerpo)}</p>
      {textos.detalle && (
        <p className="bienvenida-sigo-mas-detalle">
          {textos.detalle.fecha ? t(textos.detalle.clave, { fecha: textos.detalle.fecha }) : t(textos.detalle.clave)}
        </p>
      )}
      <button
        type="button"
        className="bienvenida-sigo-mas-cerrar"
        data-testid="btn-cerrar-bienvenida-sigo-mas"
        aria-label={t('bienvenidaSigoCerrar')}
        onClick={(e) => {
          e.stopPropagation()
          cerrarBienvenidaSigoMas()
        }}
      >
        <span aria-hidden="true">×</span>
      </button>
    </section>
  )
}
