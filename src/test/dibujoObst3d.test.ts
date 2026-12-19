import { describe, it, expect } from 'vitest';
import { generaObstaculos, copiaGrupo, PARAMS_DEF, type ParamsObst } from '../engine/dibujoObst3d';
const P: ParamsObst = { ...PARAMS_DEF };
import { gripsDe, gripCercano, muevePunto, trasladaObst } from '../engine/dibujoObst3d';
import { layout3d } from '../engine/ductos3d';
import { holguras, distPuntoGirada } from '../engine/obstaculos3d';
describe('dibujo de obstáculos', () => {
  it('bandeja inclinada 45°: caja girada exacta y envolvente', () => {
    const [o] = generaObstaculos('bandeja', [[0, 0, 0], [1000, 0, 1000]], { ...P, ancho: 300, alto: 60 });
    expect(o.or).toBeTruthy(); expect(o.or!.L).toBeCloseTo(1414.2, 0); expect(o.inclinado).toBe(true); expect(o.a[0]).toBeLessThan(0.5); expect(o.b[2]).toBeGreaterThan(1000);
    expect(distPuntoGirada([500, 0, 500], o.or!)).toBe(0); expect(distPuntoGirada([500, 0, 500 + 200], o.or!)).toBeGreaterThan(100);
  });
  it('la holgura de un ducto junto a una bandeja inclinada usa la caja girada, no la envolvente', () => {
    const [o] = generaObstaculos('bandeja', [[0, 0, 0], [2000, 0, 2000]], { ...P, ancho: 300, alto: 60 });
    const D = [{ uid: 'd', id: 1, bloque: '', sistema: '', forma: 'Circular', eCaudal: 1, padre: null, continuaDe: null, dir: '+X', longitud: 500, fDiam: 200, x0: 1500, y0: 0, z0: 500 }] as any, lay = layout3d(D);
    expect(holguras(D, lay, [o], 50)).toHaveLength(0); // dentro de la envolvente pero lejos de la bandeja real
    const D2 = [{ ...D[0], x0: 500, z0: 500 }] as any; expect(holguras(D2, layout3d(D2), [o], 50)).toHaveLength(1); // corta la bandeja
  });
  it('plancha: espesor en el eje más plano, material AH36', () => {
    const [o] = generaObstaculos('plancha', [[0, 0, 100], [2000, 1000, 100]], { ...P, esp: 12 });
    expect(o.a).toEqual([0, 0, 94]); expect(o.b).toEqual([2000, 1000, 106]); expect(o.material).toBe('AH36'); expect(o.tipo).toBe('estructura'); expect(o.atravesable).toBe(true);
  });
  it('plancha inclinada: 3 puntos dan plano, ancho y espesor', () => {
    const [o] = generaObstaculos('planchaInc', [[0, 0, 0], [2000, 0, 0], [1000, 1000, 1000]], { ...P, esp: 12 });
    expect(o.or!.L).toBeCloseTo(2000); expect(o.or!.W).toBeCloseTo(Math.hypot(1000, 1000)); expect(o.or!.H).toBe(12); expect(o.inclinado).toBe(true); expect(o.material).toBe('AH36');
    expect(o.or!.c[0]).toBeCloseTo(1000); expect(o.or!.c[1]).toBeCloseTo(500); expect(o.or!.c[2]).toBeCloseTo(500);
    expect(generaObstaculos('planchaInc', [[0, 0, 0], [2000, 0, 0], [500, 0, 0]], P)).toEqual([]); // tres puntos alineados: sin plano
  });
  it('refuerzo: alma de 8 mm que cuelga bajo la línea y ala a 90° debajo', () => {
    const r = generaObstaculos('refuerzo', [[0, 0, 0], [3000, 0, 0]], { ...P, almaH: 200, almaE: 8, alaW: 100, alaE: 10, material: 'DH36' });
    expect(r).toHaveLength(2); expect(r[0].a).toEqual([0, -4, -200]); expect(r[0].b).toEqual([3000, 4, 0]); expect(r[1].a).toEqual([0, -50, -210]); expect(r[1].b).toEqual([3000, 50, -200]); expect(r[0].material).toBe('DH36');
  });
  it('tubería poligonal: un cilindro por tramo; el oblicuo se marca', () => {
    const r = generaObstaculos('tuberia', [[0, 0, 0], [1000, 0, 0], [1000, 500, 500]], { ...P, d: 150, ais: 30 });
    expect(r).toHaveLength(2); expect(r[0].forma).toBe('cilindro'); expect(r[0].d).toBe(150); expect(r[0].inclinado).toBeUndefined();
  });
  it('bandeja: ancho en horizontal y alto en vertical', () => {
    const [o] = generaObstaculos('bandeja', [[0, 0, 2000], [4000, 0, 2000]], { ...P, ancho: 300, alto: 60 });
    expect(o.a).toEqual([0, -150, 1970]); expect(o.b).toEqual([4000, 150, 2030]);
  });
  it('copias cada X mm', () => {
    const r = generaObstaculos('refuerzo', [[0, 0, 0], [3000, 0, 0]], P), todo = [...r, ...copiaGrupo(r, r[0].grupo!, 3, 600, [1, 0, 0])];
    expect(todo).toHaveLength(8); expect(todo[2].a[0]).toBe(600); expect(todo[6].a[0]).toBe(1800); expect(new Set(todo.map(o => o.grupo)).size).toBe(4);
  });
  it('agarres: estirar un extremo, mover todo y volver a caja recta', () => {
    const [t] = generaObstaculos('tuberia', [[0, 0, 0], [1000, 0, 0]], P); expect(gripsDe(t).map(g => g.id)).toEqual(['a', 'b', 'c']);
    expect(gripCercano(t, [900, 10, 0]).id).toBe('b'); const t2 = muevePunto(t, 'b', [2000, 0, 0]); expect(t2.b).toEqual([2000, 0, 0]); expect(t2.a).toEqual([0, 0, 0]);
    const t3 = muevePunto(t, 'c', [1000, 500, 0]); expect(t3.a).toEqual([500, 500, 0]); expect(t3.b).toEqual([1500, 500, 0]);
    const [bj] = generaObstaculos('bandeja', [[0, 0, 0], [1000, 0, 1000]], P); expect(bj.or).toBeTruthy();
    const rec = muevePunto(bj, 'b', [1000, 0, 0]); expect(rec.or).toBeUndefined(); expect(rec.inclinado).toBeUndefined(); expect(rec.b[0]).toBeCloseTo(1000);
    const mv = trasladaObst(bj, [0, 100, 0]); expect(mv.or!.c[1]).toBe(100); expect(mv.a[1]).toBeCloseTo(bj.a[1] + 100);
    const [pl] = generaObstaculos('plancha', [[0, 0, 0], [1000, 1000, 0]], P); expect(muevePunto(pl, 'b', [2000, 1000, 0]).b[0]).toBe(2000);
  });
});
