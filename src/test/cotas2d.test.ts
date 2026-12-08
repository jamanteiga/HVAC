import { describe, it, expect } from 'vitest';
import * as G from '../engine/escena3d';
import { vistasDe } from '../io/plano2d';
import { coordsCadena, circulosDe, resumenTaladros, tablaPiezas } from '../io/cotas2d';

const brida = G.escenaBridaCircular({ De: 400, Di: 200, Db: 300, n: 8, t: 10, dTal: 14, dDucto: 200 });
describe('cotas 2D', () => {
  it('cadena: incluye los extremos y descarta cotas sin sitio para el texto', () => {
    const segs = [0, 100, 100.5, 300].map(x => ({ a: [x, 0] as [number, number], b: [x, 50] as [number, number], vis: true }));
    const c = coordsCadena(segs, 'x', 0, 300, 0.1);
    expect(c[0]).toBe(0); expect(c[c.length - 1]).toBe(300); expect(c).toContain(100); expect(c).not.toContain(100.5);
    expect(coordsCadena(segs, 'x', 0, 300, 0.001)).toEqual([0, 300]);
  });
  it('brida: Ø exterior, Ø interior y 8 taladros Ø14 en el eje Z', () => {
    const cs = circulosDe(brida);
    expect(cs.some(c => c.tipo === 'ext' && c.d === 400)).toBe(true);
    const t = resumenTaladros(cs); expect(t).toHaveLength(1); expect(t[0]).toMatchObject({ n: 8, d: 14 });
  });
  it('la vista de alzado ve de frente el eje Z', () => {
    const v = vistasDe(brida); expect(v.map(x => x.eje)).toEqual(['z', 'x', 'y', null]);
    const cadena = coordsCadena(v[1].segs, 'x', v[1].minX, v[1].maxX, 1); expect(cadena.length).toBeGreaterThanOrEqual(2);
  });
  it('tabla de piezas: todas las piezas con sus dimensiones', () => {
    const t = tablaPiezas(brida); expect(t).toHaveLength(brida.piezas.length);
    expect(t.map(x => x.dims).join(' ')).toMatch(/8 taladros Ø14/); t.forEach(x => expect(x.dims.length).toBeGreaterThan(0));
  });
});

describe('coordsCadena: tramo estrecho entre dos largos', () => {
  it('acota el cordón de 10 mm (60·30·10·30·60) en vez de fundirlo con el encastre', () => {
    const v = (x: number): { a: [number, number]; b: [number, number]; vis: boolean } => ({ a: [x, 0], b: [x, 100], vis: true });
    expect(coordsCadena([0, 60, 90, 100, 130, 190].map(v), 'x', 0, 190, 0.2)).toEqual([0, 60, 90, 100, 130, 190]);
  });
});
