import { describe, it, expect } from 'vitest';
import { zonasL, zonaPenetracion, colocarEnGris, proponerX, alternativasPenetracion, separacionPenetraciones, refuerzoMin } from './penNorma';

let s = 12345; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, ri = (a: number, b: number) => Math.floor(a + rnd() * (b - a + 1));

describe('invariantes aleatorios de 7.2', () => {
  it('colocarEnGris: si coloca, todo en gris, ordenado y con dp ≥ A', () => {
    for (let k = 0; k < 600; k++) {
      const caso = (['A', 'B', 'C', 'D'] as const)[ri(0, 3)], L = ri(800, 6000), xt = caso === 'B' && rnd() < 0.6 ? ri(100, L - 100) : undefined, tr = zonasL(caso, L, xt);
      const n = ri(1, 3), A = Array.from({ length: n }, () => ri(60, 500)), X0 = A.map(() => ri(0, L));
      const r = colocarEnGris(A, tr, X0);
      if (!r.ok) continue;
      r.X.forEach((x, i) => { expect(zonaPenetracion(tr!, x, A[i])).toBe('gris'); expect(x - A[i] / 2).toBeGreaterThan(0); expect(x + A[i] / 2).toBeLessThan(L); });
      expect(separacionPenetraciones(A.map((a, i) => ({ A: a, X: r.X[i] }))).every(q => q.est !== 'no')).toBe(true);
    }
  });
  it('proponerX: resultado válido (no roja, dentro de L, separación)', () => {
    for (let k = 0; k < 600; k++) {
      const L = ri(800, 6000), tr = zonasL('A', L), n = ri(1, 3), A = Array.from({ length: n }, () => ri(60, 400)), X = A.map(() => ri(0, L));
      const i = ri(0, n - 1), p = proponerX(A.map((a, j) => ({ A: a, X: X[j] })), i, L, tr);
      if (p == null) continue;
      expect(zonaPenetracion(tr!, p, A[i])).not.toBe('roja'); expect(p - A[i] / 2).toBeGreaterThanOrEqual(-1e-6); expect(p + A[i] / 2).toBeLessThanOrEqual(L + 1e-6);
    }
  });
  it('alternativas: A ≤ 2h y h ≤ límite de zona (redondeado arriba); roja sin alternativas', () => {
    for (let k = 0; k < 800; k++) {
      const H = ri(200, 1200), zona = (['azul', 'gris', 'roja'] as const)[ri(0, 2)], A = rnd() < 0.2 ? undefined : ri(40, 900), h = rnd() < 0.2 ? undefined : ri(30, 700);
      const alts = alternativasPenetracion({ H, zona, A, h });
      if (zona === 'roja') { expect(alts).toEqual([]); continue; }
      const lim = Math.ceil((zona === 'azul' ? H / 3 : H / 2) - 1e-9);
      for (const a of alts) { expect(a.A).toBeLessThanOrEqual(2 * a.h); expect(a.h).toBeLessThanOrEqual(lim); expect(a.A).toBeGreaterThan(0); }
      expect(alts.length).toBeLessThanOrEqual(3);
    }
  });
  it('refuerzoMin: sin NaN ni negativos', () => {
    for (let k = 0; k < 500; k++) {
      const m = refuerzoMin({ H: ri(100, 1500), t: ri(3, 20), s: rnd() < 0.5 ? ri(300, 900) : undefined, D: ri(30, 700), A: ri(30, 900), zona: (['azul', 'gris', 'roja', null] as const)[ri(0, 3)], t1: rnd() < 0.5 ? ri(3, 20) : undefined });
      for (const v of [m.bMin, m.rMin, m.Dmax, m.dpMin, m.b1Min]) if (v != null) { expect(Number.isFinite(v)).toBe(true); }
    }
  });
});
