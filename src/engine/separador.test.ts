import { describe, it, expect } from 'vitest';
import { calcSeparador, escenaSeparador, SEP } from './escena3d_b';
describe('Separador de agua 34A', () => {
  it('automático: C, D, m, n, X, Y coherentes', () => {
    const c = calcSeparador({ A: 1000, B: 800, R: 100 })!;
    expect(c.C).toBe(760); expect(c.D).toBe(560);
    expect(c.X).toBe(c.C - 2 * SEP.BORDE); expect(c.Y).toBe(c.D - 2 * SEP.BORDE);
    expect(c.m).toBeGreaterThanOrEqual(2); expect(c.pasoX).toBeCloseTo(c.X / (c.m - 1));
  });
  it('valores introducidos mandan sobre el automático', () => {
    const c = calcSeparador({ A: 1000, B: 800, R: 100, C: 500, D: 300, m: 5, n: 3 })!;
    expect([c.C, c.D, c.m, c.n]).toEqual([500, 300, 5, 3]); expect(c.auto.C).toBe(false);
  });
  it('escena: casco, cuatro pletinas y separador; taladros m y n', () => {
    const e = escenaSeparador({ A: 1000, B: 800, R: 100, m: 5, n: 3 })!;
    expect(e.piezas.length).toBe(6);
    const pl = e.piezas.filter(p => p.k === 'placa' && p.nombre.startsWith('Pletina')) as { agujeros?: unknown[] }[];
    expect(pl.map(p => p.agujeros?.length)).toEqual([5, 5, 3, 3]);
    expect(JSON.stringify(e)).not.toMatch(/copic|navantia|ghenova/i);
  });
});
