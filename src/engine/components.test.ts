import { describe, it, expect } from 'vitest';

import { codoRectangular, codoGajos, derivacion, transicionCircular, transicionRectangular, transicionCircRect, codo2Radios, remache, juntaCircularNoAcustica, juntaRectNoAcustica, remachesPorFila, perfilMetu, metuIntermedias } from './components';
describe('codos', () => {
  it('rectangular: R por defecto = W y R/W = 1, con deflectores si X>44° y R/A<1,5', () => {
    const c = codoRectangular({ A: 300, B: 400, X: 90, R: null, plano: 'B', thk: 1.5, nAlabes: null });
    expect(c.R).toBe(400); expect(c.RB).toBe(1); expect(c.RW).toBe(1); expect(c.errores).toEqual([]);
    expect(c.requiere).toBe(true); expect(c.fila?.cod).toBe('02'); expect(c.N).toBe(1);
    expect(c.radios[0]).toBeCloseTo(Math.sqrt(200 * 600), 6); // media geométrica entre Ri=200 y Ro=600
    expect(c.sep.length).toBe(2); expect(c.cordon).toBe(4.5); expect(c.paso).toBe(37.5);
  });
  it('rectangular: avisos de B<A, B/A≥3,5, X fuera de rango y R/W<0,5', () => {
    expect(codoRectangular({ A: 400, B: 300, X: 90, R: null, plano: 'B', thk: null, nAlabes: null }).errores.length).toBeGreaterThan(0);
    expect(codoRectangular({ A: 100, B: 400, X: 90, R: null, plano: 'B', thk: null, nAlabes: null }).errores.join()).toContain('B/A');
    expect(codoRectangular({ A: 300, B: 400, X: 120, R: null, plano: 'B', thk: null, nAlabes: null }).errores.join()).toContain('0°');
    expect(codoRectangular({ A: 300, B: 400, X: 90, R: 150, plano: 'B', thk: null, nAlabes: null }).errores.join()).toContain('R/W');
  });
  it('álabes: mismo espesor que el codo, salvo acero > 3 mm → galvanizado de 3 mm', () => {
    expect(codoRectangular({ A: 300, B: 400, X: 90, R: null, plano: 'B', thk: 5, nAlabes: null, acero: true }).eAlabe).toBe(3);
    expect(codoRectangular({ A: 300, B: 400, X: 90, R: null, plano: 'B', thk: 5, nAlabes: null, acero: false }).eAlabe).toBe(5);
    expect(codoRectangular({ A: 300, B: 400, X: 90, R: null, plano: 'B', thk: 3, nAlabes: null, acero: true }).eAlabe).toBe(3);
  });
  it('rectangular: sin deflectores a 44° o menos', () => { expect(codoRectangular({ A: 300, B: 400, X: 44, R: null, plano: 'B', thk: null, nAlabes: null }).requiere).toBe(false); });
  it('gajos: 30° → 3 piezas a/2–a–a/2 y longitudes', () => {
    const g = codoGajos({ D: 400, Z: 30, R: null, n: null }); expect(g.n).toBe(3); expect(g.a).toBe(15);
    expect(g.piezas.map(p => p.ang)).toEqual([7.5, 15, 7.5]);
    expect(g.piezas[1].Lc).toBeCloseTo(2 * 400 * Math.tan(7.5 * Math.PI / 180), 6);
    expect(g.piezas[0].Lc * 2).toBeCloseTo(g.piezas[1].Lc, 6);
  });
  it('gajos: 90° → 5 piezas', () => { const g = codoGajos({ D: 400, Z: 90, R: 600, n: null }); expect(g.n).toBe(5); expect(g.a).toBe(22.5); });
});

