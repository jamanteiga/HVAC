import { describe, it, expect } from 'vitest';
import { compatFicha, compDeSub } from './compat';

describe('compatFicha', () => {
  it('componente existente para el tipo', () => {
    const r = compatFicha('codos', 'espiro', null); expect(r?.estado).toBe('si');
  });
  it('sin ficha para el tipo', () => {
    expect(compatFicha('codos', 'espiroAc', null)?.estado).toBe('no');
  });
  it('ØDN fuera de serie', () => {
    const r = compatFicha('valvulas', 'espiro', 99999); expect(r?.estado).toBe('sinDN'); expect(r?.serie?.length).toBeGreaterThan(0);
  });
  it('apartados sin componente no se comprueban; transiciones usa reducciones', () => {
    expect(compatFicha('notasGen', 'espiro')).toBeNull();
    expect(compDeSub('transiciones')?.id).toBe('reducciones');
  });
});
