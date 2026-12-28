import { describe, it, expect } from 'vitest';
import { parseProject, MAX_JSON } from './file';
const base = { design: {}, ducts: [], grilles: [], losses: [] };
describe('importación de proyectos: endurecimiento', () => {
  it('descarta claves __proto__/constructor/prototype', () => {
    const p = parseProject('{"project":{"design":{},"ducts":[],"grilles":[],"losses":[],"__proto__":{"x":1},"constructor":{"y":2}}}') as any;
    expect(({} as any).x).toBeUndefined(); expect(Object.prototype.hasOwnProperty.call(p, '__proto__')).toBe(false); expect(p.constructor).toBe(Object);
  });
  it('rechaza ficheros enormes y no válidos', () => {
    expect(() => parseProject(' '.repeat(MAX_JSON + 1))).toThrow(/demasiado grande/);
    expect(() => parseProject('{"a":1}')).toThrow(/no es un proyecto/);
  });
  it('un proyecto normal sigue abriéndose', () => { expect(parseProject(JSON.stringify({ project: base })).ducts).toEqual([]); });
});
