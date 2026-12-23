// Simulación de estrés del visor 3D: redes de más de 30 tramos de todo tipo (circular, espiro, rectangular, oval, aislados, componentes, codos, derivaciones…),
// y comprobación de que ninguna operación ni exportación lanza excepciones y de que se cumplen los invariantes geométricos y de spools.
import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d, validar, raizDe } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { calcularSpools, calcularSpoolsLim, spoolConCodoEspiro } from '../engine/spools3d';
import { bomSpools, colisiones3d, auditar3d, redParaInv3d } from '../ui/informes3d';
import { comprobacionesExtra, planAlinear, planDistribuir, planGiroLibre, anguloEntre, distanciaMin } from '../engine/edicion3d';
import { planLongComp, integridad3d } from '../engine/longComp3d';
import { planGiro } from '../engine/giroPivote3d';
import { aIfc, aStep } from '../io/stepIfc';
import { dxfSpools, segmentosIso } from '../io/exportaSpools';
import { normalizarDuctos, descendientes } from '../engine/ducts';
import { geoCodo, geoReductor, geoDeriv, geoPantalon, geoTuboUnit, dimsT } from '../ui/geo3d';
import { itemGenerico } from '../ui/fichas3d';
import type { DuctRow } from '../engine/types';
import type { Dir3 } from '../engine/types';

