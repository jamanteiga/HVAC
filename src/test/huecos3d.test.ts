// Huecos reales: la Te lateral abre su boca en la pared del ducto principal y la penetración abre su corte en el mamparo que atraviesa.
import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { huecosDeObstaculos } from '../engine/huecosObst3d';
import { penetracion2De } from '../engine/bridas3d';
import { dentroHueco } from '../ui/huecos3d';
import type { DuctRow } from '../engine/types';
import type { Obstaculo3d } from '../engine/obstaculos3d';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
const RECT = { forma: 'Rectangular', fAncho: 600, fAlto: 300, eAncho: 600, eAlto: 300 }, CIRC = { forma: 'Circular', fDiam: 315, eDiam: 315 };
const nueva = (med: object) => { useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {}); ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: 1000, ...med } as never); return ops; };
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

describe('hueco de la Te en la pared del ducto principal', () => {
  for (const [nom, med] of [['rectangular', RECT], ['circular', CIRC]] as const) it(`ramal lateral ${nom}: el hueco tiene la sección del ramal y está en la pared`, () => {
    const ops = nueva(med); (ops as unknown as { te: (r: DuctRow) => void }).te(rows()[0]);
    const lay = layout3d(rows()), tr = [...lay.values()], pz = piezas3d(tr);
    expect(pz.huecos.length).toBeGreaterThan(0);
    for (const h of pz.huecos) {
      const A = lay.get(h.uids[0])!, ramal = tr.find(t => Math.abs(dot(t.v, h.dir)) > 0.999 && t.p0.every((x, i) => Math.abs(x - (h.c[i] - h.dir[i] * 0)) < 1e6))!;
      void ramal;
      const mitad = A.forma === 'circ' ? A.d / 2 : Math.max(A.a, A.h) / 2, s = dot([h.c[0] - A.p1[0], h.c[1] - A.p1[1], h.c[2] - A.p1[2]], h.dir);
      expect(s).toBeGreaterThan(Math.min(A.forma === 'circ' ? A.d : A.a, A.forma === 'circ' ? A.d : A.h) / 2 - 1); expect(s).toBeLessThan(mitad + 1);
      const g = { c: h.c, dir: h.dir, ex: h.ex, ey: h.ey, w: h.w, h: h.h, circ: h.circ, o: h.c.map((x, i) => x - h.dir[i] * s) as number[], s0: h.s0 };
      expect(dentroHueco(h.c, g)).toBe(true);                                   // el centro de la boca se recorta
      expect(dentroHueco(A.p1, g)).toBe(false);                                 // el eje del ducto, no
      expect(dentroHueco(h.c.map((x, i) => x + h.ex[i] * (h.w / 2 + 5)) as number[], g)).toBe(false);   // fuera de la boca, no
      expect(dentroHueco(h.c.map((x, i) => x - h.dir[i] * (s + 50)) as number[], g)).toBe(false);       // la pared opuesta, no
    }
  });
});

describe('hueco del mamparo donde lo atraviesa una penetración', () => {
  const fila = (o: Partial<DuctRow>) => ({ forma: 'Rectangular', fAncho: 600, fAlto: 400, eAncho: 600, eAlto: 400, ...o }) as DuctRow;
  const mamparo = (atravesable: boolean): Obstaculo3d => ({ id: 'm1', tipo: 'cubierta', nombre: 'Mamparo', forma: 'caja', a: [190, -1500, -1500], b: [240, 1500, 1500], atravesable });
  it('corte E×F del plano de la penetración, centrado en el ducto', () => {
    const D = [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 430, x0: 0, y0: 0, z0: 0, comp: { kind: 'generico', nombre: 'P', ficha: 'x', pen: { e1: 8 } } } as never)], tr = [...layout3d(D).values()];
    const h = huecosDeObstaculos(tr, [mamparo(true)]).get('m1')!; expect(h.length).toBe(1);
    const pn = penetracion2De(tr[0], 8, null, true)!; expect(h[0].w).toBeCloseTo(pn.E!, 3); expect(h[0].h).toBeCloseTo(pn.F!, 3);
    expect(h[0].c[0]).toBeCloseTo(215, 3); expect(Math.abs(dot(h[0].dir, [1, 0, 0]))).toBeCloseTo(1, 6);
  });
  it('un mamparo no atravesable, o que no contiene la penetración, no se recorta', () => {
    const D = [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 430, x0: 0, y0: 0, z0: 0, comp: { kind: 'generico', nombre: 'P', ficha: 'x', pen: { e1: 8 } } } as never)], tr = [...layout3d(D).values()];
    expect(huecosDeObstaculos(tr, [mamparo(false)]).size).toBe(0);
    expect(huecosDeObstaculos(tr, [{ ...mamparo(true), a: [900, -1500, -1500], b: [950, 1500, 1500] }]).size).toBe(0);
  });
});

describe('espirotubo: el Ø sale de la serie', () => {
  it('convertir una rama a espirotubo ajusta Ø 200 / 315 a la serie y medidasRama también', async () => {
    const { ESPIRO_DIAMETROS } = await import('../engine/components');
    const ops = nueva({ forma: 'Circular', fDiam: 222, eDiam: 222 });
    ops.convertirRama(rows()[0].uid, 'Circular-espiro'); expect(ESPIRO_DIAMETROS).toContain(rows()[0].fDiam);
    ops.medidasRama(rows()[0].uid, { d: 233 }); expect(ESPIRO_DIAMETROS).toContain(rows()[0].fDiam);
    expect(rows()[0].fDiam).toBeGreaterThanOrEqual(233);
  });
});

describe('espirotubo aislado: Ø de la serie 4S-1 (80…315)', () => {
  it('convertir a espirotubo aislado ajusta a la serie aislada; sin aislar usa la serie completa', async () => {
    const { ESPIRO_AIS_DN, ESPIRO_DIAMETROS, espiroSup, espiroSerie } = await import('../engine/components');
    expect(espiroSerie(true)).toEqual([...ESPIRO_AIS_DN].sort((a, b) => a - b)); expect(espiroSerie(false)).toEqual([...ESPIRO_DIAMETROS].sort((a, b) => a - b));
    expect(espiroSup(400, true)).toBe(400);   // no existe aislado: se conserva para que la validación lo avise
    const ops = nueva({ forma: 'Circular', fDiam: 222, eDiam: 222 });
    ops.convertirRama(rows()[0].uid, 'espiroAis'); expect(ESPIRO_AIS_DN).toContain(rows()[0].fDiam); expect(rows()[0].aislado).toBe(true);
    ops.medidasRama(rows()[0].uid, { d: 290 }); expect(ESPIRO_AIS_DN).toContain(rows()[0].fDiam); expect(rows()[0].fDiam).toBeGreaterThanOrEqual(290);
  });
});
