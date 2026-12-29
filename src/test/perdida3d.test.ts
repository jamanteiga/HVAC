// Pérdida de carga 3D (solo informativa): fricción, singulares, camino crítico y exceso por ramal.
import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { perdidaRed } from '../engine/perdida3d';
import { colebrook } from '../engine/friction';
import { airProps } from '../engine/air';
import { bandasDe } from '../engine/colorMagnitud';
import type { DuctRow } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
const AIRE = { tC: 24, presionPa: 101325 };
const calc = (D = rows()) => { const p = useStore.getState().project; return perdidaRed(D, layout3d(D), AIRE, p.accessories, p.materials); };
const base = (q: number | undefined = 3600, long = 3000) => {
  useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
  ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: long, eCaudal: q, forma: 'Rectangular', fAncho: 400, fAlto: 300, eAncho: 400, eAlto: 300 } as never); return ops;
};

describe('pérdida de carga 3D', () => {
  it('un tramo recto: Darcy-Weisbach con Colebrook (comprobado a mano)', () => {
    base(); const r = calc(), t = r.tramos.get(rows()[0].uid)!;
    const a = airProps(AIRE.tC, AIRE.presionPa), v = 3600 / 3600 / 0.12, dh = (2 * 0.4 * 0.3) / 0.7, f = colebrook((v * dh) / a.nu, 0.15 / 1000, dh), esperado = f * (3 / dh) * (a.rho * v * v) / 2;
    expect(t.fric).toBeCloseTo(esperado, 9); expect(t.sing).toBe(0); expect(t.acum).toBeCloseTo(esperado, 9);
    expect(t.fric).toBeGreaterThan(1); expect(t.fric).toBeLessThan(20); expect(r.hojas).toHaveLength(1); expect(r.critica!.exceso).toBe(0);
  });
  it('un codo suma K·ρv²/2 al tramo que sale de él', () => {
    const ops = base(); ops.codo(rows()[0].uid, 90, '+Y'); const b = rows().find(r => r.continuaDe)!; useStore.getState().update(C, b.uid, { longitud: 3000, eCaudal: 3600 } as never);
    const r = calc(), tb = r.tramos.get(b.uid)!, a = airProps(AIRE.tC, AIRE.presionPa), q = (a.rho * (1 / 0.12) ** 2) / 2;
    expect(tb.piezas).toHaveLength(1); expect(tb.piezas[0].nombre).toMatch(/^Codo 90/); expect(tb.sing).toBeCloseTo(tb.piezas[0].k * q, 9);
    expect(tb.acum).toBeCloseTo(r.tramos.get(rows()[0].uid)!.dp + tb.dp, 9);
  });
  it('sin caudal no hay pérdida y se cuenta', () => { base(); useStore.getState().update(C, rows()[0].uid, { eCaudal: null } as never); const r = calc(); expect(r.sinCaudal).toBe(1); expect(r.tramos.get(rows()[0].uid)!.dp).toBe(0); });
  it('no modifica las filas (solo lectura)', () => {
    const ops = base(); ops.bifurcar(rows()[0]); const antes = JSON.stringify(rows()); calc(); calc(); expect(JSON.stringify(rows())).toBe(antes);
  });
  it('ramales: el camino crítico tiene exceso 0, el resto lo que le falta; el ramal indicado cuelga del camino crítico', () => {
    const ops = base(); ops.ramalAuto(rows()[0]); ops.ramalAuto(rows()[0]);
    const D = rows(), ramas = D.filter(r => r.padre === D[0].uid); expect(ramas.length).toBeGreaterThanOrEqual(2);
    useStore.getState().update(C, ramas[0].uid, { longitud: 8000, eCaudal: 1800 } as never); useStore.getState().update(C, ramas[1].uid, { longitud: 800, eCaudal: 1800 } as never);
    const r = calc(), por = new Map(r.hojas.map(h => [h.uid, h]));
    expect(r.critica!.uid).toBe(ramas[0].uid); expect(por.get(ramas[0].uid)!.exceso).toBe(0);
    const corto = por.get(ramas[1].uid)!; expect(corto.exceso).toBeCloseTo(r.critica!.acum - corto.acum, 9); expect(corto.exceso).toBeGreaterThan(0); expect(corto.ramal).toBe(ramas[1].uid);
    expect(r.caminoCritico).toEqual([D[0].uid, ramas[0].uid]);
  });
  it('aleatorio: el acumulado nunca baja al bajar por el árbol, el exceso es ≥ 0 y la crítica es la mayor', () => {
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 150; k++) {
      const ops = base(500 + rnd() * 9000, 1000 + rnd() * 6000); const n = 1 + Math.floor(rnd() * 5);
      for (let i = 0; i < n; i++) { const D = rows(), r = D[Math.floor(rnd() * D.length)]; try { (rnd() < 0.5 ? ops.continuacion : ops.ramalAuto)(r); } catch { /* sin sitio */ } }
      for (const r of rows()) useStore.getState().update(C, r.uid, { eCaudal: 300 + rnd() * 8000, longitud: 500 + rnd() * 6000 } as never);
      const res = calc(), D = rows();
      for (const r of D) { const o = r.continuaDe || r.padre; if (o) expect(res.tramos.get(r.uid)!.acum).toBeGreaterThanOrEqual(res.tramos.get(o)!.acum - 1e-9); }
      for (const h of res.hojas) { expect(h.exceso).toBeGreaterThanOrEqual(0); expect(h.acum).toBeLessThanOrEqual(res.critica!.acum + 1e-9); }
      expect(res.critica!.exceso).toBeCloseTo(0, 9);
      for (const p of res.tramos.values()) { expect(Number.isFinite(p.dp)).toBe(true); expect(p.dp).toBeGreaterThanOrEqual(0); }
    }
  });
  it('el color por pérdida acumulada reparte en bandas el valor de cada tramo', () => {
    const ops = base(); ops.continuacion(rows()[0]); const r = calc(); const b = bandasDe(new Map([...r.tramos].map(([u, p]) => [u, p.acum])), 'Pa');
    expect(b.etiquetas.length).toBeGreaterThanOrEqual(1); expect(b.banda.size).toBe(r.tramos.size);
  });
});
