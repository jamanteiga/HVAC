import { describe, it, expect } from 'vitest';
import { airProps } from '../engine/air';
import { colebrook, swameeJain } from '../engine/friction';
import { hydraulicDiameter, equivalentDiameter, area } from '../engine/geometry';
import { sizeDuct, unitLoss } from '../engine/sizing';
import { calcLosses } from '../engine/losses';
import { calcDuct } from '../engine/ducts';
import { calcGrille, foranTag } from '../engine/grilles';
import { defaultDesign, DEFAULT_ACCESSORIES, DEFAULT_MATERIALS } from '../engine/defaults';
import { CFM_TO_M3H } from '../engine/units';
import { LossRow, DuctRow } from '../engine/types';

describe('aire', () => {
  it('ν a 20 °C ≈ 1,51e-5', () => expect(airProps(20).nu).toBeCloseTo(1.51e-5, 7));
  it('ρ a 20 °C ≈ 1,204', () => expect(airProps(20).rho).toBeCloseTo(1.204, 3));
});
describe('fricción', () => {
  it('Colebrook ≈ Swamee-Jain (<1 %)', () => {
    const c = colebrook(1e5, 0.00015, 0.3), s = swameeJain(1e5, 0.00015, 0.3);
    expect(Math.abs(c - s) / c).toBeLessThan(0.01);
  });
  it('Colebrook liso Re=1e5 ≈ 0,018', () => expect(colebrook(1e5, 0, 0.3)).toBeCloseTo(0.0180, 3));
  it('laminar 64/Re', () => expect(colebrook(1000, 0.0001, 0.1)).toBeCloseTo(0.064, 5));
});
describe('geometría', () => {
  it('Dh circular = d', () => expect(hydraulicDiameter({ shape: 'Circular', d: 300 })).toBeCloseTo(0.3));
  it('Dh rect 400x200 = 2ab/(a+b)', () => expect(hydraulicDiameter({ shape: 'Rectangular', a: 200, b: 400 })).toBeCloseTo(0.26667, 4));
  it('Dh oval círculo degenerado = d', () => expect(hydraulicDiameter({ shape: 'Oval', a: 300, b: 300 })).toBeCloseTo(0.3, 5));
  it('De Huebscher 400x200', () => expect(equivalentDiameter({ shape: 'Rectangular', a: 200, b: 400 })).toBeCloseTo(0.30467, 4));
  it('área oval plano 400x200 = πb²/4 + b(a−b)', () => expect(area({ shape: 'Oval', a: 400, b: 200 })).toBeCloseTo((Math.PI * 200 * 200 / 4 + 200 * 200) / 1e6, 8));
  it('De oval plano degenerado = d', () => expect(equivalentDiameter({ shape: 'Oval', a: 300, b: 300 })).toBeCloseTo(0.3, 3));
});
describe('dimensionado', () => {
  it('fricción igual cumple el objetivo (circular)', () => {
    const r = sizeDuct({ method: 'friccion', shape: 'Circular', q: 2000, roughness: 0.15, tC: 24, ratio: 2, step: 1, frictionTarget: 1 });
    expect(r.dpPerM).toBeGreaterThan(0.85); expect(r.dpPerM).toBeLessThan(1.05);
  });
  it('velocidad reducida rect', () => {
    const r = sizeDuct({ method: 'velocidad', shape: 'Rectangular', q: 3600, roughness: 0.15, tC: 24, ratio: 2, step: 10, velTarget: 8 });
    expect(r.velocity).toBeLessThanOrEqual(8.05); expect(r.velocity).toBeGreaterThan(6.5);
  });
  it('recuperación estática reduce la velocidad', () => {
    const r = sizeDuct({ method: 'recuperacion', shape: 'Circular', q: 3000, roughness: 0.15, tC: 24, ratio: 2, step: 1, v1: 12, regain: 0.75, length: 4 });
    expect(r.velocity).toBeLessThan(12);
  });
  it('unitLoss coherente', () => expect(unitLoss(3600, { shape: 'Circular', d: 400 }, 0.15, 24).dp).toBeGreaterThan(0));
});
describe('pérdidas de carga', () => {
  const d = defaultDesign();
  const mk = (p: Partial<LossRow>): LossRow => ({ uid: Math.random() + '', n1: 1, n2: null, n3: null, sistema: '1', nLinea: '1', tipo: 'Circular', accesorio: 'Conducto', caudal: 3600, alto: null, ancho: null, ovAlto: null, ovAncho: null, diam: 400, longitud: 5000, material: 'Acero galvanizado', ...p });
  it('ΔP conducto = f·L/D·ρv²/2', () => {
    const s = calcLosses([mk({})], d, DEFAULT_ACCESSORIES, DEFAULT_MATERIALS);
    const r = s.rows[0]; const v = 1 / (Math.PI / 4 * 0.16);
    expect(r.v).toBeCloseTo(v, 6);
    expect(r.dp).toBeCloseTo(r.f! * (5 / 0.4) * s.rho * v * v / 2, 6);
  });
  it('accesorio usa K', () => {
    const s = calcLosses([mk({ accesorio: 'Codo 90 radio largo' })], d, DEFAULT_ACCESSORIES, DEFAULT_MATERIALS);
    expect(s.rows[0].k).toBe(0.3); expect(s.rows[0].dp).toBeCloseTo(0.3 * s.rho * s.rows[0].v! ** 2 / 2, 6);
  });
  it('acumulado: ramal suma el total del padre y marca el máximo', () => {
    const rows = [mk({}), mk({ accesorio: 'Codo 90 radio largo' }), mk({ n2: 1, longitud: 2000 }), mk({ n2: 2, longitud: 8000 })];
    const s = calcLosses(rows, d, DEFAULT_ACCESSORIES, DEFAULT_MATERIALS);
    const main = s.rows[0].dp! + s.rows[1].dp!;
    expect(s.rows[1].dpTotal).toBeCloseTo(main, 6);
    expect(s.rows[2].idPadre).toBe('1.0'); expect(s.rows[2].dpTotal).toBeCloseTo(main + s.rows[2].dp!, 6);
    expect(s.max).toBeCloseTo(s.rows[3].dpTotal!, 6); expect(s.rows[3].isMax).toBe(true);
  });
  it('IDs como en la hoja', () => {
    const s = calcLosses([mk({ n2: 2, n3: 3 }), mk({ n2: 2 }), mk({})], d, DEFAULT_ACCESSORIES, DEFAULT_MATERIALS);
    expect(s.rows.map(r => r.idTramo)).toEqual(['1.2.3', '1.2', '1.0']);
    expect(s.rows.map(r => r.idPadre)).toEqual(['1.2', '1.0', 'VENTILADOR']);
  });
  it('ruido', () => {
    const s = calcLosses([mk({})], d, DEFAULT_ACCESSORIES, DEFAULT_MATERIALS); const r = s.rows[0];
    expect(r.noise).toBeCloseTo(-20 + 10 * Math.log10(r.area!) + 50 * Math.log10(r.v!) + 55, 6);
  });
});
describe('conductos y rejillas', () => {
  const d = defaultDesign();
  const row = (p: Partial<DuctRow>): DuctRow => ({ uid: 'x', id: 1, sistema: 1, tipo: 1, plenum: false, eAlto: 254, eAncho: 508, eDiam: null, eCaudal: 1000 * CFM_TO_M3H, fAlto: null, fAncho: null, fDiam: null, longitud: null, elemento: 'Conducto', equipo: '', bloque: '', funcional: false, detalle: false, soportado: false, ...p });
  it('velocidad teórica tipo 1 = 15 m/s', () => expect(calcDuct(row({}), d).velTeor).toBeCloseTo(15, 2));
  it('caudal teórico esquema', () => expect(calcDuct(row({}), d).qTeor).toBeCloseTo(0.129032 * 15 * 3600, 1));
  it('colores', () => {
    expect(calcDuct(row({ fAlto: 100, fAncho: 100 }), d).state).toBe('high');
    expect(calcDuct(row({ fAlto: 1000, fAncho: 1000 }), d).state).toBe('low');
  });
  it('tag Foran', () => { expect(foranTag('01R12')).toBe('0112'); expect(foranTag('ABC')).toBe('ABC'); });
  it('rejilla rojo/verde', () => {
    const g = { uid: 'g', nr: 1, sws: 510, idRejilla: 'ER1', descripcion: '', caudal: 3600, mfr: 'Munters' as const, partNo: '', area: 0.5, velReq: 2, alto: 500, ancho: 500 };
    expect(calcGrille(g).velReal).toBeCloseTo(4, 6); expect(calcGrille(g).state).toBe('high');
  });
});
import { circularOptions, rectOptions, ovalOptions, provisionalOval, R20_SERIES, parseOvalTable } from '../engine/quick';
describe('dimensionado rápido', () => {
  const ctx = { rough: 0.15, tC: 24 };
  it('circular: recomendado cumple v ≤ objetivo y el anterior no', () => {
    const o = circularOptions(3600, 8, R20_SERIES, ctx); const rec = o.find(x => x.best)!;
    expect(rec.v).toBeLessThanOrEqual(8); const k = o.indexOf(rec); expect(o[k - 1].v).toBeGreaterThan(8);
  });
  it('rectangular: lados múltiplos de 5 y v ≤ objetivo (exceso)', () => {
    const o = rectOptions(3600, 8, ctx, { min: 100, maxH: 600, stepH: 50, mode: 'exceso', maxRatio: 6 });
    expect(o.length).toBeGreaterThan(3);
    for (const r of o) { expect(r.a! % 5).toBe(0); expect(r.b! % 5).toBe(0); expect(r.v).toBeLessThanOrEqual(8 + 1e-9); }
  });
  it('rectangular: altura fija 200', () => {
    const o = rectOptions(3600, 8, ctx, { min: 100, maxH: 600, stepH: 50, mode: 'exceso', maxRatio: 6, fixH: 200 });
    expect(o[0].a).toBe(200); expect(o[0].b! % 5).toBe(0); expect(o[0].v).toBeLessThanOrEqual(8);
  });
  it('oval: usa la tabla y cumple velocidad', () => {
    const o = ovalOptions(3600, 8, provisionalOval(), ctx, { maxRatio: 6, mode: 'exceso' });
    expect(o.length).toBeGreaterThan(0); for (const r of o) expect(r.v).toBeLessThanOrEqual(8 + 1e-9);
  });
  it('parsea tabla pegada', () => expect(parseOvalTable('100 x 200\n150;300\n250\t500,5')).toEqual([{ minor: 100, major: 200 }, { minor: 150, major: 300 }, { minor: 250, major: 500.5 }]));
});

