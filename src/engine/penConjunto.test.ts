import { describe, it, expect } from 'vitest';
import { conjuntoPenetracion, informeConjuntoHtml } from './penConjunto';

describe('conjunto estanco de la penetración', () => {
  const base = { A: 314, h: 157, t: 8, ed: 1, fuego: false } as const;
  it('contraconducto = A − 2t + 2e y brida estanca 6.2.6 sobre A×h', () => {
    const c = conjuntoPenetracion({ ...base, tipo: 'rectE6' })!;
    expect(c.ccAncho).toBe(300); expect(c.ccAlto).toBe(143);
    expect(c.brida.B).toBe(316); expect(c.brida.C).toBe(159); expect(c.brida.D).toBe(386); expect(c.brida.E).toBe(229);
  });
  it('la contrabrida rectangular tiene el exterior de la brida estanca', () => {
    for (const tipo of ['rectE6', 'rectE5', 'rectNE'] as const) {
      const c = conjuntoPenetracion({ ...base, tipo })!;
      expect(c.contra!.D).toBeCloseTo(c.brida.D, 6); expect(c.contra!.E).toBeCloseTo(c.brida.E, 6);
    }
  });
  it('junta de 3 mm: goma en línea, fibra de vidrio en zona de fuego', () => {
    expect(conjuntoPenetracion({ ...base, tipo: 'rectE6' })!.junta).toMatchObject({ espesor: 3, material: 'Goma' });
    expect(conjuntoPenetracion({ ...base, tipo: 'rectE6', fuego: true })!.junta.material).toMatch(/Fibra de vidrio/);
  });
  it('circular y espirotubo: exterior = lado menor de la brida estanca; pide diámetro', () => {
    expect(conjuntoPenetracion({ ...base, tipo: 'circE' })!.avisos.join(' ')).toMatch(/diámetro/);
    const c = conjuntoPenetracion({ ...base, tipo: 'circE', dDucto: 140 })!;
    expect(c.contra!.De).toBeCloseTo(c.brida.E, 6);
    const e = conjuntoPenetracion({ ...base, tipo: 'espiro', dDucto: 100 })!; expect(e.contra!.ficha).toBe('6.2.1');
  });
  it('sin datos válidos → null y el informe se genera', () => {
    expect(conjuntoPenetracion({ ...base, A: 0, tipo: 'rectE6' })).toBeNull();
    const c = conjuntoPenetracion({ ...base, tipo: 'rectE6' })!;
    const h = informeConjuntoHtml({ L: 2394, H: 470, t: 8, ed: 1, pens: [{ i: 0, X: 876, A: 314, h: 157, tipo: 'rectE6', fuego: false, c }] });
    expect(h).toContain('Penetración 1'); expect(h).toContain('300 × 143'); expect(h).toContain('Goma');
  });
});
