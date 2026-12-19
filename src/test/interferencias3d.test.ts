import { describe, it, expect } from 'vitest';
import { layout3d } from '../engine/ductos3d';
import { interferencias3d } from '../engine/interferencias3d';
const base = { id: 1, bloque: '', sistema: '', forma: 'Circular', eCaudal: 1, fDiam: 200, eDiam: 200, padre: null, continuaDe: null } as any;
const ob = (o: any) => ({ id: 'o1', nombre: 'Plancha', tipo: 'estructura', ...o });
describe('interferencias3d', () => {
  it('detecta dos ductos que se cruzan y uno que pasa a 30 mm', () => {
    const D = [{ ...base, uid: 'A', codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0 }, { ...base, uid: 'B', codigo: '2', dir: '+Y', longitud: 2000, x0: 1500, y0: -1000, z0: 0 }, { ...base, uid: 'C', codigo: '3', dir: '+Y', longitud: 2000, x0: 1500, y0: -1000, z0: 230 }];
    const r = interferencias3d(D, layout3d(D), [], 0); expect(r.some(i => i.uids.includes('A') && i.uids.includes('B') && i.grave)).toBe(true);
    expect(r.some(i => i.uids.includes('C') && i.uids.includes('A'))).toBe(false); expect(interferencias3d(D, layout3d(D), [], 50).some(i => i.uids.includes('C') && i.uids.includes('A') && !i.grave)).toBe(true);
  });
  it('detecta ducto contra obstáculo (atraviesa y holgura)', () => {
    const D = [{ ...base, uid: 'A', codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0 }];
    const o = ob({ a: [1000, -500, -50], b: [1200, 500, 50] }); const r = interferencias3d(D, layout3d(D), [o as any], 0); expect(r.length).toBe(1); expect(r[0].tipo).toBe('obstaculo'); expect(r[0].grave).toBe(true);
    expect(interferencias3d(D, layout3d(D), [ob({ a: [1000, -500, 400], b: [1200, 500, 450] }) as any], 0).length).toBe(0);
  });
});