describe('rectangular relación máx. 1:3,5', () => {
  it('ninguna alternativa supera 3,5', () => {
    const o = rectOptions(3600, 8, { rough: 0.15, tC: 24 }, { min: 100, maxH: 1000, stepH: 5, mode: 'exceso', maxRatio: 3.5 });
    expect(o.length).toBeGreaterThan(5); for (const r of o) expect(Math.max(r.a!, r.b!) / Math.min(r.a!, r.b!)).toBeLessThanOrEqual(3.5 + 1e-9);
  });
});

import { weight } from '../engine/weights';
describe('pesos (valores de la hoja de ejemplo)', () => {
  it('rectangular 402×932×3, L1108, +10,36', () => { const r = weight({ shape: 'Rectangular', alto: 402, ancho: 932, espesor: 3, longitud: 1108, densidad: 7850, extra: 10.36 });
    expect(r.perimetro).toBe(2668); expect(r.area).toBe(2956144); expect(r.volumen).toBe(8868432); expect(r.peso).toBeCloseTo(69.62, 2); expect(r.total).toBeCloseTo(79.98, 2); });
  it('circular Ø410×3, L1999', () => { const r = weight({ shape: 'Circular', diam: 410, espesor: 3, longitud: 1999, densidad: 7850, extra: 0 });
    expect(Math.round(r.perimetro)).toBe(1288); expect(Math.round(r.area)).toBe(2574818); expect(r.peso).toBeCloseTo(60.64, 2); });
  it('oval 1000×1000×2, L1217 ≈ 60 kg', () => { const r = weight({ shape: 'Oval', alto: 1000, ancho: 1000, espesor: 2, longitud: 1217, densidad: 7850, extra: 20 });
    expect(r.peso).toBeCloseTo(60, 1); expect(r.total).toBeCloseTo(80, 1); });
});
import { defaultLocales } from '../engine/defaults';
it('local NBQ aumenta ligeramente ρ y ΔP', () => {
  const d = { ...defaultDesign(), locales: defaultLocales() };
  const row: LossRow = { uid: 'x', n1: 1, n2: null, n3: null, sistema: '', nLinea: '', tipo: 'Circular', accesorio: 'Codo 90 radio largo', caudal: 3600, alto: null, ancho: null, ovAlto: null, ovAncho: null, diam: 400, longitud: null, material: 'Acero galvanizado' };
  const a = calcLosses([row], d, DEFAULT_ACCESSORIES, DEFAULT_MATERIALS).rows[0].dp!, b = calcLosses([{ ...row, local: 'Ciudadela NBQ' }], d, DEFAULT_ACCESSORIES, DEFAULT_MATERIALS).rows[0].dp!;
  expect(b).toBeGreaterThan(a); expect(b / a).toBeLessThan(1.001);
});

describe('longitud para peso máximo', () => {
  const k = weight({ shape: 'Rectangular', alto: 402, ancho: 932, espesor: 3, longitud: 1, densidad: 7850, extra: 0 }).peso; // kg/mm
  it('rect 402×932×3, extra 10,36, máx. 80 kg → ≈1108 mm (coincide con la hoja: 79,98 kg a 1108 mm)', () => expect((80 - 10.36) / k).toBeGreaterThan(1108));
  it('con extra 0 y 80 kg → ≈1273 mm (menor que 1500, manda el peso)', () => expect(80 / k).toBeCloseTo(1273, 0));
});

