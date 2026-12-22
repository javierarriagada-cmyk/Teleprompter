import { describe, test, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { sinComentariosXml } from './marcaArranque'

// -apertura, 22-12-2026, encargo de la apertura, 5a- LA VENTANA DE SIGO, SÓLIDA. Hipótesis del negro de 281 ms al volver
// a Sigo estando en Grabar -Galaxy A26-: si en el teléfono no baja, este commit se saca junto con esta prueba.

describe('La ventana de Sigo', () => {
  for (const carpeta of ['values', 'values-night']) {
    test(`${carpeta}: AppTheme.NoActionBar con fondo @color/fondo_arranque y la ventana opaca`, () => {
      const xml = sinComentariosXml(fs.readFileSync(path.join(process.cwd(), `android/app/src/main/res/${carpeta}/styles.xml`), 'utf8'))
      const estilo = /<style name="AppTheme\.NoActionBar"[\s\S]*?<\/style>/.exec(xml)![0]
      expect(estilo).toContain('<item name="android:windowBackground">@color/fondo_arranque</item>')
      expect(estilo).toContain('<item name="android:windowIsTranslucent">false</item>')
      expect(estilo).not.toContain('@android:color/transparent')
    })
  }
})