const C = 'ducts3d' as const, S = () => useStore.getState(), F = () => S().project.ducts3d as DuctRow[];
let sem = 12345; const rnd = () => { sem = (Math.imul(sem, 1103515245) + 12345) & 0x7fffffff; return sem / 0x7fffffff; }, pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const fallos: string[] = [], avisos: string[] = [];
const intenta = <T,>(nombre: string, f: () => T): T | undefined => { try { return f(); } catch (e) { fallos.push(`${nombre}: ${(e as Error).stack?.split('\n').slice(0, 3).join(' / ')}`); return undefined; } };
const DIRS: Dir3[] = ['+X', '-X', '+Y', '-Y', '+Z', '-Z'];
const FORMAS: Partial<DuctRow>[] = [
  { forma: 'Circular', fDiam: 250, eDiam: 250 }, { forma: 'Circular-espiro', fDiam: 200, eDiam: 200 }, { forma: 'Circular-espiro', fDiam: 315, eDiam: 315, aislado: true },
  { forma: 'Rectangular', fAncho: 400, fAlto: 250, eAncho: 400, eAlto: 250 }, { forma: 'Rectangular', fAncho: 800, fAlto: 300, eAncho: 800, eAlto: 300 }, { forma: 'Oval', fAncho: 500, fAlto: 200, eAncho: 500, eAlto: 200 },
  { forma: 'Circular-espiro', fDiam: 125, eDiam: 125 }, { forma: 'Rectangular', fAncho: 300, fAlto: 300, eAncho: 300, eAlto: 300 },
];
function raiz(i: number, patch: Partial<DuctRow>) {
  const ops = crearOps(C, () => {}); ops.crear(null, { linea: `L${i}`, codigo: String(i + 1), dir: pick(DIRS), longitud: 1500 + Math.floor(rnd() * 3000), x0: i * 2500, y0: (i % 4) * 1800, z0: (i % 3) * 700, eCaudal: 800 + Math.floor(rnd() * 3000), aire: pick(['impulsion', 'retorno', 'extraccion'] as never[]), ...patch } as Partial<DuctRow>);
  return S().selected[C]!;
}
function construye() {
  S().replaceRows(C, []); const ops = crearOps(C, () => {}), logs: string[] = [];
  for (let i = 0; i < 12; i++) {
    const r0 = raiz(i, pick(FORMAS)); let cur = r0;
    for (let k = 0; k < 4; k++) {
      const op = pick(['cont', 'codo', 'codo45', 'ramal', 'der90', 'der45', 'partir', 'brida', 'damper', 'junta', 'tapon', 'trans', 'pantalon', 'ruta', 'punto']);
      const r = F().find(x => x.uid === cur); if (!r) break;
      const res = intenta(`${op}@${i}.${k}`, () => {
        switch (op) {
          case 'cont': { ops.continuacion(r); return null; }
          case 'codo': return ops.codo(cur, 90, pick(DIRS));
          case 'codo45': return ops.codo(cur, 45, pick(DIRS));
          case 'ramal': { ops.ramal(r, `R${i}${k}`, 300); return null; }
          case 'der90': return ops.derivar(cur, '90', pick(DIRS));
          case 'der45': return ops.derivar(cur, '45', pick(DIRS));
          case 'partir': return ops.partir(cur, 400 + Math.floor(rnd() * 600));
          case 'brida': return ops.brida(cur, null, true);
          case 'damper': return ops.insertarCompHueco(cur, { ...itemGenerico({ sub: 'dmpReg', titulo: 'Damper', num: '', top: 'dampers', hijos: [], col: null }, 300), kind: 'damper' });
          case 'junta': return ops.insertarCompHueco(cur, { ...itemGenerico({ sub: 'jnFlex', titulo: 'Junta', num: '', top: 'juntas', hijos: [], col: null }, 150), kind: 'junta' });
          case 'tapon': return ops.insertarComp(cur, { ...itemGenerico({ sub: 'taponM', titulo: 'Tapón', num: '', top: 'tapones', hijos: [], col: null }, 100), kind: 'tapon', cierra: true });
          case 'trans': return ops.medidasRama(cur, { d: 200, a: 300, h: 200 });
          case 'pantalon': return ops.pantalon(cur, 30);
          case 'ruta': return ops.ruta(cur, [{ v: [0, 1, 0], len: 800 }, { v: [0, 0, 1], len: 600 }, { v: [1, 0, 0], len: 900 }]);
          case 'punto': return ops.punto(cur, { cat: 'pen', sub: 'pT1', nombre: 'Penetración', d: 300, e1: null } as never);
        }
      });
      if (typeof res === 'string') logs.push(`${op}@${i}.${k}: ${res}`);
      const sel = S().selected[C]; if (sel && F().some(x => x.uid === sel)) cur = sel;
    }
  }
  return logs;
}
describe('simulación de estrés 3D', () => {
  for (const semilla of [12345, 7, 99, 2024, 31337, 555, 8080, 42, 1, 777, 1234567, 90210]) it(`semilla ${semilla}: construye >30 tramos y pasa todo el análisis sin excepciones`, () => {
    sem = semilla; fallos.length = 0; avisos.length = 0; const logs = construye(); const D = F();  console.log('FILAS', D.length, 'RECHAZOS', logs.length); logs.forEach(l => avisos.push(l));
    expect(D.length).toBeGreaterThan(30);
    const lay = intenta('layout', () => layout3d(D))!; expect(lay).toBeTruthy();
    // 1. geometría finita
    for (const t of lay.values()) { const v = [...t.p0, ...t.p1, t.long, t.d, t.a, t.h]; if (v.some(x => !Number.isFinite(x))) fallos.push(`NaN en tramo ${t.uid}: ${JSON.stringify(t)}`); if (t.long <= 0) fallos.push(`longitud ≤ 0 en ${t.uid}: ${t.long}`); }
    // 2. jerarquía sin ciclos ni huérfanos
    const uids = new Set(D.map(r => r.uid)); for (const r of D) { for (const k of ['padre', 'continuaDe'] as const) if (r[k] && !uids.has(r[k]!)) fallos.push(`huérfano ${r.uid}.${k}=${r[k]}`); intenta('raizDe', () => { if (!raizDe(D, r.uid)) fallos.push(`sin raíz ${r.uid}`); }); }
    // 3. empalme: cada continuación empieza donde acaba su origen
    for (const r of D) if (r.continuaDe) { const a = lay.get(r.continuaDe), b = lay.get(r.uid); if (a && b && Math.hypot(a.p1[0] - b.p0[0], a.p1[1] - b.p0[1], a.p1[2] - b.p0[2]) > 1) fallos.push(`continuación desplazada ${r.uid}: ${JSON.stringify(a.p1)} vs ${JSON.stringify(b.p0)}`); }
    // 4. piezas y codos
    const pz = intenta('piezas3d', () => piezas3d([...lay.values()]));
    const buenaGeo = (nombre: string, f: () => { getAttribute: (n: string) => { array: ArrayLike<number> } }) => intenta(nombre, () => { const g = f(), a = g.getAttribute('position').array; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) { fallos.push(`${nombre}: vértice no finito`); break; } if (a.length < 9) fallos.push(`${nombre}: geometría vacía`); });
    for (const c of pz?.codos ?? []) buenaGeo('geoCodo', () => geoCodo(c, 24) as never);
    for (const c of pz?.reductores ?? []) buenaGeo('geoReductor', () => geoReductor(c, 24) as never);
    for (const c of pz?.derivs ?? []) buenaGeo('geoDeriv', () => geoDeriv(c) as never);
    for (const c of pz?.pantalones ?? []) buenaGeo('geoPantalon', () => geoPantalon(c) as never);
    for (const t of lay.values()) { const { w, h } = dimsT(t); buenaGeo('geoTubo', () => geoTuboUnit(t.forma === 'circ' ? 'circ' : (t.forma as never), w, h, 1, 24) as never); }
    // un tramo no puede quedar con longitud recortada ≤ 0 tras los empalmes
    for (const [u, [a, b]] of pz?.trim ?? []) { const t = lay.get(u); if (t && t.long - a - b <= 0) fallos.push(`tramo ${u} sin longitud tras recortes (${t.long} − ${a} − ${b})`); }
    intenta('validar', () => validar(D, lay)); intenta('extra', () => comprobacionesExtra(D, lay)); intenta('colisiones', () => colisiones3d(D, lay, 25)); intenta('auditar', () => auditar3d(D));
    // 5. spools: cada tramo de ducto en un único spool
    for (const lim of [null, { maxL: 3000, maxP: 0 }, { maxL: 0, maxP: 80 }, { maxL: 1200, maxP: 40 }]) {
      const res = intenta(`spools ${JSON.stringify(lim)}`, () => calcularSpoolsLim(D, lay, lim))!; if (!res) continue;
      const cuenta = new Map<string, number>(); for (const s of res.spools) for (const u of s.uids) cuenta.set(u.split('#')[0], (cuenta.get(u.split('#')[0]) ?? 0) + 1);
      for (const [u, n] of cuenta) if (n > 1 && !lim) fallos.push(`tramo ${u} en ${n} spools`);
      const sinSpool = D.filter(r => lay.has(r.uid) && !r.comp && !r.inactivo && !cuenta.has(r.uid)); if (sinSpool.length) fallos.push(`tramos sin spool (${JSON.stringify(lim)}): ${sinSpool.map(r => r.codigo).join(',')}`);
      intenta('bom', () => bomSpools(D, lay, res)); intenta('iso', () => segmentosIso(D, lay, res)); intenta('dxf', () => { const x = dxfSpools(D, lay, res); if (/NaN|undefined/.test(x)) fallos.push('dxf con NaN/undefined'); });
    }
    intenta('spools base', () => calcularSpools(D, lay));
    // 6. exportaciones
    intenta('ifc', () => { const t = aIfc(D, lay, 'X').replace(/'[0-9A-Za-z_$]{22}'/g, "''"); if (/NaN|undefined/.test(t)) fallos.push('IFC con NaN/undefined'); }); intenta('step', () => { const t = aStep(D, lay, 'X').replace(/'[0-9A-Za-z_$]{22}'/g, "''"); if (/NaN|undefined/.test(t)) fallos.push('STEP con NaN/undefined'); }); intenta('inv3d', () => redParaInv3d(D, lay, calcularSpoolsLim(D, lay, null)));
    // 7. serialización y normalización idempotente
    intenta('json', () => { const b = JSON.parse(JSON.stringify(D)) as DuctRow[]; const n1 = normalizarDuctos(b), n2 = normalizarDuctos(n1); if (JSON.stringify(n1) !== JSON.stringify(n2)) fallos.push('normalizarDuctos no es idempotente'); });
    // 8. edición: alinear, distribuir, giro, ángulos, distancias
    const ids = D.filter(r => !r.comp).slice(0, 6).map(r => r.uid);
    intenta('alinear', () => planAlinear(D, lay, ids, 'z', 'centro')); intenta('distribuir', () => planDistribuir(D, lay, ids, 'x')); intenta('giro', () => planGiroLibre(D, lay, raizDe(D, ids[0])!.uid, 'z', 33));
    intenta('ángulos', () => { const t = [...lay.values()]; for (let i = 0; i < t.length - 1; i++) { const g = anguloEntre(t[i], t[i + 1]), d = distanciaMin(t[i], t[i + 1]); if (!Number.isFinite(g.entre) || !Number.isFinite(d.libre)) fallos.push(`ángulo/distancia NaN ${t[i].uid}`); } });
    // 9. operaciones masivas sobre ramas
    const ops = crearOps(C, () => {});
    for (const r of D.filter(x => !x.padre && !x.continuaDe)) { intenta('convertirRama', () => ops.convertirRama(r.uid, pick(['Circular', 'Circular-espiro', 'Rectangular', 'Oval'] as const))); intenta('aislarRama', () => ops.aislarRama(r.uid, 'ext', 'frio')); intenta('copiarRama', () => ops.copiarRama(r.uid, { dy: 5000 })); }
    const D2 = F(); const lay2 = intenta('layout2', () => layout3d(D2))!; for (const t of lay2?.values() ?? []) if ([...t.p0, ...t.p1].some(x => !Number.isFinite(x))) fallos.push(`NaN tras operaciones masivas ${t.uid}`);
    intenta('spoolear', () => { const r = ops.spoolear({ maxL: 3000, maxP: 0 }); if (typeof r === 'string') avisos.push('spoolear: ' + r); });
    const lay3 = layout3d(F()); intenta('spools tras spoolear', () => { const res = calcularSpoolsLim(F(), lay3, { maxL: 3000, maxP: 0 }); for (const s of res.spools) if (s.largo > 3000 + 1 && !spoolConCodoEspiro(res, s)) fallos.push(`spool ${s.id} mide ${s.largo} > 3000 · ${s.uids.map(u => { const t = res.lay2.get(u), r = res.D2.find(x => x.uid === u); return `${r?.codigo}[${r?.comp?.kind ?? r?.forma}${t ? ' L' + Math.round(t.long) : ''}${r?.deriv ? ' der' + r.deriv : ''}${r?.elemento ? ' ' + r.elemento : ''}]`; }).join(' ')}`); });
    console.log('FALLOS', fallos.length); fallos.forEach(f => console.log('  ✗', f)); console.log('RECHAZOS (no son fallos)'); avisos.slice(0, 40).forEach(a => console.log('  ·', a));
    expect(fallos).toEqual([]);
  }, 60000);
});

