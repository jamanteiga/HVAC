import { describe, it, expect } from 'vitest';
import { separacionPenetraciones, zonasTocadas, zonasL, zonaPenetracion, refuerzoPrimario, taladro, puertaZonas, unionPlanchas, empotramiento, orificioGrande, mamparoGeneral, alternativasPenetracion, proponerX, anchoCompatible, colocarEnGris, proponerSolucion } from './penNorma';

describe('zonas L/10', () => {
  it('A: rojo/azul/gris/azul/rojo', () => {
    const z = zonasL('A', 1000)!;
    expect(z.map(t => [t.zona, t.x0, t.x1])).toEqual([['roja', 0, 100], ['azul', 100, 300], ['gris', 300, 700], ['azul', 700, 900], ['roja', 900, 1000]]);
  });
  it('B con transversal en 500', () => {
    const z = zonasL('B', 1000, 500)!;
    expect(z.map(t => t.zona)).toEqual(['roja', 'azul', 'gris', 'azul', 'roja', 'azul', 'gris', 'azul', 'roja']);
    expect(z[4]).toMatchObject({ x0: 400, x1: 600 });
  });
  it('B: xt opcional (sin transversal solo extremos) y xt fuera de 0..L inválido', () => {
    const z = zonasL('B', 1000)!; expect(z.map(t => t.zona)).toEqual(['roja', 'azul', 'gris', 'azul', 'roja']);
    expect(zonasL('B', 1000, 0)).toBeNull(); expect(zonasL('B', 1000, 1000)).toBeNull();
  });
  it('la penetración toma la zona más restrictiva que toca', () => {
    const z = zonasL('A', 1000)!;
    expect(zonaPenetracion(z, 500, 300)).toBe('gris');
    expect(zonaPenetracion(z, 500, 500)).toBe('azul');
    expect(zonaPenetracion(z, 500, 1000)).toBe('roja');
  });
});
describe('refuerzo primario', () => {
  const base = { H: 600, t: 8, D: 200, A: 300, s: 600, dp: 300, de: 120, b: 100, d: 10, r: 30, zona: 'gris' as const, comp: 'ninguna' as const };
  it('cumple', () => { expect(refuerzoPrimario(base)!.est).toBe('ok'); });
  it('azul limita D a H/3', () => { const r = refuerzoPrimario({ ...base, zona: 'azul', D: 250, A: 300 })!; expect(r.Dmax).toBe(200); expect(r.est).toBe('no'); });
  it('azul cumpliendo queda condicionado (avisar a Estructuras)', () => { expect(refuerzoPrimario({ ...base, zona: 'azul', D: 150, A: 200, dp: 200, comp: 'pletina', t1: 8, b1: 40, r: 30 })!.est).toBe('cond'); expect(refuerzoPrimario({ ...base, zona: 'azul', D: 150, A: 200, dp: 200 })!.est).toBe('no'); });
  it('roja no permite', () => { expect(refuerzoPrimario({ ...base, zona: 'roja' })!.est).toBe('no'); });
  it('de entre 60 y s/5 → condicionado con corbata', () => { expect(refuerzoPrimario({ ...base, de: 80 })!.est).toBe('cond'); expect(refuerzoPrimario({ ...base, de: 50 })!.est).toBe('no'); });
  it('d negativo hasta −30 con corbata', () => { expect(refuerzoPrimario({ ...base, d: -20 })!.est).toBe('cond'); expect(refuerzoPrimario({ ...base, d: -40 })!.est).toBe('no'); });
  it('radio: D/8 con mín 25 y 0,2·D con pletina', () => {
    expect(refuerzoPrimario(base)!.rMin).toBe(25);
    expect(refuerzoPrimario({ ...base, comp: 'pletina', t1: 8, b1: 40 })!.rMin).toBe(40);
  });
  it('pletina: Sc ≥ 0,25·D·t', () => {
    const r = refuerzoPrimario({ ...base, comp: 'pletina', t1: 10, b1: 40, r: 40 })!; // Sc = 400 ≥ 0,25·200·8 = 400
    expect(r.b1Min).toBeCloseTo(40); expect(r.est).toBe('ok');
    expect(refuerzoPrimario({ ...base, comp: 'pletina', t1: 10, b1: 39, r: 40 })!.est).toBe('no');
  });
  it('alternativa exige 60×6', () => { expect(refuerzoPrimario({ ...base, comp: 'alternativa', t1: 8, b1: 50, r: 40 })!.est).toBe('no'); });
});
describe('taladros', () => {
  it('ala', () => {
    expect(taladro({ elem: 'ala', dia: 12, canto: 12, soldadura: 20, alma: 20, refuerzo: 20, rayada: false })!.est).toBe('ok');
    expect(taladro({ elem: 'ala', dia: 12, canto: 11, rayada: false })!.est).toBe('no');
    expect(taladro({ elem: 'ala', dia: 10, canto: 10, rayada: true })!.est).toBe('no');
  });
  it('marco: 25 mm a soldadura y 30 mm a refuerzo', () => {
    expect(taladro({ elem: 'marco', dia: 8, canto: 10, soldadura: 24, rayada: true })!.est).toBe('no');
    expect(taladro({ elem: 'marco', dia: 8, canto: 10, soldadura: 25, refuerzo: 30, rayada: true })!.est).toBe('ok');
  });
});
describe('mamparos, puertas, huecos y uniones', () => {
  it('puertas', () => {
    expect(puertaZonas(800, 2000)).toEqual({ L: 150, P: 300, grande: false });
    expect(puertaZonas(900, 2000)).toEqual({ L: 250, P: 500, grande: true });
  });
  it('empotramiento', () => { expect(empotramiento(2000, 3000)).toEqual({ l20: 100, l10: 200, l210: 300 }); });
  it('orificios grandes', () => { expect(orificioGrande(800, 400)!.zona).toBe('baja'); expect(orificioGrande(800, 600)!.zona).toBe('dos'); expect(orificioGrande(800, 900)!.zona).toBe('uno'); });
  it('mamparo general', () => {
    expect(mamparoGeneral({ D1: 100, D2: 200, borde: 150, refuerzo: 50, dp: 200, puntal: 200 })!.est).toBe('ok');
    expect(mamparoGeneral({ D1: 100, dp: 99 })!.est).toBe('no');
  });
  it('uniones', () => {
    expect(unionPlanchas({ dist: 60 })!.zona).toBe(1);
    expect(unionPlanchas({ dist: 20 })!.est).toBe('no');
    expect(unionPlanchas({ dist: 20, sigma: 100 })!.est).toBe('ok');
    expect(unionPlanchas({ dist: 20, tubo: 6 })!.est).toBe('ok');
    expect(unionPlanchas({ dist: 0 })!.zona).toBe(3);
  });
});

