// Unión codo–ducto en el visor 3D: las caras de los extremos del codo deben quedar en el plano perpendicular al ducto contiguo, sin cuña ni solape.
import { describe, it, expect } from 'vitest';
import { geoCodo } from '../ui/geo3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { layout3d } from '../engine/ductos3d';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import type { DuctRow, Dir3 } from '../engine/types';

const C = 'ducts3d' as const;
const FORMAS: [string, Partial<DuctRow>][] = [
  ['Circular', { fDiam: 400, eDiam: 400 }], ['Circular-espiro', { fDiam: 315, eDiam: 315 }], ['Rectangular', { fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 }],
  ['Rectangular', { fAncho: 800, fAlto: 200, eAncho: 800, eAlto: 200 }], ['Oval', { fAncho: 500, fAlto: 200, eAncho: 500, eAlto: 200 }],
];
type V = [number, number, number];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function medida(forma: string, extra: Partial<DuctRow>, ang: number, hacia: Dir3, seg: number, codoTipo?: 'arco' | 'recto' | 'dosRadios') {
  useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
  ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: 2000, forma, ...extra } as never);
  ops.codo((useStore.getState().project[C] as DuctRow[])[0].uid, ang, hacia);
  if (codoTipo) { const B = (useStore.getState().project[C] as DuctRow[]).find(r => r.continuaDe); if (B) useStore.getState().update(C, B.uid, { codoTipo } as never); }
  const lay = layout3d(useStore.getState().project[C] as DuctRow[]), pz = piezas3d([...lay.values()]), c = pz.codos[0]; if (!c) return null;
  const g = geoCodo(c, seg), pos = g.getAttribute('position'), Ls = c.recto ?? 0, tam = Math.max(c.A.d || 0, c.A.a || 0, c.A.h || 0);
  const uA = c.uA as V, n = c.n as V, R = c.R, th = c.theta, C0 = c.a.map((v, i) => v + n[i] * R) as V;
  const uOut = n.map((v, i) => v * Math.sin(th) + uA[i] * Math.cos(th)) as V, Efin = C0.map((v, i) => v - n[i] * R * Math.cos(th) + uA[i] * R * Math.sin(th) + uOut[i] * Ls) as V, Sini = c.a.map((v, i) => v - uA[i] * Ls) as V;
  let finMax = -1e9, finEn = 0, iniMin = 1e9, iniEn = 0;
  for (let i = 0; i < pos.count; i++) {
    const v = [pos.getX(i), pos.getY(i), pos.getZ(i)] as V;
    const dF = Math.hypot(v[0] - Efin[0], v[1] - Efin[1], v[2] - Efin[2]), dI = Math.hypot(v[0] - Sini[0], v[1] - Sini[1], v[2] - Sini[2]);
    if (dF < tam * 0.75) { const ax = dot([v[0] - Efin[0], v[1] - Efin[1], v[2] - Efin[2]], uOut); finMax = Math.max(finMax, ax); if (Math.abs(ax) < 0.5) finEn++; }
    if (dI < tam * 0.75) { const ax = dot([v[0] - Sini[0], v[1] - Sini[1], v[2] - Sini[2]], uA); iniMin = Math.min(iniMin, ax); if (Math.abs(ax) < 0.5) iniEn++; }
  }
  return { finMax, finEn, iniMin, iniEn };
}

describe('caras del codo perpendiculares a los ductos contiguos', () => {
  for (const [forma, extra] of FORMAS) for (const ang of [30, 45, 60, 90]) for (const hacia of ['+Y', '-Z'] as Dir3[]) for (const seg of [8, 24]) for (const tipo of ['arco', 'recto', 'dosRadios'] as const)
    it(`${forma} ${JSON.stringify(extra)} ${ang}° ${hacia} detalle ${seg} ${tipo}`, () => {
      const m = medida(forma, extra, ang, hacia, seg, tipo); if (!m) return;                       // codo no representable (radio demasiado pequeño)
      expect(m.finMax, 'la cara final no debe sobresalir del plano').toBeLessThanOrEqual(0.5);      // antes: hasta 15 mm de cuña
      expect(m.iniMin, 'la cara inicial no debe sobresalir del plano').toBeGreaterThanOrEqual(-0.5);
      expect(m.finEn).toBeGreaterThan(0); expect(m.iniEn).toBeGreaterThan(0);                       // y la cara existe en ese plano
    });
});
