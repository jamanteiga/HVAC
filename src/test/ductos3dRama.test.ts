import { describe, it, expect } from 'vitest';
import { chaflan45 } from '../engine/ruta3d';
import { riteMin, layout3d } from '../engine/ductos3d';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import type { DuctRow } from '../engine/types';

const fila = (o: Partial<DuctRow>) => ({ forma: 'Circular-espiro', fDiam: 200, aire: 'IMP', ...o }) as DuctRow;
const suma = (l: { v: number[]; len: number }[]) => l.reduce((s, x) => [s[0] + x.v[0] * x.len, s[1] + x.v[1] * x.len, s[2] + x.v[2] * x.len], [0, 0, 0]);

describe('chaflán 45° y RITE', () => {
  it('conserva el destino y mete un tramo diagonal en cada esquina', () => {
    const legs = [{ v: [1, 0, 0] as [number, number, number], len: 2000 }, { v: [0, 1, 0] as [number, number, number], len: 1500 }, { v: [0, 0, 1] as [number, number, number], len: 1000 }];
    const r = chaflan45(legs, 200), a = suma(legs), b = suma(r);
    expect(r.length).toBe(5); expect(Math.abs(a[0] - b[0])).toBeLessThan(2); expect(Math.abs(a[1] - b[1])).toBeLessThan(2); expect(Math.abs(a[2] - b[2])).toBeLessThan(2);
    expect(chaflan45(legs, 0).length).toBe(3);
  });
  it('espesores RITE', () => { expect(riteMin('int', 'calor')).toBe(20); expect(riteMin('int', 'frio')).toBe(30); expect(riteMin('ext', 'calor')).toBe(30); expect(riteMin('ext', 'frio')).toBe(50); });
});

describe('rama: derivación en el tubo, tipo y aislamiento', () => {
  const prepara = () => { useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0, linea: '1' }), fila({ uid: 'b', id: 2, codigo: '1A', continuaDe: 'a', dir: '+X', longitud: 1000, linea: '1' })]); return crearOps('ducts3d', () => {}); };
  it('derivarEn parte el tubo y crea la derivación en el corte', () => {
    const ops = prepara(); expect(ops.derivarEn('a', 1200, '45', '+Y')).toBeNull();
    const D = useStore.getState().project.ducts3d!, L = layout3d(D), der = D.find(r => r.deriv === '45')!;
    expect(der).toBeTruthy(); expect(Math.round(L.get(der.uid)!.p0[0])).toBe(1200); expect(D.length).toBe(4);
  });
  it('convertirRama y aislarRama actúan sobre la rama', () => {
    const ops = prepara(); expect(ops.convertirRama('a', 'Rectangular')).toBe(2);
    let D = useStore.getState().project.ducts3d!; expect(D.every(r => r.forma === 'Rectangular')).toBe(true);
    ops.convertirRama('a', 'espiroAis'); D = useStore.getState().project.ducts3d!; expect(D.every(r => r.aislado && r.forma === 'Circular-espiro')).toBe(true);
    ops.aislarRama('a', 'ext', 'frio'); D = useStore.getState().project.ducts3d!; expect(layout3d(D).get('a')!.ais).toBe(50);
    ops.medidasRama('b', { d: 150 }); expect(useStore.getState().project.ducts3d!.find(r => r.uid === 'b')!.fDiam).toBe(160);   // el espirotubo solo existe en los Ø de su serie: 150 → 160
  });
});

describe('respoolLinea', () => {
  it('rehace el spooleado de una línea sin tocar las demás', async () => {
    const { calcularSpoolsLim } = await import('../engine/spools3d');
    const f = (o: Partial<DuctRow>) => ({ forma: 'Circular-espiro', fDiam: 200, aire: 'IMP', ...o }) as DuctRow;
    useStore.getState().replaceRows('ducts3d', [f({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 4000, x0: 0, y0: 0, z0: 0, linea: 'A' }), f({ uid: 'z', id: 2, codigo: '2', dir: '+X', longitud: 4000, x0: 0, y0: 3000, z0: 0, linea: 'B' })]);
    const ops = crearOps('ducts3d', () => {}), lim = { maxL: 1500, maxP: 80 };
    ops.spoolear(lim); const n0 = useStore.getState().project.ducts3d!.length;
    const filaA = () => useStore.getState().project.ducts3d!.filter(r => r.codigo?.startsWith('1') || r.linea === 'A');
    const nB = useStore.getState().project.ducts3d!.filter(r => r.linea === 'B').length;
    // alarga la primera parte de la línea A 1000 mm y rehace
    const a = useStore.getState().project.ducts3d!.find(r => r.uid === 'a')!; useStore.getState().update('ducts3d', 'a', { longitud: (a.longitud ?? 0) + 1000 });
    const r = ops.respoolLinea('a', lim); expect(typeof r).toBe('object');
    const D = useStore.getState().project.ducts3d!; expect(calcularSpoolsLim(D, layout3d(D), lim).cortes).toBe(0);
    expect(D.filter(x => x.linea === 'B').length).toBe(nB); expect(D.length).toBeGreaterThanOrEqual(n0); void filaA;
    expect(Math.round(layout3d(D).get('z')!.long)).toBeGreaterThan(0);
  });
});
