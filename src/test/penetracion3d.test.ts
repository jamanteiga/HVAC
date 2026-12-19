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
import { geoTramo } from '../engine/snap3d';
import { tornilleriaDe, bridaDeSub } from '../engine/bridas3d';
describe('penetración: piezas y tornillería', () => {
  it('centro en las dos caras de cada pieza; una pieza suprimida no tiene puntos', () => {
    const D = [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 430, x0: 0, y0: 0, z0: 0, comp: { kind: 'generico', nombre: 'P', ficha: 'x', pen: { e1: 8 } } } as never)], t = layout3d(D).get('a')!;
    const n = (g: ReturnType<typeof geoTramo>) => g.snaps.filter(x => /cara [AB]/.test(x.txt)).length;
    expect(n(geoTramo(t))).toBe(14);
    const D2 = [{ ...D[0], comp: { ...D[0].comp!, pen: { e1: 8, quita: ['ju1', 'bd2'] } } }], t2 = layout3d(D2 as DuctRow[]).get('a')!; expect(n(geoTramo(t2))).toBe(10);
  });
  it('tornillos según la tabla 6A-1: rectangular tipos 1 y 2 M10×25, tipo 3 M10×30', () => {
    const t = { forma: 'rect', d: 0, a: 600, h: 400, espiro: false } as never;
    expect(tornilleriaDe(bridaDeSub(t, 'brRect1'))).toMatchObject({ m: 'M10', largo: 25 }); expect(tornilleriaDe(bridaDeSub(t, 'brRect2')).largo).toBe(25); expect(tornilleriaDe(bridaDeSub(t, 'brRect3')).largo).toBe(30);
  });
});
describe('cambio de medidas en la línea', () => {
  it('al cambiar las medidas del tramo, penetración y continuaciones las adoptan; una reducción corta la propagación', () => {
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0, eCaudal: 2200 }), fila({ uid: 'b', id: 2, codigo: '1B', continuaDe: 'a', dir: '+X', longitud: 1000 }), fila({ uid: 'c', id: 3, codigo: '1C', continuaDe: 'b', dir: '+X', longitud: 500, fAncho: 300, fAlto: 200, eAncho: 300, eAlto: 200 })]);
    const ops = crearOps('ducts3d' as never, () => {}); ops.insertarPen('a', 1000, 8, 'penetra2', 'Penetraciones tipo 2');
    useStore.getState().update('ducts3d', 'a', { fAncho: 800, fAlto: 500 });
    const D = F(), lay = layout3d(D);
    for (const r of D.filter(x => x.uid !== 'c')) { expect(r.fAncho).toBe(800); expect(r.fAlto).toBe(500); expect(lay.get(r.uid)!.a).toBe(800); }
    expect(D.find(r => r.uid === 'c')!.fAncho).toBe(300);
  });
});
