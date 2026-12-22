import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { calcularSpools, calcularSpoolsLim } from '../engine/spools3d';
import type { DuctRow } from '../engine/types';
describe('spooleado y penetraciones', () => {
  it('la penetración es un spool propio y no se corta', () => {
    useStore.getState().replaceRows('ducts3d', [{ forma: 'Circular-espiro', fDiam: 200, uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0 }] as DuctRow[]);
    const ops = crearOps('ducts3d', () => {}); expect(ops.insertarPen('a', 1000, null, 'pen2', 'Penetración tipo 2', true)).toBeNull();
    const D = useStore.getState().project.ducts3d as DuctRow[], lay = layout3d(D), r = calcularSpools(D, lay);
    expect(r.spools.length).toBe(3); expect(r.spools.filter(s => s.penetracion).length).toBe(1); expect(r.spools.find(s => s.penetracion)!.nBridas).toBe(2); expect(r.accesorios.length).toBe(0);
    const l = calcularSpoolsLim(D, lay, { maxL: 150, maxP: 0 }); const pen = D.find(x => x.comp?.pen)!;
    expect([...l.lay2.keys()].filter(k => k.startsWith(pen.uid + '#')).length).toBe(0);
  });
});
