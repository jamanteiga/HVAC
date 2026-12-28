// Validación masiva del cálculo de ductos (fricción, geometría, pérdida unitaria, dimensionado y pérdidas de carga acumuladas).
// Cada caso se contrasta con una referencia codificada aparte (resolución distinta de Colebrook, fórmulas de geometría reescritas, valores tabulados del aire)
// y con propiedades físicas (monotonía, mínimo del escalón, cumplimiento del objetivo). Casos pseudoaleatorios con semilla: reproducibles.
import { describe, it, expect } from 'vitest';
import { airProps } from '../engine/air';
import { colebrook, swameeJain } from '../engine/friction';
import { area, hydraulicDiameter, equivalentDiameter } from '../engine/geometry';
import { sizeDuct, unitLoss, circForFriction } from '../engine/sizing';
import { calcLosses } from '../engine/losses';
import { defaultDesign } from '../engine/defaults';
import { DEFAULT_ACCESSORIES, DEFAULT_MATERIALS } from '../engine/defaultsData';
import { calcDuct } from '../engine/ducts';
import type { LossRow, Shape, DuctRow } from '../engine/types';

let sem = 20261228; const rnd = () => { sem = (Math.imul(sem, 1103515245) + 12345) & 0x7fffffff; return sem / 0x7fffffff; };
const U = (a: number, b: number) => a + (b - a) * rnd(), LU = (a: number, b: number) => Math.exp(U(Math.log(a), Math.log(b))), pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
const cerca = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1e-300);

/** Referencia independiente: Colebrook resuelto por bisección sobre f (la implementación itera sobre x = 1/√f). */
function fRef(re: number, eps: number, dh: number): number {
  if (re < 2300) return 64 / re; const rr = eps / (3.7 * dh); let lo = 0.003, hi = 0.5;
  const g = (f: number) => 1 / Math.sqrt(f) + 2 * Math.log10(rr + 2.51 / (re * Math.sqrt(f)));   // decrece con f → raíz única
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (g(m) > 0) lo = m; else hi = m; } return (lo + hi) / 2;
}
const rhoRef = (tC: number, p: number) => p / (287.05 * (tC + 273.15));
const muRef = (tC: number) => { const T = tC + 273.15; return 1.458e-6 * T ** 1.5 / (T + 110.4); };

describe('aire: valores tabulados', () => {
  // ρ (kg/m³) y μ (Pa·s) del aire a 101325 Pa, tablas de referencia (ASHRAE / Engineering Toolbox), tolerancia 1 %
  for (const [t, rho, mu] of [[-10, 1.3413, 1.6736e-5], [0, 1.2922, 1.7161e-5], [10, 1.2467, 1.7655e-5], [20, 1.2041, 1.8135e-5], [30, 1.1644, 1.8609e-5], [40, 1.1272, 1.9066e-5], [50, 1.0924, 1.9507e-5], [80, 0.9994, 2.0897e-5]] as const)
    it(`${t} °C`, () => { const a = airProps(t); expect(cerca(a.rho, rho, 0.01)).toBe(true); expect(cerca(a.mu, mu, 0.015)).toBe(true); expect(a.nu).toBeCloseTo(a.mu / a.rho, 12); });
  for (let i = 0; i < 500; i++) it(`aire aleatorio ${i}`, () => {
    const t = U(-30, 90), p = U(70000, 110000), a = airProps(t, p); expect(cerca(a.rho, rhoRef(t, p), 1e-12)).toBe(true); expect(cerca(a.mu, muRef(t), 1e-12)).toBe(true);
    const b = airProps(t + 1, p); expect(b.rho).toBeLessThan(a.rho); expect(b.mu).toBeGreaterThan(a.mu);    // más calor: menos denso, más viscoso
    expect(airProps(t, p * 1.1).rho).toBeGreaterThan(a.rho);
  });
});

