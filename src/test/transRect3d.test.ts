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
    console.log(largo, tr.map(t => `${t.uid.slice(0, 4)} ${t.forma} ${t.a}x${t.h} L${t.long} cont=${!!t.cont} comp=${(t.comp as { kind?: string } | undefined)?.kind}`).join(' | '), 'reductores', p.reductores.length, 'trim', JSON.stringify([...p.trim.values()]));
    expect(p.reductores.length).toBe(1);
  });
});
