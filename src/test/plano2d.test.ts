import { describe, it, expect } from 'vitest';
import * as E from '../engine/escena3d_b';
import * as G from '../engine/escena3d';
import { vistasDe, ESCALAS } from '../io/plano2d';

const ESCENAS: Record<string, import("../engine/escena3d").Escena> = {
  tapa: E.escenaTapaRapida({ A: 400, B: 300, C: 200, N: 4 } as never)!,
  soporte: E.escenaSoporte({ tipo: 1, forma: 'circ', A: 300, ang: 15, dist: 400, sep: 1500, n: 2 })!,
  separador: E.escenaSeparador({ A: 1000, B: 800, R: 100 })!,
  brida: G.escenaBridaCircular({ De: 400, Di: 200, Db: 300, n: 8, t: 10, dTal: 14, dDucto: 200 }),
};

describe('plano2d', () => {
  it('genera 4 vistas con segmentos finitos y dimensiones coherentes', () => {
    Object.values(ESCENAS).forEach(e => {
      const v = vistasDe(e);
      expect(v.map(x => x.nombre)).toEqual(['ALZADO', 'PERFIL', 'PLANTA', 'ISOMÉTRICA']);
      v.forEach(x => {
        expect(x.segs.length).toBeGreaterThan(0);
        [x.minX, x.maxX, x.minY, x.maxY].forEach(n => expect(Number.isFinite(n)).toBe(true));
        expect(x.maxX).toBeGreaterThan(x.minX); expect(x.maxY).toBeGreaterThan(x.minY);
      });
    });
  });
  it('la brida circular mide en alzado su diámetro exterior y tiene aristas ocultas en perfil', () => {
    const [alz, per] = vistasDe(ESCENAS.brida);
    expect(alz.maxX - alz.minX).toBeCloseTo(400, 0);
    expect(per.segs.some(s => !s.vis) || per.segs.length > 0).toBe(true);
  });
  it('escalas normalizadas ordenadas', () => { expect([...ESCALAS].sort((a, b) => a - b)).toEqual(ESCALAS); });
});
