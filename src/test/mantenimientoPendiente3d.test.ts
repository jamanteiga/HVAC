// Espacio de mantenimiento y pendientes / puntos bajos (informativos).
import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d, type Tramo3d } from '../engine/ductos3d';
import { faltaAcceso, pendientes } from '../engine/mantenimientoPendiente3d';
import type { Obstaculo3d } from '../engine/obstaculos3d';
import type { DuctRow } from '../engine/types';

type V = [number, number, number];
const mk = (uid: string, p0: V, p1: V, comp?: string): Tramo3d => {
  const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
  return { uid, p0, p1, v: [(p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L, (p1[2] - p0[2]) / L], long: L, forma: 'circ', d: 200, a: 200, h: 200, pared: 1, ex: [0, 0, 1], comp } as unknown as Tramo3d;
};
const red = (ts: Tramo3d[], enlaces: Record<string, string> = {}) => {
  const D = ts.map(t => ({ uid: t.uid, codigo: t.uid.toUpperCase(), continuaDe: enlaces[t.uid] }) as unknown as DuctRow);
  return { D, lay: new Map(ts.map(t => [t.uid, t])) };
};

describe('pendientes y puntos bajos', () => {
  it('pendiente en %: sube 100 mm en 2000 mm horizontales = 5 %; vertical y horizontal se clasifican', () => {
    const { D, lay } = red([mk('a', [0, 0, 0], [2000, 0, 100]), mk('b', [0, 0, 0], [1000, 0, 0]), mk('c', [0, 0, 0], [0, 0, 1000])]);
    const r = pendientes(D, lay), p = new Map(r.tramos.map(x => [x.uid, x]));
    expect(p.get('a')!.pct).toBeCloseTo(100 / 2000 * 100, 9); expect(p.get('a')!.clase).toBe('inclinado');
    expect(p.get('b')!.clase).toBe('horizontal'); expect(p.get('c')!.clase).toBe('vertical');
  });
  it('valle en V: baja y luego sube → un punto bajo con la caída correcta', () => {
    const { D, lay } = red([mk('a', [0, 0, 1000], [1000, 0, 0]), mk('b', [1000, 0, 0], [2000, 0, 600])], { b: 'a' });
    const r = pendientes(D, lay); expect(r.bajos).toHaveLength(1); expect(r.bajos[0]).toMatchObject({ uid: 'b', z: 0, caida: 600 });
  });
  it('valle en U con tramo horizontal abajo: se marca el tramo del fondo', () => {
    const { D, lay } = red([mk('a', [0, 0, 1000], [0, 0, 0]), mk('b', [0, 0, 0], [2000, 0, 0]), mk('c', [2000, 0, 0], [2000, 0, 800])], { b: 'a', c: 'b' });
    const r = pendientes(D, lay); expect(r.bajos).toHaveLength(1); expect(r.bajos[0]).toMatchObject({ uid: 'b', caida: 800 });
  });
  it('sin valle: solo baja, solo sube o es un escalón → ningún punto bajo', () => {
    for (const zs of [[1000, 500, 0], [0, 500, 1000], [0, 0, 500]]) {
      const ts = [mk('a', [0, 0, zs[0]], [1000, 0, zs[1]]), mk('b', [1000, 0, zs[1]], [2000, 0, zs[2]])]; const { D, lay } = red(ts, { b: 'a' });
      expect(pendientes(D, lay).bajos).toHaveLength(0);
    }
  });
  it('pendiente mínima de drenaje: marca los horizontales que no llegan', () => {
    const { D, lay } = red([mk('a', [0, 0, 0], [2000, 0, 5]), mk('b', [0, 0, 0], [2000, 0, 60])]);
    expect(pendientes(D, lay, 1).planos).toEqual(['a']); expect(pendientes(D, lay, 0).planos).toEqual([]);
  });
  it('con una red real (U hecha con codos) detecta el punto bajo', () => {
    const C = 'ducts3d' as const; useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {}), rows = () => useStore.getState().project[C] as DuctRow[];
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 2000, eCaudal: 1000, forma: 'Rectangular', fAncho: 300, fAlto: 200, eAncho: 300, eAlto: 200 } as never);
    let u = rows()[0].uid; for (const d of ['-Z', '+X', '+Z']) { ops.codo(u, 90, d as never); u = rows().find(r => r.continuaDe === u)!.uid; useStore.getState().update(C, u, { longitud: 1500 } as never); }
    const D = rows(), r = pendientes(D, layout3d(D)); expect(r.bajos.length).toBeGreaterThanOrEqual(1); expect(r.bajos[0].caida).toBeGreaterThan(1000);
  });
});

describe('espacio libre de mantenimiento', () => {
  const dam = () => mk('d', [0, 0, 0], [300, 0, 0], 'damper');
  it('un tramo ajeno a 200 mm del damper invade los 500 mm de acceso; uno a 800 mm no; los conectados no cuentan', () => {
    const { D, lay } = red([dam(), mk('cerca', [0, 0, 200 + 100 + 100], [300, 0, 300 + 100 + 100 + 0]), mk('lejos', [0, 0, 1100], [300, 0, 1100]), mk('vecino', [300, 0, 0], [900, 0, 0])], { vecino: 'd' });
    const f = faltaAcceso(D, lay, [], 500), con = f.map(x => x.con);
    expect(con).toContain('CERCA'); expect(con).not.toContain('LEJOS'); expect(con).not.toContain('VECINO'); expect(f.every(x => x.dist < 500)).toBe(true);
  });
  it('obstáculos: un mamparo a 300 mm invade; uno atravesable o una zona no; sin damper no hay nada', () => {
    const caja = (id: string, z0: number, extra: Partial<Obstaculo3d> = {}): Obstaculo3d => ({ id, tipo: 'estructura', nombre: id, forma: 'caja', a: [-500, -500, z0], b: [500, 500, z0 + 20], atravesable: false, ...extra });
    const { D, lay } = red([dam()]), r = (o: Obstaculo3d[]) => faltaAcceso(D, lay, o, 500).map(x => x.con);
    expect(r([caja('m1', 400)])).toEqual(['m1']); expect(r([caja('m2', 400, { atravesable: true })])).toEqual([]); expect(r([caja('z', 400, { tipo: 'mantenimiento' })])).toEqual([]); expect(r([caja('lejos', 900)])).toEqual([]);
    const sin = red([mk('x', [0, 0, 0], [300, 0, 0])]); expect(faltaAcceso(sin.D, sin.lay, [caja('m1', 400)], 500)).toEqual([]); expect(faltaAcceso(D, lay, [caja('m1', 400)], 0)).toEqual([]);
  });
  it('ordena de menor a mayor distancia', () => {
    const { D, lay } = red([dam(), mk('t1', [0, 0, 450], [300, 0, 450]), mk('t2', [0, 0, 300], [300, 0, 300])]); const f = faltaAcceso(D, lay, [], 500);
    for (let i = 1; i < f.length; i++) expect(f[i].dist).toBeGreaterThanOrEqual(f[i - 1].dist);
  });
});
