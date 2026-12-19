import { describe, it, expect } from 'vitest';
import { layout3d } from '../engine/ductos3d';
import type { DuctRow } from '../engine/types';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { arbolRueda, opcionesNodo } from '../engine/ductos3dNodo';
import { nivelComponentes } from '../ui/fichas3d';
const fila = (o: Partial<DuctRow>) => ({ forma: 'Rectangular', fAncho: 600, fAlto: 400, eAncho: 600, eAlto: 400, ...o }) as DuctRow;
const F = () => useStore.getState().project.ducts3d as DuctRow[];
describe('penetración como pieza en línea', () => {
  it('en un punto del tramo: arranca en el punto, hacia el final, y la línea no se alarga; tras ella se puede seguir con un ducto', () => {
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0, eCaudal: 2200 }), fila({ uid: 'b', id: 2, codigo: '1B', continuaDe: 'a', dir: '+X', longitud: 1000 })]);
    const ops = crearOps('ducts3d' as never, () => {}); expect(ops.insertarPen('a', 1000, 8, 'penetra2', 'Penetraciones tipo 2')).toBeNull();
    const D = F(), lay = layout3d(D), pen = D.find(r => r.comp?.pen); expect(pen).toBeTruthy();
    const tp = lay.get(pen!.uid)!, ta = lay.get('a')!; expect(ta.p1[0]).toBeCloseTo(1000, 3); expect(tp.p0[0]).toBeCloseTo(1000, 3);
    const fin = [...lay.values()].reduce((m, t) => Math.max(m, t.p1[0]), 0); expect(fin).toBeCloseTo(4000, 3);
    expect(ops.continuacion(pen!)).toBeFalsy();
  });
  it('la rueda lleva «Componentes» con todas las fichas y apaga las que no valen', () => {
    const D = [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 })], lay = layout3d(D);
    const raiz = arbolRueda(opcionesNodo(D, lay, 'a'), [], lay.get('a')!.v, nivelComponentes('rect', null, []));
    expect(raiz.sec.map(s => s.label)).toEqual(['Seguir', 'Derivar', 'Equipar', 'Componentes']);
    const n = (x: typeof raiz): number => x.sec.reduce((k, s) => k + (s.hijos ? n(s.hijos) : 1), 0);
    expect(n(raiz.sec[3].hijos!)).toBeGreaterThan(20);
  });
});
