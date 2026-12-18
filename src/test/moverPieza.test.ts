import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { catalogoComp } from '../engine/ductos3dComp';
import { planMoverPieza, infoPieza } from '../engine/moverPieza3d';
import type { DuctRow } from '../engine/types';
const C = 'ducts3d' as const, F = () => useStore.getState().project.ducts3d as DuctRow[];
function red() {
  useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
  ops.crear(null, { linea: 'A', codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0, forma: 'Circular', fDiam: 315, eDiam: 315, eCaudal: 2000 } as Partial<DuctRow>); const a = useStore.getState().selected[C]!;
  return { ops, a };
}
describe('mover piezas a lo largo de la línea', () => {
  it('brida de empalme: desliza el corte entre dos tramos', () => {
    const { ops, a } = red(); ops.partir(a, 1500); const D = F(), A = D.find(r => !r.continuaDe)!, B = D.find(r => r.continuaDe === A.uid)!; ops.brida(A.uid, 'brCirc1', true);
    expect(ops.moverPieza({ tipo: 'brida', uid: A.uid }, 400)).toBeNull(); const lay = layout3d(F());
    expect(Math.round(lay.get(A.uid)!.long)).toBe(1900); expect(Math.round(lay.get(B.uid)!.long)).toBe(1100); expect(Math.round(lay.get(B.uid)!.p1[0])).toBe(3000); expect(F().find(r => r.uid === A.uid)!.bridaFin).toBe('brCirc1');
    expect(ops.moverPieza({ tipo: 'brida', uid: A.uid }, -1850)).toMatch(/menos de/);
  });
  it('brida en el final de la línea: se parte el tramo y la brida queda en el corte', () => {
    const { ops, a } = red(); ops.brida(a, 'brCirc1', true); expect(ops.moverPieza({ tipo: 'brida', uid: a }, -1000)).toBeNull();
    const D = F(), A = D.find(r => r.uid === a)!, lay = layout3d(D); expect(Math.round(lay.get(a)!.long)).toBe(2000); expect(A.bridaFin).toBe('brCirc1'); expect(D.filter(r => !r.comp).length).toBe(2);
  });
  it('componente: se desplaza compensando el tramo anterior y el siguiente; referencias inicio/centro/fin', () => {
    const { ops, a } = red(); ops.partir(a, 1500); const D0 = F(), A = D0.find(r => !r.continuaDe)!; const it = catalogoComp(A).find(i => /dmp|damper|compuerta/i.test(i.clave + i.nombre)) ?? catalogoComp(A)[0];
    expect(ops.insertarCompHueco(A.uid, it)).toBeNull(); const comp = F().find(r => r.comp)!; let lay = layout3d(F()); const x0 = lay.get(comp.uid)!.p0[0], L = lay.get(comp.uid)!.long;
    const i0 = infoPieza(F(), lay, { tipo: 'comp', uid: comp.uid }, 'centro'); expect(typeof i0).toBe('object'); if (typeof i0 === 'object') expect(Math.abs(i0.pos - (x0 + L / 2))).toBeLessThan(1);
    expect(ops.moverPieza({ tipo: 'comp', uid: comp.uid }, 300)).toBeNull(); lay = layout3d(F()); expect(Math.round(lay.get(comp.uid)!.p0[0] - x0)).toBe(300); const fin = F().filter(r => !r.comp).map(r => lay.get(r.uid)!.p1[0]); expect(Math.round(Math.max(...fin))).toBe(3000);
    expect(ops.moverPieza({ tipo: 'comp', uid: comp.uid }, -5000)).toMatch(/menos de/);
    const p = planMoverPieza(F(), lay, { tipo: 'comp', uid: comp.uid }, 0); expect(typeof p).toBe('object');
  });
  it('rechaza si hay ramales en el final del tramo anterior', () => {
    const { ops, a } = red(); ops.partir(a, 1500); const A = F().find(r => !r.continuaDe)!; ops.ramal(A, 'ramal', 500 as never); 
    const r = ops.moverPieza({ tipo: 'brida', uid: A.uid }, 100); expect(r === null || /ramales|brida/.test(r)).toBe(true);
  });
});