import { parseProject } from '../io/file';
describe('fichero .json', () => {
  it('lee un proyecto guardado y completa campos que falten', () => {
    const p = parseProject(JSON.stringify({ app: 'HVAC', version: 1, project: { id: 'a', design: { nombre: 'X' }, ducts: [], grilles: [], losses: [] } }));
    expect(p.design.nombre).toBe('X'); expect(p.design.tIntVerano).toBe(24); expect(p.accessories.length).toBeGreaterThan(100);
  });
  it('rechaza ficheros que no son proyectos', () => expect(() => parseProject('{"a":1}')).toThrow());
});

import { spiroThickness, SPIRO_SERIES, CRITERIOS_VEL } from '../engine/quick';
describe('Spiroduct y criterios', () => {
  it('espesores de la tabla', () => { expect(spiroThickness(200)).toBe(0.5); expect(spiroThickness(224)).toBe(0.8); expect(spiroThickness(355)).toBeNull(); });
  it('serie por defecto', () => { expect(SPIRO_SERIES.slice(0, 3)).toEqual([80, 100, 125]); expect(SPIRO_SERIES).toContain(300); expect(SPIRO_SERIES).not.toContain(90); expect(SPIRO_SERIES).toContain(355); });
  it('7 criterios', () => expect(CRITERIOS_VEL.length).toBe(7));
});

import { espesorTabla } from '../engine/weights';
describe('Tabla 1A-1 espesores', () => {
  it('no estanco', () => { expect([100, 150, 151, 300, 301, 450, 451, 760, 761, 2000].map(d => espesorTabla(d, false))).toEqual([1, 1, 1, 1, 1, 1, 1.5, 1.5, 1.5, 1.5]); });
  it('estanco', () => { expect([100, 150, 151, 300, 301, 450, 451, 761].map(d => espesorTabla(d, true))).toEqual([2, 2, 2.5, 2.5, 3, 3, 3, 3]); });
  it('sin dimensión', () => expect(espesorTabla(0, false)).toBeNull());
});

import { deHuebscher } from '../engine/quick';
describe('Huebscher', () => { it('200x400 ≈ 304,7 mm', () => expect(deHuebscher(200, 400)).toBeCloseTo(304.67, 1)); });

import { deDarcy } from '../engine/quick';
describe('Ø equivalente por igualdad de pérdida (Darcy-Weisbach)', () => {
  it('con la misma pérdida unitaria y caudal', () => {
    const ctx = { rough: 0.15, tC: 24 }; const d = deDarcy(2414, 200, 400, ctx);
    const r = unitLoss(2414, { shape: 'Rectangular', a: 200, b: 400 }, 0.15, 24).dp, c = unitLoss(2414, { shape: 'Circular', d }, 0.15, 24).dp;
    expect(Math.abs(c - r) / r).toBeLessThan(1e-6); expect(d).toBeGreaterThan(290); expect(d).toBeLessThan(320);
  });
});

describe('Rectangular de 50 en 50 desde medida inicial', () => {
  it('lados = 110 + 50k', () => {
    const o = rectOptions(2414, 10, { rough: 0.15, tC: 24 }, { series: { start: 110, step: 50 }, min: 100, maxH: 1000, stepH: 50, mode: 'exceso', maxRatio: 3.5 });
    expect(o.length).toBeGreaterThan(0);
    for (const r of o) { expect((r.a! - 110) % 50).toBe(0); expect((r.b! - 110) % 50).toBe(0); expect(r.v).toBeLessThanOrEqual(10 + 1e-9); }
  });
});

import { pesoSpiroAislado, spiroAislado } from '../engine/weights';
describe('Espiro aislado', () => {
  it('100 mm → 11,2 kg por 1000 mm; 315 mm → 30,1 kg', () => {
    expect(pesoSpiroAislado(100, 1000)).toBeCloseTo(11.2, 6);
    expect(pesoSpiroAislado(315, 1000)).toBeCloseTo(30.1, 6);
    expect(pesoSpiroAislado(200, 1500)).toBeCloseTo(30.9, 6);
    expect(spiroAislado(180)?.De).toBe(200);
  });
});

import { deltaX } from '../engine/special';
describe('Cálculos especiales', () => {
  it('ΔX = ΔZ / sen(codo)', () => {
    expect(deltaX(20, 15)).toBeCloseTo(77.2740661, 6);
    expect(deltaX(100, 30)).toBeCloseTo(200, 6);
    expect(deltaX(-1, 45)).toBeNull();
  });
});

import { distanciaHorizontal } from '../engine/special';
describe('Distancia ΔX entre puntos', () => {
  it('horizontal en planta y desnivel', () => {
    const r = distanciaHorizontal({ x: 0, y: 0, z: 100 }, { x: 3000, y: 4000, z: 350 });
    expect(r.dx).toBeCloseTo(5000, 6); expect(r.dz).toBeCloseTo(250, 6);
  });
});

import { recorrido } from '../engine/special';
describe('Recorrido con dos codos', () => {
  it('45°/45°, ΔZ 250 y 5000 en planta', () => {
    const r = recorrido({ x: 0, y: 0, z: 100 }, { x: 3000, y: 4000, z: 350 }, 45, 45);
    expect(r.dx).toBeCloseTo(5000, 6); expect(r.h1).toBeCloseTo(125, 6); expect(r.L1).toBeCloseTo(125 / Math.sin(Math.PI / 4), 6);
    expect(r.recto).toBeCloseTo(4750, 6);
  });
});

import { parseCoords } from '../engine/ocr';
describe('Lectura de coordenadas (OCR)', () => {
  const e = { x1: '1000.5', y1: '2000', z1: '350.25', x2: '4000', y2: '-1500.5', z2: '100' };
  it('etiquetas X= Y= Z= en orden', () => { expect(parseCoords('Punto 1\nX= 1000.5 Y= 2000 Z= 350.25\nPunto 2\nX= 4000 Y= −1500.5 Z= 100')).toEqual(e); });
  it('etiquetas con índice', () => { expect(parseCoords('X1: 1000.5\nY1: 2000\nZ1: 350.25\nX2: 4000\nY2: -1500.5\nZ2: 100')).toEqual(e); });
  it('líneas P1 / P2', () => { expect(parseCoords('P1 1000.5 2000 350.25\nP2 4000 -1500.5 100')).toEqual(e); });
  it('seis números sin etiquetas', () => { expect(parseCoords('1000.5 2000 350.25 4000 -1500.5 100')).toEqual(e); });
});

import { combinarLecturas } from '../engine/ocr';
describe('Lecturas OCR ruidosas (Foran)', () => {
  const l1 = 'X: 57498.01 mm ~ | X: 58198.39 mm ~ DX: 700.3\nY: 3852.99 mm v | ¥ 33851 mm “DY: 470.\nZ: 30505.00 mm we g: 3060500 | mm v1 BT 100.0';
  const l2 = 'Y: 3852.99 mm ye 3382.51 mm a DY: -9470.:\n. X: 57498.01 mm Ww X: 58198.39 mm DX: 700.3\nZ: 30505.00 mm Z: 30605.00 me DZ: 100.0';
  const l3 = 'X: 574998.01 mn x: 381598.39 jm’ ~~ DX: 700.3\nY: 3852.99 mm |v fh 3382.51 mm DY: 470.\nZ: 30505.00 mm g: 8060300 © mm wl BSC 000';
  const pool = '58198.39\n3382.51\n30605.00\n57498.01\n3852.99\n30505.00\n100.0';
  it('vota y completa los seis valores', () => {
    const r = combinarLecturas([l1, l2, l3, pool]);
    expect(r.coords).toEqual({ x1: '57498.01', y1: '3852.99', z1: '30505', x2: '58198.39', y2: '3382.51', z2: '30605' });
  });
});

