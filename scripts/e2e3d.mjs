// Prueba de extremo a extremo del visor 3D (Playwright). Uso: npm run build && npm run e2e:3d
// Requiere Playwright instalado en local (npm i --no-save playwright); no está en package.json para no desincronizar package-lock.json (npm ci en GitHub Actions).
// Comprueba lo que NO debe romperse: spooleado (ventana de resultado), cambio de longitud de un componente (ventana «qué tramo cede») y giro sobre un punto.
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
const BASE = 'http://localhost:4173/';
const vivo = async () => { try { return (await fetch(BASE)).ok; } catch { return false; } };
let srv = null; if (!(await vivo())) { srv = spawn('npx', ['vite', 'preview', '--port', '4173'], { stdio: 'ignore' }); for (let i = 0; i < 40 && !(await vivo()); i++) await new Promise(r => setTimeout(r, 500)); }
const fallos = []; const ok = (c, m) => { console.log(c ? '  ✔' : '  ✗', m); if (!c) fallos.push(m); };
const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const ctx = await b.newContext({ viewport: { width: 1500, height: 900 } }), pg = await ctx.newPage(); pg.on('dialog', d => d.accept());
  await pg.goto(BASE); await pg.waitForTimeout(800);
  await pg.evaluate(() => { localStorage.clear(); window.__nav.getState().setModule('D3'); }); await pg.reload(); await pg.waitForTimeout(800);
  await pg.evaluate(() => window.__nav.getState().setModule('D3'));
  await pg.getByRole('button', { name: '+ Principal', exact: true }).click(); await pg.getByTestId('d3-long').fill('5000'); await pg.getByTestId('d3-ok').dispatchEvent('click');
  const [v] = await Promise.all([ctx.waitForEvent('page'), pg.getByRole('button', { name: 'Vista 3D', exact: true }).click()]);
  v.on('dialog', d => (d.type() === 'prompt' ? d.accept('B7') : d.accept())); v.on('pageerror', e => { fallos.push('error de página: ' + e.message); }); await v.setViewportSize({ width: 1400, height: 850 }); await v.waitForTimeout(1000);
  const red = () => pg.evaluate(() => { const st = window.__store.getState(), base = { id: 1, bloque: '', sistema: '', forma: 'Circular', eCaudal: 1, fDiam: 200, eDiam: 200, dir: '+X', x0: 0, y0: 0, z0: 0 };
    st.replaceRows('ducts3d', [{ ...base, uid: 'A', codigo: '1', longitud: 3000, padre: null, continuaDe: null }, { ...base, uid: 'C', codigo: '1C', longitud: 300, padre: null, continuaDe: 'A', x0: null, y0: null, z0: null, comp: { kind: 'damper', nombre: 'Compuerta', ficha: 'x' } }, { ...base, uid: 'B', codigo: '1D', longitud: 2000, padre: null, continuaDe: 'C', x0: null, y0: null, z0: null }]); st.setSelected('ducts3d', 'C'); });
  const L = () => pg.evaluate(() => JSON.stringify(window.__store.getState().project.ducts3d.map(r => [r.uid, r.longitud])));
  await red(); await v.waitForTimeout(1200);
  console.log('Longitud de componente');
  await v.locator('body').click({ position: { x: 5, y: 5 } }).catch(() => {}); await v.keyboard.press('Enter'); await v.waitForTimeout(500);
  const el = v.getByTestId('ed3-long'); await el.fill('500'); await el.press('Enter'); await v.waitForTimeout(600);
  ok(await v.getByTestId('cede-pop').count() === 1, 'con dos vecinos aparece la ventana «qué tramo cede»');
  await v.getByTestId('cede-sig').click(); await v.waitForTimeout(500); ok(await L() === '[["A",3000],["C",500],["B",1800]]', 'cede el siguiente: A 3000 · C 500 · B 1800');
  await el.fill('300'); await el.press('Enter'); await v.waitForTimeout(500); await v.getByTestId('cede-mitad').click(); await v.waitForTimeout(500); ok(await L() === '[["A",3100],["C",300],["B",1900]]', 'a partes iguales al volver a 300');
  await el.fill('900'); await el.press('Enter'); await v.waitForTimeout(500); await v.getByTestId('cede-cancel').click(); await v.waitForTimeout(400); ok(await L() === '[["A",3100],["C",300],["B",1900]]', 'cancelar no cambia nada');
  console.log('Giro sobre un punto');
  await pg.evaluate(() => window.__store.getState().setSelected('ducts3d', 'B')); await v.waitForTimeout(400);
  await v.getByTestId('tb3-girarPiv').dispatchEvent('click'); await v.waitForTimeout(500); ok(await v.getByTestId('gp-win').count() === 1, 'se abre la ventana de giro');
  await v.getByTestId('gp-ang').fill('90'); await v.getByTestId('gp-gira').click(); await v.waitForTimeout(500);
  const dirs = await pg.evaluate(() => JSON.stringify(window.__store.getState().project.ducts3d.map(r => [r.uid, r.dir]))); ok(dirs === '[["A","+X"],["C","+X"],["B","+Y"]]', 'B queda en +Y y sigue unido a su continuación');
  console.log('Interferencias');
  await pg.evaluate(() => { const st = window.__store.getState(), b = { id: 1, bloque: '', sistema: '', forma: 'Circular', eCaudal: 1, fDiam: 200, eDiam: 200, padre: null, continuaDe: null, x0: 0, z0: 0 };
    st.replaceRows('ducts3d', [{ ...b, uid: 'P', codigo: '1', dir: '+X', longitud: 3000, y0: 0 }, { ...b, uid: 'Q', codigo: '2', dir: '+Y', longitud: 2000, x0: 1500, y0: -1000 }]); }); await v.waitForTimeout(800);
  await v.getByTestId('tb3-interf').dispatchEvent('click'); await v.waitForTimeout(500); ok(await v.getByTestId('int-fila-0').count() === 1, 'detecta el cruce de dos ductos'); await v.getByTestId('int-fila-0').dispatchEvent('click'); await v.waitForTimeout(300);
  ok((await pg.evaluate(() => window.__store.getState().selected.ducts3d)) !== null, 'al pulsar la fila se selecciona un ducto implicado');
  console.log('Carga del .cpv de prueba (>100 ductos)');
  await v.getByTestId('tb3-cpv').dispatchEvent('click'); await v.waitForTimeout(400);
  await v.getByTestId('cpv-cargar').setInputFiles(new URL('../src/test/fixtures/prueba3d_100.cpv', import.meta.url).pathname); await v.waitForTimeout(2500);
  ok(await pg.evaluate(() => window.__store.getState().project.ducts3d.length) > 60, 'el .cpv carga la red completa'); await v.getByTestId('tb3-interf').dispatchEvent('click').catch(() => {}); await v.waitForTimeout(500);
  console.log('Nuevo · Cerrar · Guardar');
  await v.evaluate(() => { window.showSaveFilePicker = undefined; });
  const [dl] = await Promise.all([v.waitForEvent('download', { timeout: 15000 }), v.getByTestId('red-guardar').dispatchEvent('click')]);
  ok(/^HVAC_DUCTOS3D-.+-\d{12}\.json$/.test(dl.suggestedFilename()), 'Guardar usa HVAC_DUCTOS3D-BLOQUE-DDMMAAAAHHMM.json (' + dl.suggestedFilename() + ')');
  { await v.locator('body').click({ position: { x: 5, y: 5 }, force: true }).catch(() => {}); const [d2] = await Promise.all([v.waitForEvent('download', { timeout: 8000 }).catch(() => null), v.keyboard.press('Control+g')]); ok(!!d2, 'Ctrl+G guarda la red'); }
  await Promise.all([v.waitForEvent('download', { timeout: 15000 }).catch(() => null), v.getByTestId('red-cerrar').dispatchEvent('click')]); await v.waitForTimeout(700);
  ok(await pg.evaluate(() => window.__store.getState().project.ducts3d.length) === 0, 'Cerrar deja el árbol vacío (tras guardar)');
  await v.getByTestId('red-nuevo').dispatchEvent('click'); await v.waitForTimeout(500); ok(await v.evaluate(() => localStorage.getItem('hvac.d3.bloque')) === 'B7', 'Nuevo pide el bloque de la red');
  console.log('Zonas de mantenimiento y montaje');
  await pg.evaluate(() => { const st = window.__store.getState(); st.replaceRows('ducts3d', [{ id: 1, bloque: '', sistema: '', forma: 'Circular', eCaudal: 1, fDiam: 200, eDiam: 200, padre: null, continuaDe: null, uid: 'Z', codigo: '7', dir: '+X', longitud: 2000, x0: 0, y0: 0, z0: 0 }]); st.setSelected('ducts3d', 'Z'); }); await v.waitForTimeout(600);
  await v.getByTestId('tb3-barraObst').dispatchEvent('click'); await v.waitForTimeout(500); 
  const zonas = () => v.evaluate(() => JSON.parse(localStorage.getItem('hvac.d3.obstaculos') || '[]'));
  const nAntes = (await zonas()).length; await v.getByTestId('bo-z-crear').dispatchEvent('click'); await v.waitForTimeout(500); const z0 = (await zonas()).slice(-1); ok(z0.length === 1 && z0[0].tipo === 'mantenimiento' && z0[0].ancla?.uid === 'Z', 'crea una zona de mantenimiento alrededor del ducto seleccionado');
  await pg.evaluate(() => window.__store.getState().update('ducts3d', 'Z', { x0: 1000 })); await v.waitForTimeout(700); const z1 = (await zonas()).slice(-1); ok(z1[0] && Math.abs(z1[0].a[0] - z0[0].a[0] - 1000) < 1, 'la zona acompaña al ducto cuando se mueve');
  console.log('Spooleado');
  await pg.evaluate(() => { const st = window.__store.getState(); st.replaceRows('ducts3d', [{ id: 1, bloque: '', sistema: '', forma: 'Circular', eCaudal: 1, fDiam: 300, eDiam: 300, dir: '+X', x0: 0, y0: 0, z0: 0, uid: 'S', codigo: '9', linea: 'L9', longitud: 9000, padre: null, continuaDe: null }]); st.setSelected('ducts3d', 'S'); }); await v.waitForTimeout(800);
  await v.getByTestId('tb3-spools').dispatchEvent('click'); await v.waitForTimeout(600);
  await v.getByTestId('spl-auto').click(); await v.waitForTimeout(500); if (await v.getByTestId('spl-conf-ok').count()) await v.getByTestId('spl-conf-ok').click();
  await v.getByTestId('spl-pop').waitFor({ timeout: 40000 }).catch(() => {}); ok(await v.getByTestId('spl-pop').count() === 1, 'el spooleado siempre muestra una ventana con el resultado');
  await v.getByTestId('spl-pop-ok').click().catch(() => {});
} catch (e) { fallos.push('excepción: ' + e.message.split('\n')[0]); console.log('  ✗ excepción:', e.message.split('\n')[0]); }
await b.close(); srv?.kill();
console.log(fallos.length ? `\n${fallos.length} fallo(s)` : '\nTodo correcto'); process.exit(fallos.length ? 1 : 0);
