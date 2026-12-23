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
    expect(tr('6.8 · Difusores y rejillas', 'en')).toBe('6.8 · Diffusers and grilles');
    expect(tr('Codo 45', 'en')).toBe('Elbow 45');
    expect(tr('Texto que no existe', 'en')).toBe('Texto que no existe');
  });
});

describe('velocidad en terminal (5.4.0.1)', () => {
  it('evalVel: cumple, supera y por debajo', async () => {
    const { evalVel, CRIT_DIF, CRIT_EXT } = await import('./m6common');
    expect(evalVel(6, CRIT_DIF)).toBe('Cumple');
    expect(evalVel(7.5, CRIT_DIF)).toMatch(/NO CUMPLE/);
    expect(evalVel(3, CRIT_DIF)).toMatch(/Por debajo/);
    expect(evalVel(4.9, CRIT_EXT)).toBe('Cumple');
    expect(evalVel(5.2, CRIT_EXT)).toMatch(/supera 5/);
    expect(evalVel(null, CRIT_EXT)).toBe('');
  });
});

describe('velocidad en terminal sin aviso de mínimo', () => {
  it('por debajo del rango cumple si sinMin', async () => {
    const { evalVel, CRIT_DIF } = await import('./m6common');
    expect(evalVel(3, CRIT_DIF, true)).toBe('Cumple'); expect(evalVel(7.5, CRIT_DIF, true)).toMatch(/NO CUMPLE/);
  });
});
