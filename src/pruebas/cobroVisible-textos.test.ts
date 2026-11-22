// -orden 2, punto 10/11- Las claves nuevas existen en es, en y pt con el texto pedido.
import { describe, it, expect } from 'vitest'
import { es } from '../textos/es'
import { en } from '../textos/en'
import { pt } from '../textos/pt'

const CLAVES = [
  'avisoQuedaMinutoVoz', 'avisoQuedaMinutoVozNota', 'textoQuedaConVoz', 'limiteLectura',
  'avisoQuedaMinutoGrabacion', 'limiteGrabacion',
  // -«Sigo+ se nota», 22-11-2026- tarjetaSigoTexto y tarjetaSigoTextoSinPrueba se borraron: la tarjeta C1 muestra
  // los cuatro beneficios. Antes: 'tarjetaSigoTitulo', 'tarjetaSigoTexto', 'tarjetaSigoTextoSinPrueba', 'tarjetaSigoBoton',
  'tarjetaSigoTitulo', 'tarjetaSigoBoton',
  'tarjetaSigoEtiquetaPrueba', 'tarjetaSigoBeneficioVoz', 'tarjetaSigoBeneficioTomas', 'tarjetaSigoBeneficioMarca',
  'tarjetaSigoBeneficioSinSenal', 'tarjetaSigoBeneficioSinSenalNota',
  'bienvenidaSigoTituloPrueba', 'bienvenidaSigoTituloActivo', 'bienvenidaSigoCuerpoLectura', 'bienvenidaSigoCuerpoGrabacion',
  'bienvenidaSigoCuerpoMarca', 'bienvenidaSigoCuerpoGeneral', 'bienvenidaSigoDetalleActivada', 'bienvenidaSigoCerrar',
  'placaPlus', 'marcaSigoPlus',
  'restaurarCompras', 'restaurarListo', 'restaurarNada', 'sigoActivo',
  'avisoGuardarSinMarca', 'avisoFinPrueba', 'sinConexionVerificar'
] as const

