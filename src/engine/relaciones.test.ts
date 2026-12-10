import { describe, it, expect } from 'vitest';
import { subsRelacionados, todasLasRelaciones } from './relaciones';
import { SECCIONES } from '../ui/seccionesM6';
describe('relaciones «Se usa con»', () => {
  it('todos los subs existen en el apartado 6', () => { const ok = new Set(SECCIONES.map(x => x.sub as string)); expect(todasLasRelaciones().filter(s => !ok.has(s))).toEqual([]); });
  it('son simétricas', () => { expect(subsRelacionados('pT2')).toContain('brCirc2'); expect(subsRelacionados('brCirc2')).toContain('pT2'); });
});