import { trianguloB } from '../engine/special';
describe('Distancia B (esquema P1-P3-P2)', () => {
  it('datos Foran, β 45°', () => {
    const r = trianguloB({ x: 57498.01, y: 3852.99, z: 30505 }, { x: 58198.39, y: 3382.51, z: 30605 }, 45);
    expect(r.dX).toBeCloseTo(700.38, 2); expect(r.dY).toBeCloseTo(470.48, 2); expect(r.B).toBeCloseTo(700.38 - 470.48, 2);
  });
  it('B negativo si β es muy pequeño', () => { expect(trianguloB({ x: 0, y: 0, z: 0 }, { x: 100, y: -500, z: 0 }, 15).B).toBeLessThan(0); });
});

import { bridaCircularNoEstanca, pesoBridaCircular, pesoBridaRectangular, ESPIRO_COPIC, ESPIRO_DIAMETROS, espesorEspiro, bridaCircularTipo2, bridaCircularTipo4, bridaRectangularTipo4, bridaRectangularTipo6, taladrosLado4, posicionesLado4, bridaRectangularTipo1, bridaRectangularTipo2, bridaRectangularRadio, pesoBridaRectangularRadio, taladrosLado, posicionesLado, parSuperior } from '../engine/components';
describe('Brida circular para ducto no estanco', () => {
  it('par superior', () => { expect([parSuperior(3.2), parSuperior(4), parSuperior(4.01), parSuperior(9.3), parSuperior(10)]).toEqual([4, 4, 6, 10, 10]); });
  it('ducto circular Ø200, F 35', () => {
    const r = bridaCircularNoEstanca({ dDucto: 200, espiro: false, f: 35 });
    expect(r.Di).toBe(202); expect(r.De).toBe(272); expect(r.Db).toBe(242);
    expect(r.nCalc).toBeCloseTo(242 * 3.14 / 60, 6); expect(r.n).toBe(14);   // 12,66 → 14
  });
  it('espirotubo suma 5 y F menor que 35 se corrige', () => {
    const r = bridaCircularNoEstanca({ dDucto: 100, espiro: true, f: 20 });
    expect(r.Di).toBe(105); expect(r.fCorregido).toBe(true); expect(r.De).toBe(175); expect(r.Db).toBe(145); expect(r.n).toBe(8);   // 7,59 → 8
  });
  it('mínimo 4 taladros', () => { expect(bridaCircularNoEstanca({ dDucto: 10, espiro: false, f: 35 }).n).toBe(4); });
});

describe('brida rectangular tipo 1', () => {
  it('taladros por lado', () => {
    expect(taladrosLado(60)).toBe(2); expect(taladrosLado(75)).toBe(2); expect(taladrosLado(100)).toBe(3);
    expect(taladrosLado(150)).toBe(3); expect(taladrosLado(151)).toBe(4); expect(taladrosLado(200)).toBe(5);
    expect(posicionesLado(200)).toEqual([0, 50, 100, 150, 200]); // equiespaciados
  });
  it('separación entre taladros centrales entre 31 y 75 mm (salvo lados cortos)', () => {
    for (let L = 76; L <= 2000; L += 1) {
      const p = posicionesLado(L);
      for (let i = 1; i < p.length; i++) { const d = p[i] - p[i - 1]; expect(d).toBeLessThanOrEqual(75.5); expect(d).toBeGreaterThanOrEqual(30); }
    }
  });
  it('dimensiones', () => {
    const r = bridaRectangularTipo1({ alto: 300, ancho: 500, f1: 35, f2: 35 });
    expect([r.B, r.C, r.D, r.E, r.M, r.N]).toEqual([502, 302, 572, 372, 542, 342]);
    expect(r.copic).toBe('11412198');
    expect(r.n).toBe(2 * (taladrosLado(542) + taladrosLado(342)) - 4);
    const q = bridaRectangularTipo1({ alto: 300, ancho: 500, f1: 40, f2: 20 });
    expect([q.F1, q.F2, q.f2Corregido, q.copic]).toEqual([40, 30, true, '11614926']);
  });
});

describe('brida circular tipo 2', () => {
  it('n redondeado al alza (entero)', () => {
    const r = bridaCircularTipo2({ dDucto: 200, f: 35 });
    expect([r.D1, r.De, r.Db]).toEqual([202, 272, 242]);
    expect(r.nCalc).toBeCloseTo(12.6643, 3); expect(r.n).toBe(13);
    expect(bridaCircularTipo2({ dDucto: 100, f: 20 }).fCorregido).toBe(true);
    expect(bridaCircularTipo2({ dDucto: 10, f: 35 }).n).toBe(4);
  });
});

describe('espirotubo brida', () => {
  it('copic y espesor', () => {
    expect(ESPIRO_DIAMETROS).toEqual([80, 100, 125, 160, 180, 200, 224, 250, 280, 300, 315]);
    expect(ESPIRO_COPIC[224]).toBe('11281117'); expect(espesorEspiro(200)).toBe(0.5); expect(espesorEspiro(224)).toBe(0.8);
  });
});

describe('brida rectangular tipo 2', () => {
  it('copic y espesor', () => {
    const a = bridaRectangularTipo2({ alto: 300, ancho: 500, f1: 35, f2: 35 });
    expect([a.copic, a.espesor, a.D, a.E, a.n]).toEqual(['11412168', 6, 572, 372, 30]);
    expect(bridaRectangularTipo2({ alto: 300, ancho: 500, f1: 40, f2: 40 }).copic).toBe('11614926');
  });
});

describe('peso de brida', () => {
  it('circular y rectangular', () => {
    // Ø202/272, 13 taladros, 6 mm
    const a = Math.PI / 4 * (272 ** 2 - 202 ** 2) - 13 * Math.PI * 36;
    expect(pesoBridaCircular(272, 202, 13, 6)).toBeCloseTo(a * 6 * 7850e-9, 6);
    expect(pesoBridaCircular(272, 202, 13, 6)).toBeCloseTo(1.6, 0);
    const r = pesoBridaRectangular(572, 372, 502, 302, 30, 4);
    expect(r).toBeCloseTo((572 * 372 - 502 * 302 - (4 - Math.PI) * 225 - 30 * Math.PI * 36) * 4 * 7850e-9, 6);
  });
});

describe('brida rectangular con radio interior', () => {
  it('R = Rext + 1, chapa 6 mm, mismas medidas', () => {
    const r = bridaRectangularRadio({ alto: 300, ancho: 500, f1: 35, f2: 35, rExt: 50 });
    expect([r.R, r.B, r.C, r.D, r.E, r.n, r.copic, r.espesor]).toEqual([51, 502, 302, 572, 372, 30, '11614926', 6]);
    const p = pesoBridaRectangularRadio(572, 372, 502, 302, 51, 30, 6);
    expect(p).toBeCloseTo((572 * 372 - (4 - Math.PI) * 225 - (502 * 302 - (4 - Math.PI) * 51 * 51) - 30 * Math.PI * 36) * 6 * 7850e-9, 6);
  });
});

