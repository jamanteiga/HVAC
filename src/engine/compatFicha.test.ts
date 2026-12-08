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

import { posicionesLado, posicionesLado4 } from './components';
describe('taladros equiespaciados', () => {
  const pasos = (a: number[]) => a.slice(1).map((x, i) => Math.round((x - a[i]) * 1000) / 1000);
  it.each([300, 372, 402, 500, 800, 1000])('lado %i: paso constante y extremos en 0 y L', L => {
    for (const f of [posicionesLado, posicionesLado4]) { const p = f(L); const d = pasos(p); expect(p[0]).toBe(0); expect(p[p.length - 1]).toBe(L); d.forEach(x => expect(Math.abs(x - d[0])).toBeLessThan(0.01)); }
  });
  it('mismo número de taladros que antes (402 con paso 120 → 5; 182 → 3)', () => { expect(posicionesLado4(402).length).toBe(5); expect(posicionesLado4(182).length).toBe(3); });
});
