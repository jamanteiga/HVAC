import { describe, it, expect } from 'vitest';
import { normalizarDuctos, dhDeLinea, esContenedor } from './ducts';
import { newDuct } from '../store';
import type { DuctRow } from './types';

const d = (uid: string, p: Partial<DuctRow>): DuctRow => ({ ...newDuct(), uid, ...p });

describe('Ductos · reglas automáticas', () => {
  it('ØDh del diagrama = cifras iniciales del Nº de línea', () => {
    expect(dhDeLinea('400ACON5564')).toBe(400); expect(dhDeLinea('  250B1')).toBe(250); expect(dhDeLinea('ACON400')).toBeNull(); expect(dhDeLinea('')).toBeNull(); expect(dhDeLinea(undefined)).toBeNull();
    const [r] = normalizarDuctos([d('a', { linea: '315xyz', dhDiagrama: 100 })]); expect(r.dhDiagrama).toBe(315);
    const [s] = normalizarDuctos([d('a', { linea: 'xyz', dhDiagrama: 100 })]); expect(s.dhDiagrama).toBe(100); // sin cifras iniciales se respeta el valor manual
  });
  it('Nº de línea en mayúsculas', () => {
    expect(normalizarDuctos([d('a', { linea: '400acon5564' })])[0].linea).toBe('400ACON5564');
  });
  it('el nodo contenedor suma el caudal de sus ramas (a cualquier profundidad) y de sus continuaciones', () => {
    const rows = normalizarDuctos([
      d('p', { eCaudal: 1 }),
      d('r1', { padre: 'p', eCaudal: 100 }), d('r2', { padre: 'p', eCaudal: 250.5 }),
      d('r2a', { padre: 'r2', eCaudal: 50 }), d('r2b', { padre: 'r2', eCaudal: 25 }),
    ]);
    const q = Object.fromEntries(rows.map(r => [r.uid, r.eCaudal]));
    expect(q).toEqual({ p: 175, r1: 100, r2: 75, r2a: 50, r2b: 25 });
    expect(esContenedor(rows, 'p')).toBe(true); expect(esContenedor(rows, 'r1')).toBe(false);
    // continuación: el tramo base lleva lo de su continuación más sus ramales
    const c = normalizarDuctos([d('b', { eCaudal: 0 }), d('bc', { padre: null, continuaDe: 'b', eCaudal: 300 }), d('x', { padre: 'b', eCaudal: 40 })]);
    expect(c.find(r => r.uid === 'b')!.eCaudal).toBe(340);
  });
  it('sin caudales en las ramas se conserva el del contenedor; idempotente y sin copiar si no hay cambios', () => {
    const rows = [d('p', { eCaudal: 500 }), d('h', { padre: 'p', eCaudal: null })];
    expect(normalizarDuctos(rows)[0].eCaudal).toBe(500);
    const n = normalizarDuctos([d('p', { eCaudal: 1 }), d('h', { padre: 'p', eCaudal: 10 })]); expect(normalizarDuctos(n)).toBe(n);
  });
  it('un ciclo de padres no cuelga', () => {
    expect(() => normalizarDuctos([d('a', { padre: 'b', eCaudal: 1 }), d('b', { padre: 'a', eCaudal: 2 })])).not.toThrow();
  });
});
