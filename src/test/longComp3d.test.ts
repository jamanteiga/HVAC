import { describe, it, expect } from 'vitest';
import { planLongComp, integridad3d } from '../engine/longComp3d';
const base = { id: 1, bloque: '', sistema: '', forma: 'Circular', eCaudal: 1, fDiam: 200, eDiam: 200, dir: '+X', x0: 0, y0: 0, z0: 0, padre: null } as any;
const red = () => [{ ...base, uid: 'A', codigo: '1', longitud: 3000, continuaDe: null }, { ...base, uid: 'C', codigo: '1C', longitud: 300, continuaDe: 'A', x0: null, y0: null, z0: null, comp: { kind: 'damper', nombre: 'D', ficha: 'x' } }, { ...base, uid: 'B', codigo: '1D', longitud: 2000, continuaDe: 'C', x0: null, y0: null, z0: null }];
describe('planLongComp', () => {
  it('con dos vecinos pide elegir', () => expect(planLongComp(red(), 'C', 500).elegir).toBe(true));
  it('cede el siguiente / el anterior / mitad: la suma de la línea se conserva', () => {
    for (const [m, esp] of [['B', { C: 500, B: 1800 }], ['A', { A: 2800, C: 500 }], ['mitad', { A: 2900, C: 500, B: 1900 }]] as const) { const p = planLongComp(red(), 'C', 500, m); expect(p.nuevo).toEqual(esp); }
  });
  it('rechaza si no cabe y no cambia nada', () => { const p = planLongComp(red(), 'C', 5000, 'B'); expect(p.error).toBeTruthy(); expect(p.nuevo).toEqual({}); });
  it('acortar devuelve la longitud al vecino elegido', () => expect(planLongComp(red(), 'C', 200, 'A').nuevo).toEqual({ A: 3100, C: 200 }));
});
describe('planLongComp con otros componentes alrededor', () => {
  it('salta una junta contigua y readapta el tubo que hay más allá', () => {
    const D = red(); D.splice(2, 0, { ...base, uid: 'J', codigo: '1J', longitud: 150, continuaDe: 'C', x0: null, y0: null, z0: null, comp: { kind: 'junta', nombre: 'J', ficha: 'x' } } as any); D[3].continuaDe = 'J';
    const p = planLongComp(D, 'C', 500, 'B'); expect(p.nuevo).toEqual({ C: 500, B: 1800 }); expect(planLongComp(D, 'C', 500).elegir).toBe(true);
  });
  it('un codo corta la búsqueda: sin vecino recto la línea se alarga', () => {
    const D = red(); D[2].dir = '+Y'; D[2].continuaDe = 'C'; const p = planLongComp(D, 'C', 500); expect(p.nuevo.C).toBe(500); expect(Object.keys(p.nuevo)).toEqual(['C', 'A']);
  });
});
describe('alargar o acortar un tramo de ducto: el resto no se mueve', () => {
  it('A +500 hace ceder al siguiente tramo recto (saltando el componente); A −300 se lo devuelve', () => {
    const D = red(); const p = planLongComp(D, 'A', 3500); expect(p.nuevo).toEqual({ A: 3500, B: 1500 });
    expect(planLongComp(D, 'A', 2700).nuevo).toEqual({ A: 2700, B: 2300 });
  });
  it('rechaza si el siguiente no cabe o el tramo queda muy corto; el último tramo no compensa nada', () => {
    expect(planLongComp(red(), 'A', 6000).error).toBeTruthy(); expect(planLongComp(red(), 'A', 50).error).toBeTruthy();
    expect(planLongComp(red(), 'B', 2500).nuevo).toEqual({ B: 2500 });
  });
});
describe('integridad3d', () => {
  it('red correcta sin hallazgos; detecta huérfanos, duplicados y ciclos', () => {
    expect(integridad3d(red())).toEqual([]);
    const m = red(); m[2].continuaDe = 'X'; expect(integridad3d(m).some(f => /ya no existe/.test(f.texto))).toBe(true);
    const d = red(); d.push({ ...d[0] }); expect(integridad3d(d).some(f => /duplicado/.test(f.texto))).toBe(true);
    const c = red(); c[0].continuaDe = 'B'; expect(integridad3d(c).some(f => /ciclo/.test(f.texto))).toBe(true);
  });
});