describe('cobro-visible textos -orden 2-', () => {
  it('las claves nuevas existen en es, en y pt', () => {
    for (const c of CLAVES) {
      expect(es[c], c + ' es').toBeTruthy()
      expect(en[c], c + ' en').toBeTruthy()
      expect(pt[c], c + ' pt').toBeTruthy()
    }
  })
  it('textos exactos del encargo', () => {
    expect(es.avisoQuedaMinutoVoz).toBe('Te queda 1 minuto con voz.')
    expect(en.avisoQuedaMinutoVoz).toBe('1 minute left with voice.')
    expect(pt.avisoQuedaMinutoVoz).toBe('Falta 1 minuto com voz.')
    expect(es.avisoQuedaMinutoVozNota).toBe('Con velocidad fija, sin límite.')
    expect(en.avisoQuedaMinutoVozNota).toBe('Fixed speed has no limit.')
    expect(pt.avisoQuedaMinutoVozNota).toBe('Com velocidade fixa, sem limite.')
    expect(es.textoQuedaConVoz).toBe('{t} con voz')
    expect(en.textoQuedaConVoz).toBe('{t} with voice')
    expect(pt.textoQuedaConVoz).toBe('{t} com voz')
    expect(es.limiteLectura).toBe('Con Sigo+, Sigo te sigue hasta el final.')
    expect(en.limiteLectura).toBe('With Sigo+, Sigo follows you to the end.')
    expect(pt.limiteLectura).toBe('Com o Sigo+, o Sigo acompanha você até o fim.')
    expect(es.avisoQuedaMinutoGrabacion).toBe('Te queda 1 minuto de grabación.')
    expect(en.avisoQuedaMinutoGrabacion).toBe('1 minute of recording left.')
    expect(pt.avisoQuedaMinutoGrabacion).toBe('Falta 1 minuto de gravação.')
    expect(es.limiteGrabacion).toBe('Con Sigo+, graba tomas completas, sin cortes.')
    expect(en.limiteGrabacion).toBe('With Sigo+, record full takes, without cuts.')
    expect(pt.limiteGrabacion).toBe('Com o Sigo+, grave tomadas completas, sem cortes.')
    // -«Sigo+ se nota», 22-11-2026- La tarjeta C1: la etiqueta de la prueba y los cuatro beneficios de la oferta
    // publicada, en lugar del párrafo. Antes:
    // expect(es.tarjetaSigoTexto).toBe('Lee y graba sin cortes. 7 días gratis.')
    // expect(en.tarjetaSigoTexto).toBe('Read and record without cuts. 7 days free.')
    // expect(pt.tarjetaSigoTexto).toBe('Leia e grave sem cortes. 7 dias grátis.')
    // expect(es.tarjetaSigoTextoSinPrueba).toBe('Lee y graba sin cortes.')
    // expect(en.tarjetaSigoTextoSinPrueba).toBe('Read and record without cuts.')
    // expect(pt.tarjetaSigoTextoSinPrueba).toBe('Leia e grave sem cortes.')
    expect(es.tarjetaSigoEtiquetaPrueba).toBe('7 días gratis')
    expect(en.tarjetaSigoEtiquetaPrueba).toBe('7 days free')
    expect(pt.tarjetaSigoEtiquetaPrueba).toBe('7 dias grátis')
    expect([es.tarjetaSigoBeneficioVoz, es.tarjetaSigoBeneficioTomas, es.tarjetaSigoBeneficioMarca, es.tarjetaSigoBeneficioSinSenal, es.tarjetaSigoBeneficioSinSenalNota])
      .toEqual(['Lee con voz sin que se corte', 'Graba tomas completas, sin cortes', 'Tus videos, sin marca de agua', 'Te sigue aunque no tengas señal', 'Basta con descargar el idioma'])
    expect([en.tarjetaSigoBeneficioVoz, en.tarjetaSigoBeneficioTomas, en.tarjetaSigoBeneficioMarca, en.tarjetaSigoBeneficioSinSenal, en.tarjetaSigoBeneficioSinSenalNota])
      .toEqual(['Read by voice without interruptions', 'Record full takes, uninterrupted', 'Your videos, without a watermark', 'Follows you even without signal', 'Just download the language'])
    expect([pt.tarjetaSigoBeneficioVoz, pt.tarjetaSigoBeneficioTomas, pt.tarjetaSigoBeneficioMarca, pt.tarjetaSigoBeneficioSinSenal, pt.tarjetaSigoBeneficioSinSenalNota])
      .toEqual(['Leia por voz sem interrupções', 'Grave tomadas completas, sem cortes', 'Seus vídeos, sem marca d’água', 'Segue você mesmo sem sinal', 'Basta baixar o idioma'])
    expect(es.tarjetaSigoBoton).toBe('Ver Sigo+')
    expect(en.tarjetaSigoBoton).toBe('See Sigo+')
    expect(pt.tarjetaSigoBoton).toBe('Ver o Sigo+')
    expect(es.restaurarCompras).toBe('Restaurar compras')
    expect(en.restaurarCompras).toBe('Restore purchases')
    expect(pt.restaurarCompras).toBe('Restaurar compras')
    expect(es.restaurarListo).toBe('Sigo+ está activo.')
    expect(en.restaurarListo).toBe('Sigo+ is active.')
    expect(pt.restaurarListo).toBe('O Sigo+ está ativo.')
    expect(es.restaurarNada).toBe('No encontramos compras de Sigo+ en esta cuenta de Google.')
    expect(en.restaurarNada).toBe("We couldn't find Sigo+ purchases on this Google account.")
    expect(pt.restaurarNada).toBe('Não encontramos compras do Sigo+ nesta conta do Google.')
    expect(es.sigoActivo).toBe('Sigo+ activo · Administrar')
    expect(en.sigoActivo).toBe('Sigo+ active · Manage')
    expect(pt.sigoActivo).toBe('Sigo+ ativo · Gerenciar')
    expect(es.avisoGuardarSinMarca).toBe('Con Sigo+, tus videos sin marca de agua.')
    expect(en.avisoGuardarSinMarca).toBe('With Sigo+, your videos without a watermark.')
    expect(pt.avisoGuardarSinMarca).toBe("Com o Sigo+, seus vídeos sem marca d'água.")
    expect(es.avisoFinPrueba).toBe('Tu prueba termina el {fecha}.')
    expect(en.avisoFinPrueba).toBe('Your trial ends on {fecha}.')
    expect(pt.avisoFinPrueba).toBe('Seu teste termina em {fecha}.')
    expect(es.sinConexionVerificar).toBe('Conéctate un momento para verificar Sigo+.')
    expect(en.sinConexionVerificar).toBe('Connect for a moment to verify Sigo+.')
    expect(pt.sinConexionVerificar).toBe('Conecte-se por um momento para verificar o Sigo+.')
    for (const lang of [es, en, pt]) {
      for (const c of CLAVES) {
        expect(String(lang[c]).toLowerCase()).not.toContain('tope')
      }
    }
  })
})
