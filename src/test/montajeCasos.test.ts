import { describe, it, expect } from 'vitest';
import { layout3d } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { calcularSpoolsLim, RECTO_MIN_ESPIRO } from '../engine/spools3d';
import type { DuctRow } from '../engine/types';
const e = (o: Partial<DuctRow>) => ({ forma: 'Circular-espiro', fDiam: 300, eDiam: 300, ...o }) as DuctRow;
const red = (x0: number, L2 = 2600, linea = '1', base = 0) => [
  e({ uid: `a${base}`, id: base + 1, codigo: `${base + 1}`, linea, dir: '+X', longitud: 3000, x0, y0: base * 5000, z0: 0 }),
  e({ uid: `b${base}`, id: base + 2, codigo: `${base + 1}B`, linea, continuaDe: `a${base}`, dir: '+Y', longitud: L2 }),
  e({ uid: `c${base}`, id: base + 3, codigo: `${base + 1}BC`, linea, continuaDe: `b${base}`, dir: '+X', longitud: 1500 })];
describe('montaje: casos límite', () => {
  it('mover toda la línea desplaza todos los tramos lo mismo y conserva la geometría', () => {
    const l0 = layout3d(red(0)), l1 = layout3d(red(1234));
    for (const [u, t] of l0) { const q = l1.get(u)!; expect(q.p0[0] - t.p0[0]).toBeCloseTo(1234, 3); expect(q.p1[0] - t.p1[0]).toBeCloseTo(1234, 3); expect(q.p0[1]).toBeCloseTo(t.p0[1], 3); expect(q.long).toBeCloseTo(t.long, 3); }
  });
  it('cambiar la longitud intermedia mueve el resto de la línea y los codos siguen perpendiculares', () => {
    for (const L2 of [1000, 1800, 2600]) {
      const pz = piezas3d([...layout3d(red(0, L2)).values()]);
      expect(pz.codos.length).toBe(2);
      for (const c of pz.codos) { const a = c.A as unknown as { p0: number[]; p1: number[] }, b = c.B as unknown as { p0: number[]; p1: number[] }; const da = [a.p1[0] - a.p0[0], a.p1[1] - a.p0[1], a.p1[2] - a.p0[2]], db = [b.p1[0] - b.p0[0], b.p1[1] - b.p0[1], b.p1[2] - b.p0[2]]; expect(Math.abs(da[0] * db[0] + da[1] * db[1] + da[2] * db[2])).toBeLessThan(1e-6 * Math.hypot(...da) * Math.hypot(...db) + 1e-6); }
    }
  });
  it('dos líneas de espirotubo: cada corte queda a ≥500 mm de los codos', () => {
    const D = [...red(0, 2600, '1', 0), ...red(0, 4000, '2', 3)], lay = layout3d(D), r = calcularSpoolsLim(D, lay, { maxL: 2000, maxP: 0 });
    const l3 = layout3d(r.D2), pz = piezas3d([...l3.values()]), trm = (u: string) => pz.trim.get(u) ?? [0, 0];
    const ini = (u: string) => pz.codos.some(c => c.B.uid === u), fin = (u: string) => pz.codos.some(c => c.A.uid === u);
    let n = 0;
    for (const [uid, t] of r.lay2) { if (t.brFin !== 'corte') continue; n++;
      if (ini(uid)) expect(l3.get(uid)!.long - trm(uid)[0]).toBeGreaterThanOrEqual(RECTO_MIN_ESPIRO - 1);
      for (const h of r.D2.filter(x => x.continuaDe === uid)) if (fin(h.uid)) expect(l3.get(h.uid)!.long - trm(h.uid)[1]).toBeGreaterThanOrEqual(RECTO_MIN_ESPIRO - 1); }
    expect(n).toBeGreaterThan(1);
  });
});
import { comprobacionesExtra } from '../engine/edicion3d';
describe('avisos de montaje: rejilla', () => {
  const mk = (ancho: number) => { const rej = { L: 250, H: 150, aletas: 'H' as const, doble: false, acero: true, comp: false, marco: false, des: '21-SH 250x150' };
    const D = [{ forma: 'Rectangular', uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 700, x0: 0, y0: 0, z0: 0, fAncho: ancho, fAlto: 145, eAncho: ancho, eAlto: 145, aire: 'IMP', linea: '1' }, { forma: 'Rectangular', uid: 'b', id: 2, codigo: '1B', continuaDe: 'a', longitud: 33, fAncho: ancho, fAlto: 145, eAncho: ancho, eAlto: 145, comp: { kind: 'terminal', nombre: rej.des, ficha: 'x', sub: 'rejImp', rej } }] as unknown as DuctRow[];
    return comprobacionesExtra(D, layout3d(D)).filter(a => a.tipo === 'seccion'); };
  it('ducto 245×145 cabe: sin aviso', () => expect(mk(245)).toHaveLength(0));
  it('ducto 300×145 no cabe: aviso', () => expect(mk(300)).toHaveLength(1));
});
describe('Te y cruz con alturas distintas', () => {
  const R = (o: Partial<DuctRow>) => ({ forma: 'Rectangular', ...o }) as DuctRow;
  for (const hr of [150, 300, 500]) it(`cruz con ramales de ${hr} mm de alto sobre principal 600×300`, () => {
    const D = [R({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0, fAncho: 600, fAlto: 300, eAncho: 600, eAlto: 300 }), R({ uid: 'c', id: 2, codigo: '1A', continuaDe: 'a', longitud: 1000, fAncho: 600, fAlto: 300, eAncho: 600, eAlto: 300 }),
      R({ uid: 'p', id: 3, codigo: '2A', padre: 'a', dir: '+Y', longitud: 1000, fAncho: 200, fAlto: hr, eAncho: 200, eAlto: hr, derivTipo: 'cruce' }), R({ uid: 'q', id: 4, codigo: '2B', padre: 'a', dir: '-Y', longitud: 1000, fAncho: 200, fAlto: hr, eAncho: 200, eAlto: hr, derivTipo: 'cruce' })];
    const pz = piezas3d([...layout3d(D).values()]); expect(pz.trim.get('p')![0]).toBeCloseTo(300, 3); expect(pz.trim.get('q')![0]).toBeCloseTo(300, 3);
  });
  for (const hr of [150, 300, 500]) it(`Te con derivación de ${hr} mm de alto: recorte ≥ ancho/2 del principal`, () => {
    const D = [R({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 2000, x0: 0, y0: 0, z0: 0, fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 }), R({ uid: 'c', id: 2, codigo: '1A', continuaDe: 'a', longitud: 1000, fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 }),
      R({ uid: 'p', id: 3, codigo: '2A', padre: 'a', dir: '+Y', longitud: 1000, fAncho: 200, fAlto: hr, eAncho: 200, eAlto: hr })];
    const pz = piezas3d([...layout3d(D).values()]); expect(pz.trim.get('p')![0]).toBeGreaterThanOrEqual(250 - 1e-6);
  });
});
describe('aviso de recto mínimo entre codos', () => {
  const rect = (L2: number) => { const R = (o: Partial<DuctRow>) => ({ forma: 'Rectangular', fAncho: 400, fAlto: 300, eAncho: 400, eAlto: 300, ...o }) as DuctRow;
    const D = [R({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0 }), R({ uid: 'b', id: 2, codigo: '1B', continuaDe: 'a', dir: '+Y', longitud: L2 }), R({ uid: 'c', id: 3, codigo: '1BC', continuaDe: 'b', dir: '+X', longitud: 1500 })];
    return comprobacionesExtra(D, layout3d(D)).filter(a => a.texto.startsWith('Tramo recto')); };
  it('intermedio largo: sin aviso', () => expect(rect(2600)).toHaveLength(0));
  it('intermedio que los codos casi consumen (700 mm con codos de 400): aviso', () => { const a = rect(700); expect(a).toHaveLength(1); expect(a[0].uid).toBe('b'); });
  it('intermedio holgado (1600 mm): sin aviso', () => expect(rect(1600)).toHaveLength(0));
});
import { cambiosTrasBorrarSalida } from '../engine/edicion3d';
describe('borrar una salida de una Te rectangular', () => {
  const R = (o: Partial<DuctRow>) => ({ forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300, ...o }) as DuctRow;
  const te = [R({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 2000, x0: 0, y0: 0, z0: 0 }), R({ uid: 'c', id: 2, codigo: '1A', continuaDe: 'a', longitud: 1000, bifurca: true }), R({ uid: 'p', id: 3, codigo: '2A', padre: 'a', dir: '+Y', longitud: 1000, derivTipo: 'cruce' })];
  it('sin el tramo recto: el ramal lateral se endereza (sin codo)', () => {
    const D = te.filter(r => r.uid !== 'c'), c = cambiosTrasBorrarSalida(D, 'a'); expect(c).toHaveLength(1);
    const D2 = D.map(r => r.uid === 'p' ? { ...r, ...c[0].patch } as DuctRow : r), pz = piezas3d([...layout3d(D2).values()]);
    expect(pz.codos).toHaveLength(0); expect(layout3d(D2).get('p')!.dir).toBe('+X');
  });
  it('sin el ramal: la continuación deja de ser «bifurca»', () => { const c = cambiosTrasBorrarSalida(te.filter(r => r.uid !== 'p'), 'a'); expect(c).toEqual([{ uid: 'c', patch: { bifurca: false } }]); });
  it('Te completa: no cambia nada', () => expect(cambiosTrasBorrarSalida(te, 'a')).toEqual([]));
});

