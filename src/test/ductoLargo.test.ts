// Ducto muy largo (100 000 mm = 100 m): trazado, piezas, resumen, pérdida de carga, pendientes y acceso se mantienen coherentes.
import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { resumenRed } from '../engine/resumenRed3d';
import { perdidaRed } from '../engine/perdida3d';
import { pendientes, faltaAcceso } from '../engine/mantenimientoPendiente3d';
import type { DuctRow } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
const AIRE = { tC: 24, presionPa: 101325 };
const MED = { forma: 'Rectangular', fAncho: 600, fAlto: 400, eAncho: 600, eAlto: 400 };
const nueva = (long: number, dir = '+X') => { useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {}); ops.crear(null, { linea: 'L', codigo: '1', dir, longitud: long, eCaudal: 7200, ...MED } as never); return ops; };
const perd = () => { const p = useStore.getState().project, D = rows(); return perdidaRed(D, layout3d(D), AIRE, p.accessories, p.materials); };
const finitos = (o: unknown): boolean => typeof o === 'number' ? Number.isFinite(o) : Array.isArray(o) ? o.every(finitos) : o && typeof o === 'object' ? Object.values(o as object).every(finitos) : true;

describe('ducto de 100 000 mm', () => {
  it('un solo tramo recto: geometría exacta y sin números raros', () => {
    nueva(100000); const lay = layout3d(rows()), t = [...lay.values()][0];
    expect(t.long).toBe(100000); expect(Math.hypot(t.p1[0] - t.p0[0], t.p1[1] - t.p0[1], t.p1[2] - t.p0[2])).toBeCloseTo(100000, 6);
    expect(finitos(piezas3d([...lay.values()]))).toBe(true);
    const r = resumenRed(rows(), lay); expect(r.longitudM).toBe(100); expect(r.tramos).toBe(1);
  });
  it('pérdida de carga: fricción proporcional a la longitud (100 m = 10 × 10 m)', () => {
    nueva(10000); const f10 = [...perd().tramos.values()][0].fric;
    nueva(100000); const r = perd(), f100 = [...r.tramos.values()][0].fric;
    expect(f100 / f10).toBeCloseTo(10, 9); expect(Number.isFinite(f100)).toBe(true); expect(f100).toBeGreaterThan(0); expect(finitos(r.critica)).toBe(true);
  });
  it('codos con tramos de 100 m: las coordenadas del último punto suman las longitudes', () => {
    const ops = nueva(100000); ops.codo(rows()[0].uid, 90, '+Y');
    const b = rows().find(r => r.continuaDe)!; useStore.getState().update(C, b.uid, { longitud: 100000 } as never);
    ops.codo(b.uid, 90, '+Z'); const c = rows().find(r => r.continuaDe && r.uid !== b.uid)!; useStore.getState().update(C, c.uid, { longitud: 100000 } as never);
    const lay = layout3d(rows()), tr = [...lay.values()];
    expect(tr.length).toBeGreaterThanOrEqual(3); expect(finitos(tr.map(t => [t.p0, t.p1, t.long]))).toBe(true);
    const z = Math.max(...tr.map(t => t.p1[2])), y = Math.max(...tr.map(t => t.p1[1])), x = Math.max(...tr.map(t => t.p1[0]));
    expect(z).toBeGreaterThan(99000); expect(y).toBeGreaterThan(99000); expect(x).toBeGreaterThan(99000);
    expect(finitos(piezas3d(tr))).toBe(true);
    const r = perd(); expect(finitos([...r.tramos.values()])).toBe(true); expect(r.hojas.length).toBe(1);
    const p = pendientes(rows(), lay); expect(finitos(p.bajos)).toBe(true);
    expect(finitos(faltaAcceso(rows(), lay, [], 500))).toBe(true);
  });
  it('pendiente de un tramo inclinado largo no pierde precisión', () => {
    const ops = nueva(100000); ops.codo(rows()[0].uid, 90, '+Z'); const b = rows().find(r => r.continuaDe)!; useStore.getState().update(C, b.uid, { longitud: 100000 } as never);
    const lay = layout3d(rows()), p = pendientes(rows(), lay); expect(finitos(p.bajos)).toBe(true); expect(p.tramos.some(t => t.clase === 'vertical')).toBe(true);
    expect([...lay.values()].some(t => Math.abs(t.p1[2] - t.p0[2] - 100000) < 1e-6)).toBe(true);
  });
});
