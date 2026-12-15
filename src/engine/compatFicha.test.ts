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

import { escenaBridaUnion, escenaPenetracion } from './escena3d';
describe('brida en la penetración', () => {
  it('escenaBridaUnion devuelve placas sin conducto y null sin medidas', () => {
    const e = escenaBridaUnion({ forma: 'rectangular', cExt: 401, dExt: 301, estanco: false, f: 35 });
    expect(e && e.piezas.length > 0 && e.piezas.every(p => p.nombre !== 'Conducto')).toBe(true);
    expect(escenaBridaUnion({ forma: 'circular', cExt: 0, dExt: 0, estanco: true, f: 35 })).toBeNull();
    expect(escenaBridaUnion({ forma: 'circular', cExt: 300, dExt: 300, estanco: true, f: 35 })).not.toBeNull();
  });
  it('la penetración añade dos grupos de brida', () => {
    const b = escenaBridaUnion({ forma: 'circular', cExt: 300, dExt: 300, estanco: false, f: 35 });
    const s = escenaPenetracion({ tipo: 'circular', cExt: 300, dExt: 300, thk: 1, E: null, F: null, R: null, R1: null, D3: 305, e: 3, L: 150, bridas: b });
    expect(s.piezas.filter(p => p.k === 'grupo').length).toBe(2);
  });
});

import { SECCIONES } from '../ui/seccionesM6';
import { RENDER3D } from '../ui/render3d';
describe('Juntas (apartado de primer nivel)', () => {
  it('tiene ocho fichas hijas con miniatura 3D, incluidas 2A-1, 2A-4 y los materiales 2D', () => {
    const num = SECCIONES.find(y => y.sub === 'juntas')!.num, h = SECCIONES.filter(x => x.padre === num);
    expect(h.length).toBe(8);
    expect(h.every(x => x.num.startsWith(num + '.') && RENDER3D[x.sub])).toBe(true);
    const tit = h.map(x => x.titulo).join('|');
    expect(tit).toMatch(/2A-1/); expect(tit).toMatch(/2A-4/); expect(tit).toMatch(/2A-3/); expect(tit).toMatch(/2D-1 a 2D-5/);
  });
});