describe('Te sobre un tramo que ya tenía continuación', () => {
  it('la Te directa no parte el tramo: lo que ya continuaba detrás solo recibe el caudal que no se lleva el ramal', async () => {
    const { crearOps } = await import('../ui/opsDuctos'); const { useStore } = await import('../store');
    useStore.getState().replaceRows('ducts3d', []); const ops = crearOps('ducts3d', () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, forma: 'Rectangular', fAncho: 500, fAlto: 300, eCaudal: 4000 } as never);
    const f = () => useStore.getState().project.ducts3d as DuctRow[];
    ops.continuacion(f()[0]); ops.continuacion(f().find(r => r.continuaDe === f()[0].uid)!); ops.bifurcar(f()[0]);
    const base = f()[0], hijas = f().filter(r => r.continuaDe === base.uid), ramales = f().filter(r => r.padre === base.uid && !r.continuaDe);
    expect(f().length).toBe(4); expect(hijas.length).toBe(1); expect(ramales.length).toBe(1); expect(ramales[0].toma).toBeTruthy();
    // conservación de caudal: entrada 4000 = ramal 2000 + lo que sigue detrás (2000, en toda la cadena)
    expect(base.eCaudal).toBe(4000); expect(ramales[0].eCaudal).toBe(2000); expect(hijas[0].eCaudal).toBe(2000);
    expect(f().find(r => r.continuaDe === hijas[0].uid)!.eCaudal).toBe(2000);
    expect(f().find(r => r.padre === base.uid && !r.continuaDe)!.eCaudal).toBe(2000);
  });
});
