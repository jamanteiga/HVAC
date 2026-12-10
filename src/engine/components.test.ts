import { UNION_22D2, rejillaAVR, pkaRango, PKA_RANGO, velocidadCirc, avrParaCaudal } from './components';
import { describe, it, expect } from 'vitest';

import { notasConducto, PLENUM_MBB, plenumDn2, plenumMBB, DIF_PKA, difusorPKA, rejillaGS23, VALVULA_MAR, valvulaMariposa, DAMPER, damper, distanciasPRA, diafragmaRect, KOOLAIR_21SVC, koolairSeleccion, terminalRejilla, cajaSuministro, MAT_15J, REJ_SUM_NOM, REJ_EXT_NOM, difusorNoComercial, DIFUSOR_NOM, MAT_12D, chapa1A1, bellmouthCircular, bellmouthRectangular, TERM_ILKNF, TERM_ILRNU, TERM_ESNU, terminalComercial, terminalCircular, terminalRectangular, mallaRectangular, mallaRectangularDesdeEF, posicionesLado4, mallaCircular, codoSoldable, CODO_SOLD, espiroAcustico, ductoEstanco, DUCTO_ESTANCO, espiroAislado, taponMacho, taponHembra, acoplamientoHembra, acoplamientoMacho, ACOP_MACHO_DN, codoRectangular, codoGajos, derivacion, transicionCircular, transicionRectangular, transicionCircRect, codo2Radios, remache, juntaCircularNoAcustica, juntaRectNoAcustica, remachesPorFila, perfilMetu, metuIntermedias, penetracionTipo1, penetracionTipo2, penetracionTipo3, penetracionTipo45, tuboCompensacion, TUBOS_ACERO, reduccionNWT, derivacion45NWT, nwtValores, acoplamientoNWT, CODOS_ACERO, DERIV90, DERIV90_D1, deriv90D3, derivacion90Comercial, derivacion90Aislada, DERIV90A_D3, codoAislado, REDUC_HH, REDUC_HH_D1, reduccionHH, reduccionHHd2 } from './components';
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

describe('penetraciones 1, 3, 4/5 y tubos de acero', () => {
  it('tipo 2: L repartida a partes iguales a cada lado de la estructura', () => {
    const r = penetracionTipo2({ tipo: 'rectangular', c: 400, d: 250, thk: 2, e1: 10, e: 10, l: null }); expect(r.L).toBe(210); expect(r.lado).toBe(100); // 200 + e1 (det. 3D-1)
  });
  it('tipo 1 rectangular: C×D, E×F, R y R1', () => {
    const r = penetracionTipo1({ tipo: 'rectangular', c: 400, d: 250, thk: 2, gap: 10, e1: 8, e: 8 });
    expect([r.A, r.B, r.C, r.D, r.E, r.F, r.R, r.R1, r.L]).toEqual([404, 254, 414, 264, 435, 285, 50, 60.5, 100]);
  });
  it('tipo 1 circular: ØD2 y ØD3', () => {
    const r = penetracionTipo1({ tipo: 'circular', c: 200, thk: 2, gap: 10, e1: 8, e: 8 }); expect([r.D1, r.D2, r.D3]).toEqual([204, 214, 235]);
  });
  it('tipo 3: ext+160 (80 por lado, det. 3F-1) / ext+90', () => {
    const r = penetracionTipo3({ tipo: 'rectangular', c: 400, d: 250, thk: 2 }); expect([r.C, r.D, r.E, r.F, r.R]).toEqual([554, 404, 494, 344, 50]);
    expect(penetracionTipo3({ tipo: 'circular', c: 200, thk: 2 }).E).toBe(294);
  });
  it('tipos 4/5 y reducción de sección', () => {
    const r = penetracionTipo45({ tipo: 'rectangular', c: 400, d: 250, thk: 2 }); expect([r.A, r.B, r.C, r.D]).toEqual([390, 240, 409, 259]);
    expect(r.reduccion).toBeCloseTo(6.4, 1); expect(r.tipo4Valido).toBe(false);
    expect(penetracionTipo45({ tipo: 'rectangular', c: 1000, d: 800, thk: 2 }).tipo4Valido).toBe(true);
  });
  it('tubos de acero: selección y valor superior', () => {
    expect(tuboCompensacion(80, 6)).toMatchObject({ copic: '11168729' });
    expect(tuboCompensacion(100, 6.3)).toMatchObject({ copic: '11168730', e1Tabla: 6.5 });
    expect(tuboCompensacion(100, 7)).toMatchObject({ copic: '11168731' });
    expect(tuboCompensacion(125, 14)).toMatchObject({ copic: '' });
    expect(tuboCompensacion(300, 13)).toMatchObject({ copic: '11168779', e1Tabla: 14 });
    expect(tuboCompensacion(400, 14.5)).toMatchObject({ copic: '11168865' });
    expect(tuboCompensacion(80, 20)).toBe('fuera');
    for (const t of TUBOS_ACERO) expect(t.De).toBeGreaterThan(t.Di);
  });
  it('codos de acero: radio largo = 1,5 · corto', () => {
    for (const d of Object.values(CODOS_ACERO)) expect(d.largo.R).toBeCloseTo(d.corto.R * 1.5, 1);
  });
  it('conductos circulares NWT', () => {
    expect(nwtValores(125)).toEqual({ e: 0.5, a: 30 }); expect(nwtValores(160)).toEqual({ e: 0.8, a: 30 });
    const r = reduccionNWT(200, 125); expect([r.L, r.total]).toEqual([150, 30 + 10 + 150 + 10 + 30]); expect(reduccionNWT(125, 200).ok).toBe(false);
    expect(acoplamientoNWT(100).total).toBe(70);
    expect(acoplamientoNWT(250).a).toBe(30);
    const b = derivacion45NWT(200, 100); expect([b.L3, b.L2]).toEqual([220, 200]);
  });
});

