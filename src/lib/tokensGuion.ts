// LAS PALABRAS DEL GUION -G6-. Token, normalizar y tokenizarGuion vivían en seguidor.ts junto al seguidor viejo;
// el seguidor salió en G6 -el modelo decide solo, src/lib/motorModelo.ts- y esto quedó en su propio archivo,
// porque lo usan el modelo, los subtítulos, los renglones de la vista, el repetidor y el banco. El texto de
// abajo es el mismo de seguidor.ts, sin cambios.
import { Guion } from '../datos/modelo'
import { esCaracterApertura, esCaracterCierre } from './acotaciones'

export type Token = {
  palabra: string        // normalizada
  bloque: number         // índice en Guion.bloques
  linea: number          // índice de línea DENTRO del bloque
  indiceEnLinea: number  // índice de palabra dentro de esa línea
  esAcotacion: boolean   // indica si es una acotación entre corchetes [...]
  tokenAbsoluto: number
  desdeChar: number      // indice del primer caracter del token en bloque.texto
  hastaChar: number      // indice siguiente al ultimo (medio abierto)
}

// Aquí estaban Posicion, la interfaz Seguidor y las constantes de su búsqueda -ventanas, mínimos de palabras,
// fallos, el salto de un parcial sin exactas-; salieron en G6 con el seguidor viejo: el modelo decide solo.

// -portugues-voz, 2026-10-22- EL PORTUGUÉS: la regla de abajo borra ã, õ, ç, â, ê, ô y à -no están en la lista-, y
// «ação» quedaba «ao», igual que la palabra «ao». Con idioma 'pt' primero se separa la letra de su
// tilde -NFD- y se borra solo la tilde: «ação» queda «acao» y «à», «a». Con cualquier otro idioma, o
// sin idioma, todo exactamente como antes. Antes: export function normalizar(s: string): string {
export function normalizar(s: string, idioma?: string): string {
  const base = idioma === 'pt' ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s
  return base
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúñü\s]/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// -portugues-voz, 2026-10-22- Las palabras se normalizan con el idioma del guion -normalizar, arriba-. Un guion
// completo ya lo trae; a un texto suelto se le puede pasar, y sin él sigue siendo 'es', como antes.
// Antes: export function tokenizarGuion(guionEntrada: Guion | string): Token[] {
//   ... idioma: 'es',
export function tokenizarGuion(guionEntrada: Guion | string, idiomaDelTexto?: string): Token[] {
  const guion: Guion = typeof guionEntrada === 'string' ? {
    id: 'temp',
    titulo: 'Temp',
    idioma: idiomaDelTexto || 'es',
    creado: 0,
    modificado: 0,
    bloques: [{ id: 'b1', nombre: '', texto: guionEntrada }]
  } : guionEntrada

  const tokens: Token[] = []
  let tokenAbsoluto = 0

  if (!guion || !guion.bloques) return tokens

  for (let bIdx = 0; bIdx < guion.bloques.length; bIdx++) {
    const bloque = guion.bloques[bIdx]
    if (!bloque || !bloque.texto) continue

    const lineas = bloque.texto.split(/\r?\n/)
    let enAcotacion = false
    let lineaOffset = 0

    for (let lIdx = 0; lIdx < lineas.length; lIdx++) {
      const lineaTexto = lineas[lIdx]
      let idxEnLinea = 0
      let posInLine = 0

      while (posInLine < lineaTexto.length) {
        while (posInLine < lineaTexto.length && /\s/.test(lineaTexto[posInLine])) {
          posInLine++
        }
        if (posInLine >= lineaTexto.length) break

        let startWord = posInLine
        while (posInLine < lineaTexto.length && !/\s/.test(lineaTexto[posInLine])) {
          posInLine++
        }
        const fragmento = lineaTexto.substring(startWord, posInLine)

        let bufferWord = ''
        let bufferStartInLine = startWord
        for (let i = 0; i < fragmento.length; i++) {
          const char = fragmento[i]
          const charInLine = startWord + i
          if (esCaracterApertura(char)) {
            if (bufferWord) {
              // -portugues-voz, 2026-10-22- Con el idioma del guion. Antes: const norm = normalizar(bufferWord)
              const norm = normalizar(bufferWord, guion.idioma)
              if (norm) {
                tokens.push({
                  palabra: norm,
                  bloque: bIdx,
                  linea: lIdx,
                  indiceEnLinea: idxEnLinea++,
                  esAcotacion: enAcotacion,
                  tokenAbsoluto: tokenAbsoluto++,
                  desdeChar: lineaOffset + bufferStartInLine,
                  hastaChar: lineaOffset + charInLine
                })
              }
              bufferWord = ''
            }
            enAcotacion = true
          } else if (esCaracterCierre(char)) {
            if (bufferWord) {
              // -portugues-voz, 2026-10-22- Con el idioma del guion. Antes: const norm = normalizar(bufferWord)
              const norm = normalizar(bufferWord, guion.idioma)
              if (norm) {
                tokens.push({
                  palabra: norm,
                  bloque: bIdx,
                  linea: lIdx,
                  indiceEnLinea: idxEnLinea++,
                  esAcotacion: enAcotacion,
                  tokenAbsoluto: tokenAbsoluto++,
                  desdeChar: lineaOffset + bufferStartInLine,
                  hastaChar: lineaOffset + charInLine
                })
              }
              bufferWord = ''
            }
            enAcotacion = false
          } else {
            if (!bufferWord) {
              bufferStartInLine = charInLine
            }
            bufferWord += char
          }
        }

        if (bufferWord) {
          // -portugues-voz, 2026-10-22- Con el idioma del guion. Antes: const norm = normalizar(bufferWord)
          const norm = normalizar(bufferWord, guion.idioma)
          if (norm) {
            tokens.push({
              palabra: norm,
              bloque: bIdx,
              linea: lIdx,
              indiceEnLinea: idxEnLinea++,
              esAcotacion: enAcotacion,
              tokenAbsoluto: tokenAbsoluto++,
              desdeChar: lineaOffset + bufferStartInLine,
              hastaChar: lineaOffset + posInLine
            })
          }
        }
      }

      lineaOffset += lineaTexto.length
      if (bloque.texto.substring(lineaOffset, lineaOffset + 2) === '\r\n') {
        lineaOffset += 2
      } else if (bloque.texto.substring(lineaOffset, lineaOffset + 1) === '\n') {
        lineaOffset += 1
      }
    }

    if (enAcotacion) {
      console.warn(`[tokenizarGuion] Corchete abierto sin cerrar en bloque ${bIdx} (${bloque.nombre || 'sin nombre'})`)
      enAcotacion = false
    }
  }

  return tokens
}
