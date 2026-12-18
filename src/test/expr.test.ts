import { describe, it, expect } from 'vitest';
import { evalExpr, esOperacion } from '../engine/expr';
describe('evalExpr', () => {
  it('opera', () => {
    expect(evalExpr('1000-200')).toBe(800); expect(evalExpr('560/2')).toBe(280); expect(evalExpr('(3+2)*100')).toBe(500);
    expect(evalExpr('2*(1500-300)/4')).toBe(600); expect(evalExpr('1,5*2')).toBe(3); expect(evalExpr('-5+2')).toBe(-3); expect(evalExpr('2^3')).toBe(8); expect(evalExpr('2x3')).toBe(6);
  });
  it('rechaza lo no válido', () => { expect(evalExpr('1+')).toBeNull(); expect(evalExpr('abc')).toBeNull(); expect(evalExpr('(1+2')).toBeNull(); expect(evalExpr('1/0')).toBeNull(); expect(evalExpr('alert(1)')).toBeNull(); });
  it('distingue operación de número', () => { expect(esOperacion('1000-200')).toBe(true); expect(esOperacion('-5')).toBe(false); expect(esOperacion('12,5')).toBe(false); expect(esOperacion('(1+2)')).toBe(true); });
});