describe('derivaciones comerciales de 90° (4H-1)', () => {
  it('tabla', () => {
    expect(DERIV90.length).toBe(55); expect(DERIV90_D1).toEqual([80, 100, 125, 160, 180, 200, 224, 250, 280, 300]);
    expect(derivacion90Comercial(100, 132)).toEqual({ L: 132, H: 66, m: 0.71 }); expect(derivacion90Comercial(300, 355)).toEqual({ L: 430, H: 175, m: 5.55 });
    expect(deriv90D3(80)).toEqual([112]); expect(derivacion90Comercial(80, 132)).toBeNull();
  });
});

describe('accesorios aislados (4I-1, 4J-1, 4K-1)', () => {
  it('derivación 90° aislada', () => {
    expect(derivacion90Aislada(100, 100)).toEqual({ D1: 132, D3: 132, L: 132, H: 66, m: 0.71 }); expect(DERIV90A_D3(125)).toEqual([80, 100, 125]); expect(derivacion90Aislada(80, 100)).toBeNull();
  });
  it('codos aislados', () => {
    expect(codoAislado(90, 250)).toEqual({ D: 280, L: 242, m: 3.6, copic: '22758067', rm: 250 }); expect(codoAislado(60, 300)?.L).toBe(173);
    for (const d of [100, 125, 160, 200, 250, 300]) expect(Math.abs(codoAislado(60, d)!.L - d * Math.tan(Math.PI / 6))).toBeLessThan(1);
  });
});

describe('reducciones hembra-hembra aisladas (4Ñ-1)', () => {
  it('tabla', () => {
    expect(REDUC_HH.length).toBe(45); expect(REDUC_HH_D1).toEqual([100, 125, 160, 180, 200, 224, 250, 280, 300]);
    expect(reduccionHH(100, 80)).toEqual({ D1: 132, D2: 112, L: 26, m: 0.32 }); expect(reduccionHH(300, 280)?.L).toBe(58); expect(reduccionHHd2(160)).toEqual([80, 100, 125]); expect(reduccionHH(100, 100)).toBeNull();
  });
});

describe('acoplamiento macho aislado (40-1)', () => {
  it('ØD1 y masa según tabla', () => {
    expect(acoplamientoMacho(80)).toEqual({ D1: 112, m: 0.2 });
    expect(acoplamientoMacho(180)).toEqual({ D1: 200, m: 0.41 });
    expect(acoplamientoMacho(300)).toEqual({ D1: 355, m: 1.13 });
    expect(acoplamientoMacho(90)).toBeNull();
    expect(ACOP_MACHO_DN.length).toBe(10);
  });
});

describe('acoplamiento hembra con aislamiento (4P-1)', () => {
  it('ØD1, L y masa según tabla', () => {
    expect(acoplamientoHembra(80)).toEqual({ D1: 112, L: 97, m: 0.29 });
    expect(acoplamientoHembra(224)).toEqual({ D1: 260, L: 97, m: 0.72 });
    expect(acoplamientoHembra(250)).toEqual({ D1: 280, L: 139, m: 1.13 });
    expect(acoplamientoHembra(300)).toEqual({ D1: 355, L: 139, m: 1.27 });
    expect(acoplamientoHembra(90)).toBeNull();
  });
});

