import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { esSoloCodo, layout3d } from '../engine/ductos3d';
import { bomSpools } from '../ui/informes3d';
import type { DuctRow } from '../engine/types';
describe('codo sin tubo añadido', () => {
  it('el tramo que aloja el codo no cuenta como tubo hasta que se alarga', () => {
    useStore.getState().replaceRows('ducts3d', [{ forma: 'Circular-espiro', fDiam: 200, uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 }] as DuctRow[]);
    const ops = crearOps('ducts3d', () => {}); expect(ops.codo('a', 90, '+Y')).toBeNull();
    const D = () => useStore.getState().project.ducts3d as DuctRow[], n = D().find(r => r.uid !== 'a')!;
    expect(esSoloCodo(n)).toBe(true); expect(esSoloCodo(D().find(r => r.uid === 'a')!)).toBe(false);
    const m = (rows: DuctRow[]) => { const lay = layout3d(rows); return bomSpools(rows, lay, { nJuntas: 0, spools: [] } as never).tubo.reduce((s, t) => s + t.metros, 0); };
    expect(m(D())).toBeCloseTo(1, 2);
    useStore.getState().update('ducts3d', n.uid, { longitud: 800 }); expect(esSoloCodo(D().find(r => r.uid === n.uid)!)).toBe(false);
  });
});
