// Un codo cuyo radio no supera la semi-sección no se puede dibujar curvo (se plegaría): queda sin pieza y se avisa.
import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { comprobacionesExtra } from '../engine/edicion3d';
import type { DuctRow } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
const codoCon = (longB: number, med: object = { forma: 'Rectangular', fAncho: 400, fAlto: 300, eAncho: 400, eAlto: 300 }, medB?: Partial<DuctRow>) => {
  useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
  ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: 1000, ...med } as never);
  ops.codo(rows()[0].uid, 90, '+Y'); const b = rows().find(r => r.continuaDe)!; useStore.getState().update(C, b.uid, { longitud: longB, ...(medB ?? {}) } as never);
  const lay = layout3d(rows()); return { lay, pz: piezas3d([...lay.values()]), D: rows() };
};

describe('codo que no se puede dibujar curvo', () => {
  it('con tramos holgados hay codo y no hay aviso', () => {
    const { lay, pz, D } = codoCon(3000); expect(pz.codos.length).toBe(1); expect(pz.omitidos.length).toBe(0);
    expect(comprobacionesExtra(D, lay).some(a => /sin pieza curva/.test(a.texto))).toBe(false);
  });
  it('con el tramo siguiente muy corto el radio queda por debajo de la semi-sección: sin codo y con aviso por longitud', () => {
    const { lay, pz, D } = codoCon(150); expect(pz.codos.length).toBe(0); expect(pz.omitidos.length).toBe(1);
    const o = pz.omitidos[0]; expect(o.R).toBeLessThanOrEqual(o.min); expect(o.porLongitud).toBe(true);
    const a = comprobacionesExtra(D, lay).filter(x => /sin pieza curva/.test(x.texto)); expect(a.length).toBe(1); expect(a[0].tipo).toBe('longitud'); expect(a[0].texto).toMatch(/alárgalos/);
  });
  it('factor de radio demasiado pequeño para la sección: aviso (la causa es la sección, no la longitud)', () => {
    const { lay, pz, D } = codoCon(3000, { forma: 'Rectangular', fAncho: 400, fAlto: 300, eAncho: 400, eAlto: 300 }, { radioK: 0.3 } as never);
    // radio 0,3·400 = 120 mm < 200: no cabe el codo curvo
    expect(pz.omitidos.length).toBe(1); expect(comprobacionesExtra(D, lay).some(x => x.tipo === 'seccion' && /reductor/.test(x.texto))).toBe(true);
  });
});