describe('tapones aislados (4Q-1, 4R-1)', () => {
  it('macho: ØD, L y masa', () => {
    expect(taponMacho(80)).toEqual({ D: 112, L: 60, m: 0.22 });
    expect(taponMacho(224)).toEqual({ D: 260, L: 60, m: 0.82 });
    expect(taponMacho(250)).toEqual({ D: 280, L: 80, m: 0.96 });
    expect(taponMacho(300)).toEqual({ D: 355, L: 80, m: 1.3 });
    expect(taponMacho(90)).toBeNull();
  });
  it('hembra: ØD y masa', () => {
    expect(taponHembra(80)).toEqual({ D: 112, m: 0.23 });
    expect(taponHembra(180)).toEqual({ D: 200, m: 0.6 });
    expect(taponHembra(300)).toEqual({ D: 355, m: 1.36 });
    expect(taponHembra(90)).toBeNull();
  });
});

describe('conducto espirotubo aislado (4S-1)', () => {
  it('ØD, COPIC y masa proporcional a L', () => {
    expect(espiroAislado(80, 3000)).toMatchObject({ D: 112, M: 9, copic: 14274000, ok: true, m: 9 });
    expect(espiroAislado(100, 1500)!.m).toBeCloseTo(5.6, 6);
    expect(espiroAislado(315, 3000)).toMatchObject({ D: 355, copic: 14274010 });
    expect(espiroAislado(80, 79)!.ok).toBe(false);
    expect(espiroAislado(80, 3001)!.ok).toBe(false);
    expect(espiroAislado(80, 80)!.ok).toBe(true);
    expect(espiroAislado(90, 500)).toBeNull();
  });
});

describe('espirotubo acústico (4T-1) y ducto estanco al agua (4U-2)', () => {
  it('espirotubo acústico', () => {
    expect(espiroAcustico(80, 3000)).toMatchObject({ D: 112, M: 8.7, copic: 14274011, m: 8.7 });
    expect(espiroAcustico(300, 1500)!.m).toBeCloseTo(14.35, 6);
    expect(espiroAcustico(80, 50)!.ok).toBe(false);
    expect(espiroAcustico(315, 500)).toBeNull();
  });
  it('ducto estanco: M en kg/m ≈ π(D−e)e·7850', () => {
    expect(ductoEstanco(80, 1000)).toMatchObject({ D: 88.9, e: 3.2, copic: 11168011, m: 6.81 });
    expect(ductoEstanco(150, 2000)!.m).toBeCloseTo(36.2, 6);
    expect(ductoEstanco(200, 1000)).toBeNull();
    for (const [, D, M, e] of DUCTO_ESTANCO) expect(Math.abs(Math.PI * (D - e) * e * 7850e-6 - M) / M).toBeLessThan(0.03);
  });
});

describe('codos soldables de radio corto (4V-2, 4W-2)', () => {
  it('datos de tabla', () => {
    expect(codoSoldable(90, 80)).toMatchObject({ D: 88.9, e: 3.2, a: 114, M: 1.22, copic: '24206066' });
    expect(codoSoldable(45, 175)).toMatchObject({ D: 193.7, e: 5.6, a: 270, M: 11, copic: '24221R38' });
    expect(codoSoldable(45, 100)!.M).toBe(2.36);
    expect(codoSoldable(90, 90)).toBeNull();
  });
  it('masa teórica del codo de 90° (R = a) = valores de la tabla 4W-2', () => {
    for (const [d, , , , , , M45] of CODO_SOLD) { const c = codoSoldable(90, d)!; expect(Math.abs(c.mCalc - M45) / M45).toBeLessThan(0.03); }
  });
});

describe('malla metálica circular no comercial (8A)', () => {
  it('nº de taladros: (ØA+30)·π/150 por exceso, mínimo 3', () => {
    expect(mallaCircular(100)!.n).toBe(3);   // 130·π/150 = 2,72 → mínimo 3
    expect(mallaCircular(300)!.n).toBe(7);   // 330·π/150 = 6,91 → 7
    expect(mallaCircular(420)!.n).toBe(10);  // 450·π/150 = 9,42 → 10
    expect(mallaCircular(470)!.n).toBe(11);  // 500·π/150 = 10,47 → 11
    expect(mallaCircular(1000)!.n).toBe(22); // 21,57 → 22
    expect(mallaCircular(0)).toBeNull();
  });
});