describe('Colebrook-White frente a bisección independiente', () => {
  for (let i = 0; i < 3000; i++) it(`caso ${i}`, () => {
    const re = LU(2400, 5e7), dh = LU(0.05, 2), eps = rnd() < 0.15 ? 0 : LU(1e-6, 5e-3), f = colebrook(re, eps, dh), r = fRef(re, eps, dh);
    if (eps / dh > 0.05) return;                                   // fuera del campo de validez práctico de Colebrook
    expect(cerca(f, r, 1e-6), `Re=${re} ε=${eps} Dh=${dh}: ${f} vs ${r}`).toBe(true);
    expect(f).toBeGreaterThan(0.005); expect(f).toBeLessThan(0.2);
    expect(cerca(f, swameeJain(re, eps || 1e-12, dh), 0.03) || re < 5000).toBe(true);   // Swamee-Jain ≈ Colebrook (≤ 3 %) fuera de la zona de transición
    expect(colebrook(re * 1.3, eps, dh)).toBeLessThanOrEqual(f + 1e-12);                 // f no crece con Re
    expect(colebrook(re, eps * 2 + 1e-6, dh)).toBeGreaterThan(f - 1e-12);               // f crece con la rugosidad
  });
  for (let i = 0; i < 100; i++) it(`laminar ${i}`, () => { const re = U(50, 2299); expect(colebrook(re, 1e-4, 0.1)).toBeCloseTo(64 / re, 10); });
  it('entradas inválidas', () => { expect(colebrook(0, 1e-4, 0.1)).toBeNaN(); expect(colebrook(1e5, 1e-4, 0)).toBeNaN(); expect(colebrook(-5, 1e-4, 0.1)).toBeNaN(); });
});

describe('geometría de la sección', () => {
  for (let i = 0; i < 1500; i++) it(`sección ${i}`, () => {
    const a = LU(50, 3000), b = LU(50, 3000), d = LU(50, 3000);
    const rect = { shape: 'Rectangular' as Shape, a, b }, circ = { shape: 'Circular' as Shape, d }, ov = { shape: 'Oval' as Shape, a, b };
    expect(cerca(area(rect)!, a * b / 1e6, 1e-12)).toBe(true); expect(cerca(area(circ)!, Math.PI * d * d / 4e6, 1e-12)).toBe(true);
    expect(cerca(hydraulicDiameter(rect)!, 2 * a * b / (a + b) / 1000, 1e-12)).toBe(true); expect(hydraulicDiameter(circ)).toBeCloseTo(d / 1000, 12); expect(equivalentDiameter(circ)).toBeCloseTo(d / 1000, 12);
    const De = 1.3 * (a * b) ** 0.625 / (a + b) ** 0.25 / 1000;                                          // Huebscher
    expect(cerca(equivalentDiameter(rect)!, De, 1e-12)).toBe(true);
    expect(equivalentDiameter(rect)!).toBeGreaterThanOrEqual(hydraulicDiameter(rect)! - 1e-12);          // De ≥ Dh
    expect(equivalentDiameter(rect)!).toBeLessThanOrEqual(Math.sqrt(4 * a * b / Math.PI) / 1000 * 1.0001); // y ≤ diámetro de igual área
    const mn = Math.min(a, b), mx = Math.max(a, b), Ao = (Math.PI * mn * mn / 4 + mn * (mx - mn)) / 1e6, Po = (Math.PI * mn + 2 * (mx - mn)) / 1000;
    expect(cerca(area(ov)!, Ao, 1e-12)).toBe(true); expect(cerca(hydraulicDiameter(ov)!, 4 * Ao / Po, 1e-12)).toBe(true);
    expect(area({ shape: 'Rectangular', a: a, b: 0 })).toBeNull(); expect(hydraulicDiameter({ shape: 'Circular', d: -1 })).toBeNull();
    const sw = area({ shape: 'Rectangular', a: b, b: a }); expect(cerca(sw!, area(rect)!, 1e-12)).toBe(true);   // simétrica
  });
});