import { refuerzoMin } from './penNorma';
describe('refuerzoMin (valores calculados)', () => {
  const b = { H: 600, t: 8, s: 600, D: 200, A: 300, zona: 'gris' as const };
  it('mínimos de la norma', () => {
    const m = refuerzoMin(b);
    expect([m.dpMin, m.deMin, m.bMin, m.dMin, m.rMin, m.A2D]).toEqual([300, 120, 90, 0, 25, 400]);
    expect(m.D1Rec).toBeCloseTo(310); expect(m.est).toBe('ok'); expect(m.pletina).toBe('opcional');
  });
  it('dp, b y r se calculan con solo sus datos (sin zona ni el resto)', () => {
    expect(refuerzoMin({ A: 300 }).dpMin).toBe(300);
    expect(refuerzoMin({ H: 600 }).bMin).toBe(90);
    expect(refuerzoMin({ D: 400 }).rMin).toBe(50);
    expect(refuerzoMin({ A: 300 }).est).toBeNull();
  });
  it('de mínimo 75 mm con s pequeña', () => { expect(refuerzoMin({ ...b, s: 200 }).deMin).toBe(75); });
  it('sin s no aplican de ni d', () => {
    const m = refuerzoMin({ ...b, s: undefined });
    expect(m.conLongitudinales).toBe(false); expect(m.deMin).toBeNull(); expect(m.dMin).toBeNull(); expect(m.dpMin).toBe(300); expect(m.bMin).toBe(90);
  });
  it('azul: condicionado, pletina obligatoria; b1 = 0,25·D·t/t1', () => {
    const m = refuerzoMin({ ...b, zona: 'azul', D: 150, A: 200, t1: 10 });
    expect(m.est).toBe('cond'); expect(m.pletina).toBe('obligatoria'); expect(m.b1Min).toBeCloseTo(30); expect(m.rMinPletina).toBe(30);
  });
  it('roja inviolable y A > 2·D no cumplen', () => {
    expect(refuerzoMin({ ...b, zona: 'roja' }).est).toBe('no');
    expect(refuerzoMin({ ...b, A: 500 }).est).toBe('no');
  });
});