describe('malla metálica rectangular no comercial (8B)', () => {
  it('E×F = (C+60)×(D+60) y taladros en el rectángulo (C+30)×(D+30)', () => {
    const r = mallaRectangular(300, 200)!;
    expect(r).toMatchObject({ E: 360, F: 260, M: 330, N: 230 });
    expect(r.n).toBe(2 * (r.nM + r.nN) - 4);
    expect(r.nM).toBe(posicionesLado4(330).length);
    expect(mallaRectangular(0, 100)).toBeNull();
  });
  it('desde E×F: C×D = (E−60)×(F−60)', () => {
    expect(mallaRectangularDesdeEF(360, 260)).toEqual(mallaRectangular(300, 200));
    expect(mallaRectangularDesdeEF(60, 260)).toBeNull();
  });
});

describe('terminales JA (hojas 9A y 9B)', () => {
  it('circular: ØA = L = 1,5·ØDN, n par', () => {
    const r = terminalCircular(200)!;
    expect(r.A).toBe(300); expect(r.L).toBe(300); expect(r.n % 2).toBe(0); expect(r.n).toBe(Math.ceil(Math.PI * 330 / 150) % 2 ? Math.ceil(Math.PI * 330 / 150) + 1 : Math.ceil(Math.PI * 330 / 150));
    expect(r.x).toBeCloseTo(Math.atan(50 / 300) * 180 / Math.PI, 6);
    expect(terminalCircular(0)).toBeNull();
  });
  it('rectangular: C = 1,23·A, D = 1,23·B por exceso; L = 1,5·DN equivalente', () => {
    const r = terminalRectangular(400, 300)!;
    expect(r.C).toBe(492); expect(r.D).toBe(369);
    expect(r.L).toBe(Math.ceil(1.5 * 1.3 * Math.pow(120000, 0.625) / Math.pow(700, 0.25)));
    expect(r.n).toBe(2 * (r.nM + r.nN) - 4);
    expect(terminalRectangular(300, 400)).toBeNull();
  });
});

describe('terminales comerciales LINDAB (hoja 21)', () => {
  it('tablas completas y búsqueda por DN', () => {
    expect(TERM_ILKNF.length).toBe(8); expect(TERM_ILRNU.length).toBe(12); expect(TERM_ESNU.length).toBe(12);
    expect(terminalComercial(TERM_ILKNF, 500)).toMatchObject({ A: 715, L: 187, a: 80, e: 0.7, copic: '22759607' });
    expect(terminalComercial(TERM_ESNU, 355)!.A).toBe(370);
    expect(terminalComercial(TERM_ILRNU, 300)!.copic).toBe('22759629');
    expect(terminalComercial(TERM_ILKNF, 80)).toBeNull();
  });
  it('ØA > ØDN1 y L > a en todas las filas', () => {
    [...TERM_ILKNF, ...TERM_ILRNU].forEach(r => { expect(r.A).toBeGreaterThan(r.DN); expect(r.L).toBeGreaterThan(r.a); });
    TERM_ESNU.forEach(r => expect(r.A).toBeGreaterThan(r.DN));
  });
});

describe('terminales bellmouth (hoja 10)', () => {
  it('circular: R = 0,125·DN, A = DN + 2R, n = ((A+20)·3,14/60)/2 por exceso', () => {
    const r = bellmouthCircular(200)!;
    expect(r.R).toBe(25); expect(r.A).toBe(250); expect(r.n).toBe(Math.ceil((270 * 3.14 / 60) / 2));
    expect(bellmouthCircular(0)).toBeNull();
  });
  it('rectangular: C×D = (A+2R)×(B+2R)', () => {
    const r = bellmouthRectangular(400, 300)!;
    expect(r.C).toBeCloseTo(400 + 2 * r.R, 9); expect(r.D).toBeCloseTo(300 + 2 * r.R, 9); expect(r.n).toBe(2 * (r.nM + r.nN) - 4);
    expect(bellmouthRectangular(300, 400)).toBeNull();
  });
  it('tabla 1A-1', () => {
    expect(chapa1A1(150, false)).toEqual({ copic: '11613201', e: 1 }); expect(chapa1A1(500, false)).toEqual({ copic: '11613202', e: 1.5 });
    expect(chapa1A1(200, true)).toEqual({ copic: '11613204', e: 2.5 }); expect(chapa1A1(800, true)).toEqual({ copic: '11613205', e: 3 });
  });
});

