// Comprueba si las miniaturas 3D (public/img/t3d/*.json) siguen coincidiendo con el modelo actual de cada ficha.
// Uso:  npm run build && npx vite preview --port 4173 &   y luego:  node scripts/miniaturas.mjs [--url http://localhost:4173/]
// Para cada JSON: abre la ficha de su miniatura, pulsa «Ver 3D», lee window.__escena3d y compara la estructura
// (multiconjunto de «k»+«nombre» de las piezas). Informa de las desactualizadas y de las que requieren datos.
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const url = (process.argv.find(a => a.startsWith('--url=')) ?? '--url=http://localhost:4173/').slice(6);
const dir = new URL('../public/img/t3d/', import.meta.url).pathname;
const lista = e => (e?.piezas ?? []).map(p => `${p.k}:${p.nombre ?? ''}`).sort();
const firma = e => lista(e).join('|');
const mapa = readFileSync(new URL('../src/ui/render3d.ts', import.meta.url), 'utf8');
const pares = [...mapa.matchAll(/'([A-Za-z0-9]+)'\s*:\s*'([A-Za-z0-9]+)'/g)].map(m => [m[1], m[2]]); // sub → miniatura
const jsons = new Set(readdirSync(dir).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)));
const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
await pg.goto(url); await pg.waitForTimeout(1500);
await pg.evaluate(() => window.__nav.getState().setModule('6')); await pg.waitForTimeout(800);
const informe = { ok: [], desactualizadas: [], sinDatos: [], sinEscena: [] };
for (const [sub, mini] of pares) {
  if (!jsons.has(mini)) continue;
  const esperado = firma(JSON.parse(readFileSync(dir + mini + '.json', 'utf8')));
  const num = await pg.evaluate(sb => window.__seccionesM6?.find(x => x.sub === sb)?.num ?? null, sub);
  if (!num) { informe.sinEscena.push(sub + ' (sin sección)'); continue; }
  await pg.evaluate(n => window.__nav.getState().setModule(n), num); await pg.waitForTimeout(300);
  await pg.evaluate(() => { window.__escena3d = null; });
  const btn = pg.locator('[data-testid^=ver3d]').first();
  if (!(await btn.count())) { informe.sinEscena.push(sub); continue; }
  await btn.click().catch(() => {}); await pg.waitForTimeout(600);
  const esc = await pg.evaluate(() => window.__escena3d ?? null);
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  if (!esc) { informe.sinDatos.push(sub); continue; }
  if (firma(esc) === esperado) informe.ok.push(`${sub} → ${mini}`);
  else { const a = lista(JSON.parse(readFileSync(dir + mini + '.json', 'utf8'))), c = lista(esc); informe.desactualizadas.push({ ficha: `${sub} → ${mini}`, faltan: a.filter(x => !c.includes(x)), sobran: c.filter(x => !a.includes(x)) }); }
}
await b.close();
console.log(JSON.stringify(informe, null, 2));
process.exit(informe.desactualizadas.length ? 1 : 0);