describe('pérdida unitaria Darcy-Weisbach', () => {
  for (let i = 0; i < 3000; i++) it(`caso ${i}`, () => {
    const shape = pick(['Circular', 'Rectangular', 'Oval'] as const), q = LU(50, 80000), rough = LU(0.01, 3), tC = U(-10, 60), p = U(80000, 105000);
    const g = shape === 'Circular' ? { shape, d: LU(80, 2000) } : { shape, a: LU(100, 2000), b: LU(100, 2000) };
    const A = area(g)!, dh = hydraulicDiameter(g)!, v = q / 3600 / A, nu = muRef(tC) / rhoRef(tC, p), re = v * dh / nu, f = fRef(re, rough / 1000, dh), dp = f / dh * rhoRef(tC, p) * v * v / 2;
    const r = unitLoss(q, g, rough, tC, p);
    expect(cerca(r.v, v, 1e-12)).toBe(true); expect(cerca(r.re, re, 1e-9)).toBe(true); expect(cerca(r.dp, dp, 1e-5), `${shape} q=${q}: ${r.dp} vs ${dp}`).toBe(true);
    expect(unitLoss(q * 1.5, g, rough, tC, p).dp).toBeGreaterThan(r.dp);                                       // más caudal, más pérdida
    const g2 = shape === 'Circular' ? { shape, d: (g as { d: number }).d * 1.2 } : { shape, a: (g as { a: number }).a * 1.2, b: (g as { b: number }).b * 1.2 };
    expect(unitLoss(q, g2, rough, tC, p).dp).toBeLessThan(r.dp);                                               // más sección, menos pérdida
    expect(unitLoss(q, g, rough * 3, tC, p).dp).toBeGreaterThanOrEqual(r.dp - 1e-12);                          // más rugosidad, más pérdida
  });
});

describe('diámetro para una pérdida unitaria objetivo', () => {
  for (let i = 0; i < 1500; i++) it(`caso ${i}`, () => {
    const q = LU(100, 60000), R = LU(0.2, 4), rough = LU(0.02, 1), tC = U(0, 40), D = circForFriction(q, R, rough, tC);
    if (D <= 20.001 || D >= 4999.9) return;                                                                    // fuera del intervalo de búsqueda
    expect(cerca(unitLoss(q, { shape: 'Circular', d: D }, rough, tC).dp, R, 1e-6)).toBe(true);                 // cumple exactamente el objetivo
    expect(circForFriction(q * 1.4, R, rough, tC)).toBeGreaterThan(D); expect(circForFriction(q, R * 1.4, rough, tC)).toBeLessThan(D);
  });
});

describe('dimensionado (fricción, velocidad, recuperación estática)', () => {
  const base = () => ({ q: LU(150, 50000), roughness: pick([0.03, 0.09, 0.15, 0.3]), tC: U(5, 35), step: pick([5, 10, 25, 50]), ratio: pick([1, 1.5, 2, 3, 3.5]) });
  for (let i = 0; i < 2500; i++) it(`caso ${i}`, () => {
    const b = base(), shape = pick(['Circular', 'Rectangular', 'Oval'] as const), method = pick(['friccion', 'velocidad', 'recuperacion'] as const);
    const objV = U(2, 14), objR = LU(0.3, 3), inp = { ...b, shape, method, velTarget: objV, frictionTarget: objR, v1: U(8, 16), regain: U(0.5, 0.9), length: U(1, 10) };
    const r = sizeDuct(inp);
    for (const x of [r.velocity, r.dpPerM, r.re, r.f]) expect(Number.isFinite(x) && x > 0).toBe(true);
    // las medidas son múltiplos del escalón
    const ok = (x: number | null) => x == null || Math.abs(x / b.step - Math.round(x / b.step)) < 1e-9; expect(ok(r.alto) && ok(r.ancho) && ok(r.diam)).toBe(true);
    // la velocidad y la pérdida informadas son las de la sección resultante
    const g = shape === 'Circular' ? { shape, d: r.diam! } : { shape, a: r.alto!, b: r.ancho! }, u = unitLoss(inp.q, g, b.roughness, b.tC);
    expect(cerca(u.v, r.velocity, 1e-9)).toBe(true); expect(cerca(u.dp, r.dpPerM, 1e-9)).toBe(true);
    if (method === 'friccion') expect(r.dpPerM, `fricción ${shape}`).toBeLessThanOrEqual(objR * (1 + 1e-6));        // nunca supera la pérdida objetivo
    if (method === 'velocidad') expect(r.velocity, `velocidad ${shape}`).toBeLessThanOrEqual(objV * (1 + 1e-6));    // nunca supera la velocidad objetivo
    if (shape === 'Circular' && (method === 'velocidad' || method === 'friccion')) {                                  // y es el mínimo del escalón (circular)
      const menor = r.diam! - b.step; if (menor >= 20) { const um = unitLoss(inp.q, { shape: 'Circular', d: menor }, b.roughness, b.tC); expect(method === 'velocidad' ? um.v : um.dp).toBeGreaterThan(method === 'velocidad' ? objV : objR); }
    }
    if (shape === 'Rectangular' && method !== 'friccion') expect(Math.max(r.alto!, r.ancho!) / Math.min(r.alto!, r.ancho!)).toBeLessThanOrEqual(b.ratio * 1.0 + 3 * b.step / Math.min(r.alto!, r.ancho!) * b.ratio + 1e-9);
    if (method === 'velocidad') { const bigger = sizeDuct({ ...inp, velTarget: objV * 0.7 }); expect((bigger.diam ?? bigger.alto! * bigger.ancho!) >= (r.diam ?? r.alto! * r.ancho!)).toBe(true); } // menos velocidad objetivo → sección ≥
  });
  it('altura limitada: se respeta', () => { const r = sizeDuct({ method: 'velocidad', shape: 'Rectangular', q: 20000, roughness: 0.15, tC: 20, ratio: 2, step: 10, velTarget: 6, maxHeight: 400 }); expect(r.alto).toBeLessThanOrEqual(400); expect(r.note).toMatch(/Altura limitada/); });
});

