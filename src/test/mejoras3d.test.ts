import { describe, it, expect } from 'vitest';
import { layout3d } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { auditaUniones, fichasBridas, chequeoSeccion, sugiereReducciones, sugiereRegistros, instantanea, comparaInst, malla3d, aObj, aGltf, aDxf3d, aIfc, alabesDe, codosReducidos } from '../engine/mejoras3d';
import type { DuctRow } from '../engine/types';

const f = (o: Partial<DuctRow>) => ({ forma: 'Circular-espiro', fDiam: 200, aire: 'IMP', linea: '1', eCaudal: 100, longitud: 1000, ...o }) as DuctRow;
const rect = (o: Partial<DuctRow>) => f({ forma: 'Rectangular', fDiam: null, fAncho: 600, fAlto: 400, ...o });
describe('mejoras 3D', () => {
  const D = [rect({ uid: 'a', id: 1, codigo: 'A', dir: '+X', longitud: 8000, x0: 0, y0: 0, z0: 0, bridaFin: 'brRect2' }), rect({ uid: 'b', id: 2, codigo: 'B', dir: '+X', longitud: 2000, continuaDe: 'a', fAncho: 300 }), rect({ uid: 'c', id: 3, codigo: 'C', dir: '+Y', longitud: 2000, continuaDe: 'b', radioK: 1 })];
  const lay = layout3d(D);
  it('uniones, fichas y reducciones', () => {
    expect(auditaUniones(D, lay).some(h => h.texto.includes('contrabrida'))).toBe(true);
    const fb = fichasBridas(D, lay); expect(fb.find(x => x.cara === 'Contrabrida')!.n).toBe(fb.find(x => x.cara === 'Brida')!.n);
    expect(sugiereReducciones(D, lay).length).toBe(2);
  });
  it('registros y aspecto', () => {
    expect(sugiereRegistros(D, lay, 6000).some(r => r.uid === 'a' && r.d === 6000)).toBe(true);
    expect(chequeoSeccion([rect({ uid: 'x', id: 9, codigo: 'X', fAncho: 1000, fAlto: 100, dir: '+X', x0: 0, y0: 0, z0: 0 })], layout3d([rect({ uid: 'x', id: 9, codigo: 'X', fAncho: 1000, fAlto: 100, dir: '+X', x0: 0, y0: 0, z0: 0 })]), { maxAspecto: 4 }).length).toBe(1);
  });
  it('codo: radio por factor y álabes (el radio parte de la sección mayor de las dos que une)', () => {
    const p = piezas3d([...lay.values()]); expect(p.codos.length).toBe(1); expect(p.codos[0].R).toBeCloseTo(600, 0);
    const Dk = D.map(r => (r.uid === 'c' ? { ...r, radioK: 2 } : r)), pk = piezas3d([...layout3d(Dk).values()]); expect(pk.codos[0].R).toBeGreaterThan(p.codos[0].R * 1.9);
    expect(Array.isArray(alabesDe(p.codos[0]).radios)).toBe(true); expect(Array.isArray(codosReducidos(lay))).toBe(true);
  });
  it('instantáneas y exportaciones', () => {
    const a = instantanea('v1', D, lay), D2 = D.map(r => (r.uid === 'a' ? { ...r, longitud: 5000 } : r)), d = comparaInst(a, instantanea('v2', D2, layout3d(D2)));
    expect(d.cambiados.length).toBe(3); const m = malla3d(D, lay);
    expect(aObj(m)).toContain('f '); expect(JSON.parse(aGltf(m)).meshes.length).toBe(3); expect(aDxf3d(m, lay)).toContain('3DFACE'); expect(aIfc(D, lay)).toContain('IFCDUCTSEGMENT');
  });
});
import { giraGrupo } from '../engine/mejoras3d';
describe('giro de grupo', () => {
  it('gira 90° dos líneas alrededor de Z', () => {
    const D = [f({ uid: 'a', id: 1, codigo: 'A', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 }), f({ uid: 'b', id: 2, codigo: 'B', continuaDe: 'a', dir: '+Y', longitud: 500 }), f({ uid: 'c', id: 3, codigo: 'C', dir: '+X', longitud: 1000, x0: 2000, y0: 0, z0: 0 })];
    const p = giraGrupo(D, ['a', 'c'], 'z', 90, [0, 0, 0]);
    expect(p.a.dir).toBe('+Y'); expect(p.b.dir).toBe('-X'); expect(p.c.x0).toBeCloseTo(0); expect(p.c.y0).toBeCloseTo(2000);
    const q = giraGrupo(D, ['a'], 'z', 45, [0, 0, 0]); expect(q.a.dirV![0]).toBeCloseTo(Math.SQRT1_2, 3);
  });
});
describe('pantalón', () => {
  it('piezas3d crea dos transiciones en una Y', () => {
    const D = [rect({ uid: 'a', id: 1, codigo: 'A', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0, fAncho: 800 }), rect({ uid: 'b', id: 2, codigo: 'B', padre: 'a', dirV: [0.866, 0.5, 0], dir: '+X', longitud: 2000, fAncho: 400, derivTipo: 'pantalon' }), rect({ uid: 'c', id: 3, codigo: 'C', padre: 'a', dirV: [0.866, -0.5, 0], dir: '+X', longitud: 2000, fAncho: 400, derivTipo: 'pantalon' })];
    const p = piezas3d([...layout3d(D).values()]); expect(p.pantalones.length).toBe(2); expect(p.pantalones[0].w0).toBe(400); expect(p.trim.get('b')![0]).toBeGreaterThan(100);
  });
  it('reducción excéntrica, álabes a mano y tornillería', () => {
    const base = [rect({ uid: 'a', id: 1, codigo: 'A', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0 }), rect({ uid: 'b', id: 2, codigo: 'B', dir: '+X', continuaDe: 'a', fAncho: 400, fAlto: 200, longitud: 2000 })];
    expect(layout3d(base).get('b')!.p0[2]).toBeCloseTo(0, 6);
    const ab = layout3d([base[0], { ...base[1], reducExc: 'abajo' }]).get('b')!; expect(ab.p0[2]).toBeCloseTo(-100, 6); // pared inferior a ras
    const ar = layout3d([base[0], { ...base[1], reducExc: 'arriba' }]).get('b')!; expect(ar.p0[2]).toBeCloseTo(100, 6);
    const bb = layout3d([base[0], { ...base[1], reducExc: 'babor' }]).get('b')!; expect(bb.p0[1]).toBeCloseTo(100, 6);
    const pz = piezas3d([...layout3d([base[0], { ...base[1], reducExc: 'abajo' }]).values()]); expect(pz.reductores[0].offL).toBeTruthy();
    const Dc = [rect({ uid: 'a', id: 1, codigo: 'A', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0 }), rect({ uid: 'b', id: 2, codigo: 'B', dir: '+Y', continuaDe: 'a', longitud: 2000, alabes: { n: 3, pos: [0.2, 0.5, 0.8] } })];
    const c = piezas3d([...layout3d(Dc).values()]).codos[0], al = alabesDe(c); expect(al.radios.length).toBe(3); expect(al.radios[0]).toBeLessThan(al.radios[1]);
    expect(alabesDe(piezas3d([...layout3d([Dc[0], { ...Dc[1], alabes: { n: 0 } }]).values()]).codos[0]).radios.length).toBe(0);
  });
});
