import { describe, it, expect } from 'vitest';
import { geoTramo, caraEn, mejorMarca, mejorArista, marcaCercana, resDeCara, resDeArista, posicionSobreEje, SNAPS_TODOS, type Proy } from '../engine/snap3d';
import type { Tramo3d } from '../engine/ductos3d';
const base = { dir: '+X', v: [1, 0, 0], libre: false, aire: 'impulsion', flujo: 1, linea: '1', pared: 1 } as const;
const rect = { ...base, uid: 'r', p0: [0, 0, 0], p1: [1000, 0, 0], long: 1000, forma: 'rect', d: 0, a: 600, h: 300 } as unknown as Tramo3d;
const circ = { ...base, uid: 'c', p0: [0, 2000, 0], p1: [1000, 2000, 0], long: 1000, forma: 'circ', d: 400, a: 400, h: 400 } as unknown as Tramo3d;
const top: Proy = p => [p[0] * 0.2 + 50, p[1] * 0.2 + 50]; // vista en planta ortogonal, 0,2 px/mm
describe('snap3d', () => {
  it('rectangular: 8 vértices, 12 aristas, 6 caras, osnap de extremo/medio/centro', () => {
    const g = geoTramo(rect); expect(g.vertices.length).toBe(8); expect(g.aristas.length).toBe(12); expect(g.caras.length).toBe(6);
    expect(g.snaps.filter(s => s.tipo === 'extremo').length).toBe(8); expect(g.snaps.filter(s => s.tipo === 'medio').length).toBe(13); expect(g.snaps.filter(s => s.tipo === 'centro').length).toBe(2 + 6);
    const lon = g.aristas.filter(a => a.id.startsWith('l')); expect(lon.every(a => Math.abs(a.long - 1000) < 1e-6)).toBe(true);
    const x = g.vertices.map(v => v.p); expect(Math.max(...x.map(p => Math.abs(p[1])))).toBeCloseTo(300); expect(Math.max(...x.map(p => Math.abs(p[2])))).toBeCloseTo(150);
  });
  it('circular: cuadrantes, circunferencias y cara lateral', () => {
    const g = geoTramo(circ); expect(g.vertices.length).toBe(8); expect(g.aristas.filter(a => a.kind === 'circulo').length).toBe(2); expect(g.aristas.filter(a => a.kind === 'recta').length).toBe(4); expect(g.caras.length).toBe(3);
    for (const q of g.snaps.filter(s => s.tipo === 'cuadrante')) expect(Math.hypot(q.p[1] - 2000, q.p[2])).toBeCloseTo(200);
    const c = g.aristas.find(a => a.id === 'c1')!; expect(c.c).toEqual([1000, 2000, 0]); expect(c.long).toBeCloseTo(Math.PI * 400, 0);
  });
  it('recortes (codos): la parte recta es más corta', () => { const g = geoTramo(rect, [100, 250]); const xs = g.vertices.map(v => v.p[0]); expect(Math.min(...xs)).toBeCloseTo(100); expect(Math.max(...xs)).toBeCloseTo(750); });
  it('caraEn identifica la cara por el punto de impacto', () => {
    const g = geoTramo(rect); expect(caraEn(g, [500, 300, 0])!.id).toBe('-x'); expect(caraEn(g, [500, -300, 20])!.id).toBe('+x'); expect(caraEn(g, [500, 20, 150])!.id).toBe('-y'); expect(caraEn(g, [500, 20, -150])!.id).toBe('+y'); expect(caraEn(g, [0, 10, 10])!.id).toBe('ini'); expect(caraEn(g, [1000, 10, 10])!.id).toBe('fin');
    const gc = geoTramo(circ), l = caraEn(gc, [500, 2200, 0])!; expect(l.id).toBe('lat'); expect(l.n[1]).toBeCloseTo(1);
  });
  it('mejorMarca elige por prioridad y radio en pantalla', () => {
    const gs = [geoTramo(rect), geoTramo(circ)], tipos = new Set(SNAPS_TODOS.filter(t => t !== 'cercano')), q = top([0, 300, 150]);
    const m = mejorMarca(gs, top, q![0] + 3, q![1] + 2, tipos)!; expect(m.tipo).toBe('extremo'); expect(mejorMarca(gs, top, 500, 500, tipos)).toBeNull();
    const c0 = top([500, 0, 0])!, m2 = mejorMarca(gs, top, c0[0], c0[1], tipos)!; expect(['medio', 'centro']).toContain(m2.tipo);
    expect(mejorMarca(gs, top, q![0], q![1], new Set(['medio']))?.tipo).not.toBe('extremo');
  });
  it('mejorArista, cercano y resultados', () => {
    const gs = [geoTramo(rect)], pa = top([400, 300, 150])!, a = mejorArista(gs, top, pa[0], pa[1], 6)!; expect(a).not.toBeNull(); expect(Math.abs(a.p[0] - 400)).toBeLessThan(10);
    const r = resDeArista(a.arista, a.p); expect(r.modo).toBe('arista'); expect(r.dir).toBeDefined(); const pc = top([700, 300, 0])!; expect(marcaCercana(gs, top, pc[0], pc[1])?.tipo).toBe('cercano');
    const cara = resDeCara(gs[0].caras.find(c => c.id === 'fin')!); expect(cara.dir).toEqual([1, 0, 0]);
  });
  it('posicionSobreEje: punto, y cara cortando el eje; cara paralela da error', () => {
    const o: [number, number, number] = [0, 0, 0], u: [number, number, number] = [1, 0, 0];
    expect(posicionSobreEje({ modo: 'punto', uid: 'x', p: [730, 20, 5], txt: '' }, o, u)).toBe(730);
    expect(posicionSobreEje({ modo: 'cara', uid: 'x', p: [1200, 5, 5], c: [1200, 5, 5], dir: [1, 0, 0], txt: '' }, o, u)).toBe(1200);
    const inc = posicionSobreEje({ modo: 'cara', uid: 'x', p: [0, 0, 0], c: [1000, 0, 0], dir: [Math.SQRT1_2, Math.SQRT1_2, 0], txt: '' }, o, u); expect(inc).toBeCloseTo(1000);
    expect(typeof posicionSobreEje({ modo: 'cara', uid: 'x', p: [0, 0, 0], c: [0, 300, 0], dir: [0, 1, 0], txt: '' }, o, u)).toBe('string');
  });
});
