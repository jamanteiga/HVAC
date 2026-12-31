// Transición rectangular → rectangular pedida en 3D: debe dibujar un tronco (reductor) y cambiar la sección de lo que sigue.
import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import type { CompItem } from '../engine/ductos3dComp';
import type { DuctRow } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
const trans = (largo: number): CompItem => ({ clave: 'trans', kind: 'reduccion', familia: 'Transiciones', nombre: 'Transición rectangular', detalle: '', largo, dSal: null, ficha: 'transiciones', copic: '', masa: null, avisos: [], cierra: false });
describe('transición rectangular-rectangular', () => {
  it('con la misma sección de salida no inserta nada y avisa', () => {
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: 3000, forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 } as never);
    expect(ops.insertarComp(rows()[0].uid, trans(200), { forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300, fDiam: null, eDiam: null })).toMatch(/igual/); expect(rows().length).toBe(1);
  });
  for (const largo of [200, 400, 800]) it(`largo ${largo}: aparece un reductor y la salida tiene la sección nueva`, () => {
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: 3000, forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 } as never);
    const m = ops.insertarComp(rows()[0].uid, trans(largo), { forma: 'Rectangular', fAncho: 800, fAlto: 300, eAncho: 800, eAlto: 300, fDiam: null, eDiam: null }); expect(m).toBeNull();
    const lay = layout3d(rows()), tr = [...lay.values()], p = piezas3d(tr);
    console.log(largo, tr.map(t => `${t.uid.slice(0, 4)} ${t.forma} ${t.a}x${t.h} L${t.long} cont=${!!t.cont} comp=${t.comp}`).join(' | '), 'reductores', p.reductores.length, 'trim', JSON.stringify([...p.trim.values()]));
    expect(p.reductores.length).toBe(1);
    const B = tr.find(t => t.comp === 'reduccion')!; expect(p.trim.get(B.uid)![0]).toBeCloseTo(largo, 6); // la pieza entera es el cono
  });
});

describe('transición rectangular → circular', () => {
  for (const largo of [200, 400]) it(`largo ${largo}`, () => {
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: 3000, forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 } as never);
    const it2: CompItem = { ...trans(largo), kind: 'transicion', nombre: 'Transición rectangular-circular' };
    expect(ops.insertarComp(rows()[0].uid, it2, { forma: 'Circular', fDiam: 400, eDiam: 400, fAncho: null, fAlto: null, eAncho: null, eAlto: null })).toBeNull();
    const tr = [...layout3d(rows()).values()], p = piezas3d(tr);
    console.log('RC', largo, tr.map(t => `${t.forma} ${t.a}x${t.h}/${t.d} L${t.long} x0=${t.p0[0]}`).join(' | '), 'red', p.reductores.length, JSON.stringify(rows().map(r => [r.forma, r.fAncho, r.fDiam, r.longitud, r.comp?.kind])));
    expect(p.reductores.length).toBe(1);
  });
});

describe('transición tras un codo', () => {
  for (const [nom, f, dim] of [['rect→rect', { forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 }, { forma: 'Rectangular', fAncho: 800, fAlto: 300, eAncho: 800, eAlto: 300, fDiam: null, eDiam: null }], ['rect→circ', { forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 }, { forma: 'Circular', fDiam: 400, eDiam: 400, fAncho: null, fAlto: null, eAncho: null, eAlto: null }], ['circ→rect', { forma: 'Circular', fDiam: 400, eDiam: 400 }, { forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300, fDiam: null, eDiam: null }]] as const)
    it(`${nom}: codo + transición en el tramo siguiente`, () => {
      useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
      ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: 3000, ...f } as never);
      expect(ops.codo(rows()[0].uid, 90, '+Y')).toBeNull();
      const b = rows().find(r => r.continuaDe)!; const it2: CompItem = { ...trans(200), kind: nom === 'rect→rect' ? 'reduccion' : 'transicion' };
      expect(ops.insertarComp(b.uid, it2, dim as never)).toBeNull();
      const tr = [...layout3d(rows()).values()], p = piezas3d(tr), B = tr.find(t => t.comp === it2.kind)!;
      console.log('CODO', nom, tr.map(t => `${t.forma} L${t.long}`).join(' | '), 'red', p.reductores.length, 'codos', p.codos.length, 'trim', JSON.stringify([...p.trim.entries()].map(([k, v]) => [k.slice(0, 3), v])), 'omit', JSON.stringify([...p.omitidos]));
      expect(p.reductores.length).toBe(1); expect(B).toBeTruthy();
    });
});