describe('regla 2: D ≤ H/2 (gris) y D ≤ H/3 (azul)', () => {
  const b = { H: 600, t: 8, s: 600, A: 300 };
  it('gris H/2, azul H/3', () => {
    expect(refuerzoMin({ ...b, D: 300, zona: 'gris' }).est).toBe('ok');
    expect(refuerzoMin({ ...b, D: 301, zona: 'gris' }).est).toBe('no');
    expect(refuerzoMin({ ...b, D: 200, zona: 'azul' }).est).toBe('cond');
    expect(refuerzoMin({ ...b, D: 201, zona: 'azul' }).est).toBe('no');
    expect(refuerzoMin({ ...b, D: 150, zona: 'azul' }).Dmax).toBe(200);
  });
  it('zonasTocadas: azul y gris a la vez', () => {
    const tr = zonasL('A', 1000);
    expect(zonasTocadas(tr!, 280, 100)).toEqual(['azul', 'gris']);
    expect(zonasTocadas(tr!, 500, 100)).toEqual(['gris']);
  });
});

describe('separacionPenetraciones', () => {
  it('libre = (X2−X1) − (A1+A2)/2 ≥ dp1 = A1', () => {
    const ok = separacionPenetraciones([{ A: 400, X: 500 }, { A: 300, X: 1250 }]);
    expect(ok[0].valor).toBe('400'); expect(ok[0].est).toBe('ok');
    expect(separacionPenetraciones([{ A: 400, X: 500 }, { A: 300, X: 1200 }])[0].est).toBe('no');
  });
  it('orden y datos incompletos', () => {
    expect(separacionPenetraciones([{ A: 400, X: 900 }, { A: 300, X: 500 }])[0].est).toBe('no');
    expect(separacionPenetraciones([{ A: 400, X: 500 }, { A: undefined, X: 900 }])).toHaveLength(0);
  });
});

describe('alternativasPenetracion', () => {
  it('sin valores o ya en el máximo: A = 2h, 1,75h y 1,5h', () => {
    expect(alternativasPenetracion({ H: 470, zona: 'azul' }).map(a => [a.A, a.h])).toEqual([[314, 157], [274, 157], [235, 157]]);
    expect(alternativasPenetracion({ H: 470, zona: 'azul', A: 416, h: 216 }).map(a => [a.A, a.h])).toEqual([[314, 157], [274, 157], [235, 157]]);
  });
  it('siguen los valores actuales: 200 x 100 llega al máximo pasando por dos intermedios', () => {
    const r = alternativasPenetracion({ H: 470, zona: 'azul', A: 200, h: 100 });
    expect(r).toHaveLength(3); expect(r[0]).toMatchObject({ A: 314, h: 157 });
    expect(r[1].A).toBeGreaterThan(r[2].A); expect(r[2].A).toBeGreaterThan(200);
    r.forEach(a => { expect(a.A).toBeLessThanOrEqual(2 * a.h); expect(a.h).toBeLessThanOrEqual(157); });
  });
  it('cambian al modificar la medida', () => {
    const a = alternativasPenetracion({ H: 470, zona: 'azul', A: 200, h: 100 }), b = alternativasPenetracion({ H: 470, zona: 'azul', A: 250, h: 130 });
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(b));
  });
  it('con ducto: del hueco justo (ancho+2t−2e) al máximo de la norma, pasando por una holgura intermedia', () => {
    const r = alternativasPenetracion({ H: 600, zona: 'gris', ducto: { A: 316, h: 216 } });
    expect(r).toHaveLength(3);
    expect(r[0]).toMatchObject({ A: 316, h: 216, nombre: 'Ajustado al ducto' });
    expect(r[r.length - 1]).toMatchObject({ A: 600, h: 300 });
    r.forEach(a => { expect(a.A).toBeGreaterThanOrEqual(316); expect(a.h).toBeGreaterThanOrEqual(216); expect(a.A).toBeLessThanOrEqual(2 * a.h); expect(a.fuera).toBeUndefined(); });
  });
  it('con ducto que no cabe en la zona: se avisa (fuera de norma)', () => {
    const r = alternativasPenetracion({ H: 470, zona: 'azul', ducto: { A: 616, h: 416 } });
    expect(r.every(a => a.fuera)).toBe(true); expect(r[0].A).toBe(616);
  });
  it('circular: A = h = Ø, del ducto al máximo de la zona', () => {
    const r = alternativasPenetracion({ H: 600, zona: 'azul', tipo: 'C', ducto: { A: 120, h: 120 } });
    expect(r.map(a => a.A)).toEqual([120, 160, 200]); r.forEach(a => expect(a.A).toBe(a.h));
    expect(alternativasPenetracion({ H: 300, zona: 'azul', tipo: 'C', ducto: { A: 250, h: 250 } }).every(a => a.fuera)).toBe(true);
    const s = alternativasPenetracion({ H: 600, zona: 'gris', tipo: 'C', h: 100, A: 100 }); expect(s).toHaveLength(3); expect(s[0].A).toBe(300);
  });
  it('zona gris: máximo 470 x 235; zona roja o sin H: ninguna', () => {
    expect(alternativasPenetracion({ H: 470, zona: 'gris', A: 300, h: 150 })[0]).toMatchObject({ A: 470, h: 235 });
    expect(alternativasPenetracion({ H: 470, zona: 'roja' })).toEqual([]);
    expect(alternativasPenetracion({ H: 0, zona: 'azul' })).toEqual([]);
  });
});

