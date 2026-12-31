// Una toma lateral (Te) nunca puede quedar sobre un codo, reducción o derivación de su tramo: no se coloca, no se abre hueco en la curva y la revisión lo avisa.
import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { piezas3d, rangoToma } from '../engine/ductos3dPiezas';
import { comprobacionesExtra } from '../engine/edicion3d';
import type { DuctRow } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
const FORMAS: Partial<DuctRow>[] = [{ forma: 'Circular', fDiam: 300, eDiam: 300 }, { forma: 'Circular-espiro', fDiam: 315, eDiam: 315 }, { forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 }];
/** Línea A (+X) → codo → B (+Y) → codo → C (+X), con las longitudes dadas. */
function linea(f: Partial<DuctRow>, la: number, lb: number, lc: number, msgs: string[]) {
  useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {}, m => msgs.push(m));
  ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: la, eCaudal: 3000, ...f } as never);
  ops.continuacion(rows()[0]); useStore.getState().update(C, rows()[1].uid, { dir: '+Y', longitud: lb });
  ops.continuacion(rows()[1]); useStore.getState().update(C, rows()[2].uid, { dir: '+X', longitud: lc });
  return ops;
}
const tomasMal = () => piezas3d([...layout3d(rows()).values()]).tomasEnCodo;

describe('toma lateral: nunca sobre un codo', () => {
  it('el caso de las fotos: Te sobre un tramo corto tras un codo → no se crea y se avisa', () => {
    const msgs: string[] = []; const ops = linea(FORMAS[2], 1000, 301, 1000, msgs), n = rows().length;
    ops.bifurcar(rows()[1]); expect(rows().length).toBe(n); expect(msgs.length).toBe(1); expect(msgs[0]).toMatch(/No cabe una Te/); expect(tomasMal()).toEqual([]);
  });
  it('con tramo suficiente, la toma queda en el recto libre y se le abre su hueco', () => {
    const msgs: string[] = []; const ops = linea(FORMAS[2], 1000, 1500, 1000, msgs); ops.bifurcar(rows()[1]);
    const R = rows(), tm = R.find(r => r.toma)!, lay = layout3d(R), p = piezas3d([...lay.values()]), padre = lay.get(R[1].uid)!, tr = lay.get(tm.uid)!, rg = rangoToma(padre.long, p.trim.get(R[1].uid), Math.max(tr.a, tr.h));
    expect(tm).toBeTruthy(); expect(msgs).toEqual([]); expect(tm.toma!.d).toBeGreaterThanOrEqual(rg.lo - 0.5); expect(tm.toma!.d).toBeLessThanOrEqual(rg.hi + 0.5); expect(p.tomasEnCodo).toEqual([]); expect(p.huecos.some(h => h.uids[0] === R[1].uid)).toBe(true);
  });
  it('barrido: todas las formas, longitudes y hasta 4 Te por tramo: ninguna toma cae sobre un codo', () => {
    let creadas = 0, rechazadas = 0;
    for (const f of FORMAS) for (const lb of [150, 301, 450, 600, 800, 1200, 2000, 4000]) for (const donde of [0, 1, 2]) for (const k of [1, 2, 3, 4]) {
      const msgs: string[] = []; const ops = linea(f, 1200, lb, 900, msgs);
      for (let i = 0; i < k; i++) { const antes = rows().length; ops.bifurcar(rows()[donde]); if (rows().length > antes) creadas++; else rechazadas++; }
      expect(tomasMal(), `${f.forma} lb=${lb} tramo=${donde} k=${k}`).toEqual([]);
    }
    expect(creadas).toBeGreaterThan(50); expect(rechazadas).toBeGreaterThan(5);
  });
  it('una toma que ya estuviera sobre un codo (proyecto antiguo o movida a mano) no corta hueco en la curva y la revisión avisa', () => {
    const msgs: string[] = []; const ops = linea(FORMAS[2], 1000, 1500, 1000, msgs); ops.bifurcar(rows()[1]);
    const tm = rows().find(r => r.toma)!; useStore.getState().update(C, tm.uid, { toma: { ...tm.toma!, d: 100 } }); // dentro del codo de entrada
    const lay = layout3d(rows()), p = piezas3d([...lay.values()]);
    expect(p.tomasEnCodo).toEqual([tm.uid]); expect(p.huecos.some(h => h.uids[0] === rows()[1].uid && h.s0 > 0 && h.uids.length === 1)).toBe(false);
    expect(comprobacionesExtra(rows(), lay).some(a => a.uid === tm.uid && /Toma lateral sobre un codo/.test(a.texto))).toBe(true);
  });
  it('sin codos, la toma sigue en el centro del tramo', () => {
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 4000, eCaudal: 3000, ...FORMAS[2] } as never); ops.bifurcar(rows()[0]);
    expect(rows().find(r => r.toma)!.toma!.d).toBe(2000);
  });
});

describe('partir / insertar componente en medio: nunca sobre un codo', () => {
  it('un punto dentro de la zona del codo se rechaza; uno en el recto se acepta', () => {
    const msgs: string[] = []; const ops = linea(FORMAS[2], 1000, 1500, 1000, msgs), b = rows()[1].uid, tr = piezas3d([...layout3d(rows()).values()]).trim.get(b)!;
    const n = rows().length; expect(ops.partir(b, Math.max(110, Math.floor(tr[0] / 2)), true)).toMatch(/codo/); expect(rows().length).toBe(n);
    expect(ops.partir(b, 750, true)).toBeNull(); expect(rows().length).toBe(n + 1); expect(tomasMal()).toEqual([]);
  });
  it('barrido: partir a cualquier distancia no deja ninguna partición dentro de un codo', () => {
    let ok = 0, no = 0;
    for (const f of FORMAS) for (const d of [100, 150, 250, 350, 500, 750, 1000, 1400]) {
      const ops = linea(f, 1200, 1600, 900, []), b = rows()[1].uid, tr = piezas3d([...layout3d(rows()).values()]).trim.get(b)!, m = ops.partir(b, d, true);
      if (d < tr[0] - 0.5 || d > 1600 - tr[1] + 0.5) { expect(m, `${f.forma} d=${d}`).not.toBeNull(); no++; } else if (m === null) ok++;
    }
    expect(ok).toBeGreaterThan(10); expect(no).toBeGreaterThan(5);
  });
});