// Fuzz: 400 operaciones aleatorias seguidas sobre una red viva; tras cada una se comprueban los invariantes.
describe('fuzz de operaciones 3D', () => {
  for (const semilla of [3, 17, 101, 2025]) it(`semilla ${semilla}`, () => {
    sem = semilla; fallos.length = 0; S().replaceRows(C, []); const ops = crearOps(C, () => {}), malos: string[] = [];
    for (let i = 0; i < 5; i++) raiz(i, pick(FORMAS));
    const yaCorto = new Set<string>(), cortos = new Set<string>(), invariantes = (tras: string) => {
      const D = F(), uids = new Set(D.map(r => r.uid)); if (uids.size !== D.length) malos.push(`${tras}: uid duplicado`);
      for (const r of D) { for (const k of ['padre', 'continuaDe'] as const) if (r[k] && !uids.has(r[k]!)) malos.push(`${tras}: huérfano ${r.codigo}.${k}`); if (r.padre && r.continuaDe === r.uid) malos.push(`${tras}: autoreferencia ${r.codigo}`); }
      let lay; try { lay = layout3d(D); } catch (e) { malos.push(`${tras}: layout lanza ${(e as Error).message}`); return; }
      for (const t of lay.values()) if ([...t.p0, ...t.p1, t.long].some(x => !Number.isFinite(x)) || t.long <= 0) malos.push(`${tras}: tramo ${t.uid} no válido (${t.long})`);
      for (const r of D) if (!r.comp && r.longitud != null && r.longitud > 0 && r.longitud < (r.forma === 'Circular-espiro' ? 80 : 100) && !r.deriv && !r.comp && !/^(Codo|Deriv|Ruta)/.test(r.elemento ?? '') && !cortos.has(`${r.uid}`) && !yaCorto.has(r.uid)) { yaCorto.add(r.uid); cortos.add(`${tras}: ${r.codigo} mide ${r.longitud} [${r.elemento ?? ''}${r.bridaFin ? ' bridaFin' : ''}${r.spoolAuto ? ' spoolAuto' : ''}]`); }
      for (const r of D) if (!r.comp && r.longitud != null && r.longitud <= 0) malos.push(`${tras}: ${r.codigo} con longitud ${r.longitud}`);
      for (const f of integridad3d(D)) if (!/mínimo|relación/.test(f.texto)) malos.push(`${tras}: ${f.texto}`);
      try { piezas3d([...lay.values()]); validar(D, lay); calcularSpoolsLim(D, lay, { maxL: 2500, maxP: 0 }); aIfc(D, lay); } catch (e) { malos.push(`${tras}: análisis lanza ${(e as Error).stack?.split('\n').slice(0, 2).join(' / ')}`); }
    };
    for (let n = 0; n < 400; n++) {
      const D = F(); if (!D.length) break; const r = pick(D), op = pick(['cont', 'codo', 'ramal', 'der', 'derEn', 'partir', 'brida', 'comp', 'sep', 'unir', 'dir', 'long', 'borrar', 'rama', 'medidas', 'convertir', 'aislar', 'copiar', 'spool', 'trif', 'bif', 'pant', 'unirTramos', 'toma', 'giro', 'longComp', 'spoolLinea', 'quitaSpool']);
      const nombre = `#${n} ${op}@${r.codigo}`;
      intenta(nombre, () => {
        switch (op) {
          case 'cont': return ops.continuacion(r);
          case 'codo': return ops.codo(r.uid, pick([15, 30, 45, 60, 90]), pick(DIRS));
          case 'ramal': return ops.ramal(r, 'X', 200);
          case 'der': return ops.derivar(r.uid, pick(['45', '90', 'cono'] as const), pick(DIRS));
          case 'derEn': return ops.derivarEn(r.uid, 200 + Math.floor(rnd() * 800), pick(['45', '90'] as const), pick(DIRS));
          case 'partir': return ops.partir(r.uid, Math.floor(rnd() * 2000));
          case 'brida': return ops.brida(r.uid, null, rnd() < 0.5);
          case 'comp': return ops.insertarCompHueco(r.uid, { ...itemGenerico({ sub: 'x', titulo: 'C', num: '', top: 'dampers', hijos: [], col: null }, 100 + Math.floor(rnd() * 600)), kind: pick(['damper', 'valvula', 'junta', 'acoplamiento'] as const) });
          case 'sep': return ops.separar(r.uid);
          case 'unir': return ops.unir(r.uid);
          case 'unirTramos': return ops.unirDuctos(r.uid, pick(D).uid);
          case 'dir': S().update(C, r.uid, { dir: pick(DIRS), dirV: null }); return null;
          case 'long': S().update(C, r.uid, { longitud: pick([100, 250, 3000, 12000]) }); return null;
          case 'borrar': for (const u of [r.uid, ...descendientes(D, r.uid)]) S().remove(C, u); return null;
          case 'rama': return ops.trifurcar ? (ops.trifurcar(r), null) : null;
          case 'medidas': return ops.medidasRama(r.uid, { d: pick([100, 125, 160, 250, 400]), a: pick([200, 400, 800]), h: pick([150, 300]) });
          case 'convertir': return String(ops.convertirRama(r.uid, pick(['Circular', 'Circular-espiro', 'Rectangular', 'Oval'] as const)));
          case 'aislar': return String(ops.aislarRama(r.uid, pick(['int', 'ext', null] as const), pick(['frio', 'calor'] as const)));
          case 'copiar': return ops.copiarRama(r.uid, { dx: 0, dy: 4000, dz: 0 });
          case 'spool': return typeof ops.spoolear({ maxL: pick([1500, 3000]), maxP: 0 }) === 'string' ? 'spool' : null;
          case 'trif': return (ops.trifurcar(r), null);
          case 'bif': return (ops.bifurcar(r), null);
          case 'pant': return ops.pantalon(r.uid, 30);
          case 'toma': { if (r.comp || r.forma !== 'Rectangular') return null; const hij = ops.ramal(r, 'T', 300); void hij; const nr = S().selected[C]; if (nr) S().update(C, nr, { toma: { d: 200 + Math.floor(rnd() * 800), cara: pick(['+Y', '-Y', '+Z', '-Z'] as const), ang: pick([30, 45, 60, 90] as const), hacia: pick([1, -1] as const) } } as never); return null; }
          case 'giro': { const raiz = D.find(x => !x.padre && !x.continuaDe); if (!raiz) return null; const lay0 = layout3d(D), t = lay0.get(r.uid); if (!t) return null; const pl = planGiro(D, r.uid, pick([t.p0, t.p1]) as never, pick([[0, 0, 1], [1, 0, 0], [0, 1, 0]]) as never, pick([15, 45, 90, -90]), true); if (pl.error) return pl.error; S().patchMany(C, pl.parches as never); return null; }
          case 'longComp': { const c = D.find(x => x.comp); if (!c) return null; const pl = planLongComp(D, c.uid, 100 + Math.floor(rnd() * 600), pick([undefined, 'mitad', c.continuaDe ?? '']) || undefined); if (pl.elegir) return null; if (pl.error) return pl.error; for (const [u, l] of Object.entries(pl.nuevo)) S().update(C, u, { longitud: l }); return null; }
          case 'spoolLinea': return typeof ops.respoolLinea?.(r.uid, { maxL: pick([1500, 3000]), maxP: 0 }) === 'string' ? 'spoolL' : null;
          case 'quitaSpool': return (ops.quitaSpoolLinea(r.uid), null);
        }
      });
      if (n % 5 === 0) invariantes(nombre);
    }
    invariantes('final');
    expect(fallos.concat(malos)).toEqual([]);
  }, 90000);
});

