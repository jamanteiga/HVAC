import { describe, it, expect } from 'vitest';
import { cortarTramos, masaLineal } from '../engine/tramos';

describe('corte de tramos', () => {
  it('limita por longitud: 6000 mm de espiro Ø200 → 4 tramos de 1500', () => {
    const r = cortarTramos({ tipo: 'espiro', d: 200, longitud: 6000, maxL: 1500, maxM: 80, bridasExtremos: false });
    expect(r.ok).toBe(true); expect(r.limitaPor).toBe('longitud'); expect(r.nTramos).toBe(4); expect(r.tramos[0].largo).toBe(1500);
    expect(r.nUniones).toBe(3); expect(r.nBridas).toBe(6); expect(r.nJuntas).toBe(3);
  });
  it('limita por masa: rectangular 1200×1000 (≈52 kg/m) → tramos < 1500 mm y ≤ 80 kg', () => {
    const r = cortarTramos({ tipo: 'rect', a: 1200, b: 1000, longitud: 6000, maxL: 1500, maxM: 80, bridasExtremos: true });
    expect(r.ok).toBe(true); expect(r.limitaPor).toBe('masa'); expect(r.largoMax).toBeLessThan(1500);
    r.tramos.forEach(t => expect(t.masa).toBeLessThanOrEqual(80 + 1e-9)); expect(r.tramos.reduce((s, t) => s + t.largo, 0)).toBeCloseTo(6000, 6);
  });
  it('rectangular y errores de serie o datos', () => {
    expect(masaLineal('rect', null, 400, 300)).toBeGreaterThan(0);
    const r = cortarTramos({ tipo: 'rect', a: 600, b: 400, longitud: 4000, maxL: 1500, maxM: 80, bridasExtremos: false }); expect(r.ok).toBe(true);
    r.tramos.forEach(t => expect(t.masa).toBeLessThanOrEqual(80 + 1e-9));
    expect(cortarTramos({ tipo: 'espiroAis', d: 225, longitud: 3000, maxL: 1500, maxM: 80, bridasExtremos: false }).ok).toBe(false);
    expect(cortarTramos({ tipo: 'espiro', d: 200, longitud: 0, maxL: 1500, maxM: 80, bridasExtremos: false }).ok).toBe(false);
  });
});
