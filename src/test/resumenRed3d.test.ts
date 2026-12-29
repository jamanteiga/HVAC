import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { resumenRed, distanciasMinimas } from '../engine/resumenRed3d';
import type { Obstaculo3d } from '../engine/obstaculos3d';
import type { DuctRow } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
const red = (q: number | undefined) => {
  useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
  ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: q, forma: 'Rectangular', fAncho: 400, fAlto: 300, eAncho: 400, eAlto: 300 } as never);
  ops.codo(rows()[0].uid, 90, '+Y'); const b = rows().find(r => r.continuaDe)!; useStore.getState().update(C, b.uid, { longitud: 2000 } as never);
  return { D: rows(), lay: layout3d(rows()) };
};
const caja = (id: string, a: [number, number, number], b: [number, number, number]): Obstaculo3d => ({ id, tipo: 'estructura', nombre: id, forma: 'caja', a, b, atravesable: false });

describe('resumen de la red 3D', () => {
  it('cuenta tramos, longitud y velocidades (v = Q / 3600 / área)', () => {
    const { D, lay } = red(3600); const r = resumenRed(D, lay);
    expect(r.tramos).toBe(2); expect(r.longitudM).toBeGreaterThan(4.9); expect(r.longitudM).toBeLessThanOrEqual(5.01);
    expect(r.vMax!.v).toBeCloseTo(1 / 0.12, 3); expect(r.qMax!.q).toBe(3600); expect(r.codos).toBe(1); expect(r.derivaciones).toBe(0);
  });
  it('sin caudal no hay velocidades y se cuentan los tramos sin caudal', () => {
    const { D, lay } = red(undefined); const r = resumenRed(D, lay); expect(r.vMax).toBeNull(); expect(r.sinCaudal).toBe(r.tramos);
  });
});

describe('distancias mínimas a obstáculos', () => {
  it('ordena de menor a mayor y respeta el umbral', () => {
    const { D, lay } = red(1000), t = lay.get(D[0].uid)!, y0 = t.p0[1], z0 = t.p0[2];
    const cerca = caja('cerca', [500, y0 + 150 + 30, z0 - 50], [800, y0 + 400, z0 + 50]), lejos = caja('lejos', [500, y0 + 150 + 180, z0 - 50], [800, y0 + 600, z0 + 50]);
    const a = distanciasMinimas(D, lay, [lejos, cerca], 300);
    expect(a.length).toBeGreaterThanOrEqual(2); for (let i = 1; i < a.length; i++) expect(a[i].dist).toBeGreaterThanOrEqual(a[i - 1].dist);
    expect(a[0].obst).toBe('cerca'); expect(a.every(x => x.dist < 300)).toBe(true);
    const d0 = a[0].dist; expect(distanciasMinimas(D, lay, [lejos, cerca], d0)).toHaveLength(0); expect(distanciasMinimas(D, lay, [lejos, cerca], d0 + 1).length).toBeGreaterThanOrEqual(1);
    expect(distanciasMinimas(D, lay, [], 300)).toHaveLength(0); expect(distanciasMinimas(D, lay, [cerca], 0)).toHaveLength(0);
  });
});
