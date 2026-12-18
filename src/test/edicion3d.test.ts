import { describe, it, expect } from 'vitest';
import { layout3d } from '../engine/ductos3d';
import { planAlinear, planDistribuir, planGiroLibre, parcheProps } from '../engine/edicion3d';
import type { DuctRow } from '../engine/types';
const f = (o: Partial<DuctRow>) => ({ forma: 'Rectangular', fAncho: 300, fAlto: 200, eAncho: 300, eAlto: 200, dir: '+X', longitud: 1000, ...o }) as DuctRow;
const apl = (D: DuctRow[], p: Record<string, Partial<DuctRow>> | string) => { if (typeof p === 'string') throw new Error(p); return D.map(r => ({ ...r, ...(p[r.uid] ?? {}) })); };
describe('edición directa', () => {
  const D = [f({ uid: 'a', codigo: '1', x0: 0, y0: 0, z0: 0 }), f({ uid: 'b', codigo: '2', x0: 500, y0: 2000, z0: 300 }), f({ uid: 'c', codigo: '3', x0: 100, y0: 5000, z0: -200, longitud: 2000 })];
  it('alinea y distribuye', () => {
    const lay = layout3d(D), A = apl(D, planAlinear(D, lay, ['a', 'b', 'c'], 'x', 'min')); expect(A.map(r => r.x0)).toEqual([0, 0, 0]);
    const B = apl(D, planAlinear(D, lay, ['a', 'b', 'c'], 'z', 'centro')); expect(B.map(r => r.z0)).toEqual([0, 0, 0]);
    const E = apl(D, planDistribuir(D, lay, ['a', 'b', 'c'], 'y')); expect(E.map(r => r.y0)).toEqual([0, 2500, 5000]);
    expect(typeof planAlinear(D, lay, ['a'], 'x', 'min')).toBe('string');
  });
  it('gira una rama un ángulo libre', () => {
    const lay = layout3d(D), G = apl(D, planGiroLibre(D, lay, 'a', 'z', 90)), t = layout3d(G).get('a')!; expect(t.p1[0]).toBeCloseTo(0, 6); expect(t.p1[1]).toBeCloseTo(1000, 6);
    const G2 = apl(D, planGiroLibre(D, lay, 'a', 'z', 30)), t2 = layout3d(G2).get('a')!; expect(t2.p1[0]).toBeCloseTo(866.025, 2); expect(t2.p1[1]).toBeCloseTo(500, 2);
  });
  it('pincel copia sección', () => { expect(parcheProps(f({ uid: 'x', fAncho: 500, fAlto: 400 }), ['seccion']).fAncho).toBe(500); });
});

import { anguloEntre, distanciaMin } from '../engine/edicion3d';
describe('medición entre tramos', () => {
  const T = (uid: string, p0: [number, number, number], p1: [number, number, number]) => ({ uid, p0, p1, v: ((): [number, number, number] => { const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); return [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l, (p1[2] - p0[2]) / l]; })(), forma: 'circ', d: 200, a: 0, h: 0, long: 1000 } as never);
  it('ángulo y distancia', () => {
    const a = T('a', [0, 0, 0], [1000, 0, 0]), b = T('b', [0, 0, 500], [0, 1000, 500]);
    expect(anguloEntre(a, b).entre).toBe(90); expect(distanciaMin(a, b).ejes).toBe(500); expect(distanciaMin(a, b).libre).toBe(300);
    const c = T('c', [1000, 0, 0], [0, 0, 0]); expect(anguloEntre(a, c)).toEqual({ entre: 180, recta: 0 });
  });
});
