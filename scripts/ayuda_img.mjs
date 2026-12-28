// Genera las capturas de la ayuda del visor 3D en public/ayuda/ (node scripts/ayuda_img.mjs; necesita `npm run build`).
// Con LANG_IMG=gl|en|pt|ko las deja en public/ayuda/<idioma>/ con la interfaz traducida (el idioma se cambia sólo al capturar).
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import fs from 'node:fs';
const LANG = process.env.LANG_IMG || 'es', BASE = 'http://localhost:4173/', OUT = 'public/ayuda/' + (LANG === 'es' ? '' : LANG + '/');
fs.mkdirSync(OUT, { recursive: true });
const vivo = async () => { try { return (await fetch(BASE)).ok; } catch { return false; } };
let srv = null; if (!(await vivo())) { srv = spawn('npx', ['vite', 'preview', '--port', '4173'], { stdio: 'ignore' }); for (let i = 0; i < 40 && !(await vivo()); i++) await new Promise(r => setTimeout(r, 500)); }
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const esp = ms => new Promise(r => setTimeout(r, ms));
let parcheado = false;
/** Cambia la interfaz al idioma pedido sólo durante la captura y la devuelve al español (los selectores del script son en español). */
const parchear = pagina => { if (parcheado || LANG === 'es') return; parcheado = true;
  const envolver = (proto, pg) => { const orig = proto.screenshot; proto.screenshot = async function (...a) { const p = pg(this); await p.evaluate(l => window.__lang?.getState().setLang(l), LANG); await esp(700); try { return await orig.apply(this, a); } finally { await p.evaluate(() => window.__lang?.getState().setLang('es')); await esp(900); } }; };
  envolver(Object.getPrototypeOf(pagina), x => x); envolver(Object.getPrototypeOf(pagina.locator('body')), x => x.page()); };
