// Capturas de la sección 15 de la ayuda (rejilla, Te, cruz, spool de espirotubo): node scripts/ayuda_montaje.mjs [LANG_IMG=gl|en|pt|ko] (necesita `npm run build`).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { chromium } from 'playwright';
const LANG = process.env.LANG_IMG || 'es', BASE = 'http://localhost:4173/', OUT = 'public/ayuda/' + (LANG === 'es' ? '' : LANG + '/');
fs.mkdirSync(OUT, { recursive: true });
const vivo = async () => { try { return (await fetch(BASE)).ok; } catch { return false; } };
let srv = null; if (!(await vivo())) { srv = spawn('npx', ['vite', 'preview', '--port', '4173'], { stdio: 'ignore' }); for (let i = 0; i < 40 && !(await vivo()); i++) await new Promise(r => setTimeout(r, 500)); }
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const esp = ms => new Promise(r => setTimeout(r, ms));
const R = o => ({ forma: 'Rectangular', ...o });
const rej = { L: 250, H: 150, aletas: 'H', doble: false, acero: true, comp: false, marco: false, des: '21-SH 250x150' };
const ESC = {
  rejilla: { rows: [R({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 700, x0: 0, y0: 0, z0: 0, fAncho: 245, fAlto: 145, eAncho: 245, eAlto: 145 }),
    R({ uid: 'b', id: 2, codigo: '1B', continuaDe: 'a', longitud: 33, fAncho: 245, fAlto: 145, eAncho: 245, eAlto: 145, comp: { kind: 'terminal', nombre: rej.des, ficha: 'Rejillas de impulsión', sub: 'rejImp', rej } })] },
  te: { sel: 'a', op: /^Bifurcación/, rows: [R({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 2000, x0: 0, y0: 0, z0: 0, fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 })] },
  cruz: { rows: [R({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0, fAncho: 600, fAlto: 300, eAncho: 600, eAlto: 300 }), R({ uid: 'c', id: 2, codigo: '1A', continuaDe: 'a', longitud: 1000, fAncho: 600, fAlto: 300, eAncho: 600, eAlto: 300 }),
    R({ uid: 'p', id: 3, codigo: '2A', padre: 'a', dir: '+Y', longitud: 1000, fAncho: 200, fAlto: 300, eAncho: 200, eAlto: 300, derivTipo: 'cruce' }), R({ uid: 'q', id: 4, codigo: '2B', padre: 'a', dir: '-Y', longitud: 1000, fAncho: 200, fAlto: 300, eAncho: 200, eAlto: 300, derivTipo: 'cruce' })] },
  spool: { spool: true, rows: [{ forma: 'Circular-espiro', fDiam: 300, eDiam: 300, uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0 }, { forma: 'Circular-espiro', fDiam: 300, eDiam: 300, uid: 'b', id: 2, codigo: '1B', continuaDe: 'a', dir: '+Y', longitud: 2600 }, { forma: 'Circular-espiro', fDiam: 300, eDiam: 300, uid: 'c', id: 3, codigo: '1BC', continuaDe: 'b', dir: '+X', longitud: 1500 }] },
};
const nombres = { rejilla: 'montaje_rejilla', te: 'montaje_te', cruz: 'montaje_cruz', spool: 'montaje_spool_espiro' };
// En otro idioma, la interfaz se traduce sólo durante la captura (los selectores del script son en español)
const captura = async (v, opts) => { if (LANG !== 'es') { await v.evaluate(l => window.__lang?.getState().setLang(l), LANG); await esp(800); } await v.screenshot(opts); };
try {
  for (const [k, sc] of Object.entries(ESC)) {
    const ctx = await b.newContext({ viewport: { width: 1500, height: 1250 } }), pg = await ctx.newPage();
    await pg.goto(BASE); await esp(800); await pg.evaluate(() => { localStorage.clear(); window.__nav.getState().setModule('D3'); }); await pg.reload(); await esp(800);
    await pg.evaluate(rows => { const s = window.__store.getState(); s.setProject({ ...s.project, ducts3d: rows }); window.__nav.getState().setModule('D3'); }, sc.rows); await esp(800);
    const [v] = await Promise.all([ctx.waitForEvent('page'), pg.getByRole('button', { name: 'Vista 3D', exact: true }).click()]);
    await v.setViewportSize({ width: 1500, height: 1250 }); await esp(2000);
    if (sc.sel) { await v.evaluate(u => window.__store.setState(s => ({ selected: { ...s.selected, ducts3d: u } })), sc.sel); await esp(300); }
    if (sc.op) { await v.getByRole('button', { name: sc.op }).dispatchEvent('click'); await esp(1200); }
    if (sc.spool) { await v.getByRole('button', { name: /^Spools/ }).dispatchEvent('click'); await esp(800); await v.getByTestId('spl-maxL')?.fill('2000').catch(() => {}); await esp(300); await v.getByRole('button', { name: /^Spoolear/ }).dispatchEvent('click').catch(() => {}); await esp(800); await v.getByTestId('spl-conf-ok').dispatchEvent('click').catch(() => {}); await esp(1500); await v.getByTestId('spl-pop').dispatchEvent('click').catch(() => {}); await esp(500); await v.keyboard.press('Escape'); await esp(300); await v.getByRole('button', { name: /^Spools/ }).dispatchEvent('click'); await esp(500); }
    await v.evaluate(() => { window.__d3Api?.vista?.('iso'); }); await esp(300); await v.getByRole('button', { name: /^Mostrar todo/ }).dispatchEvent('click').catch(() => {}); await esp(600);
    await captura(v, { path: OUT + nombres[k] + '.png', clip: k === 'spool' ? { x: 420, y: 362, width: 620, height: 640 } : { x: 0, y: 362, width: 1040, height: 640 } });
    await ctx.close();
  }
} finally { await b.close(); srv?.kill(); }
