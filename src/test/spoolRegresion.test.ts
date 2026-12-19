// Red de seguridad: el spooleado debe insertar siempre las bridas que propone, tantas veces como se pulse, en toda la red o por líneas.
import { describe, it, expect, beforeEach } from 'vitest';
import red from './fixtures/red3d.json';
import { useStore } from '../store';
import { crearOps } from '../ui/opsDuctos';
import { layout3d, raizDe } from '../engine/ductos3d';
import { calcularSpoolsLim } from '../engine/spools3d';
import type { DuctRow } from '../engine/types';
const filas = () => useStore.getState().project.ducts3d as DuctRow[];
const cortes = (l: { maxL: number; maxP: number }) => { const D = filas(); return calcularSpoolsLim(D.filter(x => !x.inactivo), layout3d(D), l).cortes; };
const LIM = { maxL: 1500, maxP: 80 };
beforeEach(() => { useStore.getState().replaceRows('ducts3d', JSON.parse(JSON.stringify(red))); });
describe('spooleado: regresión', () => {
  it('inserta exactamente las bridas propuestas y no deja cortes pendientes', () => {
    const prop = cortes(LIM), n0 = filas().length; expect(prop).toBeGreaterThan(5);
    const r = crearOps('ducts3d' as never, () => {}).spoolear(LIM); expect(r).toEqual({ n: prop }); expect(filas().length).toBeGreaterThan(n0); expect(cortes(LIM)).toBe(0);
  });
  it('pulsarlo otra vez da el mismo resultado (rehace, no duplica)', () => {
    const ops = crearOps('ducts3d' as never, () => {}), a = ops.spoolear(LIM), n1 = filas().length, b = ops.spoolear(LIM); expect(b).toEqual(a); expect(filas().length).toBe(n1);
  });
  it.each([[800, 80], [1500, 20], [600, 0], [3000, 0]])('con límites %i mm / %i kg', (maxL, maxP) => {
    const l = { maxL, maxP }, prop = cortes(l), r = crearOps('ducts3d' as never, () => {}).spoolear(l);
    if (prop) { expect((r as { n: number }).n).toBeGreaterThanOrEqual(prop); expect((r as { pend?: number }).pend).toBeUndefined(); expect(cortes(l)).toBe(0); } else expect(typeof r === 'string' || (r as { n: number }).n === 0).toBe(true);
  });
  it('por línea: rehacer y quitar el spooleado de una línea', () => {
    const ops = crearOps('ducts3d' as never, () => {}), raiz = filas().find(r => !r.padre && !r.continuaDe)!, n0 = filas().length;
    const r = ops.respoolLinea(raiz.uid, LIM); expect(typeof r).not.toBe('string'); const n1 = filas().length; expect(n1).toBeGreaterThanOrEqual(n0);
    const r2 = ops.respoolLinea(raiz.uid, LIM); expect(r2).toEqual(r); expect(filas().length).toBe(n1);
    const quitadas = ops.quitaSpoolLinea(raiz.uid); expect(quitadas).toBe(n1 - n0 + 0 * quitadas); expect(filas().length).toBe(n0);
    expect(raizDe(filas(), raiz.uid)?.uid).toBe(raiz.uid);
  });
  it('una línea inactiva no se spoolea', () => {
    const D = filas(), raiz = D.find(r => !r.padre && !r.continuaDe)!; useStore.getState().replaceRows('ducts3d', D.map(r => (r.uid === raiz.uid ? { ...r, inactivo: true } : r)));
    const prop = cortes(LIM), r = crearOps('ducts3d' as never, () => {}).spoolear(LIM); expect(r).toEqual({ n: prop });
  });
});
