import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
// Dependencias pesadas en trozos propios: se cachean aparte y una versión nueva de la app no las vuelve a descargar.
export default defineConfig({
  base: './',
  plugins: [react(), { name: 'sw-version', apply: 'build', closeBundle() { const f = 'dist/sw.js'; if (existsSync(f)) writeFileSync(f, readFileSync(f, 'utf8').replace("'hvac-__V__'", "'hvac-" + Date.now() + "'")); } }],
  build: {
    chunkSizeWarningLimit: 4000,
    rolldownOptions: { output: { advancedChunks: { groups: [
      { name: 'vendor-fluent', test: /node_modules[\\/]@fluentui/ },
      { name: 'vendor-aggrid', test: /node_modules[\\/]ag-grid/ },
      { name: 'vendor-three', test: /node_modules[\\/]three/ },
      { name: 'vendor-firebase', test: /node_modules[\\/](@firebase|firebase)/ },
      { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
    ] } } },
  },
  test: { environment: 'node' },
} as any);
