import { describe, it, expect } from 'vitest';
import { comprobarLinea } from '../engine/comprobar3d';
import type { DuctRow } from '../engine/types';
const b = { bloque: '', sistema: '', forma: 'Circular-espiro', eCaudal: 1, fDiam: 200, eDiam: 200 };
const D = [
  { ...b, id: 1, uid: 'A', codigo: '1', dir: '+X', x0: 0, y0: 0, z0: 0, longitud: 1000, padre: null, continuaDe: null },
  { ...b, id: 2, uid: 'C', codigo: '1B', longitud: 100, continuaDe: 'A', padre: null, comp: { kind: 'damper', nombre: 'Damper regulador de caudal', ficha: 'dampers' } },
  { ...b, id: 3, uid: 'B', codigo: '1A', longitud: 1000, continuaDe: 'C', padre: null },
] as unknown as DuctRow[];
describe('Comprobar línea', () => {
  it('avisa del damper sin zona de mantenimiento y no da errores en una línea correcta', () => {
    const h = comprobarLinea(D, [], 'A');
    expect(h.filter(x => x.nivel === 'error')).toEqual([]);
    expect(h.some(x => x.tema === 'montaje' && x.uid === 'C')).toBe(true);
  });
  it('detecta un componente que no existe para el ducto', () => {
    const X = D.map(r => (r.uid === 'C' ? { ...r, comp: { kind: 'valvula', nombre: 'Válvula inexistente', ficha: 'valvulas' } } : r)) as DuctRow[];
    expect(comprobarLinea(X, [], 'A').some(x => x.tema === 'compatibilidad' && x.nivel === 'error')).toBe(true);
  });
});
