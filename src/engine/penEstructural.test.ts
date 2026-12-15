import { describe, it, expect } from 'vitest';
import { peDClase, peDDiametros, penetracionEstructural, peCumple, PE_ESPESORES } from './m6extra';
import { escenaPenEstructural } from './escena3d_b';

describe('Penetración estructural (6.7)', () => {
  it('lista de espesores: 0,5; 1; 1,5; 2; 3 … 25', () => { expect(PE_ESPESORES.slice(0, 5)).toEqual([0.5, 1, 1.5, 2, 3]); expect(PE_ESPESORES.at(-1)).toBe(25); expect(PE_ESPESORES).toHaveLength(27); });
  it('d por clase y espesor', () => {
    expect([peDClase(1, 25), peDClase(1, 60), peDClase(1, 100), peDClase(1, 101)]).toEqual([50, 120, 200, 200]);
    expect([peDClase(2, 25), peDClase(2, 40), peDClase(2, 50), peDClase(2, 51)]).toEqual([50, 80, 100, 100]);
    expect(peDClase(3, 10)).toBe(50); expect(peDClase(1, 0)).toBeNull();
  });
  it('d por diámetros', () => {
    expect(peDDiametros('2PNR', { D1: 200, D2: 300 })).toBe(250);
    expect(peDDiametros('2PR', { D1: 200, D2: 400 })).toBe(300);
    expect(peDDiametros('1PNR1PR', { DNI: 300 })).toBe(150);
    expect(peDDiametros('2PNR', { D1: 200 })).toBeNull();
  });
  it('d mínima: rige el mayor de clase, 50 mm y diámetros', () => {
    const a = penetracionEstructural({ clase: 1, e: 10, par: '2PNR', D1: 200, D2: 300 })!;
    expect(a).toMatchObject({ dMin: 250, rige: 'diámetros', estricta: true });
    const b = penetracionEstructural({ clase: 2, e: 10, par: '2PR', D1: 40, D2: 40 })!;
    expect(b).toMatchObject({ dMin: 50, rige: 'clase', estricta: false });
    expect(peCumple(a, 250)).toBe(false); expect(peCumple(a, 251)).toBe(true); expect(peCumple(b, 50)).toBe(true); expect(peCumple(b, 49)).toBe(false);
  });
  it('escena: dos pasos separados d y unidos por el elemento estructural', () => {
    const e = escenaPenEstructural({ e: 10, D1: 200, D2: 300, d: 251 })!;
    const c = e.piezas.filter(p => p.k === 'cil') as { c: [number, number, number]; d: number }[];
    const [p1, p2] = c; expect(p2.c[0] - p1.c[0] - (p1.d + p2.d) / 2).toBeCloseTo(251, 6);
  });
});
