import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sigoteleprompter.app',
  appName: 'Sigo',
  webDir: 'dist',
  // -apertura, 22-12-2026- LOS ÍCONOS DE LAS BARRAS PARTEN CLAROS. Visto en el moto g86 con el teléfono en tema claro:
  // SystemBars de Capacitor partía con el estilo del TELÉFONO -DEFAULT- y ponía los íconos oscuros sobre el fondo
  // oscuro de la apertura; la hora y la batería se apagaban cerca de medio segundo, hasta que la web pedía el estilo
  // de Sigo -barrasDelSistema.fijarEstiloDeLaApp-. La apertura es siempre oscura: DARK, íconos claros. Después manda
  // la web, como hoy. Antes: sin plugins.
  backgroundColor: '#00000000',
  plugins: {
    SystemBars: {
      style: 'DARK'
    }
  }
};

export default config;
