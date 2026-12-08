import { describe, it, expect } from 'vitest';
import { disponibles, validarLinea, unionEntre, parseDim } from '../engine/compat';

describe('compat', () => {
  it('parseDim', () => { expect(parseDim('Ø225')).toEqual({ t: 'circ', d: 225 }); expect(parseDim('400x300')).toEqual({ t: 'rect', a: 400, b: 300 }); expect(parseDim('')).toBeNull(); });
  it('búsqueda por ØDN: espiro aislado Ø225 sin damper (serie 80–315 sí) ni codo aislado fuera de serie', () => {
    const d = disponibles('espiroAis', 224); const g = (id: string) => d.find(x => x.comp.id === id)!;
    expect(g('conducto').estado).toBe('si'); expect(g('valvulas').estado).toBe('no');
    expect(disponibles('espiroAis', 225).find(x => x.comp.id === 'conducto')!.texto).toMatch(/Ø224/);
    expect(disponibles('espiroAis', 999).find(x => x.comp.id === 'conducto')!.estado).toBe('sinDN');
  });
  it('uniones', () => { expect(unionEntre('espiro', 'estanco')[0]).toBe('no'); expect(unionEntre('rect', 'rectEst')[0]).toBe('si'); });
  it('línea: damper circular con masa y COPIC; avisos en rectangular', () => {
    const r = validarLinea('espiro', [{ kind: 'ducto', dim: '200', dim2: '' }, { kind: 'damper', dim: '', dim2: '' }]);
    expect(r.filas[1].copic).not.toBe(''); expect(r.masaTotal).toBeGreaterThan(0); expect(r.avisos).toBe(0);
    const q = validarLinea('rect', [{ kind: 'ducto', dim: '400x300', dim2: '' }, { kind: 'valvula', dim: '', dim2: '' }]);
    expect(q.filas[1].avisos.length).toBeGreaterThan(0);
  });
  it('transición exige cambio de forma', () => {
    const r = validarLinea('espiro', [{ kind: 'transicion', dim: '200', dim2: '300', largo: 400 } as never]);
    expect(r.filas[0].avisos.join(' ')).toMatch(/cambiar de forma/);
  });
});
