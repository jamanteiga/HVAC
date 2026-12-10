import { describe, it, expect } from 'vitest';

import { parsearMedida, buscarPorMedida } from './buscaMedidas';
describe('búsqueda por medidas', () => {
  it('Ø200 → circular espiro con Ø200', () => { const m = parsearMedida('Ø200')!; expect(m.dn).toBe(200); expect(m.tipos).toEqual(['espiro']); });
  it('300×200 estanco → rectangular estanco', () => { const m = parsearMedida('300×200 estanco')!; expect(m.rect).toEqual([300, 200]); expect(m.tipos).toEqual(['rectEst']); });
  it('sin medida → null', () => { expect(parsearMedida('damper')).toBeNull(); });
  it('dn 315 aislado: no muestra componentes «no» y existe conducto', () => { const r = buscarPorMedida('dn 315 aislado')!; expect(r.medida.tipos).toEqual(['espiroAis']); expect(r.res.every(x => x.d.estado !== 'no')).toBe(true); expect(r.res.some(x => x.d.comp.id === 'conducto')).toBe(true); });
});

import { validarLinea, bomLinea } from './compat';
describe('línea: reglas extra y BOM', () => {
  it('tapón no puede ir seguido de más elementos', () => {
    const r = validarLinea('espiroAis', [{ kind: 'tapon', dim: '200', dim2: '' }, { kind: 'ducto', dim: '', dim2: '' }]);
    expect(r.filas[0].avisos.some(a => a.includes('cierra la línea'))).toBe(true);
  });
  it('BOM agrupa elementos iguales y suma longitud', () => {
    const r = validarLinea('espiro', [{ kind: 'ducto', dim: '200', dim2: '', largo: 1000 }, { kind: 'ducto', dim: '', dim2: '', largo: 500 }, { kind: 'brida', dim: '', dim2: '' }]);
    const b = bomLinea(r.filas); const d = b.find(x => x.nombre === 'Tramo de ducto')!;
    expect(d.cantidad).toBe(2); expect(d.longitud).toBe(1500); expect(JSON.stringify(b)).not.toMatch(/copic/i);
  });
});
