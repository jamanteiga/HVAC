import { describe, it, expect } from 'vitest';
import { cfEspesor, cfDetalle, cfAisCompuerta, cfAreaCirc, filtroEMC, GPD } from './m6extra';
import { escenaPenCF } from './escena3d_b';

describe('Penetraciones cortafuegos (6.20)', () => {
  it('tabla 29J-1: espesor por mayor dimensión', () => {
    expect([cfEspesor(300), cfEspesor(301), cfEspesor(530), cfEspesor(531)]).toEqual([3, 4, 4, 5]);
    expect(cfEspesor(0)).toBeNull();
  });
  it('detalle según división y sección libre (límites inclusivos en 0,02 y 0,075)', () => {
    expect(cfDetalle('mamparoA', 0.02)?.hoja).toMatch(/^29A/);
    expect(cfDetalle('mamparoA', 0.0201)?.hoja).toMatch(/^29B/);
    expect(cfDetalle('mamparoA', 0.075)?.hoja).toMatch(/^29B/);
    expect(cfDetalle('mamparoA', 0.0751)).toMatchObject({ compuerta: true });
    expect(cfDetalle('cubiertaA', 0.1)?.hoja).toMatch(/^29F/);
    expect(cfDetalle('mamparoB', 0.02)).toBeNull();
    expect(cfDetalle('mamparoB', 0.03)?.hoja).toMatch(/^29G/);
  });
  it('29K: aislamiento con compuerta', () => {
    expect(cfAisCompuerta('A0', 150)).toMatch(/No hace falta/);
    expect(cfAisCompuerta('A30', 149)).toBeNull();
    expect(cfAisCompuerta('A60', 239)).toBeNull();
    expect(cfAisCompuerta('A60', 240)).toMatch(/1100 mm/);
    expect(cfAisCompuerta('A60', 450)).toMatch(/3 a 5 mm/);
  });
  it('área circular y escena sin aislamiento atravesando el mamparo', () => {
    expect(cfAreaCirc(160)).toBeCloseTo(0.02011, 4);
    const e = escenaPenCF({ forma: 'circ', A: 250, area: 0.049, longitud: 900 })!;
    const ais = e.piezas.filter(p => p.nombre.startsWith('Aislamiento')) as { z: number; largo: number }[];
    expect(ais).toHaveLength(2);
    ais.forEach(a => expect(Math.abs(a.z) - a.largo / 2).toBeGreaterThanOrEqual(7.5 - 1e-9));
  });
});

describe('Filtro EMC (6.19) y GPD (6.21)', () => {
  it('tabla 28A-2', () => {
    expect(filtroEMC({ kind: 'circ', D1: 200 })).toEqual({ D2: 198 });
    expect(filtroEMC({ kind: 'rect', C: 300, E: 200, R1: 20 })).toEqual({ A: 298, B: 198, R2: 19 });
    expect(filtroEMC({ kind: 'circ' })).toBeNull();
  });
  it('tabla 30A-2: D1 > D2 > ØDN', () => { GPD.forEach(([dn, d1, d2]) => { expect(d1).toBeGreaterThan(d2); expect(d2).toBeGreaterThan(dn); }); });
});
