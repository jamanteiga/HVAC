import { describe, it, expect } from 'vitest';
import { layout3d, carasToma } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
const base = { uid: 'p', id: 1, bloque: '', sistema: '', forma: 'Rectangular', eCaudal: 1, padre: null, continuaDe: null, dir: '+X', longitud: 3000, fAncho: 400, fAlto: 200, x0: 0, y0: 0, z0: 0 } as any;
const R = (toma: any, ex: any = {}) => [base, { ...base, uid: 'r', padre: 'p', dir: '-Y', longitud: 800, fAncho: 200, fAlto: 200, toma, ...ex }];
describe('toma lateral', () => {
  it('90° por la cara +Y: arranca en el punto medio de la cara, a d mm', () => {
    const t = layout3d(R({ d: 1000, cara: '+Y', ang: 90, hacia: 1 })).get('r')!; // ancho (400) va por Y en un tramo por X
    expect(t.p0[0]).toBeCloseTo(1000); expect(Math.abs(t.p0[1])).toBeCloseTo(200, 0); expect(t.p0[2]).toBeCloseTo(0);
    expect(t.v[1]).toBeCloseTo(1); expect(t.toma).toBe(true);
  });
  it('cara superior: mitad del alto; 45° hacia el final inclina el ramal hacia +X', () => {
    const t = layout3d(R({ d: 500, cara: '+Z', ang: 45, hacia: 1 })).get('r')!;
    expect(t.p0[2]).toBeCloseTo(100); expect(t.v[0]).toBeCloseTo(Math.SQRT1_2); expect(t.v[2]).toBeCloseTo(Math.SQRT1_2);
    expect(t.p1[0]).toBeCloseTo(500 + 800 * Math.SQRT1_2);
  });
  it('30°, 60° y sentido contrario', () => {
    const a = layout3d(R({ d: 500, cara: '-Z', ang: 30, hacia: -1 })).get('r')!; expect(a.v[0]).toBeCloseTo(-Math.cos(Math.PI / 6)); expect(a.v[2]).toBeCloseTo(-0.5);
    const b = layout3d(R({ d: 500, cara: '+Y', ang: 60, hacia: 1 })).get('r')!; expect(b.v[0]).toBeCloseTo(0.5); expect(b.v[1]).toBeCloseTo(Math.sin(Math.PI / 3));
  });
  it('mover d desplaza el ramal sin tocar el padre; una cara no perpendicular se ignora', () => {
    const a = layout3d(R({ d: 200, cara: '+Y', ang: 90, hacia: 1 })), b = layout3d(R({ d: 2200, cara: '+Y', ang: 90, hacia: 1 }));
    expect(b.get('r')!.p0[0] - a.get('r')!.p0[0]).toBeCloseTo(2000); expect(b.get('p')!.p1[0]).toBeCloseTo(3000);
    expect(carasToma([1, 0, 0])).not.toContain('+X'); expect(layout3d(R({ d: 200, cara: '+X', ang: 90, hacia: 1 })).get('r')!.toma).toBeUndefined();
  });
  it('no genera codos ni recortes en el padre', () => { const tr = [...layout3d(R({ d: 1000, cara: '+Y', ang: 45, hacia: 1 })).values()]; const pz = piezas3d(tr); expect(pz.codos.length).toBe(0); expect(pz.trim.get('p')).toEqual([0, 0]); });
});
