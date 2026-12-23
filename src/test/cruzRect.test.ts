import { describe, it, expect } from 'vitest';
import { piezas3d } from '../engine/ductos3dPiezas';
import { layout3d } from '../engine/ductos3d';
import type { DuctRow } from '../engine/types';
const f = (o: Partial<DuctRow>) => ({ forma: 'Rectangular', ...o }) as DuctRow;
describe('cruz rectangular: los ramales arrancan en la pared de la continuación', () => {
  for (const [a, h] of [[600, 300], [300, 600]] as const) it(`principal ${a}×${h}`, () => {
    const D = [f({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0, fAncho: a, fAlto: h, eAncho: a, eAlto: h }),
      f({ uid: 'c', id: 2, codigo: '1A', continuaDe: 'a', longitud: 1000, fAncho: a, fAlto: h, eAncho: a, eAlto: h }),
      f({ uid: 'p', id: 3, codigo: '2A', padre: 'a', dir: '+Y', longitud: 1000, fAncho: 200, fAlto: 300, eAncho: 200, eAlto: 300, derivTipo: 'cruce' }),
      f({ uid: 'q', id: 4, codigo: '2B', padre: 'a', dir: '-Y', longitud: 1000, fAncho: 200, fAlto: 300, eAncho: 200, eAlto: 300, derivTipo: 'cruce' })];
    const pz = piezas3d([...layout3d(D).values()]);
    // el ancho del principal (horizontal, según Y) queda a a/2 del eje
    expect(pz.trim.get('p')![0]).toBeCloseTo(a / 2, 3); expect(pz.trim.get('q')![0]).toBeCloseTo(a / 2, 3);
  });
});