describe('derivacion', () => {
  it('rectangular-rectangular a 45°', () => {
    const r = derivacion({ tipo: 'rr', X: 45, A: 300, B: 400, A1: 200, B1: 250 });
    expect(r.largo).toBeCloseTo(200 / Math.sin(Math.PI / 4), 6); expect(r.x0).toBeCloseTo(150, 6);
    expect(r.relArea).toBeCloseTo(50000 / 120000, 6); expect(r.errores).toEqual([]); expect(r.avisos).toEqual([]); expect(r.ok).toBe(true);
  });
  it('avisa si X≠45 y da error si no cabe o X fuera de rango', () => {
    expect(derivacion({ tipo: 'rc', X: 60, A: 300, B: 400, D3: 200 }).avisos.length).toBe(1);
    expect(derivacion({ tipo: 'rc', X: 45, A: 300, B: 150, D3: 200 }).errores.length).toBe(1);
    expect(derivacion({ tipo: 'cc', X: 95, D1: 400, D3: 200 }).errores.length).toBe(1);
    expect(derivacion({ tipo: 'cc', X: 45, D1: 200, D3: 300 }).ok).toBe(false);
  });
  it('reducción: L mínima y semiángulo', () => {
    const r = derivacion({ tipo: 'ccr', X: 45, D1: 400, D2: 300, D3: 200, L: 700 });
    expect(r.Dm).toBe(350); expect(r.alfa).toBeCloseTo(Math.atan(100 / 2 / 700) * 180 / Math.PI, 6);
    expect(r.errores.length).toBe(0); expect(derivacion({ tipo: 'ccr', X: 45, D1: 400, D2: 300, D3: 200, L: 100 }).errores.length).toBe(1);
  });
});

describe('transiciones y codo de dos radios', () => {
  it('circular excéntrica: generatrices y avisos', () => {
    const r = transicionCircular({ D1: 400, D2: 300, L: 300, X: 50 });
    expect(r.gen[0].pend).toBeCloseTo(Math.atan(0 / 300) * 180 / Math.PI + 0, 6); // dy = 50+150-200 = 0
    expect(r.gen[1].pend).toBeCloseTo(Math.atan(100 / 300) * 180 / Math.PI, 6);
    expect(r.relArea).toBeCloseTo(0.5625, 6); expect(transicionCircular({ D1: 400, D2: 300, L: 100 }).avisos.length).toBeGreaterThan(0);
  });
  it('L por defecto 150 y aviso de L<150', () => {
    expect(transicionRectangular({ A1: 300, B1: 400, A2: 200, B2: 300 }).L).toBe(150);
    expect(transicionRectangular({ A1: 300, B1: 400, A2: 200, B2: 300, L: 120 }).avisos[0]).toContain('150');
  });
  it('circular a rectangular: X por defecto centrado y error si X fuera', () => {
    const r = transicionCircRect({ D1: 300, A1: 200, B1: 400, L: 300 }); expect(r.extra.X).toBe(100); expect(r.extra.yc).toBe(0);
    expect(transicionCircRect({ D1: 300, A1: 200, B1: 400, X: 250 }).errores.length).toBe(1);
  });
  it('codo de dos radios: R2 = A + R1', () => {
    const r = codo2Radios({ A: 185, B: 300, A1: 305, R1: 87 }); expect(r.R2).toBe(272); expect(r.xc2).toBe(120); expect(r.anchoTotal).toBe(392);
    expect(codo2Radios({ A: 200, B: 300, A1: 300 }).R1).toBe(100);
  });
});

describe('juntas no acústicas (6.4)', () => {
  it('remache según materiales y espesor (tabla 2D-2)', () => {
    expect(remache('al-al', 2)).toBe('21154207'); expect(remache('al-al', 5)).toBe('21154204');
    expect(remache('ac-ac', 3)).toBe('21151301'); expect(remache('ac-ac', 4)).toBeNull(); expect(remache('ac-al', 5)).toBe('21151302'); expect(remache('ac-al', 2)).toBeNull();
  });
  it('junta circular y rectangular', () => {
    const j = juntaCircularNoAcustica(100); expect(j.De).toBe(98); expect(j.Di).toBe(102); expect(j.flexible).toBe('16832951'); expect(j.abrazadera?.copic).toBe('22112318');
    const r = juntaRectNoAcustica(300, 400); expect([r.E, r.F, r.G, r.H, r.J, r.K]).toEqual([302, 402, 300, 400, 302, 402]);
    expect(remachesPorFila(Math.PI * 98)).toBe(8);
  });
  it('METU: perfil por escalones y juntas intermedias', () => {
    expect(perfilMetu('M2', 900)).toBeNull(); expect(perfilMetu('M2', 1000)).toEqual(['M2-0,6']); expect(perfilMetu('M2', 1250)).toEqual(['M2-0,7', 'M2-0,9']);
    expect(perfilMetu('M3', 1350)).toEqual(['M3-0,8']); expect(perfilMetu('M3', 1600)).toEqual(['M3-0,9', 'M3-1,2']);
    expect(metuIntermedias(330)).toEqual({ n: 0, paso: 330 }); expect(metuIntermedias(1000).n).toBe(3);
  });
});