describe('brida circular tipo 4', () => {
  it('n = ØDb·3,14/150 al alza, mínimo 3', () => {
    const r = bridaCircularTipo4({ dDucto: 300, espiro: false, f: 35 });
    expect([r.Di, r.De, r.Db]).toEqual([302, 372, 342]);
    expect(r.nCalc).toBeCloseTo(7.1592, 3); expect(r.n).toBe(8);
    expect(bridaCircularTipo4({ dDucto: 80, espiro: true, f: 35 }).n).toBe(3);
  });
});

describe('brida rectangular tipo 4 (mallas)', () => {
  it('taladros por lado (hoja 6P tipos 4-6)', () => {
    expect(taladrosLado4(100)).toBe(2); expect(taladrosLado4(120)).toBe(2); expect(taladrosLado4(121)).toBe(3);
    expect(posicionesLado4(270)).toEqual([0, 135, 270]);
    expect(posicionesLado4(271)).toEqual([0, 90.333, 180.667, 271]);
    expect(posicionesLado4(400)).toEqual([0, 100, 200, 300, 400]);
  });
  it('dimensiones', () => {
    const r = bridaRectangularTipo4({ alto: 300, ancho: 500 });
    expect([r.B, r.C, r.D, r.E, r.M, r.N]).toEqual([502, 302, 562, 362, 532, 332]);
    expect(r.n).toBe(2 * (taladrosLado4(532) + taladrosLado4(332)) - 4);
  });
});

describe('brida rectangular tipo 6', () => {
  it('como tipo 4 con R = Rext + 1 y espesor 4', () => {
    const r = bridaRectangularTipo6({ alto: 300, ancho: 500, rExt: 50 });
    expect([r.R, r.D, r.E, r.n, r.espesor]).toEqual([51, 562, 362, 16, 4]);
  });
});

import { juntaCircular, juntaRectangular, JUNTA_ESPIRO, ABRAZADERA } from '../engine/components';
describe('Juntas pasamuros 6.3', () => {
  it('circular: De = DN − 2, Di = DN + 2', () => { expect(juntaCircular(200)).toEqual({ De: 198, Di: 202 }); });
  it('rectangular: E, F, G, H, J, K', () => { expect(juntaRectangular(300, 500)).toEqual({ E: 302, F: 502, G: 300, H: 500, J: 302, K: 304 }); });
  it('tablas espirotubo y abrazaderas', () => {
    expect(JUNTA_ESPIRO[250]).toBe('16832961'); expect(ABRAZADERA[125]).toEqual({ espesor: '120–140', copic: '22112382' });
  });
});

import { alineacionP1P2 } from '../engine/special';
describe('Alineación P1–P2 perpendicular a la cara', () => {
  const p1 = { x: 57586.27, y: 3764.7, z: 30516.17 }, p2 = { x: 57858.98, y: 3492.01, z: 30593.83 };
  it('datos de la foto: D = 393,40 y normal a −45° casi alineada', () => {
    const r = alineacionP1P2(p1, p2, -45);
    expect(r.D).toBeCloseTo(393.4, 1); expect(Math.abs(r.lateral)).toBeLessThan(0.02);
    expect(r.moverX).toBeCloseTo(r.lateral * Math.SQRT1_2, 6); expect(r.moverY).toBeCloseTo(r.lateral * Math.SQRT1_2, 6);
  });
  it('mover P1 deja lateral = 0', () => {
    const r = alineacionP1P2(p1, p2, 0); expect(r.lateral).toBeCloseTo(r.dY, 9);
    const r2 = alineacionP1P2({ x: p1.x + r.moverX, y: p1.y + r.moverY, z: p1.z }, p2, 0); expect(Math.abs(r2.lateral)).toBeLessThan(1e-9);
  });
});

import { codoP1P2 } from '../engine/special';
describe('Codo P1–P2', () => {
  const p1 = { x: 57586.27, y: 3764.7, z: 30516.17 }, p2 = { x: 57858.98, y: 3492.01, z: 30593.83 };
  it('15°: Lh = ΔZ/tan15 y al mover P1 la recta queda a 15°', () => {
    const c = codoP1P2(p1, p2, -45, 15); expect(c.Lh).toBeCloseTo(289.83, 1); expect(c.Lcodo).toBeCloseTo(300.06, 1);
    const q = { x: p1.x + c.p1X, y: p1.y + c.p1Y, z: p1.z }, a = alineacionP1P2(q, p2, -45);
    expect(Math.abs(a.lateral)).toBeLessThan(1e-9); expect(a.inclinacion).toBeCloseTo(15, 6);
  });
  it('al mover P2 también queda a 15°', () => {
    const c = codoP1P2(p1, p2, -45, 15), a = alineacionP1P2(p1, { x: p2.x + c.p2X, y: p2.y + c.p2Y, z: p2.z }, -45);
    expect(Math.abs(a.lateral)).toBeLessThan(1e-9); expect(a.inclinacion).toBeCloseTo(15, 6);
  });
  it('cambiando solo la cota: ΔZ = avance·tan α', () => { const c = codoP1P2(p1, p2, -45, 15); expect(c.dZnecesario).toBeCloseTo(103.34, 1); });
});

import { codoEjeX } from '../engine/special';
describe('Codo con P2 fijo en eje X', () => {
  const p1 = { x: 57219.98, y: 3281.5, z: 30534.29 }, p2 = { x: 57505.37, y: 3281.5, z: 30601.59 };
  it('foto: mover P1 +34,223 en X, D = 293,22, nuevo D = 260,03', () => {
    const c = codoEjeX(p1, p2, 15);
    expect(c.D).toBeCloseTo(293.22, 2); expect(c.moverX).toBeCloseTo(34.223, 3); expect(c.x1).toBeCloseTo(57254.203, 3); expect(c.Dnuevo).toBeCloseTo(260.027, 3); expect(c.alargar).toBeCloseTo(34.223, 3);
  });
  it('P1 a la derecha de P2: mueve en sentido contrario y queda a 15°', () => {
    const c = codoEjeX({ x: 100, y: 0, z: 0 }, { x: -200, y: 0, z: 50 }, 15), q = codoEjeX({ x: c.x1, y: 0, z: 0 }, { x: -200, y: 0, z: 50 }, 15);
    expect(Math.abs(q.moverX)).toBeLessThan(1e-9); expect(q.inclinacion).toBeCloseTo(15, 9);
  });
});

