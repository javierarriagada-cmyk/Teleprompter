import { describe, test, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

// LA GUARDIANA DE LA ESCALA DE LETRA -estetica general, 17-12-2026, encargo aprobado por Javier el 16-12-. Como T209
// -tarea46.test.tsx-, que prohibe colores, tamanos, espacios y radios a mano en los componentes: aqui se prohibe un
// font-size en px en las hojas de estilo, fuera de :root. Cada tamano tiene su rol -las variables --texto-* de
// styles.css-. Los comentarios no cuentan: ahi quedan los «Antes:» con los px de siempre.

function hojasDeEstilo(dir: string): string[] {
  const salida: string[] = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const ruta = path.join(dir, e.name)
    if (e.isDirectory()) salida.push(...hojasDeEstilo(ruta))
    else if (e.name.endsWith('.css')) salida.push(ruta)
  }
  return salida
}

// Quita los comentarios y los bloques :root { ... } -sin bloques anidados adentro-.
export function sinComentariosNiRaiz(css: string): string {
  const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '')
  return sinComentarios.replace(/(^|[\s},])\s*:root\s*\{[^{}]*\}/g, '$1')
}

export function tamanosEnPx(css: string): string[] {
  const hallados: string[] = []
  const re = /font-size\s*:\s*([^;}]*)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(sinComentariosNiRaiz(css))) !== null) {
    if (/\d(\.\d+)?px/.test(m[1])) hallados.push(m[0].trim())
  }
  return hallados
}

describe('Escala de letra -17-12-2026-', () => {
  test('ninguna hoja de estilo escribe un font-size en px fuera de :root', () => {
    const raiz = path.resolve(__dirname, '..')
    const fallas: string[] = []
    for (const hoja of hojasDeEstilo(raiz)) {
      for (const t of tamanosEnPx(fs.readFileSync(hoja, 'utf8'))) {
        fallas.push(`${path.relative(raiz, hoja)}: ${t}`)
      }
    }
    expect(fallas).toEqual([])
  })

  test('la guardiana ve un px suelto y no ve los de :root ni los de un comentario', () => {
    expect(tamanosEnPx('.a { font-size: 14px; }')).toHaveLength(1)
    expect(tamanosEnPx('.a { font-size: clamp(11px, 3vw, 13px); }')).toHaveLength(1)
    expect(tamanosEnPx(':root { --x: 14px; font-size: 16px; }')).toHaveLength(0)
    expect(tamanosEnPx('.a { font-size: var(--texto-label); /* Antes: font-size: 14px; */ }')).toHaveLength(0)
    expect(tamanosEnPx('.a { font-size: 1rem; }')).toHaveLength(0)
  })

  test('los roles de la escala existen en :root con su tamano', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../styles.css'), 'utf8')
    const raiz = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/:root\s*\{[^{}]*\}/)?.[0] || ''
    const roles: Record<string, number> = {
      '--texto-etiqueta': 11, '--texto-label-chico': 12, '--texto-meta': 13, '--texto-label': 14,
      '--texto-cuerpo': 15, '--texto-cuerpo-grande': 16, '--texto-titulo': 18, '--texto-muestra-lectura': 19,
      '--texto-grande': 20, '--texto-aviso-limite': 20, '--texto-seccion': 22, '--texto-oferta-titulo': 23,
      '--texto-titular-chico': 24, '--texto-oferta-cerrar': 26, '--texto-display': 28, '--texto-titular': 36
    }
    for (const [rol, px] of Object.entries(roles)) {
      expect(raiz, rol).toMatch(new RegExp(`${rol}:\\s*${px}px;`))
    }
  })
})
