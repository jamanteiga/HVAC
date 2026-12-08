import { describe, it, expect } from 'vitest';
import { secuenciaConjunto } from './AsistenteConjunto';

describe('secuenciaConjunto', () => {
  it('ducto + bridas alrededor del damper + ducto', () => {
    const e = secuenciaConjunto(['damper'], '200', true);
    expect(e.map(x => x.kind)).toEqual(['ducto', 'brida', 'damper', 'brida', 'ducto']); expect(e[0].dim).toBe('200');
  });
  it('sin selección: dos tramos de ducto', () => { expect(secuenciaConjunto([], '300', true).map(x => x.kind)).toEqual(['ducto', 'ducto']); });
  it('sin bridas y varios elementos', () => {
    expect(secuenciaConjunto(['codo', 'damper'], '200', false).map(x => x.kind)).toEqual(['ducto', 'codo', 'ducto', 'damper', 'ducto']);
  });
});
