// Simulación grande: ≥100 ductos con ramales hasta el 5.º nivel y componentes de TODAS las fichas colocables (catálogo real por tipo y Ø).
import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d, validar, raizDe } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { calcularSpools, calcularSpoolsLim, pesoChapa, spoolConCodoEspiro } from '../engine/spools3d';
import { bomSpools, colisiones3d, auditar3d, redParaInv3d } from '../ui/informes3d';
import { comprobacionesExtra, anguloEntre, distanciaMin } from '../engine/edicion3d';
import { aIfc, aStep } from '../io/stepIfc';
import { dxfSpools, segmentosIso } from '../io/exportaSpools';
import { nivelesDuctos, descendientes, normalizarDuctos } from '../engine/ducts';
import { catalogoComp, motivoNoInsertar, diamDeFila } from '../engine/ductos3dComp';
import { arbolFichas, estadoFicha, itemsDeFicha, itemGenerico } from '../ui/fichas3d';
import type { NodoFicha } from '../ui/fichas3d';
import { tipoBaseDeFila } from '../engine/componentesLinea';
import { geoTramo } from '../engine/snap3d';
import { infoPieza } from '../engine/moverPieza3d';
import type { DuctRow, Dir3 } from '../engine/types';

const C = 'ducts3d' as const, S = () => useStore.getState(), F = () => S().project.ducts3d as DuctRow[];
let sem = 2026; const rnd = () => { sem = (Math.imul(sem, 1103515245) + 12345) & 0x7fffffff; return sem / 0x7fffffff; }, pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const fallos: string[] = [], rechazos = new Map<string, number>(), colocadas = new Map<string, number>();
const intenta = <T,>(n: string, f: () => T): T | undefined => { try { return f(); } catch (e) { fallos.push(`${n}: ${(e as Error).stack?.split('\n').slice(0, 3).join(' / ')}`); return undefined; } };
const DIRS: Dir3[] = ['+X', '-X', '+Y', '-Y', '+Z', '-Z'];
const FORMAS: Partial<DuctRow>[] = [
  { forma: 'Circular-espiro', fDiam: 315, eDiam: 315 }, { forma: 'Circular-espiro', fDiam: 200, eDiam: 200, aislado: true }, { forma: 'Rectangular', fAncho: 600, fAlto: 300, eAncho: 600, eAlto: 300 },
  { forma: 'Rectangular', fAncho: 1000, fAlto: 400, eAncho: 1000, eAlto: 400 }, { forma: 'Oval', fAncho: 500, fAlto: 250, eAncho: 500, eAlto: 250 }, { forma: 'Circular', fDiam: 400, eDiam: 400 },
];
const AIRES = ['impulsion', 'retorno', 'extraccion', 'aireExterior'] as never[];
/** Coloca una ficha en un tramo igual que el editor (colocaFicha): devuelve el motivo si se rechaza */
function coloca(ops: ReturnType<typeof crearOps>, uid: string, n: NodoFicha): string | null {
  const col = n.col; if (!col) return 'sin colocación'; const r = F().find(x => x.uid === uid)!, tipo = tipoBaseDeFila(r), cat = catalogoComp(r);
  const dn = diamDeFila(r), est = estadoFicha(n, tipo, dn, cat); if (!est.ok) return est.motivo ?? 'no compatible';
  if (col.t === 'punto') return ops.punto(uid, { cat: col.cat, sub: n.sub, nombre: n.titulo, d: 100, e1: null } as never);
  if (col.t === 'brida') return ops.brida(uid, n.sub, true);
  if (col.t === 'accion') { if (col.id === 'cont') { ops.continuacion(r); return null; } if (col.id === 'codo') return ops.codo(uid, col.ang ?? 90, pick(DIRS)); if (col.id === 'd45' || col.id === 'd90' || col.id === 'dcono') return ops.derivar(uid, col.id === 'd45' ? '45' : col.id === 'd90' ? '90' : 'cono', pick(DIRS)); return 'acción no simulada: ' + col.id; }
  const it = col.t === 'generica' ? itemGenerico(n, col.largo) : itemsDeFicha(col, cat)[0]; if (!it) return 'sin pieza en catálogo';
  const mot = motivoNoInsertar(F(), uid, it); if (mot) return mot; return ops.insertarCompHueco(uid, it);
}
describe('simulación 100 ductos · 5 niveles · todas las fichas', () => {
  it('construye, analiza, exporta y edita sin fallos', () => {
    sem = 2026; S().replaceRows(C, []); const ops = crearOps(C, () => {}), t0 = Date.now();
    // 1) 6 líneas principales, cada una con tramos encadenados
    const raices: string[] = [];
    for (let i = 0; i < 6; i++) {
      ops.crear(null, { linea: `P${i}`, codigo: String(i + 1), dir: '+X', longitud: 2800, x0: 0, y0: i * 3500, z0: (i % 3) * 600, eCaudal: 3000, aire: AIRES[i % 4], ...FORMAS[i] } as Partial<DuctRow>); raices.push(S().selected[C]!);
      let cur = raices[i]; for (let k = 0; k < 3; k++) { ops.continuacion(F().find(x => x.uid === cur)); cur = S().selected[C]!; S().update(C, cur, { longitud: 2000 + k * 400 }); }
    }
    // 2) ramales hasta nivel 5: cada tramo no-componente sin hijos genera un ramal con una derivación, de un nivel al siguiente
    for (let nivel = 2; nivel <= 5; nivel++) {
      const niv = nivelesDuctos(F()), candidatos = F().filter(r => !r.comp && niv.get(r.uid) === nivel - 1 && !F().some(h => h.padre === r.uid)).slice(0, nivel === 2 ? 24 : 14);
      for (const r of candidatos) { const m = intenta(`der n${nivel}`, () => ops.derivarEn(r.uid, 600, pick(['45', '90', 'cono'] as const), pick(DIRS))); if (typeof m === 'string') rechazos.set(m, (rechazos.get(m) ?? 0) + 1); }
      // alarga cada ramal con una continuación y un codo
      for (const r of F().filter(x => niv.get(x.uid) === undefined || true).filter(x => x.padre && !F().some(h => h.continuaDe === x.uid) && !x.comp).slice(0, 12)) { intenta('cont ramal', () => ops.continuacion(r)); }
    }
    // 2b) variedad de piezas: codos, reducciones, zapatos/T con radio, pantalones, bi/trifurcaciones, rutas, cambios de sección
    const rechaza = (n: string, m: unknown) => { if (typeof m === 'string') rechazos.set(`${n}: ${m}`, (rechazos.get(`${n}: ${m}`) ?? 0) + 1); };
    for (let i = 0; i < 40; i++) { const r = pick(F().filter(x => !x.comp)); rechaza('codo', intenta('codo', () => ops.codo(r.uid, pick([30, 45, 60, 90]), pick(DIRS)))); }
    for (let i = 0; i < 25; i++) { const r = pick(F().filter(x => !x.comp && !F().some(h => h.continuaDe === x.uid))); intenta('cont+reducc', () => { ops.continuacion(r); const n = S().selected[C]!; const base = F().find(x => x.uid === r.uid)!; if (base.forma === 'Rectangular') S().update(C, n, { fAncho: Math.round((base.fAncho ?? 600) * 0.7), fAlto: Math.round((base.fAlto ?? 300) * 0.7) }); else if (base.forma === 'Oval') S().update(C, n, { fAncho: Math.round((base.fAncho ?? 500) * 0.8) }); else S().update(C, n, { fDiam: Math.round((base.fDiam ?? 315) * 0.75) }); }); }
    for (let i = 0; i < 30; i++) { const r = pick(F().filter(x => !x.comp && x.forma === 'Rectangular')); if (r) rechaza('zapato/tRadio', intenta('zap', () => ops.derivarEn(r.uid, 500, '90', pick(DIRS), pick(['zapato', 'tRadio', 'cruce'] as const)))); }
    for (let i = 0; i < 8; i++) { const r = pick(F().filter(x => !x.comp && !F().some(h => h.padre === x.uid || h.continuaDe === x.uid))); rechaza('pantalon', intenta('pantalon', () => ops.pantalon(r.uid, pick([20, 30, 45])))); }
    for (let i = 0; i < 4; i++) { const r = pick(F().filter(x => !x.comp && !F().some(h => h.padre === x.uid || h.continuaDe === x.uid))); intenta('bifurcar', () => ops.bifurcar(r)); }
    for (let i = 0; i < 3; i++) { const r = pick(F().filter(x => !x.comp && !F().some(h => h.padre === x.uid || h.continuaDe === x.uid))); intenta('trifurcar', () => ops.trifurcar(r)); }
    for (let i = 0; i < 6; i++) { const r = pick(F().filter(x => !x.comp && !F().some(h => h.padre === x.uid || h.continuaDe === x.uid))); rechaza('ruta', intenta('ruta', () => ops.ruta(r.uid, [{ v: [1, 0, 0], len: 800 }, { v: [0, 1, 0], len: 600 }, { v: [0, 0, 1], len: 500 }, { v: [-1, 0, 0], len: 700 }]))); }
    // 3) todas las fichas del catálogo, rotando por los tramos (cada ficha se intenta en 3 tramos de formas distintas)
    const fichas = arbolFichas().flatMap(t => (t.hijos.length ? t.hijos : [t])).filter(n => n.col);
    for (const n of fichas) for (let k = 0; k < 3; k++) {
      const cand = F().filter(x => !x.comp && !x.uid.includes('#') && !F().some(h => h.continuaDe === x.uid && h.comp?.kind === 'tapon')); if (!cand.length) break;
      const r = pick(cand), res = intenta(`ficha ${n.sub}`, () => coloca(ops, r.uid, n)); if (typeof res === 'string') rechazos.set(`${n.sub}: ${res}`, (rechazos.get(`${n.sub}: ${res}`) ?? 0) + 1); else if (res === null) colocadas.set(n.sub, (colocadas.get(n.sub) ?? 0) + 1);
    }
    const tBuild = Date.now() - t0, D = F(), duc = D.filter(r => !r.comp), comps = D.filter(r => r.comp), niv = nivelesDuctos(D), maxNivel = Math.max(...niv.values());
    // ───────── invariantes de estructura
    expect(duc.length).toBeGreaterThanOrEqual(100); expect(maxNivel).toBeGreaterThanOrEqual(5);
    const cods = D.map(r => (r.codigo ?? '').toUpperCase()); const dup = cods.filter((c, i) => cods.indexOf(c) !== i); if (dup.length) fallos.push(`códigos duplicados: ${[...new Set(dup)].slice(0, 10).join(',')}`);
    const uids = new Set(D.map(r => r.uid)); for (const r of D) for (const k of ['padre', 'continuaDe'] as const) if (r[k] && !uids.has(r[k]!)) fallos.push(`huérfano ${r.codigo}.${k}`);
    // el tipo de aire lo fija la raíz y lo heredan todos
    for (const r of D) { const raiz = raizDe(D, r.uid); if (raiz && (r.aire ?? null) !== (raiz.aire ?? null)) fallos.push(`aire distinto a su raíz en ${r.codigo}: ${r.aire} vs ${raiz.aire}`); }
    // ───────── geometría
    const t1 = Date.now(), lay = layout3d(D), tLay = Date.now() - t1; for (const t of lay.values()) { if ([...t.p0, ...t.p1, t.long, t.d, t.a, t.h].some(x => !Number.isFinite(x))) fallos.push(`no finito ${t.uid}`); }
    for (const r of D) if (r.continuaDe) { const a = lay.get(r.continuaDe), b = lay.get(r.uid); if (a && b && Math.hypot(a.p1[0] - b.p0[0], a.p1[1] - b.p0[1], a.p1[2] - b.p0[2]) > 1) fallos.push(`continuación desplazada ${r.codigo}`); }
    for (const r of D) if (r.padre && !r.continuaDe && !r.toma) { const a = lay.get(r.padre), b = lay.get(r.uid); if (a && b && (!r.deriv) && Math.hypot(a.p1[0] - b.p0[0], a.p1[1] - b.p0[1], a.p1[2] - b.p0[2]) > 1 && !(r as DuctRow & { d?: number }).d) { /* los ramales en mitad del tubo nacen en su punto de corte: se comprueba que parten de algún punto del padre */ const L = a.long || 1, v = [(a.p1[0] - a.p0[0]) / L, (a.p1[1] - a.p0[1]) / L, (a.p1[2] - a.p0[2]) / L], w = [b.p0[0] - a.p0[0], b.p0[1] - a.p0[1], b.p0[2] - a.p0[2]], k = w[0] * v[0] + w[1] * v[1] + w[2] * v[2], dist = Math.hypot(w[0] - k * v[0], w[1] - k * v[1], w[2] - k * v[2]); if (dist > 2 || k < -1 || k > L + 1) fallos.push(`ramal ${r.codigo} no nace sobre su origen ${a.uid} (dist ${dist.toFixed(1)}, k ${k.toFixed(0)}/${L.toFixed(0)})`); } }
    const pz = intenta('piezas', () => piezas3d([...lay.values()]))!; intenta('validar', () => validar(D, lay)); const av = validar(D, lay).length; intenta('extra', () => comprobacionesExtra(D, lay)); const col = intenta('colisiones', () => colisiones3d(D, lay, 0))?.length ?? 0; intenta('auditar', () => auditar3d(D));
    // ───────── spools: sin límite y con límites distintos
    for (const lim of [null, { maxL: 2500, maxP: 0 }, { maxL: 0, maxP: 60 }, { maxL: 4000, maxP: 150 }]) {
      const res = intenta(`spools ${JSON.stringify(lim)}`, () => calcularSpoolsLim(D, lay, lim))!; if (!res) continue;
      const cuenta = new Map<string, number>(); for (const s of res.spools) for (const u of s.uids) cuenta.set(u.split('#')[0], (cuenta.get(u.split('#')[0]) ?? 0) + 1);
      for (const [u, n] of cuenta) if (n > 1 && !lim) fallos.push(`tramo ${u} en ${n} spools`);
      const sin = D.filter(r => res.lay2.has(r.uid) && !r.comp && !r.inactivo && !cuenta.has(r.uid)); if (sin.length) fallos.push(`sin spool (${JSON.stringify(lim)}): ${sin.slice(0, 6).map(r => r.codigo).join(',')}`);
      if (lim?.maxL) for (const s of res.spools) if (s.largo > lim.maxL + 1 && !spoolConCodoEspiro(res, s)) fallos.push(`spool ${s.id} mide ${s.largo} > ${lim.maxL}`);
      if (lim?.maxP) for (const s of res.spools) if (s.peso > lim.maxP * 1.02 + 0.5) { const un = s.uids.length === 1; if (!un) fallos.push(`spool ${s.id} pesa ${s.peso.toFixed(1)} > ${lim.maxP}`); }
      // el peso total de los spools = peso de todos los tramos
      const pTot = [...res.lay2.values()].filter(t => !t.comp).reduce((a, t) => a + pesoChapa(t), 0), pSp = res.spools.reduce((a, s) => a + s.peso, 0); if (Math.abs(pTot - pSp) > 0.5 + pTot * 0.001) fallos.push(`peso spools ${pSp.toFixed(1)} ≠ peso tramos ${pTot.toFixed(1)} (${JSON.stringify(lim)})`);
      intenta('bom', () => { const b = bomSpools(D, lay, res); if (b.spools.length !== res.spools.length) fallos.push('BOM con distinto nº de spools'); }); intenta('iso', () => segmentosIso(D, lay, res)); intenta('dxf', () => { if (/NaN|undefined/.test(dxfSpools(D, lay, res))) fallos.push('DXF con NaN'); });
    }
    intenta('spools base', () => calcularSpools(D, lay));
    // ───────── exportaciones
    const ifc = intenta('ifc', () => aIfc(D, lay))!, stp = intenta('step', () => aStep(D, lay))!; if (/NaN|undefined/.test((ifc + stp).replace(/'[0-9A-Za-z_$]{22}'/g, "''"))) fallos.push('IFC/STEP con NaN/undefined'); expect((ifc.match(/IFCDUCT(SEGMENT|FITTING)\(/g) ?? []).length).toBe([...lay.values()].filter(t => t.long > 0).length);
    intenta('inv3d', () => redParaInv3d(D, lay, calcularSpoolsLim(D, lay, null)));
    // ───────── geometría seleccionable (vértices, aristas, caras, osnap) y mover piezas
    for (const t of lay.values()) { const g = intenta(`geoTramo ${t.uid}`, () => geoTramo(t, pz.trim.get(t.uid) ?? [0, 0])); if (!g) continue; for (const m of [...g.snaps, ...g.vertices]) if (m.p.some(x => !Number.isFinite(x))) fallos.push(`snap no finito ${t.uid}`); for (const a of g.aristas) if (a.pts.some(q => q.some(x => !Number.isFinite(x))) || !Number.isFinite(a.long)) fallos.push(`arista no finita ${t.uid}`); for (const c of g.caras) if (c.c.some(x => !Number.isFinite(x)) || !Number.isFinite(c.area)) fallos.push(`cara no finita ${t.uid}`); }
    let movidas = 0; for (const r of F().filter(x => x.comp || x.bridaFin).slice(0, 60)) {
      const sel = r.comp ? ({ tipo: 'comp', uid: r.uid } as const) : ({ tipo: 'brida', uid: r.uid } as const), antes = F().length, lAntes = [...layout3d(F()).values()].filter(t => !t.comp).reduce((a, t) => a + t.long, 0);
      for (const d of [150, -90, 400, -1200]) { const m = intenta('moverPieza', () => ops.moverPieza(sel, d, pick(['inicio', 'centro', 'fin'] as const))); if (m === null) movidas++; else rechaza('moverPieza', m); }
      const l2 = layout3d(F()); for (const t of l2.values()) if ([...t.p0, ...t.p1].some(x => !Number.isFinite(x)) || t.long < 1) fallos.push(`moverPieza deja tramo inválido ${t.uid}`);
      if (sel.tipo === 'comp' && typeof infoPieza(F(), l2, sel) === 'string' && F().find(x => x.uid === r.uid)) fallos.push(`infoPieza falla tras mover ${r.codigo}`);
      void antes; void lAntes;
    }
    process.stdout.write(`MOVIDAS ${movidas}\n`);
    // ───────── medición entre todos los pares de una línea
    const tr = [...lay.values()].slice(0, 40); for (let i = 0; i < tr.length; i++) for (let j = i + 1; j < tr.length; j++) { const g = anguloEntre(tr[i], tr[j]), d = distanciaMin(tr[i], tr[j]); if (!Number.isFinite(g.entre) || !Number.isFinite(d.libre)) fallos.push(`medida NaN ${tr[i].uid}/${tr[j].uid}`); }
    // ───────── edición sobre ramas de nivel alto
    const hondo = D.filter(r => niv.get(r.uid) === 5 && !r.comp).slice(0, 3);
    for (const r of hondo) { intenta('medidasRama n5', () => ops.medidasRama(r.uid, { d: 160, a: 300, h: 200 })); intenta('aislar n5', () => ops.aislarRama(r.uid, 'ext', 'frio')); intenta('convertir n5', () => ops.convertirRama(r.uid, 'Rectangular')); intenta('separar n5', () => ops.separar(r.uid)); }
    for (const r of D.filter(x => !x.padre && !x.continuaDe).slice(0, 3)) intenta('copiar', () => ops.copiarRama(r.uid, { dx: 0, dy: 30000, dz: 0 }));
    const D2 = F(), lay2 = layout3d(D2); for (const t of lay2.values()) if ([...t.p0, ...t.p1].some(x => !Number.isFinite(x))) fallos.push(`NaN tras editar ${t.uid}`);
    // (un spool con un ramal sin brida en su unión suma el ramal en su largo; si el spooleador no deja cortes pendientes se da por bueno)
    const sp = intenta('spoolear', () => ops.spoolear({ maxL: 3000, maxP: 0 })); const lay3 = layout3d(F()); const r3 = calcularSpoolsLim(F(), lay3, { maxL: 3000, maxP: 0 }); for (const s of r3.spools) if (s.largo > 3001 && !spoolConCodoEspiro(r3, s) && !(s.nRamales > 0 && r3.cortes === 0)) fallos.push(`tras spoolear: ${s.id} mide ${s.largo}`);
    const j = JSON.parse(JSON.stringify(F())) as DuctRow[], n1 = normalizarDuctos(j); if (JSON.stringify(normalizarDuctos(n1)) !== JSON.stringify(n1)) fallos.push('normalizar no idempotente');
    const tTot = Date.now() - t0;
    const informe = { filas: D.length, ductos: duc.length, componentes: comps.length, maxNivel, porNivel: [1, 2, 3, 4, 5].map(n => duc.filter(r => niv.get(r.uid) === n).length), fichasColocadas: colocadas.size, fichasIntentadas: fichas.length, avisosValidar: av, colisiones: col, codos: pz.codos.length, reductores: pz.reductores.length, derivs: pz.derivs.length, pantalones: pz.pantalones.length, tBuildMs: tBuild, tLayoutMs: tLay, tTotalMs: tTot, spoolear: typeof sp === 'string' ? sp : sp?.n };
    const sinColocar = fichas.filter(n => !colocadas.has(n.sub)).map(n => `${n.sub}[${[...rechazos.keys()].find(k => k.startsWith(n.sub + ':'))?.slice(n.sub.length + 2, n.sub.length + 60) ?? 'no intentada con éxito'}]`);
    process.stdout.write(`\nINFORME ${JSON.stringify(informe)}\nFALLOS ${fallos.length}\n${fallos.slice(0, 30).join('\n')}\nFICHAS SIN COLOCAR (${sinColocar.length}): ${sinColocar.join(' · ')}\nRECHAZOS ${[...rechazos.entries()].filter(([k]) => !k.includes(':')).map(([k, v]) => `${k} ×${v}`).join(' | ')}\n`);
    expect(fallos).toEqual([]); expect(tLay).toBeLessThan(3000);
  }, 120000);
});
describe.skip('diagnóstico', () => { it('qué piezas hay', () => { const D = F(), lay = layout3d(D), pz = piezas3d([...lay.values()]); process.stdout.write(`\nDIAG deriv=${D.filter(r => r.deriv).length} padreSinCont=${D.filter(r => r.padre && !r.continuaDe).length} derivsPz=${pz.derivs.length} codosPz=${pz.codos.length} redPz=${pz.reductores.length} pantPz=${pz.pantalones.length} comp=${D.filter(r => r.comp).length}\n`); }); });
