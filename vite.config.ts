import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, writeFileSync, existsSync, rmSync, copyFileSync } from 'node:fs';
// vite build --mode solo6: versión PWA con solo el apartado 6 (se publica en /m6/). Sin datos de los módulos 0-9 (ocr, red).
const SOLO6 = process.argv.includes('solo6');
// Dependencias pesadas en trozos propios: se cachean aparte y una versión nueva de la app no las vuelve a descargar.
export default defineConfig({
  base: './',
  plugins: [react(), {
    name: 'sw-version', apply: 'build',
    transformIndexHtml(h: string) { return SOLO6 ? h.replace('<title>HVAC</title>', '<title>HVAC 6</title>\n    <link rel="manifest" href="./manifest6.webmanifest">\n    <meta name="theme-color" content="#0f6cbd">\n    <meta name="mobile-web-app-capable" content="yes">\n    <meta name="apple-mobile-web-app-capable" content="yes">\n    <meta name="apple-mobile-web-app-title" content="HVAC 6">\n    <meta name="apple-mobile-web-app-status-bar-style" content="default">\n    <link rel="apple-touch-icon" href="./icon6-180.png">\n    <style>html,body,#root{height:100dvh!important;overscroll-behavior:none}#root{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);box-sizing:border-box}@media(max-width:800px){input,select,textarea{font-size:16px!important}}</style>').replace('initial-scale=1.0', 'initial-scale=1.0, viewport-fit=cover') : h; },
    closeBundle() {
      const o = SOLO6 ? 'dist/m6' : 'dist', f = o + '/sw.js', P = SOLO6 ? 'hvac6-' : 'hvac-';
      if (existsSync(f)) writeFileSync(f, readFileSync(f, 'utf8').replace("'hvac-__V__'", "'" + P + Date.now() + "'"));
      if (SOLO6) for (const d of ['ocr', 'red']) rmSync(o + '/' + d, { recursive: true, force: true });
      else for (const n of ['manifest6.webmanifest', 'icon6-180.png', 'icon6-192.png', 'icon6-512.png', 'icon6-maskable.png']) rmSync(o + '/' + n, { force: true });
    },
  }],
  build: {
    ...(SOLO6 ? { outDir: 'dist/m6', emptyOutDir: false } : {}),
    chunkSizeWarningLimit: 4000,
    rolldownOptions: { output: { advancedChunks: { groups: [
      { name: 'vendor-fluent', test: /node_modules[\\/]@fluentui/ },
      { name: 'vendor-aggrid', test: /node_modules[\\/]ag-grid/ },
      { name: 'vendor-three', test: /node_modules[\\/]three/ },
      { name: 'vendor-firebase', test: /node_modules[\\/](@firebase|firebase)/ },
      { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
    ] } } },
  },
  test: { environment: 'node', setupFiles: ['src/test/setupI18n.ts'] },
} as any);
