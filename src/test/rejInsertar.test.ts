import { describe, it, expect } from 'vitest';
import { cfgRejillaDeCalc, ductoDeRejilla, fondoRej } from '../engine/rejImp';
describe('rejilla de impulsión: inserción', () => {
  it('ducto posterior = (L−5)×(H−5)', () => { expect(ductoDeRejilla(250, 150)).toEqual({ a: 245, b: 145 }); });
  it('fondo 33 / 69', () => { expect(fondoRej(false)).toBe(33); expect(fondoRej(true)).toBe(69); });
  it('config por defecto', () => { const c = cfgRejillaDeCalc({})!; expect(c.L).toBe(250); expect(c.H).toBe(150); expect(c.des).toContain('250x150'); });
  it('circular → null', () => { expect(cfgRejillaDeCalc({ 'rimp.fam': 'circ' })).toBeNull(); });
});
import { bomSpools } from '../ui/informes3d';
import { layout3d } from '../engine/ductos3d';
import { calcularSpoolsLim } from '../engine/spools3d';
import type { DuctRow } from '../engine/types';
describe('rejilla de impulsión: lista de materiales', () => {
  const mk = (marco: boolean) => {
    const rej = { L: 250, H: 150, aletas: 'H' as const, doble: false, acero: true, comp: false, marco, des: '21-SH 250x150' };
    const D = [{ forma: 'Rectangular', uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1500, x0: 0, y0: 0, z0: 0, fAncho: 245, fAlto: 145, eAncho: 245, eAlto: 145, aire: 'IMP', linea: '1', eCaudal: 100 },
      { forma: 'Rectangular', uid: 'b', id: 2, codigo: '1B', continuaDe: 'a', longitud: 33, fAncho: 245, fAlto: 145, eAncho: 245, eAlto: 145, aire: 'IMP', linea: '1', eCaudal: 100, comp: { kind: 'terminal', nombre: rej.des, ficha: 'Rejillas de impulsión', sub: 'rejImp', rej } }] as unknown as DuctRow[];
    const lay = layout3d(D); return bomSpools(D, lay, calcularSpoolsLim(D, lay, { maxL: 0, maxP: 0 }));
  };
  it('sin marco: hueco (L−5)×(H−5)', () => { const c = mk(false).componentes; expect(c['21-SH 250x150']).toBe(1); expect(c['Hueco libre en paramento 245×145 mm']).toBe(1); expect(Object.keys(c).some(k => k.startsWith('Marco'))).toBe(false); });
  it('con marco MM: pieza de marco y hueco L×H', () => { const c = mk(true).componentes; expect(c['Marco metálico MM 250x150']).toBe(1); expect(c['Hueco libre en paramento 250×150 mm']).toBe(1); });
});
import { bomFilas, FUERA_SPOOLS } from '../ui/informes3d';
describe('rejilla en PDF/CSV/tabla', () => {
  it('aparece en la fila «Fuera de spools» con marco MM y hueco', () => {
    const rej = { L: 250, H: 150, aletas: 'H' as const, doble: false, acero: true, comp: false, marco: true, des: '21-SH 250x150' };
    const D = [{ forma: 'Rectangular', uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 700, x0: 0, y0: 0, z0: 0, fAncho: 245, fAlto: 145, eAncho: 245, eAlto: 145, aire: 'IMP', linea: '1' }, { forma: 'Rectangular', uid: 'b', id: 2, codigo: '1B', continuaDe: 'a', longitud: 33, fAncho: 245, fAlto: 145, eAncho: 245, eAlto: 145, comp: { kind: 'terminal', nombre: rej.des, ficha: 'x', sub: 'rejImp', rej } }] as unknown as DuctRow[];
    const lay = layout3d(D), f = bomFilas(bomSpools(D, lay, calcularSpoolsLim(D, lay, { maxL: 0, maxP: 0 }))), u = f[f.length - 1];
    expect(u[0]).toBe(FUERA_SPOOLS); expect(String(u[10])).toMatch(/21-SH 250x150/); expect(String(u[10])).toMatch(/Marco metálico MM 250x150/); expect(String(u[10])).toMatch(/Hueco libre/);
  });
});
