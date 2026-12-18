import { describe, it, expect } from 'vitest';
import { CLIP0, planosRecorte } from '../engine/clip3d';
describe('recorte con varios planos y caja', () => {
  it('añade planos extra y 6 planos de caja', () => {
    const mn = [0, 0, 0], mx = [1000, 1000, 1000];
    expect(planosRecorte({ ...CLIP0 }, mn, mx)).toHaveLength(1);
    expect(planosRecorte({ ...CLIP0, extra: [{ plane: 'XZ', pos: 0.5, flip: false }] }, mn, mx)).toHaveLength(2);
    const c = planosRecorte({ ...CLIP0, caja: { lo: [0.2, 0.2, 0.2], hi: [0.8, 0.8, 0.8] } }, mn, mx);
    expect(c).toHaveLength(7);
    // un punto dentro de la caja queda visible (distancia ≥ 0 a todos los planos de la caja), uno fuera no
    const vis = (p: number[]) => c.slice(1).every(q => q[0] * p[0] + q[1] * p[1] + q[2] * p[2] + q[3] >= 0);
    expect(vis([500, 500, 500])).toBe(true); expect(vis([100, 500, 500])).toBe(false);
  });
});
