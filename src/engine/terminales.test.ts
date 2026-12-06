import { describe, it, expect } from 'vitest';
import { concordancia, catalogoTerminales } from './terminales';
import type { DuctRow, GrilleRow } from './types';

const duct = (p: Partial<DuctRow>) => ({ forma: 'Rectangular', fAlto: null, fAncho: null, fDiam: null, ...p }) as DuctRow;
describe('concordancia ducto–terminal', () => {
  it('rectangular con rectangular: coincide en cualquier orientación', () => {
    expect(concordancia(duct({ fAlto: 300, fAncho: 200 }), { a: 200, b: 300 }).estado).toBe('ok');
    const c = concordancia(duct({ fAlto: 300, fAncho: 200 }), { a: 250, b: 300 });
    expect(c.estado).toBe('transicion'); expect(c.sub).toBe('transiciones'); expect(c.areaRel).toBeCloseTo(250 * 300 / (300 * 200), 6);
  });
  it('rectangular con cuello circular necesita transición', () => {
    const c = concordancia(duct({ fAlto: 400, fAncho: 200 }), { d: 250 }); expect(c.estado).toBe('transicion'); expect(c.texto).toContain('rectangular → circular');
  });
  it('circular: mismo Ø coincide; distinto pide reducción', () => {
    expect(concordancia(duct({ forma: 'Circular', fDiam: 200 }), { d: 200 }).estado).toBe('ok');
    expect(concordancia(duct({ forma: 'Circular', fDiam: 200 }), { d: 160 }).sub).toBe('reducciones');
  });
  it('elemento comercial circular: su Ø manda sobre el del tramo', () => {
    const c = concordancia(duct({ forma: 'Circular', fDiam: 210 }), { d: 200 }, true);
    expect(c.estado).toBe('prioridad'); expect(c.aplicarD).toBe(200);
    expect(concordancia(duct({ forma: 'Circular', fDiam: 200 }), { d: 200 }, true).estado).toBe('ok');
    expect(concordancia(duct({ forma: 'Circular', fDiam: 210 }), { d: 200 }, false).estado).toBe('transicion'); // no comercial: solo reducción
  });
  it('catálogo con dampers y válvulas', () => { const c = catalogoTerminales([]); expect(c.some(x => x.id.startsWith('DMP:') && x.comercial)).toBe(true); expect(c.some(x => x.id.startsWith('VM:'))).toBe(true); });
  it('sin medidas avisa', () => {
    expect(concordancia(duct({}), { a: 1, b: 1 }).estado).toBe('falta');
    expect(concordancia(duct({ fAlto: 1, fAncho: 1 }), {}).estado).toBe('falta');
  });
  it('el catálogo incluye rejillas con medidas y los terminales comerciales', () => {
    const g = { uid: 'x', nr: 1, idRejilla: 'R1', alto: 300, ancho: 500 } as GrilleRow;
    const c = catalogoTerminales([g, { ...g, uid: 'y', alto: null } as GrilleRow]);
    expect(c.filter(x => x.id.startsWith('G:'))).toHaveLength(1);
    expect(c.some(x => x.id === 'GS23:350') && c.some(x => x.id === 'PKA:200') && c.some(x => x.id === 'manual')).toBe(true);
  });
});
