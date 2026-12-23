import { describe, it, expect } from 'vitest';
import { layout3d } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { calcularSpoolsLim, RECTO_MIN_ESPIRO } from '../engine/spools3d';
import type { DuctRow } from '../engine/types';
const f = (o: Partial<DuctRow>) => ({ forma: 'Circular-espiro', fDiam: 300, eDiam: 300, ...o }) as DuctRow;
describe('spooleado de espiro: tramo recto mínimo junto al codo', () => {
  it('ninguna brida de corte queda a menos de 500 mm de un codo', () => {
    for (const L2 of [2000, 2600, 4000]) {
      const D = [f({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0 }), f({ uid: 'b', id: 2, codigo: '1B', continuaDe: 'a', dir: '+Y', longitud: L2 }), f({ uid: 'c', id: 3, codigo: '1BC', continuaDe: 'b', dir: '+X', longitud: 1500 })];
      const lay = layout3d(D), r = calcularSpoolsLim(D, lay, { maxL: 2000, maxP: 0 });
      expect(r.cortes).toBeGreaterThan(0);
      const l3 = layout3d(r.D2), pz = piezas3d([...l3.values()]);
      const trm = (u: string) => pz.trim.get(u) ?? [0, 0], ini = (u: string) => pz.codos.some(c => c.B.uid === u), fin = (u: string) => pz.codos.some(c => c.A.uid === u);
      let nCortes = 0;
      for (const [uid, t] of r.lay2) { if (t.brFin !== 'corte') continue; nCortes++;
        if (ini(uid)) expect(l3.get(uid)!.long - trm(uid)[0]).toBeGreaterThanOrEqual(RECTO_MIN_ESPIRO - 1);
        for (const h of r.D2.filter(x => x.continuaDe === uid)) if (fin(h.uid)) expect(l3.get(h.uid)!.long - trm(h.uid)[1]).toBeGreaterThanOrEqual(RECTO_MIN_ESPIRO - 1);
      }
      expect(nCortes).toBeGreaterThan(0);
    }
  });
});
