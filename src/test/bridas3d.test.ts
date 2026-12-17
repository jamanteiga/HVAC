import { describe, it, expect } from 'vitest';
import { bridaDeSub, contrabridaDe, diferenciasPar, penetracion2De, taladros } from '../engine/bridas3d';

describe('bridas estancas / contrabrida', () => {
  const t = { forma: 'circ' as const, d: 400, a: 400, h: 400, espiro: true };
  it('contrabrida no estanca adopta De, Db, n y taladro de la estanca', () => {
    const est = bridaDeSub(t, 'brCirc2'), no = bridaDeSub(t, 'brCirc1');
    expect(est.estanca).toBe(true); expect(no.estanca).toBe(false);
    const cb = contrabridaDe(est, no);
    expect(diferenciasPar(est, cb)).toEqual([]);
    expect(cb.Di).toBe(no.Di);
  });
  it('rectangular: patrón coincide', () => {
    const r = { forma: 'rect' as const, d: 0, a: 600, h: 400, espiro: false };
    const est = bridaDeSub(r, 'brRect2'), cb = contrabridaDe(est, bridaDeSub(r, 'brRect1'));
    expect(diferenciasPar(est, cb)).toEqual([]);
    expect(taladros(cb).length).toBe(cb.n);
  });
  it('anillo 8.2 desde medidas del ducto', () => {
    const p = penetracion2De({ forma: 'rect', d: 0, a: 600, h: 400, espiro: false }, 8)!;
    expect(p.cExt).toBe(616); expect(p.dExt).toBe(416); expect(p.L).toBeGreaterThanOrEqual(208); expect(p.brida.estanca).toBe(true);
    const c = penetracion2De({ forma: 'circ', d: 300, a: 300, h: 300, espiro: false }, 8)!; expect(c.cExt).toBe(316);
  });
});
