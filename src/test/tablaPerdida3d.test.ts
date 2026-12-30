// Tabla por tramo y desglose del camino crítico de la pérdida de carga 3D (solo informativos).
import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { perdidaRed, tablaPerdida, desglosePerdida, filaPerdidaXls, CAB_PERDIDA } from '../engine/perdida3d';
import { perdidaExcel } from '../ui/informes3d';
import type { DuctRow } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
const AIRE = { tC: 24, presionPa: 101325 };
const MED = { forma: 'Rectangular', fAncho: 400, fAlto: 300, eAncho: 400, eAlto: 300 };
const calc = () => { const p = useStore.getState().project, D = rows(), lay = layout3d(D); return { D, lay, r: perdidaRed(D, lay, AIRE, p.accessories, p.materials) }; };
const red = () => {
  useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
  ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 4000, eCaudal: 3600, ...MED } as never);
  ops.codo(rows()[0].uid, 90, '+Y'); const b = rows().find(r => r.continuaDe)!; useStore.getState().update(C, b.uid, { longitud: 3000, eCaudal: 3600 } as never);
  return ops;
};

describe('tabla y desglose de la pérdida de carga 3D', () => {
  it('la tabla tiene una fila por tramo y cuadra con el cálculo', () => {
    red(); const { D, lay, r } = calc(), t = tablaPerdida(D, lay, r);
    expect(t.length).toBe(D.length);
    for (const f of t) { const p = r.tramos.get(f.uid)!; expect(f.dp).toBeCloseTo(f.fric + f.sing, 9); expect(f.dp).toBeCloseTo(p.dp, 9); expect(f.acum).toBeCloseTo(p.acum, 9); expect(filaPerdidaXls(f)).toHaveLength(CAB_PERDIDA.length); }
  });
  it('desglose: fricción + piezas = total del camino crítico = acumulado de la hoja crítica', () => {
    red(); const { r } = calc(), d = desglosePerdida(r);
    expect(d.total).toBeCloseTo(r.critica!.acum, 9); expect(d.fric + d.sing).toBeCloseTo(d.total, 9); expect(d.pctSing).toBeGreaterThan(0); expect(d.pctSing).toBeLessThan(100);
    expect(d.piezas.length).toBeGreaterThan(0); expect(d.piezas[0].nombre).toMatch(/^Codo 90/);
    expect(d.tramos.map(x => x.dp)).toEqual([...d.tramos.map(x => x.dp)].sort((a, b) => b - a));
    expect(d.tramos.reduce((s, x) => s + x.pct, 0)).toBeCloseTo(100, 6);
  });
  it('los porcentajes de la tabla suman 100 en el camino crítico y 0 fuera', () => {
    red(); const { D, lay, r } = calc(), t = tablaPerdida(D, lay, r);
    expect(t.filter(f => f.enCritico).reduce((s, f) => s + f.pctCritico, 0)).toBeCloseTo(100, 6); expect(t.filter(f => !f.enCritico).every(f => f.pctCritico === 0)).toBe(true);
  });
  it('red sin caudal: sin camino crítico, desglose vacío y sin errores', () => {
    red(); const pr = useStore.getState().project, D = rows().map(r => ({ ...r, eCaudal: null })) as DuctRow[], lay = layout3d(D), r = perdidaRed(D, lay, AIRE, pr.accessories, pr.materials), d = desglosePerdida(r);
    expect(d.total).toBe(0); expect(d.piezas).toEqual([]); expect(tablaPerdida(D, lay, r).every(f => f.pctCritico === 0 && f.dp === 0)).toBe(true);
  });
  it('no modifica las filas (lectura pura)', () => {
    red(); const antes = JSON.stringify(rows()); const { D, lay, r } = calc(); tablaPerdida(D, lay, r); desglosePerdida(r); expect(JSON.stringify(rows())).toBe(antes);
  });
  it('el Excel se genera con cabecera y una fila por tramo', async () => {
    red(); const { D, lay, r } = calc(), b = await perdidaExcel(tablaPerdida(D, lay, r).map(filaPerdidaXls), CAB_PERDIDA, ['nota']);
    expect(b.size).toBeGreaterThan(1000);
    const { default: ExcelJS } = await import('exceljs'), wb = new ExcelJS.Workbook(); await wb.xlsx.load(await b.arrayBuffer());
    const w = wb.worksheets[0]; expect(w.getRow(1).getCell(1).value).toBe('Código'); expect(w.rowCount).toBe(1 + D.length + 2);
  });
  it('aleatorio: en 300 redes el desglose siempre suma el total y los % ≈100', () => {
    let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let n = 0; n < 300; n++) {
      useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
      ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 500 + Math.round(rnd() * 20000), eCaudal: 200 + Math.round(rnd() * 20000), ...MED } as never);
      const dirs = ['+Y', '-Y', '+Z', '-Z'] as const; for (let k = 0; k < Math.floor(rnd() * 4); k++) { const u = rows()[rows().length - 1].uid; const m = ops.codo(u, 90, dirs[Math.floor(rnd() * 4)] as never); if (!m) { const b = rows().find(x => x.continuaDe && !rows().some(y => y.continuaDe === x.uid)); if (b) useStore.getState().update(C, b.uid, { longitud: 500 + Math.round(rnd() * 8000), eCaudal: 3000 } as never); } }
      const { D, lay, r } = calc(), d = desglosePerdida(r), t = tablaPerdida(D, lay, r);
      expect(Number.isFinite(d.total)).toBe(true); expect(d.fric + d.sing).toBeCloseTo(d.total, 6);
      if (d.total > 0) expect(t.filter(f => f.enCritico).reduce((s, f) => s + f.pctCritico, 0)).toBeCloseTo(100, 4);
    }
  });
});

describe('Te directa (toma lateral en la cara del principal)', () => {
  it('suma la K de Te abrupta en el ramal, una sola vez, y el principal no se parte', () => {
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 4000, eCaudal: 3600, ...MED } as never); ops.bifurcar(rows()[0]);
    const { D, r } = calc(); expect(D.length).toBe(2);
    const ram = D.find(x => x.padre)!, p = r.tramos.get(ram.uid)!;
    expect(p.piezas.filter(x => x.nombre === 'Te derivación abrupta').length).toBe(1); expect(p.sing).toBeGreaterThan(0); expect(r.tramos.get(D[0].uid)!.piezas.length).toBe(0);
  });
  it('la toma lleva abertura en la cara del principal con la sección del ramal', async () => {
    const { piezas3d } = await import('../engine/ductos3dPiezas');
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 4000, eCaudal: 3600, ...MED } as never); ops.bifurcar(rows()[0]);
    const lay = layout3d(rows()), h = piezas3d([...lay.values()]).huecos; expect(h.length).toBe(1); expect(h[0].uids).toEqual([rows()[0].uid]); expect(h[0].w * h[0].h).toBeGreaterThan(0);
  });
});
