import { describe, it, expect } from 'vitest';
import { cfgRejillaDeCalc, ductoDeRejilla, fondoRej } from '../engine/rejImp';
describe('rejilla de impulsión: inserción', () => {
  it('ducto posterior = (L−5)×(H−5)', () => { expect(ductoDeRejilla(250, 150)).toEqual({ a: 245, b: 145 }); });
  it('fondo 33 / 69', () => { expect(fondoRej(false)).toBe(33); expect(fondoRej(true)).toBe(69); });
  it('config por defecto', () => { const c = cfgRejillaDeCalc({})!; expect(c.L).toBe(250); expect(c.H).toBe(150); expect(c.des).toContain('250x150'); });
  it('circular → null', () => { expect(cfgRejillaDeCalc({ 'rimp.fam': 'circ' })).toBeNull(); });
});
