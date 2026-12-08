import { describe, it, expect } from 'vitest';
import * as X from '../engine/m6extra';
describe('hojas 17–34', () => {
  it('17Y-1', () => { expect(X.sopSeparacionMax(3)).toBe(2100); expect(X.sopSeparacionMax(4)).toBe(1500); expect(X.sopSeparacionMax(5)).toBe(1200); expect(X.sopSeparacionMax(6)).toBeNull(); });
  it('nº soportes', () => { expect(X.sopNumero(4200, 2100)).toEqual({ vanos: 2, soportes: 3 }); expect(X.sopNumero(4201, 2100)!.vanos).toBe(3); });
  it('17X-2', () => {
    expect(X.sopTipo({ clase: 'normal', estanco: false, dim: 200 })!.tipo).toMatch(/Tipo 4/);
    expect(X.sopTipo({ clase: 'normal', estanco: false, dim: 400 })!.tipo).toBe('Tipo 1');
    expect(X.sopTipo({ clase: 'normal', estanco: true, dim: 150 })!.tipo).toMatch(/Tipo 4/);
    expect(X.sopTipo({ clase: 'normal', estanco: true, dim: 200 })!.tipo).toBe('Tipo 3');
    expect(X.sopTipo({ clase: 'bridas', estanco: true, dim: 0 })!.tipo).toMatch(/Tipo 5/);
  });
  it('ángulos', () => { expect(X.sopAngulo(27)).toBe(25); expect(X.sopAngulo(90)).toBe(30); expect(X.sopAngulo(4)).toBeNull(); expect(X.sopAdmite0o5(399)).toBe(true); expect(X.sopAdmite0o5(400)).toBe(false); });
  it('19A', () => { const w = X.weatherAirLift({ H: 300, C: 400, Q: 1800 }); expect(w.Bmin).toBe(325); expect(w.Lmin).toBe(500); expect(w.areaEmin).toBeCloseTo(0.1, 6); });
  it('28A-2', () => { expect(X.filtroEMC({ kind: 'circ', D1: 200 })).toEqual({ D2: 198 }); expect(X.filtroEMC({ kind: 'rect', C: 300, E: 200, R1: 20 })).toEqual({ A: 298, B: 198, R2: 19 }); });
  it('29J-1', () => { expect(X.cfEspesor(300)).toBe(3); expect(X.cfEspesor(301)).toBe(4); expect(X.cfEspesor(530)).toBe(4); expect(X.cfEspesor(531)).toBe(5); });
  it('29A–G', () => {
    expect(X.cfDetalle('mamparoA', 0.02)!.hoja).toMatch(/29A/); expect(X.cfDetalle('mamparoA', 0.05)!.hoja).toMatch(/29B/); expect(X.cfDetalle('mamparoA', 0.1)!.compuerta).toBe(true);
    expect(X.cfDetalle('cubiertaA', 0.01)!.hoja).toMatch(/29D/); expect(X.cfDetalle('cubiertaA', 0.05)!.hoja).toMatch(/29E/); expect(X.cfDetalle('cubiertaA', 0.1)!.hoja).toMatch(/29F/);
    expect(X.cfDetalle('mamparoB', 0.01)).toBeNull(); expect(X.cfDetalle('mamparoB', 0.05)!.hoja).toMatch(/29G/);
    expect(X.cfAreaCirc(160)).toBeCloseTo(0.0201, 4);
  });
  it('29K', () => { expect(X.cfAisCompuerta('A0', 150)).toMatch(/No hace falta/); expect(X.cfAisCompuerta('A60', 240)).toMatch(/1100/); expect(X.cfAisCompuerta('A60', 100)).toBeNull(); });
  it('18H', () => expect(X.manguitoSonda(true)).toEqual({ L: 50, copic: '24236052' }));
});
