import { describe, test, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { sinComentariosXml } from './marcaArranque'

// -apertura, 22-12-2026, encargo de la apertura, punto 6- LA OFERTA DE SIGO+ SIN EL BLANCO AL CERRAR. PaywallActivity de
// RevenueCat venía sin tema y heredaba AppTheme, que es claro. Se declara en el manifiesto de Sigo con un tema oscuro.

const raiz = process.cwd()
const manifiesto = () => sinComentariosXml(fs.readFileSync(path.join(raiz, 'android/app/src/main/AndroidManifest.xml'), 'utf8'))
const estilos = () => sinComentariosXml(fs.readFileSync(path.join(raiz, 'android/app/src/main/res/values/styles.xml'), 'utf8'))

describe('La oferta de Sigo+', () => {
  test('PaywallActivity va declarada con AppTheme.Oferta y exported en false', () => {
    const m = /<activity\s+android:name="com\.revenuecat\.purchases\.ui\.revenuecatui\.activity\.PaywallActivity"[^>]*\/>/.exec(manifiesto())
    expect(m, 'PaywallActivity no está en el manifiesto').not.toBeNull()
    expect(m![0]).toContain('android:theme="@style/AppTheme.Oferta"')
    expect(m![0]).toContain('android:exported="false"')
  })

  test('AppTheme.Oferta es oscuro: sin barra, fondo de Sigo e íconos claros en las barras', () => {
    const e = /<style name="AppTheme\.Oferta" parent="([^"]+)">([\s\S]*?)<\/style>/.exec(estilos())
    expect(e, 'no está AppTheme.Oferta').not.toBeNull()
    expect(e![1]).not.toMatch(/Light/)
    expect(e![2]).toContain('<item name="android:windowBackground">@color/fondo_arranque</item>')
    expect(e![2]).toContain('<item name="android:windowLightStatusBar">false</item>')
    expect(e![2]).toContain('<item name="android:windowLightNavigationBar">false</item>')
    // Y nada en values-night lo pisa.
    const noche = sinComentariosXml(fs.readFileSync(path.join(raiz, 'android/app/src/main/res/values-night/styles.xml'), 'utf8'))
    expect(noche).not.toContain('AppTheme.Oferta')
  })
})
