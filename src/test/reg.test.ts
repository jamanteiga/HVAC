import { describe, it, expect } from 'vitest';
import { tapaRapida, tapaIRRD, radioTapaEstanca, TAPA_IRRD, MAT_13E } from '../engine/components';
describe('juntas flexibles y tapas', () => {
  it('tapa rápida 200: 5 pernos a 72°', () => { const r = tapaRapida(200)!; expect(r.N).toBe(5); expect(r.ang).toBe(72); expect(r.N * r.ang).toBe(360); });
  it('todas las tapas rápidas cierran 360°', () => { for (const nd of [100, 125, 150, 200, 300]) { const r = tapaRapida(nd)!; expect(r.N * r.ang).toBe(360); } });
  it('IRRD-3PL: 315/350 y 400', () => { expect(tapaIRRD('315/350')!.copic).toBe('22759A33'); expect(tapaIRRD('400')!.copic).toBe('22759A34'); expect(TAPA_IRRD).toHaveLength(10); });
  it('radio tapa estanca', () => { expect(radioTapaEstanca(300, 200)).toBe(50); expect(radioTapaEstanca(1000, 800)).toBe(100); expect(radioTapaEstanca(0, 5)).toBeNull(); });
  it('materiales 13E', () => expect(MAT_13E).toHaveLength(10));
});
