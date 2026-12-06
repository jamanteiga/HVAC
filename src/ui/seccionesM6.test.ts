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

describe('i18n', () => {
  it('traduce plantillas con números y títulos con número delante', async () => {
    const { tr } = await import('../i18n');
    expect(tr('Plenum MBB, ØDN160 (22A)', 'en')).toBe('MBB plenum, ØDN160 (22A)');
    expect(tr('6.8 · Difusores', 'en')).toBe('6.8 · Diffusers');
    expect(tr('6.8 · Difusores', 'gl')).toBe('6.8 · Difusores');
    expect(tr('Codo 45', 'en')).toBe('Elbow 45');
    expect(tr('Texto que no existe', 'en')).toBe('Texto que no existe');
  });
});
