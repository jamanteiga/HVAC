// Recorrido completo de una línea en el visor 3D: crear → continuación → Te → borrar piezas, comprobando en cada paso los invariantes
// (una sola continuación por tramo, todo el mundo tiene geometría, conservación de caudal, sin codos espurios al borrar).
import { describe, it, expect, beforeEach } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { cambiosTrasBorrarSalida, comprobacionesExtra } from '../engine/edicion3d';
import { descendientes } from '../engine/ducts';
import type { DuctRow } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
let ops: ReturnType<typeof crearOps>;
const invariantes = () => {
  const R = rows(), lay = layout3d(R);
  for (const r of R) expect(lay.has(r.uid), `sin geometría: ${r.codigo}`).toBe(true);
  for (const r of R) expect(R.filter(x => x.continuaDe === r.uid).length, `dos continuaciones de ${r.codigo}`).toBeLessThanOrEqual(1);
  for (const r of R) { if (r.continuaDe) expect(R.some(x => x.uid === r.continuaDe), `continuación huérfana ${r.codigo}`).toBe(true); if (r.padre) expect(R.some(x => x.uid === r.padre), `ramal huérfano ${r.codigo}`).toBe(true); }
  expect(new Set(R.map(r => r.uid)).size).toBe(R.length);
};
const codos = () => piezas3d([...layout3d(rows()).values()]).codos.length;
const nueva = (rect = true) => { useStore.getState().replaceRows(C, []); ops = crearOps(C, () => {}); ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, forma: rect ? 'Rectangular' : 'Circular', ...(rect ? { fAncho: 500, fAlto: 300 } : { fDiam: 400 }), eCaudal: 4000 } as never); };

describe('recorrido completo de una línea (3D)', () => {
  beforeEach(() => nueva());
  it('crear + continuaciones encadenadas + Te: invariantes y caudales', () => {
    invariantes(); ops.continuacion(rows()[0]); invariantes(); ops.continuacion(rows().find(r => r.continuaDe)!); invariantes();
    ops.bifurcar(rows()[0]); invariantes();
    const R = rows(), base = R[0], c = R.find(r => r.continuaDe === base.uid)!, ram = R.find(r => r.padre === base.uid && !r.continuaDe)!;
    expect(c.bifurca).toBe(true); expect(ram.derivTipo).toBe('cruce');
    expect(c.eCaudal! + ram.eCaudal!).toBe(base.eCaudal);              // conservación en la Te
    let u = c.uid; for (;;) { const s = rows().find(r => r.continuaDe === u); if (!s) break; expect(s.eCaudal).toBe(c.eCaudal); u = s.uid; } // y detrás
  });
  it('dos Te seguidas sobre la misma línea siguen siendo una cadena', () => {
    ops.bifurcar(rows()[0]); invariantes(); ops.bifurcar(rows().find(r => r.continuaDe)!); invariantes();
    expect(rows().filter(r => r.padre && !r.continuaDe).length).toBe(2);
  });
  it('borrar el recto de la Te: el ramal se endereza y no quedan codos', () => {
    ops.bifurcar(rows()[0]); const base = rows()[0], c = rows().find(r => r.continuaDe === base.uid)!;
    useStore.getState().remove(C, c.uid);
    for (const x of cambiosTrasBorrarSalida(rows(), base.uid)) useStore.getState().update(C, x.uid, x.patch);
    invariantes(); expect(codos()).toBe(0);
    expect(rows().some(r => r.continuaDe === base.uid)).toBe(true);
  });
  it('borrar el ramal de la Te: la continuación deja de ser bifurcación', () => {
    ops.bifurcar(rows()[0]); const base = rows()[0], ram = rows().find(r => r.padre === base.uid && !r.continuaDe)!;
    useStore.getState().remove(C, ram.uid);
    for (const x of cambiosTrasBorrarSalida(rows(), base.uid)) useStore.getState().update(C, x.uid, x.patch);
    invariantes(); expect(rows().find(r => r.continuaDe === base.uid)!.bifurca).toBeFalsy(); expect(codos()).toBe(0);
  });
  it('línea circular: bifurcación (pantalón) y borrar una salida endereza la otra', () => {
    nueva(false); ops.bifurcar(rows()[0]); invariantes();
    const sal = rows().filter(r => r.padre && !r.continuaDe); expect(sal.length).toBe(2);
    useStore.getState().remove(C, sal[0].uid);
    for (const x of cambiosTrasBorrarSalida(rows(), sal[0].padre)) useStore.getState().update(C, x.uid, x.patch);
    invariantes(); expect(rows().filter(r => r.padre && !r.continuaDe).length).toBe(0);
  });
});

const FORMAS: Partial<DuctRow>[] = [
  { forma: 'Circular', fDiam: 250, eDiam: 250 }, { forma: 'Circular-espiro', fDiam: 200, eDiam: 200 }, { forma: 'Circular-espiro', fDiam: 315, eDiam: 315, aislado: true },
  { forma: 'Rectangular', fAncho: 400, fAlto: 250, eAncho: 400, eAlto: 250 }, { forma: 'Rectangular', fAncho: 800, fAlto: 300, eAncho: 800, eAlto: 300 }, { forma: 'Oval', fAncho: 500, fAlto: 200, eAncho: 500, eAlto: 200 },
];
const avisosTe = () => comprobacionesExtra(rows(), layout3d(rows())).filter(a => /rehaga la (Te|bifurcación)/.test(a.texto));
const desde = (f: Partial<DuctRow>) => { useStore.getState().replaceRows(C, []); ops = crearOps(C, () => {}); ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: 4000, ...f } as never); };

