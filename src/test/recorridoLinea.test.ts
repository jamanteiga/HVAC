// Recorrido completo de una línea en el visor 3D: crear → continuación → Te → borrar piezas, comprobando en cada paso los invariantes
// (una sola continuación por tramo, todo el mundo tiene geometría, conservación de caudal, sin codos espurios al borrar).
import { describe, it, expect, beforeEach } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { cambiosTrasBorrarSalida } from '../engine/edicion3d';
import type { DuctRow } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
let ops: ReturnType<typeof crearOps>;
const invariantes = () => {
  const R = rows(), lay = layout3d(R);
  for (const r of R) expect(lay.has(r.uid), `sin geometría: ${r.codigo}`).toBe(true);
  for (const r of R) expect(R.filter(x => x.continuaDe === r.uid).length, `dos continuaciones de ${r.codigo}`).toBeLessThanOrEqual(1);
  for (const r of R) { if (r.continuaDe) expect(R.some(x => x.uid === r.continuaDe), `continuación huérfana ${r.codigo}`).toBe(true); if (r.padre) expect(R.some(x => x.uid === r.padre), `ramal huérfano ${r.codigo}`).toBe(true); }
  expect(new Set(R.map(r => r.uid)).size).toBe(R.length);
};
const codos = () => piezas3d([...layout3d(rows()).values()]).codos.length;
const nueva = (rect = true) => { useStore.getState().replaceRows(C, []); ops = crearOps(C, () => {}); ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, forma: rect ? 'Rectangular' : 'Circular', ...(rect ? { fAncho: 500, fAlto: 300 } : { fDiam: 400 }), eCaudal: 4000 } as never); };

describe('recorrido completo de una línea (3D)', () => {
  beforeEach(() => nueva());
  it('crear + continuaciones encadenadas + Te: invariantes y caudales', () => {
    invariantes(); ops.continuacion(rows()[0]); invariantes(); ops.continuacion(rows().find(r => r.continuaDe)!); invariantes();
    ops.bifurcar(rows()[0]); invariantes();
    const R = rows(), base = R[0], c = R.find(r => r.continuaDe === base.uid)!, ram = R.find(r => r.padre === base.uid && !r.continuaDe)!;
    expect(c.bifurca).toBe(true); expect(ram.derivTipo).toBe('cruce');
    expect(c.eCaudal! + ram.eCaudal!).toBe(base.eCaudal);              // conservación en la Te
    let u = c.uid; for (;;) { const s = rows().find(r => r.continuaDe === u); if (!s) break; expect(s.eCaudal).toBe(c.eCaudal); u = s.uid; } // y detrás
  });
  it('dos Te seguidas sobre la misma línea siguen siendo una cadena', () => {
    ops.bifurcar(rows()[0]); invariantes(); ops.bifurcar(rows().find(r => r.continuaDe)!); invariantes();
    expect(rows().filter(r => r.padre && !r.continuaDe).length).toBe(2);
  });
  it('borrar el recto de la Te: el ramal se endereza y no quedan codos', () => {
    ops.bifurcar(rows()[0]); const base = rows()[0], c = rows().find(r => r.continuaDe === base.uid)!;
    useStore.getState().remove(C, c.uid);
    for (const x of cambiosTrasBorrarSalida(rows(), base.uid)) useStore.getState().update(C, x.uid, x.patch);
    invariantes(); expect(codos()).toBe(0);
    expect(rows().some(r => r.continuaDe === base.uid)).toBe(true);
  });
  it('borrar el ramal de la Te: la continuación deja de ser bifurcación', () => {
    ops.bifurcar(rows()[0]); const base = rows()[0], ram = rows().find(r => r.padre === base.uid && !r.continuaDe)!;
    useStore.getState().remove(C, ram.uid);
    for (const x of cambiosTrasBorrarSalida(rows(), base.uid)) useStore.getState().update(C, x.uid, x.patch);
    invariantes(); expect(rows().find(r => r.continuaDe === base.uid)!.bifurca).toBeFalsy(); expect(codos()).toBe(0);
  });
  it('línea circular: bifurcación (pantalón) y borrar una salida endereza la otra', () => {
    nueva(false); ops.bifurcar(rows()[0]); invariantes();
    const sal = rows().filter(r => r.padre && !r.continuaDe); expect(sal.length).toBe(2);
    useStore.getState().remove(C, sal[0].uid);
    for (const x of cambiosTrasBorrarSalida(rows(), sal[0].padre)) useStore.getState().update(C, x.uid, x.patch);
    invariantes(); expect(rows().filter(r => r.padre && !r.continuaDe).length).toBe(0);
  });
});