import { evaluarCodos } from '../engine/special';
describe('Qué codo cumple', () => {
  it('foto: 182,49 horizontal, ΔZ 59,54 → 15° no cabe, 30° sí', () => {
    const e = evaluarCodos(Math.hypot(21.24, -181.25), 59.54);
    expect(e.codos[0].cumple).toBe(false); expect(e.codos[0].margen).toBeCloseTo(-39.716, 3); expect(e.codos[1].margen).toBeCloseTo(79.364, 3); expect(e.minimoQueCumple).toBe(30);
  });
  it('solo X: con |ΔY| = 181,25, el 30° (Lh 103,13) no tiene solución', () => {
    const e = evaluarCodos(182.49, 59.54, 181.25); expect(e.codos[1].motivo).toBe('solo-x'); expect(e.minimoQueCumple).toBeNull();
  });
  it('el caso del eje X (293,22 / ΔZ 67,30): 15° cumple', () => { expect(evaluarCodos(285.39, 67.3).minimoQueCumple).toBe(15); });
});

import { nivelesDuctos, descendientes, ordenArbol } from '../engine/ducts';
describe('Árbol de conductos', () => {
  const r = (uid: string, padre: string | null) => ({ uid, padre } as any);
  const rows = [r('a', null), r('b', 'a'), r('c', 'b'), r('d', 'a'), r('e', null)];
  it('niveles: principal 1, ramal 2, subramal 3', () => {
    const n = nivelesDuctos(rows); expect([...'abcde'].map(k => n.get(k))).toEqual([1, 2, 3, 2, 1]);
  });
  it('descendientes y orden del árbol', () => {
    expect(descendientes(rows, 'a').sort()).toEqual(['b', 'c', 'd']);
    expect(ordenArbol([r('a', null), r('e', null), r('b', 'a'), r('c', 'b')]).map(x => x.uid)).toEqual(['a', 'b', 'c', 'e']);
  });
  it('un ciclo no cuelga el cálculo', () => { const n = nivelesDuctos([r('x', 'y'), r('y', 'x')]); expect(n.get('x')).toBeGreaterThan(0); });
});
describe('Conductos: velocidad en ducto y Ø calculado', () => {
  it('foto: 990 m³/h en 110×300 → 8,33 m/s; Ø equiv. Huebscher 192,7', () => {
    const row: any = { uid: 'u', tipo: 3, velTeorica: 10.16, fAlto: 110, fAncho: 300, eCaudal: 990 };
    const c = calcDuct(row, defaultDesign()); expect(c.velTeor).toBe(10.16); expect(c.velForan).toBeCloseTo(8.33, 2); expect(c.dEq).toBeCloseTo(192.67, 1); expect(c.state).toBe('low');
  });
});

import { nuevaLinea } from '../engine/ducts';
describe('Nº de línea', () => {
  it('1, 2A, 2B…; el nivel sale del número', () => {
    expect(nuevaLinea([], 1)).toBe('1');
    expect(nuevaLinea([{ codigo: '1' }, { codigo: '2A' }] as any, 2)).toBe('2B');
    const n = nivelesDuctos([{ uid: 'a', linea: '400ACON5564', padre: null }, { uid: 'b', linea: '2A', padre: 'a' }] as any); expect([n.get('a'), n.get('b')]).toEqual([1, 2]);
  });
});

import { codigoContinuacion } from '../engine/ducts';
describe('Continuación de ramal', () => {
  it('4A → 4AB → 4ABC; nivel igual y cuelga junto al base', () => {
    expect(codigoContinuacion([{ codigo: '4A' }] as any, '4A')).toBe('4AB');
    expect(codigoContinuacion([{ codigo: '4A' }, { codigo: '4AB' }] as any, '4AB')).toBe('4ABC');
    const rows: any[] = [{ uid: 'p', padre: null }, { uid: 'a', padre: 'p' }, { uid: 'ab', padre: 'p', continuaDe: 'a' }, { uid: 'x', padre: 'ab' }];
    const n = nivelesDuctos(rows); expect([n.get('a'), n.get('ab'), n.get('x')]).toEqual([2, 2, 3]);
    expect(descendientes(rows, 'a').sort()).toEqual(['ab', 'x']);
    expect(ordenArbol(rows).map(r => r.uid)).toEqual(['p', 'a', 'ab', 'x']);
  });
});

describe('Conducto circular: velocidad con diámetro', () => {
  it('120 m³/h en Ø100 → 4,24 m/s; ignora alto/ancho', () => {
    const c = calcDuct({ uid: 'u', tipo: 3, forma: 'Circular', fDiam: 100, fAlto: 500, fAncho: 500, eCaudal: 120 } as any, defaultDesign());
    expect(c.velForan).toBeCloseTo(120 / 3600 / (Math.PI * 0.05 ** 2), 6);
  });
});

describe('Ø hidráulico calculado vs diagrama', () => {
  it('110×300 → 192,67; verde si ≥ diagrama; circular = su Ø', () => {
    const d = defaultDesign(); const base: any = { uid: 'u', tipo: 3, forma: 'Rectangular', fAlto: 110, fAncho: 300 };
    expect(calcDuct({ ...base, dhDiagrama: 190 }, d).dhOk).toBe(true); expect(calcDuct({ ...base, dhDiagrama: 200 }, d).dhOk).toBe(false);
    expect(calcDuct({ uid: 'c', tipo: 3, forma: 'Circular', fDiam: 150 } as any, d).dEq).toBeCloseTo(150, 9);
  });
});

import ExcelJS from 'exceljs';
import { importDuctosExportados } from '../io/importExcel';
describe('Importar tabla de Conductos exportada', () => {
  it('reconstruye niveles, ramales y continuaciones', async () => {
    const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet('Conductos');
    ws.addRow(['ID', 'Bloque', 'Sistema', 'Nivel', 'Ref.', 'Nº línea', 'Tipo conducto', 'ØDh diagrama (mm)', 'V teórica diagrama (m/s)', 'Q diagrama (m³/h)', 'Alto conducto (mm)', 'Ancho conducto (mm)', 'Diámetro conducto (mm)', 'V calculada en ducto (m/s)', 'ØDh calculado (mm)']);
    ws.addRow([1, 'B927', 5141, 1, '1', '400ACON5564', 'Rectangular', 400, 7, 4260, 250, 500, null, 9.47, 380.8]);
    ws.addRow([2, 'B927', 5141, 2, '2A', '300ACON5579', 'Rectangular', 300, 7, 1030, 130, 320, null, 6.88, 217.6]);
    ws.addRow([3, 'B927', 5141, 3, '3A', '224ACON5578', 'Rectangular', 224, 7, 990, 150, 290, null, 6.3, 225]);
    ws.addRow([4, 'B927', 5141, 3, '3AB', '224ACON5577', 'Circular-espiro', 100, 7, 120, null, null, 100, 4.2, 100]);
    ws.addRow([5, 'B927', 5141, 2, '2B', '350ACON5585', 'Rectangular', 350, 7, 3260, 250, 500, null, 7.2, 380.8]);
    const r = importDuctosExportados(wb)!; const x = r.rows;
    expect(x.length).toBe(5); expect(x[0].linea).toBe('400ACON5564'); expect(x[0].eCaudal).toBe(4260); expect(x[3].forma).toBe('Circular-espiro'); expect(x[3].fDiam).toBe(100);
    const n = nivelesDuctos(x); expect([...x].map(a => n.get(a.uid))).toEqual([1, 2, 3, 3, 2]);
    expect(x[1].padre).toBe(x[0].uid); expect(x[2].padre).toBe(x[1].uid); expect(x[3].continuaDe).toBe(x[2].uid); expect(x[4].padre).toBe(x[0].uid);
  });
});

