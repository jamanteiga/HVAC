import { describe, it, expect } from 'vitest';
import { bomSpools, colisiones3d, auditar3d, redParaInv3d } from '../ui/informes3d';
import { layout3d } from '../engine/ductos3d';
import { calcularSpoolsLim } from '../engine/spools3d';
import type { DuctRow } from '../engine/types';

const f = (o: Partial<DuctRow>) => ({ forma: 'Circular-espiro', fDiam: 200, aire: 'IMP', linea: '1', eCaudal: 100, longitud: 1000, ...o }) as DuctRow;
describe('informes 3D', () => {
  it('lista de materiales: bridas, juntas y tubo', () => {
    const D = [f({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 4000, x0: 0, y0: 0, z0: 0 })], lay = layout3d(D), res = calcularSpoolsLim(D, lay, { maxL: 1500, maxP: 0 }), b = bomSpools(res.D2, res.lay2, res);
    expect(b.spools.length).toBe(res.spools.length); expect(b.juntas).toBe(res.nJuntas); expect(Object.values(b.bridas).reduce((a, x) => a + x, 0)).toBe(2 * res.nJuntas); expect(b.tubo[0].metros).toBeCloseTo(4, 1);
    expect(redParaInv3d(res.D2, res.lay2, res).spools.length).toBe(res.spools.length);
  });
  it('colisiones: cruce sin conexión y holgura', () => {
    const D = [f({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 2000, x0: 0, y0: 0, z0: 0 }), f({ uid: 'b', id: 2, codigo: '2', dir: '+Y', longitud: 2000, x0: 1000, y0: -1000, z0: 0 }), f({ uid: 'c', id: 3, codigo: '3', dir: '+Y', longitud: 2000, x0: 1000, y0: -1000, z0: 300 })];
    const L = layout3d(D); expect(colisiones3d(D, L, 0).map(c => `${c.a}${c.b}`)).toEqual(['ab']);
    expect(colisiones3d(D, L, 150).length).toBe(3);
  });
  it('auditoría: detecta lo que falta', () => {
    const h = auditar3d([f({ uid: 'a', id: 1, codigo: '1', eCaudal: null, linea: '' })]); expect(h[0].falta).toContain('caudal'); expect(h[0].falta).toContain('nº de línea');
  });
});
