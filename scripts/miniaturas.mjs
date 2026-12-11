// Comprueba si las miniaturas 3D (public/img/t3d/*.json) siguen coincidiendo con el modelo actual de cada ficha.
// Con --estricto detecta también cambios de geometría (si son intencionados: --regenerar=<sub> actualiza el JSON y la imagen).
// Uso:  npm run build && npx vite preview --port 4173 &   y luego:  node scripts/miniaturas.mjs [--url http://localhost:4173/]
// Para cada JSON: abre la ficha de su miniatura, pulsa «Ver 3D», lee window.__escena3d y compara la estructura
// (multiconjunto de «k»+«nombre» de las piezas). Informa de las desactualizadas y de las que requieren datos.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const url = (process.argv.find(a => a.startsWith('--url=')) ?? '--url=http://localhost:4173/').slice(6);
const regen = (process.argv.find(a => a.startsWith('--regenerar=')) ?? '').slice(12).split(',').filter(Boolean); // p. ej. --regenerar=rejExt,rejSum (o =todas-desactualizadas)
const estricto = process.argv.includes('--estricto'); // además de los nombres, compara la geometría completa (posiciones, medidas, ejes) redondeada a 0,01 mm
const redondea = v => JSON.stringify(v, (_, x) => (typeof x === 'number' ? Math.round(x * 100) / 100 : x));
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
const informe = { ok: [], desactualizadas: [], sinDatos: [], sinEscena: [], geometriaCambiada: [] };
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
  const quiere = regen.includes(sub) || regen.includes(mini) || (regen.includes('todas-desactualizadas') && firma(esc) !== esperado);
  if (quiere && esc) {
    await pg.waitForTimeout(500); const png = dir + mini + '.png';
    await pg.locator('canvas').first().screenshot({ path: png });
    // fondo → blanco, recorte al contenido y 420 px de ancho (como las miniaturas existentes)
    const r = spawnSync('python3', ['-c', `
import sys
from PIL import Image, ImageChops
im=Image.open(sys.argv[1]).convert('RGB'); bg=Image.new('RGB',im.size,(0xee,0xf1,0xf4))
d=ImageChops.difference(im,bg).convert('L').point(lambda v:255 if v>14 else 0); bb=d.getbbox()
px=im.load(); dp=d.load()
for y in range(im.size[1]):
  for x in range(im.size[0]):
    if dp[x,y]==0: px[x,y]=(255,255,255)
if bb:
  m=12; im=im.crop((max(0,bb[0]-m),max(0,bb[1]-m),min(im.size[0],bb[2]+m),min(im.size[1],bb[3]+m)))
im=im.resize((420,max(1,round(im.size[1]*420/im.size[0]))),Image.LANCZOS); im.save(sys.argv[1])`, png]);
    if (r.status === 0) { writeFileSync(dir + mini + '.json', JSON.stringify(esc)); informe.regeneradas = [...(informe.regeneradas ?? []), mini]; } else informe.errores = [...(informe.errores ?? []), `${mini}: ${r.stderr}`];
  }
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  if (!esc) { informe.sinDatos.push(sub); continue; }
  if (firma(esc) === esperado) { if (estricto && redondea(esc) !== redondea(JSON.parse(readFileSync(dir + mini + '.json', 'utf8')))) informe.geometriaCambiada.push(`${sub} → ${mini}`); else informe.ok.push(`${sub} → ${mini}`); }
  else { const a = lista(JSON.parse(readFileSync(dir + mini + '.json', 'utf8'))), c = lista(esc); informe.desactualizadas.push({ ficha: `${sub} → ${mini}`, faltan: a.filter(x => !c.includes(x)), sobran: c.filter(x => !a.includes(x)) }); }
}
await b.close();
console.log(JSON.stringify(informe, null, 2));
process.exit(informe.desactualizadas.length || informe.geometriaCambiada.length ? 1 : 0);