describe('todas las formas × todas las operaciones de derivación', () => {
  for (const [i, f] of FORMAS.entries()) for (const op of ['bifurcar', 'te', 'trifurcar', 'continuacion'] as const) {
    it(`${f.forma}${f.aislado ? ' aislado' : ''} #${i}: ${op} → invariantes y sin avisos de forma`, () => {
      desde(f); ops[op](rows()[0]); invariantes();
      if (op === 'bifurcar' || op === 'trifurcar') { const R = rows(), b = R[0], c = R.find(r => r.continuaDe === b.uid)!; expect(c).toBeTruthy(); expect(c.forma).toBe(b.forma); }
      expect(avisosTe()).toEqual([]);
      ops[op](rows().find(r => r.continuaDe)!); invariantes();            // y una segunda vez sobre la continuación
      for (const r of rows()) expect(Number.isFinite(r.eCaudal ?? 0)).toBe(true);
    });
  }
  it('la bifurcación rectangular es Te (cruce) y la circular es pantalón', () => {
    desde(FORMAS[3]); ops.bifurcar(rows()[0]); expect(rows().filter(r => r.derivTipo === 'cruce').length).toBe(1); expect(rows().some(r => r.derivTipo === 'pantalon')).toBe(false);
    desde(FORMAS[0]); ops.bifurcar(rows()[0]); expect(rows().filter(r => r.derivTipo === 'pantalon').length).toBe(2); expect(rows().some(r => r.derivTipo === 'cruce')).toBe(false);
  });
});

describe('cambios de forma sobre una derivación ya hecha: se avisa', () => {
  it('Te rectangular y el tramo base pasa a circular', () => {
    desde(FORMAS[3]); ops.bifurcar(rows()[0]); expect(avisosTe()).toEqual([]);
    useStore.getState().update(C, rows()[0].uid, { forma: 'Circular', fDiam: 400 } as never);
    expect(avisosTe().length).toBeGreaterThanOrEqual(1); invariantes();
  });
  it('pantalón circular y el tramo base pasa a rectangular', () => {
    desde(FORMAS[0]); ops.bifurcar(rows()[0]); expect(avisosTe()).toEqual([]);
    const c = rows().find(r => r.bifurca)!; useStore.getState().update(C, c.uid, { forma: 'Rectangular', fAncho: 400, fAlto: 250 } as never);
    expect(avisosTe().length).toBeGreaterThanOrEqual(1); invariantes();
  });
  it('la continuación de la Te cambia de forma respecto a su tramo', () => {
    desde(FORMAS[3]); ops.bifurcar(rows()[0]); const c = rows().find(r => r.bifurca)!;
    useStore.getState().update(C, c.uid, { forma: 'Circular', fDiam: 300 } as never); expect(avisosTe().some(a => a.uid === c.uid)).toBe(true);
  });
});

describe('secuencias aleatorias con semilla: ninguna deja la red incoherente', () => {
  for (const semilla of Array.from({ length: 60 }, (_, k) => k * 37 + 1)) it(`semilla ${semilla}`, () => {
    let sem = semilla; const rnd = () => { sem = (Math.imul(sem, 1103515245) + 12345) & 0x7fffffff; return sem / 0x7fffffff; }, pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
    desde(pick(FORMAS));
    for (let n = 0; n < 50; n++) {
      const R = rows(); if (!R.length) break; const r = pick(R), op = pick(['continuacion', 'bifurcar', 'te', 'trifurcar', 'ramal', 'borrar', 'borrarTramo']), traza = `semilla ${semilla} paso ${n} ${op}`;
      try {
        if (op === 'borrar') { const L = layout3d(R); R.filter(h => h.padre === r.uid || h.continuaDe === r.uid).forEach(h => { const t = L.get(h.uid)!; useStore.getState().update(C, h.uid, { padre: null, continuaDe: null, x0: Math.round(t.p0[0]), y0: Math.round(t.p0[1]), z0: Math.round(t.p0[2]), dir: t.dir, dirV: t.libre ? t.v : null }); }); useStore.getState().remove(C, r.uid); for (const x of cambiosTrasBorrarSalida(rows(), r.padre)) useStore.getState().update(C, x.uid, x.patch); }
        else if (op === 'borrarTramo') { if (R.length < 3) continue; [...descendientes(R, r.uid), r.uid].forEach(u => useStore.getState().remove(C, u)); for (const x of cambiosTrasBorrarSalida(rows(), r.padre)) useStore.getState().update(C, x.uid, x.patch); }
        else (ops as never as Record<string, (b: DuctRow) => void>)[op](r);
        invariantes();
        for (const x of layout3d(rows()).values()) for (const v of [...x.p0, ...x.p1]) expect(Number.isFinite(v)).toBe(true);
      } catch (e) { throw new Error(`${traza}: ${(e as Error).message}`); }
    }
  });
});
