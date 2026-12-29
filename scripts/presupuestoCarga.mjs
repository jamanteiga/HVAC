// Presupuesto de carga inicial: tras `npm run build`, comprueba que lo que se descarga SÍ o SÍ al abrir la app
// (index.html + sus importaciones estáticas) no incluye librerías pesadas y no pasa de un tamaño máximo.
// Uso: node scripts/presupuestoCarga.mjs   (se ejecuta en el despliegue después del build)
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const DIST = 'dist', MAX_KB_GZ = 400;
const PROHIBIDOS = ['vendor-three', 'i18nDatos', 'exceljs', 'jspdf', 'vendor-firebase', 'Module7', 'tesseract'];
const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const cola = [...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+\.js)"/g)].map(m => m[1]);
const vistos = new Set(); let total = 0;
while (cola.length) {
  const f = cola.pop(); if (vistos.has(f)) continue; vistos.add(f);
  const p = join(DIST, f); if (!existsSync(p)) continue;
  const b = readFileSync(p); total += gzipSync(b).length;
  const src = b.toString('utf8'); // solo importaciones estáticas (las import() dinámicas no entran)
  for (const m of src.matchAll(/(?:^|[;}\s])(?:import|export)\s*(?:[^'"()]*?from\s*)?["']\.\/([^"']+\.js)["']/g)) cola.push('assets/' + m[1]);
}
const kb = total / 1024, lista = [...vistos];
const malos = lista.filter(f => PROHIBIDOS.some(x => f.includes(x)));
console.log(`Carga inicial garantizada: ${lista.length} archivos · ${kb.toFixed(0)} KB gzip (máx. ${MAX_KB_GZ})`);
if (malos.length) { console.error('FALLO: se cargan al arrancar librerías que deben ser diferidas:', malos.join(', ')); process.exit(1); }
if (kb > MAX_KB_GZ) { console.error(`FALLO: la carga inicial supera ${MAX_KB_GZ} KB gzip`); process.exit(1); }
