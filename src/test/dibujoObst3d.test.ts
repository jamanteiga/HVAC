import { describe, it, expect } from 'vitest';
import { generaObstaculos, copiaGrupo, PARAMS_DEF, type ParamsObst } from '../engine/dibujoObst3d';
const P: ParamsObst = { ...PARAMS_DEF };
describe('dibujo de obstáculos', () => {
  it('plancha: espesor en el eje más plano, material AH36', () => {
    const [o] = generaObstaculos('plancha', [[0, 0, 100], [2000, 1000, 100]], { ...P, esp: 12 });
    expect(o.a).toEqual([0, 0, 94]); expect(o.b).toEqual([2000, 1000, 106]); expect(o.material).toBe('AH36'); expect(o.tipo).toBe('estructura'); expect(o.atravesable).toBe(true);
  });
  it('refuerzo: alma de 8 mm que cuelga bajo la línea y ala a 90° debajo', () => {
    const r = generaObstaculos('refuerzo', [[0, 0, 0], [3000, 0, 0]], { ...P, almaH: 200, almaE: 8, alaW: 100, alaE: 10, material: 'DH36' });
    expect(r).toHaveLength(2); expect(r[0].a).toEqual([0, -4, -200]); expect(r[0].b).toEqual([3000, 4, 0]); expect(r[1].a).toEqual([0, -50, -210]); expect(r[1].b).toEqual([3000, 50, -200]); expect(r[0].material).toBe('DH36');
  });
  it('tubería poligonal: un cilindro por tramo; el oblicuo se marca', () => {
    const r = generaObstaculos('tuberia', [[0, 0, 0], [1000, 0, 0], [1000, 500, 500]], { ...P, d: 150, ais: 30 });
    expect(r).toHaveLength(2); expect(r[0].forma).toBe('cilindro'); expect(r[0].d).toBe(150); expect(r[0].inclinado).toBeUndefined(); expect(r[1].inclinado).toBe(true);
  });
  it('bandeja: ancho en horizontal y alto en vertical', () => {
    const [o] = generaObstaculos('bandeja', [[0, 0, 2000], [4000, 0, 2000]], { ...P, ancho: 300, alto: 60 });
    expect(o.a).toEqual([0, -150, 1970]); expect(o.b).toEqual([4000, 150, 2030]);
  });
  it('copias cada X mm', () => {
    const r = generaObstaculos('refuerzo', [[0, 0, 0], [3000, 0, 0]], P), todo = [...r, ...copiaGrupo(r, r[0].grupo!, 3, 600, [1, 0, 0])];
    expect(todo).toHaveLength(8); expect(todo[2].a[0]).toBe(600); expect(todo[6].a[0]).toBe(1800); expect(new Set(todo.map(o => o.grupo)).size).toBe(4);
  });
});
