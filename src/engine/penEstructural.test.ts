import { describe, it, expect } from 'vitest';
import { peDClase, peDDiametros, penetracionEstructural, peCumple, PE_ESPESORES } from './m6extra';
import { escenaPenEstructural, escenaPenProximidad } from './escena3d_b';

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
  it('paso junto a soldadura, refuerzo o unión a tope: d > D/2 en todas las clases', () => {
    for (const config of ['soldadura', 'refuerzo', 'union'] as const) {
      const r = penetracionEstructural({ clase: 2, e: 10, par: '2PNR', config, D: 300 })!;
      expect(r).toMatchObject({ dDiam: 150, dMin: 150, rige: 'diámetros', estricta: true });
      expect(peCumple(r, 150)).toBe(false); expect(peCumple(r, 151)).toBe(true);
    }
    expect(penetracionEstructural({ clase: 1, e: 10, par: '2PNR', config: 'union', D: 80 })).toMatchObject({ dMin: 50, rige: 'clase' });
    expect(penetracionEstructural({ clase: 1, e: 10, par: '2PNR', config: 'soldadura' })).toBeNull();
  });
  it('escenas de proximidad: soldadura/refuerzo/unión a distancia d del borde del paso', () => {
    for (const cfg of ['soldadura', 'refuerzo', 'union'] as const) {
      const e = escenaPenProximidad({ cfg, e: 10, D: 300, d: 175 })!, paso = e.piezas.find(p => p.k === 'cil' && p.nombre === 'Paso') as { c: number[]; d: number };
      const x = cfg === 'refuerzo' ? (e.piezas.find(p => p.k === 'barra') as { a: number[] }).a[0] : (e.piezas.find(p => p.nombre === 'Cordón de soldadura') as { c: number[] }).c[0];
      expect(paso.c[0] - paso.d / 2 - x).toBeCloseTo(175, 6);
    }
  });
});

import { penetracionEstructural as pe2, peCumple as cumple2 } from './m6extra';
describe('dp ≥ A entre dos pasos', () => {
  it('rige dp cuando A supera a la clase, 50 mm y (D1+D2)/2', () => {
    const r = pe2({ clase: 3, e: 10, par: '2PNR', D1: 100, D2: 100, A: 300, config: 'pasos' })!;
    expect(r.dA).toBe(300); expect(r.dMin).toBe(300); expect(r.rige).toBe('dp'); expect(r.estricta).toBe(false);
    expect(cumple2(r, 300)).toBe(true); expect(cumple2(r, 299)).toBe(false);
  });
  it('no se aplica a un solo paso', () => { expect(pe2({ clase: 3, e: 10, par: '2PNR', D: 200, A: 500, config: 'soldadura' })!.dA).toBeNull(); });
  it('sin A mantiene el comportamiento anterior', () => { const r = pe2({ clase: 3, e: 10, par: '2PNR', D1: 100, D2: 100, config: 'pasos' })!; expect(r.dMin).toBe(100); expect(r.rige).toBe('diámetros'); });
});
