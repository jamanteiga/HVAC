import { describe, it, expect } from 'vitest';

import { parsearMedida, buscarPorMedida } from './buscaMedidas';
describe('búsqueda por medidas', () => {
  it('Ø200 → circular espiro con Ø200', () => { const m = parsearMedida('Ø200')!; expect(m.dn).toBe(200); expect(m.tipos).toEqual(['espiro']); });
  it('300×200 estanco → rectangular estanco', () => { const m = parsearMedida('300×200 estanco')!; expect(m.rect).toEqual([300, 200]); expect(m.tipos).toEqual(['rectEst']); });
  it('sin medida → null', () => { expect(parsearMedida('damper')).toBeNull(); });
  it('dn 315 aislado: no muestra componentes «no» y existe conducto', () => { const r = buscarPorMedida('dn 315 aislado')!; expect(r.medida.tipos).toEqual(['espiroAis']); expect(r.res.every(x => x.d.estado !== 'no')).toBe(true); expect(r.res.some(x => x.d.comp.id === 'conducto')).toBe(true); });
});
