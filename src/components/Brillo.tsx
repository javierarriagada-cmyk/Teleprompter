// EL BRILLO -como-las-mejores, bloque C, 21-12-2026-. Se pone DENTRO del elemento que brilla -que tiene que tener
// position relative y su border-radius-: dibuja el borde de un pelo con el degradado girando. Quién brilla lo decide
// lib/brilloBorde.ts: uno solo, salvo la pareja «voz» y «camara», que brilla junta.
// Antes -hasta el 22-12-2026, cuadro pequeño 0.3-: «Quién brilla lo decide lib/brillo.ts: nunca dos a la vez.»
// Sin brillo para ese lugar, no dibuja nada.
//
// En la WebView 81 no hay @property, así que el degradado no se puede girar por dentro: gira una capa más grande,
// con transform, detrás de una máscara que deja ver solo el borde -.brillo-borde, styles.css-. Con movimiento reducido,
// quieto con sus colores.
import React, { useEffect, useSyncExternalStore } from 'react'
//
// -cuadro pequeño, 0.3, 22-12-2026- «voz» y «camara» pueden brillar juntas -lib/brilloBorde.ts-: cada Brillo pregunta si
// brilla él, no quién es el único. La cámara lleva sus colores -.brillo-borde-camara, styles.css-.
// Antes: import { anotarBrillo, brilloActual, suscribirBrillo, LugarBrillo } from '../lib/brilloBorde'
import { anotarBrillo, brillaAhora, suscribirBrillo, LugarBrillo } from '../lib/brilloBorde'

export function Brillo({ lugar, activo = true, grueso = false }: { lugar: LugarBrillo; activo?: boolean; grueso?: boolean }) {
  // Antes: const actual = useSyncExternalStore(suscribirBrillo, brilloActual, brilloActual)
  const brilla = useSyncExternalStore(suscribirBrillo, () => brillaAhora(lugar), () => brillaAhora(lugar))
  useEffect(() => {
    if (!activo) return
    return anotarBrillo(lugar)
  }, [lugar, activo])
  // Antes: if (!activo || actual !== lugar) return null
  if (!activo || !brilla) return null
  return (
    // Antes: <span className={`brillo-borde${grueso ? ' brillo-borde-grueso' : ''}`} data-brillo={lugar} aria-hidden="true">
    <span className={`brillo-borde${grueso ? ' brillo-borde-grueso' : ''}${lugar === 'camara' ? ' brillo-borde-camara' : ''}`} data-brillo={lugar} aria-hidden="true">
      <span className="brillo-borde-giro" />
      <span className="brillo-borde-giro brillo-borde-giro-respira" />
    </span>
  )
}
