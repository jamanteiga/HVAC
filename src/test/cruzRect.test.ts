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
import { geoCodo } from '../ui/geo3d';
describe('codo: la geometría en caché depende de su posición', () => {
  it('al alargar el tramo intermedio, el 2.º codo se dibuja en su nueva posición', () => {
    const mk = (L: number) => { const D = [f({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0, fAncho: 300, fAlto: 200, eAncho: 300, eAlto: 200 }), f({ uid: 'b', id: 2, codigo: '1B', continuaDe: 'a', dir: '+Y', longitud: L, fAncho: 300, fAlto: 200, eAncho: 300, eAlto: 200 }), f({ uid: 'c', id: 3, codigo: '1BC', continuaDe: 'b', dir: '+X', longitud: 1000, fAncho: 300, fAlto: 200, eAncho: 300, eAlto: 200 })];
      return piezas3d([...layout3d(D).values()]).codos.find(c => c.uid === 'c')!; };
    const c1 = mk(1000), c2 = mk(1500), y = (c: ReturnType<typeof mk>) => { const p = geoCodo(c, 24).getAttribute('position'); let m = -1e9; for (let i = 0; i < p.count; i++) m = Math.max(m, p.getY(i)); return m; };
    expect(y(c2) - y(c1)).toBeCloseTo(500, 0);
  });
});
