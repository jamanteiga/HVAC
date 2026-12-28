// Prueba visual del visor 3D (Playwright). Uso: npm run build && npm run test:visual   (referencias nuevas: npm run test:visual -- --actualiza)
// Carga cada escena de scripts/visual3d/escenas.json (generada por src/test/escenasVisual.test.ts), captura el visor en iso y planta y compara con scripts/visual3d/ref/*.png.
// Las referencias dependen del renderizador: se generaron con chromium + swiftshader (sin GPU); en otro entorno conviene regenerarlas con --actualiza.
// Requiere Playwright local (npm i --no-save playwright); no está en package.json para no desincronizar package-lock.json.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { chromium } from 'playwright';
const BASE = 'http://localhost:4173/', DIR = new URL('./visual3d/', import.meta.url).pathname, REF = DIR + 'ref/', ACT = DIR + 'actual/';
const actualiza = process.argv.includes('--actualiza'), TOL_PX = 0.0015, TOL_CANAL = 40;   // fracción máxima de píxeles distintos y diferencia de canal para contarlo
const escenas = JSON.parse(readFileSync(DIR + 'escenas.json', 'utf8')), VISTAS = ['iso', 'planta'];
mkdirSync(REF, { recursive: true }); mkdirSync(ACT, { recursive: true });
const vivo = async () => { try { return (await fetch(BASE)).ok; } catch { return false; } };
let srv = null; if (!(await vivo())) { srv = spawn('npx', ['vite', 'preview', '--port', '4173'], { stdio: 'ignore' }); for (let i = 0; i < 40 && !(await vivo()); i++) await new Promise(r => setTimeout(r, 500)); }
const fallos = [], b = await chromium.launch({ ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const ctx = await b.newContext({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 1 }), pg = await ctx.newPage(); pg.on('dialog', d => d.accept());
  await pg.goto(BASE); await pg.waitForTimeout(800);
  await pg.evaluate(() => { localStorage.clear(); window.__nav.getState().setModule('D3'); }); await pg.reload(); await pg.waitForTimeout(800);
  await pg.evaluate(() => window.__nav.getState().setModule('D3'));
  await pg.getByRole('button', { name: '+ Principal', exact: true }).click(); await pg.getByTestId('d3-long').fill('5000'); await pg.getByTestId('d3-ok').dispatchEvent('click');
  const [v] = await Promise.all([ctx.waitForEvent('page'), pg.getByRole('button', { name: 'Vista 3D', exact: true }).click()]);
  v.on('dialog', d => d.accept()); v.on('pageerror', e => fallos.push('error de página: ' + e.message)); await v.setViewportSize({ width: 1200, height: 800 }); await v.waitForTimeout(1000);
  const cmp = async (a, r) => (await v.evaluate(async ([a, r, tol]) => {   // comparación en el navegador (sin dependencias de PNG)
    const img = s => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = 'data:image/png;base64,' + s; }), da = await img(a), dr = await img(r);
    if (da.width !== dr.width || da.height !== dr.height) return { dif: 1, tam: true };
    const px = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }, A = px(da), R = px(dr); let n = 0;
    for (let k = 0; k < A.length; k += 4) if (Math.abs(A[k] - R[k]) > tol || Math.abs(A[k + 1] - R[k + 1]) > tol || Math.abs(A[k + 2] - R[k + 2]) > tol) n++;
    return { dif: n / (A.length / 4) };
  }, [a, r, TOL_CANAL]));
  for (const e of escenas) {
    await pg.evaluate(f => { const st = window.__store.getState(); st.replaceRows('ducts3d', f); st.setSelected('ducts3d', null); }, e.filas); await v.waitForTimeout(600);
    for (const vista of e.vistas ?? VISTAS) {
      await v.getByTestId('tb3-vistas').dispatchEvent('click'); await v.waitForTimeout(150); await v.getByTitle({ iso: 'Vista isométrica', planta: 'Vista en planta', alzado: 'Vista de alzado', perfil: 'Vista de perfil' }[vista]).first().dispatchEvent('click'); await v.waitForTimeout(900);
      const png = await v.locator('canvas').first().screenshot({ animations: 'disabled' }), nom = `${e.nombre}.${vista}.png`; writeFileSync(ACT + nom, png);
      if (actualiza || !existsSync(REF + nom)) { writeFileSync(REF + nom, png); console.log('  ＋ referencia', nom); continue; }
      const r = await cmp(png.toString('base64'), readFileSync(REF + nom).toString('base64')), mal = r.tam || r.dif > TOL_PX;
      console.log(mal ? '  ✗' : '  ✔', nom, r.tam ? '(tamaño distinto)' : `${(r.dif * 100).toFixed(3)} % de píxeles distintos`); if (mal) fallos.push(nom);
    }
  }
} catch (err) { fallos.push('excepción: ' + err.message.split('\n')[0]); console.log('  ✗ excepción:', err.message.split('\n')[0]); }
await b.close(); srv?.kill();
console.log(fallos.length ? `\n${fallos.length} fallo(s). Capturas actuales en scripts/visual3d/actual/` : '\nTodo correcto'); process.exit(fallos.length ? 1 : 0);