describe('difusores no comerciales (hoja 12A)', () => {
  it('tabla 12A-1: E–F = nom + 75, G–H = nom + 144', () => {
    DIFUSOR_NOM.forEach(n => { const r = difusorNoComercial(n, 1000, 300)!; expect(r.CD).toBe(n); expect(r.EF).toBe(n + 75); expect(r.GH).toBe(n + 144); });
    expect(difusorNoComercial(100, 500, 300)).toBeNull();
  });
  it('comprobaciones de relación, velocidad y holgura', () => {
    const r = difusorNoComercial(300, 600, 200, 1800)!;
    expect(r.rel).toBe(3); expect(r.okRel).toBe(true); expect(r.v).toBeCloseTo(1800 / 3600 / 0.12, 9); expect(r.okVel).toBe(false); expect(r.okHolg).toBe(true);
    expect(difusorNoComercial(300, 340, 100)!.okHolg).toBe(false); expect(difusorNoComercial(300, 800, 200)!.okRel).toBe(false);
    expect(difusorNoComercial(300, 600, 200)!.okVel).toBeNull();
  });
  it('materiales 12D', () => { expect(MAT_12D.length).toBe(8); });
});

describe('terminales con rejilla no comerciales (hojas 12B y 12C)', () => {
  it('tablas 12B-1 y 12C-1: C–D = nom − 8, E–F = nom + 28', () => {
    expect(terminalRejilla('sum', 750, 1000, 300)).toMatchObject({ CD: 742, EF: 778 });
    expect(terminalRejilla('sum', 1200, 2000, 500)).toMatchObject({ CD: 1192, EF: 1228 });
    expect(terminalRejilla('ext', 1650, 2500, 700)).toMatchObject({ CD: 1642, EF: 1678 });
    expect(terminalRejilla('ext', 1250, 2000, 700)).toMatchObject({ CD: 1242, EF: 1278 });
    expect(REJ_SUM_NOM.length).toBe(15); expect(REJ_EXT_NOM.length).toBe(18);
    expect(terminalRejilla('sum', 700, 1000, 300)).toBeNull();
  });
  it('tramo mínimo de conducto: 100 mm (impulsión) y 25 mm (extracción) a cada lado; velocidad en el cuello', () => {
    expect(terminalRejilla('sum', 300, 600, 200)!.largoMin).toBe(292 + 200); expect(terminalRejilla('ext', 300, 600, 200)!.largoMin).toBe(292 + 50);
    const r = terminalRejilla('sum', 300, 600, 200, 900)!; expect(r.vCuello).toBeCloseTo(0.25 / (0.292 * 0.292), 9); expect(r.okVel).toBe(false);
  });
});

describe('rejilla Koolair 21SVC (hoja 12E)', () => {
  it('tabla 12E-1: 13 filas, corte (L−5)×(H−5) y rango de diámetros', () => {
    expect(KOOLAIR_21SVC.length).toBe(13);
    const r = koolairSeleccion(425, 125, 500)!;
    expect(r.corteL).toBe(420); expect(r.corteH).toBe(120); expect(r.okD).toBe(true); expect(r.copic).toBe('22751331'); expect(r.Q).toEqual([370, 520, 720]);
    expect(koolairSeleccion(425, 125, 300)!.okD).toBe(false); expect(koolairSeleccion(1025, 225, 1400)!.okD).toBe(true);
    expect(koolairSeleccion(100, 100, 500)).toBeNull();
  });
  it('caudal y velocidad crecen con la posición de regulación', () => {
    KOOLAIR_21SVC.forEach(k => { expect(k.Q[0] < k.Q[1] && k.Q[1] < k.Q[2]).toBe(true); expect(k.v[0] < k.v[1] && k.v[1] < k.v[2]).toBe(true); });
  });
});