describe('proponerX / anchoCompatible', () => {
  const tr = zonasL('C', 2394);
  it('penetración en zona roja: X válida más cercana fuera de la roja', () => {
    const X = proponerX([{ A: 312, X: 100 }], 0, 2394, tr)!;
    expect(X).toBeGreaterThanOrEqual(239); expect(zonaPenetracion(tr!, X, 312)).not.toBe('roja');
    expect(X - 156).toBeGreaterThanOrEqual(239.4 - 1);
  });
  it('separación insuficiente: mueve hasta cumplir dp', () => {
    const pens = [{ A: 312, X: 569 }, { A: 306, X: 700 }];
    const X = proponerX(pens, 1, 2394, tr)!;
    expect(separacionPenetraciones([pens[0], { A: 306, X }]).every(r => r.est !== 'no')).toBe(true);
  });
  it('anchoCompatible detecta choque con la vecina', () => {
    const pens = [{ A: 312, X: 569 }, { A: 306, X: 1346 }];
    expect(anchoCompatible(pens, 0, 314, tr).ok).toBe(true);
    expect(anchoCompatible(pens, 0, 900, tr).ok).toBe(false);
  });
});

describe('colocarEnGris', () => {
  const tr = zonasL('C', 2394);
  it('dos penetraciones caben en el tramo gris: separación exacta dp1 = A1', () => {
    const r = colocarEnGris([314, 306], tr, [569, 1346]);
    expect(r.ok).toBe(true);
    if (r.ok) {
      r.X.forEach((x, i) => expect(zonaPenetracion(tr!, x, [314, 306][i])).toBe('gris'));
      expect((r.X[1] - r.X[0]) - (314 + 306) / 2).toBeCloseTo(314, 6);
    }
  });
  it('tres con A actuales no caben: no se reduce nada, informa', () => {
    const r = colocarEnGris([314, 306, 312], tr);
    expect(r.ok).toBe(false);
    if (!r.ok) { expect(r.caben).toBe(2); expect(r.falta).toBeGreaterThan(500); }
  });
  it('tres pequeñas: dp1 = A1 y dp2 = A2 exactos', () => {
    const r = colocarEnGris([150, 140, 130], tr, [800, 1200, 1600]);
    expect(r.ok).toBe(true);
    if (r.ok) { expect((r.X[1] - r.X[0]) - 145).toBeCloseTo(150, 6); expect((r.X[2] - r.X[1]) - 135).toBeCloseTo(140, 6); }
  });
});

describe('proponerSolucion', () => {
  const tr = zonasL('A', 2394)!;
  it('no cambia lo que ya cumple', () => {
    const r = proponerSolucion({ H: 470, L: 2394, tr, pens: [{ A: 364, h: 235, X: 1182 }] })[0];
    expect(r.cambios).toEqual([]); expect(r.ok).toBe(true); expect(r.b).toBe(70.5); expect(r.D1).toBe(164.5);
  });
  it('mueve X fuera de zona roja y recorta h al tope', () => {
    const r = proponerSolucion({ H: 470, L: 2394, tr, pens: [{ A: 300, h: 300, X: 100 }] })[0];
    expect(r.zona).not.toBe('roja'); expect(r.h).toBeLessThanOrEqual(235); expect(r.A).toBeLessThanOrEqual(2 * r.h); expect(r.ok).toBe(true);
  });
});
