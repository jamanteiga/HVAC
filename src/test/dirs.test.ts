import { describe, it, expect } from 'vitest';
import { layout3d } from '../engine/ductos3d';
describe('Sentidos de la nave', () => {
  it('cada sentido lleva el tramo al eje correcto desde su punto de inserción', () => {
    const esperado: Record<string, number[]> = { '+X': [1000, 0, 0], '-X': [-1000, 0, 0], '+Y': [0, 1000, 0], '-Y': [0, -1000, 0], '+Z': [0, 0, 1000], '-Z': [0, 0, -1000] };
    for (const [d, v] of Object.entries(esperado)) {
      const t = [...layout3d([{ uid: 'a', codigo: '1', dir: d, longitud: 1000, x0: 0, y0: 0, z0: 0 }] as never[]).values()][0];
      expect(t.p0).toEqual([0, 0, 0]); expect(t.p1.map(x => Math.round(x))).toEqual(v);
    }
  });
});
