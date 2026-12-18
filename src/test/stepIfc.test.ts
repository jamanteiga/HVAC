import { describe, it, expect } from 'vitest';
import { layout3d } from '../engine/ductos3d';
import { aIfc, aStep, guidIfc, puntosDeArchivo, distARef } from '../io/stepIfc';
import type { DuctRow } from '../engine/types';
const D = [
  { uid: 'a', codigo: '1', linea: 'L1', dir: '+X', longitud: 2000, forma: 'Rectangular', fAncho: 300, fAlto: 200, eAncho: 300, eAlto: 200 },
  { uid: 'b', codigo: '2', linea: 'L1', dir: '+Z', longitud: 1000, forma: 'Circular', fDiam: 250, eDiam: 250, continuaDe: 'a' },
] as unknown as DuctRow[];
const refs = (t: string) => [...t.matchAll(/#(\d+)/g)].map(m => +m[1]);
describe('IFC / STEP', () => {
  const lay = layout3d(D);
  it('GUID de 22 caracteres y determinista', () => { expect(guidIfc('x')).toHaveLength(22); expect(guidIfc('x')).toBe(guidIfc('x')); expect(guidIfc('x')).not.toBe(guidIfc('y')); });
  it('IFC: dos segmentos y referencias válidas', () => {
    const t = aIfc(D, lay, 'P'), ids = new Set([...t.matchAll(/^#(\d+)=/gm)].map(m => +m[1]));
    expect(t.match(/IFCDUCTSEGMENT\(/g)).toHaveLength(2); expect(t).toContain('IFCRECTANGLEPROFILEDEF(.AREA.,$,$,300.,200.)'); expect(t).toContain('IFCCIRCLEPROFILEDEF(.AREA.,$,$,125.)');
    for (const r of refs(t)) expect(ids.has(r)).toBe(true);
  });
  it('STEP: sólidos facetados cerrados y referencias válidas', () => {
    const t = aStep(D, lay, 'P'), ids = new Set([...t.matchAll(/^#(\d+)=/gm)].map(m => +m[1]));
    expect(t.match(/FACETED_BREP\(/g)).toHaveLength(2); expect(t.match(/CLOSED_SHELL/g)).toHaveLength(2);
    expect(t.match(/ FACE\(|=FACE\(/g)!.length).toBe(6 + 26); // 6 caras del rectángulo + 24 laterales y 2 tapas del círculo
    for (const r of refs(t)) expect(ids.has(r)).toBe(true);
  });
  it('importa puntos de OBJ, IFC y XYZ y mide la distancia', () => {
    expect(puntosDeArchivo('v 1 2 3\nv 4 5 6\nf 1 2', 'a.obj')).toEqual([1, 2, 3, 4, 5, 6]);
    expect(puntosDeArchivo("#5=IFCCARTESIANPOINT((10.,20.,30.));\n#6=CARTESIAN_POINT('',(1.,2.,3.));", 'a.ifc')).toEqual([10, 20, 30, 1, 2, 3]);
    expect(puntosDeArchivo('1 2 3\n4,5,6', 'a.xyz')).toEqual([1, 2, 3, 4, 5, 6]);
    expect(distARef([0, 0, 0], [1000, 0, 0], 100, [500, 0, 400]).libre).toBe(300);
  });
});