describe('dampers (hojas 20F–20I) y diafragma 20B', () => {
  it('tablas completas y COPIC correlativos', () => {
    for (const t of ['reg', 'est', 'anti', 'regAis', 'estAis', 'antiAis'] as const) { expect(DAMPER[t].filas).toHaveLength(11); for (let i = 1; i < 11; i++) expect(Number(DAMPER[t].filas[i][3])).toBe(Number(DAMPER[t].filas[i - 1][3]) + 1); }
  });
  it('valores de ejemplo', () => {
    expect(damper('reg', 80)).toMatchObject({ L: 100, m: 0.64, copic: '24742001' });
    expect(damper('est', 315)).toMatchObject({ m: 3.5, copic: '24742033' });
    expect(damper('anti', 250)).toMatchObject({ L: 245, m: 3.09, copic: '24742063' });
    expect(damper('anti', 224)?.L).toBe(130);
    expect(damper('regAis', 180)).toMatchObject({ D: 200, copic: '24742016' });
    expect(damper('estAis', 100)).toMatchObject({ D: 132, L: 130, m: 0.81, copic: '24742035' });
    expect(damper('antiAis', 80)).toMatchObject({ D: 112, copic: '24742045' });
    expect(damper('antiAis', 315)).toMatchObject({ m: 3.98, copic: '24742055' });
    expect(distanciasPRA(125)).toEqual({ arriba4D: 500, d1: 125, d3: 375 });
    expect(damper('reg', 90)).toBeNull();
  });
  it('diafragma rectangular', () => {
    const r = diafragmaRect(600, 400, 100);
    expect(r.C).toBeCloseTo(150, 6); expect(r.F).toBeCloseTo(225, 6);
    expect(diafragmaRect(600, 400, 500).errores).toHaveLength(1);
    expect(diafragmaRect(null, 400, 100).C).toBeNull();
  });
});

describe('plenum MBB, PKA, GS23-V y válvulas de mariposa', () => {
  it('plenum MBB', () => {
    expect(PLENUM_MBB).toHaveLength(17); expect(plenumDn2(160)).toEqual([160, 200, 250]);
    expect(plenumMBB(250, 400)).toMatchObject({ F: 137, L: 698, B: 540, ext: 80, copic: '22759D65' });
    expect(plenumMBB(100, 250)).toBeNull();
  });
  it('PKA: A = U + 35 y GS23-V', () => {
    for (const r of DIF_PKA) expect(r[1]).toBe(r[2] + 35);
    expect(difusorPKA(315)).toMatchObject({ A: 595, U: 560, copic: '22759895' });
    expect(rejillaGS23(500)).toMatchObject({ dn1: 250, A: 595, B: 464, copic: '22759D29' });
  });
  it('válvula de mariposa: S = 360/n, tuercas = 2n y piezas coherentes', () => {
    for (const r of VALVULA_MAR) { expect(r[4]).toBeCloseTo(360 / r[11], 6); const v = valvulaMariposa(r[0])!; expect(v.nTuercas).toBe(2 * r[11]); expect(v.tornAcAcMed).toBeTruthy(); expect(v.tornAcMed).toBeTruthy(); expect(v.placaAc).toBeTruthy(); expect(v.placaAl).toBeTruthy(); expect(v.tornAcAcMed!.slice(0, 3)).toBe(v.rosca); }
    expect(valvulaMariposa(150)).toMatchObject({ D1: 240, Da: 143, Db: 172, n: 8, tornAcAcMed: 'M20×115', rosca: 'M20', arandela: '21311290', placaAc: '11614926' });
    expect(valvulaMariposa(800)).toMatchObject({ eAc: 19, placaAc: '11614919', placaAl: '14613598', nTuercas: 48 });
  });
});

describe('notas generales: comprobaciones de conducto', () => {
  it('nota 3e: acero si la sección supera 0,075 m²', () => {
    expect(notasConducto({ d: 300 })!.acero).toBe(false); // 0,0707 m²
    expect(notasConducto({ d: 315 })!.acero).toBe(true); // 0,0779 m²
    expect(notasConducto({ a: 250, b: 300 })!.acero).toBe(false); // 0,075 exacto: no supera
    expect(notasConducto({ a: 300, b: 300 })!.acero).toBe(true);
  });
  it('nota 14: diámetro equivalente de Huebscher', () => {
    const r = notasConducto({ a: 300, b: 300 })!; expect(r.dEq).toBeCloseTo(1.3 * 90000 ** 0.625 / 600 ** 0.25, 6);
    expect(notasConducto({ d: 200 })!.espiroComercial).toBe(true); expect(notasConducto({ d: 210 })!.espiroComercial).toBe(false);
    expect(notasConducto({})).toBeNull();
  });
});

describe('tabla 22D-2', () => {
  it('coherencia: M×N = B×C + 40, D×E = B×C + 70 y T = 2(M+N) − 4', () => {
    expect(UNION_22D2.length).toBe(20);
    for (const r of UNION_22D2) expect(r[5]).toBe(2 * (r[3] + r[4]) - 4);
  });
});