describe('Importar tabla exportada con Sale de / Continuación de', () => {
  it('usa las referencias explícitas del árbol', () => {
    const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet('Conductos');
    ws.addRow(['ID', 'Bloque', 'Sistema', 'Nivel', 'Ref.', 'Sale de (Ref.)', 'Continuación de (Ref.)', 'Nº línea', 'Tipo conducto', 'ØDh diagrama (mm)', 'V teórica diagrama (m/s)', 'Q diagrama (m³/h)', 'Alto conducto (mm)', 'Ancho conducto (mm)', 'Diámetro conducto (mm)']);
    ws.addRow([1, 'B1', 5141, 1, '1', null, null, 'L1', 'Rectangular', 400, 7, 4260, 250, 500, null]);
    ws.addRow([2, 'B1', 5141, 2, '2A', '1', null, 'L2', 'Rectangular', 300, 7, 1030, 130, 320, null]);
    ws.addRow([3, 'B1', 5141, 2, '2AB', '1', '2A', 'L3', 'Rectangular', 300, 5, 1030, 130, 320, null]);
    ws.addRow([4, 'B1', 5141, 3, '3A', '2AB', null, 'L4', 'Circular', 100, 7, 120, null, null, 100]);
    const x = importDuctosExportados(wb)!.rows;
    expect(x[1].padre).toBe(x[0].uid); expect(x[2].continuaDe).toBe(x[1].uid); expect(x[2].padre).toBe(x[0].uid); expect(x[3].padre).toBe(x[2].uid);
    const n = nivelesDuctos(x); expect(x.map(a => n.get(a.uid))).toEqual([1, 2, 2, 3]);
  });
});

import { penetracionTipo2, radioPenetracion } from '../engine/components';
describe('Penetraciones tipo 2', () => {
  it('R: 25 / 50 / D/8 múltiplo de 5', () => {
    expect(radioPenetracion(200)).toBe(25); expect(radioPenetracion(201)).toBe(50); expect(radioPenetracion(400)).toBe(50);
    expect(radioPenetracion(410)).toBe(55); expect(radioPenetracion(800)).toBe(100); expect(radioPenetracion(1000)).toBe(125);
  });
  it('rectangular: exterior = interior + 2·Thk, E, F, R1', () => {
    const r = penetracionTipo2({ tipo: 'rectangular', c: 400, d: 200, thk: 2, e1: 10 });
    expect(r.cExt).toBe(404); expect(r.dExt).toBe(204); expect(r.E).toBe(409); expect(r.F).toBe(209);
    expect(r.R).toBe(50); expect(r.e).toBe(10); expect(r.R1).toBe(62.5); expect(r.L).toBe(210); expect(r.cMenorD).toBe(false);
  });
  it('C < D se avisa; e ≥ e1; L ≥ 200 + e1 (e1 = 8 → 208)', () => {
    expect(penetracionTipo2({ tipo: 'oval', c: 100, d: 200, thk: 1 }).cMenorD).toBe(true);
    const r = penetracionTipo2({ tipo: 'rectangular', c: 300, d: 300, thk: 1, e1: 8, e: 5, l: 100 });
    expect(r.e).toBe(8); expect(r.eCorregido).toBe(true); expect(r.L).toBe(208); expect(r.lMin).toBe(208); expect(r.lCorregido).toBe(true);
    expect(penetracionTipo2({ tipo: 'rectangular', c: 300, d: 300, thk: 1, e1: 8, l: 220 }).L).toBe(220);
  });
  it('circular: ØD2 = Ø+2·Thk, ØD3 = ØD2+5, sin E/F/R1', () => {
    const r = penetracionTipo2({ tipo: 'circular', c: 250, thk: 3, e1: 6 });
    expect(r.D2).toBe(256); expect(r.D3).toBe(261); expect(r.E).toBeNull(); expect(r.R1).toBeNull();
  });
});

describe('Penetraciones: cálculo parcial', () => {
  it('E sale con solo C y Thk; R solo en rectangular', () => {
    expect(penetracionTipo2({ tipo: 'rectangular', c: 400, thk: 2 }).E).toBe(409);
    expect(penetracionTipo2({ tipo: 'rectangular', c: 400, thk: 2 }).F).toBeNull();
    expect(penetracionTipo2({ tipo: 'oval', c: 400, d: 200, thk: 2, e1: 5 }).R).toBeNull();
    expect(penetracionTipo2({ tipo: 'oval', c: 400, d: 200, thk: 2, e1: 5 }).R1).toBeNull();
    expect(penetracionTipo2({ tipo: 'rectangular', d: 200, thk: 2 }).R).toBe(50);
  });
  it('sin thk: C = ancho + 2·e1, D = alto + 2·e1, E = C + 5, F = D + 5', () => { const r = penetracionTipo2({ tipo: 'rectangular', c: 400, d: 250, e1: 10 }); expect([r.cExt, r.dExt, r.E, r.F]).toEqual([420, 270, 425, 275]); });
  it('e por defecto = e1', () => { expect(penetracionTipo2({ tipo: 'rectangular', c: 300, d: 200, thk: 1, e1: 6 }).e).toBe(6); });
});
describe('Orden del árbol con continuación', () => {
  it('los ramales propios van antes que la continuación y los suyos', () => {
    const rows: any[] = [{ uid: '2G', padre: null }, { uid: '2GH', padre: null, continuaDe: '2G' }, { uid: '3N', padre: '2GH' }, { uid: '3O', padre: '2GH' }, { uid: '3M', padre: '2G' }];
    expect(ordenArbol(rows).map(r => r.uid)).toEqual(['2G', '3M', '2GH', '3N', '3O']);
  });
});