describe('datos basura', () => {
  it('filas incompletas o absurdas no rompen layout, spools ni exportaciones', () => {
    fallos.length = 0; const base = { uid: '', codigo: '', linea: '' } as Partial<DuctRow>;
    const malas: Partial<DuctRow>[] = [
      { dir: '+X' }, { dir: '+X', longitud: 0 }, { dir: '+X', longitud: -500 }, { dir: '+X', longitud: 1e7 }, { dir: '+X', longitud: NaN as never }, { dir: '+X', longitud: '2000' as never },
      { dir: '+X', longitud: 1000, forma: 'Rectangular', fAncho: 5000, fAlto: 10 }, { dir: '+X', longitud: 1000, forma: 'Rectangular', fAncho: null as never, fAlto: null as never }, { dir: '+X', longitud: 1000, forma: 'Circular', fDiam: 0 },
      { dir: '+X', longitud: 1000, forma: 'Circular', fDiam: -50 }, { dir: '+X', longitud: 1000, forma: 'Oval', fAncho: 100, fAlto: 100 }, { dir: '+X', longitud: 1000, forma: 'Circular-espiro', fDiam: 77, aislado: true },
      { dir: '+Q' as never, longitud: 1000 }, { dir: undefined as never, longitud: 1000 }, { dir: '+X', longitud: 1000, dirV: [0, 0, 0] }, { dir: '+X', longitud: 1000, dirV: [NaN, 1, 0] as never }, { dir: '+X', longitud: 1000, x0: NaN as never },
      { dir: '+Z', longitud: 1000, comp: { kind: 'damper', nombre: '', ficha: '' } }, { dir: '+X', longitud: 1000, comp: { kind: 'zzz' as never, nombre: 'x', ficha: '' } },
    ];
    const D = malas.map((m, i) => ({ ...base, uid: `m${i}`, id: i, codigo: String(i + 1), linea: `L${i}`, x0: i * 100, ...m } as DuctRow));
    const lay = intenta('layout basura', () => layout3d(D))!; expect(lay).toBeTruthy();
    intenta('validar', () => validar(D, lay)); intenta('piezas', () => piezas3d([...lay.values()])); intenta('spools', () => { const r = calcularSpoolsLim(D, lay, { maxL: 2000, maxP: 50 }); bomSpools(D, lay, r); dxfSpools(D, lay, r); segmentosIso(D, lay, r); });
    intenta('ifc', () => aIfc(D, lay)); intenta('step', () => aStep(D, lay)); intenta('norm', () => normalizarDuctos(JSON.parse(JSON.stringify(D)))); intenta('auditar', () => auditar3d(D)); intenta('extra', () => comprobacionesExtra(D, lay)); intenta('colisiones', () => colisiones3d(D, lay, 10));
    expect(fallos).toEqual([]);
  });
});
