// EL BRILLO -como-las-mejores, bloque C, 21-12-2026-. Se pone DENTRO del elemento que brilla -que tiene que tener
// position relative y su border-radius-: dibuja el borde de un pelo con el degradado girando. Quién brilla lo decide
// lib/brillo.ts: nunca dos a la vez. Sin brillo para ese lugar, no dibuja nada.
//
// En la WebView 81 no hay @property, así que el degradado no se puede girar por dentro: gira una capa más grande,
// con transform, detrás de una máscara que deja ver solo el borde -.brillo-borde, styles.css-. Con movimiento reducido,
// quieto con sus colores.
import React, { useEffect, useSyncExternalStore } from 'react'
import { anotarBrillo, brilloActual, suscribirBrillo, LugarBrillo } from '../lib/brilloBorde'

export function Brillo({ lugar, activo = true, grueso = false }: { lugar: LugarBrillo; activo?: boolean; grueso?: boolean }) {
  const actual = useSyncExternalStore(suscribirBrillo, brilloActual, brilloActual)
  useEffect(() => {
    if (!activo) return
    return anotarBrillo(lugar)
  }, [lugar, activo])
  if (!activo || actual !== lugar) return null
  return (
    <span className={`brillo-borde${grueso ? ' brillo-borde-grueso' : ''}`} data-testid={`brillo-${lugar}`} aria-hidden="true">
      <span className="brillo-borde-giro" />
      <span className="brillo-borde-giro brillo-borde-giro-respira" />
    </span>
  )
}
