// cifraEnPalabras, copiada de src/lib/seguidor.ts de la copia sigo-motor -22-11-2026, sin commit-.
// No está en la rama motor-modelo. Para G3 va a src/lib/cifras.ts; el seguidor de hoy no la usa.
const UNIDADES = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez',
  'once', 'doce', 'trece', 'catorce', 'quince', 'dieciseis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte',
  'veintiuno', 'veintidos', 'veintitres', 'veinticuatro', 'veinticinco', 'veintiseis', 'veintisiete', 'veintiocho', 'veintinueve']
const DECENAS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa']
const CENTENAS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos']
function menosDeMil(n: number): string[] {
  if (n === 0) return []
  if (n === 100) return ['cien']
  const r: string[] = []
  if (n >= 100) { r.push(CENTENAS[Math.floor(n / 100)]); n %= 100 }
  if (n === 0) return r
  if (n < 30) { r.push(UNIDADES[n]); return r }
  r.push(DECENAS[Math.floor(n / 10)])
  if (n % 10) r.push('y', UNIDADES[n % 10])
  return r
}
// Las palabras con que se dice una cifra entera de 1 a 9999, en espanol; null si no es una.
export function cifraEnPalabras(palabra: string): string[] | null {
  if (!/^\d{1,4}$/.test(palabra)) return null
  const n = Number(palabra)
  if (n === 0) return ['cero']
  const miles = Math.floor(n / 1000)
  const r: string[] = []
  if (miles === 1) r.push('mil')
  else if (miles > 1) r.push(UNIDADES[miles], 'mil')
  return r.concat(menosDeMil(n % 1000))
}
