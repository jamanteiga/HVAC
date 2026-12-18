import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { piezas3d } from '../engine/ductos3dPiezas';
import { layout3d } from '../engine/ductos3d';
import { geoCodo } from '../ui/geo3d';
import type { DuctRow } from '../engine/types';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
const fila = (o: Partial<DuctRow>) => ({ forma: 'Rectangular', fAncho: 300, fAlto: 200, eAncho: 300, eAlto: 200, ...o }) as DuctRow;
describe('codo rectangular', () => {
  it('conserva la sección de entrada a lo largo de todo el arco', () => {
    for (const dir2 of ['+Y', '+Z'] as const) {
      const D = [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 }), fila({ uid: 'b', id: 2, codigo: '1B', continuaDe: 'a', dir: dir2, longitud: 1000 })];
      const tr = [...layout3d(D).values()], pz = piezas3d(tr), c = pz.codos[0]; expect(c).toBeTruthy();
      const g = geoCodo(c, 24), p = g.getAttribute('position'), ex = Math.abs(c.A.ex?.[1] ?? 0) > 0.5 ? 'y' : Math.abs(c.A.ex?.[2] ?? 0) > 0.5 ? 'z' : 'x';
      // distancia máxima entre vértices del arco y el eje del arco (centro de curvatura)
      const C = new THREE.Vector3(...c.a).addScaledVector(new THREE.Vector3(...c.n), c.R), n = new THREE.Vector3(...c.n), u = new THREE.Vector3(...c.uA), b = new THREE.Vector3().crossVectors(n, u).normalize();
      let rMin = 1e9, rMax = -1e9, hMin = 1e9, hMax = -1e9;
      for (let i = 0; i < p.count; i++) { const q = new THREE.Vector3().fromBufferAttribute(p, i).sub(C), h = q.dot(b), qq = q.clone().addScaledVector(b, -h), r = qq.length(); rMin = Math.min(rMin, r); rMax = Math.max(rMax, r); hMin = Math.min(hMin, h); hMax = Math.max(hMax, h); }
      const enPlano = ex === 'y' && dir2 === '+Y' || ex === 'y' && dir2 === '+Z'; void enPlano;
      expect(Math.abs((rMax - rMin) - (dir2 === '+Y' ? 300 : 200))).toBeLessThan(1); expect(Math.abs((hMax - hMin) - (dir2 === '+Y' ? 200 : 300))).toBeLessThan(1);
    }
  });
});

describe('codo creado con la orden', () => {
  it('no genera reducción ni ampliación', () => {
    for (const hacia of ['+Y', '-Y', '+Z', '-Z'] as const) {
      useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1500, x0: 0, y0: 0, z0: 0, eCaudal: 2200 })]);
      const ops = crearOps('ducts3d' as never, () => {}); expect(ops.codo('a', 90, hacia)).toBeNull();
      const D = useStore.getState().project.ducts3d as DuctRow[], tr = [...layout3d(D).values()], pz = piezas3d(tr);
      expect(pz.reductores.length).toBe(0); expect(pz.codos.length).toBe(1); expect(tr.every(t => t.a === 300 && t.h === 200)).toBe(true); expect(D.length).toBe(2);
    }
  });
});

import { itemGenerico } from '../ui/fichas3d';
describe('inserción con hueco', () => {
  it('la pieza se aloja quitando longitud a los dos ductos y la línea no se alarga', () => {
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0, eCaudal: 2200 })]);
    const ops = crearOps('ducts3d' as never, () => {}); expect(ops.partir('a', 1500)).toBeNull();
    const nodo = { sub: 'x', top: 'derivaciones', titulo: 'Te' } as never;
    expect(ops.insertarCompHueco('a', itemGenerico(nodo, 300))).toBeNull();
    const D = useStore.getState().project.ducts3d as DuctRow[], lay = layout3d(D), tr = [...lay.values()];
    expect(D.length).toBe(3); expect(tr.reduce((s, t) => s + t.long, 0)).toBeCloseTo(3000, 3);
    const fin = tr.map(t => t.p1[0]).reduce((m, x) => Math.max(m, x), 0); expect(fin).toBeCloseTo(3000, 3);
    expect(D.find(r => r.uid === 'a')!.longitud).toBe(1350);
    const te = useStore.getState().selected['ducts3d']!; expect(ops.derivar(te, '90', '+Y' as never, 'tRadio')).toBeNull();
    expect((useStore.getState().project.ducts3d as DuctRow[]).length).toBe(4);
  });
  it('no cabe: lo rechaza sin tocar nada', () => {
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 400, x0: 0, y0: 0, z0: 0 })]);
    const ops = crearOps('ducts3d' as never, () => {}); expect(ops.partir('a', 200)).toBeNull();
    expect(ops.insertarCompHueco('a', itemGenerico({ sub: 'x', top: 't', titulo: 'Te' } as never, 300))).toMatch(/No hay longitud suficiente/);
    expect((useStore.getState().project.ducts3d as DuctRow[]).length).toBe(2);
  });
});

describe('spoolear con resto corto', () => {
  it('3030 mm con 1500 mm máx.: no deja trozos < 100 mm y no se queda a medias', () => {
    for (const L of [3030, 3010, 1620, 4510]) {
      useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: L, x0: 0, y0: 0, z0: 0 })]);
      const ops = crearOps('ducts3d' as never, () => {}); const r = ops.spoolear({ maxL: 1500, maxP: 80 });
      const D = useStore.getState().project.ducts3d as DuctRow[];
      expect(typeof r === 'string' ? r : 'ok', `L=${L}`).toBe('ok'); expect(D.length, `L=${L}`).toBeGreaterThan(1);
      expect(D.reduce((s, x) => s + (x.longitud ?? 0), 0)).toBe(L); expect(D.every(x => (x.longitud ?? 0) >= 100)).toBe(true);
    }
  });
});

describe('separar y unión de ductos', () => {
  it('separar deja el tramo en su sitio como línea independiente y unir los vuelve a enlazar', () => {
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0 })]);
    const ops = crearOps('ducts3d' as never, () => {}); expect(ops.partir('a', 1000)).toBeNull();
    let D = useStore.getState().project.ducts3d as DuctRow[]; const b = D.find(r => r.uid !== 'a')!;
    expect(ops.separar(b.uid)).toBeNull(); D = useStore.getState().project.ducts3d as DuctRow[];
    const bb = D.find(r => r.uid === b.uid)!; expect(bb.continuaDe).toBeFalsy(); expect(bb.x0).toBeCloseTo(1000, 3);
    expect(ops.separar(b.uid)).toMatch(/ya es independiente/);
    // al acortar A, B ya no se mueve
    useStore.getState().update('ducts3d' as never, 'a', { longitud: 800 }); const lay = layout3d(useStore.getState().project.ducts3d as DuctRow[]); expect(lay.get(b.uid)!.p0[0]).toBeCloseTo(1000, 3);
    expect(ops.unirDuctos('a', b.uid)).toBeNull(); D = useStore.getState().project.ducts3d as DuctRow[];
    expect(D.find(r => r.uid === b.uid)!.continuaDe).toBe('a'); expect(layout3d(D).get(b.uid)!.p0[0]).toBeCloseTo(800, 3);
    expect(ops.unirDuctos('a', b.uid)).toMatch(/ya están unidos/);
  });
});
