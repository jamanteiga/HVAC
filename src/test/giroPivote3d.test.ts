import { describe, it, expect } from 'vitest';
import { planGiro, rotaVec } from '../engine/giroPivote3d';
import { layout3d } from '../engine/ductos3d';
const base = { id: 1, bloque: '', sistema: '', forma: 'Circular', eCaudal: 1, fDiam: 200, eDiam: 200, dir: '+X', padre: null, continuaDe: null } as any;
const red = () => [{ ...base, uid: 'a', codigo: '1', longitud: 2000, x0: 0, y0: 0, z0: 0 }, { ...base, uid: 'b', codigo: '2', longitud: 1000, padre: 'a', dir: '+Y' }, { ...base, uid: 'c', codigo: '1B', longitud: 500, continuaDe: 'a', dir: '+X' }] as any[];
const aplica = (D: any[], pl: any) => D.map(r => (pl.parches[r.uid] ? { ...r, ...pl.parches[r.uid] } : r));
describe('giro alrededor de un punto', () => {
  it('rotaVec: 90° sobre Z lleva X a Y', () => { const v = rotaVec([1, 0, 0], [0, 0, 1], Math.PI / 2); expect(v[0]).toBeCloseTo(0); expect(v[1]).toBeCloseTo(1); });
  it('línea principal sobre el centro de su extremo final: se mueve el origen y todo gira rígido', () => {
    const D = red().filter(r => r.uid !== 'c'), pl = planGiro(D, 'a', [2000, 0, 0], [0, 0, 1], 90); expect(pl.error).toBeUndefined();
    const L = layout3d(aplica(D, pl)); expect(L.get('a')!.p1[0]).toBeCloseTo(2000); expect(L.get('a')!.p1[1]).toBeCloseTo(0); expect(L.get('a')!.p0[1]).toBeCloseTo(-2000); expect(L.get('a')!.p0[0]).toBeCloseTo(2000);
    expect(L.get('b')!.v[0]).toBeCloseTo(-1); // el ramal que iba a +Y ahora va a −X
    expect(pl.previa).toHaveLength(2);
  });
  it('ángulo libre (30°): sentido libre y ramal acompaña', () => {
    const D = red().filter(r => r.uid !== 'c'), L = layout3d(aplica(D, planGiro(D, 'a', [0, 0, 0], [0, 0, 1], 30))); expect(L.get('a')!.v[0]).toBeCloseTo(Math.cos(Math.PI / 6)); expect(L.get('a')!.libre).toBe(true);
    expect(L.get('b')!.p0[0]).toBeCloseTo(L.get('a')!.p1[0]); expect(L.get('b')!.p0[1]).toBeCloseTo(L.get('a')!.p1[1]);
  });
  it('un tramo conectado solo gira sobre su inicio, salvo que se permita separarlo', () => {
    const D = red(), b = D.find(r => r.uid === 'b'); expect(b).toBeTruthy();
    expect(planGiro(D, 'b', [2000, 500, 0], [0, 0, 1], 45, false).error).toBeTruthy();
    const sobreInicio = planGiro(D, 'b', [2000, 0, 0], [0, 0, 1], 45, false); expect(sobreInicio.error).toBeUndefined(); expect(sobreInicio.separa).toBe(false); expect(sobreInicio.parches.b.x0).toBeUndefined();
    const sep = planGiro(D, 'b', [2000, 500, 0], [1, 0, 0], 90, true); expect(sep.separa).toBe(true); expect(sep.parches.b.padre).toBeUndefined(); expect('x0' in sep.parches.b).toBe(true);
  });
});
