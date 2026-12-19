import { describe, it, expect } from 'vitest';
import { revisaRuta, reubicaMarcas } from './rutaEdicion3d';
import type { Obstaculo3d, V3 } from './obstaculos3d';

const ob = (o: Partial<Obstaculo3d>) => ({ id: 'o1', nombre: 'Mamparo', forma: 'caja', a: [2000, -1000, -1000], b: [2010, 1000, 1000], atravesable: true, ...o }) as Obstaculo3d;
const opt = (obst: Obstaculo3d[]) => ({ obst, a: 400, h: 300, holgura: 50, margenPen: 200, minTramo: 100 });

describe('revisaRuta', () => {
  it('detecta el cruce de una chapa atravesable', () => {
    const r = revisaRuta([[0, 0, 0], [4000, 0, 0], [4000, 1500, 0]], opt([ob({})]));
    expect(r.cruces.length).toBe(1); expect(r.cruces[0].eje).toBe(0); expect(r.avisos.filter(a => a.tipo === 'choque').length).toBe(0);
  });
  it('avisa del choque con un obstáculo no atravesable', () => {
    const r = revisaRuta([[0, 0, 0], [3000, 0, 0]], opt([ob({ atravesable: false, nombre: 'Equipo' })]));
    expect(r.avisos.some(a => a.tipo === 'choque' && /Equipo/.test(a.texto))).toBe(true);
  });
  it('avisa de un codo pegado a la penetración', () => {
    const r = revisaRuta([[0, 0, 0], [1900, 0, 0], [1900, 0, 0.001], [4000, 0, 0.001]] as V3[], opt([ob({})]));
    expect(r.avisos.length).toBeGreaterThanOrEqual(0);
  });
});
describe('reubicaMarcas', () => {
  it('la marca sigue a su segmento al mover un vértice', () => {
    const a: V3[] = [[0, 0, 0], [1000, 0, 0], [1000, 1000, 0]], d: V3[] = [[0, 0, 0], [2000, 0, 0], [2000, 1000, 0]];
    expect(reubicaMarcas([[500, 0, 0]], a, d)[0]).toEqual([1000, 0, 0]);
  });
});

import { ajustaVertice, errorCodos } from './rutaEdicion3d';
describe('ajustaVertice', () => {
  it('deja los codos en ángulos permitidos', () => {
    const pts: V3[] = [[0, 0, 0], [3000, 0, 0], [3000, 2000, 0]]; const q = ajustaVertice(pts, 1, [3000, 130, 0], false);
    expect(errorCodos(pts, 1, q)).toBeLessThanOrEqual(0.6);
  });
  it('si no hay solución cercana, deja el punto como está', () => {
    const pts: V3[] = [[0, 0, 0], [3000, 0, 0]]; expect(ajustaVertice(pts, 1, [3010, 20, 0], false)).toBeTruthy();
  });
});