describe('pérdidas de carga acumuladas en árbol', () => {
  const d = defaultDesign(), acc = DEFAULT_ACCESSORIES.filter(a => a.name.trim() !== 'Conducto' && a.k > 0), mats = DEFAULT_MATERIALS;
  for (let caso = 0; caso < 2500; caso++) it(`red ${caso}`, () => {
    const rows: LossRow[] = [], ramas = Math.floor(rnd() * 4), tC = U(10, 35);
    const tramo = (n2: number | null, n3: number | null) => {
      const shape = pick(['Circular', 'Rectangular', 'Oval'] as const), q = LU(200, 20000), mat = pick(mats), nAcc = 1 + Math.floor(rnd() * 3);
      for (let k = 0; k < nAcc; k++) rows.push({ uid: `${rows.length}`, n1: 1, n2, n3, sistema: '1', nLinea: '1', tipo: shape, accesorio: k === 0 ? 'Conducto' : pick(acc).name, caudal: q,
        alto: shape === 'Rectangular' ? Math.round(LU(150, 900)) : null, ancho: shape === 'Rectangular' ? Math.round(LU(150, 1200)) : null, ovAlto: shape === 'Oval' ? Math.round(LU(300, 900)) : null, ovAncho: shape === 'Oval' ? Math.round(LU(150, 300)) : null,
        diam: shape === 'Circular' ? Math.round(LU(100, 900)) : null, longitud: Math.round(LU(500, 20000)), material: mat.name });
    };
    tramo(null, null); for (let a = 1; a <= ramas; a++) { tramo(a, null); for (let s = 1; s <= Math.floor(rnd() * 3); s++) tramo(a, s); }
    const S = calcLosses(rows, d, DEFAULT_ACCESSORIES, DEFAULT_MATERIALS, tC), rho = rhoRef(tC, d.presion), nu = muRef(tC) / rho;
    const accK = new Map(DEFAULT_ACCESSORIES.map(a => [a.name.trim(), a.k])), rough = new Map(mats.map(m => [m.name.trim(), m.roughness]));
    // referencia por fila
    const dpRef = rows.map(r => {
      const g = r.tipo === 'Circular' ? { shape: r.tipo, d: r.diam! } : r.tipo === 'Rectangular' ? { shape: r.tipo, a: r.alto!, b: r.ancho! } : { shape: r.tipo, a: r.ovAlto!, b: r.ovAncho! };
      const A = area(g)!, dh = hydraulicDiameter(g)!, v = r.caudal! / 3600 / A, q = rho * v * v / 2;
      if (r.accesorio.trim() === 'Conducto') return fRef(v * dh / nu, rough.get(r.material.trim())! / 1000, dh) * (r.longitud! / 1000 / dh) * q;
      return accK.get(r.accesorio.trim())! * q;
    });
    S.rows.forEach((o, i) => { expect(cerca(o.dp!, dpRef[i], 1e-5), `fila ${i} ${rows[i].accesorio}`).toBe(true); expect(o.v!).toBeGreaterThan(0); expect(Number.isFinite(o.noise!)).toBe(true); });
    // acumulado: ΔP total hasta la fila = total del tramo padre + suma de las filas del propio tramo hasta ella
    const sum = new Map<string, number>(); rows.forEach((_, i) => sum.set(S.rows[i].idTramo, (sum.get(S.rows[i].idTramo) ?? 0) + dpRef[i]));
    const fin = (id: string): number => (id === 'VENTILADOR' ? 0 : fin(S.rows.find(o => o.idTramo === id)!.idPadre) + sum.get(id)!), corr = new Map<string, number>(); let max = 0;
    S.rows.forEach((o, i) => { const c = (corr.get(o.idTramo) ?? 0) + dpRef[i]; corr.set(o.idTramo, c); const esp = (o.idPadre === 'VENTILADOR' ? 0 : fin(o.idPadre)) + c; expect(cerca(o.dpTotal!, esp, 1e-5), `acumulado fila ${i}`).toBe(true); max = Math.max(max, esp); });
    expect(cerca(S.max, max, 1e-5)).toBe(true); expect(S.rows.some(o => o.isMax)).toBe(true);
    expect(S.rows.filter(o => o.isMax).every(o => cerca(o.dpTotal!, S.max, 1e-6))).toBe(true);
    S.rows.forEach(o => expect(o.dpTotal!).toBeLessThanOrEqual(S.max * (1 + 1e-9)));                                  // ningún acumulado supera el máximo
    expect(S.rows.filter(o => o.idPadre !== 'VENTILADOR').every(o => o.dpTotal! > fin(o.idPadre) - 1e-9)).toBe(true); // un ramal siempre suma por encima de su padre
  });
});