describe('rejillas AVR', () => {
  it('AVR-R 400 → GSV 200, ØDN 200, A 395, corte 360 en mitad de la lama', () => {
    const r = rejillaAVR('AVR-R 400')!;
    expect([r.gsv, r.qMax, r.dn, r.A, r.corte, r.pos]).toEqual([200, 420, 200, 395, 360, 'En mitad de la lama']);
    expect(rejillaAVR('AVR-R 600')!.pos).toBe('Entre dos lamas');
  });
});

describe('rango PKA + MBB', () => {
  it('PKA 400 → plenum 315/400, 680/920 m³/h, entre dos lamas', () => {
    expect(pkaRango(400)).toEqual({ dn1: 315, q2: 680, q4: 920, pos: 'Entre dos lamas' });
    expect(pkaRango(125)!.q4).toBe(180);
    for (const r of PKA_RANGO) expect(plenumMBB(r[1], r[0])).not.toBeNull();
  });
});

describe('AVR: velocidad y selección', () => {
  it('velocidad en el ØDN al caudal máximo ≤ 5 m/s y modelo recomendado', () => {
    expect(velocidadCirc(210, 125)).toBeCloseTo(4.75, 2);
    for (const m of ['AVR-R 300', 'AVR-R 350', 'AVR-R 400', 'AVR-R 500', 'AVR-R 600']) { const r = rejillaAVR(m)!; expect(velocidadCirc(r.qMax, r.dn)).toBeLessThanOrEqual(5); }
    expect(avrParaCaudal(300)).toBe('AVR-R 400'); expect(avrParaCaudal(1000)).toBeNull();
  });
});

describe('terminal con rejilla rectangular', () => {
  it('caja 12B para rejilla 600 × 400: D = 592 (lado mayor), C = 392 (lado menor), A = 642, fondo = 592, espesor 1,5 mm', () => {
    const c = cajaSuministro(600, 400, 250)!;
    expect([c.CD, c.C, c.menor, c.mayor, c.A, c.fondo, c.Bmin]).toEqual([592, 392, 392, 592, 642, 592, 184]);
    expect([c.e, c.Aext, c.Bext, c.fondoExt]).toEqual([1.5, 645, 255, 595]);
    expect(c.okB).toBe(true); expect(cajaSuministro(600, 400, 183)!.okB).toBe(false); expect(cajaSuministro(600, 400, 184)!.okB).toBe(true);
    const q = cajaSuministro(400, 600, 250)!; expect([q.A, q.fondo]).toEqual([642, 592]);
    expect(cajaSuministro(700, 400, 250)).toBeNull();
    expect(MAT_15J.length).toBe(8);
  });
  it('rejilla 600 × 400 (hoja 12B): cuello 592 × 392, marco 628 × 428; la caja se dimensiona con el mayor de C y D', () => {
    const r = terminalRejilla('sum', 600, 600, 250, null, 400)!;
    expect([r.CD, r.C, r.EF, r.E]).toEqual([592, 392, 628, 428]);
    expect([r.mayor, r.Amin, r.Bmin, r.largoMin]).toEqual([592, 642, 184, 792]);
    expect(r.okHolg).toBe(false); expect(terminalRejilla('sum', 600, 642, 250, null, 400)!.okHolg).toBe(true);
    // el orden en que se escriban no cambia la caja
    const q = terminalRejilla('sum', 400, 642, 250, null, 600)!; expect([q.CD, q.C, q.Amin, q.largoMin]).toEqual([392, 592, 642, 792]);
    // B mínima parte de la A introducida si ya supera la mínima
    expect(terminalRejilla('sum', 600, 700, 250, null, 400)!.Bmin).toBe(200);
  });
  it('nominal 300 × 100: cuello 292 × 92 (D × C), marco 328 × 128; sin nom2 queda cuadrada', () => {
    const r = terminalRejilla('ext', 300, 370, 150, 600, 100)!;
    expect([r.CD, r.C, r.EF, r.E]).toEqual([292, 92, 328, 128]);
    expect(r.vCuello).toBeCloseTo((600 / 3600) / (0.292 * 0.092), 4);
    expect(terminalRejilla('ext', 300, 370, 150, null)).toMatchObject({ CD: 292, C: 292, EF: 328, E: 328 });
  });
});

describe('plenum MBB: prolongación MBZ (tabla 22A-2)', () => {
  it('+40/+60/+80 mm según ØDN1/ØDN2', () => {
    expect(plenumMBB(200, 200)?.ext).toBe(40); expect(plenumMBB(200, 250)?.ext).toBe(60); expect(plenumMBB(200, 315)?.ext).toBe(80);
    expect(plenumMBB(250, 400)?.ext).toBe(80); expect(plenumMBB(315, 315)?.ext).toBe(60);
  });
});