import { moverRama } from '../engine/ducts';
describe('moverRama', () => {
  const r = (uid: string, codigo: string, padre: string | null = null, continuaDe?: string) => ({ uid, codigo, padre, continuaDe, linea: uid }) as any;
  const base = [r('a', '1'), r('b', '2A', 'a'), r('c', '3A', 'b'), r('d', '2', null), r('e', '2B', 'd')];
  it('renombra si el código ya está en uso', () => {
    const rows = [...base.slice(0, 4), r('e', '2A2', 'd')].map(q => q.uid === 'e' ? { ...q, codigo: '2A' } : q);
    const m = moverRama(rows, 'b', 'd', 'dentro')!;
    expect(m.rows.find(x => x.uid === 'b')!.padre).toBe('d');
    expect(m.rows.find(x => x.uid === 'b')!.codigo).toBe('2B');
    expect(m.renombres).toEqual([{ uid: 'b', de: '2A', a: '2B' }]);
  });
  it('conserva el código si sigue siendo válido', () => {
    const m = moverRama(base, 'b', 'd', 'dentro')!;
    expect(m.rows.find(x => x.uid === 'b')!.codigo).toBe('2A');
    expect(m.renombres).toEqual([]);
  });
  it('renombra los descendientes al cambiar de nivel', () => {
    const m = moverRama(base, 'c', 'a', 'dentro')!; // 3A pasa a nivel 2
    expect(m.rows.find(x => x.uid === 'c')!.codigo).toBe('2C');
    expect(m.renombres).toEqual([{ uid: 'c', de: '3A', a: '2C' }]);
  });
  it('convierte en principal y como continuación', () => {
    const p = moverRama(base, 'b', null, 'principal')!; expect(p.rows.find(x => x.uid === 'b')!.padre).toBeNull(); expect(/^\d+$/.test(p.rows.find(x => x.uid === 'b')!.codigo!)).toBe(true);
    const c = moverRama(base, 'e', 'b', 'continuacion')!; const e = c.rows.find(x => x.uid === 'e')!; expect(e.continuaDe).toBe('b'); expect(e.codigo!.startsWith('2A')).toBe(true);
  });
  it('impide mover dentro de la propia rama', () => { expect(moverRama(base, 'a', 'c', 'dentro')).toBeNull(); });
});
import { layout3d, perfil3d } from '../engine/ductos3d';
describe('ductos 3D', () => {
  const r = (uid: string, o: any = {}) => ({ uid, padre: null, ...o }) as any;
  it('encadena origen y sentido', () => {
    const m = layout3d([r('a', { x0: 100, y0: 0, z0: 50, dir: '+X', longitud: 1000 }), r('b', { padre: 'a', dir: '+Z', longitud: 500 }), r('c', { padre: 'a', continuaDe: 'a', longitud: 200 })]);
    expect(m.get('a')!.p1).toEqual([1100, 0, 50]); expect(m.get('b')!.p0).toEqual([1100, 0, 50]); expect(m.get('b')!.p1).toEqual([1100, 0, 550]);
    expect(m.get('c')!.dir).toBe('+X'); expect(m.get('c')!.p1).toEqual([1300, 0, 50]);
  });
  it('rectangular si la fila lo es y circular si no', () => {
    expect(perfil3d(r('x', { forma: 'Rectangular', fAlto: 300, fAncho: 400 }))).toMatchObject({ forma: 'rect', a: 400, h: 300 });
    expect(perfil3d(r('x', { forma: 'Circular', fDiam: 250 }))).toMatchObject({ forma: 'circ', d: 250 });
  });
  it('no se cuelga con ciclos', () => { expect(layout3d([r('a', { padre: 'b' }), r('b', { padre: 'a' })]).size).toBe(2); });
});

describe('Ductos 3D · nomenclatura, espesor y aire', () => {
  it('parsea 100VENT5616 y ACON', async () => {
    const { nomenclatura } = await import('../engine/ductos3d');
    expect(nomenclatura('100VENT5616')).toEqual({ dh: 100, servicio: 'VENT', num: '5616' });
    expect(nomenclatura('250ACON12').servicio).toBe('ACON');
    expect(nomenclatura('xyz').servicio).toBeNull();
  });
  it('espiro usa espesor normativo y el aire fija el sentido de la flecha', async () => {
    const { layout3d } = await import('../engine/ductos3d');
    const t = [...layout3d([{ uid: 'a', dir: '+X', longitud: 1000, forma: 'Circular-espiro', fDiam: 300, aire: 'exhaustacion' } as never]).values()][0];
    expect(t.pared).toBe(0.8); expect(t.flujo).toBe(-1); expect(t.aire).toBe('exhaustacion');
    const u = [...layout3d([{ uid: 'b', dir: '+X', longitud: 1000, forma: 'Oval', fAncho: 400, fAlto: 200 } as never]).values()][0];
    expect(u.forma).toBe('oval'); expect(u.flujo).toBe(1);
  });
});

describe('Ductos 3D · avisos y espejo', () => {
  it('detecta un cruce y distancia entre segmentos', async () => {
    const { distSegmentos, validar, layout3d, espejoDir } = await import('../engine/ductos3d');
    expect(distSegmentos([0, 0, 0], [10, 0, 0], [5, 3, -5], [5, 3, 5])).toBeCloseTo(3);
    const D = [{ uid: 'a', codigo: '1', dir: '+X', longitud: 2000, x0: 0, y0: 0, z0: 0, forma: 'Circular', fDiam: 300 }, { uid: 'b', codigo: '2', dir: '+Z', longitud: 2000, x0: 1000, y0: 0, z0: -1000, forma: 'Circular', fDiam: 300 }] as never[];
    const av = validar(D, layout3d(D)); expect(av.some(x => x.tipo === 'cruce')).toBe(true);
    expect(espejoDir('+Y')).toBe('-Y'); expect(espejoDir('+X')).toBe('+X');
  });
});

describe('Ductos 3D · recorte', () => {
  it('plano XY oculta por arriba y manual -x oculta el lado negativo', async () => {
    const { planosRecorte, CLIP0 } = await import('../engine/clip3d');
    const mn = [0, 0, 0], mx = [100, 100, 100], p = planosRecorte({ ...CLIP0, pos: 0.5 }, mn, mx)[0]; // se conserva z <= 50
    expect(p[0] * 0 + p[2] * 40 + p[3]).toBeGreaterThan(0); expect(p[2] * 60 + p[3]).toBeLessThan(0);
    const m = planosRecorte({ ...CLIP0, mode: 'manual', dir: '-x', mpos: 0.5 }, mn, mx)[0]; // oculta x < ~50
    expect(m[0] * 10 + m[3]).toBeLessThan(0); expect(m[0] * 90 + m[3]).toBeGreaterThan(0);
    expect(planosRecorte({ ...CLIP0, mode: 'slab', step: 20 }, mn, mx)).toHaveLength(2);
  });
});

describe('Ductos 3D · piezas y giro', () => {
  it('codo en un cambio de dirección, recorte de ramal y giro de rama', async () => {
    const { layout3d, giroRama } = await import('../engine/ductos3d'), { piezas3d } = await import('../engine/ductos3dPiezas');
    const D = [
      { uid: 'a', codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0, forma: 'Circular', fDiam: 300 },
      { uid: 'b', codigo: '1B', dir: '+Y', longitud: 2000, padre: 'a', forma: 'Circular', fDiam: 300 },
      { uid: 'c', codigo: '1C', dir: '+Y', longitud: 1000, continuaDe: 'b', forma: 'Circular', fDiam: 200 },
      { uid: 'd', codigo: '1D', dir: '+Z', longitud: 800, padre: 'b', forma: 'Circular', fDiam: 150 },
    ] as never[];
    const p = piezas3d([...layout3d(D).values()]);
    expect(p.codos).toHaveLength(1); expect(p.codos[0].theta).toBeCloseTo(Math.PI / 2);
    expect(p.trim.get('a')![1]).toBeCloseTo(300); expect(p.trim.get('b')![0]).toBeCloseTo(300);
    expect(p.reductores.length + p.trim.get('d')![0]).toBeGreaterThan(0);
    const g = giroRama(D, 'a', 'z', 90); expect(g.a.dir).toBe('+Y'); expect(g.b.dir).toBe('-X'); expect(g.d.dir).toBe('+Z');
  });
});