describe('velocidad y estado de cada tramo (calcDuct)', () => {
  const d = defaultDesign();
  for (let i = 0; i < 1000; i++) it(`tramo ${i}`, () => {
    const circ = rnd() < 0.5, q = rnd() < 0.1 ? null : LU(100, 40000), tipo = pick([1, 2, 3, 4] as const), vt = rnd() < 0.3 ? LU(2, 16) : null;
    const fa = Math.round(LU(100, 1500)), fb = Math.round(LU(100, 1500)), fd = Math.round(LU(100, 1200)), ea = Math.round(LU(100, 1500)), eb = Math.round(LU(100, 1500));
    const r = { uid: 'x', id: 1, sistema: 1, tipo, plenum: false, eAlto: ea, eAncho: eb, eDiam: null, eCaudal: q, forma: circ ? pick(['Circular', 'Circular-espiro'] as const) : 'Rectangular',
      fAlto: circ ? null : fa, fAncho: circ ? null : fb, fDiam: circ ? fd : null, velTeorica: vt } as unknown as DuctRow, c = calcDuct(r, d);
    const vTeor = vt ?? d.velTipos[tipo], Af = circ ? Math.PI * fd * fd / 4e6 : fa * fb / 1e6, Ae = ea * eb / 1e6;
    expect(cerca(c.velTeor, vTeor, 1e-12)).toBe(true); expect(cerca(c.qTeor!, Ae * vTeor * 3600, 1e-12)).toBe(true);
    if (q == null) { expect(c.velForan).toBe(0); expect(c.state).toBe('none'); return; }
    expect(cerca(c.velForan!, q / 3600 / Af, 1e-12)).toBe(true); expect(cerca(c.velEsq!, q / 3600 / Ae, 1e-12)).toBe(true);
    const esp = Math.abs(c.velForan! - vTeor) <= d.tolVel / 100 * vTeor ? 'equal' : c.velForan! < vTeor ? 'low' : 'high'; expect(c.state).toBe(esp);
    const De = circ ? fd : 1.3 * (fa * fb) ** 0.625 / (fa + fb) ** 0.25; expect(cerca(c.dEq!, De, 1e-12)).toBe(true);
    expect(cerca(c.velForan! * Af * 3600, q, 1e-9)).toBe(true);                                                   // continuidad: v·A = Q
  });
});
