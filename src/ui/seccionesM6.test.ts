import { describe, it, expect } from 'vitest';
import { buscarSecciones } from './seccionesM6';
describe('buscador con comodines', () => {
  it('subcadena y comodines de Windows', () => {
    expect(buscarSecciones('mbb').some(x => x.sub === 'plenumMBB')).toBe(true);
    expect(buscarSecciones('dam*aisl').map(x => x.sub)).toContain('dmpRegAis');
    expect(buscarSecciones('22?').map(x => x.sub)).toContain('rejGS23');
    expect(buscarSecciones('pk?').map(x => x.sub)).toContain('difPKA');
    expect(buscarSecciones('*')).toEqual([]);
    expect(buscarSecciones('zzzz*qq')).toEqual([]);
  });
});
