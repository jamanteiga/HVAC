import { describe, it, expect } from 'vitest';
import { layout3d, vectorAE, aeDeVector, comoEje, ejeCercano, giroRama } from '../engine/ductos3d';
import { planPartir, planUnir, aplicaUnir, longHasta, planArrastre, ejesArrastre } from '../engine/ductos3dEdit';
import type { DuctRow } from '../engine/types';

const fila = (o: Partial<DuctRow>) => ({ forma: 'Circular', fDiam: 300, ...o }) as DuctRow;
describe('Ductos 3D · sentido libre', () => {
  it('vector, ángulos y eje más cercano', () => {
    const v = vectorAE(45, 0); expect(v[0]).toBeCloseTo(Math.SQRT1_2); expect(v[1]).toBeCloseTo(Math.SQRT1_2); expect(v[2]).toBeCloseTo(0);
    const a = aeDeVector(vectorAE(30, 20)); expect(a.az).toBeCloseTo(30); expect(a.el).toBeCloseTo(20);
    expect(comoEje(vectorAE(90, 0))).toBe('+Y'); expect(comoEje(vectorAE(90.5, 0))).toBeNull(); expect(ejeCercano([0.2, -0.9, 0.1])).toBe('-Y');
  });
  it('el layout usa dirV y la continuación lo hereda', () => {
    const v = vectorAE(45, 0), D = [fila({ uid: 'a', dir: '+X', dirV: v, longitud: 1000, x0: 0, y0: 0, z0: 0 }), fila({ uid: 'b', continuaDe: 'a', longitud: 500 })], lay = layout3d(D);
    expect(lay.get('a')!.p1[0]).toBeCloseTo(707.1, 0); expect(lay.get('a')!.p1[1]).toBeCloseTo(707.1, 0); expect(lay.get('a')!.libre).toBe(true);
    expect(lay.get('b')!.libre).toBe(true); expect(lay.get('b')!.p1[0]).toBeCloseTo(707.1 + 353.6, 0);
  });
  it('el giro de rama rota también el vector libre', () => {
    const D = [fila({ uid: 'a', dir: '+X', dirV: vectorAE(45, 0), longitud: 1000, x0: 0, y0: 0, z0: 0 })], g = giroRama(D, 'a', 'z', 90);
    expect(g.a.dirV![0]).toBeCloseTo(-Math.SQRT1_2); expect(g.a.dirV![1]).toBeCloseTo(Math.SQRT1_2);
  });
});
describe('Ductos 3D · partir y unir', () => {
  const D = [fila({ uid: 'a', dir: '+X', longitud: 4000, x0: 0, y0: 0, z0: 0, notas: [{ id: 'n1', t: 0.25, texto: '', estado: 'abierta', fecha: '' }, { id: 'n2', t: 0.75, texto: '', estado: 'abierta', fecha: '' }] }), fila({ uid: 'b', padre: 'a', dir: '+Y', longitud: 1000 }), fila({ uid: 'c', continuaDe: 'a', longitud: 1000 })];
  it('parte a d mm, reparte las notas y reasigna lo que colgaba del final', () => {
    const lay = layout3d(D), p = planPartir(D, lay, 'a', 1000); expect(typeof p).toBe('object'); if (typeof p === 'string') return;
    expect(p.longA).toBe(1000); expect(p.longB).toBe(3000); expect(p.notasA.map(n => n.t)).toEqual([1]); expect(p.notasB[0].t).toBeCloseTo(0.67, 2); expect(p.mover.map(m => m.uid).sort()).toEqual(['b', 'c']);
    expect(planPartir(D, lay, 'a', 20)).toMatch(/50 mm/);
  });
  it('une solo tramos colineales, de igual sección y sin ramales en el nudo', () => {
    const E = [fila({ uid: 'a', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 }), fila({ uid: 'b', continuaDe: 'a', longitud: 1500 }), fila({ uid: 'c', padre: 'b', dir: '+Y', longitud: 500 })], lay = layout3d(E);
    const u = planUnir(E, lay, 'a'); expect(u).toEqual({ a: 'a', b: 'b' }); expect(planUnir(E, lay, 'b')).toEqual({ a: 'a', b: 'b' });
    const r = aplicaUnir(E, lay, 'a', 'b'); expect(r.parches.a.longitud).toBe(2500); expect(r.parches.c).toEqual({ padre: 'a' }); expect(r.eliminar).toBe('b');
    expect(planUnir(E.map(x => (x.uid === 'b' ? { ...x, fDiam: 200 } : x)), layout3d(E.map(x => (x.uid === 'b' ? { ...x, fDiam: 200 } : x))), 'a')).toMatch(/sección/);
    expect(planUnir(D, layout3d(D), 'a')).toMatch(/ramales|continuación/);
  });
});
describe('Ductos 3D · recortar y extender', () => {
  const D = [fila({ uid: 'a', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0 }), fila({ uid: 'b', dir: '+Y', longitud: 4000, x0: 5000, y0: -1000, z0: 0 })], lay = layout3d(D);
  it('extiende hasta el eje del otro tramo', () => { const r = longHasta(lay.get('a')!, lay.get('b')!)!; expect(r.long).toBe(5000); expect(r.dist).toBeCloseTo(0); });
  it('recorta si se pasa y rechaza paralelos', () => {
    const E = [fila({ uid: 'a', dir: '+X', longitud: 9000, x0: 0, y0: 0, z0: 0 }), D[1]], l2 = layout3d(E); expect(longHasta(l2.get('a')!, l2.get('b')!)!.long).toBe(5000);
    const P = [fila({ uid: 'a', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 }), fila({ uid: 'b', dir: '+X', longitud: 1000, x0: 0, y0: 500, z0: 0 })], lp = layout3d(P); expect(longHasta(lp.get('a')!, lp.get('b')!)).toBeNull();
  });
  it('avisa de la distancia si los ejes se cruzan sin tocarse', () => { const E = [D[0], fila({ uid: 'b', dir: '+Y', longitud: 4000, x0: 5000, y0: -1000, z0: 200 })], l = layout3d(E); expect(longHasta(l.get('a')!, l.get('b')!)!.dist).toBeCloseTo(200); });
});
describe('Ductos 3D · arrastrar el cuerpo del tramo', () => {
  // a (+Y, 2000) → b (+X, 1500) → c (+Y, 3000): arrastrar b por Y estira a y acorta c
  const D = [fila({ uid: 'a', dir: '+Y', longitud: 2000, x0: 0, y0: 0, z0: 0 }), fila({ uid: 'b', padre: 'a', dir: '+X', longitud: 1500 }), fila({ uid: 'c', padre: 'b', dir: '+Y', longitud: 3000 })], lay = layout3d(D);
  it('solo permite el eje paralelo al tramo anterior y perpendicular al tramo', () => { expect(ejesArrastre(D, lay, 'b')).toEqual([1]); });
  it('estira el anterior y acorta el siguiente, que conserva su extremo', () => {
    const p = planArrastre(D, lay, 'b', 1, 500) as Record<string, { longitud: number }>; expect(p.a.longitud).toBe(2500); expect(p.c.longitud).toBe(2500);
    const D2 = D.map(r => ({ ...r, ...(p[r.uid] ?? {}) })), l2 = layout3d(D2); expect(l2.get('c')!.p1).toEqual(lay.get('c')!.p1);
    const q = planArrastre(D, lay, 'b', 1, -500) as Record<string, { longitud: number }>; expect(q.a.longitud).toBe(1500); expect(q.c.longitud).toBe(3500);
  });
  it('rechaza lo que dejaría un tramo por debajo del mínimo o con ejes no válidos', () => {
    expect(planArrastre(D, lay, 'b', 1, -1980)).toMatch(/menos de 50/); expect(planArrastre(D, lay, 'b', 2, 100)).toMatch(/eje no es válido/);
  });
  it('una línea principal se mueve entera y los paralelos de su final se estiran', () => {
    const E = [fila({ uid: 'a', dir: '+X', longitud: 1500, x0: 0, y0: 0, z0: 0 }), fila({ uid: 'c', padre: 'a', dir: '+Y', longitud: 3000 })], l = layout3d(E), p = planArrastre(E, l, 'a', 1, 400) as Record<string, Record<string, number>>;
    expect(p.a.y0).toBe(400); expect(p.c.longitud).toBe(2600);
  });
});