describe('cajaSuministro · velocidad en la caja (< 2 m/s)', () => {
  it('600×400, A=642: Q=1135 cumple con B=250 (v=1,964) y pide B ≥ 246; Q=1500 no cumple con B=250', () => {
    const a = cajaSuministro(600, 400, 250, 1.5, 1135)!;
    expect(a.vCaja).toBeCloseTo(1.964, 3); expect(a.okVelCaja).toBe(true); expect(a.BminVel).toBe(246); expect(a.BminTrans).toBe(308); expect(a.BminTotal).toBe(308); expect(a.vTrans).toBeCloseTo(2.58, 2); expect(a.okVelTrans).toBe(false); expect(a.okTotal).toBe(false);
    const b = cajaSuministro(600, 400, 250, 1.5, 1500)!;
    expect(b.vCaja).toBeCloseTo(2.596, 3); expect(b.okVelCaja).toBe(false); expect(b.BminVel).toBe(325); expect(b.okTotal).toBe(false);
    expect(cajaSuministro(600, 400, 325, 1.5, 1500)!.okTotal).toBe(false); expect(b.BminTrans).toBe(398); expect(cajaSuministro(600, 400, 398, 1.5, 1500)!.okTotal).toBe(true);
  });
  it('sin caudal: sin comprobación de velocidad; B mínima = A/3,5', () => {
    const c = cajaSuministro(600, 400, 250)!;
    expect(c.vCaja).toBeNull(); expect(c.okVelCaja).toBeNull(); expect(c.BminVel).toBeNull(); expect(c.BminTotal).toBe(184); expect(c.okTotal).toBe(true);
  });
  it('límite 2 m/s: Q=1155 cumple, Q=1156 no (A=642, B=250)', () => {
    expect(cajaSuministro(600, 400, 250, 1.5, 1155)!.okVelCaja).toBe(true);
    expect(cajaSuministro(600, 400, 250, 1.5, 1156)!.okVelCaja).toBe(false);
  });
});

describe('cajaSuministro · hoja 12C (extracción)', () => {
  it('600×400: D = 592, C = 392, A = 642, fondo = 25 + 392 + 25 = 442; B mínima 308 con Q = 1135 (limita la transformación)', () => {
    const c = cajaSuministro(600, 400, 250, 1.5, 1135, 'ext')!;
    expect([c.mayor, c.menor, c.A, c.fondo, c.BminTotal, c.okTotal]).toEqual([592, 392, 642, 442, 308, false]);
    expect([c.Aext, c.Bext, c.fondoExt]).toEqual([645, 255, 445]);
  });
  it('lista propia de 12C-1 (700 y 1650 sí; en 12B no)', () => {
    expect(cajaSuministro(700, 700, 300, 1.5, null, 'ext')).not.toBeNull(); expect(cajaSuministro(1650, 100, 600, 1.5, null, 'ext')).not.toBeNull();
    expect(cajaSuministro(700, 700, 300)).toBeNull(); expect(cajaSuministro(1650, 1650, 600, 1.5, null, 'ext')!.fondo).toBe(1692);
  });
});

describe('cajaSuministro · transformación contra la caja (A − 25, B − 25)', () => {
  it('600×400, B=250: transformación 595 × 205 (A y B finales − 2·25; 12B y 12C)', () => {
    for (const t of ['sum', 'ext'] as const) { const c = cajaSuministro(600, 400, 250, 1.5, 1135, t)!; expect([c.A, c.Aext, c.Bext, c.At, c.Bt]).toEqual([642, 645, 255, 595, 205]); }
  });
});

describe('cajaSuministro · B automática sin redondear y medidas finales a 0 o 5', () => {
  it('600×400, Q=1135, B = mínima exacta 308: finales 645 × 315 × 445 (12C); transformación 595 × 265, v < 2', () => {
    const c = cajaSuministro(600, 400, 308, 1.5, 1135, 'ext')!;
    expect([c.BminTotal, c.okTotal, c.Aext, c.Bext, c.fondoExt, c.At, c.Bt]).toEqual([308, true, 645, 315, 445, 595, 265]); expect(c.vTrans).toBeLessThan(2);
    expect(cajaSuministro(600, 400, 307, 1.5, 1135, 'ext')!.okVelTrans).toBe(false);
  });
});