const OBST = [
  { id: 'o1', tipo: 'estructura', nombre: 'Mamparo', forma: 'caja', a: [4600, -2500, -1500], b: [4620, 3500, 2500], atravesable: true },
  { id: 'o2', tipo: 'tuberia', nombre: 'Tubería', forma: 'cilindro', a: [3300, -800, 400], b: [3300, 2200, 400], d: 300, ais: 30, atravesable: false },
  { id: 'o3', tipo: 'equipo', nombre: 'Equipo', forma: 'caja', a: [5600, 600, -600], b: [6600, 1600, 600], atravesable: false },
];
try {
  const ctx = await b.newContext({ viewport: { width: 1500, height: 900 } }), pg = await ctx.newPage(); parchear(pg);
  await pg.goto(BASE); await esp(800);
  await pg.evaluate(o => { localStorage.clear(); localStorage.setItem('hvac.d3.obstaculos', JSON.stringify(o)); window.__nav.getState().setModule('D3'); }, OBST); await pg.reload(); await esp(800);
  await pg.evaluate(() => window.__nav.getState().setModule('D3'));
  await pg.getByRole('button', { name: '+ Principal', exact: true }).click(); await pg.getByTestId('d3-long').fill('3000'); await pg.getByTestId('d3-ok').dispatchEvent('click'); await esp(500);
  await pg.evaluate(() => { const s = window.__store.getState(), r = s.project.ducts3d[0]; s.update('ducts3d', r.uid, { forma: 'Rectangular', fAncho: 400, fAlto: 300, fDiam: null, eDiam: null, linea: 'IMP-1' }); });
  await esp(300);
  await pg.screenshot({ path: OUT + 'tabla_apartado3.png' });
  await pg.getByText(/^Columnas/).click(); await pg.getByLabel('Inserción X (mm)').check(); await pg.getByLabel('Orientación (vector)').check(); await esp(300);
  await pg.screenshot({ path: OUT + 'tabla_columnas.png' });
  await pg.getByText(/^Columnas/).click();
  const [v] = await Promise.all([ctx.waitForEvent('page'), pg.getByRole('button', { name: 'Vista 3D', exact: true }).click()]);
  await v.setViewportSize({ width: 1400, height: 850 }); await esp(1500);
  await v.screenshot({ path: OUT + 'visor_general.png' });

  const btn = n => v.getByRole('button', { name: n });
  const fl = async (id, nombre) => { try { await v.getByTestId(id).screenshot({ path: OUT + nombre + '.png', timeout: 4000 }); } catch (e) { console.log('sin ventana', id); } };
  const flt = async (texto, nombre, altoMax = 900) => { const l = v.locator('[data-testid^="ed3-"]:not([data-testid$="-barra"])').filter({ hasText: texto }).first(); try { const bb = await l.boundingBox({ timeout: 3000 }); if (!bb) throw 0; await v.screenshot({ path: OUT + nombre + '.png', clip: { x: bb.x, y: bb.y, width: bb.width, height: Math.min(bb.height, altoMax) } }); } catch { console.log('sin ventana', texto); } };
  const lienzo = async nombre => v.screenshot({ path: OUT + nombre + '.png', clip: { x: 0, y: 362, width: 1040, height: 640 } });
  const todo = async () => { await v.evaluate(() => { window.__d3Api?.vista?.('iso'); }); await esp(300); await btn(/^Mostrar todo/).dispatchEvent('click'); await esp(500); };
  const lejos = async (n = 6) => { await v.mouse.move(520, 680); for (let i = 0; i < n; i++) { await v.mouse.wheel(0, 400); await esp(120); } await esp(400); };
  await v.setViewportSize({ width: 1500, height: 1250 }); await esp(600);
  await todo();
  await v.screenshot({ path: OUT + 'visor_general.png', clip: { x: 0, y: 0, width: 1500, height: 1000 } });
  await v.screenshot({ path: OUT + 'barra_red.png', clip: { x: 0, y: 28, width: 680, height: 100 } });
  await v.screenshot({ path: OUT + 'barra_angulo.png', clip: { x: 0, y: 225, width: 760, height: 68 } });
  await btn(/^Vistas/).dispatchEvent('click'); await esp(300);
  await v.screenshot({ path: OUT + 'menu_vistas.png', clip: { x: 0, y: 225, width: 520, height: 130 } });
  await btn(/^Vistas/).dispatchEvent('click'); await esp(200);
  await v.screenshot({ path: OUT + 'viewcube.png', clip: { x: 1270, y: 372, width: 150, height: 120 } });
  await lejos(); await lienzo('escena_obstaculos');
  // componentes
  const hayPaleta = async () => (await v.getByTestId('ed3-paleta-fija').count()) + (await v.getByTestId('ed3-paleta').count()) > 0; // puede estar ya abierta (se recuerda en localStorage)
  const yaAbierta = await hayPaleta(); if (!yaAbierta) { await btn(/^Componentes/).dispatchEvent('click'); await esp(700); }
  await fl((await v.getByTestId('ed3-paleta-fija').count()) ? 'ed3-paleta-fija' : 'ed3-paleta', 'paleta'); if (!yaAbierta) { await btn(/^Componentes/).dispatchEvent('click'); await esp(300); }
  // editar tramo
  await btn(/^Editar tramo/).dispatchEvent('click'); await esp(700);
  await flt('Origen de la línea', 'editar_tramo');
  await v.keyboard.press('Escape'); await esp(300);
  // obstáculos
  await btn(/^Obstáculos/).dispatchEvent('click'); await esp(700);
  await flt('Obstáculos del trazado', 'obstaculos');
  await btn(/^Obstáculos/).dispatchEvent('click'); await esp(300);
  await btn(/^Dibujar obstáculos/).dispatchEvent('click'); await esp(700);
  await flt('Dibujar obstáculos', 'barra_obstaculos');
  await btn(/^Dibujar obstáculos/).dispatchEvent('click'); await esp(300);
  // trazado automático
  await v.keyboard.press('Shift+T'); await esp(600);
  await v.getByTestId('ruta-o-x').fill('3000'); await v.getByTestId('ruta-d-x').fill('7600'); await v.getByTestId('ruta-d-y').fill('2800'); await v.getByTestId('ruta-d-z').fill('500'); await v.getByTestId('ruta-d-z').blur(); await esp(300);
  await fl('ed3-ruta', 'ruta_formulario');
  await v.getByTestId('ruta-calc').dispatchEvent('click'); await esp(2500);
  await fl('ed3-ruta', 'ruta_alternativas'); await todo(); await lejos(); await lienzo('ruta_3d');
  console.log('alts', await v.locator('[data-testid^="ruta-alt-"]').count());
  // pasar por aquí
  const np = await v.locator('[data-testid^="ruta-pasar-"]').count(); console.log('pasar', np);
  await v.locator('[data-testid^="ruta-pasar-"]').nth(1).dispatchEvent('click'); await esp(2500);
  await fl('ed3-ruta', 'ruta_pasar_ventana'); await todo(); await lejos(); await lienzo('ruta_pasar_3d');
  // arrastrar un vértice contra la tubería
  const k = 1; const p = await v.evaluate(k => window.__d3RutaVx(k), k);
  if (p) { await v.mouse.move(p[0], p[1]); await v.mouse.down(); await v.mouse.move(p[0] - 30, p[1] - 20, { steps: 5 }); await v.mouse.move(p[0] - 70, p[1] - 45, { steps: 5 }); await lienzo('ruta_arrastre'); await v.mouse.up(); await esp(500); await fl('ed3-ruta', 'ruta_avisos'); await lienzo('ruta_editada_3d'); }
  await v.getByTestId('ruta-vx-reset').dispatchEvent('click').catch(() => {}); await esp(500);
  await btn(/^Dar por buena/).dispatchEvent('click'); await esp(1500);
  await todo(); await lienzo('ruta_creada');
  await v.screenshot({ path: OUT + 'ruta_creada_arbol.png', clip: { x: 0, y: 362, width: 420, height: 300 } });
  // spools
  await btn(/^Spools/).dispatchEvent('click'); await esp(800); await fl('ed3-spools', 'spools_ventana');
  await v.getByTestId('spl-color').check().catch(() => {}); await esp(500); await lienzo('spools_color');
  await v.getByTestId('spl-exportar').dispatchEvent('click').catch(() => {}); await esp(300); await fl('ed3-spools', 'spools_exportar');
  await btn(/^Spools/).dispatchEvent('click'); await esp(300);
  // otras ventanas
  await btn(/^Cálculo rápido/).dispatchEvent('click'); await esp(600); await fl('ed3-calc', 'calculo_rapido'); await btn(/^Cálculo rápido/).dispatchEvent('click'); await esp(200);
  await btn(/^Atajos/).dispatchEvent('click'); await esp(600); await fl('ed3-atajos', 'atajos'); await btn(/^Atajos/).dispatchEvent('click'); await esp(200);
  await btn(/^Historial/).dispatchEvent('click'); await esp(600); await fl('ed3-historial', 'historial'); await btn(/^Historial/).dispatchEvent('click'); await esp(200);
  await btn(/^Revisión/).dispatchEvent('click'); await esp(800); await flt('Revisión del modelo', 'revision'); await btn(/^Revisión/).dispatchEvent('click'); await esp(200);
  await btn(/^Avisos/).dispatchEvent('click'); await esp(600); await flt('Avisos (', 'avisos'); await btn(/^Avisos/).dispatchEvent('click'); await esp(200);
  console.log('ok base');
} finally { await b.close(); srv?.kill(); }
